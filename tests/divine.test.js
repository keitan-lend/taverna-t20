import test from "node:test";
import assert from "node:assert/strict";
import { fitsType } from "../scripts/integration/tormenta20/catalog.js";
import { divineGroup, fromDivinePages } from "../scripts/logic/divine.js";
import { normalize } from "../scripts/logic/tavern-model.js";

test("reconhece pelo nome, sem ligar para acentos, ou pela página do livro", () => {
  assert.equal(divineGroup("CALICE CONSAGRADO"), "Itens sagrados");
  assert.equal(divineGroup("Coroa de Flores (Allihanna)"), "Itens litúrgicos");
  assert.equal(divineGroup("Espada longa"), null);
  assert.equal(fromDivinePages("Deuses de Arton p. 52"), true);
  assert.equal(fromDivinePages("Deuses de Arton, pág. 120"), false);
  assert.equal(fitsType("templo", { type: "equipamento", subtype: "esoterico", name: "Estola" }), true);
});

test("o templo separa por categoria", () => {
  const menu = [{ name: "Pão de Thwor", itemSnapshot: { type: "consumivel", system: { tipo: "food" } } }];
  assert.equal(normalize({ type: "templo", menu }).menu[0].category, "Alimentos divinos");
});
