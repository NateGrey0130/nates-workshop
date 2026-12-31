// XP curve + level-up diff calculation.
//
// Lives in the app rather than under functions/ because BOTH sides need it:
// the API levels a character up, and the wizard now builds one that starts
// above level 1 and has to compute the same diff before the character exists.
// `functions/api/character-creator/_lib/leveling.js` re-exports this file, so
// every server import is unchanged and there is one engine, not two.
//
// Same arrangement as js/dice.js and js/parser.js, and for the same reason.
//
// Default XP table is a house rule, used only by a class that stores no
// printed chart of its own. Most classes now do: a class file overrides it
// without any schema change by adding frontmatter `xp_table: [0, 2100, ...]`
// (cumulative XP required for level index+1) - measured 2026-09-27, 399 of
// 513 live classes on production carry one. The default: Doubling to level 5, then flattening,
// roughly tracking the shape of the official charts. Max level 15.

import { evalDice, rollPoolFormula, poolFormulaBounds, diceBounds, rollSumFormula } from './dice.js';
import { skillBase } from './skill-base.js';
import { categoryBonus, secondaryCategoriesFor } from './parser.js';
import { systemAllows, metabolismBioE } from './class-keys.js';
import { bank as bankLedger } from './bio-e.js';
import { startingDice, startingDiceGroups } from './starting-invocations.js';

const DEFAULT_XP_TABLE = [
  0, 2000, 4000, 8000, 16000, 25000, 35000, 50000,
  70000, 95000, 125000, 160000, 200000, 250000, 300000,
];

// Related-skill allowance grows with level: the class's starting count plus
// every scheduled grant the character has reached. Without this, any character
// who levelled up and spent a pick would read as over their limit.
//
// LIVES HERE, NOT IN THE SERVER VALIDATOR, since RETRO-AUDIT R18. The wizard
// and the validator have to agree about whether a character is legal, and the
// wizard cannot import from `functions/` - there is no build step. Keeping it
// beside `skillGrantsFor`, which is the only thing it needs, is what makes one
// implementation reachable from both sides; `validate-character.js` re-exports
// it so every existing server import is unchanged.
export function relatedAllowance(cls, level) {
  const base = cls?.skills?.occ_related_skills?.count ?? 0;
  // Only related-kind grants. A class can schedule secondary picks too, and
  // counting those here would let a character hold more related skills than the
  // class ever allowed.
  const granted = skillGrantsFor(cls, 1, level)
    .filter((g) => g.kind !== 'secondary')
    .reduce((n, g) => n + g.count, 0);
  return base + granted;
}

// The same for secondary skills, which can also arrive on a schedule - the Long
// Bowman gets one more at levels 4, 7, 10 and 13. Without this the class's
// starting count was the permanent ceiling, so spending a pick the class had
// just granted failed validation.
export function secondaryAllowance(cls, level) {
  const base = cls?.skills?.secondary_skills?.count ?? 0;
  const granted = skillGrantsFor(cls, 1, level)
    .filter((g) => g.kind === 'secondary')
    .reduce((n, g) => n + g.count, 0);
  return base + granted;
}

export function xpTableFor(cls) {
  const t = cls?.xp_table;
  const valid = Array.isArray(t) && t.length >= 2 && t.every((x) => typeof x === 'number') &&
    t.every((x, i) => i === 0 || x > t[i - 1]);
  return valid ? t : DEFAULT_XP_TABLE;
}

export function levelForXp(table, xp) {
  let level = 1;
  for (let i = 0; i < table.length; i++) if (xp >= table[i]) level = i + 1;
  return level;
}

// Cumulative XP required to be `level`, or null past the cap.
export function thresholdFor(table, level) {
  return level >= 1 && level <= table.length ? table[level - 1] : null;
}

// What a pool gains at each level, as something evalDice can roll:
// "P.E. + 1d6 per level" / "1d6/level" → "1d6", and "5d6+82, +10 per level"
// → "10". null when a formula has no per-level component this reads (those
// pools don't grow automatically on level-up).
//
// The amount sits IMMEDIATELY before "per level", "per lvl" or "/level", or
// with one or two words from the closed list below in between.
//
// The trailing modifier is part of the capture, because a major psionic gains
// "1d6+1 per level" — matching only the dice silently dropped the +1 and cost
// the character a point of I.S.P. at every level for the life of the character.
//
// A BARE NUMBER is read too (BOOK-INGEST-AUDIT F133). It used to need dice, so
// a Tattooed Man's "+10 per level" added nothing at any level. evalDice already
// returns a plain number unchanged, so the dice grammar did not move.
//
// The dice are tried first, so a formula that was read before this is read to
// the same answer. A bare number is refused when it is the tail of something
// else: a decimal, a negative, or a multiplier ("P.E. x 10 per level" gains ten
// times an attribute, which is not 10).
//
// "PER ADDITIONAL LEVEL", "FOR EACH ADDITIONAL LEVEL" and "per each additional
// level" are read too, dice or a bare number (F133's second phrasing): "+3d6
// per additional level starting at level two" gains 3d6. It is how the core
// Rifts casters and psychics are written, and a Ley Line Walker, a Mystic and
// a Mind Melter gained nothing at any level until it was. Before these two
// phrasings the pool's OWN abbreviation may follow the amount ("+10 I.S.P. for
// each additional level"), because that is the only way any live class writes
// the second one. An attribute's abbreviation may not: "plus
// P.E. attribute number per additional level" is an attribute, not an amount,
// and stays unread.
//
// A WORD OR TWO BETWEEN THE AMOUNT AND THE PHRASE is read as well (F133's third
// phrasing): "2d6 more per level", "+10 M.D.C. per level", "+10 points per
// level", "+1d6 I.S.P. per level", and "2d6 more per additional level". The
// words are a CLOSED LIST, GAP_WORD below, taken from what the live classes
// write: "more", "points", "hit points", and a pool's own abbreviation, with
// "M.D." standing for M.D.C. It is not "any words", because the amount has to
// be the gain and nothing else. An open gap would read "no gain per level" as
// whatever number sat before it, an attribute as an amount ("10 P.E. per
// level"), and a level-one figure as the per-level one. The amount still
// touches the first word, so where two amounts come before the phrase the one
// NEAREST it is the gain: "3D4x10 + 1D6+1 I.S.P. per level" gains 1D6+1. Adding
// a word here is a decision about every class that writes it, so run the
// census in the finding first.
//
// This reading takes a modifier into the dice only when it is written as one:
// "1D6+4 M.D.C. per level" and "1d6 + 4 more per level" gain 1d6+4. A sign with
// a space before it and none after starts a NEW term, which is how five dragons
// write theirs: "2D4x10 +10 points per level" rolls 2D4x10 once and gains 10.
// GAP_DICE is DICE with that one difference.
//
// The readings are tried oldest first, so a formula that was read before a
// later one was added is read to the same answer.
const DICE = '(\\d+\\s*d\\s*\\d+(?:\\s*x\\s*\\d+)?(?:\\s*[+-]\\s*\\d+)?)';
const NUMBER = '(^|[^\\d.])(\\d+)';
const PER_LEVEL = '\\s*(?:per level|per lvl|\\/\\s*(?:level|lvl))';
const POOL_UNIT = '(?:I\\.?S\\.?P\\.?|P\\.?P\\.?E\\.?|M\\.?D\\.?C\\.?|S\\.?D\\.?C\\.?)';
const PER_ADDITIONAL = `(?:\\s*${POOL_UNIT})?\\s*(?:per(?:\\s+each)?|for\\s+each)\\s+additional\\s+(?:level|lvl)`;
const GAP_WORD = `(?:more|hit\\s+points|points|${POOL_UNIT}|M\\.?D\\.?)`;
const GAP = `(?:\\s+${GAP_WORD}){1,2}`;
const GAP_DICE = '(\\d+\\s*d\\s*\\d+(?:\\s*x\\s*\\d+)?(?:[+-]\\s*\\d+|\\s+[+-]\\s+\\d+)?)';
const PER_LEVEL_DICE = new RegExp(`${DICE}${PER_LEVEL}`, 'i');
const PER_LEVEL_NUMBER = new RegExp(`${NUMBER}${PER_LEVEL}`, 'i');
const PER_ADDITIONAL_DICE = new RegExp(`${DICE}${PER_ADDITIONAL}`, 'i');
const PER_ADDITIONAL_NUMBER = new RegExp(`${NUMBER}${PER_ADDITIONAL}`, 'i');
const GAP_READINGS = [PER_LEVEL, PER_ADDITIONAL].map((phrase) => ({
  dice: new RegExp(`${GAP_DICE}${GAP}${phrase}`, 'i'),
  number: new RegExp(`${NUMBER}${GAP}${phrase}`, 'i'),
}));

function bareNumberBefore(s, re) {
  const m = s.match(re);
  if (!m) return null;
  const before = s.slice(0, m.index + m[1].length);
  // The letters count only where they are an operator: "add 10 per level" ends
  // in a d and is a plain ten, while "D6 per level" is a die and not a six.
  return /(?:d|\d\s*d\s+|(?:^|[\s\d.)])[x×*]\s*|[−-]\s*)$/i.test(before) ? null : m[2];
}

export function perLevelDiceOf(formula) {
  const s = String(formula ?? '');
  const dice = perLevelRolledDiceOf(s);
  if (dice) return dice;
  const flat = bareNumberBefore(s, PER_LEVEL_NUMBER);
  if (flat) return flat;
  const m = s.match(PER_ADDITIONAL_DICE);
  const additional = m ? m[1] : bareNumberBefore(s, PER_ADDITIONAL_NUMBER);
  if (additional) return additional;
  for (const { dice: withDice, number } of GAP_READINGS) {
    const g = s.match(withDice);
    const read = g ? g[1] : bareNumberBefore(s, number);
    if (read) return read;
  }
  return null;
}

