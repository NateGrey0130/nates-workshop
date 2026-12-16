# Rifts Coalition Wars: Siege on Tolkeen 5 - Shadows of Evil — survey

**Status:** `imported` — all four batches are in: the 5 Boulder Ridge notable NPCs (55-61), the 8 White Knights rows (74-86), the 7 Hounds of Hell and Jack's Hacks rows (86-96) and the 2 unique magic items, Yuko (76) and the Magical Necklace of Protection (89). Left out by ruling: the six inline-stat residents and Lady White's TW Composite Body Armor as a row (see *Rulings taken*). No class, spell, skill, psionic, vehicle or new creature is defined. (2026-12-16)

**Rows citing this book:** gear 2, notable_npcs 20

Slug `siege-on-tolkeen-5`. Cached from
`Rifts - Siege on Tolkeen 5 - Coalition Wars - Shadows of Evil.pdf`, 114 PDF
pages, **text layer** (cache built before this survey; not re-run here). First
printing February 2001, copyright 2001 (copyright page, cache p003).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

The slug was not yet in `scripts/books.json` when this was written; the value
below is the manifest's (`page_offset: 1`, `printed_pages: 112`) and was checked
by hand. Register it with that value.

`page_offset: 1` - cache file page = printed folio + 1, so printed folio F is
`p<F+1>.txt` and `read-columns.py <F+1>`.

- Checked on renders at cache p005 (folio 4), p006 (5), p008 (7), p021 (20),
  p027 (26), p070 (69), p107 (106) and p113 (112); the text layer itself prints
  the matching folio on most pages between cache p011 and p113.
- Page count: cache p001 is the front cover and p114 the back cover (both
  empty in the text layer); p002 is folio 1 and p113 is folio 112, so 112
  printed pages with one constant offset and no exception.
- Welded (cache): p010 and p063. Glyph-corrupt (cache, count): p005 4, p010 1,
  p012 5, p023 1, p030 3, p044 1, p050 4, p070 7, p108 2, p109 2, p112 1. Of
  these only p044 (folio 43, the Lion's Den owner's inline stats) and p050
  (folio 49, Specter) touch anything an import could want; read them off a
  render.
- Letters in digit slots on 29 cache pages, including most of the NPC pages
  (p060, p075, p077, p079-p082, p085-p087, p090, p092-p096). Read a
  token such as `!D4xlO` as 1D4x10.
- The text layer uses curly quotes, trademark signs and long dashes; strip
  them before any SQL.

## The book's authority tables

| page | table | states |
|---|---|---|
| 4 | Contents | sections in page order, with every named NPC of the three villain groups |
| 5 | Quick Find | the same content by subject: adventure settings, encounter tables, villain groups, quick stats, four carried magic items, and a list of seven maps |

- Both were read from renders (cache p005 is glyph-corrupt, and the dot leaders
  break the cached lines). They agree with each other and with the headings
  found in the text on every entry checked (Lady White 74, Enerton 81, Wolf
  Lord 86, The Seeker 88, Chop Doc 94, Boulder Ridge 55, Specter 49).
- The Quick Find is the more useful of the two for an import: it names the
  villain groups (Boulder Ridge crew 55, Kravenmaw 59, White Knights 73, Hounds
  of Hell 86, The Seeker 88, canines 90, Cyber-Snatchers 91, Mages of Salvation
  46, Black Oberon 49) and the quick-stat entries (Dog Boy 90, Kill Hound 90,
  Loup Garou 90, wild dogs and wolves 91).
- The book prints **no experience table** and no O.C.C. or R.C.C. (scan below).
- NPC figures are printed once, in the stat block. Nothing is printed twice, so
  the import is a transcription checked against renders, not a reconciliation.

## Inventory

Counted by structure over all 114 cached pages (stat-block labels per page),
then by reading the pages the labels pointed at.

