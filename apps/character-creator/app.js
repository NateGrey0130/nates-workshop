// Character creation wizard: system → race → attributes → occupation →
// (morphus) → skills → equipment → powers → details → review/save.
//
// The race comes first and the roll comes before the occupation, because that
// is the order a Palladium character is actually made: you are a dragon, you
// roll to find out what kind, and then you decide what the dragon studied.
// See docs/plans/13-rcc-first-wizard.md.
//
// ES module so it can share js/dice.js with the server-side leveling code
// (functions/api/character-creator/_lib/leveling.js imports the same file).
// /shared/js/ui.js loads first as a classic script, so escHtml() is global;
// inline onclick handlers need their entry points on window — see the
// Object.assign at the bottom.
import { evalDice, evalDiceBonus, rollAttribute, rollQuantity,
         isAbsentAttribute, ATTRIBUTES } from './js/dice.js';
import { S, freshBuild, DRAFT_KEYS, pruneStartingPicks } from './js/wizard-state.js';
import { poolsPayload, powersPayload, psiClass, martialPowersPayload, bioEPayload } from './js/wizard-payload.js';
import { skillBase, applySystemBases, systemBaseMap } from './js/skill-base.js';
import { programPickSlots, slotOffer, slotIsAutomatic, slotLabel, heldPrograms, decodeProgram,
         programGrants, programFindings, programSkillBonus, partsFor } from './js/named-programs.js';
import { cyberAccountState, cyberAccountFindings, cyberPickRefusal, cyberCountLine,
         isCybernetic } from './js/cyber-account.js';
import { applyPsionicCosts, psionicCostMap } from './js/psionic-costs.js';
import { isFamilyName, isRepeatableRow, otherRowFor, familySkillName,
         promptFor } from './js/language-skills.js';
import { isHandToHand, oneHandToHand, replacePrompt, handToHandCost, handToHandCondition,
         handToHandSurcharge, costLabel, handToHandBlock } from './js/hand-to-hand.js';
import { rollPsionics, psionicShape, PSIONIC_CATEGORIES, PSIONIC_TIER_RULES,
         rollsForPsionics as classRollsForPsionics } from './js/psionics.js';
import { systemAllows, gearOffered, classSlotLabel, classSlotNote, SDC_BACKGROUND_KEY,
         sdcBackgroundsFor, sdcForBackground } from './js/class-keys.js';
import { isChoiceGroup, isGearChoice, applyVariant,
         categoryAllows, namedByOnly, categoryLabel, categoryName, needsOccupation,
         abilityOccOptions, abilityGroupCounts, abilityGroupIndexFor,
         abilityRollBands, abilityRollMatches, abilityOffersPsionics, rollAbilityTable, abilityGroupOwed,
         abilityGroupAllowance, abilityGroupLevels, applyAbilities,
         occAllowedForRace, raceAllowedForOcc, relatedFloorStatus, pairedSkillCounts,
         bonusesFromSkills, sumBonusGroups, abilityTouchesPool, mosList, mosHeading,
         CLASS_TAGS, classTags, classTagInfo, skillOptionName, skillGroupForPick,
         occSkillPenalty, occPenaltyEligible, occPenaltyExemptWanted,
         secondaryCategoriesFor, SECONDARY_SKILL_NOTES } from './js/parser.js';
import { composeClass } from './js/compose.js';
import { buildProposal, xpTableFor, thresholdFor, spellLevelsForGrant, psionicCategoriesForGrant,
         spellNamesForGrant, grantNote,
         skillGrantsFor, newPickPercent, classSkillNumbers, advancedPercent,
         spellGrantsFor, psionicGrantsFor, grantKey, startingGroups,
         startingPicksFor, relatedAllowance, spellTraditionsAllowed,
         spellTraditionAllowed, retoldSpells, secondFormHitPointDice, ispFormulaText } from './js/leveling.js';
import { rollAttrBonuses as rollAttrBonusesFor, computePools as computePoolsFor,
         skillsAtLevelOne as skillsAtLevelOneFor, settleBioE as settleBioEFor, settleTableMoney } from './js/wizard-rules.js';
import { rollSecondForm, secondFormView } from './js/second-form.js';
import { morphusTables, replayMorphus, entriesFor, rollNext, pickNext, skipNext, undoLast,
         rollUntilBlocked, chooseSub, morphusResults, animalCombinations, effectParts,
         horrorPart } from './js/morphus.js';
import { combatPerForm, classFormLevel } from './js/combine.js';
import { rollStartingChi, bioESlots, withBioEMetabolism, rollBioE } from './js/leveling.js';
import { METABOLISMS, takesMetabolism, constructLabel, poolOf, withSpending, creationTotals, levelTotals,
         buyBioE, dropBioE, bioEOffer, bioEFindings } from './js/bio-e-builder.js';
import { classForms, formsOfSystem, formRow, formYears, heldYears, formRefusal, requirementsText,
         primaryIsExclusive, martialPowerBuckets, powersOfSystem, powerRefusal, isAutomaticPower,
         grantedMartialPowers, martialPowerFindings, powerCategoryLabel } from './js/martial-forms.js';
import { ppePurchaseOptions } from './js/ppe-purchases.js';
import { settleStartingRolls, withStartingRolls, FORM_LABELS } from './js/starting-invocations.js';
import { ppeState, ppeProblems, ppeOffer, ppeGives, ppeLine, buyPpe, dropPpe } from './js/ppe-builder.js';

const ATTRS = ATTRIBUTES;   // js/dice.js
const STEPS = ['System', 'Race', 'Attributes', 'Occupation', 'Morphus', 'Skills', 'Martial Arts', 'Bio-E',
               'Equipment', 'Powers', 'Advancement', 'Purchases', 'Details', 'Review'];
// Steps by name. Every transition used to be a bare index — goStep(3) — and
// splitting Class into two meant finding all fourteen of them by eye. Named
// once, so the next step inserted anywhere costs nothing but this list. A
// name of two words, or a hyphened one, is keyed with an underscore:
// ST.MARTIAL_ARTS, ST.BIO_E.
const ST = Object.fromEntries(STEPS.map((n, i) => [n.toUpperCase().replace(/[ -]/g, '_'), i]));

// The printed sheet's identity block. Everything here is optional flavour —
// nothing in the app's rules depends on it.
const BIO_FIELDS = [
  ['race', 'Race'], ['alignment', 'Alignment'], ['true_name', 'True Name'],
  ['occupation', 'Occupation'], ['age', 'Age'], ['sex', 'Sex'],
  ['height', 'Height'], ['weight', 'Weight'],
  ['family_origin', 'Family Origin'], ['environment', 'Environment'],
  ['native_languages', 'Native Language(s)'], ['insanity', 'Insanity (if any)'],
  ['birth_order', 'Birth Order'], ['land_of_origin', 'Land of Origin'],
  ['disposition', 'Disposition'], ['racial_bias', 'Racial Bias'],
  ['money', null],   // label depends on the system — see bioLabel()
];
// Split evenly rather than at a fixed index: the list has grown twice and a
// hard-coded 6 left one column noticeably longer each time.
const BIO_HALF = Math.ceil(BIO_FIELDS.length / 2);

// Gold in Palladium, credits in Rifts. Resolved at render because the system is
// not known when this list is declared.
const bioLabel = ([key, label]) => label ?? (key === 'money' ? rules.currencyLabel(S.system) : key);
// Point-buy (house rule — Palladium has no native point-buy):
// all 8 attributes start at 8; 40-point pool; +1 costs 1 point up to 15,
// 2 points from 16-18 (cap 18, floor 3); lowering below 8 refunds 1/point.
const PB_POOL = 40, PB_BASE = 8, PB_CAP = 18, PB_FLOOR = 3;

// What it holds, and which keys are the build, is js/wizard-state.js, and so is
// the one S every module of the wizard shares.

const $ = (id) => document.getElementById(id);
const esc = escHtml; // from /shared/js/ui.js

// api() and errorDetails() come from js/api.js, loaded first as a classic script.

// ---------- dice ----------
// The exceptional-roll rule lives in dice.js, so a class that spells out its
// own `3d6` behaves identically to one that says nothing. It used to not:
// stating the dice took a different branch that skipped the bonus die entirely,
// and the same 3d6 produced different characters depending on how the class
// happened to be written.
//
// The roll is kept whole, not flattened to a number, so the step can show how
// an exceptional total was reached.
function rollAttr(attr) {
  return rollAttribute(S.cls?.attribute_dice?.[attr] || '3d6', S.system);
}
// An attribute the class states as N/A is one this creature does not have
// (BOOK-INGEST-AUDIT.md F5) — a machine person has no constitution, a pleasurer
// no fixed beauty. It is not rolled, not entered, and not counted as missing;
// it stays null, which is what the sheet renders as a dash and what the server
// treats as a violation if some occupation requires it.
const attrAbsent = (a) => isAbsentAttribute(S.cls?.attribute_dice?.[a]);
function setRoll(a) {
  attrsChanged();
  const r = rollAttr(a);
  // rollAttribute returns null ONLY for an absent attribute. Storing the null
  // is the whole point: a fallback here would put back the rolled ten the book
  // denies.
  if (!r) { S.attrs[a] = null; S.attrRolls[a] = null; return; }
  S.attrs[a] = r.total;
  S.attrRolls[a] = r.exceptional.length ? r : null;
}

// S.pools is what the class rolled at level 1; S.levelPools is what levels 2+
// added on top of it, and poolsPayload() sums the two. Clearing one without the
// other leaves a maximum that is part new and part old, which is what every
// clear site did before F71 — so there is one helper and no site can take half
// of it. BOOK-INGEST-AUDIT.md F71.
//
// Deliberately NOT called from computePools(): rerollAdvancement(lvl) reaches
// computePools() through rollAdvancement's lazy "if (!S.pools)", and a clear in
// there would wipe every other level — breaking that step's own promise that
// rolling one level leaves the others exactly as they stand.
//
// The level SPELLS, PSIONICS and SKILL PICKS are deliberately left standing.
// They are what the player CHOSE, not what the dice produced, and clearing a
// choice is a different act from re-rolling. They are stale in their own way
// after a class change, because they are keyed by grant index — filed as F72.
function clearRolledPools() { S.pools = null; S.levelPools = {}; }

// Every pool formula reads the attributes — computePools() rolls hit points,
// S.D.C., M.D.C., P.P.E. and I.S.P. out of S.attrs — so an attribute that moves
// after the pools are rolled leaves numbers no formula in the class would now
// produce. Clearing them is what pickVariant, pickOcc and pickTotem already do
// for their own inputs. BOOK-INGEST-AUDIT.md F70.
//
// It costs the player nothing, which is why it can sit on every handler
// including the point-buy buttons: the Attributes step renders no pool, and
// computePools() is lazy — the re-roll happens when Details is first reached,
// once, whatever was done here.
function attrsChanged() { clearRolledPools(); }

// ---------- point-buy ----------
function pbCost(v) {
  let cost = 0;
  for (let t = PB_BASE + 1; t <= v; t++) cost += t <= 15 ? 1 : 2;
  if (v < PB_BASE) cost = -(PB_BASE - v);
  return cost;
}
function pbSpent() {
  return ATTRS.filter((a) => method(a) === 'point').reduce((sum, a) => sum + pbCost(S.attrs[a] ?? PB_BASE), 0);
}
const method = (a) => S.attrMethods[a] || 'roll';

// A class may state an attribute bonus as dice — "add 2D6 to P.S." Rolled once
// and stored, because it cannot be re-evaluated on every render.
//
// Called both when the class is confirmed and from computePools(), so the value
// is present on the Attributes step (where it is shown beside the roll) and is
// re-rolled by Review's Reroll button along with the pools.
// Everything a class's dice bonuses actually rolled, in the grouped shape
// classBonuses reads. One helper so the call sites cannot disagree.
// Two halves summed: the race's rolls and the occupation's, kept apart in state
// so that changing occupation re-rolls only its own. Every read goes through
// here, so no caller has to know there are two.
const sumRolled = (a, b) => {
  const out = { ...(a || {}) };
  for (const [k, v] of Object.entries(b || {})) out[k] = (out[k] || 0) + v;
  return out;
};
const rolledAll = () => ({
  // And a third, the totem animal's (BOOK-INGEST-AUDIT.md F56), kept apart for
  // the same reason: a different animal re-rolls only its own.
  attributes: sumRolled(sumRolled(S.attrBonuses, S.occAttrBonuses), S.totemAttrBonuses),
  combat: sumRolled(sumRolled(S.rolledBonuses?.combat, S.occRolledBonuses?.combat),
    S.totemRolledBonuses?.combat),
  saves: sumRolled(sumRolled(S.rolledBonuses?.saves, S.occRolledBonuses?.saves),
    S.totemRolledBonuses?.saves),
  // What the background tables granted, summed across tables and kept as its
  // own group: derive.classBonuses adds it as it stands, and the save stores it
  // as rolled_bonuses.background.
  background: rules.sumBackgroundBonuses(S.bgBonuses),
});
// The stored rolled_bonuses: the class's dice halves, and the background's
// grant only when a table granted something, so a character with none is
// stored exactly as before.
const rolledBonusesPayload = (rolled) => {
  const bg = rolled.background || {};
  const any = ['attributes', 'combat', 'saves'].some((g) => Object.keys(bg[g] || {}).length);
  return { combat: rolled.combat, saves: rolled.saves, ...(any ? { background: bg } : {}) };
};

// Everything one class states as dice, rolled once. A list arrives when a class
// grants the same attribute twice — a level-1 bonus and an `at_level` one — and
// each rolls, because there is no single expression that means both.
//
// Combat and save bonuses roll here alongside the attribute ones, because both
// are read at render time and a roll re-evaluated per render moves under the
// player.
// One skill taken once per weapon, or per whatever the book pairs it with.
// Phrased in ONE place because the wizard and the saved character must not
// drift apart. BOOK-INGEST-AUDIT.md F49.
function pairedWith(list) {
  const names = (list || []).filter(Boolean);
  if (!names.length) return '';
  const last = names[names.length - 1];
  const head = names.slice(0, -1).join(', ');
  return `Taken once for each of: ${names.length > 1 ? `${head} and ${last}` : last}.`;
}

function rollDiceBonusesOf(cls) {
  const roll = (dice) => {
    const rolls = [dice].flat().map((d) => (typeof d === 'number' ? d : evalDiceBonus(d))).filter((v) => v != null);
    return rolls.length ? rolls.reduce((a, b) => a + b, 0) : null;
  };
  const out = { attributes: {}, combat: {}, saves: {} };
  const byGroup = derive.diceBonusesByGroup(cls);
  for (const g of ['combat', 'saves']) {
    for (const [k, dice] of Object.entries(byGroup[g] || {})) {
      const v = roll(dice);
      if (v != null) out[g][k] = v;
    }
  }
  for (const [attr, dice] of Object.entries(derive.diceBonuses(cls))) {
    const v = roll(dice);
    if (v != null) out.attributes[attr] = v;
  }
  return out;
}

// The totem's dice bonuses - the Bear's +1D4 P.S. - rolled from the ROW alone,
// for rollOccBonuses' reason. S.raceCls never carries the totem, so the race
// roll cannot count them a second time.
function rollTotemBonuses() {
  const row = S.cls?.totem ? totemRow() : null;
  const bonuses = row?.bonuses && typeof row.bonuses === 'object' ? row.bonuses : null;
  const r = bonuses ? rollDiceBonusesOf({ bonuses }) : null;
  S.totemAttrBonuses = r ? r.attributes : {};
  S.totemRolledBonuses = r ? { combat: r.combat, saves: r.saves } : { combat: {}, saves: {} };
}

// The race's dice bonuses. The rule is js/wizard-rules.js's, so a test can run
// it; this hands it the wizard's state and the two other halves.
function rollAttrBonuses(force = false) {
  rollAttrBonusesFor(S, force, { rollDiceBonusesOf, rollOccBonuses, rollTotemBonuses });
}

// The occupation's dice bonuses, rolled from the occupation ALONE rather than
// from the composed class. A race granting +1D4 P.S. and an occupation granting
// +2D6 means both are rolled; rolling them separately is what lets the race's
// result stay put when the player changes their mind about the occupation.
function rollOccBonuses() {
  const occ = S.occ ? S.classes.find((c) => c.id === S.occ) : null;
  if (!occ) {
    S.occAttrBonuses = {};
    S.occRolledBonuses = { combat: {}, saves: {} };
    return;
  }
  // With the occupation's own picked abilities applied (F125): a dice bonus on
  // one is the occupation's to roll. A race's pick has no definition here and
  // adds nothing, so it is not rolled twice.
  const r = rollDiceBonusesOf(applyAbilities(applyVariant(occ, S.occVariant), S.abilities));
  S.occAttrBonuses = r.attributes;
  S.occRolledBonuses = { combat: r.combat, saves: r.saves };
}

// What the character starts with, from the class's own XP table — the same
// call the server makes, so the number on Review is the number that is stored.
function startingXp() {
  return thresholdFor(xpTableFor(S.cls), S.level) ?? 0;
}

// ---------- pools ----------
// `force` distinguishes the lazy first computation from the Reroll button.
// Only the button re-rolls what has already been rolled. The rule - pools,
// the race's bonuses, the levels climbed and the starting money - is
// js/wizard-rules.js's.
function computePools(force = false) {
  computePoolsFor(S, force, { psiClass, rollAttrBonuses, rollAdvancement, adjustedAttrs: chiAttrs,
    heldForms: heldFormRows, tableMoney });
}

// Starting money off the game's own tables, for a class that states none
// (Beyond the Supernatural, printed 15-16). null everywhere else.
const tableMoney = (reroll) => settleTableMoney(S, reroll, { rules, rollDice: evalDice });

// Rolled on the way into Equipment, where they are shown. A sum the player
// typed is kept until a table that pays cash is rolled again.
function settleStartingMoney(reroll = false) {
  const cash = tableMoney(reroll);
  if (cash == null) return;
  if (reroll && rules.startingMoneyTablesFor(S.system)[reroll]?.rows.some((r) => r[2] != null)) S.moneyTyped = false;
  if (!S.moneyTyped) S.bio.money = cash;
}

function rerollMoneyTable(key) {
  settleStartingMoney(key);
  render();
}

function moneyTablesHtml() {
  const tables = rules.startingMoneyTablesFor(S.system);
  if (!tables || S.cls?.starting_money != null) return '';
  const rows = Object.entries(tables).map(([key, t]) => {
    const r = S.moneyRolls?.[key];
    if (!r) return '';
    return `<tr><td>${esc(t.label)}</td><td class="muted small">${r.roll}</td>
      <td>${esc((t.bio && S.bio[t.bio]) || r.text)}</td>
      <td><button type="button" class="btn btn-sm btn-ghost" aria-label="Roll ${esc(t.label)} again"
        title="Roll ${esc(t.label)} again" onclick="rerollMoneyTable('${key}')">🎲</button></td></tr>`;
  }).join('');
  return `<h3>Starting money</h3>
    <table id="money-tables">${rows}</table>
    <p class="small">${esc(rules.currencyLabel(S.system))} in hand: <b>${esc(S.bio.money ?? '0')}</b>
      <span class="muted">— cash only; property counts once it is sold. You can change it on Details.</span></p>`;
}

// The attributes Chi is rolled from: P.E. AFTER its bonuses (N&S p16), the
// same number Review prints beside the roll, read at the level being built.
function chiAttrs() {
  return derive.effective(S.attrs || {}, derive.classBonuses(skillBonusClass(), S.level, rolledAll()));
}

// ---------- guided quiz ----------
// Scored against class TAGS (js/parser.js, CLASS_TAGS). It used to guess traits
// with regexes over skill names - "has a W.P. Sword" for melee, "has a Radio
// skill" for high-tech - which a tag now states outright. The answer values
// ARE tag ids, so a question cannot ask about something no class can carry.
const QUIZ = [
  { q: 'What are you playing?', opts: [['occ', 'A trained human-scale hero'], ['rcc', 'Something inhuman or monstrous'], ['any', 'No preference']] },
  { q: 'How do you want to solve problems?', opts: [['combat', 'Up close — blades and fists'], ['ranged', 'At range — bows or guns'], ['magic', 'Magic'], ['psionics', 'Psychic powers'], ['stealth', 'Quietly — unseen and unheard']] },
  { q: 'What else do you bring?', opts: [['scholar', 'Knowledge and lore'], ['tech', 'Machines and computers'], ['pilot', 'Driving and piloting'], ['healer', 'Healing'], ['wilderness', 'Surviving the wild'], ['leader', 'Leading and talking']] },
];
// A class's own tags are the whole answer. Until every system was tagged, a
// class with no tags line was scored on scripts/class-tags.mjs's guesses; that
// kept scoring the classes left untagged ON PURPOSE - plain races, pure
// psychics - on guesses nobody reviewed, so it went once the backfill was done.
function quizScore(c) {
  const tags = new Set(classTags(c));
  let score = 0;
  const [q1, q2, q3] = S.quiz;
  if (q1 && q1 !== 'any' && c.category === q1) score += 2;
  if (q2 && tags.has(q2)) score += 2;
  if (q3 && tags.has(q3)) score += 2;
  return score;
}
// A draft keeps its quiz answers, and a draft saved before the quiz was scored
// on tags holds answers no question offers any more ('melee', 'hightech'). One
// of those would count as answered and match nothing, so it is cleared and the
// question asked again.
function validQuiz(answers) {
  return QUIZ.map((q, i) => {
    const a = Array.isArray(answers) ? answers[i] : null;
    return q.opts.some(([val]) => val === a) ? a : null;
  });
}

// ---------- draft persistence ----------
// Fourteen steps, and the Attributes step ROLLS. A refresh or a closed tab used to lose all of
// it, and a roll is the one thing you cannot honestly redo — you either accept
// different numbers or re-roll until you like them.
//
// An explicit allowlist, not a copy of S: the state also holds the class,
// skill, spell and gear catalogs, which are large, shared, and stale the moment
// they are written down. Everything here is the build itself.
// The list itself is DRAFT_KEYS in js/wizard-state.js.

// Bumped whenever STEPS changes shape, because a draft stores `step` as an
// INDEX into it.
//
//   1  the original eight steps, with one combined Class step
//   2  Class split into Race and Occupation, Attributes between them
//   3  Advancement inserted after Powers, for characters starting above level 1
//   4  Morphus inserted after Occupation, for a class with a second body
//   5  Martial Arts inserted after Skills, for a class that studies a form
//   6  Bio-E inserted after Martial Arts, for a Splicer that grows a construct
//   7  Purchases inserted after Advancement, for a class that sells for P.P.E.
const STEPS_VERSION = 7;

// An old draft's step index, mapped onto the current list. A draft stopped on
// the old Class step resumes on Race, which is right: it had not committed to
// an occupation in any way the new step could trust.
//
// Only the steps AFTER an inserted one move, and each version is one insertion,
// so the migrations CHAIN: a version-1 draft runs through both.
//
//   1→2  Occupation inserted at 3; System, Race and Attributes keep 0, 1, 2
//        and Skills onward shift by one.
//   2→3  Advancement inserted at 7; everything up to Powers keeps its index
//        and Details and Review shift by one.
//   3→4  Morphus inserted at 4; everything up to Occupation keeps its index
//        and Skills onward shift by one.
//   4→5  Martial Arts inserted at 6; everything up to Skills keeps its index
//        and Equipment onward shift by one.
//   5→6  Bio-E inserted at 7; everything up to Martial Arts keeps its index
//        and Equipment onward shift by one.
//   6→7  Purchases inserted at 11; everything up to Advancement keeps its index
//        and Details and Review shift by one.
//
// Drafts are unfinished builds a player expects to come back to, so this is a
// mapping rather than a discard — and the resume OFFER reads the migrated index
// too, or it would name the wrong step in the sentence asking you to resume.
const STEP_MIGRATIONS = [
  (i) => (i <= 2 ? i : i + 1),   // from version 1
  (i) => (i <= 6 ? i : i + 1),   // from version 2
  (i) => (i <= 3 ? i : i + 1),   // from version 3
  (i) => (i <= 5 ? i : i + 1),   // from version 4
  (i) => (i <= 6 ? i : i + 1),   // from version 5
  (i) => (i <= 10 ? i : i + 1),  // from version 6
];

function migrateDraft(d) {
  if (!d) return d;
  const from = Number(d.state?.steps_version) || 1;
  if (from >= STEPS_VERSION) return d;
  let step = d.step || 0;
  // Index i of the list migrates version i+1 to i+2, so start where the draft is.
  for (let v = from; v < STEPS_VERSION; v++) step = STEP_MIGRATIONS[v - 1](step);
  return { ...d, step, state: { ...(d.state || {}), step, steps_version: STEPS_VERSION } };
}

let draftTimer = null;

// Nothing is worth saving until a class is picked — before that a "draft" is a
// radio button, and offering to resume one would be noise.
//
// And not until the class step is LEFT (UI-AUDIT F39). Selecting a card sets
// S.rcc, so reading one class used to be enough to save a draft and put a
// resume-or-discard question in front of the next visit. confirmRace() is the
// class step's only way forward, and it lands on Attributes.
function draftWorthSaving() {
  return !!S.rcc && S.step > ST.RACE && !S.savedId && !S.draftOffer;
}

// The class is stored as an ID and re-resolved on restore, so a draft never
// carries a stale copy of a class definition that has since been edited.
function draftPayload() {
  const state = {};
  for (const k of DRAFT_KEYS) state[k] = S[k];
  state.steps_version = STEPS_VERSION;
  return {
    state,
    step: S.step,
    system: S.system,
    // The class the player PICKED, not the composed one. Composition renames a
    // paired character ("Chiang-Ku Dragon Ley Line Walker") and the resume path
    // has to look the race up by id, so the raw half is what is stored.
    class_id: S.rcc?.id ?? null,
    class_name: S.rcc?.name ?? null,
    char_name: S.charName || null,
  };
}

// Debounced from render(), which already runs after every mutation — one hook
// instead of remembering to call this from thirty handlers.
function queueDraftSave() {
  if (!draftWorthSaving()) return;
  clearTimeout(draftTimer);
  draftTimer = setTimeout(saveDraft, 1500);
}

// The strip's one line about the draft. Written straight into the node rather
// than through render(), which queues another save and would loop.
function draftStatus(text, failed = false) {
  S.draftNote = { text, failed };
  const el = document.getElementById('draft-status');
  if (el) { el.textContent = text; el.classList.toggle('warn', failed); }
}

async function saveDraft() {
  clearTimeout(draftTimer); draftTimer = null;
  if (!draftWorthSaving() || S.draftConflict) return;
  try {
    const res = await api('draft', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...draftPayload(), expect_updated_at: S.draftVersion }),
    });
    // Carry the new version forward, or the next save claims a stale one and
    // is refused on a build nobody else touched.
    if (res && res.updated_at) S.draftVersion = res.updated_at;
    draftStatus(`Draft saved ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`);
  } catch (err) {
    // Said, not thrown: the build on screen is still whole, and the next change
    // tries again.
    if (!(err && err.status === 409)) draftStatus('Draft not saved — it will retry on your next change', true);
    // A draft is a convenience, and a failed save must never interrupt the
    // build it is trying to protect — with ONE exception. A 409 means another
    // tab, or something driving the wizard, now owns the draft. Retrying would
    // either fail forever or clobber them, so this stops and says so once.
    // err.detail is the response body; errorDetails() flattens it to strings
    // and would drop the flag this needs.
    if (err && err.status === 409 && err.detail && err.detail.conflict) {
      S.draftConflict = err.detail.current || true;
      render();
    }
  }
}

async function discardDraft() {
  clearTimeout(draftTimer);
  // The row is gone, so the next save must claim no version at all - sending
  // the old one would be refused against a draft that no longer exists.
  S.draftVersion = null;
  S.draftConflict = null;
  try { await api('draft', { method: 'DELETE' }); } catch { /* see above */ }
}

function resumeDraft() {
  const d = S.draftOffer;
  S.draftOffer = null;
  S.home = false;
  // Adopt the version this build was loaded at, so the first save replaces
  // exactly the row it came from and nothing newer.
  S.draftVersion = d.updated_at ?? null;
  // Onto a fresh build, so a key this draft predates takes its default and not
  // whatever the tab last held.
  Object.assign(S, freshBuild(), d.state);
  // A draft saved before BOOK-INGEST-AUDIT.md F82 holds `mos` as one id or as
  // null, and `character_drafts.state` is stored opaquely so nothing migrated
  // it. This is the ONE place a pre-F82 string reaches the wizard - production
  // holds no character with an MOS at all - and normalising here means every
  // site after it can assume the list without testing for the string.
  S.mos = mosList(S.mos);
  S.quiz = validQuiz(S.quiz);
  // `S.system` arrived through Object.assign rather than through pickSystem,
  // which is the only other place it is set - so the game's own skill
  // percentages have to be derived here too (BOOK-INGEST-AUDIT.md F83). A
  // resumed Heroes Unlimited build would otherwise show Palladium's numbers.
  applySkillSystem();
  // The draft stores the class id and the stage separately, so the class is
  // resolved from scratch here — an edited class definition takes effect, and
  // the variant is re-applied on top of it.
  S.rcc = S.classes.find((c) => c.id === d.class_id) || null;
  recompose();
  S.savedId = null;
  // A restored draft starts a history of its own at the step it opens on.
  freshHistory();
  render();
}

// The one destructive action in this file that never asked. sheet.js asked
// three times, campaign.js twice, catalog.js twice; this had none, and it sits
// a few hundred pixels from `Resume this build` in the same .nav row. What it
// destroys includes the rolled attributes, which docs/wizard-and-sheet.md names
// as the exact thing the draft feature exists to protect.
//
// The attributes are named only when there ARE some. A draft abandoned on the
// Class step has nothing rolled yet, and a warning about losing rolls that do
// not exist is the kind of sentence that teaches people to click through.
async function dismissDraft() {
  const d = S.draftOffer;
  const what = d?.class_name || d?.class_id || 'unfinished';
  const rolled = Object.values(d?.state?.attrs || {}).some((v) => v != null);
  if (!(await confirmDialog(`Discard the ${what} build${d?.char_name ? ` for ${d.char_name}` : ''}`
    + `${rolled ? ', including its rolled attributes' : ''}? This cannot be undone.`,
  { okLabel: 'Discard it', cancelLabel: 'Keep it', danger: true }))) return false;
  S.draftOffer = null;
  await discardDraft();
  render();
  return true;
}

// ---------- home (UI-AUDIT F39) ----------
// What the page opens on. It used to open on the wizard's first step, which was
// also the ONLY place a player's characters and a G.M.'s campaigns were listed
// - and a saved draft replaced that step wholesale with a Resume/Discard
// question, so a returning player could not reach a character they had already
// made without first deciding the fate of a build they may only have browsed.
//
// The draft is a card on it now, not a gate in front of it.
//
// THE LISTS MOVED OUT, 2026-09-19. This view carried "Your characters" and
// "Your campaigns", which made the Creator the place you went to do everything
// except create - and left the sheet a dead end when opened without one, and
// the campaign pages reachable mainly from here. The roster is Play's
// (sheet.js) and the campaigns are Campaign's, which both show them when
// opened with nothing named. What is left here is the one job this app has:
// starting a character, and finishing the one already under way.
//
// S.existing is still loaded: the count below links to the roster.
function renderHome() {
  const d = S.draftOffer;
  const building = !d && S.rcc && !S.savedId;
  // A codex link (?class=) that found a draft in the way, or named a class
  // this wizard does not have. Above the draft card, because it is why the
  // page opened.
  const c = S.classOffer;
  const rolledDraft = Object.values(d?.state?.attrs || {}).some((v) => v != null);
  const offer = c && d ? `<div class="panel home-draft">
      <h2>Start a character as ${esc(c.name)}?</h2>
      <p>The codex sent you here to start a character as <b>${esc(c.name)}</b>
         (${esc(c.category === 'rcc' || c.category === 'occ' ? classSlotLabel(c.system, c.category) : c.category || 'class')},
         ${esc(SYSTEM_LABEL[c.system] || c.system || '')}). You also have the unfinished
         ${esc(d.class_name || d.class_id || '')} build below, and there is one draft at a time.</p>
      <div class="nav">
        <button class="btn btn-primary" onclick="startOfferedClass()">Discard that build${
          rolledDraft ? ' and its rolls' : ''} and start as ${esc(c.name)}</button>
        <button class="btn btn-ghost" onclick="keepDraftOverClass()">Keep my build</button>
      </div>
    </div>`
    : S.classMissing ? `<div class="panel"><p class="err small">The link asked for a class called
        “${esc(S.classMissing)}”, and the wizard has no class by that id. It may have been renamed.</p></div>`
    : '';
  let card = '';
  if (d) {
    // D1 stores UTC as "YYYY-MM-DD HH:MM:SS"; shown in the reader's own time.
    const at = d.updated_at ? new Date(/[TZ]/.test(d.updated_at) ? d.updated_at : d.updated_at.replace(' ', 'T') + 'Z') : null;
    const when = at && !Number.isNaN(at.getTime())
      ? at.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'earlier';
    card = `<div class="panel home-draft">
      <h2>Unfinished character</h2>
      <p>${esc(d.char_name || 'Unnamed')} — <b>${esc(d.class_name || d.class_id || 'unknown class')}</b>,
         stopped at step ${d.step + 1} of ${STEPS.length} (${esc(STEPS[d.step] || '?')}).</p>
      <p class="muted small">Last saved ${esc(when)}.</p>
      <div class="nav">
        <button class="btn btn-primary" onclick="resumeDraft()">Resume this build</button>
        <button class="btn btn-ghost" onclick="dismissDraft()">Discard it</button>
      </div>
      <p class="muted small">There is one draft at a time, so starting a new character discards this one.</p>
    </div>`;
  } else if (building) {
    card = `<div class="panel home-draft">
      <h2>Build in progress</h2>
      <p><b>${esc(S.rcc.name)}</b>, on step ${S.step + 1} of ${STEPS.length} (${esc(STEPS[S.step] || '?')}).</p>
      <div class="nav"><button class="btn btn-primary" onclick="continueBuild()">Continue this build</button></div>
    </div>`;
  }

  $('app').innerHTML = `
  ${offer}${card}
  <div class="panel">
    <div class="home-head">
      <h2>Start a character</h2>
      <button type="button" class="btn ${card ? '' : 'btn-primary'}" onclick="newCharacter()">+ New character</button>
    </div>
    <p class="muted">${S.existing.length
      ? `You have <a href="/apps/character-sheet/">${S.existing.length} character${S.existing.length === 1 ? '' : 's'}</a> to play.`
      : `${STEPS.length} steps, and the dice decide most of them.`}</p>
    ${S.isAdmin ? `<h3>Admin</h3>
    <p class="small"><a href="/apps/codex/catalog.html">✏️ Edit catalogs</a>
      <span class="muted">— fix skills, spells, psionics and gear by hand</span></p>` : ''}
  </div>`;
}

// Out of the home view and into a fresh build. A draft on the server, or a build
// already under way in this tab, is discarded first - and asked about, because
// there is one draft at a time and this is the moment it goes.
async function newCharacter() {
  if (S.draftOffer) {
    if (!(await dismissDraft())) return;
  } else if (S.rcc && !S.savedId) {
    if (!(await confirmDialog(`Start a new character? The ${S.rcc.name} build in progress is discarded.`,
      { okLabel: 'Start a new one', cancelLabel: 'Keep this build', danger: true }))) return;
    await discardDraft();
  }
  S.home = false;
  S.savedId = null; S.step = ST.SYSTEM; S.rcc = null; S.charName = ''; S.campaignId = null; S.newCampaign = '';
  resetBuild();
  freshHistory();
  render();
}

function continueBuild() {
  S.home = false;
  render();
}

// Straight to the Race step with the class chosen, in its own system: the
// state a player would reach by picking the system and then the card. The
// Race step lists O.C.C.s beside R.C.C.s (an O.C.C. alone is the human
// character), so either kind lands on the same step.
async function startWithClass(c) {
  S.home = false;
  S.classOffer = null; S.classMissing = null;
  S.savedId = null; S.step = ST.SYSTEM; S.rcc = null; S.charName = ''; S.campaignId = null; S.newCampaign = '';
  resetBuild();
  freshHistory();
  // The build was just reset, so neither asks; both are awaited all the same.
  await pickSystem(c.system);
  await pickClass(c.id);
}

// The draft card's other half when a codex link arrived with a draft on the
// server. The button names what it discards, so it does not ask again.
async function startOfferedClass() {
  const c = S.classOffer;
  if (!c) return;
  S.draftOffer = null;
  await discardDraft();
  await startWithClass(c);
}

function keepDraftOverClass() {
  S.classOffer = null;
  render();
}

// Back to the home view from anywhere. A build under way stays in this tab and
// comes back as "Build in progress". A character just SAVED is finished, so it
// is cleared and the lists are fetched again - they now include it.
function goHome() {
  if (S.savedId) {
    S.savedId = null; S.step = ST.SYSTEM; S.rcc = null; S.charName = ''; S.campaignId = null; S.newCampaign = '';
    resetBuild();
    S.home = true;
    boot(false);
  }
  S.home = true;
  render();
}

// ---------- rendering ----------
// The step number, in its own element. It was always in the label - the
// steps have read "1. System" since the wizard was written - but as text it
// could not be sized or coloured apart from the name. Padded to two digits
// so the tenth step does not shift its column.
const stepNum = (i) => `<span class="n">${String(i + 1).padStart(2, "0")}</span>`;

// A display name for every game in GAME_SYSTEMS (js/class-keys.js), so a saved
// draft or a class renders with a name rather than blank. renderSystem()'s
// picker below offers the same games: S.system feeds the campaign POST, and
// functions/api/character-creator/campaigns.js accepts GAME_SYSTEMS, which the
// CHECK on `campaigns.system` (db/schema.sql) admits. A button for a game that
// endpoint refuses would give the player a system they cannot create a
// campaign in. BOOK-INGEST-AUDIT F73.
const SYSTEM_LABEL = { 'palladium-fantasy': 'Palladium Fantasy', rifts: 'Rifts', nightbane: 'Nightbane', 'heroes-unlimited': 'Heroes Unlimited',
  'dead-reign': 'Dead Reign', splicers: 'Splicers', 'beyond-the-supernatural': 'Beyond the Supernatural',
  'ninjas-and-superspies': 'Ninjas & Superspies' };

// What the character is so far, under the rail. Every value is read from S
// at render - nothing is stored for this - and every settled one is a button
// back to the step that set it. A value not yet decided is left out rather
// than shown empty: the strip is what you HAVE answered.
function summaryItems() {
  const out = [];
  const add = (k, v, step) => {
    if (v == null || v === '') return;
    const inner = `<span class="ws-k">${esc(k)}</span><span class="ws-v">${esc(String(v))}</span>`;
    out.push(step != null && step < S.step
      ? `<button type="button" class="ws" onclick="goStep(${step})">${inner}</button>`
      : `<span class="ws">${inner}</span>`);
  };

  add('System', SYSTEM_LABEL[S.system] || S.system, ST.SYSTEM);
  add('Class', S.cls?.name, ST.RACE);

  // Attribute total is derived here, not stored - there is no such field.
  const attrs = S.attrs || {};
  const rolled = ATTRS.filter((a) => typeof attrs[a] === 'number');
  if (rolled.length) add('Attributes', rolled.reduce((n, a) => n + attrs[a], 0), ST.ATTRIBUTES);

  // Guarded on S.cls: skillsAtLevelOne() reads S.cls.skills directly and
  // throws before a class is chosen, which is every render of step 1. The
  // strip is the one thing drawn on EVERY step, so anything it calls has to
  // survive the empty state.
  if (S.cls) {
    const skills = skillsAtLevelOne();
    if (Array.isArray(skills) && skills.length) add('Skills', skills.length, ST.SKILLS);
  }

  // Gold in Palladium, credits in Rifts - the label is the system's.
  if (S.bio && S.bio.money) add(rules.currencyLabel(S.system), S.bio.money, ST.EQUIPMENT);

  return out;
}
function renderStepper() {
  // The home view is not a step, so it gets no rail - and no sticky bar either.
  // Emptying the rail alone left the bar's own padding and border standing: a
  // blank band ~100px tall under the header, visible in the first screenshot
  // and in no measurement taken before it.
  const bar = document.querySelector('.wizard-sticky');
  if (bar) bar.style.display = S.home ? 'none' : '';
  if (S.home) { $('stepper').innerHTML = ''; sticky.sizeSticky(); return; }
  const steps = STEPS.map((name, i) => {
    // A step that does not apply is shown greyed rather than removed: the
    // numbering stays stable between characters, and "there is no occupation
    // step for this one" is information.
    if (!stepApplies(i)) return `<span class="st na" title="Does not apply to this character">${stepNum(i)}${name}</span>`;
    const cls = i === S.step ? 'st cur' : i < S.step ? 'st done' : 'st';
    // Only a completed step is clickable, so only a completed step is a button.
    // The rest stay spans: a focusable control that does nothing when you press
    // it is worse than plain text, and the stepper is a summary, not a menu.
    if (i < S.step) return `<button type="button" class="${cls}" onclick="goStep(${i})">${stepNum(i)}${name}</button>`;
    // A step already visited is a button too, so going back to fix one thing
    // is not a walk forward through every Next. Only while every step on the
    // way would let you leave it, the current one included: the same walk
    // Forward takes (forwardStop()), so the rail cannot pass a step whose
    // Next button is refusing, and a step it cannot reach stays a span.
    if (i > S.step && i <= (S.maxStep ?? 0) && forwardStop(i) === i) {
      return `<button type="button" class="st seen" onclick="goStep(${i})">${stepNum(i)}${name}</button>`;
    }
    // Which step you are on is otherwise carried in colour alone — ten pills
    // that read identically to anything not looking at them.
    const cur = i === S.step ? ' aria-current="step"' : '';
    return `<span class="${cls}"${cur}>${stepNum(i)}${name}</span>`;
  }).join('');
  // Why a step is greyed used to live only in a title=, which is a pointer
  // affordance: at phone and tablet width there was no way to find out at all,
  // and no legend anywhere on the page. The title stays for the mouse. The
  // sentence now sits in the summary strip rather than in a paragraph of its
  // own - same words, in the place a reader already looks to see what is
  // settled, and it survives the labels disappearing on a phone.
  const na = STEPS.map((name, i) => [i, name]).filter(([i]) => !stepApplies(i));
  const phrase = (xs) => (xs.length < 2 ? xs[0] : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
  const naNote = !na.length || !S.rcc ? '' : `<p class="ws-note">
    ${na.length === 1 ? 'Step' : 'Steps'} ${phrase(na.map(([i, name]) => `${i + 1} (${name})`))}
    ${na.length === 1 ? 'does' : 'do'} not apply to this character.</p>`;
  // Rendered here because it is the one element every step draws, and a
  // warning that autosave has stopped must not depend on which step you are
  // on. It rides in the strip for the same reason, which is now sticky - so
  // it stays on screen instead of scrolling away with the rail.
  const c = S.draftConflict;
  const notice = !c ? '' : `<p class="ws-note warn err">
    Autosave stopped: this draft was taken over somewhere else${
      c !== true && c.class_name ? ` (now ${esc(c.class_name)}, step ${c.step + 1})` : ''}.
    Your work here is safe on screen — finish and save, or reload to take theirs.
  </p>`;
  // Whether the build has reached the server, in the one place drawn on every
  // step. Empty until the first save, so it never claims one that did not happen.
  const saved = S.draftNote && draftWorthSaving()
    ? `<span class="ws ws-draft${S.draftNote.failed ? ' warn' : ''}" id="draft-status" role="status">${esc(S.draftNote.text)}</span>`
    : (draftWorthSaving() ? '<span class="ws ws-draft" id="draft-status" role="status"></span>' : '');
  const summary = summaryItems().join('') + saved + naNote + notice;
  $('stepper').innerHTML = `<div class="step-rail">${steps}</div>`
    + (summary ? `<div class="wiz-summary">${summary}</div>` : '');
  // The rail sticks under .header, so it needs the header's measured height.
  // Called on every render because .header wraps at narrow widths and the
  // wizard re-renders on every step; js/sticky.js also re-measures on resize.
  sticky.sizeSticky();
}

// ---------- keyboard focus across a redraw ----------
// Every step renderer replaces #app whole and the rail replaces #stepper, so a
// control whose own change calls render() was destroyed while it had focus and
// a keyboard user was dropped onto the body: a manual attribute left by Tab, a
// method or starting-level select, a skill checkbox toggled by Space. render()
// now notes the focused control by a key before the redraw and focuses the
// control carrying the same key after it, caret and all.
//
// The key is the control's id where it has one. Most have none, so otherwise it
// is the control's own markup: its tag and the attributes that say what it is
// (an inline handler names its attribute, its skill or its level), without the
// ones that say what state it is in, plus its place among the controls sharing
// them. No template had to learn an id, and a control added later is covered
// without anyone remembering to.
//
// A Tab that changed a field redraws the step UNDER the Tab. Measured in
// headless Chrome, 2026-10-19: `change` fires with focus already off the field
// and no focusout yet, then Chrome finds the control it was moving to gone and
// leaves focus on the body. So where the Tab was going is read from its
// keydown, and focus goes to the control after the one left in the redrawn
// page (before it, for Shift+Tab).
//
// Only on the view it was noted on: a step change (Next, the rail, Back), the
// home view and a saved character put focus where they always did. Never
// scrolls. The filter boxes are restored here too; Picker.wire, which the
// sheet still relies on, leaves alone a box that already has focus back.
const FOCUS_ROOTS = ['app', 'stepper'];
// State, not identity: these change when the control is used.
const FOCUS_STATE_ATTRS = new Set(['value', 'checked', 'selected', 'disabled', 'class', 'style', 'title',
  'aria-pressed', 'aria-expanded', 'aria-checked', 'aria-current', 'aria-invalid', 'aria-describedby']);
const TABBABLE = 'a[href], button, input, select, textarea, summary, [tabindex]';
let focusView = null;
let tabbing = null;
document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Tab') return;
  tabbing = { from: ev.target, back: ev.shiftKey };
  // The move, and any change and redraw it causes, run before this does.
  setTimeout(() => { tabbing = null; }, 0);
}, true);

const inFocusRoot = (el) => !!el && FOCUS_ROOTS.some((id) => { const r = $(id); return !!r && r !== el && r.contains(el); });
function focusSig(el) {
  const own = [...el.attributes]
    .filter((a) => !FOCUS_STATE_ATTRS.has(a.name) || (a.name === 'value' && /^(radio|checkbox)$/.test(el.type)))
    .map((a) => `${a.name}=${a.value}`).sort();
  return `${el.tagName}|${own.join('|')}`;
}
function focusKey(el) {
  if (el.id) return { id: el.id };
  const root = FOCUS_ROOTS.find((id) => $(id)?.contains(el));
  const sig = focusSig(el);
  const n = [...$(root).getElementsByTagName(el.tagName)].filter((e) => focusSig(e) === sig).indexOf(el);
  return { root, tag: el.tagName, sig, n };
}
function byFocusKey(k) {
  if (k.id) return document.getElementById(k.id);
  return [...($(k.root)?.getElementsByTagName(k.tag) || [])].filter((e) => focusSig(e) === k.sig)[k.n] || null;
}
// The control a Tab from `from` reaches: document order, positive tabindex not
// modelled (the app sets none), and a radio group is one stop, its checked one.
function nextTabbable(from, dir) {
  const all = [...document.querySelectorAll(TABBABLE)].filter((e) => e === from
    || (e.tabIndex >= 0 && !e.disabled && e.type !== 'hidden' && !e.closest('[inert]') && e.getClientRects().length));
  const at = all.indexOf(from);
  if (at === -1) return null;
  for (let i = at + dir; i >= 0 && i < all.length; i += dir) {
    const e = all[i];
    if (e.type === 'radio' && e.name) {
      if (e.name === from.name) continue;
      const group = all.filter((x) => x.type === 'radio' && x.name === e.name);
      if (!e.checked && group.some((x) => x.checked)) continue;
    }
    return e;
  }
  return null;
}
function holdFocus() {
  const view = S.home ? 'home' : S.savedId ? `saved ${S.savedId}` : `step ${S.step}`;
  const same = view === focusView;
  focusView = view;
  if (!same) return null;
  const act = document.activeElement;
  // A Tab whose change is redrawing the step: focus has left the field already.
  if (tabbing && inFocusRoot(tabbing.from) && (act === tabbing.from || !inFocusRoot(act))) {
    return { view, key: focusKey(tabbing.from), step: tabbing.back ? -1 : 1 };
  }
  if (!inFocusRoot(act)) return null;
  let range = null;
  try {
    if (typeof act.selectionStart === 'number') range = [act.selectionStart, act.selectionEnd, act.selectionDirection];
  } catch { /* a type with no caret */ }
  return { view, key: focusKey(act), range };
}
function restoreFocus(held) {
  // Called on the wizard path only, after render() may have moved off a step
  // that does not apply.
  const view = `step ${S.step}`;
  focusView = view;
  if (!held || held.view !== view) return;
  let el = byFocusKey(held.key);
  if (el && held.step) el = nextTabbable(el, held.step);
  if (!el || el === document.activeElement) return;
  el.focus({ preventScroll: true });
  if (held.range && document.activeElement === el) {
    try { el.setSelectionRange(...held.range); } catch { /* a type with no caret */ }
  }
}

function render() {
  const held = holdFocus();
  // The draft offer is a card on the home view now (UI-AUDIT F39); nothing
  // reaches a wizard step while one is pending, because the only ways out of
  // home are Resume, which clears it, and New character, which discards it.
  if (S.home) { renderStepper(); return renderHome(); }
  if (S.savedId) { renderStepper(); return renderSaved(); }
  // Reached by any path that does not go through goStep — a resumed draft, or
  // an ability dropped on a step that made the next one moot.
  if (!stepApplies(S.step)) S.step = seekStep(S.step, 1);
  S.maxStep = Math.max(S.maxStep ?? 0, S.step);
  renderStepper();
  rollForStep(S.step);
  [renderSystem, renderRace, renderAttributes, renderOccupation, renderMorphus, renderSkills,
   renderMartialArts, renderBioE, renderEquipment, renderPowers, renderAdvancement, renderPurchases,
   renderDetails, renderReview][S.step]();
  wirePickers();
  stepHistory();
  queueDraftSave();
  stepHeading();
  restoreFocus(held);
}

// ---------- the browser's Back button ----------
// Each visit to a step is an entry in the browser's history, so Back returns to
// the step visited before this one and Forward to the one after - visits, not
// step numbers: from step 2, a rail jump to step 5 and then Back shows step 2.
// Until this, the wizard kept no history at all and Back left the page from
// whichever step it was on.
//
// Recorded here, at the end of render(), rather than in each caller, because
// a step is entered from more places than goStep(): pickSystem() moves to the
// Race step itself, and render() skips a step that does not apply. Every
// render compares the step it drew with the entry the browser is on and pushes
// only when they differ, so a re-render on the same step (a roll, a pick, a
// keystroke in a filter) adds nothing.
//
// The step is kept in `history.state` and nowhere else - the address never
// gains a hash or a query (Nate, 2026-10-12). `wizBuild` says which build the
// entry belongs to: the first render of a new build, a resumed draft or a build
// started after a reload REPLACES the entry it lands on instead of pushing, so
// its history starts at the step it opens on.
//
// `wizPos` is the entry's place in the tab's history, so a popstate can tell
// Back from Forward. It is needed because entries outlive the build that wrote
// them: Chrome keeps a page's pushed entries across a reload, and a second
// build in the same tab sits after the first one's. Such an entry is not a step
// of this build, and is passed over in the direction travelled, so Back on the
// first step of a build still leaves the page through the beforeunload prompt
// below, exactly as before. Measured 2026-10-19 in headless Chrome: without
// that, Back after a reload walked into the old build's steps.
let histBuild = '';
// Where the tab is, for an entry that carries no position yet: the Navigation
// API knows; without it, a page is usually opened on the tab's newest entry.
// A reload keeps the entry's state, position included.
const tabIndex = () => {
  const i = globalThis.navigation?.currentEntry?.index;
  return Number.isInteger(i) && i >= 0 ? i : history.length - 1;
};
const entryPos = (st) => (Number.isInteger(st?.wizPos) ? st.wizPos : tabIndex());
let histPos = entryPos(history.state);
let histRestoring = false;
function freshHistory() { histBuild = Math.random().toString(36).slice(2); }
freshHistory();

function stepHistory() {
  const at = history.state;
  if (at?.wizBuild === histBuild && at.wizStep === S.step) return;
  const here = entryPos(at);
  // A Back or Forward never adds an entry: it rewrites the one it landed on
  // when what it shows differs from what that entry named.
  if (histRestoring || at?.wizBuild !== histBuild) {
    histPos = here;
    history.replaceState({ wizStep: S.step, wizBuild: histBuild, wizPos: histPos }, '');
  } else {
    histPos = here + 1;
    history.pushState({ wizStep: S.step, wizBuild: histBuild, wizPos: histPos }, '');
  }
}

// Where Back or Forward may land: the step an entry names, unless the build can
// no longer reach it. Never above the furthest step reached (a class or system
// change since lowers that), never past a step whose own Next button would
// refuse to be left - forwardStop(), the walk the rail's forward jump takes
// too - and never on a step that does not apply. Going down is never gated,
// as it is not on the rail.
function reachableStep(want) {
  let i = forwardStop(Math.min(Math.max(Number(want) || 0, 0), S.maxStep ?? 0, STEPS.length - 1));
  while (i > 0 && !stepApplies(i)) i--;
  return i;
}

// How far forward from the current step a move toward `to` gets: the first
// applicable step on the way, the current one included, whose own Next button
// refuses to be left (stepBlocker()), or `to` itself when none does. Forward
// and the rail both ask this, so neither can pass a step the other stops at.
function forwardStop(to) {
  for (let k = S.step; k < to; k++) {
    if (stepApplies(k) && stepBlocker(k)) return k;
  }
  return to;
}

// Back and Forward change which step is shown, and nothing else: a class or a
// system chosen since stays chosen.
window.addEventListener('popstate', (ev) => {
  const want = ev.state?.wizStep;
  const pos = ev.state?.wizPos;
  // Not the wizard's entry at all - an in-page link's - so nothing to show.
  if (want == null || !Number.isInteger(pos)) return;
  const dir = Math.sign(pos - histPos);
  histPos = pos;
  // Another build's entry, or any entry while the home view or a saved
  // character is showing, which are not wizard steps: carry on past it the way
  // the button was going. A run of them is crossed one hop at a time, and going
  // Back past the first leaves the page as it always did.
  if (ev.state.wizBuild !== histBuild || S.home || S.savedId) {
    if (dir) history.go(dir);
    return;
  }
  histRestoring = true;
  const was = S.step;
  try {
    S.step = reachableStep(want);
    render();
  } finally {
    histRestoring = false;
  }
  if (S.step !== was) announceStep();
});

// EVERY ROLL A STEP MAKES BY BEING SHOWN, in one place, made before the step
// is drawn. Five step renderers used to make these themselves, part-way
// through building their markup: a function called render that changed what
// it was rendering. Nothing about WHEN a roll happens has moved - each is
// still made on arriving at the step that first shows it, each is still lazy
// and idempotent, and this is still called on every render, because a pool
// cleared while the player stands on the step (an attribute re-rolled from
// Review, say) has to be there again before it is drawn. What moved is that a
// step renderer now only reads.
//
// After renderStepper(), not before, which is where the renderers ran: the
// rail is drawn from the state as it was.
function rollForStep(step) {
  if (step === ST.MORPHUS) {
    // The form's own dice. The pools are wanted by the running preview, which
    // is drawn only once the tables have loaded.
    const form = ensureMorphusForm();
    if (form && S.traitTables && !S.pools) computePools();
  }
  // A Splicer's constructs, rolled with the pools, brought to the starting
  // level, and their ledgers re-spent from the purchase record
  // (js/bio-e-builder.js withSpending: a re-roll keeps the record and rolls the
  // ledger afresh). Advancement spends the levels after creation, so it
  // settles them too.
  if (step === ST.BIO_E) settleBioESpending();
  // Fixed gear lands, dice quantities are rolled, the choices are re-derived.
  if (step === ST.EQUIPMENT) { initEquipment(); settleStartingMoney(); }
  if (step === ST.ADVANCEMENT) {
    rollAdvancement();
    if (stepApplies(ST.BIO_E)) settleBioESpending();
  }
  // Money is rolled with the pools, and Details is the first place it shows.
  if (step === ST.DETAILS && !S.pools) computePools();
  // Purchases too: what a class sells for is the whole P.P.E. roll, levels included.
  if (step === ST.REVIEW || step === ST.PURCHASES) {
    if (!S.pools) computePools();
    if (S.level > 1) rollAdvancement();
  }
}

// Filter inputs are re-created by every render, so their listeners are re-bound
// here rather than delegated. The caret mid-keystroke is put back by render()
// itself now (restoreFocus), as for every other control on the step.
function wirePickers() {
  const only = (rows) => (rows.length === 1 ? rows[0] : null);

  Picker.wire('cat-filter', {
    onInput: (v) => { S.gearFilter = v; render(); },
    lone: only(Picker.filter(gearOnOffer(), S.gearFilter)),
    onEnter: (item) => {
      S.equipment.push({ item_id: item.id, name: item.name, qty: 1, source: 'catalog' });
      S.gearFilter = '';
      render();
    },
  });

  // One filter per Skills-step pick group (UI-AUDIT F43), keyed by the group's
  // index in the class's occ_skills.
  for (const el of document.querySelectorAll('[id^="grp-filter-"]')) {
    const gi = +el.id.slice('grp-filter-'.length);
    Picker.wire(el.id, { onInput: (v) => { groupUi(gi, 'filter', v, true); } });
  }

  for (const [id, key] of [['class-filter', 'classFilter'],
    ['related-filter', 'relatedFilter'], ['secondary-filter', 'secondaryFilter'],
    ['spell-filter', 'spellFilter'], ['psi-filter', 'psiFilter']]) {
    Picker.wire(id, { onInput: (v) => { S[key] = v; render(); } });
  }

  // The SPLIT-GROUP pickers number their filter boxes - `psi-filter-0`,
  // `spell-filter-1` - and the exact-id loop above has never matched one, so
  // every class whose book splits its starting picks has rendered a filter box
  // that does nothing. `Picker.wire` returns silently when the element is
  // absent, which is why nothing ever said so. One filter per KIND, not per
  // group, because the pool each group draws from is already disjoint: typing
  // in one box filters every group of that kind, which is what a single
  // `S.psiFilter` meant all along.
  for (const [prefix, key] of [['spell-filter-', 'spellFilter'],
    ['psi-filter-', 'psiFilter'], ['super-filter-', 'superFilter'],
    ['talent-filter-', 'talentFilter']]) {
    for (const el of document.querySelectorAll(`[id^="${prefix}"]`)) {
      Picker.wire(el.id, { onInput: (v) => { S[key] = v; render(); } });
    }
  }
}

// Fold, open or filter one Skills-step pick group (UI-AUDIT F43); `gi` is the
// group's index, or 'occ' for the automatic skills.
function groupUi(gi, key, val) {
  S.groupUi ||= {};
  const ui = S.groupUi[gi] || (S.groupUi[gi] = { open: false, all: false, filter: '' });
  ui[key] = val;
  render();
}

// The Next and Back buttons and the step rail all come through here, and the
// render records the visit as a browser history entry (stepHistory()).
function goStep(i) {
  if (!stepApplies(i)) return;
  const moved = i !== S.step;
  S.step = i; render();
  // A new step starts at its top; the last one may have been left mid-list.
  if (moved && typeof window.scrollTo === 'function') window.scrollTo(0, 0);
  if (moved) announceStep();
}

// A step change used to leave focus on the Next, Back or rail button that had
// just been drawn over, so a keyboard user landed on <body> and a screen reader
// said nothing about the new step (creator retro row 18, 2026-10-27). Focus goes
// to the step's own heading, which carries the shared [tabindex] focus ring, and
// one polite live region speaks the step's name. A redraw on the same step never
// comes here: render()'s restoreFocus() keeps that case as it was.
function announceStep() {
  const live = $('step-live');
  if (live) live.textContent = `Step ${S.step + 1} of ${STEPS.length}: ${STEPS[S.step]}`;
  stepHeading()?.focus({ preventScroll: true });
}
// The step's heading, made focusable. render() calls this on every wizard draw,
// before restoreFocus(), so a same-step redraw while the heading holds focus
// finds the same heading (tabindex and all) and keeps focus on it.
function stepHeading() {
  const h = $('app')?.querySelector('h2');
  if (h) h.setAttribute('tabindex', '-1');
  return h || null;
}

// Why the step's own Next button is disabled, or ''. The same sentences those
// buttons print, and forwardStop() asks it of every step between the current
// one and the target, so a forward jump on the rail cannot pass a step its
// button would not.
function stepBlocker(i) {
  if (i === ST.SYSTEM) return S.system ? '' : 'Choose a game system.';
  if (i === ST.RACE) return S.rcc ? classBlocker() : 'Pick a class.';
  // The step's own gate, not a second reading of it. This used to restate the
  // rule and read `S.cls.requirements.attributes`, a key no class has, so the
  // rail walked past an unmet minimum and an overspent point-buy pool.
  if (i === ST.ATTRIBUTES) return attributesBlocker().why;
  if (i === ST.MORPHUS) return morphusBlocker() || '';
  if (i === ST.EQUIPMENT) return gearChoicesOutstanding().length ? 'Gear still to choose.' : cyberBlocker();
  // The Occupation step's own gate (F125): without this the rail's forward
  // jump walked past a pick the step's Next button refuses to leave owed.
  if (i === ST.OCCUPATION) return occBlocker();
  // A stage's O.C.C. skill penalty asks which skills escape it, and the save
  // refuses a different number (`occ_penalty_exempt`).
  if (i === ST.SKILLS) return penaltyBlocker() || namedProgramBlocker();
  if (i === ST.MARTIAL_ARTS) return martialBlocker();
  if (i === ST.BIO_E) return bioEBlocker();
  if (i === ST.PURCHASES) return purchasesBlocker();
  return '';
}

// What stops the Attributes step being left: the attributes still to set, the
// class minimums not met, whether point-buy is overspent, and the sentence the
// Next button prints for the first of them. renderAttributes() and the rail's
// stepBlocker() both read this, so the two cannot disagree.
//
// An absent attribute is not "still to roll" - it is never going to have a
// value, and counting it would leave the step permanently unable to continue.
// It stays in `unmet` when an occupation requires it, which is the fail-closed
// half: a machine person cannot take a class that needs a P.E.
function attributesBlocker() {
  const reqs = S.cls?.attribute_requirements || {};
  const unmet = Object.entries(reqs).filter(([k, min]) => (S.attrs[k] ?? -1) < min);
  const missing = ATTRS.filter((a) => !attrAbsent(a) && S.attrs[a] == null);
  const over = pbSpent() > PB_POOL;
  const why = missing.length ? `Still to roll or enter: ${missing.join(', ')}.`
    : unmet.length ? `Class minimum not met: ${unmet.map(([k, v]) => `${k} ${v}+`).join(', ')}.`
    : over ? 'Point-buy pool overspent — free up points to continue.'
    : '';
  return { missing, unmet, over, why };
}

// Not every step applies to every character. The Occupation step is the first
// one that does not: an O.C.C. taken as the primary class IS the occupation,
// and offering to pair it with a second one is a question with no answer.
//
// A predicate rather than a hard-coded skip, because the next conditional step
// (starting above level 1) plugs in here and the navigation stops caring.
function stepApplies(i) {
  // Nothing to advance through for a character that starts where everyone
  // starts, which is the overwhelmingly common case.
  if (i === ST.ADVANCEMENT) return S.level > 1;
  // A class with a second body whose traits come off the Morphus tables - and
  // the COMPOSED class, so a form an occupation brings counts too.
  if (i === ST.MORPHUS) return !!morphusForm();
  // A class that studies a martial art form (N&S p47), the composed one, so a
  // form an occupation brings counts too.
  if (i === ST.MARTIAL_ARTS) return !!classForms(S.cls);
  // A Splicer that grows a construct (Splicers pp.143-164): the composed
  // class's `bio_e_pools`, so a construct an occupation brings counts too.
  if (i === ST.BIO_E) return !!S.cls && bioESlots(S.cls, S.level || 1).length > 0;
  // A class that sells for P.P.E. (`ppe_purchases`, BTS pp.50-74): the composed
  // class again, so a price list an occupation brings counts too.
  if (i === ST.PURCHASES) return ppePurchaseOptions(S.cls).length > 0;
  if (i !== ST.OCCUPATION) return true;
  if (!S.rcc) return true;
  // An ability that names practitioners claims the step whatever the category.
  if (abilityOccOptions(S.rcc, S.abilities)) return true;
  // A class that takes no occupation (`takes_occ: false`, BTS p.27's Arcanist):
  // the step is skipped, as it is for an O.C.C. played alone.
  if (S.rcc.takes_occ === false) return false;
  return S.rcc.category === 'rcc'
    && S.classes.some((c) => c.system === S.system && c.category === 'occ');
}

// The next or previous step that applies, so a skipped one is never landed on
// from either direction.
function seekStep(from, dir) {
  let i = from + dir;
  while (i > 0 && i < STEPS.length && !stepApplies(i)) i += dir;
  return Math.min(Math.max(i, 0), STEPS.length - 1);
}
function nextStep() { goStep(seekStep(S.step, 1)); }
function prevStep() { goStep(seekStep(S.step, -1)); }

// The System step
function renderSystem() {
  $('app').innerHTML = `
  <div class="panel">
    <h2>Choose a game system</h2>
    <div class="grid">
      <button type="button" class="pick ${S.system === 'palladium-fantasy' ? 'sel' : ''}" onclick="pickSystem('palladium-fantasy')">
        <span class="pick-title">⚔️ Palladium Fantasy</span><span class="pick-blurb muted">Swords, sorcery, and the Old Kingdom.</span>
      </button>
      <button type="button" class="pick ${S.system === 'rifts' ? 'sel' : ''}" onclick="pickSystem('rifts')">
        <span class="pick-title">☢️ Rifts</span><span class="pick-blurb muted">Mega-damage, magic, and machines on post-apocalyptic Earth.</span>
      </button>
      <button type="button" class="pick ${S.system === 'heroes-unlimited' ? 'sel' : ''}" onclick="pickSystem('heroes-unlimited')">
        <span class="pick-title">⚡ Heroes Unlimited</span><span class="pick-blurb muted">Super abilities, hardware and magic in the modern world.</span>
      </button>
      <button type="button" class="pick ${S.system === 'nightbane' ? 'sel' : ''}" onclick="pickSystem('nightbane')">
        <span class="pick-title">☾ Nightbane</span><span class="pick-blurb muted">The Nightlands, and what wears a human face.</span>
      </button>
      <button type="button" class="pick ${S.system === 'dead-reign' ? 'sel' : ''}" onclick="pickSystem('dead-reign')">
        <span class="pick-title">🧟 Dead Reign</span><span class="pick-blurb muted">Survivors and scavengers after the dead rose.</span>
      </button>
      <button type="button" class="pick ${S.system === 'splicers' ? 'sel' : ''}" onclick="pickSystem('splicers')">
        <span class="pick-title">🧬 Splicers</span><span class="pick-blurb muted">Living armour and bio-weapons against the machines.</span>
      </button>
      <button type="button" class="pick ${S.system === 'beyond-the-supernatural' ? 'sel' : ''}" onclick="pickSystem('beyond-the-supernatural')">
        <span class="pick-title">👁 Beyond the Supernatural</span><span class="pick-blurb muted">Psychics and investigators against what hides in the dark.</span>
      </button>
      <button type="button" class="pick ${S.system === 'ninjas-and-superspies' ? 'sel' : ''}" onclick="pickSystem('ninjas-and-superspies')">
        <span class="pick-title">🥋 Ninjas &amp; Superspies</span><span class="pick-blurb muted">Martial arts, gadgets and espionage.</span>
      </button>
    </div>
  </div>`;
  // The character and campaign lists that sat here moved to the home view
  // (UI-AUDIT F39), where they no longer disappear behind a draft. Each still
  // gets a line of its own, for the reason these rows first did - UI-AUDIT F9.
}
// True once something that cannot be reproduced has been rolled or chosen.
function buildHasWork() {
  return Object.values(S.attrs || {}).some((v) => typeof v === 'number')
    || (S.related || []).length > 0 || (S.secondary || []).length > 0;
}
async function confirmReset(what) {
  return !buildHasWork()
    || confirmDialog(`Changing the ${what} clears the attributes, skills and gear chosen so far. Change it?`,
      { okLabel: `Change the ${what}`, cancelLabel: 'Keep my build', danger: true });
}

async function pickSystem(sys) {
  if (S.system !== sys) {
    if (!(await confirmReset('game system'))) return;
    S.rcc = null; S.quiz = [null, null, null]; S.classTagFilter = []; S.occTagFilter = [];
    resetBuild();
  }
  S.system = sys;
  // This game's own skill percentages, if it prints any (F83).
  applySkillSystem();
  S.step = ST.RACE; render(); announceStep();
}
function resetBuild() {
  // Every key of the build and everything derived from it, at its fresh value.
  // The list is js/wizard-state.js's, so a pick the wizard learns to hold is
  // cleared here without being named here - Talent picks were not, and carried
  // into the next character.
  Object.assign(S, freshBuild());
  occRoll = null;
}

// The Race step (browse | guided)
//
// The R.C.C. comes first and gets the step to itself. The list still holds
// every class for the system, because an O.C.C. taken alone is a human
// character and always was; what changed is that a racial class is now read
// before it is chosen rather than a step after.
function renderRace() {
  const list = S.classes.filter((c) => c.system === S.system);
  const mode = S.classMode;
  let inner;
  if (!list.length) {
    // A game the picker offers before any of its books is imported. "Nothing
    // matches that filter" was wrong here, with no filter typed, and a quiz
    // over no classes asks three questions to rank nothing.
    inner = `<p class="muted small race-empty">No ${esc(SYSTEM_LABEL[S.system] || S.system)} classes are in the catalog yet.</p>`;
  } else if (mode === 'browse') {
    // The longest list in the application was the one picker without a filter:
    // 120 cards for Rifts, and the primary button twelve screens below them at
    // desktop, thirty-one at phone. Same input, same `N of M` count and the same
    // name/category/source-book matching as the Skills step — a class here is a
    // catalog row like any other. The selected card can be filtered out of the
    // grid; classDetail() below still renders it, so the choice is never hidden.
    // Tag chips narrow it further, every pressed chip at once (AND), the way
    // extra words narrow the text filter.
    const texted = Picker.filter(list, S.classFilter);
    const matches = texted.filter((c) => hasAllTags(c, S.classTagFilter));
    inner = Picker.inputHtml({ id: 'class-filter', value: S.classFilter,
      placeholder: 'Filter classes…', shown: matches.length, total: list.length });
    inner += tagChips(texted, S.classTagFilter, 'class');
    inner += matches.length
      ? classGroups(matches).map(([label, note, rows]) =>
        `<div class="pick-group over-grid">${esc(label)} <span class="muted small">&mdash; ${esc(note)}</span><span class="pick-group-n">${rows.length}</span></div>
       <div class="grid">` + rows.map((c) => classCard(c)).join('') + `</div>`).join('')
      : '<p class="muted small">Nothing matches that filter.</p>';
  } else {
    const answered = S.quiz.every((a) => a);
    inner = QUIZ.map((q, i) => `
      <h3>${i + 1}. ${q.q}</h3>
      <div class="rowline">` + q.opts.map(([val, label]) =>
        `<button class="btn btn-sm ${S.quiz[i] === val ? '' : 'btn-ghost'}" aria-pressed="${S.quiz[i] === val}" onclick="quizPick(${i},'${val}')">${label}</button>`).join('') + `</div>`).join('');
    if (answered) {
      // A shortlist that held the entire catalogue, a third of it scoring zero,
      // was longer than the browse list it exists to replace. The ranking and
      // the badges are the useful half and are untouched; what changed is that
      // a class matching NONE of the three answers is no longer printed in full
      // beside the ones that match all three. It is still reachable — the
      // guided mode is a suggestion, not a filter, and hiding a class outright
      // would make it one.
      const ranked = list.map((c) => [quizScore(c), c]).sort((x, y) => y[0] - x[0]);
      const hits = ranked.filter(([score]) => score > 0);
      const misses = ranked.filter(([score]) => score === 0);
      inner += `<h3>Your shortlist</h3>`;
      inner += hits.length
        ? `<div class="grid">` + hits.map(([score, c]) => classCard(c, score)).join('') + `</div>`
        : `<p class="muted small">Nothing scored above zero on those three answers — the whole list is below.</p>`;
      if (misses.length) {
        inner += `<details style="margin-top:16px">
          <summary class="muted small" style="cursor:pointer">Show the ${misses.length} that match nothing</summary>
          <div class="grid" style="margin-top:10px">`
          + misses.map(([score, c]) => classCard(c, score)).join('') + `</div></details>`;
      }
    } else {
      inner += `<p class="muted" style="margin-top:12px">Answer all three to see your shortlist.</p>`;
    }
  }
  // Computed once: the sentence and the disabled state come from the same call.
  const blocker = classBlocker();
  $('app').innerHTML = `
  <div class="panel">
    <h2>Pick your class <span class="muted small">(${esc(S.system)})</span></h2>
    <div class="toggle">
      <button class="${mode === 'browse' ? 'on' : ''}" onclick="classMode('browse')">Browse all</button>
      <button class="${mode === 'guided' ? 'on' : ''}" onclick="classMode('guided')">Help me choose</button>
    </div>
    ${inner}
    ${S.rcc ? classDetail(S.rcc) : ''}
    ${variantPicker()}
    ${raceBriefing()}
    ${abilityPicker()}
    ${S.rcc && !stepApplies(ST.OCCUPATION) ? sdcBackgroundPicker() : ''}
  </div>
  <div class="nav"><button class="btn btn-ghost" onclick="goStep(ST.SYSTEM)">&larr; Back</button>
  ${S.rcc && blocker ? `<span class="nav-why">${esc(blocker)}</span>` : ''}
  <button class="btn btn-primary" ${blocker ? 'disabled' : ''} onclick="confirmRace()">Confirm and roll &rarr;</button></div>`;
}

// What the race actually grants, in mechanical terms, BEFORE committing to it.
//
// The picker used to hand a player a Chiang-Ku Dragon off a card and a lore
// paragraph: the attribute dice, the pools, the psionics and the fixed skills
// were all first seen a step later, after the choice had been made and the
// dice were already rolling. This is the briefing that was missing.
//
// Reads the variant-resolved class, because a hatchling and an adult are
// different sets of dice and showing the base would be showing neither.
function raceBriefing() {
  if (!S.rcc) return '';
  const c = applyVariant(S.rcc, S.variant);
  const tag = (label, v) => `<span class="tag">${esc(label)} ${esc(String(v))}</span>`;

  const dice = ATTRS.filter((a) => c.attribute_dice?.[a]).map((a) => tag(a, c.attribute_dice[a])).join(' ');
  const pools = [['H.P.', c.hit_points_base], ['S.D.C.', c.sdc_base], ['M.D.C.', c.mdc_base],
                 ['P.P.E.', c.ppe_base], ['I.S.P.', ispFormulaText(c.psionics)]]
    .filter(([, v]) => v != null).map(([k, v]) => tag(k, v)).join(' ');

  const b = c.bonuses || {};
  // A dice bonus may be a reduction ("-1d6", F119), which takes no plus sign.
  const plus = (v) => (typeof v === 'number' && v > 0 ? '+' : '')
    + [v].flat().map((x, i) => (i > 0 && !/^\s*-/.test(String(x)) ? '+' : '') + x).join(' & ');
  // POOLS BELONG HERE TOO, and were the one group missing. A pool bonus is
  // added to whatever the pool's own formula rolls, so it does not appear in
  // the `pools` line above - that line prints the FORMULA, and a race that adds
  // to the occupation's roll rather than replacing it states no formula at all.
  // The Troll's +40 S.D.C. is its single most distinctive number and the
  // briefing showed nothing at all for it. Fifteen of the classes published
  // before the races grant one, so this was never only a race problem.
  const POOL_LABELS_SHORT = { hp: 'H.P.', sdc: 'S.D.C.', mdc: 'M.D.C.', ppe: 'P.P.E.', isp: 'I.S.P.', chi: 'Chi' };
  const bonusBits = [
    ...Object.entries(b.attributes || {}).map(([k, v]) => tag(k, plus(v))),
    ...Object.entries(b.pools || {}).map(([k, v]) => tag(POOL_LABELS_SHORT[k] || k, plus(v))),
    ...Object.entries(b.combat || {}).map(([k, v]) => tag(k.replace(/_/g, ' '), plus(v))),
    ...Object.entries(b.saves || {}).filter(([k]) => k !== 'other')
      .map(([k, v]) => tag('save vs ' + k.replace(/_/g, ' '), plus(v))),
    // saves.other is a list of { label, bonus }, and the label carries its own "vs".
    ...(b.saves?.other || []).map((o) => tag(o.label, plus(o.bonus))),
  ].join(' ');

  // Named skills only. A choice-group has no name to print here, and it is
  // resolved on the Skills step where it can actually be chosen.
  const fixed = (c.skills?.occ_skills || []).filter((e) => e?.name);
  const groups = (c.skills?.occ_skills || []).length - fixed.length;

  // psionics_allowed: false is a statement (a troll has no psychic potential),
  // and is worth printing precisely because it looks like an absence.
  // Unless the flag is there because the race rolls on a table of its OWN, a
  // pick group below whose options carry the psionics (BOOK-INGEST-AUDIT F118).
  const psi = !systemAllows(c.system, 'psionics') ? 'none — this game has no psionics'
    : c.psionics_allowed === false
    ? (abilityOffersPsionics(c) ? 'rolled on its own table — the standard psionics roll is not used'
      : 'none — this race has no psychic potential')
    : c.psionics?.type ? `${c.psionics.type}${c.psionics.powers_starting ? ` · ${c.psionics.powers_starting} to choose` : ''}`
    : 'none stated';

  return `<div class="panel-inset" id="race-briefing">
    <h3>What ${esc(c.name)} grants</h3>
    ${dice ? `<p class="small"><b>Attribute dice</b> ${dice}</p>`
      : `<p class="small muted">No racial attribute dice — every attribute rolls 3d6.</p>`}
    ${pools ? `<p class="small"><b>Pools</b> ${pools}</p>` : ''}
    ${bonusBits ? `<p class="small"><b>Bonuses</b> ${bonusBits}</p>` : ''}
    <p class="small"><b>Psionics</b> <span class="muted">${esc(psi)}</span>
      ${c.magic?.type ? ` &middot; <b>Magic</b> <span class="muted">${esc(c.magic.type)}</span>` : ''}</p>
    ${fixed.length ? `<p class="small"><b>Skills it already knows</b>
      <span class="muted">${fixed.map((e) => esc(e.name) + (e.base != null ? ` ${esc(e.base)}%` : '')).join(' &middot; ')}</span>
      ${groups > 0 ? `<span class="muted"> &middot; and ${groups} to choose on the Skills step</span>` : ''}</p>` : ''}
    ${startingLevelPicker()}
    ${c.category === 'rcc' ? `<p class="small muted">${c.takes_occ === false
      ? `This class takes no ${esc(classSlotLabel(c.system, 'occ'))}: there is no occupation step for it.`
      : needsOccupation(c)
      ? 'This race grants nothing to choose on its own — an occupation is normally taken alongside it, on the step after the dice.'
      : 'An occupation may be taken alongside this race on the step after the dice.'}</p>` : ''}
  </div>`;
}
// A blurb cut to fit, at a word boundary, saying so only when it was cut.
//
// Three bugs in one line of card markup, and the first hid the other two.
//
// 1. Lore is hard-wrapped prose, so split('\n')[0] took the first WRAPPED
//    LINE, not the first sentence. The Cyber-Knight's 435 characters became
//    77 ending "an order of noble". Take the paragraph and unwrap it.
// 2. slice(0, 110) cut mid-word: "turn to chemical enhancemen".
// 3. The ellipsis was appended unconditionally, so lore that fit got one too
//    — the Headhunter's card ended "best of both worlds."… with nothing
//    withheld.
//
// Fixing 3 alone would have been worse than leaving it: a wrapped line under
// the limit would then read as a complete thought while still stopping
// mid-sentence. The unwrap is what makes the honest ellipsis honest.
//
// Falls back to a hard cut when the last space is too far back to be a word
// boundary worth honouring, which is what a single very long token gives you.
function blurb(text, max) {
  // The first PARAGRAPH, unwrapped: single newlines are typesetting, a blank
  // line is a real break.
  const line = String(text || '').split(/\n\s*\n/)[0].replace(/\s+/g, ' ').trim();
  if (line.length <= max) return line;
  const cut = line.slice(0, max + 1);
  const space = cut.lastIndexOf(' ');
  const kept = space > max * 0.6 ? cut.slice(0, space) : line.slice(0, max);
  // Trailing punctuation before an ellipsis reads as a typo rather than a trim.
  // A full stop is deliberately NOT stripped: it would turn an abbreviation into
  // nonsense - '4D6 M.D.' becomes 'M.D' - and a sentence followed by an ellipsis
  // is only slightly ugly, never wrong.
  return kept.trimEnd().replace(/[,;:—-]+$/, '') + '…';
}

// Where the character starts. On the RACE step rather than the Occupation step
// the plan named, because the Occupation step does not exist for a character
// whose primary class is an O.C.C. — which is most Rifts characters, and
// exactly the ones a player joining an established party would build.
//
// Bounded by the class's own XP table, so a class whose curve stops short
// cannot be asked for a level it has no threshold for. The server clamps to the
// same table; this is the same rule stated where the player can see it.
function startingLevelPicker() {
  // The COMPOSED class, not the race. `S.rcc` is the primary class, which for a
  // Rifts character is the O.C.C. and carries its own table — but for a
  // Palladium one it is the race, which has no experience table and never will.
  // Reading the race there showed every Palladium character the house-rule
  // default. `S.cls` is null only on the first pass through this step, before
  // an occupation exists to compose, and the race is the right answer then.
  const forXp = S.cls || applyVariant(S.rcc, S.variant);
  const cap = xpTableFor(forXp).length;
  const level = Math.min(S.level, cap);
  const opts = Array.from({ length: cap }, (_, i) => i + 1)
    .map((n) => `<option value="${n}"${n === level ? ' selected' : ''}>Level ${n}</option>`).join('');
  return `<div class="panel-inset" id="starting-level">
    <h3>Starting level</h3>
    <p class="muted small">Most characters start at 1. Starting higher is for joining a party
      already under way — every level in between is worked through on its own step, so the
      hit points are rolled and the skills, spells and powers each level earns are chosen
      rather than assumed.</p>
    <div class="rowline">
      <select aria-label="Starting level" onchange="setStartingLevel(this.value)">${opts}</select>
      ${level > 1 ? `<span class="muted small">starts with
        ${thresholdFor(xpTableFor(forXp), level)?.toLocaleString() ?? '—'} XP,
        the threshold for level ${level}</span>` : ''}
    </div>
    ${level > 1 ? `<p class="muted small">Starting equipment and money are <b>not</b> scaled up —
      the books do not rule on what a veteran owns, so that stays a table conversation.</p>` : ''}
  </div>`;
}

function setStartingLevel(v) {
  const n = parseInt(v, 10);
  if (!Number.isFinite(n) || n === S.level) return;
  S.level = Math.max(1, n);
  // A different span is a different set of dice and a different set of grants,
  // so nothing rolled or chosen for the old one survives.
  S.levelPools = {}; S.levelSpells = {}; S.levelPsi = {}; S.levelPicks = {};
  S.levelSupers = {};
  render();
}

// The browse list, split into its two kinds and alphabetised inside each.
//
// The catalog has no ORDER BY, so the grid came out in whatever order D1
// happened to return rows — races and occupations interleaved, and neither
// run in any order at all. With the catalog past a hundred classes the only
// way to find one was to read every card, and the only way to tell which kind
// a card was, was the small tag under its name.
//
// R.C.C.s first, because that is the order of the step: the race is what you
// are, and an O.C.C. taken alone is the human character. A category the parser
// does not know about still gets a group rather than vanishing.
//
// The labels are the game's (CLASS_SLOT_LABELS in js/class-keys.js): Beyond
// the Supernatural's groups read P.C.C. and Educational Level, every other
// game's R.C.C. and O.C.C.
const CLASS_GROUPS = ['rcc', 'occ'];
function classGroups(list) {
  const seen = new Map(CLASS_GROUPS.map((k) => [k, []]));
  for (const c of list) {
    const k = c.category || 'other';
    if (!seen.has(k)) seen.set(k, []);
    seen.get(k).push(c);
  }
  return [...seen]
    .filter(([, rows]) => rows.length)
    .map(([k, rows]) => {
      rows.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
      return [classSlotLabel(S.system, k), classSlotNote(S.system, k), rows];
    });
}
// ---------- class tags ----------
// The vocabulary and the derived/authored split live in js/parser.js
// (CLASS_TAGS). Here: the chip row that filters, and the readout on a card.
function hasAllTags(c, wanted) {
  if (!wanted?.length) return true;
  const have = classTags(c);
  return wanted.every((t) => have.includes(t));
}
// One chip per tag some class in `rows` carries, with how many would remain if
// it were pressed. A chip that would leave nothing is not drawn - pressing it
// could only empty the list - unless it is already pressed, so it can always
// be released. `scope` names the state it writes: 'class' or 'occ'.
function tagChips(rows, selected, scope) {
  const base = rows.filter((c) => hasAllTags(c, selected));
  const chips = CLASS_TAGS.map((t) => {
    const on = selected.includes(t.id);
    const n = on ? base.length : base.filter((c) => classTags(c).includes(t.id)).length;
    if (!on && !n) return '';
    return `<button type="button" class="tag-chip${on ? ' on' : ''}${t.kind === 'derived' ? ' derived' : ''}"
      aria-pressed="${on}" title="${esc(t.hint)}" onclick="toggleClassTag('${scope}','${t.id}')">${
      esc(t.label)}<span class="n">${n}</span></button>`;
  }).join('');
  if (!chips) return '';
  const clear = selected.length
    ? `<button type="button" class="tag-clear" onclick="toggleClassTag('${scope}',null)">clear</button>` : '';
  return `<div class="tag-chips" role="group" aria-label="Filter by tag">${chips}${clear}</div>`;
}
function toggleClassTag(scope, id) {
  const key = scope === 'occ' ? 'occTagFilter' : 'classTagFilter';
  const cur = S[key] || [];
  S[key] = id == null ? [] : cur.includes(id) ? cur.filter((t) => t !== id) : [...cur, id];
  render();
}
function tagReadout(c) {
  return classTags(c).map((id) => {
    const t = classTagInfo(id);
    return `<span class="tag${t.kind === 'derived' ? ' derived' : ''}" title="${esc(t.hint)}">${esc(t.label)}</span>`;
  }).join('');
}

function classCard(c, score) {
  const sel = S.rcc?.id === c.id ? ' sel' : '';
  const badge = score != null ? `<span class="tag score">match ${score}/6</span>` : '';
  // A <button> may hold phrasing content only, so the title, the tag row and
  // the blurb are spans that styles.css sets to display:block at the size the
  // <h3>, <div> and <p> they replace gave. The whole card stays the one target.
  return `<button type="button" class="pick${sel}" onclick="pickClass('${escJs(c.id)}')">
    <span class="pick-title">${esc(c.name)}</span>
    <span class="tag">${esc(classSlotLabel(c.system, c.category, c.category))}</span><span class="tag">${esc(c.source_book)}</span>${
      needsOccupation(c) ? `<span class="tag">pairs with an ${esc(classSlotLabel(c.system, 'occ'))}</span>` : ''}${badge}
    ${classTags(c).length ? `<span class="pick-tags">${tagReadout(c)}</span>` : ''}
    <span class="pick-blurb muted small">${esc(blurb(c.lore, 110))}</span>
  </button>`;
}
function classDetail(c) {
  // Minimums read `PB 12+` and maximums `PB 12 or less`, in one list. The two
  // are printed on one line in the books - "I.Q. 10 and M.A. 10 or higher, and
  // a P.B. of 12 or lower" - and a cap shown in the `N+` shape would state the
  // inverse of the book, which is the whole of F32.
  const reqParts = Object.entries(c.attribute_requirements || {}).map(([k, v]) => `${k} ${v}+`)
    .concat(Object.entries(c.attribute_maximums || {}).map(([k, v]) => `${k} ${v} or less`));
  const reqs = reqParts.length ? reqParts.join(', ') : 'none';
  const sk = c.skills || {};
  return `<div id="class-detail" style="margin-top:16px; border-top:1px solid var(--border); padding-top:14px">
    <h3>${esc(c.name)}</h3>
    ${classTags(c).length ? `<div style="margin:4px 0">${tagReadout(c)}</div>` : ''}
    <p class="muted small">Requirements: ${esc(reqs)} &nbsp;·&nbsp; Class skills: ${(sk.occ_skills || []).length}
      &nbsp;·&nbsp; Related picks: ${sk.occ_related_skills?.count ?? 0} &nbsp;·&nbsp; Secondary picks: ${sk.secondary_skills?.count ?? 0}
      ${c.psionics ? ' · Psionics: ' + esc(c.psionics.type) : ''}${c.magic ? ' · Magic: ' + esc(c.magic.type) : ''}</p>
    <p class="small" style="margin-top:8px; line-height:1.55">${esc(c.lore || '')}</p>
    ${naturalAbilityList(c.natural_abilities)}
    ${listOrText('Side effects', c.side_effects)}
    ${listOrText('Restrictions', c.restrictions)}
    ${c.gm_notes ? `<p class="muted small" style="margin-top:8px"><b>GM notes:</b> ${esc(c.gm_notes)}</p>` : ''}
  </div>`;
}
// Powers the class simply grants — as opposed to the choose-groups the ability
// picker covers. Without this the Ley Line Walker's sixteen ley line powers
// appeared nowhere a player deciding on the class could read them.
function naturalAbilityList(list) {
  if (!Array.isArray(list) || !list.length) return '';
  const items = list.map((a) => {
    const name = typeof a === 'string' ? a : a?.name;
    const desc = a && typeof a === 'object' && a.description ? a.description : '';
    return `<li class="small"><b>${esc(name || '')}</b>${desc ? ` <span class="muted">&mdash; ${esc(desc)}</span>` : ''}</li>`;
  }).join('');
  return `<p class="small" style="margin-top:8px"><b>Natural abilities:</b></p>
    <ul style="margin:4px 0 0 18px">${items}</ul>`;
}
// side_effects / restrictions are free text — a string or a list, advisory only.
function listOrText(label, value) {
  if (!value || (Array.isArray(value) && !value.length)) return '';
  const body = Array.isArray(value)
    ? `<ul style="margin:4px 0 0 18px">${value.map((v) => `<li class="small">${esc(v)}</li>`).join('')}</ul>`
    : `<span class="small"> ${esc(value)}</span>`;
  return `<p class="small" style="margin-top:8px"><b>${label}:</b>${body}</p>`;
}

function classMode(m) { S.classMode = m; render(); }
function quizPick(i, val) { S.quiz[i] = val; render(); }
// Picking a class renders the detail, the variant/O.C.C./ability pickers and an
// enabled 'Use this class' button — ALL OF IT BELOW A GRID OF 20+ CARDS. On a
// laptop viewport that put every one of them about 1300px under the fold, and
// the page did not move, so the only on-screen change was a card tinting
// slightly. It read as a dead click, and got reported as one.
//
// So scroll the detail into view. The class list stays right above it, still
// one scroll away, and what to do next is now the thing you are looking at.
async function pickClass(id) {
  const c = S.classes.find((x) => x.id === id);
  if (S.rcc?.id !== id) {
    if (S.rcc && !(await confirmReset('class'))) return;
    resetBuild();
  }
  S.rcc = c;
  render();
  revealClassDetail();
}

// render() replaces innerHTML, so the node is looked up after it, not before.
//
// Instant, not smooth. Smooth reads better in principle and is wrong here for
// two reasons: the complaint being fixed is that the click looked dead, and a
// half-second animation is half a second of it still looking dead — and
// `behavior: 'smooth'` needs a compositor running, so it silently does nothing
// in an automated browser, which means the fix could not be tested. Instant
// scrolling is verifiable, and it is also the unambiguous answer to 'did that
// do anything'.
function revealClassDetail() {
  // The outstanding choice if there is one, the detail otherwise. Scrolling to
  // the detail alone put a Ley Line Walker's power picker back below the fold,
  // which is the same failure one screen further down.
  const { anchor } = classBlock();
  const el = document.getElementById(anchor || '') || document.getElementById('class-detail');
  if (!el || typeof el.scrollIntoView !== 'function') return;
  el.scrollIntoView({ behavior: 'auto', block: 'start' });
}
// A class with variants is not usable until one is chosen — a Dragon is always
// some particular age, and defaulting to the first stage would pick for you.
// What is still outstanding before this class can be used, as a sentence, or
// '' when nothing is. The button's disabled state is derived from this rather
// than computed alongside it, so the two cannot disagree — a greyed button
// with no reason, or a reason next to a live button, are both worse than
// either problem alone.
//
// This exists because a disabled button IS the whole explanation otherwise.
// Picking a Ley Line Walker greys it out with no visible cause; the answer
// (choose a power) is real, reasonable, and was never stated.
function classBlocker() { return classBlock().why; }

// The blocking requirement AND where on the page to resolve it. One function,
// because the sentence, the disabled button and the scroll target all have to
// describe the same requirement or they send the reader three ways.
function classBlock() {
  if (!S.rcc) return { why: 'Pick a class to continue.', anchor: null };
  if ((S.rcc.variants || []).length && !S.variant) {
    return { why: `Choose which ${S.rcc.name} to continue.`, anchor: 'variant-picker' };
  }
  // An O.C.C. picked here is a human character, and some occupations are one
  // race's own training that a human cannot take: the Nightbane packages, and
  // since BOOK-INGEST-AUDIT F110 the Dog Boy and the two Psi-Stalkers, whose
  // racial package is now a race of its own. Picked alone, one of those would
  // be a human with none of the race's body, so the page names the race to
  // pick instead. The Occupation step already asks the same question of a
  // pairing (raceAllowedForOcc); this is the one-class case of it.
  if (S.rcc.category === 'occ' && !raceAllowedForOcc(S.rcc, null).allowed) {
    const ids = S.rcc.race_restrictions?.only || [];
    const races = ids.map((id) => S.classes.find((c) => c.id === id)?.name || id);
    return { why: races.length
      ? `${S.rcc.name} is an occupation for ${races.join(' or ')}: pick ${races.length === 1 ? 'that race' : 'one of those races'} here, then ${S.rcc.name} as its occupation.`
      : raceAllowedForOcc(S.rcc, null).reason, anchor: null };
  }
  // Every power the class asks for must be chosen before the rolls that depend
  // on them. Same reasoning as an unresolved gear choice: the book intends the
  // character to have them, so leaving one blank is an oversight rather than a
  // deliberate omission. Unspent SKILL picks are banked instead, because those
  // are earned over time.
  // Counted per group, and a table rolled a dice number of times owes only the
  // least its dice can come up (abilityGroupOwed, F120).
  const held = abilityGroupCounts(S.rcc, S.abilities);
  const short = abilityGroups(S.rcc)
    .reduce((n, g, gi) => n + Math.max(0, abilityGroupOwed(g) - (held[gi] || 0)), 0);
  if (short > 0) {
    return { why: `Choose ${short} more ${short === 1 ? 'power' : 'powers'} to continue.`,
             anchor: 'ability-picker' };
  }
  // An ability that names occupations (Magic Powers) used to block here too.
  // It is enforced on the Occupation step now, which is where the picker lives
  // — blocking the Race step on a choice two steps away had no way to offer it.
  return { why: '', anchor: null };
}

// Which stage of the class. Shown only when the class has stages, so every
// other class is unaffected.
function variantPicker() {
  const variants = S.rcc?.variants || [];
  if (!variants.length) return '';
  return `<div class="panel-inset" id="variant-picker">
    <h3>Which ${esc(S.rcc.name)}?</h3>
    <p class="muted small">These share their skills, abilities and lore, and differ in their
      attribute dice, pools and what the class grants.</p>
    ${variants.map((v) => {
      const on = S.variant === v.id;
      const bits = [
        v.mdc_base ? `M.D.C. ${esc(v.mdc_base)}` : '',
        v.hit_points_base ? `H.P. ${esc(v.hit_points_base)}` : '',
        v.ppe_base ? `P.P.E. ${esc(v.ppe_base)}` : '',
      ].filter(Boolean).join(' · ');
      return `<label class="chkrow" style="cursor:pointer">
        <input type="radio" name="class-variant" ${on ? 'checked' : ''}
          onchange="pickVariant('${escJs(v.id)}')">
        <span><b>${esc(v.name || v.id)}</b></span>
        <span class="pct">${bits}</span></label>`;
    }).join('')}
  </div>`;
}

// And the attributes themselves, which is the half F68 made reachable and did
// not fix. attribute_dice is in VARIANT_OVERRIDES, so a variant may restate the
// dice the attributes were already rolled from — but it is also in
// VARIANT_MERGED, merged PER ATTRIBUTE, so the daitya's two variants move five
// of the eight and leave M.A., P.P. and P.E. exactly as the parent states them.
// Only the ones that actually moved are cleared.
//
// And only where the value came from those dice: the Attributes step itself
// prints "point-buy/manual ignore racial attribute dice", so a typed or
// point-bought number is not invalidated by a dice change and is left alone.
// BOOK-INGEST-AUDIT.md F70.
function clearAttrsWhoseDiceChanged(before) {
  const after = S.cls?.attribute_dice || {};
  const same = (a) => JSON.stringify((before || {})[a] ?? null) === JSON.stringify(after[a] ?? null);
  const moved = ATTRS.filter((a) => method(a) === 'roll' && !same(a));
  if (!moved.length) return;
  for (const a of moved) { S.attrs[a] = null; S.attrRolls[a] = null; }
  // The re-roll log would otherwise name values that are no longer on the sheet.
  S.minRerolls = (S.minRerolls || []).filter((r) => !moved.includes(r.attr));
}

// A variant restates the pool formulas themselves - VARIANT_OVERRIDES carries
// hit_points_base, sdc_base, mdc_base, ppe_base and bonuses - so switching one
// after the pools are rolled leaves numbers the class no longer states. Clear
// them and the next step rolls again, which is what pickTotem does and what F67
// gave takeAbility and dropAbility. BOOK-INGEST-AUDIT.md F68.
//
// It recomposes too: the Race step renders S.cls, and until now nothing rebuilt
// it here - the forward path only recomposed because confirmRace does.
function pickVariant(id) {
  const dice = S.cls?.attribute_dice;
  S.variant = id;
  recompose();
  clearRolledPools();
  clearAttrsWhoseDiceChanged(dice);
  render();
}

// The same for the OCCUPATION's variant, which is a different handler and was
// an inline one - the Mining 'Borg's two chassis differ by 70 M.D.C., and four
// of the six classes that have variants at all are O.C.C.s. F68 named
// pickVariant and pickOcc; this third handler is where an occ variant actually
// changes, and it neither cleared nor recomposed.
function pickOccVariant(id) {
  const dice = S.cls?.attribute_dice;
  S.occVariant = id || null;
  recompose();
  rollOccBonuses();
  clearRolledPools();
  clearAttrsWhoseDiceChanged(dice);
  render();
}

// The related and secondary counts an occupation preview prints, and both
// previews in occPicker() print this. The counts are the ones the COMPOSED
// character gets, because a race's `pairing_counts` may trim the occupation's
// (BOOK-INGEST-AUDIT F129) and the skills step allows only what is left. Where
// the race did trim one, the occupation's own number is printed beside it and
// the sentence names the race, so a lower number explains itself. A race with
// no such key prints the occupation's own two numbers and nothing else.
function occCountsLine(occ) {
  const n = pairedSkillCounts(applyVariant(S.rcc, S.variant), occ);
  const one = (label, c) => `${label}: <b>${c.count}</b>${
    c.count !== c.own ? ` of the occupation's ${c.own}` : ''}`;
  const cut = n.related.count !== n.related.own || n.secondary.count !== n.secondary.own;
  return `${one('Related skills', n.related)} &middot; ${one('Secondary', n.secondary)}${
    cut ? ` &middot; <b>${esc(S.rcc?.name || 'This race')}</b> takes fewer than the occupation gives` : ''}`;
}

// An O.C.C. alongside a racial class. Offered only for an R.C.C., because that
// is the pairing the books describe: the race is what you are, the occupation
// is what you trained as, and the related and secondary skill allowances come
// entirely from the latter.
function occPicker() {
  // A chosen ability that names occupations claims this picker: the choice
  // stops being optional and the options narrow to what the ability lists.
  const occNeed = abilityOccOptions(S.rcc, S.abilities);
  if (occNeed) {
    const chosen = S.occ ? S.classes.find((c) => c.id === S.occ) : null;
    return `<div class="panel-inset" id="occ-picker">
    <h3>${esc(occNeed.name)} <span class="muted small">&mdash; pick the practitioner</span></h3>
    <p class="muted small">Taking <b>${esc(occNeed.name)}</b> means having one of these
      occupations composed into the character &mdash; its magic, its abilities and its
      training program all arrive with it.</p>
    ${!S.occ || !occNeed.options.includes(S.occ) ? `<p class="warn">Choose one to continue.</p>` : ''}
    <div class="rowline">
      <select aria-label="${esc(occNeed.name)} practitioner occupation" onchange="pickOcc(this.value)">
        <option value="">&mdash; choose &mdash;</option>
        ${occNeed.options.map((oid) => {
          const c = S.classes.find((x) => x.id === oid);
          return c
            ? `<option value="${esc(oid)}"${S.occ === oid ? ' selected' : ''}>${esc(c.name)}</option>`
            : `<option value="" disabled>${esc(oid)} (not in the catalog yet)</option>`;
        }).join('')}
      </select>
    </div>
    ${chosen ? `<p class="small">${occCountsLine(chosen)}
      &middot; the occupation allowances replace those of this class.</p>` : ''}
  </div>`;
  }
  if (S.rcc?.category !== 'rcc') return '';
  const all = S.classes.filter((c) => c.system === S.system && c.category === 'occ');
  if (!all.length) return '';
  // A race may bar occupations outright - a dwarf takes no magic O.C.C., a
  // kobold no knight. The barred ones are SHOWN and disabled rather than
  // dropped: a player looking for the Knight should find out that the race
  // forbids it, not that the app has no Knight.
  // Two rules, and they point in opposite directions. A race may bar an
     // occupation (a dwarf takes no magic O.C.C.); an occupation may bar a race
     // (a Juicer is 95% human, so no R.C.C. at all). Both have to pass.
  const pairs = (c) => {
    const a = occAllowedForRace(S.rcc, c);
    return a.allowed ? raceAllowedForOcc(c, S.rcc) : a;
  };
  // Tag chips narrow the list; the chosen occupation stays in it regardless, or
  // the <select> would show a value it has no option for.
  const tagged = (c) => c.id === S.occ || hasAllTags(c, S.occTagFilter);
  const options = all.filter((c) => pairs(c).allowed && tagged(c));
  const barred = all.filter((c) => !pairs(c).allowed && tagged(c));
  const openCount = all.filter((c) => pairs(c).allowed).length;
  const chosen = S.occ ? S.classes.find((c) => c.id === S.occ) : null;
  // The usual structure is a race and then an occupation. Presented as the
  // expected next step rather than an optional extra, because that is what it
  // is — but never blocking, since some races genuinely stand alone.
  const needs = needsOccupation(S.rcc);
  return `<div class="panel-inset">
    <h3>${esc(classSlotLabel(S.system, 'occ', 'Occupation'))} <span class="muted small">— ${needs ? 'normally required' : 'optional for this race'}</span></h3>
    <p class="muted small">${needs
      ? `<b>${esc(S.rcc.name)}</b> grants no related or secondary skills of its own, so alone it
         gives you nothing to choose. A character is normally a race <em>and</em> an occupation:
         the race sets the body, the O.C.C. sets what was learned.`
      : `<b>${esc(S.rcc.name)}</b> grants its own skills, so it can stand alone — but most
         characters are a race <em>and</em> an occupation, and taking one adds its skills to this.`}</p>
    ${needs && !S.occ ? `<p class="warn">No occupation chosen. You can continue, and this character
      will have no related or secondary skills at all.</p>` : ''}
    ${tagChips(all.filter((c) => pairs(c).allowed), S.occTagFilter, 'occ')}
    ${S.occTagFilter.length ? `<p class="muted small pick-count">${
      options.filter((c) => c.id === S.occ ? hasAllTags(c, S.occTagFilter) : true).length} of ${openCount} open occupations match</p>` : ''}
    ${occRoller()}
    <div class="rowline">
      <select aria-label="Occupation" onchange="pickOcc(this.value)">
        <option value="">— none (this race stands alone) —</option>
        ${options.map((c) => `<option value="${esc(c.id)}"${S.occ === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}
        ${barred.length ? `<optgroup label="Not open to a ${esc(S.rcc.name)}">
          ${barred.map((c) => `<option value="${esc(c.id)}" disabled>${esc(c.name)}</option>`).join('')}
        </optgroup>` : ''}
      </select>
    </div>
    ${barred.length ? `<p class="muted small">${barred.length} occupation${barred.length === 1 ? ' is' : 's are'}
      closed to a <b>${esc(S.rcc.name)}</b>${S.rcc.occ_restrictions?.note
    ? ` — ${esc(S.rcc.occ_restrictions.note)}` : '.'}</p>` : ''}
    ${chosen?.variants?.length ? `<div class="rowline">
      <label class="muted small" for="occ-variant">Which ${esc(chosen.name)}?</label>
      <select id="occ-variant" onchange="pickOccVariant(this.value)">
        ${chosen.variants.map((v) => `<option value="${esc(v.id)}"${S.occVariant === v.id ? ' selected' : ''}>${esc(v.name || v.id)}</option>`).join('')}
      </select></div>` : ''}
    ${chosen ? (() => {
      // Through the VARIANT, not the raw class. A chassis states its related
      // count as a delta from the base - "other O.C.C. skills are reduced to
      // three (not six)" - so a preview reading `chosen` directly shows the
      // parent's six beside a dropdown that has just selected the three. F31.
      const shown = applyVariant(chosen, S.occVariant) || chosen;
      return `${classTags(chosen).length ? `<div>${tagReadout(chosen)}</div>` : ''}
      <p class="small">${occCountsLine(shown)}</p>`;
    })() : ''}
  </div>`;
}

// The background that decides the S.D.C. roll, in a game that asks it
// (SDC_BACKGROUNDS in js/class-keys.js: Beyond the Supernatural p.10). On the
// Occupation step, or on the Race step for a class that never reaches it.
// Never required: unanswered is the ordinary roll, and the line says which.
function sdcBackgroundPicker() {
  const rule = sdcBackgroundsFor(S.system);
  if (!rule || S.cls?.mdc_base != null) return '';
  const held = S.bio?.[SDC_BACKGROUND_KEY] || '';
  // The class already says more than the ordinary roll, so no answer moves it.
  const fixed = sdcForBackground(rule, null, S.cls?.sdc_base) !== rule.base
    && !rule.options.some(([id]) => id === held);
  return `<div class="panel-inset" id="sdc-background">
    <h3><label for="sdc-background-pick">Occupation or background</label></h3>
    <p class="muted small">A ${esc(rule.options.map(([, l]) => l.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' or $1'))}
      occupation or background rolls ${esc(rule.raised)} for S.D.C.; any other rolls ${esc(rule.base)}.</p>
    <div class="rowline">
      <select id="sdc-background-pick" onchange="pickSdcBackground(this.value)">
        <option value="">&mdash; choose &mdash;</option>
        ${[...rule.options, rule.none].map(([id, label]) =>
          `<option value="${esc(id)}"${held === id ? ' selected' : ''}>${esc(label)}</option>`).join('')}
      </select>
    </div>
    <p class="small">This character rolls <b>${esc(S.cls?.sdc_base ?? rule.base)}</b> for S.D.C.${
      fixed ? ` <span class="muted">Its class already gives that roll.</span>` : ''}</p>
  </div>`;
}

// The answer changes a pool formula, so it recomposes and clears the rolled
// pools, as pickVariant does for a variant.
function pickSdcBackground(id) {
  if (id) S.bio[SDC_BACKGROUND_KEY] = id; else delete S.bio[SDC_BACKGROUND_KEY];
  recompose();
  clearRolledPools();
  render();
}

// The last roll on the game's own table for this slot (js/rules.js
// OCCUPATION_ROLLS), for display only and not part of the draft: what the
// character holds is `S.occ`. It names its race, so a changed race drops it.
let occRoll = null;

// The dice beside the list, for a game whose book rolls this class: Beyond the
// Supernatural's Educational Level (printed 27). Offered, never required - the
// list below picks any level by hand.
function occRoller() {
  if (!rules.occupationRollTable(S.system)) return '';
  const last = occRoll?.race === S.rcc?.id ? occRoll : null;
  return `<p class="small" id="occ-roller"><button class="btn btn-sm" onclick="rollOcc()">🎲 Roll d100</button>
      ${last ? ` Rolled <b>${last.roll}</b>: ${esc(last.name)}${last.why ? `. <span class="warn">Not taken: ${esc(last.why)}</span>` : ''}`
    : ' <span class="muted">or choose below.</span>'}</p>`;
}

// Roll it and take the class the dice land on, through pickOcc like a hand
// pick. A result this race may not take, or one the catalog does not hold,
// is shown with its reason and the current pick stays.
function rollOcc() {
  if (!rules.occupationRollTable(S.system)) return;
  const roll = evalDice('1d100');
  const id = rules.occupationRollResult(S.system, roll);
  const want = S.classes.find((c) => c.id === id);
  const byRace = occAllowedForRace(S.rcc, want);
  const verdict = byRace.allowed ? raceAllowedForOcc(want, S.rcc) : byRace;
  const why = !want ? 'it is not in the catalog.' : verdict.allowed ? '' : verdict.reason;
  occRoll = { race: S.rcc?.id, roll, name: want?.name || id, why };
  if (why || id === S.occ) { render(); return; }
  pickOcc(id);
}

// Abilities the class asks the player to choose. On the CLASS step and not a
// step of its own, because an ability can add to attributes and pools — the
// Godling's Super-Tough is +1D6 P.E. and +3D4x10 M.D.C. — and both are rolled on
// the two steps after this one. Choosing later would mean re-rolling what the
// player had already read.
function abilityGroups(cls) {
  return (cls?.special_abilities || []).filter((e) => e && e.choose);
}

// WHICH CLASS A PICKER READS (BOOK-INGEST-AUDIT F125). The picker lived on the
// Race step and read the race slot, so an O.C.C. taken beside a race - a
// D-Bee who becomes a Ley Line Walker - was never offered the Walker's own
// pick group: 38 published occupations with one can be taken that way.
//
// 'occ' is the occupation chosen on the Occupation step, with its variant;
// anything else is the race slot, which is also where a class played alone
// sits. Every picker handler takes the side and reads its class through this,
// so the two cannot count each other's groups.
function occAbilityClass() {
  const occ = S.occ ? S.classes.find((c) => c.id === S.occ) : null;
  return occ ? applyVariant(occ, S.occVariant) : null;
}
const abilityClass = (side) => (side === 'occ' ? occAbilityClass() : S.rcc);

// What a levelled group's LATER levels bring, as the sentence under its
// "choose N" heading. The heading's number is the level-1 count, and since an
// `at_levels` entry may state its own count (BOOK-INGEST-AUDIT F127) the later
// levels need not repeat it: "choose 4", then a bare list of levels 3 and 6,
// read as four more each time on a class that gives four and then one.
//
// Each count is the group's allowance differenced level to level, never typed,
// so it is what the sheet banks. Levels bringing the same count share a clause.
// Empty for a group with no later level. These three functions read only the
// two parser functions, so the smoke suite can run them out of this file's
// source.
function abilityLaterPicksNote(group) {
  const body = abilityLaterClauses(group, ' more');
  return body ? `${body[0].toUpperCase()}${body.slice(1)}, on the sheet.` : '';
}

// The clauses both sentences share: "two<more> at level 3, and one<more> at
// each of levels 6 and 9", lower case, or '' when no later level adds a pick.
function abilityLaterClauses(group, more) {
  const words = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const list = (items) => (items.length < 2 ? items.join('')
    : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
  const clauses = [];
  for (const level of (abilityGroupLevels(group) || []).filter((n) => n > 1)) {
    const count = abilityGroupAllowance(group, level) - abilityGroupAllowance(group, level - 1);
    if (count <= 0) continue;
    const same = clauses.find((c) => c.count === count);
    if (same) same.levels.push(level);
    else clauses.push({ count, levels: [level] });
  }
  if (!clauses.length) return '';
  const said = clauses.map((c) => `${words[c.count] || c.count}${more} at ${
    c.levels.length === 1 ? `level ${c.levels[0]}` : `each of levels ${list(c.levels)}`}`);
  return said.length < 2 ? said[0] : `${said.slice(0, -1).join(', ')}, and ${said.at(-1)}`;
}

// The sentence in the "chosen later" panel of a group with no level-1 pick.
// It read "N of these at levels 3, 6" with N taken from `choose`, which since
// F127 need not be what a later level brings: `choose: 1` with a level 3 that
// states a count of 2 banks two there. Same clauses as the note above, so the
// two sentences cannot disagree with each other or with the sheet.
function abilityChosenLaterNote(group) {
  const body = abilityLaterClauses(group, '');
  return `Nothing to choose now${body ? `: ${body}` : ''}, picked on the sheet when the level is reached.`;
}

function abilityPicker(side = 'rcc') {
  const cls = abilityClass(side);
  const sideArg = side === 'occ' ? ", 'occ'" : '';
  const groups = abilityGroups(cls);
  if (!groups.length) return '';
  const defs = new Map((cls.special_abilities || [])
    .filter((e) => e && typeof e.name === 'string' && !e.choose)
    .map((d) => [d.name.trim().toLowerCase(), d]));

  // PER GROUP, not per character. `picked` used to be `S.abilities.length` -
  // the total across every group - and it is compared against ONE group's
  // `choose`, so on a class with more than one group the first pick disabled
  // every remaining `+` button in every panel. BOOK-INGEST-AUDIT.md F98.
  const counts = abilityGroupCounts(cls, S.abilities);
  // A group picked at set levels (`at_levels`, BOOK-INGEST-AUDIT F116) is
  // offered here only for its LEVEL-1 pick. Its later picks are banked when the
  // level is reached and chosen on the sheet, so a group with no level-1 pick
  // is named and not offered.
  const firstOffered = groups.findIndex((g) => abilityGroupAllowance(g, 1) > 0);

  return groups.map((g, gi) => {
    const limit = abilityGroupAllowance(g, 1);
    if (limit <= 0) {
      return `<div class="panel-inset">
        <h3>Powers <span class="muted small">&mdash; chosen later</span></h3>
        ${g.note ? `<p class="attr-note">${esc(g.note)}</p>` : ''}
        <p class="muted small">${abilityChosenLaterNote(g)}</p>
        <p class="muted small">${(g.from || []).map((n) => esc(String(n))).join(' &middot; ')}</p>
      </div>`;
    }
    const picked = counts[gi] || 0;
    const opts = (g.from || []).map((name) => {
      const def = defs.get(String(name).trim().toLowerCase());
      const times = S.abilities.filter((n) => n === name).length;
      const repeatable = def?.repeatable === true;
      const full = picked >= limit;
      return `<div class="chkrow">
        <button class="btn btn-sm btn-ghost" ${times === 0 ? 'disabled' : ''}
          onclick="dropAbility('${escJs(name)}'${sideArg})">&minus;</button>
        <button class="btn btn-sm" ${full || (times > 0 && !repeatable) ? 'disabled' : ''}
          onclick="takeAbility('${escJs(name)}'${sideArg})">+</button>
        <span><b>${esc(name)}</b>${times > 1 ? ` <span class="tag">taken ${times}&times;</span>`
          : times === 1 ? ' <span class="tag">taken</span>' : ''}
          ${repeatable ? '<span class="muted small">&nbsp;may be taken twice</span>' : ''}
          ${def?.horror_factor != null ? ` <span class="tag">Horror Factor ${esc(String(def.horror_factor))}</span>` : ''}${
            Number.isInteger(def?.horror_factor_bonus) ? ` <span class="tag">Horror Factor ${def.horror_factor_bonus > 0 ? '+' : ''}${def.horror_factor_bonus}</span>` : ''}</span>
        ${def?.description ? `<div class="muted small" style="flex-basis:100%">${esc(def.description)}</div>` : ''}
        ${times > 1 && def?.on_repeat ? `<div class="small" style="flex-basis:100%"><b>Twice:</b> ${esc(def.on_repeat)}</div>` : ''}
      </div>`;
    }).join('');

    // The group's own `note` is rendered, which it was not until F98. Every
    // panel is headed "Powers", so four groups read as four identical panels
    // and the note is the only thing distinguishing them - the Alien's four
    // steps, and the Experiment's "Take these ONLY with the Super-Soldier
    // Option above", which is a gating condition the player could not see.
    // Skill, MOS, totem and program groups have always rendered theirs.
    const note = g.note ? `<p class="attr-note">${esc(g.note)}</p>` : '';
    // A group whose options are named for percentile bands is a table the book
    // rolls on, so it gets the dice as well as the buttons. The last roll stays
    // on screen: a pick that appeared with no number beside it would look chosen.
    const rolled = abilityRolls[abilityRollKey(gi, side)];
    // A table the book rolls on more than once (`rolls`, F120) rolls the lot:
    // the count when that is dice, then each d100, a repeat rolled again.
    const tableRoller = g.rolls === undefined ? '' : `<p class="small">
        <button class="btn btn-sm" onclick="rollAbilityGroup(${gi}${sideArg})">🎲 Roll the table</button>
        ${rolled?.table ? ` Rolled ${rolled.dice ? `<b>${rolled.count}</b> on ${esc(String(rolled.dice).toUpperCase())}, then ` : ''}${
          rolled.log.map((l) => `<b>${l.roll}</b>${l.taken === null ? ' (already held, rolled again)'
            : l.taken === undefined ? ` (the book prints ${l.names.length} results here &mdash; choose between ${l.names.map(esc).join(' and ')})` : ''}`).join(', ')}.`
          : ' <span class="muted">or choose below.</span>'}</p>`;
    const roller = tableRoller ? tableRoller : abilityRollBands(g)
      ? `<p class="small"><button class="btn btn-sm" onclick="rollAbilityGroup(${gi}${sideArg})">🎲 Roll d100</button>
          ${rolled ? ` Rolled <b>${rolled.roll}</b>: ${rolled.names.length === 1
            ? esc(rolled.names[0])
            : `the book prints ${rolled.names.length} results for this band &mdash; choose between ${rolled.names.map(esc).join(' and ')}`}`
            : ' <span class="muted">or choose below.</span>'}</p>`
      : '';
    // The standing sentence is worth saying once rather than four times.
    // On the Occupation step the attributes are already rolled; a pick that
    // changes a pool or an attribute's dice clears it, to be rolled again.
    const why = gi !== firstOffered ? ''
      : side === 'occ'
        ? `<p class="muted small">${esc(cls.name)} offers these to whoever takes it. A pick that changes a pool,
          or the dice an attribute is rolled on, clears it to be rolled again.</p>`
        : `<p class="muted small">Chosen now rather than later: these can add to attributes and pools,
        and both are rolled on the next two steps.</p>`;
    const laterText = abilityLaterPicksNote(g);
    const laterNote = laterText ? `<p class="muted small">${laterText}</p>` : '';
    return `<div class="panel-inset"${gi === firstOffered ? ` id="${side === 'occ' ? 'occ-ability-picker' : 'ability-picker'}"` : ''}>${laterNote ? '<!-- levelled -->' : ''}
      <h3>Powers <span class="muted small">&mdash; ${g.rolls === undefined ? `choose ${limit}`
        : typeof g.rolls === 'number' ? `rolled ${g.rolls} time${g.rolls === 1 ? '' : 's'}, a repeat rolled again`
        : `rolled ${esc(String(g.rolls).toUpperCase())} times, a repeat rolled again`}</span></h3>
      ${why}
      ${note}
      ${typeof g.rolls === 'string'
        ? `<p class="small ${picked >= abilityGroupOwed(g) ? 'ok' : 'warn'}">${picked} held, of at most ${limit}</p>`
        : `<p class="small ${picked === limit ? 'ok' : 'warn'}">${picked} of ${limit} chosen</p>`}
      ${laterNote}
      ${roller}
      ${opts}
    </div>`;
  }).join('');
}

// The last percentile roll per group, for display only. Not part of the draft:
// what the character holds is `S.abilities`, and a reloaded wizard showing a
// pick without its roll loses nothing the save needs.
const abilityRolls = {};
const abilityRollKey = (gi, side = 'rcc') => `${side}:${abilityClass(side)?.id || ''}:${gi}`;

// Roll the group's table and take what the dice land on, in place of whatever
// the group held. Where the book prints two results for one band the roll
// narrows the choice to those and the player makes it; taking either for them
// would be a ruling the book does not make.
function rollAbilityGroup(gi, side = 'rcc') {
  const cls = abilityClass(side);
  const group = abilityGroups(cls)[gi];
  const bands = abilityRollBands(group);
  if (!bands) return;
  if (group.rolls !== undefined) {
    const dice = typeof group.rolls === 'string' ? group.rolls : null;
    const count = dice ? evalDice(dice) : group.rolls;
    const { picks, log } = rollAbilityTable(group, count, () => evalDice('1d100'));
    abilityRolls[abilityRollKey(gi, side)] = { table: true, count, dice, log };
    for (const held of S.abilities.filter((n) => abilityGroupIndexFor(cls, n) === gi)) {
      removeAbility(held);
    }
    for (const row of picks) { S.abilities.push(row); poolsMayHaveChanged(row); }
    if (side === 'occ') occAbilitiesChanged();
    render();
    return;
  }
  const roll = evalDice('1d100');
  const names = abilityRollMatches(bands, roll);
  abilityRolls[abilityRollKey(gi, side)] = { roll, names };
  for (const held of S.abilities.filter((n) => abilityGroupIndexFor(cls, n) === gi)) {
    removeAbility(held);
  }
  if (names.length === 1) {
    S.abilities.push(names[0]);
    poolsMayHaveChanged(names[0]);
  }
  if (side === 'occ') occAbilitiesChanged();
  render();
}

// The definition behind a pick, keyed the way abilityPicker and applyAbilities
// key theirs - on the trimmed, lower-cased name. A choose group's `from` string
// can differ in case from the definition's own `name`, and an exact-case lookup
// would miss it.
function abilityDef(name) {
  const key = String(name || '').trim().toLowerCase();
  // The race slot first, then the occupation beside it (F125): the same order
  // combineClasses lists them in.
  return [...(S.rcc?.special_abilities || []), ...(occAbilityClass()?.special_abilities || [])]
    .find((d) => d && typeof d.name === 'string' && !d.choose
      && d.name.trim().toLowerCase() === key) || null;
}

// What a pick from the OCCUPATION's group moves, and the Race step's does not
// have to: this step comes AFTER the attributes are rolled, and nothing
// recomposes between here and Skills. So the class is rebuilt now, the
// occupation's own dice bonuses are rolled again with its picks applied, the
// pools are cleared, and an attribute whose dice the pick restated is cleared
// to be rolled again - what pickOccVariant does for a stage. (F125.)
function occAbilitiesChanged() {
  const dice = S.cls?.attribute_dice;
  recompose();
  rollOccBonuses();
  clearRolledPools();
  clearAttrsWhoseDiceChanged(dice);
}

// Taking or dropping an ability that changes a pool clears the rolled pools, so
// the next step rolls them again down the lazy path - what pickTotem does, and
// for the same reason (BOOK-INGEST-AUDIT.md F67). Without it a Spirit Warrior
// who swaps the Earth realm away keeps the M.D.C. that realm converted, and one
// who swaps it IN keeps the hit points and S.D.C. it no longer has - which the
// server stores without complaint.
function poolsMayHaveChanged(name) {
  if (abilityTouchesPool(abilityDef(name))) clearRolledPools();
}

// THE LIMIT IS THE OWNING GROUP'S, not the sum of every group's. This used to
// read the sum, which disagreed with the picker in both directions at once: the
// picker refused a legal pick (it compared the total against one group's
// `choose`) while this would have allowed an illegal one - four powers from the
// Alien's first step, which no group offers four of. BOOK-INGEST-AUDIT.md F98.
//
// A name no group offers keeps the old sum-based cap. That is a `{ gm: true }`
// ruling or a pick stranded by a class edit, neither of which belongs to a
// group, and refusing it outright would strand a character who already holds it.
function takeAbility(name, side = 'rcc') {
  const cls = abilityClass(side);
  const groups = abilityGroups(cls);
  const gi = abilityGroupIndexFor(cls, name);
  if (gi >= 0) {
    // At creation a levelled group allows only its level-1 pick (F116).
    const limit = abilityGroupAllowance(groups[gi], 1);
    if ((abilityGroupCounts(cls, S.abilities)[gi] || 0) >= limit) return;
  } else {
    const total = groups.reduce((n, g) => n + abilityGroupAllowance(g, 1), 0);
    if (S.abilities.length >= total) return;
  }
  S.abilities.push(name);
  poolsMayHaveChanged(name);
  if (side === 'occ') occAbilitiesChanged();
  render();
}

function dropAbility(name, side = 'rcc') {
  removeAbility(name);
  if (side === 'occ') occAbilitiesChanged();
  render();
}

// dropAbility without the render, so a roll can clear a group and take its
// result in one pass.
function removeAbility(name) {
  const i = S.abilities.lastIndexOf(name);
  if (i >= 0) S.abilities.splice(i, 1);
  // If the dropped ability was the one claiming the occupation slot and no
  // remaining pick still needs it, release the slot - keeping a practitioner
  // chosen through an ability that is no longer taken would be surprising.
  const still = abilityOccOptions(S.rcc, S.abilities);
  if (!still && S.occ) {
    const def = (S.rcc?.special_abilities || []).find((d) => d?.name === name);
    if (Array.isArray(def?.occ_options) && def.occ_options.includes(S.occ)) {
      dropOccAbilityPicks();
      S.occ = null; S.occVariant = null;
    }
  }
  poolsMayHaveChanged(name);
}

// The picks made from the occupation's own groups, dropped when the occupation
// goes (F125) - unless the race offers the same name, when the pick is the
// race's to keep. Called BEFORE S.occ changes: it reads the occupation leaving.
function dropOccAbilityPicks() {
  const offeredBy = (cls) => new Set(abilityGroups(cls)
    .flatMap((g) => (g.from || []).map((n) => String(typeof n === 'string' ? n : n?.name).trim().toLowerCase())));
  const old = offeredBy(occAbilityClass());
  const race = offeredBy(S.rcc);
  S.abilities = S.abilities.filter((n) => {
    const key = String(n?.name ?? n).trim().toLowerCase();
    return !old.has(key) || race.has(key);
  });
}

function pickOcc(id) {
  // The <option> is disabled, which stops a click and nothing else. A draft
  // restored from before the restriction landed, or a select driven by hand,
  // arrives here just the same.
  const want = id ? S.classes.find((c) => c.id === id) : null;
  const byRace = occAllowedForRace(S.rcc, want);
  const verdict = byRace.allowed ? raceAllowedForOcc(want, S.rcc) : byRace;
  if (want && !verdict.allowed) { noticeDialog(verdict.reason); return; }
  // The picks made from the PREVIOUS occupation's groups go with it (F125),
  // unless the race offers the same name. Kept, they would count against the
  // server's allowance for groups the character no longer has.
  if ((id || null) !== S.occ) dropOccAbilityPicks();
  S.occ = id || null;
  // A different occupation cannot keep the previous one's stage.
  S.occVariant = null;
  const chosen = S.occ ? S.classes.find((c) => c.id === S.occ) : null;
  if (chosen?.variants?.length) S.occVariant = chosen.variants[0].id;
  recompose();
  // Its dice bonuses are its own, and a different occupation is a different
  // bonus — so they re-roll here while the race's stay exactly as rolled.
  rollOccBonuses();
  // And the pools: a race that states no formula takes the occupation's, an
  // occupation's bonuses.pools are summed in, and the core S.D.C. default is
  // keyed off the occupation's id once there is one (BOOK-INGEST-AUDIT.md F68).
  clearRolledPools();
  render();
}

// The two class-shaped objects the rest of the wizard reads, rebuilt from the
// raw halves. Called wherever a half changes: the race is confirmed, an
// occupation is picked or dropped, or a draft is resumed.
//
// Both go through js/compose.js and neither reaches for combineClasses — a
// smoke check fails the build for that, because re-implementing the order is
// exactly the bug compose.js exists to prevent.
// A level-up pick is stored under its grant's KEY - grantKey(kind, g), which is
// kind:level:slot. Anything in the map whose key is not a grant the composed
// class currently derives is dropped here.
//
// This replaced an INDEX, which was the bug (BOOK-INGEST-AUDIT.md F72). The
// grant list is derived from the composed class, so changing an occupation or
// an ability re-derives it - and under positions that silently re-pointed every
// pick at whatever grant had moved into its slot, or past the end of the list
// entirely. An orphan reached the server through powersPayload, which flattens
// the maps, and came back as a 422 the player could not explain.
//
// UNDER A KEY, THIS IS ALSO THE MIGRATION. A draft saved before F72 carries
// integer keys, no integer is a grant key, and so they are dropped on the first
// recompose after it is resumed. Measured before shipping: production held ONE
// draft above level 1 and its three pick maps were empty, so nothing real is
// discarded - and that window only narrows as drafts accumulate.
//
// Called from recompose() rather than from a handler: that is where the grant
// list is derived, so it cannot be forgotten by a later caller - and
// takeAbility/dropAbility do NOT recompose, so pruning in them would read the
// previous class's grants.
function pruneOrphanLevelPicks() {
  if (!S.cls || S.level <= 1) return;
  const keep = (map, kind, grants) => {
    const live = new Set((grants || []).map((g) => grantKey(kind, g)));
    for (const k of Object.keys(map || {})) if (!live.has(k)) delete map[k];
  };
  keep(S.levelPicks, 'skill', skillGrantsFor(S.cls, 1, S.level));
  keep(S.levelSpells, 'spell', spellGrantsFor(S.cls, 1, S.level).grants);
  keep(S.levelPsi, 'psionic', psionicGrantsFor(S.cls, 1, S.level).grants);
}

function recompose() {
  const character = { class_variant: S.variant, occ_class_variant: S.occVariant,
    abilities: S.abilities, mos: S.mos, totem: S.totem, bio: S.bio };
  // The race half alone, kept because its dice bonuses were rolled off it and
  // must not be re-rolled when an occupation arrives.
  S.raceCls = composeClass({ rcc: S.rcc, occ: null, character });
  S.cls = composeClass({
    rcc: S.rcc,
    occ: S.occ ? S.classes.find((c) => c.id === S.occ) || null : null,
    // The totem row here and NOT on S.raceCls above: the race half is what the
    // race's dice roll from, and a totem's dice roll on their own.
    totem: totemRow(),
    // No psychic tier here: the roll happens on the Powers step, and psiClass()
    // folds it in from there while a build is in progress.
    character,
  });
  // The starting invocations a class rolls (BTS p.99): rolled here once, and
  // kept for as long as the class asks for the same dice.
  S.spellRolls = settleStartingRolls(S.cls, S.spellRolls);
  S.cls = withStartingRolls(S.cls, S.spellRolls);
  // The grant list is rebuilt above; anything pointing past its end is now an
  // orphan. F72.
  pruneOrphanLevelPicks();
  // And the level-1 picks, which are keyed by group index and so cannot
  // outlive the offer they were made against.
  pruneStartingPicks(S, (kind) => startingPicksFor(S.cls, kind).groups);
}

// Clicking a chosen specialty takes it off, and the skills it granted leave
// with it: recompose() rebuilds occ_skills from the class, so nothing has to be
// unpicked by hand - but a group pick made against a specialty that is going
// away would dangle, so they clear too.
//
// A LIST since BOOK-INGEST-AUDIT.md F82. This was a replace-toggle because a
// class could only ever ask for one; `skills.mos.choose` said otherwise and was
// read by nothing. At the cap the oldest pick makes way, rather than the click
// doing nothing: silently ignoring a click reads as a broken button, and an
// MOS is cheap to re-pick.
function pickMos(id) {
  const want = mosWanted();
  const held = (S.mos || []).filter((m) => String(m).toLowerCase() !== String(id).toLowerCase());
  if (held.length === (S.mos || []).length) {
    // Not held: add it, dropping from the front if that would overrun.
    held.push(id);
    while (held.length > want) held.shift();
  }
  S.mos = held;
  S.groupPicks = {};
  recompose();
  render();
}

// How many specialties the class grants. One unless it says otherwise, which is
// what every class carrying an MOS said before BOOK-INGEST-AUDIT.md F82.
function mosWanted() {
  const n = psiClass().skills?.mos?.choose;
  return Number.isFinite(n) && n > 0 ? n : 1;
}

// The chosen totem's catalog row, or null (BOOK-INGEST-AUDIT.md F56).
function totemRow() {
  return S.totem ? (S.totemCatalog || []).find((t) => t.slug === S.totem) || null : null;
}

// A totem replaces the last one, as an MOS does. Its dice re-roll with the
// animal, and the pools are dropped so the next step that needs them rolls them
// again with the new bonuses - the Turtle's +2D6 S.D.C. - down the lazy path
// every later step already takes.
function pickTotem(slug) {
  S.totem = slug ? String(slug) : null;
  recompose();
  rollTotemBonuses();
  clearRolledPools();
  render();
}

function confirmRace() {
  // A pick may restate the dice an attribute is rolled on (`attribute_dice` on
  // an ability option, F120). First time through nothing is rolled yet; on a
  // return to this step, an attribute whose dice the new pick moved is cleared
  // so the next step rolls it again, as a variant change does.
  const dice = S.cls?.attribute_dice;
  recompose();
  clearAttrsWhoseDiceChanged(dice);
  // Rolled here so the Attributes step, which comes next, can show the bonus
  // beside the roll it modifies. computePools() re-rolls it later if asked.
  rollAttrBonuses(true);
  goStep(ST.ATTRIBUTES);
}

// ---------- the Morphus (Nightbane survey D5, PR 3 of 4) ----------
//
// A class whose `second_form.traits_from` is `morphus` builds its second body
// off the "Creating the Nightbane" tables (printed 91-106). The procedure, the
// reroll rules and what is stored are js/morphus.js, which is pure; this is only
// the step that drives it. Placed after Occupation because the form may come
// from the occupation, and after Attributes because the preview reads them.
//
// Every table is "Roll or select" (printed 85, 91): each pending table offers a
// roll and a picker, and the player may use either for any step - all rolled,
// all picked, or mixed.

const morphusForm = () => (S.cls?.second_form?.traits_from === 'morphus' ? S.cls.second_form : null);

// The second form's own dice - its S.D.C. roll and one hit point roll per level
// - rolled once and kept. Re-rolled only when the composed class's form itself
// changed; a different starting level keeps the rolls already made and rolls or
// drops only the difference, so the table results never move under the player.
function ensureMorphusForm() {
  const form = morphusForm();
  if (!form) return null;
  const m = S.morphus || (S.morphus = { decisions: [], form: null, formSig: null });
  if (!Array.isArray(m.decisions)) m.decisions = [];
  const sig = JSON.stringify(form);
  if (!m.form || m.formSig !== sig) {
    const made = rollSecondForm(form, S.level);
    m.form = { form_rolls: made.form_rolls, hp_rolls: made.hp_rolls };
    m.formSig = sig;
  }
  const dice = secondFormHitPointDice(form.hit_points_base);
  const want = dice.count(S.level);
  const have = Array.isArray(m.form.hp_rolls) ? m.form.hp_rolls.slice(0, want) : [];
  while (have.length < want) have.push(evalDice(have.length === 0 ? dice.first : dice.per));
  m.form.hp_rolls = have;
  return form;
}

// Fetched once, when first needed. Not in the boot payload - see
// functions/api/character-creator/catalogs/traits.js for the measurement.
let traitLoad = null;
function loadMorphusTables() {
  if (S.traitTables) return Promise.resolve(S.traitTables);
  if (!traitLoad) {
    traitLoad = api('catalogs/traits?catalog=morphus')
      .then((res) => { S.traitTables = morphusTables(res.rows || []); S.traitError = null; return S.traitTables; })
      .catch((err) => { S.traitError = err.message || String(err); throw err; })
      .finally(() => { traitLoad = null; });
  }
  return traitLoad;
}

// What `characters.second_form` is created holding: the form's rolls and every
// resolved table entry with its sub-choice and dice. Undefined for a class with
// no Morphus, so the create request is the same as it always was.
function secondFormPayload() {
  const form = ensureMorphusForm();
  if (!form) return undefined;
  return {
    active: 'first',
    form_rolls: S.morphus.form.form_rolls,
    hp_rolls: S.morphus.form.hp_rolls,
    results: S.traitTables ? morphusResults(S.traitTables, S.morphus.decisions) : [],
    sdc_current: null, hp_current: null,
  };
}

// Why the step cannot be left yet, or null. The tables are part of the class:
// a half-generated Morphus is not a character the book describes.
function morphusBlocker() {
  if (!morphusForm()) return null;
  if (!S.traitTables) return S.traitError ? 'The Morphus tables did not load' : 'Loading the Morphus tables';
  const st = replayMorphus(S.traitTables, S.morphus.decisions);
  if (st.problems.length) return 'This Morphus no longer matches the tables: start over';
  if (st.awaiting != null) return `Choose how ${st.steps[st.awaiting].row.name} looks`;
  if (!st.done) {
    // What is queued NOW: a route resolved later can add more.
    const left = st.queue.filter((q) => !q.optional).length;
    return st.next?.optional ? 'Roll again, or skip it' : `${left} table${left === 1 ? '' : 's'} still to resolve so far`;
  }
  return null;
}

// Every handler goes through here: the engine throws, with a reason, on anything
// its rules refuse, and the reason is shown rather than swallowed.
function morphusAct(fn) {
  try {
    ensureMorphusForm();
    S.morphus.decisions = fn(S.traitTables, S.morphus.decisions);
    S.morphusError = null;
  } catch (err) {
    S.morphusError = err.message || String(err);
  }
  render();
}
const morphusRoll = () => morphusAct((T, d) => rollNext(T, d));
const morphusRollAll = () => morphusAct((T, d) => rollUntilBlocked(T, d));
const morphusPick = (key) => morphusAct((T, d) => pickNext(T, d, key));
const morphusSkip = () => morphusAct((T, d) => skipNext(T, d));
const morphusUndo = () => morphusAct((T, d) => undoLast(d));
function morphusSub(index, choice) {
  morphusAct((T, d) => {
    const row = replayMorphus(T, d).steps[index]?.row;
    return chooseSub(T, d, index, row?.sub_choices?.[+choice]);
  });
}
async function morphusRestart() {
  if (S.morphus.decisions.length && !(await confirmDialog('Start the Morphus over? Every table result and its rolls are discarded.',
    { okLabel: 'Start over', cancelLabel: 'Keep the rolls', danger: true }))) return;
  morphusAct(() => []);
}

// An entry's own choice - spider or scorpion, where the nails are - as a select.
// Drawn in its result, and again in the Next panel while it is the choice the
// generator is waiting on, so the control is where the player is looking.
function subChoiceSelect(step, id) {
  const r = step.row;
  const d = step.decision;
  if (!Array.isArray(r?.sub_choices) || !r.sub_choices.length) return '';
  return `<div class="rowline"><label class="small" for="${id}">Choose</label>
    <select id="${id}" onchange="morphusSub(${step.index}, this.value)"
      ${d.sub_choice == null ? 'class="needs-choice"' : ''}>
      <option value=""${d.sub_choice == null ? ' selected' : ''} disabled>&mdash; choose &mdash;</option>
      ${r.sub_choices.map((c, ci) => `<option value="${ci}"${c === d.sub_choice ? ' selected' : ''}>${esc(c)}</option>`).join('')}
    </select></div>`;
}

const band = (r) => `${String(r.roll_low).padStart(2, '0')}-${r.roll_high === 100 ? '00' : String(r.roll_high).padStart(2, '0')}%`;
const pageRef = (r) => (r?.page ? `<span class="muted small">p.${esc(r.page)}</span>` : '');

// One entry's effects and Horror Factor, in words.
function morphusEffects(row, rolls = {}, omit = []) {
  const parts = effectParts(row, rolls, omit).map((p) => (p.omitted
    ? `<s title="The 1D6 gave this bonus to another animal">${esc(p.text)}</s>` : esc(p.text)));
  const hf = horrorPart(row, rolls);
  if (hf) parts.push(`<b>${esc(hf)}</b>`);
  if (row.kind === 'route' || row.kind === 'combination') {
    const to = (row.routes || []).map((r) => `${r.count > 1 ? `${r.count}&times; ` : ''}${esc(r.table)}`).join(', ');
    if (to) parts.unshift(`&rarr; ${to}`);
  }
  return parts.join(' &middot; ');
}

function morphusBook(row) {
  const text = [row.description, row.route_rule, row.note].filter(Boolean);
  if (!text.length) return '';
  return `<details class="small"><summary class="muted">What the book says</summary>
    ${text.map((t) => `<p class="small">${esc(t)}</p>`).join('')}</details>`;
}

// The running Morphus, through the SAME fold the sheet endpoint uses, so the
// numbers here are the numbers the sheet's Morphus toggle will draw.
function morphusPreview(form) {
  const rolled = rolledAll();
  const p = poolsPayload();
  const character = {
    level: S.level, attributes: S.attrs, attribute_bonuses: rolled.attributes,
    rolled_bonuses: rolledBonusesPayload(rolled),
    hp_max: p.hp ?? null, sdc_max: p.sdc ?? null, second_form: secondFormPayload(),
  };
  const view = secondFormView({ cls: S.cls, character, rows: S.traitTables.byKey });
  if (!view) return '';
  const facade = derive.effective(S.attrs || {}, derive.classBonuses(S.cls, S.level, rolled));
  const first = esc(form.first_name || 'first form');
  const second = esc(form.name || 'second form');
  const hf = view.horror_factor_parts;
  // One compact cell per number, first form beside second, so the step's own
  // controls stay above the fold - a ten-row table here pushed the Roll button
  // off a 1024px screen in the first render.
  const cell = (k, a, b) => `<div class="morphus-stat"><span class="k">${k}</span>
    <span class="v">${a ?? '&mdash;'} &rarr; <b>${b ?? '&mdash;'}</b></span></div>`;
  return `<div class="panel-inset morphus-preview">
    <h3>${second} so far <span class="muted small">&mdash; ${first} &rarr; ${second}, as the sheet's toggle will show</span></h3>
    <div class="morphus-stats">
      ${ATTRS.map((a) => cell(a, facade[a], view.attributes[a])).join('')}
      ${cell('S.D.C.', p.sdc, view.sdc_max)}${cell('H.P.', p.hp, view.hp_max)}
      ${cell('Horror Factor', null, view.horror_factor)}
    </div>
    <p class="muted small">Horror Factor: ${hf.set != null ? `set to ${hf.set} by a result` : `base ${hf.base ?? 0}`}${
      hf.added ? ` + ${hf.added} from the tables` : ''}${hf.max != null ? `, capped at ${hf.max}` : ''}.
      The ${second}'s own dice: ${Object.entries(S.morphus.form.form_rolls?.pools || {}).map(([k, v]) => `${k === 'sdc' ? 'S.D.C.' : k} ${v}`).join(', ') || 'none'};
      hit point rolls ${(S.morphus.form.hp_rolls || []).join(', ') || 'none'}.</p>
  </div>`;
}

function renderMorphus() {
  const form = morphusForm();
  const nav = (blocker) => `<div class="nav"><button class="btn btn-ghost" onclick="prevStep()">&larr; Back</button>
    ${blocker ? `<span class="nav-why">${esc(blocker)}</span>` : ''}
    <button class="btn btn-primary" ${blocker ? 'disabled' : ''} onclick="nextStep()">Skills &rarr;</button></div>`;
  if (!form) { $('app').innerHTML = nav(null); return; }
  if (!S.traitTables) {
    $('app').innerHTML = `<div class="panel"><h2>${esc(form.name || 'Morphus')}</h2>
      ${S.traitError
        ? `<p class="err">The tables did not load: ${esc(S.traitError)}</p>
           <p><button class="btn" onclick="S.traitError = null; render()">Try again</button></p>`
        : '<p class="muted">Loading the tables&hellip;</p>'}</div>${nav(morphusBlocker())}`;
    if (!S.traitError) loadMorphusTables().then(() => { if (S.step === ST.MORPHUS) render(); }, () => render());
    return;
  }

  const T = S.traitTables;
  const decisions = S.morphus.decisions;
  const st = replayMorphus(T, decisions);
  const results = morphusResults(T, decisions);
  const omitOf = new Map();
  st.steps.filter((s) => s.row).forEach((s, i) => omitOf.set(s.index, results[i]?.omit || []));
  const combos = new Map(animalCombinations(T, decisions).map((c) => [c.index, c]));
  const label = (s) => (s.row ? s.row.name : 'nothing');

  const resolved = st.steps.map((s) => {
    const d = s.decision;
    const from = s.item.origin != null ? `for ${esc(label(st.steps[s.item.origin]))}` : 'where every Morphus starts';
    if (s.skipped) {
      return `<li class="morphus-step"><span class="muted small">${esc(s.item.table)} Table, ${from}</span>
        <div>Skipped the optional roll.</div></li>`;
    }
    const r = s.row;
    const how = d.how === 'roll' ? `rolled <b>${d.roll ?? '?'}</b>` : 'picked';
    const ignored = (d.rerolls || []).length
      ? `<div class="muted small">Ignored: ${d.rerolls.map((x) => `${x.roll}${x.key ? ` (${esc(T.byKey.get(x.key)?.name || x.key)})` : ''}`).join(', ')}
         &mdash; ${esc([...new Set(d.rerolls.map((x) => x.why))].join('; '))}</div>` : '';
    const choices = subChoiceSelect(s, `morphus-sub-${s.index}`);
    const combo = combos.get(s.index);
    const comboHtml = combo?.bonuses
      ? `<div class="small">1D6 for each bonus (printed 93-94; not added together):
          ${combo.bonuses.map((b) => {
            const animal = combo.slots[b.slot].find((x) => x.row.kind === 'effect') || combo.slots[b.slot][0];
            // The label effectParts gives the same bonus, so the two lines agree.
            const [g, k] = b.path.split('.');
            const name = effectParts({ bonuses: { [g]: { [k]: 0 } } })[0]?.text.replace(/ \+0$/, '') || k;
            return `${esc(name)} ${b.die} &rarr; ${esc(animal?.row?.name || `animal ${b.slot + 1}`)}`;
          }).join('; ')}</div>`
      : combo ? '<div class="muted small">Its bonuses are settled by 1D6 each once every animal is rolled.</div>' : '';
    return `<li class="morphus-step">
      <span class="muted small">${esc(r.table_name)} Table, ${from} &middot; ${how}</span>
      <div><b>${esc(r.name)}</b> <span class="muted small">${band(r)}</span> ${pageRef(r)}</div>
      <div class="small">${morphusEffects(r, d.rolls, omitOf.get(s.index)) || '<span class="muted">No number a sheet adds</span>'}</div>
      ${ignored}${choices}${comboHtml}${morphusBook(r)}
    </li>`;
  }).join('');

  let current = '';
  if (st.problems.length) {
    current = `<div class="advisory"><b>This Morphus no longer replays against the tables</b>, which have
      changed since it was built: ${esc(st.problems[0])}. Start over to build it again.</div>`;
  } else if (st.awaiting != null) {
    const waiting = st.steps[st.awaiting];
    current = `<div class="panel-inset" id="morphus-next">
      <h3>Choose for ${esc(waiting.row.name)} ${pageRef(waiting.row)}</h3>
      <p class="muted small">The book leaves this to the player, and nothing more is rolled or picked until it is answered.</p>
      ${subChoiceSelect(waiting, 'morphus-sub-now')}
    </div>`;
  } else if (st.next) {
    const item = st.next;
    const originRow = item.origin != null ? st.steps[item.origin]?.row : null;
    const { offered, excluded } = entriesFor(T, st.steps, item);
    const intro = T.intro.get(item.table);
    const later = st.queue.slice(1).filter((q) => !q.optional).map((q) => q.table);
    const why = [...new Map(excluded.map((e) => [e.says, e])).values()].map((e) =>
      `<li>${excluded.filter((x) => x.says === e.says).map((x) => `${esc(x.row.name)} <span class="muted">${band(x.row)}</span>`).join(', ')}
        &mdash; ${esc(e.says)} <span class="muted">(printed ${esc(e.page)})</span></li>`).join('');
    current = `<div class="panel-inset" id="morphus-next">
      <h3>Next: the ${esc(item.table)} Table ${intro ? pageRef(intro) : ''}</h3>
      <p class="muted small">${originRow ? `For <b>${esc(originRow.name)}</b>${originRow.kind === 'combination' ? ` (roll ${item.slot + 1})` : ''}.` : 'Every Morphus starts here.'}
        ${item.optional ? 'This roll is optional.' : ''}
        ${later.length ? `Still to come: ${later.map(esc).join(', ')}.` : ''}</p>
      ${intro?.description ? `<p class="small">${esc(intro.description)}</p>` : ''}
      <p><button class="btn btn-primary" onclick="morphusRoll()">🎲 Roll on this table</button>
        ${item.optional ? '<button class="btn btn-ghost" onclick="morphusSkip()">Skip it</button>'
          : '<button class="btn btn-ghost" onclick="morphusRollAll()">Roll the rest</button>'}</p>
      <p class="small">Or pick one:</p>
      <div class="morphus-picks">${offered.map((r) => `<div class="chkrow morphus-pick">
        <button class="btn btn-sm" data-key="${esc(r.key)}" onclick="morphusPick(this.dataset.key)">Take</button>
        <span><b>${esc(r.name)}</b> <span class="muted small">${band(r)}</span></span>
        <div class="small" style="flex-basis:100%">${morphusEffects(r) || '<span class="muted">No number a sheet adds</span>'}</div>
        <div style="flex-basis:100%">${morphusBook(r)}</div>
      </div>`).join('')}</div>
      ${why ? `<p class="muted small" style="margin-top:8px">Not offered, and rerolled if the dice land on them:</p><ul class="small">${why}</ul>` : ''}
    </div>`;
  } else {
    current = '<p class="ok">Every table is resolved.</p>';
  }

  $('app').innerHTML = `
  <div class="panel">
    <h2>${esc(form.name || 'Morphus')} <span class="muted small">&mdash; the tables, printed 91-106</span></h2>
    <p class="muted small">Every table is &ldquo;roll or select&rdquo; (printed 91): roll any step, pick any step, or mix
      the two. Wherever an entry sends you, that table comes next.</p>
    ${morphusPreview(form)}
    ${S.morphusError ? `<p class="err">${esc(S.morphusError)}</p>` : ''}
    ${current}
    <p style="margin-top:10px">
      <button class="btn btn-sm btn-ghost" ${decisions.length ? '' : 'disabled'} onclick="morphusUndo()">&#8630; Undo last</button>
      <button class="btn btn-sm btn-ghost" ${decisions.length ? '' : 'disabled'} onclick="morphusRestart()">Start over</button>
    </p>
    ${resolved ? `<h3>Results <span class="muted small">&mdash; in the order they were decided</span></h3>
      <ol class="morphus-steps">${resolved}</ol>` : ''}
  </div>
  ${nav(morphusBlocker())}`;
}

// The Advancement step — everything the levels above 1 earn.
//
// Placed AFTER Powers rather than woven through the earlier steps, because by
// this point the level-1 character is complete — which is exactly the input
// buildProposal takes. "Start at level 6" is therefore not a second system: it
// is build at 1, then run the engine the live level-up already uses.
//
// Batched by default with a section per level, so a player who wants six levels
// resolved in one click gets that and one who wants to roll each level's hit
// points separately gets that too.
function renderAdvancement() {
  const cls = S.cls;
  const gained = S.level - 1;
  const skillGrants = skillGrantsFor(cls, 1, S.level);
  const spells = spellGrantsFor(cls, 1, S.level);
  const psionics = psionicGrantsFor(cls, 1, S.level);

  // Totals first: this is the summary the step opens on.
  const poolTotals = {};
  for (const per of Object.values(S.levelPools)) {
    for (const [f, v] of Object.entries(per)) poolTotals[f] = (poolTotals[f] || 0) + v;
  }
  const poolLabel = { hp_max: 'H.P.', sdc_max: 'S.D.C.', mdc_max: 'M.D.C.', ppe_max: 'P.P.E.', isp_max: 'I.S.P.' };
  const poolSummary = Object.entries(poolTotals)
    .map(([f, v]) => `<span class="tag">${poolLabel[f] || f} +${v}</span>`).join(' ');

  // Skills held since level 1 advance; this says by how much without listing
  // forty rows, because the per-skill arithmetic is on the sheet afterwards.
  const advancing = skillsAtLevelOne().filter((sk) => sk.pct && sk.per_level).length;

  $('app').innerHTML = `
  <div class="panel">
    <h2>Advancement <span class="muted small">— levels 2 to ${S.level}</span></h2>
    <p class="muted small">${gained} ${gained === 1 ? 'level' : 'levels'} of growth, itemised by the
      level that earned each part. Open a level to roll its dice on their own.</p>

    <div class="panel-inset">
      <h3>What ${esc(cls.name)} gains</h3>
      <p class="small">${poolSummary || '<span class="muted">No pool grows per level for this class.</span>'}</p>
      <p class="small muted">${advancing} ${advancing === 1 ? 'skill advances' : 'skills advance'}
        by their per-level step. A skill picked at a later level starts at its catalog base
        instead — it is new, not back-dated.</p>
      <button class="btn btn-sm btn-ghost" onclick="rerollAdvancement()">🎲 Re-roll every level</button>
    </div>

    ${levelSections(skillGrants, spells, psionics)}
    ${skillPickBlock(skillGrants)}
    ${advPowerBlock('spell', spells)}
    ${advPowerBlock('psi', psionics)}
  </div>
  <div class="nav"><button class="btn btn-ghost" onclick="goStep(ST.POWERS)">&larr; Back</button>
  <button class="btn btn-primary" onclick="nextStep()">${
    stepApplies(ST.PURCHASES) ? 'Purchases' : 'Details'} &rarr;</button></div>`;
}

// The skill picks the levels granted, one row of slots per grant.
//
// A select per slot rather than the Skills step's filtered checkbox list: a
// grant is typically one or two picks, and a full picker for two choices is
// more machinery than the choice deserves. The filtering rule is identical —
// categoryAllows, the same helper the Skills step and the server validator
// share — so what is offered here is what is legal there.
//
// Leaving a slot blank is allowed. It banks as a pending pick and the sheet
// shows it unspent, exactly as an unspent level-up grant does: creating a
// character is never blocked on choosing a skill.
function skillPickBlock(grants) {
  if (!grants.length) return '';
  const taken = takenNames();
  const spent = picksSpent();
  const total = grants.reduce((n, g) => n + g.count, 0);

  const body = grants.map((g) => {
    const gk = grantKey('skill', g);
    const chosen = S.levelPicks[gk] || [];
    const slots = Array.from({ length: g.count }, (_, slot) => {
      const mine = new Set(chosen.filter((_, i) => i !== slot).map((n) => String(n).toLowerCase()));
      const options = S.skillCatalog
        .filter((sk) => inSystem(sk))
        .filter((sk) => !g.categories || categoryAllows(g.categories, sk))
        // A Hand to Hand style is offered here only where it costs exactly the
        // one pick a slot is: a class that states no price, or prices it at 1.
        // Anything dearer, free, or not offered is bought on the Skills step,
        // where the related allowance can be charged properly - the note under
        // the heading says so. A slot cannot hold "two picks" and this step is
        // not where to invent the control that could.
        .filter((sk) => !isHandToHand(sk.name) || sk.name === chosen[slot]
          || [undefined, 1].includes(handToHandCost(psiClass(), sk.name)))
        .filter((sk) => {
          const key = String(sk.name).toLowerCase();
          return (!taken.has(key) && !mine.has(key)) || sk.name === chosen[slot];
        })
        .sort((a, b) => (a.category || '').localeCompare(b.category || '') || a.name.localeCompare(b.name));
      return `<div class="rowline">
        <select aria-label="Level ${g.level} ${g.kind === 'secondary' ? 'secondary' : 'related'} skill, pick ${slot + 1} of ${g.count}"
          onchange="setLevelPick('${gk}', ${slot}, this.value)">
          <option value="">— leave for later —</option>
          ${options.map((sk) => `<option value="${esc(sk.name)}"${
            chosen[slot] === sk.name ? ' selected' : ''}>${esc(sk.name)}${
            sk.category ? ` (${esc(sk.category)})` : ''}</option>`).join('')}
        </select>
      </div>`;
    }).join('');

    const where = g.categories
      ? g.categories.map((c) => categoryLabel(c)).join(', ')
      : 'any skill';
    return `<p class="small" style="margin-top:10px"><b>Level ${g.level}</b> —
      ${g.count} ${g.kind === 'secondary' ? 'secondary' : 'related'} ${g.count === 1 ? 'pick' : 'picks'}
      <span class="muted">from ${esc(where)}</span></p>${slots}`;
  }).join('');

  return `<div class="panel-inset" id="level-skill-picks">
    <h3>Skill picks <span class="muted small">— ${spent} of ${total} chosen</span></h3>
    <p class="muted small">Anything left blank is banked and waits on the character sheet.</p>
    ${psiClass().skills?.hand_to_hand ? `<p class="muted small">A Hand to Hand style this class
      prices at more than one pick is bought on the Skills step, not here.</p>` : ''}
    ${body}
  </div>`;
}

async function setLevelPick(gk, slot, name) {
  const list = S.levelPicks[gk] || (S.levelPicks[gk] = []);
  // The slot being written is excepted, so changing it from one Hand to Hand
  // style to another is not asked to replace the value it is overwriting.
  const mine = (r) => r.at === 'level' && r.gk === gk && r.slot === slot;
  if (name && !(await makeRoomForHandToHand(name, { except: mine }))) { render(); return; }
  list[slot] = name || null;
  render();
}

// New spells and psionic powers the levels earn.
//
// `unknown` is not the same answer as none, and this is the one place a player
// finds out which they have. A class whose definition states no per-level rule
// says so plainly rather than showing an empty list that reads as "this class
// learns nothing" — see js/leveling.js.
function advPowerBlock(kind, grant) {
  if (!grant.applicable) return '';
  const isSpell = kind === 'spell';
  const label = isSpell ? 'Spells' : 'Psionic powers';

  if (grant.unknown) {
    return `<div class="panel-inset">
      <h3>${label} per level</h3>
      <p class="warn">This class's definition does not record how many ${
        isSpell ? 'spells' : 'powers'} it learns at each level, so none are offered here.
        The books do state it for most classes — re-import the class with
        <code>${isSpell ? 'spells_per_level' : 'powers_per_level'}</code>, or add them by hand
        on the sheet afterwards. Nothing is guessed.</p>
    </div>`;
  }
  if (!grant.total) return '';

  return isSpell ? spellGrantBlock(grant) : psiGrantBlock(grant);
}

// Spells, one picker PER GRANT.
//
// Not one batched set, because the spell levels a grant may draw from can
// depend on the level that earned it - a Ley Line Walker's two spells at level
// 2 are capped at spell level 2 even though its starting twelve came from
// levels 1-4. Batching them would quietly let the level-2 pair be filled with
// level-4 spells, which is over-permissive in a way nobody would notice.
//
// The cap is ENFORCED rather than advised: a spell's level is a mechanical rule
// like a psychic tier, not a table judgement like a skill category. Out-of-cap
// spells are not in the list at all.
function spellGrantBlock(grant) {
  const taken = Object.values(S.levelSpells).flat().filter(Boolean);
  const blocks = grant.grants.map((g) => {
    const gk = grantKey('spell', g);
    const chosen = S.levelSpells[gk] || [];
    const levels = spellLevelsForGrant(S.cls, g.level, g.slot);
    const names = spellNamesForGrant(S.cls, g.level, g.slot);
    const note = grantNote(S.cls, 'spell', g.level, g.slot);
    // Everything already held: the class's own, the level-1 picks, and every
    // other grant's. A spell is learned once.
    const heldElsewhere = new Set([...S.spells, ...taken.filter((n) => !chosen.includes(n))]
      .map((n) => n.toLowerCase()));
    // A named list is the tightest restriction. It carries a level cap as well
    // only where its entry asks for one - spellLevelsForGrant returns null for
    // every other list slot - so `levels` is applied beside the list rather
    // than dropped (BOOK-INGEST-AUDIT F61).
    const named = names && new Set(names.map((n) => n.toLowerCase()));
    // A level-gated grant reaches a tradition's spells only where the class
    // allows it (BOOK-INGEST-AUDIT F57); a named list is untouched.
    const traditions = spellTraditionsAllowed(S.cls);
    // A spell this system retells is offered as the retelling only.
    const retold = retoldSpells(S.spellCatalog, S.system, traditions);
    const pool = S.spellCatalog.filter((sp) => inSystem(sp)
      && (named ? (named.has(String(sp.name).toLowerCase()) && (!levels || levels.includes(sp.level)))
                : ((!levels || levels.includes(sp.level)) && spellTraditionAllowed(sp, traditions)
                   && !retold.has(String(sp.name).toLowerCase())))
      && !heldElsewhere.has(String(sp.name).toLowerCase()));
    // A name the catalog does not carry would silently shrink the list, so say
    // so — the same reasoning the psionic named list already uses.
    const unknownNamed = names
      ? names.filter((n) => !S.spellCatalog.some((x) => String(x.name).toLowerCase() === n.toLowerCase()))
      : [];
    const cap = named ? `a list of ${names.length}${levels ? `, spell levels ${levels.join(', ')}` : ''}`
      : levels ? `spell levels ${levels.join(', ')}` : 'any spell level';
    return `<p class="small" style="margin-top:12px"><b>Level ${g.level}</b> — ${g.count}
      ${g.count === 1 ? 'spell' : 'spells'} <span class="muted">from ${esc(cap)}</span></p>
      ${note ? `<p class="attr-note">${esc(note)} — the catalog cannot check this one, so it is
        yours to honour.</p>` : ''}
      ${unknownNamed.length ? `<p class="attr-note">${unknownNamed.length} named
        ${unknownNamed.length === 1 ? 'spell is' : 'spells are'} not in the catalog yet:
        ${esc(unknownNamed.join(', '))}.</p>` : ''}
      ${spellGroupRows(pool, g.count, 'spell-adv', gk)}`;
  }).join('');

  return `<div class="panel-inset">
    <h3>Spells — ${taken.length}/${grant.total}</h3>
    <p class="muted small">Each level's spells are chosen from the levels that level allows.
      A spell already known is not offered again.</p>
    ${blocks}
  </div>`;
}

// Psionic powers, one picker PER GRANT — for the same reason spells are.
//
// This was one batched set, with a comment saying no book states which level a
// given power had to be learned at. The Mystic says otherwise: its starting
// powers come from Sensitive and Healing, and the ones at levels 4 and 8 come
// from SUPER. Batching them would offer Super powers against every slot.
//
// A grant's categories REPLACE the class's rather than narrowing them. Tier is
// enforced by category here, so a grant naming Super is the book granting a
// major psychic an exception to it - intersecting would throw that away.
function psiGrantBlock(grant) {
  const taken = Object.values(S.levelPsi).flat().filter(Boolean);
  const blocks = grant.grants.map((g) => {
    const gk = grantKey('psionic', g);
    const chosen = S.levelPsi[gk] || [];
    const cats = psionicCategoriesForGrant(S.cls, g.level, g.slot);
    const note = grantNote(S.cls, 'psionic', g.level, g.slot);
    const heldElsewhere = new Set([...S.psi, ...taken.filter((n) => !chosen.includes(n))]
      .map((n) => n.toLowerCase()));
    const pool = advPsiPool(cats, g.from).filter((x) => !heldElsewhere.has(String(x.name).toLowerCase()));
    const listed = Array.isArray(g.from) && g.from.length;
    return `<p class="small" style="margin-top:12px"><b>Level ${g.level}</b> — ${g.count}
      ${g.count === 1 ? 'power' : 'powers'}
      <span class="muted">from ${esc(listed ? `a list of ${g.from.length}` : cats ? cats.map(categoryLabel).join(', ') : 'any category')}</span></p>
      ${note ? `<p class="attr-note">${esc(note)} — the catalog cannot check this one.</p>` : ''}
      ${psiGroupRows(pool, g.count, 'psi-adv', gk)}`;
  }).join('');

  return `<div class="panel-inset">
    <h3>Psionic powers — ${taken.length}/${grant.total}</h3>
    <p class="muted small">Each level's powers come from the categories that level allows.
      A power already known is not offered again.</p>
    ${blocks}
  </div>`;
}

// The psionic pool a grant may draw from, minus what the character already
// holds — a power cannot be learned twice.
//
// `cats` overrides the class's own when a grant names its own categories, and
// `from`, the grant's own named list, replaces both (BOOK-INGEST-AUDIT F65): the
// Healing Shaman's listed Super powers sit outside every category it has.
function advPsiPool(cats = null, from = null) {
  const cls = psiClass();
  const psi = psiConfig(cls);
  if (!psi) return [];
  const tier = cls.psionics.type;
  const allowed = cats || psi.cats;
  // A named list is the class saying exactly which powers its STARTING picks
  // come from; a grant naming its own categories is a later, different rule and
  // is not narrowed by that list. A grant naming its own LIST is that rule
  // stated by name.
  const listed = Array.isArray(from) && from.length ? from : null;
  const named = listed ? new Set(listed.map((n) => String(n).toLowerCase()))
    : !cats && psi.from && new Set(psi.from.map((n) => n.toLowerCase()));
  // categoryAllows rather than a plain includes: a category entry may narrow
  // itself with `only` / `except` since F16, and that is the same grammar and
  // the same function the skill pickers use.
  const inCategory = named
    ? S.psiCatalog.filter((x) => inSystem(x) && named.has(String(x.name).toLowerCase()))
    : S.psiCatalog.filter((x) => inSystem(x) && categoryAllows(allowed, x));
  // The per-power tier gate applies here exactly as it does at level 1. Out-of
  // tier powers stay unselectable rather than becoming an override, which is
  // the deliberate asymmetry with skill categories: those get bent at the
  // table, psychic tiers do not.
  return inCategory.filter((x) => derive.meetsTier(tier, x.min_tier) && !S.psi.includes(x.name));
}

// One collapsed section per level, saying what that level alone contributed.
function levelSections(skillGrants, spells, psionics) {
  const poolLabel = { hp_max: 'H.P.', sdc_max: 'S.D.C.', mdc_max: 'M.D.C.', ppe_max: 'P.P.E.', isp_max: 'I.S.P.' };
  let out = '';
  for (let lvl = 2; lvl <= S.level; lvl++) {
    const pools = S.levelPools[lvl] || {};
    const bioE = bioERolledAt(lvl);
    const rolled = [...Object.entries(pools).map(([f, v]) => `${poolLabel[f] || f} +${v}`),
      ...(bioE ? [`Bio-E +${bioE}`] : [])].join(' · ');
    const earned = [
      ...skillGrants.filter((g) => g.level === lvl)
        .map((g) => `${g.count} ${g.kind === 'secondary' ? 'secondary' : 'related'} skill ${g.count === 1 ? 'pick' : 'picks'}`),
      ...spells.grants.filter((g) => g.level === lvl).map((g) => `${g.count} new ${g.count === 1 ? 'spell' : 'spells'}`),
      ...psionics.grants.filter((g) => g.level === lvl).map((g) => `${g.count} new psionic ${g.count === 1 ? 'power' : 'powers'}`),
    ];
    out += `<details class="lvl-row" id="lvl-row-${lvl}" ${advOpenLevel === lvl ? 'open' : ''}>
      <summary><b>Level ${lvl}</b> <span class="muted small">${esc(rolled || 'no pool growth')}${
        earned.length ? ' · ' + esc(earned.join(', ')) : ''}</span></summary>
      <div class="rowline" style="margin-top:8px">
        <button class="btn btn-sm btn-ghost" onclick="rerollAdvancement(${lvl})">🎲 Re-roll level ${lvl} only</button>
        <span class="muted small">Rolling one level leaves every other level exactly as it stands.</span>
      </div>
      ${bioELevelHtml(lvl)}
    </details>`;
  }
  return out;
}

// The dice half, rolled ONCE and kept — everything else this step shows is
// deterministic and is recomputed on every render.
//
// One proposal per level rather than one for the whole span, which is what
// makes a single level re-rollable. Each level's growth is independent of the
// pool's running total (the proposal reports from/to and only the difference is
// kept), so every call starts from the level-1 character.
function rollAdvancement(force = false, onlyLevel = null) {
  if (!S.cls || S.level <= 1) return;
  if (!force && !onlyLevel && Object.keys(S.levelPools).length) return;
  // Pools are computed lazily, and Review used to be the first step that needed
  // them. This one comes earlier: without it every pool is null here, the
  // proposal skips them all, and the step reports that six levels grew nothing.
  if (!S.pools) computePools();
  const base = characterAtLevelOne();
  for (let lvl = 2; lvl <= S.level; lvl++) {
    if (onlyLevel && onlyLevel !== lvl) continue;
    const p = buildProposal({ ...base, level: lvl - 1 }, S.cls, lvl);
    S.levelPools[lvl] = Object.fromEntries(
      Object.entries(p.pools).map(([f, v]) => [f, v.to - v.from]));
  }
}

function rerollAdvancement(level) {
  rollAdvancement(!level, level || null);
  rerollBioELevels(level || null);
  render();
}

// A Splicer's constructs re-roll with the level (plan sys-03 row 15b): that
// level's Bio-E row, or every row from level 2 up when no level is named, and
// nothing else. What each level bought is kept and the ledger re-spent from it
// (js/bio-e-builder.js withSpending); a roll that no longer pays for it is the
// Bio-E findings' to name, never a purchase dropped behind the player.
function rerollBioELevels(only) {
  if (!S.cls || !(S.bioE || []).length) return;
  const levels = [];
  for (let lvl = 2; lvl <= S.level; lvl++) if (!only || only === lvl) levels.push(lvl);
  if (!levels.length) return;
  S.bioE = rollBioE(S.cls, chiAttrs(), S.level, { keep: S.bioE, levels })
    .map((e) => withSpending(e, S.bioECatalog));
}

// The level-1 character, in the shape buildProposal reads. Its pools must be
// non-null or the proposal skips them — a class whose H.P. the wizard never
// rolled has nothing to grow.
function characterAtLevelOne() {
  const pools = S.pools || {};
  return {
    level: 1,
    hp_max: pools.hp ?? null, sdc_max: pools.sdc ?? null, mdc_max: pools.mdc ?? null,
    ppe_max: pools.ppe ?? null, isp_max: pools.isp ?? null,
    skills: skillsAtLevelOne(),
  };
}

// The Occupation step, chosen after the dice.
//
// Rolling before the occupation is known admits a state the old order could not
// reach: a stat block that fails the occupation's minimums. Both classes'
// minimums apply and the stricter of each wins, so a shortfall is only knowable
// here — and it is answered with a re-roll of the failing attribute, never with
// a refusal. See docs/plans/13-rcc-first-wizard.md.
function renderOccupation() {
  const blocker = occBlocker();
  const short = minimumShortfalls();
  $('app').innerHTML = `
  <div class="panel">
    <h2>${esc(classSlotLabel(S.system, 'occ', 'Occupation'))} <span class="muted small">— what ${esc(S.rcc?.name || 'this character')} trained as</span></h2>
    ${occPicker()}
    ${S.occ ? abilityPicker('occ') : ''}
    ${sdcBackgroundPicker()}
    ${shortfallPanel(short)}
    ${rerollLog()}
  </div>
  <div class="nav"><button class="btn btn-ghost" onclick="goStep(ST.ATTRIBUTES)">&larr; Back</button>
  ${blocker ? `<span class="nav-why">${esc(blocker)}</span>` : ''}
  <button class="btn btn-primary" ${blocker ? 'disabled' : ''} onclick="nextStep()">${
    stepApplies(ST.MORPHUS) ? esc(morphusForm().name || 'Morphus') : 'Skills'} &rarr;</button></div>`;
}

// What blocks this step: the ability's occupation pick, and a class minimum the
// dice did not meet.
//
// THE MINIMUM USED TO WARN HERE AND BLOCK ON THE ATTRIBUTES STEP, so which of
// the two a player met depended only on the order they chose their classes in -
// O.C.C.-first knew the class by step 2 and blocked, race-first did not learn it
// until step 4 and warned. Same character, same shortfall, two experiences.
// UI-AUDIT F54.
//
// It blocks in both places now, for one reason: **the save refuses it either
// way.** `_lib/validate-character.js` returns `attribute_minimum` as a blocking
// violation and the create endpoint answers 422. A step that says "you may
// continue" and then cannot save is the same defect F53 corrected in the docs,
// one level up.
//
// THIS DOES NOT REVERSE THE OCCUPATION DOCTRINE that a mismatch warns and never
// refuses, which is what made it look like a dilemma. That doctrine is about
// pairings the SERVER ALLOWS - a race and an occupation a book discourages. An
// attribute minimum is not one of those. Hard rule, soft rule; the wizard now
// draws the line where the server draws it.
//
// It is not a dead end either: shortfallPanel() below offers a re-roll of the
// failing attribute and has since it was written, which is why the block can
// land here at all.
function occBlocker() {
  const need = abilityOccOptions(S.rcc, S.abilities);
  if (need && (!S.occ || !need.options.includes(S.occ))) {
    return `Choose an occupation for ${need.name} to continue.`;
  }
  // The occupation's own pick groups (F125), offered on this step: what each
  // owes at creation, counted per group as the Race step counts the race's.
  const occCls = occAbilityClass();
  if (occCls) {
    const held = abilityGroupCounts(occCls, S.abilities);
    const owed = abilityGroups(occCls)
      .reduce((n, g, gi) => n + Math.max(0, abilityGroupOwed(g) - (held[gi] || 0)), 0);
    if (owed > 0) {
      return `Choose ${owed} more ${owed === 1 ? 'power' : 'powers'} for ${occCls.name} to continue.`;
    }
  }
  // Guarded on S.occ to match shortfallPanel: without an occupation there is no
  // panel and no re-roll button, so blocking would be a disabled button with
  // nowhere to go - the exact thing wizard-and-sheet.md warns against.
  const short = S.occ ? minimumShortfalls() : [];
  if (short.length) {
    const names = short.map((s) => s.attr).join(', ');
    return `${names} ${short.length === 1 ? 'is' : 'are'} below the minimum, and the save would be refused. Re-roll below, or choose another occupation.`;
  }
  return '';
}

// Attributes the composed minimums now ask more of than the dice gave. Compared
// against the ROLLED value rather than the bonused one, which is how the
// Attributes step already reads a class minimum — the two must not disagree.
function minimumShortfalls() {
  const reqs = S.cls?.attribute_requirements || {};
  return ATTRS
    .filter((a) => reqs[a] != null && S.attrs[a] != null && S.attrs[a] < reqs[a])
    .map((a) => ({ attr: a, have: S.attrs[a], need: reqs[a] }));
}

function shortfallPanel(short) {
  if (!S.occ || !short.length) return '';
  const occName = S.classes.find((c) => c.id === S.occ)?.name || 'this occupation';
  return `<div class="panel-inset" id="minimum-shortfall">
    <h3>Below ${esc(occName)}'s minimum</h3>
    <p class="muted small">Your race and your occupation both set minimums and the stricter of
      each applies, so this is the first step that could know. Re-roll the attribute that fell
      short, or go back and choose an occupation this character meets.</p>
    ${short.map(({ attr, have, need }) => `<div class="chkrow">
      <button class="btn btn-sm" onclick="rerollForMinimum('${attr}')">
        🎲 Re-roll ${attr} <span class="muted">(${esc(S.cls?.attribute_dice?.[attr] || '3d6')})</span></button>
      <span><b>${attr} ${have}</b> <span class="muted">— needs ${need}+, short by ${need - have}</span></span>
    </div>`).join('')}
    <p class="warn">This step will let you carry on, but the save at the end will not: a
      character below its class minimum is refused, the GM's own included.</p>
  </div>`;
}

// Every assisted roll, shown as one. A number that came from a second attempt
// should not sit on the sheet looking like what the dice said first.
function rerollLog() {
  if (!S.minRerolls?.length) return '';
  return `<p class="small muted" style="margin-top:10px"><b>Re-rolled for a minimum:</b>
    ${S.minRerolls.map((r) => `${r.attr} ${r.from} → ${r.to}`).join(' &middot; ')}
    <br>Recorded on the character once it is saved.</p>`;
}

// Re-rolls ONE attribute, with the race's dice for it, and the result stands.
// Rejected on purpose: re-rolling the whole block (throws away good rolls to
// fix one bad one) and quietly raising the attribute to the minimum (several
// books instruct exactly that, and it would leave a number on the sheet that no
// dice produced).
function rerollForMinimum(attr) {
  const from = S.attrs[attr];
  S.attrMethods[attr] = 'roll';
  setRoll(attr);
  S.minRerolls.push({
    attr, from, to: S.attrs[attr],
    need: (S.cls?.attribute_requirements || {})[attr] ?? null,
    occ: S.classes.find((c) => c.id === S.occ)?.name || null,
  });
  render();
}

// The Attributes step
function renderAttributes() {
  const classBonus = derive.classBonuses(skillBonusClass(), S.level, rolledAll());
  // Split out so the label can say where a bonus came from. Once skills fold
  // into the same block, "+2 from Glitter Boy" is a lie whenever the +2 is
  // Boxing's - and an attribute bonus the player cannot trace is worse than
  // one shown a step later, which is what this change set out to fix.
  const classOnlyBonus = derive.classBonuses(S.cls, S.level, rolledAll());
  const reqs = S.cls.attribute_requirements || {};
  const maxes = S.cls.attribute_maximums || {};
  const spent = pbSpent();
  const rows = ATTRS.map((a) => {
    const m = method(a);
    const v = S.attrs[a];
    const dice = S.cls.attribute_dice?.[a];
    let control;
    if (attrAbsent(a)) {
      // No method select and no control at all: there is nothing to roll, buy
      // or type. Offering a disabled input would still read as "a value goes
      // here", which is the impression this exists to remove.
      return `<tr><td><b>${a}</b></td><td colspan="2"><span class="muted">—</span></td>
        <td><span class="attr-note">${esc(S.cls.name)} has no ${a}</span></td></tr>`;
    }
    if (m === 'roll') {
      // An exceptional roll is rare enough that an unexplained 24 off a 3d6
      // reads as a bug, and the second die — earned only by rolling a six on
      // the first — reads as one even when it is correct. So show the working.
      const r = S.attrRolls[a];
      const why = r
        ? ` <span class="attr-note ok">${esc(r.notation)} ${r.base}${r.modifier ? (r.modifier > 0 ? '+' : '') + r.modifier : ''}
            · exceptional +${r.exceptional.join(', +')}</span>` : '';
      control = `<button class="btn btn-sm" onclick="doRoll('${a}')">Roll ${esc(dice || '3d6')}</button> <b>${v ?? '—'}</b>${why}`;
    } else if (m === 'point') {
      control = `<button class="btn btn-sm btn-ghost" onclick="pbAdj('${a}',-1)">−</button> <b>${v ?? PB_BASE}</b>
                 <button class="btn btn-sm btn-ghost" onclick="pbAdj('${a}',1)">+</button>`;
    } else {
      control = `<input type="number" min="1" max="40" value="${v ?? ''}" aria-label="${a} value" onchange="manualSet('${a}', this.value)">`;
    }
    const req = reqs[a] ? `<span class="attr-note ${v != null && v < reqs[a] ? 'err' : 'ok'}">need ${reqs[a]}+</span>` : '';
    // A cap is ADVISORY here and the row says so, because the step does not
    // block on it and the server does not refuse it (F32, taken as a warning
    // to match `AUDIT.md` F2). `warn` rather than `err`: red beside a number
    // the app will accept reads as "you cannot continue", which is the lie the
    // Occupation step's own warning had to be corrected for (UI-AUDIT F2).
    const cap = maxes[a] != null
      ? `<span class="attr-note ${v != null && v > maxes[a] ? 'caution' : 'ok'}">${maxes[a]} or less</span>` : '';
    // "racial dice" stopped being true for a class that SUPERSEDES its race
    // (F11): the Cosmo-Knight's transformation takes whichever of the two is
    // higher per attribute, so the expression beside P.S. is usually the
    // occupation's and the one beside M.E. may still be the race's. Calling
    // both racial would be a small lie in the one place a player checks the
    // number against the book.
    const diceLabel = S.occ && S.cls?.supersedes_race ? 'transformed dice' : 'racial dice';
    // A class bonus is shown here but never rolled into the stored value — what
    // gets saved is what was rolled, and the bonus is added wherever the number
    // is actually used.
    const add = classBonus.attributes[a];
    const floor = classBonus.attribute_minimums?.[a];
    // A dice bonus reads the same as a flat one here; what differs is that the
    // number was rolled, which the class name beside it already implies.
    const raised = v != null && floor != null && (v + (add || 0)) < floor;
    // Where it came from: the class, the skills taken so far, or both.
    const fromClass = classOnlyBonus.attributes[a] || 0;
    const fromSkills = (add || 0) - fromClass;
    const source = !fromSkills ? esc(S.cls.name)
      : (!fromClass ? 'skills taken' : `${esc(S.cls.name)} + skills taken`);
    const boost = add && v != null
      ? ` <span class="attr-note ok">${add > 0 ? '+' : ''}${add} from ${source} = ${v + add}</span>` : '';
    const floorNote = raised
      ? ` <span class="attr-note ok">minimum ${floor} for ${esc(S.cls.name)}</span>` : '';
    return `<tr><td><b>${a}</b></td>
      <td><select aria-label="${a} method" onchange="setMethod('${a}', this.value)">
        <option value="roll" ${m === 'roll' ? 'selected' : ''}>Random roll</option>
        <option value="point" ${m === 'point' ? 'selected' : ''}>Point-buy</option>
        <option value="manual" ${m === 'manual' ? 'selected' : ''}>Manual entry</option>
      </select></td>
      <td>${control}</td><td>${req}${cap ? ' ' + cap : ''}${boost}${floorNote}${dice ? ` <span class="attr-note">${diceLabel}: ${esc(dice)}</span>` : ''}</td></tr>`;
  }).join('');

  const { missing, unmet, over, why: attrWhy } = attributesBlocker();
  const usesPB = ATTRS.some((a) => method(a) === 'point');
  const canNext = !attrWhy;
  // The panel already warns about missing values and unmet minimums, and this
  // repeats them beside the button on purpose: the button is where you look
  // when you are stuck, and a warning further up the page is not an answer to
  // "why can't I continue". Overspending point-buy had NO warning at all —
  // only a number turning red — so that case is new information.

  $('app').innerHTML = `
  <div class="panel">
    <h2>Attributes <span class="muted small">— ${esc(S.cls.name)}</span></h2>
    <div class="rowline">
      <span class="muted small">Set all to:</span>
      <button class="btn btn-sm btn-ghost" onclick="setAllMethod('roll')">Random</button>
      <button class="btn btn-sm btn-ghost" onclick="setAllMethod('point')">Point-buy</button>
      <button class="btn btn-sm btn-ghost" onclick="setAllMethod('manual')">Manual</button>
      <button class="btn btn-sm" onclick="rollAll()">🎲 Roll all random</button>
    </div>
    ${usesPB ? `<p class="small">Point-buy pool: <b class="${over ? 'err' : ''}">${PB_POOL - spent}</b> / ${PB_POOL} left
      <span class="muted">(start 8 · +1 costs 1 pt to 15, 2 pts to 18 · floor 3 · house rule)</span></p>` : ''}
    <table><tr><th>Attr</th><th>Method</th><th>Value</th><th></th></tr>${rows}</table>
    ${missing.length ? `<p class="warn">Still needed: ${missing.join(', ')}</p>` : ''}
    ${unmet.length ? `<p class="warn err">Class minimum not met: ${unmet.map(([k, v]) => `${k} ${v}+`).join(', ')}</p>` : ''}
    ${S.cls.attribute_dice && usesPB ? `<p class="muted small">Note: point-buy/manual ignore racial attribute dice — the class minimums are still enforced.</p>` : ''}
  </div>
  <div class="nav"><button class="btn btn-ghost" onclick="goStep(ST.RACE)">&larr; Back</button>
  ${attrWhy ? `<span class="nav-why">${esc(attrWhy)}</span>` : ''}
  <button class="btn btn-primary" ${canNext ? '' : 'disabled'} onclick="nextStep()">${
    stepApplies(ST.OCCUPATION) ? 'Occupation' : stepApplies(ST.MORPHUS) ? esc(morphusForm().name || 'Morphus')
      : 'Skills'} &rarr;</button></div>`;
}
// A roll's breakdown is cleared whenever the value stops being that roll —
// otherwise "exceptional +4" hangs beside a number the player typed by hand.
function setMethod(a, m) { S.attrMethods[a] = m; if (m !== 'roll') S.attrRolls[a] = null; if (m === 'point') S.attrs[a] = S.attrs[a] ?? PB_BASE; attrsChanged(); render(); }
// The bulk buttons skip an absent attribute, or "Point-buy" would hand a
// machine person the PB_BASE constitution its book denies it, and "Roll all"
// would leave it holding a value from a method it has no row for.
function setAllMethod(m) { ATTRS.filter((a) => !attrAbsent(a)).forEach((a) => { S.attrMethods[a] = m; if (m !== 'roll') S.attrRolls[a] = null; if (m === 'point') S.attrs[a] = S.attrs[a] ?? PB_BASE; }); attrsChanged(); render(); }
function doRoll(a) { setRoll(a); render(); }
async function rollAll() {
  // Rolls already on the table are not thrown away by one stray click.
  if (ATTRS.some((a) => typeof S.attrs?.[a] === 'number')
    && !(await confirmDialog('Roll every attribute again? The values already here are replaced.',
      { okLabel: 'Roll again', cancelLabel: 'Keep these', danger: true }))) return;
  rollAllNow();
}
function rollAllNow() { ATTRS.filter((a) => !attrAbsent(a)).forEach((a) => { S.attrMethods[a] = 'roll'; setRoll(a); }); render(); }
function manualSet(a, v) { const n = parseInt(v, 10); S.attrs[a] = Number.isFinite(n) && n > 0 ? n : null; S.attrRolls[a] = null; attrsChanged(); render(); }
function pbAdj(a, delta) {
  const cur = S.attrs[a] ?? PB_BASE;
  const next = cur + delta;
  if (next < PB_FLOOR || next > PB_CAP) return;
  S.attrs[a] = next;
  S.attrRolls[a] = null;
  if (pbSpent() > PB_POOL && delta > 0) { S.attrs[a] = cur; return; }
  attrsChanged();
  render();
}

// The Skills step
// A catalog row belongs to this build's system, or to no system at all.
// NULL/blank means unrestricted, which is how skills.systems has always read and
// is now how spells, psionics and gear read too. A Palladium Fantasy spell
// chapter must not offer its spells to a Rifts mage. A psionic power held under
// another game also belongs here once this one prices it: `priced_in`, from
// js/psionic-costs.js.
function inSystem(row) {
  const sys = row?.system;
  return !sys || sys === 'both' || sys === S.system || !!row.priced_in?.includes(S.system);
}

// A forbidden skill is never offered rather than offered and rejected: the
// books state these limits per category, so a player should not be able to
// build most of a character before being told a pick was never legal.
// Another game's skill is offered only when these categories NAME it in an
// `only` list - the class's own word, for this grant alone (namedByOnly).
function catalogFor(categories) {
  return S.skillCatalog.filter((sk) =>
    categoryAllows(categories, sk) &&
    (!sk.systems || sk.systems.includes(S.system) || namedByOnly(categories, sk)));
}
// The Secondary picks: unbounded by the class, bounded by the GAME where it
// says so (Splicers printed 186, js/categories.js). Filtered after catalogFor
// rather than handed to it: an `only` list there would let another game's row
// past the game filter (namedByOnly), and this list only ever narrows.
// test/checks/character-validation.mjs cuts this and catalogFor out of the file.
function secondaryCatalog() {
  const cats = secondaryCategoriesFor(S.system);
  return catalogFor(null).filter((sk) => categoryAllows(cats, sk));
}
// Single definition, shared with the server-side validator — the two copies
// drifted once already.
const isGroup = isChoiceGroup;

// Name -> catalog entry, built once per catalog load. The skills step performs
// one lookup per rendered skill and re-renders on every toggle, so a linear
// scan here is the difference between constant and quadratic work.
let _skillIndex = null;
function skillByName() {
  if (!_skillIndex) _skillIndex = new Map(S.skillCatalog.map((sk) => [sk.name, sk]));
  return _skillIndex;
}

// The skill catalog as THIS GAME prints it (BOOK-INGEST-AUDIT.md F83).
//
// Heroes Unlimited is a different game and gives every skill its own figure,
// disagreeing with the catalog on nearly every name they share - Computer
// Operation at 60% against 40%. The count is deliberately not written here; it
// was wrong twice, and `docs/operations.md`'s clean-run table is the one copy a
// test pins. A class can state an absolute for a skill it NAMES, and
// the Heroes Unlimited classes do - but a choice group's `bonus:` adds to
// whatever the picked row holds, and there is nowhere in a class to put the
// book's own number for a skill the player chooses.
//
// Derived from the RAW catalog every time, never from the last derivation:
// switching systems mid-build must not leave one game's substitutions under
// another's. `applySystemBases` returns new objects and mutates nothing, so
// the raw rows survive to be derived from again.
function applySkillSystem() {
  const raw = S.skillCatalogRaw || [];
  const mine = (S.skillSystemBases || []).filter((b) => b.system === S.system);
  S.skillCatalog = applySystemBases(raw, systemBaseMap(mine));
  // The index is name -> row, and the rows have just been replaced.
  _skillIndex = null;
  // And this game's own I.S.P. prices (BOOK-INGEST-AUDIT.md F102) - Hypnotic
  // Suggestion is 6 in Rifts and 2 in Heroes Unlimited. Same rule as above:
  // derived from the raw rows every time. Every psionic picker reads
  // S.psiCatalog and stores `p.isp` as the pick's cost, so substituting here
  // is the whole of the wizard's half.
  const costs = (S.psionicSystemCosts || []).filter((c) => c.system === S.system);
  S.psiCatalog = applyPsionicCosts(S.psiCatalogRaw || [], psionicCostMap(costs));
}

// How each of a class's related-skill FLOORS is doing, given the picks made so
// far. BOOK-INGEST-AUDIT.md F6: classes say "select N other skills, but at
// least two must be selected from espionage", and until `minimums` existed the
// picker offered every pick freely and left the rule in a note.
//
// NO COUNT HERE, AND THAT IS THE POINT. Six comments across this repo each
// carried a fixed number of classes and a fixed number of books. Both figures
// were wrong - thirty and five by the time anyone looked - and both had moved
// twice in two days. RETRO-AUDIT R17 dropped them rather than correcting them,
// because nothing pins any of these sentences - the
// smoke suite pins the README's catalog counts and not this sentence. If you
// want the number, derive it: parse every class and count the ones whose
// `occ_related_skills.minimums` is non-empty. Do NOT string-match `minimums:`,
// which also matches `attribute_minimums:` on fifteen classes.
//
// The server refuses a set that can no longer reach a floor; this is the
// DISPLAY, so the player learns it at the moment of the pick rather than at the
// moment of the save. It counts and reports and blocks nothing - one rule, one
// enforcement point, which is the pair this file has been burnt by splitting
// before.
//
// Categories come from the CATALOG row, not from the class's own list: the
// class names a category it allows, and whether a given skill belongs to it is
// the catalog's answer. The same rule the server validator follows.
//
// BOTH ARGUMENTS HAVE TO MATCH THE SERVER, and RETRO-AUDIT R18 is about what
// happens when only one of them does. This used to pass
// `occ_related_skills.count` as the allowance and `S.related` alone as the
// picks held. Both were narrower than the server's view, and the two errors
// cancelled: the wizard over-warned, which is wrong but safe.
//
// Fixing only the allowance would have been WORSE THAN THE BUG. Wide on one
// side and narrow on the other, the wizard would fall silent on a build the
// server refuses - a Ley Line Walker who spends both level-3 picks off-Science
// gets HTTP 422 while the review step says nothing. A missed alarm beats a
// false one only for whoever is not holding the character.
//
// So the allowance grows with the level, exactly as `relatedAllowance` does
// server-side, AND the level-granted picks count toward the floors, because
// `levelPickRows()` writes them with `type: 'related'` and the validator reads
// every related-typed row.
function relatedFloors(cls) {
  const index = skillByName();
  const held = [
    ...S.related.map((n) => index.get(n)?.category),
    ...levelPickRows().filter((r) => r.type === 'related').map((r) => r.category),
  ];
  return relatedFloorStatus(cls, held, relatedAllowance(cls, S.level));
}

// "at least 2 Espionage (1) and 2 Rogue (0)" - the running total per floor,
// beside the running total for the whole list.
function floorsHtml(cls) {
  const { floors } = relatedFloors(cls);
  if (!floors.length) return '';
  const one = (f) => `<span class="${f.met ? 'muted' : 'warn'}">${f.have}/${f.count} `
    + `${esc(f.categories.join(' or '))}</span>`;
  return `<p class="attr-note">The book sets a floor per category: ${floors.map(one).join(', ')}.
    These come OUT OF the picks above, not on top of them, and a character that
    cannot still reach them is refused on save.</p>`;
}

// Class files may omit base/per_level for a required skill — sourcebook class
// pages usually state only the bonus, with the base living in the skill table.
// Fall back to the catalog so imported classes still show real percentages.
// `base` states the percentage outright; `bonus` adds to whatever the skill's
// own base is. A choice group needs the second: "three languages of choice at
// +30%" cannot be one number, because the members of a category start at
// different percentages. Writing 80 there gave every pick 80 regardless.
//
// A non-percentile skill (a W.P., hand to hand) stays at zero: a percentage
// bonus has nothing to modify, exactly as the I.Q. bonus already works.
function resolveSkill(name, explicit = {}) {
  // Exact catalog hit first, and only a MISS in the `Language:` family falls
  // back to the Other row's numbers — the same resolution rule the related and
  // secondary picker applies through `find()` in skillsAtLevelOne(). It is here
  // too because a choice group can now produce `Language: Elven`, which is a
  // real skill on the character and has no catalog row of its own by design. It
  // resolved to `{}` and saved at 0% +0/lvl: a language the class granted, on
  // the sheet, worth nothing and never advancing.
  const cat = skillByName().get(name)
    || (isFamilyName(name) ? (skillByName().get(otherRowFor(name)) || {}) : {});
  // A base a book states as an attribute times a multiplier — "P.P. number x5%"
  // (BOOK-INGEST-AUDIT.md F2). skillBase() falls back to the stored `base`
  // whenever there is no formula, so every row without one is unaffected.
  // The arithmetic is classSkillNumbers' (js/leveling.js), shared with the NPC
  // generator.
  return { ...classSkillNumbers(cat, explicit, S.attrs), category: cat.category || 'Class' };
}

// Names already spoken for: fixed class skills, every choice-group pick made so
// far, and anything chosen as related/secondary.
function takenNames() {
  const occ = (S.cls.skills?.occ_skills || [])
    .filter((s) => !isGroup(s)).map((s) => String(s.name).toLowerCase());
  const groups = Object.values(S.groupPicks).flat().map((n) => String(n).toLowerCase());
  return new Set([...occ, ...groups, ...S.related.map((n) => n.toLowerCase()), ...S.secondary.map((n) => n.toLowerCase())]);
}

// Every Hand to Hand style on the character, by every route, IN THE ORDER
// skillsPayload() emits its rows - fixed class skills, choice-group picks,
// related, secondary, programs, then the picks later levels earned. The order
// is the contract: oneHandToHand() keeps the last of equals, so reading the
// routes in a different order here would have the Skills step strike through
// one style while the save kept the other. `at` is where the row lives, so a
// replaced PICK can be taken back out of the list it was made on.
function handToHandHeld() {
  if (!S.cls) return [];
  const occ = S.cls.skills?.occ_skills || [];
  const rows = [];
  for (const s of occ) {
    if (!isGroup(s) && isHandToHand(s.name)) rows.push({ name: s.name, type: 'occ', at: 'class' });
  }
  occ.forEach((s, gi) => {
    if (!isGroup(s)) return;
    for (const n of S.groupPicks[gi] || []) {
      if (isHandToHand(n)) rows.push({ name: n, type: 'occ', at: 'group', gi });
    }
  });
  for (const n of S.related) if (isHandToHand(n)) rows.push({ name: n, type: 'related', at: 'related' });
  for (const n of S.secondary) if (isHandToHand(n)) rows.push({ name: n, type: 'secondary', at: 'secondary' });
  for (const r of [...programSkills(), ...namedProgramSkills()]) {
    if (isHandToHand(r.name)) rows.push({ name: r.name, type: 'program', at: 'program' });
  }
  for (const [gk, list] of Object.entries(S.levelPicks || {})) {
    (list || []).forEach((n, slot) => {
      if (n && isHandToHand(n)) rows.push({ name: n, type: 'related', at: 'level', gk, slot });
    });
  }
  return rows;
}

// The styles that are on the character's lists and will NOT be on the saved
// character, lower-cased, mapped to what replaced each. Derived, never stored:
// a class-granted style cannot be removed from the class, so "replaced" has to
// be something the save works out - and working it out every time means a
// restored draft, a changed class or an un-ticked pick cannot leave a stale
// answer behind. Un-tick the upgrade and the granted style is simply back.
function handToHandReplaced() {
  const { kept, dropped } = oneHandToHand(handToHandHeld());
  return new Map(dropped.map((r) => [String(r.name).toLowerCase(), kept.name]));
}

// Asked at the moment a Hand to Hand style is about to be taken while another
// is held. False means the player said no and nothing may change.
//
// `except` names the slot being written, so changing a level pick from Expert
// to Martial Arts is not asked to replace the Expert it is overwriting.
//
// A CHOICE-GROUP pick is a grant, and a style the player spent a pick on beats
// a grant - so ticking one while a chosen style stands replaces nothing, and
// is not asked about. The Skills step shows it struck through instead.
//
// On yes, every other style the player CHOSE comes off the list it was made on
// and its pick is free again. A granted one stays where it is - it belongs to
// the class - and handToHandReplaced() keeps it off the character.
async function makeRoomForHandToHand(name, { granted = false, except = () => false } = {}) {
  if (!isHandToHand(name)) return true;
  const others = handToHandHeld().filter((r) => !except(r));
  const standing = oneHandToHand(others).kept;
  if (!standing) return true;
  const standingChosen = standing.type === 'related' || standing.type === 'secondary';
  if (granted && standingChosen) return true;
  // The price rides along for a style being BOUGHT. A choice-group pick is the
  // class handing the style over, and costs what any group pick costs: nothing.
  const terms = granted ? {} : {
    cost: handToHandCost(psiClass(), name), condition: handToHandCondition(psiClass(), name),
  };
  if (!(await window.confirmDialog(replacePrompt(standing.name, name, !standingChosen, terms),
    { okLabel: `Replace ${standing.name}`, cancelLabel: `Keep ${standing.name}` }))) return false;
  if (granted) return true;
  for (const r of others) {
    // Spliced in place: toggleSkill() is holding a reference to the list.
    const list = r.at === 'related' ? S.related : r.at === 'secondary' ? S.secondary : null;
    if (list) list.splice(list.indexOf(r.name), 1);
    else if (r.at === 'level') S.levelPicks[r.gk][r.slot] = null;
  }
  return true;
}

// The class with the bonuses its SKILLS grant folded in.
//
// Boxing is "+1 attack per melee, +2 parry & dodge, +1 roll, +2 P.S." The sheet
// has applied those since the bonuses column landed, but the wizard did not:
// composeClass() runs on the Class step, before a single skill is chosen, so
// there is nothing to fold in at that point. The numbers appeared only after
// saving, which is the same values arriving late and reads as a bug.
//
// Deliberately a separate helper from psiClass() rather than an extension of
// it. They answer different questions — psiClass() resolves what the class IS
// once a rolled tier is known, this resolves what the character's own choices
// have added — and they are needed on different steps.
//
// takenNames() is the single source for "which skills does this character
// hold", already used by the pickers, so a skill counted here is exactly one
// the wizard shows as taken.
function skillBonusClass(level = S.level) {
  if (!S.cls) return S.cls;
  const held = takenNames();
  // A replaced Hand to Hand style is still on the class's list and is not on
  // the character, so its schedule must not be summed in with its successor's.
  // The successor is added by name because it may be a pick a later level
  // earned, which takenNames() does not span.
  for (const [gone, kept] of handToHandReplaced()) {
    held.delete(gone);
    held.add(String(kept).toLowerCase());
  }
  const rows = (S.skillCatalog || []).filter((sk) => held.has(String(sk.name).toLowerCase()));
  // Read at the level the character is being built at, as the sheet will read
  // it. This said "the wizard only ever builds a level 1 character" until
  // 2026-10-10, which stopped being true when the Advancement step arrived.
  const extra = bonusesFromSkills(rows, level, S.cls);
  if (!extra) return S.cls;
  return { ...S.cls, bonuses: sumBonusGroups(S.cls.bonuses, extra) };
}

// How many options a "pick N" group shows before it asks to be filtered or
// opened (UI-AUDIT F43).
const GROUP_SHORT = 8;

// A Military Occupational Specialty decides which skills the rest of this
// step lists, so it is asked first. Unchosen, the class's own O.C.C. skills
// are all there is - which is the honest state, not a broken one.
function skillsMosHtml(mosCfg) {
  // How many the class grants, and how many are held. A class asking for one is
  // every class that carried this key before BOOK-INGEST-AUDIT.md F82, and it
  // must read exactly as it did then - no count, no "0 of 1", just the buttons.
  const mosWant = mosCfg ? mosWanted() : 1;
  const mosHeld = (S.mos || []).length;
  return !mosCfg ? '' : `
    <div class="block">
      <h3>${esc(mosHeading(mosCfg, mosWant))}</h3>
      <div class="attr-note">${esc(mosCfg.note || (mosWant > 1
        ? `Select ${mosWant} areas of specialty. Every skill under each one is granted `
          + 'on top of the O.C.C. skills.'
        : 'Select one area of specialty. '
          + 'Every skill under it is granted on top of the O.C.C. skills.'))}</div>
      ${mosWant > 1 ? `<div class="attr-note"><b>${mosHeld} of ${mosWant} chosen.</b>${
        mosHeld >= mosWant ? ' Choosing another replaces the first.' : ''}</div>` : ''}
      <div class="pickgrid">
        ${(mosCfg.options || []).map((o) => {
          const id = o.id || o.name;
          const on = (S.mos || []).some((m) => String(m).toLowerCase() === String(id).toLowerCase());
          // A CATEGORY MAY BE AN OBJECT - `{ name, only, only_prefix, ... }` -
          // and this joined the raw list, so an MOS option restricting a
          // category rendered "3 from [object Object], [object Object]".
          // `categoryLabel` is what every other picker in this file uses, and
          // it shows the restriction rather than hiding it. A `from` list is
          // plain names and joins as it always did.
          const grants = (o.skills || []).map((x) => x.name
            || `${x.choose} from ${x.categories
              ? x.categories.map(categoryLabel).join(', ')
              : (x.from || []).map(skillOptionName).join(', ')}`).join(', ');
          // `sel`, NOT `on`. `styles.css` has one rule for a chosen .pick and
          // it is `.pick.sel`; this picker was the only place in the file
          // emitting `on`, so a chosen specialty computed to exactly the same
          // border and background as an unchosen one and has never been
          // visible. It mattered little while a class could choose one - the
          // list below changed, which was the feedback - and it matters a lot
          // now that four can be chosen out of fourteen.
          return `<button class="pick${on ? ' sel' : ''}" onclick="pickMos('${escJs(id)}')">
            <b>${esc(o.name)}</b><span class="attr-note">${esc(grants)}</span></button>`;
        }).join('')}
      </div>
    </div>`;
}

// A totem animal (BOOK-INGEST-AUDIT.md F56), asked here beside the MOS because
// what it grants first is skills, and the list below shows them. A select, not
// forty buttons: UI-AUDIT F43 is what drawing every option in full costs.
function skillsTotemHtml(totemCfg) {
  const totemPick = totemRow();
  const totemSkills = (t) => (Array.isArray(t?.skills) ? t.skills : [])
    .map((x) => x.name + (x.bonus ? ` (+${x.bonus}%)` : '')).join(', ');
  const totemBonuses = (b) => {
    const out = [];
    const plus = (v) => ((typeof v === 'number' && v < 0) || /^\s*-/.test(String(v)) ? String(v) : `+${v}`);
    for (const [k, v] of Object.entries(b?.attributes || {})) out.push(`${plus(v)} ${k}`);
    for (const [k, v] of Object.entries(b?.pools || {})) out.push(`${plus(v)} ${k.toUpperCase()}`);
    for (const [k, v] of Object.entries(b?.combat || {})) out.push(`${plus(v)} ${k.replace(/_/g, ' ')}`);
    for (const [k, v] of Object.entries(b?.saves || {})) {
      if (k !== 'other') out.push(`${plus(v)} vs ${k.replace(/_pct$/, '').replace(/_/g, ' ')}`);
    }
    for (const o of b?.saves?.other || []) out.push(`${plus(o.bonus)} ${o.label}`);
    return out.join(', ');
  };
  return !totemCfg ? '' : `
    <div class="block">
      <h3><label for="totem-pick">Totem animal</label></h3>
      <div class="attr-note">${esc(totemCfg.note || 'Pick one. Its skills are added to the O.C.C. skills, '
        + 'or +10% where the class already has one, and its bonuses apply for life.')}</div>
      <select id="totem-pick" onchange="pickTotem(this.value)">
        <option value=""${totemPick ? '' : ' selected'}>Choose a totem</option>
        ${(S.totemCatalog || []).map((t) => `<option value="${esc(t.slug)}"${totemPick?.slug === t.slug
          ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}
      </select>
      ${!totemPick ? '' : `
        <div class="attr-note"><b>Skills:</b> ${esc(totemSkills(totemPick) || 'none')}</div>
        <div class="attr-note"><b>Bonuses:</b> ${esc(totemBonuses(totemPick.bonuses) || 'none')}</div>
        ${totemPick.bonus_note ? `<div class="attr-note">${esc(totemPick.bonus_note)}</div>` : ''}
        ${totemCfg.powers && totemPick.powers ? `<div class="attr-note"><b>Totem Warrior powers,</b>
          giant animal form only: ${esc(totemPick.powers)}</div>` : ''}`}
    </div>`;
}

// One entry of the class's own skills: a fixed skill, or a "pick N of these"
// group with its fold, its filter and its options. A function of the step's
// Hand to Hand context, so it is made once per render and mapped over the list.
function skillsOccPartFor(ctx) {
  const { hthReplaced, hthLabel } = ctx;
  return (s, gi) => {
    const noteHtml = s.note ? `<div class="attr-note" style="margin:0 0 4px 18px">↳ ${esc(s.note)}</div>` : '';
    if (!isGroup(s)) {
      const r = resolveSkill(s.name, s);
      // A named skill with `choose` is taken that many times. `with` says what
      // each of those times is FOR - the Gunfighter's three W.P. Sharpshooting
      // specialties are one per weapon - and supplies the count when `choose`
      // is absent. BOOK-INGEST-AUDIT.md F49.
      const times = s.choose || (Array.isArray(s.with) ? s.with.length : 0);
      const withHtml = Array.isArray(s.with) && s.with.length
        ? `<div class="attr-note" style="margin:0 0 4px 18px">↳ ${esc(pairedWith(s.with))}</div>` : '';
      // A Hand to Hand style the player traded up from. Still the class's to
      // grant, so it stays listed - struck through, and saying what took its
      // place - rather than vanishing from a list headed "automatic".
      const gone = hthReplaced.get(String(s.name).toLowerCase());
      if (gone) {
        return { fixed: true, noted: !!(s.note || withHtml), replaced: `${s.name} replaced by ${gone}`,
          html: `<div class="chkrow muted">✘ <span><s>${esc(s.name)}</s>
            <span class="small">— replaced by ${esc(gone)}</span></span>
            <span class="pct">—</span></div>${withHtml}${noteHtml}` };
      }
      return { fixed: true, noted: !!(s.note || withHtml), html: `<div class="chkrow">✔ <span>${esc(s.name)}${times > 1 ? ` ×${times}` : ''}</span>
        <span class="pct">${r.base ? esc(r.base + '%' + (r.per_level ? ' +' + r.per_level + '/lvl' : '')) : '—'}</span></div>${withHtml}${noteHtml}` };
    }
    const picked = S.groupPicks[gi] || [];
    // Either an enumerated `from` list, or `categories` — "two piloting skills
    // of choice" resolves against the catalog.
    const listed = (s.from || []).length
      ? (s.from || []).map((raw) => (typeof raw === 'string' ? raw : raw?.name))
      : catalogFor(s.categories).map((sk) => sk.name);
    // A language picked through the Other row is stored under its own name, so
    // it is not in `listed` and would render nowhere — leaving the player no
    // way to un-pick it. Same synthesis the related/secondary picker does.
    const optionNames = listed.concat(
      picked.filter((n) => isFamilyName(n) && !isRepeatableRow(n) && !listed.includes(n)));

    // A category group offers the whole category, which includes skills this
    // very class already grants outright — the Chiang-Ku grants Advanced Math
    // and Art as fixed skills and then offers Science and Technical. Picking
    // one listed the skill twice and the save was refused with a duplicate.
    //
    // Anything already held is dropped from the options rather than shown
    // disabled: it is not a choice you might make, it is one you already have.
    // Everything the character already has by any route: the class's fixed
    // skills, picks made in OTHER choice groups, and the related and secondary
    // skills chosen on this same step. takenNames() is exactly that set, minus
    // this group's own picks — which must stay selectable so they can be
    // unticked.
    const mine = new Set((S.groupPicks[gi] || []).map((n) => String(n).toLowerCase()));
    const alreadyHeld = new Set([...takenNames()].filter((n) => !mine.has(n)));
    const available = optionNames.filter((name) => name && !alreadyHeld.has(String(name).toLowerCase()));
    const ui = S.groupUi[gi] || (S.groupUi[gi] = { open: false, all: false, filter: '' });
    const done = picked.length >= s.choose;
    const head = `<div class="chkrow"><b>Pick ${s.choose}</b>
      <span class="pct">${esc((s.categories || []).map(categoryLabel).join(', '))} ${picked.length}/${s.choose} chosen</span></div>`;
    // Satisfied and not reopened: what it chose, and the way back in.
    if (done && !ui.open) {
      return { fixed: false, html: `${head}${noteHtml}<div class="grp-done">
        <span>✔ ${esc(picked.map(hthLabel).join(', '))}</span>
        <button type="button" class="btn btn-sm btn-ghost" onclick="groupUi(${gi}, 'open', true)">Change</button></div>` };
    }
    const hits = new Set(Picker.filter(available.map((name) => ({ name })), ui.filter).map((r) => r.name));
    // A ticked option always stays visible, or filtering would look like
    // un-picking it - the same rule the related list follows.
    const visible = available.filter((n) => hits.has(n) || picked.includes(n));
    const capped = !ui.filter && !ui.all && visible.length > GROUP_SHORT;
    const list = capped ? visible.filter((n, i) => i < GROUP_SHORT || picked.includes(n)) : visible;
    // What the percentage column says. A group whose list gives an option its
    // OWN bonus (`{ name, bonus }`, BOOK-INGEST-AUDIT.md F135) is one where the
    // rows differ, so each row prints what picking it would store: the same
    // `skillGroupForPick` entry, through the same `resolveSkill`, that
    // skillsAtLevelOne() saves the pick by. The Psi-Stalker's two Pilot options
    // read 46% and 85% instead of two dashes and a note.
    //
    // A list of plain names with ONE group-wide `bonus` takes the same path: the
    // bonus adds to each skill's own base, so the rows differ there too, and
    // "Swimming or Fishing (+5%)" printed a dash on both while the pick stored
    // 55% (Nate, 2026-10-13). So does a list with no `base` at all: with neither
    // a base nor a bonus the pick is stored at the skill's own catalog figure,
    // and the row printed a dash over it - Cook saved at 35% +5/lvl (Nate,
    // 2026-10-14: show the catalog base). Only a `from` list that fixes a
    // `base`, and every `categories` group, print the group's own figure.
    const groupPct = s.base ? s.base + '%' + (s.per_level ? ' +' + s.per_level + '/lvl' : '') : '—';
    const ownBonus = optionNames.some((name) => skillGroupForPick(s, name) !== s);
    const fromList = (s.from || []).length > 0;
    const groupBonus = fromList && s.bonus != null;
    const catalogBase = fromList && s.base == null;
    const optionPct = (name) => {
      if (!ownBonus && !groupBonus && !catalogBase) return groupPct;
      const entry = skillGroupForPick(s, name);
      const r = resolveSkill(name, entry);
      return r.base ? r.base + '%' + (r.per_level ? ' +' + r.per_level + '/lvl' : '') : '—';
    };
    const opts = list.map((name) => {
      // The Other row is taken once PER LANGUAGE and never reads as already
      // picked, exactly as it does on the related/secondary picker. Without
      // this it is a plain checkbox, and "two languages of choice" produces a
      // character holding one skill literally called "Language: Other" — which
      // is what two Priests of Light in production are carrying.
      const repeatable = isRepeatableRow(name);
      const on = !repeatable && picked.includes(name);
      const blocked = !on && picked.length >= s.choose;
      const hint = repeatable
        ? ' <span class="muted small">— once per language; you will be asked which</span>' : '';
      return `<label class="chkrow" style="${blocked ? 'opacity:0.45' : 'cursor:pointer'}; margin-left:18px">
        <input type="checkbox" ${on ? 'checked' : ''} ${blocked ? 'disabled' : ''}
          data-act="group" data-group="${gi}" data-limit="${s.choose}" data-name="${esc(name)}">
        <span>${esc(hthLabel(name))}${hint}</span>
        <span class="pct">${esc(optionPct(name))}</span></label>`;
    }).join('');
    const filterBox = available.length > GROUP_SHORT
      ? Picker.inputHtml({ id: `grp-filter-${gi}`, value: ui.filter, shown: visible.length, total: available.length,
        label: `Filter the options for pick ${s.choose}${(s.categories || []).length
          ? ` (${(s.categories || []).map(categoryLabel).join(', ')})` : ''}` })
      : '';
    const more = capped
      ? `<button type="button" class="btn btn-sm btn-ghost grp-more" onclick="groupUi(${gi}, 'all', true)">Show all ${visible.length}</button>`
      : '';
    const close = done
      ? `<button type="button" class="btn btn-sm btn-ghost grp-more" onclick="groupUi(${gi}, 'open', false)">Done</button>`
      : '';
    return { fixed: false, html: `${head}${noteHtml}${filterBox}${opts}${more}${close}` };
  };
}

// The category gate already narrows these, which is why 128 skills has been
// survivable — but "Any category" on the secondary list is the whole catalog,
// and a checkbox list you have to scroll to search is not a search.
// A ticked skill always stays visible, or filtering would appear to un-pick it.
//
// A function of the step's context - what is already held, and the class's
// Hand to Hand terms - so one is made per render and called for each list.
function skillPickListFor(ctx) {
  const { effective, taken, hthReplaced, hthStanding, hthSurchargeOf } = ctx;
  return (catalog, chosen, kind, limit, query) => {
    // Custom languages exist on the character but not in the catalog, so the
    // concat below would never surface them — synthesize their rows from the
    // Other entry's numbers or a pick could not be seen or un-picked.
    const custom = chosen
      .filter((n) => isFamilyName(n) && !catalog.some((s) => s.name === n))
      .map((n) => ({ ...(skillByName().get(otherRowFor(n)) || {}), name: n }));
    const shown = Picker.filter(catalog, query)
      .concat(catalog.filter((s) => chosen.includes(s.name) && !Picker.match(s, query)))
      .concat(custom);
    if (!shown.length) return '<p class="muted small">Nothing matches that filter.</p>';
    // Grouped by category. "Any category" on the secondary list is the whole
    // catalog, and a flat run of 200+ checkboxes gives no sense of where you are
    // in it. Sorted by category then name so the headings come out in a stable
    // order rather than the catalog's.
    const ordered = [...shown].sort((a, b) =>
      (a.category || '￿').localeCompare(b.category || '￿')
      || (a.name || '').localeCompare(b.name || ''));
    const sizes = ordered.reduce((m, x) => { const g = x.category || 'Uncategorized';
      return m.set(g, (m.get(g) || 0) + 1); }, new Map());
    // EACH CATEGORY FOLDS (UI-AUDIT F43, widened while taking it). The "Pick N"
    // groups held 117 of the step's 811 checkboxes; this list and the secondary
    // one held nearly all the rest, every skill of every category drawn at once.
    // A category opens by itself when the filter has text - so typing still
    // reaches everything - or when it holds a skill already chosen, so a tick is
    // never out of sight. Otherwise its heading is a button, and opening one is
    // remembered in S.groupUi with the pick groups' folds. Presentation only.
    const q = String(query || '').trim();
    const chosenCats = new Set(shown.filter((s) => chosen.includes(s.name))
      .map((s) => s.category || 'Uncategorized'));
    let lastCat = null;
    return ordered.map((s) => {
      const cat = s.category || 'Uncategorized';
      const uiKey = `${kind}:${cat}`;
      const forced = !!q || chosenCats.has(cat);
      const open = forced || !!S.groupUi[uiKey]?.open;
      let head = '';
      if (cat !== lastCat) {
        head = forced
          ? `<div class="pick-group">${esc(cat)}<span class="pick-group-n">${sizes.get(cat)}</span></div>`
          : `<button type="button" class="pick-group pg-toggle" aria-expanded="${open}"
              onclick="groupUi('${escJs(uiKey)}', 'open', ${!open})">${esc(cat)}<span class="pick-group-n">${sizes.get(cat)}</span></button>`;
      }
      lastCat = cat;
      if (!open) return head;
      const on = chosen.includes(s.name);
      // Two reasons a row is blocked, and they used to render identically. The
      // cap explains itself: the counter above the list reads N/M chosen and
      // EVERY unpicked row dims at the same moment. Already-taken is the one
      // that looks arbitrary, because it dims a single row for a reason living
      // on a different list - takenNames() spans the O.C.C. skills, the group
      // picks and both pick lists. Only that branch earns a reason on the row.
      const held = !on && taken.has(s.name.toLowerCase());
      // A Hand to Hand style taken while another stands REPLACES it
      // (js/hand-to-hand.js), and the row says so before it is clicked - the
      // confirm that follows should not be the first the player hears of it.
      // When the one it replaces is a pick on THIS list the swap frees the
      // slot it fills, so a full list does not block it.
      const style = isHandToHand(s.name);
      const swapsFor = !on && !held && style ? hthStanding : null;
      const swapInList = swapsFor && chosen.includes(swapsFor.name);
      // What is left to spend if this row were ticked: the allowance, less every
      // OTHER row's pick, less nothing for a style this one would replace.
      const others = chosen.filter((n) => n !== s.name && !(swapInList && n === swapsFor.name));
      const left = limit - others.length - hthSurchargeOf(others);
      // Whether the row may be ticked, and why not, is js/hand-to-hand.js's: the
      // class's price, the list it is charged against and what is left to pay
      // it with. This function keeps the sentences.
      const { blocked, reason, price, condition } = handToHandBlock(effective, s.name, { kind, on, held, left });
      const priced = typeof price === 'number';
      const wrongList = reason === 'wrong_list';
      const notOffered = reason === 'not_offered';
      const tooDear = reason === 'too_dear';
      const gone = held && hthReplaced.get(s.name.toLowerCase());
      const terms = priced ? ` · ${costLabel(price)}${condition ? ` · ${condition} only` : ''}` : '';
      const hint = isRepeatableRow(s.name)
        ? ' <span class="muted small">— once per language; you will be asked which</span>'
        : gone ? ` <span class="muted small">— granted by the class, replaced by ${esc(gone)}</span>`
        : held ? ' <span class="muted small">— already on this character</span>'
        : wrongList ? ' <span class="muted small">— this class sells Hand to Hand for related skills, not secondary</span>'
        : notOffered ? ' <span class="muted small">— not a style this class offers</span>'
        : swapsFor ? ` <span class="muted small">— replaces ${esc(swapsFor.name)}${esc(terms)}</span>`
        : priced ? ` <span class="muted small">—${esc(terms.replace(/^ ·/, ''))}${tooDear ? ' · not enough picks left' : ''}</span>` : '';
      // The category is the heading now, so the row carries only its numbers.
      return head + `<label class="chkrow" style="${blocked ? 'opacity:0.45' : 'cursor:pointer'}">
        <input type="checkbox" ${on ? 'checked' : ''} ${blocked ? 'disabled' : ''}
          data-act="skill" data-kind="${kind}" data-name="${esc(s.name)}">
        <span>${esc(s.name)}${hint}</span>
        <span class="pct">${(() => {
          // F2: a formula row's percentage comes from the character's
          // attributes, not from the stored `base` — which is 0 on those rows
          // and would render as an em dash, telling the player that a skill
          // they can take and which the sheet will score has no percentage.
          const b = skillBase(s, S.attrs);
          return b ? b + '%' + (s.per_level ? ' +' + s.per_level + '/lvl' : '') : '—';
        })()}</span>
      </label>`;
    }).join('');
  };
}

// SKILL PROGRAMS (BOOK-INGEST-AUDIT.md F23(b)). Choose N CATEGORIES; every
// skill each one allows is granted at one fixed percentage.
//
// The count beside each name is computed through `catalogFor`, the same
// function the related pool uses, so what the label promises and what the
// pick grants come from one place. It is shown because "Technical" and
// "Domestic" grant 61 skills and 9, and a player choosing three of thirteen
// blind would have no way to tell.
function skillsProgramsHtml(programCfg) {
  return !programCfg ? '' : (() => {
    const offered = programCfg.categories || [];
    const chosen = S.programs.length;
    const rows = offered.map((entry) => {
      const name = categoryName(entry);
      const n = programRowsFor(entry).length;
      const on = S.programs.includes(name);
      const full = chosen >= programCfg.choose && !on;
      return `<div class="chkrow">
        <label class="${full ? 'muted' : ''}">
          <input type="checkbox" ${on ? 'checked' : ''} ${full ? 'disabled' : ''}
            onchange="toggleProgram('${escJs(name)}')">
          ${esc(categoryLabel(entry))}
        </label>
        <span class="pct">${n} skill${n === 1 ? '' : 's'}</span></div>`;
    }).join('');
    return `<div style="margin-top:14px">
      <h3>Skill programs — ${chosen}/${programCfg.choose}</h3>
      <p class="muted small">Each chosen program grants <b>every</b> skill it lists,
        at a flat ${esc(String(programCfg.base))}%${programCfg.per_level
          ? ` +${esc(String(programCfg.per_level))}%/lvl` : ' with no gain per level'}.</p>
      ${programCfg.note ? `<div class="attr-note">↳ ${esc(programCfg.note)}</div>` : ''}
      ${rows}
      ${chosen ? `<p class="muted small">Granting
        <b>${programSkills().length}</b> skills.</p>` : ''}
    </div>`;
  })();
}

// NAMED SKILL PROGRAMS PICKED BY KIND (js/named-programs.js, plan sys-04 row
// 16). Each slot the class states is its own list: "3 Espionage programs",
// then "1 program of any kind". A slot naming exactly as many programs as it
// takes is granted and only shown. Under a held program, each select-N part
// asks for its picks. The rule - what a slot accepts, what a program grants,
// what is still owed - is the module's, which the create endpoint also runs.
function skillsNamedProgramsHtml(cls) {
  const slots = programPickSlots(cls);
  if (!slots.length) return '';
  const held = heldPrograms(cls, S.programPicks, S.programCatalog, S.system);
  // The total a skill gets here, the slot's bonus included. A skill with no
  // percentage (a W.P., a Hand to Hand style) takes no bonus - skillsAtLevelOne
  // leaves it at 0 - so none is printed.
  const bonusText = (sk, slot) => {
    const bonus = programSkillBonus(sk, slot);
    return bonus && resolveSkill(sk.name, {}).base ? `+${bonus}%` : '';
  };
  const grantsOf = (row, slot) => decodeProgram(row).skills.filter((sk) => sk.choose_group == null)
    .map((sk) => `${sk.name} ${bonusText(sk, slot)}`.trim()).join(', ');
  const partsHtml = (row, slot) => {
    const prog = decodeProgram(row);
    const chosen = partsFor(S.programParts, prog.name);
    return prog.choose.map((part) => {
      const group = String(part.group);
      const names = chosen[group] || [];
      const full = names.length >= part.count;
      const opts = prog.skills.filter((sk) => String(sk.choose_group) === group).map((sk) => {
        const on = names.some((n) => n.toLowerCase() === String(sk.name).toLowerCase());
        return `<label class="chkrow" style="${full && !on ? 'opacity:0.45' : 'cursor:pointer'}; margin-left:36px">
          <input type="checkbox" ${on ? 'checked' : ''} ${full && !on ? 'disabled' : ''}
            onchange="toggleProgramPart('${escJs(prog.name)}', '${escJs(group)}', '${escJs(sk.name)}')">
          <span>${esc(sk.name)}</span>
          <span class="pct">${bonusText(sk, slot)}</span></label>`;
      }).join('');
      return `<div class="chkrow" style="margin-left:36px"><span class="muted small">Choose ${esc(String(part.count))}</span>
          <span class="pct">${names.length}/${esc(String(part.count))}</span></div>${opts}`;
    }).join('');
  };
  const slotHtml = (slot, i) => {
    const mine = held.filter((h) => h.slot === i);
    if (slotIsAutomatic(slot)) {
      return `<div class="chkrow"><b>${esc(slotLabel(slot))}</b>
          <span class="pct muted small">granted</span></div>`
        + mine.map((h) => `<div style="margin-left:18px">${h.row
          ? `<p class="muted small" style="margin:2px 0">${esc(h.name)}: ${esc(grantsOf(h.row, slot))}</p>${partsHtml(h.row, slot)}`
          : `<p class="attr-note">↳ ${esc(h.name)} is not in the catalog for this game.</p>`}</div>`).join('');
    }
    const offer = slotOffer(slot, S.programCatalog, S.system);
    const full = mine.length >= slot.count;
    const rows = offer.map((row) => {
      const on = mine.some((h) => h.name.toLowerCase() === String(row.name).toLowerCase());
      const elsewhere = !on && held.some((h) => h.name.toLowerCase() === String(row.name).toLowerCase());
      const off = (full && !on) || elsewhere;
      // What it grants in all: the listed skills, and the picks its parts ask for.
      const prog = decodeProgram(row);
      const n = prog.skills.filter((sk) => sk.choose_group == null).length
        + prog.choose.reduce((sum, part) => sum + (Number(part.count) || 0), 0);
      return `<label class="chkrow" style="${off ? 'opacity:0.45' : 'cursor:pointer'}; margin-left:18px">
          <input type="checkbox" ${on ? 'checked' : ''} ${off ? 'disabled' : ''}
            onchange="toggleNamedProgram(${i}, '${escJs(row.name)}')">
          <span>${esc(row.name)}${row.kind ? ` <span class="muted small">${esc(row.kind)}</span>` : ''}${
            elsewhere ? ' <span class="muted small">(taken in another slot)</span>' : ''}</span>
          <span class="pct">${n} skill${n === 1 ? '' : 's'}</span></label>${
          on ? `<p class="muted small" style="margin:2px 0 2px 36px">${esc(grantsOf(row, slot))}</p>${partsHtml(row, slot)}` : ''}`;
    }).join('');
    return `<div class="chkrow"><b>${esc(slotLabel(slot))}</b>
        <span class="pct">${mine.length}/${esc(String(slot.count))}</span></div>
      ${rows || '<p class="muted small" style="margin-left:18px">No program of this kind is in the catalog for this game yet.</p>'}`;
  };
  return `<div class="named-programs" style="margin-top:14px">
    <h3>Skill programs</h3>
    <p class="muted small">Each program grants every skill it lists, with its bonus. A skill two
      programs share keeps the better bonus.</p>
    ${slots.map(slotHtml).join('')}
  </div>`;
}

// What the named programs grant, for skillsAtLevelOne (js/wizard-rules.js).
function namedProgramSkills() {
  const cls = psiClass();
  if (!programPickSlots(cls).length) return [];
  return programGrants(heldPrograms(cls, S.programPicks, S.programCatalog, S.system), S.programParts);
}

// The first thing still owed on the named programs, or '' when none is.
function namedProgramBlocker() {
  const cls = psiClass();
  if (!programPickSlots(cls).length) return '';
  const found = programFindings({ cls, picks: S.programPicks, parts: S.programParts,
    catalog: S.programCatalog, system: S.system });
  return found.length ? found[0].message + '.' : '';
}

function toggleNamedProgram(slotIndex, name) {
  const cls = psiClass();
  const slot = programPickSlots(cls)[slotIndex];
  if (!slot || slotIsAutomatic(slot)) return;
  const key = String(name).toLowerCase();
  const picks = (S.programPicks || []).filter((p) => p && programPickSlots(cls)[p.slot]);
  const i = picks.findIndex((p) => p.slot === slotIndex && String(p.name).toLowerCase() === key);
  if (i >= 0) {
    picks.splice(i, 1);
    // Its parts go with it, so a program picked again asks again.
    const parts = { ...(S.programParts || {}) };
    for (const k of Object.keys(parts)) if (k.toLowerCase() === key) delete parts[k];
    S.programParts = parts;
  } else {
    const inSlot = picks.filter((p) => p.slot === slotIndex).length;
    const elsewhere = heldPrograms(cls, picks, S.programCatalog, S.system)
      .some((h) => h.name.toLowerCase() === key);
    if (inSlot < slot.count && !elsewhere) picks.push({ slot: slotIndex, name });
  }
  S.programPicks = picks;
  render();
}

function toggleProgramPart(program, group, skill) {
  const held = heldPrograms(psiClass(), S.programPicks, S.programCatalog, S.system)
    .find((h) => h.row && h.name.toLowerCase() === String(program).toLowerCase());
  if (!held) return;
  const part = decodeProgram(held.row).choose.find((c) => String(c.group) === String(group));
  if (!part) return;
  const parts = { ...(S.programParts || {}) };
  const mine = { ...partsFor(parts, held.name) };
  const list = [...(mine[String(group)] || [])];
  const i = list.findIndex((n) => n.toLowerCase() === String(skill).toLowerCase());
  if (i >= 0) list.splice(i, 1);
  else if (list.length < part.count) list.push(skill);
  mine[String(group)] = list;
  for (const k of Object.keys(parts)) if (k.toLowerCase() === held.name.toLowerCase()) delete parts[k];
  parts[held.name] = mine;
  S.programParts = parts;
  render();
}

function renderSkills() {
  // The COMPOSED class: a rolled major psionic has half the related-skill
  // allowance, and the Skills step has to show the number that actually applies.
  // Held rather than re-derived, because the per-category floors below have to
  // read the same object the count came from.
  const effective = psiClass();
  const sk = effective.skills || {};

  // The step is five parts, each its own function above: the MOS, the totem,
  // the class's own skills, the related and secondary pick lists, and the
  // skill programs. This one gathers what they share and lays them out.
  const mosHtml = skillsMosHtml(sk.mos);
  const totemHtml = skillsTotemHtml(effective.totem);
  const relatedCfg = sk.occ_related_skills || { count: 0, categories: [] };
  const secondaryCfg = sk.secondary_skills || { count: 0 };
  const taken = takenNames();

  // Fixed skills auto-populate; choice-groups ("pick N of these") get an inline
  // pick control. Either kind may carry an advisory `note`.
  //
  // UI-AUDIT F43. Every option of every group used to be drawn in full - 811
  // checkboxes and 13,978px for a Gunfighter, whose 34 W.P.s appeared twice. A
  // satisfied group now folds to what it chose and a Change button; an
  // unsatisfied one gets the filter box the related list already has and a
  // short list until filtered or opened; the automatic skills fold to one line.
  // PRESENTATION ONLY: what may be picked, and every rule behind it, is
  // unchanged. The fold state lives in S.groupUi, which is not a draft key -
  // how a list was folded is not part of the character.
  S.groupUi ||= {};
  const hthReplaced = handToHandReplaced();
  const hthStanding = oneHandToHand(handToHandHeld()).kept;
  // What the chosen style costs BEYOND the row it sits in - the class's price
  // less one, so -1 for a free change (js/hand-to-hand.js). The related counter
  // and every row's "can this still be afforded" read picks SPENT, not rows.
  const hthSurchargeOf = (names) =>
    handToHandSurcharge(effective, names.map((name) => ({ name, type: 'related' })));
  const hthExtra = hthSurchargeOf(S.related);
  // "Hand to Hand: Basic" -> "Hand to Hand: Basic (replaced by ...)", for the
  // places a choice-group pick is shown by name.
  const hthLabel = (n) => {
    const by = hthReplaced.get(String(n).toLowerCase());
    return by ? `${n} (replaced by ${by})` : n;
  };
  const ctx = { effective, taken, hthReplaced, hthStanding, hthSurchargeOf, hthLabel };
  const occParts = (sk.occ_skills || []).map(skillsOccPartFor(ctx));

  // The automatic skills fold to one line. They are not choices, and a
  // Gunfighter's thirteen sat above every group that was one. The count of
  // noted rows is on the fold so a note is never silently out of sight.
  const fixedParts = occParts.filter((p) => p.fixed);
  const noted = fixedParts.filter((p) => p.noted).length;
  const occOpen = !!S.groupUi.occ?.open;
  const fixedHtml = !fixedParts.length ? '' : occOpen
    ? fixedParts.map((p) => p.html).join('')
      + `<button type="button" class="btn btn-sm btn-ghost grp-more" onclick="groupUi('occ', 'open', false)">Hide the automatic skills</button>`
    : `<div class="grp-done">
        <span>✔ ${fixedParts.length} skill${fixedParts.length === 1 ? '' : 's'} granted by the class${
          noted ? ` <span class="muted small">· ${noted} with a note</span>` : ''}${
          // Folded away, a replacement would be invisible on the very step it
          // was made on - so it is named on the fold, like the note count.
          fixedParts.filter((p) => p.replaced).map((p) =>
            ` <span class="muted small">· ${esc(p.replaced)}</span>`).join('')}</span>
        <button type="button" class="btn btn-sm btn-ghost" onclick="groupUi('occ', 'open', true)">Show</button></div>`;
  const occRows = fixedHtml + occParts.filter((p) => !p.fixed).map((p) => p.html).join('');

  const schedule = relatedCfg.schedule || [];

  const pickList = skillPickListFor(ctx);

  const relatedPool = catalogFor(relatedCfg.categories);
  const secondaryCats = secondaryCategoriesFor(S.system);
  const secondaryPool = secondaryCatalog();

  const programsHtml = skillsProgramsHtml(sk.skill_programs || null);
  const namedProgramsHtml = skillsNamedProgramsHtml(effective);
  // Either rule can hold the step: the kept O.C.C. skills, or a program slot
  // still owed.
  const penaltyWhy = penaltyBlocker() || namedProgramBlocker();

  $('app').innerHTML = `
  <div class="panel">
    <h2>Skills <span class="muted small">— ${esc(S.cls.name)}</span></h2>
    ${mosHtml}
    ${totemHtml}
    <h3>Class skills <span class="muted small">(automatic)</span></h3>
    ${occRows || '<p class="muted small">None listed.</p>'}
    ${skillsPenaltyHtml()}
    ${programsHtml}
    ${namedProgramsHtml}
    <div class="cols" style="margin-top:14px">
      <div>
        <h3>Related skills — ${S.related.length + hthExtra}/${relatedCfg.count}</h3>
        ${hthExtra ? `<p class="attr-note">${esc(S.related.find(isHandToHand))} ${hthExtra > 0
          ? `costs this class ${esc(costLabel(hthExtra + 1))}, so it counts for ${hthExtra + 1} here.`
          : 'is a free change for this class, so it does not count here.'}</p>` : ''}
        <p class="muted small">Allowed: ${esc((relatedCfg.categories || []).map(categoryLabel).join(', ') || '—')}</p>
        ${floorsHtml(effective)}
        ${schedule.length ? `<p class="attr-note">Also grants ${schedule.map((s) => `+${s.count} at level ${s.level}`).join(', ')}
          — asked for on the Advancement step, and banked until spent if you skip them.
          They count toward the floors above, so a character at level ${Math.min(...schedule.map((s) => s.level))} is measured
          against ${relatedAllowance(effective, Math.min(...schedule.map((s) => s.level)))} picks rather than ${relatedCfg.count}.</p>` : ''}
        ${Picker.inputHtml({ id: 'related-filter', value: S.relatedFilter,
          placeholder: 'Filter…', label: 'Filter related skills', shown: Picker.filter(relatedPool, S.relatedFilter).length,
          total: relatedPool.length })}
        ${pickList(relatedPool, S.related, 'related', relatedCfg.count, S.relatedFilter)}
      </div>
      <div>
        <h3>Secondary skills — ${S.secondary.length}/${secondaryCfg.count}</h3>
        <p class="muted small">${secondaryCats
          ? esc(SECONDARY_SKILL_NOTES[S.system] || 'Limited by this game.') + ' Base % only.'
          : 'Any category, base % only.'}</p>
        ${Picker.inputHtml({ id: 'secondary-filter', value: S.secondaryFilter,
          placeholder: 'Filter…', label: 'Filter secondary skills', shown: Picker.filter(secondaryPool, S.secondaryFilter).length,
          total: secondaryPool.length })}
        ${pickList(secondaryPool, S.secondary, 'secondary', secondaryCfg.count, S.secondaryFilter)}
      </div>
    </div>
  </div>
  <div class="nav"><button class="btn btn-ghost" onclick="prevStep()">&larr; Back</button>
  ${penaltyWhy ? `<span class="nav-why">${esc(penaltyWhy)}</span>` : ''}
  <button class="btn btn-primary" ${penaltyWhy ? 'disabled' : ''} onclick="nextStep()">${
    stepApplies(ST.MARTIAL_ARTS) ? 'Martial Arts' : stepApplies(ST.BIO_E) ? 'Bio-E' : 'Equipment'} &rarr;</button></div>`;
}

// ── a stage's O.C.C. skill penalty ──
// In the Face of Death's age bands (printed 111-112): "all O.C.C. skills -20%
// but one", and so on. Which ones escape is the player's to say, so the step
// lists every O.C.C. skill the cut can lower and asks for that many. The cut
// itself is applied by skillsAtLevelOne (js/wizard-rules.js); this only
// chooses. The server re-applies it from the `penalty_exempt` flags and
// refuses a different number of them.
function penaltyState() {
  const penalty = occSkillPenalty(psiClass());
  if (!penalty) return null;
  const rows = skillsAtLevelOne().filter(occPenaltyEligible);
  const want = occPenaltyExemptWanted(penalty, rows);
  const kept = rows.filter((r) => r.penalty_exempt === true).length;
  return { penalty, rows, want, kept };
}

function penaltyBlocker() {
  const st = penaltyState();
  if (!st || st.kept === st.want) return '';
  return st.kept < st.want
    ? `Choose ${st.want - st.kept} more O.C.C. skill${st.want - st.kept === 1 ? '' : 's'} to keep at full value.`
    : `Keep only ${st.want} O.C.C. skill${st.want === 1 ? '' : 's'} at full value.`;
}

function skillsPenaltyHtml() {
  const st = penaltyState();
  if (!st) return '';
  const { penalty, rows, want, kept } = st;
  const list = rows.map((r) => {
    const on = r.penalty_exempt === true;
    const full = kept >= want && !on;
    // The number shown is the one the character will start with: the full
    // percentage on a kept row, the lowered one on the rest. Laid out as a
    // choice group's options are (renderSkills' `Pick N` rows), so the two
    // lists on this step read alike.
    const pct = on ? `${r.pct}%` : `${r.pct}% (−${esc(String(penalty.percent))}%)`;
    return `<label class="chkrow" style="${full ? 'opacity:0.45' : 'cursor:pointer'}; margin-left:18px">
        <input type="checkbox" ${on ? 'checked' : ''} ${full ? 'disabled' : ''}
          onchange="togglePenaltyExempt('${escJs(r.name)}')">
        <span>${esc(r.name)}</span>
        <span class="pct">${pct}</span></label>`;
  }).join('');
  return `<div class="occ-penalty" style="margin-top:8px">
    <div class="chkrow"><b>Keep ${esc(String(want))} at full value</b>
      <span class="pct">${kept}/${want} kept</span></div>
    <p class="muted small" style="margin:2px 0 4px 18px">This stage lowers every O.C.C. skill by
      ${esc(String(penalty.percent))}% except ${want === 1 ? 'one' : esc(String(want))} you choose.</p>
    ${list || '<p class="muted small">No O.C.C. skill has a percentage to lower.</p>'}
  </div>`;
}

function togglePenaltyExempt(name) {
  const st = penaltyState();
  if (!st) return;
  const key = String(name).toLowerCase();
  // Only names still on the list count: a skill that left with a changed pick
  // or stage is dropped here rather than held against the count.
  const live = new Set(st.rows.map((r) => String(r.name).toLowerCase()));
  const held = (S.penaltyExempt || []).filter((n) => live.has(String(n).toLowerCase()));
  const i = held.findIndex((n) => String(n).toLowerCase() === key);
  if (i >= 0) held.splice(i, 1);
  else if (held.length < st.want) held.push(name);
  S.penaltyExempt = held;
  render();
}
// Every skill the CHOSEN programs grant, resolved through `catalogFor` so the
// picker's count and the saved sheet cannot disagree (F23(b)).
//
// Expanded at render time and never stored as a name list. The book says "all
// the skills under that category are part of the skill program", so a category
// that gains a skill SHOULD grant it - enumerating would freeze a set the book
// left open, which is the opposite of the usual reason to enumerate.
//
// De-duplicated across programs, because two chosen categories can admit the
// same row through a cross-category `only`.
function programSkills() {
  const cfg = psiClass().skills?.skill_programs;
  if (!cfg || !S.programs.length) return [];
  const chosen = (cfg.categories || [])
    .filter((c) => S.programs.includes(categoryName(c)));

  // EACH PROGRAM IS ITS OWN SELF-CONTAINED GRANT, matched alone, and a name its
  // `only` list states is granted even when the catalog files it elsewhere.
  //
  // This is where a program differs from `occ_related_skills`, and the
  // difference is not cosmetic. `categoryAllows` bounds a cross-category `only`
  // by requiring the class to ALSO list the skill's real category - right for a
  // related-skill pool, which is one grant spanning many categories. A program
  // is one category standing alone: printed 170 grants "Espionage: tracking,
  // intelligence, and wilderness survival only", and Wilderness Survival is a
  // WILDERNESS row. Matching the chosen entries as a pool dropped it whenever
  // the player did not also choose the Wilderness program - the book's own
  // three-skill program silently paying out two.
  const seen = new Set();
  const out = [];
  for (const entry of chosen) {
    for (const row of programRowsFor(entry)) {
      const k = (row?.name || '').toLowerCase();
      if (!k || seen.has(k)) continue;
      seen.add(k);
      out.push(row);
    }
  }
  return out;
}

// What ONE program grants. Shared by the picker's count and by the grant
// itself, because they are one question and answering it twice is how a label
// comes to promise something the sheet does not deliver - which it did: the
// Espionage program showed "2 skills" beside a pick that hands over three.
function programRowsFor(entry) {
  const rows = catalogFor([entry]);
  const seen = new Set(rows.map((r) => String(r.name).trim().toLowerCase()));
  // The names the entry states outright, wherever the catalog files them.
  // Matched case-insensitively rather than through `skillByName()`, which is
  // keyed on the exact catalog spelling - a book's capitalisation is not
  // something to depend on.
  for (const named of (entry && typeof entry === 'object' && entry.only) || []) {
    const want = String(named).trim().toLowerCase();
    if (seen.has(want)) continue;
    const row = S.skillCatalog.find((sk) => String(sk.name).trim().toLowerCase() === want);
    if (row) { seen.add(want); rows.push(row); }
  }
  return rows;
}

function toggleProgram(name) {
  const cfg = psiClass().skills?.skill_programs;
  if (!cfg) return;
  const i = S.programs.indexOf(name);
  if (i >= 0) S.programs.splice(i, 1);
  else if (S.programs.length < (+cfg.choose || 0)) S.programs.push(name);
  // render(), not renderSkills(): the step's filter inputs are re-created by
  // every render and only render() re-binds them (wirePickers), so calling
  // the step directly left the related, secondary and group filters dead
  // until something else rendered. It also queues the draft save.
  render();
}

async function toggleGroupPick(groupIndex, name, limit) {
  const list = S.groupPicks[groupIndex] || (S.groupPicks[groupIndex] = []);
  // Language: Other prompts instead of toggling, and the pick is stored under
  // the language's own name — the same rule toggleSkill() applies on the
  // related and secondary lists. It lives in both places because the two
  // pickers are genuinely different controls; what must not differ is what the
  // row MEANS, and for a long time it did: the same row was a repeatable
  // prompt on one step and a plain checkbox on another.
  if (isRepeatableRow(name)) {
    if (list.length >= limit) return;
    const typed = window.prompt(promptFor(name));
    if (typed === null) return;
    const full = familySkillName(name, typed);
    if (!full) return;
    if (takenNames().has(full.toLowerCase())) { noticeDialog(full + ' is already on this character.'); return; }
    list.push(full);
    render();
    return;
  }
  const i = list.indexOf(name);
  if (i >= 0) list.splice(i, 1);
  // A declined replacement still re-renders: the browser has already ticked
  // the box, and only a render puts it back.
  else if (list.length < limit && await makeRoomForHandToHand(name, { granted: true })) list.push(name);
  render();
}

async function toggleSkill(kind, name) {
  const list = kind === 'related' ? S.related : S.secondary;
  // Language: Other is taken once per language, each a separate skill named
  // for it — so the row prompts instead of toggling, and never reads as
  // "already picked". Un-picking happens on the named row it created.
  if (isRepeatableRow(name)) {
    // No limit check here: the row's checkbox is disabled at the limit by the
    // same blocked logic every other row gets.
    const typed = window.prompt(promptFor(name));
    if (typed === null) return;
    const full = familySkillName(name, typed);
    if (!full) return;
    if (takenNames().has(full.toLowerCase())) { noticeDialog(full + ' is already on this character.'); return; }
    list.push(full);
    render();
    return;
  }
  const i = list.indexOf(name);
  if (i >= 0) list.splice(i, 1);
  // Asked BEFORE the push, and a no still re-renders - the browser has already
  // ticked the box, and only a render puts it back.
  else if (await makeRoomForHandToHand(name)) list.push(name);
  render();
}

// The Equipment step

// Class markdown cites gear by slug, and a slug can be retired by a catalog
// merge or a rename without the markdown ever being touched. Falling through to
// the redirect is what keeps that class's starting gear resolving to a real
// item instead of degrading to a bare text line with no stats.
function findItem(slug) {
  if (!slug) return null;
  const direct = S.items.find((it) => it.slug === slug);
  if (direct) return direct;
  const to = S.itemRedirects[String(slug).toLowerCase()];
  return to ? S.items.find((it) => it.slug === to) : null;
}

// The gear the "Add from item catalog" picker offers this class. A Splicers
// character sees Splicers, 'both' and NULL rows only, and no metal unless its
// class is immune to the Nanobot Plague; every other game sees the whole
// catalog, as before (gearOffered in js/class-keys.js). findItem() above stays
// on the whole catalog on purpose: gear the class GRANTS still resolves.
function gearOnOffer() {
  return S.items.filter((it) => gearOffered(it, S.cls));
}

// A class's starting gear is a mix of fixed items and "one energy pistol of
// choice" groups. Fixed entries land in the inventory immediately; the choices
// are held aside until the player resolves them, because picking for them would
// be inventing a decision the book left open.
function initEquipment() {
  const starting = S.cls.equipment_starting || [];

  // The choices are re-derived every time, not guarded by equipInit. A restored
  // draft brings back which options were TICKED but not what the options were,
  // so deriving them once and skipping thereafter would leave the picks with
  // nothing to render against.
  S.gearChoices = starting.flatMap((eq, gi) => !isGearChoice(eq) ? [] : [{
    gi,
    choose: eq.choose,
    qty: eq.qty || 1,
    label: eq.label || '',
    options: (eq.from || []).map((slug) => ({ slug, item: findItem(slug) })),
  }]);

  // The inventory itself is guarded, because it is editable — re-deriving it
  // would undo every hand-added or removed row. The guard also makes a dice
  // quantity (the Priest of Light's 1D6 vials of holy water) roll ONCE: the
  // rolled number lands in S.equipment, which the draft persists.
  if (S.equipInit) return;
  S.equipment = starting.flatMap((eq) => {
    if (isGearChoice(eq)) return [];
    const item = findItem(eq.item_id);
    const qty = rollQuantity(eq.qty ?? 1);
    return [item
      ? { item_id: item.id, name: item.name, qty, source: 'starting' }
      : { custom_name: eq.item_id.replace(/-/g, ' '), qty, source: 'starting', notes: 'starting gear (not in item catalog yet)' }];
  });
  S.equipInit = true;
}

// Every choice resolved? Starting gear is finite and the book intends the
// character to have it, so an unresolved choice is an oversight rather than a
// deliberate omission — the step will not advance until they are all made.
function gearChoicesOutstanding() {
  return S.gearChoices.filter((c) => (S.gearPicks[c.gi] || []).length < c.choose);
}

// What actually gets saved: the fixed starting gear and anything added by hand,
// plus the choices the player resolved. Kept as a function rather than pushed
// into S.equipment so a pick stays reversible — unticking a box must take the
// item back out, and a copy in the inventory list would survive it.
function equipmentPayload() {
  return [...S.equipment, ...pickedGear()];
}

// Resolved picks, folded into the inventory shape the save endpoint expects.
function pickedGear() {
  const out = [];
  for (const c of S.gearChoices) {
    for (const slug of S.gearPicks[c.gi] || []) {
      const item = findItem(slug);
      out.push(item
        ? { item_id: item.id, name: item.name, qty: c.qty, source: 'starting' }
        : { custom_name: slug.replace(/-/g, ' '), qty: c.qty, source: 'starting', notes: 'chosen starting gear (not in item catalog yet)' });
    }
  }
  return out;
}

function toggleGearPick(gi, slug, limit) {
  const picked = S.gearPicks[gi] || (S.gearPicks[gi] = []);
  const at = picked.indexOf(slug);
  if (at >= 0) picked.splice(at, 1);
  else if (picked.length < limit) picked.push(slug);
  render();
}

// ---------- the cybernetics account ----------
// An Implant/Cyber Expense Account (N&S p17, p49-55; js/cyber-account.js): the
// class's `cybernetics` key. Worked from the inventory on every draw, never
// stored, so a removed row gives its price back and what is left at the save is
// simply lost. It never touches S.bio.money.
//
// The last refusal, shown under the catalog picker. Not a build key: a sentence
// about a click, gone with the next one.
let cyberNote = '';
const cyberCtx = () => ({ cls: S.cls, items: equipmentPayload(), rows: S.items, redirects: S.itemRedirects });
const cyberState = () => cyberAccountState(cyberCtx());
// Why the step may not be left. A pick is refused as it is made, so this is a
// resumed draft whose class or prices have changed since.
const cyberBlocker = () => cyberAccountFindings(cyberState())[0]?.message || '';
// '' when `qty` of `row` may be added, else why not. Always '' for a class with
// no account and for anything that is not cybernetics.
const cyberRefusal = (row, qty) => cyberPickRefusal({ ...cyberCtx(), row, qty });

function cyberAccountHtml() {
  const st = cyberState();
  if (!st) return '';
  const unit = esc(rules.currencyLabel(S.cls?.system ?? S.system).toLowerCase());
  const n = (v) => v.toLocaleString('en-US');
  return `<h3>Cybernetics account</h3>
    <p class="small" id="cyber-account"><b>${n(st.left)}</b> of ${n(st.account)} ${unit} left · ${esc(cyberCountLine(st))}</p>
    <p class="muted small">It buys cybernetics from the catalog below and nothing else. Whatever is left when the
      character is saved is lost; it is not added to your money.</p>`;
}

// ---------- martial arts ----------
// The Martial Arts step (plan sys-04 row 10). A class with `martial_arts`
// (js/class-keys.js) studies one form, or a Primary and a Secondary, chosen
// here from the `martial_art_forms` catalog of its game. Ruling of 2026-12-20,
// taken on the recommendation: a step of its own after Skills; not taken,
// forms inside the skill picker. What may be chosen, and the sentence saying
// why not, is js/martial-forms.js, the same module the create endpoint's
// validator refuses by, so the step cannot offer what the save refuses.
//
// The last refusal, shown under the forms. Not a build key: a sentence about a
// click, gone with the next one.
let martialNote = '';
const martialSystem = () => S.cls?.system ?? S.system;
const martialRows = () => formsOfSystem(S.martialFormCatalog, martialSystem());
// The catalog rows of the forms held, for the Chi roll (js/leveling.js
// rollStartingChi). None for a class that studies none, whatever a draft holds.
function heldFormRows() {
  if (!classForms(S.cls)) return [];
  return (S.martialArts || []).map((e) => formRow(S.martialFormCatalog, martialSystem(), e.name)).filter(Boolean);
}
// Every form of the game in a role, with why it is refused, or '' when it is not.
function martialOptions(role) {
  return martialRows().map((row) => ({ row, why: formRefusal(S.cls, row, role, S.attrs, S.martialArts) }));
}

// What stops the step being left: a held form that no longer fits (an
// attribute re-rolled, another occupation), then a Primary still to choose,
// then a Secondary for a class that studies two whose Primary is not
// exclusive. A role nothing in the catalog can fill is not owed: with no form
// of this game catalogued yet, the step is honest about it and lets the
// player on, as the save does (a missing form is a warning there).
function martialBlocker() {
  const ma = classForms(S.cls);
  if (!ma) return '';
  const held = S.martialArts || [];
  for (const e of held) {
    const row = formRow(S.martialFormCatalog, martialSystem(), e.name);
    const why = row ? formRefusal(S.cls, row, e.role, S.attrs, held) : `${e.name} is not in the catalog.`;
    if (why) return why;
  }
  const has = (role) => held.some((e) => e.role === role);
  const open = (role) => martialOptions(role).some((o) => !o.why);
  if (!has('primary') && open('primary')) return 'Choose a Primary martial art form.';
  if (ma.forms === 2 && !has('secondary') && !primaryIsExclusive(held, S.martialFormCatalog, martialSystem())
      && open('secondary')) return 'Choose a Secondary martial art form.';
  return martialPowerBlocker();
}

// A form's attacks per melee at the level being built, off its own table: its
// `attacks_base` and every `attacks` gained up to the level (js/combine.js).
function formAttacks(row, role) {
  const c = combatPerForm([], S.level, S.cls, [{ name: row.name, role, form_level: null }], [row])[0]?.bonuses?.combat;
  return typeof c?.attacks_base === 'number' ? c.attacks_base + (c.attacks || 0) : null;
}

// Choose, or un-choose, the form at index `i` of martialRows() in `role`. A
// refused form is not taken: the reason is said instead. A Primary that is
// exclusive takes the Secondary with it, and a Primary chosen as the form the
// Secondary held moves it.
function pickForm(role, i) {
  const row = martialRows()[i];
  if (!row) return;
  const held = S.martialArts || [];
  const same = (e) => String(e.name).toLowerCase() === String(row.name).toLowerCase();
  if (held.some((e) => e.role === role && same(e))) {
    S.martialArts = held.filter((e) => e.role !== role);
    martialNote = '';
    pruneMartialPowers();
    refreshChi();
    render();
    return;
  }
  const why = formRefusal(S.cls, row, role, S.attrs, held);
  if (why) { martialNote = why; render(); return; }
  let next = held.filter((e) => e.role !== role && !same(e));
  if (role === 'primary' && row.exclusive) next = [];
  next.push({ name: row.name, role, form_level: null });
  S.martialArts = next.sort((a, b) => (a.role === 'primary' ? 0 : 1) - (b.role === 'primary' ? 0 : 1));
  martialNote = '';
  pruneMartialPowers();
  refreshChi();
  render();
}

// Chi is rolled with the pools and a form adds to it (N&S p16), so a form
// chosen after the pools were rolled - back from Review - re-reads it. The
// other pools are not re-rolled for it.
function refreshChi() {
  if (!S.pools) return;
  const chi = rollStartingChi(S.cls, chiAttrs(), heldFormRows());
  if (chi == null) delete S.pools.chi; else S.pools.chi = chi;
}

// ---------- martial art powers ----------
// The level-1 Martial Art Power picks (plan sys-04 row 11, N&S p82-85): each
// held form's `power_picks` at level 1 from its `power_categories`, and the
// class's `extra_power_picks` at level 1. What may be picked, and why not, is
// js/martial-forms.js, the module the create endpoint's validator judges by.
// Picks are made at level 1, so `min_level` is read against 1 whatever level
// is being built: the later levels' picks are banked by another row.
let martialPowerNote = '';
const martialPowerCtx = () => ({ cls: S.cls, held: S.martialArts, formCatalog: S.martialFormCatalog,
  system: martialSystem() });
const martialBuckets = () => martialPowerBuckets(martialPowerCtx());
const martialPowerRows = () => powersOfSystem(S.martialPowerCatalog, martialSystem());
const chosenIn = (key) => (S.martialPowers || []).filter((p) => p.bucket === key);
const isChosenPower = (name) => (S.martialPowers || []).some((p) => String(p.name).toLowerCase() === String(name).toLowerCase());

// The powers a bucket offers: its categories, less the automatic ones, each
// with the reason it is refused ('' when it is not).
function martialPowerOptions(bucket) {
  return martialPowerRows()
    .filter((row) => bucket.categories.includes(String(row.category ?? '').toLowerCase()) && !isAutomaticPower(row))
    .map((row) => ({ row, why: powerRefusal(row, bucket, { held: S.martialArts, alignment: S.bio?.alignment, level: 1 }) }));
}

// Choose, or un-choose, the power at index `i` of martialPowerOptions(bucket).
function pickMartialPower(key, i) {
  const bucket = martialBuckets().find((b) => b.key === key);
  const opt = bucket && martialPowerOptions(bucket)[i];
  if (!opt) return;
  const same = (p) => String(p.name).toLowerCase() === String(opt.row.name).toLowerCase();
  const mine = chosenIn(key).some(same);
  if (mine) {
    S.martialPowers = S.martialPowers.filter((p) => !(p.bucket === key && same(p)));
    martialPowerNote = '';
  } else if (opt.why) {
    martialPowerNote = opt.why;
  } else if (isChosenPower(opt.row.name)) {
    martialPowerNote = `${opt.row.name} is already chosen: a power is learned once.`;
  } else if (chosenIn(key).length >= bucket.count) {
    martialPowerNote = `${bucket.label} grants ${bucket.count} at level 1; un-choose one first.`;
  } else {
    S.martialPowers = [...(S.martialPowers || []), { name: opt.row.name, bucket: key }];
    martialPowerNote = '';
  }
  render();
}

// After the forms change: a pick whose bucket is gone, or past its bucket's
// count, is dropped.
function pruneMartialPowers() {
  const buckets = martialBuckets();
  const kept = [];
  for (const p of S.martialPowers || []) {
    const b = buckets.find((x) => x.key === p.bucket);
    if (b && kept.filter((k) => k.bucket === b.key).length < b.count) kept.push(p);
  }
  S.martialPowers = kept;
}

// What still has to be picked before the step is done: a bucket short of its
// count while a power it offers is open. Nothing is owed that the catalog
// cannot supply, as with the forms.
function martialPowerBlocker() {
  for (const b of martialBuckets()) {
    const left = b.count - chosenIn(b.key).length;
    if (left > 0 && martialPowerOptions(b).some((o) => !o.why && !isChosenPower(o.row.name))) {
      return `Choose ${left} more Martial Art Power${left === 1 ? '' : 's'} for ${b.label}.`;
    }
  }
  return '';
}

// The step's power block: the granted ones, then a card grid per bucket.
function martialPowersHtml() {
  const buckets = martialBuckets();
  const granted = grantedMartialPowers({ ...martialPowerCtx(), powerCatalog: S.martialPowerCatalog });
  if (!buckets.length && !granted.length) return '';
  const chi = (row) => (Number.isInteger(row.chi_cost) ? `${row.chi_cost} Chi` : row.chi_note ? esc(row.chi_note) : 'no Chi');
  const grid = (b) => {
    const opts = martialPowerOptions(b);
    const n = chosenIn(b.key).length;
    const cards = opts.map(({ row, why }, i) => {
      const on = chosenIn(b.key).some((p) => String(p.name).toLowerCase() === row.name.toLowerCase());
      return `<button type="button" class="pick${on ? ' sel' : ''}${why ? ' pick-refused' : ''}" aria-pressed="${on}"
        onclick="pickMartialPower('${escJs(b.key)}', ${i})">
        <span class="pick-title">${esc(row.name)}</span>
        <span class="pick-blurb muted">${esc(powerCategoryLabel(row.category))} · ${chi(row)}${
          row.form ? ` · ${esc(row.form)} only` : ''}${row.min_level ? ` · level ${row.min_level}+` : ''}</span>
        ${why ? `<span class="pick-blurb warn">${esc(why)}</span>` : ''}</button>`;
    }).join('');
    return `<h4 class="martial-power-head">${esc(b.label)} <span class="muted small">${n} of ${b.count} · ${
      esc(b.categories.map(powerCategoryLabel).join(', ') || 'no category')}</span></h4>
      ${opts.length ? `<div class="grid">${cards}</div>`
        : '<p class="small attr-note">No power of these categories is in the catalog yet.</p>'}`;
  };
  return `<h3 class="martial-powers-title">Martial Art Powers <span class="muted small">at level 1</span></h3>
    ${granted.length ? `<p class="small">Granted with the category: ${granted.map((g) =>
      `<b>${esc(g.row.name)}</b> <span class="muted">(${esc(g.form)})</span>`).join(', ')}.</p>` : ''}
    ${buckets.map(grid).join('')}
    <p class="small warn" id="martial-power-note" role="status">${esc(martialPowerNote)}</p>`;
}

// Review's power lines for one held form: the granted and picked powers
// listed under it, with their Chi.
function reviewFormPowers(form) {
  const list = martialPowersPayload().filter((p) => String(p.form).toLowerCase() === String(form).toLowerCase());
  if (!list.length) return '';
  return `<br><span class="small">Powers: ${list.map((p) => `${esc(p.name)} <span class="muted">${
    p.cost != null ? `${p.cost} Chi` : esc(p.cost_note || 'no Chi')}${p.granted ? ', granted' : ''}</span>`).join(' · ')}</span>`;
}

// What the save sends as `martial_arts`: the held list for a class that
// studies forms, and nothing for one that does not. A class that freezes its
// forms' level (`martial_arts.form_level`) has it worked once, at the level
// being built, and stored on each entry, so it does not move with later
// levels (js/combine.js classFormLevel).
function martialArtsPayload() {
  if (!classForms(S.cls)) return [];
  const frozen = classFormLevel(S.cls, S.level);
  return (S.martialArts || []).map((e) => ({ name: e.name, role: e.role, form_level: e.form_level ?? frozen }));
}

// The years every held form costs (N&S p10).
const martialYears = () => (classForms(S.cls) ? heldYears(S.martialArts, S.martialFormCatalog, martialSystem()) : 0);

// The bio as saved: a typed or rolled age that begins with a number has the
// forms' years added to it (N&S p10: the O.C.C. starting age plus the years of
// each form). A blank age, or one that is not a number, is left as typed:
// there is no starting age here to add them to.
function bioPayload() {
  const years = martialYears();
  const m = String(S.bio?.age ?? '').match(/^\s*(\d+)([\s\S]*)$/);
  if (!years || !m) return S.bio;
  return { ...S.bio, age: `${Number(m[1]) + years}${m[2]}` };
}

// Each held form's combat numbers at the level being built, through the route
// the sheet reads: the class, the skills held (a Hand to Hand row beside a form
// is not read, js/combine.js), and that one form - a Primary and a Secondary
// never combine (N&S p81-83).
function heldFormCombat() {
  const held = takenNames();
  const rows = (S.skillCatalog || []).filter((sk) => held.has(String(sk.name).toLowerCase()));
  return combatPerForm(rows, S.level, S.cls, martialArtsPayload(), S.martialFormCatalog).map((f) => {
    const cls = f.bonuses ? { ...S.cls, bonuses: sumBonusGroups(S.cls.bonuses, f.bonuses) } : S.cls;
    return { ...f, combat: derive.combat(S.attrs, {}, derive.classBonuses(cls, S.level, rolledAll()), S.system) };
  });
}

// The form's numbers as one line.
function formCombatLine(c) {
  const sign = (v) => (typeof v === 'number' ? `${v >= 0 ? '+' : ''}${v}` : '—');
  return `${c.attacks} attack${c.attacks === 1 ? '' : 's'} · strike ${sign(c.strike)} · parry ${sign(c.parry)}`
    + ` · dodge ${sign(c.dodge)} · roll ${sign(c.roll)} · pull punch ${sign(c.pull_punch)}`
    + ` · initiative ${sign(c.initiative)} · damage ${sign(c.damage_bonus)}`;
}

// Review's Martial Arts block: each held form with its own combat line (a
// Primary and a Secondary never combine, so each is its own line), and the age
// as it will be saved, the forms' years added (bioPayload). Nothing for a class
// that studies no form.
function reviewMartialArts() {
  if (!classForms(S.cls)) return '';
  const years = martialYears();
  const typed = String(S.bio?.age ?? '').trim();
  const saved = String(bioPayload()?.age ?? '').trim();
  const forms = heldFormCombat().map((f) => `<li><b>${esc(f.name)}</b> <span class="muted small">${
    f.role === 'secondary' ? 'Secondary' : 'Primary'}</span><br><span class="small">${esc(formCombatLine(f.combat))}</span>${reviewFormPowers(f.name)}</li>`);
  const age = !years ? (typed ? `Age: <b>${esc(typed)}</b>` : '')
    : saved !== typed ? `Age: <b>${esc(saved)}</b> <span class="muted">(${esc(typed)} + ${years} year${years === 1 ? '' : 's'} of study)</span>`
      : `Age: <b>${esc(typed || 'not given')}</b> <span class="muted">(not a number, so the ${years} year${
        years === 1 ? '' : 's'} of study are not added)</span>`;
  return `<h3>Martial arts <span class="muted small">(${forms.length})</span></h3>
    ${forms.length ? `<ul class="review-forms">${forms.join('')}</ul>`
      : '<p class="small attr-note">No martial art form chosen. <button type="button" class="btn btn-sm btn-ghost" onclick="goStep(ST.MARTIAL_ARTS)">Go to Martial Arts</button></p>'}
    ${age ? `<p class="small" id="review-age">${age}</p>` : ''}`;
}

function renderMartialArts() {
  const ma = classForms(S.cls);
  const rows = martialRows();
  const held = S.martialArts || [];
  const exclusiveHeld = primaryIsExclusive(held, S.martialFormCatalog, martialSystem());
  const years = martialYears();
  const why = martialBlocker();
  const roleBlock = (role) => {
    const label = role === 'primary' ? 'Primary form' : 'Secondary form';
    const chosen = held.find((e) => e.role === role);
    const cards = martialOptions(role).map(({ row, why: refused }, i) => {
      const on = !!chosen && String(chosen.name).toLowerCase() === String(row.name).toLowerCase();
      const yrs = formYears(row, role);
      const att = formAttacks(row, role);
      const req = requirementsText(row);
      return `<button type="button" class="pick${on ? ' sel' : ''}${refused ? ' pick-refused' : ''}" aria-pressed="${on}"
        onclick="pickForm('${role}', ${i})">
        <span class="pick-title">${esc(row.name)}${row.exclusive ? ' <span class="tag">exclusive</span>' : ''}</span>
        <span class="pick-blurb muted">${yrs == null ? 'No years printed' : `${yrs} year${yrs === 1 ? '' : 's'} of study`}
          · ${att == null ? 'attacks not stated' : `${att} attack${att === 1 ? '' : 's'} per melee at level ${S.level}`}${
          req ? ` · needs ${esc(req)}` : ''}</span>
        ${refused ? `<span class="pick-blurb warn">${esc(refused)}</span>` : ''}</button>`;
    }).join('');
    return `<h3>${label}</h3><div class="grid">${cards}</div>`;
  };
  $('app').innerHTML = `
  <div class="panel">
    <h2>Martial Arts <span class="muted small">— ${esc(S.cls.name)}</span></h2>
    <p class="muted">${ma.forms === 2 ? 'This class studies a Primary and a Secondary martial art form.'
      : 'This class studies one martial art form.'} A form's requirements are read against the
      attributes as rolled, before any bonus, and its years of study add to the character's age.</p>
    ${!rows.length ? `<p class="warn">No martial art form of ${esc(SYSTEM_LABEL[martialSystem()] || 'this game')}
      is in the catalog yet, so there is nothing to choose here.</p>` : ''}
    ${rows.length ? roleBlock('primary') : ''}
    ${rows.length && ma.forms === 2 ? (exclusiveHeld
      ? '<p class="small attr-note">The Primary form is exclusive: it allows no second form.</p>'
      : roleBlock('secondary')) : ''}
    <p class="small warn" id="martial-note" role="status">${esc(martialNote)}</p>
    ${years ? `<p class="small">Years of study: <b>${years}</b>, added to the character's age when it is saved.</p>` : ''}
    ${martialPowersHtml()}
  </div>
  <div class="nav"><button class="btn btn-ghost" onclick="prevStep()">&larr; Back</button>
  ${why ? `<span class="nav-why">${esc(why)}</span>` : ''}
  <button class="btn btn-primary" ${why ? 'disabled' : ''} onclick="nextStep()">${
    stepApplies(ST.BIO_E) ? 'Bio-E' : 'Equipment'} &rarr;</button></div>`;
}

// ── the Bio-E step (Splicers pp.72-77, 143-164) ──
// A Splicer's constructs, each with its metabolism where it takes one (Host
// Armor), its ledger, and the `bio_e_items` it may buy, filtered and priced by
// js/bio-e.js through js/bio-e-builder.js. Spent at each construct's creation;
// what is left banks (ruling of 2026-12-20), so nothing here asks for the pool
// to be spent. Saved as `characters.bio_e` (wizard-payload.js bioEPayload).
let bioENote = '';
// The Advancement level a Bio-E purchase was last made at, kept open across
// the render that follows it.
let advOpenLevel = null;

// The constructs rolled and brought to the starting level, their ledgers
// re-spent from the items they hold. rollForStep and the save both call it.
function settleBioESpending() {
  if (!S.cls) return;
  if (!S.pools) computePools();
  settleBioEFor(S, { adjustedAttrs: chiAttrs });
  S.bioE = (S.bioE || []).map((e) => withSpending(e, S.bioECatalog));
}

// Why the Bio-E step cannot be left, or ''.
function bioEBlocker() {
  if (!stepApplies(ST.BIO_E)) return '';
  return bioEFindings(S.bioE || [], S.cls, S.bioECatalog)[0] || '';
}

function bioEName(e) {
  const same = (S.bioE || []).filter((x) => x.construct === e.construct).length;
  return constructLabel(e.construct) + (same > 1 ? ` ${(e.copy ?? 0) + 1}` : '');
}

function setBioEMetabolism(i, value) {
  S.bioE = withBioEMetabolism(S.bioE, i, value || null)
    .map((e, j) => (j === i ? withSpending(e, S.bioECatalog) : e));
  bioENote = '';
  render();
}

// `k` is the item's index in S.bioECatalog, so no slug travels through markup.
// `lvl` is the ledger level spent from: the construct's creation on the Bio-E
// step, a later level on the Advancement step (bioELevelHtml), which keeps that
// level's section open across the render.
function buyBioEItem(i, k, lvl) {
  const e = S.bioE?.[i];
  const item = S.bioECatalog[k];
  if (!e || !item) return;
  const r = buyBioE(e, poolOf(S.cls, e), item, S.bioECatalog, lvl ?? undefined);
  if (lvl != null) advOpenLevel = lvl;
  // Most of js/bio-e.js's reasons name the item already; the ledger's do not.
  if (!r.ok) {
    bioENote = `${String(r.reason).startsWith(item.name) ? '' : `${item.name}: `}${r.reason}.`;
    render(); return;
  }
  S.bioE = S.bioE.map((x, j) => (j === i ? r.entry : x));
  bioENote = '';
  render();
}

function dropBioEItem(i, k, lvl) {
  const e = S.bioE?.[i];
  const item = S.bioECatalog[k];
  if (!e || !item) return;
  const r = dropBioE(e, item.slug, S.bioECatalog, lvl ?? undefined);
  if (lvl != null) advOpenLevel = lvl;
  if (!r.ok) { bioENote = r.reason + '.'; render(); return; }
  S.bioE = S.bioE.map((x, j) => (j === i ? r.entry : x));
  bioENote = '';
  render();
}

// The offer table for one construct at one ledger level, grouped as the
// catalog groups it. `lvl` null is the construct's creation (the Bio-E step).
function bioEOfferHtml(e, i, lvl) {
  const name = bioEName(e);
  const offer = bioEOffer(e, poolOf(S.cls, e), S.bioECatalog, lvl ?? undefined);
  const groups = new Map();
  for (const o of offer) {
    if (!groups.has(o.item.grp)) groups.set(o.item.grp, []);
    groups.get(o.item.grp).push(o);
  }
  const index = new Map(S.bioECatalog.map((row, k) => [row, k]));
  const at = lvl == null ? 'null' : String(lvl);
  return [...groups].map(([grp, rows]) => {
    const heldHere = rows.filter((o) => o.held).length;
    const lines = rows.map((o) => {
      const k = index.get(o.item);
      const give = `Give back ${esc(o.item.name)} for ${esc(name)}${lvl == null ? '' : ` at level ${lvl}`}`;
      const buy = `${o.held ? 'Grow' : 'Buy'} ${esc(o.item.name)} for ${esc(name)}${lvl == null ? '' : ` at level ${lvl}`}`;
      // Give back what this level bought; buy (or grow a step) when the rules
      // allow one here. Held from an earlier level and not growable: no button.
      const buttons = [
        o.boughtHere ? `<button type="button" class="btn btn-sm btn-ghost" aria-label="${give}" onclick="dropBioEItem(${i}, ${k}, ${at})">Give back</button>` : '',
        !o.boughtHere && (!o.held || !o.why)
          ? `<button type="button" class="btn btn-sm" aria-label="${buy}" ${o.why ? 'disabled' : ''} onclick="buyBioEItem(${i}, ${k}, ${at})">${o.held ? 'Grow' : 'Buy'}</button>` : '',
      ].join(' ');
      return `<tr><td>${esc(o.item.name)}${o.item.unit ? ` <span class="muted small">(${esc(o.item.unit)})</span>` : ''}${
        o.held ? ` <span class="small muted">held ${o.held}</span>` : ''}${
        o.why && !o.boughtHere && !o.held ? `<br><span class="small muted">${esc(o.why)}</span>` : ''}</td>
        <td class="pct">${o.cost ?? '—'}</td>
        <td>${buttons}</td></tr>`;
    }).join('');
    return `<details class="bio-e-group" ${heldHere ? 'open' : ''}><summary>${esc(grp)}
      <span class="muted small">(${rows.length}${heldHere ? `, ${heldHere} held` : ''})</span></summary>
      <table class="bio-e-items">${lines}</table></details>`;
  }).join('');
}

// A construct's ledger, one row per level: rolled, spent, banked.
function bioELedgerHtml(e) {
  return (e.ledger || []).map((r) => `<tr><td>${r.level}</td><td>${r.rolled ?? '—'}</td>
    <td>${r.spent ?? 0}</td><td>${r.banked ?? r.rolled ?? '—'}</td></tr>`).join('');
}

// What one level of the Advancement step does to the constructs: each one
// with a ledger row at `lvl` (a per_level roll, or a Gorehound joining) says
// what it rolled and has to spend, and offers what it may buy or grow there.
// What is not spent banks to the next level (the 2026-12-20 ruling).
function bioELevelHtml(lvl) {
  if (!stepApplies(ST.BIO_E)) return '';
  const parts = (S.bioE || []).map((e, i) => {
    const row = (e.ledger || []).find((r) => r.level === lvl);
    if (!row) return '';
    const t = levelTotals(e, S.bioECatalog, lvl);
    const name = bioEName(e);
    const joined = e.ledger[0] === row;
    return `<div class="bio-e-construct" id="bio-e-${i}-l${lvl}">
      <p class="small"><b>${esc(name)}</b>${joined ? ' <span class="muted">(grown at this level)</span>' : ''}:
        rolled <b>${t.rolled}</b>${t.carried ? `, banked from before <b>${t.carried}</b>` : ''},
        spent <b>${t.spent}</b>, banks <b>${t.left}</b>.</p>
      ${S.bioECatalog.length ? bioEOfferHtml(e, i, lvl) : ''}
    </div>`;
  }).filter(Boolean);
  if (!parts.length) return '';
  return `<div class="bio-e-level"><h4>Bio-E <span class="muted small">— one step per item per level;
    what is not spent banks</span></h4>
    <p class="small warn" role="status">${advOpenLevel === lvl ? esc(bioENote) : ''}</p>${parts.join('')}</div>`;
}

// The Bio-E a level rolled, for its summary line: every construct's row there.
function bioERolledAt(lvl) {
  if (!stepApplies(ST.BIO_E)) return 0;
  return (S.bioE || []).reduce((n, e) => n + ((e.ledger || []).find((r) => r.level === lvl)?.rolled || 0), 0);
}

function bioEConstructHtml(e, i) {
  const t = creationTotals(e, S.bioECatalog);
  const name = bioEName(e);
  const metabolism = takesMetabolism(e.construct) ? `
    <p class="rowline"><label for="bio-e-met-${i}">Metabolism</label>
      <select id="bio-e-met-${i}" aria-label="Metabolism of ${esc(name)}" onchange="setBioEMetabolism(${i}, this.value)">
        <option value="">— choose —</option>
        ${METABOLISMS.map((m) => `<option value="${esc(m)}" ${
          String(e.metabolism || '').toLowerCase() === m.toLowerCase() ? 'selected' : ''}>${esc(m)}</option>`).join('')}
      </select></p>` : '';
  const ledger = bioELedgerHtml(e);
  const groupHtml = bioEOfferHtml(e, i, null);
  return `<section class="bio-e-construct" id="bio-e-${i}">
    <h3>${esc(name)}</h3>
    ${metabolism}
    <p class="small" id="bio-e-totals-${i}">Bio-E at creation: rolled <b>${t.rolled}</b>,
      spent <b>${t.spent}</b>, banked <b>${t.left}</b>.</p>
    <table class="bio-e-ledger"><tr><th>Level</th><th>Rolled</th><th>Spent</th><th>Banked</th></tr>${ledger}</table>
    ${S.bioECatalog.length
      ? (groupHtml || '<p class="muted small">Nothing in the Bio-E catalog is offered to this construct.</p>')
      : ''}
  </section>`;
}

function renderBioE() {
  const why = bioEBlocker();
  const entries = S.bioE || [];
  $('app').innerHTML = `
  <div class="panel">
    <h2>Bio-E <span class="muted small">— ${esc(S.cls.name)}</span></h2>
    <p class="muted">Each construct is built with the Bio-E it rolled. Spend it on
      enhancements now; what is left is banked for the levels ahead.</p>
    ${!S.bioECatalog.length ? '<p class="warn">No Bio-E enhancement is in the catalog yet, so there is nothing to buy here.</p>' : ''}
    <p class="small warn" id="bio-e-note" role="status">${esc(bioENote)}</p>
    ${entries.map(bioEConstructHtml).join('')}
  </div>
  <div class="nav"><button class="btn btn-ghost" onclick="prevStep()">&larr; Back</button>
  ${why ? `<span class="nav-why">${esc(why)}</span>` : ''}
  <button class="btn btn-primary" ${why ? 'disabled' : ''} onclick="nextStep()">Equipment &rarr;</button></div>`;
}

function renderEquipment() {
  const rows = S.equipment.map((e, i) => {
    // The remove button's entire accessible name was the glyph, so a reader met
    // twenty-one identical "✕" with nothing to say which row each belonged to.
    // esc() escapes the quote now, so the name is already safe in an attribute
    // and needs no second pass.
    const label = `Remove ${esc(e.name || e.custom_name)}`;
    return `<tr><td>${esc(e.name || e.custom_name)}</td><td>×${e.qty}</td>
     <td><span class="tag">${e.source}</span></td><td class="muted small">${esc(e.notes || '')}</td>
     <td><button class="btn btn-sm btn-ghost" aria-label="${label}" title="${label}"
       onclick="rmEquip(${i})">✕</button></td></tr>`;
  }).join('');
  // Filtered rather than dumped: the gear catalog is 74 rows and grows with
  // every book imported, and picking one item out of a native dropdown that
  // long means scrolling past everything you did not want.
  const offered = gearOnOffer();
  const account = cyberAccountHtml();
  const gearMatches = Picker.filter(offered, S.gearFilter);
  const nameCount = new Map();
  for (const it of gearMatches) nameCount.set(it.name, (nameCount.get(it.name) || 0) + 1);
  const catalogOpts = gearMatches.map((it) => {
    const tag = account && isCybernetic(it)
      ? (it.cost != null ? it.cost.toLocaleString('en-US') : 'no price')
      : nameCount.get(it.name) > 1 ? [it.source_book || it.system, it.cost != null ? it.cost : null].filter((x) => x != null && x !== '').join(', ') : '';
    return `<option value="${it.id}">${esc(it.name)}${tag ? ` (${esc(String(tag))})` : ''}</option>`;
  }).join('');

  // "One energy pistol of choice" — the book leaves it open, so the player
  // closes it here. Same shape as the skill choice-groups on step 3.
  const choiceBlocks = S.gearChoices.map((c) => {
    const picked = S.gearPicks[c.gi] || [];
    const opts = c.options.map((o) => {
      const on = picked.includes(o.slug);
      const blocked = !on && picked.length >= c.choose;
      const detail = o.item
        ? [o.item.category, o.item.weight_lbs ? `${o.item.weight_lbs} lb` : '', o.item.cost ? `${o.item.cost}` : '']
          .filter(Boolean).join(' · ')
        : 'not in the catalog yet';
      return `<label class="chkrow" style="${blocked ? 'opacity:0.45' : 'cursor:pointer'}; margin-left:18px">
        <input type="checkbox" ${on ? 'checked' : ''} ${blocked ? 'disabled' : ''}
          data-act="gear" data-group="${c.gi}" data-limit="${c.choose}" data-slug="${esc(o.slug)}">
        <span>${esc(o.item ? o.item.name : o.slug.replace(/-/g, ' '))}</span>
        <span class="pct">${esc(detail)}</span></label>`;
    }).join('');
    return `<div class="chkrow"><b>Pick ${c.choose}${c.label ? ` — ${esc(c.label)}` : ''}</b>
      <span class="pct">${picked.length}/${c.choose} chosen</span></div>${opts}`;
  }).join('');

  // Names what is outstanding rather than counting it. `Still to choose:
  // energy pistol, vibro-blade` tells you where to look; `2 gear choices`
  // makes you go and find them. Falls back to a count only when a class left
  // a choice group unlabelled.
  const outstandingGroups = gearChoicesOutstanding();
  const outstanding = outstandingGroups.length;
  const gearLabels = outstandingGroups.map((c) => c.label).filter(Boolean);
  const gearWhy = !outstanding ? ''
    : gearLabels.length === outstanding
      ? `Still to choose: ${gearLabels.join(', ')}.`
      : `${outstanding} gear choice${outstanding === 1 ? '' : 's'} still to make.`;
  const stepWhy = gearWhy || cyberBlocker();

  $('app').innerHTML = `
  <div class="panel">
    <h2>Equipment <span class="muted small">— ${esc(S.cls.name)}</span></h2>
    <table>${rows || '<tr><td class="muted">Nothing yet.</td></tr>'}</table>
    ${S.removedEquip ? `<p class="small" role="status">Removed ${esc(S.removedEquip.item.name || S.removedEquip.item.custom_name || 'item')}.
      <button type="button" class="btn btn-sm btn-ghost" onclick="undoRmEquip()">Undo</button></p>` : ''}
    ${choiceBlocks ? `<h3>Choose your starting gear</h3>
      <p class="muted small">Your class leaves these open.</p>${choiceBlocks}` : ''}
    ${moneyTablesHtml()}
    ${account}
    <h3>Add from item catalog</h3>
    ${offered.length ? `
      ${Picker.inputHtml({ id: 'cat-filter', value: S.gearFilter,
        placeholder: 'Filter gear by name, category or book…',
        shown: gearMatches.length, total: offered.length })}
      <div class="rowline">
        <select id="cat-item" size="1" aria-label="Catalog item">${catalogOpts || '<option value="">— no match —</option>'}</select>
        <input type="number" id="cat-qty" value="1" min="1" aria-label="Quantity">
        <button class="btn btn-sm" ${gearMatches.length ? '' : 'disabled'} onclick="addCatalog()">Add</button>
      </div>
      ${account ? `<p class="small warn" id="cyber-note" role="status">${esc(cyberNote)}</p>` : ''}` : '<p class="muted small">Catalog is empty for this system.</p>'}
    <h3>Add custom item</h3>
    <div class="rowline">
      <input type="text" id="cust-name" placeholder="Name" aria-label="Custom item name">
      <input type="text" id="cust-notes" placeholder="Notes (optional)" aria-label="Custom item notes" style="width:190px">
      <input type="number" id="cust-qty" value="1" min="1" aria-label="Custom item quantity">
      <button class="btn btn-sm" onclick="addCustom()">Add</button>
    </div>
  </div>
  <div class="nav"><button class="btn btn-ghost" onclick="prevStep()">&larr; Back</button>
  ${stepWhy ? `<span class="nav-why">${esc(stepWhy)}</span>` : ''}
  <button class="btn btn-primary" ${stepWhy ? 'disabled' : ''} onclick="goStep(ST.POWERS)">Powers &rarr;</button></div>`;
}
// The last row removed, kept so one Undo can put it back where it was. A
// class-granted item has no other way to return short of re-picking the class.
function rmEquip(i) {
  const [item] = S.equipment.splice(i, 1);
  S.removedEquip = item ? { item, at: i } : null;
  cyberNote = '';
  render();
}
function undoRmEquip() {
  const r = S.removedEquip;
  if (!r) return;
  // Something else may have been bought with the money since.
  const row = S.items.find((it) => it.id === r.item.item_id);
  cyberNote = row ? cyberRefusal(row, r.item.qty) : '';
  if (cyberNote) { render(); return; }
  S.equipment.splice(Math.min(r.at, S.equipment.length), 0, r.item);
  S.removedEquip = null;
  render();
}
function addCatalog() {
  const item = gearOnOffer().find((it) => it.id === +$('cat-item').value);
  const qty = Math.max(1, +$('cat-qty').value || 1);
  cyberNote = item ? cyberRefusal(item, qty) : '';
  if (item && !cyberNote) S.equipment.push({ item_id: item.id, name: item.name, qty, source: 'catalog' });
  render();
}
function addCustom() {
  const name = $('cust-name').value.trim();
  if (!name) return;
  S.equipment.push({ custom_name: name, notes: $('cust-notes').value.trim() || undefined, qty: Math.max(1, +$('cust-qty').value || 1), source: 'custom' });
  render();
}

// The Powers step (magic / psionics guided picker)
// Psionic starting-count house rule (class frontmatter can override with
// psionics.powers_starting / psionics.categories_allowed — no schema change):
// minor = 2 powers, major = 6, master = 8; Super category is master-only.
const PSI_DEFAULT_COUNTS = { minor: 2, major: 6, master: 8 };
function psiConfig(cls) {
  const p = cls.psionics;
  // A game with no psionics for anybody (SYSTEMS_WITHOUT) offers no picker,
  // whatever block the class carries.
  if (!p || !systemAllows(cls.system, 'psionics')) return null;
  return {
    count: p.powers_starting ?? PSI_DEFAULT_COUNTS[p.type] ?? 2,
    cats: p.categories_allowed ??
      (p.type === 'master' ? ['Healing', 'Physical', 'Sensitive', 'Super'] : ['Healing', 'Physical', 'Sensitive']),
    // A class may name the exact powers its picks come from - the Burster's
    // "select three minor psionic powers from the following list". A named
    // list is MORE specific than a category gate, so it replaces it rather
    // than narrowing within it, exactly as a skill choice-group's `from`
    // list does.
    from: Array.isArray(p.powers_from) && p.powers_from.length ? p.powers_from.map(String) : null,
  };
}

// psiClass() - the class with a rolled psychic tier folded in - is
// js/wizard-payload.js's, beside the powers builder that reads it.

// Only a class that grants no psionics of its own rolls, and only if its race
// has psychic potential at all. The book offers the table and the psychic
// O.C.C.s as alternatives, not as things that stack.
const canRollPsionics = () => classRollsForPsionics(S.cls);

// Rolling a major psionic halves the related-skill allowance (p.21), and this
// wizard asks for skills BEFORE powers — the book asks in the other order. So a
// roll can invalidate picks already made. Trim the excess and say so, rather
// than letting the character reach Review holding more than the class allows.
//
// Trims from the end, so the picks made first survive.
function trimRelatedToAllowance() {
  const limit = psiClass().skills?.occ_related_skills?.count ?? 0;
  if (S.related.length <= limit) { S.psiTrimmed = 0; return; }
  S.psiTrimmed = S.related.length - limit;
  S.related = S.related.slice(0, limit);
}

// The tier decides isp_base — PSIONIC_TIER_RULES gives minor and major
// different formulas and the rolled tier is what psiClass() resolves, so a roll
// or a skip moves an input computePools() has already read. BOOK-INGEST-AUDIT.md
// F70.
//
// setPsiShape below is deliberately NOT given this line, though F70 names it:
// the shape selects powers_starting and categories_allowed only, and cannot
// move any pool. Clearing there would re-roll every pool, and the starting
// money with them, for a choice no formula reads.
function doPsiRoll() {
  clearRolledPools();
  S.psiRoll = rollPsionics();
  trimRelatedToAllowance();
  // A new roll invalidates whatever the previous one allowed.
  S.psiShape = S.psiRoll.tier ? PSIONIC_TIER_RULES[S.psiRoll.tier].shapes[0].id : null;
  S.psiCategory = null;
  S.psi = [];
  render();
}
// "A player may skip step three entirely if he or she does not want a character
// with psionics." Recorded as a deliberate no rather than an unrolled blank.
function skipPsiRoll() {
  clearRolledPools();
  S.psiRoll = { roll: null, tier: null, skipped: true };
  trimRelatedToAllowance();
  S.psiShape = null; S.psiCategory = null; S.psi = [];
  render();
}
function setPsiShape(id) {
  S.psiShape = id; S.psiCategory = null; S.psi = []; render();
}
function setPsiCategory(cat) {
  S.psiCategory = cat || null;
  // Powers already chosen from another category are no longer legal.
  S.psi = S.psi.filter((n) => S.psiCatalog.find((p) => p.name === n)?.category === S.psiCategory);
  render();
}
// Step 3 as the book runs it: one percentile roll, and most characters get
// nothing. The odds are shown because a 74% chance of "no psionics" looks like
// a broken button otherwise.
function psiRollHtml() {
  const r = S.psiRoll;
  const odds = `<p class="muted small">01-09 major &nbsp;·&nbsp; 10-25 minor &nbsp;·&nbsp; 26-00 none.
    Most characters get nothing, and that is the common result rather than a failure.</p>`;

  if (!r) {
    return `<h3>Psionics</h3>
      <p class="muted">This class grants no psychic powers of its own, so the character rolls for them.</p>
      ${odds}
      <p><button class="btn btn-primary" onclick="doPsiRoll()">🎲 Roll for psionics</button>
        <button class="btn btn-ghost" onclick="skipPsiRoll()">Skip — no psionics</button></p>`;
  }

  const outcome = r.skipped
    ? `<b>Skipped</b> — this character has no psychic powers.`
    : `Rolled <b>${r.roll}</b> — ${r.tier ? `<b>${esc(r.tier)} psionic</b>` : '<b>no psionics</b>'}.`;

  // The major psionic's price, and what it cost this character in particular.
  const penalty = r.tier === 'major'
    ? `<p class="attr-note">A major psionic's related-skill allowance is halved
       (now ${psiClass().skills?.occ_related_skills?.count ?? 0}).
       ${S.psiTrimmed ? `<b>${S.psiTrimmed} already-chosen ${S.psiTrimmed === 1 ? 'skill was' : 'skills were'} removed.</b>` : ''}</p>` : '';

  // A tier the roll produced brings a choice of allowance with it, where the
  // book gives one. A minor psychic has only the single shape, so no radio
  // group is drawn for it.
  const spec = r.tier ? PSIONIC_TIER_RULES[r.tier] : null;
  const shapes = spec && spec.shapes.length > 1
    ? `<p class="small" style="margin-top:8px">How the powers are taken:</p>` + spec.shapes.map((s) =>
        `<label class="chkrow" style="cursor:pointer"><input type="radio" name="psi-shape"
          ${S.psiShape === s.id ? 'checked' : ''} onchange="setPsiShape('${s.id}')">
          <span>${esc(s.label)}</span></label>`).join('')
    : '';

  const shape = r.tier ? psionicShape(r.tier, S.psiShape) : null;
  const cats = shape && shape.categories === 1
    ? `<div class="rowline" style="margin-top:8px">
        <label class="small" for="psi-category" style="min-width:132px">Category</label>
        <select id="psi-category" onchange="setPsiCategory(this.value)" style="flex:1">
          <option value=""${S.psiCategory ? '' : ' selected'}>— choose —</option>
          ${PSIONIC_CATEGORIES.map((c) => `<option value="${c}"${c === S.psiCategory ? ' selected' : ''}>${c}</option>`).join('')}
        </select></div>`
    : '';

  return `<h3>Psionics</h3>
    <p>${outcome}</p>
    ${r.tier ? `<p class="muted small">I.S.P. ${esc(spec.isp_base)} — rolled on Review.</p>` : odds}
    ${penalty}
    ${shapes}${cats}
    <p style="margin-top:8px"><button class="btn btn-sm btn-ghost" onclick="doPsiRoll()">↻ reroll</button>
      ${r.tier ? `<button class="btn btn-sm btn-ghost" onclick="skipPsiRoll()">Take none</button>` : ''}</p>`;
}

// Group headers for the two picker lists, same idiom as the sheet's
// Psionics & Magic box (.power-group). The list arrives as filter matches
// plus chosen-but-unmatched entries appended so a pick never vanishes —
// sorting the combined list files those into their proper groups instead of
// leaving them dangling at the end. With a header per group, the per-row
// "L3 ·" / "Healing ·" prefix is redundant and gone.
//
// A TRADITION'S SPELLS FOLD UNDER THEIR OWN HEADING (js/traditions.js), below
// the general invocations. A pool only ever holds the traditions this class may
// reach, so each fold is the class's own and starts OPEN - Nate's call on
// 2026-09-26, where the codex's start closed. It can be closed, except while the
// filter has text or the fold holds a ticked spell: typing must reach
// everything, and a pick must never be out of sight - the rule the skill
// categories fold by (UI-AUDIT F43). `query` is the filter the list was cut by.
function spellGroupRows(list, count, kind = 'spell', gi = null, query = '') {
  const sorted = [...list].sort((a, b) =>
    ((a.level ?? Infinity) - (b.level ?? Infinity)) || (a.name || '').localeCompare(b.name || ''));
  const { general, traditions } = SpellTraditions.partition(sorted);
  if (!traditions.length) return spellLevelRows(general, count, kind, gi);
  const sel = powerList(kind, gi);
  const typed = !!String(query || '').trim();
  const folds = traditions.map((t) => {
    const uiKey = `spell-trad:${kind}:${gi ?? ''}:${t.id}`;
    const forced = typed || t.rows.some((sp) => sel.includes(sp.name));
    const open = forced || S.groupUi?.[uiKey]?.open !== false;
    const label = `${esc(t.label)}<span class="pick-group-n">${t.rows.length}</span>`;
    const head = forced
      ? `<div class="pick-group pick-trad">${label}</div>`
      : `<button type="button" class="pick-group pg-toggle pick-trad" aria-expanded="${open}"
          onclick="groupUi('${escJs(uiKey)}', 'open', ${!open})">${label}</button>`;
    return head + (open ? `<div class="pick-trad-body">${spellLevelRows(t.rows, count, kind, gi)}</div>` : '');
  }).join('');
  return spellLevelRows(general, count, kind, gi)
    + `<p class="pick-band">Tradition spells <span class="muted">— your class's own</span></p>` + folds;
}

// ONE ROW RENDERER for every power picker. There were four - spells, psionic
// powers, super abilities, Talents - each a copy of the same forty lines:
// count the groups, print a heading when the group changes, then a checkbox
// row that is disabled once the allowance is spent. They differed in what
// groups a row, what the row says, and what its right-hand column carries, so
// those three are what a caller states.
//
//   groupOf(item)   the heading a row sits under
//   label(group)    how that heading reads (default: as it is)
//   text(item)      the row's own markup, already escaped
//   right(item)     the right-hand column, already escaped
//   barred(item)    a reason beyond the allowance to refuse the row
//   after(item)     markup under a CHOSEN row, for a pick that asks something more
function powerRows(sorted, { count, kind, gi = null, groupOf, label = (g) => g, text, right, barred = null, after = null }) {
  const sizes = sorted.reduce((m, x) => { const g = groupOf(x);
    return m.set(g, (m.get(g) || 0) + 1); }, new Map());
  let last = null;
  return sorted.map((it) => {
    const group = groupOf(it);
    const head = group !== last
      ? `<div class="pick-group">${esc(label(group))}<span class="pick-group-n">${sizes.get(group)}</span></div>`
      : '';
    last = group;
    const sel = powerList(kind, gi);
    const on = sel.includes(it.name);
    const blocked = !on && (sel.length >= count || (barred ? barred(it) : false));
    return head + `<label class="chkrow" style="${blocked ? 'opacity:0.45' : 'cursor:pointer'}">
      <input type="checkbox" ${on ? 'checked' : ''} ${blocked ? 'disabled' : ''}
        data-act="power" data-kind="${kind}" data-name="${esc(it.name)}"${
        gi == null ? '' : ` data-gi="${gi}"`}>
      <span>${text(it)}</span>
      <span class="pct">${right(it)}</span></label>${on && after ? after(it) : ''}`;
  }).join('');
}

// By a key, then by name, with the rows that have no key last.
const byKeyThenName = (key) => (a, b) =>
  (a[key] || '\uffff').localeCompare(b[key] || '\uffff') || (a.name || '').localeCompare(b.name || '');

// Spells arrive sorted by their caller, which also splits them by tradition.
function spellLevelRows(sorted, count, kind, gi) {
  const asks = (kind === 'spell' || kind === 'spell-start')
    && startingGroups(S.cls, 'spell')[gi ?? 0]?.form === 'choose';
  return powerRows(sorted, {
    count, kind, gi, after: asks ? spellFormPick : null,
    groupOf: (sp) => (sp.level != null ? `Level ${sp.level}` : 'Unleveled'),
    text: (sp) => `${esc(sp.name)}${sp.ppe_note ? ` <span class="muted small">&mdash; ${esc(sp.ppe_note)}</span>` : ''}`,
    right: (sp) => `${sp.ppe}${sp.ppe_note && sp.ppe > 0 ? '+' : ''} P.P.E.`,
  });
}

// Spell or ritual, under a chosen invocation of a class that asks (BTS
// pp.99-100). A spell until the player says otherwise.
function spellFormPick(sp) {
  const held = S.spellForms?.[sp.name] === 'ritual' ? 'ritual' : 'spell';
  return `<div class="form-pick"><label>Known as a <select data-act="spell-form" data-name="${esc(sp.name)}"
    aria-label="Known as a (${esc(sp.name)})">${
    ['spell', 'ritual'].map((f) => `<option value="${f}"${f === held ? ' selected' : ''}>${f}</option>`).join('')
  }</select></label></div>`;
}

function psiGroupRows(list, count, kind = 'psi', gi = null) {
  return powerRows([...list].sort(byKeyThenName('category')), {
    count, kind, gi,
    groupOf: (p) => p.category || 'Uncategorized',
    text: (p) => `${esc(p.name)}${p.isp_note ? ` <span class="muted small">&mdash; ${esc(p.isp_note)}</span>` : ''}`,
    right: (p) => `${p.isp}${p.isp_note && p.isp > 0 ? '+' : ''} I.S.P.`,
  });
}

// A super ability's rows. Grouped by TIER rather than by category, and the
// right-hand column is the stat line rather than a cost, because a super
// ability has none: it is a permanent trait, which is the whole reason it
// needed a table of its own rather than a spell row.
//
// Only 41 of the 364 rows carry a range and 22 a damage (production,
// 2026-09-13), so most rows show nothing there. An empty column is the honest
// answer - the book prints no stat block for Extraordinary Speed either.
function superGroupRows(list, count, kind = 'super', gi = null) {
  return powerRows([...list].sort(byKeyThenName('tier')), {
    count, kind, gi,
    groupOf: (a) => a.tier || 'Untiered',
    label: (t) => (t === 'minor' ? 'Minor super abilities'
      : t === 'major' ? 'Major super abilities' : 'Untiered'),
    text: (a) => esc(a.name),
    right: (a) => esc([a.range, a.damage].filter(Boolean).join(' \u00b7 ')),
  });
}

// A Nightbane Talent's rows. Grouped by TIER - common against elite - and the
// right-hand column carries BOTH COSTS, which is the one thing this picker
// must not do the way the other three do. A Talent is bought with a permanent
// P.P.E. expenditure and paid for again every activation, so a picker showing
// one number would be showing the wrong one: `15 + 20` reads as fifteen to
// acquire, twenty to use.
//
// A Talent the character is too low to take is shown DISABLED with the level
// it needs, rather than hidden. Ten of the core book's 25 are level-gated, and
// hiding them would make the list change size as a character grows with no
// explanation on screen.
function talentGroupRows(list, count, kind = 'talent', gi = null, atLevel = 1) {
  const tooLow = (a) => Number.isFinite(a.min_character_level) && atLevel < a.min_character_level;
  return powerRows([...list].sort(byKeyThenName('tier')), {
    count, kind, gi,
    groupOf: (a) => a.tier || 'Untiered',
    label: (t) => (t === 'common' ? 'Common Talents'
      : t === 'elite' ? 'Elite Talents' : 'Untiered'),
    barred: tooLow,
    text: (a) => `${esc(a.name)}${a.prerequisite
        ? ` <span class="muted small">needs ${esc(a.prerequisite)}</span>` : ''}`,
    right: (a) => {
      const cost = [Number.isFinite(a.acquire_ppe) ? `${a.acquire_ppe}` : null,
                    Number.isFinite(a.ppe) ? `${a.ppe}` : null]
        .filter((x) => x !== null).join(' + ');
      return esc(tooLow(a) ? `level ${a.min_character_level}+` : (cost ? `${cost} P.P.E.` : ''));
    },
  });
}

// The level-1 picks for a power that comes IN TIERS: super abilities and
// Talents. One body for both, which were the same forty lines with five words
// changed. Each group filters the catalog to its own list or its own tiers,
// leaves out what another group already took, and says which named rows the
// catalog does not hold yet.
//
//   kind       the powerList kind the picks are stored under
//   catalog    the rows to choose from
//   filterKey  the S key holding the filter text; idPrefix its input's id
//   one, many  the noun, for "1 talent" / "2 talents"
//   rows       the row renderer for one group's list
//   granted    names the class gives outright, and grantedBy who gives them
//   title, hint  the heading and the small print beside the count
//
// SPELLS AND SPLIT PSIONICS RUN THROUGH THE SAME LOOP, which they each used to
// write out again. What they do differently is stated by the caller, and each
// of these defaults to what a tiered power does:
//
//   admits(g, row)  whether an unnamed group reaches a row (default: its tiers)
//   gate(g)         how an unnamed group's restriction reads
//   open(row)       a second gate applied after the first, with gatedNote(n)
//                   saying how many rows it withheld - the psychic tier
//   flat            one group writing into the flat list, under no index
//   inputId         the filter box's id when it is not `idPrefix` + the index
//   groupHead       false to leave out the per-group count line
//   noteTail        words added to "the catalog cannot check this one"
//   unknownNamed    false to say nothing about a named row the catalog lacks
//   head(taken, total)  the heading, in place of the granted list and title
function tieredStartHtml(groups, o) {
  const total = groups.reduce((n, g) => n + g.count, 0);
  const at = (gi) => (o.flat ? null : gi);
  const takenAll = () => groups.flatMap((g, i) => powerList(o.kind, at(i)));
  const admits = o.admits || ((g, a) => !g.tiers || g.tiers.includes(a.tier));
  const gateOf = o.gate || ((g) => (g.tiers && g.tiers.length ? g.tiers.join(' or ') : 'either tier'));

  const blocks = groups.map((g, gi) => {
    const chosen = powerList(o.kind, at(gi));
    // A named list is the tightest restriction and REPLACES the group's own
    // gate - a group that names its rows is not also asking about levels,
    // categories or tiers. The same rule spellGrantBlock applies to a grant.
    const named = g.from && new Set(g.from.map((n) => n.toLowerCase()));
    // A power is taken once, so the other groups' picks are out of this one.
    const elsewhere = new Set(takenAll().filter((n) => !chosen.includes(n))
      .map((n) => String(n).toLowerCase()));
    const admitted = o.catalog.filter((a) => inSystem(a)
      && (named ? named.has(String(a.name).toLowerCase()) : admits(g, a))
      && !elsewhere.has(String(a.name).toLowerCase()));
    const pool = o.open ? admitted.filter(o.open) : admitted;
    const gated = admitted.length - pool.length;
    // A name the catalog does not carry would silently shrink the list, so say
    // so.
    const unknownNamed = named && o.unknownNamed !== false
      ? g.from.filter((n) => !o.catalog.some((x) => String(x.name).toLowerCase() === n.toLowerCase()))
      : [];
    // A chosen row stays visible whatever the filter says, or narrowing the
    // list would look like it had un-picked something.
    const list = Picker.filter(pool, S[o.filterKey])
      .concat(pool.filter((a) => chosen.includes(a.name) && !Picker.match(a, S[o.filterKey])));
    const gate = named ? `a list of ${g.from.length}` : gateOf(g);
    return (o.groupHead === false ? '' : `<p class="small" style="margin-top:12px"><b>${g.count}
      ${g.count === 1 ? o.one : o.many}</b> <span class="muted">from ${esc(gate)}</span>
      <span class="muted">&mdash; ${chosen.length}/${g.count}</span></p>`)
      + (g.note ? `<p class="attr-note">${esc(g.note)} &mdash; the catalog cannot check this one${
        o.noteTail || ''}.</p>` : '')
      + (gated ? o.gatedNote(gated) : '')
      + (unknownNamed.length ? `<p class="attr-note">${unknownNamed.length} named
        ${unknownNamed.length === 1 ? `${o.one} is` : `${o.many} are`} not in the catalog yet:
        ${esc(unknownNamed.join(', '))}.</p>` : '')
      + Picker.inputHtml({ id: o.inputId || `${o.idPrefix}${gi}`, value: S[o.filterKey],
          placeholder: o.placeholder,
          shown: Picker.filter(pool, S[o.filterKey]).length, total: pool.length })
      + o.rows(list, g.count, gi);
  }).join('');

  if (o.head) return o.head(takenAll().length, total) + blocks;
  const granted = (o.granted || []).filter((n) => typeof n === 'string' && n.trim());
  // Every caller passes constants today; escaped anyway, so a title built from
  // a class's own words one day cannot write markup.
  return (granted.length ? `<h3>${escHtml(o.title)} &mdash; ${granted.length} granted by ${escHtml(o.grantedBy)}
      <span class="muted small">(already on the character)</span></h3>`
      + granted.map((n) => `<div class="chkrow"><span>${esc(n)}</span></div>`).join('') : '')
    + `<h3>${escHtml(o.title)} &mdash; ${takenAll().length}/${total}
    <span class="muted small">(${escHtml(o.hint)})</span></h3>`
    + blocks;
}

// The level-1 Talent picks. The book gives ONE free Talent at first level
// (printed 106), so the single-group shape is the normal case here - but the
// group form is rendered either way, because an Elite Talent granted by a
// chosen Morphus characteristic arrives as a second group.
function startingTalentHtml(groups) {
  if (!groups.length) return '';
  return tieredStartHtml(groups, {
    kind: 'talent-start', catalog: S.talentCatalog, filterKey: 'talentFilter', idPrefix: 'talent-filter-',
    one: 'talent', many: 'talents', placeholder: 'Filter talents\u2026',
    rows: (list, count, gi) => talentGroupRows(list, count, 'talent-start', gi, 1),
    granted: psiClass()?.talents?.talents, grantedBy: 'the class',
    title: 'Talents', hint: 'acquire cost + activation cost',
  });
}

// The level-1 super-ability picks. ALWAYS the group form, because every Power
// Category that grants any grants them split by tier - "one major super
// ability, and one minor" (printed 56) - so unlike spells and psionics there is
// no single-group shape worth a second renderer.
function startingSuperHtml(groups) {
  return tieredStartHtml(groups, {
    kind: 'super-start', catalog: S.superCatalog, filterKey: 'superFilter', idPrefix: 'super-filter-',
    one: 'ability', many: 'abilities', placeholder: 'Filter super abilities\u2026',
    rows: (list, count, gi) => superGroupRows(list, count, 'super-start', gi),
    granted: psiClass()?.super_abilities?.abilities, grantedBy: 'the Power Category',
    title: 'Super abilities', hint: 'in the tiers the book keeps apart',
  });
}

// Spells a class knows OUTRIGHT, listed rather than picked.
//
// The Shifter's twenty and the Techno-Wizard's twenty-five have reached the
// character since powersPayload started folding them in, and the step where a
// player looks for their spells showed none of them. Read-only rows rather than
// ticked checkboxes: a disabled checkbox beside a spell the character HAS reads
// as one it may not take.
function grantedSpellHtml(names) {
  if (!names.length) return '';
  const flat = SpellTraditions.unleveled(S.spellCatalog);
  const entries = names.map((n) => {
    const sp = S.spellCatalog.find((x) => x.name === n);
    // A granted name the catalog does not carry still reaches the character,
    // with no level and no cost - the same silence the two pickers already call
    // out on a `from` list, said here for the same reason. A tradition with no
    // levels prints none: its stored 0 is the column's default (F123).
    return `<li>${esc(n)} <span class="muted small">&mdash; ${sp
      ? `${flat.has(SpellTraditions.slugOf(sp)) ? '' : `level ${sp.level}, `}${sp.ppe}${sp.ppe_note && sp.ppe > 0 ? '+' : ''} P.P.E.`
      : 'not in the catalog yet'}</span></li>`;
  });
  const columns = [];
  for (let i = 0; i < entries.length; i += REVIEW_COLUMN) columns.push(entries.slice(i, i + REVIEW_COLUMN));
  return `<div class="review-cols">${columns
    .map((col) => `<ul class="review-col">${col.join('')}</ul>`).join('')}</div>`;
}

// Picks a class states as a LEVEL-1 SCHEDULE ENTRY, where nothing reads them.
// Said out loud rather than honoured — see startingPicksFor.
function misfiledSpellNote(n) {
  return n ? `<p class="attr-note">${n} more ${n === 1 ? 'spell is' : 'spells are'} stated in this
    class's per-level schedule at level 1, which creation does not read — a starting pick belongs in
    <code>spells_starting</code>. They are not offered here and nothing is guessed.</p>` : '';
}

// The level-1 spell picks, one block per starting group.
//
// One group is the overwhelming case and keeps writing into the flat `S.spells`
// it always has, so nothing about a saved draft changes. A class that SPLITS
// its starting pick - or bounds it with a named list, which is the Elemental
// Fusionist's eighteen - gets a block per group, keyed exactly as the
// Advancement step keys its per-grant pickers. They are the same problem.
//
// A class with NO starting pick gets a sentence saying which of the several
// nothings it is, and no picker at all. It used to get "Spells — 0/0" over a
// filter box and 543 disabled rows, which said only that something had gone
// wrong. `startingPicksFor` draws the distinctions; this states them.
function startingSpellHtml() {
  const magic = S.cls.magic;
  const start = startingPicksFor(S.cls, 'spell');
  if (!start.applicable) return '';
  const groups = start.groups;
  const granted = grantedSpellHtml(start.granted);
  const misfiled = misfiledSpellNote(start.misfiled);
  // A granted list is headed by its tradition when every spell in it shares
  // one - a Diabolist's are "Ward Symbols", not "Spells" (BOOK-INGEST-AUDIT F123).
  const grantedSlugs = start.granted.map((n) =>
    SpellTraditions.slugOf(S.spellCatalog.find((x) => x.name === n)));
  const grantedTitle = esc(SpellTraditions.listTitle(grantedSlugs));
  // The sentence under that heading counts in the same tradition's noun, so a
  // Diabolist's are "symbols"; a list mixing traditions stays "spells", the
  // rule listTitle keeps for its heading.
  const grantedKinds = new Set(grantedSlugs.map((s) => String(s || '').toLowerCase()));
  const grantedNoun = grantedKinds.size === 1
    ? SpellTraditions.noun([...grantedKinds][0], start.granted.length) : 'spells';

  if (!groups.length) {
    const head = (tail) => `<h3>Spells${tail}
      <span class="muted small">(${esc(magic.type)} magic)</span></h3>`;
    if (start.granted.length) {
      return `<h3>${grantedTitle} &mdash; ${start.granted.length} known
        <span class="muted small">(${esc(magic.type)} magic &middot; granted by the class)</span></h3>
        <p class="muted small">The book names this class's ${grantedNoun} outright, so there is nothing to
          choose here. All ${start.granted.length} are already on the character.</p>`
        + granted + misfiled;
    }
    if (start.unknown) {
      // Word for word the posture advPowerBlock takes one level up, because it
      // is the same posture: a class that never recorded a number gets said so
      // rather than shown an empty list, which reads as "this class starts with
      // no spells".
      return head('') + `<p class="warn">This class's definition does not record how many spells it
        starts with, so none are offered here. That is not the same as none — the books do state it
        for most casters. Re-import the class with <code>spells_starting</code>, or add them by hand
        on the sheet afterwards. Nothing is guessed.</p>` + misfiled;
    }
    return head(' &mdash; none at level 1') + `<p class="muted small">Its definition states a
      starting count of zero, which is an answer and not a gap — a dragon hatchling knows no spells
      until second level. Anything learned later is on the Advancement step.</p>` + misfiled;
  }

  const many = groups.length > 1;
  const kind = many ? 'spell-start' : 'spell';
  const one = groups[0];
  const rolled = !!one.form;
  const caption = rolled ? 'rolled for each spell level'
    : many ? 'in groups the book keeps apart'
    : one.from ? `from the class list of ${one.from.length}`
    : one.spell_levels ? `levels ${one.spell_levels.join(', ')}` : null;

  // A spell this system retells is offered as the retelling only.
  const retold = new Map(groups.map((g) => [g, retoldSpells(S.spellCatalog, S.system, g.traditions)]));

  // The loop is tieredStartHtml's. What a spell does differently: a lone group
  // prints no count line of its own, since the heading already carries it, and
  // keeps the bare `spell-filter` id; a note is the player's to honour; and
  // the rows are told the filter, because a tradition's fold opens while there
  // is text in it.
  return tieredStartHtml(groups, {
    kind, catalog: S.spellCatalog, filterKey: 'spellFilter', idPrefix: 'spell-filter-',
    flat: !many, inputId: many ? null : 'spell-filter', groupHead: many,
    one: 'spell', many: 'spells', placeholder: 'Filter spells…',
    admits: (g, sp) => (!g.spell_levels || g.spell_levels.includes(sp.level))
      && spellTraditionAllowed(sp, g.traditions) && !retold.get(g).has(String(sp.name).toLowerCase()),
    gate: (g) => (g.form ? `level${g.spell_levels.length === 1 ? '' : 's'} ${g.spell_levels.join(', ')}, ${
      g.form === 'both' ? 'each known as spell and ritual, ' : ''}rolled on ${String(g.dice).toUpperCase()}`
      : g.spell_levels ? `levels ${g.spell_levels.join(', ')}` : 'any spell level'),
    noteTail: ', so it is yours to honour',
    rows: (list, count, gi) => spellGroupRows(list, count, kind, many ? gi : null, S.spellFilter),
    // Granted spells first: they are what the character already has, and the
    // picker below is what it still owes a decision on.
    head: (taken) => (start.granted.length ? `<h3>${grantedTitle} &mdash; ${start.granted.length} granted by the class
      <span class="muted small">(already on the character)</span></h3>` + granted : '')
    + `<h3>Spells — ${taken}/${start.total}
    <span class="muted small">(${esc(magic.type)} magic${caption ? ' · ' + esc(caption) : ''})</span></h3>${rolled
      ? `<p class="muted small">Each count below is what the dice came up, rolled once for this
      character. A chosen invocation is known as a spell or as a ritual: say which under it.</p>` : ''}`,
  }) + misfiled;
}

// The level-1 psionic picks when the book SPLITS them across categories - the
// Delphi Juicer's "3 Physical + 1 Super", the Mind Mage's three from each of
// four. Stored as one open count over every category they touch, both let a
// player take every power from the widest one (CLASS-AUDIT.md S9).
//
// No rolled tier reaches here: rolling happens only for a class that declares
// no psionics block at all, and a split is declared on one. So this needs
// neither the from_roll shape nor the single-category prompt.
function startingPsiHtml(cls, groups) {
  const tier = cls.psionics.type;
  // The loop is tieredStartHtml's. What a psionic power adds is a second gate,
  // and a sentence counting what it withheld.
  return tieredStartHtml(groups, {
    kind: 'psi-start', catalog: S.psiCatalog, filterKey: 'psiFilter', idPrefix: 'psi-filter-',
    one: 'power', many: 'powers', placeholder: 'Filter powers…',
    // categoryAllows, not a plain includes: an entry may be an object narrowing
    // what it admits (F16), and this picker is the one the single-group one is
    // not (BOOK-INGEST-AUDIT F69).
    admits: (g, p) => !g.categories || categoryAllows(g.categories, p),
    gate: (g) => (g.categories && g.categories.length
      ? g.categories.map(categoryLabel).join(', ') : 'any category'),
    // The per-power tier gate, exactly as the single-group picker applies it:
    // a book can say an individual power needs a higher tier than its category.
    open: (p) => derive.meetsTier(tier, p.min_tier),
    gatedNote: (gated) => `<p class="attr-note">${gated} more ${gated === 1 ? 'power needs' : 'powers need'}
        a higher psychic tier than ${esc(tier)}.</p>`,
    // The single-group picker names a listed power the catalog lacks, and this
    // one never has. Kept as it was: saying it here would be a change to what
    // the step shows, and this is the loop moving and nothing else.
    unknownNamed: false,
    rows: (list, count, gi) => psiGroupRows(list, count, 'psi-start', gi),
    head: (taken, total) => `<h3>Psionic powers — ${taken}/${total}
    <span class="muted small">(${esc(tier)} psychic · in groups the book keeps apart)</span></h3>
    <p class="muted small">Each group has its own categories and its own budget. A power already
      chosen is not offered again.</p>`,
  });
}

function renderPowers() {
  const cls = psiClass();
  const psi = psiConfig(cls);
  const rolling = canRollPsionics();
  // Asked of the builder rather than of `S.cls.magic` being truthy: the Godling
  // carries `magic: { type: "none" }`, which is a block saying the class is NOT
  // a caster, and testing the block put a Spells heading over a class the step
  // should have called empty.
  const spells = startingSpellHtml();
  const superGroups = startingGroups(cls, 'super');
  const talentGroups = startingGroups(cls, 'talent');
  let inner = '';
  if (!spells && !psi && !rolling && !superGroups.length && !talentGroups.length) {
    inner = `<p class="muted">This class has no spellcasting, psionics, super abilities or talents — carry on.</p>`;
  }
  if (rolling) inner += psiRollHtml();
  inner += spells;
  const psiSplit = psi ? startingGroups(cls, 'psionic') : [];
  if (psi && psiSplit.length > 1) {
    inner += startingPsiHtml(cls, psiSplit);
  } else if (psi) {
    const tier = cls.psionics.type;
    // A shape that allows a single category narrows the pool to the one chosen.
    // Until it IS chosen the list stays empty rather than showing everything —
    // offering powers the character cannot legally take reads as a bug.
    const shape = cls.psionics.from_roll ? psionicShape(tier, S.psiShape) : null;
    const single = shape && shape.categories === 1;
    const allowed = single ? (S.psiCategory ? [S.psiCategory] : []) : psi.cats;
    // A named list replaces the category gate; the book has already said
    // exactly which powers this class may take.
    const named = psi.from && new Set(psi.from.map((n) => n.toLowerCase()));
    const inCategory = named
      ? S.psiCatalog.filter((p) => inSystem(p) && named.has(String(p.name).toLowerCase()))
      : S.psiCatalog.filter((p) => inSystem(p) && categoryAllows(allowed, p));
    // A name the catalog does not carry would silently shrink the list, so
    // say so - the same reasoning the skill cross-reference uses.
    const unknownNamed = named
      ? psi.from.filter((n) => !S.psiCatalog.some((x) => String(x.name).toLowerCase() === n.toLowerCase()))
      : [];
    // Two gates, and they are not the same. The category gate has always been
    // here (Super is master-only). This is the per-power one: a book can state
    // that an individual power needs a higher tier than its category implies.
    const pool = inCategory.filter((p) => derive.meetsTier(tier, p.min_tier));
    const gated = inCategory.length - pool.length;
    const list = Picker.filter(pool, S.psiFilter)
      .concat(pool.filter((p) => S.psi.includes(p.name) && !Picker.match(p, S.psiFilter)));

    inner += `<h3>Psionic powers — ${S.psi.length}/${psi.count}
      <span class="muted small">(${esc(tier)} psychic · ${psi.from ? 'from the class list'
        : (single && S.psiCategory ? [S.psiCategory] : psi.cats).map(categoryLabel).join(', ')})</span></h3>`
      + (single && !S.psiCategory
        ? `<p class="attr-note">Choose a category above — all ${psi.count} powers come from the same one.</p>` : '') +
      // Say that something is being withheld, so a short list reads as a rule
      // rather than as a gap in the catalog. Counted against the tier-gated
      // pool, not the filtered view — the filter is yours, the gate is not.
      (gated ? `<p class="attr-note">${gated} more ${gated === 1 ? 'power needs' : 'powers need'} a higher psychic tier than ${esc(tier)}.</p>` : '') +
      (unknownNamed.length ? `<p class="attr-note">${unknownNamed.length} named ${unknownNamed.length === 1 ? 'power is' : 'powers are'} not in the catalog yet: ${esc(unknownNamed.join(', '))}.</p>` : '') +
      Picker.inputHtml({ id: 'psi-filter', value: S.psiFilter, placeholder: 'Filter powers…',
        shown: Picker.filter(pool, S.psiFilter).length, total: pool.length }) +
      psiGroupRows(list, psi.count);
  }
  // Last, because a Heroes Unlimited character reads its Power Category after
  // its education: the two axes are independent and this is the one the book
  // calls the character's power.
  if (superGroups.length) inner += startingSuperHtml(superGroups);
  if (talentGroups.length) inner += startingTalentHtml(talentGroups);
  $('app').innerHTML = `
  <div class="panel">
    <h2>${superGroups.length ? 'Powers' : 'Magic &amp; Psionics'}
      <span class="muted small">— ${esc(S.cls.name)}</span></h2>
    ${inner}
  </div>
  <div class="nav"><button class="btn btn-ghost" onclick="goStep(ST.EQUIPMENT)">&larr; Back</button>
  <button class="btn btn-primary" onclick="nextStep()">${
    stepApplies(ST.ADVANCEMENT) ? 'Advancement' : stepApplies(ST.PURCHASES) ? 'Purchases' : 'Details'} &rarr;</button></div>`;
}

// ── the Purchases step (BTS pp.50-74) ──
// What a class sells for P.P.E., once, at creation: psionic powers, abilities,
// I.S.P., skill steps, saves. After every other choice, because a step raises a
// skill already held and the total is the whole roll, levels included. Prices
// and rules are js/ppe-purchases.js's through js/ppe-builder.js; the save sends
// the list, and the server adds what was bought. What is not spent stays in the
// permanent base (ruling of 2026-12-20).

// The skill chosen for each skill step on offer, by option index. View state,
// not the build: what was bought names its own skill.
let ppeSkill = {};
// One this build no longer holds is no choice.
const ppeSkillFor = (ctx) => (i) => (ctx.skills.some((s) => s.name === ppeSkill[i]) ? ppeSkill[i] : null);

function ppeCtx() {
  return { cls: psiClass(), purchases: S.ppePurchases || [], total: poolsPayload().ppe, skills: skillsPayload(),
    powers: powersPayload().filter((p) => p.type === 'psionic').map((p) => p.name), abilities: S.abilities };
}

// Why the Purchases step cannot be left, or ''. Nothing to judge before the
// P.P.E. is rolled; the save asks again.
function purchasesBlocker() {
  if (!stepApplies(ST.PURCHASES) || !S.pools) return '';
  return ppeProblems(ppeCtx())[0] || '';
}

function setPpeSkill(i, name) { ppeSkill[i] = name || null; render(); }

// `i` is the option's index in the class's list, so no name travels through
// markup. ppeOffer() is asked again here: a disabled button is a hint.
function buyPurchase(i) {
  const ctx = ppeCtx();
  const offer = ppeOffer(ctx, ppeSkillFor(ctx))[i];
  if (!offer || offer.why) return;
  S.ppePurchases = buyPpe(S.ppePurchases, offer.option, ppeSkill[i]);
  render();
}
function dropPurchase(i) { S.ppePurchases = dropPpe(S.ppePurchases, i); render(); }

const PPE_GROUPS = [['psionic', 'Psionic powers'], ['ability', 'Abilities'], ['isp', 'I.S.P.'],
  ['skill_pct', 'Skills'], ['save_bonus', 'Saving throws']];

function renderPurchases() {
  const why = purchasesBlocker();
  const ctx = ppeCtx();
  const state = ppeState(ctx);
  const offer = ppeOffer(ctx, ppeSkillFor(ctx)).map((o, i) => ({ ...o, i }));
  const row = ({ option, bought, why: no, i }) => {
    const psi = option.kind === 'psionic' ? S.psiCatalog.find((p) => p.name.toLowerCase() === option.name.toLowerCase()) : null;
    const gives = psi ? `${psi.category}, ${psi.isp ?? '—'} I.S.P. to use` : ppeGives(option);
    const pick = option.kind !== 'skill_pct' ? '' : `<br><select aria-label="Skill to raise with ${esc(option.name)}"
        onchange="setPpeSkill(${i}, this.value)"><option value="">— choose a skill —</option>${
        ctx.skills.filter((s) => s.pct > 0).map((s) => `<option value="${esc(s.name)}" ${
          ppeSkill[i] === s.name ? 'selected' : ''}>${esc(s.name)} ${s.pct}%</option>`).join('')}</select>`;
    return `<tr><td>${esc(option.name)}${gives ? ` <span class="muted small">(${esc(gives)})</span>` : ''}${
        option.max ? ` <span class="muted small">at most ${option.max}</span>` : ''}${
        bought > 1 ? ` <span class="muted small">bought ${bought}</span>` : ''}${pick}${
        no && no !== 'Bought.' ? `<br><span class="small muted">${esc(no)}</span>` : ''}</td>
      <td class="pct">${option.ppe}</td>
      <td>${no === 'Bought.' ? '<span class="small muted">Bought</span>'
        : `<button type="button" class="btn btn-sm" aria-label="Buy ${esc(option.name)} for ${option.ppe} P.P.E."
          ${no ? 'disabled' : ''} onclick="buyPurchase(${i})">Buy</button>`}</td></tr>`;
  };
  $('app').innerHTML = `
  <div class="panel">
    <h2>Purchases <span class="muted small">— ${esc(S.cls.name)}</span></h2>
    <p class="muted">This class may spend part of its permanent P.P.E. now, once. What is not spent
      stays in the base.</p>
    <p id="ppe-totals" role="status">P.P.E. rolled <b>${state.total}</b>, must stay <b>${state.keep}</b>,
      spent <b>${state.spent}</b>, left to spend <b>${Math.max(0, state.left)}</b>.
      Permanent base: <b>${state.total - state.spent}</b>.</p>
    ${S.ppePurchases.length ? `<h3>Bought</h3><table class="ppe-items ppe-bought">${S.ppePurchases.map((p, i) => `<tr>
      <td>${esc(ppeLine(ctx.cls, p))}</td>
      <td><button type="button" class="btn btn-sm btn-ghost" aria-label="Give back ${
        esc(p.name + (p.skill ? ` for ${p.skill}` : ''))}" onclick="dropPurchase(${i})">Give back</button></td></tr>`).join('')}</table>` : ''}
    ${PPE_GROUPS.map(([kind, label]) => {
      const rows = offer.filter((o) => o.option.kind === kind);
      return rows.length ? `<h3>${label} <span class="muted small">— price in P.P.E.</span></h3>
        <table class="ppe-items">${rows.map(row).join('')}</table>` : '';
    }).join('')}
  </div>
  <div class="nav"><button class="btn btn-ghost" onclick="prevStep()">&larr; Back</button>
  ${why ? `<span class="nav-why">${esc(why)}</span>` : ''}
  <button class="btn btn-primary" ${why ? 'disabled' : ''} onclick="nextStep()">Details &rarr;</button></div>`;
}

// The Details step — bio details. Optional; the derived percentages come straight from
// the attribute tables and are shown so the numbers are not a surprise later.
function renderDetails() {
  // Money is rolled with the pools, and this step is the first place it is
  // shown — rollForStep() makes that roll before this is drawn, or the field
  // would sit empty here and mysteriously fill in on Review.
  const d = derive.bio(S.attrs, null, derive.classBonuses(skillBonusClass(), S.level, rolledAll()), S.system);
  $('app').innerHTML = `
  <div class="panel">
    <h2>Details <span class="muted small">— ${esc(S.cls.name)}</span></h2>
    <p class="muted">The identity block from the printed sheet. <b>Alignment is required</b> — the book
      calls it the one mandatory part of this step, and there is deliberately no neutral. Everything
      else is optional and can be filled in later on the character sheet.</p>
    <p><button class="btn btn-sm" onclick="rollBioAll()">🎲 Roll the background tables</button>
      <span class="muted small">Fills only what is still blank. Every 🎲 rolls its own table (p.32-33);
      all of it is optional.</span></p>
    <div class="cols" style="margin-top:12px">
      <div>${BIO_FIELDS.slice(0, BIO_HALF).map(bioInput).join('')}</div>
      <div>${BIO_FIELDS.slice(BIO_HALF).map(bioInput).join('')}</div>
    </div>
    ${systemTablesHtml()}
    ${moneyFieldsHtml()}
    <h3>Derived from attributes</h3>
    <p class="small">Invoke Trust/Intimidate <b>${d.invoke_trust_pct}%</b> (M.A. ${S.attrs.MA ?? '—'})
      &nbsp;·&nbsp; Charm/Impress <b>${d.charm_impress_pct}%</b> (P.B. ${S.attrs.PB ?? '—'})</p>
    <p class="muted small">Combat bonuses and saving throws are derived the same way and appear on the
      sheet, where any of them can be overridden.</p>
  </div>
  <div class="nav"><button class="btn btn-ghost" onclick="prevStep()">&larr; Back</button>
  <button class="btn btn-primary" onclick="goStep(ST.REVIEW)">Review &rarr;</button></div>`;
}

function bioInput([key, label]) {
  // The label is a SIBLING of the control, so without a for= it names nothing:
  // the whole step read back as twenty anonymous textboxes. The id is derived
  // from the field key, which is a fixed slug from BIO_FIELDS, so two rows
  // cannot collide and nothing has to be tracked by hand.
  const id = `bio-${key}`;
  // Alignment is the one field on this step the book calls mandatory, and the
  // only one with a closed set of answers. Everything else here is free text
  // flavour that can stay blank forever.
  const control = key === 'alignment'
    ? `<select id="${id}" onchange="setBio('alignment', this.value)" style="flex:1">${rules.alignmentOptions(S.bio.alignment)}</select>`
    : `<input type="text" id="${id}" value="${esc(S.bio[key] ?? '')}" onchange="setBio('${key}', this.value)" style="flex:1">`;
  // Every field the book prints a table for gets a die beside it. The rest are
  // free text: there is no table for a character's name. A table tagged with
  // other systems is not this game's, so its field is plain text here.
  const rollable = rules.backgroundTablesFor(S.system).includes(key);
  // What this field's result granted, said beside it, since it moves numbers.
  const grant = S.bgBonuses?.[key] ? rules.describeBonuses(S.bgBonuses[key]) : '';
  const grantText = grant ? ` <span class="small muted" title="Counted on the sheet like a class bonus">grants ${esc(grant)}</span>` : '';
  const die = rollable ? ` <button class="btn btn-sm btn-ghost" title="Roll on the ${esc(rules.BACKGROUND_TABLES[key].label)} table"
    onclick="rollBio('${key}')">🎲</button>` : '';
  // The Age table's own note: double the years for an elf, dwarf or changeling.
  const ageOpt = key === 'age'
    ? ` <label class="small" title="Multiply the rolled age by two, per the table's note">
        <input type="checkbox" ${S.longLived ? 'checked' : ''} onchange="setLongLived(this.checked)"> long-lived race (×2)</label>` : '';
  return `<div class="rowline">
    <label class="small" for="${id}" style="min-width:132px">${esc(bioLabel([key, label]))}${key === 'alignment' ? ' <span class="req">*</span>' : ''}</label>
    ${control}${die}${ageOpt}${grantText}
  </div>`;
}

// The tables this game offers that are not one of the identity fields above:
// a system's own tables (Dead Reign's, p.161-163) have no line on the printed
// sheet's identity block. Each is a field of its own, rolled or typed, stored
// in the bio under the table's key. Nothing at all when there are none.
function systemTablesHtml() {
  const listed = new Set(BIO_FIELDS.map(([k]) => k));
  const extra = rules.backgroundTablesFor(S.system).filter((k) => !listed.has(k));
  if (!extra.length) return '';
  const rows = extra.map((k) => bioInput([k, rules.BACKGROUND_TABLES[k].label])).join('');
  return `<h3>${esc(SYSTEM_LABEL[S.system] || 'This game')}'s background tables</h3>
    <p class="muted small">Optional, like the rest. A result that grants a bonus is counted on the
      sheet the way a class bonus is; one that grants skills is text for you to apply.</p>
    <div>${rows}</div>`;
}

// What the money tables on the Equipment step gave besides cash, editable here.
function moneyFieldsHtml() {
  if (S.cls?.starting_money != null) return '';
  const fields = rules.startingMoneyFields(S.system);
  return fields.length ? `<h3>Property</h3><div>${fields.map(bioInput).join('')}</div>` : '';
}

// The book's tables are optional, so a roll just fills the field — no
// confirmation, and typing over it is always allowed. A result that grants
// something has it rolled now and kept, replacing this table's last grant.
function rollBio(key) {
  const r = rules.rollBackground(key, { double: key === 'age' && S.longLived, rollDice: evalDiceBonus });
  if (!r || r.text == null) return;
  S.bio[key] = r.text;
  S.bioRolls[key] = r.roll;
  S.bgBonuses ||= {};
  if (r.bonuses) S.bgBonuses[key] = r.bonuses; else delete S.bgBonuses[key];
  render();
}

// Fills only what is still blank, so a name and age already decided survive.
function rollBioAll() {
  for (const key of rules.backgroundTablesFor(S.system)) {
    if (S.bio[key]) continue;
    rollBio(key);
  }
  render();
}

// Re-rolls the age when the multiplier changes, since the old value was rolled
// under the other assumption and leaving it would be quietly wrong.
function setLongLived(on) {
  S.longLived = !!on;
  if (S.bio.age) rollBio('age'); else render();
}

function setBio(key, value) {
  const v = String(value).trim();
  if (v) S.bio[key] = v; else delete S.bio[key];
  // Clearing the box hands the sum back to the dice.
  if (key === 'money') S.moneyTyped = !!v;
  dropTypedGrant(key);
  queueDraftSave();
}

// A typed result is not a roll, so it grants nothing: what the last roll on
// this table granted goes with the text it was rolled with. Redrawn only
// then, so the "grants" note does not outlive it.
function dropTypedGrant(key) {
  if (!S.bgBonuses?.[key]) return;
  delete S.bgBonuses[key];
  render();
}

// The fields a player TYPES, here and in setBio above, do not re-render: a
// render rebuilds the input the cursor is still in. render() is also the only
// thing that queued a draft save, so a name, a campaign or a background line
// was in the draft only if something else was clicked afterwards. A player
// who typed the name last and closed the tab resumed a character with none.
function setDetail(key, value) {
  S[key] = value;
  queueDraftSave();
}
// Four lists, not two: what the class grants at level 1, and what the levels
// above it earned. Kept apart so each picker counts against its own budget —
// folding the level-6 spells into S.spells would put the Powers step over its
// starting allowance and read as a bug.
function powerList(kind, at = null) {
  switch (kind) {
    case 'spell': return S.spells;
    case 'psi': return S.psi;
    // Per grant, because each level's spells are capped by that level.
    case 'spell-adv': return S.levelSpells[at] || (S.levelSpells[at] = []);
    // The -start pair is to the flat `spells`/`psi` what -adv is to them: the
    // same level, a different rule, so each group keeps its own budget. Only a
    // class that SPLITS its level-1 pick uses them.
    case 'spell-start': return S.spellGroups[at] || (S.spellGroups[at] = []);
    case 'psi-start': return S.psiGroups[at] || (S.psiGroups[at] = []);
    // Heroes Unlimited's super abilities, the same three shapes.
    case 'super': return S.supers;
    case 'super-start': return S.superGroups[at] || (S.superGroups[at] = []);
    case 'super-adv': return S.levelSupers[at] || (S.levelSupers[at] = []);
    // Nightbane Talents, the same three shapes. The -adv one is REAL here
    // where super-adv is vestigial: the book grants a free Talent at levels
    // four, seven, ten and twelve.
    case 'talent': return S.talents;
    case 'talent-start': return S.talentGroups[at] || (S.talentGroups[at] = []);
    case 'talent-adv': return S.levelTalents[at] || (S.levelTalents[at] = []);
    case 'psi-adv': return S.levelPsi[at] || (S.levelPsi[at] = []);
    // NAMED RATHER THAN LEFT TO `default`. The catch-all this replaces returned
    // the level-up PSIONIC list for every unrecognised kind, so a new kind whose
    // wiring was half done wrote its picks into a psychic's level-6 powers and
    // looked like it worked.
    default: throw new Error(`powerList: unknown kind ${kind}`);
  }
}

function togglePower(kind, name, at = null) {
  const list = powerList(kind, at);
  const i = list.indexOf(name);
  if (i >= 0) list.splice(i, 1); else list.push(name);
  // A new pick is a spell until it is switched, whatever it was when last held.
  if (i < 0 && (kind === 'spell' || kind === 'spell-start')) {
    S.spellForms = Object.fromEntries(Object.entries(S.spellForms || {}).filter(([n]) => n !== name));
  }
  render();
}

// The Review step — review & save
//
// A character's I.Q. adds a ONE-TIME bonus to every skill percentage (p.22).
// One-time is the operative word: it lands in the starting number and never
// again, which is why it is added here at creation rather than anywhere that
// runs per level.
//
// It reaches secondary skills too. The book's "no skill bonuses are applicable"
// is about the bonus printed in parentheses on the O.C.C. page — it says so in
// the same breath, "the bonus indicated in parentheses applies only to O.C.C.
// related skill selections". The I.Q. bonus is a separate paragraph about the
// character rather than the occupation, and withholding it would make a
// genius's hobby skills identical to a dullard's.
//
// A skill with no percentage at all — W.P.s, hand to hand — stays at zero. It
// is not a percentile skill, so there is nothing for a percentage bonus to
// modify, and giving it a number would invent a roll that does not exist.

// The character's skills as they stand at level 1 — the class's own, the
// choice-group picks, and the related and secondary skills chosen on the
// Skills step. The rule is js/wizard-rules.js's, so a test can run it; this
// hands it the wizard's state and the helpers that still live here.
function skillsAtLevelOne() {
  const replaced = handToHandReplaced();
  // Level ONE on purpose, the only place the wizard still says so: the I.Q.
  // bonus is a one-time gift to the skills a character starts with (Nate's
  // ruling, 2026-10-10), so it is read off the character as it stood then.
  const iq = derive.bio(S.attrs, null, derive.classBonuses(skillBonusClass(1), 1, rolledAll()), S.system).iq_skill_bonus_pct || 0;
  return skillsAtLevelOneFor(S, { skillByName, replaced, iq, psiClass, resolveSkill, programSkills, pairedWith,
    namedProgramSkills });
}

// What actually gets saved: the level-1 skills advanced to the starting level,
// plus anything picked with the grants those levels earned.
//
// The two halves follow OPPOSITE rules and that is the whole reason they are
// computed separately. A skill held since level 1 advances by its per-level
// step for every level gained. A skill picked at level 5 is NEW and starts at
// its catalog base — it does not arrive back-dated with five levels of bonus.
function skillsPayload() {
  const rows = skillsAtLevelOne();
  if (S.level <= 1) return rows;
  const gained = S.level - 1;
  const advanced = rows.map((sk) => (sk.pct && sk.per_level
    ? { ...sk, pct: advancedPercent(sk.pct, sk.per_level, gained) }
    : sk));
  // Filtered like the level-1 rows, and defensively: setLevelPick() never
  // leaves two chosen styles standing, but a draft saved before it asked can.
  const replaced = handToHandReplaced();
  return [...advanced, ...levelPickRows().filter((row) => !replaced.has(String(row.name).toLowerCase()))];
}

// Skills chosen with the picks the levels granted. `gained_at_level` records
// which level earned each, the same provenance a live level-up writes.
// Which slot each level-gained power filled, so the server can check it
// against the right grant. The wizard's grant index IS the order
// spellGrantsFor returned, so the slot rides along from there.
function levelPickRows() {
  const find = (n) => skillByName().get(n)
    || (isFamilyName(n) ? { ...(skillByName().get(otherRowFor(n)) || {}), name: n } : {});
  const out = [];
  skillGrantsFor(S.cls, 1, S.level).forEach((g) => {
    for (const name of (S.levelPicks[grantKey('skill', g)] || []).filter(Boolean)) {
      const r = find(name);
      out.push({
        // The server's own rule for a pick made on the sheet, so the same pick
        // made here saves the same number.
        name, category: r.category,
        pct: newPickPercent({ ...r, name }, S.attrs, g.categories, { secondary: g.kind === 'secondary' }),
        per_level: r.per_level || 0,
        type: g.kind === 'secondary' ? 'secondary' : 'related',
        gained_at_level: g.level,
      });
    }
  });
  return out;
}

// How many of the granted picks were actually spent. The server recomputes the
// allowance from the class and banks whatever this leaves over, so a wrong
// number here cannot grant a character more picks than its class allows.
function picksSpent() {
  return Object.values(S.levelPicks).flat().filter(Boolean).length;
}
// ---------- review layout ----------
// The review used to run everything together as one dot-separated paragraph.
// A Chiang-Ku Hatchling arrives with 31 skills, which as prose is unreadable
// and — more to the point — hides the duplicates that make a save fail.

const REVIEW_COLUMN = 15;   // entries per column before a new one starts

function poolRow(label, v) {
  // Escaped: one caller hands this the starting sum, which is free text the
  // player typed.
  return v == null ? '' : `<div class="stat-row"><span>${esc(label)}</span><b>${esc(String(v))}</b></div>`;
}

// A section laid out in columns of REVIEW_COLUMN, so a long list reads down
// rather than wrapping across. Omitted entirely when there is nothing in it —
// a class with no spells should not show an empty Spells heading.
function listSection(title, entries) {
  if (!entries.length) return '';
  const columns = [];
  for (let i = 0; i < entries.length; i += REVIEW_COLUMN) {
    columns.push(entries.slice(i, i + REVIEW_COLUMN));
  }
  return `<h3>${esc(title)} <span class="muted small">(${entries.length})</span></h3>
    <div class="review-cols">
      ${columns.map((col) => `<ul class="review-col">${col.map((e) => `<li>${e}</li>`).join('')}</ul>`).join('')}
    </div>`;
}

// The Review step's held spells, one list per heading the sheet would give
// them (BOOK-INGEST-AUDIT F123): general invocations under "Spells", each
// tradition under its own label, in the sheet's order (`heldOrder`). The
// tradition is read off the catalog by name, as the sheet reads it, so the
// payload the save sends is unchanged. A tradition with no levels drops "L0".
function reviewSpellSections(spells) {
  const flat = SpellTraditions.unleveled(S.spellCatalog);
  const by = new Map();
  for (const x of spells) {
    const t = SpellTraditions.slugOf(S.spellCatalog.find((c) => c.name === x.name));
    if (!by.has(t)) by.set(t, []);
    by.get(t).push(x);
  }
  return [...by.keys()].sort(SpellTraditions.heldOrder).map((t) => listSection(
    t ? SpellTraditions.label(t) : 'Spells',
    by.get(t).map((x) => esc(x.name)
      + ` <span class="muted">${flat.has(t) ? '' : `L${x.level} · `}${x.cost} P.P.E.${
        FORM_LABELS[x.form] ? ` · ${FORM_LABELS[x.form]}` : ''}</span>`),
  )).join('');
}

// Choice groups the player has not finished — "Pick 2" with one ticked.
//
// Read from S.groupPicks, which is what the Skills step's own pickers write,
// so these are the SAME numbers the player watched count up there. The server
// audit reports the same gap and hedges it as `approximate`, because it works
// backwards from a saved skill list where a group pick is indistinguishable
// from a skill the class granted by name. Here nothing has been flattened yet
// and the count is exact, so the hedge would be false and is not repeated.
function shortGroups() {
  const occ = psiClass().skills?.occ_skills || [];
  return occ.flatMap((g, gi) => {
    if (!isGroup(g)) return [];
    const want = parseInt(g.choose, 10);
    if (!Number.isFinite(want) || want <= 0) return [];
    const have = (S.groupPicks[gi] || []).length;
    if (have >= want) return [];
    const from = (g.from || []).map((r) => (typeof r === 'string' ? r : r?.name)).filter(Boolean);
    const label = from.length ? from.join(' / ')
      : (g.categories || []).map(categoryLabel).join(' / ') || 'the listed options';
    return [{ want, have, label }];
  });
}

function renderReview() {
  const p = poolsPayload();
  const buying = stepApplies(ST.PURCHASES);
  const campaigns = S.campaigns.filter((c) => c.system === S.system);
  const stat = (label, v) => v != null ? `<span class="statline">${label}: <b>${v}</b></span>` : '';
  // The 🎲 name panel (Phase 4c): the same panel as the campaign page's Name
  // boxes, asking the campaign-free list - a new character is at no table yet.
  // Its theme starts from the chosen race and occupation.
  namePanel.init({ campaignId: null, system: S.system });
  const nameClasses = () => ({ cls: S.rcc?.id, occ: S.occ });
  namePanel.classChanged('char-name', nameClasses());
  $('app').innerHTML = `
  <div class="panel">
    <h2>Review &amp; save</h2>
    <div class="rowline"><label class="small" for="char-name">Character name:</label>
      <input type="text" id="char-name" value="${esc(S.charName)}" placeholder="e.g. Sir Roderick" onchange="setDetail('charName', this.value.trim())">
      ${namePanel.button('char-name', { classes: nameClasses })}</div>
    ${namePanel.slot('char-name')}
    <div class="rowline"><label class="small" for="${campaigns.length ? 'campaign-sel' : 'new-campaign'}">Campaign:</label>
      <select id="campaign-sel" ${campaigns.length ? '' : 'hidden'} onchange="setDetail('campaignId', +this.value||null)">
        <option value="">— pick —</option>
        ${campaigns.map((c) => {
          // Disabled rather than hidden, the barred-occupation pattern: a
          // player looking for their table should learn it is closed, not
          // that it does not exist. The server refuses regardless.
          const joinable = c.can_join !== false;
          return `<option value="${c.id}" ${S.campaignId === c.id ? 'selected' : ''}${joinable ? '' : ' disabled'}>${esc(c.name)} (GM: ${esc(c.gm_email)})${joinable ? '' : ' — closed to new characters'}</option>`;
        }).join('')}
      </select>
      <span class="muted small">${campaigns.length ? 'or new:' : 'none yet for this game — name one:'}</span>
      <input type="text" id="new-campaign" value="${esc(S.newCampaign)}" placeholder="New campaign name" aria-label="New campaign name" onchange="setDetail('newCampaign', this.value.trim())">
    </div>

    <h3>${esc(S.cls.name)} <span class="muted small">(${esc(S.system)} · ${esc(classSlotLabel(S.system, S.cls.category, S.cls.category))})</span>
      — Level ${S.level}, ${(startingXp()).toLocaleString()} XP</h3>
    ${S.level > 1 ? `<p class="small muted">Starting above level 1: the pools below include
      every level's growth, and ${picksSpent()} of
      ${skillGrantsFor(S.cls, 1, S.level).reduce((n, g) => n + g.count, 0)} granted skill picks
      are chosen — the rest are banked and wait on the sheet.</p>` : ''}
    <p class="small">Alignment: ${S.bio.alignment
      ? `<b>${esc(S.bio.alignment)}</b>${rules.alignmentGroup(S.bio.alignment) ? ` <span class="muted">(${rules.alignmentGroup(S.bio.alignment)})</span>` : ''}`
      : `<span class="warn">not chosen — required.</span>
         <button type="button" class="btn btn-sm btn-ghost" onclick="goStep(ST.DETAILS)">Go to Details</button>`}</p>
    ${(() => {
      // ADVISORY, like the choice groups below: related and secondary picks
      // left unspent at level 1 are simply not taken, and until now nothing on
      // the way here said any were left.
      const sk = psiClass().skills || {};
      const relWant = sk.occ_related_skills?.count || 0;
      const secWant = sk.secondary_skills?.count || 0;
      // Picks SPENT, not rows: a Hand to Hand style costs more than one, by
      // the same sum the Skills step's own counter uses.
      const relHave = (S.related || []).length + handToHandSurcharge(psiClass(),
        (S.related || []).map((name) => ({ name, type: 'related' })));
      const secHave = (S.secondary || []).length;
      const left = [
        relHave < relWant ? `${relWant - relHave} of ${relWant} related skills` : '',
        secHave < secWant ? `${secWant - secHave} of ${secWant} secondary skills` : '',
      ].filter(Boolean);
      return left.length ? `<p class="small attr-note"><b>Not chosen yet:</b> ${left.join(' and ')}.
        You can save without them.
        <button type="button" class="btn btn-sm btn-ghost" onclick="goStep(ST.SKILLS)">Go to Skills</button></p>` : '';
    })()}
    ${(() => {
      // A per-category floor the picks no longer reach (F6). The server refuses
      // this set, so saying so here turns an opaque failure at the last button
      // into a sentence naming the step to go back to.
      // Only an UNREACHABLE floor, which is exactly what the server refuses. A
      // floor merely unmet is a player who has picks left to spend, and telling
      // them the save will fail would be false.
      const { short, unreachable } = relatedFloors(psiClass());
      return unreachable ? `<p class="small warn">This class requires at least
        ${short.map((f) => `${f.count} ${esc(f.categories.join(' or '))}`).join(' and ')}
        among its related skills, and the picks left cannot reach it — go back to
        Skills, or the save will be refused.</p>` : '';
    })()}
    ${(() => {
      // WARN, DO NOT BLOCK. The save succeeds either way and the primary button
      // stays live — docs/wizard-and-sheet.md argues against gating on these and
      // that reasoning stands. What it did not argue for was saying nothing at
      // all: until now the only surface in the app that mentioned an unfinished
      // choice group was the admin-only character audit, AFTER the save.
      const short = shortGroups();
      if (!short.length) return '';
      const one = (g) => `${g.have}/${g.want} from ${esc(g.label)}`;
      return `<div class="advisory"><b>Still to pick on the Skills step:</b> ${short.map(one).join('; ')}. You can save without them — the class simply grants fewer skills than it offers.</div>`;
    })()}

    <div class="review-stats">
      <div class="stat-col">
        <h4>Attributes</h4>
        ${(() => {
          // The number the sheet will show: what was rolled plus what the class
          // and the skills taken add, as the Attributes step already printed it.
          const add = derive.classBonuses(skillBonusClass(), S.level, rolledAll()).attributes || {};
          return ATTRS.map((a) => {
            const v = S.attrs[a];
            const plus = typeof v === 'number' && add[a] ? ` <span class="muted small">${add[a] > 0 ? '+' : ''}${add[a]} = </span>${v + add[a]}` : '';
            return `<div class="stat-row"><span>${a}</span><b>${v ?? '—'}${plus}</b></div>`;
          }).join('');
        })()}
      </div>
      <div class="stat-col">
        <h4>Pools <button class="btn btn-sm btn-ghost" onclick="computePools(true); render()">↻ reroll</button></h4>
        ${poolRow('H.P.', p.hp)}${poolRow('S.D.C.', p.sdc)}${poolRow('M.D.C.', p.mdc)}
        ${poolRow('P.P.E.', p.ppe)}${buying && S.ppePurchases.length
          ? poolRow('P.P.E. after purchases', ppeState(ppeCtx()).total - ppeState(ppeCtx()).spent) : ''
        }${poolRow('I.S.P.', p.isp)}${poolRow('Chi', p.chi)}
        ${S.bio.money ? poolRow(rules.currencyLabel(S.system), S.bio.money) : ''}
        ${(() => {
          // A game whose book gives a character with no Hand to Hand style a
          // schedule of its own (Dead Reign p.176, js/hand-to-hand.js) says so
          // here, because one attack is news to a player expecting two. Every
          // other character prints nothing new.
          const granted = derive.classBonuses(skillBonusClass(), S.level, rolledAll());
          const combat = derive.combat(S.attrs, {}, granted, S.system);
          return combat.non_combat_actions == null ? ''
            : `<div class="stat-row"><span>Melee (no Hand to Hand)</span><b>${esc(String(combat.attacks))} attack${
              combat.attacks === 1 ? '' : 's'}, ${esc(String(combat.non_combat_actions))} non-combat melee actions</b></div>`;
        })()}
        <p class="muted small" style="margin-top:6px">Rolled from the class formulas${
          S.level > 1 ? ', levels included' : ''}. Reroll if your GM lets you.</p>
      </div>
    </div>

    ${reviewMartialArts()}
    ${buying ? listSection('Bought with P.P.E.', S.ppePurchases.map((x) => esc(ppeLine(psiClass(), x)))) : ''}
    ${buying && S.ppePurchases.length ? '<p class="muted small">What was bought is added to the numbers here when the character is saved.</p>' : ''}
    ${listSection('Skills', skillsPayload().map((s) => esc(s.name)
      + (s.pct ? ` <span class="muted">${s.pct}%</span>` : '')
      + (s.iq_bonus ? ` <span class="muted small">+${s.iq_bonus} I.Q.</span>` : '')))}
    ${listSection('Equipment', equipmentPayload().map((e) => esc(e.name || e.custom_name) + (e.qty > 1 ? ` <span class="muted">×${e.qty}</span>` : '')))}
    ${reviewSpellSections(powersPayload().filter((x) => x.type === 'spell'))}
    ${listSection('Psionic powers', powersPayload().filter((x) => x.type === 'psionic')
      .map((x) => esc(x.name) + ` <span class="muted">${esc(x.category)} · ${x.cost} I.S.P.</span>`))}
    ${listSection('Super abilities', powersPayload().filter((x) => x.type === 'super')
      .map((x) => esc(x.name) + ` <span class="muted">${esc(x.category || '')}</span>`))}
    ${listSection('Talents', powersPayload().filter((x) => x.type === 'talent')
      .map((x) => esc(x.name) + ` <span class="muted">${esc(x.category || '')} \u00b7 `
        + `${x.acquire_cost} to acquire, ${x.cost} to activate</span>`))}
    ${morphusForm() && S.traitTables ? listSection(morphusForm().name || 'Morphus',
      morphusResults(S.traitTables, S.morphus.decisions).map((r) => {
        const row = S.traitTables.byKey.get(r.key);
        return `${esc(row?.name || r.key)} <span class="muted">${esc(row?.table_name || '')}${
          r.sub_choice ? ` · ${esc(r.sub_choice)}` : ''}</span>`;
      })) : ''}
    <p class="warn" id="save-msg" role="alert"></p>
  </div>
  <div class="nav"><button class="btn btn-ghost" onclick="goStep(ST.DETAILS)">&larr; Back</button>
  <button class="btn btn-primary" id="save-btn" ${S.saving ? 'disabled' : ''} onclick="save()">💾 Save character</button></div>`;
}
async function save() {
  // A second press while the first is in flight would create a second
  // character, and a second campaign when a new one is named.
  if (S.saving) return;
  S.charName = $('char-name').value.trim();
  S.newCampaign = $('new-campaign').value.trim();
  const msg = $('save-msg');
  // The message sits under a review that runs past the fold, so it is brought
  // to the reader rather than left where the button is not.
  const say = (html) => {
    msg.innerHTML = html;
    if (typeof msg.scrollIntoView === 'function') msg.scrollIntoView({ block: 'center' });
  };
  // Every problem in one pass, not one per press.
  const problems = [];
  if (!S.charName) problems.push('Give your character a name.');
  if (!S.campaignId && !S.newCampaign) problems.push('Pick a campaign or name a new one.');
  // "ALL players must choose an alignment for their character" (p.23). Caught
  // here rather than server-side so it cannot retroactively lock the editing of
  // characters created before the field existed.
  if (!S.bio.alignment) {
    problems.push('Choose an alignment on the Details step — the book requires one, and there is no neutral.');
  }
  // A Martial Art Power the save would refuse: an evil-only pick on a character
  // whose alignment, chosen after it, is not evil (N&S p116, p120).
  if (classForms(S.cls)) {
    for (const v of martialPowerFindings({ ...martialPowerCtx(), powerCatalog: S.martialPowerCatalog,
      alignment: S.bio?.alignment ?? null, chosen: martialPowersPayload() }).violations) {
      problems.push(`${v.message} Go back to the Martial Arts step.`);
    }
  }
  // A Splicer's constructs, spent from the items held, and what the Bio-E
  // step would refuse to leave: a Host Armor with no metabolism, an item its
  // metabolism no longer allows, Bio-E spent past a lower re-roll.
  if (stepApplies(ST.BIO_E)) {
    settleBioESpending();
    for (const f of bioEFindings(S.bioE || [], S.cls, S.bioECatalog)) problems.push(`${f} Go back to the Bio-E step.`);
  }
  // What the P.P.E. buys: a lower re-roll, or a power or skill changed since,
  // can leave a list the save refuses.
  if (stepApplies(ST.PURCHASES)) {
    for (const f of ppeProblems(ppeCtx())) problems.push(`${f} Go back to the Purchases step.`);
  }
  // The cybernetics account, over-spent only by a draft older than its prices.
  for (const f of cyberAccountFindings(cyberState())) problems.push(`${f.message} Go back to the Equipment step.`);
  if (problems.length) {
    say(problems.length === 1 ? esc(problems[0])
      : `Before this can be saved:<ul class="err-list">${problems.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`);
    return;
  }
  // A Morphus is replayed from its decisions against the tables, so a build
  // resumed straight onto Review needs them fetched before it can be sent.
  if (morphusForm()) {
    try { await loadMorphusTables(); } catch { /* the blocker below says so */ }
    const why = morphusBlocker();
    if (why) { msg.textContent = `${morphusForm().name || 'Morphus'}: ${why} - go back to that step.`; return; }
  }
  S.saving = true; msg.textContent = 'Saving…';
  const saveBtn = document.getElementById('save-btn');
  if (saveBtn) saveBtn.disabled = true;
  try {
    let campaignId = S.campaignId;
    if (!campaignId) {
      const created = await api('campaigns', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: S.newCampaign, system: S.system }) });
      campaignId = created.campaign.id;
    }
    const rolled = rolledAll();
    // A Splicer's constructs brought to the starting level, keeping every row
    // already rolled (js/wizard-rules.js settleBioE).
    settleBioEFor(S, { adjustedAttrs: chiAttrs });
    const body = {
      // The RACE's id, not the composed object's. They agree today — compose
      // spreads the race — but the payload means "the class the player picked"
      // and reading it off the merged object is a coincidence, not a statement.
      campaign_id: campaignId, name: S.charName, class_id: S.rcc.id,
      class_variant: S.variant || undefined,
      occ_class_id: S.occ || undefined,
      occ_class_variant: S.occVariant || undefined,
      mos: S.mos?.length ? S.mos : undefined,
      totem: S.totem || undefined,
      psychic_tier: S.psiRoll?.tier || undefined,
      psychic_shape: S.psiRoll?.tier ? (S.psiShape || undefined) : undefined,
      // Both halves summed. Sending S.attrBonuses alone would drop every dice
      // bonus the occupation granted — the same loss the composition rules
      // already had to be taught once.
      // The level the character STARTS at. XP is not sent: the server sets it
      // to the level's own threshold, so the two cannot disagree.
      level: S.level,
      // How many granted picks were spent. The server recomputes the allowance
      // and banks the remainder, so this cannot over-grant.
      picks_spent: picksSpent(),
      attributes: S.attrs, attribute_bonuses: rolled.attributes,
      rolled_bonuses: rolledBonusesPayload(rolled), abilities: S.abilities,
      skills: skillsPayload(), powers: powersPayload(), pools: poolsPayload(),
      // The generated Morphus (survey D5): the form's rolls and every table
      // result with its dice. Sent, so the create endpoint validates and stores
      // it instead of rolling an empty form of its own.
      second_form: secondFormPayload(),
      // The martial art forms chosen on the Martial Arts step (migration 099),
      // and the age with their years of study added (N&S p10).
      martial_arts: martialArtsPayload(),
      // A Splicer's constructs and the Bio-E each rolled (migration 102), the
      // wizard's roll as it stands: the server stores it and rolls none.
      bio_e: bioEPayload(),
      // The named skill programs picked by kind and the choices inside them
      // (js/named-programs.js): not stored, judged by the create endpoint
      // against the class's slots. The skills they grant are in `skills`.
      ...(programPickSlots(psiClass()).length
        ? { program_picks: S.programPicks || [], program_parts: S.programParts || {} } : {}),
      // What the P.P.E. buys: names and counts, no prices. Every number above is as
      // it stood before them; the server adds what they give.
      ...(stepApplies(ST.PURCHASES) && S.ppePurchases.length ? { ppe_purchases: S.ppePurchases } : {}),
      // What the starting-invocation dice came up, which the server counts the
      // spells against (js/starting-invocations.js).
      ...(S.spellRolls ? { spell_rolls: S.spellRolls } : {}),
      bio: bioPayload(),
      items: equipmentPayload().map((e) => ({ item_id: e.item_id, custom_name: e.custom_name, qty: e.qty, notes: e.notes })),
    };
    const res = await api('characters', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    S.savedId = res.id;
    await recordMinRerolls(res.id);
    // The build is a real character now; the draft has nothing left to protect.
    await discardDraft();
    render();
  } catch (err) {
    // Say WHICH rule broke. The class rules are enforced server-side, so this
    // is the only place a player finds out what to change.
    const details = errorDetails(err);
    say(details.length
      ? `Save failed: ${esc(err.message)}<ul class="err-list">`
        + details.map((d) => `<li>${esc(d)}</li>`).join('') + '</ul>'
      : `Save failed: ${esc(err.message)}`);
  } finally {
    S.saving = false;
    const btn = document.getElementById('save-btn');
    if (btn) btn.disabled = false;
  }
}

// Saved confirmation view — the full editable sheet lives in sheet.html
async function renderSaved() {
  $('app').innerHTML = '<p class="muted">Loading saved character…</p>';
  try {
    const { character: c, items } = await api('characters/' + S.savedId);
    const attrs = c.attributes || {};
    const stat = (label, v) => v != null ? `<span class="statline">${label}: <b>${v}</b></span>` : '';
    const byType = (t) => (c.skills || []).filter((s) => s.type === t);
    const skillLine = (list) => list.map((s) => esc(s.name) + (s.pct ? ` ${s.pct}%` : '')).join(' · ') || '—';
    $('app').innerHTML = `
    <div class="panel">
      <h2>✅ ${esc(c.name)} <span class="muted small">saved — #${c.id}</span></h2>
      <p class="muted">${esc(c.class_id)} · Level ${c.level} · ${c.xp} XP · Campaign: ${esc(c.campaign_name)} (${esc(c.campaign_system)}) · Player: ${esc(c.player_email)}</p>
      <h3>Attributes</h3>
      <div>${ATTRS.map((a) => stat(a, attrs[a])).join('')}</div>
      <h3>Pools</h3>
      <div>${stat('H.P.', c.hp_current)}${stat('S.D.C.', c.sdc_current)}${stat('M.D.C.', c.mdc_current)}${stat('P.P.E.', c.ppe_current)}${stat('I.S.P.', c.isp_current)}</div>
      <h3>Skills</h3>
      <p class="small"><b>Class:</b> ${skillLine(byType('occ'))}</p>
      ${byType('program').length ? `<p class="small"><b>Programs:</b> ${skillLine(byType('program'))}</p>` : ''}
      <p class="small"><b>Related:</b> ${skillLine(byType('related'))}</p>
      <p class="small"><b>Secondary:</b> ${skillLine(byType('secondary'))}</p>
      ${(c.powers || []).length ? `<h3>Powers</h3><p class="small">${c.powers.map((p) => esc(p.name) + ' <span class="muted">(' + esc(p.type) + ')</span>').join(' · ')}</p>` : ''}
      <h3>Inventory</h3>
      <p class="small">${items.map((it) => esc(it.item_name || it.custom_name) + (it.qty > 1 ? ` ×${it.qty}` : '')).join(' · ') || '—'}</p>
    </div>
    <div class="nav">
      <a class="btn btn-primary" href="/apps/character-sheet/?id=${c.id}">📜 Open full sheet</a>
      <button class="btn" onclick="startOver()">+ Create another character</button>
      <button class="btn btn-ghost" onclick="goHome()">Your characters</button>
    </div>`;
  } catch (err) {
    $('app').innerHTML = `<div class="panel"><p class="err">Failed to load: ${esc(err.message)}</p></div>`;
  }
}
// A minimum re-roll happens before the character exists, so it cannot be an
// event at the time it is made. It becomes one here, as a `roll` — the kind the
// events API already defines as a pure record with no state change.
//
// Best-effort, deliberately: a character that saved correctly must not report
// failure because its history note did not land.
async function recordMinRerolls(id) {
  for (const r of S.minRerolls || []) {
    try {
      await api(`characters/${id}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'roll',
          note: `${r.attr} re-rolled ${r.from} → ${r.to}${
            r.need != null ? ` to meet the ${r.need} minimum` : ''}${r.occ ? ` for ${r.occ}` : ''}`,
        }),
      });
    } catch { /* see above */ }
  }
  S.minRerolls = [];
}

function startOver() {
  S.savedId = null; S.step = ST.SYSTEM; S.rcc = null; S.charName = ''; S.campaignId = null; S.newCampaign = '';
  S.draftOffer = null;
  resetBuild(); freshHistory(); boot(false); render();
}

// ---------- boot ----------
async function boot(first = true) {
  try {
    // Everything comes from the database now — classes, catalogs, and items —
    // so content changes take effect without a redeploy.
    const [classesRes, catalogsRes, itemsRes, campaignsRes, charsRes, meRes] = await Promise.all([
      api('classes'),
      api('catalogs'),
      api('items'),
      api('campaigns'),
      // The caller's own - see characters.js for why the server filters it.
      api('characters?mine=1'),
      api('me').catch(() => ({})),
    ]);
    S.classes = classesRes.classes;
    // What the class filter box matches a class's tags on: the labels its card
    // shows, derived ones included (js/picker.js, FIELDS).
    for (const c of S.classes) c._tag_text = classTags(c).map((id) => classTagInfo(id).label).join(' ');
    // THE RAW CATALOG IS KEPT SEPARATELY. One game may print a different
    // percentage for a skill than another (BOOK-INGEST-AUDIT.md F83), and this
    // endpoint is called ONCE at boot - before the player has picked a system -
    // so the substitution cannot happen in the query. `applySkillSystem()`
    // derives the working catalog whenever the system becomes known or changes.
    S.skillCatalogRaw = catalogsRes.skills;
    S.skillSystemBases = catalogsRes.skillSystemBases || [];
    // Psionic prices the same way (F102), so it is set before the derivation.
    // `|| []` for a browser holding a warm 304 from before the key existed.
    S.psiCatalogRaw = catalogsRes.psionics;
    S.psionicSystemCosts = catalogsRes.psionicSystemCosts || [];
    applySkillSystem();
    S.spellCatalog = catalogsRes.spells;
    // `|| []` because a browser holding a warm 304 from before super abilities
    // joined this payload would otherwise set the catalog to undefined and every
    // `.filter` below it would throw. The ETag is a hash of the body, so the
    // first boot after this deploys revalidates and refills it.
    S.superCatalog = catalogsRes.superAbilities || [];
    // `|| []` for the reason the line above carries one: a browser holding a
    // warm 304 from before Talents existed gets a payload without the key.
    S.talentCatalog = catalogsRes.talents || [];
    S.totemCatalog = catalogsRes.totems || [];
    // The Martial Arts step's forms (migration 098), `|| []` for the same reason.
    S.martialFormCatalog = catalogsRes.martialArtForms || [];
    // The Martial Arts step's power cards (migration 097), `|| []` for the same reason.
    S.martialPowerCatalog = catalogsRes.martialArtPowers || [];
    // The Bio-E step's enhancements (migration 101), `|| []` for the same reason.
    S.bioECatalog = catalogsRes.bioEItems || [];
    // The named skill programs the Skills step offers by kind (migration 103),
    // `|| []` for the same reason.
    S.programCatalog = catalogsRes.namedSkillPrograms || [];
    S.items = itemsRes.items;
    S.itemRedirects = itemsRes.redirects || {};
    S.campaigns = campaignsRes.campaigns;
    S.existing = charsRes.characters;
    S.me = meRes.email ?? null;
    S.isAdmin = !!meRes.is_admin;
    if (classesRes.failures?.length) console.error('Class parse failures:', classesRes.failures);

    // Only offered on a genuine first load. startOver() calls boot(false) after
    // deliberately clearing the build, and re-offering the draft it just
    // finished would be the opposite of helpful.
    if (first) {
      S.home = true;
      const { draft } = await api('draft').catch(() => ({ draft: null }));
      // A draft naming a class that no longer resolves — retired, renamed,
      // re-imported under a different id — cannot be restored into anything
      // coherent, so it is dropped rather than half-applied.
      if (draft && S.classes.some((c) => c.id === draft.class_id)) S.draftOffer = migrateDraft(draft);
      else if (draft) await discardDraft();

      // The codex's "Start a character with this class" arrives as
      // ?class=<slug>. Taken off the address at once, so a reload or a
      // bookmark of this page does not start a second build. With no draft
      // there is nothing to lose and the build starts on the class; with one,
      // the home view asks first - there is one draft per person, and a link
      // followed from a reference page must not be what throws a half-rolled
      // character away.
      const want = new URLSearchParams(location.search).get('class');
      if (want) {
        history.replaceState(null, '', location.pathname + location.hash);
        const c = S.classes.find((x) => x.id === want);
        if (!c) S.classMissing = want;
        else if (S.draftOffer) S.classOffer = c;
        else { await startWithClass(c); return; }
      }
    }
    // goHome() after a save refreshes the lists through here, and the home view
    // it is showing has to catch up when they land.
    if (first || S.home) render();
  } catch (err) {
    $('app').innerHTML = `<div class="panel"><p class="err" role="alert">Failed to load app data: ${esc(err.message)}</p>
      <button type="button" class="btn" onclick="location.reload()">Try again</button></div>`;
  }
}

// Checkbox toggles carry their value in data- attributes and are dispatched
// here rather than interpolated into an inline handler. Catalog names come from
// sourcebook PDFs and routinely contain apostrophes and quotes, which would
// terminate a JS string literal inside an HTML attribute.
$('app').addEventListener('change', (ev) => {
  const el = ev.target;
  switch (el.dataset?.act) {
    case 'skill': return toggleSkill(el.dataset.kind, el.dataset.name);
    case 'group': return toggleGroupPick(+el.dataset.group, el.dataset.name, +el.dataset.limit);
    case 'gear': return toggleGearPick(+el.dataset.group, el.dataset.slug, +el.dataset.limit);
    // No render: nothing else on the step reads it, and the select keeps focus.
    case 'spell-form': S.spellForms = { ...S.spellForms, [el.dataset.name]: el.value };
      return queueDraftSave();
    // A -start group is still an INDEX into startingGroups; a -adv pick is a
    // grant key (F72). Coerce only what is actually a number.
    case 'power': return togglePower(el.dataset.kind, el.dataset.name,
      el.dataset.gi == null ? null
        : (/^\d+$/.test(el.dataset.gi) ? +el.dataset.gi : el.dataset.gi));
  }
});

// The draft save is debounced, so the last second or two of work may not have
// reached the server yet. Warn only once attributes are rolled: a roll is the
// first thing that cannot be reproduced, and before that the "loss" is picking
// a system and a class again.
// A phone rarely fires beforeunload: the tab is hidden and later discarded.
// A save still waiting on its debounce is sent the moment the page goes away.
const flushDraft = () => { if (draftTimer) saveDraft(); };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushDraft(); });
window.addEventListener('pagehide', flushDraft);

window.addEventListener('beforeunload', (ev) => {
  if (S.savedId || !S.rcc || S.draftOffer) return;
  if (!Object.keys(S.attrs || {}).length) return;
  ev.preventDefault();
  ev.returnValue = '';
});

// Inline onclick handlers live in the global scope; this module does not, so
// every entry point the generated markup references is exposed explicitly.
//
// Anything reached through the delegated `change` listener above does NOT belong
// here — it is called from inside this module and needs no global. The four
// toggles used to be inline and three of them kept their entry after the move;
// `toggleGearPick`, written after it, never had one, which is the shape to copy.
Object.assign(window, {
  // ST as well as the functions: the nav buttons are inline onclick handlers,
  // so `goStep(ST.SKILLS)` is evaluated in the global scope and a module-scoped
  // ST would be a ReferenceError on every Back button.
  S, ST, render, computePools, goStep, nextStep, prevStep, pickSystem, classMode, quizPick, pickClass,
  toggleClassTag,
  confirmRace, rerollForMinimum, setMethod, setAllMethod, doRoll, rollAll, manualSet, pbAdj, undoRmEquip,
  setStartingLevel, rerollAdvancement, setLevelPick, pickMos, pickTotem,
  // The Martial Arts step's form cards, and its power cards (row 11).
  pickForm, pickMartialPower,
  // The Bio-E step's metabolism select and its Buy / Give back buttons (row 13).
  setBioEMetabolism, buyBioEItem, dropBioEItem,
  // The Purchases step's skill select and its Buy / Give back buttons.
  setPpeSkill, buyPurchase, dropPurchase,
  doPsiRoll, skipPsiRoll, setPsiShape, setPsiCategory,
  rollBio, rollBioAll, setLongLived, rerollMoneyTable,
  rmEquip, addCatalog, addCustom, setBio, setDetail, save, startOver,
  resumeDraft, dismissDraft, pickVariant, pickOccVariant, pickOcc, rollOcc, pickSdcBackground, takeAbility, dropAbility, rollAbilityGroup,
  // The codex's ?class= link, when a draft was waiting.
  startOfferedClass, keepDraftOverClass,
  // The skill-program checkboxes are inline onchange handlers, so this is what
  // makes them callable at all. Without it the picker RENDERS correctly and
  // every checkbox throws ReferenceError on click - which no test caught,
  // because nothing tests a click.
  toggleProgram, toggleNamedProgram, toggleProgramPart,
  // The same for the O.C.C. skills a stage's penalty lets the player keep.
  togglePenaltyExempt,
  goHome, newCharacter, continueBuild,
  groupUi,
  // The Morphus step's buttons (survey D5).
  morphusRoll, morphusRollAll, morphusPick, morphusSkip, morphusUndo, morphusRestart, morphusSub,
});

boot();
