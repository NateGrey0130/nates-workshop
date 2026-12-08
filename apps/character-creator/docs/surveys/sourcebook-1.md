# Rifts Sourcebook One, Revised & Expanded — survey

**Status:** `surveyed` — nothing shipped yet. (2026-12-07)

**Rows citing this book:** none

Slug `sourcebook-1`. Cached 2026-12-07 from
`Rifts- Sourcebook 1- Rifts Sourcebook.pdf`, 168 PDF pages, **text layer**.
Palladium, 2007 revised and expanded edition of the 1991 original.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

**Read from `scripts/books.json`**: `page_offset: 1`, so cache page = printed
folio + 1 (printed 6 is `p007`, `read-columns.py 7 7`). Checked by folio at four
points: Quick Find is cache p006 and prints 5, p039 prints 38, p131 prints 130,
p161 prints 160. One region, no exception. `printed_pages` is registered as
**160**; the manifest's 99 is a misread (the contents and Quick Find pages break
the folio vote). Cache p162-p168 are Palladium ads and order forms and carry no
rows. Everything below cites **printed folios**.

Cache health, from the manifest: welded pages are cache p001, p162, p164,
p165, p168 (none hold content). Corrupt glyphs: p054, p078, p079 (one each; the
printed 53, 77 and 78 are the NG Multibot tail, Lord Frommalaine's page and the
adventure's last encounter). Letters in digit slots: thirteen pages (cache p034,
p037, p039, p051, p056, p094, p095, p102, p110, p128, p144, p146, p150). Expect
`I D6x l O` for 1D6x10 throughout and read those tokens as dice. Full-page art
pages extract as a bare folio: printed 9, 88, 128, 142, 144, 148, 155.
Edition note: the book says it carries updates circa 109-110 P.A. (p.139).

## The book's authority tables

| page | table | states |
|---|---|---|
| 4-5 | Contents | chapter and subchapter roster; **its page numbers are lost into one column per page**, reconstructed against the page scan below |
| 5 | Quick Find | topic-to-page index (robot rules, Archie, Republicans, NG, Triax, monsters); clean, it agreed with every heading checked |
| 15 | Random Intelligence and Origin Table | origin and I.Q. bonus for a robot character |
| 16-17 | Robot alignment and budget tables | the robot build system's own numbers |
| 37 | Repair and weapon cost list | generic robot weapon and missile prices |

No class-style authority index: this book prints no O.C.C. XP ladder. Names
come from the headings, which the Quick Find confirms.

## Inventory

Counted by structure over all 168 cached pages (`Model Type:` 27 hits, `Alignment:`
on 22 pages, `R.C.C. Skills` on 5 pages, `Level:` and `Attribute Requirement` zero).

