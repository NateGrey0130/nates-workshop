# Splicers Role-Playing Game (core book) — survey

**Status:** `imported` — the three skill batches are in (descriptions on printed 189-206: 20 new skills, 87 held skills tagged `splicers`, 24 `splicers` skill bases; the three Wilderness skills they left on printed 203 are tagged too, with one more base, 2026-12-25) (2026-12-22), and the gear on printed 129-142 (the 52 rows of the equipment chapter) and 62-64 (the 7 robot weapons) (2026-12-23), and the android and four drones on printed 29-36 (5 of the 21 machines) (2026-12-23), and the four robots starting on printed 36-44 (9 of the 21) (2026-12-24), and the five robots starting on printed 45-53 (14 of the 21) (2026-12-24), and the last six robots, starting on printed 54-62, which close the machines (20 rows for the 21 counted) (2026-12-24), and the first three war mounts, on printed 110-118 (3 of the 9) (2026-12-24), and the last six, on printed 118-129, which close the war mounts (9 of the 9) (2026-12-25), and the first two O.C.C.s, Archangel and Biotic, on printed 143-149 (2 of the 10) (2026-12-25), and the Dreadguard and Outrider, on printed 149-153 (4 of the 10) (2026-12-25), and the Packmaster and Roughneck, on printed 153-156 (6 of the 10) (2026-12-25), and the Saint and Scarecrow, on printed 156-162 (8 of the 10) (2026-12-26), and the Skinjob and Technojacker, on printed 162-167, which close the O.C.C.s (10 of the 10) (2026-12-26), and the five Resistance NPCs on printed 67-70 (2026-12-26), and the 23 sensory Bio-E enhancements on printed 78-82 (23 of the 135) (2026-12-26), and the 19 defensive ones on printed 82-85 (42 of the 135) (2026-12-26), and the 19 anatomical ones on printed 85-89 (61 of the 135) (2026-12-26), and the 26 limb, leg, flight and tail ones on printed 89-95 (87 of the 135) (2026-12-26), and the first 18 bio-weapons, on printed 95-101 (105 of the 135) (2026-12-26), and the last 24, with the 2 light cells and the 4 ranged weapon upgrades, on printed 101-107, which close the Bio-E catalog (135 of the 135) (2026-12-26). That is the whole extraction plan; what was left out on purpose is listed under it. Its own game, the `splicers` `system`. (surveyed 2026-12-20)

**Rows citing this book:** classes 10, gear 60, vehicles 20, skills 20, skill_system_bases 25, bio_e_items 135, notable_npcs 5, creatures 9

**MOS:** splicers-archangel 37 choose 2, splicers-biotic 34 choose 2, splicers-dreadguard 36 choose 1, splicers-outrider 37 choose 2, splicers-packmaster 36 choose 2, splicers-roughneck 38 choose 4, splicers-saint 28 choose 1, splicers-scarecrow 38 choose 3, splicers-skinjob 2 choose 1, splicers-technojacker 36 choose 1

Slug `splicers`. Cached 2026-12-20 from `Splicers - Core.pdf`, 226 PDF pages,
**text layer** (no OCR). Palladium, copyright 2004, First Printing October
2004 (printed 2). **Splicers is its own game**, not a Rifts world book: same
engine family, its own setting (a future Earth ruled by the machine
intelligence N.E.X.U.S.), its own ten O.C.C.s, its own skill list and a
character-building currency, Bio-E, that no other system in the catalog has.
Like `nightbane-core`, the import question is first a *system* question.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

From `scripts/books.json` → `splicers`: `page_offset: 1`, `printed_pages: 223`,
no `page_offset_exceptions`. Cache file page = printed folio + 1, so printed
folio F is `p<F+1>.txt`.

- **+1 verified 2026-12-20 by folio on every folio-bearing cache page
  p003-p225** — one region, no exceptions. Spot readings: cache p003 reads 2,
  p101 reads 100, p170 reads 169, p224 reads 223.
- Cache p001 is the cover, p226 the back cover. Contents and Quick Find are
  printed 4-5 (cache p005-p006).
- **`printed_pages` is 223, not 224.** `ocr-book.py` measured 224 (the
  manifest still says so): 224 is the last folio, but it sits on a Beyond the
  Supernatural house ad (cache p225). Printed 223 (cache p224, the robot
  damage and missile tables) is the last page with game content.
- **Blank in the cache** (art pages, no text): printed 14, 22, 23, 69, and 144
  (cache p145, the art page between the O.C.C. list and the Archangel).

### Cache health

| measure | value | what it means |
|---|---|---|
| welded_pages | 5: cache p071, p075, p111, p188, p224 | two columns run together; read those pages off a render before trusting column order |
| corrupt_pages | 7 pages at 1 glyph each: cache p088, p092, p130, p149, p168, p193, p219 | one unmapped glyph per page; harmless to counts |
| substituted_digits | 78 pages; worst p224 (20) and p123 (12) | the digit cipher below |

**The digit cipher.** The text layer swaps glyphs inside numbers: `S` stands
for 8 or 5, `0` for D inside a dice expression (`106` is 1D6), `l` and `I`
for 1, `O` for 0. Read every figure as the dice expression it can only be:
`2D4xlO` is 2D4x10, `SOOmph` is 500 mph. The worst trap is on Host Armor's
per-level main body gain, printed 71: the layer reads `208+8`, and the
render-checked reading is **2D8+8**. The S=8 reading was confirmed against
renders of printed 133 and 139. Search with GLOB, not LIKE, when a number
matters (`text-layer-caches-carry-a-digit-cipher` memory).

## The book's authority tables

| page | table | states |
|---|---|---|
| **4-5** | *Contents* | the section map below |
| **5** | *Quick Find* | topic pointers to the body; settles which page is the canonical one for a topic printed twice (Bio-Comms 80 and 129; crossing over 13 and 167; Dreadguard 15 and 149; Horror Factor **210**) |
| **11** | *Hostile Response Table* | the Nanobot Plague's d100 result table, 15 bands 01-10 to 141-150, plus the four exposure classes that add 0/+10/+30/+50 |
| **78-107** | *Bio-E catalog* (Step Four) | every Host Armor enhancement with its Bio-E cost and prerequisite; 135 rows; the only price list for the build currency |
| **143** and **177** | the O.C.C. list | both name exactly ten playable O.C.C.s; neither names the Engineer or the Librarian |
| **183** | *Splicer O.C.C. Experience Tables* | seven ladders, levels 1-15, some shared by two O.C.C.s |
| **184-185** | O.C.C. Skill Programs | 42 named programs, each taken once |
| **187-188** | *Skill List* | the 12 categories and every skill in them; a few skills listed under two categories |
| **213** | saving throws | the standard Palladium save table |

The Contents section map, condensed (printed pages):

| pages | section |
|---|---|
| 6-23 | The Rebellion Against the Machine; Nanobot Plague 9; game mechanics for it 11; Crossing Dimensions 13; Bio-Technology 13; Engineers, Saints, Biotics, Dreadguard, Librarians 15-16; world overview 16 (Boneyards 17, Ghost Towns 18, Retro-Villages 19) |
| 24-28 | Know Your Enemy: the mind of the Machine; The Seven Personalities 25 |
| 29-64 | Robots of N.E.X.U.S.: drones 29-36, robots 36-62 (common features 36, targeting 38), robot weapons 62-64, typical patrols 64 |
| 65-69 | The Human Resistance; Great House of the Barren Marsh 66; Splicer Society 67; Ralph "the Red" Bellamy 67 |
| 70-108 | Splicer Technology: Host Armor & Bio-Tech Construction Rules — Step One 70, basic statistics 71, Step Two (metabolism) 72, Step Three (customization) 76, unspent Bio-E 77, Step Four (enhancements) 77, ranged weapon upgrades 107, worked example 107 |
| 109-128 | War Mounts: common features 109, Behemoth 110, Dracos 113, Gorehounds 116, Grendel 118, Horses 121, Mega-Horses 122, Leviathan 122, Strider 124, Zephyr 127 |
| 129-142 | Equipment & Bio-Weapons: currency 129, misc Bio-Tech 129, melee 130, ranged 132, explosives 137, conventional armor 137, Living Body Armor 138, Proto-Host Armor 140, Wing Packs 141 |
| 143-168 | Splicer O.C.C.s: Archangel 143 … Technojacker 164; Characters from other Palladium games 167 |
| 168-223 | The Game Mechanics: creation steps 1-5 169-178, experience 181-183, skills 184-206 (list 187, Espionage 190, Physical 195, W.P. 203), combat 207, Horror Factor 210, Hand to Hand 214, guns 216-218, missile combat 219, robot damage tables 221-223 |

**Printed once or twice.** Bio-E costs are printed once (Step Four), so they
are transcribed. Horror Factor is printed twice, and the two passages disagree
(see *Game system*). The no-Hand-to-Hand attack schedule is printed twice
(p.210 and p.214) and disagrees too.

## Inventory

Counted by structure over all 226 cached pages, not by reading prose.

