# Rifts Dimension Book 11: Dyval - Hell Unleashed — survey

**Status:** `imported` — the plan is done: the eight Ice Wraith spells, 41 gear rows, the Screaming Fire Chariot, the 22 new creatures, the 12 held Deevils' Rifts rows and the Harpies update, the six playable races as classes, and all 48 notable NPCs with Tower Grim. What was left out on purpose is under *Left out on purpose*; the rulings are under *Rulings*. (2026-12-05)

**Rows citing this book:** classes 6, gear 41, vehicles 1, spells 8, notable_npcs 48, creatures 34

Slug `dyval`. Cached 2026-12-03 from
`Rifts- Dimension Book 11 Dyval- Hell Unleashed.pdf`, 226 PDF pages,
**text layer**. First printing March 2009 (copyright page, cache p003).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

**Read from `scripts/books.json`**: `page_offset: 1`, printed folio F is cache
`p<F+1>`. Checked by folio at printed 6, 49, 99, 149, 199 and 224; p226 is the
back cover. Welded: cache p005 and p176. Letters in digit slots are widespread
(105 pages): read numbers off renders.

## The book's authority tables

| page | table | states |
|---|---|---|
| 4-5 | Contents | sections and entries |
| 79 | experience tables | three ladders: Host, Lesser, Greater |

## Inventory

81 `Alignment` labels give 34 creature blocks and 47 NPCs; Pandemonium (73) has
a damaged label, making 35 creatures. Page spans come from headings; verify on
renders. Only printed 4-5 and 201-203 were rendered.

| category | rows | notes |
|---|---|---|
| creatures | 35 stat blocks: 22 new names, 13 held names | below |
| notable NPCs | 47, plus Tower Grim (213-215) | below |
| spells | 8 | Ice Wraith, 58-59 |
| gear | about 41 (about 30 if grouped) | below |
| vehicles | 1 | Screaming Fire Chariot, 202 |
| classes | 0 defined; 3-6 conditionally playable races | no O.C.C. |
| skills, psionics, super abilities | 0 | label scan; psionic names appear inside stat blocks; no new-skill section seen, not exhaustively read |

### Creatures

- Host: Cryxon 33-35, Stalkers 35-37, Harpies 37-39, Shock Dragons 39-42.
- Lesser: Bonelings 42-44, Deevils 44-46, Devilkins 47-48, Dire Harpies 48-50,
  Fenry 50-52, Fiends 52-54, Gorgons 54-56, Ice Wraith 56-59, Imps 59-61, Naga
  Deevil 61-62, Nexus Deevil 62-64.
- Greater: Deevil Dragon 65-67, Arch Fiend 67-69, Beast 69-71, Horror 71-73,
  Pandemonium 73-74, Serpents 74-77, Wraith 77-79.
- Steeds: Flying Horror 80-82, Infernal Sprite 82-83, Tri-Tops 83-84, Lava
  Serpent 84-86, Mimic 86-88, Shock Beast 88-90, Tiger Beast 90-92.
- Monsters: Devil Worm 92-93, Fire Scorpion 93-94, Ice Worm 94-95, Ice Golem
  155, Winter Storm Ice Demon 160-162, Magma Golem 165.

Playability: the Lesser and Greater entries checked are not available to players.
Cryxon, Stalker and Shock Dragon are not generally, but an outcast of selfish or
good alignment may be played, on the Psi-Stalker, Wilderness Scout and Dragon
ladders. Shock Beast (89) and Tiger Beast (90) are allowed and not recommended.
Harpies are not recommended. No statement seen for Flying Horror, Infernal
Sprite, Tri-Tops or Mimic.

### Notable NPCs (printed page)

