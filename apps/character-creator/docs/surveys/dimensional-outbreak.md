# Rifts Dimension Book 12: Dimensional Outbreak — survey

**Status:** `imported` — every step of the extraction plan is in: all of Demon Magic (printed 178-191, 62 rows: levels one to fourteen and the two Spells of Legend), all 8 gear rows (printed 34-35 and 136-138), all 15 vehicles (printed 33, 124-140 and 150-164), the 4 optional classes (printed 110-114 and 166-177), 6 creatures (printed 114-124 and 169-172; the 3 planet defenders of 107-108 are held from Dimension Book 6) and all 13 notable NPCs (printed 18-144). What was left out, and why, is under *Extraction plan* and *What remains*. (2026-12-04)

**Rows citing this book:** classes 4, gear 8, vehicles 15, spells 62, notable_npcs 13, creatures 6

Slug `dimensional-outbreak`. Cache built from
`Rifts- Dimension Book 12 Dimensional Outbreak.pdf`, 194 PDF pages, **text
layer**. First printing March 2010, copyright 2010 (cache p004).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

`page_offset: 1` (for `scripts/books.json`): printed folio F is cache `p(F+1)`,
`pymupdf` index F, `read-columns.py F+1`. Folios agree at cache p009 (8), p046
(45), p100 (99), p150 (149) and p190 (189), and renders of cache p006-p008 and
p179-p180 print 5-7 and 178-179. No second offset region was seen.
`printed_pages: 192`: cache p193 carries folio 192 (advertising), p194 is the
back cover. Rules content ends on printed 191.

Text-layer damage, from the manifest (cache pages):

- `welded_pages`: 53 (printed 52) and 126 (125, a Demon Fleet stat page).
- `corrupt_pages`: 42, 53, 126, 128, 132, 134, 139, 178, 179, 188, 190, 192.
  Several are vehicle and spell pages.
- `substituted_digits`: widespread on the stat pages, printed 91-191. Dice
  print as letter-and-digit mixes (for example `ID4xlOO`). Take every figure
  from a render or read it as the only dice expression it can be.

## The book's authority tables

| printed page | table | states |
|---|---|---|
| **4-6** | Table of Contents | every section with its page (4 not rendered in this survey) |
| **6-7** | Quick Find Table | people, places and a few items |
| **7** | Alphabetical List of Demon Magic | 62 spell names, P.P.E. in parentheses, description page |
| **177** | Alphabetical Listing of Space Magic | 64 names and P.P.E.; descriptions are in Dimension Book 13, with that book's page numbers |
| **178-179** | Demon Magic By Level | the 62 spells under Level One to Fourteen and Spells of Legend, with P.P.E. |
| **179-191** | Demon Magic descriptions | 62 `P.P.E.:` fields |

The by-level list is the level authority. All three demon-magic readings hold
62 entries. Their P.P.E. does not always agree: the alphabetical list on p.7
differs from the by-level list on at least Baal-Rog's Fire Whip (13 against 10,
first figure), Blood Blade (6+ against 6, 12 or 18), Blood Bolt (30 against 20)
and Cloak of Fire (11 against 15 or 45). The descriptions agree with the
by-level list on Baal-Rog's, Blood Bolt and Cloak of Fire. Use the description,
check it against pp.178-179, and treat p.7 as the weakest. Summon Demon Planet
(191) opens its P.P.E. field with a 2,000 initial ritual while both lists print
42,000; read the whole entry before choosing the column value. Fire and
Brimstone is 700 with a sacrifice and 2,800 without.

**No experience table.** A pattern search for level ladders over the cache found
no ladder on the class pages (its only hits, cache p055, p056 and p061, are in
the Center setting section and were not read as ladders). Demon Knights use the
Cosmo-Knight table (113); Mercurials use the dragon's (169); a Greater Demonic
Mortal keeps his O.C.C. table with 10,000 extra points a level (123).

## Inventory

Counts come from the Contents, a per-page scan of stat-block labels over all 194
cache pages, a font-size heading scan of printed 100-175, and spot reads. Page
counts are not row counts.

