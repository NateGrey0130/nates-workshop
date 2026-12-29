// Every key a class's frontmatter may carry, stated once.
//
// Until 2026-10-10 this list lived in scripts/class-check-lib.mjs as
// KNOWN_KEYS, and the question "what does a race and an occupation do with
// this key" was answered nowhere: the merge in parser.js named the keys it
// had an opinion about and left the rest to a copy of the race. The two lists
// are one here - the keys, and CLASS_MERGE below them - so a key cannot be
// taught to the app without saying how it merges.
//
// THE PARSER DOES NOT CHECK A CLASS AGAINST THIS LIST, and that is deliberate.
// It stores whatever YAML it finds. `class-check` is what reports a key
// nothing reads (UNMODELLED), and the smoke suite fails a shipped class that
// has one; classes are written by data scripts, so those two are every door.
//
// It is still a LITERAL list, for the reason its old header gave: the
// question is not "does the parser touch it" but "does anything downstream
// act on it", and that answer is spread across parser.js, compose.js,
// derive.js, app.js and sheet.js. A key is added here in the change that
// teaches something to read it.
//
// No imports, on purpose: parser.js imports this, and so does a Node script.

// The games a class, a catalog row or a campaign may belong to. `system` is a
// class key with a closed set of values, and this is the set. The parser, the
// catalog editor's eleven select lists, the campaign endpoint and the skill
// cross-reference each typed it out. A NEW GAME ALSO NEEDS the SQLite CHECK
// constraints widened (db/schema.sql and a migration): this list does not
// reach those, and the app refuses a system the database does not accept.
export const GAME_SYSTEMS = [
  'rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited',
  'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies',
];

// The other games whose gear and creatures a character of one game sees, on
// top of its own. No row is retagged or copied: the books reuse Heroes
// Unlimited's and Nightbane's equipment and animals by name, and this list is
// how a Dead Reign, Beyond the Supernatural or Ninjas & Superspies character
// reaches them (Nate, 2026-12-20). Read by the gear list
// (functions/api/character-creator/items.js) and the G.M.'s creature picker
// (js/npc-sheets.js). Not by notable NPCs, powers or skills; a
// psionic power reaches a second game by its price row (js/psionic-costs.js).
// Not taken: `rifts` (M.D.C. scale; a handful of matches against thousands of
// rows) and `palladium-fantasy` (its prices are in gold). Splicers sees
// nothing extra. A game not named here sees only its own rows.
export const ALSO_SEES = {
  'dead-reign': ['heroes-unlimited', 'nightbane'],
  'beyond-the-supernatural': ['heroes-unlimited', 'nightbane'],
  'ninjas-and-superspies': ['heroes-unlimited', 'nightbane'],
};

// The systems whose rows a character of `system` sees: its own first, then
// ALSO_SEES. 'both' and NULL rows are the caller's to add, as before.
export function systemsSeenBy(system) {
  return [system, ...(Object.hasOwn(ALSO_SEES, system) ? ALSO_SEES[system] : [])];
}

// The games whose characters are offered their own gear and nothing else.
// Splicers is its own game, so a plague-bound character is not handed Rifts
// gear (Nate, 2026-12-20; not taken: tagging Splicers rifts). Only Splicers,
// because every other game mixes gear across books today and its list is left
// exactly as it was (sys-03 row 7; not taken: filtering every system).
export const CLOSED_GEAR_SYSTEMS = ['splicers'];

// Whether the wizard offers `item` (a gear row carrying `system` and `metal`)
// to a character of class `cls`, and whether the create endpoint accepts it as
// a pick. In a closed-gear game: its own rows, 'both' and NULL, and of those
// only the ones that are not metal - the Nanobot Plague attacks metal
// (Splicers pp.9-12) - unless the class is immune to it (`nanobot_immune:
// true`, the Technojacker, p.164). Any other game: every row, as before.
// Gear a class GRANTS in `equipment_starting` is not judged by this: the
// book gave it, so the caller lets it through (grantedGearSlugs).
export function gearOffered(item, cls) {
  const system = cls?.system;
  if (!CLOSED_GEAR_SYSTEMS.includes(system)) return true;
  const own = item?.system == null || item.system === system || item.system === 'both';
  return own && (!Number(item?.metal) || cls?.nanobot_immune === true);
}

