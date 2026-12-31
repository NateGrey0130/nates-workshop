// Deleting a character or a campaign marks it deleted (migrations 091 and 092).
//
// Part of regression.mjs step [4/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

export async function softDeleteChecks({ check, apiAs, wrangler, state, BASE, cls, attrs }) {
// ── deleting a character marks it deleted (migration 091) ───────────────────
// The DELETE used to remove the row, and every table db/schema.sql gives a
// `REFERENCES characters(id) ON DELETE CASCADE` lost its rows with it, so a
// mistaken delete could not be undone. Now it sets
// `deleted_at` and every read skips the row. Two players in one campaign, one
// deletes their character, and each place a deleted character could come back
// is asked: the row, its journal, both lists, the sheet, two routes under it,
// the campaign's count, membership, and the G.M.'s campaign delete.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((x) => x.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    return [];
  };
  const gm = 'soft-gm@example.com', keeps = 'soft-keeps@example.com', leaves = 'soft-leaves@example.com';
  const made = await apiAs(gm, 'POST', '/campaigns', { name: 'Soft Delete Table', system: cls.system, open: true });
  const camp = made.body.campaign || {};
  const join = (who, name) => apiAs(who, 'POST', '/characters', {
    campaign_id: camp.id, name, class_id: cls.id,
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
  });
  const kept = await join(keeps, 'Stays At The Table');
  const gone = await join(leaves, 'Leaves The Table');
  const goneId = gone.body.id;
  const posted = await apiAs(leaves, 'POST', '/journal', { character_id: goneId, body: 'What I saw.' });
  const countOf = async () => ((await apiAs(gm, 'GET', '/campaigns')).body.campaigns || [])
    .find((c) => c.id === camp.id)?.character_count;
  const countBefore = await countOf();
  check('two players join one campaign, and one writes in the journal',
    made.status === 201 && kept.status === 201 && gone.status === 201
      && [200, 201].includes(posted.status) && countBefore === 2,
    JSON.stringify({ camp: made.status, kept: kept.status, gone: gone.status, posted: posted.status, countBefore }));

  // Something the leaving character took from the party stash, so the history
  // has a claimant to name once it is deleted (read below).
  const LANTERN = 'Soft delete lantern';
  const stashed = await apiAs(leaves, 'POST', `/campaigns/${camp.id}/items`, { custom_name: LANTERN, qty: 1 });
  const claimed = await apiAs(leaves, 'POST', `/campaigns/${camp.id}/items/${stashed.body.item?.id}`,
    { claim_for_character_id: goneId });
  check('it claims an item from the party stash first',
    stashed.status === 201 && claimed.status === 200,
    JSON.stringify({ stashed: stashed.status, claimed: claimed.body }));

  const del = await apiAs(leaves, 'DELETE', `/characters/${goneId}`);
  check('its owner deletes the character', del.status === 200, JSON.stringify(del.body));

  const row = q(`SELECT id, deleted_at FROM characters WHERE id = ${Number(goneId)}`)[0];
  check('the row is still there, with deleted_at set', !!row && !!row.deleted_at, JSON.stringify(row ?? null));
  const journal = q(`SELECT count(*) AS n FROM journal_entries WHERE character_id = ${Number(goneId)}`)[0];
  check('and its journal entry is still attached to it', journal?.n === 1, JSON.stringify(journal ?? null));

  const [roster, mine, sheetAsOwner, sheetAsGm, events, items, page] = await Promise.all([
    apiAs(gm, 'GET', `/characters?campaign_id=${camp.id}`),
    apiAs(leaves, 'GET', '/characters?mine=1'),
    apiAs(leaves, 'GET', `/characters/${goneId}`),
    apiAs(gm, 'GET', `/characters/${goneId}`),
    apiAs(leaves, 'GET', `/characters/${goneId}/events`),
    apiAs(leaves, 'POST', `/characters/${goneId}/items`, { custom_name: 'A keepsake', qty: 1 }),
    apiAs(leaves, 'GET', `/campaigns/${camp.id}`),
  ]);
  const ids = (r) => (r.body.characters || []).map((c) => c.id);
  check('it is in neither the campaign roster nor its owner\'s list',
    roster.status === 200 && !ids(roster).includes(goneId) && ids(roster).includes(kept.body.id)
      && roster.body.total === 1 && mine.status === 200 && !ids(mine).includes(goneId),
    JSON.stringify({ roster: ids(roster), total: roster.body.total, mine: ids(mine) }));
  check('its sheet answers as a missing one does, to its owner and the G.M.',
    sheetAsOwner.status === 404 && sheetAsGm.status === 404,
    JSON.stringify({ owner: sheetAsOwner.status, gm: sheetAsGm.status }));
  check('and the routes under it refuse it',
    events.status === 404 && items.status === 404,
    JSON.stringify({ events: events.status, items: items.status }));
  const countAfter = await countOf();
  check('the campaign counts one character fewer', countAfter === countBefore - 1,
    JSON.stringify({ countBefore, countAfter }));
  check('and its owner is no longer a member', page.status === 200 && page.body.is_member === false,
    JSON.stringify({ status: page.status, is_member: page.body.is_member }));
  const blocked = await apiAs(gm, 'DELETE', `/campaigns/${camp.id}`);
  check('the G.M.\'s campaign delete is blocked by the player still in it, and not by the deleted one',
    blocked.status === 409 && (blocked.body.characters || []).map((c) => c.name).join() === 'Stays At The Table',
    JSON.stringify(blocked.body));

  // The stash history says who took a thing, and a character deleted since
  // still took it: the history keeps its name (Nate, 2026-10-19).
  const history = ((await apiAs(gm, 'GET', `/campaigns/${camp.id}/items?include_removed=1`)).body.items || [])
    .filter((i) => i.custom_name === LANTERN);
  check('the stash history still names the deleted character that claimed an item',
    history.length === 1 && history[0].claimed_by_character_id === goneId
      && history[0].claimed_by_name === 'Leaves The Table',
    JSON.stringify(history.map((i) => [i.claimed_by_character_id, i.claimed_by_name])));

  // A dossier's statted sheet (migration 071), deleted. The hard delete set
  // the link to NULL; the mark leaves the id stored, so every read of the
  // dossier answers null while the sheet is deleted, and the stored id is
  // what brings the link back when the sheet is restored by SQL.
  const rolled = await apiAs(gm, 'POST', `/campaigns/${camp.id}/npcs/generate`, { class_id: cls.id, name: 'Ferryman Oake' });
  const sheetId = rolled.body.npcs?.[0]?.id;
  const dossier = await apiAs(gm, 'POST', `/campaigns/${camp.id}/npcs`, { name: 'The Ferryman' });
  const npcId = dossier.body.npc?.id;
  const linked = await apiAs(gm, 'PATCH', `/campaigns/${camp.id}/npcs/${npcId}`, { character_id: sheetId });
  const sheetDel = await apiAs(gm, 'DELETE', `/characters/${sheetId}`);
  check('the G.M. links a dossier to an NPC sheet, then deletes the sheet',
    rolled.status === 201 && !!sheetId && linked.body.npc?.character_id === sheetId && sheetDel.status === 200,
    JSON.stringify({ rolled: rolled.status, dossier: dossier.status, linked: linked.body.npc?.character_id, del: sheetDel.status }));
  const links = async () => {
    const [one, list, edited] = await Promise.all([
      apiAs(gm, 'GET', `/campaigns/${camp.id}/npcs/${npcId}`),
      apiAs(gm, 'GET', `/campaigns/${camp.id}/npcs`),
      apiAs(gm, 'PATCH', `/campaigns/${camp.id}/npcs/${npcId}`, { faction: 'River Guild' }),
    ]);
    return {
      one: one.body.npc?.character_id,
      list: (list.body.npcs || []).find((n) => n.id === npcId)?.character_id,
      edited: edited.body.npc?.character_id,
    };
  };
  const whileGone = await links();
  check('every dossier read gives the G.M. no link to the deleted sheet: the dossier, the roster, an edit',
    whileGone.one === null && whileGone.list === null && whileGone.edited === null, JSON.stringify(whileGone));
  const stored = q(`SELECT character_id FROM npcs WHERE id = ${Number(npcId)}`)[0];
  check('while the dossier row still holds the sheet\'s id', stored?.character_id === sheetId, JSON.stringify(stored ?? null));
  q(`UPDATE characters SET deleted_at = NULL WHERE id = ${Number(sheetId)}`);
  const restored = await links();
  check('so restoring the sheet by SQL brings the link back',
    restored.one === sheetId && restored.list === sheetId && restored.edited === sheetId, JSON.stringify(restored));
  await apiAs(gm, 'DELETE', `/characters/${sheetId}`);
}