| section | printed pages | what is there |
|---|---|---|
| Front matter, Contents, Quick Find, map | 1-8 | no rows |
| Center (Phase World): rooftop, defenses, levels 1-20, shops | 9-69 | setting; 3 defense emplacements (9-11); 1 train (33); Phase Transceiver (34); 9 notable NPCs; service prices only in the shops |
| Modern history, Forge War, Battle for Center, aftermath | 70-97 | setting; 2 notable NPCs (89-93) |
| Demonic Forces: space rules, bases, Cormal | 98-109 | bases and station-building point lists; Cormal (103-106); 3 planet defender creatures (107-108); Castle Halthhag |
| Unique demon forces | 110-123 | 6 stat blocks: Demon Knight, Star Slayer, Phase Demon, Plasma Demon, Demonic Mortal, Greater Demonic Mortal |
| Demon Fleet | 124-135 | 6 craft: Bone Scout, Demon Fighter, Hell Bringer, Soul Barge, Demon Fury Frigate, Bone Maw Carrier |
| Demon Stars | 136 | no stat block; refers to Dimension Book 6 |
| Techno-Wizard armaments | 136-140 | Hell Fury Missiles, Elemental Fury Missiles, Blood Rifle, Ripper Vibro-Axe, Blood Bane Power Armor |
| Deevil Forces: response, Corbin Decker, Free World Council | 141-144 | 1 notable NPC (142-144) |
| Deevil bases, Avalon System | 145-154 | asteroid station (146-148); 2 drone satellites (150-151); Avalon Defense Stations 1-3 (152-154) |
| Deevil Fleet | 155-163 | Corrupted Power Armor in two models (156-157); Rapier fighter, Espandon frigate, Conquistador cruiser |
| Minions of the Three Galaxies | 164-165 | which existing races serve which side; no rows |
| New alien beings | 166-176 | Mercurials, Sparklits, Star Hunters, Zangerines |
| Space Magic list | 177 | 64 names, defined elsewhere |
| Demon Magic | 177-191 | 62 spells |

**Zero, and how it was checked.** No skill section, no psionic-power section and
no super abilities: the Contents and Quick Find list none, and the label scan
found `I.S.P.:` only on creature and NPC stat blocks. Phase powers are cited to
Dimension Book 2 (117). No experience table (above). No equipment price list
with weapon stats was found in the shop pages; the scan found no `Range:` fields
on pp.14-69. The shop pages were not read in full.

## Classes

### Optional player R.C.C.s (4)

| class | pages | note |
|---|---|---|
| Demon Knight | 110-114 | the book advises against players except in an evil campaign (113); Cosmo-Knight XP |
| Mercurial | 166-169 | allowed at the G.M.'s say; takes an O.C.C. with skills and bonuses halved; dragon XP |
| Star Hunter | 172-175 | allowed optionally; takes a science, engineering or equivalent officer O.C.C. |
| Zangerine | 175-177 | allowed optionally; takes a warrior O.C.C. |

A section note on p.165 states the four new aliens are meant as NPCs. Three of
their own entries then give terms for playing one. That conflict is question 1.

### Not player characters

- **Demonic Mortal** (120-121) and **Greater Demonic Mortal** (122-123): the
  book excludes both from player use. The Greater one is a transformation laid
  over a former O.C.C.
- **Sparklit** (169-171): a possessing crystal; no player allowance was found.
- **Star Slayer** (114-115), **Phase Demon** (116-117), **Plasma Demon**
  (118-119): no player allowance was found by search.

Dimension Book 13's spells and Dimension Book 6's Demon Stars are named here and
defined there.

## Creatures and notable NPCs

**Creatures (13 stat blocks; 9 rows if the four optional races become classes
only):** the six demon forces entries; Surface Crawler, Floating Horror and Gut
Crawler (107-108); the four new aliens. Spell-summoned beings inside Demon Magic
(the Battlefield Blood Beast, pp.188-189, carries attributes) stay in the spell
text. The Netherbeasts and sub-demons that the book cites are in Dimension Book
10.

