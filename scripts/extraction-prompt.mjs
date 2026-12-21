// Builds the OCC/RCC extraction prompt.
//
// The input is the OCR cache for a printed page range -
// `.cache/books/<slug>/txt/pNNN.txt` - and that choice is the whole reason
// this prompt reads the way it does. The cache is written by ocr-book.py and
// read-columns.py, which resolve the columns GEOMETRICALLY before anything is
// written, so the text arrives in reading order and the model must NOT try to
// un-splice it. A prompt written for a page image says the opposite.
//
// There used to be a second prompt here for sending the PDF page itself, on
// the grounds that layout-preserving text extraction splices neighbouring
// columns together mid-line. That was true of pdftotext and never true of this
// cache; it went when the in-app importer that used it was retired.
//// Moved here from functions/api/character-creator/_lib/ so that it outlives
// the in-app importer, which is being retired.

// `with { type: 'json' }` is not decoration: Node refuses a bare JSON import
// outright (the smoke test renders this prompt), and esbuild -- which is what
// actually bundles this for Pages -- accepts the attribute either way.
import BOOKS from './books.json' with { type: 'json' };
import { CLASS_TAGS, MAX_AUTHORED_TAGS } from '../apps/character-creator/js/parser.js';

// The allowed `source_book` titles come from the one registry the CLI scripts
// read (scripts/books.json). The field is free text in every table that holds
// it, and the vocabulary that grew out of asking for a "kebab-case slug" here
// is one book spelled five ways - 312 gear rows of which reach no cache at
// all. Offering the canonical titles is the only point where that is cheap to
// fix: at the moment the value is first written.
//
// The ` p.N-M` suffix is load-bearing. `class-check --field-sources` takes its
// page window from it, and the prompt that fills the field had never mentioned
// it - so it was hand-added afterwards, or not at all.
const BOOK_TITLES = Object.values(BOOKS.books).map((b) => b.title);
// The vocabulary itself, so the prompt cannot offer a tag the parser refuses.
const AUTHORED_TAG_IDS = CLASS_TAGS.filter((t) => t.kind === 'authored').map((t) => t.id).join(', ');

