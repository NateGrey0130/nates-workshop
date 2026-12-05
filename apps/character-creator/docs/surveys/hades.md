# Rifts Dimension Book 10: Hades, Pits of Hell — survey

**Status:** `imported` — gear, vehicles, the eight new demons, the eight monsters and Netherbeasts, the Rifts printings of the fifteen held demons, the held worms and gargoyles brought to this printing, the Demon High Priest and the Demon Priest as creature rows, and all forty-one notable NPCs (three batches) shipped; no class, by the DB10 ruling. What was left, and why, is under *Deliberately left*; the rulings are under *Open questions for Nate*. (2026-12-05)

**Rows citing this book:** gear 20, vehicles 5, notable_npcs 41, creatures 32

Slug `hades`. Cached from `Rifts- Dimension Book 10 Hades- Pits of Hell.pdf`,
226 PDF pages, **text layer**. First printing August 2007, copyright 2007
(printed p.2). By Carl Gleba, with additional text by Kevin Siembieda.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

The first Minion War book: demon society, the demons of Hades, Soulmancy
weapons, Hades monsters, and a gazetteer of the dimension with its NPCs.

## Page offset

`page_offset: 1`: printed folio F is cache `p<F+1>` and `pymupdf` index F.
Folios read at cache p003-p004, p010, p050, p100, p220-p225, and on renders of
printed pp.4-5 and 90-91, all agree. The last printed folio is 224 (cache
p225); cache p226 is empty. No offset change seen.

Manifest damage (cache pages): welded 4, 5, 120, 146, 161, 187; corrupt glyphs
on 12 pages (cache p220 the most, 11); substituted digits on many pages
(`l`/`I` for 1, `O`/`0`, `D6` forms such as `ID4` and `106` for 1D6). Every
dice figure needs reading as an expression or off a render.

## The book's authority tables

| printed page | table | states |
|---|---|---|
| **4-6** | Contents | every section and entry with its page |
| **7** | Quick Find (with a map list) | a second index by name |
| **30** | Experience table, Demon High Priest | the only ladder printed in the book |
| **31** | Demons by Species | every demon species by tier (sub-demon, outcast, lesser, greater) |
| **24** | Minions of Hades by race and hierarchy | not read |

## Inventory

Counted from Contents and Demons by Species, then checked by a stat-label scan
of all 226 cached pages and a scan for fixed attribute lines and Quick Stats
headings on pp.128-224. Counts are entries, **not rows**.

| section | printed pages | what is there |
|---|---|---|
| Introduction, demon society, slaves, hierarchy, names, rebirth, Minion War | 8-26 | setting and GM tables; no rows |
| Demon High Priest O.C.C. and Demon Priest | 27-31 | 2 class entries, both NPC villains by the book |
| Sub-Demons (the gargoyle species) | 32-40 | 5 entries, each open to player characters |
| Lesser Demons | 40-60 | 13 entries (Taursis included) |
| Greater Demons | 60-80 | 10 entries (Death Demon included) |
| The Four Demon Beetles | 80-82 | 1 stat entry |
| Demon Lords | 82-88 | overviews only; p.82 sends the reader to Dragons and Gods for full stats |
| Soulmancy and Demon Bone Weapons | 89-91 | 13 named bone weapons |
| Artillery, transport, drums, other technology | 91-95 | Hell Cannon, Soul Cannon, Soul Eater transport, War Drums |
| Monsters and Netherbeasts | 95-106 | Ant Lion, Murmur's Black Vultures, Psi-Hawk, Sand Worm; 4 Netherbeasts (Desert Howler, Serpent Lion, Infernal Mastodon, Pit Viper) and customizing rules (99-100) |
| Worms of Taut | 106-112 | 6 entries (Blow, Fire, Nipper, Serpent Beast, Tri-Fang, Tomb) |
| Terrain, weather, gazetteer, encounter tables | 112-224 | setting, hazards, flora, about 39 NPC blocks, shop items, 2 giant statues (about p.208) |

### Zero, and how it was checked

- **Spells:** Contents has no spell section. The only `P.P.E. Cost` lines are on
  p.166, in the City of the Ancients pyramid section (location functions).
  Soulmancy (89) enchants weapons with existing level 1-4 spells.
- **Psionics, super abilities, skills:** no section in Contents. The Brass
  Guard II training (155-156) is a skill package for NPCs.
- **Experience tables:** one (p.30). The five gargoyle entries point at the Dog
  Boy (p.33), Psi-Stalker (pp.35, 36) and Dragon (pp.38, 40) ladders.

