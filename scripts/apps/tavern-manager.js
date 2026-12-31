import * as Store from "../services/tavern-store.js";
import { applyField, effectivePrice } from "../logic/tavern-model.js";
import { TYPES, typeOf } from "../logic/types.js";
import { formatCopper } from "../logic/money.js";
import { occupants, freeRooms, release } from "../logic/rooms.js";
import { settleDay, departing, endDay, isActiveStay } from "../logic/night.js";
import { removeLine } from "../logic/order.js";
import { total } from "../logic/tab.js";
import { allLines, isOpen, isTracked, onTable, status, serve, lose } from "../logic/consumption.js";
import { consumptionByGuest, removeEntry, debts, forgive } from "../logic/payment.js";
import { isOpenAt } from "../logic/clock.js";
import { afterNight } from "../services/time.js";
import { paymentService } from "../services/payment-service.js";
import * as adapter from "../integration/tormenta20/adapter.js";
import { pickProducts, pickModules } from "./catalog-picker.js";

const { ApplicationV2, DialogV2 } = foundry.applications.api;
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const REST = { ruim: "Ruim", normal: "Comum", confortavel: "Confortável", luxuoso: "Luxuoso" };
const button = (action, label, extra = "") => `<button type="button" data-action="${action}" ${extra}>${label}</button>`;
const input = (path, value, attrs = 'type="text"') => `<input ${attrs} data-field="${path}" value="${esc(value)}">`;
const check = (path, on) => `<input type="checkbox" data-field="${path}" ${on ? "checked" : ""}>`;

const payments = paymentService({ store: Store, adapter, findActor: uuid => fromUuid(uuid),
  warn: message => ui.notifications.warn(message) });

/** Asks which tab to close and who pays. */
async function askPayment(tavern) {
  const guests = new Map(tavern.tab.map(l => [l.guestActorUuid, l.guestName]));
  const sum = uuid => formatCopper(total(tavern.tab.filter(l => !uuid || l.guestActorUuid === uuid)));
  const tabs = [`<option value="">Todas as comandas — ${sum()}</option>`,
    ...[...guests].map(([uuid, name]) => `<option value="${uuid}">${esc(name)} — ${sum(uuid)}</option>`)].join("");
  const actors = adapter.getPlayerCharacters().map(a => `<label style="display:block">
    <input type="checkbox" name="payer" value="${a.uuid}" data-name="${esc(a.name)}">
    ${esc(a.name)} (tem ${formatCopper(adapter.getActorWealth(a))})</label>`).join("");
  return DialogV2.wait({
    window: { title: "Fechar conta" },
    content: `<label>Comanda <select name="guest">${tabs}</select></label>
      <label>Divisão <select name="mode">
        <option value="equal">Partes iguais entre os marcados</option>
        <option value="individual">Consumo individual (cada um paga o seu)</option></select></label>
      <div class="tv-payers"><p>Quem paga:</p>${actors}</div>`,
    render: (event, dialog) => {
      const mode = dialog.element.querySelector("[name=mode]");
      mode.addEventListener("change", () => dialog.element.querySelector(".tv-payers").hidden = mode.value === "individual");
    },
    buttons: [{ action: "pay", label: "Cobrar", default: true, callback: (event, button) => ({
      mode: button.form.querySelector("[name=mode]").value,
      guestUuid: button.form.querySelector("[name=guest]").value || null,
      payers: [...button.form.querySelectorAll("[name=payer]:checked")].map(i => ({ actorUuid: i.value, name: i.dataset.name }))
    }) }],
    rejectClose: false
  });
}

