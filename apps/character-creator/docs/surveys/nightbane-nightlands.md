# Nightbane World Book Two: Nightlands — survey

**Status:** `imported` — the extraction plan is done: 5 classes and 1 variant, 1 Talent, 2 Morphus tables, 21 gear rows, 44 named NPCs and 18 creatures. What was left out on purpose is under *What was not imported*. A sourcebook for the existing `nightbane` system. (2026-12-26)

**Rows citing this book:** classes 5, gear 21, talents 1, morphus_characteristics 18, notable_npcs 44, creatures 18

Slug `nightbane-nightlands`. Cached 2026-12-20 from
`Nightbane - World Book 2 - Nightlands.pdf`, 146 PDF pages, **text layer**.
Copyright 1996; the copyright page prints a second printing of October 1999.
Written by C.J. Carella, game system and additional text by Kevin Siembieda;
the Artifacts, Skinners, Demon Lords and new Morphus tables carry a joint
byline.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

`page_offset: 1` (from `scripts/books.json`) — cache file page = printed folio
+ 1, so printed folio F is `p<F+1>.txt` and `read-columns.py <F+1>`. Verified by
folio off the cache text at cache p101 (100), p140 (139) and p145 (144); one
region, no exceptions. Cache p146 is the back cover.

Cache health: welded_pages 1 (cache p086, printed 85: one NPC block and the
start of Jagged Tooth); corrupt_pages cache p013, p014, p022 (printed 12, 13,
21), of which only printed 21 has a garbled sentence, in lore; substituted
digits on about 50 pages (`!D6xlO` is 1D6x10, `104x100` on printed 112 and 115
is 1D4x100, `406x10` on 136 is 4D6x10). Read every dice expression as the one it
can only be.

## The book's authority tables

| page | table | states |
|---|---|---|
| contents, cache p005-p006 | *Quick Find* | the five O.C.C./R.C.C.s and the Nightlords and minions, with pages |

**There are no experience tables in this book.** Each class points back to a
core ladder (core printed 233) or names none; see *Classes*. Nothing is printed
twice, so every value here is a single transcription.

## Inventory

Counted by structure (`Alignment:`, `Attribute Requirements`, `O.C.C. Skills`,
`Range`/`Duration`/`Saving Throw`) over all 146 cached pages.

| section | printed | what is there |
|---|---|---|
| Introduction, lore, physics, geography, factions | 7-17 | rules on how the Nightlands work (12-13); nothing importable |
| Artifacts of Power | 18-20 | a three-tier build-your-own artifact system: Lesser 7 powers, Greater 12, Greatest 4 base abilities + 16 special; 6 armor variants |
| Sword Bearer O.C.C. | 20 | 1 O.C.C. |
| Lords of Night (Moloch, Lilith, Magog) | 21-44 | 11 NPC stat blocks (3 Nightlords, 8 avatars) |
| City-states: Doom's Harbor, Devil's City, Typhoon | 45-84 | 18 NPC stat blocks; Darkblade weapon table (8 weapons, 78); the Horn of Destiny (78) |
| Other communities: Jagged Tooth, the Warcamp, Mu-Talan, Atlantis Foundation | 85-105 | 11 NPC stat blocks; Flint People R.C.C. (100-101); Mu-Talan patrol gear (100) |
| Denizens of the Nightlands | 106-127 | 11 creature stat blocks; Doppleganger Warlord variant; Shadow Warlock O.C.C. (113-114); Hell Rider O.C.C. (122-123); Geo-Immortal O.C.C. (125-127); 2 NPC stat blocks |
| Demons of the Netherworld | 128-141 | 8 demon stat blocks; 4 NPC stat blocks |
| The Nightbane: new Morphus tables and Talents | 141-142 | 2 Morphus tables (8 rows each), 6 Talents |
| More scenario ideas | 143 | adventure seeds |

Totals: 5 classes plus 1 variant, 6 Talents, 2 Morphus tables (16 rows), 19
creatures, 45 named NPC stat blocks, 18 fixed gear items plus the artifact
system (35 powers, 6 armors), 0 spells, 0 psionic powers, 0 skills, 0 vehicles.

