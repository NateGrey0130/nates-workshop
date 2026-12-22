# Dead Reign Sourcebook 2: Dark Places — survey

**Status:** `imported` — all four zombies (Bug Boy, Worm Meat, Sewer Crawler, Impersonator) and their S.D.C. by location (2026-12-21), and four animals: tiger, feral hog, bear and African lion (2026-12-22). The mountain lion is the Cougar row of *Endless Dead*, which carries this book's figures in a note. One note is held: the Blow Fish modifier waits on a core Sloucher row. System `dead-reign`. (surveyed 2026-12-20)

**Rows citing this book:** creatures 8

Slug `dead-reign-dark-places`. Cached 2026-12-20, 66 PDF pages, **text layer**.
Copyright 2009; the copyright page (printed 2) prints PDF Edition - September
2015. Back cover: Cat. No. 232, $12.95. Written by Kevin Siembieda; the
Impersonator Zombie by Steven Dawes and Kevin Siembieda (printed 3).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

A sourcebook for **Dead Reign** (`dead-reign.md`): GM-side material — night and
travel survival, four new zombie types, encounter and loot tables, sewer and
flood hazards. It adds no class, skill, spell, psionic power, NPC or vehicle.
Every rule it adds modifies the core game's baseline in `dead-reign.md` →
*Game system*.

## Page offset

From `scripts/books.json`:

`page_offset: 1` — cache file page = printed folio + 1, so printed folio F is
`p<F+1>.txt` and `read-columns.py <F+1>`. `printed_pages` 64.

Verified off the folio line of all 66 files: p002 = 1 through p065 = 64, no
exceptions. Pages ending in a pull-quote attribution (cache p020, p024, p026,
p060, p065) carry their folio a line or two higher. Cache p001 is the front
cover, p066 the back cover; p006 (printed 5) is art with a folio only.

Text layer quality: two welded pages — p015 (printed 14, *A Christmas Yarn*
and the Bug Boys introduction interleave by column; readable, nothing lost) and
p066 (back-cover blurb). Curly quotes and dashes throughout: strip before SQL.

## The book's authority tables

| page | table | states |
|---|---|---|
| **4** | *Quick Find Table* | page of every rule and table in the book, including the emotional-shock save (13); the cleanest index of the rules below |
| **4** | Contents (same page, above the Quick Find) | chapter list, matches the section headings |

No authority table decides playability: the book offers nothing playable. Nothing
has a cost (`Cost:` 0 hits, `$` only on the back cover), so nothing is
reconciled.

## Inventory

Counted by structure over all 66 cached pages, not by reading prose. Page
numbers are printed folios.

| section | printed pages | what is there |
|---|---|---|
| Dark Places / Surviving the Night | 6-10 | night tactics; 0 stat blocks |
| Bright Lights, City Streets | 10-12 | moving-light zombie encounter table, 15 bands |
| No Place Like Home | 12-13 | one save rule |
| A Christmas Yarn | 14 | rumours, no mechanics |
| New Types of Zombies | 14-28 | **4 stat blocks** (Bug Boy, Worm Meat, Sewer Crawler, Impersonator Zombie R.C.C.); Blow Fish as a one-line modifier; 5 insect parasites as rules only |
| Travel in the World of the Dead | 28-31 | road hazards, swarm rule |
| On the Right Track | 31-40 | rail rules; Random Destination (~30 bands), Weapons Found Along the Rails (**21 bands with damage**), Items Found Along Railroad Tracks (~46 bands), 101 Random Boxcar Contents (~100 bands) |
| Encounter tables | 40-50 | rural rails (~23 bands), urban rails (~25), station/downtown (~10), Cavalry Rescue (~20), open countryside (~33); **7 distinct animal quick-stat blocks** (wolf, fox, bear, mountain lion on 40-41 and repeated on 42 and 49; African lion and tiger 43; feral hog 49) |
| The Urban Underground | 50-59 | sewer zombie mix (7 lines) and encounter table (20 bands), flood rules, flood-borne zombie table (8 bands), polluted-water illness table (10 bands) |
| Heart of Darkness | 60-64 | human villains, live bait, survivor guilt; 0 stat blocks |

### The zero categories, and how each was checked

- **Classes: 0.** `O.C.C. Skills` 0 hits, `Experience` 0 hits, `O.C.C` 0
  hits. `R.C.C.` 4 hits, all on printed 27 (the Impersonator, a monster — see
  *Classes*). The people groups in the encounter tables (Shepherd of the
  Damned, Hound Master, Road Reapers, Retro-Savages, Zombie Master, Death Cult)
  are core-book types named without stats.
