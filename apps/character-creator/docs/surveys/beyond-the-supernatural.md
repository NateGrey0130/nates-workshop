# Beyond the Supernatural RPG (1st edition) — survey

**Status:** `imported` — every batch of the extraction plan is in, the last two of the nine P.C.C.s with it; what was left out on purpose is under *What remains*. A core rulebook of its own game, the `beyond-the-supernatural` `system`, surveyed 2026-12-20. (2026-12-26)

**Rows citing this book:** classes 20, skills 7, skill_system_bases 95, psionic_powers 1, spells 46, psionic_system_costs 10, named_skill_programs 17, gear 44, creatures 32

Slug `beyond-the-supernatural`. Cached 2026-12-20 from
`771633282-Palladium-Beyond-the-Supernatural.pdf`, 129 PDF pages, a **scan**
(no text layer; Tesseract, 300 dpi, psm 3). Palladium, copyright 1988, third
printing February 1990 (printed 2). **Beyond the Supernatural is its own
Palladium game**, not a Rifts or Heroes Unlimited book: contemporary horror,
its own nine psychic character classes (P.C.C.s) layered over an ordinary
human's education, a P.P.E.-purchase rule for psychic powers that no other
system in the catalog has, and one magic in which each invocation is cast as
a spell or as a ritual. Like `nightbane-core` and `splicers`, the import
question is first a *system* question. This is the **1st edition**; the bare
title is left free for a 2nd edition (see *Editions*).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

**The scan is two-up**: each landscape PDF page holds two printed pages. Cache
page N carries printed folio **2N-2 on its left half** (Tesseract tsv word
x < 1754 of 3509 px) and **2N-1 on its right half**. Printed folio F is cache
p(floor(F/2)+1).

- Cache p001 is the front cover alone; p129 holds only the character sheet
  (printed 256).
- Folios read off the tsv page foot on **116 of 129** cache pages, every one
  fitting the rule. The 13 misses are pages where the number found at the foot
  belongs to the Contents or a table, never a contrary folio.
- Spot readings: p040 reads 78 and 79; p080 reads 158 and 159; p085 reads 169
  on its right half; p128 reads 255; p129 reads 256.
- **The manifest's offset -27 and `printed_pages` 81 are meaningless**: a
  majority vote over two folios a page. The registry outranks it.

From `scripts/books.json` → `beyond-the-supernatural`: `printed_pages: 256`,
`page_offset: -127` (covers printed 255-256) plus **127
`page_offset_exceptions`**, one per pair: exception c covers printed 2c-1 and
2c with offset 1-c, which puts 2c-1 on cache p(c) and 2c on p(c+1). Checked
for every folio 1-256. **The registry expresses the cache page but cannot say
which half** a folio sits on: even folios are the left half, odd the right.
That is a gap to file (below). No re-cache is needed.

### Cache health

| measure | value | what it means |
|---|---|---|
| interleaved halves | 10 cache pages: p049, p073, p076, p085, p090, p094, p104, p111, p114, p128 | Tesseract blocks run across the gutter; the tsv geometry still splits halves cleanly at x = 1754 |
| welded across the gutter | p114 (printed 226-227, the ancient and oriental weapons tables): 49 lines | read it off a render |
| `read-columns.py` | does not apply | it needs a text layer; this cache has none |
| empty folios | 1 (inside cover), 96, 177, 182 | full-page art, render-checked |
| `I.S.P.` | about 45 of about 55 occurrences on pp.76-91 misread (`LS.P.`, `1.S.P.`, `1S.P.`, `IS.P.`, `1.8.P.`) | grep `[IL1]\.?[S8]\.?P`, not `I.S.P.` |
| misread dice (`ID4`, `ID6`, `SD6`, `lD6`, `1DO`, `2D4xlO`) | **0** across all 258 folio halves | dice read correctly; the `Id` hits are words (Idea, Identify) |
| digit misreads, render-confirmed | p.51 Understanding the Principles of Magic reads 10%, render 70% | a 7 read as 1; trust no lone percentage on a class page without a render |
| `M.D.C.` / Mega-Damage | 1 hit / 0 hits: p.241, the incendiary grenade lists 1 M.D.C. beside its S.D.C. damage | the only M.D.C. figure in the book |
| `robot` | 7 hits on 6 folios (41, 43, 121, 124, 140, 197) | house-ad and cross-reference wording and similes; no robot stat block or robot rules section |

Per-folio text for the survey was split from the tsv by word x-centre into one
file per printed folio; that undoes the interleaving.

## The book's authority tables

| page | table | states |
|---|---|---|
| **9** | attribute bonus chart | bonuses for 17-30 only; no 16 column (render-confirmed) |
| **10** | H.P. and S.D.C. | H.P. = P.E. + 1D6, +1D6 per level; S.D.C. 3D6 for a military, police, detective or athletic background, otherwise 2D6 |
| **15-16** | Life Savings, Inheritance, Automobile | percentile starting-wealth tables for every character |
| **20** | experience tables | nine ladders, one per P.C.C., levels 1-15 |
| **21-24** | insanity | the random insanity table and its five sub-tables; phobic panic, cures, alcoholism and drug addiction |
| **27** | Educational Level | 11 percentile bands, each a bonus, a program count and a secondary count |
| **28** | Available Skill Programs | 17 programs plus the automatic skills (render-checked), and the special restrictions on programs |
| **29-30** | Secondary Skill List | 48 choices in 13 groups; two of them cost two picks |
| **30-31** | Scholastic Skills Listed by Category | the category authority for every skill |
| **45-46** | hand to hand and saves | Basic, Expert, Martial Arts and Assassin tables 1-15; p.46 states every player character starts with two attacks, a non-player character one; the save against psychic attack |
| **47** | Horror Factor | the d20 save, first melee only, and the cost of failing; also I.S.P. recovery by meditation |
| **102** | An Alphabetical List of Invocations by Level | 128 invocations in 15 levels with their P.P.E. (render-checked); despite the title it is ordered by level, then alphabetically |
| **136** | energy-eruption tables | four random tables for a place of power: effect and degree of the release, length of the surge period, number of eruptions, and (optional) the interval in years between incidents |
| **190** | villain generator, end | the Evil Arcanist quick-roll tables (criminal record, financial reserves, age) end here, then the typical fanatic cultist block and the start of the random-monster tables |

**Printed once or twice.** The invocation list (p.102) and the description
headings (pp.103-127) disagree on four spells (see *Gaps to file*). The class
power price lists (pp.66, 69, 71, 73) agree by name with the alphabetical
psychic list (p.76). Ordinary People state on p.75 that they use the
Nega-Psychic ladder, which exists on p.20.

## Inventory

Counted by structure over the per-folio text, not by reading prose.

| section | printed pages | what is there |
|---|---|---|
| Character creation | 9-26 | attributes, H.P./S.D.C., occupation (14-15), money tables (15-16), alignment (16-18), award guide (19), **9 XP tables** (20), insanity (21-24), optional background tables (25-26) |
| Education and skills | 27-42 | **11 education levels**, **17 programs** + automatic skills, **48 secondary choices**, **128 described skills** in 17 categories (32-42) |
| Combat | 43-47 | hand to hand (4 styles), psychic combat, saves, Horror Factor |
| Psychic character classes | 48-75 | **9 P.C.C.s**, the Natural/Genius's **7 sub-types**, Ordinary People (optional), an Animals note |
| Psychic abilities | 76-91 | **54 list entries** over three class lists (healer 13, physical 20, sensitive 21) naming **45 distinct powers**, plus **9 class-page abilities** |
| Magic | 92-127 | **128 invocations** on the list (102), **129 described** (103-127) |
| Places of power | 128-152 | ley lines, nexus points, rips, triads; P.P.E. eruption tables (136) |
| Monsters | 153-175 | **23 stat blocks** (Gargoyle and Gurgoyle share one) |
| Greater beings | 176-188 | **8 blocks**: Elementals (one common block), Goqua, Mindolar, three vampire kinds, Demon Familiar, Alien Intelligence; Ancient Gods and Demigods are indexed (154, 176) but have **no block** |
| Generators | 189-192 | Evil Arcanist quick-roll villain, fanatic cultist, random creature tables (190-191), possession (192) |
| G.M. section and adventures | 193-224 | the Victim rules (193-197), **8 NPC blocks** (201-204), **2 creature blocks** (216-217) |
| Weapons and equipment | 225-252 | **771 gear rows**: Parapsychologist's special equipment (63-64) 17, ancient and oriental weapons 225-230, modern weapons 230-243, cartridges 231-232, armour, optics, surveillance, containers, field equipment and clothing 244-254 |
| Vehicles | 253-254 | **35 conventional vehicles** (cars, vans, trucks, airplanes, underwater) |
| Character sheet | 255-256 | — |

