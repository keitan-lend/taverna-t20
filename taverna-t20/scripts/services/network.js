// Players ask, the active GM validates and writes.
import * as Store from "./tavern-store.js";
import { addLine, removeLine } from "../logic/order.js";

const CHANNEL = "module.taverna-t20";
const waiting = new Map();

function ownedActor(user, uuid) {
  const actor = game.actors.find(a => a.uuid === uuid && a.type === "character");
  if (!actor?.testUserPermission(user, "OWNER")) throw new Error("Este personagem não é seu.");
  return actor;
}

async function handle(userId, { action, tavernId, actorUuid, lineId, kind, refId, quantity }) {
  const user = game.users.get(userId);
  const actor = ownedActor(user, actorUuid);
  if (!Store.get(tavernId)) throw new Error("Taverna não encontrada.");
  await Store.update(tavernId, tavern => {
    const others = tavern.guests.filter(g => g.actorUuid !== actorUuid);
    if (action === "enter") {
      if (!tavern.open) throw new Error("Taverna fechada.");
      return { ...tavern, guests: [...others, { actorUuid, name: actor.name }] };
    }
    if (action === "leave") return { ...tavern, guests: others }; // the tab stays
    if (action === "order") return addLine(tavern, { lineId, actorUuid, actorName: actor.name, kind, refId, quantity });
    if (action === "cancel") {
      if (!tavern.tab.some(l => l.id === lineId && l.guestActorUuid === actorUuid)) throw new Error("Pedido não é seu.");
      return removeLine(tavern, lineId);
    }
    throw new Error("Ação desconhecida.");
  });
}

export function request(data) {
  if (game.user.isActiveGM) return handle(game.user.id, data);
  if (!game.users.activeGM) return Promise.reject(new Error("Não há mestre conectado."));
  const id = foundry.utils.randomID();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { waiting.delete(id); reject(new Error("O mestre não respondeu.")); }, 10000);
    waiting.set(id, { resolve, reject, timer });
    game.socket.emit(CHANNEL, { kind: "request", id, userId: game.user.id, data });
  });
}

export function register() {
  game.socket.on(CHANNEL, async (message, senderId) => {
    if (message.kind === "request" && game.user.isActiveGM) {
      const userId = senderId ?? message.userId;
      const reply = { kind: "response", id: message.id, to: userId };
      try { await handle(userId, message.data); }
      catch (error) { reply.error = error.message; }
      game.socket.emit(CHANNEL, reply);
    }
    if (message.kind === "response" && message.to === game.user.id) {
      const pending = waiting.get(message.id);
      if (!pending) return;
      waiting.delete(message.id);
      clearTimeout(pending.timer);
      message.error ? pending.reject(new Error(message.error)) : pending.resolve();
    }
  });
}