// Every gear slug a class's `equipment_starting` names, fixed items and the
// options of a choice alike, lowercased, with a retired slug also followed
// through `redirects` (from_key -> to_slug, as /items returns it).
export function grantedGearSlugs(cls, redirects = {}) {
  const out = new Set();
  const add = (slug) => {
    if (typeof slug !== 'string' || !slug) return;
    const k = slug.toLowerCase();
    out.add(k);
    const to = redirects && Object.hasOwn(redirects, k) ? redirects[k] : null;
    if (to) out.add(String(to).toLowerCase());
  };
  for (const eq of cls?.equipment_starting || []) {
    add(eq?.item_id);
    for (const slug of eq?.from || []) add(slug);
  }
  return out;
}

// The games that have no psionics, and the games that have no magic, for
// every class in them. Dead Reign (p.187-188) and Splicers (pp.167-168) rule
// both out for the whole game, and the creator enforces it here rather than
// trusting each class to state `psionics_allowed: false` (Nate, 2026-12-20;
// not taken: the per-class key alone). A system named under `psionics` never
// rolls on the Random Psionics Table and is offered no psionic pick; one under
// `magic` is offered no spell pick, at creation or on a level-up, and the
// server refuses one submitted anyway. Read by `rollsForPsionics`
// (js/psionics.js), `startingGroups`, `startingPicksFor` and the per-level
// grants (js/leveling.js), the wizard's psionic picker and Race briefing
// (app.js). A game is added to a list by the plan that brings its ruling.
export const SYSTEMS_WITHOUT = {
  psionics: ['dead-reign', 'splicers'],
  magic: ['dead-reign', 'splicers'],
};

// Whether a class of `system` may have `kind` ('psionics' or 'magic') at all.
// A system no list names - or none at all - may.
export function systemAllows(system, kind) {
  return !(Object.hasOwn(SYSTEMS_WITHOUT, kind) && SYSTEMS_WITHOUT[kind].includes(system));
}

// What a game calls its two class slots, where it does not call them R.C.C.
// and O.C.C. Beyond the Supernatural's character is a Psychic Character Class
// over an education (BTS p.13, survey G2), held as Heroes Unlimited holds a
// Power Category and an Educational Level: the P.C.C. in the `rcc` slot, the
// education in the `occ` slot (ruling of 2026-12-20, taken on the
// recommendation; not taken: a third category value `pcc`). Each entry is
// [label, the browse list's note]. A game not named here keeps R.C.C. and
// O.C.C. Read by the wizard's class picker, Occupation step and review
// (app.js), the sheet's header (apps/character-sheet/sheet.js) and the G.M.'s
// NPC roller (js/npc-sheets.js).
export const CLASS_SLOT_LABELS = {
  'beyond-the-supernatural': {
    rcc: ['P.C.C.', 'psychic character classes'],
    occ: ['Educational Level', 'educations'],
  },
};
const DEFAULT_SLOT_LABELS = { rcc: ['R.C.C.', 'races'], occ: ['O.C.C.', 'occupations'] };

// The label of a class slot in a game. `fallback` is what a game with no
// labels of its own gets, so a caller that printed something else before
// (the raw category, or always "O.C.C.") keeps printing it there; left out,
// it is R.C.C. or O.C.C., or the category itself for one neither names.
export function classSlotLabel(system, category, fallback) {
  const own = Object.hasOwn(CLASS_SLOT_LABELS, system || '') ? CLASS_SLOT_LABELS[system] : null;
  if (own && Object.hasOwn(own, category || '')) return own[category][0];
  if (fallback !== undefined) return fallback;
  return Object.hasOwn(DEFAULT_SLOT_LABELS, category || '') ? DEFAULT_SLOT_LABELS[category][0] : category;
}

