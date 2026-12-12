# Rifts Index & Adventures, Volume Two — survey

**Status:** `imported` — a 74-page multi-book index of fourteen Rifts books (printed 4-77) followed by 50 pages of adventures (printed 79-128). The index holds no stat blocks and nothing importable. The adventures' fifteen notable NPCs shipped in `~520-index-adventures-2-npcs.sql`, and its four creatures and five items of gear in `~530-index-adventures-2-creatures.sql` and `~531-index-adventures-2-gear.sql`, each applied `--remote` before its merge. Every item of the extraction plan below is in; what was left out, and why, is under *Rulings* and *What was not imported*. (2026-12-11)

**Rows citing this book:** gear 5, notable_npcs 15, creatures 4

Slug `index-adventures-2`. Cached 2026-12-07 from
`Rifts- Adventure Sourcebook- Rifts Index & Adventures- Volume Two.pdf`, 130 PDF
pages, **text layer**. No scan, no OCR. First printing December 1997, Palladium
Books, catalog no. 831, ISBN 1-57457-008-0, $12.95 (printed 2 and the back
cover, cache p130).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

**Read from `scripts/books.json`**: `page_offset: 1`, `printed_pages: 128`.
Cache file page = printed folio + 1, so printed folio F is `p<F+1>.txt` and
`read-columns.py <F+1>`. Verified by folio on renders at seven points: cache
p002 reads 1, p005 reads 4, p015 reads 14, p053 reads 52, p071 reads 70, p089
reads 88 and p111 reads 110. One region, no exception. Cache p001 is the front
cover and p130 the back cover; printed pages run 1-128.

Published year: the copyright page (printed 2, cache p003) gives the first
printing as December 1997 with a 1997 copyright, so the registry carries
`published: 1997`, read from the book.

Cache health, from the manifest, and what a render showed:

- **Pages with no text, all art or covers**: p015, p053, p071, p079, p089 and
  p111 are full-page black-and-white illustrations (printed 14, 52, 70, 78, 88
  and 110), and p130 is the back cover. They are not scans of lost text. p001
  is the front cover, also art.
- **Corrupt glyphs** (p002, p005, p063, p113): rendered. They are stray
  line-art specks and dotted leaders that the extractor read as characters, not
  damaged text. p063 is the Arkhon weapons heading of Appendix 10, whose first
  line carries two stray marks beside a clean heading; p113 holds one stray
  mark; p002 is the warning page. **None hides a number.**
- **Welded columns** (p005, p037): p005 is the contents and book-abbreviation
  page and its two columns are interleaved in the cache, so the abbreviation
  legend and the first run of the Adventures category must be read off a
  render. p037 is an index page whose two columns are welded; reading order
  there is wrong, entries are intact.
- **Letters in digit slots**: nine pages (p060, 080, 083, 092, 093, 112, 122,
  124, 129). In the adventures they are dice expressions (a 1 read as a letter
  in a 1D6x10) and read as such.
- **Every other index page reads clean.** The index pages p006-p078 carry
  their two columns as one run of entry-then-citation lines, which parses
  directly; the citations are in the same ink as the entries.

## The book's authority tables

This is an index, so the book has one authority and it is the book itself.

| page | table | states |
|---|---|---|
| 4 | **Book Abbreviations** | the legend for every citation in the index, fourteen abbreviations |
| 4 | Appendices list | thirteen appendix categories and where each begins |
| 4-5, 5-6 | the *Adventures* category of the main index | where the adventures of other books sit |
| 49-77 | Appendices 1-13 | page citations by item type (see Inventory) |

### The abbreviation legend (printed 4)

Each index entry cites `<abbreviation>/<pages>` and this legend is the whole
key. Abbreviations printed there, with the repo slug each one corresponds to:

