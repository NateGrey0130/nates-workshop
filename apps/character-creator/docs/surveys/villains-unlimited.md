# Villains Unlimited — survey

**Status:** `imported` — batch 1 shipped: the Jury's 8 notable NPCs (printed 25-33); batch 2a shipped: the Brotherhood of Armageddon's 2 and the Dark Tribunal's first 3 notable NPCs (printed 46-47, 52-56); batch 2b shipped: the Dark Tribunal's next 5 notable NPCs (printed 56-61); batch 3 shipped: Fabricators Inc.'s 4 and the JP Gang's 4 notable NPCs (printed 71-77, 89-92); batch 4a shipped: the Dread Micro Wizards of Chaos's 5 notable NPCs and the Terlin race as 1 creature (printed 94-99); batch 4b shipped: the Masters of Speed's first 4 notable NPCs (printed 100-107); batch 4c shipped: the Masters of Speed's last 3 and their 2 connected characters, 5 notable NPCs (printed 107-110, 117-118); batch 5 shipped: the Sentinels of Liberty and Justice's 7 notable NPCs (printed 119-127); batch 6a shipped: the villains' first 5 notable NPCs, the Aggressor to Black Scorpion (printed 128-134); batch 6b shipped: the villains' next 5 notable NPCs, Chiang Six to Eclipse (printed 137-145); batch 6c shipped: the villains' next 7 notable NPCs, Earthmover to the Iron Golem (printed 145-154); batch 6d shipped: the villains' next 7 notable NPCs, Winston Jefferies to Hellhound (printed 154-164); batch 6e shipped: the villains' next 7 notable NPCs, Lethalis to the Negator (printed 164-173); batch 6f shipped: the villains' next 8 notable NPCs, Nightwalker to Magna (printed 173-181); batch 6g shipped: the villains' next 5 notable NPCs, Psike-Out to Sgt. Toocarth (printed 183-190); batch 6h shipped: the villains' next 6 notable NPCs, Triple Threat as four rows, Tyrano-Rex and Vukubbu (printed 190-199); batch 6i shipped: the villains' last 4 notable NPCs, U235 to Vehement (printed 199-209); batch 9 shipped: the adventures' 9 notable NPCs, Doctor Morrisey to Little Tom (printed 212-222); batch 10a shipped: the Fabricators catalogue's 15 weapons, VK-421 to FW 62A, as 15 gear rows (printed 80-83); batch 10b shipped: the Fabricators catalogue's vehicle systems, special equipment, body armor and small robots, FV 200 to FVR-12A, as 11 gear rows (printed 83-87); batch 11 shipped: the Dark Tribunal's 10 items and weapons and the S.C.R.E.T. agency's 2 KLS exoskeletons as 12 gear rows (printed 45, 62-63); batch 12a shipped: the S.C.R.E.T. agency's 3 vehicles, the DT Hovercraft and the Fabricators catalogue's jet cycle and 2 robots as 7 vehicles rows (printed 44-45, 62, 85-89); batch 12b shipped: the Masters of Speed travelling base and the Usurper's 3 robots as 4 vehicles rows (printed 110-114, 206-209). Every named hero and villain stat block, and every item, vehicle and robot the extraction plan names, is in; what was left by choice is under *What remains*; no super ability, spell, psionic power, skill or class is defined here. (2026-12-19)

**Rows citing this book:** gear 38, vehicles 11, notable_npcs 110, creatures 1

Slug `villains-unlimited`. Cached 2026-12-18 from
`HU - Villians Unlimited - 2E - PAL501P.pdf` (the file name misspells the
title), 232 PDF pages, **text layer**. Written by Kevin Long and Kevin
Siembieda, with additional text by Steve Sheiring, Alex Marciniszyn, Julius
Rosenstein and Erick Wujcik (title page, cache p004). Catalogue number 501
(back cover, cache p232).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Which Heroes Unlimited this book is written for

The catalog's core book is the 1987 Revised first edition
(`heroes-unlimited-core.md`). This file is a later printing of a 1992 book,
and the two halves of it belong to different editions.

- **What the copyright page says** (cache p003, read off a render): copyright
  1992 and 2005; PDF Edition October 2017; it calls itself a sourcebook for
  Heroes Unlimited 2nd Edition. No printing number is given.
- **What the body says.** The villain and organisation text (printed 34-222)
  is the 1992 text, written against the Revised first edition:
  - Its page references to the core book land on the Revised book's pages.
    The Flagwaver block sends Growth to core p.184 and the Constitution block
    sends Karmic Power to core p.185; production holds exactly
    `Growth | Revised Heroes Unlimited p.184` and
    `Karmic Power | Revised Heroes Unlimited p.185` (queried `--remote`
    2026-12-18). Two more references (core p.124 and p.176) were not checked.
  - Sixteen stat blocks point to a section of NEW super abilities in this
    book. **That section is not in this printing** (see *Zero of these*).
  - The foreword (printed 7) announces books for early 1993, and the
    character sheet (printed 223) carries a 1987 copyright line.
- **What was added.** The Jury (printed 18-33) is set in a different
  typeface in the Contents and is the 2005 material; its eight stat blocks
  are the only ones written natively for 2nd Edition. Two heading lines on
  printed 28 (Eugenic, Bio-Energy) look like 2nd-Edition-era power
  categories; not read on a render.

**What that means for portability.** Better than the Powers Unlimited
books: about 100 of the 110 named blocks were written for the edition the
catalog holds, and they name Revised-edition power categories and abilities.
A stat block is stored as text in `notable_npcs`, so nothing in it has to
resolve against a rule; the edition matters only where a block names an
ability the catalog should link to. The eight Jury blocks are the exception
and should be read with the 2nd Edition in mind.

## Page offset

The slug is registered in `scripts/books.json` in this same PR:
`page_offset: 1`, `printed_pages: 223`, no `page_offset_exceptions`.
Printed folio F is cache `p<F+1>.txt` and `read-columns.py <F+1>`.

Checked two ways. Off renders: printed 2 (cache p003), 4 (p005), and the
footer strips of cache p016, p044, p054, p076, p113, p148, p195, p224 and
p225, which print 15, 43, 53, 75, 112, 147, 194, 223 and 224. Off the cache
text: every cache page from p002 to p224 that carries a standalone folio
line carries cache page minus one (202 pages agree, none disagrees). One
constant offset; no exception region.

- **The manifest's `printed_pages: 222` is one short.** Printed 223 (cache
  p224) is the General Use Character Sheet, the last content page, and the
  Contents lists it at 223. Printed 224 (cache p225) is a house ad that
  still carries a folio.
- **The 232 PDF pages are 1 cover + 224 printed + 7 unnumbered.** Cache p001
  is the cover (no text). Cache p226-p231 are 2014-2017 house ads and the
  order form added to the PDF edition, with no folio; cache p232 is the back
  cover. That is the whole of the difference between 232 and the last folio.
- Art-only pages (no text or the folio alone): printed 49, 112, 113, 124,
  136, 141, 144, 158, 159, 182, 189, 200, 202, 204, 210 and 216. Printed
  133 is mostly art.
- Welded pages (cache): p005 (the Contents, printed 4), p035 (printed 34,
  where the organisation creation rules start), p219 (printed 218, the
  Triple Threat adventure), and p226, p228, p229 (ads). No villain stat
  block starts on a welded page.
- Glyph-corrupt pages (cache, count): p044 (4; printed 43, the typical
  S.C.R.E.T. agent block), p132 (2; printed 131, Aviatrix), p047 (printed
  46, Adolf Hoffmeijer), p143 (142), p147 (146, Earthmover), p167 (166,
  Medusa), p187 (186), p198 (197). Read every number on them off a render.
- Letters in digit slots on 19 cache pages: 31, 34, 35, 47, 70, 71, 76, 96,
  105, 106, 110, 121, 122, 126, 130, 143, 151, 156, 176 (printed 30, 33, 34,
  46, 69, 70, 75, 95, 104, 105, 109, 120, 121, 125, 129, 142, 150, 155,
  175). The cache prints `ID6`, `306` for 3D6, `1Ooo`. Beyond those, the
  text layer spaces digits apart on almost every stat page (`1 1` for 11,
  `1 85` for 185), which no detector counts: read attribute and page numbers
  with that in mind.

## The book's authority tables

| page | table | states |
|---|---|---|
| 4 | Table of Contents | 53 lines with start pages, one column; welded in the cache, clean on a 130 dpi render |
| 5-6 | Quick Find Table | about 150 lines in four groups (Heroes/Good Guys, Organizations, Rules of Note, Villains with Villain Teams), each named character with a page; `read-columns.py 6 7` reads it in order |
| 34-41 | organisation creation rules | 6 organisation sizes and 17 lettered features (A Outfits to Q Agency Salary), each a numbered ladder of options with a point cost |
| 79 | Fabricators Inc. Product Price Levels | the price-level ladder every Fabricators item is priced in |

