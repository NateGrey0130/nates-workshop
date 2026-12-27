# Mystic China — survey

**Status:** `imported` — the ten new skills are in, the 31 held skills on its list whose `systems` lacked it are tagged `ninjas-and-superspies`, and this book's Begging, Fasting, Archaeology and Chinese Antiquarianism figures are that system's skill bases (2026-12-22); all 14 of its new martial art forms are in (2026-12-23); its changes to all 15 reprinted forms are noted on the Ninjas & Superspies rows (2026-12-24); all 39 of its new martial art powers are in, and its expanded Mind Walk is noted on the Ninjas & Superspies row (2026-12-25); all 86 of its Chi spells are in (2026-12-25); all 35 of its mudra are in (2026-12-26); its documents, clothing, electronics and equipment, and the three missing vehicles, are in (2026-12-26); its modern guns and ammunition are in (2026-12-26); its weapons of ancient China are in (2026-12-26); its three wandering infernals, the Fox Spirit as a creature, all six of its servitors and its three typical demons are in (2026-12-26); all 13 of its classes, the Tao Shih and Wu Shih last, are in (2026-12-26). Five katas printed inside two of its forms have no row (`BOOK-INGEST-AUDIT.md` F271); what else was left out on purpose is under *Extraction plan*. Content for the ninjas-and-superspies system. (surveyed 2026-12-20)

**Rows citing this book:** classes 13, gear 86, vehicles 3, skills 10, skill_system_bases 3, spells 121, martial_art_powers 39, martial_art_forms 14, creatures 13

Slug `mystic-china`. Cached 2026-12-20 from `Mystic China.pdf`, 210 PDF
pages, **text layer** (median 4,682 characters per cached page). First
printing February 1995 (cache p003).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

This is the 1995 Ninjas & Superspies sourcebook, **not** Rifts World Books 24
and 25 (China 1 and China 2), which adapt much of it to Rifts and are surveyed
as `china-1` and `china-2`. No production row cited this book on 2026-12-20.

## Page offset

**Read from `scripts/books.json`.** The registry entry:

`page_offset: 1` — cache file page = printed folio + 1, so printed folio F is
`p<F+1>.txt` and `read-columns.py <F+1>`. `printed_pages: 208`, the reading
list on the last numbered page; cache `p210` is the unnumbered back cover
(an advertisement).

Verified by folio, with no region disagreeing and no
`page_offset_exceptions`:

| cache page | folio printed on it | offset |
|---|---|---|
| `p005` | 4 | +1 |
| `p030` | 29 | +1 |
| `p150` | 149 | +1 |
| `p207` | 206 | +1 |
| `p208` | 207 | +1 |
| `p209` | 208 | +1 |

Cache health, from the manifest: `welded_pages` 13 (the Contents and Quick
Find among them), `corrupt_pages` 8, `substituted_digits` 10 pages.

**The text layer drops bold glyphs.** Every I.Q. figure in the classes'
attribute requirements is missing from the text, as are some costs (two of
the mudra Chi costs, 12 and 16, were recovered only from a render of printed
103). Any figure printed in bold must be read off a render on import; see G5.

## The book's authority tables

| printed | table | settles |
|---|---|---|
| **4-5** | *Contents* | chapter ranges |
| **6** | *Quick Find* | a second index, clean enough to use. It lists 11 geomantic spells by page where the spell chapter holds 13 (two are not in the Quick Find) |
| **71-72** | *alphabetical list of Chi spells by level* | **the 86 Chi spells**, levels 1-15. 86 description blocks follow in the same order; positions agree. A spell-learning and conversion table for Western mages is on 71 |
| **103-104** | *List of all Mudra by Type* | **the 35 mudra** in four types (10/10/10/5), with the Chi cost of each. The description headings agree with the list |
| **149** | *master list of martial art powers* | **13 power categories**: 7 from N&S named but not reprinted, 6 marked NEW by the book (38 names, Mind Walk among them). Activate Negative Chi (155) and Two Minds (163) are described but not on the list |
| **165** | *listing of the 29 forms* | **the 29 martial art forms** described 171-203 |
| **207** | *Experience Tables* | **8 ladders for all 13 classes**; the Reformed Demon's stops at 10th level, then Special |

The spell list and the descriptions are two readings of each spell's name and
level; the cost is printed once, in the description. The mudra costs are
printed twice (list and heading). The power master list carries no costs;
each new power's cost is printed once, in its description, and was **not
extracted** by this survey (see G2).

Book-internal slips, recorded so nobody chases them: printed 165 counts 41 N&S
forms, printed 166 counts 37 plus 4 basic; Hsing-I's 14th level grants Crane
Fist bonuses to a form that has no Crane Fist.

## Inventory

Counted by structure over all 210 cached pages.

| section | printed | what is there |
|---|---|---|
| Character creation | 7 | 8 steps, pointing to Revised N&S, BTS, Revised HU and TMNT for detail |
| Attribute bonus chart | 8 | the standard 16-30 chart |
| Taoist alignment (optional) | 8 | 1 alignment, 12 numbered behaviours |
| Skills | 9-13 | **23 non-W.P. skills** in 6 categories (15 marked new) and **18 W.P.s** (6 new). 4 more appear only inside class or weapon text: W.P. Demon Snare and Arm Wrestling (42), Read/Acquire Magic (68), W.P. Shen Biau (34). 45 in all. **The count missed one (2026-12-26):** Bicycle, printed 48 inside the Wai Chia Wu Shih as a new skill. It is no gap: the catalog's `Bicycling` holds the same figures |
| GM section | 13-23 | lore: hours, astrological calendar, naming, a 129-character name table, the Hundred Family Names, glossary. No stats |
| Money | 24-26 | 4 exchange rates, a d100 fluctuation table in 9 bands, 8 cost-of-living rows, 10 trade goods |
| Documents, clothing, electronics | 26-28 | 7 documents, 8 outfits, 6 clothing gimmicks, 10 electronics, 3 medical, 5 optics, 11 miscellaneous |
| Vehicles | 28 | 17, price only, no statistics |
| Modern weapons | 29-30 | 4 ammunition rows; 24 guns (7 Chinese military, 13 imported, 3 tube guns and derringers, the Throw-Away pistol) |
| Weapons of Ancient China | 30-35 | 31 headed entries, several combining 2-4 variants |
| Martial art O.C.C.s | 36-49 | 5 O.C.C.s |
| Other O.C.C.s | 49-54 | 2 O.C.C.s; the Antiquarian's mansion (51-52) |
| R.C.C.s | 54-58 | 2 R.C.C.s, both marked optional |
| P.C.C.s | 58-68 | 4 P.C.C.s; the Blind Mystic's Third Eye (7 abilities, 61); Celestial Calligraphy (65-67) |
| Chi Magic | 68-98 | rules 68-71, **86 spells** (58 general, 13 geomantic, 15 Living Chi) |
| Chinese Alchemy | 98-103 | 10 known and 10 lost books of alchemy, 20 + 20 ingredients, 10 terms, 10 legendary elixirs, 6 side effects. No stats, no prices, no formulas |
| Mudra | 103-112 | **35 mudra** in 4 types |
| Immortals | 113-133 | 10 immortality templates (the Enlightened has 9 refinement stages). NPC-only by the book's own rule (114). No stat blocks |
| Infernals | 134-148 | 3 wandering and 6 servitor stat blocks; 3 typical demon blocks (Infernal, Horned Usher, Demon Overlord); a rank list of 10; strengths and weaknesses tables. 3 Yama Kings named without stats; all ten are deferred to a later book (147) |
| Martial art powers | 149-164 | the master list (149) and **39 new powers** in 6 categories, Activate Negative Chi and Two Minds among them, plus an expanded Mind Walk |
| Compendium of martial arts | 165-203 | the listing (165), a format note and refresher of N&S-only moves (166-167), a damage table (170), **29 form descriptions** (171-203) |
| Introductory scenario | 204-207 | 3 stat blocks (Ko, Bo Nan Mihn, Jiang the laboratory cat in 3 forms) and 4 NPCs without stats |
| Experience tables | 207 | 8 ladders |
| Reading list | 208 | |

### Things this book has zero of, checked rather than assumed

- **Psionics.** No psionic power list. A grep for I.S.P. over all 210 cached
  pages hits only cache p013, p105 (meditation and mudra recovery) and
  p142-p143 (two demon blocks). The Blind Mystic's Third Eye is its own
  ability set, not psionics.
- **M.D.C.** No stat block carries M.D.C. Mega-Damage appears only in the
  one-line Rifts conversion notes listed under *Which system*.
- **P.P.E. outside Chi Magic.** P.P.E. exists here only to fuel Chi spells.

## Classes

### Playable (13) — printed 36-68, ladders on printed 207

