import * as money from "./logic/money.js";
import * as tab from "./logic/tab.js";
import * as adapter from "./integration/tormenta20/adapter.js";
import { TavernManager } from "./apps/tavern-manager.js";

let manager;
function openManager() {
  if (!game.user.isGM) return ui.notifications.warn("Apenas o mestre gerencia as tavernas.");
  manager ??= new TavernManager();
  return manager.render({ force: true });
}

Hooks.on("renderJournalDirectory", (app, html) => {
  if (!game.user.isGM || html.querySelector(".tv-open")) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tv-open";
  button.innerHTML = '<i class="fa-solid fa-beer-mug-empty"></i> Tavernas';
  button.addEventListener("click", openManager);
  html.querySelector(".directory-header")?.append(button);
});

Hooks.once("ready", () => {
  if (game.system.id !== "tormenta20") return ui.notifications.error("Taverna T20 requer o sistema Tormenta20.");
  game.modules.get("taverna-t20").api = { open: openManager, money, tab, adapter };
  console.log("Taverna T20 | pronto");
});