// The per-level gain as it was read BEFORE F133: dice only, straight before
// "per level", so null for a bare number and null for "per additional level"
// whether dice or not. NOT TO BE WIDENED: two callers need the old reading on
// purpose. A second form's hit
// points (F74) keep it so that this finding changes nothing about them, and
// perLevelBounds below takes a pool's MINIMUM from it.
export function perLevelRolledDiceOf(formula) {
  const m = String(formula ?? '').match(PER_LEVEL_DICE);
  return m ? m[1] : null;
}

// The least and most ONE level's gain can add to a pool's maximum, or null
// when the formula has no per-level gain that is read.
//
// THE TWO ENDS ARE READ DIFFERENTLY, and every bound on a stored pool goes
// through here so they stay that way. The maximum comes from perLevelDiceOf,
// so a pool may hold everything a level-up can now give it. The minimum comes
// from the reading as it stood before F133, so a shape that only started being
// read later raises NO floor: a character levelled while the app added nothing
// is still inside its range, and gains from its next level only (Nate's ruling,
// 2026-10-12: no back-fill, and only the maximum widens). A later shape that
// perLevelDiceOf learns to read follows without a change here.
export function perLevelBounds(formula) {
  const per = perLevelDiceOf(formula);
  const max = per ? diceBounds(per) : null;
  if (!max) return null;
  const old = perLevelRolledDiceOf(formula);
  const min = old ? diceBounds(old) : null;
  return { min: min ? min.min : 0, max: max.max };
}

// I.S.P. DERIVED FROM THE P.P.E. TOTAL (plan sys-17 row 11; BTS pp.53, 66-72).
// A Beyond the Supernatural psychic's I.S.P. is no roll of its own: it is the
// P.P.E. total times a number, plus so much a level. A psionics block says so
// INSTEAD of `isp_base`, which has no way to name another pool:
//
//   isp_from_ppe: { multiplier: 2, per_level: 10 }        # or per_level: "2d6"
//
// Ruling of 2026-12-20, taken on the recommendation: from the TOTAL rolled,
// before any purchase. Not taken: from the permanent base kept.

// What is wrong with the block; [] when it is sound. The parser's.
export function ispFromPpeErrors(spec) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) {
    return ['isp_from_ppe must be a block: { multiplier: 2, per_level: 10 }'];
  }
  const errors = Object.keys(spec).filter((k) => !['multiplier', 'per_level'].includes(k))
    .map((k) => `isp_from_ppe.${k} is not a key anything reads (multiplier, per_level)`);
  if (!Number.isInteger(spec.multiplier) || spec.multiplier < 1) {
    errors.push(`isp_from_ppe.multiplier must be a whole number above zero; got ${JSON.stringify(spec.multiplier)}`);
  }
  if (spec.per_level != null && !(diceBounds(spec.per_level)?.min >= 1)) {
    errors.push(`isp_from_ppe.per_level must be a whole number above zero or dice, e.g. 10 or "2d6"; got ${JSON.stringify(spec.per_level)}`);
  }
  return errors;
}

// The I.S.P. a psionics block states, as a card prints it; undefined for none.
export function ispFormulaText(psionics) {
  const spec = psionics?.isp_from_ppe;
  if (!spec) return psionics?.isp_base;
  return `${spec.multiplier === 1 ? '' : `${spec.multiplier} x `}total P.P.E.`
    + (spec.per_level == null ? '' : `, +${spec.per_level} per level`);
}

// The range a stored I.S.P. maximum can hold at `level`, beside the stored
// `ppeMax` it was made from; null when the class derives none or the P.P.E.
// cannot be read. `ppeMax` carries its own per-level growth, which came after
// the multiplying, so that is taken off first. No maximum stored falls back to
// what `ppe_base` can roll.
export function ispFromPpeBounds(cls, attrs = {}, level = 1, ppeMax = null) {
  const spec = cls?.psionics?.isp_from_ppe;
  if (!spec) return null;
  let ppe = null;
  if (ppeMax != null && Number.isFinite(Number(ppeMax))) {
    const grown = perLevelBounds(cls.ppe_base) || { min: 0, max: 0 };
    ppe = { min: Number(ppeMax) - grown.max * (level - 1), max: Number(ppeMax) - grown.min * (level - 1) };
  } else {
    ppe = poolFormulaBounds(cls.ppe_base, attrs, cls.bonuses?.pools?.ppe ?? null);
  }
  if (!ppe) return null;
  const bonus = poolFormulaBounds(0, attrs, cls.bonuses?.pools?.isp ?? null);
  const per = (spec.per_level == null ? null : diceBounds(spec.per_level)) || { min: 0, max: 0 };
  return { min: ppe.min * spec.multiplier + bonus.min + per.min * (level - 1),
    max: ppe.max * spec.multiplier + bonus.max + per.max * (level - 1) };
}

// THE DICE A SECOND FORM'S HIT POINTS ARE ROLLED ON, level by level
// (BOOK-INGEST-AUDIT F74, survey D5). `characters.second_form.hp_rolls` holds
// one number per roll: index 0 is the formula's first dice expression, rolled
// when the form is made, and every later index is one level's `per`. So a
// Nightbane's "P.E. x2 + 2D6 per level" at level 3 stores three 2D6 rolls, and
// its maximum is the P.E. term plus their sum - the same arithmetic the first
// form's `hp_max` column holds, kept as its parts because the P.E. it is read
// against is the SECOND form's, which moves when a result is added.
//
// Here rather than in js/second-form.js because buildProposal below rolls
// them, and second-form.js imports this file.
//
// `count(level)` is how many rolls a character at that level holds: none for a
// formula with no dice, one for dice with no per-level part, `level` otherwise.
export function secondFormHitPointDice(formula) {
  if (formula == null) return { first: null, per: null, count: () => 0 };
  const m = String(formula).match(/\d+\s*d\s*\d+(?:\s*x\s*\d+)?(?:\s*[+-]\s*\d+)?/i);
  const first = m ? m[0] : null;
  const per = first ? perLevelRolledDiceOf(formula) : null;
  return { first, per, count: (level) => (!first ? 0 : per ? Math.max(1, level) : 1) };
}

// Rolls for levels `fromLevel + 1` through `toLevel` - what a level-up appends.
// Empty when the formula does not grow.
export function rollSecondFormHitPoints(formula, fromLevel, toLevel) {
  const { per } = secondFormHitPointDice(formula);
  const out = [];
  if (!per) return out;
  for (let lvl = fromLevel + 1; lvl <= toLevel; lvl++) out.push(evalDice(per));
  return out;
}

// The ceiling on a skill percentage. p.22: "there is always a margin for
// error". Stated here once: the wizard and the NPC generator each carried
// their own `const SKILL_PCT_CAP = 98` until 2026-10-10.
export const SKILL_PCT_CAP = 98;

// The three pieces of skill arithmetic every builder of a character needs, and
// that the wizard (app.js), the NPC generator (js/npc-generate.js) and the
// level-up proposal below each wrote out for themselves. Three copies of one
// rule is the shape that drifts, and one pair already had: see newPickPercent.

// A skill the CLASS states: the catalog row's numbers, unless the class's own
// entry overrides them. `explicit` is that entry - `{ base }` replaces the
// catalog base outright, `{ bonus }` adds to it (and only to a real
// percentage: a W.P. has none for a bonus to modify), `{ per_level }` replaces
// the step. `row` is the catalog row, or {} when the catalog has none.
export function classSkillNumbers(row, explicit = {}, attributes = {}) {
  const cat = row || {};
  const catBase = skillBase(cat, attributes);
  return {
    base: explicit.base ?? (explicit.bonus && catBase ? catBase + explicit.bonus : catBase),
    per_level: explicit.per_level ?? cat.per_level ?? 0,
  };
}

// The one-time I.Q. bonus, on a skill that has a percentage. `pct` stays the
// true current percentage, because level-up increments it and the sheet prints
// it; `iq_bonus` records how much of it came from I.Q. so the number can
// explain itself.
export function withIqBonus(row, iq) {
  if (!row.pct) return { ...row, iq_bonus: 0 };
  return { ...row, pct: Math.min(SKILL_PCT_CAP, row.pct + iq), iq_bonus: iq };
}

// A percentage after `gained` levels of its per-level step, held at the cap.
export function advancedPercent(pct, perLevel, gained) {
  return Math.min(SKILL_PCT_CAP, pct + perLevel * gained);
}

// Extra skill picks the class grants for crossing levels, from
// skills.occ_related_skills.schedule — a different thing from
// level_progression[].grants, which is free text for display.
//
// Every threshold strictly above fromLevel and up to toLevel counts, so a jump
// from 2 to 7 collects both the level-3 and the level-6 grants, itemised by the
// level that earned them rather than merged into one pool.
// The percentage a skill starts at when a level-up pick buys it.
//
// Its base as the catalog states it - a formula resolved against the
// character's attributes - plus the class's bonus for its category on a
// RELATED pick. A secondary pick takes no class bonus, and a skill with no
// percentage (a W.P., a Hand to Hand) has none for a bonus to modify, which is
// why the guard is on the resolved base and not on the stored one
// (BOOK-INGEST-AUDIT F18). No level advance and no I.Q. bonus: a skill learned
// at level 6 is new.
//
// One function because there were two rules. The sheet's picker went through
// the server, which did this; the wizard's Advancement step wrote the stored
// `base` alone, so the same pick made before the character existed saved a
// formula skill at 0% and a related one without its class bonus.
export function newPickPercent(row, attributes, categories, { secondary = false } = {}) {
  const base = skillBase(row, attributes);
  if (!base) return 0;
  const related = !secondary && Array.isArray(categories) && categories.length;
  return base + (related ? categoryBonus(categories, { name: row?.name, category: row?.category }) : 0);
}