// The note beside a slot's group in the class browse list: 'races',
// 'occupations', or the game's own.
export function classSlotNote(system, category) {
  const own = Object.hasOwn(CLASS_SLOT_LABELS, system || '') ? CLASS_SLOT_LABELS[system] : null;
  if (own && Object.hasOwn(own, category || '')) return own[category][1];
  return Object.hasOwn(DEFAULT_SLOT_LABELS, category || '') ? DEFAULT_SLOT_LABELS[category][1] : 'other classes';
}

// The games whose core S.D.C. roll is asked of the CHARACTER and not read off a
// class. Beyond the Supernatural p.10: a military, police, detective or
// athletic occupation or background rolls 3D6, everyone else 2D6. The player
// answers on the wizard, and the answer is stored in the character's
// `bio.sdc_background` (ruling of 2026-12-20, taken on the recommendation; not
// taken: reading it out of the free-text occupation). `base` is the roll of
// every answer that is not one of `options`, no answer included. Read by
// js/compose.js, the wizard (app.js) and the sheet.
export const SDC_BACKGROUND_KEY = 'sdc_background';
export const SDC_BACKGROUNDS = {
  'beyond-the-supernatural': {
    base: '2D6', raised: '3D6',
    options: [['military', 'Military'], ['police', 'Police'], ['detective', 'Detective'],
      ['athletic', 'Athletic']],
    none: ['other', 'None of these'],
  },
};

export function sdcBackgroundsFor(system) {
  return Object.hasOwn(SDC_BACKGROUNDS, system || '') ? SDC_BACKGROUNDS[system] : null;
}

// The core S.D.C. formula of a character in such a game. `stated` is what the
// composed class carries. A raised background lifts a missing formula and the
// game's own `base`, which is what an Educational Level that is no military
// one states; the two military levels state 3D6 and keep it whatever is
// answered, because the schooling is itself a military background. Any other
// stated formula is the class's own and is left alone.
export function sdcForBackground(rule, answer, stated = null) {
  if (stated != null && stated !== rule.base) return stated;
  return rule.options.some(([id]) => id === answer) ? rule.raised : rule.base;
}

