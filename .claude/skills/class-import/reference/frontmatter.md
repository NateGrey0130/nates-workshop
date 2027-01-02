# Class frontmatter reference

**Contents:**

- Required
- Attributes and pools
- Tags — what the wizard's picker filters on
- Grouping and levelling — two keys the parser never asks for
- Skills
- Equipment
- What P.P.E. buys at creation — `ppe_purchases`
- Powers
- Bonuses — the numbers the sheet adds up
- Abilities
- Prose and display
- Trackable resources — what a player spends during play
- Variants — one creature, several stages
- A second body — `second_form`
- What a skill itself grants
- Body

The blocks worth explaining, with what reads each one. **This is not a complete
key list and must not be read as one** — the contract is `js/parser.js`,
`js/derive.js` and, for anything about levels, spells or psionic powers,
`js/leveling.js`. A key absent from this file may be fully modelled.

That distinction has cost mechanics twice. Both Phase World noro O.C.C.s shipped
without the mind-control save their book prints; two batches later the same
classes turned out to carry a psionic schedule that denied the psychic its Super
power at every level, stopped at level 3 where the book says *"third level and
beyond"*, and let the mystic warrior take eight Super powers where the book
grants two (`fix-noro-mind-control-saves.sql` #410,
`fix-noro-psionic-schedules.sql` #411). Each was preceded by an
`extraction_notes` line asserting the app could not express it. Nothing failed:
they parsed, validated, composed and passed 210 regression checks.

So `class-import`'s unmodelled-keys rule applies in **both** directions: grep
`js/` and `functions/` before writing either *"the app cannot express this"* or
*"this key does nothing"*. Believing a key is unmodelled costs a working field;
believing a key does not exist costs a mechanic, silently.

A key nothing downstream reads parses and is then ignored — `class-check`
reports it as `UNMODELLED`, from a hand-maintained list that has itself been
wrong twice.

The parser is a small hand-written YAML subset, not a full YAML implementation.
Inline maps and lists (`{ a: 1 }`, `[1, 2]`) work, and **each must close on the
line it opens on**, however long: one that runs on to the next line is a parse
ERROR. Long text may be a block under its key: `key: |` keeps the line breaks,
`key: >` folds them to spaces, and a body line that starts with `#` is dropped
as a comment. Anchors and tags are not read: `&x` and `!!str` stay in the value
as text.

## Required

```yaml
id: mystic                        # kebab-case slug, unique, never changes
name: Mystic
system: rifts                     # rifts | palladium-fantasy | nightbane
source_book: Rifts Ultimate Edition p.118-120
category: occ                     # occ | rcc
```

## Attributes and pools

An O.C.C. has attribute **minimums**; an R.C.C. **rolls** its attributes.

```yaml
attribute_requirements: { IQ: 9, ME: 9, MA: 9 }   # occ — enforced at creation
attribute_maximums: { PB: 12 }                     # the book's CEILING, advisory
attribute_dice:                                    # rcc — rolled at creation
  IQ: "3d6"
  PS: "4d6+30"
```

Pools take a number or a dice expression, and a dice expression is rolled once
and stored — it cannot be re-rolled per render.

```yaml
hit_points_base: "P.E. + 1d6 per level"   # occ
sdc_base: 20
mdc_base: "1d4x100"                        # M.D.C. beings use this instead
mdc_from_hp_sdc: true                      # OR: S.D.C. + hit points become one M.D.C. total (F62);
                                           # on a chosen ability when only some choices convert (F64)
ppe_base: "1d6x10+20, +2d6 per additional level starting at level two"
starting_money: "2d4x1000"                 # coin only, never gear
chi_base: "P.E. x 2"                       # only where the book overrides the game's Chi
```

**Chi is a game default, not a key every class carries.** A
`ninjas-and-superspies` class has Chi equal to P.E. after its bonuses without
stating anything (`CHI_BY_SYSTEM` in `js/leveling.js`; N&S p16, Mystic China
printed 7). Write `chi_base`, the same formula shapes as `ppe_base`, only for a
class whose book prints a different figure; it replaces the default, and on a
class of another game it is that class's only Chi. `bonuses.pools.chi` adds to
it as `bonuses.pools.ppe` does to P.P.E. Chi is not I.S.P. or P.P.E. and never
converts to either (N&S p166).

**What a level-up adds is read out of the same string**, by `perLevelDiceOf`
(`js/leveling.js`). It takes the amount written before `per level`,
`per lvl` or `/level`: dice (`"P.E. + 1d6 per level"` gains 1d6) or, since
`BOOK-INGEST-AUDIT` F133, a bare number (`"5d6+82, +10 per level of experience"`
gains 10). It takes the same two before `per additional level`, `for each
additional level` and `per each additional level`, so the `ppe_base` example
above gains 2d6. One or two words from a closed list may sit between the amount
and any of those phrasings: `more`, `points`, `hit points`, and the pool's own
abbreviation (`I.S.P.`, `P.P.E.`, `M.D.C.` or `M.D.`, `S.D.C.`). So
`"+10 M.D.C. per level"` gains 10, `"2d6 more per level"` gains 2d6 and
`"+10 I.S.P. for each additional level"` gains 10. Where two amounts come before
the phrase, the one nearest it is the gain. Anything else gains nothing on
level-up: an amount with any other word after it (`"10 extra per level"`), and
an attribute (`"plus P.E. attribute number per additional level"`).
`"no gain per level"` reads as no gain. **Write the gain in one of the shapes
above**, because a string that is not read fails silently: the pool just never
grows.

## Tags — what the wizard's picker filters on

```yaml
tags: [stealth, tech]             # one line, straight after category; at most 4
```

**Every new class gets a `tags:` line.** The Race and Occupation steps filter
on tags, and the *Help me choose* quiz scores on them, so a class without one is
missing from every chip a player might press to find it. `class-check` warns
`no tags line` and prints what the fields suggest. **The suggestion is a guess
from names and skill lists, not a reading of the book.**

Two kinds, both in `CLASS_TAGS` in `apps/character-creator/js/parser.js`:

- **Derived: don't write these.** `magic`, `psionics`, `mega-damage` and
  `horror-factor` are computed from the `magic:`, `psionics:`, `mdc_base` and
  `horror_factor` blocks, on the class or any variant. Writing one the blocks
  already compute is an **ERROR**. On a class whose book grants it without the
  block, such as Heroes Unlimited's Magic power category (magic through
  special abilities), it may be written, and the parser warns.
- **Authored: pick up to four** that say what the class is FOR, as its page
  describes it.
  - Role: `combat`, `ranged`, `stealth`, `scholar`, `tech`, `pilot`, `healer`,
    `wilderness`, `leader`, `hunter`.
  - Nature: `augmented`, `supernatural`, `shapeshifter`, `flyer`, `aquatic`,
    `divine`.
  - Guidance: `beginner`, `high-power`, `evil`.

**Read the alignment line before deciding `evil`.** Tag it when the book
restricts the class to evil alignments, **or to anarchist or evil**, or when
every alignment it lists is evil. Do not tag it when unprincipled or a good
alignment is allowed: "selfish or evil" allows unprincipled, so it does not
qualify, and "typically evil" is not a restriction.

Four more rulings, each of which the obvious reading gets wrong:

- **`flyer` is flight without a power or equipment.** Wings count. A spell, a
  psionic power, a jet pack and bionic wings do not.
- **`supernatural` is a supernatural or magical being**: a dragon, a demon, a
  creature of magic. An ordinary D-Bee or an engineered mutant is not one.