**Notable NPCs (13):**

| name | printed pages |
|---|---|
| Gloria "Cookie" Vanderneut | 18-19 |
| Rick Nova | 19-20 |
| Akimoto Kenichi | 20-21 |
| Londo Modarie | 21-22 |
| The Singing One | 30-31 |
| Collin Darrins | 41 |
| Vicarious-D | 53-54 |
| William James Maxwell (Commander Maxwell) | 63 |
| Lord Andros | 65 |
| Star General Halthhag | 89-92 |
| Zanith Ving | 92-93 |
| Cormal, Destroyer of Worlds | 103-106 |
| Corbin Decker | 142-144 |

Found by searching for alignment, attribute and level lines. Page starts are
from the Contents, Quick Find or the stat-block page and want confirming at
extraction. Lord Thraxus and Lord Klynncryth are discussed (87-88) with no stat
block found; production holds Thraxus (Dimension Book 2) and Splynncryth
(World Book 2).

## Catalog diff

Run against **production** (`--remote`) on 2026-12-03. No `spells`, `gear`,
`vehicles`, `notable_npcs` or `creatures` row has a `source_book` naming this
book.

| table | book entries tried | matched | missing | note |
|---|---|---|---|---|
| `imported_classes` | 10 | 0 | 10 | nearest names are all different classes |
| `creatures` | 13 | 0 | 13 | nearest names are all different |
| `notable_npcs` | 15 (13 plus Thraxus and Klynncryth by title) | 0 | 15 | the two lords are held under other names or not statted here |
| `vehicles` | 20 | 0 | 20 | includes bases and emplacements |
| `gear` | 7 | 0 | 7 | `BEW Blood Rifle` (World Book 35 pp.114-115) is a different weapon: 5D6 M.D., 7 lbs, against this one's 55 lbs and 2D6x10 |
| `spells` (demon magic) | 62 | 10 plus 4 differing | 48 | see below |
| `spells` (space magic) | 64 | 0 | 64 | matched by normalised name; defined in Dimension Book 13 |

### The 14 demon spells the catalog already holds

| book spell | catalog row | difference |
|---|---|---|
| Death Trance | `Death Trance` (RUE p.198) and `Soulmancy: Death Trance` (World Book 35 p.92) | none |
| See the Invisible | `See the Invisible` (RUE p.199) | none |
| Impervious to Poison | `Impervious to Poison` (RUE p.202) | level 3 held, 2 here; P.P.E. 5 both |
| Acid Blood Spit, Blood Splatter, Blood Armor, Blood Blade, Blood Mist, Blood Bolt, Demon Blade, Blood Lust | `Soulmancy:` rows (World Book 35 pp.92-100) | level and first P.P.E. figure agree |
| Blood Bath | `Soulmancy: Blood Bath (Super-Healing)` | the diff reported catalog level 2 against 5 here |
| Consume Soul | `Soulmancy: Consume Soul` | level 8 and 50 P.P.E. held, 9 and 60 here |
| Summon Demon Planet | `Soulmancy: Summon Demon Planet` | 2,000 held, 42,000 in this book's lists |

The Soulmancy line above lists seven names at levels four up and misses an
eighth: Death by 1,000 Cuts, held as `Soulmancy: Death by 1,000 Cuts
(Ritual)`. Of those eight, seven went in as linked rows (Blood Bath, Blood Mist,
Blood Bolt, Demon Blade, Blood Lust, Death by 1,000 Cuts, Summon Demon Planet);
Consume Soul shares only the name with `Soulmancy: Consume Soul` (World Book 35
p.99, a captured life essence turned into P.P.E. or I.S.P.) and is not linked.

These are matches of name, not of text. The extraction compares each entry
before deciding between a `same_spell_as` link and nothing. The other 48 had no
near match that is the same spell (for example Sense Good against Sense Evil,
and Hellfire Bolt against Fire Bolt, are different).

## Extraction plan

