// GET  /api/character-creator/campaigns/:id/items — the party stash. Members
//      only. ?include_removed=1 returns the history as well as what is held.
// POST /api/character-creator/campaigns/:id/items — add to the stash:
//      { item_id | custom_name, qty?, notes?, journal_entry_id? }
//
// The character's inventory, owned by the party instead. Same shape as
// character_items on purpose — real gear catalog rows, freeform items allowed,
// and soft-deleted rather than deleted, because "what did we used to have" is
// a question a party asks and a DELETE cannot answer.

import { json, readJson, requireCampaign, requireMember, isHiddenNpc, tooLong, TEXT_MAX } from '../../_lib/auth.js';
import { paging, pagedQuery, pageBody } from '../../_lib/paging.js';
import { gearJoin } from '../../_lib/catalog-redirects.js';

// The gear row is joined in rather than copied, so a catalog correction reaches
// the stash the same way it reaches a character sheet.
// Joined on the slug since RETRO-AUDIT R21 - same arms as the character
// sheet's read, and the same reason: a gear id is insertion order. The legacy
// id arm went with migration 046, which dropped the column.
// The claimant is joined whether or not it has been deleted since (migration
// 091): the history says who took a thing, and a character deleted later
// still took it (Nate, 2026-10-19). Only the name is read, and only for a row
// it claimed, with the kind that decides who may see it (showClaimant below).
// The hard delete's ON DELETE SET NULL used to blank it.
const SELECT = `SELECT ci.*, g.name AS item_name, g.slug AS item_slug, g.category AS item_category,
                       g.weight_lbs, g.cost, c.name AS claimed_by_name,
                       c.kind AS claimed_by_kind
                FROM campaign_items ci
                ${gearJoin('ci.gear_slug', 'g')}
                LEFT JOIN characters c ON c.id = ci.claimed_by_character_id`;

// Every member reads the stash, and the G.M. can claim an item for an NPC, so
// a claimant is named under the same rule as a character read: to anyone but
// the G.M. a hidden NPC's name and id are both blank, and `claimed_hidden`
// says only that the item was claimed (Nate, 2026-12-28). The kind itself is
// never sent.
function showClaimant({ claimed_by_kind: kind, ...item }, guard) {
  if (!isHiddenNpc(kind, guard.access.campaign.gm_email, guard.email)) return item;
  return { ...item, claimed_by_name: null, claimed_by_character_id: null, claimed_hidden: true };
}

export async function onRequestGet({ request, env, params }) {
  // Membership gates reading the stash, as it does the notes: the two are the
  // same kind of shared record.
  const guard = await requireMember(request, env, params.id);
  if (guard.res) return guard.res;

  const url = new URL(request.url);
  const includeRemoved = url.searchParams.get('include_removed') === '1';
  const where = includeRemoved ? 'ci.campaign_id = ?' : 'ci.campaign_id = ? AND ci.removed_at IS NULL';
  const { limit, offset } = paging(request);

  const page = await pagedQuery(env, {
    countSql: `SELECT count(*) AS n FROM campaign_items ci WHERE ${where}`,
    countBinds: [params.id],
    rowsSql: `${SELECT} WHERE ${where} ORDER BY ci.removed_at IS NOT NULL, ci.added_at DESC, ci.id DESC`,
    rowsBinds: [params.id],
    limit, offset,
  });
  page.results = page.results.map((item) => showClaimant(item, guard));
  return json(pageBody('items', page));
}

export async function onRequestPost({ request, env, params }) {
  const guard = await requireCampaign(request, env, params.id);
  if (guard.res) return guard.res;

  const b = await readJson(request);
  if (!b) return json({ error: 'Invalid JSON body' }, 400);
  const itemId = Number.isFinite(Number(b.item_id)) ? Math.trunc(Number(b.item_id)) : null;
  const customName = typeof b.custom_name === 'string' && b.custom_name.trim()
    ? b.custom_name.trim() : null;
  if (!itemId && !customName) {
    return json({ error: 'Needs an item_id from the gear catalog, or a custom_name' }, 400);
  }
  const qty = Number.isFinite(Number(b.qty)) && Number(b.qty) > 0 ? Math.trunc(Number(b.qty)) : 1;
  // The note's size on PATCH too (items/[itemId].js), refused before any write.
  const over = tooLong([['The item name', customName, TEXT_MAX.title], ['The item note', b.notes, TEXT_MAX.note]]);
  if (over) return over;

  // The entry has to belong to THIS campaign. A stash row pointing at another
  // table's session note would leak the note's existence through the join.
  const entryId = await entryInCampaign(env, b.journal_entry_id, params.id);

  // The client still sends a numeric `item_id` and the column that stored it is
  // gone, so the slug is derived from that id INSIDE the statement. One round
  // trip, and no window in which a caller could supply one key without the
  // other. RETRO-AUDIT R21.
  const row = await env.DB.prepare(
    `INSERT INTO campaign_items (campaign_id, gear_slug, custom_name, qty, notes, journal_entry_id, added_by)
     VALUES (?, (SELECT slug FROM gear WHERE id = ?), ?, ?, ?, ?, ?) RETURNING id`
  ).bind(params.id, itemId, customName, qty, b.notes ?? null, entryId, guard.email).first();

  const created = await env.DB.prepare(`${SELECT} WHERE ci.id = ?`).bind(row.id).first();
  return json({ item: showClaimant(created, guard) }, 201);
}

export async function entryInCampaign(env, rawId, campaignId) {
  if (!Number.isFinite(Number(rawId))) return null;
  const found = await env.DB.prepare(
    'SELECT id FROM journal_entries WHERE id = ? AND campaign_id = ?'
  ).bind(Math.trunc(Number(rawId)), campaignId).first();
  return found ? found.id : null;
}
