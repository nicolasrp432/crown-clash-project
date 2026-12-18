/** Preserve literal IDs and declaration order across menus, validation and saves. */
export function catalog<const Entries extends readonly { id: string }[]>(...entries: Entries) {
  type Id = Entries[number]['id'];
  const byId = Object.create(null) as Record<Id, Entries[number]>;
  const ids: Id[] = [];
  for (const entry of entries) {
    const id = entry.id as Id;
    if (!/^[a-z][a-z0-9_-]*$/.test(id) || id in byId) throw new Error('Invalid or duplicate catalog ID: ' + id);
    ids.push(id);
    byId[id] = entry;
  }
  return { byId: Object.freeze(byId), ids: Object.freeze(ids) };
}
