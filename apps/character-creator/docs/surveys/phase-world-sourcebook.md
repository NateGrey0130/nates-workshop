# Rifts Dimension Book 3: Phase World Sourcebook — survey

**Status:** `imported` — the plan is done: gear, vehicles, the 13 classes, the Oni Ninja Techniques and the 3 notable NPCs. What was left out on purpose is under *Extraction plan* and *What remains*. (2026-12-01)

**Rows citing this book:** classes 13, gear 32, vehicles 23, skills 1, psionic_powers 16, notable_npcs 3

Slug `phase-world-sourcebook`. Cached 2026-11-30 from
`Rifts- Dimension Book 3 Phase World Sourcebook.pdf`, 113 PDF pages, **scan**
(no text layer), OCR at 300 dpi, psm 3. `--probe` median 0 chars/page.
Copyright 1995.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

A supplement to `phase-world` (Dimension Book 2): the Three Galaxies' powers,
new classes, Naruni and other weapons, vehicles and starships.

## Page offset

`page_offset: 0` in `scripts/books.json`: printed folio F is cache `pF`, and
`pymupdf` index F-1. The OCR run detected it, and a render of printed 65
confirmed it. Last content page 110; the PDF's last folio, 111, is an
advertisement.

OCR is readable and the stat-block labels survived. It has the usual scan
damage in numbers: on the experience tables the digit 1 is often read as a bar,
and some rows lose their level number. Take every figure that goes into a row
from a render.

## The book's authority tables

| page | table | states |
|---|---|---|
| **4** | Contents | every section, class, weapon and vessel with its page, and which of R.C.C. or O.C.C. each class is |
| **5** | Quick Find | a second list of classes, places and weapon systems with pages |
| **110** | Experience Point Tables | six ladders |

The six ladders on 110: In'Valian Robo-Jockey; Cyberai and Oni Ninja; Gun
Brother, Invincible Guardsman, Warlock Marine and Turbo-Jockey; Warlock Marine
Magic Specialist; "Mind Creature" Intruder; "Beast" Intruder. The page also
says the Monro and T'Zee take an O.C.C. and advance on its ladder, and that the
Kreeghor Witch is an NPC.

Contents and Quick Find disagree in labels, not in the pages checked: Quick Find
calls Cyberai an O.C.C. and lists the Warlock Magic Specialist without
"Marine"; its entry on 72 is Intruder energy body armor, where Contents says War
Beast Combat Armor. Costs are printed once, at each entry, so they are
transcribed, not reconciled.

## Inventory

Counted from Contents, then checked against a per-page scan of stat-block
labels and a heading outline over all 113 cached pages. Entry counts are
headings found, **not rows**; extraction settles the row count.

| section | printed pages | what is there |
|---|---|---|
| Setting: Three Galaxies, Consortium, law, Defense Force | 6-11 | no rows |
| Consortium classes and In'Valian exoskeletons | 12-26 | 6 classes, 3 exoskeletons (13-14) |
| Oni Ninja Techniques | 21-23 | 16 listed powers |
| Transgalactic Empire | 27-34 | 2 classes, 2 NPCs (29-31) |
| United Worlds of Warlock | 35-41 | 3 classes, 1 NPC (36) |
| Organizations, mercenary company writeup | 42-44 | no rows |
| The Intruders | 45-49 | 2 optional R.C.C.s |
| Aliens Unlimited use, Atorian options | 50-51 | no rows |
| Weapons and equipment | 52-63 | about 28 weapon, ammunition and add-on headings |
| Power armor | 64-72 | 4 suits |
| Robots and tank | 73-78 | 3 |
| Starships and fighters | 79-103 | 13: 4 fighters, 3 frigates, 3 cruisers, 3 capital ships |
| Optional rules: space combat, missiles, damage table | 104-109 | rules, no rows |

**No spells:** the line-start `P.P.E.:` hits are race and NPC stats, and neither
Contents nor the outline shows a spell section. **No new skills:** the outline
shows skill lists inside classes and no skill description section. **No
psionic powers** outside the Oni techniques.

## Classes

### Candidates (13)

| class | kind as listed | pages |
|---|---|---|
| In'Valian Robo-Jockey | R.C.C. | 12-13 |
| Oni | race, takes an O.C.C. | 15-16 |
| Cyberai (cyborg) | O.C.C., oni only | 16-19 |
| Oni Ninja | R.C.C. | 16, 19-23 |
| T'Zee | R.C.C., takes an O.C.C. | 24-25 |
| Gun Brother | O.C.C. | 25-26 |
| Invincible Guardsman | O.C.C. | 32-34 |
| Monro | R.C.C., takes an O.C.C. | 34 |
| Warlock Marine | O.C.C. | 37-39 |
| Warlock Marine Magic Specialist | O.C.C. | 39-40 |
| Turbo-Jockey | O.C.C. | 41-42 |
| "The Beast" Intruder | optional R.C.C. | 47-49 |
| "The Mind Creatures" Intruder | optional R.C.C. | 49-50 |

