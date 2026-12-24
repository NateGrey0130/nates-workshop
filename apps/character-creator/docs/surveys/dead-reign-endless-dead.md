# Dead Reign Sourcebook 3: Endless Dead — survey

**Status:** `imported` — whole book inventoried and diffed against production; its 8 zombies (printed 7-19) and 6 animals (printed 93-96), and the Wheelman and Zombie Researcher with their 8 jobs and 9 professions (printed 24-26, 28-30), the Sentinel and Survivalist (printed 20-24), and the Zombie Hunter (printed 26-28), and 12 vehicles (printed 31-33, 60), and 25 gear rows of vehicle armor, extras and vehicle weapons (printed 34-37), and 24 gear rows of abandoned-base and military-zombie equipment (printed 59-62), imported; what was left out on purpose is under *What remains*. (2026-12-24)

**Rows citing this book:** classes 22, creatures 14, gear 49, vehicles 12

**MOS:** dead-reign-researcher-chemist 3 choose 1

Slug `dead-reign-endless-dead`. Cached 2026-12-20 from `Dead Reign - Endless
Dead.pdf`, 98 PDF pages, **text layer**. Copyright 2012; the copyright page
prints PDF Edition - September 2015. Back cover: 96 pages, Cat. No. 233.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

A sourcebook for the Dead Reign RPG, surveyed in `dead-reign.md`. Every rule
here modifies that core's game, whose *Game system* section is the baseline this
survey measures against: S.D.C. only, no magic, no psionics, barter instead of
money, O.C.C. / Elective / Secondary skills, and seven XP tables on core
p.158-159. Writers Kevin Siembieda and Matthew Clements; the O.C.C.s are
credited to Clements (p.20).

Facts worth knowing before reading the cache:

- The copyright page (p.2) names Sourcebook 2, *Dark Places*, in its publisher
  line. The title page (p.3) names this book correctly. A template slip in the
  printing; nothing to import.
- Contents (p.4) page numbers agree with the folios everywhere checked (16, 17,
  20, 31, 42, 50, 63, 93).

## Page offset

From `scripts/books.json`:

`page_offset: 1` — cache file page = printed folio + 1, so printed folio F is
`p<F+1>.txt` and `read-columns.py <F+1>`. `printed_pages` 96.

Verified off the cache text at printed 1-4 (p002-p005), 43 (p044), 49 (p050),
60 (p061), 93 (p094), 95 (p096) and 96 (p097): one region, no exceptions.
p097 is printed 96 and carries content (the last animal block and the Zombie Art
Key). Its folio is not on the file's last line: the text layer puts the `96` at
line 78 of 87, inside the art key, so a last-line scan reads the page as having
none (the registry note says it has none; see *Gaps*). p001 is the cover;
p098 is the welded back cover with no folio. Art-only pages, whose files hold
the folio alone: printed 5, 52, 80, 88, 90 and 91 (90-91 are one double-page
spread). Eight pages end on a quote attribution with the folio on an earlier
line (p003, p004, p007, p014, p015, p018, p027, p029); each fits the offset.

Text layer quality (registry): `welded_pages` 1 (p098), `corrupt_pages` 0,
`substituted_digits` 0. Curly quotes and en-dashes throughout: strip before SQL.

## The book's authority tables

| page | table | states |
|---|---|---|
| **4** | *Contents* | the chapter map: zombies 6-19, O.C.C.s 20-30, vehicles 31-41, military units 42-52, military bases 53-65, random encounters 66-86, time-line 87-92, animals 93-96 |
| **10** | *Multi-Zombie types* | six variants (Double, Triple, Octopus and Hydra Sloucher, Multi-Crawler, Sloucher & Crawler combo), each a modifier on the Multi-Zombie block, not a creature of its own |
| **50-51** | *Military personnel* | survivors turned soldiers take the core Soldier's O.C.C. and M.O.S. skills without its bonuses, related or secondary skills; specialists are rolled from nine existing O.C.C.s (Hound Master, Road Reaper, Scrounger, Sentinel, Shepherd of the Damned, Survivalist, Wheelman, Zombie Hunter, Zombie Researcher). No new class |

The Military personnel table is the more valuable: it settles that the military
chapter adds no class, and it is the only place the book lists its own five
O.C.C.s beside the core's. No second index (no Quick Find). Nothing is priced
twice; gear carries no prices at all (all 23 `Cost:` hits are on the vehicle
pages, 31-33).

