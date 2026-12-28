// GET    …/npcs/:npcId — the dossier, plus every entry that mentions them, in
//        date order. The backlinks are the point: they are what actually
//        answers "what do we know about him?".
// PATCH  …/npcs/:npcId — edit the fields. `character_id` links the dossier to
//        the G.M.'s statted NPC sheet (migration 071): G.M. only, and only to a
//        kind = 'npc' character in this campaign; null unlinks.
// DELETE …/npcs/:npcId — remove the dossier. Its mentions cascade; the notes
//        themselves are untouched, because the @ in the text is just text.
//        Whoever created it, or the G.M. - see mayDelete.

import { json, readJson, requireCampaign, requireMember, hiddenNotes, tooLong, TEXT_MAX } from '../../../_lib/auth.js';
import { STATUSES, trim, serialiseAliases, parseAliases, forViewer, SHEET_LIVE } from '../npcs.js';

export async function onRequestGet({ request, env, params }) {
  const guard = await requireMember(request, env, params.id);
  if (guard.res) return guard.res;
  const npc = await found(env, params);
  if (!npc) return json({ error: 'NPC not found' }, 404);
  npc.aliases = parseAliases(npc.aliases);

  const { results } = await env.DB.prepare(
    `SELECT j.id, j.title, j.body, j.author_email, j.session_date, j.created_at, m.source
     FROM npc_mentions m JOIN journal_entries j ON j.id = m.journal_entry_id
     WHERE m.npc_id = ?${hiddenNotes(guard.access.isGm, 'j')} ORDER BY j.created_at, j.id`
  ).bind(params.npcId).all();

  return json({ npc: forViewer(npc, guard.access.isGm), mentions: results, can_write: guard.access.isMember,
                can_delete: mayDelete(npc, guard) });
}

export async function onRequestPatch({ request, env, params }) {
  const guard = await requireCampaign(request, env, params.id);
  if (guard.res) return guard.res;
  const npc = await found(env, params);
  if (!npc) return json({ error: 'NPC not found' }, 404);

  const b = await readJson(request);
  if (!b) return json({ error: 'Invalid JSON body' }, 400);
  // Bounded before anything is read or written (auth.js TEXT_MAX).
  const over = tooLong([['The name', b.name, TEXT_MAX.title], ['The aliases', b.aliases, TEXT_MAX.line],
    ['The faction', b.faction, TEXT_MAX.line], ['The disposition', b.disposition, TEXT_MAX.line],
    ['The description', b.description, TEXT_MAX.note]]);
  if (over) return over;
  const sets = [], binds = [];

  if ('name' in b) {
    const name = trim(b.name);
    if (!name) return json({ error: 'name cannot be emptied' }, 400);
    // Renaming onto a name already taken is a merge, not an insert - and a
    // merge is a bigger decision than a PATCH should make silently, so it is
    // refused with the id of the dossier standing in the way.
    const clash = await env.DB.prepare(
      'SELECT id FROM npcs WHERE campaign_id = ? AND name COLLATE NOCASE = ? AND id != ?'
    ).bind(params.id, name, params.npcId).first();
    if (clash) {
      return json({ error: `${name} already has a dossier — merging two is not something a rename does`,
                    npc_id: clash.id }, 409);
    }
    sets.push('name = ?'); binds.push(name);
  }
  if ('aliases' in b) { sets.push('aliases = ?'); binds.push(serialiseAliases(b.aliases)); }
  for (const field of ['faction', 'disposition', 'description']) {
    if (field in b) { sets.push(`${field} = ?`); binds.push(trim(b[field])); }
  }
  if ('status' in b) {
    if (!STATUSES.includes(b.status)) {
      return json({ error: `status must be one of ${STATUSES.join(', ')}` }, 400);
    }
    sets.push('status = ?'); binds.push(b.status);
  }
  // The statted sheet behind this person. G.M. only: a player can edit a
  // dossier's prose, but which NPC sheet stands behind it is the G.M.'s
  // preparation. And only a kind = 'npc' character in THIS campaign - a
  // player's own character is not somebody's NPC, and another campaign's
  // sheet is not this table's business.
  if ('character_id' in b) {
    if (!guard.access.isGm) return json({ error: 'Only the campaign GM can link a statted NPC' }, 403);
    if (b.character_id === null) {
      sets.push('character_id = NULL');
    } else {
      const cid = Number.isInteger(Number(b.character_id)) ? Number(b.character_id) : null;
      const sheet = cid && await env.DB.prepare(
        "SELECT id FROM characters WHERE id = ? AND campaign_id = ? AND kind = 'npc' AND deleted_at IS NULL"
      ).bind(cid, params.id).first();
      if (!sheet) return json({ error: 'character_id must be an NPC sheet in this campaign' }, 400);
      sets.push('character_id = ?'); binds.push(cid);
    }
  }
  if (!sets.length) return json({ error: 'Nothing to update' }, 400);
  sets.push("updated_at = datetime('now')");

  await env.DB.prepare(`UPDATE npcs SET ${sets.join(', ')} WHERE id = ?`)
    .bind(...binds, params.npcId).run();
  // Read back through found() rather than RETURNING *, so the edited dossier
  // carries SHEET_LIVE like every other read of one (see forViewer).
  const row = await found(env, params);
  row.aliases = parseAliases(row.aliases);
  return json({ npc: forViewer(row, guard.access.isGm) });
}

export async function onRequestDelete({ request, env, params }) {
  const guard = await requireCampaign(request, env, params.id);
  if (guard.res) return guard.res;
  const npc = await found(env, params);
  if (!npc) return json({ error: 'NPC not found' }, 404);
  if (!mayDelete(npc, guard)) {
    return json({ error: 'Only the GM or whoever created this dossier can delete it' }, 403);
  }

  // The portrait goes with it. An orphaned object in R2 costs money forever and
  // is referenced by nothing, which is the one case where deleting is clearly
  // right. Best-effort: a dossier that would not delete because its image
  // could not be reached is worse than an object nobody points at.
  if (npc.portrait_key && env.MEDIA) {
    try { await env.MEDIA.delete(npc.portrait_key); } catch { /* see above */ }
  }
  await env.DB.prepare('DELETE FROM npcs WHERE id = ?').bind(params.npcId).run();
  return json({ ok: true });
}

// Any member may write a dossier and edit one: it is the table's shared
// memory of a person. Deleting is different in kind - it takes the portrait
// out of R2 and every mention with it, and there is no undo once the page's
// own grace period has passed. Until 2026-10-10 any member could do that to
// anybody's dossier. Now it is the person who made it, or the G.M., which is
// the journal's rule for an entry (Nate's decision). A dossier with no
// recorded creator is the G.M.'s alone.
function mayDelete(npc, guard) {
  return guard.access.isGm || (!!npc.created_by && npc.created_by === guard.email);
}

async function found(env, params) {
  return env.DB.prepare(`SELECT n.*, ${SHEET_LIVE} FROM npcs n WHERE n.id = ? AND n.campaign_id = ?`)
    .bind(params.npcId, params.id).first();
}