| abbr | book as printed | repo slug |
|---|---|---|
| CSN | Coalition Navy | `coalition-navy` (cached, registered by other work) |
| CWC | Coalition War Campaign | `cwc` |
| GM1 | Game Master Reference Screen | none (a screen and adventure pack) |
| JUI | Juicer Uprising | `ju` |
| MEC | The Mechanoids | `mechanoids` (cached, registered by other work) |
| RFT | Rifts (the core RPG) | `rue` / `rifts-core` |
| WES | New West | `new-west` |
| PH2 | Phase World Sourcebook | `phase-world-sourcebook` |
| DX1 | Rifts Index Volume I | none (not in the repo) |
| JPN | Rifts Japan | `japan` |
| LST | Rifts Lone Star | `lone-star` |
| SEA | Rifts Underseas | `underseas` |
| SA2 | South America: 2 | `south-america-2` |
| SPR | Spirit West | `spirit-west` |

Two screen sub-references are legended with a double asterisk: `GM1/R1` points
into the Game Master's Reference Screen and `GM1/M1` into the Magic & Psionics
Screen; they appear as `GM1/R3`, `GM1/M2-M4` and so on.

**The legend is incomplete.** Appendix 13 and a few other pages cite four
abbreviations the legend never lists: `CB1` (42 citations, pp.62-81 of its
book), `AFR` (72), `ATL` (22) and `ENG` (26). They sit on the magic and
psionics lists and match the registry's `cb1`, `africa`, `atlantis` and
`england`; that is an inference from the registry, not something the book says.
One printed citation reads `APR/199-200` (cache p058, among the Spirit West
power armor); it is a misprint or misread for `SPR`.

**DX1 is the first volume of this index**, which carries its own adventures
(cited at pp.47-95, e.g. a Skelebot entry at 87-88). The index leans on it: 116
lines say to see Index Volume I for a category, the book's way of saying which
material it left to the earlier volume.

**Page numbers in citations are the cited book's printed pages, not this
book's.** A reader looking for `SPR/25` wants page 25 of Spirit West. The
citations are an authority for where a thing is printed in those books, not for
what it says, and nothing in this volume carries a value the cited book does
not.

Printing slips noticed in the citations (kept, not corrected): `DX/94` with the
1 missing, `GM/48-50`, `GM 1/6-27` with a space, and a range printed `125127`
with its hyphen lost for the FASSAR-20 entry. A misread folio in this index
cannot be told from a misprint without the cited book.

## Inventory

Counted by structure over all 130 cached pages. Citation counts are a pattern
count of `<abbreviation>/<page>` tokens over cache p005-p078, so they are
approximate: a page range split over two lines or a citation misread by the
extractor moves the count by a few.

| section | printed pages | what is there |
|---|---|---|
| covers, warning, copyright, credits | 1-3 (front, back cover) | credits: index compiled by Craig Crawford; adventures by Kevin Krueger, Eric Thompson, Christopher Jones and Craig Crawford. No rows |
| Multi-Book Index, A-Z | 4-48 (art on 14) | about 3,020 citations. Letter dividers read as printed 4 (A), 10 (B), 20 (D), 22 (E), 24 (F), 25 (G, H, I), 26 (J), 28 (K), 29 (L), 31 (M), 34 (N), 37 (P), 39 (Q, R), 45 (T), 46 (V), 48 (W-Z); C, O, S, U and W dividers are lost to the extractor |
| *Adventures* category | 4-5 | about 100 adventure and adventure-idea entries across the fourteen books, 22 of them from `DX1`; the rest `GM1`, `CWC`, `JUI`, `LST`, `MEC`, `PH2`, `SA2` |
| Appendix 1, Body Armor | 49-50 | about 80 citations |
| Appendix 2, Equipment | 50-51 (art 52) | about 110 |
| Appendix 3, Monsters | 53-54 | about 90 |
| Appendix 4, O.C.C.s | 54-56 | about 160 |
| Appendix 5, Power Armor | 56-57 | about 60 |
| Appendix 6, R.C.C.s | 57-58 | about 90 |
| Appendix 7, Robots | 58-59 | about 20 |
| Appendix 8, Robot Vehicles | 59-60 | about 10 |
| Appendix 9, Vehicles | 60-62 | about 150 |
| Appendix 10, Weapons | 62-66 | about 325 |
| Appendix 11, Magical Items | 66-67 | about 110 |
| Appendix 12, Skills | 67-69 (art 70) | about 190 |
| Appendix 13, Spells/Psionics | 71-77 (art 78) | about 525; the largest, by tradition and level, and the only appendix that cites the four unlisted abbreviations |
| Hook, Line & Sinker | 79-87 | 22 short adventure hooks, three authors (below) |
| Missouri riverboat adventure | 89-98 | one adventure, five parts, with its cast of nine and three cargo items |
| Adventure in the Big City | 99-108 | one adventure, set in the 'Burbs of Chi-Town; two stat blocks |
| The OBERMAX Imperative | 109, 111-128 (art 110) | a three-episode adventure with twelve numbered scenes and five stat blocks |

