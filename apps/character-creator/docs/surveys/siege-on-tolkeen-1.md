# Rifts Coalition Wars: Siege on Tolkeen 1 - Sedition — survey

**Status:** `imported` — batches 1 to 4 (the two notable NPCs; six legendary artifacts and two TK guns; the Ram Rocket Wagon; the Knowledge of Magic skill) in; what was left out is under *Rulings and what was not imported*. (2026-12-15)

**Rows citing this book:** gear 8, vehicles 1, skills 1, notable_npcs 2

Slug `siege-on-tolkeen-1`. Cached 2026-12-14 from
`Rifts - Siege on Tolkeen 1 - Coalition Wars - Sedition.pdf`, 162 PDF pages,
**text layer**. First printing June 2000, copyright 2000 (copyright page,
cache p003). The book titles itself three ways: the cover and spine form
(Rifts Coalition Wars: Siege on Tolkeen), the title page form (Siege on
Tolkeen: Chapter One - Sedition) and the copyright line form (Rifts Coalition
Wars: Siege on Tolkeen - Chapter One).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

The slug is not yet in `scripts/books.json`; the manifest measured
`page_offset: 1`, `printed_pages: 160`. Cache page = printed folio + 1, so
printed folio F is `p<F+1>.txt` and `read-columns.py <F+1>`. Pass `--offset 1`
until the registry carries it.

Checked by folio: printed 3 (cache p004), 10 (p011), 50 (p051), 100 (p101),
140 (p141) and 160 (p161) in the cache text, and 100 and 160 again on renders.
Cache p001 is the cover, p002 the title page, p162 the back cover. Several
full-page art or map pages carry no text (cache p007, p082, p085, p092, p095,
p111, p139). No offset change inside the book.

Text-layer damage, by cache page: welded p010, p037 and p052 (printed 9, 36,
51); glyph-corrupt p081 and p151 (printed 80, 150); letters in digit slots on
43 pages, including nearly every weapon and vehicle page (read a token such as
`!D4xlO` as the dice expression it can only be). Read figures off renders at
extraction time.

## The book's authority tables

| page | table | states |
|---|---|---|
| 4-5 | Contents | every section and item heading with its page; cache p005 reads as two disconnected runs (names, then numbers), p006 is cleaner through `read-columns.py` |
| 5 | Quick Find | about 30 topic entries (CS countermeasures, skill, Skelebots, TW discounts, places) |
| 37 | Book of Ten list | the ten Spells of Legend with P.P.E. in parentheses; a second reading against each spell's own block |
| 58-60 | TW Small Arms Summary | 24 guns in one-paragraph form, each naming the book and page that holds the full entry |
| 152-160 | Rifts Spell List | name, P.P.E., book and page for spells printed in other books up to Free Quebec; an index to other books, not definitions |

There is **no experience table**: the book defines no O.C.C. or R.C.C.
(`Experience` label scan over all pages: 0 hits).

Costs and P.P.E. are printed twice only for the ten Spells of Legend (list on
37, blocks on 37-43). Everything else is printed once here; for the reprints the
second reading is the other book's own entry.

## Inventory

Counted by structure over all 162 cached pages (label scan: `P.P.E.:`,
`Range:`, `Duration:`, `Mega-Damage:`, `Payload:`, `Cost:`,
`M.D.C. by Location`, `Alignment:`, `I.S.P.:`, skill-block labels), then names
from headings. Pages are printed folios.

