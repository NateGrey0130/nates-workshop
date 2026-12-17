# Rifts Mercenaries — survey

**Status:** `imported` — everything the catalog has a shape for is in: the nine O.C.C.s (printed 19-29), the 39 notable NPCs of the seven companies (printed 41-93), 27 vehicles (printed 73 and 107-150), 15 gear rows (printed 102-106 and 124-125) and 4 creatures, the adventure's Guardian of the Caves and the Conqueror (printed 158-160) and the Lost One and dysasha races (printed 49-50 and 78-79), which was the last batch. What was not imported, and why, is under *What was not imported* below; the rulings taken are under *Rulings this import needs from Nate*. (2026-12-17)

**Rows citing this book:** classes 9, gear 15, vehicles 27, notable_npcs 39, creatures 4

Slug `mercenaries`. Cached 2026-12-16 from `Rifts- Mercenaries.pdf`, 162 PDF
pages, **scan (no text layer)**, OCR at 300 dpi, psm 3 (Tesseract). Copyright
1994; the copy scanned is the Second Printing, January 1995 (copyright page,
cache p004). The title page (cache p005) prints Rifts Mercenaries; the cover
text (cache p002) calls it a giant sourcebook of 160 pages.
Written by C.J. Carella, additional text and concepts by Kevin Siembieda.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

The slug is registered in `scripts/books.json` with `page_offset: 2` (it was
not when this survey was written). The manifest's
`printed_pages: 154` is a misread: the last folio the vote saw is 154 (cache
p156), but the Contents runs to 160 and cache p162 prints folio 160. Printed
folio F is cache `p<F+2>.txt` and `read-columns.py <F+2>`.

Checked by reading the printed folio at eighteen points. From a render:
cache p006, p007, p008 (Contents and Quick Find, print 4, 5, 6), p013 (11),
p022 (20), p031 and p032 (29, 30), p039, p040, p041 (37, 38, 39), p042 and
p043 (both 41), p044 and p045 (42, 43), p074 (72), p081 (79), p126 (124),
p133 (131), p137 (135), p139 and p140 (137, 138), p155 (153), p157 (155),
p160 (158), p162 (160). From the folio line in the cache text: p106 (104),
p109 (107), p121 (119), p129 (127), p132 (130), p144 (142), p156 (154).

**One defect in the PDF, not an offset region.** Printed page 40 is missing
from the scan, and printed 41 was scanned twice: cache p042 and p043 both
print folio 41 and hold the same page (p043 has the cleaner OCR). Every
other page sits at +2, so the constant offset sends printed 41 to p043 (a
correct copy) and nothing else moves. No `page_offset_exceptions` entry is
needed. Printed 40 would map to p042, which is printed 41: anything the
Contents puts on page 40 (the Mercenary Groups opener and the start of
DemonBusters, Inc.) is not in this copy. No stat block starts there.

- Cache p001 is the front cover, p002 the back-cover text (ISBN and price),
  p003 printed 1 (warning), p004 printed 2 (dedication, other titles,
  printing and copyright), p005 printed 3 (credits).
- Art-only pages: printed 20, 72, 137, 138 and 153 (cache p022, p074, p139,
  p140, p155; the OCR holds 0-4 characters). Mostly art: printed 11, 124,
  131 and 135 (cache p013, p126, p133, p137).

**OCR quality.** Median 5,014 characters per page over 162 cached pages.
Stat-block labels survive well enough to grep (Alignment, Attributes,
Experience Level, Psionic Powers, Model Type, M.D.C. by Location, Rate of
Fire, Black Market Cost), but with misspellings that defeat an exact match:
`Allgnment`, `Adiribute Requirements`, `Attribote`, `O.C.C. Bonas`, `Mone`
for None. Digits are unreliable everywhere: `S` for 5, `O`/`Q` for 0, `L`
for 1, `[` for I, and parentheses in place of zeros (`6()` for 60,
`@0),000)` for a price). Skill percentages in the O.C.C. lists come through
as garbage on most lines (`(+ [ORR]`, `(+ 590)`, `(+ IMAG)`). Read every
number off a render. No page's layout analysis failed outright: the low
counts are the art pages above, checked on a render. The manifest of a scan
carries no `welded_pages`, `corrupt_pages` or `substituted_digits`; curly
quotes survive in the cache and must be stripped before any SQL.

## The book's authority tables

| page | table | states |
|---|---|---|
| 4-6 | Contents | about 290 section titles with start pages, printed 7-160, in two columns per page; the cache has most titles but garbles many lines and page numbers, so it was read off a render (110 dpi, clean) |
| 6 | Quick Find Tables | 7 mercenary companies, 9 optional O.C.C.s, 3 optional R.C.C.s, 8 weapon manufacturers, each with a start page |
| 29 | Experience Tables | three 15-level ladders: Freelance Spy, Smuggler and Thief; Safecracker, Super-Spy and Forger; Special Forces Soldier, Master Assassin and Bounty Hunter. Read off a render; the cache scrambles the two-column layout |

The Quick Find is the most useful page: it is the book's own list of what
is offered to players (the nine O.C.C.s and three R.C.C.s, all marked
optional), and it names seven companies where the back cover says six
(Robot Control is the seventh). The Contents gives the order and the start
page of every NPC, vehicle and weapon, so the inventory below follows it.
Start pages are printed once (Contents) and agree with the Quick Find on
every entry both carry; the second reading is the stat block's own page.

No index; no second experience table; no spell or psionic list.

## Inventory

Counted by structure over all 162 cached pages, not by reading prose.

