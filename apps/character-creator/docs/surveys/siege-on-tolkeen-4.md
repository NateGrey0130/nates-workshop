# Rifts Coalition Wars: Siege on Tolkeen 4 - Cyber-Knights — survey

**Status:** `imported` — both batches are in: the 7 Cyber-Knight armor rows (108-112) and the 4 full NPC stat blocks (77-84). The 32 capsule NPCs are left out by ruling. The book defines no new class: its Cyber-Knight O.C.C. is an earlier printing of the one the catalog holds from Rifts Ultimate Edition. (2026-12-16)

**Rows citing this book:** gear 7, notable_npcs 4

Slug `siege-on-tolkeen-4`. Cached 2026-12-14 from
`Rifts - Siege on Tolkeen 4 - Coalition Wars - Cyber-Knights.pdf`, 114 PDF pages,
**text layer**. First printing December 2000, copyright 2000 (copyright page,
cache p003, printed 2). Catalog number 842 (back cover, cache p114).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

The book names itself four ways, and a `source_book` string should pick one:
"Rifts Coalition Wars: Chapter Four" (copyright page), "Coalition Wars:
Cyber-Knights" and "Rifts: Siege on Tolkeen Four" (front cover), and
"Rifts Coalition Wars Four" by the pattern of its own "Coming Soon" list
(which prints "Coalition Wars Five: Shadows of Evil" and "Coalition Wars Six:
Final Siege"). Other books cite it as "Coalition Wars 4" or "Siege on Tolkeen
4: Cyber-Knights".

## Page offset

The slug is not in `scripts/books.json` yet (2026-12-14). The values below were
measured for this survey and are what the registry entry should carry.

`page_offset: 1` - cache file page = printed folio + 1, so printed folio F is
`p<F+1>.txt` and `read-columns.py <F+1>`. One region, cover to cover.

Folios read off renders or off the cache text at these points (cache page ->
printed folio): p004 -> 3, p007 -> 6, p010 -> 9, p020 -> 19, p047 -> 46,
p073 -> 72, p075 -> 74, p091 -> 90, p096 -> 95, p101 -> 100, p112 -> 111,
p113 -> 112.

- **`printed_pages` should be 112, not the 111 the manifest measured.** The
  last printed page is folio 112 on cache p113. Its folio sits beside the text
  column and did not land in the cache text (the page's cached text ends
  mid-sentence with no number), so the builder took 111 from p112. The folio
  112 was read off a render. Cache p114 is the back cover and p001 the front
  cover; p002 is the unnumbered inside title page (folio 1 by sequence).
- **Two pages are transposed in the PDF.** Cache p008 carries printed folio 8
  (a full-page illustration, no text) and cache p009 carries printed folio 7
  (the end of the opening video-letter). So p007 -> 6, p008 -> 8, p009 -> 7,
  p010 -> 9. Both pages are story and art; no stat block is affected. It is
  two pages inside one region, not a second offset region, but a detector that
  votes on folios will see two outliers there.
- Printed 109 (cache p110) is a full-page house advertisement in the middle of
  the armor section (printed 108-112). It is not content.
- Art-only pages with no cached text: cache p008, p020, p073, p075, p096
  (printed 8, 19, 72, 74, 95).

Cache damage, by cache page:

- `welded_pages` 4, 7, 109. p004 is credits; p007 is story; **p109 (printed
  108) is where the armor section starts** and must be read off a render.
- `corrupt_pages` 37, 93, 108, 112. p037 and p093 are story and adventure
  text. **p108 (printed 107) carries the Shemarrian Rail Gun block and p112
  (printed 111) carries two armor blocks and the head of a third**: every number on those two pages
  is to be read off a render at extraction time. The M.D.C. lines on p112 are
  also interleaved with stray glyphs from the neighbouring art.
- `substituted_digits` 28, 32, 33, 79, 84: letter-for-digit dice tokens in the
  O.C.C. bonus list, the standard-equipment and money lines, and two NPC
  weapon lines. Each reads as the dice expression it can only be (the S.D.C.
  bonus is 1D4x10, the armor is 1D4x10+55, the money is 2D6x100 and 1D6x1,000).

## The book's authority tables

| page | table | states |
|---|---|---|
| **4** | *Content* | two-column table of contents, printed 4 (cache p005); section names and first pages for the whole book |
| **5** | *Quick Find* | alphabetical finder, printed 5 (cache p006); where each named NPC's stats are, the O.C.C. stat page (31), the armor pages, the Psi-Sword damage line (24) |
| **23** | *Breakdown of Cyber-Knights by Race* | percentage roster of the order by race; names the D-Bee races that become knights and the book each is defined in |
| **24** | psychic roll | the one d100 roll in the O.C.C.: 01-80 psychic, 81-00 not |
| **40** | faction percentages | Courtiers 39%, Crusaders 31%, Champions 16%, Fallen Knights 11%, Hermetic Knights 3%, and the statement that all five share one O.C.C. |

The Contents page is the more valuable of the two indexes: it is complete and
in page order. The cache reads both in column order (names first, page numbers
after), which is usable; the names and numbers pair up one to one. Quick Find
has three damaged page numbers in the cache (the standard-armor line and the
Knights-of-Tolkeen line print letters where digits belong); Contents gives
those pages (108 and 11).

There is **no experience table** in the book (searched every cached page for
the level-two threshold and for a table heading; zero hits). The O.C.C. relies
on the core rulebook's table.

Costs and M.D.C. values in the armor section are printed once each;
transcribed, not reconciled. NPC stat blocks are the only reading of their
numbers.

## Inventory

Counted by structure over all 114 cached pages, not by reading prose.

| section | printed pages | what is there |
|---|---|---|
| front matter | 1-5 | title, credits, copyright (2), Contents (4), Quick Find (5) |
| Prologue video-letter | 6-7 | story |
| Cyber-Knights and the war | 9-13 | lore: the order, its split over Tolkeen |
| An Erin Tarn Experience | 14-17 | story; Sir Thorpe appears with no stat block |
| Cyber-Knight O.C.C., history | 18-22 | lore; sidekicks and companions (21), allies list (22) - names only, no stat blocks |
| The Secrets of the Cyber-Knights | 23-31 | the O.C.C.'s abilities: race breakdown and naming (23), psionic powers and the psychic roll (23-24), Summon Psi-Sword (24-25), Cyber-Armor with one M.D.C.-by-location block (25-26), training (26), special O.C.C. bonuses (27), Zen Combat by level 1-9 (27-28), Dream Vision (28-31), squires and mentoring (31) |
| Cyber-Knight O.C.C. Stats | 31-32 | 1 O.C.C. stat block (alignment, attribute requirements, O.C.C. skills, related, secondary, standard equipment, money, cybernetics) |
| Dreams | 32-39 | story |
| One Way, Many Paths | 40 | the five factions and their percentages |
| Courtiers; the Code of Chivalry | 40-50 | lore; 6 capsule NPCs (49-50) |
| Crusaders; the Four Precepts; quests and crusades | 50-55 | lore; 6 capsule NPCs (53-54) |
| Champions; tourneys; blood oaths | 55-59 | lore; 6 capsule NPCs (58-59) |
| Fallen Knights (Blackguards, Robber Knights, Justiciars, Despoilers) | 60-66 | lore and alignment breakdowns; 8 capsule NPCs (64-66) |
| Hermetic Knights; Dream Sages | 66-69 | penalties for aged and hermit knights (67), Dream Sage save bonuses (68); 6 capsule NPCs (68-69) |
| A Fractured Fellowship | 70-73 | lore |
| Lord Coake | 75-78 | lore, then 1 full NPC stat block (77-78) with 6 named magic items and a Psi-Pony companion written inline |
| Other Notable Knights | 79-84 | 3 full NPC stat blocks: Sir Taloquin (79-80), Sir Segaya Kross (81-82), Sir Rigeld Baltacle (83-84) |
| Hook, Line and Sinker adventures | 84-108 | 13 adventure outlines; one magic artifact as a plot device (99-100); one reprinted weapon block (107) |
| The Armor of the Cyber-Knight | 108-112 | armor preferences by faction (108, 110); 1 non-environmental armor block in two weights (110); standard environmental features list (110); 9 priced special features (110-111); 5 environmental armor blocks (111-112); a Techno-Wizard armor paragraph with two priced features (112) |

Marker counts behind that table: `Attribute Requirements` 1 page, `O.C.C.
Skills` 1, `Standard Equipment` 1; `Alignment:` at line start on 5 pages (the
O.C.C. and the 4 full NPCs) plus one in a capsule; `M.D.C. by Location` 11
blocks (1 Cyber-Armor in the O.C.C., 4 Cyber-Armor inside NPC blocks, 6 armor
blocks covering the 7 armor rows); `Mega-Damage:` with
`Payload:` on 2 pages (one NPC's carried weapons, and the rail gun).

### Zero spells, zero psionic powers, zero skills, zero vehicles, zero creatures

- **Spells: none.** The `P.P.E.:` hits (4 pages) are all the P.P.E. line of an
  NPC stat block. No spell description exists in the book.
- **Psionic powers: none defined.** The O.C.C. names 14 powers (Psi-Sword,
  Psi-Shield, Meditation and an eleven-name pick list on printed 24) and sends
  the reader to the core rulebook for every description. The Cyber-Knight's
  own no-cost Psi-Sword is an O.C.C. ability with its own damage ladder, not a
  psionic_powers row.
- **Skills: none defined.** The O.C.C. names Horsemanship: Cyber-Knight and
  cites Rifts New West page 74 for it. W.P. Shield and paired weapons are
  granted through Zen Combat, not defined.
- **Vehicles and robots: none.** No vehicle or robot block; robot horses are
  mentioned only.
- **Creatures: none.** Lord Coake's Psi-Pony mount is one named individual
  written inline in his block (78), and the text cites Rifts New West page 156
  for the animal.
- **Random tables: one roll.** The psychic roll on printed 24. The dream
  vision pages (28-31) are guidance prose, not a table.

## Classes

### Playable O.C.C.s (1, and it is not new) — pages 23-32

| class | pages | XP table |
|---|---|---|
| Cyber-Knight | 23-32 (abilities 23-31, stat block 31-32) | none printed in this book |

**This is an earlier printing of the class the catalog already holds, not a new
class and not a revision of it.** The catalog row is `imported_classes` id 1,
`class_id: cyber-knight`, published, sourced to Rifts Ultimate Edition
p.61-67 and re-audited against that book on 2026-08-25. RUE (2005) reprints
this book's expanded Cyber-Knight (2000) with later changes, and RUE is the
later authority. Importing this book's version would move the class backwards.

Where the two printings differ (this book -> the catalog's RUE row):

| point | this book | catalog row (RUE) |
|---|---|---|
| psychic roll | two bands: 01-80 psychic, 81-00 not (p.24) | four bands 01-40 / 41-60 / 61-70 / 71-00, held as prose; class stored as the Major band |
| share of knights who are psychic | 70-80% | about 70% |
| psychic knight's I.S.P. | 6D6+10, +1D6 per level | 6D6 plus M.E., +1D6 per level (Major band) |
| psychic knight's extra powers | three from an eleven-name list, one more at levels 9 and 14 | six from Healing, Sensitive and Physical (Major band); RUE's Minor list has twelve names |
| attribute bonuses | +1D4 to M.A., M.E., P.S., P.E. and Spd (five; no P.P.) | six attributes including P.P. |
| Perception | not present | +3 in the class's combat bonuses |
| related-skill categories | no Cowboy or Horsemanship line; Mechanical is Automotive only; Electrical is Basic only | Cowboy and Horsemanship lines, Basic Mechanics added |

Where they agree (read on both): attribute requirements M.E. 11 and P.E. 11;
the O.C.C. skill list and its percentages; 12 related skills with two Physical
and three W.P. floors and the 3/5/6/9/12 schedule; six secondary skills; +1
attack, +3 initiative, +2 pull punch, +2 disarm; Horror Factor saves at levels
2, 5, 8, 12 and 15; 1D4x10 S.D.C.; P.P.E. 6D6; Psi-Sword 1D6 M.D. plus 1D6 at
levels 3, 6, 9, 12, 15; Cyber-Armor A.R. 16 and 50 M.D.C. main body; money
2D6x100 plus a 1D6x1,000 black market item.

**Two things this book prints that the catalog class does not carry at all**,
and that RUE also prints (the RUE cache has the Zen Combat heading on its
pages 66 and 68), so the correction belongs to a `class-import` fix citing
RUE, not to this book's import:

- Zen Combat, the per-level ladder on printed 27-28 (paired weapons at 2,
  combat acrobatics at 3, combat awareness at 4, automatic dodge against
  technology at 5, cloud sensors at 6, advanced awareness at 8, cloud
  targeting at 9). The catalog class's `special_abilities` holds Psi-Sword,
  Cyber-Armor, Psionics and Techno-Wizardry only, and its `level_progression`
  holds only the Psi-Sword steps.
- Cyber-Armor growth on printed 26: the by-location M.D.C. (five locations),
  self-repair and per-level M.D.C. growth from level 4, and A.R. 17 at level
  8. The catalog ability text and the `Cyber Armor` gear row (RUE p.65) state
  A.R. 16 and 50 M.D.C. only.

A fix would touch one row, `imported_classes` id 1 (`cyber-knight`), and
possibly the `Cyber Armor` gear row. Nothing else in the catalog depends on
either. Whether RUE's wording of those two abilities matches this book's was
not compared line by line.

### Factions the book names but does not define as classes

Courtier, Crusader, Champion, Fallen Knight (with Blackguard, Robber Knight,
Justiciar and Despoiler under it) and Hermetic Knight (with Dream Sage under
it), printed 40-69. Page 40 states that all of them have identical powers and
training under the one O.C.C. and differ in role-play only. They are not
classes and get no rows. The catalog already uses them as free text in
`notable_npcs.occ` (five Arzno knights are stored as Crusader, Champion,
Despoiler and Robber Knight Cyber-Knights).

Two mechanical notes sit inside the faction text and are NPC modifiers, not
class data: the aged and hermit knight penalties (67) and the Dream Sage save
bonuses (68). The Hermetic Knight is marked by the book as best kept as an
NPC (40, 68).

## Catalog diff

Run against **production** (`--remote`) on 2026-12-14 with
`node scripts/catalog-diff.mjs`; entry files were typed from the inventory.

### imported_classes: 0 missing

The one O.C.C. matches `cyber-knight` by name. See *Classes* for why it is not
a revision.

### gear: 24 named, 5 matched, 19 reported missing; 7 real rows after hand-check

`--table gear` returns **matched 5, missing 19**. Hand-checked:

| the book prints | pages | catalog holds | verdict |
|---|---|---|---|
| Shemarrian Rail Gun | 107 | `Shemarrian Rail Gun` (D-Bees of North America p.187) | matched; a reprint, and the book says so (it cites Sourcebook One p.91). No row |
| TX-42 Laser Pulse Rifle, CP-30 Laser Pulse Pistol, TW Thundergun, TW Old Lightning Rifle | 78, 83 | all four, from Triax, CWC, Book of Magic and New West | matched; summaries inside NPC blocks. No row |
| NG-LG6 Northern Gun Laser Rifle & Grenade Launcher | 83 | `NG-LG6 Laser Rifle and Grenade Launcher` (Northern Gun One p.193) | false gap, same weapon |
| TW Six Gun | 78 | `TW-45 Six-Gun` (New West p.214) | false gap; the book cites New West |
| Splugorth Crystal Fire Rod | 78 | `Crystal Fire Rod` (Atlantis p.129) | false gap; the book cites Atlantis p.129 |
| Millennium Tree Staff of the Earth | 78 | `Staff of the Earth` is sourced to Japan p.35, a different item | a mention with a citation to England p.20; no block here. No row from this book |
| Non-Environmental Armor, medium | 110 | nothing | **new row** |
| Non-Environmental Armor, heavy | 110 | nothing | **new row** (one block, two weights, two price bands) |
| Light Cyber-Knight Armor | 111 | nothing (`Light Combat Armor` is unrelated) | **new row** |
| Modern-Looking Medium Cyber-Knight Composite Plate | 111 | nothing | **new row** |
| Traditional-Looking Heavy Cyber-Knight Plate & Banded Metal | 111-112 | nothing (`Traditional Mystic Knight Armor`, Madhaven, is unrelated) | **new row** |
| Modern-Looking Heavy Cyber-Knight Composite Plate | 112 | nothing | **new row** |
| Crusader Style armor | 112 | nothing | **new row** |
| Techno-Wizard Body Armor | 112 | `Cherubim TW Body Armor` is unrelated | not a suit: a paragraph with a floor price and two priced features. See *left* |
| Belt of Supernatural Strength, Gauntlets of Trapping, Magic Ring, Speed Boots, Long Tooth, The Joker's Ace | 78 | nothing | Lord Coake's own one-of-a-kind items, no cost, no availability. Belong in his NPC row, not in gear. See *left* |
| The Octohedron | 99-100 | nothing | adventure plot device. See *left* |

A grep of every other book's cache for the suit names hit pages in five books
(D-Bees of North America, Dinosaur Swamp, England, Mindwerks, Vampire
Kingdoms); those hits were not opened. No catalog `gear` row holds any of the
seven (queried by name fragments).

### notable_npcs: 38 named, 0 matched; 36 real, 2 not rows

`--table notable_npcs` returns **matched 0, missing 38**. Hand-checked:

| the book prints | pages | verdict |
|---|---|---|
| Lord Coake | 77-78 | **new row**, full stat block. No Coake row exists (queried by name) |
| Sir Taloquin | 79-80 | **new row**, full stat block |
| Sir Segaya Kross, the Grandmaster | 81-82 | **new row**, full stat block |
| Sir Rigeld Baltacle | 83-84 | **new row**, full stat block |
| Sir Thorpe | 14-17 | false gap: story only, no stats here; the catalog holds `Sir Winslow Thorpe` from Coalition War Campaign p.16-18 |
| Wild Wind (Psi-Pony) | 78 | not a row of its own: inline in Lord Coake's block; goes in his row's text |
| The Shining One | 54 | nearest is `Lugh The Shining One` (England), a different person; a capsule, counted below |
| 32 capsule NPCs | 49-50, 53-54, 58-59, 64-66, 68-69 | new if capsules are wanted: Courtiers 6, Crusaders 6, Champions 6, Fallen Knights 8, Hermetic Knights 6 |

A capsule is one paragraph giving race, level, age and alignment, and for
about a third of them a line of attributes; none has hit points, combat
bonuses, skills or equipment. Three of the 32 give no firm level (the Shining
One, the Executioner, Lord Morturus Slaine).

### creatures: 0 missing

`Psi-Pony` reports missing against `Psi-Ponies` (New West p.156-157): same
animal, and the book defines nothing about it.

### psionic_powers: 14 named, 14 matched

All 14 powers the O.C.C. names are in the catalog (`Object Read` by the alias
`Object Read (Psychometry)`). Nothing to add. The catalog's Psi-Sword and
Psi-Shield cost 30 I.S.P. each; the knight's zero and half costs are class
facts the class row already states.

### skills: 13 named, 11 matched, 2 false gaps

`Lore: Demon` is the catalog's `Lore: Demons & Monsters` and `Body Building`
is `Body Building & Weight Lifting`; the class row already maps both.
`Horsemanship: Cyber-Knight` exists (RUE p.302-303).

### spells, vehicles: not run

The book defines none of either (see *Inventory*), so there is nothing to diff.

## Extraction plan

Phase 4 costs money; everything above was free. This is a small book: all of
it fits single passes, with no fan-out.

1. **Gear, 7 armor rows** from printed 110-112 - name, class line, weight,
   mobility penalties, M.D.C. by location (main body is a range on every
   suit), cost range. Generator: `rows-sql`. Read printed 108, 111 off renders
   (welded and corrupt cache pages). Also the PR that registers the slug in
   `scripts/books.json` with `page_offset: 1` and `printed_pages: 112`.
2. **Notable NPCs, 4 full stat blocks** from printed 77-84 - Lord Coake, Sir
   Taloquin, Sir Segaya Kross, Sir Rigeld Baltacle. Generator: `bestiary-sql`.
   Coake's six magic items, his TW armor and Wild Wind go into his row's
   equipment and description fields. Two of the four pages carry
   letter-for-digit dice tokens (cache p079, p084).
3. **Notable NPCs, 32 capsules** from printed 49-50, 53-54, 58-59, 64-66,
   68-69 - only if Nate rules that capsule entries are wanted. Generator:
   `bestiary-sql`. One PR; the rows would be thin (name, race, faction as
   `occ`, level, age, alignment, sometimes attributes, a paraphrased
   description).

Not a batch of this book, but found by it: the `cyber-knight` class row lacks
Zen Combat and the Cyber-Armor growth (see *Classes*). That is a
`class-import` correction against RUE.

Rulings needed before extraction:

- Capsule NPCs (batch 3): import or leave.
- Coake's six magic items: keep inside his NPC row (proposed) or also as
  `gear` rows with no cost.
- Non-Environmental Armor: two rows by weight (proposed) or one row with both
  bands in the text.

What is deliberately left, with the reason for each:

- The Cyber-Knight O.C.C. as printed here (23-32) - superseded by the RUE
  printing the catalog holds; see the comparison table.
- The five factions and their sub-types (40-69) - role-play orientations of
  one O.C.C. by the book's own statement on page 40.
- Hermit penalties and Dream Sage bonuses (67, 68) - NPC modifiers with no
  class to hang on; they go into the prose of any Hermetic NPC row.
- Dream Vision guidance (28-31), Code of Chivalry (41-48), Four Precepts
  (50-51), tourney and blood-oath customs (56-58) - lore and role-play
  guidance.
- Race breakdown, naming customs, allies list (22-23) - world information.
- All stories (6-7, 14-17, 32-39) and all 13 Hook, Line and Sinker adventures
  (84-108) - adventures are not imported.
- The Octohedron (99-100) - a plot device inside one adventure, with a
  drawback the adventure turns on; no cost, not obtainable.
- Shemarrian Rail Gun (107) - a reprint of a row the catalog holds. The joust
  variant (a powered-down non-lethal round) is an adventure rule.
- Techno-Wizard Body Armor (112) - a floor price and two priced features, with
  the rest referred to the core rulebook and to Coalition Wars Six. No suit to
  make a row from.
- The 9 special features and the standard environmental feature list
  (110-111) - see the schema note below.
- Printed 109 - an advertisement.

### What the schema may not express (candidate BOOK-INGEST-AUDIT findings)

Filed 2026-12-16 with batch 1: the first two bullets as `BOOK-INGEST-AUDIT.md`
F160, the third as F161. The fourth is not new and stays unfiled.

- **Priced armor add-ons.** Printed 110-111 lists nine options that modify a
  suit (extra M.D.C. to a location for a price, a per-point price for main
  body M.D.C. up to the suit's printed maximum, ornamentation priced as a
  percentage of the suit, built-in optics priced as the item plus a fitting
  charge). A `gear` row has one `mdc` and one `cost`; nothing attaches an
  option to another row or prices by percentage. They can ship as
  `description` text on each suit, or as stand-alone rows with the rule in
  prose; either loses the arithmetic.
- **M.D.C. as a range with a price per point.** Every suit prints main body
  M.D.C. as a range tied to the cost range (the low price buys the low
  figure). `gear.mdc` is one value and `cost` plus `cost_note` can hold the
  band, but the link between the two ends is prose only.
- **Mobility penalties that double for other classes.** Three suits print
  their prowl and climb penalties for Cyber-Knights, Juicers and Crazies, and
  double them for anyone else. No column carries a per-wearer penalty.
- **A per-class psychic roll.** Already recorded in the class row's own
  extraction notes for the RUE table; this book's two-band version is the same
  gap and adds nothing new to it.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-14 | `pal/docs/siege-on-tolkeen-surveys` | cache built (114 pp), survey written, offset +1 verified |
| 2026-12-16 | `pal/data/siege-on-tolkeen-4-armor` | batch 1: 7 gear rows, the Cyber-Knight armor (108-112): Non-Environmental Armor as two rows, medium and heavy, per the 2026-12-15 ruling (110); Light Cyber-Knight Armor and Modern-Looking Medium Cyber-Knight Composite Plate (111); Traditional-Looking Heavy Cyber-Knight Plate & Banded Metal (111-112); Modern-Looking Heavy Cyber-Knight Composite Plate and Crusader Style Armor (112). Every figure read off a render. `mdc`, `cost` and `weight_lbs` hold the low end of each printed band; both ends, M.D.C. by location and the mobility penalties are in `cost_note` and the description. Techno-Wizard Body Armor, the standard feature list and the nine priced features stay prose. Production matched none of the seven (`catalog-diff --remote`, 5744 gear rows, 2026-12-16). Two app gaps filed: `BOOK-INGEST-AUDIT.md` F160 (banded M.D.C. and priced options) and F161 (mobility penalties). Catalog moved by gear +7. `~546` applied `--remote` before the merge |
| 2026-12-16 | `pal/data/siege-on-tolkeen-4-knights` | batch 2, closing the import: 4 notable NPCs with full stat blocks and 29 attack rows, Lord Coake (77-78), Sir Taloquin (79-80), Sir Segaya Kross (80-81) and Sir Rigeld Baltacle (81-84), read off the cached text layer with printed 83 confirmed off a render. Per the 2026-12-15 rulings, Coake's six magic items, his TW armor and his Psi-Pony Wild Wind are in his row, not gear or creature rows. Cyber-Armor by location is in `cybernetics` with its A.R. in `ar` and `mdc` NULL, the Sir Winslow Thorpe precedent. Production matched none of the four (`catalog-diff --remote`, 1079 notable rows, 2026-12-16). One app gap filed: `BOOK-INGEST-AUDIT.md` F162 (a notable NPC's worn armor). Catalog moved by notable_npcs +4. `~547` applied `--remote` before the merge |

### What remains

Nothing of this book is left to import. What is deliberately left, each with
its reason in *Extraction plan* above:

- The 32 capsule NPCs (49-69): no combat figures, left out by the
  2026-12-15 ruling as book 2's Dirty Thirty paragraphs were.
- The Cyber-Knight O.C.C. as printed here (23-32): superseded by the RUE
  printing the catalog holds.
- The five factions and their sub-types (40-69): role-play orientations of
  one O.C.C.
- The armor add-on features and the standard environmental feature list
  (110-111): prose on each suit (F160).
- Techno-Wizard Body Armor (112): a floor price and two features, no suit.
- The stories and the 13 Hook, Line and Sinker adventures, the Octohedron
  among them.

Follow-up outside this book's import: the `cyber-knight` class row lacks Zen
Combat and the Cyber-Armor growth (see *Classes*). That is a `class-import`
fix against Rifts Ultimate Edition, and its wording was located in the RUE
cache by heading only, not compared to this book's.