Step 1 is in, all 62 demon spells; step 2 is in, all 8 gear rows; step 3 is in, all
15 vehicles; step 4 is in, all 4 classes; step 5 is in, 6 new creatures with
3 held from Dimension Book 6 (see *Ledger*); step 6 is in, all 13 notable
NPCs in two batches (printed 18-54 and 63-144). Estimated rows:

1. **Demon Magic**, pp.178-191: 48 new spells, plus up to 14 twins or none
   (question 2). Names and levels from pp.178-179, fields from descriptions.
2. **Gear**, pp.34 and 136-139: about 8 rows — Phase Transceiver, Hell Fury
   long-range and cruise, Elemental Fury medium, long-range and cruise, Blood
   Rifle, Ripper Vibro-Axe.
3. **Vehicles**, pp.33 and 124-163: 15 rows — the bullet train, six Demon Fleet
   craft, Blood Bane armor, two satellites, two Corrupted Power Armor models,
   Rapier, Espandon, Conquistador. The Rapier entry names two model codes (158);
   the second may be a further row. `vessel-sql.mjs`; figures off renders.
4. **Classes**, pp.110-176: 4, if question 1 is yes. Gear rows go first.
5. **Creatures**, pp.107-123 and 166-176: 9 to 13 rows via `bestiary-sql.mjs`.
6. **Notable NPCs**: 13 rows.

Left deliberately:

- Space Magic (177): names and costs only; the spells belong to Dimension
  Book 13's import.
- Demon Stars (136): stats are in Dimension Book 6.
- Center's defense emplacements (9-11), the asteroid station (146-148), Avalon
  Defense Stations (152-154), the demon bases and Castle Halthhag (100-109), and
  the station-building point lists: installations (question 3).
- Center, history, Forge War and faction text; shop service prices.

## Schema gaps

- A demon spell with a sacrifice price and a higher price without one: the
  numeric `ppe` holds one figure and `ppe_note` the rest.
- A race that halves another class's skills (Mercurial) or a transformation over
  an existing character (Greater Demonic Mortal) is likely prose only; neither
  was checked against the class format.
- Cormal is a planet-sized being with location M.D.C.: `notable_npcs` has one
  `mdc` column, so it holds the main body's 100 million and `bonuses_note` the
  rest (npcs-2 batch). No finding was filed: the note keeps every printed
  figure.

## Open questions for Nate

1. Import Demon Knight, Mercurial, Star Hunter and Zangerine as playable, marked
   as needing the G.M.'s approval? Recommended: yes, matching the Anvil Galaxy
   ruling on entries a player can play.
2. Demon Magic: its own spell tradition, or plain invocations? And for the 11
   spells held as Soulmancy, add linked demon-magic rows or leave them?
   Recommended: own tradition, with linked rows.
3. Installations (defense emplacements and stations): skip, or take as vehicle
   rows? Recommended: skip.

## Not verified in this survey

- Printed 4 was not rendered; shop pages 14-69 and setting text 70-97 were not
  read in full.
- Description P.P.E. was read for all 62 only as the field's opening words;
  levels were not rechecked against description headings.
- The R.C.C. skill names of the four optional races were not diffed against
  `skills`.
