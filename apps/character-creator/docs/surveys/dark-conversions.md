# Rifts Conversion Book 3: Dark Conversions — survey

**Status:** `imported` — the plan is done: the 54 creatures new to the catalog, Rifts-system rows for the 33 entries held only under another system (25 creatures, 8 notable NPCs), the 5 Nightbane Talents and the 2 witch O.C.C.s (Pact Witch, Nightlands Witch). What was left out on purpose, and the rulings taken, are under *Close-out*; the batches are in the *Ledger*. (2026-12-18)

**Rows citing this book:** classes 2, talents 5, notable_npcs 8, creatures 79

Slug `dark-conversions`. Cached 2026-12-16 from
`Rifts- Conversion Book 3 Dark Conversions.pdf`, 193 PDF pages, **scan (no
text layer)**, OCR at 300 dpi, psm 3. Palladium, 2002 (credits page, printed
3, cache p003, dates the book 2002). The book's copyright and printing page
(printed 2) is **not in this PDF**, so the printing is unknown. Back cover
(cache p193): Cat. No. 852, 192 pages. Title page and credits print the title
as Rifts Dark Conversions; the back cover adds Rifts Conversion Book Three.
Written by Kevin Siembieda, additional text by C.J. Carella and Bill Coffin.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

The slug is registered in `scripts/books.json` with `page_offset: 0`,
`printed_pages: 192` and the one exception below. That is right from printed
3 to the end, with **one exception at the front**:

- Cache p001 is the cover (no folio).
- Cache p002 is the Warning page and prints folio **1** (offset +1).
- Printed 2, the copyright page, is missing from the scan.
- From cache p003 (printed 3) to cache p192 (printed 192), cache page =
  printed folio, so printed F is `p<F>.txt` and `read-columns.py F F`.
- Cache p193 is the back cover.

Registered as: `page_offset: 0`, `printed_pages: 192`,
`page_offset_exceptions: [ { "printed_through": 1, "offset": 1 } ]`. The
exception covers no content (the Warning page only), so `--offset 0` is safe
for every stat block.

Folios read off a render: printed 1, 3, 4, 5 (cache p002-p005, the Contents at
100 dpi), and 7, 45, 85, 100, 102, 120, 150, 160, 178, 192 (a 90 dpi strip of
each page's foot). Folios also read in the cache text at 10, 47, 51, 57, 65,
105, 106, 109, 114, 117, 123, 124, 126, 128, 129, 134, 137, 152, 155,
157-159, 162, 164, 167, 168, 170, 171, 176, 180, 186, 187 and 190, all with
offset 0.

Art-only or nearly art-only pages: cache p006 (full-page art, no OCR text),
p085 (11 lines), p102, p160 (no OCR text; render shows folio 160) and p178.
The back pages 189-192 are Palladium ads.

**OCR quality.** Median 5,370 characters per page (min 0 on the art pages).
Stat-block labels survived well: 126 `Alignment:` lines, 102 `Attributes:`,
107 M.D.C. lines, 293 `Horror Factor`, 112 `P.P.E.`, 149 `Natural
Abilities`, 107 `Habitat`. Two labels were garbled to a near form
(`Alignment;` on cache p084). Layout analysis failed on the Contents (p004,
p005): the dotted leaders came out as letter noise and about a dozen names
were mangled, so the Contents was read off a render. Pages with low counts
beside stat blocks, to read from a render at extraction: p017, p019, p072
(Boschala tables), p089 (Goqua), p110, p112, p116, p131, p176. Expect dice
read as letters (`1D6xlO`) and `1.Q.` for I.Q. Curly quotes and em-dashes
occur throughout and must be stripped before any SQL.

## The book's authority tables

| page | table | states |
|---|---|---|
| 4-5 | Contents | about 175 section and entry titles with start pages, printed 7-189, two columns; read off a render (clean at 100 dpi) |
| 5 | Quick Find | 47 topic lines with start pages; gives cross-names (Ghost is the Haunting entity at 79; Hollow Men 135; Incubus and Succubus 73; Witch 170; Garkain at 54 and 83; Gargoyles at 12 and 84) |

The Contents is the name authority and the list the inventory follows. Start
pages are printed once, so they are transcribed, not reconciled; the second
reading is the stat block's own `Alignment:` line.

There is **no experience table** in the book. Every entry that can advance
points to another class's table (Ley Line Walker for the Sowki, Psi-Stalker
for the Weretiger, Mystic for the Snake Bird, Mind Melter for Mindolar, the
Nightbane and Guardians table for the Shadow Warlock, the Hounds' table for
the Soul Tracker, several Deevils to Ranger, Military Specialist or
Cyber-Knight). A grep for an experience ladder (level 2 with a points range)
has zero hits.

## Inventory

Counted by structure over all 193 cached pages: an entry is an `Alignment:`
line (with the Contents heading above it), not a mention.