export function skillGrantsFor(cls, fromLevel, toLevel) {
  const related = cls?.skills?.occ_related_skills;
  const secondary = cls?.skills?.secondary_skills;

  // Related picks are bounded by the class's categories; secondary picks are
  // not by the class — the books draw them "from the previous list" — but a
  // game may bound them for every class it has (Splicers printed 186,
  // js/categories.js). So a secondary grant carries its GAME's list, or null.
  const relatedCats = Array.isArray(related?.categories) && related.categories.length
    ? related.categories
    : null;
  const secondaryCats = secondaryCategoriesFor(cls?.system);

  const from = (schedule, categories, kind) =>
    (Array.isArray(schedule) ? schedule : [])
      .filter((e) => Number.isFinite(e?.level) && e.level > fromLevel && e.level <= toLevel)
      .map((e) => ({
        level: e.level,
        count: Number.isFinite(e.count) && e.count > 0 ? e.count : 1,
        // Copied, not referenced: the class can be re-imported with different
        // categories later, and what this level-up granted should not change.
        categories,
        kind,
      }));

  // Slots are assigned AFTER the sort, so a grant's identity is stable: two
  // grants can share a level - a related and a secondary pick both land at 3 on
  // some classes - and `slot` is what tells them apart. Same counter
  // perLevelGrants uses for spells and psionics, so all three families key the
  // same way. BOOK-INGEST-AUDIT.md F72.
  const sorted = [...from(related?.schedule, relatedCats, 'related'),
                  ...from(secondary?.schedule, secondaryCats, 'secondary')]
    .sort((a, b) => a.level - b.level);
  const slots = new Map();
  for (const g of sorted) {
    const slot = slots.get(g.level) ?? 0;
    slots.set(g.level, slot + 1);
    g.slot = slot;
  }
  return sorted;
}

// A grant's IDENTITY, and the thing every level-up pick is stored under.
//
// It is deliberately the same string the live level-up path already puts on the
// wire - sheet.js builds it and functions/api/character-creator/characters/
// [id]/level-confirm.js reads it - so the wizard and the sheet name a grant the
// same way instead of the wizard using its position in a list.
//
// Position was the bug: the list is derived from the composed class, so
// changing an occupation or an ability re-derives it and index 0 can come to
// mean a different grant. BOOK-INGEST-AUDIT.md F72.
export function grantKey(kind, g) {
  return `${kind}:${g?.level ?? 0}:${g?.slot ?? 0}`;
}

// New spells and psionic powers a class learns for crossing levels.
//
// THE DATA FOR THIS MOSTLY DOES NOT EXIST YET. `magic.spells_starting` and
// `psionics.powers_starting` are level-1 counts, and until these keys were
// added nothing in a class definition said what is learned per level. The books
// do state it — a Ley Line Walker learns new spells at every level — so the
// honest answer for a class that has not been re-imported is "not recorded",
// which is why `unknown` is a distinct result from an empty list.
//
// Inventing a number here instead would be the exact failure the import rules
// exist to prevent: see "A field the prompt does not mention is a field that
// never arrives" in the README.
//
//   applicable: false  the class has no magic / no psionics at all
//   unknown:    true   it has them, and states no per-level rule
//   grants:     [{ level, count }] itemised by the level that earned each
//
// AN EXPLICIT ZERO IS A RULE, NOT A GAP. `talents_per_level: 0` with no
// schedule says "none after the first", and it reads as known and empty rather
// than `unknown`. The Nightbane Sorcerer (Nightbane RPG printed 118) gets one
// free Talent and never another; before this, its block looked exactly like a
// class nobody had re-imported and the sheet said so. Only an explicit 0 counts
// - a missing key is still `unknown`.
//
// A `*_schedule` is the COMPLETE statement when present and a flat
// `*_per_level` is ignored alongside it — two keys that combine is a rule
// nobody remembers correctly six months later.
function perLevelGrants(block, flatKey, scheduleKey, fromLevel, toLevel) {
  if (!block) return { applicable: false, unknown: false, grants: [], total: 0 };

  const schedule = block[scheduleKey];
  const flat = block[flatKey];
  const hasSchedule = Array.isArray(schedule) && schedule.length > 0;
  const hasFlat = Number.isFinite(flat) && flat > 0;
  if (!hasSchedule && !hasFlat) {
    return { applicable: true, unknown: flat !== 0, grants: [], total: 0 };
  }

  const grants = [];
  if (hasSchedule) {
    // Every threshold strictly above fromLevel and up to toLevel, the same rule
    // skillGrantsFor applies — a jump from 2 to 7 collects both a level-3 and a
    // level-6 grant rather than only the highest.
    //
    // SEVERAL ENTRIES MAY SHARE A LEVEL. The Shifter gains three spells at each
    // level and each comes from a different place: one from its named list, one
    // Protection or Summoning spell from that list, and one of any kind capped
    // at its own level. Those are three grants, not one of three, because a
    // grant carries its own restriction — so `slot` distinguishes them and is
    // what everything downstream keys on alongside the level.
    const slots = new Map();
    for (const e of schedule) {
      if (!Number.isFinite(e?.level) || e.level <= fromLevel || e.level > toLevel) continue;
      const slot = slots.get(e.level) ?? 0;
      slots.set(e.level, slot + 1);
      grants.push({
        level: e.level,
        slot,
        count: Number.isFinite(e.count) && e.count > 0 ? e.count : 1,
        // Carried through rather than looked up later: a banked grant keeps the
        // restriction it was granted with, and the class can be re-imported.
        //
        // A `from_list` is RESOLVED here into its names (BOOK-INGEST-AUDIT F61).
        // Only an inline `from` used to ride along, so the sheet's live level-up
        // picker - which reads `from` off the grant, being unable to import this
        // module - had no list at all for a from_list grant and offered every
        // spell in the system, while level-confirm refused anything off the list.
        ...(() => {
          const names = Array.isArray(e.from) && e.from.length ? e.from.map(String)
            : typeof e.from_list === 'string' && Array.isArray(block.spell_lists?.[e.from_list])
              && block.spell_lists[e.from_list].length ? block.spell_lists[e.from_list].map(String)
              : e.from_list === true && Array.isArray(block.spells_per_level_from)
                && block.spells_per_level_from.length ? block.spells_per_level_from.map(String)
                : null;
          return names ? { from: names } : {};
        })(),
        ...(typeof e.note === 'string' && e.note.trim() ? { note: e.note.trim() } : {}),
      });
    }
  } else {
    for (let level = fromLevel + 1; level <= toLevel; level++) {
      grants.push({ level, slot: 0, count: flat });
    }
  }
  grants.sort((a, b) => a.level - b.level || a.slot - b.slot);
  return { applicable: true, unknown: false, grants, total: grants.reduce((n, g) => n + g.count, 0) };
}

// Which SPELL levels the spells gained AT `level` may be drawn from.
//
// A separate question from `spell_levels_allowed`, which governs the starting
// selection and is a fixed list. The Ley Line Walker learns "2 additional
// spells per level of experience, equal to or lower than their current level of
// experience" - a cap that tracks the character rather than a list, and one
// that is STRICTER than the starting list at low levels: a fresh walker picks
// 12 spells from levels 1-4, and the two gained at level 2 may only be levels
// 1-2.
//
//   'up_to_character_level'  spell level <= the level that earned the grant
//   [1, 2]                   an explicit list, when a book states one
//   absent                   falls back to spell_levels_allowed
//
// null means unrestricted, which is what a class stating neither means.
//
// A SCHEDULE ENTRY MAY OVERRIDE ALL OF IT. Some books vary the cap per level
// rather than by one rule: the Mystic gains four spells at level 2 from spell
// levels 1-3 and three at level 3 from levels 1-4, then two per level from its
// own level downward. The first two are the character's level PLUS ONE and the
// rest are the character's level, which no single rule expresses — so the entry
// that states the count states the cap with it, and the class-wide rule is what
// entries without one fall back to.
export function spellLevelsForGrant(cls, level, slot = 0) {
  const magic = cls?.magic;
  if (!magic) return null;

  // Matched by level AND slot, because several entries can share a level and
  // each carries its own cap — the Shifter's third slot is capped at its own
  // level while the first two are not capped at all.
  const entry = entryAt(magic.spells_schedule, level, slot);
  if (entry && Array.isArray(entry.spell_levels) && entry.spell_levels.length) {
    return entry.spell_levels;
  }
  // The same rule the class-wide key takes, stated on ONE entry - and the way a
  // list-bound entry keeps a cap as well as its list (BOOK-INGEST-AUDIT F61).
  if (entry && entry.spell_levels === 'up_to_character_level') {
    return Array.from({ length: Math.max(0, level) }, (_, i) => i + 1);
  }
  // Otherwise a slot bounded by a NAMED LIST is not also bounded by a spell
  // level: the Shifter's list slots are bounded by the list alone, and only its
  // third slot is capped at the character's own level. A book that bounds a
  // pick by both - the Plant, Animal and Elemental Shamans - says so above.
  if (entry && ((Array.isArray(entry.from) && entry.from.length) || entry.from_list)) return null;

  const rule = magic.spells_per_level_levels;
  if (rule === 'up_to_character_level') {
    return Array.from({ length: Math.max(0, level) }, (_, i) => i + 1);
  }
  if (Array.isArray(rule) && rule.length) return rule;
  return Array.isArray(magic.spell_levels_allowed) && magic.spell_levels_allowed.length
    ? magic.spell_levels_allowed
    : null;
}

