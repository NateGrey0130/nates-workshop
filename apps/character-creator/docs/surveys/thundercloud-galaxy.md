# Rifts Dimension Book 14: The Thundercloud Galaxy — survey

**Status:** `imported` — all gear (45 rows: printed 27-38 and the exotic weapons and equipment, 112-114), all nine vehicles (29-31, 115-121), all eighteen classes (the three Denlech O.C.C.s, Bultungin, CheDive, Exile, Kasaro, Kujamoya, Mariman, Rompo, Shakdan, the Shakdan Doctor/Interrogator, Shing, Trensik, Tsongkuba, Whetu, Zuwadza and Abatwa, 49-90) and all nine creatures (87-107) are in; what was left out, and why, is under *Extraction plan* and *What remains*. (2026-12-04)

**Rows citing this book:** classes 18, gear 45, vehicles 9, spells 1, creatures 9

Slug `thundercloud-galaxy`. Cached from
`Rifts- Dimension Book 14 The Thundercloud Galaxy.pdf`, 162 PDF pages.
`ocr-book.py` took it as a text layer, but **the PDF is a scan carrying an
invisible OCR layer** (the PDF metadata names a Brother scanner and Adobe
Acrobat, and the text is drawn in the invisible render mode). Copyright 2011,
first printing April 2011 (printed p.2).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

`page_offset: 1`: printed folio F is cache `p(F+1)`, `pymupdf` index F, and
`read-columns.py F+1`. Readings that agree: 88 cache pages print a folio at
offset 1; the Contents folios 4 and 5 are on cache p005 and p006; the last
page prints 160 on cache p161. Cache p001 is the front cover and p162 the back.
**Last printed folio: 160** (the manifest says 159; pp.159-160 are
advertisements, and the content ends on p.158).

Cache p007 reads `9`. It is not a folio and not an offset change. The page is
a full-page illustration (printed p.6, no visible folio), its PDF page is
rotated 180 degrees, and the `9` is a hidden OCR artefact; p008 prints 7.

Manifest keys, by cache page: welded p003 and p136 (printed 2 and 135);
corrupt p160 (printed 159, an advertisement); substituted digits on 21 pages
(the most on cache p140). **Those counts understate the damage.** The layer
also reads `1D6` as `106`, `1D4` as `104` or `ID4`, and `100` as `I 00`, which
the detector does not count. Every figure that goes into a row comes off a
render. Renders at ordinary resolution are clean and fully legible.

## The book's authority tables

| printed pages | table | states |
|---|---|---|
| **4-5** | Contents | every section, class heading, creature, item heading and vessel, with its page |
| **54-85** (each entry) | per-race Experience Level and Available O.C.C. fields | which ladder a race uses and which O.C.C.s it may take |
| **86** | Monsters & Exotic Species list | the nine creature entries and the two minion templates |

There is no Quick Find, no index and **no experience table** anywhere in the
book. The Contents text layer comes out with page numbers detached from names;
read pp.4-5 from a render. Contents does not say which entries are playable.
Prices are printed once, in each item's entry.

## Inventory

Counted from the Contents, a per-page scan of stat-block labels (attributes,
alignment, skills blocks, M.D.C., damage, cost, crew, P.P.E., I.S.P.,
experience) over all 162 cached pages, and renders of the pages that decide a
count. Row counts are estimates.

| section | printed pages | what is there |
|---|---|---|
| Colonization history, major powers, galaxy map and facts | 7-18 | setting |
| The Elder Races and the template for making one | 19-22 | an NPC-only generator template, no row |
| The Dominators: lore, relations, salvageable ship technology | 23-27 | setting; no stat block |
| Dominator combat items, auto-armor, Time Dilation Disc | 27-31 | 9 gear, 2 armor suits |
| The Gene-Tech: lore | 31-33 | no stat block; refers to Anvil Galaxy |
| Gene-Tech chemicals, devices, restoration alteration table | 33-38 | 18 gear |
| Bushi Federation, Denlech history and politics | 38-48 | setting |
| Denlech O.C.C.s | 49-53 | 3 classes |
| People of the Thundercloud | 54-86 | 14 class entries (below) |
| Monsters & Exotic Species | 86-106 | 9 entries |
| Monster creation, environment and diet tables | 107-112 | GM generator tables, no rows |
| Exotic weapons and equipment, contra-gravity accessories | 112-114 | 10 gear |
| Colony vessels and robots | 115-118 | 5 vehicles |
| Technology of the Exiles | 118-121 | 2 vehicles |
| Colony creation and indigenous-people tables | 121-138 | GM generator tables, no rows |
| Adventures based on discovering ruins | 139-158 | adventure tables, no stat blocks |
| Advertisements | 159-160 | nothing |