| section | printed pages | what is there |
|---|---|---|
| front matter | 1-5 | warning (1), credits (3), Contents (4-5), Quick Find (5) |
| Alien Intelligences, creation template, The Old Ones | 7-10 | rules and a template block (8-9); no fixed creature |
| Lesser Demons of Hades | 12-16 | 6 blocks: Alu Demon Hound, Aquatics, Ghouls & Nasu (one block), Lasae, Mares, Shedim. Gargoyle Sub-Demons (12) points to 84 |
| Greater Demons of Hades | 17-24 | 8 blocks: Baal-Rog, Demon Locusts, Gallu, Jinn, Magot, Night Owl, Raksasha, The Four Demon Beetles (one block) |
| Lords of Hades | 25-28 | 5 individuals: Abrasax, Belphegor, Modeus, Mictla, Succor-Bemoth |
| Deevils | 29-38 | 13 blocks: Deevils, Devilkins, Dire Harpies, Fenry, Fiends, Gorgon, Imps, Arch Fiends, The Beast, Horror, Pandemonium, Serpents, Deevil Wraiths |
| Deevil Lords | 39 | 2 individuals: Sahtalus, Mephisto |
| Unaffiliated Palladium Demons | 40-43 | 2 blocks: The Thin Ones, Winter Storm Ice Demon |
| Undead Legions | 44-68 | rules (44-46) and 16 blocks: Aberrations, Blighters, Blood Wraiths, Bone Fiend, Evisceral, Festulent, Gravedigger, Harbinger, Jaliquette, Mortoii, Rawhead, Revenant, Sladka, Sleepwalker, Spell Magic Zombie, Voodoo Xombie |
| Monsters from Beyond the Supernatural | 69-98 | 21 blocks, 24 kinds: Banshee, Boschala (a build-it table creature, 71-72), Dar'ota (Incubus and Succubus), Dimensional Ghoul, Dybbuk, 5 Entities (Poltergeist, Syphon, Haunting, Tectonic, Possessing), Garkain, Gargoyles and Gurgoyles (4 blocks, 5 kinds: Gargoyle and Gurgoyle share one, Lord, Mage, Gargoylite), Goqua, Grave Ghouls, Gremlins, Hell Hounds, Malignous, Mindolar, Sowki, Spider Demon (Death Weaver) |
| Were-Beasts | 99-105 | 6 blocks: Werewolf, Werebear, Werejaguar, Werepanther, Wereserpent, Weretiger |
| Elemental Beings | 105-118 | Elemental Intelligences and possession rules (106-108), the Elemental Forces R.C.C. common block (108), 12 blocks: Major and Minor Air, Major Earth, Lava Monster, Minor Earth, Mud Mound, Earth-Tree/Plant, Major and Minor Fire, Major and Minor Water, Ice Monster |
| Nightbane RPG conversions: Dark Minions | 119-141 | 19 entries: Ashmedai, Doppleganger R.C.C., Doppleganger Warlord, Flesh Lampreys, Gauntsteeds, Geo-Immortal (NPC villain O.C.C.), Giant Scorpions, Great Hound, Hell Riders (O.C.C.), Hounds, Hound Masters, Hunters, Living Chariots, Namtar & the Hollow Men, Shadow Scorpion, Shadow Warlock (O.C.C.), Skinners, Slitherers, Trappers |
| Infamous Nightlands Waste Creatures | 142-144 | 4 blocks: Emperor Crab, Waste Coyote, Snake Bird, The Lizard King |
| The Nightlords | 145-152 | 3 blocks: Nightlord R.C.C. (Avatar figures in parentheses in the same block), Night Princes (Ba'al-Zebul R.C.C.), Priest of Night |
| Red Flame Demons | 152-160 | 7 blocks: Asurk-Demonians, Blood Dancers, Dakini Demon Women, Demongoyles, Demonlings, Soul Trackers, Red Flame Demon Lords |
| The Nightbane | 161-170 | Nightbane R.C.C. (161-163), Morphus appearance tables (163-167: an appearance table and 8 shape tables), 21 Nightbane Talents (168-170) |
| Dark Magic | 170-180 | Witchery rules: gifts of power, magic and union (170-172), minor and major pacts (173), Demon Familiar (174), Witch O.C.C. (174-175), Nightlands Witch O.C.C. and the Gift of the Nightlords (175-177), Shifter O.C.C. Revisited (177-180) |
| Random Rift tables | 181-184 | odds of rifts by date and event, duration, constant, periodic and random rift tables |
| The Diabolist and Summoner | 185-187 | conversion notes for wards and circles; the Necromancer as a pointer to Mystic Russia (187) |
| Possession | 188 | rules |
| ads | 189-192 | other Palladium books |

Creature total: **127 entries** in about 124 blocks (the back cover claims
over 120), plus the Demon Familiar (174).

### Who may play what (the book's own notes)

- Monsters only, by an explicit note: every BTS monster (69), Elementals
  (108), Thin Ones (41), Hounds (131), Hound Masters (132, not recommended),
  Living Chariots (134), Shadow Scorpion (137), Nightlords (147), Priest of
  Night (152).
- Optional player characters, by the book: Gargoyles and Gurgoyles (84,
  four blocks), Sowki (96), all six Were-Beasts at the G.M.'s choice (100-105),
  Doppleganger R.C.C. (122), Doppleganger Warlord and awakened Dopplegangers
  (124), Snake Bird at the G.M.'s discretion (144), the Nightbane R.C.C.
  (162). That is 15 of the 127.
- Witch O.C.C. (174): suggested as an NPC villain; a player Witch must be
  evil. Nightlands Witch (175-177) and Shifter (177-180) are full O.C.C.s.
- O.C.C.s printed for NPCs with no playability statement: Geo-Immortal (an
  NPC villain O.C.C., 126-128), Hell Riders (129-130, levels given for NPCs),
  Shadow Warlock (137-138, uses the Nightbane and Guardians table).
- Everything else (the Hades and Dyval demons, undead, the Red Flame demons,
  the remaining minions) has no player note and is a monster.

### Zero of these, and how that was checked

- **Spells: 0.** `Duration:` has 6 hits (talents and a power or two); no
  spell list, no `Range:`/`Duration:`/P.P.E. triplets. Witchery gifts point
  to existing spell lists.
- **Psionic powers: 0.** Creature psionics name existing powers.
- **Skills: 0.** No new-skill section.
- **Gear: 0 rows.** `credits` occurs only as starting money (128, 130, 138,
  152) and one creature's market value (126). The Nightbane's Skins capes
  (122) are an unpriced artifact in prose.
- **Vehicles: 0.** Living Chariots and Gauntsteeds are creatures.
- **Experience tables: 0** (see above).

## Classes

| class | pages | playable? | held? |
|---|---|---|---|
| Witch O.C.C. (pact witch) | 170-175 | evil only, suggested NPC | no Rifts witch of this kind; `witch` is the Palladium Fantasy class (id collides), `night-witch` and `hidden-witch` are Mystic Russia's, `african-witch` Africa's |
| Nightlands Witch O.C.C. | 175-177 | yes, evil | no |
| Shifter O.C.C. Revisited | 177-180 | yes | `shifter` held from Rifts Ultimate Edition p.120-126 |
| Sowki | 96-97 | optional | no |
| Werewolf, Werebear, Wereserpent, Weretiger | 99-105 | optional | no |
| Werejaguar, Werepanther | 101-103 | optional | `werejaguar` held from South America p.117-118 |
| Gargoyle, Gurgoyle, Gargoyle Lord, Gargoyle Mage, Gargoylite | 84-88 | optional | all five held from Triax and the NGR p.197-202 |
| Doppleganger R.C.C., Doppleganger Warlord | 122-124 | optional | `nb-doppleganger` held, Nightbane system; no Rifts version, no Warlord |
| Nightbane R.C.C. | 161-169 | optional | `nb-nightbane` held, Nightbane system |
| Snake Bird | 143-144 | optional | `nb-snake-bird` held, Nightbane system |
| Geo-Immortal, Hell Riders, Shadow Warlock | 126-138 | NPC O.C.C.s | no |

## Catalog diff

Run against **production** (`--remote`), 2026-12-16. No row in `creatures`,
`notable_npcs`, `spells`, `gear`, `skills`, `psionic_powers` or `vehicles`
has a `source_book` containing Dark Conversions or Conversion Book 3
(`q.mjs --remote`, seven counts, all 0). Entries files are in the session
scratchpad, not the repo.

### creatures (991 rows) and notable_npcs (1146 rows): 54 new, 73 held

`node scripts/catalog-diff.mjs --remote --table creatures --entries
creatures.json` (135 names, the kinds above plus split names) returns
**matched 43, missing 92**. Most misses are plural/singular (Deevils,
Imps, Gorgons) or are held as notable NPCs. Every miss was hand-checked
against the whole creature and NPC name lists. Per section:

| section | entries | held under a Rifts row | held only under another system | genuinely missing |
|---|---|---|---|---|
| Lesser Demons of Hades | 6 | 6 (Hades, D.B. 10) | 0 | 0 |
| Greater Demons of Hades | 8 | 7 (Hades) | 1: Four Demon Beetles, NPC 89 (Dragons and Gods, P.F.) | 0 |
| Lords of Hades | 5 | 0 | 5 NPCs (Dragons and Gods, P.F.) | 0 |
| Deevils | 13 | 13 (Dyval, D.B. 11; Deevil Wraiths as Wraiths 936) | 0 | 0 |
| Deevil Lords | 2 | 0 | 2 NPCs (Dragons and Gods, P.F.) | 0 |
| Unaffiliated | 2 | 1 (Winter Storm Ice Demon, Dyval) | 1: Thin One 751 (Baalgor Wastelands, P.F.) | 0 |
| Undead | 16 | 0 | 0 | **16** |
| BTS monsters | 24 | 11 (Banshee 889, Dar'ota 947, Dybbuk 946, Mindolar 948, Death Weaver 945 from Vampire Kingdoms; Garkain 532 from Australia; Gargoyle family 591-595 from Triax) | 0 | **13**: Boschala, Dimensional Ghoul, 5 Entities, Goqua, Grave Ghouls, Gremlins, Hell Hounds, Malignous, Sowki |
| Were-Beasts | 6 | 2 (one row, Werejaguar / Werepanther 360) | 0 | **4**: Werewolf, Werebear, Wereserpent, Weretiger |
| Elementals | 12 | 0 | 12 (Dragons and Gods, P.F.: Lava Monster is Minor Earth-Lava Elemental 92, Ice Monster is Minor Ice Elemental 100, Earth-Tree/Plant is 91) | 0 |
| Dark Minions | 19 | 0 | 6 (Nightbane RPG: Ashmedai 295, Doppleganger 291, The Hounds 292, Hound Masters 293, The Hunters 294, Namtar 296) | **13**: Doppleganger Warlord, Flesh Lampreys, Gauntsteeds, Geo-Immortal, Giant Scorpions, Great Hound, Hell Riders, Living Chariots, Shadow Scorpion, Shadow Warlock, Skinners, Slitherers, Trappers |
| Waste Creatures | 4 | 0 | 3 (Nightbane RPG: Waste Coyote 297, Snake Bird 298, Lizard King 299) | **1**: Emperor Crab |
| Nightlords | 3 | 0 | 3 (Nightbane RPG: Nightlords 584, Night Princes 300, Priest of Night 585) | 0 |
| Red Flame Demons | 7 | 0 | 0 | **7** |
| **total** | **127** | **40** | **33** | **54** |

The Demon Familiar (174) is held, 940 (Vampire Kingdoms). False matches
rejected: the Revenant notable NPC (Siege on Tolkeen) is one individual, not
the undead type; Dire Harpies is held as such (927), not as Harpies;
Slitherer is not the New West Oborus-Slitherer; Hell Hounds is not Kill Hound
or Alu Demon Hound.

### talents (25 rows): 5 new, 16 held

The book prints 21 Nightbane Talents (168-170). `--table talents` returns
matched 15, missing 5; hand-check adds Splittin' Image (held; the entry was
dropped by an encoding slip in the entries file) and The Shroud (held as
Shroud). Genuinely missing: **Animate Shadow, Darkbonds, Remove Facade,
Shadows of Fear, Shadow Storm**. Every held talent cites Nightbane RPG.

### morphus_characteristics: 1 table not held

The book's shape tables are Arachnid, Biomechanical, Feline, Insectoid,
Mineral, Reptilian, Stigmata and Unearthly Beauty (163-167), behind an
appearance table that routes differently from the held one (Nightbane RPG
p.92). All but **Mineral** (166, 9 percentile rows) are held from Nightbane
RPG; the held appearance table has no route to a Mineral table.

### classes

Checked by LIKE queries on `imported_classes` (witch, shifter, were,
gargoyle, doppleganger, nightbane, snake bird, hound, immortal, shadow):
results in the Classes table above. spells, skills, psionic_powers and gear
were not diffed: the book defines none.

## Extraction plan

Phase 4 costs money; everything above was free. One batch is one PR.
Printed page = cache page throughout. Creatures via
`node scripts/bestiary-sql.mjs`, classes via `class-import`, flat rows via
`node scripts/rows-sql.mjs`.

**The gap (batches 1-11):**

1. **Undead I, 8 creatures** (Aberrations, Blighters, Blood Wraiths, Bone
   Fiend, Evisceral, Festulent, Gravedigger, Harbinger), printed 46-57,
   cache p046-p057, `creatures`. Read the rules on 44-46 for the shared
   undead vulnerabilities, cite them, do not repeat them per row.
2. **Undead II, 8 creatures** (Jaliquette, Mortoii, Rawhead, Revenant,
   Sladka, Sleepwalker, Spell Magic Zombie, Voodoo Xombie), printed 57-69,
   cache p057-p069, `creatures`.
3. **BTS I, 6 or 7 creatures** (Dimensional Ghoul and the five Entities, and
   Boschala if ruling 4 says so), printed 71-83, cache p071-p083,
   `creatures`. Render p072 (Boschala tables) and p082-p083 (the Possessing
   Entity's block starts with no label on its page).
4. **BTS II, 6 creatures** (Goqua, Grave Ghouls, Gremlins, Hell Hounds,
   Malignous, Sowki), printed 89-97, cache p089-p097, `creatures`. Render
   p089.
5. **Were-Beasts, 4 creatures** (Werewolf, Werebear, Wereserpent,
   Weretiger), printed 99-105, cache p099-p105, `creatures`, playable flag
   per ruling 2.
6. **Dark Minions I, 6 creatures** (Doppleganger Warlord, Flesh Lampreys,
   Gauntsteeds, Giant Scorpions, Great Hound, Living Chariots), printed
   123-135, cache p123-p135, `creatures`. Render p131.
7. **Dark Minions II and the Waste, 5 creatures** (Shadow Scorpion,
   Skinners, Slitherers, Trappers, Emperor Crab), printed 137-143, cache
   p137-p143, `creatures`.
8. **Red Flame Demons, 7 creatures**, printed 152-160, cache p152-p160,
   `creatures`.
9. **NPC O.C.C.s, 3 rows** (Geo-Immortal, Hell Riders, Shadow Warlock),
   printed 126-138, per ruling 3 (`creatures` as NPC blocks).
10. **Witches, 2 classes** (Witch O.C.C., Nightlands Witch O.C.C., with the
    gifts and pacts they draw on), printed 170-177, cache p170-p177,
    `class-import`. The Witch needs an id other than `witch` (Palladium
    Fantasy's). Render p176.
11. **Nightbane Talents, 5 rows** (Animate Shadow, Darkbonds, Remove Facade,
    Shadows of Fear, Shadow Storm), printed 168-170, `talents`, system
    `nightbane`, via `rows-sql.mjs`.

**Conditional on rulings (batches 12-17):**

12. **Optional R.C.C.s, up to 6 classes** (Sowki, Werewolf, Werebear,
    Wereserpent, Weretiger, Doppleganger Warlord), printed 96-105 and
    123-124, `class-import`, only if ruling 2 says classes.
13. **Elementals I, 7 Rifts creatures** (Major and Minor Air, Major Earth,
    Lava Monster, Minor Earth, Mud Mound, Earth-Tree/Plant), printed
    106-114, cache p106-p114, `creatures`, ruling 1. Render p110, p112.
14. **Elementals II and the Thin Ones, 6 Rifts creatures** (Major and Minor
    Fire, Major and Minor Water, Ice Monster; The Thin Ones 40-43), printed
    115-118 and 40-43, `creatures`, ruling 1. Render p116.
15. **Nightbane conversions I, 6 Rifts creatures** (Ashmedai, Doppleganger,
    Hounds, Hound Masters, Hunters, Namtar and the Hollow Men), printed
    121-136, `creatures`, ruling 1.
16. **Nightbane conversions II, 6 Rifts creatures** (Waste Coyote, Snake
    Bird, Lizard King, Nightlord with Avatars, Night Princes, Priest of
    Night), printed 143-152, `creatures`, ruling 1.
17. **Demon and Deevil Lords, 8 Rifts notable NPCs** (Four Demon Beetles,
    Abrasax, Belphegor, Modeus, Mictla, Succor-Bemoth, Sahtalus, Mephisto),
    printed 24-28 and 39, `notable_npcs`, ruling 1. Render p017-p019 if the
    Greater Demons' tail is needed for the Beetles.

What is deliberately left, with the reason for each:

- The 40 entries held under a Rifts row (Hades and Dyval demons, the Vampire
  Kingdoms BTS monsters, Garkain, the Triax gargoyles, Werejaguar /
  Werepanther, Winter Storm Ice Demon) - held; batches compare nothing
  against them.
- Shifter O.C.C. Revisited (177-180) - ruling 5.
- Nightbane R.C.C. and Doppleganger R.C.C. as Rifts classes - ruling 6.
- The Mineral morphus table (166) - ruling 7.
- Alien Intelligence creation template (8-9), Elemental Forces common block
  (108) - templates, not creatures.
- Random rift tables (181-184) - no table in the schema holds a random
  table.
- Diabolist and Summoner conversion notes (185-187), Possession (188),
  Undead rules (44-46), Elemental possession (107-108) - rules text.
- Nightbane's Skins (122) - unpriced artifact in prose.
- Ads (189-192).

## Rulings this import needs from Nate

1. **Rifts rows for the 33 entries held only under another system** (12
   Palladium Fantasy elementals, the Thin One, 12 Nightbane creatures, 8
   Palladium Fantasy lords as NPCs). Recommended: add Rifts-system rows
   citing this book (batches 13-17), as Conversion Book One did for races the
   Palladium Fantasy catalog already held. Not taken: leave them to the
   S.D.C. rows and import the 54 genuine gaps only.
2. **Optional player creatures as classes.** Recommended: creatures
   (playable flag set) for the four new were-beasts, the Sowki and the
   Doppleganger Warlord, with classes deferred; the book gives them no
   skill list of their own beyond a note and borrows other classes'
   experience tables. Not taken: six R.C.C. classes now (batch 12).
3. **Geo-Immortal, Hell Riders, Shadow Warlock.** Recommended: creature
   rows as NPC blocks (batch 9); the book offers none as a player
   character. Not taken: three O.C.C. classes.
4. **Boschala** (71-72), a creature built by rolling on its own tables.
   Recommended: one creature row with the tables summarised in its
   description. Not taken: leave it out.
5. **Shifter Revisited.** Recommended: keep the held `shifter` (Rifts
   Ultimate Edition, the later text) and add nothing; a batch may note
   differences in `variant_note`. Not taken: a second Shifter class.
6. **Nightbane and Doppleganger R.C.C.s for Rifts.** Recommended: leave
   them; the held Nightbane-system classes stand. Not taken: Rifts-system
   copies.
7. **The Mineral morphus table** (9 rows). Recommended: leave it; the held
   appearance table cannot route to it. Not taken: add the table and a
   route to it.
8. **The Witch's id.** Recommended: `pact-witch` (the book calls the
   traditional kind a Pact Witch on 175). Not taken: `rifts-witch`.

## What the schema may not express

Candidates for `BOOK-INGEST-AUDIT.md`; none filed.

- Random rift tables (181-184) have no table.
- A creature built by tables (Boschala) has no home but its description.
- A creature block carrying a second creature's figures in parentheses (the
  Nightlord and its Avatars, 147-149) fits only as one row with a note.

## Not verified

- No stat figure was read: the survey located blocks and counted them.
- Block counts come from `Alignment:` lines and the Contents; the gargoyle
  block split (Gargoyle and Gurgoyle sharing one block) was read in the
  cache text, not on a render.
- Deevil Wraiths held as Dyval's Wraiths (936) was judged by name and book,
  not by figures.
- Whether the Hades, Dyval and Vampire Kingdoms rows agree with this book's
  figures was not checked.
- Whether any genuinely missing creature is held under a name not tried
  (for example in a book whose rows use a different name) is checked only
  by substring search across all 991 creature and 1146 NPC names.

## Close-out

The import closed 2026-12-18 with the witches. Nate ruled on 2026-12-16 to
take the recommended option on every ruling above, so:

- Ruling 1: Rifts-system rows were added for the 33 entries held only under
  another system (25 creatures slugged `<name>-rifts` and 8 notable NPCs);
  the held Palladium Fantasy and Nightbane RPG rows are untouched.
- Ruling 2: the Sowki, the four new were-beasts, the Doppleganger and the
  Doppleganger Warlord (and the Snake Bird) are creatures with `playable` 1;
  the six optional R.C.C. classes (batch 12) were not drafted.
- Ruling 3: the Geo-Immortal, Hell Riders and Shadow Warlock (and the Priest
  of Night) are creature rows as NPC blocks; no class.
- Ruling 4: the Boschala is one creature row with its tables summarised.
- Ruling 5: the Shifter O.C.C. Revisited (177-180) adds nothing; the held
  `shifter` (Rifts Ultimate Edition) stands.
- Ruling 6: no Rifts copies of the Nightbane and Doppleganger R.C.C.s;
  `nb-nightbane` and `nb-doppleganger` stand.
- Ruling 7: the Mineral morphus table (166) is left.
- Ruling 8: the Witch is `pact-witch`; `rifts-witch` was not taken.
- The 40 entries held under a Rifts row are left, and nothing was compared
  against them.

Not imported, on purpose: those 40 held entries (Hades and Dyval demons, the
Vampire Kingdoms BTS monsters, Garkain, the Triax gargoyles, Werejaguar and
Werepanther, Winter Storm Ice Demon); the Shifter Revisited; Rifts copies of
the Nightbane and Doppleganger R.C.C.s; the six optional R.C.C. classes; the
Mineral morphus table; the Alien Intelligence creation template (8-9) and the
Elemental Forces common block (108); the random rift tables (181-184); the
Diabolist and Summoner notes (185-187); Possession (188); the Undead and
Elemental possession rules; the Nightbane's Skins (122); and the ads
(189-192).

App gaps: one filed, `BOOK-INGEST-AUDIT.md` `F172` (the Pact Witch's Gift of
Power and major-pact picks). The three candidates under *What the schema may
not express* were absorbed by their batches (Boschala and the Nightlord as
one row with notes) or left with the content (the rift tables), and were not
filed.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-16 | `pal/docs/mercenaries-and-three-more-surveys` | cache built (193 pp, scan), survey written, offset verified |
| 2026-12-17 | `pal/data/dark-conversions-undead-a` | batch 1, first half: Aberrations, Blighters, Blood Wraiths and Bone Fiend as `undead` creatures (4 creatures, 7 attacks) in `~603-dark-conversions-undead-a.sql`, creatures citing this book 0 to 4, applied `--remote` before the merge; the shared undead rules (45-46) cited per row, the Blood Wraith's wood and silver immunity stored as the exception; no app gap found, no new finding |
| 2026-12-17 | `pal/data/dark-conversions-undead-b` | batch 1, second half: Evisceral, Festulent, Gravedigger and Harbinger as `undead` creatures (4 creatures, 6 attacks) in `~604-dark-conversions-undead-b.sql`, creatures citing this book 4 to 8, applied `--remote` before the merge; the Harbinger prints no Horror Factor, weight or average level, stored as absent; no app gap found, no new finding |
| 2026-12-17 | `pal/data/dark-conversions-undead-c` | batch 2, first half: Jaliquette, Mortoii, Rawhead and Revenant as `undead` creatures (4 creatures, 8 attacks) in `~605-dark-conversions-undead-c.sql`, creatures citing this book 8 to 12, applied `--remote` before the merge; the Revenant notable NPC (Siege on Tolkeen) left untouched; no app gap found, no new finding |
| 2026-12-17 | `pal/data/dark-conversions-undead-d` | batch 2, second half: Sladka, Sleepwalker, Spell Magic Zombie and Voodoo Xombie as `undead` creatures (4 creatures, 11 attacks) in `~606-dark-conversions-undead-d.sql`, creatures citing this book 12 to 16, applied `--remote` before the merge; the Zombies rows of Palladium Fantasy and Heroes Unlimited and Psyscape's Soulless Xombie left untouched; the Banshee on 69 held (Vampire Kingdoms); no app gap found, no new finding |
| 2026-12-17 | `pal/data/dark-conversions-boschala-ghoul` | batch 3, first part: the Boschala and the Dimensional Ghoul as `demon` creatures (2 creatures, 4 attacks) in `~607-dark-conversions-boschala-ghoul.sql`, creatures citing this book 16 to 18, applied `--remote` before the merge; the Boschala one row with its appearance tables summarised (ruling of 2026-12-16); the Dar'ota (73-74) and Dybbuk (75) held (Vampire Kingdoms); no app gap found, no new finding |
| 2026-12-18 | `pal/data/dark-conversions-entities` | batch 3, second part: the Poltergeist, Syphon Entity, Haunting Entity (the Quick Find's Ghost), Tectonic Entity and Possessing Entity as `entity` creatures (5 creatures, 4 attacks) in `~608-dark-conversions-entities.sql`, creatures citing this book 18 to 23, applied `--remote` before the merge; the Madhaven entities and ghosts, the Kachina Tectonic Spirit and the Haunting Child left untouched as other creatures; no app gap found, no new finding |
| 2026-12-18 | `pal/data/dark-conversions-goqua-gremlins` | batch 4, first part: the Goqua, Grave Ghoul and Gremlin as `demon` creatures (3 creatures, 7 attacks) in `~609-dark-conversions-goqua-gremlins.sql`, creatures citing this book 23 to 26, applied `--remote` before the merge; the Ghouls and Nasu (Hades), Paradise Ghoul, Dimensional Ghoul and Dybbuk left untouched as other creatures; Hell Hounds (92-93) left to the next batch; no app gap found, no new finding |
| 2026-12-18 | `pal/data/dark-conversions-hounds-sowki` | batch 4, second part: the Hell Hound, Malignous and Sowki as `demon` creatures (3 creatures, 8 attacks) in `~610-dark-conversions-hounds-sowki.sql`, creatures citing this book 26 to 29, applied `--remote` before the merge; the Sowki `playable` 1 with its class deferred (ruling of 2026-12-16); the Alu Demon Hound, Kill Hound, Demon Hounds and the Nightbane Hounds left untouched as other creatures; the Mindolar (94-96) and the Spider Demon (97) held (Vampire Kingdoms); no app gap found, no new finding |
| 2026-12-18 | `pal/data/dark-conversions-were-beasts` | batch 5: the Werewolf, Werebear, Wereserpent and Weretiger as `monster` creatures, all `playable` 1 with their classes deferred (4 creatures, 24 attacks) in `~611-dark-conversions-were-beasts.sql`, creatures citing this book 29 to 33, applied `--remote` before the merge; the Man-Wolf, Demon Bear and Were-Dragon left untouched as other creatures; the Werejaguar and Werepanther (101-104) held (South America); no app gap found, no new finding |
| 2026-12-18 | `pal/data/dark-conversions-minions-a` | Dark Minions, first part: the Ashmedai (`demon`) and the Doppleganger, Doppleganger Warlord, Flesh Lamprey and Gauntsteed (`monster`) as creatures (5 creatures, 8 attacks) in `~612-dark-conversions-minions-a.sql`, creatures citing this book 33 to 38, applied `--remote` before the merge; the Ashmedai and Doppleganger are Rifts-system rows slugged `ashmedai-rifts` and `doppleganger-rifts` beside the held Nightbane RPG rows 295 and 291, which are untouched (ruling of 2026-12-16); the Doppleganger and the Warlord `playable` 1 with their classes deferred, `nb-doppleganger` not copied; the Nightbane's Skins capes (122) not written; the Geo-Immortal (126) left to the next batch; no app gap found, no new finding |
| 2026-12-18 | `pal/data/dark-conversions-minions-b` | Dark Minions, second part: the Geo-Immortal and Hell Rider (`humanoid`, NPC blocks with their skills in `skills_note` and equipment and money in `occ_note`, no class drafted, ruling of 2026-12-16) and the Giant Scorpion and Great Hound (`monster`) as creatures (4 creatures, 4 attacks) in `~613-dark-conversions-minions-b.sql`, creatures citing this book 38 to 42, applied `--remote` before the merge; the Fire Scorpion, Serpent Hound, Sky Riders and the Nightbane Hounds left untouched as other creatures; the Hounds (130) left to the next batch; no app gap found, no new finding |
| 2026-12-18 | `pal/data/dark-conversions-minions-c` | Dark Minions, third part: the Hounds, Hound Masters, Hunters and Living Chariot (`monster`) and the Namtar (`demon`) as creatures (5 creatures, 14 attacks) in `~614-dark-conversions-minions-c.sql`, creatures citing this book 42 to 47, applied `--remote` before the merge; the Hounds, Hound Masters, Hunters and Namtar are Rifts-system rows slugged `hounds-rifts`, `hound-masters-rifts`, `hunters-rifts` and `namtar-rifts` beside the held Nightbane RPG rows 292, 293, 294 and 296, which are untouched (ruling of 2026-12-16); none is `playable`; the Namtar row is the beetle with the Hollow Man's profile in `pools_note`, as the held row does; no app gap found, no new finding |
| 2026-12-18 | `pal/data/dark-conversions-minions-d` | Dark Minions, fourth part: the Shadow Scorpion, Skinners and Slitherers (`monster`), the Shadow Warlock (`humanoid`, an NPC block with its skills in `skills_note` and equipment and money in `occ_note`, no class drafted, ruling of 2026-12-16) and the Trappers (`animal`) as creatures (5 creatures, 10 attacks) in `~615-dark-conversions-minions-d.sql`, creatures citing this book 47 to 52, applied `--remote` before the merge; none is `playable`; the New West Oborus-Slitherer left untouched as another creature; the Emperor Crab (142) left to a later batch; no app gap found, no new finding |
| 2026-12-18 | `pal/data/dark-conversions-waste-creatures` | the Infamous Nightlands Waste creatures: the Emperor Crab and the Snake Bird and Lizard King (`monster`) and the Waste Coyote (`animal`) as creatures (4 creatures, 12 attacks) in `~616-dark-conversions-waste-creatures.sql`, creatures citing this book 52 to 56, applied `--remote` before the merge; the Waste Coyote, Snake Bird and Lizard King are Rifts-system rows slugged `waste-coyote-rifts`, `snake-bird-rifts` and `lizard-king-rifts` beside the held Nightbane RPG rows 297, 298 and 299, which are untouched (ruling of 2026-12-16); the Snake Bird `playable` 1 with its class deferred, `nb-snake-bird` untouched; the Storm Crab left untouched as another creature; no app gap found, no new finding |
| 2026-12-18 | `pal/data/dark-conversions-nightlords` | the Nightlords: the Nightlord, the Night Princes (`demon`) and the Priest of Night (`humanoid`, an NPC block with its skills in `skills_note` and equipment and money in `occ_note`, its class not imported) as creatures (3 creatures, 4 attacks) in `~617-dark-conversions-nightlords.sql`, creatures citing this book 56 to 59, applied `--remote` before the merge; all three are Rifts-system rows slugged `nightlords-rifts`, `night-princes-rifts` and `priest-of-night-rifts` beside the held Nightbane RPG rows 584, 300 and 585, which are untouched (ruling of 2026-12-16); the Nightlord's Avatars are carried in the Nightlord row (ruling of 2026-12-16); none is `playable`; the Red Flame demons (152) left to a later batch; no app gap found, no new finding |
| 2026-12-18 | `pal/data/dark-conversions-red-flame` | the Red Flame Demons: the Asurk-Demonians, Blood Dancers, Dakini Demon Women, Demongoyles, Demonlings, Soul Trackers and Red Flame Demon Lords as `demon` creatures (7 creatures, 11 attacks) in `~618-dark-conversions-red-flame.sql`, creatures citing this book 59 to 66, applied `--remote` before the merge; none is `playable`; the Pantheons Asurkan and the Demon Goblin, Blood Hawk, Devilkins, Soul Snake and Red Child Demon left untouched as other creatures; the Priest of Night on 152 shipped with the Nightlords; no app gap found, no new finding |
| 2026-12-18 | `pal/data/dark-conversions-elementals-a` | Elementals I: the Major and Minor Air Elementals, Major Earth Elemental, Lava Monster, Minor Earth Elemental, Mud Mound and Earth-Tree or Plant Elemental as `elemental` creatures (7 creatures, 22 attacks) in `~619-dark-conversions-elementals-a.sql`, creatures citing this book 66 to 73, applied `--remote` before the merge; all seven are Rifts-system rows slugged `major-air-elemental-rifts`, `minor-air-elemental-rifts`, `major-earth-elemental-rifts`, `minor-earth-lava-elemental-rifts`, `minor-earth-elemental-rifts`, `mud-mound-rifts` and `earth-tree-or-plant-elemental-rifts` beside the held Palladium Fantasy rows (Dragons and Gods), which are untouched (ruling of 2026-12-16); none is `playable`; the Elemental Forces R.C.C. common block (108-109) cited per row, the Elemental Intelligences and possession rules (106-108) not stored; the Fire, Water and Ice Elementals (115-118) left to the next batch; no app gap found, no new finding |
| 2026-12-18 | `pal/data/dark-conversions-elementals-b` | Elementals II and the Thin Ones: the Major and Minor Fire Elementals, Major and Minor Water Elementals and Ice Monster (`elemental`) and the Thin One (`monster`) as creatures (6 creatures, 20 attacks) in `~620-dark-conversions-elementals-b.sql`, creatures citing this book 73 to 79, applied `--remote` before the merge; all six are Rifts-system rows slugged `major-fire-elemental-rifts`, `minor-fire-elemental-rifts`, `major-water-elemental-rifts`, `minor-water-elemental-rifts`, `minor-ice-elemental-rifts` and `thin-one-rifts` beside the held Palladium Fantasy rows (Dragons and Gods; the Thin One from the Baalgor Wastelands), which are untouched (ruling of 2026-12-16); none is `playable`; the Winter Storm Ice Demon (43) held (Dyval); no app gap found, no new finding |
| 2026-12-18 | `pal/data/dark-conversions-demon-lords` | the Demon and Deevil Lords: the Four Demon Beetles (one row), Abrasax, Belphegor, Modeus, Mictla, Succor-Bemoth, Sahtalus and Mephisto as Rifts-system notable NPCs (8 notable NPCs, 23 attacks) in `~621-dark-conversions-demon-lords.sql`, notable NPCs citing this book 0 to 8, applied `--remote` before the merge; all eight are slugged `<held slug>-rifts` beside the held Palladium Fantasy NPCs (Dragons and Gods), which are untouched (ruling of 2026-12-16); the Hades and Dyval demons (12-38) held under Rifts rows and not taken; no app gap found, no new finding |
| 2026-12-18 | `pal/data/dark-conversions-talents` | Nightbane Talents (batch 11): Animate Shadow, Darkbonds, Remove Facade, Shadows of Fear and Shadow Storm as `common` talents, system `nightbane` (5 talents) in `~622-dark-conversions-talents.sql`, talents citing this book 0 to 5, applied `--remote` before the merge; hand-written, because `rows-sql.mjs` cannot write the talents table (ruling of 2026-12-16); the sixteen held Nightbane RPG talents left untouched; the Mineral morphus table (166) left (ruling of 2026-12-16); no app gap found, no new finding |
| 2026-12-18 | `pal/data/dark-conversions-witches` | Witches (batch 10), the book's last batch: the Witch O.C.C. as `pact-witch` (ruling of 2026-12-16) and the Nightlands Witch O.C.C. as `nightlands-witch`, both Rifts, evil-tagged, with the pacts, gifts and Demon Familiar they draw on (170-177) as special abilities, in `add-pact-witch-class.sql` and `add-nightlands-witch-class.sql`, classes citing this book 0 to 2, applied `--remote` before the merge; `witch`, `night-witch`, `hidden-witch`, `african-witch` and `shifter` untouched; the Shifter Revisited (177-180) adds nothing (ruling of 2026-12-16); one app gap filed as `BOOK-INGEST-AUDIT.md` `F172` (a pick offered only on another pick's option); status set to `imported` |

### Facts for a later ruling

- The Evisceral's and Festulent's claw damage is printed as extra on the
  Supernatural P.S. punch with no damage kind of its own; it is stored as an
  M.D. attack (`is_mega_damage` 1), on the reading that it takes the punch's
  kind; the Evisceral's note says so (printed 53, 54).
- The cache's `1D4+]` on printed 55 is 1D4+1 on the render.
- The Jaliquette rolls only I.Q., M.E., M.A. and Spd; its physical
  attributes come from the body it takes, and its stored S.D.C. 1D6x10+40 is
  added to that body's own (printed 58).
- The Mortoii prints no average level of experience; stored as absent
  (printed 60).
- The Revenant's leap prints its metric figures swapped (20 ft as 12.2 m,
  40 ft as 6.1 m); stored in feet, the swap said in prose (printed 63).