- **Skills: 0.** `Base Skill` 1 hit (printed 27, the Impersonator's racial
  mimicry, base 70%); `per level` 1 false hit (printed 8). No skill with a base
  and a per-level increase.
- **NPCs: 0.** `Alignment:` 4 hits, the four zombie blocks (18, 22, 24, 27).
  The pull-quote narrator (Road Reapers leader) has no stats.
- **Vehicles: 0.** Motorcycle and bicycle appear only as random finds (37);
  `Payload`, `Rate of Fire`, `Range:` 0 hits each.
- **Spells, psionics, magic: 0.** `Spell` 2 hits, both the heading *Rain Spells
  Trouble*; `Psionic` 0; `I.S.P.` 1 (trademark list). The core game has neither
  (core p.187-188).
- **Gear with costs: 0.** The weapons table prints damage and no price; the
  salvage and boxcar tables print neither.

## Rules it adds or changes

One line each, printed page first. *Code?* says whether the character creator
would need code to carry it; almost all are GM-side play rules.

- **p.6-10** — a carried light makes its bearer a beacon for zombies at night; tactics only. No code (GM-side).
- **p.11-12** — percentile table of zombies drawn to a moving light. No code (GM table; The Table could host it).
- **p.13** — Save vs Momentary Emotional Shock on meeting a zombified loved one: D20 against half M.E.; success costs initiative and one attack, failure costs initiative, Perception, 20% Spd, 1D4 attacks, 5 to combat and 25% skills for 1D4 melees. No creator code; a sheet would need a derived *half M.E.* save line to show it.
- **p.15** — Bug Boy infestation: 2D6 insects transfer per melee round of contact, doubled when grappled, more per extra round held; 2D6 onto a striking fist or weapon. No code (creature rule).
- **p.15-16** — Revulsion Reaction table after failing the Bug Boy's H.F. 16. No code (GM table).
- **p.16** — gnats in the mouth: 01-50% gag, save vs involuntary vomiting. No code.
- **p.16-18** — penalties for bedbug, flea (with allergic reaction), lice and tick bites; tick removal and 01-66% infection odds. No code.
- **p.20** — Worm Meat bite: save vs disease at -3, P.E. bonuses apply. No code (uses the existing disease save).
- **p.20-21** — Worm Meat / Sewer Crawler infection symptoms and penalties table, mild through Worm Rot and Zombie Rot. No code.
- **p.22** — permanent side-effects table after surviving an infection coma; one result turns the character into a Half-Living. Would need code only if a side effect is recorded on the sheet (the Half-Living is a core O.C.C., so the change is a class swap mid-play).
- **p.23** — Sewer Crawler swimming: surface only, double crawl speed, sinks in deep water. No code (creature rule).
- **p.28** — Blow Fish: Sloucher stats, -5 to every hold, pin and entangle. No code (creature modifier).
- **p.30** — swarming: a lone zombie joins a passing group 01-60%, a larger group 01-80%; urban groups 3D4. No code.
- **p.32** — rail corridors: a 15-60 ft cleared strip each side of the track that zombies avoid, wider with more tracks. No code.
- **p.33** — rail travel movement: Spd -30% on ties, half on gravel; bicycling -12%, Prowl -25%; vehicle piloting -20% above 35 mph, doubled above 50 mph or when evading. No creator code (situational skill penalties at play time).
- **p.35-36** — Weapons Found Along the Rails: 21 improvised weapons and found guns with damage. Data, not code (see *Extraction plan*).
- **p.52-53** — sewer zombie population mix and sewer encounter table. No code.
- **p.56-57** — flash floods: current sweeps characters 1D6x100 or 2D6x100 yards with speed, attack and skill penalties; consequences include 5D6 damage and gear loss. No code.
- **p.57** — zombie types swept in by floodwater, 8 bands. No code.
- **p.57-58** — drowning: breath-holding times and resuscitation. No code.
- **p.58** — zombie washouts: heavy rain clears tunnels of the dead for a time. No code.
- **p.58-59** — Random Illness from Polluted Water, 10 entries, after a failed save vs disease. No code.
- **p.60-61** — live bait and bait-shack practices; distraction lasts 4D4x10 minutes or 2D4+4 hours. No code.
- **p.64** — survivor guilt: advice, no mechanic.

None of these needs the creator to change. The only character-facing one is the
p.13 save, and it is rolled in play, not at creation.

## Classes

None. The **Impersonator Zombie R.C.C.** (stats p.27-28) is formatted as an
R.C.C. — attributes, a *Skills of Note* list of eight fixed percentages,
special abilities — but it has no experience table, no skill selection and no
player-character option; p.27 makes it a variant Thinker (about one in ten),
and its Thinker abilities are by reference to the core book's Thinker Zombie
R.C.C. (core p.48-49), itself a monster. It belongs in `creatures`, not
`classes`.

