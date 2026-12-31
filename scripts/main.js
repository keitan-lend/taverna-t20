import * as money from "./logic/money.js";
import * as tab from "./logic/tab.js";
import * as adapter from "./integration/tormenta20/adapter.js";
import { TavernManager } from "./apps/tavern-manager.js";
import { PlayerTavern } from "./apps/player-tavern.js";
import { register } from "./services/network.js";
import { registerClock } from "./services/time.js";

let manager, player;
function openManager() {
  if (!game.user.isGM) {
    player ??= new PlayerTavern();
    return player.render({ force: true });
  }
  manager ??= new TavernManager();
  return manager.render({ force: true });
}

Hooks.on("renderJournalDirectory", (app, html) => {
  if (html.querySelector(".tv-open")) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tv-open";
  button.innerHTML = '<i class="fa-solid fa-beer-mug-empty"></i> Estabelecimentos';
  button.addEventListener("click", openManager);
  html.querySelector(".directory-header")?.append(button);
});

// World documents sync to every client, so open windows just redraw.
for (const hook of ["createJournalEntry", "updateJournalEntry", "deleteJournalEntry"]) {
  Hooks.on(hook, entry => {
    if (!entry.flags?.["taverna-t20"]) return;
    for (const app of [manager, player]) if (app?.rendered) app.render();
  });
}

Hooks.once("ready", () => {
  if (game.system.id !== "tormenta20") return ui.notifications.error("Taverna T20 requer o sistema Tormenta20.");
  register();
  registerClock();
  game.modules.get("taverna-t20").api = { open: openManager, money, tab, adapter };
  console.log("Taverna T20 | pronto");
});