| class | kind | printed | XP ladder (207) | Rifts China 2 counterpart |
|---|---|---|---|---|
| Chun Tzu | O.C.C. | 36-38 | Chun Tzu & Jian Shih | `chun-tzu` |
| Demon Hunter | O.C.C. | 38-43 | Demon Hunter & Wai Chia Wu Shih | none by name; nearest `fu-yao-da-chia`, whose Body Hardening list is this class's exercises |
| Jian Shih | O.C.C. | 43-45 | Chun Tzu & Jian Shih | `jian-shih` |
| Nei Chia Wu Shih | O.C.C. | 45-47 | Nei Chia Wu Shih | `nei-chia-wu-shih` |
| Wai Chia Wu Shih | O.C.C. | 47-49 | Demon Hunter & Wai Chia Wu Shih | `wai-chia-wu-shih` |
| Antiquarian | O.C.C. | 49-52 | Antiquarian & Capitalist | none |
| Capitalist Entrepreneur | O.C.C. | 52-54 | Antiquarian & Capitalist | none |
| Fox Spirit | R.C.C. (optional) | 54-56 | Fox Spirit | none as a class; a China 1 creature row |
| Reformed Demon | R.C.C. (optional) | 56-58 | Reformed Demon (to 10th, then Special) | `enlightened-demon`, probable |
| Mang Wu (Blind Mystic) | P.C.C. | 58-61 | Blind Mystic | `blind-mystic` |
| Fang Shih (Geomancer) | P.C.C. | 61-63 | Fang Shih, Tao Shih & Wu Shih | none |
| Tao Shih (Immortalist) | P.C.C. | 63-67 | Fang Shih, Tao Shih & Wu Shih | none |
| Wu Shih (Chi Arcanist) | P.C.C. | 67-68 | Fang Shih, Tao Shih & Wu Shih | none |

Notes the import needs, by class:

- **Martial art access is a list of forms**, not a skill pick: Chun Tzu one of
  13 (this said 14 until 2026-12-26; printed 36 lists 13), Nei Chia Wu Shih one of
  15, Wai Chia Wu Shih a primary of 9 and a secondary of 8 (these said 17, 10
  and 10 until 2026-12-26; printed 45, 47 and 48 list 15, 9 and 8), Jian Shih one of four (Gui Long, Liang Hsiung, Shih Ba Ban
  Wu Yi, Triad Assassin) or optionally Zanji Shinjinken from Revised N&S (44),
  Fang Shih one of four, Tao Shih Hsien Hsia only, Blind Mystic one of
  six, which printed 59 says all offer the Blind Man's Kata (this said any form
  offering it until 2026-12-26; see `BOOK-INGEST-AUDIT.md` F270).
- **The Demon Hunter takes no form**: its own advancement table, Demon
  Wrestling, one Demon Hunter Body Hardening exercise, the Sword Chi
  Technique and a Demon Hunter Sword kata (38-43).
- **The Antiquarian and the Wu Shih are retired martial artists** whose form
  is fixed at a level and never advances: the Antiquarian rolls the level
  once from one of 6 forms, the Wu Shih's is frozen at 3rd (see G3).
- **The Capitalist Entrepreneur** takes Hand to Hand: Basic, upgradeable to
  Commando (Agent) or Martial Arts (Agent) at two related skills. N&S prints
  "Commando (Agent)" as the subtitle of its Expert style and of its Assassin
  style (N&S 83-84); it is stored as Expert, which N&S prices at two (N&S 9).
- **Chi Magic users**: the Fang Shih learns geomantic spells only, at fixed
  gains by level (P.P.E. 3D6+10); the Tao Shih learns Chi Magic by a
  percentile table, five mudra, and Celestial Calligraphy (P.P.E. 6D6); the Wu
  Shih starts with 16 or 15 spells by percentile table, geomantic ones barred
  only on 76-00 (this said 15 and no geomantic until 2026-12-26; printed 68), and
  Read/Acquire Magic (P.P.E. 6D6+10). The Nei Chia Wu Shih gains one mudra at
  most levels from 2nd.
- **The two R.C.C.s** are made of Chi. The Fox Spirit has three forms, Base
  Chi 5D6+50, no hit points and no P.P.E. The Reformed Demon is pure
  Negative Chi, fights as Liang Hsiung at 10th level without its body
  hardening, and loses its skills on becoming human (see G4).
- Starting money runs from under $300 (Nei Chia Wu Shih) to $250,000 plus
  $150,000 (Capitalist). The Blind Mystic's figure is not legible in the text
  layer; read a render.
- No class id collides with a live class once the N&S rows carry their own
  ids; the five China 2 counterparts above already hold the bare ids
  (`chun-tzu`, `jian-shih`, `nei-chia-wu-shih`, `wai-chia-wu-shih`,
  `blind-mystic`), so the N&S versions need distinct ids (a `ns-` or
  `mc-` prefix; Q3).

### NPC-only, excluded by the book's own rule (printed 114)

The 10 immortal templates (Yin, Sleep, Undead/Living-Dead, Alchemical,
Possessed, Heartless, Damned, Ginseng, Companion, Enlightened). The book
reserves them for the GM, and they carry no stat blocks.

## Martial art forms (29) — listing printed 165, descriptions 171-203

Every entry follows one format (166-167): entrance requirements, costume,
stance, character bonuses, combat skills, abilities and powers, and a level
1-15 advancement table. **14 are new; 15 are N&S forms reprinted with light
revisions.** "Catalog" is production on 2026-12-20.

| form | printed | attacks | new or N&S | catalog |
|---|---|---|---|---|
| An Yin Kung Fu (Meditative/Mudra) | 171 | 2 | new | in, 2026-12-23 |
| Ba Gua Kung Fu (Eight Trigrams) | 172 | 2 | new | in, 2026-12-23 |
| Bak Mei Kung Fu (White Eyebrow) | 173-174 | 1 | new | in, 2026-12-23 |
| Bok Pai Kung Fu (Crane Style) | 174-175 | 2 | N&S, revised: Chi Katas at the picks, no Atemi at 4 and 9, lower bonuses at 10 and 14 | N&S row `Bok Pai`, noted 2026-12-24 |
| Chao Ta Kung Fu (Performance) | 175-177 | 2 | new | in, 2026-12-23 |
| Chi Hsuan Men (White Jade Fan), exclusive | 177-178 | 2 | N&S, light: Advanced Atemi and Demon Hunter options at level picks | N&S row `Chi Hsuan Men`, noted 2026-12-24; beside China 2 `Hand to Hand: Jade Fan (Chi Hsuan Men)` |
| Ch'in-Na (Seizing) | 178-179 | 2 | N&S, light | N&S row `Ch'in-Na`, noted 2026-12-24 |
| Choy-Li-Fut Kung Fu (Boxing) | 179-180 | 2 | N&S, light | N&S row `Choy-Li-Fut`, noted 2026-12-24 |
| Drunken Style (Pu Kung Fu) | 180-181 | 2 | N&S, light | N&S row `Drunken Style Kung Fu`, noted 2026-12-24; beside China 2 `Hand to Hand: Drunken Style Kung Fu` |
| Fu-Chiao Pai Kung Fu (Tiger Claw) | 181-182 | 2 | N&S, revised: Demon Hunter option | N&S row `Fu-Chiao Pai`, noted 2026-12-24 |
| Gui Long Kung Fu (Dragon Spirit) | 182-183 | 3 | new | in, 2026-12-23 |
| Han Yu Kung Fu (Chi Katas) | 183-184 | 2 | new | in, 2026-12-23 |
| Hsien Hsia Kung Fu (Immortality) | 184-185 | 1 | new | in, 2026-12-23 |
| Hsing-I Kung Fu (Mind Shaping) | 185-186 | 2 | new | in, 2026-12-23 |
| Kuo-Ch'uan Kung Fu (Dog Boxing) | 186-187 | 2 | N&S, light: Demon Hunter at level picks | N&S row `Kuo-Ch'uan`, noted 2026-12-24; beside China 2 `Hand to Hand: Dog Boxing Kung Fu (Kuo-Ch'uan)` |
| Lee Kwan Choo (Non-Violent) | 187-188 | 1 | N&S, light | N&S row `Lee Kwan Choo`, noted 2026-12-24 |
| Liang Hsiung Kung Fu (Demon Combat) | 188-190 | 3 | new | in, 2026-12-23; **not** Lemuria's `Hand to Hand: Demon Combat`, a different form sharing the subtitle |
| Mien-Ch'uan Kung Fu (Cotton Fist) | 190-191 | 1 | N&S, light: Sticky Hands and Chi Katas added | N&S row `Mien-Ch'uan`, noted 2026-12-24 |
| Monkey Style Kung Fu (Monkey Katas) | 191-192 | 2 | N&S, light: Demon Hunter at level 15 | N&S row `Monkey Style Kung Fu`, noted 2026-12-24; beside China 2 `Hand to Hand: Monkey Style Kung Fu (Tai Sing Pek Kwar)` |
| Pao Chih (Animus Development) | 192-193 | 1 | new | in, 2026-12-23 |
| Shan Tung Kung Fu (Black Tiger) | 193-194 | 2 | new | in, 2026-12-23 |
| Shih Ba Ban Wu Yi (Eighteen Weapons) | 194-196 | 3 | new | in, 2026-12-23, as `Shih Ba Ban Wu Yi`; beside China 2 `Hand to Hand: Eighteen Weapons Kung Fu (Shih Ba Ban Wu Yi)` |
| Pao Pat Mei Kung Fu (Leopard Style) | 196-197 | 3 | N&S, light: Chi Katas at level picks | N&S row `Pao Pat Mei`, noted 2026-12-24 |
| Shao-Lin Kung Fu (Classic Style) | 197 | 3 | N&S, light: Chi Katas and Demon Hunter added | N&S row `Shao-Lin Kung Fu`, noted 2026-12-24; beside China 2 `Hand to Hand: Shao-Lin Kung Fu` |
| Snake Style Kung Fu (She Shen) | 198 | 1 | N&S, light: advanced Chi Mastery at level picks | N&S row `Snake Style Kung Fu`, noted 2026-12-24 |
| Tai-Chi Ch'uan (Exercise Style) | 198-199 | 2 | N&S, revised: 3 powers where N&S gives 2 | N&S row `Tai-Chi Ch'uan`, noted 2026-12-24; beside China 2 `Hand to Hand: Tai-Chi Ch'uan` |
| Tien-Hsueh Kung Fu (Touch Mastery), exclusive | 199-200 | 1 | N&S, light: Long-Distance Dim Mak option | N&S row `Tien-Hsueh`, noted 2026-12-24 |
| Tong Lun Kung Fu (Praying Mantis) | 200-201 | 3 | new | in, 2026-12-23 |
| Triad Assassin Training (Automatic Pistols) | 201-203 | 2 | new | in, 2026-12-23 |

