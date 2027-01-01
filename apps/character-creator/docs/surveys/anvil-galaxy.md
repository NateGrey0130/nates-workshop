# Rifts Dimension Book 5: The Anvil Galaxy — survey

**Status:** `imported` — the plan is done: all 24 classes and the Lurgess armor. What was left out on purpose is under *Extraction plan*; the follow-ups are under *What remains*. (2026-12-03)

**Rows citing this book:** classes 24, vehicles 1

Slug `anvil-galaxy`. Cached 2026-12-01 from
`Rifts- Dimension Book 5 The Anvil Galaxy.pdf`, 161 PDF pages, **scan** (no
text layer), OCR at 300 dpi, psm 3. `--probe` median 0 chars/page. Copyright
2002 (the editor's credit on p.3, and the Summer 2002 release line on p.161).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

The fifth Phase World book, after Dimension Book 4 (`skraypers`): the Cosmic
Forge legend, the Anvil Galaxy's powers and worlds, and 25 racial classes to
import. Most of it is setting. It carries no spell, skill, gear, vehicle or
notable-NPC section.

## Page offset

`page_offset: 0` in `scripts/books.json`: printed folio F is cache `pF`, and
`pymupdf` index F-1. Three independent readings agree: the OCR run detected +0;
the Contents give the Faustian R.C.C. at 36 and Naruni Enterprises at 94, and
both headings are on cache p036 and p094; the last page prints its folio 160
on cache p160. Cache p161 is the back cover advertisement. Cache p002 is the
warning page and carries a stray `1`, which is not a folio.

OCR is readable and the stat-block labels survived. It has the usual scan
damage: dot leaders in the Contents read as noise, a few `�` characters
replace apostrophes (Monster-X's), and numbers can be misread. Take every
figure that goes into a row from a render.

## The book's authority tables

| page | table | states |
|---|---|---|
| **3-5** | Table of Contents (three cache pages) | every class and section with its printed page |
| **5** | Quick Find | a second list: the races by group, Gene-Tech entries, Naruni and Zebuloid |

**There is no experience table in the book.** A search of all 161 pages for a
level ladder found none. The Gene-Tech entry (p.53) points at the dragon's
experience table for its NPCs. Ruling 4 says where the classes' ladders come
from.

Contents lists the races under group headings (Consortium of Civilized Worlds,
United Worlds of Warlock, Naruni, Gene-Tech, Golgan Republik, Altess Dynasty).
Quick Find agrees on every page checked. Neither says which entries are
playable; each entry's own text does.

## Inventory

Counted from Contents, then checked against a per-page scan of stat-block
labels (attributes, hit points, P.P.E., I.S.P., skills) over all 161 cached
pages. Counts are headings found, **not rows**.

| section | printed pages | what is there |
|---|---|---|
| Introduction, Cosmic Forge, the Nine Heresies, Forge Wars | 6-21 | lore, no rows |
| The Three Galaxies, demographics, languages, money, travel | 22-33 | no rows |
| CCW R.C.C.s | 34-43 | Durosk, Faustian, Iborian, Kelesh, Qidian and Sinestrian, 10 class entries |
| United Worlds of Warlock R.C.C.s | 44-47 | Star Elf, Dwarven Guildmaster, Space Minotaur and Ratanoid, 4 |
| Naruni Enterprises R.C.C.s | 48-50 | True Naruni and Uteni, 2 |
| Gene-Tech R.C.C. and Monster-X | 51-55 | 2 |
| Golgan Republik R.C.C.s | 56-61 | Golgan, Lurgess, Lurgess Environmental Armor and Ultrovian, 4 headings |
| Zebuloid R.C.C.s | 62-63 | 2 |
| Altess Dynasty R.C.C. | 64-65 | 1 |
| The Halo, CCW, Trans-Galactic Empire, Naruni, Hartigal, Sargasso, Golgan, Altess, Central Alliance | 66-122 | organizations and worlds, no rows |
| The Threshold, Threshold Gene-Tech, gene-splicing | 123-132 | setting; gene-splicing is a GM procedure, no tables of rows |
| The Core, Omegan Order, Xodian Collective, Klozn Continuum | 133-138 | setting; Omegan Order is a Cosmo-Knight villain society |
| World Builder's Toolbox, world template | 139-160 | rules and one blank template, no rows |

**Zero, and how it was checked.** No stat blocks past p.64: the per-page scan
finds attribute, hit-point and crew labels only on cache p035-p064. So the
book has **no spell, psionic power, skill, gear, vehicle or notable-NPC
section** outside what the classes themselves carry. The `P.P.E.:` and
`I.S.P.:` hits are class stats, not a spell or power section. Naruni Products
(p.95-96) is sales prose with no price list.

## Classes

### To import (25) — pages 34-65

| class | pages | kind as listed |
|---|---|---|
| Durosk | 34-35 | R.C.C. |
| Durosk Xenophile | 35-36 | R.C.C. |
| Faustian | 36-37 | R.C.C. |
| Iborian | 37 | R.C.C. |
| Iborian Healer | 38-39 | R.C.C. |
| Kelesh | 39 | R.C.C. |
| Kelesh Collector | 39-40 | R.C.C. |
| Qidian Adventurer | 41 | R.C.C. |
| Qidian Seer | 41-42 | R.C.C. |
| Sinestrian Mechanic | 42-43 | R.C.C. |
| Star Elf | 44-45 | R.C.C. under the UWW heading |
| Dwarven Guildmaster | 45-46 | under the UWW heading; the text speaks of Anvil Dwarves and Rune Smiths |
| Space Minotaur | 46-47 | under the UWW heading |
| Ratanoid | 47-48 | under the UWW heading |
| True Naruni | 48-50 | R.C.C.; the book asks for G.M. approval to play one (50) |
| Uteni | 50-51 | R.C.C. |
| Gene-Tech Monster-X | 54-56 | R.C.C.; an NPC henchman, or a player character only if the G.M. allows (55) |
| Golgan | 56-58 | race |
| Golgan Administrator | 58 | R.C.C. |
| Lurgess | 58-60 | race |
| Lurgess Nomad | 60-61 | R.C.C. |
| Ultrovian | 61-62 | race with its own stat block; takes an O.C.C., mostly a magic one |
| Zebuloid | 62-63 | R.C.C. |
| Zebuloid Space Nomad or Pilot | 63-64 | R.C.C. |
| Altess Noble | 64-65 | R.C.C.; a player one is an outcast or undercover, with far less money (65) |

The page ranges come from Contents, shortened to the next heading's cache
page; the extraction fixes each class's own `source_book` pages off a render,
and settles the row count (a base race with no stat block of its own is not a
row).

**Settled by the extraction, 2026-12-02: 24 classes, not 25.** The base
Iborian (37) and base Kelesh (39) have no stat block of their own, so each is
only its occupation class. The Altess race (64-65) has one and is a row the
table above lacks (`altess`, beside Altess Noble). Qidian prints one block, on
the Adventurer, which the Seer repeats. Golgan, Lurgess and Zebuloid have both
a race row and an occupation row.

**Id collisions: none.** A production search of `imported_classes` by id for
every race name (`elf`, `dwarf`, `minotaur`, `zebul`, `golgan`, `naruni`,
`altess`, `gene-tech`, `lurgess`, `kelesh`, `iborian`, `ratan`, `uteni`,
`qidian`, `sinest`, `faust`, `durosk`) returned no rows on 2026-12-01. The
plain `star-elf` and `dwarven-guildmaster` ids are free.

### Not classes

- **Gene-Tech** (51-54): p.53 states it is not for player use.
- **Lurgess Environmental Armor with Exoskeleton** (61): armor, with M.D.C. by
  location. A `vehicles` row (ruling 5).
- **Omegan Order, Xodian Collective, Klozn Continuum** (133-138): setting.

**Correction, 2026-12-02:** the first version of this survey said Ultrovian had
no stat block. It has one, running from p.61 onto p.62.

## Catalog diff

Run against **production** (`--remote`) on 2026-12-01, by names read from
Contents.

### `imported_classes`: 27 names, 0 matched, 27 missing, 0 false gaps

`node scripts/catalog-diff.mjs --remote --table imported_classes --entries
<names>.json` returns **matched 0, disagree 0, missing 27, extra 839**. The 27
names were the class names read from Contents, with Gene-Tech and some longer
and shorter forms among them. Every nearest match is a different class (Durosk to Adarok,
Faustian to Tauton, Iborian to Quorian, Star Elf to Star Child, Golgan to
Goblin, Altess Noble to Noble). Distances run 2 to 12 and none is a rename. A
by-id search of the same families (above) found no row at all.

No other table was diffed: the book has no spell, power, skill, gear or
vehicle section to diff.

## Rulings

Nate, 2026-12-02: take the recommended answer to all five open questions. The
survey as first merged recommended an answer to questions 1-3 only; the answers
to 4 and 5 were chosen when the ruling was recorded.

1. **Playable or NPC-only.** Import every entry a player can play. The
   Gene-Tech is out by the book's own rule (53). Monster-X (55) and True Naruni
   (50) go in, marked as needing the G.M.'s approval. Altess Noble goes in with
   the book's player limits (65).
2. **Race and occupation pairs.** As in Phase World Sourcebook: a base race
   with its own stat block is a class, and so is its occupation variant.
3. **Super abilities and psionics.** Classes name existing `psionic_powers`
   rows; no new rows are expected. The extraction checks each name and files
   any power the catalog lacks.
4. **Experience ladders.** A race that takes an O.C.C. advances on that
   O.C.C.'s ladder. The Qidian Seer copies the Mystic's ladder (Nate, asked
   again about this class on 2026-12-02). That is a ruling, not the book's rule:
   pp.41-42 liken the Seer's powers and training to a Mind Melter's, and what
   they call fundamentally a Mystic is the minority of Qidians who are Mystics.
   Any other class omits `xp_table`, takes the default, and says so in its
   `extraction_notes`.

**Correction, 2026-12-02:** ruling 4 as first recorded said the book calls the
Qidian Seer fundamentally a Mystic. It does not.
5. **Lurgess armor** (61). One `vehicles` row with its locations.

## Extraction plan

Agreed by the rulings above. Nothing is extracted or applied yet.

1. **The Lurgess armor**, p.61, first, so the Lurgess classes name a real row.
2. **Classes**, pp.34-65, in `class-import`'s batches by group: CCW (10, pp.34-43),
   UWW (4, 44-48), Naruni (2, 48-51), Monster-X (1, 54-56), Golgan Republik
   (5, 56-62), Zebuloid (2, 62-64), Altess (1, 64-65). Figures off renders.
3. **Skills, spells, psionics, other gear, NPCs**: none; the book has no such
   section (see *Zero*).

Left on purpose: the Cosmic Forge lore, the Three Galaxies setting,
organization and world text (22-138), the Threshold and Core, the Gene-Tech as
a class, the gene-splicing procedure, and the world-building rules (139-160).

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-01 | `pal/data/anvil-galaxy-survey` | cache built (161 pp), `anvil-galaxy` registered, survey written, offset 0 verified. No D1 change. |
| 2026-12-02 | `pal/data/anvil-galaxy-rulings` | the five rulings recorded; Ultrovian corrected to a class. No D1 change. |
| 2026-12-02 | `pal/data/anvil-galaxy-ccw-golgan-zebuloid` | 15 classes (CCW 8, Golgan Republik 5, Zebuloid 2) and the Lurgess armor (`vehicles` 1). Two `skills` rows the classes name, Space: Contacts and Ship to Ship Combat, cited to China 2 pp.11-12 and counted in `china-2.md` (skills 39). Applied `--remote` first, skills and armor before the classes. `~409` then gave the Golgan Administrator the standard light-armor choice, as the repo rebuilds it. |
| 2026-12-02 | `pal/data/anvil-galaxy-uww-naruni-altess` | 9 classes (UWW 4, Naruni 2, Gene-Tech Monster-X, Altess and Altess Noble). Applied `--remote` first. |
| 2027-01-01 | `pal/data/anvil-galaxy-faustian-occ-pairings` | no new rows: `psi-slayer` and `mind-bleeder` (both Psyscape) list `faustian` beside `none`, per p.36. Applied `--remote` before the merge. |

### What remains

`node scripts/source-coverage.mjs --remote` on 2026-12-01 counts nothing for
this book yet, as no row cites it. The global backlog, none of it this book's:

```
  BACKLOG       rows an importer created and nobody finished
    gear stubs            13   description still says STUB — created by class import
    skill stubs            6   created by an import and never given a base %, a bonus or a note
    spell stubs           57   level 0 and 0 P.P.E.
    psionic stubs          3   0 I.S.P.
    spell text missing     0   nothing for the codex to show
    psionic text missing   0   nothing for the codex to show
```

All 24 classes and the Lurgess armor are in.

A Faustian may be a Psi-Slayer or a Mind Bleeder (p.36): `~933` lists
`faustian` on those two rows, which had allowed no race.
Space Depressurization Training and Space: Drive Repair, named by classes
here, have no `skills` row and are left off.