| section | printed pages | what is there |
|---|---|---|
| front matter | 1-5 | warning, copyright, title, Contents, Quick Find |
| The Coming Storm, Kingdom of Tolkeen | 7-9 | lore; map of the five baronies and The Barrens (9) |
| The Barrens: elemental fortifications | 9-12 | six kinds of earthwork (stone spikes, bunkers, mounds, towers, walls, combined defenses) with M.D.C. by size; structures, not rows |
| Skelebot Graveyards | 13-17 | salvage table (13-15), danger/encounter table (16-17) with robber, raider and bushwhacker entries |
| Monster Encounter and Adventure Table | 18-20 | percentile table; every creature is cited to another book |
| Lake and River Danger Zones | 21-25 | River Masters, lake/river monster table (21), Barrens and waterways table (22-23), pirates (23), Tower of Stone stronghold sub-tables (24) |
| Coalition Encounters in The Barrens | 26-27 | percentile table, undercover squad |
| Elemental Alley | 29-30 | map (29), lore |
| Mad Town | 31-45 | population, job market, numbered places 1-59 or so, map (37); six residents carry inline partial stats |
| Salvation, Specter, Lucky, Blueline, TW Industrial Belt, The Bridge | 46-53 | settings; Kingdom map (48); group rosters by level and alignment, no stat block |
| Barony of Rivereen: Vosberg, Camp Fatale | 53-55 | settings; one Cyber-Knight with inline partial stats (54) |
| Boulder Ridge | 55-61 | **5 NPC stat blocks** and a support crew roster |
| The Gate | 61 | setting |
| Tolkeen's Prisoner of War Camps | 62-72 | camp culture, punishments, locations map (67), layout key and map (68-69), staff composition (71), Camp Gamma (72) |
| Freebooters: The White Knights | 73-86 | **8 NPC stat blocks** (one block covers the two Twins) |
| Hounds of Hell | 86-91 | **2 NPC stat blocks**; quick stats for Kill Hounds, Dog Boys, Loup Garou, a Demon Bear, wild dogs and wolves (90-91) |
| Jack's Hacks, Cyber-Snatchers | 91-96 | **5 NPC stat blocks** |
| Northern Baronies: Markeen, Wildwoods, Tolkeen | 97-100 | settings, New Wilmar population breakdown (99) |
| Wisconsin: death camps | 101-108 | settings, fiction, Camp Glory map (106); General Drogue and Sgt. Canton get no stat block (Drogue's is cited to Coalition Wars Two p.19) |
| Epilogue | 109-111 | fiction |
| back matter | 112 | advertisement |

### NPC stat blocks (20), by the page each heading sits on

- Boulder Ridge (5): Elderroc of the Earth 55, Blue Stone of the Water 56,
  Pure Spring of the Water 57, Kravenmaw the Vengeful 59, Fireheart of the
  Eternal Flame 60. Blocks run to 61.
- The White Knights (8): Lady White 74 (block 75-77, real name printed), Silent
  Wind 77, Tank 78, Ice Man 80, Enerton the Destroyer 81, Giz the Fixer 82,
  Malcolm 83, The Twins Hack and Slash 85 (one block, two characters).
- Hounds of Hell (2): Wolf Lord 86, The Seeker 88.
- Jack's Hacks (5): Big Jack 92, Little Jack 93, Tools 94, Chop-Doc 94,
  Weaver 96.

Every block names a held race and a held O.C.C. as its level line (Earth,
Water and Fire Warlock, Cyber-Knight, Spirit Warrior, Military Specialist, Ley
Line Walker, Assassin, Rogue Scientist, Crazy, Soldier, Mind Melter, Shifter,
Operator, Cyber-Doc; Big Jack is given an effective level only). Kravenmaw is
an ancient Fire Dragon and Dragon King with Mega-Damage figures; Lady White
carries the one M.D.C.-by-location block in the book (her cyber-armor, 75).

### Inline partial stats (not full blocks)

Named residents whose attributes, level and alignment are printed inside a
paragraph: Marc Bartaine, Farsight and Ms. Becky (36), Sheriff Bullet and four
named deputies with level and alignment only (38), the Lion's Den owner
"Cougar" McGee with attributes and combat figures (42-43), Lady Carmen the
Wise (54). Other Mad Town and Salvation residents get a level, race and
alignment and nothing more. Black Oberon (49) gets a level, O.C.C. and
alignment only.

### Categories with zero definitions

- **Classes:** no `Attribute Requirement`, `O.C.C. Skills` or `R.C.C. Skills`
  label anywhere. The one `Standard Equipment` hit is inside an NPC block.
- **Spells:** every `P.P.E.:` label is an NPC's own P.P.E. line; spell names
  appear only in NPC spell lists, cited to Coalition Wars One and Federation
  of Magic.
- **Psionics, skills:** `I.S.P.:` twice, both NPC lines; no skill description.
- **Vehicles, robots, power armor:** none defined; NPC vehicles are one line
  each with a remaining M.D.C. figure.
- **Creatures:** no creature stat block. The canine quick stats (90-91) and
  every encounter-table entry point at the book that defines the creature.
- **Weapons and armor:** every `Mega-Damage:` and `Payload:` label sits in an
  NPC's weapons list as a one-line recap of a weapon defined elsewhere.

## Classes

None. Nothing to import and no id collision to consider.

## Catalog diff

Run against **production** (`--remote`), 2026-12-14, with
`node scripts/catalog-diff.mjs --remote --table <t> --entries <file>.json`.
No row in `notable_npcs`, `gear` or `creatures` cites any Siege on Tolkeen
book (checked with `q.mjs --remote` on `source_book`).

### notable_npcs (1024 rows): 20 full blocks missing, 0 false gaps

All 31 names tried (the 20 full blocks, the 6 inline-stat residents and 5
named figures without stats) returned missing. Nearest names were hand-checked
and none is the same person: Tank / Tark, Malcolm / Malkhom, Tools / Tomas,
The Seeker / The Slayer, Lady White / Lady Wang, Enerton the Destroyer /
Mii-Tar the Destroyer, Big Jack / Big Gus, Black Oberon / Black Death, General
Drogue / General Cabot.

### gear (5736 rows): 2 or 3 new, the rest held

48 names tried (every magic item and every weapon or armor recapped in an NPC
block): 22 matched outright; the 26 reported missing were hand-checked.

| the book prints | the catalog holds | verdict |
|---|---|---|
| True Samurai Rune Sword, named Yuko (76) | nothing | **new row**, unique named rune weapon |
| Magical Necklace of Protection (89) | nothing (nearest Cloak of Protection, different item) | **new row** |
| Techno-Wizard Composite Body Armor (76) | nothing | new row only if NPC kit is wanted; it is Lady White's own suit |
| Splugorth Enslaver (76) | The Enslaver, Atlantis p.130 (the book cites that page) | held |
| Splugorth Talisman of Armor (76, 84) | Talisman of Armor, Book of Magic p.316 | held |
| Splugorth Slaver's Staff of Eylor (82) | Staff of Eylor (Slaver's Eye Staff) | held (alias match) |
| Splugorth Demon Claw Blade (89) | Demon Claw Blade, Book of Magic p.257 | held |
| Living Shackles, Strength Neutralizer, Mouth Wrap (90) | all three, Book of Magic p.275 | held |
| TW Scepter of Command (88) | Scepter of Command, Federation of Magic p.118 | held; the book cites Coalition Wars One p.53 |
| TW Goblin Bomb hand grenades (57-61) | nine Goblin Bomb rows, Book of Magic p.328-329 | held |
| TW Old Lightning Rifle (61) | TW Old Lightning Rifle, New West p.216-217 | held |
| TW Flaming Swords (84) | TW Flaming Sword, Rifts Ultimate Edition p.137 | held |
| C-30 Laser Pulse Pistol (many blocks) | CP-30 Laser Pulse Pistol | held; the book drops the P |
| CP-50 Dragonfire | CP-50 "Dragonfire" Assault Rifle, Coalition War Campaign p.92-93 | held |
| Wilk's 547, Wilk's 567 Long Gun, Wilk's-Remi 137 Kingdom Come | all three, New West p.206-207 | held |
| Wilk's Sniper Laser Pistol | Wilk's 330 Sniper Laser Pistol | held (model number not printed here) |
| Wilk's portable Laser Torch | Wilk's Portable Laser Torch (tool) | held |
| TX-5 Pump Pistol, TX-16 Pump Rifle | both, Triax and the NGR p.143-144 | held |
| Fusion Block | Fusion Block (Light) and its siblings | held |
| CA-4C Standard armor | CA-4 Standard Dead Boy Armor | held |
| CA-6C Heavy "Dead Boy" armor (86) | CA-6C Cyborg Armor and CA-1 Heavy Dead Boy Armor | held; the book's label mixes the two, settle on a render at import |
| Bushman body armor (TW modified) | Bushman - Full Composite Environmental Body Armor | held |
| NG-S2 survival pack | NG-S2 Basic Survival Pack | held |
| Magic Talismans with 50 P.P.E. (56, 61) | none by that name | not a row: the product of the Talisman spell |

