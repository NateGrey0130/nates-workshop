# The catalog

How catalog rows are shaped, filtered, matched and merged.

Part of the [character creator](../README.md) documentation.

---

## Which system a catalog row belongs to


**Skills are tagged with the games whose books print them, since 2026-09-18.**
Until then both skills and psionic powers were deliberately left untagged
(`untag-cross-system.sql`, PR #62): Rifts and Palladium Fantasy share a
multiverse, so a skill was not bound to the book it was first printed in. That
was decided when the catalog held two games. By 2026-09-18 it held four, the
wizard had never let a class into another game's build, and every skill was
offered to every game. A Palladium Fantasy mercenary could pick W.P. Heavy
Military Weapons.
[`db/zzzzzzzzzzzzzzzz-tag-skill-systems.sql`](../db/zzzzzzzzzzzzzzzz-tag-skill-systems.sql)
reverses it for skills, and its header states the rule. In short, a skill is
in a game when:

- a class of that game names it;
- the game's core skill list prints it;
- it has a `skill_system_bases` row for that game; or
- its `source_book` is that game's book.

A skill all four games print stays NULL. So does the `Language:` / `Literacy:`
family (25 rows; Language: All (magical) is a skill and is tagged). Classes
pick a language through "Language: Other" and name it afterwards, so no class
names Dwarven or Gobblely, and tagging them by the rule shut Palladium Fantasy
out of its own languages. The NPC sweep refused 80 more class builds before
they were left alone. 311 skills were tagged and 79 left NULL. `regression.mjs`
pins the 79, so a new skill that arrives untagged fails the run instead of
reopening the leak. The skill stubs `scripts/class-check.mjs` writes are tagged
with the game of the class that names them.

**Still, do not tag from `source_book` alone.** Of the rule's four signals,
it is the only one that never takes a game away. 118 skills cite RUE p.302-303,
including Carpentry, Sniper, First Aid and Horsemanship, which Palladium
Fantasy prints too. Tagging by source would strip them from Palladium
characters.

**What Palladium Fantasy gave up, on purpose:** Hunting and Locksmith. Its own
list prints Track & Trap Animals and Pick Locks, and those stay.

Untagging the psionics is what makes a major psionic's "eight powers from one
category" possible in Palladium at all: the largest category visible there held
six. The psionics chapters stay untagged apart from the game-specific powers
`zzzzzzzzzzzzzzz-retag-game-psionics.sql` restores.

**Gear is the exception and stays tagged.** A laser rifle turning up in a
medieval realm is an event in play, not something every character picks off the
starting-equipment list.
Every catalog row can now say which game system it is for, and the data script
that inserts the row is what says it.

**A mundane row that both worlds have is `both`, and the classes are what find
them.** Clothing, gloves, a uniform, field rations, a riding horse, a hatchet
and a skinning knife were all in the catalog tagged `rifts`, because a Rifts
book was imported first — and the sheet loads its catalog as
`items?system=<campaign>`, which returns NULL, that system, or `both` (plus
the games it also sees: Dead Reign, Beyond the Supernatural and Ninjas &
Superspies also get Heroes Unlimited's and Nightbane's rows, by `ALSO_SEES` in
`js/class-keys.js`, since 2026-12-20). So the
Knight, who is granted clothing, gloves and a riding horse, held three items
whose names its own sheet could not resolve.
[`db/fix-pf-armor-and-cross-system-gear.sql`](../db/fix-pf-armor-and-cross-system-gear.sql)
moves those seven to `both`. This is not a licence to reclassify on sight: the
trigger is a class in the *other* system granting the row outright, which is a
concrete claim that both worlds have the thing. The cost is that `cost` is
credits in Rifts and gold in Palladium Fantasy, and a `both` row has one column
for it — recorded in that script rather than papered over.

**Nothing used to set it.** `gear.system` and `skills.systems` existed, but only
the *class* importer's stub creation wrote them, from the class being imported.
So the 34 items from the first real gear import landed NULL while the stubs
around them said `rifts`, and `/items?system=rifts` — which matched only `rifts`
or `both` — hid every one of them from the character sheet while the wizard
showed all 74. Spells and psionic powers had no system column at all, which is a
real modelling gap: Palladium Fantasy and Rifts have substantially different
spell lists.

| Catalog | Column | Shape |
|---|---|---|
| skills | `systems` | JSON array — `["rifts"]` |
| spells, psionics, enchantments | `system` | one of `GAME_SYSTEMS` (`js/class-keys.js`, eight games), or `both` |
| gear, vehicles | `system` | one of `GAME_SYSTEMS`, or `both` — **these two carry a SQLite CHECK** (widened by migrations 059 and 060, and to the eight by 094) |

**NULL means unrestricted, everywhere.** That is how `skills.systems` has always
read, and it is the honest answer when the book covers every system — `both`
and *unset* both store NULL rather than inventing a restriction. For skills it
is no longer the answer for "the operator does not know": an untagged skill is
offered to every game (eight since 2026-12-20), and `regression.mjs` counts them.

**There are FOUR systems as of 2026-09-13, and the last row above is why they
are split.** `gear.system` and `vehicles.system` are the only two catalog
columns with a `CHECK` constraint naming the allowed values, and SQLite cannot
alter one without rebuilding the table — so their editor dropdowns deliberately
stop at two while the other three take `nightbane` and `heroes-unlimited`. The
same rule keeps the wizard's system picker at two: `S.system` feeds the campaign
POST, and `campaigns.system` is a third CHECK. `BOOK-INGEST-AUDIT` F73 has the
decision and what it would take to lift it.

**Lifted 2026-09-14 (PR #1037), and the paragraph above is kept as the record of
the split.** Migrations 058-060 rebuilt all three CHECKs to admit `nightbane` and
`heroes-unlimited`, every editor dropdown offers them, `campaigns.js` accepts them
and the wizard's picker offers them. **One thing the widening did not change:** a
campaign still sees gear only of its OWN system, `NULL` or `both`
(`functions/api/character-creator/items.js`). Two games printing the same
equipment chapter do not share rows — Heroes Unlimited's 708 are invisible to a
Nightbane campaign, which is why Nightbane imports its own (its survey, D4).

**Heroes Unlimited was added the same way and on the same terms**, one day
later: catalog and classes only, no migration, the two CHECK-constrained
dropdowns and the wizard picker untouched. Its survey is
`docs/surveys/heroes-unlimited-core.md`. A fourth value changed one thing
rather than extending it - picking three systems used to store NULL because
three WAS all of them, and now stores a restriction.

**Dead Reign, Splicers, Beyond the Supernatural and Ninjas & Superspies joined
on 2026-12-20**, before any of their books was imported: migration 094 widened
every system CHECK, `GAME_SYSTEMS` names all eight, and the wizard offers a
card for each. A game with no classes yet says so on the Race step. Every untagged
skill, and every NULL row, now reads as offered to these four too;
their import plans tag what they print.

A book's rows arrive by data script; there is
[no in-app importer](importing-from-pdfs.md#the-route-a-book-takes-now). The
script that inserts a row writes its system in the same statement, `system` or a
skill's `systems`, or leaves it NULL on purpose by the rules above. Nothing asks
for it and nothing fills it in, so a script that omits it ships an untagged row.

**Stamped on INSERT only.** An `INSERT OR IGNORE` leaves a row that already
exists as it was, system included. A correction to a row's numbers from a book
is one claim; reclassifying which system the row belongs to is a much larger
one, and it takes a statement that says so.

The wizard filters spells and psionic powers by the build's system, the same way
it already filtered skills. Rows already sitting at NULL can be classified with
[`db/backfill-gear-system.sql`](../db/backfill-gear-system.sql), which infers from
the source book, only touches rows that are still NULL, and leaves anything it
cannot recognise alone rather than guessing.

---

## Two name matchers, on purpose

`scripts/catalog-match-lib.mjs` and
`functions/api/character-creator/_lib/catalog-merge.js` both normalise catalog
names and both decide whether two names are the same thing. **They must not be
unified**, and the reason is not historical accident:

| | `catalog-merge.js` | `catalog-match-lib.mjs` |
|---|---|---|
| used by | the merge UI, to **suggest** | the import tooling, to **act** |
| tuned | generous | strict |
| a false positive costs | a glance | a corrupted catalog |
| ambiguity | scored and ranked | refused |

`catalog-merge.js` says so itself: *"Deliberately generous - a false suggestion
costs a glance, a missed duplicate costs a wrong catalog."* That is exactly
right for a human-reviewed list and exactly wrong for an unattended import,
where the generous reading is what collapsed `Bio-Regenerate (self)` onto
`Bio-Regeneration (Super)` and produced confident corrections to rows that were
already right.

The shared primitive is small - lowercase, drop parentheticals, fold `&` -
and the policies built on it are opposites. Unifying them would mean one of the
two silently changing behaviour, and the merge UI's behaviour is pinned by the
smoke test while the import's is pinned by 21 cases drawn from real failures.

## The catalog field config

`js/catalog-fields.js` is one declarative description of every editable catalog,
imported by both the browser and the Workers runtime. It is the single place that
knows what a row looks like:

- the catalog editor builds its table and its row form from `fields`
- `catalogs/rows` validates and coerces against `fields`, and **builds its SQL
  from the config rather than from anything a caller sent** — a caller names a
  catalog key, never a table or a column
- the duplicate finder reads each catalog's table, key and columns from it

A data script does not read it: the script names its own columns, and only the
schema checks them.

Adding a column means adding it in one place. Two details that are easy to miss:

- **`blankAs` mirrors a `NOT NULL DEFAULT` in the schema**, and its absence is
  just as meaningful: a nullable number the book does not state stays `NULL`,
  because "this item has no A.R." and "this item has A.R. 0" are different
  claims and the sheet renders the second one. `skills.base`,
  `skills.per_level`, `spells.level`, `spells.ppe` and `psionic_powers.isp` are
  all `NOT NULL DEFAULT 0`, so an empty form field has to coerce to `0`, not
  `NULL`. Without it the insert fails a constraint.
- **`allowOther` on a `select`** keeps a stored value that is not one of the
  options selectable, instead of silently rewriting it. Psionic categories use
  it, because a later book may add one the core four do not cover.

`gear` is the odd catalog: unique on `slug` rather than `name`, and it has no
`source` column. Both facts live in the config.

Editing or hand-creating a row sets `source = 'manual'` where the table has that
column, so curated data can be told from scripted data: a book's data script sets
`source` itself, normally to `import`. The mark protects nothing by itself. A
data script that updates rows has to leave the `manual` ones out in its own
`WHERE`.

### What a list row shows

Four columns, chosen **per row** rather than per catalog: the first four fields
that row actually fills, in config order. Gear is the reason. A rifle, a suit of
armour and a backpack have almost disjoint useful columns, so no fixed set of
four can serve all three — the old rule took the first four fields and dropped
the blanks *among them*, which for gear meant slug, system, category and weight
on every row, while cost, damage, A.R. and M.D.C. never appeared at all.

Three details that make it read well:

- **The unique key is rendered separately**, not counted in the four. On gear
  that is the slug, which is identity rather than a statistic, and letting it
  take a slot cost every weapon its damage column.
- **`0` is not empty.** A skill's `base` of 0 means non-percentile (W.P.s, hand
  to hand) — a fact about the skill, not a missing value. A `systems` of NULL
  *is* skipped, because it means "both" and is true of nearly every row.
- **Long values are clipped to 48 characters.** Books write damage as a
  sentence; the JA-11's runs to 140 and would swallow the row it is summarising.

The upshot is that a row says only what it knows. The seeded psionic powers have
no range, duration or `min_tier` at all, so they show category and I.S.P. and
stop — and `min_tier` will appear on its own the first time a book states one.

---

## A category restriction may name a skill from elsewhere

The catalog files each skill under exactly one category. The books do not: they
file a skill under whichever category a given class spends its pick from, so
*"Espionage: Wilderness Survival only"* is an ordinary line about a skill the
catalog calls Wilderness.

`categoryAllows` used to find the entry matching the skill's catalog category
first, so the name never matched and the restriction did nothing. Ten classes
named a skill this way; for eight it was harmless, because the skill was
reachable through another category the class also granted. **The two Elemental
Fusionists lost Writing and Lore: Cattle & Animals outright** — the books grant
them and the wizard would not offer them.

An `only` entry now matches **by name, whatever category the catalog files the
skill under**, which is what the book means: you may spend a pick from that
category on this skill.

It is **bounded by the class also listing the skill's real category**. Without
that bound an `only` entry would reach a skill from a category the class never
granted at all, which is wider than any book says. Every real case clears it:
a class naming a skill under a neighbouring category grants that neighbour too,
which is checked across all eleven.

"Lists the category" is deliberately not "that category's own restriction admits
the skill". Both Elemental Fusionists grant Technical with an `only` list that
does not carry Writing and name it under Communications instead — requiring both
would refuse the very skill this exists to reach. The more specific statement,
the one naming the skill, wins.

Everything else is unchanged — an `only` list still refuses a name it does not
carry, and a category the class never granted is still refused.

**`except` deliberately does not work this way.** An `except` naming a skill
from another category still excludes nothing, because the skill was never
offered in that category to begin with. Making it grant would be the opposite of
what an exclusion is for.

One change covers the wizard's picker, the server-side validator and the
level-up pick check, because all three call `categoryAllows` — the pair that
drifted once already.

`class-check` reports three shapes, and it VERIFIES the bound rather than
assuming it:

| Section | Meaning |
|---|---|
| `cross-category` | An `only` naming the skill, and the class lists its real category. Works. Shown so it reads as deliberate rather than as a typo. |
| `unreachable` | An `only` naming the skill where the class does **not** list its real category. The class grants a skill nobody can take. A real defect. |
| `no-op except` | An `except` naming a skill from another category. Excludes nothing. Harmless, but the category is probably wrong. |

The bound is checked **within the same skill group**: a category granted only to
`secondary_skills` does not make an `occ_related_skills` restriction reachable.

None of the three sets the exit code, for the same reason the missing-row
restrictions do not - they are findings about the books, not a file the parser
rejects.

---

## A skill can grant more than a percentage

Physical skills are not only percentile. Boxing is *"+1 attack per melee, +2
parry & dodge, +1 roll, +2 P.S., +3D6 S.D.C."*; Wrestling, Body Building,
Running, Athletics, Acrobatics and Gymnastics all print bonuses of the same
kind. The catalog had nowhere to put them, so a character who took Boxing gained
nothing from it — of 22 Physical rows exactly one recorded its bonuses, as free
text in `note`, which nothing reads.

`skills.bonuses` holds them, in **the same JSON shape a class's `bonuses:` block
uses**, validated through the same `validateBonuses()`:

```json
{ "attributes": { "PS": 2 }, "combat": { "attacks": 1, "parry": 2, "dodge": 2, "roll": 1 } }
```

Sharing the validator is the point: a skill cannot express a bonus a class
could not, so `derive.js` needs no new cases and `combat`/`saves` stay the open
sets they already are — `roll` needed no schema change.

**Dice values and `pools` are refused for a skill**, unlike for a class. A class
rolls its dice bonuses once at creation and stores what they came up
(`attribute_bonuses`, `rolled_bonuses`); a skill can be taken at any level, so
there is no equivalent moment. Accepting them would store Boxing's *+3D6 S.D.C.*
and silently never apply it, which is the failure this column exists to end.
They stay in `note` until skill dice are rolled at acquisition.

### Where they are applied

`composeClass()` folds them in **last**, after the two classes are one and after
chosen abilities — a skill's bonus is neither class's, and an ability granting
bonuses of its own must not be able to read one. The merge is `sumBonusGroups`,
the same function that merges an R.C.C. with an O.C.C., so a class and a skill
both granting +2 P.S. give +4 rather than one quietly winning.

`skillRows` is optional and **null means "this caller does not know the
character's skills"**, which is deliberately different from an empty array
meaning "it has none": the first leaves the composed class untouched. The rows
come from `_lib/skill-bonuses.js`, which resolves through `catalog_redirects`
for the same reason class markdown does — without it, merging two catalog rows
would strip the survivor's bonuses from every character holding the old name.

Wired at the two paths that produce a character's numbers: the sheet endpoint
(`characters/[id].js`) and `loadCharacterClass()` in `_lib/class-loader.js`,
which the XP, level-up, picks, variant and create endpoints all go through.

The wizard is a third path and works differently. `composeClass()` runs on the
**Class** step, before a single skill is chosen, so there is nothing to fold in
at that point. `skillBonusClass()` in `app.js` does it at read time instead,
taking the held skills from `takenNames()` — the same source the pickers use, so
a skill counted here is exactly one the wizard shows as taken. `/catalogs`
returns the `bonuses` column for that reason.

The Attributes step names the source, because once skills fold into the same
block *"+2 from Glitter Boy"* is a lie whenever the +2 is Boxing's. It reads
`from <class>`, `from skills taken`, or `from <class> + skills taken`.

The **sheet** does the same, for attributes and for the combat and save
tooltips. `derive.parts()` takes an optional class-only bonuses block and
reports `from_class` and `from_skills` separately; omit it and everything lands
in `from_class`, which is what every caller did before skills could grant
anything. The endpoint sends `class_bonuses` alongside `bonuses` by composing
twice, because the two halves cannot be recovered from the total.

```
# OF ATTACKS   +2 from attributes, +1 from Cyber-Knight, +1 from skills taken
PARRY          +2 from skills taken
```

**A dice bonus and a flat one on the same key are counted in two parts.** Where
a class grants an attribute as DICE and a skill grants the same attribute FLAT,
the two merge into one list. The dice are rolled once at creation into
`attribute_bonuses`; the flat half is counted at render by `classBonuses`, the
way a bare number is. Combat and save keys follow the same rule - a Godling's
1D4 initiative is rolled and stored, and a flat +3 beside it counts at render.

**This paragraph said the opposite until `BOOK-INGEST-AUDIT.md` F60:** that the
flat half was *rolled together* with the dice so it would not be lost, and that
combat and save bonuses were flat on both sides. No code path ever rolled a
skill's bonus, and the wizard rolls the race half, the occupation and the totem
each on its own, so a list's flat half was in no roll and the total dropped it
- a Juicer's skills-granted +5 P.S. among them. Three published classes carry
combat or save dice. Counting the flat half at render cannot double-count a
stored roll, because no stored roll in production held one (checked 2026-09-11).

---

## Merging duplicate catalog rows

A data script's `INSERT OR IGNORE` dedupes on an **exact** name (gear on its
`slug`). That is the right default and it
misses a whole class of real duplicate — importing the Rifts skill chapter
(pp. 26–34) produced **ten** pairs it could not see, because the book and the
hand-seeded catalog name the same skill differently:

```
Skin and Prepare Animal Hides  /  Skin & Prepare Animal Hides
Lore — Demons and Monsters     /  Lore: Demons & Monsters
Mathematics — Basic            /  Basic Math
Tracking                       /  Tracking (people)
Laser                          /  Laser Communications
```

**Find duplicates** in the catalog editor normalises punctuation, ampersands,
separators, spacing and bracketed qualifiers, then suggests pairs. Nothing
merges automatically; you confirm each one, seeing both rows' numbers side by
side.

The button carries a **count badge**, fetched whenever a catalog loads, so a
duplicate surfaces without anyone thinking to look. It counts only the two
trustworthy tiers — a badge including the loose one would never reach zero, and
a badge that never reaches zero teaches you to ignore it. The looser number is
in the tooltip.

Results are grouped by confidence, because the tiers are **not** equally
trustworthy. Measured against the real 138-row catalog:

| Group | What it means | Precision |
|---|---|---|
| Same name, different punctuation *or spacing* | identical once normalised | no false positives |
| Same words, reordered or inflected | `Basic Math` / `Mathematics — Basic` | no false positives |
| One name contains the other | `Laser` / `Laser Communications` | **~40%** — read these |

That last group is unavoidably ambiguous: `Chemistry` / `Chemistry — Analytical`
and `Demolitions` / `Demolitions Disposal` look identical to it and are genuinely
different skills. It is a judgement aid, not an oracle.

Spacing was added to the top tier after `Back Pack` / `Backpack` turned up in the
real gear catalog scoring **0.75** — filed in the loosest group, which is where a
genuine duplicate goes to be ignored, and below the threshold the badge counts.
Two names identical once spaces are removed are not similar names; they are one
name typed two ways.

**What a merge does** differs by catalog, because references do:

- **Skills, spells, psionics** are referenced *by name* inside characters' JSON
  columns, so every character holding the losing name is rewritten. A character
  holding **both** names has them collapsed into one, or the validator would
  then flag it as a duplicate skill.
- **Gear** is referenced *by slug* through `character_items.gear_slug` (by id
  until migration 046) and the party stash's `campaign_items.gear_slug`, so
  those foreign keys are repointed instead. An NPC library entry holds the slug
  inside its `sheet` JSON, where no foreign key guards it, so the merge rewrites
  it there too. Skipped, every later pull of that entry would fail.
- A **skill's or psionic power's per-game numbers** (`skill_system_bases`,
  `psionic_system_costs`) move to the keeper. Where both rows have numbers for
  one game the keeper's stay and the loser's are dropped. The answer lists both,
  as `per_game_moved` and `per_game_dropped`.
- The losing row is then deleted, all in one batch.

A character's JSON and a library entry's `sheet` are rewritten only while they
still hold the text the merge read. One saved in between keeps that save: the
merge reads it again and tries once more. If it was saved again by then, the
answer names it in `skipped` and the codex says so. Mend that one by hand,
because the row it cites is gone.

**Class definitions are reported, never rewritten.** Class markdown is
frontmatter plus prose, and a blind string replace would hit lore text as
readily as a skill list — so a merge tells you which classes still mention the
old name and leaves the edit to you, in a data script.

### Retired keys keep resolving

Reporting alone was not enough, and the way it failed is worth knowing.

Class markdown cites gear by **slug** in `equipment_starting[].item_id`, and
skills, spells and psionics by **name**. Merging away a row those cite left the
citation pointing at a key that no longer existed — and nothing raised an error:

| What you did next | What actually happened |
|---|---|
| Built a character from that class | the item degraded to a bare custom line, no stats |
| Re-imported that class | the stub the merge deleted came straight back |

Both quietly undo the merge. Found the first time it mattered: merging the
hand-seeded `ja-11-energy-rifle` stub into the book's real JA-11 entry
repointed both characters correctly, while the Juicer went on naming the
deleted slug.

So a merge now leaves a **redirect** — a row in `catalog_redirects` saying where
the key went — and the two places that resolve a key fall through to it:

- `crossReference()` treats a redirecting key as **found**, so no stub is created
- the wizard's `findItem()` resolves starting gear through it

Renaming a key by hand in the catalog editor records one too, for the same
reason: it breaks exactly the same citations a merge does.

Three properties worth knowing:

- **A redirect claims its key.** Creating a row with a key that redirects is
  refused with a 409 naming the target — otherwise the new row would silently
  shadow the forwarding address, which is the ambiguity this exists to remove.
- **Chains collapse.** Merging a row that other redirects point at moves them
  onto the survivor, so nothing dangles at the first hop.
- **They are listed and removable** on the catalog page's **Redirects** panel.
  Removing one frees the key and breaks any citation still relying on it.

Keys are matched case-insensitively (`COLLATE NOCASE`), matching every other key
comparison in the app; a merge never files a redirect for a key the surviving
row already answers to.

---

## An item with no price stores no price

**A `NULL` `cost` is a finished row, not an unfinished one.** Decided
2026-09-07. Books print items with no price constantly - issued military kit, a
unique artifact, a machine no market sells - and `vehicles` makes the case even
better than `gear` does: several Triax vessels print *"Black Market Cost: Not
available"*, which is a real answer and is not a number.

So the rule is: **if the book printed no price, store none.** A figure invented
to fill the column is indistinguishable from one the book gave, and nothing
downstream can tell them apart afterwards - which is the same reason estimated
rows are barred from carrying damage or M.D.C.

`cost_note` is **welcome beside a NULL cost and never required.** A book that
says *"priceless"*, *"not available"* or *"varies"* has given you something to
store; a book that says nothing has not. Neither is a defect.

**`source-coverage.mjs` no longer counts these as backlog.** It counted them
until 2026-09-07 under *"rows an importer created and nobody finished"*, which
was the wrong heading for them - the importer finished; the book was silent.
They are still counted, under **NO PRICE, AND THAT IS FINE**, because the
number staying visible is useful and calling it owed work is not.

### This does NOT abolish the estimate tier

The opposite decision exists on purpose for a narrow case, and the two are easy
to confuse. An item a table needs to **buy** - clothing, food - that no source
prices anywhere gets a figure plus the exact marker `Estimate - no published
price found` in `cost_note`. That is an **opt-in, marked, replaceable** guess,
described under *A third tier, for what nothing publishes* in the README and
enforced by the smoke test, which refuses to let an estimated row carry a
combat number or a weight.

**`NULL` is the resting state; an estimate is an upgrade somebody chooses and
signs.** What is never right is a bare number in `cost` for a price no book
printed and nobody marked.
