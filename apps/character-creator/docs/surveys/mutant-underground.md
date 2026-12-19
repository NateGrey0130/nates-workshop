# Mutant Underground — survey

**Status:** `imported` — all 22 named characters shipped as notable NPCs (T-Luv, DC, Savage, Hunt, Amador, Lone Shark, Ballista, The Bard, Rampage, Minion, Frostbite, Foresight, Nevermind, Arista, Kenny, Ossie, Skyscraper, Grenadier Ghost, The Spook, Knightfall, Warhawk, Old Beth); the book's three power write-ups are already held from Powers Unlimited One, and its five random mutation tables have no table to go to. What was left and why is under *Import closed*. (2026-12-19)

**Rows citing this book:** notable_npcs 22

Slug `mutant-underground`. Cached 2026-12-18 from
`HU - Mutant Underground - PAL520P.pdf`, 104 PDF pages, **text layer**.
Copyright 2003 (copyright page, cache p003), Cat. No. 520 (back cover, cache
p104). The copyright page prints PDF Edition November 2017 and carries no
printing line, so the print run this PDF was made from is not stated. The
title page (cache p004) prints Mutant Underground, a sourcebook for Heroes
Unlimited; the copyright page calls it the Mutant Underground Adventure
Sourcebook for Heroes Unlimited, 2nd Edition. Written by Kevin Siembieda,
based on concepts and characters by Mike (Michael) Wilson, with additional
text by Alex Marciniszyn, Julius Rosenstein and Steve Sheiring.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Edition, and what it means here

This is a **Heroes Unlimited 2nd Edition** book, by its cover (cache p001),
its warning page (p002), its copyright page (p003) and every rules pointer in
it: over 30 page references, all to HU2 pages (insanity tables at 28-32,
Secret Operative at 216, minor abilities at 228-237, major abilities at
240-293). The catalog's core is the 1987 **Revised first edition**
(`heroes-unlimited-core`), the same split the three Powers Unlimited books
have (D0 in `heroes-unlimited-core.md`).

What that means for this book, measured:

- **The character blocks are self-contained.** Each prints its own
  attributes, Hit Points, S.D.C., attacks, bonuses and skills with
  percentages, so a notable NPC row does not need the HU2 core to be read.
- **They name HU2 abilities the catalog partly lacks.** 44 super-ability
  names the book uses (in character blocks and the A.1 table) were diffed
  against production: 36 held, 8 not (Control Kinetic Energy, Adapt to
  Environment, Underwater Abilities, Control Insects and Arachnids, Multiple
  Lives, Horror Factor, Multiple Limbs, and Shapechange, whose nearest row is
  Shape Change at distance 1 and is probably the same ability; not opened).
  The misses are HU2 core abilities, not this book's, and this book does not
  describe them.
- **The random tables are not portable as written.** They resolve to HU2
  page numbers and to the HU2 Mutant and Experiment creation steps.
- The book also leans on After the Bomb for mutant animals (printed 25) and
  names Aliens Unlimited, Villains Unlimited, Century Station and Gramercy
  Island; none of those is needed to read a block here.

## Page offset

The slug is registered in `scripts/books.json` in this same PR, with
`page_offset: 1` and `printed_pages: 95`. Printed folio F is cache
`p<F+1>.txt` and `read-columns.py <F+1>`.

Checked by reading the printed folio off renders of cache p003, p020, p048,
p069 and p096 (printed 2, 19, 47, 68, 95) and off the folio line in the cache
text of every text page from p002 to p097 (printed 1 to 96). One constant
offset; no exception region. Folios 10 to 19 are in the text layer with a
space between the digits, so a bare-number search misses them.

- **`printed_pages` is 95, not the manifest's 96.** Printed 95 (cache p096,
  Old Beth) is the last page of content. Printed 96 (cache p097) is a
  numbered house ad. The manifest's 96 is the last folio, not the last
  content page; the registry outranks it, as it does for Powers Unlimited
  One and Two.
- Cache p001 is the cover. Cache p098 to p103 are unnumbered ads and an
  order form, p104 the back cover: seven unnumbered pages after the last
  folio, which is where 104 PDF pages against 96 folios comes from.
- Cache p007 and p079 (printed 6 and 78) are full-page art, one image and no
  text at all.
- Welded pages: cache p001, p003, p098, p100, p101. None is a content page
  (cover, copyright page, ads).
