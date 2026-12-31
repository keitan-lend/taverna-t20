// Runs on the active GM: rest on the sheet, the calendar day and opening hours.
import * as Store from "./tavern-store.js";
import * as adapter from "../integration/tormenta20/adapter.js";
import { crossed, isOpenAt, rested } from "../logic/clock.js";

/** Call after any change that may have spent a night. A failure never undoes the night. */
export async function afterNight(before, after) {
  for (const { actorUuid, rest } of rested(before, after)) {
    try { await adapter.applyRest(await fromUuid(actorUuid), rest); }
    catch (error) {
      console.error("Taverna T20 |", error);
      ui.notifications.warn("Não foi possível aplicar um descanso: use o Descanso do sistema.");
    }
  }
  if (after.advanceClock && after.day > before.day) await game.time.advance(86400);
}

export function registerClock() {
  Hooks.on("updateWorldTime", async (worldTime, delta) => {
    if (!game.user.isActiveGM) return;
    for (const { id, tavern } of Store.list()) {
      if (!tavern.autoHours || !crossed(tavern, worldTime - delta, worldTime)) continue;
      if (isOpenAt(tavern, worldTime) === tavern.open) continue;
      await Store.update(id, t => ({ ...t, open: isOpenAt(t, game.time.worldTime) }));
    }
  });
}
