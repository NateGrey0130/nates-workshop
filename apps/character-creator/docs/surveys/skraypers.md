# Rifts Dimension Book 4: Skraypers — survey

**Status:** `imported` — the plan is done: 26 classes, 22 super abilities, 2 skills, 21 gear rows, 6 vehicles, 18 Notable NPCs and 2 creatures, for players and the GM. The Rifts Connection (printed 127-135) was read and holds no stat block. What was left out on purpose is under *Deliberate omissions*. (2026-12-03)

**Rows citing this book:** classes 26, gear 21, vehicles 6, skills 2, super_abilities 22, notable_npcs 18, creatures 2

Slug `skraypers`. Cached 2026-12-01 from `Rifts- Dimension Book 4 Skraypers.pdf`, 161 PDF pages, **scan (no text layer)**, OCR at 300 dpi, psm 3.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this line.*

## Page offset

`page_offset: 0` in `scripts/books.json` — cache page = printed folio, so printed folio F is `pF.txt` and `read-columns.py F F`. Three independent readings agree: `ocr-book.py` measured +0, the printed contents place the Tarlok Warrior R.C.C. on printed 12 and it is `p012`, and the last folio (159) is `p159`. The cache holds p001-p161; p160-p161 are back matter after the last folio. The copyright line on printed 159 gives 1998.

The probe read 0 characters on all 20 sampled pages (SCAN). Page numbering in the contents is OCR-mangled in places (a "20" for 30, a "4]" for 41, `516`-style folios): read folios off the page, not off the contents' digits. Contents line spacing is noisy; names in it are fuzzy (see *Classes*).

Written at the survey (2026-12-01): no page had been rendered yet. Every import since read its numbers off renders of its own pages (see the *Ledger*), so the scan's OCR damage was met page by page rather than through the manifest's `welded_pages` / `corrupt_pages` / `substituted_digits` keys. A scan is OCR'd by Tesseract, so the glyph-dropped text-layer fault (BOOK-INGEST-QUEUE F79) does not apply.

## The book's authority tables

| page | table | states |
|---|---|---|
| **4-5** | Contents | every section and its first page. The only index: the book has none of the spell/power master indexes other books carry |
| **160** | Experience tables (back matter, after the last folio) | the XP ladders the classes use, the Tarlok classes' among them; not printed 12, and not only per villain. Read off renders of 160 by the Tarlok import |
| **19** | the Tarbull's note pointing at the Tarlok Warrior table | Tarbull shares the Tarlok Warrior XP ladder |
| **133-136** | *More Powers & Options*, *General Conversion Notes* | how Heroes Unlimited powers and S.D.C. convert to Rifts M.D.C.; the rules the super-ability rows depend on |
| **137-149+** | Super Abilities: Descriptions for Rifts | the book's own power list, minor then major, by category |

There is no second index to cross-check against, so the contents is the only authority for *which entries exist*, and the stat blocks themselves are the only authority for numbers. Printed once means transcribed, not reconciled.

## Inventory

Counted by structure over the 161 cached pages. Stat-block label scan (`Attribute Requirements`, `Standard Equipment`, `O.C.C./R.C.C. Skills`, `Skills:`) hits 84 times across 44 pages: p016-p063 (the Charizolon and Tarlok races), p076-p090, p092-p109 (the Scythe, Power Brigade and Control), p114-p115. That is a scan of labels, not of rows.

