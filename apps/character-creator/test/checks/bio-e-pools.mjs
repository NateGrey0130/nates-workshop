// A Splicer's Bio-E pools (plan sys-03-splicers-code, row 11).
//
// Splicers pp.143-164: each O.C.C. grows its own constructs, each with a pool
// of Bio-E rolled at creation and grown per level - Host Armor M.E.+P.E.+3D6x10
// plus its metabolism's bonus (pp.72-76), the Packmaster's three Gorehounds and
// more at later levels. A class states them in `bio_e_pools`; the wizard rolls
// them into `characters.bio_e` (migration 102) and the server stores the roll.
//
// One section, one subject: the key, its parse, the roll, the wizard's wiring
// and the create endpoint's pass-through.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CLASS_KEYS, CLASS_MERGE, BIO_E_CONSTRUCTS, BIO_E_GROUPS, METABOLISM_BIO_E, metabolismBioE }
  from '../../js/class-keys.js';
import { rollSumFormula, sumFormulaBounds } from '../../js/dice.js';
import { parseClassMarkdown, combineClasses } from '../../js/parser.js';
import { rollBioE, bioESlots, withBioEMetabolism, bioEStored } from '../../js/leveling.js';
import { computePools, settleBioE } from '../../js/wizard-rules.js';
import { bioEPayload } from '../../js/wizard-payload.js';
import { S, freshState, BUILD_KEYS } from '../../js/wizard-state.js';
import { bioEProblem } from '../../../../functions/api/character-creator/characters.js';
import { appDir, repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Bio-E pools (Splicers pp.143-164)'];

// Every die shows `face` while fn runs, so a roll is known in advance.
function withDice(face, fn) {
  const real = Math.random;
  Math.random = () => face;
  try { return fn(); } finally { Math.random = real; }
}

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Bio-E pools (Splicers pp.143-164)');
{
  check('bio_e_pools is a class key, and a race and an occupation both keep theirs (concat)',
    CLASS_KEYS.includes('bio_e_pools') && CLASS_MERGE.bio_e_pools === 'concat');

  // The constructs and groups are migration 101's own lists, read off the SQL.
  const sql = readFileSync(join(repoRoot, 'db/migrations/101-bio-e-items.sql'), 'utf8');
  const grpCheck = (sql.match(/grp IN \(([^)]*)\)/) || [])[1] || '';
  const sqlGroups = [...grpCheck.matchAll(/'([a-z-]+)'/g)].map((m) => m[1]);
  check('BIO_E_GROUPS is the grp CHECK of migration 101, in order',
    JSON.stringify(sqlGroups) === JSON.stringify(BIO_E_GROUPS), JSON.stringify(sqlGroups));
  const constructsLine = (sql.match(/constructs\s+JSON array of who may buy it:([\s\S]*?)NULL = not stated/) || [])[1] || '';
  const sqlConstructs = [...constructsLine.matchAll(/([a-z]+(?:-[a-z]+)+|gorehound)/g)].map((m) => m[1]);
  check('BIO_E_CONSTRUCTS is migration 101\'s constructs list, in order',
    JSON.stringify(sqlConstructs) === JSON.stringify(BIO_E_CONSTRUCTS), JSON.stringify(sqlConstructs));
  check('the metabolism bonuses are the book\'s eight (Carnivore 40 ... Thermosynthetic 10)',
    Object.keys(METABOLISM_BIO_E).length === 8 && metabolismBioE('Carnivore') === 40
      && metabolismBioE('thermosynthetic') === 10 && metabolismBioE(null) === 0 && metabolismBioE('Feeder') === 0);

  // The sum: every term read, two attributes included. poolBaseWith reads one.
  const attrs = { ME: 12, PE: 15 };
  check('a sum reads both attributes and the dice: M.E.+P.E.+3D6x10',
    JSON.stringify(sumFormulaBounds('M.E.+P.E.+3D6x10', attrs)) === JSON.stringify({ min: 57, max: 207 }),
    JSON.stringify(sumFormulaBounds('M.E.+P.E.+3D6x10', attrs)));
  check('and a dice-plus-number one: 2D4x10+20',
    JSON.stringify(sumFormulaBounds('2D4x10+20')) === JSON.stringify({ min: 40, max: 100 }));
  check('a term it cannot read is null, not half a roll',
    sumFormulaBounds('M.E.+lots') === null && rollSumFormula('M.E.+P.E.', { ME: 3 }) === null);

  // The class file.
  const mk = (extra) => parseClassMarkdown(['---', 'id: t', 'name: T', 'system: splicers',
    'source_book: b', 'category: occ', ...extra, '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10)));
  const good = mk(['bio_e_pools: [{ construct: host-armor, dice: "M.E.+P.E.+3D6x10", per_level: 1D4x10, '
    + 'groups: [sensory, defense] }, { construct: gorehound, dice: 6D6+36, count: 3, count_at: { 3: 1, 5: 1 } }]']);
  check('a class file may state bio_e_pools', good.errors.length === 0
    && good.data.bio_e_pools?.length === 2 && good.data.bio_e_pools[0].dice === 'M.E.+P.E.+3D6x10'
    && good.data.bio_e_pools[1].count === 3 && good.data.bio_e_pools[1].count_at?.[5] === 1,
    [...good.errors, JSON.stringify(good.data?.bio_e_pools)].join('; '));
  const refusals = [
    ['an unknown construct', '[{ construct: power-armor, dice: 3D6 }]', /construct must be one of/],
    ['an unreadable dice sum', '[{ construct: host-armor, dice: "lots" }]', /dice "lots" is not a sum/],
    ['a group that is not a grp', '[{ construct: wing-pack, dice: 3D6, groups: [psionic] }]', /groups names "psionic"/],
    ['a count of none', '[{ construct: gorehound, dice: 3D6, count: 0 }]', /count must be a whole number/],
    ['a count_at at level 1', '[{ construct: gorehound, dice: 3D6, count_at: { 1: 1 } }]', /count_at\.1 must be a bare level number, 2 or more/],
    ['a key nothing reads', '[{ construct: gorehound, dice: 3D6, metabolism: carnivore }]', /metabolism is not a key anything reads/],
    ['a block that is not a list', '{ construct: gorehound, dice: 3D6 }', /must be a list/],
  ];
  for (const [why, value, re] of refusals) {
    const r = mk([`bio_e_pools: ${value}`]);
    check(`a class file is refused for ${why}`, r.errors.some((e) => re.test(e)), r.errors.join('; '));
  }

  // The merge: both halves' constructs, the race's first.
  const race = { id: 'r', name: 'R', system: 'splicers', bio_e_pools: [{ construct: 'biotic-body', dice: '3D4x10+50' }] };
  const occ = { id: 'o', name: 'O', system: 'splicers', bio_e_pools: [{ construct: 'host-armor', dice: '3D6x10' }] };
  check('a race and an occupation pairing hold both constructs, the race\'s first',
    JSON.stringify(combineClasses(race, occ).bio_e_pools?.map((p) => p.construct)) === '["biotic-body","host-armor"]');

  // The roll. Every die at its ceiling (Math.random just under 1).
  const cls = good.data;
  const top = withDice(0.999, () => rollBioE(cls, attrs, 1));
  check('creation rolls one entry per construct: one Host Armor, three Gorehounds',
    top.map((e) => e.construct).join() === 'host-armor,gorehound,gorehound,gorehound', top.map((e) => e.construct).join());
  check('Host Armor\'s first roll is M.E.+P.E.+3D6x10 off the attributes given',
    top[0].ledger.length === 1 && top[0].ledger[0].rolled === 12 + 15 + 180 && top[0].ledger[0].level === 1,
    JSON.stringify(top[0].ledger));
  check('and a Gorehound\'s 6D6+36, nothing spent or banked yet',
    top[1].ledger[0].rolled === 72 && top[1].ledger[0].spent === null && top[1].ledger[0].banked === null,
    JSON.stringify(top[1].ledger));
  const lvl5 = withDice(0, () => rollBioE(cls, attrs, 5));
  check('at level 5: a per_level row for each level after the first, and Gorehounds joining at 3 and 5',
    lvl5[0].ledger.map((r) => `${r.level}:${r.rolled}`).join() === '1:57,2:10,3:10,4:10,5:10'
      && lvl5.length === 6 && lvl5[4].ledger[0].level === 3 && lvl5[5].ledger[0].level === 5
      && lvl5[1].ledger.length === 1,
    JSON.stringify(lvl5.map((e) => e.ledger)));
  check('bioESlots says when each joined', JSON.stringify(bioESlots(cls, 5).map((s) => s.from)) === '[1,1,1,1,3,5]');

  // The metabolism bonus, when chosen: on the first row, and moved by the
  // difference when changed, so the dice are kept.
  const chosen = withBioEMetabolism(top, 0, 'Carnivore');
  check('a chosen metabolism adds its bonus to the first roll',
    chosen[0].metabolism === 'Carnivore' && chosen[0].ledger[0].rolled === 207 + 40 && top[0].ledger[0].rolled === 207,
    JSON.stringify(chosen[0]));
  const changed = withBioEMetabolism(chosen, 0, 'Thermosynthetic');
  check('changing it moves the roll by the difference; clearing it takes the bonus off',
    changed[0].ledger[0].rolled === 217 && withBioEMetabolism(changed, 0, null)[0].ledger[0].rolled === 207);
  const rerolled = withDice(0, () => rollBioE(cls, attrs, 1, { keep: chosen, reroll: true }));
  check('a re-roll keeps the metabolism and adds its bonus to the new dice',
    rerolled[0].metabolism === 'Carnivore' && rerolled[0].ledger[0].rolled === 12 + 15 + 30 + 40,
    JSON.stringify(rerolled[0]));

  // Reproducible: a settle to a higher level keeps every row rolled.
  const kept = withDice(0, () => rollBioE(cls, attrs, 3, { keep: chosen }));
  check('raising the level keeps the rows already rolled and rolls only the new ones',
    kept[0].ledger[0].rolled === 247 && kept[0].ledger.map((r) => r.level).join() === '1,2,3'
      && kept[1].ledger[0].rolled === 72 && kept.length === 5 && kept[4].ledger[0].rolled === 42,
    JSON.stringify(kept.map((e) => e.ledger)));
  const lowered = rollBioE(cls, attrs, 2, { keep: kept });
  check('and lowering it drops the rows and the constructs above it',
    lowered.length === 4 && lowered[0].ledger.map((r) => r.level).join() === '1,2'
      && lowered[0].ledger[1].rolled === kept[0].ledger[1].rolled);
  check('a class with no pools rolls none', JSON.stringify(rollBioE({ id: 'x' }, attrs, 3)) === '[]');

  // The wizard: computePools rolls them from the ADJUSTED attributes.
  const s = { cls, attrs: { ME: 1, PE: 1 }, bio: {}, level: 1, bioE: null };
  withDice(0.999, () => computePools(s, false, {
    psiClass: () => cls, rollAttrBonuses: () => {}, rollAdvancement: () => {},
    adjustedAttrs: () => attrs,
  }));
  check('the wizard rolls the constructs with the pools, from the adjusted attributes',
    s.bioE?.length === 4 && s.bioE[0].ledger[0].rolled === 207, JSON.stringify(s.bioE?.[0]));
  s.level = 2;
  const before = JSON.stringify(s.bioE.map((e) => e.ledger[0]));
  settleBioE(s, { adjustedAttrs: () => attrs });
  check('settling to a new level before the save keeps the level-1 rolls',
    JSON.stringify(s.bioE.map((e) => e.ledger[0])) === before && s.bioE[0].ledger.length === 2);
  check('bioE is a build key, null in a fresh state', BUILD_KEYS.includes('bioE') && freshState().bioE === null);

  // The payload: the roll the wizard holds, in the stored shape.
  const held = { bioE: S.bioE, level: S.level };
  S.bioE = withBioEMetabolism(kept, 0, 'Carnivore'); S.level = 3;
  const payload = bioEPayload();
  S.level = 2;
  const lower = bioEPayload();
  S.bioE = held.bioE; S.level = held.level;
  check('the save carries the roll as characters.bio_e stores it, without the wizard\'s keys',
    payload.length === 5 && payload[0].ledger[0].rolled === 247 && !('pool' in payload[0]) && !('copy' in payload[0])
      && JSON.stringify(Object.keys(payload[0])) === '["construct","metabolism","ledger","items"]',
    JSON.stringify(payload[0]));
  check('and only what the starting level holds', lower.length === 4 && lower[0].ledger.length === 2,
    JSON.stringify(lower.map((e) => e.ledger.length)));

  // The server rolls nothing: what the wizard sent is what it stores.
  const served = bioEProblem(payload);
  check('the create endpoint stores the payload as sent, rolling nothing',
    !served.error && JSON.stringify(served.list) === JSON.stringify(payload), JSON.stringify(served).slice(0, 300));
  check('bioEStored is what the endpoint keeps of an entry',
    JSON.stringify(bioEProblem(bioEStored(top)).list) === JSON.stringify(bioEStored(top)));

  const app = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('app.js settles the roll and sends it as bio_e',
    /settleBioEFor\(S, \{ adjustedAttrs: chiAttrs \}\);\s*const body = \{/.test(app) && /bio_e: bioEPayload\(\),/.test(app));
}
}