// The nth entry at a given level. Schedule order is the slot order, which is
// how the book reads: the Shifter's first slot is its named list, its second is
// the Protection-or-Summoning one, its third is the level-capped free choice.
function entryAt(schedule, level, slot) {
  if (!Array.isArray(schedule)) return null;
  const atLevel = schedule.filter((e) => e?.level === level);
  return atLevel[slot] ?? null;
}

// The names a grant may be drawn from, when a book gives a list rather than a
// rule. null means "not restricted to a list" — which is different from an
// empty list, and is why this returns null rather than [].
export function spellNamesForGrant(cls, level, slot = 0) {
  const magic = cls?.magic;
  const entry = entryAt(magic?.spells_schedule, level, slot);
  if (!entry) return null;
  if (Array.isArray(entry.from) && entry.from.length) return entry.from.map(String);
  // `from_list` points at a list declared ONCE rather than repeated on every
  // entry - a thirty-four name list written out fourteen times would make one
  // correction fourteen edits.
  //
  // Two forms, because a class can have one list or several. The Shifter draws
  // from a single list, so `from_list: true` reads `spells_per_level_from`. The
  // Ley Line Rifter learns one spell from List A AND one from List B at every
  // level, so `from_list: "A"` names an entry in `spell_lists`.
  if (typeof entry.from_list === 'string') {
    const named = magic?.spell_lists?.[entry.from_list];
    return Array.isArray(named) && named.length ? named.map(String) : null;
  }
  if (entry.from_list === true && Array.isArray(magic?.spells_per_level_from)
      && magic.spells_per_level_from.length) {
    return magic.spells_per_level_from.map(String);
  }
  return null;
}

// WHICH SPELL TRADITIONS A LEVEL-GATED POOL MAY REACH. BOOK-INGEST-AUDIT F57.
//
// A pool stated only as spell levels used to admit every leveled spell in the
// catalog, whatever tradition it belonged to: a new Ley Line Walker, whose pool
// is levels 1-4, was offered 150 warlock spells, 12 Ocean and 5 Dolphin ones
// beside the invocations its book grants (measured --remote, 2026-09-10).
//
// `spells.tradition` now names the family a spell belongs to - warlock, ocean,
// dolphin, spellsong, cloud, shaman - and NULL for a general invocation. A
// level-gated pick reaches a tradition's spells only when the class names it in
// `magic.spell_traditions_allowed`. A NAMED LIST IS UNTOUCHED: it already
// replaces the level gate, and a class that names a warlock spell gets it.
//
// `traditions` is the allowed list for one pick, lower-cased. [] means "general
// spells only". NULL means NO RESTRICTION, and exists for one case only: a
// level-up banked before this column did (pending_power_picks.spell_traditions
// NULL), which keeps the reach it was granted with - the same reading a NULL
// spell_levels already gets.
//
// One rule, and every pool builder asks it: the wizard's starting and level-up
// pickers, the server's creation validator and level-up claims. The sheet
// cannot import this module and inlines the same test.
export function spellTraditionsAllowed(cls) {
  const list = cls?.magic?.spell_traditions_allowed;
  return Array.isArray(list)
    ? [...new Set(list.map((t) => String(t).trim().toLowerCase()).filter(Boolean))]
    : [];
}

export function spellTraditionAllowed(spell, traditions) {
  const t = spell?.tradition ? String(spell.tradition).trim().toLowerCase() : '';
  if (!t) return true;
  if (traditions == null) return true;
  return traditions.some((x) => String(x).trim().toLowerCase() === t);
}

// THE SPELLS A SYSTEM RETELLS, which its own pools offer as the retelling only.
//
// Beyond the Supernatural prints See Aura at 2 P.P.E. where the held row says
// 6. The catalog keeps both: `Beyond the Supernatural: See Aura` names the held
// row in `same_spell_as`, and the held row, shared by every game, passes the
// system test too. So a class of that system was offered one spell at two
// prices.
//
// Returns the lower-cased names a level-gated pick leaves out. `rows` is any
// list of spell rows carrying name, system, tradition and `same_spell_as`. Two
// limits keep a spell from vanishing:
//
//   - the retelling is the SYSTEM'S OWN, filed under a tradition named for the
//     system. `Living Fire: Fuel Flame` retells a general invocation inside
//     Rifts, for one kind of mage; every other Rifts mage keeps the general row;
//   - the pick REACHES the retelling. A class that does not allow the tradition
//     is never offered it, so it keeps the held row.
//
// NULL traditions, a level-up banked before migration 055, leaves nothing out:
// that grant keeps the reach it was made with. A named list is untouched, as it
// is by the tradition test above, and the same pool builders ask this one.
export function retoldSpells(rows, system, traditions) {
  const out = new Set();
  const sys = system ? String(system).trim().toLowerCase() : '';
  if (!sys || traditions == null) return out;
  for (const r of rows || []) {
    if (!r?.same_spell_as || String(r.system ?? '').trim().toLowerCase() !== sys) continue;
    if (String(r.tradition ?? '').trim().toLowerCase() !== sys || !spellTraditionAllowed(r, traditions)) continue;
    out.add(String(r.same_spell_as).trim().toLowerCase());
  }
  return out;
}

// A restriction the CATALOG CANNOT ENFORCE, shown to the player instead.
//
// Spells carry no category — only a name, a level, a cost and, since F57, the
// tradition a prefixed family belongs to (above) — so
// "non-dimension related or control based" and "any Summoning spell" have
// nothing to filter on. Inventing a classification for three hundred spells by
// reading their names would be exactly the guessing the import rules forbid, so
// the rule is stated where the choice is made and the player honours it.
//
// This is the skill-category posture, not the psychic-tier one: a restriction
// the app cannot check is one it should be honest about rather than silently
// drop or silently enforce wrongly.
export function grantNote(cls, kind, level, slot = 0) {
  const SCHEDULES = {
    psionic: cls?.psionics?.powers_schedule,
    super: cls?.super_abilities?.abilities_schedule,
    spell: cls?.magic?.spells_schedule,
  };
  // A MAP RATHER THAN A TERNARY on purpose. The two-way form this replaces read
  // "psionic, else magic", so a third kind would silently have been handed the
  // MAGIC schedule and shown a spell's note against a super ability.
  const schedule = SCHEDULES[kind];
  const entry = entryAt(schedule, level, slot);
  return entry && typeof entry.note === 'string' && entry.note.trim() ? entry.note.trim() : null;
}

// What a character may pick AT CREATION, as a list of pick-groups.
//
// Creation is not a level-up and never has been: `perLevelGrants` skips every
// schedule entry at or below `fromLevel`, and creation asks from level 1, so a
// level-1 schedule entry does not fire. That makes this the only place a
// STARTING pick's restriction can be stated, and until now it could hold only
// one count and one gate. Three books say otherwise:
//
//   - the Elemental Fusionist picks its first spell from an 18-name list,
//   - the Delphi Juicer starts with 3 Physical + 1 Super psionic powers, and
//   - the Mind Mage with three from each of four categories.
//
// The first had no way to name its list at all; the other two were stored as
// one open count over every category they touch, which let a player take four
// Super where the book grants one (CLASS-AUDIT.md S1 and S9).
//
// So this returns an ARRAY, the same shape `powerGrantsFor` already returns for
// level-up grants — and everything downstream of the two builders already
// handles several groups carrying different gates.
//
// `spells_starting` / `powers_starting` keep their meaning as the TOTAL, so a
// class stating only a number is unaffected and everything reading the total
// still reads one number. `*_starting_groups` splits that total across
// restrictions.
//
// A group's own restriction REPLACES the block's rather than narrowing it —
// the rule `spellNamesForGrant` and `psionicCategoriesForGrant` already apply
// to level-up grants, and for the same reason: a book naming Super for one slot
// is granting an exception to the class's categories, and intersecting would
// throw that away. A group naming nothing inherits the block's.
//
// A named `from` list is the tightest restriction there is and replaces the
// spell-level cap or the category gate outright, exactly as it does on a grant.
// `lists` is the block key `from_list` names, and only the spell side has one.
// A starting group may say `from_list: "A"` exactly as a schedule entry does —
// see the note on `from_list` in startingGroups below for why it did not, and
// what that cost.
const STARTING_SPEC = {
  spell: { block: 'magic', count: 'spells_starting', groups: 'spells_starting_groups',
           from: 'spells_from', gate: 'spell_levels_allowed', gateKey: 'spell_levels',
           granted: 'spells', schedule: 'spells_schedule', lists: 'spell_lists' },
  psionic: { block: 'psionics', count: 'powers_starting', groups: 'powers_starting_groups',
             from: 'powers_from', gate: 'categories_allowed', gateKey: 'categories',
             granted: 'powers', schedule: 'powers_schedule', lists: null },
  // Heroes Unlimited's fifth power kind. The gate is the TIER - minor or major
  // - because a super ability has no level and no cost to gate on, and the way
  // every Power Category grants them is a SPLIT: "one major super ability, and
  // one minor" (printed 56). So the groups form is the normal case here rather
  // than the exception it is for spells, and `abilities_starting` is the total
  // those groups sum to, exactly as `spells_starting` is.
  super: { block: 'super_abilities', count: 'abilities_starting',
           groups: 'abilities_starting_groups', from: 'abilities_from',
           gate: 'tiers_allowed', gateKey: 'tiers', granted: 'abilities',
           schedule: 'abilities_schedule', lists: null },
  // Nightbane Talents. The gate is the TIER for the same reason it is on a
  // super ability - common against elite - but unlike that one, `schedule` is
  // REAL here: the book's free Talents arrive at levels four, seven, ten and
  // twelve, so `talentGrantsFor` below reads it and `startingPicksFor` counts
  // a level-1 entry as misfiled exactly as it does for a spell.
  talent: { block: 'talents', count: 'talents_starting',
            groups: 'talents_starting_groups', from: 'talents_from',
            gate: 'tiers_allowed', gateKey: 'tiers', granted: 'talents',
            schedule: 'talents_schedule', lists: null },
};