Production held 7 of the 29, all from China 2 (`SELECT name, source_book FROM
skills WHERE name LIKE 'Hand to Hand%'` --remote, 22 rows). Those 7 are Rifts
adaptations, so for N&S play all 29 are gaps. The Triad Assassin's level table
restates the full bonuses at each level rather than adding to the last.

**What the first seven rows settled (2026-12-23, off renders).** A form is a
`martial_art_forms` row under its plain name (the table of migration 098), not
a `Hand to Hand:` skill as the extraction plan below has it. The book spells
one category both Zenjorike and Zenjoriki; the rows say Zenjoriki.

**Five katas are printed inside their forms and are not on the master list**, so
the 39 new powers counted below do not include them: Ba Gua Circle Kata and Pun
Gung Bi Weapon Kata (Ba Gua, 172), Greased Lightning, Kung Sao and Ni Huei
(Chao Ta, 175-177). Their rules are in the form descriptions. Each still needs
a `martial_art_powers` row, category `special_kata`, with `form` set to the
form's name; until then Chao Ta has none of its own katas to pick. Filed as
`BOOK-INGEST-AUDIT.md` F271 (2026-12-26).

What the rows cannot carry: Mudra picks, powers a form names outright, and a
category that opens at a later level (`BOOK-INGEST-AUDIT` `F194`); and Chi
doubled at a later level (`F195`). All of it is in each row's level notes.

**What the next four rows settled (2026-12-23, off renders).** Two readings
were chosen. Pao Chih's level 1 can be read as three picks with the Animus among
them; the row grants the Animus, on which every later level builds, and counts
three Chi Mastery picks beside it (192-193). Hsing-I's Crane Fist bonuses at
level 14 are stored as printed, in the level's note, though the form has no
Crane Fist (186). Hua Chin is in the Hsing-I row, not a power row. A later
level's flat pool gain (Hsing-I +5 S.D.C. at 6, Shan Tung +10 Chi at 8) is a
note as well (`F195`).

**What the last three rows settled (2026-12-23, off renders).** The Triad
Assassin's attacks, parry, dodge and roll are stored as the step from one level
to the next, so that they add up to the printed totals (2 attacks at level 1, 4
at 3, 5 at 7, 6 at 10, 7 at 13, 8 at 14). Its strike and damage figures belong
to a kind of pistol shot, so each level's note gives them whole
(`BOOK-INGEST-AUDIT` `F207`). Shih Ba Ban Wu Yi's +1 to strike and parry with
any weapon is in its introduction and not in its level table (194), so it is in
the description only.

Printed figures of the Triad Assassin that disagree with each other, kept as
printed for a later ruling (201-203): the Pistol Whip entry says 1D8 damage and
the level table 1D6 at first; pistol whip falls from +2 to strike at level 3 to
+1 at 4; at level 5 the single bursts rise and the simultaneous ones do not;
level 12 mentions no simultaneous burst; and the short burst is 3D6+3x2 at
level 13 and 3D6x2 at 12, 14 and 15.

**What the first eight reprints change (2026-12-24, off renders, against Revised
N&S 85-96).** Each held row keeps its N&S figures and its N&S citation, and its
`variant_note` lists what this book prints differently (Q4). This survey first
said that this book added Bok Pai's +4 Spd and +10 S.D.C.; it did not, because
Revised N&S p.85 prints both. The figures that differ, for a later ruling:

| form | printed | Mystic China | Revised N&S (the row) |
|---|---|---|---|
| Bok Pai | 175 | level 10: +1 parry and dodge; level 14: +1 Crane Fist damage | +2; +2 |
| Ch'in-Na | 178-179 | 2D4 printed as going to P.P., no S.D.C. bonus; probably a misprint | 2D4 S.D.C. |
| Choy-Li-Fut | 179-180 | fore-knuckle fist and roundhouse strike: 1D10 or 2D4+2 damage | 1D10 |
| Drunken Style | 180-181 | knockout/stun on a natural 19 or 20 at level 1 and again at 3; level 15: +2 to somersault, stagger, roll and back flip | at level 3 only; +1 |
| Kuo-Ch'uan | 186-187 | level 13: no knockout/stun | knockout/stun on a natural 18, 19 or 20 |
| Lee Kwan Choo | 187-188 | level 11: one more Martial Art Skill beside the +1 to leap | +1 to leap only |

The other differences are which power categories a pick offers (Chi Hsuan Men,
Fu-Chiao Pai and most of the above), weapon kata names, and a skill or a
language; they are in the notes only.

**What the last seven reprints change (2026-12-24, off renders, against Revised
N&S 96-109).** Stored the same way, as a `variant_note` and nothing else. The
figures that differ, for a later ruling:

| form | printed | Mystic China | Revised N&S (the row) |
|---|---|---|---|
| Mien-Ch'uan | 190 | a special attack added, Sticky Hands | none |
| Pao Pat Mei | 196 | level 1: no death blow | death blow on a natural 20 |
| Snake Style | 198 | level 2: no damage bonus; level 12: +2 parry and dodge | +1 damage; +1 |
| Tai-Chi Ch'uan | 198-199 | +2 P.P.; three powers from Chi Mastery and Specialty Katas at level 1; level 7: +2 strike | +1; two; +1 |
| Tien-Hsueh | 199-200 | level 2: no Dim Mak; level 9: Dim Mak on a natural 18 or better | Dim Mak at level 2; critical strike on 18 or better |

Monkey Style and Shao-Lin differ in their pick categories only. Snake Style's
M.E. and M.A. bonuses are printed "44" (198), in the page image too; that is
+4, as N&S prints. Of all 15, no reprint gives the years of study, the
trade of a power for a skill program, or the forms it shortens.

## Martial art powers by category — master list printed 149

**The survey extracted no per-power Chi or other costs.** The descriptions
print them once; an import reads them off the page (G2).

**In since 2026-12-24 (`~846`):** Advanced Atemi 7 and Advanced Chi Mastery
9 + 1, every figure read off renders of 149-156. No name was held before, so no
figure differs from production. No Advanced Atemi power prints a Chi cost.
Activate Negative Chi has a row of its own for its cost and damage, though 155
prints it as one use of Control Negative Chi (F222). Long-Distance Dim Mak is
barred to good alignments (152), which the picker does not enforce (F211).

**In since 2026-12-25 (`~852`):** Demon Hunter Body Hardening 7, Chi Katas 6,
Techniques 6 and Zenjoriki 3, every figure read off renders of 156-163. No name
was held before, so no figure differs from production, and none has a Chi cost.
Two Minds is number 4 of the Zenjoriki on 163, though the list omits it; Hsien
Hsia grants it at level 4. Mind Walk, number 2, is a note on the Ninjas &
Superspies row (`~853`), whose figures the two books print alike. Permanent
bonuses are in the descriptions only (F212). Two readings: the Chi Ball example
halves 25 to 13 and 13 to 6, rounding up once and down once (158), and is stored
as printed; Yin-Yang Kata is spelled Ying-Yang on the list.

