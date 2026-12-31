// Smoke test: (1) the RCC/OCC markdown files parse correctly, (2) the D1 schema
// migrates cleanly into a local D1 instance, (3) db/schema.sql alone is enough
// to build a current database, and (4) every migration on disk is recorded as
// applied to that database.
//
// (3) and (4) look alike and are not: (4) asks what the local database has had
// done to it, (3) asks what a brand-new environment would get. Only (3) sees a
// migration whose column never made it back into schema.sql.
// Run from anywhere:  node apps/character-creator/test/smoke.mjs
//
// Between edits: `--section <name>` runs only the sections whose names contain
// <name> (case-insensitive; repeatable, or comma-separated) and skips the
// wrangler-backed environment half, which is nearly all of the wall clock.
// The merge gate is the FLAGLESS run — a partial run says PARTIAL in its
// summary line so its output cannot be quoted as the gate's.
//
// ── WHEN THIS FILE NEEDS SPLITTING AGAIN ─────────────────────────────────────
//
// It has been split five times. `checks/environment.mjs` came out when it
// passed 4,000 lines. It grew back to 10,000, and `checks/second-body.mjs`
// took four Nightbane sections out. At 11,000, on 2026-10-10, nine more
// modules took thirty-nine sections and left about 7,200 lines:
// `catalog-editor`, `catalog-duplicates`, `server-plumbing`,
// `campaign-server`, `character-validation`, `talents`,
// `race-and-occupation`, `skill-rules` and `mos-totem`. At 9,100, on
// 2026-12-30, twelve more took the 21 sections from `Parser` to
// `Class variants`: `class-parser`, `page-scripts`, `source-book-label`,
// `markup-escaping`, `level-grants`, `derived-numbers`, `gear-choices`,
// `gear-slug-constraint`, `wizard-drafts`, `shared-key-lists`,
// `class-authoring` and `class-variants`. The same day eighteen more took the
// 37 sections from `Picker filtering` to `The queue flush runs one at a time`:
// `picker-filter`, `starting-pools`, `ability-choices`, `attribute-rolls`,
// `skill-percentages`, `alignments`, `random-psionics`, `dice-bonuses`,
// `category-restrictions`, `inline-handlers`, `skill-programs`,
// `super-abilities`, `spell-drift`, `pool-rerolls`, `control-borders`,
// `race-discards`, `level-pick-keys` and `offline-queue`. A line ceiling now
// holds it, in `The checks modules declare the sections they run`. This records
// how to cut rather than leaving the next person to re-derive it.
//
// THE TEST FOR A GOOD CUT: sections that are ONE SUBJECT, that read nothing
// the rest of this file declares, and that declare nothing the rest reads.
// Bindings used there and nowhere else are a good sign and not a requirement:
// second-body had 26, catalog-editor had none. Adjacent is cheaper, and two
// of the nine modules above were gathered from runs thousands of lines apart,
// which is safe only because no section reads state another one leaves.
//
// DERIVE THE LIST, do not eyeball it, by counting each imported binding and
// each column-0 declaration inside and outside the range. Then READ every
// hit the count calls shared, because most are not. `rel`, `legal`, `bad`,
// `skill`, `allows` and `html` are declared at column 0 somewhere in this
// file and the count finds them in dozens of other sections; every one of
// those is a local of the same name, or the word in a string. That reading
// is what turned the validation pair from a cut that needed a shared fixture
// into one that needed nothing.
//
// WHAT IS REALLY SHARED, as of 2026-12-30, and is the trap in any cut that
// touches it:
//   `D`, `derive`    one object under two names, built above the sections
//                    that are left and read all through them
//   `classTemplate`  built beside it, read by `Skill bonuses`
// Both are classic scripts (js/derive.js, js/class-template.js), evaluated
// against a stand-in global rather than imported. A module that needs one
// builds its own the same way (`skill-rules.mjs`, `second-body.mjs` and
// `derived-numbers.mjs` do), and the shared lines go when their last reader
// here does.
//
// THE CANDIDATE TODAY is most of what still reads `D` or `derive`: the two
// save sections and `Bonus attribution`. One subject, not adjacent.
//
// A MOVED SECTION CAN CARRY A PATH. A static import is rewritten when the
// import block is; an `import('../js/...')` inside a section body is not, and
// from `checks/` it is one directory deeper. Eleven of them moved on
// 2026-10-10.

classParserChecks();
await pageScriptChecks();
sourceBookLabelChecks();
markupEscapingChecks();
await catalogEditorChecks();

import { skillGrantsFor, spellGrantsFor, spellLevelsForGrant, spellNamesForGrant, grantNote,
         classSkillNumbers }
  from '../../../functions/api/character-creator/_lib/leveling.js';
// js/second-form.js and js/morphus.js are imported by checks/second-body.mjs
// now, not here: all twenty-six of their bindings this suite used were used by
// the four sections that moved there and by nothing else.
import { powerGrantsFor, remainingPowerGrants, resolvePowerPicks }
  from '../../../functions/api/character-creator/_lib/power-picks.js';
import { dedupeCategories } from '../../../functions/api/character-creator/_lib/skill-picks.js';
import { relatedAllowance, validateCharacter } from '../../../functions/api/character-creator/_lib/validate-character.js';
import { abilityPickEffects } from '../../../functions/api/character-creator/_lib/ability-picks.js';
import { crossCategoryRestrictions, extractClassMarkdown, sheetDrawableKeys, undrawnBonusKeys }
  from '../../../scripts/class-check-lib.mjs';
import { buildUserPrompt, SYSTEM_PROMPT_CACHE } from '../../../scripts/extraction-prompt.mjs';
import { CATALOGS, coerceField } from '../js/catalog-fields.js';
import { composeClass } from '../js/compose.js';
import { evalDice, rollPoolFormula, rollQuantity, poolFormulaBounds, diceBonusBounds,
         evalDiceBonus, isAttributeExpr }
  from '../js/dice.js';
import { abilityGroupCounts, abilityGroupIndexFor, abilityOffersPsionics, abilityRollBands,
         abilityRollMatches, applyAbilities, applyVariant, bonusesFromSkills, categoryAllows,
         categoryLabel, combineClasses, isDiceBonus, isSignedDiceBonus, parseClassMarkdown,
         psionicsTableLeftRolling, relatedFloorStatus, relatedMinimums, rollAbilityTable,
         abilityRollLimit, abilityGroupOwed, abilityProgressionAt,
         abilityTouchesPool as abilityTouchesPoolOf, abilityGroupAllowance, abilityGroupLevels,
         abilityLevelGrants, validateBonuses }
  from '../js/parser.js';
import { rollsForPsionics, withRolledPsionics } from '../js/psionics.js';
import { DRAFT_KEYS } from '../js/wizard-state.js';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { appDir, repoRoot, check, section, summary, appPath, siblingAppDirs } from './harness.mjs';
import { run as environmentChecks } from './checks/environment.mjs';
import { run as catalogDataChecks } from './checks/catalog-data.mjs';
import { run as documentedCountsChecks } from './checks/documented-counts.mjs';
import { run as bookRegistryChecks } from './checks/book-registry.mjs';
import { run as renderedUiChecks } from './checks/rendered-ui.mjs';
import { run as classCheckToolChecks } from './checks/class-check-tool.mjs';
import { run as classTagChecks } from './checks/class-tag-vocabulary.mjs';
import { run as catalogMatchingChecks } from './checks/catalog-matching.mjs';
import { run as instructionPathChecks } from './checks/instruction-paths.mjs';
import { run as hookRegistrationChecks } from './checks/hook-registration.mjs';
import { run as secondBodyChecks } from './checks/second-body.mjs';
import { run as namegenChecks } from './checks/namegen.mjs';
import { run as cityCreatorChecks } from './checks/city-creator.mjs';
import { run as auditMenuChecks } from './checks/audit-menus.mjs';
import { run as sequenceNumberChecks } from './checks/sequence-numbers.mjs';
import { run as d1ApplyGateChecks } from './checks/d1-apply-gate.mjs';
import { run as undoneTagChecks } from './checks/undone-tags.mjs';
import { run as readOnlyControlChecks } from './checks/read-only-controls.mjs';
import { run as dataScriptOrderChecks } from './checks/data-script-order.mjs';
import { run as groundTruthChecks } from './checks/ground-truth-report.mjs';
import { run as deploySweepChecks } from './checks/deploy-sweep-verdicts.mjs';
import { run as planBoardChecks } from './checks/plan-board-status.mjs';
import { run as planTickChecks } from './checks/plan-tick-verdict.mjs';
import { run as opsDisplayChecks } from './checks/ops-display.mjs';
import { run as prLandedChecks } from './checks/pr-landed-verdict.mjs';
import { run as harnessSkipChecks } from './checks/harness-skips.mjs';
import { run as sourcebookChecks } from './checks/sourcebooks-list.mjs';
import { run as catalogEditorChecks } from './checks/catalog-editor.mjs';
import { run as catalogDuplicateChecks } from './checks/catalog-duplicates.mjs';
import { run as serverPlumbingChecks } from './checks/server-plumbing.mjs';
import { run as campaignServerChecks } from './checks/campaign-server.mjs';
import { run as stashRaceChecks } from './checks/stash-races.mjs';
import { run as grantRaceChecks } from './checks/grant-races.mjs';
import { run as characterValidationChecks } from './checks/character-validation.mjs';
import { run as talentChecks } from './checks/talents.mjs';
import { run as raceAndOccupationChecks } from './checks/race-and-occupation.mjs';
import { run as skillRuleChecks } from './checks/skill-rules.mjs';
import { run as mosTotemChecks } from './checks/mos-totem.mjs';
import { run as chiPoolChecks } from './checks/chi-pool.mjs';
import { run as bioEPoolChecks } from './checks/bio-e-pools.mjs';
import { run as bioERuleChecks } from './checks/bio-e-rules.mjs';
import { run as bioEStepChecks } from './checks/bio-e-step.mjs';
import { run as bioELevelChecks } from './checks/bio-e-levels.mjs';
import { run as bioEDeriveChecks } from './checks/bio-e-derive.mjs';
import { run as bioEWorkedExampleChecks } from './checks/bio-e-worked-example.mjs';
import { run as martialArtChecks } from './checks/martial-arts.mjs';
import { run as namedProgramChecks } from './checks/named-programs.mjs';
import { run as cyberAccountChecks } from './checks/cybernetics-account.mjs';
import { run as ppePurchaseChecks } from './checks/ppe-purchases.mjs';
import { run as ppeStepChecks } from './checks/ppe-step.mjs';
import { run as psionicSaveChecks } from './checks/psionic-save-target.mjs';
import { run as startingInvocationChecks } from './checks/starting-invocations.mjs';
import { run as spellRetellingChecks } from './checks/spell-retellings.mjs';
import { run as psionicReachChecks } from './checks/psionic-reach.mjs';
import { run as deadReignTableChecks } from './checks/dead-reign-tables.mjs';
import { run as btsTableChecks } from './checks/bts-tables.mjs';
import { run as insanityTableChecks } from './checks/insanity-tables.mjs';
import { run as occupationRollChecks } from './checks/occupation-roll.mjs';
import { run as sdcBackgroundChecks } from './checks/sdc-background.mjs';
import { run as baseAttacksChecks } from './checks/base-attacks.mjs';
import { run as attributeChartChecks } from './checks/attribute-bonus-charts.mjs';
import { run as classParserChecks } from './checks/class-parser.mjs';
import { run as pageScriptChecks } from './checks/page-scripts.mjs';
import { run as sourceBookLabelChecks } from './checks/source-book-label.mjs';
import { run as markupEscapingChecks } from './checks/markup-escaping.mjs';
import { run as levelGrantChecks } from './checks/level-grants.mjs';
import { run as derivedNumberChecks } from './checks/derived-numbers.mjs';
import { run as gearChoiceChecks } from './checks/gear-choices.mjs';
import { run as gearSlugChecks } from './checks/gear-slug-constraint.mjs';
import { run as wizardDraftChecks } from './checks/wizard-drafts.mjs';
import { run as sharedKeyListChecks } from './checks/shared-key-lists.mjs';
import { run as classAuthoringChecks } from './checks/class-authoring.mjs';
import { run as classVariantChecks } from './checks/class-variants.mjs';
import { run as pickerFilterChecks } from './checks/picker-filter.mjs';
import { run as startingPoolChecks } from './checks/starting-pools.mjs';
import { run as abilityChoiceChecks } from './checks/ability-choices.mjs';
import { run as attributeRollChecks } from './checks/attribute-rolls.mjs';
import { run as skillPercentageChecks } from './checks/skill-percentages.mjs';
import { run as alignmentChecks } from './checks/alignments.mjs';
import { run as randomPsionicChecks } from './checks/random-psionics.mjs';
import { run as diceBonusChecks } from './checks/dice-bonuses.mjs';
import { run as categoryRestrictionChecks } from './checks/category-restrictions.mjs';
import { run as inlineHandlerChecks } from './checks/inline-handlers.mjs';
import { run as skillProgramChecks } from './checks/skill-programs.mjs';
import { run as superAbilityChecks } from './checks/super-abilities.mjs';
import { run as spellDriftChecks } from './checks/spell-drift.mjs';
import { run as poolRerollChecks } from './checks/pool-rerolls.mjs';
import { run as controlBorderChecks } from './checks/control-borders.mjs';
import { run as raceDiscardChecks } from './checks/race-discards.mjs';
import { run as levelPickKeyChecks } from './checks/level-pick-keys.mjs';
import { run as offlineQueueChecks } from './checks/offline-queue.mjs';

levelGrantChecks();
characterValidationChecks();
derivedNumberChecks();

// ---------- js/derive.js and the class template, for the sections below ----------
// Two classic scripts, so each is loaded by evaluating it against a stand-in
// global rather than imported. The sections that only tested them moved to
// checks/derived-numbers.mjs and checks/class-authoring.mjs, which build their
// own; these are for the sections still here. `derive` and `D` are one object
// under the two names its readers use.
const deriveWindow = {};
new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(deriveWindow, deriveWindow);
const derive = deriveWindow.derive;
const D = derive;
const tplWindow = {};
new Function('globalThis', readFileSync(join(appDir, 'js', 'class-template.js'), 'utf8')).call(tplWindow, tplWindow);
const classTemplate = tplWindow.classTemplate;

await catalogDuplicateChecks();
gearChoiceChecks();
wizardDraftChecks();
await sharedKeyListChecks();
gearSlugChecks();
classAuthoringChecks();
await classVariantChecks();

pickerFilterChecks();
await startingPoolChecks();

await talentChecks();

abilityChoiceChecks();

await raceAndOccupationChecks();

attributeRollChecks();

// A game's own chart (Ninjas & Superspies printed 17), and that every other
// system still reads the one above: checks/attribute-bonus-charts.mjs.
attributeChartChecks();

skillPercentageChecks();
alignmentChecks();
randomPsionicChecks();
diceBonusChecks();
categoryRestrictionChecks();
inlineHandlerChecks();
skillProgramChecks();
superAbilityChecks();

await skillRuleChecks();

spellDriftChecks();
await poolRerollChecks();
controlBorderChecks();
await raceDiscardChecks();
levelPickKeyChecks();

await serverPlumbingChecks();

await renderedUiChecks();

await offlineQueueChecks();

mosTotemChecks();

// Chi, N&S p16: checks/chi-pool.mjs.
chiPoolChecks();

// A Splicer's Bio-E pools, Splicers pp.143-164: checks/bio-e-pools.mjs.
bioEPoolChecks();

// Spending it, Splicers p.77: checks/bio-e-rules.mjs.
bioERuleChecks();

// The wizard's Bio-E step that spends it: checks/bio-e-step.mjs.
bioEStepChecks();

// And each level after creation rolls, spends and banks it: checks/bio-e-levels.mjs.
bioELevelChecks();

// And what its purchases make of each construct, Splicers pp.70-72: checks/bio-e-derive.mjs.
bioEDeriveChecks();

// And the book's own worked example, on the catalog's rows, Splicers pp.107-108: checks/bio-e-worked-example.mjs.
bioEWorkedExampleChecks();

// Martial art forms, N&S p47-55, p81-83, p164-165: checks/martial-arts.mjs.
await martialArtChecks();

// Named skill programs picked by kind, N&S p26, p47-55: checks/named-programs.mjs.
namedProgramChecks();

// The cybernetics expense account, N&S p17, p49-55: checks/cybernetics-account.mjs.
await cyberAccountChecks();

// P.P.E. purchases priced per class, BTS pp.50-74: checks/ppe-purchases.mjs.
await ppePurchaseChecks();

// A class's own save vs psionics, BTS p.45: checks/psionic-save-target.mjs.
await psionicSaveChecks();

// Starting invocations rolled per spell level, each known as spell or ritual,
// BTS pp.99-100: checks/starting-invocations.mjs.
startingInvocationChecks();

// A spell a game retells is offered as the retelling only: checks/spell-retellings.mjs.
await spellRetellingChecks();

// A psionic power held under another game reaches one that prices it:
// checks/psionic-reach.mjs.
await psionicReachChecks();

// The wizard's Purchases step and the sheet's list of them: checks/ppe-step.mjs.
ppeStepChecks();

// The Morphus tables (migration 068, Nightbane survey D5). One row per ENTRY of
// a percentile table, and an entry's name repeats across tables - so the three
// decisions pinned here are the ones a tidy-up would undo: the stored `key` and
// the CHECK that holds it to its parts, bonuses through the class validator,
// and the JSON lists validated rather than stored as whatever text arrived.
section('Morphus tables catalog');
{
  const mo = CATALOGS.morphus;
  check('morphus exists and points at morphus_characteristics',
    !!mo && mo.table === 'morphus_characteristics');
  const f = (n) => (mo ? mo.fields : []).find((x) => x.name === n);
  check('and is keyed and displayed on the stored key, not on a name that repeats',
    !!mo && mo.uniqueField === 'key' && mo.displayField === 'key');
  check('and `kind` is a select that keeps an unrecognised stored value',
    f('kind')?.type === 'select' && f('kind').allowOther === true
    && ['effect', 'route', 'combination', 'intro'].every((k) => f('kind').options.includes(k)));

  // The SAME validateBonuses a class goes through, with dice and pools allowed:
  // an accepted pool dice form and a refused one prove the validator ran.
  check('bonuses go through validateBonuses and accept dice and pools',
    f('bonuses')?.type === 'bonuses'
    && !coerceField(f('bonuses'), '{"attributes":{"PS":"1d6"},"pools":{"sdc":"1d4x10"}}').error);
  check('and refuse what that validator refuses',
    !!coerceField(f('bonuses'), '{"pools":{"sdc":"1d4*10"}}').error);

  const routes = f('routes');
  check('routes accept a list of {table, count}, including a table the book never prints',
    coerceField(routes, '[{"table":"Bear","count":1}]').value === '[{"table":"Bear","count":1}]');
  check('and refuse a count below one',
    !!coerceField(routes, '[{"table":"Canine","count":0}]').error);
  check('and a key no reader knows', !!coerceField(routes, '[{"table":"Canine","count":1,"odds":5}]').error);
  check('and a value that is not a list', !!coerceField(routes, '{"table":"Canine","count":1}').error);
  check('and store NULL for blank or empty, so "has routes" is IS NOT NULL',
    coerceField(routes, '').value === null && coerceField(routes, '[]').value === null);
  // TEXT, because 73 entries add a roll. The same isDiceBonus a bonus value goes
  // through, so the two cannot disagree about what a roll looks like.
  const hf = f('horror_factor');
  check('horror_factor takes dice, stored as written',
    hf?.type === 'dice' && ['1d4', '1d6', '1d4+1', '1d4+2'].every((d) => coerceField(hf, d).value === d));
  check('and a whole number, stored as text', coerceField(hf, 2).value === '2' && coerceField(hf, ' 3 ').value === '3');
  check('and refuses anything else', ['1d', 'd6', 'lots', '1.5'].every((v) => !!coerceField(hf, v).error)
    && !!coerceField(hf, 1.5).error);
  check('while horror_factor_set stays a plain integer', f('horror_factor_set')?.type === 'int');
  check('sub_choices accept strings and refuse anything else',
    coerceField(f('sub_choices'), '["Wolf","Fox"]').value === '["Wolf","Fox"]'
    && !!coerceField(f('sub_choices'), '["Wolf", 3]').error);

  // The key is only as good as the CHECK behind it. Built from schema.sql, as
  // the column check above is, so this is what a FRESH database enforces.
  const mem = new DatabaseSync(':memory:');
  mem.exec(readFileSync(join(appDir, '..', '..', 'db', 'schema.sql'), 'utf8'));
  const ins = mem.prepare('INSERT INTO morphus_characteristics (key, table_name, roll_low, roll_high, name, kind) VALUES (?,?,?,?,?,?)');
  const refuses = (...args) => { try { ins.run(...args); return false; } catch { return true; } };
  check('a row whose key is "<table_name>: <name>" is accepted',
    !refuses('Canine: Were-Canine', 'Canine', 21, 45, 'Were-Canine', 'effect'));
  check('and one whose key disagrees with its parts is refused',
    refuses('Canine: Canine Head', 'Canine', 81, 100, 'Were-Canine', 'effect'));
  check('the same name in ANOTHER table is a different entry',
    !refuses('Feline: Were-Canine', 'Feline', 1, 10, 'Were-Canine', 'effect'));
  check('and a fresh build records migration 068',
    !!mem.prepare("SELECT 1 FROM schema_migrations WHERE filename = '068-morphus-characteristics.sql'").get());
  mem.close();

  // A table CHECK is refused input, not a server fault. Pinned on the handler
  // itself and on both write paths calling it: until 2026-10-22 this matched
  // the comment naming the constraint plus any later 422 in the file.
  const rowsSrc = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator', 'catalogs', 'rows.js'), 'utf8');
  const refusalAt = rowsSrc.indexOf('function checkRefusal(');
  const refusal = refusalAt < 0 ? '' : rowsSrc.slice(refusalAt, rowsSrc.indexOf('\n}', refusalAt));
  check('the catalog write path answers a CHECK failure with a 422',
    /CHECK constraint failed[\s\S]*?\}, 422\)/.test(refusal)
      && (rowsSrc.match(/const refused = checkRefusal\(e\);\s*if \(refused\) return refused;/g) || []).length === 2,
    'checkRefusal in rows.js no longer answers 422, or a write path stopped calling it');
}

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