// ── deleting a campaign marks it deleted (migration 092) ────────────────────
// The DELETE used to remove the row, after deleting its pictures from R2, and
// `characters.campaign_id` cascades: every character, page, stash item and
// dossier went with it, and nothing could be put back. Now it sets
// `deleted_at`, leaves every child attached and every object in the bucket,
// and every read skips the campaign - and the characters in it, whose own
// `deleted_at` stays NULL so that clearing the campaign's brings them back.
// Restore is that column, by SQL (Nate, 2026-10-12), so this asks both ways.
{
  // One line: the command goes through a shell, which a newline would end.
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command',
      `"${sql.replace(/\s+/g, ' ')}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((x) => x.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    return [];
  };
  const gm = 'soft-camp-gm@example.com';
  const made = await apiAs(gm, 'POST', '/campaigns', { name: 'Soft Deleted Campaign', system: cls.system, open: true });
  const camp = made.body.campaign || {};
  const cid = Number(camp.id);
  const pc = await apiAs(gm, 'POST', '/characters', {
    campaign_id: cid, name: 'Kept In The Campaign', class_id: cls.id,
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
  });
  const pcId = pc.body.id;
  const page = await apiAs(gm, 'POST', `/campaigns/${cid}/entries`, { title: 'The Docks' });
  const note = await apiAs(gm, 'POST', '/journal', { character_id: pcId, body: 'We reached the docks.' });
  const stash = await apiAs(gm, 'POST', `/campaigns/${cid}/items`, { custom_name: 'Shared Rope', qty: 1 });
  const npc = await apiAs(gm, 'POST', `/campaigns/${cid}/npcs`, { name: 'Harbourmaster Quill' });
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  const upRes = await fetch(BASE + `/campaigns/${cid}/entries/${page.body.entry?.id}/images`,
    { method: 'POST', headers: { 'Content-Type': 'image/png', 'Cf-Access-Authenticated-User-Email': gm }, body: png });
  const up = { status: upRes.status, body: await upRes.json().catch(() => ({})) };
  const imageId = up.body.image?.id;
  check('a campaign with a character, a note, a page, a picture, a stash item and a dossier',
    made.status === 201 && pc.status === 201 && [200, 201].includes(note.status) && page.status === 201
      && stash.status === 201 && npc.status === 201 && up.status === 201,
    JSON.stringify({ camp: made.status, pc: pc.status, note: note.status, page: page.status, stash: stash.status,
      npc: npc.status, image: up.status }));

  const del = await apiAs(gm, 'DELETE', `/campaigns/${cid}`);
  check('its G.M. deletes it', del.status === 200, JSON.stringify(del.body));

  const row = q(`SELECT id, deleted_at FROM campaigns WHERE id = ${cid}`)[0];
  check('the campaign row is still there, with deleted_at set', !!row && !!row.deleted_at,
    JSON.stringify(row ?? null));
  const kids = q(`SELECT
      (SELECT count(*) FROM characters WHERE campaign_id = ${cid} AND deleted_at IS NULL) AS characters,
      (SELECT count(*) FROM campaign_entries WHERE campaign_id = ${cid}) AS pages,
      (SELECT count(*) FROM journal_entries WHERE campaign_id = ${cid}) AS notes,
      (SELECT count(*) FROM campaign_images WHERE campaign_id = ${cid}) AS images,
      (SELECT count(*) FROM campaign_items WHERE campaign_id = ${cid}) AS stash,
      (SELECT count(*) FROM npcs WHERE campaign_id = ${cid}) AS npcs`)[0] || {};
  check('and every child is still attached to it, its character not marked deleted',
    kids.characters === 1 && kids.pages === 1 && kids.notes === 1 && kids.stash === 1 && kids.npcs === 1
      && kids.images === 1,
    JSON.stringify(kids));

  // Everywhere the campaign or its character could come back.
  const ask = () => Promise.all([
    apiAs(gm, 'GET', '/campaigns'),
    apiAs(gm, 'GET', `/campaigns/${cid}`),
    apiAs(gm, 'GET', `/campaigns/${cid}/items`),
    apiAs(gm, 'GET', `/campaigns/${cid}/npcs`),
    apiAs(gm, 'GET', '/characters?mine=1'),
    apiAs(gm, 'GET', `/characters?campaign_id=${cid}`),
    apiAs(gm, 'GET', `/characters/${pcId}`),
    apiAs(gm, 'GET', `/campaigns/${cid}/images/${imageId}`),
  ]);
  const listed = (r, key) => (r.body?.[key] || []).map((x) => x.id);
  const [list, campPage, items, npcs, mine, roster, sheet, image] = await ask();
  check('it is in no campaign list, and its page and the routes under it answer as missing',
    list.status === 200 && !listed(list, 'campaigns').includes(cid)
      && campPage.status === 404 && items.status === 404 && npcs.status === 404
      && !!imageId && image.status === 404,
    JSON.stringify({ listed: listed(list, 'campaigns').includes(cid), page: campPage.status,
      items: items.status, npcs: npcs.status, image: image.status }));
  check('its character is in neither its owner\'s list nor a roster, and its sheet answers as missing',
    mine.status === 200 && !listed(mine, 'characters').includes(pcId)
      && !listed(roster, 'characters').includes(pcId) && sheet.status === 404,
    JSON.stringify({ mine: listed(mine, 'characters').includes(pcId), roster: roster.status,
      sheet: sheet.status }));
  const join = await apiAs(gm, 'POST', '/characters', {
    campaign_id: cid, name: 'Too Late', class_id: cls.id,
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
  });
  check('and no character can be made in it', join.status === 404, JSON.stringify(join.body));

  // Restore: the column, by SQL, and nothing else.
  q(`UPDATE campaigns SET deleted_at = NULL WHERE id = ${cid}`);
  const [list2, campPage2, items2, npcs2, mine2, roster2, sheet2, image2] = await ask();
  check('clearing deleted_at by SQL brings the campaign back whole',
    listed(list2, 'campaigns').includes(cid) && campPage2.status === 200
      && listed(items2, 'items').includes(stash.body.item?.id)
      && listed(npcs2, 'npcs').includes(npc.body.npc?.id),
    JSON.stringify({ listed: listed(list2, 'campaigns').includes(cid), page: campPage2.status,
      items: listed(items2, 'items'), npcs: listed(npcs2, 'npcs') }));
  check('and its character with it',
    listed(mine2, 'characters').includes(pcId) && listed(roster2, 'characters').includes(pcId)
      && sheet2.status === 200,
    JSON.stringify({ mine: listed(mine2, 'characters').includes(pcId),
      roster: listed(roster2, 'characters').includes(pcId), sheet: sheet2.status }));
  // The delete no longer empties the bucket (Nate, 2026-10-12: a deleted
  // campaign keeps its pictures), so the picture is still there to serve.
  check('and its picture is still in the bucket',
    image2.status === 200,
    JSON.stringify({ upload: up.status, image: image2.status }));
}
}