- **`high-power`** is a class the book treats as needing the GM's approval, or
  one far above a normal character: dragons, godlings, demigods.
- **`beginner`** is a judgement about how simply the class plays. Use it
  sparingly.

**A class no tag fits still gets a line: `tags: []`.** A plain race is not a
role, and a pure mage or psychic is already described by its derived tags.
The empty list says the class was looked at. A missing line says nobody has,
and `class-check` warns on it.

**An unknown tag is an ERROR, and an error hides the class.** The classes
endpoint drops any class that fails to parse, so a typo in a tag removes the
class from production's picker. `class-check` catches it; run it.

A class that already shipped gets its tags from a `scripts/class-tags.mjs`
review, one system at a time, never an edit to its `add-` script.

## Grouping and levelling — two keys the parser never asks for

Both are optional to the parser. **`regression.mjs` requires `occ_group` on
every O.C.C.**, but it requires `xp_table` only on a **Palladium Fantasy
O.C.C.** and a **Heroes Unlimited power category**. Anywhere else a missing
ladder passes every check, and the character levels on the house rule. A class
missing a required one parses clean, passes `class-check`, passes the smoke
suite, and fails the regression run — so read this section rather than
discovering it.

```yaml
occ_group: men-of-arms            # occ ONLY — one of five, listed below
xp_table: [0, 2100, 4200, ... ]   # whenever the class's book prints one or names one to use — 15 entries
```

### `occ_group` — every O.C.C., not just the Palladium ones

It is the token a race's `occ_restrictions` matches with `group:<name>`, which
is what makes it load-bearing rather than decorative. The check is
`every O.C.C. carries the group its book section gives it`, asserted as an
invariant rather than a count, deliberately: it used to compare against a
hardcoded 25 and passed happily for months while all 34 Rifts O.C.C.s carried
no group at all — so a `group:` token matched nothing on the Rifts side, and a race written with one
would have failed CLOSED as an `only` or, far worse, OPEN as an `except`.

Two more rules the same block enforces: the value must be one of the five above,
and **a group belongs on an O.C.C. and a restriction on a race, never the other
way round.**

### `xp_table` — whenever the class's book prints one, or names one to use

Fifteen integers, the **lower bound** of each band, starting at 0 and strictly
rising — that is what `levelForXp` compares against. A class that states none
levels on `DEFAULT_XP_TABLE`, which `js/leveling.js` calls a house rule, so an
omitted ladder is a wrong number on the sheet rather than a neutral gap. Where
the book misprints a lower bound as the previous band's upper bound (*"level 12
ends at 225,920, level 13 starts at 225,920"*), store that number plus one and
say so in `extraction_notes`.

**Store every ladder the book prints, Rifts or Palladium, O.C.C. or R.C.C.**
Regression REQUIRES one only on a Palladium Fantasy O.C.C. (`every Palladium
O.C.C. has its own experience table`); a Rifts O.C.C. missing one passes every
check and still levels on the house rule. The charts usually sit together on
one page near the back of the book, with column headings naming several classes
— a class takes the column that names it. Read them off a render: the caches
scramble those columns.

**A class whose book says to use ANOTHER class's table copies that ladder**
(*"use the 'Borg tables"*, *"same as the Dragon R.C.C."*). Nate's decision, 2026-09-26: copy the named class's stored
`xp_table` and say where it came from in `extraction_notes`. Before that date
some imports stored nothing under an "own book only" rule, and their notes may
still say so.

**A race whose book prints no ladder for it and names none stores none** —
experience comes from what you do, and Palladium names its charts by occupation
("Knight & Noble", "Thief & Merchant"). Nightbane printed 233 is the case where
the book does print race ladders (*"Hound & Hunter"*, *"Wampyr"*) beside the
O.C.C. charts; Nate's decision, 2026-09-17
(`apps/character-creator/docs/surveys/nightbane-core.md`, *Follow-up decisions
after the import*).

**A race whose own page says it keeps its ladder states `keeps_xp_table: true`**
(BOOK-INGEST-AUDIT.md F122). Phase World's Draconid takes an occupation's
powers and *"in either case"* levels on the Draconid's table. R.C.C. only, and
only beside an `xp_table`; a superseding occupation still wins. Regression pins
the carriers by name, so a new one updates that list in
`apps/character-creator/test/regression.mjs`.

**In a pairing the occupation's ladder wins**, that flag aside. `combineClasses` takes `xp_table`
from the O.C.C. whenever it states one, so a race's ladder applies only when the
race is played alone, or beside an occupation that states none. **This rule ran
the other way until 2026-09-17**: `xp_table` rode the race-wins key loop, a
race carrying a table dropped its occupation's, and the regression invariant
`and no R.C.C. carries one` existed to keep that from happening — it cost a
rebuild during the Wormwood import. Race ladders written into
`extraction_notes` before that date say *"not stored in xp_table"* for that
reason. The invariant is now `every R.C.C. that carries a ladder carries 15
levels, starting at 0, strictly rising`, plus a composition check over every
race that carries one.

A race that is never played without an occupation states none even when its book
prints a ladder under its name: `nb-nightbane` leaves the *"Nightbane &
Guardian"* chart to its package O.C.C.s, and regression pins that.

Two more the same block enforces: the pairs a book prints together must stay
together (`knight`/`noble`, `thief`/`merchant`, `mind-mage`/`wizard`,
`priest-of-light`/`priest-of-darkness`, and across the race/occupation line
`nb-ashmedai`/`nb-psychic`/`nb-sorcerer`, `nb-snake-bird`/`nb-mystic`,
`nb-guardian`/`nb-package-basic` — two classes drifting apart means a
transcription went wrong), and the **Warlock is the standing exception**: its
row is the Rifts printing, so its Palladium figures go in its delta section and
its `xp_table` stays undefined.

### What each tool actually catches

Verified by running them, because the failure message is not the rule:

| you write | `class-check` | `regression.mjs` |
|---|---|---|
| `occ_group: warriors` | **ERROR**, and names all five legal values | — |
| an O.C.C. with no `occ_group` | `PARSE ok` — **silent** | fails |
| an R.C.C. carrying an `xp_table` that is not 15 rising levels from 0 | `PARSE ok` — **silent** | fails |

So the *value* is checked at parse time and the *presence* is not. The two that
cost time during Wormwood are both in the silent row, and neither the smoke
suite nor `class-check` will tell you. **Run `regression.mjs` on any PR that
adds a class.**

## Skills

```yaml
skills:
  occ_skills:                     # everyone of this class gets these
    - { name: "Lore: Magic", base: 40, per_level: 5, note: "+15%" }
    - { choose: 3, categories: ["Communications"], bonus: 15, note: "..." }
    - { choose: 2, from: ["Pilot: Hovercycle", "Pilot: Truck"], base: 45, per_level: 5 }
    - { choose: 1, bonus: 10, from: ["Pilot: Tank", { name: "Pilot: Hovercycle", bonus: 15 }] }
  occ_related_skills:             # picked at creation from these categories
    count: 6
    categories:
      - "Physical"
      - { name: "Medical", except: ["M.D. in Cybernetics"], bonus: 10 }
      - { name: "Espionage", only: ["Escape Artist"] }
      - "Rogue"
      - { name: "Technical", bonus: 10 }   # "Technical: Any (+10%)"
    schedule: [{ level: 3, count: 1 }]     # extra picks at later levels
    minimums:                              # a FLOOR per category, out of `count`
      - { count: 2, category: "Espionage" }
      - { count: 3, categories: ["Physical", "Rogue"] }   # a union: three across the two
  secondary_skills:
    count: 4                      # any category, base % only, no per-level gain
    schedule: [{ level: 4, count: 1 }]
```

