/**
 * Three-way merge for the Life OS cloud snapshot.
 *
 * Each device remembers the last snapshot it agreed on with the cloud ("base").
 * When the cloud has moved on and this device also has unsaved changes, both
 * sides are merged record by record instead of one overwriting the other:
 *
 * - something new on either side is kept;
 * - a change on only one side wins over the unchanged side;
 * - an edit beats a delete (nothing someone just worked on silently disappears);
 * - a delete sticks when the other side did not touch that record;
 * - if both sides changed the same record, its fields are merged the same way,
 *   and only a true clash on one field goes to the newer record (then this device).
 *
 * Arrays of records are matched by `id`; arrays of plain values (habit check-in
 * days, tags) are merged as sets. Without a base (first sync of a device) the
 * merge is a union, so nothing is lost.
 */

type Json = unknown;
const key = (value: Json) => JSON.stringify(value);
const same = (a: Json, b: Json) => a === b || key(a) === key(b);
const isPlainObject = (value: Json): value is Record<string, Json> => !!value && typeof value === 'object' && !Array.isArray(value);
const hasId = (value: Json): value is { id: string } => isPlainObject(value) && (typeof value.id === 'string' || typeof value.id === 'number');

const stamp = (value: Json) => {
  if (!isPlainObject(value)) return 0;
  for (const field of ['updatedAt', 'updated_at', 'completedAt', 'createdAt', 'created_at', 'date']) {
    const raw = value[field];
    if (typeof raw === 'string') { const time = Date.parse(raw); if (!Number.isNaN(time)) return time; }
  }
  return 0;
};

function mergeArrays(base: Json[] | undefined, local: Json[], remote: Json[]): Json[] {
  const byId = local.every(hasId) && remote.every(hasId) && (base ?? []).every(hasId);
  const id = (value: Json) => (byId ? String((value as { id: string }).id) : key(value));
  const index = (list: Json[] | undefined) => { const map = new Map<string, Json>(); (list ?? []).forEach((value) => map.set(id(value), value)); return map; };
  const b = index(base), l = index(local), r = index(remote);

  // Keep the order the user last changed: local order if only this device reordered.
  const baseOrder = (base ?? []).map(id), localOrder = local.map(id), remoteOrder = remote.map(id);
  const localReordered = !same(localOrder.filter((k) => b.has(k) && r.has(k)), baseOrder.filter((k) => l.has(k) && r.has(k)));
  const primary = localReordered ? localOrder : remoteOrder;
  const secondary = localReordered ? remoteOrder : localOrder;
  const order: string[] = [];
  const seen = new Set<string>();
  for (const k of [...primary, ...secondary]) if (!seen.has(k)) { seen.add(k); order.push(k); }

  const out: Json[] = [];
  for (const k of order) {
    const inB = b.has(k), inL = l.has(k), inR = r.has(k);
    if (inL && inR) out.push(mergeValue(b.get(k), l.get(k), r.get(k)));
    else if (inL) { if (!inB || !same(l.get(k), b.get(k))) out.push(l.get(k)); }      // remote deleted: keep only if edited here
    else if (inR) { if (!inB || !same(r.get(k), b.get(k))) out.push(r.get(k)); }      // deleted here: keep only if edited remotely
  }
  return out;
}

export function mergeValue(base: Json, local: Json, remote: Json): Json {
  if (same(local, remote)) return local;
  if (base !== undefined && same(base, local)) return remote;
  if (base !== undefined && same(base, remote)) return local;
  if (Array.isArray(local) && Array.isArray(remote)) return mergeArrays(Array.isArray(base) ? base : undefined, local, remote);
  if (isPlainObject(local) && isPlainObject(remote)) {
    const b = isPlainObject(base) ? base : undefined;
    const out: Record<string, Json> = {};
    for (const field of new Set([...Object.keys(remote), ...Object.keys(local)])) {
      const inL = field in local, inR = field in remote;
      if (inL && inR) out[field] = mergeValue(b?.[field], local[field], remote[field]);
      else if (inL) { if (!b || !(field in b) || !same(local[field], b[field])) out[field] = local[field]; }
      else if (inR) { if (!b || !(field in b) || !same(remote[field], b[field])) out[field] = remote[field]; }
    }
    return out;
  }
  // A true clash on a single value: the newer record wins, otherwise this device.
  return stamp(remote) > stamp(local) ? remote : local;
}

/** Merge whole snapshots. `base` may be null (never synced on this device). */
export function mergeSnapshots<T extends Record<string, Json>>(base: T | null, local: T, remote: T): T {
  return mergeValue(base ?? undefined, local, remote) as T;
}