section('A class ability picked at set levels (BOOK-INGEST-AUDIT F116)');
{
  const LF = String.fromCharCode(10);
  const mk = (...lines) => parseClassMarkdown(
    ['---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', 'category: occ', 'occ_group: men-of-arms',
     'tags: []', 'men_of_arms: true', ...lines, '---', '', '## Lore', '', 'x', ''].join(LF));
  const DEFS = ['  - { name: "Stone Ox", description: "x", bonuses: { pools: { sdc: "4d4x10" } } }',
    '  - { name: "Wrist Hardening", description: "x", bonuses: { attributes: { PS: "1d6" } } }',
    '  - { name: "Dam Sum Sing", description: "x", bonuses: { pools: { sdc: 20 } } }',
    '  - { name: "Iron Hand", description: "x" }',
    '  - { name: "Vanish", description: "x" }', '  - { name: "Fade", description: "x" }'];
  const EX = '["Stone Ox", "Wrist Hardening", "Dam Sum Sing", "Iron Hand"]';
  // The Sohei's shape: an exercise at 1, 5 and 9; and the Bishamon's: an art at 3, none at creation.
  const cls = mk('special_abilities:', ...DEFS,
    `  - { choose: 1, at_levels: [1, 5, 9], from: ${EX}, note: "A body hardening exercise." }`,
    '  - { choose: 1, at_levels: [3], from: ["Vanish", "Fade"] }');
  check('a choice group may state the levels it is picked at', cls.ok && cls.warnings.length === 0,
    [...cls.errors, ...cls.warnings].join('; '));
  const [exercises, arts] = cls.data.special_abilities.filter((e) => e.choose);
  check('the levels are read back in order, and a group without them has none',
    String(abilityGroupLevels(exercises)) === '1,5,9' && abilityGroupLevels({ choose: 2, from: ['a'] }) === null);

  // THE LIMIT DEPENDS ON THE LEVEL. Everything that measured picks against
  // `choose` asks this instead.
  check('a levelled group allows one round of choose for each of its levels reached',
    abilityGroupAllowance(exercises, 1) === 1 && abilityGroupAllowance(exercises, 4) === 1
    && abilityGroupAllowance(exercises, 5) === 2 && abilityGroupAllowance(exercises, 15) === 3);
  check('a group with no level-1 pick allows nothing at creation, and owes nothing there',
    abilityGroupAllowance(arts, 1) === 0 && abilityGroupOwed(arts) === 0
    && abilityGroupAllowance(arts, 3) === 1);
  check('a plain choose group is what it always was, at any level',
    abilityGroupAllowance({ choose: 2, from: ['a', 'b'] }, 1) === 2
    && abilityGroupAllowance({ choose: 2, from: ['a', 'b'] }, 9) === 2
    && abilityGroupOwed({ choose: 2, from: ['a', 'b'] }) === 2 && abilityGroupOwed(exercises) === 1);
  check('at_levels must be rising whole levels, with choose, and never beside rolls',
    !mk('special_abilities:', ...DEFS, `  - { choose: 1, at_levels: [3, 3], from: ${EX} }`).ok
    && !mk('special_abilities:', ...DEFS, `  - { choose: 1, at_levels: [5, 3], from: ${EX} }`).ok
    && !mk('special_abilities:', ...DEFS, `  - { choose: 1, at_levels: [0, 3], from: ${EX} }`).ok
    && !mk('special_abilities:', ...DEFS, `  - { choose: 1, at_levels: [], from: ${EX} }`).ok
    && !mk('special_abilities:', ...DEFS, `  - { at_levels: [3], from: ${EX} }`).ok
    && !mk('special_abilities:', '  - { name: "K (01-50): A" }', '  - { name: "K (51-00): B" }',
      '  - { rolls: 2, at_levels: [3], from: ["K (01-50): A", "K (51-00): B"] }').ok);

  // THE GRANTS, itemised by the level that earned each, level 1 never among them.
  const grants = abilityLevelGrants(cls.data, 1, 9);
  check('levels above the starting one are granted, each with its list, its slot and its note',
    grants.map((g) => `${g.level}:${g.slot}:${g.count}`).join() === '3:1:1,5:0:1,9:0:1'
    && grants[1].from.length === 4 && grants[1].note === 'A body hardening exercise.' && grants[0].note === undefined);
  check('a span collects only what lies inside it',
    abilityLevelGrants(cls.data, 5, 9).map((g) => g.level).join() === '9'
    && abilityLevelGrants(cls.data, 9, 15).length === 0 && abilityLevelGrants({}, 1, 15).length === 0);
  const banked = powerGrantsFor(cls.data, 1, 9).filter((g) => g.kind === 'ability');
  check('powerGrantsFor banks them as their own kind, the list in from and every other restriction null',
    banked.length === 3 && banked.every((g) => g.spell_levels === null && g.categories === null && Array.isArray(g.from)));
  check('and a class with no levelled group banks none',
    powerGrantsFor({ special_abilities: [{ name: 'A' }, { choose: 1, from: ['A'] }] }, 1, 15)
      .filter((g) => g.kind === 'ability').length === 0);

  // SPENDING. No catalog row: the grant's own list is the restriction.
  const env = { DB: { prepare: () => {
    const q = { all: async () => ({ results: [] }), first: async () => null };
    return { ...q, bind: () => q };
  }, batch: async (st) => Promise.all(st.map((x) => x.all())) } };
  const spend = (names, existingAbilities = ['Iron Hand']) => resolvePowerPicks(env, {
    picks: names.map((name) => ({ kind: 'ability', name, granted_at_level: 5, slot: 0 })),
    grants: banked, existingPowers: [], existingAbilities, system: 'rifts' });
  const good = await spend(['stone ox']);
  check('a pick on the grant\'s list resolves into abilities, not powers, in the list\'s own spelling',
    good.errors.length === 0 && good.powers.length === 0 && good.abilities?.[0]?.name === 'Stone Ox'
    && good.spent.get('ability:5:0') === 1, good.errors.join('; '));
  check('a name off the list is refused',
    (await spend(['Vanish'])).errors.some((e) => e.includes('not on the list')));
  check('an ability already held is refused',
    (await spend(['Iron Hand'])).errors.some((e) => e.includes('already held')));
  check('two picks against a grant of one are refused',
    (await spend(['Stone Ox', 'Dam Sum Sing'])).errors.some((e) => e.includes('already full')));
  check('a pick for a level nothing granted is refused',
    (await resolvePowerPicks(env, { picks: [{ kind: 'ability', name: 'Stone Ox', granted_at_level: 7, slot: 0 }],
      grants: banked, existingPowers: [], existingAbilities: [], system: 'rifts' })).errors
      .some((e) => e.includes('no ability grant from level 7')));

  // WHAT SPENDING ROLLS. Flat attribute, combat and save bonuses fold at render;
  // dice and pool bonuses are stored at creation and nowhere else, so a pick
  // made later would add nothing unless the spend path writes them.
  const fixed = (d) => ({ '4d4x10': 70, '1d6': 4 }[d]);
  const before = { sdc_max: 40, sdc_current: 35, hp_max: 20, hp_current: 20, mdc_max: null,
    attribute_bonuses: { PS: 2 }, rolled_bonuses: { combat: { initiative: 1 }, saves: {} } };
  const fx = abilityPickEffects(cls.data, ['Stone Ox', 'Wrist Hardening', 'Dam Sum Sing', 'Iron Hand'], before, fixed);
  check('a dice pool bonus is rolled into the maximum and the current pool',
    fx.pools.sdc_max === 40 + 70 + 20 && fx.pools.sdc_current === 35 + 70 + 20);
  check('a dice attribute bonus is added to what the character already rolled',
    fx.attribute_bonuses.PS === 6);
  check('untouched stores are left alone, so the write names only what moved',
    fx.rolled_bonuses === null && !('hp_max' in fx.pools) && !('mdc_max' in fx.pools));
  check('each roll is reported, with the ability it came from',
    fx.rolled.some((r) => r.ability === 'Stone Ox' && r.dice === '4d4x10' && r.value === 70)
    && fx.rolled.some((r) => r.ability === 'Dam Sum Sing' && r.dice === null && r.value === 20));
  check('a pool the character does not have is not conjured',
    abilityPickEffects(cls.data, ['Stone Ox'], { sdc_max: null, sdc_current: null }, fixed).pools.sdc_max === undefined);
  check('an ability with nothing to roll changes nothing',
    JSON.stringify(abilityPickEffects(cls.data, ['Iron Hand'], before, fixed))
      === '{"attribute_bonuses":null,"rolled_bonuses":null,"pools":{},"rolled":[]}');
  check('the character passed in is not mutated', before.sdc_max === 40 && before.attribute_bonuses.PS === 2);

  // THE SERVER'S COUNT is by level, in both directions.
  const v = (level, abilities) => validateCharacter({ character: { level }, cls: cls.data, skills: [],
    attributes: {}, abilities, catalog: new Map() }).violations.filter((x) => x.rule === 'ability_count');
  check('at level 1 one exercise is allowed and a second is not',
    v(1, ['Stone Ox']).length === 0 && v(1, ['Stone Ox', 'Iron Hand']).length === 1);
  check('at level 5 the second exercise and the level-3 art are allowed, which used to be refused',
    v(5, ['Stone Ox', 'Iron Hand', 'Vanish']).length === 0);
  check('and a fourth pick at level 5 is still one too many',
    v(5, ['Stone Ox', 'Iron Hand', 'Vanish', 'Dam Sum Sing']).length === 1);

  // The wizard, the sheet, the endpoints and the schema, pinned by source.
  const appSrc = readFileSync(appPath('app.js'), 'utf8');
  check('the wizard offers a levelled group for its level-1 pick only',
    /const limit = abilityGroupAllowance\(g, 1\);/.test(appSrc)
    && /const limit = abilityGroupAllowance\(groups\[gi\], 1\);/.test(appSrc));
  const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet offers a banked class ability from its own list, not from a catalog',
    /if \(g\.kind === 'ability'\) return abilityPickRows\(g\);/.test(sheetSrc)
    && /function abilityPickRows\(g\)[\s\S]{0,900}data-kind="ability"/.test(sheetSrc));
  const fnDir = join(appDir, '..', '..', 'functions', 'api', 'character-creator');
  const spendSrc = readFileSync(join(fnDir, 'characters', '[id]', 'power-picks.js'), 'utf8');
  check('the banked-picks endpoint stores an ability in abilities, with what it rolled, after validating it',
    /existingAbilities: character\.abilities/.test(spendSrc) && /abilityPickEffects\(cls,/.test(spendSrc)
    && /const sets = \['abilities = \?'\];/.test(spendSrc) && /validateCharacter\(\{/.test(spendSrc));
  check('and an ability-only spend no longer answers "Nothing to spend"',
    /if \(!resolved\.powers\.length && !gainedAbilities\.length\)/.test(spendSrc));
  const confirmSrc = readFileSync(join(fnDir, 'characters', '[id]', 'level-confirm.js'), 'utf8');
  check('level-confirm banks an ability grant and refuses to spend one itself',
    /p\?\.kind === 'ability'/.test(confirmSrc) && /chosen from the banked picks/.test(confirmSrc));
  const createSrc = readFileSync(join(fnDir, 'characters.js'), 'utf8');
  check('creation above level one banks the levels skipped, once',
    /level > 1 && !bankPowers\.some\(\(g\) => g\?\.kind === 'ability'\)/.test(createSrc));
  const npcSrc = readFileSync(join(appDir, 'js', 'npc-generate.js'), 'utf8');
  check('the NPC generator picks only what a group allows at creation',
    /const want = abilityGroupAllowance\(g, 1\);/.test(npcSrc));
  const schemaSrc = readFileSync(join(appDir, '..', '..', 'db', 'schema.sql'), 'utf8');
  check('schema.sql admits the kind a fresh database needs',
    /kind TEXT NOT NULL CHECK \(kind IN \('spell', 'psionic', 'talent', 'talent_purchase', 'ability', 'martial_art_power'\)\)/.test(schemaSrc));
}

// A Ninjas & Superspies form grants Martial Art Power picks at set levels, and
// each banks in `pending_power_picks` as kind 'martial_art_power' (migration
// 100, plan sys-04 row 12). Run, not read: a fresh database built from
// schema.sql must take the row and still refuse a kind nobody declared, and the
// migration must carry an existing table's rows across its rebuild.
section('pending_power_picks admits a Martial Art Power pick (migration 100)');
{
  const dbDir = join(appDir, '..', '..', 'db');
  const bank = (db, kind) => {
    try {
      db.prepare('INSERT INTO pending_power_picks (character_id, granted_at_level, count, kind) VALUES (1, 6, 1, ?)').run(kind);
      return true;
    } catch { return false; }
  };
  const fresh = new DatabaseSync(':memory:');
  fresh.exec(readFileSync(join(dbDir, 'schema.sql'), 'utf8'));
  fresh.exec('PRAGMA foreign_keys = OFF');
  check('a database built from schema.sql banks a martial_art_power pick', bank(fresh, 'martial_art_power'));
  check('and still refuses a kind nobody declared', !bank(fresh, 'martial_art'));
  check('and records migration 100 as applied, by its guarded seed line',
    fresh.prepare("SELECT count(*) AS n FROM schema_migrations WHERE filename = '100-pending-power-picks-martial-art-power.sql'").get().n === 1);
  fresh.close();

  // The table as 090 left it, holding rows, then 100 applied over it.
  const old = new DatabaseSync(':memory:');
  old.exec('PRAGMA foreign_keys = OFF');
  old.exec(`CREATE TABLE schema_migrations (filename TEXT PRIMARY KEY);
    CREATE TABLE pending_power_picks (
      id INTEGER PRIMARY KEY AUTOINCREMENT, character_id INTEGER NOT NULL, granted_at_level INTEGER NOT NULL,
      count INTEGER NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('spell', 'psionic', 'talent', 'talent_purchase', 'ability')),
      spell_levels TEXT, spell_traditions TEXT, categories TEXT, slot INTEGER NOT NULL DEFAULT 0,
      from_names TEXT, note TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), claimed_at TEXT);
    INSERT INTO pending_power_picks (character_id, granted_at_level, count, kind, spell_levels, from_names)
      VALUES (1, 2, 2, 'spell', '[1,2]', NULL), (1, 4, 1, 'talent', NULL, NULL), (2, 3, 1, 'ability', NULL, '["Vanish"]');`);
  check('before migration 100 the old table refuses the kind', !bank(old, 'martial_art_power'));
  old.exec("DELETE FROM pending_power_picks WHERE kind = 'martial_art_power'");
  const dump = () => JSON.stringify(old.prepare('SELECT * FROM pending_power_picks ORDER BY id').all());
  const before = dump();
  old.exec(readFileSync(join(dbDir, 'migrations', '100-pending-power-picks-martial-art-power.sql'), 'utf8'));
  check('migration 100 carries every existing row across the rebuild, unchanged', dump() === before, dump());
  check('and the rebuilt table banks a martial_art_power pick', bank(old, 'martial_art_power'));
  check('and the index came back',
    old.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type = 'index' AND name = 'idx_pending_power_picks_character'").get().n === 1);
  old.close();
}

// The sheet's banked panel draws the wizard's Roll d100 for a band-named
// ability list, one per owed row, and nothing for a plain list or a table with
// a hole in it. The sheet's own functions, run here against the real band rule.
section('The banked ability panel rolls a band-named list (BOOK-INGEST-AUDIT F145)');
{
  const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
  const from = sheetSrc.indexOf('// The selects for one banked class-ability grant.');
  const to = sheetSrc.indexOf('\nasync function claimPowers(');
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const bands = ['Insanity (01-40): Fear', 'Insanity (41-70): Rage',
    'Insanity (71-00): Dread', 'Insanity (71-00): Gloom'];
  const table = ['Insanity (01-40): Fear', 'Insanity (41-00): Rage'];
  let run = null;
  try {
    run = new Function('C', 'escHtml', 'globalThis', 'document', sheetSrc.slice(from, to)
      + '\nreturn { abilityPickRows, rollBankedAbility };');
  } catch (e) { check('the banked ability rows parse outside the page', false, e.message); }
  const world = (pending, held = [], roll = 50, doc = null) => {
    const C = { data: { abilities: held }, cls: null, pendingPowers: pending };
    const g = { abilityRoll: { abilityRollBands, abilityRollMatches },
      diceRoll: { evalDice: (e) => (e === '1d100' ? roll : NaN) } };
    return run && from > 0 && to > from ? run(C, esc, g, doc) : null;
  };
  const grant = (list, count = 1) => ({ kind: 'ability', granted_at_level: 2, slot: 0, count, from: list });
  const buttons = (html) => (html.match(/🎲 Roll d100/g) || []).length;
  const w = world([]);
  const banded = w ? w.abilityPickRows(grant(table, 2)) : '';
  check('a band-named grant draws one Roll d100 per owed row',
    buttons(banded) === 2 && banded.includes('onclick="rollBankedAbility(\'claim-power-ability-2-0-1\')"')
    && banded.includes('id="roll-claim-power-ability-2-0-0"'), banded.slice(0, 300));
  check('a plain-named grant draws none',
    !!w && buttons(w.abilityPickRows(grant(['Fear', 'Rage']))) === 0);
  check('and neither does a band-named list with a hole in it',
    !!w && buttons(w.abilityPickRows(grant(['Insanity (01-40): Fear', 'Insanity (51-00): Rage']))) === 0);
  check('and the button does not change the select every "Learn these" reads',
    /<select id="claim-power-ability-2-0-0"\s+data-level="2" data-slot="0" data-kind="ability">/.test(banded));

  // The handler, on a stand-in page: the roll sets the select, or leaves it.
  const page = (options) => {
    const sel = { value: 'stale', dataset: { level: '2', slot: '0' },
      options: ['', ...options].map((value) => ({ value })) };
    const out = { innerHTML: '' };
    const doc = { getElementById: (x) => (x === 'claim-power-ability-2-0-0' ? sel
      : x === 'roll-claim-power-ability-2-0-0' ? out : null) };
    return { sel, out, doc };
  };
  const rollOn = (list, roll, held = []) => {
    const p = page(list.filter((n) => !held.includes(n)));
    const wr = world([grant(list)], held, roll, p.doc);
    if (wr) wr.rollBankedAbility('claim-power-ability-2-0-0');
    return p;
  };
  const one = rollOn(table, 55);
  check('a roll sets the row\'s select to the band it lands in, and says what it rolled',
    one.sel.value === 'Insanity (41-00): Rage' && one.out.innerHTML.includes('Rolled <b>55</b>'), one.out.innerHTML);
  const two = rollOn(bands, 90);
  check('a band the book prints two results for leaves the choice to the player',
    two.sel.value === '' && /2 results for this band/.test(two.out.innerHTML), two.out.innerHTML);
  const held = rollOn(table, 10, ['Insanity (01-40): Fear']);
  check('a result already held picks nothing and says so',
    held.sel.value === '' && /already held/.test(held.out.innerHTML), held.out.innerHTML);
}

section('A level of a levelled group may carry its own count (BOOK-INGEST-AUDIT F127)');
{
  const LF = String.fromCharCode(10);
  const mk = (...lines) => parseClassMarkdown(
    ['---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', 'category: occ', 'occ_group: men-of-arms',
     'tags: []', 'men_of_arms: true', ...lines, '---', '', '## Lore', '', 'x', ''].join(LF));
  const NAMES = ['Stone Ox', 'Wrist Hardening', 'Dam Sum Sing', 'Iron Hand', 'Kick Practice', 'Stone Ball'];
  const DEFS = NAMES.map((n) => `  - { name: "${n}", description: "x" }`);
  const EX = JSON.stringify(NAMES).replace(/,/g, ', ');
  const group = (levels, choose = 'choose: 1, ') => `  - { ${choose}at_levels: ${levels}, from: ${EX} }`;
  // The Fu Yao Da Chia's shape: four at creation, one more at each later level.
  const cls = mk('special_abilities:', ...DEFS, group('[{ level: 1, count: 4 }, 3, 6]'));
  check('an at_levels entry may be { level, count } beside bare numbers',
    cls.ok && cls.warnings.length === 0, [...cls.errors, ...cls.warnings].join('; '));
  const g = cls.data.special_abilities.find((e) => e.choose);
  check('the levels read back as numbers, whichever shape stated them',
    String(abilityGroupLevels(g)) === '1,3,6');
  check('the group allows its own count at level 1 and choose at each later level',
    abilityGroupAllowance(g, 1) === 4 && abilityGroupAllowance(g, 2) === 4
    && abilityGroupAllowance(g, 3) === 5 && abilityGroupAllowance(g, 6) === 6
    && abilityGroupOwed(g) === 4,
    `1:${abilityGroupAllowance(g, 1)} 3:${abilityGroupAllowance(g, 3)} 6:${abilityGroupAllowance(g, 6)}`);
  const grants = abilityLevelGrants(cls.data, 1, 3);
  check('levelling from 1 to 3 yields one grant of count 1, the creation four never among them',
    grants.length === 1 && grants[0].level === 3 && grants[0].count === 1 && grants[0].from.length === 6,
    JSON.stringify(grants));
  const later = mk('special_abilities:', ...DEFS, group('[2, { level: 4, count: 2 }]')).data;
  check('a later level may carry the count too, and its grant banks that many',
    abilityGroupAllowance(later.special_abilities.at(-1), 1) === 0
    && abilityLevelGrants(later, 1, 4).map((x) => `${x.level}:${x.count}`).join() === '2:1,4:2'
    && powerGrantsFor(later, 1, 4).filter((x) => x.kind === 'ability').map((x) => x.count).join() === '1,2');

  // OPT-IN: a group of bare numbers gives the numbers it gave before this.
  const bare = { choose: 4, at_levels: [1, 3, 6], from: NAMES };
  check('an all-bare group is unchanged: choose at every level reached',
    abilityGroupAllowance(bare, 1) === 4 && abilityGroupAllowance(bare, 3) === 8
    && abilityGroupAllowance(bare, 6) === 12 && String(abilityGroupLevels(bare)) === '1,3,6'
    && abilityLevelGrants({ special_abilities: [bare] }, 1, 6).map((x) => `${x.level}:${x.count}`).join() === '3:4,6:4');

  // THE WIZARD'S SENTENCE under "choose N" says what each LATER level brings.
  // It read "And again at levels 3, 6" for every levelled group, which under a
  // heading of "choose 4" is four more each time - wrong for the three China 2
  // classes that give four (or two) and then one. The render path is
  // browser-only, so the function is run out of app.js's own source against the
  // real parser functions: a count typed into the sentence, or read off
  // `choose`, fails here.
  {
    const appSrc = readFileSync(appPath('app.js'), 'utf8');
    const from = appSrc.indexOf('function abilityLaterPicksNote(group) {');
    const to = appSrc.indexOf("function abilityPicker(side = 'rcc')");
    const say = from < 0 || to < from ? () => 'abilityLaterPicksNote not found in app.js'
      : new Function('abilityGroupLevels', 'abilityGroupAllowance',
        `${appSrc.slice(from, to)}\nreturn abilityLaterPicksNote;`)(abilityGroupLevels, abilityGroupAllowance);
    const picker = appSrc.slice(to, appSrc.indexOf('function abilityDef('));
    check('the wizard builds the later-levels sentence from the group, and the old wording is gone',
      /const laterText = abilityLaterPicksNote\(g\);/.test(picker) && !/And again at level/.test(appSrc));
    check('four now and one at each later level reads as one more each time, not as four again',
      say(g) === 'One more at each of levels 3 and 6, on the sheet.', say(g));
    check('and the Fu Yao Da Chia schedule lists all five levels in one clause',
      say({ choose: 1, at_levels: [{ level: 1, count: 4 }, 3, 6, 9, 12, 15], from: NAMES })
        === 'One more at each of levels 3, 6, 9, 12 and 15, on the sheet.',
      say({ choose: 1, at_levels: [{ level: 1, count: 4 }, 3, 6, 9, 12, 15], from: NAMES }));
    check('an all-bare group still says the full choose again at each later level',
      say(bare) === 'Four more at each of levels 3 and 6, on the sheet.'
      && say({ choose: 2, at_levels: [1, 3], from: NAMES }) === 'Two more at level 3, on the sheet.',
      `${say(bare)} | ${say({ choose: 2, at_levels: [1, 3], from: NAMES })}`);
    const mixed = { choose: 1, at_levels: [{ level: 1, count: 2 }, { level: 3, count: 2 }, 6, 9], from: NAMES };
    check('later levels that bring different counts are each named',
      say(mixed) === 'Two more at level 3, and one more at each of levels 6 and 9, on the sheet.', say(mixed));
    check('a group with no later level prints no sentence',
      say({ choose: 2, from: NAMES }) === '' && say({ choose: 2, at_levels: [1], from: NAMES }) === ''
      && say({ choose: 2, at_levels: ['x'], from: NAMES }) === '');
  }

  // THE "CHOSEN LATER" PANEL of a group with no level-1 pick said "N of these
  // at levels 3, 6, 9" with N read off `choose`, so `choose: 1` with a level 3
  // that states a count of 2 read as one at level 3 while the sheet banks two.
  // Run out of app.js's source against the real parser functions, as above.
  {
    const appSrc = readFileSync(appPath('app.js'), 'utf8');
    const from = appSrc.indexOf('function abilityLaterPicksNote(group) {');
    const to = appSrc.indexOf("function abilityPicker(side = 'rcc')");
    const panel = from < 0 || to < from ? () => 'abilityChosenLaterNote not found in app.js'
      : new Function('abilityGroupLevels', 'abilityGroupAllowance',
        `${appSrc.slice(from, to)}\nreturn abilityChosenLaterNote;`)(abilityGroupLevels, abilityGroupAllowance);
    const picker = appSrc.slice(to, appSrc.indexOf('function abilityDef('));
    const tail = ', picked on the sheet when the level is reached.';
    check('the chosen-later panel takes its sentence from the group, and the choose-count wording is gone',
      /<p class="muted small">\$\{abilityChosenLaterNote\(g\)\}<\/p>/.test(picker) && !/\+g\.choose \|\| 1\} of these/.test(appSrc));
    const odd = { choose: 1, at_levels: [{ level: 3, count: 2 }, 6, 9], from: NAMES };
    check('a later level stating its own count is said with that count, which is what the sheet banks',
      panel(odd) === `Nothing to choose now: two at level 3, and one at each of levels 6 and 9${tail}`
      && abilityLevelGrants({ special_abilities: [odd] }, 1, 9).map((x) => `${x.level}:${x.count}`).join() === '3:2,6:1,9:1',
      panel(odd));
    check('bare later levels say choose at each, and a single later level is one "level"',
      panel({ choose: 2, at_levels: [3, 6], from: NAMES }) === `Nothing to choose now: two at each of levels 3 and 6${tail}`
      && panel({ choose: 1, at_levels: [5], from: NAMES }) === `Nothing to choose now: one at level 5${tail}`,
      `${panel({ choose: 2, at_levels: [3, 6], from: NAMES })} | ${panel({ choose: 1, at_levels: [5], from: NAMES })}`);
  }

  // THE SERVER'S COUNT follows the entry's own number.
  const v = (level, abilities) => validateCharacter({ character: { level }, cls: cls.data, skills: [],
    attributes: {}, abilities, catalog: new Map() }).violations.filter((x) => x.rule === 'ability_count');
  check('the server allows four at level 1, a fifth at level 3, and refuses a fifth at level 2',
    v(1, NAMES.slice(0, 4)).length === 0 && v(3, NAMES.slice(0, 5)).length === 0
    && v(2, NAMES.slice(0, 5)).length === 1 && v(3, NAMES).length === 1);

  check('a malformed entry is refused: a count of 0, a fraction, a missing or misspelt key, a stray one',
    !mk('special_abilities:', ...DEFS, group('[{ level: 1, count: 0 }, 3]')).ok
    && !mk('special_abilities:', ...DEFS, group('[{ level: 1, count: 1.5 }, 3]')).ok
    && !mk('special_abilities:', ...DEFS, group('[{ level: 1 }, 3]')).ok
    && !mk('special_abilities:', ...DEFS, group('[{ count: 4 }, 3]')).ok
    && !mk('special_abilities:', ...DEFS, group('[{ level: 1, cuont: 4 }, 3]')).ok
    && !mk('special_abilities:', ...DEFS, group('[{ level: 1, count: 4, note: "x" }, 3]')).ok
    && !mk('special_abilities:', ...DEFS, group('[{ level: 0, count: 4 }, 3]')).ok
    && !mk('special_abilities:', ...DEFS, group('["1", 3]')).ok);
  check('levels still rise across both shapes, and choose is still required',
    !mk('special_abilities:', ...DEFS, group('[{ level: 3, count: 4 }, 3]')).ok
    && !mk('special_abilities:', ...DEFS, group('[5, { level: 3, count: 2 }]')).ok
    && !mk('special_abilities:', ...DEFS, group('[{ level: 1, count: 4 }, 3]', '')).ok);
}

section('An ability may carry its later levels as text (BOOK-INGEST-AUDIT F117)');
{
  const LF = String.fromCharCode(10);
  const mk = (...lines) => parseClassMarkdown(
    ['---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', 'category: rcc', 'tags: []',
     ...lines, '---', '', '## Lore', '', 'x', ''].join(LF));
  // DISPLAY ONLY. A Mystic Martial Art Power is a table from level 1 to 15;
  // level 1 is the description and the rest are lines the sheet shows as the
  // character reaches them. Nothing adds what a line says.
  const inline = mk('special_abilities:',
    '  - { name: "Art", description: "Level 1: a blade.", progression: [{ level: 5, text: "Five, with a comma." }, { level: 2, text: "Two." }], bonuses: { combat: { strike: 1 } } }',
    '  - { name: "Plain", description: "x" }',
    '  - { choose: 1, from: ["Art", "Plain"] }');
  const block = mk('special_abilities:', '  - name: "Art"', '    description: "Level 1: a blade."',
    '    progression:', '      - { level: 2, text: "Two." }', '      - { level: 5, text: "Five." }',
    '  - { choose: 1, from: ["Art"] }');
  check('an ability may state a level table, written inline or as a block',
    inline.ok && block.ok && inline.warnings.length === 0, [...inline.errors, ...block.errors, ...inline.warnings].join('; '));
  check('both spellings read the same lines',
    block.data.special_abilities[0].progression.length === 2
    && inline.data.special_abilities[0].progression[0].text === 'Five, with a comma.');
  const held = applyAbilities(inline.data, ['Art']).abilities_taken[0];
  check('a held ability carries its table to the sheet', Array.isArray(held?.progression) && held.progression.length === 2);
  check('an ability without one carries none',
    !('progression' in applyAbilities(inline.data, ['Plain']).abilities_taken[0]));
  check('the table adds no number: the bonuses are the ability\'s own and nothing else',
    JSON.stringify(applyAbilities(inline.data, ['Art']).bonuses.combat) === '{"strike":1}');
  check('at level 1 nothing is reached and the next line is the lowest, whatever order it was written in',
    abilityProgressionAt(held, 1).reached.length === 0 && abilityProgressionAt(held, 1).next?.level === 2);
  check('at level 3 the level-2 line is reached and level 5 is next',
    abilityProgressionAt(held, 3).reached.map((l) => l.level).join() === '2' && abilityProgressionAt(held, 3).next?.level === 5);
  check('at level 5 and beyond every line is reached, in order, and nothing is next',
    abilityProgressionAt(held, 5).reached.map((l) => l.level).join() === '2,5' && abilityProgressionAt(held, 9).next === null);
  check('an ability with no table reaches nothing, rather than crashing',
    abilityProgressionAt({ name: 'x' }, 9).reached.length === 0 && abilityProgressionAt(null, 9).next === null);
  const bad = (prog) => mk('special_abilities:', `  - { name: "Art", description: "x", progression: ${prog} }`,
    '  - { choose: 1, from: ["Art"] }');
  check('a line with no level, no text, or a level below 1 is an error',
    !bad('[{ text: "No level." }]').ok && !bad('[{ level: 2 }]').ok && !bad('[{ level: 0, text: "x" }]').ok
    && !bad('[{ level: "two", text: "x" }]').ok);
  check('an empty table, or one that is not a list, is an error',
    !bad('[]').ok && !bad('"lots"').ok);
  check('the same level stated twice is an error, so one entry holds what that level gives',
    !bad('[{ level: 2, text: "a" }, { level: 2, text: "b" }]').ok);

  // The sheet, pinned by source: it lists the reached lines and the next one
  // under the held ability, and the next one stays off paper.
  const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet lists a held ability\'s table under it',
    /\$\{abilityProgressionHtml\(a\)\}/.test(sheetSrc) && /function abilityProgressionHtml\(a\)/.test(sheetSrc));
  check('by the character\'s level, with the next line muted and not printed',
    /const lvl = Number\(C\.data\?\.level\) \|\| 1;[\s\S]{0,520}l\.level <= lvl[\s\S]{0,400}muted small noprint/.test(sheetSrc));

  // A FIXED ability with a table - one the class simply has, offered by no
  // choice group - is in special_abilities and never in abilities_taken, so
  // the list above cannot reach it. The Serpent Hunter's slaying ability was
  // stored and drawn nowhere. The sheet's own two functions, run here.
  const from = sheetSrc.indexOf('function abilityProgressionHtml(a)');
  const to = sheetSrc.indexOf('\nfunction powersHtml(');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let fixedAt = null;
  try {
    const body = sheetSrc.slice(from, to) + '\nreturn fixedAbilitiesHtml;';
    fixedAt = (level) => new Function('C', 'escHtml', body)({ data: { level } }, esc);
  } catch (e) { /* reported by the check below */ }
  const fixedCls = (taken = []) => ({
    special_abilities: [
      { name: 'Slaying', description: 'Kills <serpents>.', progression: [{ level: 8, text: 'Eight.' }, { level: 4, text: 'Four.' }] },
      { name: 'Plain Fixed', description: 'No table.' },
      { name: 'Art', description: 'Offered.', progression: [{ level: 2, text: 'Two.' }] },
      { choose: 1, from: ['Art'] },
    ],
    abilities_taken: taken,
  });
  const html5 = from > 0 && to > from && fixedAt ? fixedAt(5)(fixedCls()) : '';
  check('the sheet draws a fixed ability that carries a table, under its own heading',
    html5.startsWith('<h2 class="sub-h">Special abilities</h2>')
    && html5.includes('<b>Slaying</b>') && html5.includes('Kills &lt;serpents&gt;.'), html5.slice(0, 200));
  check('with the lines reached, and the next one muted and off paper',
    html5.includes('<b>Level 4:</b> Four.') && !html5.includes('<b>Level 8:</b>')
    && /muted small noprint"><b>Next, at level 8:<\/b> Eight\./.test(html5));
  check('a fixed ability with no table is not drawn, and neither is one a choice group offers',
    html5 !== '' && !html5.includes('Plain Fixed') && !html5.includes('<b>Art</b>'));
  check('a class with no such ability gets no heading and no markup at all',
    !!fixedAt && fixedAt(5)({ special_abilities: fixedCls().special_abilities.slice(1), abilities_taken: [] }) === ''
    && fixedAt(5)({}) === '' && fixedAt(5)(null) === '');
  check('one the G.M. also assigned is left to "Chosen powers", whatever its case and spacing',
    !!fixedAt && fixedAt(5)(fixedCls([{ name: ' slaying ', times: 1, gm: true }])) === '');
  check('the block sits between the natural abilities and the chosen powers, adding no whitespace of its own',
    /\$\{naturalAbilities\(cls\)\}\$\{fixedAbilitiesHtml\(cls\)\}\r?\n\s*\$\{abilitiesTaken\(cls\)\}/.test(sheetSrc));
  check('and outside the block a G.M. edit rebuilds',
    /function powersHtml\(cls\)[\s\S]*?\n}\r?\n/.exec(sheetSrc)?.[0].includes('fixedAbilitiesHtml') === false
    && /function abilitiesTaken\(cls\)[\s\S]*?\n}\r?\n/.exec(sheetSrc)?.[0].includes('fixedAbilitiesHtml') === false);

  // "Chosen powers", run out of the sheet's source. A writable sheet draws the
  // heading over the G.M. assign control even when nothing is chosen; that
  // control is noprint, so the bare heading went to paper over nothing. It is
  // hidden on paper only (Nate, 2026-10-13); on screen it stays.
  const pTo = sheetSrc.indexOf('\n// The gm-flagged subset');
  let powersAt = null;
  try {
    const body = sheetSrc.slice(from, pTo) + '\nreturn powersHtml;';
    powersAt = (canWrite) => new Function('C', 'escHtml', 'escJs', body)({ data: { level: 3 }, canWrite }, esc, (s) => String(s));
  } catch (e) { /* reported by the checks below */ }
  const powersRun = (canWrite, taken) => (powersAt && pTo > from ? powersAt(canWrite)(fixedCls(taken)) : null);
  const chosen = [{ name: 'Art', times: 1, gm: true, description: 'Offered.' }];
  const emptyW = powersRun(true, []), heldW = powersRun(true, chosen), heldR = powersRun(false, chosen);
  check('a writable sheet with no chosen power keeps the heading on screen and off paper',
    typeof emptyW === 'string' && emptyW.startsWith('<h2 class="sub-h noprint">Chosen powers</h2><ul class="noprint" ')
    && emptyW.includes('id="gm-power-pick"'), String(emptyW).slice(0, 160));
  check('with a power chosen, the heading and its list print, writable or not',
    typeof heldW === 'string' && heldW.startsWith('<h2 class="sub-h">Chosen powers</h2><ul style=')
    && heldR.startsWith('<h2 class="sub-h">Chosen powers</h2><ul style=') && heldR.includes('<b>Art</b>'),
    String(heldW).slice(0, 120));
  check('a read-only sheet with no chosen power still draws nothing', powersRun(false, []) === '');
}

