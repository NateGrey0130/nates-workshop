# Rifts Dimension Book 7: Megaverse Builder — survey

**Status:** `imported` — the extraction plan is in production: the 11 creatures, the spell and the two O.C.C.s. Lore, adventures and G.M. random generators are left by ruling. (2026-12-03)

**Rows citing this book:** classes 2, spells 1, creatures 11

Slug `megaverse-builder`. Cached 2026-12-03 from `Rifts - Dimension Book 07 - Megaverse Builder - PAL859P.pdf`, 104 PDF pages, **text layer**.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this line.*

Short version: most of the book is Game Master world-building material (dimension generators, random tables, setting essays, an automaton construction system). The importable part is small: about 2 O.C.C.s, 1 spell and 11 creatures.

## Page offset

`page_offset: 1` — cache page = printed folio + 1, so printed folio F is `p<F+1>.txt` and `read-columns.py <F+1>`. Folios read at cache p007 (6), p033 (32), p062 (61), p094 (93) and p097 (96), and on renders of printed 38, 40 and 96. One region. The last printed folio is **96** (a product advertisement). Cache p098-p104 are unnumbered back matter. The copyright page (cache p003, printed 2) gives 2004; the PDF edition is dated September 2017.

Manifest: `welded_pages` 1, 35, 98, 100, 101 (cache), of which only cache p035 (printed 34, the Nexus Spiders) carries content to import. `corrupt_pages` is empty. `substituted_digits` flags 32 cache pages, creature and class pages among them. There is a further fault the detector does not count: the text layer often reads the dice letter D as a zero, so a die expression comes out as a three-digit number. The printed page is clean (checked on a render of printed 38), so **every number is read off a render**.

## The book's authority tables

| page | table | states |
|---|---|---|
| **4-5** | Contents, then a Quick Find index on 5 | every section and its first page; the Quick Find names the O.C.C.s, familiars, creatures and the two spells. Clean on a render |
| **57-59** | Summoning table | random lists of beings from other books, by book; a pointer list, no stats |
| **24-26** | Table of Dimensions | random destination list; no rows |
| **95** | The Scavenger's experience note | Scavenger uses the Vagabond experience table |

No experience table is printed in this book (scan of all pages for experience-table wording hits only printed 94-95, the Scavenger note). No spell, psionic or gear index. Everything is printed once, so transcribed rather than reconciled.

## Inventory

Counted by a stat-block label scan over all 104 cached pages (attribute requirements, O.C.C. skills, standard equipment, alignment, attributes, Horror Factor, P.P.E., I.S.P., Range, Duration, M.D.C. by location, Cost), then spot reads of the pages each hit.

| section | printed pages | what is there |
|---|---|---|
| Front matter | 1-5 | credits, contents, Quick Find |
| Why dimensional travel, dimensional physics | 6-9 | rules and lore; no rows |
| Creating a dimension | 10-19 | eight-step random generator and a blank template; no rows |
| Dimensional anomalies | 20-30 | maelstrom, displacement storm and vortex rules with random tables, Table of Dimensions; no rows |
| Dimensional critters | 31-38 | **4 creatures** with full stat blocks |
| The Shifter revisited and expanded | 39-47 | one O.C.C., already held in a later printing (see *Classes*); page 40 is full-page art; **2 spells** on 47 |
| Tolkeen Artifact Hunter | 48-49 | **1 O.C.C.** |
| Exotic familiars | 50-57 | **6 creatures** with full stat blocks (the Drake block covers six colour species) |
| Summoning table | 57-59 | pointer lists to other books |
| The Megaverse | 60-67 | the Dimension Riders and essays on Rifts Earth, Wormwood, Phase World, Palladium and Heroes Earth; plot ideas and G.M. tips; no stat block |
| Dimension of Spires | 68-72 | setting and adventure ideas; no stat block |
| The Great Machine | 73-83 | setting; defender generators; an eleven-step automaton construction system (75-80); pools of metal, brain nodes, adventure ideas; no fixed stat block |
| The Garbage Pit | 84-95 | environment tables, salvageable-items and condition tables (88-89), **1 creature** (Junk Beast, 91-92), Salvage City, **1 O.C.C.** (Scavenger, 93-94), adventure hooks |
| Advertisement | 96 | no rows |

### Categories with nothing to import, and how that was checked

