import { listProducts, toMenuEntry } from "../integration/tormenta20/catalog.js";

const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** Returns the chosen menu entries (empty if cancelled). */
export async function pickProducts() {
  const products = await listProducts();
  const rows = products.map(p => `<label class="tv-pick" data-name="${esc(p.name.toLocaleLowerCase())}" data-type="${p.type}">
    <input type="checkbox" value="${p.uuid}"><img src="${esc(p.img)}"><span>${esc(p.name)}</span>
    <small>${esc(p.source)} · T$ ${p.price}</small></label>`).join("");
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
      search.addEventListener("input", filter);
      equip.addEventListener("change", filter);
      filter();
    },
    buttons: [{ action: "add", label: "Adicionar", default: true,
      callback: (event, button) => [...button.form.querySelectorAll(".tv-pick input:checked")].map(i => i.value) }],
    rejectClose: false
  });
  return Array.isArray(uuids) ? Promise.all(uuids.map(toMenuEntry)) : [];
}
