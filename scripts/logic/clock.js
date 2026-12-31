// Opening hours against the world clock, and who spent a night between two states of a tavern.
import { allLines } from "./consumption.js";

const DAY = 86400;

/** "18:30" -> seconds after midnight; null when invalid. */
export function toSeconds(text) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(text ?? "").trim());
  return match && match[1] < 24 && match[2] < 60 ? match[1] * 3600 + match[2] * 60 : null;
}

/** Ranges may cross midnight; equal times mean always open. */
export function isOpenAt(tavern, worldTime) {
  const from = toSeconds(tavern.opensAt), to = toSeconds(tavern.closesAt);
  if (from === null || to === null) return tavern.open;
  const now = ((worldTime % DAY) + DAY) % DAY;
  if (from === to) return true;
  return from < to ? now >= from && now < to : now >= from || now < to;
}

/** True when the clock passed an opening or closing time; a manual change holds until then. */
export const crossed = (tavern, before, after) => [tavern.opensAt, tavern.closesAt].map(toSeconds)
  .some(at => at !== null && Math.floor((before - at) / DAY) !== Math.floor((after - at) / DAY));

export function rested(before, after) {
  const used = new Map(allLines(before).map(l => [l.id, l.used ?? 0]));
  return allLines(after).filter(l => l.kind === "lodging" && (l.used ?? 0) > (used.get(l.id) ?? 0))
    .map(l => ({ actorUuid: l.guestActorUuid, rest: l.rest }));
}
