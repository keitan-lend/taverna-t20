import { listProducts, toMenuEntry, fitsType, isBulkGood } from "../integration/tormenta20/catalog.js";

// Shops hand the item over after payment; the tavern serves it at the table.
const deliveryOf = place => place === "taverna" ? "none" : "inventory";

/** A temple serves its food on the spot, so the effect applies when it is consumed. */
const placed = place => entry => place === "templo" && entry.itemSnapshot?.system?.tipo === "food"
  ? { ...entry, deliveryMode: "none" } : entry;

const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** Returns the chosen menu entries (empty if cancelled). */
export async function pickProducts(added = new Set(), place = "taverna") {
  const products = (await listProducts()).filter(p => !added.has(p.uuid));
  if (!products.length) { ui.notifications.info("Tudo já está no cardápio."); return []; }
  const row = p => `<label class="tv-pick" data-name="${esc(p.name.toLocaleLowerCase())}" data-fits="${fitsType(place, p) ? 1 : ""}">
    <input type="checkbox" value="${p.uuid}"><img src="${esc(p.img)}"><span>${esc(p.name)}${p.subtype === "alchemy" ? " <em>(alquímico)</em>" : ""}</span><small>T$ ${p.price}</small></label>`;
  const rows = [...new Set(products.map(p => p.source))].sort().map(source => `<fieldset class="tv-group">
    ${source ? `<legend>${esc(source)}</legend>` : ""}
    ${products.filter(p => p.source === source).map(row).join("")}</fieldset>`).join("");
  const uuids = await foundry.applications.api.DialogV2.wait({
    window: { title: "Adicionar produtos" },
    position: { width: 520 },
    content: `<input type="search" placeholder="Buscar por nome">
      <label><input type="checkbox" class="tv-all"> Mostrar itens de outros tipos</label>
      <div class="tv-picklist">${rows}</div>`,
    render: (event, dialog) => {
      const root = dialog.element;
      const search = root.querySelector("input[type=search]");
      const all = root.querySelector(".tv-all");
      const filter = () => {
        root.querySelectorAll(".tv-pick").forEach(row => {
          row.hidden = !row.dataset.name.includes(search.value.toLocaleLowerCase()) || (!all.checked && !row.dataset.fits);
        });
        root.querySelectorAll(".tv-group").forEach(g => { g.hidden = !g.querySelector(".tv-pick:not([hidden])"); g.style.display = g.hidden ? "none" : ""; });
      };
      search.addEventListener("input", filter);
      all.addEventListener("change", filter);
      filter();
    },
    buttons: [{ action: "add", label: "Adicionar", default: true,
      callback: (event, button) => [...button.form.querySelectorAll(".tv-pick:not([hidden]) input:checked")].map(i => i.value) }],
    rejectClose: false
  });
  return Array.isArray(uuids) ? (await Promise.all(uuids.map(uuid => toMenuEntry(uuid, deliveryOf(place))))).map(placed(place)) : [];
}

/** Adds every fitting good from the chosen modules. */
export async function pickModules(added = new Set(), place = "taverna") {
  const goods = (await listProducts()).filter(p => isBulkGood(place, p) && !added.has(p.uuid));
  if (!goods.length) { ui.notifications.warn("Nada novo para adicionar."); return []; }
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
  return (await Promise.all(goods.filter(p => chosen.includes(p.module)).map(p => toMenuEntry(p.uuid, deliveryOf(place))))).map(placed(place));
}