| section | printed pages | what is there |
|---|---|---|
| front matter | 1-6 | warning (1), dedication, printing and copyright (2), credits (3), Contents and Quick Find (4-6) |
| Author's note, Mercenaries, mercs in your campaign | 7-8 | fiction and lore |
| Designing player and NPC mercenary companies | 9-18 | a point-buy system: size and orientation, then features A-N (sponsorship, outfits, equipment, vehicles, weapons, communications, security, bases, intelligence, budget, alignment, crime, reputation, salary), each with point costs |
| New Mercenary O.C.C.s | 19-28 | 9 O.C.C. blocks (Attribute Requirements, O.C.C. Skills, Related and Secondary Skills, Standard Equipment, Money, Cybernetics) |
| Experience Tables | 29 | three ladders, levels 1-15 |
| New Pilot Skill | 30 | 1 skill, Pilot: Combat Pod |
| Designing a merc campaign, clients, havens, contracts, pay, assignments | 30-36 | rules prose; pay and contract figures in prose |
| Hot Spots on Rifts Earth, role-playing battles | 37-39 | lore |
| Mercenary Groups | 40-94 | 7 companies, 39 NPC stat blocks (table below); printed 40 is missing from this scan |
| New Equipment: Golden Age Weaponsmiths | 95-98 | retooling notes; 8 retrofitted pre-Rifts vehicle types as bullet lists (speed, M.D.C., price); a price list of extras |
| Northern Gun Weapons | 99-101 | 9 entries: 4 guns, hand grenades, plastique, mines, survival pack, NG-EX10 Gladius armor |
| Wellington Industries | 102-106 | 9 weapons and ammunition entries; land mines (the book says they are Northern Gun's); SAWS in light, medium and heavy |
| Iron Heart Armaments | 107-120 | 10 vehicles (4 ground, 3 air, 3 water); Iron Heart Torpedoes (mini, light, medium, heavy, depth charge) on 117 |
| Naruni Enterprises | 121-140 | 5 weapons, 1 armor, camouflage sheets, 4 personal force fields; 6 vehicles and drones; 5 robots, power armor and aircraft |
| Angrar Robotics | 141-142 | 2 (Mark II power armor, assault robot) |
| Chipwell Armaments | 143-145 | 3 power armors |
| New Coalition Vehicles | 146-150 | air-defense prose (146); 3 vehicles |
| Casualties of Peace (adventure) | 151-160 | scenario; random encounter table (155); 3 creature blocks (158-159) |

Marker counts behind the table: `Attribute Requirement` on 6 cache pages
(it is misread on the rest of the 9 O.C.C. blocks), `O.C.C. Skills` on 8;
`Experience Level` on 36 cache pages between p044 and p095 (37 lines, two
on p084; the other two of the 39 NPC blocks, Kratz on printed 56 and
Tinker Bell on 74, have no readable line in the cache), `Psionic Powers` on
32; `Model Type` on 24
pages and `M.D.C. by Location` on 15 (both partly lost to OCR); `Rate of
Fire` on 34 pages.

### The O.C.C.s (printed pages; XP ladder on 29)

| class | pages | ladder |
|---|---|---|
| Bounty Hunter | 19-21 | Special Forces, Master Assassin & Bounty Hunter |
| Forger | 21-22 | Safecracker, Super-Spy & Forger |
| Freelance Spy | 22-23 | Freelance Spy, Smuggler & Thief |
| Master Assassin | 23-24 | Special Forces, Master Assassin & Bounty Hunter |
| Safecracker | 24-25 | Safecracker, Super-Spy & Forger |
| Smuggler | 25-26 | Freelance Spy, Smuggler & Thief |
| Special Forces | 26-27 | Special Forces, Master Assassin & Bounty Hunter |
| Super-Spy | 27-28 | Safecracker, Super-Spy & Forger |
| Professional Thief | 28-29 | Freelance Spy, Smuggler & Thief |

The Special Forces O.C.C. is stated (printed 26) to be a non-Coalition
version of the Coalition Military Specialist. The back cover's count of new
O.C.C.s is garbled in the cache; the Quick Find lists nine.

### The optional R.C.C.s

All three are NPC stat blocks with the race's dice in parentheses beside
each figure, named optional R.C.C.s by the Quick Find:

- The Lost Ones R.C.C. - in the Dreamer's block (DemonBusters, 49-50).
- Uteni Alien R.C.C. - in Trader Joe's block (Robot Control, 74-75); the
  block lists which O.C.C.s a Uteni may take.
- Dysasha Demon R.C.C. - in General Ursus's block (Armageddon Unlimited,
  78-79), with a character-creation skill note.

None carries an O.C.C.-style skill list or experience table of its own.

### The companies and their NPCs (printed start page)

| company | pages | NPC blocks |
|---|---|---|
| DemonBusters, Inc. | 40-53 | 9: General Henry Smith 41, Cutter 42, Brother Lance 43, Lightdancer 44, Lady Arson 46, Zippo 47 (Fireteam Alpha), Delgardo (dragon hatchling) 48, The Dreamer 49, Lt. Paul Konrad 50 |
| Crow's Commandoes | 53-61 | 7: Lt. Damian Crow 53, Leila Martinez 54, Sgt. 1st Class Wilheim Kratz 55, Mr. Green (Tauton) 56, Sonya Schultz 57, Kinoshi 58, Curtis Roberts 59 |
| Braddock's Bad Boys | 61-66 | 4: Colonel Tiberius Braddock 61, Lt. Janet Braddock 62, Lt. Lars Richardson 63, Dawud al-Jahiz 65 |
| Robot Control | 67-76 | 6: Captain Lucia Chen 68, Arrak Chrome (D-bee cyborg) 69, Sgt. Luigi Grimaldi 71, Grunt the Giant 71 (with his power armor, the Pulverizer, 73), Tinker Bell Eowyna 73, Trader Joe (Uteni) 74 |
| Armageddon Unlimited | 77-83 | 5: General Ursus (dysasha) 78, Colonel N'iall (raksasha) 79, Urlik Blackhand (tattooed man) 80, Leon Pasquali (witch) 81, Sargon the Hunter 82 |
| Larsen's Brigade | 84-88 | 4: Colonel Marcus Larsen 84, Antonio Giordano (juicer) 86, Major Perrin (dog boy) 86, Ralph the Destroyer 87 |
| The Shadow Warriors | 89-94 | 4: Commander Grey 89, Captain Myriam 91, Soll-Thull (brodkil) 91, Anaconda (kittani) 92 |

Each company also has tactics, colours, other personnel, resources and
adventure ideas in prose. 39 blocks in all.

### Vehicles, robots and power armor (printed pages)

- Golden Age retrofits (97-98): M48A3 main battle tank, Bradleys, armored
  cars and light APCs, large trucks, small and medium trucks, automobiles
  and jeeps, motorcycles, aircraft. Bullet lists, not stat blocks.
- Northern Gun: NG-EX10 Gladius Light Exo-Skeleton Battle Armor (101).
- Iron Heart: Iron Hammer MBT 107, Iron Fist medium tank 109, Iron Bolt
  missile vehicle 110, Iron Maiden APC-10 111, Grey Falcon attack jet 113,
  AC-29 Air Castle bomber 114, Iron Eagle attack helicopter 116, Black Eel
  torpedo boat 117, Triton patrol boat 118, Sea King missile cruiser 120.
- Naruni: NE-010 Destructo-Drone 126, NE-020 Combat Drone 127, NE-030 Spy
  Drone 128, NE-300 OMAV Combat Pod 128-129, Carnivore Mark I light hover
  tank 130, Juggernaut heavy hover tank 132, Mecha-Knight medium powered
  armor 134, Death-Knight assault robot 137, Nomad scout robot 139,
  Crescent Moon delta-wing spaceplane 139, Boomerang attack aerodyne 140.
- Angrar: Mark II power armor 141, assault robot 142.
- Chipwell: CAI-50 Challenger 144, CAS-30 Assault Suit 145, CAI-100
  Warmonger 145.
- Coalition: CS Grinning Skull main battle tank 147, Mark IX missile
  launcher vehicle 148, Nightwing attack aircraft 149.
- Robot Control: the Pulverizer, Grunt's power armor (73).

### Weapons and gear (printed pages)

- Northern Gun (99-101): NG-56 light ion pistol, NG-E4 plasma ejector,
  NG-E12 heavy plasma ejector, NG-LG6 laser rifle and grenade launcher,
  hand grenades, plastique and other explosives, anti-personnel and
  anti-vehicle mines, NG-S2 basic survival pack.
- Wellington (102-106): MP-10 caseless pistol, MP-23A caseless SMG, WI-2E
  explosive rounds, WI-10 ramjet rounds, WI-20 heavy ramjet rounds, WI-23
  missile launcher, WI-GL4 revolving grenade launcher, WI-GL20 automatic
  grenade launcher, WI-40M super-heavy missile launcher, land mines, SAWS
  (light, medium, heavy).