Citation totals by book over the whole index, by the same pattern count: SPR
617, WES 609, JPN 597, SEA 473, CWC 472, LST 410, SA2 365, JUI 344, PH2 292,
CSN 257, MEC 115, GM1 112, RFT 77, DX1 51, and the four unlisted: AFR 72, CB1 42,
ENG 26, ATL 22. About 4,950 in all. The appendix-sorted lists give names and
pages for items from those books by type; a few entries print only a name with
the citation on a second line, and sub-entries (a power armor's variants, a
spell's levels) are indented under a parent.

The appendix numbering the contents prints runs 1 to 13; the extractor garbled
two of the contents lines (Appendix 6, R.C.C.s and 7, Robots), and the render
reads them clean.

### The adventures in detail

**Hook, Line & Sinker, printed 79-87.** The format is a three-part sketch: a
hook (where the party is), a line (an opportunity) and a sinker (the twist);
the book explains it on printed 79. Twenty-two entries:

| author | printed pages | entries |
|---|---|---|
| Craig Crawford (8) | 79-82 | The Night Lights, Now You See Them..., The Forest Has Eyes, Nano-Pneumonia, And Then There Were None..., "Howdy Pardner", Enemy of My Enemy, Gone Fishin' |
| Eric Thompson (5) | 82-85 | Monster Hunting, A Friendly Face, The Boogie Man, Crossed Wires, What? Mechanoids, Again? |
| Christopher Jones (9) | 86-87 | The Mark of the Wolverine, Naruni's Revenge, The Bandito Hunters, The Simvan's Prey, The Preacher, The Big Race, Fire and Brimstone, Suburban Nightmare, Refugees |

Stat-bearing items in this section: a captain, **Tiberius Kent** (10th level
sailor, printed 82), the **Serpent** that hunts Lake Ontario (a monster block,
printed 82), and an **unnamed shape-changing predator** (printed 80-81, 7th
level Mind Melter powers, M.D.C. 2D10x4+24, no name given in the text). Bill,
the Old West drifter of "Howdy Pardner", is given by reference to the Codling
statistics in Conversion Book Two (CB2/16-17) plus the spells of a 12th level
air warlock, with no block of his own. The Night Lights (printed 79) are given
as prose with a 1D6x10 M.D.C. line. The Baal-Rog of Monster Hunting and the
Naruni Repo-bot are cited to other books.

**The Missouri riverboat adventure, printed 89-98.** The PDF carries no title
text for it and no byline: its first page, printed 89, opens on a Set-Up
heading, and the printed 88 before it is a full-page illustration. The party is
sold a map to a sunken pre-Rifts cargo ship on the Missouri River and a
Coalition team trails it. Parts: One, A Promise of Riches (89); Two, The
Missouri Belle (89-90); Three, To the Wreck (90); Four, Diving for Treasure
(91); Five, Caught (91-92); then Non-Player Characters of Note (92-98).

- **Cast, nine named NPCs with stat blocks**, each with an experience level:
  Ezekiel Watson (6th level saloon bum, 92-93), Major Garrett Benford (6th level
  military specialist, 93-94), 2nd Lieutenant Aidan Landers called Whisper (5th
  level ranger, 94-95), 2nd Lieutenant Lawrence Grisham (4th level commando,
  95), Sergeant 1st Class Olivar McKabe (3rd level commando, 96), Lieutenant
  (jg) Ben Jackson (4th level nautical commando specialist, 96-97), Petty
  Officer First Class Nicholas Sellen (3rd level nautical commando specialist,
  97), Command Sergeant Major Thomas James (4th level special forces, 97-98) and
  Sergeant 1st Class Natan Handal (4th level special forces, 98). Gideon
  Roberts and Rachel Sinclair, who open the adventure, have no block.
- **Creatures, two combat blocks that point at other books**: a water serpent
  (printed 90, full statistics at Coalition Navy pages 110-111) and an Ukt
  water serpent (printed 91, full statistics at Spirit West pages 125-126).
  Production already holds the Ukt as `Ukt Water Serpents`.
- **Gear, three items** (printed 92, *The Cargo*): a pre-Rifts laser pistol, a
  laser rifle and a medium environmental body armor, each with weight, damage,
  range, payload or M.D.C. by location and a black-market value (22,000, 45,000
  and 42,000 credits). The weapons carry two damage settings, S.D.C. and M.D.
- Everything else, the boat, the wreck and the cargo suggestions, is prose.

**Adventure in the Big City, printed 99-108**, by Eric Thompson (printed 99).
Played in the 'Burbs of Chi-Town; a serial killer, a rumoured cult, a sheriff
and a travelling carnival. Scenes: meeting the sheriff, the drunk, the bar, a
day at the carnival, finding the cult, the secret and confronting the killer.
**Two stat blocks**: Sheriff Patrick James Klinesbrough (8th level gunfighter,
107) and the Grand Knight, a converted psychotic (4th level Crazy, horror factor
12, 108). The carnival's fee lists and the bar's prices are prose lists, not
rows.

**The OBERMAX Imperative, printed 109 and 111-128**, by Kevin E. Krueger. Three
episodes, each with a single-adventure and a multi-venture set-up and ending,
and numbered scenes 1.1-1.4, 2.1-2.4 and 3.1-3.4, for characters of 2nd to 6th
level. Chi-Town under martial law, a Federation of Magic mage, a CS colonel, a
vial of a transmuting serum and a stolen Skylifter. Printed 123 opens the Cast
of Characters:

- **NPCs with stat blocks, three**: Colonel Avery Mayfair (8th level Coalition
  military specialist, 124); Carathrax of Tower Nebh, a human psychic mutant
  (12th level Techno-Wizard and a second warlock-level class, 124-125); and
  Descartes, a mutant rat from Lone Star (4th level Mutant Rat R.C.C., 126-127).
- **Monsters, two blocks**: the Beta-9, a human mutant monster (127) and the
  Drulluk, a hammerhead saurian that Carathrax breeds (128).
- **Typed groups described in prose**: the dragonmen warriors in power armor
  (127; 150 M.D.C. armor with leap, teleport and silent movement), the ghouls
  beneath the ziggurat (128) and the Skylifter's CS troops (128).
- **Gear, three items without a price**: the handjaws wrist gauntlet (128), a
  Techno-Wizard ion assault rifle (127, 4D6 M.D.) and the green metal container
  that holds the serum (112). A table of the serum's effects on each race is on
  printed 123.
- The Demon Locust that appears in the final chase is the Coalition
  helicopter, already in production as `Demon Locust Combat Helicopter`; it is
  not the creature in `Demon Locusts`.

### Zero in this book

- **No O.C.C. or R.C.C. is defined.** The only class-shaped blocks are the
  Mutant Rat R.C.C. level given to Descartes, which is the Lone Star R.C.C.,
  and the experience-level labels (gunfighter, crazy, commando) on NPCs. A scan
  for `O.C.C. Skills`, `R.C.C. Skills`, `Attribute Requirement` and
  `Standard Equipment` over all 130 pages returned zero hits; the only
  `O.C.C.:` lines are on printed 127-128 and read `None; animal`.
- **No spells, no psionic powers and no skills are defined.** Appendices 12 and
  13 are citation lists. A scan for `P.P.E. Cost`, `Level:` as a line opener and
  `Range:` in the adventures returns nothing that is a spell.
- **No vehicles or robots are defined** in the adventures; the Skylifter, the
  CS Mark V APC and the Demon Locust are cited, not statted.
- **No tables of game value in the index**: a citation list has no values to
  reconcile.
- How checked: `Alignment:` opens a line on 16 pages, all between printed 81
  and 128; `Horror Factor` on 7; `Level of Experience` or `Experience Level`
  on 14, again all in the adventures. None of these
  markers occurs on any page of the index, printed 4-77.

## Classes

None. No playable class is defined, so there is no class table, no id
collision to rule on and nothing to leave out as NPC-only by the book's own
rule. The index's Appendix 4 and Appendix 6 do list the O.C.C. and R.C.C. names
of the fourteen books with their pages; that is a cross-check against the other
books' surveys, not an import.

## Catalog diff

Run against **production** (`--remote`) on 2026-12-07 with the three
catalog tables the adventures could land in. Nothing in the index is importable,
so no diff was run for it; a citation list has no row shape, and importing it
would store page numbers of books held elsewhere.

### notable_npcs: 0 matched, 18 missing, no false gaps

`node scripts/catalog-diff.mjs --remote --table notable_npcs --entries <18 names>`
returns **matched 0, missing 18** of 975 rows. The probe list was the fifteen
named stat blocks above plus Bill, Aidan Landers listed separately from his
call sign Whisper, and the dragonmen warriors as a type. No nearest match is the
same person; the closest are `Piper` for Whisper (distance 3), `Hecate` for
Descartes (4) and `Panath` for Carathrax (5), none of them related. A direct
`LIKE` probe for Mayfair, Carathrax, Descartes, Kent, Benford, Klinesbrough,
Whisper and Grand Knight returned only two unrelated rows (`Jacob Whispering
Wind`, `Whispering Maiden`). `Bill Borshenko` and `Polt the Baal-Rog` are held
and are other books' people; Bill the Old West drifter has no row.

### creatures: 1 matched by alias, 9 missing, one false gap

`catalog-diff.mjs --remote --table creatures` returns **matched 1** (the Ukt
water serpent, held as `Ukt Water Serpents`, an alias match and a reprint from
Spirit West) and **missing 9** of 937 rows. Hand-checked:

| book prints | nearest in catalog | verdict |
|---|---|---|
| Water Serpent (printed 90) | `Tiger Serpent`, `Serpents` | no `Water Serpent` row; it belongs to Coalition Navy (CSN pp.110-111), a book registered by other work, so left for that book |
| Lake Ontario Serpent (82) | `Ukt Water Serpents` | different creature (a lake predator with a 1,500 M.D.C. main body); new row if imported |
| Night Lights (79) | `Night Owls` | different; prose-only stats, probably not imported |
| Beta-9 (127) | `Yema` | no match; new |
| Drulluk (128) | `Gallu (The Demon Bull)` | no match; new |
| Handjaws (128) | `Wandjinas` | it is a weapon, not a creature; belongs in `gear` |
| Skylifter CS Troops (128) | none | a typed group, not a creature |
| Demon Locust (120-122) | `Demon Locusts` | **false gap**: the book means the Coalition helicopter, which production holds as the vehicle `Demon Locust Combat Helicopter`; the creature row is unrelated |
| Ghouls (128) | `Ghouls and Nasu`, `Paradise Ghoul` | prose group with no block; not imported |

The unnamed shape-changer of "And Then There Were None..." (printed 80-81) was
not probed because it has no name to probe; it would be named by the importer.

### gear: 0 matched, 6 missing

Probed laser pistol, laser rifle, body armor, handjaws, TW ion assault rifle and
the grapnel cannon. **Every one is a generic or one-off name**, so a name diff
proves little: the three cargo items are not named products (the book prints
only their weapon class and manufacturer, Old American Empire for the armor),
and `Laser Pistol` against the catalog's `TW Laser Pistol` and `Laser Rifle`
against `Plasma Rifle (Bio-Wizard)` are not the same item. A `LIKE` probe for
`handjaw`, `grapnel`, `ion assault`, `old american` and `dragonm` returned one
row, `LGL-31 Grapnel & Launcher`, an unrelated Coalition item. No false gaps.
The gear diff has to be redone, item by item with full names, right before any
data script.

## Extraction plan

Phase 4 costs money; everything above was free. The index is a reference for
the other books and is **not** extracted. The one thing worth taking is the
adventure cast, in one small data PR, if Nate wants it:

1. **Notable NPCs, 15 stat blocks** — Kent (printed 82); the nine of the
   Missouri adventure (92-98); Klinesbrough and the Grand Knight (107-108);
   Mayfair, Carathrax and Descartes (124-127). Through `scripts/bestiary-sql.mjs`,
   attributes the book leaves out left out, not supplied. Descartes is a Lone Star mutant rat: check him against `lone-star`
   before writing him.
2. **Creatures, 4** — the unnamed shape-changer (80-81, named by the importer),
   the Lake Ontario Serpent (82), the Beta-9 (127) and the Drulluk (128).
   Through `bestiary-sql.mjs`.
3. **Gear, up to 5** — the three pre-Rifts cargo items (92), the handjaws (128)
   and the Techno-Wizard ion assault rifle (127), through `rows-sql.mjs`. The
   dragonmen armor (127) is a typed group's equipment and goes in the dragonmen
   as a note, not a row.

The whole list is roughly 25 rows, one PR; the plan row would be small. The
last sentence is a proposal: this survey ships no rows.

What is deliberately left, with the reason for each:

- **The index itself** (printed 4-77): a citation list with no row shape. Used
  as a finding aid, not as data.
- **The abbreviation legend's citations as page numbers**: they are other
  books' pages, and the surveys of those books carry their own.
- **The 22 Hook, Line & Sinker entries as scenes**: adventure prose with no
  table to land in.
- **The Night Lights, the ghouls, the Skylifter troops and the dragonmen as
  creature rows**: prose groups with no stat block of their own.
- **The Water Serpent and Ukt Water Serpent blocks**: reprints of Coalition
  Navy and Spirit West entries; the Ukt is already held.
- **The OBERMAX serum effects table** (123): a per-race effect list for one
  prop; no table holds it.
- **Bill the Old West drifter**: a reference to Codling statistics in another
  book plus a spell list; no block to transcribe.
- **The Missouri adventure's cargo suggestions** (crate counts and condition):
  prose.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-07 | — | cache built (130 pp, text layer), offset +1 verified by folio at seven points, the copyright page read (first printing December 1997) |
| 2026-12-07 | `pal/data/index-adventures-2-survey` | survey written; `index-adventures-2` registered in `books.json` (`published: 1997`, `printed_pages: 128`, `page_offset: 1`); no rows, nothing applied |
| 2026-12-10 | `pal/data/index-adventures-2-npcs` | `~520-index-adventures-2-npcs.sql`: the 15 notable NPCs of extraction-plan item 1 (Kent; the nine of the Missouri adventure; Klinesbrough and the Grand Knight; Mayfair, Carathrax and Descartes) plus Klinesbrough's 3 attacks in `stat_attacks`, through `bestiary-sql.mjs`; attributes the book leaves out left out (the Grand Knight's P.B.). Production held none of the 15 slugs or names on 2026-12-10. Applied `--remote` before the merge. No app gap found, so no finding |
| 2026-12-11 | `pal/data/index-adventures-2-creatures-gear` | `~530-index-adventures-2-creatures.sql`: the 4 creatures of extraction-plan item 2 (the Assimilator, the Lake Ontario Serpent, the Beta-9 Human and the Drulluk) with their 17 attacks in `stat_attacks`, through `bestiary-sql.mjs`; `~531-index-adventures-2-gear.sql`: the 5 gear rows of item 3 (the three pre-Rifts cargo items of printed 92, the handjaws and the TW ion assault rifle), through `rows-sql.mjs`. Every figure read off a 150 dpi page render. Production held none of the 9 names on 2026-12-11 (`catalog-diff.mjs --remote`, creatures and gear). Applied `--remote` before the merge. The Drulluk's location-only M.D.C. is stored as `mdc` NULL with the locations in `pools_note`, the shape other location-only rows already use, so no app gap and no finding. The book is now `imported` |