- `base` is the catalog base **plus** the class's printed bonus, already added.
- `base` and `bonus` are mutually exclusive on a choice-group. `bonus` adds to
  each pick's own base — use it when the group spans a category.
- **A `from` option may be `{ name, bonus }`** when the book gives that one
  option its own bonus: "Tanks & APCs (+10%) OR Hovercycles (+15%)". The
  option's bonus **replaces** the group's for that pick; a bare name takes the
  group's, or none. Not on a group that sets `base` (refused). An exact name
  beats a `"Pilot: any"` entry in the same list. `skillGroupForPick` in
  `js/parser.js` is the one reader (BOOK-INGEST-AUDIT.md F135).
- `note` is free text, shown to the player, never enforced.
- `only` / `except` names must match catalog rows **exactly**. An unmatched
  name does nothing, silently. `class-check` reports these.
- An `only` entry matches **by name whatever category the catalog files the
  skill under**, provided the class also lists that real category — "Espionage:
  Wilderness Survival only" is an ordinary book line about a Wilderness skill.
  Without that second half it is `unreachable`: granted, but nobody can take it.
- An `except` naming a skill from another category excludes **nothing**. There
  was nothing offered in that category to exclude.
- **A category `bonus` is the percentage printed beside it** — "Technical: Any
  (+10%)". Transcribe it; do not fold it into anything else. It applies to
  RELATED picks only, which is the books' rule and not a simplification, so the
  same key on `secondary_skills.categories` is a parse error. It combines with
  `only`/`except`, and a skill with no percentage of its own (a W.P., a hand to
  hand) stays at zero. Books print these constantly and every class imported
  before the key existed dropped them: the Godling lost five.
- **`minimums` is the only FLOOR in this block; everything else is a ceiling.**
  "Select 8 other skills, but at least two must be selected from espionage and
  two from rogue skills" is a floor, and classes across several books print
  one. The picks come out of the same `count` - two floors of two over eight
  leave four free - so the sum of the floors may not exceed it, and every
  category named must be one the class grants. An entry holds a LIST because the
  City Rat's floor is a union, "at least three from Physical or Rogue", which as
  two separate floors would demand six picks the book never asks for; `category:`
  is the one-element spelling. The picker shows a running total per floor and the
  server refuses a build that can no longer reach one - but only when it can NO
  LONGER reach it, since a floor merely unmet is a player with picks left.
- See `catalog.md` for the naming rules these names have to match.
- **Related and secondary skills come from the O.C.C.** An R.C.C. with neither
  is correct.

### `hand_to_hand` — what the class charges for a fighting style

Nearly every class page prints it: *"Hand to Hand: Basic can be changed to
Expert at the cost of one O.C.C. Related Skill, or Martial Arts (or Assassin if
evil) for the cost of two."* **That sentence is data, not a note.** Keep the
note — it is what the player reads — and write the block beside it:

```yaml
skills:
  hand_to_hand: { costs: { expert: 1, martial_arts: 2, assassin: 2 }, conditions: { assassin: "evil alignment" } }
  occ_skills:
    - { name: "Hand to Hand: Basic", base: 0, per_level: 0, note: "Can be changed to Expert at the cost of one ..." }
```

- **One line, and BARE keys** — `martial_arts`, never `"Hand to Hand: Martial
  Arts"`. The parser keeps the quotes on a quoted key, which then matches
  nothing; it is refused at parse time for that reason. The key is the style's
  name after `Hand to Hand: `, lower-cased, spaces to `_`.
- **Costs are related-skill picks. `0` is a price** — the Crazy "may be changed
  to Assassin if an evil alignment" with no price stated, which is a free change.
- **A style that is ABSENT is NOT OFFERED.** The book lists what the class
  sells. *"Basic ONLY. No upgrade at any price"* is `costs: {}`. Do not list the
  style the class already grants.
- **No block at all means the class states no price**, and any style costs the
  one pick it occupies. That is the right answer for a class whose page says
  nothing — and the WRONG one for a class that prints a price, which
  `test/regression.mjs` fails: a class whose Hand to Hand entry note prints a
  cost must carry the block.
- A class that grants **no** style and sells all of them — the Scholar, the
  Nightbane packages — prices `basic` too: `{ basic: 1, expert: 2, martial_arts: 3 }`.
- `conditions` is the book's condition in words. **Shown, never enforced** —
  alignment is chosen four steps after skills. A condition on a style that is
  not in `costs` is a parse error.
- `creation_only: true` for *"only when the character is being initially
  created"* (the Combat Cyborg). The sheet and the level-up endpoints then offer
  nothing.
