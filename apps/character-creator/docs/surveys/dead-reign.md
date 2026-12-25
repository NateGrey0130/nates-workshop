# Dead Reign — survey

**Status:** `imported` — the eleven new skills are in (2026-12-21), and the skill bases for every category of the list (Communication to Wilderness), and every held skill on the list is tagged `dead-reign` (2026-12-21), and the firearms the catalog did not hold (p.107-113, 2026-12-21), and the melee weapons and body armor it did not hold (p.114-120, 125, 2026-12-22), and the bicycle, skateboard and three street bikes (p.121-122, 2026-12-22), and the cruisers, chopper, bobber, enduros and dirt bikes (p.123-124, 2026-12-22), and the SUV, six aircraft and two armored vehicles nobody held (p.125-126, 2026-12-22), and the Sloucher, Crawler, Fast Attack and Flesh-Eating Zombies with their S.D.C. by location (p.38-46, 2026-12-22), and the Thinker, Mock and Pattern Zombies with theirs and the dog (p.47-55, 74-75, 2026-12-22), and the Retro-Savage and Death Priest as notable NPCs (p.60-62, 68-69, 2026-12-23), and the Soldier O.C.C. with its 13 M.O.S. packages (p.82-84, 2026-12-23), and the Survivor with the first 13 of its 42 occupations (p.85-90, 2026-12-23), and 11 more of them (p.90-93, 2026-12-24), and the last 18, which makes all 42 (p.93-96, 2026-12-24), and the Half-Living and Hound Master O.C.C.s (p.70-75, 2026-12-24), and the Reaper and Scrounger O.C.C.s (p.75-80, 2026-12-24), and the Shepherd of the Damned O.C.C. (p.80-82, 2026-12-25), the last of the seven playable O.C.C.s. What was left out on purpose is under *Extraction plan*; the follow-ups are under *What remains*. A core rulebook of its own game, the `dead-reign` `system`, surveyed 2026-12-20. (2026-12-25)

**Rows citing this book:** classes 49, gear 47, vehicles 23, skills 11, skill_system_bases 50, notable_npcs 2, creatures 8

**MOS:** dead-reign-soldier 13 choose 1, dead-reign-communications-engineer 2 choose 1, dead-reign-engineer 2 choose 1, dead-reign-factory-worker 2 choose 1, dead-reign-professional-driver-specialized 2 choose 1, dead-reign-scholar 6 choose 1

Slug `dead-reign`. Cached 2026-12-20 from `Dead Reign - Core.pdf`, 226 PDF pages,
**text layer**. Copyright 2008; the copyright page prints PDF Edition - September
2015.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

Printed 1 calls it a complete role-playing game. It is not a sourcebook for
Rifts, Nightbane or Heroes Unlimited: it is a modern-day zombie apocalypse on the
Palladium engine, and the character creator would present it as its own game
beside the four in `GAME_SYSTEMS` (`apps/character-creator/js/class-keys.js`).
Its sourcebooks are surveyed beside it: `dead-reign-dark-places.md`,
`dead-reign-endless-dead.md`, `dead-reign-fear-the-reaper.md` (Sourcebooks 2-4)
and, in a sibling session, Sourcebooks 5-7.

## Page offset

From `scripts/books.json`:

`page_offset: 1` — cache file page = printed folio + 1, so printed folio F is
`p<F+1>.txt` and `read-columns.py <F+1>`.

Verified off the cache text at printed 1, 2, 3, 49, 119, 199, 222 and 223: one
region, no exceptions. `printed_pages` is 223, the last folio (cache p224).
Cache p001 is the cover; p225-p226 are unnumbered back matter.

Text layer quality: `welded_pages` 1 (p226, back matter), `corrupt_pages` 0,
`substituted_digits` 1 page (p038, the zombie attributes section). The layer
splits words across lines with a kept hyphen, and a few narrow columns arrive
one word per line (printed 147 and 188); read those off a render if a value is
needed from them. Curly quotes and en-dashes throughout: strip before SQL.

## Game system

How Dead Reign differs from the engine the creator already models. The nearest
existing *setting* is **Heroes Unlimited / Nightbane** (a modern Earth, S.D.C.
only, dollars-era gear), but its **skill percentages and Hand to Hand tables
follow Rifts Ultimate Edition's** base rows, not HU's or Nightbane's. Page
numbers are printed folios.

