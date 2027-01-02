// Smoke test: (1) the RCC/OCC markdown files parse correctly, (2) the D1 schema
// applies cleanly to a scratch database, (3) db/schema.sql alone builds a
// current one (read as text), and (4) every migration on disk is recorded as
// applied to the developer's local D1, which is read and never written. With
// no local D1 (CI, a fresh worktree) (4) reads the scratch one and says so.
// (3) and (4) differ: (4) asks what the local database has had done to it, (3)
// what a new environment gets. Only (3) sees a column schema.sql never got.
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
// It has been split six times. `checks/environment.mjs` came out when it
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
// `race-discards`, `level-pick-keys` and `offline-queue`. And that day twenty
// more took the 38 sections from `Morphus tables catalog` to `A class cannot
// write a bonus the sheet will not draw`: `morphus-catalog`, `ability-lists`,
// `ability-levels`, `ability-effects`, `power-grants`, `row-generators`,
// `spell-headings`, `equipment-quantities`, `save-list`, `variable-costs`,
// `class-drafting`, `citation-sweep`, `psionic-categories`,
// `class-composition`, `related-skills`, `variant-skills`,
// `background-tables`, `skill-bonus-rules`, `cross-category-restrictions` and
// `bonus-display`. One section is left here, `The checks modules declare the
// sections they run`, and a line ceiling in it holds this file. This records how
// to cut rather than leaving the next person to re-derive it.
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
// WHAT IS REALLY SHARED, as of 2026-12-30: nothing. `D`, `derive` and
// `classTemplate` were built here and left with their last readers. They come
// out of classic scripts (js/derive.js, js/class-template.js), evaluated
// against a stand-in global rather than imported, and a module that needs one
// builds its own (`skill-rules.mjs`, `second-body.mjs` and
// `derived-numbers.mjs` do).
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

// js/second-form.js and js/morphus.js are imported by checks/second-body.mjs
// now, not here: all twenty-six of their bindings this suite used were used by
// the four sections that moved there and by nothing else.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { appDir, check, section, summary } from './harness.mjs';
import { run as environmentChecks } from './checks/environment.mjs';
import { run as catalogDataChecks } from './checks/catalog-data.mjs';
import { run as documentedCountsChecks } from './checks/documented-counts.mjs';
import { run as bookRegistryChecks } from './checks/book-registry.mjs';
import { run as renderedSheetSaveChecks } from './checks/rendered-sheet-saves.mjs';
import { run as renderedSheetItemChecks } from './checks/rendered-sheet-items.mjs';
import { run as renderedPoolWriteChecks } from './checks/rendered-pool-writes.mjs';
import { run as renderedCodexChecks } from './checks/rendered-codex.mjs';
import { run as renderedSharedViewChecks } from './checks/rendered-shared-views.mjs';
import { run as renderedDialogChecks } from './checks/rendered-dialogs.mjs';
import { run as renderedSheetNumberChecks } from './checks/rendered-sheet-numbers.mjs';
import { run as renderedSheetPoolChecks } from './checks/rendered-sheet-pools.mjs';
import { run as renderedSheetLayoutChecks } from './checks/rendered-sheet-layout.mjs';
import { run as renderedSheetPickerChecks } from './checks/rendered-sheet-pickers.mjs';
import { run as renderedWizardStepChecks } from './checks/rendered-wizard-steps.mjs';
import { run as renderedWizardContentChecks } from './checks/rendered-wizard-content.mjs';
import { run as renderedGmPageChecks } from './checks/rendered-gm-pages.mjs';
import { run as renderedPrintChecks } from './checks/rendered-print.mjs';
import { run as renderedPlayModeChecks } from './checks/rendered-play-mode.mjs';
import { run as renderedPaletteChecks } from './checks/rendered-palette.mjs';
import { run as classCheckToolChecks } from './checks/class-check-tool.mjs';
import { run as classTagChecks } from './checks/class-tag-vocabulary.mjs';
import { run as classImportExampleChecks } from './checks/class-import-examples.mjs';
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
import { run as smokeScratchDbChecks } from './checks/smoke-scratch-db.mjs';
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
import { run as morphusCatalogChecks } from './checks/morphus-catalog.mjs';
import { run as abilityListChecks } from './checks/ability-lists.mjs';
import { run as abilityLevelChecks } from './checks/ability-levels.mjs';
import { run as abilityEffectChecks } from './checks/ability-effects.mjs';
import { run as powerGrantChecks } from './checks/power-grants.mjs';
import { run as rowGeneratorChecks } from './checks/row-generators.mjs';
import { run as spellHeadingChecks } from './checks/spell-headings.mjs';
import { run as equipmentQuantityChecks } from './checks/equipment-quantities.mjs';
import { run as saveListChecks } from './checks/save-list.mjs';
import { run as variableCostChecks } from './checks/variable-costs.mjs';
import { run as classDraftingChecks } from './checks/class-drafting.mjs';
import { run as citationSweepChecks } from './checks/citation-sweep.mjs';
import { run as psionicCategoryChecks } from './checks/psionic-categories.mjs';
import { run as classCompositionChecks } from './checks/class-composition.mjs';
import { run as relatedSkillChecks } from './checks/related-skills.mjs';
import { run as variantSkillChecks } from './checks/variant-skills.mjs';
import { run as backgroundTableChecks } from './checks/background-tables.mjs';
import { run as skillBonusChecks } from './checks/skill-bonus-rules.mjs';
import { run as crossCategoryChecks } from './checks/cross-category-restrictions.mjs';
import { run as bonusDisplayChecks } from './checks/bonus-display.mjs';

