// Starting invocations that are ROLLED, one roll per spell level, each known as
// a spell, as a ritual or as both (Beyond the Supernatural pp.99-100, plan
// sys-17 row 13). A class states it in its magic block:
//
//   magic:
//     type: "arcane"
//     spells_starting_dice:
//       levels: { 1: "1d6", 2: "1d6", 4: "1d4" }   # picks of each spell level
//       both: "4d6"                                 # more, known as both
//       both_levels: [1, 2, 4]                      # optional: where those come from
//     spells_per_level: 0
//
// The dice are rolled ONCE, in the wizard, and the create request sends what
// came up (`spell_rolls`), as it sends the pools. The server cannot know the
// roll, only what the dice could do, so it refuses a number outside them and
// then counts the picks against the rest. Nothing stores the roll: what lasts
// is `form` on each spell of `characters.powers`.
//
// No DOM and no imports past the dice, so the wizard, the validator and the
// tests read one copy.
import { evalDice, diceBounds } from './dice.js';

export const SPELL_FORMS = ['spell', 'ritual', 'both'];
export const FORM_LABELS = { spell: 'spell', ritual: 'ritual', both: 'spell and ritual' };

const isMap = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const spellLevel = (v) => Number.isInteger(Number(v)) && Number(v) > 0;

/** The dice block of a class's magic, or null when its picks are counted. */
export function startingDice(cls) {
  const dice = cls?.magic?.spells_starting_dice;
  return isMap(dice) && isMap(dice.levels) ? dice : null;
}

/** What is wrong with a magic block's `spells_starting_dice`; [] when it is sound. */
export function startingDiceErrors(magic, where = 'magic') {
  const at = `${where}.spells_starting_dice`;
  const block = magic?.spells_starting_dice;
  if (!isMap(block) || !isMap(block.levels) || !Object.keys(block.levels).length) {
    return [`${at} must be a block: { levels: { 1: "1d6" }, both: "4d6" }`];
  }
  const errors = [];
  for (const k of Object.keys(block)) {
    if (!['levels', 'both', 'both_levels'].includes(k)) {
      errors.push(`${at}.${k} is not a key anything reads (levels, both, both_levels)`);
    }
  }
  for (const [level, dice] of Object.entries(block.levels)) {
    if (!spellLevel(level)) errors.push(`${at}.levels is keyed by spell level, got: ${level}`);
    if (!diceBounds(dice)) errors.push(`${at}.levels.${level} must be dice like "1d6", got: ${JSON.stringify(dice)}`);
  }
  if (block.both !== undefined && !diceBounds(block.both)) {
    errors.push(`${at}.both must be dice like "4d6", got: ${JSON.stringify(block.both)}`);
  }
  if (block.both_levels !== undefined
      && (!Array.isArray(block.both_levels) || !block.both_levels.length || !block.both_levels.every(spellLevel))) {
    errors.push(`${at}.both_levels must be a non-empty list of spell levels; omit it to use the levels rolled for`);
  }
  // One way to say a starting pick. Beside the dice each of these would be read
  // by nothing.
  for (const k of ['spells_starting', 'spells_starting_groups', 'spells_from']) {
    if (magic[k] !== undefined) errors.push(`${where}.${k} cannot stand beside spells_starting_dice, which replaces it`);
  }
  // A level-up pick has no form to choose, so a class that rolls its start says
  // it learns none by level - which also keeps the sheet from calling it unrecorded.
  if (magic.spells_per_level !== 0 || magic.spells_schedule !== undefined) {
    errors.push(`${where}.spells_starting_dice needs spells_per_level: 0 and no spells_schedule; `
      + 'a spell learned by level has no spell-or-ritual choice');
  }
  return errors;
}

/** Rolls the block: { levels: { "1": 4, ... }, both: 13 }. Null for a class with none. */
export function rollStartingDice(cls, roll = evalDice) {
  const dice = startingDice(cls);
  if (!dice) return null;
  return {
    levels: Object.fromEntries(Object.entries(dice.levels).map(([level, expr]) => [level, roll(expr)])),
    ...(dice.both !== undefined ? { both: roll(dice.both) } : {}),
  };
}