**Zero, and how it was checked.**

- **Spells:** no spell section. The P.P.E. cost hits are race stats, the
  Zuwadza weapon-enchantment powers (pp.85-86, class abilities) and lists
  naming existing spells (Shakdan p.74, Zuwadza p.86, Abatwa p.90).
- **Psionic powers:** no section. The Denlech special abilities (pp.50-52)
  include variants of existing powers and the Denlech-only disruption field;
  they belong in the classes.
- **Super abilities:** none; the Elder template (p.22) only names existing ones.
- **Skills:** no skill section. Special skills (Shakdan pp.74-75, Zuwadza
  p.85, the Exile skill sets pp.61-62) are class content.
- **Notable NPCs:** none. No page has a name field, and no stat block was
  found past p.106 other than items and vessels.
- **Experience tables:** none.

## Classes

### Playable entries (18)

| class | pages | kind | ladder the entry names |
|---|---|---|---|
| Denlech Settler | 49-51 | O.C.C. (human), with a random special-ability table | none |
| Denlech Keeper of the Forbidden | 51-52 | O.C.C. (human), with its own special-ability table | none |
| Denlech Avenger | 52-53 | O.C.C. (human) | none |
| Bultungin | 54-56 | R.C.C. only; takes no O.C.C. | Galactic Tracer |
| CheDive | 57-59 | race, takes an O.C.C.; M.D.C. by location | the O.C.C.'s |
| Exile | 59-63 | race, takes an O.C.C.; alternative is Spacer plus one of the skill sets on pp.61-62 | Spacer for the alternative |
| Kasaro | 63-66 | race; tribal R.C.C. skills, or an O.C.C. if domesticated | Wilderness Scout or Spacer |
| Kujamoya | 66-68 | R.C.C., optional O.C.C. | Wilderness Scout or Spacer |
| Mariman | 68-70 | race, takes a Men-at-Arms O.C.C. | none named |
| Rompo | 70-72 | R.C.C.; playable with G.M. approval (71) | Wilderness Scout or Spacer |
| Shakdan | 72-74 | race; a player one is a runaway who takes an O.C.C. (72-73) | none named |
| Shakdan Doctor/Interrogator | 74-75 | O.C.C., Shakdan only | none named |
| Shing | 75-78 | R.C.C. with separate male and female skills; alternative magic O.C.C.s | Ley Line Walker or Noro Mystic |
| Trensik | 79-80 | race, takes a Men-at-Arms O.C.C. | the O.C.C.'s |
| Tsongkuba | 81-82 | race, takes a Men-at-Arms O.C.C. | the O.C.C.'s |
| Whetu | 82-84 | race, takes an O.C.C. (limits on p.83) | the O.C.C.'s |
| Zuwadza | 84-86 | race with the Shausa-raheem weaponsmith R.C.C.; no O.C.C. | Noro Mystic Warrior |
| Abatwa | 89-90 | Faerie Folk, marked as an optional player character; equivalent skills only, no skill selection | none |

Page ranges are from the Contents starts; the extraction fixes each class's own
`source_book` pages off a render. Whether Kasaro is one row or a tribal and a
domesticated pair is the extraction's to settle (one stat block). Shing's two
skill lists need one row with a choice or two rows.

**Id collisions:** none found by name in production.

### NPC-only or not a class

- **Elder Race template** (22): the book marks it unavailable to players.
- **Dominators, Gene-Tech** (23-33): no stat block in this book.
- **Adze Beetle Witch** (92-93) and **Yboor Zombie** (106): minion
  transformations carried by their creature entries.

## Creatures (9) — pages 86-106

Abada (Thundercloud Unicorn) 87-89, Abatwa 89-90, Adze (Blood Beetle) 91-94,
Batamzinga (Lizard Bat) 94-96, Lurduuk (Lightning Bird) 96-97, Nkoli
(Thundercloud Crocodile) 97-99, Pyashche Probe 100-102, Umdhlebi Tree 103-104,
Yboor 104-106. The Pyashche Probe is printed in vessel form (model type, crew,
M.D.C. by location, weapon systems) but is presented as a creature; see *Open
questions*.

