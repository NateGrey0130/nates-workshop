// The bonuses a class grants: the keys that reach the sheet, and the ones a book
// states as dice, rolled once and stored.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { evalDice } from '../../js/dice.js';
import { combineClasses, parseClassMarkdown, sumBonusGroups } from '../../js/parser.js';
import * as WR from '../../js/wizard-rules.js';
import { DRAFT_KEYS } from '../../js/wizard-state.js';
import { appDir, appPath, check, section, wantSection } from '../harness.mjs';

const SECTIONS = [
  'Bonus keys',
  'Dice attribute bonuses',
  'Dice combat and save bonuses',
  'Composing dice attribute bonuses',
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

  // derive.js is a classic script, so it is loaded by evaluating it against a
  // stand-in global rather than imported.
  const deriveGlobal = {};
  new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8'))
    .call(deriveGlobal, deriveGlobal);
  const D = deriveGlobal.derive;
  const derive = D;

// ---------- 1c23. Keys a class can actually grant ----------
// A bonus written for a key derive does not expose is silently inert: it parses,
// it stores, it renders nowhere. Three real class bonuses sat as prose for
// exactly that reason before these keys existed.
section('Bonus keys');
{
  const combat = D.combat({ PS: 10, PP: 10 }, null);
  const saves = D.saves({ PE: 10, ME: 10 }, null);

  check('pull punch is a combat key', 'pull_punch' in combat);
  check('the illusionary magic and mind control saves exist',
    'illusionary_magic' in saves && 'mind_control' in saves);

  // Pull punch is in the Hand to Hand tables, not on the attribute chart: it is
  // trained, not innate, so no attribute moves it.
  check('pull punch derives nothing from attributes', (() => {
    const low = D.combat({ PS: 3, PP: 3 }, null).pull_punch;
    const high = D.combat({ PS: 30, PP: 30 }, null).pull_punch;
    return low === 0 && high === 0;
  })());
  // The two saves borrow the printed row for their own attribute.
  check('illusionary magic follows the P.E. magic row', (() => {
    const s = (pe) => D.saves({ PE: pe }, null);
    return s(15).illusionary_magic === 0 && s(18).illusionary_magic === s(18).spell_magic
      && s(30).illusionary_magic === 8;
  })());
  check('mind control follows the M.E. psionic row', (() => {
    const s = (me) => D.saves({ ME: me }, null);
    return s(15).mind_control === 0 && s(18).mind_control === s(18).psionics
      && s(30).mind_control === 8;
  })());

  // The point of the exercise: a class bonus for each now reaches the sheet.
  check('a class can grant all three', (() => {
    const bonuses = { attributes: {}, combat: { pull_punch: 2 },
                      saves: { illusionary_magic: 3, mind_control: 6 } };
    const c = D.combat({ PS: 10 }, null, bonuses);
    const s = D.saves({ PE: 10, ME: 10 }, null, null, bonuses);
    return c.pull_punch === 2 && s.illusionary_magic === 3 && s.mind_control === 6;
  })());

  // The sheet has to list them, or the value is computed and never shown.
  check('the sheet prints all three', (() => {
    const src = readFileSync(appPath('sheet.js'), 'utf8');
    return ['pull_punch', 'illusionary_magic', 'mind_control'].every((k) => src.includes(`'${k}'`));
  })());

  // Guard scripts: `_` is a single-character WILDCARD in a LIKE pattern, so
  // '%mind_control%' also matches the words "mind control". A guard written that
  // way silently matches nothing and the migration does nothing.
  check('no data script guards an underscored key with LIKE', (() => {
    const dir = join(appDir, 'db');
    const bad = [];
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql'))) {
      const src = readFileSync(join(dir, f), 'utf8');
      // Any LIKE pattern containing an underscore, including one built by
      // concatenation -- '%item_id: "' || slug || '"%' has the same hazard.
      for (const m of src.matchAll(/LIKE\s+('[^']*_[^']*')/gi)) bad.push(`${f}: ${m[1]}`);
    }
    return bad.length === 0;
  })(), 'use instr() instead: ');
}

