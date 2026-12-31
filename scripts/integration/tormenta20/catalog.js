import { silverToCopper } from "../../logic/money.js";

// Food and drink are "food"; a few are registered as alchemical (or left without a type).
const MENU_SUBTYPES = new Set(["food", "alchemy", ""]);

/** Book named in the item, without the page number. */
const bookOf = item => String(item.system?.source ?? "").replace(/[\s,;:(-]*(p|pg|pág|página)\.?\s*\d+.*$/i, "").trim();
const packageTitle = pack => pack.metadata.packageName === game.system.id ? game.system.title
  : game.modules.get(pack.metadata.packageName)?.title ?? pack.metadata.label;

export async function listProducts() {
  const found = [];
  const add = (item, uuid, source) => item.type === "consumivel" && MENU_SUBTYPES.has(item.system?.tipo ?? "") && found.push({
    uuid, source: bookOf(item), name: item.name, img: item.img, type: item.type,
    module: source, subtype: item.system?.tipo, price: Number(item.system?.preco) || 0
  });
  for (const pack of game.packs.filter(p => p.documentName === "Item")) {
    // Load the documents, not the index: modules such as Tormenta20 - correções fix the type while
    // loading (e.g. "Vinho Elfico" only becomes food then), and the index keeps the raw data.
    try {
      for (const item of await pack.getDocuments({ type: "consumivel" })) add(item, item.uuid, packageTitle(pack));
    } catch (error) {
      console.warn(`Taverna T20 | compêndio ignorado: ${pack.collection}`, error);
    }
  }
  for (const item of game.items) add(item, item.uuid, "Mundo");
  return found.sort((a, b) => a.name.localeCompare(b.name));
}

/** Menu entry with a snapshot, so delivery works even if the source disappears. */
export async function toMenuEntry(uuid) {
  const item = await fromUuid(uuid);
  const itemSnapshot = item.toObject();
  delete itemSnapshot._id;
  foundry.utils.setProperty(itemSnapshot, "flags.taverna-t20.sourceUuid", uuid);
  return {
    id: foundry.utils.randomID(), itemUuid: uuid, itemSnapshot, name: item.name, img: item.img,
    priceCopper: silverToCopper(item.system?.preco), stock: null, deliveryMode: "none"
  };
}

/** Imported in bulk: food and drink only. Alchemical ones are chosen by hand. */
export const isTavernGood = p => p.type === "consumivel" && p.subtype === "food";
