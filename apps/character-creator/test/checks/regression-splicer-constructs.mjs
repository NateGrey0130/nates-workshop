// A Splicer's constructs and the Bio-E they are paid from.
//
// Part of regression.mjs step [5/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

export async function splicerConstructChecks({
  check, api, wrangler, cleanErr, state, campaignId, cls, attrs, occSkills,
}) {
// ── A Splicer's constructs and their Bio-E (migration 102) ──
//
// `characters.bio_e` holds each construct's metabolism, its Bio-E ledger per
// level and the enhancements bought. A character is created carrying two and
// read back through the sheet endpoint, so the INSERT, the column list and the
// JSON decode are proved together; one created without it reads `[]`.
//
// Since plan sys-03 row 14 the create endpoint judges what each construct
// bought (js/bio-e.js, against `bio_e_items`). The constructs are held by a
// fixture class that grows them, from two fixture items rather than the book's,
// so a catalog correction cannot move these figures; all three are removed
// again below.
{
  const bioMd = ['---', 'id: bio-probe', 'name: Bio Probe', 'system: splicers', 'source_book: fixture',
    'category: occ', 'tags: []',
    'bio_e_pools: [{ construct: host-armor, dice: "1D6x10+100", per_level: "1D6" }, { construct: gorehound, dice: "1D6x10" }]',
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const bioFixture = join(state, 'bio-e-fixture.sql');
  writeFileSync(bioFixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + "VALUES ('bio-probe', 'Bio Probe', 'splicers', 'published', '" + bioMd.replace(/'/g, "''")
    + "', 'regression', datetime('now'));\n"
    + "INSERT INTO bio_e_items (slug, name, grp, cost, constructs, source_book) VALUES "
    + "('fixture-claws', 'Fixture Claws', 'melee', 100, '[\"host-armor\"]', 'fixture'), "
    + "('fixture-wings', 'Fixture Wings', 'flight', 40, NULL, 'fixture');\n", 'utf8');
  const bioSeeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', bioFixture]);
  check('the Bio-E fixture class and items are seeded', bioSeeded.status === 0,
    cleanErr(bioSeeded.stderr || bioSeeded.stdout || ''));
  const bioBody = (extra) => ({
    campaign_id: campaignId, name: 'Bio-E Probe', class_id: 'bio-probe', attributes: attrs, skills: [],
    abilities: [], pools: { hp: 30, sdc: 40, ppe: 20, isp: 0 }, ...extra,
  });
  const constructs = [
    { construct: 'host-armor', metabolism: 'Carnivore',
      ledger: [{ level: 1, rolled: 160, spent: 140, banked: 20 }, { level: 2, rolled: 10, spent: 30, banked: 0 }],
      items: [{ slug: 'fixture-claws', count: 1, level: 1 }, { slug: 'fixture-wings', count: 1, level: 1 }] },
    { construct: 'gorehound', metabolism: null, ledger: [], items: [] },
  ];
  const made = await api('POST', '/characters', bioBody({ bio_e: constructs }));
  check('a character holding two constructs and their Bio-E is created', made.status === 201,
    JSON.stringify(made.body).slice(0, 300));
  const overspent = await api('POST', '/characters', bioBody({ name: 'Bio-E Overspent',
    bio_e: [{ ...constructs[0], ledger: [{ level: 1, rolled: 120, spent: 120, banked: 0 }] }] }));
  check('and the same items on a Host Armor that rolled 120 are refused, the rule named',
    overspent.status === 422 && (overspent.body.violations || []).some((v) => v.rule === 'bio_e'),
    JSON.stringify(overspent.body).slice(0, 300));
  const elsewhere = await api('POST', '/characters', bioBody({ name: 'Bio-E Elsewhere', class_id: cls.id,
    skills: occSkills, bio_e: constructs }));
  check('and the same constructs on a class that grows none are refused',
    elsewhere.status === 422 && (elsewhere.body.violations || []).some((v) => v.rule === 'bio_e'),
    JSON.stringify(elsewhere.body).slice(0, 300));
  const c = (await api('GET', `/characters/${made.body?.id}`)).body?.character;
  check('and its bio_e reads back whole: both constructs, the ledger and the items, in order',
    JSON.stringify(c?.bio_e) === JSON.stringify(constructs), JSON.stringify(c?.bio_e).slice(0, 400));

  const plain = await api('POST', '/characters', bioBody({ name: 'No Bio-E' }));
  const p = (await api('GET', `/characters/${plain.body?.id}`)).body?.character;
  check('a character without constructs reads bio_e as an EMPTY ARRAY',
    plain.status === 201 && Array.isArray(p?.bio_e) && p.bio_e.length === 0,
    JSON.stringify({ status: plain.status, bio_e: p?.bio_e }));

  // A level-up on the sheet rolls each construct's Bio-E for the level and
  // banks it, nothing spent (plan sys-03 row 15b): level-confirm stores it.
  // The fixture's Host Armor grows 1D6 a level and its Gorehound nothing.
  const atOne = [
    { construct: 'host-armor', metabolism: 'Carnivore', ledger: [{ level: 1, rolled: 160, spent: 140, banked: 20 }],
      items: [{ slug: 'fixture-claws', count: 1, level: 1 }, { slug: 'fixture-wings', count: 1, level: 1 }] },
    { construct: 'gorehound', metabolism: null, ledger: [{ level: 1, rolled: 30, spent: null, banked: 30 }], items: [] },
  ];
  const climber = await api('POST', '/characters', bioBody({ name: 'Bio-E Climber', bio_e: atOne }));
  await api('POST', `/characters/${climber.body?.id}/xp`, { total: 2000 });
  const climbed = await api('POST', `/characters/${climber.body?.id}/level-confirm`, { to_level: 2, pools: {}, picks: [] });
  const after = (await api('GET', `/characters/${climber.body?.id}`)).body?.character;
  const armorAt2 = after?.bio_e?.[0]?.ledger?.[1];
  check('a level-up from the sheet stores a new Bio-E row for the Host Armor, rolled on 1D6, banked and unspent',
    climber.status === 201 && climbed.status === 200 && after?.level === 2 && after?.bio_e?.[0]?.ledger?.length === 2
      && armorAt2?.level === 2 && armorAt2.rolled >= 1 && armorAt2.rolled <= 6 && armorAt2.spent === null
      && armorAt2.banked === 20 + armorAt2.rolled,
    JSON.stringify({ status: climbed.status, body: climbed.body?.error, bio_e: after?.bio_e }).slice(0, 500));
  check('and keeps what each construct held before: the level-1 rows, the items, the Gorehound as it was',
    JSON.stringify(after?.bio_e?.[0]?.ledger?.[0]) === JSON.stringify(atOne[0].ledger[0])
      && JSON.stringify(after?.bio_e?.[0]?.items) === JSON.stringify(atOne[0].items)
      && JSON.stringify(after?.bio_e?.[1]) === JSON.stringify(atOne[1]),
    JSON.stringify(after?.bio_e).slice(0, 500));
  check('and the level\'s history records the Bio-E it rolled',
    climbed.body?.changes?.bio_e?.[0]?.construct === 'host-armor'
      && climbed.body.changes.bio_e[0].rolled?.[0]?.level === 2,
    JSON.stringify(climbed.body?.changes?.bio_e));

  for (const [why, bad] of [
    ['a bio_e that is not a list', { construct: 'host-armor' }],
    ['a construct with no name', [{ metabolism: 'Feeder' }]],
    ['a ledger level that is not a whole number', [{ construct: 'host-armor', ledger: [{ level: 'one' }] }]],
    ['an item with no slug', [{ construct: 'host-armor', items: [{ count: 1 }] }]],
  ]) {
    const r = await api('POST', '/characters', bioBody({ name: 'Bad Bio-E', bio_e: bad }));
    check(`create refuses ${why}`, r.status === 400 && /bio_e/.test(r.body?.error || ''),
      JSON.stringify(r.body).slice(0, 200));
  }

  const bioCleanup = join(state, 'bio-e-cleanup.sql');
  writeFileSync(bioCleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'bio-probe';\n"
    + "DELETE FROM bio_e_items WHERE slug IN ('fixture-claws', 'fixture-wings') AND source_book = 'fixture';\n", 'utf8');
  const bioCleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', bioCleanup]);
  check('the Bio-E fixture class is unpublished and its items removed', bioCleaned.status === 0,
    cleanErr(bioCleaned.stderr || ''));
}
}
