// The only file that knows Tormenta20 field names.
import { planDebit, silverToCopper, wealthToCopper } from "../../logic/money.js";

const ID = "taverna-t20";

export const getPlayerCharacters = () => game.actors.filter(a => a.type === "character" && a.hasPlayerOwner);
export const getItemPrice = item => silverToCopper(item.system?.preco);
export const getActorWealth = actor => wealthToCopper(actor.system.dinheiro);

export const hasPaid = (actor, paymentId) => actor.getFlag(ID, `payments.${paymentId}`) != null;

/** Gives the value back (as TO/TP/TC) and clears the marker in the same update. */
export async function refundDebit(actor, paymentId) {
  if (!hasPaid(actor, paymentId)) return;
  const amount = actor.getFlag(ID, `payments.${paymentId}`);
  const money = actor.system.dinheiro;
  await actor.update({
    "system.dinheiro.to": (Number(money.to) || 0) + Math.floor(amount / 100),
    "system.dinheiro.tp": (Number(money.tp) || 0) + Math.floor((amount % 100) / 10),
    "system.dinheiro.tc": (Number(money.tc) || 0) + (amount % 10),
    [`flags.${ID}.payments.${paymentId}`]: null
  });
}

/** Debits once per paymentId: the marker is saved in the same update as the coins. */
export async function applyDebit(actor, amount, paymentId) {
  if (hasPaid(actor, paymentId)) return "already-paid";
  const wallet = planDebit(actor.system.dinheiro, amount);
  if (!wallet) return "insufficient";
  await actor.update({
    "system.dinheiro.tl": wallet.tl,
    "system.dinheiro.to": wallet.to,
    "system.dinheiro.tp": wallet.tp,
    "system.dinheiro.tc": wallet.tc,
    [`flags.${ID}.payments.${paymentId}`]: amount
  });
  return "paid";
}

/** Stacks on an equal item; deliveryKey (no dots) stops a retry from delivering twice. */
export async function deliverItem(actor, snapshot, quantity, deliveryKey) {
  if (actor.items.some(i => i.getFlag(ID, `delivered.${deliveryKey}`))) return;
  const source = snapshot.flags?.[ID]?.sourceUuid;
  const existing = actor.items.find(i => i.type === snapshot.type && i.name === snapshot.name
    && (!source || i.getFlag(ID, "sourceUuid") === source));
  if (existing) {
    return existing.update({ "system.qtd": existing.system.qtd + quantity, [`flags.${ID}.delivered.${deliveryKey}`]: true });
  }
  const data = foundry.utils.deepClone(snapshot);
  delete data._id;
  data.system.qtd = quantity;
  foundry.utils.setProperty(data, `flags.${ID}.delivered.${deliveryKey}`, true);
  return actor.createEmbeddedDocuments("Item", [data]);
}

// Same values as the system's rest dialog.
const REST_QUALITY = { ruim: 0.5, normal: 1, confortavel: 2, luxuoso: 3 };
export const applyRest = (actor, rest) => actor.descanso(REST_QUALITY[rest] ?? 1);