export const CLASS_KEYS = [
  'id', 'name', 'system', 'source_book', 'category',
  'attribute_requirements', 'attribute_maximums', 'attribute_dice',
  'hit_points_base', 'sdc_base', 'mdc_base', 'ppe_base',
  // Chi, a formula like ppe_base, where a class's book overrides its game's
  // default (leveling.js CHI_BY_SYSTEM; N&S p16, Mystic China printed 7).
  'chi_base',
  // The book's O.C.C. grouping for a class that prints no S.D.C. formula:
  // compose.js rolls 3D6 for true and 1D6 for false. Since 2026-09-25; it was
  // a map in compose.js before that.
  'men_of_arms',
  'starting_money', 'skills', 'equipment_starting', 'level_progression',
  'psionics', 'magic', 'bonuses', 'special_abilities', 'natural_abilities',
  'restrictions', 'side_effects', 'variants', 'extraction_notes',
  // A race with NO psychic potential. Fully modelled and always has been -
  // `rollsForPsionics()` in js/psionics.js skips the Random Psionics Table on
  // it, the wizard's Race briefing prints "no psychic potential", and the smoke
  // test pins both. It was missing from this list only because no published
  // class had used it: the first six that do are Palladium Fantasy races, and
  // they arrived reported as UNMODELLED. A false alarm here is worse than a
  // missing one, because the instruction attached to it is to delete the key or
  // change the app, and both would break a working field.
  'psionics_allowed',
  // A class's own experience chart, overriding the house-rule default.
  // `xpTableFor()` has honoured it since leveling.js was written, across six
  // call sites, and the smoke test pins the override - it was missing here only
  // because no published class had used one yet. Same false alarm
  // `psionics_allowed` gave, and worse than a missing entry for the same
  // reason: the instruction attached to UNMODELLED is to delete the key or
  // change the app, and both would break a working field.
  'xp_table',
  // Countable things a class hands out that are not pools - uses per day,
  // doses, charges. Drawn by the sheet through trackableRows()
  // (js/sheet-layout.js, apps/character-sheet/sheet.js) and documented in
  // class-import's frontmatter reference. Missing here only because no
  // published class used it until South America's Anti-Monster and Totem
  // Warrior (2026-09-25) - the same false alarm as the two keys above.
  'trackable_resources',
  // Which of the book's five groupings an O.C.C. belongs to, and which
  // occupations a race may take. Both are modelled and validated in
  // parser.js; a race's restrictions were free text and display-only until
  // the structured field landed beside them.
  'occ_group', 'occ_restrictions',
  // The mirror: which races may take an O.C.C. "none" is the human case,
  // because Rifts prints no Human R.C.C.
  'race_restrictions',
  // An O.C.C. whose book says the character stops being what it was - the
  // Cosmo-Knight's transformation. Read by combineClasses, which then takes the
  // occupation's pools and skills and the HIGHER of the two attribute dice.
  // BOOK-INGEST-AUDIT.md F11.
  'supersedes_race',
  // The narrow opt-in beside it: which of ppe_base and starting_money an O.C.C.
  // takes over from a race that states its own. Read by combineClasses.
  // BOOK-INGEST-AUDIT.md F111.
  'overrides_race',
  // The same two keys from the RACE's side: which occupation groups a race's
  // ppe_base or starting_money yields to. Read by combineClasses.
  // BOOK-INGEST-AUDIT.md F111, the Larhold part.
  'yields_to_occupation',
  // A race that keeps its own experience ladder in a pairing, where its book
  // says so. Read by combineClasses. BOOK-INGEST-AUDIT.md F122.
  'keeps_xp_table',
  // Which of a race's named occ_skills survive a pairing, where its book keeps
  // only a few - the Larhold's War Bison riding and W.P. Archery. Read by
  // combineClasses. BOOK-INGEST-AUDIT.md F114.
  'pairing_skills',
  // What a race takes off a paired occupation's related and secondary counts,
  // by a factor or a cap, for every occupation or the ones it names - the
  // N'mbyr Gorilla Man's halved picks. Read by combineClasses.
  // BOOK-INGEST-AUDIT.md F129.
  'pairing_counts',
  // A class whose own attacks stand and whose Hand to Hand style adds none -
  // the Pneuma-Biforms' "do not add the melee round attacks from the hand to
  // hand combat skill". Read by bonusesFromSkills, carried by combineClasses.
  'ignores_style_attacks',
  // A class whose BOOK defines it as another class - "create the character as
  // usual" for the Euro-Juicer, "Same as the Ley Line Walker" for the Rifter -
  // is stored as a full copy, because nothing here composes one class from
  // another. `copy_of: { class: "<id>", except: [<top-level keys>] }` records
  // the relationship so an invariant can assert the two still match.
  //
  // It IS read, which is why it belongs on this list: test/regression.mjs walks
  // every declared pair against a database rebuilt from the repo. Nothing at
  // RUNTIME reads it, and that is the posture BOOK-INGEST-AUDIT.md F25 asks for
  // - assert, do not model.
  //
  // It also has to be here rather than left to report as UNMODELLED: the smoke
  // suite FAILS a shipped class that reports an unmodelled key, so a
  // declaration added without this entry turns the suite red rather than
  // printing a note. F25 guessed the opposite and its outcome note corrects it.
  'copy_of',
  // A pick from the shared `totems` catalog (BOOK-INGEST-AUDIT.md F56). Read by
  // composeClass, which folds the chosen row's skills and bonuses in, and by
  // the wizard, the validator and the sheet.
  'totem',
  // A mega-damage creature whose S.D.C. and hit points become one M.D.C. total
  // (BOOK-INGEST-AUDIT F62). Read by js/leveling.js's convertsToMdc, which the
  // wizard's pool roll, the validator and the level-up proposal all call.
  'mdc_from_hp_sdc',
  // Heroes Unlimited's fifth power kind, granted by a Power Category in the
  // R.C.C. slot. Read by combineClasses and applyAbilities in js/parser.js,
  // startingGroups in js/leveling.js, the wizard's Powers step, the create
  // validator and the sheet.
  'super_abilities',
  // Nightbane Talents, the NINTH catalog (migration 063, BOOK-INGEST-AUDIT
  // F76). The only power here that costs something to HAVE as well as to USE,
  // which is why it is neither a spell nor a psionic power. Read by
  // combineClasses and applyAbilities in js/parser.js, startingGroups and
  // talentGrantsFor in js/leveling.js, the wizard's Powers step, the create
  // validator and the sheet.
  'talents',
  // A Horror Factor the character PROJECTS, as a number or as the phrase the
  // book prints. Modelled in js/parser.js - validated there, carried by
  // combineClasses, overridable by a variant - and rendered by sheet.js beside
  // the pools. NOT the save of the same name, which is a `bonuses.saves` key.
  // BOOK-INGEST-AUDIT F75.
  'horror_factor',
  // A second body the character changes into in play - the Nightbane's Morphus
  // (BOOK-INGEST-AUDIT F74, survey D5). Validated in js/parser.js, carried by
  // combineClasses, folded into numbers by js/second-form.js, stored on
  // `characters.second_form` (migration 069), levelled by js/leveling.js and
  // drawn by sheet.js behind its form toggle.
  'second_form',
  // Authored class tags - `tags: [stealth, wilderness]` - that the wizard's
  // Race and Occupation steps filter on and the guided quiz scores. The
  // vocabulary and its validation are CLASS_TAGS in js/parser.js.
  'tags',
  // A P.S. of another category than the ordinary chart - `strength: {
  // category: robot|supernatural, while: "In Host Armor" }` - for Splicers'
  // Robot and Supernatural P.S. (printed 171-172). Validated in js/parser.js,
  // carried race-first by combineClasses, read off its table by
  // derive.strengthCategory and printed by the sheet's Combat box.
  'strength',
  // How many martial art forms a class studies and from which forms (Ninjas &
  // Superspies p47-55; the `martial_art_forms` catalog, migration 098):
  // `martial_arts: { forms: 1|2, from, exclusive_allowed, secondary_from,
  // agent_only, extra_power_picks, form_level }`. Validated by
  // validateMartialArts in js/parser.js; a held form's numbers reach combat
  // through bonusesFromSkills and combatPerForm (js/combine.js). Ruling of
  // 2026-12-20: a class key over the catalog, not `special_abilities` choice
  // groups. `extra_power_picks` is read by js/martial-forms.js. `form_level`
  // freezes the class's forms at one level, worked once at creation and stored
  // on `characters.martial_arts[]` (js/combine.js classFormLevel).
  'martial_arts',
  // A Splicers class the Nanobot Plague does not attack - the Technojacker
  // (Splicers p.164) - and so may be offered metal gear. A flag, validated in
  // js/parser.js, carried by combineClasses and read by gearOffered above.
  'nanobot_immune',
  // A Splicer's constructs and the Bio-E each is built with (Splicers
  // pp.143-164): `bio_e_pools: [{ construct, dice, per_level, groups, count,
  // count_at }]`. Validated by validateBioEPools in js/parser.js, carried by
  // combineClasses (concat), rolled into `characters.bio_e` by rollBioE in
  // js/leveling.js. Plan sys-03 row 11; spending the pools is rows 12-13.
  'bio_e_pools',
  // A racial-slot class that takes no occupation at all - Beyond the
  // Supernatural's Arcanist and Parapsychologist, whose skills are fixed and
  // who take no education (BTS p.27). `takes_occ: false`; only false is
  // written. Validated in js/parser.js; read by needsOccupation and
  // occAllowedForRace there (so the create and NPC endpoints refuse a
  // pairing), the wizard's stepApplies (app.js), which skips the Occupation
  // step, and the G.M.'s NPC roller (js/npc-sheets.js).
  'takes_occ',
  // An Implant/Cyber Expense Account (Ninjas & Superspies p17, p49-55): money
  // that buys gear of category `cybernetics` and nothing else, at creation
  // and not after - `cybernetics: { account, max_items, kinds }`. Validated,
  // shown and refused by js/cyber-account.js (parser.js, the wizard's
  // Equipment step, the create validator); carried by combineClasses.
  'cybernetics',
  // What a character's P.P.E. buys at creation, and how much of it must stay
  // (BTS pp.50-74): `ppe_purchases: { keep: 8|half, options: [{ kind, name,
  // ppe, ... }] }`. Validated, priced, refused and applied by
  // js/ppe-purchases.js, for the parser and the create endpoint.
  'ppe_purchases',
];