section('The row generators refuse what they cannot write (BOOK-INGEST-AUDIT F124)');
{
  // Three generators beside scripts/bestiary-sql.mjs, each carrying its own
  // --self-test: the refusals, and the shape of the script it writes. Run as
  // the scripts a person runs, so a broken import or a schema the column
  // reader can no longer parse fails here and not in the middle of a book.
  const scriptsDir = join(appDir, '..', '..', 'scripts');
  for (const name of ['vessel-sql', 'rows-sql', 'class-fix-sql']) {
    const file = join(scriptsDir, `${name}.mjs`);
    const r = spawnSync(process.execPath, [file, '--self-test'], { encoding: 'utf8' });
    check(`${name} passes its self-test`,
      r.status === 0 && r.stdout.includes(`${name} self-test passed`) && !/FAIL/.test(r.stdout),
      (r.stdout + r.stderr).split('\n').filter((l) => /FAIL|Error/.test(l)).slice(0, 3).join(' | '));
    // An existing file is never overwritten: a data script that was applied
    // once is a record. A real one stands in, and is the same bytes afterwards.
    const existing = join(appDir, 'db', 'seed-dev.sql');
    const before = readFileSync(existing, 'utf8');
    const over = spawnSync(process.execPath, [file, scriptsDir, existing], { encoding: 'utf8' });
    check(`${name} never overwrites a data script that exists`,
      over.status === 2 && /never overwrites a data script/.test(over.stderr)
      && readFileSync(existing, 'utf8') === before, over.stderr.slice(0, 160));
    const named = spawnSync(process.execPath, [file, scriptsDir, file], { encoding: 'utf8' });
    check(`${name} refuses an output name that is not a data script's`,
      named.status === 2 && /not a data-script name/.test(named.stderr), named.stderr.slice(0, 160));
    const none = spawnSync(process.execPath, [file], { encoding: 'utf8' });
    check(`${name} with no arguments prints its usage and exits 2`,
      none.status === 2 && /usage: node scripts\//.test(none.stderr));
  }
  // The library reads columns out of db/schema.sql, so a table it cannot find
  // is an error at once rather than an empty column list.
  const lib = await import('../../../scripts/sql-gen-lib.mjs');
  check('the column reader finds every table the generators write',
    ['vehicles', 'vehicle_locations', 'vehicle_weapons', 'spells', 'gear', 'skills', 'psionic_powers', 'enchantments']
      .every((t) => lib.loadColumns([t])[t].length > 3));
  check('and refuses a table that is not in the schema', (() => {
    try { lib.loadColumns(['no_such_table']); return false; } catch (e) { return /no CREATE TABLE found/.test(e.message); }
  })());
  // THE COLUMN READER REFUSES WHAT IT CANNOT READ, rather than writing wrong
  // rows: an expression DEFAULT would land in every row as its own text, and a
  // constraint continued onto a second line would be read as a column. None of
  // the eight tables has either today, and the names it reads are the names
  // the table has - checked against the CREATE itself.
  {
    const { mkdtempSync, mkdirSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const fake = (body) => {
      const root = mkdtempSync(join(tmpdir(), 'sqlgen-'));
      mkdirSync(join(root, 'db'));
      writeFileSync(join(root, 'db', 'schema.sql'), `CREATE TABLE IF NOT EXISTS t (\n${body}\n);\n`);
      try { return { cols: lib.loadColumns(['t'], root).t }; } catch (e) { return { error: e.message }; }
      finally { rmSync(root, { recursive: true, force: true }); }
    };
    const ok = fake("  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  name TEXT NOT NULL,  -- a comment, with a comma\n"
      + "  source TEXT NOT NULL DEFAULT 'seed',\n  kind TEXT CHECK (kind IN ('a', 'b')),\n  n INTEGER NOT NULL DEFAULT 0");
    check('a table of the shapes the catalog uses is read whole, defaults and CHECK lists included',
      ok.cols?.map((c) => c.name).join(',') === 'id,name,source,kind,n'
      && ok.cols[2].default === "'seed'" && String(ok.cols[3].allowed) === 'a,b' && ok.cols[4].default === '0',
      ok.error || JSON.stringify(ok.cols));
    check('an expression DEFAULT is refused, not written into every row as text',
      /DEFAULT is an expression/.test(fake("  name TEXT,\n  created_at TEXT NOT NULL DEFAULT (datetime('now'))").error || ''));
    check('a constraint continued onto a second line is refused, not read as a column',
      /cannot read the column line|cannot parse/.test(
        fake("  name TEXT,\n  kind TEXT CHECK (kind IN ('a',\n    'b'))").error || ''));
    // gear.slug's CHECK (migration 093) is the second shape it reads, and a
    // row it would write with an empty slug is refused rather than handed to
    // a CHECK that fails the whole data script.
    const slugged = fake("  id INTEGER PRIMARY KEY AUTOINCREMENT,\n  slug TEXT NOT NULL UNIQUE CHECK (slug <> ''),\n  name TEXT");
    const emptyRefusals = [];
    if (slugged.cols) lib.columnValue(slugged.cols[1], '', 'row 1', emptyRefusals);
    const fineRefusals = [];
    if (slugged.cols) lib.columnValue(slugged.cols[1], 'a-slug', 'row 1', fineRefusals);
    check("a non-empty CHECK is read, and an empty value for it is refused",
      slugged.cols?.[1]?.nonEmpty === true && /is empty, which its CHECK refuses/.test(emptyRefusals.join())
      && fineRefusals.length === 0, slugged.error || JSON.stringify(emptyRefusals));
    check('and a CHECK of any other shape is still refused',
      /cannot parse/.test(fake("  name TEXT,\n  n INTEGER CHECK (n > 0)").error || ''));
    const schemaSql = readFileSync(join(appDir, '..', '..', 'db', 'schema.sql'), 'utf8').replace(/\r\n/g, '\n');
    const declared = (t) => new RegExp(`CREATE TABLE IF NOT EXISTS ${t} \\(([\\s\\S]*?)\\n\\);`).exec(schemaSql)[1]
      .split('\n').map((l) => l.replace(/--.*$/, '').trim()).filter((l) => /^[a-z_]+\s+(TEXT|INTEGER|REAL)\b/.test(l)).length;
    check('and for each real table it reads exactly as many columns as the CREATE declares',
      ['vehicles', 'vehicle_locations', 'vehicle_weapons', 'spells', 'gear', 'skills', 'psionic_powers', 'enchantments']
        .every((t) => lib.loadColumns([t])[t].length === declared(t)));
  }
  check('a script whose read-backs outrun d1-apply\'s one-command budget is a problem the generators refuse',
    /over d1-apply's 7900 budget/.test(lib.readbackProblem(
      Array.from({ length: 60 }, (_, i) => `SELECT 'part ${i}' AS assertion, count(*) AS got, 40 AS want FROM gear WHERE slug IN (${
        Array.from({ length: 10 }, (_, j) => `'a-long-enough-slug-${i}-${j}'`).join(', ')});`).join('\n')) || '')
    && lib.readbackProblem("SELECT 'one' AS assertion, count(*) AS got, 1 AS want FROM gear WHERE slug IN ('a');") === null);
  check('a literal doubles an apostrophe and writes NULL for nothing',
    lib.sqlLiteral("Death's Head") === "'Death''s Head'" && lib.sqlLiteral(null) === 'NULL' && lib.sqlLiteral(7) === '7');
}