| section | printed pages | what is there |
|---|---|---|
| Front matter, introduction | 1-8 | credits, contents (4-5), the author's foreword |
| The Tarlok Invaders | 9-27 | Tarlok history, the military hierarchy, and five R.C.C.s (Tarlok Warrior, Tarbull, Shertar, Teklok Cyborg, Dreadlor/Dreadmaster) |
| The Charizolon Planetary System | 28-54 | the sun, planets, and the planet races: Glinerach, Nazeer, Cyden, Seleniak, Lashreg, Ghrilt, Klied, Nikari and others listed without an R.C.C. heading in the contents |
| Beyond Charizolon | 55-64 | Bihaze, Rithe, Tandori and the Tandori Assassin (printed again at the back, see below) |
| The Story of Seeron | 65-68 | the world's history and the cities; no playable entry |
| Skraypers, the Seeron people | 69-77 | the people and the survival sections; young heroes, norms, bio-freaks, ruffnecks, the indigenous people |
| Bio-Freak R.C.C. | 78-83 | one R.C.C. (heading at 80) |
| Bad guys | 84-107 | the Scythe Organization, Three Eyes Klynt, Pytr Piper, Booma, the Dark Quorn, Fightstik, Shok, the Power Brigade (Hammerjack, Nightwitch, Skullknocker, Six-Barrel), Control Agent O.C.C. (106) |
| Good guys | 108-116 | Freedom Fighter O.C.C. (108), Elite Freedom Fighter O.C.C. (109), Skraypers of Note (Victor, Nebular, Dragon Eye, Spike Tail, Truk), 110-116 |
| Weapons & Technology | 117-126 | guns (120), the Loksuit power armor (121), the Seeron urban assault car (123), the aerial road slider and the Tarlok Annihilator (124), the Tarlok Kill Ship (125) |
| The Rifts Connection | 127-135 | Phase World, the Three Galaxies, True Atlanteans, the Splugorth, the Heroes Unlimited connection, the Earth connection |
| Super Abilities for Rifts | 136-149+ | conversion notes, minor and major ability lists, ending at the back of the book; the contents' page numbers for the later entries are lost to OCR and need a look |

Checked at the close-out (2026-12-03), by scanning all 161 cached pages: **spells 0 and psionic powers 0**. Every `P.P.E.` and `I.S.P.` label sits inside a class or NPC stat block (printed 19-115), and every `Range:` / `Duration:` / `Saving Throw:` label outside 137-158 sits inside a class, NPC or vehicle entry; printed 133 states the Charizolon System knows no magic. Skills (2), creatures (2) and vehicles (6) were counted by their imports (see the *Ledger*).

## Classes

### Candidate playable entries (pass 1, from headings read in the cache) — pages as shown

| entry | heading found at | notes |
|---|---|---|
| Tarlok Warrior R.C.C. | 12 | XP ladder printed on 160, not here; Tarbull cites it (19). Imported 2026-12-02 |
| Tarbull R.C.C. | 17-18 | "Infantry Elite" |
| Shertar R.C.C. | 20 | |
| Teklok Cyborg R.C.C. | 21 | |
| Dreadlor R.C.C. | 23 | imported 2026-12-02 |
| Dreadmaster R.C.C. | 26 | headed on printed 26 (the pass-1 scan missed the heading); imported 2026-12-02 |
| Nazeer R.C.C. | 33 | |
| Klied R.C.C. | 50 | the contents name for this one is fuzzy; read it off the page |
| Nikari R.C.C. | 52 | the contents' "Wiar" line may be this entry; resolve by render |
| Bihaze R.C.C. | 58 | contents spell it Blhaze |
| Tandori R.C.C. | 62 | an assassin variant is headed at p160 (back matter), outside the folio range |
| Bio-Freak R.C.C. | 80 | |
| Control Agent O.C.C. | 106 | the heading reads "Agent O.C.C."; the contents say Typical Control Agent |
| Freedom Fighter O.C.C. | 108 | |
| Elite Freedom Fighter O.C.C. | 109 | |

Also named in the contents with R.C.C. headings not yet found by the scan: Glinerach (30), Cyden (38), Seleniak (41), Lashreg (43), Ghrilt (46), Rithe (59). The scan's miss is more likely OCR-mangled headings than missing classes. **Resolve every one of these by rendering the page**, because the contents is not authoritative about which entries are *playable* (the book may mark villain and NPC entries as non-player).

### Collisions

- `freedom-fighter` already exists, published, from Rifts Dimension Book 2: Phase World p.83-84. The Skraypers Freedom Fighter O.C.C. is a different class and needs a different id (for example `freedom-fighter-skraypers`).
- Names that sit next to unrelated catalog rows (Tandori vs Ranger, Cyden vs Coyle) were checked: the distances are not matches.

### NPC-only / not yet decided

The villains and the "of Note" characters (the Scythe, the Power Brigade, Victor, Nebular, Dragon Eye, Spike Tail, Truk and the like) are named NPCs. They go to the Codex's Notable NPCs through `node scripts/bestiary-sql.mjs`, not to `imported_classes`. The book's own statement of which entries are player characters must be read before any is dropped.

## Catalog diff

Run against **production** (`--remote`), `imported_classes`, 839 rows, 22 pass-1 names: `node scripts/catalog-diff.mjs --remote --table imported_classes --entries .cache/books/skraypers/classes-pass1.json` returns **matched 1, missing 21**.