- Glyph-corrupt: cache p097 (2), the house ad. No content page.
- **`substituted_digits` reports nothing, and the layer is still wrong about
  numbers, in the other direction.** It writes the D of a dice expression as
  a zero or a capital O (2D6 is in the cache as `206`, 1D4+2 as `1 0 4+2`,
  4D6 as `40 6`), puts spaces inside numbers (`1 0 0` for 100, `20 0 0` for
  2000), writes I.Q. as `La.` or `1.0.`, and in places a B for an 8 (Luvon's
  attributes, cache p042). The detector looks for a letter
  in a digit slot; this is a digit in a letter slot. The ink is clean on
  every render looked at, so **read every number in a stat block off a
  render**, not the cache.
- The first line of the freak table is in the cache as `01 -46%`; the next
  entry starts at 07, so it is 01-06. Not read on a render.

## The book's authority tables

| page | table | states |
|---|---|---|
| 4-5 | Contents | about 118 section titles with start pages, printed 7-95. In the cache the first column's titles and numbers pair up, but from the A.2 table onward (printed 30 on) the numbers arrive as a separate run after the titles; the pairing is still in order |
| 5 | Quick Find | 54 topic lines with start pages: the four alien characters, the three power write-ups by kind (major, minor, psionic), Amador's three devices, the MTF and recovery-team topics |
| 5 | New Random Mutation Tables | 17 lines: the five tables, ten of their sub-tables and two section headings, with start pages |

The Contents names every character section, so it is the roster the
inventory below follows. It gives the section start; the stat block (the
Real Name line) usually starts one to three pages later, after the
background text. Quick Find adds what the Contents does not: which
characters are aliens, and that the book counts exactly three power
write-ups (one major, one minor, one psionic). Start pages are printed once
in each index; Contents and Quick Find agree on every page both carry.

There is no experience table and no master table of powers or characters.
Each character block states its own level and Super Power Category.

## Inventory

Counted by structure over all 104 cached pages, not by reading prose.

| section | printed pages | what is there |
|---|---|---|
| front matter | 1-5 | warning (1), dedication and copyright (2), credits and title (3), Contents (4-5), Quick Find and the table index (5) |
| The Origin of Mutants and Superhumans, modern sources, the new morality, mutants as property, refugees, crime | 7-16 | lore, no stat blocks |
| Sources of Mutants, Trouble and Villainy | 17-18 | four groups (government agencies, foreign governments, criminals, super-villains), each with adventure hooks |
| Mutants, Freaks and Misfits | 19-25 | three percentile tables: Random Freak Powers, Looks and Defect (19-22, 17 entries, sub-tables inside some entries), Misfits and Missteps (22-23, 10 entries, two with a sub-table), Monsters (23-25, 12 entries) |
| Eugenic Animal Mutants, Genetic Mutation Tables | 25-32 | two percentile tables: A.1 Animal Traits, Features and Powers (25-30, 37 entries, 7 sub-tables) and A.2 Animal Trait Defect (30-32, 11 entries, 4 sub-tables, one of them with 7 nested feature lists) |
| Bad Guys | 33-36 | Bioforms Genetics Laboratories and its owner William Monant (33, prose only), the mutant slave trade (34), government agents (35), each with adventure hooks |
| The MTF (Mutant Task Force) | 37-43 | organisation text and S.H.O.C.K. (37-39); 1 generic agent block (39-40); 2 named agent blocks (41-43) |
| Exterminators and Hunters, Mutant Recovery Teams | 43-45 | corporate and freelance teams, bounty figures, hooks; no stat blocks |
| The Lost Company | 45-64 | team text (45-46) and 10 named blocks |
| Notable Mutants and Superhumans | 65-77 | 7 named blocks; the one new major ability write-up (68-69) |
| Mutant Underground | 79-89 | goals and operations, a five-step intake, four member types, sanctuaries, economy, factions, street gangs (the Grotesk, 85, prose only), the Underground Railroad, lists of bio-tech centres and sanctuaries (89) |
| A few notable players, Great Lakes Mutant Underground | 89-95 | 3 named blocks (Knightfall, Warhawk, Old Beth), chapter text and rumours (91-92) |
| house ad | 96 | not content |

