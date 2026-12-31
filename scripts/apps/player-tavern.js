import { typeOf } from "../logic/types.js";
import * as Store from "../services/tavern-store.js";
import { useItem } from "../integration/tormenta20/use.js";
import { request } from "../services/network.js";
import { effectivePrice } from "../logic/tavern-model.js";
import { formatCopper } from "../logic/money.js";
import { total } from "../logic/tab.js";
import { isActiveStay } from "../logic/night.js";
import { freeRooms, occupants } from "../logic/rooms.js";
import { allLines, isOpen, onTable, status } from "../logic/consumption.js";

const { ApplicationV2 } = foundry.applications.api;
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const REST = { ruim: "Ruim", normal: "Comum", confortavel: "Confortável", luxuoso: "Luxuoso" };
const button = (action, label, extra = "") => `<button type="button" data-action="${action}" ${extra}>${label}</button>`;
const options = (list, selected) => list.map(([v, l]) => `<option value="${v}" ${v === selected ? "selected" : ""}>${esc(l)}</option>`).join("");

export class PlayerTavern extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "taverna-t20-player",
    classes: ["taverna-t20", "tv-player"],
    window: { title: "Estabelecimentos", resizable: true },
    position: { width: 1150, height: 850 },
    actions: {
      enter() { return this.send({ action: "enter" }); },
      leave() { return this.send({ action: "leave" }); },
      order(event, target) {
        const quantity = Number(target.closest("tr").querySelector("input").value);
        return this.send({ action: "order", lineId: foundry.utils.randomID(),
          kind: target.dataset.kind, refId: target.dataset.id, quantity });
      },
      sleep(event, target) { return this.send({ action: "sleep", lineId: target.dataset.id, expected: Number(target.dataset.used) }); },
      consume(event, target) { return this.consumeLine(target.dataset.id, Number(target.dataset.consumed)); },
      cancel(event, target) { return this.send({ action: "cancel", lineId: target.dataset.id }); }
    }
  };

  constructor(options = {}) {
    super({ position: { width: Math.min(1150, window.innerWidth - 40), height: Math.min(850, window.innerHeight - 60) }, ...options });
  }

  tavernId = null;
  actorUuid = null;
  closed = new Set();

  consuming = false;

  /** Uses the item on the character first; only a completed use counts as consumed. */
  async consumeLine(lineId, expected) {
    if (this.consuming) return;
    if (!game.users.activeGM) return ui.notifications.warn("Não há mestre conectado.");
    this.consuming = true;
    try {
      const line = allLines(Store.get(this.tavernId)).find(l => l.id === lineId);
      if (!line || line.consumed !== expected || onTable(line) < 1) return this.render();
      const snapshot = line.itemSnapshot ?? (line.itemUuid ? (await fromUuid(line.itemUuid))?.toObject() : null);
      if (snapshot && !await useItem(await fromUuid(this.actorUuid), snapshot)) return;
      await this.send({ action: "consume", lineId, expected });
    } catch (error) {
      console.error("Taverna T20 |", error);
      ui.notifications.error(`Não foi possível usar o item: ${error.message}`);
    } finally {
      this.consuming = false;
    }
  }

  async send(data) {
    try { await request({ ...data, tavernId: this.tavernId, actorUuid: this.actorUuid }); }
    catch (error) { ui.notifications.warn(error.message); }
    this.render();
  }

  async _renderHTML() {
    const actors = game.actors.filter(a => a.type === "character" && a.isOwner);
    const taverns = Store.list().filter(({ tavern }) => tavern.open
      || [...tavern.tab, ...tavern.payments.flatMap(p => p.lines), ...tavern.ledger.flatMap(e => e.lines)].some(l => actors.some(a => a.uuid === l.guestActorUuid)));
    if (!actors.length) return "<section><p>Você não tem personagem.</p></section>";
    if (!taverns.length) return "<section><p>Nenhum estabelecimento aberto.</p></section>";
    if (!taverns.some(t => t.id === this.tavernId)) this.tavernId = taverns[0].id;
    if (!actors.some(a => a.uuid === this.actorUuid)) this.actorUuid = (actors.find(a => a === game.user.character) ?? actors[0]).uuid;
    const t = Store.get(this.tavernId);
    const inside = t.guests.some(g => g.actorUuid === this.actorUuid);
    const row = (kind, id, img, name, price, note, max) => `<tr><td>${img}</td><td>${esc(name)} <small>${note}</small></td>
      <td>${formatCopper(effectivePrice(t, price))}</td>
      <td>${inside && t.open && max !== 0 ? `<input type="number" value="1" min="1" max="${max ?? 99}">${button("order", "Pedir", `data-kind="${kind}" data-id="${id}"`)}` : ""}</td></tr>`;
    const open = key => `data-key="${key}" ${this.closed.has(key) ? "" : "open"}`;
    const rowsOf = category => t.menu.filter(m => m.category === category).map(m => row("item", m.id, `<img src="${esc(m.img)}">`, m.name, m.priceCopper,
      m.stock === null ? "" : m.stock ? `(${m.stock} disponíveis)` : "(esgotado)", m.stock)).join("");
    const menu = typeOf(t).categories.map(c => [c, rowsOf(c)]).filter(([, rows]) => rows)
      .map(([c, rows]) => `<details ${open(c)}><summary>${c}</summary><table>${rows}</table></details>`).join("");
    const lodging = t.lodging.filter(l => typeOf(t).lodging && l.enabled)
      .map(l => {
        const free = freeRooms(t, l.rest);
        const has = occupants(t, l.rest).has(this.actorUuid);
        const note = has ? "por noite (quarto seu)" : free === null ? "por noite" : free ? `por noite (${free} livre(s))` : "(lotado)";
        return row("lodging", l.rest, "🛏️", `Descanso ${REST[l.rest]}`, l.priceCopper, note, has || free !== 0 ? null : 0);
      }).join("");
    const mine = t.tab.filter(l => l.guestActorUuid === this.actorUuid);
    const lines = mine.map(l => `<tr><td>${l.quantity}×</td><td>${esc(l.name)}</td><td>${formatCopper(l.quantity * l.unitPriceCopper)}</td>
      <td>${l.served || l.used ? "" : button("cancel", "✕", `data-id="${l.id}"`)}</td></tr>`).join("");
    const own = l => l.guestActorUuid === this.actorUuid;
    const processing = t.payments.some(p => p.lines.some(own)) ? "<p><em>Há um pagamento em processamento.</em></p>" : "";
    const paidByMe = e => e.shares.find(s => s.actorUuid === this.actorUuid);
    const paid = t.ledger.filter(e => e.lines.some(own) || paidByMe(e)).slice(-5).reverse().map(e => {
      const lines = e.lines.filter(own);
      const items = lines.map(l => `${l.quantity}× ${esc(l.name)} (${formatCopper(l.quantity * l.unitPriceCopper)})`).join(", ");
      const payers = e.shares.map(s => `${esc(s.name)} ${formatCopper(s.amount)}`).join(", ");
      return `<li>${new Date(e.date).toLocaleDateString("pt-BR")}: ${items || "conta de outros"}<br>
        Meu consumo: ${formatCopper(total(lines))} · <strong>Eu paguei: ${formatCopper(paidByMe(e)?.amount ?? 0)}</strong><br>
        <small>${e.forgiven === undefined ? `Pagamento da conta: ${payers}` : "Fiado perdoado pela casa"}</small></li>`;
    }).join("");
    const table = allLines(t).filter(l => own(l) && isOpen(l)).map(l => `<tr><td></td><td>${esc(l.name)}</td>
      <td>${status(l)}</td><td>${inside && onTable(l) ? button("consume", "Consumir", `data-id="${l.id}" data-consumed="${l.consumed}"`) : ""}</td></tr>`).join("");
    const slept = t.slept.includes(this.actorUuid);
    const stays = allLines(t).filter(l => own(l) && isActiveStay(l)).map(l => `<tr><td>🛏️</td><td>${esc(l.name)}</td>
      <td>${l.used ?? 0}/${l.quantity} noites</td><td>${slept ? "Aguardando os demais" : inside ? button("sleep", "Passar a noite", `data-id="${l.id}" data-used="${l.used ?? 0}"`) : ""}</td></tr>`).join("");
    return `<section>
      <div><select name="tavernId">${options(taverns.map(x => [x.id, `${typeOf(x.tavern).icon} ${x.tavern.name}`]), this.tavernId)}</select>
        <select name="actorUuid">${options(actors.map(a => [a.uuid, a.name]), this.actorUuid)}</select>
        ${inside ? button("leave", "Sair") : t.open ? button("enter", "Entrar") : "<em>Fechada</em>"}</div>
      ${t.img ? `<img class="tv-banner" src="${esc(t.img)}">` : ""}
      <h2>${esc(t.name)}</h2><p>${t.host ? `Anfitrião: ${esc(t.host)}<br>` : ""}${t.autoHours ? `Aberta das ${esc(t.opensAt)} às ${esc(t.closesAt)}<br>` : ""}${t.hours ? `Horário: ${esc(t.hours)}<br>` : ""}${esc(t.description)}</p>
      ${stays ? `<h3>Minha estadia</h3><table>${stays}</table>` : ""}
      ${table ? `<h3>Na mesa</h3><table>${table}</table>` : ""}
      <details ${open("menu")}><summary><strong>Cardápio</strong></summary>${menu}</details>
      ${lodging ? `<h3>Hospedagem</h3><table>${lodging}</table>` : ""}
      <h3>Minha comanda (aguardando pagamento)</h3><table>${lines || "<tr><td>Nada pedido.</td></tr>"}</table>
      <p><strong>Total: ${formatCopper(total(mine))}</strong></p>${!inside && mine.length ? "<p><em>Você saiu devendo. Acerte a conta no balcão.</em></p>" : ""}${processing}${paid ? `<h3>Pagamentos</h3><ul>${paid}</ul>` : ""}</section>`;
  }

  _replaceHTML(result, content) {
    const scroll = content.querySelector("section")?.scrollTop ?? 0;
    content.innerHTML = result;
    content.querySelector("section").scrollTop = scroll;
  }

  _onRender() {
    this.element.querySelectorAll("details[data-key]").forEach(d => d.addEventListener("toggle", () => {
      d.open ? this.closed.delete(d.dataset.key) : this.closed.add(d.dataset.key);
    }));
    this.element.querySelectorAll("select[name]").forEach(el => el.addEventListener("change", () => {
      this[el.name] = el.value;
      this.render();
    }));
  }
}