// ---------- 1c24. Dice-valued attribute bonuses ----------
// A book states some attribute bonuses as a roll: "add 2D6 to P.S." (Juicer),
// "+1D4 to M.A., M.E., P.S., P.E. and Spd" (Cyber-Knight). The dice belong to
// the class; what they came up belongs to the character, because a roll cannot
// be re-evaluated on every render.
section('Dice attribute bonuses');
{
  const mk = (bonuses) => parseClassMarkdown(
    `---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\n${bonuses}\n---\n\n## Lore\n\nx\n`);

  check('a dice attribute bonus is accepted', mk('bonuses:\n  attributes: { PS: "2d6" }').ok);
  check('a multiplied dice bonus is accepted', mk('bonuses:\n  attributes: { Spd: "2d4x10" }').ok);
  check('a flat attribute bonus still works', mk('bonuses:\n  attributes: { PS: 2 }').ok);
  check('nonsense is still rejected', (() => {
    const r = mk('bonuses:\n  attributes: { PS: "a lot" }');
    return !r.ok && r.errors.some((e) => /number or a dice expression/.test(e));
  })());
  // Every group takes dice now. Combat and saves were flat-only on the
  // assumption books always print them that way; the Godling's "+1D4 on
  // initiative" is the counter-example, and it was a hard parse error.
  check('a dice bonus is accepted in combat', mk('bonuses:\n  combat: { initiative: "1d4" }').ok);
  check('and in saves', mk('bonuses:\n  saves: { spell_magic: "1d4" }').ok);
  check('prose is still refused there',
    !mk('bonuses:\n  combat: { strike: "a lot" }').ok);

  // An unrolled dice bonus must contribute nothing rather than guess an average.
  const cls = mk('bonuses:\n  attributes: { PS: "2d6", Spd: "2d4x10" }').data;
  check('an unrolled dice bonus contributes nothing', (() => {
    const b = D.classBonuses(cls, 1);
    return (b.attributes.PS ?? 0) === 0 && (b.attributes.Spd ?? 0) === 0;
  })());
  check('the rolled value is what applies', (() => {
    const b = D.classBonuses(cls, 1, { PS: 7, Spd: 40 });
    const eff = D.effective({ PS: 14, Spd: 12 }, b);
    return b.attributes.PS === 7 && eff.PS === 21 && eff.Spd === 52;
  })());
  check('diceBonuses lists what needs rolling', (() => {
    const d = D.diceBonuses(cls);
    return d.PS === '2d6' && d.Spd === '2d4x10' && Object.keys(d).length === 2;
  })());
  check('a class with no dice bonuses needs no roll',
    Object.keys(D.diceBonuses(mk('bonuses:\n  attributes: { PS: 2 }').data)).length === 0);

  // characterBonuses reads a saved character's rolls into classBonuses's
  // grouped argument. An older character has neither half stored, and each
  // missing half has to be an empty map, not undefined.
  check('characterBonuses of a character with null rolled_bonuses gives empty maps', (() => {
    const r = D.characterBonuses({ attribute_bonuses: null, rolled_bonuses: null });
    return ['attributes', 'combat', 'saves'].every((g) =>
      r[g] && typeof r[g] === 'object' && Object.keys(r[g]).length === 0);
  })());
  check('characterBonuses carries what a character rolled, grouped', (() => {
    const r = D.characterBonuses({ attribute_bonuses: { PS: 7 }, rolled_bonuses: { combat: { strike: 2 }, saves: { magic: 1 } } });
    return r.attributes.PS === 7 && r.combat.strike === 2 && r.saves.magic === 1
      && D.classBonuses(cls, 1, r).attributes.PS === 7;
  })());

  // "Minimum P.S. is 22; if lower, adjust up to P.S. 22."
  const floored = mk('bonuses:\n  attributes: { PS: "2d6" }\n  attribute_minimums: { PS: 22 }').data;
  check('a minimum is accepted and parsed', !!floored.bonuses.attribute_minimums);
  check('the floor lifts a low total', (() => {
    const b = D.classBonuses(floored, 1, { PS: 4 });
    return D.effective({ PS: 11 }, b).PS === 22;   // 11 + 4 = 15, floored to 22
  })());
  check('the floor never lowers a high total', (() => {
    const b = D.classBonuses(floored, 1, { PS: 12 });
    return D.effective({ PS: 18 }, b).PS === 30;   // 18 + 12 = 30, above the floor
  })());
  // A floor must not conjure an attribute the character does not have, any more
  // than a bonus does.
  check('a floor on an absent attribute is ignored', (() => {
    const b = D.classBonuses(floored, 1, { PS: 4 });
    return D.effective({ ME: 10 }, b).PS === undefined;
  })());
  check('a bad minimum is rejected',
    !mk('bonuses:\n  attribute_minimums: { PS: "lots" }').ok
    && !mk('bonuses:\n  attribute_minimums: { Wisdom: 12 }').ok);

  // The sheet has to pass the character's rolled values through, or a Juicer's
  // +2D6 P.S. silently contributes nothing there.
  check('the sheet passes rolled bonuses to classBonuses', (() => {
    const src = readFileSync(appPath('sheet.js'), 'utf8');
    // Grouped now, so a class's DICE combat and save bonuses count on the sheet
    // as well as its attribute ones. characterBonuses builds the grouped
    // argument; the two checks above hold it to all three halves.
    return /classBonuses\(cls, c\.level, derive\.characterBonuses\(c\)\)/.test(src);
  })());
}