| subject | verdict |
|---|---|
| **Attributes** | **Same as every system here.** Eight attributes, 3D6 each, a 16-18 rolls a bonus 1D6 and a second 6 one more 1D6, at creation only (p.146). I.Q. 16+ gives a one-time bonus to every skill percentage (p.146-147). P.S. past 30 continues the damage table +1 per point (p.147). **Differs:** p.147 says Augmented, Robotic and Supernatural P.S. do not apply to this game — there is only one strength category. |
| **Attribute bonus chart** | Same as the Palladium standard (p.147; the chart is listed in the Contents but sits in the art, read it off a render if a value is needed). |
| **S.D.C.** | **Differs:** every O.C.C. starts with **1D10+12** Physical S.D.C., plus O.C.C./occupation and Physical-skill bonuses (p.149). Neither the 3D6/1D6 `men_of_arms` split that `compose.js` rolls for a class with no formula nor a per-class formula: one flat base for every class. Expressible today as each class's `sdc_base`. |
| **Hit Points** | **Same:** P.E. + 1D6 at level one, +1D6 per level from level 2 (p.149, 157). Coma and death below zero to −P.E., two-of-three recovery rolls on a treatment ladder (p.150) — the standard rule. Blood Loss is an optional rule (p.150). |
| **M.D.C.** | **Absent.** No Mega-Damage in the player rules; the term appears only in the trademark list and in *Using these Zombies in Other Game Settings* (p.55), which converts zombies for M.D.C. settings. `mdc_base` stays NULL for every class. |
| **Armor Rating** | Same rule as HU/Nightbane: a strike at or under A.R. hits the armor's S.D.C., above it the body (p.148). **New subsystem: zombie Natural A.R. 14** — a strike of 14 or less does no damage at all; 15+ does full damage (p.148, 181). That is a creature rule, not a character rule. |
| **Skill system** | **Differs in naming, same in shape.** Four skill ranges (p.190): **Common** (Basic Math, Native Language, Native Literacy, Drive Automobile), **Occupational** (the O.C.C. or occupation package), **Elective** (the book's word for O.C.C. Related Skills, with per-category restrictions) and **Secondary** (base percentage only, plus the I.Q. 16+ bonus). 98% cap (p.191). **Percentages follow the Rifts Ultimate Edition base rows**, not HU or Nightbane: 103 of 141 single-base matches equal the catalog base row, and about **44 skills** would need `skill_system_bases` rows for `dead-reign`. Four class-section skills are real catalog gaps: **Lore: Zombies, Lore: Death Cults, Motorcycle Combat, Motorcycle Mechanics** (p.76-77). See *Skills* below. |
| **O.C.C.s** | **Differs: two O.C.C. shapes beside the ordinary one.** Six adventurer O.C.C.s (Half-Living, Hound Master, Reaper, Scrounger, Shepherd of the Damned, Soldier) and one catch-all, the **Survivor O.C.C./Ordinary People** (p.85-96), whose character picks a pre-apocalypse **occupation** that supplies the skill package — the same shape as a Heroes Unlimited education or the Nightbane occupations. A Survivor's occupational skills may start at level **1D4**, frozen until the Survivor's own level catches up (p.86). The **Soldier** picks one **M.O.S.** (p.83-84) — a skill package by military specialty that **adds to** the O.C.C., Elective and Secondary skills and replaces none of them. Dual O.C.C.s are not allowed (p.151). See *Classes* below. |
| **Hand to Hand** | **Same as Rifts Ultimate Edition**, not as HU/Nightbane: each style states its starting attacks, typically **four** (p.175). Styles: Basic, Expert, Martial Arts, Assassin, Commando (p.176-177); every schedule matches the catalog's existing five rows, so **no per-system rows are needed**. **Differs:** a character with **no** Hand to Hand skill gets one attack and two *non-combat melee actions* at level one, growing to three attacks and six actions at level 9 (p.176) — no existing system models non-combat actions, and the catalog's *No Hand to Hand Combat Skill* row carries **no table** (no `level_bonuses`). |
| **Modern W.P.s** | **Same shape as Rifts/HU:** Handguns, Rifles, Shotgun, Submachine-Gun, Heavy Military Weapons, Military Flamethrowers, each +1 to strike at listed levels (p.179). P.P. and Hand to Hand bonuses do not apply to guns (p.179). Without a W.P.: no bonuses, no aimed or called shots, −3 burst, −5 heavy weapon, −6 shooting wild (p.179). |
| **Zombie combat** | **New subsystem:** Called Shots by body location with per-location S.D.C., the head/neck rule (only destroying the brain or head ends a zombie; depleting H.P. drops it for an hour) (p.36-38, 181-182), and the **Point-Blank / Close-Range firearm rules** (p.182-183). GM-side and creature-side; nothing on the character sheet changes. |
| **Saving throws** | **Same table as HU/Nightbane** (p.188): curses 15, disease 14, lethal poison 14, non-lethal poison 16, harmful drugs 15, insanity 12, magic 12-16 (ritual 16), psionics 15 for ordinary people. **Horror Factor** saves exist (p.177) and **disease** saves carry weight because of zombie bites (p.30-32). |
| **P.P.E.** | **Differs: present but inert for the player.** Every living being has P.P.E. and doubles it at death (p.188); it is what zombies eat and see (p.23-25), and cults sacrifice for it. Each O.C.C. states a P.P.E. figure (p.151), but nothing a character does spends it. `ppe_base` can carry it as a number with no spell picker. |
| **Magic** | **Absent:** p.187 says magic is not part of the game. No spells. |
| **Psionics / I.S.P.** | **Absent:** p.188 says psionics is not part of the game; class entries print I.S.P. as not applicable. `psionics_allowed` false for every class — the Random Psionics Table must not be offered. |
| **Insanity** | **Same mechanism, own tables:** trauma triggers and Random Insanity, Affective Disorder, Neurosis, Phobia, Obsession and Psychosis tables (p.163-171), with a zombie-apocalypse phobia list; addiction rules (p.171-172). Rolled during play, not at creation. |
| **Money** | **Differs: there is none.** Every O.C.C. prints its pay as barter and trade (p.72-96); occupations print an old-world and a new-world pay line. `starting_money` stays empty; `currencyLabel()` in `js/rules.js` would need a value for the new system (Barter, or none). |
| **Background tables** | **New, optional:** *Quick Character Creation* — eight archetypes with fixed attribute dice and a suggested O.C.C. (p.159-161) — and *Ways to Round Out Your Character* (p.161-163): alignment (good and selfish only), sex, age, build, height, birth order, upbringing, family loss, relationship to teammates, **Special Aptitude Bonuses** (ten real bonuses: +2 strike with projectiles, +1 attack and +1 dodge, +1D6+3 P.S., +1D4+2 M.A., extra M.O.S. or 1D4+2 Elective skills, and so on), outlook and disposition. `js/rules.js` has a background-table mechanism already (the Palladium Fantasy tables) that this could reuse. |
| **Experience** | **Differs: seven tables of its own** (p.158-159) for Survivor/Ordinary People, Scrounger & Retro-Savage, Hound Master, Reaper & Death Priest, Soldier, Shepherd of the Damned and Half-Living, levels 1-15, max level 15. `level_progression` (or `xp_table`) per class can carry them. XP award guide p.157-158 is the standard one. |
| **Alignment** | **Same seven:** Principled, Scrupulous, Unprincipled, Anarchist, Miscreant, Aberrant, Diabolic (p.152-155). |

### What the creator would need to present Dead Reign as its own game

- **A new `system` value, `dead-reign`.** It is a CHECK-constrained column, so a
  migration rewrites the constraint on every table that carries one — in
  `db/schema.sql` today `campaigns`, `npc_library`, `cities`, `city_themes`,
  `gear`, `vehicles`, `skill_system_bases`, `psionic_system_costs`,
  `notable_npcs` and `creatures`, none admitting `dead-reign` — and
  `skills.systems` holds the same four games; plus
  `GAME_SYSTEMS`, the campaign *Create* list in `js/campaign-list.js`,
  `currencyLabel()` in `js/rules.js`, and the smoke pin on four games. **Gap to
  file** (schema + code).
- **Works unchanged:** attribute rolling, the attribute bonus chart, H.P.,
  saving throws, alignment, the skill picker (Occupational/Elective/Secondary
  map to occ/related/secondary), the five Hand to Hand styles as the catalog
  rows stand (no per-system rows), modern W.P.s,
  gear and vehicle pickers, per-class XP tables, `psionics_allowed` false, no
  magic or psionic step.
- **Needs code — gaps to file:**
  1. The **Survivor O.C.C.'s occupation pick** and the **Soldier's M.O.S.
     pick**: a class whose skill package comes from a second choice. Check first
     whether the Heroes Unlimited education/skill-program mechanism (`program`
     skill rows, `pending_skill_picks`) already expresses it — it may be data
     only.
  2. **Non-combat melee actions** for a character with no Hand to Hand skill
     (p.176): no field and no sheet line exists for them.
  3. **Barter instead of money**: a currency label, and a sheet that says so
     rather than printing $0.
  4. The **flat 1D10+12 S.D.C.** is data (`sdc_base`), but the `men_of_arms`
     fallback must never be used for this system — a class missing the field
     would roll 3D6/1D6 silently.
  5. **Special Aptitude Bonuses** and the Quick Creation archetypes (p.159-163)
     are optional tables with real bonuses; offering them is new code beside the
     Palladium Fantasy background tables.
  6. **The no-psionics rule is system-wide**, not per class. Built 2026-12-20:
     `SYSTEMS_WITHOUT` in `js/class-keys.js` names Dead Reign under psionics
     and magic, so a class that omits `psionics_allowed` is still offered
     neither the Random Psionics Table nor a spell or psionic pick.
- **Creatures:** zombies need per-location S.D.C. (hands, arms, legs, neck,
  head, main body) and a Natural A.R. The `creatures` table's fit is the diff's
  question; see *Catalog diff*.

## The book's authority tables

| page | table | states |
|---|---|---|
| **3-4** | *Contents* and *Quick Find* | Section starts for the whole book; the Quick Find is a short alphabetical index of zombie rules, cults and the narrator's sections. Both clean and agree with the folios. |
| **86** | *Available Survivor Occupations Table* | The 42 Survivor occupations as a d100 table (01-02 through 98-00), with their canonical names. Aircraft Pilot (p.87) is a cross-reference to Professional Driver: Specialized, not a 43rd. |
| **107-108** | Caliber / ammunition table | Damage and box-of-100 cost by caliber (19 calibers) plus five special cartridge types. |
| **158-159** | *O.C.C. Experience Tables* | Seven XP ladders, levels 1-15: Survivor/Ordinary People, Scrounger & Retro-Savage, Hound Master (p.158); Reaper & Death Priest, Soldier, Shepherd of the Damned, Half-Living (p.159). Settles which class shares which ladder. |
| **189-194** | *Skill Rules* and the skill list | 225 list entries (216 distinct names) in 16 categories with base and per-level percentages; descriptions follow to p.218. |

The skill list is the most valuable: it settles names, categories and numbers
for every class page. The occupation table settles the Survivor roster.

**Where the book disagrees with itself:**

- **Handgun damage.** Medium handgun rounds are 3D6-4D6 in the caliber table
  (p.108) but 2D6 in the handgun entry (p.109); the .44 Magnum is 6D6 in the
  table and 5D6+3 in the entry. Record both; the caliber table is the more
  specific reading and should win for ammunition rows.
- **Medical Doctor per level.** +4% in the skill list (p.193), +5% in its
  description (p.203). The list is the authority table; note the description.
- **Very long wood bo staff.** Its damage prints as `2D46` (p.115), a misprint
  that reads as 2D4 or 2D6; no row stores it. The Bo Staff rows held differ too:
  2D6 under `palladium-fantasy`, 1-8 under `heroes-unlimited` and `nightbane`
  (`--remote`, 2026-12-22).
- **S.D.C. a zombie gains per extra P.P.E. point.** 1D6+1 in the general rule
  (p.38), 1D6+2 in the stat blocks of all seven zombie types (p.40-55); both
  give one Hit Point. The rows store the stat block's figure and name the other
  in `pools_note`.
- **Power Punch cost.** The Thinker's counts as two melee attacks (p.49); the
  Mock Zombie's prints no extra cost (p.53). Each row stores its own block.

Costs are printed once (pre-apocalypse reference prices, p.107), so gear is
transcribed, not reconciled.

## Inventory

Counted by structure over all 226 cached pages, not by reading prose.

| section | printed pages | what is there |
|---|---|---|
| Front matter, Contents, Quick Find | 1-4 | credits, two indexes |
| The Wave, the apocalypse, the narrator | 5-16 | setting prose |
| Know Your Enemy (zombie rules) | 17-37 | P.P.E. and zombies, the Moan, Convergence, infection, zombie attributes, A.R. 14, S.D.C. by location, H.P. |
| Zombie Descriptions | 38-55 | 7 zombie types with full stat blocks; frequency table p.38; M.D.C. conversion note p.55 |
| Fighting Zombies | 56-59 | tactics prose |
| Other Menaces | 60-69 | Retro-Savage NPC O.C.C. (60-62); death and terror cults (62-67), Random Terror Cult Leader table, 5 rows, no stats (63-64); Death Priest NPC O.C.C. (68-69) |
| Characters | 70-96 | 7 player O.C.C.s; 13 Soldier M.O.S. packages (83-84); 42 Survivor occupations (86-96); a generic dog stat block (74-75) |
| Notable Resources | 97-106 | scavenging locations, prose only, no stats |
| Weapons & Equipment | 107-120 | 147 stat-bearing gear rows (weapons, ammo, armor, protective gear) plus about 220 cost-only lines (holsters, optics, electronics, field, camping, containers) |
| Transportation | 121-126 | 40 vehicles: horse, bicycle, skateboard, 12 named motorcycles, 9 cars, 4 trucks, 9 aircraft, 3 armored military; motorcycle riding gear (3, counted in gear) |
| Adventure Ideas | 127-143 | 101 random scenarios, safe havens (140), random zombie encounters (141), 100 corpse searches (142) |
| Game Rules: character creation | 144-173 | attributes, damage, H.P./S.D.C., occupations, alignment, XP, Quick Creation, background tables, insanity |
| Combat Rules | 174-188 | Hand to Hand (175-177), Horror Factor, ranged combat (179), zombie combat and point-blank rules (181-183), terms (183-188) |
| Skill Rules and Descriptions | 189-218 | 216 skills in 16 categories |
| Epilogue | 219-223 | prose |

### The zero categories

- **Spells:** none. p.187 rules magic out of the game.
- **Psionics:** none. p.188 rules psionics out; every class prints I.S.P. as
  not applicable.
- **M.D.C. gear or vehicles:** none. Every gear and vehicle stat is S.D.C.;
  the tank guns are given as S.D.C. multiples (p.126).

## Classes

### Playable O.C.C.s (7) — pages 70-96

| class | pages | XP table | special abilities |
|---|---|---|---|
| Half-Living | 70-72 | Half-Living, p.159 | Seven numbered: resist cold/heat, resist disease/poison, P.S. +50%, ignored by zombies, pinpoint the Moan, heal by absorbing P.P.E. from zombie victims, hatred of the dead; five penalties (halved Spd, P.B. loss, Elective/Secondary skill loss, no new Electives, rises as a zombie on death). Natural A.R. 7, P.P.E. 1D4+1. Own attribute dice. |
| Hound Master | 72-75 | Hound Master, p.158 | Animal Behavior/Dog Empathy, Dog First Aid, Train Dogs (eight training areas); one trained dog at level 1, one more at 3, 6, 9 and 12. |
| Reaper | 75-78 | Reaper & Death Priest, p.159 | Four O.C.C. Special Reaper Skills (p.76-77): Motorcycle Combat, Motorcycle Mechanics, Lore: Death Cults, Lore: Zombies; bonuses against zombies only. |
| Scrounger | 78-80 | Scrounger & Retro-Savage, p.158 | None named; Common skills +10%. |
| Shepherd of the Damned | 80-82 | Shepherd of the Damned, p.159 | None named; bonuses only, including +3 vs Horror Factor. |
| Soldier (Apocalyptic) | 82-84 | Soldier, p.159 | One M.O.S. package, added to the O.C.C. skills; bonuses against zombies only. |
| Survivor / Ordinary People | 85-96 | Survivor/Ordinary People, p.158 | None; one of 42 occupations supplies the skills, which may start at level 1D4. P.P.E. by age group. |

Every O.C.C. prints pay as none/barter plus a trade-goods dollar value. The id
`soldier` collides with the Palladium Fantasy class: use `apocalyptic-soldier`
or `dead-reign-soldier`.

### NPC-only, excluded by the book's own labels (p.60, p.68)

- **Retro-Savage** (p.60-62): labelled a non-player villain and not recommended
  for players. Shares the Scrounger XP ladder.
- **Death Priest** (p.68-69): labelled an NPC villain. Survivor occupation plus
  six listed skills; Servants of the Dead and Command Zombies abilities; large
  P.P.E. but no spells. Shares the Reaper XP ladder.

These belong in `notable_npcs`, not in the class picker.

### Survivor occupations (42) — table p.86, descriptions p.87-96

Twelve families: Artist (2), Athletics (4), Automotive Mechanic, Builder,
Communications Engineer, Computer (2), Construction Worker, Criminal (4),
Engineer, Entertainer, Factory Worker, Farmer, Firefighter, Housekeeper,
Journalist, Landscaper, Medicine (4), Police (4), Private Detective,
Professional Driver (3), Scholar, Store (2), Student: College,
Survivalist/Militia, Wait Staff or Cook. Each prints Occupational skills (7-17
entries), an Elective count (5-10), a Secondary count (1-7) and old-world and
new-world pay lines. No military occupations: the Soldier covers them (p.93).

### Soldier M.O.S. (13) — p.83-84

Combat Engineer, Combat Mechanic, Communications Expert, Demolitions Expert,
Infantry Soldier, Law Enforcement, Law Enforcement: Undercover, Medic,
Reconnaissance/Scout, Rescue, Special Ops: Commando, Special Ops: Espionage,
Transportation Specialist. Seven to nine entries each; most carry an attribute
minimum. Three raise Hand to Hand (Undercover to Expert, Commando to Commando,
Espionage to Martial Arts or Assassin).

## Skills

**216 distinct skills in 16 categories** (225 list entries; nine skills are
listed under two categories), p.189-218. p.189 says the rules are Beyond the
Supernatural 2nd edition's without magic and psionics, and the list is that
book's modern list.

| category | entries | category | entries |
|---|---|---|---|
| Communication | 18 | Physical | 24 |
| Domestic | 11 | Rogue | 17 |
| Electrical | 5 | Science | 16 |
| Espionage | 14 | Technical | 29 |
| Horsemanship | 3 | Transportation | 16 |
| Mechanical | 9 | W.P. Ancient | 17 |
| Medical | 12 | W.P. Modern | 7 |
| Military | 14 | Wilderness | 13 |

Recycle (Domestic, p.197) and Recycling (Technical, p.212) are separate
skills. Thirteen skills print two percentages (a base and a secondary figure).

**Percentage verdict:** the numbers follow the Rifts Ultimate Edition base
rows. Of 141 matched skills with a single numeric base, 103 equal the catalog
base row; Dead Reign agrees with only 5 of 55 Heroes Unlimited override rows,
and with none of Nightbane's three. The 38 differences cluster where p.192 says
modern education raises bases (sciences, computers, mechanics, math,
literacy, some transport). About **44 `skill_system_bases` rows** would carry
them; spot-check each, since Meditation (catalog 0/0) and Literacy: Native
Language (catalog 40/5) may be catalog oddities.

**Gaps:** five skills missing from every game — Genetics, Parapsychology,
Business & Finance, Technical Writing, Skateboard — and the four class-section
skills of the Reaper (p.76-77): Lore: Zombies, Lore: Death Cults, Motorcycle
Combat, Motorcycle Mechanics. Lore: Zombies also appears in the Shepherd,
Soldier, Psychiatrist and Death Priest lists.

## Catalog diff

Run against **production** (`node scripts/catalog-diff.mjs --remote`,
2026-12-20). Production: skills 528, gear 6182, vehicles 1080, creatures 1175,
notable_npcs 1350. Every matched near-name was hand-checked.

### skills (skill list): 225 entries — matched 205, missing 20

14 false gaps, one judgement, 5 true gaps. Renames: Aircraft: Combat
Helicopters = Military: Combat Helicopter; APCs & Tanks = Military: Tanks &
APCs; Climb = Climbing; Swim = Swimming; S.C.U.B.A. = SCUBA; Imitate Voice &
Sounds = Imitate Voices & Sounds; Safecracking = Safe-Cracking; Boat:
Ships/Seamanship = Boat: Ships; Kayaking & Canoeing = Boat: Paddle
Types/Canoe/Kayak; Tracked Vehicles = Tracked & Construction Vehicles; Herding
= Herding Cattle; Aircraft: Jet = Jet Aircraft; Airplanes: Propeller Types =
Airplane. Judgement: Munitions Expert and Armorer/Field Armorer against the one
combined RUE row (*Questions for Nate*). True gaps: Genetics, Parapsychology,
Business & Finance, Technical Writing, Skateboard.

### skills (class-referenced names): 182 names — matched 159, missing 23

Eleven repeat the list's gaps and renames. Seven more false gaps: Body Building,
Gambling (read the class: Standard or Dirty Tricks), Impersonate Voice & Sound,
Kayaking/Canoeing, Literacy: Other Language, Transportation: Motorcycle, W.P.
Flamethrower. Judgement: Appraise Antiques (Appraise Goods or Antiquarian;
read the class line). True gaps: Motorcycle Combat, Motorcycle Mechanics,
Lore: Death Cults, Lore: Zombies.

### gear: 147 entries — matched 39, missing 108

About 63 false gaps (the HU/Nightbane modern rows under other names: ammunition
boxes and surcharges, explosives, grenades, clubs, knives, swords, medieval and
modern armor, light and heavy machine-guns), about 8 judgement calls (light and
medium crossbows, the compound bow, the explosive grenade, the very long bo
staff), and about 40 true gaps: seven calibers, six generic firearm classes
(HU holds named models), the Saiga-12, spear gun, sap glove, baseball bats,
crowbars, hammers, fire axe, box cutter, kukri, rapier, chainsaw, tree saw,
recoil diminisher, three armors, and the motorcycle and bicycle protective
gear. Three of the tool's aliases are wrong: Armor Piercing/Teflon rounds
matched a tank round, Leather Riding Suit matched work boots (a true gap), and
Axe, Hatchet matched a Rifts row (HU Hand Axe fits).

### vehicles: 40 entries — matched 7, missing 33

9 false gaps (Mid-Size, Full-Size Van, Jeep, Small Truck, the two U-Haul
trucks, Single and Twin Engine, M-48A3 Patton II), 3 near (two helicopters
against named models; the horse against gear's Riding Horse), 21 true gaps:
the 12 named motorcycles, bicycle, skateboard, SUV, glider, autogyro, hot-air
balloon, airliner, LAV-25, M1A1.

### creatures: 8 entries — matched 0, missing 8

All true gaps: the seven zombie types and a generic dog. The catalog's
`Zombies` rows (PF, HU) and the Nightbane Hound Masters creature are different
things.

### notable_npcs: 2 entries — matched 0, missing 2

Retro-Savage and Death Priest, both true gaps (Savage and Death Witch are
unrelated).

### imported_classes: 9 classes — matched 1, missing 8

`--table classes` errors (no such table). The one match, Soldier, is the
Palladium Fantasy `soldier`: a false match. All nine are true gaps.

## Extraction plan

Nothing can go in until a `dead-reign` system exists; every row below waits on
that. In order:

1. **The migration**: widen the `system` CHECK on the ten tables, add
   `dead-reign` to `skills.systems` vocabulary, `GAME_SYSTEMS`, the campaign
   list, `currencyLabel()` and the smoke pin.
2. **Skills**: the 9 true gaps (5 list, 4 Reaper), then about 44
   `skill_system_bases` rows for the differing percentages, and a decision on
   the Munitions Expert split.
3. **Gear**: about 40 true gaps from p.107-120; reuse of the HU/NB rows waits
   on how a `dead-reign` class sees rows of other systems.
4. **Vehicles**: 21 true gaps from p.121-126.
5. **Creatures**: 7 zombies and the dog (p.38-55, 74-75); per-location S.D.C.
   needs a home first. Retro-Savage and Death Priest into `notable_npcs`.
6. **Classes last**: the 7 playable O.C.C.s, once the occupation and M.O.S.
   picks have a mechanism (gap 2).

What is deliberately left, with the reason for each:

- About 220 cost-only gear lines (p.110-121) — no stats, low value; a later
  pass if a picker wants them.
- Adventure tables (p.127-143), the terror cult leader table (p.63-64) and the
  insanity tables (p.163-172) — GM tables with no catalog home.
- Quick Creation and Special Aptitude tables (p.159-163) — need code (gap 6).
- Notable Resources (p.97-106) and all setting prose — nothing to import.

## Gaps to file

1. **A `dead-reign` system value** (schema + code): the `system` CHECK on ten
   tables, `skills.systems`, `GAME_SYSTEMS`, `js/campaign-list.js`,
   `currencyLabel()`, the smoke pin. Every import row waits on it.
2. **Occupation and M.O.S. picks**: a class whose skills come from a second
   choice; the M.O.S. adds to the other skills, and a Survivor's occupational
   skills may start at level 1D4. Check the HU education mechanism first.
3. **No Hand to Hand**: non-combat melee actions have no field or sheet line,
   and the catalog's *No Hand to Hand Combat Skill* row has no table (the book
   prints 1 attack, +1 at levels 3 and 9, p.176).
4. **Barter instead of money**: a currency label and a sheet that does not
   print $0.
5. **`men_of_arms` S.D.C. fallback** must never fire for this system.
6. **Special Aptitude Bonuses and Quick Creation archetypes** (p.159-163).
7. **A system-wide no-psionics switch.**
8. **Creatures need per-location S.D.C. and a Natural A.R.**
9. **Nine missing skills** (Genetics, Parapsychology, Business & Finance,
   Technical Writing, Skateboard, Lore: Zombies, Lore: Death Cults,
   Motorcycle Combat, Motorcycle Mechanics) and about 44 `skill_system_bases`
   rows.
10. **Pre-existing, outside this book:** HU and Nightbane characters get RUE's
    four-attack Hand to Hand schedule, though their cores print two attacks at
    level 1 (heroes-unlimited-core cache p040, nightbane-core cache p066).
11. **Catalog oddities to spot-check:** Meditation 0/0 and Literacy: Native
    Language 40/5 in the base rows.
12. **`catalog-diff.mjs`**: `--table classes` errors, and three gear aliases
    matched the wrong row (Teflon rounds, Leather Riding Suit, hatchet).

## Questions for Nate

1. **Munitions Expert and Armorer/Field Armorer.** Dead Reign prints two skills
   (Mechanical p.202, Military p.204), both 40/5; the catalog holds RUE's one
   combined Field Armorer & Munitions Expert. Map both to that row, or add two
   rows tagged `dead-reign`? **Recommend two rows tagged `dead-reign`**: a
   class granting both would otherwise get one. **Ruled 2026-12-20: as recommended, see *Rulings*.**
2. **The system value.** `dead-reign`, or a shared value for the Beyond the
   Supernatural family (p.189 says the rules are BtS2's)? **Recommend
   `dead-reign`**: `book-registry.js` already registers that slug, the
   sourcebooks hang off it, and BtS2 itself has magic and psionics this game
   rules out. **Ruled 2026-12-20: as recommended, see *Rulings*.**

## Rulings

Nate, 2026-12-20, each taken as this survey recommended:

- **System value `dead-reign`** (Q2). The import adds `dead-reign` to `GAME_SYSTEMS` and the system CHECKs; Beyond the Supernatural is not folded into it.
- **Munitions Expert and Field Armorer are two `dead-reign` skill rows** (Q1). RUE's combined row is left alone; a class granting both gets both.
- **Endless Dead's five O.C.C.s use the nearest core XP table**, noted on each class (see `dead-reign-endless-dead.md`).

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-20 | `pal/docs/dead-reign-survey` | registered; survey written; nothing imported |
| 2026-12-21 | `pal/data/dead-reign-new-skills` | `~685-dead-reign-new-skills.sql`: the eleven skills no game held, each `systems` `["dead-reign"]` - Genetics, Parapsychology, Business & Finance, Technical Writing, Skateboard (list p.194, descriptions p.210-214), the Reaper's Lore: Zombies, Lore: Death Cults, Motorcycle Combat, Motorcycle Mechanics (p.76-77), and Munitions Expert and Field Armorer as two rows (p.193, 202, 204; Q1 ruling). Motorcycle Combat prints no percentage and is stored 0/0. Skills 528 -> 539 in production; applied `--remote` before the merge. No app gap found in this batch. |
| 2026-12-21 | `pal/data/dead-reign-skill-bases-a` | `~686-dead-reign-skill-bases-a.sql`: 22 `skill_system_bases` rows, system `dead-reign`, for the Communication to Military categories (list p.192-193). Of the 83 names printing a percentage there, 61 equal the catalog base row and get nothing; the 22 that differ are listed below. Catalog base rows untouched. `skill_system_bases` for `dead-reign` 0 -> 22 in production; applied `--remote` before the merge. App gap filed: BOOK-INGEST-AUDIT.md F178 (17 of the 22 skills are not offered to a Dead Reign character outside a class grant). |
| 2026-12-21 | `pal/data/dead-reign-skill-bases-b` | `~691-dead-reign-skill-bases-b.sql`: 28 `skill_system_bases` rows, system `dead-reign`, for the Physical, Rogue, Science, Technical, Transportation and Wilderness categories (list p.193-195). Of the 94 names printing a percentage there, 66 equal the catalog base row and get nothing; the 28 that differ are listed below. Catalog base rows untouched. `skill_system_bases` for `dead-reign` 22 -> 50 in production; applied `--remote` before the merge. No new app gap: the batch falls under F178, 24 of the 28 skills naming other games only in `skills.systems` (`--remote`, 2026-12-21) and the other 4 (Biology, Botany, both Mathematics) NULL. |
| 2026-12-21 | `pal/data/dead-reign-skill-tags` | `~693-dead-reign-skill-tags.sql`: `dead-reign` appended to `skills.systems` for every held skill on the list (p.192-195, names only; 215 distinct names, every one held in production). On production that day 156 rows had an array without `dead-reign` and are tagged, 52 have `systems` NULL and are left NULL (they already reach every game), and 7 are this book's own `~685` rows, already tagged. No base, category or figure changed; no row added, so the rows-citing line does not move. Applied `--remote` before the merge. This is shape (a) of BOOK-INGEST-AUDIT.md F178 for this book's own list; F178 stays open for the shape across books. (Taken 2026-12-22: the outcome note under F178 names the row that tags each other game.) No new app gap. |
| 2026-12-21 | `pal/data/dead-reign-firearms` | `~742-dead-reign-firearms.sql`: 22 `gear` rows, system `dead-reign`, all S.D.C., each citing its printed page (p.108-113): eight calibers (.32 Long, .38 Power, 10mm pistol, 7.5mm, .30 and .50 rifle, .30 and .50 machine-gun), the typical low-caliber pistol, medium to heavy handgun, submachine-gun, semi-automatic and sawed-off shotguns, hunting, sniper and assault rifles and medium machine-gun profiles, the Izhmash Saiga-12, the light and medium crossbows, the spear gun and the modern compound bow. Skipped as held under HU or Nightbane (production wins): the generic light and heavy machine-guns, homemade bombs, every grenade, explosive, incendiary and flare, the heavy crossbow, the short and long bow, the special cartridge surcharges and the other calibers; firearm accessories are not weapon lines and are left out. The handgun profile stores p.109's damage (medium rounds 2D6, .44 Magnum 5D6+3), against p.108's 3D6 for .38/9mm and 6D6 for the .44 Magnum: see *Where the book disagrees with itself*. Gear for `dead-reign` 0 -> 22 in production; applied `--remote` before the merge. No app gap found in this batch. |
| 2026-12-22 | `pal/data/dead-reign-melee-armor` | `~745-dead-reign-melee-armor.sql`: 24 `gear` rows, system `dead-reign`, all S.D.C., each citing its printed page: 13 melee weapons (p.114-117, 120: three baseball bats, large crowbar, maul hammer, sledge hammer, fire axe, box cutter, kukri, rapier, chainsaw, tree trimming saw, folding shovel) and 11 pieces of armor or protective gear (p.117, 125: hard leather, studded and padded leather, modern reinforced leather, shark bite, bicycling helmet and pads, ballistic nylon jacket, four leather riding suits). Skipped as held for the same thing (production wins on a value difference): the rest of the melee list, both nightsticks, the hand and hatchet axes, the sap glove, Flak Vest and the other armor, the cattle prod, chemical mace, entry tool and Kel-lite flashlights under HU and Nightbane; the ball-peen and claw hammers, medium crowbar and motorcycle helmet under `dead-reign`. The very long bo staff is taken as the held Bo Staff: see *Where the book disagrees with itself*. Gear citing this book 22 -> 46; the script goes to production before the merge. No new app gap: the prowl/movement penalties sit in the descriptions, which is BOOK-INGEST-AUDIT.md F161. |
| 2026-12-22 | `pal/data/dead-reign-two-wheelers-a` | `~761-dead-reign-two-wheelers-a.sql`: 5 `vehicles` rows with 8 `vehicle_locations`, system `dead-reign`, all S.D.C., each citing its printed page: the bicycle and skateboard (p.121), the Suzuki Hayabusa, Kawasaki Ninja 650R and Buell 1125R (p.122). None was held (`catalog-diff --remote`, 2026-12-22: matched 0, missing 5); the horse of p.121 is gear's held Riding Horse and is not a row here. Ranges store the low end (bicycle S.D.C. 40-70, both costs); the motorcycles print no A.R., so theirs is NULL; the Hayabusa's and Buell's +5 to stunt riding is printed without a percent sign and is recorded that way. The other motorcycles (p.123-124) are a later batch. Vehicles citing this book 0 -> 5; the script goes to production before the merge. App gap filed: BOOK-INGEST-AUDIT.md F188 (a vehicle's handling bonuses are prose). The bicycle's S.D.C. range is repeated in its description because of F177. |
| 2026-12-22 | `pal/data/dead-reign-two-wheelers-b` | `~762-dead-reign-two-wheelers-b.sql`: 9 `vehicles` rows with 18 `vehicle_locations`, system `dead-reign`, all S.D.C., each citing its printed page: the Harley Davidson XL1200R Sportster, Honda Goldwing, Honda CB750 Chopper and 1934 Indian 401 Bobber (p.123), the KLR 650 (p.123-124), and the DR 650, BMW F 650 GS, KTM 450 EXC and Honda 250 (p.124). None was held (`catalog-diff --remote`, 2026-12-22: matched 0, missing 9), so no figure differs from a held row. With the three street bikes of `~761` that is all 12 named motorcycles. No A.R. is printed, so it is NULL; a cost range or open "+" cost stores the low end; a weight is printed only by kind (cruisers and Harleys, enduros), so five rows have none. Three readings of the print, each also in the row: the Sportster's mileage is printed "50 mph" and is taken as 50 mpg; the CB750 is printed as crew one, no passenger, yet has a -10% passenger penalty, and carries 100 lbs against 90 lbs for choppers in general. Vehicles citing this book 5 -> 14; applied `--remote` before the merge. No new app gap: the handling bonuses are prose, which is BOOK-INGEST-AUDIT.md F188. |
| 2026-12-22 | `pal/data/dead-reign-cars-aircraft` | `~763-dead-reign-cars-aircraft.sql`: 9 `vehicles` rows with 10 `vehicle_locations` and 10 `vehicle_weapons`, system `dead-reign`, all S.D.C., each citing its printed page: the SUV (p.125), the glider, autogyro, hot-air balloon, commercial and military combat helicopters, airliner, LAV-25 and M1A1 (p.126). The other 16 of the 25 machines printed p.125-126 are held under Heroes Unlimited, which a Dead Reign character can reach, and are skipped; where their figures differ production wins, and the table *Vehicle figures that differ from the held rows* below lists both. The two helicopters are generic, and Heroes Unlimited holds only named models and a light observation type, so they are rows. An open "+" cost stores the low end; a cost with no figure is NULL with a note; the balloon's main body is its gondola. The semi's cargo trailer is a price with no stats and is not a row. Vehicles citing this book 14 -> 23, which ends the extraction plan's step 4; the script goes to production before the merge. App gap filed: BOOK-INGEST-AUDIT.md F191 (how far a vehicle travels has no column). |
| 2026-12-22 | `pal/data/dead-reign-zombies-a` | `~764-dead-reign-zombies-a.sql`: 4 `creatures` rows with 18 `stat_attacks`, and `~765-dead-reign-zombies-a-locations.sql`: their 32 `creature_locations`; system `dead-reign`, all S.D.C., none playable: the Sloucher (p.38-40), Crawler (p.40-43), Fast Attack Zombie (p.43-45) and Flesh-Eating Zombie (p.45-46). None was held: production's 26 `dead-reign` creatures were all the sourcebooks' (`--remote`, 2026-12-22), so no figure differs from a held row. P.S. is printed as twice the living person's and the typical figure is stored; the Crawler's feet and legs are printed as not applicable and stored with no S.D.C. Creatures citing this book 0 -> 4, the catalog 1201 -> 1205, `creature_locations` 137 -> 169; the scripts go to production before the merge. The Thinker, Mock and Pattern Zombies and the dog are later batches. No new app gap. Three things that waited on these rows can now go on, each in its own book's work: the Pretty Zombie's base types (BOOK-INGEST-AUDIT.md F179), the Blow Fish modifier of *Dark Places*, and the swim speeds of *Fear the Reaper* p.44. |
| 2026-12-22 | `pal/data/dead-reign-zombies-b` | `~769-dead-reign-zombies-b.sql`: 4 `creatures` rows with 20 `stat_attacks`, and `~770-dead-reign-zombies-b-locations.sql`: 24 `creature_locations` for the three zombies; system `dead-reign`, all S.D.C., none playable: the Thinker (p.47-49), Mock Zombie (p.51-53), Pattern Zombie (p.53-55) and the general dog (p.74-75, no locations printed). None was held (`--remote`, 2026-12-22), so no figure differs from a held row; the Sled Dog of *Rifts Canada* p.147 is one kind of dog under `rifts` and is left alone. P.S. is stored as the typical figure, as in `~764`; the dog's speed is printed in mph only and is stored as Spd 44 (30 mph, the low end), and its other attributes are printed as varying and are not stored. Creatures citing this book 4 -> 8, the catalog 1205 -> 1209, `creature_locations` 169 -> 193; applied `--remote` before the merge. That ends the creatures of the extraction plan's step 5; its two notable NPCs are later batches. No new app gap. |
| 2026-12-23 | `pal/data/dead-reign-villain-npcs` | `~783-dead-reign-villain-npcs.sql`: 2 `notable_npcs` rows with 5 `stat_attacks`, system `dead-reign`, all S.D.C.: the Retro-Savage (p.60-62) and Death Priest (p.68-69), the book's two NPC-only O.C.C.s, not written as classes. Neither was held (`--remote`, 2026-12-23), so no figure differs from a held row. Both are generic, so every figure printed as dice (level, S.D.C., P.P.E., the Death Priest's attributes) is NULL in its column and in `bonuses_note` (`BOOK-INGEST-AUDIT.md` `F197`). The Retro-Savage's extra rounds print as 1Dx6x10+48 and are read as 1D6x10+48; the Death Priest's machete, staff and handgun print no damage in his block and have no attack row. Notable NPCs citing this book 0 -> 2, the catalog 1358 -> 1360; applied `--remote` before the merge. That ends the extraction plan's step 5. |
| 2026-12-23 | `pal/data/dead-reign-mos` | `add-dead-reign-soldier-class.sql`: the Soldier O.C.C., `dead-reign-soldier` (p.82-84, its ladder p.159), with the 13 M.O.S. packages as one `skills.mos` pick. Not held before (`--remote`, 2026-12-23). An option has no attribute gate, so each minimum is in the option's name and note (`BOOK-INGEST-AUDIT.md` `F158`); the 1D4+1 Electives are stored as 5, the most the roll gives, with the roll in the note (`F152`); Automobile or Truck (+10%) is two variants, and the Transportation Specialist's Automobile (+5%) cannot be taken, because a pick group drops a held skill (filed: `F202`). No cash is printed, so there is no `starting_money`. Classes citing this book 0 -> 1; applied `--remote` before the merge. |
| 2026-12-23 | `pal/data/dead-reign-occupations-a` | 14 `add-dead-reign-*-class.sql`: the Survivor, `dead-reign-survivor` (p.85-87, its ladder p.158), as a class in the race slot, and the first 13 occupations of the table (p.87-90), Commercial Illustrator to Con Artist, one O.C.C. each, restricted to the Survivor and the Masked Lunatic Hero. None was held. The Communications Engineer's ex-military background (at least 01-33%) is a pick of two packages. The jet fighter, combat helicopter and APCs & Tanks skills are Military in this book (list p.193) and Pilot in the catalog, so every Pilot list of the 13 leaves them out, except that the Construction Worker's Electives open APCs & Tanks (p.89) and the ex-military pick reaches all three. The standard lists (p.190-191) say only Brewing; the book has Brewing under Domestic and Brewing: Medicinal under Medical (p.192-193), and both catalog rows are Medical, so both are open. Classes citing this book 1 -> 15; the scripts go to production before the merge. The other 29 occupations are later batches. No new app gap. |
| 2026-12-24 | `pal/data/dead-reign-occupations-b` | 11 `add-dead-reign-*-class.sql`, one O.C.C. each, restricted to the Survivor and the Masked Lunatic Hero: Hit Man, Professional Thief, Thug (p.90), Engineer, Entertainer, Factory Worker (p.91), Farmer (p.91-92), Firefighter, Housekeeper, Journalist (p.92) and Groundskeeper (p.92-93); and `fix-dead-reign-survivor-occupations-b.sql`, which adds them to the Survivor's list. None was held. The Engineer's field and the Factory Worker's background are each a pick of two packages; Automobile or Motorcycle is two variants on the Thief, Thug and Factory Worker (`BOOK-INGEST-AUDIT.md` `F202`). Brewing is a Domestic skill in this book (list p.192) and Medical in the catalog, so where the Electives print a Domestic bonus, Brewing has it by name; Brewing: Medicinal (p.193) keeps the Medical figure. Six occupations of the batch before (Commercial Illustrator, Sportsman, Fighting Competitor and Con Artist at +10%, Arts & Crafts and Amateur Competitor at +5%) went in without that bonus on Brewing and still need a correction. Classes citing this book 15 -> 26; the scripts go to production before the merge. App gap filed: `BOOK-INGEST-AUDIT.md` `F208` (no cap on Electives across categories). The other 18 occupations are later batches. |
| 2026-12-24 | `pal/data/dead-reign-occupations-c` | 18 `add-dead-reign-*-class.sql`, one O.C.C. each, restricted to the Survivor and the Masked Lunatic Hero: Medical Doctor, Paramedic, Psychiatrist, Veterinarian (p.93), Police Officer (p.93-94), Police Detective, Undercover and SWAT (p.94), Private Detective (p.94-95), the three Professional Drivers and the Scholar (p.95), Store Clerk, Store Retailer, College Student, Survivalist/Militia and Wait Staff or Cook (p.96); and `fix-dead-reign-survivor-occupations-c.sql`, which adds them to the end of the Survivor's list. That is all 42 occupations. None was held. The Scholar's expertise is a pick of six packages and the Specialized Driver's truck or aircraft a pick of two; the Student's Fencing or Swimming is two variants. Readings of the print: SWAT's "all with a +10% bonus" covers only the added Electrical, Mechanical and Military skills; the Retailer's "Business & Finance Housekeeping (+20%)" is two skills at +20% each; the Scholar gets the highly skilled bonus; the Psychiatrist's Lore of choice offers only Lore: Death Cults, the one other Lore this game holds. The Survivalist is `dead-reign-survivalist-militia`, because *Endless Dead* has `dead-reign-survivalist`. These 18 name the skills this book files under another category than the catalog (Navigation and Meditation Technical, Psychology Science, Forced March Physical, Sing Domestic, Barter Technical, and with Rogue open Pick Locks, Pick Pockets and Find Contraband; list p.192-194). The 24 occupations of the two batches before leave those out and still need a correction, beside the Brewing one named above. Classes citing this book 26 -> 44; the scripts go to production before the merge. No new app gap. |
| 2026-12-24 | `pal/data/dead-reign-classes-a` | `add-dead-reign-half-living-class.sql` (p.70-72, its ladder p.159) and `add-dead-reign-hound-master-class.sql` (p.72-75, its ladder p.158), one O.C.C. each, open to any character. Neither was held, and every skill and item they grant was, so there is no new catalog row and no figure that differs from a held one. The Half-Living has its own attribute dice, read as already holding the changes to P.S., Spd and P.B. that a converted character applies; the Natural A.R. 7 is an ability. The Hound Master's Electives are two variants: eight of choice, or the whole Veterinarian package (p.93), where a skill both lists give keeps the higher figure. The book grants a light suit of body armor but calls none light (p.117), so the two full suits with the smallest movement penalties are offered. The crowbar "and/or" staff is granted as both. The dog gear has no fitting row and is listed in the restrictions; the dog itself is the creature of `~769`. Both classes pick a Transportation skill, and Automobile, already held, cannot be raised by it (`BOOK-INGEST-AUDIT.md` `F202`). App gap filed: `BOOK-INGEST-AUDIT.md` `F219` (a Hand to Hand change paid with an O.C.C. skill). Classes citing this book 44 -> 46; the scripts go to production before the merge. |
| 2026-12-24 | `pal/data/dead-reign-classes-b` | `add-dead-reign-reaper-class.sql` (p.75-78, its ladder p.159) and `add-dead-reign-scrounger-class.sql` (p.78-80, its ladder p.158), one O.C.C. each, open to any character, and `add-dead-reign-armor-plated-jacket.sql`: one `gear` row, the Scrounger's leather jacket with armor plates (p.80, A.R. 11, 40 S.D.C.; no price printed). None of the three was held, and no figure differs from a held row. The Reaper's bonuses against zombies are conditional, so they are an ability and not totals. The Reaper's "modern combat armor of choice" is read as the Modern Body Armor list of p.117. The Scrounger's five first-level Electives are two pick groups, three Rogue or Wilderness and two Technical or Transportation, because the page fixes the split; Rogue is read as an available category for the later picks too. The Scrounger's Common skills all take the printed +10%, where the general rule of p.190 gives a highly skilled occupation +4% on language and literacy. Transportation is stored as Pilot without the vehicles this book files under Military (p.193), and Motorcycle Combat, a Reaper skill (p.76), is closed to the Scrounger. Automobile, a Common skill, cannot be raised by the Reaper's Transportation pick (`BOOK-INGEST-AUDIT.md` `F202`). Classes citing this book 46 -> 48, gear 46 -> 47; the scripts go to production before the merge. No new app gap. |
| 2026-12-25 | `pal/data/dead-reign-classes-c` | `add-dead-reign-shepherd-of-the-damned-class.sql` (p.80-82, its ladder p.159), one O.C.C., open to any character. It was not held; every skill and item it grants was, so there is no new catalog row and no figure that differs from a held one. The I.Q. and M.A. of 12 are printed as suggested, so no requirement is stored. "Cook (10%)" is read as +10%. The light full suit of armor is offered as the two full suits with the smallest movement penalties, because the book calls none light (p.117), as for the Half-Living. The crowbar "and/or" staff is granted as both. The skill pick of Horsemanship: General or one Transportation skill cannot raise Automobile, already held (`BOOK-INGEST-AUDIT.md` `F202`). The Soldier and the Survivor of the same pages were already in: the Soldier's bonuses (p.82) and ladder (p.159) were read against the held row and match; the rest of the two was not compared again. Classes citing this book 48 -> 49; the script goes to production before the merge. No new app gap. This is the last import batch of the book. |
| 2026-12-25 | `pal/data/dead-reign-held-vehicle-notes` | `~860-dead-reign-held-vehicle-notes.sql`: one sentence of Dead Reign's figures on the description of each of the 16 vehicles held under Heroes Unlimited (p.125-126), by the ruling under *Vehicle figures that differ from the held rows*. No figure, citation or row count changed; the Nightbane copies of 15 of them are untouched. The script goes to production before the merge. No new app gap. |