| section | printed pages | what is there |
|---|---|---|
| Front matter, letters, magic vs technology essays | 7-17 | lore and tactics prose; no stat block |
| Rift and Ley Line Magic | 18-25 | 15 spell blocks (10 Ley Line, 4 Rift, Summon Ley Line Storm); ley line storm effects prose 23-25 |
| CS Countermeasures to Magic | 25-36 | 1 skill (Knowledge of Magic, 25); Dog Boy, Psi-Stalker, psychic and Skelebot tactics (prose); Containment Body Armor (30); restraints (31, prose); 10 prisoner implants (31-33); 4 CS psionic devices (35-36) |
| Legendary Artifacts | 36-51 | 7 artifacts: Book of Ten (37, with 10 Spells of Legend 37-43), Poor Yorick (43), Thirteen Mysteries (44), Ironbane (45), Founder's Stone (46, with 4 Warlock spells restated 46-47), Nine Rings of Elder (47), The Mobius (48); Mobius adventure hooks 49-51 |
| TW Melee Weapons | 52-57 | a 9-name pointer list to The Rifter 2 (52, names only); 7 items restated from Federation of Magic (52-54); 6 new (54-57) |
| TW Small Arms | 57-63 | notes and discounts (57-58); 24-gun summary (58-60); 10 anti-vampire water weapons (60); 7 new guns (60-63) |
| TW Explosives and Misc | 63-65 | Goblin Bombs (63-64, several kinds, not counted from the page); 8 flares, flamethrowers, grenades and a landmine |
| Other TW Devices | 66-67 | 10 devices |
| TW Vehicles | 68-79 | pointer lists to other books (68); 15 vehicle features priced in P.P.E. and credits (69-72); 5 water vehicles (72-73); 5 floater families (73-76); 2 wing boards with M.D.C. by location (76-79) |
| Machines of Destruction | 80-90 | 3 Iron Juggernauts (Blazing 80-83, Thundering 83-85, Fury 86-88) and the Ram Rocket Wagon (88-90), each with M.D.C. by location and weapon systems |
| Tolkeen, Freehold, timeline, CS war plans | 90-111 | lore; the King and the Circle of Twelve are described without stat blocks |
| The Fringes of Tolkeen | 112-137 | adventure settings; 1 full NPC block (the Great Purple Mage, 120-122); quick stats for Old Matt and a vampire (126); Orb and Key of Solomon (129, plot items) |
| Tolkeen's allies | 136-139 | lore |
| Tolkeen's Dark Allies | 139-147 | Daemonix (139, named only); 5 creature blocks: Black Faerie (140-141), Brodkil (141-142), Neuron Beast (143-144), Thornhead Demon (145-146), Witchling (146-147) |
| Combat formations, maps | 148-151 | squad compositions (prose lists) and maps |
| Rifts Spell List | 152-160 | index to other books |

### Zero of these

