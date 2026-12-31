// Players spend their nights; the day turns when everyone present has slept (or left).
import { allLines, isTracked, onTable } from "./consumption.js";

export const isActiveStay = l => l.kind === "lodging" && l.released === false && (l.used ?? 0) < l.quantity;

export function sleep(tavern, lineId, actorUuid) {
  const next = structuredClone(tavern);
  const line = allLines(next).find(l => l.id === lineId && l.guestActorUuid === actorUuid && isActiveStay(l));
  if (!line) throw new Error("Estadia não encontrada.");
  if (next.slept.includes(actorUuid)) throw new Error("Você já passou a noite: aguarde os demais.");
  line.used = (line.used ?? 0) + 1;
  next.slept.push(actorUuid);
  return settleDay(next);
}

/** `force` is the GM ending the day: whoever is present with a stay spends a night too. */
export function settleDay(tavern, force = false) {
  const everyone = tavern.slept.length > 0 && tavern.guests.every(g => tavern.slept.includes(g.actorUuid));
  if (!force && !everyone) return tavern;
  const next = structuredClone(tavern);
  const lines = allLines(next);
  if (force) {
    for (const g of next.guests.filter(g => !next.slept.includes(g.actorUuid))) {
      const stay = lines.find(l => l.guestActorUuid === g.actorUuid && isActiveStay(l));
      if (stay) stay.used = (stay.used ?? 0) + 1;
    }
  }
  for (const l of lines) {
    if (isTracked(l) && onTable(l) > 0) l.lost += onTable(l); // the table is cleared
    if (l.kind === "lodging" && l.released === false && (l.used ?? 0) >= l.quantity) l.released = true; // check-out
  }
  next.day += 1;
  next.slept = [];
  return next;
}

/** Present guests with no night to spend: when the GM ends the day they settle up and leave. */
export function departing(tavern) {
  const lines = allLines(tavern);
  return tavern.guests.filter(g => !tavern.slept.includes(g.actorUuid)
    && !lines.some(l => l.guestActorUuid === g.actorUuid && isActiveStay(l)));
}

export function endDay(tavern) {
  const out = new Set(departing(tavern).map(g => g.actorUuid));
  const next = settleDay(tavern, true);
  return { ...next, guests: next.guests.filter(g => !out.has(g.actorUuid)) };
}