### Zero of these, and how that was checked

- **Spells:** `^Range|^Duration|^Saving Throw` over cache p008-p145, 0 hits.
  Shadow Warlocks and NPCs use core spells by name.
- **Psionic powers:** `new psionic` 0 hits; every `I.S.P.:` line is a class or
  NPC block.
- **Skills:** `new skill` hits only the new-skills-start-at boilerplate (4).
  The classes use `Lore: Nightlands` and `Lore: Geomancy`, both already rows
  from the core (printed 57).
- **Vehicles:** Hell Rider tanks, jeeps and helicopters are prose (120-121);
  the Living Chariot is a creature.
- **Prices:** about 30 `$`/`dollars` hits, every one a Money line or prose.

## Rules it adds or changes

Paraphrased, with the printed page:

- **The Nightlands' physics** (12-13): magic, technology, gravity and time work
  as on Earth; perpetual twilight, no seasons. A Mirror Walk always arrives
  within 100 ft of land or water, never inside a solid or in mid-air (13).
- **Artifacts of the Lost Race** (18-20): three tiers, all indestructible,
  assembled from power lists rather than fixed items; an anti-magic reservoir
  absorbs P.P.E. aimed at the wearer and halves what it cannot cover (18). On
  Rifts Earth they deal mega-damage at double range.
- **Sword Bearer** (20): bonds to a Greatest Artifact, keeps only 1D4 P.P.E.,
  and the player builds the weapon from three Greatest powers.
- **Shadow Warlock** (113): the only humans who can use Nightbane Talents — one
  at level 1 and one per level after, level gates applying, never bought with
  permanent P.P.E.; Mirror Walk costs them 6 P.P.E. This is the first non-Nightbane
  class granted Talents.
- **Darkblades** (78): ignore A.R. except magic armor and a Nightlord's armor;
  damage by weapon size. The list on 78 disagrees with later entries on four
  weapons, and the list is what is stored (ruled 2026-12-20 for the pole arm;
  the same reading was applied to the other three at import):

  | weapon | list (78), stored | elsewhere |
  |---|---|---|
  | pole arm | 6D6 | 5D6 (113, 125) |
  | short sword | 2D6 | 3D6 (80, 81) |
  | battle axe | 4D6 | 5D6 (94) |
  | bastard or long sword | 4D6 | 5D6 (97) |
- **Artifact armor** (18): the A.R. is printed, the S.D.C. only as an extra
  (+50 Lesser, +100 Greater) over an ordinary suit. No total is stored; see
  BOOK-INGEST-AUDIT.md F196.
- **Hell Rider O.C.C.** (122): the experience table depends on the race taking
  it (humans and Dopplegangers the core Nemtar/Hollow Men ladder; Nightbane and
  Flint People keep their own).
- **Geo-Immortal initiation** (126): a 1D4 roll — fail and lose magic, death, or
  success; ley line powers on 127.
- **Talents default to one minute per level** unless a Talent says otherwise
  (142).
- **New Morphus tables have no route from the core generator** (141-142): the
  book never says which core roll sends a character to the Mineral or Plant
  Life table. The Plant Life table carries a whole-table rule (fire double,
  cold half).

## Classes

| class | printed | playable | ladder |
|---|---|---|---|
| Sword Bearer O.C.C. | 20 | yes, no restriction stated | none named |
| Flint People R.C.C. | 100-101 | yes | core Ashmedai, Psychic & Sorcerer |
| Shadow Warlock O.C.C. | 113-114 | yes | core Nightbane & Guardian |
| Hell Rider O.C.C. | 122-123 | yes; NPCs at 1D4+3 | by race (see above); the Nemtar/Hollow Men ladder is stored |
| Geo-Immortal O.C.C. | 125-127 | **optional**, G.M.'s leave, starts at level 1-2 | none named |
| Doppleganger Warlord | 106-107 | a variant of the core Doppleganger R.C.C.; renegades playable with G.M.'s leave | none named |

Sword Bearer and Geo-Immortal name no ladder at all; an import must choose one
(see *Questions for Nate*).