Marker counts behind the table, by cache page: `Alignment` on 23 pages and
`Disposition` on 23, the same pages; `Real Name` on 20; `Experience Level`
on 23; `Super Power Category` on 24. That is 22 named blocks plus the
generic agent. `Range:` at the start of a line on 5 pages and `Duration:` on
3, all accounted for below. `Cost:`, `Rate of Fire`, `P.P.E.` and `M.D.C.`:
zero pages each.

### The 22 named characters (printed pages)

Section start is the Contents page; block is where the Real Name or
Alignment line through the equipment lines fall.

| character | real name | section | block | category as printed | level |
|---|---|---|---|---|---|
| Trevor Luvon | the same; code name T-Luv | 41 | 41-42 | Latent Physical Psychic | 7 |
| Dale Cobb | the same; code name DC | 42 | 42-43 | Mutant, latent psychic sensitive | 7 |
| Savage | William Foxworthy | 47 | 47-48 | Mutant | 8 |
| Hunt | John Blacktree | 48 | 48-50 | Mutant | 7 |
| Amador | none on Earth | 50 | 51-52 | Alien with super abilities | 5 |
| Lone Shark | unknown | 52 | 53-54 | Mutant | 5 |
| Ballista | Alexei Dragonov | 54 | 55-56 | Mutant Experiment | 7 |
| The Bard | Ed Matthews | 56 | 58 | Mutant | 7 |
| Rampage | Russ Stone | 58 | 59-60 | Mutant | 7 |
| Minion | Sigfried Schmidt | 60 | 61 | Experiment | 6 |
| Frostbite | Yuga Icca | 62 | 62-63 | Alien | 7 |
| Foresight | Freefar Harmdos | 63 | 63-64 | Alien | 4 |
| Nevermind | Peter York | 65 | 65-66 | Latent Psionic | 3 |
| Arista | Judy Gorman | 67 | 68 | Mutant | 4 |
| Kenny | Kenny | 69 | 69-70 | Mutant Animal (goose) | 5 |
| Ossie | Ossie | 70 | 70-71 | Mutant Animal (horse) | 4 |
| Skyscraper | Skwol Ukan | 71 | 72-73 | Alien | 5 |
| Grenadier Ghost | Richard Nathan Grenadier | 73 | 74-75 | Experiment: Super Soldier | 8 |
| The Spook | Anthony Gregory Robinson | 75 | 75-77 | Experiment | 4 |
| Knightfall | Alan Westerman | 90 | 90-91 | Mutant | 7 |
| Warhawk | Devon Carboneaux | 91 | 93-94 | Mutant | 8 |
| Old Beth | Elizabeth Pearson | 95 | 95 | Mutant | 13 |

Levels and categories are from the cache text; Savage, Arista and Old Beth
were also read on a render and agree. The Contents tags each Lost Company
member and notable mutant as hunter, villain, hero, vigilante or anti-hero.
The back cover's count of characters is two dozen; the structure count is
22 named plus the generic agent.

The generic block is **Human MTF Agents** (39-40): alignment as a percentage
spread, minimum attributes, average Hit Points and level as ranges, and a
skill recipe built on the HU2 Secret Operative. It is a creation recipe, not
a character.

### Organisations (no stat blocks)

Bioforms Genetics Laboratories (33), the mutant slave trade (34), the Mutant
Task Force and S.H.O.C.K. (37), corporate and freelance Mutant Recovery
Teams (43-44), the Lost Company (45), the Mutant Underground and its member
types and factions (79-88), the Grotesk and other street gangs (85), the
Great Lakes Mutant Underground (91). All prose.

### Power write-ups: 3, and all three are reprinted later

| power | kind | printed page | belongs to |
|---|---|---|---|
| Danger Sense | minor super ability | 48 | Savage |
| Precognition | psionic, Sensitive, with Range, Duration and I.S.P. lines | 50 | Hunt |
| Matter Expulsion: Crystal | major super ability, three numbered sub-powers | 68-69 | Arista |

The Quick Find lists exactly these three. Arista's own block calls her power
Energy Expulsion: Crystal; the heading and both indexes say Matter Expulsion:
Crystal. Three characters carry a one-off variant of an existing ability
inside their block and not as a write-up: Rampage (Natural Combat Ability
with a berserk state), Hunt and Lone Shark (Lycanthropy, tiger and shark
forms).

### Personal equipment: 5 items, none priced

