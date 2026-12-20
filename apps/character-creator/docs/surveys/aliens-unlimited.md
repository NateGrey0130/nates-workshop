# Aliens Unlimited (Revised) — survey

**Status:** `imported` — the 8 spells (printed 21-22), 2 psionic powers (22-23) and the 5 space skills (10: 3 new rows, 2 held ones given Heroes Unlimited bases) shipped 2026-12-19, and 9 of the 11 bionic items (printed 20-21) the same day, and 5 of the 9 named NPCs (the two agency directors and three Lock Down Alpha agents, printed 25-33) after them, then the other 4 (Washington, Arthur Harding, Shatter and Ander Michaels, printed 33-38 and 43-44), then the Triton Industries and S.H.O.C.K. armor and weapons (12 gear rows, printed 40 and 44-45) and the two S.H.O.C.K. mobile headquarters (2 vehicles, 45-46), then the first 7 of the 14 monster blocks (printed 158-165), then the other 7 (printed 165-174), then the 7 amphibian races (printed 52-60), then the 7 aquatic races and the Darclon (printed 38-39 and 60-68), then the 7 ape races (printed 68-76), then the 7 avian races (printed 76-84), then the 7 canine races (printed 84-93), then the 7 feline races (printed 94-103), then the first 7 human and humanoid races (printed 103-113), then the last 8 (printed 113-122), then the 7 insect races (printed 122-132), then the 7 mineral races (printed 132-140), then the 7 reptile races (printed 141-149), then the 7 vegetation races (printed 149-157), then the melee weapon tables (34 gear rows, printed 175-176), then the conventional, gimmick, special large caliber and rapid fire firearms (23 gear rows, printed 176-180), then the advanced bows, incendiary weapons and cold weapons (25 gear rows, printed 180-184), then the energy, stun and sonic weapons (31 gear rows, printed 185-187), then the body armor, exoskeletons and power armor (24 gear rows, printed 188-191), then the environmental armor, shields and other equipment (15 gear rows, printed 191-193), then the 7 humanoid robot and android types (7 vehicles rows of class drone, printed 194-196), then the 16 civilian vehicles (trucks, hover cycles, hover cars, the A.T.V. Hover Vehicle and the Hover Platform, printed 198-199), then the 5 worn personal flight items (5 gear rows, printed 199-200), then the 6 military vehicles and VTOL aircraft (6 vehicles rows, printed 200-201), then the 6 spacecraft packages (6 vehicles rows, printed 202-203), which closed the import on 2026-12-20; what was deliberately left is listed under *What was not imported*. Surveyed as: 87 alien race blocks, 14 monster blocks, 9 named NPCs, 8 spells, 3 psionic powers, 5 skills, 11 bionic items and a 30-page equipment section are the candidate import; the catalog diff found nearly all of it new. (2026-12-18)

**Rows citing this book:** gear 178, vehicles 37, skills 3, skill_system_bases 2, spells 8, psionic_powers 2, notable_npcs 9, creatures 100

Slug `aliens-unlimited`. Cached 2026-12-18 from
`HU - Aliens Unlimited - Revised.pdf`, 216 PDF pages, **text layer**.
Copyright 1994, revisions and new artwork copyright 1999; the copyright page
(printed 2, cache p003, read off a render) prints PDF Edition - January 2018
and no printing number. The title page (printed 3, cache p004, cache text
only) prints Revised over Aliens Unlimited. Written by Wayne Breaux Jr., with
additional text, rules and development by Kevin Siembieda.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## This book is written for Heroes Unlimited 2nd Edition

The catalog's core book (`heroes-unlimited-core`) is the 1987 Revised first
edition. This book is not written for it:

- Printed 7 says the alien character generation section is the one from the
  Heroes Unlimited Second Edition rule book, reprinted here.
- Printed 8 cites Heroes Unlimited, Second Edition, page 18 for natural armor.
- Printed 9, 21 and 23 cite core-book pages 116, 158, 162, 189, 192 and 339.
  The Revised core has 238 printed pages, so page 339 cannot be in it; in the
  Revised core psionics start at 127 and super abilities at 163, not 189.

What that means for portability, judged by content and not by the label:

| content | portable to the Revised core on hand? |
|---|---|
| race, monster and NPC stat blocks (attribute dice, hit points, S.D.C., abilities) | largely yes - self-contained; super abilities and skills they name must each be matched to a held row, and a 2nd Edition-only ability will not match |
| spells, psionic powers, skills, bionic items, equipment | yes - self-contained blocks with their own range, duration, cost |
| the creation steps and random tables (printed 7-20) | no - they restate the 2nd Edition alien category and point into 2nd Edition pages |

## Page offset

The slug is registered in `scripts/books.json` in this same PR:
`page_offset: 1`, `printed_pages: 206`. Printed folio F is cache `p<F+1>.txt`
and `read-columns.py <F+1>`.

Checked by reading the printed folio at sixteen points. Off renders: printed
2, 4 and 5 (cache p003, p005, p006, full pages) and printed 32, 55, 78, 110,
117, 175, 197, 201, 204, 205, 207 and 208 (bottom strip of cache p033, p056,
p079, p111, p118, p176, p198, p202, p205, p206, p208, p209). Off the cache
text: a folio line agrees at +1 on every page from cache p002 to p209 that
carries one. One constant offset; no exception region.

- `printed_pages` is 206, not the manifest's 208. The Index of Aliens starts
  on printed 205 (cache p206) and its last six lines are at the top of
  printed 206 (cache p207); the rest of printed 206 and all of 207 and 208
  are house advertisements that still carry folios. Cache p210-p215 are
  unnumbered advertisements and an order form; p216 is the back cover.
- Cache p001 is the cover. Cache p033 and p205 (printed 32 and 204) carry no
  text at all and p198 (printed 197) only a caption: art pages.
- Welded pages (columns in one block): cache p064, p128, p176, p182, p191,
  p192 (printed 63 Nattereri, 127 Photins, 175 melee weapon tables, 181 bows
  and weapon features, 190 exoskeletons and power armor, 191 environmental
  armor), plus advertisement pages p210, p212, p213. Read the six content
  pages off a render.
- Glyph-corrupt pages: cache p081 (3), p030 (1), p092 (1), i.e. printed 80
  (Struthios), 29 (Ego) and 91 (Vulpese). Read every number on them off a
  render.
- Letters in digit slots as the detector counts them: cache p113 (2) and p032
  (1), printed 112 and 31.
- **The detector undercounts badly on this book.** The text layer prints the
  dice letter D as the digit 0 in most stat blocks (the cache reads `306`
  where the page prints 3D6, `1 04` for 1D4, `204x1 0` for 2D4x10), prints
  multi-digit numbers with a space after a leading 1 (`1 0` is 10, `1 ,000`
  is 1,000), prints I.Q. as `La.` or `1.0.`, and prints A.R. as `A.A.`. All
  of it is ordinary characters. Treat every dice expression in every block
  as suspect and read it as the expression it can only be; a render settles
  it, since the ink is clean on the pages rendered.
- The Contents (cache p005-p006) comes out of the cache as names and page
  numbers in separate runs; it was read off a render at 110 dpi, clean.

## The book's authority tables

| page | table | states |
|---|---|---|
| 4-5 | Contents | about 230 lines with start pages: every creation step, every organisation and named NPC, all 86 catalog races by group, 15 monster lines, 22 equipment sections |
| 205-206 | Index of Aliens (the Contents calls it Alphabetical List of Aliens) | every race with its group in brackets and start page, then an Organizations block |
| 9 | Random Super Power Category Table; Random Number (and type) of Super Abilities Table | 8 percentile lines; 6 percentile lines |
| 9-10 | education and skills table for aliens | 7 skill ranges with their selections and bonuses |
| 10-20 | Expanded and Optional alien generation tables | appearance, physiological modifications, reasons for coming to Earth, familiarity, money, random equipment, special ranged and melee weapons, special vehicles, race determination Tables A and B |
| 21 | Alphabetical List of New Spells | 8 spells, each with a parenthetical number |
| 175-176 | melee weapon tables | Kisentite, Vibro-Blade and Energy weapons: type, length, weight, damage, cost |

The Contents is the more useful: it is the only list that names the NPCs and
the equipment sections. The Index is a second reading of every race's start
page, and it has faults of its own: it lists Cebus twice (69 and 70) and has
no Capucis line, where the Contents gives Capucis 69 and Cebus 70; it files
Darclons under amphibian at 38 and Atorians also as Fehrans. Where they
differ the Contents and the page heading win.

The spell list's parenthetical is the P.P.E. cost, not a level or a pick
cost: all 8 agree with the P.P.E. line of the spell's own block (5, 15, 45,
15, 10, 5, 3, 3). Level is printed once, in each block's heading. So P.P.E.
is reconciled and level is transcribed.

There is no experience table in the book. Start pages are printed twice
(Contents and Index) for races and once for everything else.

## Inventory

Counted by structure over all 216 cached pages, not by reading prose.

| section | printed pages | what is there |
|---|---|---|
| front matter | 1-5 | warning (1), dedication and copyright (2), credits and title (3), Contents (4-5) |
| Running a Galactic Campaign | 6-7 | prose |
| Creating a Character, Steps 1-5 | 7-10 | rules prose; Horror Factor and Rifts conversion notes (8); the two random tables and the 7 alien skill ranges (9-10) |
| New Skills | 10 | 5 one-line skills with base percentages |
| Expanded Alien Character Generation Tables | 10-17 | percentile tables with bonuses; random equipment items with inline stats (16-17) |
| Optional Alien Generation Tables | 18-20 | race determination Tables A and B, steps 2-4 |
| New Rules and Abilities by Super Power Category | 20-23 | 11 bionic items (20-21), 8 spells (21-22), 3 psionic powers (22-23); experiments, mutants, physical training and robotics are prose |
| Alien Watch Groups: government agencies | 24-34 | Project Tyche, Project Secure, Lock Down Teams; 6 named NPC blocks |
| Civilian organisations | 34-46 | Triton Industries (with armor and weapons, 39-40), Reach Up, S.H.O.C.K. (with armor and a mobile headquarters, 44-46); 3 named NPC blocks; the Darclon race block (38-39); a Standard TST Field Team (35) |
| Galactic Organizations | 47-50 | Atorian Empire, Federation of Allied Races, Niamese Coalition, Tagoniglomerate, Thissera-Micean Cooperative, Space Pirates (Dark Breeze, Diatome Pirates, Raiding Clans); prose, no stat blocks |
| A Catalog of Aliens | 51-157 | 86 race blocks in 11 groups; three shared-ability sections (insect 122-124, mineral 132, plant 149-150) |
| Galactic Monsters and Evil Beings | 158-174 | 14 stat blocks |
| Weapons and Equipment | 175-197 | about 150 priced entries and table rows (see below) |
| Vehicles, Military Vehicles, Spacecraft | 198-203 | about 20 civilian vehicles and personal flight items, 6 military vehicles, 6 spacecraft packages, 7 spacecraft weapon classes |
| Index of Aliens | 205-206 | see authority tables |
| advertisements | 206-208 and unnumbered | not content |