- The Sladka's Spd prints as 1D6x10+34, but its printed 30-52 mph (48 to
  83 km) matches Spd 44 to 76 only; Spd stored as printed, the mismatch said
  in `pools_note` (printed 64).
- The Sladka's Rear Hoof Kick prints 5D6 without the M.D. label the kicks
  either side of it carry; stored as M.D., the attack's note says so
  (printed 64).
- The Spell Magic Zombie prints no Hit Points and N/A for M.E., M.A. and
  P.E.; its P.S. 20 is Bionic equivalent (printed 67).
- Neither the Spell Magic Zombie nor the Voodoo Xombie prints a level of
  experience; how each is made is stored in `occ_note` (printed 67, 68-69).
- The Boschala and the Dimensional Ghoul print both Mega-Damage (Rifts
  Earth) and S.D.C.-setting figures; M.D.C. is stored, and the S.D.C.-setting
  Hit Points, S.D.C., A.R. (and the Boschala's lower P.P.E. 1D4x10) are in
  `pools_note` (printed 71-74).
- Both print claw damage as a bonus on Supernatural P.S. damage; stored as an
  M.D. attack with a note saying so, as for the Evisceral (printed 73, 75).
- The Boschala prints no level of experience; stored as absent (printed 73).
- The five Entities are energy beings whose attributes the book marks not
  applicable apart from an I.Q., M.E., P.S. or speed; those are stored and the
  rest are N/A. A printed I.Q. of "14 or 15" (Syphon) is stored as 1D2+13 and
  "10 or 11" (Tectonic) as 1D2+9 (printed 78, 81).
- Hit Points, S.D.C. and A.R. stay empty for all five; the S.D.C.-setting
  figures (Hit Points equal to the M.D.C. figure, or 4D6+10 and 6D6+10) are in
  `pools_note` (printed 77-83).
- The Tectonic Entity's combat bonuses belong to its physical body only, and
  its body's S.D.C. or M.D.C. depends on what it is built from (eight
  materials); the material table is in `pools_note`, its four body-type
  strikes are attacks (printed 81-82).