Skills by category (the 128): Communications 8, Computer 2, Domestic 5,
Electrical 2, Espionage 16, Mechanical 6, Military 3, Medical 5, Physical 17
(the 16 listed on p.31 plus S.C.U.B.A., described p.37), Pilot Basic 7, Pilot
Advanced 5, Pilot Related 4, Science 13, Stage Magic 10, Technical 11, W.P.
Ancient 6, W.P. Modern 8.

Invocations by level (the 128, p.102): 10, 10, 12, 12, 12, 12, 11, 11, 7, 7,
6, 6, 6, 3, 3.

Creatures (59 entries): 25 monster entries and 8 greater beings, 18 ordinary
animals (the animal P.P.E. table, p.75), and 8 adventure NPCs (pp.201-204).

### Zero of these, and how that was checked

A grep over all 258 folio halves:

| term | hits | where |
|---|---|---|
| `M.D.C.` | 1 | p.241, the incendiary grenade |
| `Mega-Damage` | 0 | — |
| `robot` | 7 on 6 folios | 41, 43, 121, 124, 140, 197: references to other games, a pointer, similes |
| `O.C.C.` / `R.C.C.` | the Victim O.C.C. only (p.194, G.M. optional) | classes are P.C.C.s (p.13) |

**No M.D.C. system, no robots, no power armour, no O.C.C.s or R.C.C.s.**
Vehicles are not zero: 35 conventional vehicles on pp.253-254. Ancient Gods
are indexed but have no stat block.

## Classes

### Psychic Character Classes (9) — pages 48-73

A P.C.C. is a psychic orientation layered **on top of** an ordinary human's
education and occupation, not an occupation itself (p.13); a character has one
P.C.C. Occupation is free text with salary guidance (pp.14-15). Every class but
the Arcanist and the Parapsychologist takes skills from the Educational Level
table (p.27); those two have fixed lists. No class sets base S.D.C. (p.10) or
starting money (pp.15-16). Only the Arcanist (p.51) and the Parapsychologist
(p.62) print attribute requirements. Every class rolls a **P.P.E. total, keeps
a fixed permanent base and spends the rest** on its own priced list.

| class | pages | XP ladder (p.20): level 2 / level 15 | P.P.E. | I.S.P. | what P.P.E. buys | psionic save |
|---|---|---|---|---|---|---|
| Arcanist (Mage) | 50-52 | 2,201 / 325,701 | 6D6, +1D6 a level from 2 | none | nothing: casts magic; 5 class magic skills | 15 |
| Latent Psychic | 53-54 | 2,101 / 342,401 | 4D6+10, half kept | = total P.P.E., +2D6 a level | three random powers (p.53), then one a level from 3, or 4 I.S.P. per P.P.E. | 10 when closed |
| Natural / Genius | 55-59 | 2,051 / 340,501 | 4D4+10, 2 kept | none | +5% skill per P.P.E., or one sub-type ability | 15 |
| Nega-Psychic | 59-60 | 2,001 / 329,401 | 6D4+12, 8 kept | none | save bonuses against psychics, magic, horror, possession; Mind Block | 10 |
| Parapsychologist | 61-64 | 2,121 / 329,961 | 3D6, nothing to buy | none | nothing; 5 class skills and special equipment (63-64) | 15 |
| Physical Psychic | 65-66 | 2,301 / 336,801 | 4D6+10, 6 kept | 2 x P.P.E., +10 a level | 20 physical powers (66) | 10 |
| Psi-Mechanic | 67-69 | 2,141 / 341,601 | 4D6+10, half kept, half builds devices | 2 x P.P.E., +10 a level | powers built into machines (68-69) | 13 |
| Psychic Healer | 69-71 | 2,401 / 337,001 | 4D6+10, 4 kept | 2 x P.P.E., +10 a level | 13 healing powers (71) | 10 |
| Psychic Sensitive | 72-73 | 2,241 / 335,921 | 4D6+10, 8 kept | 2 x P.P.E., +10 a level | 21 sensitive powers (73) | 10 closed, 15 open |

Ladder slips: the Arcanist's level 15 tops out at 385,000 where its steps end
in 700, and the Parapsychologist's at 389,961 where its other steps end in 960
(p.20, both read on a render 2026-12-26). Only the lower bounds are stored.

**Natural / Genius sub-types (pp.55-59)**, one bought with P.P.E.: Electrical
Genius 16, Computer Hacker 15, Human Calculator 15, Weapons Expert 16,
Bio-Feedback 18, Exceptional Physical Prowess 17, Exceptional Physical
Strength 15. Each is a block of automatic percentage skills and bonuses with
its own penalty tables.

**Fixed skill lists**: the Arcanist (p.51) and the Parapsychologist (p.62)
each carry a set package with bonuses and two skill programs of choice (not
espionage or military). Both carry a **Parapsychology** skill that has no
description in the skill chapter (pp.32-41).

### Not P.C.C.s

- **Ordinary People (optional), pp.74-75**: non-psychic player characters;
  P.P.E. by age (child 6D6+6, teen 4D6, adult 3D6), nothing to buy; children
  have four uncontrolled sensing flashes; adults and teens gain small H.P.,
  S.D.C. and Spd bonuses. Uses the Nega-Psychic ladder (p.75).
- **Animals, p.75**: a note, not a class: 18 animal types with P.P.E. and H.P.,
  and the automatic senses common animals share. No I.S.P.
- **Victim O.C.C., pp.193-197**: a G.M. option for non-player victims, with no
  experience (p.197).

### Collisions with published classes

- **Nega-Psychic** collides with Rifts `nega-psychic` (id 404, published).
- **Psychic Sensitive** collides with Palladium Fantasy `psychic-sensitive`
  (id 69, published).
- Near names, no collision: Psi-Healer (PF) vs Psychic Healer; `nb-psychic`
  (Nightbane).

A BTS import needs **prefixed class ids** (`bts-nega-psychic`,
`bts-psychic-sensitive`, and the rest for consistency).

## Game system

Compared against the four systems the creator already runs. Pages are printed
folios. Renders checked: p.9 and p.99; the rest from the per-folio text.

