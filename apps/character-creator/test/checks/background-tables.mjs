// The character background tables.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { abilityPickEffects } from '../../../../functions/api/character-creator/_lib/ability-picks.js';
import { DRAFT_KEYS } from '../../js/wizard-state.js';
import { appDir, check, section, appPath, wantSection } from '../harness.mjs';

const SECTIONS = [
  'Background tables',
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- 1c28. Character background tables ----------
// p.32-33. Nine percentile tables, all optional, nothing derived from them.
// Below them, the two additions another game's tables need: a system tag and
// a result that grants bonuses.
section('Background tables');
{
  // rules.js is a classic script, loaded by evaluating it against a stand-in
  // global — the same way [1c20] does, since that one is block-scoped.
  const bgGlobal = {};
  new Function('globalThis', readFileSync(join(appDir, 'js', 'rules.js'), 'utf8'))
    .call(bgGlobal, bgGlobal);
  const R = bgGlobal.rules;
  // The nine p.32-33 tables are the untagged ones. A game's own tables carry
  // `systems` and are pinned in their own module (checks/dead-reign-tables.mjs).
  const allKeys = Object.keys(R.BACKGROUND_TABLES);
  const keys = allKeys.filter((k) => !R.BACKGROUND_TABLES[k].systems);
  check('all nine tables are present', keys.length === 9, keys.join(', '));

  // A gap or an overlap means some roll silently returns nothing, or two
  // entries claim the same number. Both are transcription errors.
  check('every table covers 01-00 exactly', (() => {
    const bad = [];
    for (const k of allKeys) {
      const rows = R.BACKGROUND_TABLES[k].rows;
      if (rows[rows.length - 1][0] !== 100) bad.push(`${k} ends at ${rows[rows.length - 1][0]}`);
      if (!rows.every((r, i) => i === 0 || r[0] > rows[i - 1][0])) bad.push(`${k} not ascending`);
      for (let n = 1; n <= 100; n++) if (R.backgroundResult(k, n) == null) { bad.push(`${k} has no entry for ${n}`); break; }
    }
    return bad.length === 0;
  })());

  // Spot-checks against the printed ranges.
  check('birth order reads as printed',
    R.backgroundResult('birth_order', 1) === 'First Born'
    && R.backgroundResult('birth_order', 25) === 'First Born'
    && R.backgroundResult('birth_order', 26) === 'Second Born'
    && R.backgroundResult('birth_order', 100) === 'Illegitimate');
  check('weight reads as printed',
    R.backgroundResult('weight', 31) === 'Average' && R.backgroundResult('weight', 90) === 'Obese; very overweight');
  check('height reads as printed',
    R.backgroundResult('height', 30) === 'Short' && R.backgroundResult('height', 71) === 'Tall');
  check('land of origin reads as printed',
    R.backgroundResult('land_of_origin', 43) === 'Old Kingdom (mountains or lowlands)'
    && R.backgroundResult('land_of_origin', 100) === 'Other world, dimension or time');
  // The book's own oddity: Fourth Born is followed by Sixth Born.
  check('the birth order table keeps the book\'s missing fifth',
    R.backgroundResult('birth_order', 60) === 'Sixth Born');

  check('a roll outside 01-00 returns nothing', (() => (
    R.backgroundResult('age', 0) === null && R.backgroundResult('age', 101) === null
    && R.backgroundResult('age', 'x') === null
  ))());
  check('an unknown table returns nothing',
    R.backgroundResult('favourite_colour', 50) === null && R.rollBackground('favourite_colour') === null);

  // A table can belong to one game, and a result can grant real bonuses
  // (Dead Reign p.161-163). The nine above carry neither, so each rule is
  // exercised on a fixture table added for the check and removed after it.
  check('the nine untagged tables are offered in every system, as they always were',
    ['palladium-fantasy', 'rifts', 'dead-reign', 'splicers', undefined].every((sys) =>
      JSON.stringify(R.backgroundTablesFor(sys).filter((k) => !R.BACKGROUND_TABLES[k].systems)) === JSON.stringify(keys)));
  check('a system with no tables of its own is offered the nine and nothing else',
    ['palladium-fantasy', 'rifts', 'splicers', undefined].every((sys) =>
      JSON.stringify(R.backgroundTablesFor(sys)) === JSON.stringify(keys)));
  const stubDice = (expr) => (expr === '1D6+3' ? 7 : NaN);
  R.BACKGROUND_TABLES.__fixture = { label: 'Fixture', systems: ['dead-reign'],
    rows: [[50, 'Text only'],
           [100, 'Granting', { attributes: { PS: '1D6+3' }, combat: { strike: 2, dodge: 1 },
             saves: { magic: 1 }, skills: { count: 2 } }]] };
  try {
    check('a table tagged with a system is offered in that system',
      R.backgroundTablesFor('dead-reign').includes('__fixture'));
    check('and in no other',
      ['palladium-fantasy', 'rifts', 'splicers', undefined].every((sys) => !R.backgroundTablesFor(sys).includes('__fixture')));
    check('a result row\'s bonuses are rolled into numbers, attribute, combat and save only',
      JSON.stringify(R.rollBonusBlock(R.backgroundRow('__fixture', 80)[2], stubDice))
        === '{"attributes":{"PS":7},"combat":{"strike":2,"dodge":1},"saves":{"magic":1}}');
    check('a text-only row grants nothing',
      R.rollBonusBlock(R.backgroundRow('__fixture', 10)[2], stubDice) === null
      && keys.every((k) => R.rollBackground(k).bonuses === null));
    check('summed across tables, by key',
      JSON.stringify(R.sumBackgroundBonuses({ a: { combat: { strike: 2 } }, b: { combat: { strike: 1 }, saves: { magic: 1 } } }))
        === '{"attributes":{},"combat":{"strike":3},"saves":{"magic":1}}');
  } finally {
    delete R.BACKGROUND_TABLES.__fixture;
  }

  // derive sums the stored grant like a class bonus, whether or not the class
  // has bonuses of its own, and a character with no grant derives as before.
  const dGlobal = {};
  new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(dGlobal, dGlobal);
  const DB = dGlobal.derive;
  const bgChar = { attribute_bonuses: {}, rolled_bonuses: { combat: {}, saves: {},
    background: { attributes: { PS: 7 }, combat: { strike: 2 }, saves: { magic: 1 } } } };
  const plain = { attribute_bonuses: {}, rolled_bonuses: { combat: {}, saves: {} } };
  const classed = { bonuses: { combat: { strike: 1 } } };
  check('derive sums a background grant like a class bonus', (() => {
    const b = DB.classBonuses(classed, 1, DB.characterBonuses(bgChar));
    return b.combat.strike === 3 && b.attributes.PS === 7 && b.saves.magic === 1
      && DB.effective({ PS: 10 }, b).PS === 17;
  })());
  check('including on a class with no bonuses of its own',
    DB.classBonuses({}, 1, DB.characterBonuses(bgChar)).combat.strike === 2);
  check('and a character with no grant derives exactly as before',
    JSON.stringify(DB.classBonuses(classed, 1, DB.characterBonuses(plain)))
      === '{"attributes":{},"combat":{"strike":1},"saves":{},"attribute_minimums":{}}');

  // Stored with the character: the wizard's state keeps it across a draft, its
  // save sends it inside rolled_bonuses, a power pick writes the column back
  // with it, and the sheet gives a system's own tables fields (its save
  // rebuilds the bio from its inputs, so a result with no field is dropped).
  const bgApp = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('the wizard keeps what a table granted across a draft', DRAFT_KEYS.includes('bgBonuses'));
  check('and sums it into what it derives and saves',
    /background: rules\.sumBackgroundBonuses\(S\.bgBonuses\)/.test(bgApp)
    && /return \{ combat: rolled\.combat, saves: rolled\.saves, \.\.\.\(any \? \{ background: bg \} : \{\}\) \}/.test(bgApp)
    && /rolled_bonuses: rolledBonusesPayload\(rolled\), abilities/.test(bgApp));
  check('a roll keeps its grant and a typed result drops it',
    /if \(r\.bonuses\) S\.bgBonuses\[key\] = r\.bonuses; else delete S\.bgBonuses\[key\]/.test(bgApp)
    && /function setBio\(key, value\) \{[\s\S]{0,260}dropTypedGrant\(key\);/.test(bgApp)
    && /function dropTypedGrant\(key\) \{\s+if \(!S\.bgBonuses\?\.\[key\]\) return;\s+delete S\.bgBonuses\[key\];/.test(bgApp));
  check('the Details step offers only this system\'s tables',
    /rules\.backgroundTablesFor\(S\.system\)\.includes\(key\)/.test(bgApp)
    && /for \(const key of rules\.backgroundTablesFor\(S\.system\)\)/.test(bgApp));
  check('a power pick writes the grant back with the column', (() => {
    const fx = abilityPickEffects({ special_abilities: [{ name: 'Grit', bonuses: { combat: { strike: '1d4' } } }] },
      ['Grit'], bgChar, () => 3);
    return fx.rolled_bonuses?.combat?.strike === 3
      && JSON.stringify(fx.rolled_bonuses.background) === JSON.stringify(bgChar.rolled_bonuses.background);
  })());
  check('the sheet gives a system\'s own tables a field',
    /for \(const k of window\.rules\.backgroundTablesFor\(c\.campaign_system\)\)/.test(
      readFileSync(appPath('sheet.js'), 'utf8')));

  // Age is the only numeric table, and the only one the ×2 note touches.
  check('age carries its unit', /years old$/.test(R.rollBackground('age').text));
  check('the long-lived multiplier doubles the years', (() => {
    const real = Math.random;
    Math.random = () => 0.495;            // -> roll 50 -> the 46-60 band -> 24
    try {
      return R.rollBackground('age').text === '24 years old'
        && R.rollBackground('age', { double: true }).text === '48 years old';
    } finally { Math.random = real; }
  })());
  // Doubling a text table would be meaningless, so it must not apply. Compared
  // with the table's own row too: arithmetic on text gives 'NaN' both times,
  // and two NaN strings are equal.
  check('the multiplier does nothing to a text table', (() => {
    const real = Math.random;
    Math.random = () => 0.495;            // -> roll 50
    try {
      const printed = R.BACKGROUND_TABLES.disposition.rows.find(([max]) => 50 <= max)[1];
      const doubled = R.rollBackground('disposition', { double: true }).text;
      return doubled === R.rollBackground('disposition').text
        && doubled !== 'NaN' && doubled === printed;
    } finally { Math.random = real; }
  })());

  check('a roll always lands inside its own table', (() => {
    for (let i = 0; i < 200; i++) {
      for (const k of keys) {
        const r = R.rollBackground(k);
        if (r.roll < 1 || r.roll > 100 || r.text == null) return false;
      }
    }
    return true;
  })());

  // Both pages must offer the four fields the tables added, or a rolled
  // disposition has nowhere to show.
  check('the wizard and the sheet both carry the new fields', (() => {
    const app = readFileSync(join(appDir, 'app.js'), 'utf8');
    const sheet = readFileSync(appPath('sheet.js'), 'utf8');
    return ['birth_order', 'land_of_origin', 'disposition', 'racial_bias']
      .every((k) => app.includes(`'${k}'`) && sheet.includes(`'${k}'`));
  })());
  // The identity block is split into two columns; a fixed split point left one
  // side longer every time the list grew.
  check('the bio columns split evenly on both pages', (() => {
    const app = readFileSync(join(appDir, 'app.js'), 'utf8');
    const sheet = readFileSync(appPath('sheet.js'), 'utf8');
    return /BIO_FIELDS\.length \/ 2/.test(app) && /BIO_FIELDS\.length \/ 2/.test(sheet);
  })());
}
}