### Rulings

Nate's standing instruction of 2026-12-09 was to take the recommendations. Each
ruling below was taken on the recommendation that day, with the option not
taken:

- **The index (printed 4-77) is not imported.** It is a finding aid with no row
  shape. Not taken: storing its citation pages as rows.
- **Only blocks the book prints are rows, and attributes the book leaves out
  stay out** (the Grand Knight's P.B., the Assimilator's variable P.B., every
  Lake Ontario Serpent attribute but P.S.). Not taken: supplying them.
- **The shape-changer of And Then There Were None is named by the importer.**
  It took `Assimilator`, the name in its own stat heading (printed 80).
- **Handjaws are gear**, not a creature, though the creature diff surfaced
  them.
- **Demon Locust (printed 120-122) is not a gap**: it is the Coalition
  helicopter production already holds as `Demon Locust Combat Helicopter`.

### What was not imported

- **The index half** (printed 4-77): a finding aid, as ruled above.
- **The 22 Hook, Line & Sinker scenes**: adventure prose with no table to land
  in.
- **The prose groups** with no stat block of their own: the Night Lights, the
  ghouls, the Skylifter CS troops and the dragonmen.
- **The Water Serpent** (printed 90): a Coalition Navy reprint, left for that
  book. The Ukt Water Serpent (91) is already held as `Ukt Water Serpents`.
