# Rifts Sourcebook Two: The Mechanoids — survey

**Status:** `imported` — eleven batches are in, and every stat block the plan scoped has a row: the Overlord, the Oracle, the evil Brain and the AbM Brain as creature rows (`~508`, 2026-12-10), then the evil and AbM Runner and Wasp (`~509`, 2026-12-10), then the Type One and Type Two Brutes, the evil Exterminator and the AbM Brute and Exterminator (`~510`, 2026-12-10), then the evil Seeker Pod, Tunnel Crawler and Mantis and the AbM Seeker Pod and Tunnel Crawler (`~511`, 2026-12-10), then the Type One and Type Two Octopus and the Master Computer Brain (`~512`, 2026-12-10), then the six robots of printed pp.72-80, the two Mock Men among them, as vehicle rows (`~513`, 2026-12-10), then Hagan's three machines, the HPA Mark One Power Armor, Earth Saver One and the AA-60 Hunter-Destroyer, as vehicle rows (`~514`, 2026-12-10), then the Multi-Brain Combat Vehicle and the Mobile Assault Base as vehicle rows (`~515`, 2026-12-10), then Nrrii the Neuron Beast, Garnak the Beast Dragon, Nigel the Nightstalker Dragon and Hagan Lonovich as notable NPCs (`~516`, 2026-12-10), then the first five adventure NPCs, Tree Shadow, Cintabar, Wily Willie Gladanski, Mea-la and Quentin Laroquette (`~517`, 2026-12-10), then the last four, Sweet Sue, Red the Burster, Fast Hands and M'ltin (`~518`, 2026-12-10). Every ruling below was taken on 2026-12-09; see *Rulings taken*. A monster-and-robot sourcebook with no O.C.C. and no R.C.C. block: about 24 creature-shaped Mechanoid stat blocks (13 evil, 7 optional-player "AbM", the Master Computer, three cult leaders), 11 robot or vehicle stat blocks, and 10 notable NPCs; no spell, psionic power or skill list. Every one of them is absent from production, and the text layer drops the bold runs of every stat block, so extraction is read off renders. What is not imported, and why, is under *What remains*. (2026-12-10)

**Rows citing this book:** vehicles 11, notable_npcs 13, creatures 21

Slug `mechanoids`. Cached from `Rifts - Sourcebook 2 - The Mechanoids.pdf`,
114 PDF pages, **text layer, but lossy** (see *Cache health*). No scan, no OCR.
Published 1992 (copyright line on printed p.2); the PDF is the Third Printing
of October 1994.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