### Skill bases that differ from the catalog

Facts for a later ruling, read off the list (p.192-195) and production's
`skills` rows (`--remote`, 2026-12-21). Catalog figure first, then Dead
Reign's; each Dead Reign figure is now a `skill_system_bases` row.

| skill | catalog | Dead Reign | page |
|---|---|---|---|
| Language: Native Tongue | 98/0 | 88/1 | 192 |
| Language: Other | 50/5 | 50/3 | 192 |
| Literacy: Native Language | 40/5 | 80/2 | 192 |
| Literacy: Other | 30/5 | 40/5 | 192 |
| Performance | 30/5 | 25/5 | 192 |
| Radio: Basic | 45/5 | 50/5 | 192 |
| T.V./Video | 25/4 | 35/5 | 192 |
| Computer Repair | 25/5 | 30/5 | 192 |
| Electrical Engineer | 30/5 | 35/5 | 192 |
| Horsemanship: Exotic Animals | 30/5 | 30/4 (prints 30%/20%) | 193 |
| Aircraft Mechanics | 25/5 | 50/4 | 193 |
| Automotive Mechanics | 25/5 | 60/3 | 193 |
| Basic Mechanics | 30/5 | 40/5 | 193 |
| Locksmith | 25/5 | 35/5 | 193 |
| Mechanical Engineer | 25/5 | 30/5 | 193 |
| Robot Mechanics | 20/5 | 30/5 | 193 |
| Weapons Engineer | 25/5 | 30/5 | 193 |
| Animal Husbandry | 35/5 | 40/5 | 193 |
| Holistic Medicine | 20/5 | 30/5 (prints 30%/20%) | 193 |
| Medical Doctor | 60/5 | 60/4 (prints 60%/50%) | 193 |
| Military: Jet Fighters (printed Aircraft: Jet Fighters) | 40/4 | 50/3 | 193 |
| Military: Tanks & APCs (printed APCs & Tanks) | 36/4 | 50/3 | 193 |
| Computer Hacking | 15/5 | 20/5 | 193 |
| Anthropology | 20/5 | 40/5 | 194 |
| Archaeology | 20/5 | 40/5 (prints 40%/20%) | 194 |
| Astrophysics | 30/5 | 35/5 | 194 |
| Biology | 30/5 | 40/5 | 194 |
| Botany | 25/5 | 40/5 | 194 |
| Chemistry | 30/5 | 50/5 | 194 |
| Chemistry - Analytical (printed Chemistry: Analytical) | 25/5 | 35/5 | 194 |
| Chemistry: Pharmaceutical | 30/5 | 40/5 | 194 |
| Mathematics: Basic | 45/5 | 72/3 | 194 |
| Mathematics: Advanced | 45/5 | 64/2 | 194 |
| Computer Operation | 40/5 | 60/3 | 194 |
| Computer Programming | 30/5 | 50/3 | 194 |
| Excavation | 40/5 | 30/5 | 194 |
| Firefighting | 30/5 | 40/5 | 194 |
| General Repair & Maintenance | 35/5 | 45/5 | 194 |
| History | 30/5 | 60/4 (prints 60%/40%) | 194 |
| Leather Working | 40/5 | 45/5 | 194 |
| Meditation | 0/0 | 30/5 | 194 |
| Philosophy | 30/5 | 40/5 | 194 |
| Helicopter (printed Aircraft: Helicopter) | 35/5 | 52/3 | 194 |
| Jet Aircraft (printed Aircraft: Jet) | 40/4 | 60/3 | 194 |
| Automobile | 60/2 | 60/3 | 194 |
| Bicycling | 44/4 | 60/3 | 194 |
| Truck | 40/4 | 56/4 | 194 |
| Boat: Ships (printed Boat: Ships/Seamanship) | 45/5 | 35/5 (prints 35%/20%) | 194 |
| Tracked & Construction Vehicles (printed Tracked Vehicles) | 40/4 | 54/4 | 194 |
| Preserve Food | 25/5 | 30/5 | 195 |