const nonEmpty = (v) => (Array.isArray(v) && v.length ? v : null);

// A class's `magic` or `psionics` block, unless its game has none for anybody
// (SYSTEMS_WITHOUT in js/class-keys.js): then there is no block to pick from,
// whatever the class carries. Every starting pick and every per-level grant of
// those two kinds is asked through here, so the wizard, the create endpoint's
// validator and the level-up banking all read the one answer.
function powerBlock(cls, blockKey) {
  if (blockKey === 'magic' || blockKey === 'psionics') {
    if (!systemAllows(cls?.system, blockKey)) return null;
  }
  return cls?.[blockKey];
}

export function startingGroups(cls, kind) {
  const spec = STARTING_SPEC[kind];
  const block = spec && powerBlock(cls, spec.block);
  if (!block) return [];

  // A class that ROLLS its starting invocations (BTS p.99): one group per spell
  // level plus the ones known as both, which replace every counted form of the
  // pick, a race's included (js/starting-invocations.js).
  if (kind === 'spell' && startingDice(cls)) {
    return startingDiceGroups(block).map(({ count, spell_levels, form, dice }) => ({
      count, spell_levels, categories: null, tiers: null, traditions: spellTraditionsAllowed(cls),
      from: null, form, dice }));
  }

  const blockFrom = nonEmpty(block[spec.from])?.map(String) ?? null;
  const blockGate = blockFrom ? null : nonEmpty(block[spec.gate]);
  // Which spell traditions a level-gated pick may reach - class-wide, the same
  // for every group. A named `from` still wins; see spellTraditionAllowed.
  const blockTraditions = kind === 'spell' ? spellTraditionsAllowed(cls) : null;
  const shape = (count, from, gate, note) => ({
    count,
    spell_levels: kind === 'spell' ? (from ? null : gate) : null,
    categories: kind === 'psionic' ? (from ? null : gate) : null,
    tiers: (kind === 'super' || kind === 'talent') ? (from ? null : gate) : null,
    traditions: blockTraditions,
    from,
    ...(note ? { note } : {}),
  });

  // `from_list: "A"` names an entry in the block's `spell_lists`, exactly as it
  // does on a schedule entry. It resolves here since RETRO-AUDIT R11.
  //
  // BEFORE THAT IT WAS SILENTLY IGNORED, and the failure was invisible in every
  // direction: the group kept the block's `spell_levels_allowed` instead, so a
  // `from_list: "A"` on the Ley Line Rifter — whose List A is spell level 4 and
  // up — rendered a picker of level-1 and level-2 spells containing NONE of the
  // list. No error, no violation, nothing logged, and `class-check` cannot see
  // it either: `KNOWN_KEYS` validates top-level frontmatter only and never
  // inspects inside `magic`.
  //
  // It cost something before it was found. `add-warlock-*-class.sql` writes its
  // starting groups with inline `from`, duplicating lists that `spell_lists`
  // declares four lines below, because whoever wrote it hit this limit and
  // worked around it rather than reading why.
  const namedList = (key) => {
    if (typeof key !== 'string' || !spec.lists) return null;
    return nonEmpty(block[spec.lists]?.[key])?.map(String) ?? null;
  };

  const groups = nonEmpty(block[spec.groups]);
  if (groups) {
    const split = groups
      .filter((g) => Number(g?.count) > 0)
      .map((g) => {
        const from = nonEmpty(g.from)?.map(String) ?? namedList(g.from_list) ?? blockFrom;
        return shape(Number(g.count), from, nonEmpty(g[spec.gateKey]) ?? blockGate,
                     typeof g.note === 'string' && g.note.trim() ? g.note.trim() : null);
      });

    // THE COUNT CAN BE HIGHER THAN THE GROUPS, and only composition makes it so.
    //
    // `combineClasses` takes the HIGHER of the race's and the occupation's
    // `powers_starting` on purpose (parser.js) — the rule that stops a psychic
    // dragon hatchling being cut to one starting power for studying as a Dog
    // Boy. But the groups themselves are carried by a plain spread, so the
    // OCCUPATION's win outright, and reading only them threw that rule away: a
    // 7-power race taking a 5-power occupation with groups silently got 5.
    //
    // So whatever the composed count has over the groups comes back as one more
    // pick under the block's own gate. A class whose groups already sum to its
    // count — every class that states both — is untouched, because the
    // remainder is zero.
    const declared = Number(block[spec.count]);
    const summed = split.reduce((n, g) => n + g.count, 0);
    if (Number.isFinite(declared) && declared > summed) {
      split.push(shape(declared - summed, blockFrom, blockGate,
        'From the racial class, which grants more than the occupation splits.'));
    }
    return split;
  }

  const count = Number(block[spec.count]);
  if (!(count > 0)) return [];
  return [shape(count, blockFrom, blockGate, null)];
}

// WHAT AN EMPTY STARTING PICK MEANS — the three states `perLevelGrants` draws
// one level up, drawn here too.
//
// `startingGroups` returns [] for four different situations and the Powers step
// rendered all four the same way: the heading "Spells — 0/0", a filter box, and
// 543 checkbox rows, every one disabled because the allowance was zero. That is
// precisely the conflation the per-level side exists to avoid — "not recorded"
// is a different answer from "none", and a picker that cannot be used is
// neither.
//
//   applicable: false  no magic / no psionics at all, `type: "none"` included
//   unknown:    true   it has them and states no starting count
//   groups:     [...]  a real pick, one entry per group
//
// A STATED ZERO IS AN ANSWER. Dragon hatchlings - five of them when this was
// written, 2026-08-26 - carry `spells_starting: 0` because their books say a
// hatchling "knows NO spells at first level" and learns them by the usual means
// from second level. Those read applicable, known, and empty — there is nothing
// missing from them.
//
// `granted` is what a class knows OUTRIGHT rather than picks: the Shifter's
// twenty spells, the Techno-Wizard's twenty-five. Those already reach the
// character — `powersPayload` folds them in, because before it did they were
// listed by the class and held by nobody — but the step that ought to show them
// never did, and a class whose spells are all granted has nothing to pick and
// is not missing a count either.
//
// `misfiled` counts picks written as a LEVEL-1 SCHEDULE ENTRY, which fires
// nowhere: creation asks `perLevelGrants` from level 1 and it skips every entry
// at or below `fromLevel` by design, and creation's own reader is this one,
// which reads the `*_starting` keys. The Wizard stated six spells that way —
// two from spell level one, two from two, one each from three and four — where
// nothing read them, until db/zzz-wizard-starting-spells.sql re-stated them as
// `spells_starting_groups`. Counted and reported rather than
// honoured: honouring them would make a schedule a second way to say a starting
// pick, and one way is the whole reason the `*_starting` keys exist.
export function startingPicksFor(cls, kind) {
  const spec = STARTING_SPEC[kind];
  const block = spec && powerBlock(cls, spec.block);
  // `type: "none"` is a block that says the class is not a caster — the
  // Godling's, whose magic comes from the O.C.C. it picks alongside.
  if (!block || block.type === 'none') {
    return { applicable: false, unknown: false, groups: [], total: 0, granted: [], misfiled: 0 };
  }

  const granted = (Array.isArray(block[spec.granted]) ? block[spec.granted] : [])
    .filter((n) => typeof n === 'string' && n.trim()).map((n) => n.trim());
  const misfiled = (Array.isArray(block[spec.schedule]) ? block[spec.schedule] : [])
    .filter((e) => e?.level === 1)
    .reduce((n, e) => n + (Number.isFinite(e.count) && e.count > 0 ? e.count : 1), 0);

  const groups = startingGroups(cls, kind);
  const stated = block[spec.count] != null || Array.isArray(block[spec.groups]);
  return {
    applicable: true,
    unknown: !groups.length && !stated && !granted.length,
    groups,
    total: groups.reduce((n, g) => n + g.count, 0),
    granted,
    misfiled,
  };
}

export function spellGrantsFor(cls, fromLevel, toLevel) {
  return perLevelGrants(powerBlock(cls, 'magic'), 'spells_per_level', 'spells_schedule', fromLevel, toLevel);
}

export function psionicGrantsFor(cls, fromLevel, toLevel) {
  return perLevelGrants(powerBlock(cls, 'psionics'), 'powers_per_level', 'powers_schedule', fromLevel, toLevel);
}