- Classes: 0. `O.C.C. Skills`/`R.C.C. Skills` hits once, inside the Great
  Purple Mage's block (121); no `Attribute Requirement` or `Standard
  Equipment` label anywhere.
- Psionic powers: 0. `I.S.P.:` appears only in NPC and creature blocks; the CS
  psychics section (29) is a breakdown by type.
- Random tables: none that generate characters; percentile runs on 16, 21, 24,
  30, 44, 50 and 133 are effect or rumor tables inside prose.

## Classes

None defined. Dog Boys, Psi-Stalkers, CS psychics and Skelebots (26-29) are
tactics notes that point to the Rifts RPG, Coalition War Campaign and Psyscape
for the classes themselves.

## Catalog diff

Run against **production** (`--remote`), 2026-12-14, with
`node scripts/catalog-diff.mjs --remote --table <t> --entries <names>.json`
(names only, no `--compare`). No row in `gear`, `spells`, `vehicles`,
`creatures`, `notable_npcs` or `skills` cites this book.

The pattern: Rifts Book of Magic reprinted this book's magic, TW gear and
vehicles, and those reprints are what the catalog holds.

### spells (1566 rows): 29 entries, 0 missing

Returned matched 28, missing 1. The one miss is a false gap: River of Lava is
held as `Fire: River of Lava`. Held rows and their sources:

- 14 of the 15 ley line and rift spells: Book of Magic p.116-156. Ley Line
  Tendril Bolts: Rifts Ultimate Edition p.215.
- The 10 Spells of Legend: Book of Magic p.154-159, all level 15, with the
  P.P.E. the list on 37 prints (Blight of Ages 600, Blood and Thunder 770,
  Hivemind 350, Metropolis 1,600, Mystic Quake 420, Sanctuary 1,500, The
  Slowness 1,300, Steel Rain 360, Vicious Circle 350, Warrior Horde 1,100).
- The four Warlock spells restated on 46-47 (Tornado, Earthquake, River of
  Lava, Tidal Wave): held with element prefixes from Book of Magic, P.P.E. 60,
  50, 50, 80, the same as printed here.

### skills (524 rows): 1 entry, 1 missing

Knowledge of Magic (25) is not held. Nearest is `Lore: Magic` (Triax p.155).
This book prints it as a separate, free field skill for troops on the Tolkeen
front with its own base percentage and a bonus, so it is not the same row by
name or by number. Whether it becomes a new skill or stays a note is a ruling.

### gear (5736 rows): 113 entries, 9-12 missing

Returned matched 56, missing 57. Hand-checked: 31 of the 57 are false gaps,
held under a name without the `TW` prefix or in another spelling; 13 are
vehicle features (see *Schema*; the other two features were false matches); 1
is prose with no stats; 9 are certain gaps and 3 are unsettled.

| the book prints | the catalog holds | verdict |
|---|---|---|
| TW Demon Claws, Knucklebusters, Spin-Disk Shooters, Chainsaw, Rocket Staff | Demon Claws, Knucklebusters, Spin-Disk Shooter (2 rows), Techno-Wizard Chainsaw, Rocket Staff (Book of Magic p.317-327) | held |
| TW Jammer Pistol, Disrupter Gun, Starfire Pulse Cannon, Dragonfire Flamethrower, Firebomb, Flash Freeze Grenades, Shockstorm Landmine, Shadow Cloak | TW Jammer, TW Disrupter and the unprefixed names (Federation of Magic p.113-120) | held |
| TW Telekinetic Pistol, Telekinetic Assault Rifle, Psi-Tracker | TW TK Pistol, TW TK Assault Rifle, TW Psi-Bloodhound Psi-Tracker (Psyscape p.155-156) | held |
| TW-45 Revolver, Thundergun Revolver, Sapper Shotgun, Super-Six Carbine Rifle | TW-45 Six-Gun, TW Sapper (New West p.214-218), TW Thundergun, TW Super-Six Carbine (Book of Magic p.324-326) | held |
| TK-80 Heavy Machinegun, TW Goblin Bombs, the three flares | TK-80 Heavy Machine-gun, nine `Goblin Bomb:` rows, three `TW Flare:` rows (Book of Magic p.327-329) | held |
| TW Pump Style Water Pistol, Thieves Gloves, S.C.U.B.A. gear, Water Gun | the longer Book of Magic names (p.330-333); TW Watergun (Canada p.128) | held |
| Bio-Comp Monitor Implant, Language Translator (31-33) | Bio-Comp Monitor, Language Translator (Rifts Ultimate Edition); the other 8 prisoner implants and Containment Body Armor are held from Book of Magic p.276-279 | held; this book only describes their use on prisoners |
| Handcuffs and Restraints (31) | nothing | prose, no stats: not a row |
| the 7 reprinted Federation of Magic melee items, the 4 CS psionic devices | same names (Federation of Magic p.118-120; Psyscape p.154-155) | held |

Missing after the hand-check:

- The 7 legendary artifacts (37-48): The Book of Ten, Poor Yorick, The
  Thirteen Mysteries, Ironbane, The Founder's Stone, The Nine Rings of Elder,
  The Mobius. No row under any of these names.
- The Orb of Solomon and the Key of Solomon (129): plot items of one
  adventure; counted missing, recommended left out.
- TW Telekinetic (TK) Rifle (62) and TK-60 Light Machinegun (63): no row by
  those names. `TW TK-Machine-Gun` (Rifts Ultimate Edition p.137-138) may be
  the TK-60 restated; not compared.
- TW Light Flamethrower (64): the catalog holds `TW Flamethrower` (Psyscape
  p.156); not compared, so it may be the same item.

So 9 certain gaps (7 artifacts, 2 Solomon items) and 3 that need one
figure-by-figure comparison before they are called gaps.

### vehicles (964 rows): 15 defined, 6 missing

Held from Book of Magic p.337-346: the three Iron Juggernauts, both wing
boards (as `Wing Board: Turbo` and `Wing Board: Crescent`), TW Water Sled, TW
Hover Yacht, TW Underwater Ley Line Flyer, TW Underwater Scooter, and the sail
boat as `TW Self-Propelled Boat` (a false gap by name).

Missing: the Ram Rocket Wagon (88-90), and the five floater families (73-76):
Simple Air Chariots and Skiffs, Air Boats and Large Floaters, Self-Propelled
Sail Floaters, Motorized Floaters and Skiffs, Floater Platforms and Hover
Chairs. The floaters print price and M.D.C. ranges by size, not one stat block
each. The names on 68 (TK Flyers, Tree Trimmers, Sky Boats, Glittermount,
Ironhorse and the converted vehicles) are pointers to other books.

### creatures (981 rows): 5 defined, 0 missing

Black Faerie, Neuron Beast, Thornhead Demon and Witchling are held from Rifts
Sourcebook One (p.139-158) and Brodkil from Triax (p.220-221), all `rifts`.
The figures here were not compared with the held rows. Daemonix (139) has no
stat block in this book and no row.

### notable_npcs (1024 rows): 2 missing

The Great Purple Mage (120-122, full block) and Old Matt (126, quick stats)
are not held. The vampire's quick stats on 126 are an unnamed generic. Erin
Tarn and Emperor Prosek are held from Coalition War Campaign and have no stat
block here; King Creed, Corin Scard and the Circle of Twelve have none here
either.

## Extraction plan

Phase 4 costs money; everything above was free. The book is small once the
reprints are removed. Each batch is one PR.

1. Notable NPCs, 2, pp.120-122 and 126 (the Great Purple Mage, Old Matt), via
   `bestiary-sql.mjs`.
2. Gear, 7 legendary artifacts, pp.37-48, via `rows-sql.mjs`. Their powers are
   prose and their spells are already rows. Add the TK Rifle (62), TK-60 (63)
   and TW Light Flamethrower (64) to this batch if the comparison shows they
   are not held: 7-10 rows.
3. Vehicles, the Ram Rocket Wagon (88-90) with its locations and two weapon
   systems, and the floater families (73-76) if they are wanted as rows: 1-6,
   via `vessel-sql.mjs`.
4. Skill, 1, p.25 (Knowledge of Magic), via `rows-sql.mjs`, only if ruled a
   skill of its own.
5. Optional reconcile pass, no new rows: compare the three Juggernauts
   (80-88), the wing boards (76-79), the 15 ley line and rift spells (18-25)
   and the five creatures (139-147) against the held Book of Magic and
   Sourcebook One rows, and record any figure that differs.

What is deliberately left, with the reason for each:

- Letters, essays, timeline, Tolkeen and Freehold overviews, CS war plans,
  allies (7-17, 90-111, 136-139): lore.
- The Fringes of Tolkeen settings and the Solomon and Mobius adventures
  (49-51, 112-137): adventures and world information. The Orb and Key of
  Solomon go with them.
- Combat formations and maps (148-151): GM reference, squad lists without
  stats.
- Rifts Spell List (152-160): an index to other books.
- The 24-gun summary, the anti-vampire weapons, the Federation of Magic melee
  items and the Rifter 2 pointer list (52-54, 58-60): restated from other
  books and already held.
- Anti-magic tactics, Dog Boy, Psi-Stalker and Skelebot notes (25-31): rules
  prose with no row shape.

## Schema

Candidates for `BOOK-INGEST-AUDIT.md`, not filed:

- The 15 TW vehicle features (69-72: Chameleon Cloaking, Cleansing, Energy
  Disrupter, Environmental Hazard Defense, Float, Flight, Ley Line Booster,
  Impervious to Energy, Impervious to Fire, Mystic Alarm, Protective Energy
  Field, Shadow Cloaking, Sound Cloaking, Super-Stealth Mode, TW Weapon
  System) are add-ons with a P.P.E. cost and a credit cost each. No held row
  from Book of Magic covers them, and whether `gear` or `vehicles` can express
  a vehicle option was not checked. The diff matched two of the names to
  unrelated potion rows, which is a false match.
- Floater families price by size band with M.D.C. ranges; one vehicle row
  needs single figures.
- Artifact powers (prophecy, sealed spells, ring sets) are prose with no
  column.

## Rulings and what was not imported

Nate approved the import plan without changes on 2026-12-15. Taken on the
recommendation the same day:

1. Knowledge of Magic is a new skill row with its own base (20%, +5% per
   level) and its +10% bonus stated in the note, not added to the base. Not
   taken: a note on `Lore: Magic`.
2. The five floater families (73-76) are left out: they print price bands and
   M.D.C. ranges by size, not single figures.
3. No reconcile or compare pass against the held Book of Magic and Sourcebook
   One rows; on a value difference production wins. Not taken: the pass
   (batch 5).

Not imported, and why:

- The Orb and Key of Solomon (129): plot items of one adventure.
- The five floater families (73-76): ruling 2.
- The reconcile pass: ruling 3. No figure here was compared with a held row.
- Of the three TW guns found unsettled, the TW Light Flamethrower (64) is the
  held `TW Flamethrower` reprinted; the TK Rifle and TK-60 were imported in
  batch 2.
- The 15 TW vehicle features (69-72): a schema candidate (see *Schema*), not
  rows.
- The held reprints: the 15 ley line and rift spells, the Spells of Legend and
  Warlock spells, the reprinted TW gear and melee items, the prisoner
  implants, Containment Body Armor, the CS psionic devices, the Juggernauts,
  wing boards and water vehicles, and the five creatures.
- The Thirteen Mysteries (44-45): a prophecy table, not a row.

## Not verified

- Only the folio strips of printed 100 and 160 were rendered. Welded and
  corrupt pages were not rendered; item names on them came from the Contents
  and headings.
- Counts of Goblin Bomb kinds and of items inside the S.C.U.B.A. entry were
  not taken from the page.
- No figure in this book was compared with a held row.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-14 | `pal/docs/siege-on-tolkeen-surveys` | cache built (162 pp), survey written, offset +1 verified |
| 2026-12-15 | `pal/data/siege-on-tolkeen-1-npcs` | batch 1: 2 notable NPCs, the Great Purple Mage (120-122) and Old Matt (126), figures off page renders; `notable_npcs` 1024 -> 1026 in production; `~532` applied `--remote` before the merge |
| 2026-12-15 | `pal/data/siege-on-tolkeen-1-artifacts` | batch 2: 8 gear rows, six legendary artifacts (the Book of Ten, Poor Yorick, Ironbane, the Founder's Stone, the Nine Rings of Elder, the Mobius, 37-49) and two TW guns (TK Rifle 62-63, TK-60 Light Machinegun 63), figures off page renders. The Thirteen Mysteries (44-45) is a prophecy table, not a row; the TW Light Flamethrower (64) is the held TW Flamethrower reprinted; the Orb and Key of Solomon left out. `~533` applied `--remote` before the merge |
| 2026-12-15 | `pal/data/siege-on-tolkeen-1-ram-rocket-wagon` | batch 3: 1 vehicle, the Ram Rocket Wagon (88-90), with 6 locations and 3 weapon entries (the book numbers three weapon systems: the Ram Rocket as a cannon, the Ram Rocket itself, the short-range missiles), figures off page renders; `vehicles` 964 -> 965 in production. The five floater families (73-76) left out: they print price bands and M.D.C. ranges, not single figures. No app gap found. `~534` applied `--remote` before the merge |
| 2026-12-15 | `pal/data/siege-on-tolkeen-1-knowledge-of-magic` | batch 4: 1 skill, Knowledge of Magic (25), 20% +5% per level, `Technical`, `rifts`; the +10% bonus for troops and classes that fight magic is in the note, not the base. A different skill from `Lore: Magic`, which is untouched. No app gap found. `~535` applied `--remote` before the merge; book status `imported` |
