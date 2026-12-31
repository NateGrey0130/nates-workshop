// What reaching a level gives a character, at a level-up and for one created
// above level 1: the skill schedule, the per-level spells and psionics, what
// the starting picks are, and the XP a starting level comes with.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildProposal, skillGrantsFor, spellGrantsFor, psionicGrantsFor, xpTableFor, thresholdFor,
         spellLevelsForGrant, psionicCategoriesForGrant, startingPicksFor, spellTraditionAllowed,
         spellTraditionsAllowed }
  from '../../../../functions/api/character-creator/_lib/leveling.js';
import { validateCharacter } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { unmodelledKeys } from '../../../../scripts/class-check-lib.mjs';
import { composeClass } from '../../js/compose.js';
import { parseClassMarkdown } from '../../js/parser.js';
import { freshBuild, BUILD_KEYS, STARTING_PICK_KINDS, pruneStartingPicks } from '../../js/wizard-state.js';
import { appDir, check, section, appPath, wantSection } from '../harness.mjs';

const SECTIONS = ['Level-up skill grants',
  'Per-level spells and psionics',
  'Starting picks',
  'Starting XP'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- 1c2. Level-up skill grants ----------
// occ_related_skills.schedule recorded these for a long time and nothing read
// them. The itemisation matters: a grant knows which level earned it.
section('Level-up skill grants');
const juicerish = {
  skills: {
    occ_related_skills: {
      count: 7,
      categories: ['Physical', 'Rogue'],
      schedule: [{ level: 3, count: 2 }, { level: 6, count: 1 }, { level: 9, count: 1 }],
    },
  },
};
check('a jump collects every threshold it crosses', (() => {
  const g = skillGrantsFor(juicerish, 2, 7);
  return g.length === 2 && g[0].level === 3 && g[0].count === 2 && g[1].level === 6 && g[1].count === 1;
})());
check('thresholds at or below the starting level are not re-granted',
  skillGrantsFor(juicerish, 6, 7).length === 0);
check('the level reached is included, the level left is not', (() => {
  const g = skillGrantsFor(juicerish, 3, 6);
  return g.length === 1 && g[0].level === 6;
})());
check('grants carry the class categories', (() => {
  const [g] = skillGrantsFor(juicerish, 1, 3);
  return Array.isArray(g.categories) && g.categories.includes('Rogue');
})());
check('a class with no schedule grants nothing',
  skillGrantsFor({ skills: { occ_related_skills: { count: 4 } } }, 1, 12).length === 0
  && skillGrantsFor({}, 1, 12).length === 0);
check('a malformed schedule entry does not break the run', (() => {
  const g = skillGrantsFor({ skills: { occ_related_skills: {
    schedule: [{ level: 'x', count: 2 }, { level: 4 }, { level: 5, count: -3 }] } } }, 1, 9);
  // level 4 defaults to 1 pick; level 5's negative count is floored to 1
  return g.length === 2 && g[0].count === 1 && g[1].count === 1;
})());

// ---------- Starting above level 1 ----------
// The engine is the live level-up's, run before the character exists. What is
// new is the per-level spell and psionic rules - and the honest answer for a
// class whose definition does not state them.
section('Per-level spells and psionics');
{
  const none = spellGrantsFor({}, 1, 6);
  check('a class with no magic is not applicable', none.applicable === false && none.unknown === false);
  check('and grants nothing', none.total === 0);

  // The distinction the whole feature turns on. A caster whose class never
  // recorded a per-level rule must not be shown an empty list, which reads as
  // "this class learns no spells" - it is "nobody wrote it down".
  const silent = spellGrantsFor({ magic: { type: 'innate', spells_starting: 6 } }, 1, 6);
  check('a caster stating no per-level rule is UNKNOWN, not empty',
    silent.applicable === true && silent.unknown === true);
  check('and offers nothing rather than guessing', silent.total === 0);

  const flat = spellGrantsFor({ magic: { spells_starting: 6, spells_per_level: 2 } }, 1, 4);
  check('a flat rule grants once per level gained', flat.grants.length === 3, JSON.stringify(flat.grants));
  check('itemised by the level that earned each',
    JSON.stringify(flat.grants.map((g) => g.level)) === '[2,3,4]');
  check('and totals correctly', flat.total === 6);
  check('level 1 to 1 gains nothing', spellGrantsFor({ magic: { spells_per_level: 2 } }, 1, 1).total === 0);

  const sched = spellGrantsFor({ magic: { spells_schedule: [
    { level: 2, count: 2 }, { level: 3, count: 3 }, { level: 9, count: 4 }] } }, 1, 5);
  check('a schedule counts every threshold crossed and no more',
    JSON.stringify(sched.grants.map((g) => [g.level, g.count])) === '[[2,2],[3,3]]',
    JSON.stringify(sched.grants));
  // Every grant carries a slot, because several can share a level.
  check('and each carries a slot', sched.grants.every((g) => Number.isFinite(g.slot)));
  check('a jump starting above 1 skips what it did not cross',
    spellGrantsFor({ magic: { spells_schedule: [{ level: 2, count: 2 }, { level: 5, count: 1 }] } }, 3, 6)
      .total === 1);

  // Two keys that combine is a rule nobody remembers correctly later.
  const both = spellGrantsFor({ magic: { spells_per_level: 9, spells_schedule: [{ level: 2, count: 1 }] } }, 1, 4);
  check('a schedule is the complete statement and the flat rule is ignored', both.total === 1);

  // Psionics reads the same shape from its own keys.
  // WHICH spell levels a per-level grant may draw from - a different question
  // from how many, and one the Ley Line Walker answers with a cap that tracks
  // the character rather than a fixed list.
  const llw = { magic: { spells_starting: 12, spell_levels_allowed: [1, 2, 3, 4],
                         spells_per_level: 2, spells_per_level_levels: 'up_to_character_level' } };
  check('the cap tracks the level that earned the grant',
    JSON.stringify(spellLevelsForGrant(llw, 2)) === '[1,2]');
  check('and widens as the character advances',
    JSON.stringify(spellLevelsForGrant(llw, 6)) === '[1,2,3,4,5,6]');

  // THE POINT. The per-level cap is STRICTER than the starting list at low
  // levels and they disagree on purpose: a fresh walker picks twelve spells
  // from levels 1-4, and the two it gains at level 2 may only be levels 1-2.
  // Falling back to spell_levels_allowed here would let a level-2 walker take a
  // level-4 spell, which is over-permissive in a way nobody would notice.
  check('the per-level cap is not the starting list',
    JSON.stringify(spellLevelsForGrant(llw, 2)) !== JSON.stringify(llw.magic.spell_levels_allowed));

  // A SPELL'S TRADITION (BOOK-INGEST-AUDIT F57). A level-gated pool used to
  // admit every tradition's leveled spells, so the walker above was offered the
  // warlock and ocean catalogs. Every pool builder asks spellTraditionAllowed.
  const general = { name: 'Blinding Flash', level: 1 };
  const warlockSpell = { name: 'Earth: Dowsing', level: 1, tradition: 'warlock' };
  check('an untagged spell is reachable by any level-gated pick',
    spellTraditionAllowed(general, []) && spellTraditionAllowed(general, ['ocean']));
  check('a tagged spell is NOT reachable when the class allows no traditions',
    spellTraditionAllowed(warlockSpell, []) === false);
  check('and IS when the class names its tradition, whatever the case',
    spellTraditionAllowed(warlockSpell, ['Warlock']) === true);
  check('a pre-055 banked grant (NULL allowance) keeps its old, unrestricted reach',
    spellTraditionAllowed(warlockSpell, null) === true);
  check('a class allowance is read, trimmed and lower-cased',
    JSON.stringify(spellTraditionsAllowed({ magic: { spell_traditions_allowed: [' Ocean', 'ocean', 'Cloud'] } }))
      === '["ocean","cloud"]');
  check('and a class stating none allows none',
    JSON.stringify(spellTraditionsAllowed(llw)) === '[]');
  const oceanStart = startingPicksFor({ magic: { spells_starting: 2, spell_levels_allowed: [1],
    spell_traditions_allowed: ['ocean'] } }, 'spell');
  check('a starting group carries the class allowance to the picker and the validator',
    JSON.stringify(oceanStart.groups[0].traditions) === '["ocean"]');

  // A SCHEDULE ENTRY OVERRIDES THE CLASS-WIDE RULE, because some books vary the
  // cap per level rather than by one rule. The Mystic gains four spells at
  // level 2 from spell levels 1-3 and three at level 3 from 1-4 - the
  // character's level PLUS ONE - then two per level from its own level down.
  const mystic = { magic: { spells_starting: 8, spell_levels_allowed: [1, 2],
                            spells_per_level_levels: 'up_to_character_level',
                            spells_schedule: [
                              { level: 2, count: 4, spell_levels: [1, 2, 3] },
                              { level: 3, count: 3, spell_levels: [1, 2, 3, 4] },
                              { level: 4, count: 2 }, { level: 5, count: 2 },
                              { level: 6, count: 2 }] } };
  check("an entry's own cap wins over the class rule",
    JSON.stringify(spellLevelsForGrant(mystic, 2)) === '[1,2,3]',
    JSON.stringify(spellLevelsForGrant(mystic, 2)));
  check('and it is wider than the character level, which no single rule gives',
    spellLevelsForGrant(mystic, 2).length === 3);
  check('an entry without one falls back to the class rule',
    JSON.stringify(spellLevelsForGrant(mystic, 5)) === '[1,2,3,4,5]');
  // The book's own worked examples: "a sixth level Mystic can select two new
  // spells from any of the levels 1-6".
  check("the book's sixth-level example holds",
    JSON.stringify(spellLevelsForGrant(mystic, 6)) === '[1,2,3,4,5,6]');
  const mysticGrants = spellGrantsFor(mystic, 1, 6);
  check('and the counts are the varying ones, not a flat rule',
    JSON.stringify(mysticGrants.grants.map((g) => g.count)) === '[4,3,2,2,2]',
    JSON.stringify(mysticGrants.grants.map((g) => g.count)));

  // BOOK-INGEST-AUDIT F61: a list-bound entry may ALSO keep a level cap, by
  // saying so. Three Spirit West shamans' books cap their list picks at the
  // character's own level; the Shifter's and the Lyn-Srial's do not, so the cap
  // is opt-in and a list that asks for none stays uncapped.
  {
    const books = ['Spell One', 'Spell Three', 'Spell Five'];
    const shaman = { magic: { spell_lists: { B: books }, spells_schedule: [
      { level: 2, count: 1, from_list: 'B' },
      { level: 3, count: 1, from_list: 'B', spell_levels: 'up_to_character_level' },
      { level: 4, count: 1, from_list: 'B', spell_levels: [1, 2] }] } };
    check('a list entry asking for the character-level cap gets it',
      JSON.stringify(spellLevelsForGrant(shaman, 3)) === '[1,2,3]', JSON.stringify(spellLevelsForGrant(shaman, 3)));
    check('a list entry asking for nothing stays uncapped', spellLevelsForGrant(shaman, 2) === null);
    check('and an explicit array beside a list is its cap too',
      JSON.stringify(spellLevelsForGrant(shaman, 4)) === '[1,2]');
    const listGrants = spellGrantsFor(shaman, 1, 4).grants;
    check('a from_list grant carries its resolved list, so the sheet has one to offer',
      listGrants.length === 3 && listGrants.every((g) => Array.isArray(g.from) && g.from.length === 3),
      JSON.stringify(listGrants.map((g) => g.from)));

    // The create validator: a spell over its list's cap is refused, one inside
    // it is not, and a list that asks for no cap still takes anything on it.
    const capped = { magic: { spell_lists: { B: books }, spells_schedule: [
      { level: 2, count: 1, from_list: 'B', spell_levels: 'up_to_character_level' },
      { level: 3, count: 1, from_list: 'B', spell_levels: 'up_to_character_level' }] } };
    const spellRows = { spell: new Map([['spell one', { name: 'Spell One', level: 1 }],
      ['spell three', { name: 'Spell Three', level: 3 }], ['spell five', { name: 'Spell Five', level: 5 }]]),
      psionic: new Map() };
    const capRule = (cls, level, name) => validateCharacter({ character: { level }, cls, skills: [],
      attributes: {}, powers: [{ type: 'spell', name }], powerCatalog: spellRows })
      .violations.filter((v) => v.rule === 'power_level_cap');
    check('a spell over its list\'s cap is refused', capRule(capped, 3, 'Spell Five').length > 0);
    check('one inside the cap is not', capRule(capped, 3, 'Spell Three').length === 0);
    check('and a list asking for no cap still takes anything on it', capRule(shaman, 2, 'Spell Five').length === 0);

    // The wizard and the sheet cannot share the filter - the sheet is a classic
    // script - so their shapes are pinned: a list AND its cap, both.
    const appText = readFileSync(join(appDir, 'app.js'), 'utf8');
    const sheetText = readFileSync(appPath('sheet.js'), 'utf8');
    check('the wizard\'s level-up picker applies a list and its cap together',
      /named \? \(named\.has\(String\(sp\.name\)\.toLowerCase\(\)\) && \(!levels \|\| levels\.includes\(sp\.level\)\)\)/.test(appText));
    check('so does the sheet\'s live level-up picker',
      /named \? \(named\.has\(String\(x\.name\)\.toLowerCase\(\)\) && \(!levels \|\| levels\.includes\(x\.level\)\)\)/.test(sheetText));
    check('and its banked-pick panel',
      /named \? \(named\.has\(String\(x\.name\)\.toLowerCase\(\)\)\s*&& \(!g\.spell_levels \|\| g\.spell_levels\.includes\(x\.level\)\)\)/.test(sheetText));
    check('and the sheet\'s copy of the cap rule knows the string and from_list',
      /entry\.spell_levels === 'up_to_character_level'/.test(sheetText)
      && /entry\.from_list\)+ return null/.test(sheetText));
  }
  check('totalling what the book adds up to', mysticGrants.total === 13);

  // An explicit list is honoured, and a class stating neither falls back.
  check('an explicit list wins',
    JSON.stringify(spellLevelsForGrant({ magic: { spells_per_level_levels: [1, 2] } }, 9)) === '[1,2]');
  check('with no per-level rule it falls back to the starting list',
    JSON.stringify(spellLevelsForGrant({ magic: { spell_levels_allowed: [1, 2, 3] } }, 9)) === '[1,2,3]');
  check('and a class restricting nothing is unrestricted',
    spellLevelsForGrant({ magic: { spells_per_level: 2 } }, 4) === null);
  check('no magic block is no answer', spellLevelsForGrant({}, 4) === null);

  // The picker holds each grant separately, because the caps differ per grant.
  const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('level spells are held per grant, not as one list',
    /levelSpells\[gk\]/.test(appSrc));
  // Psionics too, once a book stated a per-level category. The old comment
  // claimed no book says which level a power was learned at; the Mystic does.
  check('and so are level psionic powers',
    /levelPsi\[gk\]/.test(appSrc));
  check('each psionic grant asks for its own categories',
    /psionicCategoriesForGrant\(S\.cls, g\.level, g\.slot\)/.test(appSrc));
  check('the batched-psionics claim is gone',
    !/no book states which level a given psionic power/.test(appSrc));
  check('and each grant asks for its own allowed levels',
    /spellLevelsForGrant\(S\.cls, g\.level, g\.slot\)/.test(appSrc));
  // Enforced, not advised: a spell level is a mechanical rule like a psychic
  // tier, not a table judgement like a skill category.
  check('an out-of-cap spell is not in the list at all',
    /\(!levels \|\| levels\.includes\(sp\.level\)\)/.test(appSrc));

  // A PSIONIC grant may name its own categories, and they REPLACE the class's
  // rather than narrowing them. The Mystic (RUE p.119) is the case: it starts
  // with Sensitive and Healing powers and gains a SUPER one at levels 4 and 8 -
  // a category a major psychic cannot otherwise take, because tier is enforced
  // by category here. Intersecting would throw the book's exception away and
  // leave an empty picker.
  const mysticPsi = { psionics: { type: 'major', powers_starting: 5,
                                  categories_allowed: ['Sensitive', 'Healing'],
                                  powers_schedule: [
                                    { level: 4, count: 1, categories: ['Super'] },
                                    { level: 8, count: 1, categories: ['Super'] }] } };
  check('a grant names its own categories',
    JSON.stringify(psionicCategoriesForGrant(mysticPsi, 4)) === '["Super"]');
  check('and they replace the class list rather than intersecting it',
    !psionicCategoriesForGrant(mysticPsi, 4).includes('Sensitive'));
  check('a level with no grant falls back to the class list',
    JSON.stringify(psionicCategoriesForGrant(mysticPsi, 5)) === '["Sensitive","Healing"]');
  check('a class with no psionics has no answer', psionicCategoriesForGrant({}, 4) === null);
  check('and one restricting nothing is unrestricted',
    psionicCategoriesForGrant({ psionics: { type: 'major' } }, 4) === null);
  const mysticPsiGrants = psionicGrantsFor(mysticPsi, 1, 8);
  check('the schedule grants only at the levels it names',
    JSON.stringify(mysticPsiGrants.grants.map((g) => g.level)) === '[4,8]');
  check('two powers across eight levels', mysticPsiGrants.total === 2);

  const psi = psionicGrantsFor({ psionics: { type: 'major', powers_per_level: 1 } }, 1, 5);
  check('psionic powers use their own keys', psi.total === 4 && psi.unknown === false);
  check('a psychic class stating no rule is unknown too',
    psionicGrantsFor({ psionics: { type: 'major', powers_starting: 3 } }, 1, 5).unknown === true);
  check('a class with no psionics is not applicable',
    psionicGrantsFor({}, 1, 5).applicable === false);

  // The proposal carries both, so one engine answers for the wizard and the
  // API. The sheet's live level-up renders named fields and ignores these.
  const cls = { hit_points_base: 'P.E. + 1d6 per level', magic: { spells_per_level: 2 } };
  const prop = buildProposal({ level: 1, hp_max: 20, skills: [] }, cls, 3);
  check('buildProposal reports the spell picks', prop.spell_picks?.total === 4);
  check('and the psionic ones', prop.psionic_picks?.applicable === false);
}

