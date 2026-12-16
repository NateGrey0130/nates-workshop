# Rifts Coalition Wars: Siege on Tolkeen 6 - Final Siege — survey

**Status:** `imported` — every row the plan listed is in: 4 creatures, 9 vehicles and platforms, 43 notable NPCs and 2 gear rows (Dynamo Armor and the Quicksilver Mask). What was left, and why, is under *Extraction plan* and *Import close-out*. (2026-12-16)

**Rows citing this book:** gear 2, vehicles 9, notable_npcs 43, creatures 4

Slug `siege-on-tolkeen-6`. Cached 2026-12-14 from
`Rifts - Siege on Tolkeen 6 - Coalition Wars - Final Siege.pdf`, 226 PDF pages,
**text layer** (no OCR).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

Printed title: Coalition Wars, Rifts: Siege on Tolkeen Six; the back cover
calls it Chapter Six (of Six): Final Siege. First printing August 2001,
copyright 2001 (cache `p003`). Written by Kevin Siembieda, additional text by
Bill Coffin. Aliases the import will meet: `Siege on Tolkeen 6`,
`Siege on Tolkeen Six`, `Coalition Wars 6`, `Coalition Wars: Final Siege`,
`Final Siege`.

## Page offset

The slug is registered in `scripts/books.json` with the value below, which is
what the manifest measured and what this survey verified.

`page_offset: 1` - cache file page = printed folio + 1, so printed folio F is
`p<F+1>.txt` and `read-columns.py <F+1>`.

Checked by reading the folio rather than trusting the vote:

| cache page | folio printed on it | offset | how read |
|---|---|---|---|
| `p005` | 4 | +1 | render (Contents) |
| `p006` | 5 | +1 | render (Contents end, Quick Find) |
| `p011` | 10 | +1 | cache text |
| `p053` | 52 | +1 | cache text |
| `p101` | 100 | +1 | cache text |
| `p150` | 149 | +1 | cache text |
| `p201` | 200 | +1 | cache text |
| `p225` | 224 | +1 | cache text |

One region, no `page_offset_exceptions`: 196 cache pages carry a readable
folio in their text and every one reads cache page minus 1. **`printed_pages`
is 224** (last folio, cache `p225`). Cache `p001` (cover) and `p226` are
blank; `p002` is the warning and back-cover text, `p003` the copyright page,
`p004` credits and title. Blank or art-only pages inside the run: `p009`,
`p095`, `p136`, `p182`, `p192`, `p204` (quadrant maps and full-page art).
No page-count oddity found: no duplicate and no missing folio.

## Cache health

| key | cache pages | printed | where it matters |
|---|---|---|---|
| `welded_pages` | none | - | - |
| `corrupt_pages` | 5 (3), 6 (1), 106 (1), 110 (1), 111 (1), 139 (1), 145 (1), 181 (1), 187 (8) | 4, 5, 105, 109, 110, 138, 144, 180, 186 | 4-5 are Contents and Quick Find (read from a render here). **109-110 are inside Salkind's block and 144 inside Rexus's: render them and read the numbers off the image.** 105 is the Denwyn Ironheart / Rostigor Dur Grola boundary. 138, 180 and 186 are Freehold text and quadrant maps |
| `substituted_digits` | 66 pages | throughout | worst: cache p65 (8, Millipede Iron Juggernaut weapons), p46, p132, p159 (5 each), p56, p63, p68, p91, p121, p161 (4 each). The vehicle chapter (cache p053-p074) and most NPC blocks are affected. Read the token as the dice it must be; a render does not help |

## The book's authority tables