- The Goqua, Grave Ghoul and Gremlin print both Mega-Damage (Rifts Earth) and
  S.D.C.-setting figures; M.D.C. is stored, and the S.D.C.-setting Hit
  Points, S.D.C., A.R. (and the Goqua's lower I.S.P. 1D6x10) are in
  `pools_note` (printed 90-92).
- The Gremlin's M.D.C. is printed as 1D6x10 plus the P.E. attribute number,
  stored as `1D6x10+PE` (printed 92).
- The Goqua's claw damage is printed as a bonus on Supernatural P.S. damage;
  stored as an M.D. attack with a note saying so, as for the Evisceral
  (printed 90).
- The Goqua's P.B. 1D4 is its monster form; a humanoid form it takes has P.B.
  2D4+20, in `pools_note` (printed 90).
- The Goqua's psionics are rated against a 10th level Mind Melter, and the
  Grave Ghoul and Gremlin print an average NPC level (1D4+1, 1D4+3) with no
  table; both are in prose, no class advances (printed 90-92).
- The Hell Hound, Malignous and Sowki print both Mega-Damage (Rifts Earth)
  and S.D.C.-setting figures; M.D.C. is stored, and the S.D.C.-setting Hit
  Points, S.D.C. and A.R. are in `pools_note` (printed 92, 94, 97).
- The Hell Hound's I.Q. is printed as animal intelligence and stored N/A; the
  Malignous I.Q. is printed as about equal to 7 and stored 7 (printed 92, 94).
- The Malignous M.D.C. 4D4x10+6 is its giant insect host's; the energy
  being's own 1D4x10 is in `pools_note` (printed 94).
- The Malignous skill list prints Swim twice, at 90% and 70%; both are kept
  in `skills_note` as printed (printed 94).
- The Sowki's P.P.E. is printed as 1D6x10+50 on Rifts Earth and 1D6x10+10
  elsewhere, and its Magic line gives 1D6x10+10 plus 3D6+10 per level; the
  Rifts Earth figure is stored (printed 97).
- The Sowki is the book's optional player character and uses the Ley Line
  Walker experience table, in `occ_note`; it is `playable` 1 with no class
  (printed 96-97).
- The four were-beasts take Hit Points as vampires do, not S.D.C. or M.D.C.:
  `hp` holds the base, its per-level die is in `pools_note`, and `sdc`, `mdc`
  and `ar` stay empty (printed 99-105).
- Spd is the human form; each animal form's speed is in `pools_note`
  (printed 100-105).
- The Wereserpent's P.P.E. is printed as 2D4x10 plus the M.E. attribute
  number, stored as `2D4x10+ME` (printed 104).
- The Werebear's spell list prints Summon and Control Canine for a bear; kept
  as printed (printed 101).
- The Weretiger's habitat prints cold to temperate climates, tundra and
  forests, the Werebear's wording; kept as printed (printed 105).
- The Wereserpent's Climb (+20) and the Weretiger's Climb (+10) print no
  percent sign; kept as printed (printed 104, 105).
- The Wereserpent and Weretiger name the Psi-Stalker experience table, in
  `occ_note`; the Werewolf and Werebear name none. All four are `playable` 1
  with no class (printed 100-105).
- The Ashmedai and the Gauntsteed print both Mega-Damage (Rifts Earth) and
  S.D.C.-setting figures; M.D.C. is stored, and the S.D.C.-setting Hit
  Points, S.D.C. and A.R. are in `pools_note` (printed 121, 126).
- The Ashmedai's M.D.C. drops while it wears a smaller shape (-100, -120,
  -150 by size); stored in `pools_note`. It is not printed as a player
  character and advances on the Burster O.C.C. table, in `occ_note`
  (printed 121).