| section | printed pages | what is there |
|---|---|---|
| front matter, contents, Quick Find | 1-5 | no rows |
| Author note, Secrets of Technology, Skelebots | 6-11 | history and CS view of robots; Common Skelebot Formations (11); no stat block |
| **Robot Creation Rules** | 12-37 | ten-step robot/power-armor/vehicle build system: types, intelligence (13-15), alignments (16), budget (17), skill programs (18-21: non-military, military, supplemental), body construction (22-24), power sources (25), legs and propulsion (26-27), optics and sensors (27-30), weapons (30-32), special features (32-35), salvage and repair (35-37). Rules and priced parts, **no catalog tables** |
| Weapons and robots price list | 37-38 | generic energy, cannon, rail gun and flamethrower prices |
| **Triax imports** | 38-50 | 5 weapons (TX-500, TX-11, TX-30, TX-16, TX-5; 39-40), 5 machines: T-21 Terrain Hopper (40), X-10 Predator (41), X-1000 Ulti-Max (43), DV-12 Dyna-Bot (45), X-500 Forager Battlebot (48) |
| **Northern Gun** | 50-66 | NG-E4 Plasma Ejector (50), bows and crossbows with arrowhead types (50-51), NG Explorer Armor and Falcon 300 Jet Pack (51), then 8 robots and trucks: NG-V7 Hunter (52), NG-M56 Multibot (54), NG-EX-5 Behemoth Explorer (55), NG-W9 and NG-W10 labor drones (56, 59), NG-V10 Super (60), Pathmaker (63), Big Bertha (65); plus two hovercycles NG-150 Streetrunner and NG-357 Magnum-Turbo (62) |
| **Wilk's lasers** | 67-69 | 8 weapons (320, 330, 227, 237, 247, 447, 457, 557) and the PC-2020 Field Identifier / Laser Holographic Portable Computer (69) |
| Adventure: The Face of Evil | 70-80 | four encounters; a mechanized Rhino-Buffalo robot (71), Lord Frommalaine (76), the town and its people (78-80) |
| **A.R.C.H.I.E. Three** | 80-112 | A.R.C.H.I.E. 3-0Z decoy (81), James T (82), Archie's own stats (87), Hagan Lonovich (90), Archie's Robot Legion (92-109): A-49, A-51, A-63, A-64, AA-10 Bottweiler, Monst-Rex A-001/A-002, Shemarrian Warrior A-SHE-2, AA-50 Insecton, Titan Explorer TR-002 (109), Titan Reconnaissance TR-003 (111) |
| Nightmares of a Tin Man, Revelations | 112-116 | fiction and history; no stat block |
| **The Republicans** | 117-139 | history and adventure ideas (117-126); Chromium Guardsman Mk III (127; Traditional Glitter Boy comparison at 127), Chromium Troop Armor "Little Brother" (129), Golden Eagle SAMAS (131), three body armors (133-134), four weapons (135), two leaders (136-138); Old Bones (121) |
| **Monsters** | 139-158 | nine entries, below |
| Doomsday Prophecy | 159-160 | lore, no stat block |

**Machines with their own stat block: 27** by `Model Type:` (26 blocks plus
Archie), plus the two hovercycles that print Crew and M.D.C. without that line.
By group: Triax 5, Northern Gun 10, Archie's legion 10 (11 units, the Monst-Rex
pair shares a block), Republicans 3, Archie himself 1.

**Zero in this book:** no O.C.C.; no new spells (`Range:` and `Duration:` open
a line on weapon and device stat blocks only; `Duration:` on printed 152-153 is a
Splugorth device); no new character skills (the robot skill programs, 18-21, are
robot-bound percentages named after existing skills); no new psionic list
(monsters carry class-bound psionics). Method: a stat-block scan over every
cached page for `Level:`, `Attribute Requirement`, `O.C.C. Skills`, `R.C.C.
Skills` and `I.S.P.:` listings.

## Classes

The book defines **no O.C.C.** and **no standalone R.C.C. block** that the
catalog treats as a class. What it carries:

- **Robot R.C.C. (Optional)** (p.12): a build framework for an A.I. robot
  player character, not a class with fixed numbers. Leave it out; it needs a
  design ruling and the catalog has no robot-builder.