## Inventory

Counted by structure over all 98 cached pages, not by reading prose. Marker
counts over the whole cache: `Alignment:` 13 (8 zombie blocks + 5 O.C.C.
blocks), `Attacks per Melee` 14 (zombies and animals), `O.C.C. Skills` 6,
`Base Skill` 3, `Cost:` 23, `Horror Factor` 32, `Experience` 1, `Spell` 0,
`Psionic` 0, `I.S.P.` 1.

| section | printed pages | what is there |
|---|---|---|
| Front matter | 1-5 | credits, contents |
| Endless Dead intro | 6 | how zombies amalgamate; no stat block |
| New zombies | 7-19 | 8 stat blocks (Fast-Slow, Fused, Multi-Zombie, Parasite Juggernaut, Silent Sloucher, Spare-Parts Thinker, Twin Speedster, Walking Grave); Chained Zombies (9) a Fused variant with no block; the Multi-Zombie type table (10, 6 rows); 3 Walking Grave forms (18) |
| New O.C.C.s | 20-30 | 5 O.C.C.s with full blocks; Wheelman occupation table (8 rows); Survivalist orientation (10 rows) and belief (3 rows) tables; Researcher professions (9) |
| Vehicles | 31-36 | 23 civilian vehicles with A.R., S.D.C., speed, range and cost; fuel tanks and a fuel preservation table (5 grades); 6 improvised armor grades; 10 extras and mods; 9 vehicle weapons |
| Vehicle rules | 37-41 | control rolls, loss of control, crash damage, ramming and maneuvers, vehicle damage table, optional critical table, road quality table |
| Military units | 42-52 | unit generation tables; the military personnel table (50-51) |
| Military bases | 53-65 | base generation tables; abandoned-base equipment (59-60) and gear on military zombies (61-62), about 25 rows with stats; zombie (27) and non-zombie (14) encounters |
| Random encounters | 66-86 | about 25 GM tables: survivors, caravans, hideouts, militants, hermits, Safe Haven, Death Cult, Human Harvester, places, buildings, small town, farm, wilderness |
| Time-line | 87-92 | 5 campaign start stages, Zero Hour to six months to a year |
| Animals | 93-96 | 6 stat blocks: alligator, black bear, grizzly bear, cougar, wild boar, wolves |
| Art key | 96 | names for the 90-91 spread |

### Categories this book defines zero of

- **Skills in a skill list: zero.** There is no skill section. The three
  `Base Skill` hits (21, 27, 29) are all O.C.C. special abilities (see
  *Classes*).
- **Spells, psionics: zero.** `Spell` and `Psionic` have no hits; the one
  `I.S.P.` hit is the trademark list (p.2). The 19 `P.P.E.` hits are zombie and
  animal stats and the amalgamation text (p.6).
- **NPCs with stat blocks: zero.** All 13 `Alignment:` hits are zombie or O.C.C.
  blocks; `Attacks per Melee` hits only zombies and animals. The named people
  (Brad Ashley of the Road Reapers and five others) appear only as quote
  attributions.
- **XP tables: zero.** `Experience` has one hit outside the per-level skill
  lines (p.47, ordinary text); `XP` has none.
- **Gear prices: zero** (see above).

## Rules it adds or changes

One line per rule. *Code?* says whether the character creator would need code
beyond data rows once the core's `dead-reign` system exists.

