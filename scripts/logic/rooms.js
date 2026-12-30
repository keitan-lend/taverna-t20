// One room per character and rest type, held from the order until the GM frees it (paying does not).
import { allLines } from "./consumption.js";

const isStay = l => l.kind === "lodging" && l.released === false;

export const occupants = (tavern, rest) => new Map(allLines(tavern)
  .filter(l => isStay(l) && l.rest === rest).map(l => [l.guestActorUuid, l.guestName]));

/** null means unlimited. */
export function freeRooms(tavern, rest) {
  const rooms = tavern.lodging.find(l => l.rest === rest)?.rooms ?? null;
  return rooms === null ? null : Math.max(0, rooms - occupants(tavern, rest).size);
}

export function release(tavern, rest, actorUuid) {
  const next = structuredClone(tavern);
  for (const l of allLines(next)) if (isStay(l) && l.rest === rest && l.guestActorUuid === actorUuid) l.released = true;
  return next;
}
