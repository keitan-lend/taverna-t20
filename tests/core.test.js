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
