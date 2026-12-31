// Items tied to the gods (Deuses de Arton, p. 48-59), as added by Foundry supplements.
// Names only, to recognise what is already installed: the module ships no item data.
const NAMES = {
  "Itens sagrados": "Água benta concentrada|Amuleto de Khalmyr|Amuleto de Nimb|Apanhador de sonhos|Aspersório|Cajado de pastor|Cálice consagrado|Colar do suplicante|Emblema religioso|Férula|Panfleto de aforismos|Patuá|Texto sagrado|Trombeta do cruzado",
  "Vestuário": "Anel eclesiástico|Carcaça do predador primal|Garras do predador primal|Hábito monástico|Hábito sacerdotal|Manto de alto sacerdote|Penas do predador primal|Piercing de umbigo|Sandálias|Tonsura|Túnica do virtuoso",
  "Esotéricos": "Afiador solar|Báculo da retribuição|Contas de oração|Estola|Frasco purificador|Medalhão afiado|Ostensório santificado|Rede de almas|Turíbulo ungido",
  "Alquímicos": "Granada redentora|Santa granada de mão|Incenso|Lucidílico|Água benta|Favo de mel|Fitilho consagrado|Flor de orlyn|Lantejoula|Frasco de luz|Pena de anjo|Pedra de sombras|Vela eclesiástica",
  "Alimentos divinos": "Abraço da noite|Assado de entranhas|Bênção dos mares|Bolinho de jade|Bombas de saber|Caldo de Lena|Coragem de sangue|Deleite mágico|Frescor de Nimb|Joia do deserto|Justos de Khalmyr|Justos virtuosos|Manjar da paz|Ouro de dragão|Ovos de raposa|Pão de Thwor|Presente da terra|Renascer gentil|Suflê rubro|Tesouro de Valkaria",
  "Serviços": "Casamento|Cerimônia religiosa|Sacramento",
  "Itens litúrgicos": "Cilício vivo|Coração corrompido|Coroa de flores|Cajado das matas|Tapeçaria da guerra|Machado da bravura|Alfange dourado|Cimitarra solar|Adaga sorrateira|Cubo armadilha|Lança da dominação|Ossos dracônicos|Espada monástica|Armadura do julgamento|Caldeirão da vida|Alabarda da coragem|Katana da determinação|Instrumento da alegria|Véu diáfano|Colar de presas|Maça monstruosa|Jarro das profundezas|Tridente aquoso|Adaga ofídica|Bordão sabichão|Escrivaninha consagrada|Vestido noturno|Machado lamnoriano|Espada imaculada|Pira póstera|Botas inquietas|Mangual aventureiro|Argolas místicas|Varinha da generosidade"
};

const plain = text => String(text ?? "").normalize("NFD").replace(/\p{M}/gu, "").replace(/\(.*?\)/g, "").replace(/\s+/g, " ").trim().toLowerCase();
const GROUP = new Map(Object.entries(NAMES).flatMap(([group, list]) => list.split("|").map(name => [plain(name), group])));

export const divineGroup = name => GROUP.get(plain(name)) ?? null;

/** True when the item cites one of those pages, whatever its name. */
export function fromDivinePages(source) {
  const match = /deuses de arton\D*?(\d+)/i.exec(String(source ?? ""));
  return Boolean(match) && match[1] >= 48 && match[1] <= 59;
}