| subsystem | verdict |
|---|---|
| Attributes and rolling | **differs**: eight attributes on 3D6; an exceptional 16-18 adds one 1D6 with no further die on a 6 (p.9) |
| Attribute bonus chart | **differs in range, same in values**: 17-30 only, no 16 column (render of p.9); the 17-30 values match the Rifts chart; Spd has no bonus |
| Strength categories | **same as rifts, minus Augmented and Robot**: normal, strong (P.S. 17+), supernatural (P.S. 18+); lift twice carry (pp.9-10) |
| H.P. and S.D.C. | **differs**: H.P. = P.E. + 1D6, +1D6 a level (p.10, again p.44); S.D.C. 3D6 or 2D6 **by background**, plus physical skills, nothing per class (p.10); recovery, coma and optional damage tables standard (pp.11-12); A.R. for armour (p.10) |
| Skill system | **differs from rifts, close to heroes-unlimited (Revised)**: the Educational Level table sets a one-time scholastic bonus (+5% to +30%), 2-4 programs and 8 or 10 secondary skills (p.27); Military adds W.P. Automatic Rifle and Hand to Hand: Basic; Military Specialist takes 6 Espionage + 4 W.P., then one program + 6 W.P. (p.27); special restrictions on programs (p.28); three automatic skills (p.28); two new secondary skills at levels 3, 6, 9, 12, 15; cap 98% (p.29) |
| Skill programs | **differs**: 17 programs plus the automatic skills, many of them select-N (p.28) |
| Skill costs | **new rule**: H2H Expert and Martial Arts cost two skills (pp.33-34); as secondary picks, Martial Arts and Pilot: Helicopter cost two (p.29); one H2H skill only (p.29) |
| Skill list | **differs**: 128 described skills in 17 categories (pp.30-42); the Lore skills (Demons & Monsters, Ghosts & Faeries, Geomancy & Lines of Power, Religion, p.40), space piloting and navigation, energy W.P.s (p.31); class-only skills on the class pages (pp.51-52, 62) |
| Class structure | **new**: the P.C.C. over occupation and education (pp.13, 49); one P.C.C. a character |
| Hand to hand and combat | **differs**: every player character starts with two attacks, a non-player character with one (p.46); Basic, Expert, Martial Arts, Assassin with 1-15 tables (pp.45-46), no Commando; each table's level 1 also reads two attacks to start; Boxing adds attacks (p.46) |
| W.P.s | **differs**: ancient W.P.s use per-level strike/parry steps (p.41); modern W.P.s use the aimed/burst/wild form of Revised Heroes Unlimited (pp.41-42) |
| Saving throws | **mostly same as rifts** (p.45): lethal poison 14, non-lethal 16, drugs 15, insanity 12; psionics 15 for a non-psychic and 10 for a psychic, each P.C.C. stating its own (10, 13 or 15); no Rifts 12 tier. **Magic differs**: the spell save scales with caster level, 12 to 15; ritual 16 (p.100) |
| P.P.E. | **new subsystem**: a purchase currency per class (pp.50-74, table above); half recovers in 12 hours, all in 24 (pp.50, 94) |
| I.S.P. | **differs**: derived from P.P.E.: 2 x total P.P.E., +10 a level (pp.66, 67, 69, 72); the Latent's equals total P.P.E., +2D6 a level (p.53) |
| Psionics | **new subsystem**: no minor/major/master tiers; each P.C.C. has its own closed list priced in P.P.E. (pp.66, 70, 73), the Latent rolls three random tables (p.53), the Psi-Mechanic builds powers into devices (pp.67-69); descriptions pp.76-91 |
| Magic | **differs**: only the Arcanist casts (p.98); each invocation is known as a spell or as a ritual (pp.99-100); 15 invocation levels; at level 1, 1D6 each of levels 1-3, 1D4 each of levels 4-9, none of 10-15, then 4D6 known as both (render of p.99); **no spells by experience level**, the G.M. hands out later magic (p.99); casting speed by invocation level (p.100); P.P.E. may be drawn from others and from sacrifice (pp.94-95); new spells at level 7+ (pp.97-98) |
| Money | **differs**: US dollars; three percentile tables, Life Savings, Inheritance (cash or property with liquidation times) and Automobile (pp.15-16); salary bands (p.15) |
| Insanity | **new subsystem for the creator**: trauma triggers (p.21); five sub-tables, Affective, Neurosis, Phobia, Obsession, Psychosis (pp.21-22); cures (p.23); addiction with withdrawal (pp.23-24) |
| Horror Factor | **same as rifts in shape**: d20 to match or beat, first melee only; failure costs initiative and one attack, the victim acts last and cannot defend against the first attack (p.47); per-class H.F. save bonuses |
| Background tables | **new for this system**, all optional (pp.25-26) |
| Places of power | **new subsystem** (pp.131-137), with a per-class boost on a line or nexus (pp.131-132) |
| Victim rules | **new subsystem**, G.M. material (pp.193-197) |
| Experience | **differs in shape**: nine ladders, one per P.C.C., levels 1-15 (p.20); award guide p.19; no ladder for Victims |
| Alignment | **same as rifts**: seven alignments in three groups (pp.16-18) |

### What the creator would need

System value: **`beyond-the-supernatural`**.

**Works unchanged once G1 lands**: attribute rolling and the chart for 17+,
alignment, Horror Factor as a save, H.P. = P.E. + 1D6 a level, an XP ladder
per class through `xp_table`, the skill picker over individual skills, the
W.P. pickers, the Basic, Expert and Martial Arts styles (Assassin presumed
present from Rifts, not verified), spell picking by name once the invocations
are in `spells`, gear and vehicles as lists. `currencyLabel` in
`apps/character-creator/js/rules.js` returns a generic label for an unknown
system; one arm makes it Dollars.

**Needs code:**

- **G1 — the system value.** `GAME_SYSTEMS` in
  `apps/character-creator/js/class-keys.js`, the template comment in
  `class-template.js`, the campaign picker in `campaign-list.js`, and every
  `CHECK (system IN …)` in `db/schema.sql` (campaigns, npc_library, cities,
  city_themes, gear, vehicles, skill_system_bases, psionic_system_costs,
  notable_npcs, creatures). A table-rebuild `schema-change`.
- **G2 — the P.C.C. as a layer over occupation**: neither R.C.C. nor O.C.C.;
  `VALID_CATEGORIES` in `parser.js` is `rcc`/`occ`. The `nightbane-core`
  survey flagged the same absence.
- **G3 — the Educational Level roll**: 11 bands setting bonus, program count
  and secondary count, with the program restrictions; the Arcanist and
  Parapsychologist skip it. Closest model: Revised HU's skill programs.
- **G4 — skills that cost two picks** (H2H Expert, Martial Arts; secondary
  Pilot: Helicopter).
- **G5 — S.D.C. by background, not class**: 3D6 or 2D6 keyed on the
  occupation's kind. `men_of_arms` rolls 3D6 vs 1D6 by class today.
- **G6 — no 16 column and a single exceptional die**: a per-system chart and
  exceptional-roll rule.
- **G7 — two base attacks for every player character**, and whether the
  H2H tables' level-1 two attacks stack with them (p.46 vs pp.45-46).
- **G8 — modern W.P. in aimed/burst/wild form**: check whether Revised HU's
  split already covers it.
- **G9 — P.P.E. as a purchase currency**: roll, keep a per-class minimum,
  spend on the class's priced list, the Genius's +5% steps or the Nega's save
  bonuses. `psionic_system_costs` prices I.S.P. per system, not P.P.E. per
  class.
- **G10 — I.S.P. derived from P.P.E.** (2 x P.P.E. +10 a level; Latent 1 x
  P.P.E. +2D6). `leveling.js` was not read; the formula shape is unchecked.
- **G11 — the Latent's random tables and delayed power picks** from level 3,
  or I.S.P. at 4 per P.P.E.
- **G12 — Arcanist spell allotment by invocation level and the spell-or-ritual
  form per invocation**; no per-level spell gain.
- **G13 — per-P.C.C. psionic save target** (10, 13 or 15).
- **G14 — spell save scaled by caster level** (12-15); sheet and play only.
- **G15 — starting money from three tables** (savings, inheritance with
  non-cash assets, car); `starting_money` is per class today.
- **G16 — insanity tables** as an optional sheet roller. **Built:** the sheet's
  Notes tab rolls them (`INSANITY_TABLES` in `rules.js`).
