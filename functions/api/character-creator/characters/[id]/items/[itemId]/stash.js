// POST /api/character-creator/characters/:id/items/:itemId/stash — { qty? }
//
// Hand an item from this character's inventory to their campaign's party
// stash: the other half of the stash's "claim", which moves loot the other
// way (campaigns/[id]/items/[itemId].js). Before this, giving something back
// to the party was two edits on two pages - remove it here, type it again
// there - and either half alone left the item in two places or none.
//
// `qty` below the row's quantity SPLITS the row: that many go to the stash and
// the rest stay on the sheet. Absent, or the whole quantity, moves the row.
//
// ONE BATCH, for the reason the claim gives: an item that left the sheet
// without arriving in the stash is destroyed, and one that arrived without
// leaving is duplicated. The log line is in the batch too, so no move goes
// unlogged. All three statements carry the same guard, one string, so they land
// together or not at all, and two presses at once cannot move the item twice.
// Which quantity the guard asks for depends on the move:
//   a split  `qty > ?`  the row must still hold more than is leaving, or there
//                       is nothing to stay behind. Any larger number will do.
//   a whole  `qty = ?`  the row must still hold exactly what was read. If it
//                       rose since, `>=` would send the old number and remove
//                       the new one, destroying the difference.
// A row that fails the guard is a 409 and nothing is written.
//
// Who may: whoever may write this character (its owner or the G.M.). Owning a
// character in a campaign is what membership IS (docs/campaign-and-play.md),
// so no second campaign check is needed - the character's own campaign_id is
// the only stash it can reach.
//
// AN ENCHANTED ITEM IS REFUSED. campaign_items has no enchantments column, so
// the move would silently strip what makes it a Demon Slayer rather than a
// long sword. Say so, rather than lose it.
//
// SO IS A PART-USED WEAPON, for the same reason: campaign_items has no
// ammo_current, and a NULL count reads as full, so a weapon with 3 of 20
// rounds would come back with 20. A reload stores the magazine size, not NULL,
// so a count that reaches it is full and moves. A count whose magazine size
// cannot be read is refused, because it would be lost whatever it is.
//
// The character's play log gets a 'stash' event naming what went, so the
// session recap can say it. It carries no changes to reverse, so undo skips
// it (events/undo.js lists the kind) rather than spending a press on nothing.

import { getUserEmail, unauthorized, json, readJson, forbidden, characterAccess } from '../../../../_lib/auth.js';

export async function onRequestPost({ request, env, params }) {
  const email = getUserEmail(request);
  if (!email) return unauthorized();
  const access = await characterAccess(env, params.id, email);
  if (!access.found) return json({ error: 'Character not found' }, 404);
  if (!access.canWrite) return forbidden();

  const character = await env.DB.prepare('SELECT id, name, campaign_id FROM characters WHERE id = ? AND deleted_at IS NULL')
    .bind(params.id).first();
  if (!character?.campaign_id) {
    return json({ error: 'This character is not in a campaign, so there is no party stash to give it to' }, 409);
  }

  const row = await env.DB.prepare(
    `SELECT ci.*, g.name AS item_name, g.payload AS item_payload FROM character_items ci
       LEFT JOIN gear g ON g.slug = ci.gear_slug
      WHERE ci.id = ? AND ci.character_id = ? AND ci.removed_at IS NULL`
  ).bind(params.itemId, params.id).first();
  if (!row) return json({ error: 'Inventory row not found' }, 404);

  let held = [];
  try { held = JSON.parse(row.enchantments || '[]'); } catch { held = []; }
  if (Array.isArray(held) && held.length) {
    return json({ error: 'An enchanted item cannot go to the stash: the stash has nowhere to keep its enchantments' }, 409);
  }

  if (row.ammo_current != null) {
    // The leading integer of the payload, as payloadCapacity in the sheet's
    // sheet.js reads it.
    const size = String(row.item_payload || '').match(/\d+/);
    const cap = size ? parseInt(size[0], 10) : null;
    if (cap == null) {
      return json({ error: 'This item has a round count, and the stash has nowhere to keep it. Keep it on the sheet' }, 409);
    }
    if (row.ammo_current < cap) {
      return json({
        error: `A part-used weapon (${row.ammo_current} of ${cap} rounds) cannot go to the stash: the stash has nowhere to keep the count. Reload it first, or keep it`,
      }, 409);
    }
  }

  const b = (await readJson(request)) || {};
  const want = b.qty == null ? row.qty : Math.trunc(Number(b.qty));
  if (!Number.isFinite(want) || want < 1 || want > row.qty) {
    return json({ error: `qty must be between 1 and ${row.qty}` }, 400);
  }
  const whole = want === row.qty;
  const name = row.item_name || row.custom_name || 'an item';

  const note = `gave ${want > 1 ? `${want} × ` : ''}${name} to the party stash`;

  // Bound as (row.id, params.id, row.ammo_current, want) by all three statements.
  // The round count is in it so a shot that lands after the read stops the move.
  const guard = `id = ? AND character_id = ? AND removed_at IS NULL AND ammo_current IS ? AND qty ${whole ? '=' : '>'} ?`;
  const results = await env.DB.batch([
    // Copied from the row as it stands at the moment of the write, not from
    // the read above. The one that changes the row comes last: after it the
    // guard no longer matches.
    env.DB.prepare(
      `INSERT INTO campaign_items (campaign_id, gear_slug, custom_name, qty, notes, journal_entry_id, added_by)
       SELECT ?, gear_slug, custom_name, ?, notes, journal_entry_id, ?
         FROM character_items WHERE ${guard}`
    ).bind(character.campaign_id, want, email, row.id, params.id, row.ammo_current, want),
    env.DB.prepare(
      `INSERT INTO play_events (character_id, actor_email, kind, payload)
       SELECT character_id, ?, 'stash', ? FROM character_items WHERE ${guard}`
    ).bind(email, JSON.stringify({ note }), row.id, params.id, row.ammo_current, want),
    whole
      ? env.DB.prepare(`UPDATE character_items SET removed_at = datetime('now') WHERE ${guard}`)
        .bind(row.id, params.id, row.ammo_current, want)
      : env.DB.prepare(`UPDATE character_items SET qty = qty - ? WHERE ${guard}`)
        .bind(want, row.id, params.id, row.ammo_current, want),
  ]);
  if (!results.every((r) => r.meta?.changes)) {
    return json({ error: 'That item changed while you were moving it; nothing was moved' }, 409);
  }

  return json({ ok: true, moved: want, left: row.qty - want, note });
}
