// A statted NPC as a snapshot, and back again - the NPC library's two moves.
//
// A sheet is more than its `characters` row: the picks it has not spent yet,
// the grants the G.M. gave it, the gear it carries and the vehicles it owns are
// rows of their own. A snapshot takes all of them, so a library copy pulled
// into another campaign is the same NPC and not a row missing its inventory.
// What it leaves out on purpose: level_history and play_events (a copy starts
// with no past), the dossier's portrait (on `npcs`, not the sheet), and any
// item or vehicle already removed.
//
// COLUMNS ARE READ, NOT LISTED. The character's columns come from the row
// itself, and a restore writes only the columns the table has today - so a
// column added to `characters` later is carried by snapshots taken after it,
// and a snapshot taken before it restores without it, rather than either one
// failing on a name.

const SNAPSHOT_VERSION = 1;

// Columns that belong to where a row lives, not to the NPC. `deleted_at`
// (migration 091) among them: whether a row is live is not part of a sheet, and
// a copy is born live.
const PLACE_COLS = new Set(['id', 'campaign_id', 'player_email', 'kind', 'created_at', 'updated_at', 'deleted_at']);

// The child tables, and the columns of each that travel.
const CHILDREN = {
  skill_picks: { table: 'pending_skill_picks', where: 'claimed_at IS NULL',
    cols: ['granted_at_level', 'count', 'categories', 'kind'] },
  power_picks: { table: 'pending_power_picks', where: 'claimed_at IS NULL',
    cols: ['granted_at_level', 'count', 'kind', 'spell_levels', 'spell_traditions', 'categories', 'slot',
      'from_names', 'note'] },
  grants: { table: 'character_grants', where: '1',
    cols: ['kind', 'name', 'value', 'detail', 'reason', 'granted_by', 'granted_at_level', 'claimed_at'] },
  items: { table: 'character_items', where: 'removed_at IS NULL',
    cols: ['gear_slug', 'custom_name', 'qty', 'equipped', 'notes', 'enchantments'] },
  vehicles: { table: 'character_vehicles', where: 'removed_at IS NULL',
    cols: ['vehicle_slug', 'custom_name', 'nickname', 'mdc_current', 'notes'] },
};

async function snapshotCharacter(env, characterId) {
  const row = await env.DB.prepare('SELECT * FROM characters WHERE id = ? AND deleted_at IS NULL').bind(characterId).first();
  if (!row) return null;
  const character = Object.fromEntries(Object.entries(row).filter(([k]) => !PLACE_COLS.has(k)));
  const out = { version: SNAPSHOT_VERSION, character };
  const reads = await env.DB.batch(Object.values(CHILDREN).map((c) =>
    env.DB.prepare(`SELECT ${c.cols.join(', ')} FROM ${c.table} WHERE character_id = ? AND ${c.where} ORDER BY id`)
      .bind(characterId)));
  Object.keys(CHILDREN).forEach((k, i) => { out[k] = reads[i].results || []; });
  return out;
}

/**
 * Write a snapshot back as a new statted NPC in a campaign: a kind = 'npc'
 * characters row owned by `email`, and its child rows. Returns the new id.
 * `notes` REPLACES the sheet's notes when given (the caller appends to them).
 * `kind` is 'pc' for a library entry transferred to a player. `extraWrites`
 * are statements that must land with the child rows or not at all - the
 * transfer's delete of the entry - run in the same batch; with any, the
 * answer is { id, extra } and `extra` holds their results.
 */
export async function restoreSnapshot(env, snap, { campaignId, email, name = null, notes = undefined,
  kind = 'npc', extraWrites = [] }) {
  const { results: info } = await env.DB.prepare('SELECT name FROM pragma_table_info(\'characters\')').all();
  const has = new Set((info || []).map((c) => c.name));
  const fields = { ...snap.character };
  if (name) fields.name = name;
  if (notes !== undefined) fields.notes = notes;
  const cols = Object.keys(fields).filter((k) => has.has(k) && !PLACE_COLS.has(k));
  const all = ['campaign_id', 'player_email', 'kind', ...cols];
  const row = await env.DB.prepare(
    `INSERT INTO characters (${all.join(', ')}) VALUES (${all.map(() => '?').join(', ')}) RETURNING id`
  ).bind(campaignId, email, kind, ...cols.map((k) => fields[k] ?? null)).first();
  const id = row.id;
  const writes = [];
  for (const [key, c] of Object.entries(CHILDREN)) {
    for (const r of snap[key] || []) {
      const cs = c.cols.filter((k) => k in r);
      writes.push(env.DB.prepare(
        `INSERT INTO ${c.table} (character_id, ${cs.join(', ')}) VALUES (?, ${cs.map(() => '?').join(', ')})`
      ).bind(id, ...cs.map((k) => r[k] ?? null)));
    }
  }
  writes.push(...extraWrites);
  let results = [];
  if (writes.length) {
    try { results = await env.DB.batch(writes); }
    catch (e) {
      // Half a copy is worse than none: take the row back out, and say why.
      await env.DB.prepare('DELETE FROM characters WHERE id = ?').bind(id).run();
      throw e;
    }
  }
  if (extraWrites.length) return { id, extra: results.slice(-extraWrites.length) };
  return id;
}

// What a list shows without shipping every sheet: from the snapshot's row.
export function summary(entry) {
  let c = {};
  try { c = JSON.parse(entry.sheet).character || {}; } catch { /* shown bare */ }
  return {
    id: entry.id, name: entry.name, system: entry.system, source: entry.source, notes: entry.notes,
    class_id: c.class_id ?? null, occ_class_id: c.occ_class_id ?? null, level: c.level ?? null,
    created_at: entry.created_at, updated_at: entry.updated_at,
  };
}

/**
 * Save a campaign's statted NPC into its G.M.'s library. The caller has
 * already established that `email` is that campaign's G.M. `extraWrites` are
 * statements that must land with the entry or not at all - the move's delete of
 * the row - run in the same batch, after it.
 */
export async function saveToLibrary(env, characterId, email, source, extraWrites = []) {
  const snap = await snapshotCharacter(env, characterId);
  if (!snap) return null;
  const camp = await env.DB.prepare(
    'SELECT campaigns.system FROM characters JOIN campaigns ON campaigns.id = characters.campaign_id WHERE characters.id = ? AND characters.deleted_at IS NULL'
  ).bind(characterId).first();
  const [saved] = await env.DB.batch([env.DB.prepare(
    `INSERT INTO npc_library (owner_email, name, system, sheet, source) VALUES (?, ?, ?, ?, ?)
     RETURNING id, name, system, source, created_at`
  ).bind(email, snap.character.name, camp?.system ?? null, JSON.stringify(snap), source), ...extraWrites]);
  return saved.results[0];
}

// "Roll straight into the library": the roller made a campaign row by the same
// path it always takes; keep a copy in the library and take the row back out,
// in one batch, so the NPC is never in both places or neither.
export async function moveToLibrary(env, characterId, email, source) {
  return saveToLibrary(env, characterId, email, source,
    [env.DB.prepare('DELETE FROM characters WHERE id = ?').bind(characterId)]);
}
