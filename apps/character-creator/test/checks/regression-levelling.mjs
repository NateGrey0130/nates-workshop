// XP and what a level owes: the picks, a Talent paid for out of the P.P.E. base,
// an ability picked at set levels, and a levelled group with its own counts.
//
// Part of regression.mjs step [5/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

export async function levellingChecks({
  check, api, wrangler, cleanErr, state, campaignId, charId, attrs,
}) {
// ── xp and levelling ────────────────────────────────────────────────────────
const xp = await api('POST', `/characters/${charId}/xp`, { total: 100000 });
check('XP can be set', xp.status === 200, xp.body);
check('crossing a threshold returns a PROPOSAL rather than applying it',
  !!xp.body.proposal, JSON.stringify(xp.body).slice(0, 200));

// UI-AUDIT F42: a level that is owed is known on LOAD, not only from POST /xp,
// so a sheet opened with enough XP says so before anybody logs any.
const owed = await api('GET', `/characters/${charId}`);
check('the character GET says a level is owed once XP pays for one',
  owed.body.level_up_ready === true && typeof owed.body.next_threshold === 'number',
  JSON.stringify({ ready: owed.body.level_up_ready, next: owed.body.next_threshold }));

if (xp.body.proposal) {
  const target = xp.body.proposal.to_level ?? xp.body.level + 1;
  // Sent TWICE at once: a double tap, or the G.M. and the player together. One
  // lands; the other must change nothing, whichever side of the first's write
  // its own read fell on (409 after it read the old level, 400 after the new).
  const pair = await Promise.all([1, 2].map(() => api('POST', `/characters/${charId}/level-confirm`, {
    to_level: target, picks: [],
  })));
  const confirmed = pair.find((r) => r.status === 200) || pair[0];
  check('a level-up can be confirmed', confirmed.status === 200, JSON.stringify(confirmed.body).slice(0, 250));
  check('and confirmed only once when two confirms arrive together',
    pair.filter((r) => r.status === 200).length === 1 && pair.some((r) => r.status === 409 || r.status === 400),
    JSON.stringify(pair.map((r) => r.status)));
  const history = await api('GET', `/characters/${charId}`);
  const bankOf = async () => {
    const { pending_picks, pending_picks_total } = (await api('GET', `/characters/${charId}`)).body;
    return { pending_picks, pending_picks_total };
  };
  const banked = await bankOf();
  const twice = await api('POST', `/characters/${charId}/level-confirm`, { to_level: target, picks: [] });
  check('a repeat of a level-up already taken is refused', twice.status === 400, twice.status);
  check('and banks nothing more',
    Array.isArray(banked.pending_picks) && JSON.stringify(await bankOf()) === JSON.stringify(banked)
      && history.status === 200, 'pending picks moved');

  // Two awards at once are both kept: the delta is added in the statement.
  const before = (await api('GET', `/characters/${charId}`)).body.character.xp;
  await Promise.all([7, 11].map((delta) => api('POST', `/characters/${charId}/xp`, { delta })));
  const after = (await api('GET', `/characters/${charId}`)).body.character.xp;
  check('two XP awards arriving together are both kept', after === before + 18, `${before} -> ${after}`);
  const floor = await api('POST', `/characters/${charId}/xp`, { delta: -99999999 });
  check('XP does not go below zero', floor.body.xp === 0, floor.body.xp);
  await api('POST', `/characters/${charId}/xp`, { total: before });
  const levelled = await api('GET', `/characters/${charId}`);
  check('and the character is actually at the new level',
    levelled.body.character.level === target,
    'level is ' + levelled.body.character?.level + ', expected ' + target);
  check('and stops saying a level is owed once it is taken',
    levelled.body.level_up_ready === false, levelled.body.level_up_ready);
}

const picks = await api('GET', `/characters/${charId}`);
check('pending skill picks are listed', picks.status === 200 && Array.isArray(picks.body.pending_picks), picks.body.pending_picks);
// ── Talent purchases are paid for out of the P.P.E. base (BOOK-INGEST-AUDIT F101) ──
//
// Printed 106 lets a Nightbane BUY two Talents at level one and at every level
// after, each for a permanent expenditure of P.P.E. Driven through the three real
// routes that touch it - create banks the level-one allowance, the spend
// endpoint charges it, level-confirm charges it against the RAISED maximum - on
// a fixture class and three fixture Talents that exist only in this scratch
// database and are removed again at the end, so no later sweep of published
// classes or catalog rows sees them.
{
  const fixture = join(state, 'f101-fixture.sql');
  writeFileSync(fixture, [
    "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) VALUES ('f101-probe', 'F101 Probe', 'nightbane', 'published', '---\nid: f101-probe\nname: F101 Probe\nsystem: nightbane\nsource_book: Nightbane RPG p.106\ncategory: rcc\nhit_points_base: \"P.E. + 1D6 per level\"\nsdc_base: \"3D6\"\ntalents:\n  talents_starting: 1\n  talents_purchases_per_level: 2\n  talents_schedule:\n    - { level: 4, count: 1 }\n---\n\n## Lore\n\nA regression fixture.\n', 'regression', datetime('now'))",
    "INSERT INTO talents (name, tier, acquire_ppe, ppe, min_character_level, system, source_book) VALUES ('F101 Probe Small', 'common', 10, 2, NULL, 'nightbane', 'fixture'), ('F101 Probe Mid', 'common', 15, 2, NULL, 'nightbane', 'fixture'), ('F101 Probe Big', 'common', 25, 2, NULL, 'nightbane', 'fixture'), ('F101 Probe Fifth', 'common', 5, 2, 5, 'nightbane', 'fixture')",
  ].join(';\n') + ';\n', 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the Talent purchase fixture is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  const nbCamp = await api('POST', '/campaigns', { name: 'Regression Nightbane', system: 'nightbane' });
  const nbCampId = nbCamp.body.id ?? nbCamp.body.campaign?.id;
  const nb = await api('POST', '/characters', {
    campaign_id: nbCampId, name: 'Talent Buyer', class_id: 'f101-probe',
    attributes: attrs, skills: [], abilities: [], powers: [],
    pools: { hp: 20, sdc: 20, ppe: 30 },
  });
  check('a character whose class may buy Talents is created', nb.status === 201, JSON.stringify(nb.body).slice(0, 300));
  const nbId = nb.body.id;
  const pendingOf = async () => (await api('GET', `/characters/${nbId}`)).body.pending_powers || [];
  const bought = (rows) => rows.filter((g) => g.kind === 'talent_purchase');

  const atCreate = bought(await pendingOf());
  check('creation banks the level-one purchase allowance of two',
    atCreate.length === 1 && atCreate[0].granted_at_level === 1 && atCreate[0].count === 2,
    JSON.stringify(atCreate));

  const buy = (picks) => api('POST', `/characters/${nbId}/power-picks`, { picks });
  const P = (name, level = 1) => ({ kind: 'talent_purchase', name, granted_at_level: level, slot: 0 });
  const readChar = async () => (await api('GET', `/characters/${nbId}`)).body.character || {};

  // 25 + 10 is 35, against a base of 30. Each fits alone; together they do not.
  const tooMuch = await buy([P('F101 Probe Big'), P('F101 Probe Small')]);
  check('two purchases the base cannot cover TOGETHER are refused as a whole',
    tooMuch.status === 422 && /35 permanent P\.P\.E\./.test(JSON.stringify(tooMuch.body)),
    JSON.stringify(tooMuch.body).slice(0, 300));
  const untouched = await readChar();
  check('and nothing was charged or learned',
    (untouched.ppe_base_spent ?? 0) === 0 && !(untouched.powers || []).some((p) => /F101 Probe/.test(p.name)),
    JSON.stringify({ spent: untouched.ppe_base_spent, powers: untouched.powers }));

  const early = await buy([P('F101 Probe Fifth')]);
  check('a fifth-level Talent cannot be bought with a level-one allowance', early.status === 422,
    JSON.stringify(early.body).slice(0, 200));

  const free = await api('POST', `/characters/${nbId}/power-picks`,
    { picks: [{ kind: 'talent', name: 'F101 Probe Small', granted_at_level: 1, slot: 0 }] });
  check('and a purchase allowance cannot be spent as a free Talent', free.status >= 400,
    JSON.stringify(free.body).slice(0, 200));

  const small = await buy([P('F101 Probe Small')]);
  check('a purchase the base covers is accepted', small.status === 200 && small.body.ppe_spent === 10,
    JSON.stringify(small.body).slice(0, 300));
  const afterSmall = await readChar();
  check('it is paid out of the base, and current P.P.E. is clamped to what can still be filled',
    afterSmall.ppe_base_spent === 10 && afterSmall.ppe_max === 30 && afterSmall.ppe_current === 20,
    JSON.stringify({ max: afterSmall.ppe_max, spent: afterSmall.ppe_base_spent, current: afterSmall.ppe_current }));
  const smallRow = (afterSmall.powers || []).find((p) => p.name === 'F101 Probe Small');
  check('and the Talent is stored as bought, with its price',
    smallRow?.type === 'talent' && smallRow?.purchased === true && smallRow?.acquire_cost === 10,
    JSON.stringify(smallRow));
  check('one purchase is left in the level-one allowance',
    bought(await pendingOf()).reduce((n, g) => n + g.count, 0) === 1);

  // Level two. The allowance grows by two, and the base a purchase is paid from
  // is the maximum AFTER the level-up less what is already spent: 36 - 10 = 26.
  await api('POST', `/characters/${nbId}/xp`, { total: 2000 });
  const overLevel = await api('POST', `/characters/${nbId}/level-confirm`, {
    to_level: 2, picks: [], pools: { ppe_max: 36 },
    power_picks: [P('F101 Probe Big', 2), P('F101 Probe Mid', 2)],
  });
  check('level-confirm refuses purchases the raised base cannot cover (25 + 15 against 26)',
    overLevel.status === 422, JSON.stringify(overLevel.body).slice(0, 300));
  const stillOne = await readChar();
  check('and the refused level-up did not happen', stillOne.level === 1, 'level ' + stillOne.level);

  const levelled = await api('POST', `/characters/${nbId}/level-confirm`, {
    to_level: 2, picks: [], pools: { ppe_max: 36 },
    power_picks: [P('F101 Probe Big', 2)],
  });
  check('level-confirm accepts a purchase the raised base covers', levelled.status === 200,
    JSON.stringify(levelled.body).slice(0, 300));
  const afterLevel = await readChar();
  // current was 20 and rose with the maximum by 6 to 26; the effective maximum is
  // now 36 - 35 = 1, so it clamps to 1.
  check('it is charged against the new maximum and current is clamped to what is left',
    afterLevel.level === 2 && afterLevel.ppe_max === 36 && afterLevel.ppe_base_spent === 35
    && afterLevel.ppe_current === 1,
    JSON.stringify({ level: afterLevel.level, max: afterLevel.ppe_max, spent: afterLevel.ppe_base_spent,
                     current: afterLevel.ppe_current }));
  const leftAfter = bought(await pendingOf());
  check('and the unspent purchases bank: one from level one, one from level two',
    JSON.stringify(leftAfter.map((g) => [g.granted_at_level, g.count])) === '[[1,1],[2,1]]',
    JSON.stringify(leftAfter.map((g) => [g.granted_at_level, g.count])));

  const cleanup = join(state, 'f101-cleanup.sql');
  writeFileSync(cleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'f101-probe';\n"
    + "DELETE FROM talents WHERE source_book = 'fixture';\n", 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the Talent purchase fixture is removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── A class ability picked at set levels (BOOK-INGEST-AUDIT F116) ──
//
// Rifts Japan's Mystic Ninja takes an art of invisibility at 1, 3, 6, 9, 12 and
// 15. A choice group states `at_levels`; the level-1 pick is the wizard's, and
// every later level banks a `pending_power_picks` row of kind 'ability'
// (migration 090) that the banked-picks endpoint spends into `abilities`,
// rolling the pick's dice and pool bonuses into the stored character. Driven
// through the real routes, on a fixture class that exists only in this scratch
// database and is unpublished again at the end.
{
  const md = ['---', 'id: f116-probe', 'name: F116 Probe', 'system: rifts', 'source_book: fixture',
    'category: occ', 'occ_group: men-of-arms', 'tags: []', 'men_of_arms: true',
    'hit_points_base: "P.E. + 1d6 per level"', 'sdc_base: "3d6+20"',
    'special_abilities:',
    '  - { name: "F116 Stone Ox", description: "x", bonuses: { pools: { sdc: "4d4x10" } } }',
    '  - { name: "F116 Wrist", description: "x", bonuses: { attributes: { PS: "1d6" } } }',
    '  - { name: "F116 Iron Hand", description: "x" }',
    '  - { name: "F116 Vanish", description: "x" }',
    '  - { name: "F116 Fade", description: "x" }',
    '  - { choose: 1, at_levels: [1, 2], from: ["F116 Stone Ox", "F116 Wrist", "F116 Iron Hand"] }',
    '  - { choose: 1, at_levels: [2], from: ["F116 Vanish", "F116 Fade"] }',
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const fixture = join(state, 'f116-fixture.sql');
  writeFileSync(fixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + "VALUES ('f116-probe', 'F116 Probe', 'rifts', 'published', '" + md.replace(/'/g, "''")
    + "', 'regression', datetime('now'));\n", 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the levelled-ability fixture is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  const make = (name, abilities, level) => api('POST', '/characters', {
    campaign_id: campaignId, name, class_id: 'f116-probe', attributes: attrs, skills: [], abilities,
    pools: { hp: 20, sdc: 30 }, ...(level ? { level } : {}),
  });
  const tooMany = await make('F116 Too Many', ['F116 Iron Hand', 'F116 Stone Ox']);
  check('creation allows a levelled group only its level-1 pick',
    tooMany.status === 422 && (tooMany.body.violations || []).some((v) => v.rule === 'ability_count'),
    JSON.stringify(tooMany.body).slice(0, 200));
  const early = await make('F116 Too Early', ['F116 Iron Hand', 'F116 Vanish']);
  check('and none from a group whose first level is later',
    early.status === 422 && (early.body.violations || []).some((v) => v.rule === 'ability_count'),
    JSON.stringify(early.body).slice(0, 200));

  const made = await make('F116 Levelled', ['F116 Iron Hand']);
  check('a character holding its level-1 pick is created', made.status === 201, JSON.stringify(made.body).slice(0, 300));
  const pid = made.body.id;
  const pendingOf = async () => (await api('GET', `/characters/${pid}`)).body.pending_powers || [];
  check('and nothing is banked at level one', (await pendingOf()).length === 0);

  const xp = await api('POST', `/characters/${pid}/xp`, { total: 2500 });
  const to = xp.body.proposal?.to_level;
  check('enough XP proposes level two', to === 2, JSON.stringify(xp.body).slice(0, 200));
  const inDialog = await api('POST', `/characters/${pid}/level-confirm`, { to_level: 2, picks: [],
    power_picks: [{ kind: 'ability', name: 'F116 Vanish', granted_at_level: 2, slot: 1 }] });
  check('level-confirm refuses to spend an ability pick itself',
    inDialog.status === 400 && /banked picks/.test(inDialog.body.error || ''), JSON.stringify(inDialog.body).slice(0, 200));
  const lvl = await api('POST', `/characters/${pid}/level-confirm`, { to_level: 2, picks: [] });
  check('the level-up confirms with the picks unspent', lvl.status === 200, JSON.stringify(lvl.body).slice(0, 250));
  const banked = await pendingOf();
  check('and both groups\' level-two picks are banked as kind ability, each with its own list and slot',
    JSON.stringify(banked.map((g) => [g.kind, g.granted_at_level, g.slot, g.count, (g.from || []).length]))
      === '[["ability",2,0,1,3],["ability",2,1,1,2]]',
    JSON.stringify(banked));

  const spend = (picks) => api('POST', `/characters/${pid}/power-picks`, { picks });
  const held = await spend([{ kind: 'ability', name: 'F116 Iron Hand', granted_at_level: 2, slot: 0 }]);
  check('an ability already held cannot be picked again',
    held.status === 422 && JSON.stringify(held.body).includes('already held'), JSON.stringify(held.body).slice(0, 200));
  const offList = await spend([{ kind: 'ability', name: 'F116 Vanish', granted_at_level: 2, slot: 0 }]);
  check('nor one from the other group\'s list',
    offList.status === 422 && JSON.stringify(offList.body).includes('not on the list'), JSON.stringify(offList.body).slice(0, 200));

  const before = (await api('GET', `/characters/${pid}`)).body.character;
  const took = await spend([{ kind: 'ability', name: 'F116 Stone Ox', granted_at_level: 2, slot: 0 },
    { kind: 'ability', name: 'F116 Vanish', granted_at_level: 2, slot: 1 }]);
  check('both banked picks are spent in one request', took.status === 200 && took.body.pending_total === 0,
    JSON.stringify(took.body).slice(0, 250));
  const after = (await api('GET', `/characters/${pid}`)).body.character;
  check('the picks land in abilities, beside the level-1 one',
    JSON.stringify(after.abilities) === '["F116 Iron Hand","F116 Stone Ox","F116 Vanish"]', JSON.stringify(after.abilities));
  const gain = after.sdc_max - before.sdc_max;
  check('and the pool bonus the pick carries is rolled into the stored S.D.C., maximum and current',
    gain >= 40 && gain <= 160 && gain % 10 === 0 && after.sdc_current - before.sdc_current === gain,
    `sdc_max ${before.sdc_max} -> ${after.sdc_max}`);
  check('the spend reports what it rolled',
    (took.body.rolled || []).some((r) => r.ability === 'F116 Stone Ox' && r.dice === '4d4x10' && r.value === gain),
    JSON.stringify(took.body.rolled));
  check('the powers list is untouched by an ability-only spend',
    JSON.stringify(after.powers) === JSON.stringify(before.powers));
  const again = await spend([{ kind: 'ability', name: 'F116 Wrist', granted_at_level: 2, slot: 0 }]);
  check('a spent grant cannot be spent twice', again.status === 400 || again.status === 422,
    JSON.stringify(again.body).slice(0, 160));

  // Created ABOVE level one, the wizard has no picker for the levels skipped:
  // they are banked at creation.
  const high = await make('F116 Starts At Two', ['F116 Iron Hand'], 2);
  check('a character created at level two is created', high.status === 201, JSON.stringify(high.body).slice(0, 250));
  const highPending = high.status === 201
    ? ((await api('GET', `/characters/${high.body.id}`)).body.pending_powers || []) : [];
  check('and is owed the level-two picks it skipped, banked once',
    JSON.stringify(highPending.map((g) => [g.kind, g.granted_at_level, g.slot, g.count])) === '[["ability",2,0,1],["ability",2,1,1]]',
    JSON.stringify(highPending));

  const cleanup = join(state, 'f116-cleanup.sql');
  writeFileSync(cleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'f116-probe';\n", 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the levelled-ability fixture is unpublished again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── A level of a levelled group carries its own count (BOOK-INGEST-AUDIT F127) ──
//
// China 2's body hardening: several at creation and one more at later levels,
// from one list. An `at_levels` entry may be `{ level, count }`; a bare number
// still gives `choose`. Driven through the real routes on a fixture class:
// creation is held to the level-1 count, the next level banks `choose`, and a
// later level that states a count of two banks one grant of two.
{
  const md = ['---', 'id: f127-probe', 'name: F127 Probe', 'system: rifts', 'source_book: fixture',
    'category: occ', 'occ_group: men-of-arms', 'tags: []', 'men_of_arms: true',
    'hit_points_base: "P.E. + 1d6 per level"', 'sdc_base: "3d6+20"',
    'special_abilities:',
    '  - { name: "F127 One", description: "x" }',
    '  - { name: "F127 Two", description: "x" }',
    '  - { name: "F127 Three", description: "x" }',
    '  - { name: "F127 Four", description: "x" }',
    '  - { name: "F127 Vanish", description: "x" }',
    '  - { name: "F127 Fade", description: "x" }',
    '  - { choose: 1, at_levels: [{ level: 1, count: 2 }, 2], from: ["F127 One", "F127 Two", "F127 Three", "F127 Four"] }',
    '  - { choose: 1, at_levels: [{ level: 2, count: 2 }], from: ["F127 Vanish", "F127 Fade"] }',
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const fixture = join(state, 'f127-fixture.sql');
  writeFileSync(fixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + "VALUES ('f127-probe', 'F127 Probe', 'rifts', 'published', '" + md.replace(/'/g, "''")
    + "', 'regression', datetime('now'));\n", 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the per-level-count fixture is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  const make = (name, abilities) => api('POST', '/characters', {
    campaign_id: campaignId, name, class_id: 'f127-probe', attributes: attrs, skills: [], abilities,
    pools: { hp: 20, sdc: 30 },
  });
  const tooMany = await make('F127 Too Many', ['F127 One', 'F127 Two', 'F127 Three']);
  check('creation refuses a third pick from a group whose level 1 states a count of two',
    tooMany.status === 422 && (tooMany.body.violations || []).some((v) => v.rule === 'ability_count'),
    JSON.stringify(tooMany.body).slice(0, 200));
  const made = await make('F127 Levelled', ['F127 One', 'F127 Two']);
  check('and allows the two, which choose alone would have refused', made.status === 201,
    JSON.stringify(made.body).slice(0, 300));
  const pid = made.body.id;
  const pendingOf = async () => (await api('GET', `/characters/${pid}`)).body.pending_powers || [];
  check('nothing is banked at level one', (await pendingOf()).length === 0);

  const xp = await api('POST', `/characters/${pid}/xp`, { total: 2500 });
  check('enough XP proposes level two', xp.body.proposal?.to_level === 2, JSON.stringify(xp.body).slice(0, 200));
  const lvl = await api('POST', `/characters/${pid}/level-confirm`, { to_level: 2, picks: [] });
  check('the level-up confirms', lvl.status === 200, JSON.stringify(lvl.body).slice(0, 250));
  const banked = await pendingOf();
  check('level two banks choose for the bare level and two for the level that states its count',
    JSON.stringify(banked.map((g) => [g.kind, g.granted_at_level, g.slot, g.count, (g.from || []).length]))
      === '[["ability",2,0,1,4],["ability",2,1,2,2]]',
    JSON.stringify(banked));

  const spend = (picks) => api('POST', `/characters/${pid}/power-picks`, { picks });
  const over = await spend([{ kind: 'ability', name: 'F127 Three', granted_at_level: 2, slot: 0 },
    { kind: 'ability', name: 'F127 Four', granted_at_level: 2, slot: 0 }]);
  check('the bare level\'s grant of one refuses two picks',
    over.status === 422 && JSON.stringify(over.body).includes('already full'), JSON.stringify(over.body).slice(0, 200));
  const took = await spend([{ kind: 'ability', name: 'F127 Three', granted_at_level: 2, slot: 0 },
    { kind: 'ability', name: 'F127 Vanish', granted_at_level: 2, slot: 1 },
    { kind: 'ability', name: 'F127 Fade', granted_at_level: 2, slot: 1 }]);
  check('the grant of two is spent on two picks, beside the grant of one',
    took.status === 200 && took.body.pending_total === 0, JSON.stringify(took.body).slice(0, 250));
  const after = (await api('GET', `/characters/${pid}`)).body.character;
  check('and all five abilities are held, which the server accepts at level two',
    JSON.stringify(after.abilities) === '["F127 One","F127 Two","F127 Three","F127 Vanish","F127 Fade"]',
    JSON.stringify(after.abilities));

  const cleanup = join(state, 'f127-cleanup.sql');
  writeFileSync(cleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'f127-probe';\n", 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the per-level-count fixture is unpublished again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}
}