| page | table | states |
|---|---|---|
| **4-5** | *Content* | every section with its page; lists all 43 statted characters by name with alignment in parentheses, and every war machine and beast. Clean in a 150 dpi render; three glyph-corrupt characters in the cache text |
| **5** | *Quick Find* | 60-odd cross-references; maps the items that have no heading of their own to the NPC that carries them (Invisible Workshop to Glorissa Trenshire p.102, TW Cybernetics to Salkind p.110, Altara Warrior to Shora Kobe p.120, Scorpion Man to Vedder Nexus p.123, Mystic Kuznya to Anya Svetska p.99, Naruni to p.202) |
| **12** | CS invasion army stats and numbers | troop strengths by army; lore, not catalog rows |
| **41** | Tolkeen army stats and average experience level of troops | lore |
| **25-32** | three random tables | Table One inadvertent teleportation (p.25), Table Two spell magic backlash (p.28), Table Three random dimensional anomalies (p.29) |

The Contents is the authority for NPC names and it is clean. Headings inside
the chapters agree with it on every name checked except one spelling: the
Contents prints Gunnar Kilgor and the heading on p.130 prints Gunnar Kilgore.
The heading is the fuller reading; record the other as a variant.

**There is no experience table in this book**, and no O.C.C. or R.C.C.
definition block (zero `Attribute Requirement` hits over all 226 pages). Every
class an NPC holds is defined in another book.

Stats are printed once. Nothing in this book is printed twice, so there is no
second reading to reconcile against; the Book of Magic reprint of the two Iron
Juggernauts (already in the catalog) is the only independent copy of anything.

## Inventory

Counted by structure over all 226 cached pages (per-page marker counts:
`Alignment:`, `P.P.E.:`, `M.D.C. by Location`, `Mega-Damage:`, `Payload:`,
`Crew:`, `R.C.C. Skills`, `Experience Level:`), not by reading prose.

| section | printed pages | what is there |
|---|---|---|
| In the Shadow of Victory; the CS invasion force; General Holmes; the air strike | 6-18 | lore and chronology. CS army numbers p.12. No stat block (General Holmes and General Drogue have none) |
| Tolkeen Under Siege; layout of the siege | 18-23 | lore, four army maps (pp.21-23) |
| Tolkeen: City in Chaos; Space and Time Gone Mad | 24-33 | rules for failing magic and TW items on ley lines (pp.24-25), **3 random tables** (pp.25-32), ley line storms p.33 |
| Natural and military defenses; the Tolkeen Army | 33-43 | lore; Tolkeen army numbers p.41 |
| Tolkeen's Warlords | 43-51 | **4 NPC blocks**: Thadeus Grimm (43-45), Umbra (46-47), Firesol (47-49), Stygian (49-51) |
| Weapons (of Tolkeen) | 52-59 | **5 vehicle or emplacement blocks**: Portable Bunker (52-53), TW Volcan Wing (53-55), Volcan Flying Saucer (55-56), TW Sling Scout (56-57), TW Demon Barge (58-59). The Volcan Wing and Saucer are one docked unit with two `M.D.C. by Location` blocks and two weapon lists |
| Secret Weapons | 59-66 | **2 Iron Juggernauts**: Wing-Blade (59-62), Millipede (62-64, with 2 detachable rear robot fighters as weapon 7); **Dynamo Armor** (65-66), a TW armor with M.D.C. by location, 5 magic powers, 4 energy attacks and 5 drawbacks |
| Beasts of War | 66-80 | the role of Gargoyles with a Gargoyle and Gurgoyle stat summary (66-68); **4 animal-borne weapon platforms**: EGM Missile Bunker (68-69), Weapon Throne (69-70), Lightning Fortress (71-72), Beast Tank (72-73); **4 creature blocks**: Chatterling (73-74), Threno Bat-Thing (75-76), Wind-Water Sail Ray (76-78), Craaphery Demon Snake (78-79); the Unbidden and Vampires (p.80) are two short lore notes with no stats |
| Tolkeen NPCs: King Creed | 80-85 | **1 NPC block** (81-84), siege notes and three fates (84-85) |
| The Circle of Twelve | 86-117 | **12 NPC blocks**: Corin Scard (86-90), Mida Elektis (90-92), Malik Savant (92-96), Baarrtk Krror (96-99), Anya Svetska (99-101), Glorissa Trenshire (101-103), Denwyn Ironheart (103-105), Rostigor Dur Grola (106-107), Salkind (107-110), Cervega Klister (111-114), Kueda the Grey (114-115), Maxim Current (116-117). The Quicksilver Mask (p.113) is a rune artifact described inside Klister's entry |
| The Atlanteans | 117-124 | **4 NPC blocks**: Gyger (118-119), Shora Kobe (120-121), Mr. Slithers (122), Vedder Nexus (123-124) |
| The Hackers' Consortium | 125-131 | **4 NPC blocks**: Miramar (125-127), Gordo (127-128), Sgt. Felix Ashcroft (128-129), Gunnar Kilgore (130-131) |
| The Timewalkers | 132-135 | **2 NPC blocks**: Lord Balgazar (133), the Graycoats (134, one shared block for a squad of Temporal Warriors) |
| Freehold, City of Dragons | 136-140 | lore: population, state of the war, flight of the Dragon Kings, outer and inner city |
| Freehold NPCs | 140-172 | **16 NPC blocks**: Dragon Kings Tannhauser (141-143), Rexus (143-145), the Sleeper (146-148), Kaltaval the Weary (148-150); Dragon Princes Vargeld (150-152), Xevek (152-153), Shigen (154-155), Hurligeth (155-156); Dragon Heirs Pradgigor (157-158), Goezumi (159-160), Havolog (160-161), Nacaeder (162-163); Megaversals Prid Sigil (164-165), Thulan Kugan (166-167), Burkha the Magnificent (168-169), Soribold Vask (170-172) |
| City of Tolkeen | 173-203 | city gazetteer by quadrant with four maps (181, 186, 193, 198); population p.174; no stat block |
| War Stories; Hook, Line and Sinker adventures | 204-221 | adventure seeds; no stat block |
| Epilogue; final thoughts | 222-224 | lore |

