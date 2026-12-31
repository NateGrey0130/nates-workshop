// What a rolled or chosen ability does to the numbers: attribute dice, a pool
// base, a reduction, a Horror Factor.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateCharacter } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { composeClass } from '../../js/compose.js';
import { rollPoolFormula, poolFormulaBounds, diceBonusBounds, evalDiceBonus, isAttributeExpr }
  from '../../js/dice.js';
import { abilityGroupCounts, abilityGroupIndexFor, abilityRollBands, applyAbilities, isDiceBonus,
         isSignedDiceBonus, parseClassMarkdown, rollAbilityTable, abilityRollLimit,
         abilityGroupOwed }
  from '../../js/parser.js';
import { appDir, check, section, appPath, wantSection } from '../harness.mjs';

const SECTIONS = [
  'A table rolled more than once, and a row that sets attribute dice (BOOK-INGEST-AUDIT F120)',
  'A pool base carried by a chosen option (BOOK-INGEST-AUDIT F128)',
  'Reductions on dice, and a Horror Factor from a chosen ability (BOOK-INGEST-AUDIT F119)',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

// js/derive.js is a classic script, so it is evaluated against a stand-in global.
const deriveWindow = {};
new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(deriveWindow, deriveWindow);
const derive = deriveWindow.derive;

section('A table rolled more than once, and a row that sets attribute dice (BOOK-INGEST-AUDIT F120)');
{
  const LF = String.fromCharCode(10);
  const mk = (...lines) => parseClassMarkdown(
    ['---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', 'category: rcc', 'tags: []',
     ...lines, '---', '', '## Lore', '', 'x', ''].join(LF));
  const ROWS = ['  - { name: "Odd (01-40): Extra Eyes", description: "x", bonuses: { attributes: { PB: "-1d4" } } }',
    '  - { name: "Odd (41-70): Bronze Skin", description: "x", attribute_dice: { PB: "2d4" } }',
    '  - { name: "Odd (71-90): Horns", description: "x" }',
    '  - { name: "Odd (91-00): Tail", description: "x" }',
    '  - { name: "Odd (91-00): Wings", description: "x" }'];
  const FROM = '["Odd (01-40): Extra Eyes", "Odd (41-70): Bronze Skin", "Odd (71-90): Horns", "Odd (91-00): Tail", "Odd (91-00): Wings"]';
  const table = (rolls) => mk('attribute_dice: { PB: "3d6", Spd: "4d6" }', 'special_abilities:', ...ROWS,
    `  - { rolls: ${rolls}, from: ${FROM} }`);

  // `rolls` STANDS WHERE `choose` WOULD, and the parser fills `choose` in with
  // the most the group can hold, so every reader of a group's limit is right
  // without knowing the key exists.
  const two = table('2');
  const dice = table('"1d4"');
  const group = (c) => c.data.special_abilities.find((e) => e.rolls !== undefined);
  check('a group may state how many times its table is rolled, as a number or as dice',
    two.ok && dice.ok, [...two.errors, ...dice.errors].join('; '));
  check('the parser fills choose with the most the group can hold: the number, or the dice ceiling',
    group(two).choose === 2 && group(dice).choose === 4
    && abilityRollLimit(2) === 2 && abilityRollLimit('1d4') === 4 && abilityRollLimit('2d4+1') === 9);
  check('so the per-group count and the offered list see an ordinary group',
    String(abilityGroupCounts(dice.data, ['Odd (71-90): Horns', 'Odd (91-00): Tail'])) === '2'
    && abilityGroupIndexFor(dice.data, 'Odd (71-90): Horns') === 0);
  check('rolls and choose that disagree are an error; that agree, fine',
    !mk('special_abilities:', ...ROWS, `  - { rolls: 2, choose: 3, from: ${FROM} }`).ok
    && mk('special_abilities:', ...ROWS, `  - { rolls: 2, choose: 2, from: ${FROM} }`).ok);
  check('rolls must be a whole number of 1 or more, or unsigned dice',
    [0, -1, '"lots"', '"-1d4"', 1.5].every((r) => !table(String(r)).ok));
  check('a rolls group needs band-named options covering 01-00, since a table with a hole cannot be rolled',
    !mk('special_abilities:', '  - { name: "A", description: "x" }', '  - { name: "B", description: "x" }',
      '  - { rolls: 2, from: ["A", "B"] }').ok
    && !mk('special_abilities:', '  - { name: "K (01-50): A", description: "x" }',
      '  - { name: "K (61-00): B", description: "x" }',
      '  - { rolls: 2, from: ["K (01-50): A", "K (61-00): B"] }').ok);
  check('a count that can outrun the table is warned about, not refused',
    mk('special_abilities:', '  - { name: "K (01-50): A", description: "x" }',
      '  - { name: "K (51-00): B", description: "x" }',
      '  - { rolls: "1d4", from: ["K (01-50): A", "K (51-00): B"] }').warnings
      .some((w) => w.includes('more results than the table has rows')));

  // WHAT THE RACE STEP WAITS FOR. The rolled count is not stored, so a dice
  // table owes only the least its dice can come up; holding a player who
  // rolled 2 on 1D4 until four rows were held is what the filled-in choose did.
  check('a dice table owes its dice minimum, a counted table its count, a choose group its choose',
    abilityGroupOwed(group(dice)) === 1 && abilityGroupOwed(group(two)) === 2
    && abilityGroupOwed({ choose: 3, from: ['A', 'B', 'C'] }) === 3
    && abilityGroupOwed(table('"2d4"').data.special_abilities.find((e) => e.rolls)) === 2);
  check('every row of a rolls table needs a definition, or the server could not refuse a repeat',
    !mk('special_abilities:', '  - { name: "K (01-50): A", description: "x" }',
      '  - { rolls: 2, from: ["K (01-50): A", "K (51-00): B"] }').ok);

  // THE ROLL. The dice are passed in, so the walk is pinned exactly.
  check('a rolls group is a table the wizard may roll, whatever its count',
    Array.isArray(abilityRollBands(group(two))) && Array.isArray(abilityRollBands(group(dice))));
  check('and a plain choose-2 group is still not one',
    abilityRollBands({ choose: 2, from: ['K (01-50): A', 'K (51-00): B'] }) === null);
  const seq = (...n) => { let i = 0; return () => n[i++]; };
  const r1 = rollAbilityTable(group(dice), 3, seq(10, 20, 55, 80));
  check('each roll takes the row it lands on',
    String(r1.picks) === 'Odd (01-40): Extra Eyes,Odd (41-70): Bronze Skin,Odd (71-90): Horns');
  check('a roll that lands on a row already held is rolled again, and the log says so',
    r1.log.length === 4 && r1.log[1].roll === 20 && r1.log[1].taken === null);
  check('no row is ever taken twice', Array.from({ length: 200 }, () =>
    rollAbilityTable(group(dice), 4, () => 1 + Math.floor(Math.random() * 100)).picks)
    .every((picks) => new Set(picks).size === picks.length && picks.length >= 3));
  const full = rollAbilityTable(group(dice), 4, seq(1, 1, 50, 75, 1, 50, 95));
  check('and a band that prints two results is left to the player, not ruled on',
    String(full.picks) === 'Odd (01-40): Extra Eyes,Odd (41-70): Bronze Skin,Odd (71-90): Horns'
    && full.log[full.log.length - 1].taken === undefined
    && full.log[full.log.length - 1].names.length === 2);
  check('a count larger than the table stops when every band has been landed on',
    rollAbilityTable(group(dice), 99, () => 1 + Math.floor(Math.random() * 100)).log
      .filter((l) => l.taken !== null).length === 4);
  const twice = rollAbilityTable(group(dice), 4, seq(95, 95, 10, 50, 75));
  check('landing again on a band left to the player is a repeat, not a second result',
    twice.log[1].taken === null && twice.picks.length === 3);
  check('a count of zero, or a group that is not a table, rolls nothing',
    rollAbilityTable(group(dice), 0, seq(1)).picks.length === 0
    && rollAbilityTable({ choose: 2, from: ['A', 'B'] }, 2, seq(1, 2)).picks.length === 0);

  // THE SERVER holds the group to its ceiling and a row to one take; both are
  // the rules a choose group already had.
  const v = (abilities) => validateCharacter({ character: { level: 1 }, cls: dice.data, skills: [],
    attributes: {}, abilities, catalog: new Map() });
  const all = ['Odd (01-40): Extra Eyes', 'Odd (41-70): Bronze Skin', 'Odd (71-90): Horns', 'Odd (91-00): Tail'];
  check('the server allows up to the dice ceiling',
    !v(all).violations.some((x) => x.rule === 'ability_count'));
  check('and refuses one more',
    v([...all, 'Odd (91-00): Wings']).violations.some((x) => x.rule === 'ability_count'));
  check('and refuses a row taken twice',
    v(['Odd (71-90): Horns', 'Odd (71-90): Horns']).violations.some((x) => x.rule === 'ability_repeat'));

  // A ROW THAT PRINTS AN ATTRIBUTE'S DICE.
  check('an option may restate the dice an attribute is rolled on',
    applyAbilities(dice.data, ['Odd (41-70): Bronze Skin']).attribute_dice.PB === '2d4');
  check('only for the attributes it names',
    applyAbilities(dice.data, ['Odd (41-70): Bronze Skin']).attribute_dice.Spd === '4d6');
  check('and not when another row is held, nor on the class itself',
    applyAbilities(dice.data, ['Odd (71-90): Horns']).attribute_dice.PB === '3d6'
    && dice.data.attribute_dice.PB === '3d6');
  check('a class with no dice of its own takes the row\'s',
    applyAbilities({ special_abilities: dice.data.special_abilities }, ['Odd (41-70): Bronze Skin'])
      .attribute_dice?.PB === '2d4');
  check('the same table carries a reduction beside it, which is F119',
    applyAbilities(dice.data, ['Odd (01-40): Extra Eyes']).bonuses.attributes.PB === '-1d4');
  check('the dice must be the class\'s own grammar, on a real attribute',
    !mk('special_abilities:', '  - { name: "K (01-50): A", attribute_dice: { PB: "lots" } }',
      '  - { name: "K (51-00): B" }', '  - { choose: 1, from: ["K (01-50): A", "K (51-00): B"] }').ok
    && !mk('special_abilities:', '  - { name: "K (01-50): A", attribute_dice: { Luck: "3d6" } }',
      '  - { name: "K (51-00): B" }', '  - { choose: 1, from: ["K (01-50): A", "K (51-00): B"] }').ok
    && mk('special_abilities:', '  - { name: "K (01-50): A", attribute_dice: { PB: "N/A", PS: "30" } }',
      '  - { name: "K (51-00): B" }', '  - { choose: 1, from: ["K (01-50): A", "K (51-00): B"] }').ok);
  check('attribute_dice on an ability nobody is offered is warned about',
    mk('special_abilities:', '  - { name: "Loose", attribute_dice: { PB: "2d4" } }').warnings
      .some((w) => w.includes('states attribute_dice but is not offered')));
  // The server's attribute ceiling reads the composed class, so a row's dice
  // are what a stored attribute is held to.
  const withRow = applyAbilities(dice.data, ['Odd (41-70): Bronze Skin']);
  const ceil = (cls, PB) => validateCharacter({ character: { level: 1 }, cls, skills: [],
    attributes: { IQ: 10, ME: 10, MA: 10, PS: 10, PP: 10, PE: 10, PB, Spd: 10 },
    abilities: ['Odd (41-70): Bronze Skin'], catalog: new Map() });
  const flagged = (res) => [...res.violations, ...res.warnings]
    .some((x) => /attribute/.test(x.rule || '') && (x.attribute === 'PB' || x.attr === 'PB' || /P\.?B/.test(x.message || '')));
  check('the server holds the attribute to the row\'s dice, not the class\'s',
    flagged(ceil(withRow, 14)) && !flagged(ceil(withRow, 8)) && !flagged(ceil(dice.data, 14)));

  // The wizard and the NPC generator are pinned by source: both roll through
  // the one walk, and a changed pick clears an attribute whose dice it moved.
  const appSrc = readFileSync(appPath('app.js'), 'utf8');
  check('the wizard rolls a rolls group through rollAbilityTable',
    /if \(group\.rolls !== undefined\) \{[\s\S]{0,400}rollAbilityTable\(group, count/.test(appSrc));
  check('and clears an attribute whose dice a pick restated, on confirming the race',
    /function confirmRace\(\) \{[\s\S]{0,700}const dice = S\.cls\?\.attribute_dice;\s+recompose\(\);\s+clearAttrsWhoseDiceChanged\(dice\);/.test(appSrc));
  const npcSrc = readFileSync(join(appDir, 'js', 'npc-generate.js'), 'utf8');
  check('the NPC generator rolls such a table rather than shuffling it',
    /if \(g\.rolls !== undefined\) \{[\s\S]{0,300}rollAbilityTable\(g, count/.test(npcSrc));
}

section('A pool base carried by a chosen option (BOOK-INGEST-AUDIT F128)');
{
  const P = await import('../../js/parser.js');
  const { generateNpc } = await import('../../js/npc-generate.js');
  const LF = String.fromCharCode(10);
  const mk = (...lines) => parseClassMarkdown(
    ['---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', 'category: rcc', 'tags: []',
     'men_of_arms: false', ...lines, '---', '', '## Lore', '', 'x', ''].join(LF));
  const FLESH = 'Body (01-50): Flesh';
  const MDC = 'Body (51-80): M.D.C. Being';
  const TOUGH = 'Body (81-00): Tough';
  const ROWS = ['special_abilities:',
    `  - { name: "${FLESH}", description: "x" }`,
    `  - { name: "${MDC}", description: "x", mdc_base: "2d4x10" }`,
    `  - { name: "${TOUGH}", description: "x", sdc_base: "4d6", hit_points_base: "P.E. x2 + 1d6 per level" }`,
    `  - { choose: 1, from: ["${FLESH}", "${MDC}", "${TOUGH}"] }`];
  const fx = mk(...ROWS);
  check('an option may state a pool base, and the class still parses', fx.ok, fx.errors.join('; '));
  const attrs = { IQ: 10, ME: 10, MA: 10, PS: 10, PP: 10, PE: 10, PB: 10, Spd: 10 };
  const compose = (cls, ...abilities) => composeClass({ rcc: cls, character: { abilities } });

  // THE DEFECT: the base was null, so the roll was null whatever the row added.
  const held = compose(fx.data, MDC);
  check('the composed class has the base the held option states', held.mdc_base === '2d4x10',
    String(held.mdc_base));
  const rolls = Array.from({ length: 200 }, () => rollPoolFormula(held.mdc_base, attrs, held.bonuses?.pools?.mdc));
  check('the pool rolls a number, inside the formula\'s range',
    rolls.every((n) => Number.isInteger(n) && n >= 20 && n <= 80), JSON.stringify(rolls.slice(0, 5)));
  check('and the bounds agree with the roll',
    JSON.stringify(poolFormulaBounds(held.mdc_base, attrs, held.bonuses?.pools?.mdc)) === '{"min":20,"max":80}');
  check('an M.D.C. being by its option has no hit points and no S.D.C., core ones included',
    held.hit_points_base == null && held.sdc_base == null,
    JSON.stringify([held.hit_points_base, held.sdc_base]));
  check('the option is still recorded as held', held.abilities_taken?.[0]?.name === MDC);

  // OPT-IN: nothing moves for a character who does not hold the row.
  const none = compose(fx.data);
  const other = compose(fx.data, FLESH);
  check('with no pick, or another row, the class keeps the core pools and no M.D.C.',
    [none, other].every((c) => c.mdc_base == null && c.hit_points_base === 'P.E. + 1D6 per level'
      && c.sdc_base === '1D6'));
  check('a class with no such option is returned as the same object',
    P.applyAbilityPoolBases(fx.data, [FLESH]) === fx.data && P.applyAbilityPoolBases(fx.data, []) === fx.data
    && P.applyAbilityPoolBases(fx.data, ['Nothing Defines This']) === fx.data);
  check('and the fold never writes to the class it was handed',
    P.applyAbilityPoolBases(fx.data, [MDC]) !== fx.data && fx.data.mdc_base === undefined);

  // THE OTHER TWO KEYS, and Nate's ruling that an option's base REPLACES.
  const tough = compose(fx.data, TOUGH);
  check('sdc_base and hit_points_base ride an option the same way',
    tough.sdc_base === '4d6' && tough.hit_points_base === 'P.E. x2 + 1d6 per level' && tough.mdc_base == null);
  const stated = mk('mdc_base: "10"', 'sdc_base: "20"', ...ROWS);
  check('an option\'s base replaces a base the class states',
    compose(stated.data, MDC).mdc_base === '2d4x10' && compose(stated.data, TOUGH).sdc_base === '4d6'
    && compose(stated.data).mdc_base === '10' && compose(stated.data).sdc_base === '20');

  // "EXACTLY AS A CLASS-LEVEL mdc_base DOES" (Nate's ruling), measured against
  // the class that states it: the same three pools, alone and under an
  // occupation that brings hit points and S.D.C. of its own.
  const occ = { id: 'o', name: 'O', system: 'rifts', category: 'occ', men_of_arms: true,
    hit_points_base: 'P.E. + 2d6 per level', sdc_base: '5d6' };
  const pools = (c) => JSON.stringify([c.mdc_base, c.hit_points_base, c.sdc_base]);
  const classLevel = { ...fx.data, mdc_base: '2d4x10' };
  check('alone, the option composes to the pools a class stating the base composes to',
    pools(held) === pools(composeClass({ rcc: classLevel })));
  const paired = composeClass({ rcc: fx.data, occ, character: { abilities: [MDC] } });
  check('and under an occupation too: its hit points do not sneak in',
    pools(paired) === pools(composeClass({ rcc: classLevel, occ })) && paired.hit_points_base == null,
    pools(paired));
  check('an occupation\'s option yields to a race that states the pool, as the occupation\'s own base does',
    composeClass({ rcc: { id: 'r', name: 'R', system: 'rifts', category: 'rcc', mdc_base: '1d4x100' },
      occ: { ...fx.data, category: 'occ' }, character: { abilities: [MDC] } }).mdc_base === '1d4x100');

  // The wizard clears pools it has already rolled when such a row is swapped.
  const def = (name) => fx.data.special_abilities.find((e) => e.name === name);
  check('swapping a row that states a base clears the rolled pools',
    P.abilityTouchesPool(def(MDC)) && P.abilityTouchesPool(def(TOUGH)) && !P.abilityTouchesPool(def(FLESH)));

  // THE VALIDATOR.
  const row = (extra) => mk('special_abilities:', `  - { name: "K (01-50): A", ${extra} }`,
    '  - { name: "K (51-00): B" }', '  - { choose: 1, from: ["K (01-50): A", "K (51-00): B"] }');
  check('a base the pools cannot read is an error, on each of the three keys',
    ['mdc_base', 'sdc_base', 'hit_points_base'].every((k) => !row(`${k}: "lots"`).ok
      && row(`${k}: "lots"`).errors.some((e) => e.includes(`K (01-50): A.${k} is not a formula`)))
    && !row('mdc_base: { dice: "2d4" }').ok);
  check('a number, dice, and an attribute formula all pass',
    row('mdc_base: 40').ok && row('mdc_base: "1d6x10"').ok && row('hit_points_base: "P.E. + 1d6 per level"').ok);
  check('a base on an ability nobody is offered is warned about',
    mk('special_abilities:', '  - { name: "Loose", mdc_base: "2d4x10" }').warnings
      .some((w) => w.includes('states mdc_base but is not offered')));
  check('and so is the conversion flag beside a base, which the base beats',
    row('mdc_base: "2d4x10", mdc_from_hp_sdc: true').warnings.some((w) => w.includes('the flag does nothing')));

  // THE READERS OF THE COMPOSED BASE, run rather than read. The wizard's own
  // call (app.js computePools, through leveling.js rollStartingPools) is the
  // rollPoolFormula line above.
  const findings = (mdc) => validateCharacter({ character: { level: 1 }, cls: held, skills: [],
    attributes: attrs, abilities: [MDC], pools: { hp_max: null, sdc_max: null, mdc_max: mdc },
    catalog: new Map(), enforcePools: true }).violations.filter((x) => x.rule === 'pool_out_of_range');
  check('the server holds a stored M.D.C. to the option\'s formula, and the empty pools raise nothing',
    findings(50).length === 0 && findings(500).some((x) => x.field === 'mdc_max' && x.max === 80),
    JSON.stringify([findings(50), findings(500)]));
  const world = {};
  new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(world, world);
  const npc = generateNpc({ cls: { ...held, skills: { occ_skills: [], secondary_skills: { count: 0 } } },
    level: 1, catalog: [], derive: world.derive, system: 'rifts',
    chosen: { mos: null, abilities: [MDC], totem: null } });
  check('the NPC generator rolls the option\'s M.D.C. and no hit points or S.D.C.',
    npc.pools.mdc >= 20 && npc.pools.mdc <= 80 && npc.pools.hp == null && npc.pools.sdc == null,
    JSON.stringify(npc.pools));
}

section('Reductions on dice, and a Horror Factor from a chosen ability (BOOK-INGEST-AUDIT F119)');
{
  const LF = String.fromCharCode(10);
  const mk = (...lines) => parseClassMarkdown(
    ['---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', 'category: rcc', 'tags: []',
     ...lines, '---', '', '## Lore', '', 'x', ''].join(LF));

  // A REDUCTION IS A BONUS WITH A MINUS. "Reduce M.E. by 1D6" was prose,
  // because a dice bonus had to start with a digit.
  const red = mk('bonuses:', '  attributes: { ME: "-1d6", PS: "2d6" }',
    '  combat: { initiative: "-1d4" }', '  pools: { sdc: "-2d4x10" }');
  check('a dice bonus may carry a leading minus, in attributes, combat and pools',
    red.ok && red.errors.length === 0, red.errors.join('; '));
  check('a leading plus is still refused, as it always was',
    !mk('bonuses:', '  attributes: { ME: "+1d6" }').ok);
  check('the unsigned predicate is untouched, so a quantity and a catalog dice field stay amounts',
    isDiceBonus('-1d6') === false && isSignedDiceBonus('-1d6') === true && isSignedDiceBonus('1d6') === true
    && !mk('equipment_starting:', '  - { item_id: "x", qty: "-1d6" }').ok);
  check('nor does the sign reach attribute dice: nothing is rolled on -3d6',
    isAttributeExpr('-3d6') === false);

  // Rolled and bounded the right way round. Pinning every die to its floor
  // gives a negative term its CEILING, which is what the bounds used to do.
  const rolls = Array.from({ length: 200 }, () => evalDiceBonus('-1d6'));
  check('a reduction rolls negative, inside its dice',
    rolls.every((v) => Number.isInteger(v) && v <= -1 && v >= -6) && rolls.some((v) => v < -1));
  check('and an ordinary bonus rolls as it did',
    Array.from({ length: 50 }, () => evalDiceBonus('2d6')).every((v) => v >= 2 && v <= 12));
  check('its bounds run from the most it can take to the least',
    JSON.stringify(diceBonusBounds('-1d6')) === '{"min":-6,"max":-1}'
    && JSON.stringify(diceBonusBounds('-2d4x10')) === '{"min":-80,"max":-20}'
    && JSON.stringify(diceBonusBounds('2d6')) === '{"min":2,"max":12}');
  check('a pool with a reduction is bounded the same way, alone and in a composed list',
    JSON.stringify(poolFormulaBounds(20, {}, '-1d6')) === '{"min":14,"max":19}'
    && JSON.stringify(poolFormulaBounds(20, {}, ['1d4', '-1d6', 3])) === '{"min":18,"max":26}');
  check('and rolls inside those bounds',
    Array.from({ length: 200 }, () => rollPoolFormula(20, {}, '-1d6')).every((v) => v >= 14 && v <= 19));
  // The wizard collects the dice by group and stores what they rolled; the
  // fold then counts the stored number, whatever its sign.
  check('the reduction is collected for rolling like any dice bonus',
    derive.diceBonuses(red.data).ME === '-1d6'
    && derive.diceBonusesByGroup(red.data).combat.initiative === '-1d4');
  check('and its stored roll lowers the attribute',
    derive.classBonuses(red.data, 1, { attributes: { ME: -4, PS: 7 }, combat: { initiative: -2 }, saves: {} })
      .attributes.ME === -4
    && derive.effective({ ME: 12 }, { attributes: { ME: -4 } }).ME === 8);

  // THE HORROR FACTOR A CHOSEN ABILITY CARRIES. Display-only, like the class's.
  const hf = mk('horror_factor: 9', 'special_abilities:',
    '  - { name: "Jaguar", description: "x" }',
    '  - { name: "Lion", description: "x", horror_factor: 10, bonuses: { attributes: { IQ: "-1d4" } } }',
    '  - { name: "Boar Head", description: "x", horror_factor_bonus: 2 }',
    '  - { name: "Rotting Skull", description: "x", horror_factor_bonus: 4 }',
    '  - { choose: 1, from: ["Jaguar", "Lion"] }',
    '  - { choose: 1, from: ["Boar Head", "Rotting Skull"] }');
  check('an option may restate the Horror Factor or add to it', hf.ok && hf.warnings.length === 0,
    [...hf.errors, ...hf.warnings].join('; '));
  check('unpicked, or on an option that states none, the class keeps its own',
    applyAbilities(hf.data, []).horror_factor === 9
    && applyAbilities(hf.data, ['Jaguar']).horror_factor === 9);
  check('a held option that restates it replaces it',
    applyAbilities(hf.data, ['Lion']).horror_factor === 10);
  check('a held option that adds to it is added, and two are summed',
    applyAbilities(hf.data, ['Boar Head']).horror_factor === 11
    && applyAbilities(hf.data, ['Boar Head', 'Rotting Skull']).horror_factor === 15);
  check('the bonus lands on the restated figure, in either pick order',
    applyAbilities(hf.data, ['Lion', 'Boar Head']).horror_factor === 12
    && applyAbilities(hf.data, ['Boar Head', 'Lion']).horror_factor === 12);
  check('onto a phrase it is appended as written rather than guessed at',
    applyAbilities({ ...hf.data, horror_factor: '10+1D4' }, ['Boar Head']).horror_factor === '10+1D4 +2');
  check('with no factor on the class the bonus is the factor',
    applyAbilities({ ...hf.data, horror_factor: undefined }, ['Boar Head']).horror_factor === 2);
  check('the class object is not mutated', hf.data.horror_factor === 9);
  check('the same pick carries its reduction, so one option holds both halves of F119',
    applyAbilities(hf.data, ['Lion']).bonuses.attributes.IQ === '-1d4');
  check('a bonus of zero, or one that is not a whole number, is an error',
    !mk('special_abilities:', '  - { name: "A", horror_factor_bonus: 0 }', '  - { choose: 1, from: ["A"] }').ok
    && !mk('special_abilities:', '  - { name: "A", horror_factor_bonus: "lots" }', '  - { choose: 1, from: ["A"] }').ok);
  check('a Horror Factor on an ability nobody is offered is warned about, since nothing applies it',
    mk('special_abilities:', '  - { name: "Loose", horror_factor: 12 }').warnings
      .some((w) => w.includes('states a Horror Factor but is not offered')));
  // The sheet reads cls.horror_factor off the composed class, and the picker
  // prints a tag per option; both are pinned by their source, not a render.
  const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet still reads the composed class for the card',
    sheetSrc.includes('C.cls?.horror_factor'));
  const appSrc = readFileSync(appPath('app.js'), 'utf8');
  check('and the picker shows what an option does to it',
    appSrc.includes('def?.horror_factor != null') && appSrc.includes('def?.horror_factor_bonus'));
  check('the wizard rolls a bonus through the signed evaluator',
    /typeof d === 'number' \? d : evalDiceBonus\(d\)/.test(appSrc));
}
}
