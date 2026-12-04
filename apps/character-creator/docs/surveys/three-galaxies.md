# Rifts Dimension Book 6: The Three Galaxies — survey

**Status:** `imported` — all four steps of the extraction plan (branches in the Ledger): 88 gear, 15 classes, 17 vehicles, 9 creatures, 3 notable NPCs. What was left out on purpose is under *Extraction plan*. (2026-12-04)

**Rows citing this book:** classes 15, gear 88, vehicles 17, notable_npcs 3, creatures 9

**MOS:** fwc-technical-specialist 9 choose 2, fwc-insurrectionist 5 choose 1

Slug `three-galaxies`. Cached from
`Rifts- Dimension Book 6 The Three Galaxies.pdf`, 162 PDF pages, **scan (no
text layer)**, OCR at 300 dpi, psm 3. First printing March 2003, copyright 2003
(cache p003).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

`page_offset: 1` (for `scripts/books.json`): printed folio F is cache `p(F+1)`.
Folios agree on cache p002 (1), p077 (76), p096 (95) and p127 (126), and on
renders of cache p005-p007, p095, p096 and p161. The last folio, 160, is cache
p161; p162 is advertising. `printed_pages: 160`. No second offset region was
seen.

The manifest reports no welded, corrupt or substituted-digit pages (those
checks are for text layers). OCR quality: prose and field labels survived; the
Contents pages OCR badly (read them from renders); curly apostrophes inside
alien names come through damaged. Take stat figures from renders.

## The book's authority tables

| printed page | table | states |
|---|---|---|
| 4-5 | Contents and Quick Find | sections and entries with pages |
| 94-95 | Experience Tables | 8 ladders covering 11 occupations |

There is no spell list, gear price list or vehicle index. The Contents omits the
FWC Technical Specialist, which has a full block (77-78) and its own ladder.

## Inventory

Counted by field labels and headings over the cache. Not read as prose. Page
ends are from the Contents and headings; confirm them on renders.

| section | printed pages | what is there |
|---|---|---|
| space station creation rules | 7-14 | a build system; no rows |
| Thundercloud, Corkscrew and Anvil Galaxy gazetteer | 15-75 | setting; 3 NPC blocks, 1 doomsday weapon, station blocks |
| classes | 76-94 | 15 (below) |
| experience tables | 94-95 | 8 ladders |
| monsters | 96-98 | 4 creatures |
| Demon Planet and its defences | 99-103 | the planet plus 4 defence creatures |
| scanners and medical equipment | 104-111 | gear |
| galactic weapons and armour (Draygon, Strata, Necron) | 111-122 | gear |
| Necron power armour, fighter, destroyer | 120-126 | 3 vehicles |
| spaceship weapons, missiles, drives | 127-132 | gear and one drive table |
| new spacecraft, fighters, accessories, magic ships, Demon Stars | 133-151 | 12 vehicles, accessories |
| containers and cargo | 151-160 | random cargo tables; containers with M.D.C. on 159-160 |

| category | count | how reached |
|---|---|---|
| classes | 15 | attribute, skill and R.C.C. headings against the ladders |
| creatures | 8, or 9 with the Demon Planet | Horror Factor label scan on 96-104 plus Contents |
| notable NPCs | 3 | `Alignment` and `Level of Experience` scan outside 76-94 |
| vehicles | 16, plus the Artifact | `Model Type` labels |
| vehicle weapons | about 62 | `Primary Purpose` lines: 56 on 120-150, 6 on 41-42 |
| gear | about 55-65 | headings and cost lines; not an exact count |
| spells | 0 | no spell P.P.E.-cost blocks; the only hits are creature and vessel stats |
| psionic powers | 0 | I.S.P. hits are all creature, race or equipment figures |
| super abilities | 0 | the only text hit is the advertising page |
| skills | 0 new | no new-skill section; `Base Skill` hits on 84-85 are Techno-Smithy class abilities |

## Classes

### Playable (15) — printed pages 76-94