### Left for a later ruling

Two facts from the Hell Rider page (printed 122) that would change a held race.
Neither is an app gap, so neither is a finding (2026-12-24):

- **A Nightbane cannot be a Hell Rider in the app.** The page lists Nightbane
  among the typical races. The held `nb-nightbane` has an `occ_restrictions.only`
  list of six occupations from the core book, and this one is not on it. Adding
  `nb-hell-rider` to that list is one data script. No other occupation from this
  book is on the list either.
- **A Flint People Hell Rider levels on the Nemtar/Hollow Men ladder**, where the
  page says the race keeps its own. Run on the shipped rows: level two at 2,001,
  not 2,241. Two shapes the app already reads can say it: `xp_table` on a
  `nb-hell-rider` variant per race, or `keeps_xp_table` on `nb-flint-people`,
  which would hold for every occupation and not only this one. Until then both
  ladders are in the Hell Rider's `extraction_notes`.

Three facts from the first Nightlord batch (printed 21-30), none an app gap
(2026-12-24):

- **Two avatars have no row.** An Kai Shung and Jules Bonavide (printed 30) get a
  description and "same basic stats as Manfred Lehrne", with no block of their
  own. They are not among the 45 blocks counted above. Storing them would mean
  copying Lehrne's figures (level 8, 83 hit points, 400 S.D.C., 400 P.P.E.) onto
  two rows.
- **Marshall Roosevelt's save vs magic is +1** as printed, where the Nameless
  Vagabond and Lehrne print +14. It may be a misprint; +1 is stored, and his
  `bonuses_note` says so.
- **Lehrne's age is printed as "late forties or early sixties"**, stored as
  printed.

Two facts from the second Nightlord batch (printed 31-45), neither an app gap
(2026-12-24):

- **Kilroy Dietz's initiative with his ring is printed as "44"** and read as +4:
  his own is +3, and the ring's Speed Doubler power gives +1 (printed 19). The
  row stores +3, and his `bonuses_note` carries the ring's figure and the
  misprint.
- **Three avatars of Lilith have no row.** Dr. Heidi Zeiss, Luisa Vargas and
  Susan Weng (printed 37) are described without stats, so they are not among the
  45 blocks. Lady Niara, a further avatar, has her block in the Devil's City
  section and goes in with that batch.

Two facts from the Doom's Harbor batch (printed 50-59), neither an app gap
(2026-12-24):

- **Other Reshapers have no row.** The Unknown's block (printed 57) also prints
  attribute, hit point and P.P.E. dice for the race at large, but no S.D.C.
  formula. A creature row would need a figure the book does not give, so the
  dice are kept in his `bonuses_note`.
- **The Unknown's Horror Factor is printed as a range**, 10 to 14 by shape. The
  row stores 14, and his `bonuses_note` gives the range.

Four facts from the Devil's City batch (printed 63-73), none an app gap
(2026-12-25):

- **Lady Niara's armor is printed twice** (64): A.R. 16 and 300 S.D.C. in her
  description, A.R. 19 and 600 S.D.C. on the body armor line. Neither is stored
  as a figure; her `weapons_and_equipment` gives both.
- **Lady Niara's roll and pull punch is printed as "44"** (64) and read as +4,
  as with Kilroy Dietz. Her `bonuses_note` says so.
- **Helldancer's dimensional teleport is printed as 90%** beside a formula, 40%
  +5% per level, that gives 80% at 8th level (68). The printed total is kept,
  and the row states both.
- **Angel Sun and Wong Chi print no attacks per melee, damage or combat
  bonuses** (70-73). Their `combat` is empty and they have no attack rows.

Four facts from the Typhoon and Jagged Tooth batch (printed 79-88), none an app
gap (2026-12-25):

- **Burger-Face's and Falcon Red's Darkblade short swords print 3D6** (80, 81).
  Their attacks store the list's 2D6 (78), as the table under *Rules it adds or
  changes* already rules, and each attack's note gives the printed figure.