Marker counts behind the table: `Alignment:` or `Alignments:` on 122 cache
pages, `Attributes:` on 121, `Average Life` on 93, `Natural Abilities` on
82; `Rate of Fire` on 13 pages and `Cost:` on 36; `Model Type` and
`M.D.C. by Location` zero.

### The race catalog (printed start page)

Every one of the 86 has, between its start page and the next, the markers
Alignment, Attributes, Hit Points, Height, Weight, Average Life Span and
P.P.E. (the Atorian block's alignment line is worded differently and was not
matched; the seven insect and six of the seven plant races give armor by
type instead of an S.D.C. line). Blocks also carry Super Powers/Abilities,
special weapons and vehicles, preferred armor, Familiarity with Earth and a
Rifts note.

| group | count | races |
|---|---|---|
| Amphibian | 7 | Axolotl 52, Caecil 53, Cameroon 54, Darkith 55 (no block), Deurycans 56, Mantella 57, Sorinam 58, Xenopus 59 |
| Aquatic | 7 | Cherion 60, Errasa 61, Inennsi 62, Nattereri 63, Salar 65, Salvelinus 66, Tinalis 67 |
| Ape | 7 | Anubios 68, Capucis 69, Cebus 70, Dyteens 72, Maeus 73, Thropo 74, Trogolo 75 |
| Avian | 7 | Elecians 76, Gallopas 77, Gymoy 78, Struthios 80, Tagonicans 81, Threskians 82, Timneh 83 |
| Canine | 7 | Canis 84, Dergins 86, Latrans 88, Lupis 89, Toyoc 90, Vulpese 91, Wulf 93 |
| Feline | 7 | Altaicans 94, Concol 95, Felias 96, Giris 97, Linx 99, Pantherans 100, Pume 101 |
| Human and humanoid | 15 | Aluta 103, Arerri 105, Arismal 106, Atorian 108, Darakans 109, Hathas 110, Kassans 112, Klikita 113, Manarr 114, Naidens 116, Rotharrs 117, Shissans 118, Silisons 119, Swips 120, Titons 121 |
| Insect | 7 | Danaus 124, Lixilas 125, Manteze 126, Photins 127, Pyralis 128, Relogians 129, Xippus 130 |
| Mineral | 7 | Basanite 132, Fredulians 134, Lassinikes 135, Liconians 136, Miceans 137, Raldemeans 139, Stoans 140 |
| Reptile | 7 | Aurovax 141, Baccarus 142, Erittima 143, Jenjorans 144, Nithians 146, Qua-Trau 147, Thisseras 148 |
| Vegetation | 7 | Camleans 150, Chianas 151, Erythros 152, Kisent 153, Lachinelians 154, Sprekalians 155, Tedeschians 157 |

With the Darclons (38-39, a race block inside the Triton Industries section)
that is **87 race blocks** as surveyed. Corrected 2026-12-19 with the
amphibian races: the Darkith (55-56) is a crime syndicate of renegade
Cameroons with no stat block, so the count of blocks is 86 and the amphibian
row above says 7. The book's own totals do not agree with that or
with each other: printed 7 says 84 specific races, printed 7 and 20 also say
80 or more, and the back cover says 85.

### Monsters (printed start page), 14 blocks

Brakkana 158, Cyklops-Serpentmen 159, Dark Breeze 161, Devourer Mound 162,
Dop-elpoep 162, Reipoc 164, Erishik 164 (the three Dopplegangers), Dragonoid
165, Lotha 166, Mendoline 167, Morphos 168, Riathenors 170, Vacuum Ghoul
172, Lilliamok Vampires 173. The Contents prints 15 lines because Vampyres
and Lilliamok Vampires are both listed at 173; the back cover's 15 monster
races is that count. Each block has Alignment, Attributes, Size, Hit Points,
S.D.C., Disposition, Natural Abilities and Power Category; most add Horror
Factor, Experience Level and Education Level.

