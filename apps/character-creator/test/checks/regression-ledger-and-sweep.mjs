// The ledger, search, the sweep's accept and dismiss, and the journal edit.
//
// Part of regression.mjs step [4/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { join } from 'node:path';
import { writeFileSync } from 'node:fs';

export async function ledgerAndSweepChecks({
  check, apiAs, wrangler, cleanErr, state, cls, attrs,
}) {
// ── the ledger, search, the sweep's accept and dismiss, and the journal edit ─
// Two campaigns under one G.M., with a player in the first who wrote the note
// and another who did not. The G.M. has already made 100 Claude calls today, so
// a sweep accept or dismiss that met the call limit would answer 429 here.
{
  const gm = 'ledger-gm@example.com';
  const author = 'ledger-author@example.com';
  const other = 'ledger-other@example.com';
  const outsider = 'ledger-outsider@example.com';
  const made = await apiAs(gm, 'POST', '/campaigns', { name: 'Ledger Table', system: cls.system, open: true });
  const made2 = await apiAs(gm, 'POST', '/campaigns', { name: 'Ledger Table Next Door', system: cls.system });
  const cid = Number(made.body.campaign?.id);
  const nextDoor = Number(made2.body.campaign?.id);
  const at = `/campaigns/${cid}`;
  const join1 = (who, name) => apiAs(who, 'POST', '/characters', {
    campaign_id: cid, name, class_id: cls.id,
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
  });
  const pcs = [await join1(author, 'Ledger Author'), await join1(other, 'Ledger Other')];
  const note = await apiAs(author, 'POST', '/journal',
    { campaign_id: cid, title: 'The mill', body: 'A quibblewort grew by the mill.' });
  const elsewhere = await apiAs(gm, 'POST', '/journal',
    { campaign_id: nextDoor, title: 'Next door', body: 'A quibblewort grew there too.' });
  const noteId = note.body.entry?.id;
  const elsewhereId = elsewhere.body.entry?.id;
  const seed = join(state, 'ledger-seed.sql');
  writeFileSync(seed, `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 100)
INSERT INTO claude_usage (email, endpoint, status, created_at)
SELECT '${gm}', 'proxy', 200, datetime('now', '-' || i || ' minutes') FROM n;
`, 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', seed]);
  check('two campaigns, two players and a note in each, for the ledger, search, sweep and journal checks',
    [made, made2, ...pcs, note, elsewhere].every((r) => r.status === 201) && !!noteId && !!elsewhereId
      && seeded.status === 0,
    JSON.stringify([made, made2, ...pcs, note, elsewhere].map((r) => r.status)) + cleanErr(seeded.stderr || ''));

  // The ledger. Two spellings of one currency are one pile of money.
  const pay = (body, who = gm) => apiAs(who, 'POST', `${at}/currency`, body);
  const paid = [await pay({ currency: 'gold', delta: 50 }), await pay({ currency: 'gold', delta: -20 }),
    await pay({ currency: 'silver', delta: 7 }),
    await pay({ currency: 'Credits ', delta: 100 }), await pay({ currency: 'credits', delta: 11 })];
  const purse = await apiAs(author, 'GET', `${at}/currency`);
  const pile = (re) => (purse.body.balances || []).filter((b) => re.test(b.currency))
    .map((b) => `${b.currency}:${b.balance}/${b.entries}`).join(' ');
  check('the ledger adds each currency up by itself, with its count of entries',
    paid.every((r) => r.status === 201) && purse.status === 200
      && pile(/gold|silver/) === 'gold:30/2 silver:7/1', JSON.stringify(purse.body.balances));
  check('and "Credits " and "credits" land in one balance', pile(/credits/i) === 'credits:111/2',
    JSON.stringify(purse.body.balances));
  const unnamed = await pay({ delta: 5 });
  check('a ledger entry with no currency is refused',
    unnamed.status === 400 && /currency is required/.test(unnamed.body.error || ''), unnamed);
  const longName = await pay({ currency: 'c'.repeat(41), delta: 5 });
  check('and one whose currency is over 40 characters',
    longName.status === 400 && /too long/.test(longName.body.error || ''), longName);
  const peek = await apiAs(outsider, 'GET', `${at}/currency`);
  check('someone outside the campaign cannot read its ledger', peek.status === 403 && !peek.body.balances, peek);
  const slip = await pay({ currency: 'gold', delta: 1000 }, outsider);
  check('or write to it', slip.status === 403, slip);

  // Search.
  const hit = await apiAs(other, 'GET', `${at}/search?q=quibblewort`);
  check('search finds the note holding the word, and not another campaign\'s',
    hit.status === 200 && hit.body.total === 1 && hit.body.entries?.length === 1 && hit.body.entries[0].id === noteId,
    hit);
  const blank = await apiAs(other, 'GET', `${at}/search?q=`);
  check('an empty search answers an empty page without running one',
    blank.status === 200 && blank.body.entries?.length === 0 && blank.body.total === 0
      && blank.body.limit === 0 && blank.body.query === null, blank);
  const pry = await apiAs(outsider, 'GET', `${at}/search?q=quibblewort`);
  check('someone outside the campaign cannot search it', pry.status === 403 && !pry.body.entries, pry);

  // The sweep's second step: accept a proposed name, or dismiss it.
  const sweep = (mode, body, who = gm) => apiAs(who, 'POST', `${at}/npcs/sweep?${mode}=1`, body);
  const accepted = await sweep('accept',
    { name: 'Miller Oswin', description: 'Keeps the mill.', entry_ids: [noteId, elsewhereId] });
  const dossier = await apiAs(gm, 'GET', `${at}/npcs/${accepted.body.npc_id}`);
  check('accepting a proposed name creates its dossier',
    accepted.status === 201 && accepted.body.created === true && dossier.body.npc?.name === 'Miller Oswin'
      && dossier.body.npc?.description === 'Keeps the mill.', [accepted, dossier.body.npc]);
  check('linked to this campaign\'s note and not to the other campaign\'s',
    JSON.stringify((dossier.body.mentions || []).map((m) => [m.id, m.source])) === JSON.stringify([[noteId, 'ai']]),
    dossier.body.mentions);
  const again = await sweep('accept', { name: 'miller oswin' });
  const oswins = ((await apiAs(gm, 'GET', `${at}/npcs`)).body.npcs || []).filter((n) => /oswin/i.test(n.name));
  check('accepting the same name again answers the same dossier and adds no second one',
    again.status === 200 && again.body.created === false && again.body.npc_id === accepted.body.npc_id
      && oswins.length === 1, [again, oswins.map((n) => n.name)]);
  const nobody = await sweep('accept', { description: 'No name.' });
  check('accepting with no name is refused',
    nobody.status === 400 && /name is required/.test(nobody.body.error || ''), nobody);
  const dismissed = [await sweep('dismiss', { name: 'The Guard' }), await sweep('dismiss', { name: 'The Guard' })];
  const nothing = await sweep('dismiss', {});
  check('dismissing with no name is refused',
    nothing.status === 400 && /name is required/.test(nothing.body.error || ''), nothing);
  const pushy = [await sweep('accept', { name: 'Gate Crasher' }, outsider),
    await sweep('dismiss', { name: 'Gate Crasher' }, outsider)];
  check('someone outside the campaign can neither accept nor dismiss',
    pushy.every((r) => r.status === 403), pushy);
  // No route lists the dismissed names, so the table is asked.
  const countFile = join(state, 'ledger-count.sql');
  writeFileSync(countFile, `SELECT (SELECT count(*) FROM npc_proposals_dismissed WHERE campaign_id = ${cid}) AS rows_kept,
  (SELECT group_concat(name) FROM npc_proposals_dismissed WHERE campaign_id = ${cid}) AS names,
  (SELECT count(*) FROM claude_usage WHERE email = '${gm}') AS calls;`, 'utf8');
  const counted = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--file', countFile]);
  let kept = null;
  try { kept = JSON.parse(counted.stdout)[0].results[0]; } catch { /* reported below */ }
  const why = JSON.stringify(kept) + (kept ? '' : cleanErr(counted.stderr || counted.stdout));
  check('dismissing a name twice keeps it once',
    dismissed.every((r) => r.status === 200 && r.body.ok === true)
      && kept?.rows_kept === 1 && kept?.names === 'The Guard', JSON.stringify(dismissed) + why);
  check('and neither accept nor dismiss meets the Claude call limit or records a call',
    [accepted, again, ...dismissed].every((r) => r.status === 200 || r.status === 201) && kept?.calls === 100,
    JSON.stringify([accepted, again, ...dismissed].map((r) => r.status)) + why);

  // The journal edit.
  const edit = (body, who = author) => apiAs(who, 'PATCH', `/journal/${noteId}`, body);
  const read = async () => ((await apiAs(gm, 'GET', `/journal?campaign_id=${cid}`)).body.entries || [])
    .find((e) => e.id === noteId);
  const edited = await edit({ title: 'The old mill', body: 'It had burned down.' });
  const after = await read();
  check('a note\'s author changes its title and body',
    edited.status === 200 && after?.title === 'The old mill' && after?.body === 'It had burned down.',
    [edited, after]);
  const emptied = await edit({ body: '' });
  check('a note cannot be emptied by an edit',
    emptied.status === 400 && /body cannot be emptied/.test(emptied.body.error || ''), emptied);
  const idle = await edit({});
  check('an edit that names nothing is refused',
    idle.status === 400 && /Nothing to update/.test(idle.body.error || ''), idle);
  const meddled = await edit({ title: 'Mine now' }, other);
  check('and another player who is not the G.M. cannot edit it', meddled.status === 403, meddled);
  const last = await read();
  check('and none of those refusals changed the note',
    !!last && last.title === after?.title && last.body === after?.body, [after, last]);

  // Nothing here is read again. The rows go, and their children by cascade.
  const cleanup = join(state, 'ledger-cleanup.sql');
  writeFileSync(cleanup, `DELETE FROM campaigns WHERE id IN (${cid}, ${nextDoor});
DELETE FROM claude_usage WHERE email = '${gm}';`, 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  const left = await apiAs(gm, 'GET', '/campaigns');
  const pcsLeft = await apiAs(author, 'GET', '/characters?mine=1');
  check('the ledger and journal fixture is cleaned up',
    cleaned.status === 0 && !(left.body.campaigns || []).some((c) => [cid, nextDoor].includes(c.id))
      && pcsLeft.body.total === 0, cleanErr(cleaned.stderr || ''));
}
}