Amador's Force Knife, Laser Pen and Laser Pistol (51) and Image Inducer
(52), each a short paragraph inside his block with damage, payload or range;
the MTF's FA-70 body armour, one line repeated in three blocks (40, 42, 43);
Warhawk's gimmick weapons (94), described against standard grenades. No item
has a cost line and none sits in an equipment section.

### Zero of these, and how that was checked

- **Power categories and creation rules: 0 new.** No section is laid out as
  creation steps; every `Super Power Category` hit is a character's own
  line. The five tables add options to the HU2 Mutant and Experiment
  categories and define none.
- **Spells: 0.** `P.P.E.` on zero pages; the one `Spell` hit (cache p021) is
  a table entry naming an existing ability.
- **Skills: 0.** No skill-definition section; the MTF block lists existing
  skills with bonuses.
- **Priced gear and weapons: 0.** `Cost:` and `Rate of Fire` on zero pages.
- **Vehicles and robots: 0.** No block; every `Vehicle` line is a
  character's preference in a sentence.
- **Creatures: 0.** `Horror Factor` hits are all inside character blocks or
  table entries.
- **Experience tables: 0.**

## Classes

None. Heroes Unlimited has no O.C.C. or R.C.C., and this book adds no power
category. Production holds the Revised core's categories as published
classes (Aliens, Experiments, Mutants and the rest); the characters here
fall under Mutants, Experiments, Aliens and Psionics as those are named
there. Mutant Animal (Kenny, Ossie) is built with After the Bomb rules
(printed 25 and 69) and has no category row of its own; not checked whether
the Revised core's Mutants category covers animals.

## Catalog diff

Run against **production** (`--remote`), 2026-12-18. No row in
`super_abilities`, `psionic_powers`, `gear`, `notable_npcs`, `creatures`,
`vehicles`, `spells` or `skills` has a `source_book` containing Mutant
Underground, and no class markdown names it (`q.mjs --remote`, nine counts,
all 0). Entries files are in the session scratchpad, not the repo.

### notable_npcs (1209 rows): 22 new, 0 held

`node scripts/catalog-diff.mjs --remote --table notable_npcs --entries npcs.json`
returns **matched 0, missing 23** for 23 entered names (the 22 characters and
the generic agent). Every nearest row is at distance 2 or more and is an
unrelated character (Hunt against Gunth, Arista against Lista, Kenny against
Bennu, Old Beth against Old West). No false gap. The five Heroes Unlimited
NPCs held today all cite Revised Heroes Unlimited p.233-237.

### super_abilities (491 rows): 0 new, 2 held

`--table super_abilities --entries super.json` returns **matched 2, missing
0**:

| the book prints | the catalog holds | verdict |
|---|---|---|
| Danger Sense (48) | Danger Sense, id 86, minor, Powers Unlimited One p.19 | held |
| Matter Expulsion: Crystal (68-69) | Matter Expulsion: Crystal, id 223, major, Powers Unlimited One p.77 | held |

Powers Unlimited One is the later book of the two (both 2003; this book's
last table entry already points readers to it), so the held rows are the
later printing. Whether the two printings agree was not compared. Alter
Physical Structure: Crystal (id 197) is a different ability.

### psionic_powers (222 rows): 0 new, 1 held

`--table psionic_powers --entries psi.json` returns **matched 1**:
Precognition, id 184, Sensitive, 8 I.S.P., Powers Unlimited One p.92-93.
This book prints Sensitive and 8 I.S.P. as well (cache p051, text).

### The two printings compared, batch 1

Read off renders of printed 48 and 50 against the held rows, 2026-12-18
(ruling 3). Facts for a later ruling; no `variant_note` was written.

| power | this book | held row | figures that differ |
|---|---|---|---|
| Danger Sense (48) | minor, Savage's block | id 86, Powers Unlimited One p.19 | initiative: this book +2, held row +1; dodge: this book +6, held row +2. The +1D4 to M.E., +1 to parry and no surprise attacks agree |
| Precognition (50) | psionic, Hunt's block | id 184, Powers Unlimited One p.92-93 | none: Range Self, Duration 2 melee rounds, 8 I.S.P., Sensitive agree |

### The two printings compared, batch 3

Read off renders of printed 68-69 against the held row (production,
2026-12-18), ruling 3. No `variant_note` was written.