## Gear (37 entries; about 47 if the multi-part entries are split)

| group | pages | entries |
|---|---|---|
| Dominator weapons and devices | 27-31 | 9: Gravity Wave Pistol and Rifle; Nova Plasma Accelerator Pistol and Rifle, each in a giant Dominator size and a human size (4); Molecular Blades (one entry with six blade sizes, 29); Sensor Spoofers; Time Dilation Disc |
| Gene-Tech chemicals | 33-34 | 9: Mind Boost, Psi-Boost, Minor Healing Booster, Super Healing Booster, Physical Booster (one price, five types), Super-Strength Infuser, Super-Strength Inhibitor, Body Booster, Mega-Body Booster |
| Gene-Tech devices | 34-38 | 9: Anti-Gravity Flight Vest, Auxiliary External Lung, Floating Light Sphere, Pacifier stun gun, Restoration Machine, Sleep or Sedation Inducer, Spectral Monocle, Surgical Gauntlet, Zap Rod |
| Exotic weapons and equipment | 112-114 | 10: Throwing Irons (with Vibro-Blade and magic versions), Patchwork Armor (light and heavy, random M.D.C.), Denlech Long Rifle, Tranquilizer Capture Gun, Trensik Rail Gun, Desslyth Variable Blast Rifle, and four contra-gravity rifle accessories (belt feed, mini-drum, speed loader, grenade launcher) |

The Restoration Machine's random alteration table (36-37) is part of that
entry, not rows of its own.

## Vehicles (9)

| entry | pages |
|---|---|
| Light Dominator Auto-Armor | 29-30 |
| Heavy Dominator Auto-Armor | 30-31 |
| Colony Riverboat | 115 |
| Homesteader Colony Spacecraft | 116 |
| Conestoga Colony Ship | 116-117 |
| Colony Med-Bot | 117-118 |
| Utility Robot | 118 |
| Exile "Heavy Hands" Power Armor | 119-120 |
| Exile "Beetle" Fighter | 120-121 |

## Catalog diff

Run against **production** (`--remote`) on 2026-12-03 with
`scripts/catalog-diff.mjs`, by names read from the Contents and renders. Names
only; no figures were compared.

| table | names | matched | missing | hand check |
|---|---|---|---|---|
| `imported_classes` | 21 (with variant forms) | 0 | 21 | no rename; nearest are other classes |
| `creatures` | 23 (creatures and races) | 0 | 23 | no rename |
| `gear` | 41 | 0 | 41 | no rename; related rows below |
| `vehicles` | 10 | 0 | 10 | no rename |
| `spells` | 45 named by classes | 44 | 1 | Death Word is held as `Deathword`; Negate Poison matches by alias |
| `skills` | 52 named by classes (a sample) | 45 | 7 | spelling or prefix differences or class abilities; no new row indicated |

Related rows held from other books, none of them a reprint:

- `TW Throwing Irons` (Book of Magic p.322) and `Scathach Magic Throwing Iron`
  (England p.42); no plain throwing-iron row turned up in the name search.
- `Tarlok Tranquilizer Gun` (Skraypers p.120) and tranquilizer rifles and darts
  from Heroes Unlimited, Nightbane and Northern Gun One.
- `K-HEX Plastique Cube` (Phase World Sourcebook p.56). The Long Rifle (113)
  fires K-Hex rounds and points at pp.55-56 of that book; whether the catalog
  holds a round was searched by name only, and none turned up.
- Several race-specific patchwork armors from D-Bees of North America.
- XP ladder sources are held: Spacer, Galactic Tracer and Noro Mystic Warrior
  were confirmed by name; Wilderness Scout and Ley Line Walker were not queried.

The class `skills` names that did not match: I.D. Undercover Agent,
Safe-Cracking, Zero Gravity Movement & Combat and Ship Mechanics are held under
those spellings or near ones; the extraction checks every class skill name.

## Extraction plan

Nothing is extracted or applied. Figures come off renders throughout.

1. **Gear**, 37-47 rows, pp.27-31, 33-38, 112-114. One batch per group above.
   First, so classes can name the Denlech Long Rifle and the others.
2. **Vehicles**, 9 rows, pp.29-31 and 115-121, through `vessel-sql.mjs`.
3. **Classes**, 18 rows, in batches: Denlech (3, 49-53); Bultungin to Mariman
   (5, 54-70); Rompo to Shing (4, 70-78); Trensik to Zuwadza and Abatwa
   (6, 79-90).
