// Auth via the existing Zero Trust setup: Cloudflare Access sits in front of the
// whole site and injects the verified identity as a request header. No new auth here.

import { getUserEmail, isAdminEmail } from '../../_lib/access.js';

export { getUserEmail };

export function unauthorized() {
  return new Response(JSON.stringify({ error: 'Not authenticated via Cloudflare Access' }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

export function isAdmin(request, env) {
  return isAdminEmail(getUserEmail(request), env);
}

// Guard for admin-only endpoints: returns { email } when allowed, or { res }
// holding the response to return. Admin is global, not campaign-scoped.
export function requireAdmin(request, env) {
  const email = getUserEmail(request);
  if (!email) return { res: unauthorized() };
  if (!isAdminEmail(email, env)) {
    return { res: json({ error: 'Admin only' }, 403) };
  }
  return { email };
}

// Parses a JSON body without throwing. A malformed body should be a 400 from
// the handler, not an opaque 500 from an unhandled rejection.
export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

// A bound on free text, as one place. Every limit here is far above anything a
// person types - a long session note is a few thousand characters - so reaching
// one means a paste gone wrong or a caller doing something else, and either way
// it should not reach the database. `checks` is [name, value, max] rows; the
// first one over its limit is the 413, and null means all are fine. A JSON
// section is measured as the text it is stored as.
export const TEXT_MAX = { title: 300, line: 2000, note: 50000, section: 200000 };
export function tooLong(checks) {
  for (const [name, value, max] of checks) {
    const text = typeof value === 'string' ? value
      : (value && typeof value === 'object' ? JSON.stringify(value) : '');
    if (text.length > max) {
      return json({ error: `${name} is too long: ${text.length.toLocaleString('en-US')} characters, and the limit is ${max.toLocaleString('en-US')}.` }, 413);
    }
  }
  return null;
}

export function forbidden() {
  return json({ error: 'Not allowed — only the character owner or campaign GM can do that' }, 403);
}

// Write-permission model (reads stay open to any authenticated friend):
// a character is writable by its owner (player_email) or its campaign's GM;
// campaign-level actions are GM-only.
//
// THE ONE EXCEPTION TO OPEN READS: an NPC. A character row with kind = 'npc'
// (migration 070) is a G.M.'s statted NPC - the villain's M.D.C., the twist
// character's real O.C.C. - and it exists to anyone but that campaign's G.M.
// exactly as much as a character id nobody has used: NOT FOUND. Not 403,
// for the reason requireCharacter gives below - a refusal that differs from
// "missing" tells a stranger probing ids which ones are real, and here it
// would also tell a player how many NPCs the G.M. has prepared.
//
// Every character endpoint reaches this through characterAccess or
// requireCharacter, so hiding it here hides it from all of them at once. A
// read that can show an NPC WITHOUT this function is one of three kinds:
//   - It applies the rule itself. The sheet GET, a stash claim and the stash
//     list (the claimant's name) call isHiddenNpc, and the character list
//     (characters.js) states it in SQL, `characters.kind = 'pc' OR
//     campaigns.gm_email = ?`, so a hidden row is never selected or counted.
//   - Its route answers only that campaign's G.M., from whom no NPC is hidden:
//     the table's initiative roster, for one.
//   - It is ADMIN-ONLY and does not apply the rule. The character audit
//     (admin/audit.js) and a catalog merge (_lib/catalog-merge.js) read every
//     campaign's rows, NPCs and their names included, behind requireAdmin:
//     skipping NPCs would leave their sheets unaudited, or naming a catalog
//     row that is gone, and no player can reach either route.
//
// A DELETED CHARACTER (migration 091) is not there to anybody, its owner and
// the G.M. included: the DELETE route sets `deleted_at` and leaves the row,
// so a mistaken delete can be put back by SQL, and every read of `characters`
// skips the row with `deleted_at IS NULL` by hand, as `imported_classes` does.
// The query below is that skip for every endpoint that comes through here;
// the reads named above, and every other read of the table under
// functions/, carry their own (smoke: "A deleted character is read by nothing").
//
// A character in a DELETED CAMPAIGN (migration 092) is hidden with it the
// same way, though its own `deleted_at` stays NULL: the query below also
// requires the campaign to be live, so clearing the campaign's column brings
// the character back with it.
export function isHiddenNpc(kind, gmEmail, email) {
  return kind === 'npc' && email !== gmEmail;
}

// The same rule for what is WRITTEN ABOUT an NPC: a journal entry filed under one
// is the G.M.'s alone (Nate, 2026-12-28). This is the clause every read
// that lists notes, or hands them to a model, adds after its own WHERE terms.
// It is empty for the G.M.
// `table` is the name or alias the query gives journal_entries. It asks the kind
// and nothing else, so a deleted NPC's notes stay hidden (migration 091 leaves
// both the row and the note). A note that only names somebody by @Name is not
// filed under them, and is not hidden.
export function hiddenNotes(isGm, table) {
  return isGm ? '' : ` AND NOT EXISTS (SELECT 1 FROM characters
    WHERE characters.id = ${table}.character_id AND characters.kind = 'npc')`;
}

export async function characterAccess(env, characterId, email) {
  const row = await env.DB.prepare(
    `SELECT characters.id, characters.player_email, characters.campaign_id, characters.kind,
            campaigns.gm_email
     FROM characters JOIN campaigns ON campaigns.id = characters.campaign_id
     WHERE characters.id = ? AND characters.deleted_at IS NULL AND campaigns.deleted_at IS NULL`
  ).bind(characterId).first();
  if (!row || isHiddenNpc(row.kind, row.gm_email, email)) {
    return { found: false, canWrite: false, isGm: false };
  }
  return {
    found: true,
    canWrite: email === row.player_email || email === row.gm_email,
    isGm: email === row.gm_email,
    character: row,
  };
}

// Guard for a character endpoint, in the shape requireAdmin() already uses:
// { res } means stop and return it, otherwise { email, access }. Every handler
// under characters/[id] opened with the same five lines - identity, then found,
// then writable - and five lines repeated nine times is five lines that can be
// four somewhere by mistake. The ordering matters and is easy to get subtly
// wrong: 404 before 403, so a stranger probing ids cannot tell an existing
// character from a missing one by which refusal comes back.
//
// `id` is explicit rather than read from params, because journal.js authorises a
// character named in the request BODY, and a helper that could only reach
// params.id would quietly not apply there.
//
// write: false is the read guard - reads stay open to any authenticated user, so
// it stops after the existence check.
export async function requireCharacter(request, env, id, { write = true } = {}) {
  const email = getUserEmail(request);
  if (!email) return { res: unauthorized() };
  const access = await characterAccess(env, id, email);
  if (!access.found) return { res: json({ error: 'Character not found' }, 404) };
  if (write && !access.canWrite) return { res: forbidden() };
  return { email, access };
}

// Who is IN a campaign, and what that lets them do.
//
// There is no campaign_members table, deliberately. A person is a member if
// they are the G.M. or they own a character assigned to the campaign - which
// the characters row already says, because owning a character in a campaign is
// what being a player IS. An invite list would be a second, weaker statement of
// the same fact, kept in sync by hand.
//
// The cost is real and accepted: a spectator, or a player between characters,
// cannot post. When that bites, an invite list can be added HERE and nothing
// else has to learn about it - this function is the only thing that knows.
//
// `canWrite` is membership. `isGm` is the narrower right, and the two are
// returned separately because a few actions stay G.M.-only: editing the
// campaign's gm_notes, and deleting an entry somebody else wrote.
//
// A DELETED CAMPAIGN (migration 092) is not found, by anybody, its G.M.
// included, so every endpoint under campaigns/:id answers 404 for it.
export async function campaignAccess(env, campaignId, email) {
  const row = await env.DB.prepare('SELECT id, gm_email FROM campaigns WHERE id = ? AND deleted_at IS NULL')
    .bind(campaignId).first();
  if (!row) return { found: false, canWrite: false, isGm: false, isMember: false };
  const isGm = email === row.gm_email;
  let isMember = isGm;
  if (!isMember) {
    const own = await env.DB.prepare(
      // A deleted character makes nobody a member (migration 091).
      'SELECT 1 AS n FROM characters WHERE campaign_id = ? AND player_email = ? AND deleted_at IS NULL LIMIT 1'
    ).bind(campaignId, email).first();
    isMember = !!own;
  }
  return { found: true, canWrite: isMember, isGm, isMember, campaign: row };
}

// Guard for a campaign endpoint, in the shape requireCharacter() already uses:
// { res } means stop and return it, otherwise { email, access }.
//
// 404 before 403, so someone probing ids cannot tell an existing campaign from
// a missing one by which refusal comes back.
export async function requireCampaign(request, env, id, { write = true, gm = false } = {}) {
  const email = getUserEmail(request);
  if (!email) return { res: unauthorized() };
  const access = await campaignAccess(env, id, email);
  if (!access.found) return { res: json({ error: 'Campaign not found' }, 404) };
  if (gm && !access.isGm) {
    return { res: json({ error: 'Only the campaign GM can do that' }, 403) };
  }
  if (write && !access.canWrite) {
    return { res: json({ error: 'Only the GM or a player with a character in this campaign can do that' }, 403) };
  }
  return { email, access };
}

// A READ that only a member may make: the notes, the stash, the dossiers, the
// handouts, the currency, a picture. Seven GET handlers wrote this out as
// requireCampaign({ write: false }) followed by their own membership test and
// their own copy of the refusal. It is the default guard under a name that
// does not say "write" over a GET: `canWrite` IS membership (campaignAccess),
// and the refusal is the same sentence.
export function requireMember(request, env, id) {
  return requireCampaign(request, env, id);
}
