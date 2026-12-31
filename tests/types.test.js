import test from "node:test";
import assert from "node:assert/strict";
import { fitsType, isBulkGood } from "../scripts/integration/tormenta20/catalog.js";
import { normalize } from "../scripts/logic/tavern-model.js";
import { addLine } from "../scripts/logic/order.js";

const item = (type, subtype = "", name = "x") => ({ type, subtype, name, pack: "tormenta20.equipamentos" });

test("cada tipo aceita os seus itens", () => {
  assert.equal(fitsType("armeiro", item("arma")), true);
  assert.equal(fitsType("armeiro", item("equipamento", "esoterico")), false);
  assert.equal(fitsType("mistico", item("consumivel", "potion")), true);
  assert.equal(fitsType("templo", item("equipamento", "traje", "Símbolo Sagrado")), true);
  assert.equal(fitsType("templo", item("consumivel", "alchemy", "Água benta")), true);
  assert.equal(fitsType("taverna", item("arma")), false);
  assert.equal(isBulkGood("armeiro", { ...item("arma"), pack: "tormenta20.equipamentos-magicos" }), false);
});

test("categorias seguem o tipo; salvos antigos viram taverna", () => {
  assert.equal(normalize({}).type, "taverna");
  const menu = [{ name: "Escudo leve", itemSnapshot: { type: "equipamento", system: { tipo: "escudo" } } }];
  assert.equal(normalize({ type: "armeiro", menu }).menu[0].category, "Escudos");
});

test("armeiro não vende hospedagem", () => {
  const shop = normalize({ type: "armeiro", open: true, guests: [{ actorUuid: "a" }], lodging: [{ rest: "normal", enabled: true }] });
  assert.throws(() => addLine(shop, { lineId: "1", actorUuid: "a", kind: "lodging", refId: "normal", quantity: 1 }));
});