// Nightbane Talents gained on the way up. The book's rule, printed 106: one
// Talent free at first level and one more at levels four, seven, ten and
// twelve - so the schedule form is the normal case here and the flat
// `talents_per_level` exists only for a class that grants one every level.
//
// THIS EXISTS WHERE superAbilityGrantsFor DELIBERATELY DOES NOT, and the
// difference is storage. A banked super-ability grant needs a TIER column
// `pending_power_picks` has not got. A banked talent grant needs no
// restriction column at all: the free Talents arrive ungated, and what limits
// the pick is the catalog row's own `min_character_level` and `prerequisite`,
// checked when it is spent. Migration 064 widened the `kind` CHECK and added
// no column, which is the whole reason this one is wirable and that one is not.
export function talentGrantsFor(cls, fromLevel, toLevel) {
  return perLevelGrants(cls?.talents, 'talents_per_level', 'talents_schedule', fromLevel, toLevel);
}

// Talents a Nightbane may BUY, as opposed to the free ones above. Printed 106:
// "At level one and upon reaching each subsequent new level of experience, the
// Nightbane can purchase two additional Talents, but, each purchase will cost
// the character a permanent expenditure of P.P.E.!" BOOK-INGEST-AUDIT F101
// (2 of 3).
//
// AN ALLOWANCE, NOT A GRANT, and that is why it is a kind of its own. A free
// Talent is spent by choosing; a purchase is spent by choosing AND paying the
// Talent's `acquire_ppe` out of the character's base, which resolvePowerPicks
// refuses when the base cannot cover it. The two bank as separate kinds so a
// purchase cannot be taken from a free grant or a free Talent from a purchase.
//
// LEVEL ONE COUNTS, unlike every per-level grant above: the book gives the
// purchases "at level one" as well as at each new level, so a span here
// includes `fromLevel` when it is 0 - which is how creation asks for them.
// A level-up asks from the level being left, exclusive, like everything else.
//
// A flat count only. The book states one rule for every level, so there is no
// schedule form to read; a class that states no count buys nothing, and that
// is `applicable: false` rather than `unknown` - the purchases are an optional
// extra, not a count the class forgot to state.
export function talentPurchaseGrantsFor(cls, fromLevel, toLevel) {
  const n = cls?.talents?.talents_purchases_per_level;
  if (!Number.isInteger(n) || n <= 0) return { applicable: false, unknown: false, grants: [], total: 0 };
  const grants = [];
  for (let level = Math.max(1, fromLevel + 1); level <= toLevel; level++) {
    grants.push({ level, slot: 0, count: n });
  }
  return { applicable: true, unknown: false, grants, total: grants.reduce((t, g) => t + g.count, 0) };
}

// THERE IS NO superAbilityGrantsFor, AND THAT IS A DECISION. Super abilities are
// a CREATION-time pick only: `startingGroups(cls, 'super')` reads the block and
// nothing banks a per-level grant of one.
//
// What stops the level-up side being wired is storage, not appetite. Banking a
// grant writes a `pending_power_picks` row, and that table's restriction columns
// are `spell_levels`, `spell_traditions`, `categories` and `from_names` - there
// is nowhere to put a TIER. A banked super-ability grant would come back with no
// gate at all and spend against every ability in the catalog, which is the
// failure shape F65 already cost this file once. Adding the column is a
// migration, and no class in either book needs one: the Revised core grants
// every super ability at creation. So `parser.js` REFUSES `abilities_per_level`
// and `abilities_schedule` rather than storing them where nothing reads them.

// Which psionic CATEGORIES the powers gained AT `level` may come from.
//
// The same shape as spellLevelsForGrant, and it exists for the same reason: the
// restriction on what a level EARNS is not always the restriction on what the
// class started with. The Mystic starts with Sensitive and Healing powers and
// gains a SUPER one at levels 4 and 8 - a category a major psychic could not
// otherwise take at all.
//
// That last part is why this overrides rather than narrows. Tier is enforced by
// category here (every catalogued power has a NULL min_tier, so the per-power
// gate never fires), which means a grant naming Super IS the book granting an
// exception to the tier. Intersecting it with the class's own categories would
// throw the exception away and leave an empty picker.
//
// null means unrestricted, which is what a class stating neither means.
export function psionicCategoriesForGrant(cls, level, slot = 0) {
  const psi = cls?.psionics;
  if (!psi) return null;

  const entry = entryAt(psi.powers_schedule, level, slot);
  if (entry && Array.isArray(entry.categories) && entry.categories.length) return entry.categories;

  return Array.isArray(psi.categories_allowed) && psi.categories_allowed.length
    ? psi.categories_allowed
    : null;
}

// A MEGA-DAMAGE CONVERSION - BOOK-INGEST-AUDIT F62. The Totem Warrior's
// supernatural P.E. "turns the warrior into a mega-damage creature. Simply
// change his combined S.D.C. and hit points into an M.D.C. total. This is a
// constant state of being, even when in human form" (Spirit West printed 42).
// `mdc_from_hp_sdc: true` says so: hit points and S.D.C. are rolled from the
// formulas the class - or compose.js's core defaults - state, and their SUM is
// the M.D.C. maximum.
//
// OPT-IN, and it yields to a stated `mdc_base`: an M.D.C. race composed with a
// converting occupation keeps its own pool. One definition, read by the
// wizard's roll, the validator's bounds and the level-up proposal, so the three
// cannot disagree. NOT for a temporary conversion - the Psycho-Stalker spends
// I.S.P. to become M.D.C. for a minute, and stays an S.D.C. being.
export function convertsToMdc(cls) {
  return cls?.mdc_from_hp_sdc === true && cls.mdc_base == null;
}

// The wizard's rolled pools, converted: hit points and S.D.C. become one M.D.C.
// maximum, plus any `bonuses.pools.mdc`, and the two are left EMPTY - the sheet
// already hides a null pool and damageCascade already sends damage to M.D.C.
// when there is one. An unflagged class comes back exactly as it went in.
export function convertedPools(cls, pools, attrs = {}) {
  if (!convertsToMdc(cls) || !pools) return pools;
  if (pools.hp == null && pools.sdc == null) return pools;
  return { ...pools, hp: null, sdc: null,
    mdc: rollPoolFormula((pools.hp ?? 0) + (pools.sdc ?? 0), attrs, cls.bonuses?.pools?.mdc ?? null) };
}

// A character's level-one pools, rolled. The one roll the wizard (app.js
// computePools) and the NPC generator both make, so the two cannot disagree on
// a class's dice. Each pool's formula carries the class's `bonuses.pools`
// figure ("plus 4D6" over whatever the occupation gives), and a mega-damage
// conversion is applied last. `psionics` is the block I.S.P. is rolled from:
// the wizard passes the composed one, since a tier the character rolled can
// carry it rather than the class.
//
// `forms` are the martial art form rows the character holds (N&S p47-55): each
// one's `bonuses.pools` adds ONCE, here at creation, beside the class's - a
// form's S.D.C. above all. Chi is rollStartingChi's, below. Omitted, nothing
// changes.
export function rollStartingPools(cls, attrs = {}, psionics = cls?.psionics, forms = []) {
  const pb = cls?.bonuses?.pools || {};
  const formPools = (forms || []).map((f) => formBonuses(f)?.pools).filter((p) => p && typeof p === 'object');
  const with_ = (key) => {
    const all = [pb[key], ...formPools.map((p) => p[key])].filter((v) => v != null);
    return all.length ? (all.length === 1 ? all[0] : all) : undefined;
  };
  const rolled = {
    hp: rollPoolFormula(cls.hit_points_base, attrs, with_('hp')),
    sdc: rollPoolFormula(cls.sdc_base, attrs, with_('sdc')),
    mdc: rollPoolFormula(cls.mdc_base, attrs, with_('mdc')),
    ppe: rollPoolFormula(cls.ppe_base, attrs, with_('ppe')),
  };
  // I.S.P. last, because a class may make it from the P.P.E. just rolled. A
  // class with no P.P.E. to multiply has none.
  const from = psionics?.isp_from_ppe;
  const base = from ? (rolled.ppe == null ? null : rolled.ppe * from.multiplier) : psionics?.isp_base;
  rolled.isp = psionics ? rollPoolFormula(base, attrs, with_('isp')) : null;
  return convertedPools(cls, rolled, attrs);
}

// CHI - Ninjas & Superspies' third pool beside P.P.E. and I.S.P., and never
// either of them: it does not convert to or from them (N&S p166). The book
// states it once for every character: Chi is the P.E. attribute after its
// bonuses, plus whatever the martial art forms add, times at most ONE
// multiplier (N&S p16). Mystic China says the same unless a class says
// otherwise (printed 7).
//
// So a system default, with a class override. Ruling of 2026-12-20, taken on
// the recommendation: a game this map names gives every class Chi from that
// formula, and a class's own `chi_base` (a formula, as `ppe_base` is) replaces
// it. Not taken: a `chi_base` written on every class. A game the map does not
// name has no Chi unless a class states one.
export const CHI_BY_SYSTEM = { 'ninjas-and-superspies': 'P.E.' };

// The formula a class's Chi is rolled from, or null when it has none.
export function chiBaseFor(cls) {
  if (cls?.chi_base != null) return cls.chi_base;
  return cls?.system && Object.hasOwn(CHI_BY_SYSTEM, cls.system) ? CHI_BY_SYSTEM[cls.system] : null;
}

// A held form's one-time bonuses. The catalog stores the column as JSON text
// (`martial_art_forms.bonuses`), so a row read straight from D1 carries a
// string; a parsed one carries the object.
function formBonuses(form) {
  const b = form?.bonuses;
  if (b && typeof b === 'object') return b;
  if (typeof b !== 'string' || !b.trim()) return null;
  try {
    const v = JSON.parse(b);
    return v && typeof v === 'object' ? v : null;
  } catch { return null; }
}