**Read from `scripts/books.json`**: `page_offset: 1`, printed folio F is cache
`p<F+1>`, `read-columns.py <F+1>` and pymupdf `d[F]`. Checked by folio at five
points on 2026-12-07: cache p005 prints 4 (the contents), p050 prints 49 (the
Brain's stat block, read off a render), p086 prints 85, p107 prints 106 and
p113 prints 112. One region, no exception.

`printed_pages` is registered as **112**, the last numbered folio, which is the
blank Spell Data Sheet at cache p113. The manifest says 105: that is the last
page of the adventure and random-table text, before the six pages of blank
character sheets (106-112), so the registry outranks it. Cache p001 is the
cover and p114 the back cover.

## Cache health

From the manifest, by cache page (subtract 1 for the folio):

- **Lossy text layer, the one that matters.** The cache loses every bold run on
  a page. A render of the Mechanoid Brain's page (cache p050) shows the bold
  run values (the Hands' M.D.C., the Containment Chamber, the main body, the
  I.Q. and M.A. dice, the S.D.C. of the organism) missing from their lines and
  stranded as loose fragments at the foot of the page. So **no stat block here
  can be read from the cache**, not even one that carries no flagged page.
  Read every block off a 200 dpi render, and treat a cached number as a
  claim to check.
- **Welded columns**: cache p001, p002, p003, p005, p010, p030, p080, p083,
  p086, p089, p096, p102, p111, p113. Content pages among them: p010, p030,
  p080 (Weevil), p083 (the Spider Fortress's block), p086 (base diagram),
  p089, p096 (adventure NPCs), p102.
- **Corrupt glyphs**: 17 pages. p086 (13), p089 (6), p090 (4), p104 (4) are art
  with lettering or a full-page picture and no stat block; the remaining
  counts are one or two each. p086 and p104 were rendered and read.
- **Letters in digit slots**: p083 and p099, one each. p083 is the Spider
  Fortress's stat block.
- The **contents and Quick Find** (cache p005-p006) extract with their page
  numbers detached from their names. The tables below were read off a render.
- The cover's text layer is garbled; the render shows the title, "Rifts
  Sourcebook Two", and Kevin Siembieda as the author.

## The book's authority tables

| page | table | states |
|---|---|---|
| 4-5 | Contents | the chapters and sub-entries with printed pages |
| 5 | Quick Find Table | an alphabetical finder: the A.R.C.H.I.E. Three, cult, Hagan, AbM and Mechanoid entries, the three Brute weapon packages, and the robots, each with a folio |
| 81 | Population Percentage tables | the share of each Mechanoid type among all Mechanoids (an estimated 800 million, p.81) and of each robot type among the robots (thirty times as many) |
| 81 | Common Mechanoid Squads | the stock team makeups, which a random-encounter row can reuse |
| 104-105 | Random Mechanoid Encounters and Random Wilderness Encounters | the two d100 tables of the book |

The Quick Find Table is the authority for what the book treats as an entry,
and it is clean. Its page numbers are the **heading's** folio, the stat block
often starts a page later, and the Contents differs from it in three places:

| entry | Contents | Quick Find | the render |
|---|---|---|---|
| Mechanoid Brute (Type One) | 55 | 54 | heading on 54, stat block header on 55 |
| Mechanoid Octopus (Type Two) | Octopus 67 (one line for both) | 69 | block header on 70 |
| Mechanoid Brain | not listed (Evil Mechanoids 45 only) | 48 | heading 48, block 49 |

Use the stat block's own page as the citation and the Quick Find as the roster.
Two names are in the book without a stat block: the **Digger** (Quick Find p.88;
the page carries a diagram and a note that none reached Earth, so no stats) and
the **Black Widow** (a population-table line, 2%, and a footnote item on p.89;
no description). Neither is a missing row; see *Not extracted*.

Costs and stats are printed once, in the stat block. The population table and
the base diagram (p.85, a cut-away of a Mechanoid base with per-structure
head counts) are second readings of how many of each type exist, not of any
stat, so there is nothing to reconcile.

## Inventory

Counted by structure over all 114 cached pages. `Model Type:` opens a line on 30
pages, one short of the 31 robot, vehicle and cyborg blocks the contents names
(the evil Runner's line is among those the lossy layer ate; its `Class:` line
survives on p054). `Alignment:` sits on 42 pages, `Horror Factor` on 37, `Level of
Experience` or `Experience:` on 27, `Skills of Note` on 34. No page has
`Attribute Requirement`. `O.C.C. Skills` opens a line on four pages only: the
blank character sheets (cache p107-p110), where it is a form heading. In the
adventures it is prose (p096, p098, p101: an NPC "has the usual skills of" a
class). No page has a `Level:` line or a spell- or power-cost line.

| section | printed pages | what is there |
|---|---|---|
| cover, warning, copyright, credits, contents, Quick Find | 1-5 (cover is cache p001) | no rows |
| A Word About the Mechanoids | 7 | author note on the Mechanoid Space project and the Atlantis O.C.C.s; no rows |
| Premonitions of a Dangerous Future | 8-10 | a letter from Plato, the Coalition and Atlantis at large, hotheads; prose |
| Doomsday Cults, Children of Doom | 11-15 | prose, plus **three stat blocks**: Nrrii the Neuron Beast (11-13), Garnak the Beast Dragon (13-14), Nigel the Adult Nightstalker Dragon (14-15); "Other Members" (14) is a typed group |
| A.R.C.H.I.E. Three & Hagan | 15-19 | story, secret war, strategy, the Mechanoids' plans; no Archie stat block |
| Hagan & His Robots | 19-28 | **Hagan Lonovich** N.P.C. stats (19); three robots: **HPA Mark One Power Armor** (20-22), **Earth Saver One combat bot** (23-25), **AA-60 Hunter-Destroyer bot** (26-28) |
| A History of Destruction | 29-33 | origin, the Conflict Within, More Surprises; prose |
| Good Guy Mechanoids: AbM Mutants | 33-45 | the optional player-character kin, **seven stat blocks**: Brain (33-35), Runner (35-37), Wasp (37-39), Brute (39-40), Exterminator (40-42), Seeker Pod (42-43), Tunnel Crawler (43-45). Cyborg, M.D.C. by location, bionic-style weapon systems; no experience ladder (see *Classes*) |
| Evil Mechanoids | 45-71 | **thirteen stat blocks**: Overlord (45-46), Oracle (47-48), Brain (48-50), Runner (52-54), Brute Type One (54-56) and Type Two (57-58), Wasp (59-60), Exterminator (61-62), Seeker Pod (62-63), Tunnel Crawler (64-65), Mantis (65-66), Octopus Type One (67-69) and Type Two (69-71). Plus the **Multi-Brain Vehicle** (51-52) and **three Brute weapon packages** (plasma cannon, Tri-Laser, missile launcher, 56-57) |
| Mechanoid Robots | 72-80 | **six stat blocks**: Thinman (72-74), Runt combat robot (75), Runt repair unit (76), Assault Probe (77), Skimmer (78), Weevil (79-80); the Mock Men (Thinman and Runt) introduction on 72 |
| Hierarchy, Population & Notes | 81 | population percentage tables and Common Mechanoid Squads |
| Mechanoid Spider Fortress | 82-85 | the **Mobile Assault Base** stat block (82-83), diagrams (84) and a Mechanoid base layout with head counts (85); its weapon systems run onto 85 |
| Mechanoid Technology | 86-87 | brain pools (computers) 86, the **Master Computer Brain** block 87 |
| Footnotes & Reminders | 87-89 | 13 numbered notes (Mechanoid biology, equipment, weak points, the vessel types the book names but does not describe); a Digger diagram page (88) |
| Adventures | 90-103 | The Nightmare Begins (91), The Map Adventure (93-95), Evil Among Humans (96-97), Liberty (97-100) and The Factory (100), Other Adventure Ideas (101-103). **Nine named N.P.C. stat blocks** (below) |
| Random tables | 104-105 | two d100 tables, no catalog table to land in |
| Character sheets | 106-112 | blank Rifts character sheet (106-109), Combat Data (110), Psionic Data (111), Spell Data (112) |

### Zero in this book, and how it was checked

- **No spells, no psionic powers, no skills.** A scan of every cache page for a
  `Level:` line, `P.P.E. Cost`, `I.S.P. Cost`, `Spell Strength` and a
  `Duration:` line opened with a label returned **zero** pages. The only
  `Range:` hits are weapon lines in robot stat blocks. The Brain's psionics
  and the NPCs' spells are written as references to lists printed in other
  books. No skill is defined: stat blocks carry a "Skills of Note" line of
  percentages over skills the catalog already holds.
- **No O.C.C. and no R.C.C. block** (no attribute requirement, no skill-list
  heading, no experience table). Also zero: a new weapon list or a price list.
  The weapons are built into each Mechanoid or robot.
- **No D-Bee or other species chapter** beyond the Mechanoids themselves.

## Classes

### Playable: none defined

The AbM chapter (pp.33-45) opens by saying the Game Master may allow the
Aberrant Mechanoids as optional player characters, limited to the **old-style**
body designs, and ranks them by how common a "good guy" type is: tunnel
crawler, brute, exterminator, seeker pod, runner and wasp, in that order, the
brain, mantis, octopus and digger being much rarer or absent from Earth. Each
of the seven is a stat block with a class label of Cyborg, an M.D.C.-by-location
list, attribute dice, psionics, an "average level of experience" and a
"skills of note" line. **There is no experience ladder, no skill program and no
attribute requirement.** That is not an O.C.C. or R.C.C. the importer can
build: any class row would need a ladder and skill program the book does not
print. The seven therefore plan as creature rows, with the player-option
status carried in the notes. This is the one design question in the book;
see *Rulings needed*.

### Not playable, by the book's own rule (p.46)

The evil Mechanoids are written as non-player villains and are not recommended
as player characters (p.46). The thirteen evil stat blocks (pp.45-71), the
Master Computer Brain (87) and the Mobile Assault Base are NPC-side material.
Creature rows.

## Catalog diff

Run against **production** (`--remote`) on 2026-12-07. Row counts at the time:
creatures 937, vehicles 894, notable_npcs 975. **Every probed name is missing
and no row is a plausible near-match.**

### creatures: 24 probed, 0 matched, 24 missing

`node scripts/catalog-diff.mjs --remote --table creatures --entries <list>.json`
returns **matched 0, missing 24**. The probe list: the 13 evil Mechanoids (Overlord,
Oracle, Brain, Runner, Brute Types One and Two, Wasp, Exterminator, Seeker Pod,
Tunnel Crawler, Mantis, Octopus Types One and Two), the 7 AbM types, the Master
Computer Brain, and the three cult leaders. Hand-checked:

| book prints | nearest in catalog | verdict |
|---|---|---|
| Mechanoid * (13) and AbM * (7) | `Demonrunner`, `Mantis Men`, `Giant Octopus`, `Man-Wolf` and the like, distance 4-14 | different things, **new rows**. No Mechanoid row exists in any table of production (a `LIKE '%mechanoid%'` over creatures, notable_npcs, gear and vehicles returns none); the repo's `db/*.sql` mentions are class prose (Kittani, Headhunter, Star Hunter) only |
| Nrrii the Neuron Beast | `The Average Evil Immortal (Super Neuron Beast)` (583) | a different, other-book entry; the book's own pointer to a Neuron Beast description is to Rifts Sourcebook One p.115-116, which this book does not reprint. New |
| Garnak the Beast Dragon | `Beast Dragon` (22, Rifts Conversion Book One p.133) | **the species is held; Garnak is a named individual with a stat block of his own.** Not a false gap for an NPC row; the species row stays |
| Nigel the Adult Nightstalker Dragon | `Night Stalker Dragon` (86, Palladium Fantasy Dragons and Gods p.38) | same: species held, named individual new |
| Master Computer Brain | none | new; the closest the catalog holds is a different monster |

### vehicles: 11 probed, 0 matched, 11 missing

The six robots (Thinman, Runt combat robot, Runt repair unit, Assault Probe,
Skimmer, Weevil), the three Hagan robots (HPA Mark One Power Armor, Earth Saver
One, AA-60), the Multi-Brain Vehicle and the Spider Fortress. The book calls the
Spider Fortress's block "Mobile Assault Base", so those two names are one
entry. **Near-matches rejected:** `Gunbot Combat Robot` (distance 3 from Runt
Combat Robot), `DV-40 Hunter/Killer Drone`, `Dominator Star Fortress`, and the
Land Skimmers (`Kittani K-GTRV` and others) all belong to other books and
other designs. The word "skimmer" is shared, nothing else.

### notable_npcs: 13 probed, 0 matched, 13 missing

Hagan Lonovich, Tree Shadow, Cintabar, Wily Willie Gladanski, Mea-La,
Quentin Laroquette, Sweet Sue, Red the Burster, Fast Hands, M'ltin, plus the
three cult leaders if Nate rules them NPCs. `The Shadow` (distance 2 from Tree
Shadow) and `Ra` (2 from Red) are unrelated names.

### gear: no dedicated rows

The weapons are built into each stat block and the three Brute weapon packages
are options of one body. One item has a printed value, the **Mechanoid power
crystal** (black-market value on p.49, repeated in the other blocks), which
could be a single gear row; production holds six plasma cannons, all from
other books, none of them the Brute's. Not a gap that justifies a batch.

### Source coverage

`node scripts/source-coverage.mjs --remote` on 2026-12-07 reports no line for
`mechanoids`, because no row cites it yet. The unsurveyed caches it lists are
other sessions' books.

## Extraction plan

Phase 4 costs money; everything above was free. Reading is from renders
throughout, because of the lossy cache. In this order:

1. **Cyborg Mechanoids, 20 blocks plus the Master Computer Brain**, as
   creature rows through `scripts/bestiary-sql.mjs`: the 13 evil (45-71) and the 7
   AbM (33-45). Pairs are best batched together, evil and AbM, so a Brute is read
   against its AbM twin and the two readings check each other (the evil Brute
   is the type-one and type-two pair). The AbM rows carry "optional player
   character" in the note. Batches of 5-6. The Master Computer Brain (87)
   joins the last batch.
2. **Robots and vehicles, 11 blocks** through `scripts/vessel-sql.mjs`: the six
   Mock Men and robots (72-80), Hagan's three (20-28), the Multi-Brain Vehicle
   (51-52) and the Mobile Assault Base (82-85). Each prints weapon systems with
   damage and range, which the vehicle weapons table takes. Two batches.
   Print the page-85 weapon continuation into the Base's block.
3. **Notable NPCs, 10 to 13**: Hagan (19), the Children of Doom leaders if
   so ruled (11-15), and the nine adventure N.P.C.s (94-101). Batches of 5,
   in book order. Their skills and spells are written as references to
   other books' lists, so each row is "as printed", not resolved.
4. **The Mechanoid power crystal** as one gear row, only if Nate wants it.

What is deliberately left, with the reason for each:

- **The Digger** (88) and the **Black Widow** (population table and a footnote) —
  named but not statted. The book says none of the diggers reached Earth.
- **Combat Runts, Thinmen and the rest as separate "squad" rows** — the
  Common Mechanoid Squads (81) are team lists with no row shape.
- **The population tables (81) and the base layout (85)** — counts of how many
  exist; no table holds them.
- **The Brute weapon packages as separate gear** — they are options of the
  Brute stat blocks (56-57) and travel with them.
- **The two random tables (104-105)** and the **blank character sheets
  (106-112)** — no table to land in.
- **Story and adventure prose** (pp.8-19, 29-33, 90-103) and the author's
  note (7) — except for the named N.P.C. stat blocks above.
- **Archie Three** — no stat block here; his entry lives in Rifts Sourcebook
  One, which is not registered in this repo.
- **The Chaing-Ku, Mind Bleeder and Temporal Wizard** (7) — the author's note
  says they are not described here and will appear in later books.

## Rulings taken

Asked of Nate before any row was written, as set out under *Rulings needed*
below; how each was taken:

1. **The seven AbM types**: creature rows with `playable = 1` and an
   optional-player-character note, on the recommendation (2026-12-09). Not
   taken: new classes with an invented ladder.
2. **The three Children of Doom leaders**: notable NPCs, as named individuals
   (`~516`). No ruling is recorded for this one; the import followed the
   recommendation, and production's Beast Dragon and Night Stalker Dragon
   species rows are untouched. Not taken: creature rows.
3. **Robots and the Mobile Assault Base**: vehicle rows (`~513`, `~514`,
   `~515`). No ruling is recorded for this one either; the import followed the
   recommendation. Not taken: creature rows.
4. **Scope**: everything with a stat block, on the recommendation (2026-12-09).
   Not taken: the Mechanoids alone.
5. **The Mechanoid power crystal** (p.49): no gear row. The survey made no
   recommendation, so the least-risk option was taken (2026-12-09). Not taken:
   one gear row.

Standing for every batch: names are as the book prints them, production wins
over a cached number, and every figure was read off a render, because the
cache drops the bold stat-block runs.

## Rulings needed

As written for Nate before any row was written (all taken; see above):

1. **The seven AbM types**: creature rows with an "optional player character"
   note (recommended, since the book prints no ladder, skills or requirement),
   or as new classes with an invented ladder (not recommended).
2. **The three Children of Doom leaders** (Nrrii, Garnak, Nigel): notable
   NPCs, as named individuals (recommended), or creature rows. Garnak's and
   Nigel's species are held already.
3. **Robots and the Mobile Assault Base as vehicles** (recommended: the table
   already holds Triax and Northern Gun robots and weapons) or creatures.
4. **Scope**: everything with a stat block, as the Vampire Kingdoms book was
   run, or the Mechanoids alone (recommended: everything, about 45 rows).

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-07 | — | cache built (114 pp, text layer, lossy), offset 1 verified by folio at five points, published 1992 read from the copyright page |
| 2026-12-07 | `pal/data/mechanoids-survey` | survey written, `mechanoids` registered in `books.json`; no rows, no D1 write. Status `surveyed` |
| 2026-12-10 | `pal/data/mechanoids-creatures-brains` | `~508`: 4 creatures (Mechanoid Overlord, Mechanoid Oracle, Mechanoid Brain, AbM Brain, printed 33-35 and 45-50) with 19 stat_attacks, every figure read off a 200 dpi render; the AbM Brain is `playable = 1`. Status `importing` |
| 2026-12-10 | `pal/data/mechanoids-creatures-runner-wasp` | `~509`: 4 creatures (Mechanoid Runner, AbM Runner, Mechanoid Wasp, AbM Wasp, printed 35-39, 52-54 and 59-61) with 32 stat_attacks, every figure read off a 200 dpi render; the two AbM types are `playable = 1`. Applied `--remote` before the merge. No app gap found, so no finding. Status stays `importing` |
| 2026-12-10 | `pal/data/mechanoids-creatures-brute-exterminator` | `~510`: 5 creatures (Mechanoid Type One Brute, Mechanoid Type Two Brute, Mechanoid Exterminator, AbM Brute, AbM Exterminator, printed 39-42, 54-59 and 61-62) with 54 stat_attacks, every figure read off a 200 dpi render; the three Brute weapon packages (56-57) are stored as the Brutes' attacks, not gear; the two AbM types are `playable = 1`. Applied `--remote` before the merge. No app gap found, so no finding. Status stays `importing` |
| 2026-12-10 | `pal/data/mechanoids-creatures-seeker-tunnel` | `~511`: 5 creatures (Mechanoid Seeker Pod, Mechanoid Tunnel Crawler, Mechanoid Mantis, AbM Seeker Pod, AbM Tunnel Crawler, printed 42-44 and 62-67) with 33 stat_attacks, every figure read off a 200 dpi render; the book prints no AbM Mantis; the Mantis's rear 500 M.D.C. rides in `pools_note`; the two AbM types are `playable = 1`. Applied `--remote` before the merge. No app gap found, so no finding. Status stays `importing` |
| 2026-12-10 | `pal/data/mechanoids-creatures-octopus-computer` | `~512`: 3 creatures (Mechanoid Type One Octopus, Mechanoid Type Two Octopus, Master Computer Brain, printed 67-72 and 86-87) with 29 stat_attacks, every figure read off a 200 dpi render; each Octopus's lower-body M.D.C. rides in `pools_note`; range lines that disagree with their own conversion or the prose are stored as printed and say so. Applied `--remote` before the merge. No app gap found, so no finding. Status stays `importing` |
| 2026-12-10 | `pal/data/mechanoids-robots` | `~513`: 6 vehicles (Thinman, Runt Combat Robot, Runt Repair Unit, Assault Probe, Skimmer, Weevil, printed 72-80) with 40 vehicle_locations and 9 vehicle_weapons, every figure read off a 200 dpi render; the Runt Repair Unit prints no height; the book prices each robot only as dice for study, so `cost` is NULL and the dice ride in `cost_note`; the p.72 list's "Weavel" spelling is noted on the Weevil. Applied `--remote` before the merge. No app gap found, so no finding. Status stays `importing` |
| 2026-12-10 | `pal/data/mechanoids-hagan-robots` | `~514`: 3 vehicles (HPA Mark One Power Armor, Earth Saver One, AA-60 Hunter-Destroyer, printed 20-29) with 34 vehicle_locations and 16 vehicle_weapons, every figure read off a 200 dpi render; each block runs one page past the plan's 20-28, so each row cites its own block (20-23, 23-26, 26-29); no machine is for sale, so `cost` is NULL and the book's word rides in `cost_note`; link bonuses, hand to hand and sensors are in the description. Applied `--remote` before the merge. No app gap found, so no finding. Status stays `importing` |
| 2026-12-10 | `pal/data/mechanoids-brain-vehicle-base` | `~515`: 2 vehicles (Multi-Brain Combat Vehicle, printed 51-52; Mobile Assault Base, headed The Mechanoid Spider Fortress, printed 82-86) with 23 vehicle_locations and 11 vehicle_weapons, every figure read off a 200 dpi render; the Base's block runs onto p.86, so it cites 82-86; the Base stores the book's normal M.D.C. and each location's note gives the reduced figure of the fortress on Earth; neither machine is for sale, so `cost` is NULL and the book's word rides in `cost_note`. Applied `--remote` before the merge. No app gap found, so no finding. Status stays `importing` |
| 2026-12-10 | `pal/data/mechanoids-npcs-hagan-cult` | `~516`: 4 notable NPCs (Nrrii the Neuron Beast, Garnak the Beast Dragon, Nigel the Nightstalker Dragon, printed 11-14; Hagan Lonovich, printed 19-20) with 21 stat_attacks, every figure read off a render; the three cult leaders are named individuals, so production's Beast Dragon and Night Stalker Dragon species rows are untouched; Hagan is a row of his own (`hagan-lonovich-mechanoids`) beside Rifts Sourcebook One's `hagan-lonovich`; Nrrii's psionics paragraph prints I.S.P. 183 against the stat line's 163, and the row stores the stat line and says so. Applied `--remote` before the merge. No app gap found, so no finding. Status stays `importing` |
| 2026-12-10 | `pal/data/mechanoids-npcs-adventure-a` | `~517`: 5 notable NPCs from the adventures (Tree Shadow, Cintabar, Wily Willie Gladanski, printed 93-96; Mea-la, printed 96-97; Quentin Laroquette, printed 97-99) with 9 stat_attacks, every figure read off a render; Tree Shadow's light body armor prints no M.D.C. and Quentin's shooting knuckle spikes print no damage, and each row says so. Applied `--remote` before the merge. No app gap found, so no finding. Status stays `importing` |
| 2026-12-10 | `pal/data/mechanoids-npcs-adventure-b` | `~518`: the last 4 notable NPCs from the adventures (Sweet Sue, printed 99; Red the Burster, printed 99; Fast Hands, printed 99-100; M'ltin, printed 100) with 13 stat_attacks, every figure read off a render; Sweet Sue's heading prints mind melter and her stat block fourth level mind mage, and the row keeps both as printed; M'ltin is a mega-damage giant, so his row holds M.D.C. and no hit points or S.D.C. Applied `--remote` before the merge. No app gap found, so no finding. Status `imported` |

### What remains

`node scripts/source-coverage.mjs --remote` on 2026-12-07, with
`WORKSHOP_OCR_CACHE` pointed at the main checkout's caches, prints no
`mechanoids` row, since nothing cites it. The global `BACKLOG` block it
printed that day, none of it this book's:

```
  BACKLOG       rows an importer created and nobody finished
    gear stubs            13   description still says STUB — created by class import
    skill stubs            6   created by an import and never given a base %, a bonus or a note
    spell stubs           58   level 0 and 0 P.P.E.
    psionic stubs          3   0 I.S.P.
    spell text missing     1   nothing for the codex to show
    psionic text missing   0   nothing for the codex to show
```

Nothing is unfinished for this book. Every planned stat block is in: the
twenty-one creatures of `~508` to `~512`, the eleven vehicles of `~513`, `~514`
and `~515`, and the thirteen notable NPCs of `~516`, `~517` and `~518`, which
is 45 rows (2026-12-10). No batch stopped short of a block it was given.

Not imported, on purpose, with the reason for each:

- **The Digger** (p.88) and **the Black Widow** (the p.81 population table and
  a p.89 footnote): named, never statted.
- **Archie Three**: no stat block in this book.
- **The Mechanoid power crystal** (p.49): no gear row, by ruling 5 above.
- **The Common Mechanoid Squads** (p.81), **the population tables** (p.81) and
  **the base layout** (p.85): team lists and head counts, with no table to
  land in.
- **The two random tables** (pp.104-105) and **the blank character sheets**
  (pp.106-112): no table to land in.
- **The Brute weapon packages** (pp.56-57): stored as the Brutes' attacks
  (`~510`), not as gear.
- **Story and adventure prose** and the author's note: not data.
- **The Chaing-Ku, Mind Bleeder and Temporal Wizard** (p.7): the book says they
  are described in later books.