// The constructs a Splicer grows: the `bio_e_items.constructs` values
// (migration 101) and the `construct` of a `bio_e_pools` entry and of a
// `characters.bio_e` one (migration 102).
export const BIO_E_CONSTRUCTS = [
  'host-armor', 'living-body-armor', 'wing-pack', 'war-mount', 'gorehound', 'biotic-body',
  'proto-host-armor',
];

// The book's eleven enhancement groups, `bio_e_items.grp` (migration 101,
// CHECKed there). A `bio_e_pools` entry's `groups` names the ones its
// construct may buy from.
export const BIO_E_GROUPS = [
  'sensory', 'defense', 'anatomical', 'limb', 'legs', 'flight', 'tail', 'melee', 'ranged',
  'light-cell', 'ranged-upgrade',
];

// The extra Bio-E a Host Armor's metabolism brings, added once to the pool's
// first roll when the metabolism is chosen (Splicers pp.72-76, each
// metabolism's "Bonus Bio-E Points"). Ruling of 2026-12-20, taken on the
// recommendation: a constant in code keyed by metabolism; not taken: a
// metabolism table.
export const METABOLISM_BIO_E = {
  carnivore: 40, herbivore: 20, lithovore: 20, omnivore: 30, parasitic: 40,
  photosynthetic: 15, thermosynthetic: 10, vampiric: 30,
};