- **Gear and vehicles: 0.** No cost-line or M.D.C.-by-location block anywhere. The salvage tables (88-89) roll generic categories of existing equipment. The automaton tables (75-80) build random robots and print no finished unit or priced weapon.
- **Psionic powers and super abilities: 0.** The only I.S.P. labels (printed 31, 38) sit inside creature blocks.
- **Notable NPCs: 0.** The Dimension Riders (60-61) are named with level and class only; no stat block (no alignment, attribute or Horror Factor label on printed 59-71).
- **Skills: 0 new** (see *Catalog diff*).

## Classes

### Importable O.C.C.s (2)

| class | printed pages | XP ladder | proposed id |
|---|---|---|---|
| Tolkeen Artifact Hunter O.C.C. | 48-49 | none printed here; presented as a Shifter variant | `tolkeen-artifact-hunter` |
| Scavenger O.C.C. | 93-94 (folio 95 carries the experience note) | Vagabond, as stated; the published `vagabond` row holds an `xp_table` | `scavenger-garbage-pit` |

The Artifact Hunter takes most abilities by reference to the Shifter, with its own P.P.E., sensing range, teleport-home, skills, equipment and money. The published `shifter` row supplies the referenced text. The published ids containing *scavenger* are the two Quillback Scavenger rows, unrelated.

### Already held in a later printing: the Shifter (39-47)

Published `shifter` cites Rifts Ultimate Edition p.120-126, and its twenty starting spells are the same list as printed 39 here. Its own related-classes note names this book as an earlier revised Shifter. Treat Ultimate Edition as the current text; not imported. The familiar link, summoning and supernatural-link rules on 41-46 were not compared line by line.

## Catalog diff

Run against **production** (`--remote`) on 2026-12-03. No row in `imported_classes`, `spells`, `skills`, `gear` or `creatures` cites this book.

### spells: 2 entries, 1 real gap

| book prints | catalog holds | verdict |
|---|---|---|
| Expel Demons or Deevils (level 8, P.P.E. 35), p.47 | Expel Demons, level 8, P.P.E. 35, Rifts Ultimate Edition p.214 | same spell widened to cover Deevils, by the book's own note; no new row |
| Teleport Self (level 10, P.P.E. 120), p.47 | no row of that name; Teleport: Lesser and Teleport: Superior are different spells; no row named plain Teleport | **missing — new row** |

### skills: 12 names checked, 0 missing

Eight matched outright or by alias. The four reported missing are catalog renames: Armorer/Field Armorer is *Field Armorer & Munitions Expert*; Lore: Geomancy and Ley Lines is *Lore: Geomancy or Lines of Power* (or *Lore: Feng Shui/Geomancy*; pick when the class is written); Lore: Faerie is *Lore: Faeries & Creatures of Magic*; Math: Basic is *Mathematics: Basic*. Lore: Dimensions, marked new on p.46, is held from Rifts Ultimate Edition. Salvage, Recognize Weapon Quality, Rope Works and Jury-Rig are held.

### creatures: 11, none held

Names queried against `creatures` by substring; no near-match is the same being.

| creature | printed pages | kind |
|---|---|---|
| Cerebellus Demon | 31-33 | demon |
| Nexus Spiders | 33-35 | monster (printed 34 is a welded page) |
| Rift Demon | 35-37 | demon |
| Nexus Maw | 37-38 | monster |
| Avian Biomech | 50-51 | familiar animal |
| Cytoplasmic Blob | 51 | familiar |
| Drake | 52-54 | familiar animal; six species (Fire, Ice, Green, Blue, Black, Gold) share one block, with per-species extras |
| Giant Amazon Spider | 54-55 | familiar animal |
| Saurian Biomech | 55-56 | familiar animal |
| Splynn Lizard | 56-57 | familiar animal; the book points at a picture in World Book 21, and the catalog holds no creature row from there for it |
| Junk Beast | 91-92 | monster |

### Reprints and overlap

- Shifter: held (Rifts Ultimate Edition).
- Expel Demons: held (Rifts Ultimate Edition p.214).
- Lore: Dimensions: held (Rifts Ultimate Edition).

## Extraction plan

About 14 rows. In order:

1. **1 spell** from p.47 (Teleport Self) — `rows-sql.mjs`.
2. **11 creatures** from pp.31-38, 50-57 and 91-92 — `bestiary-sql.mjs`, every number off a render. Familiars go in as non-playable creatures; the Drake as one row with the species differences in text.
3. **2 O.C.C.s** from pp.48-49 and 93-95 — `class-import`. Artifact Hunter after reading Shifter abilities on 39-46 and the published `shifter` row.

One data PR would hold all of it.

## What is deliberately left

