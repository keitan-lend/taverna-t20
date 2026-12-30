import { REST_TYPES } from "./tab.js";
import { silverToCopper } from "./money.js";

export function normalize(data = {}) {
  return {
    schemaVersion: 1,
    name: data.name || "Nova taverna",
    description: data.description ?? "",
    img: data.img ?? "",
    host: data.host ?? "",
    open: Boolean(data.open),
    cash: data.cash ?? 0,
    priceModifier: Math.max(-100, Math.trunc(Number(data.priceModifier) || 0)),
    menu: data.menu ?? [],
    lodging: Object.keys(REST_TYPES).map(rest => ({
      rest, enabled: false, priceCopper: 0, ...data.lodging?.find(l => l.rest === rest)
    })),
    guests: data.guests ?? [], tab: data.tab ?? [], ledger: data.ledger ?? [], payments: data.payments ?? []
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
  if (!field) next[root] = value;
  else {
    const row = next[root].find(r => (root === "lodging" ? r.rest : r.id) === key);
    if (!row) return next;
    if (field === "price") row.priceCopper = Math.max(0, silverToCopper(String(value).replace(",", ".")));
    else if (field === "stock") row.stock = String(value).trim() === "" ? null : Math.max(0, Math.trunc(Number(value) || 0));
    else row[field] = value;
  }
  return normalize(next);
}