- **Bill the Old West drifter**: a reference to Codling statistics in another
  book plus a spell list, with no block to transcribe.
- **The OBERMAX serum effects table and its container** (printed 123): a
  per-race effect list for one prop; no table holds it.
- **The dragonmen's armor, broadswords and helms** (printed 127): a typed
  group's kit, and no dragonmen row exists to hold them as a note.

### What remains

From `node scripts/source-coverage.mjs --remote` on 2026-12-07, first line of
its output (the per-book coverage prints no row for a book nothing cites):

```
caches:       64 of 66 registered books present; 5 not in the registry: bionics, coalition-navy, mechanoids, mindwerks, sourcebook-1 — ... index-adventures-2 (130) ...
```

On the survey's day `index-adventures-2` was registered and cached (130 pages)
and **no production row cited it**: nothing had been imported. Both readings
below are of 2026-12-07, before any import; the current count is the
`**Rows citing this book:**` line at the top. The five unregistered caches in that line are
other sessions' books, not this one's.

The `BACKLOG` block of the same run, global and not this book's:

```
  BACKLOG       rows an importer created and nobody finished
    gear stubs            13   description still says STUB — created by class import
    skill stubs            6   created by an import and never given a base %, a bonus or a note
    spell stubs           58   level 0 and 0 P.P.E.
    psionic stubs          3   0 I.S.P.
    spell text missing     1   nothing for the codex to show
    psionic text missing   0   nothing for the codex to show
```

None of these moved because of this book: its imports wrote no stubs.
