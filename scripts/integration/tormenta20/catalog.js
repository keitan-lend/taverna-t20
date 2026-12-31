import { silverToCopper } from "../../logic/money.js";
import { divineGroup, fromDivinePages } from "../../logic/divine.js";
import { isSacred } from "../../logic/types.js";

// Food and drink are "food"; a few are registered as alchemical (or left without a type).
const MENU_SUBTYPES = new Set(["food", "alchemy", ""]);
const PHYSICAL = ["arma", "equipamento", "consumivel", "tesouro"];
const ARMOR = new Set(["leve", "pesada", "escudo", "traje", "ferramenta"]);

/** Whether a product belongs to this kind of establishment. */
export function fitsType(place, { type, subtype = "", name, divine }) {
  if (place === "armeiro") return type === "arma" || type === "tesouro"
    || (type === "equipamento" && ARMOR.has(subtype)) || (type === "consumivel" && subtype === "ammo");
  if (place === "mistico") return (type === "consumivel" && ["potion", "alchemy", "scroll"].includes(subtype))
    || (type === "equipamento" && ["esoterico", "acessorio"].includes(subtype));
  if (place === "templo") return PHYSICAL.includes(type) && Boolean(divine || divineGroup(name) || isSacred(name));
  return type === "consumivel" && MENU_SUBTYPES.has(subtype);
}

/** Book named in the item, without the page number. */
const bookOf = item => String(item.system?.source ?? "").replace(/[\s,;:(-]*(p|pg|pág|página)\.?\s*\d+.*$/i, "").trim();
const packageTitle = pack => pack.metadata.packageName === game.system.id ? game.system.title
  : game.modules.get(pack.metadata.packageName)?.title ?? pack.metadata.label;

export async function listProducts() {
  const found = [];
  const add = (item, uuid, source, pack = "") => PHYSICAL.includes(item.type) && found.push({
    pack, divine: fromDivinePages(item.system?.source),
    uuid, source: bookOf(item), name: item.name, img: item.img, type: item.type,
    module: source, subtype: item.system?.tipo ?? "", price: Number(item.system?.preco) || 0
  });
  // Creature weapons (claws, bites) are not merchandise.
  for (const pack of game.packs.filter(p => p.documentName === "Item" && !p.collection?.endsWith("habilidades-de-criaturas"))) {
    // Load the documents, not the index: modules such as Tormenta20 - correções fix the type while
    // loading (e.g. "Vinho Elfico" only becomes food then), and the index keeps the raw data.
    try {
      for (const item of await pack.getDocuments({ type__in: PHYSICAL })) add(item, item.uuid, packageTitle(pack), pack.collection ?? "");
    } catch (error) {
      console.warn(`Taverna T20 | compêndio ignorado: ${pack.collection}`, error);
    }
  }
  for (const item of game.items) add(item, item.uuid, "Mundo");
  return found.sort((a, b) => a.name.localeCompare(b.name));
}

/** Menu entry with a snapshot, so delivery works even if the source disappears. */
export async function toMenuEntry(uuid, deliveryMode = "none") {
  const item = await fromUuid(uuid);
  const itemSnapshot = item.toObject();
  delete itemSnapshot._id;
  foundry.utils.setProperty(itemSnapshot, "flags.taverna-t20.sourceUuid", uuid);
  return {
    id: foundry.utils.randomID(), itemUuid: uuid, itemSnapshot, name: item.name, img: item.img,
    priceCopper: silverToCopper(item.system?.preco), stock: null, deliveryMode
  };
}

/** Imported in bulk. Taverns take food and drink only; magic items are always chosen by hand. */
export const isTavernGood = p => p.type === "consumivel" && p.subtype === "food";
export const isBulkGood = (place, p) => place === "taverna" ? isTavernGood(p)
  : fitsType(place, p) && !p.pack.endsWith("equipamentos-magicos");
