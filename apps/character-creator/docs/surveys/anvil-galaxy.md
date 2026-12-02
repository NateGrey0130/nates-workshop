# Rifts Dimension Book 5: The Anvil Galaxy — survey

**Status:** `surveyed` — the book is cached, registered and diffed; the plan below waits for Nate's rulings on the open questions. (2026-12-01)

**Rows citing this book:** none

Slug `anvil-galaxy`. Cached 2026-12-01 from
`Rifts- Dimension Book 5 The Anvil Galaxy.pdf`, 161 PDF pages, **scan** (no
text layer), OCR at 300 dpi, psm 3. `--probe` median 0 chars/page. Copyright
2002 (the editor's credit on p.3, and the Summer 2002 release line on p.161).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

The fifth Phase World book, after Dimension Book 4 (`skraypers`): the Cosmic
Forge legend, the Anvil Galaxy's powers and worlds, and about 24 racial class candidates.
Most of it is setting. It carries no spell section, no skill section, no gear
list, no vehicles and no notable-NPC stat blocks.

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
level ladder found none. The Gene-Tech entry (p.53) tells the reader to use the
dragon's experience table, and the other classes say nothing: the classes that
take an O.C.C. use that O.C.C.'s ladder. The extraction must say where each
class's ladder comes from before it writes a row.

Contents lists the races under group headings (Consortium of Civilized Worlds,
United Worlds of Warlock, Naruni, Gene-Tech, Golgan Republik, Altess Dynasty).
Quick Find agrees on every page checked. Neither says which entries are
playable. That has to be read off each entry's own text, and is the first open
question.

## Inventory

Counted from Contents, then checked against a per-page scan of stat-block
labels (attributes, hit points, P.P.E., I.S.P., skills) over all 161 cached
pages. Counts are headings found, **not rows**.

| section | printed pages | what is there |
|---|---|---|
| Introduction, Cosmic Forge, the Nine Heresies, Forge Wars | 6-21 | lore, no rows |
| The Three Galaxies, demographics, languages, money, travel | 22-33 | no rows |
| CCW R.C.C.s | 34-43 | Durosk, Faustian, Iborian, Kelesh, Qidian and Sinestrian, 9 headings |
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
book adds **no spells, no psionic powers, no skills, no gear, no vehicles and no
notable NPCs** outside what the classes themselves carry. The `P.P.E.:` and
`I.S.P.:` hits are class stats, not a spell or power section. Naruni Products
(p.95-96) is sales prose with no price list.

## Classes

### Candidates (about 24) — pages 34-65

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
| True Naruni | 48-49 | R.C.C. |
| Uteni | 50-51 | R.C.C. |
| Gene-Tech | 51-54 | R.C.C. |
| Gene-Tech Monster-X | 54-56 | R.C.C., described as the Gene-Tech's NPC henchman and also with player-character rules |
| Golgan | 56-58 | R.C.C. group; the Administrator R.C.C. is on p.58 |
| Lurgess | 58-60 | R.C.C. group |
| Lurgess Nomad | 60-61 | R.C.C. |
| Ultrovian | 61 | a race description, no stat block found |
| Zebuloid | 62-63 | R.C.C. |
| Zebuloid Space Nomad or Pilot | 63-64 | R.C.C. |
| Altess Noble | 64-65 | R.C.C. |

The page ranges come from Contents, shortened to the next heading's cache
page; the extraction fixes each class's own `source_book` pages off a render.
The count is not yet 24 rows: the open questions below change it.

**Id collisions: none.** A production search of `imported_classes` by id for
every race name (`elf`, `dwarf`, `minotaur`, `zebul`, `golgan`, `naruni`,
`altess`, `gene-tech`, `lurgess`, `kelesh`, `iborian`, `ratan`, `uteni`,
`qidian`, `sinest`, `faust`, `durosk`) returned no rows on 2026-12-01. The
plain `star-elf` and `dwarven-guildmaster` ids are free.

### Not classes

- **Ultrovian** (61): described as an aspect of the Golgan Republik with no
  attributes found; confirm off a render whether it is a stat block.
- **Lurgess Environmental Armor with Exoskeleton** (61): armor the Lurgess
  wear, with M.D.C. by location. It is gear or a vehicle, not a class.
- **Omegan Order, Xodian Collective, Klozn Continuum** (133-138): setting.

## Catalog diff

Run against **production** (`--remote`) on 2026-12-01, by names read from
Contents.

### `imported_classes`: 27 names, 0 matched, 27 missing, 0 false gaps

`node scripts/catalog-diff.mjs --remote --table imported_classes --entries
<names>.json` returns **matched 0, disagree 0, missing 27, extra 839**. The 27
names were the 24 above plus Durosk, Altess and the Golgan Administrator as
separate names. Every nearest match is a different class (Durosk to Adarok,
Faustian to Tauton, Iborian to Quorian, Star Elf to Star Child, Golgan to
Goblin, Altess Noble to Noble). Distances run 2 to 12 and none is a rename. A
by-id search of the same families (above) found no row at all.

No other table was diffed: the book has no spell, power, skill, gear or
vehicle section to diff.

## Open questions for Nate

1. **Playable or NPC-only?** The text for several entries reads as NPC-first:
   the Gene-Tech carries an average NPC experience level (53), the
   Monster-X is described as a Gene-Tech henchman (55) with player rules after
   it, and the Ratanoid and True Naruni alignment lines are written about NPCs (48). Decide which entries
   become classes. The survey assumes the playable-capable ones: every R.C.C.
   with a skills list.
2. **Racial group classes.** Eight entries are a race plus an occupation
   variant (Durosk and Xenophile, Iborian and Healer, Kelesh and Collector,
   Lurgess and Nomad, Zebuloid and Space Nomad). Phase World Sourcebook stored
   the base race as a class where the base race had its own skills. Confirm the
   same here.
3. **Super abilities.** Gene-Tech and Monster-X carry super-psionic powers and
   supernatural strength, and the Iborian Healer and Qidian carry psionic
   categories. These are existing powers named by class, so no new
   `psionic_powers` rows are expected. Confirm none is a power the catalog lacks.
4. **Experience ladders.** The book prints none (see *The book's authority
   tables*). Say which ladder each class borrows.
5. **The Lurgess armor** (61) could be a vehicles row; it is equipment worn by
   a class. Nate's call whether it ships at all.

## Extraction plan

Proposed, not agreed. Nothing is extracted or applied by this PR.

1. **Classes**, pp.34-65, in `class-import`'s batches by group: CCW (9),
   UWW (4), Naruni (2), Gene-Tech (2), Golgan family (4), Zebuloid (2), Altess
   (1). Figures off renders. Class equipment names rows that exist; none of
   this book's own gear is needed.
2. **Skills, spells, psionics, gear, vehicles, NPCs**: none; the book has no
   such section (see *Zero*).

Left on purpose: the Cosmic Forge lore, the Three Galaxies setting,
organization and world text (22-138), the Threshold and Core, the gene-splicing
procedure, and the world-building rules (139-160).

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-01 | `pal/data/anvil-galaxy-survey` | cache built (161 pp), `anvil-galaxy` registered, survey written, offset 0 verified. No D1 change. |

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

The whole book remains: about 24 class candidates, pending the questions above.