- The creature and NPC counts rest on stat-label searches and spot reads.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-03 | `pal/docs/dimension-books-surveys` | survey written from the 194-page text-layer cache, offset 1 verified. No D1 change. |
| 2026-12-03 | `pal/data/dimensional-outbreak-spells-1` | `~423`: Demon Magic of levels one to three (printed 178-183), 23 `spells` rows in the tradition `demon-magic`, each named `Demon Magic: <name>`. Seven are linked rows (`same_spell_as`) carrying this book's figures: Death Trance (to `Soulmancy: Death Trance`), See the Invisible and Impervious to Poison (RUE rows, RUE's differing figures in `variant_note`), and Soulmancy Acid Blood Spit, Blood Splatter, Blood Armor and Blood Blade; the held rows are untouched. A variable cost keeps its minimum in `ppe` and its schedule in `ppe_note`; a spell with a killing sacrifice carries the two-action cast (p.178) in `casting_time`. Every figure read off renders (cache p179 is corrupt) and independently re-checked against 150 dpi renders. Applied `--remote` before the merge. |
| 2026-12-04 | `pal/data/dimensional-outbreak-spells-2` | `~439`: Demon Magic of levels four to fourteen and the two Spells of Legend (printed 183-191), 39 `spells` rows in the tradition `demon-magic`, each named `Demon Magic: <name>`; the book's demon magic now totals 62 rows. Seven are linked rows (`same_spell_as`) to the held Soulmancy rows, which are untouched; Consume Soul is not linked (see *Catalog diff*). Every name, level, cost and stat line read off 130 dpi renders (cache p188, p190 and p192 are corrupt), one line of Curse: Corrupted Blood off a 300 dpi render, and independently re-checked against renders. Applied `--remote` before the merge. |
| 2026-12-04 | `pal/data/dimensional-outbreak-vehicles-1` | `~440`: 8 `gear` rows, the whole of extraction step 2 (printed 34-35 and 136-138): the UPT Phase Transceiver, the Hell Fury long-range and cruise missiles, the Elemental Fury medium-range, long-range and cruise missiles, the Blood Rifle (Demon Fleet) and the Ripper Vibro-Axe. `~441`: 8 `vehicles` rows with 63 locations and 24 weapon entries (printed 33 and 124-140): the PT-5500 monorail bullet train, the Bone Scout, Demon Fighter, Hell Bringer dropship, Soul Barge, Demon Fury frigate and Bone Maw carrier, and the Blood Bane power armor. Every figure read off 130 dpi renders (cache p126 is welded) and independently re-checked against renders. Applied `--remote` before the merge; read-backs hold. |
| 2026-12-04 | `pal/data/dimensional-outbreak-vehicles-2` | `~442`: 7 `vehicles` rows with 63 locations and 26 weapon entries (printed 150-152 and 156-164), the rest of extraction step 3: the SNS-450 Star Fire Drone and DCN-4500 Def-Com Nova Drone satellites, the W-D1 and W-FD1 Corrupted Warlock Power Armor, the NSF-119 Rapier stealth fighter, the NSF-1003 Espandon gun frigate and the NSC-10003 Conquistador assault cruiser; the book's vehicles now total 15 rows. Every figure read off 130 dpi renders and independently re-checked against renders. Applied `--remote` before the merge; read-backs hold. |
| 2026-12-04 | `pal/data/dimensional-outbreak-classes` | 4 `imported_classes` rows, the whole of extraction step 4, each an optional class needing the G.M.'s approval: `add-demon-knight-class.sql` (printed 110-114, an O.C.C. superseding its race), `add-mercurial-class.sql` (166-169), `add-star-hunter-class.sql` (172-175) and `add-zangerine-class.sql` (175-177), the last three R.C.C.s. No catalog rows were needed (`class-check --remote` ready, 0 warnings, on all four). Figures read off renders and independently re-checked against renders. Applied `--remote` before the merge; read-backs hold. |
| 2026-12-04 | `pal/data/dimensional-outbreak-creatures` | `~443`: 6 `creatures` rows with 15 `stat_attacks`, extraction step 5: the Star Slayer Demon (printed 114-116), Phase Demon (116-118), Plasma Demon (118-120), Demonic Mortal (120-122), Greater Demonic Mortal (122-124) and Sparklit (169-172), none playable. The Surface Crawler, Floating Horror and Gut Crawler (107-108) are already held from Dimension Book 6 with the same figures, so are not rows. Written by `bestiary-sql.mjs`, every figure read off renders and independently re-checked against renders. Applied `--remote` before the merge; read-backs hold. |
| 2026-12-04 | `pal/data/dimensional-outbreak-npcs-1` | `~444`: 7 `notable_npcs` rows, the first half of extraction step 6: Gloria "Cookie" Vanderneut (printed 18-19), Rick Nova (19-20), Akimoto Kenichi (20-21), Londo Modarie (21-22), the Singing One (30-31), Collin Darrins (41) and Vicarious-D (53-54), no `stat_attacks`. None was held in production by name or slug (re-checked `--remote` 2026-12-04). Written by `bestiary-sql.mjs`, every figure read off 110 dpi renders (one line at 250 dpi). Applied `--remote` before the merge; read-backs hold. |
| 2026-12-04 | `pal/data/dimensional-outbreak-npcs-2` | `~445`: 6 `notable_npcs` rows with 10 `stat_attacks`, the rest of extraction step 6: William James Maxwell (printed 63), Lord Andros (65), Star General Halthhag (89-92), Zanith Ving (92-93), Cormal, Destroyer of Worlds (103-106) and Corbin Decker (142-144); the book's notable NPCs now total 13 and every step of the plan is in. None was held in production by name or slug (re-checked `--remote` 2026-12-04). Written by `bestiary-sql.mjs`, every figure read off 110 dpi renders. Applied `--remote` before the merge; read-backs hold. |