// ---------- What an empty STARTING pick means ----------
// The same distinction one level down, and it was missing. `startingGroups`
// returns [] for four different answers, so the Powers step rendered one thing
// for all four: the heading "Spells - 0/0", a filter box, and 543 checkbox rows,
// every one disabled because the allowance was zero. A picker that cannot be
// used says only that something went wrong.
section('Starting picks');
{
  const start = (magic) => startingPicksFor({ magic }, 'spell');

  check('a class with no magic is not applicable', startingPicksFor({}, 'spell').applicable === false);
  // `type: "none"` is not silence - it is a block saying the class is NOT a
  // caster. The Godling's, whose magic comes from the O.C.C. picked beside it.
  check('and neither is a block that says type none', start({ type: 'none' }).applicable === false);

  const silent = start({ type: 'druid' });
  check('a caster stating no starting count is UNKNOWN, not empty',
    silent.applicable === true && silent.unknown === true);
  check('and offers nothing rather than guessing', silent.groups.length === 0 && silent.total === 0);

  // A STATED ZERO IS AN ANSWER, not a gap: dragon hatchlings (five of them on
  // 2026-08-26) carry `spells_starting: 0` because their books say a hatchling
  // "knows NO spells at first level" and learns them by the usual means from
  // second.
  const zero = start({ type: 'spell', spells_starting: 0 });
  check('a stated zero is known, not unknown', zero.applicable === true && zero.unknown === false);
  check('and still offers nothing', zero.total === 0 && zero.groups.length === 0);

  // Nor is a class whose spells are all GRANTED missing a count. The Shifter's
  // twenty and the Techno-Wizard's twenty-five are the whole answer.
  const granted = start({ type: 'spell', spells: ['Zap', '  ', ' Big Zap'] });
  check('an outright list answers the question too', granted.unknown === false);
  check('and is carried, trimmed, blanks dropped',
    JSON.stringify(granted.granted) === '["Zap","Big Zap"]');

  const real = start({ type: 'spell', spells_starting: 12, spell_levels_allowed: [1, 2] });
  check('a real pick comes through as groups', real.groups.length === 1 && real.total === 12);
  check('and is neither unknown nor granted', real.unknown === false && real.granted.length === 0);
  check('a split pick totals across its groups',
    start({ type: 'spell', spells_starting: 3,
            spells_starting_groups: [{ count: 1 }, { count: 2 }] }).total === 3);

  // PICKS STATED WHERE NOTHING READS THEM. Creation asks perLevelGrants from
  // level 1 and it skips every entry at or below fromLevel by design, and this
  // is creation's own reader - so a level-1 schedule entry fires nowhere at all.
  // The Wizard stated six spells that way until
  // db/zzz-wizard-starting-spells.sql re-stated them as groups. Counted and
  // reported rather than honoured: honouring them would make a schedule a
  // second way to say a starting pick, and one way is why the *_starting keys
  // exist.
  const misfiledMagic = { type: 'spell', spells: ['Zap'], spells_schedule: [
    { level: 1, count: 2, spell_levels: [1] }, { level: 1, count: 1, spell_levels: [3] },
    { level: 2, count: 1 }] };
  const misfiled = start(misfiledMagic);
  check('level-1 schedule entries are counted as misfiled', misfiled.misfiled === 3);
  check('and are NOT honoured as a starting pick', misfiled.total === 0);
  check('while the per-level side still reads the later ones',
    spellGrantsFor({ magic: misfiledMagic }, 1, 2).total === 1);
  check('a schedule starting at level 2 misfiles nothing',
    start({ type: 'spell', spells_starting: 1,
            spells_schedule: [{ level: 2, count: 2 }] }).misfiled === 0);

  // Psionics reads the same shape from its own keys, as it does one level up.
  check('psionics answers from powers_starting',
    startingPicksFor({ psionics: { type: 'major', powers_starting: 2 } }, 'psionic').total === 2);
  check('and from its own outright list',
    startingPicksFor({ psionics: { type: 'master', powers: ['Mend'] } }, 'psionic')
      .granted.length === 1);
}