- A character holds **one** style: a pick replaces the one held, after a
  confirm, and a later GRANT (an MOS's free upgrade) replaces an earlier one.
  `js/hand-to-hand.js` is the rule and says why it is not a ranking.
- **A new fighting style is named `Hand to Hand: <style>`.** The rule recognises
  a style by name, and the regression suite fails any skill row that states
  `attacks_base` under another spelling — it would stack.

### `program_picks` — named skill programs, picked by kind

A Ninjas & Superspies O.C.C. takes skill programs by kind: *"3 Espionage + 1
other"*, *"Basic Military + 4 Military + 2 Basic"* (printed 47-55). The
programs are rows of the `named_skill_programs` catalog (migration 103); the
class states only its slots. One line, under `skills`:

```yaml
skills:
  program_picks: [{ kinds: [espionage], count: 3 }, { kinds: any, count: 1 }]
  # Basic Military granted, then four Military and two Basic:
  # program_picks: [{ kinds: any, count: 1, named: [Basic Military] }, { kinds: [military], count: 4 }, { kinds: [basic], count: 2 }]
```

- `kinds` — `any`, or the catalog `kind` values the slot takes (case does not
  matter). `count` — how many programs, a whole number above zero.
- `named` — optional: the slot takes only these programs. **A slot naming
  exactly `count` programs is granted outright**; the wizard only shows it.
- `bonus` — optional, a whole number above zero: a bonus the CLASS gives every
  skill of the programs taken into the slot, as Beyond the Supernatural's
  Educational Level does (printed 27): `[{ kinds: any, count: 2, bonus: 10 }]`.
  It ADDS to the program's own bonus.
- A program's skills keep their own base and per-level, plus the program's
  bonus and the slot's. **A skill two programs grant keeps the better total,
  never the sum** (N&S p26). A program's select-N parts are asked for on the Skills step.
- The create endpoint refuses a program of the wrong kind, a slot short or
  over, a program held twice and a part answered wrongly
  (`js/named-programs.js`, the one reader). A shape error is a parse error.
- **Not `skill_programs`**, which picks whole skill CATEGORIES at one flat
  percentage (the Triax robot soldier). A pairing takes the occupation's
  slots, else the race's.

### `martial_arts` — the forms a Ninjas & Superspies class studies

A top-level key, not under `skills`. How many martial art forms the class
studies and from which (N&S p47-55). The forms themselves are rows of the
`martial_art_forms` catalog (migration 098), never `Hand to Hand:` skills.
One line:

```yaml
martial_arts: { forms: 2, from: any, secondary_from: [Karate, Kung Fu], extra_power_picks: { 3: 1, 6: { count: 1, categories: [atemi] } } }
```

- `forms` — **required**, 1 or 2: a Primary form, and a Secondary when 2.
- `from` / `secondary_from` — `any`, or the form names the class's page lists.
  `secondary_from` only with `forms: 2`. Names are not checked against the
  catalog at parse time.
- `exclusive_allowed`, `agent_only` — `true` or `false`, as the page states.
- `extra_power_picks` — level to a count, or `{ count, categories }`: Martial
  Art Power picks the class adds at that level. **Bare level keys** (`3`, not
  `"3"`: a quoted key keeps its quotes and is refused) and bare lower-case
  categories (`chi_mastery`).
- `form_level` — `null` (the form advances with the character), a whole number,
  or a formula on `level`: `level`, `level + N`, `level - N`, `level / N`
  (rounded down). Never below 1 (`js/combine.js` `formLevelFrom`).
- Every malformed key is a parse ERROR (`validateMartialArts`, `js/parser.js`).
  A pairing takes the occupation's block, else the race's.
- **A held form is the character's fighting style.** Its level table
  (`attacks_base` the total, no automatic two, N&S p164-165) and one-time
  `bonuses` give its combat numbers, and a Hand to Hand skill beside it is
  dropped (`js/hand-to-hand.js` `oneHandToHand`). A Primary and a Secondary
  never combine (N&S p81-83): `combatPerForm` gives one block per form. An
  AGENT-only class teaches no form and keeps its `Hand to Hand:` skill.

## Equipment

```yaml
equipment_starting:
  - { item_id: "back-pack", qty: 1 }        # slug from the gear catalog
  - { item_id: "wooden-arrows", qty: "2d6" } # fixed entries may roll
  - { choose: 1, label: "energy pistol", qty: 1, from: ["ng-33-northern-gun-laser-pistol", "wilk-s-320-laser-pistol"] }
```

Every slug — including every option inside a `from` — needs a gear row. A
choice's `qty` must be a plain number: it is re-derived each render, so a dice
value there would re-roll on every repaint.

### `cybernetics` — an account that buys cybernetics only

Six Ninjas & Superspies O.C.C.s get an Implant/Cyber Expense Account beside
their cash: it buys cybernetics at creation and cannot be saved (printed 17,
49-55). A top-level key, one line:

```yaml
cybernetics: { account: 1000000, max_items: 4, kinds: { attachment: 1, disguise: 4, implant: 4 } }
```

- `account` — **required**, a whole number, no commas and no `$`. It is not
  `starting_money` and is never added to it; what is left is lost.
- `max_items` — how many items in all; `null` or absent, no limit.
- `kinds` — `null` or absent, any kind. Otherwise **the only kinds the class
  may buy**, each with a count, or `null` for no limit of its own. The three
  are `attachment`, `disguise` and `implant`. "Four, at most one an
  attachment" is the line above: all three are named, because a kind left out
  is refused. "Two implants or disguises" is
  `max_items: 2, kinds: { implant: 2, disguise: 2 }`.
- **Only gear of category `cybernetics` counts**, at its `cost` times its
  quantity. A row with no `cost` is refused. Gear `equipment_starting` names is
  granted, not bought, and custom items are not counted.
- **A gear row's kind is read off its NAME**, because `gear` has no column for
  it: a trailing `(Implant)`, `(Disguise)` or `(Attachment)`, else the one kind
  word the name contains. A row naming none is refused to a class with `kinds`,
  so an N&S cybernetics row ends its name with its kind.
- `js/cyber-account.js` is the one reader: a malformed block is a parse ERROR,
  the Equipment step shows the remainder and refuses a pick by it, and the
  create endpoint refuses by it. A pairing takes the occupation's, else the race's.

## What P.P.E. buys at creation — `ppe_purchases`

Most Beyond the Supernatural P.C.C.s roll a P.P.E. total, keep a fixed base and
spend the rest, once, on the list their own page prints (printed 50-74). A
top-level key, beside the `ppe_base` it is paid from:

```yaml
ppe_purchases:
  keep: 8                         # what must stay: a whole number, or half
  options:
    - { kind: psionic, name: "Mind Block", ppe: 2 }
    - { kind: ability, name: "Computer Hacker", ppe: 15 }
    - { kind: isp, name: "I.S.P.", ppe: 1, isp: 4 }
    - { kind: skill_pct, name: "Skill training", ppe: 1, pct: 5 }
    - { kind: save_bonus, name: "Save vs magic", ppe: 2, saves: { spell_magic: 1 }, max: 3 }
```

- `keep` — **required**. `half` is half the total rolled, the kept part
  rounded up.
- `options` — **required**, the price list. `ppe` is the price of ONE purchase,
  a whole number above zero. The five kinds above are all there are, and each
  takes only the keys shown for it.
- **A psionic power and an ability are bought once.** The other three repeat, up
  to `max` purchases of that option; `null` or absent, no limit.
- `psionic` names a power in the catalog, and not one `psionics.powers` grants.
  `ability` may name a `special_abilities` definition, which folds when
  bought. `skill_pct` adds `pct` to one held skill the player names, up to 98%.
  `saves` takes the keys `bonuses.saves` does.
- A purchase is paid out of the permanent base: `ppe_max` stays what was rolled
  and `ppe_base_spent` records the cost.
- `js/ppe-purchases.js` is the one reader: a malformed block is a parse ERROR,
  and the create endpoint prices the list, refuses an over-spend and applies the
  rest. A pairing takes the race's, else the occupation's, as `ppe_base` does.

## Powers

```yaml
psionics:
  type: "major"                   # minor | major | master
  isp_base: "1d4x10+10"
  powers: ["Clairvoyance", "Sixth Sense"]    # granted by name
  powers_starting: 5              # how many the player picks
  categories_allowed: ["Sensitive", "Healing"]

magic:
  type: "spell"
  spells_starting: 8
  spell_levels_allowed: [1, 2]
  spells: ["Globe of Daylight"]   # granted by name
```

**I.S.P. made from the P.P.E. total.** Where the book prints I.S.P. as so many
times the total P.P.E. (Beyond the Supernatural pp.53, 66-72), `isp_from_ppe`
replaces `isp_base`, which cannot name another pool:

```yaml
ppe_base: "2d6+20"
psionics:
  type: "major"
  isp_from_ppe: { multiplier: 2, per_level: 10 }   # per_level: a number or dice, "2d6"
```

- `multiplier` - **required**, a whole number above zero; 1 where the two are equal.
  `per_level` is optional.
- Level-one I.S.P. is `multiplier` times the P.P.E. rolled, `bonuses.pools.ppe`
  included, BEFORE any `ppe_purchases`. I.S.P. bought there and
  `bonuses.pools.isp` add on top. P.P.E. gained at a later level multiplies nothing.
- Stating both keys in one block, a bad number or another key is a parse ERROR;
  no `ppe_base` on the class is a warning. In a pairing it travels with the tier,
  as `isp_base` does.

**The class's own save vs psionics.** The target comes from `type` (minor and major
12, master 10, no psionics 15). Where the book prints the class its own number
(Beyond the Supernatural p.45), `save_target` outranks the tier:

```yaml
psionics:
  save_target: 13                          # a whole number, 1-20
  # save_target: { closed: 10, open: 15 }  # both required
```

- Two states show both numbers on the sheet, and a roll is not judged pass or
  fail. A bonus to the roll is still `bonuses.saves.psionics`.
- Anything else is a parse ERROR. In a pairing it comes from the block that
  sets the tier.

### The two blocks are symmetric, and the ladder keys are not above

The nine keys above are the ones a simple class needs. **A class that gains
spells or powers as it levels needs more**, and `js/leveling.js` is where they
are read. `STARTING_SPEC` there pairs the two blocks name for name:

