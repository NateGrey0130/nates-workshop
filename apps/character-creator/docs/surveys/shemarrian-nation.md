# Rifts Shemarrian Nation — survey

**Status:** `imported` — batch 1 shipped (Berserker, War Chief, War Goddess, Male Hunter, Pariah, Spinster), batch 2 shipped (Pack Mule, Monst-Crane, Shemarrian Wolf), batch 3 shipped (AA-03 Avian Spy, AA-72 R'Mar Alien), batch 4 shipped (7 firearms and 11 vibro-blades as gear); 11 android and robot machines as vehicles and 18 weapons as gear are the whole import. No class, creature or NPC is new. (2026-12-17)

**Rows citing this book:** gear 18, vehicles 11

Slug `shemarrian-nation`. Cached 2026-12-16 from `Rifts- Shemarrian Nation.pdf`,
98 PDF pages, **text layer**. First printing April 2009, copyright 2009
(copyright page, cache p003). The title page (cache p004) prints Rifts
Shemarrian Nation; the copyright page calls it the Rifts Shemarrian Nation
Sourcebook. Written by Josh Sinsapaugh, with additional text by Kevin
Siembieda and Jason Marker.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

The slug is not in `scripts/books.json` yet (it is registered after this
survey); the manifest measured `page_offset: 1`, `printed_pages: 96`, and
that is the value to register. Printed folio F is cache `p<F+1>.txt` and
`read-columns.py <F+1>`; pass `--offset 1` until the registry carries it.

Checked by reading the printed folio at ten points: printed 4 and 5 (render
of cache p005 and p006), 60, 61 and 62 (render of cache p061-p063), 83
(render of cache p084, an art page), and 10, 23, 40, 67 and 96 (folio line
in the cache text of p011, p024, p041, p068 and p097). One constant offset;
no exception region seen.

- Cache p001 is the cover and p098 the back (ISBN and price only).
- Art-only pages: cache p007 and p012 (printed 6 and 11) carry no text at
  all; cache p035 and p084 (printed 34 and 83) carry only the folio, and the
  text layer reads the 83 as `8'3`. Cache p020 (printed 19) is mostly art.
- Welded pages (columns in one block): cache p004, p019, p028, p045, p050,
  p053 (printed 3, 18, 27, 44, 49, 52). Three of these start stat blocks:
  War Goddess (44), Male Shemarrian Hunter (49 is mid-block) and Pariah
  (52). Read those blocks off a render.
- Glyph-corrupt pages: cache p088 (3), p025 (2), p042, p048, p063, p074,
  p090 (1 each), i.e. printed 87, 24, 41 (War Chief M.D.C. by location), 47
  (War Goddess skills/hand to hand), 62 (pole arms and the Cleaver), 73
  (Shemarrian Wolf intro) and 89. Read every number on them off a render.
- Letters in digit slots on 22 cache pages: 27, 37, 38, 42, 45, 47, 49, 57,
  58, 66, 67, 70, 71, 72, 75, 76, 78, 80, 82, 83, 95, 96. Every stat block in
  the book sits on one of them. Read the token as the dice expression it can
  only be (the cache prints `2D6xlO`, `106+3`); a render does not help.
- **Cache p063 (printed 62) is clipped by its crop box.** The Berserker's
  Cleaver Vibro-Axe damage figure sits outside the crop box: the cache text
  has it as garbage and a default render cuts it off. It is legible on a
  render of the full media box (`page.set_cropbox(page.mediabox)` before
  `get_pixmap`). Check other right-edge figures on that page the same way.

## The book's authority tables

| page | table | states |
|---|---|---|
| 4-5 | Contents | about 140 section titles with start pages, printed 7-95, in two columns per page; the cache has titles and numbers as separate runs out of order, read off a render (100 dpi, clean) |
| 5 | Quick Find | 51 topic lines with start pages, including every caste, war steed and robot, and Staphra Warriors at 90 and 95 |

The Contents is the more useful one here: it names every stat section
(the caste descriptions and their Stats subheadings separately, each weapon,
each war steed, each robot), so it is the list the inventory below follows.
Quick Find adds the cross-names (Healer and Mechanic are the Spinster; spy
entries point to the Male Hunter, Pariah and Avian Spy; Ordinary Animal
Androids are the Genuine Imitations). Start pages are printed once, so they
are transcribed, not reconciled; the second reading is the stat block's own
page.

There is no experience table in the book (no page carries one). The only
racial block, the Staphra Warrior (95-96), points to the Headhunter's
experience table in another book.

No index disagrees with a heading on the pages checked. The War Chief's
weapon-systems list (printed 41) is headed Warlord, not War Chief; same
block.

## Inventory

Counted by structure over all 98 cached pages, not by reading prose.

| section | printed pages | what is there |
|---|---|---|
| front matter | 1-5 | warning, dedication and copyright (2), credits (3), Contents (4-5), Quick Find (5) |
| The Shemarrian Nation, the Mysterious Shemarrians, facts, rumours and lies | 7-19 | lore, no stat blocks |
| The Great Deception, Archie's core of operations, secret facilities, the 8 tribes | 20-23 | lore; forces and population by caste in percentages (23-24) |
| Typical Shemarrian squads | 24-26 | 8 squad types, composition prose; no stat blocks |
| The Shemarrian androids, design characteristics, war steed characteristics | 27-34 | shared android and war-steed systems (sensors, combat computer, skill programs, self-destruct), no stat blocks |
| Shemarrian castes | 35-55 | 7 android stat blocks (Model Type and M.D.C. by Location each) |
| Shemarrian weaponry | 55-62 | 8 firearms with full weapon stats; 11 vibro-blades, one line each with damage and cost |
| Shemarrian war steeds and animals | 63-75 | 5 stat blocks: Monst-Rex A-001/A-002 (one block), Pack Mule A-003, Monst-Crane A-006/A-007, Shemarrian Wolf AA-10SW/A-009, Genuine Imitation (a conversion template, Model Type Varies) |
| New Cyberworks/Archie robots | 76-82 | 2 stat blocks (AA-03 Avian Spy, AA-72 R'Mar Alien) and the R'Mar Detachable Head Probe as a sub-block (81-82) |
| Shemarrians and the world | 82-92 | regions and world powers; Green Man (87) and Horune (91) as prose, no stat blocks |
| Shemarrian encounter table, random encounters in the Eastern Wildlands | 93-95 | two percentile tables, about 47 percentile lines in the cache (not counted on a render) |
| The Staphra Warrior stats | 95-96 | 1 racial block (R.C.C.), a reprint pointing to Splynn Dimensional Market |

Marker counts behind the table: 14 `Model Type:` lines and 14 `M.D.C. by
Location` lines, on the same 14 pages (7 castes, 5 animal blocks, 2 robots);
1 `Alignment:`, 1 `R.C.C. Skills`, 1 `Standard Equipment` (all the Staphra);
15 pages with `Rate of Fire`, 21 with `Cost:`.

### The castes (printed page of the Model Type line)

| caste | model | description | stat block |
|---|---|---|---|
| Shemarrian Warrior | A-SHE-2 | 35-36 | 36-38 |
| Shemarrian Berserker | A-SHE-5 | 37-39 | 39-40 |
| Shemarrian War Chief | A-SHE-8 | 40 | 40-42 |
| Shemarrian War Goddess | A-SHE-15/A-SHE-8RK | 42-44 | 44-47 (15 numbered systems incl. Scepter of God, Burning Eyes of Justice, Hand of God EMP, Type Three Fusion Blocks) |
| Male Shemarrian Hunter | A-51-Male/A-SHE-11 | 46-48 | 48-51 |
| Shemarrian Pariah | A-51-Pariah/A-SHE-12 | 50-52 | 52 |
| Shemarrian Spinster (Healer, Mechanic) | A-SHE-19 | 52-54 | 54-55 |

Each block is a fully automated infantry or support robot (Class line), not a
character class: no attribute requirement, no skill list to choose from, no
experience table, and no statement anywhere in the book that a player may run
one. Skill programs are fixed (32-33, per caste in each block).

### Weapons (printed page)

Firearms: Shemarrian 6000 Rail Gun 56, Shemarrian 4000 Short-Gun Rail Gun
56-57, Shemarrian Assault Rifle 57, Shemarrian .30-06 Hunting Rifle 57-58,
She-LPP80 Laser Pulse Rifle 58, She-PB20 Particle Beam Rifle 58, She-PLR25
Plasma Rifle 59, She-IP30 Ion Pistol 59-60.

Vibro-blades: Vibro-Knife, Vibro-Bayonet, Large Vibro-Bayonet/Short Sword
(60); War Chief's War Knife, Vibro-Cavalry Saber, Vibro-Executioner's Sword
(61); Berserker's Cleaver Vibro-Axe, Vibro-Spear, Vibro-Glaive, Vibro-Voulge,
Vibro-Scythe (62). Read on a render; each line has damage and a cost.

Built-in systems inside the android and steed blocks (hand lasers and claws,
forearm plasma ejectors, mini-missile tubes, Monst-Rex weapon options A-F,
the War Goddess's named systems) belong to their machine, not to gear.

### Zero of these, and how that was checked

- **Classes: 0 new.** `Attribute Requirement` has zero hits; `R.C.C. Skills`
  and `Standard Equipment` one each, both the Staphra Warrior (96), which
  the text says is fully described in Splynn Dimensional Market.
- **Creatures: 0 new.** The only living-being block is the Staphra. The war
  steeds and animals are robots with Model Type lines.
- **Notable NPCs: 0.** No `Alignment:` line outside the Staphra; Hagan
  Lonovich, A.R.C.H.I.E. Three and the Green Man (Captain Jean Moreau, 87)
  appear as prose only.
- **Spells and psionic powers: 0.** No `Duration:` line in the book; the only
  `P.P.E.`/`I.S.P.` hits are the Staphra's pools and credits text.
- **Skills: 0.** Skill programs list existing skills; no new-skill section.
- **Bionics, power armour, vehicles with crew: 0.** Every machine is an
  unmanned android or robot.

## Classes

None to import. The book defines no O.C.C. or R.C.C. of its own; the castes
are robot blocks (see the table above). The one R.C.C. block, the Staphra
Warrior (95-96), is a reprint: production holds class `staphra-warrior`
(published) and creature 825, both citing Splynn Dimensional Market
p.90-93.

A playable Shemarrian Warrior R.C.C. is held (`shemarrian-warrior`, from
D-Bees of North America p.185-188, `add-shemarrian-warrior-class.sql`). This
book neither confirms nor contradicts it; it gives no playability rule.

## Catalog diff

Run against **production** (`--remote`), 2026-12-16. No row in `gear`,
`vehicles`, `creatures` or `notable_npcs` has a `source_book` containing
Shemarrian Nation (`q.mjs --remote`, four counts, all 0). Entries files are
in the session scratchpad, not the repo.

### vehicles (975 rows): 11 new, 2 held, 3 not rows

`node scripts/catalog-diff.mjs --remote --table vehicles --entries vehicles.json`
returns **matched 2, missing 14** for 16 entered names. Hand-checked:

| the book prints | the catalog holds | verdict |
|---|---|---|
| A-SHE-2 Shemarrian Warrior (36-38) | A-SHE-2 Shemarrian Warrior, id 923 (Sourcebook One p.105-108) | held; this is a revised reprint |
| Monst-Rex A-001/A-002 (63-67) | Monst-Rex A-001 Natural Monster 921 and A-002 Bionic Monst-Rex 922 (Sourcebook One p.102-105) | held, revised reprint; diff's A-002 miss is a name difference |
| A-SHE-5, -8, -15, -11, -12, -19 | nearest is the A-SHE-2 row; no other A-SHE row | 6 new |
| Pack Mule A-003, Monst-Crane A-006/A-007, Shemarrian Wolf AA-10SW/A-009 | no Monst-Crane, no A-003; AA-10 Bottweiler 920 (Sourcebook One) is the base of the Wolf, not the same machine | 3 new |
| AA-03 Avian Spy, AA-72 R'Mar Alien | no row; AA-50 Insecton 924 is a different machine (named, not statted, here) | 2 new |
| R'Mar Detachable Head Probe (81-82) | none | part of the R'Mar row, not its own |
| Genuine Imitation (75) | none | a conversion template, not a machine; left |

The male and pariah model lines start A-51; the held A-51 Spybot (917) is a
different robot.

### gear (5755 rows): 18 new, 1 held, 3 not rows

`--table gear --entries gear.json` returns **matched 3, missing 19** for 22
entered names. The three matches are **false matches**:

| the book prints | the catalog holds | verdict |
|---|---|---|
| Vibro-Knife (60) | Vibro-Knife, Rifts Ultimate Edition p.259, a different price | not the same item; new row, name it as Shemarrian |
| Vibro-Bayonet (60) | Vibro-Bayonet, Japan p.117, a different price | not the same item; new row, name it as Shemarrian |
| Vibro-Spear (62) | Vibro-Spear, Spirit West p.203, different damage and price (also the Akysse Vibro-Spear from D-Bees) | not the same item; new row, name it as Shemarrian |
| Shemarrian 6000 Rail Gun (56) | Shemarrian Rail Gun, D-Bees of North America p.187, damage 2D6x10 per round, no price | held (the book's Quick Find calls the 6000 the classic rail gun) |
| Shemarrian 4000 Short-Gun (56-57) | none | new |
| the other 6 firearms and 8 other vibro-blades | nearest rows are other makers' guns and blades (Q2-10, NE-50, IP-7, Vibro-Saber, Ripper Vibro-Axe) | new |
| Type Three Fusion Block (War Goddess, 45-46) | Fusion Block Light/Medium/Heavy (Triax p.149) | built into the War Goddess; no row |
| Hand of God EMP, Scepter of God (44-45) | none (Scepter of Power is an unrelated item) | built-in systems; no row |

### creatures (991 rows): 0 new

`--table creatures` returns **matched 2** (Staphra Warrior 825, and the
Shemarrian Warrior 679 from D-Bees) and **missing 3** (Monst-Rex,
Monst-Crane, Shemarrian Wolf). The three misses are robots, held or planned
as vehicles; not creatures.

### notable_npcs (1146 rows): 0 new

`--table notable_npcs` returns matched 1 (Hagan Lonovich, held twice:
Sourcebook One p.89-90 and Mechanoids p.19-20), missing 2: Archie Three is
held as A.R.C.H.I.E. Three (Sourcebook One p.87-89), and Jean Moreau (the
Green Man) has no stat block here, so is not a row. The held Jean-Pierre
Moreau (Coalition Navy p.26) was not checked for being the same man.

classes was checked by a LIKE query (`imported_classes`, Shemarrian and
Staphra): `shemarrian-warrior`, `staphra-warrior`, `staphra-warlord`,
`staphra-mystic`, all published. spells, skills and psionic_powers were not
diffed: the book defines none.

## Extraction plan

Phase 4 costs money; everything above was free. One batch is one PR.

1. **Shemarrian castes, 6 vehicles** (Berserker A-SHE-5, War Chief A-SHE-8,
   War Goddess A-SHE-15, Male Hunter A-SHE-11, Pariah A-SHE-12, Spinster
   A-SHE-19), printed 37-55, via `vessel-sql.mjs` with locations and weapon
   systems, as `drone` like the held A-SHE-2. Read from a render: cache p042
   (glyph, War Chief locations), p045 (welded, War Goddess block start),
   p048 (glyph), p050 and p053 (welded, Male Hunter and Pariah). Digits on
   p042, p045, p047, p049, p057.
2. **War steeds and animals, 3 vehicles** (Monst-Rex Pack Mule A-003 67-69,
   Monst-Crane A-006/A-007 69-73, Shemarrian Wolf AA-10SW/A-009 73-75), via
   `vessel-sql.mjs`. Read from a render: cache p074 (glyph). Digits on p066,
   p067, p070-p072, p075, p076.
3. **Archie robots, 2 vehicles** (AA-03 Avian Spy 76-78, AA-72 R'Mar Alien
   78-82 with the Detachable Head Probe as locations and a weapon of the
   same row), via `vessel-sql.mjs`. Digits on p078, p080, p082, p083.
4. **Shemarrian weapons, 18 gear rows** (7 firearms, 55-60, the 6000 held;
   11 vibro-blades, 60-62), via `rows-sql.mjs`. Most firearms print Black
   Market Cost not available: null cost with a `cost_note`. Read cache p061
   to p063 from a render, and p063 at the full media box (the Cleaver's
   damage is outside the crop box). Digits on p057 and p058.

No `class-import` batch, no creature batch, no NPC batch.

What is deliberately left, with the reason for each:

- Lore, rumours, the Great Deception, world powers (7-23, 82-92) - lore.
- Squad compositions and caste percentages (23-26) - organisation, no stat
  blocks.
- Shared design characteristics (31-34) - rules text each machine's
  description cites; no row.
- The two encounter tables (93-95) - no table in the schema holds a random
  table.
- The Staphra Warrior (95-96) - held from Splynn Dimensional Market.
- The A-SHE-2 Warrior and Monst-Rex A-001/A-002 blocks - held from
  Sourcebook One (ruling 2).
- Genuine Imitation (75) - a percentage template applied to any real animal,
  not a machine with fixed figures.
- Built-in weapon systems and the War Goddess's named devices - they ride in
  their machine's row.

## Rulings this import needs from Nate

1. **Castes as vehicles or as R.C.C.s.** Recommended: vehicles (`drone`), the
   way Sourcebook One's A-SHE-2 is held; this book gives no skills to
   choose, no experience table and no playability rule. Not taken: R.C.C.
   classes in the shape of the D-Bees Shemarrian Warrior class.
2. **The revised A-SHE-2 and Monst-Rex A-001/A-002.** Recommended: keep the
   Sourcebook One rows, add no second row, and have batch 1 and 2 compare
   their figures on a render and report any disagreement for a later ruling.
   Not taken: new rows citing this book beside the held ones.
3. **Shemarrian 6000 Rail Gun.** Recommended: treat the held D-Bees
   Shemarrian Rail Gun as this weapon, no new row. Not taken: a second row
   named 6000 with this book's figures and the D-Bees row left as is.
4. **Generic-named blades** (Vibro-Knife, Vibro-Bayonet, Vibro-Spear and the
   rest of the 11). Recommended: name all 11 with Shemarrian in front, so
   none collides with the held generic rows. Not taken: the book's bare names,
   which would collide by name with three rows from other books.
5. **Dual-model blocks** (Monst-Crane A-006 wild / A-007 steed, Shemarrian
   Wolf AA-10SW / A-009). Recommended: one row each, the variant in the
   description. Not taken: two rows each, as Sourcebook One split the
   Monst-Rex.

### Rulings taken

Nate, 2026-12-16: take the recommended option on every ruling above. So
ruling 1 made the castes and machines `drone` vehicles like the held
A-SHE-2 (id 923), not R.C.C. classes; ruling 2 kept the Sourcebook One
A-SHE-2 and Monst-Rex rows and compared them (sections below); ruling 3
made the Shemarrian 6000 Rail Gun the held D-Bees `Shemarrian Rail Gun`,
with no second row named 6000; ruling 4 named all 11 blades with
Shemarrian in front (the held `Vibro-Knife`, `Vibro-Bayonet` and
`Vibro-Spear` are other books' items at other prices), not the book's bare
names; ruling 5 made the Monst-Crane and the Shemarrian Wolf one row each,
the variant in the description. Choices taken inside the batches are in
the ledger and in the figures-printed-twice sections below.

## What was not imported

The import is complete; these were left on purpose (reasons under
*Extraction plan*):

- Lore (7-23, 82-92), including the Green Man and the Horune as prose.
- Squad compositions and caste percentages (23-26).
- The shared android and war-steed design characteristics (27-34).
- The two encounter tables (93-95).
- The Staphra Warrior (95-96), held from Splynn Dimensional Market.
- The revised A-SHE-2 and Monst-Rex A-001/A-002 blocks: held from
  Sourcebook One, compared only.
- The Shemarrian 6000 Rail Gun: held as the D-Bees Shemarrian Rail Gun.
- Genuine Imitation (75): a conversion template, not a machine.
- Every built-in weapon system and the War Goddess's named devices: each
  rides in its machine's row.

## What the schema may not express

Candidates for `BOOK-INGEST-AUDIT.md`; none filed.

- A random encounter table (93-95) has no table.
- A detachable sub-robot with its own speed and weapon (the R'Mar Head Probe)
  fits only as a location plus a weapon on its parent row. Batch 3 stored it
  that way (ruling of 2026-12-16). Not filed on its own: it is the shape
  `BOOK-INGEST-AUDIT.md` F167 records (no vessel row can name another, so a
  machine that is two machines is one row's prose).
- A conversion template (Genuine Imitation: percentage changes to a real
  animal's figures) has no home.

## The revised A-SHE-2 against vehicle 923

Facts for a later ruling (ruling 2 keeps id 923 and adds no row). Read in
batch 1 (2026-12-17) from the block printed 36-38. They agree on every
location M.D.C., running and leaping speed, height, width, length, weight,
I.Q., P.P., Spd, rail gun range, damage and bonus, laser range and damage,
and eight attacks. They differ in:

| figure | this book | vehicle 923 |
|---|---|---|
| Robotic P.S. | 36 | 30 (its damage line reads 35) |
| Synthetic P.B. | 14+2D6 | none stored |
| Crew | artificial intelligence | 70% A.I., 30% N.I. |
| Leap, metric | 6.1 m | 6 m |
| Rail gun Vibro-Bayonet | optional, 1D6+1 M.D. | none |
| Rail gun feed | 12 per clip, 220 round backpack, 820 round drum | gun and 820 round drum only |
| Rail gun clip and backpack weight | clip 5 lbs (2.25 kg), backpack 30 lbs (13.5 kg) | belt 30 lbs (13.6 kg) |
| Rail gun bursts | cannot fire bursts | not stated |
| Rail gun black market | no explosion figure | 5D6 M.D. within 5 feet |
| Hand to hand damage | S.D.C. punch 2D6+15 S.D.C., kick 3D8, leap kick 5D8, karate/power kick 5D8+6 M.D. | none of these |
| Bonuses | +2 disarm, +2 entangle, leap attack, karate kick | none of these |
| Critical strike | natural 18-20 | 19 or 20 |
| Perception | -1 unless the android has a Neural Intelligence | not stated |

## Figures printed twice in batch 1's second half

Facts for a later ruling; each is stored as printed, with a note on its row
(`~599-shemarrian-nation-castes-b.sql`, read off renders of cache p049-p056,
2026-12-17).

| machine | figure | one place | the other |
|---|---|---|---|
| A-SHE-11 Male Hunter | claw damage | weapon system 3: 3D6 M.D. per swipe or stab | hand to hand: claw strike 1D10 M.D. |
| A-SHE-19 Spinster | leap kick | 2D6 M.D., no attack cost printed | the Male Hunter's and Pariah's leap kicks cost two attacks |
| A-SHE-11 Male Hunter | 6000 rail gun | the block names the Warrior's gun and prints no figures | stored with the Warrior's figures (printed 36) |

## Figures printed twice in batch 2

Facts for a later ruling; each is stored as printed, with a note on its row
(`~600-shemarrian-nation-war-steeds.sql`, read off renders of cache p069 and
p072-p075, 2026-12-17).

| machine | figure | one place | the other |
|---|---|---|---|
| A-003 Pack Mule | Robotic P.S. | Physical Strength line: 45 | attributes and hand to hand: 35 |
| A-006/A-007 Monst-Crane | speed | Spd 293, printed as 321 mph (513 km) | Running line: 200 mph (320 km) |
| A-003 Pack Mule | spines | hand to hand: spines 1D6 M.D. each | its location table has no spines |
| AA-10SW/A-009 Shemarrian Wolf | width | 2 feet | printed as 0.4 m |

## Figures printed twice in batch 3

Facts for a later ruling; each is stored as printed, with a note on its row
(`~601-shemarrian-nation-archie-robots.sql`, read off renders of cache p078,
p080, p082 and p083, 2026-12-17).

| machine | figure | one place | the other |
|---|---|---|---|
| AA-72 R'Mar Alien | Blasting Charges (Fusion Tubes) issued | heading: six | text: 12 |
| AA-72 R'Mar Alien | Dragonese | skill list: 96% | prose: 95% |
| AA-72 R'Mar Alien | Climbing | skill list: 90/80% | printed beside it for the head/probe: 98/10% |

## The revised Monst-Rex A-001/A-002 against vehicles 921 and 922

Facts for a later ruling (ruling 2 keeps ids 921 and 922 and adds no row).
Read in batch 2 (2026-12-17) from the block printed 63-67. They agree on
every location M.D.C. (A-001 50, 100, 120, 20, 50, 300; A-002 115, 145, 220,
72, 55, 45, 150, 430), speed, leaps, climbing, swimming, size, weight, I.Q. 8,
P.S. 35, P.P. 18, Spd 278 and the hand to hand damage and bonuses. They
differ in:

| figure | this book | vehicles 921/922 |
|---|---|---|
| Power | nuclear, 20 years | 10 years |
| Numbers | one or two thousand wild on the Eastern Seaboard; 150 Midwest, 50 New West, 50 Iron Heart, 100 in storage at the Allegheny Mountain Facility; A-002s in the thousands, one per Warrior, War Chief and War Goddess | about 600 |
| A-001 riders | Shemarrian Males and Berserkers often ride it | passengers: None |
| War Chief's and War Goddess's A-002 | main body 530 and +15% on every other location; 630 and +20% | absent |
| A-002 weapons | two modular slots from options A-F (laser 3D6; rotary laser 1D6x10+4 per 8-round burst; plasma ejector 4D6; heavy plasma ejector 6D6, 1,500 feet; 3 or 6 mini-missile tubes; experimental laser pulse cannon taking both slots, 4D6 or 2D4x10+4, 3,000 feet) | a fixed plasma ejector and laser |
| Optional systems | cabled energy weapon (one quarter), holsters for up to six large weapons, spear rack of 20 M.D.C. with 6-12 Vibro-Spears (one third) | none |
| Tail range | 10-12 feet (3 to 3.6 m) | 12 feet |
| Hand to hand | adds mule kick 6D6 M.D. (two attacks), spines 1D6 M.D. each, pounce/body block 1D6 M.D.; +2 to strike with mounted weapons | none of these |
| Extra sensor cluster | motion detectors and seismic sensors at about 500 feet (152 m) | seismic at 500 feet; the head's motion detector 100 feet |

## Not verified

- No stat figure was read: the survey located blocks and counted them.
  Start pages come from the Contents (render) and the Model Type line's
  cache page; end pages from where the next heading falls in the cache.
- The revised A-SHE-2 and Monst-Rex A-001/A-002 were checked against their
  Sourcebook One rows in batches 1 and 2 (above).
- Whether the Green Man here is the Jean-Pierre Moreau held from Coalition
  Navy was not checked (no row is planned either way).
- The encounter-table line count is from the cache, not a render.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-16 | `pal/docs/mercenaries-and-three-more-surveys` | cache built (98 pp, text layer), survey written, offset +1 verified |
| 2026-12-17 | `pal/data/shemarrian-nation-castes-a` | batch 1, first half: A-SHE-5 Berserker, A-SHE-8 War Chief, A-SHE-15 War Goddess as `drone` vehicles (3 vehicles, 34 locations, 17 weapon entries) in `~598-shemarrian-nation-castes-a.sql`, applied `--remote` before the merge; the revised A-SHE-2 compared, no row |
| 2026-12-17 | `pal/data/shemarrian-nation-castes-b` | batch 1, second half: A-SHE-11 Male Hunter, A-SHE-12 Pariah, A-SHE-19 Spinster as `drone` vehicles (3 vehicles, 20 locations, 4 weapon entries; the Pariah has none) in `~599-shemarrian-nation-castes-b.sql`, vehicles citing this book 3 to 6, applied `--remote` before the merge; three figures printed twice, kept as printed (above) |
| 2026-12-17 | `pal/data/shemarrian-nation-war-steeds` | batch 2: Monst-Rex A-003 Pack Mule, Monst-Crane A-006/A-007 and Shemarrian Wolf AA-10SW/A-009 as `drone` vehicles, one row each (3 vehicles, 19 locations, 4 weapon entries) in `~600-shemarrian-nation-war-steeds.sql`, vehicles citing this book 6 to 9, applied `--remote` before the merge; the revised Monst-Rex A-001/A-002 compared, no row; figures printed twice kept as printed (above) |
| 2026-12-17 | `pal/data/shemarrian-nation-archie-robots` | batch 3: AA-03 Avian Spy and AA-72 R'Mar Alien, the Detachable Head Probe in the R'Mar row, as `drone` vehicles (2 vehicles, 14 locations, 4 weapon entries) in `~601-shemarrian-nation-archie-robots.sql`, vehicles citing this book 9 to 11, applied `--remote` before the merge; figures printed twice kept as printed (above); the Head Probe's shape is F167's, no new finding |
| 2026-12-17 | `pal/data/shemarrian-nation-weapons` | batch 4: 7 firearms (4000 Short-Gun, Assault Rifle, .30-06 Hunting Rifle, She-LPP80, She-PB20, She-PLR25, She-IP30) and 11 Shemarrian-named vibro-blades as gear (18 rows) in `~602-shemarrian-nation-weapons.sql`, gear citing this book 0 to 18, applied `--remote` before the merge; firearms the book prices as not available carry a null cost and a `cost_note`; the 6000 is the held D-Bees rail gun (ruling 3); no figure printed twice; no app gap found, no new finding; status to `imported` |

### What remains

Nothing: the book is imported.