The Quick Find is the more valuable: it is the only list that names every
character, it gives the spelling to use, and it says which entry a secondary
character is printed inside (Ricky with Lethalis, Razor with Medusa, Verdant
with Earthmover, Magno and Magna with Primal Force, Lady Dracula with
Nightwalker, Vukubbu with Tyrano-Rex, Onslaught with the Aggressor). The
Contents is a subset of it. Three things to know when using it:

- A Quick Find page is where the entry starts; the stat block's first line
  (Real Name or Alignment) is on the same page or up to two pages later.
  The NPC table below gives the stat line's page from the cache.
- It prints Chang Tsu at 225, which is past the end of the book; the block
  is on printed 215.
- The cache reads Pinpoint's page as letters; it is 177 by position and by
  the block's own page.

There is no experience table and no master list of super abilities. Page
numbers are printed once (transcribed, not reconciled); the second reading
of every character is the block itself.

## Inventory

Counted by structure over all 232 cached pages, not by reading prose.

| section | printed pages | what is there |
|---|---|---|
| front matter | 1-6 | warning (1), dedications and copyright (2), credits (3), Contents (4), Quick Find (5-6) |
| foreword, playing tips, adventure making | 7-9 | prose |
| Combat Clarifications; S.D.C. and Combat | 10-17 | rules prose: energy weapons, aimed shots, bursts, dodging energy, combat sequence, damage; 2 optional knock-down impact tables (15); blood loss, pain penalties, point-blank damage and a side-effects table (16-17) |
| The Jury, adventure hooks, notable enforcers | 18-33 | lore and hooks (18-25); 8 stat blocks (26-33) |
| Organizations: creation rules and features | 34-41 | the points system above; a typical police station (41) |
| S.C.R.E.T. Agencies | 42-45 | 2 generic blocks; 3 vehicles and 2 exoskeletons (44-45) |
| Brotherhood of Armageddon | 46-47 | 2 stat blocks |
| Dark Tribunal (DT-Aliens) | 48-62 | 8 stat blocks, 1 generic block; 7 items and 5 weapons (62-63) |
| Fabricators Incorporated | 63-88 | services, payment, front companies (63-71); 3 generic blocks; 4 stat blocks; the Byrne Building (77-78); a 29-entry product catalogue (79-88) |
| JP Gang | 89-91 | 4 stat blocks |
| Dread Micro Wizards of Chaos | 92-99 | 5 stat blocks (one covers three brothers); the Terlin race block (99) |
| Masters of Speed | 100-118 | 7 stat blocks; the travelling base, a semi truck with weapon systems (110-114); the home base (114-116); 2 more stat blocks (117-118) |
| Sentinels of Liberty and Justice | 119-127 | 7 stat blocks; a super-speed damage note (127) |
| Villains: individuals, duos and trios | 128-210 | 54 stat blocks, 2 generic blocks, 3 robots and one power armor (206-208), in alphabetical order of the lead villain |
| Adventures | 211-222 | 3 scenario outlines; 9 quick-stat or full blocks, 1 generic block, one magic item (215) |
| character sheet | 223 | blank sheet |
| house ads, order form, back cover | 224 and unnumbered | not content |

Marker counts behind the table: 121 `Alignment:` lines (one is the blank
sheet, one a dragon described inline on 215), 108 `Attributes:`, 114
`Hit Points:`, 101 `Power Category`, 131 `Attacks per Melee`, 97 real-name
lines; 31 line-start `Range:` and 34 `Damage:` lines, every one in an
equipment section or a villain's own weapon; 12 pages with `Rate of Fire`;
29 `Purchase Price` lines, all printed 80-89.

### Named stat blocks (110), by section

The page is the printed page of the block's first stat line, from the cache.

- **The Jury (8):** Robert Colling 26, Doctor George Crocker 27, Judge
  Richard Mailer 27, Overman 28, The Goddess (Celena) 29, Black Sapphire
  30, Space Warder 31, Captain Noble 32.
- **Brotherhood of Armageddon (2):** Adolf Hoffmeijer 46, Death Witch
  (Hilda Hertz) 47.
- **Dark Tribunal (8):** Divine Master 52, Phantom Panther 54, Gemstone 55,
  Holo 57, Plexor 57, The Grand Inquisitor 59, Quo 60, Big Gun 61.
- **Fabricators Inc. (4):** The Fabricator (Claude Pedrovski) 72, Damon
  Lazaris 73, Voltaic (Clint Heuser) 75, Bellicose (Jefferson Radko) 76.
  The last two names were paired with their real names by entry order and
  listed powers, not read off a heading.
- **JP Gang (4):** Jackhammer 89, Ping 90, Pong 91, The Reader 91.
- **Dread Micro Wizards of Chaos (5):** the Terror Triplets Billy, Bobby
  and Bud (one block) 94, Mikey 95, Big Goobler 96, Little Foobie 97,
  Debbie Lou 98.
- **Masters of Speed (9):** Hellbent 101, Cheetah 103, Fullbore 105,
  Whiplash 106, Whirligig 108, The Blur 109, Slo-Mo 110, George Celski (the
  Cosmet Kid) 117, Spike the Monkey 118.
- **Sentinels of Liberty and Justice (7):** Patriot 119, Constitution 121,
  Flagwaver 122, Minuteman 123, Stars 125, Stripes 126, Robert Fitzgibbons
  127.
- **Villains (54):** The Aggressor 128, Onslaught 130, Aviatrix 131, The
  Besieger 132, Black Scorpion 134, Chiang Six 137, Circuit Board 139, The
  Cremator 140, The Devil's Knight 143, Eclipse 145, Earthmover 146, Verdant
  147, Electrocutioner 148, Evil Eye 149, Facade 151, Freak Maker (Dr.
  Heinrich Vossen) 152, Iron Golem (Gottleib Heydrich) 153, Winston
  Jefferies 154, Mark Cranston 155, The Ghost 156, Glaciator 157, Glorioso
  (Iron Eagle) 160, Golden Rod 161, Hellhound 162, Lethalis 165, Ricky 165,
  Medusa 166, Razor 168, The Mighty Static Man 168, Mr. Plague 170, The
  Negator 172, Nightwalker 173, Lady Dracula 175, Pestilence 176, Pinpoint
  177, The Poseur 179, Primal Force 179, Magno 180, Magna 181, Psike-Out
  183, Rhinok 184, Soundwave 185, Commander Gryybkk 188, Sgt. Toocarth 190,
  Triple Threat's host William B. Stone 191, Merlin Spellstone 193, Stanley
  Livingstone 194, Larry Mindstone 195, Tyrano-Rex 198, Vukubbu 198, U235
  201, Undertow 203, The Usurper 205, Vehement 209.
- **Adventures (9):** Doctor Morrisey 212, The Protector 212, Chang Tsu
  215, Gollock 215-217, Emilio the Mouse 221, Cindy, Dion and Mark the
  Psionic Zombies 222, Little Tom 222.

Fifteen of these are heroes or anti-heroes by the Quick Find's own grouping
(the Sentinels, Hellhound, Lethalis, Ricky, the Negator, Pinpoint, Rhinok,
Tyrano-Rex, Spike, the Protector, Gollock, Doctor Morrisey), plus the Jury.

**Generic blocks (9):** Typical S.C.R.E.T. Agent 42 and Team Leader 44,
Average DT-Alien 61, Typical Drop Team Non-Super Operative 68, Typical Drop
Team Super Villain Agent 69, Typical Liaison 70, Experiment Created
Vampires 175, the Usurper's Legion Typical Super-Powered Officer 206,
Average S.W.A.T. Officer 212. Gryybkk and Toocarth are named but are also
presented as the typical female and male Toogarthian.

### Organisations and teams (10)

The Jury 18, S.C.R.E.T. 42, Brotherhood of Armageddon 46, Dark Tribunal 48,
Fabricators Inc. 63, JP Gang 89, Dread Micro Wizards of Chaos 92, Masters
of Speed 100, Sentinels of Liberty and Justice 119, the Usurper's Nation
203; plus the Temple of the Dragon King 217 in an adventure. Several carry
a points build under the rules of 34-41 (the USA S.C.R.E.T. agency and the
Dark Tribunal print their totals).

### Gear, vehicles and robots (printed page)