| power | this book | held row | figures that differ |
|---|---|---|---|
| Matter Expulsion: Crystal (68-69) | major, Arista's block | id 223, Powers Unlimited One p.77 | none: the armor (A.R. 15, a third of light and laser damage, +10 P.S./P.P./P.E., +40 Spd, +10 Hit Points, +120 S.D.C., +3 strike/parry/dodge, +4 damage), the blast (20 ft +5 ft per level, 1D6 per level, fades after 30 minutes), the encasements (A.R. 15/14/12 by time taken, 20 S.D.C. +10 per level, touch or 6 ft per level, suffocation in 1D6+3 minutes, 30 minutes per level) agree |

What this printing has that the held row does not: Arista's current figures
in parentheses, and a Game Design Note for Matter Expulsion: Stone (69).
Inside this book, Arista's block prints P.E. 21 and 30 with the armor on,
one less than the write-up's +10.

### gear (5966 rows): 5 named, 0 held, 0 planned

`--table gear --entries gear.json` returns **matched 0, missing 5**. The
nearest rows are unrelated (Laser Pistol against TW Laser Pistol, Force
Knife against Bone Knife). None is planned as a row: see the plan.

### Not diffed

spells, skills, vehicles, creatures: the book defines none. The psionic
powers the characters list by name (Luvon, Cobb, Hunt, Foresight, Nevermind)
were not diffed.

## Extraction plan

Phase 4 costs money; everything above was free. One batch is one PR, each
through `node scripts/bestiary-sql.mjs` into `notable_npcs`.

1. **MTF agents and the Lost Company, first half: 6 NPCs.** Trevor Luvon,
   Dale Cobb, Savage, Hunt, Amador, Lone Shark; printed 41-54. Amador's four
   devices and the FA-70 armour go in the weapons-and-equipment text.
2. **The Lost Company, second half: 6 NPCs.** Ballista, The Bard, Rampage,
   Minion, Frostbite, Foresight; printed 54-64.
3. **Notable mutants: 7 NPCs.** Nevermind, Arista, Kenny, Ossie, Skyscraper,
   Grenadier Ghost, The Spook; printed 65-77.
4. **The Underground's players: 3 NPCs.** Knightfall, Warhawk, Old Beth;
   printed 90-95.

Every batch reads its numbers off a render (see *Page offset*: the layer
writes dice and spaced digits wrongly on every stat page). Batch 1 also
compares Danger Sense and Precognition, and batch 3 Matter Expulsion:
Crystal, against the held Powers Unlimited One rows and reports any
difference (ruling 3).

What is deliberately left, with the reason for each:

- Lore, history, the morality and property chapters (7-18) - lore.
- The five random tables and their sub-tables (19-32) - no table in the
  schema holds a random table, and they resolve to HU2 pages.
- The 19 animal traits A.1 defines itself (Ambidextrous, Antlers or Horns,
  Claws, Digging and Tunneling, Extra Intelligence, Gills, Great Physical
  Strength, Heightened Senses, Hold Breath, Internal Compass, Legs and Feet
  Made for Running, Leaping, Natural Body Armor, Predator Burst, Prehensile
  Limb, Righting Reflex, Teeth Weapons, Winged Flight, Winged Gliding) -
  table results with no Range or Duration block, not super abilities
  (ruling 4). The other 18 entries point to HU2 abilities.
- Human MTF Agents (39-40) - a creation recipe with ranges, not a character
  (ruling 2).
- The three power write-ups - held from Powers Unlimited One.
- Amador's devices, the FA-70 armour, Warhawk's gimmicks - unpriced, owned
  by one character or one agency, described inside a block; they ride in
  the NPC row.
- Organisations, factions, gangs, the bio-tech and sanctuary lists (33-46,
  79-92) - prose with no stat block.
- William Monant (33) and the Grotesk (85) - named, no stat block.

## Rulings this import needs from Nate

1. **Import an HU2 book's characters at all.** Recommended: yes, the 22
   NPCs. The blocks are self-contained, and D0 already took the HU2-era
   Powers Unlimited One and Three. Not taken: excluding the book as Powers
   Unlimited Two was, which would fit only if the import were the tables.
2. **Human MTF Agents.** Recommended: leave it. Not taken: a 23rd row with
   ranges and percentages in place of figures.
3. **The three reprinted powers.** Recommended: keep the Powers Unlimited
   One rows as they are, add no row, and record a `variant_note` only where
   a batch finds the two printings differ. Not taken: re-citing the rows to
   this book as the first printing.
