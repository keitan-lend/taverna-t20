// One tab for food, drink and lodging. Prices are frozen on the line.
export const REST_TYPES = { ruim: 0.5, normal: 1, confortavel: 2, luxuoso: 3 };

export function itemLine({ id, guestActorUuid, name, unitPriceCopper, quantity, deliveryMode = "none", itemSnapshot = null }) {
  return check({ id, kind: "item", guestActorUuid, name, unitPriceCopper, quantity, deliveryMode, itemSnapshot });
}

export function lodgingLine({ id, guestActorUuid, rest, unitPriceCopper, nights = 1 }) {
  if (!Object.hasOwn(REST_TYPES, rest)) throw new Error("invalid rest type");
  return check({ id, kind: "lodging", guestActorUuid, name: `Hospedagem (${rest})`, rest, unitPriceCopper, quantity: nights, deliveryMode: "none" });
}

function check(line) {
  if (!Number.isInteger(line.quantity) || line.quantity < 1) throw new Error("invalid quantity");
  if (!Number.isInteger(line.unitPriceCopper) || line.unitPriceCopper < 0) throw new Error("invalid price");
  return line;
}

export function total(lines) {
  return lines.reduce((sum, l) => sum + l.unitPriceCopper * l.quantity, 0);
}