- **Fabricators catalogue, 29 entries (80-88).** Weapons (15): VK-421
  Vibro-Blade Claw Gloves, VK-431 Vibro-Sabre, VK-441 Vibro-Knife, FW-135
  Neural Stun Dart Pistol (80); FW-120 Electranet Pistol, FW-220 Electranet
  Rifle, FW-220-A Electranet Bow and Arrow, FW-255 Plume Cannon (81);
  FW-168 Air Densifier Barrier Pistol, FW-170 Barrier Shield Wrist Band,
  FW-270 Orbiting Anti-Grav Jet Ball Lasers (82); FW 24 Mini-Laser Turrets,
  FWI 1000 Internal Laser Defense System, FW 61S and FW 62A Mini-Missile
  Launchers (83). Vehicle systems (3): FV 200 Caltrop Dispenser (83), FV
  220 Smoke Screen Dispenser and an Oil Slick Dispenser the cache also
  numbers FV 220 (84). Special equipment (4): FS-34 Stealth Boots, WS-12
  High Velocity Mini Jet Pack (84), WS-12MC mentally controlled jet pack,
  FW-501WS Armored Jet Cycle (85). Body armor (2): FA-70FF and FA-70
  Flexi-Steel (86). Robots (5): WS-53 Anti-Grav Surveillance Ball, WS-53A
  Mini-Spy Robot (86), FVR-12A Virtual Reality control suit, FVR-12B
  Battle-Bot (87), FSR-200 Sentry Robot (88). Each prints a Purchase Price
  as a level and most a monetary value as well.
- **Dark Tribunal (62-63).** Psionic Communicators, Translator, Anti-Gravity
  Flight Harness, Robes of Judgement, Power Gloves, DT Hovercraft, a DT
  bionics note; weapons: Ion Blaster, Laser Pistol, Laser Rifle (light),
  Pulse Laser Rifle (heavy), Particle Beam Rifle (heavy). The five weapons
  print range, damage, clip, weight, and a cost line saying not generally
  available.
- **S.C.R.E.T. (44-45).** Verne Corp. Dragoon armored personnel carrier,
  Cyberworks Network Thunderclap sonic cannon tank, a modified AH-1G Huey
  Cobra helicopter, EX-7 Equalizer exoskeleton, EX-9 Super exoskeleton.
- **Masters of Speed (110-114).** The travelling base, a nuclear-powered
  semi truck with locations and weapon systems.
- **The Usurper (206-208).** A one-off laser-resistant power armor, the
  Mark II Vanquisher combat robot, the Mark I Destroyer prototype, the H.D.
  Android prototype.
- **Personal items inside a villain's entry:** Chiang Six's magic tattoos
  (138), Golden Rod's enchanted rod (161), Soundwave's sonic disrupter and
  wave-rider (187), the Aggressor's weapons (128-129), Vukubbu's enchanted
  weapon (198), the Talisman of the Dragon King (215).

### Zero of these, and how that was checked

- **Super abilities: 0 defined, 15 named as new.** No page carries an
  ability roster or a run of ability blocks: there is no line-start
  `Duration:` anywhere in the book, and every `Range:` line is a weapon.
  Sixteen blocks say to see this book's new super abilities section, and
  no such section exists in this printing; the pages a 1992 reader would
  look on now hold the Jury. The names: Divine Aura, Multiple Lives, Gem
  Power, Holographic Memory Projection, Multiple Beings, Bio-Ghost Touch
  (with Sonic Speed), Spin at Extraordinary Speed, Slow-Motion Control,
  Control Static Electricity, Negate Super Powers (twice), Insect Control,
  Manipulate Kinetic Energy, Alter Facial Features and Physical Stature,
  Control Radiation, Alter Physical Body. The Ghost's Dimension Room is
  described inside his own entry (155-156).
- **Spells: 0.** `P.P.E.` appears on 19 pages, all pool figures in blocks.
- **Psionic powers: 0.** `I.S.P.` appears on 16 pages, all pools.
- **Skills: 0.** No skill-definition shape; blocks list existing skills.
- **Power categories and character creation: 0.** The only creation rules
  are for organisations (34-41). No class, no O.C.C. or R.C.C. heading.
- **Experience tables: 0.**
- **Random tables: few and small.** The two knock-down tables (15), the
  point-blank side-effects table (17), a caltrop result table printed twice
  (84 and 114), and short percentile tables inside the Negator (172),
  Pestilence (175-176), Mr. Plague or Tyrano-Rex (196) and the Legion
  officer (207). None is a character-creation table.
- **Creatures: 1 race block.** Terlin Stats (99) gives dice attributes.
  The Toogarthians (187-190), the DT-Aliens (61) and the Zylik (Evil Eye,
  149) are described through their named or average blocks.

## Classes

None. Heroes Unlimited has no O.C.C.; this book adds no power category.

## Catalog diff

Run against **production** (`--remote`), 2026-12-18. Entries files are in
the session scratchpad, not the repo. All four table diffs were run, and
the super-ability names were looked up by name pattern.

### notable_npcs (1209 rows): about 110 new

`node scripts/catalog-diff.mjs --remote --table notable_npcs --entries npcs.json`
returns **matched 1, missing 119** for 120 entered names (the 110 named
blocks, the 9 generic ones, and Triple Threat as a name).

- The one match is **Pestilence**, and it is a false match: the held row is
  system `rifts`, citing Rifts World Book 4: Africa p.23-27, a different
  character. Name this book's row so it cannot collide.
- No near-match is the same character. The closest are Big Gun against a
  held Big Gus (distance 1) and Magno and Magna against a held Magni
  (distance 1): different characters. Every other nearest row is at
  distance 2 or more and is a Rifts or Palladium Fantasy name.

### super_abilities: 3 of the 15 named-as-new are held under other names

Looked up by `q.mjs --remote` name patterns, not by the diff script:

| this book names | production holds | from |
|---|---|---|
| Divine Aura | Divine Aura (major) | Skraypers p.149 |
| Multiple Beings | Multiple Beings/Selves (major) | Skraypers p.153 |
| Negate Super Powers | Negate Super Abilities (major) | Skraypers p.154 |
| Manipulate Kinetic Energy | Manipulate Kinetic Energy (minor) | Skraypers p.141 |
| Dimension Room (the Ghost) | Dimensional Room (major) | Powers Unlimited One p.70; not confirmed the same power |

No row matched the patterns for Gem, Holograph, Ghost (Bio-Ghost), Spin,
Slow, Static, Radiation, Facial, or Alter Physical Body; Insect matched
only unrelated Insect Powers rows. Multiple Lives was not distinguished
from the Multiple rows returned. No `super_abilities` row cites this book.

### gear (5966 rows): 41 missing, 0 false gaps

`node scripts/catalog-diff.mjs --remote --table gear --entries gear.json`
returns **matched 0, missing 41**. Near-matches hand-checked:

| the book prints | nearest held row | verdict |
|---|---|---|
| VK-441 Vibro-Knife | Vibro-Knife (rifts, Rifts Ultimate Edition p.259) | new row; a model-coded Fabricators item |
| DT Psionic Communicator | Telepathic Communicator (rifts, Phase World p.128) | new row |
| DT Particle Beam Rifle | Particle Beam Rifle (heroes-unlimited, Revised Heroes Unlimited p.209; nightbane, Nightbane RPG p.220) | new row; the DT prefix was added by this survey to keep the Dark Tribunal weapons apart, so read p.63 against the core row before importing |
| DT Translator, DT Laser Pistol, DT Laser Rifle, DT Ion Blaster, DT Pulse Laser Rifle | TW or other-maker rows at distance 2-5 | new rows; different makers |
| FW 61S and FW 62A Mini-Missile Launcher | TX-10 Mini-Missile Launcher | new rows |

The five Dark Tribunal weapons carry generic names in the book; a prefix or
a maker note is needed so they do not merge with the core book's rows of the
same name.

### vehicles (1032 rows): 13 missing, 1 false gap

`node scripts/catalog-diff.mjs --remote --table vehicles --entries vehicles.json`
returns **matched 0, missing 14**.

| the book prints | held row | verdict |
|---|---|---|
| AH-1G Huey Cobra Helicopter (S.C.R.E.T., 44-45) | AH-1G Huey Cobra (heroes-unlimited, Revised Heroes Unlimited p.225) | **false gap**: the same aircraft; compare the two blocks and add nothing unless this book's differs |
| Wave-Rider | Wingrider (distance 4) | new row; unrelated |
| FSR-200 Sentry Robot | DV-15 Sentry-Bot | new row |

EX-7 Equalizer and EX-9 Super Exoskeleton and the Wave-Rider were entered
in both the gear and the vehicles file; neither table holds them, and
ruling 7 decides which table takes them.

### creatures (1074 rows): 6 missing, 0 false gaps