/** Why `rolls` is not something this class's dice could have come up, or null. */
export function startingRollsProblem(cls, rolls) {
  const dice = startingDice(cls);
  if (!dice) return null;
  if (!isMap(rolls) || !isMap(rolls.levels)) return 'this class rolls how many invocations it starts with, and no roll was sent';
  const off = (expr, v) => {
    const b = diceBounds(expr);
    return !b || !Number.isInteger(v) || v < b.min || v > b.max;
  };
  for (const [level, expr] of Object.entries(dice.levels)) {
    if (off(expr, rolls.levels[level])) {
      return `spell level ${level} is rolled on ${expr}, which cannot come up ${JSON.stringify(rolls.levels[level] ?? null)}`;
    }
  }
  const extra = Object.keys(rolls.levels).find((l) => !(l in dice.levels));
  if (extra !== undefined) return `this class rolls no invocations of spell level ${extra}`;
  if (dice.both === undefined ? rolls.both !== undefined : off(dice.both, rolls.both)) {
    return dice.both === undefined ? 'this class rolls no invocations known as both'
      : `the ones known as both are rolled on ${dice.both}, which cannot come up ${JSON.stringify(rolls.both ?? null)}`;
  }
  return null;
}

/** The roll a build holds: kept while it fits the class, made when it does not. */
export function settleStartingRolls(cls, held, roll = evalDice) {
  if (!startingDice(cls)) return null;
  return startingRollsProblem(cls, held) === null ? held : rollStartingDice(cls, roll);
}

/**
 * The class with its roll beside the dice, where startingGroups() reads it. A
 * roll that does not fit is left off, and the class itself comes back unchanged
 * when it rolls nothing.
 */
export function withStartingRolls(cls, rolls) {
  if (!startingDice(cls) || startingRollsProblem(cls, rolls) !== null) return cls;
  return { ...cls, magic: { ...cls.magic, spells_starting_rolls: rolls } };
}

/**
 * The starting pick-groups: one per spell level, then the ones known as both.
 * `form` is 'choose' or 'both'. With no roll beside the dice (the audit reads
 * characters whose roll nobody kept) each count is the most the dice allow.
 */
export function startingDiceGroups(magic) {
  const dice = startingDice({ magic });
  if (!dice) return [];
  const rolls = magic.spells_starting_rolls;
  const count = (expr, v) => (Number.isInteger(v) ? v : diceBounds(expr)?.max ?? 0);
  const levels = Object.keys(dice.levels).map(Number).sort((a, b) => a - b);
  const groups = levels.map((level) => ({ count: count(dice.levels[level], rolls?.levels?.[level]),
    spell_levels: [level], form: 'choose', dice: dice.levels[level] }));
  if (dice.both !== undefined) {
    groups.push({ count: count(dice.both, rolls?.both), spell_levels: dice.both_levels?.map(Number) ?? levels,
      form: 'both', dice: dice.both });
  }
  return groups.filter((g) => g.count > 0);
}

/**
 * The form each level-1 pick is known in, by spell name. `picksOf(i)` is the
 * wizard's list for group `i`, and `chosen` the names switched to a ritual.
 */
export function startingForms(groups, picksOf, chosen = {}) {
  const forms = new Map();
  groups.forEach((g, i) => {
    if (!g.form) return;
    for (const n of picksOf(i) || []) {
      forms.set(n, g.form === 'both' ? 'both' : chosen?.[n] === 'ritual' ? 'ritual' : 'spell');
    }
  });
  return forms;
}

/**
 * What the create endpoint refuses in the chosen spells of a class that rolls
 * them. `picks` is [{ name, level, form }]; `formless` is how many the levels
 * above one granted, which carry no form.
 */
export function startingFormFindings(cls, picks, formless = 0) {
  if (!startingDice(cls)) return [];
  const groups = startingDiceGroups(cls.magic);
  const findings = [];
  const odd = picks.filter((p) => p.form !== undefined && !SPELL_FORMS.includes(p.form));
  const bare = picks.filter((p) => p.form === undefined);
  if (bare.length > formless) odd.push(...bare);
  for (const p of odd) {
    findings.push({ rule: 'spell_form', name: p.name,
      message: `${p.name} must be known as a spell, a ritual or both` });
  }
  const over = (list, allowed, what) => {
    if (list.length > allowed) {
      findings.push({ rule: 'spell_level_count', have: list.length, allowed,
        message: `${list.length} chosen ${what}, but this character rolled ${allowed}` });
    }
  };
  for (const g of groups.filter((x) => x.form === 'choose')) {
    const [level] = g.spell_levels;
    over(picks.filter((p) => ['spell', 'ritual'].includes(p.form) && p.level === level), g.count,
      `level ${level} invocations known one way`);
  }
  const both = groups.find((g) => g.form === 'both');
  const picked = picks.filter((p) => p.form === 'both');
  over(picked, both?.count ?? 0, 'invocations known as both');
  for (const p of picked) {
    if (both && Number.isFinite(p.level) && !both.spell_levels.includes(p.level)) {
      findings.push({ rule: 'power_level_cap', name: p.name, level: p.level,
        message: `${p.name} is a level ${p.level} spell, and the ones known as both come from `
          + `level${both.spell_levels.length === 1 ? '' : 's'} ${both.spell_levels.join(', ')}` });
    }
  }
  return findings;
}