levelGrantChecks();
characterValidationChecks();
derivedNumberChecks();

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

await renderedSheetNumberChecks();
await renderedSheetPoolChecks();
await renderedSheetLayoutChecks();
await renderedSheetPickerChecks();
await renderedWizardStepChecks();
await renderedWizardContentChecks();
await renderedGmPageChecks();
await renderedPrintChecks();
await renderedPlayModeChecks();
await renderedPaletteChecks();
await renderedSheetSaveChecks();
await renderedSheetItemChecks();
await renderedPoolWriteChecks();
await renderedCodexChecks();
await renderedSharedViewChecks();
await renderedDialogChecks();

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

morphusCatalogChecks();
abilityListChecks();
await abilityLevelChecks();
powerGrantChecks();
await rowGeneratorChecks();
spellHeadingChecks();
await abilityEffectChecks();
equipmentQuantityChecks();
saveListChecks();
variableCostChecks();
classDraftingChecks();
citationSweepChecks();

// The four Nightbane second-body sections used to be written out here. They
// live in checks/second-body.mjs now and are CALLED here rather than at the
// bottom with the other modules, so the suite still announces its sections in
// the order it always did and two runs can be compared line by line.
secondBodyChecks();

psionicCategoryChecks();
classCompositionChecks();
relatedSkillChecks();
variantSkillChecks();
backgroundTableChecks();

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

// ---------- 1c30. The README's counted claims ----------
// Counts written into prose rot silently: nothing breaks, the sentence just
// stops being true. Both of these had already drifted — the JSON-column count
// missed `attribute_bonuses` from migration 016, and a set of page-script line
// counts was out by 20%. Pin the ones that are cheap to pin.
await campaignServerChecks();
await stashRaceChecks();
await grantRaceChecks();

documentedCountsChecks();

classCheckToolChecks();
classTagChecks();
classImportExampleChecks();

bookRegistryChecks();

skillBonusChecks();
crossCategoryChecks();
bonusDisplayChecks();

catalogMatchingChecks();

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

  // This file, held the same way. It has been split six times and grew back
  // after each of the first three. A new check belongs in a module under
  // checks/, not here.
  const SMOKE_CEILING = 500;
  const smokeLines = readFileSync(join(appDir, 'test', 'smoke.mjs'), 'utf8').split('\n').length - 1;
  check(`smoke.mjs has at most ${SMOKE_CEILING} lines`,
    smokeLines <= SMOKE_CEILING, `${smokeLines} lines`);

  // And the markup checks. A new one belongs in a checks/rendered-<area>.mjs.
  const RENDERED_CEILING = 200;
  const renderedLines = readFileSync(join(checksDir, 'rendered-ui.mjs'), 'utf8').split('\n').length - 1;
  check(`rendered-ui.mjs has at most ${RENDERED_CEILING} lines`,
    renderedLines <= RENDERED_CEILING, `${renderedLines} lines`);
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
smokeScratchDbChecks();
sourcebookChecks();

// The environment half runs last: it is slow, because it shells out to wrangler.
environmentChecks();
catalogDataChecks();

process.exit(summary() === 0 ? 0 : 1);
