// What a new character has to spend, priced per class: the cybernetics expense
// account, P.P.E. purchases, and starting invocations that are rolled.
//
// Part of regression.mjs step [5/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

export async function creationBudgetChecks({
  check, api, wrangler, cleanErr, state, attrs, catalogs,
}) {
// ── The cybernetics expense account (plan sys-04 row 17; N&S p17, p49-55) ──
//
// A class's `cybernetics` key caps what it may buy of category cybernetics
// (js/cyber-account.js). The endpoint reads the items' own gear rows, so this
// drives the real join: price, category and the kind in the name all come from
// the table, and the request states only ids and quantities. A fixture class
// and three fixture rows, removed again below.
{
  const NS = 'ninjas-and-superspies';
  const cyMd = ['---', 'id: cy-probe', 'name: CY Probe', `system: ${NS}`, 'source_book: fixture',
    'category: occ', 'tags: []', 'skills:', '  occ_skills: []',
    'cybernetics: { account: 500000, max_items: 2, kinds: { implant: 2, disguise: 2 } }',
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const cyFixture = join(state, 'cyber-account-fixture.sql');
  writeFileSync(cyFixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + `VALUES ('cy-probe', 'CY Probe', '${NS}', 'published', '${cyMd.replace(/'/g, "''")}', 'regression', datetime('now'));\n`
    + 'INSERT INTO gear (slug, name, system, category, cost) VALUES '
    + `('cy-eye', 'CY Eye (Implant)', '${NS}', 'cybernetics', 200000), `
    + `('cy-hook', 'CY Hook (Attachment)', '${NS}', 'cybernetics', 1000), `
    + `('cy-heart', 'CY Heart (Implant)', '${NS}', 'cybernetics', 400000);\n`, 'utf8');
  const cySeeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cyFixture]);
  check('the cybernetics-account fixture class and three gear rows are seeded', cySeeded.status === 0,
    cleanErr(cySeeded.stderr || cySeeded.stdout || ''));
  const cyCamp = await api('POST', '/campaigns', { name: 'Regression Cybernetics', system: NS });
  const cyCampId = cyCamp.body?.id ?? cyCamp.body?.campaign?.id;
  const listed = (await api('GET', '/items')).body?.items || [];
  const idOf = (slug) => listed.find((r) => r.slug === slug)?.id;
  check('/items sends the price and category the Equipment step counts by',
    listed.some((r) => r.slug === 'cy-eye' && r.cost === 200000 && r.category === 'cybernetics'));
  const cyMade = (items) => api('POST', '/characters', { campaign_id: cyCampId, name: 'Cyber Probe', class_id: 'cy-probe',
    attributes: attrs, skills: [], abilities: [], pools: { hp: 30, sdc: 40, ppe: 0, isp: 0 }, bio: { money: '750' }, items });
  const legal = await cyMade([{ item_id: idOf('cy-eye'), qty: 2 }, { custom_name: 'Rope', qty: 1 }]);
  check('a character inside its cybernetics account is created', legal.status === 201, JSON.stringify(legal.body).slice(0, 400));
  const back = (await api('GET', `/characters/${legal.body?.id}`)).body;
  check('and the 100,000 left over is not in its money', String(back?.character?.bio?.money) === '750' && back?.items?.length === 2,
    JSON.stringify([back?.character?.bio, back?.items?.length]));
  for (const [why, rule, items] of [
    ['an over-spend', 'cyber_account_overspent', [{ item_id: idOf('cy-eye') }, { item_id: idOf('cy-heart') }]],
    ['a kind the class may not buy', 'cyber_account_kind', [{ item_id: idOf('cy-hook') }]],
    ['one item too many', 'cyber_account_count', [{ item_id: idOf('cy-eye'), qty: 3 }]],
  ]) {
    const r = await cyMade(items);
    check(`the create endpoint refuses ${why} (${rule})`,
      r.status === 422 && (r.body?.violations || []).some((v) => v.rule === rule), JSON.stringify(r.body).slice(0, 400));
  }
  const cyClean = join(state, 'cyber-account-clean.sql');
  writeFileSync(cyClean, `DELETE FROM character_items WHERE character_id IN (SELECT id FROM characters WHERE class_id = 'cy-probe');\n`
    + "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'cy-probe';\n"
    + "DELETE FROM gear WHERE slug IN ('cy-eye', 'cy-hook', 'cy-heart');\n", 'utf8');
  const cyCleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cyClean]);
  check('and the cybernetics-account fixtures are removed again', cyCleaned.status === 0,
    cleanErr(cyCleaned.stderr || ''));
}