`node scripts/catalog-diff.mjs --remote --table creatures --entries creatures.json`
returns **matched 0, missing 6** (Terlin, Toogarthian, DT-Alien, Experiment
Created Vampire, Zylik, Entity). No near-match is the same being (Ki-Lin,
Loogaroo, Bogie are unrelated).

### Rows citing this book: none

`source_book LIKE` either spelling of the title returns 0 rows in each of
`gear`, `vehicles`, `creatures`, `notable_npcs` and `super_abilities`
(`q.mjs --remote`, 2026-12-18).

## Extraction plan

Phase 4 costs money; everything above was free. One batch is one PR. All
NPC batches go through `bestiary-sql.mjs` into `notable_npcs` with
`system` `heroes-unlimited`.

1. **The Jury, 8 NPCs** (26-33). The 2nd-Edition blocks; keep them apart.
2. **Brotherhood of Armageddon and Dark Tribunal, 10 NPCs** (46-61).
   Glyph page cache p047; digits on p047.
3. **Fabricators Inc. and JP Gang, 8 NPCs** (72-76, 89-91). Digits on
   cache p070, p071, p076.
4. **Dread Micro Wizards and Masters of Speed, 14 NPCs** (94-118). Digits
   on cache p096, p105, p106, p110.
5. **Sentinels of Liberty and Justice, 7 NPCs** (119-127). Digits on cache
   p121, p122, p126.
6. **Villains A to F, 20 NPCs** (128-156: Aggressor through the Ghost).
   Glyph pages cache p132, p143, p147; digits on p130, p143, p151, p156.
7. **Villains G to P, 16 NPCs** (157-179: Glaciator through the Poseur).
   Glyph page cache p167; digits on p176.
8. **Villains P to V, 18 NPCs** (179-209: Primal Force through Vehement).
   Glyph pages cache p187, p198.
9. **Adventure NPCs, 9** (212-222).
10. **Fabricators catalogue, about 23 gear rows** (80-86) via `rows-sql.mjs`,
    after the gear diff is run.