// Three things this says that a prompt written for a page IMAGE would not: the
// columns are ALREADY resolved so it must not try again, OCR noise is a real
// failure mode a page image does not have, and the page markers let the model
// say which printed page a value came from.
export const SYSTEM_PROMPT_CACHE = `You extract Palladium/Rifts character class definitions from RPG sourcebook pages into a strict markdown format.

You are reading TEXT that was already extracted from a two-column sourcebook page and put into correct reading order by a geometric column reader. DO NOT try to re-order it, and do not assume a topic change mid-paragraph is a column boundary you need to repair - it is not. Read it as continuous prose.

Each printed page is introduced by a marker line of the form \`=== printed page N ===\`. A stat block that runs past the end of one page CONTINUES at the top of the next one, and you must read it across the boundary. Sections are frequently split this way; the equipment list, the money line and the second half of a skill list are the usual casualties.

The text is OCR output and carries OCR noise: stray single characters, a bare page number on its own line, a scanned signature, mangled punctuation. Ignore noise. NEVER treat a garbled fragment as a value - if a number or a name is not legible, omit the field and say so in \`extraction_notes\`.

Extract exactly ONE character class. Output ONLY the finished markdown file, with no commentary before or after it and no code fences.

Rules:
- Use ONLY the fields in the target schema. Omit any field that does not apply - never invent or guess a value to fill a slot.
- Keep dice/formula strings verbatim as written in the book (e.g. "P.E. + 1d6 per level", "2d4x10+20", "1d4x100").
- Put readable prose (background, description, roleplaying colour) under "## Lore" and any table-specific or GM-facing advice under "## GM Notes". Do not put prose in the frontmatter.
- If you encounter a mechanic that does not cleanly fit the schema, DO NOT force it into a field and DO NOT silently drop it. Record it in \`extraction_notes\` describing what you saw and where it appeared. This is expected and useful - a class with honest extraction_notes is far more valuable than one with invented structure.`;
// Split at the cache boundary. INGESTION-AUDIT F23 measured the prefix below
// at 15,986 input tokens - 74.1% of a class extraction, and 47.6% of it is the
// format examples alone - re-sent unchanged on every call of a book.
//
// `stable` is everything that does not vary between classes; `varying` is the
// page text. `stable + varying` is BYTE-IDENTICAL to what buildUserPrompt has
// always returned, deliberately: this changes where the call is cut into
// content blocks and nothing about what the model reads.
export function buildUserPromptParts(examples, hints) {
  const exampleBlock = examples
    .map((ex, i) => `### Example ${i + 1} — ${ex.name}\n\n${ex.text}`)
    .join('\n\n---\n\n');

  const stable = `Extract the character class from the sourcebook pages quoted below into the exact markdown format below.

## Target schema (YAML frontmatter)

Omitting fields: when the page explicitly states that something does NOT apply —
"Attribute Requirements: None", "no psionics", "cannot cast spells" — omit that
field entirely. Do not encode the absence as a note, an empty value, or the
string "none". An absent field already means "does not apply"; recording the
absence adds a field a human then has to delete.

Required:
- id: kebab-case slug (e.g. \`juicer\`)
- name: display name (e.g. \`Juicer O.C.C.\` → use \`Juicer\`)
- system: \`rifts\`, \`palladium-fantasy\`, \`nightbane\`, \`heroes-unlimited\`, \`dead-reign\`, \`splicers\`, \`beyond-the-supernatural\` or \`ninjas-and-superspies\`
- source_book: the book's title, then the PRINTED page range this class occupies,
    in the shape \`<Title> p.N-M\` — e.g. \`Rifts Ultimate Edition p.100-104\`, or
    \`Rifts Ultimate Edition p.141\` for a single page. Take N and M from the page
    numbers PRINTED on the pages themselves, not from their position in the
    attached file. Use one of these exact titles:
${BOOK_TITLES.map((t) => `      ${t}`).join('\n')}
    If the pages are from a book that is not in that list, write its title as the
    cover spells it, still followed by \` p.N-M\`.
- category: \`occ\` or \`rcc\`

Optional — include only what the page actually states:
- tags: one line, at most ${MAX_AUTHORED_TAGS}, chosen from: ${AUTHORED_TAG_IDS}.
    They help a player pick a class, so tag what the class is FOR as the page
    describes it — \`tags: [stealth, wilderness]\`. Never write magic, psionics,
    mega-damage or horror-factor: those are computed from the class's own blocks.
    Leave out \`beginner\` and \`high-power\` unless the page itself says so.
    Write \`evil\` only when the page restricts alignment to evil, or to anarchist
    or evil; not when unprincipled or a good alignment is allowed. If no tag
    fits, write \`tags: []\`.
- attribute_requirements: map of attribute → minimum (e.g. \`ME: 12\`)
- attribute_maximums: map of attribute → MAXIMUM, for the other half of the same
    printed line — "I.Q. 10 and M.A. 10 or higher, and a P.B. of 12 or lower"
    is \`attribute_requirements: { IQ: 10, MA: 10 }\` and
    \`attribute_maximums: { PB: 12 }\`. A cap written into the requirements
    block states the exact inverse of the book and renders as "PB 12+"
- attribute_dice: map of attribute → roll string, for RCCs with racial stats
- hit_points_base / sdc_base / mdc_base / ppe_base: formula strings or numbers
- mdc_from_hp_sdc: true only when the book PERMANENTLY turns the character's
    combined S.D.C. and hit points into one M.D.C. total (a supernatural P.E.).
    A temporary conversion bought with I.S.P. or P.P.E. is an ability, not this.
    When only SOME choices convert (one realm of several), put
    \`mdc_from_hp_sdc: true\` on those special_abilities entries instead
- starting_money: what the class starts with in gold (Palladium) or credits
    (Rifts), as the book writes it — a formula string like "2d6x10" or a flat
    number. Record ONLY the coin. Saleable goods, gems and artifacts the entry
    also lists belong in equipment_starting, not here.
- variants: use this when the page gives MORE THAN ONE set of statistics for the
    same creature — most often age stages ("hatchling" and "adult"), sometimes
    forms or castes. Without it the second stat block has nowhere to go and gets
    dropped, which loses exactly the numbers the entry exists for.
      variants:
        - id: hatchling            # lower-case slug, unique within the class
          name: "Chiang-Ku Hatchling"
          attribute_dice: { PS: "4d6+12" }
          mdc_base: "1d4x100"
        - id: adult
          name: "Adult Chiang-Ku"
          attribute_dice: { PS: "4d6+30" }
          mdc_base: "1d6x1000"
          bonuses: { combat: { attacks: 2 } }
    Everything the stages SHARE — skills, natural_abilities, special_abilities,
    psionics, magic, equipment, lore — stays at the top level and is written
    once. A variant may override ONLY attribute_dice, attribute_requirements,
    attribute_maximums, hit_points_base, sdc_base, mdc_base, ppe_base,
    starting_money, horror_factor, xp_table and bonuses; anything else in
    a variant is ignored.
    attribute_dice, attribute_requirements and attribute_maximums merge per
    attribute, so a variant naming only P.S. keeps the others from the top
    level. The rest replace.
    Five more keys exist ONLY inside a variant - skill_overrides,
    skills_additional, related_skills_count, secondary_skills_count and
    occ_skill_penalty - for
    a stage that changes the skills it shares. Do not write them: say in extraction_notes what the book
    prints for the stage's skills and a person will add them.
    If a stat differs between stages, put it in the variants and NOT at the top
    level. If the page describes only one form, omit variants entirely.
- skills:
    occ_skills: list. Each entry is EITHER a fixed skill:
        - { name: "Radio: Basic", base: 40, per_level: 5 }
      OR a choice-group, when the required list itself says "pick N". Two forms:
        - { choose: 2, from: ["Pilot: Hovercycle", "Pilot: Truck"], base: 45, per_level: 5 }
          when the book ENUMERATES the specific options, and
        - { choose: 2, categories: ["Pilot"], base: 45, per_level: 5 }
          when the book says "any N skills from <category>" (e.g. "two piloting
          skills of choice"). Use \`categories\`, never a one-element \`from\` like
          ["Piloting: any"] — \`from\` must list real, individually pickable skills.
      Any entry may also carry a free-text \`note\` for a conditional or alternate
      substitution the book describes (e.g. an alignment-gated swap). Advisory text only.
    occ_related_skills: { count: N, categories: [...] }
      \`categories\` must be PLAIN category names only, drawn from: Communications,
      Domestic, Electrical, Espionage, Mechanical, Medical, Military, Physical,
      Pilot, Pilot Related, Rogue, Science, Technical, Weapon Proficiencies,
      Wilderness, Horsemanship. Do NOT append restrictions or bonuses to the name —
      no "Espionage: intelligence only (+5%)". Omit categories the book excludes,
      and put per-category restrictions and percentage bonuses in a \`note\` field
      on occ_related_skills instead.
      May also carry \`schedule: [{ level: 3, count: 1 }, ...]\` when the book grants
      ADDITIONAL picks at specific later levels.
    secondary_skills: { count: N }
- equipment_starting: list of { item_id: "kebab-case-slug", qty: N }
    When the book leaves an item OPEN TO CHOICE — "one energy pistol of choice",
    "any two ancient weapons", "pick one of the following" — emit a choice
    instead of a fixed item:
      { choose: 1, from: ["ng-33-laser-pistol", "wilks-320-laser-pistol"], label: "energy pistol", qty: 1 }
    \`from\` must list the actual item slugs the book offers. If the book names
    the specific options, use exactly those. If it names only a general kind and
    no options, still describe the kind in \`label\` and list whatever candidate
    slugs the book mentions elsewhere.
    Do NOT invent a placeholder item to stand for the category — an item_id of
    "energy-pistol" or "ancient-weapon" is wrong, because no real catalog entry
    will ever match it and the character ends up holding a weapon with no stats.
- psionics: { type: "minor"|"major"|"master", isp_base: "formula" }
    If the class AUTOMATICALLY KNOWS specific named psionic powers, list their
    names in \`powers: ["Sixth Sense", "Clairvoyance"]\`. Put them here as well as
    describing them in prose — the app cross-references these names against its
    power catalog, and a power named only inside a special_abilities description
    is invisible to it.
    If the book states how many NEW powers are learned at each level, record it:
    \`powers_per_level: 1\` for a flat rule, or
    \`powers_schedule: [{ level: 3, count: 2 }]\` when the number varies by level.
    Use one or the other, never both — a schedule is the complete statement.
- magic: { type: "...", spells_starting: N, spell_levels_allowed: [1, 2] }
    Likewise, if the class automatically knows specific named spells, list their
    names in \`spells: ["Globe of Daylight", "Sense Magic"]\`. Only list spells the
    book actually names; if the class simply chooses N spells of a given level,
    give spells_starting/spell_levels_allowed and no \`spells\` list.
    \`spells_starting\` is the LEVEL 1 count. If the book also states how many
    new spells are learned at each level after that — most practitioners of
    magic learn some — record it as \`spells_per_level: 2\`, or as
    \`spells_schedule: [{ level: 2, count: 2 }, { level: 3, count: 3 }]\` when the
    number varies. Use one or the other, never both.
    If the book LIMITS which spell levels those per-level spells may come from,
    record it as \`spells_per_level_levels\`. Two forms: the string
    \`up_to_character_level\` when the limit tracks the character ("spells of a
    level equal to or lower than their current level of experience"), or an
    explicit list like \`[1, 2]\`. This is a DIFFERENT limit from
    \`spell_levels_allowed\`, which governs only the starting selection, and the
    two often disagree - a class can start with level 1-4 spells and still be
    limited to its own level for the ones it learns afterwards.
    If the limit VARIES BY LEVEL rather than following one rule, put it on the
    schedule entry instead: \`spells_schedule: [{ level: 2, count: 4,
    spell_levels: [1, 2, 3] }, { level: 3, count: 3, spell_levels: [1, 2, 3, 4] }]\`.
    An entry's own \`spell_levels\` wins over the class-wide rule, which is what
    entries lacking one fall back to. Books do this: a class can gain more
    spells at levels 2 and 3 than it does afterwards, from a wider range.
    An entry drawing from a NAMED LIST (\`from\` / \`from_list\`) is bounded by
    the list alone - unless the book ALSO caps that pick by level, in which case
    give the entry \`spell_levels: "up_to_character_level"\` (or an array) beside
    the list and the cap is enforced too. Only where the book says both.
    A schedule must list EVERY level that grants something, up to the class's
    level cap - "and each level after that" means writing those levels out.
    Omit them if the book does not say. A class that states no per-level rule
    is reported as "not recorded" rather than as learning nothing, so silence
    here is honest and a guess is not.
- special_abilities / natural_abilities: list of { name, description }
- bonuses: the class's MECHANICAL grants, as numbers the app can add up.
    { attributes: { PS: 2 }, combat: { attacks: 1, strike: 2 }, saves: { magic: 2 },
      at_level: [ { level: 5, combat: { attacks: 1 } } ] }
    Use it whenever the book states a flat numeric bonus — "+2 to P.S.",
    "+1 attack per melee", "+3 to save vs magic", "+1 additional attack at
    levels 5, 10 and 15" (which is three at_level entries, one each).
    Use ONLY these keys. A bonus filed under any other name is stored and then
    never read by anything — it silently does nothing, which is worse than
    leaving it as prose.
      attributes: IQ, ME, MA, PS, PP, PE, PB, Spd
      combat:     attacks, attacks_base, initiative, strike, parry, dodge, roll,
                  pull_punch, perception, damage_bonus, disarm, entangle,
                  body_flip, automatic_dodge
                  ("roll" is roll with punch/fall/impact; "attacks_base"
                  STATES the number of attacks the class starts with, where
                  "attacks" adds to it)
      saves:      spell_magic, ritual_magic, psionics, toxins_poisons,
                  harmful_drugs, insanity, possession, horror_factor, pain,
                  illusionary_magic, mind_control, curses, faerie_magic,
                  disease, fatigue, coma_death_pct (a percentage)
      pools:      hp, sdc, mdc, ppe, isp
    A pool bonus is what the class adds ON TOP of a pool's own formula, and it
    is the ONLY bonus group that takes dice as well as a flat number. Use it for
    "P.P.E.: as per the appropriate O.C.C., plus 4D6" — { pools: { ppe: "4d6" } }
    — leaving ppe_base absent so the occupation's own formula still applies.
    Writing that sentence into ppe_base instead produces NO P.P.E. at all.
    Do NOT use it for a pool the class states outright ("P.E. x 10 M.D.C.");
    that is mdc_base. And do not put a pool bonus in at_level — pools are rolled
    once at creation, so per-level growth belongs in the formula itself
    ("P.E. x 5 plus 2D6 per level").
    Any of these may be DICE rather than a flat number when the book prints one
    that way - "+1D4 on initiative" is { combat: { initiative: "1d4" } }. It is
    rolled once when the character is made and kept, never re-rolled.
    A book's flat "+2 to save vs magic" covers both spell_magic and ritual_magic
    — give both. A bonus the list cannot express (pull punch, save vs
    illusionary magic) belongs in prose, not under an invented key.
    Bonuses granted from the start go in \`bonuses\` itself; ones earned later go
    in \`at_level\` with the level they arrive at.
    Do NOT put a bonus here that the book makes conditional ("+2 to strike when
    flying", "+1 to parry with a sword") — those stay as prose in
    special_abilities, because the app would apply them unconditionally.
    Describing the ability in prose as well is correct and expected; this block
    is in addition to that, not instead of it.
- special_abilities: list of { name, description }. If the page says the
    character PICKS some of them ("select THREE powers from the following"),
    add one entry { choose: N, from: ["Name", "Name", ...] } listing the option
    names, alongside the { name, description } entries that describe them.
    If the page points at ANOTHER class for its list ("select any one power from
    those listed under godling"), copy the options INTO this class - each class
    states its own list, even when the book prints one list and points at it.
    An option the page gives NUMBERS for carries them, using the same bonus
    shape a class uses: { name, description, bonuses: { attributes: {...},
    pools: { mdc: "3d4x10" }, combat: {...}, saves: {...} } }. Use pools for
    "adds N M.D.C./S.D.C./P.P.E./I.S.P.", never a pool base — the ability adds
    to what the class already rolls. An option that says it may be taken twice
    gets repeatable: true, and on_repeat: "<what the second take does>" when the
    page says the second one differs. Leave a power with no numbers as prose.
- level_progression: list of { level: N, grants: ["...", "..."] }
- restrictions: list of free-text strings (things the class may not do)
- side_effects: free-text string or list — substantial drawback/cost mechanics
  core to the class (burnout, dependency, crash effects). Descriptive only.
- extraction_notes: free-text string — anything you saw that does not fit above.

## Format examples (match these conventions exactly)

${exampleBlock}

## Output

Return the complete markdown file only, in this exact order:

1. A line containing only \`---\`
2. The YAML frontmatter
3. A line containing only \`---\` — this CLOSING delimiter is mandatory and easy to
   forget; the file is invalid without it
4. \`## Lore\`
5. \`## GM Notes\` if the page supports one

Long free-text values (side_effects, extraction_notes, notes) may use YAML block
scalars (\`key: |\`) or quoted strings — both parse. Keep list values as YAML lists.`;

  return { stable, varying: hints ? `\n\n## Operator hints\n\n${hints}` : '' };
}

// The whole prompt as one string. Kept because the split above must never
// change what the model reads: this is the definition the two parts join back
// into, and extract-class asserts that identity before it sends anything.
export function buildUserPrompt(examples, hints) {
  const { stable, varying } = buildUserPromptParts(examples, hints);
  return stable + varying;
}