4. **Creatures**, 9 rows, pp.86-106, through `bestiary-sql.mjs`.

What is deliberately left, with the reason for each:

- Setting, history and politics (7-27, 31-33, 38-48): no rows.
- Elder Race template (22): an NPC generator.
- Monster creation, colony creation, indigenous-people and ruin-adventure
  tables (107-112, 121-158): GM generators with no catalog table.
- Salvageable Dominator ship technology (25-27): prose without item stat blocks.

## Schema gaps

- Random per-character special-ability tables (Denlech Settler pp.50-51,
  Keeper pp.51-52): a roll that picks one power set, some granting psionics or
  replacing Secondary Skills.
- Random-dice M.D.C. by location on an armor (Patchwork Armor p.113).
- Differing skill lists by sex within one race (Shing p.77).
- GM generator tables (monsters, colonies, ruins) have no home.

## Open questions for Nate

1. **Which races become classes.** Recommended: all 18, following the Anvil
   Galaxy rulings, with Rompo (G.M. approval), Shakdan (runaway only) and Abatwa
   (optional) marked as such. Taken on the recommendation, 2026-12-03.
2. **Pyashche Probe:** a `creatures` row (recommended, as the book files it) or
   a `vehicles` row. Taken on the recommendation, 2026-12-03: a creature row.
3. **Ladders where the book names none** (three Denlech O.C.C.s, Shakdan Doctor,
   Abatwa): recommended, take the default and say so in `extraction_notes`.
   Entries naming two ladders (Kasaro, Kujamoya, Rompo, Shing) need one chosen;
   recommended, the first named. Taken on the recommendation, 2026-12-03.
4. **Splitting** Molecular Blades into six sizes and Physical Booster into five
   types: recommended, split the blades (different damage), keep the booster as
   one row. Taken on the recommendation, 2026-12-03.