section('A held spell is headed by its tradition, and ward symbols are one (BOOK-INGEST-AUDIT F123)');
{
  // js/traditions.js is a classic script that hangs one global on `window`.
  const tw = {};
  new Function('window', readFileSync(join(appDir, 'js', 'traditions.js'), 'utf8'))(tw);
  const T = tw.SpellTraditions;
  check('the tradition module exposes the held-spell heading and its order',
    typeof T?.heldGroup === 'function' && typeof T?.heldOrder === 'function');
  check('ward symbols have a label of their own', T.label('ward') === 'Ward Symbols');

  // General invocations keep the heading they always had, level 0 included.
  check('a general spell is still headed "Spells", by level',
    T.heldGroup(3, '') === 'Spells — Level 3' && T.heldGroup(0, '') === 'Spells — Level 0'
    && T.heldGroup(null, '') === 'Spells — Unleveled' && T.heldGroup(undefined, null) === 'Spells — Unleveled');
  // A tradition's rows are stored at level 0 when it has no levels (wards,
  // tattoos, circles), which read "Spells - Level 0" before this.
  check('a tradition spell is headed by its tradition, with the level only where it has one',
    T.heldGroup(0, 'ward') === 'Ward Symbols' && T.heldGroup(null, 'ward') === 'Ward Symbols'
    && T.heldGroup(0, 'tattoo') === 'Magic Tattoos'
    && T.heldGroup(3, 'warlock') === 'Warlock Elemental — Level 3'
    && T.heldGroup(2, 'NECROMANCY') === 'Necromancy — Level 2');
  // BOOK-INGEST-AUDIT F137. Both read as the title-cased slug, "Circle" and
  // "Temporal", beside "Bone Magic" and "Ward Symbols". The line above keeps
  // the fallback pinned on a slug that has no label.
  check('circles and temporal magic have labels of their own (BOOK-INGEST-AUDIT F137)',
    T.label('circle') === 'Circles' && T.label('temporal') === 'Temporal Magic'
    && T.heldGroup(0, 'circle') === 'Circles');
  check('general spells sort first, then each tradition by its label',
    T.heldOrder('', 'ward') < 0 && T.heldOrder('ward', '') > 0 && T.heldOrder('', '') === 0
    && T.heldOrder('ward', 'ward') === 0 && T.heldOrder('bone', 'ward') < 0
    && T.heldOrder('ward', 'warlock') < 0);
  // The order and the heading together: every heading's rows are contiguous,
  // which is what lets the sheet print a heading once.
  const held = [
    { name: 'Globe of Daylight', level: 1, t: '' }, { name: 'Alarm: Silent', level: 0, t: 'ward' },
    { name: 'Air: Thunderclap', level: 1, t: 'warlock' }, { name: 'Condition: Agony', level: 0, t: 'ward' },
    { name: 'Carpet of Adhesion', level: 4, t: '' }, { name: 'Air: Cloud of Slumber', level: 1, t: 'warlock' },
  ].sort((a, b) => T.heldOrder(a.t, b.t) || (a.level - b.level) || a.name.localeCompare(b.name));
  const heads = held.map((x) => T.heldGroup(x.level, x.t));
  const runs = heads.filter((h, i) => i === 0 || h !== heads[i - 1]);
  check('sorted that way, no heading appears twice',
    new Set(runs).size === runs.length && runs.length === 4,
    runs.join(' | '));
  check('and they read general first, then Ward Symbols, then Warlock Elemental',
    runs.join('|') === 'Spells — Level 1|Spells — Level 4|Ward Symbols|Warlock Elemental — Level 1');

  // THE SHEET, pinned by source: it loads the module, reads a held spell's
  // tradition off the catalog it already holds, sorts by it and heads by it.
  const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
  const sheetHtml = readFileSync(join(appDir, '..', 'character-sheet', 'index.html'), 'utf8');
  check('the sheet page loads the tradition module before its own script',
    sheetHtml.indexOf('/apps/character-creator/js/traditions.js') > 0
    && sheetHtml.indexOf('/apps/character-creator/js/traditions.js') < sheetHtml.indexOf('src="sheet.js"'));
  check('the sheet reads the tradition off its spell catalog, by name',
    /function spellTradition\(name\)[\s\S]{0,260}C\.spellCatalog[\s\S]{0,200}row\?\.tradition/.test(sheetSrc));
  check('and heads and orders a held spell through the module',
    /SpellTraditions\.heldGroup\(p\.level, tradOf\(p\)\)/.test(sheetSrc)
    && /SpellTraditions\.heldOrder\(tradOf\(A\), tradOf\(B\)\)/.test(sheetSrc));
  check('the old hard-coded spell heading is gone from the sheet',
    !/Spells — Level \$\{p\.level\}/.test(sheetSrc));
}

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
  const P = await import('../js/parser.js');
  const { generateNpc } = await import('../js/npc-generate.js');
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