| psionics | magic | what it is |
|---|---|---|
| `powers_starting` | `spells_starting` | the TOTAL picked at creation |
| `powers_starting_groups` | `spells_starting_groups` | that total split across restrictions |
| `powers_from` | `spells_from` | a named list that REPLACES the gate |
| `categories_allowed` | `spell_levels_allowed` | the class-wide gate |
| `powers` | `spells` | granted outright, by name |
| `powers_per_level` | `spells_per_level` | a flat number gained each level |
| `powers_schedule` | `spells_schedule` | per-level grants, when a flat number will not do; an entry's `from` is a named list that REPLACES that grant's gate (F65) |

Magic has two more that psionics has no equivalent for: **`spell_lists`**, a map
of named lists a schedule entry draws from, and **`spells_per_level_levels`,**
the cap on which spell levels a per-level grant may pick from —
`up_to_character_level` is the Ley Line Walker's *"two more per level, never
above your own level"*. **`spells_per_level_from`** is the single list form of
`spell_lists`.

**`spells_starting_dice`** is a starting pick the book ROLLS per spell level,
each invocation known as a spell or as a ritual, with some known as both
(Beyond the Supernatural pp.99-100):

```yaml
magic:
  type: "arcane"
  spells_starting_dice:
    levels: { 1: "1d6", 2: "1d6", 4: "1d4" }  # picks of each spell level
    both: "4d6"                               # optional: more, known as both
    both_levels: [1, 2, 4]                    # optional: where those come from; omitted, the levels above
  spells_per_level: 0
```

- It needs `spells_per_level: 0` and refuses `spells_schedule`,
  `spells_starting`, `spells_starting_groups` and `spells_from` beside it. Each,
  like dice nothing can read, is a parse ERROR.
- In a pairing the dice replace a race's counted start.
- The NPC generator refuses the class.

**`spell_traditions_allowed`** (since `BOOK-INGEST-AUDIT` F57, migration 055)
names the spell traditions a LEVEL-GATED pick may reach - `["ocean"]`,
`["cloud"]`. Every spell carries `spells.tradition` - `warlock`, `ocean`,
`dolphin`, `spellsong`, `cloud`, `shaman`, or NULL for a general invocation -
and a pick stated only as spell levels reaches a tradition's spells only if the
class names it here. **A named list (`spells_from`, `from`, `from_list`) is
unaffected**: naming a warlock spell still grants it. State this key when a
class's OWN tradition is reached through a level range rather than a list -
the Ocean Wizard levels up through `up_to_character_level` and says
`["ocean"]`. Omit it and the class sees general invocations only, which is the
point: a Ley Line Walker is no longer offered the warlock catalog. `mergeMagic`
unions it across a race and an occupation, like `spell_levels_allowed`.

**A new spell import must set `spells.tradition`** when the spells belong to a
tradition, or they land as general invocations in every level-gated pool.

**`ward` is a tradition** (BOOK-INGEST-AUDIT.md F123), labelled *Ward Symbols*
on the sheet: Palladium Fantasy's Diabolist holds symbols, not spells. Its
rows are stored at level 0 and named `Kind: Name` (`Area Effect: ...`), every
row prefixed - the codex splits the tradition into the book's kinds by that
prefix, and ONE unprefixed row collapses the split. Power words and components
go in `description`. A class that is granted its whole list and learns none by
level states `spells_per_level: 0` beside `spells: [...]`; without it the
sheet's level-up panel says the class does not record how many it learns. The
sheet heads every held spell by its tradition's label; the wizard's Powers
and Review steps still say "Spells".

That is nine psionics keys and eleven magic keys in the live catalog as of
2026-09-02; `mergePsionics` and `mergeMagic` in `parser.js` both say so in
their own comments, and both spread unknown keys through rather than
enumerating, so the count moves without anything failing.

**A schedule entry carries its own restriction, and it OVERRIDES rather than
narrows:**

```yaml
magic:
  spells_schedule:
    - { level: 2, count: 4, spell_levels: [1, 2, 3] }
    - { level: 3, count: 2, from_list: "A", note: "Any Summoning spell." }
```

- entries are matched by `level` **and slot** — several may share a level, and
  each carries its own cap;
- `spell_levels` / `categories` on an entry replace the class-wide gate, because
  a book naming Super for one slot is granting an exception rather than
  narrowing;
- `from` (inline list) or `from_list` (`true` for `spells_per_level_from`, or a
  string naming an entry in `spell_lists`) is the tightest restriction there is
  and replaces the level cap - unless the same entry also states `spell_levels`,
  an array or `"up_to_character_level"`, which then applies beside the list. Use
  it only where the book bounds a pick by both (`BOOK-INGEST-AUDIT` F61);
- `note` is shown to the player at the pick. It is the home for a rule the
  catalog **cannot** enforce — spells carry no category, only a name, level and
  cost, so *"non-dimension related or control based"* has nothing to filter on.
  State it and let the player honour it rather than dropping it or guessing.

Creation is not a level-up: `perLevelGrants` skips every entry at or below the
level asked from, and creation asks from level 1, so a **level-1 schedule entry
does not fire.** A starting pick's restriction goes in `*_starting_groups`.

`psionics.categories_allowed` takes the **same grammar as a skill category**
(BOOK-INGEST-AUDIT.md F16): a plain string, or an object narrowing itself with
`only` / `except`.

```yaml
psionics:
  categories_allowed:
    - { name: "Sensitive", except: ["Object Read (Psychometry)"] }
    - "Physical"
```

Use it when a book allows a category *"excluding..."*. `powers_from` is the
other tool and it is not the same one: a named list REPLACES the category gate
rather than narrowing it, so it means enumerating everything that remains and
re-enumerating whenever the catalog grows.

**The names inside `only` / `except` must match catalog rows exactly**, and an
unmatched one narrows NOTHING, silently. The Crazy's book says *Object Read*;
the row is `Object Read (Psychometry)`. A regression invariant checks every one.

Named powers and spells need catalog rows; `class-check` lists the missing ones.

**A race that rolls psionics on its OWN table states `psionics_allowed: false`**
(BOOK-INGEST-AUDIT.md F118). The book's odds (*"01-77 none, 78-90 minor ..."*)
are a pick-one ability group whose options carry the `psionics` blocks; the
class-level flag switches the standard Random Psionics roll off whatever is
picked, and a picked option's block still applies. Without the flag a player
who lands on *None* is offered the standard roll as a second chance, and
`class-check` warns. The same flag still means "no psychic potential at all"
on a class with no such group. It holds from either half of a pairing.

```yaml
psionics_allowed: false
special_abilities:
  - { name: "Psionics (01-77): None", description: "..." }
  - { name: "Psionics (78-00): Minor", description: "...", psionics: { type: "minor", isp_base: "...", powers_starting: 2 } }
  - { choose: 1, from: ["Psionics (01-77): None", "Psionics (78-00): Minor"] }
```

**`supersedes_race: true` says the character stops being what it was**
(BOOK-INGEST-AUDIT.md F11). Composition is race-primary by default - a dragon
that studies an O.C.C. is still a dragon - and this flag inverts it for the
handful of entries whose book describes a transformation: the Cosmo-Knight
(whose page is quoted below), the Demon Knight and the Ojahee 'Borg, for example:

- pools (`hit_points_base`, `sdc_base`, `mdc_base`, `ppe_base`),
  `starting_money` and `xp_table` become the OCCUPATION's;
- `occ_skills` REPLACE the race's rather than unioning - *"the skills of his
  past life are lost and the character is reborn"*;
- `attribute_dice` are compared PER ATTRIBUTE and the higher kept, because that
  is the one thing the Cosmo-Knight's page carves out: *"use these die rolls, or
  the attributes of the character's original race, whichever are HIGHER"*;
