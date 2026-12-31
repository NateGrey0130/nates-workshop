// A Splicers character: an M.D.C. being that rolls hit points, and its gear.
//
// Part of regression.mjs step [5/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

export async function splicerBodyAndGearChecks({
  check, api, apiAs, wrangler, cleanErr, state, campaignId, attrs,
}) {
// ── An M.D.C. being that still rolls hit points (Splicers pp.146-164, p.173) ──
//
// Four Splicers O.C.C.s have an M.D.C. body with its own per-level gain, and
// every Splicers character rolls H.P. as well. compose.js leaves an M.D.C.
// class's pools as the class states them, so one stating both `mdc_base` and
// `hit_points_base` must keep both: accepted at creation inside both formulas'
// ranges, and BOTH grown by a level-up, each on its own per-level dice. Driven
// through the real routes on a fixture class unpublished again at the end.
{
  const md = ['---', 'id: mdc-hp-probe', 'name: MDC HP Probe', 'system: splicers', 'source_book: fixture',
    'category: occ', 'men_of_arms: true', 'tags: []',
    'mdc_base: "P.E. x10, +1D8 per level"', 'hit_points_base: "P.E. + 1D6 per level"',
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const fixture = join(state, 'mdc-hp-fixture.sql');
  writeFileSync(fixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + "VALUES ('mdc-hp-probe', 'MDC HP Probe', 'splicers', 'published', '" + md.replace(/'/g, "''")
    + "', 'regression', datetime('now'));\n", 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the M.D.C.-being-with-hit-points fixture is seeded', seeded.status === 0,
    cleanErr(seeded.stderr || seeded.stdout || ''));

  // Created by player2, a member and not the G.M., so a pool outside its
  // formula's range is REFUSED rather than warned (enforcePools): the 201 below
  // is the server judging both pools against both formulas. P.E. 16 gives hit
  // points 17-22 and M.D.C. 161-168 at level one.
  const as = (method, path, body) => apiAs('player2@example.com', method, path, body);
  const make = (name, pools) => as('POST', '/characters', {
    campaign_id: campaignId, name, class_id: 'mdc-hp-probe', attributes: attrs, skills: [], pools });
  const inflated = await make('MDC HP Inflated', { hp: 90, mdc: 164 });
  check('an M.D.C. class stating hit points judges the hit points against their own formula',
    inflated.status === 422 && (inflated.body.violations || []).some((v) => v.rule === 'pool_out_of_range' && v.field === 'hp_max'),
    JSON.stringify(inflated.body).slice(0, 300));
  const made = await make('MDC HP Being', { hp: 19, mdc: 164 });
  check('and a character holding both pools inside their ranges is created', made.status === 201,
    JSON.stringify(made.body).slice(0, 300));
  const pid = made.body.id;
  const before = (await as('GET', `/characters/${pid}`)).body.character || {};
  check('and both maxima are stored, with no S.D.C.',
    before.hp_max === 19 && before.mdc_max === 164 && before.sdc_max == null,
    `hp_max ${before.hp_max}, mdc_max ${before.mdc_max}, sdc_max ${before.sdc_max}`);

  const xp = await as('POST', `/characters/${pid}/xp`, { total: 4000 });
  const pools = xp.body.proposal?.pools || {};
  check('reaching level three proposes a gain to BOTH pools',
    xp.body.proposal?.to_level === 3 && pools.hp_max && pools.mdc_max && !pools.sdc_max,
    JSON.stringify(xp.body.proposal?.pools));
  const hpGain = (pools.hp_max?.to ?? 0) - 19;
  const mdcGain = (pools.mdc_max?.to ?? 0) - 164;
  check('each on its own per-level dice, two levels of 1D6 and of 1D8',
    hpGain >= 2 && hpGain <= 12 && mdcGain >= 2 && mdcGain <= 16, `H.P. +${hpGain}, M.D.C. +${mdcGain}`);
  const lvl = await as('POST', `/characters/${pid}/level-confirm`, { to_level: 3, picks: [],
    pools: { hp_max: pools.hp_max?.to, mdc_max: pools.mdc_max?.to } });
  check('the level-up confirms', lvl.status === 200, JSON.stringify(lvl.body).slice(0, 250));
  const after = (await as('GET', `/characters/${pid}`)).body.character || {};
  check('and the level-three character holds both grown maxima',
    after.level === 3 && after.hp_max === 19 + hpGain && after.mdc_max === 164 + mdcGain && after.sdc_max == null,
    `level ${after.level}, hp_max ${after.hp_max}, mdc_max ${after.mdc_max}, sdc_max ${after.sdc_max}`);

  const cleanup = join(state, 'mdc-hp-cleanup.sql');
  writeFileSync(cleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'mdc-hp-probe';\n", 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the M.D.C.-being-with-hit-points fixture is unpublished again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── A Splicers character's gear (Splicers pp.9-12, p.164; sys-03 row 7) ──
//
// Splicers closes its gear list: a Splicers character takes Splicers, 'both'
// and NULL gear, none of it metal unless its class is immune to the Nanobot
// Plague (`nanobot_immune`), and gear its class grants passes whatever it is
// (gearOffered in js/class-keys.js). Driven through the real create route on
// two fixture classes and two fixture gear rows, all removed again below.
{
  const classMd = (id, extra) => ['---', `id: ${id}`, `name: ${id}`, 'system: splicers', 'source_book: fixture',
    'category: occ', 'tags: []', ...extra, '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const cls = (id, extra) => "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + `VALUES ('${id}', '${id}', 'splicers', 'published', '` + classMd(id, extra).replace(/'/g, "''")
    + "', 'regression', datetime('now'));\n";
  const fixture = join(state, 'splicers-gear-fixture.sql');
  writeFileSync(fixture,
    "INSERT INTO gear (slug, name, system, metal) VALUES ('gear-probe-metal', 'Gear Probe Metal', 'splicers', 1);\n"
    + "INSERT INTO gear (slug, name, system, metal) VALUES ('gear-probe-bone', 'Gear Probe Bone', 'splicers', 0);\n"
    + "INSERT INTO gear (slug, name, system, metal) VALUES ('gear-probe-granted', 'Gear Probe Granted', 'splicers', 1);\n"
    + cls('gear-probe-plagued', ['equipment_starting: [{ item_id: gear-probe-granted, qty: 1 }]'])
    + cls('gear-probe-immune', ['nanobot_immune: true']), 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the Splicers gear fixture is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  const list = (await api('GET', '/items')).body.items || [];
  const id = (slug) => list.find((it) => it.slug === slug)?.id;
  const rifts = list.find((it) => it.system === 'rifts');
  check('/items carries each row\'s metal flag', list.length > 0 && list.every((it) => it.metal === 0 || it.metal === 1)
    && list.find((it) => it.slug === 'gear-probe-metal')?.metal === 1, JSON.stringify(list[0]));

  const as = (method, path, body) => apiAs('player2@example.com', method, path, body);
  const make = (name, classId, slugs) => as('POST', '/characters', {
    campaign_id: campaignId, name, class_id: classId, attributes: attrs, skills: [], pools: {},
    items: slugs.map((s) => ({ item_id: s === 'rifts' ? rifts?.id : id(s), qty: 1 })) });
  const refusedSlugs = (r) => (r.body.violations || []).filter((v) => v.rule === 'gear_not_offered')
    .map((v) => v.slug).sort().join(', ');
  const crafted = await make('Gear Probe Crafted', 'gear-probe-plagued', ['gear-probe-metal', 'rifts', 'gear-probe-bone']);
  check('a plague-bound Splicers class is refused metal gear and another game\'s gear',
    !!rifts && crafted.status === 422 && refusedSlugs(crafted) === ['gear-probe-metal', rifts.slug].sort().join(', '),
    `${crafted.status}: ${refusedSlugs(crafted)}`);
  const granted = await make('Gear Probe Granted', 'gear-probe-plagued', ['gear-probe-granted', 'gear-probe-bone']);
  check('and created holding its own non-metal gear and the metal gear its class grants', granted.status === 201,
    JSON.stringify(granted.body).slice(0, 300));
  const immune = await make('Gear Probe Immune', 'gear-probe-immune', ['gear-probe-metal', 'gear-probe-bone']);
  check('a nanobot_immune class is created holding metal gear', immune.status === 201,
    JSON.stringify(immune.body).slice(0, 300));
  const immuneRifts = await make('Gear Probe Immune Rifts', 'gear-probe-immune', ['rifts']);
  check('and is still refused another game\'s gear', immuneRifts.status === 422 && refusedSlugs(immuneRifts) === rifts?.slug,
    JSON.stringify(immuneRifts.body).slice(0, 300));

  const cleanup = join(state, 'splicers-gear-cleanup.sql');
  writeFileSync(cleanup,
    "DELETE FROM character_items WHERE gear_slug LIKE 'gear-probe-%';\n"
    + "DELETE FROM gear WHERE slug LIKE 'gear-probe-%';\n"
    + "UPDATE imported_classes SET status = 'draft' WHERE class_id IN ('gear-probe-plagued', 'gear-probe-immune');\n", 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the Splicers gear fixture is removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}
}
