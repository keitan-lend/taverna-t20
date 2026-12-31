// One JournalEntry per tavern, hidden from players. Writes are queued on the GM client.
import { normalize } from "../logic/tavern-model.js";

const ID = "taverna-t20";
let queue = Promise.resolve();

export function list() {
  return game.journal.filter(e => e.getFlag(ID, "tavern"))
    .map(e => ({ id: e.id, tavern: get(e.id) }))
    .sort((a, b) => a.tavern.name.localeCompare(b.tavern.name));
}

export function get(id) {
  const data = game.journal.get(id)?.getFlag(ID, "tavern");
  return data ? normalize(foundry.utils.deepClone(data)) : null;
}

export async function create(data) {
  const tavern = normalize(data);
  const entry = await JournalEntry.create({ name: tavern.name, ownership: { default: 0 }, flags: { [ID]: { tavern } } });
  return entry.id;
}

export function update(id, change) {
  const run = queue.then(async () => {
    const tavern = change(get(id));
    await game.journal.get(id).update({ name: tavern.name, [`flags.${ID}.tavern`]: tavern });
  });
  queue = run.catch(() => {});
  return run;
}

export function duplicate(id) {
  const source = get(id);
  return create({ ...source, name: `${source.name} (cópia)`, open: false, cash: 0, guests: [], tab: [], ledger: [], payments: [], day: 0, slept: [] });
}

export const remove = id => game.journal.get(id)?.delete();