- Iron Heart Torpedoes (117): four sizes and depth charges, each with a
  cost and damage.
- Naruni (122-126): NE-10 plasma cartridge rifle, NE-4 plasma cartridge
  pistol, NE-50 particle beam rifle, NE-200 plasma cartridge machinegun,
  NE-1000 Modified plasma ejector rifle, NE-C20 camouflage variable armor,
  camouflage sheets, force fields N-F12A, N-F20A, N-F40A, N-F50A.

Built-in weapon systems in the vehicle blocks ride in their vehicle.

### Zero of these, and how that was checked

- **Spells: 0.** `Duration` appears on 3 cache pages (p076, p127, p128),
  none a spell block; no spell section in the Contents. NPC magic is named
  from other books.
- **Psionic powers: 0.** Every `Psionic Powers` line is in an NPC block and
  names existing powers.
- **Skills: 1** (Pilot: Combat Pod, 30), already held (see the diff).
- **Bionics and cybernetics: 0 new.** The 14 pages with the word are O.C.C.
  Cybernetics lines and NPC descriptions; no bionics catalogue.
- **Creatures outside the adventure: 0.** The `Horror Factor` hits on
  printed 45-85 are all inside NPC blocks.

## Catalog diff

Run against **production** (`--remote`), 2026-12-16. No row in `gear`,
`vehicles`, `creatures` or `notable_npcs` has a `source_book` containing
Mercenaries (`q.mjs --remote`, four counts, all 0), and no class's
`source_book` frontmatter line names it. Entries files are in the session
scratchpad, not the repo.

### imported_classes (968 rows): 9 new, 1 collision, 1 held

`--table imported_classes` returns **matched 2, missing 10** for 12 entered
names (9 O.C.C.s and the 3 R.C.C. races).

| the book prints | the catalog holds | verdict |
|---|---|---|
| Bounty Hunter (19-21) | `bounty-hunter`, New West p.87-90 | a different, later class with the same name; ruling 1 |
| Special Forces (26-27) | `cs-special-forces`, Coalition War Campaign p.86-87 | a different class (this one is the non-CS version); new |
| Master Assassin, Professional Thief | `juicer-assassin`, `assassin` and `thief` (Palladium Fantasy), Gypsy thieves | not the same classes; new |
| Forger, Freelance Spy, Safecracker, Smuggler, Super-Spy | nearest are unrelated (Ranger, Freelancer, Rumbler) | new |
| Uteni Alien R.C.C. (74-75) | `uteni`, Anvil Galaxy p.50-51 | held; ruling 3 |
| Lost Ones, Dysasha | none (creature Raksasha is held; the dysasha is a cousin race, not the same) | ruling 3 |

### skills (525 rows): 0 new

`Pilot: Combat Pod` is reported missing; the catalog holds `Combat Pod`
(id 296, Rifts Skill List). False gap: same skill, the catalog's name.

### notable_npcs (1146 rows): 39 new

`--table notable_npcs` returns **matched 0, missing 39**. Every nearest
match is a different person (Trader Bob, Katherine Delgado, Rasputin the
Grey and the like); a surname LIKE query on 20 of the names found no
Mercenaries character held under another book.

### creatures (991 rows): 3 new, 3 by ruling

`--table creatures` returns **missing 6**: Guardian of the Caves, the Thing
at the End of the Tunnel and the Conqueror are new (158-159); Dysasha, Lost
One and Uteni have no creature row (ruling 3).

### vehicles (975 rows): 27 new, 4 held, 2 of 8 by ruling

`--table vehicles` returns **matched 0, missing 33** for 33 entered names.
Hand-checked with LIKE queries on every model name and family:

