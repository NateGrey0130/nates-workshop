// One composed class out of a race, an occupation and what sits on them.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { composeClass } from '../../js/compose.js';
import { applyAbilities, combineClasses, parseClassMarkdown } from '../../js/parser.js';
import { appDir, repoRoot, check, section, siblingAppDirs, wantSection } from '../harness.mjs';

const SECTIONS = [
  'Magic composition',
  'Psionics composition',
  'Class composition',
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Magic composition');
{
  // BOOK-INGEST-AUDIT.md F14. F10 excluded magic saying no race/O.C.C. pair
  // states both. Thirteen races and eighteen occupations did on 2026-08-31 -
  // 234 pairs - and the line was worse than the psionics bug beside it:
  // psionics at least gave the RACE the tie, magic handed the occupation the
  // win with no comparison.
  const mk = (cat, magic) => parseClassMarkdown(
    `---\nid: t-${cat}\nname: T\nsystem: rifts\nsource_book: B\ncategory: ${cat}\nmagic:\n${magic}\n---\n\n## Lore\n\nx\n`).data;

  const race = mk('rcc', `  type: "spell"
  spells: ["Globe of Daylight", "Cloud of Smoke"]
  spells_starting: 10
  spell_levels_allowed: [1, 2, 3, 4]`);
  const occ = mk('occ', `  type: "elemental"
  spells: ["Cloud of Smoke", "Fire Bolt"]
  spells_starting: 3
  spell_levels_allowed: [1]`);
  const both = combineClasses(race, occ).magic;

  check('a race and an occupation both stating magic keep both', (both.spells || []).length === 3);
  check('and a spell both grant is held once',
    both.spells.filter((n) => n === 'Cloud of Smoke').length === 1);

  // THE TYPE IS A KIND, NOT A DEGREE - the one real difference from psionics.
  // `spell`, `elemental`, `druid`, `intuitive` are how a character casts, so
  // there is no stronger to compute and the occupation's statement wins.
  check('the type is the occupation\'s, because it is a kind and not a degree',
    both.type === 'elemental');

  // A count takes the higher, the reading F10 arrived at: taking the
  // occupation's is LOWER in 35 of the 108 live pairs that state both.
  check('a count takes the higher of the two', both.spells_starting === 10);

  // The level set is WIDENED. Taking the occupation's drops a level the race
  // allows in 19 of the 28 pairs stating both - an entrancer who becomes a
  // Warlock would lose levels 2, 3 and 4 from its own page.
  check('the allowed spell levels are unioned and sorted',
    JSON.stringify(both.spell_levels_allowed) === JSON.stringify([1, 2, 3, 4]));

  // So are the TRADITIONS a level-gated pick may reach (BOOK-INGEST-AUDIT F57),
  // for the same reason: an ocean-magic race must not lose its allowance to an
  // occupation that states its own.
  const oceanRace = mk('rcc', `  type: "spell"
  spells_starting: 2
  spell_levels_allowed: [1]
  spell_traditions_allowed: ["ocean"]`);
  const cloudOcc = mk('occ', `  type: "spell"
  spells_starting: 1
  spell_levels_allowed: [1]
  spell_traditions_allowed: ["Cloud", "ocean"]`);
  check('the allowed spell traditions are unioned, deduplicated and lower-cased',
    JSON.stringify(combineClasses(oceanRace, cloudOcc).magic.spell_traditions_allowed)
      === JSON.stringify(['ocean', 'cloud']));

  check('one side alone is untouched', (() => {
    const bare = parseClassMarkdown('---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\n---\n\n## Lore\n\nx\n').data;
    return combineClasses(race, bare).magic.spells_starting === 10
      && combineClasses(parseClassMarkdown('---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: rcc\n---\n\n## Lore\n\nx\n').data, occ).magic.spells_starting === 3;
  })());

  check('an unenumerated key survives the merge', (() => {
    const withLists = mk('occ', '  type: "spell"\n  spell_lists: ["Ley Line"]');
    return combineClasses(race, withLists).magic.spell_lists[0] === 'Ley Line';
  })());

  // A superseding class that states magic does not merge in the race's - the
  // same exception it makes everywhere else (F11), and the chosen outcome (Nate,
  // 2026-12-28). demon-knight is the live case: it carries the flag and states
  // magic; cosmo-knight and ojahee-borg carry it and state none.
  check('a superseding class takes its own magic outright', (() => {
    const reborn = parseClassMarkdown(
      '---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\nsupersedes_race: true\nmagic:\n  type: "druid"\n  spells_starting: 2\n---\n\n## Lore\n\nx\n').data;
    const c = combineClasses(race, reborn).magic;
    return c.type === 'druid' && c.spells_starting === 2 && !c.spells;
  })());

  // Both merges share one union helper, because they ask the same question of
  // different columns and the pair written twice is the pair that drifts.
  const src = readFileSync(join(repoRoot, 'apps', 'character-creator', 'js', 'combine.js'), 'utf8');
  check('the psionics and magic merges share one union helper',
    (src.match(/unionByName\(/g) || []).length >= 4 && (src.match(/function unionByName/g) || []).length === 1);
}

section('Psionics composition');
{
  // BOOK-INGEST-AUDIT.md F10. `combineClasses` used to CHOOSE between a race's
  // psionics block and an occupation's, and the comparison was strictly
  // greater, so a TIE handed the whole thing to the race and the occupation's
  // powers, picks, schedule, categories and I.S.P. formula were all discarded.
  //
  // A race says what a member of that race is born with; an occupation says
  // what training adds. They are two sentences, not rival answers to one
  // question.
  const mk = (cat, psi) => parseClassMarkdown(
    `---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: ${cat}\npsionics:\n${psi}\n---\n\n## Lore\n\nx\n`).data;

  const race = mk('rcc', `  type: major
  isp_base: "1d4x10"
  powers: ["Sixth Sense", "Mind Block"]
  powers_starting: 8
  categories_allowed: ["Healing", "Physical", "Sensitive"]
  powers_schedule:
    - { level: 3, count: 1 }`);
  const occ = mk('occ', `  type: major
  isp_base: "3d6x10"
  powers: ["Mind Block", "Telekinesis"]
  powers_starting: 2
  categories_allowed: ["Sensitive", "Super"]
  powers_schedule:
    - { level: 2, count: 1 }
    - { level: 4, count: 2 }`);
  const both = combineClasses(race, occ).psionics;

  // THE TIE IS THE WHOLE BUG. Before F10 this returned the race's block entire.
  check('a tie no longer discards the occupation', both.powers_schedule.length === 2);

  // Inventories add up.
  check('granted powers are unioned', both.powers.length === 3
    && ['Sixth Sense', 'Mind Block', 'Telekinesis'].every((n) => both.powers.includes(n)));
  check('and a power both sides grant is held once',
    both.powers.filter((n) => n === 'Mind Block').length === 1);
  check('allowed categories are unioned', both.categories_allowed.length === 4
    && both.categories_allowed.includes('Super') && both.categories_allowed.includes('Healing'));

  // Counts take the HIGHER, which is not what F10 asked for: preferring the
  // occupation's figure is LOWER in 89 of the 165 live pairs that state both,
  // so a psychic dragon hatchling would have dropped from eight starting
  // powers to one for studying as a Dog Boy - the exact loss F10 exists to stop.
  check('a count takes the higher of the two', both.powers_starting === 8);

  // A ladder is not a count and cannot be maxed. Running both would fire both
  // sets of grants at every threshold.
  check('a schedule takes the occupation\'s', both.powers_schedule[0].level === 2);
  check('and falls back to the race\'s when the occupation states none', (() => {
    const plain = mk('occ', '  type: major\n  isp_base: "2d6"');
    return combineClasses(race, plain).psionics.powers_schedule[0].level === 3;
  })());

  // The tier is the one thing the old code was right about, and the I.S.P.
  // formula travels with it. A tie goes to the occupation.
  check('the tier is the stronger of the two', (() => {
    const minor = mk('occ', '  type: minor\n  isp_base: "2d6"');
    return combineClasses(race, minor).psionics.type === 'major';
  })());
  check('and a stronger occupation raises it', (() => {
    const master = mk('occ', '  type: master\n  isp_base: "2d6"');
    return combineClasses(race, master).psionics.type === 'master';
  })());
  check('the I.S.P. formula follows the tier', (() => {
    const minor = mk('occ', '  type: minor\n  isp_base: "2d6"');
    return combineClasses(race, minor).psionics.isp_base === '1d4x10';
  })());
  check('and a tie gives it to the occupation', both.isp_base === '3d6x10');
  check('a winner stating no formula falls back rather than blanking it', (() => {
    const master = mk('occ', '  type: master');
    return combineClasses(race, master).psionics.isp_base === '1d4x10';
  })());

  // One side only is unchanged behaviour, and must stay that way.
  check('a race alone keeps its block', (() => {
    const plain = mk('occ', '  type: minor').psionics;
    void plain;
    const noPsi = parseClassMarkdown('---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\n---\n\n## Lore\n\nx\n').data;
    return combineClasses(race, noPsi).psionics.powers_starting === 8;
  })());
  check('an occupation alone keeps its block', (() => {
    const noPsi = parseClassMarkdown('---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: rcc\n---\n\n## Lore\n\nx\n').data;
    return combineClasses(noPsi, occ).psionics.powers_starting === 2;
  })());

  // A key neither F10 nor this function knows about must survive rather than be
  // silently dropped. `powers_from` is in the corpus exactly once, which is the
  // argument for spreading rather than enumerating.
  check('an unenumerated key survives the merge', (() => {
    const withFrom = mk('occ', '  type: major\n  isp_base: "2d6"\n  powers_from: ["Bio-Manipulation"]');
    return combineClasses(race, withFrom).psionics.powers_from[0] === 'Bio-Manipulation';
  })());

  // The SECOND site, which F10 does not mention. `applyAbilities` folded an
  // ability's psionics block with the same strict-greater rule, and its comment
  // claims it is the same rule composition uses - which F10 would have made
  // false. The Godling is the live case: a minor psychic whose "Super-Psionic
  // Powers" ability grants `{ type: master }` and nothing else, so choosing the
  // ability's block outright replaced its I.S.P. formula with none at all.
  check('an ability raises the tier without erasing the class block', (() => {
    const cls = parseClassMarkdown(`---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\npsionics:\n  type: minor\n  isp_base: "M.E. number plus 1D6x10"\nspecial_abilities:\n  - name: "Super-Psionic Powers"\n    description: "d"\n    psionics: { type: master }\n---\n\n## Lore\n\nx\n`).data;
    const after = applyAbilities(cls, [{ name: 'Super-Psionic Powers' }]).psionics;
    return after.type === 'master' && after.isp_base === 'M.E. number plus 1D6x10';
  })());
}

// ---------- 1c29. One place composes a class ----------
// A fixed order of steps, listed in js/compose.js's header. Six sites used to do
// this by hand and agreed only by luck; adding the psionics step missed one, and
// the sheet showed a rolled major psychic the wrong save target while level-up
// had it right.
section('Class composition');
{
  const mk = (id, cat, extra) => parseClassMarkdown(
    `---\nid: ${id}\nname: ${id}\nsystem: palladium-fantasy\nsource_book: B\ncategory: ${cat}\n${extra}\n---\n\n## Lore\n\nx\n`).data;

  const dragon = mk('dragon', 'rcc', `mdc_base: "1d4x100"
skills:
  occ_related_skills:
    count: 8
    categories: ["Wilderness"]
variants:
  - { id: hatchling, name: "Dragon Hatchling", mdc_base: "1d4x10" }`);
  const bowman = mk('bowman', 'occ', 'hit_points_base: "P.E. + 1d6 per level"');

  check('nothing in, nothing out', composeClass() === null && composeClass({}) === null);
  check('a race alone composes to itself', (() => {
    const c = composeClass({ rcc: dragon });
    return c.id === 'dragon' && !c.occ_id;
  })());
  check('an occupation alone still resolves',
    composeClass({ occ: bowman })?.id === 'bowman');

  check('the variant is applied', (() => {
    const c = composeClass({ rcc: dragon, character: { class_variant: 'hatchling' } });
    return c.mdc_base === '1d4x10' && c.name === 'Dragon Hatchling';
  })());
  check('race and occupation compose', (() => {
    const c = composeClass({ rcc: dragon, occ: bowman });
    return c.occ_id === 'bowman' && /dragon/i.test(c.name) && /bowman/i.test(c.name);
  })());

  // The step that was missed when it was added.
  check('a rolled psychic tier is folded in', (() => {
    const c = composeClass({ rcc: dragon, occ: bowman, character: { psychic_tier: 'minor' } });
    return c.psionics?.type === 'minor' && c.psionics.from_roll === true;
  })());
  check('no roll leaves psionics alone',
    composeClass({ rcc: dragon, occ: bowman }).psionics === undefined);

  // Order matters: the variant must land before the composition, or a
  // hatchling's M.D.C. would be overwritten by the base class's.
  check('the variant is applied before composing', (() => {
    const c = composeClass({ rcc: dragon, occ: bowman, character: { class_variant: 'hatchling' } });
    return c.mdc_base === '1d4x10';
  })());
  // And the psionics fold must come last, after the O.C.C. has contributed its
  // related-skill count, or a major psychic's halving would hit the wrong number.
  check('psionics fold after composition', (() => {
    const withOcc = mk('scholar', 'occ', 'skills:\n  occ_related_skills:\n    count: 6\n    categories: ["Science"]');
    const c = composeClass({ rcc: dragon, occ: withOcc, character: { psychic_tier: 'major' } });
    // The OCCUPATION supplies related allowances, so composing gives its 6, and
    // the major psionic halves that to 3. Folding psionics first would have
    // halved the dragon's 8 instead and landed on 4.
    return c.skills.occ_related_skills.count === 3;
  })());

  // The whole point: no caller re-implements the sequence. Every page script and
  // every function is in scope — a page that does not compose a class today is
  // exactly the one that will grow the need tomorrow. Only the two files the
  // sequence is BUILT from are exempt: js/combine.js declares combineClasses
  // (parser.js only re-exports it) and compose.js is the one legitimate caller.
  check('no source file composes a class by hand', (() => {
    const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(join(dir, e.name)) : (e.name.endsWith('.js') ? [join(dir, e.name)] : []));
    const exempt = new Set([join(appDir, 'js', 'combine.js'), join(appDir, 'js', 'compose.js')]);
    const files = [
      ...readdirSync(appDir, { withFileTypes: true })
        .filter((e) => e.isFile() && e.name.endsWith('.js'))
        .map((e) => join(appDir, e.name)),
      ...walk(join(appDir, 'js')),
      ...siblingAppDirs.flatMap(walk),
      ...walk(join(appDir, '..', '..', 'functions', 'api', 'character-creator')),
    ].filter((f) => !exempt.has(f));
    const bad = files.filter((f) => readFileSync(f, 'utf8').includes('combineClasses('));
    if (bad.length) console.log('    composing by hand:', bad.join(', '));
    return bad.length === 0;
  })(), 'use composeClass() instead');
}
}