| class | kind | page | XP ladder |
|---|---|---|---|
| FWC Ground Trooper | O.C.C. | 76 | Ground Trooper and Necron Warrior |
| FWC Technical Specialist | O.C.C. | 77 | Technical Specialist |
| FWC Insurrectionist | O.C.C. | 78 | Insurrectionist |
| FWC Field Medic (imported as FWC Medic, the page's heading) | O.C.C. | 79 | Medic and Necron Worker |
| FWC Air/Space Corps | O.C.C. | 80 | Air/Space Corps |
| Obsidian Spell Thief | O.C.C. | 81-83 | Spell Thief |
| Space Warlock | O.C.C. | 83-84 | Space Warlock and Necron Witch |
| Techno-Smithy | O.C.C. | 84-85 | Techno-Smithy |
| Necron | R.C.C. base (race) | 86-87 | by occupation |
| Necron Warrior | O.C.C., Necron only | 87-88 | Ground Trooper and Necron Warrior |
| Necron Witch | O.C.C., Necron only | 88-90 | Space Warlock and Necron Witch |
| Necron Worker | O.C.C., Necron only | 90 | Medic and Necron Worker |
| Nixie | R.C.C. | 90-91 | none printed |
| Paratee | R.C.C. | 91-92 | none printed |
| Skaa | R.C.C. | 92-93 | none printed |
| Strata | R.C.C. (takes an O.C.C.) | 93-94 | none printed |

The table has 16 lines because the Necron race line is shared by its three
occupations; whether it is a row of its own is a modelling choice, so the
importable count is 15 (or 16 with a standalone Necron race).

M.O.S. skill packages (77 onward) are class content. The Spell Thief learns
existing spells up to a level cap. The Space Warlock block points at The Rifter
#23 and the publisher's site for space spells; DB 13 prints space magic.
Taken 2026-12-04 (`pal/data/three-galaxies-classes-2`): DB 13's space spells
levels 1-7 were already in production (32 rows, tradition `space`, `~422`), so
the Space Warlock's four starting Space spells are a named list of those 32;
a later DB 13 spell batch does not reach that list by itself. The Spell
Thief's 1D6+3 and 1D4 starting picks are stored as their averages (6 and 2),
the roll in each pick's note. The Spell Thief's Dark Tongue and the
Techno-Smithy's Metallurgy (+15%, no base printed) have no catalog skill row
and are special abilities. So is the Spell Thief's Recognize Magic Items
(35% +3%): the catalog's Recognize Magic is a Palladium Fantasy row at 20% +5%. The Space Warlock's traditional
and Air Warlock routes and the Techno-Smithy's 1D4+1 spells per level are
prose; the Techno-Smithy's three focuses are a choose-one ability, each
carrying its spells.

NPC-only exclusions: the book states no list of non-playable entries.

### Notable NPCs (3)

Slither (60-61), Master Fesh, real name Marock Fond (69), Red Lotus, real name
Asao Sasaki (69-70; renders of cache p070-p071, corrected from 70-71). Other
people named in adventure hooks have no block.

### Creatures (8, or 9)

Sapphire Cobra (96), Solar Leech (96-97), Space Coral Creature (97-98), Void
Zombie (98-99), Demon Planet (99-101), Crater Tentacles (101-102), Surface
Crawler (102), Gut Crawler (102-103), Floating Horrors (103-104); ranges read
off renders by `pal/data/three-galaxies-beings`. The Sapphire Cobra also has
quick stats on 59-60 (cache p060-p061), matching its full block: attributes,
M.D.C., five attacks, venom and skill percentages read off a render of cache
p060-p061 on 2026-12-04.

### Vehicles (16, plus 1)

| vessel | printed pages |
|---|---|
| Gona'grek organic power armour (OPA-101) | 120-122 |
| Necron Posh star fighter (OSF-Delta) | 123-124 |
| Necron Behemoth destroyer (OCC-3000) | 124-126 |
| Argon class gas mining ship | 133-134 |
| gas collector (GC-45) | 134 |
| Goliath class asteroid miner (AMX-3000) | 134-135 |
| Explorer class CCW cruiser (LC-45) | 135-138 |
| Oni shadow ship / stealth shuttle | 138-139 |
| Stargazer Starfish yacht (PY-SF003) | 139 |
| Star Streaker luxury liner (LX-0524) | 139-140 |
| Draygon Star Hawk (DI-SH50) | 140-141 |
| Draygon Dragon Fang (DI-DF2000) | 141-142 |
| Draygon Nova fighter (DI-N500 and N501/CG, one entry) | 142-143 |
| Arcane Mark X Nexus battleship (ARC-X) | 144-146 |
| Arcane Shuttle Mark XV (Mystic Breacher) | 146-147 |
| Demon Star | 148-150 |

Plus 1: the Artifact (41-42), a planet-killer with a vessel-shaped block.

### Gear (about 55-65)

- Scanners (104-109): PSE-7000, 7500, 8000 and the UWW ARS-500, with add-ons,
  software chips and extra magic features that may be notes or rows.
- Medical (109-111): Auto-Medic, bio-regenerator, jump-start stimulant,
  anti-toxin, spray skin, about 5.
- Draygon (111-115): 3 variable lasers, 3 Storm series weapons, 3 Draygon Hide
  armours. The grenade heading refers to Phase World grenades: no row.
- Strata crystal (115-117): throwing stars and spikes, mace, dagger, blades,
  disrupter pistol and rifle, about 6.
- Necron (117-120): Sha'wrek body armour, Scorpa and Sapcree pistols, Vasher
  rifle, Hygra bugs, Super Hygra-Eaters, Lykra pike.
- Ship weapons (127-129): about 14 lines of point defence, laser, particle beam
  and gravity cannon families.
- Missiles (130-131): heavy, antimatter and singularity cruise missiles,
  AMM-Mark 12 anti-magic, hull breachers, NM-20 negate-mechanics mini-missile.
- Drives (131-132): rift jump, fold, experimental and worm-hole drives, with a
  system table.
- Fighter accessories (143-144): about 3. Cargo containers (159-160): about 4.

Gear part 1 (`~421-three-galaxies-gear-1.sql`, printed 104-120, 57 rows) took
these modelling calls; its header records them too:

- the three Strata crystal swords are one row each (each has its own damage
  and price), not one row;
- the Lykra Pike and the Master Lykra Pike are two rows (their stats and
  prices differ), not one;
- the Strata crystal throwing stars and spikes are one row;
- the PSE add-ons, PSE software chips and ARS-500 magic features are rows of
  their own, not notes on the scanner rows;
- scanner spare batteries (5,000 credits) are named in `cost_note`, not rows;
- a weight printed as a range is stored by its low end, the range in
  `cost_note`;
- Draygon Hide `mdc` is the main body; the other locations are in the text;
- the Necron Sha'wrek's `mdc` is empty: its rolled 1D6x10+44 (low end 54) is in
  the text;
- living Necron equipment is gear with its creature attributes in the text.

Gear part 2 (`~428-three-galaxies-gear-2.sql`, printed 127-132, 143-144 and
159-160, 31 rows) took these; its header records them too:

- a ship weapon family printed in sizes is one row, its smallest size and price
  in the columns and the other sizes in `cost_note` and the text (not taken: a
  row per size);
- the AMM-Mark 12 is one row for its three missile types; the C.G. Sled is one
  row for its three models;
- the Phase Drive and the Contra-Gravity Drive are one row each for classes A
  to G, every class's price in `cost_note` (not taken: fourteen rows);
- the fold drive and the worm hole drive are rows with no price; Experimental
  Drives is a paragraph, not a row;
- a ton is stored as 2,000 pounds; `mdc` holds the location whose loss ends
  the item, the other locations in the text.

## Catalog diff

Run against **production** (`--remote`), 2026-12-03.

- gear: `catalog-diff.mjs --remote --table gear` on 47 names read from headings
  against 5135 rows returned matched 0, missing 47. The near names were checked
  and are other items (Phase World's crystal weapons are not the Strata ones;
  the Lightning Staff is not Lightning Storm). The 47 omit the variable lasers
  and a few others in the section list above.
- classes: a `--remote` id search for FWC, Necron, Spell Thief, Space Warlock,
  Smithy, Nixie, Paratee, Skaa, Strata and related words returned no class.
- vehicles: a name search found none of these. Near names that are other craft:
  Arcane Mark II Patrol Ship (DB 3), Shadow Bolt Strike Ship (DB 2), the
  Behemoths and Explorers of World Books.
- creatures and notable NPCs: name searches found none.
- skills: Space: Zero Gravity Movement & Combat is held (DB 2). The Air/Space
  Corps grants Star Fighter Elite and Robot Combat Elite picks; a search on
  `star fighter` found no skill, and how elite training is held was not checked.
  Checked 2026-12-04 (`pal/data/three-galaxies-classes-1`): the catalog holds
  elite training as one generic row per kind, `Fighter Combat: Elite` (Phase
  World 151) and `Robot Combat Elite`, beside per-model `Robot Combat Elite: X`
  rows. Ruling taken: the Air/Space Corps' "select two Star Fighter Elites" is
  one `Fighter Combat: Elite` grant whose note names two, and its "select one
  Robot Combat Elite" is the generic row. Checked again by row 8 the same
  day: the rows exist, but robot elite training also has per-model rows and
  fighter elite training has none, so the two fighter elites the page grants
  are held as one row whose bonuses apply in any fighter. Filed as
  `BOOK-INGEST-AUDIT` F149.

## Overlap with sibling surveys

- `fleets-of-the-three-galaxies` (DB 13) cites this book for the Dragon Fang,
  Nova, Star Hawk, Arcane Mark XV, Shadow Ship and Explorer, which it only
  summarises, and for the Nexus. Their full blocks are here; this book owns
  those rows. Hull breachers (130), the NM-20 (131) and the scanners (104-109)
  are likewise here. Its space spells are not.
- Its three Techno-Wizard missiles (about printed 91) should be compared with
  the AMM-Mark 12 and NM-20 before either imports; they were not compared here.
- `dimensional-outbreak` (DB 12) names the Demon Stars and refers here for them
  (148-151). Its Summon Demon Planet spell relates to the Demon Planet entry
  (99-103); the spell stays with that book.

## Extraction plan

1. Classes, 15, pp.76-95, in three batches: FWC (5), UWW (3), Necron and other
   races (7). Skill lists and ladders from renders.
2. Gear, about 55-65, pp.104-132, 143-144 and 159-160.
3. Vehicles, 16, with locations and about 56 weapons, pp.120-151, via
   `vessel-sql.mjs`. Do this before the DB 13 vessels.
4. Creatures, 8-9, pp.96-104, and notable NPCs, 3, pp.60-71, via
   `bestiary-sql.mjs`.

Left on purpose: the gazetteer and adventure hooks, station creation rules
(7-14) and individual station blocks, random cargo tables (151-158), the
Phase World grenade cross-reference.

## Schema gaps

Vehicles have no FTL speed column and no link from a carrier to its craft.
Drive systems fit no table except gear. The living Necron equipment carries
creature-like attributes that a gear row holds only as text.

## Open questions for Nate

1. Do the ship-mounted weapon families and star drives become gear rows?
2. Does the Demon Planet get a creature row, a vehicle row, or neither?
3. Does the Artifact (41-42) get a vehicle row?

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-03 | `pal/docs/dimension-books-surveys` | cache built, survey written, offset +1 verified; no rows |
| 2026-12-03 | `pal/data/three-galaxies-gear-1` | `~421`: 57 gear rows, printed 104-120 (scanners and add-ons, medical, Draygon, Strata and Necron weapons and armour) |
| 2026-12-04 | `pal/data/three-galaxies-gear-2` | `~428`: 31 gear rows, printed 127-132, 143-144, 159-160 (14 ship weapon families, 5 missiles, 5 star drives, 3 Draygon fighter accessories, 4 cargo containers); applied `--remote` before the merge. Checked independently against 170 dpi renders of all ten pages: every figure agreed; four text fixes (the Nexus Battle Cruiser's name, the fold drive's unprinted "not on the market", the rocket booster's "all its fuel", the Giant Can's 22,000 cubic feet) |
| 2026-12-04 | `pal/data/three-galaxies-classes-1` | five FWC O.C.C.s, printed 76-80, ladders 95: Ground Trooper, Technical Specialist (with its nine M.O.S. packages), Insurrectionist, Medic and Air/Space Corps, one `add-<id>-class.sql` each, every figure off renders; no catalog stubs. Armour, vehicles and power armour the pages name no catalog model for are in prose. Applied `--remote` before the merge (2026-12-04, read back: five published rows). Checked independently against renders of printed 76-80 and 95: every figure, bonus, list and ladder agreed with the page and every skill base with the catalog base plus the printed bonus; one fix (the Technical Specialist's printed duffel bag, now the Duffle Bag row); `BOOK-INGEST-AUDIT` F149 filed for the fighter elites |
| 2026-12-04 | `pal/data/three-galaxies-classes-2` | three UWW O.C.C.s, printed 81-85, ladders 94-95: Obsidian Spell Thief, Space Warlock and Techno-Smithy, one `add-<id>-class.sql` each, every figure off renders; `class-check --remote` ready on each, no catalog stubs. Applied `--remote` before the merge (2026-12-04, read back: three published rows). Checked independently against 170 dpi renders of printed 81-85 and 94-95: every figure, bonus, list and ladder agreed with the page and every skill base with the catalog base plus the printed bonus; two text fixes (the Space Warlock's Ley Line Walker abilities no longer cite Rifts Ultimate Edition, which the page does not name; Recognize Magic Items no longer claims the catalog has no row) |
| 2026-12-04 | `pal/data/three-galaxies-classes-3` | seven classes, printed 86-95: Necron Warrior, Necron Witch and Necron Worker (each carrying the Necron race text of 86-87, no standalone race row), Nixie, Paratee, Skaa and Strata, one `add-<id>-class.sql` each, every figure off renders; `class-check --remote` ready on each, no catalog stubs. Nixie, Paratee, Skaa and Strata borrow the Ground Trooper & Necron Warrior ladder as inference. Applied `--remote` before the merge (2026-12-04, read back: seven published rows). Checked independently against 130 dpi renders of printed 86-95: every figure, bonus, list and ladder agreed with the page and every skill base with the catalog base plus the printed bonus; two text fixes (the Strata's I.S.P. comes from a psychic P.C.C., as printed, not an O.C.C.; the Kreeghor dreadnaught defeated the Skaa fleet rather than destroying it) |
| 2026-12-04 | `pal/data/three-galaxies-vehicles-1` | `~429`: 10 vehicles with 85 locations and 32 weapon entries, printed 41-42, 120-126, 133-139 (the Artifact; the Necron Gona'grek OPA-101, Posh OSF-Delta and Behemoth OCC-3000; the Argon gas miner, GC-45 gas collector, Goliath AMX-3000, Explorer LC-45, Oni Shadow Ship and Stargazer Starfish), every figure off 110 dpi renders; re-diffed `--remote` by name, 0 of 10 held. Applied `--remote` before the merge (2026-12-04, read back: 10 vehicles, 85 locations, 32 weapon entries). Checked independently against 110 dpi renders of printed 41-42, 120-126 and 133-139: every figure, name, page citation and location and weapon list agreed with the page; one text fix (the Pentarken belts hold the debris of at least a thousand ships, not perhaps a thousand) |
| 2026-12-04 | `pal/data/three-galaxies-vehicles-2` | `~430`: 7 vehicles with 51 locations and 28 weapon entries, printed 139-150 (the Star Streaker LX-0524; the Draygon Star Hawk DI-SH50, Dragon Fang DI-DF2000 and Nova DI-N500/N501; the Arcane Mark X Nexus Battleship and Arcane Shuttle Mark XV; the Demon Star), every figure off 110 dpi renders; re-diffed `--remote` by name, 0 of 7 held. Applied `--remote` before the merge (2026-12-04, read back: 7 vehicles, 51 locations, 28 weapon entries). Checked independently against 130 dpi renders of printed 139-150: every figure, name, page citation and location and weapon list agreed with the page; two text fixes (the Cosmo-Knights hunted the Demon Stars with a ragtag fleet of then-unaligned races from the UWW, not an allied UWW fleet; the Meteor Cannons are the first weapons shut down when the mystic generator is damaged) |
| 2026-12-04 | `pal/data/three-galaxies-beings` | `~431`: 9 creatures with 28 attacks, printed 96-104 (Sapphire Cobra, Solar Leech, Space Coral Creature, Void Zombie, the Demon Planet and its Crater Tentacles, Surface Crawler, Gut Crawler and Floating Horrors), and 3 notable NPCs, printed 60-61 and 69-70 (Slither, Master Fesh, Red Lotus), through `bestiary-sql.mjs`, every figure off 110 dpi renders; re-diffed `--remote` by name and slug, 0 of 12 held. Applied `--remote` before the merge (2026-12-04, read back: 9 creatures, 3 notable NPCs, 28 creature attacks) |

### What remains

Nothing under *Extraction plan*: gear, the fifteen classes, the seventeen
vehicle rows and the nine creatures and three notable NPCs are all in. What
is left is what that section leaves on purpose.

### Calls taken in beings

- The Demon Planet is a creature row (batch ruling, 2026-12-03). Its P.S.
  (supernatural, see its attacks), P.P. (varies) and Spd (Mach 10 or FTL) are
  not stored; `mdc` is the main body, every other location in `pools_note`.
- Its four defenders are rows of their own, slugs prefixed `demon-planet-`;
  the Crater Tentacles print no attributes, so theirs is NULL, and `mdc` is per
  tentacle.
- The Solar Leech's Spd (Mach 1 or higher, by size) is not stored, as no
  formula holds it; its size-scaled beam is one attack at the smallest size,
  the scaling in the note. The Void Zombie's P.P.E. is none, so NULL; its
  printed "kick 4D6, or 1D4 M.D." is kept as printed in the note.
- Each M.D.C. creature's S.D.C.-world Hit Points, S.D.C. and A.R. go in
  `pools_note`, `hp`/`sdc`/`ar` NULL, as in the Megaverse Builder bestiary.
- Master Fesh's page prints only "10th" for his level; his O.C.C. is stored
  as Galactic Tracer from the heading he sits under. Red Lotus's race is not
  printed, so NULL. The Sapphire Cobra's venom price is kept as printed
  (500-100 credits an ounce).
- Climbing printed as two figures (92/82%, 40%/30%) stores the first.
- No NPC attack rows: the three blocks print no attack damage of their own.
- Independent check, 2026-12-04: every figure, name, list and page citation of
  the 12 rows compared with renders of cache p060-p062, p070-p071 and
  p097-p105. Every figure matched; two prose glosses were corrected: Master
  Fesh's race (the page says he is a Splugorth genetic experiment, not
  possibly one) and the Solar Leech's size (it starts at 3 feet; the page
  does not say it hatches).

### Calls taken in vehicles-2

- The page ranges are 146-147 for the Arcane Shuttle and 148-150 for the
  Demon Star (renders); printed 151 starts the cargo tables.
- A numbered entry listing carried craft or crew (Star Streaker 2, Arcane
  Mark X 7) is text, not a weapon row, as in vehicles-1.
- The Nova's two models are one row, as printed; `cost` is the DI-N500's 90
  million, the DI-N501/CG's 100 million in `cost_note`.
- The Mark X's 25 billion is a manufacturing cost (not sold outside the UWW);
  the Demon Star's `cost` is the low end of a hypothetical 70-100 billion.
- The Demon Star's magic abilities (entry 5) are a weapon row with no damage,
  the five spells in its note (not taken: prose in the description only).
- The Dragon Fang's heading is Dragon Fang; it is named Draygon Dragon Fang.
  The Mark X's printed Hanger Bay is stored as Hangar Bay.

### Calls taken in vehicles-1

- The Artifact is a vehicle row (batch ruling, 2026-12-03) whose main body is
  NULL: the page gives its M.D.C. only as billions. Its fighter drones are its
  weapon entry 4, their M.D.C., size and three weapons in that entry's note
  (not taken: a drone row of its own, outside the batch's ten).
- A main body printed as a dice formula (Gona'grek, Posh, Behemoth) leaves
  `mdc_main_body` NULL, the formula on the Main Body location. The Argon and
  Goliath print hull thirds and halves and no main body, so theirs is NULL.
- A numbered entry that lists carried craft or optional gear (Gona'grek 5,
  Behemoth 6, Argon 4, Goliath 4, Explorer 7) is text, not a weapon row, under
  the no-carrier-column ruling; FTL speeds are text in `speed_air`.
- The Behemoth prints 10 Mini-Pseudo Appendages among its locations and 8 in
  its weapon entry: both kept as printed. The Oni Shadow Ship prints no model
  type. The GC-45 is named `GC-45 Gas Collector` (page heading: Gas Collector)
  and the yacht `Stargazer Starfish` (heading: Starfish).

### Calls taken in classes-3

- Nixie and Skaa take an O.C.C. too, not only Strata (their pages read "O.C.C.s:
  No O.C.C.s with magic or psionics" and "Any that does not have psionics");
  the class table above says otherwise. The Paratee takes none ("O.C.C.s: None
  for the Paratee").
- Nixie: male and female are two variants, from the page's parenthesised
  female attributes and separate M.D.C.
- Strata: the bar on O.C.C.s with cybernetics or bionics matches no O.C.C.
  group, so it is prose; the picker does not enforce it.
- Paratee: the page gives no psionic rank for its five powers; `minor` is an
  inference. Underwater Navigation (88%) and the Skaa's scent tracking are
  natural abilities, the catalog having no such rows.
- Necron Witch: its one additional language is a `Language: Other` pick
  (+20%), not a fixed grant; `regression` refused the fixed shape.