| the book prints | the catalog holds | verdict |
|---|---|---|
| NG-EX10 Gladius (101) | Gladius Light Power Armor, vehicle 650, Northern Gun Two p.99-100 | held (later reprint, renamed); ruling 4 |
| NE-010 Destructo-Drone, NE-020 Combat Drone, NE-030 Spy Drone (126-128) | gear 15451-15453, Naruni Wave Two p.88-90 | held as gear; ruling 4 |
| the other 8 Naruni machines | none (Naruni Wave Two's NE- vehicles are different models) | new |
| 10 Iron Heart, 2 Angrar, 3 Chipwell, 3 Coalition, the Pulverizer | none (Coalition Mark IX EPC 318 is a different vehicle) | 19 new |
| M48A3, Bradleys (Golden Age) | none (Neo-Bradley 291 is South America 2's) | ruling 5 |

### gear (5755 rows): about 20 new, 19 held

`--table gear` returns **matched 11, missing 22** for 33 entered names.
The 11 matches are held reprints: NG-56, NG-E4, NG-E12, NG-LG6, NG
Anti-Personnel Mine and NG-S2 (Northern Gun One p.193-216 and Two
p.251-252); NE-4, NE-10, NE-50, NE-200 and N-F12A (Phase World p.117-121).

| the book prints | the catalog holds | verdict |
|---|---|---|
| NG Hand Grenades, NG Plastique, NG Anti-Vehicle Mines | NG fragmentation/HE/plasma grenades, NG 2/4/6 M.D. Plastique, NG light/medium/heavy anti-vehicle mines (Northern Gun One p.213, 216) | held |
| N-F20A, N-F40A, N-F50A force fields | N-20A, N-40A, N-50A (Phase World p.121-122) | held; the catalog drops the F |
| NG-EX10 Gladius | vehicle 650 | held, as a vehicle |
| Iron Heart Torpedoes (117) | Torpedo, Mini/Light/Medium/Heavy, Underseas p.117 | not compared; ruling 6 |
| 9 Wellington entries and SAWS x3 | nearest are the Juicer Uprising WI- weapons (other models) | 12 new |
| Wellington Land Mines | the book makes them Northern Gun's mines | no row |
| NE-1000 Modified, NE-C20, camouflage sheets | none | 3 new |

spells and psionic_powers were not diffed: the book defines none.

## Extraction plan

Phase 4 costs money; everything above was free. One batch is one PR. Read
every number off a render: the cache is a scan and its digits are wrong on
every stat page.

1. **O.C.C.s, part one: 5 classes** (Bounty Hunter, Forger, Freelance Spy,
   Master Assassin, Safecracker), printed 19-25 and the XP ladders on 29;
   cache p021-p027, p031. `class-import`. Bounty Hunter's id per ruling 1.
   Skill-list percentages from a render of every page.
2. **O.C.C.s, part two: 4 classes** (Smuggler, Special Forces, Super-Spy,
   Professional Thief), printed 25-29; cache p027-p031. `class-import`.
   Combat Pod is held; cite it, do not add it.
3. **DemonBusters NPCs: 9 notable_npcs**, printed 41-51; cache p043-p053
   (use p043, not p042). `bestiary-sql.mjs`.
4. **Crow's Commandoes NPCs: 7 notable_npcs**, printed 53-60; cache
   p055-p062. `bestiary-sql.mjs`. Kratz's experience line (printed 56) from
   a render.
5. **Braddock's Bad Boys and Robot Control NPCs: 10 notable_npcs**, printed
   61-76; cache p063-p078. `bestiary-sql.mjs`.
6. **Armageddon Unlimited and Larsen's Brigade NPCs: 9 notable_npcs**,
   printed 77-88; cache p079-p090. `bestiary-sql.mjs`.
7. **Shadow Warriors NPCs and the adventure creatures: 4 notable_npcs and 3
   creatures** (plus Dysasha and Lost One race rows if ruling 3 goes that
   way), printed 89-94 and 158-159 (and 49-50, 78-79); cache p091-p096,
   p160-p161. `bestiary-sql.mjs`.
8. **Iron Heart vehicles: 10 vehicles**, printed 107-120; cache p109-p122.
   `vessel-sql.mjs` with locations and weapon systems.
9. **Naruni vehicles and robots: 8 vehicles** (OMAV, Carnivore, Juggernaut,
   Mecha-Knight, Death-Knight, Nomad, Crescent Moon, Boomerang), printed
   128-140; cache p130-p142. `vessel-sql.mjs`. Cache p139 and p140 are art.
10. **Angrar, Chipwell, Coalition and the Pulverizer: 9 vehicles**, printed
    73 and 141-150; cache p075, p143-p152. `vessel-sql.mjs`.
11. **Wellington, Naruni and Iron Heart gear: about 20 gear rows** (12
    Wellington incl. SAWS x3, NE-1000, NE-C20, camouflage sheets, and the 5
    torpedo rows only if ruling 6 says so), printed 102-106, 117, 124-125;
    cache p104-p108, p119, p126-p127. `rows-sql.mjs`.
12. **Golden Age retrofits, 8 vehicles**, only if ruling 5 takes them;
    printed 97-98, cache p099-p100. `vessel-sql.mjs` (speed, main-body
    M.D.C. and price only).

What is deliberately left, with the reason for each:

- Mercenary company design rules (9-18) - a point-buy system; no table in
  the schema holds it.
- Merc campaign, contracts, pay and assignments (30-36), Hot Spots (37-39) -
  rules prose and lore.
- Company histories, tactics, colours, other personnel and adventure ideas -
  prose with no stat block.
- Casualties of Peace scenario and its random encounter table (151-160,
  table on 155) - adventure; no table holds a random table.
- Coalition Air Defense Systems (146) - prose, no stat block.
- Golden Age retooling notes and the extras price list (96, 98) - upgrade
  prices for any vehicle, not items.
- Wellington Land Mines (106) - the book points to Northern Gun's.
- Held reprints: the 8 Northern Gun entries, the Gladius, the 4 Naruni guns
  and 4 force fields, the 3 Naruni drones, Combat Pod, the Uteni.
- Printed page 40 - not in this scan.

## Rulings this import needs from Nate

1. **Bounty Hunter.** Recommended: import this book's O.C.C. under its own
   id (for example `bounty-hunter-merc`) and a name that tells it from New
   West's, because the two are different classes. Not taken: treat the held
   New West `bounty-hunter` as this one and skip it.
2. **Merc Ops overlap.** `merc-ops` is cached and unregistered (a sibling
   survey). Recommended: settle which book the O.C.C.s cite after that
   survey says whether it reprints them, before batch 1. Not taken: import
   from this book now and reconcile later.
3. **Optional R.C.C.s (Lost Ones, Dysasha; Uteni held).** Recommended: NPC
   rows for the Dreamer and Ursus, plus creature rows for the two races,
   leaving the held `uteni` class as it is. Not taken: R.C.C. classes built
   from blocks that carry no skill list or experience table.
4. **Held reprints** (Northern Gun gear, the Gladius, Naruni guns, force
   fields, drones). Recommended: keep the held rows, add no second row, and
   have batches 9-11 list any figure that differs for a later ruling. Not
   taken: new rows citing this book beside them.
5. **Golden Age retrofits** (8 vehicle types). Recommended: leave them; they
   carry only speed, main-body M.D.C. and price. Not taken: 8 thin vehicle
   rows (batch 12).
6. **Iron Heart Torpedoes.** Recommended: compare with the four Underseas
   torpedo rows on a render; if the figures agree, no new rows. Not taken:
   five rows named Iron Heart regardless.

### How each ruling was taken

Nate, 2026-12-16: take the recommended option on every ruling.

1. Bounty Hunter: taken as recommended. This book's O.C.C. is its own class,
   `bounty-hunter-merc`, beside New West's held `bounty-hunter`.
2. Merc Ops overlap: the O.C.C.s cite this book; nothing was reconciled with
   Merc Ops in this import.
3. Optional R.C.C.s: taken as recommended. The Dreamer and General Ursus are
   notable NPC rows with their own figures; the Lost One and the dysasha are
   creature rows built from the dice in parentheses (the Lost One playable,
   the dysasha not, as the book suggests it only as a villain); the Uteni
   gets no row and the held `uteni` class stands. Not taken: R.C.C. classes.
4. Held reprints: taken as recommended. No second row; the differing figures
   are listed under the Ledger.
5. Golden Age retrofits: taken as recommended. No rows.
6. Iron Heart torpedoes: taken as recommended. They agree with the Underseas
   rows, so no rows.
7. The Thing at the End of the Tunnel (planner's ruling, 2026-12-16, as the
   survey gave none): a row only with a full stat block. It has none of its
   own: it is the Conqueror's astral projection (300 S.D.C.), so it is prose
   in the Conqueror's `pools_note`. Not taken: a thin row.

## What was not imported

- The mercenary company design rules (printed 9-18).
- The campaign, client, contract, pay and assignment prose (30-39),
  including Hot Spots.
- The company histories, tactics, colours, other personnel and adventure
  ideas.
- The Casualties of Peace scenario (151-160) and its random encounter table
  (155).
- Coalition Air Defense Systems prose (146).
- The Golden Age retrofits and the extras price list (96-98), by ruling 5.
- Wellington Land Mines (106): the book makes them Northern Gun's.
- The held reprints (the Northern Gun entries, the Gladius, the Naruni guns,
  force fields and drones, Combat Pod, the Iron Heart torpedoes), by rulings
  4 and 6.
- The three optional R.C.C.s as classes, by ruling 3.
- Printed page 40: not in this scan.

## What the schema may not express

- A mercenary company as a built object (point-buy features, 9-18): not
  filed; no row was wanted.
- A random encounter table (155): not filed; the scenario is not imported.
- A racial template printed as dice beside one NPC's figures (the three
  optional R.C.C.s): held as creature rows by ruling 3, so not filed.
- A creature pool that grows with experience level: filed as
  `BOOK-INGEST-AUDIT.md` F169 (the Lost One's I.S.P.).

## Not verified

- No stat figure was read: the survey located blocks and counted them.
  Start pages come from the Contents (render); end pages from where the
  next heading falls.
- Whether Merc Ops or any other later book reprints the nine O.C.C.s.
- (Answered since by batch 11: the held Naruni, Northern Gun and Gladius
  rows and the Underseas torpedoes are compared under the Ledger.)
- (Answered since by the creature batch: the Thing at the End of the Tunnel
  (158) has no stat block of its own; it is the Conqueror's astral form.)
- What printed page 40 held beyond the Contents' two headings.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-16 | `pal/docs/mercenaries-and-three-more-surveys` | cache built (162 pp, scan), survey written, offset verified |
| 2026-12-16 | `pal/data/mercenaries-wellington` | batch 11, Wellington part: 12 gear rows (`~562-mercenaries-wellington.sql`): MP-10 pistol, MP-23A SMG, WI-2E, WI-10 and WI-20 rounds, WI-23, WI-GL4, WI-GL20, WI-40M, Light, Medium and Heavy SAWS; every figure read off a 200 dpi render. Applied `--remote` before the merge. No land-mine row (the book makes them Northern Gun's); the WI-15 and WI-20 lasers get no row (restatements of the NG-33 and NG-L5). The WI-GL21 rifle model rides in the WI-GL20 row. |
| 2026-12-16 | `pal/data/mercenaries-naruni-gear` | batch 11, Naruni and Iron Heart part: 3 gear rows (`~563-mercenaries-naruni-gear.sql`): NE-1000 Modified Plasma Ejector Rifle (124), NE-C20 Camouflage Variable Armor (124-125), Naruni Camouflage Sheets (125); figures off renders. Applied `--remote` before the merge. The Iron Heart torpedoes and depth charge (117) agree with the held rows and get none (ruling 6); the NE-4, NE-10, NE-50, NE-200 and the four force fields are held reprints (ruling 4), compared below. |
| 2026-12-16 | `pal/data/mercenaries-iron-heart-ground` | batch 8, ground part: 4 vehicles (`~564-mercenaries-iron-heart-ground.sql`): Iron Hammer Main Battle Tank (107-109), Iron Fist Medium Tank (109-110), Iron Bolt Missile Vehicle (110-111), Iron Maiden APC-10 (111-112), with 32 locations and 17 weapon entries; every figure read off renders. None was held by any book in production (`catalog-diff --remote`). Applied `--remote` before the merge. Book-internal oddities are listed below. |
| 2026-12-16 | `pal/data/mercenaries-iron-heart-air` | batch 8, air part: 3 vehicles (`~565-mercenaries-iron-heart-air.sql`): Grey Falcon Attack Jet (113-114), AC-29 Air Castle Bomber (114-116), Iron Eagle Attack Helicopter (116-117), with 25 locations and 12 weapon entries; every figure read off renders. None was held by any book in production (`catalog-diff --remote`). The Iron Trident (the Iron Eagle's nautical version) has no stats of its own and is described in the Iron Eagle's row. Applied `--remote` before the merge. Book-internal oddities are listed below. |
| 2026-12-16 | `pal/data/mercenaries-iron-heart-sea` | batch 8, water part: 3 vehicles (`~566-mercenaries-iron-heart-sea.sql`): Black Eel Torpedo Boat (117-118), Triton Patrol Boat (118-119), Sea King Missile Cruiser (120-121), with 20 locations and 13 weapon entries; every figure read off renders. None was held by any book in production (`catalog-diff --remote`). The Sea King's stat block runs onto printed 121; its Iron Trident helicopters point at the Iron Eagle row. Applied `--remote` before the merge. Book-internal oddities are listed below. |
| 2026-12-17 | `pal/data/mercenaries-naruni-vehicles-a` | batch 9, part one: 3 vehicles (`~567-mercenaries-naruni-vehicles-a.sql`): NE-300 OMAV Combat Pod (128-130), Carnivore Mark I Light Hover Tank (130-131), Juggernaut Heavy Hover Tank (132-134), with 23 locations and 12 weapon entries; every figure read off 200 dpi renders. None was held by any book in production (`catalog-diff --remote` over 985 vehicles). The Juggernaut's optional force field is its weapon system 7 as printed, with no damage, and also an M.D.C. location. Applied `--remote` before the merge. The three held Naruni drones (printed 126-128) are compared below. |
| 2026-12-17 | `pal/data/mercenaries-naruni-vehicles-b` | batch 9, part two: 5 vehicles (`~568-mercenaries-naruni-vehicles-b.sql`): Mecha-Knight Medium Powered Armor (134-135), Death-Knight Assault Robot (136), Nomad Scout Robot (139), Crescent Moon Delta-Wing Spaceplane (139-140), Boomerang Attack Aerodyne (140), with 45 locations and 20 weapon entries; every figure read off renders. None was held by any book in production (`catalog-diff --remote`). Applied `--remote` before the merge. No app gap was found in this batch. Book-internal oddities are listed below. |
| 2026-12-17 | `pal/data/mercenaries-angrar-chipwell` | batch 10, Angrar and Chipwell part: 5 vehicles (`~569-mercenaries-angrar-chipwell.sql`): Angrar Mark II Power Armor (141-142), Angrar Assault Robot (142-143), CAI-50 Challenger Light Combat Armor (144), Chipwell Assault Suit CAS-30 (145), CAI-100 Warmonger Combat Suit (145-146), with 28 locations and 13 weapon entries; every figure read off renders. None was held by any book in production (`catalog-diff --remote`, and a name/slug search for Angrar, Chipwell, Warmonger, Challenger and CAI-). Applied `--remote` before the merge. No app gap was found in this batch: the Angrar machines' regeneration and demonic traits are carried in the row descriptions. Book-internal oddities are listed below. |
| 2026-12-17 | `pal/data/mercenaries-coalition-pulverizer` | batch 10, Coalition part and the Pulverizer: 4 vehicles (`~570-mercenaries-coalition-pulverizer.sql`): CS Grinning Skull Main Battle Tank (147-148), Coalition Mark IX Missile Launcher Vehicle (148-149), Coalition Nightwing Attack Aircraft (149-150), Pulverizer Power Armor (73), with 32 locations and 15 weapon entries; every figure read off renders, and the stats are printed once, so no figure differs. None was held by any book in production (a `--remote` name/slug search for Grinning Skull, Mark IX, Nightwing and Pulverizer found only the Coalition Mark IX EPC from Coalition War Campaign, a different vehicle, which the Mark IX row names). Applied `--remote` before the merge. No app gap was found in this batch. Book-internal oddities are listed below. |
| 2026-12-17 | `pal/data/mercenaries-occs-a` | O.C.C. batch, part one: 3 classes (`add-bounty-hunter-merc-class.sql`, `add-forger-class.sql`, `add-freelance-spy-class.sql`): Bounty Hunter (Mercenaries) (19-21, its own class `bounty-hunter-merc` beside New West's held `bounty-hunter`, per the ruling), Forger (21-22), Freelance Spy (22-23); every figure read off 200 dpi renders, each draft `class-check --remote` ready, ladders from printed 29. Applied `--remote` before the merge. The stats are printed once, so no figure differs. No app gap was found in this batch: money beyond coin, equipment, the Forger's per-document Forgery modifiers and cybernetics are carried as prose in each class's GM Notes. |
| 2026-12-17 | `pal/data/mercenaries-occs-b` | O.C.C. batch, part two: 3 classes (`add-master-assassin-class.sql`, `add-safecracker-class.sql`, `add-smuggler-class.sql`): Master Assassin (23-24, men-of-arms), Safecracker (24-25), Smuggler (25-26); every figure read off renders, each draft `class-check --remote` ready, ladders from printed 29 and equal to the ones part one shipped. None was held by any book in production (`catalog-diff --remote`: nearest Juicer Assassin, CAF Trooper and Rumbler, different classes). Applied `--remote` before the merge. The stats are printed once, so no figure differs. No app gap was found in this batch: the Smuggler's conditional +1 initiative is a special ability, the Safecracker's Wilderness Survival is offered through a Wilderness entry restricted to that skill, and money beyond coin, equipment and cybernetics are prose in each class's GM Notes. |
| 2026-12-17 | `pal/data/mercenaries-occs-c` | O.C.C. batch, part three: 3 classes (`add-special-forces-class.sql`, `add-super-spy-class.sql`, `add-professional-thief-class.sql`): Special Forces (26-27, men-of-arms, its own class `special-forces` beside the Coalition's held `cs-special-forces`, which is untouched), Super-Spy (27-28), Professional Thief (28-29); every figure read off 220 dpi renders, each draft `class-check --remote` ready, ladders from printed 29 and equal to the ones parts one and two shipped. None was held by any book in production (`catalog-diff --remote`: nearest CS Special Forces, Cyber-Doc and Professional Gambler, different classes). Applied `--remote` before the merge. The stats are printed once, so no figure differs; the OCR cache misreads the Special Forces' P.S. requirement as 20 and its related-skill count as 2, where the render prints 10 and 12. No app gap was found in this batch: the Super-Spy's Special Powers is a pick-one ability group whose magic and psionic options carry their own blocks, its D-bee and super power option and its frozen magic O.C.C. alternative are prose in that option, and money beyond coin, equipment, weapons and cybernetics are prose in each class's GM Notes. |
| 2026-12-17 | `pal/data/mercenaries-demonbusters-a` | NPC batch, DemonBusters, Inc. part one: 5 notable NPCs and 2 attacks (`~571-mercenaries-demonbusters-a.sql`): General Henry Smith (41-42), Cutter (42-43), Brother Lance (43-44), Lightdancer (44-45), Lady Arson (46-47, her stat block runs onto printed 47); every figure read off page renders of the scan, cache p043-p049, with cache p042 (a second, worse copy of printed 41) not used. None was held by any book in production (`catalog-diff --remote` over 1146 notable NPCs, names and slugs). Applied `--remote` before the merge. The stats are printed once, so no figure differs. Restated gear from other books (TX-5, Wilk's 457, JA-11, Crusader and Bushman armor) is prose in the rows, not new catalog rows. No app gap was found in this batch: saving-throw bonuses are prose in `bonuses_note`, the shape every notable NPC uses, and Brother Lance's race is not printed, so it is stored empty. |
| 2026-12-17 | `pal/data/mercenaries-demonbusters-b` | NPC batch, DemonBusters, Inc. part two: 4 notable NPCs and 3 attacks (`~572-mercenaries-demonbusters-b.sql`): Zippo (47-48), Delgardo (48-49), The Dreamer (49-50), Lieutenant Paul Konrad (50-51); every figure read off page renders of the scan, cache p049-p053. None was held by any book in production (`catalog-diff --remote` over 1151 notable NPCs, names and slugs; the nearest, Wydras the Dreamer, Zipit and The Dweller, are other characters). Applied `--remote` before the merge. The stats are printed once, so no figure differs. The Dreamer's row stores her own figures only; the Lost Ones' dice printed beside them in parentheses belong to the race, a later creature row. Restated gear from other books (NG-E4, Bushman, NE-4P, NE-10, Gladiator, C-14) is prose in the rows, not new catalog rows. No app gap was found in this batch: saving-throw bonuses are prose in `bonuses_note`, and the hit points and S.D.C. the book does not print for Zippo and The Dreamer (both mega-damage beings), and Delgardo's age, height and weight, are stored empty. |
| 2026-12-17 | `pal/data/mercenaries-crows-commandoes` | NPC batch, Crow's Commandoes: 7 notable NPCs and 9 attacks (`~573-mercenaries-crows-commandoes.sql`): Lieutenant Damian Crow (53-54), Leila Martinez (54-55), Sgt. 1st Class Wilheim Kratz (55-56), Mr. Green (56-57), Sonya Schultz (57-58), Kinoshi (58-59), Curtis Roberts (59-60); every figure read off page renders of the scan, cache p055-p062, including Kratz's experience level (8th level Special Forces Soldier on the render of printed 56), which the cache cannot read. None was held by any book in production (`catalog-diff --remote` over 1155 notable NPCs, names and slugs; the nearest, Lord Andros, Liila Alret, Mrrlyn, Kirgi, King Spuntz, Cerberus and Orion Greenfeld, are other characters). Applied `--remote` before the merge. The stats are printed once, so no figure differs. Restated gear from other books (Wilk's, Northern Gun, Naruni, Explorer, Bushman, Urban Warrior and Crusader armor) is prose in the rows, not new catalog rows. No app gap was found in this batch: saving-throw bonuses are prose in `bonuses_note`, shape-changing (Leila, Mr. Green, Sonya) is prose in `natural_abilities`, and the hit points and S.D.C. the book does not print for Mr. Green and Kinoshi (mega-damage beings), Leila's S.D.C. and Curtis Roberts's age are stored empty; Mr. Green's literacy figure is unclear in print and left in `skills_note`. |
| 2026-12-17 | `pal/data/mercenaries-braddocks-bad-boys` | NPC batch, Braddock's Bad Boys: 4 notable NPCs and 0 attacks (`~574-mercenaries-braddocks-bad-boys.sql`): Colonel Tiberius Braddock (61-62), Lieutenant Janet Braddock (62-63), Lieutenant Lars Richardson (63-65), Dawud al-Jahiz (65-66); every figure read off page renders of the scan, cache p063-p068, which correct the cache's misreadings (among them Braddock's P.P. 15 and S.D.C. 54, Janet's P.E. 15 and Lars's 9th level). None was held by any book in production (`catalog-diff --remote` over 1162 notable NPCs, names and slugs; re-checked by name and slug `--remote` before the apply; the nearest, Colonel William Wilding, The Rock, Sylvain Richard, Abdul-Ra and Tiberius Kent, are other characters). Applied `--remote` before the merge. The stats are printed once, so no figure differs. Restated gear from other books (Coalition, Kittani, Wilk's, Phoenix Empire, Triax, SAMAS) is prose in the rows, not new catalog rows. No app gap was found in this batch: saving-throw bonuses are prose in `bonuses_note`, Lars's minor psionics are prose in `psionics` beside his I.S.P., and Braddock's P.P.E., which the book does not print, is stored empty. |
| 2026-12-17 | `pal/data/mercenaries-robot-control` | NPC batch, Robot Control: 6 notable NPCs and 0 attacks (`~575-mercenaries-robot-control.sql`): Captain Lucia Chen (68-69), Arrak Chrome (69-71), Sgt. Luigi Grimaldi (71), Grunt the Giant (71-73), Tinker Bell Eowyna (73-74), Trader Joe (74-75); every figure read off page renders of the scan, cache p070-p077, including Eowyna's experience level (3rd level Silver Bell Faerie on the render), which the cache cannot read. None was held by any book in production (`catalog-diff --remote` over 1166 notable NPCs, names, real names and slugs; the nearest, Grint, Trader Bob, Captain Lee Carter and Pien Cheng, are other characters). Applied `--remote` before the merge. The stats are printed once, so no figure differs. Trader Joe's row stores his own figures; the Uteni race averages his block prints in parentheses are not stored, and the held `uteni` class stands (ruling). The Pulverizer is named in Grunt's equipment prose only (its vehicle row shipped with batch 10). Restated gear from other books (Naruni, Wilk's, Northern Gun) is prose in the rows, not new catalog rows. No app gap was found in this batch: saving-throw bonuses and printed combat damage are prose in `bonuses_note`, Arrak Chrome's and Trader Joe's minor psionics are prose in `psionics` beside their I.S.P., Uteni shape-changing is prose in `natural_abilities`, and the hit points and S.D.C. the book does not print for the mega-damage Arrak Chrome, Grunt and Eowyna, and Trader Joe's skills, are stored empty. |
| 2026-12-17 | `pal/data/mercenaries-armageddon-unlimited` | NPC batch, Armageddon Unlimited: 5 notable NPCs and 0 attacks (`~576-mercenaries-armageddon-unlimited.sql`): General Ursus (78-79), Colonel N'iall (79-80), Urlik Blackhand (80-81), Leon Pasquali (81-82), Sargon the Hunter (82-83); every figure read off page renders of the scan, cache p080-p085. None was held by any book in production (`catalog-diff --remote` over 1172 notable NPCs, names, real names and slugs; re-checked by name and slug `--remote` before the apply; the nearest, General Cabot, Ren the Hunter and Deggh Courlik, are other characters). Applied `--remote` before the merge. The stats are printed once, so no figure differs. General Ursus is an NPC row (ruling) and stores his own figures; the dysasha dice his block prints in parentheses are not stored, and the Dysasha race is a later creature row. Restated gear from other books (Dead Boy armor, Naruni, Kittani and Coalition weapons) is prose in the rows, not new catalog rows. No app gap was found in this batch: saving-throw bonuses and printed combat damage are prose in `bonuses_note`, Colonel N'iall's save vs magic bonus, printed with no figure, is not stored, and the hit points and S.D.C. the book does not print for the mega-damage Ursus, N'iall, Blackhand and Pasquali, and Sargon's age, height and weight, are stored empty. |
| 2026-12-17 | `pal/data/mercenaries-larsens-brigade` | NPC batch, Larsen's Brigade: 4 notable NPCs and 0 attacks (`~577-mercenaries-larsens-brigade.sql`): Colonel Marcus Larsen (84-85), Antonio Giordano (86), Major Perrin (86-87), Ralph the Destroyer (87-88); every figure read off page renders of the scan, cache p086-p090. Each stat block has one owner; printed 84 carries none. None was held by any book in production (`catalog-diff --remote` over 1177 notable NPCs, names, real names and slugs; the nearest, Colonel Buck Murphy, Artimus Gordon and Mii-Tar the Destroyer, and the two Ralphs production holds, are other characters). Applied `--remote` before the merge. The stats are printed once, so no figure differs. Larsen's section heading prints Marcus and his full name line Vincent: the row takes Marcus as its name and Vincent as `real_name`. Restated gear from other books (Coalition weapons and Dead Boy armor, SAMAS, Wilk's, Naruni, Northern Gun, Kittani) is prose in the rows, not new catalog rows. No app gap was found in this batch: saving-throw bonuses and printed combat damage are prose in `bonuses_note`, Major Perrin's Dog Boy psionics are prose in `psionics` with no I.S.P. printed, Ralph's Holy Terror powers and spells are prose in `natural_abilities` and `magic`, and Perrin's full name and age and Ralph's P.E., hit points and S.D.C. (he has 900 M.D.C.), which the book does not print, are stored empty. |
| 2026-12-17 | `pal/data/mercenaries-shadow-warriors` | NPC batch, the Shadow Warriors: 4 notable NPCs and 0 attacks (`~578-mercenaries-shadow-warriors.sql`): Commander Grey (89-91), Captain Myriam (91), Soll-Thull (91-92), Anaconda (92-93); every figure read off page renders of the scan, cache p091-p095, which correct the cache on Grey's force field (60 M.D.C.), Myriam's Spd. (30) and Anaconda's surname (Kzsmer). Each stat block has one owner; printed 94 holds adventure ideas only. None was held by any book in production (`catalog-diff --remote` over 1181 notable NPCs, names, real names and slugs; re-checked by name, real name and slug `--remote` before the apply; the nearest, Commander Orgizeg, Captain Daring, Xolotl and Skanda, are other characters). Applied `--remote` before the merge, which brings production to 1185 notable NPCs. The stats are printed once, so no figure differs. Restated gear from other books (Northern Gun, Kittani, Splugorth, Wilk's, Naruni) is prose in the rows, not new catalog rows. No app gap was found in this batch: saving-throw bonuses and printed combat damage are prose in `bonuses_note`, Grey's bio-wizard parts and microbes are prose in `natural_abilities`, Myriam's and Anaconda's psionics are prose in `psionics` beside their I.S.P., Myriam's combat skill, printed as special, is prose, and the hit points and S.D.C. the book does not print for the mega-damage Grey and Soll-Thull are stored empty. |
| 2026-12-17 | `pal/data/mercenaries-creatures` | the last batch, creatures: 4 creature rows and 14 attacks (`~579-mercenaries-creatures.sql`): the Guardian of the Caves (158-159) and the Conqueror (159-160) from the Casualties of Peace adventure, and the Lost One (49-50, playable) and the dysasha (78-79) races, their dice read from the parentheses in The Dreamer's and General Ursus's blocks (ruling 3); every figure read off page renders of the scan, cache p051-p052, p080-p081 and p160-p162, which correct the cache on the Guardian's Horror Factor (15), the Conqueror's P.S. 52, M.D.C. 100,000 and size (300 ft), and the dysasha's M.D.C. dice (1D6x1000+500). None was held by any book in production (`catalog-diff --remote` over 991 creatures; the nearest, Raksasha and Thin One, are other races). The Thing at the End of the Tunnel gets no row: it is the Conqueror's astral projection, prose in the Conqueror's `pools_note`. The Dreamer's and Ursus's NPC rows are untouched. Applied `--remote` before the merge. The stats are printed once, so no figure differs. One app gap: the Lost One's I.S.P. grows 3D6 per level and a creature pool has no level term, so the row holds the level-one formula (F169). This completes the import. |

### Held reprints whose figures differ (for a later ruling)

Read off renders of printed 99-102 during the Wellington batch, against the
production rows. Production wins (ruling 4); nothing here changes them.

- NG-56 Light Ion Pistol: this book 5,000 credits; production cost 10,000
  (list price, with 5,000 as the usual sale price in `cost_note`).
- NG-E4 Plasma Ejector: this book adds 70 shots with a power pack (20 lbs /
  9 kg, regenerates 4 blasts per hour, 80,000 credits); production's payload
  lists the standard and long E-clips only.
- NG-E12 Heavy Plasma Ejector: agrees (30 lbs, 1D6x10, 2000 ft, 6/12/42,
  80,000). This book adds 50 lbs with a power pack and the NG-E4A variant.
- NG-LG6: agrees (19 lbs, 3D6 / 4D6, 1600 ft / 1100 ft, 10/20/70, 20,000,
  grenades 400).
- NG hand grenades: costs and damage agree (frag 2D4 20 ft 160, HE 3D4 6 ft
  120, plasma 4D6 12 ft 275). Range: this book about 40 yards/meters,
  production 120 feet (36 m). The smoke grenade (40 ft screen, 50 credits)
  has no NG row in production.
- NG 2 M.D. plastique: this book 16 M.D. per pound; production 1D6 M.D. per
  pound. The other plastiques, dynamite and blasting caps agree.
- NG mines (anti-personnel, light, medium, heavy anti-vehicle): agree.
- NG-S2 Basic Survival Pack: this book 3,000 credits; production 2,400.
- NG-EX10 Gladius (vehicle `ng-ex10-gladius-light`): 180 M.D.C., 40 mph,
  150,000 and 96 hours agree. Weight: this book 80 lbs (36 kg), production
  80-104 lbs by size. Kick: this book 1D6 M.D., production 1D4. This book's
  +1 on initiative and +1 attack per melee are not in the production row.

Read off renders of printed 117 and 122-126 during the Naruni batch:

- Iron Heart Torpedoes, mini, light, medium and heavy (117): agree with
  production's Torpedo rows (Underseas p.117) in damage, range, cost and
  M.D.C. The depth charge agrees with `depth-charge` (Japan p.129). No rows.
- NE-4, NE-10, NE-50, NE-200 (122-123): agree with production in weight,
  damage, range, payload and cost.
- Naruni personal force fields (125-126): this book names them N-F10A,
  N-F20A, N-F40A and N-F50A; production holds N-F12A, N-20A, N-40A and
  N-50A. Costs: this book 40,000 / 60,000 / 120,000 / 200,000 credits,
  production 25,000 / 50,000 / 90,000 / 170,000. E-clip duration: this book
  12 / 10 / 8 / 6 hours, production 12 / 8 / 4 / none stored. Robot-sized
  versions: this book "20 times as much", production per-model figures.
  M.D.C. 45 / 75 / 110 / 160 and weight 8 / 10 / 15 / 15 lbs agree.

Read off renders of printed 126-128 during the first Naruni vehicle batch,
against the held drone gear rows (Naruni Wave Two p.88-90):

- NE-010 Destructo-Drone: this book 250,000 credits black market;
  production cost 150,000 (250,000 noted as retail). Full missile speed:
  this book 400 mph (643.6 km), production 640 km. Everything else agrees.
- NE-020 Combat Drone: laser cannon range here 4000 feet (1200 m),
  production 6000 feet (1829 m). Price here four million credits,
  production cost 2,000,000 (4 million noted as retail). Length here 6 ft
  6 in (2.0 m), production 1.9 m. Production's imperviousness list adds
  possession, which this book does not list.
- NE-030 Spy Drone: price here eight million credits, production cost
  4,000,000 (8 million noted as retail). Everything else agrees.

Book-internal oddities found during the Iron Heart ground batch (printed
107-112), kept as notes on the rows, not corrected:

- Iron Hammer: its M.D.C. table names the "Side Mini-Missile Launchers (2)",
  while its weapon list describes two side-mounted Medium-Range Missile
  Launchers. The location keeps the table's name with a note.
- Iron Bolt ML-12: the sentence giving its typical missile load is cut off
  in print; the weapon row says so.
- The OCR cache reads the Iron Hammer's main body as 630; the render prints
  650, which is what was stored.

Book-internal oddities found during the Iron Heart air batch (printed
113-117), kept as notes on the rows, not corrected:

- AC-29: its M.D.C. table prints the wing-mounted Vulcan laser turrets (2)
  at 150 without "each"; the location says so.
- Iron Eagle: cruising and attack speed is printed as 100-200 mph with
  "160 to 329 km" (200 mph is about 320 km); the speed field quotes it.
- Iron Eagle: the nautical model number is printed IE-ITAH; the row quotes it.
- Costs: the AC-29 prints 100 million (nuclear) and 80 million (liquid
  fuel), the Iron Eagle 24 million (nuclear) and 1.5 million (liquid fuel);
  `cost` holds the lower figure and `cost_note` both.

Book-internal oddities found during the Iron Heart water batch (printed
117-121), kept as notes on the rows, not corrected:

- Black Eel: its heavy torpedo tube's damage is printed "varies with
  missile type"; the weapon row quotes it.
- Triton: its speed is printed as 50 mph with "86 km" (50 mph is about
  80 km); the speed field quotes it.
- Sea King: its introduction names laser batteries that have no stats of
  their own, and its stat block runs onto printed 121, past the Iron Heart
  section's planned end of 120.

Book-internal oddities found during the second Naruni vehicle batch
(printed 134-140), kept as notes on the rows, not corrected:

- Death-Knight: the Contents lists it on printed 137; its stat block is on
  printed 136.
- Death-Knight: its missile launchers are described as firing short-range
  missiles, with a printed range of about 50 miles (80 km); the weapon row
  keeps both.
- Mecha-Knight: its introduction calls the main weapon an arm-mounted
  cannon, its weapon list a particle beam rifle; the weapon row says so.
- Mecha-Knight: its main rear jets and lower maneuvering jets print their
  count as empty parentheses; the locations say so.
- Nomad: its hand to hand entry prints no damage table, only that its
  combat abilities are those of the UAR-1 Enforcer; the weapon row quotes it.

Book-internal oddities found during the Angrar and Chipwell batch (printed
141-146), kept as notes on the rows, not corrected:

- Warmonger: its heading names it the CAI-100, its stat block prints model
  type WC-300; the description quotes both.
- Warmonger: its stat block runs onto printed 146, past the Chipwell
  section's planned end of 145.
- Angrar Assault Robot: its introduction says a crew of four, its stat block
  prints three; the row keeps three and says so.
- Angrar Mark II: no weight is printed; `weight_tons` is empty and the
  description says so.
- Chipwell Assault Suit (CAS-30): its hand to hand entry prints no damage
  table, only Power Armor Basic Training; the weapon row's damage is empty.

Book-internal oddities found during the Coalition and Pulverizer batch
(printed 73 and 147-150), kept as notes on the rows, not corrected:

- Pulverizer: its mini-missile range is printed "about one mile (1.6 m)";
  the row stores 1.6 km and the weapon note says so.
- Pulverizer: its heading calls it the Pulverizer and its stat block prints
  model type Pulverizer Mark I; the row is named Pulverizer Power Armor and
  the description quotes the model type. No speed is printed for it.
- Nightwing: its speed text mentions strafing with rail guns and a
  mini-missile launcher that its weapon list does not print; only the three
  listed weapons are stored and the description says so.

### What remains

Everything in the extraction plan except batch 11, batch 8 (all ten
Iron Heart vehicles), batch 9 (all eight Naruni vehicles, robots and
aircraft) and batch 10 (the five Angrar and Chipwell machines, the three
Coalition vehicles and the Pulverizer), which are done, and batches 1 and 2
(all nine O.C.C.s), which are in. Of the NPCs, all nine DemonBusters
(printed 41-51), all seven of Crow's Commandoes (printed 53-60) and all
four of Braddock's Bad Boys (printed 61-66), all six of Robot Control
(printed 68-75), all five of Armageddon Unlimited (printed 78-83) and all
four of Larsen's Brigade (printed 84-88) and all four of the Shadow Warriors
(printed 89-93) are in, which completes the NPCs, and the four creatures
are in, which completes the import. Nothing remains to import; what was left
on purpose is under *What was not imported*.
