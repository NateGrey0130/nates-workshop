// Play mode: the event log, undo, armour, and who may read a private roll.
//
// Part of regression.mjs step [5/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

export async function playModeChecks({
  check, api, apiAs, wrangler, cleanErr, state, BASE, catalogs, campaignId, charId,
}) {
// ── play mode ───────────────────────────────────────────────────────────────
const before = await api('GET', `/characters/${charId}`);
const hpBefore = before.body.character.hp_current;
const ev = await api('POST', `/characters/${charId}/events`, {
  kind: 'damage', note: 'regression hit',
  changes: { character: { hp_current: { from: hpBefore, to: hpBefore - 5 } } },
});
check('a play event applies and records in one call', ev.status === 200 || ev.status === 201, ev.body);
const afterHit = await api('GET', `/characters/${charId}`);
check('the pool actually moved', afterHit.body.character.hp_current === hpBefore - 5,
  'hp is ' + afterHit.body.character.hp_current + ', expected ' + (hpBefore - 5));

const undone = await api('POST', `/characters/${charId}/events/undo`);
check('the latest event can be undone', undone.status === 200, undone.body);
const restored = await api('GET', `/characters/${charId}`);
check('and the pool is restored', restored.body.character.hp_current === hpBefore,
  'hp is ' + restored.body.character.hp_current + ', expected ' + hpBefore);

// UI-AUDIT F40: a hit that lands on armour, through the same route, and back.
// The armour starts BLANK - undamaged, full - which is the case undo has to
// restore exactly rather than as the number the hit started from.
const armorSet = await api('PATCH', `/characters/${charId}`, {
  armor: [{ name: 'Regression Plate', ar: '', mdc_current: '', mdc_max: '50', weight: '', cost: '', prowl: '' }],
});
check('armour can be set for the hit test', armorSet.status === 200, armorSet.body);
const armorHit = await api('POST', `/characters/${charId}/events`, {
  kind: 'damage', note: 'regression armour hit',
  changes: { armor: { index: 0, mdc_current: { from: 50, to: 30, raw_from: '' } } },
});
check('a hit can land on armour through the events route', armorHit.status === 200, armorHit.body);
const afterArmor = await api('GET', `/characters/${charId}`);
check('and the armour took it', afterArmor.body.character.armor?.[0]?.mdc_current === '30',
  JSON.stringify(afterArmor.body.character.armor));
const armorUndo = await api('POST', `/characters/${charId}/events/undo`);
check('and undo reports what it put back',
  armorUndo.status === 200 && armorUndo.body.restored?.armor?.mdc_current === '', armorUndo.body);
const afterArmorUndo = await api('GET', `/characters/${charId}`);
check('which is exactly what was there - blank, not the 50 the hit started from',
  afterArmorUndo.body.character.armor?.[0]?.mdc_current === '',
  JSON.stringify(afterArmorUndo.body.character.armor));
const noArmor = await api('POST', `/characters/${charId}/events`, {
  kind: 'damage', changes: { armor: { index: 7, mdc_current: { from: 1, to: 0 } } },
});
check('a hit on armour the character does not have is refused', noArmor.status === 404, noArmor.status);

// ...and one that lands on a vessel location. A vessel arrives undamaged - no
// key for the location at all - and undo has to leave it that way, not write
// the maximum back in. The codex nests each vessel's locations; the first with
// a printed maximum is the target.
{
  const codexVessels = await api('GET', '/codex?section=vehicles');
  const targetVessel = (codexVessels.body.vehicles || [])
    .find((v) => (v.locations || []).some((l) => l.mdc != null));
  if (targetVessel) {
    const loc = targetVessel.locations.find((l) => l.mdc != null);
    const added = await api('POST', `/characters/${charId}/vehicles`, { slug: targetVessel.slug });
    check('a vessel can be added for the hit test', added.status === 201, added.body);
    const vid = added.body.vehicle?.id;
    const vHit = await api('POST', `/characters/${charId}/events`, {
      kind: 'damage', note: 'regression vessel hit',
      changes: { vehicle: { id: vid, location: loc.location, mdc: { from: loc.mdc, to: loc.mdc - 10, absent: true } } },
    });
    check('a hit can land on a vessel location', vHit.status === 200, vHit.body);
    const vAfter = (await api('GET', `/characters/${charId}`)).body.vehicles?.find((v) => v.id === vid);
    check('and the location took it', vAfter?.mdc_current?.[loc.location] === loc.mdc - 10,
      JSON.stringify(vAfter?.mdc_current));
    const vUndo = await api('POST', `/characters/${charId}/events/undo`);
    const vBack = (await api('GET', `/characters/${charId}`)).body.vehicles?.find((v) => v.id === vid);
    check('and undo leaves the location untouched again, not written back at its maximum',
      vUndo.status === 200 && !Object.prototype.hasOwnProperty.call(vBack?.mdc_current || {}, loc.location),
      JSON.stringify(vBack?.mdc_current));
    const badLoc = await api('POST', `/characters/${charId}/events`, {
      kind: 'damage', changes: { vehicle: { id: vid, location: 'No Such Part', mdc: { from: 1, to: 0 } } },
    });
    check('a hit on a location the vessel does not have is refused', badLoc.status === 400, badLoc.status);
  } else {
    check('the scratch catalog has a vessel with a numbered location to hit', false,
      'no vessel with a numeric location maximum');
  }
}

// UI-AUDIT F48: the codex reads skills and classes as well. Classes travel as a
// SUMMARY - the check that no row carries its markdown is the one that keeps
// the whole of the class text (~750KB when this was written, 2026-09-10) out of
// a page meant for reading.
{
  const cxIndex = await api('GET', '/codex?section=index');
  check('the codex counts skills and classes',
    typeof cxIndex.body.counts?.skills === 'number' && typeof cxIndex.body.counts?.classes === 'number',
    cxIndex.body.counts);
  const cxSkills = await api('GET', '/codex?section=skills');
  check('the codex serves every skill it counts',
    cxSkills.status === 200 && cxSkills.body.skills?.length === cxIndex.body.counts?.skills,
    `${cxSkills.body.skills?.length} vs ${cxIndex.body.counts?.skills}`);
  const cxClasses = await api('GET', '/codex?section=classes');
  const first = cxClasses.body.classes?.[0] || {};
  check('and every published class it counts',
    cxClasses.status === 200 && cxClasses.body.classes?.length === cxIndex.body.counts?.classes,
    `${cxClasses.body.classes?.length} vs ${cxIndex.body.counts?.classes}`);
  check('as a summary - a name and a type on every row, and no markdown',
    (cxClasses.body.classes || []).every((c) => c.name && c.category) && !('markdown' in first),
    JSON.stringify(first).slice(0, 200));
}

// docs/plans/22: the codex reads Nightbane Talents. The count is held against
// `catalogs` as well as against the index, because those are the two readers of
// one table and a codex missing a Talent the picker offers is the failure worth
// catching. BOTH costs are asserted on every row: a Talent stored with one
// number is the defect migration 063 exists to prevent, and a projection that
// dropped `acquire_ppe` would put it straight back.
{
  const cxIndex = await api('GET', '/codex?section=index');
  const cxTalents = await api('GET', '/codex?section=talents');
  const rows = cxTalents.body.talents || [];
  check('the codex counts Talents, and the scratch catalog has some',
    typeof cxIndex.body.counts?.talents === 'number' && cxIndex.body.counts.talents > 0,
    cxIndex.body.counts);
  check('the codex serves every Talent it counts',
    cxTalents.status === 200 && rows.length === cxIndex.body.counts?.talents,
    `${rows.length} vs ${cxIndex.body.counts?.talents}`);
  check('and exactly the Talents the picker is sent',
    JSON.stringify(rows.map((t) => t.name).sort())
      === JSON.stringify((catalogs.body.talents || []).map((t) => t.name).sort()),
    `${rows.length} in the codex vs ${(catalogs.body.talents || []).length} in /catalogs`);
  check('each with BOTH of its costs and its text',
    rows.every((t) => Number.isInteger(t.acquire_ppe) && Number.isInteger(t.ppe)
      && t.description && String(t.description).trim()),
    JSON.stringify(rows.find((t) => !Number.isInteger(t.acquire_ppe) || !t.description) || {}).slice(0, 200));
  const asPlayer = await apiAs('stranger@example.com', 'GET', '/codex?section=talents');
  check('and a player who is no admin can read them', asPlayer.status === 200, asPlayer.status);
}

// docs/plans/22 D1: super abilities are the one section that is LIST-THEN-DETAIL,
// because with their text they were 323 KB gzipped (production, 2026-09-17).
// The check that matters most is the absence one - a `description` key on any
// list row means the whole catalog's text is travelling on tab open again, and
// nothing else would notice: the page would simply work, slowly, on a phone.
{
  const cxIndex = await api('GET', '/codex?section=index');
  const cxSupers = await api('GET', '/codex?section=super-abilities');
  const rows = cxSupers.body['super-abilities'] || [];
  check('the codex counts super abilities, and the scratch catalog has some',
    typeof cxIndex.body.counts?.['super-abilities'] === 'number' && cxIndex.body.counts['super-abilities'] > 0,
    cxIndex.body.counts);
  check('the codex lists every super ability it counts',
    cxSupers.status === 200 && rows.length === cxIndex.body.counts?.['super-abilities'],
    `${rows.length} vs ${cxIndex.body.counts?.['super-abilities']}`);
  check('and exactly the ones the picker is sent',
    JSON.stringify(rows.map((p) => p.name).sort())
      === JSON.stringify((catalogs.body.superAbilities || []).map((p) => p.name).sort()),
    `${rows.length} in the codex vs ${(catalogs.body.superAbilities || []).length} in /catalogs`);
  check('WITHOUT their descriptions - no list row carries one',
    rows.length > 0 && rows.every((p) => !('description' in p)),
    JSON.stringify(rows.find((p) => 'description' in p) || {}).slice(0, 120));
  check('but each says whether it has text',
    rows.every((p) => p.has_text === 0 || p.has_text === 1), JSON.stringify(rows[0] || {}).slice(0, 200));

  // A name with a colon AND one with an ampersand: the first is a third of the
  // catalog's shape (`Family: Name`), the second is the one that breaks a query
  // string built without encodeURIComponent.
  for (const probe of [rows.find((p) => p.has_text && p.name.includes(':')),
                       rows.find((p) => p.has_text && p.name.includes('&'))]) {
    if (!probe) { check('the scratch catalog has a super ability named with a colon and one with an ampersand', false); continue; }
    const one = await api('GET', '/codex?section=super-ability&name=' + encodeURIComponent(probe.name));
    check(`one entry's text is served by name - ${probe.name}`,
      one.status === 200 && one.body['super-ability']?.name === probe.name
        && String(one.body['super-ability']?.description || '').trim().length > 0,
      JSON.stringify(one.body).slice(0, 160));
  }

  const noName = await api('GET', '/codex?section=super-ability');
  check('a text request with no name is a 400', noName.status === 400, noName.status);
  const unknown = await api('GET', '/codex?section=super-ability&name=' + encodeURIComponent('No Such Power'));
  check('and an unknown name is a 404, not an empty 200', unknown.status === 404, unknown.status);

  const first = rows.find((p) => p.has_text);
  const path = `${BASE}/codex?section=super-ability&name=` + encodeURIComponent(first?.name || '');
  const hit = await fetch(path);
  const tag = hit.headers.get('etag');
  check('an entry sends a validator', !!tag, 'no ETag header');
  const again = await fetch(path, { headers: { 'If-None-Match': tag || '' } });
  check('and revalidates to a 304', again.status === 304, again.status);

  const asPlayer = await apiAs('stranger@example.com', 'GET',
    '/codex?section=super-ability&name=' + encodeURIComponent(first?.name || ''));
  check('and a player who is no admin can read one', asPlayer.status === 200, asPlayer.status);
}

// What that entry SAYS. The codex is the first reader to show a whole super
// ability description, and on its first day it showed 198 of the 364 carrying
// OCR damage: a page number or the next entry's heading on the end, a picture
// read as text, the Revised core's bullets read as "@". Every row passed the
// import's own assertions, which counted rows and never read one to its end.
// fix-super-ability-ocr-text.sql repaired them; this holds the next import to
// the same shapes. The same sweep over spells, psionic powers and talents is
// the loop at the end of this block.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
      '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((b) => b.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    throw new Error(cleanErr(r.stderr || out));
  };

  let rows = [];
  let err = '';
  try { rows = q('SELECT * FROM super_abilities'); }
  catch (e) { err = e.message; }
  check('super ability descriptions are readable for the OCR sweep', rows.length > 0, err || 'no rows');

  const names = (bad) => bad.map((r) => r.name).join(', ');
  const pageEnd = rows.filter((r) => / \d{1,3}$/.test(r.description || ''));
  check('no super ability description ends in a printed page number', pageEnd.length === 0, names(pageEnd));
  const headingEnd = rows.filter((r) =>
    /(Alter Physical Structure:|Energy Expulsion:| Impervious to| Immune to| Charge Object with)$/.test(r.description || ''));
  check('or in the heading of the entry after it', headingEnd.length === 0, names(headingEnd));
  const junk = rows.filter((r) => /[@{}~|\\<>]/.test(r.description || ''));
  check('and none carries a bullet read as "@" or scan junk', junk.length === 0, names(junk));

  // The digit cipher every text-layer cache carries: 1D6x10 set as "!D6xlO",
  // 40ft as "4O0ft". Read across EVERY text column, because the import files
  // dice into `damage` as often as into the description. Case-sensitive on
  // purpose - the note on the cipher says LIKE over-reports it.
  const CIPHER = /!D\d|\dD\dx[lO!][O0-9]|\d[OQ]\d/;
  const inCipher = (r) => Object.values(r).some((v) => typeof v === 'string' && CIPHER.test(v));
  const saCipher = rows.filter(inCipher);
  check('and no super ability carries a number in the digit cipher', saCipher.length === 0, names(saCipher));

  // The same sweep, run over three more catalogs on 2026-09-18, found 46 spells,
  // 1 psionic power and 2 more super abilities: Mystic Russia's "Level Two"
  // headings read onto the last spell of each level, a psionic power ending in
  // the next section's heading, page numbers, the cipher.
  // zzzzzzzzzzzzzz-fix-spell-psionic-ocr-text.sql repaired them. Skills are not
  // read here: their notes are written by hand, not scanned. ONE ending that
  // looks like a page number is printed that way - the last cell of Crawling
  // Bones' table - and is named rather than tolerated.
  const PRINTED_NUMBER_END = new Set(['Bone: Crawling Bones']);
  const NEXT_SECTION = / Level (One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Eleven|Twelve|Thirteen|Fourteen|Fifteen)$| (Sensitive|Physical|Healing|Super) Psionics$/;
  for (const [table, label] of [['spells', 'spell'], ['psionic_powers', 'psionic power'], ['talents', 'talent']]) {
    let trows = [];
    let terr = '';
    try { trows = q(`SELECT * FROM ${table}`); }
    catch (e) { terr = e.message; }
    check(`${label} descriptions are readable for the OCR sweep`, trows.length > 0, terr || 'no rows');
    const tPage = trows.filter((r) => / \d{1,3}$/.test(r.description || '') && !PRINTED_NUMBER_END.has(r.name));
    check(`no ${label} description ends in a printed page number`, tPage.length === 0, names(tPage));
    const tNext = trows.filter((r) => NEXT_SECTION.test(r.description || ''));
    check(`or in the heading of the ${label} section after it`, tNext.length === 0, names(tNext));
    const tJunk = trows.filter((r) => /[@{}~|\\<>]/.test(r.description || ''));
    check(`and no ${label} description carries scan junk`, tJunk.length === 0, names(tJunk));
    const tCipher = trows.filter(inCipher);
    check(`and no ${label} carries a number in the digit cipher`, tCipher.length === 0, names(tCipher));
  }
}