// The one multiplier Chi takes. N&S p16: forms that each multiply Chi do not
// compound, so the largest stated wins. 1 when no held form states one.
export function chiMultiplierOf(forms = []) {
  let m = null;
  for (const f of forms || []) {
    const v = formBonuses(f)?.chi_multiplier;
    if (typeof v === 'number' && Number.isFinite(v) && v > 0 && (m == null || v > m)) m = v;
  }
  return m ?? 1;
}

// A character's starting Chi: the formula against the ADJUSTED attributes (the
// caller passes them; this module cannot reach js/derive.js, a classic script),
// plus the class's `bonuses.pools.chi` and each held form's
// `bonuses.pools.chi`, times the one multiplier. null for a class with no Chi:
// a bonus never conjures the pool, as rollPoolFormula has it for every other.
// What a form does beyond these two keys is not read here.
export function rollStartingChi(cls, attrs = {}, forms = []) {
  const bonus = [cls?.bonuses?.pools?.chi, ...(forms || []).map((f) => formBonuses(f)?.pools?.chi)]
    .filter((v) => v != null);
  const base = rollPoolFormula(chiBaseFor(cls), attrs, bonus.length ? bonus : null);
  return base == null ? null : Math.floor(base * chiMultiplierOf(forms));
}

// ─── Bio-E, a Splicer's constructs (Splicers pp.143-164) ───
//
// A class states each construct it grows and that construct's Bio-E in
// `bio_e_pools` (js/parser.js validateBioEPools). These turn it into the
// shape `characters.bio_e` stores (migration 102), one entry per construct
// the character holds:
//
//   { construct, metabolism, ledger: [{ level, rolled, spent, banked }], items: [] }
//
// `rolled` is the Bio-E that level brought: the pool's `dice` (plus the
// metabolism's bonus, METABOLISM_BIO_E) at the level the construct joined, its
// `per_level` at each level after. `spent` and `banked` are null until the
// Bio-E is spent, which is rows 12-13 of plan sys-03, not this.
//
// The wizard holds each entry with two more keys, `pool` (its index in the
// class's `bio_e_pools`) and `copy` (which of that pool's constructs it is),
// so a re-roll keeps each one's choices; bioEStored drops them for the save.

// The class's pools, or [] for a class that grows none.
function bioEPoolsOf(cls) {
  return Array.isArray(cls?.bio_e_pools) ? cls.bio_e_pools.filter((p) => p && typeof p.construct === 'string') : [];
}

// Every construct the character holds at `level`, in order: each pool's
// starting `count`, then the ones its `count_at` adds, lowest level first.
// { pool, copy, construct, from } - `from` the level the construct joined.
export function bioESlots(cls, level = 1) {
  const out = [];
  for (const [pool, p] of bioEPoolsOf(cls).entries()) {
    let copy = 0;
    const n = Number.isInteger(p.count) && p.count >= 1 ? p.count : 1;
    for (let i = 0; i < n; i++) out.push({ pool, copy: copy++, construct: p.construct, from: 1 });
    const later = Object.entries(p.count_at || {})
      .map(([l, k]) => [Number(l), k]).filter(([l, k]) => Number.isInteger(l) && l <= level && Number.isInteger(k))
      .sort((a, b) => a[0] - b[0]);
    for (const [l, k] of later) for (let i = 0; i < k; i++) out.push({ pool, copy: copy++, construct: p.construct, from: l });
  }
  return out;
}

// One level's roll for one construct: the pool's `dice` at the level it
// joined, its `per_level` after; null when the pool states no growth.
function bioERollAt(pool, slot, lvl, attrs) {
  if (lvl === slot.from) return rollSumFormula(pool.dice, attrs);
  return pool.per_level == null ? null : rollSumFormula(pool.per_level, attrs);
}

// The character's constructs rolled through `level`, from the ADJUSTED
// attributes (the caller passes them, as for Chi: `M.E.+P.E.` reads the
// numbers the sheet prints).
//
// `keep` is what the wizard already holds. A construct found there keeps its
// metabolism, its items and every ledger row at or below `level` it already
// rolled - so raising the starting level rolls only the new levels, and a
// lower one drops the rows above it. `reroll: true` rolls every row afresh and
// keeps only the metabolisms and items: the attributes or the class moved.
// `levels` re-rolls only the rows at those levels and keeps every other: the
// Advancement step's "Re-roll level N" (plan sys-03 row 15b).
export function rollBioE(cls, attrs = {}, level = 1, { keep = null, reroll = false, levels = null } = {}) {
  const again = Array.isArray(levels) ? new Set(levels) : null;
  const pools = bioEPoolsOf(cls);
  const held = new Map((Array.isArray(keep) ? keep : [])
    .filter((e) => Number.isInteger(e?.pool) && Number.isInteger(e?.copy))
    .map((e) => [`${e.pool}:${e.copy}`, e]));
  return bioESlots(cls, level).map((slot) => {
    const pool = pools[slot.pool];
    const old = held.get(`${slot.pool}:${slot.copy}`);
    const sameConstruct = old && old.construct === slot.construct;
    const metabolism = sameConstruct ? (old.metabolism ?? null) : null;
    const rows = sameConstruct && !reroll
      ? (old.ledger || []).filter((r) => Number.isInteger(r?.level) && r.level >= slot.from && r.level <= level
        && !(again && again.has(r.level))) : [];
    const have = new Map(rows.map((r) => [r.level, r]));
    // What each level bought (js/bio-e.js replay) survives a re-roll, as the
    // items do: the dice move, the purchases stay.
    const bought = new Map((sameConstruct ? old.ledger || [] : [])
      .filter((r) => Array.isArray(r?.bought)).map((r) => [r.level, r.bought]));
    const ledger = [];
    for (let lvl = slot.from; lvl <= level; lvl++) {
      if (have.has(lvl)) { ledger.push(have.get(lvl)); continue; }
      const rolled = bioERollAt(pool, slot, lvl, attrs);
      if (rolled == null) continue;
      ledger.push({ level: lvl,
        rolled: lvl === slot.from ? rolled + metabolismBioE(metabolism) : rolled, spent: null, banked: null,
        ...(bought.has(lvl) ? { bought: [...bought.get(lvl)] } : {}) });
    }
    return { pool: slot.pool, copy: slot.copy, construct: slot.construct, metabolism, ledger,
      items: sameConstruct && Array.isArray(old.items) ? old.items : [] };
  });
}

// A metabolism chosen (or changed, or cleared) for entry `i`: the first
// ledger row moves by the difference between the two bonuses, so the dice
// the construct rolled are kept. A new list; `entries` is not touched.
export function withBioEMetabolism(entries, i, metabolism) {
  return (entries || []).map((e, j) => {
    if (j !== i) return e;
    const next = metabolism == null || metabolism === '' ? null : String(metabolism);
    const delta = metabolismBioE(next) - metabolismBioE(e.metabolism);
    const ledger = (e.ledger || []).map((r, k) => (k === 0 && Number.isInteger(r.rolled)
      ? { ...r, rolled: r.rolled + delta } : r));
    return { ...e, metabolism: next, ledger };
  });
}

// The entries as `characters.bio_e` stores them: the wizard's own keys off.
export function bioEStored(entries) {
  return (entries || []).map((e) => ({ construct: e.construct, metabolism: e.metabolism ?? null,
    ledger: (e.ledger || []).map((r) => ({ level: r.level, rolled: r.rolled ?? null,
      spent: r.spent ?? null, banked: r.banked ?? null,
      ...(Array.isArray(r.bought) ? { bought: [...r.bought] } : {}) })),
    items: e.items || [] }));
}

// What levelling from `fromLevel` to `toLevel` does to a character's stored
// constructs (`characters.bio_e`, the array or its JSON text): each construct
// rolls its pool's `per_level` for every level crossed, a construct the class
// adds at a crossed level (`count_at`) joins with its first roll, and every
// new row banks what it rolled, nothing spent (p.77: spending it is the
// player's, at that level). A stored construct is matched to its slot by
// construct, in order, as the create validator matches them. The stored shape
// back; null when the character holds no constructs and the class grows none.
export function bioEGrowth(cls, stored, fromLevel, toLevel, attrs = {}) {
  let entries = stored;
  if (typeof entries === 'string') { try { entries = JSON.parse(entries); } catch { entries = null; } }
  if (!Array.isArray(entries)) entries = [];
  if (!bioEPoolsOf(cls).length) return entries.length ? entries : null;
  const slots = bioESlots(cls, fromLevel);
  const used = new Set();
  const keep = [];
  const unmatched = [];
  for (const e of entries) {
    const k = slots.findIndex((s, j) => !used.has(j) && s.construct === e?.construct);
    if (k < 0) { unmatched.push(e); continue; }
    used.add(k);
    keep.push({ ...e, pool: slots[k].pool, copy: slots[k].copy });
  }
  // A construct no slot accounts for (a G.M.'s grant) is kept as it stands:
  // nothing here says what it grows by.
  const grown = rollBioE(cls, attrs, toLevel, { keep });
  return bioEStored([...grown.map((e) => ({ ...e, ledger: bankLedger(e.ledger) })), ...unmatched]);
}

// Step 5 is "Equipment AND Money" (p.22): the sum of coin a class starts with,
// rolled from the same formula parser as the pools. A string, because it is
// stored in bio as a running number the player edits; null when the class
// states none.
export function rollStartingMoney(cls, attrs = {}) {
  const money = rollPoolFormula(cls?.starting_money, attrs);
  return money == null ? null : String(money);
}

