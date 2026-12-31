import test from "node:test";
import assert from "node:assert/strict";
import { crossed, isOpenAt, rested, toSeconds } from "../scripts/logic/clock.js";
import { normalize } from "../scripts/logic/tavern-model.js";
import { sleep, endDay } from "../scripts/logic/night.js";

const h = n => n * 3600;
const night = { opensAt: "18:00", closesAt: "02:00", open: false };

test("horário que atravessa a meia-noite", () => {
  assert.equal(isOpenAt(night, h(18)), true);
  assert.equal(isOpenAt(night, h(25)), true);
  assert.equal(isOpenAt(night, h(26)), false);
  assert.equal(isOpenAt(night, h(12)), false);
  assert.equal(toSeconds("24:00"), null);
});

test("só muda ao cruzar um horário", () => {
  assert.equal(crossed(night, h(12), h(13)), false);
  assert.equal(crossed(night, h(17), h(18)), true);
  assert.equal(crossed(night, h(3), h(27)), true);
});

const stay = (id, who) => ({ id, kind: "lodging", rest: "luxuoso", guestActorUuid: who, quantity: 2, used: 0, released: false });

test("quem passa a noite descansa uma vez", () => {
  const t = normalize({ guests: [{ actorUuid: "a" }, { actorUuid: "b" }], tab: [stay("1", "a"), stay("2", "b")] });
  const slept = sleep(t, "1", "a");
  assert.deepEqual(rested(t, slept), [{ actorUuid: "a", rest: "luxuoso" }]);
  assert.deepEqual(rested(slept, endDay(slept)), [{ actorUuid: "b", rest: "luxuoso" }]);
});