// A psionic power's GAME TAG, on a database built from nothing. Two untag
// scripts end in an UPDATE that names no row - `SET system = NULL WHERE system
// IS NOT NULL` - so on a rebuild they also cleared 29 tags that imports sorting
// before them had set on purpose: Heroes Unlimited's and Nightbane's powers
// belong to their game, and the Phase powers are tagged rifts. Production ran
// the files in the order written and kept all 32; a rebuild kept 3, and only
// repo-vs-live noticed. zzzzzzzzzzzzzzz-retag-game-psionics.sql restores them.
// This holds the next import from those books to the same rule, and the untag
// decision to everything else.
//
// Psyscape and Africa joined the list on 2026-09-27 (BOOK-INGEST-AUDIT F105).
// Their add scripts tag `rifts` on purpose for categories only a class naming
// them reaches - the Phase precedent - and the same untags cleared them on a
// rebuild. This check could not see it, because it was written before those
// imports and the rebuild agreed with it. ~042-f105-sync-repo-to-production.sql
// restores production's tags. Keyed on the CATEGORY as well as the book: five
// Psyscape rows in `Special` are untagged in production, and stay so.
//
// Rifts China 2 joined on 2026-10-02: its 29 Chi-Gung powers are `Special`,
// reached only by the Chi-Gung Seng Ren naming them - Africa's case exactly -
// and ~070-china-2-chi-gung-systems.sql restores the tag the untags clear.
//
// The Phase World Sourcebook joined on 2026-12-22: its 16 Oni Ninja Techniques
// are `Special`, reached only by the Oni Ninja naming them, and
// ~760-sync-repo-to-production-2026-12-22.sql restores the tag the untags clear.
//
// Aliens Unlimited joined on 2026-12-19: a Heroes Unlimited book, so its two
// powers (~653-aliens-unlimited-psionics-skills.sql) carry heroes-unlimited,
// and that file sorts after both untags, so a rebuild keeps the tag.
//
// Beyond the Supernatural (1st edition) joined on 2026-12-23: a game of its
// own, so its Suggestion (Hypnosis) (~805-beyond-the-supernatural-suggestion.sql)
// carries beyond-the-supernatural, and that file sorts after both untags too.
//
// A book this list does not name is expected to hold NULL, which is also what a
// wiped tag leaves, so a NEW book's wipe passes here. checks/undone-tags.mjs in
// smoke catches that one: it reads the tag each script sets, not this list.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
      '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((b) => b.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    throw new Error(cleanErr(r.stderr || out));
  };

  let rows = [];
  let err = '';
  try { rows = q('SELECT name, system, source_book, category FROM psionic_powers'); }
  catch (e) { err = e.message; }
  check('psionic powers are readable for the game-tag check', rows.length > 0, err || 'no rows');

  const gameOf = (book, category) => (/^(Powers Unlimited |Revised Heroes Unlimited|Aliens Unlimited )/.test(book || '') ? 'heroes-unlimited'
    : /^Beyond the Supernatural \(1st edition\)/.test(book || '') ? 'beyond-the-supernatural'
    : /^Nightbane RPG/.test(book || '') ? 'nightbane'
      : /^Rifts Dimension Book 2: Phase World/.test(book || '') ? 'rifts'
        : /^Rifts World Book 12: Psyscape/.test(book || '') && ['Mind Bleeder', 'Super'].includes(category) ? 'rifts'
          : /^Rifts World Book 4: Africa/.test(book || '') && category === 'Special' ? 'rifts'
            : /^Rifts World Book 25: China 2/.test(book || '') && category === 'Special' ? 'rifts'
              : /^Rifts Dimension Book 3: Phase World Sourcebook/.test(book || '') && category === 'Special' ? 'rifts' : null);
  const wrong = rows.filter((r) => (r.system ?? null) !== gameOf(r.source_book, r.category));
  check('every psionic power from a single-game book carries that game, and every other one none',
    wrong.length === 0, wrong.map((r) => `${r.name}: ${r.system ?? 'NULL'}`).join(', '));
}

