import { test } from "node:test";
import assert from "node:assert/strict";
import { wealthToCopper, silverToCopper, planDebit } from "../scripts/logic/money.js";
import { itemLine, lodgingLine, total } from "../scripts/logic/tab.js";

test("converts coins and item prices", () => {
  assert.equal(wealthToCopper({ tl: 1, to: 1, tp: 1, tc: 1 }), 1111);
  assert.equal(silverToCopper(0.5), 5);
});
test("debits, keeps platinum, breaks it only when needed", () => {
  assert.deepEqual(planDebit({ tl: 1, to: 2, tp: 0, tc: 0 }, 150), { tl: 1, to: 0, tp: 5, tc: 0 });
  assert.deepEqual(planDebit({ tl: 1 }, 5), { tl: 0, to: 9, tp: 9, tc: 5 });
  assert.equal(planDebit({ tp: 1 }, 11), null);
});
test("food and lodging share one total", () => {
  const lines = [
    itemLine({ id: "a", unitPriceCopper: 20, quantity: 3 }),
    lodgingLine({ id: "b", rest: "confortavel", unitPriceCopper: 100, nights: 2 })
  ];
  assert.equal(total(lines), 260);
  assert.throws(() => lodgingLine({ id: "c", rest: "otimo", unitPriceCopper: 1 }));
});

import { normalize, applyField, effectivePrice } from "../scripts/logic/tavern-model.js";

test("tavern fields, lodging prices and modifier", () => {
  let t = normalize({ menu: [{ id: "a", priceCopper: 10, stock: null }] });
  assert.equal(t.lodging.length, 4);
  t = applyField(t, "lodging.luxuoso.price", "5,5");
  t = applyField(t, "menu.a.stock", "3");
  t = applyField(t, "priceModifier", "10");
  assert.equal(t.lodging[3].priceCopper, 55);
  assert.equal(t.menu[0].stock, 3);
  assert.equal(effectivePrice(t, 100), 110);
});

import { addLine, removeLine } from "../scripts/logic/order.js";

test("orders reserve stock, freeze price, ignore repeats and give stock back", () => {
  const base = normalize({ open: true, guests: [{ actorUuid: "A" }],
    menu: [{ id: "m", name: "Cerveja", priceCopper: 10, stock: 2, deliveryMode: "none" }] });
  const order = { lineId: "l1", actorUuid: "A", kind: "item", refId: "m", quantity: 2 };
  const t = addLine(base, order);
  assert.equal(t.menu[0].stock, 0);
  assert.equal(addLine(t, order).tab.length, 1);
  assert.throws(() => addLine(t, { ...order, lineId: "l2", quantity: 1 }));
  t.menu[0].priceCopper = 99;
  assert.equal(t.tab[0].unitPriceCopper, 10);
  assert.equal(removeLine(t, "l1").menu[0].stock, 2);
});

import { paymentService } from "../scripts/services/payment-service.js";

test("splits, resumes after a failed delivery, never charges or books twice", async () => {
  let tavern = normalize({ tab: [{ id: "l1", guestActorUuid: "A", name: "Poção", quantity: 1, unitPriceCopper: 101,
    deliveryMode: "inventory", itemSnapshot: {} }] });
  const store = { get: () => structuredClone(tavern), update: async (id, fn) => { tavern = fn(structuredClone(tavern)); } };
  const paid = new Map(); let failures = 1, delivered = 0;
  const adapter = {
    getActorWealth: () => 1000,
    applyDebit: async (actor, amount) => paid.has(actor) ? "already-paid" : (paid.set(actor, amount), "paid"),
    deliverItem: async () => { if (failures--) throw new Error("falhou"); delivered++; }
  };
  const service = paymentService({ store, adapter, findActor: async uuid => uuid });
  const payers = [{ actorUuid: "A", name: "A" }, { actorUuid: "B", name: "B" }];
  await assert.rejects(service.pay("t", { id: "p1", payers }));
  assert.equal(tavern.payments.length, 1);
  assert.equal(tavern.cash, 0);
  await service.resume("t", "p1");
  await service.resume("t", "p1");
  assert.deepEqual([...paid.values()], [51, 50]);
  assert.equal(delivered, 1);
  assert.equal(tavern.cash, 101);
  assert.equal(tavern.ledger.length, 1);
});