Language: Native Tongue and Literacy: Native Language are the two the
*Skills* section flags as possible catalog oddities; the catalog rows are left
as production holds them.

### Vehicle figures that differ from the held rows

The 16 machines of printed 125-126 the catalog already holds, all from
*Revised Heroes Unlimited* (p.221-223), read `--remote` 2026-12-22. **Ruled
2026-12-25 (Nate): keep the held rows and add Dead Reign's figures as notes.**
Each row's description now ends with the figures that differ
(`~860-dead-reign-held-vehicle-notes.sql`); no stored figure changed. A dash means the
S.D.C. or speed is the same. Where both books print only a different rounding
of the same mph in km, that is not listed. Costs are Dead Reign's low end.

| held row | A.R. held / printed | S.D.C. held / printed | speed held / printed | cost held / printed | page |
|---|---|---|---|---|---|
| Compact | 5 / 7 | - | - | $6,500 / $18,000 | 125 |
| Mid-Size | 6 / 8 | 350 / 360 | 110 / 120 mph | $9,500 / $19,000 | 125 |
| Full-Size Sedan | 7 / 8 | - | - | $15,000 / $24,000 | 125 |
| Luxury Sedan | 7 / 9 | - | - | $25,000 / $48,000 | 125 |
| Sports Car | 5 / 7 | 350 / 290 | - | $20,000 / $38,000 | 125 |
| Mini Van | 6 / 9 | - | - | $15,000 / $22,000 | 125 |
| Full-Size Van | 7 / 10 | - | - | $9,000 / $20,000 | 125 |
| Jeep (4 wheel drive) | 6 / 9 | - | - | $12,000 / $26,000 | 125 |
| Small Truck | 6 / 8 | - | - | $8,000 / $18,000 | 126 |
| 16ft Truck (U-Haul type) | 7 / 9 | - | - | $20,000 / $29,000 | 126 |
| 24ft Truck (U-Haul Type) | 8 / 10 | - | - | $50,000 / $45,000 | 126 |
| Semi-Truck (Cab only) | 10 / 12 | - | - | same | 126 |
| Single Engine | 4 / 7 | - | - | none held / $170,000 | 126 |
| Twin Engine | 5 / 8 | - | - | none held / $280,000 | 126 |
| Small Jet | 5 / 9 | - | - | none held / $450,000 | 126 |
| M-48A3 Patton II | 18 / 16 | - | - | $500,000 / "Millions" | 126 |