const events = await api('GET', `/characters/${charId}/events`);
check('the event log still holds the undone event',
  events.status === 200 && events.body.events.some((e) => e.undone_at), events.body.events?.length);

// THE TABLE (apps/table/): a roll the player sends To the GM is private in the
// session log too. Its owner and the G.M. read it; to anyone else it is not in
// the log at all - filtered in the SQL, so a page of events is still a page.
// Only a literal `true` on a roll marks one.
const privRoll = await api('POST', `/characters/${charId}/events`, { kind: 'roll', note: 'Perception: d20 12 = 12 (table-private)', private: true });
const notPriv = await api('POST', `/characters/${charId}/events`, { kind: 'roll', note: 'Climb: d20 9 = 9 (table-loose)', private: 'yes' });
check('a roll can be logged as private', privRoll.status === 200 && notPriv.status === 200, [privRoll.body, notPriv.body]);
const ownerLog = (await api('GET', `/characters/${charId}/events`)).body.events || [];
const strangerLog = (await apiAs('nobody-table@example.com', 'GET', `/characters/${charId}/events`)).body.events;
const noteOf = (e) => e.payload?.note || '';
check('the owner reads their private roll, marked private',
  ownerLog.some((e) => noteOf(e).includes('(table-private)') && e.payload.private === true));
