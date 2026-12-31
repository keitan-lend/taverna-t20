import { listProducts, toMenuEntry } from "../integration/tormenta20/catalog.js";

const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** Returns the chosen menu entries (empty if cancelled). */
export async function pickProducts() {
  const products = await listProducts();
  const row = p => `<label class="tv-pick" data-name="${esc(p.name.toLocaleLowerCase())}" data-type="${p.type}">
    <input type="checkbox" value="${p.uuid}"><img src="${esc(p.img)}"><span>${esc(p.name)}</span><small>T$ ${p.price}</small></label>`;
  const rows = [...new Set(products.map(p => p.source))].sort().map(source => `<fieldset class="tv-group">
    <label><input type="checkbox" class="tv-all"> <strong>Todos de ${esc(source)}</strong></label>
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
      root.querySelectorAll(".tv-all").forEach(all => all.addEventListener("change", () => {
        all.closest(".tv-group").querySelectorAll(".tv-pick:not([hidden]) input").forEach(i => { i.checked = all.checked; });
      }));
    },
    buttons: [{ action: "add", label: "Adicionar", default: true,
      callback: (event, button) => [...button.form.querySelectorAll(".tv-pick:not([hidden]) input:checked")].map(i => i.value) }],
    rejectClose: false
  });
  return Array.isArray(uuids) ? Promise.all(uuids.map(toMenuEntry)) : [];
}