Nate's rulings for the whole import, 2026-12-03: the purpose is players and GM
(not taken: players first); data only, with app gaps filed as findings (not
taken: small code or schema fixes); an independent check row per batch (not
taken: the extractor's self-check); lore, adventures and GM random generators
are out.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-03 | `pal/docs/dimension-books-surveys` | cache built (162 pp), survey written, offset 1 verified. No D1 change. |
| 2026-12-03 | `pal/data/thundercloud-galaxy-gear-1` | `~424-thundercloud-galaxy-gear-1.sql`: 32 `gear` rows from printed 27-38 (6 Dominator guns, 6 Molecular Blades, Sensor Spoofers, Time Dilation Disc, 9 Gene-Tech chemicals, 9 Gene-Tech devices). Figures off 130 dpi renders, checked by an independent row. Applied `--remote` before the merge. |
| 2026-12-04 | `pal/data/thundercloud-galaxy-gear-2` | `~446-thundercloud-galaxy-gear-2.sql`: 13 `gear` rows from printed 112-114 (three Throwing Irons, two Patchwork Armors, Denlech Long Rifle, Tranquilizer Capture Gun, Trensik Rail Gun, Desslyth Variable Blast Rifle, four contra-gravity rifle accessories). `~447-thundercloud-galaxy-vehicles.sql`: 9 `vehicles` rows with 48 locations and 8 weapon entries from printed 29-31 and 115-121. Figures off 150 dpi renders. Applied `--remote` before the merge. |
| 2026-12-04 | `pal/data/thundercloud-galaxy-classes-1` | Five classes, one `add-<id>-class.sql` each: `denlech-settler` (49-51), `denlech-keeper-of-the-forbidden` (51-52), `denlech-avenger` (52-54), `bultungin` (54-57, R.C.C. only), `chedive` (57-59). Figures off 130 dpi renders, checked by an independent row. Published classes 5 more. Applied `--remote` before the merge. |
| 2026-12-04 | `pal/data/thundercloud-galaxy-classes-2` | Five classes, one `add-<id>-class.sql` each: `exile` (59-63), `kasaro` (63-66), `kujamoya` (66-68), `mariman` (68-70), `rompo` (70-72, G.M. approval, 71). Figures off 130 dpi renders, checked by an independent row. Published classes 5 more. Applied `--remote` before the merge. |
| 2026-12-04 | `pal/data/thundercloud-galaxy-classes-3` | Five classes, one `add-<id>-class.sql` each: `shakdan` (72-74, runaway only), `shakdan-doctor-interrogator` (74-75, Shakdan only, `overrides_race: [ppe_base]`), `shing` (75-78), `trensik` (79-81), `tsongkuba` (81-82). The Shing's script adds one `spells` stub, `Open Rift`, which its Dimension Magic names and no catalog row matches. Figures off renders, checked by an independent row. Published classes 5 more. Applied `--remote` before the merge. |
| 2026-12-04 | `pal/data/thundercloud-galaxy-classes-4` | Three classes, one `add-<id>-class.sql` each: `whetu` (82-84, O.C.C. limits on 83), `zuwadza` (84-86, the race with its Shausa-raheem weaponsmith R.C.C.), `abatwa` (89-90, optional player character). Figures off 150 dpi renders, checked by an independent row. Published classes 3 more. Applied `--remote` before the merge. |
| 2026-12-04 | `pal/data/thundercloud-galaxy-creatures` | `~448-thundercloud-galaxy-creatures.sql`: 9 `creatures` rows with 26 `stat_attacks` from printed 87-107 (Abada, Abatwa, Adze, Batamzinga, Lurduuk, Nkoli, Pyashche Probe, Umdhlebi Tree, Yboor), through `bestiary-sql.mjs`. Figures off 130 dpi renders. Creatures 9 more. Applied `--remote` before the merge. The book is `imported`. |

Choices in the gear-1 batch: Molecular Blades are six rows (one per blade type, each
with the entry's single printed price range); the Physical Booster is one row
for its five types; a price range is stored by its low end with the whole range
in `cost_note`; the Time Dilation Disc has no printed price and stores NULL;
the chemicals keep their printed names, their slugs carry `gene-tech-`; the
Restoration Machine's alteration table is summarised in its description; an
item's own M.D.C. is in its text, and the `mdc` column holds only the Flight
Vest's 30 points of upper-body armor.

Choices in the gear-2 and vehicles batch: Throwing Irons are three rows (traditional, Vibro-Blade,
magic) and Patchwork Armor two (light, heavy), each with its own damage, weight
or price; the generic names carry `thundercloud-` in their slugs; Patchwork
Armor's random M.D.C. by location is in the description and its `mdc` is NULL;
the four contra-gravity accessories are named `(CG Rifle)`, the grenade
launcher filed as a weapon and the rest as gear; the Long Rifle's K-Hex rounds
are not a row. The two Dominator Auto-Armors are filed as power armor; the
Homesteader and the Conestoga print no main body (hull thirds only), so
`mdc_main_body` is NULL; the Riverboat stores the standard 60-foot barge's 250;
the Exile machines print no price; numbered weapon entries that are not
weapons go in the description or passengers.

Choices in the classes-1 batch: the three Denlech O.C.C.s name no ladder, so
none stores an `xp_table` and the default applies; each random special-ability
table is one pick-one band-named group (the Avenger carries the Settler's
table, as its page directs), and an ability that replaces the Secondary Skills
lists them in its description for the level-one picks; the Keeper's and
Avenger's related lists, headed R.C.C. Related Skills on the page, are stored
as `occ_related_skills`; the Keeper's psionic sets are type major, inferred
from the Super powers they grant, and its "1D4+5 powers" is stored as 6 with
the roll in the note. Bultungin is an R.C.C. that excepts every occupation
group, copies production's `galactic-tracer` ladder as its page directs,
stores S.D.C. 0 (not applicable to werebeasts) and no `mdc_base`. CheDive's
Main Body is its `mdc_base` and the other locations a natural ability, its
per-sex extra attacks and psionics ride a pick-one sex group, and its psionics
are type minor, inferred.

Choices in the classes-2 batch: all five are R.C.C.s in one row each. The
Exile and the Mariman name no ladder, so the occupation's applies; Kasaro,
Kujamoya and Rompo print "Wilderness Scout or Spacer" and take the first named,
copying production's `wilderness-scout` ladder. The Exile's Alternative O.C.C.
(the Spacer plus one of nine MOS-style skill sets in place of the level-one
O.C.C. Related Skills) is a restriction in prose with all nine sets transcribed.
Kasaro and Kujamoya each print one stat block for a tribal R.C.C. and an
optional O.C.C., so each is one row whose `occ_restrictions` name the allowed
occupations, after the True Naruni. The Mariman's occupations are the
men-of-arms group plus the Wilderness Scout and the Vagabond by id. Rompo is
playable only with the G.M.'s approval (printed 71): tagged high-power, said in
a restriction, every occupation group excepted as for the Bultungin, and its
Hand to Hand: Expert priced at 2 as printed. Kujamoya's psionics are type minor,
inferred, and its quills' M.D.C. is armor in prose, not `mdc_base`. Rolled
skill counts are stored at their maximum with the roll in the note; conditional
bonuses are prose.

Choices in the classes-3 batch: the Shakdan is a race playable only as a
runaway (72-73), said in a restriction; its 01-60/61-00 magic split is a band
group whose 01-60 option carries the Doctor's runaway spell rules. The Shakdan
Doctor/Interrogator is Shakdan only and stores the runaway's figures (P.P.E.
3D6x10 +1D6+2 per level, the nine spells under 6 P.P.E. granted and 13 picked
from the other 18), the trained Doctor's in its descriptions and GM notes; it
names no ladder, so none is stored; its four special skills with no catalog row
are abilities carrying both base figures. It declares `overrides_race:
[ppe_base]` (taken on the recommendation 2026-12-04; not taken: leaving the
race's 6D6, printed 73, to win), pinned by name in `regression.mjs`. The Shing
is one row with male and female variants for its per-sex attributes, bonuses
and skills (77), takes the Ley Line Walker ladder, the first of the two named,
and its R.C.C. Magic is a band pick group of six whose sex limits are in the
note. The Trensik and the Tsongkuba take a men-of-arms O.C.C. or the Galactic
Tracer, use the O.C.C.'s ladder, and carry their Horror Factor saves per level
in `at_level`.

Choices in the classes-4 batch: the Whetu takes any O.C.C. but the men-of-arms
and magic groups (83) and uses its O.C.C.'s ladder; its Excavation and
Spelunking print (20%) with no sign and are read as +20%; its environmental
suits and armor are prose, with no catalog rows. The Zuwadza is one row for the
race and its Shausa-raheem R.C.C., excepts every occupation group, copies
production's `noro-mystic-warrior` ladder as its page directs, and grants its
sixteen spells by name with the half-cost rule in prose; the weapon-enchantment
powers are abilities, not spell rows. The Abatwa is an optional player character
with equivalent skills only, so every occupation group is excepted; it names no
ladder, so none is stored; its Horror/Awe Factor stores 7 (one Abatwa) with the
group figures in prose, and its I.S.P. 2D6 beside "psionics none" stays prose.

Choices in the creatures batch: the Pyashche Probe is a creature row, as the
book presents it, though printed in vessel form (ruling of 2026-12-03); its
M.D.C. by location is in `pools_note`. The Abatwa's creature row is separate
from its class row and marked playable. A row whose page prints figures by
age, form or size stores one and gives the rest in `pools_note`: the Nkoli
stores the adult, the Adze its insect form, the Probe the small probe. The
Abada's Awe Factor is stored as its Horror Factor. The Adze Beetle Witch
(92-93) and the Yboor Zombie (106) are carried inside their creature rows, not
rows of their own. Where the page contradicts itself (the Abatwa's spell level,
the Umdhlebi's save damage, the Yboor's kinetic resistance) the row keeps one
reading and quotes the other. The Monster Creation tables (107-112) give no
rows.

### What remains

- Every catalog row the extraction plan listed is in. Nothing was blocked.
- Creature figures printed by age, form or size live in prose (`pools_note`),
  not in rows of their own; no finding was filed for this shape.
- The Shing's alternative O.C.C.s replace its R.C.C. skills and magic (77),
  which nothing enforces: a pairing still offers both, said in its
  `extraction_notes`. No finding was filed, as for the Exile's replacing half
  above.
- The Exile's Alternative O.C.C. replaces an occupation's related picks with a
  skill set, which no key can carry; `BOOK-INGEST-AUDIT` `F131` (an ability
  option cannot grant a skill) is the nearest finding and covers only the adding
  half. No finding was filed for the replacing half, nor for Kasaro's and
  Kujamoya's R.C.C. skills that a pairing should drop (said in a restriction).
- The Keeper's 61-70 picks must come from one psionic category, which the
  picker does not enforce; it is said in the option. No finding was filed: the
  same rule on a Minor's two powers is recorded as not enforced under
  `BOOK-INGEST-AUDIT` `F140`. The random tables are picks, not rolls (`F145`).
- The schema gap for random-dice armor M.D.C. (Patchwork Armor) stands; the
  dice are in the description.
- `source-coverage.mjs` was not run for this book.