Totals: **43 NPC blocks** (the back cover counts 44 characters; the 43
`Alignment:` blocks are every name the Contents lists, and the Graycoats block
stands for more than one man), **11 vehicle or platform blocks**, **4 creature
blocks** plus the Gargoyle summary, **2 stand-alone magic items**, **3 random
tables**.

### Spells: zero

Every `P.P.E.:` hit (57 pages) is a line inside an NPC or creature block. The
spell names in those blocks are lists of known spells with their costs, not
definitions. No block in the book has the spell shape (range, duration, saving
throw, P.P.E. cost under a spell name).

### Psionic powers: zero defined

Warlord Umbra's block (p.47) prints three Psi-Slayer class powers with I.S.P.
costs as one-line reminders; the class and its powers are Psyscape's.

### Skills: zero

No skill definition. `R.C.C. Skills` appears in four creature blocks and
`O.C.C. Skills` hits are NPC skill lists.

### Gear inside NPC blocks

NPC weapon lists restate catalog items with a one-line stat (Wilk's, Triax,
Northern Gun and Book of Magic TW weapons). A handful of one-off items exist
only as a paragraph inside their owner's block and nowhere else in the book:

| item | owner | page |
|---|---|---|
| Electrone symbiote, Bio-Electric Weapon Gauntlets, Bio-Harness, Bio-Wizard eye | Warlord Grimm | 44-45 |
| Ring of Elder, Ironbane, scrolls from the Book of Ten | Warlord Scard | 89-90 |
| Founder's Stone | Mida Elektis | 91-92 |
| TW Force Field Gauntlet, TW Radiant Sword Wristband, Portable TW E-Clip Charger, TW Multi-Optic Unit, prototype TW body armor | Malik Savant | 95-96 |
| TW Bionic Eye | Baarrtk Krror | 98-99 |
| Indestructible Golden Hammers and Tongs | Anya Svetska | 101 |
| Alien TW cybernetics | Salkind | 109-110 |
| Quicksilver Mask | Cervega Klister | 113 |
| Personalized CA-6C heavy armor | Vedder Nexus / Hackers | 124-125 |

