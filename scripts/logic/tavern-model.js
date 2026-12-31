import { REST_TYPES } from "./tab.js";
import { silverToCopper } from "./money.js";
import { TYPES, shopCategory } from "./types.js";

/** Base price per night, in copper (T$ 0,5 / 4 / 20). */
export const BASE_LODGING = { ruim: 0, normal: 5, confortavel: 40, luxuoso: 200 };
// The system files food and drink under the same type, so drinks are told apart by name.
const DRINK = /(?<!\p{L})(bebida|gorad|cerveja|vinho|hidromel|rum|licor|suco|chá|café|leite|aguardente|cachaça|sidra|água(?! benta))(?!\p{L})/iu;
function categoryOf(m, place) {
  if (place !== "taverna") return m.itemSnapshot ? shopCategory(place, m.itemSnapshot, m.name) : "Outros";
  const type = m.itemSnapshot?.system?.tipo;
  if (type === "potion") return "Poções";
  if (m.itemSnapshot && DRINK.test(m.name ?? "")) return "Bebidas";
  return type === "food" ? "Comidas" : "Outros";
}

function lodgingOf(rest, saved) {
  const row = { rest, enabled: false, custom: false, rooms: null, ...saved };
  // Taverns saved before 0.5.0 keep a typed price; a zero there meant "never set".
  if (!row.custom && !row.priceCopper) row.priceCopper = BASE_LODGING[rest];
  return row;
}

export function normalize(data = {}) {
  const place = Object.hasOwn(TYPES, data.type) ? data.type : "taverna";
  return {
    schemaVersion: 1,
    type: place,
    name: data.name || TYPES[place].label,
    description: data.description ?? "",
    img: data.img ?? "",
    host: data.host ?? "",
    open: Boolean(data.open),
    cash: data.cash ?? 0,
    priceModifier: Math.max(-100, Math.trunc(Number(data.priceModifier) || 0)),
    hours: data.hours ?? "",
    autoHours: Boolean(data.autoHours), opensAt: data.opensAt || "18:00", closesAt: data.closesAt || "02:00",
    advanceClock: Boolean(data.advanceClock),
    day: data.day ?? 0, slept: data.slept ?? [],
    menu: (data.menu ?? []).map(m => ({ ...m, category: m.category ?? categoryOf(m, place) })),
    lodging: Object.keys(REST_TYPES).map(rest => lodgingOf(rest, data.lodging?.find(l => l.rest === rest))),
    guests: data.guests ?? [], tab: (data.tab ?? []).map(l => l.kind === "item" ? { served: 0, consumed: 0, lost: 0, ...l } : { released: false, ...l }), ledger: data.ledger ?? [], payments: data.payments ?? []
  };
}

/** Price charged today: menu price plus the house modifier. */
export function effectivePrice(tavern, priceCopper) {
  return Math.max(0, Math.round(priceCopper * (100 + tavern.priceModifier) / 100));
}

/** Applies one form field. Paths: "name", "menu.<id>.price", "lodging.<rest>.enabled". */
export function applyField(tavern, path, value) {
  const next = structuredClone(tavern);
  const [root, key, field] = path.split(".");
  if (root === "day") next.day = Math.max(0, Math.trunc(Number(value) || 0));
  else if (root === "cash") {
    const text = String(value).trim().replace(",", ".");
    if (text !== "") next.cash = Math.max(0, silverToCopper(text));
  }
  else if (!field) next[root] = value;
  else {
    const row = next[root].find(r => (root === "lodging" ? r.rest : r.id) === key);
    if (!row) return next;
    if (field === "price" && root === "lodging") {
      const text = String(value).trim().replace(",", ".");
      row.custom = text !== "";
      row.priceCopper = row.custom ? Math.max(0, silverToCopper(text)) : 0;
    }
    else if (field === "price") row.priceCopper = Math.max(0, silverToCopper(String(value).replace(",", ".")));
    else if (field === "stock" || field === "rooms") row[field] = String(value).trim() === "" ? null : Math.max(0, Math.trunc(Number(value) || 0));
    else row[field] = value;
  }
  return normalize(next);
}
