// Ordered -> served by the GM -> consumed by the player, or lost (still charged).
// A line is followed wherever it is: open tab, payment in progress or ledger.
export const allLines = t => [...t.tab, ...t.payments.flatMap(p => p.lines), ...t.ledger.flatMap(e => e.lines)];

export const isTracked = l => l.kind === "item" && l.deliveryMode === "none" && l.served !== undefined;
export const onTable = l => l.served - l.consumed - l.lost;
export const isOpen = l => isTracked(l) && l.consumed + l.lost < l.quantity;

function change(tavern, lineId, apply) {
  const next = structuredClone(tavern);
  const line = allLines(next).find(l => l.id === lineId && isTracked(l));
  if (!line) throw new Error("Pedido não encontrado.");
  apply(line);
  return next;
}

export const serve = (tavern, lineId) => change(tavern, lineId, l => { l.served = l.quantity; });
export const lose = (tavern, lineId) => change(tavern, lineId, l => { l.lost += onTable(l); });

/** `expected` is what the player saw: a double click consumes only once. */
export const consume = (tavern, lineId, expected) => change(tavern, lineId, l => {
  if (l.consumed !== expected) return;
  if (onTable(l) < 1) throw new Error("Não há nada servido para consumir.");
  l.consumed += 1;
});

export function status(l) {
  return [onTable(l) && `${onTable(l)} na mesa`, l.quantity - l.served && `${l.quantity - l.served} a servir`,
    l.consumed && `${l.consumed} consumido(s)`, l.lost && `${l.lost} perdido(s)`].filter(Boolean).join(", ");
}
