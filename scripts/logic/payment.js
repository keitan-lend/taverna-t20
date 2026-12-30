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

export function finishPayment(tavern, id, date) {
  const next = structuredClone(tavern);
  const payment = next.payments.find(p => p.id === id);
  if (!payment) return next; // already booked
  next.payments = next.payments.filter(p => p.id !== id);
  next.cash += payment.total;
  next.ledger.push({ id, date, total: payment.total, shares: payment.shares,
    lines: payment.lines.map(({ itemSnapshot, ...line }) =>
      ({ ...line, itemUuid: itemSnapshot?.flags?.["taverna-t20"]?.sourceUuid ?? null,
      ...(line.deliveryMode === "none" && itemSnapshot ? { itemSnapshot } : {}) })) });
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