4. **The 19 animal traits defined in A.1.** Recommended: not rows; Kenny and
   Ossie carry the ones they have in their own row's text. Not taken: 19
   `super_abilities` rows with a NULL tier.
5. **`printed_pages` 95 or 96.** Recommended: 95, the last content page,
   as for Powers Unlimited One and Two. Not taken: 96, the last folio (an
   ad), which is what the manifest measured.
6. **Row names.** Recommended: the code name as the row name (Savage, Hunt,
   The Bard) with the real name in its own column. Several are common words
   (Hunt, Minion, Rampage, Foresight, Frostbite); none collides with a held
   row today. Not taken: real names as row names.

## What the schema may not express

Candidates for `BOOK-INGEST-AUDIT.md`; none filed.

- A random percentile table with nested sub-tables (19-32) has no table.
- A generic block stated as ranges and a percentage spread of alignments
  (Human MTF Agents) fits `notable_npcs` only as text.
- Two-state figures (Savage's S.D.C. by day and night; Arista's attributes,
  Hit Points and S.D.C. with her power on and off; Hunt's and Lone Shark's
  second forms) need the figure columns to take text. Not checked whether
  they do.
- A character's Super Power Category is printed per block; `notable_npcs`
  has `occ` and `race` columns and no category column. Not checked how the
  five held Heroes Unlimited NPCs record theirs.

## Not verified

- No stat figure was transcribed. Three blocks were read on a render
  (Savage 47, Arista 68, Old Beth 95); the rest of the roster table is from
  the cache text.
- Block end pages are where the next heading falls in the cache.
- Table entry counts are from `read-columns.py` output for cache p020-p033,
  not from a render of every page. The first freak-table range was not read
  on a render.
- The Contents and Quick Find line counts are counts of cache lines.
- Whether this book's three power write-ups match the Powers Unlimited One
  text was compared figure by figure only (batches 1 and 3), not word by word.
- Shapechange against the held Shape Change, and the other seven HU2
  abilities the diff reports missing, were not opened in production.
- The print run behind the PDF is not stated in the book.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-18 | `pal/docs/aliens-unlimited-and-two-more-surveys` | cache built (104 pp, text layer), registered in books.json, survey written |
| 2026-12-18 | `pal/data/mutant-underground-mtf-savage-hunt` | `~623-mutant-underground-mtf-lost-company.sql`: 4 notable NPCs (T-Luv, DC, Savage, Hunt; printed 41-43, 47-50) and their 14 `stat_attacks`, every figure off a render; notable_npcs 1209 to 1213 in production. Applied `--remote` before the merge. Savage's night state and Hunt's were-form ride in `bonuses_note` |
| 2026-12-18 | `pal/data/mutant-underground-lost-company-a` | `~624-mutant-underground-lost-company-a.sql`: 4 notable NPCs (Amador, Lone Shark, Ballista, The Bard; printed 50-58) and their 17 `stat_attacks`, every figure off a render; none held by production (`catalog-diff --remote`: 4 missing). Applied `--remote` before the merge. Lone Shark's were-form rides in `bonuses_note`; Amador's four devices ride in his equipment text and attacks, not gear rows. No app gap filed |
| 2026-12-18 | `pal/data/mutant-underground-lost-company-b` | `~625-mutant-underground-lost-company-b.sql`: 4 notable NPCs (Rampage, Minion, Frostbite, Foresight; printed 58-64) and their 7 `stat_attacks`, every figure off a render; none held by production (`catalog-diff --remote`: 4 missing). Applied `--remote` before the merge; notable_npcs 1221 in production after it. Rampage's berserk state and Frostbite's ice form ride in `bonuses_note`. No app gap filed |
| 2026-12-19 | `pal/data/mutant-underground-notable-a` | `~626-mutant-underground-notable-a.sql`: 4 notable NPCs (Nevermind, Arista, Kenny, Ossie; printed 65-71) and their 5 `stat_attacks`, every figure off a render; none held by production (`catalog-diff --remote` 2026-12-18: 6 missing over four code names and two real names). Applied `--remote` before the merge. Arista's crystal armor state rides in `bonuses_note`; Kenny's and Ossie's After the Bomb animal powers and disadvantages ride in `natural_abilities`, no animal trait gets a row. Matter Expulsion: Crystal compared against the held row: no figure differs, no `variant_note`. No app gap filed |
| 2026-12-19 | `pal/data/mutant-underground-notable-b` | `~627-mutant-underground-notable-b.sql`: 3 notable NPCs (Skyscraper, Grenadier Ghost, The Spook; printed 71-77) and their 1 `stat_attacks` row (The Spook's karate kick), every figure off a render; none held by production (`catalog-diff --remote` 2026-12-19: 7 missing over three code names, Spook alone and three real names). Applied `--remote` before the merge. Skyscraper's flight bonuses, Grenadier Ghost's night-only +50 S.D.C. and Bio-Armor, and The Spook's conditional Horror Factor 14 ride in `bonuses_note`. No app gap filed |
| 2026-12-19 | `pal/data/mutant-underground-underground` | `~628-mutant-underground-underground.sql`: 3 notable NPCs (Knightfall, Warhawk, Old Beth; printed 90-95) and their 14 `stat_attacks` (Knightfall's karate kick; Warhawk's hand to hand and gimmick weapons), every figure off a render; none held by production (`catalog-diff --remote` 2026-12-19: 9 missing over three code names, three real names and their aliases). Applied `--remote` before the merge. Knightfall's and Warhawk's night-only +50 S.D.C., Warhawk's night-only Horror Factor 13, his flight bonuses and Alter Metabolism states ride in `bonuses_note`. No app gap filed. The book's last batch |

Facts from the last batch for a later ruling: Old Beth's combat bonuses and
saving throws (printed 95) are printed word for word as Warhawk's (printed
94), down to his acrobatics figures, although her Hand to Hand is Basic and
her level 13. The row stores them as printed and its note says so; whether
the book meant to reprint them was not ruled.

