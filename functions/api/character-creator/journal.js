// GET  /api/character-creator/journal?campaign_id=&character_id= — newest first.
//      character_id omitted = all entries for the campaign (NULL character_id
//      rows are campaign-level). MEMBERS ONLY, and an entry filed under an NPC
//      is the G.M.'s alone (hiddenNotes in _lib/auth.js).
// POST /api/character-creator/journal — character-level entries need owner/GM
//      of that character; campaign-level entries (no character_id) need only
//      MEMBERSHIP of the campaign, which is what "anyone at the table can write
//      up the session" requires.
//
// Reads are member-gated here, which is narrower than the rest of the app,
// where any authenticated friend may read. A character sheet being readable and
// a campaign's session notes being readable are different things: the notes are
// one table's private record of its own game.
//
// PATCH and DELETE for a single entry live in journal/[entryId].js.

import { getUserEmail, unauthorized, json, forbidden, characterAccess, campaignAccess, hiddenNotes, readJson, tooLong, TEXT_MAX } from './_lib/auth.js';
import { paging, pagedQuery, pageBody } from './_lib/paging.js';
import { parseMentions, resolveMentions } from './_lib/mentions.js';

export async function onRequestGet({ request, env }) {
  const email = getUserEmail(request);
  if (!email) return unauthorized();
  const url = new URL(request.url);
  const campaignId = url.searchParams.get('campaign_id');
  const characterId = url.searchParams.get('character_id');
  if (!campaignId) return json({ error: 'campaign_id is required' }, 400);

  const access = await campaignAccess(env, campaignId, email);
  if (!access.found) return json({ error: 'Campaign not found' }, 404);
  if (!access.isMember) {
    return json({ error: 'Only the GM or a player with a character in this campaign can read its notes' }, 403);
  }

  // A character sheet wants that character's entries plus campaign-level ones,
  // which is a filter only the server can express — it used to fetch the whole
  // campaign's log and discard the rest client-side.
  const includeCampaign = url.searchParams.get('include_campaign') === '1';
  const { limit, offset } = paging(request);

  // The three shapes differ only in their WHERE clause, so build that once and
  // let the shared pager add LIMIT/OFFSET and the count.
  let where, binds;
  if (characterId && includeCampaign) {
    where = 'campaign_id = ? AND (character_id = ? OR character_id IS NULL)';
    binds = [campaignId, characterId];
  } else if (characterId) {
    where = 'campaign_id = ? AND character_id = ?';
    binds = [campaignId, characterId];
  } else {
    where = 'campaign_id = ?';
    binds = [campaignId];
  }
  where += hiddenNotes(access.isGm, 'journal_entries');

  const page = await pagedQuery(env, {
    countSql: `SELECT count(*) AS n FROM journal_entries WHERE ${where}`,
    countBinds: binds,
    rowsSql: `SELECT * FROM journal_entries WHERE ${where} ORDER BY created_at DESC, id DESC`,
    rowsBinds: binds,
    limit, offset,
  });

  return json(pageBody('entries', page));
}

export async function onRequestPost({ request, env }) {
  const email = getUserEmail(request);
  if (!email) return unauthorized();
  const b = await readJson(request);
  if (!b) return json({ error: 'Invalid JSON body' }, 400);
  if (!b.body || typeof b.body !== 'string') return json({ error: 'body is required' }, 400);
  const over = tooLong([['The note', b.body, TEXT_MAX.note], ['The title', b.title, TEXT_MAX.title],
    ['The session date', b.session_date, TEXT_MAX.title]]);
  if (over) return over;

  let campaignId;
  if (b.character_id) {
    const access = await characterAccess(env, b.character_id, email);
    if (!access.found) return json({ error: 'Character not found' }, 404);
    if (!access.canWrite) return forbidden();
    campaignId = access.character.campaign_id; // derived, not trusted from the client
  } else {
    if (!b.campaign_id) return json({ error: 'campaign_id or character_id is required' }, 400);
    const access = await campaignAccess(env, b.campaign_id, email);
    if (!access.found) return json({ error: 'Campaign not found' }, 404);
    // canWrite is MEMBERSHIP now, not the G.M. alone. This one line is the
    // whole of "anyone in the campaign can add notes" — everything else about
    // the rule lives in campaignAccess, which is the only thing that knows it.
    if (!access.canWrite) {
      return json({ error: 'Only the GM or a player with a character in this campaign can post notes' }, 403);
    }
    campaignId = b.campaign_id;
  }

  const row = await env.DB.prepare(
    `INSERT INTO journal_entries (campaign_id, character_id, author_email, title, body, session_date)
     VALUES (?, ?, ?, ?, ?, ?) RETURNING *`
  ).bind(campaignId, b.character_id ?? null, email, b.title ?? null, b.body, b.session_date ?? null).first();

  // `@Kevik` in the body links the entry to Kevik's dossier, creating one if
  // this campaign has not met them. Deliberately not fatal: a note is the thing
  // being saved, and losing it because a dossier could not be written would be
  // the wrong trade. The sweep catches anything this missed.
  let mentioned = [];
  try {
    const names = parseMentions(b.body);
    if (names.length) {
      const byName = await resolveMentions(env, { campaignId, names, email });
      mentioned = [...byName.values()];
      await env.DB.batch(mentioned.map((npcId) => env.DB.prepare(
        `INSERT OR IGNORE INTO npc_mentions (npc_id, journal_entry_id, source)
         VALUES (?, ?, 'mention')`
      ).bind(npcId, row.id)));
    }
  } catch { /* see above */ }

  return json({ entry: row, mentioned }, 201);
}