- **Colonel Forrest prints no attacks per melee, damage or combat bonuses**
  (82-83). His `combat` is empty and he has no attack rows.
- **The Eliminator's Talents are not settled by the page** (83-84): the block
  lists all fifteen open to Reshapers, then says one is chosen per level, which
  is six at 6th level. The row gives the list and says so.
- **Falcon Red's Lore: Geomancy percentage has a broken first digit** (81). It is
  read as 80% by its shape, and his `skills_note` says so.

Three facts from the Jagged Tooth and Warcamp batch (printed 88-97), none an app
gap (2026-12-25):

- **Harry Wolfe's battle axe and Ursus's long sword print 5D6** (94, 97). Their
  attacks store the list's 4D6 (78), as the table under *Rules it adds or
  changes* rules, and each attack's note gives the printed figure.
- **Ursus's block gives him two attacks by magic and no magic** (97). His
  `bonuses_note` says so. He also prints no Talents and no saving throw bonuses.
- **Ursus's power punch is printed as counting as two melees** (97), where the
  other Nightbane blocks say two attacks. The attack's note keeps the wording.

Four facts from the Mu-Talan, Atlantis Foundation and minions batch (printed
101-111), none an app gap (2026-12-25):

- **The Great Hound's S.D.C. is damaged in the ink** (109): it is read as
  4D6x10+340, the one expression it can be.
- **The Living Chariot's shape change is printed two ways** (110): 1D4 melee
  rounds, glossed as 15 to 60 minutes. Four melee rounds are 60 seconds, so the
  rounds are stored and the row says so.
- **The Great Hound's giant Darkblade sword does 6D6** (109). It is not one of
  the eight weapons on the list (78), so the attack stores the printed figure.
- **Four of the five NPCs print no combat bonuses** (101-105): Xateca, Henessy,
  O'Riley and McDougall. Xateca prints no attacks per melee either, so his
  `combat` is empty. Only Albert Vraj prints hand to hand damage.

Four facts from the denizens batch (printed 112-120), none an app gap
(2026-12-25):

- **The Shadow Scorpion's stinger is printed twice**: 3D6 in its own paragraph
  (112) and 4D6 on the Damage line (113). The attack stores 4D6, and its note
  gives both.
- **The Shadow Scorpion's Darkblade pole arm prints 5D6** (113). The attack
  stores the list's 6D6 (78), as the table under *Rules it adds or changes*
  rules, and its note gives the printed figure.
- **The Slitherers' save vs magic and psionics is printed as "44"** (117) and
  read as +4, as with Kilroy Dietz and Lady Niara. The `bonuses_note` says so.
- **The Giant Scorpion's enemies include "King Crabs"** (116), a creature the
  book does not otherwise name; most likely the Emperor Crab. The row keeps the
  printed name and says so.

Three facts from the first demons batch (printed 124-133), none an app gap
(2026-12-25):

- **Death Harley's Darkblade pole arm prints 5D6** (125). The attack stores the
  list's 6D6 (78), as the table under *Rules it adds or changes* rules, and its
  note gives the printed figure. His light machinegun prints no model or damage,
  so that attack has none.
- **Jekasta prints four attacks per melee and no combat bonuses** (132). Her
  `combat` holds the attacks alone, and her `bonuses_note` says so.
- **Pithell's block ends at the top of printed 133**, in the right column above
  the Demon Hordes heading. The text layer runs his skills and sword into the
  Demonlings; they are stored on his row.

Three facts from the second demons batch (printed 134-141), none an app gap
(2026-12-26):

- **The Demon Lords block has lost part of itself in the book** (141): it breaks
  off at Size and resumes at the special powers, in the text layer and on the
  render alike. Size, hit points, S.D.C., horror factor, P.P.E. and life span are
  NULL on the row, and its `pools_note` says so. Flame Fist (130) is a worked
  example of one, at 5th level.
- **The Dream Sellers print no initiative, strike, parry or dodge bonus**
  (138-139). The `combat` holds the five attacks alone, and the `bonuses_note`
  says so.
