// Consuming goes through the system's own Item#roll, so its dialog, chat card and any
// module that extends them (e.g. Tormenta20 - correções) behave as if used from the sheet.
// The card keeps item data and effects in its flags, so the temporary item can be removed.

/** Returns false if the player cancelled or the system refused the use. */
export async function useItem(actor, snapshot) {
  const data = foundry.utils.deepClone(snapshot);
  delete data._id;
  data.system.qtd = 1;
  foundry.utils.setProperty(data, "flags.taverna-t20.temporary", true);
  const [item] = await actor.createEmbeddedDocuments("Item", [data]);
  try {
    // Item#roll reads event.shiftKey to decide whether to open the usage dialog.
    return Boolean(await item.roll({ event: { shiftKey: false } }));
  } finally {
    await item.delete();
  }
}