| page | rule | code? |
|---|---|---|
| 6 | Zombies fuse into amalgamations through P.P.E. feeding, fire, chemicals or crushing | no — creature lore |
| 10 | A Multi-Zombie cut apart leaves smaller, slower remnants | no — GM rule |
| 21 | Sentinel Climbing Expert, 46% +4%/level, rolled per two stories | no — a percentile class ability, data |
| 21 | Sentinel Local Knowledge: +4 initiative, +1 dodge, +5% all skills inside the home range only | no — a conditional bonus shown as a note, not added to the sheet totals |
| 23 | Survivalist orientation (10 rows) and level of belief (3 rows): background choices that colour the character | yes, if offered as tables — the background-table mechanism the core survey names |
| 24-26 | Wheelman occupation: 8 prior jobs, each granting transport skill bonuses | yes, unless the occupation pick the core's Survivor needs covers it (core gap 1) |
| 26 | Wheelman bonuses (+4 vs H.F., +2 initiative, +1 strike and dodge) apply only inside his own vehicle | no — a conditional note |
| 27 | Zombie Hunter Bait and Decoys, 70% +3%/level, four decoy kinds | no — percentile class ability |
| 27 | Zombie Hunter: zombies are -2 A.R. against him; special zombies' bonuses are halved against him | no — combat note |
| 28-30 | Zombie Researcher Lore: Zombies 55% +5%/level (30% for an ordinary person); Profession Before the Wave, 9 choices with bonus skills | the base is data; the profession pick is the same second-choice skill package as the Wheelman's |
| 21-30 | Secondary skills granted at set levels after first (each O.C.C. lists its own levels) | check whether the creator grants Secondary skills at later levels before filing; if not, code |
| 34 | Fuel tank capacities, fuel preservation table (5 grades), alternative fuels | no — GM rule |
| 34-35 | Improvised vehicle armor: 6 grades add A.R. and S.D.C. per side and cut top speed | yes, to apply to a vehicle; gear rows alone without |
| 35-37 | Vehicle extras, mods and mounted weapons | yes, to apply to a vehicle; gear rows alone without |
| 37 | Control rolls against the Pilot skill; cruising speed 75% of maximum; situational modifiers | no — GM rule |
| 37-38 | Loss of control table; occupant crash damage with and without a belt; controlled crash on D20 10+ | no — GM rule |
| 38 | Running down a pedestrian or zombie; vehicles dodge only vehicles, every strike on a vehicle is a called shot | no — GM rule |
| 39 | Vehicle melee in three range states; ram damage by class; sideswipe, cutoff, block, sudden brake, bootleg turn, drag race | no — GM rule |
| 40-41 | Vehicle damage table, optional critical table, road quality and obstacle table | no — GM rule |
| 43-51 | Military unit generation; soldiers raised from survivors learn the core Soldier's skills without bonuses | no — GM rule |
| 53-65 | Military base generation and encounters | no — GM tables |
| 66-86 | Survivor, caravan, hideout and location encounter generators | no — GM tables |
| 87-92 | Campaign start time-line, 5 stages | no — GM option |

## Classes

### Playable O.C.C.s (5) — pages 20-30

None prints an experience table, and none names a core table to use: the
O.C.C. text was searched for `experience`, `XP` and a level table, and its only
hits are per-level skill increases. The military personnel table (50-51) lists
them without XP either. So **the XP table for each is a gap**, to be settled by
Nate's ruling among the core's seven (Survivor/Ordinary People, Scrounger &
Retro-Savage, Hound Master, Reaper & Death Priest, Soldier, Shepherd of the
Damned, Half-Living; core p.158-159).