Player-character notes, as read on the page (corrected 2026-12-19): the
"Optional player character race" line under each section heading belongs to
the block that follows it, not the one it ends, so the marked blocks are the
Cyklops-Serpentmen (also optional at the G.M.'s discretion in its stat block),
the Reipoc (may be allowed, with the G.M.'s approval) and the Dragonoid; the
Brakkana, Dop-elpoep and Erishik are not marked. The Dragonoid block gives starting age and level for player
characters. The section's opening (158) says the monsters are otherwise not
available as player characters.

### Named NPCs with a full stat block (9)

Special Agent Fores 25, Special Agent Sinder 27, Ego (Samantha Bolin) 29-30,
Komodo 30-31, Tinker (Michael Dax) 31-33, Washington (Brian Martin) 33-34,
Arthur Harding 36, Shatter 36-38, Ander Michaels 43-44. Each has Alignment,
Hit Points, Attributes, Experience Level, Education Level and Occupation.
The Standard TST Field Team (35) is a generic team, not a named NPC.

### Spells (8), printed 21-22

Breathable Air (level 3), Cold Wall (3), Create Gravity Well (7), Energy
Fist (6), Ice Blast (5), Magic Armor (1), Resist Cold (3), Resist Fire and
Heat (3). Each block has Range, Duration, Saving Throw and P.P.E. Energy
Fist gives a separate Rifts level and P.P.E.

### Psionic powers (3), printed 22-23

Electrokinesis (Super) - one heading with five sub-abilities, each with its
own range, duration and I.S.P. inline (resistance to electricity, Electrical
Discharge, Electric Bolt, control of electrical devices, Sense Electricity);
Resist Heat (Physical); Resist Cold (Physical).

### Skills (5), printed 10

Spacecraft Mechanics (Mechanical); Space Fighter, Space Transport and Cargo
Craft, Medium Class Military Vessels, Large Military Vessels (Pilot,
advanced). One line each: a base percentage and a per-level step, no
description. The page points to Mutants in Orbit and Rifts Phase World for
described space skills.

### Bionic items (11), printed 20-21

Bio-Comp Self-Monitoring System, Energy Melee Weapons, Extendible Hydraulic
Hands/Arm, Finger Camera, Gill-to-Lung Switching Mechanism, Gills, Internal
Comp-Calculator, Language Translator, Palm Laser Torch, Psionic
Electro-Magnetic Dampers, Third Eye. Each is a paragraph ending in a cost;
several print one cost for aliens and a second, dice-based cost for humans.

### Alien education (7 ranges), printed 9-10

General Studies, Pilot, Military Specialist, Science Specialist, Combat
Specialist, Rogue/Smuggler, Engineer.

### Equipment (printed 175-203)

Counted from a name-pattern scan of the cache, not a render; four of these
pages are welded, so the counts are approximate.

| section | pages | entries |
|---|---|---|
| Kisentite weaponry table | 175 | 10 rows (Battle Axe, Polearms, Spear, Knives, Sword, 2-H Sword, Clubs, Arrows, Katana, Kusari-Gama) |
| Vibro-Blade table | 175 | 8 or 9 rows (8 names and 9 damage cells in the cache) |
| Energy melee table | 175-176 | 11 rows (the same list with Stun Clubs and Shuriken) |
| Other notable melee weapons | 176 | 4: Particle Whip, Clippers, Cestus, Razars |
| Conventional firearms | 176-177 | 11 generic lines: Average Galactic and Earth-Type revolver, automatic pistol, sub-machinegun, assault rifle, shotgun; Average Galactic Light Machinegun |
| Gimmick weapons | 177-178 | 3: Bracelet Gun, Multi-Comp Annihilator, Turbulence Generator |
| Special large caliber firearms | 178-179 | 4: Ridelly .560, Korimyr, Stomper, Simpyr Takedown |
| Rapid Fire/Small Caliber | 179-180 | 5: Spitfire, Stinger Brae, Cerator SMG, TGC Riproar, TGC Riproar Mini-gun |
| Special ammunition | 180 | 5 kinds, each priced per weapon class: mercury-tipped exploding, plastique-tipped exploding, hollow point, Glaser, microjet |
| Advanced bows and arrows | 180-181 | 10: SC Penetrator, II and III, SC Mark II Penetrator, Compound Snap-Bow, Livian Crossbow, SAR Crossbow, CAL Bow, CAL Repeating Bow, Explosive Strap Gun |
| Advanced weapon features | 181-182 | 6 modifications: Weapon Balancing, Mercury Bead Recoil Diminishers, Ammunition Caliber Expansion, Additional Ammunition Capacity, H&M Microcomps, HUD Feed |
| Incendiary weapons | 182-184 | 10 weapons (High-Tech Flamethrower, Dragon Pistol and Rifle, Incendiary Pistol, Rifle and Field Gun, Atorian Incendiary Gun, Atorian Field Artillery Plasma Ejection Cannon, Plasma Pistol, Plasma Ejector) and 3 ammunition or fuel entries |
| Cold weapons | 184 | 5: Dense Ice Pistol and Rifle, Freezing Pistol and Rifle, DIP Fragmenting Grenade |
| Energy weapons | 185-186 | ion 6, laser 8, microwave 2, particle beam 4 |
| Stun weapons | 186-187 | 3: Light, Normal or Medium, Heavy |
| Sonic weapons | 187-188 | 6 pistols and rifles (Blaster, Stunner, Disrupter), Atorian Variable Sonic Rifle, Atorian Sonic Cannon |
| Body armor | 188-189 | Kisentite 5, Crystal 3 rows, Atorian Diamond 2 or more rows, Flexible Armored Suits 3 rows, Kinetic Suits, Thermolate |
| Power armor | 189-190 | Hostile Environment Survival Suits, Light, Utility and Combat Exoskeleton, Light and Heavy Power Armor, Jet Pack |
| Environmental suits and special features for armor | 190-192 | Environmental System, Hostile Environment Survival Armor (light and heavy), Full Environmental Battle Armor, Shields; 7 features (insulation, Force Field Generators, three coatings, Radiation Shielding, Magnetic Boots) |
| Other equipment | 192-194 | 6 devices (Micro-Translator, Atmosphere Analyzer, Chemical Analyzer, Portable Medical Computer, Radiation Detector, Navigation Mini-Computer), ABE Dampers, a cloned-parts price list (4 lines), an alien bionics note |
| Humanoid robots and androids | 194-197 | 7 types with statistics lines: Communication and Translator Android, Navigation and Pilot Android, Medical Robots, Mini-Reconnaissance Robot, Standard Humanoid Combat Robot, Standard Battlefield Robot, Standard Assault Robot |
| Vehicles | 198-200 | 2 trucks, 4 hover cycles, 8 hover cars and one A.T.V. Hover Vehicle, Hover Platforms, Detachable Jet Pack, Micro-Jet Boots, Antigravity Disks, Jewelry and Suit |
| Military vehicles | 200-201 | 6: Military Hover APC, One-Man Fan Jet, One-Man Gyrocopter, Assault Rotor-Jet, Atorian Sonic Hover Tank, Typical Energy Weapon Tanks |
| Spacecraft | 202-203 | 6 packages (Shuttle, Cargo Shuttle, Space Fighter Craft, Medium Assault Craft, Heavy Assault Craft, Battleship) and 7 weapon classes with damage and range; the page defers construction rules to the Galaxy Guide |

Also outside that section: Triton Industries armor and weapons (39-40,
including a Recoil Diminisher exoskeleton), S.H.O.C.K. armor and mobile
headquarters (44-46), and per-race armor and vehicle lines inside most race
blocks (for example Titon chain and plate armor at 121, the Thisseras suits
and One-Man Hover Car at 148). These were located, not counted.

Costs are in dollars in the bionics section and in credits (CR) in the
equipment section; printed 176-177 says prices are the galactic market's.
Everything is S.D.C.; printed 8 gives the rule for reading S.D.C. as M.D.C.
in a Rifts game.

### Zero of these, and how that was checked

- **New super abilities: 0.** No heading in the book carries the
  Range/Duration/Damage block of a super ability. `Range:` and `Duration:`
  appear together only on printed 16 (random equipment), 21-23 (spells and
  psionics) and inside equipment and race lines. The insect, mineral and
  plant sections (122-124, 132, 149-150) are racial feature lists shared by
  a group, not selectable abilities. The back cover's mention of super
  abilities is these and the two random tables on 9.
- **New power categories: 0.** Printed 20-23 adds items and notes to seven
  existing categories; no category has its own creation steps.
- **O.C.C.s and R.C.C.s: 0** in the Rifts sense: `O.C.C. Skills`,
  `R.C.C. Skills` and `Attribute Requirement` have zero hits. The back cover
  calls the races R.C.C.s; the blocks carry no skill list or experience
  table of their own.
- **Experience tables: 0.**
- **M.D.C. machines: 0.** No `Model Type` or `M.D.C. by Location` line;
  `M.D.C.` appears only in Rifts conversion notes.
- **Enchantments, talents, totems: 0** (no such section in the Contents).

## Classes

None of its own. In this catalog a Heroes Unlimited character is a power
category class crossed with an education class. Production (read
2026-12-18) holds 30 published `heroes-unlimited` classes, among them
`hu-aliens` and five alien education classes: `hu-alien-edu-general-studies`,
`hu-alien-edu-military-specialist`, `hu-alien-edu-science-specialist`,
`hu-alien-edu-combat-specialist` and `hu-alien-edu-engineer`.

This book's table on printed 9-10 has seven ranges. **Pilot and
Rogue/Smuggler have no class on production.** Whether the Revised core
prints those two was not checked; if it does not, they are 2nd Edition
additions.

## Catalog diff

Run against **production** (`--remote`), 2026-12-18.

**Rows citing the book: none.** `q.mjs --remote --batch` with a
`source_book LIKE '%Aliens Unlimited%'` count on gear, vehicles, creatures,
notable_npcs, spells, skills, psionic_powers, super_abilities,
skill_system_bases, enchantments and talents returned 0 for all eleven.
`imported_classes` has no `source_book` column; a `markdown LIKE` on the
title matched no class beyond the Heroes Unlimited set.

For scale, production holds 1,074 creatures, of which 2 cite a Heroes
Unlimited book (Golem and Zombies, Revised core p.107), and 5 notable NPCs
citing the Revised core.

### Per-table diff, 2026-12-18

One run per table, names only (no `--compare`), each as
`node scripts/catalog-diff.mjs --remote --table T --entries T.json` with T
the table name. The entries files were built from the inventory above and
are not in the repo. Every matched row and every nearest-name suggestion
was hand-checked; the held rows' systems and sources were read with
`q.mjs --remote --batch`.

| table | production rows | entries | matched | missing | after the hand-check |
|---|---|---|---|---|---|
| creatures | 1,074 | 101 (87 races, 14 monsters) | 0 | 101 | 101 real gaps |
| notable_npcs | 1,209 | 9 | 0 | 9 | 9 real gaps |
| spells | 1,566 | 8 | 2 | 6 | both matches false; 8 to add, 1 of them possibly a held spell under another name |
| psionic_powers | 222 | 3 | 2 | 1 | 1 held from the Revised core, 1 name collision, 1 real gap |
| skills | 525 | 5 | 2 | 3 | 2 held by alias with a Rifts tag, 3 real gaps |
| gear | 5,966 | 155 (11 bionic, 144 equipment) | 14 | 141 | 8 held by name, 6 false matches, 3 probable false gaps, 138 real gaps |
| vehicles | 1,032 | 39 | 0 | 39 | 39 real gaps |

No run printed a DISAGREE bucket, because no field was compared.

**creatures and notable_npcs.** Nothing matched and no nearest name is the
same thing. The closest were Titons to Tautons (Palladium Fantasy, Dragons
and Gods p.153-154, and Rifts World Book 4: Africa p.63-64), Dragonoid to
Dragonmen, Morphos to Morphworms (Wormwood p.129-131) and Atorian to
Quorian: different creatures. The three Dopplegangers are entered under
their own names (Dop-elpoep, Reipoc, Erishik); production holds Doppleganger
rows from Nightbane RPG p.158-160 and Dark Conversions p.122-124, which are
other creatures. No held NPC shares a name with the nine.

**spells.** `spells.name` is unique, so a collision needs a name ruling
(ruling 8).

| book spell (level, P.P.E.) | held row | verdict |
|---|---|---|
| Magic Armor (1, 5) | Magic Armor, level 3, 10 P.P.E., system nightbane, Nightbane RPG p.131 | false match: different level and cost; a new row needs another name |
| Create Gravity Well (7, 45) | Space: Create Gravity Well, level 15, 1,100 P.P.E., system rifts, Fleets of the Three Galaxies p.126 (alias match) | false match: different spell |
| Breathable Air (3, 5) | Breathe Without Air, level 3, 5 P.P.E., system NULL, Rifts Book of Magic p.96; Space: Create Breathable Air, level 6, 18 P.P.E., Fleets p.117 | missing; same level and cost as Breathe Without Air, effects not compared: possible `same_spell_as` |
| Resist Cold (3, 3) | Air:, Fire: and Water: Resist Cold (levels 3, 2, 3; P.P.E. 8, 5, 6), system rifts, Rifts Book of Magic p.60, 76, 85 | real gap: the held three are elemental spells with other costs |
| Resist Fire and Heat (3, 3) | Resist Fire, level 3, 6 P.P.E., Rifts Ultimate Edition p.204 | real gap |
| Cold Wall (3, 15), Energy Fist (6, 15), Ice Blast (5, 10) | none by name | real gaps |

**psionic_powers.**

| book power | held row | verdict |
|---|---|---|
| Resist Cold (Physical, 2 or more) | Resist Cold, Physical, 2 I.S.P., Revised Heroes Unlimited p.133 | held; same name, category and base cost. No new row |
| Electrokinesis (Super, cost by sub-ability) | Electrokinesis, Super, 2 I.S.P., Rifts Ultimate Edition p.178 | name collision with the Rifts power; the name is unique, so this is a note on the held row or a renamed row (ruling 8) |
| Resist Heat (Physical, 2 or more) | none; Impervious to Fire (Physical, 4 I.S.P., Rifts Ultimate Edition p.168) is another power | real gap |

**skills.**

| book skill | held row | verdict |
|---|---|---|
| Spacecraft Mechanics (35% + 5%) | Space: Spacecraft Mechanics, Mechanical, 20% + 5%, systems rifts, Rifts Skill List | held by alias; the base differs and the row is not tagged heroes-unlimited: a per-system base and a tag, not a new row |
| Space Fighter | Space: Space Fighter, Pilot, 50% + 3%, systems rifts, Phase World p.150 | held by alias; this book's percentage was not read; same treatment |
| Space Transport and Cargo Craft, Medium Class Military Vessels, Large Military Vessels | none; the held Space: Small Spacecraft and Space: Starship (Phase World p.150-151) are other skills | real gaps |

**gear.**

| book entries | held row | verdict |
|---|---|---|
| Bio-Comp Self-Monitoring System, Extendible Hydraulic Hands/Arm, Internal Comp-Calculator, Psionic Electro-Magnetic Dampers, Third Eye | same names, system rifts, cybernetics, Triax and the NGR p.153-154 | held by name under a Rifts tag; prices not compared (this book prints alien and human prices) |
| Gills | Gills, system rifts, cybernetics, Underseas p.191 | held by name under a Rifts tag |
| Heavy Ion Blaster | Heavy Ion Blaster, system heroes-unlimited, Revised Heroes Unlimited p.209 (also a nightbane row) | held by name from the core; figures not compared |
| Jet Pack | Jet Pack, system heroes-unlimited, gear, Revised Heroes Unlimited p.219 (also a nightbane row) | held by name from the core; figures not compared |
| Vibro-Polearms (alias), Vibro-Spear, Vibro-Sword, Vibro-Katana, Vibro-Kusari-Gama | system rifts rows from Warlords of Russia p.185, Spirit West p.203, Rifts Ultimate Edition p.259, Japan p.117 | false matches: Mega-Damage Rifts weapons against this book's S.D.C. table rows |
| Plasma Ejector | Palm Energy Generator: Plasma Ejector, system rifts, cybernetics, Japan p.112 (alias) | false match: an implant, not this hand weapon |
| Finger Camera | Universal Finger Camera, system rifts, Triax and the NGR p.153 | reported missing; probably the same implant, as its five neighbours are |
| Language Translator | Language Translator (Implant), Bionics Sourcebook p.38; Language Translator (Portable), Rifts Ultimate Edition p.261-270 | reported missing; probably the held implant |
| Mini-Laser | Mini-Laser (tool), system heroes-unlimited, Revised Heroes Unlimited p.209 | reported missing; probably the core item, figures not compared |
| Vibro-Knives, Vibro-Clubs, Vibro-Battle Axe, Vibro-2-H Sword | Vibro-Knife and Vibro-Claws, system rifts, Rifts Ultimate Edition p.259 | real gaps for the same reason the five Vibro matches are false |
| Ion Blaster, Laser Pistol, Laser Rifle, Light and Heavy Particle Beam Rifle | Ion Blaster (robot horse head), New West p.196; no bare Laser Pistol or Laser Rifle row; Particle Beam Rifle, Revised Heroes Unlimited p.209 | real gaps: no held row has the same name |
| K-Chain Mail, K-Double Mail, K-Scale Mail | Chain Mail, Double Mail, Scale Mail (palladium-fantasy, heroes-unlimited and nightbane rows) | real gaps: Kisentite versions with their own figures |
| the other 126 | nearest names are unrelated | real gaps |

The 144 equipment entries are the weapons, armor, power armor and devices
of printed 175-194. The energy, ion, laser, microwave, particle beam, stun,
sonic and armor names were read from the cache pages; the eleven energy
melee rows were entered as Energy plus the weapon type, a constructed name,
because the table prints only the type. The Vibro-Blade table has 9 rows in
the cache (Battle Axe, Polearms, Spear, Knives, Sword, 2-H Sword, Clubs,
Katana, Kusari-Gama). Not entered: the add-on features, special ammunition
and the three incendiary ammunition or fuel entries (left out of the plan),
and the Triton Industries and S.H.O.C.K. items (39-40, 44-46), whose names
were not inventoried.

**vehicles.** 39 entries: 20 civilian vehicles and personal flight items,
6 military vehicles, 6 spacecraft packages and the 7 robot types. Nothing
matched. Production holds no row named for a generic hover car or hover
cycle; its hovercycles, shuttles and battleships are maker-named Rifts rows
(Northern Gun Two, Triax 2, Phase World, Fleets of the Three Galaxies).

## Extraction plan

Phase 4 costs money; everything above was free. One batch is one PR.
Proposed, pending the rulings; the counts are the diff's:

1. **Spells, psionics, skills: 8 + 1 + 3 new rows** (printed 10, 21-23),
   via `rows-sql.mjs`, system-tagged Heroes Unlimited. All 8 spells are
   new, 2 of them under a name ruling 8 must settle and Breathable Air
   after a look at the held Breathe Without Air. Psionics: Resist Heat is
   new, Resist Cold is held, Electrokinesis waits on ruling 8. Skills: 3
   new; the 2 held by alias need a heroes-unlimited tag and base, not rows.
2. **Bionic items: 3 to 5 new gear rows of 11** (20-21), via `rows-sql.mjs`;
   the human price goes in a note. Six are held by name under a Rifts tag
   and Finger Camera and Language Translator probably are; ruling 9.
3. **Named NPCs: 9** (24-44), via `bestiary-sql.mjs`. Render cache p030
   (glyph) and p032 (digits).
4. **Monsters: 14 creatures** (158-174), via `bestiary-sql.mjs`.
5. **Races: 87 creatures in six batches** by group, about 15 each
   (amphibian and aquatic; ape and avian; canine and feline; human and
   humanoid with the Darclons; insect and mineral with their shared-ability
   sections; reptile and vegetation with theirs), via `bestiary-sql.mjs`.
   Render cache p064, p128 (welded), p081, p092 (glyph), p113 (digits).
6. **Weapons: 113 gear entries diffed, in three batches** (175-188): melee
   tables and firearms; bows, incendiary and cold; energy, stun and sonic.
   Heavy Ion Blaster and probably Mini-Laser are held from the Revised
   core; the six Rifts name matches are false, so those rows need a
   distinguishing name (ruling 4). Render cache p176 and p182 (welded).
7. **Armor, power armor and devices: 31 gear entries diffed** (188-194).
   Jet Pack is held from the Revised core. Render cache p191 and p192
   (welded).
8. **Robots, vehicles and spacecraft: 39 rows, none held** (194-203), via
   `vessel-sql.mjs` for anything with crew, speed and weapons; ruling 6.

Every batch reads dice expressions against a render or as the only
expression they can be (see Page offset).

What is deliberately left, with the reason for each:

- Creation steps and all random generation tables (7-20) - they restate the
  2nd Edition alien category; no table in the schema holds a random table.
- Organisation write-ups (24-50) - lore; their named NPCs and gear are in
  batches 3 and 6-7.
- Weapon feature modifications (181-182) and armor special features
  (191-192) - percentage or flat add-ons to another item, not items; ruling 5.
- Special ammunition (180) - priced per weapon class, a modifier to another
  row's damage.
- The cloned-parts price list and alien bionics note (193-194) - prices for
  services, no item.
- Spacecraft weapon classes (202) - a damage scale, not items.
- Per-race armor and vehicle lines inside race blocks - they ride in the
  race's description unless the gear diff shows a picker needs them.
- The Standard TST Field Team (35) - a generic team template.

## Rulings this import needs from Nate

1. **Is a 2nd Edition supplement imported at all against a Revised
   first-edition core?** Recommended: yes for the self-contained blocks
   (batches 1-8), no for the creation rules, the same line drawn for Powers
   Unlimited One and Three. Not taken: waiting for a 2nd Edition core.
2. **Races as creatures or as something playable.** Recommended: creatures
   now (the schema has no race table and `hu-aliens` is the class), with the
   playable-race gap filed as a finding. Not taken: 87 classes, which the
   blocks do not support (no skills, no experience table).
3. **Pilot and Rogue/Smuggler alien education.** Recommended: check the
   Revised core's alien education list first; add the two as classes only
   if Nate wants 2nd Edition ranges beside the five held. Not taken: adding
   them unasked.
4. **Generic-named gear.** The gear diff found six collisions with a
   different item: Vibro-Polearms, Vibro-Spear, Vibro-Sword, Vibro-Katana,
   Vibro-Kusari-Gama and Plasma Ejector, all held as Rifts rows.
   Recommended: prefix the maker or Galactic, as Shemarrian Nation's ruling
   4 did. Not taken: bare names.
5. **Weapon and armor add-on features.** Recommended: leave out and file the
   gap. Not taken: gear rows with no stats of their own.
6. **Spacecraft packages and generic robots.** Recommended: vehicles for the
   6 spacecraft and 6 military vehicles; the 7 robot types as vehicles of
   type drone only if `vessel-sql.mjs` accepts a row with no weapon list.
   Not taken: creatures for the robots.
7. **`printed_pages` 206 or 208.** Recommended: 206, the last page with
   content, as Powers Unlimited One records it. Not taken: 208, the last
   folio, which is an advertisement.
8. **Spell and psionic names already taken by another game's row.** Magic
   Armor (held: Nightbane, another level and cost), Create Gravity Well
   (held: a Phase World spell under a Space: prefix) and Electrokinesis
   (held: Rifts Ultimate Edition) cannot be added under the printed name,
   because both tables hold names uniquely. Recommended: a namespaced name
   for the two spells, and for Electrokinesis a ruling on whether the held
   row serves Heroes Unlimited. Not taken: overwriting the held rows.
9. **Bionic items held under a Rifts tag.** Six of the 11 (eight if Finger
   Camera and Language Translator are the held implants) exist as Rifts
   cybernetics from Triax and the NGR and Underseas. Recommended: compare
   the figures first; a second Heroes Unlimited row only where they
   differ. Not taken: 11 new rows unchecked.

## What the schema may not express

Candidates for `BOOK-INGEST-AUDIT.md`. Filed: the Electrokinesis item, as F174
(2026-12-19, with the psionic powers), the playable-race item, as F175
(2026-12-19, with the amphibian races), and the weapon modification and
special ammunition item, as F176 (2026-12-20, with the bows, incendiary and
cold weapons), and the vehicle location A.R. item, as F177 (2026-12-20,
with the spacecraft). The rest are not filed.

- A playable race chosen under a Heroes Unlimited power category: attribute
  dice, S.D.C., natural abilities and a fixed or limited power category per
  race have no home except a creature row the creator does not read.
- Group-shared racial features (insect, mineral, plant) that 21 races
  inherit by reference.
- One psionic power with five separately costed sub-abilities
  (Electrokinesis).
- A bionic item with one price for aliens and another for humans.
- A weapon or armor modification priced as an add-on to another item, and
  special ammunition priced per weapon class (printed 180: six kinds, left
  by the 2026-12-18 ruling when the firearms shipped; the six advanced weapon
  features of printed 181-182 and the fuel and gel pellet refills of 183 the
  same, with the bows, incendiary and cold weapons).
- Random generation tables (9-20).

## Not verified

- The catalog diff compared names only. For the rows held by name (six
  bionic items, Heavy Ion Blaster, Jet Pack, Resist Cold, the two skills)
  no figure was compared beyond what the Catalog diff tables state, and the
  three probable false gaps (Finger Camera, Language Translator,
  Mini-Laser) were judged by name and source page, not by reading the
  entries.
- Whether Breathable Air is the held Breathe Without Air was not decided;
  only level and cost were compared.
- The gear diff did not cover the Triton Industries and S.H.O.C.K. items
  (39-40, 44-46) or per-race gear lines; the energy melee names in it are
  constructed.
- No stat figure was read for import; blocks were located and counted.
- Equipment names come from the cache text, including four welded pages,
  not from renders; the Crystal and Diamond armor row counts are not
  settled.
- The title page (cache p004) was read from cache text, not a render.
- The printing: the copyright page states a PDF edition date and no
  printing number; which print run the PDF reproduces is not known.
- Whether the Revised core prints the Pilot and Rogue/Smuggler alien
  ranges, and whether each super ability a race names exists in
  `super_abilities`, were not checked.
- `source-coverage.mjs --remote` and `book-board.mjs` were not run.
- The Atorian block's alignment wording (108) was not looked at.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-18 | `pal/docs/aliens-unlimited-and-two-more-surveys` | cache built (216 pp, text layer), registered in books.json, survey written |
| 2026-12-19 | `pal/data/aliens-unlimited-spells` | `~652-aliens-unlimited-spells.sql`: the 8 spells, printed 21-22, read off a render. Magic Armor and Create Gravity Well go in as `Heroes Unlimited: Magic Armor` and `Heroes Unlimited: Create Gravity Well` (the bare names are held by Nightbane's and Fleets' spells, untouched); Breathable Air carries no `same_spell_as` (Breathe Without Air differs in duration and effect); Energy Fist's Rifts figures (3D6 M.D., 20 P.P.E., level 7) are kept in its description. No figure differed from a held row, and no app gap was found |
| 2026-12-19 | `pal/data/aliens-unlimited-psionics-skills` | `~653-aliens-unlimited-psionics-skills.sql`: 2 psionic powers (printed 22-23) and 3 Pilot skills (printed 10), read off renders. `Electrokinesis (Aliens Unlimited)` is its own row (the held Rifts Ultimate Edition Electrokinesis untouched), its five ability costs in `isp_note` and the lowest, 2, in `isp`; that gap is F174. Resist Heat, Space Transport and Cargo Craft, Medium Class Military Vessels and Large Military Vessels are new. `~654-aliens-unlimited-space-skill-bases.sql`: the held `Space: Spacecraft Mechanics` and `Space: Space Fighter` get a `heroes-unlimited` row in `skill_system_bases` with this book's base, and `heroes-unlimited` in their `systems`. Applied `--remote` before the merge |
| 2026-12-19 | `pal/data/aliens-unlimited-bionics` | `~655-aliens-unlimited-bionics.sql`: 9 `cybernetics` gear rows (printed 20-21), each `heroes-unlimited` with a `-hu` slug, costs in dollars and the human prototype price in `cost_note`. Compared figure by figure with the held Rifts rows (ruling of 2026-12-18): the Extendible Hydraulic Hands/Arm and the Finger Camera print the same figures as Triax's and are skipped; seven differ (below) and get their own row; Energy Melee Weapons and the Gill-to-Lung Switching Mechanism were not held. No app gap was found. Applied `--remote` before the merge |
| 2026-12-19 | `pal/data/aliens-unlimited-npcs-a` | `~656-aliens-unlimited-npcs-a.sql`: 5 `notable_npcs` rows (printed 25-33) with 4 `stat_attacks`, every stat line read off a render: Special Agent Fores (Project Tyche), Special Agent Sinder (Project Secure), and Ego, Komodo and Tinker of Lock Down Alpha. None held in production by slug or name (`q.mjs --remote`, 2026-12-19). Fores and Sinder print their hit points under the label Hand to Hand; the figure is stored as hit points and each row says so. Washington (33-34) is left for the next batch. No figure differed from a held row and no app gap was found. Applied `--remote` before the merge |
| 2026-12-19 | `pal/data/aliens-unlimited-npcs-b` | `~657-aliens-unlimited-npcs-b.sql`: the other 4 `notable_npcs` rows with 4 `stat_attacks`, every stat line read off a render (folios 34, 36, 37, 38 and 44 confirmed): Washington (Brian Martin, 33-34), Arthur Harding (36), Shatter (36-38: her skills and equipment run onto printed 38, so the inventory above now says 36-38, not 36-37) and Ander Michaels (43-44). None held in production by slug or name (`q.mjs --remote`, 2026-12-19). Ander Michaels prints no Super Power Category, so his `race` is NULL; Shatter's block prints no damage bonus. No figure differed from a held row and no app gap was found. Applied `--remote` before the merge |
| 2026-12-19 | `pal/data/aliens-unlimited-triton-shock-gear` | `~658-aliens-unlimited-triton-shock-gear.sql`: 12 `gear` rows, `heroes-unlimited`, S.D.C., costs in dollars as printed for these Earth firms: the A.W.A.E.S., the FRDE MK-III and MK-IV-Super exoskeletons (armor rows, a worn exoskeleton being gear), the BSEVA-1, three TI ammunitions, the TI .50ACE, Multi-Cal Rifle, Laser Wrist Band or Gauntlets and Plasma Ejector (printed 40), and the S.H.O.C.K. A4 armor (44-45). `~659-aliens-unlimited-shock-mobile-hq.sql`: 2 `vehicles` rows, the S.H.O.C.K. Mobile Headquarters and S.H.O.C.K. Prime (45-46, speed and S.D.C. printed), with Prime's one weapon entry. The items the book calls identical to another (TKO .50, Riproar, the TI energy weapons, the TI riot armors) print no figures of their own and are not rows. The FRDE MK-IV-Super and the S.H.O.C.K. Armor carry their built-in weapons' damage in the description and none in `damage`, because a row with both S.D.C. and dice damage reads to regression as a weapon given its own damage as durability. None held in production by slug or name (`q.mjs --remote`, 2026-12-19). No figure differed from a held row and no app gap was found. Applied `--remote` before the merge |
| 2026-12-19 | `pal/data/aliens-unlimited-monsters-a` | `~660-aliens-unlimited-monsters-a.sql`: the first 7 monster blocks as `creatures` rows (printed 158-165), `heroes-unlimited`, S.D.C., with 4 `stat_attacks`, every figure read off a render (folio 158 confirmed): Brakkana, Cyklops-Serpentmen, Dark Breeze, Devourer Mound, and the three Dopplegangers under their own names, Dop-elpoep, Reipoc and Erishik. None held in production (`catalog-diff --remote`, 2026-12-19). `playable` 1 only for the Cyklops-Serpentmen and the Reipoc, the two of these blocks the book marks; the inventory's player-character note, which put those marks one block early, is corrected above. An attribute a block does not print is absent; the Erishik copies its victim, so it rolls no attributes, hit points, S.D.C. or I.S.P. and `pools_note` carries the printed wording. No figure differed from a held row and no app gap was found. Applied `--remote` before the merge |
| 2026-12-19 | `pal/data/aliens-unlimited-monsters-b` | `~661-aliens-unlimited-monsters-b.sql`: the other 7 monster blocks as `creatures` rows (printed 165-174), `heroes-unlimited`, S.D.C., with 21 `stat_attacks`, every figure read off a render (folio 166 confirmed): Dragonoid, Lotha, Mendoline, Morphos, Riathenors, Vacuum Ghoul and the Lilliamok (the Vampyres heading on 173 introduces it and is not a second row). None held in production (`catalog-diff --remote`, 2026-12-19; the nearest names, Dragonmen, Morphworms and Grave Ghoul, are other creatures). `playable` 1 only for the Dragonoid, the one block here the book marks as an optional player race. The Mendoline prints two life spans (200+ and 80 years), and both are kept. No figure differed from a held row and no app gap was found. Applied `--remote` before the merge |
| 2026-12-19 | `pal/data/aliens-unlimited-races-amphibian` | `~662-aliens-unlimited-races-amphibian.sql`: the amphibian races as 7 `creatures` rows (printed 52-60, folio 52 confirmed on a render; the group's shared traits are printed 51), `heroes-unlimited`, S.D.C., `playable` 1, `category` `alien`, every stat line read off a render: Axolotl, Caecil, Cameroon, Deurycan, Mantella, Sorinam and Xenopus. The plan counted eight; the Darkith (printed 55-56) is a crime syndicate of renegade Cameroons with no stat block, so it is named in the Cameroon row and is not a row. The shared amphibian traits are written into each race's `natural_abilities`, and each race's weapon, vehicle and armor lines ride in its description (ruling of 2026-12-18). The Caecil prints its I.Q. blank, so none is stored; hit points per level are stored at first level. None held in production by slug or name (`catalog-diff --remote` and `q.mjs --remote`, 2026-12-19). No figure differed from a held row. App gap filed: F175, a playable race under a Heroes Unlimited power category has no home the creator reads. Applied `--remote` before the merge |
| 2026-12-19 | `pal/data/aliens-unlimited-races-aquatic-darclons` | `~663-aliens-unlimited-races-aquatic-darclons.sql`: 8 `creatures` rows, `heroes-unlimited`, S.D.C., `playable` 1, `category` `alien`, every stat line read off a render (folio 38 confirmed; cache p064 is welded): the 7 aquatic races, Cherion, Errasa, Inennsi, Nattereri, Salar, Salvelinus and Tinalis (printed 60-68; the group's shared traits are printed 60), and the Darclon race block inside the Triton Industries section (38-39), which belongs to no race group and carries no shared traits. The aquatic traits are written into each aquatic race's `natural_abilities`, and each race's weapon, vehicle and armor lines ride in its description (ruling of 2026-12-18). The book prints no dice for the Darclon, Cherion and Errasa height and weight lines, so those are stored as printed with their metric ranges; hit points and per-level pools are stored at first level. None held in production by slug or name (`catalog-diff --remote` and `q.mjs --remote`, 2026-12-19). No figure differed from a held row, and no app gap beyond F175 was found. Applied `--remote` before the merge |
| 2026-12-19 | `pal/data/aliens-unlimited-races-ape` | `~664-aliens-unlimited-races-ape.sql`: the ape races as 7 `creatures` rows (printed 68-76; the group's shared traits are printed 68), `heroes-unlimited`, S.D.C., `playable` 1, `category` `alien`, every stat line read off a 200 dpi render (folios confirmed on PDF pages 70-77): Anubios, Capucis, Cebus, Dyteen, Maeus, Thropo and Trogolo. The Index lists Cebus twice and no Capucis; the Contents and page headings win. The Dyteen is named by its stat-block heading, not the section's plural. The shared ape traits are written into each race's `natural_abilities`, and each race's weapon, vehicle and armor lines ride in its description (ruling of 2026-12-18). A race printing only Standard hit points is stored as P.E. plus 1D6; Cebus hit points are P.E. x2 plus 1D6; per-level pools are stored at first level. None held in production by slug or name (`catalog-diff --remote`, 2026-12-19; the nearest names, Zombies, Caecil, Cheruu, Yeno, Mares, Tharsis and Grogach, are other creatures). No figure differed from a held row, and no app gap beyond F175 was found. Applied `--remote` before the merge |
| 2026-12-19 | `pal/data/aliens-unlimited-races-avian` | `~665-aliens-unlimited-races-avian.sql`: the avian races as 7 `creatures` rows (printed 76-84; the group's shared traits are printed 76), `heroes-unlimited`, S.D.C., `playable` 1, `category` `alien`, every stat line read off a 200 dpi render (folios confirmed on PDF pages 79-85; cache p081 is glyph-corrupt over its art): Elecians, Gallopas, Gymoy, Struthios, Tagonicans, Threskians and Timneh. The Timneh block runs onto printed 84, so its row cites p.83-84; the Struthios rows cite p.80-81. The shared avian traits are written into each race's `natural_abilities`, and each race's weapon, vehicle and armor lines ride in its description (ruling of 2026-12-18). A race printing only Standard hit points is stored as P.E. plus 1D6; Gallopas hit points are P.E. x2 plus 1D6; per-level pools are stored at first level. Figures the book disagrees with itself on, stored as printed for a later ruling: the Elecian weight's metric conversion (120 plus 2D6x10 lbs, printed as 54 to 100 kg) and the Threskian thermo-imaging range (500 ft, printed as 46 m); the Timneh P.P.E. follows its stat line (M.E. x3 plus 1D6) while its Super Abilities paragraph prints P.E. x3, noted in `pools_note`. None held in production by slug or name (`catalog-diff --remote`, 2026-12-19; the nearest names, Blucies, Emirin, Galla, Nymph, Tautons, Seraph, Dragon-Cat and Tharsis, are other creatures). No figure differed from a held row, and no app gap beyond F175 was found. Applied `--remote` before the merge |
| 2026-12-19 | `pal/data/aliens-unlimited-races-canine` | `~666-aliens-unlimited-races-canine.sql`: the canine races as 7 `creatures` rows (printed 84-93; the group's shared traits are printed 84), `heroes-unlimited`, S.D.C., `playable` 1, `category` `alien`, every stat line read off a 200 dpi render (folios confirmed on PDF pages 86-94; cache p087 and p092 carry glyph damage): Canis, Dergins, Latrans, Lupis, Toyoc, Vulpese and Wulf. The Dergin Wardions are the race's warrior class, not a separate row: their super abilities and bonuses are noted in the Dergins row. The shared canine traits are written into each race's `natural_abilities`, and each race's weapon, vehicle and armor lines ride in its description (ruling of 2026-12-18); the Latran wolf form's claws (2D4 plus P.S. bonus) ride in `natural_abilities`, and its bite prints no S.D.C. damage, so no attack row is written. Hit points and per-level pools are stored at first level. Figures the book disagrees with itself on, stored as printed for a later ruling: the Lupis height's metric range (5 ft plus 3D6 in, printed as 1.6 to 2.4 m) and the Toyoc height's (5 ft plus 4D6 in, printed as 1.6 to 2.7 m). None held in production by slug or name (`catalog-diff --remote` and `q.mjs --remote`, 2026-12-19). No figure differed from a held row, and no app gap beyond F175 was found. Applied `--remote` before the merge |
| 2026-12-19 | `pal/data/aliens-unlimited-races-feline` | `~667-aliens-unlimited-races-feline.sql`: the feline races as 7 `creatures` rows (printed 94-103; the group's shared traits are printed 94), `heroes-unlimited`, S.D.C., `playable` 1, `category` `alien`: Altaicans, Concol, Felias, Giris, Linx, Pantherans and Pume. The folio was confirmed on renders of PDF pages 95 and 100, and the Altaican and Linx stat lines were read off those renders; the other five were read off the text layer by its known cipher (none of cache p095-p104 is listed as welded or glyph-corrupt). The Pume block runs onto printed 103, so its row cites p.101-103. The shared feline traits are written into each race's `natural_abilities`, and each race's weapon, vehicle and armor lines ride in its description (ruling of 2026-12-18), the Pume energy shuriken and the Linx power armor's wrist blasters included, so no attack row is written. Hit points and per-level pools are stored at first level; the Pume I.S.P. is left NULL, the block giving only the master-psionic rule and a one-time +20. Figures the book disagrees with itself on, stored as printed for a later ruling: the metric height ranges of the Concol (9 ft 6 in plus 3D6 in, printed as 3.0 to 3.8 m), the Felias (6 ft plus 3D6 in, printed as 1.9 to 2.7 m) and the Linx (5 ft plus 1D6 in, printed as 1.5 to 1.8 m). None held in production (`catalog-diff --remote`, 2026-12-19, against 1125 creatures). No figure differed from a held row, and no app gap beyond F175 was found. Applied `--remote` before the merge |
| 2026-12-19 | `pal/data/aliens-unlimited-races-humanoid-a` | `~668-aliens-unlimited-races-humanoid-a.sql`: the first 7 human and humanoid races as 7 `creatures` rows (printed 103-113; the group's shared note is printed 103), `heroes-unlimited`, S.D.C., `playable` 1, `category` `alien`: Aluta, Arerri, Arismal, Atorians, Darakans, Hathas and Kassans. The folio was confirmed on renders of PDF pages 109, 112 and 113, and the Atorian, Hathas and Kassan stat lines were read off those renders (cache p113 has letters in digit slots); the other four were read off the text layer by its known cipher. The shared human and humanoid note is written into each race's `natural_abilities`, and each race's weapon, vehicle and armor lines ride in its description (ruling of 2026-12-18), so no attack row is written. Hit points are stored at first level; I.S.P. is NULL on every row (the Aluta roll it as natural psionics, and the Arismal and Kassan formulas apply only to their psionic members, in `pools_note`). The Atorian block prints no alignment line, so its alignment is NULL; the Index's Fehrans are the Atorians, not a second race. The Hathas row rolls a cave dweller, with the surface dweller's attributes and S.D.C. in `pools_note`. Figures stored as printed for a later ruling: the Darakan weight (190 plus 1D6 lbs, printed as 87 to 89 kg), the Hathas weight (100 plus, no dice printed, 54 to 100 kg) and the Arismal mini-laser (S.D.C. damage, no dice printed). None held in production by slug or name (`catalog-diff --remote`, and `q.mjs --remote` on 2026-12-19). No figure differed from a held row, and no app gap beyond F175 was found. Applied `--remote` before the merge |
| 2026-12-19 | `pal/data/aliens-unlimited-races-humanoid-b` | `~669-aliens-unlimited-races-humanoid-b.sql`: the last 8 human and humanoid races as 8 `creatures` rows (printed 113-122), `heroes-unlimited`, S.D.C., `playable` 1, `category` `alien`: Klikita, Manarr, Naidens, Rotharrs, Shissans, Silisons, Swips and Titons. The folio was confirmed on renders of PDF pages 117 and 122, and the Naiden and Swip stat lines were read off those renders; the other six were read off the text layer by its known cipher. The shared human and humanoid note (printed 103) is written into each race's `natural_abilities`, and each race's weapon, vehicle and armor lines ride in its description (ruling of 2026-12-18), so no attack row is written. Hit points are stored at first level; I.S.P. is NULL on every row. The Naiden row rolls an ordinary Naiden, with the Aborea's P.S., P.P. and S.D.C. additions in `pools_note` (the S.D.C. line, 3D6x10 plus 60 for the Aborea, read as base plus an Aborea bonus). The Shissan block prints no P.P.E. line, so `ppe` is NULL (they are wizards with +30 base P.P.E.). The Titon stat heading is misprinted Titans; the race is named by its section. Figures stored as printed for a later ruling: the Titon height (8 ft plus 1D4 ft, 9 to 12 ft, printed as 2.4 to 3.6 m) and weight (1D4x100 plus 80 lbs, 180 to 480 lbs, printed as 68 to 216 kg). None held in production (`catalog-diff --remote`, 2026-12-19; the nearest, Tautons for Titons, is another creature). No figure differed from a held row, and no app gap beyond F175 was found. Applied `--remote` before the merge |
| 2026-12-20 | `pal/data/aliens-unlimited-races-insect` | `~670-aliens-unlimited-races-insect.sql`: the insect races as 7 `creatures` rows (printed 124-132; the group's shared traits are printed 122-124), `heroes-unlimited`, S.D.C., `playable` 1, `category` `alien`: Danaus, Lixilas, Manteze, Photins, Pyralis, Relogians and Xippus. The folio was confirmed on a render of cache p128 (printed 127), which is welded, and the Manteze stat block was read off that render; the other six were read off the text layer by its known cipher. The shared insect traits are written into each race's `natural_abilities`, with `sdc` and `ar` the race's own printed exoskeleton, and each race's weapon, vehicle and armor lines ride in its description (ruling of 2026-12-18), so no attack row is written. Hit points are stored at first level; the Manteze P.P.E. is left NULL (the Mystic's P.P.E. plus a one-time +15); the Rifts M.D.C. table for insect supernatural strength is not stored. The Xippus block runs onto printed 132, so its row cites p.130-132. Figures stored as printed for a later ruling: the Pyralis exoskeleton (300+4D6x10 S.D.C., where the shared heavy exoskeleton prints 300+3D6x10) and the Xippus exoskeleton (130 S.D.C. at A.R. 13, where the shared light exoskeleton prints 100). None held in production by slug or name (`catalog-diff --remote` and `q.mjs --remote`, 2026-12-20). No figure differed from a held row, and no app gap beyond F175 was found. Applied `--remote` before the merge |
| 2026-12-20 | `pal/data/aliens-unlimited-races-mineral` | `~671-aliens-unlimited-races-mineral.sql`: the mineral races as 7 `creatures` rows (printed 132-140; the group's shared traits are printed 132), `heroes-unlimited`, S.D.C., `playable` 1, `category` `alien`: Basanite, Fredulians, Lassinikes, Liconians, Miceans, Raldemeans and Stoans. The folio was confirmed on a render of cache p135 (printed 134), and the Basanite and Stoan stat lines were read off renders of p135 and p141; the other five were read off the text layer by its known cipher. The shared mineral traits are written into each race's `natural_abilities`, super abilities with them, and each race's weapon, vehicle and armor lines ride in its description (ruling of 2026-12-18), the Basanite crystal energy sword, the Raldemean antigravity suit and Class Four armor included, so no attack, gear or vehicle row is written. Hit points are stored at first level. The Lassinikes and Liconians print no Horror Factor and no P.P.E. line, so both are NULL (the Lassinikes are wizards); the Stoans print no Rifts M.D.C. figure. Figure stored as printed for a later ruling: the Fredulian weight (600 plus 8D6x10 lbs, 680 to 1,080 lbs, printed as 290 to 1,080 kg). None held in production (`catalog-diff --remote`, 2026-12-20). No figure differed from a held row, and no app gap beyond F175 was found. Applied `--remote` before the merge |
| 2026-12-20 | `pal/data/aliens-unlimited-races-reptile` | `~672-aliens-unlimited-races-reptile.sql`: the reptile races as 7 `creatures` rows (printed 141-149), `heroes-unlimited`, S.D.C., `playable` 1, `category` `alien`: Aurovax, Baccarus, Erittima, Jenjorans, Nithians, Qua-Trau and Thisseras. The folio was confirmed on a render of cache p142 (printed 141), and the Aurovax and Qua-Trau stat lines were checked against renders of p142 and p148; the other five were read off the text layer by its known cipher. The reptile group prints no shared feature section. Each race's weapon, vehicle and armor lines ride in its description (ruling of 2026-12-18), the Erittima energy knife and sword, the Jenjoran battle armor, the Kisentite axe and the Thisseras suits and one-man hover car included, so no attack, gear or vehicle row is written; the Qua-Trau bite rides in `natural_abilities`. Hit points are stored at first level. The Jenjorans print no Heroes Unlimited P.P.E. line (NULL) and a Horror Factor only for anti-magic warriors (NULL, in `pools_note`). The Erittima row takes its section heading's name; the stat block says Erittimas. Figure stored as printed for a later ruling: the Aurovax weight (190 plus 1D6 lbs, printed as 87 to 89 kg). None held in production (`catalog-diff --remote`, 2026-12-20). No figure differed from a held row, and no app gap beyond F175 was found. Applied `--remote` before the merge |
| 2026-12-20 | `pal/data/aliens-unlimited-races-vegetation` | `~673-aliens-unlimited-races-vegetation.sql`: the vegetation races as 7 `creatures` rows (printed 150-157; the group's shared plant features and heightened senses are printed 149-150), `heroes-unlimited`, S.D.C., `playable` 1, `category` `alien`: Camleans, Chianas, Erythros, Kisent, Lachinelians, Sprekalians and Tedeschians. The folio was confirmed on a render of cache p152 (printed 151), and the Camlean, Erythros and Kisent stat lines were checked against renders of p152, p154 and p155; the other four were read off the text layer by its known cipher. The shared plant features are written into each race's `natural_abilities` with the sense numbers its block names, and each race's natural plant armor is its `sdc` and `ar`; each race's weapon, vehicle and armor lines ride in its description (ruling of 2026-12-18), so no attack, gear or vehicle row is written. Hit points are stored at first level; the Kisent hit points are P.E. x3 with no per-level line, as printed. Tedeschian P.P.E. is by the magic category (NULL). The Sprekalian drug Thilik-3 and its animal form Powerball (155-156) are not imported. Figures stored as printed for a later ruling: the Lachinelian armor (headed Natural Heavy Body Armor, printed with the medium figures 2D4x10+60 S.D.C. and A.R. 13, which are stored), the Chianas weight (195 plus 1D4x10 lbs, 205 to 235 lbs, printed as 93 to 235 kg) and the Tedeschian height (5 ft 5 in plus 1D6 ft, 6 ft 5 in to 11 ft 5 in, printed as 1.7 to 3.5 m). None held in production (`catalog-diff --remote`, 2026-12-20). No figure differed from a held row, and no app gap beyond F175 was found. Applied `--remote` before the merge |
| 2026-12-20 | `pal/data/aliens-unlimited-melee-weapons` | `~674-aliens-unlimited-melee-weapons.sql`: 34 `gear` rows, `heroes-unlimited`, S.D.C., category `weapon`, costs in galactic credits, read off renders because cache p176 is welded (printed 175-176): the 10 Kisentite table rows, the 9 vibro-blade rows (the render settles nine, not eight), the 11 energy melee rows, and the Particle Whip, Clippers, Cestus and Razars. The five bare Vibro names production holds are Rifts Mega-Damage items, so these rows are `Galactic Vibro-<type>` and the energy rows `Galactic Energy <type>` (ruling of 2026-12-18); the Kisentite rows carry their maker. Each table's shared rules (parrying bullets and energy blasts, the damage a parrying conventional weapon takes, the giant-sized Kisentite variants, the stun club's stun) ride in the description; the Cestus and Razars store the conventional damage and cost, with the vibro, Kisentite and energy figures in the description and `cost_note`. None held in production by slug or name (`catalog-diff --remote` and `q.mjs --remote`, 2026-12-20). No figure differed from a held row, and no app gap was found. Applied `--remote` before the merge |
| 2026-12-20 | `pal/data/aliens-unlimited-firearms` | `~675-aliens-unlimited-firearms.sql`: 23 `gear` rows, `heroes-unlimited`, S.D.C., category `weapon`, costs in galactic credits (printed 176-180): the 11 generic conventional lines (Average Galactic and Earth-Type revolver, automatic pistol, sub-machinegun, assault rifle and shotgun, and the Average Galactic Light Machinegun), the 3 gimmick weapons (Bracelet Gun, Multi-Comp Annihilator, Turbulence Generator), the 4 special large caliber guns (Ridelly .560, Korimyr, Stomper, Simpyr Takedown) and the 5 rapid fire/small caliber weapons (Spitfire, Stinger Brae, Cerator SMG, TGC Riproar, TGC Riproar Mini-gun). Printed 177-178 were checked against renders. Each is a maker- or model-named or generic-line name no held row carries, so every row keeps its printed name. Burst multipliers, knockdown and the Annihilator's misfire chance ride in the description. The special ammunition (printed 180) is not imported (ruling of 2026-12-18); it is listed under *What the schema may not express*. Figure stored as printed for a later ruling: the Average Galactic Automatic Pistol's range, printed 20 ft (61 m); 61 m is 200 ft, the galactic revolver's range. None held in production by slug or name (`catalog-diff --remote` and `q.mjs --remote`, 2026-12-20). No figure differed from a held row, and the imported rows turned up no app gap to file. Applied `--remote` before the merge |
| 2026-12-20 | `pal/data/aliens-unlimited-bows-incendiary-cold` | `~676-aliens-unlimited-bows-incendiary-cold.sql`: 25 `gear` rows, `heroes-unlimited`, S.D.C., category `weapon`, costs in galactic credits (printed 180-184): the 10 advanced bows and launchers (SC Penetrator, II and III, SC Mark II Penetrator, Compound Snap-Bow, Livian and SAR Crossbows, CAL Bow and CAL Repeating Bow, Explosive Strap Gun), the 10 incendiary weapons (High-Tech Flamethrower, Dragon Pistol and Rifle, Incendiary Pistol and Rifle, Atorian Incendiary Gun, Incendiary Field Gun, Atorian Field Artillery Plasma Ejection Cannon, Galactic Plasma Pistol, Galactic Plasma Ejector) and the 5 cold weapons (Dense Ice Pistol and Rifle, Freezing Pistol and Rifle, DIP Fragmenting Grenade). Printed 181 (cache p182, welded) was read off a render. The printed Plasma Pistol and Plasma Ejector are bare weapon types, and production's nearest Plasma Ejector is a Rifts palm implant, so both carry `Galactic` (ruling of 2026-12-18); every other row keeps its printed name. The damage against frozen or thermal world aliens, refill prices and the strap gun's resin rules ride in `damage`, `cost_note` and the description. The six advanced weapon features (181-182), the special ammunition (180) and the gel pellet, fuel pack and plasma fuel refills (183) are not imported (ruling of 2026-12-18); that gap is F176. None held in production by slug or name (`catalog-diff --remote` and `q.mjs --remote`, 2026-12-20). No figure differed from a held row. Applied `--remote` before the merge |
| 2026-12-20 | `pal/data/aliens-unlimited-energy-stun-sonic` | `~677-aliens-unlimited-energy-stun-sonic.sql`: 31 `gear` rows, `heroes-unlimited`, S.D.C., category `weapon`, costs in galactic credits (printed 185-187): the 6 ion weapons, 8 laser weapons, 2 microwave weapons and 4 particle beam weapons, the 3 stunners (Light, Normal or Medium, Heavy) and the 6 sonic blaster, stunner and disrupter pistols and rifles with the Atorian Variable Sonic Rifle and Atorian Sonic Cannon. Dice were read off renders of printed 185 and 186. The bare weapon types (Ion Blaster, Laser Pistol, Laser Rifle, Microwave Pistol and Rifle, Particle Beam Pistol) carry `Galactic` (ruling of 2026-12-18), and so do the Heavy Ion Blaster and Mini-Laser, whose held Revised Heroes Unlimited rows print other figures (below); every other row keeps its printed name. Each stunner rifle prints the same block as its pistol at double range, so it rides in the pistol's row (description, `range`, `payload` and `cost_note`). An unnamed three-setting sonic rifle block on printed 187 is not imported: the book prints no name for it. Obvious unit typos were fixed (Laser Pistol .23 cm as 23 cm, Microwave Pistol 0.25 cm as 0.25 m). None of the 31 slugs held in production (`catalog-diff --remote`, 2026-12-20). The imported rows turned up no app gap to file. Applied `--remote` before the merge |
| 2026-12-20 | `pal/data/aliens-unlimited-body-power-armor` | `~678-aliens-unlimited-body-power-armor.sql`: 24 `gear` rows, `heroes-unlimited`, S.D.C., costs in galactic credits (printed 188-191, up to the Environmental Suits heading): the 5 Kisentite armors, the 3 crystal suits, the 2 Atorian Diamond suits, the 3 Flexible Armored Suits (FAS), the Kinetic Suit, Thermolate, the light and heavy Hostile Environment Survival Suits, the light, utility and combat exoskeletons and light and heavy power armor, all category `armor` (a worn exoskeleton or power armor being gear, ruling of 2026-12-18), and the jet pack each power armor takes, category `gear`. Printed 190 and 191 (cache p191 and p192, welded) were read off renders. The Diamond suits carry `Atorian` from their section heading; the jet packs carry `Galactic` because the held Revised Heroes Unlimited Jet Pack prints other figures (below); every other row keeps its printed name. The Diamond suits print no price, so `cost` is NULL and the hypothetical market price is in `cost_note`; the Kinetic Suit and Thermolate print no A.R. or S.D.C.; the exoskeleton and power armor attribute bonuses ride in the description. None held in production by slug or name (`catalog-diff --remote`, 2026-12-20). No app gap was filed. Applied `--remote` before the merge |
| 2026-12-20 | `pal/data/aliens-unlimited-environmental-devices` | `~679-aliens-unlimited-environmental-devices.sql`: 15 `gear` rows, `heroes-unlimited`, S.D.C., costs in galactic credits (printed 191-193, from the Environmental Suits heading): the light and heavy Hostile Environment Survival Armor (H.E.S.A.), Full Environmental Battle Armor, the Environmental System armor option, a Galactic Shield (Metal or Ceramic) and a Kisentite Shield, all category `armor`, and the Micro-Translator, Atmosphere Analyzer, Chemical Analyzer, Portable Medical Computer, Radiation Detector, Navigation Mini-Computer, both Aberrant Bio-Signature Detector models (full-size and compact, two rows) and the Aberrant Biological Energy Dampers, category `gear`. Printed 191 (cache p192, welded) was read off a render. The metal or ceramic shield is a bare type, so it carries `Galactic` (ruling of 2026-12-18); the Kisentite shield carries its maker; every other row keeps its printed name. The H.E.S.S. shipped in `~678-` and is not repeated. Printed ranges of A.R. and S.D.C. store their low end, with the range in the description; the shields print no A.R. and store their maximum S.D.C. and its price, with the price per point in `cost_note`; the Environmental System's backpack (A.R. 10, 50 S.D.C.) is in its description, since it does not protect the wearer. The seven armor special features (191-192), the cloned-parts price list and the alien bionics note (193-194) are not imported; the armor features are the gap `F160` already files (priced options on a suit), so no new finding. None held in production by slug or name (`catalog-diff --remote` and a name sweep, 2026-12-20). No figure differed from a held row. Applied `--remote` before the merge |
| 2026-12-20 | `pal/data/aliens-unlimited-robots` | `~680-aliens-unlimited-robots.sql`: the 7 humanoid robot and android types as 7 `vehicles` rows of class `drone` (ruling of 2026-12-18; no `creatures` rows), `heroes-unlimited`, S.D.C. with each type's A.R., costs in galactic credits (printed 194-196): Communication & Translator Android, Navigation & Pilot Android, Medical Robot, Mini-Reconnaissance Robot, Standard Humanoid Combat Robot, Standard Battlefield Robot and Standard Assault Robot, with 10 `vehicle_weapons` rows for the book's common weapon fits (the 3 printed without damage carry NULL). The figures were read off a render of printed 196 (cache p197), folio confirmed. Each type's attributes, sensors, programmed skills and combat bonuses ride in its description, as a vehicles row has no fields for them. The Medical Robot's android model price (3,000,000) is in `cost_note`; the Mini-Reconnaissance Robot's antigravity option (add 5,000,000) is in `cost_note` and `speed_air`. None held in production by slug or name in vehicles or gear (`catalog-diff --remote`, 2026-12-20). No figure differed from a held row, and no app gap was filed. Applied `--remote` before the merge |
| 2026-12-20 | `pal/data/aliens-unlimited-civilian-vehicles` | `~681-aliens-unlimited-civilian-vehicles.sql`: 16 `vehicles` rows of class `vehicle`, `heroes-unlimited`, S.D.C. with each machine's A.R., costs in galactic credits (printed 198-199): the Terrain Rover 4x4 and Survivor 4x4, the One-Man, Two-Man and Four-Man Hover Cycles and the Two-Man Hover-Jet Cycle, the One-Man, Two-Man and Full-Sized Hover Cars, the A.T.V. Hover Vehicle, the Sporty Hover Car (one-man and two-man models), the Exotic Two-Man Hover Car, the Two-Man Hover-Jet Car, its armored police version (its own row) and the Hover Platform, no locations and no weapons. The book names no maker, so every row carries `Galactic` (ruling of 2026-12-18). Hover heights ride in the speed text; dodge and stunt bonuses and range ride in the description, as earlier vehicles rows of this book did, so no app gap was filed. The worn flight items (printed 199-200) are gear and still to import, as are the military vehicles (printed 200-201). None held in production by slug or name in vehicles or gear (`catalog-diff --remote` and `q.mjs --remote`, 2026-12-20). Applied `--remote` before the merge |
| 2026-12-20 | `pal/data/aliens-unlimited-personal-flight` | `~682-aliens-unlimited-personal-flight.sql`: 5 `gear` rows, `heroes-unlimited`, S.D.C., costs in galactic credits (printed 199-200): the Detachable Jet Pack, Micro-Jet Boots, Antigravity Disks and Antigravity Jewelry, category `gear`, and the Antigravity Suit, category `armor` with A.R. 8 and 30 S.D.C. (worn items being gear, ruling of 2026-12-18; no `vehicles` rows). Each keeps its printed name: the held Revised Heroes Unlimited `jet-pack` is a different item with other figures (below), and the Detachable Jet Pack's printed name is not held. The jet pack's three speed models are one row, the standard price in `cost` and the other two in `cost_note`; the jewelry and the suit are priced apart from the disks, so they are rows of their own. The pack's, boots' and disks' own A.R. and S.D.C. protect the device, not the wearer, so they ride in the description; speed, hover ceiling, dodge bonus and range ride there too, as the `~678-` jet packs did, so no app gap was filed. None held in production by slug or name (`catalog-diff --remote` and a name sweep, 2026-12-20). Applied `--remote` before the merge |
| 2026-12-20 | `pal/data/aliens-unlimited-military-vehicles` | `~683-aliens-unlimited-military-vehicles.sql`: 6 `vehicles` rows of class `vehicle`, `heroes-unlimited`, S.D.C. with each machine's A.R., costs in galactic credits (printed 200-201): the Military Hover APC, the One-Man Fan Jet (VTOL), the One-Man Gyrocopter (VTOL), the Assault Rotor-Jet, the Atorian Sonic Hover Tank and the book's Typical Energy Weapon Tanks (one row, `Galactic Energy Weapon Tank`), with 8 `vehicle_weapons` rows and no locations. The Atorian tank keeps its maker-named printed name; the book names no maker for the other five, so each carries `Galactic` (ruling of 2026-12-18). The Fan Jet and Gyrocopter print just above the Military Vehicles heading and were left to this row by `~681-`; the two-man Fan Jet (identical stats) is in the one-man row's `cost_note`. The Rotor-Jet's three weapons print no damage, so `damage` is NULL and the note says so. Dodge and strike bonuses and range ride in the description, as the earlier vehicles rows of this book did, so no app gap was filed. Figures read off the text layer of cache p201-p202 and checked against a render of both pages. None held in production by slug or name in vehicles or gear (`catalog-diff --remote`, 2026-12-20, as the extraction script records). No figure differed from a held row. Applied `--remote` before the merge |
| 2026-12-20 | `pal/data/aliens-unlimited-spacecraft` | `~684-aliens-unlimited-spacecraft.sql`: the 6 spacecraft packages as 6 `vehicles` rows of class `ship` (ruling of 2026-12-18), `heroes-unlimited`, S.D.C. with each ship's A.R., costs in galactic credits (printed 202-203): the Shuttle, Cargo Shuttle, Space Fighter Craft, Medium Assault Craft, Heavy Assault Craft and Battleship, with 4 `vehicle_locations` rows (each armed ship's turret class, its S.D.C. in `mdc` and its A.R. in `mdc_note`) and 25 `vehicle_weapons` rows. The book names no maker and production's shuttles and battleships are maker-named Rifts rows, so every row carries `Galactic` (ruling of 2026-12-18). Space speed is stored in `speed_air`, as the Rifts ships store it. Weapon damage and range are the book's general spacecraft weapon ratings (printed 202), which are not rows of their own; the packages print no missile damage, so those entries carry NULL and say so. The Cargo Shuttle runs from 202 onto 203 and cites 202. Figures read off the text layer of cache p203-p204 and checked against a render of both pages (folio 202 confirmed). App gap filed: a location's A.R. has no column and the Codex and sheet show `mdc_note` only where `mdc` is NULL, so each turret's A.R. is repeated in its ship's description (F177). None held in production by slug or name in vehicles or gear (`catalog-diff --remote`, 2026-12-20, as the extraction script records). No figure differed from a held row. Applied `--remote` before the merge |

### Figures that differ from a held row

Facts for a later ruling; no held row was changed (production wins).

- **Resist Cold (Physical)**: this book prints 2 I.S.P. per 15 degrees F below
  32 F (aliens from hot worlds 2 per 12 degrees F below their maximum); the
  held row (Revised Heroes Unlimited p.133) says 2 per 12 degrees below
  freezing. Range, duration and save agree. No row from this book.
- **Space: Spacecraft Mechanics**: held 20% + 5%, this book 35% + 5%; carried
  as its `heroes-unlimited` row in `skill_system_bases` (`~654-`).
- **Space: Space Fighter**: held 50% + 3%, this book 50% + 5%; carried the
  same way.
- **Bionics held under a Rifts tag** (`~655-`; each gets its own `-hu` row,
  the held row untouched): Bio-Comp Self-Monitoring System $15,000 (held
  2,500); Gills $500,000 (held 90,000); Internal Comp-Calculator
  $10,000/$15,000 (held 1,000/5,000); Language Translator $15,000 (held
  Language Translator (Implant) 16,000); Psionic Electro-Magnetic Dampers
  $350,000 (held with no price); Third Eye $150,000 (held 350,000); Palm
  Laser Torch S.D.C., $300,000 (held as the PL-31, Mega-Damage).
- **Heavy Ion Blaster** (`~677-`, stored as `galactic-heavy-ion-blaster`, the
  held row untouched): this book prints 3.5 lbs, 6,750 galactic credits, 6D6,
  300 ft (91 m), an 8 shot clip; the held `heavy-ion-blaster` (Revised Heroes
  Unlimited p.209, and its Nightbane copy) holds 2 lbs, 250,000, 4D6, 200 ft
  (61 m), 10 blasts (`q.mjs --remote`, 2026-12-20).
- **Mini-Laser** (`~677-`, stored as `galactic-mini-laser`): this book prints
  0.5 to 1 lb, 1,800 galactic credits, 1D4, 1D6 or 2D6, 50 ft (15.2 m), an 8
  shot clip; the held `mini-laser-tool` (Revised Heroes Unlimited p.209, and
  its Nightbane copy) holds 0.25 lbs, 300,000, 1D6 or 2D6, 300 ft (90 m), 20
  charges (`q.mjs --remote`, 2026-12-20).
- **Microwave Rifle cost** (`~677-`): printed 26,0000, which is neither
  26,000 nor 260,000; `cost` is NULL and `cost_note` names both readings.
- **Jet Pack** (`~678-`, stored as `galactic-jet-pack-light-power-armor` and
  `galactic-jet-pack-heavy-power-armor`, the held row untouched): this book
  prints one pack per power armor, 100,000 galactic credits each, 250 mph
  (400 km) with fuel for 350 miles (560 km) and +2 to dodge for the light, 200
  mph (320 km), 275 miles (440 km) and +1 to dodge for the heavy; the held
  `jet-pack` (Revised Heroes Unlimited p.219, and its Nightbane copy) holds
  $80,000, 80 mph, 40 minutes of flight and a 300 ft ceiling (`q.mjs
  --remote`, 2026-12-20).
- **H.E.S.S. S.D.C.** (`~678-`): printed as a range, 15 to 20 (light) and 25
  to 30 (heavy); the low end is stored and the description gives the range.
- **Medical Robot S.D.C.** (`~680-`): printed as a range, 160 to 200; the low
  end is stored and the description gives the range.
- **A.T.V. Hover Vehicle hover ceiling** (`~681-`): printed 3 to 20 feet beside
  0.9 to 3.7 m, the hover car's metric figure (20 ft is 6.1 m); the feet are
  stored and the description names the mismatch.
- **Galactic Hover Platform S.D.C.** (`~681-`): 120 is the printed figure for
  the 2 to 4 passenger model; larger models add 100 per ten passengers, so the
  description carries the scale and `cost_note` the four price bands.
- **Detachable Jet Pack** (`~682-`, stored as `detachable-jet-pack`, the held
  row untouched): this book prints 28,000 galactic credits for the standard
  model (40,000 and 60,000 for the faster two), 90 mph for the standard model,
  a 3 to 600 ft hover ceiling, an 800 mile range and A.R. 10, 50 S.D.C. for
  the pack; the held `jet-pack` (Revised Heroes Unlimited p.219) prints
  $80,000, 80 mph, a 300 ft ceiling and 100 S.D.C. (`catalog-diff --remote`,
  2026-12-20, as the extraction commit records).

### What remains

The per-table catalog diff is done (2026-12-18); the spells, psionic powers
and skills shipped (2026-12-19), and the bionics and the first 5 NPCs the
same day, then the other 4 NPCs, then the Triton Industries and S.H.O.C.K.
gear and vehicles, then the first 7 monsters (printed 158-165), then the
other 7 (printed 165-174), then the amphibian, aquatic (with the Darclon),
ape, avian, canine and feline races (printed 38-39 and 52-103), then the
first 7 human and humanoid races (printed 103-113), then the last 8 (printed
113-122), then the 7 insect races (printed 122-132), then the 7 mineral
races (printed 132-140), then the 7 reptile races (printed 141-149), then the 7 vegetation races (printed 149-157), then the melee weapon tables (printed 175-176), then the firearms (printed 176-180), then the advanced bows, incendiary and cold weapons (printed 180-184), then the energy, stun and sonic weapons (printed 185-187), then the body armor, exoskeletons and power armor (printed 188-191), then the environmental armor, shields and other equipment (printed 191-193), then the 7 humanoid robot and android types (printed 194-196), then the 16 civilian vehicles (printed 198-199), then the 5 worn personal flight items (printed 199-200), then the 6 military vehicles (printed 200-201), then the 6 spacecraft
packages (printed 202-203). Every batch of the extraction plan has shipped
(printed 197 is an illustration). `source-coverage.mjs --remote` was not run
in the survey session.

### Choices taken (2026-12-18 rulings, on the recommendation)

- The self-contained blocks are imported although the book is written for
  the 2nd Edition; the creation rules and random tables are not. Not taken:
  waiting for a 2nd Edition core.
- Races and monsters are `creatures` rows (races `playable` 1, `category`
  `alien`); the playable-race gap is F175. Not taken: classes per race.
- The 6 spacecraft and 6 military vehicles are `vehicles` rows; the 7 robot
  types are `vehicles` rows of class `drone`. Not taken: `creatures` rows for
  the robots.
- An item whose printed name production holds for a different item, or a
  bare weapon type, carries its maker (`Kisentite`, `Atorian`) or `Galactic`
  in front; a maker- or model-named item keeps its printed name. Not taken:
  bare names.
- A held name for the same thing is skipped and production wins on a value
  difference; where the figures differ, the book's item is its own row and
  the difference is listed under *Figures that differ from a held row*.
- Weapon modifications, armor special features and special ammunition are
  left (F176, and `F160` for armor options). Not taken: gear rows with no
  stats of their own.
- Each batch's own choices are in its ledger row above.

### What was not imported

- The creation steps and every random generation table (printed 7-20).
- The Pilot and Rogue/Smuggler alien education ranges (printed 9-10): no
  class on production, and not added unasked (ruling 3).
- The organisation write-ups (printed 24-50); their named NPCs and gear are
  rows.
- The Standard TST Field Team (printed 35), a generic team template.
- The weapon feature modifications (printed 181-182) and the armor special
  features (printed 191-192).
- The special ammunition and the incendiary fuel and refill entries
  (printed 180, 182-184).
- The cloned-parts price list and the alien bionics note (printed 193-194).
- The spacecraft weapon classes (printed 202), a damage scale and not items;
  the packages' weapon entries carry those ratings.
- The per-race armor and vehicle lines, which ride in each race's row.
- Every item held in production by name with the same figures (the
  Extendible Hydraulic Hands/Arm and Finger Camera, Resist Cold).
- The Index of Aliens (printed 205-206) and the house advertisements.