- **Monster R.C.C. lines** (`R.C.C. Skills` on 5 pages): the Brodkil (p.143,
  may be a player character at the GM's leave, p.141), the Splugorth Warrior
  Women (p.151-152, "NPC villain or optional player character"), the Witchling
  (p.157). The Splugorth Slaver is an NPC villain only (p.148); Rhino-Buffalo is
  an NPC animal (p.154). Neuron Beast, Thornhead and Xiticix are greater demon /
  monster entries. Whether any of these is held as a class in production was
  **not diffed in this pass** (see below).

## Catalog diff

Run against **production** (`--remote`), 2026-12-07, `origin/main` aaf25d18.
Diffs were run for vehicles, gear and creatures; classes and notable NPCs were
**not run** (see *What remains*).

### vehicles: 4 matched, 26 missing, nearly all false gaps

`node scripts/catalog-diff.mjs --remote --table vehicles` over 30 entries
returned **matched 4, missing 26**. Hand-checked by name search: **every Triax
and Northern Gun machine is already held under its longer name**, from other
books' printings of the same machine:

| book prints | production holds | held row cites |
|---|---|---|
| T-21 Terrain Hopper (40) | id 1 T-21 Terrain Hopper Power Armor | Triax WB5 p.39-41 |
| X-10 Predator (41) | id 5 X-10A Predator Power Armor | WB5 |
| X-1000 Ulti-Max (43) | id 12 X-1000 Ulti-Max Power Armor | WB5 |
| DV-12 Dyna-Bot, X-500 Forager | ids 17, 7 | WB5 |
| NG-V7 Hunter, NG-M56 Multibot, NG-V10 Super | ids 619 (and 620 Block IV), 623, 629 | Northern Gun One (WB33) |
| NG-EX-5 Behemoth Explorer | id 608 Behemoth Explorer | WB33 |
| NG-W9, NG-W10, NG-150, NG-357, Pathmaker, Big Bertha | ids 719, 720, 673, 671, 699, 695 | Northern Gun Two (WB34) |

**Truly absent (16): the whole Archie legion and the Republican armor**: A-49,
A-51, A-63, A-64, AA-10 Bottweiler, Monst-Rex A-001 and A-002, A-SHE-2
Shemarrian Warrior, AA-50 Insecton, TR-002 Titan Explorer, TR-003 Titan
Reconnaissance (production holds only TR-001 and FT-005 from RUE), Chromium
Guardsman Mk III, Chromium Troop Armor, Golden Eagle SAMAS, and Archie Three
himself (an NPC, not a vehicle). `AA-50 Armored Artillery Troop Carrier` (Triax
2) is a **different machine** from the AA-50 Insecton. A Shemarrian Warrior class
is held (`add-shemarrian-warrior-class.sql`, another book); check its machine
side before importing. Reprint comparison for the 15 held machines is a
separate, optional job: this is the 2007 reprint, so figures may differ.

### gear: 15 matched, 14 missing

Held already (false gaps): TX-500 (as Triax Borg Rail Gun), TX-11, TX-30, TX-5,
NG Explorer Armor (held as Explorer Armor, WB34), Falcon 300 Jet Pack (WB5),
NG-E4 Plasma Ejector (WB33), seven Wilk's weapons and the PC-2020 (New West and
RUE). The bow and crossbow family is held from several other books, as is
every other Wilk's item here. **Truly new gear (7):** Light Ops Armor, Plated &
Padded Environmental Body Armor, Republican Infantry Armor (133-134), Patriot
R-22 Max-Ion Pistol, Patriot LSR-R52 Laser Rifle, Fire-Eagle PR-10 Plasma
Rifle, Liberty PBR-20 Particle Beam Rifle (135). The NG high-tech bow family
(50-51) is a likely reprint; comparison not done.

### creatures: 3 matched, 6 missing

Missing by the tool: Black Faerie, Neuron Beast, Splugorth Warrior Woman,
Thornhead Demon, Witchling, Xiticix (nearest hits were all different animals;
`Xiticix Nit (Larva)` is a different row). The Xiticix pages (158-159) carry
lore and three new warrior breeds with **no stat block** here; the stat blocks
are in Xiticix Invasion. These monsters are "updated" reprints of older books,
so each may already be held under another book (hand-check before import).

## Extraction plan

Phase 4 costs money; everything above was free. Recommended:

1. **16 Archie machines** (92-111, Monst-Rex shares one block): vehicles
   table, one pass. This is the only large new content.
2. **3 Republican machines** (127-131).
3. **7 gear rows** (133-135).
4. **Notable NPCs (7):** A.R.C.H.I.E. 3-0Z (81), James T (82), Lord Frommalaine
   (76), Archie Three (87), Hagan Lonovich (90), Colonel Isabelle Copper (136),
   Director James Elliot (137), after a `notable_npcs` diff.
5. **Monster rows**, only after a hand-checked diff against other books.

Left, with reasons: the Robot Creation Rules and its parts lists (no schema, a
design ruling first); the 15 held Triax/NG machines and weapons (reprints, only
a comparison); adventure text, history and fiction; Xiticix (lore only).

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-07 | — | cache built (168 pp), offset +1 verified |
| 2026-12-07 | `pal/data/sourcebook-1-survey` | survey written and `sourcebook-1` registered in `books.json`; nothing applied to D1 |

### What remains

`node scripts/source-coverage.mjs --remote` was **not run** in this pass; it
reports per-book counts and should be pasted here by the next session. Also
not done: `catalog-diff` for `classes` and `notable_npcs`, a hand-check of the
monsters against other books, a render of the Quick Find page (cache p006) to
re-read its page numbers geometrically, and a render check of the corrupt pages
(printed 53, 77, 78).