import { startPayment } from "../scripts/logic/payment.js";

test("base lodging prices and individual split", () => {
  let t = normalize({ lodging: [{ rest: "normal", enabled: false, priceCopper: 0 }] });
  assert.deepEqual(t.lodging.map(l => l.priceCopper), [0, 5, 40, 200]);
  t = applyField(t, "lodging.luxuoso.price", "0");
  assert.equal(t.lodging[3].priceCopper, 0);
  assert.equal(applyField(t, "lodging.luxuoso.price", "").lodging[3].priceCopper, 200);
  t.tab = [{ guestActorUuid: "A", guestName: "A", quantity: 2, unitPriceCopper: 5 },
    { guestActorUuid: "B", guestName: "B", quantity: 1, unitPriceCopper: 40 }];
  const p = startPayment(t, { id: "x", mode: "individual" }).payments[0];
  assert.deepEqual(p.shares.map(s => s.amount), [10, 40]);
});

import { consumptionByGuest } from "../scripts/logic/payment.js";

test("ledger groups consumption by character, not by payer", () => {
  const line = (g, quantity) => ({ guestActorUuid: g, guestName: g, quantity, unitPriceCopper: 5 });
  const result = consumptionByGuest({ lines: [line("A", 1), line("B", 2), line("A", 3)] });
  assert.deepEqual(result.map(g => [g.name, g.lines.length, g.total]), [["A", 2, 20], ["B", 1, 10]]);
});

import { serve, lose, consume, allLines, onTable } from "../scripts/logic/consumption.js";

test("serve, consume once per click, lose the rest, still charged", () => {
  const base = normalize({ open: true, guests: [{ actorUuid: "A" }],
    menu: [{ id: "m", name: "Cerveja", priceCopper: 10, stock: 5, deliveryMode: "none" }] });
  let t = addLine(base, { lineId: "l", actorUuid: "A", kind: "item", refId: "m", quantity: 3 });
  assert.throws(() => consume(t, "l", 0));
  t = consume(consume(serve(t, "l"), "l", 0), "l", 0);
  assert.equal(t.tab[0].consumed, 1);
  t = lose(t, "l");
  assert.deepEqual([t.tab[0].lost, onTable(t.tab[0]), t.tab[0].quantity], [2, 0, 3]);
  assert.equal(removeLine(t, "l").menu[0].stock, 2);
  const paid = startPayment(t, { id: "p", mode: "individual" });
  assert.equal(allLines(paid).length, 1);
});

import { removeEntry } from "../scripts/logic/payment.js";

test("deleting a ledger record only touches cash when asked", () => {
  const t = normalize({ cash: 30, ledger: [{ id: "a", total: 10 }, { id: "b", total: 20 }] });
  assert.deepEqual([removeEntry(t, "a").cash, removeEntry(t, "a").ledger.length], [30, 1]);
  assert.equal(removeEntry(t, "b", true).cash, 10);
});

import { freeRooms, release } from "../scripts/logic/rooms.js";

test("rooms are limited per character until released, and cash can be edited", () => {
  let t = normalize({ open: true, guests: [{ actorUuid: "A" }, { actorUuid: "B" }],
    lodging: [{ rest: "normal", enabled: true, rooms: 1 }] });
  const stay = (lineId, actorUuid) => ({ lineId, actorUuid, kind: "lodging", refId: "normal", quantity: 1 });
  t = addLine(addLine(t, stay("1", "A")), stay("2", "A"));
  assert.equal(freeRooms(t, "normal"), 0);
  assert.throws(() => addLine(t, stay("3", "B")));
  t = startPayment(t, { id: "p", mode: "individual" });
  assert.equal(freeRooms(t, "normal"), 0);
  assert.equal(freeRooms(release(t, "normal", "A"), "normal"), 1);
  assert.equal(applyField(t, "cash", "12,5").cash, 125);
  assert.equal(applyField(t, "lodging.normal.rooms", "").lodging[1].rooms, null);
});

