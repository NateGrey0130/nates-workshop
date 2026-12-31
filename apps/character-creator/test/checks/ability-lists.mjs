// The abilities a class lists: which are offered beside a race, what the parser
// accepts, and where a natural ability is shown.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateCharacter } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { abilityGroupCounts, abilityGroupIndexFor, applyAbilities, combineClasses,
         parseClassMarkdown, abilityTouchesPool as abilityTouchesPoolOf }
  from '../../js/parser.js';
import { appDir, check, section, appPath, wantSection } from '../harness.mjs';

const SECTIONS = [
  'An occupation beside a race offers its own pick groups (BOOK-INGEST-AUDIT F125)',
  'Ability validation',
  'Natural abilities rendering',
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// js/derive.js is a classic script, so it is evaluated against a stand-in global.
const deriveWindow = {};
new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(deriveWindow, deriveWindow);
const derive = deriveWindow.derive;

section('An occupation beside a race offers its own pick groups (BOOK-INGEST-AUDIT F125)');
{
  // WHAT THE SERVER ALREADY DID, and the wizard did not. A pairing lists the
  // race's abilities and then the occupation's, so the composed class carries
  // both halves' groups and the count allows both - but the picker read the
  // race slot alone, and the occupation's group was never offered.
  const race = { id: 'r', name: 'R', category: 'rcc', special_abilities: [
    { name: 'Claws' }, { name: 'Tail' }, { choose: 1, from: ['Claws', 'Tail'] }] };
  const occ = { id: 'o', name: 'O', category: 'occ', special_abilities: [
    { name: 'Mental Bonus (I.Q.)', bonuses: { attributes: { IQ: '1d4' } } },
    { name: 'Mental Bonus (M.E.)', bonuses: { attributes: { ME: '1d4' } } },
    { name: 'Thick Hide', bonuses: { pools: { sdc: '2d6' } } },
    { choose: 1, from: ['Mental Bonus (I.Q.)', 'Mental Bonus (M.E.)', 'Thick Hide'] }] };
  const paired = combineClasses(race, occ);
  const groups = paired.special_abilities.filter((e) => e.choose);
  check('a pairing carries the race\'s groups and then the occupation\'s',
    groups.length === 2 && groups[0].from[0] === 'Claws' && groups[1].from.length === 3);
  const count = (abilities) => validateCharacter({ character: { level: 1 }, cls: paired, skills: [],
    attributes: {}, abilities, catalog: new Map() }).violations.filter((x) => x.rule === 'ability_count');
  check('and the server allows one pick from each half',
    count(['Claws', 'Mental Bonus (M.E.)']).length === 0 && count(['Claws', 'Tail', 'Mental Bonus (M.E.)']).length === 1);
  // Counted against the OCCUPATION's own class, a race's pick belongs to no
  // group of it - which is what lets each picker count only its own side.
  check('counted against the occupation alone, the race\'s pick is in none of its groups',
    String(abilityGroupCounts(occ, ['Claws', 'Mental Bonus (M.E.)'])) === '1'
    && abilityGroupIndexFor(occ, 'Claws') === -1 && abilityGroupIndexFor(race, 'Mental Bonus (M.E.)') === -1);
  // The occupation's dice are rolled from the occupation alone, with its own
  // picks applied; a race's pick has no definition there and adds nothing.
  const occWithPick = applyAbilities(occ, ['Claws', 'Mental Bonus (M.E.)']);
  check('the occupation\'s roll sees its own pick\'s dice and not the race\'s pick',
    occWithPick.bonuses?.attributes?.ME === '1d4' && occWithPick.bonuses?.attributes?.IQ === undefined
    && derive.diceBonuses(occWithPick).ME === '1d4'
    && occWithPick.abilities_taken.find((a) => a.name === 'Claws')?.granted === false);
  check('and a pick that touches a pool is known to, so the pools are cleared',
    occ.special_abilities.filter((d) => d.name).map((d) => abilityTouchesPoolOf(d)).join() === 'false,false,true');

  // THE WIZARD, pinned by source: every picker handler takes a side and reads
  // its class through one function.
  const appSrc = readFileSync(appPath('app.js'), 'utf8');
  check('the picker reads the class for its side, the occupation with its variant',
    /const abilityClass = \(side\) => \(side === 'occ' \? occAbilityClass\(\) : S\.rcc\);/.test(appSrc)
    && /function occAbilityClass\(\) \{[\s\S]{0,200}applyVariant\(occ, S\.occVariant\)/.test(appSrc)
    && /function abilityPicker\(side = 'rcc'\)/.test(appSrc));
  check('the Occupation step draws the occupation\'s picker, and only once one is chosen',
    /\$\{occPicker\(\)\}\s+\$\{S\.occ \? abilityPicker\('occ'\) : ''\}/.test(appSrc));
  check('its buttons name their side, so they count the occupation\'s groups',
    /onclick="takeAbility\('\$\{escJs\(name\)\}'\$\{sideArg\}\)"/.test(appSrc)
    && /onclick="dropAbility\('\$\{escJs\(name\)\}'\$\{sideArg\}\)"/.test(appSrc)
    && (appSrc.match(/onclick="rollAbilityGroup\(\$\{gi\}\$\{sideArg\}\)"/g) || []).length === 2);
  check('take, drop and roll all read that side\'s class',
    /function takeAbility\(name, side = 'rcc'\) \{\s+const cls = abilityClass\(side\);/.test(appSrc)
    && /function dropAbility\(name, side = 'rcc'\)/.test(appSrc)
    && /function rollAbilityGroup\(gi, side = 'rcc'\) \{\s+const cls = abilityClass\(side\);/.test(appSrc));
  check('no picker handler still counts against the race slot by name',
    !/abilityGroupIndexFor\(S\.rcc, n\) === gi/.test(appSrc)
    && !/const gi = abilityGroupIndexFor\(S\.rcc, name\);/.test(appSrc));
  // This step comes AFTER the attributes are rolled and nothing recomposes
  // between it and Skills, so a pick here rebuilds the class and clears what
  // it moved.
  check('a pick from the occupation recomposes, re-rolls its dice, and clears pools and moved attributes',
    /function occAbilitiesChanged\(\) \{\s+const dice = S\.cls\?\.attribute_dice;\s+recompose\(\);\s+rollOccBonuses\(\);\s+clearRolledPools\(\);\s+clearAttrsWhoseDiceChanged\(dice\);/.test(appSrc)
    && (appSrc.match(/if \(side === 'occ'\) occAbilitiesChanged\(\);/g) || []).length === 4);
  check('the occupation\'s dice roll with its picks applied',
    /rollDiceBonusesOf\(applyAbilities\(applyVariant\(occ, S\.occVariant\), S\.abilities\)\)/.test(appSrc));
  check('changing the occupation drops the picks that were the old one\'s, unless the race offers the name',
    /function dropOccAbilityPicks\(\) \{[\s\S]{0,420}return !old\.has\(key\) \|\| race\.has\(key\);/.test(appSrc));
  check('and the step does not let the player on while one of its groups is owed a pick',
    /const occCls = occAbilityClass\(\);[\s\S]{0,360}abilityGroupOwed\(g\) - \(held\[gi\] \|\| 0\)[\s\S]{0,200}for \$\{occCls\.name\} to continue/.test(appSrc));
  check('the rail\'s forward jump asks the same gate as the step\'s Next button',
    /if \(i === ST\.OCCUPATION\) return occBlocker\(\);/.test(appSrc));

  // The Attributes and Morphus steps the same way. The rail's copy of the
  // Attributes rule read `S.cls.requirements.attributes`, a key no class has,
  // and ignored an overspent point-buy pool; the Morphus step had no case.
  {
    const rail = appSrc.match(/function stepBlocker\(i\) \{[\s\S]*?\n\}/)?.[0] || '';
    check('the rail asks the Attributes step\'s own gate',
      /if \(i === ST\.ATTRIBUTES\) return attributesBlocker\(\)\.why;/.test(rail));
    check('and the Morphus step\'s', /if \(i === ST\.MORPHUS\) return morphusBlocker\(\) \|\| '';/.test(rail));
    check('the rail restates no attribute rule of its own', !/S\.attrs/.test(rail));
    check('the Attributes step reads the same gate for its Next button',
      /const \{ missing, unmet, over, why: attrWhy \} = attributesBlocker\(\);\s+const usesPB[^\n]*\s+const canNext = !attrWhy;/.test(appSrc));

    // The gate itself, run rather than read: lifted out of app.js with the four
    // names it closes over supplied.
    const gateSrc = appSrc.match(/function attributesBlocker\(\) \{[\s\S]*?\n\}/)?.[0] || '';
    check('attributesBlocker is found', gateSrc.length > 0);
    const gate = (S, spent = 0, absent = []) => new Function('S', 'ATTRS', 'attrAbsent', 'pbSpent', 'PB_POOL',
      `${gateSrc}; return attributesBlocker();`)(S, ['IQ', 'PS', 'PE'], (a) => absent.includes(a), () => spent, 40);
    const cls = { attribute_requirements: { PS: 12 } };
    check('a missed class minimum blocks, and says which',
      gate({ cls, attrs: { IQ: 9, PS: 11, PE: 9 } }).why === 'Class minimum not met: PS 12+.');
    check('an attribute still to roll blocks first',
      gate({ cls, attrs: { IQ: 9, PS: 14 } }).why === 'Still to roll or enter: PE.');
    check('an overspent point-buy pool blocks', /overspent/.test(gate({ cls, attrs: { IQ: 9, PS: 14, PE: 9 } }, 41).why));
    check('an attribute the class does not have is not waited for',
      gate({ cls, attrs: { IQ: 9, PS: 14 } }, 0, ['PE']).why === '');
    check('and a met build passes', gate({ cls, attrs: { IQ: 9, PS: 12, PE: 9 } }).why === '');
  }
  const dropFn = appSrc.slice(appSrc.indexOf('function dropOccAbilityPicks()'), appSrc.indexOf('function pickOcc(id)'));
  check('an occupation released by a dropped ability loses its picks too, before the slot is cleared',
    /dropOccAbilityPicks\(\);\s+S\.occ = null; S\.occVariant = null;/.test(appSrc)
    && /if \(\(id \|\| null\) !== S\.occ\) dropOccAbilityPicks\(\);\s+S\.occ = id \|\| null;/.test(appSrc)
    && /occAbilityClass\(\)/.test(dropFn));
  check('and a change of stage re-rolls the occupation\'s dice, as a change of occupation does',
    /S\.occVariant = id \|\| null;\s+recompose\(\);\s+rollOccBonuses\(\);/.test(appSrc));
  check('the Race step\'s picker and gate still read the race slot',
    /const held = abilityGroupCounts\(S\.rcc, S\.abilities\);\s+const short = abilityGroups\(S\.rcc\)/.test(appSrc));
}

section('Ability validation');
{
  const cls = parseClassMarkdown([
    '---', 'id: g', 'name: G', 'system: rifts', 'source_book: b', 'category: rcc',
    'special_abilities:',
    '  - name: "Fly"', '    description: "x"',
    '  - name: "Shape Shifter"', '    description: "x"', '    repeatable: true',
    '  - name: "Super-Tough"', '    description: "x"',
    '    bonuses: { pools: { mdc: "3d4x10" } }',
    '  - { choose: 2, from: ["Fly", "Shape Shifter", "Super-Tough"] }',
    '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10))).data;
  const v = (abilities) => validateCharacter({
    character: { level: 1 }, cls, skills: [], attributes: {}, abilities, catalog: new Map() });
  // The fixture race grants nothing, so 1c25f's no_occupation warning fires on
  // every call - by design. Scope these assertions to the ability rules, and
  // pin that the only other emission really is that one.
  const rules = (r) => r.violations.map((x) => x.rule).concat(r.warnings.map((x) => '~' + x.rule))
    .filter((x) => x.includes('ability'));
  check('the only non-ability emission is the expected no_occupation warning', (() => {
    const r = validateCharacter({ character: { level: 1 }, cls, skills: [], attributes: {}, abilities: [], catalog: new Map() });
    const rest = r.violations.map((x) => x.rule).concat(r.warnings.map((x) => x.rule))
      .filter((x) => !x.includes('ability'));
    return rest.join(',') === 'no_occupation';
  })());

  check('the allowed count is enforced',
    rules(v(['Fly', 'Super-Tough', 'Shape Shifter'])).includes('ability_count'));
  check('and the message says both numbers',
    /3 chosen powers, but this class allows 2/.test(
      v(['Fly', 'Super-Tough', 'Shape Shifter']).violations[0].message));
  check('an exact pick is clean', rules(v(['Fly', 'Super-Tough'])).length === 0);
  check('no abilities at all is clean (every pre-#81 character)',
    rules(v(undefined)).length === 0 && rules(v([])).length === 0);

  check('a non-repeatable power taken twice is refused',
    rules(v(['Fly', 'Fly'])).includes('ability_repeat'));
  check('a repeatable one taken twice is fine',
    rules(v(['Shape Shifter', 'Shape Shifter'])).length === 0);
  check('a repeatable one taken a third time warns rather than blocks', (() => {
    const r = v(['Shape Shifter', 'Shape Shifter', 'Shape Shifter']);
    return r.violations.some((x) => x.rule === 'ability_count')   // 3 > 2, separately
      && !r.violations.some((x) => x.rule === 'ability_repeat')
      && r.warnings.some((x) => x.rule === 'ability_repeat');
  })());

  check('a power the class does not offer warns, never blocks', (() => {
    const r = v(['Fly', 'Parental Gift']);
    return r.violations.length === 0 && r.warnings.some((x) => x.rule === 'ability_unknown');
  })());

  // A { name, gm: true } entry is a ruling, not a pick - the Demigod's "most
  // have ONE extra power, similar to the godly parent's" is assigned by hand.
  check('a G.M.-assigned power does not spend the allowance',
    rules(v(['Fly', 'Super-Tough', { name: 'Shape Shifter', gm: true }])).length === 0);
  check('nor is it checked against the offered list',
    rules(v([{ name: 'Wrath of the Father', gm: true }])).length === 0);
  check('but holding a non-repeatable power twice is twice, whoever granted it',
    rules(v(['Fly', { name: 'Fly', gm: true }])).includes('ability_repeat'));

  // And the composer honours the ruling: a G.M.-assigned power still grants.
  const granted = applyAbilities(cls, [{ name: 'Super-Tough', gm: true }]);
  check('a G.M.-assigned power still grants its bonuses',
    granted.bonuses?.pools?.mdc === '3d4x10');
  check('and the sheet can see whose it was',
    granted.abilities_taken[0].gm === true && granted.abilities_taken[0].granted === true);
  check('a plain pick carries no gm flag',
    applyAbilities(cls, ['Super-Tough']).abilities_taken[0].gm === undefined);
}

// ---------- 1c25h. Natural abilities reach the player ----------
// What a class simply HAS, as opposed to what is chosen. Four classes carry
// these (Demigod, Ley Line Walker, Glitter Boy, Priest of Light) and until
// now they appeared nowhere - not on the sheet, not in the wizard's class
// detail. Composition already concatenated both halves; only display was
// missing.
section('Natural abilities rendering');
{
  const mk = (extra) => parseClassMarkdown([
    '---', 'id: t', 'name: T', 'system: rifts', 'source_book: b']
    .concat(extra)
    .concat(['---', '', '## Lore', '', 'x', '']).join('\n')).data;

  const race = mk(['category: rcc', 'natural_abilities:',
    '  - { name: "Regeneration", description: "Heals fast." }']);
  const occ = mk(['category: occ', 'natural_abilities:',
    '  - { name: "Sense Ley Line", description: "Feels the line." }']);

  const both = combineClasses(race, occ);
  check('composition concatenates natural abilities from both halves',
    both.natural_abilities?.length === 2
      && both.natural_abilities[0].name === 'Regeneration'
      && both.natural_abilities[1].name === 'Sense Ley Line');
  check('a half with none contributes none',
    combineClasses(mk(['category: rcc']), occ).natural_abilities?.length === 1);

  // The sheet lists them beside the chosen powers, and the wizard's class
  // detail shows them to a player still deciding. Source pins, same idiom as
  // 1c25f: the render path is browser-only, so the test reads the source.
  const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet renders natural abilities',
    /function naturalAbilities\(cls\)/.test(sheetSrc)
      && /\$\{naturalAbilities\(cls\)\}/.test(sheetSrc));
  const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('the wizard class detail renders them too',
    /function naturalAbilityList\(list\)/.test(appSrc)
      && /naturalAbilityList\(c\.natural_abilities\)/.test(appSrc));
  check('both tolerate a bare-string entry',
    /typeof a === 'string' \? a : a\?\.name/.test(sheetSrc)
      && /typeof a === 'string' \? a : a\?\.name/.test(appSrc));
}
}