Regent Boz 24, Sub-Regent Bal'thus 25, Hollowshade 26, Spar 27, Bloodbath
Lightpaw 28, Bloodletter 28, Regent Tuellywa 107, Sovereign Cryx 108, Sovereign
Gile 109, Sovereign Aka'Lon 118, Sub-Regent Oberon 119, Majordomo O'tho'leron
123, Regent Infinity Eyes 126, Blue Nimbus 127, Sethrith 128, Regent Gret'cha
139, Regent Bir'cha 143, Regent Felstus 145, Triad A'Ron 146, Triad Sanio 146,
Triad Renzo 147 (the text layer reads Rlmzo), Regent Arc'cus 157, Sub-Regent Ike'avis 160, Regent Ferringer
164, Krask 178, Sub-Regent Sooth Fire 181, Sub-Regent Dark Mist 183, Fast Finger
Lenny 184, Chase 185, Cosmo-Knight Luke Kingsford 185, Prince Agonizer Fury 186,
Flick 186, In-Kev 187, Regent Bone Wraith 189, Wahs Darb 190, King Spuntz 196,
Regent Pourmore 199, Sub-Regent Temptor 200, Regent Attavar 204, Regent Red
Shade 206, Warlord Bloodfeast 216, Regent Mind Fiend 218, Regent Dragonsin 219,
Regent Silent Death 221, Regent Bloodshade 222, Regent Infinite Chaos 223,
Regent Infinite Mayhem 224.

### Spells (level)

Encase Object in Ice 3, Ride Ice and Snow 4, Ice Sword 5, Meld with Ice or Snow
5, Frozen Blast 6, Melt Snow or Ice 7, Travel through Snow and Ice 7, River of
Ice 9.

### Gear