- The Doppleganger, the Doppleganger Warlord and the Flesh Lamprey stay
  S.D.C. creatures on Rifts Earth. Their human-relative pools (normal rules
  plus 20 S.D.C.; Hit Points x2 and S.D.C. +120 for the Warlord) are not
  formulas and are in `pools_note`; `hp` and `sdc` stay empty for the two
  Dopplegangers (printed 123, 124).
- The Warlord's printed +6 P.S., +2 P.P., +3 P.E. and +6 Spd are folded into
  its 3D6 attribute formulas (printed 124).
- The Doppleganger's attributes are 3D6 across, its copy of a specific person
  taking that person's instead; the alignment roll against its double is in
  `alignment` (printed 122-123).
- The Flesh Lamprey prints no experience level (not applicable), stored as
  absent (printed 126).
- The cache's `SD6` for the Great Hound's war hammer is 5D6 M.D. on the
  render (printed 129).
- The Giant Scorpion prints S.D.C. 1D4x100 and Hit Points P.E. x5 and no
  M.D.C., though its pincers and stinger do Mega-Damage; stored as printed
  and said so in `pools_note` (printed 128).
- The Great Hound prints both Mega-Damage (Rifts Earth) and S.D.C.-setting
  figures; M.D.C. 1D4x100+44 is stored, and the S.D.C.-setting Hit Points,
  S.D.C. and A.R. are in `pools_note` (printed 129).