- `magic`, when the occupation states it, is the OCCUPATION's block alone, as
  the Demon Knight's is: the race's spells and counts are dropped, not merged
  in, and that is deliberate. An occupation that states no `magic` leaves the
  race's block standing.

**Do not reach for it because a class prints its own dice.** Almost every O.C.C.
does, and the race is meant to win. The test is whether the book says the
character ceases to be its race.

**`overrides_race: [ppe_base, starting_money]` is the narrow form, key by key**
(BOOK-INGEST-AUDIT.md F111): a listed key is the occupation's when it states
one, and everything else stays race-first. It is for an occupation locked by
`race_restrictions.only` to a race or a few, whose book prints its own figure -
the Arkhon Spectral Hunter and ESP Specialist carry `[starting_money]`. **Not
for an occupation open to every race**, however plainly its book prints a
P.P.E.: the list reaches every race it pairs with, including those whose P.P.E.
adds to a mage's or prints its own, and the parser warns. Why, with the census:
`apps/character-creator/docs/race-and-occupation.md`. Regression pins the
carriers by name, so a new one updates that list in
`apps/character-creator/test/regression.mjs` in the same PR.

**`yields_to_occupation: { ppe_base: [magic, clergy] }` is the same two keys
from the RACE's side** (BOOK-INGEST-AUDIT.md F111, the Larhold part). It goes on
an R.C.C. - the parser refuses it on an O.C.C. - and maps `ppe_base` and/or
`starting_money` to the occupation groups (`occ_group`, the five) whose stated
figure wins that key in a pairing. Every other occupation, and every race
without it, composes race-first. Where `overrides_race` suits an occupation
locked to a race or a few, this suits one open to every race: the occupation
cannot know which races' figures give way, and the race can. Use it only when
the race's own book prints its figure as the one for a character who does NOT
take that kind of occupation - *"2D6 for most adults, unless a mage or clergy
O.C.C."* (Palladium Fantasy `human`, `elf`), *"P.P.E.: 3D6 unless a magic
O.C.C."* (`amphib`). **Never on a race whose book ADDS its P.P.E. to a mage's**
(`rifts-cyclops`, `rifts-elf`, `true-atlantean`) **or prints its own mage
figure** (`godling`, `true-inca`). **The exception is a mage figure that is
the occupation's plus something** (BOOK-INGEST-AUDIT.md F121): the Draconid
magician has a Ley Line Walker's P.P.E. *plus 1D6x10*, which is the yield and a
`bonuses.pools.ppe` on the chosen ability, with `occ_options` on a REQUIRED
pick-one group so the wizard offers only the occupations the page names - the
yield itself reaches every magic occupation. The worked shape is in
`apps/character-creator/docs/race-and-occupation.md`. Money yields only on the book's
evidence: `larhold-barbarian` yields it to all five groups because its 1D6x1000
is the R.C.C.'s own equipment line and an O.C.C. replaces that package (printed
186). Regression pins the carriers by name, so a new one updates that list in
`apps/character-creator/test/regression.mjs`.

**`pairing_skills: [{ name, base?, note? }]` narrows the race's fixed skills in
a pairing** (BOOK-INGEST-AUDIT.md F114). It goes on an R.C.C. - the parser
refuses it on an O.C.C. - and lists which of the race's own named `occ_skills`
survive when an occupation is taken; the rest, and the race's choice groups, are
dropped. `base` and `note` replace the race's for that pairing, `per_level`
stays the race's, and the higher base still wins a skill both halves grant. Use
it only when the book prints the R.C.C. list as the kit of a member with no
O.C.C. and names what carries over: `larhold-barbarian`, South America 2 printed
186. **Not for a race whose skills are "in addition to" an O.C.C.'s**, which is
nearly every race and what the union already does. Regression pins the carriers
by name.

**`pairing_counts: [{ related?: { factor | cap }, secondary?: { factor | cap }, occupations?: [<occupation id>] }]`
cuts the related and secondary counts of the occupation a race pairs with**
(BOOK-INGEST-AUDIT.md F129). It goes on an R.C.C. - the parser refuses it on
an O.C.C. - and must be one line, as every frontmatter key is. Each entry
names one or both lists; each list carries `factor` (0 to 1, the product
rounded DOWN) or `cap` (a whole number, which only ever lowers), never both.
`occupations` lists occupation ids and is optional: an entry without it
reaches every occupation. Creation counts only - picks gained at later levels
are not trimmed - and a list the occupation does not state is not created.
A trimmed count may fall below the occupation's `minimums`; the floors then
yield, and every pick must go to a required category until the picks run out
(`relatedFloorStatus`), so neither the count nor the minimums is edited to fit.
Use it only when the race's book prints the cut: both lists halved for any
occupation is `factor: 0.5` on each. **Look each
occupation id up; the parser cannot**, and regression fails an id that names
no published O.C.C. Regression pins the carriers by name, so a new one updates
that list in `apps/character-creator/test/regression.mjs`.

**A race and an occupation that BOTH state psionics are MERGED, not chosen
between** (BOOK-INGEST-AUDIT.md F10). A race says what a member of that race is
born with and an occupation says what training adds, so `powers` and
`categories_allowed` are unioned, `powers_starting` and `powers_per_level` take
the higher of the two, and `powers_schedule` / `powers_starting_groups` take the
occupation's when it states one - running both ladders would fire both sets of
grants at every threshold. The tier is the stronger of the two and `isp_base`
travels with it, a tie going to the occupation.

`magic` merges the same way (F14), with one difference: `psionics.type` is a
ladder and `magic.type` is not - `spell`, `elemental`, `druid` and `intuitive`
are KINDS, so the occupation's wins outright where it states one. `spells` and
`spell_levels_allowed` are unioned; `spells_starting` takes the higher.

This matters when transcribing a RACE that its own book pairs with an O.C.C.:
write what the race page grants and nothing more, because the occupation's page
is imported separately and the two now add up.

## Bonuses — the numbers the sheet adds up

Applied **unconditionally**. A conditional bonus belongs in prose.

```yaml
bonuses:
  attributes: { PS: 2 }           # IQ ME MA PS PP PE PB Spd
  combat: { attacks: 1, strike: 2, parry: 1, dodge: 1, initiative: 1 }
  saves: { spell_magic: 2, psionics: 1, horror_factor: 4 }
  pools: { mdc: 20 }              # hp sdc mdc ppe isp
  attribute_minimums: { PS: 16 }  # a floor, not a bonus
  at_level:
    - { level: 5, combat: { attacks: 1 } }
```

**A dice bonus may be a reduction** (BOOK-INGEST-AUDIT.md F119): *"reduce M.E.
by 1D6"* is `ME: "-1d6"`, in `attributes`, `combat`, `saves` and `pools`, on a
class, a variant, a second form or a chosen ability. Rolled once and stored
negative. A leading PLUS is still a parse error, and `attribute_dice`, a pool
BASE, an equipment `qty` and `saves.other` stay unsigned. There is no floor: a
reduction can take a number below zero, as a flat negative always could.

An unrecognised **group** is a warning, not an error, so a typo there does
nothing loudly. `at_level` entries start at level 2 — level 1 belongs in
`bonuses` itself. `pools` inside `at_level` is **not** applied.

### `combat` and `saves` accept any key. The SHEET does not

This is the trap, and it is the opposite way round from what the openness
suggests. `validateBonuses` checks the group names and not the keys inside them,
and `addBonus` in `derive.js` adds any finite number under any key — so a
misspelled or invented key **parses, validates, composes and renders nowhere.**

