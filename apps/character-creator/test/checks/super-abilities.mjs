// Super abilities: the Heroes Unlimited power kind, from class to sheet.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { startingGroups } from '../../../../functions/api/character-creator/_lib/leveling.js';
import { validateCharacter }
  from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { unmodelledKeys } from '../../../../scripts/class-check-lib.mjs';
import { applyAbilities, combineClasses, parseClassMarkdown } from '../../js/parser.js';
import { appDir, appPath, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Super abilities'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- Super abilities ----------
// Heroes Unlimited's fifth power kind, and the R.C.C. half of D1's slot mapping:
// a Power Category sits in the race slot and grants super abilities, an
// Educational Level sits in the occupation slot and grants skill programs.
// See apps/character-creator/docs/surveys/heroes-unlimited-core.md G6.
//
// A super ability is a permanent trait with a range, a duration and a damage,
// NO cost and NO level - which is why it needed migration 057's own table
// rather than a spell row, and why every check below that would ask about a
// cost asks about a TIER instead.
section('Super abilities');
{
  const sup = (yaml) => parseClassMarkdown(
    `---\nid: t\nname: T\nsystem: heroes-unlimited\nsource_book: B\ncategory: rcc\n`
    + `super_abilities:\n${yaml}---\n\n## Lore\n\nx\n`);
  const split = '  abilities_starting: 2\n  abilities_starting_groups:\n'
    + '    - { count: 1, tiers: ["major"] }\n    - { count: 1, tiers: ["minor"] }\n';

  check('a well-formed block parses', sup(split).ok, JSON.stringify(sup(split).errors));
  check('and it is not reported as an unmodelled key',
    unmodelledKeys(sup(split).data).length === 0,
    unmodelledKeys(sup(split).data).join(', '));

  // The tier vocabulary is CLOSED at two, unlike a skill or psionic category.
  // A typo there is a rule nothing can satisfy, so the picker comes back empty
  // rather than merely short.
  check('an unknown tier is rejected',
    !sup('  abilities_starting: 1\n  tiers_allowed: ["mega"]\n').ok);
  check('an empty tiers_allowed is rejected',
    !sup('  abilities_starting: 1\n  tiers_allowed: []\n').ok);
  check('a group with no count is rejected',
    !sup('  abilities_starting_groups:\n    - { tiers: ["minor"] }\n').ok);
  check('a group naming an unknown tier is rejected',
    !sup('  abilities_starting_groups:\n    - { count: 1, tiers: ["huge"] }\n').ok);
  check('abilities must be a list of names',
    !sup('  abilities_starting: 1\n  abilities: 3\n').ok);

  // REFUSED RATHER THAN STORED. `pending_power_picks` has columns for a spell
  // level, a tradition, a category and a name list - none for a tier - so a
  // banked per-level grant would come back ungated and spend against the
  // whole catalog (364 rows when this was written, 2026-09-13). Nothing in
  // either book asks for one.
  check('a per-level grant is refused, not silently stored',
    !sup('  abilities_per_level: 1\n').ok);
  check('and so is a schedule',
    !sup('  abilities_schedule:\n    - { level: 4, count: 1 }\n').ok);

  // The silent-storage shape: parses, stores, grows a heading, offers nothing.
  check('a block that grants nothing warns',
    sup('  tiers_allowed: ["minor"]\n').warnings.some((w) => /grants no super abilities/.test(w)));

  // THE GATE REACHES THE PICKER. startingGroups is what both the wizard and the
  // create validator read, so a tier that does not survive it is a gate that
  // exists in the frontmatter and nowhere else.
  check('startingGroups splits the pick by tier', (() => {
    const g = startingGroups(sup(split).data, 'super');
    return g.length === 2 && g[0].count === 1 && g[0].tiers?.[0] === 'major'
        && g[1].tiers?.[0] === 'minor';
  })());
  check('a named list replaces the tier gate', (() => {
    const g = startingGroups(sup('  abilities_starting: 1\n'
      + '  abilities_from: ["Alter Physical Structure: Stone"]\n').data, 'super');
    return g.length === 1 && g[0].tiers === null && g[0].from?.length === 1;
  })());
  check('a class with no block offers no groups',
    startingGroups({ id: 'x' }, 'super').length === 0);

  // THE CARRY, and the three cases that are actually the explicit line's.
  //
  // A RACE's block needs no line at all: combineClasses opens with
  // `const out = { ...rcc }`, so it survives by the spread. Asserting it was
  // this section's one vacuous check - removing the line left it passing - and
  // it is kept below only as the baseline the other three are measured against.
  const plain = { id: 'o', name: 'O', skills: { occ_skills: [] } };
  check('a Power Category\'s block survives the merge', (() => {
    const merged = combineClasses({ ...sup(split).data, id: 'r', name: 'R' }, plain);
    return merged.super_abilities?.abilities_starting === 2
        && merged.super_abilities?.abilities_starting_groups?.length === 2;
  })());
  // This one is the line. `out` is seeded from the RACE, so an occupation's
  // block has no way into the composed class without it - the mirror of the
  // defect skill_programs shipped with, where the race's was the orphan.
  check('and so does an occupation\'s', (() => {
    const merged = combineClasses({ id: 'r', name: 'R', skills: { occ_skills: [] } },
                                  { ...sup(split).data, id: 'o', name: 'O' });
    return merged.super_abilities?.abilities_starting === 2;
  })());
  check('two blocks ADD rather than one winning', (() => {
    const race = { ...sup('  abilities_starting: 2\n').data, id: 'r', name: 'R' };
    const occ = { ...sup('  abilities_starting: 1\n').data, id: 'o', name: 'O',
                  skills: { occ_skills: [] } };
    return combineClasses(race, occ).super_abilities?.abilities_starting === 3;
  })());
  // A SUPERSEDING OCCUPATION DOES NOT ERASE IT, which is not what was expected
  // and is pinned here because it is what the code does. `out` is seeded from
  // the race and the branch hands back `occ.X || rcc.X`, so a superseding
  // occupation stating no block leaves the race's standing - and `magic` and
  // `psionics` behave identically here. BOOK-INGEST-AUDIT.md F81, taken
  // 2026-09-15 as a correction to the COMMENT above `magic`, which claimed the
  // opposite: the code agreed with both user-facing specs and the comment did
  // not. These checks pinned the behaviour before that was settled and pin it
  // still.
  check('a superseding occupation does NOT erase the race\'s block (F81)', (() => {
    const race = { ...sup(split).data, id: 'r', name: 'R' };
    const merged = combineClasses(race, { ...plain, supersedes_race: true });
    return merged.super_abilities?.abilities_starting === 2;
  })());
  check('and magic and psionics do the same thing today', (() => {
    const race = { id: 'r', name: 'R', skills: { occ_skills: [] },
                   magic: { type: 'spell', spells_starting: 4 },
                   psionics: { type: 'major', powers_starting: 2 } };
    const merged = combineClasses(race, { ...plain, supersedes_race: true });
    return merged.magic?.spells_starting === 4 && merged.psionics?.powers_starting === 2;
  })());

  // THE ASYMMETRY THE THREE BLOCKS DO HAVE, which F81 did not name and nothing
  // pinned: when the superseding occ STATES a block, magic and super_abilities
  // take it OUTRIGHT, while psionics merges - promoting the tier and taking the
  // max of the counts (F10). All three agree about an occ that states nothing;
  // two of three differ about one that states something. For magic that is the
  // chosen outcome (Nate, 2026-12-28) and it is live: demon-knight, one of the
  // three classes carrying the flag on 2026-12-29, states magic. A future
  // change to any of the three blocks fails here by name instead of silently.
  check('but a superseding occ that STATES a block is where they differ (F81)', (() => {
    const race = { id: 'r', name: 'R', skills: { occ_skills: [] },
                   magic: { type: 'spell', spells_starting: 4 },
                   psionics: { type: 'major', powers_starting: 2 } };
    const merged = combineClasses(race, { ...plain, supersedes_race: true,
                                          magic: { type: 'spell' },
                                          psionics: { type: 'minor' } });
    // magic takes the occ's outright, so the race's count is GONE ...
    const magicTaken = merged.magic?.spells_starting === undefined;
    // ... while psionics merges, keeping the race's count and its higher tier.
    const psiMerged = merged.psionics?.powers_starting === 2
                   && merged.psionics?.type === 'major';
    return magicTaken && psiMerged;
  })());
  check('a class with no block gains none from the merge', (() => {
    const merged = combineClasses({ id: 'r', name: 'R', skills: { occ_skills: [] } }, plain);
    return merged.super_abilities === undefined;
  })());

  // THE PACKAGE CHOICE. Experiments' Table C is six whole outcomes - "one major
  // and three minor" against "four minor" - and an ability choice group whose
  // options each carry a block is the only shape that can offer one. The
  // commonest case is a category granting NOTHING itself, so the option's block
  // has to arrive whole rather than merge into an absent one.
  const pkg = parseClassMarkdown(['---', 'id: t', 'name: T', 'system: heroes-unlimited',
    'source_book: B', 'category: rcc', 'special_abilities:',
    '  - name: "One major and three minor"',
    '    description: "Table C, 01-20."',
    '    super_abilities: { abilities_starting: 4, abilities_starting_groups: [{ count: 1, tiers: ["major"] }, { count: 3, tiers: ["minor"] }] }',
    '  - name: "Four minor"',
    '    description: "Table C, 21-40."',
    '    super_abilities: { abilities_starting: 4, abilities_starting_groups: [{ count: 4, tiers: ["minor"] }] }',
    '  - { choose: 1, from: ["One major and three minor", "Four minor"] }',
    '---', '', '## Lore', '', 'x', ''].join('\n'));
  check('a class offering packages parses', pkg.ok, JSON.stringify(pkg.errors));
  check('the option\'s block arrives whole when the class states none', (() => {
    const out = applyAbilities(pkg.data, ['Four minor']);
    const g = startingGroups(out, 'super');
    return g.length === 1 && g[0].count === 4 && g[0].tiers?.[0] === 'minor';
  })());
  check('and a class that grants none offers none until one is chosen',
    startingGroups(pkg.data, 'super').length === 0);
  check('an option carrying a block is validated like the class\'s own', (() => {
    const bad = parseClassMarkdown(['---', 'id: t', 'name: T', 'system: heroes-unlimited',
      'source_book: B', 'category: rcc', 'special_abilities:',
      '  - name: "X"', '    description: "x"',
      '    super_abilities: { abilities_starting: 1, tiers_allowed: ["mega"] }',
      '---', '', '## Lore', '', 'x', ''].join('\n'));
    return !bad.ok;
  })());

  // THE SERVER REFUSES WHAT THE PICKER WOULD NOT OFFER. One rule, both sides -
  // the same posture the psionic category gate has.
  {
    const cls = { ...sup(split).data, category: 'rcc' };
    const catalog = { spell: new Map(), psionic: new Map(), super: new Map([
      ['growth', { name: 'Growth', tier: 'major', system: 'heroes-unlimited' }],
      ['heightened sense of smell', { name: 'Heightened Sense of Smell', tier: 'minor', system: 'heroes-unlimited' }],
    ]) };
    const base = { cls, level: 1, attributes: {}, skills: [], powerCatalog: catalog,
                   system: 'heroes-unlimited' };
    const legal = validateCharacter({ ...base,
      powers: [{ type: 'super', name: 'Growth' }, { type: 'super', name: 'Heightened Sense of Smell' }] });
    check('one major and one minor is accepted', legal.violations.length === 0,
      JSON.stringify(legal.violations));
    const twoMajor = validateCharacter({ ...base,
      powers: [{ type: 'super', name: 'Growth' }, { type: 'super', name: 'Growth' }] });
    check('the same ability twice is refused',
      twoMajor.violations.some((v) => v.rule === 'duplicate_power'));
    const overCount = validateCharacter({ ...base, cls: { ...cls,
      super_abilities: { abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ['minor'] }] } },
      powers: [{ type: 'super', name: 'Heightened Sense of Smell' }, { type: 'super', name: 'Growth' }] });
    check('more picks than the allowance is refused',
      overCount.violations.some((v) => v.rule === 'power_count' && v.kind === 'super'));
    // The count message pluralises from a MAP: appending an s gives
    // "super abilitys", which is why the third kind needed one.
    check('and the message says "super abilities", not "super abilitys"',
      overCount.violations.some((v) => /super abilities/.test(v.message) && !/abilitys/.test(v.message)));
    const wrongTier = validateCharacter({ ...base, cls: { ...cls,
      super_abilities: { abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ['minor'] }] } },
      powers: [{ type: 'super', name: 'Growth' }] });
    check('a major pick against a minor-only gate is refused',
      wrongTier.violations.some((v) => v.rule === 'power_tier' && v.tier === 'major'));
    const unknown = validateCharacter({ ...base,
      powers: [{ type: 'super', name: 'Not An Ability' }] });
    check('a name the catalog does not hold is refused',
      unknown.violations.some((v) => v.rule === 'power_unknown' && v.kind === 'super'));
    // Granted outright, not chosen - exempt from the count the way a class's
    // own spells and psionic powers are.
    const granted = validateCharacter({ ...base, cls: { ...cls,
      super_abilities: { abilities: ['Growth'], abilities_starting: 0 } },
      powers: [{ type: 'super', name: 'Growth' }] });
    check('an ability the category grants outright is exempt from the count',
      granted.violations.length === 0, JSON.stringify(granted.violations));
  }

  // THE THREE CARRIES a new power block needs, checked as source rather than as
  // behaviour because each one is a place the block could be dropped silently.
  check('the wizard reads the block', (() => {
    const src = readFileSync(join(appDir, 'app.js'), 'utf8');
    return /startingGroups\(cls, 'super'\)/.test(src)
      && /startingSuperHtml/.test(src)
      // The row it saves is built in js/wizard-payload.js since 2026-10-12.
      && /type: 'super'/.test(readFileSync(join(appDir, 'js', 'wizard-payload.js'), 'utf8'));
  })());
  check('the sheet groups super abilities apart from psionics', (() => {
    const src = readFileSync(appPath('sheet.js'), 'utf8');
    return /KIND_ORDER/.test(src) && /Super abilities \u2014/.test(src);
  })());
  check('the boot payload serves the catalog', (() => {
    const src = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
      'catalogs.js'), 'utf8');
    return /FROM super_abilities/.test(src) && /superAbilities: supers\.results/.test(src);
  })());
  // The descriptions (994KB across 364 rows when this was written, 2026-09-13)
  // would have been forty times the rest of the payload, on every wizard boot
  // and every sheet load.
  check('and does NOT send the descriptions with it', (() => {
    const src = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
      'catalogs.js'), 'utf8');
    const stmt = (src.match(/SELECT [^`]*FROM super_abilities/) || [''])[0];
    return stmt.length > 0 && !/description/.test(stmt);
  })());
  check('the sheet gets a description from the right table', (() => {
    const src = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
      '_lib', 'power-picks.js'), 'utf8');
    return /'superAbilities', 'super_abilities'/.test(src) && /CATALOG_OF/.test(src);
  })());
  check('class-check cross-references the names', (() => {
    const src = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
      '_lib', 'catalog.js'), 'utf8');
    return /referencedSuperAbilities/.test(src);
  })());
  // A super ability name that matches no row is a TRANSCRIPTION ERROR - both
  // books' lists are imported whole - so nothing stubs one.
  check('and never stubs one', (() => {
    const src = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
      '_lib', 'catalog.js'), 'utf8');
    const stubAt = src.indexOf('export function buildStubStatements');
    return stubAt !== -1 && !/superAbilities/.test(src.slice(stubAt));
  })(), 'buildStubStatements is missing from catalog.js, or it stubs super abilities');
}
}