## Classes

### Player-open entries (5) — pp.32-40

| entry | pages | ladder |
|---|---|---|
| Gargoylite | 32-34 | Dog Boy |
| Gargoyle | 34-35 | Psi-Stalker |
| Gurgoyle | 35-36 | Psi-Stalker |
| Gargoyle Mage | 37-38 | Dragon |
| Gargoyle Lord | 38-40 | Dragon |

All five names are already published classes in production, and creatures from
the Palladium Fantasy main book (pp.313-315) and World Book 5 (pp.197-202).
Page ranges are from Contents and the cache page of each player-character
line; fix them off a render if used.

### NPC-only by the book

- **Demon High Priest** O.C.C. (27-30), with the XP table: p.29 bars it from
  players. No class by this name found in production.
- **Demon Priest** (30-31): headed as non-player villain.

Every lesser and greater demon entry read states it is not available as a
player character (pp.41-81).

## Catalog diff

Run against **production** (read-only `SELECT`s, `--remote`, 2026-12-03), by
name fragments. `catalog-diff.mjs` itself was **not** run; names were compared
by hand. No row in `gear`, `vehicles`, `creatures`, `notable_npcs`,
`imported_classes` or `spells` mentions this book's title.

| category | in book | already held | looks missing |
|---|---|---|---|
| gargoyle entries (classes) | 5 | 5 | 0 |
| Demon High Priest, Demon Priest | 2 | 0 | 2 (NPC-only) |
| lesser and greater demons (creatures) | 23 | 15, all Palladium Fantasy main book pp.315-325 (Jinn also Africa pp.69-70) | 8: Demon Bat, Demon Fly, Taursis, Ghouls and Nasu, Succubus and Incubus, Brek-Shall, Death Demon, Soul Catcher |
| Worms of Taut | 6 | 6, Conversion Book One pp.185-190 (a Tomb Worm and a Serpent Beast also from Old Ones) | 0 |
| other monsters and Netherbeasts | 8 | 0 | 8 |
| Four Demon Beetles | 1 | 1, Dragons and Gods pp.213-214 | 0 |
| Demon Lords | overviews | Modeus, Andras, Succor-Bemoth, Abdul-Ra, Belphegor, Murmur, Abrasax, all Dragons and Gods pp.203-219 | no stats here |
| notable NPCs | about 39 | none of the 11 names spot-checked | about 39 |
| gear | 13 bone weapons plus shop items | `Bone Knife` exists as an estimate row with no published price | about 15-20 |
| vehicles | Hell Cannon, Soul Cannon, Soul Eater, Modeus and Andras statues | none | 4-5 |

Not the same thing despite the name: World Book 35's `BEW Blood Rifle` and Hell
ships (the p.130 Blood Rifle here is a techno-wizard weapon; compare before
adding); the `Nasu` notable NPC from Pantheons pp.199-201 (this book's Nasu is
the female ghoul). Harpies (mentioned p.163) are held from Conversion Book One.

### NPC list (names from Quick Stats and attribute blocks)

Drexsala, Ankhkus (128; Ankhhus here was a typo); Waylard, Drake (131); Duke Diso, Graxon (133); Dogma
(134); Duke Ezkel (135); Demon High Priest Maliki (138); General Zukel (140);
Prince Zorba (141); Prince Pollux, Princess Raja (142); Prince Whisp, Prince
Ma'Kal (143); Duke Namlack (166); Rags (173); the Twin Princes Bal'Bes and
Bes'Bal (about 175-176); Sekloc (184); King Lokar (185); Ba'Zal (188-189);
Anadax (196); Aeroes, Forge, Gran, Nautic (198); Prince Black (202); Getrix
(203); Skar (204); Youngpuss (207); Sovereign Casteel (212); Lord Karnack
(214-216); Lomak, Scab, Nax (218); Bygone, Rubiz (220); Zipit (221). Many are
short quick-stat blocks. Not read entry by entry.

## Extraction plan

1. **Creatures, 16 new** (pp.40-67, 95-106): the 8 demons and the 8 monsters
   and Netherbeasts. Two batches. Ghouls/Nasu and Succubus/Incubus may each be
   one row or two.
2. **Gear, about 15-20** (pp.89-91, 94, 129-132, and the flora and drink items
   in the gazetteer).
3. **Vehicles, 4-5** (pp.91-94, about p.208), through `vessel-sql.mjs`.
4. **Notable NPCs, about 39** (pp.128-221), in two or three batches.
5. Classes: none unless question 1 or 2 says otherwise.