// ---------- 1c24c. Dice combat and save bonuses ----------
// "+1D4 on initiative" (Godling R.C.C., Rifts Pantheons p.16). Combat and save
// bonuses were flat-only, so this was a hard parse error. They are rolled ONCE
// and stored for the same reason attribute dice are: both are read at render
// time, and a roll re-evaluated per render moves the number under the player.
section('Dice combat and save bonuses');
{
  const mk = (b) => parseClassMarkdown(
    ['---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', 'category: rcc',
     'bonuses:', b, '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10)));

  const ok = mk('  combat: { initiative: "1d4", attacks: 1 }');
  check('a dice combat bonus parses beside a flat one',
    ok.errors.length === 0, ok.errors.join('; '));
  check('and keeps both as written',
    ok.data.bonuses.combat.initiative === '1d4' && ok.data.bonuses.combat.attacks === 1);
  check('a dice save bonus parses', mk('  saves: { spell_magic: "1d4" }').errors.length === 0);
  check('prose is still refused',
    mk('  combat: { strike: "a fair bit" }').errors.some((e) => e.includes('must be a number')));

  // Collected per group, so the wizard knows what to roll and store.
  const byGroup = derive.diceBonusesByGroup(ok.data);
  check('the dice are collected under their group', byGroup.combat.initiative === '1d4');
  check('and a FLAT bonus is not collected for rolling',
    byGroup.combat.attacks === undefined);
  check('attributes still come through the same call',
    derive.diceBonusesByGroup(mk('  attributes: { PS: "2d6" }').data).attributes.PS === '2d6');

  // classBonuses counts the ROLLED value, never the expression.
  const rolled = { attributes: {}, combat: { initiative: 3 }, saves: {} };
  check('a rolled dice combat bonus is counted',
    derive.classBonuses(ok.data, 1, rolled).combat.initiative === 3);
  check('and the flat one beside it still counts',
    derive.classBonuses(ok.data, 1, rolled).combat.attacks === 1);
  check('an unrolled dice bonus contributes nothing rather than guessing',
    (derive.classBonuses(ok.data, 1, { attributes: {}, combat: {}, saves: {} }).combat.initiative ?? 0) === 0);

  // The legacy flat shape is what every character saved before this holds.
  const legacy = mk('  attributes: { PS: "2d6" }').data;
  check('a flat attribute map is still understood',
    derive.classBonuses(legacy, 1, { PS: 7 }).attributes.PS === 7);
  check('and a grouped one is told apart from it',
    derive.classBonuses(legacy, 1, { attributes: { PS: 7 }, combat: {}, saves: {} }).attributes.PS === 7);

  // Two classes composing: the same collect-not-drop rule the other groups use.
  const race = mk('  combat: { initiative: "1d4" }').data;
  const occ = parseClassMarkdown(
    ['---', 'id: o', 'name: O', 'system: rifts', 'source_book: b', 'category: occ',
     'bonuses:', '  combat: { initiative: "1d6" }', '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10))).data;
  check('two dice combat bonuses collect rather than one being dropped',
    JSON.stringify(combineClasses(race, occ).bonuses.combat.initiative) === '["1d4","1d6"]',
    JSON.stringify(combineClasses(race, occ).bonuses.combat.initiative));
  check('and both are offered for rolling',
    JSON.stringify(derive.diceBonusesByGroup(combineClasses(race, occ)).combat.initiative) === '["1d4","1d6"]');

  // The wizard stores what it rolled; the sheet reads it back. Pinned as source
  // checks because both are page scripts the test cannot execute.
  const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('the wizard rolls the grouped dice bonuses', /diceBonusesByGroup/.test(appSrc));
  // The race's rolls and the occupation's are held apart in state, so what the
  // save sends is the SUM of the two. Sending S.rolledBonuses alone would drop
  // every dice bonus the occupation granted - the same loss combineClasses had
  // to be taught once already.
  // Through rolledBonusesPayload since the background tables' grant joined
  // the column (section Background tables); the two halves are its first two.
  check('stores what they came up, both halves',
    /return \{ combat: rolled\.combat, saves: rolled\.saves[,} ]/.test(appSrc)
    && /rolled_bonuses: rolledBonusesPayload\(rolled\)/.test(appSrc));
  check('and the attribute bonuses are the summed ones too',
    /attribute_bonuses: rolled\.attributes/.test(appSrc));
  // A third half since BOOK-INGEST-AUDIT F56: the totem animal's dice roll on
  // their own, and a sum that dropped them would lose the Bear's +1D4 P.S.
  check('rolledAll sums the race, the occupation and the totem',
    /attributes: sumRolled\(sumRolled\(S\.attrBonuses, S\.occAttrBonuses\), S\.totemAttrBonuses\)/.test(appSrc));
  check('and keeps them across a draft',
    ['rolledBonuses', 'occRolledBonuses', 'totemRolledBonuses'].every((k) => DRAFT_KEYS.includes(k)));
  // The race half, run (js/wizard-rules.js): rolled off the RACE when there is
  // one, rolled once, and re-rolled with the other two halves only when forced.
  {
    const race = { id: 'race' };
    const st = { raceCls: race, cls: { id: 'composed' }, attrBonuses: {} };
    const seen = [];
    let n = 0;
    const deps = {
      rollDiceBonusesOf: (c) => { seen.push(c.id); n++; return { attributes: { PS: n }, combat: { strike: n }, saves: {} }; },
      rollOccBonuses: () => seen.push('occ'), rollTotemBonuses: () => seen.push('totem'),
    };
    WR.rollAttrBonuses(st, false, deps);
    WR.rollAttrBonuses(st, false, deps);
    const lazy = JSON.stringify([seen, st.attrBonuses, st.rolledBonuses]);
    WR.rollAttrBonuses(st, true, deps);
    check('the race\'s dice bonuses roll off the race, once, until a forced re-roll takes all three halves',
      lazy === '[["race"],{"PS":1},{"combat":{"strike":1},"saves":{}}]'
      && JSON.stringify(seen) === '["race","race","occ","totem"]' && st.attrBonuses.PS === 2,
      lazy + ' then ' + JSON.stringify(seen));
  }
}

// ---------- 1c24b. Composing dice attribute bonuses ----------
// `sumBonusGroups` copied the second class's values only when they were numbers,
// so a dice-valued bonus arriving from the OCCUPATION was silently dropped: an
// R.C.C. composed with the Cyber-Knight lost all five of its +1D4s and nothing
// said so. Two dice cannot be summed into one expression, so they collect.
section('Composing dice attribute bonuses');
{
  const mk = (cat, b) => parseClassMarkdown(
    `---
id: ${cat}
name: ${cat}
system: rifts
source_book: b
category: ${cat}
bonuses:
${b}
---

## Lore

x
`).data;
  const merged = (a, b, attr) => combineClasses(mk('rcc', a), mk('occ', b)).bonuses.attributes[attr];

  check('a dice bonus from the OCCUPATION survives',
    merged('  combat: { attacks: 1 }', '  attributes: { PS: "1d4" }', 'PS') === '1d4');
  check('a dice bonus from the RACE still survives',
    merged('  attributes: { PS: "1d4" }', '  combat: { attacks: 1 }', 'PS') === '1d4');
  check('two dice for one attribute collect rather than overwrite',
    JSON.stringify(merged('  attributes: { PS: "1d4" }', '  attributes: { PS: "2d6" }', 'PS')) === '["1d4","2d6"]');
  check('two flat bonuses still add',
    merged('  attributes: { PS: 2 }', '  attributes: { PS: 3 }', 'PS') === 5);
  check('a flat and a dice bonus keep both',
    JSON.stringify(merged('  attributes: { PS: 2 }', '  attributes: { PS: "1d4" }', 'PS')) === '[2,"1d4"]');

  // The real case, from published classes: five attributes, all dice, all from
  // the occupation half.
  const ck = mk('occ', '  attributes: { MA: "1d4", ME: "1d4", PS: "1d4", PE: "1d4", Spd: "1d4" }');
  const withRace = combineClasses(mk('rcc', '  combat: { initiative: 2 }'), ck);
  check('all five Cyber-Knight-shaped dice bonuses survive composition',
    ['MA', 'ME', 'PS', 'PE', 'Spd'].every((k) => withRace.bonuses.attributes[k] === '1d4'),
    JSON.stringify(withRace.bonuses.attributes));

  // And through the rolling path, which is where a list has to be understood.
  const roll = (cls, attr, N = 20000) => {
    let total = 0;
    for (let i = 0; i < N; i++) {
      const rolled = {};
      for (const [k, d] of Object.entries(derive.diceBonuses(cls))) {
        const rolls = [d].flat().map((x) => (typeof x === 'number' ? x : evalDice(x))).filter((v) => v != null);
        if (rolls.length) rolled[k] = rolls.reduce((a, b) => a + b, 0);
      }
      total += derive.classBonuses(cls, 1, rolled).attributes[attr] || 0;
    }
    return total / N;
  };
  const near = (v, w) => Math.abs(v - w) < 0.35;
  const compose2 = (a, b) => combineClasses(mk('rcc', a), mk('occ', b));

  check('two composed dice both roll',
    near(roll(compose2('  attributes: { PS: "1d4" }', '  attributes: { PS: "2d6" }'), 'PS'), 9.5));
  check('a mixed flat-and-dice list keeps the flat part',
    near(roll(compose2('  attributes: { PS: 2 }', '  attributes: { PS: "1d4" }'), 'PS'), 4.5));
  check('a lone flat bonus is not double counted',
    near(roll(compose2('  attributes: { PS: 2 }', '  combat: { attacks: 1 }'), 'PS'), 2));
  check('a lone dice bonus is not double counted',
    near(roll(compose2('  attributes: { PS: "1d4" }', '  combat: { attacks: 1 }'), 'PS'), 2.5));

  // BOOK-INGEST-AUDIT F60. The checks above roll the COMPOSED class, a path the
  // wizard stopped taking on 2026-08-20: it rolls the race half, the occupation
  // alone and the totem row alone, each on its own, and sums them (rolledAll).
  // A mixed list's flat half is in none of those rolls, so it has to be counted
  // at render - which these ask, the way the wizard actually rolls.
  const rollOf = (cls) => {
    const out = { attributes: {}, combat: {}, saves: {} };
    const byGroup = derive.diceBonusesByGroup(cls);
    for (const g of ['attributes', 'combat', 'saves']) {
      for (const [k, d] of Object.entries(byGroup[g] || {})) {
        const rolls = [d].flat().map((x) => (typeof x === 'number' ? x : evalDice(x))).filter((v) => v != null);
        if (rolls.length) out[g][k] = rolls.reduce((a, b) => a + b, 0);
      }
    }
    return out;
  };
  const sumHalves = (...halves) => {
    const out = { attributes: {}, combat: {}, saves: {} };
    for (const h of halves) for (const g of Object.keys(out)) {
      for (const [k, v] of Object.entries(h[g])) out[g][k] = (out[g][k] || 0) + v;
    }
    return out;
  };
  const splitRoll = (composed, halves, group, key, N = 20000) => {
    let total = 0;
    for (let i = 0; i < N; i++) {
      total += derive.classBonuses(composed, 1, sumHalves(...halves.map(rollOf)))[group][key] || 0;
    }
    return total / N;
  };
  const split2 = (a, b, group, key) => {
    const race = mk('rcc', a);
    const occ = mk('occ', b);
    return splitRoll(combineClasses(race, occ), [race, occ], group, key);
  };
  check('rolled apart, a race\'s flat P.S. beside an occupation\'s dice is kept',
    near(split2('  attributes: { PS: 2 }', '  attributes: { PS: "1d4" }', 'attributes', 'PS'), 4.5));
  check('and a race\'s dice beside an occupation\'s flat, the direction production has',
    near(split2('  attributes: { PS: "1d4" }', '  attributes: { PS: 2 }', 'attributes', 'PS'), 4.5));
  check('and a flat PENALTY beside dice is kept too, not dropped in the character\'s favour',
    near(split2('  attributes: { PS: "1d4" }', '  attributes: { PS: -2 }', 'attributes', 'PS'), 0.5));
  check('a combat key the same way - a Godling\'s 1D4 initiative beside a flat +3',
    near(split2('  combat: { initiative: "1d4" }', '  combat: { initiative: 3 }', 'combat', 'initiative'), 5.5));
  // Hin-Ri's shape: a Juicer's 2D6 P.S. is rolled from the class alone, and a
  // skill's flat +5 arrives through composition (sumBonusGroups) and is never
  // rolled at all - catalog.md said it was, and no code path ever did it.
  const juicer = { bonuses: { attributes: { PS: '2d6' } } };
  const withSkills = { bonuses: sumBonusGroups(juicer.bonuses, { attributes: { PS: 5 } }) };
  check('a class\'s dice beside a skill\'s flat bonus counts both',
    near(splitRoll(withSkills, [juicer], 'attributes', 'PS'), 12));

  // The same collect-not-overwrite rule inside one class: a bonus at level 1 and
  // another at_level for the same attribute both count once the level is reached.
  const twice = mk('rcc', ['  attributes: { PS: "1d4" }',
                          '  at_level:',
                          '    - { level: 5, attributes: { PS: "1d6" } }'].join(String.fromCharCode(10)));
  check('a level-1 and an at_level dice bonus for one attribute both survive',
    JSON.stringify(derive.diceBonuses(twice).PS) === '["1d4","1d6"]',
    JSON.stringify(derive.diceBonuses(twice).PS));
}
}