- The one match is `Freedom Fighter`, and it is a **false match**: it is Phase World's row (see *Collisions*), not this book's.
- Of the 21 missing, every nearest-neighbour suggestion was checked by eye and none is the same class. These are all genuinely absent. "Tandori" vs "Ranger", "Klied" vs "Alien (Phase World race builder)" and the rest are vocabulary coincidences at distance 2-6, not merges.
- The names themselves are not final: they come from OCR'd headings (`Bihaze` or `Blhaze`, `Klied`, `Nikari`). The diff entries file is a pass-1 list in `.cache/books/skraypers/classes-pass1.json`, which is gitignored.

Not run yet: skills, spells, psionics, gear and creatures (no stat-block scans or entries exist yet).

## Extraction plan (proposed; nothing is spent until this is agreed)

Phase 4 costs money; everything above was free.

1. **Classes** from printed 12-27 (Tarlok), 30-64 (Charizolon, Beyond), 78-83 (Bio-Freak), 106-109 (Control, Freedom Fighters) — one `book-extract-worker` slice per section, each carrying the page range and one page past each edge. Render each class's page to read the numbers.
2. **Super abilities, printed 136-149+.** This is the open schema question: Heroes Unlimited reached the catalog on the plan in `BOOK-INGEST-QUEUE.md` (D3, a `super_abilities` table with a minor/major tier). If that table has shipped, these rows are data; if it has not, they are findings for `BOOK-INGEST-AUDIT.md`, not a reason to stop.
3. **Notable NPCs** from 84-116 through `bestiary-sql.mjs`.
4. **Vehicles and weapons** from 117-126 through `vessel-sql.mjs` and `rows-sql.mjs`: the Loksuit, the urban assault car, the road slider, the Annihilator and the Kill Ship.
5. **Reconcile** every batch with `book-reconcile` before a data script is written.

Agreed: Nate, 2026-12-02, a full import for players and the GM (the options not taken were player content only, and classes only); lore and adventure material is out of scope. That answered the three open questions the survey carried: every race and occupation with a stat block went in as a class, the super abilities went in (the `super_abilities` table had shipped), and the Tarlok ships, the Loksuit and the Seeron vehicles went in as vehicles.

## Deliberate omissions

Every row the book prints that the catalog does not hold, and why:

- **Lore and adventure material**, by Nate's ruling: Tarlok history (printed 9-10), the Story of Seeron (65-68), the survival and people sections (69-77) where they carry no stat block, and the Rifts Connection (127-135).
- **The Rifts Connection, printed 127-135**: read off the cache and off renders of all nine pages on 2026-12-03. It is setting prose and art (Phase World, the Three Galaxies, True Atlanteans, the Splugorth, the Heroes Unlimited and Earth connections, the conversion advice on 133, the Megaversal Perspective essay on 133-135). No stat block, so nothing to import under the row's rule.
- **Horror Factor** (minor super-ability list): printed without a description.
- **The 21 asterisked major super abilities**: the book points them at Heroes Unlimited and does not describe them, so there is nothing of this book's to import for them.
- **W.P. Axe**: the catalog already held it when the weapons went in (`pal/data/skraypers-gear-vehicles`).
- **The Tandori Assassin R.C.C. column on printed 160** is not a separate class: it is the XP ladder the `tandori-agent` takes.