Estimated 75-85 rows.

## Deliberately left

- Setting, demon society, names, rebirth tables, war narrative (8-26).
- Demon Lord overviews (82-88): the stat rows are held from Dragons and Gods.
- No held entry is left. The 15 held demons: fourteen have Rifts rows and the
  Rifts Jinn was updated in place (ledger, `pal/data/hades-creatures-3`). The
  6 held worms and the 5 held Rifts gargoyles (creature rows and classes) were
  updated in place (ledger, `pal/data/hades-updates`).
- Terrain, weather and encounter tables (112-224).
- Brass Guard II training package and Netherbeast customizing: no table for
  a template applied to another row.
- Succor-Bemoth's Bio-Wizard augmentation (about pp.220-221) as a template: the
  three augmented demons are NPC rows (Bygone, Rubiz, Zipit), each describing
  its own augments; the general process, its level loss and its insanity rule
  are named in those rows and not stored apart. The same template gap as the
  Netherbeasts, under *Schema gaps*.
- Notable NPCs not stored: none. All 39 names in the list above shipped, plus
  Cinder (197), a block the list missed, and Mox (218), who has no block of
  his own and carries Scab's figures, as Scab's entry says. Lord Karnack's
  second class (5th level Diabolist) is in his `occ` text; `level` holds his
  Wizard level, 12.
- Yellow Cactus, Water Fruit and Sand Melon (127-128), as the gear row of
  the ledger says.

## Schema gaps

- No place for a creature variant or add-on template (customized Netherbeasts,
  Brass Guard training, Taursis random heads and powers, pp.45-47).
- Hades printings give Mega-Damage stats for creatures the catalog holds in
  S.D.C. form from Palladium Fantasy; one name, two settings.

## Not verified

- Whether Taursis or Succubus exist under another name.
- The p.24 hierarchy list, pp.94-95 other technology, pp.129-132 and gazetteer
  item prices, and the exact pages of the statues and several NPC blocks.

## Likely overlap with other books

Dimension Book 11: Dyval is the paired book (Minion War, Deevils, a matching
war section; p.88 ties Abdul-Ra to a Dyval ruler). Demon Lords and Beetles
overlap Dragons and Gods; demons overlap the Palladium Fantasy main book;
Worms of Taut overlap Conversion Book One.

## Open questions for Nate

1. Demon High Priest and Demon Priest: leave out, as the book bars players, or
   import as NPC-villain classes?
2. The 26 held entries (15 demons, 6 worms, 5 gargoyles): keep the existing
   rows only, or add this book's Mega-Damage versions (as separate rows, or as
   corrections to class rows if comparison shows this book is the newer text)?

**Answered (Nate, 2026-12-03, ruling DB10, and the standing rulings for the
dimension books):**

1. Both priests are barred from players, so they are creature rows, not
   classes (not taken: NPC-villain classes). Shipped in `pal/data/hades-npcs-1`.
2. The held Palladium Fantasy (S.D.C.) demons get separate Rifts rows; the
   held same-system worms, gargoyles and the Rifts Jinn are updated in place
   where this book differs, the old figure noted (not taken: keep the held
   rows only). Shipped in `pal/data/hades-creatures-3` and
   `pal/data/hades-updates`.
3. Standing: the purpose is players and GM (not taken: players first); data
   only, an app gap becomes a finding in `BOOK-INGEST-AUDIT.md` (not taken:
   small code or schema fixes); newest wins in the same system, a different
   system gets its own Rifts row; barred races stay creatures; smaller calls
   take the survey's recommendation or the simplest faithful option, recorded
   in the ledger. Out: lore, adventures, GM random generators.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-03 | `pal/docs/dimension-books-surveys` | survey written, offset 1 verified. No D1 change. |
