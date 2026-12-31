// Kinds of establishment: what each one offers and how its menu is grouped.
export const TYPES = {
  taverna: { label: "Taverna", icon: "🍺", lodging: true, categories: ["Comidas", "Bebidas", "Poções", "Outros"] },
  armeiro: { label: "Armeiro", icon: "⚔️", lodging: false, categories: ["Armas", "Armaduras", "Escudos", "Vestuário", "Equipamentos", "Outros"] },
  templo: { label: "Templo", icon: "⛪", lodging: true, categories: ["Itens sagrados", "Esotéricos", "Vestuário", "Alquímicos", "Alimentos divinos", "Serviços", "Itens litúrgicos", "Poções", "Outros"] },
  mistico: { label: "Místico", icon: "🔮", lodging: false, categories: ["Poções", "Alquímicos", "Pergaminhos", "Esotéricos", "Acessórios", "Outros"] }
};

export const typeOf = tavern => TYPES[tavern.type] ?? TYPES.taverna;

import { divineGroup } from "./divine.js";

// The system has no "religious" type, so those items are told apart by name.
export const isSacred = name => /sagrad|sacerdot|cerimonial|eclesi[aá]stic|profan|[áa]gua benta/i.test(name ?? "");

const BY_SUBTYPE = { ammo: "Armas", leve: "Armaduras", pesada: "Armaduras", escudo: "Escudos", traje: "Vestuário",
  ferramenta: "Equipamentos", potion: "Poções", alchemy: "Alquímicos", scroll: "Pergaminhos",
  esoterico: "Esotéricos", acessorio: "Acessórios" };

/** Category of an item outside the tavern (the tavern tells drinks apart by name). */
export function shopCategory(type, item, name) {
  if (type === "templo") {
    const group = divineGroup(name) ?? (isSacred(name) ? "Itens sagrados" : null);
    if (group) return group;
    if (item.system?.tipo === "food") return "Alimentos divinos";
  }
  const category = item.type === "arma" ? "Armas" : item.type === "tesouro" ? "Equipamentos" : BY_SUBTYPE[item.system?.tipo];
  return TYPES[type].categories.includes(category) ? category : "Outros";
}
