import * as Store from "../services/tavern-store.js";
import { request } from "../services/network.js";
import { effectivePrice } from "../logic/tavern-model.js";
import { formatCopper } from "../logic/money.js";
import { total } from "../logic/tab.js";

const { ApplicationV2 } = foundry.applications.api;
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const REST = { ruim: "Ruim", normal: "Normal", confortavel: "Confortável", luxuoso: "Luxuoso" };
const button = (action, label, extra = "") => `<button type="button" data-action="${action}" ${extra}>${label}</button>`;
const options = (list, selected) => list.map(([v, l]) => `<option value="${v}" ${v === selected ? "selected" : ""}>${esc(l)}</option>`).join("");

export class PlayerTavern extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "taverna-t20-player",
    classes: ["taverna-t20", "tv-player"],
    window: { title: "Taverna", resizable: true },
    position: { width: 560, height: 640 },
    actions: {
      enter() { return this.send({ action: "enter" }); },
      leave() { return this.send({ action: "leave" }); },
      order(event, target) {
        const quantity = Number(target.closest("tr").querySelector("input").value);
        return this.send({ action: "order", lineId: foundry.utils.randomID(),
          kind: target.dataset.kind, refId: target.dataset.id, quantity });
      },
      cancel(event, target) { return this.send({ action: "cancel", lineId: target.dataset.id }); }
    }
  };

  tavernId = null;
  actorUuid = null;

  async send(data) {
    try { await request({ ...data, tavernId: this.tavernId, actorUuid: this.actorUuid }); }
    catch (error) { ui.notifications.warn(error.message); }
    this.render();
  }

  async _renderHTML() {
    const actors = game.actors.filter(a => a.type === "character" && a.isOwner);
    const taverns = Store.list().filter(({ tavern }) => tavern.open
      || [...tavern.tab, ...tavern.payments.flatMap(p => p.lines)].some(l => actors.some(a => a.uuid === l.guestActorUuid)));
    if (!actors.length) return "<section><p>Você não tem personagem.</p></section>";
    if (!taverns.length) return "<section><p>Nenhuma taverna aberta.</p></section>";
    if (!taverns.some(t => t.id === this.tavernId)) this.tavernId = taverns[0].id;
    if (!actors.some(a => a.uuid === this.actorUuid)) this.actorUuid = (actors.find(a => a === game.user.character) ?? actors[0]).uuid;
    const t = Store.get(this.tavernId);
    const inside = t.guests.some(g => g.actorUuid === this.actorUuid);
    const row = (kind, id, img, name, price, note, max) => `<tr><td>${img}</td><td>${esc(name)} <small>${note}</small></td>
      <td>${formatCopper(effectivePrice(t, price))}</td>
      <td>${inside && t.open && max !== 0 ? `<input type="number" value="1" min="1" max="${max ?? 99}">${button("order", "Pedir", `data-kind="${kind}" data-id="${id}"`)}` : ""}</td></tr>`;
    const menu = t.menu.map(m => row("item", m.id, `<img src="${esc(m.img)}">`, m.name, m.priceCopper,
      m.stock === null ? "" : m.stock ? `(${m.stock} disponíveis)` : "(esgotado)", m.stock)).join("");
    const lodging = t.lodging.filter(l => l.enabled)
      .map(l => row("lodging", l.rest, "🛏️", `Descanso ${REST[l.rest]}`, l.priceCopper, "por noite", null)).join("");
    const mine = t.tab.filter(l => l.guestActorUuid === this.actorUuid);
    const lines = mine.map(l => `<tr><td>${l.quantity}×</td><td>${esc(l.name)}</td><td>${formatCopper(l.quantity * l.unitPriceCopper)}</td>
      <td>${button("cancel", "✕", `data-id="${l.id}"`)}</td></tr>`).join("");
    const own = l => l.guestActorUuid === this.actorUuid;
    const processing = t.payments.some(p => p.lines.some(own)) ? "<p><em>Há um pagamento em processamento.</em></p>" : "";
    const paid = t.ledger.filter(e => e.lines.some(own)).slice(-5).reverse()
      .map(e => `<li>Pago: ${e.lines.filter(own).map(l => `${l.quantity}× ${esc(l.name)}`).join(", ")}</li>`).join("");
    return `<section>
      <div><select name="tavernId">${options(taverns.map(x => [x.id, x.tavern.name]), this.tavernId)}</select>
        <select name="actorUuid">${options(actors.map(a => [a.uuid, a.name]), this.actorUuid)}</select>
        ${inside ? button("leave", "Sair") : t.open ? button("enter", "Entrar") : "<em>Fechada</em>"}</div>
      ${t.img ? `<img class="tv-banner" src="${esc(t.img)}">` : ""}
      <h2>${esc(t.name)}</h2><p>${t.host ? `Anfitrião: ${esc(t.host)}<br>` : ""}${esc(t.description)}</p>
      <h3>Cardápio</h3><table>${menu}</table>
      ${lodging ? `<h3>Hospedagem</h3><table>${lodging}</table>` : ""}
      <h3>Minha comanda (aguardando pagamento)</h3><table>${lines || "<tr><td>Nada pedido.</td></tr>"}</table>
      <p><strong>Total: ${formatCopper(total(mine))}</strong></p>${processing}<ul>${paid}</ul></section>`;
  }

  _replaceHTML(result, content) {
    const scroll = content.querySelector("section")?.scrollTop ?? 0;
    content.innerHTML = result;
    content.querySelector("section").scrollTop = scroll;
  }

  _onRender() {
    this.element.querySelectorAll("select[name]").forEach(el => el.addEventListener("change", () => {
      this[el.name] = el.value;
      this.render();
    }));
  }
}
