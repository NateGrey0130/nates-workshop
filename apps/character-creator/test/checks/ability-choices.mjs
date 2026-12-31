// A class ability the player chooses: the group it counts against, what it
// grants, and a bonus on one that nothing offers.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ABILITY_GRANTS, abilityGroupCounts, abilityGroupIndexFor, abilityOccOptions,
         abilityRollBands, abilityRollMatches, applyAbilities, parseClassMarkdown }
  from '../../js/parser.js';
import { appDir, check, section, wantSection } from '../harness.mjs';

const SECTIONS = [
  'Ability choice groups count PER GROUP (BOOK-INGEST-AUDIT F98)',
  'Chosen ability fragments',
  'Bonuses on an ability nobody picks',
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Ability choice groups count PER GROUP (BOOK-INGEST-AUDIT F98)');
{
  // A pick belongs to the group that OFFERS it. `abilityPicker` used to compare
  // the character's TOTAL pick count against one group's `choose`, so on a
  // class with more than one group the first pick disabled every remaining `+`
  // button - the Heroes Unlimited Alien has four groups of `choose: 1` and a
  // player could take one of the four. Nothing in this suite touched the picker
  // before F98, which is why a live defect on two published classes was found
  // by an audit rather than by a run.
  const cls = parseClassMarkdown(['---', 'id: t', 'name: T', 'system: rifts', 'source_book: b',
    'category: occ', 'hit_points_base: "P.E. + 1D6 per level"', 'sdc_base: "3D6"', 'special_abilities:',
    '  - { choose: 1, from: ["Alpha", "Beta"], note: "Step one." }',
    '  - { choose: 2, from: ["Gamma", "Delta", "Epsilon"] }',
    '  - name: "Alpha"', '    description: "a"',
    '  - name: "Gamma"', '    description: "g"',
    '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10))).data;

  check('a pick is attributed to the group that offers it',
    abilityGroupIndexFor(cls, 'Alpha') === 0 && abilityGroupIndexFor(cls, 'Delta') === 1);
  check('and matching ignores case and surrounding space, as every other name lookup here does',
    abilityGroupIndexFor(cls, '  gAmMa  ') === 1);
  check('a name no group offers belongs to none, rather than to the first',
    abilityGroupIndexFor(cls, 'Assigned By The G.M.') === -1);

  check('counts start at zero per group', String(abilityGroupCounts(cls, [])) === '0,0');
  check('and a pick counts against ITS group only',
    String(abilityGroupCounts(cls, ['Alpha'])) === '1,0'
    && String(abilityGroupCounts(cls, ['Alpha', 'Delta'])) === '1,1'
    && String(abilityGroupCounts(cls, ['Gamma', 'Delta'])) === '0,2');
  check('an unoffered pick is counted against no group, so it cannot fill one',
    String(abilityGroupCounts(cls, ['Assigned By The G.M.'])) === '0,0');

  // THE ROLL BUTTON. A pick-one group whose option names carry percentile bands
  // is a table the book rolls on, and the wizard offers the dice for it. The
  // bands are read from the names, so these pin what counts as a table.
  const table = { choose: 1, from: ['Kind (01-50): A', 'Kind (51-70): B', 'Kind (51-70): C',
    'Kind (71-00): D', 'Kind: none (table not used)'] };
  const bands = abilityRollBands(table);
  check('a pick-one group named for bands that cover 1-100 is rollable, and 00 closes at 100',
    Array.isArray(bands) && bands.length === 4 && bands[3].lo === 71 && bands[3].hi === 100);
  check('a roll lands on the option whose band holds it',
    String(abilityRollMatches(bands, 1)) === 'Kind (01-50): A'
    && String(abilityRollMatches(bands, 50)) === 'Kind (01-50): A'
    && String(abilityRollMatches(bands, 100)) === 'Kind (71-00): D');
  check('and on BOTH options where the book prints two for one band, so the player chooses',
    abilityRollMatches(bands, 60).length === 2);
  check('an option with no band is never what a roll lands on',
    [1, 50, 60, 100].every((n) => !abilityRollMatches(bands, n).includes('Kind: none (table not used)')));
  check('a table with a hole in it is not rollable, rather than rollable-sometimes',
    abilityRollBands({ choose: 1, from: ['K (01-50): A', 'K (61-00): B'] }) === null);
  check('nor is a group with no bands, a choose-2 group, or a named ability',
    abilityRollBands(cls.special_abilities[0]) === null
    && abilityRollBands({ choose: 2, from: ['K (01-50): A', 'K (51-00): B'] }) === null
    && abilityRollBands({ name: 'K (01-50): A' }) === null);

  // THE REGRESSION ITSELF: with one pick held, the TOTAL (1) has reached group
  // 0's limit (choose 1) while group 1 is still empty. The old code read the
  // total here and closed group 1. The premise is the fixture's own shape and
  // is not asserted; what the app does with it is.
  {
    const held = ['Alpha'];
    const groups = cls.special_abilities.filter((e) => e && e.choose);
    const counts = abilityGroupCounts(cls, held);
    check('with one pick held, group 1 is still empty and still open, which is the fix',
      (counts[1] || 0) === 0 && (counts[1] || 0) < (+groups[1].choose || 1));
    check('and a second group stays open until ITS OWN limit is reached',
      (abilityGroupCounts(cls, ['Alpha', 'Gamma'])[1] || 0) < 2
      && (abilityGroupCounts(cls, ['Alpha', 'Gamma', 'Delta'])[1] || 0) === 2);
  }

  // Two groups can offer one name - the N&S Demon Hunter's Body Hardening
  // exercises do (db/add-ns-demon-hunter-class.sql) - and that has a defined
  // answer rather than an undefined one.
  const dup = parseClassMarkdown(['---', 'id: d', 'name: D', 'system: rifts', 'source_book: b',
    'category: occ', 'hit_points_base: "P.E. + 1D6 per level"', 'sdc_base: "3D6"', 'special_abilities:',
    '  - { choose: 1, from: ["Shared"] }',
    '  - { choose: 1, from: ["Shared"] }',
    '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10))).data;
  check('where two groups offer one name the EARLIER group takes the pick',
    abilityGroupIndexFor(dup, 'Shared') === 0 && String(abilityGroupCounts(dup, ['Shared'])) === '1,0');

  // The render path is browser-only, so this half is a text check on app.js -
  // the same compensation `rendered-ui.mjs` makes, and it names its symptom.
  const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  const picker = appSrc.slice(appSrc.indexOf("function abilityPicker(side = 'rcc')"),
    appSrc.indexOf('function abilityDef('));
  check('the picker reads a PER-GROUP count rather than the length of every pick',
    /abilityGroupCounts\(/.test(picker) && !/const picked = S\.abilities\.length/.test(picker),
    picker.slice(0, 400));
  check('and it renders the group note, which twelve live groups carry and none could show',
    /g\.note/.test(picker));
  const take = appSrc.slice(appSrc.indexOf('function takeAbility('), appSrc.indexOf('function dropAbility('));
  check('and taking one is bounded by the OWNING group rather than by the sum of every group',
    /abilityGroupIndexFor\(/.test(take) && /abilityGroupCounts\(/.test(take), take);
}

// ---------- 1c25e. Chosen ability fragments ----------
// A power the player picks, carrying what it grants. Chosen on the CLASS step,
// before attributes and pools are rolled, because the Godling's Super-Tough is
// +1D6 P.E. AND +3D4x10 M.D.C. - choosing later would re-roll what was read.
section('Chosen ability fragments');
{
  const lines = (...a) => a.join(String.fromCharCode(10));
  const src = lines(
    '---', 'id: godling', 'name: Godling', 'system: rifts', 'source_book: b', 'category: rcc',
    'mdc_base: "P.E. x 10"',
    'special_abilities:',
    '  - name: "Super-Tough"',
    '    description: "Add 1D6 to P.E. and 3D4x10 to M.D.C."',
    '    bonuses: { attributes: { PE: "1d6" }, pools: { mdc: "3d4x10" } }',
    '  - name: "Super-Psionic Powers"',
    '    description: "Two lesser categories."',
    '    psionics: { type: "master" }',
    '  - name: "Shape Shifter"',
    '    description: "One animal."',
    '    repeatable: true',
    '    on_repeat: "ANY normal animal."',
    '  - name: "Fly"',
    '    description: "Mystic flight."',
    '  - { choose: 3, from: ["Super-Tough", "Super-Psionic Powers", "Shape Shifter", "Fly"] }',
    '---', '', '## Lore', '', 'x', '');
  const parsed = parseClassMarkdown(src);
  check('a class with fragments parses cleanly', parsed.errors.length === 0, parsed.errors.join('; '));
  const cls = parsed.data;

  // FIVE since BOOK-INGEST-AUDIT F76 (migration 063). Pinned as a LIST rather
  // than a count, because the value of this check is that a key cannot be
  // added without someone reading applyAbilities - which is where a grant that
  // parses and is never folded in comes from.
  check('the grant keys are the five an ability may carry',
    ABILITY_GRANTS.join(',') === 'bonuses,psionics,magic,super_abilities,talents',
    ABILITY_GRANTS.join(','));

  // occ_options: an ability that names occupations (the Godling's Magic
  // Powers) turns its pick into a required occupation choice.
  const occCls = { special_abilities: [
    { name: 'Magic Powers', occ_options: ['ley-line-walker', 'mystic'] },
    { name: 'Fly' },
    { choose: 1, from: ['Magic Powers', 'Fly'] },
  ] };
  check('a chosen ability with occ_options demands an occupation',
    abilityOccOptions(occCls, ['Magic Powers'])?.options.join(',') === 'ley-line-walker,mystic');
  check('an unchosen one demands nothing', abilityOccOptions(occCls, ['Fly']) === null);
  check('and the check is case- and shape-tolerant',
    abilityOccOptions(occCls, [{ name: 'magic powers', gm: true }]) !== null);

  check('no picks leaves the class untouched', applyAbilities(cls, []) === cls);
  check('and undefined picks are the same', applyAbilities(cls, undefined) === cls);

  // related_skills_count: an ability that changes HOW MANY related skills the
  // class grants. BOOK-INGEST-AUDIT.md F24 - the Gypsy Gifted rolls one of four
  // psychic profiles, and two of them are master psionics who get NONE where
  // the other two get four.
  //
  // The ZERO is the whole point, so it is pinned specifically: a truthy check
  // would read 0 as "not set" and silently leave the class's four in place,
  // which is the bug rather than the fix.
  const branchCls = {
    skills: { occ_related_skills: { count: 4, categories: ['Rogue'] } },
    special_abilities: [
      { choose: 1, from: ['Major Gift', 'Master Gift'] },
      { name: 'Major Gift' },
      { name: 'Master Gift', related_skills_count: 0 },
    ],
  };
  const majorPick = applyAbilities(branchCls, ['Major Gift']);
  const masterPick = applyAbilities(branchCls, ['Master Gift']);
  check('an ability without related_skills_count leaves the count alone',
    majorPick.skills.occ_related_skills.count === 4);
  check('and one that sets it to ZERO is honoured, not read as unset',
    masterPick.skills.occ_related_skills.count === 0);
  check('the override is copy-on-write, so the class itself is untouched',
    branchCls.skills.occ_related_skills.count === 4);
  check('and it changes only the count, not what the class teaches',
    masterPick.skills.occ_related_skills.categories.join() === 'Rogue');

  const one = applyAbilities(cls, ['Super-Tough']);
  check('a fragment contributes its attribute bonus', one.bonuses?.attributes?.PE === '1d6');
  check('and its pool bonus', one.bonuses?.pools?.mdc === '3d4x10');
  check('the class keeps its own pool formula', one.mdc_base === 'P.E. x 10');
  check('what was taken is recorded for the sheet',
    one.abilities_taken?.length === 1 && one.abilities_taken[0].granted === true);

  // Duplicates are the point: the books give a second take a different meaning.
  const twice = applyAbilities(cls, ['Shape Shifter', 'Shape Shifter']);
  check('a repeated pick is counted, not collapsed',
    (twice.abilities_taken || []).map((a) => a.times).join(',') === '1,2');
  check('on_repeat surfaces only on the second take',
    twice.abilities_taken[0].on_repeat === undefined
    && twice.abilities_taken[1].on_repeat === 'ANY normal animal.');

  const doubled = applyAbilities(cls, ['Super-Tough', 'Super-Tough']);
  check('a repeated fragment applies its bonuses again',
    JSON.stringify(doubled.bonuses?.pools?.mdc) === '["3d4x10","3d4x10"]',
    JSON.stringify(doubled.bonuses?.pools?.mdc));

  // The stronger-tier rule composing a race with an occupation uses, so an
  // ability can never make a psychic weaker.
  check('an ability can raise the psychic tier',
    applyAbilities(cls, ['Super-Psionic Powers']).psionics?.type === 'master');
  const alreadyMaster = { ...cls, psionics: { type: 'master', isp_base: '4d6x10' } };
  check('and does not overwrite a stronger one it already had',
    applyAbilities(alreadyMaster, ['Super-Psionic Powers']).psionics?.isp_base === '4d6x10');

  // Magic takes the same fold. Built on the class above with one more defined
  // ability, so the fold is what is under test and not the parser.
  {
    const gift = { name: 'Magic Gift', magic: { type: 'innate', spells: ['Globe of Daylight'], spells_starting: 5 } };
    const withGift = (magic) => ({ ...cls, magic, special_abilities: [...(cls.special_abilities || []), gift] });
    const taken = (magic) => applyAbilities(withGift(magic), ['Magic Gift']).magic;
    check('an ability\'s magic arrives whole on a class with none',
      taken(undefined)?.type === 'innate' && taken(undefined).spells_starting === 5);
    // The Godling's shape: `none` is a statement, and its magic is the
    // occupation the ability demands.
    check('a class whose magic is `type: none` is left as it states',
      JSON.stringify(taken({ type: 'none' })) === '{"type":"none"}');
    const caster = taken({ type: 'wizardry', spells: ['Blind'], spells_starting: 3 });
    check('a class that casts keeps its own type', caster.type === 'wizardry');
    check('and gains the ability\'s spells and the higher count',
      [...caster.spells].sort().join() === 'Blind,Globe of Daylight' && caster.spells_starting === 5,
      JSON.stringify(caster));
  }

  // Recorded even when nothing defines it, or the sheet would disagree with
  // what the player actually chose.
  const unknown = applyAbilities(cls, ['Something The Book Only Describes']);
  check('an undefined pick is recorded but grants nothing',
    unknown.abilities_taken?.[0]?.granted === false && unknown.bonuses === cls.bonuses);


  // Shape errors that would otherwise be stored and ignored.
  const badGrant = parseClassMarkdown(lines(
    '---', 'id: b', 'name: b', 'system: rifts', 'source_book: b', 'category: rcc',
    'special_abilities:', '  - name: "X"', '    bonuses: { combat: { strike: "quite a bit" } }',
    '---', '', '## Lore', '', 'x', ''));
  check('a fragment bonus is validated like any other',
    badGrant.errors.some((e) => e.includes('must be a number')), badGrant.errors.join('; '));
  const orphanRepeat = parseClassMarkdown(lines(
    '---', 'id: b', 'name: b', 'system: rifts', 'source_book: b', 'category: rcc',
    'special_abilities:', '  - name: "X"', '    on_repeat: "twice"',
    '---', '', '## Lore', '', 'x', ''));
  check('on_repeat without repeatable warns that it is unreachable',
    orphanRepeat.warnings.some((w) => w.includes('can never be reached')));
  const undefOption = parseClassMarkdown(lines(
    '---', 'id: b', 'name: b', 'system: rifts', 'source_book: b', 'category: rcc',
    'special_abilities:', '  - { choose: 1, from: ["Nothing Defines Me"] }',
    '---', '', '## Lore', '', 'x', ''));
  check('an option nothing defines warns rather than failing the class',
    undefOption.errors.length === 0
    && undefOption.warnings.some((w) => w.includes('grants nothing')));
}

section('Bonuses on an ability nobody picks');
{
  const parse = (lines) => parseClassMarkdown(['---', 'id: g', 'name: G', 'system: rifts',
    'source_book: b', 'category: occ', 'special_abilities:'].concat(lines)
    .concat(['---', '', '## Lore', '', 'x', '']).join(String.fromCharCode(10)));

  const inert = parse([
    '  - name: "Marks of Heritage"', '    description: "x"',
    '    bonuses: { pools: { ppe: 12 } }']);
  const warned = (r) => r.warnings.filter((w) => /not offered/.test(w));

  check('a bonus on an ability no choice group offers warns', warned(inert).length === 1);
  check('the warning names the ability', /Marks of Heritage/.test(warned(inert)[0]));
  check('and says where the bonus belongs instead', /class \(or its variant\)/.test(warned(inert)[0]));
  check('it is a warning, not an error - a G.M. can still assign it by name',
    inert.errors.length === 0);

  // The same block on an ability a choice group offers is exactly how the
  // Godling's powers work, and must stay silent.
  check('an ability the class offers as a choice does not warn', warned(parse([
    '  - name: "Marks of Heritage"', '    description: "x"',
    '    bonuses: { pools: { ppe: 12 } }',
    '  - { choose: 1, from: ["Marks of Heritage"] }'])).length === 0);

  // And an ability with no bonuses at all is prose, which is the common case.
  check('a description-only ability does not warn', warned(parse([
    '  - name: "Marks of Heritage"', '    description: "x"'])).length === 0);
}
}
