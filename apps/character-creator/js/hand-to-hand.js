// A character fights with ONE Hand to Hand style, bought at its class's price.
//
// A class hands most characters a Hand to Hand skill outright - Basic for a
// scholar, Expert for a soldier - and the books then let the player trade up.
// Dozens of class notes in db/*.sql carry the sentence: "Can be changed to Hand
// to Hand: Expert at the cost of one O.C.C. Related Skill". Changed TO, not
// added to. Until this file existed nothing knew that: the Skills step offered
// Hand to Hand: Commando to a Juicer already granted Expert, both rows were
// saved, and bonusesFromSkills() summed the two schedules - strike, parry,
// dodge and damage from both styles at once. Only `attacks_base` was spared,
// because it takes the larger rather than adding. One live character was
// carrying the pair when this was written.
//
// So the rule is stated once and consumed FOUR ways, the same arrangement
// js/language-skills.js has and for the same reason - they must not disagree:
// the wizard's Skills step, the wizard's Advancement step and the two server
// endpoints that spend a level-up pick all import it as a module, and the
// sheet - a plain-script page - reads the globalThis mirror below.
//
// WHAT COUNTS is decided by name. Every Hand to Hand row in the catalog is
// named `Hand to Hand: <style>`, and a saved character skill carries its name
// and nothing else about the catalog row it came from - so the name is the one
// test all four consumers can run. It is PINNED from the other side: the
// regression suite fails any catalog row that states `attacks_base` - which
// is what makes a row a fighting style - under a name this test does not
// recognise. So a style imported as "H2H: Ninjitsu" fails a required check
// rather than stacking. Name it `Hand to Hand: <style>`.
//
// THE PRICE is the class's, and it is data: `skills.hand_to_hand`.
//
//   hand_to_hand: { costs: { expert: 1, martial_arts: 2, assassin: 2 }, conditions: { assassin: "evil alignment" } }
//
// Costs are in related-skill picks and are keyed by styleKey() - the name after
// "Hand to Hand: ", lower-cased - because the frontmatter parser keeps the
// quotes on a quoted KEY. Three readings, and the difference matters:
//
//   no block at all      the class says nothing. Any style, one pick, as ever.
//   a style in `costs`   offered at that price. 0 is a real price - the
//                        Palladin changes to Assassin "at no cost".
//   a style NOT in it    not offered. The book lists what may be bought, and
//                        "Basic ONLY. No upgrade at any price" is `costs: {}`.
//
// A cost of N is the pick that takes the style plus N-1 more that buy nothing
// else, so the rest of the app keeps counting rows: handToHandSurcharge() is
// that N-1, and every allowance check adds it.

const HAND_TO_HAND = /^hand to hand\b/i;

/** Is this skill name a Hand to Hand style? */
export const isHandToHand = (name) => HAND_TO_HAND.test(String(name || '').trim());

// A skill the PLAYER spent a pick on, as against one the class handed over.
// `occ` and `program` rows are grants; a row with no type is treated as one
// too, which is the safe side - it can be replaced and never does the
// replacing.
const isChosen = (row) => row?.type === 'related' || row?.type === 'secondary';

/**
 * Reduce a skill list to one Hand to Hand style.
 *
 * WHICH ONE SURVIVES: a style the player chose beats one the class granted,
 * and otherwise the later row wins. Both halves are the same idea - the most
 * deliberate, most recent decision stands. Every caller appends new skills to
 * the end of the list, so "a pick just made replaces what was held" needs no
 * special case here. It is also what the Navy Seaman's SEAL specialties ask
 * for in so many words - "granted FREE by this specialty, replacing the
 * class's Hand to Hand: Basic" - because an MOS's skills are appended.
 *
 * Deliberately NOT a ranking. Basic < Expert < Martial Arts is true, but
 * Assassin against Commando is an argument, and a player downgrading on
 * purpose is allowed to. The confirm dialog is where that is asked.
 *
 * Returns the list untouched (same array) when there is nothing to do, so a
 * caller can apply it unconditionally and compare by identity.
 *
 * A NAMED MARTIAL ART FORM IS A STYLE TOO. `forms` is the character's
 * `martial_arts` list (migration 099; Ninjas & Superspies p47-55). A character
 * holding a form fights with it, so every Hand to Hand row is dropped and
 * `kept` is null: a skill and a form are never both held, and their schedules
 * never stack (js/combine.js bonusesFromSkills reads the form alone). The
 * form wins because studying one is the deliberate choice its class is built
 * around; a class that teaches no form (an Agent's) keeps its Hand to Hand
 * skill. Omitted or empty, nothing changes.
 */
export function oneHandToHand(rows, forms = null) {
  const list = Array.isArray(rows) ? rows : [];
  const styles = list.filter((r) => isHandToHand(r?.name));
  if (holdsForm(forms) && styles.length) {
    return { skills: list.filter((r) => !isHandToHand(r?.name)), kept: null, dropped: styles };
  }
  if (styles.length < 2) return { skills: list, kept: styles[0] || null, dropped: [] };
  const chosen = styles.filter(isChosen);
  const kept = (chosen.length ? chosen : styles).at(-1);
  return {
    skills: list.filter((r) => r === kept || !isHandToHand(r?.name)),
    kept,
    dropped: styles.filter((r) => r !== kept),
  };
}