| section | printed pages | what is there |
|---|---|---|
| Setting | 6-23 | history, the Nanobot Plague and its two tables (pp.9-12), crossing dimensions (p.13), Bio-Tech and its keepers (pp.13-16), terrain types (pp.16-22) |
| The Machine | 24-28 | N.E.X.U.S. and its **7 personalities** (Eve, Freya, Gaia, Hecate, Ishtar, Kali, Lilith), each with I.Q./M.A./M.E., alignment and an AI level — lore, not player material |
| Robots | 29-64 | **21 machines**: 1 android, 4 drones, 16 robots (the Mini-Transport Platform has no block of its own, it is half the Transport Platform); **7 robot weapons** (pp.63-64); patrol tables (pp.64-65) |
| The Resistance | 65-69 | Great Houses, the Barren Marsh, society; **5 stat-blocked NPCs** (Ralph "the Red" Bellamy, Dreadguard 8; Brian Paquette, Skinjob 7; John LaCount, Archangel 3; Kevin Solima, Biotic 1, block ends on printed 70; Sean Roddy, Outrider 5, printed 70, missed by the survey and added 2026-12-26) |
| Host Armor construction | 70-108 | the four-step build: base statistics, **8 metabolisms**, Bio-E, **135 enhancements** in 11 groups (pp.78-107); a worked example (Ralph's armor, pp.107-108) |
| War Mounts | 109-128 | **9 entries**: 6 true War Mounts (Behemoth, Dracos, Grendel, Leviathan, Strider, Zephyr), the Gorehound (a Packmaster's dog, not a full War Mount), the ordinary Horse and the Mega-Horse (an M.D.C. animal, not a War Mount) |
| Equipment & Bio-Weapons | 129-142 | **52 gear rows**: equipment 5 (incl. the standard Wing Pack), melee 18, ranged 14, explosives 6, conventional armor 4, living armor 5 (incl. Proto-Host Armor) |
| O.C.C.s | 143-167 | **10 playable O.C.C.s**; rules for characters from other Palladium games (pp.167-168) |
| Rules | 167-223 | creation, attributes, strength, H.P./S.D.C./M.D.C., **168 skills** in 12 categories, **42 skill programs**, alignments, **7 XP ladders**, combat, 5 Hand to Hand styles, saves, Horror Factor, guns, missiles, robot critical tables |

Skills by category (the 168): Communication 11, Domestic 10, Espionage 14,
Medical 13, Military 13, Physical 22, Rogue 11, Science 9, Technical 11,
Transportation 10, Wilderness 12, Weapon Proficiencies 32.

Named without a stat block: Warlord David Anhorn (p.66), Augustus the Third
Librarian (narrator), Christina Marchetti (p.8); Sewer Crawlers (p.21),
generic Hunter-Killer robots (p.30), and the Nature Preserve wildlife (p.18),
which the book defers to later sourcebooks.

### Zero of these, and how that was checked

**No spells, no psionic powers, no P.P.E. or I.S.P. for player characters.**
A whole-cache grep, p001-p226:

| term | hits | where |
|---|---|---|
| `P.P.E.` | 4 | all on p.167, the import rules for outside mages |
| `I.S.P.` | 2 | p.158 (a Saint power that costs none) and p.167 (import rules) |
| `psionic` | 22 on 16 pages | save-bonus wording, immunity notes, conversion notes |
| `magic` | 52 on 22 pages | the same, plus p.13 and p.167-168 |
| `psychic` | 18 on 8 pages | conversion notes; one hint of latent ability, p.148 |

pp.167-168 make the world a magic dead zone with no ley lines; an imported
mage keeps half permanent P.P.E., at half effect, double cost, triple
recovery; an imported psychic pays double I.S.P. and recovers at half speed;
natives have neither. p.13 adds that imported magic and psionics do S.D.C./H.P.
damage only. No stat block in the book carries a spell list, a psionic list,
a P.P.E. base or an I.S.P. base. The Saint's healing powers (p.157) are
innate O.C.C. abilities with unlimited uses, not psionics.

No R.C.C.s, no P.C.C.s, no racial classes: every playable class starts as a human.

## Classes

### Playable O.C.C.s (10) — pages 143-167

Multi-class and dual-class are forbidden (p.143, again p.177). Nine of the
ten are born in the Resistance. A G.M. may waive an attribute requirement
missed by 1-2 points (p.177).

| class | pages | XP table (p.183) | base S.D.C. or M.D.C. | living gear and its Bio-E |
|---|---|---|---|---|
| Archangel | 143-146 | Archangel | S.D.C. 40 + Physical | personal Wing Pack (Radar; 2D10+20 for sensory, 3D10+35 for ranged weapons, +12 per level); Living Body Armor 5D10+45, limited groups; no Host Armor, no mount |
| Biotic | 146-149 | Biotic & Packmaster | **M.D.C. being**: P.E. x10, +1D8 per level from 2 | its OWN body: 3D4x10+50 Bio-E from the full Step Four menu; Warlord grants (usually 3D10+25) at about 3, 6, 9; Living Body Armor 2D6+22; Biotic Insanities table (pp.148-149, 20 entries) at levels 1, 5, 10, 15 |
| Dreadguard | 149-151 | Dreadguard | S.D.C. 45 + Physical | **full Host Armor**, unrestricted, +1D4x10 Bio-E per level; Living Body Armor 5D10+50; Code of Duty (pp.149-150) |
| Outrider | 151-153 | Roughneck & Outrider | S.D.C. 30 + Physical | personal War Mount 2D4x10+20, +12 per level; restricted Host Armor (4 metabolisms; M.E.+P.E.+1D6x10+20, +2D8 per level); Living Body Armor 2D10+30 |
| Packmaster | 153-155 | Biotic & Packmaster | S.D.C. 25 + Physical | Gorehounds: 3 at level 1, +1 at 3, 5, 7, 9, 12, 14; each 6D6+36 Bio-E, +1D10+20 per level split among them; special Heavy Hide armor with two small pools |
| Roughneck | 155-156 | Roughneck & Outrider | S.D.C. 60 + Physical | restricted Host Armor (4 metabolisms; M.E.+P.E.+1D8x10+35, +2D10 per level); Living Body Armor 3D10+40, limited groups |
| Saint | 156-159 | Scarecrow & Saint | **M.D.C. being**: 4D4x10 + P.E., +1D8 per level from 2 | no Bio-E pool; six tentacles and seven innate healing powers; standard light Leatherback, no enhancements |
| Scarecrow | 159-162 | Scarecrow & Saint | **M.D.C. being**: 1D6x10 + P.E., +2D6 per level from 2 | no Bio-E pool; Supernatural P.S., super-abilities, Horror Factor 9 rising; Elixir addiction with a detox exit that re-rolls the character; two standard armors |
| Skinjob | 162-164 | Skinjob | **M.D.C. being**: skin 3D6x10+60, +2D8 per level from 2 | no living armor; Chameleon Skin, Stealth Field, Silent Prowl, Feign Death |
| Technojacker | 164-167 | Technojacker | S.D.C. 40 + Physical | **barred from all Bio-Tech**; Nanobot Armor 1D8x10+25 or scrap armor 1D4x100+40 as an O.C.C. power; Meld with Machines; Jury-Rigging special skill |

Four O.C.C.s are M.D.C. beings (Biotic, Saint, Scarecrow, Skinjob). The
Technojacker is an S.D.C. being whose armor is a power, not his body.

Every O.C.C. block carries: alignment, requirements, attribute bonuses, O.C.C.
bonuses, S.D.C. or M.D.C., Common Skills modifier, 2-5 Skill Programs (fixed
plus "of choice" with a forbidden list), an Elective table by category, a
Secondary count with level steps, equipment and two-part starting money.

### NPC-only: Engineer and Librarian (pp.15-16)

Described only in the in-world lecture of pp.15-16: the Engineer is rooted
for life to a Gene-Pool, the Librarian is fused to a Brain-Pool (its
knowledge-stab, 6D6 S.D.C./1D6 M.D., is its only stat). No stat block, no
requirements, no skills; the O.C.C. lists of p.143 and p.177 exclude both.
The Saint becomes an Engineer 3D8+50 years on (p.159). Not missing classes.

## Game system

Compared against the three Palladium systems the creator already runs. Pages
are printed folios.

| subsystem | verdict |
|---|---|
| Attributes and rolling | **same as rifts**: eight attributes on 3D6, exceptional 16-18 adds 1D6 (and another on a 6), initial roll only (p.169) |
| Attribute bonus chart | **same as rifts** for 17-30 (p.170); the 16 column is scrambled in the text layer and unread (render printed 170, cache p171); beyond-30 rules match Rifts Ultimate (pp.170-171); Speed chart to Spd 293 = 200 mph (p.170) |
| Strength categories | **differs**: three categories, ordinary, **Robot** and Supernatural (pp.170-173). There is no Augmented. Splicers use the Robot table **only while wearing Host Armor** (p.171); Robot P.S. 16-20 does 1 M.D. full punch, up to 51-60 at 6D6 M.D. full / 2D6x10 power punch; carry 25 x P.S. Supernatural for War Mounts, the Scarecrow, Proto-Host Armor (carry 50 x P.S. from 18) (p.172) |
| H.P. and S.D.C. | **same as rifts**: H.P. = P.E. + 1D6, +1D6 per level (p.173, again p.212); base S.D.C. per O.C.C., Physical skills add; recovery and coma rules standard (pp.174-175); A.R. exists but marked rarely used (p.174) |
| M.D.C. | **same as rifts** in arithmetic (100 S.D.C. = 1 M.D., p.175), **differs** in who has it: humans are S.D.C., four O.C.C.s are M.D.C. beings, all Bio-Tech and every machine is M.D.C. (pp.175-177); armor with 2+ M.D.C. left absorbs up to 20 M.D. (p.207) |
| Skill system | **differs**: four types, Common / O.C.C. Skill Programs / Electives / Secondary (pp.178, 184-186) — the Heroes Unlimited program shape, not the Rifts O.C.C./Related shape. See below |
| Skill list | **differs**: 168 skills in 12 categories (pp.187-188); no Computer, Electrical, Mechanical or Pilot categories; Splicers-only skills (Host Armor Combat, War Mount Combat, Pilot Wing Packs, Bio-Comms, Operate Bio-Equipment, Machine Lore, Machine Technology, W.P. Bio-Weapons Light/Heavy, W.P. Armor) |
| O.C.C. structure | **differs**: Common Skills modifier + Skill Programs + Electives table + Secondary steps (each O.C.C., pp.143-167); no O.C.C. Related; four O.C.C.s M.D.C.; most carry a Bio-E pool |
| Hand to Hand and combat | **same as rifts**: Basic, Expert, Martial Arts, Assassin, Commando with level 1-15 tables (pp.214-216); cost 1/2/3/3/3 selections; only one style (p.184); strike 1-4 misses, defender wins ties (p.207); modern-gun W.P.s exist for the Technojacker only (pp.216-217). Book slips: p.195 says four choices and lists five; no-H2H gets extra actions at levels 3, 6, 9 on p.214 but 1, 6, 12 on p.210 |
| Saving throws | **same as rifts** (p.213): disease 14, lethal poison 14, non-lethal 16, drugs 15, insanity 12, psionics 12/10/15, magic 12/16; Horror Factor a separate d20 |
| P.P.E./I.S.P./magic/psionics | **differs**: none for natives (pp.167-168); see *Zero of these* |
| Horror Factor | **same as rifts** in shape (d20, first round only); **the book disagrees with itself**: p.210 makes a failed save cost initiative, one attack and the defence against the first attack, recovered by round 2; p.212 makes it cost initiative and one attack, act last, and re-roll each round until saved. Quick Find points to p.210 |
| Money | **differs**: credits as colour-coded micro-discs, white 1 / coloured 10 / metallic 100 / black 1,000 (p.129); every price is a Trade Value; starting money is two parts per O.C.C. (goods worth NdNx100 + cash) |
| Experience tables | **same as rifts** in shape: seven ladders to level 15 on p.183 (level 2 at 1,926-2,151; level 15 at 300,001-365,001); award guide p.182 |
| Alignment | **same as rifts**: seven alignments in three groups, no neutral (pp.178-181) |
| Nanobot Plague | **new subsystem** (pp.9-12) |
| Bio-E and Host Armor | **new subsystem** (pp.70-108) |
| War Mounts | **new subsystem** (pp.109-128) |
| Per-class Bio-E pools | **new subsystem** (per O.C.C., pp.143-164; Living Body Armor pp.138-139; Wing Packs p.141) |
| Machine control | **new subsystem**: Technojacker's Meld with Machines (p.164) |

### The skill system in detail

- **Common Skills** (p.184): Basic Mathematics, Speak Native Language, Read &
  Write Native Language; each O.C.C. adds a flat modifier (-10% to +5%).
- **O.C.C. Skill Programs** (pp.184-185): 42 named bundles (Basic Military,
  Bio-Technology, Host Pilot, War Mount Rider, Wingman, Infantryman, Support
  Man, Saboteur, Medical Doctor, Espionage …), each taken once, each with a
  per-O.C.C. % bonus. Assassination needs an evil alignment. Some O.C.C.s swap
  one skill inside a program (Packmaster's Hunter/Trapper trades Zoology for
  Breed Dogs; Biotic's Domestic trades Wardrobe & Grooming for Bio-Comms).
- **Electives**: a per-O.C.C. table by category (Any / named skills only /
  None, with a bonus), count plus level steps; learned only through O.C.C.
  training.
- **Secondary** (p.186): base %, no bonus, and a fixed ban list by category —
  no Espionage at all; Medical, Military, Rogue and Science only a named few;
  no Acrobatics, Gymnastics, Boxing, Kick Boxing, Wrestling or Hand to Hand;
  no Machine Technology, Machine Lore, Masonry, Operate Bio-Equipment; no Host
  Armor Combat, Pilot Wing Packs, War Mount Combat; no W.P. Bio-Weapons,
  Paired, Lance, Siege; no Bio-Comms or Cryptography; Holistic Medicine costs
  two picks.
- **Nanobot-Plague bans**: Machine Technology understands a machine but cannot
  operate one (p.199); Pick Locks excludes electronic locks (p.191); metal
  weapons are usable by the Technojacker only (pp.203-204, 216).
- Skills cap at 98%; new skills start at level 1 (p.186). Penalties:
  machine/alien tech -30/-40%, bio-tech only -10/-20%, pressure -5 to -30%.

### The Nanobot Plague (pp.9-12)

All metal carries dormant nanobots that wake when a mammal holds or uses it.
Exempt: precious metals, glass, ceramics, plastics, and the Technojacker
(pp.10-11). Live N.E.X.U.S. machines are safe to touch; wrecks and salvage
are not.

- **Four exposure classes** (p.11) set the contact time and a roll bonus:
  simple metal 1D4+1 melee rounds (+0), complex metal 1D4 rounds (+10%),
  simple powered one round (+30%), complex powered 4-7 seconds (+50%).
- **Hostile Response Table** (pp.11-12): d100 + bonus, 15 bands from the item
  warping (01-10) to a vehicle or robot ejecting its crew and becoming a
  permanent Machine robot (141-150).
- **What it forbids a player character**: metal weapons, metal armor, tools,
  electronics, computers, vehicles, power armor, robot salvage. A player
  carries Bio-Tech, wood, stone, ceramic, plastic and precious metal only.
- **Crossing over** (p.13): sealed visitors are safe until opened; cyborgs and
  bionics suffer worst; non-mammal beings are immune; magic and psionics drop
  to S.D.C.; rune and enchanted weapons are immune; Techno-Wizard items fall
  at half speed. Robots and A.I. brought in are subverted in 1D4 minutes
  (p.168).

**It governs the creator.** The plague is the reason the skill list has no
Pilot, Computer, Electrical or Mechanical categories, why the Secondary bans
exist, why the Technojacker is the only class with W.P. Modern Weapons, and why
the 7 robot weapons and every Rifts gear row are off limits to nine of ten
O.C.C.s. A Splicers gear picker must offer Splicers gear only, plus the
Technojacker's robot salvage.

### Bio-E and Host Armor construction (pp.70-108)

Host Armor is a living, bonded suit of M.D.C. armor built by the player for
the Dreadguard, Outrider and Roughneck. Four steps:

- **Step One, base statistics** (pp.70-72): main body 4D6x10+60, +2D8+8 per
  level from 2 (render-checked; the layer reads `208+8`); arms 2D6x10+10,
  legs 3D6x10+10, head 2D6x10+20, each +5 per level; run 60+1D6x10 mph;
  P.S. 4D6+10 on the Robot table; +1 strike, parry, dodge; no mind of its own.
- **Step Two, metabolism** (pp.72-76) — eight, each a Bio-E bonus and its own
  feeding and sleep rules: Carnivore 40, Parasitic 40, Omnivore 30, Vampiric
  30, Herbivore 20, Lithovore 20, Photosynthetic 15, Thermosynthetic 10.
- **Step Three, Bio-E** (p.76): M.E. + P.E. + 3D6x10 + the metabolism bonus
  (the Dreadguard's full armor; Outrider and Roughneck have their own smaller
  formulas). +1D4x10 per level. Unspent Bio-E is banked but spent only at the
  next level (p.77). An Engineer may grant 1D4x10; a Librarian at most 10. A
  destroyed armor means re-rolling it and losing the Bio-E gained by level.
- **Step Four, enhancements** (pp.77-107): the 135-item catalog.

| group | items | printed pages | with a prerequisite |
|---|---|---|---|
| sensory | 23 | 78-82 | 6 |
| defense | 19 | 82-85 | 6 |
| anatomical | 19 | 85-89 | 5 |
| limb | 13 | 89-94 | 2 |
| legs | 6 | 91 | 1 |
| flight | 3 | 93 | 0 |
| tail | 4 | 94-95 | 3 |
| melee bio-weapon | 8 | 95-98 | 4 |
| ranged bio-weapon | 34 | 98-106 | 21 |
| light cell | 2 | 104-105 | 2 |
| ranged weapon upgrade | 4 | 107 | 4 |
| **total** | **135** | 78-107 | 54 |

**The shape of a catalog row**, which is what any table must hold:

- a base cost, often a step cost and a cap (5 per pair of eyes; 20 per
  attribute point, max +6; 15, +5 per extra pair of limbs);
- a per-location or per-instance count (per hand, per blade, one per arm,
  max 1 tail);
- **which constructs may buy it** (Advanced Senses is free on Host Armor and
  bought by Biotics, Gorehounds and Wing Packs; Enhanced Mental Attributes is
  Biotics and Gorehounds only);
- **two prerequisite kinds**: *requires* (Enhanced Hearing needs Advanced
  Senses; Regeneration Basic → Enhanced → Super) and *replaces*, a growth
  chain where the new item consumes the old (Casting Thrower 5 → Launcher 10 →
  Rifle 20 → Cannon 40; Light → Medium → Heavy Bore Cannon; Prehensile Tail →
  Combat, Stinger or Whip Tail; Chameleon Skin → Stealth Field);
- **metabolism gates** (Butcher's Organ needs Carnivore; the Casting guns
  exclude Parasitic, Photosynthetic, Thermosynthetic, Vampiric);
- anatomical gates (must have a mouth, hand and fingers);
- damage dice for the weapons, and derived stat changes for the rest (M.D.C.
  by location, speed, P.S., bonuses).

**Per-level ledger.** Each level rolls new Bio-E; the player spends or banks
it; a chain advances one step per item per level; nothing is upgraded at
creation. The worked example (Ralph's armor, pp.107-108) walks all four steps
and is the natural test fixture.

### War Mounts (pp.109-128)

A War Mount is a living M.D.C. creature with Supernatural P.S., its own
attacks and bio-weapons, and a Bio-E pool of about 2D10+15 on a generic mount.
A mount may buy only eyes, other senses, anatomical features, limbs/legs/feet,
tails and Offensive Bio-Weapons from the Host Armor catalog (p.110). Rider and
mount combine attacks and bonuses. The Outrider's personal mount gets 2D4x10+20
Bio-E and +12 per level (p.151).

| entry | pages | main body M.D.C. | note |
|---|---|---|---|
| Behemoth | 110-113 | 680 | walking artillery, herbivore |
| Dracos | 113-116 | 880 (three heads 210) | flying troop transport, carnivore |
| Gorehound | 116-118 | 4D10+180 + P.E. | the Packmaster's dog; lacks War Mount features 1, 4, 6 |
| Grendel | 118-121 | 420 | bipedal close-combat mount |
| Horse | 121-122 | none: H.P. 4D6+6, S.D.C. 6D6+12 | ordinary animal, no Bio-E |
| Mega-Horse | 122 | 2D6x10+50 | M.D.C. animal, not a true War Mount |
| Leviathan | 122-124 | 750 | amphibious crab, swims 300 mph |
| Strider | 124-126 | 280 | bipedal raptor, 330 mph |
| Zephyr | 127-128 | 290 | dragonfly, VTOL, 500 mph |

### Living Body Armor, Wing Packs, Gorehounds and the Biotic's body

The same catalog, bought from **different pools with different group
limits**, set per O.C.C.:

| construct | pool | groups it may buy |
|---|---|---|
| Living Body Armor (pp.138-139) | per O.C.C., 2D6+22 (Biotic) to 5D10+50 (Dreadguard); 1 in 100 production suits carries 2D10+20 | per O.C.C.; typically eyes, other senses, defenses, offensive and ranged weapons, ranged upgrades, Extra M.D.C. (10 Bio-E per 2D6+18) |
| Archangel's Wing Pack (p.143, p.141) | 2D10+20 sensory + 3D10+35 ranged, +12 per level; a replacement standard pack 5D6+6 | sensory; ranged |
| Gorehound (p.153) | 6D6+36 each, +1D10+20 per level shared | per the Packmaster block |
| Biotic's own body (p.146) | 3D4x10+50, then Warlord grants | all Step Four groups |
| Proto-Host Armor (p.140) | 4D10+40 once | three categories |
| Outrider/Roughneck Host Armor | class formulas | any Step Four group; four metabolisms only |

### M.D.C.-being O.C.C.s

Biotic, Saint, Scarecrow and Skinjob have **no S.D.C. and no H.P. track of the
usual kind**: their body is an M.D.C. pool with a per-level gain and a
regeneration rate. The creator's `mdc_base` field exists, but whether a class
with M.D.C. *and* H.P. (the book still rolls H.P. for everyone, p.173) renders
correctly is unverified.

### Technojacker's machine control (p.164)

Meld with Machines: a 25-M.D.C. cable links him to a robot or vehicle, with a
time limit by size, +2 initiative/strike/parry/disarm with the linked machine,
88% piloting, +20% speed/leap/range. Plus Nanobot Armor, salvage armor (up to
six suits a day), Self-Regeneration and Jury-Rigging (56% +3% per level with a
duration table). This is ordinary O.C.C. ability prose for the creator: it
fits `special_abilities` and needs no code.

### The Machine as the enemy

The seven N.E.X.U.S. personalities (pp.24-29) grant attacks and bonuses to
robots under them; the 21 machines and 7 weapons are bestiary. None of it is
player material except as salvage for the Technojacker. It belongs in the
Codex (`vehicles`, `gear`), not in any picker.

### How a build-from-parts system fits the creator

**Honest assessment: Bio-E is a points-buy builder the creator does not have.**
The creator today picks a class, picks skills from pools, picks a Hand to Hand
style, rolls attributes and lists gear. Nothing in it spends a rolled pool on
priced parts with prerequisites. The closest catalog shapes do not fit:
`talents` has one acquire cost and a prerequisite but prices in P.P.E. and is
Nightbane's; `gear` category `cybernetics` (467 bionic parts) is the closest
in content but prices in credits with no chain; `morphus_characteristics` is
a roll table.

A Bio-E builder needs:

1. **Catalog rows** (a new table): name, group, base cost, step cost and cap,
   per-instance unit, which constructs may buy it, metabolism gates, a
   `requires` list, a `replaces` link, damage, stat effects, page.
2. **Pools per construct**: Host Armor, Living Body Armor, Wing Pack,
   War Mount, each Gorehound, a Biotic's body — each with its own starting
   dice, per-level gain and group limits, read from the class.
3. **A per-level ledger**: rolled / spent / banked per level, one chain step
   per item per level, no upgrades at creation.
4. **Derived stats**: the construct's M.D.C. by location, speed, P.S. and
   bonuses after the purchases.

**Order that works**: import the catalog as rows first (it shows in the Codex
and costs nothing to the builder), and build the builder UI later as its own
finding. The ten classes can ship before the builder: each states its pools
as prose in `special_abilities`, exactly as a Rifts class states a bionic
allowance today.

**What works unchanged**: the attributes roller (3D6, exceptional bonus, the
standard chart), H.P./S.D.C., alignment, the skill picker over skill rows,
Hand to Hand (five standard styles), XP ladders through `level_progression`,
starting money as dice, gear lists for equipment, `special_abilities` and
`bonuses` for O.C.C. powers.

**What needs code**: the `system` value; the Robot strength table (only in
Host Armor); skill programs as named bundles (a `skill_programs` key exists
for Heroes Unlimited, `combine.js` F23(b), but it carries a pick count and a
bonus, not named contents — whether it can name a bundle is unverified); the
Secondary ban list; the Bio-E builder; M.D.C.-being classes on the sheet.

### What the creator would need to present Splicers as its own game system

- **G1 — a `splicers` system value.** `GAME_SYSTEMS` in
  `apps/character-creator/js/class-keys.js` is `['rifts', 'palladium-fantasy',
  'nightbane', 'heroes-unlimited']`. `db/schema.sql` carries the same list in
  **ten** CHECK constraints: `campaigns`, `npc_library`, `cities`,
  `city_themes`, `skill_system_bases`, `psionic_system_costs` (four values)
  and `gear`, `vehicles`, `notable_npcs`, `creatures` (four plus `both`).
  `splicers-diff.md` confirmed gear, vehicles and creatures refuse it today.
  SQLite cannot alter a CHECK: table rebuilds, a `schema-change` job. The
  `nightbane-core` survey lists the other places a system value lives
  (labels, pickers, `catalog-fields.js` options, the campaigns route).
- **Pickers that work unchanged once G1 lands**: attributes, alignment, Hand
  to Hand, skills (`skills.systems` is free text), gear and vehicles as lists,
  XP ladders.
- **G2 — skill programs and the Secondary ban list** (unless the HU block
  already expresses named bundles).
- **G3 — Robot P.S. while in Host Armor**: a second strength category that
  applies only to one construct.
- **G4 — the Bio-E catalog table** (a schema change).
- **G5 — the Bio-E builder** (pools, ledger, derived stats).
- **G6 — M.D.C.-being O.C.C.s** on the sheet.
- **G7 — Nanobot-Plague gear filter**: a Splicers character's gear picker
  must refuse metal gear except for the Technojacker.

## Catalog diff

Run against **production** (`--remote`) 2026-12-20, read-only, from this
worktree with `WORKSHOP_OCR_CACHE` pointing at the shared cache. No
`--compare`: matched means matched by name; numbers were not diffed.

**Rows citing Splicers in D1: 0** in skills, gear, vehicles, creatures,
talents, morphus_characteristics, spells, psionic_powers and super_abilities.
`imported_classes` has no `source_book`; 17 classes mention "Splicer", every
one as Gene-Splicer (Phase World and HU aliens). No Splicers class is in D1.

| book entries | table | matched (real) | true gaps |
|---|---|---|---|
| skills 168 | skills (528) | 135 + 10 false gaps = 145 | 23 |
| gear 52 | gear (6,182) | 0 | 52 |
| robots 21 | vehicles (1,080) / creatures (1,175) | 0 / 0 | 21 |
| robot weapons 7 | gear | 0 | 7 |
| war mounts 9 | creatures / vehicles | 0 (1 false) / 0 | 9 |
| classes 10 | imported_classes (979) | 0 | 10 |
| Bio-E 135 | gear / talents | 0 (6 false) / 0 | 135, no table |

### skills: 135 reuse, 10 false gaps, 23 true gaps

`catalog-diff.mjs --remote --table skills` matched 135 (3 by alias: Tracking,
Trap & Mine Detection, Identify Plants & Fruits) and missed 33. The 135 are
reuse of existing Rifts/HU/Nightbane/PF rows; their percentages were not
compared.

| book prints | catalog holds | verdict |
|---|---|---|
| Bartering | Barter | same, 30%/4% |
| Card Shark | Cardsharp | same, 24%/4% |
| Gambling | Gambling (Standard) | same, 30%/5% |
| Breaking Horses | Breaking/Taming Wild Horse | same, 20%/5% |
| Horsemanship | Horsemanship: General | same, 40%/4% |
| Herding | Herding Cattle | same, 30%/5% |
| Brewing: Basic | Brewing | same, 25%/5% |
| Kayaking & Canoes | Boat: Paddle Types/Canoe/Kayak | same; per level 4% vs 5% disagrees |
| Speak Native Language | Language: Native Tongue | same concept; 88%/1% vs 98%/0 — **needs a ruling** |
| Read & Write Native Language | Literacy: Native Language | same concept; 80%/2% vs 40%/5% — **needs a ruling** |

**True gaps (23):** Bio-Comms, Vital Points, Dentistry, Blind Fighting,
Resist Torture, Sleight of Hand (Palming is different), Use & Recognize
Poison, Genetics (Genetic Engineering is 20%/5%, the book 30%/3%), Machine
Lore, Machine Technology, Operate Bio-Equipment, Horsemanship: Racing, Host
Armor Combat, Pilot Wing Packs, Seamanship, Teamster, War Mount Combat, W.P.
Armor, W.P. Battle Axe, W.P. Bio-Weapons: Heavy, W.P. Bio-Weapons: Light, W.P.
Modern Weapons (Guns), W.P. Reverse Stroke.

**Three need a page read before they are rows:** Horsemanship: Racing may be a
sub-option of Horsemanship (read p.200); W.P. Battle Axe against the existing
W.P. Axe (read p.203); Genetics against Genetic Engineering (numbers differ).

### gear: 52 + 7, all new

Equipment chapter: matched 0, missing 52. Near names that are different
items: Shard Pistol/Rifle vs the Techno-Wizard TW Shard guns; TNT vs Dynamite;
Dragon Scale Armor vs Dragon-Skin Armor; Plastic Armor vs Plastic Plated
Armor. The 7 robot weapons: matched 0, missing 7.

### machines: 21 new, and they belong in `vehicles`

Rifts robots and drones live in `vehicles` (`vehicle_class` robot 163, drone
65, borg 57); `creatures` holds one robot. 21 missing from both. Near names
(Nex-Android / H.D. Android, Assault Slayer / CS Slayer, Land Dominator /
Dominator) are different machines.

### war mounts: 9 new

`creatures` matched 1 — **false**: Leviathan matched the Lemuria Leviathan
(Rifts World Book 32, pp.208-210), a different creature. `vehicles` matched 0.
Real result 9 gaps. The Warlords of Russia True Megahorse is not the Splicers
Mega-Horse; production has no plain Horse creature row.

### classes 10, Bio-E 135

All ten O.C.C.s are gaps; nearest names (Bionics, Dreadlor, Techno-Wizard) are
unrelated. The Bio-E catalog matched 6 gear rows by name, **all false**
(Motion Detection, Sonar, Prehensile Tail, Nightvision Eyes, Underwater Eyes,
Horns — Rifts bionics and gear), and 0 talents. No table can hold a
points-buy row: 135 gaps behind a schema change.

## Extraction plan

**Proposed, not agreed.** Nothing below is armed; each batch waits on Nate.

1. **Registry** — done in this branch (`books.json` `splicers`, offset +1,
   223 printed pages, and its `book-registry.js` entry).
2. **Schema: the `splicers` system value** (G1) — first, because gear,
   vehicles and creatures refuse it today. A `schema-change` PR on its own.
3. **Skills**: the 23 true gaps (after the three page reads), with the two
   Native Language rulings; the 145 matches get `splicers` added to
   `skills.systems`.
4. **Gear**: the 52 equipment-chapter rows (pp.129-142) and the 7 robot
   weapons (pp.63-64), system `splicers`.
5. **Machines into `vehicles`**: the 21 (pp.29-62), following the Rifts
   robot convention.
6. **War Mounts**: the 9 (pp.109-128) — `creatures` or `vehicles` is a ruling
   (Rifts living mounts are creatures); the Horse is plain stock.
7. **The ten O.C.C.s** (pp.143-167): skill programs written per G2's answer;
   Bio-E pools in `special_abilities` prose until the builder exists; the
   five NPCs of pp.67-70 as notable NPCs with them.
8. **The Bio-E catalog** (135, pp.78-107) — once G4's table exists.

Deliberately left:

- Setting prose (pp.6-23, 65-69) — lore, not catalog rows; the Codex can
  point at the pages.
- The seven Machine personalities (pp.24-29) — lore, no player use.
- Patrol tables (pp.64-65), robot critical-damage and missile tables
  (pp.219-223) — GM tables.
- The Host Armor builder UI — waits on its own finding (G5).
- Engineer and Librarian — NPC-only by the book's own list.

## Gaps to file

For `BOOK-INGEST-AUDIT.md` (not edited here):

1. **A `splicers` system value** — `GAME_SYSTEMS` plus ten CHECK constraints;
   a table-rebuild schema change.
2. **A points-buy catalog table** for Bio-E items — cost, step, cap, unit,
   construct list, metabolism gate, requires, replaces, damage, effects.
3. **A Bio-E builder** — pools per construct, per-level ledger (rolled /
   spent / banked, one chain step per level, no creation upgrades), derived
   stats.
4. **Per-class Bio-E pools** — Wing Pack, War Mount, Gorehounds (a growing
   count with a shared per-level pool), the Biotic's own body, Living Body
   Armor; each with its own group limits.
5. **M.D.C.-being O.C.C.s on the sheet** — four classes whose body is an
   M.D.C. pool with regeneration, while H.P. is still rolled.
6. **Skill programs as named bundles, and the Secondary ban list** — only if
   the HU `skill_programs` block cannot name a bundle's contents; check first.
7. **Robot P.S. as a construct-bound strength category** — applies only while
   the pilot wears Host Armor.
8. **P.E.-fuelled weapons and the Electro-Pulse impairment tables** — the
   Bio-Energy guns add the shooter's P.E. to damage and drain the user; the
   Electro-Pulse Gun does no damage but rolls on robot-impairment tables
   (pp.132-136). Neither has a gear field.
9. **Horror Factor wording** — the book prints two different failure
   penalties (p.210 vs p.212); a ruling, then a note on whichever the sheet
   shows.
10. **Secondary list misses on held names** (added 2026-12-22) - filed as
    `BOOK-INGEST-AUDIT` `F189`.
11. **A W.P. schedule that differs by O.C.C.** (added 2026-12-22) - filed as
    `BOOK-INGEST-AUDIT` `F193`.
12. **A linked rider and mount fight as one** (added 2026-12-24) - filed as
    `BOOK-INGEST-AUDIT` `F224`. Where the mount's own Main Body is dice, it is
    rolled twice into a campaign: `F223` there.
13. **What the first two O.C.C.s could not say** (added 2026-12-25) - filed as
    `BOOK-INGEST-AUDIT` `F231` (a per-level die rolled at level one), `F232` (two
    Skill Programs that share a skill) and `F233` (one program from a short list,
    one of any).
14. **A class that halves an attribute** (added 2026-12-26) - filed as
    `BOOK-INGEST-AUDIT` `F241`: the Scarecrow's P.B., and the Skinjob's.
15. **What the Bio-E step refuses and the book allows** (added 2026-12-26) - filed
    as `BOOK-INGEST-AUDIT` `F245` (Host Armor and War Mounts are grown with
    Advanced Eyes and Advanced Senses, and the step does not know it) and `F246`
    (a second pair of eyes counts as an upgrade, so it cannot be bought at
    creation). The defense batch adds Regeneration to the first and Increased
    M.D.C. to the second; the anatomical batch adds 11 rows to the second, P.S.
    and speed among them, and the limb, leg, flight and tail batch 15 more. The first weapon
    batch adds all 18 of its rows, so two Forearm Blades cannot be bought at creation.
    The last batch adds 19 more, so the worked example's 12 Organic Rockets (four at
    creation, eight later) cannot be bought as printed.
16. **A purchase whose first step differs from the later ones** (added
    2026-12-26) - filed as `BOOK-INGEST-AUDIT` `F250`: the Bio-Force Field, and
    Ambidextrous. Two rows of the anatomical batch have a second step price, which
    a row cannot hold either. Six limb and leg rows have the shape too.
17. **A maximum that several enhancements share** (added 2026-12-26) - filed as
    `BOOK-INGEST-AUDIT` `F254`: extra arms, insect limbs and tentacles draw on one
    allowance, and a Combat, Stinger or Whip Tail is the armor's only tail. The first
    weapon batch adds the Horns, whose maximum depends on their sizes, and the
    Forearm Blades, whose maximum is per weapon. The last batch adds the light cells,
    grenades, mines and Tangle Foot, whose maximums are per part of the body.
18. **A weapon grown out of only part of another** (added 2026-12-26) - filed as
    `BOOK-INGEST-AUDIT` `F255`: a Tendril Injector uses up one 10 Bio-E purchase of
    a Forearm Blade and leaves the rest of the blade held. The Tusk Spears do the same
    with large Fangs, and grow out of small ones too.
19. **Light cells for a construct that may not buy Glow Cells** (added 2026-12-26) -
    filed as `BOOK-INGEST-AUDIT` `F259`: four pools list the light cells and not the
    anatomical group the Glow Cells are in, so none of the four can buy one.
20. **Ranged weapon upgrades are sold like any item** (added 2026-12-26) - filed as
    `BOOK-INGEST-AUDIT` `F260`: one can be bought at creation, with no weapon, or two
    for one weapon at one level.

## Open questions for Nate

1. **Present Splicers as its own system?** Recommended: yes, `splicers`, as
   Nightbane and Heroes Unlimited are. The alternative, tagging it `rifts`,
   would put Rifts gear and Rifts skills in front of a character the
   Nanobot Plague forbids them to. **Ruled 2026-12-20: as recommended, see *Rulings*.**
2. **Import before the builder exists?** Recommended: yes — skills, gear,
   machines, mounts and the ten classes first, pools as prose; the Bio-E
   catalog table and the builder as their own findings. **Ruled 2026-12-20: as recommended, see *Rulings*.**
3. **Horror Factor**: p.210 (penalty ends by round 2) or p.212 (re-roll each
   round until saved)? Quick Find points to p.210. **Ruled 2026-12-20: as recommended, see *Rulings*.**
4. **Native Language skills**: reuse `Language: Native Tongue` and
   `Literacy: Native Language` with the catalog's numbers, or add
   Splicers-distinguished rows with the book's 88%/1% and 80%/2%? **Ruled 2026-12-20: as recommended, see *Rulings*.**
5. **War Mounts in `creatures` or `vehicles`?** **Ruled 2026-12-20: as recommended, see *Rulings*.**

The five rulings, each with the option not taken (Nate, 2026-12-20, "yes to
all recommendations"):

- **System**: Splicers is its own system, `splicers`. Not taken: tagging it
  `rifts`.
- **Data before the builder**: skills, gear, machines, mounts and the ten
  classes are imported before the Bio-E builder exists, every pool stated as
  prose. Not taken: waiting for the builder.
- **Horror Factor p.210**: a failed save costs initiative, one attack and the
  defence against the first attack, recovered by round 2. Not taken: p.212's
  re-roll each round until saved.
- **Native Language reuse**: Speak Native Language and Read & Write Native
  Language reuse `Language: Native Tongue` and `Literacy: Native Language`
  with the catalog's numbers and no `skill_system_bases` row; the book's
  88%/1% and 80%/2% are kept in the ledger below and in each O.C.C.'s Common
  Skills note. Not taken: Splicers rows with the book's figures.
- **War Mounts as creatures**: in `creatures`, as Rifts living mounts are.
  Not taken: `vehicles`.

Taken on the recommendation the same day: a held skill whose figures differ
here gets a `skill_system_bases` row for `splicers` (the F83 mechanism Heroes
Unlimited uses). Not taken: the held figure for every game.

## Rulings

Nate, 2026-12-20, each taken as recommended (Q1-Q2 by this survey, Q3-Q5 by the 2026-12-20 batch summary, since the questions above print none):

- **System value `splicers`** (Q1). The import adds `splicers` to `GAME_SYSTEMS` and the system CHECKs, as Nightbane and Heroes Unlimited have; nothing is tagged `rifts`.
- **Data before the builder** (Q2). Skills, gear, machines, mounts and the ten classes are imported first with the Bio-E pools as prose; the Bio-E catalog table and the builder are their own findings.
- **Horror Factor follows p.210** (Q3). A failed save costs initiative, one attack and the defence against the first attack, recovered by round 2; p.212's wording goes in a note.
- **Native language skills reuse the held rows** (Q4). `Language: Native Tongue` and `Literacy: Native Language` keep the catalog's numbers, and a note records the book's 88%/1% and 80%/2%.
- **War Mounts go in `creatures`** (Q5), as Rifts living mounts do; the Horse is plain stock.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-20 | `pal/docs/splicers-survey` | registered in books.json (offset +1, 223 printed pages), survey written; nothing imported |
| 2026-12-22 | `pal/data/splicers-skills-pp184-194` | skills described on printed 189-194: `~703-splicers-new-skills-a.sql` adds 5 (Bio-Comms, Vital Points, Dentistry, Blind Fighting, Resist Torture); `~704-splicers-skill-tags-a.sql` appends `splicers` to 31 held rows' `systems` (24 NULL left, they reach every game) and adds 3 `splicers` skill bases (Literacy: Other 40/5, Gardening 34/4, Holistic Medicine 30/5). Speak Native Language and Read & Write Native Language reuse `Language: Native Tongue` and `Literacy: Native Language` at the catalog's figures; the book prints 88%/1% and 80%/2%. Sleight of Hand and Use & Recognize Poison (Rogue, p.197-198) and Trap & Mine Detection (p.195) are left for the next batches |
| 2026-12-22 | `pal/data/splicers-skills-pp195-202` | skills described on printed 195-202: `~757-splicers-new-skills-b.sql` adds 10 (Sleight of Hand, Use & Recognize Poison, Machine Lore, Machine Technology, Operate Bio-Equipment, Host Armor Combat, Pilot Wing Packs, Seamanship, Teamster, War Mount Combat); `~758-splicers-skill-tags-b.sql` appends `splicers` to 40 held rows' `systems` (22 NULL left, they reach every game) and adds 15 `splicers` skill bases. Horsemanship: Racing (p.200) is a note on the `splicers` figure of `Horsemanship: General`, not a row. Genetics, a gap at the survey, is Dead Reign's row tagged. Acrobatics and Gymnastics print a percentage per stunt and get no figure (`BOOK-INGEST-AUDIT` `F181`). The Secondary list's misses on held names are `F189` there. Skin & Prepare Animal Hides, Spelunking and Track & Trap Animals (p.203) and the W.P.s are left for the next batch |
| 2026-12-22 | `pal/data/splicers-skills-pp203-206` | the 26 W.P.s described on printed 203-206: `~766-splicers-new-skills-c.sql` adds 5 (W.P. Armor, W.P. Bio-Weapons: Heavy, W.P. Bio-Weapons: Light, W.P. Modern Weapons (Guns), W.P. Reverse Stroke); `~767-splicers-skill-tags-c.sql` appends `splicers` to 16 held rows' `systems` (5 NULL left, they reach every game) and adds 6 `splicers` skill bases: five carry this book's own schedule (Bola, Lance, Net, Rope, Siege Weapons), and W.P. Axe's records that the book prints it as W.P. Battle Axe, a gap at the survey. The Technojacker's own Modern Weapons schedule is in that row's note (`BOOK-INGEST-AUDIT` `F193`). **Still untagged:** Skin & Prepare Animal Hides, Spelunking and Track & Trap Animals (p.203) are held rows whose `systems` lack `splicers`, so no Splicers character is offered them; the extraction took the W.P.s only |
| 2026-12-23 | `pal/data/splicers-gear-equipment-melee` | gear on printed 129-132: `~793-splicers-gear-a.sql` adds 22 `splicers` rows, 4 equipment (Bio-Comms, Eye Pod, Face Wrap, Slap Patch) and the 18 Melee Bio-Weapons; applied `--remote` before the merge. **Left for the batch that reads printed 141:** the standard Wing Pack, the fifth of the survey's 5 equipment rows. Classic Melee Weapons (p.130-131) prints no items, only the rule that an S.D.C. weapon converted to M.D.C. does the same dice as M.D. The Eye Pod prints both a 1 mile telescopic sight and a 1,000 ft cap on all its vision; the row records both. No new app gap |
| 2026-12-23 | `pal/data/splicers-gear-ranged-explosives` | gear on printed 132-137: `~794-splicers-gear-b.sql` adds 20 `splicers` rows, the 14 Ranged Bio-Weapons and 6 explosives (Explosive Charge, Shaped-Charge Satchel Bag, TNT, Chig, Mig, Squig); applied `--remote` before the merge. P.E.-fuelled damage and the Electro-Pulse impairment tables are prose in their rows (*Gaps to file* 8). The Light Cell Laser Rifle and Shard Rifle are classed Light as printed, and the Pod Pistol prints no class. TNT is the one S.D.C. row (`is_mega_damage` 0). No new app gap |
| 2026-12-23 | `pal/data/splicers-gear-armor-robot-weapons` | gear on printed 137-142 and 62-64: `~800-splicers-gear-c.sql` adds 17 `splicers` rows, the 4 conventional armors, 4 Living Body Armors, Proto-Host Armor, the standard Wing Pack and the 7 robot weapons; applied `--remote` before the merge. That closes the gear: 52 equipment-chapter rows and 7 robot weapons. The five living suits print their M.D.C. as dice, so `mdc` is empty and the description gives every location; the conventional suits store the main body. The robot weapons are the `metal` rows and have no `cost`, as printed. Proto-Host Armor has a one-time Bio-E pool, prose like the others (*Gaps to file* 4). No new app gap: M.D.C. by location is `BOOK-INGEST-AUDIT` `F171`, price bands `F160`, mobility penalties `F161` |
| 2026-12-23 | `pal/data/splicers-machines-drones` | the android and the four drones on printed 29-36: `~811-splicers-machines-drones.sql` adds 5 `splicers` rows to `vehicles` (Nex-Android, Labor/Maintenance Drone, Necroborg, Necrobot, Ratbomb), with 18 `vehicle_locations` and 10 `vehicle_weapons`; applied `--remote` before the merge. The Necroborg's main body and legs are printed as dice, so `mdc_main_body` and those `mdc` are empty and the dice are in `mdc_note`. The Ratbomb is a living rat with Hit Points and S.D.C. (`is_mega_damage` 0) and no locations. **Left for the next batches:** the 16 robots on printed 36-62. No new app gap: a machine's attributes, attacks and combat bonuses are prose under `BOOK-INGEST-AUDIT` `F173`, and a location's note beside a number is `F177` |
| 2026-12-24 | `pal/data/splicers-machines-pp36-44` | the four robots whose blocks start on printed 36-44: `~817-splicers-machines-pp36-44.sql` adds 4 `splicers` rows to `vehicles` (Assault Slayer p.38-40, Battle Track p.40-42, Cable Snake p.42-43, Flying Strike Ship p.43-45), with 33 `vehicle_locations` and 18 `vehicle_weapons`; applied `--remote` before the merge. What every robot shares (p.36-38) is repeated in each description. **Left for the next batches:** the 12 other robots, from the Hunter-Searcher Probe on printed 45. No new app gap: attributes and bonuses as prose are `BOOK-INGEST-AUDIT` `F173`, location notes `F177` |
| 2026-12-24 | `pal/data/splicers-machines-pp45-53` | the five robots whose blocks start on printed 45-53: `~828-splicers-machines-pp45-53.sql` adds 5 `splicers` rows to `vehicles` (Hunter-Searcher Probe p.45-46, Land Dominator p.46-49, Popper Mine p.49-50, Repair Wagon p.50-52, Sentry Tower p.52-54), with 51 `vehicle_locations` and 22 `vehicle_weapons`; applied `--remote` before the merge. Where the book disagrees with itself the row records both: the Hunter-Searcher Probe's missile payload (4 on the payload line, six elsewhere) and the Sentry Tower's ring launchers (2 in the heading, 8 in the M.D.C. list). The Popper Mine prints no weapon number 3. A force field is a `vehicle_locations` row with its recharge in the note. **Left for the next batches:** the 7 other robots, from printed 54. No new app gap: attributes and bonuses as prose are `BOOK-INGEST-AUDIT` `F173`, location notes `F177` |
| 2026-12-24 | `pal/data/splicers-machines-pp54-62` | the last six robots, whose blocks start on printed 54-62: `~829-splicers-machines-pp54-62.sql` adds 6 `splicers` rows to `vehicles` (Sewer Prowler p.54-55, Skitter Pod p.56-57, Sky Fighter p.57-58, Slicer Robot p.59-60, Steel Trooper p.60-61, Transport Platform p.61-62), with 45 `vehicle_locations` and 19 `vehicle_weapons`; applied `--remote` before the merge. **That closes the machines:** 20 rows for the survey's 21, because the Mini-Transport Platform (p.62) has no block of its own and is a note on the Transport Platform. Where the book disagrees with itself the row records it: the Sewer Prowler has 16 legs and 14 leg ejectors though the text gives every leg one, and the Sky Fighter flies 120 hours without overheating but rests after 240, and its 35 ft length is printed as 10.9 m. No new app gap: attributes and bonuses as prose are `BOOK-INGEST-AUDIT` `F173`, location notes `F177` |
| 2026-12-24 | `pal/data/splicers-war-mounts-pp109-118` | the first three war mounts, printed 110-118: `~843-splicers-war-mounts-pp109-118.sql` adds 3 `splicers` rows to `creatures` (Behemoth p.110-113, Dracos p.113-116, Gorehound p.116-118) with 36 `stat_attacks`; `~844-splicers-war-mounts-pp109-118-locations.sql` adds their 26 `creature_locations`; applied `--remote` before the merge. The features all War Mounts share (p.109-110) are repeated in each row, and the Bio-E pool, 2D10+15 for about half of all mounts, is prose with its six groups (*Gaps to file* 4). Printed oddities kept: the Dracos Tail Strike names no damage type (stored as M.D.), and the Gorehound prints Spd 110 beside a top speed of 100 mph. **Left for the next batch:** the 6 other entries, from the Grendel on printed 118. New app gaps: `BOOK-INGEST-AUDIT` `F223` and `F224` |
| 2026-12-25 | `pal/data/splicers-war-mounts-pp118-128` | the last six war mount entries, printed 118-129: `~858-splicers-war-mounts-pp118-128.sql` adds 6 `splicers` rows to `creatures` (Grendel p.118-121, Horse p.121-122, Mega-Horse p.122, Leviathan p.122-124, Strider p.124-126, Zephyr p.127-129) with 65 `stat_attacks`; `~859-splicers-war-mounts-pp118-128-locations.sql` adds 39 `creature_locations`, none for the Horse, an S.D.C. animal; applied `--remote` before the merge. **That closes the war mounts:** 9 rows for the survey's 9. The Leviathan is a new row: the catalog's `lemurian-leviathan` (Rifts) is another creature and is untouched. The Zephyr's weapons run on to printed 129. Where the book disagrees with itself the row records it: the P.S. ranges of the Grendel, Strider and Zephyr do not match their own dice (the dice are stored), and the Zephyr lists Restrained Kick twice. The Leviathan, Strider and Zephyr print no Spd, so theirs is converted from mph at the Grendel's printed rate (264 for 180 mph). No new app gap: a linked rider and mount are `BOOK-INGEST-AUDIT` `F224`, and the Mega-Horse's Main Body, printed as dice, is one more case of `F223` |
| 2026-12-25 | `pal/data/splicers-occ-archangel-biotic` | the first two O.C.C.s, printed 143-149, with their skill programs from 184-185 and experience tables from 183: `add-splicers-archangel-class.sql` and `add-splicers-biotic-class.sql` add 2 `splicers` classes; `~862-splicers-skill-tags-d.sql` appends `splicers` to Skin & Prepare Animal Hides, Spelunking and Track & Trap Animals (printed 203), left untagged since 2026-12-22, and adds 1 `splicers` skill base (Spelunking 40/5); applied `--remote` before the merge. Both classes carry their Bio-E pools as `bio_e_pools`. The Skill Programs are `skills.mos` options, the granted ones written out as class skills. Find Contraband is printed under Rogue with no bonus and the catalog files it under Military, so both classes give it a line of its own without the +10%. **Left for the next batches:** the 8 other O.C.C.s, from the Dreadguard on printed 149. New app gaps: `BOOK-INGEST-AUDIT` `F231`, `F232` and `F233` |
| 2026-12-25 | `pal/data/splicers-occ-dreadguard-outrider` | two O.C.C.s, printed 149-153, with their skill programs from 184-185, experience tables from 183 and the Host Armor base figures and starting pool from 71-76: `add-splicers-dreadguard-class.sql` and `add-splicers-outrider-class.sql` add 2 `splicers` classes; applied `--remote` before the merge. Both carry their Bio-E pools as `bio_e_pools`: Host Armor and Living Body Armor, and the Outrider's personal War Mount. No pool names groups, because neither page limits what it may buy. The Mega-Horse and the War Mounts are `creatures` rows, so they are special abilities and not starting gear. Printed 151 says a replacement Host Armor has only the most basic enhancements and printed 76 gives it a full new roll; the roll is used. **Left for the next batches:** the 6 other O.C.C.s, from the Packmaster on printed 153. No new app gap: the Outrider must take Bio-Technology or Cowboy as one of his two programs, which is `BOOK-INGEST-AUDIT` `F233` again, two programs that share a skill are `F232`, and the bonuses of a rider and his mount fighting as one are `F224` |
| 2026-12-25 | `pal/data/splicers-occ-packmaster-roughneck` | two O.C.C.s, printed 153-156, with their skill programs from 184-185, experience tables from 183 and the Host Armor base figures from 71-72: `add-splicers-packmaster-class.sql` and `add-splicers-roughneck-class.sql` add 2 `splicers` classes, and the first adds 1 `splicers` gear row (Packmaster Sword, printed 154-155, which prints a damage and no price or weight); applied `--remote` before the merge. Both carry their Bio-E pools as `bio_e_pools`: the Gorehounds (3, growing to 9) and the two limited pools of the Packmaster's armor, and the Roughneck's Host Armor and Living Body Armor. The Packmaster's Bio-E per level is one roll for the whole pack, so the first hound's pool carries it and the split is prose (*Gaps to file* 4). **Left for the next batches:** the 4 other O.C.C.s, from printed 156. No new app gap: a program that must come from a short list is `BOOK-INGEST-AUDIT` `F233`, and two programs that share a skill are `F232` |
| 2026-12-26 | `pal/data/splicers-occ-saint-scarecrow` | two O.C.C.s, printed 156-162, with their skill programs from 184-185 and the experience table they share from 183: `add-splicers-saint-class.sql` and `add-splicers-scarecrow-class.sql` add 2 `splicers` classes; applied `--remote` before the merge. Both are M.D.C. beings with no Bio-E pool. The Scarecrow's Horror Factor note follows printed 210, as ruled. The Saint's Healing Touch is printed both as once per melee round and as taking 1D4 melee rounds, and the class keeps both. The page bars a Saint from "any military based program" and does not say which those are; the class's notes name the six left out. The long coat, the M.D.C. daggers and the Elixir of Life have no figures or no row, so they are special abilities, as is the Mega-Horse, a `creatures` row. **Left for the next batch:** the last 2 O.C.C.s, Skinjob and Technojacker, from printed 162. New app gap: `BOOK-INGEST-AUDIT` `F241`. The Scarecrow must take Assassination or Guerilla Warfare, which is `F233` again, and two programs that share a skill are `F232` |
| 2026-12-26 | `pal/data/splicers-occ-skinjob-technojacker` | the last two O.C.C.s, printed 162-167, with their skill programs from 184-185 and experience tables from 183: `add-splicers-skinjob-class.sql` and `add-splicers-technojacker-class.sql` add 2 `splicers` classes; applied `--remote` before the merge. **That closes the O.C.C.s:** 10 classes for the survey's 10. Neither has a Bio-E pool. The Skinjob is an M.D.C. being, and his touch penalty is printed twice: -30% for Escape Artist, Palming, Pick Locks and Pick Pockets (163), and "the -20% skill penalty" for Sleight of Hand (164). Each figure is stored on the skills it names; Sleight of Hand has no percentage of its own, so its figure is a record only. The Technojacker has S.D.C. 40, and his Nanobot Armor, Meld with Machines and Jury-Rigging are special abilities. His own W.P. Modern Weapons schedule is not stored (`F193`). The M.D.C. knives, the satchel and the War Mount have no gear row and are special abilities. The survey counted 41 Skill Programs; printed 184-185 name 42, corrected above. No new app gap: the Skinjob's halved P.B. is `F241`, two programs or picks that share a skill are `F232` |
| 2026-12-26 | `pal/data/splicers-resistance-npcs` | the stat-blocked Resistance NPCs, printed 67-70: `~917-splicers-resistance-npcs.sql` adds 5 `splicers` rows to `notable_npcs` (Ralph "the Red" Bellamy p.67-68, Brian Paquette and John LaCount p.68, Kevin Solima p.68 and 70, Sean Roddy p.70) with 10 `stat_attacks`, all Ralph's; applied `--remote` before the merge. **Five, not the four the survey counted:** it missed Sean Roddy, whose block heads the right column of printed 70. Only Ralph has a full block. The other four print attributes, alignment and level, so their pools, combat and race are empty and each row names the O.C.C. to take them from; Kevin Solima's 66 M.D.C. is printed. Ralph's Host Armor, Rush (p.107-108), is cited and not transcribed. No new app gap |
| 2026-12-26 | `pal/data/splicers-bio-e-metabolism-sensory` | the sensory enhancements, printed 78-82: `~920-splicers-bio-e-sensory.sql` adds 23 rows to `bio_e_items`, the first the table holds, their first purchases summing to 435 Bio-E, with 5 `requires` links that all resolve in the batch; applied `--remote` before the merge. **The eight metabolisms of printed 72-76 are not rows:** the table has no group for them, and their Bio-E bonuses are `METABOLISM_BIO_E` in `js/class-keys.js`, which matches the page on all eight; their feeding and sleep rules are in no table. Six sensory items print a prerequisite, not the seven the survey counted, corrected above; the sixth, Forked Tongue's mouth, is no enhancement and is prose. `effects` holds unconditional bonuses only, so a bonus that applies only while a sense is in use is prose, as is every skill percentage. **Left for the next batches:** the 112 other enhancements, from Acid Blood on printed 82. New app gaps: `BOOK-INGEST-AUDIT` `F245` and `F246` |
| 2026-12-26 | `pal/data/splicers-bio-e-defense` | the biological defenses, printed 82-85: `~922-splicers-bio-e-defense.sql` adds 19 rows to `bio_e_items` (42 of the 135), their first purchases summing to 343 Bio-E; applied `--remote` before the merge. Six print a prerequisite, as the survey counted: five are `requires` links and the Stealth Field's is its `replaces`. **Two links name rows of later batches:** Horned Defense needs `horns` (printed 96, any size) and Slime Coating needs `hands-feet-non-skid-pads` (printed 90), so those batches must use these slugs; until they land the builder refuses both items, and the Armored Head Crest with them. "All other locations" is written out as the five Host Armor ones. The Bio-Force Field has no `effects` and no `cap`, only prose. **Left for the next batches:** the 93 other enhancements, from printed 85. New app gap: `BOOK-INGEST-AUDIT` `F250`; `F245` and `F246` reach further and were extended |
| 2026-12-26 | `pal/data/splicers-bio-e-anatomical` | the anatomical and physiological features, printed 85-88 with the last one's tail on 89: `~924-splicers-bio-e-anatomical.sql` adds 19 rows to `bio_e_items` (61 of the 135), their first purchases summing to 332 Bio-E; applied `--remote` before the merge. **Five print a prerequisite, not the six the survey counted**, corrected above: three are `requires` links, all inside the batch, and two are metabolism gates (Butcher's Organ, Increased Metabolic Rate). `cap` 18 on Enhanced Mental Attributes is +6 on each of three attributes. Prose, because no column holds it: a second price on Resin Ducts and Spinnerets, the maximum totals for leaping, P.S. and speed, Splicer P.S. for a Biotic or Gorehound (50) and gills (5). Printed 86 gives a Host Armor two maximum running speeds, 300 mph in the rule and 150 in the example; the row keeps both. **Left for the next batches:** the 74 other enhancements, from printed 89. No new finding: `BOOK-INGEST-AUDIT` `F246` and `F250` reach further and were extended |
| 2026-12-26 | `pal/data/splicers-bio-e-limbs-legs-flight-tail` | the limb, leg, flight and tail enhancements, printed 89-95: `~926-splicers-bio-e-limbs-legs-flight-tail.sql` adds 26 rows to `bio_e_items` (13 limb, 6 legs, 3 flight, 4 tail; 87 of the 135), their first purchases summing to 458 Bio-E; applied `--remote` before the merge. **Six print a prerequisite, not the seven the survey counted**, corrected above: two are `requires` links, three are `replaces` (the tails that grow out of a Prehensile Tail) and one is a metabolism gate (Prehensile Tongue). `hands-feet-non-skid-pads` is the slug Slime Coating waited for; **one link in the table is still open**, Horned Defense's `horns` (printed 96). `effects.attributes.Spd` is running speed in mph, as `deriveConstruct` reads it, so the Elongated Running Legs' "+28 (+20 mph)" is stored as 20. A bonus of one appendage alone, or in flight only, is prose. Printed 94 gives the Prehensile Tongue two M.D.C. figures; the row keeps both. **Left for the next batches:** the 48 other enhancements, from printed 95. New app gap: `BOOK-INGEST-AUDIT` `F254`; `F246` and `F250` reach further and were extended |
| 2026-12-26 | `pal/data/splicers-bio-e-weapons-pp95-100` | the bio-weapons whose blocks start on printed 95-100, the last one's tail on 101: `~928-splicers-bio-e-weapons-pp95-100.sql` adds 18 rows to `bio_e_items` (8 melee, 10 ranged; 105 of the 135), their first purchases summing to 299 Bio-E; applied `--remote` before the merge. Six rows are chain steps (`replaces`): the Tendril Injectors, two Bore Cannons and three Casting Guns. Acid Nodules `requires` Acid Blood, and `horns` is the slug Horned Defense waited for, so **no link in the table is open**. Sizes are steps where the prices divide: Claws, Horns and Fangs. The Casting Guns are open to four metabolisms (printed 99), so the row excepts the other four. No row has `effects`, because each bonus is for the weapon's own use; the discounts (claws that do not retract, a Bore Cannon in place of a hand) and the maximums of Horns and Forearm Blades are prose. **Left for the next batches:** the 30 other enhancements, from printed 101. New app gap: `BOOK-INGEST-AUDIT` `F255`; `F246` and `F254` reach further and were extended |
| 2026-12-26 | `pal/data/splicers-bio-e-weapons-pp101-108` | the bio-weapons, light cells and ranged weapon upgrades whose blocks start on printed 101-107: `~930-splicers-bio-e-weapons-pp101-108.sql` adds 30 rows to `bio_e_items` (24 ranged, 2 light-cell, 4 ranged-upgrade), their first purchases summing to 570 Bio-E; applied `--remote` before the merge. **That closes the Bio-E catalog:** 135 rows for the survey's 135, and no `requires` or `replaces` link is open. The survey counted 9 melee and 33 ranged weapons; the rows are 8 and 34, because Spines and Blades (printed 103) stands among the ranged ones, corrected above. The book's worked example (printed 107-108) is a read-back: its purchases, priced from the table, come to the printed 305 Bio-E. No row has `effects`, because each bonus is for the weapon's own use. Prose, because no column holds it: the maximums counted by foot, ankle, leg, arm or side, the longer range of a Super Light Cell (5 Bio-E a cell), and an upgrade's wait for a level after creation. **That is the last batch of the extraction plan.** New app gaps: `BOOK-INGEST-AUDIT` `F259` and `F260`; `F246`, `F254` and `F255` reach further and were extended |

### What remains

**Nothing of the extraction plan, since 2026-12-26.** The *Deliberately left* list
under it stands, and so do the app gaps in *Gaps to file*. The rest of this section
is the survey's own record.

Written at the survey (2026-12-20), when nothing was imported and
`source-coverage.mjs` had no rows citing this book. The backlog it reported
then was the whole catalog's, and **none of it was this book's**:

```text
BACKLOG       rows an importer created and nobody finished
  gear stubs            13   description still says STUB — created by class import
  skill stubs            6   created by an import and never given a base %, a bonus or a note
  spell stubs           58   level 0 and 0 P.P.E.
  psionic stubs          3   0 I.S.P.
  spell text missing     1   nothing for the codex to show
  psionic text missing   0   nothing for the codex to show
```