The choices the spells-2 batch took (2026-12-04), each the simplest faithful
option:

- **Names** come from the by-level list (p.178-179), except Demon Claws of Hate,
  which the alphabetical list and the description heading both print so; the
  by-level list's Demon Claw of Hate, and the alphabetical list's Summon Bat's
  Disgrace and Summon Bat's Fool, are in `variant_note`.
- **Summon Demon Planet** takes 42,000 in `ppe`, as both lists print it; the
  description's itemized stages are in `ppe_note`, and the held Soulmancy row
  keeps its 2,000.
- **The two Spells of Legend** (Fire and Brimstone, Summon Demon Planet) take
  level 15, as the held Soulmancy row does.
- **Streaming Energy Snakes** keeps 20 in `ppe`; the 20% discount for killing a
  live snake is in `ppe_note`.
- **`casting_time`**: a spell whose sacrifice is a kill, and which states no
  other casting time, carries the two-action cast of p.178.

The choices the gear and vehicles-1 batch took (2026-12-04), each the simplest
faithful option:

- **Phase Transceiver**: one row for the four models; `cost` holds the lowest
  price, `cost_note` all four.
- **Missiles**: one row per size; each family's single making cost is on every
  size. The medium Elemental Fury prints no M.D.C. (`mdc` NULL).
- **Blood Rifle (Demon Fleet)**: so named because production holds two other
  Blood Rifles (Dimension Book 10, World Book 35). The Ripper Vibro-Axe is not
  the Naruni NE-RV07. Neither is priced (`cost` NULL).
- **PT-5500**: figures are per car, the main body and cost a car's.
- **Vehicles**: names carry the model code; a numbered entry that is not a
  weapon goes in the description or passengers; force fields are locations;
  FTL is in `speed_air`. The Demon Stars (136) are not rows (Dimension Book 6).

The choices the vehicles-2 batch took (2026-12-04), each the simplest faithful
option:

- **Corrupted Warlock Power Armor**: one row per model (W-D1 infantry, W-FD1
  flying), because the book gives them separate M.D.C. and flight; the shared
  weapons are on both.
- **Rapier**: one row for NSF-119 and NSFJ-119, which differ only by FTL; that
  is in `speed_air`. So step 3 is 15 rows, not 16.
- **Book slips** stored as printed and named: the Corrupted armor's two
  regeneration rates, the tendrils' P.S. 17 against the armor's 34, and the
  pulse pike's 1218 m range.
- **Not rows**: the asteroid station and the Avalon Defense Stations 1-3,
  installations (question 3).

The choices the classes batch took (2026-12-04), each the simplest faithful
option or a recorded ruling:

- **Player use**: all four are classes marked as needing the G.M.'s approval
  and tagged high-power (ruling of 2026-12-03); the Demon Knight is also tagged
  evil, as the book advises it for an evil campaign only.
- **Demon Knight**: an O.C.C. with `supersedes_race`, as the Cosmo-Knight is,
  because anyone becomes one by a transformation that takes all former
  abilities; the Cosmo-Knight ladder, copied from production. Demon Blade is
  `Demon Magic: Demon Blade`; Disintegration Beam has no row anywhere and is not
  granted. `regression` now pins that a superseding occupation's pairs carry its
  own magic alone.