### creatures (981 rows): 0 new

31 names tried (the quick-stat canines, every race an NPC block names, and the
monsters the encounter tables lean on): 23 matched. The 8 reported missing:

- Dog Boy and Simvan: held as classes (`Dog Boy`, `Simvan Monster Rider`), and
  Simvan Monster Rider is also a creature row. Not a gap.
- Wolf, Wild Dog, Elkhound (The Seeker's familiar, 89): ordinary animals with
  one line of figures; the catalog holds Common Gray Wolf and Northern Timber
  Wolf from Canada. Not rows.
- Stone Golem (Elderroc's eight, one line of figures on 56): the catalog holds
  Golem (Palladium Fantasy) and no Rifts Stone Golem. This book does not define
  one; leave it.
- Daemonix: named in the trademark list and the encounter tables only; not
  defined here and not held. It belongs to an earlier Siege on Tolkeen book.
- Phantom Mount: a spell result, not a creature.

Held and correctly cited by this book: Kill Hound (Lone Star p.43-45), Loup
Garou and Demon Bear (Canada), Giant Waterstrider and Swamp-Sludger (Coalition
Navy), Brodkil (Triax), and the six D-Bee races of the NPC blocks (Grackle
Tooth, Yeno, Aardan Tek, Tirrvol Sword Fist, Mastadonoid, D'norr Devilman, all
D-Bees of North America). The book spells Grackle Tooth as Crackle Tooth in
Tank's block (79) and Aardan Tek two ways (82, 94).

### classes, spells, skills, psionic_powers, vehicles

Not diffed: the book defines none (see *Categories with zero definitions*).
The O.C.C.s the NPC blocks name were checked by name in `imported_classes` and
are held (the four single-element Warlocks, Cyber-Knight, Spirit Warrior,
Necromancer, Dog Boy, Kill Hound, Brodkil, D'norr Devilman among them).

## Extraction plan

Phase 4 costs money; everything above was free. Each numbered item is one PR.

1. **Notable NPCs, Boulder Ridge crew** - 5 blocks, pp.55-61, via
   `scripts/bestiary-sql.mjs`. Kravenmaw (59-60) is the heavy one: dragon
   figures, psionics and a spell list by reference.
2. **Notable NPCs, The White Knights** - 8 blocks (9 characters), pp.74-86,
   via `scripts/bestiary-sql.mjs`. Lady White's block spans three pages and
   carries the cyber-armor location table.
3. **Notable NPCs, Hounds of Hell and Jack's Hacks** - 7 blocks (Wolf Lord,
   The Seeker, Big Jack, Little Jack, Tools, Chop-Doc, Weaver), pp.86-96, via
   `scripts/bestiary-sql.mjs`. The canine quick stats (90-91) go into the two
   Hounds of Hell rows as prose, not rows of their own.
4. **Gear, unique magic items** - 2 rows (Yuko the True Samurai Rune Sword,
   76; the Magical Necklace of Protection, 89), 3 if Lady White's TW Composite
   Body Armor (76) is wanted, via `scripts/rows-sql.mjs`. Small enough to ride
   in the PR of the NPC who carries it if one PR per kind is not required.
5. **Optional: the six inline-stat residents** - Marc Bartaine, Farsight, Ms.
   Becky (36), Sheriff Bullet (38), "Cougar" McGee (42-43, glyph-corrupt page),
   Lady Carmen the Wise (54), via `scripts/bestiary-sql.mjs`. Partial
   attributes only; a ruling is needed before this batch exists.

Every figure on the NPC pages is read off a render or re-read as a dice
expression: 16 of the NPC cache pages carry letter-for-digit substitution.

What is deliberately left, with the reason for each:

- Adventure settings, towns, camps, fiction and the epilogue (7-9, 29-55,
  61-72, 97-111) - lore and adventure, not catalog rows.
- The seven maps (9, 29, 37, 48, 67, 69, 106) - not data.
- The salvage table and the six encounter and danger tables (13-27) - GM
  random generators, out by the standing ruling of 2026-12-03.
- Elemental fortifications of The Barrens (9-12) and The Bridge (51-53) -
  structures with M.D.C. by size; no table holds terrain.
- Group rosters by level (Salvation 46, Specter 49, New Wilmar 99, P.O.W. camp
  staff 71) and named figures with no stat block (Black Oberon, General
  Drogue, Sgt. Deon Canton, General Holmes, Baroness Carol Marshall) - nothing
  to transcribe.
- Every weapon, armor and magic item recapped in an NPC block that the
  catalog already holds (table above) - the held row is the fuller entry and
  this book cites it.
- Dog Boy, Kill Hound, Loup Garou, Demon Bear, wild dog and wolf quick stats
  (90-91) - abridgements of held rows.

### Candidate schema gaps (not filed)

Candidates for `BOOK-INGEST-AUDIT.md`, to be checked against what
`notable_npcs` and `gear` hold today before anyone files them:

- One stat block for two characters (The Twins, 85-86).
- An intelligent rune weapon with its own I.Q., alignment, name and
  regenerating M.D.C. (Yuko, 76; the Staff of Eylor's note, 82).
- An NPC's commanded followers with their own one-line figures (Elderroc's
  eight Stone Golems and elementals, 55-56; The Seeker's familiar, 89; the
  Hounds of Hell pack, 90-91).
- An item with several numbered powers, each with its own uses per day (the
  Necklace of Protection, 89).
- An NPC whose alignment changed, with the former alignment printed beside
  the current one (most of the White Knights and the Boulder Ridge crew).

## Rulings taken

Nate approved the import plan on 2026-12-15 with no changes; the choices
below were taken on the plan's recommendation that day, each with the option
not taken.

1. Only genuine gaps are imported: a name production already holds, from any
   book, is skipped, and on a value difference production wins. Not taken: a
   reconcile pass against the held rows.
2. The six inline-stat residents (Marc Bartaine, Farsight, Ms. Becky, Sheriff
   Bullet, "Cougar" McGee, Lady Carmen the Wise) stay out; extraction plan
   item 5 is not run. Not taken: partial NPC rows.
3. Lady White's TW Composite Body Armor (76) is kit prose in her NPC row. Not
   taken: a third gear row.
4. The Twins Hack and Slash are one row (filed as `BOOK-INGEST-AUDIT`
   `F164`). Not taken: two rows with the same figures.

### Not imported

- The six inline-stat residents and the TW Composite Body Armor (rulings 2
  and 3).
- The canine quick stats (90-91): prose in the Wolf Lord and The Seeker rows,
  not rows of their own.
- Every weapon, armor and magic item recapped in an NPC block that the
  catalog already holds (the gear table above).
- Tables, maps, settings and fiction: the salvage table, the six encounter
  and danger tables, the seven maps, elemental fortifications, group rosters,
  figures with no stat block, the towns, camps and epilogue (*What is
  deliberately left*).

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-14 | `pal/docs/siege-on-tolkeen-surveys` | cache built (114 pp), survey written, offset +1 verified |
| 2026-12-16 | `pal/data/siege-on-tolkeen-5-boulder-ridge` | batch 1: 5 notable NPCs (Elderroc, Blue Stone, Pure Spring, Kravenmaw, Fireheart, 55-61) with 27 attacks, `~548-siege-on-tolkeen-5-boulder-ridge.sql`; the commanded followers filed as `BOOK-INGEST-AUDIT` `F163` |
| 2026-12-16 | `pal/data/siege-on-tolkeen-5-white-knights` | batch 2: 8 notable NPCs (Lady White, Silent Wind, Tank, Ice Man, Enerton the Destroyer, Giz the Fixer, Malcolm, The Twins Hack and Slash as one row, 74-86) with 75 attacks, `~549-siege-on-tolkeen-5-white-knights.sql`; the two-character block filed as `BOOK-INGEST-AUDIT` `F164` |
| 2026-12-16 | `pal/data/siege-on-tolkeen-5-hounds-hacks` | batch 3: 7 notable NPCs (Wolf Lord, The Seeker, Big Jack, Little Jack, Tools, Chop-Doc, Weaver, 86-96) with 59 attacks, `~550-siege-on-tolkeen-5-hounds-hacks.sql`; the canine pack and the Seeker's familiar are prose under `F163`, the gang's worn armor prose under `F162`, so no new finding |
| 2026-12-16 | `pal/data/siege-on-tolkeen-5-magic-items` | batch 4: 2 gear rows, category magic (Yuko the True Samurai Rune Sword 76, the Magical Necklace of Protection 89), `~551-siege-on-tolkeen-5-magic-items.sql`; the intelligent weapon filed as `BOOK-INGEST-AUDIT` `F165`, the per-gem uses per day as `F166`; status `imported` |

### What remains

`node scripts/source-coverage.mjs --remote`, 2026-12-16, after batch 4 was
applied: `siege-on-tolkeen-5  22 / 0` (22 traceable rows, none other).
Nothing in the extraction plan remains: items 1-4 are in, and item 5 is out
by ruling 2.