The sheet draws two literal lists: `SAVE_FIELDS`, sixteen rows, and
`COMBAT_FIELDS`, nineteen. A key outside them is stored and invisible. The
vacuum-wasp's own notes put it exactly right — *"`combat: { dogfighting: 2 }`
would parse, validate and render NOWHERE"* — and `sheet.js` records that the two
copies have already drifted once, when three keys were added to `derive.js` and
only one list was updated.

**Read the lists in `sheet.js` before inventing a key.** They are longer than
the examples above: sixteen saves including `ritual_magic`, `mind_control`,
`possession`, `illusionary_magic`, `toxins_poisons`, `harmful_drugs`,
`coma_death_pct` (a percentage, not a d20 bonus, and the `_pct` suffix is what
makes it one), `disease`, `curses`, `faerie_magic`, `insanity`, `pain` and
`fatigue`; and nineteen combat rows including `perception`, `pull_punch`,
`roll`, `disarm`, `entangle`, `body_flip`, `automatic_dodge`, `damage_bonus`
and `run_yards_per_melee`.

**For a save the sixteen do not name, use `saves.other`** —
`BOOK-INGEST-AUDIT.md` F7, filed for the Spacer's *"+2 to any saves against
explosive decompression"*. It is a list of `{ label, bonus }` shown read-only
after the sixteen, because these have no attribute chart and nothing to
override:

```yaml
  saves:
    horror_factor: 2
    other: [ { label: "vs explosive decompression", bonus: 2 } ]
```

**Give `bonus` a number, never dice.** A dice `bonus` here parses and nothing
rolls it, so the sheet shows no row for it and the parser warns
(`BOOK-INGEST-AUDIT.md` F126): write the roll in the label or in a
`special_abilities` entry.

There is no `combat.other`. A combat bonus the nineteen do not name goes in a
`special_abilities` entry, which is what the vacuum-wasp did with its
dogfighting line.

**`attacks_base` is the one combat key that is not a bonus.** It STATES a
starting number of attacks rather than adding to one, is taken as the higher
when a race and an occupation both give it, and is stripped before the combat
map reaches the sheet — so it is correctly absent from `COMBAT_FIELDS`.
Against a Hand to Hand style it is also the higher, not the sum (since
2026-09-25): a class stating 4 with Assassin's 3 fights at 4.

"One additional attack" and "plus those gained from hand to hand" are bonuses
(`attacks:`), and a book that says the style adds no attacks takes the
top-level flag `ignores_style_attacks: true` beside its `attacks_base`. The
headers of `apps/character-creator/db/~003-class-attacks-are-bonuses.sql` and
`apps/character-creator/db/~004-ignores-style-attacks.sql` carry the readings
and their book pages.

## Abilities

```yaml
special_abilities:
  - name: "Shape Shifter"
    description: "..."
    repeatable: true              # may be taken more than once
    on_repeat: "..."              # what a second take gives
    bonuses: { attributes: { PS: 2 } }   # validated exactly like class bonuses
  - { choose: 2, from: ["Shape Shifter", "Super-Tough"] }   # a choice group

natural_abilities:                # rcc — display only
  - { name: "Nightvision", description: "90 feet" }
```

An option named in a `choose` but never defined is a warning: it can be picked
and grants nothing.

**What a chosen option may carry**, beyond `bonuses`, `psionics`, `magic`,
`super_abilities` and `talents`: `related_skills_count` (F24),
`mdc_from_hp_sdc` (F64), `occ_options` (the occupations the pick brings), and
since BOOK-INGEST-AUDIT.md F119 and F120:

```yaml
  - { name: "Strain (76-82): African Lion", description: "...", horror_factor: 10, bonuses: { attributes: { PS: "2d6", IQ: "-1d4" } } }
  - { name: "Head (01-05): Wild Boar", description: "...", horror_factor_bonus: 2 }
  - { name: "Appearance (21-40): Webbed Hands and Feet", description: "...", attribute_dice: { PB: "3d4" } }
```