| 2026-12-03 | `pal/data/hades-gear` | `~425-hades-gear.sql`: 20 gear rows (the thirteen Notable Demon Bone Weapons, Demon War Drums, Lord Koth, Blood Rifle, Mage Power Potion, Fire Wine, Thorn Tree Wood, Weeper's Blood); `~426-hades-vehicles.sql`: 5 vehicles (Hell Cannon, Soul Cannon, Soul Eater Demon Transport, Modeus and Andras statues) with 22 locations and 14 weapon entries. Every figure read off a page render. Applied `--remote` before the merge. Calls: Demon Bone Knife is a new row beside the held estimate-row Bone Knife; the vehicle slug is `hades-hell-cannon` (gear holds World Book 35's `hell-cannon`); `blood-rifle` is new, not World Book 35's BEW Blood Rifle; bone weapons store 100,000 credits, the low end of p.131's range; the statues are two rows because only Andras flies. Not extracted: Yellow Cactus, Water Fruit and Sand Melon (printed 127-128, Allvice orchards). No app gap found, so no finding. |
| 2026-12-04 | `pal/data/hades-creatures-1` | `~449-hades-creatures-1.sql`: 8 creature rows (Demon Bat, Demon Fly, Taursis, Ghouls and Nasu, Succubus and Incubus, Brek-Shall, Death Demon, Soul Catcher) with 32 `stat_attacks`; creatures citing the book 0 to 8. Production held none of them. Every figure read off page renders of printed 41-47, 53-54 and 59-67, then checked independently against them (one fix: the Taursis fish-head bite). Applied `--remote` before the merge. Calls: all eight are barred from players, so creature rows (DB10 ruling); each paired entry (Ghouls and Nasu, Succubus and Incubus) is one row, as the book prints one stat block; the Taursis random body, feet, head and power tables are summarised in its description. App gap: the Taursis parts tables have no shape, filed as `BOOK-INGEST-AUDIT.md` F150. |
| 2026-12-04 | `pal/data/hades-creatures-2` | `~450-hades-creatures-2.sql`: 8 creature rows (Ant Lion, Murmur's Black Vulture, Psi-Hawk, Sand Worm, and the Netherbeasts Desert Howler, Serpent Lion, Infernal Mastodon and Pit Viper) with 33 `stat_attacks`; creatures citing the book 8 to 16. Production held none of them. Every figure read off page renders of printed 95-106, then checked against them. Applied `--remote` before the merge. Calls: all eight are animals, not player races, so creature rows; the Desert Howler and Serpent Lion are stored as the wild beast, with the Customized Netherbeasts tables (printed 99-101) named in their descriptions and not stored. App gap: that pick-by-budget template has no shape, filed as `BOOK-INGEST-AUDIT.md` F151. |
| 2026-12-04 | `pal/data/hades-creatures-3` | `~451-hades-creatures-3.sql` and `~452-hades-creatures-3b.sql`: 14 creature rows, the Mega-Damage printings of the held Palladium Fantasy demons (Alu Demon Hound, Aquatics, Banshee, Couril, Labassu, Lasae, Mares, Shedim, Baal-Rog, Demon Locusts, Gallu, Magot, Night Owl, Raksasha) as `<slug>-hades`, with 44 `stat_attacks`; creatures citing the book 16 to 30. `~453-hades-jinn-africa-fix.sql`: the held Rifts row `jinn-africa` brought to this book's printing (printed 73-75) in ten fields and one attack, each naming Hades and noting the World Book 4 figure. Production held none of the fourteen, and every `~453` guard matched production before the apply. Every figure read off page renders of printed 47-58 and 67-80, then checked independently against them (fixes: Demon Locusts habitat, three missing Perception bonuses, one Baal-Rog sentence). Applied `--remote` before the merge. Calls: a different system gets its own Rifts row and the Palladium Fantasy rows are untouched (DB10); `jinn-africa` is the same system, so it is updated in place and keeps its World Book 4 `source_book`, so neither survey's row count moves; each row stores the M.D.C. figures with the S.D.C.-setting ones in `pools_note`; the book's own contradictions (Couril size, Night Owl P.P.E., Labassu P.P.E. on an n/a P.E.) are kept as printed and named. No app gap found beyond the two-settings gap already under *Schema gaps*, so no finding. |
| 2026-12-04 | `pal/data/hades-updates` | `~454-hades-taut-worms-fix.sql`: the six held Worms of Taut (Blow Worm, Fire Worm, Nippers, Serpent Beast, Tri-Fang, Tomb Worm; Conversion Book One) brought to this book's printing (printed 106-112). `~455-hades-gargoyle-creatures-fix.sql`: the five held Rifts gargoyle creature rows (World Book 5). `~456-hades-gargoyle-classes-fix.sql` and `~457-hades-gargoyle-mage-lord-classes-fix.sql`: the five published gargoyle R.C.C.s (gargoylite, gargoyle, gurgoyle, gargoyle-mage, gargoyle-lord; World Book 5 p.197-202) rewritten whole by `class-fix-sql.mjs` (printed 32-40). Every row updated in place, keeping its source_book and naming Hades and the page beside each changed figure with the old one noted, so no row count moves. Every figure read off page renders, then checked against them (fixes: the gargoyle lord creature's magic-weapon damage, the gargoyle class's page citations). Applied `--remote` before the merge. Calls: same system, so in place (DB10); where Hades omits a held figure (the Mage's invisibility, teleport and four psionic powers; darkness sight; psychic level) it is kept and the omission recorded; the Mage's two S.D.C.-world pools, both printed on p.37, are both kept; the experience ladders already matched the tables Hades names. Not carried: the Worms' summoning introduction and Rifts Earth range (p.106), the Blow Worm's clean-up times (p.108), the Mage's life span line (p.37). No app gap found beyond the two-settings gap under *Schema gaps*, so no finding. |
| 2026-12-04 | `pal/data/hades-npcs-1` | `~458-hades-npcs-1.sql`: the Demon High Priest O.C.C. (printed 27-30) and the Demon Priest (30-31) as 2 creature rows with 1 `stat_attacks` (Retributive Punishment), and the first 8 notable NPCs (Drexsala, Ankhkus, Waylard, Drake, Duke Diso, Graxon, Dogma, Duke Ezkel; printed 128-136) with 2 `stat_attacks`; creatures citing the book 30 to 32, notable NPCs 0 to 8. Production held none of the ten (`catalog-diff.mjs --remote`, 2026-12-04). Every figure read off 110 dpi page renders, then checked against them. Applied `--remote` before the merge. Calls: both priests are barred from players, so creature rows, not classes (DB10); being O.C.C. templates with no attribute dice, their pool columns are empty and `pools_note` carries the requirements, bonuses and P.P.E. rule, and the High Priest's `skills_note` the p.30 experience table; each NPC's hp, sdc and ar hold the book's S.D.C.-world figures beside its M.D.C. (Duke Diso's line is printed as his Hades figures, and stored as printed); the quick stats print no combat figures, so combat is NULL; the book spells the Alu captain Ankhkus. No app gap found beyond the two-settings gap under *Schema gaps*, so no finding. |
| 2026-12-05 | `pal/data/hades-npcs-2` | `~459-hades-npcs-2.sql`: the second batch of 14 notable NPCs (Demon High Priest Maliki, printed 138; the Hades War Council, General Zukel, Prince Zorba, Prince Pollux, Princess Raja, Prince Whisp and Prince Ma'Kal, 140-143; Duke Namlack, 166-167; Rags, 173; the Bridge Princes Bal'Bes and Bes'Bal, 175-176; Sekloc, 184; King Lokar, 185; Prince Ba'Zal, 187-189) with 6 `stat_attacks`; notable NPCs citing the book 8 to 22. Production held none of the fourteen (`catalog-diff.mjs --remote`, 2026-12-05). Every figure read off 110 dpi page renders, then checked against them. Applied `--remote` before the merge. Calls: the twins share one printed stat line, so two rows carrying the same figures, and the pair's alignment, printed as Diabolic and Miscreant without saying whose, is stored as both on each; Rune weapon damage printed with no unit is stored as M.D. and each such attack says so; only the twins and Ba'Zal print combat figures, so the rest have combat NULL; Maliki is a mortal, so his row holds S.D.C. figures only. No app gap found beyond the two-settings gap under *Schema gaps*, so no finding. |
| 2026-12-05 | `pal/data/hades-npcs-3` | `~460-hades-npcs-3.sql`: the third and last batch of 19 notable NPCs (Anadax, 196-197; Cinder, 197; the Elemental Witch Clan's Aeroes, Forge, Gran and Nautic, 197-198; Prince Black, 202; Getrix, 202-203; Skar, 203-204; Youngpuss, 207; Sovereign Casteel, 212; Lord Karnack, 214-215; Lomak, Scab, Mox and Nax, 218; the augmented demons Bygone, Rubiz and Zipit, 220-221) with 14 `stat_attacks`; notable NPCs citing the book 22 to 41. Production held none of the nineteen (`catalog-diff.mjs --remote`, 2026-12-05); the one name match, Gran, is the Dinosaur Swamp NPC, so this one is `gran-gurgoyle`. Every figure read off 120 dpi page renders. Applied `--remote` before the merge. Calls: Cinder, a Fire Dragon hatchling missing from the NPC list, was found by a search of pp.196-224 and added; Mox has no block, so his row repeats Scab's figures and says so; weapon damage printed with no unit is stored as M.D. and each such attack says so; only Lord Karnack prints combat figures; his Diabolist levels are in `occ`, his Wizard level in `level`. The book is now `imported`. No app gap found beyond the two gaps under *Schema gaps* (two settings, and a template applied to another row, which the Bio-Wizard augmentation is), so no finding. |