- **G17 — background tables** as a per-system set (`rules.js` holds Palladium
  Fantasy's).
- **G18 — places of power boosts and the Victim O.C.C.**: play-time and G.M.
  material; out of scope, recorded rather than built.

### Editions

Dead Reign uses the Beyond the Supernatural **2nd** edition skill list, which
follows Rifts Ultimate-era naming. This book's list (pp.29-31) is the older
Revised HU / Ninjas & Superspies list with its own Lore skills added.

- **Names mostly match.** 94 of 128 skills matched production by name, and 26
  of the 34 misses are naming drift (*Catalog diff*). A name collision is
  harmless: `skill_system_bases` carries per-system base and per-level numbers
  (96 heroes-unlimited, 3 nightbane, 1 palladium-fantasy rows today, none for
  this book), so 1e numbers go there, not into the shared row.
- **Numbers differ.** Spell P.P.E. differs from the Rifts rows on 34
  invocations (Transformation 900 here vs 2000 in the catalog; See Aura 2 vs
  6), and psionic I.S.P. on 12 powers. These are edition differences.
- **So the edition must be carried by the system value and `source_book`.**
  One `beyond-the-supernatural` value for both editions would mix 1e program
  rules with 2e numbers. `books.json` deliberately leaves the bare alias
  *Beyond the Supernatural* unclaimed, so a 2nd edition can take its own slug.
- **One alias trap**: a 1e Lore name must not alias onto a Rifts Lore of
  different scope (Lore: Ghosts and Faeries is not Lore: Faeries & Creatures
  of Magic; Lore: Geomancy or Lines of Power is not Lore: Feng Shui/Geomancy).

## Catalog diff

Run against **production** (`--remote`) 2026-12-20, read-only, from this
worktree. `catalog-diff.mjs` for each table; matched rows grouped by source
system with `catalog-match-lib`'s own `diffCatalog`. Spells compared on
`level,ppe`, psionics on `isp`; skills, gear and vehicles by name only.

**Rows citing this book in D1: 0** in skills, gear, spells, psionic_powers,
creatures, vehicles and talents. No class is imported.

| book entries | table | matched (by name) | false gaps | true gaps | not catalog rows |
|---|---|---|---|---|---|
| skills 128 | skills | 94 | 26 | 8 | 0 |
| invocations 128 | spells | 120 (34 P.P.E. disagree) | 5 | 3 | 0 |
| psychic entries 63 (54 names) | psionic_powers | 52 (12 I.S.P. disagree) | 3, +1 uncertain (2 entries) | 0 | 6 class-page abilities |
| creatures 59 | creatures | 18 | 9 | 6 | 18 generic animals, 8 adventure NPCs |
| gear 771 | gear (6,182) | 589 (1 false) | 138 | 44 | 0 |
| vehicles 35 | vehicles (1,080) | 30 | 5 | 0 | 0 |
| classes 9 | imported_classes | 0 | — | 9 | 2 id collisions |

### skills: 120 reuse, 8 true gaps

False gaps (26) are renames and qualifiers: Laser, Radio: Basic, Surveillance,
Pick Locks, Pilot Tank (Military: Tanks & APCs), Criminal Sciences & Forensics
(Forensics), Body Building, S.C.U.B.A., the pilot vehicle names, the six Stage
Magic repeats, Language, Writing (Creative Writing, probable), the modern
W.P. renames. **W.P. Heavy** maps to W.P. Heavy Military Weapons, **not** W.P.
Heavy M.D. Weapons. Lore: Demons and Monsters matched by alias; Lore:
Geomancy or Lines of Power matched exactly, a Nightbane-only row.

**True gaps (8):** Swimming Advanced, Race Car, Space Shuttle, Psychotherapy,
Sleight of Hand, Contortionist, Journalism, Lore: Ghosts and Faeries.

Reuse by system: 45 rows with system NULL, the rest tagged combinations of
rifts, nightbane, heroes-unlimited and palladium-fantasy. Every tagged row
needs this book's system added on import.

### spells: 125 reuse, 3 true gaps

False gaps (5): Fingers of Wind, Negate Poisons/Toxins, Swim as a Fish, Summon
Entity (Summon and Control Entity, **not** the Rifts ritual Summon Entities),
Summon Rain. **True gaps (3):** Enhanced Memory, Immure Entity, Summon Greater
Being. Impervious to Poison (described p.106, not on the list) is in the
catalog already.

Reuse: 73 rows with system NULL (Rifts Ultimate Edition / Book of Magic), 36
`both`, 9 nightbane, 2 rifts. **The 34 P.P.E. disagreements are edition
differences, not corrections**: this book's prices are mostly lower (See Aura
2 vs 6, Transformation 900 vs 2000, Sickness 35 vs 50), one higher (Temporary
Insanity 60 vs 45). An import carries per-system rows (`tradition` /
`same_spell_as`), never an UPDATE of the Rifts rows.

### psionic_powers: all reuse

False gaps (3): Impervious to Fire/Heat, Empathic Transfer, Meditation.
**Uncertain**: Suggestion (Hypnosis), on two class lists at different prices,
differs in cost and category from both Hypnotic Suggestion (Super) and
Hypnosis/Mesmerism (HU): read before aliasing. Six class-page abilities
(Recovering I.S.P., Sense Supernatural Evil, Opening Oneself to the
Supernatural, Clairvoyant Flashes) are class text, not catalog powers.

Reuse: 49 Rifts Ultimate Edition rows (system NULL), 3 nightbane. **The 12
I.S.P. disagreements are edition and pricing differences**, mostly prose cost
against a number; the one numeric conflict is Death Trance (catalog 1, book
2). In this book a power is also priced in P.P.E. per class, which no
catalog column holds (G9).

### creatures: 6 true gaps

False gaps (9): the four Entities, Gargoyle/Gurgoyle, Werebeast (Werewolf),
Elementals (split rows elsewhere), Secondary Vampire, Dar'ota. **True gaps
(6):** Burrower, Nacarant, Tokolosh, UFOnaut, Tentacle Creatures, Energy
Creatures. Reuse is 16 Rifts rows (mostly Dark Conversions) and 2 Palladium
Fantasy rows; **every match is an M.D.C. or PF stat block**, so this book's
S.D.C. stats would be new rows under its own system, not reuse.

### gear: 727 reuse, 44 true gaps

`catalog-diff.mjs --remote --table gear` matched **589** and missed **182**.
Matched rows by source system: heroes-unlimited 434 (Revised HU's equipment
chapter, pp.193-226), palladium-fantasy 104 (ancient weapons, armour,
clothing), rifts 38, nightbane 13. **One match is false**: Plate matched a
Rifts SteelTree armour; the real row is Plate Armor (HU and Nightbane). The
PF matches price in gold; this book prices in dollars, so those are name reuse
with new prices.

Hand-checked misses: **138 false gaps**, the same items as Revised HU and
Nightbane rows under a qualifier or reordered name: ammunition by the box of
100, magazine clip pouches by 2 or 4 clips, containers and locks with their
S.D.C. in the name, binoculars and night viewer by range, radio model
numbers, the camouflage and BDU colour variants (HU and Nightbane hold every
one), oriental and ninja items (Heavy Crossbow, Pistol-Style Crossbow, Tiger
Claws or Bagh Nakh, Rope, Chain, Tetsubishi), the gas canisters and energy
clips, the 9mm Model 951R Beretta and the two machinegun classes, Mace
(chemical spray), Concealed Armor, the holsters and the security-guard
uniform items.

**True gaps (44):**