// A level-1 pick outlived the class it was made against. Group picks are
// keyed by the group's index and nothing cleared them when the occupation,
// the variant or the race changed: an Amazon who was a Biomancer for one step
// and then a Cyber-Knight kept three spells, listed them on Review and sent
// them (seen on a local build, 2026-10-10). Run here against the function the
// wizard calls from recompose(), with real starting groups.
{
  const split = { magic: { type: 'spell', spells_starting: 3,
    spells_starting_groups: [{ count: 2, spell_levels: [1, 2] }, { count: 1, spell_levels: [3] }] } };
  const flat = { magic: { type: 'spell', spells_starting: 3, spell_levels_allowed: [1, 2] } };
  const none = {};
  const shapeOf = (cls) => (kind) => startingPicksFor(cls, kind).groups;
  const build = () => ({ ...freshBuild(), spellGroups: { 0: ['A', 'B'], 1: ['C'] }, psi: ['Mend'], talents: ['T'] });

  check('the four kinds of level-1 pick are all named, and each key is part of the build',
    STARTING_PICK_KINDS.length === 4
    && STARTING_PICK_KINDS.every((k) => BUILD_KEYS.includes(k.flat) && BUILD_KEYS.includes(k.groups))
    && BUILD_KEYS.includes('startShape'));

  const s1 = build();
  check('the first look at a build records and drops nothing',
    pruneStartingPicks(s1, shapeOf(split)).length === 0 && s1.spellGroups[0].length === 2 && s1.psi.length === 1);
  check('and nothing is dropped while the class offers the same thing',
    pruneStartingPicks(s1, shapeOf(split)).length === 0 && s1.spellGroups[1][0] === 'C');
  check('a class that offers no spells drops the spells, and says so',
    pruneStartingPicks(s1, shapeOf(none)).join() === 'spell'
    && Object.keys(s1.spellGroups).length === 0 && s1.spells.length === 0);
  check('and leaves the kinds whose offer did not change', s1.psi.length === 1 && s1.talents.length === 1);

  const s2 = build();
  pruneStartingPicks(s2, shapeOf(split));
  check('a different caster drops them too: group 0 there is not group 0 here',
    pruneStartingPicks(s2, shapeOf(flat)).join() === 'spell' && Object.keys(s2.spellGroups).length === 0);
  s2.spells = ['D'];
  check('a flat pick goes the same way when the offer changes back',
    pruneStartingPicks(s2, shapeOf(split)).join() === 'spell' && s2.spells.length === 0);

  // A draft saved before `startShape` existed has picks and no record.
  const old = build(); delete old.startShape;
  check('a draft from before this existed resumes with its picks',
    pruneStartingPicks(old, shapeOf(split)).length === 0 && old.spellGroups[0].length === 2
    && typeof old.startShape.spell === 'string');

  const appText = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('recompose() is where the wizard asks, with the composed class',
    /function recompose\(\) \{[\s\S]*?pruneStartingPicks\(S, \(kind\) => startingPicksFor\(S\.cls, kind\)\.groups\);\s+\}/.test(appText));
}