- The Geo-Immortal and the Hell Rider are O.C.C.s printed for NPCs; their
  O.C.C. skills are in `skills_note` and equipment and money in `occ_note`,
  and neither names an experience table (printed 127-130).
- The Hell Rider's attributes, Hit Points and S.D.C. are its race's; the
  human formulas are stored with the O.C.C.'s +1D4 P.S. and +1 P.E. folded
  in, and its +4D6 S.D.C. is in `pools_note` (printed 129).
- The Geo-Immortal's P.P.E. is printed as 2D4x10 plus the P.E. attribute
  number, stored as `2D4x10+PE`, its +3D4 a level in `pools_note`
  (printed 127).
- The cache's `Sth` and `2D4+]` on printed 131-137 are 5th and 2D4+1 on the
  render.
- The Hounds, Hound Masters, Hunters, Living Chariot and Namtar print both
  Mega-Damage (Rifts Earth) and S.D.C.-setting figures; M.D.C. is stored, and
  the S.D.C.-setting Hit Points, S.D.C. and A.R. are in `pools_note`
  (printed 130-136).
- The Hunters' Spd is on the ground; its flying speed 1D4x10+40 is in
  `pools_note` (printed 134).
- The Hound Master's bladed staff prints 3D6 plus Supernatural P.S. damage
  with no unit; stored as an M.D. attack, on the reading that Hound blades are
  Mega-Damage weapons on Rifts Earth, and the attack's note says so (printed
  130, 133).