// ── P.P.E. purchases priced per class (plan sys-17 row 9; BTS pp.50-74) ──
//
// A class's `ppe_purchases` key prices what P.P.E. buys (js/ppe-purchases.js).
// The request names purchases and no prices, and sends every other number as it
// stood before them; the endpoint adds what they give. Two fixture classes, the
// same but for the list, unpublished again below.
{
  const BTS = 'beyond-the-supernatural';
  const ppMd = (id, list, isp = '  isp_base: "2d6+10"') => ['---', `id: ${id}`, `name: ${id}`, `system: ${BTS}`, 'source_book: fixture',
    'category: occ', 'tags: []', 'ppe_base: "2d6+20"', 'skills:', '  occ_skills:', '    - { name: "Computer Operation", bonus: 0 }',
    'psionics:', '  type: major', isp, '  powers: ["Sixth Sense"]', ...list,
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const ppList = ['ppe_purchases:', '  keep: 8', '  options:',
    '    - { kind: psionic, name: "Mind Block", ppe: 2 }',
    '    - { kind: ability, name: "PP Hacker", ppe: 10 }',
    '    - { kind: isp, name: "I.S.P.", ppe: 1, isp: 4 }',
    '    - { kind: skill_pct, name: "Skill training", ppe: 1, pct: 5 }',
    '    - { kind: save_bonus, name: "Save vs magic", ppe: 2, saves: { spell_magic: 1 }, max: 3 }'];
  const ppFixture = join(state, 'ppe-purchases-fixture.sql');
  writeFileSync(ppFixture, [['pp-probe', ppList], ['pp-plain', []],
    ['pp-derived', ppList, '  isp_from_ppe: { multiplier: 2, per_level: 10 }']].map(([id, list, isp]) =>
    'INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) '
    + `VALUES ('${id}', '${id}', '${BTS}', 'published', '${ppMd(id, list, isp).replace(/'/g, "''")}', 'regression', datetime('now'));\n`).join(''), 'utf8');
  const ppSeeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', ppFixture]);
  check('the three P.P.E. purchase fixture classes are seeded', ppSeeded.status === 0,
    cleanErr(ppSeeded.stderr || ppSeeded.stdout || ''));
  const ppCamp = await api('POST', '/campaigns', { name: 'Regression P.P.E. Purchases', system: BTS });
  const ppCampId = ppCamp.body?.id ?? ppCamp.body?.campaign?.id;
  const ppMade = (classId, more = {}) => api('POST', '/characters', { campaign_id: ppCampId, name: 'Buyer', class_id: classId,
    attributes: attrs, skills: [{ name: 'Computer Operation', type: 'occ', pct: 40, per_level: 5 }], abilities: [],
    powers: [{ type: 'psionic', name: 'Sixth Sense', category: 'Sensitive', cost: 2 }],
    rolled_bonuses: { saves: { spell_magic: 1 } }, pools: { hp: 20, sdc: 20, ppe: 30, isp: 15 }, ...more });
  const ppRead = async (r) => (await api('GET', `/characters/${r.body?.id}`)).body?.character || {};

  const ppAll = await ppMade('pp-probe', { ppe_purchases: [{ kind: 'psionic', name: 'Mind Block' }, { kind: 'ability', name: 'PP Hacker' },
    { kind: 'isp', name: 'I.S.P.', count: 3 }, { kind: 'skill_pct', name: 'Skill training', skill: 'Computer Operation', count: 2 },
    { kind: 'save_bonus', name: 'Save vs magic', count: 2 }] });
  check('a character buying one of each kind with P.P.E. is created', ppAll.status === 201, JSON.stringify(ppAll.body).slice(0, 400));
  const pp = await ppRead(ppAll);
  const ppPower = (pp.powers || []).find((w) => w.name === 'Mind Block');
  check('the bought power is stored at its catalog cost, marked and priced', pp.powers?.length === 2
    && ppPower?.type === 'psionic' && ppPower?.cost === 4 && ppPower?.purchased === true && ppPower?.ppe_paid === 2, JSON.stringify(pp.powers));
  check('and the bought ability', JSON.stringify(pp.abilities) === '[{"name":"PP Hacker","purchased":true,"ppe_paid":10}]',
    JSON.stringify(pp.abilities));
  check('and the I.S.P., full', pp.isp_max === 27 && pp.isp_current === 27, JSON.stringify([pp.isp_max, pp.isp_current]));
  check('and the skill steps', pp.skills?.[0]?.pct === 50 && pp.skills?.[0]?.ppe_bonus === 10, JSON.stringify(pp.skills));
  check('and the save, on top of what was rolled', pp.rolled_bonuses?.saves?.spell_magic === 3, JSON.stringify(pp.rolled_bonuses));
  check('21 P.P.E. is spent out of the base and the maximum stays what was rolled',
    pp.ppe_max === 30 && pp.ppe_base_spent === 21 && pp.ppe_current === 9, JSON.stringify([pp.ppe_max, pp.ppe_base_spent, pp.ppe_current]));

  for (const [why, rule, more] of [
    ['an over-spend', 'ppe_purchase_overspent', { ppe_purchases: [{ kind: 'isp', name: 'I.S.P.', count: 23 }] }],
    ['a power marked as bought and not paid for', 'ppe_purchase_unpaid',
      { powers: [{ type: 'psionic', name: 'Mind Block', purchased: true }] }],
  ]) {
    const r = await ppMade('pp-probe', more);
    check(`the create endpoint refuses ${why} (${rule})`,
      r.status === 422 && (r.body?.violations || []).some((v) => v.rule === rule), JSON.stringify(r.body).slice(0, 400));
  }
  const ppNone = await ppMade('pp-plain');
  const plain = await ppRead(ppNone);
  check('a class with no price list stores what it was sent', ppNone.status === 201
    && plain.ppe_max === 30 && plain.ppe_current === 30 && !plain.ppe_base_spent && plain.isp_max === 15 && plain.isp_current === 15
    && plain.powers?.length === 1 && JSON.stringify(plain.abilities) === '[]' && plain.skills?.[0]?.pct === 40
    && !('ppe_bonus' in plain.skills[0]) && JSON.stringify(plain.rolled_bonuses) === '{"saves":{"spell_magic":1}}',
    JSON.stringify([ppNone.body, plain]).slice(0, 600));
  const ppSold = await ppMade('pp-plain', { ppe_purchases: [{ kind: 'isp', name: 'I.S.P.' }] });
  check('and sells nothing', ppSold.status === 422
    && (ppSold.body?.violations || []).some((v) => v.rule === 'ppe_purchase_unknown'), JSON.stringify(ppSold.body).slice(0, 300));

  // I.S.P. made from the P.P.E. total (plan sys-17 row 11; BTS pp.66-72): 2 x 30
  // rolled, 12 bought on top, and the level adds 10 to both numbers.
  const ppMade2 = await ppMade('pp-derived', { pools: { hp: 20, sdc: 20, ppe: 30, isp: 60 },
    ppe_purchases: [{ kind: 'isp', name: 'I.S.P.', count: 3 }] });
  const derived = await ppRead(ppMade2);
  check('I.S.P. made from the P.P.E. total is stored with what was bought on top', ppMade2.status === 201
    && derived.isp_max === 72 && derived.ppe_max === 30 && derived.ppe_base_spent === 3, JSON.stringify(ppMade2.body).slice(0, 300));
  const ppXp = await api('POST', `/characters/${derived.id}/xp`, { total: 2500 });
  const ppProp = ppXp.body?.proposal;
  check('its level-up proposes per_level', ppProp?.pools?.isp_max?.to - 72 === 10 * (ppProp?.to_level - 1),
    JSON.stringify(ppXp.body).slice(0, 300));
  const ppLvl = await api('POST', `/characters/${derived.id}/level-confirm`, { to_level: ppProp?.to_level, picks: [],
    pools: { isp_max: ppProp?.pools?.isp_max?.to } });
  const ppAfter = await ppRead(ppMade2);
  check('and confirming it raises both I.S.P. numbers', ppLvl.status === 200 && ppAfter.isp_max > 72
    && ppAfter.isp_max === ppProp.pools.isp_max.to && ppAfter.isp_current === ppAfter.isp_max,
    JSON.stringify([ppLvl.body, ppAfter.isp_max, ppAfter.isp_current]).slice(0, 300));

  const ppClean = join(state, 'ppe-purchases-clean.sql');
  writeFileSync(ppClean, "UPDATE imported_classes SET status = 'draft' WHERE class_id IN ('pp-probe', 'pp-plain', 'pp-derived');\n", 'utf8');
  const ppCleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', ppClean]);
  check('and the P.P.E. purchase fixtures are unpublished again', ppCleaned.status === 0, cleanErr(ppCleaned.stderr || ''));
}

// ── Starting invocations that are rolled (plan sys-17 row 13; BTS pp.99-100) ──
//
// A class's `magic.spells_starting_dice` rolls the picks per spell level
// (js/starting-invocations.js). The request sends what came up in `spell_rolls`
// and a `form` on each spell. The endpoint judges both and stores the form only.
{
  const BTS = 'beyond-the-supernatural';
  const siMd = (id, magic) => ['---', `id: ${id}`, `name: ${id}`, `system: ${BTS}`, 'source_book: fixture',
    'category: occ', 'tags: []', 'ppe_base: "2d6+20"', 'skills:', '  occ_skills:', '    - { name: "Computer Operation", bonus: 0 }',
    'magic:', '  type: "arcane"', ...magic, '  spells_per_level: 0',
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const siFixture = join(state, 'starting-invocations-fixture.sql');
  writeFileSync(siFixture, [
    ['si-rolled', ['  spells_starting_dice: { levels: { 1: "1d4", 2: "1d4" }, both: "1d4" }']],
    ['si-counted', ['  spells_starting: 2', '  spell_levels_allowed: [1, 2]']],
    ['si-retold', ['  spells_starting: 2', '  spell_levels_allowed: [1, 2]', `  spell_traditions_allowed: ["${BTS}"]`]],
  ].map(([id, magic]) => 'INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) '
    + `VALUES ('${id}', '${id}', '${BTS}', 'published', '${siMd(id, magic).replace(/'/g, "''")}', 'regression', datetime('now'));\n`).join(''), 'utf8');
  const siSeeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', siFixture]);
  check('the three starting-invocation fixture classes are seeded', siSeeded.status === 0,
    cleanErr(siSeeded.stderr || siSeeded.stdout || ''));
  const siCamp = await api('POST', '/campaigns', { name: 'Regression Starting Invocations', system: BTS });
  const siSpell = (name, level, form) => ({ type: 'spell', name, level, cost: 1, ...(form ? { form } : {}) });
  const siPicks = [siSpell('Blinding Flash', 1, 'spell'), siSpell('Globe of Daylight', 1, 'ritual'),
    siSpell('Climb', 2, 'spell'), siSpell('Sense Magic', 1, 'both')];
  const siRoll = { levels: { 1: 2, 2: 1 }, both: 1 };
  const siMake = (classId, powers, more = {}) => api('POST', '/characters', {
    campaign_id: siCamp.body?.id ?? siCamp.body?.campaign?.id, name: 'Caster', class_id: classId,
    attributes: attrs, skills: [{ name: 'Computer Operation', type: 'occ', pct: 40, per_level: 5 }], abilities: [],
    powers, pools: { hp: 20, sdc: 20, ppe: 30 }, ...more });
  const siForms = async (r) => JSON.stringify(((await api('GET', `/characters/${r.body?.id}`)).body?.character?.powers || [])
    .map((p) => [p.name, p.form]));

  const siGood = await siMake('si-rolled', siPicks, { spell_rolls: siRoll });
  check('a character who rolled its starting invocations is created', siGood.status === 201, JSON.stringify(siGood.body).slice(0, 400));
  const siStored = await siForms(siGood);
  check('and each is stored in the form it is known in',
    siStored === JSON.stringify(siPicks.map((p) => [p.name, p.form])), siStored);

  for (const [why, rule, powers, spellRolls] of [
    ['a roll the dice cannot make', 'spell_rolls', siPicks, { ...siRoll, both: 5 }],
    ['no roll at all', 'spell_rolls', siPicks, undefined],
    ['more of a spell level than was rolled', 'spell_level_count', siPicks, { ...siRoll, levels: { 1: 1, 2: 2 } }],
    ['an invocation with no form', 'spell_form', [siSpell('Blinding Flash', 1), ...siPicks.slice(1)], siRoll],
  ]) {
    const r = await siMake('si-rolled', powers, spellRolls ? { spell_rolls: spellRolls } : {});
    check(`the create endpoint refuses ${why} (${rule})`,
      r.status === 422 && (r.body?.violations || []).some((v) => v.rule === rule), JSON.stringify(r.body).slice(0, 400));
  }

  const siCounted = await siMake('si-counted', [siSpell('Blinding Flash', 1), siSpell('Climb', 2)]);
  const siPlain = await siForms(siCounted);
  check('a caster whose picks are counted stores no form', siCounted.status === 201
    && siPlain === '[["Blinding Flash",null],["Climb",null]]' , JSON.stringify([siCounted.body, siPlain]).slice(0, 400));

  // A spell this game retells is picked as the retelling only (retoldSpells in
  // js/leveling.js; the pickers are run by checks/spell-retellings.mjs). The pair
  // is the book's own, read off /catalogs, which must carry the link.
  const siRetelling = catalogs.body.spells.find((s) => s.system === BTS && s.same_spell_as && s.level <= 2
    && catalogs.body.spells.some((h) => h.name === s.same_spell_as && !h.system && h.level <= 2));
  check('/catalogs carries a retelling and the row it retells', !!siRetelling);
  if (siRetelling) {
    const siHeld = await siMake('si-retold', [siSpell(siRetelling.same_spell_as, siRetelling.level)]);
    check('the create endpoint refuses the held row of a spell its game retells', siHeld.status === 422
      && siHeld.body?.violations?.some((v) => v.rule === 'power_retold'), JSON.stringify(siHeld.body).slice(0, 400));
    const siOwn = await siMake('si-retold', [siSpell(siRetelling.name, siRetelling.level)]);
    check('and accepts the retelling', siOwn.status === 201, JSON.stringify(siOwn.body).slice(0, 400));
    const siGeneral = await siMake('si-counted', [siSpell(siRetelling.same_spell_as, siRetelling.level)]);
    check('and a class that cannot reach the retelling keeps the held row', siGeneral.status === 201,
      JSON.stringify(siGeneral.body).slice(0, 400));
  }

  const siClean = join(state, 'starting-invocations-clean.sql');
  writeFileSync(siClean, "UPDATE imported_classes SET status = 'draft' WHERE class_id IN ('si-rolled', 'si-counted', 'si-retold');\n", 'utf8');
  const siCleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', siClean]);
  check('and the starting-invocation fixtures are unpublished again', siCleaned.status === 0, cleanErr(siCleaned.stderr || ''));
}
}