- `horror_factor` RESTATES the Horror Factor the character projects while the
  option is held (a number or the book's phrase); `horror_factor_bonus` is a
  non-zero whole number ADDED to it, summed across held options. Display-only,
  like the class's own. Neither reaches a `second_form`, and neither earns the
  derived `horror-factor` tag.
- `attribute_dice` restates the class's dice for the attributes it names - a
  table row that prints *"P.B. 3D4"*. It wins over the race and the occupation.
  The wizard rolls attributes after the pick.

**An option may state a pool's BASE** (BOOK-INGEST-AUDIT.md F128): `mdc_base`,
`sdc_base` or `hit_points_base`, in the class's own grammar. A pool BONUS adds
to a base and conjures nothing from a missing one, so a row that decides
whether the character has the pool at all needs this:

```yaml
  - { name: "Damage Capacity (71-80): M.D.C. Being", description: "...", mdc_base: "1d6x10" }
```

- An option that states `mdc_base` makes the character an M.D.C. being exactly
  as a class stating it does: no core hit points or S.D.C. are filled in, and
  a paired occupation's hit points are dropped. A base the CLASS states for
  another pool is still the class's, as it would be beside its own `mdc_base`.
- The option's base REPLACES one the class states for that pool. An option on
  an occupation still yields to a race that states the pool, as the
  occupation's own base does.
- A base the pools cannot read is a parse ERROR. Do not also set
  `mdc_from_hp_sdc` on the option: the base wins and the flag does nothing.
- Folded by `composeClass` only, before the race and occupation are combined.
  `applyAbilities` on its own does not fold it.

**A pick group whose options are named for percentile bands gets a Roll
button.** The band is read from the NAME, exactly `(NN-NN)` with `00` closing
at 100: a `%` inside the parentheses, or no parentheses, silently gives no
button. A pick-one group needs the bands to cover 01-00.

**A table the book rolls on MORE THAN ONCE states `rolls` in place of
`choose`** (F120):

```yaml
  - { rolls: 2, from: ["Feature (01-07): Rat Tail", "..."] }
  - { rolls: "1d4", from: ["Oddity (01-10): Extra Eyes", "..."], note: "Roll 1D4 times; a repeat is rolled again." }
```

- A whole number, or UNSIGNED dice when the book rolls the count. State
  `rolls` alone: the parser fills `choose` with the most the group can hold.
- Every option must be band-named and the bands must cover 01-00, and every
  row needs its own definition entry. Either missing is a parse ERROR, and an
  error hides the class.
- Two options may share a band; the roll leaves that one to the player.
- Not modelled, so keep them in the group's `note` or the row's prose: a cap
  on one band (*"at most one from 87-00"*) and a row that sends the player to
  a sub-table.

**A group the book picks from at SET LEVELS states `at_levels`** (F116):

```yaml
  - { choose: 1, at_levels: [1, 3, 6, 9, 12, 15], from: ["Art of ...", "..."] }
  - { choose: 1, at_levels: [3], from: ["Art of ...", "..."] }
```

- `choose` is what EACH listed level gives. Level 1, when listed, is the
  creation pick; a group with no level 1 is named in the wizard and not
  offered. Each later level banks a pick the player spends from the sheet's
  banked-picks panel, never in the level-up dialog.
- **A level that gives a different number states it** (F127):
  `at_levels: [{ level: 1, count: 4 }, 3, 6, 9]` is four at creation and
  `choose` at 3, 6 and 9. An entry is a bare level or `{ level, count }`,
  those two keys only, both whole and 1 or more. `choose` is still required,
  and a group of bare numbers is unchanged.
- A level past the class's fifteen-level ladder never fires: keep that pick
  as prose. `at_levels` and `rolls` do not combine.
- A later pick's dice and pool bonuses are rolled and stored when it is spent.
  NOT handled for a later pick: `mdc_from_hp_sdc`, `attribute_dice`, a pool
  base (`mdc_base`, `sdc_base`, `hit_points_base`), and the
  I.S.P. base of a `psionics` block (`isp_base` or `isp_from_ppe`). `apps/character-creator/docs/leveling.md` has the whole account.

**An ability whose text changes by level carries `progression`** (F117),
display only:

```yaml
  - name: "Mystic Martial Art Power: ..."
    description: "Level 1: ..."
    progression:
      - { level: 2, text: "+1 to strike and parry with the blade." }
      - { level: 3, text: "Blade Chi Strike: ..." }
```

- `level` is the character's level. The sheet shows the lines reached and the
  next one. **Nothing adds what a line says**: a number that must reach the
  sheet still goes in the class's `bonuses.at_level`.
- **Only a HELD ability is shown** - one picked, or one granted through a
  one-option `choose: 1` group. A power written as a plain definition needs
  that one-option group before its table can be seen.

**An O.C.C.'s pick group is offered wherever the O.C.C. is taken** (F125): on
the Race step when it is played alone, on the Occupation step when it is paired
with a race. Write the group once, on the O.C.C.; nothing is stated on the
race. **Do not give a race and an occupation that can be paired the same
option NAMES**: `abilities` is one flat list, so a shared name counts in both
groups and the occupation's own pick is not separately offered.

### `totem` — one animal from the shared `totems` catalog

```yaml
totem: { from: "animal" }                 # its skills and bonuses
totem: { from: "animal", powers: true }   # the Totem Warrior: its giant-form powers too
```

Spirit West's totem-picking O.C.C.s carry this rather than an ability choice,
because a totem grants SKILLS and a chosen ability never does: it grants the
`bonuses`, `psionics` and `magic` blocks and two single values,
`related_skills_count` (F24) and `mdc_from_hp_sdc` (F64). The forty animals are rows in `totems`, not entries in
the class, and `composeClass` folds the chosen row in: its skills are added to
`occ_skills`, or +10% where the class already has one (printed 96), and its
bonuses are summed. `from` must be `"animal"` - the Elemental Shaman has an
element instead, one class per element since F63, and does not take the key. A
class without it is untouched.
`BOOK-INGEST-AUDIT.md` F56.

## Prose and display

```yaml
level_progression:                # display-only wording; numbers go in bonuses
  - { level: 2, grants: ["+1 attack per melee"] }
restrictions: ["No cybernetics"]  # things the class may not do
side_effects: "..."               # drawback mechanics, display only
extraction_notes: "..."           # anything unresolved, for a human to chase
```

## Trackable resources — what a player spends during play

```yaml
trackable_resources:              # optional; omit entirely if the class has none
  - key: uppers                   # stable slug, unique within the class
    label: "Juicer Uppers"        # what the sheet calls it
    max: 3                        # a fixed number, OR
    max_formula: "PE"             # an attribute expression, same grammar as pools
    reset_on: day                 # day | session | never — when it comes back
    note: "+1 attack, +2 initiative, 4 minutes"   # display only
```

A countable thing the class hands out that is not a pool, not a skill and not a
power — doses, charges, uses per day. The sheet draws one box per class that
declares any, and nothing at all for a class that does not.

**Omitted and empty are different.** No key means nobody has looked at this
class yet. `trackable_resources: []` means someone read the book and it has
none. Both render nothing; only the second one says so.

**Every value comes from the book, like every other number here.** This key is
tempting to fill from memory because the mechanics are famous — Juicer uppers
are the stock example and appear in NO imported Juicer's text. Twelve Juicer
classes are imported and `uppers` is in none of them. If the book does not say
it, it does not go here; `extraction_notes` is where an unresolved one goes.

## Variants — one creature, several stages

```yaml
variants:
  - id: hatchling
    name: "Chiang-Ku Hatchling"
  - id: adult
    name: "Adult Chiang-Ku"
    attribute_dice: { PS: "4d6+30" }
    mdc_base: "1d6x1000"
    bonuses: { combat: { attacks: 3 } }
```

A variant overrides a short, closed list of keys — attribute dice, requirements
and maximums, the pool bases, `bonuses`, and a few scalars. **It can also ADD
skills**, which is the shape a book prints as a common course plus a per-stage
supplement:

```yaml
  - id: stage-b
    name: "Stage B"
    skills_additional:            # UNIONED onto the parent's skills, never replaces
      occ_skills:
        - { name: "<a skill the parent lacks>", base: 40 }
    related_skills_count: 3       # moves the number of related picks, nothing else
    skill_overrides:              # restates a skill the parent ALREADY grants;
      - { name: "<a parent skill>", base: 60 }   # naming an ungranted one is an error
```

What a variant still **cannot** do: take a parent skill away, or override
`xp_table`, `natural_abilities`, `special_abilities`, `magic` or `psionics`.
Those stay shared, and a variant naming any of them is warned about and
ignored. `VARIANT_OVERRIDES` in `js/parser.js` is the list, and
`apps/character-creator/docs/leveling.md` → *Classes that come in stages* documents every key on it;
read that rather than a copy here (`BOOK-INGEST-AUDIT.md` F31).

**A variant is not a second body.** Two forms a character changes between in play
- a Nightbane's Facade and Morphus - are `second_form`, below.

## A second body — `second_form`

```yaml
second_form:
  name: "Morphus"                 # required; the sheet's toggle label
  first_name: "Facade"            # required; what the class's own block is called
  bonuses:                        # a bonuses block, in the second form only, ON TOP
    attributes: { PS: 10, PE: 10, Spd: 10, PP: 6 }   # of the first form's
    pools: { sdc: "2d6x10" }      # sdc and hp ONLY; at_level is refused
    combat: { initiative: 1, strike: 2, parry: 2, dodge: 2, roll: 3, pull_punch: 3, attacks: 1 }
    saves: { spell_magic: 4, ritual_magic: 4, psionics: 3, disease: 3, horror_factor: 3 }
  hit_points_base: "P.E. x2 + 2d6 per level"   # REPLACES hit points, read against
                                               # the second form's P.E.
  horror_factor: 6                # the second form's base; results add to it
  horror_factor_max: 18
  traits_from: morphus            # the catalog its generated results come from
```

The class's own block (`attribute_dice`, `sdc_base`, `hit_points_base`, a
top-level `horror_factor` if the first form projects one) is the **first** form.
Every malformed key is a parse ERROR. `combat` and `saves` keys here must be ones
the sheet draws, like any class bonus - the same smoke check reads them. Composed
like `horror_factor` (race wins; an O.C.C.'s falls through; a superseding one
replaces it); not overridable by a variant. What a character rolled for it lives
in `characters.second_form`. Full reference:
`apps/character-creator/docs/race-and-occupation.md` → *A second body*.

## What a skill itself grants

Not frontmatter — it lives on the catalog row, in `skills.bonuses`, in this
same `bonuses:` shape. Boxing is "+1 attack per melee, +2 parry & dodge, +1
roll, +2 P.S." and the class file says nothing about it.

So **do not fold a skill's bonus into the class's `bonuses:` block.** The app
adds both, and writing it in the class as well double-counts it. See
`catalog.md`.

## Body

```markdown
## Lore

Shown to the player when they pick the class.

## GM Notes

Hidden from players.
```

`## Lore` missing is a warning. Any other `##` heading is kept in
`data.sections` and shown on the class detail.