// The range that converted maximum can legitimately hold at `level`: both
// formulas' bounds with their own pool bonuses and their per-level dice for
// each level after the first, plus the M.D.C. bonus. null when a formula cannot
// be read - an unreadable formula is a note, not a bound, as the validator has
// it for every other pool.
export function convertedMdcBounds(cls, attrs = {}, level = 1) {
  if (!convertsToMdc(cls)) return null;
  let min = 0;
  let max = 0;
  let any = false;
  for (const [formula, key] of [[cls.hit_points_base, 'hp'], [cls.sdc_base, 'sdc']]) {
    if (formula == null) continue;
    const b = poolFormulaBounds(formula, attrs, cls.bonuses?.pools?.[key] ?? null);
    if (!b) return null;
    const perB = perLevelBounds(formula);
    min += b.min + (perB ? perB.min * (level - 1) : 0);
    max += b.max + (perB ? perB.max * (level - 1) : 0);
    any = true;
  }
  if (!any) return null;
  const bonus = poolFormulaBounds(0, attrs, cls.bonuses?.pools?.mdc ?? null);
  return { min: min + (bonus?.min ?? 0), max: max + (bonus?.max ?? 0) };
}

// The P.E. a class's `bonuses.at_level` steps add for crossing (fromLevel,
// toLevel]: the FLAT numbers only. A dice step is rolled once at creation and
// stored folded into `attribute_bonuses` (derive.js diceBonuses), so the share
// one level contributes cannot be read back out here.
export function peGainedBetween(cls, fromLevel, toLevel) {
  let gain = 0;
  for (const step of cls?.bonuses?.at_level || []) {
    if (typeof step?.level !== 'number' || step.level <= fromLevel || step.level > toLevel) continue;
    for (const v of [step.attributes?.PE].flat()) {
      if (typeof v === 'number' && Number.isFinite(v)) gain += v;
    }
  }
  return gain;
}

// What a level-up adds to chi_max: the Chi formula read at the P.E. before and
// after the crossed levels' bonuses (its floor both times, so any dice in it
// cancel and only the attribute's share moves), times the held forms' one
// multiplier. 0 for a character with no Chi or a level that moves no P.E.
function chiGrowth(character, cls, fromLevel, toLevel, forms = []) {
  if (character?.chi_max == null) return 0;
  const gain = peGainedBetween(cls, fromLevel, toLevel);
  if (!gain) return 0;
  // A character holding Chi on a class that states none (a G.M.'s doing) reads
  // the book's own rule, P.E.
  const formula = chiBaseFor(cls) ?? CHI_BY_SYSTEM['ninjas-and-superspies'];
  const pe = Number(character.attributes?.PE) || 0;
  const before = poolFormulaBounds(formula, { PE: pe }, null);
  const after = poolFormulaBounds(formula, { PE: pe + gain }, null);
  if (!before || !after) return 0;
  return Math.floor((after.min - before.min) * chiMultiplierOf(forms));
}

// Proposed (not yet applied) diff for character reaching toLevel.
// `character` must carry parsed skills and the pool max columns. `forms` is
// the martial art form rows the character studies, read for Chi's multiplier
// only; a caller without them gets the multiplier of none, which is 1.
export function buildProposal(character, cls, toLevel, { forms = [] } = {}) {
  const fromLevel = character.level;
  const gained = toLevel - fromLevel;
  const proposal = { from_level: fromLevel, to_level: toLevel, pools: {}, skills: [], grants: [] };

  const convert = convertsToMdc(cls);
  const poolFormulas = {
    hp_max: convert ? null : cls.hit_points_base,
    sdc_max: convert ? null : cls.sdc_base,
    mdc_max: convert ? null : cls.mdc_base,
    ppe_max: cls.ppe_base,
    isp_max: cls.psionics?.isp_base,
  };
  // I.S.P. made from P.P.E. states its gain apart, and gains nothing from what
  // the level adds to P.P.E.: the multiplying is done once, at level one.
  const derived = cls.psionics?.isp_from_ppe;
  for (const [field, formula] of Object.entries(poolFormulas)) {
    const dice = derived && field === 'isp_max' ? derived.per_level : perLevelDiceOf(formula);
    if (!dice || character[field] == null) continue;
    let add = 0;
    for (let i = 0; i < gained; i++) add += evalDice(dice);
    proposal.pools[field] = { from: character[field], to: character[field] + add };
  }
  // A converted class grows its M.D.C. by what hit points and S.D.C. would have
  // grown by (F62). Those two pools are empty and a null `mdc_base` has no
  // per-level dice of its own, so without this the M.D.C. never grew at all.
  if (convert && character.mdc_max != null) {
    let add = 0;
    for (const formula of [cls.hit_points_base, cls.sdc_base]) {
      const dice = perLevelDiceOf(formula);
      if (dice) for (let i = 0; i < gained; i++) add += evalDice(dice);
    }
    if (add) proposal.pools.mdc_max = { from: character.mdc_max, to: character.mdc_max + add };
  }

  // CHI FOLLOWS P.E. (N&S p16): it is the P.E. attribute after its bonuses,
  // times the one multiplier the held forms give, so a level whose class bonus
  // raises P.E. raises Chi with it. Chi has no per-level dice of its own.
  const chi = chiGrowth(character, cls, fromLevel, toLevel, forms);
  if (chi) proposal.pools.chi_max = { from: character.chi_max, to: character.chi_max + chi };

  // A SECOND FORM'S HIT POINTS GROW TOO, on their own dice (F74, survey D5).
  // Rolled HERE with the first form's, stored nowhere until the level is
  // confirmed, and appended to `second_form.hp_rolls` by level-confirm. Only for
  // a character that already holds rolls - one whose form was never made has
  // nothing a level's roll could be added to.
  const form = cls.second_form;
  const held = character.second_form?.hp_rolls;
  if (form && Array.isArray(held) && held.length) {
    const rolls = rollSecondFormHitPoints(form.hit_points_base, fromLevel, toLevel);
    if (rolls.length) {
      proposal.second_form = {
        name: form.name,
        dice: secondFormHitPointDice(form.hit_points_base).per,
        hp_rolls: rolls,
      };
    }
  }

  // A SPLICER'S CONSTRUCTS roll Bio-E for every level crossed (Splicers p.76,
  // pp.143-164), and a Packmaster's new Gorehounds join at theirs: the whole
  // `bio_e` the character would hold, every new row banked and unspent. Only
  // for a character that holds a `bio_e`; one built before the column has
  // nothing a level's roll could be added to.
  if (character.bio_e != null) {
    let attrs = character.attributes || {};
    if (typeof attrs === 'string') { try { attrs = JSON.parse(attrs); } catch { attrs = {}; } }
    const bioE = bioEGrowth(cls, character.bio_e, fromLevel, toLevel, attrs);
    if (bioE) proposal.bio_e = bioE;
  }

  for (const s of Array.isArray(character.skills) ? character.skills : []) {
    // A skill with no percentage (W.P.s, hand to hand) or no per-level step
    // does not advance. Secondary skills used to land here because the wizard
    // wrote per_level 0 on every one of them — the book gives them no O.C.C.
    // bonus, but they still "increase as the character grows in experience".
    if (!s.pct || !s.per_level) continue;
    proposal.skills.push({
      name: s.name, type: s.type,
      from: s.pct, to: advancedPercent(s.pct, s.per_level, gained),
    });
  }

  for (const lp of cls.level_progression || []) {
    if (lp.level > fromLevel && lp.level <= toLevel) {
      proposal.grants.push({ level: lp.level, grants: lp.grants || [] });
    }
  }

  // Mechanical bonuses the class grants for crossing these levels, as opposed
  // to `grants` above, which is the book's wording and display-only.
  //
  // Reported, not written. Bonuses are applied by reading the class at render
  // time — derive.classBonuses(cls, level) — so crossing the level IS applying
  // them, and nothing needs to be stored on the character. This is here so the
  // level-up diff can say what is about to change rather than having a number
  // move on its own.
  proposal.bonuses = (cls.bonuses?.at_level || [])
    .filter((step) => typeof step?.level === 'number' && step.level > fromLevel && step.level <= toLevel)
    .map((step) => ({
      level: step.level,
      attributes: step.attributes || {},
      combat: step.combat || {},
      saves: step.saves || {},
    }));

  // Claimable skill picks, as opposed to `grants` above, which is advisory text.
  proposal.skill_picks = skillGrantsFor(cls, fromLevel, toLevel);
  proposal.skill_picks_total = proposal.skill_picks.reduce((n, g) => n + g.count, 0);

  // Spells, psionic powers and Talents the levels earn. The sheet's level-up
  // offers a picker for each (powerKindBlock), and whatever is left unpicked
  // banks to pending_power_picks.
  proposal.spell_picks = spellGrantsFor(cls, fromLevel, toLevel);
  proposal.psionic_picks = psionicGrantsFor(cls, fromLevel, toLevel);
  // Talents too, which BOOK-INGEST-AUDIT F76 banked on level-up without ever
  // putting on the proposal. So the sheet offered no Talent picker at level-up:
  // the free Talents at levels four, seven, ten and twelve banked silently, and
  // the banked-picks panel then offered PSIONIC powers to spend them with.
  proposal.talent_picks = talentGrantsFor(cls, fromLevel, toLevel);
  // And the Talents the levels allow the character to BUY (BOOK-INGEST-AUDIT F101).
  proposal.talent_purchase_picks = talentPurchaseGrantsFor(cls, fromLevel, toLevel);
  return proposal;
}