## Catalog diff

Run against **production** (`--remote`) on 2026-12-20: creatures 1175 rows,
gear 6182 rows. There is no `dead-reign` value in any `system` CHECK yet
(`db/schema.sql`, `creatures.system` allows rifts, palladium-fantasy,
nightbane, heroes-unlimited, both), so every match below is a row of another
game.

### creatures: 17 entries — matched 1, missing 16

`node scripts/catalog-diff.mjs --remote --table creatures --entries drdp-creatures.json`

Every nearest match by edit distance is unrelated (Bug Bears, Worm Wraith, Gut
Crawler, Wulf and the like). Hand-checked by name against production:

| book prints | production holds | verdict |
|---|---|---|
| Bug Boy, Worm Meat, Sewer Crawler, Impersonator Zombie | nothing (Worm Zombies, Wormwood p.137, is a different creature) | **true gap**, 4 rows with stat blocks |
| Blow Fish | nothing | not a row: a modifier on the core Sloucher; a note on that row |
| Wolf | Common Gray Wolf (Canada p.146) | same H.P. 4D6+6 and S.D.C. 2D6+20: reuse, not a new row |
| Fox | Red & Gray Fox (Canada p.145-146) | same 3D6 / 1D6+6: reuse |
| Bear | Black Bear, Brown, Grizzly, Polar (Canada p.143-145) | S.D.C. the same, H.P. 1D4x10+10 here against 1D4x10: Dead Reign's own row or a note |
| African Lion | African Lion (Africa p.127-128) — the one name match | **disagrees**: 5D6+20 H.P. / 4D6+20 S.D.C. here, 1D6x10 / 40 there; a Dead Reign row |
| Mountain Lion/Cougar/Puma | nothing | **true gap** |
| Tiger | nothing (only Tiger Shark, Flying Tiger and monsters) | **true gap** |
| Feral Hog/Wild Pig | nothing (Pig Demon only) | **true gap** |
| Bedbugs, Gnats, Fleas, Head Lice, Ticks | nothing | not rows: parasites with penalties and no stat block |

True creature gaps: **4 zombies and 3 animals (mountain lion, tiger, feral
hog)**, plus a decision on bear and African lion, whose printed values differ
from the Rifts rows.

### gear: 22 entries — matched 1, missing 21

`node scripts/catalog-diff.mjs --remote --table gear --entries drdp-gear.json`

Matched by alias: Pocket knife → Pocket Knife (RUE). The 21 missing are the
weapons table's bands, most printed as a pair or trio of items sharing one
damage line (crowbar or sledgehammer; bat, axe handle or timber). Hand-checked
against production:

| book prints | production holds | verdict |
|---|---|---|
| shovel, heavy chain, pipe or rod, short pipe, rake/broom/stick, machete/hatchet/short sword | Shovel, Heavy Chain, Club/Stick/Pipe, Machete, Hatchet, Short Sword (HU p.193-218, Nightbane p.205, RUE) | false gaps by kind; the book's damage is its own (found, rusty) |
| .38/.45 revolver, 9 mm pistol, shotgun | many named HU/Nightbane revolvers, 9mm pistols and shotguns | false gaps: generic found guns, no model |
| hunting rifle | nothing generic | near gap, but a found-loot line |
| crowbar/sledgehammer, large knife/screwdriver, bat/axe handle, rail clamp, spring/bolt piece, liquor bottle, broken bottle, brick, half brick, rail spike, road flare | nothing | gaps only as improvised-weapon rows |

There is no true gear gap worth a row: the table is a **random loot roll**
whose damage values are improvised-weapon damage, not catalog items with a
price. If it is carried, it is as GM table data, not as 21 `gear` rows.

## Extraction plan

Nothing is extracted until the `dead-reign` system exists (`dead-reign.md`
gap: schema + code). Once it does:

1. **4 zombie creatures** from pp.18-19, 22-23, 24-25, 27-28 — attributes,
   H.P., main-body and head S.D.C., A.R., H.F., P.P.E., attacks, bite damage,
   skills note, bonuses and penalties, natural abilities. One PR. They need the
   per-location S.D.C. the core survey flags for every zombie.
2. **3 animals** (mountain lion, tiger, feral hog; pp.41, 43, 49), and a ruling
   on bear and African lion (new Dead Reign rows, or notes on the Rifts rows).
   Same PR as the zombies.
3. A **Blow Fish note** on the core Sloucher row once that row exists.

What is deliberately left, with the reason for each:

- Wolf and fox — production already holds them with the same values (Canada).
- The 21-band weapons table and the salvage, boxcar and destination tables —
  random loot without prices; GM table data, not catalog rows.
