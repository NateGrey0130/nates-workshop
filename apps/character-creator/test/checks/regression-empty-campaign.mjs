// A campaign made on its own, whose G.M. owns no character.
//
// Part of regression.mjs step [4/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export async function emptyCampaignChecks({ check, api, apiAs, appDir, cls, attrs }) {
// ── a campaign with no character in it ──────────────────────────────────────
// The list's "Create a campaign" form makes a campaign on its own. Before it,
// every campaign was born in the wizard alongside a character, so nothing here
// had ever run with a G.M. who owns no characters row - and the G.M. is
// campaigns.gm_email, so nothing SHOULD need one. Each claim below is a place
// that could have assumed otherwise.
{
  const loneGm = 'lone-gm@example.com';
  const made = await apiAs(loneGm, 'POST', '/campaigns',
    { name: '  The Empty Table  ', system: cls.system, description: 'Prep before anyone rolls.', open: false });
  const lone = made.body.campaign || {};
  check('a campaign is created with no character behind it',
    made.status === 201 && lone.gm_email === loneGm && lone.name === 'The Empty Table',
    JSON.stringify(made.body));
  check('and the create request keeps its description and open flag',
    lone.description === 'Prep before anyone rolls.' && lone.open === 0, JSON.stringify(lone));
  const bare = await api('POST', '/campaigns', { name: 'Wizard Shape', system: 'rifts' });
  check('while the wizard\'s two-field create still makes an open campaign with no description',
    bare.status === 201 && bare.body.campaign?.open === 1 && bare.body.campaign?.description === null,
    JSON.stringify(bare.body));
  const badDesc = await apiAs(loneGm, 'POST', '/campaigns', { name: 'X', system: 'rifts', description: 7 });
  check('a description that is not text is a 400', badDesc.status === 400, badDesc.status);

  // The "Your campaigns" list is campaignList.pick() over two requests. Run the
  // page's own code against this G.M.'s real responses, not a copy of its rule.
  const [listed, mine] = await Promise.all([
    apiAs(loneGm, 'GET', '/campaigns'), apiAs(loneGm, 'GET', '/characters?mine=1')]);
  const ctx = { window: {} };
  vm.runInNewContext(readFileSync(join(appDir, 'js', 'campaign-list.js'), 'utf8'), ctx);
  const shown = ctx.window.campaignList.pick(listed.body.campaigns, mine.body.characters, loneGm);
  const row = shown.find((c) => c.id === lone.id);
  check('it is in its G.M.\'s "Your campaigns" though they own no character',
    (mine.body.characters || []).length === 0 && row?.is_gm === true,
    JSON.stringify({ mine: mine.body.characters?.length, row }));
  check('and its players count reads 0', row?.character_count === 0, JSON.stringify(row));

  const page = await apiAs(loneGm, 'GET', `/campaigns/${lone.id}`);
  check('the campaign page gives that G.M. G.M. access',
    page.status === 200 && page.body.is_gm === true && page.body.is_member === true,
    JSON.stringify({ status: page.status, is_gm: page.body.is_gm, is_member: page.body.is_member }));

  // A PLAYER at the G.M.-only endpoints - a member, so the refusal has to come
  // from the G.M. check and not from membership, which a stranger hits first
  // (seen: with generate's G.M. guard removed, a stranger was still refused).
  // The G.M. opens the door and the player joins by creating a character.
  await apiAs(loneGm, 'PATCH', `/campaigns/${lone.id}`, { open: true });
  const player = 'lone-player@example.com';
  const joined = await apiAs(player, 'POST', '/characters', {
    campaign_id: lone.id, name: 'First Player', class_id: cls.id,
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
  });
  check('a player can join it', joined.status === 201, JSON.stringify(joined.body).slice(0, 200));
  const gen = await apiAs(player, 'POST', `/campaigns/${lone.id}/npcs/generate`, { class_id: cls.id });
  const patch = await apiAs(player, 'PATCH', `/campaigns/${lone.id}`, { gm_notes: 'mine now' });
  // A member write, from somebody who owns no character here and so is not in it.
  const npcsPost = await apiAs('stranger@example.com', 'POST', `/campaigns/${lone.id}/npcs`, { name: 'Gate Crasher' });
  check('a player in it is still refused its G.M. endpoints',
    gen.status === 403 && patch.status === 403,
    JSON.stringify({ generate: gen.status, patch: patch.status }));
  check('and a stranger is not a member of it', npcsPost.status === 403, `POST npcs → ${npcsPost.status}`);

  // A DOSSIER IS DELETED BY WHOEVER MADE IT, OR THE G.M. Any member could
  // delete anybody's until 2026-10-10. Two members here, so the refusal has to
  // come from authorship and not from membership.
  {
    const dossiers = `/campaigns/${lone.id}/npcs`;
    const idOf = (r) => r.body.npc?.id ?? r.body.id;
    const byGm = idOf(await apiAs(loneGm, 'POST', dossiers, { name: 'Made By The GM' }));
    const byPlayer = idOf(await apiAs(player, 'POST', dossiers, { name: 'Made By A Player' }));
    const second = 'lone-second@example.com';
    const joined2 = await apiAs(second, 'POST', '/characters', {
      campaign_id: lone.id, name: 'Second Player', class_id: cls.id,
      attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
    });
    check('a second player joins, and both dossiers exist',
      joined2.status === 201 && !!byGm && !!byPlayer, JSON.stringify({ joined2: joined2.status, byGm, byPlayer }));

    const flags = async (who, id) => (await apiAs(who, 'GET', `${dossiers}/${id}`)).body.can_delete;
    check('the dossier says who may delete it: its maker and the G.M., not another member',
      await flags(player, byPlayer) === true && await flags(loneGm, byPlayer) === true
      && await flags(second, byPlayer) === false && await flags(player, byGm) === false,
      JSON.stringify({ maker: await flags(player, byPlayer), gm: await flags(loneGm, byPlayer),
        other: await flags(second, byPlayer), playerOnGms: await flags(player, byGm) }));

    const other = await apiAs(second, 'DELETE', `${dossiers}/${byPlayer}`);
    const onGms = await apiAs(player, 'DELETE', `${dossiers}/${byGm}`);
    const still = await apiAs(loneGm, 'GET', dossiers);
    check('another member is refused, and so is a player at the one the G.M. made',
      other.status === 403 && onGms.status === 403, JSON.stringify({ other: other.status, onGms: onGms.status }));
    check('and a refused delete removed nothing',
      [byGm, byPlayer].every((id) => (still.body.npcs || []).some((n) => n.id === id)),
      JSON.stringify((still.body.npcs || []).map((n) => n.id)));
    const edit = await apiAs(second, 'PATCH', `${dossiers}/${byPlayer}`, { faction: 'Edited by another member' });
    check('editing a dossier somebody else made is still open to any member', edit.status === 200, edit.status);

    const own = await apiAs(player, 'DELETE', `${dossiers}/${byPlayer}`);
    check('its maker can delete it', own.status === 200, own.status);
    const third = idOf(await apiAs(second, 'POST', dossiers, { name: 'Made By The Second' }));
    const gmTakes = await apiAs(loneGm, 'DELETE', `${dossiers}/${third}`);
    const gmOwn = await apiAs(loneGm, 'DELETE', `${dossiers}/${byGm}`);
    check('and the G.M. can delete any of them', gmTakes.status === 200 && gmOwn.status === 200,
      JSON.stringify({ gmTakes: gmTakes.status, gmOwn: gmOwn.status }));
    // The second player leaves, so the campaign below still has exactly the
    // one character its delete is refused over.
    const gone = await apiAs(second, 'DELETE', `/characters/${joined2.body.character?.id ?? joined2.body.id}`);
    check('and the second player can leave again', gone.status === 200, gone.status);
  }

  // DELETING IT. Only the G.M. who created it, and not while another player's
  // character is in it: a deleted campaign hides every character in it, so a
  // delete that ignored them would take the player's sheet too. The G.M.'s own
  // things - a setting page, a statted NPC - are theirs, and are hidden with it
  // (migration 092; the block after the next one asks what is kept).
  const byPlayer = await apiAs(player, 'DELETE', `/campaigns/${lone.id}`);
  const byStranger = await apiAs('stranger@example.com', 'DELETE', `/campaigns/${lone.id}`);
  check('only its G.M. can delete a campaign',
    byPlayer.status === 403 && byStranger.status === 403,
    JSON.stringify({ player: byPlayer.status, stranger: byStranger.status }));
  const blocked = await apiAs(loneGm, 'DELETE', `/campaigns/${lone.id}`);
  check('and not while another player still has a character in it, which it names',
    blocked.status === 409 && blocked.body.characters?.[0]?.name === 'First Player',
    JSON.stringify(blocked.body));

  const prep = await apiAs(loneGm, 'POST', `/campaigns/${lone.id}/entries`, { title: 'Prep' });
  const gmNpc = await apiAs(loneGm, 'POST', '/characters', {
    campaign_id: lone.id, name: 'Lone NPC', class_id: cls.id, kind: 'npc',
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
  });
  await apiAs(player, 'DELETE', `/characters/${joined.body.id}`);
  const deleted = await apiAs(loneGm, 'DELETE', `/campaigns/${lone.id}`);
  const [after, pageAfter, npcAfter] = await Promise.all([
    apiAs(loneGm, 'GET', `/campaigns/${lone.id}`),
    apiAs(loneGm, 'GET', `/campaigns/${lone.id}/entries/${prep.body.entry?.id}`),
    apiAs(loneGm, 'GET', `/characters/${gmNpc.body.id}`),
  ]);
  check('once the players are out, its G.M. deletes it',
    prep.status === 201 && gmNpc.status === 201 && deleted.status === 200 && after.status === 404,
    JSON.stringify({ page: prep.status, npc: gmNpc.status, deleted: deleted.status, after: after.status }));
  check('and its setting pages and the G.M.\'s own characters are hidden with it',
    pageAfter.status === 404 && npcAfter.status === 404,
    JSON.stringify({ page: pageAfter.status, npc: npcAfter.status }));
}
}