| category | printed | new? | powers |
|---|---|---|---|
| Arts of Invisibility | — | N&S, not reprinted | 6: Stealth, Hiding, Vanishing, Disguise, Escape, Mystic Invisibility (N&S's Evasion is not listed) |
| Atemi | — | N&S, not reprinted | 7 |
| Advanced Atemi (Tien Hsueh) | 150-152 | **NEW, 7** | Enlightenment Strike, Blindness, Chi Block, Tien Hsueh Amnesia, Finger-Snap Tien Hsueh, Puppet Dance Tien Hsueh, Long-Distance Dim Mak |
| Chi Mastery | — | N&S, not reprinted | 12 |
| Advanced Chi Mastery | 153-156 | **NEW, 9 + 1** | Radiate Positive Chi, Heal the Mind, Chi Weight Control, Chi Overcharge, Fill Object with Chi, Divert Incoming Chi, Control Negative Chi, Negative Chi Polarity, Inflict Negative Chi Illness (several named illnesses, 156); and Activate Negative Chi (155), off the master list |
| Body Hardening | — | N&S, not reprinted | 7 |
| Demon Hunter Body Hardening Exercises | 156-157 | **NEW, 7** | Ao Dah Jong, Control Revulsion, Demon Wrestling, Feign Death/Coma/Unconscious, Eternal Clarity (Yung Chin), Laugh at Pain, Resist Chi Influence |
| Special Katas | — | N&S, not reprinted | 6 |
| Chi Katas | 157-159 | **NEW, 6** | Blind Man's Kata, Chi Ball Kata, Chi Defense Kata, Dragon Line Kata, Mending Chi Kata, Yin-Yang Kata |
| Martial Art Techniques | — | N&S, not reprinted | 6 |
| Additional Martial Art Techniques | 159-161 | **NEW, 6** | Eight Horse Stomp, Light Body Climbing, Sword Chi Technique, Sung Chi, Shift Internal Organs, Vital Harmony |
| Zenjoriki | — | N&S, not reprinted | 4 |
| Additional Zenjoriki (Xian Chi) | 161-163 | **NEW, 3 + Mind Walk** | Discorporate, Spirit Burst and, off the master list, Two Minds (163); Mind Walk (expanded) is a held N&S power |

**Corrected 2026-12-24:** the Demon Hunter exercises are 7, not 8. The text
layer breaks "Ao Dah Jong" in two on the list (149); 156 prints it as number 1
of 7.

**Corrected 2026-12-25:** Two Minds is a power the list and this survey had
missed, and Mind Walk is not a new one. The list names 38: 37 new and Mind Walk.
With Activate Negative Chi and Two Minds the book has **39 new** powers, 17 in
`~846` and 22 in `~852`. The 40 in the catalog diff below is the 2026-12-20
count. The 48 N&S powers the
list names belong to the N&S survey; they are N&S's 49 less Evasion. Cache
p150 is welded (both columns in one block), so the N&S category counts above
were read by name against the N&S survey, not by position. Hsing-I also grants Hua Chin, a Chi
ability defined inside the form (185-186), not on the list.

## Rules it adds or changes

- **Character creation (7).** 3D6 per attribute with an extra 1D6 on a 16-18;
  P.P.E. 2D6 unless the class says otherwise; hit points are P.E. plus 1D6;
  **Chi equals P.E.** after bonuses unless the class says otherwise. Any
  Revised N&S O.C.C. may be taken, BTS P.C.C.s with the GM's leave;
  alignments from N&S, BTS or any Palladium book except Revised Recon.
- **Chi Magic (68-71).** Spells fuelled by **P.P.E.**, like invocation, but a
  separate tradition: 15 levels with fixed costs; P.P.E. cannot be drawn from
  living beings, and there is no group or ritual casting (69); ley-line
  nexus points and calendar surges give little (69); P.P.E. can be bought and
  stored in containers. **Living Chi** spells (15) spend the caster's own Chi
  and risk losing it; **geomantic** spells (13) work on the flow of Chi in
  places and are the Fang Shih's only magic. Two conversion spells trade
  between the pools at 1 P.P.E. to 6 Chi. Against N&S, where Chi is only a
  martial artist's pool, this adds a spell system on top of it. Against
  Rifts spell magic, it shares the P.P.E. currency and nothing else: Western
  mages (BTS Arcanist, Rifts Ley Line Walker and the like) learn it at a third
  of the speed and rarely past 6th level, by the table on 71 (70).
- **Celestial Calligraphy (65-67).** A spell written on paper or jade is stored
  for anyone to release by burning it. The Tao Shih creates it; the
  Antiquarian can use and decipher it but not create it.
- **Alchemy and mudra (98-112).** Alchemy is lore with no statistics; its
  elixirs are plot devices. Mudra are 35 hand gestures, each costing Chi (0 to
  20), gated by the Meditation skill (12, 104). The Nei Chia Wu Shih, the Tao
  Shih, and forms listing mudra (An Yin) grant them. Freeze Mudra and Inflict
  Mudra of Immobility are Chi spells, not mudra.
- **Taoist alignment (8), optional.** A good alignment defined by 12
  behaviours, among them keeping one's word, cheating when necessary,
  refusing leadership and ignoring the law.
- **Money (24-26).** Prices in three currencies (US $, Yuan, HK $), four
  exchange rates, and a d100 world-economy table in 9 bands that moves them.
  Starting cash is per class.
- **The R.C.C.s (54-58).** Two playable beings made of Chi, both marked
  optional. Their pools replace hit points and P.P.E.
- **New power categories (149-163).** Advanced Atemi (Tien Hsueh), Advanced
  Chi Mastery, Demon Hunter Body Hardening, Chi Katas, and two extensions
  (Techniques, Zenjoriki). Several existing N&S forms gain level picks into
  them.
- **The forms' format against N&S.** The same structure as Revised N&S
  (cache `.cache/books/ninjas-and-superspies`, p083-p115), with three
  omissions: **no skill-cost line** (years of study, primary and secondary),
  no list of forms learned faster, and no clause trading powers for skill
  programs. The powers block is renamed *Martial Art Abilities and Powers*.
  Forms here are taken from class lists, not bought.
- **The XP tables (207).** Eight ladders shared by 13 classes; the three
  Chi-magic P.C.C.s share one, and the Reformed Demon's ends at 10th with a
  Special entry.

### Which system this content belongs to

**ninjas-and-superspies is primary.** The book is written for Revised Ninjas &
Superspies: creation defers to it (printed 7), the Jian Shih's optional form
is a Revised N&S form (44), every power not reprinted is in N&S (149), and some
combat moves exist only in N&S (167).

HU, BTS and Rifts appear only in references and conversion notes:

- **HU**: named as one creation source (7) and a W.P. source (12); cited for
  comparison only, for the Special Training character (54), invisibility
  (110) and intangibility (161).
- **BTS**: Archaeology (10), P.C.C. background (58), possession rules (136).
- **Rifts**: one-line notes only. Spell damage in M.D. (83); Hun Tun's Rifts
  effect (97); a 5,000 S.D.C. object is 50 M.D.C. (106); immortal powers in
  S.D.C. or M.D. (129-130); demon P.S. becomes supernatural (141-142); Chi
  Katas do M.D. to supernatural beings (159); weapon damage against the
  supernatural doubles in Rifts, BTS and HU (160); Western mages learning Chi
  Magic (70).

**No stat block uses an HU-only mechanic**, and none uses M.D.C.

Recommendation: every row from this book carries `system`
`ninjas-and-superspies`. HU can be admitted where a row is system-neutral,
for example skills through their `systems` list. **The catalog has no
ninjas-and-superspies system** (the values present on 2026-12-20 are rifts,
heroes-unlimited, nightbane, palladium-fantasy and both), so nothing here can
be imported before that system exists, and **the N&S survey is a
prerequisite**. The Rifts adaptations of this book's content already live
under `china-1` and `china-2`.

## Catalog diff

Run against **production** (`--remote`) on 2026-12-20, each table with
`node scripts/catalog-diff.mjs --remote --table <t> --entries <file>`,
near-matches hand-checked with one-line `q.mjs --remote` SELECTs. Verdicts:
**reuse** = the catalog row is the same thing; **Rifts only** = only a China
1/2 or other Rifts counterpart exists (M.D. or I.S.P. scaled, or reshaped),
which is a gap for S.D.C. play; **gap** = nothing.

| table | book holds | matched by the tool | reuse | Rifts only | true gaps |
|---|---|---|---|---|---|
| `imported_classes` | 13 | 4 | 0 | 8 | 5 (all 13 for N&S play) |
| `skills` | 45 | 28 | 35 | — | 10 |
| `spells` (Chi) | 86 | 1 (a false match) | 0 | 0 | 86 |
| `spells` (mudra) | 35 | 0 | 0 | 0 | 35 |
| `skills` (forms) | 29 | — | 0 | 7 | 22 (all 29 for N&S play) |
| martial art powers (class markdown) | 40 | — | 0 | 7 | 33 |
| `gear` | 127 | 2 | 25 (21 firm, 4 candidates) | — | 101, 1 disputed |
| `vehicles` | 17 | 1 | 14 | — | 3 |
| `creatures` / `notable_npcs` | 21 entries | 1 | 0 | 4 | 13; 4 have no stats |

### Classes

All 13 missing for N&S. Rifts-only counterparts: Chun Tzu, Jian Shih, Nei
Chia Wu Shih, Wai Chia Wu Shih, Blind Mystic (a false gap by name: the
catalog has `Blind Mystic (Mang Wu)`), Demon Hunter (`fu-yao-da-chia`,
confirm), Reformed Demon (`enlightened-demon`, confirm), Fox Spirit (a China 1
creature, no class). True gaps: Fang Shih, Tao Shih, Wu Shih, Antiquarian,
Capitalist Entrepreneur.

### Skills: 35 reuse, 10 gaps

Of the 28 tool matches, 11 are China 2 rows; the other 17 come from RUE, Rifts
Japan and the Rifts Skill List. Most are tagged `systems ["rifts"]` only, so
reuse means adding `ninjas-and-superspies` to `systems`. Four bases disagree:
Begging (book 8%+1%, catalog 30/3), Fasting (54%+4% vs 40/3), Archaeology
(35%+5% vs 20/5), Chinese Antiquarianism (35% vs 30%).

**Settled 2026-12-22 (`pal/data/mystic-china-skills`).** The four
disagreements are `ninjas-and-superspies` rows in `skill_system_bases` (Begging
8 +1, Fasting 54 +4, Archaeology 35 +5, Chinese Antiquarianism 35 +5), the
catalog's figures in each row's note; `skills.base` is unchanged (Nate's
ruling, 2026-12-20, newest book wins). Of the 35 reused rows, 31 carried a
`systems` array without the tag and now carry it; four (Language: Other,
W.P. Blunt, W.P. Chain, W.P. Knife) have `systems` NULL and already reach
every game. Two more figures differ and are **not stored**, left for a later
ruling: History, Chinese (book 45% +5%, catalog 40/5) and Language (Other
Oriental) as Language: Other (book 55% +5%, catalog 50/5). Two app gaps the
batch found are filed as `BOOK-INGEST-AUDIT.md` F184 (Chinese Language &
Literacy's four stages hold one base, Stage 2) and F185 (W.P. Weapon
Improvisation's chosen bonuses are notes).

True gaps: Oriental Philosophies, Chinese Language & Literacy (4 stages),
Chinese Calligraphic Codes & Code Breaking, W.P. Large Sword, W.P. Short Sword,
W.P. Weapon Improvisation, W.P. Demon Snare, Arm Wrestling, Read/Acquire Magic,
W.P. Shen Biau.

### Spells and mudra: 121 gaps

China 1 and 2 stored no Chi Magic and no mudra; the only spells citing them
are China 1's 24 demonic curses. `markdown LIKE '%Mudra%'` over live classes
returns nothing. Mudra were run both bare and as `Mudra: <name>`: 0 matches.

**In since 2026-12-25 (`~867`):** the 24 Chi spells of levels 1-3, eight at
each level (printed 72-79): 19 general (`chi-magic`), 3 geomantic
(`chi-geomantic`) and 2 Living Chi (`chi-living`). Each P.P.E. cost agrees
between the list by level (71) and the spell's own block. The gaps above are
the 2026-12-20 count, and 62 of the 86 spells are left.

Two places in that batch the book is at odds with itself or unclear, recorded
for a later ruling:

- **Exhale Obscuring Smoke (75)** limits sight to "three feet (0.3 m)"; the two
  units disagree. The row says 3 feet and gives no metric figure.
- **Inscribe Celestial Calligraphy (77)** prints its save vs magic as "12 or
  less on a 20 sided die", against the usual roll-high save. The row gives the
  printed figure and says it is as printed.

**In since 2026-12-25 (`~886`):** the 25 Chi spells of levels 4-7, seven, seven,
six and five (printed 79-86): 16 general, 4 geomantic and 5 Living Chi. Each
P.P.E. cost agrees between the list by level (71-72) and the spell's own block.
That leaves 37 of the 86 spells, levels 8-15.

Three places in that batch the book is at odds with itself, recorded for a later
ruling; each row says so in its `variant_note`:

- **Bring Forest to Life (84-85)** has a range of 40 feet in diameter, and 85
  gives a 20 foot radius, but the description speaks of each tree within forty
  feet. The row takes the range line.
- **Draw Alternate Line of Chi (83)** is headed Draw Alternate Line of Natural
  Chi. The row takes the list's name (72).
- **Mind Walk (84)** is Mind Walk Spell in the list (72). The row takes the
  heading's name.

**In since 2026-12-25 (`~893`):** the 21 Chi spells of levels 8-11, five, six,
five and five (printed 86-93): 13 general, 4 geomantic and 4 Living Chi. Each
P.P.E. cost agrees between the list by level (72) and the spell's own block.
That leaves 16 of the 86 spells, levels 12-15.

Five places in that batch the book is at odds with itself or unclear, recorded
for a later ruling. The first three are in the row's `variant_note`; the last
two are recorded only here:

- **Create Vajra (91)** has 6 hours and 50 P.P.E. per pair of points in its
  block, but a week and 280 P.P.E. per pair in its description. The row takes
  the block.
- **Evoke Animus of Elemental Fire (89)** is worded differently in the list
  (72). The row takes the heading's name.
- **Sense Yuan Chi (91)** is headed Sense Yuan Chi (Sense Age). The row takes
  the list's name (72).
- **Exorcism (87)** has a range of self or one other, but the description
  speaks only of the caster's body. The row gives the range line.
- **Evoke Animus of Elemental Metal (90)** has a garbled example of how the
  Animus loses Chi with its S.D.C. The row says only that the loss is in
  proportion.

**In since 2026-12-25 (`~899`):** the last 16 Chi spells, levels 12-15, five,
four, four and three (printed 93-98): 10 general, 2 geomantic and 4 Living Chi.
Each P.P.E. cost agrees between the list by level (72) and the spell's own
block. All 86 are in: 58 general, 13 geomantic and 15 Living Chi.

Six places in that batch the book is at odds with itself, recorded for a later
ruling; each row says so in its `variant_note`:

- **Chi Cache (95)** is headed Living Chi, but the list (72) does not give it
  the asterisk of a Living Chi spell. The row is filed `chi-magic`.
- **Five names** are worded differently in the heading, and the row takes the
  list's name (72): Impose Moving Area of Non-Ignition (93), Summon and Control
  Infernal Entity (94), Draw Helix of Dragon Summoning/Control (95), Draw Yin
  Yang (97) and Enter Divine Realm of Jade Emperor (97).

**In since 2026-12-26 (`~908`):** the last 19 mudra, printed 108-112: four of
Protection, ten of Evocation and five for the Manipulation of Objects. Each Chi
cost agrees between the list by type (103-104) and the mudra's own entry. All 35
are in.

Three places in that batch the book is at odds with itself or unclear, recorded
for a later ruling; each row says so in its `variant_note`:

- **Subtracting Oneself from the Sight of Others (108)** gives a 75% chance of
  going unnoticed, then says the chance of detection drops to 50% when moving
  slowly. The row reads that as 50% unnoticed.
- **Terrible Anger (109)** has a Chinese name of Chin Rang Yin in its heading and
  Chin Kang Yin in the list (103). The row takes the list.
- **Release of Restrained Chi (110)** has a garbled Chinese name in its heading,
  on the render too, so the row takes the list's Kai Chi Yin. Its duration is per
  "level of attainment", read as level of experience.

### Gear, vehicles, creatures

China 2's 97 gear rows are all M.D. magic, Geofront or Green Scarf gear; none
of this book's ancient weapons or modern guns is there. Of the 101 gear gaps,
22 are guns, 2 ammunition, 28 ancient weapons, and **about 25 are price-list
lore** (cost of living, trade goods, Hell Money, visas) that may not belong in
`gear` at all (Q6). Vehicle gaps: Mountain Bicycle, Junk or Small Cargo Ship,
Cargo Aircraft. Creature gaps: Angry Po Spirit; Brass Snakes, Iron Dogs,
Quicksilver Monkeys, Copper Pigeons, Black Steel Centipede, White Lead
Leopards; Typical Infernal, Horned Usher, Demon Overlord; William Davis Ko and
Bo Nan Mihn (`notable_npcs`); Jiang the laboratory cat.

**In since 2026-12-26 (`~914`, `~912`):** 29 gear rows from the documents,
clothing, electronics and equipment of printed 26-28, and the three vehicles of
printed 28, each figure read off renders. The cost is the US price; the yuan and
Hong Kong prices are in `cost_note`. Fake Civilian I.D. and Binoculars match
Rifts rows only, which this system does not reach, so they have their own.

Not written, because a row this system reaches holds the same thing: Reversible
Suit, Nerve Gas Protection, Designer Pockets and Fake Wound Capsules (Ninjas &
Superspies p.156-157), and the `heroes-unlimited` and `nightbane` rows that
`~914` lists. Figures that differ from the held row, for a later ruling:

| item | printed | Mystic China | the held row |
|---|---|---|---|
| Professional Medical Kit | 28 | $2,000, drugs for 16 patients | HU: $200, six doses of each drug |
| Designer Pockets | 27 | $100 | N&S: $50 |

Bullet-Proofing (27; A.R. 13, 40 S.D.C., $2,500) is a row of its own, not the
concealed Body Armor of N&S p.157 (A.R. 12, $4,000).

**Still a gap:** three machines of printed 28 match only `rifts` and
`dead-reign` rows, which a Ninjas & Superspies character does not reach. The
2026-12-20 count of 14 held vehicles included them, so they were not written:

| item | US | yuan | HK | capacity |
|---|---|---|---|---|
| Street Bicycle | $150 | 300 | $750 | - |
| Rowboat, Dinghy or Inflatable | $1,000 | 1,600 | $7,000 | eight people, or four with heavy gear |
| Ocean-Going Sailboat or Yacht | $500,000 | 1,000,000 | $6,000,000 | eight people, three months of supplies |

**In since 2026-12-26 (`~915`):** 19 gear rows from printed 29: 17 of the 24
modern guns and 2 of the 4 ammunition entries, each figure read off renders.
Ammunition is stored per 100 rounds, as the held rows are; the book prices it by
the bullet. The other seven guns and two ammunition entries are held by rows
this system reaches:

- Ninjas & Superspies p.155 holds six guns with the same damage and US price:
  .22 Magnum Advantage 422, .38 Special Single Shot Derringer, the 9 mm, .45
  Magnum and .30-06 tube guns, and the Throw-Away Automatic Pistol. That core
  import came after the 2026-12-20 count of 22 gun gaps.
- `heroes-unlimited` and `nightbane` hold Browning High Power 9 mm (as Browning
  GP 35) and the standard pistol and rifle ammunition, by caliber.

Colt .45 Automatic Pistol (Used) prints 2D6 on the render, so it is a row of its
own and not the .45 Colt (4D6). Figures that differ from the held row, for a
later ruling:

| item | printed | Mystic China | the held row |
|---|---|---|---|
| Browning High Power 9 mm | 29 | $750 | HU and Nightbane, Browning GP 35: $590 |
| Standard Pistol Ammunition | 29 | $0.20 a bullet, $20 per 100 | HU and Nightbane: $12 to $32 per 100, by caliber |
| Standard Rifle Ammunition | 29 | $0.40 a bullet, $40 per 100 | HU and Nightbane: $40 (5.56mm), $48 (7.62mm) per 100 |

**In since 2026-12-26 (`~921`):** 38 gear rows from 23 of the 31 headed entries
of printed 30-35, each figure read off renders. A variant with its own damage or
price has its own row. The cost is the low end of a printed range, and the whole
range is in `cost_note`. The other eight entries are held by rows this system
reaches, so the 2026-12-20 count of 28 ancient-weapon gaps was too high: the
Ninjas & Superspies core import came after it. The held rows and their figures,
the differing ones for a later ruling:

| item | printed | Mystic China | the held row |
|---|---|---|---|
| Da Kan Dau (Short Sword) | 31 | $130 each | N&S p.145, Butterfly Knives: $130 each, 1D6+1; no difference |
| Gen (Sai) | 31-32 | $50 to $200 a pair; 1D6 a thrust, 1D4 for a pommel side strike | HU p.195, Jitte or Sai: $50 a pair, 1D6 |
| Gieh Bian (Whip) | 32 | $175 to $500; 2D8 or 4D4 | N&S p.146, Steel Whip: $400, 2D6 |
| Mei Far Chen (Blowpipe) | 32 | $15 to $50; one point plus poison; 20 ft | HU p.195, Blow Gun: $45, no damage of its own, 50 ft |
| Shan Gieh Kun (Nunchuk) | 33 | $150; 2D4+2 | HU p.196, Sa Tjat Koen: $150, 1D10 |
| Lo Han Chain (Throwing) | 34 | under $10; 1D4 | N&S p.145, Coins (sharpened): the coin's value plus $3, 1D4 |
| Shao Tzu (Flail) | 34 | $100 to $200; 2D6 | HU p.193-194, Flail: $355, 2-12 |
| Shi-Zi Jen (Sword) | 34 | $250 to $15,000; 2D6, 3D6 for the highest quality | N&S p.145, Lion Head Sword: $250 to $15,000, 2D6 to 3D6; no difference |

Two places the book is at odds with itself or silent, recorded for a later
ruling; each row says so:

- **Mao Chiang (31)** prints no damage, so its column is empty. The Chiang, which
  it is otherwise the same as, does 2D6.
- **Chiang Zhu (31)** prints $500, though its own text calls it incredibly cheap.
  The row takes the $500.

Pi Bian of tendons (33) is stored at $235: the printed $60 plus the printed $175.

**In since 2026-12-26 (`~923`):** 8 `creatures` rows with 12 attacks, each
figure read off renders: the three wandering infernals (134-136), Angry Po
Spirit, Bodiless Ghost and Possessive Entity; the Fox Spirit (54-56); and four
of the six servitors (136-141), Brass Snakes, Iron Dogs, Quicksilver Monkeys and
Copper Pigeons. All are S.D.C. Only `Fox Spirit` is a held name (China 1,
`rifts`), so only that row takes the suffix, `Fox Spirit (Mystic China)`.
Production holds no Bodiless Ghost or Possessive Entity (asked `--remote`
2026-12-26), so the 2026-12-20 table's four Rifts counterparts were too many;
the nearest names are the Possessing Entity rows of `rifts` and
`beyond-the-supernatural`, which are other beings. The Fox Spirit creature row
is not its R.C.C., which is still to come. Chi has no creature column, so it is
in `pools_note` (`BOOK-INGEST-AUDIT.md` F248).

One place the book is at odds with itself, recorded for a later ruling and said
in the row: **Quicksilver Monkeys (139-140)** take about three seconds to re-form
from a pool in the stat block, and an instant in the text.

**In since 2026-12-26 (`~925`):** 5 `creatures` rows with 7 attacks, each
figure read off renders: the last two servitors (141-143), Black Steel Centipede
and White Lead Leopards; and the three typical demons (143-146), Typical
Infernal, Horned Usher and Demon Overlord. All are S.D.C., and none was a held
name (asked `--remote` 2026-12-26). The strengths, weaknesses, special powers
and ranks of Infernals (143-144) are on the Typical Infernal row, and the other
two rows point to it. Chi is in `pools_note` here too (F248).

Two places the book is unclear, recorded for a later ruling and said in the rows:

- **Demon Overlord (145)** calls every attribute but I.Q. standard for Infernals,
  yet prints P.E. 3D6+20 where the Typical Infernal (143) has 3D6+15. The row
  takes the Overlord's own 3D6+20.
- **Horned Usher and Demon Overlord (145)** print bonuses without saying whether
  they replace the standard Infernal ones or add to them. The rows carry the
  printed figures alone and name the standard ones in `bonuses_note`.

### False gaps and false matches

| book prints | catalog holds | action |
|---|---|---|
| Mang Wu (Blind Mystic) | `Blind Mystic (Mang Wu)` (China 2, Rifts) | Rifts counterpart; N&S row is new |
| Artistic Calligraphy | Calligraphy (RUE) | reuse; the book says it is N&S Calligraphy renamed |
| Wei Qi or Go | Go (Rifts Japan) | reuse |
| Chemistry - Chinese Alchemical | Chinese Alchemy (China 2) | reuse |
| Chinese History | History, Chinese (China 2, 40/5; book 45/5) | reuse; base disagrees |
| W.P. Polearm / W.P. Crossbow | W.P. Pole Arm / W.P. Cross Bow | reuse |
| Language (Other Oriental) | Language: Other (50/5; book 55/5) | reuse, a judgement call |
| Exorcism (Chi, L8, 28 P.P.E.) | Exorcism (RUE invocation, L8, 30 P.P.E.) | **false match**: a different tradition; new row |
| Medical Aid Kit | Medical Bag (HU, the same contents and $275; corrected 2026-12-26 from First-Aid Kit) | reuse |
| Portable Bio-Lab | Portable Laboratory | reuse, probable |
| Nightsight | Night Sight Goggles | reuse, probable |
| Backpack, Nylon / Sleeping Bag, Basic / Flashlight, Utility | Back Pack / Sleeping Bag / Flashlight (HU) | reuse |
| Handcuffs, Standard / Lock Pick Set, Basic | Handcuffs - Regular / Basic Lock Pick Set (HU) | reuse |
| Video Camera / Ear Mike Radio / Two-Way Field Radio | Video Camera with Tripod / Ear Mike Radio Receiver and Transmitter / Field Radio | reuse |
| Micro-Cassette Tape Recorder / 35 mm Camera, Tourist Quality | Tape Recorder / 35mm Camera | reuse |
| Smoke Grenade/Generator | Smoke Grenade | reuse |
| Standard Pistol / Rifle Ammunition | the HU 9mm, 5.56mm, 7.62mm rows | reuse; the book's rows are generic |
| Browning High Power 9 mm | Browning GP 35 (HU) | reuse, the same pistol |
| Colt .45 Automatic Pistol (Used) | .45 Colt (HU, 4D6) | **not** the same: the render prints 2D6; new row (2026-12-26) |
| Gen (Sai) / Mei Far Chen (Blowpipe) | Jitte or Sai / Blow Gun (HU) | reuse |
| Shao Tzu (Flail) | Flail (HU) | reuse (2026-12-26) |
| Fake Civilian I.D. / Fake Wound Capsules | Fake Identification (Psyscape, Rifts-tagged) / Fake Wounding (N&S) | the I.D. has a new row; the capsules reuse the N&S row (2026-12-26) |
| Compact Car / Luxury Car / Four-Wheel Drive / Quarter Ton Truck / Motorbike / airplanes / Private Jet | Compact / Luxury Sedan / Jeep / .25 Ton Truck / Motorcycle - Light/Medium / Single and Twin Engine / Small Jet (HU) | reuse |
| Utility Van | Mini Van or Full-Size Van (HU) | reuse; pick one |
| Street Bicycle / Rowboat / Sailboat or Yacht | Rifts-tagged gear rows (RUE, Underseas) | **not reachable** from this system, so still a gap (2026-12-26) |
| Shan Gieh Kun (2D4+2) | Nunchaku (HU 1D8); Sa Tjat Koen (HU 1D10) | **not** the Nunchaku but a three-section staff, which is Sa Tjat Koen: reuse (corrected 2026-12-26 from a new row) |
| Jiu Long Bar (3D6+1) | Trident (HU 1D8) | new row |
| Liang Hsiung Kung Fu (Demon Combat) | `Hand to Hand: Demon Combat` (Lemuria) | **not** the same form; new row |
| Fox Spirit (R.C.C.) | Fox Spirit creature (China 1, M.D.C.) | Rifts counterpart; new creature row (2026-12-26), and a new class |
| Yen Lo Wang, Tai Shan Chun Wang | Yen Lo, Tai Shan Chun (`notable_npcs`, China 1) | nothing to import: no stats here |

**Conventions this import would establish:** the first `ninjas-and-superspies`
rows; the first spells costed partly in Chi (Convert Chi to P.P.E., 1 P.P.E. or
6 Chi); the first mudra; the first forms with no skill cost.

## Extraction plan

**Proposed, and gated on the ninjas-and-superspies system existing** (the N&S
survey and its system rows first). Nothing below runs before that.

1. **Skills**: the 10 gaps, and `ninjas-and-superspies` added to `systems` on
   the 35 reused rows, settling the four base disagreements first.
2. **Martial art forms**: the 14 new forms as skills with their level 1-15
   tables; the 15 N&S reprints belong to the N&S import, with this book's
   revisions recorded against them (Bok Pai, Tai-Chi, the Demon Hunter and
   Chi Kata options).
3. **Martial art powers**: the 39 new powers, costs read off the page (G2),
   wherever the N&S import puts power definitions.
4. **Classes**: all 13, with ids distinct from the China 2 rows (Q3).
5. **Chi spells and mudra**: 86 spells and 35 mudra, once the tradition and
   the Chi cost have a home (G1, Q2).
6. **Gear and vehicles**: about 76 gear rows (101 gaps less the price-list
   lore) and 3 vehicles, after the Colt .45 render.
7. **Creatures**: Angry Po Spirit, the 6 servitors, the 3 typical demons; and
   the three Rifts-only infernals as N&S rows if Q5 says so.

Every bold figure (I.Q. requirements, some costs) is read from a render, not
the text layer (G5).

What is deliberately left, with the reason for each:

- **The 10 immortal templates** (113-133) — NPC-only by the book's rule (114),
  no stat blocks.
- **The introductory scenario** (204-207), its 3 stat blocks and 4 NPCs —
  adventure content (Q7).
- **The Yama Kings** (147) — named without stats; all ten are deferred to a
  later book.
- **Chinese Alchemy** (98-103) — lore with no stats, prices or formulas.
- **The GM section and money tables** (13-26) — lore and price lists; the d100
  economy table is a rule, not a row.
- **The 48 N&S powers** named on the master list — the N&S survey's.

## Gaps to file

1. **G1. Chi Magic is a separate tradition fuelled by P.P.E.** Its spells cost
   P.P.E. but follow other rules (no draw from the living, no ritual casting,
   15 levels; 68-71). The catalog has no tradition for it, and an unprefixed
   row collides (Exorcism: RUE L8 30 P.P.E., Chi L8 28 P.P.E.). It needs a
   `Chi Magic:` namespace or tradition, like the other spell traditions.
2. **G2. Chi spell and power costs.** Convert Chi to P.P.E. costs 1 P.P.E. or 6
   Chi, and Living Chi spells spend the caster's Chi on top of P.P.E.; the
   spells table carries P.P.E. only. The 35 mudra cost Chi alone (0-20,
   103-104). The 39 new powers' costs were not extracted by the survey;
   the first 17 were on 2026-12-24, and the other 22 have none (2026-12-25).
   Filed for the spells on 2026-12-25 as `BOOK-INGEST-AUDIT.md` F230, and
   extended there to the mudra the same day.
3. **G3. A frozen martial-art level.** The Antiquarian rolls a fixed form level
   once (49-52) and the Wu Shih's form stays at 3rd (67-68); neither
   advances. The creator advances a form with the class. Since then a class
   can freeze its forms at a level (`martial_arts.form_level`), but not at a
   rolled one: `BOOK-INGEST-AUDIT.md` F263 (2026-12-26).
4. **G4. R.C.C.s on an O.C.C.-only system.** N&S has O.C.C.s only; this book
   adds two optional R.C.C.s made of Chi, with no hit points or P.P.E. (Fox
   Spirit) or skills lost on a change of state (Reformed Demon, 54-58). It
   also adds P.C.C.s.
5. **G5. Text-layer bold-glyph loss.** Every I.Q. in the attribute
   requirements and some costs are absent from the text layer (mudra 12 and
   16 were found only on a render of printed 103; the Blind Mystic's money is
   illegible). An import must read those figures off renders.
6. **G6. Forms with no skill cost.** None of the 29 forms prints the N&S years
   of study; forms come from class lists. A form row here has no cost to
   carry.
7. **G7. No ninjas-and-superspies system in the catalog** (2026-12-20). Every
   row here waits on it.

Not filed in `BOOK-INGEST-AUDIT.md` by this survey.

## Questions for Nate

1. **Tag this book `ninjas-and-superspies`, with HU only through `systems` on
   neutral rows?** Recommend yes; it is written for Revised N&S and uses no
   HU-only mechanic. **Ruled 2026-12-20: as recommended, see *Rulings*.**
2. **Chi spells and mudra: rows in `spells` under `Chi Magic:` and `Mudra:`
   namespaces, with the Chi cost in the description until a column exists?**
   Recommend yes; a Chi cost column is a `schema-change` worth its own PR
   once both N&S and this book need it. **Ruled 2026-12-20: as recommended, see *Rulings*.**
3. **Class ids for the five classes China 2 already holds?** Recommend an
   `ns-` prefix (`ns-chun-tzu`), and the same for all 13 so the book reads as
   one set. **Ruled 2026-12-20: as recommended, see *Rulings*.**
4. **The 15 reprinted forms: N&S rows citing N&S, with this book's revisions
   as notes?** Recommend yes; this book adds only the 14 new forms. **Ruled 2026-12-20: as recommended, see *Rulings*.**
5. **Fox Spirit, Bodiless Ghosts, Possessive Entities: new S.D.C. rows beside
   the Rifts M.D.C. ones?** Recommend yes, citing this book; the Rifts rows
   stay as they are. **Ruled 2026-12-20: as recommended, see *Rulings*.**
6. **Price-list lore (cost of living, trade goods, Hell Money, visas) in
   `gear`?** Recommend leaving it out, as with other books' price tables. **Ruled 2026-12-20: as recommended, see *Rulings*.**
7. **The scenario's three stat blocks?** Recommend leaving them with the
   scenario. **Ruled 2026-12-20: as recommended, see *Rulings*.**

## Rulings

Nate, 2026-12-20, each taken as this survey recommended:

- **System value `ninjas-and-superspies`; this book sits under it** (Q1). No separate value for Mystic China.
- **Ninjas & Superspies gets its own martial-art rows**, not the Rifts China 2 / Japan ones (ruled on the core survey's Q2). This book's 29 forms and its new martial-art powers join those `ninjas-and-superspies` rows.
- **Chi spells and mudra are `spells` rows under the `Chi Magic:` and `Mudra:` namespaces** (Q2). The Chi cost goes in the description until a Chi cost column lands in its own `schema-change` PR.
- **All 13 class ids take an `ns-` prefix** (Q3), such as `ns-chun-tzu`, so the five China 2 already holds do not collide and the book reads as one set.
- **The 15 reprinted forms are the N&S rows citing N&S, with this book's revisions as notes** (Q4). This book adds only its 14 new forms.
- **Fox Spirit, Bodiless Ghosts and Possessive Entities get new S.D.C. rows citing this book** (Q5). The Rifts M.D.C. rows stay as they are.
- **Price-list lore stays out of `gear`** (Q6): cost of living, trade goods, Hell Money and visas, as with other books' price tables.
- **The scenario's three stat blocks stay with the scenario** (Q7) and are not imported.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-20 | `pal/docs/ninjas-and-superspies-survey` | cache built (210 pp, text layer); `mystic-china` registered in `books.json`; survey written; offset +1 verified by folio |
| 2026-12-22 | `pal/data/mystic-china-skills` | `~706`: the 10 new skills, tagged `["ninjas-and-superspies"]`; `~707`: the tag appended to 31 held skills, and 4 `ninjas-and-superspies` `skill_system_bases` figures, 3 of them citing this book (Begging replaces the Ninjas & Superspies row; Fasting is the same 54/4 there, so that row keeps its citation); both applied `--remote` before the merge; findings F184, F185 filed |
| 2026-12-23 | `pal/data/mystic-china-forms-an-yin-to-hsien-hsia` | `~773`: 7 `martial_art_forms` rows, the first of any book: An Yin, Ba Gua, Bak Mei, Chao Ta, Gui Long, Han Yu and Hsien Hsia (171-177, 182-185); applied `--remote` before the merge; findings F194, F195 filed |
| 2026-12-23 | `pal/data/mystic-china-forms-hsing-i-to-shan-tung` | `~802`: 4 `martial_art_forms` rows: Hsing-I, Liang Hsiung, Pao Chih and Shan Tung (185-186, 188-190, 192-194), 11 of this book's 14; applied `--remote` before the merge; F194 and F195 extended |
| 2026-12-23 | `pal/data/mystic-china-forms-shih-ba-ban-to-triad` | `~808`: 3 `martial_art_forms` rows: Shih Ba Ban Wu Yi, Tong Lun and Triad Assassin (194-196, 200-203), the last of this book's 14 new forms; applied `--remote` before the merge; finding F207 filed |
| 2026-12-24 | `pal/data/mystic-china-form-reprints-a` | `~812`: a `variant_note` on 8 Ninjas & Superspies `martial_art_forms` rows, Bok Pai to Lee Kwan Choo (174-175, 177-182, 186-188), 8 of the 15 reprints; no row added and no figure changed; applied `--remote` before the merge; no finding filed |
| 2026-12-24 | `pal/data/mystic-china-form-reprints-b` | `~823`: a `variant_note` on 7 Ninjas & Superspies `martial_art_forms` rows, Mien-Ch'uan to Tien-Hsueh (190-192, 196-200), the last of the 15 reprints; no row added and no figure changed; applied `--remote` before the merge; no finding filed |
| 2026-12-24 | `pal/data/mystic-china-powers-adv-atemi-chi` | `~846`: 17 `martial_art_powers` rows, the first of this book: Advanced Atemi 7 (150-152) and Advanced Chi Mastery 10 (153-156), 17 of its 39; applied `--remote` before the merge; finding F222 filed, F211 extended |
| 2026-12-25 | `pal/data/mystic-china-powers-demon-kata-tech-zen` | `~852`: 22 `martial_art_powers` rows, the last of this book's 39: Demon Hunter Body Hardening 7 (156-157), Chi Katas 6 (157-159), Techniques 6 (159-161) and Zenjoriki 3 (161-163); `~853`: a `variant_note` on the Ninjas & Superspies Mind Walk row, no figure changed; both applied `--remote` before the merge; no finding filed, F212 extended |
| 2026-12-25 | `pal/data/mystic-china-chi-spells-1-3` | `~867`: 24 `spells` rows, the first Chi Magic: levels 1-3, eight at each (72-79), 24 of this book's 86; catalog `spells` citing this book 0 to 24; applied `--remote` before the merge; finding F230 filed |
| 2026-12-25 | `pal/data/mystic-china-chi-spells-4-7` | `~886`: 25 `spells` rows, levels 4-7 (79-86), 49 of this book's 86; catalog `spells` citing this book 24 to 49; applied `--remote` before the merge; no finding filed, F230 extended |
| 2026-12-25 | `pal/data/mystic-china-chi-spells-8-11` | `~893`: 21 `spells` rows, levels 8-11 (86-93), 70 of this book's 86; catalog `spells` citing this book 49 to 70; applied `--remote` before the merge; no finding filed, F230 extended |
| 2026-12-25 | `pal/data/mystic-china-chi-spells-12-15` | `~899`: 16 `spells` rows, levels 12-15 (93-98), the last of this book's 86; catalog `spells` citing this book 70 to 86; applied `--remote` before the merge; no finding filed, F230 extended |
| 2026-12-25 | `pal/data/mystic-china-mudra-a` | `~905`: 16 `spells` rows, the ten mudra of Self-Possession and the first six of Protection (104-107), 16 of this book's 35; catalog `spells` citing this book 86 to 102; applied `--remote` before the merge; finding F240 filed, F230 extended |
| 2026-12-26 | `pal/data/mystic-china-mudra-b` | `~908`: 19 `spells` rows, the last four mudra of Protection, the ten of Evocation and the five for the Manipulation of Objects (108-112), the last of this book's 35; catalog `spells` citing this book 102 to 121; applied `--remote` before the merge; no finding filed, F230 and F240 extended |
| 2026-12-26 | `pal/data/mystic-china-gear-equipment-vehicles` | `~914`: 29 `gear` rows, the documents, outfits, two clothing gimmicks, electronics and equipment of printed 26-28; `~912`: 3 `vehicles` rows, Mountain Bicycle, Junk or Small Cargo Ship and Cargo Aircraft (28); catalog `gear` citing this book 0 to 29 and `vehicles` 0 to 3; both applied `--remote` before the merge; no finding filed |
| 2026-12-26 | `pal/data/mystic-china-gear-modern-weapons` | `~915`: 19 `gear` rows, 17 modern guns and 2 ammunition entries of printed 29; catalog `gear` citing this book 29 to 48; applied `--remote` before the merge; no finding filed |
| 2026-12-26 | `pal/data/mystic-china-gear-ancient-weapons` | `~921`: 38 `gear` rows, 23 of the 31 weapons of ancient China (30-35), the other eight being held; catalog `gear` citing this book 48 to 86; applied `--remote` before the merge; no finding filed |
| 2026-12-26 | `pal/data/mystic-china-creatures-a` | `~923`: 8 `creatures` rows with 12 `stat_attacks`, the three wandering infernals (134-136), the Fox Spirit (54-56) and four servitors (136-141); catalog `creatures` citing this book 0 to 8; applied `--remote` before the merge; finding F248 filed |
| 2026-12-26 | `pal/data/mystic-china-creatures-b` | `~925`: 5 `creatures` rows with 7 `stat_attacks`, the last two servitors (141-143) and the three typical demons (143-146); catalog `creatures` citing this book 8 to 13; applied `--remote` before the merge; no finding filed, F248 extended |
| 2026-12-26 | `pal/data/mystic-china-classes-chun-tzu-hunter` | `add-ns-chun-tzu-class.sql` and `add-ns-demon-hunter-class.sql`: 2 `imported_classes` rows, `ns-chun-tzu` (36, 38) and `ns-demon-hunter` (38-42), the first 2 of this book's 13; ladders off printed 207; classes citing this book 0 to 2; applied `--remote` before the merge; finding F258 filed, F195 and F244 extended |
| 2026-12-26 | `pal/data/mystic-china-classes-jian-nei-wai` | `add-ns-jian-shih-class.sql`, `add-ns-nei-chia-wu-shih-class.sql` and `add-ns-wai-chia-wu-shih-class.sql`: 3 `imported_classes` rows, `ns-jian-shih` (43-45), `ns-nei-chia-wu-shih` (45, 47) and `ns-wai-chia-wu-shih` (47-49), 5 of this book's 13; ladders off printed 207; classes citing this book 2 to 5; applied `--remote` before the merge; finding F262 filed, F195 and F258 extended |
| 2026-12-26 | `pal/data/mystic-china-classes-antiquarian` | `add-ns-antiquarian-class.sql` and `add-ns-capitalist-entrepreneur-class.sql`: 2 `imported_classes` rows, `ns-antiquarian` (49-52) and `ns-capitalist-entrepreneur` (52-54), 7 of this book's 13; ladder off printed 207; classes citing this book 5 to 7; applied `--remote` before the merge; findings F263, F264 and F265 filed, F244 extended |
| 2026-12-26 | `pal/data/mystic-china-classes-fox-spirit-demon` | `add-ns-fox-spirit-class.sql` and `add-ns-reformed-demon-class.sql`: 2 `imported_classes` rows, `ns-fox-spirit` (54-56) and `ns-reformed-demon` (56-58), 9 of this book's 13; ladders off printed 207; classes citing this book 7 to 9; applied `--remote` before the merge; findings F266, F267, F268 and F269 filed, F195 and F244 extended |
| 2026-12-26 | `pal/data/mystic-china-classes-mang-wu-fang-shih` | `add-ns-blind-mystic-class.sql` and `add-ns-fang-shih-class.sql`: 2 `imported_classes` rows, `ns-blind-mystic` (58-61) and `ns-fang-shih` (61-63), 11 of this book's 13; ladders off printed 207; classes citing this book 9 to 11; applied `--remote` before the merge; finding F270 filed, F195, F258 and F265 extended |
| 2026-12-26 | `pal/data/mystic-china-classes-tao-shih-wu-shih` | `add-ns-tao-shih-class.sql` and `add-ns-wu-shih-class.sql`: 2 `imported_classes` rows, `ns-tao-shih` (63-66) and `ns-wu-shih` (67-68), the last of this book's 13; ladder off printed 207; classes citing this book 11 to 13; applied `--remote` before the merge; finding F271 filed, F195 extended |

### Figures left for a ruling

- **Chinese History.** This book prints a base of 45%; the catalog's
  `History, Chinese` holds 40%. The Chun Tzu's +5% was added to the catalog's
  figure, so the class states 45% where the book's own sum is 50%
  (2026-12-26). The Antiquarian's +5% (printed 50) was added the same way.
- **Bicycle.** Printed 48 makes it a new skill that costs any other class two
  selections. The catalog's `Bicycling` is not tagged
  `ninjas-and-superspies`, so the Wai Chia Wu Shih is granted it by name and
  no other class of this game is offered it (2026-12-26).
- **The Reformed Demon's human S.D.C.** Printed 57 gives the human form a base
  of 30 S.D.C., and the Chi note beside it says the base 20 S.D.C. is taken out
  of Chi. The class stores 30 and its ability states both, for the G.M. to
  settle (2026-12-26).
- **Play Musical Instrument.** The Blind Mystic is given it at +10% (printed
  60), and neither this book nor Ninjas & Superspies prints a base. The class
  states 45%, the catalog's 35% plus the bonus. The catalog row is not tagged
  `ninjas-and-superspies`, so it is granted by name and no other class of this
  game is offered it (2026-12-26).
- **The Blind Mystic's 7th experience band.** Printed 207 makes it 33,601 to
  36,600, only 3,000 wide between bands of 10,000 and 20,000. It is stored as
  printed (2026-12-26).
- **Two starting-spell bands that do not add up.** The Tao Shih's 96-00 (printed
  65) splits into 17 spells and is totaled as 19. The Wu Shih's 76-80 (printed
  68) splits into 15 and is totaled as 16. The classes store the splits
  (2026-12-26).
- **Chinese History, a third time.** The Tao Shih's +10% was added to the
  catalog's 40%, so the class states 50% where the book's own sum is 55%
  (2026-12-26).
- **Research.** The Wu Shih is given it at +15% (printed 67), and neither this
  book nor Ninjas & Superspies prints a base. The class states 55%, the
  catalog's 40% plus the bonus (2026-12-26).

### What remains

`node scripts/source-coverage.mjs --remote` (2026-12-20,
`WORKSHOP_OCR_CACHE=C:/Users/natha/Projects/nates-apps/.cache/books`) prints
**no per-book line for `mystic-china`**: no production row cites it. Its cache
is listed as present.

```
caches:       84 of 86 registered books present; ... mystic-china (210), ...
```

```
BACKLOG       rows an importer created and nobody finished
  gear stubs            13   description still says STUB — created by class import
  skill stubs            6   created by an import and never given a base %, a bonus or a note
  spell stubs           58   level 0 and 0 P.P.E.
  psionic stubs          3   0 I.S.P.
  spell text missing     1   nothing for the codex to show
  psionic text missing   0   nothing for the codex to show
```

The survey moved none of these counts (2026-12-20); the skills batch
(2026-12-22) wrote no stub. The first 16 mudra raise `spell stubs` from 58 to
74, the last 19 (2026-12-26) raise it to 93, and none of them is a stub:
`BOOK-INGEST-AUDIT.md` F240.
