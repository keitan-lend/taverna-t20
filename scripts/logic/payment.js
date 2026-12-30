// Pure states of a settlement: tab -> payments (processing) -> ledger.
import { total } from "./tab.js";

export function splitShares(amount, payers) {
  const base = Math.floor(amount / payers.length), extra = amount % payers.length;
  return payers.map((p, i) => ({ ...p, amount: base + (i < extra ? 1 : 0) }));
}

/** Moves the lines out of the tab, so they cannot be charged or cancelled twice. */
export function startPayment(tavern, { id, guestUuid = null, payers }) {
  const next = structuredClone(tavern);
  const lines = next.tab.filter(l => !guestUuid || l.guestActorUuid === guestUuid);
  if (!lines.length) throw new Error("Não há pedidos para cobrar.");
  if (!payers.length) throw new Error("Escolha quem vai pagar.");
  next.tab = next.tab.filter(l => !lines.includes(l));
  next.payments.push({ id, lines, total: total(lines), shares: splitShares(total(lines), payers) });
  return next;
}

export function finishPayment(tavern, id, date) {
  const next = structuredClone(tavern);
  const payment = next.payments.find(p => p.id === id);
  if (!payment) return next; // already booked
  next.payments = next.payments.filter(p => p.id !== id);
  next.cash += payment.total;
  next.ledger.push({ id, date, total: payment.total, shares: payment.shares,
    lines: payment.lines.map(({ itemSnapshot, ...line }) => line) });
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