Facts from this batch for a later ruling: Lone Shark's block marks one set
of figures with an asterisk and explains it twice, as underwater figures at
his attributes and as were-form figures at his bonuses (printed 53-54). The
row follows the bonuses' reading and records both.

## Import closed

All four batches of the extraction plan shipped: 22 notable NPCs and their
`stat_attacks`, nothing else.

Rulings taken, on the recommendation (Nate, 2026-12-18: "create plan rows for
the books, merge when green"; every open ruling taken on its recommendation):

- Ruling 1: the 22 named characters are imported as `notable_npcs` rows
  although the book is written for the 2nd Edition. Not taken: excluding the
  book, as Powers Unlimited Two was.
- Ruling 2: Human MTF Agents is not a row. Not taken: a 23rd row of ranges.
- Ruling 3: the three reprinted powers keep their Powers Unlimited One rows;
  no row added. Not taken: re-citing them to this book. Batches 1 and 3
  compared the figures (tables above); no `variant_note` was written.
- Ruling 4: the 19 animal traits A.1 defines are not rows; Kenny and Ossie
  carry theirs in their own row's text. Not taken: 19 `super_abilities` rows.
- Ruling 5: `printed_pages` is 95. Not taken: 96.
- Ruling 6: the code name is the row name and the real name goes in
  `real_name`. Not taken: real names as row names.
- The planner's two-state rule (the survey gave none): the everyday state is
  in the figure columns and the other state (night, power on, a second form)
  is a fact in `bonuses_note`. Not taken: two rows per character. Applied to
  Savage, Hunt, Lone Shark, Rampage, Frostbite, Arista, Grenadier Ghost, The
  Spook, Knightfall and Warhawk (the ledger names each).

Not imported, with the reason in *Extraction plan*:

- the lore and morality chapters (7-18);
- the five random mutation tables and their sub-tables (19-32);
- the 19 animal traits table A.1 defines;
- Human MTF Agents (39-40), a creation recipe;
- the three power write-ups, held from Powers Unlimited One;
- the organisations, factions, gangs and the bio-tech and sanctuary lists
  (33-46, 79-92), and the Great Lakes chapter text and rumours (91-92);
- William Monant (33) and the Grotesk (85), named with no stat block;
- the house ads (96 and the unnumbered pages after it).

No app gap was filed from any batch: every two-state figure fit
`bonuses_note`, and the candidates under *What the schema may not express*
stay candidates.

### Coverage at the survey

`source-coverage.mjs --remote` (run
2026-12-18, before the registration) lists `mutant-underground` among the
caches not in the registry, so it has no per-book line until a row cites
it. That run's BACKLOG block, none of it this book's:

```
  gear stubs            13
  skill stubs            6
  spell stubs           58
  psionic stubs          3
  spell text missing     1
  psionic text missing   0
```
