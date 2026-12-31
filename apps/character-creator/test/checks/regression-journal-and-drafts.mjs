// The journal, the size limits on free text, the wizard draft and the character list.
//
// Part of regression.mjs step [6/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { TEXT_MAX } from '../../../../functions/api/character-creator/_lib/auth.js';

export async function journalAndDraftChecks({ check, api, BASE, campaignId, charId, cls, me }) {
const entry = await api('POST', '/journal', { character_id: charId, title: 'Session 1', body: 'It happened.' });
check('a journal entry is written', entry.status === 201 || entry.status === 200, entry.body);
// Free text is bounded (auth.js TEXT_MAX): far above anything typed, and a
// 413 that says the size rather than a row the page then chokes on.
const huge = await api('POST', '/journal', { character_id: charId, body: 'x'.repeat(50001) });
check('a note past the limit is refused with 413 and its size',
  huge.status === 413 && /50,001/.test(huge.body?.error || ''), JSON.stringify(huge.body).slice(0, 160));
const atLimit = await api('POST', '/journal', { character_id: charId, body: 'x'.repeat(50000) });
check('and one at the limit is kept', atLimit.status === 201 || atLimit.status === 200, atLimit.status);
const unsent = await api('DELETE', `/journal/${atLimit.body?.entry?.id}`);
const notesLeft = await api('GET', `/journal?campaign_id=${campaignId}&limit=500`);
check('and its author can delete it, which removes that note and no other',
  unsent.status === 200 && unsent.body.ok === true && notesLeft.status === 200
    && !notesLeft.body.entries.some((e) => e.id === atLimit.body?.entry?.id)
    && notesLeft.body.entries.some((e) => e.id === entry.body.entry?.id),
  JSON.stringify({ status: unsent.status, left: notesLeft.body.entries?.map((e) => e.id) }));
const bigSection = await api('PATCH', `/characters/${charId}`, { bio: { story: 'x'.repeat(200001) } });
check('a character section past its limit is refused the same way', bigSection.status === 413, bigSection.status);
// The campaign's own PATCHes are bounded too: a dossier's description, a
// prep page's body and a stash item's notes. Each over its limit is a 413
// that writes nothing (read back), and a normal edit still lands.
{
  const dossier = (await api('POST', `/campaigns/${campaignId}/npcs`, { name: 'Cap Probe' })).body.npc;
  const npcPath = `/campaigns/${campaignId}/npcs/${dossier?.id}`;
  const npcBig = await api('PATCH', npcPath, { description: 'x'.repeat(TEXT_MAX.note + 1) });
  const npcOk = await api('PATCH', npcPath, { description: 'Runs the docks.' });
  const npcBack = (await api('GET', npcPath)).body.npc;
  check('a dossier description past its limit is refused with 413, and a normal one is kept',
    npcBig.status === 413 && npcOk.status === 200 && npcBack?.description === 'Runs the docks.',
    JSON.stringify({ big: npcBig.status, ok: npcOk.status, len: npcBack?.description?.length }));

  const page = (await api('POST', `/campaigns/${campaignId}/entries`, { title: 'Cap Probe Page' })).body.entry;
  const pagePath = `/campaigns/${campaignId}/entries/${page?.id}`;
  const pageBig = await api('PATCH', pagePath, { body: 'x'.repeat(TEXT_MAX.section + 1) });
  const pageOk = await api('PATCH', pagePath, { body: 'The docks at night.' });
  const pageBack = (await api('GET', pagePath)).body.entry;
  check('a prep page body past its limit is refused with 413, and a normal one is kept',
    pageBig.status === 413 && pageOk.status === 200 && pageBack?.body === 'The docks at night.',
    JSON.stringify({ big: pageBig.status, ok: pageOk.status, len: pageBack?.body?.length }));
  await api('DELETE', pagePath);

  const loot = (await api('POST', `/campaigns/${campaignId}/items`, { custom_name: 'Cap Probe Rope', qty: 1 })).body.item;
  const lootPath = `/campaigns/${campaignId}/items/${loot?.id}`;
  const lootBig = await api('PATCH', lootPath, { notes: 'x'.repeat(TEXT_MAX.note + 1) });
  const lootOk = await api('PATCH', lootPath, { notes: 'Fifty feet.' });
  const lootBack = ((await api('GET', `/campaigns/${campaignId}/items`)).body.items || []).find((i) => i.id === loot?.id);
  check('a stash item note past its limit is refused with 413, and a normal one is kept',
    lootBig.status === 413 && lootOk.status === 200 && lootBack?.notes === 'Fifty feet.',
    JSON.stringify({ big: lootBig.status, ok: lootOk.status, len: lootBack?.notes?.length }));
  await api('DELETE', lootPath);
  await api('DELETE', npcPath);
}
// Creating them is bounded at the same sizes as editing them: a POST over its
// limit is a 413 that writes no row (read back by name), and a normal POST
// still creates one.
{
  const npcsPath = `/campaigns/${campaignId}/npcs`;
  const npcBig = await api('POST', npcsPath, { name: 'Cap Post Big', description: 'x'.repeat(TEXT_MAX.note + 1) });
  const npcBigFaction = await api('POST', npcsPath, { name: 'Cap Post Faction', faction: 'x'.repeat(TEXT_MAX.line + 1) });
  const npcOk = await api('POST', npcsPath, { name: 'Cap Post Ok', description: 'Runs the docks.' });
  const npcNames = ((await api('GET', `${npcsPath}?q=Cap%20Post`)).body.npcs || []).map((n) => n.name);
  check('creating a dossier past a field limit is refused with 413 and writes nothing, and a normal one is created',
    npcBig.status === 413 && npcBigFaction.status === 413 && npcOk.status === 201
      && npcOk.body.npc?.description === 'Runs the docks.'
      && !npcNames.includes('Cap Post Big') && !npcNames.includes('Cap Post Faction'),
    JSON.stringify({ big: npcBig.status, faction: npcBigFaction.status, ok: npcOk.status, names: npcNames }));
  if (npcOk.body.npc?.id) await api('DELETE', `${npcsPath}/${npcOk.body.npc.id}`);

  const entriesPath = `/campaigns/${campaignId}/entries`;
  const pageBig = await api('POST', entriesPath, { title: 'Cap Post Big Page', body: 'x'.repeat(TEXT_MAX.section + 1) });
  const pageOk = await api('POST', entriesPath, { title: 'Cap Post Ok Page', body: 'The docks at night.' });
  const pageTitles = ((await api('GET', `${entriesPath}?q=Cap%20Post`)).body.entries || []).map((e) => e.title);
  check('creating a prep page past its limit is refused with 413 and writes nothing, and a normal one is created',
    pageBig.status === 413 && pageOk.status === 201 && pageOk.body.entry?.body === 'The docks at night.'
      && !pageTitles.includes('Cap Post Big Page'),
    JSON.stringify({ big: pageBig.status, ok: pageOk.status, titles: pageTitles }));
  if (pageOk.body.entry?.id) await api('DELETE', `${entriesPath}/${pageOk.body.entry.id}`);

  const stashPath = `/campaigns/${campaignId}/items`;
  const lootBig = await api('POST', stashPath, { custom_name: 'Cap Post Big Rope', qty: 1, notes: 'x'.repeat(TEXT_MAX.note + 1) });
  const lootOk = await api('POST', stashPath, { custom_name: 'Cap Post Ok Rope', qty: 1, notes: 'Fifty feet.' });
  const lootNames = ((await api('GET', `${stashPath}?include_removed=1`)).body.items || []).map((i) => i.custom_name);
  check('adding a stash item past its note limit is refused with 413 and writes nothing, and a normal one is added',
    lootBig.status === 413 && lootOk.status === 201 && lootOk.body.item?.notes === 'Fifty feet.'
      && !lootNames.includes('Cap Post Big Rope'),
    JSON.stringify({ big: lootBig.status, ok: lootOk.status }));
  if (lootOk.body.item?.id) await api('DELETE', `${stashPath}/${lootOk.body.item.id}`);

  // A character's item note is capped at a line on PATCH (items/[itemId].js),
  // so its POST is too.
  const invPath = `/characters/${charId}/items`;
  const invBig = await api('POST', invPath, { custom_name: 'Cap Post Big Lamp', qty: 1, notes: 'x'.repeat(TEXT_MAX.line + 1) });
  const invOk = await api('POST', invPath, { custom_name: 'Cap Post Ok Lamp', qty: 1, notes: 'Half full.' });
  const invNames = ((await api('GET', `/characters/${charId}`)).body.items || []).map((i) => i.custom_name);
  check('adding a character item past its note limit is refused with 413 and writes nothing, and a normal one is added',
    invBig.status === 413 && invOk.status === 201 && invOk.body.item?.notes === 'Half full.'
      && !invNames.includes('Cap Post Big Lamp'),
    JSON.stringify({ big: invBig.status, ok: invOk.status }));
  if (invOk.body.item?.id) await api('DELETE', `${invPath}/${invOk.body.item.id}`);

  // A name or title is capped at TEXT_MAX.title everywhere: the dossier and
  // page POSTs used to refuse at 120 and 200 (a 400) where their PATCHes allow
  // 300, and custom_name on both item POSTs had no cap at all.
  const longName = 'n'.repeat(TEXT_MAX.title);
  const tooLongName = 'n'.repeat(TEXT_MAX.title + 1);
  const dossier300 = await api('POST', npcsPath, { name: longName });
  const dossier301 = await api('POST', npcsPath, { name: tooLongName });
  const page300 = await api('POST', entriesPath, { title: longName, body: 'x' });
  const page301 = await api('POST', entriesPath, { title: tooLongName, body: 'x' });
  const loot301 = await api('POST', stashPath, { custom_name: tooLongName, qty: 1 });
  const loot300 = await api('POST', stashPath, { custom_name: longName, qty: 1 });
  const inv301 = await api('POST', invPath, { custom_name: tooLongName, qty: 1 });
  const inv300 = await api('POST', invPath, { custom_name: longName, qty: 1 });
  check('a dossier name and a page title take the full 300 characters on create and refuse one more with 413',
    dossier300.status === 201 && page300.status === 201 && dossier301.status === 413 && page301.status === 413,
    JSON.stringify({ d300: dossier300.status, d301: dossier301.status, p300: page300.status, p301: page301.status }));
  check('custom_name on the stash and character item POSTs takes 300 characters and refuses 301 with 413',
    loot300.status === 201 && inv300.status === 201 && loot301.status === 413 && inv301.status === 413,
    JSON.stringify({ l300: loot300.status, l301: loot301.status, i300: inv300.status, i301: inv301.status }));
  if (dossier300.body.npc?.id) await api('DELETE', `${npcsPath}/${dossier300.body.npc.id}`);
  if (page300.body.entry?.id) await api('DELETE', `${entriesPath}/${page300.body.entry.id}`);
  if (loot300.body.item?.id) await api('DELETE', `${stashPath}/${loot300.body.item.id}`);
  if (inv300.body.item?.id) await api('DELETE', `${invPath}/${inv300.body.item.id}`);
}
const journal = await api('GET', `/journal?campaign_id=${campaignId}`);
check('and read back', journal.status === 200 && journal.body.entries.length > 0, journal.body);
check('journal paging reports its shape',
  typeof journal.body.total === 'number' && typeof journal.body.limit === 'number', journal.body);

// A draft is one row per person, so every PUT is a replace. The guard is what
// stops a second tab - or a script driving the wizard - silently discarding a
// build in progress.
const draftPut = await api('PUT', '/draft', {
  system: 'rifts', class_id: cls.id, step: 2, state: { x: 1 }, expect_updated_at: null });
check('a wizard draft is created when none exists', draftPut.status === 200 || draftPut.status === 201, draftPut.body);
check('and the save reports the new version', !!draftPut.body.updated_at, draftPut.body);
const draftGet = await api('GET', '/draft');
check('and it reads back', draftGet.status === 200 && !!draftGet.body.draft, draftGet.body);

// The case that cost a real draft: a caller that does not say which version
// it is replacing must not be allowed to replace anything.
const blind = await api('PUT', '/draft', { system: 'rifts', class_id: cls.id, step: 9, state: { clobbered: true } });
check('a PUT claiming no version is REFUSED when a draft exists', blind.status === 409, blind.status);
check('and the refusal says what is there now',
  blind.status === 409 && !!blind.body.conflict && !!blind.body.current, blind.body);

const stale = await api('PUT', '/draft', {
  system: 'rifts', class_id: cls.id, step: 9, state: { clobbered: true },
  expect_updated_at: '1999-01-01 00:00:00' });
check('a PUT claiming a STALE version is refused', stale.status === 409, stale.status);

const survived = await api('GET', '/draft');
check('and neither refusal changed the stored draft',
  survived.body.draft?.step === 2 && survived.body.draft?.state?.x === 1,
  survived.body.draft);

const correct = await api('PUT', '/draft', {
  system: 'rifts', class_id: cls.id, step: 4, state: { x: 2 },
  expect_updated_at: survived.body.draft.updated_at });
check('a PUT claiming the CURRENT version succeeds', correct.status === 200, correct.body);
const moved = await api('GET', '/draft');
check('and it actually replaced the draft', moved.body.draft?.step === 4, moved.body.draft);

const draftDel = await api('DELETE', '/draft');
check('a draft can be deleted', draftDel.status === 200, draftDel.body);
check('leaving none', (await api('GET', '/draft')).body.draft === null);
const afterDelete = await api('PUT', '/draft', {
  system: 'rifts', class_id: cls.id, step: 1, state: { fresh: true }, expect_updated_at: null });
check('and a fresh build can then create one again', afterDelete.status === 200, afterDelete.body);
await api('DELETE', '/draft');

const list = await api('GET', `/characters?campaign_id=${campaignId}`);
check('the character list is paged', list.status === 200 && typeof list.body.total === 'number', list.body);
const nonsense = await api('GET', '/characters?limit=banana');
check('a nonsense limit falls back rather than 400ing',
  nonsense.status === 200 && nonsense.body.limit === 200, nonsense.body.limit);

// ?mine=1 keeps the caller's own (UI-AUDIT F39) - the home view's list. Every
// other call in this file is the same caller, so the first check alone would
// pass with the filter doing nothing; the second identity is what proves it.
const mineList = await api('GET', '/characters?mine=1');
check('?mine=1 lists only the caller\'s own characters',
  mineList.status === 200 && mineList.body.characters.length > 0
    && mineList.body.characters.every((c) => c.player_email === me.body.email),
  mineList.body.characters?.map((c) => c.player_email));
const asStranger = (path) => fetch(BASE + path, {
  headers: { 'Cf-Access-Authenticated-User-Email': 'nobody-f39@example.com' },
}).then((r) => r.json());
const strangerAll = await asStranger('/characters');
const strangerMine = await asStranger('/characters?mine=1');
check('someone with no characters sees everyone\'s unfiltered',
  strangerAll.total > 0, strangerAll.total);
check('and none of them with ?mine=1',
  Array.isArray(strangerMine.characters) && strangerMine.characters.length === 0
    && strangerMine.total === 0, strangerMine);
}