Pages are each class's `source_book` line. The survey first counted 12; the
Oni race (15-16) was added on Nate's ruling of 2026-12-01, because the Cyberai
is restricted to it. None of the 13 was held: a production search of
`imported_classes` by name found only unrelated classes, and
`d1-apply.mjs --check --remote` on 2026-12-01 found none of the 14 scripts
recorded.

### NPCs (3)

The Dweller Beneath (29-30, an Alien Intelligence villain), the Kreeghor Witch
(31, NPC by the book's own note on 110) and Inglix the Mad (36-37, patron or
villain). Production held none of them on 2026-12-01, by slug and by name,
before their script was applied.

## Catalog diff

Run against **production** (`--remote`) on 2026-11-30, by names read from the
headings.

- **`gear`**: 27 names diffed, **0 matched, 27 missing**. The 28th heading, the
  Naruni guided-missile system (56), was not in the diff list. The catalog holds
  Naruni plasma cartridge weapons from DB2 p.117-118 under different model
  numbers (NE-4, NE-10, NE-200) and an NE-50; none is one of this book's. The
  near names Web Gun (an Australian rune-era item, WB19 p.142) and Daisho
  (swords, three books) are different things.
- **`vehicles`**: 20 names diffed, **0 matched, 20 missing**. A name search
  found only other books' machines (Triax's G-20 Avenger and XML-280 Black
  Eagle, Free Quebec's and RUE's Enforcers). Dimension Book 2's Silverhawk is
  the nearest same-setting row and is not in this book's list. The three
  exoskeletons on 13-14 were outside the diff list; a `%Exoskeleton%` and
  `%Valian%` search found none of them.
- **`notable_npcs`, `creatures`**: nothing for the three NPCs or the Intruders.

## Extraction plan

Agreed: Nate approved it as recommended on 2026-11-30.

1. **Gear**, 52-63: the Naruni weapons, K-HEX explosives and grenades, missiles
   and launchers, then the other makers' arms.
2. **Vehicles**, 13-14 and 65-103: the 3 exoskeletons and the 20 power armors,
   robots, tank and vessels, with locations and weapons
   (`scripts/vessel-sql.mjs`).
3. **Classes**, 12-49, with the ladders from a render of 110. Gear and vehicles
   ship first, so class equipment names real rows.
4. **NPCs**, 29-31 and 36-37.

Decided, same day:

- **The two Intruder R.C.C.s** (47-49): the book calls them optional and leaves
  part of what they are to the Game Master. Import both, marked optional.
- **Oni Ninja Techniques** (21-23): store as `psionic_powers` rows, which
  is how China 2's martial art powers are stored. Some cost I.S.P. permanently
  and several have prerequisites; check what the catalog can express before
  extraction, and file the gap in `BOOK-INGEST-AUDIT.md` if it cannot.
- **K-HEX missiles** (58) are a damage table for existing missile types at
  double cost. A note, not new rows.

Left on purpose: setting, law and organization text; the Aliens Unlimited and
Atorian options (50-51); the optional space-combat, missile and damage-table
rules (104-109).

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-11-30 | `pal/docs/phase-world-sourcebook-survey` | cache built (113 pp), `phase-world-sourcebook` registered, survey written, offset 0 verified. No D1 change. |
| 2026-11-30 | `pal/data/phase-world-sourcebook-gear` | 30 gear rows from printed 52-63; independent reconcile found no wrong figures, and its citation and wording points were fixed. Applied `--remote` before the merge (production gear 5082 to 5112). |
| 2026-12-01 | `pal/data/phase-world-sourcebook-vehicles` | 23 vehicles from printed 13-14 and 65-104 in three scripts (armor and robots 10, fighters and frigates 7, cruisers and capital ships 6), with 171 locations and 102 weapon entries, figures off renders. Applied `--remote` before the merge (production vehicles 770 to 793). |
| 2026-12-01 | `pal/data/phase-world-sourcebook-classes` | the 13 classes (the Oni race added on Nate's ruling), the 16 Oni Ninja Techniques as `psionic_powers`, and the Intruder Ships skill; the techniques' prerequisites and permanent I.S.P. costs filed as `BOOK-INGEST-AUDIT` F148. |
| 2026-12-01 | `pal/data/phase-world-sourcebook-npcs` | the 3 notable NPCs from printed 29-31 and 36-37 (The Dweller, the Kreeghor Witch as a template, Inglix the Mad), with the Dweller's 8 attacks in `stat_attacks`. Production held none of them; applied `--remote` before the merge. |

### What remains

Nothing from the plan. The Oni Ninja Techniques' prerequisites and permanent
I.S.P. costs are carried as prose, filed as `BOOK-INGEST-AUDIT` F148. Left on
purpose, as planned (Nate's ruling of 2026-11-30): the K-HEX missiles (58), a
damage table for existing missile types, not new rows; the setting, law and
organization text; the Aliens Unlimited and Atorian options (50-51); and the
optional space-combat, missile and damage-table rules (104-109). The 20 vehicle headings plus 3
exoskeletons counted at survey became 23 rows. The 28 gear headings counted at survey
became 30 rows: NE-10G, NE-20G and the micro-missile are each two rows, and the
missile guidance system was added.