// The bonus a metabolism brings, its name in any case ("Carnivore" or
// "carnivore"); 0 for none, or for one this map does not know.
export function metabolismBioE(metabolism) {
  const k = String(metabolism ?? '').trim().toLowerCase();
  return Object.hasOwn(METABOLISM_BIO_E, k) ? METABOLISM_BIO_E[k] : 0;
}

// The categories `strength.category` may name. derive.js holds each one's
// table (it is a classic script and cannot import this); smoke pins the two
// lists equal. Splicers prints no Augmented category, so there is none.
export const STRENGTH_CATEGORIES = ['robot', 'supernatural'];

// Produced by the parser from the body, never written by hand. A class that
// states one in its frontmatter is not refused for it - the body wins.
export const PRODUCED_KEYS = ['lore', 'gm_notes', 'sections'];

// The keys the app reads UNDER `skills`. The history of why each is here, and
// of the two easy to miss, is with unmodelledSkillKeys in
// scripts/class-check-lib.mjs.
export const SKILLS_KEYS = [
  'occ_skills', 'occ_related_skills', 'secondary_skills', 'skill_programs', 'mos',
  // js/hand-to-hand.js, parser.js, app.js, sheet.js, _lib/skill-picks.js - the
  // class's price list for changing or buying a Hand to Hand style.
  'hand_to_hand',
  // js/named-programs.js, parser.js, app.js, _lib/validate-character.js - the
  // named skill programs a class picks by kind (plan sys-04 row 16).
  'program_picks',
];

