// A second body: the Facade and the Morphus, and the Morphus generator taken
// through create and back.
//
// Part of regression.mjs step [5/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

export async function secondBodyChecks({
  check, api, wrangler, cleanErr, state, BASE, campaignId, charId, cls, attrs, occSkills,
}) {
// ── A second body: the Facade and the Morphus (BOOK-INGEST-AUDIT F74) ──
//
// Nightbane survey D5. A fixture class states a `second_form`; a character is
// created holding two REAL Morphus table results (the catalog's data script is
// in the bootstrap) with every die pre-rolled, so the numbers the sheet
// endpoint folds are known exactly. Each form's current S.D.C. is then written
// on its own, and the sheet endpoint is read back to prove neither touched the
// other. smoke.mjs pins the fold; this proves the routes, the column and the
// catalog join agree with it.
{
  const fixture = join(state, 'f74-fixture.sql');
  const md = '---\nid: f74-probe\nname: F74 Probe\nsystem: nightbane\nsource_book: Nightbane RPG p.87\n'
    + 'category: rcc\nhit_points_base: "P.E. + 1D6 per level"\nsdc_base: 30\nsecond_form:\n'
    + '  name: "Morphus"\n  first_name: "Facade"\n  bonuses:\n'
    + '    attributes: { PS: 10, PE: 10, Spd: 10, PP: 6 }\n    pools: { sdc: "2d6x10" }\n'
    + '    combat: { initiative: 1, strike: 2, parry: 2, dodge: 2, attacks: 1 }\n'
    + '    saves: { psionics: 3, horror_factor: 3 }\n'
    + '  hit_points_base: "P.E. x2 + 2d6 per level"\n  horror_factor: 6\n  horror_factor_max: 18\n'
    + '  traits_from: morphus\n---\n\n## Lore\n\nA regression fixture.\n';
  writeFileSync(fixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + `VALUES ('f74-probe', 'F74 Probe', 'nightbane', 'published', '${md.replace(/'/g, "''")}', 'regression', datetime('now'));\n`, 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the second-body fixture class is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  const sfCamp = await api('POST', '/campaigns', { name: 'Regression Morphus', system: 'nightbane' });
  const sfCampId = sfCamp.body.id ?? sfCamp.body.campaign?.id;
  const form = {
    active: 'first',
    form_rolls: { pools: { sdc: 70 } },
    hp_rolls: [7],
    results: [
      { key: 'Unearthly Beauty: Physical Perfection', sub_choice: null,
        rolls: { attributes: { PB: 2, PE: 3, PS: 1 }, pools: { sdc: 14 } } },
      { key: 'Stigmata: Missing Skin', sub_choice: 'patches of skin missing',
        rolls: { horror_factor: 4, pools: { sdc: 10 } } },
    ],
    sdc_current: null, hp_current: null,
  };
  const body = (second_form) => ({
    campaign_id: sfCampId, name: 'Two Bodies', class_id: 'f74-probe',
    attributes: attrs, skills: [], abilities: [], powers: [], pools: { hp: 20, sdc: 30, ppe: 20 },
    ...(second_form ? { second_form } : {}),
  });
  const rules = (r) => (r.body?.violations || []).map((v) => v.rule);

  const badKey = await api('POST', '/characters', body({ ...form, results: [{ key: 'Stigmata: Not A Stigma', rolls: {} }] }));
  check('create refuses a result that is no Morphus table entry',
    badKey.status === 422 && rules(badKey).includes('second_form_result_unknown'), JSON.stringify(badKey.body).slice(0, 300));
  const badRoll = await api('POST', '/characters', body({ ...form,
    results: [form.results[0], { ...form.results[1], rolls: { horror_factor: 6, pools: { sdc: 10 } } }] }));
  check('create refuses a roll its dice cannot make (1d4+1 rolling 6)',
    badRoll.status === 422 && rules(badRoll).includes('second_form_roll_out_of_range'), JSON.stringify(badRoll.body).slice(0, 300));
  const badCurrent = await api('POST', '/characters', body({ ...form, sdc_current: 500 }));
  check('create refuses a current S.D.C. above the form\'s maximum',
    badCurrent.status === 422 && rules(badCurrent).includes('second_form_current_above_max'), JSON.stringify(badCurrent.body).slice(0, 300));
  const oneBody = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'One Body', class_id: cls.id, attributes: attrs, skills: occSkills,
    abilities: [], pools: { hp: 30, sdc: 40, ppe: 20, isp: 0 }, second_form: form,
  });
  check('create refuses a second body on a class that states none',
    oneBody.status === 422 && rules(oneBody).includes('second_form_not_allowed'), JSON.stringify(oneBody.body).slice(0, 300));

  const sf = await api('POST', '/characters', body(form));
  check('a character with a second body is created', sf.status === 201, JSON.stringify(sf.body).slice(0, 300));
  const sfId = sf.body.id;
  const read = async () => (await api('GET', `/characters/${sfId}`)).body;

  let r = await read();
  const v = r.second_form;
  // P.E. 16 + 10 + 3 = 29: hit points 29 x 2 + 7. S.D.C. 30 + 70 + 14 + 10.
  // Physical Perfection SETS the Horror Factor to 6, Missing Skin adds its 4.
  check('the sheet endpoint folds the form: hit points on the Morphus P.E. (29 x 2 + 7 = 65)',
    v?.hp_max === 65 && v?.attributes?.PE === 29 && v?.attributes?.PS === 27, JSON.stringify(v).slice(0, 300));
  check('S.D.C. is the Facade\'s 30 plus every rolled bonus (124)', v?.sdc_max === 124 && v?.sdc_current === 124,
    JSON.stringify({ max: v?.sdc_max, cur: v?.sdc_current }));
  check('the Horror Factor is the set 6 plus the rolled 4', v?.horror_factor === 10, JSON.stringify(v?.horror_factor_parts));
  check('both results resolve against the catalog, table and all',
    v?.results?.length === 2 && v.results.every((x) => x.found) && v.results[1].table === 'Stigmata',
    JSON.stringify(v?.results));
  check('the form\'s bonuses reach the sheet', v?.form_bonuses?.combat?.strike === 2 && v?.active === 'first');

  // Each form's damage on its own.
  const facadeHit = await api('PATCH', `/characters/${sfId}`, { sdc_current: 12 });
  check('the Facade\'s S.D.C. is written', facadeHit.status === 200, JSON.stringify(facadeHit.body));
  const morphusHit = await api('PATCH', `/characters/${sfId}`, { second_form: { sdc_current: 100 } });
  check('the Morphus\'s S.D.C. is written on its own', morphusHit.status === 200, JSON.stringify(morphusHit.body));
  r = await read();
  check('and neither touched the other: Facade 12 of 30, Morphus 100 of 124',
    r.character.sdc_current === 12 && r.character.sdc_max === 30
    && r.second_form.sdc_current === 100 && r.second_form.sdc_max === 124,
    JSON.stringify({ facade: r.character.sdc_current, morphus: r.second_form.sdc_current }));
  check('and the stored results survived the field-by-field write',
    r.character.second_form?.results?.length === 2 && r.character.second_form.form_rolls?.pools?.sdc === 70,
    JSON.stringify(r.character.second_form).slice(0, 300));

  await api('PATCH', `/characters/${sfId}`, { sdc_current: 30 });
  r = await read();
  check('healing the Facade leaves the Morphus where it was', r.second_form.sdc_current === 100 && r.character.sdc_current === 30);

  const over = await api('PATCH', `/characters/${sfId}`, { second_form: { sdc_current: 999, hp_current: -4, active: 'second' } });
  r = await read();
  check('a Morphus value above its maximum is clamped, and below zero floored',
    over.status === 200 && r.second_form.sdc_current === 124 && r.second_form.hp_current === 0,
    JSON.stringify({ sdc: r.second_form.sdc_current, hp: r.second_form.hp_current }));
  check('and the form shown is saved', r.second_form.active === 'second' && r.character.second_form.active === 'second');
  const rolls = await api('PATCH', `/characters/${sfId}`, { second_form: { results: [] } });
  check('the PATCH will not rewrite the rolls or results', rolls.status === 400, JSON.stringify(rolls.body));
  const noForm = await api('PATCH', `/characters/${charId}`, { second_form: { sdc_current: 5 } });
  check('nor write a second body onto a character whose class has none', noForm.status === 400, JSON.stringify(noForm.body));

  // Level two: one more 2D6 for the Morphus's hit points.
  await api('PATCH', `/characters/${sfId}`, { second_form: { hp_current: 50 } });
  const xp = await api('POST', `/characters/${sfId}/xp`, { total: 2000 });
  const extra = xp.body?.proposal?.second_form?.hp_rolls;
  check('the level-up proposal rolls the Morphus\'s hit points',
    Array.isArray(extra) && extra.length === 1 && extra[0] >= 2 && extra[0] <= 12, JSON.stringify(xp.body?.proposal?.second_form));
  const badLevel = await api('POST', `/characters/${sfId}/level-confirm`, { to_level: 2, pools: {}, picks: [], second_form_hp_rolls: [13] });
  check('level-confirm refuses a roll 2D6 cannot make', badLevel.status === 400, JSON.stringify(badLevel.body).slice(0, 200));
  const lvl = await api('POST', `/characters/${sfId}/level-confirm`, { to_level: 2, pools: {}, picks: [],
    second_form_hp_rolls: extra });
  r = await read();
  check('level-confirm appends it, raising the maximum and the current value by the roll',
    lvl.status === 200 && r.character.second_form.hp_rolls.length === 2
    && r.second_form.hp_max === 65 + extra[0] && r.second_form.hp_current === 50 + extra[0],
    JSON.stringify({ status: lvl.status, rolls: r.character.second_form?.hp_rolls, max: r.second_form?.hp_max, cur: r.second_form?.hp_current }));

  // ── Damage, healing and rest on the ACTIVE form (Nightbane follow-up 5) ──
  //
  // Nate, 2026-09-17: they apply to whichever form is active, and a Morphus
  // pool goes below zero into hit points like the Facade's. Each press is built
  // the way the sheet builds it - derive.damageCascade over derive.activePools,
  // routed by derive.playChanges - and sent through the real events route; the
  // sheet endpoint is read back after each to see which body moved.
  await import('../../js/derive.js');  // a classic script: installs globalThis.derive
  const D = globalThis.derive;
  const press = async (kind, note, patchOf) => {
    const cur = await read();
    const changes = D.playChanges(cur.character, cur.second_form, patchOf(D.activePools(cur.character, cur.second_form)));
    return { res: await api('POST', `/characters/${sfId}/events`, { kind, note, changes }), changes };
  };
  r = await read();
  const facade0 = { sdc: r.character.sdc_current, hp: r.character.hp_current };
  const morph0 = { sdc: r.second_form.sdc_current, hp: r.second_form.hp_current, hpMax: r.second_form.hp_max };
  check('the fixture is in its Morphus, with both bodies holding their own pools',
    r.second_form.active === 'second' && morph0.sdc === 124 && morph0.hp > 0,
    JSON.stringify({ facade0, morph0 }));

  // A hit 7 past everything the Morphus has left: S.D.C. to 0, hit points to -7.
  const bigHit = morph0.sdc + morph0.hp + 7;
  const dmg = await press('damage', `took ${bigHit}`, (p) => D.damageCascade(p, bigHit));
  r = await read();
  check('Damage in the Morphus goes through the events route, as a second-form change',
    dmg.res.status === 200 && !!dmg.changes.second_form && !dmg.changes.character, JSON.stringify(dmg.res.body));
  check('it runs the Morphus\'s S.D.C. to 0 and its hit points below zero (-7)',
    r.second_form.sdc_current === 0 && r.second_form.hp_current === -7
    && r.character.second_form.sdc_current === 0 && r.character.second_form.hp_current === -7,
    JSON.stringify({ sdc: r.second_form.sdc_current, hp: r.second_form.hp_current }));
  check('and only the Morphus: the Facade\'s pools did not move',
    r.character.sdc_current === facade0.sdc && r.character.hp_current === facade0.hp,
    JSON.stringify({ facade0, now: { sdc: r.character.sdc_current, hp: r.character.hp_current } }));
  check('the stored results survived the event write',
    r.character.second_form.results?.length === 2 && r.character.second_form.hp_rolls?.length === 2);

  const log = (await api('GET', `/characters/${sfId}/events?limit=5`)).body?.events || [];
  const last = log[log.length - 1];
  check('the log says which form took it', last?.kind === 'damage' && last.payload?.note === `took ${bigHit} (Morphus)`
    && last.payload?.form === 'Morphus', JSON.stringify(last?.payload));

  // Undo puts the Morphus back, and still not the Facade.
  const und = await api('POST', `/characters/${sfId}/events/undo`);
  r = await read();
  check('undo restores the Morphus\'s pools and reports them as the second form\'s',
    und.status === 200 && r.second_form.sdc_current === morph0.sdc && r.second_form.hp_current === morph0.hp
    && und.body?.restored?.second_form?.hp_current === morph0.hp && r.character.sdc_current === facade0.sdc,
    JSON.stringify(und.body));
  await press('damage', `took ${bigHit}`, (p) => D.damageCascade(p, bigHit));

  // A guarded replay onto a Morphus pool someone else moved is a conflict, on
  // the form's side, and applies nothing.
  const stale = await api('POST', `/characters/${sfId}/events`, { kind: 'damage', note: 'queued', guard: true,
    changes: { second_form: { hp_current: { from: 12, to: 2 } } } });
  r = await read();
  check('a queued Morphus change onto a moved pool is refused as a conflict on the form',
    stale.status === 409 && stale.body?.form_fields?.hp_current?.theirs === -7 && r.second_form.hp_current === -7,
    JSON.stringify(stale.body));
  const fresh = await api('POST', `/characters/${sfId}/events`, { kind: 'pool', note: 'queued', guard: true,
    changes: { second_form: { hp_current: { from: -7, to: -5 } } } });
  r = await read();
  check('and one whose pool did not move replays', fresh.status === 200 && r.second_form.hp_current === -5,
    JSON.stringify(fresh.body));

  // Rest, capped at the Morphus's OWN maximum and climbing back through zero.
  const rest = await press('pool', 'rested 8h', (p) => ({
    hp_current: p.hp_current + D.restGain(p.hp_current, p.hp_max, 20, 8),
    sdc_current: p.sdc_current + D.restGain(p.sdc_current, p.sdc_max, 5, 8),
  }));
  r = await read();
  check('rest in the Morphus recovers its hit points from below zero to its own maximum, and 40 S.D.C.',
    rest.res.status === 200 && r.second_form.hp_current === morph0.hpMax && r.second_form.sdc_current === 40,
    JSON.stringify({ hp: r.second_form.hp_current, max: morph0.hpMax, sdc: r.second_form.sdc_current }));
  check('and the Facade rested nothing', r.character.sdc_current === facade0.sdc && r.character.hp_current === facade0.hp);

  // The G.M. dashboard's roster carries the active form and its pools.
  const roster = (await api('GET', `/characters?campaign_id=${sfCampId}`)).body?.characters || [];
  const row = roster.find((x) => x.id === sfId);
  check('the campaign roster shows the Morphus active, with its own pools',
    row?.second_form?.active === 'second' && row.second_form.name === 'Morphus'
    && row.second_form.hp_current === morph0.hpMax && row.second_form.sdc_current === 40
    && row.sdc_current === facade0.sdc, JSON.stringify(row?.second_form));
  const plainRoster = (await api('GET', `/characters?campaign_id=${campaignId}`)).body?.characters || [];
  check('a one-body character\'s roster row is unchanged: no second_form',
    plainRoster.length > 0 && plainRoster.every((x) => !('second_form' in x)), JSON.stringify(plainRoster[0]).slice(0, 200));
  const refused = await api('POST', `/characters/${charId}/events`, { kind: 'damage', note: 'x',
    changes: { second_form: { sdc_current: { from: 5, to: 1 } } } });
  check('and the events route refuses a second-form change for a class with none', refused.status === 400,
    JSON.stringify(refused.body));

  // Back to the Facade: nothing moves on the switch, and damage lands there.
  await api('PATCH', `/characters/${sfId}`, { second_form: { active: 'first' } });
  r = await read();
  check('switching to the Facade moves no damage between the forms',
    r.second_form.active === 'first' && r.second_form.sdc_current === 40 && r.character.sdc_current === facade0.sdc);
  const facadeHit2 = await press('damage', 'took 5', (p) => D.damageCascade(p, 5));
  r = await read();
  check('and Damage in the Facade lands on the Facade, leaving the Morphus as it was',
    facadeHit2.res.status === 200 && !facadeHit2.changes.second_form
    && r.character.sdc_current === facade0.sdc - 5 && r.second_form.sdc_current === 40
    && r.second_form.hp_current === morph0.hpMax, JSON.stringify({ facade: r.character.sdc_current, morphus: r.second_form }));
  const facadeLog = (await api('GET', `/characters/${sfId}/events?limit=1`)).body?.events?.[0];
  check('and its log note names no form', facadeLog?.payload?.note === 'took 5' && facadeLog.payload.form === undefined,
    JSON.stringify(facadeLog?.payload));

  const cleanup = join(state, 'f74-cleanup.sql');
  writeFileSync(cleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'f74-probe';\n", 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the second-body fixture is removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── The Morphus generator, through create and back (survey D5, PR 3 of 4) ──
//
// The wizard's generator is js/morphus.js over the rows `catalogs/traits` serves.
// Here the same module builds a Morphus from those served rows - an Animal Form
// combination whose 1D6s send bonuses to one animal, a sub-choice, and
// Stigmata's Biomechanical route with its +1 - and the result goes through the
// create endpoint and back out of the sheet endpoint. smoke.mjs pins the rules;
// this proves the endpoint serves what the engine needs, create accepts what the
// engine sends (`omit` included), and the sheet folds it to the numbers the
// wizard's preview computes from the same inputs.
{
  const fixture = join(state, 'gen-fixture.sql');
  const md = '---\nid: gen-probe\nname: Generator Probe\nsystem: nightbane\nsource_book: Nightbane RPG p.87\n'
    + 'category: rcc\nhit_points_base: "P.E. + 1D6 per level"\nsdc_base: 30\nsecond_form:\n'
    + '  name: "Morphus"\n  first_name: "Facade"\n  bonuses:\n'
    + '    attributes: { PS: 10, PE: 10, Spd: 10, PP: 6 }\n    pools: { sdc: "2d6x10" }\n'
    + '  hit_points_base: "P.E. x2 + 2d6 per level"\n  horror_factor: 6\n  horror_factor_max: 18\n'
    + '  traits_from: morphus\n---\n\n## Lore\n\nA regression fixture for the generator.\n';
  writeFileSync(fixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + `VALUES ('gen-probe', 'Generator Probe', 'nightbane', 'published', '${md.replace(/'/g, "''")}', 'regression', datetime('now'));\n`, 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the generator fixture class is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  const traits = await api('GET', '/catalogs/traits?catalog=morphus');
  check('catalogs/traits serves every Morphus row, JSON decoded',
    // 173 core rows (zzzzzzzzzzzzz-nb-morphus-characteristics.sql), 18 from
    // Nightlands (~710-nightbane-nightlands-morphus.sql) and 280 from the Survival
    // Guide (42 in ~821-nightbane-survival-guide-morphus-aquatic.sql, 33 in
    // ~832-nightbane-survival-guide-morphus-artificial.sql, 72 in
    // ~841-nightbane-survival-guide-morphus-dinosaur.sql, 33 in
    // ~863-nightbane-survival-guide-morphus-infernal.sql, 39 in
    // ~881-nightbane-survival-guide-morphus-undead.sql, 25 in
    // ~894-nightbane-survival-guide-morphus-alien.sql, 36 in
    // ~897-nightbane-survival-guide-morphus-new-pair.sql).
    traits.status === 200 && traits.body.rows?.length === 471
    && Array.isArray(traits.body.rows.find((r) => r.key === 'Appearance: Bizarre')?.routes),
    JSON.stringify(traits.body).slice(0, 200));
  const traitsRes = await fetch(BASE + '/catalogs/traits?catalog=morphus');
  const etag = traitsRes.headers.get('etag');
  await traitsRes.arrayBuffer();
  const again = etag ? await fetch(BASE + '/catalogs/traits?catalog=morphus', { headers: { 'If-None-Match': etag } }) : null;
  check('and revalidates to a 304 on its ETag', !!etag && again?.status === 304, `etag ${etag}, status ${again?.status}`);
  const notTraits = await api('GET', '/catalogs/traits?catalog=spells');
  check('but serves no catalog a second form cannot draw on', notTraits.status === 400, JSON.stringify(notTraits.body));

  const { morphusTables, pickNext, decide, chooseSub, morphusResults, replayMorphus } = await import('../../js/morphus.js');
  const { secondFormView, rollTraitResult } = await import('../../js/second-form.js');
  const T = morphusTables(traits.body.rows || []);
  const atMax = (row) => {
    const real = Math.random;
    Math.random = () => 0.999999;
    try { return rollTraitResult(row); } finally { Math.random = real; }
  };
  const opts = { rollResult: atMax };
  let dec = [];
  for (const key of ['Appearance: Monstrous Lycanthrope', 'Animal Form: Combination of Two', 'Animal Form: Canine',
    'Canine: Were-Canine', 'Animal Form: Arachnid']) dec = pickNext(T, dec, key, opts);
  // Eight bonuses between the two, sorted: PE PP PS Spd attacks initiative perception sdc.
  const d6 = [1, 6, 1, 6, 6, 1, 6, 1].map((v) => (v - 0.5) / 6);
  dec = decide(T, dec, { key: 'Arachnid: Were-Arachnid', how: 'pick' }, { ...opts, rng: () => d6.shift() });
  dec = chooseSub(T, dec, dec.length - 1, 'scorpion');
  for (const key of ['Stigmata: Biomechanical', 'Biomechanical: Armorgraft', 'Nightbane Characteristics: Alien Creature',
    'Alien Shape: Thorns']) dec = pickNext(T, dec, key, opts);
  const results = morphusResults(T, dec);
  check('the engine builds a finished Morphus from the served rows, with an animal\'s bonuses omitted',
    replayMorphus(T, dec).done && results.length === 10 && results.some((r) => Array.isArray(r.omit) && r.omit.length),
    JSON.stringify(replayMorphus(T, dec).problems));

  const genCamp = await api('POST', '/campaigns', { name: 'Regression Generator', system: 'nightbane' });
  const genCampId = genCamp.body.id ?? genCamp.body.campaign?.id;
  const second_form = { active: 'first', form_rolls: { pools: { sdc: 70 } }, hp_rolls: [7], results,
    sdc_current: null, hp_current: null };
  const made = await api('POST', '/characters', {
    campaign_id: genCampId, name: 'Generated', class_id: 'gen-probe', attributes: attrs,
    skills: [], abilities: [], powers: [], pools: { hp: 20, sdc: 30 }, second_form,
  });
  check('a character holding the generated Morphus is created', made.status === 201, JSON.stringify(made.body).slice(0, 300));
  const read = await api('GET', `/characters/${made.body.id}`);
  const stored = read.body?.character?.second_form;
  check('and stores the results exactly as sent, `omit` and sub-choice included',
    JSON.stringify(stored?.results) === JSON.stringify(results) && JSON.stringify(stored?.form_rolls) === '{"pools":{"sdc":70}}',
    JSON.stringify(stored).slice(0, 300));
  const view = read.body?.second_form;
  // The preview's own call, on the class and character the sheet endpoint returned.
  const local = secondFormView({ cls: read.body?.class, character: read.body?.character, rows: T.byKey });
  check('the sheet endpoint folds it to the numbers the wizard previews',
    !!view && view.horror_factor === local.horror_factor && view.sdc_max === local.sdc_max && view.hp_max === local.hp_max
    && JSON.stringify(view.attributes) === JSON.stringify(local.attributes) && view.unrolled.length === 0,
    JSON.stringify({ sheet: [view?.horror_factor, view?.sdc_max, view?.hp_max], wizard: [local.horror_factor, local.sdc_max, local.hp_max] }));
  // P.S. 16 + form 10 + ONE animal's bonus: die 1 on P.S. names the Were-Canine's +4, not +4 + +2.
  // Horror Factor 6 + Were-Canine 5 + Were-Arachnid 6 + Stigmata route 1 + Armorgraft 2 + Thorns 4 = 24, capped 18.
  check('one animal\'s bonus per attribute, and the Horror Factor capped at the form\'s 18',
    view?.attributes?.PS === 30 && view?.horror_factor === 18 && view.horror_factor_parts.added === 18,
    JSON.stringify({ attrs: view?.attributes, hf: view?.horror_factor_parts }));
  check('every result resolves against the catalog, the route rows among them',
    view?.results?.length === 10 && view.results.every((r) => r.found)
    && view.results.some((r) => r.key === 'Stigmata: Biomechanical' && r.table === 'Stigmata'));

  const cleanup = join(state, 'gen-cleanup.sql');
  writeFileSync(cleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'gen-probe';\n", 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the generator fixture is removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}
}