11. **Dark Tribunal and S.C.R.E.T. gear, about 12 gear rows** (44-45, 62-63).
12. **Vehicles and robots, about 12** (the 3 S.C.R.E.T. vehicles, DT
    Hovercraft, FW-501WS Jet Cycle, FVR-12B Battle-Bot, FSR-200 Sentry
    Robot, the Masters of Speed truck, the Usurper's three robots) via
    `vessel-sql.mjs`, after the vehicle diff is run.

What is deliberately left, with the reason for each:

- Combat clarifications and optional damage rules (10-17) - rules prose and
  small tables; no table holds them.
- Organisation creation rules (34-41) - a points system for building an
  agency; no table holds it.
- Organisation lore, bases and floor plans (the Byrne Building, the two
  Masters of Speed bases, the Temple) - lore.
- The 9 generic blocks - recommended left (ruling 2).
- The 15 new super abilities - not defined in this printing; nothing to
  transcribe.
- Personal items inside a villain's entry - they ride in the NPC row's
  equipment text.
- The three adventures (211-222) - scenario prose; only their NPCs go in.
- The character sheet and the house ads.

## Rulings this import needs from Nate

1. **Import the roster at all.** Recommended: yes, as `notable_npcs` rows
   with `system` `heroes-unlimited`; the catalog holds five such rows from
   the core book, and this would be the first large set. Not taken: mark
   the book `excluded` as an NPC-only book.
2. **Generic blocks** (typical agent, average alien, typical liaison and so
   on). Recommended: leave them; they are ranges, not characters. Not
   taken: `creatures` rows.
3. **Heroes in the roster** (the Sentinels, the Jury, the anti-heroes).
   Recommended: import them with the villains; the table has no villain
   flag and the alignment says it. Not taken: villains only.
4. **Blocks that name an ability the book no longer defines.** Recommended:
   store the ability name as printed in the block's powers text and link
   nothing; where production holds the power under a Skraypers name, say so
   in the PR, not in the row. Not taken: creating stub `super_abilities`
   rows with no description.
5. **The Terror Triplets.** Recommended: one row for the three, as printed.
   Not taken: three identical rows.
6. **Triple Threat.** Recommended: four rows (the host William B. Stone and
   the three entities), each naming the others. Not taken: one row.
7. **Robots and exoskeletons: vehicles or gear.** Recommended: machines
   with their own speed and weapon systems as `vehicles`; worn exoskeletons
   and body armor as `gear`, following how the core book's rows are held
   (check two of them first).
8. **Fabricators prices.** Recommended: the monetary value as the cost and
   the purchase level in `cost_note`. Not taken: null cost.
9. **`published` year.** Registered as 1992, the first copyright year; the
   text is the 2005 revision in a 2017 PDF. Say if 2005 is wanted.

## What the schema may not express

Candidates for `BOOK-INGEST-AUDIT.md`; none of these five filed. One gap
found in the last vehicles batch is filed there: a robot's own attributes,
attacks and combat bonuses have no shape in `vehicles`.

- An organisation (name, size, feature build, point total, members) has no
  table; ten of them are the spine of this book.
- A team or duo relation between NPC rows (Medusa and Razor, the three
  entities of Triple Threat) exists only as text in `allies`.
- A price stated as a service level, not money (Fabricators, 79).
- A block shared by several named characters (the Terror Triplets).
- A `notable_npcs` row cannot say it is a hero, a villain or an anti-hero
  apart from its alignment text.

## Not verified

- `source-coverage.mjs --remote` was not run; the book has no line there
  until a row cites it.
- The entry names in the gear, vehicle and creature diffs come from heading
  lines in the cache, not from renders.
- No stat figure was read. Blocks were located and counted; pages are the
  cache page of the first stat line, and names come from the Quick Find and
  the block's own alias line.
- Voltaic and Bellicose were paired with their real names by inference.
- The cache gives Jackhammer (89) and Pinpoint (177) the same real name;
  not read on a render.
- The small-table list under *Zero of these* is from the cache, not a
  render. The second FV 220 code (84) was confirmed on a render in batch
  10b.
- The Jury section being the 2005 addition rests on its Contents typeface,
  the missing new-abilities section and the copyright years; the book does
  not say so on the pages read.
- Item counts for the Dark Tribunal and S.C.R.E.T. gear are from heading
  lines in column-ordered text, not from a render.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-18 | `pal/docs/aliens-unlimited-and-two-more-surveys` | cache built (232 pp, text layer), registered in books.json, survey written |
| 2026-12-19 | `pal/data/villains-unlimited-jury` | `~629-villains-unlimited-jury.sql`: 8 notable NPCs (Robert Colling, Doctor George Crocker, Judge Richard Mailer, Overman, The Goddess, Black Sapphire, Space Warder, Captain Noble; printed 25-33) and their 14 `stat_attacks`; none held by production (`catalog-diff --remote` 2026-12-19: 0 of 15 names and real names matched). Applied `--remote` before the merge. Power categories as printed in `race`; abilities by printed name in `super_powers`, nothing linked; the Goddess's Manipulate Kinetic Energy is the name production holds from Skraypers p.141. Space Warder's flight figures and Overman's hands-only natural A.R. 12 ride in `bonuses_note`. No differing figures recorded; no app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-armageddon-tribunal-a` | `~630-villains-unlimited-armageddon-tribunal-a.sql`: 5 notable NPCs (Adolf Hoffmeijer 46-47, Death Witch (Hilda Hertz) 47, Divine Master 52-53, Phantom Panther 53-54, Gemstone 54-56) and their 12 `stat_attacks`; none held by production (`catalog-diff --remote` 2026-12-19: 0 matched, 5 missing). Applied `--remote` before the merge. Cache p047 (printed 46) is glyph-corrupt and digit-substituted, so Adolf's block was read off a render; Death Witch's bonuses and Phantom Panther's stats were checked against renders. Abilities by printed name in `super_powers`, nothing linked: Divine Aura is the name production holds from Skraypers p.149; Multiple Lives and Gem Power are not held. The rest of batch 2 (the Dark Tribunal's remaining blocks, 57-60) is a later row; the Average DT-Alien block (61) and the Dark Tribunal gear (62-63) are not in it. No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-tribunal-b` | `~631-villains-unlimited-tribunal-b.sql`: 5 notable NPCs (Holo 56-57, Plexor 57-58, The Grand Inquisitor 58-60, Quo 60-61, Big Gun 61) and their 1 `stat_attacks` row (the Inquisitor's surgical short sword); none held by production (`catalog-diff --remote` 2026-12-19: 0 matched, 5 missing). Applied `--remote` before the merge. No page of cache p058-p062 is flagged; every stat figure was still checked against renders of printed 57, 59, 60 and 61. Abilities by printed name in `super_powers`, nothing linked: Multiple Beings is the ability production holds as Multiple Beings/Selves from Skraypers p.153; Holographic Memory Projection and Extraordinary Hearing are not held. The Average DT-Alien block (61) and the Dark Tribunal gear (62-63) are not in it. No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-fabricators-jp-gang` | `~632-villains-unlimited-fabricators-jp-gang.sql`: 8 notable NPCs (The Fabricator 71-72, Damon Lazaris 72-73, Voltaic 73-75, Bellicose 75-77, Jackhammer 89-90, Ping 90-91, Pong 91, The Reader 91-92) and their 3 `stat_attacks` (Voltaic's electrical expulsion, Jackhammer's auto mag and manriki-gusari); none held by production (`catalog-diff --remote` 2026-12-19: none of the eight; `q.mjs --remote` 2026-12-19: no slug or name taken). Applied `--remote` before the merge. Cache p076 (printed 75) carries letters in digit slots and was read off a render whole; printed 76, 89 and 90 were read off renders too. Abilities by printed name in `super_powers`, nothing linked; none is one production holds under a Skraypers name. The Drop Team and Liaison blocks (68-70) and the catalogue (79-88) are not in it. No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-micro-wizards` | `~633-villains-unlimited-micro-wizards.sql`: 5 notable NPCs (The Terror Triplets 94-95, one row for Billy, Bobby and Bud as printed; Mikey 95-96; Big Goobler 96-97; Little Foobie 97-98; Debbie Lou 98) and their 7 `stat_attacks`, plus the Terlin race block (98-99) as 1 `creatures` row, `playable` 0; none held by production (`catalog-diff --remote` 2026-12-19: none matched; `q.mjs --remote` 2026-12-19: no slug or name taken). Applied `--remote` before the merge. Cache p096 (printed 95) carries letters in digit slots and was read off a render whole; printed 94, 96 and 98 were checked on renders. Spells by printed name in `magic`, nothing linked; no super ability here is one production holds under a Skraypers name. Gremlin, which the diff matched, is a separate race and gets no row; the other beings named on 92-99 have no race block. The Masters of Speed (100-118) are a later batch. No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-masters-of-speed-a` | `~634-villains-unlimited-masters-of-speed-a.sql`: the Masters of Speed's first 4 notable NPCs (Hellbent 100-102, Cheetah 102-104, Fullbore 104-106, Whiplash 106-107) and their 8 `stat_attacks`; none held by production (`catalog-diff --remote` 2026-12-19: none matched; the four slugs free in production). Applied `--remote` before the merge. Folio 104 confirmed on a render of PDF page 105; cache p105 and p106 (printed 104-105) carry letters in digit slots and were read off renders whole, and Hellbent's block (101) was checked on a render. Speed is printed in mph, never as a Spd attribute, so it rides in `bonuses_note` and `super_powers`. Abilities by printed name in `super_powers`, nothing linked: Hellbent's Sonic Speed and Bio-Ghost Touch are not held; Fullbore's block names manipulate kinetic energy (held under that name from Skraypers) only as a counter to him, not as his power. The rest of the team (108-110, 117-118) and both bases (110-116) are not in it. No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-masters-of-speed-b` | `~635-villains-unlimited-masters-of-speed-b.sql`: 5 notable NPCs (Whirligig 107-108, The Blur 108-109, Slo-Mo 109-110, George Celski 117-118, Spike the Monkey 118) and their 6 `stat_attacks`; none held by production (`catalog-diff --remote` 2026-12-19: none matched; the five slugs free in production). Applied `--remote` before the merge. Folio 109 confirmed on a render of PDF page 110; cache p110 (printed 109, The Blur) carries letters in digit slots and was read off a render whole, and Slo-Mo's block (110) was checked on a render. Abilities by printed name in `super_powers`, nothing linked: Spin at Extraordinary Speed and Slow-Motion Control are not held; none of the five names a power production holds under a Skraypers name. Whirligig's and The Blur's speeds are printed in mph, so they ride in `bonuses_note`. Neither base (110-116) is in it. No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-sentinels` | `~636-villains-unlimited-sentinels.sql`: the Sentinels of Liberty and Justice's 7 notable NPCs (Patriot 119-120, Constitution 120-122, Flagwaver 122-123, Minuteman 123-125, Stars 125, Stripes 125-127, Robert Fitzgibbons 127) and their 18 `stat_attacks`; none held by production (`catalog-diff --remote` 2026-12-19: none of the seven matched; `q.mjs --remote` 2026-12-19: the seven slugs free). Applied `--remote` before the merge. Folio 120 confirmed on a render of PDF page 121; cache p121, p122 and p126 (printed 120, 121, 125) carry letters in digit slots and were read off renders whole, and Minuteman's height off a render of printed 123. Abilities by printed name in `super_powers`, nothing linked: Karmic Power and Growth are the Revised core rows' names; Control Elemental Force: Air, Flight: Glide, Clock Control and Invulnerability are stored as printed; none is one production holds under a Skraypers name. The twins' Psychic Union rides in their `psionics` text, not as a row. The super-speed damage note (127) is a rule and gets no row. No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-villains-a` | `~637-villains-unlimited-villains-a.sql`: the villains' first 5 notable NPCs (The Aggressor 128-129 and Onslaught 130, printed as one duo entry; Aviatrix 131-132; The Besieger 132-133; Black Scorpion 134) and their 27 `stat_attacks`; none held by production (`catalog-diff --remote` 2026-12-19: none matched, with or without "The"; `q.mjs --remote` 2026-12-19: the five slugs and names free). Applied `--remote` before the merge. Folio 128 confirmed on a render of PDF page 129; cache p130 (printed 129, letters in digit slots) and p132 (printed 131, glyph-corrupt) were read off renders whole, and the Besieger's bonuses (132) and Black Scorpion's block (134) off renders too. Abilities by printed name in `super_powers`, nothing linked: every power named is one production holds under its Revised Heroes Unlimited name; none sits under a Skraypers name. Each villain's personal weapons and armor ride in `weapons_and_equipment`, not as gear rows; energy weapon damage the book does not print is not invented. No differing figures recorded; no app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-villains-b` | `~638-villains-unlimited-villains-b.sql`: the villains' next 5 notable NPCs (Chiang Six 137-139, Circuit Board 139-140, The Cremator 140-142, The Devil's Knight 142-143, Eclipse 143-145) and their 13 `stat_attacks`; none held by production (`catalog-diff --remote` 2026-12-19: 5 missing, the nearest names all other people; `q.mjs --remote` 2026-12-19: the five slugs and names free). Applied `--remote` before the merge. Folio 142 confirmed on a render of PDF page 143; cache p143 (printed 142, glyph-corrupt and digit-substituted) was read off a render whole, and Chiang's tattoos (138) were checked on a render. Abilities by printed name in `super_powers`, nothing linked: every power named is held under its printed name; none needed a Skraypers name. Chiang's mystic tea stores its ten powers by his names with the Heroes Unlimited power beside each. Chiang's tattoos, Circuit Board's built-in weapons, the sword Malice and Eclipse's dart gun ride in `weapons_and_equipment`, not as gear rows. The Devil's Knight row keeps its own printed figures and puts its type's dice in `bonuses_note`. No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-villains-c` | `~639-villains-unlimited-villains-c.sql`: the villains' next 7 notable NPCs (Earthmover 145-146, Verdant 146-148, Electrocutioner 148, Evil Eye 149-150, Facade 150-151, Freak Maker (Dr. Heinrich Vossen) 152-153, the Iron Golem (Gottleib Heydrich) 153-154) and their 25 `stat_attacks`; none held by production (`catalog-diff --remote` 2026-12-19: 7 missing; the nearest names, The Eye, Hecate and Overman, are other people). Applied `--remote` before the merge. Folio 146 confirmed on a render of PDF page 147; cache p147 (printed 146, glyph-corrupt) and p151 (printed 150, letters in digit slots) were read off renders whole. Abilities by printed name in `super_powers`, nothing linked: every power named is held under its printed name; none needed a Skraypers name. Evil Eye's Zylik race gets no `creatures` row. Partial or form-dependent armor (Earthmover's stone, Vossen's half suit, the Iron Golem's metal) rides in `bonuses_note`, not `ar`. No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-villains-d` | `~640-villains-unlimited-villains-d.sql`: the villains' next 7 notable NPCs (Winston Jefferies 154-155 and Mark Cranston 155, Dr. Vossen's bionic assistants; The Ghost (Orin-Sen) 155-157; Glaciator 157; Glorioso (Iron Eagle) 160-161; Golden Rod 161-162; Hellhound (Jesse Altier) 162-164) and their 25 `stat_attacks`; none held by production (`catalog-diff --remote` 2026-12-19: 10 names asked, aliases included, 10 missing; the nearest names, Winston H. Baltone, The Unholy, Strong Eagle and Hellbent, are other people). Applied `--remote` before the merge. Folio 155 confirmed on a render of PDF page 156; cache p156 (printed 155, letters in digit slots) was read off that render whole. Printed 158 and 159 are art. Abilities by printed name in `super_powers`: every power named is held under its printed name except the Ghost's Alter Physical Body, one of the NEW abilities this printing does not define, stored by name and linked to nothing; none needed a Skraypers name. The Ghost's Dimension Room is his own and is described in his row; production's Dimensional Room (Powers Unlimited One p.70) is not linked. Golden Rod's staff rides in `weapons_and_equipment` and its spells in `magic`. The assistants' three-quarter armor is partial, so A.R. 16 rides in `bonuses_note`, not `ar`. No differing figures recorded; no app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-villains-e` | `~641-villains-unlimited-villains-e.sql`: the villains' next 7 notable NPCs (Lethalis 164-165, Ricky (Rachel Richardson) 165-166, Medusa (Medusula Gorgana) 166-167, Razor (Blair Griffith) 167-168, The Mighty Static Man (Steven Thornstrong) 168-169, Mr. Plague (Matt Bubon) 169-172, The Negator (Allen Flobine) 172-173) and their 23 `stat_attacks`; none held by production (`catalog-diff --remote` 2026-12-19: 7 missing; `q.mjs --remote` 2026-12-19: the seven slugs and names free). Applied `--remote` before the merge. Folio 166 confirmed on a render of PDF page 167; cache p167 (printed 166, glyph-corrupt) was read off that render whole, and printed 165 and 170 were checked on renders. Abilities by printed name in `super_powers`: every power named is held under its printed name except two of the NEW abilities this printing does not define, Static Man's Control Static Electricity and the Negator's Negate Super Powers, stored by name and linked to nothing; production's Negate Super Abilities (Skraypers p.154) is not linked. Mr. Plague's percentile transformation table (172) is stored as facts in his row. Razor's three-quarter bionic armor is partial, so A.R. 16 rides in `bonuses_note`, not `ar`. No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-villains-f` | `~642-villains-unlimited-villains-f.sql`: the villains' next 8 notable NPCs (Nightwalker (Robert Smith) 173-174, Lady Dracula (Sara Martin) 174-175, printed inside Nightwalker's entry; Pestilence (Timothy Pountney) 176-177; Pinpoint (Jonathan Lewis) 177-178; The Poseur (Ivan Krinkleworth) 178-179; Primal Force (Thomas Black) 179-180; Magno (Lewis Jordan) 180-181; Magna (Tranicia Jordan) 181) and their 29 `stat_attacks`; none held by production (`catalog-diff --remote` 2026-12-19: 18 names and real names asked, 17 missing, the one match the Rifts Africa horseman `pestilence-horseman`, so this book's Pestilence takes the slug `pestilence-villains-unlimited`; `q.mjs --remote` 2026-12-19: the eight slugs and seven other names free). Applied `--remote` before the merge. Folio 175 confirmed on a render of PDF page 176; cache p176 (printed 175, letters in digit slots) was read off that render whole, and Pinpoint's block (177) off a render too. Abilities by printed name in `super_powers`: every power named is held under its printed name except three of the NEW abilities this printing does not define, Pestilence's Insect Control, the Poseur's Alter Facial Features and Physical Stature and Pinpoint's Manipulate Kinetic Energy, stored by name and linked to nothing; production's Manipulate Kinetic Energy (Skraypers p.141) is not linked. Primal Force's padded vest is partial, so A.R. 10 rides in `bonuses_note`, not `ar`. The Experiment Created Vampires block (175) is not written. No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-villains-g` | `~643-villains-unlimited-villains-g.sql`: the villains' next 5 notable NPCs (Psike-Out (Nicholas Slaven) 183, Rhinok (Brock Wayneright) 183-185, Soundwave (Zane Carter) 185-187, Commander Gryybkk 188 and Sgt. Toocarth 190, the book's typical female and male Toogarthian bounty hunters written as named characters) and their 30 `stat_attacks`; none held by production (`catalog-diff --remote` 2026-12-19: 12 names, real names and race names asked, all missing; the nearest, such as Nicholas Sellen, Commander Grey and Sundance, are other characters). Applied `--remote` before the merge. Folios 183, 186 and 190 confirmed on renders of PDF pages 184, 187 and 191; cache p187 (printed 186, glyph-corrupt) was read off its render whole. Printed 189 is art. Abilities by printed name in `super_powers`: every power named is held under its printed name except the Toogarthians' Force Field, stored by that name and linked to nothing; production's Create Force Field (Revised Heroes Unlimited p.181) is not linked. Rhinok's row carries his Rhinok form, with Wayneright's own figures in `bonuses_note`; the Rhinok's 170 mph running speed is not turned into a Spd attribute. Soundwave's disrupter, gadgets and Wave-Rider ride in `weapons_and_equipment`, the disrupter's five settings as attacks. Worn armor is not stored as A.R. No creature row for the Toogarth. No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-villains-h` | `~644-villains-unlimited-villains-h.sql`: the villains' next 6 notable NPCs (Triple Threat as four rows: the host William B. Stone 190-192 under the code name, and the possessing entities Merlin Spellstone 193-194, Stanley Livingstone 194 and Larry Mindstone 195-196, each naming the others in `allies`; Tyrano-Rex (Rex Flint) 197-198; Vukubbu (Raa Kichevuu) 198-199) and their 5 `stat_attacks`; none held by production (`catalog-diff --remote` 2026-12-19: 13 names, real names and aliases asked, all missing; the nearest, such as Ike Flint, Mubulu and Arthur Night, are other characters). Applied `--remote` before the merge. Folios 197, 198 and 199 confirmed on renders of PDF pages 198, 199 and 200; cache p198 (printed 197, glyph-corrupt) was read off its render whole. Every power, spell and psionic power is stored by its printed name, nothing linked; none is one production holds under a Skraypers name. The entity-switching rules ride in the host row's `natural_abilities`; the P.P.E. printed for Rifts or Beyond the Supernatural play is in `ppe`. Vukubbu's war hammer rides in `weapons_and_equipment`, its powers in `magic`. Worn armor is not stored as A.R. No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-villains-i` | `~645-villains-unlimited-villains-i.sql`: the villains' last 4 notable NPCs (U235 (Johnny Taggert) 199-201, Undertow (Pamela Neimic) 201-203, The Usurper (Harrison Danilek) 203-206, Vehement (Jean-Claude Dupre) 209) and their 5 `stat_attacks`; none held by production (`catalog-diff --remote` 2026-12-19: 4 of 4 missing, the nearest names unrelated). Applied `--remote` before the merge. Folio 203 confirmed on a render of PDF page 204, and Undertow's M.E. read off that render; no page of this batch is on the welded, glyph-corrupt or digit-substituted lists. Printed 200, 202 and 204 are art. Every power is stored by its printed name, nothing linked: U235's Control Radiation is one of the NEW abilities this printing does not define; none is one production holds under a Skraypers name. The Usurper's one-off XLR-5 laser-resistant power armor, its forearm laser and sabre ride in his row's `weapons_and_equipment`, the two weapons as attacks. Worn armor is not stored as A.R. The Legion Typical Super-Powered Officer block (206) and the Usurper's three robots (206-208) are not in it. No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-adventure-npcs` | `~646-villains-unlimited-adventure-npcs.sql`: the adventures' 9 notable NPCs (Doctor Morrisey and The Protector 212, Chang Tsu 215, Gollock 215-217, Emilio the Mouse (Emilio Rodriguez) 221, Cindy, Dion and Mark the Psionic Zombies, one row each as each prints its own stat lines, and Little Tom 222) and no `stat_attacks`; none held by production (`catalog-diff --remote` 2026-12-19: every nearest name is a different person, Chiang Six included). Applied `--remote` before the merge. Folio 216 confirmed on a render of PDF page 217, which is art; no stat block of this batch is on the welded, glyph-corrupt or digit-substituted lists. Doctor Morrisey and The Protector are quick-stat outlines holding only the fields printed. The Talisman of the Dragon King (215) rides in Chang Tsu's `weapons_and_equipment`, because he holds it when the adventure opens. Psionic powers are in `psionics`. The Protector's major power is stored by its printed name, Negate Super Powers, nothing linked; production holds the Skraypers power as Negate Super Abilities. The Average S.W.A.T. Officer (212), the summoned dragon (215), the Temple of the Dragon King (217) and the scenario prose are not in it. No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-fabricators-weapons` | `~647-villains-unlimited-fabricators-weapons.sql`: the Fabricators catalogue's 15 weapons as 15 `gear` rows (VK-421 Vibro-Blade Claw Gloves, VK-431 Vibro-Sabre, VK-441 Vibro-Knife and FW-135 Neural Stun Dart Pistol 80-81; FW-120 Electranet Pistol, FW-220 Electranet Rifle, FW-220-A Electranet Bow and Arrow and FW-255 Plume Cannon 81-82; FW-168 Air Densifier Barrier Pistol, FW-170 Barrier Shield Wrist Band and FW-270 Orbiting Anti-Grav Jet Ball Lasers 82-83; FW 24 Mini-Laser Turrets, FWI 1000 Internal Laser Defense System, FW 61S and FW 62A Mini-Missile Launchers 83); none held by production (`catalog-diff --remote` 2026-12-19: 15 missing, every nearest a different item; `q.mjs --remote` 2026-12-19: the fifteen slugs free and no gear name starting FW or VK-4). Applied `--remote` before the merge. Per the 2026-12-18 ruling each row's `cost` is its printed monetary value and its `cost_note` carries the purchase level, the PRD plan and ammunition prices. The two missile launchers' printed launcher A.R. and S.D.C. (12/25, 15/50) ride in their descriptions, not `ar` and `sdc`, which regression reads as a weapon's own durability. Written as `~630-` and renumbered to `~647-`, `~630-` being taken on main. The vehicle systems, special equipment, armor and robots (83-88) are not in it. No differing figures recorded; no app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-fabricators-equipment` | `~648-villains-unlimited-fabricators-equipment.sql`: the Fabricators catalogue's vehicle systems, special equipment, body armor and small robots as 11 `gear` rows (FV 200 Vehicle Caltrop Dispenser 83-84; FV 220 Vehicle Smoke Screen Dispenser, FV 220 Vehicle Oil Slick Dispenser, FS-34 Stealth Boots and WS-12 High Velocity Mini Jet Pack 84; WS-12MC Mentally Controlled Mini Jet Pack 85; FA-70FF and FA-70 Ultra-Lite Flexi-Steel Body Armor, WS-53 Anti-Grav Surveillance Ball 86; WS-53A Mini-Spy Robot 86-87; FVR-12A Armored Virtual Reality Suit 87); none held by production (`catalog-diff --remote` 2026-12-19: 11 missing, every nearest a different item; a keyword sweep for jet packs, caltrops and the product codes found no same item). Applied `--remote` before the merge. Per the 2026-12-18 rulings each row's `cost` is its printed monetary value with the purchase level and PRD plan in `cost_note`, and the surveillance ball, mini-spy robot and control suit are gear while the FW-501WS Jet Cycle, FVR-12B Battle-Bot and FSR-200 Sentry Robot are left for the vehicles batch. The two armors are category `armor` with the catalogue's A.R. and S.D.C. The caltrop result table is not a row. Differing figures: the two FV 220 codes, and the armors' A.R. against the Fabricators NPC blocks (below). No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-tribunal-scret-gear` | `~649-villains-unlimited-tribunal-scret-gear.sql`: 12 `gear` rows, the Dark Tribunal's 5 items (DT Psionic Communicator, DT Translator, DT Anti-Gravity Flight Harness, DT Robes of Judgement, DT Power Gloves, 62) and 5 weapons (DT Ion Blaster, DT Laser Pistol, DT Laser Rifle (light), DT Pulse Laser Rifle (heavy), DT Particle Beam Rifle (heavy), 63), and the S.C.R.E.T. agency's two KLS exoskeletons (EX-7 Equalizer and EX-9 Super Exoskeleton, 45); none held by production (`catalog-diff --remote` 2026-12-19: 0 matched, 12 missing, each nearest another maker's item; a name search for Equalizer, EX-7, EX-9, Judgement and DT found nothing in gear or vehicles). Applied `--remote` before the merge. Folios confirmed on renders of cache p046 and p064. Per the 2026-12-18 rulings the Dark Tribunal rows carry a `DT ` prefix and `dt-` slug, and the worn exoskeletons and the Robes are category `armor`. The weapons' printed "not generally available" cost line rides in `cost_note` with `cost` NULL. The three armor rows keep their printed A.R. and S.D.C. in `ar` and `sdc`; their built-in weapons (the Robes' sickle and bolts, the exoskeletons' blasters, spikes and blades) ride in their descriptions with `damage` NULL, because regression reads dice in `damage` beside `sdc` as a weapon's damage taken for durability. The DT Hovercraft, the three S.C.R.E.T. vehicles (44-45) and the DT bionics note are not in it. Differing figures: the DT Particle Beam Rifle against the core book's (below). No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-vehicles-robots-a` | `~650-villains-unlimited-vehicles-robots-a.sql`: 7 `vehicles` rows with 32 `vehicle_locations` and 17 `vehicle_weapons` (Verne Corp. Dragoon Armored Personnel Carrier 44, Cyberworks Network Thunderclap Sonic Cannon Tank 44-45, AH-1G Huey Cobra (S.C.R.E.T.) 45, DT Hovercraft 62, FW-501WS Armored Jet Cycle 85, FVR-12B Virtual Reality Battle-Bot 87-88, FSR-200 Sentry Robot 88-89); none held by production (`catalog-diff --remote` 2026-12-19: every nearest a different machine; `q.mjs --remote` 2026-12-19: the seven slugs free and no vehicle name carrying Dragoon, Thunderclap, Hovercraft, Jet Cycle, Battle-Bot or Sentry Robot). Applied `--remote` before the merge. Per the 2026-12-18 rulings the machines with their own speed and weapons are `vehicles` rows, the two robots `vehicle_class` `robot`; the Fabricators rows carry the monetary value as `cost` and the purchase level and PRD plan in `cost_note`. Every figure is S.D.C. (`is_mega_damage` 0, the 49 Heroes Unlimited vehicles' convention). The modified Huey Cobra gets its own row because its printed figures differ from the held `ah-1g-huey-cobra` (below). The robots' attributes, combat bonuses and skill programs ride in their descriptions. Differing figures: the S.C.R.E.T. Huey Cobra against the core book's (below). No app gap filed |
| 2026-12-19 | `pal/data/villains-unlimited-vehicles-robots-b` | `~651-villains-unlimited-vehicles-robots-b.sql`: 4 `vehicles` rows with 31 `vehicle_locations` and 11 `vehicle_weapons` (the Masters of Speed Travelling Base 110-114, printed 112-113 art; the Usurper's Mark II Vanquisher Combat Robot 206-207, Mark I Destroyer Combat Robot prototype 207-208 and H.D. Android prototype 208-209); none held by production (`catalog-diff --remote` 2026-12-19: every nearest a different machine; a name search for Vanquisher, Destroyer, Android, Semi and Masters found only unrelated rows and the generic Semi-Truck (Cab only)). Applied `--remote` before the merge. Per the 2026-12-18 rulings all four are `vehicles` rows, the three machines `vehicle_class` `robot`; every figure is S.D.C. (`is_mega_damage` 0). The semi prints no single main body, so `mdc_main_body` is NULL and the cab and both trailers carry their S.D.C. as locations. The robots' attributes, attacks, combat bonuses and skill programs ride in their descriptions (filed as a finding in `BOOK-INGEST-AUDIT.md`). The home base (114-116), the Usurper's own XLR-5 power armor (in his NPC row) and the Legion officer block (206) are not in it. Differing figures: the Destroyer's and the Android's two kick figures and the Android's speed (below) |

### What remains

Nothing the extraction plan names. Every batch, 1 to 12, is in, and the
book is `imported` (2026-12-19). `source-coverage.mjs --remote` was not run.

**Not imported, by choice** (the reason for each is under *Extraction
plan*): the combat clarifications and optional damage rules (10-17); the
organisation creation rules (34-41); organisation lore, bases and floor
plans (the Byrne Building, the Masters of Speed's home base 114-116, the
Usurper's nation, the Temple of the Dragon King); the 9 generic blocks; the
15 super abilities the book names as new and this printing does not define;
the Toogarthian, DT-Alien, Zylik, Entity and Experiment Created Vampire as
creatures (no race block is printed for any of them); personal items inside
a villain's entry (they ride in the NPC row's `weapons_and_equipment`); the
three adventures' prose; the character sheet and the house ads.

**Choices taken** (Nate, 2026-12-18: every open ruling taken on its
recommendation):

- Ruling 1: the roster imported as `notable_npcs`, `system`
  `heroes-unlimited`; not taken, marking the book `excluded`.
- Ruling 2: the generic blocks left out; not taken, `creatures` rows.
- Ruling 3: heroes and anti-heroes imported with the villains; not taken,
  villains only.
- Ruling 4: an ability the book no longer defines is stored by its printed
  name and linked to nothing; where production holds it under a Skraypers
  name the ledger says so; not taken, stub `super_abilities` rows.
- Ruling 5: the Terror Triplets as one row; not taken, three rows.
- Ruling 6: Triple Threat as four rows naming each other; not taken, one.
- Ruling 7: a machine with its own speed and weapon systems is a `vehicles`
  row, a worn exoskeleton or body armor a `gear` row (production held no
  Heroes Unlimited exoskeleton or robot row to follow, and its 49 Heroes
  Unlimited vehicles were all class `vehicle`); not taken, every machine as
  a vehicle.
- Ruling 8: Fabricators prices as the monetary value in `cost` with the
  purchase level in `cost_note`; not taken, a NULL cost.
- Ruling 9: `published` stays 1992; not taken, 2005.
- A personal item printed inside a villain's entry rides in that NPC row's
  `weapons_and_equipment`; not taken, gear or vehicle rows for them.
- The Dark Tribunal's items carry a `DT ` prefix and `dt-` slug, so they
  cannot merge with the core book's rows of the same name.
- The per-batch choices (partial armor in `bonuses_note` not `ar`, figures
  stored as printed and noted, slugs renamed where taken) are in each
  ledger row above.

### Facts from the batches, for a later ruling

- **The Jury blocks cite 2nd Edition pages.** Overman, the Goddess, Black
  Sapphire and Space Warder send their bonuses to Heroes Unlimited 2nd Ed.
  pages (181, 233, 236, 240, 255, 284) and to Powers Unlimited One and Two;
  the catalog's core book is the Revised first edition, so those references
  are stored as printed and resolve against nothing held.
- **The Jury section starts on printed 25, not 26.** Robert Colling's
  heading is on printed 25 and his stat block on 26, so each row cites from
  the heading to the end of the block (Colling p.25-26 through Noble
  p.32-33).
- **Death Witch's block is incomplete as printed** (47). Her saves list a
  bonus vs psionic attack with no figure, and her stun range reads 17, 19
  or 20, skipping 18. Both are stored as printed in `bonuses_note`.
- **Big Gun's compound is printed two ways** (61). His heading and
  introduction put him in charge of security at the Vancouver compound; his
  Occupation line prints the California compound. `title` carries the
  heading, `occ` the Occupation line, and the description says so.
- **Jackhammer and Pinpoint share a printed real name** (89, 177). Both
  blocks print Jonathan Lewis. Jackhammer's row stores it as printed and
  says so in `bonuses_note`; Pinpoint's row (batch 6f) does the same,
  his name confirmed on a render.
- **Fabricators Inc.'s two armors print different figures** (71, 73). The
  Fabricator's FA-70FF is A.R. 14, S.D.C. 150; Lazaris' FA-70 is A.R. 15,
  S.D.C. 200. Each row keeps its own. The catalogue (86, batch 10b) prints
  the FA-70FF at A.R. 15, S.D.C. 150 and the FA-70 at A.R. 16, S.D.C. 200,
  so each NPC block's A.R. is one below its catalogue entry's; the gear
  rows keep the catalogue's figures and the NPC rows are unchanged.
- **The book prints two vehicle systems as FV 220** (84): the Smoke Screen
  Dispenser and the Oil Slick Dispenser, on a render as in the text. Both
  gear rows keep the printed code and say so in their descriptions.
- **The Dark Tribunal's heavy particle beam rifle is not the core book's**
  (63). Revised Heroes Unlimited p.209's Particle Beam Rifle, held as
  `particle-beam-rifle`, prints 1D6x10 or 2D8x10, a 10-blast payload,
  12 lbs and $800,000; this book prints 1D6x10+10, 20 blasts, 10 lbs and
  no price. The DT row keeps its own figures; the core row is unchanged.
- **The S.C.R.E.T. Huey Cobra is not the core book's** (45). Revised
  Heroes Unlimited p.225's AH-1G Huey Cobra, held as `ah-1g-huey-cobra`,
  prints no A.R., S.D.C. 400, 138mph and 8,404lbs; this book's modified
  machine prints A.R. 12, S.D.C. 500, 110mph cruising, 4.1 tons and a
  different armament. It is its own row, `ah-1g-huey-cobra-scret`; the core
  row is unchanged.
- **The Destroyer and the H.D. Android each print two kick figures**
  (208, 209). The Destroyer's damage list prints a 5D6 kick and its bonuses
  line a kick attack of 4D6; the Android's prints 3D6 and 4D6. Each row
  stores the damage list's figure and notes the other in its description.
- **The H.D. Android's speed is the Destroyer's** (208). It prints Spd 34
  as 22mph/36km, the conversion the Destroyer prints for Spd 33. Stored as
  printed and said so.
- **The Masters of Speed's semi prints no main body** (110-114). The cab
  and each trailer carry their own S.D.C., so the row's `mdc_main_body` is
  NULL and the three sit among its locations.
- **The FSR-200 block runs onto printed 89** (88-89), so the Sentry Robot
  cites p.88-89 and the Battle-Bot, whose block starts on 87, p.87-88.
- **The S.C.R.E.T. pages hold no gear before printed 45** (44-45). The
  brief's range 44-45 covers the agency's vehicles first; the two
  exoskeletons are both on 45.
- **Big Goobler's combat bonuses are printed twice, differently** (96). His
  combat skills line prints +2 to strike and +4 to damage; his attacks line
  totals +5 to strike, parry and dodge and +9 to damage. The row stores the
  attacks-line totals and notes the smaller figures in `bonuses_note`.
- **Debbie Lou's Super Power Category is printed Magic** (98), where the
  other four Micro Wizard blocks print Magic/Supernatural. Stored as printed.
- **Terlin pools are per level** (99). Hit points, S.D.C. and P.P.E. grow
  with level; the `creatures` row stores first-level figures and carries the
  per-level wording in `pools_note`.
- **Cheetah's height and weight do not convert** (102). Her block prints
  5 ft 8 in as 1.6 m and her weight as 58.5 m. The row keeps the height as
  printed and says so, and reads the weight as kg.
- **Whirligig's height does not convert either** (108). His block prints
  5 ft 8 in as 1.65 m; the row keeps it as printed and says so.
- **George Celski's and Spike's weights are printed in m** (117, 118):
  67.5 m and 6.8 m. Both rows read them as kg and say so.
- **Two blocks repeat another block's lines** (117-118). Celski's
  occupation line and most of his skill list repeat Cheetah's block nearly
  word for word; Spike's vehicle and body armor lines repeat Celski's. Both
  rows store them as printed and say so.
- **Circuit Board's electrical discharge range does not convert** (139-140).
  His block prints 12 ft as 2.6 m. The row keeps 12 ft and notes the
  printed metric figure in `weapons_and_equipment`.
- **Facade's surname is printed two ways** (150-151). The stat block prints
  Jack Nogano, the introduction Nagano. The row stores the stat block's and
  says so in `bonuses_note`.
- **Lethalis's introduction and stat block disagree** (164-165). The
  introduction credits him with energy absorption, which his super
  abilities line does not list; his weight prints 290 lbs as 85.5 kg. The
  row stores the stat block's powers and the weight as printed, and says
  both.
- **Ricky's Hit Points are printed 66** (165), the same figure as
  Lethalis's block, for a ten-year-old of P.E. 12 at level 2. Stored as
  printed and said so in `bonuses_note`.
- **Magna's weight is printed 300 lbs (135 kg)** (181), the same figure as
  her brother Magno's, for a woman of 5 ft 5 in. Stored as printed and said
  so in `bonuses_note`.
- **Larry Mindstone's combat bonuses repeat Stanley Livingstone's** (194,
  195-196). Different hand to hand training (Basic against Assassin), the
  same printed strike, parry, dodge, damage and roll figures. Stored as
  printed and said so in `bonuses_note`.
- **Tyrano-Rex's attacks per melee are printed two ways** (197). His block
  prints five (three from hand to hand, two from his powers); the combat
  line beside it prints four. The row stores five and notes four in
  `bonuses_note`.
- **The Usurper's nation is printed as a Super Network of 320 points** (205-206)
  whose listed purchases total 314. Stored as printed in his row's
  description.
- **The Usurper's country is placed two ways** (203-205). His occupation
  line names a South American country, his history a Central American one.
  The row stores both and says so in `bonuses_note`.
- **William B. Stone prints no experience level** (190-192), only skills
  at fourth level. His row's `level` is NULL.
- **Gollock prints no Super Power Category** (215-217). His temple is
  written as a Ninjas & Superspies style organization; his row's `race` is
  NULL.
- **Doctor Morrisey's Medical Doctor skill prints two figures** (212),
  98/91%. The row stores the first and says so in `skills_note`.
