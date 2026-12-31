import test from "node:test";
import assert from "node:assert/strict";
import { debts, forgive, removeEntry } from "../scripts/logic/payment.js";
import { normalize } from "../scripts/logic/tavern-model.js";

const line = (id, who, extra = {}) => ({ id, kind: "item", guestActorUuid: who, guestName: who, name: "Item",
  quantity: 3, unitPriceCopper: 10, deliveryMode: "none", menuEntryId: "m", served: 1, consumed: 1, lost: 0, ...extra });
const tavern = () => normalize({ cash: 50, guests: [{ actorUuid: "dentro" }],
  menu: [{ id: "m", name: "Item", stock: 0, category: "Outros" }], tab: [line("1", "fora"), line("2", "dentro")] });

test("só deve quem saiu", () => {
  assert.deepEqual(debts(tavern()).map(d => [d.actorUuid, d.total]), [["fora", 30]]);
});

test("perdoar não mexe no caixa e devolve o que não saiu do balcão", () => {
  const next = forgive(tavern(), "fora", "p", 1);
  assert.equal(next.cash, 50);
  assert.equal(next.menu[0].stock, 2);
  assert.deepEqual(next.tab.map(l => l.id), ["2"]);
  assert.equal(next.ledger[0].forgiven, 30);
  assert.equal(removeEntry(next, "p", true).cash, 50);
  assert.equal(forgive(next, "fora", "q", 2).ledger.length, 1);
});

test("quem está presente não é perdoado", () => {
  assert.equal(forgive(tavern(), "dentro", "p", 1).tab.length, 2);
});