The list compared only A.R., main body S.D.C., speed and cost. Range and the
tank's locations were compared for the notes on 2026-12-25 and differ twice: the
semi's range (150 miles held, 400 printed) and the tank's treads (75 S.D.C. held,
200 each printed). Both are in the notes. Crew, weight and armament were not
compared.

### What remains

`node scripts/source-coverage.mjs --remote` (2026-12-20): `dead-reign` has
**no line** in the BY BOOK list because no row cited it before the skills
batch of 2026-12-21; the cache is present (`dead-reign (226)`).

```
BACKLOG       rows an importer created and nobody finished
  gear stubs            13   description still says STUB — created by class import
  skill stubs            6   created by an import and never given a base %, a bonus or a note
  spell stubs           58   level 0 and 0 P.P.E.
  psionic stubs          3   0 I.S.P.
  spell text missing     1   nothing for the codex to show
  psionic text missing   0   nothing for the codex to show
```

None of it belonged to this book, which had no rows on that date.

Follow-ups when the import closed (2026-12-25):

- The occupations of the `occupations-a` and `occupations-b` batches need the
  skill-filing correction the `occupations-c` ledger row names.
- The list of skill bases that differ, above, waits on a ruling. The vehicle
  list was ruled on 2026-12-25.
- `BOOK-INGEST-AUDIT.md` holds the app gaps the ledger rows cite.