- The five parasites — penalties without stat blocks.
- Every encounter, hazard, flood, illness and infection table — GM-side play
  rules; the creator has no table for them.
- The emotional-shock save (p.13) — rolled in play, not at creation.

## Gaps to file

1. The `dead-reign` system value (owned by `dead-reign.md`; this book's rows wait on it).
2. Four zombie creatures (Bug Boy, Worm Meat, Sewer Crawler, Impersonator Zombie R.C.C.), pp.14-28, need per-location S.D.C. in `creatures`.
3. Three animals missing from every game: mountain lion/cougar/puma (p.41), tiger (p.43), feral hog (p.49).
4. Bear (p.41) and African lion (p.43) print values different from the Rifts rows: new rows or notes, a ruling to make.
5. GM tables (encounters, loot, hazards, illness, infection) have nowhere to live in the catalog; a home for them would be new code, not data.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-20 | `pal/docs/dead-reign-survey` | survey written; nothing imported |
| 2026-12-21 | `pal/data/dead-reign-dark-places-zombies-a` | 2 creatures (Bug Boy p.14-19, Worm Meat p.19-23), 8 attacks and 16 `creature_locations` rows (`~689-`, `~690-`); creatures +2. The Revulsion Reaction, pest, infection-symptom and permanent side-effect tables ride as facts in `natural_abilities`: no new finding, the shape of `BOOK-INGEST-AUDIT.md` F147 (a roll table has no catalog home). Applied `--remote` before the merge |
| 2026-12-21 | `pal/data/dead-reign-dark-places-zombies-b` | 2 creatures (Sewer Crawler p.23-25, Impersonator Zombie R.C.C. p.25-28, stored as a creature per *Classes*), 8 attacks and 16 `creature_locations` rows (`~694-`, `~695-`); creatures +2. The Blow Fish (p.28) gets no row: it is a modifier on the core Sloucher, and no Sloucher row exists in the repo yet, so its note waits for that row. No new finding: nothing in this batch needs the app to change. Applied `--remote` before the merge |
| 2026-12-22 | `pal/data/dead-reign-dark-places-animals` | 4 creatures (Bear p.41, Tiger and African Lion p.42-43, Feral Hog p.49) and 10 attacks, no locations (`~746-`); creatures +4. The Mountain Lion (p.41) gets no row: it is the Cougar of *Endless Dead*, and Nate ruled on 2026-12-22 to keep that one row, with this book's differing Prowl, Climb and burst figures added to its `skills_note` (`~754-`). Bear and African Lion got their own `dead-reign` rows rather than notes, because their figures differ (below) and a Dead Reign character does not see the Rifts rows; those rows are untouched. No new finding: nothing in this batch needs the app to change. Applied `--remote` before the merge |

### Figures that differ from the held Rifts rows

Read off production (`--remote`) on 2026-12-22, for a later ruling. Nothing was
overwritten.

| animal | this book prints | production holds |
|---|---|---|
| Bear | H.P. 1D4x10+10, S.D.C. 3D6+12, one block for every kind; S.D.C. doubled for Grizzly and Polar | Black 1D4x10 / 3D6+12; Brown 1D6x10 / 3D6+22; Grizzly 2D4x10 / 1D4x10+30; Polar 2D4x10+12 / 1D4x10+32; Kodiak 1D4x10+25 / 1D6x10+30 |
| African Lion | H.P. 5D6+20, S.D.C. 4D6+20 | 1D6x10 / 40 |

### What remains

`node scripts/source-coverage.mjs --remote` (2026-12-20):
`dead-reign-dark-places` is **absent from the BY BOOK list** because no row
cites it (matches *Rows citing this book: none*); the cache is present
(`dead-reign-dark-places (66)`). Production totals: classes 977, gear 6182
(6046 traceable; 125 not-a-book, 7 no-page-range, 3 unknown-book, 1
no-source-book), vehicles 1080, creatures 1175, notable_npcs 1350, all
traceable but gear, skills and psionic powers.

```
BACKLOG       rows an importer created and nobody finished
  gear stubs            13   description still says STUB — created by class import
  skill stubs            6   created by an import and never given a base %, a bonus or a note
  spell stubs           58   level 0 and 0 P.P.E.
  psionic stubs          3   0 I.S.P.
  spell text missing     1   nothing for the codex to show
  psionic text missing   0   nothing for the codex to show
```

None of it belongs to this book, which had no rows on that date. Since
2026-12-22 it cites 8 creatures (the *Ledger*); the counts above are not re-run.

Still owed: the Blow Fish note (p.28), once a core Sloucher row exists; production
held none on 2026-12-22.