/** Does a `martial_arts` list (migration 099) name at least one form? */
export const holdsForm = (forms) => Array.isArray(forms)
  && forms.some((f) => f && typeof f.name === 'string' && f.name.trim() !== '');

/** "Hand to Hand: Martial Arts" -> "martial_arts", the key a class prices it under. */
export const styleKey = (name) => String(name || '').trim()
  .replace(/^hand to hand\s*:?\s*/i, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');

/**
 * What a class charges for a style, in related-skill picks.
 *
 *   undefined  the class has no `hand_to_hand` block - it states no price
 *   null       the class has one and does not offer this style
 *   a number   the price, 0 included
 *
 * `atCreation: false` is the sheet and the level-up endpoints asking: a class
 * whose book allows the change "only when the character is being initially
 * created" offers nothing afterwards.
 */
export function handToHandCost(cls, name, { atCreation = true } = {}) {
  const block = cls?.skills?.hand_to_hand;
  if (!block || typeof block !== 'object') return undefined;
  if (!atCreation && block.creation_only) return null;
  const cost = block.costs?.[styleKey(name)];
  return Number.isFinite(cost) && cost >= 0 ? cost : null;
}

/** The book's condition on a style, as words - "evil alignment" - or ''. */
export const handToHandCondition = (cls, name) =>
  String(cls?.skills?.hand_to_hand?.conditions?.[styleKey(name)] || '');

/**
 * What a list of skills costs BEYOND one pick per row: for each chosen style,
 * its price minus the row it occupies. Negative for a free change, which hands
 * the row's pick back. Zero for a class that states no price, and zero for a
 * style it does not offer - "not offered" is a different finding from
 * "underpaid", and charging for it would report both.
 */
export function handToHandSurcharge(cls, rows, opts) {
  let extra = 0;
  for (const r of rows || []) {
    if (!isChosen(r) || !isHandToHand(r?.name)) continue;
    const cost = handToHandCost(cls, r.name, opts);
    if (typeof cost === 'number') extra += cost - 1;
  }
  return extra;
}

/** "free" / "1 related skill pick" / "3 related skill picks". */
export const costLabel = (cost) => (cost === 0 ? 'free'
  : `${cost} related skill pick${cost === 1 ? '' : 's'}`);

/**
 * What to ask before a replacement. `held` is the style being given up and
 * `granted` says whether the class supplied it - the player should know they
 * are trading away something they were given, not something they picked a
 * moment ago. The price and the book's condition ride along when the class
 * states them: a confirm is the last point at which "three picks" is news.
 */
export function replacePrompt(held, taking, granted, { cost, condition } = {}) {
  const priced = typeof cost === 'number';
  return `This character already has ${held}${granted ? ', granted by the class' : ''}.\n\n`
    + 'A character trains in one Hand to Hand style, so taking '
    + `${taking} REPLACES ${held} rather than adding to it.\n\n`
    + (priced ? `This class's price for ${taking}: ${costLabel(cost)}.\n` : '')
    + (condition ? `The book's condition: ${condition}.\n` : '')
    + (priced || condition ? '\n' : '')
    + `Replace ${held} with ${taking}?`;
}

/**
 * May this row of the wizard's Skills step be ticked, and if not, why not.
 *
 * Asked of EVERY row of a pick list, not only the styles: a full list blocks a
 * plain skill by the same arithmetic that makes a style too dear, and stating
 * it once is the point. The caller says where the row stands -
 *
 *   kind  the list it is on, 'related' or 'secondary'
 *   on    it is ticked already. A ticked row is never blocked: it can always
 *         be un-ticked.
 *   held  the character has it by another route
 *   left  picks left to spend if this row were ticked - the allowance less
 *         every OTHER row's pick and surcharge, less nothing for a style this
 *         one would replace on the same list. The caller's sum, because which
 *         style stands is the wizard's state and not this file's.
 *
 * THE CLASS'S PRICE decides the rest. `undefined` is a class that states none,
 * and the style costs the one pick it occupies, as every skill does. `null` is
 * a class that lists what it sells and does not list this. A number is charged
 * against RELATED picks - which is why a priced class does not sell styles from
 * the secondary list at all: the book says "at the cost of two O.C.C. Related
 * Skills", and a secondary pick is not one.
 *
 * `reason` is the FIRST of these that holds, in the order the row explains
 * itself, or '':
 *
 *   'held'         already on the character
 *   'wrong_list'   a style on the secondary list of a class that prices styles.
 *                  The one reason a row that is NOT blocked can carry: a style
 *                  ticked there keeps the sentence and can still be un-ticked.
 *   'not_offered'  the class has a price list and this style is not on it
 *   'too_dear'     the price is more than the picks left
 *   'full'         no pick left, for a row at the ordinary price of one
 *
 * At creation only. The sheet and the two level-up endpoints refuse in words
 * of their own, and are not callers.
 */
export function handToHandBlock(cls, name, { kind = 'related', on = false, held = false, left = Infinity } = {}) {
  const style = isHandToHand(name);
  const price = style ? handToHandCost(cls, name) : undefined;
  const priced = typeof price === 'number';
  const wrongList = style && price !== undefined && kind !== 'related';
  const notOffered = style && price === null && !on;
  const tooDear = !on && priced && price > left;
  const full = !on && !priced && left < 1;
  return {
    blocked: !!(held || full || tooDear || notOffered || (wrongList && !on)),
    reason: held ? 'held' : wrongList ? 'wrong_list' : notOffered ? 'not_offered'
      : tooDear ? 'too_dear' : full ? 'full' : '',
    price,
    condition: style ? handToHandCondition(cls, name) : '',
  };
}

// WHAT A CHARACTER WITH NO STYLE FIGHTS AT, for a game whose book prints it.
//
// Most games say nothing, and a character with no style keeps derive.js's
// base of two attacks. Dead Reign prints a schedule of its own (p.176,
// "Characters with No Hand to Hand Combat Skill"): one attack and two
// non-combat melee actions at level 1, +1 attack, +1 to dodge and +1 action at
// 3, +2 actions at 6, +1 attack and +1 action at 9 - three attacks and six
// actions, "That's it." A non-combat action is anything but fighting:
// driving, locking a door, hiding, helping others.
//
// Splicers prints the same schedule (p.214). Keyed by the class's `system`,
// so another game that prints one adds an entry here. Each entry is cumulative from the level it names, in the same
// shape as a style's `level_bonuses`; `attacks_base` states the number the
// way a style's does, and `non_combat_actions` is a combat key of its own that
// the sheet prints only when it is there. Read by bonusesFromSkills
// (js/combine.js), only when the character holds no Hand to Hand style.
// Taken 2026-12-20: the schedule lives in code; not taken: a catalog skill row
// named "No Hand to Hand".
const NO_STYLE_SCHEDULE = {
  'dead-reign': [
    { level: 1, combat: { attacks_base: 1, non_combat_actions: 2 } },
    { level: 3, combat: { attacks_base: 1, dodge: 1, non_combat_actions: 1 } },
    { level: 6, combat: { non_combat_actions: 2 } },
    { level: 9, combat: { attacks_base: 1, non_combat_actions: 1 } },
  ],
  // Splicers p.214 prints the same table word for word. Its p.210 prose gives
  // the extra attacks at "levels 1, 6, and 12" instead; the table wins (taken
  // 2026-12-20; not taken: the p.210 prose).
  splicers: [
    { level: 1, combat: { attacks_base: 1, non_combat_actions: 2 } },
    { level: 3, combat: { attacks_base: 1, dodge: 1, non_combat_actions: 1 } },
    { level: 6, combat: { non_combat_actions: 2 } },
    { level: 9, combat: { attacks_base: 1, non_combat_actions: 1 } },
  ],
};

// A game whose book starts a NON-PLAYER character at another number than a
// player's: `kind` 'npc' (migration 070) reads this table. Beyond the
// Supernatural p.46 gives every player character two attacks, which is
// derive.js's own base and needs no entry, and a non-player character one.
const NPC_NO_STYLE_SCHEDULE = {
  'beyond-the-supernatural': [
    { level: 1, combat: { attacks_base: 1 } },
  ],
};

/**
 * The combat block a character of `system` with no style has at `level`, or
 * null for a system that prints no schedule. `attacks_base` is the running
 * total, so it states the number as a style's does. A missing level reads as 1.
 * `kind` is the characters row's; only 'npc' changes anything.
 */
export function noStyleBonuses(system, level, kind = null) {
  const own = (table) => (Object.hasOwn(table, system ?? '') ? table[system] : null);
  const schedule = (kind === 'npc' && own(NPC_NO_STYLE_SCHEDULE)) || own(NO_STYLE_SCHEDULE);
  if (!schedule) return null;
  const lvl = Number.isFinite(Number(level)) && Number(level) >= 1 ? Number(level) : 1;
  const combat = {};
  for (const step of schedule) {
    if (step.level > lvl) continue;
    for (const [k, v] of Object.entries(step.combat)) combat[k] = (combat[k] || 0) + v;
  }
  return { combat };
}

/**
 * The line the sheet prints under the combat numbers for a game whose book
 * gives a base number of attacks AND prints two attacks at level 1 of its Hand
 * to Hand tables; '' for every other game. The table restates the base (Nate,
 * 2026-12-20; not taken: stacking them, four attacks at level 1).
 */
export function baseAttacksNote(system, kind = null) {
  if (system !== 'beyond-the-supernatural') return '';
  return kind === 'npc'
    ? 'A non-player character\'s one base attack does not stack with the Hand to Hand table (BTS p.46)'
    : 'Two base attacks do not stack with the Hand to Hand table (BTS p.46)';
}

globalThis.handToHand = { isHandToHand, oneHandToHand, holdsForm, replacePrompt, styleKey,
  handToHandCost, handToHandCondition, handToHandSurcharge, costLabel, handToHandBlock,
  noStyleBonuses, baseAttacksNote };