- **The inventory's counts were high.** Of the 19 creatures, the Doppleganger
  Warlord is a variant of a class, so 18 have rows. Of the 45 NPC blocks, 44 are
  named people and all have rows. The Flint People's class block (100-101) falls
  among the 11 counted for the other communities, where 10 are people.

## Catalog diff

Run against **production** (`--remote`) on 2026-12-20 with
`node scripts/catalog-diff.mjs --remote --table <t> --entries <file>`.

| table | book | matched | missing | verdict |
|---|---|---|---|---|
| imported_classes (system nightbane, 19 published) | 6 | 0 | 6 | all six new; the Warlord would be a variant of `nb-doppleganger` |
| talents (30 rows), `--compare acquire_ppe,ppe` | 6 | 5 | 1 | **Mark of the Nightbane** is the only gap |
| creatures (1,175 rows) | 19 | 16 | 3 | **the 16 matches are false matches** (below) |
| morphus_characteristics (173 rows) | 16 | 0 | 16 | two new tables, Mineral and Plant Life |
| gear (6,182 rows) | 54 | 0 | 54 | all new (8 Darkblades, Mu-Talan kit, artifact armor and powers, Horn of Destiny) |
| notable_npcs | 45 | — | — | not diffed by name; none cite this book |

**Talents: reuse.** Animate Shadow, Darkbonds, Remove Facade, Shadows of Fear
and Shadow Storm are already rows tagged `nightbane`, imported from *Rifts
Conversion Book 3: Dark Conversions* (printed 168-170 there, script
`~622-dark-conversions-talents.sql`), and both costs agree with this book.
They stay untouched and are not re-cited (ruling of 2026-12-20; see the
ledger).

**Creatures: the 16 matches are the wrong system.** Every one (Doppleganger
Warlord, Flesh Lamprey, Gauntsteed, Giant Scorpion, Great Hound, Living
Chariot, Shadow Scorpion, Emperor Crab, Dakini Demon Women, and the plural
Skinners, Slitherers, Trappers, Demonlings, Soul Trackers, Asurk-Demonians,
Blood Dancers, Demongoyles) is a Dark Conversions row tagged `rifts` with
M.D.C. stats. This book prints the S.D.C. originals. `creatures` is keyed by
`slug`, not name, so a `nightbane` row beside each is possible; they are
**true gaps for the nightbane system**. Dakini Demon Woman vs Dakini Demon
Women is the same creature. Dream Seller and Demon Lord are new to both.
Geo-Immortal and Hell Rider are also Dark Conversions creature rows; here they
are O.C.C.s.

## Extraction plan

Nothing is extracted by this survey. Proposed, in order:

1. Mark of the Nightbane (1 talent) and a second citation on the five held
   Talents.
2. Mineral and Plant Life Morphus tables (16 rows), once the route question is
   settled.
3. Sword Bearer, Flint People, Shadow Warlock, Hell Rider, Geo-Immortal as
   `nightbane` classes, after the ladder question; Doppleganger Warlord as a
   variant of `nb-doppleganger`.
4. 19 creatures as `nightbane` rows with S.D.C. stats (`bestiary-sql.mjs`).
5. Darkblades, Mu-Talan kit, artifact armor (gear; no prices, NULL is right).
6. 45 named NPCs to `notable_npcs`, in two or three batches.

Left: the artifact power lists as gear rows (a build system, not items; keep in
the class text), the ~9 one-off NPC artifacts (they ride with their NPC), lore.

## Gaps to file

Not filed in `BOOK-INGEST-AUDIT.md` by this session (parallel surveys would
collide on numbers); for the importing session:

- A class granted Nightbane Talents (Shadow Warlock, one per level) has no
  carrier. **False, not filed:** the class key `talents` works on any class, and
  `nb-shadow-warlock` uses it (2026-12-23).
- `morphus_characteristics.routes` has no way to say a table is reached by G.M.
  choice or by an unstated roll. **Filed as F183** (2026-12-22).