- Dimension generator, anomaly rules, Table of Dimensions, summoning tables (10-30, 57-59) — random G.M. tables with no catalog shape.
- Automaton construction system and defender generators (75-80) — builds random robots; no fixed row.
- Garbage Pit environment, salvage and condition tables (85-90) — G.M. tables over existing equipment.
- Setting essays, Dimension Riders, Spires, Great Machine, Salvage City, adventure hooks — lore with no stat block.
- The revised Shifter (39-47) — superseded by the held Ultimate Edition Shifter.
- Expel Demons or Deevils — held as Expel Demons.

## Schema gaps

- A creature usable as a magical familiar carries link bonuses and restrictions that `creatures` has no column for; they would sit in the text fields.
- Dimensions, random tables and construction systems have no table.

## Open questions for Nate

Both answered by the batch rulings of 2026-12-03 (see *Calls taken during extraction*): the Shifter ladder, marked inference; the revised Shifter is not imported, so Teleport Self is a catalog row only.

1. The Artifact Hunter prints no experience table. Proposed: use the published Shifter ladder, noted on the row as an inference.
2. Teleport Self: p.47 offers both new-here spells to the Shifter and Temporal Magic classes. Proposed: add the catalog row, and add it to the Shifter's per-level spell list only if Nate wants a 2004 addition on the Ultimate Edition class.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-03 | `pal/docs/dimension-books-surveys` | cache built (104 pp), survey written, offset +1 verified; nothing imported |
| 2026-12-03 | `pal/data/megaverse-builder-creatures` | the 11 creatures (39 attacks) and the Teleport Self spell, every figure read off a page render; re-diffed against production first, none held; catalog moves by creatures +11, stat_attacks +39, spells +1; applied `--remote` before the merge (2026-12-03, read-backs hold, drift-check `NO DRIFT`) |
| 2026-12-03 | `pal/data/megaverse-builder-classes` | the 2 O.C.C.s, `tolkeen-artifact-hunter` (printed 48-49) and `scavenger-garbage-pit` (printed 93-94), every figure read off a page render; re-diffed against production first, neither held; catalog moves by imported_classes +2; applied `--remote` before the merge (2026-12-03, both read-backs hold); survey `imported` |

## Calls taken during extraction

- Familiars are non-playable creatures; the Drake is one row, its six species' differences in its text (batch ruling, 2026-12-03). The link rules for each familiar sit in `occ_note`.
- Teleport Self is a new spell row with no tradition and is not added to the Shifter's list; Expel Demons or Deevils stays the held Expel Demons (batch ruling, 2026-12-03).
- Names follow the headings: *Nexus Spiders* keeps its plural; the *Cytoplasmic Blob Familiar* and *Drake Familiars* headings drop the word Familiar(s).
- Cytoplasmic Blob: the book labels its main figure S.D.C. (P.E.+3D6) yet prints separate S.D.C.-world figures, as it does for its Mega-Damage familiars, so the figure is stored as M.D.C. and the row says so.
- Giant Amazon Spider: the leg swat prints *es1D6* in the ink; read as 1D6, noted on the attack. Fishing is printed twice (70% and 65%); both kept.
- Nexus Maw: its block ends on printed 39 (allies, enemies, appearance), so the row cites p.37-39.
- An S.D.C.-world A.R. is kept in `pools_note`, not `ar`: these are Mega-Damage beings on Rifts.
- Tolkeen Artifact Hunter: every "Same as the Shifter" ability, the magic block and the saves are copied from the held `shifter` row (Rifts Ultimate Edition), the current text by the batch ruling; the 2004 Shifter's differing save figures and wider learning list are recorded in the row's `extraction_notes`. Its `xp_table` is the Shifter's, marked inference. Native Tongue at 98% is added, since the page grants "two additional languages". The Lore: Geomancy and Ley Lines ruling did not apply: neither O.C.C. lists the skill (it is on the revised Shifter's p.46 only).
- Scavenger: its `xp_table` is the published `vagabond` row's, as printed 94 directs (the Experience line is on printed 94, not 95). occ_group `optional`, as the Vagabond. "Technical: Any (+5%, and +10% on Languages)" is read as +10% on the Language: rows in place of the +5%. Save vs magic is stored on spell and ritual magic, as the `shifter` row stores the same words. The 50 M.D.C. piecemeal armor, the weapons and the E-Clips are prose, not gear rows.
- Splynn Lizard: p.56 says the lizard pictured in World Book 21 is the familiar of "the Shifter called Skippy", so Skippy is the Shifter, not the lizard (corrected in the independent check against renders, 2026-12-03; every other figure, name, citation and list of the 11 creatures and the spell matched printed 31-39, 47, 50-57 and 91-92).
