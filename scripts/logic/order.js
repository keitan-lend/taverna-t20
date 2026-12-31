// Pure rules of the tab. Ordering reserves stock and never touches money or inventory.
import { itemLine, lodgingLine } from "./tab.js";
import { freeRooms, occupants } from "./rooms.js";
import { typeOf } from "./types.js";
import { effectivePrice } from "./tavern-model.js";

const fail = code => { throw new Error(code); };

export function addLine(tavern, { lineId, actorUuid, actorName, kind, refId, quantity }) {
  const next = structuredClone(tavern);
  if (next.tab.some(l => l.id === lineId)) return next; // repeated request
  if (!next.open) fail("Estabelecimento fechado.");
  if (!next.guests.some(g => g.actorUuid === actorUuid)) fail("Entre no local antes de pedir.");
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) fail("Quantidade inválida.");
  const base = { id: lineId, guestActorUuid: actorUuid, quantity };
  let line;
  if (kind === "lodging") {
    const room = next.lodging.find(l => typeOf(next).lodging && l.rest === refId && l.enabled) ?? fail("Hospedagem indisponível.");
    if (!occupants(next, refId).has(actorUuid) && freeRooms(next, refId) === 0) fail("Não há quartos livres.");
    line = lodgingLine({ ...base, rest: room.rest, nights: quantity, unitPriceCopper: effectivePrice(next, room.priceCopper) });
    line.released = false;
    line.used = 0;
  } else {
    const entry = next.menu.find(m => m.id === refId) ?? fail("Produto indisponível.");
    if (entry.stock !== null) {
      if (entry.stock < quantity) fail("Estoque insuficiente.");
      entry.stock -= quantity;
    }
    line = itemLine({ ...base, name: entry.name, unitPriceCopper: effectivePrice(next, entry.priceCopper),
      deliveryMode: entry.deliveryMode, itemSnapshot: entry.itemSnapshot });
    line.menuEntryId = entry.id;
    Object.assign(line, { served: 0, consumed: 0, lost: 0 });
  }
  line.guestName = actorName;
  next.tab.push(line);
  return next;
}

export function removeLine(tavern, lineId) {
  const next = structuredClone(tavern);
  const line = next.tab.find(l => l.id === lineId);
  if (!line) return next;
  const entry = next.menu.find(m => m.id === line.menuEntryId);
  if (entry && entry.stock !== null) entry.stock += line.quantity - (line.served ?? 0); // served units do not come back
  next.tab = next.tab.filter(l => l.id !== lineId);
  return next;
}