- The Living Chariot's speed is printed in miles an hour (100 on the ground,
  200 flying, 50 on water), not as an attribute; Spd is not rolled and the
  speeds are in `pools_note` (printed 134-135).
- The Namtar block carries two bodies: the beetle's figures are stored, as the
  held Nightbane RPG row does, and the Hollow Man's attributes and M.D.C. are
  in `pools_note` (printed 136).
- None of the five names an experience table; each average level is in
  `occ_note` (printed 131-137).
- The Shadow Scorpion's stinger prints 4D6 under Damage and 3D6 plus P.S.
  bonus in its own paragraph; the attack stores 4D6 and its note says so
  (printed 137).
- The Shadow Scorpion prints both Mega-Damage (Rifts Earth) and
  S.D.C.-setting figures; M.D.C. 1D6x100+88 is stored, and the S.D.C.-setting
  Hit Points, S.D.C. and A.R. are in `pools_note` (printed 137).
- The Shadow Warlock is an O.C.C. printed for NPCs; its attributes, Hit Points
  and S.D.C. are its race's and not printed, so human 3D6 formulas are stored;
  its O.C.C. skills are in `skills_note`, equipment and money in `occ_note`,
  and it names the Nightbane and Guardians experience table (printed 137-138).
- Skinners stay S.D.C. creatures on Rifts Earth; the row holds the blob's
  figures, and the animated corpse's S.D.C. or M.D.C. is in `pools_note`
  (printed 139).
- The Slitherer's M.D.C. 1D6x10 is a medium one's main body; large and very
  large sizes and the 3D4 tentacles' M.D.C. are in `pools_note`. Its attacks
  a melee are its tentacle count plus two, so `combat` carries no attacks
  figure (printed 140-141).
- Trappers are not supernatural and print S.D.C. only (printed 141).
- The Lizard King's block runs to printed 145, past the 144 the Inventory
  gives for the Waste section (printed 144-145).
- The Emperor Crab prints M.D.C. by location only; `mdc` holds the carapace
  (main body), and the legs, eye stalks and pincer arms are in `pools_note`.
  It prints no S.D.C.-setting figures (printed 142).
- The Emperor Crab's stomp (3D6) and the Lizard King's tail swipe (2D6) print
  no unit; both are stored as M.D. attacks, each attack's note says so
  (printed 143, 145).
- The cache's `-S` (eye stalks) and `|` for a level 1 are -5 and 1 on the
  render (printed 142-145).
- The Waste Coyote, Snake Bird and Lizard King print both Mega-Damage (Rifts
  Earth) and S.D.C.-setting figures; M.D.C. is stored, and the S.D.C.-setting
  Hit Points, S.D.C. and A.R. are in `pools_note` (printed 143-145).
- The Snake Bird's M.D.C. adds 1D6 a level and its P.P.E. is P.E. x5 plus 12 a
  level, stored as `PEx5` with the per-level figures in `pools_note`
  (printed 144).