- **Mercurial**: the dragon ladder with `keeps_xp_table`; its halved O.C.C.
  Related and Secondary skills are `pairing_counts` 0.5 (F129); halving all skill
  bonuses has no key and is a restriction line.
- **Star Hunter**: no ladder printed, so the O.C.C.'s applies; the psionics copy
  production's Mind Melter block. Its armor, plasma rifle and laser pistol have
  no catalog rows and are a restriction line.
- **Zangerine**: stored as the race with the Warriors block's figures; skills
  halved by `pairing_counts` 0.5, men-of-arms O.C.C.s only, the non-warrior
  10% in the note.
- **Page spans** in the classes table now match each script's citation (Demon
  Knight 110-114, Star Hunter 172-175, Zangerine 175-177), each block ending at
  the top of the next page.

The choices the creatures batch took (2026-12-04), each the simplest faithful
option or a recorded ruling:

- **Surface Crawler, Floating Horror and Gut Crawler** (107-108) are not new
  rows: production holds them from Dimension Book 6
  (`demon-planet-surface-crawler`, `demon-planet-floating-horrors`,
  `demon-planet-gut-crawler`), and this book reprints the same figures, so there
  was nothing newer to take. Step 5 is 6 rows, not 9.
- **The four optional races** are classes only (ruling of 2026-12-03), so the
  Mercurial, Star Hunter and Zangerine have no creature rows; the Sparklit, a
  possessing crystal with no player allowance, is a creature (`parasite`).
- **Phase Demon** is filed `mutant`: the book calls it a mortal changed by an
  FTL accident, not a true demon. **Demonic Mortal** and **Greater Demonic
  Mortal** are `humanoid`, offered as villains as the book offers them.
- **Greater Demonic Mortal** has no attributes of its own: the race modifiers,
  M.D.C. and P.P.E. rules are in `pools_note`, with `attributes` NULL.

The choices the npcs-1 batch took (2026-12-04), each the simplest faithful
option:

- **Quick stats only**: these seven are printed as quick stats with no combat
  figures, so `combat` is NULL and the note says so; no row has attacks.
- **Mega-Damage beings** (Vanderneut, Modarie, the Singing One, Vicarious-D):
  `mdc` holds the M.D.C.; `hp`, `sdc` and `ar` hold the book's figures for
  S.D.C. worlds, as each `bonuses_note` says.
- **Vanderneut** is the printed spelling; the text layer reads Vandemeut, so
  the survey's table now uses the printed name, and its page spans now match
  each row's citation.

The choices the npcs-2 batch took (2026-12-04), each the simplest faithful
option:

- **Commander Maxwell** is stored as William James Maxwell, his heading on
  p.63; the stat block's "Commander Maxwell" is in `title` and the description.
  His entry is all on p.63, not 62-63.
- **Quick stats** (Maxwell, Andros, Ving) print no combat figures, so `combat`
  is NULL and the note says so.
- **Mega-Damage beings** (Andros, Halthhag, Decker): `mdc` holds the M.D.C.;
  `hp`, `sdc` and `ar` hold the book's figures for S.D.C. worlds.
- **Cormal** is a notable NPC, not a creature: `mdc` holds the main body's 100
  million, `bonuses_note` the M.D.C. by location, and `attributes` the six
  numeric attributes (P.S. is Supernatural, speed is prose).
- **Attacks**: Halthhag (the Blade of Cormal and the Sphere of Destruction) and
  Cormal carry their printed attacks in `stat_attacks`; the others print none.
- **Page spans** in the NPC table now match each row's citation: Maxwell 63,
  Halthhag to the top of p.92.

### What remains

Nothing from the extraction plan: every step is in. Left on purpose, as
recorded under *Extraction plan*: Space Magic (Dimension Book 13's), the Demon
Stars (Dimension Book 6's), installations (question 3), and Center's lore,
history and shop prices. Lords Thraxus and Klynncryth print no stat block. The
items under *Not verified in this survey* were not revisited.
`source-coverage.mjs` was not run.
