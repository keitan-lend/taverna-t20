import * as money from "./logic/money.js";
import * as tab from "./logic/tab.js";
import * as adapter from "./integration/tormenta20/adapter.js";

Hooks.once("ready", () => {
  if (game.system.id !== "tormenta20") return ui.notifications.error("Taverna T20 requer o sistema Tormenta20.");
  // Temporary API to validate the integration from the console; screens come next.
  game.modules.get("taverna-t20").api = { money, tab, adapter };
  console.log("Taverna T20 | pronto");
});