- The Snake Bird is the book's optional player creature and uses the Mystic
  experience table, in `occ_note`; it is `playable` 1 with no class. The
  Emperor Crab casts as a sorcerer of level 1D4+4 and names no table
  (printed 142-144).
- The Nightlord's Avatar figures are printed in parentheses inside the
  Nightlord's block; they are carried in that row's `pools_note`,
  `bonuses_note` and `natural_abilities`, not a row of their own. The
  Nightlord's M.D.C. 6D6x100+660 is stored; the S.D.C.-setting Hit Points,
  S.D.C. and A.R. (its own and the Avatar's) are in `pools_note`
  (printed 147-149).
- The Nightlord's +5 on perception rolls is a Nightbane RPG figure the book
  says does not apply on Rifts Earth; the bonuses prose says so (printed 147).
- The Night Princes print S.D.C. and Hit Points only and no M.D.C. figure for
  Rifts Earth, though they heal M.D.C./Hit Points; S.D.C. and Hit Points are
  stored as printed and `mdc` is absent (printed 149, 151).
- The Priest of Night is a human R.C.C. meant for G.M. villains; no
  attributes or pools are printed, so those columns are absent and its Gift of
  Power and P.P.E. are in `pools_note`. None of the three names an experience
  table (printed 147-152).
- The cache's `|` for 1 (sense ley lines, 1 mile) is 1 on the render
  (printed 148).
- The book prints every Red Flame Demon as a Rifts Mega-Damage villain;
  M.D.C. is stored, and the S.D.C.-setting Hit Points, S.D.C. and A.R. are in
  `pools_note`. None is a player character (printed 153-159).
- The Asurk-Demonians print their bio-regeneration as 3D6 S.D.C./Hit Points a
  minute on an M.D.C. creature; stored as printed (printed 153).
- The Demonlings' claw bonus (1D4) prints no unit; stored as an M.D. attack,
  the attack's note says so (printed 157).
- The Soul Trackers use the Hounds' experience table and the Asurk-Demonians
  advance as sorcerers, both in `occ_note`; the other five name no table. The
  Soul Trackers print no habitat line (printed 154-159).
- The cache's `1.Q.` (Soul Trackers) and `Diabolic!` (Demonlings) are I.Q. and
  Diabolic on the render; cache p160 is art (printed 157-160).
- The seven Elementals print both Mega-Damage (Rifts Earth) and
  S.D.C.-setting figures; M.D.C. is stored, and the S.D.C.-setting Hit
  Points, S.D.C. and A.R. are in `pools_note`. None is a player character
  (printed 108-115).
- The Lava Monster and the Earth-Tree each print a Minor and a Major in one
  entry; the row carries the Minor figures and the Major ones are in
  `pools_note` (printed 112, 114).
- The Lava Monster keeps this book's name under the slug
  `minor-earth-lava-elemental-rifts`, the held Palladium Fantasy row being the
  Minor Earth-Lava Elemental (printed 112).
- The Mud Mound's height prints 8-12 ft with 2.4 to 6 m; stored as printed,
  the size says so (printed 114).
- The Major Earth Elemental's S.D.C.-setting Hit Points print as
  6D6x100+600; stored as printed in `pools_note` (printed 111).
- None of the seven prints an experience level or table; `occ_note` says so
  (printed 109-115).
- The Fire, Water and Ice Elementals and the Thin Ones print both Mega-Damage
  (Rifts Earth) and S.D.C.-setting figures; M.D.C. is stored, and the
  S.D.C.-setting figures are in `pools_note`. The Ice Monster prints none for
  an S.D.C. setting. None is a player character (printed 41, 108, 115-119).
- The Minor Water Elemental's S.D.C.-setting Hit Points print as 5D6x100
  (500 to 3000), a range overlapping the Major's 1D4x1000+6D6x10; stored as
  printed in `pools_note` (printed 117, 118).
- The Minor Fire Elemental's bonuses are printed as already including its
  attribute bonuses, where the others' are in addition to them; its
  `bonuses_note` says so (printed 116-117).
- The Minor Water Elemental predicts weather with no percentage printed,
  where the Major prints 97% and the Ice Monster 90% (printed 117-119).
- The Ice Monster keeps this book's name under the slug
  `minor-ice-elemental-rifts`, the held Palladium Fantasy row being the Minor
  Ice Elemental (printed 118-119).
- The Thin Ones run onto printed 43, which ends with the Winter Storm Ice
  Demon (held, Dyval; not taken). None of the six prints an experience level
  or table; `occ_note` says so (printed 40-43, 115-119).
- The book gives every Lord of Hades Supernatural P.S. and P.E. (printed 25);
  the Deevil Lords get no such line, so their rows do not claim it (printed
  39-40).
- The S.D.C.-setting figures, where printed (the Four Demon Beetles, Sahtalus
  and Mephisto), are in `bonuses_note`, not `pools_note`: `notable_npcs` has
  no `pools_note` (printed 24-25, 39-40).
- Sahtalus's stat block says only pure iron harms him, and its closing note
  says magic and Mega-Damage weapons do full damage; both are recorded in
  `natural_abilities`, neither chosen (printed 39).
- Succor-Bemoth's block runs onto printed 29, past the 28 the Inventory gives
  for the Lords of Hades; Mephisto's runs onto printed 40 (printed 28-29,
  39-40).
- The cache's `Sth` (Belphegor's spell proficiency) and `1 1th`
  (Succor-Bemoth) are 5th and 11th on the render (printed 26, 28).
- Shadow Storm prints only a price per yard of radius (4 P.P.E.), so its
  stored activation minimum is one yard's 4, the schedule in `ppe_note`
  (printed 170).
- The cache's `Sth` (Remove Facade's level gate) is 5th on the render
  (printed 170).
- Neither witch prints or names an experience table; the Nightlands Witch is
  "basically the same" as the Pact Witch, so neither class stores an
  `xp_table` (printed 174-177).
- The Gift of Magic prints +1 to save vs magic and Horror Factor beside the
  +1 Spell Strength at levels three, seven and thirteen; the saves are stored
  as gained at those levels, and Spell Strength is prose (printed 172).
- The Gift of the Nightlords' Fire Blast is the invocation the catalog holds
  as Fireblast; no stub spell was written (printed 175-177).
- Each witch's 3D4x1000 in Black Market items is not coin, so only the
  4D6x1000 credits are `starting_money` (printed 174-177).

### What remains

Everything in the extraction plan from batch 6 (Dark Minions I) on, less the
Doppleganger Warlord, Flesh Lampreys, Gauntsteeds, Giant Scorpions, Great
Hound and Living Chariots (shipped), the Shadow Scorpion, Skinners, Slitherers and Trappers from batch 7
(shipped), the Emperor Crab from batch 7 (shipped), the Geo-Immortal, Hell Riders and Shadow Warlock from batch 9 (shipped), the Ashmedai,
Doppleganger, Hounds, Hound Masters, Hunters and Namtar from batch 15 (shipped) and the Waste Coyote, Snake Bird and
Lizard King, the Nightlord with its Avatars, the Night Princes and the Priest of Night from batch 16 (shipped), and the seven Red Flame Demons, batch 8 (shipped), and the seven Elementals of batch 13 (shipped), and the Fire, Water and Ice Elementals (115-119) and the Thin Ones (40-43) (shipped), and the eight Demon and Deevil Lords of batch 17 (shipped), and the five Nightbane Talents of batch 11 (shipped), and the two witches of batch 10 (shipped). Nothing in the plan remains; batch 12 was not run (ruling 2). The Banshee (69), the
Dar'ota (73-74), the Dybbuk (75), the Garkain (83), the gargoyles (84-88), the Mindolar
(94-96), the Spider Demon (97) and the Werejaguar and Werepanther (101-104) are held
and are not imported.