// ---------- Starting XP ----------
// A level-6 character with 0 XP reads as under-levelled to the XP endpoint, and
// the very next award proposes a level-up it has already had.
section('Starting XP');
{
  const table = xpTableFor({});
  check('the threshold is the level’s own entry', thresholdFor(table, 1) === 0);
  check('and rises with the level', thresholdFor(table, 6) === table[5]);
  check('past the cap is null, not zero', thresholdFor(table, table.length + 1) === null);

  // A class may state its own curve, and the create path must read the same
  // table the level-up path does or the two disagree about what level 6 costs.
  const own = xpTableFor({ xp_table: [0, 100, 200, 300] });
  check('a class curve wins', thresholdFor(own, 3) === 200);
  check('and its length caps the level', thresholdFor(own, 5) === null);

  const src = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
    'characters.js'), 'utf8');
  // The clamp itself, not a Math.min( anywhere in the file (there is another
  // one, on the related-skill allowance).
  check('the create path clamps the level to the class table',
    /const level = Math\.max\(1, Math\.min\([\s\S]{0,160}?xpTable\.length\)\);/.test(src),
    'the create path no longer takes the smaller of the requested level and the table length');
  check('and sets XP from the threshold rather than the client',
    /thresholdFor\(xpTable, level\)/.test(src) && !/b\.xp/.test(src));
  check('and validates at the level being created, not at 1',
    /character: \{ level[,\s]/.test(src));
  check('unspent picks are banked on create', /insertGrantStatements\(env, row\.id, remaining\)/.test(src));
  check('and the allowance is recomputed server-side rather than trusted',
    /skillGrantsFor\(cls, 1, level\)/.test(src));

  // A warning nothing hands the number to is a warning that never fires. The
  // audit is the one caller positioned to notice, so it has to SELECT xp and
  // pass it - which is the shape of failure this repo has been bitten by
  // before, under 'a field the prompt does not mention'.
  const auditSrc = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
    'admin', 'audit.js'), 'utf8');
  check('the audit selects xp', /characters\.xp/.test(auditSrc));
  check('and passes it to the validator', /level: row\.level, xp: row\.xp/.test(auditSrc));

  // -- an occupation's ATTRIBUTE MINIMUMS have to survive it too -------------
  //
  // Same shape as the xp_table bug and found the same way: `sumBonusGroups`
  // merged attributes, combat, saves, pools and at_level, and dropped
  // attribute_minimums on the floor. An occupation's requirement vanished the
  // moment a race was composed with it, and the Attributes step stopped saying
  // a character did not qualify. The Juicer's P.S. 22 and the Crazy's P.S. 19 /
  // P.P. 17 were both lost that way when this was found (2026-08-23).
  {
    const race = { id: 'r', name: 'R', category: 'rcc', system: 'rifts' };
    const occ = { id: 'o', name: 'O', category: 'occ', system: 'rifts',
      bonuses: { attribute_minimums: { PS: 22 } } };
    const composed = composeClass({ rcc: race, occ, character: {} });
    check('an occupation\u2019s attribute minimums survive composition',
      composed?.bonuses?.attribute_minimums?.PS === 22,
      JSON.stringify(composed?.bonuses?.attribute_minimums));

    // A minimum is not a bonus: two of them do not add up. A class wanting
    // P.S. 22 beside one wanting P.S. 19 wants a character with P.S. 22.
    const strictRace = { ...race, bonuses: { attribute_minimums: { PS: 19, PP: 17 } } };
    const both = composeClass({ rcc: strictRace, occ, character: {} });
    check('and the stricter of two wins rather than the sum',
      both?.bonuses?.attribute_minimums?.PS === 22,
      JSON.stringify(both?.bonuses?.attribute_minimums));
    check('while an attribute only one of them names is kept',
      both?.bonuses?.attribute_minimums?.PP === 17,
      JSON.stringify(both?.bonuses?.attribute_minimums));

    // And a pairing that states none must not invent an empty block.
    const none = composeClass({ rcc: race, occ: { ...occ, bonuses: undefined }, character: {} });
    check('and neither stating one leaves nothing behind',
      none?.bonuses?.attribute_minimums === undefined,
      JSON.stringify(none?.bonuses));
  }

  // -- an OCCUPATION's curve has to survive composition ----------------------
  //
  // Palladium names its experience charts by O.C.C. - "Knight & Noble", "Thief
  // & Merchant" - because experience comes from what you do. `combineClasses`
  // carries a named list of keys forward from the
  // occupation, and `xp_table` was not on it, so since #210 (race primary,
  // occupation second) a Knight's curve was dropped on EVERY Palladium
  // character and the race's absent table won. Measured here rather than read
  // off the source, because the failure was silent: no error, no warning, just
  // the house-rule default quietly standing in.
  const race = { id: 'r', name: 'R', category: 'rcc', system: 'palladium-fantasy' };
  const occ = { id: 'o', name: 'O', category: 'occ', system: 'palladium-fantasy',
    xp_table: [0, 2100, 4200, 8400] };
  const composed = composeClass({ rcc: race, occ, character: {} });
  check('an occupation’s xp_table survives composition',
    JSON.stringify(composed.xp_table) === JSON.stringify(occ.xp_table),
    JSON.stringify(composed.xp_table));
  check('and it is the table the level thresholds come from',
    thresholdFor(xpTableFor(composed), 2) === 2100);

  // A race MAY state its own ladder - Nightbane printed 233 prints one for the
  // Hunter, the Wampyr and the vampires - and it is used when the race is played
  // ALONE. In a pairing the OCCUPATION's ladder wins, because Palladium names
  // its charts by O.C.C. Nate's call, 2026-09-17 (docs/surveys/nightbane-core.md,
  // "Follow-up decisions after the import"). This check read 'a race that
  // states its own curve still wins' until then.
  const ladderRace = { ...race, xp_table: [0, 5001, 10001, 20001] };
  const paired = composeClass({ rcc: ladderRace, occ, character: {} });
  check('when both halves state a ladder, the occupation’s wins',
    JSON.stringify(paired.xp_table) === JSON.stringify(occ.xp_table),
    JSON.stringify(paired.xp_table));
  // UNLESS THE RACE SAYS IT KEEPS ITS OWN (BOOK-INGEST-AUDIT F122): Phase
  // World's Draconid takes an occupation's powers and "in either case" levels
  // on the Draconid's table.
  const keeper = { ...ladderRace, keeps_xp_table: true };
  check('a race that keeps its ladder levels on it beside an occupation that states one',
    JSON.stringify(composeClass({ rcc: keeper, occ, character: {} }).xp_table)
      === JSON.stringify(ladderRace.xp_table));
  check('but not beside an occupation that supersedes the race',
    JSON.stringify(composeClass({ rcc: keeper, occ: { ...occ, supersedes_race: true }, character: {} }).xp_table)
      === JSON.stringify(occ.xp_table));
  check('and the flag on a race with no ladder leaves the occupation\'s standing',
    JSON.stringify(composeClass({ rcc: { ...race, keeps_xp_table: true }, occ, character: {} }).xp_table)
      === JSON.stringify(occ.xp_table));
  {
    const LF = String.fromCharCode(10);
    const mkc = (cat, ...lines) => parseClassMarkdown(
      ['---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', `category: ${cat}`, 'tags: []',
       ...(cat === 'occ' ? ['occ_group: men-of-arms'] : []), ...lines, '---', '', '## Lore', '', 'x', ''].join(LF));
    const ladder = 'xp_table: [0, 2201, 4401, 8801, 17601, 27701, 37801, 54001, 76001, 101001, 151001, 201001, 251001, 301001, 401001]';
    check('the parser takes the flag on a race with a ladder',
      mkc('rcc', ladder, 'keeps_xp_table: true').ok && mkc('rcc', ladder, 'keeps_xp_table: true').warnings.length === 0);
    check('refuses it on an occupation, and as anything but true',
      !mkc('occ', ladder, 'keeps_xp_table: true').ok && !mkc('rcc', ladder, 'keeps_xp_table: false').ok);
    check('and warns when the race has no ladder to keep',
      mkc('rcc', 'keeps_xp_table: true').warnings.some((w) => w.includes('no ladder to keep')));
  }
  const alone = composeClass({ rcc: ladderRace, character: {} });
  check('a race played alone levels on its own ladder',
    thresholdFor(xpTableFor(alone), 2) === 5001 && thresholdFor(xpTableFor(alone), 4) === 20001,
    JSON.stringify(alone?.xp_table));
  const silentJob = composeClass({ rcc: ladderRace, occ: { ...occ, xp_table: undefined }, character: {} });
  check('and so does a race paired with an occupation that states none',
    thresholdFor(xpTableFor(silentJob), 2) === 5001, JSON.stringify(silentJob?.xp_table));
  const neither = composeClass({ rcc: race, occ: { ...occ, xp_table: undefined }, character: {} });
  check('and neither stating one falls back to the default',
    thresholdFor(xpTableFor(neither), 2) === thresholdFor(xpTableFor({}), 2));

  // The wizard's starting-level picker read the RACE, so it sized itself and
  // priced the level off a table Palladium characters never have.
  const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  const picker = appSrc.slice(appSrc.indexOf('function startingLevelPicker()'),
    appSrc.indexOf('function setStartingLevel'));
  check('the starting-level picker prefers the composed class',
    /S\.cls \|\| applyVariant\(S\.rcc/.test(picker));
  check('and no longer reads the race directly for a threshold',
    !/xpTableFor\(applyVariant\(S\.rcc/.test(picker), 'still calls xpTableFor on the race');

  // `xp_table` is a modelled key. Reported UNMODELLED, the instruction attached
  // is to delete it or change the app, and both would break a working field.
  check('xp_table is a known class key',
    !unmodelledKeys({ id: 'x', name: 'X', xp_table: [0, 1] }).includes('xp_table'));
}
}