Fruit 101-102 (7), Sand Apples 135, Devil's Tears 135, Golden Apples 180, vault
items 187-189 (Staff of Time, Eagle Eye Map, Alchemist's Chest, two bracers),
Chrysteel weapons 200-201 (up to 9), Chrysteel armor 201 (4), patchwork armor
201 (4), dragon hide and demon hide armor 201-202, soul gems 203 (5), Halo
Stones and Chrysteel Blue Diamonds 204. The Dark Genesis Tome (215) is not in
the count.

## Catalog diff

Run against **production** (`--remote`), 2026-12-03.

- creatures (823 rows): 13 matched, 22 missing. The matches are Harpies
  (Conversion Book One p.156-157, system rifts) and 12 Palladium Fantasy main
  book rows (p.326-333, system palladium-fantasy, hit points rather than
  M.D.C.; Fenry by alias). The 12 need new Rifts rows under new slugs.
- notable_npcs (802 rows): 0 of 48. spells (1422): 0 of 8. vehicles (800): 0 of
  1. gear (5135): 0 of 41.
- classes: no class cites this book; class names were not diffed.
- The seven Deevil Lords are already held from Dragons & Gods p.192-202; this
  book gives them no stat block by the alignment scan.
- Megaverse in Flames holds different Dyval arms, artifacts (p.130-139) and
  overlords.

**Shared with Hades (DB 10)**, by 8-word shingle match, Dyval page / Hades page:
death and rebirth 16/19, squads 29/24, conversion notes 32/31-32, fire terrain
hazards 174-176/113-119, encounter table 192/192-193, front matter. No creature
stat block reprint was detected. Harpies (38) shares text with Conversion Book
One.

## Extraction plan

1. Spells, 8, pp.58-59.
2. Gear, about 41, and the chariot, pp.101-215.
3. Creatures, about 34 (22 new, the held PF names as Rifts rows), pp.33-165, via
   `bestiary-sql.mjs`.
4. Notable NPCs, 47-48, pp.24-224, via `bestiary-sql.mjs`.
5. Playable races, if wanted.

Left on purpose: lore, layers, maps, encounter, weather and anomaly tables.

## Schema gaps

Deevil Lord and Regent powers (13-15) have no table; neither do citadel traits
(103-105) or creature experience ladders.

## Open for Nate

1. Do the conditionally playable races become R.C.C.s, or creature rows only?
2. Do the 12 held PF Deevils get separate Rifts rows (recommended: yes), and
   does Harpies update the Conversion Book One row or add one?
3. Is Tower Grim an NPC row?

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-03 | `pal/docs/dimension-books-surveys` | cache built, survey written, `dyval` registered; no rows |
| 2026-12-05 | `pal/data/dyval-spells-gear` | `~461-dyval-spells-gear.sql`: the 8 Ice Wraith spells (58-59) and 41 gear rows (101-204); `~462-dyval-vehicles.sql`: the Screaming Fire Chariot (202) with 3 locations and 1 weapon. Re-diffed `--remote` 2026-12-05: none held. Applied `--remote` before the merge. |
| 2026-12-05 | `pal/data/dyval-creatures-1` | `~463-dyval-creatures-1.sql`: 7 new creatures from pp.33-64 (Cryxon, Dyval Stalker, Shock Dragon, Boneling, Ice Wraith, Naga Deevil, Nexus Deevil; the first three `playable`, their class rows to follow per DB11) with 31 attacks; creatures 890 to 897 `--remote`. None of the 7 slugs or names held `--remote` 2026-12-05. Applied `--remote` before the merge. |
| 2026-12-05 | `pal/data/dyval-creatures-2` | `~464-dyval-creatures-2.sql`: 9 new creatures from pp.65-92 (Deevil Dragon, Pandemonium, Flying Horror, Infernal Sprite, Infernal Tri-Tops, Lava Serpent, Mimic, Shock Beast, Tiger Beast; Shock Beast and Tiger Beast `playable`) with 36 attacks; `~465-dyval-creatures-3.sql`: Devil Worm, Fire Scorpion and Ice Worm (92-95) with 14 attacks; `~466-dyval-creatures-4.sql`: Ice Golem, Winter Storm Ice Demon and Magma Golem (155-166) with 13 attacks. Creatures 897 to 912 `--remote`. None of the 15 slugs or names held `--remote` 2026-12-05. Applied `--remote` before the merge. |
| 2026-12-05 | `pal/data/dyval-creatures-3` | `~467-dyval-deevils-1.sql`, `~468-dyval-deevils-2.sql`, `~470-dyval-deevils-3.sql` and `~471-dyval-deevils-4.sql`: Rifts rows for the 12 Deevils held from the Palladium Fantasy main book (Deevils, Devilkins, Dire Harpies, Fenry, Fiends, Gorgons, Imps, Arch-Fiends, Beasts, Horrors, Serpents, Wraiths), none `playable`, with 68 attacks; `~469-dyval-harpies-fix.sql`: the held Rifts `harpies` row brought to Dyval's figures (37-39) in place, `playable` 1, its three attacks untouched. Creatures 912 to 924 `--remote`. Applied `--remote` before the merge. |
| 2026-12-05 | `pal/data/dyval-classes` | Six R.C.C.s per DB11, each with its limit as the first restriction line: `add-cryxon-class.sql` (33-35), `add-dyval-stalker-class.sql` (35-37), `add-harpy-class.sql` (37-39), `add-shock-dragon-class.sql` (39-42), `add-shock-beast-class.sql` (88-90) and `add-tiger-beast-class.sql` (90-92); classes citing this book 0 to 6. None of the six ids or names held `--remote` 2026-12-05. Every figure checked against renders by a second pass. App gap filed as `BOOK-INGEST-AUDIT.md` `F152` (rolled pick counts). Applied `--remote` before the merge. |
| 2026-12-05 | `pal/data/dyval-npcs-1` | `~472-dyval-npcs-1.sql`: the first 15 notable NPCs, the Name Seekers' Squad Prime (24-28), Lady Hel's Regent Tuellywa, Sovereigns Cryx and Gile (107-109), Lord Diabolus's Aka'Lon, Oberon and O'tho'leron (118-124) and the Infinity Hunters (126-128), with 7 attacks. None of the 15 names or slugs held `--remote` 2026-12-05. No new app gap: saving throw bonuses go to `bonuses_note`, as every notable NPC's do. Applied `--remote` before the merge. |
| 2026-12-05 | `pal/data/dyval-npcs-2` | `~473-dyval-npcs-2.sql`: the next 11 notable NPCs, Lady Leviathan's Regents Gret'Cha and Bir'cha (139-144), Regent Felstus and his Supreme Triad A'Ron, Sanio and Renzo (144-147; the survey's "Rimzo" is the text layer's misread of Renzo), Lady Rhada's Regent Arc'cus, Sub-Regent Ike'avis and Regent Ferringer (157-164), Krask the Great Lava Serpent (178-179) and Sub-Regent Sooth Fire (181), with 12 attacks. None of the 11 names or slugs held `--remote` 2026-12-05. No new app gap. Applied `--remote` before the merge. |
| 2026-12-05 | `pal/data/dyval-npcs-3` | `~474-dyval-npcs-3.sql`: 12 more notable NPCs, Mephisto's Sub-Regent Dark Mist and the prisoners of his dungeon, Fast Finger Lenny, Chase, Cosmo-Knight Luke Kingsford, Prince Agonizer Fury, Flick and In-Kev (183-187), his Regent Bone Wraith (189) and Wahs Darb (190-191), King Spuntz of the Imps (196-198), and Lord Nickodeamis's Regent Pourmore and Sub-Regent Temptor (199-200), with 4 attacks. Goodfellow and the vault's Deevil Wraith (198) get one line and no row. None of the 12 names or slugs held `--remote` 2026-12-05. No new app gap. Applied `--remote` before the merge. |
| 2026-12-05 | `pal/data/dyval-npcs-4` | `~475-dyval-npcs-4.sql`: the last 10 notable NPCs, Lord Nickodeamis's Regents Attavar and Red Shade (204-206), Tower Grim (213-215, an NPC row by DB11), and Lord Sahtalus's Warlord Bloodfeast and Regents Mind Fiend, Dragonsin, Silent Death, Bloodshade, Infinite Chaos and Infinite Mayhem (216-224), with 8 attacks; notable NPCs citing this book 38 to 48. None of the 10 names held `--remote` 2026-12-05. No new app gap: Regent powers are prose in `natural_abilities`, as in the earlier batches, and stay a *Schema gap* below. Applied `--remote` before the merge. Book `imported`. |

### Choices in the NPC batches

- Each NPC's `hp`, `sdc` and `ar` hold the book's S.D.C.-world figures beside
  its M.D.C., as its `bonuses_note` says; a true name the book prints is in
  `real_name`, marked as such.
- Sovereign Casteel (106) has no stat block here and is held from Hades; the
  Infinity Hunter henchmen (128) get one line each and no row.
- Goodfellow, the Aberrant Horror in Nickodeamis's study, and the unnamed
  Deevil Wraith in the fake citadel's vault (198) get one line and no stat
  block, so no row; the vault's Fire Scorpion Guardians (187) are a creature
  variant.
- Tower Grim (213-215) is an NPC row by DB11 (not taken: a creature row). Its
  P.P.E. changes hour by hour, so `ppe` is empty and `magic` gives the dice;
  it prints I.Q., M.E. and M.A. only, so those are its only attributes. The
  Soul Chamber's 30,000 M.D.C. is the stat block's figure; the prose's 35,000
  is in `bonuses_note`.
- The Shadow Devils (205) are a team with generic stats and no named member,
  and the Phantom Raiders' members (206) get one line each, so neither gets a
  row; Red Shade's quick stats print no combat figures, so his `combat` is
  empty.

### Choices in the creatures batches

Smaller calls (standing ruling, 2026-12-05):

- Infernal Tri-Tops is its own row `infernal-tri-tops`; the held `tri-tops`
  is untouched (not taken: update it).
- Pandemonium is a new Rifts row `pandemonium` beside the held Palladium
  Fantasy one.
- Flying Horror stores the adult figures; the juvenile's are in `pools_note`.
- Category: Deevil Dragon and Pandemonium `deevil`, Tiger Beast
  `deevil host`, the steeds and monsters `monster`.
- Shock Beast and Tiger Beast are `playable` (allowed, not recommended);
  their class rows follow per DB11.
- The Mimic's slug is `dyval-mimic`.
- Conditional bonuses are prose, not stored figures.
- The 12 Deevils' Rifts rows are `<PF slug>-dyval` under the held names; the
  `palladium-fantasy` rows are untouched.
- `harpies` updates in place and keeps its Conversion Book One `source_book`
  (not taken: moving it to Dyval), so neither survey's count moves; it becomes
  `playable` 1, since Dyval calls it not recommended rather than unavailable
  (not taken: leaving it 0).

### Choices in the classes batch

- Each of the six is an R.C.C. (`men_of_arms` false) whose limit (outcast,
  G.M.'s approval, not recommended) is its first restriction line.
- A race naming a ladder uses it (Cryxon: Psi-Stalker; Stalker: Wilderness
  Scout); the Harpy, Shock Beast and Tiger Beast name none and borrow the Host
  ladder printed 79, marked inference.
- The Harpy rolls its own percentile psionics table in place of the standard
  one (`F118`).
- The Shock Dragon's four troop types are variants; the Magic Wielder's spell
  casting is a chosen ability, since a variant cannot carry magic. Its rolled
  skill and psionic counts are a fixed number with the roll in a note
  (`F152`).

### Choices in the spells and gear batch

- The spells are named `Ice Wraith: <name>` in the tradition `ice-wraith`,
  after the book's heading; each level is the one its entry says it is
  considered. Ice Sword stores its entry's 12 P.P.E.; the Ice Wraith's magic
  list (p.57) prints 10, noted in its description.
- A price range is stored by its low end, with the whole range in `cost_note`:
  Chrysteel armor 40,000 and patchwork armor 15,000 credits (one range per
  family), the Golden Apple 40 million (4D4x10 million). Fruit, Chrysteel
  Weapons, the Staff of Time, the Soul Gems, Halo Stones and the blue diamonds
  print no price and store none.
- Hide armor prints M.D.C. by location as dice: the `mdc` column is empty and
  the figures are in its description.
- Every figure was read off a render; the text layer substitutes digits.

### Left out on purpose (not rows)

The Dark Genesis Tome (p.215, a plot artifact with no stats), the Dyval
gardens' vegetables (102), the Ruby Mount megalith rubies (203), and the
Entity Domination Staff and other NPC kit (named, not described). The Mines of
Dyval and Grim Mortis encounter tables (207-212) and the random encounter on
p.207, by the standing ruling that GM random generators are out.

### Rulings

All five extraction steps are done; nothing in the plan remains.
Nate's ruling DB11 (2026-12-03) answers *Open for Nate*: Cryxon, Stalker,
Shock Dragon, Shock Beast, Tiger Beast and (if the text allows play) Harpies
become classes with their limits; Flying Horror, Infernal Sprite, Tri-Tops and
Mimic stay creatures; Tower Grim is an NPC row; the 12 Palladium Fantasy
Deevils get Rifts rows; the held Rifts Harpies row updates in place.

The standing ruling (2026-12-03): the import serves players and the GM (not
taken: players first); it is data only, and an app gap becomes a finding in
`BOOK-INGEST-AUDIT.md` (not taken: small code or schema fixes); a held entry
is replaced by the newest in the same system with the old figures noted, and a
different system gets a separate Rifts row; a limited or conditional race
becomes a class with the limit noted, a missing experience ladder is borrowed
and marked inference, and a barred race stays a creature; smaller calls take
the survey's recommendation or the simplest faithful option, recorded above.
Lore, adventures and GM random generators are out.

The *Schema gaps* above (Regent powers, citadel traits, creature experience
ladders) are carried as prose and were not filed as findings.
