// Chi and the martial art forms a character studied.
//
// Part of regression.mjs step [5/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

export async function martialArtChecks({
  check, api, wrangler, cleanErr, state, campaignId, cls, attrs, occSkills,
}) {
// ── Chi and the martial art forms studied (migration 099) ──
//
// Ninjas & Superspies' third pool and the forms a character studies are four
// `characters` columns. A character is created carrying all four and read back
// through the sheet endpoint, so the INSERT, the column list and the JSON
// decode are proved together; one created without them reads `[]` and NULL.
{
  const chiBody = (extra) => ({
    campaign_id: campaignId, name: 'Chi Probe', class_id: cls.id, attributes: attrs, skills: occSkills,
    abilities: [], pools: { hp: 30, sdc: 40, ppe: 20, isp: 0, chi: 18 }, ...extra,
  });
  const forms = [{ name: 'Fixture Ch\'uan', role: 'primary', form_level: null },
                 { name: 'Jujitsu', role: 'secondary', form_level: 3 }];
  // Since row 10 the create endpoint judges each form against the class and
  // the `martial_art_forms` catalog (js/martial-forms.js), whose rows
  // are the books' own. So the forms are held by a fixture class that studies
  // two, from two fixture catalog rows, all three removed again below. A
  // fixture form takes a name no book prints: (name, system) is unique, and
  // Tai-Chi Ch'uan served here until its real row arrived (~799).
  const maMd = ['---', 'id: ma-probe', 'name: MA Probe', 'system: ninjas-and-superspies', 'source_book: fixture',
    'category: occ', 'tags: []',
    'martial_arts: { forms: 2, from: any, extra_power_picks: { 1: 1, 3: { count: 1, categories: [zenjoriki] } } }',
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const maFixture = join(state, 'ma-fixture.sql');
  writeFileSync(maFixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + "VALUES ('ma-probe', 'MA Probe', 'ninjas-and-superspies', 'published', '" + maMd.replace(/'/g, "''")
    + "', 'regression', datetime('now'));\n"
    + "INSERT INTO martial_art_forms (name, system, years, secondary_years, power_categories, power_picks, source, source_book) VALUES "
    + "('Fixture Ch''uan', 'ninjas-and-superspies', 4, 2, '[\"atemi\",\"chi_mastery\"]', '{\"1\":3,\"3\":1}', 'regression', 'fixture'), "
    + "('Jujitsu', 'ninjas-and-superspies', 3, 2, NULL, NULL, 'regression', 'fixture');\n"
    // Row 11's fixture powers: three Atemi, one of them evil-only, and Chi
    // Mastery's automatic Chi Awareness, granted with the category. Row 13
    // adds a fourth Atemi and a Zenjoriki power for the level-3 picks.
    + "INSERT INTO martial_art_powers (name, category, polarity, chi_cost, system, source, source_book, description) VALUES "
    + "('Fixture Blow', 'atemi', NULL, 2, 'ninjas-and-superspies', 'regression', 'fixture', 'A fixture.'), "
    + "('Fixture Strike', 'atemi', NULL, 1, 'ninjas-and-superspies', 'regression', 'fixture', NULL), "
    + "('Fixture Touch', 'atemi', NULL, 3, 'ninjas-and-superspies', 'regression', 'fixture', NULL), "
    + "('Fixture Calm', 'chi_mastery', 'positive', 1, 'ninjas-and-superspies', 'regression', 'fixture', NULL), "
    + "('Dim Mak Fixture', 'atemi', NULL, 4, 'ninjas-and-superspies', 'regression', 'fixture', NULL), "
    + "('Fixture Jab', 'atemi', NULL, 1, 'ninjas-and-superspies', 'regression', 'fixture', NULL), "
    + "('Fixture Stillness', 'zenjoriki', NULL, 2, 'ninjas-and-superspies', 'regression', 'fixture', NULL), "
    + "('Chi Awareness Fixture', 'chi_mastery', 'automatic', NULL, 'ninjas-and-superspies', 'regression', 'fixture', NULL);\n", 'utf8');
  const maSeeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', maFixture]);
  check('the martial-arts fixture class and forms are seeded', maSeeded.status === 0,
    cleanErr(maSeeded.stderr || maSeeded.stdout || ''));
  const made = await api('POST', '/characters', chiBody({ class_id: 'ma-probe', skills: [],
    chi_polarity: 'positive', martial_arts: forms }));
  check('a character with Chi and two forms is created', made.status === 201, JSON.stringify(made.body).slice(0, 300));
  const refusedForms = await api('POST', '/characters', chiBody({ name: 'Forms Refused', martial_arts: forms }));
  check('and the same forms on a class that studies none are refused', refusedForms.status === 422
    && (refusedForms.body.violations || []).some((v) => v.rule === 'martial_arts_not_offered'),
    JSON.stringify(refusedForms.body).slice(0, 300));
  let c = (await api('GET', `/characters/${made.body.id}`)).body?.character;
  check('and it reads back: Chi 18 of 18, positive, both forms in order',
    c?.chi_max === 18 && c?.chi_current === 18 && c?.chi_polarity === 'positive'
    && JSON.stringify(c?.martial_arts) === JSON.stringify(forms),
    JSON.stringify({ max: c?.chi_max, cur: c?.chi_current, pol: c?.chi_polarity, ma: c?.martial_arts }));
  await api('PATCH', `/characters/${made.body.id}`, { chi_current: 99 });
  c = (await api('GET', `/characters/${made.body.id}`)).body?.character;
  check('a Chi spend is written by the PATCH, clamped to chi_max', c?.chi_current === 18, JSON.stringify(c?.chi_current));
  await api('PATCH', `/characters/${made.body.id}`, { chi_current: 5 });
  c = (await api('GET', `/characters/${made.body.id}`)).body?.character;
  check('and a spend below the maximum sticks', c?.chi_current === 5, JSON.stringify(c?.chi_current));

  // Row 11: the level-1 Martial Art Power picks. Fixture Ch'uan grants three from
  // Atemi and Chi Mastery and the class one more; Chi Mastery's automatic
  // power is granted, not picked. They ride in `powers` as type martial_art.
  const M = (name, extra = {}) => ({ type: 'martial_art', name, form: "Fixture Ch'uan", cost: 2, ...extra });
  const legalPowers = [M('Chi Awareness Fixture', { granted: true }), M('Fixture Blow'), M('Fixture Strike'),
    M('Fixture Calm'), M('Fixture Touch', { pick: 'class' })];
  // In a Ninjas & Superspies campaign: a banked pick is read from the catalog
  // filtered by the campaign's game (loadPowerCatalog), as a spell's is, so a
  // Rifts campaign would hide the fixture powers at the level-3 claim below.
  const nsCamp = await api('POST', '/campaigns', { name: 'Regression Martial Arts', system: 'ninjas-and-superspies' });
  const nsCampId = nsCamp.body?.id ?? nsCamp.body?.campaign?.id;
  check('a Ninjas & Superspies campaign is created for the Martial Art Power probes', !!nsCampId,
    JSON.stringify(nsCamp.body).slice(0, 200));
  const withPowers = (extra) => chiBody({ campaign_id: nsCampId, class_id: 'ma-probe', skills: [], martial_arts: forms,
    bio: { alignment: 'Principled' }, ...extra });
  const picked = await api('POST', '/characters', withPowers({ name: 'Powers Probe', powers: legalPowers }));
  check('a character holding its four level-1 Martial Art Powers and the granted one is created',
    picked.status === 201, JSON.stringify(picked.body).slice(0, 300));
  const pc = (await api('GET', `/characters/${picked.body?.id}`)).body;
  check('and its powers read back as martial_art, under the form, with the Chi cost and the description',
    JSON.stringify((pc?.character?.powers || []).map((x) => [x.type, x.name, x.form])) === JSON.stringify(
      legalPowers.map((x) => [x.type, x.name, x.form]))
    && pc?.power_descriptions?.['fixture blow'] === 'A fixture.',
    JSON.stringify({ powers: pc?.character?.powers, desc: pc?.power_descriptions }).slice(0, 400));
  const overCount = await api('POST', '/characters', withPowers({ name: 'Too Many',
    powers: [...legalPowers.slice(0, 4), M('Fixture Touch')] }));
  check('one Martial Art Power more than the form grants at level 1 is refused', overCount.status === 422
    && (overCount.body.violations || []).some((v) => v.rule === 'martial_power_count'),
    JSON.stringify(overCount.body).slice(0, 300));
  const evilOnly = await api('POST', '/characters', withPowers({ name: 'Not Evil', powers: [M('Dim Mak Fixture')] }));
  check('Dim Mak on a character who is not evil is refused', evilOnly.status === 422
    && (evilOnly.body.violations || []).some((v) => v.rule === 'martial_power_gate'),
    JSON.stringify(evilOnly.body).slice(0, 300));
  const evil = await api('POST', '/characters', withPowers({ name: 'Evil', bio: { alignment: 'Diabolic' },
    powers: [M('Dim Mak Fixture')] }));
  check('and on a Diabolic one it is not', evil.status === 201, JSON.stringify(evil.body).slice(0, 300));

  // Row 13: the picks past level 1 bank on a level-up and are claimed on the
  // sheet. At level 3 Fixture Ch'uan grants one more from Atemi and Chi Mastery and
  // the class one from Zenjoriki only; Jujitsu grants none.
  const ppId = picked.body?.id;
  const maPending = async () => (await api('GET', `/characters/${ppId}`)).body?.pending_powers || [];
  await api('POST', `/characters/${ppId}/xp`, { total: 10000 });
  const maInDialog = await api('POST', `/characters/${ppId}/level-confirm`, { to_level: 3, pools: {}, picks: [],
    power_picks: [{ kind: 'martial_art_power', name: 'Fixture Jab', granted_at_level: 3, slot: 0 }] });
  check('level-confirm refuses a Martial Art Power sent with the level-up itself',
    maInDialog.status === 400 && /banked picks/.test(maInDialog.body?.error || ''),
    JSON.stringify(maInDialog.body).slice(0, 200));
  const maLevelled = await api('POST', `/characters/${ppId}/level-confirm`, { to_level: 3, pools: {}, picks: [] });
  const maBanked = (await maPending()).filter((g) => g.kind === 'martial_art_power');
  check('levelled to 3, it banks two Martial Art Power picks: one under Fixture Ch\'uan, one the class\'s with no form',
    maLevelled.status === 200 && JSON.stringify(maBanked.map((g) => [g.granted_at_level, g.slot, g.count, g.form,
      (g.categories || []).join('+')])) === JSON.stringify([[3, 0, 1, "Fixture Ch'uan", 'atemi+chi_mastery'],
      [3, 1, 1, null, 'zenjoriki']]),
    JSON.stringify({ status: maLevelled.status, err: maLevelled.body?.error, pending: maBanked }).slice(0, 500));
  const maSpend = (picks) => api('POST', `/characters/${ppId}/power-picks`,
    { picks: picks.map(([name, slot]) => ({ kind: 'martial_art_power', name, granted_at_level: 3, slot })) });
  const maOutside = await maSpend([['Fixture Jab', 1]]);
  check('a banked pick outside its grant\'s categories is refused (an Atemi from the Zenjoriki extra)',
    maOutside.status === 422 && /picks from Zenjoriki/.test(JSON.stringify(maOutside.body)),
    JSON.stringify(maOutside.body).slice(0, 300));
  const maEvil = await maSpend([['Dim Mak Fixture', 0]]);
  check('and an evil-only one on a Principled character is refused',
    maEvil.status === 422 && /evil character only/.test(JSON.stringify(maEvil.body)),
    JSON.stringify(maEvil.body).slice(0, 300));
  const maTook = await maSpend([['Fixture Jab', 0], ['Fixture Stillness', 1]]);
  const maAfter = (await api('GET', `/characters/${ppId}`)).body?.character;
  const maGained = (maAfter?.powers || []).filter((x) => x.gained_at_level === 3);
  check('the legal picks land in powers as type martial_art at level 3, under Fixture Ch\'uan and as the class\'s',
    maTook.status === 200 && (await maPending()).filter((g) => g.kind === 'martial_art_power').length === 0
    && JSON.stringify(maGained.map((x) => [x.type, x.name, x.form, x.pick || '', x.gained_at_level])) === JSON.stringify([
      ['martial_art', 'Fixture Jab', "Fixture Ch'uan", '', 3], ['martial_art', 'Fixture Stillness', null, 'class', 3]]),
    JSON.stringify({ status: maTook.status, body: maTook.body, gained: maGained }).slice(0, 500));

  const plain = await api('POST', '/characters', chiBody({ name: 'No Chi', pools: { hp: 30, sdc: 40, ppe: 20, isp: 0 } }));
  const p = (await api('GET', `/characters/${plain.body.id}`)).body?.character;
  check('a character without them reads no Chi and an EMPTY ARRAY of forms',
    plain.status === 201 && p?.chi_max === null && p?.chi_polarity === null
    && Array.isArray(p?.martial_arts) && p.martial_arts.length === 0,
    JSON.stringify({ status: plain.status, max: p?.chi_max, ma: p?.martial_arts }));

  const badPol = await api('POST', '/characters', chiBody({ chi_polarity: 'neutral' }));
  check('create refuses a Chi polarity that is neither positive nor negative', badPol.status === 400,
    JSON.stringify(badPol.body).slice(0, 200));
  const badRole = await api('POST', '/characters', chiBody({ martial_arts: [{ name: 'Jujitsu', role: 'tertiary' }] }));
  check('create refuses a form whose role is not primary or secondary', badRole.status === 400,
    JSON.stringify(badRole.body).slice(0, 200));

  const maCleanup = join(state, 'ma-cleanup.sql');
  writeFileSync(maCleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'ma-probe';\n"
    + "DELETE FROM martial_art_forms WHERE source = 'regression';\n"
    + "DELETE FROM martial_art_powers WHERE source = 'regression';\n", 'utf8');
  const maCleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', maCleanup]);
  check('the martial-arts fixture is unpublished and its forms removed', maCleaned.status === 0,
    cleanErr(maCleaned.stderr || ''));
}
}