import { sleep, settleDay } from "../scripts/logic/night.js";

test("the day turns only when everyone present slept or left, clearing the table", () => {
  let t = normalize({ open: true, guests: [{ actorUuid: "A" }, { actorUuid: "B" }],
    lodging: [{ rest: "normal", enabled: true }], menu: [{ id: "m", name: "C", priceCopper: 1, stock: null, deliveryMode: "none" }] });
  t = addLine(t, { lineId: "s", actorUuid: "A", kind: "lodging", refId: "normal", quantity: 2 });
  t = serve(addLine(t, { lineId: "i", actorUuid: "B", kind: "item", refId: "m", quantity: 2 }), "i");
  t = sleep(t, "s", "A");
  assert.equal(t.day, 0);
  assert.throws(() => sleep(t, "s", "A"));
  t = settleDay({ ...t, guests: [{ actorUuid: "A" }] });
  assert.deepEqual([t.day, t.tab.find(l => l.id === "i").lost, t.tab.find(l => l.id === "s").released], [1, 2, false]);
  t = sleep(t, "s", "A");
  assert.deepEqual([t.day, t.tab.find(l => l.id === "s").released], [2, true]);
});

import { departing, endDay } from "../scripts/logic/night.js";

test("ending the day sends away whoever has no stay", () => {
  const t = normalize({ guests: [{ actorUuid: "A" }, { actorUuid: "B" }],
    tab: [{ id: "s", kind: "lodging", released: false, used: 0, quantity: 2, guestActorUuid: "A" }] });
  assert.deepEqual(departing(t).map(g => g.actorUuid), ["B"]);
  const next = endDay(t);
  assert.deepEqual([next.day, next.guests.map(g => g.actorUuid), next.tab[0].used], [1, ["A"], 1]);
});

import { isTavernGood } from "../scripts/integration/tormenta20/catalog.js";

test("bulk import takes only food, and days can be edited", () => {
  assert.deepEqual(["food", "alchemy", "potion", ""].map(subtype => isTavernGood({ type: "consumivel", subtype })), [true, false, false, false]);
  assert.equal(applyField(normalize({ day: 5 }), "day", "2").day, 2);
  assert.equal(applyField(normalize({ day: 5 }), "day", "-1").day, 0);
});

test("category is filled from the item type and drink names", () => {
  const entry = (name, tipo) => ({ name, itemSnapshot: { system: { tipo } } });
  const menu = [entry("Bebida comum", "food"), entry("Gorad Quente", "food"), entry("Prato do Aventureiro", "food"),
    entry("Sopa de Peixe", "food"), entry("Água benta", "alchemy")];
  assert.deepEqual(normalize({ menu }).menu.map(m => m.category), ["Bebidas", "Bebidas", "Comidas", "Comidas", "Outros"]);
});

import { listProducts } from "../scripts/integration/tormenta20/catalog.js";

test("the catalog reads loaded documents, where module fixes apply", async () => {
  const wine = { uuid: "u", type: "consumivel", name: "Vinho Elfico", system: { tipo: "food" } };
  const pack = { documentName: "Item", metadata: { packageName: "m", label: "p" }, getDocuments: async () => [wine],
    getIndex: async () => [{ ...wine, system: { tipo: "" } }] };
  globalThis.game = { packs: [pack], items: [], system: { id: "tormenta20" }, modules: new Map() };
  assert.equal((await listProducts()).filter(isTavernGood).length, 1);
});