- A build-your-own artifact (Sword Bearer's three Greatest powers) has no model.
  **Part false, not filed:** `nb-sword-bearer` holds the powers as a choice of
  three from sixteen; their effects are text, because each holds only while the
  Artifact is worn or wielded (2026-12-23).
- A race's percentage on named skills (Flint People, -30% to four, printed 101)
  has no key. **Filed as F205** (2026-12-23).

## Questions for Nate

- **Ladders for Sword Bearer and Geo-Immortal** (none printed). Recommend the
  core Nightbane & Guardian ladder for the Sword Bearer and the Ashmedai,
  Psychic & Sorcerer ladder for the Geo-Immortal, each stated in
  `extraction_notes` as an assumption. **Ruled 2026-12-20: as recommended, see *Rulings*.**
- **Morphus route** for the two new tables. Recommend: reachable by G.M.
  choice only, recorded in `route_rule`, rather than inventing a die roll. **Ruled 2026-12-20: as recommended, see *Rulings*.**

## Rulings

Nate, 2026-12-20, each taken as this survey recommended:

- **Sword Bearer takes the core Nightbane & Guardian ladder and Geo-Immortal the Ashmedai, Psychic & Sorcerer ladder** (Q1, the first question). Each class states the ladder in `extraction_notes` as an assumption, since the book prints none.
- **The two new Morphus tables are reachable by G.M. choice only** (Q2, the second question), recorded in `route_rule`; no die roll is invented.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-20 | `pal/docs/nightbane-nightlands-survey` | registered in `books.json`; survey written; offset +1 verified; nothing extracted |
| 2026-12-22 | `pal/data/nightbane-nightlands-talent-morphus` | Mark of the Nightbane (Elite, printed 143) as 1 `nightbane` talent (`~709-`); the Mineral and Plant Life tables (printed 141-142) as 18 `morphus_characteristics` rows, 16 entries and 2 intros, reached by G.M. choice only (`~710-`); talents citing this book 0 to 1, Morphus rows 0 to 18; applied `--remote` before the merge. The five reprinted Talents (Animate Shadow, Darkbonds, Remove Facade, Shadows of Fear, Shadow Storm) stay on their Dark Conversions rows, untouched per the ruling: a `--remote` read on 2026-12-22 found both costs of each agree with this book (15/12, 8/6, 15/20, 5/4, 10/4). No character can reach the two new tables in the generator: BOOK-INGEST-AUDIT.md F183 |
| 2026-12-23 | `pal/data/nightbane-nightlands-gear` | 19 `nightbane` gear rows (`~780-`): 8 Darkblades and the Horn of Destiny (printed 78, which this survey had as 77), the Mu-Talan sword, spear, cloth armor and shield (100), 3 Lesser and 3 Greater artifact armors (18); gear citing this book 0 to 19; applied `--remote` before the merge. The core's Darkblade Scimitar (`Nightbane RPG p.164-165`) is a different weapon and is untouched. Filed BOOK-INGEST-AUDIT.md F196 |
| 2026-12-23 | `pal/data/nightbane-nightlands-classes-a` | 3 `nightbane` classes: `nb-sword-bearer` (printed 19-20), `nb-flint-people` (100-101, which this survey had as 99-100) and `nb-shadow-warlock` (113-114); classes citing this book 0 to 3; applied `--remote` before the merge. The Sword Bearer takes the Nightbane & Guardian ladder by the ruling above. Flint warriors have no O.C.C.: the book edits the core Resistance/Spook Squad package (101), which the app holds for the Nightbane only. A Flint mage keeps the race's 5D6 P.P.E., as no exception is printed. Filed BOOK-INGEST-AUDIT.md F205 |
| 2026-12-24 | `pal/data/nightbane-nightlands-classes-b` | 2 `nightbane` classes, `nb-hell-rider` (printed 122-123) and `nb-geo-immortal` (125-127), and the Doppleganger Warlord (106-107) as a variant of the held `nb-doppleganger`, beside a standard variant that changes nothing (`~815-`); classes citing this book 3 to 5, gear 19 to 21 (two stubs, `saddle-nb` and `map-making-utensils-nb`, which need stats); applied `--remote` before the merge. The ladders are the ones ruled 2026-12-20. Two misprints were read as the figure they can only be: the Geo-Immortal's "44" near a ley line is +4, and "10 miles (1.6 km)" keeps the miles. The Warlord's bonuses are read as added to the standard Doppleganger's, so its S.D.C. is 140 and its save vs horror factor +6. No app gap was found |
| 2026-12-24 | `pal/data/nightbane-nightlands-lords-a` | 4 `nightbane` notable NPCs with 14 attacks (`~824-`): King Moloch, Marshall Roosevelt, the Nameless Vagabond and Manfred Lehrne (printed 21-30); notable NPCs citing this book 0 to 4; applied `--remote` before the merge. Production held none of them. An Kai Shung and Jules Bonavide are left out, see *Left for a later ruling*. No app gap was found |
| 2026-12-24 | `pal/data/nightbane-nightlands-lords-b` | 7 `nightbane` notable NPCs with 21 attacks (`~825-`): Lady Lilith, Janice Hotchkiss, the Ghost Queen, Lord Magog, Martin Horton, Razor Jackson and Kilroy Dietz (printed 31-45); notable NPCs citing this book 4 to 11; applied `--remote` before the merge. Production held none of them: its `lilith` is the *Pantheons of the Megaverse* goddess, a different figure. Dietz's block ends at the top of printed 45, above City-States. No app gap was found |
| 2026-12-24 | `pal/data/nightbane-nightlands-cities-a` | 6 `nightbane` notable NPCs with 21 attacks (`~847-`): Lord Ashtart, Prince Janus, William Parkus, Countess Velara, The Unknown and Ungash the Wise, all of Doom's Harbor (printed 50-59; Ungash's block ends at the top of 59); notable NPCs citing this book 11 to 17; applied `--remote` before the merge. Production held none of them. No app gap was found |
| 2026-12-25 | `pal/data/nightbane-nightlands-cities-b` | 7 `nightbane` notable NPCs with 17 attacks (`~850-`): Lady Niara, Delilah Blanchard, Lord Foulseed, Helldancer, Linda West, Angel Sun and Wong Chi, all of Devil's City (printed 63-73); notable NPCs citing this book 17 to 24; applied `--remote` before the merge. Production held none of them. No app gap was found |
| 2026-12-25 | `pal/data/nightbane-nightlands-cities-c` | 6 `nightbane` notable NPCs with 23 attacks (`~871-`): Burger-Face, Falcon Red, Colonel Hugh Forrest, The Eliminator and Xavier Flint of Typhoon, and Robert the Norman of Jagged Tooth (printed 79-88); notable NPCs citing this book 24 to 30; applied `--remote` before the merge. Production held none of them. Walker Dark is introduced on 88 but his block is on 89, so he goes in with the next batch. No app gap was found |
| 2026-12-25 | `pal/data/nightbane-nightlands-towns-a` | 4 `nightbane` notable NPCs with 24 attacks (`~883-`): Walker Dark of Jagged Tooth, and Harry Wolfe, White Eagle and Ursus the Titan of the Warcamp (printed 88-97; 98 is the history of Mu-Talan, with no block); notable NPCs citing this book 30 to 34; applied `--remote` before the merge. Production held none of them. No app gap was found |
| 2026-12-25 | `pal/data/nightbane-nightlands-towns-b` | 5 `nightbane` notable NPCs with 3 attacks (`~889-`): Xateca and Albert Vraj of Mu-Talan, and Richard Henessy, Dr. Daniel O'Riley and Capt. Angus McDougall of the Atlantis Foundation (printed 101-105); and 3 `nightbane` creatures with 7 attacks: Flesh Lamprey, Great Hound and Living Chariot (107-111); notable NPCs citing this book 34 to 39, creatures 0 to 3; applied `--remote` before the merge. Production held none of the five people. It held the three creatures only as `rifts` rows from Dark Conversions, which stay untouched; these take a `-nb` slug by the ruling of 2026-12-20. No app gap was found |
| 2026-12-25 | `pal/data/nightbane-nightlands-denizens` | 7 `nightbane` creatures with 20 attacks (`~890-`): Shadow Scorpion, Skinners, Giant Scorpion, Gauntsteed, Slitherers, Trappers and Emperor Crab (printed 112-120), and 6 `creature_locations` rows for the Slitherers and the Emperor Crab (`~891-`, which must sort after `~890-`); creatures citing this book 3 to 10; applied `--remote` before the merge. Production held all seven only as `rifts` rows from Dark Conversions, which stay untouched; these take a `-nb` slug by the ruling of 2026-12-20. The Shadow Warlock (113-114) went in as a class, and the Hell Riders (120-121) print no creature block. No app gap was found |
| 2026-12-25 | `pal/data/nightbane-nightlands-demons-a` | 5 `nightbane` notable NPCs with 21 attacks: Death Harley of the Hell Riders, and Flame Fist, Arrak, Jekasta and Pithell the Betrayer of the Red Flames (printed 124-133); and 1 `nightbane` creature with 3 attacks, the Demonlings (133) (`~902-`); notable NPCs citing this book 39 to 44, creatures 10 to 11; applied `--remote` before the merge. Production held none of the five people. It held the Demonlings only as a `rifts` row from Dark Conversions, which stays untouched; this one takes a `-nb` slug by the ruling of 2026-12-20. The Geo-Immortal (125-127) went in as a class; the Soul Trackers (134) go in with the next batch. No app gap was found |
| 2026-12-26 | `pal/data/nightbane-nightlands-demons-b` | 7 `nightbane` creatures with 10 attacks (`~909-`): Soul Trackers, Asurk-Demonians, Demongoyles, Dakini Demon Women, Blood Dancers, Dream Sellers and Demon Lords (printed 134-141; 140 is a full-page picture); creatures citing this book 11 to 18; applied `--remote` before the merge. Production held the first five only as `rifts` rows from Dark Conversions, which stay untouched; these take a `-nb` slug by the ruling of 2026-12-20. Dream Sellers and Demon Lords were held by no book; the Red Flame Demon Lords of Dark Conversions are a different creature. This is the last batch. No app gap was found |

