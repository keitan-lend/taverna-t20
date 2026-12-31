// Players ask, the active GM validates and writes.
import * as Store from "./tavern-store.js";
import { afterNight } from "./time.js";
import { addLine, removeLine } from "../logic/order.js";
import { sleep, settleDay } from "../logic/night.js";
import { allLines, consume } from "../logic/consumption.js";

const CHANNEL = "module.taverna-t20";
const waiting = new Map();

function ownedActor(user, uuid) {
  const actor = game.actors.find(a => a.uuid === uuid && a.type === "character");
  if (!actor?.testUserPermission(user, "OWNER")) throw new Error("Este personagem não é seu.");
  return actor;
}

async function handle(userId, { action, tavernId, actorUuid, lineId, kind, refId, quantity, expected }) {
  const user = game.users.get(userId);
  const actor = ownedActor(user, actorUuid);
  if (!Store.get(tavernId)) throw new Error("Estabelecimento não encontrado.");
  let consumed, before;
  await Store.update(tavernId, tavern => {
    consumed = null;
    before = tavern;
    const others = tavern.guests.filter(g => g.actorUuid !== actorUuid);
    if (action === "enter") {
      if (!tavern.open) throw new Error("Estabelecimento fechado.");
      return { ...tavern, guests: [...others, { actorUuid, name: actor.name }] };
    }
    if (action === "leave") return settleDay({ ...tavern, guests: others }); // the tab stays
    if (action === "order") return addLine(tavern, { lineId, actorUuid, actorName: actor.name, kind, refId, quantity });
    if (action === "cancel") {
      const line = tavern.tab.find(l => l.id === lineId && l.guestActorUuid === actorUuid);
      if (!line) throw new Error("Pedido não é seu.");
      if (line.used) throw new Error("A estadia já começou: fale com o mestre.");
      if (line.served) throw new Error("Já foi servido: fale com o mestre.");
      return removeLine(tavern, lineId);
    }
    if (action === "sleep") {
      if (others.length === tavern.guests.length) throw new Error("Entre no local primeiro.");
      const stay = allLines(tavern).find(l => l.id === lineId);
      if (stay && (stay.used ?? 0) !== expected) return tavern; // double click
      return sleep(tavern, lineId, actorUuid);
    }
    if (action === "consume") {
      const line = allLines(tavern).find(l => l.id === lineId && l.guestActorUuid === actorUuid);
      if (!line) throw new Error("Pedido não é seu.");
      if (others.length === tavern.guests.length) throw new Error("Entre no local para consumir.");
      if (line.consumed === expected) consumed = line.name;
      return consume(tavern, lineId, expected);
    }
    throw new Error("Ação desconhecida.");
  });
  const after = Store.get(tavernId);
  await afterNight(before, after);
  if (after.day > before.day) await ChatMessage.create({
    content: `Passou um dia em ${foundry.utils.escapeHTML(Store.get(tavernId).name)}.`,
    whisper: ChatMessage.getWhisperRecipients("GM").map(u => u.id)
  });
  if (consumed) await ChatMessage.create({
    content: `${foundry.utils.escapeHTML(actor.name)} consumiu ${foundry.utils.escapeHTML(consumed)}.`,
    whisper: ChatMessage.getWhisperRecipients("GM").map(u => u.id)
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