- **Parapsychologist's special equipment (15, pp.63-64)**: Kirlian Still
  Camera, Kirlian Video Camera with Monitor, Portable Magnitometer, two
  Temperature/Humidity Recorders and their chart and pen refills, Digital
  Pocket Thermometer, Pocket Ionization Sensor, two Dust Off sizes, Pocket
  Microscope, Electronic Stopwatch, Self Igniting Micro Torch, Optical Tape
  Measure. (The Infrared and Ultraviolet Optic Systems beside them match
  Rifts rows.)
- **The cartridge table (29, pp.231-232)**: 27 calibres from .22 Short to
  12 Gauge, and the Hollow Point and Exploding Shells special cartridges.
  The catalog holds ammunition boxes and surcharges, not this per-cartridge
  table.

### vehicles: all 35 reuse

Matched 30, all Revised HU (pp.221-222). The 5 misses are false gaps against
HU and Nightbane rows: Lamborghini Countach (printed misspelt), the three
airplanes (catalog names drop "Airplane,"), Sea Sled (CAV). **No true gaps.**

### classes

All nine P.C.C.s are gaps; two collide by id (*Classes*).

## Extraction plan

**Done.** Proposed 2026-12-20, ruled the same day (*Rulings*), and every batch
shipped by 2026-12-26 (*Ledger*).

1. **Registry** — done in this branch (`books.json` `beyond-the-supernatural`,
   two-up offsets, 256 printed pages, and its `book-registry.js` entry).
2. **Schema: the `beyond-the-supernatural` system value** (G1) — first,
   because gear, vehicles, creatures and the per-system cost tables refuse it
   today.
3. **Skills**: the 8 true gaps; the 120 matches get the system added to
   `skills.systems`, with `skill_system_bases` rows where the 1e numbers
   differ. Read Writing, Navigation: Space and the Lore skills before
   aliasing.
4. **Spells**: the 3 true gaps; the 34 P.P.E. disagreements as per-system rows;
   the spell-or-ritual form and the four list/description slips settled first.
5. **Psionic powers**: system tags on the 52 matches; the Suggestion
   (Hypnosis) read; per-class P.P.E. prices wait on G9.
6. **Gear and vehicles**: the 44 true gaps; system tags (or own rows with
   dollar prices) on the reuse.
7. **Creatures**: the 6 true gaps and S.D.C. rows for the 18 matches.
8. **The nine P.C.C.s** (pp.50-73) with prefixed ids: P.P.E. purchases, power
   lists and the Genius sub-types as `special_abilities` prose until G9 exists.

Deliberately left:

- Setting and G.M. prose (pp.128-152 places of power; pp.193-224 Victim rules
  and adventures) — lore and G.M. material; the Codex can point at the pages.
- The 8 adventure NPCs (pp.201-204) and the 2 adventure creature blocks unless
  wanted as notable NPCs.
- The 18 generic animals (p.75) — a P.P.E. note, not catalog creatures.
- Random generators (pp.189-191) and the energy-eruption tables (p.136) — G.M.
  tables.

## Gaps to file

For `BOOK-INGEST-AUDIT.md` (not edited here):

1. **A `beyond-the-supernatural` system value** — `GAME_SYSTEMS`, the template
   and campaign picker, and ten CHECK constraints; a table-rebuild schema
   change (G1).
2. **The P.C.C. as a class category** layered over education and occupation
   (G2).
3. **The Educational Level roll** with program counts and restrictions (G3).
4. **Skills that cost two picks** (G4).
5. **S.D.C. by background** (G5).
6. **A per-system attribute chart** without a 16 column, single exceptional
   die (G6).
7. **Two base attacks for every player character** and the stacking ruling
   (G7).
8. **Modern W.P. aimed/burst/wild**, if Revised HU's form does not cover it
   (G8).
9. **P.P.E. as a purchase currency** with per-class price lists (G9).
10. **I.S.P. derived from P.P.E.** (G10).
11. **The Latent Psychic's random power tables and delayed picks** (G11).
12. **Arcanist spell allotment by invocation level, and spell-or-ritual per
    invocation** (G12).
13. **Per-P.C.C. psionic save target** (G13).
14. **Spell save scaled by caster level** (G14).
15. **Starting money from three tables** (G15).
16. **Insanity tables** as an optional roller (G16). Built.
17. **Background tables per system** (G17).
18. **Places of power and the Victim O.C.C.** — recorded as out of scope
    (G18).
19. **A registry key for two-up scans.** `books.json` needs 127
    `page_offset_exceptions` to express the cache page and still cannot say
    which half a folio is on. A key such as `printed_per_cache_page: 2` with
    a left/right rule would replace the exceptions and let page readers pick
    the half.
20. **The book's own slips**, for whoever imports them: Impervious to Poison
    is described (p.106) but missing from the list (p.102); three list and
    description costs disagree (Impression 4 vs 5 and Invisibility: Simple 6
    vs 5, p.106; Compulsion 15 vs 20, p.111); the Parapsychology skill (p.62)
    has no description (pp.32-41); W.P. Staff is listed (p.31) but not
    described, and W.P. Targeting is described (p.41) but not listed.
    Paralysis: Lesser on the list is headed Paralysis: Simple (p.107), and
    Multiple Image gives both -4 and -6 for the same save (p.108).
21. **A skill printed twice with two bases.** Seven Espionage skills are printed
    again under Stage Magic (p.39) at another percentage. Already filed, from
    Mystic China, as `BOOK-INGEST-AUDIT.md` `F184`; the Stage Magic figure is
    in each row's note.
22. **A psychic power another game holds.** Induce Pain, Divination and
    Mediumship/Clairsentience are tagged `nightbane`, so a character of this
    game was never offered them. Filed as `BOOK-INGEST-AUDIT.md` `F203`, and
    closed 2026-12-25: a `psionic_system_costs` row for this game now offers
    the power as well as pricing it, and `~849-` adds the three rows.
23. **A psychic power priced by the list it is taken from.** Suggestion
    (Hypnosis) costs 2 as a Sensitive power and 4 as a Healer one; Death
    Trance costs 1 as a Physical power and 2 as a Sensitive one. Filed as
    `BOOK-INGEST-AUDIT.md` `F204`.
24. **A creature whose attacks per melee are a roll.** The Alien Intelligence
    (p.187-188) prints 1D6. Filed as `BOOK-INGEST-AUDIT.md` `F242`.
25. **The invocations known as both spell and ritual.** The 4D6 of p.99 marks
    invocations already chosen; the app's `both` dice add more of them. Filed
    as `BOOK-INGEST-AUDIT.md` `F243`.
26. **A bonus on every secondary skill.** The Arcanist's ten take +5% each
    (p.51). Filed as `BOOK-INGEST-AUDIT.md` `F244`.
27. **A kind of class that must be paid for in P.P.E.** The Genius's seven
    abilities (p.55-59) grant skills, so each is a variant, and nothing ties the
    variant to its price. Filed as `BOOK-INGEST-AUDIT.md` `F247`.
28. **A class with no psychic powers is offered the Rifts psionics roll.** Filed
    as `BOOK-INGEST-AUDIT.md` `F249`, still open: since 2026-12-26 the Arcanist
    and the Natural / Genius state `psionics_allowed: false`, but an Educational
    Level by itself still rolls.
29. **P.P.E. gained after creation.** The Psi-Mechanic (p.69) builds devices
    with P.P.E. from each new level, and the Latent (p.53-54) buys from level 3;
    `ppe_purchases` spends at creation only. Filed as `BOOK-INGEST-AUDIT.md`
    `F251`, still open: since 2026-12-26 the Latent picks one power a level from
    3, but the pick is not charged its P.P.E. price.
30. **Six free powers offered to the Latent Psychic.** The class did not state
    `powers_starting`. Filed as `BOOK-INGEST-AUDIT.md` `F252` and closed
    2026-12-26: it now states 0.