// WHAT A RACE AND AN OCCUPATION DO WITH EACH KEY when one character holds
// both. The merge in parser.js starts from a copy of the race, so a key
// it never mentions is the race's - which is the right answer for an id and
// was the wrong one for `trackable_resources` and `side_effects`, dropped from
// every paired occupation until 2026-10-10 because nobody had to decide.
//
// So every key decides, here. smoke.mjs fails on a key with no rule, and runs
// each plain rule against the merge itself, so a rule written here and not
// implemented there fails too.
//
//   race              the race's, always. The occupation's is not carried:
//                     either it describes the class rather than the character
//                     (id, tags, occ_group), or it is read off the raw class
//                     before the two are combined (men_of_arms, variants).
//   race-first        the race's where it states one, else the occupation's.
//                     Physiology: a dragon's hit points are a dragon's.
//                     The merge loops over these.
//   occupation-first  the occupation's where it states one, else the race's.
//   concat            both lists, the race's first. The merge loops.
//   flag              true if either side says so.
//   custom            its own code in the merge, with its reason there.
export const CLASS_MERGE = {
  id: 'race', system: 'race', source_book: 'race', category: 'race',
  // "<race> <occupation>".
  name: 'custom',
  attribute_dice: 'race-first', hit_points_base: 'race-first', sdc_base: 'race-first',
  mdc_base: 'race-first', ppe_base: 'race-first', chi_base: 'race-first', starting_money: 'race-first',
  horror_factor: 'race-first', second_form: 'race-first',
  // A P.S. category is the body's, like the Horror Factor: a Splicers pilot
  // states it in the occupation, which a race stating none lets through.
  strength: 'race-first',
  // The price list belongs with the `ppe_base` it is paid from.
  ppe_purchases: 'race-first',
  // The stricter of the two, key by key.
  attribute_requirements: 'custom', attribute_maximums: 'custom',
  // Read by compose.js off the occupation, then the race, before they combine.
  men_of_arms: 'race',
  // The lists union by name and the allowances are the occupation's.
  skills: 'custom',
  equipment_starting: 'concat', level_progression: 'concat', special_abilities: 'concat',
  natural_abilities: 'concat', restrictions: 'concat',
  // Each through its own merge function; bonuses sum.
  psionics: 'custom', magic: 'custom', super_abilities: 'custom', talents: 'custom', bonuses: 'custom',
  // Joined by `key`, the race's row winning a shared one.
  trackable_resources: 'custom',
  // One side keeps its own shape; two become a list.
  side_effects: 'custom',
  // Applied to each class before the two are combined.
  variants: 'race',
  extraction_notes: 'race', copy_of: 'race', tags: 'race',
  // False from the occupation closes it; nothing reopens it.
  psionics_allowed: 'custom',
  // The occupation's, unless the race keeps its own ladder.
  xp_table: 'custom',
  // Read off the raw classes: by the pickers, and by the merge from the side
  // that owns each.
  occ_group: 'race', occ_restrictions: 'race', race_restrictions: 'race',
  overrides_race: 'race', yields_to_occupation: 'race', keeps_xp_table: 'race',
  pairing_skills: 'race', pairing_counts: 'race', takes_occ: 'race',
  supersedes_race: 'flag', ignores_style_attacks: 'flag', mdc_from_hp_sdc: 'flag',
  // Either half immune is immune: a race or an occupation may state it.
  nanobot_immune: 'flag',
  totem: 'occupation-first',
  // The forms a character studies are taught: the occupation's, as a totem.
  martial_arts: 'occupation-first',
  // The agency pays the account, so it is the occupation's too.
  cybernetics: 'occupation-first',
  // A Splicer's constructs: either half may grow one, and a character holds
  // every construct both state, the race's first.
  bio_e_pools: 'concat',
  // The race's page is the character's; the occupation's body is its own page.
  lore: 'race', gm_notes: 'race', sections: 'race',
};

/** The keys that merge by one rule, in the order CLASS_MERGE states them. */
export function keysMergedBy(rule) {
  return Object.keys(CLASS_MERGE).filter((k) => CLASS_MERGE[k] === rule);
}

