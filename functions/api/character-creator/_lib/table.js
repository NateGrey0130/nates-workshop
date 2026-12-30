// The Table, Palladium's half: the D1 questions the shared table routes
// (functions/api/_lib/table-room.js) ask, answered from this group's own
// database. The shared file may reach no D1, so everything that names `DB` or a
// Palladium table is here.
//
// A PLAYER is someone with a player character in the campaign - `kind = 'pc'`,
// so a GM's statted NPC (migration 070) never seats anyone.

import { getUserEmail } from './auth.js';
import { playerView } from './city-view.js';
import { citySvg } from './city-svg.js';
import { initiativeNumbers } from './combat-numbers.js';
import { selectInChunks } from './sql-chunk.js';

export const game = 'palladium';
export const email = getUserEmail;

const id = (v) => (/^[1-9]\d{0,11}$/.test(String(v ?? '')) ? Number(v) : null);

export async function campaign(env, campaignId) {
  const cid = id(campaignId);
  if (!cid) return null;
  // A deleted campaign (migration 092) has no table, as a missing one has none.
  const row = await env.DB.prepare('SELECT id, name, gm_email FROM campaigns WHERE id = ? AND deleted_at IS NULL')
    .bind(cid).first();
  return row ? { id: row.id, name: row.name, gmEmail: row.gm_email } : null;
}

// A deleted character (migration 091) is seated, rolled for and listed by
// none of the reads below.
export async function characters(env, campaignId, who) {
  const { results } = await env.DB.prepare(
    `SELECT id, name FROM characters WHERE campaign_id = ? AND player_email = ? AND kind = 'pc' AND deleted_at IS NULL ORDER BY name`
  ).bind(campaignId, who).all();
  return results.map((r) => ({ id: String(r.id), name: r.name }));
}

export async function character(env, characterId) {
  const cid = id(characterId);
  if (!cid) return null;
  const row = await env.DB.prepare(
    // Nor is a character in a deleted campaign (migration 092), which is hidden
    // with it: the sheet's rolls reach this read without passing campaign().
    `SELECT id, name, campaign_id, player_email FROM characters WHERE id = ? AND kind = 'pc' AND deleted_at IS NULL
        AND campaign_id IN (SELECT id FROM campaigns WHERE deleted_at IS NULL)`
  ).bind(cid).first();
  return row ? { id: row.id, name: row.name, campaignId: row.campaign_id, email: row.player_email } : null;
}

export async function openSession(env, campaignId) {
  return env.DB.prepare(
    'SELECT id, code FROM table_sessions WHERE campaign_id = ? AND closed_at IS NULL'
  ).bind(campaignId).first();
}

// The partial unique index on (campaign_id) WHERE closed_at IS NULL is what
// makes a second open table for one campaign fail here rather than exist.
export async function startSession(env, campaignId, code, who) {
  await env.DB.prepare(
    'INSERT INTO table_sessions (campaign_id, code, opened_by) VALUES (?, ?, ?)'
  ).bind(campaignId, code, who).run();
}

export async function saveSession(env, sessionId, { feed, reason }) {
  await env.DB.prepare(
    `UPDATE table_sessions SET closed_at = datetime('now'), closed_reason = ?, feed = ?, roll_count = ?
     WHERE id = ? AND closed_at IS NULL`
  ).bind(reason, JSON.stringify(feed), feed.length, sessionId).run();
}

export async function sessions(env, campaignId, limit) {
  const { results } = await env.DB.prepare(
    `SELECT id, code, opened_by, opened_at, closed_at, closed_reason, roll_count, feed
     FROM table_sessions WHERE campaign_id = ? AND closed_at IS NOT NULL ORDER BY id DESC LIMIT ?`
  ).bind(campaignId, limit).all();
  return results;
}

// ---------- initiative (phase 3) ----------
//
// A character's initiative bonus and attacks per melee, derived as the sheet
// derives them (combat-numbers.js). The room keeps them on the player's seat,
// so a phone's Roll initiative is d20 plus the SHEET's bonus, not the page's.

const withNumbers = async (env, rows) => {
  const nums = await initiativeNumbers(env, rows);
  return (id) => nums.get(String(id)) ?? { bonus: 0, attacks: 2 };
};

// The characters a player may seat, each with `init`.
export async function seatStats(env, campaignId, chars) {
  if (!chars.length) return chars;
  const rows = await selectInChunks(chars.map((c) => Number(c.id)), (batch) => env.DB.prepare(
    `SELECT * FROM characters WHERE campaign_id = ? AND kind = 'pc' AND deleted_at IS NULL AND id IN (${batch.map(() => '?').join(', ')})`
  ).bind(campaignId, ...batch));
  const of = await withNumbers(env, rows);
  return chars.map((c) => ({ ...c, init: of(c.id) }));
}

// Everyone the GM may add to initiative: the campaign's player characters and
// its statted NPCs (migration 070's kind = 'npc' rows, the ones GM Tools lists).
export async function roster(env, campaignId) {
  const { results } = await env.DB.prepare(
    `SELECT * FROM characters WHERE campaign_id = ? AND kind IN ('pc', 'npc') AND deleted_at IS NULL ORDER BY kind DESC, name`
  ).bind(campaignId).all();
  const of = await withNumbers(env, results);
  return results.map((r) => ({ kind: r.kind, ref: String(r.id), name: r.name, init: of(r.id) }));
}

// ---------- pictures on the table (phase 2) ----------
//
// Two kinds on this side: a setting page's picture, and a City Creator city's
// map. Each is looked up INSIDE the campaign the table is for, so a ref naming
// another campaign's picture is not found. Whether the caller may have it at
// all is the room's question, asked by the shared route before this is called.

async function imageRow(env, campaignId, ref) {
  return env.DB.prepare('SELECT id, r2_key, content_type, caption FROM campaign_images WHERE id = ? AND campaign_id = ?')
    .bind(Number(ref.id), campaignId).first();
}

async function cityRow(env, campaignId, ref) {
  return env.DB.prepare('SELECT id, campaign_id, name, data FROM cities WHERE id = ? AND campaign_id = ?')
    .bind(Number(ref.id), campaignId).first();
}

// The caption the table shows. A picture's own caption and nothing else - the
// page it sits on is titled for the GM, and its title may give a plot away. A
// city by the name its players' view carries.
export async function describe(env, campaignId, ref) {
  if (ref.kind === 'image') {
    const row = await imageRow(env, campaignId, ref);
    return row ? { caption: row.caption || '' } : null;
  }
  if (ref.kind === 'city') {
    const row = await cityRow(env, campaignId, ref);
    if (!row) return null;
    try { return { caption: playerView(row, JSON.parse(row.data)).name }; } catch { return null; }
  }
  return null;
}

export async function image(env, campaignId, ref) {
  if (ref.kind === 'image') {
    const row = await imageRow(env, campaignId, ref);
    if (!row) return null;
    if (!env.MEDIA) return { error: 'Image storage is not configured on this environment', status: 501 };
    const object = await env.MEDIA.get(row.r2_key);
    if (!object) return { error: 'Image is recorded but missing from storage', status: 502 };
    return { body: object.body, contentType: object.httpMetadata?.contentType || row.content_type };
  }
  if (ref.kind === 'city') {
    const row = await cityRow(env, campaignId, ref);
    if (!row) return null;
    let city;
    try { city = JSON.parse(row.data); } catch { return { error: 'This city cannot be read', status: 500 }; }
    return { body: citySvg(playerView(row, city)), contentType: 'image/svg+xml; charset=utf-8' };
  }
  return null;
}