// ---------- 1c25i. Dice-valued equipment quantities ----------
// The Priest of Light starts with 1D6 vials of holy water. qty used to flow to
// the sheet untouched, so a dice string rendered as "x1d6" and broke the
// sheet's number input; the class shipped with a fixed 3 as a workaround.
// Now a fixed entry's qty may be a dice expression, rolled ONCE at creation
// behind the wizard's equipInit guard. A choice's qty stays a plain number -
// it is re-derived every render, so a die there would re-roll each paint.
section('Dice-valued equipment quantities');
{
  check('a plain number passes through', rollQuantity(4) === 4);
  check('a missing qty is one item, not zero', rollQuantity(undefined) === 1);
  const rolls = new Set();
  for (let i = 0; i < 200; i++) rolls.add(rollQuantity('1d6'));
  check('a dice qty rolls in range', [...rolls].every((n) => n >= 1 && n <= 6));
  check('and actually varies', rolls.size > 1);
  check('an unreadable string is one item', rollQuantity('a few') === 1);
  check('zero and negatives clamp to one', rollQuantity(0) === 1 && rollQuantity(-2) === 1);

  const mkq = (lines) => parseClassMarkdown([
    '---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', 'category: occ',
    'equipment_starting:'].concat(lines)
    .concat(['---', '', '## Lore', '', 'x', '']).join(String.fromCharCode(10)));

  check('a dice qty on a fixed entry parses clean',
    mkq(['  - { item_id: "vial", qty: "1d6" }']).errors.length === 0);
  check('garbage qty on a fixed entry is refused',
    mkq(['  - { item_id: "vial", qty: "lots" }']).errors
      .some((e) => e.includes('qty must be a number')));
  check('a dice qty on a CHOICE is refused - it would re-roll every render',
    mkq(['  - { choose: 1, qty: "1d6", from: ["a", "b"] }']).errors
      .some((e) => e.includes('choice qty must be a plain number')));
  check('a numeric choice qty is fine',
    mkq(['  - { choose: 1, qty: 2, from: ["a", "b"] }']).errors.length === 0);

  // The wizard rolls inside the equipInit-guarded block, so the number is
  // stored (and draft-persisted) rather than re-rolled. Source pin, same
  // idiom as 1c25h.
  const appSrcQ = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('the wizard rolls the quantity once at init',
    appSrcQ.includes('rollQuantity(eq.qty'));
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

// ---------- 1c25j. Level-scheduled save bonuses, and the curses key ----------
// bonuses.at_level had parser validation and derive support already; what the
// Ley Line Walker's "+3 vs curses at levels 3, 9, 11 and 14" lacked was a
// `curses` save key for the number to land on. It borrows the P.E. magic row,
// because a curse is magic - the same reasoning that gave illusionary magic
// its key.
section('Level-scheduled save bonuses, and the curses key');
{
  const cursed = parseClassMarkdown([
    '---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', 'category: occ',
    'bonuses:',
    '  saves: { mind_control: 2 }',
    '  at_level:',
    '    - { level: 3, saves: { curses: 3 } }',
    '    - { level: 9, saves: { curses: 3 } }',
    '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10)));
  check('an at_level curses entry parses clean', cursed.errors.length === 0,
    cursed.errors.join('; '));

  const cb = (lvl) => D.classBonuses(cursed.data, lvl, null);
  check('below the first step there is nothing', (cb(1).saves.curses || 0) === 0);
  check('each reached step accumulates',
    cb(3).saves.curses === 3 && cb(9).saves.curses === 6);
  check('the flat mind_control half rides along at every level',
    cb(1).saves.mind_control === 2 && cb(9).saves.mind_control === 2);

  // The key exists all the way to the rendered save: derive's table carries a
  // curses row (P.E. magic chart), and the class bonus folds onto it.
  const merged = D.saves({ PE: 16, ME: 10 }, {}, null, cb(9));
  check('the sheet-level save has a curses row and folds the bonus in',
    merged.curses === 7);  // +1 from P.E. 16 on the magic chart, +6 from class
  const plain = D.saves({ PE: 10, ME: 10 }, {}, null, { saves: {} });
  check('a class granting nothing still shows the row, at the table value',
    plain.curses === 0);

  const sheetSrcJ = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet lists vs Curses', sheetSrcJ.includes("['curses', 'vs Curses']"));
}

// ---------- 1c25j2. One list of saves, and the two the races needed ----------
// The sheet and play mode each held their own copy of the save label list, and
// they had drifted: the sheet printed thirteen rows and play mode offered eight
// buttons, so the Juicer's +6 vs mind control and the Ley Line Walker's +3 vs
// curses were visible on the sheet and unrollable at the table. There is now one
// list, and each row's roll is decided where the row is drawn.
//
// Faerie magic and disease were added because four Palladium Fantasy player
// races grant bonuses to them; fatigue is the newest, for the Operator's
// "+2 to save vs fatigue and disease" (RUE printed 92).
section('The save list');
{
  const src = readFileSync(appPath('sheet.js'), 'utf8');
  const saves = D.saves({ PE: 10, ME: 10 }, null);

  // Every save derive produces has a label, or it is computed and never shown.
  const listed = [...src.matchAll(/\['([a-z_]+)', 'vs [^']+'\]/g)].map((m) => m[1]);
  const missing = Object.keys(saves)
    .filter((k) => k !== 'psionics_target' && !listed.includes(k));
  check('every save derive produces is listed on the sheet', missing.length === 0,
    'not printed anywhere: ' + missing.join(', '));

  // And the reverse: a label for a key derive does not produce prints nothing.
  const dead = listed.filter((k) => !(k in saves));
  check('and every listed save is one derive produces', dead.length === 0,
    dead.join(', '));

  // One declaration. A second array literal of save labels is the drift.
  check('the save labels are declared exactly once',
    (src.match(/'vs Spell Magic'/g) || []).length === 1,
    'sheet.js declares the save list more than once');

  // The two new keys borrow the P.E. rows, like the magic and poison saves.
  check('faerie magic follows the P.E. magic row', (() => {
    const s = (pe) => D.saves({ PE: pe }, null);
    return s(15).faerie_magic === 0 && s(18).faerie_magic === s(18).spell_magic
      && s(30).faerie_magic === 8;
  })());
  check('disease follows the P.E. magic row', (() => {
    const s = (pe) => D.saves({ PE: pe }, null);
    return s(15).disease === 0 && s(18).disease === s(18).toxins_poisons
      && s(30).disease === 8;
  })());
  check('fatigue follows the P.E. magic row', (() => {
    const s = (pe) => D.saves({ PE: pe }, null);
    return s(15).fatigue === 0 && s(18).fatigue === s(18).toxins_poisons
      && s(30).fatigue === 8;
  })());
  check('wards follow the P.E. magic row', (() => {
    const s = (pe) => D.saves({ PE: pe }, null);
    return s(15).wards === 0 && s(18).wards === s(18).spell_magic
      && s(30).wards === 8;
  })());
  check('a race can grant both', (() => {
    const b = { attributes: {}, combat: {}, saves: { faerie_magic: 1, disease: 2 } };
    const s = D.saves({ PE: 10, ME: 10 }, null, null, b);
    return s.faerie_magic === 1 && s.disease === 2;
  })());
}

// ---------- 1c25k. Variable psionic costs (isp_note) ----------
// The isp column is live - the sheet's use button deducts it - so a power
// whose cost is not one number (Mind Bolt costs more for more damage) could
// only be stored wrong: a flat number spends the wrong amount, a zero reads
// as free and matches the stub heuristic. Migration 020's isp_note carries
// the schedule; isp keeps the minimum, which is what the use button deducts.
section('Variable psionic costs');
{
  const psiFields = CATALOGS.psionics.fields.map((f) => f.name);
  check('the catalog editor offers the note field', psiFields.includes('isp_note'));
  check('placed beside the cost it qualifies',
    psiFields.indexOf('isp_note') === psiFields.indexOf('isp') + 1);

  // The import spec that used to be pinned here went with the in-app
  // importer. The FIELD is what matters to the app and it is still pinned
  // above and rendered below; nothing writes a psionic power through an
  // extraction any more.

  // The two render sites: the wizard's picker marks the minimum with a plus
  // and shows the note; the sheet carries it through the character's stored
  // power row (cost_note) beside the use button. Source pins, same idiom as
  // 1c25h.
  const appSrcK = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('the picker shows the note and marks the minimum',
    appSrcK.includes("p.isp_note && p.isp > 0 ? '+' : ''") && appSrcK.includes('esc(p.isp_note)'));
  check('the wizard stores cost_note on the character',
    readFileSync(join(appDir, 'js', 'wizard-payload.js'), 'utf8').includes('cost_note: p.isp_note'));
  const sheetSrcK = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet shows the note beside the use button',
    sheetSrcK.includes('escHtml(p.cost_note)') && sheetSrcK.includes("p.cost_note && cost > 0 ? '+' : ''"));
}

// ---------- Variable spell costs (ppe_note) ----------
// Migration 021 mirrors 020 for spells: ppe is live (the use button deducts
// it), so Manipulate Objects - priced by a schedule, imported as 0 - could
// only read as free while matching the stub heuristic. Same convention, same
// surfaces: ppe keeps the minimum, ppe_note says the schedule.
//
// This section was the first of the hand-numbered ones converted to section(),
// and the comment here then claimed it had been the last bare console.log
// left. It was not: the four sections above it - dice-valued quantities, the
// curses key, the save list and the psionic costs - stayed bare until
// 2026-09-17, printing into every --section run regardless of the filter,
// with their checks counted against whichever section had announced itself
// last. Measured before the conversion: a run filtered to "Natural abilities
// rendering" reported 26 checks in 1 section, and 21 of those were the three
// bare sections' after it (7, 9 and 5); its own are 5. A bare log sits at
// column 0 where every check() is indented, so `grep -n '^console.log'` on
// this file is how to know whether any remain, and as of that date it finds
// none.
section('Variable spell costs');
{
  const spFields = CATALOGS.spells.fields.map((f) => f.name);
  check('the catalog editor offers the note field', spFields.includes('ppe_note'));
  check('placed beside the cost it qualifies',
    spFields.indexOf('ppe_note') === spFields.indexOf('ppe') + 1);

  // Same as the psionic section above: the import spec pinned here left with
  // the importer, and the field it qualified did not.

  // The spell picker and payload, pinned like the psionic ones above. The
  // sheet needs no pin of its own: powerRows reads cost_note for spells and
  // psionics through the same path.
  const appSrcL = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('the picker shows the note and marks the minimum',
    appSrcL.includes("sp.ppe_note && sp.ppe > 0 ? '+' : ''") && appSrcL.includes('esc(sp.ppe_note)'));
  check('the wizard stores cost_note on the character',
    readFileSync(join(appDir, 'js', 'wizard-payload.js'), 'utf8').includes('cost_note: sp.ppe_note'));
}

// ---------- 1c26. Secondary schedules and group bonuses ----------
section('Draft apostrophe escaping');
{
  // BOOK-INGEST-AUDIT.md F13. Ten Phase World classes shipped with doubled
  // apostrophes in their STORED markdown, because the drafts had been escaped
  // for SQL before `--emit-script` escaped them again. It renders to the reader
  // exactly as stored, so a class detail page showed two where one was written.
  //
  // The generator was never the cause, and this pins that: `literal()` doubles
  // each apostrophe exactly ONCE. All 157 add-*-class.sql files went through it
  // and exactly ten came out over-escaped, which is the arithmetic that
  // acquitted it - a broken generator would have done it to all 157.
  const cc = readFileSync(join(repoRoot, 'scripts', 'class-check.mjs'), 'utf8');
  const doublings = [...cc.matchAll(/replace\(\/'\/g, ?"''"\)/g)];
  check('class-check doubles an apostrophe in exactly two places',
    doublings.length === 2,
    `${doublings.length} - one for column values, one for spliced markdown`);

  // The advisory that catches the next pre-escaped draft. A WARNING, because a
  // doubled apostrophe is legal prose if the author meant it, and F13's posture
  // is explicit that a gate on it would be wrong.
  check('and warns when a draft arrives already escaped',
    cc.includes('doubled apostrophe(s) in the draft'));
  check('and that warning moves no exit code', (() => {
    const at = cc.indexOf('doubled apostrophe(s) in the draft');
    const block = cc.slice(cc.lastIndexOf('const doubled', at), at + 200);
    return block.includes('warnings.push') && !block.includes('errors.push');
  })());

  // The sweep is scoped to the ten ids rather than the whole table, so a class
  // that legitimately wants a doubled apostrophe later is untouched.
  const sweep = readFileSync(join(repoRoot, 'apps', 'character-creator', 'db',
    'fix-doubled-apostrophes.sql'), 'utf8');
  check('the sweep is scoped to named classes, not the whole table',
    sweep.includes('WHERE class_id IN ('));
  check('and it names every class it touches in its header',
    (sweep.match(/^--   [a-z-]+ +\d+$/gm) || []).length === 10);
}

section('Audit citation sweep');
{
  // BOOK-INGEST-AUDIT.md F12. A class's extraction note records both what the
  // BOOK prints - permanent - and what the APP could do that day - perishable -
  // in the same paragraph, and nothing swept the citers when a finding was
  // taken. `scripts/audit-citations.mjs` turns "who mentions F8" into a command.
  //
  // WHAT IS PINNED HERE IS ITS POSTURE, not its output: the output depends on a
  // live database and belongs to the person taking a finding.
  const cites = readFileSync(join(repoRoot, 'scripts', 'audit-citations.mjs'), 'utf8');

  // Executable lines only. The file EXPLAINS in prose why it does not read an
  // outcome note, quoting the words those notes use - so a check that scanned
  // the whole file would fail on the comment that exists to prevent the thing
  // it is checking for. That is not hypothetical: INGESTION-AUDIT F14, the
  // finding that DESCRIBES the outcome-note format, carries the note's own
  // shape inside backticks and every grep reports it taken when it is open.
  const code = cites.split('\n')
    .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
    .join('\n');

  check('the citation sweep reads no outcome note', (() => {
    // The words an outcome note is written in. Any of them in EXECUTABLE code
    // would mean it had started deciding whether a finding was taken.
    return !/\b(Taken|Adjusted|Moot|Closed without)\b/.test(code);
  })(), 'it must answer who cites what, never whether the finding still stands');

  check('and sets no exit code of its own',
    !/process\.exit|process\.exitCode|exitCode\s*=/.test(code),
    'a gate here fires on every class citing a still-open finding');

  // It has to know EVERY shape the corpus uses, and there are three. The
  // Galactic Tracer writes "Filed as F6 in the Empire batch"; most notes write
  // the path, "BOOK-INGEST-AUDIT.md F3"; and the notes F53, F56 and F61-F63
  // wrote cite the bare menu, "BOOK-INGEST-AUDIT F61". On 2026-09-11 the script
  // answered "0 of 267" for F61 and F63 while production held their citers.
  //
  // So these run the script's OWN patterns, lifted out of its source. The check
  // they replace asked only that the file CONTAIN "BOOK-INGEST-AUDIT", and it
  // passed the whole time the bare form was invisible.
  const patterns = eval(cites.match(/const PATTERNS = (\[[\s\S]*?\n\];)/)?.[1]
    ?.replace(/\/\/[^\n]*/g, '').replace(/;$/, '') || 'null');
  const found = (text) => JSON.stringify(Array.isArray(patterns)
    ? patterns.flatMap((rx) => [...text.matchAll(rx)].map((m) => m[1].toUpperCase()))
    : null);
  check('the citation patterns are found',
    Array.isArray(patterns) && patterns.length > 0 && patterns.every((rx) => rx instanceof RegExp));
  check('and they match the bare-menu form the Spirit West notes use',
    found('capped at level 3 (BOOK-INGEST-AUDIT F61). Paradox') === '["F61"]',
    found('capped at level 3 (BOOK-INGEST-AUDIT F61). Paradox'));
  // ONCE: a class's Set dedupes a finding, but the LIMIT passages are collected
  // per match, so two patterns reading the same text would list it twice.
  check('and the path form, ONCE - no second pattern reads the same citation',
    found('The app has no way to say that; see BOOK-INGEST-AUDIT.md F23(a).') === '["F23"]',
    found('The app has no way to say that; see BOOK-INGEST-AUDIT.md F23(a).'));
  check('and the "Filed as" form',
    found('Filed as F6 in the Empire batch') === '["F6"]',
    found('Filed as F6 in the Empire batch'));
  // The script answers for BOOK-INGEST alone, and eleven menus number with F.
  check('and no other menu\'s F-number',
    found('see INGESTION-AUDIT F8 and SKILL-AUDIT F30') === '[]',
    found('see INGESTION-AUDIT F8 and SKILL-AUDIT F30'));

  // The protocol half. Taking a finding already required an outcome note in the
  // same PR; the step that was skipped is correcting the classes that cite it.
  const menu = readFileSync(join(repoRoot, '.claude', 'skills', 'audit-menu', 'SKILL.md'), 'utf8');
  check('the audit-menu skill requires citing classes to be corrected',
    /Correct every class note that cites the finding/.test(menu));
  check('and points at the command that lists them',
    /audit-citations\.mjs/.test(menu));

  // The convention half - where a note should draw the line in the first place.
  const importSkill = readFileSync(join(repoRoot, '.claude', 'skills', 'class-import', 'SKILL.md'), 'utf8');
  check('the class-import skill separates the permanent half from the perishable',
    /extraction_notes/.test(importSkill) && /perishable/i.test(importSkill));

  // The denominator. A retired class stays in imported_classes with deleted_at
  // set and status still 'published' - the generic warlock since 2026-09-04,
  // elemental-shaman since F63 split it on 2026-09-11 - so the unfiltered query
  // printed "of 267 published classes" when 265 could be picked, and would list
  // a retired class beside the live citers. Status alone is not the test;
  // drift-check, retro-check and source-coverage all ask both columns.
  //
  // So this runs the script's OWN live-row test, lifted out of its source,
  // rather than asking that the file mention deleted_at - a comment would.
  const liveSrc = code.match(/const isLive = ([^\n]+);/)?.[1];
  const isLive = liveSrc ? new Function(`return ${liveSrc}`)() : null;
  check('the citation sweep has a live-class test',
    typeof isLive === 'function', 'expected `const isLive = (r) => ...;` on one executable line');
  check('and it refuses a retired class that kept status published',
    typeof isLive === 'function'
      && isLive({ status: 'published', deleted_at: null }) === true
      && isLive({ status: 'published', deleted_at: '2026-09-11 00:00:00' }) === false
      && isLive({ status: 'draft', deleted_at: null }) === false);
  // A column the SELECT never asked for reads undefined, and a test written as
  // `== null` would then call every retired row live.
  check('and a row without the column is not live by default',
    typeof isLive === 'function' && isLive({ status: 'published' }) === false);
  const select = code.match(/d1Query\(\s*'(SELECT [^']*)'/)?.[1] ?? '';
  check('and the query selects both columns that test reads',
    /\bstatus\b/.test(select) && /\bdeleted_at\b/.test(select), select || 'no d1Query SELECT found');
  // The retired rows are FETCHED and set aside, never filtered in SQL: a
  // retired class's note is still a note, and hiding it silently is the
  // failure this script exists to prevent. It lists them after the live ones.
  check('and it keeps retired rows so it can list them, not drop them',
    select !== '' && !/\bWHERE\b/i.test(select), select);
}


// The four Nightbane second-body sections used to be written out here. They
// live in checks/second-body.mjs now and are CALLED here rather than at the
// bottom with the other modules, so the suite still announces its 164 sections
// in the order it always did - which is what makes "2737 checks in 164
// sections" before and after a comparison of the same thing rather than of two
// differently-ordered runs.
secondBodyChecks();

section('Psionic category narrowing');
{
  // BOOK-INGEST-AUDIT.md F16. A skill category has taken `only` / `except`
  // since the beginning; a psionic category could not. The Crazy's book allows
  // two categories "excluding Astral Projection, Ectoplasm, Object Read and
  // Telekinesis", and the only way to say that was `powers_from`, which
  // REPLACES the category gate rather than narrowing it - so it would have
  // meant enumerating the other forty-seven and re-enumerating them whenever a
  // Sensitive power was added.
  const mk = (block) => parseClassMarkdown(
    `---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\npsionics:\n${block}\n---\n\n## Lore\n\nx\n`);

  const narrowed = mk(`  type: "minor"
  powers_starting: 3
  categories_allowed:
    - { name: "Sensitive", except: ["Object Read (Psychometry)"] }
    - "Physical"`);
  check('a psionic category takes an except', narrowed.ok, JSON.stringify(narrowed.errors));

  // The SAME function the skill pickers use, so the two cannot disagree about
  // what a category entry means.
  const cats = narrowed.data.psionics.categories_allowed;
  check('and the excluded power is refused',
    !categoryAllows(cats, { name: 'Object Read (Psychometry)', category: 'Sensitive' }));
  check('while the rest of its category is allowed',
    categoryAllows(cats, { name: 'Sixth Sense', category: 'Sensitive' }));
  check('and an unnarrowed category is untouched',
    categoryAllows(cats, { name: 'Levitation', category: 'Physical' }));
  check('and a category the class never named is still refused',
    !categoryAllows(cats, { name: 'Bio-Regeneration', category: 'Healing' }));

  check('an only list narrows the other way', (() => {
    const only = mk('  type: "minor"\n  categories_allowed:\n    - { name: "Physical", only: ["Levitation"] }');
    const c = only.data.psionics.categories_allowed;
    return categoryAllows(c, { name: 'Levitation', category: 'Physical' })
      && !categoryAllows(c, { name: 'Ectoplasm', category: 'Physical' });
  })());

  // A plain string still means the whole category - every other class in the
  // catalog writes one, and none of them may change meaning.
  check('a plain string still opens the whole category', (() => {
    const plain = mk('  type: "minor"\n  categories_allowed: ["Physical"]');
    return categoryAllows(plain.data.psionics.categories_allowed,
      { name: 'Ectoplasm', category: 'Physical' });
  })());

  // A percentage is a SKILL idea: a psionic power has an I.S.P. cost and no
  // percentage to raise, so a bonus here would be stored and never read.
  check('a bonus on a psionic category is a parse error',
    !mk('  type: "minor"\n  categories_allowed:\n    - { name: "Physical", bonus: 10 }').ok);
  check('and both narrowings at once is still an error',
    !mk('  type: "minor"\n  categories_allowed:\n    - { name: "Physical", only: ["Levitation"], except: ["Ectoplasm"] }').ok);

  // An ability that GRANTS psionics carries the same block and reaches the same
  // gate, so it is validated too.
  check('an ability\'s psionics block is validated as well', (() => {
    const bad = parseClassMarkdown('---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\n'
      + 'special_abilities:\n  - name: "Awakening"\n    description: "d"\n    psionics: { type: master, categories_allowed: [{ name: "Super", bonus: 5 }] }\n'
      + '---\n\n## Lore\n\nx\n');
    return !bad.ok;
  })());

  // The server refuses what the picker will not offer - one function, three
  // call sites, the wizard twice and the grant checker once.
  const picks = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator',
    '_lib', 'power-picks.js'), 'utf8');
  check('the server gates psionic grants through the same function',
    picks.includes('categoryAllows(cats, row)'));
  const appSrc = readFileSync(join(repoRoot, 'apps', 'character-creator', 'app.js'), 'utf8');
  check('and neither wizard picker still tests membership by hand',
    !/allowed\.includes\(\w+\.category\)/.test(appSrc));

  // ---- and no psionic caption renders a category by string coercion (F96) ----
  // The level-up picker's caption used `cats.join(', ')` where every other
  // psionic caption uses categoryLabel, so an object category - live on
  // healing-shaman and totem-warrior - printed "[object Object]". The Totem
  // Warrior states one category and it is an object, so its WHOLE caption was
  // "[object Object]". Found by F92's premise pass, not by any check.
  //
  // A source check rather than a behavioural one because this is a page script:
  // the caption is a template literal inside a map, with no seam to call.
  check('no psionic caption joins raw category entries',
    !/\bcats\.join\(/.test(appSrc), 'use cats.map(categoryLabel).join instead');

  // And the function that makes it right must actually be reached from there.
  check('the level-up psionic caption goes through categoryLabel',
    /cats\.map\(categoryLabel\)\.join\(/.test(appSrc));

  // The defect itself, pinned as the shape rather than the line: a category
  // object must never stringify into a caption. This is what a reader sees.
  check('and an object category has a label that is not [object Object]', (() => {
    const label = categoryLabel({ name: 'Super', only: ['Bio-Manipulation'] });
    return label.includes('Super') && !label.includes('[object');
  })());

  // ---- and the two keys that WIN over categories_allowed (F91) ----
  // BOOK-INGEST-AUDIT.md F91, the same hole F88 closed one key over. A schedule
  // entry's own `categories` and a starting group's both REPLACE
  // categories_allowed at pick time, and neither was ever handed to
  // validateCategories - so the branch that wins was the branch nothing
  // checked, while the IDENTICAL entry on categories_allowed errored.
  const sched = (cats) => parseClassMarkdown('---\nid: t\nname: T\nsystem: rifts\n'
    + 'source_book: B\ncategory: occ\npsionics:\n  type: "minor"\n  powers_per_level: 1\n'
    + `  powers_schedule:\n    - { level: 3, count: 1, categories: ${cats} }\n`
    + '---\n\n## Lore\n\nx\n');
  const group = (cats) => parseClassMarkdown('---\nid: t\nname: T\nsystem: rifts\n'
    + 'source_book: B\ncategory: occ\npsionics:\n  type: "minor"\n  powers_starting: 4\n'
    + `  powers_starting_groups:\n    - { count: 4, categories: ${cats} }\n`
    + '---\n\n## Lore\n\nx\n');

  check('a schedule entry category setting both only and except is refused',
    !sched('[{ name: "Physical", only: ["Levitation"], except: ["Ectoplasm"] }]').ok);
  check('a schedule entry category with no name is refused',
    !sched('[{ only: ["Levitation"] }]').ok);
  check('and a prefix list on one written as a bare string',
    !sched('[{ name: "Physical", only_prefix: "Bio-" }]').ok);
  check('a starting group category entry is refused the same way',
    !group('[{ name: "Physical", only: ["Levitation"], except: ["Ectoplasm"] }]').ok);

  // THE OTHER DIRECTION, which is what stops this becoming a rule nobody can
  // satisfy. Both forms below are live in production - 446 schedule and 41
  // starting-group category entries across 318 classes, --remote 2026-09-15,
  // zero of them offenders - so either failing here would make classes vanish
  // from every picker rather than merely erroring.
  check('while a narrowed schedule entry still parses clean',
    sched('[{ name: "Sensitive", except: ["Object Read (Psychometry)"] }]').ok);
  check('and a bare string category is still accepted on both',
    sched('["Super"]').ok && group('["Physical", "Sensitive"]').ok);

  // The message names the key. Four callers now push into one errors array and
  // a bare "categories entries need a name" would not say which one.
  check('and the message names which key was wrong',
    (sched('[{ only: ["Levitation"] }]').errors || [])
      .some((m) => m.includes('psionics.powers_schedule.categories')));

  // ---- and a bonus is refused on all THREE lists, not one (F92) ----
  // `categories_allowed` has refused a bonus since F16. F91 then added two more
  // lists that reach the same gate and neither refused one, so
  // `{ name: "Super", bonus: 10 }` parsed clean on a schedule entry while the
  // identical entry one key over errored. A bonus is not inert either: F92's
  // premise pass found `categoryLabel` renders it, so the picker printed
  // "Super (+10%)" on a power that has no percentage to raise.
  const bonusErrs = (r) => (r.errors || []).filter((m) => m.includes('sets a bonus'));

  check('a bonus on a schedule entry category is refused',
    bonusErrs(sched('[{ name: "Super", bonus: 10 }]')).length === 1);
  check('and on a starting group category',
    bonusErrs(group('[{ name: "Physical", bonus: 10 }]')).length === 1);
  check('and categories_allowed still refuses one',
    bonusErrs(parseClassMarkdown('---\nid: t\nname: T\nsystem: rifts\nsource_book: B\n'
      + 'category: occ\npsionics:\n  type: "minor"\n  categories_allowed:\n'
      + '    - { name: "Physical", bonus: 10 }\n---\n\n## Lore\n\nx\n')).length === 1);

  // THE ABILITY-GRANTED SURFACES, which F92's own table does not name. The
  // refusal sits inside the psionicBlocks fold, so a class's own psionics and
  // any an ability grants are covered by one call rather than two - and a patch
  // written against `data.psionics` alone would have left these open.
  const ability = (block) => parseClassMarkdown('---\nid: t\nname: T\nsystem: rifts\n'
    + 'source_book: B\ncategory: occ\nspecial_abilities:\n  - name: "Awakening"\n'
    + `    description: "d"\n    psionics: { type: master, ${block} }\n`
    + '---\n\n## Lore\n\nx\n');

  check('an ability-granted schedule entry refuses a bonus too',
    bonusErrs(ability('powers_schedule: [{ level: 3, count: 1, '
      + 'categories: [{ name: "Super", bonus: 10 }] }]')).length === 1);
  check('and an ability-granted starting group',
    bonusErrs(ability('powers_starting_groups: [{ count: 2, '
      + 'categories: [{ name: "Super", bonus: 10 }] }]')).length === 1);

  // THE OTHER DIRECTION. A bonus of zero is still a bonus key and still refused;
  // a category with no bonus at all must stay clean on every list.
  check('while a schedule entry with no bonus stays clean',
    sched('[{ name: "Sensitive", except: ["Object Read (Psychometry)"] }]').ok === true
      && group('["Physical"]').ok === true);

  // One rule, one message. Three lists that disagreed about the same key is what
  // F92 was filed on, so the wording must not fork.
  check('and all three lists give the SAME message',
    new Set([
      bonusErrs(sched('[{ name: "Super", bonus: 10 }]'))[0],
      bonusErrs(group('[{ name: "Super", bonus: 10 }]'))[0],
    ].map((m) => m.replace(/^.*\.Super sets/, 'X sets'))).size === 1);
}

section('Magic composition');
{
  // BOOK-INGEST-AUDIT.md F14. F10 excluded magic saying no race/O.C.C. pair
  // states both. Thirteen races and eighteen occupations do - 234 pairs - and
  // the line was worse than the psionics bug beside it: psionics at least gave
  // the RACE the tie, magic handed the occupation the win with no comparison.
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

section('Related-skill floors');
{
  // BOOK-INGEST-AUDIT.md F6. `occ_related_skills` says how many picks and which
  // categories are legal, and narrows a category with only/except. All three
  // are ceilings. `minimums` is the floor: "select 8 other skills, but at least
  // two must be selected from espionage and two from rogue skills".
  const mk = (rel) => parseClassMarkdown(
    `---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\nskills:\n  occ_related_skills:\n${rel}\n---\n\n## Lore\n\nx\n`);

  const two = mk(`    count: 8
    categories: ["Espionage", "Rogue", "Physical"]
    minimums:
      - { count: 2, category: "Espionage" }
      - { count: 2, category: "Rogue" }`);
  check('a per-category floor parses', two.ok, JSON.stringify(two.errors));
  check('and normalises to a list of categories',
    JSON.stringify(relatedMinimums(two.data))
      === JSON.stringify([{ count: 2, categories: ['Espionage'] },
                          { count: 2, categories: ['Rogue'] }]));

  // The City Rat's floor is a UNION - "at least three must be selected from
  // Physical or Rogue skills" - satisfied by three of either or any mix.
  const union = mk(`    count: 10
    categories: ["Physical", "Rogue"]
    minimums:
      - { count: 3, categories: ["Physical", "Rogue"] }`);
  check('a union floor parses', union.ok, JSON.stringify(union.errors));
  check('and keeps both categories in one floor',
    relatedMinimums(union.data).length === 1
      && relatedMinimums(union.data)[0].categories.length === 2);
  check('a class with no floors reports none', relatedMinimums(mk('    count: 4').data).length === 0);

  // Every one of these is an ERROR rather than a warning: a floor is enforced
  // server-side the moment it parses, so a floor that is wrong refuses every
  // character of its class, and one silently dropped puts the class back where
  // F6 found it.
  check('a floor outside the granted categories is rejected',
    !mk('    count: 8\n    categories: ["Physical"]\n    minimums:\n      - { count: 2, category: "Espionage" }').ok);
  check('a floor bigger than the whole allowance is rejected',
    !mk('    count: 3\n    categories: ["Physical"]\n    minimums:\n      - { count: 4, category: "Physical" }').ok);
  check('floors summing past the allowance are rejected',
    !mk('    count: 3\n    categories: ["Physical", "Rogue"]\n    minimums:\n      - { count: 2, category: "Physical" }\n      - { count: 2, category: "Rogue" }').ok);
  check('a floor with no category is rejected',
    !mk('    count: 8\n    categories: ["Physical"]\n    minimums:\n      - { count: 2 }').ok);
  check('a floor of zero is rejected',
    !mk('    count: 8\n    categories: ["Physical"]\n    minimums:\n      - { count: 0, category: "Physical" }').ok);
  check('a floor setting both spellings is rejected',
    !mk('    count: 8\n    categories: ["Physical"]\n    minimums:\n      - { count: 2, category: "Physical", categories: ["Physical"] }').ok);
  check('minimums that is not a list is rejected',
    !mk('    count: 8\n    categories: ["Physical"]\n    minimums: 2').ok);

  // A FLOOR IS NOT A CEILING. The count and category rules are broken the
  // instant they are broken; a floor merely unmet may still be met by picks not
  // yet spent, so only an UNREACHABLE one is a violation. Without this every
  // half-built character would be refused a save.
  const cls = two.data;
  const st = (cats, allow = 8) => relatedFloorStatus(cls, cats, allow);
  check('no picks yet is not a violation', st([]).unreachable === false);
  check('floors met is not a violation',
    st(['Espionage', 'Espionage', 'Rogue', 'Rogue']).unreachable === false);
  check('spent out with no floor met is a violation',
    st(['Physical', 'Physical', 'Physical', 'Physical',
        'Physical', 'Physical', 'Physical', 'Physical']).unreachable === true);

  // The shortfalls are summed rather than tested one at a time. Six of eight
  // spent holding one espionage and no rogue leaves each floor individually
  // reachable and the two together needing three picks where two remain.
  check('shortfalls are summed against what is left',
    st(['Espionage', 'Physical', 'Physical', 'Physical', 'Physical', 'Physical']).unreachable === true);
  check('and are not tested one at a time',
    st(['Espionage', 'Rogue', 'Physical', 'Physical', 'Physical']).unreachable === false);

  // A union floor counts a pick from EITHER category and does not demand both.
  const uSt = (cats) => relatedFloorStatus(union.data, cats, 10);
  check('a union floor takes either category',
    uSt(['Physical', 'Physical', 'Physical']).floors[0].met === true);
  check('and a mix across the two',
    uSt(['Rogue', 'Physical', 'Rogue']).floors[0].met === true);

  // The allowance grows on a schedule, and the floor rides along with it: the
  // book says "at least two of the EIGHT", but a stored skill row records no
  // level, so the first eight cannot be told from the two granted at level
  // three. Counting over every related pick is the weaker reading, and the
  // weaker reading never refuses a character the book allows.
  check('a bigger allowance leaves more room, never less',
    st(['Physical', 'Physical', 'Physical', 'Physical', 'Physical', 'Physical'], 12).unreachable === false);

  // ── the wizard and the server must not disagree — RETRO-AUDIT R18 ──
  //
  // `relatedFloorStatus` takes an allowance and a list of the categories held,
  // and the wizard and the validator have to pass the SAME pair. They did not:
  // the wizard passed `occ_related_skills.count` and only the level-one picks,
  // while the server passes `relatedAllowance(cls, level)` and every
  // related-typed row, level-granted ones included.
  //
  // NOTHING EXERCISES THE WIZARD ITSELF - `app.js` is read here as source text
  // and never executed - so this pins the arithmetic the wizard is now supposed
  // to do, and the case that made a half-fix worse than the bug.
  const lvlCls = parseClassMarkdown(
    `---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\nskills:\n`
    + `  occ_related_skills:\n    count: 7\n`
    + `    minimums:\n      - { count: 2, category: "Science" }\n`
    + `    categories: ["Science", "Physical"]\n`
    + `    schedule: [{ level: 3, count: 2 }]\n---\n\n## Lore\n\nx\n`).data;

  check('the allowance a level-3 character gets is the count plus the grant',
    relatedAllowance(lvlCls, 1) === 7 && relatedAllowance(lvlCls, 3) === 9);

  // Seven off-floor picks at level 1: no room left, so the floor is out of
  // reach and the save is refused. Both sides agree, and always did.
  const seven = Array.from({ length: 7 }, () => 'Physical');
  check('spent out at level one is unreachable',
    relatedFloorStatus(lvlCls, seven, relatedAllowance(lvlCls, 1)).unreachable === true);

  // THE CASE THE OLD WIZARD GOT RIGHT BY ACCIDENT. At level 3 the same seven
  // picks leave two banked, so the floor is still reachable and the server
  // accepts. Passing `count` (7, the level-one allowance) says unreachable,
  // which is the check above: the old count-only allowance cried wolf.
  check('and reachable at level three, because the schedule banked two',
    relatedFloorStatus(lvlCls, seven, relatedAllowance(lvlCls, 3)).unreachable === false);

  // THE CASE A HALF-FIX WOULD HAVE MISSED, which is the one that matters. Spend
  // the two banked picks off-floor as well and the character really is illegal.
  // The server counts all nine because level-granted picks are stored
  // `type: 'related'`; a wizard that raised the allowance to 9 but still counted
  // only the first seven would compute two picks remaining and say NOTHING
  // (the seven-pick case is 'reachable at level three' above).
  const nine = Array.from({ length: 9 }, () => 'Physical');
  check('nine off-floor picks at level three are unreachable',
    relatedFloorStatus(lvlCls, nine, relatedAllowance(lvlCls, 3)).unreachable === true);
}

section('Secondary schedules & group bonuses');
{
  const mk = (skills) => parseClassMarkdown(
    `---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\nskills:\n${skills}\n---\n\n## Lore\n\nx\n`);

  // ── secondary_skills.schedule ──
  const sched = mk(`  occ_related_skills:
    count: 8
    categories: ["Wilderness"]
    schedule:
      - { level: 3, count: 2 }
  secondary_skills:
    count: 4
    schedule:
      - { level: 4, count: 1 }
      - { level: 7, count: 1 }`);
  check('a secondary schedule parses', sched.ok, JSON.stringify(sched.errors));
  check('a malformed secondary schedule is rejected',
    !mk('  secondary_skills:\n    count: 4\n    schedule:\n      - { level: "four", count: 1 }').ok);

  check('both kinds of grant are returned, tagged', (() => {
    const g = skillGrantsFor(sched.data, 1, 10);
    const rel = g.filter((x) => x.kind === 'related');
    const sec = g.filter((x) => x.kind === 'secondary');
    return rel.length === 1 && rel[0].count === 2 && sec.length === 2;
  })());
  // Related picks carry the class's categories; secondary picks are unbounded,
  // which is why they cannot share one list.
  check('only related grants carry categories', (() => {
    const g = skillGrantsFor(sched.data, 1, 10);
    return g.filter((x) => x.kind === 'related').every((x) => Array.isArray(x.categories))
      && g.filter((x) => x.kind === 'secondary').every((x) => x.categories === null);
  })());
  check('a class with no secondary schedule grants none', (() => {
    const g = skillGrantsFor(mk('  secondary_skills:\n    count: 4').data, 1, 15);
    return g.every((x) => x.kind !== 'secondary');
  })());

  // Merging the two would let an unrestricted secondary grant unrestrict the
  // related picks with it, which is the bug this separation exists to prevent.
  check('a secondary grant does not unrestrict related picks', (() => {
    const g = skillGrantsFor(sched.data, 1, 10);
    const related = g.filter((x) => x.kind !== 'secondary');
    return related.length > 0 && related.every((x) => x.categories !== null);
  })());

  // ── dedupeCategories ──
  check('object categories dedupe by value, not identity', (() => {
    const a = { name: 'Espionage', only: ['Escape Artist'] };
    const b = { name: 'Espionage', only: ['Escape Artist'] };
    return dedupeCategories([a, b, 'Wilderness', 'wilderness']).length === 2;
  })());

  // ── `bonus` on a choice group ──
  check('a group bonus parses', mk('  occ_skills:\n    - { choose: 2, categories: ["Technical"], bonus: 30 }').ok);
  check('base and bonus together are rejected', (() => {
    const r = mk('  occ_skills:\n    - { choose: 2, categories: ["Technical"], base: 80, bonus: 30 }');
    return !r.ok && r.errors.some((e) => /both base and bonus/.test(e));
  })());
  check('a non-numeric bonus is rejected',
    !mk('  occ_skills:\n    - { choose: 2, categories: ["Technical"], bonus: "lots" }').ok);

  // The arithmetic the wizard performs, classSkillNumbers() in js/leveling.js,
  // run against a catalog row with the given base. A flat base gave every pick
  // in a group the same percentage regardless of what the skill itself starts
  // at. Until 2026-10-22 this was a copy of the rule written here, which
  // stayed green when the real one's `+` became `-`.
  const resolve = (catBase, explicit) => classSkillNumbers({ base: catBase }, explicit, {}).base;
  check('a bonus adds to each skill\'s own base', (() => (
    resolve(50, { bonus: 30 }) === 80 && resolve(30, { bonus: 30 }) === 60
  ))());
  check('a flat base still overrides everything', resolve(50, { base: 80 }) === 80);
  // A W.P. has no percentage for a percentage bonus to modify.
  check('a bonus leaves a non-percentile skill at zero', resolve(0, { bonus: 30 }) === 0);
  check('no base and no bonus falls back to the catalog', resolve(45, {}) === 45);
}

// ---------- 1c27. Variant skill overrides & the major-psionic penalty ----------
section('Variant skills & psionic penalty');
{
  const mk = (variantBody) => parseClassMarkdown(
    `---\nid: t\nname: T\nsystem: palladium-fantasy\nsource_book: B\ncategory: rcc\nskills:\n  occ_skills:\n    - { name: "Basic Math", base: 96, per_level: 0 }\n    - { name: "Advanced Math", base: 96, per_level: 0 }\n  occ_related_skills:\n    count: 8\n    categories: ["Wilderness"]\n  secondary_skills:\n    count: 4\nvariants:\n  - id: hatchling\n    name: "T Hatchling"\n${variantBody}\n  - id: adult\n    name: "T Adult"\n---\n\n## Lore\n\nx\n`);

  const ok = mk('    skill_overrides:\n      - { name: "Advanced Math", base: 45, per_level: 5 }');
  check('a skill override parses', ok.ok, JSON.stringify(ok.errors));
  check('the override applies to its own stage only', (() => {
    const get = (c, n) => c.skills.occ_skills.find((s) => s.name === n)?.base;
    return get(applyVariant(ok.data, 'hatchling'), 'Advanced Math') === 45
      && get(applyVariant(ok.data, 'adult'), 'Advanced Math') === 96;
  })());
  check('skills the override does not name are untouched', (() => {
    const c = applyVariant(ok.data, 'hatchling');
    return c.skills.occ_skills.find((s) => s.name === 'Basic Math').base === 96;
  })());
  check('per_level can be overridden too', (() => {
    const c = applyVariant(ok.data, 'hatchling');
    return c.skills.occ_skills.find((s) => s.name === 'Advanced Math').per_level === 5;
  })());
  // The base class must not be mutated: applyVariant is called repeatedly on
  // the same parsed object, and a stage bleeding into the next would be silent.
  check('applying a variant does not mutate the class', (() => {
    applyVariant(ok.data, 'hatchling');
    return ok.data.skills.occ_skills.find((s) => s.name === 'Advanced Math').base === 96;
  })());
  check('skill_overrides does not leak onto the resolved class',
    !('skill_overrides' in applyVariant(ok.data, 'hatchling')));

  // An override restates a number; it is not a way to add a skill.
  check('naming a skill the class does not grant is an error', (() => {
    const r = mk('    skill_overrides:\n      - { name: "Prowl", base: 30 }');
    return !r.ok && r.errors.some((e) => /does not grant/.test(e));
  })());
  check('an override that changes nothing is an error',
    !mk('    skill_overrides:\n      - { name: "Basic Math" }').ok);
  check('a non-numeric override is an error',
    !mk('    skill_overrides:\n      - { name: "Basic Math", base: "lots" }').ok);
  check('skill_overrides must be a list',
    !mk('    skill_overrides: "Basic Math"').ok);

  // ── the major psionic's price (p.21) ──
  const cls = mk('').data;
  const rolled = (tier) => withRolledPsionics(cls, { psychic_tier: tier, psychic_shape: 'broad' });

  check('a rolled major halves the related-skill count',
    rolled('major').skills.occ_related_skills.count === 4);
  check('a rolled minor pays nothing',
    rolled('minor').skills.occ_related_skills.count === 8);
  check('halving rounds down', (() => {
    const odd = mk('').data;
    odd.skills.occ_related_skills = { ...odd.skills.occ_related_skills, count: 7 };
    return withRolledPsionics(odd, { psychic_tier: 'major' }).skills.occ_related_skills.count === 3;
  })());
  // "Secondary skills are not affected."
  check('secondary skills are untouched',
    rolled('major').skills.secondary_skills.count === 4);
  check('the class is not mutated by the penalty',
    cls.skills.occ_related_skills.count === 8);
  // A psychic O.C.C. never rolls, so it never pays this price.
  check('a class-granted major psionic pays nothing', (() => {
    const mage = { skills: { occ_related_skills: { count: 8 } }, psionics: { type: 'major' } };
    return withRolledPsionics(mage, { psychic_tier: 'major' }).skills.occ_related_skills.count === 8;
  })());

  // ── races with no psychic potential (p.21: troll, orc) ──
  check('a class may declare no psionics at all', (() => (
    rollsForPsionics({ psionics_allowed: false }) === false
  ))());
  check('an ordinary class still rolls', rollsForPsionics({}) === true);
  check('a class with its own psionics does not roll',
    rollsForPsionics({ psionics: { type: 'major' } }) === false);

  // ── a race that rolls on its OWN psionics table (BOOK-INGEST-AUDIT F118) ──
  // The table is a pick group whose options carry the psionics; the class
  // states psionics_allowed: false so the standard roll is never offered,
  // whatever is picked, and the options' blocks still apply.
  const ownTable = (flag) => ({
    id: 'own-table', name: 'Own Table', category: 'rcc',
    ...(flag ? { psionics_allowed: false } : {}),
    special_abilities: [
      { name: 'Psionics (01-77): None', description: 'No psionics.' },
      { name: 'Psionics (78-00): Minor', description: 'Two powers.',
        psionics: { type: 'minor', isp_base: '2d6', powers_starting: 2 } },
      { choose: 1, from: ['Psionics (01-77): None', 'Psionics (78-00): Minor'] },
    ],
  });
  check('without the flag, landing on None still sends the race to the standard roll',
    rollsForPsionics(applyAbilities(ownTable(false), ['Psionics (01-77): None'])) === true);
  check('with it the race never rolls: unpicked, on None, or on a psionic result',
    rollsForPsionics(ownTable(true)) === false
    && rollsForPsionics(applyAbilities(ownTable(true), ['Psionics (01-77): None'])) === false
    && rollsForPsionics(applyAbilities(ownTable(true), ['Psionics (78-00): Minor'])) === false);
  check('and the picked option still grants its psionics through the flag',
    applyAbilities(ownTable(true), ['Psionics (78-00): Minor']).psionics?.type === 'minor');
  check('a rolled tier is refused on a class that may not roll, so the server cannot be handed one',
    withRolledPsionics(applyAbilities(ownTable(true), ['Psionics (01-77): None']),
      { psychic_tier: 'major' }).psionics === undefined
    && withRolledPsionics({ psionics_allowed: false }, { psychic_tier: 'minor' }).psionics === undefined);
  check('while an ordinary class is still handed its rolled tier',
    withRolledPsionics({ skills: {} }, { psychic_tier: 'minor' }).psionics?.from_roll === true);
  // The flag was dropped from a class in the OCCUPATION slot: the race's rides
  // combineClasses' spread and the occupation's did not.
  const plainRace = { id: 'plain', name: 'Plain', category: 'rcc' };
  const flaggedOcc = { ...ownTable(true), id: 'own-occ', category: 'occ' };
  check('the flag survives a pairing from the occupation as well as from the race',
    rollsForPsionics(combineClasses(plainRace, flaggedOcc)) === false
    && rollsForPsionics(combineClasses(ownTable(true), { id: 'o', name: 'O', category: 'occ' })) === false);
  check('and a pairing where neither half states it still rolls',
    rollsForPsionics(combineClasses(plainRace, { id: 'o', name: 'O', category: 'occ' })) === true);
  check('the briefing can tell an own-table race from one with no psychic potential',
    abilityOffersPsionics(ownTable(true)) === true
    && abilityOffersPsionics({ psionics_allowed: false }) === false
    && abilityOffersPsionics({ special_abilities: [{ name: 'Loose', psionics: { type: 'minor' } }] }) === false);
  check('class-check is told about a table left rolling, by its None option',
    String(psionicsTableLeftRolling(ownTable(false))) === 'Psionics (01-77): None');
  check('and is told nothing once the flag is there, or when the class has psionics of its own',
    psionicsTableLeftRolling(ownTable(true)).length === 0
    && psionicsTableLeftRolling({ ...ownTable(false), psionics: { type: 'minor' } }).length === 0);
  check('nor about a group with no None option, or a None beside no psionic option',
    psionicsTableLeftRolling({ special_abilities: [
      { name: 'A', psionics: { type: 'minor' } }, { name: 'B' }, { choose: 1, from: ['A', 'B'] }] }).length === 0
    && psionicsTableLeftRolling({ special_abilities: [
      { name: 'Kind: none' }, { name: 'B' }, { choose: 1, from: ['Kind: none', 'B'] }] }).length === 0);
}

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

// Dead Reign's own tables (p.159-163), pinned in checks/dead-reign-tables.mjs.
deadReignTableChecks();

// Beyond the Supernatural's money (p.15-16) and background (p.24-26) tables.
btsTableChecks();

// Its insanity and addiction tables (p.21-24), rolled on the sheet.
insanityTableChecks();

// Beyond the Supernatural's rolled Educational Level (p.27).
occupationRollChecks();
sdcBackgroundChecks();
await baseAttacksChecks();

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

// ---------- 1c30. The README's counted claims ----------
// Counts written into prose rot silently: nothing breaks, the sentence just
// stops being true. Both of these had already drifted — the JSON-column count
// missed `attribute_bonuses` from migration 016, and a set of page-script line
// counts was out by 20%. Pin the ones that are cheap to pin.
await campaignServerChecks();
await stashRaceChecks();
await grantRaceChecks();

// ---------- The live level-up grants powers ----------
// buildProposal reported spell and psionic grants and only the wizard acted on
// them. The sheet applies them now, which means banking, a cap that belongs to
// the granting level, and server-side enforcement of both.
section('Several grants at one level');
{
  // The Shifter gains THREE spells a level from two different places, so the
  // level alone stops identifying a grant. Modelled as two entries: two from
  // its named list, one of any kind capped at its own level.
  const shifter = { magic: {
    spells_per_level_from: ['Banishment', 'Charm', 'Teleport: Lesser'],
    spells_per_level_levels: 'up_to_character_level',
    spells_schedule: [
      { level: 2, count: 2, from_list: true, note: 'One must be Protection or Summoning' },
      { level: 2, count: 1, note: 'Not dimension-related or control-based' },
      { level: 3, count: 2, from_list: true },
      { level: 3, count: 1 },
    ] } };

  const g = spellGrantsFor(shifter, 1, 3);
  check('entries sharing a level become separate grants', g.grants.length === 4);
  check('and are told apart by slot',
    JSON.stringify(g.grants.map((x) => [x.level, x.slot])) === '[[2,0],[2,1],[3,0],[3,1]]',
    JSON.stringify(g.grants.map((x) => [x.level, x.slot])));
  check('three spells a level', g.total === 6);

  // `from_list` points at the class list, declared once. Repeating a
  // thirty-four name list on every entry would make one correction fourteen
  // edits.
  check('a from_list slot draws on the class list',
    JSON.stringify(spellNamesForGrant(shifter, 2, 0)) === '["Banishment","Charm","Teleport: Lesser"]');
  check('a slot without it draws on no list', spellNamesForGrant(shifter, 2, 1) === null);

  // A class can have SEVERAL lists. The Ley Line Rifter learns one spell from
  // List A and one from List B at every level, so `from_list` names which.
  const rifter = { magic: { spell_lists: {
      A: ['Dimensional Portal', 'Ley Line Transmission'],
      B: ['Calling', 'Time Slip', 'Locate'] },
    spells_schedule: [
      { level: 2, count: 1, from_list: 'A' },
      { level: 2, count: 1, from_list: 'B' },
    ] } };
  check('a named list is resolved by name',
    JSON.stringify(spellNamesForGrant(rifter, 2, 0)) === '["Dimensional Portal","Ley Line Transmission"]');
  check('and its sibling draws on the other one',
    JSON.stringify(spellNamesForGrant(rifter, 2, 1)) === '["Calling","Time Slip","Locate"]');
  check('a name matching no list restricts nothing rather than everything',
    spellNamesForGrant({ magic: { spell_lists: { A: ['x'] },
      spells_schedule: [{ level: 2, count: 1, from_list: 'Z' }] } }, 2, 0) === null);
  // Both forms coexist: `true` for a class with one list, a name for several.
  check('the single-list form still works',
    JSON.stringify(spellNamesForGrant(shifter, 3, 0)) === '["Banishment","Charm","Teleport: Lesser"]');
  check('a list-bounded slot is not also level-capped',
    spellLevelsForGrant(rifter, 2, 0) === null);

  // A slot bounded by a NAMED LIST is not also bounded by a spell level - the
  // list is the restriction. Only the free slot is capped.
  check('a list slot has no level cap', spellLevelsForGrant(shifter, 2, 0) === null);
  check('the free slot is capped at the character level',
    JSON.stringify(spellLevelsForGrant(shifter, 2, 1)) === '[1,2]');
  check('and the cap widens with the level',
    JSON.stringify(spellLevelsForGrant(shifter, 3, 1)) === '[1,2,3]');

  // A restriction nothing can check is STATED rather than dropped or guessed
  // at. Spells carry no tag, so "Protection or Summoning" has nothing to
  // filter on.
  check('a note rides with the slot that needs it',
    grantNote(shifter, 'spell', 2, 0) === 'One must be Protection or Summoning');
  check('and the other slot has its own',
    grantNote(shifter, 'spell', 2, 1) === 'Not dimension-related or control-based');
  check('a slot with nothing to say says nothing', grantNote(shifter, 'spell', 3, 0) === null);

  // The named list is enforced server-side; the note is not, and cannot be.
  const lib = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
    '_lib', 'power-picks.js'), 'utf8');
  check('the server refuses a spell off the list',
    /is not on the list the level \$\{level\} grant draws from/.test(lib));
  check('and keys every grant by slot as well as level',
    /\$\{kind\}:\$\{level\}:\$\{slot \?\? 0\}/.test(lib));
}

section('Power grants');
{
  const llw = { magic: { spells_starting: 12, spell_levels_allowed: [1, 2, 3, 4],
                         spells_per_level: 2, spells_per_level_levels: 'up_to_character_level' } };

  // THE POINT of carrying the cap on the grant. Crossing two levels at once
  // caps each pair by ITS level, not by where the character ended up.
  const twoLevels = powerGrantsFor(llw, 3, 5);
  check('a multi-level jump yields one grant per level', twoLevels.length === 2);
  check('and each carries the cap of the level that earned it',
    JSON.stringify(twoLevels.map((g) => g.spell_levels)) === '[[1,2,3,4],[1,2,3,4,5]]',
    JSON.stringify(twoLevels.map((g) => g.spell_levels)));
  check('every grant says which kind it is', twoLevels.every((g) => g.kind === 'spell'));

  // A class that records no per-level rule grants nothing rather than an
  // unrestricted everything.
  check('an unknown per-level rule grants nothing',
    powerGrantsFor({ magic: { spells_starting: 6 } }, 1, 5).length === 0);
  check('and no magic at all likewise', powerGrantsFor({}, 1, 5).length === 0);

  const psi = powerGrantsFor({ psionics: { type: 'major', powers_per_level: 1 } }, 1, 3);
  check('psionic grants carry no spell cap',
    psi.length === 2 && psi.every((g) => g.kind === 'psionic' && g.spell_levels === null));

  // A level-up psionic grant drawn from a NAMED LIST (BOOK-INGEST-AUDIT F65).
  // perLevelGrants carried the list; powerGrantsFor wrote `from: null` over
  // it, so the claim check, the validator and both sheet pickers saw only the
  // category gate - which refuses every listed Super power the Healing Shaman
  // and Fetish Shaman are granted by name. The list now rides, and replaces
  // the grant's categories, as a starting group's does in startingGroups.
  const listed = powerGrantsFor({ psionics: { type: 'major', categories_allowed: ['Sensitive'],
    powers_schedule: [{ level: 3, count: 1, from: ['Crush'] }, { level: 4, count: 1, categories: ['Healing'] }] } }, 1, 4);
  check('a psionic grant from a named list carries the list',
    JSON.stringify(listed[0]?.from) === '["Crush"]', JSON.stringify(listed));
  check('and drops the category gate the list replaces', listed.length === 2 && listed[0].categories === null);
  check('while a grant with no list keeps its own categories and no list',
    listed[1]?.from == null && JSON.stringify(listed[1]?.categories) === '["Healing"]', JSON.stringify(listed[1]));

  // The two readers that cannot import the grant builder read `from` off the
  // grant: the wizard's Advancement pool and the sheet's two pickers.
  const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
  check('the wizard hands a psionic grant\'s list to its pool', /advPsiPool\(cats, g\.from\)/.test(appSrc));
  check('and the pool offers only the list when there is one',
    /function advPsiPool\(cats = null, from = null\)/.test(appSrc));
  // Counted INSIDE each picker. This counted the whole file, and a third reader
  // of `g.from` - talentPoolFor, shared by both pickers for a Talent grant - made
  // the count three while both pickers were still right.
  const between = (a, b) => sheetSrc.slice(sheetSrc.indexOf(a), sheetSrc.indexOf(b, sheetSrc.indexOf(a)));
  const readsList = (body) => /const named = Array\.isArray\(g\.from\) && g\.from\.length/.test(body);
  check('both sheet pickers read a list for psionic grants as well as spells',
    readsList(between('function powerKindBlock(', 'function psiCategoryCap('))
    && readsList(between('function pendingPowersPanel(', 'async function claimPowers(')));

  // Banking consumes per grant, not from one pool. Spending both level-4 spells
  // must not leave the level-5 grant looking half spent.
  const grants = [
    { level: 4, slot: 0, count: 2, kind: 'spell', spell_levels: [1, 2, 3, 4] },
    { level: 5, slot: 0, count: 2, kind: 'spell', spell_levels: [1, 2, 3, 4, 5] },
  ];
  // Keyed by kind, level AND slot — several grants can share a level.
  const left = remainingPowerGrants(grants, new Map([['spell:4:0', 2]]));
  check('a fully spent grant is gone and the other is untouched',
    left.length === 1 && left[0].level === 5 && left[0].count === 2, JSON.stringify(left));
  const partly = remainingPowerGrants(grants, new Map([['spell:4:0', 1], ['spell:5:0', 2]]));
  check('a partly spent grant keeps its remainder',
    partly.length === 1 && partly[0].level === 4 && partly[0].count === 1, JSON.stringify(partly));
  check('and the remainder keeps its cap',
    JSON.stringify(partly[0].spell_levels) === '[1,2,3,4]');
  check('spending nothing banks everything',
    remainingPowerGrants(grants, new Map()).length === 2);
}

section('Power picks are enforced server-side');
{
  const apiDir = join(appDir, '..', '..', 'functions', 'api', 'character-creator');
  const lib = readFileSync(join(apiDir, '_lib', 'power-picks.js'), 'utf8');

  // The picker filters, but a request does not have to come from the picker.
  // Every one of these is a rejection a client could otherwise walk past.
  for (const [what, pattern] of [
    ['a grant that does not exist', /has no \$\{what\} grant from level/],
    ['a grant with no room', /is already full/],
    ['a power already known', /already known/],
    ['a name not in the catalog', /is not in the \$\{isTalent \? 'talent' : kind\} catalog/],
    ['a spell above the grant cap', /is a level \$\{row\.level\} spell/],
    ['a power outside the grant categories', /power; the level \$\{level\} grant allows/],
  ]) {
    check(`the server refuses ${what}`, pattern.test(lib), what);
  }

  // The cap comes from the GRANT, not from recomputing against the class: a
  // re-import between banking and spending must not change what a character was
  // granted at level 4.
  const claim = readFileSync(join(apiDir, 'characters', '[id]', 'power-picks.js'), 'utf8');
  check('the claim path spends against the banked grants',
    /spell_levels: g\.spell_levels/.test(claim));
  check('including the banked categories',
    /categories: g\.categories/.test(claim));
  check('and does not recompute them from the class',
    !/spellLevelsForGrant/.test(claim));
  check('the power write and the grant consume are one batch',
    /DB\.batch\(statements\)/.test(claim));

  // loadCharacter does not join campaigns. Reading character.campaign_system
  // yields undefined, the system filter becomes a no-op, and a Rifts caster can
  // learn a Palladium-only spell.
  const confirm = readFileSync(join(apiDir, 'characters', '[id]', 'level-confirm.js'), 'utf8');
  check('the level-up fetches the campaign system rather than assuming the character carries it',
    /SELECT system FROM campaigns WHERE id = \?/.test(confirm));
  check('and no path reads a campaign_system that loadCharacter never selected',
    !/character\.campaign_system/.test(confirm));

  // An empty list is what a swallowed error looks like.
  check('listPendingPowers does not swallow query failures',
    !/\.all\(\)\.catch\(/.test(lib));

  const sheet = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet sends the power picks with the level-up', /power_picks,/.test(sheet));
  check('and offers the banked ones afterwards', /claimPowers/.test(sheet));
}

documentedCountsChecks();

classCheckToolChecks();
classTagChecks();

bookRegistryChecks();

// ---------- 1e-ter. The backend class extractor ----------
//
// scripts/extract-class.mjs replaces the in-app importer's extraction half.
// These pin the things about it that are load-bearing and would break
// silently: the art-page threshold, the cached-text prompt, the metering, and
// the fact that it drafts rather than publishes.
section('Backend class extractor');
{
  const src = readFileSync(join(repoRoot, 'scripts', 'extract-class.mjs'), 'utf8');

  // THE THRESHOLD IS THE WHOLE POINT OF THE GUARD. Wormwood p056 is 14 bytes
  // trimmed and p058 is 8; the smallest page in that book that is REAL text is
  // p074 at 744, the Hospitaller's code of chivalry set in one sparse column. A
  // threshold at or above 744 refuses a real page; one at or below 14 waves the
  // art through, which is how the Apok loses a third of itself.
  const m = src.match(/const ART_PAGE_BYTES = (\d+);/);
  check('the extractor states an art-page threshold', !!m);
  const artBytes = m ? Number(m[1]) : null;
  check('and it sits between the largest art page and the smallest real one',
    artBytes !== null && artBytes > 14 && artBytes < 744, String(artBytes));

  // The guard has to REFUSE by default. A version that warned and carried on
  // would read the same in a diff and catch nothing. So this reads the guarded
  // block itself, and wants the exit as its LAST statement at the block's own
  // indent: the `if (!pages.length)` exit above it covers only an all-art range.
  const refusal = src.match(/^if \(artPages\.length && !allowShort\) \{\r?\n([\s\S]*?)^\}/m)?.[1] ?? '';
  check('a short page stops the run rather than warning',
    refusal.includes('REFUSING')
      && /^  process\.exit\(1\);\s*$(?![\s\S])/m.test(refusal)
      && !/process\.exit\((?!1\))/.test(refusal));
  // The flag is read, and the page loop obeys it. The messages that name
  // --allow-short are not the hatch.
  check('and there is an explicit escape hatch for the rare real case',
    /^const allowShort = has\('allow-short'\);/m.test(src)
      && /^\s*if \(!allowShort\) continue;/m.test(src));

  // execFileSync with shell:true does not quote the arguments it joins - the
  // SQL loses its spaces and wrangler reports twenty unknown arguments. This
  // script hit that on its first run; d1Query is the one that gets it right.
  // Checked on the IMPORT rather than the word, because the header explains
  // the trap by name and a substring test would match the explanation.
  check('the extractor queries D1 through the repo helper, not its own spawn',
    src.includes('d1Query') && !/from 'node:child_process'/.test(src));

  // A truncated reply that parses is worse than an error, because it gets
  // reviewed as though it were a whole class. `die(` has to be the statement
  // the condition guards, and `die` has to exit.
  check('a max_tokens stop is treated as a failure, not a result',
    /^if \(payload\.stop_reason === 'max_tokens'\) \{\s*die\(`[^`]*only partly read/m.test(src)
      && /^const die = .*process\.exit\(1\);/m.test(src));

  // F7 shipped metering so the cost of a book is a query rather than an
  // estimate. Moving extraction off the metered route would quietly undo it.
  check('the extractor meters its call to claude_usage',
    src.includes('claude_usage') && src.includes('cc-extract-class'));

  // It drafts. It must not be able to publish.
  check('the extractor writes no catalog row and no class row',
    !/INSERT\s+(OR\s+\w+\s+)?INTO\s+(imported_classes|gear|skills|spells|psionic_powers)/i.test(src));

  // The cached-text prompt must not tell the model to un-splice columns that
  // read-columns.py already resolved, and must not claim a PDF is attached.
  // There is ONE prompt now. The PDF one went with the routes that sent PDFs,
  // and the "no export is named nowhere else" check is what noticed.
  const cachePrompt = buildUserPrompt([{ name: 'X', text: 'md' }], null);
  check('the prompt does not claim an attached PDF',
    !cachePrompt.includes('attached PDF'));
  check('the cached-text system prompt says the columns are already resolved',
    SYSTEM_PROMPT_CACHE.includes('already extracted')
    && SYSTEM_PROMPT_CACHE.includes('DO NOT try to re-order'));
  check('and warns that a stat block continues across a page break',
    SYSTEM_PROMPT_CACHE.includes('CONTINUES at the top of the next'));
}

// ---------- 1f. Skill bonuses ----------
// A skill is not only a percentage: Boxing is +1 attack per melee and +2 P.S.
// The column stores them in a class's `bonuses:` shape and shares its
// validator, so a skill cannot express a bonus a class could not.
section('Skill bonuses');

const boxing = { name: 'Boxing', bonuses: { attributes: { PS: 2 }, combat: { attacks: 1, parry: 2, dodge: 2, roll: 1 } } };
const bodyBuilding = { name: 'Body Building', bonuses: { attributes: { PS: 2 } } };

check('a skill with no bonuses contributes nothing',
  bonusesFromSkills([{ name: 'Prowl' }, { name: 'Climbing', bonuses: null }]) === undefined);

check('bonuses arrive as stored JSON or as an object', (() => {
  const a = bonusesFromSkills([boxing]);
  const b = bonusesFromSkills([{ name: 'Boxing', bonuses: JSON.stringify(boxing.bonuses) }]);
  return a.attributes.PS === 2 && b.attributes.PS === 2 && b.combat.attacks === 1;
})());

// Two skills granting the same attribute add up. They used to be unable to
// grant anything at all, so "one silently wins" would be a new bug, not a
// preserved one.
check('two skills granting the same attribute add up',
  bonusesFromSkills([boxing, bodyBuilding]).attributes.PS === 4);

check('unparseable stored JSON is skipped, not thrown',
  bonusesFromSkills([{ name: 'Boxing', bonuses: '{not json' }, bodyBuilding]).attributes.PS === 2);

// `combat` is an open set by design, so `roll` needs no schema change.
check('an open-set combat key survives the round trip',
  bonusesFromSkills([boxing]).combat.roll === 1);

// --- validation: a skill goes through the class validator, in flat-only mode
const vErr = (b, opts) => { const e = []; validateBonuses(b, e, [], opts); return e; };

check('a flat skill bonus validates',
  vErr({ attributes: { PS: 2 }, combat: { attacks: 1 } }, { flatOnly: true }).length === 0);

// A class may roll dice for a bonus because it rolls once at creation and
// stores the result. A skill has no such moment, so accepting dice would store
// Boxing's +3D6 S.D.C. and never apply it.
check('a dice bonus is refused for a skill but allowed for a class',
  vErr({ attributes: { PS: '2d6' } }, { flatOnly: true }).length === 1
  && vErr({ attributes: { PS: '2d6' } }, {}).length === 0);

check('pools are refused for a skill',
  vErr({ pools: { sdc: 10 } }, { flatOnly: true }).length === 1);

check('at_level is refused for a skill', vErr({ at_level: [{ level: 2 }] }, { flatOnly: true }).length === 1);

check('a skill still cannot invent an attribute',
  vErr({ attributes: { LUCK: 2 } }, { flatOnly: true }).some((e) => e.includes('is not an attribute')));

// --- the catalog field coerces through that same validator
const coerceBonus = (raw) => coerceField(
  CATALOGS.skills.fields.find((f) => f.name === 'bonuses'), raw);

check('the catalog field stores valid bonuses as JSON',
  coerceBonus({ attributes: { PS: 2 } }).value === '{"attributes":{"PS":2}}');
check('the catalog field rejects a dice bonus',
  !!coerceBonus({ attributes: { PS: '2d6' } }).error);
check('blank bonuses store NULL, not an empty object',
  coerceBonus('').value === null && coerceBonus(null).value === null);
check('malformed JSON is an error, not a silent null',
  !!coerceBonus('{nope').error);

// --- composeClass folds them in, and only when told about them
const plainOcc = parseClassMarkdown(classTemplate('occ',
  { id: 'boxer', name: 'Boxer', system: 'rifts', sourceBook: 'B' })).data;

check('null skillRows leaves the composed class untouched', (() => {
  const c = composeClass({ rcc: plainOcc });
  return c.bonuses === undefined || c.bonuses?.attributes?.PS === undefined;
})());

check('skill bonuses reach the composed class', (() => {
  const c = composeClass({ rcc: plainOcc, skillRows: [boxing] });
  return c.bonuses.attributes.PS === 2 && c.bonuses.combat.attacks === 1;
})());

// The reason to merge with sumBonusGroups rather than assign: a class and a
// skill both granting +2 P.S. is +4.
check('a class bonus and a skill bonus add rather than replace', (() => {
  const withPs = { ...plainOcc, bonuses: { attributes: { PS: 2 } } };
  return composeClass({ rcc: withPs, skillRows: [boxing] }).bonuses.attributes.PS === 4;
})());

// derive.js needs no new cases: the folded block is an ordinary class bonuses
// block, so classBonuses() reads it exactly as it reads a class's own.
check('derive reads a skill bonus as an ordinary class bonus', (() => {
  const c = composeClass({ rcc: plainOcc, skillRows: [boxing] });
  const b = D.classBonuses(c, 1, null);
  return b.attributes.PS === 2 && b.combat.attacks === 1 && b.combat.roll === 1;
})());

// ---------- 1g. Cross-category restrictions ----------
// The catalog files a skill under exactly one category; the books file it under
// whichever category a class spends its pick from. "Espionage: Wilderness
// Survival only" is an ordinary book line about a Wilderness skill, and
// filtering by the catalog's category first made that name match nothing.
section('Cross-category restrictions');

const ccCats = [
  { name: 'Espionage', only: ['Detect Ambush', 'Wilderness Survival'] },
  { name: 'Physical', except: ['Acrobatics'] },
  { name: 'Communications', except: ['Read Sensory Equipment'] },
  // Wilderness is granted but RESTRICTED, and its own list does not carry
  // Wilderness Survival. So the cross-category rule is what admits the skill,
  // not this entry - which is the Elemental Fusionist's exact shape.
  { name: 'Wilderness', only: ['Hunting'] },
  'Technical',
];
const allows = (name, category) => categoryAllows(ccCats, { name, category });

// The whole point: named in an `only` list, filed elsewhere by the catalog.
check('an only-list grants a skill from another category',
  allows('Wilderness Survival', 'Wilderness'));

// Everything that worked before must still work exactly as it did.
check('an only-list still grants a skill from its own category',
  allows('Detect Ambush', 'Espionage'));
check('an only-list still refuses a skill it does not name',
  !allows('Tracking', 'Espionage'));
check('an except-list still refuses what it excludes',
  !allows('Acrobatics', 'Physical'));
check('an except-list still admits what it does not exclude',
  allows('Prowl', 'Physical'));
check('a bare category string still admits everything in it',
  allows('Art', 'Technical'));
check('a category the class does not grant is still refused',
  !allows('Brewing', 'Medical'));

// An `except` naming a skill from another category stays a no-op. There is
// nothing to exclude: the skill was never offered in that category. Making it
// grant would be the opposite of what an except list is for.
check('an except-list does NOT grant a skill from another category',
  !allows('Read Sensory Equipment', 'Pilot Related'));

// An empty or absent list restricts nothing, unchanged.
check('no categories at all still allows anything',
  categoryAllows([], { name: 'X', category: 'Y' }) && categoryAllows(null, { name: 'X', category: 'Y' }));

// The bound: the class must also LIST the skill's real category. Without it an
// only-list would reach a skill from a category the class never granted, which
// is wider than any book says.
check('a cross-category grant needs the real category to be listed too',
  !categoryAllows([{ name: 'Espionage', only: ['Wilderness Survival'] }],
    { name: 'Wilderness Survival', category: 'Wilderness' }));

// "Lists it" is NOT "that category's own restriction admits it". Both Elemental
// Fusionists grant Technical with an only-list that does not carry Writing, and
// name Writing under Communications instead; requiring both would refuse the
// very skill this exists to reach.
check('the real category may itself be restricted', categoryAllows(
  [{ name: 'Communications', only: ['Writing'] }, { name: 'Technical', only: ['Art'] }],
  { name: 'Writing', category: 'Technical' }));

// --- the reporting half, which is what makes this visible in class-check
// It walks the class data itself so the bound is checked against the SAME
// skill group the restriction came from.
const ccMap = new Map([
  ['wilderness survival', 'Wilderness'],
  ['detect ambush', 'Espionage'],
  ['read sensory equipment', 'Pilot Related'],
  ['writing', 'Technical'],
]);
const ccData = (categories) => ({ skills: { occ_related_skills: { categories } } });

// Granted: the class lists Wilderness too, so categoryAllows admits it.
const ccGranted = crossCategoryRestrictions(ccData([
  { name: 'Espionage', only: ['Wilderness Survival', 'Detect Ambush'] },
  { name: 'Wilderness', only: ['Hunting'] },
]), ccMap);
check('a cross-category only whose real category is listed reports as granted',
  ccGranted.granted.length === 1 && ccGranted.granted[0].name === 'Wilderness Survival'
  && ccGranted.unreachable.length === 0);
check('a name in its own category is not reported',
  !ccGranted.granted.some((g) => g.name === 'Detect Ambush'));

// The defect the checker used to call a success: the class grants a skill
// nobody can take, because categoryAllows is bounded by the real category.
const ccLost = crossCategoryRestrictions(ccData([
  { name: 'Espionage', only: ['Wilderness Survival'] },
]), ccMap);
check('a cross-category only with no real category reports as unreachable',
  ccLost.unreachable.length === 1 && ccLost.granted.length === 0);

// The bound is per skill group: a category granted only to secondary skills
// does not make an occ_related_skills restriction reachable.
check('the bound is checked within the same skill group', crossCategoryRestrictions({
  skills: {
    occ_related_skills: { categories: [{ name: 'Espionage', only: ['Wilderness Survival'] }] },
    secondary_skills: { categories: ['Wilderness'] },
  },
}, ccMap).unreachable.length === 1);

check('a cross-category except is reported as a no-op', crossCategoryRestrictions(ccData([
  { name: 'Communications', except: ['Read Sensory Equipment'] },
]), ccMap).noop.length === 1);

// A name with no row at all belongs to the missing-row check, not this one.
check('a name with no catalog row is left to the missing-row check',
  (() => {
    const r = crossCategoryRestrictions(ccData([{ name: 'Rogue', except: ['Nothing At All'] }]), ccMap);
    return r.granted.length === 0 && r.unreachable.length === 0 && r.noop.length === 0;
  })());

// ---------- 1h. Bonus attribution ----------
// Once skills fold into the same bonuses block, "+1 attack from the class" is
// wrong whenever the attack is Boxing's. derive.parts splits the two so the
// sheet can name the real source.
section('Bonus attribution');

const baStats = { IQ: 12, ME: 12, MA: 12, PS: 12, PP: 12, PE: 12, PB: 12, Spd: 12 };
const baClass = { attributes: {}, combat: { attacks: 1 }, saves: {} };
const baBoth  = { attributes: {}, combat: { attacks: 3 }, saves: {} };

// Omitting the class-only block keeps the old behaviour exactly: every caller
// before skills could grant anything passed four arguments.
check('without a class-only block everything is from_class', (() => {
  const p = D.parts('combat', baStats, baBoth);
  return p.attacks.from_class === 3 && p.attacks.from_skills === 0;
})());

check('with one, the class and skill halves are separated', (() => {
  const p = D.parts('combat', baStats, baBoth, undefined, baClass);
  return p.attacks.from_class === 1 && p.attacks.from_skills === 2;
})());

check('a bonus entirely from skills reports no class half', (() => {
  const p = D.parts('combat', baStats, baBoth, undefined,
    { attributes: {}, combat: {}, saves: {} });
  return p.attacks.from_class === 0 && p.attacks.from_skills === 3;
})());

// An attribute bonus reaches combat through the tables, not directly, so the
// split has to survive that route too.
check('an attribute-driven bonus is attributed correctly', (() => {
  const cls = { attributes: { PP: 6 }, combat: {}, saves: {} };
  const both = { attributes: { PP: 12 }, combat: {}, saves: {} };
  const p = D.parts('combat', baStats, both, undefined, cls);
  return p.parry.from_class > 0 && p.parry.from_skills > 0
    && p.parry.from_class + p.parry.from_skills
       === D.parts('combat', baStats, both).parry.from_class;
})());

check('saves split the same way', (() => {
  const p = D.parts('saves', baStats,
    { attributes: {}, combat: {}, saves: { spell_magic: 4 } }, null,
    { attributes: {}, combat: {}, saves: { spell_magic: 1 } });
  return p.spell_magic.from_class === 1 && p.spell_magic.from_skills === 3;
})());


// ---------- The Race briefing names every bonus group ----------
// The briefing exists so a player sees what a class grants BEFORE committing to
// it, and it listed attributes, combat and saves but not POOLS. A pool bonus
// does not show in the briefing's `Pools` line either, because that line prints
// the FORMULA and a class that adds to another's roll states no formula - so
// the Troll's +40 S.D.C., its single most distinctive number, appeared nowhere.
// Fifteen classes published before the races grant one, so it was never only a
// race problem.
section('Race briefing');
{
  const src = readFileSync(join(appDir, 'app.js'), 'utf8');
  const fn = src.slice(src.indexOf('function raceBriefing()'));
  const body = fn.slice(0, fn.indexOf('\n}\n'));
  const BRIEFED = ['attributes', 'pools', 'combat', 'saves'];
  for (const group of BRIEFED) {
    check(`the briefing reads bonuses.${group}`,
      new RegExp(`b\\.${group} \\|\\| \\{\\}`).test(body),
      `bonuses.${group} is granted by real classes and the briefing never prints it`);
  }
  // Every group derive.js can act on, so adding one to the parser without
  // adding it here fails rather than showing the player nothing. The array is
  // read out of parser.js and compared to the four names above; until
  // 2026-10-22 this pinned the token BONUS_GROUPS and nothing about its contents.
  const groupsDecl = /const BONUS_GROUPS = \[([^\]]*)\]/.exec(readFileSync(join(appDir, 'js', 'parser.js'), 'utf8'));
  const bonusGroups = groupsDecl ? [...groupsDecl[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : [];
  const unbriefed = bonusGroups.filter((g) => !BRIEFED.includes(g));
  check('and that is every group a class bonus can name',
    bonusGroups.length > 0 && unbriefed.length === 0,
    bonusGroups.length ? `parser.js BONUS_GROUPS names ${unbriefed.join(', ')} and the briefing never reads it` : 'BONUS_GROUPS is not an array literal in parser.js');
  check('pool keys are labelled, not printed raw',
    /POOL_LABELS_SHORT/.test(body), 'a bonus would read "sdc +40" rather than "S.D.C. +40"');
}

catalogMatchingChecks();

// The environment half lives in its own file; it runs last because it is the
section('A class cannot write a bonus the sheet will not draw');
{
  // `bonuses.combat` and `bonuses.saves` are open at the VALIDATOR - group
  // names are checked, the keys inside them are not, and derive.js's addBonus
  // adds any finite number under any key. They are CLOSED at the sheet, which
  // draws SAVE_FIELDS and COMBAT_FIELDS as literal lists. So an invented or
  // misspelled key parses, validates, composes, and renders NOWHERE.
  //
  // The two checks above start from derive*() output, so neither can see a key
  // a CLASS writes - a class-authored key is never in the derived set.
  // vacuum-wasp's own extraction_notes is the only place this was written
  // down: "combat: { dogfighting: 2 } would parse, validate and render
  // NOWHERE". SKILL-AUDIT F23.
  //
  // Parsed through the REAL parser, not a regex over the SQL. A naive inline
  // `{ }` match reads that very note's prose as data and reports a key that
  // is not there - which is what happened while F1 was being taken, and is
  // CLASS-AUDIT F17's shape.
  //
  // The lists and the walk are scripts/class-check-lib.mjs's since 2026-10-10,
  // shared with class-check, which now warns about the same key before the
  // script is written. Until then this suite was the first to say so.
  const drawable = sheetDrawableKeys(readFileSync(appPath('sheet.js'), 'utf8'));
  check('the sheet\'s two field lists are found',
    drawable.combat.size > 5 && drawable.saves.size > 10,
    `${drawable.combat.size} combat, ${drawable.saves.size} saves`);

  // The predicate on its own, against a class that gets every place wrong.
  const wrong = undrawnBonusKeys({
    bonuses: { combat: { strike: 1, dogfighting: 2 }, saves: { spell_magic: 1, other: [] },
      at_level: [{ level: 3, saves: { horor_factor: 1 } }] },
    variants: [{ id: 'adult', bonuses: { combat: { parry: 1, parrry: 1 } } }],
    second_form: { bonuses: { saves: { poisen: 2 } } },
  }, drawable);
  check('a key the sheet does not draw is named by its path, wherever it was written',
    wrong.join() === ['bonuses.combat.dogfighting', 'bonuses.at_level[0].saves.horor_factor',
      'variants.adult.bonuses.combat.parrry', 'second_form.bonuses.saves.poisen'].join(),
    wrong.join(', '));
  check('and a class with none, or with no bonuses at all, names nothing',
    undrawnBonusKeys({ bonuses: { combat: { strike: 1, attacks_base: 4 }, saves: { psionics_target: 10 } } }, drawable).length === 0
    && undrawnBonusKeys({}, drawable).length === 0 && undrawnBonusKeys(null, drawable).length === 0);

  // EVERY script a whole class can be read out of, not only the ones named
  // add-*-class.sql. On 2026-10-10 that filter read 760 of 761: it missed
  // `~120-coalition-military-specialist-class.sql`, and would miss any class
  // restated by a script under another name.
  const offenders = [];
  let parsed = 0;
  let outsideTheOldFilter = 0;
  for (const f of readdirSync(join(appDir, 'db')).filter((n) => n.endsWith('.sql'))) {
    let md = null;
    try { md = extractClassMarkdown(readFileSync(join(appDir, 'db', f), 'utf8')); } catch { md = null; }
    if (!md) continue;
    const res = parseClassMarkdown(md);
    if (!res?.ok || !res.data) continue;
    parsed++;
    if (!/^add-.*-class\.sql$/.test(f)) outsideTheOldFilter++;
    for (const path of undrawnBonusKeys(res.data, drawable)) offenders.push(`${f}: ${path}`);
  }

  check('every script that writes a class was parsed', parsed > 100, `only ${parsed}`);
  check('including the ones not named add-*-class.sql', outsideTheOldFilter > 0, String(outsideTheOldFilter));
  check('no class writes a combat or save key the sheet cannot draw',
    offenders.length === 0,
    `${offenders.join('; ')} - add it to COMBAT_FIELDS/SAVE_FIELDS in sheet.js, or use saves.other / a special_ability`);

  // And class-check says it at authoring time, as a warning that moves no
  // exit code - run for real, on a draft with one misspelled save.
  {
    const draft = join(process.env.TEMP || process.env.TMPDIR || '/tmp', `smoke-undrawn-${process.pid}.md`);
    writeFileSync(draft, ['---', 'id: undrawn-probe', 'name: Undrawn Probe', 'system: rifts',
      'source_book: "Probe"', 'category: occ', 'hit_points_base: "P.E. + 1D6 per level"', 'sdc_base: "3D6"',
      'bonuses:', '  saves: { horor_factor: 2 }', '---', '', '## Lore', '', 'x', ''].join('\n'));
    const run = spawnSync(process.execPath, [join(repoRoot, 'scripts', 'class-check.mjs'), draft, '--no-catalog'],
      { encoding: 'utf8', cwd: repoRoot });
    rmSync(draft, { force: true });
    const out = `${run.stdout || ''}${run.stderr || ''}`;
    check('class-check warns about an undrawn key, by path',
      /bonus key\(s\) the sheet has no field for - bonuses\.saves\.horor_factor/.test(out),
      out.slice(0, 300));
    check('and does not fail the run for it', run.status === 0, `exit ${run.status}`);
  }
}

// ---------- The checks modules declare the sections they run ----------
// Each module under test/checks/ opens run() with
// `if (!SECTIONS.some(wantSection)) return;` so a --section run can skip the
// whole module without reading it (harness.mjs; EFFICIENCY-AUDIT F2). That
// list is typed by hand, and a section() call the list does not carry is
// unreachable by name: the gate returns before the section is announced, and
// the run ends in "no section matched", which reads as a typo in the filter.
// rendered-ui.mjs carried two such names on 2026-09-17 - 'The codex' and 'The
// sheet reads only item fields its endpoint sends' - and the only way to run
// either was to pair it with a declared one. The flagless run never consults
// the gate, so nothing failed. Both directions are read out of each file's
// own text here: a call the list lacks, and a listed name no call announces.
// A call whose name is not a plain string literal fails too, because it is
// one this reader cannot see and the next drift would hide behind it.
section('The checks modules declare the sections they run');
{
  const checksDir = join(appDir, 'test', 'checks');
  const modules = readdirSync(checksDir).filter((f) => f.endsWith('.mjs')).sort();
  check('there are checks modules to read', modules.length > 0);
  const literal = /(['"])((?:(?!\1)[^\\]|\\.)*)\1/g;
  for (const f of modules) {
    const src = readFileSync(join(checksDir, f), 'utf8');
    const called = [...src.matchAll(/^[ \t]*section\(\s*(['"])((?:(?!\1)[^\\]|\\.)*)\1\s*\)/gm)].map((m) => m[2]);
    // ANCHORED TO STATEMENT POSITION, both sides, and that is the whole fix.
    // `every` used to be a bare `\bsection\(` over the file, which counts the
    // words in a COMMENT too: a comment in checks/second-body.mjs describing
    // how announcements are declared read as a fifth call that no literal
    // could be parsed out of, and failed the suite (#1217). A comment line
    // begins with `//`, so it cannot match `^[ \t]*section\(` - no comment
    // stripper needed, and writing one is how the other three attempts at
    // this class of problem went wrong.
    //
    // What it gives up: a call that is not the first thing on its line, such
    // as `if (x) section('y');`. There are none, the shape is worth
    // discouraging anyway, and one that appeared would be reported as a
    // DECLARED name nothing announces by the two checks below - so it fails
    // loudly rather than slipping past.
    const every = (src.match(/^[ \t]*section\(/gm) || []).length;
    check(`${f}: every section() call names its section with a string literal`,
      called.length === every, `${every} calls, ${called.length} readable`);
    if (every === 0) continue;
    check(`${f} gates run() on its declared list`, src.includes('SECTIONS.some(wantSection)'));
    const decl = src.match(/const SECTIONS = \[([\s\S]*?)\];/);
    check(`${f} declares SECTIONS`, !!decl);
    if (!decl) continue;
    const declared = [...decl[1].matchAll(literal)].map((m) => m[2]);
    const missing = called.filter((c) => !declared.includes(c));
    const stale = declared.filter((d) => !called.includes(d));
    check(`${f}: every section it announces is in its declared list`,
      missing.length === 0, missing.map((s) => `'${s}'`).join(', '));
    check(`${f}: every declared name is announced by a section() call`,
      stale.length === 0, stale.map((s) => `'${s}'`).join(', '));
    check(`${f} declares no name twice`, new Set(declared).size === declared.length);
  }

  // regression.mjs moves into modules a stage at a time, and its own check
  // count (the last line a flagless run prints) says no check was lost on the
  // way. This is the other half: the file does not grow back. The ceiling is
  // the length the last move reached, rounded up to the next hundred, and it
  // only ever goes down. A new database check belongs in a
  // checks/regression-<subject>.mjs, not in the entry file.
  const REGRESSION_CEILING = 700;
  const regressionLines = readFileSync(join(appDir, 'test', 'regression.mjs'), 'utf8').split('\n').length - 1;
  check(`regression.mjs has at most ${REGRESSION_CEILING} lines`,
    regressionLines <= REGRESSION_CEILING, `${regressionLines} lines`);

  // This file, held the same way. It has been split five times and grew back
  // after each of the first three. A new check belongs in a module under
  // checks/, not here.
  const SMOKE_CEILING = 3800;
  const smokeLines = readFileSync(join(appDir, 'test', 'smoke.mjs'), 'utf8').split('\n').length - 1;
  check(`smoke.mjs has at most ${SMOKE_CEILING} lines`,
    smokeLines <= SMOKE_CEILING, `${smokeLines} lines`);
}

instructionPathChecks();
hookRegistrationChecks();
namegenChecks();
cityCreatorChecks();
auditMenuChecks();
sequenceNumberChecks();
d1ApplyGateChecks();
undoneTagChecks();
readOnlyControlChecks();
dataScriptOrderChecks();
groundTruthChecks();
deploySweepChecks();
planBoardChecks();
planTickChecks();
await opsDisplayChecks();
prLandedChecks();
harnessSkipChecks();
sourcebookChecks();

// slow one - it shells out to wrangler.
environmentChecks();
catalogDataChecks();

process.exit(summary() === 0 ? 0 : 1);