31. **A power on a price list that needs another.** The Healer's Psychic Surgery
    needs Psychic Diagnosis (p.71), and `ppe_purchases` sells it alone. Filed as
    `BOOK-INGEST-AUDIT.md` `F253`.

## Open questions for Nate

1. **Present Beyond the Supernatural as its own system,
   `beyond-the-supernatural`?** Recommended: yes, as Nightbane, Heroes
   Unlimited and Splicers are. Its class shape, P.P.E. purchases and magic
   fit none of the four existing values. **Ruled 2026-12-20: as recommended, see *Rulings*.**
2. **1st edition and a future 2nd edition?** Recommended: keep this 1e
   distinct; a 2nd edition gets its own slug and, if its rules differ as far
   as expected, its own system value. The bare alias stays unclaimed. **Ruled 2026-12-20: as recommended, see *Rulings*.**
3. **Spell P.P.E. and psionic I.S.P. that disagree with Rifts rows?**
   Recommended: per-system values (separate rows or per-system costs), never
   corrections to the Rifts rows; they are edition differences. **Ruled 2026-12-20: as recommended, see *Rulings*.**
4. **Import before the P.P.E.-purchase and education code exists?**
   Recommended: data first (skills, spells, psionics, gear, vehicles,
   creatures, then the nine classes with their purchases as prose), the code
   needs G2-G17 as findings. **Ruled 2026-12-20: as recommended, see *Rulings*.**
5. **Two attacks to start**: does p.46's two base attacks stack with the H2H
   tables' level-1 two attacks? Recommended: no — read the tables' level 1 as
   restating the base, since the Assassin's level 1 alone says one attack and
   adds two at level 2 (pp.45-46). A ruling, then one note on the sheet. **Ruled 2026-12-20: as recommended, see *Rulings*.**
6. **The three list/description cost slips and Impervious to Poison**:
   Recommended: the description heading wins (it was render-checked for two
   of them) and Impervious to Poison is imported as described; note the list
   figure. **Ruled 2026-12-20: as recommended, see *Rulings*.**
7. **Suggestion (Hypnosis)**: alias to an existing power or a new row?
   Recommended: a new row; its cost and category match neither candidate. **Ruled 2026-12-20: as recommended, see *Rulings*.**

## Rulings

Nate, 2026-12-20, each taken as this survey recommended:

