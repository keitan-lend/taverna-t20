// Not atomic: several documents change. Every step is safe to repeat, so a failure is resumed.
import { startPayment, finishPayment, abortPayment } from "../logic/payment.js";

export function paymentService({ store, adapter, findActor, now = () => Date.now(), warn = () => {} }) {
  const busy = new Set();

  async function exclusive(key, work) {
    if (busy.has(key)) throw new Error("Este pagamento já está em andamento.");
    busy.add(key);
    try { return await work(); } finally { busy.delete(key); }
  }

  async function resume(tavernId, paymentId) {
    return exclusive(paymentId, async () => {
      const payment = store.get(tavernId).payments.find(p => p.id === paymentId);
      if (!payment) return;
      for (const share of payment.shares) {
        const actor = await findActor(share.actorUuid);
        if (!actor) throw new Error(`Pagador não encontrado: ${share.name}.`);
        const result = await adapter.applyDebit(actor, share.amount, paymentId);
        if (result === "insufficient") throw new Error(`${share.name} não tem dinheiro suficiente.`);
      }
      for (const line of payment.lines) {
        if (line.deliveryMode !== "inventory" || !line.itemSnapshot) continue;
        const actor = await findActor(line.guestActorUuid);
        if (!actor) { warn(`${line.name} não foi entregue: personagem não existe mais.`); continue; }
        await adapter.deliverItem(actor, line.itemSnapshot, line.quantity, `${paymentId}-${line.id}`);
      }
      await store.update(tavernId, t => finishPayment(t, paymentId, now()));
    });
  }

  async function pay(tavernId, { id, guestUuid, payers }) {
    // Check every balance before touching anything.
    const draft = startPayment(store.get(tavernId), { id, guestUuid, payers }).payments.at(-1);
    for (const share of draft.shares) {
      const actor = await findActor(share.actorUuid);
      if (!actor || adapter.getActorWealth(actor) < share.amount) throw new Error(`${share.name} não tem dinheiro suficiente.`);
    }
    await store.update(tavernId, t => startPayment(t, { id, guestUuid, payers }));
    return resume(tavernId, id);
  }

  /** Only before everyone has paid; whoever already paid is refunded. */
  async function abort(tavernId, paymentId) {
    return exclusive(paymentId, async () => {
      const payment = store.get(tavernId).payments.find(p => p.id === paymentId);
      if (!payment) return;
      const actors = await Promise.all(payment.shares.map(s => findActor(s.actorUuid)));
      if (actors.every(a => a && adapter.hasPaid(a, paymentId))) throw new Error("Todos já pagaram: use Retomar.");
      for (const actor of actors) if (actor) await adapter.refundDebit(actor, paymentId);
      await store.update(tavernId, t => abortPayment(t, paymentId));
    });
  }

  return { pay, resume, abort };
}