export class TavernManager extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "taverna-t20-manager",
    classes: ["taverna-t20"],
    window: { title: "Estabelecimentos", resizable: true },
    position: { width: 820, height: 640 },
    actions: {
      select(event, target) { this.selected = target.dataset.id; this.render(); },
      async create() {
        const choice = await DialogV2.wait({
          window: { title: "Novo estabelecimento" },
          content: `<label>Nome <input type="text" name="name"></label>
            <label>Tipo <select name="type">${Object.entries(TYPES).map(([key, t]) => `<option value="${key}">${t.icon} ${t.label}</option>`).join("")}</select></label>`,
          buttons: [{ action: "create", label: "Criar", default: true, callback: (event, button) => ({
            name: button.form.querySelector("[name=name]").value.trim(), type: button.form.querySelector("[name=type]").value }) }],
          rejectClose: false
        });
        if (!choice?.type) return;
        this.selected = await Store.create(choice);
        this.render();
      },
      async duplicate() { this.selected = await Store.duplicate(this.selected); this.render(); },
      async remove() {
        if (Store.get(this.selected).tab.length || Store.get(this.selected).payments.length) return ui.notifications.warn("Há comandas abertas neste local.");
        if (!await DialogV2.confirm({ window: { title: "Excluir estabelecimento" }, content: "<p>Excluir este estabelecimento?</p>" })) return;
        await Store.remove(this.selected);
        this.selected = null;
        this.render();
      },
      async addProducts() {
        const id = this.selected;
        const entries = await pickProducts(new Set(Store.get(id).menu.map(m => m.itemUuid)), Store.get(id).type);
        if (entries.length) await this.save(id, t => ({ ...t,
          menu: [...t.menu, ...entries.filter(e => !t.menu.some(m => m.itemUuid === e.itemUuid))] }));
      },
      async removeCategory(event, target) {
        const id = this.selected, category = target.dataset.category;
        if (!await DialogV2.confirm({ window: { title: "Remover categoria" },
          content: `<p>Remover do cardápio todos os produtos de ${esc(category)}?</p>` })) return;
        await this.save(id, t => ({ ...t, menu: t.menu.filter(m => m.category !== category) }));
      },
      async resetDays() {
        await this.save(this.selected, t => ({ ...t, day: 0, slept: [] }));
      },
      async addAll() {
        const id = this.selected;
        const entries = await pickModules(new Set(Store.get(id).menu.map(m => m.itemUuid)), Store.get(id).type);
        if (entries.length) await this.save(id, t => ({ ...t,
          menu: [...t.menu, ...entries.filter(e => !t.menu.some(m => m.itemUuid === e.itemUuid))] }));
      },
      async addCustom() {
        const entry = { id: foundry.utils.randomID(), itemUuid: null, itemSnapshot: null, name: "Novo produto",
          img: "icons/svg/tankard.svg", priceCopper: 0, stock: null, deliveryMode: "none" };
        await this.save(this.selected, t => ({ ...t, menu: [...t.menu, entry] }));
      },
      async removeProduct(event, target) {
        await this.save(this.selected, t => ({ ...t, menu: t.menu.filter(m => m.id !== target.dataset.id) }));
      },
      async cancelLine(event, target) {
        await this.save(this.selected, t => removeLine(t, target.dataset.id));
      },
      async serveLine(event, target) {
        await this.save(this.selected, t => serve(t, target.dataset.id));
      },
      async loseLine(event, target) {
        await this.save(this.selected, t => lose(t, target.dataset.id));
      },
      async serveAll() {
        await this.save(this.selected, t => allLines(t).filter(l => isOpen(l) && l.served < l.quantity)
          .reduce((next, l) => serve(next, l.id), t));
      },
      async deleteEntry(event, target) {
        const id = this.selected;
        const choice = await DialogV2.wait({
          window: { title: "Apagar registro" },
          content: `<p>Apagar este registro do livro-caixa? Ninguém é reembolsado, os itens entregues ficam nas fichas
            e o que ainda estava na mesa deixa de aparecer.</p>
            <label><input type="checkbox" name="fromCash"> Retirar o valor também do caixa</label>`,
          buttons: [{ action: "delete", label: "Apagar", callback: (e, button) => ({ fromCash: button.form.querySelector("[name=fromCash]").checked }) },
            { action: "cancel", label: "Cancelar", default: true }],
          rejectClose: false
        });
        if (choice?.fromCash === undefined) return;
        await this.save(id, t => removeEntry(t, target.dataset.id, choice.fromCash));
      },
      async freeRoom(event, target) {
        await this.save(this.selected, t => release(t, target.dataset.rest, target.dataset.id));
      },
      async endDay() {
        const id = this.selected;
        if (!game.user.isActiveGM) return ui.notifications.warn("Apenas o mestre ativo encerra o dia.");
        const tavern = Store.get(id);
        const out = departing(tavern);
        const owed = uuid => total(tavern.tab.filter(l => l.guestActorUuid === uuid));
        const list = out.map(g => `<li>${esc(g.name)}: ${formatCopper(owed(g.actorUuid))}</li>`).join("");
        if (!await DialogV2.confirm({ window: { title: "Encerrar o dia" },
          content: list ? `<p>Sem estadia: pagam a própria conta e saem.</p><ul>${list}</ul>` : "<p>Encerrar o dia?</p>" })) return;
        for (const guest of out) {
          if (!Store.get(id).tab.some(l => l.guestActorUuid === guest.actorUuid)) continue;
          // Someone who cannot pay still leaves; the tab stays open for the GM to deal with.
          await this.attempt(() => payments.pay(id, { id: foundry.utils.randomID(), guestUuid: guest.actorUuid, mode: "individual" }));
        }
        await this.night(id, endDay);
      },
      async kick(event, target) {
        await this.night(this.selected, t => settleDay({ ...t,
          guests: t.guests.filter(g => g.actorUuid !== target.dataset.id) }));
      },
      async closeTab() {
        const id = this.selected;
        const choice = await askPayment(Store.get(id));
        if (choice?.payers) await this.attempt(() => payments.pay(id, { ...choice, id: foundry.utils.randomID() }));
      },
      async chargeDebt(event, target) {
        const id = this.selected;
        await this.attempt(() => payments.pay(id, { id: foundry.utils.randomID(), guestUuid: target.dataset.id, mode: "individual" }));
      },
      async forgiveDebt(event, target) {
        const id = this.selected;
        const debt = debts(Store.get(id)).find(d => d.actorUuid === target.dataset.id);
        if (!debt || !await DialogV2.confirm({ window: { title: "Perdoar fiado" },
          content: `<p>Perdoar ${formatCopper(debt.total)} de ${esc(debt.name)}? Nada é cobrado, e o que iria para a ficha não é entregue.</p>` })) return;
        await this.save(id, t => forgive(t, debt.actorUuid, foundry.utils.randomID(), Date.now()));
      },
      async resumePayment(event, target) {
        const id = this.selected;
        await this.attempt(() => payments.resume(id, target.dataset.id));
      },
      async abortPayment(event, target) {
        const id = this.selected;
        await this.attempt(() => payments.abort(id, target.dataset.id));
      },
      pickImage() {
        const id = this.selected;
        new foundry.applications.apps.FilePicker.implementation({
          type: "image", callback: path => this.save(id, t => ({ ...t, img: path }))
        }).browse();
      }
    }
  };

  // Opens wide enough for the menu table, but never larger than the screen.
  constructor(options = {}) {
    super({ position: { width: Math.min(1150, window.innerWidth - 40), height: Math.min(850, window.innerHeight - 60) }, ...options });
  }

  selected = null;
  closed = new Set();

  async attempt(work) {
    if (!game.user.isActiveGM) return ui.notifications.warn("Apenas o mestre ativo fecha contas.");
    try { await work(); }
    catch (error) { ui.notifications.error(error.message); }
    this.render();
  }

  async save(id, change) {
    await Store.update(id, change);
    this.render();
  }

  /** A change that may turn the day: applies rests and moves the calendar. */
  async night(id, change) {
    let before;
    await Store.update(id, t => change(before = t));
    await afterNight(before, Store.get(id));
    this.render();
  }

  async _renderHTML() {
    const all = Store.list();
    const tavern = Store.get(this.selected);
    const nav = all.map(({ id, tavern: t }) => button("select", `${t.open ? "🟢" : "⚫"} ${typeOf(t).icon} ${esc(t.name)}`,
      `data-id="${id}" class="${id === this.selected ? "active" : ""}"`)).join("");
    return `<nav>${button("create", "+ Novo estabelecimento")}${nav}</nav>
      <section>${tavern ? this.editor(tavern) : "<p>Crie ou selecione um estabelecimento.</p>"}</section>`;
  }

  editor(t) {
    const { categories, lodging: hasLodging, icon, label } = typeOf(t);
    const rowOf = m => `<tr>
      <td><img src="${esc(m.img)}"></td>
      <td>${input(`menu.${m.id}.name`, m.name)}</td>
      <td><select data-field="menu.${m.id}.category">${categories.map(c => `<option ${c === m.category ? "selected" : ""}>${c}</option>`).join("")}</select></td>
      <td>${input(`menu.${m.id}.price`, m.priceCopper / 10, 'type="number" min="0" step="0.1"')}
        <small>${formatCopper(effectivePrice(t, m.priceCopper))}</small></td>
      <td>${input(`menu.${m.id}.stock`, m.stock ?? "", 'type="number" min="0" placeholder="∞"')}</td>
      <td>${m.itemSnapshot ? `<select data-field="menu.${m.id}.deliveryMode">
        <option value="none">No local</option>
        <option value="inventory" ${m.deliveryMode === "inventory" ? "selected" : ""}>Vai p/ ficha</option></select>` : "No local"}</td>
      <td>${button("removeProduct", "✕", `data-id="${m.id}"`)}</td></tr>`;
    const open = key => `data-key="${key}" ${this.closed.has(key) ? "" : "open"}`;
    const menu = categories.map(c => [c, t.menu.filter(m => m.category === c)]).filter(([, list]) => list.length)
      .map(([c, list]) => `<details ${open(c)}><summary>${c} (${list.length})</summary>
        ${button("removeCategory", `Remover todos de ${c}`, `data-category="${c}"`)}
        <table><tr><th></th><th>Produto</th><th>Categoria</th><th>Preço (T$)</th><th>Estoque</th><th>Entrega</th><th></th></tr>
        ${list.map(rowOf).join("")}</table></details>`).join("");
    const lodging = t.lodging.map(l => `<tr><td>${check(`lodging.${l.rest}.enabled`, l.enabled)} ${REST[l.rest]}</td>
      <td>${input(`lodging.${l.rest}.price`, l.priceCopper / 10, 'type="number" min="0" step="0.1"')}</td>
      <td><small>${formatCopper(effectivePrice(t, l.priceCopper))}</small></td>
      <td>${input(`lodging.${l.rest}.rooms`, l.rooms ?? "", 'type="number" min="0" placeholder="∞"')}</td>
      <td>${[...occupants(t, l.rest)].map(([uuid, name]) => `${esc(name)} ${button("freeRoom", "Liberar", `data-rest="${l.rest}" data-id="${uuid}"`)}`).join("<br>")}
        ${l.rooms === null ? "" : `<small>${freeRooms(t, l.rest)} livre(s)</small>`}</td></tr>`).join("");
    const tabs = t.tab.map(l => `<tr><td>${esc(l.guestName)}</td><td>${l.quantity}× ${esc(l.name)}</td>
      <td>${formatCopper(l.quantity * l.unitPriceCopper)}</td><td>${button("cancelLine", "✕", `data-id="${l.id}"`)}</td></tr>`).join("");
    const owing = debts(t).map(d => `<tr><td>${esc(d.name)}${d.lines.some(isActiveStay) ? " <small>(estadia em andamento)</small>" : ""}</td>
      <td>${d.lines.map(l => `${l.quantity}× ${esc(l.name)}`).join("<br>")}</td><td>${formatCopper(d.total)}</td>
      <td>${button("chargeDebt", "Cobrar", `data-id="${d.actorUuid}"`)}${button("forgiveDebt", "Perdoar", `data-id="${d.actorUuid}"`)}</td></tr>`).join("");
    const pending = t.payments.map(p => `<p>⚠️ Pagamento incompleto de ${formatCopper(p.total)}
      (${p.shares.map(s => esc(s.name)).join(", ")}) ${button("resumePayment", "Retomar", `data-id="${p.id}"`)}
      ${button("abortPayment", "Cancelar e estornar", `data-id="${p.id}"`)}</p>`).join("");
    const ledger = t.ledger.slice(-20).reverse().map(e => `<article class="tv-entry">
      <strong>${new Date(e.date).toLocaleString("pt-BR")} — ${e.forgiven === undefined ? formatCopper(e.total) : `fiado perdoado: ${formatCopper(e.forgiven)}`}</strong>
      <table><tr><th>Quem consumiu</th><th>Itens</th><th>Consumo</th></tr>${consumptionByGuest(e).map(g => `<tr>
        <td>${esc(g.name)}</td>
        <td>${g.lines.map(l => `${l.quantity}× ${esc(l.name)}${isTracked(l) ? ` <small>(${status(l)})</small>` : ""}`).join("<br>")}</td>
        <td>${formatCopper(g.total)}</td></tr>`).join("")}</table>
      <small>Quem pagou: ${e.shares.map(s => `${esc(s.name)} ${formatCopper(s.amount)}`).join(", ") || "ninguém"}</small>
      <div>${button("deleteEntry", "Apagar registro", `data-id="${e.id}"`)}</div></article>`).join("");
    const service = allLines(t).filter(isOpen).map(l => `<tr><td>${esc(l.guestName)}</td><td>${l.quantity}× ${esc(l.name)}</td>
      <td>${status(l)}</td><td>${l.served < l.quantity ? button("serveLine", "Servir", `data-id="${l.id}"`) : ""}
      ${onTable(l) ? button("loseLine", "Perdeu", `data-id="${l.id}"`) : ""}</td></tr>`).join("");
    const waiting = t.guests.filter(g => !t.slept.includes(g.actorUuid)).map(g => esc(g.name)).join(", ");
    const day = `<p>Dias passados: ${input("day", t.day, 'type="number" min="0" style="width:70px"')} ${button("resetDays", "Zerar")}${t.slept.length ? ` · falta passar a noite: ${waiting}` : ""} ${button("endDay", "Encerrar o dia")}</p>`;
    return `<h2>${icon} ${label}</h2>${hasLodging ? day : ""}${service ? `<h3>Servir e consumo</h3><div>${button("serveAll", "Servir tudo")}</div><table>${service}</table>` : ""}${pending}<p>Presentes: ${t.guests.map(g => `${esc(g.name)} ${button("kick", "Retirar", `data-id="${g.actorUuid}"`)}`).join(" · ") || "ninguém"}</p>
      ${owing ? `<h3>Fiado (saiu devendo)</h3><table>${owing}</table>` : ""}
      <h3>Comandas abertas — ${formatCopper(total(t.tab))}</h3><table>${tabs}</table>
      <div>${t.tab.length ? button("closeTab", "Fechar conta") : ""}</div>
      <label>Caixa (T$) ${input("cash", t.cash / 10, 'type="number" min="0" step="0.1"')}</label>
      <details><summary>Caixa: ${formatCopper(t.cash)} · livro-caixa</summary>${ledger || "<p>Nenhum pagamento.</p>"}</details>
      <label>Nome ${input("name", t.name)}</label>
      <label>Anfitrião ${input("host", t.host)}</label>
      <label>Horário ${input("hours", t.hours)}</label>
      <label>${check("autoHours", t.autoHours)} Abrir e fechar pelo relógio do mundo</label>
      ${t.autoHours ? `<label>Abre às ${input("opensAt", t.opensAt, 'type="time"')}</label>
      <label>Fecha às ${input("closesAt", t.closesAt, 'type="time"')}</label>` : ""}
      ${hasLodging ? `<label>${check("advanceClock", t.advanceClock)} Ao virar o dia no local, avançar o calendário em 1 dia</label>` : ""}
      <label>Imagem ${input("img", t.img)} ${button("pickImage", "Escolher")}</label>
      <label>Descrição <textarea data-field="description" rows="3">${esc(t.description)}</textarea></label>
      <label>Ajuste de preços (%) ${input("priceModifier", t.priceModifier, 'type="number" min="-100"')}</label>
      <label>${check("open", t.open)} Aberta</label>
      <details ${open("menu")}><summary><strong>Cardápio</strong></summary>${menu}</details>
      <div>${button("addProducts", "Adicionar dos compêndios")}${button("addAll", "Adicionar todos")}${button("addCustom", "Produto próprio")}</div>
      ${hasLodging ? `<h3>Hospedagem (por noite)</h3><p><small>Apague o preço para voltar ao valor base. Quartos em branco = sem limite.</small></p>
      <table><tr><th>Descanso</th><th>Preço (T$)</th><th>Cobrado</th><th>Quartos</th><th>Ocupados por</th></tr>${lodging}</table>` : ""}
      <div>${button("duplicate", "Duplicar")}${button("remove", "Excluir")}</div>`;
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
    const id = this.selected;
    this.element.querySelectorAll("[data-field]").forEach(el => el.addEventListener("change", () => {
      const value = el.type === "checkbox" ? el.checked : el.value;
      const field = el.dataset.field;
      this.save(id, t => {
        const next = applyField(t, field, value);
        // Changing the schedule takes effect right away.
        if (["autoHours", "opensAt", "closesAt"].includes(field) && next.autoHours) next.open = isOpenAt(next, game.time.worldTime);
        return next;
      });
    }));
  }
}