### Choices taken

Each is argued where it is cited:

- The two ladders and the Morphus route: *Rulings*.
- A creature whose slug a Dark Conversions `rifts` row holds takes a `-nb` suffix
  beside it (ruled 2026-12-20). The option not taken was replacing the `rifts`
  rows.
- The Darkblade list (78) is stored over the four later entries that disagree:
  *Rules it adds or changes*.
- The five Talents Dark Conversions already holds are not re-cited: *Catalog
  diff*.
- The facts that would change a held race wait for a ruling: *Left for a later
  ruling*.

### What was not imported

- **The Doppleganger Warlord as a class or creature of its own** (106-107): it is a
  variant on `nb-doppleganger`.
- **The stat blocks a class row stands for**: Flint People, Doppleganger Warlord,
  Shadow Warlock and Geo-Immortal.
- **Five of the six Talents** (142-143): Animate Shadow, Darkbonds, Remove Facade,
  Shadows of Fear and Shadow Storm are held from Dark Conversions, and both costs
  of each agree (ledger, 2026-12-22).
- **People without a stat block of their own**: An Kai Shung, Jules Bonavide,
  Dr. Heidi Zeiss, Luisa Vargas and Susan Weng.
- **Other Reshapers** (57): the book prints no S.D.C. for them.
- **The artifact power lists as gear** (18-20): a build system, not items. The
  Sword Bearer's powers are a choice on the class.
- **Lore and adventure text**: the factions, the cities, the Hell Riders' vehicles
  (120-121) and the scenario ideas (143).

### What remains

Nothing from the extraction plan. Two gear stubs the Hell Rider and Geo-Immortal
import made, `saddle-nb` and `map-making-utensils-nb`, still have no stats. The run
below is the one taken before the import.

`node scripts/source-coverage.mjs --remote` (2026-12-20) lists no line for this
book: no row cites it. Its BACKLOG block on that run, for comparison after an
import:

```
  gear stubs            13
  skill stubs            6
  spell stubs           58
  psionic stubs          3
  spell text missing     1
  psionic text missing   0
```
