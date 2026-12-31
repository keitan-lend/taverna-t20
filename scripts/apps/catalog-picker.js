import { listProducts, toMenuEntry, isTavernGood } from "../integration/tormenta20/catalog.js";

const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** Returns the chosen menu entries (empty if cancelled). */
export async function pickProducts() {
  const products = await listProducts();
  const row = p => `<label class="tv-pick" data-name="${esc(p.name.toLocaleLowerCase())}" data-type="${p.type}">
    <input type="checkbox" value="${p.uuid}"><img src="${esc(p.img)}"><span>${esc(p.name)}</span><small>T$ ${p.price}</small></label>`;
  const rows = [...new Set(products.map(p => p.source))].sort().map(source => `<fieldset class="tv-group">
    <legend>${esc(source)}</legend>
    ${products.filter(p => p.source === source).map(row).join("")}</fieldset>`).join("");
  const uuids = await foundry.applications.api.DialogV2.wait({
    window: { title: "Adicionar produtos" },
    position: { width: 520 },
    content: `<input type="search" placeholder="Buscar por nome">
      <label><input type="checkbox" class="tv-equip"> Incluir equipamentos</label>
      <div class="tv-picklist">${rows}</div>`,
    render: (event, dialog) => {
      const root = dialog.element;
      const search = root.querySelector("input[type=search]");
      const equip = root.querySelector(".tv-equip");
      const filter = () => root.querySelectorAll(".tv-pick").forEach(row => {
        row.hidden = !row.dataset.name.includes(search.value.toLocaleLowerCase())
          || (row.dataset.type === "equipamento" && !equip.checked);
      });
      root.querySelectorAll(".tv-group").forEach(g => { g.hidden = !g.querySelector(".tv-pick:not([hidden])"); });
      search.addEventListener("input", filter);
      equip.addEventListener("change", filter);
      filter();
    },
    buttons: [{ action: "add", label: "Adicionar", default: true,
      callback: (event, button) => [...button.form.querySelectorAll(".tv-pick:not([hidden]) input:checked")].map(i => i.value) }],
    rejectClose: false
  });
  return Array.isArray(uuids) ? Promise.all(uuids.map(toMenuEntry)) : [];
}

/** Adds every tavern good from the chosen modules. */
export async function pickModules() {
  const goods = (await listProducts()).filter(isTavernGood);
  if (!goods.length) { ui.notifications.warn("Nenhum consumível de taverna encontrado."); return []; }
  const boxes = [...new Set(goods.map(p => p.module))].sort().map(m => `<label style="display:block">
    <input type="checkbox" name="module" value="${esc(m)}"> ${esc(m)} (${goods.filter(p => p.module === m).length})</label>`).join("");
  const chosen = await foundry.applications.api.DialogV2.wait({
    window: { title: "Adicionar todos por módulo" },
    content: `<label style="display:block"><input type="checkbox" class="tv-every"> <strong>Todos os módulos</strong></label><hr>${boxes}`,
    render: (event, dialog) => {
      const every = dialog.element.querySelector(".tv-every");
      const each = [...dialog.element.querySelectorAll("[name=module]")];
      every.addEventListener("change", () => each.forEach(i => { i.checked = every.checked; }));
      each.forEach(i => i.addEventListener("change", () => { every.checked = each.every(x => x.checked); }));
    },
    buttons: [{ action: "add", label: "Importar", default: true,
      callback: (event, button) => [...button.form.querySelectorAll("[name=module]:checked")].map(i => i.value) }],
    rejectClose: false
  });
  if (!Array.isArray(chosen)) return [];
  return Promise.all(goods.filter(p => chosen.includes(p.module)).map(p => toMenuEntry(p.uuid)));
}