check('someone else reads the log without it',
  Array.isArray(strangerLog) && strangerLog.length > 0 && !strangerLog.some((e) => noteOf(e).includes('(table-private)')),
  strangerLog?.map(noteOf));
check('and a private flag that is not true marks nothing',
  ownerLog.some((e) => noteOf(e).includes('(table-loose)') && e.payload.private === undefined)
    && strangerLog?.some((e) => noteOf(e).includes('(table-loose)')));

// A LIMIT IS A CAP. `?limit=-1` reached SQLite as LIMIT -1, which is no limit
// at all, so the play log and the campaign ledger returned every row they had.
// Anything that is not a whole number above zero now reads as the default of
// 100. Each list is seeded past its own maximum first: with fewer rows than the
// cap, a list with no cap at all would pass.
{
  const seed = async (n, post) => {
    const bad = [];
    for (let i = 0; i < n; i += 20) {
      const made = await Promise.all(Array.from({ length: Math.min(20, n - i) }, (_, k) => post(i + k)));
      bad.push(...made.filter((r) => r.status !== 200 && r.status !== 201));
    }
    return bad;
  };
  for (const { what, path, key, max, post } of [
    { what: 'the play log', path: `/characters/${charId}/events`, key: 'events', max: 300,
      post: (i) => ({ kind: 'roll', note: `limit fixture ${i}` }) },
    { what: 'the campaign ledger', path: `/campaigns/${campaignId}/currency`, key: 'ledger', max: 500,
      post: () => ({ currency: 'limit-fixture', delta: 1 }) },
  ]) {
    const bad = await seed(max + 1, (i) => api('POST', path, post(i)));
    check(`${what} holds more rows than its cap of ${max}`, bad.length === 0, bad[0]?.body);
    for (const [asked, want] of [['-1', 100], ['0', 100], ['2.5', 100], ['', 100], ['7', 7], ['9999', max]]) {
      const got = await api('GET', `${path}?limit=${asked}`);
      check(`${what} at ?limit=${asked} returns ${want} rows`,
        got.status === 200 && got.body[key]?.length === want, `HTTP ${got.status}, ${got.body[key]?.length} rows`);
    }
  }
}
}
