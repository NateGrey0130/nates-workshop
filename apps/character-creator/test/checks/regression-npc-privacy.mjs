// An NPC is its G.M.'s alone (migration 070), by every route that could name one.
//
// Part of regression.mjs step [6/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export async function npcPrivacyChecks({
  check, api, apiAs, wrangler, cleanErr, state, appDir, campaignId, cls, attrs,
  occSkills, missing, me,
}) {
// ── An NPC is its G.M.'s alone (migration 070) ──────────────────────────────
//
// Character reads are open to any signed-in user, and kind = 'npc' is the one
// exception: to anyone but the campaign's G.M. an NPC is NOT FOUND, never 403,
// on every route that can reach one. Nothing in the API writes 'npc' yet, so
// the row is flipped directly, the way the P.P.E.-burn fixture below writes
// what no route can. Every check runs as a STRANGER as well as the G.M. -
// this file's default caller is the G.M. of everything, and a privacy rule
// exercised only as the person it admits proves nothing.
{
  const made = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'Hidden Villain', class_id: cls.id,
    attributes: attrs, skills: occSkills, abilities: [],
    pools: { hp: 30, sdc: 40, ppe: 20, isp: 0 }, bio: { alignment: 'Diabolic' },
  });
  const npcId = made.body.id;
  check('a character for the NPC checks is created', made.status === 201 && !!npcId,
    JSON.stringify(made.body).slice(0, 200));
  const asPc = await api('GET', `/characters/${npcId}`);
  check('and a character is a PLAYER character unless something says otherwise',
    asPc.body.character?.kind === 'pc', asPc.body.character?.kind);

  const countBefore = (await apiAs('stranger@example.com', 'GET', '/campaigns')).body.campaigns
    ?.find((c) => c.id === campaignId)?.character_count;

  const flipped = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--command',
    `"UPDATE characters SET kind = 'npc' WHERE id = ${Number(npcId)}"`]);
  check('the row is flipped to an NPC', flipped.status === 0, cleanErr(flipped.stderr || ''));

  const gmSheet = await api('GET', `/characters/${npcId}`);
  check('its G.M. still reads the sheet, marked as an NPC',
    gmSheet.status === 200 && gmSheet.body.character?.kind === 'npc', gmSheet.status);

  const stranger = (method, path, body) => apiAs('stranger@example.com', method, path, body);
  const sheetAs = await stranger('GET', `/characters/${npcId}`);
  check('a stranger reading the NPC\'s sheet gets 404, exactly as for a missing id',
    sheetAs.status === 404 && sheetAs.body.error === missing.body.error, sheetAs);
  const grantsAs = await stranger('POST', `/characters/${npcId}/grants`, { kind: 'skill', name: 'Swimming', reason: 'probe' });
  check('and every route under it answers the same - its grants',
    grantsAs.status === 404, grantsAs.status);
  const picksAs = await stranger('POST', `/characters/${npcId}/picks`, { picks: [{ name: 'Swimming' }] });
  check('its pending picks', picksAs.status === 404, picksAs.status);
  const eventsAs = await stranger('GET', `/characters/${npcId}/events`);
  check('its play log', eventsAs.status === 404, eventsAs.status);
  const patchAs = await stranger('PATCH', `/characters/${npcId}`, { notes: 'probe' });
  check('and a write is 404 too, not the 403 that would confirm the id is real',
    patchAs.status === 404, patchAs.status);

  const listedAs = await stranger('GET', `/characters?campaign_id=${campaignId}`);
  check('the character list leaves it out for anyone but the G.M.',
    listedAs.status === 200 && !(listedAs.body.characters || []).some((c) => c.id === npcId),
    (listedAs.body.characters || []).map((c) => c.id));
  check('and the total it pages over leaves it out too',
    listedAs.body.total === (listedAs.body.characters || []).length, listedAs.body.total);
  const listedGm = await api('GET', `/characters?campaign_id=${campaignId}`);
  const npcRow = (listedGm.body.characters || []).find((c) => c.id === npcId);
  check('while the G.M.\'s own list carries it, marked',
    npcRow?.kind === 'npc', JSON.stringify(npcRow));

  const countAfter = (await apiAs('stranger@example.com', 'GET', '/campaigns')).body.campaigns
    ?.find((c) => c.id === campaignId)?.character_count;
  check('and the campaign list\'s character count does not count NPCs',
    typeof countBefore === 'number' && countAfter === countBefore - 1,
    JSON.stringify({ countBefore, countAfter }));

  // The party stash is read by every member, and a claimed row names its
  // claimant. The G.M. can claim for an NPC, so the reader here is a PLAYER
  // with a character in the campaign: a stranger is refused the stash outright.
  const PLAYER = 'stash-reader@example.com';
  const joined = await apiAs(PLAYER, 'POST', '/characters', {
    campaign_id: campaignId, name: 'Stash Reader', class_id: cls.id,
    attributes: attrs, skills: occSkills, abilities: [],
    bio: { alignment: 'Principled' },
  });
  const readerId = joined.body.id;
  const claimFor = async (name, qty, take, characterId) => {
    const put = await api('POST', `/campaigns/${campaignId}/items`, { custom_name: name, qty });
    return api('POST', `/campaigns/${campaignId}/items/${put.body.item?.id}`,
      { claim_for_character_id: characterId, qty: take });
  };
  const claims = [
    await claimFor('Villain whole claim', 1, 1, npcId),
    await claimFor('Villain part claim', 5, 2, npcId),
    await claimFor('Player claim', 1, 1, readerId),
  ];
  check('the G.M. claims stash items for the NPC, whole and in part, and one for a player',
    joined.status === 201 && claims.every((c) => c.status === 200),
    JSON.stringify({ joined: joined.body, claims: claims.map((c) => c.body) }));

  const historyAs = async (who) => {
    const r = await apiAs(who, 'GET', `/campaigns/${campaignId}/items?include_removed=1&limit=500`);
    const taken = (r.body.items || []).filter((i) => i.removed_at);
    return { status: r.status, npc: taken.filter((i) => /^Villain (whole|part) claim$/.test(i.custom_name)),
      pc: taken.filter((i) => i.custom_name === 'Player claim') };
  };
  const hidesNpc = (h) => h.status === 200 && h.npc.length === 2
    && h.npc.every((i) => i.claimed_by_name === null && i.claimed_by_character_id === null
      && i.claimed_hidden === true && !('claimed_by_kind' in i))
    && !JSON.stringify(h.npc).includes('Hidden Villain');
  const claimant = (h) => JSON.stringify([...h.npc, ...h.pc].map((i) => [i.custom_name,
    i.claimed_by_character_id, i.claimed_by_name, i.claimed_hidden]));
  const asPlayer = await historyAs(PLAYER);
  check('a player reading the stash history is told neither the name nor the id of the NPC that claimed',
    hidesNpc(asPlayer), claimant(asPlayer));
  const asGm = await historyAs(me.body.email);
  check('while the G.M. still reads both',
    asGm.npc.length === 2 && asGm.npc.every((i) => i.claimed_by_name === 'Hidden Villain'
      && i.claimed_by_character_id === npcId && !i.claimed_hidden), claimant(asGm));
  check('and a player character that claimed is named to both',
    [asPlayer, asGm].every((h) => h.pc.length === 1 && h.pc[0].claimed_by_name === 'Stash Reader'
      && h.pc[0].claimed_by_character_id === readerId && !('claimed_hidden' in h.pc[0])),
    claimant(asPlayer));

  // A note filed under an NPC is the G.M.'s alone (Nate, 2026-12-28): its body,
  // its id and the NPC's id reach no player, by any read of the journal, and no
  // total counts it. The controls are a player character's note and one filed
  // under nobody, which everyone still reads. All three name one dossier and
  // carry one rare word, so every read below has the same three to choose from.
  const noteFor = (title, characterId) => api('POST', '/journal', {
    ...(characterId ? { character_id: characterId } : { campaign_id: campaignId }),
    title, body: `@Quillon spoke of the zyzzogeton. ${title}.`,
  });
  const filed = [await noteFor('Villain note', npcId), await noteFor('Reader note', readerId),
    await noteFor('Table note', null)];
  const quillonId = filed[0].body.mentioned?.[0];
  check('the G.M. files one note under the NPC, one under a player character and one under nobody',
    filed.every((r) => r.status === 201) && !!quillonId, JSON.stringify(filed.map((r) => r.body)).slice(0, 400));
  const NOTE_READS = [
    ['the journal list', `/journal?campaign_id=${campaignId}&limit=500`, 'entries', 'Reader note|Table note|Villain note'],
    ['the journal list asked for the NPC by id', `/journal?campaign_id=${campaignId}&character_id=${npcId}`, 'entries', 'Villain note'],
    ['that list with the campaign\'s own notes', `/journal?campaign_id=${campaignId}&character_id=${npcId}&include_campaign=1&limit=500`, 'entries', 'Table note|Villain note'],
    ['search', `/campaigns/${campaignId}/search?q=zyzzogeton`, 'entries', 'Reader note|Table note|Villain note'],
    ['the dossier page', `/campaigns/${campaignId}/npcs/${quillonId}`, 'mentions', 'Reader note|Table note|Villain note'],
  ];
  const noteChecks = async (when) => {
    for (const [name, path, key, all] of NOTE_READS) {
      const [player, gm] = [await apiAs(PLAYER, 'GET', path), await api('GET', path)];
      const titles = (r) => (r.body[key] || []).map((e) => e.title)
        .filter((t) => / note$/.test(t || '')).sort().join('|');
      check(`${name} hides the NPC's note from a player${when}`,
        player.status === 200 && titles(player) === all.split('|').filter((t) => t !== 'Villain note').join('|')
          && !JSON.stringify(player.body).includes('Villain note'),
        `${player.status} ${titles(player)}`);
      check(`and ${name} gives the G.M. every one${when}`, gm.status === 200 && titles(gm) === all,
        `${gm.status} ${titles(gm)}`);
      if (key === 'entries') {
        check(`and the total beside ${name} leaves it out for the player only${when}`,
          gm.body.total - player.body.total === 1, JSON.stringify({ gm: gm.body.total, player: player.body.total }));
      }
    }
  };
  await noteChecks('');
  // Ask and the sweep hand the notes to a model, which nothing here may call,
  // so their half is read from the source: every statement that reads a note's
  // body carries the filter the reads above are proved on.
  for (const [file, reads] of [['ask.js', 2], ['npcs/sweep.js', 2]]) {
    const src = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
      'campaigns', '[id]', ...file.split('/')), 'utf8');
    const statements = (src.match(/`[^`]*\b(?:FROM|JOIN)\s+journal_entries\b[^`]*`/g) || [])
      .filter((t) => !/SELECT id FROM journal_entries/.test(t));  // the accept path: ids only
    check(`every note ${file} reads for the model is filtered the same way`,
      statements.length === reads && statements.every((t) => /\$\{hiddenNotes\(guard\.access\.isGm, '\w+'\)\}/.test(t)),
      `${statements.length} statements, ${statements.filter((t) => t.includes('hiddenNotes(')).length} filtered`);
  }

  const removed = await api('DELETE', `/characters/${npcId}`);
  check('its G.M. can delete it', removed.status === 200 || removed.status === 204, removed.status);

  // A deleted claimant is still named in the history, so a deleted NPC has to
  // stay hidden there too.
  const afterDelete = await historyAs(PLAYER);
  check('and the stash history hides it from a player after that as well',
    hidesNpc(afterDelete), claimant(afterDelete));
  await noteChecks(', the NPC deleted');
  await api('DELETE', `/characters/${readerId}`);
}
}
