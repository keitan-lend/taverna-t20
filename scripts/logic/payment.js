// Pure states of a settlement: tab -> payments (processing) -> ledger.
import { total } from "./tab.js";

export function splitShares(amount, payers) {
  const base = Math.floor(amount / payers.length), extra = amount % payers.length;
  return payers.map((p, i) => ({ ...p, amount: base + (i < extra ? 1 : 0) }));
}

/** Each guest pays exactly what they ordered. */
function ownShares(lines) {
  const guests = new Map(lines.map(l => [l.guestActorUuid, l.guestName]));
  return [...guests].map(([actorUuid, name]) => ({ actorUuid, name, amount: total(lines.filter(l => l.guestActorUuid === actorUuid)) }));
}

/** Moves the lines out of the tab, so they cannot be charged or cancelled twice. */
export function startPayment(tavern, { id, guestUuid = null, payers = [], mode = "equal" }) {
  const next = structuredClone(tavern);
  const lines = next.tab.filter(l => !guestUuid || l.guestActorUuid === guestUuid);
  if (!lines.length) throw new Error("Não há pedidos para cobrar.");
  if (mode === "equal" && !payers.length) throw new Error("Escolha quem vai pagar.");
  next.tab = next.tab.filter(l => !lines.includes(l));
  next.payments.push({ id, lines, total: total(lines), shares: mode === "individual" ? ownShares(lines) : splitShares(total(lines), payers) });
  return next;
}

/** What each character actually consumed in a booked payment, whoever paid. */
export function consumptionByGuest(entry) {
  const guests = new Map();
  for (const l of entry.lines) {
    const g = guests.get(l.guestActorUuid) ?? { actorUuid: l.guestActorUuid, name: l.guestName, lines: [], total: 0 };
    g.lines.push(l);
    g.total += l.quantity * l.unitPriceCopper;
    guests.set(l.guestActorUuid, g);
  }
  return [...guests.values()];
}

/** Ledger copy of the lines: no snapshot unless it is still needed to consume. */
const bookLines = lines => lines.map(({ itemSnapshot, ...line }) =>
  ({ ...line, itemUuid: itemSnapshot?.flags?.["taverna-t20"]?.sourceUuid ?? null,
    ...(line.deliveryMode === "none" && itemSnapshot ? { itemSnapshot } : {}) }));

export function finishPayment(tavern, id, date) {
  const next = structuredClone(tavern);
  const payment = next.payments.find(p => p.id === id);
  if (!payment) return next; // already booked
  next.payments = next.payments.filter(p => p.id !== id);
  next.cash += payment.total;
  next.ledger.push({ id, date, total: payment.total, shares: payment.shares, lines: bookLines(payment.lines) });
  return next;
}

/** Removes a ledger record. Never refunds; the cash only changes if asked. */
export function removeEntry(tavern, id, fromCash = false) {
  const next = structuredClone(tavern);
  const entry = next.ledger.find(e => e.id === id);
  if (!entry) return next;
  next.ledger = next.ledger.filter(e => e.id !== id);
  if (fromCash) next.cash = Math.max(0, next.cash - entry.total);
  return next;
}

export function abortPayment(tavern, id) {
  const next = structuredClone(tavern);
  const payment = next.payments.find(p => p.id === id);
  if (!payment) return next;
  next.payments = next.payments.filter(p => p.id !== id);
  next.tab.push(...payment.lines);
  return next;
}

/** Open tabs of characters who already left the tavern. */
export function debts(tavern) {
  const present = new Set(tavern.guests.map(g => g.actorUuid));
  return ownShares(tavern.tab.filter(l => !present.has(l.guestActorUuid)))
    .map(({ amount, ...d }) => ({ ...d, total: amount, lines: tavern.tab.filter(l => l.guestActorUuid === d.actorUuid) }));
}

/** Waives a debt: nothing is charged or delivered; what never left the counter returns to stock. */
export function forgive(tavern, actorUuid, id, date) {
  const next = structuredClone(tavern);
  if (!debts(next).some(d => d.actorUuid === actorUuid)) return next;
  const lines = next.tab.filter(l => l.guestActorUuid === actorUuid);
  next.tab = next.tab.filter(l => l.guestActorUuid !== actorUuid);
  for (const l of lines) {
    if (l.kind !== "item") continue;
    const entry = next.menu.find(m => m.id === l.menuEntryId);
    const kept = l.quantity - (l.deliveryMode === "none" ? l.served ?? 0 : 0);
    if (entry && entry.stock !== null) entry.stock += kept;
    if (l.deliveryMode === "none") Object.assign(l, { served: l.quantity, lost: l.quantity - (l.consumed ?? 0) });
  }
  next.ledger.push({ id, date, total: 0, forgiven: total(lines), shares: [], lines: bookLines(lines) });
  return next;
}