Nothing outside the schema was dropped, so no `BOOK-INGEST-AUDIT.md` finding was filed for this book.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-01 | `pal/data/skraypers-survey` | cache built (161 pp, SCAN, OCR 300 dpi), `skraypers` registered in `books.json` at offset 0, survey written (pass 1). No data applied. |
| 2026-12-02 | `pal/data/skraypers-supers` | `~406-skraypers-super-abilities.sql`: Super Abilities for Rifts, printed 136-158. 78 described abilities read; `catalog-diff --remote --table super_abilities` matched 53 and missed 25, of which three were false gaps (Underwater Abilities, Energy Weapon Extensions, Shapechange). 22 new rows inserted (5 minor, 17 major, system NULL); this book's Rifts values written to `variant_note` on 33 existing rows, no existing value overwritten. Every low-confidence digit line on 137-158 rendered and read (126 lines). Horror Factor (minor list) has no description and is not imported; the 21 asterisked major abilities point at Heroes Unlimited and are not described here. |
| 2026-12-02 | `pal/data/skraypers-gear-vehicles` | `~407-skraypers-skills-and-weapons.sql`: 2 skills (Tarlok History p.19, Genetic Engineering p.21) and 20 weapons (Tarlok melee and energy weapons 117-120, Seeronian guns 121-122). `~408-skraypers-vehicles.sql`: 5 machines (Loksuit power armor 121, Seeron urban assault car 123, aerial road slider 124, Tarlok Annihilator and Killship 124-126) with 40 locations and 10 weapon entries. Every slug and skill name was absent from production before the apply. Tarlok Martial Arts (printed 16) is left with the Tarlok classes; W.P. Axe was already in the catalog. |
| 2026-12-02 | `pal/data/skraypers-tarlok` | six class scripts, printed 9-27: `tarlok-warrior` (11-17, with Tarlok Martial Arts from 16), `tarbull`, `shertar`, `teklok-cyborg`, `dreadlor` and `dreadmaster` (headed on 26). Numbers checked against renders of their pages and of the XP tables on printed 160. The five Tarlok classes that convert S.D.C. to M.D.C. join regression's `mdc_from_hp_sdc` pin (F62). |
| 2026-12-03 | `pal/data/skraypers-charizolon` | nine class scripts, printed 28-54: `glinerach`, `nazeer`, `cyden`, `seleniak`, `lashreg`, `lashreg-warrior` (printed 45, the Lashreg's own training, so it joins regression's race-own-training list), `shrilt`, `klied` and `nikari`, each from `class-check --remote --emit-script` with no stubs. `~410-skraypers-creatures.sql`: the Chyknz Worm and the Belangial through `bestiary-sql`. Nikari's two languages of choice and the Shrilt's third language are Language: Other picks and the Shrilt's Seeronian a fixed named tongue (F34). Glinerach, Nazeer, Cyden, Lashreg and Nikari join the F62 pin; the Klied, Seleniak and Shrilt are printed as not Mega-Damage creatures. |
| 2026-12-03 | `pal/data/skraypers-seeron` | eight class scripts, printed 55-84: `blhaze`, `rithe` (its O.C.C. Related and Secondary skills halved, so it joins regression's `pairing_counts` pin), `tandori`, `tandori-agent` (printed 63, the Tandori's own training, so it joins the race-own-training list), `seeron-human`, `seerman`, `talus` and `bio-freak`, each from `class-check --remote --emit-script` with no stubs. `~411-skraypers-tandori-body-armor.sql`: the Serpent's Tongue EVA body armor (63-64) through `rows-sql`; `~412-skraypers-tandori-power-armor.sql`: the Serpent power armor (64-65) with 5 locations and 2 weapons through `vessel-sql`, both checked against a render. The Blhaze and Rithe join the F62 pin; the Tandori is printed as not a Mega-Damage creature. |
| 2026-12-03 | `pal/data/skraypers-npcs` | three class scripts, printed 106-110: `control-agent`, `freedom-fighter-skraypers` (Phase World holds `freedom-fighter`) and `elite-freedom-fighter`, each from `class-check --remote --emit-script` with no stubs and on the Average XP ladder, since printed 160 has no column for them. `~413-skraypers-npcs.sql`: 18 Notable NPCs through `bestiary-sql`, printed 84-116 (the Burning Scythe, Three Eyes Klynt, Pytr Piper, Booma, DangerDespair, Dark Quorn, Fightstik, Shok, the Slinger, Hammerjack, Nightwitch, Skullknocker, Six-Barrel, Victor, Nebular, Dragon Eye, Spike Tail, Truk), every number read off a render; M.D.C. is printed Hit Points plus S.D.C. where the book makes the being M.D.C. The contents' OCR read Shok (printed 97) as "Chakes"; a render of printed 4 says Shok. |

| 2026-12-03 | `pal/docs/skraypers-closeout` | close-out: printed 127-135 read off the cache and off renders, no stat block found; a spell and psionic-power scan of all 161 pages found none outside class and NPC stat blocks; *Deliberate omissions* written; Status `imported`. No data applied. |

### What remains

From `node scripts/source-coverage.mjs --remote`, 2026-12-03:

```
caches:       53 of 55 registered books present
  skraypers           97 / 0
```

97 traceable rows and none untraceable, matching the *Rows citing this book* line. The `BACKLOG` block counts stubs across the whole catalog, not per book (13 gear, 6 skill, 57 spell, 3 psionic); none of the 13 gear stubs cites this book (`q.mjs --remote`, `source_book LIKE '%Skraypers%' AND description LIKE '%STUB%'` returns no row). Nothing is left to import from this book.