- **System value `beyond-the-supernatural`** (Q1). The import adds it to `GAME_SYSTEMS` and the system CHECKs; the book is not folded into Dead Reign or Nightbane. Not taken: folding it into an existing system.
- **This 1st edition stays distinct from a future 2nd** (Q2). A 2nd edition gets its own slug and, if its rules differ, its own system value; the bare alias stays unclaimed. Not taken: one system value and one slug for both editions.
- **Spell P.P.E. and psionic I.S.P. are per-system values** (Q3). Where they disagree with Rifts rows the import adds separate rows or per-system costs and never corrects the Rifts rows. Not taken: updating the held Rifts rows to this book's figures. Taken on the same recommendation: a held skill whose 1st-edition figures differ gets a `skill_system_bases` row (see *Editions*); not taken: a new skill row per edition.
- **Data before code** (Q4). Skills, spells, psionics, gear, vehicles, creatures, then the nine classes with their purchases as prose; G2-G17 are findings of their own. Not taken: building the P.P.E.-purchase and education code first.
- **p.46's two base attacks do not stack with the Hand to Hand tables' level-1 attacks** (Q5). The tables' level 1 restates the base, and one note on the sheet says so. Not taken: stacking them, which gives four attacks at level 1.
- **The description heading wins on the three cost slips** (Q6). Impervious to Poison is imported as described, and each row notes the list figure. Not taken: the list (p.102) figure, and leaving Impervious to Poison out because the list omits it.
- **Suggestion (Hypnosis) is a new row** (Q7), not an alias; its cost and category match neither candidate. Not taken: an alias to an existing power.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-20 | `pal/docs/beyond-the-supernatural-survey` | registered in books.json (two-up: page_offset -127 plus 127 exceptions, 256 printed pages), survey written; nothing imported |
| 2026-12-22 | `pal/data/beyond-the-supernatural-skills-27-36` | printed 27-36 (`~708-`): the 60 skills described on 32-36 are all held, so no skill row is added; 25 held rows whose `systems` array lacked it are tagged `beyond-the-supernatural` (the other 35 are NULL and reach every game); 43 `skill_system_bases` rows carry this game's base and per-level where they differ from the held row (Hand to Hand: Expert and Martial Arts as base 0 with a two-skill note). Acrobatics and Gymnastics get none (sub-skill figures, F181). The 17 programs of p.28 are not written: no table holds a named program yet. Applied `--remote` before the merge |
| 2026-12-23 | `pal/data/beyond-the-supernatural-skills-37-42` | printed 37-42, and the programs of printed 28. `~774-`: 7 new skills (Swimming Advanced, Contortionist, Race Car, Space Shuttle, Psychotherapy, Journalism, Lore: Ghosts and Faeries); the eighth gap, Sleight of Hand, was held by then from Splicers. `~775-`: 41 held rows tagged, 52 `skill_system_bases` rows, and the Stage Magic base (p.39) noted on six rows of `~708-`. `~776-`: the 17 programs of p.28 in `named_skill_programs`: Communications, Computer, Domestic, Electrical, Espionage, Journalist/Investigation, Language, Mechanical, Medical, Military, Pilot Advanced, Physical, Science, Stage Magic, Technical, W.P. Ancient Weapons, W.P. Modern Weapons. Their educational-level limits (p.27) are in each `note` and nothing enforces them (G3). Applied `--remote` before the merge |
| 2026-12-23 | `pal/data/beyond-the-supernatural-psionics-76-83` | printed 76-83, 32 psychic powers. `~805-`: 1 new power, Suggestion (Hypnosis), carrying both its prices (2 Sensitive p.90, 4 Healer p.78). `~806-`: 5 `psionic_system_costs` rows for held powers whose I.S.P. varies here (Bio-Manipulation, Ectoplasm, Levitation, Telekinesis, Total Recall). The other 26 are held at this book's price and get no row, Death Trance among them: 1 as a Physical power (p.78). Held rows are not retagged, so Induce Pain stays Nightbane's (F203). Applied `--remote` before the merge |
| 2026-12-23 | `pal/data/beyond-the-supernatural-psionics-84-91` | printed 84-91, 20 psychic powers. `~807-`: 2 `psionic_system_costs` rows for held powers: Death Trance (1 as a Physical power p.78, 2 as a Sensitive one p.85) and Object Read (6, +4 to glimpse the present, p.89). No new power: the other 18 are in at this book's price. Divination and Mediumship/Clairsentience stay Nightbane's (F203). `psionic_system_costs` for this book goes from 5 to 7. Applied `--remote` before the merge |
| 2026-12-24 | `pal/data/beyond-the-supernatural-spells-103-110` | printed 103-110, 58 invocations. `~814-`: 24 `spells` rows named `Beyond the Supernatural: <name>`, 16 of them linked to the held spell by `same_spell_as` (`same-spell-lib.mjs` refuses the other eight; the script names them): 22 cost less here at the same level, and Impression and Sense P.P.E. are held at this price only as Nightbane rows. Impression (5, list 4) and Invisibility: Simple (5, list 6) store the description's cost. The other 34 are held at this book's level and cost for every game and get no row. Enhanced Memory (p.111) belongs to the next batch. Applied `--remote` before the merge |
| 2026-12-24 | `pal/data/beyond-the-supernatural-spells-111-119` | printed 111-119, 42 invocations. `~840-`: 11 `spells` rows. Enhanced Memory (p.111) is held by no book and keeps its plain name. Ten are named `Beyond the Supernatural: <name>`: six cost less here at the same level (Impervious to Energy, Time Slip, Luck Curse, Metamorphosis: Human, Minor Curse, Sickness), and Paralysis: Superior, Negation, Bonding and Temporary Insanity are held only as Nightbane rows. Nine link to the held spell by `same_spell_as`; Temporary Insanity (60) does not, being a different spell from the Nightbane one (45). The other 31 are held at this book's level and cost for every game and get no row, Compulsion among them (20, list 15). Spells citing this book go from 24 to 35. Applied `--remote` before the merge |
| 2026-12-24 | `pal/data/beyond-the-supernatural-education-levels` | printed 27-31, the Educational Level table. Eleven `add-bts-edu-*-class.sql` scripts, one `occ` class for each band, every one `occ_group: optional`: the one-time scholastic bonus, the skill programs with the level's limits (`program_picks`), and the 8 or 10 secondary skills with two more at levels 3, 6, 9, 12 and 15. `sdc_base` is 3D6 on the two military levels and 2D6 on the rest (p.10). Kept as prose: the d100 roll itself, the secondary skill list (p.29-30), the skills that cost two picks (G4) and the Medical Doctor condition. The book lets the Language program be taken again (p.27, 40) and the picker refuses a program taken twice. Applied `--remote` before the merge |
| 2026-12-24 | `pal/data/beyond-the-supernatural-spells-120-127` | printed 120-127, 29 invocations, the last of the chapter. `~845-`: 11 `spells` rows. Immure Entity (p.122) and Summon Greater Being (p.126) are held by no book and keep their plain names. Nine are named `Beyond the Supernatural: <name>` and link to the held spell by `same_spell_as`: four cost less here at the same level (Metamorphosis: Mist, Create Golem, Protection Circle: Superior, Transformation), and Curse: Paranoia, Curse: Neurosis, Wards, Summon and Control Rain and Summon Lesser Being are held at this cost only for another game. Protection Circle: Superior stores its heading's 250 (its text says 300). The other 18 are held at this book's level and cost for every game and get no row. Spells citing this book go from 35 to 46. Applied `--remote` before the merge |
| 2026-12-25 | `pal/feat/bts-psionic-reach` | Induce Pain (p.77), Divination (p.86) and Mediumship/Clairsentience (p.87), held as Nightbane rows, now reach this game. `~849-`: 3 `psionic_system_costs` rows at the held prices, which a pool now reads as an offer too (F203). `psionic_system_costs` for this book goes from 7 to 10. |
| 2026-12-25 | `pal/data/beyond-the-supernatural-parapsych-gear` | printed 63-64, the Parapsychologist's special equipment. `~854-`: 15 `gear` rows, the first gear citing this book, 12 from p.63 and 3 from p.64. Prices are US dollars. The Infrared and Ultraviolet Optic Systems beside them are held and get no row. Dust Off's pocket size prints 15 with no dollar sign and is stored as $15; the thermometer's Celsius range does not convert from its Fahrenheit one, so only Fahrenheit is stored. No weight is printed for any of them. The 29 cartridges of printed 231-232 are the next batch. Applied `--remote` before the merge |
| 2026-12-25 | `pal/data/beyond-the-supernatural-cartridges` | printed 231-232, the cartridge table. `~864-`: 29 `gear` rows, 27 calibres (p.231) and the Hollow Point (p.231-232) and Exploding Shells (p.232) types. Damage is the Tissue Damage Rating before each name, turned into dice by the table on p.230. No price is printed, so `cost` is NULL on all 29. The .22 Long is printed as a pistol round (1) and a rifle round (2-3) and is one row; the 7.65mm Long is printed twice alike and is one row. Tracer, Dum-Dum, Full Metal Jacketed and Armor Piercing/Teflon print no damage and get no row. A special type's bonus is text in `damage`; nothing adds it to a weapon (F176). Gear citing this book goes from 15 to 44, which closes the survey's 44 gear gaps. Applied `--remote` before the merge |
| 2026-12-25 | `pal/data/beyond-the-supernatural-monsters-153-160` | the monsters whose stat blocks start on printed 153-160. `~884-`: 7 `creatures` rows, the first citing this book, with 12 `stat_attacks`: Banshee (p.154), Boschala (p.155), Burrower (p.157), Dybbuk (p.157-158), Dimensional Ghoul (p.158), Dar'ota (p.159) and Poltergeist (p.159-160). Every row is S.D.C. under this game's own `system`. The Burrower is held for no game, which closes one of the six creature gaps; the other six are held as other games' rows, and those are not touched. As printed: the Boschala has no P.E., the Banshee no alignment, and the Dimensional Ghoul 500 I.S.P. with no powers. The Boschala's nine body tables (p.155-156) are named in its description and not stored. The Syphon's prose starts on 160 but its block is on 161, so it belongs to the next batch. Applied `--remote` before the merge |
| 2026-12-25 | `pal/data/beyond-the-supernatural-monsters-161-168` | the monsters whose stat blocks start on printed 161-168. `~885-`: 11 `creatures` rows from ten blocks, with 23 `stat_attacks`: Syphon Entity (p.160-161), Haunting Entity (p.161-163), Tectonic Entity (p.163), Possessing Entity (p.163-164), Garkain (p.164-165), Gargoyle and Gurgoyle (p.165-166, one block, two rows), Grave Ghoul and Gremlin (p.167), Hell Hound (p.168) and Malignous (p.168-169). Every row is S.D.C. under this game's own `system`. All eleven names are held as other games' rows, and those are not touched, so none of the six creature gaps closes here. As printed: the Tectonic Entity's S.D.C. depends on the body it builds and the Syphon's on its object, so `sdc` is NULL on both and `pools_note` says why; the Syphon's 50 ft tree is given as 6.1 m and the goyles' 2 miles as 3.2 m under a 1 ft target. Creatures citing this book go from 7 to 18. Applied `--remote` before the merge |
| 2026-12-25 | `pal/data/beyond-the-supernatural-monsters-169-175` | the monsters whose stat blocks start on printed 169-175, the last six of the chapter. `~896-`: 6 `creatures` rows with 12 `stat_attacks`: Nacarant (p.169-171), Sowki (p.171-172), Spider Demon (p.172), Tokolosh (p.173), UFOnaut (p.174) and Werebeast (p.175-176). Every row is S.D.C. under this game's own `system`. Nacarant, Tokolosh and UFOnaut are held for no other game, which leaves two of the six creature gaps open: Tentacle Creatures and Energy Creatures. The other three are held as Rifts rows, and those are not touched. As printed: the UFOnaut has no S.D.C., so `sdc` is NULL and `pools_note` says why; the Sowki's 2 miles is given as 24 km and the Tokolosh's as 32 km; the Tokolosh is 50-100 ft in its block and up to 80 ft in its text. The Sowki's 2D6 additional spells is read off a last character the scan clips. Creatures citing this book go from 18 to 24. Applied `--remote` before the merge |
| 2026-12-25 | `pal/data/beyond-the-supernatural-beings-176-182` | the greater beings whose stat blocks start on printed 176-182. `~904-`: 3 `creatures` rows with 7 `stat_attacks`: Elemental (p.176-178), Goqua (p.179-180) and Mindolar (p.180-181). Every row is S.D.C. under this game's own `system`. Goqua and Mindolar are held as Rifts rows and the elementals as split Palladium Fantasy and Rifts rows; those are not touched, and none of the six creature gaps closes here. The book gives the four elementals one stat block with four sets of powers, so they are one row. As printed: the Goqua's eight attributes (22 to 28) and the Mindolar's I.Q., M.E. and M.A. (around 24 to 30) are ranges with no dice, so they are not stored and `pools_note` says so; the Water note mentions Life Drain, which its spell list lacks. Printed 177 and 182 are full-page art. The three vampire blocks (master, secondary, intelligence) all start on printed 183, so they belong to the next batch. Creatures citing this book go from 24 to 27. Applied `--remote` before the merge |
| 2026-12-26 | `pal/data/beyond-the-supernatural-beings-183-188` | the greater beings whose stat blocks start on printed 183-188, the last five. `~910-`: 5 `creatures` rows with 12 `stat_attacks`: Master Vampire and Secondary Vampire (p.181-183), Vampire Intelligence (p.181-185), Demon Familiar and Alien Intelligence (p.185-188). Every row is S.D.C. under this game's own `system`. All five names are held as other games' rows, and those are not touched, so none of the six creature gaps closes here. As printed: the Secondary Vampire has no number of attacks and no damage in human shape; the Alien Intelligence's attacks per melee are a roll, 1D6, which is kept in `bonuses_note` (`F242`); the Demon Familiar and the Alien Intelligence have no alignment. An ink blot covers the middle digit of the Demon Familiar's S.D.C. multiplier (p.187), read as 2D4x100 from its width. Printed 184 and 186 are full-page art. Creatures citing this book go from 27 to 32. Applied `--remote` before the merge |
| 2026-12-26 | `pal/data/beyond-the-supernatural-pcc-48-54` | printed 48-54, the first two of the nine P.C.C.s. `add-bts-arcanist-class.sql` (p.50-52) and `add-bts-latent-psychic-class.sql` (p.53-54), both `category: rcc`; the Arcanist has `takes_occ: false` because its own skill list replaces the Educational Level. The Latent's three random power tables (p.53) are three choices of one, each option named with its printed band. Kept as prose: the Arcanist's five magic skills, the 4D6 known as both spell and ritual (`F243`) and the +5% on secondary skills (`F244`), and the Latent's powers bought from level 3 (G11), so its sheet shows the whole P.P.E. total and not the half kept (G9). Classes citing this book go from 11 to 13. Applied `--remote` before the merge |
| 2026-12-26 | `pal/data/beyond-the-supernatural-pcc-55-59` | printed 55-59, the third of the nine P.C.C.s. `add-bts-natural-genius-class.sql`, `category: rcc`. The seven special abilities are variants, for the skills and unconditional bonuses they give, and `ppe_purchases` options, for their price; an eighth variant takes skill bonuses only. Nothing ties a variant to its price (`F247`). Kept as prose: every penalty table, the one-time bonuses to skills already held, the Weapons Expert's W.P. bonuses, and all of Bio-Feedback, whose bonuses last only while concentrating. Hot Wiring, Computer Hacking, Make and Modify Weapons and Recognize Weapon Quality are granted by name; their rows are not tagged for this game, so nobody else in it is offered them. As printed: the revolver example on 57 gives 57% where the listed penalties give 62%, and the listed penalties are stored. The psychic save of 15 (p.59) was missing from this survey's class table and is now in it. Classes citing this book go from 13 to 14. Applied `--remote` before the merge |
| 2026-12-26 | `pal/data/beyond-the-supernatural-pcc-59-64` | printed 59-64, the fourth and fifth of the nine P.C.C.s. `add-bts-nega-psychic-class.sql` (p.59-60) and `add-bts-parapsychologist-class.sql` (p.61-64), both `category: rcc`; the Parapsychologist has `takes_occ: false` because its own skill list replaces the Educational Level, and `psionics_allowed: false`. The Nega-Psychic's save bonuses are `ppe_purchases` options, each stored to +6 (a reading: p.60 can also mean +6 in all), and its `psionics` block carries only the save of 10. The Parapsychologist starts with the 15 rows of `~854-` and the two held Optic Systems. Kept as prose: the Disruptive Force, the Parapsychology skill, which has a bonus and no base (p.62), the five class skills, and the two sponsor tables (p.64). Two shipped P.C.C.s with no psychic powers are still offered the Rifts psionics roll (`F249`). Classes citing this book go from 14 to 16. Applied `--remote` before the merge |
| 2026-12-26 | `pal/data/beyond-the-supernatural-pcc-65-69` | printed 65-69, the sixth and seventh of the nine P.C.C.s. `add-bts-physical-psychic-class.sql` (p.65-66, 20 powers on its price list) and `add-bts-psi-mechanic-class.sql` (p.67-69, 16), both `category: rcc`. Several prices differ between the two lists and each is stored as its own page has it. Kept as prose: that a Psi-Mechanic's power works only through its device, who else can use one, the building P.P.E. from level 2 (`F251`), and the +10% on physical skills (p.66) and on mechanical and electrical ones (p.69). The page prints no number of tries for a child using a device, and the row says so. Reading them showed that the shipped Latent Psychic is offered six free powers (`F252`). Classes citing this book go from 16 to 18. Applied `--remote` before the merge |
| 2026-12-26 | `pal/data/beyond-the-supernatural-pcc-69-73` | printed 69-73, the last two of the nine P.C.C.s. `add-bts-psychic-healer-class.sql` (p.69-71, 13 powers on its price list) and `add-bts-psychic-sensitive-class.sql` (p.72-73, 21), both `category: rcc`. Kept as prose: the Healer's bio-regeneration, which prints no I.S.P. cost and so is not the catalog power; that Psychic Surgery needs Psychic Diagnosis (`F253`); that Suggestion costs a Healer 4 I.S.P. where the row holds 2 (`F204`); and the Sensitive's percentages to recognize possession and enchantment. The Sensitive's psychic save is stored as 10 closed and 15 open. Classes citing this book go from 18 to 20. Applied `--remote` before the merge |
| 2026-12-26 | `pal/data/beyond-the-supernatural-pcc-purchases-a` | printed 53-54, the Latent Psychic again, after the P.P.E. purchase code. `fix-bts-latent-psychic-purchases.sql` replaces the class's text: half the P.P.E. is kept, a point of the rest buys 4 I.S.P., one power a level from 3 comes off the lists of p.66 and p.73, and `powers_starting: 0` ends the six free picks (`F252`). Not held: the P.P.E. price of a power picked at a level (`F251`). No rows added. Applied `--remote` before the merge |
| 2026-12-26 | `pal/data/beyond-the-supernatural-pcc-purchases-b` | printed 50-52 and 55-59, the Arcanist and the Natural / Genius again. `fix-bts-arcanist-genius-no-psionics.sql` adds `psionics_allowed: false` to both, so neither is offered the Rifts psionics roll (part of `F249`). Not held: the Arcanist's 4D6 known as both spell and ritual (`F243`) and the tie between a Genius's variant and its price (`F247`). No rows added. Applied `--remote` before the merge |

### What remains

Nothing the extraction plan names. Every batch is in, and the book is `imported`
(2026-12-26). `source-coverage.mjs --remote` was not run again.

**Not imported, by choice** (the reasons are under *Extraction plan*, *Deliberately
left*): the places of power and the Victim rules and adventures; the 8 adventure
NPCs (201-204) and the 2 adventure creature blocks, Tentacle Creatures and Energy
Creatures (216-217), which are the two creature gaps still open; the 18 generic
animals (75); and the random generators and energy-eruption tables. Ordinary People
(74-75), printed as optional, is not a class here either.

**What the app cannot yet hold** is under *Gaps to file*, each with its finding
where one was filed.

At the survey (2026-12-20) nothing was imported, so `source-coverage.mjs` had
no rows citing this book. The backlog it reported then is the whole catalog's,
and **none of it is this book's**:

```text
BACKLOG       rows an importer created and nobody finished
  gear stubs            13   description still says STUB — created by class import
  skill stubs            6   created by an import and never given a base %, a bonus or a note
  spell stubs           58   level 0 and 0 P.P.E.
  psionic stubs          3   0 I.S.P.
  spell text missing     1   nothing for the codex to show
  psionic text missing   0   nothing for the codex to show
```