Malik Savant's prototypes each carry a percentile glitch table.

## Classes

**None defined.** Classes the NPC blocks name, all defined elsewhere:
Psi-Slayer (Psyscape), Mystic Knight and Battle Magus (Federation of Magic),
Mystic Kuznya (Mystic Russia), Conjurer, Gunfighter (New West), Temporal
Wizard and Temporal Warrior, Altara Warrior Woman and Rulian Translator
R.C.C.s, Gray Seer, C'ro Demon Mage, plus core classes. On 2026-12-14
production held live classes named Psi-Slayer, Mystic Knight, Battle Magus,
Russian Mystic Kuznya, Conjurer, Gunfighter, Temporal Wizard, Temporal
Warrior, Blind Warrior Women (Altara) and Rulian Translator. Gray Seer was not
found by name (not checked further; it is not this book's to define).

### Chatterling: a creature that can be played, with no class block

The Chatterling entry (pp.73-74) prints `R.C.C. Skills`, P.P.E. and I.S.P.
formulas per level and says a player character starts at level one or two,
but it prints no attribute requirements, no experience table and names no
table to use. It goes in as a creature. The Gargoyle summary (p.68) does name
a table for player characters (the Psi-Stalker's), and is a restatement of
rows the catalog holds from Triax.

## Catalog diff

Run against **production** (`--remote`) on 2026-12-14. No row in `vehicles`,
`gear`, `notable_npcs` or `creatures` cites a source book containing
`Tolkeen`.

### notable_npcs: 43 missing, 0 false gaps

`node scripts/catalog-diff.mjs --remote --table notable_npcs --entries npcs.json`
returns **matched 0, missing 43** (1,024 rows in the table). Nearest
candidates are all unrelated names (smallest distances: Gordo to Mormo 2,
Rexus to Zeus 2, Xevek to Sebek 2, Gyger to Algor 3, Miramar to Murmur 3,
The Sleeper to The Slayer 3): none is the same character. A `LIKE` query for
Creed, Scard, Grimm, Umbra, Firesol, Stygian, Elektis, Savant, Tannhauser,
Balgazar, Holmes and Drogue returned no row. All 43 are new.

### creatures: 4 missing, 0 false gaps; 2 matched

**matched 2, missing 4** (981 rows). Gargoyle and Gurgoyle match the Triax
rows (`Rifts World Book 5: Triax and the NGR p.197-199`); this book's summary
adds nothing to import. Chatterling, Threno Bat-Thing, Wind-Water Sail Ray and
Craaphery Demon Snake are new; nearest candidates are unrelated (distance 4 to
10).

### vehicles: 9 missing, 0 false gaps; 2 matched

**matched 2, missing 9** (964 rows).

| the book prints | the catalog holds | action |
|---|---|---|
| Wing-Blade Iron Juggernaut (59-62) | `Wing Blade Iron Juggernaut`, Rifts Book of Magic p.346-347 | none; matched by alias. A later batch may compare values, on a value diff production wins |
| Millipede Iron Juggernaut (62-64) | `Millipede Iron Juggernaut`, Rifts Book of Magic p.347 | none |
| Weapon Throne | nearest `Warthrone` (distance 5) | different thing; new row |
| the other 8 | unrelated nearest | new rows |

### gear: 2 stand-alone items missing; NPC one-offs not decided

28 names were diffed (the 2 stand-alone items, the one-offs above that have a
name, and the catalog weapons the NPC lists restate): **matched 13, missing
15**.

| the book prints | the catalog holds | verdict |
|---|---|---|
| TW Shadow Cloak | `Shadow Cloak` (Federation of Magic p.120) | false gap |
| TW Scepter of Command | `Scepter of Command` (Federation of Magic p.118) | false gap |
| TW Spin-Disks Shooter | `Spin-Disk Shooter (Crossbow)` (Book of Magic p.321-322) | false gap |
| TW Knucklebusters | `Knucklebusters` (Book of Magic p.319) | false gap |
| TW Multi-Optic Unit | nearest `Eye: Multi-Optic Eye` | different (a TW headset, not a cybernetic eye); NPC one-off |
| Quicksilver Mask | nearest `Quicksilver (mercury)` | different; new |
| Dynamo Armor | nearest `Dragon Armor` | different; new |
| Ironbane, Ring of Elder, Founder's Stone | unrelated nearest | NPC one-offs; each is described as already famous, so an earlier Siege on Tolkeen volume may define it. Check those surveys before writing a row |
| TW Force Field Gauntlet, TW Radiant Sword Wristband, Portable TW E-Clip Charger, TW Bionic Eye, Bio-Electric Weapon Gauntlets | unrelated nearest | NPC one-offs |

The 13 matched are standard weapons already held from Triax, New West,
Africa, Psyscape, Federation of Magic, Book of Magic and Rifts Ultimate
Edition; nothing to do.

## Extraction plan

Phase 4 costs money; everything above was free. One batch is one PR.

1. **Creatures, 4** - pp.73-79 (Chatterling, Threno Bat-Thing, Wind-Water
   Sail Ray, Craaphery Demon Snake). `bestiary-sql.mjs`. Each has an
   `M.D.C. by Location` block and natural attacks. Cache p074-p080; digits
   substituted on p074.
2. **Vehicles and platforms, 9** - pp.52-59 and 68-73 (Portable Bunker, TW
   Volcan Wing, Volcan Flying Saucer, TW Sling Scout, TW Demon Barge, EGM
   Missile Bunker, Weapon Throne, Lightning Fortress, Beast Tank), with
   locations and weapons. `vessel-sql.mjs`. Re-run the diff first; compare the
   two matched Iron Juggernauts (pp.59-64) against their Book of Magic rows in
   the same batch and report differences rather than writing them. The column
   order on pp.72-73 interleaves the Lightning Fortress and Beast Tank lists
   in the cache: read those two from `read-columns.py` or a render.
3. **Notable NPCs, Tolkeen command, 17** - pp.43-51 and 80-117 (4 Warlords,
   King Creed, the Circle of Twelve). `bestiary-sql.mjs`. Render pp.109-110
   (Salkind). Malik Savant's block runs five pages.
4. **Notable NPCs, Tolkeen others, 10** - pp.117-135 (4 Atlanteans, 4
   Hackers, Lord Balgazar, the Graycoats). `bestiary-sql.mjs`.
5. **Notable NPCs, Freehold, 16** - pp.140-172 (4 Dragon Kings, 4 Princes, 4
   Heirs, 4 Megaversals). `bestiary-sql.mjs`. Render p.144 (Rexus).
6. **Gear, 2 certain** - Dynamo Armor (pp.65-66) and the Quicksilver Mask
   (p.113). `rows-sql.mjs`. Whether the NPC one-offs (about 12 named items,
   table above) become gear rows or stay in their owner's equipment prose is
   Nate's call; the default here is that they stay with the NPC. This batch
   can ride with batch 2 if it stays at two rows.

What is deliberately left, with the reason for each:

- Chronology, army movements, siege layout, defenses, both cities'
  gazetteers, maps, epilogue (pp.6-43, 136-140, 173-203, 222-224) - world
  information, not catalog rows.
- War Stories and the Hook, Line and Sinker adventures (pp.204-221) -
  adventures are not imported.
- CS and Tolkeen army numbers (pp.12, 41) - no table holds them.
- The three random tables and the failing-magic rules (pp.24-33) - GM rules
  for one setting event; no table holds a random table.
- Gargoyle and Gurgoyle summary (pp.66-68) - restates Triax rows the catalog
  holds.
- The Unbidden and Vampires notes (p.80) - no stats; pointers to other books.
- Wing-Blade and Millipede Iron Juggernauts - held from Book of Magic.
- Catalog weapons restated in NPC lists - held.
- Generals Holmes and Drogue - no stat block in this book.

### What the schema may not express

Candidates for `BOOK-INGEST-AUDIT.md`; none filed, none checked against the
menu.

- **Animal-borne platforms.** The EGM Missile Bunker, Weapon Throne,
  Lightning Fortress and Beast Tank are weapon platforms carried or pulled by
  a living creature that has its own M.D.C. and attacks; speed and the
  creature's stats belong to the beast, not the vehicle row.
- **A docked pair.** The TW Volcan Wing and Saucer are two craft with
  separate crews, locations and weapons that fly joined or apart.
- **A vehicle weapon that is itself a vehicle.** The Millipede's two rear
  robot fighters detach (already true of the Book of Magic row).
- **Percentile glitch tables on an item.** Malik Savant's prototypes and the
  Dynamo Armor's drawbacks are per-use random outcomes.
- **An item that grants spell knowledge, P.P.E. and a false alignment.** The
  Quicksilver Mask and the Dynamo Armor both carry a spell list and a P.P.E.
  pool.
- **One NPC row for a squad.** The Graycoats share one block.
- **A creature with R.C.C. skills and no class.** The Chatterling.
- **Dragons far above the hatchling table.** Levels 16 to 26 with M.D.C. of
  6,100 to 10,000 are plain numbers and should store, but the level column
  should be checked for a cap before batch 5.

## Import close-out

The plan (`tolkeen-6-final-siege`) was approved by Nate on 2026-12-15 with the
recommended option on every ruling. The choices it took:

- **Gear: two rows only.** Dynamo Armor and the Quicksilver Mask are the only
  gear rows from this book. Every NPC one-off item (the table under
  *Gear inside NPC blocks*, about 12) stays in its owner's equipment prose.
  Not taken: about 12 more gear rows.
- **Ironbane, the Ring of Elder and the Founder's Stone** are Siege on
  Tolkeen 1's artifacts (plan `tolkeen-1-sedition`, its artifacts batch), so
  no row here; each is a mention in its owner's prose.
- **Only genuine gaps.** A name production already held from any book was
  skipped, not re-imported in this book's version.
- **The Graycoats are one row**, as the book prints one block for the squad.
- **The Volcan Wing and Saucer are two rows** naming each other
  (`BOOK-INGEST-AUDIT.md` F167).
- **No Iron Juggernaut comparison.** The Wing-Blade and Millipede stay held
  from Book of Magic; their values were not compared with this book's.
- **NPC one-offs are prose** in their owner's row, never gear.

What was not imported, with the reason under *Extraction plan*: the lore,
both gazetteers and the maps; the War Stories and Hook, Line and Sinker
adventures (printed 204-221); the CS and Tolkeen army numbers (printed 12 and
41); the three random tables and the failing-magic rules (printed 24-33); the
Gargoyle and Gurgoyle summary (printed 66-68); the Unbidden and Vampires notes
(printed 80); the two held Iron Juggernauts; Generals Holmes and Drogue, who
have no stat block.

The gear batch's gap, a worn item that grants spells, a P.P.E. pool and
bonuses, is `BOOK-INGEST-AUDIT.md` F168. The Dynamo Armor's mobility
penalties are the shape F161 already records.

## Unverified

- Page ranges come from the Contents render plus the position of each block's
  first identity line in the cache; block ends were not read page by page.
- The count of NPC one-off items (about 12) is from a pattern scan of item
  paragraphs, not a full read of all 43 blocks.
- The back cover's count of 44 characters against 43 blocks was not chased
  further.
- Whether earlier Siege on Tolkeen volumes define Ironbane, the Ring of Elder,
  the Founder's Stone or the Book of Ten scrolls was not checked.
- `node scripts/source-coverage.mjs --remote`, run 2026-12-16 before this
  book's gear batch was applied, printed `siege-on-tolkeen-6  56 / 0` (56
  traceable rows, none other), and `siege-on-tolkeen-6  58 / 0` after it.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-14 | `pal/docs/siege-on-tolkeen-surveys` | cache built (226 pp), survey written, offset +1 verified |
| 2026-12-16 | `pal/data/siege-on-tolkeen-6-creatures` | batch 1: 4 creatures (one playable, the Chatterling) with 17 attacks, `~552-siege-on-tolkeen-6-creatures.sql`; catalog-diff --remote that day matched 0 of the 4. The Sail Ray's war fittings and the Craaphery control vehicle stay prose in each description |
| 2026-12-16 | `pal/data/siege-on-tolkeen-6-tolkeen-weapons` | the 5 Tolkeen weapons of printed 52-59 as 5 vehicles with 38 locations and 12 weapons, `~553-siege-on-tolkeen-6-tolkeen-weapons.sql`; catalog-diff --remote that day matched 0 of the 5. The Volcan Wing and Saucer are two rows naming each other (`BOOK-INGEST-AUDIT.md` F167); the Portable Bunker, with no locomotion, is `vehicle_class` `other`. The two Iron Juggernauts stay held from Book of Magic, not compared |
| 2026-12-16 | `pal/data/siege-on-tolkeen-6-beast-platforms` | the 4 animal-borne weapon platforms of printed 68-73 as 4 vehicles (`vehicle_class` `other`) with 18 locations and 13 weapons, `~554-siege-on-tolkeen-6-beast-platforms.sql`; catalog-diff --remote that day matched 0 of the 4 (the Weapon Throne is not the Warthrone). Each carrier's own stats are not printed with the platform, so its speed rule and what it adds stay prose in the row; the Lightning Fortress and Beast Tank lists, interleaved in the cache on printed 72, were split by item numbering |
| 2026-12-16 | `pal/data/siege-on-tolkeen-6-warlords-creed` | the four Warlords (Thadeus Grimm, Umbra, Firesol, Stygian, printed 43-51) and King Robert Creed (printed 81-84) as 5 notable NPCs with 32 attacks, `~555-siege-on-tolkeen-6-warlords-creed.sql`; catalog-diff --remote that day matched 0 of the 5. Grimm's Electrone, gauntlets, Bio-Harness and Bio-Wizard eye and Umbra's Psi-Slayer powers stay prose in each row; restated catalog weapons and spells are prose, not catalog rows. Warlord Scard is batch `-6-circle-a` |
| 2026-12-16 | `pal/data/siege-on-tolkeen-6-circle-a` | the first six of the Circle of Twelve (Warlord Corin Scard, Mida Elektis, Malik Savant, Baarrtk Krror, Anya Svetska, Colonel Glorissa Trenshire, printed 86-103) as 6 notable NPCs with 34 attacks, `~556-siege-on-tolkeen-6-circle-a.sql`; catalog-diff --remote that day matched 0 of the 6. Savant's five TW prototypes, Krror's TW Bionic Eye, Svetska's hammers and tongs and Trenshire's Invisible Workshop stay prose in each row; Scard's Ring of Elder and Ironbane and Elektis's Founder's Stone are book 1's artifacts, named in the owner's prose only. Denwyn Ironheart onward is batch `-6-circle-b` |
| 2026-12-16 | `pal/data/siege-on-tolkeen-6-circle-b` | the last six of the Circle of Twelve (Denwyn Ironheart, Rostigor Dur Grola, Salkind, Cervega Klister, Kueda the Grey, Maxim Current, printed 103-118) as 6 notable NPCs with 27 attacks, `~557-siege-on-tolkeen-6-circle-b.sql`; catalog-diff --remote that day matched 0 of the 6. Printed 109-110 (glyph-corrupt, Salkind) were read off a render and agree with the text layer. Salkind's Drolian TW cybernetics and Klister's Quicksilver Mask stay prose in each row (the Mask's gear row is batch `-6-dynamo-quicksilver`); Ironheart's TW Deathbringer Sword has no printed stats and is a mention only. The Atlanteans from printed 117 are batch `-6-atlanteans-hackers` |
| 2026-12-16 | `pal/data/siege-on-tolkeen-6-atlanteans-hackers` | the Atlanteans (Gyger, Shora Kobe, Mr. Slithers, Vedder Nexus, printed 117-125), the Hackers' Consortium (Miramar, Gordo, Sgt. Felix Ashcroft, Gunnar Kilgore, printed 125-132) and the Timewalkers (Lord Balgazar, the Graycoats, printed 133-134) as 10 notable NPCs with 41 attacks, `~558-siege-on-tolkeen-6-atlanteans-hackers.sql`; catalog-diff --remote that day matched 0 of the 10 (the nearest, Slither, is a Three Galaxies NPC). The Graycoats are one row for the squad, as the book prints one block; Gyger's Dragon Rod and Nexus's personalized CA-6C armor stay prose in each row; Kilgore is the heading's spelling (the Contents prints Kilgor). Freehold from printed 136 is batches `-6-dragon-kings-princes` and `-6-heirs-megaversals` |
| 2026-12-16 | `pal/data/siege-on-tolkeen-6-dragon-kings-princes` | Freehold's Dragon Kings (Tannhauser, Rexus, the Sleeper, Kaltaval the Weary, printed 141-150) and Dragon Princes (Vargeld, Xevek, Shigen, Hurligeth, printed 150-157) as 8 notable NPCs with 49 attacks, `~559-siege-on-tolkeen-6-dragon-kings-princes.sql`; catalog-diff --remote that day matched 0 of the 8. Printed 144 (glyph-corrupt, Rexus) was read off a render. Levels are stored as printed, 8 to 26 (Kaltaval at 26 reads back unchanged: the level column has no cap). Kaltaval and Vargeld point to Tannhauser's spell list, as the book does; restated weapons, TW devices, the Sleeper's arrows and armor and Vargeld's wand stay prose in each row. Freehold lore (136-140) is not imported; the Dragon Heirs and Megaversals from printed 157 are batch `-6-heirs-megaversals` |
| 2026-12-16 | `pal/data/siege-on-tolkeen-6-heirs-megaversals` | Freehold's Dragon Heirs (Pradgigor, Goezumi, Havolog the Miserable, Nacaeder, printed 157-163) and Megaversals (Prid Sigil, Thulan Kugan, Burkha the Magnificent, Soribold Vask, printed 164-172) as 8 notable NPCs with 52 attacks, `~560-siege-on-tolkeen-6-heirs-megaversals.sql`; catalog-diff --remote that day matched 0 of the 8 (1,138 rows). Levels are stored as printed, 6 to 10 (Vask's is his Ley Line Walker level). Goezumi's Speak American 98% (printed 160) and Vask's Botany 98% (printed 171), dropped at a line end in the text layer, were read off renders. Restated weapons, TW devices and one-off magic items stay prose in each row. The City of Tolkeen gazetteer from printed 173 is not imported |
| 2026-12-16 | `pal/data/siege-on-tolkeen-6-dynamo-quicksilver` | batch 6, the book's last: Dynamo Armor (printed 65-66) and the Quicksilver Mask (printed 112-114, its block running from Cervega Klister's entry) as 2 gear rows, `~561-siege-on-tolkeen-6-dynamo-quicksilver.sql`; catalog-diff --remote that day matched 0 of the 2 (nearest Dragon Armor and Quicksilver (mercury), both different). The Armor's spells, P.P.E. pool, energy attacks and five defects and the Mask's 177 spells, bonuses and P.P.E. store are prose in each description (`BOOK-INGEST-AUDIT.md` F168). The Millipede's weapons ending on printed 65, the Gargoyle summary from printed 66 and the rest of Klister's block are not in this batch. The book is `imported` |
