// Beyond the Supernatural's own tables in js/rules.js: the ten background
// tables (printed 24-26) and the three it rolls starting money on (printed
// 15-16). The machinery a tagged background table uses is the smoke suite's
// `Background tables` section; this module pins the transcription, and RUNS
// the money through js/wizard-rules.js.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { evalDice, diceBounds } from '../../js/dice.js';
import { computePools, settleTableMoney } from '../../js/wizard-rules.js';
import { BUILD_KEYS, freshState } from '../../js/wizard-state.js';
import { appDir, appPath, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Beyond the Supernatural tables'];
const BTS = 'beyond-the-supernatural';

// Printed upper bounds, read off page renders of printed 15-16 and 24-26 on
// 2026-12-25 (the text cache loses some ranges and misreads two).
const BACKGROUND = {
  bts_birth_order:    [30, 44, 55, 65, 80, 90, 100],
  bts_weight:         [10, 30, 55, 74, 89, 100],
  bts_height:         [30, 70, 100],
  bts_disposition:    [10, 15, 20, 25, 37, 45, 50, 56, 66, 76, 84, 89, 94, 100],
  bts_background:     [25, 35, 40, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100],
  bts_family_psychic: [16, 34, 50, 65, 82, 100],
  bts_environment:    [20, 40, 60, 85, 100],
  bts_social:         [9, 19, 29, 59, 74, 84, 89, 100],
  bts_land_of_origin: [10, 20, 51, 68, 80, 90, 100],
  bts_manifested:     [11, 29, 50, 74, 100],
};
const MONEY = {
  savings:     [12, 26, 38, 50, 63, 76, 88, 100],
  inheritance: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
  automobile:  [33, 70, 100],
};

// Upper bounds of whole numbers, strictly ascending from 1 or more to 100,
// leave no gap and no overlap under "roll <= max, first match wins".
const covers = (maxes) => maxes.at(-1) === 100
  && maxes.every((m, i) => Number.isInteger(m) && m > (i ? maxes[i - 1] : 0));

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Beyond the Supernatural tables');
{
  const g = {};
  new Function('globalThis', readFileSync(join(appDir, 'js', 'rules.js'), 'utf8')).call(g, g);
  const R = g.rules;

  const own = Object.keys(R.BACKGROUND_TABLES).filter((k) => R.BACKGROUND_TABLES[k].systems?.includes(BTS));
  check('the ten background tables are there, in the book\'s order',
    JSON.stringify(own) === JSON.stringify(Object.keys(BACKGROUND)), own.join(', '));
  check('each is offered in Beyond the Supernatural and in no other system',
    own.every((k) => R.backgroundTablesFor(BTS).includes(k))
    && ['palladium-fantasy', 'rifts', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'ninjas-and-superspies', undefined]
      .every((sys) => !R.backgroundTablesFor(sys).some((k) => own.includes(k))));
  check('each cites its printed page, 24 to 26',
    own.every((k) => /^Beyond the Supernatural p\.2[456]$/.test(R.BACKGROUND_TABLES[k].source)));
  check('no result carries a bonuses block', own.every((k) => R.BACKGROUND_TABLES[k].rows.every((r) => r.length === 2)));

  check('only Beyond the Supernatural rolls its starting money on tables',
    Object.keys(R.STARTING_MONEY_TABLES).join() === BTS && R.startingMoneyTablesFor('rifts') === null
    && R.startingMoneyTablesFor(undefined) === null && R.startingMoneyFields('rifts').length === 0);
  const money = R.startingMoneyTablesFor(BTS);
  check('the three money tables are there', Object.keys(money).join() === Object.keys(MONEY).join());

  for (const [tables, printed] of [[R.BACKGROUND_TABLES, BACKGROUND], [money, MONEY]]) {
    for (const [k, want] of Object.entries(printed)) {
      const maxes = (tables[k]?.rows || []).map((r) => r[0]);
      check(`${k} covers 01-00 with no gap and no overlap`, covers(maxes), maxes.join(','));
      check(`${k} has the printed ranges`, JSON.stringify(maxes) === JSON.stringify(want), maxes.join(','));
    }
  }

  // Cash, by the printed row: what counts as money in hand, and its dice.
  check('life savings is the printed sum on every row, in text and in cash', (() => {
    const want = [1000, 2000, 3000, 4000, 6000, 8000, 10000, 12000];
    return money.savings.rows.every(([, text, cash], i) => cash === want[i] && text === `$${want[i].toLocaleString('en-US')}`);
  })());
  check('inheritance is cash at 01-10, 21-30 and 71-80 only, with the printed dice; a car is never cash',
    JSON.stringify(money.inheritance.rows.filter((r) => r[2] != null).map((r) => [r[0], r[2]]))
      === JSON.stringify([[10, '2D6x1000'], [30, '4D6x100'], [80, '6D6x1000']])
    && money.automobile.rows.every((r) => r[2] == null));
  const dice = Object.values(money).flatMap((t) => t.rows.flatMap(([, text, cash]) =>
    [...text.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]).concat(typeof cash === 'string' ? [cash] : [])));
  check('every dice expression in them is one dice.js can roll', dice.length === 17 && dice.every((d) => diceBounds(d)),
    `${dice.length}: ${dice.filter((d) => !diceBounds(d)).join(', ')}`);

  const three = () => 3;
  check('dice in a result are rolled into its text',
    R.rollMoneyTable(BTS, 'inheritance', (d) => (d === '2D6x10000' ? 70000 : 9), 45).text
      === 'House: value $70,000, 9 months to sell at full value; a quick sale takes 30% off');
  check('a cash inheritance says its sum and pays it', (() => {
    const r = R.rollMoneyTable(BTS, 'inheritance', () => 7000, 5);
    return r.text === 'Cash: $7,000' && r.cash === 7000;
  })());
  check('a roll off the table is nothing', [0, 101, NaN].every((n) => R.rollMoneyTable(BTS, 'savings', three, n) === null));

  // The wizard's rule, run. Math.random held at `r` decides every die.
  const fixed = (r, fn) => { const real = Math.random; Math.random = () => r; try { return fn(); } finally { Math.random = real; } };
  const deps = { rules: R, rollDice: evalDice };
  const pools = (s, force) => computePools(s, force, { psiClass: () => s.cls, rollAttrBonuses: () => {},
    rollAdvancement: () => {}, tableMoney: (re) => settleTableMoney(s, re, deps) });
  const state = (over = {}) => ({ system: BTS, cls: { hit_points_base: '10' }, attrs: {}, bio: {}, moneyTyped: false, moneyRolls: {}, ...over });

  const poor = state();
  fixed(0, () => pools(poor, false));
  check('a class with no sum starts with savings plus a cash inheritance, and the car as text',
    poor.bio.money === '3000' && poor.bio.inheritance === 'Cash: $2,000' && /^Brand new/.test(poor.bio.automobile),
    JSON.stringify(poor.bio));
  fixed(0.9999, () => pools(poor, false));
  check('recomputing the pools keeps what the tables rolled', poor.bio.money === '3000', poor.bio.money);
  fixed(0.9999, () => pools(poor, true));
  check('and the Reroll button rolls them again; bonds are text, not cash',
    poor.bio.money === '12000' && /^Bonds: \$60,000, maturing in 4 years/.test(poor.bio.inheritance), JSON.stringify(poor.bio));
  fixed(0, () => settleTableMoney(poor, 'automobile', deps));
  check('one table can be rolled alone',
    /^Brand new/.test(poor.bio.automobile) && /^Bonds/.test(poor.bio.inheritance) && poor.moneyRolls.savings.cash === 12000);
  const typed = state({ bio: { money: '7' }, moneyTyped: true });
  pools(typed, false);
  check('a sum the player typed is kept', typed.bio.money === '7' && !!typed.bio.automobile);

  const paid = { hit_points_base: '10', starting_money: '500' };
  poor.cls = paid;
  pools(poor, false);
  check('a class that states a sum uses it, and earlier table rolls go',
    poor.bio.money === '500' && !('inheritance' in poor.bio) && !('automobile' in poor.bio) && !Object.keys(poor.moneyRolls).length,
    JSON.stringify(poor.bio));
  const rifts = state({ system: 'rifts' });
  pools(rifts, false);
  check('a class with no sum in any other game still has no money', !Object.keys(rifts.bio).length, JSON.stringify(rifts.bio));

  // Where it is shown and kept.
  const app = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('the rolls are part of the build, so a draft keeps them and a new class clears them',
    BUILD_KEYS.includes('moneyRolls') && JSON.stringify(freshState().moneyRolls) === '{}');
  check('the wizard hands the tables to its pools and rolls them on the way into Equipment',
    /heldForms: heldFormRows, tableMoney \}\)/.test(app)
    && /if \(step === ST\.EQUIPMENT\) \{ initEquipment\(\); settleStartingMoney\(\); \}/.test(app));
  check('Equipment and Details draw them, and the page can call the reroll',
    /\$\{moneyTablesHtml\(\)\}/.test(app) && /\$\{moneyFieldsHtml\(\)\}/.test(app)
    && /Object\.assign\(window, \{[\s\S]*?\brerollMoneyTable\b[\s\S]*?\}\);/.test(app));
  check('the sheet gives the inheritance and the car a field, or its save would drop them',
    JSON.stringify(R.startingMoneyFields(BTS)) === '[["inheritance","Inheritance"],["automobile","Automobile"]]'
    && /BIO_FIELDS\.push\(\.\.\.window\.rules\.startingMoneyFields\(c\.campaign_system\)\)/.test(readFileSync(appPath('sheet.js'), 'utf8')));
}
}