| class | pages (block) | requirements | special abilities | Hand to Hand | XP table |
|---|---|---|---|---|---|
| Sentinel | 20-21 (21) | I.Q. 10, M.E. 10 | Climbing Expert 46% +4%/lvl; Local Knowledge; Eye for Detail (+2 Perception on trails, ambushes, zombies) | Basic | none printed — gap |
| Survivalist | 22-24 (23-24) | I.Q. 10 | none numbered; orientation and belief tables (23) | Expert | none printed — gap |
| Wheelman | 24-26 (26) | P.P. 10 | in-vehicle bonuses; occupation table, 8 rows | Basic | none printed — gap |
| Zombie Hunter | 26-28 (28) | M.E. 10 | Bait and Decoys 70% +3%/lvl; Hatred for the Dead (-2 zombie A.R.); Lore: Greater Zombies (special zombies' bonuses halved) | Expert | none printed — gap |
| Zombie Researcher | 28-30 (30) | I.Q. 14 | Lore: Zombies 55% +5%/lvl; Profession Before the Wave, 9 choices | Basic | none printed — gap |

Every block lists O.C.C. bonuses, Common skills, O.C.C. skills, Electives (6;
the Researcher 5), Secondary skills at set levels, equipment and trade goods in
dollars (1D6x1,000 to 3D6x1,000). The Survivalist block prints its
Transportation pick with the plus sign of the bonus missing; read it as +10%.

No id collides with a published class (`imported_classes`: 0 of 5 matched).
The Zombie Hunter is not the Rifts Bounty Hunter the diff names as nearest.

### Not classes

- **Military personnel** (50-51): soldiers use the core Soldier; specialists are
  existing O.C.C.s. Nothing to import as a class.
- **Road Reaper** (50) is named in the specialist list but not defined in this
  book; left out.

## Catalog diff

Run against **production** (`--remote`) on 2026-12-20, one run per table, with
`WORKSHOP_OCR_CACHE` set. Every MISSING was hand-checked against its nearest
match and a name search of the table. A matched row is a Rifts, Heroes
Unlimited or Nightbane row: once a `dead-reign` system exists it is a source
to copy figures from, not a row this game can use, because `system` is per row.

### imported_classes: 0 matched, 5 missing, all true gaps

`node scripts/catalog-diff.mjs --remote --table imported_classes --entries dred-classes.json`
returns **matched 0, missing 5** of 979 rows. (`--table classes` does not
exist in production.) Nearest names (Engineer, Herbalist, Seerman, Bounty
Hunter, Cyber-Snatcher) are unrelated.

### skills: 19 matched, 4 missing, 2 true gaps

**matched 19, missing 4** of 528 rows. Matched: Roadwise, Combat Driving,
Vehicle Armorer, Weapons Engineer, Jury-Rig, Outdoorsmanship, Spelunking,
Tailing, Sniper, Trap/Mine Detection, Crime Scene Investigation, Toxicology,
NBC Warfare, Chemistry: Analytical, Chemistry: Pharmaceutical, Pathology,
Recognize Weapon Quality, Preserve Food, Identify Plants & Fruit.

| book prints | nearest | verdict |
|---|---|---|
| Climbing Expert | Climbing | not a skill: a Sentinel special ability with its own base. A class ability row, not a catalog skill |
| Knowledge in the Use of Bait and Decoys | Knowledge of Magic | not a skill: a Zombie Hunter special ability |
| **Lore: Zombies** | Lore: Vampires (Nightbane) | **true gap.** No `Lore: Zombies` row exists (a search of every `Lore%` skill returns 33 rows, none for zombies). It is a core skill: the core describes it under the Reaper's abilities (core p.77) and grants it to other core O.C.C.s (core p.69, 80, 83, 93). The core survey's skill diff did not list it, because its entries came from the core's skill list, where it is not printed. This book is the third place it appears (Hunter O.C.C. skill +10%, Researcher special ability). It belongs to the core's import |
| **Parapsychology** | Psychology | **true gap**, already in the core survey's diff; the core's import |

### gear: 6 matched, 38 missing; 2 false gaps, 4 near, 33 true gaps

**matched 6, missing 38** of 6,182 rows. One match is false: `Wood (vehicle
armor)` matched only by alias to *Elemental Shuriken: Wood*. The real matches
are Hand Grenade (the catalog row is an estimate with no damage), Hard Armor
Vest (HU/Nightbane A.R. 12 / S.D.C. 120, the same figures), Field Radio,
Survival Knife (the book prints 1D6+1; the RUE row 1D6) and Bayonet (1D6 both).

| book prints (page) | catalog holds | verdict |
|---|---|---|
| Folding Pocket Knife (61) | Pocket Knife (RUE, 1D4) | false gap, same figures |
| Riot Gear (60) | Riot Armor (HU / Nightbane, A.R. 14 / S.D.C. 180) | false gap, same figures |
| Rifle Launched Grenade (61) | Rifle Launcher Grenades (HU / Nightbane) | near: same 2D4x10, but the book's radius is 15 ft against 20 ft |
| C4 (59) | C4 (Military HE) Plastique (Northern Gun One) | near: the catalog prices by weight; the book gives one charge, 3D6x10 in 25 ft |
| Ballistic Vest (61) | Riot Jacket (HU / Nightbane, A.R. 10 / S.D.C. 60) | near: same figures, different name; decide at import |
| 60 mm Mortar Round (62) | Mortar Shells (HU / Nightbane, no damage stored) | near: the book's 2D4x10+20 in 50 ft is the more complete row |
| Claymore Mine (59-60) | Claymore (a sword) | true gap |
| Javelin Antitank Weapon (60) | Javelin (a thrown spear) | true gap |

The other 31 true gaps: 6 improvised vehicle armor grades (34-35, Wood
included), 10 vehicle extras and mods (35-36), 9 vehicle weapons (36-37;
Mounted Machine-Gun defers to the core's stats), Razor Wire, Breaching Charge,
Flak Jacket (A.R. 10 / S.D.C. 50), Ordnance Disposal Suit, Mk 19 Automatic
Grenade Launcher and Squad Automatic Weapon (59-60; the SAW defers to the
core's stats). Gear here has no price; a NULL cost is the finished state.

**At import (2026-12-24)** two verdicts above moved. The Flak Jacket is not a
gap: the held Armor Vest has the same A.R. 10 and S.D.C. 50. The C4 is its own
row, one fused charge, because the held explosives are priced by weight.

### vehicles: 5 matched, 21 missing; 7 false gaps, 12 true gaps

**matched 5, missing 21** of 1,080 rows. Matched: Full-Size Sedan, Luxury
Sedan, Sports Car, Jeep, Semi-Truck (Cab Only) — the Heroes Unlimited p.221 and
Nightbane p.231 rows. False gaps by name, the same vehicles in those two
books: Compact Car (Compact), Mid-Size Sedan (Mid-Size), Minivan (Mini Van),
Full-Sized Van (Full-Size Van), Small Truck/Pickup (Small Truck), 16 Foot
Truck/Camper (16ft Truck), 24 Foot Truck/RV (24ft Truck).

The figures differ from HU and Nightbane (2012 prices, A.R. added, some S.D.C.
moved: Mid-Size 360 against 350, Sports Car 290 against 350). They match the
**core Dead Reign**, which prints the same 13 civilian vehicles on core
p.125-126 with the same costs; only the SUV differs ($24,000 here, $23,000
there). So these 13 are core reprints, imported once from the core.

Of the 21 missing: the 7 false gaps, the SUV (a core reprint), the p.60
military group (no stats) and 12 true gaps, new to Dead Reign (31-33, 60): ATV, Semi-Truck with Trailer, School
Bus, Long-Distance Coach, Farm Tractor, Bobcat/Mini-Dozer, Bulldozer, Backhoe,
Industrial Dump Truck, Armored Car, Military Humvee (A.R. 14, S.D.C. 350) and
EOD Robot (A.R. 12, S.D.C. 120). The other military vehicles on p.60 (staff
car, jeep, truck, APC, M1A1, UH-60, cargo plane) carry no stats here and refer
to the core.

### creatures: 2 matched, 19 missing; 1 false gap, 7 not creatures, 11 true gaps

**matched 2, missing 19** of 1,175 rows. Matched: Black Bear and Grizzly Bear,
Rifts Canada (p.143-144) rows; compare figures at import. False gap: Wolves
(95-96) against Common Gray Wolf (Rifts Canada p.146).

Not creature rows: Chained Zombies (9, no block), Military Dog (60, a table row
with no stats), and five encounter-table entries (Live Wire 63, Pattern Zombie
Survivors 70, Zombie Laboratory 75, Thinker Lair 82, Pattern Postman 84).

True gaps: the 8 zombies with stat blocks (7-19) and Alligator (93; the nearest
real animal is the Rifts Africa crocodile), Cougar/Mountain Lion (95) and Wild
Boar (95). The zombies need the per-location S.D.C. and Natural A.R. the core
survey names under *Creatures*.

## Extraction plan

Written when blocked on the core: nothing could be written until `dead-reign`
existed as a `system` (core survey, gap 1 of *What the creator would need*).
The creature rows of 2026-12-21 and 2026-12-22 carry `system` `dead-reign`. The steps:

1. 5 O.C.C.s from pp.20-30 — requirements, bonuses, O.C.C./Elective/Secondary
   skills, Hand to Hand, special abilities, equipment, trade goods; the XP
   table each uses by Nate's ruling. One PR.
2. Lore: Zombies and Parapsychology arrive with the core's skills, not here.
   This book adds the Researcher's 55% +5% base as a class ability.
3. 12 new vehicles from pp.31-33 and 60, after the core's 13 civilian
   vehicles. One PR.
4. About 33 gear rows from pp.34-37 and 59-62 (armor, explosives, weapons,
   vehicle armor and mods as plain gear), no prices. One PR.
5. 11 creatures from pp.7-19 and 93-95, with the wolves and bears copied from
   this printing rather than the Rifts Canada rows. One PR.

What is deliberately left, with the reason for each:

- **Vehicle, military and encounter rules** (34-92) — GM rules and tables, no
  catalog table holds them.
- **Multi-Zombie variants, Chained Zombies, Walking Grave forms** — modifiers
  on a held block; recorded in the parent creature's description.
- **Encounter-table zombies and the Military Dog** — no stat blocks.
- **Military personnel** (50-51) — no class; the core Soldier.
- **The 13 civilian vehicle reprints** — the core's rows.
- **Named people** — quote attributions only, no stats.

## Rulings

Nate, 2026-12-20, taken as the Dead Reign survey batch recommended:

- **Each of the five O.C.C.s uses the nearest core XP table**, and its class notes say which table and that the book prints none (gap 1). The import picks the table from the core O.C.C. each class most resembles.

## Gaps to file

Not filed here: `BOOK-INGEST-AUDIT.md` is untouched by this survey.

1. No XP table for the five O.C.C.s, and no pointer to a core table: a ruling
   on which of the core's seven each uses (data once ruled). **Ruled 2026-12-20: as recommended, see *Rulings*.**
   **Fact for a later ruling (2026-12-23):** *In the Face of Death* (printed
   141-142) says it supplies the missing ladders for these five. Its Zombie
   Hunter ladder starts level 2 at 2,051 and level 15 at 354,501, as the stored
   Reaper ladder does; the levels between were not compared. Its Sentinel
   (1,926 / 300,001) and Survivalist (2,001 / 329,401) ladders differ from the
   stored ones (2,101 / 328,801 and 2,051 / 354,501).
2. `Lore: Zombies` is missing from `skills` and the core survey's diff missed
   it; add it to the core's import (core p.77).
3. The Wheelman occupation (24-26) and the Researcher's profession (28-30) are
   second-choice skill packages: the same need as the core's Survivor
   occupation and Soldier M.O.S. (core gap 1).
   **Settled 2026-12-22:** each job and profession is its own O.C.C., restricted
   to its parent class.
4. Secondary skills granted at later levels (21-30): check whether the creator
   can grant them; code if not. **Checked 2026-12-22:** it can, through
   `secondary_skills.schedule`; all five O.C.C.s use it.
5. Survivalist orientation and belief tables (23): optional background tables,
   code beside the core's Special Aptitude tables (core gap 5). **2026-12-22:**
   both tables are notes on the Survivalist; the Devil row's +1 vs Horror Factor
   is not in its totals.
6. Improvised vehicle armor and mods (34-37) as modifications to a vehicle: no
   picker exists; gear rows until one does. **Filed 2026-12-23:**
   BOOK-INGEST-AUDIT.md F206.
7. (Resolved in this PR: the registry note now records that p097 carries folio 96 inside its art key.)
8. Survival Knife (1D6+1 here, 1D6 in RUE) and Rifle Launched Grenade (15 ft
   here, 20 ft in HU/Nightbane): differing figures to record when the Dead
   Reign rows are written. This book also disagrees with itself on the knife:
   2D4 in the O.C.C. equipment (printed 21, 24, 26, 30), 1D6+1 on the military
   zombie table (printed 61). The four classes state 2D4.
   **Recorded 2026-12-24:** neither got a row; see *Figures that differ*.
9. The Walking Grave (printed 19) prints +2 on initiative among its bonuses and
   -2 to initiative among its penalties. Neither is in its `combat` figures;
   `bonuses_note` gives both. A ruling on which is meant (or a net of 0) would
   be one data fix.
10. The cougar here and the mountain lion of *Dark Places* (printed 41) are one
    animal in two books. **Ruled by Nate, 2026-12-22:** Dead Reign keeps this
    row only, and the other book's figures are a note on it (`~754-`).
11. Basic Engineering (+10%, printed 30, the Physicist) is defined in neither
    this book nor the core's skill list (core p.192-193). Stored as a pick of
    Mechanical or Electrical Engineer; a ruling may name another skill.
12. The Hydraulic Breaker or Drop Hammer (printed 36) contradicts itself on
    vehicles: its damage line includes a vehicle in front of the tool, and its
    closing note says it cannot be used against vehicles. The row states both; a
    ruling on which is meant would be one data fix.

### Figures that differ

Read off production (`--remote`) on 2026-12-22, for a later ruling. Nothing was
overwritten. The held bears and wolf are `rifts` rows, which a Dead Reign
character does not see, so each animal has its own `dead-reign` row.

| animal | this book prints | the other row holds |
|---|---|---|
| Black Bear | weight, males 130-550 lbs and females 90-240 lbs | `black-bear` (Rifts Canada): 250-320 pounds |
| Grizzly Bear | 3 attacks; life span 20-40 years | `grizzly-bear` (Rifts Canada): 4 attacks; 20-30 years |
| Wolf | P.P.E. 3D6 | `common-gray-wolf` (Rifts Canada): P.P.E. 5D6 |
| Cougar | Prowl 85%; burst of 2D4 minutes; I.Q., P.S., P.P., P.P.E. and Horror Factor printed | *Dark Places* mountain lion (no row of its own; a note on this one, `~754-`): Prowl 66%; burst of 1D4 minutes; none of those five printed. H.P., S.D.C., attacks, damage and combat bonuses match |

The boar's tail is printed as 8 inches (0.18 m), which do not agree; the row
keeps both.

Gear, read off production (`--remote`) on 2026-12-23. The held rows stand and
neither item got a row of its own.

| item | this book prints | the held row has |
|---|---|---|
| Rifle Launched Grenade (61) | 15 foot blast radius | Rifle Launcher Grenades (HU / Nightbane): 20 foot |
| Survival Knife (61) | 1D6+1 | Knife: Survival (HU): no damage; Survival Knife (`rifts`): 1D6 |

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-20 | — | cache built (98 pp), offset +1 verified |
| 2026-12-20 | `pal/docs/dead-reign-survey` | survey written; nothing imported |
| 2026-12-21 | `pal/data/dead-reign-endless-dead-zombies-a` | the Fast-Slow Zombie, Fused Zombie, Multi-Zombie and Parasite Juggernaut (printed 7-13) as 4 `dead-reign` creatures with 25 attacks (`~697-`) and 38 body locations (`~698-`); creatures citing this book 0 to 4; applied `--remote` before the merge. Chained Zombies and the six Multi-Zombie types are prose in their parent's row; the type table's per-type combat figures have no shape: BOOK-INGEST-AUDIT.md F180 |
| 2026-12-22 | `pal/data/dead-reign-endless-dead-zombies-b` | the Silent Sloucher, Spare-Parts Thinker, Twin Speedster Zombie and Walking Grave (printed 13-19) as 4 `dead-reign` creatures with 23 attacks (`~747-`) and 35 body locations (`~748-`); creatures citing this book 4 to 8; applied `--remote` before the merge. The Walking Grave's three forms are prose in its row: each has its own Spd, and the stored one is the Humanoid's, the same gap as BOOK-INGEST-AUDIT.md F180. Its initiative awaits a ruling (*Gaps to file* 9) |
| 2026-12-22 | `pal/data/dead-reign-endless-dead-animals` | the alligator, black bear, grizzly bear, cougar, wild boar and wolf (printed 93-96) as 6 `dead-reign` creatures with 15 attacks (`~752-`), no body locations printed; creatures citing this book 8 to 14; applied `--remote` before the merge. The held Rifts bears and wolf are untouched (*Figures that differ*). No new finding: nothing in this batch needs the app to change |
| 2026-12-22 | `pal/data/dead-reign-endless-dead-packages` | the Wheelman and the Zombie Researcher as 2 race-slot classes, with 8 Wheelman jobs and 9 Researcher professions as 17 O.C.C.s, each restricted to its parent (printed 24-26, 28-30); classes citing this book 0 to 19; applied `--remote` before the merge. XP ladders by the ruling above: the Wheelman takes the core's Hound Master, the Researcher its Shepherd of the Damned. The Chemist's three specialties are a pick of one package. Gas cans, antibiotics, surgical masks, notebook, digital recorder and ammunition have no gear row and are named in the class text. No new finding: nothing in this batch needs the app to change |
| 2026-12-22 | `pal/data/dead-reign-endless-dead-classes-a` | the Sentinel and the Survivalist as 2 O.C.C.s (printed 20-24; `add-dead-reign-sentinel-class.sql`, `add-dead-reign-survivalist-class.sql`); classes citing this book 19 to 21; applied `--remote` before the merge. XP ladders by the ruling above: the Sentinel takes the core's Soldier, the Survivalist its Reaper. Pitons, climbing hammer, lightsticks, laser pointer, gas can, camp stove, extendable baton and ammunition have no gear row and are named in the class text. No new finding: nothing in this batch needs the app to change |
| 2026-12-23 | `pal/data/dead-reign-endless-dead-classes-b` | the Zombie Hunter as 1 O.C.C. (printed 26-28; `add-dead-reign-zombie-hunter-class.sql`); classes citing this book 21 to 22; applied `--remote` before the merge. XP ladder by the ruling above: the core's Reaper. Its +1 to strike with long-range weapons is a special ability, not in the totals. The lures, traps and ammunition have no gear row and are named in the class text. No new finding: nothing in this batch needs the app to change |
| 2026-12-23 | `pal/data/dead-reign-endless-dead-vehicles` | `~784-dead-reign-endless-dead-vehicles.sql`: 12 `vehicles` rows with 2 `vehicle_locations` and 1 `vehicle_weapons`, system `dead-reign`, all S.D.C., each citing its printed page: the ATV (31), semi-truck with trailer (32), school bus (32-33), coach, farm tractor, bobcat, bulldozer, backhoe, industrial dump truck and armored car (33), and the military Humvee and EOD robot (60). None was held (`catalog-diff --remote`, 2026-12-23: matched 0, missing 12), so no figure differs from a held row; the ATVs and bulldozer held under `rifts` are different M.D.C. machines. The 13 reprints of core vehicles are skipped. An open "+" cost stores the low end; the semi's main body is its cab; the Humvee and the robot print no price. Vehicles citing this book 0 to 12; the script goes to production before the merge. No new finding: the printed travel range is kept in the description, which is BOOK-INGEST-AUDIT.md F191 |
| 2026-12-23 | `pal/data/dead-reign-endless-dead-vehicle-gear` | `~804-dead-reign-endless-dead-vehicle-gear.sql`: 25 `gear` rows, system `dead-reign`, all S.D.C., each citing its printed page: 6 improvised vehicle armor grades (34-35), 10 extras and modifications (35-36) and 9 vehicle weapons (36-37). None was held (`catalog-diff --remote` and reads by name, 2026-12-23), so no figure differs from a held row. No price is printed, so `cost` is NULL. The armor is category `gear`, not `armor`, because nobody wears it: its `ar` and `sdc` are the printed A.R. and the S.D.C. added per side covered, and the chain link fencing prints no A.R. The Mounted Machine-Gun prints no damage and is the mounting, not the gun. Fuel tanks, the preservation table and alternative fuels (34) are GM rules, left out. Gear citing this book 0 to 25; applied `--remote` before the merge. New finding: a vehicle cannot carry a modification, BOOK-INGEST-AUDIT.md F206 |
| 2026-12-24 | `pal/data/dead-reign-endless-dead-military-gear` | `~812-dead-reign-endless-dead-military-gear.sql`: 24 `gear` rows, system `dead-reign`, all S.D.C., each citing its printed page (59-62): explosives, the SAW, Mk 19, Javelin and 60 mm mortar, the disposal suit, and field and medical kit. No price is printed, so `cost` is NULL; the SAW, the mortar and the riot baton print no damage and store none. Items held for the same thing are skipped, two with differing figures (*Figures that differ*); the script header lists them all. Gear citing this book 25 to 49; applied `--remote` before the merge. No new finding: nothing in this batch needs the app to change |

### What remains

Nothing from the extraction plan; the last of it, the gear of printed 59-62,
went in on 2026-12-24. Left out on purpose: the vehicle, military and encounter
rules and tables (34-92), and five items of printed 61-62 that are a bare name
(wristwatch, tarp and foam mat, whistle, metal detecting wand, map). The
questions still open for a ruling are under *Gaps to file* and *Figures that
differ*. The Sentinel's class text names a laser pointer and 12 hour
lightsticks, which now have gear rows it does not cite.

The figures below were measured before those imports. `node scripts/source-coverage.mjs --remote`
(2026-12-20) lists no line for `dead-reign-endless-dead` in its **BY BOOK
list** because no row cites it (matches *Rows citing this book: none*); the
book's line would read:

```
  dead-reign-endless-dead   0 / 0
```

That run's `BACKLOG` block, global counts, none of them this book's (it has no
rows):

```
BACKLOG       rows an importer created and nobody finished
  gear stubs            13   description still says STUB — created by class import
  skill stubs            6   created by an import and never given a base %, a bonus or a note
  spell stubs           58   level 0 and 0 P.P.E.
  psionic stubs          3   0 I.S.P.
  spell text missing     1   nothing for the codex to show
  psionic text missing   0   nothing for the codex to show
```

`other` is zero: there are no rows to be untraceable.
