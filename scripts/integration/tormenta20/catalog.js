import { silverToCopper } from "../../logic/money.js";

const TYPES = new Set(["consumivel", "equipamento"]);

/** Book named in the item, without the page number. */
const bookOf = item => String(item.system?.source ?? "").replace(/[\s,;:(-]*(p|pg|pág|página)\.?\s*\d+.*$/i, "").trim();
const packageTitle = pack => pack.metadata.packageName === game.system.id ? game.system.title
  : game.modules.get(pack.metadata.packageName)?.title ?? pack.metadata.label;

export async function listProducts() {
  const found = [];
  const add = (item, uuid, source) => TYPES.has(item.type) && found.push({
    uuid, source: bookOf(item) || source, name: item.name, img: item.img, type: item.type,
    module: source, subtype: item.system?.tipo, price: Number(item.system?.preco) || 0
  });
  for (const pack of game.packs.filter(p => p.documentName === "Item")) {
    const index = await pack.getIndex({ fields: ["system.preco", "system.source", "system.tipo"] });
    for (const e of index) add(e, e.uuid, packageTitle(pack));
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

/** What a tavern sells in bulk: consumables, except potions (an alchemist's goods). */
export const isTavernGood = p => p.type === "consumivel" && p.subtype !== "potion";
