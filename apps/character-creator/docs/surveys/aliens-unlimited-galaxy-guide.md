# Aliens Unlimited Galaxy Guide — survey

**Status:** `imported` — the six races (printed 36, 50, 63, 71-72, 84-86, 107-109) and the three dinosaurs of Jerrick 7 (54-57) are in the repo (2026-12-23), with the Riathenor Warrior and the Heretshi (109-120, 2026-12-24) and the Dagotte, Kilm'aktro, Asteropids and Bontu (120-126, 2026-12-24) and the Gari-Goma, Gammorites, Gorgons and Void Whales (126-133, 2026-12-24), which completes the 19 stat blocks, and the eight spells (209, 224, 2026-12-24), and the skills (201-204, 2026-12-25: 25 new rows, 3 held ones given Heroes Unlimited bases), and the FAR, Krakyt, Mogomian and TGE gear (43-45, 50-52, 58-59, 78-81, 2026-12-25: 23 rows), and the TGE taser, Toke Tuul and TMC gear (83, 87, 95-100, 2026-12-25: 35 rows), and the organisation robots and vehicles (82-83, 86-87, 101-106, 2026-12-25: 5 rows), and the bionic and robot systems, the robotics kits and the Mass Market Humanoid Robot (137-141, 2026-12-25: 28 rows), and the genetic augmentations, precision and microjet weapons, rail guns and first five mini-missiles (144-149, 2026-12-26: 59 rows), and the gas mini-missiles, missile cases and launchers, computers, virtual reality gear and devices (149-153, 2026-12-26: 34 rows), which completes the equipment chapter, and the first seven standard spacecraft, Flitter to Barbarian (183-186, 2026-12-26: 7 rows), and the next six, Peon to Marauder (186-188, 2026-12-26: 6 rows), and the last seven, Gigantor to Metropolis (188-190, 2026-12-26: 7 rows), which completes the 20 spacecraft. What was left out is under *What was not imported*. Surveyed 2026-12-20; import complete (2026-12-26).

**Rows citing this book:** gear 178, vehicles 26, skills 25, skill_system_bases 3, spells 8, creatures 19

Slug `aliens-unlimited-galaxy-guide`. Cached from
`Aliens Unlimited - Galaxy Guide_text.pdf`, 226 PDF pages, **text layer**.
The copyright page (printed 2, cache p003) prints First Printing May 2001
and copyright 2001. Written by Wayne Breaux Jr., with additional text and
concepts by Kevin Siembieda and Bill Coffin (title page, printed 3, cache
p004, cache text only).

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## This book is written for Heroes Unlimited 2nd Edition

It belongs to the existing `heroes-unlimited` system, but like its sibling
`aliens-unlimited` it is not written for the Revised first edition the
catalog holds as `heroes-unlimited-core`:

- The copyright page (printed 2) and the warning page (printed 1) both call
  it a Heroes Unlimited 2nd Edition sourcebook.
- It cites HU2 pages throughout: 94 and 95 (printed 19-21, 36), 152 (63),
  190 (85), 207-208 (81), 234 (119) and 340-351 (78). The Revised core has
  238 printed pages.
- It cites Aliens Unlimited Revised by page as its companion: 103-121 (113),
  108 (35), 153 (64), 159 (107), 175-203 (78), 187 (36) and 190-191 (211).

Its races, monsters, gear, robots and vehicles are self-contained blocks,
as in `aliens-unlimited`. The creation tables, skill programs and the
spacecraft construction rules lean on HU2's own steps.

## Page offset

Registered in `scripts/books.json` in this PR: `page_offset: 1`,
`printed_pages: 224`. Printed folio F is cache `p<F+1>.txt` and
`read-columns.py <F+1>`.

- Checked off renders at printed 36, 110 and 224 (bottom strips of cache
  p037, p111, p225), and off the cache text: a bare folio line equal to the
  cache page minus one is on 207 of p002-p226. The other 18 carry no folio
  line (art pages, a welded folio, or a folio read as letters, such as Ill
  for 111). One constant offset; no exception region.
- `printed_pages` 224 is both the last folio and the last content page, and
  the manifest measured the same. Cache p001 is the cover, p007 (printed 6)
  is art with a bare folio, p226 the back cover.
- **Printed 224 is complete.** Its last entry, Sticky Feet (level 2), finishes
  above an illustration that closes the page, and the next PDF page is the back
  cover. The survey first said the page ended mid-spell; a render of it
  (2026-12-24) shows it does not.
- Welded pages (both columns in one block), content only: cache p052, p063,
  p074, p177, p195 (printed 51 Krakyt, 62 Pherridax, 73 Perola, 176
  spacecraft armor, 194 skill programs). Front matter p001-p004 and the back
  cover p226 are welded too.
- Glyph-corrupt pages: cache p085 (1) and p180 (1), printed 84 and 179.
  Read their numbers off a render.
- **Unlike the `aliens-unlimited` layer, dice are printed as dice** (3D6,
  1D4x10+33), not with the D as a 0. Letters in digit slots do still occur
  and the detector found none: `xIO` is x10 (printed 124), `Ill` is 111.
  Read every multiplier as the number it can only be.

## The book's authority tables

| page | table | states |
|---|---|---|
| 4-5 | Contents (cache p005-p006) | about 230 lines with start pages, from the Introduction (7) to Space Super Abilities and New Magic (219) |
| 5 | Quick Find (cache p006) | about 60 topic lines with pages; a second reading of the equipment and setting start pages |

The Contents is clean in the cache text (one name line then one page line),
with letter-for-digit faults on two lines (Ill for 111). Two disagree with
the pages: it gives Organization of the TMC as 80, between entries at 88 and
89 (88 or 89 is meant). The Mull race's name reads Mull Tiaii Fassinae in
the Contents and on its heading (108) but Mull Tiqii Lassmae in the
copyright page's trademark list; the spelling is not settled (*Not
verified*).

There is no index of races, spells or powers and no experience table. Start
pages are printed twice (Contents and Quick Find) for the equipment
chapters and once for everything else.

## Inventory

Counted by structure over all 226 cached pages, not by reading prose.
`Alignment` opens 18 stat blocks (one each on cache p037, 051, 055-057,
064, 073, 086, 109, 112, 121, 124, 125, 126, 128, 129, 131, 132); the
Heretshi block (cache p119) opens at `Attributes:`.

| section | printed pages | what is there |
|---|---|---|
| front matter | 1-6 | warning, copyright, credits, Contents and Quick Find, art |
| Introduction and the galactic setting | 7-16 | the Milky Way's quadrants (Les Iban, Liloqua, Ilta, Titrana), a galaxy map (10), travel within and beyond the galaxy |
| Landing on a planet | 17-18 | Planet-Fall skill modifiers (17), a secret-visits table and stealth landing modifiers (18) |
| Unearthly environments | 18-22 | environment types with their effect on characters (thermal, frozen, radiation, toxic, abrasive, aquatic and others) |
| Planetary magic | 21-23 | Planet Magic Levels table (22): multipliers to P.P.E. by world |
| Planetary settings | 23-27 | Steps 1-5: world classification, ground terrain, atmosphere, tech level, architecture, alien race (27) |
| Culture shock, time-line | 28-31 | prose and a galactic time-line |
| Worlds of Interest | 32-108 | one entry per world or race; race blocks for Bwadenn (36), Krakyt (50), Kaech Ne Tobru (63), Perola (72), Toke Tuul (85), Mull Tiaii Fassinae (108); three dinosaurs on Jerrick 7 (54-57); the FAR (37-45), TGE (72-84) and TMC (88-106) with their gear |
| Galactic Monsters | 109-133 | the Riathenor (109-124: Warrior, Heretshi, Dagotte, Kilm'aktro, with their own magic at 117); six other monsters (124-133) |
| Equipment | 133-152 | bionics (134-138), robotics (139-141), genetics (144-147), weapons, computers and devices (147-153) |
| Space Travel and spacecraft | 153-189 | travel, speed, damage and crash tables (153-166), construction with 96 priced options (167-182), 20 standard designs (183-190) |
| Alien Education and Skills | 190-208 | 16 skill programs (191-200), 35 skills (201-206), 2 spells (209), Lightning Rider (210) |
| Space Survival, zero gravity, space combat | 211-218 | rules prose and tables |
| Space Super Abilities and New Magic | 219-224 | 6 super abilities (219-223), 6 spells (224) |

### Race and creature stat blocks (19)

| block | printed | kind |
|---|---|---|
| Bwadenn | 36 | race; super beings use the HU2 random power category table |
| Krakyt | 50 | race; fixed super abilities (Multiple Limbs, resistance to heat and cold) and limited psionics |
| Velociraptor, Tyrannosaurus Rex, Plesiosaur | 54-57 | animal predators of Jerrick 7, with M.D.C. conversion notes |
| Kaech Ne Tobru | 63 | race; Mystic Study power category, with a Summon Ally Spirit natural ability statted at 63 |
| Perola | 72 | race; Magic power category with the Karmic Power major ability, peaceful spells only |
| Toke Tuul | 85 | race; latent psionics with a fixed starting set |
| Mull Tiaii Fassinae | 108 | race; Chameleon and Alter Metabolism as natural major abilities |
| Riathenor Warrior, Heretshi, Dagotte, Kilm'aktro | 111, 118, 120, 123 | monsters, P.P.E. vampires with hit points by level |
| Asteropids, Bontu, Gari-Goma, Gammorites, Gorgons, Void Whales | 124, 125, 127, 129, 130, 131 | monsters |

No named NPC carries a full stat block. The Gallery of Rogues (67-70) is
criminal types in prose.

### Organisation gear, robots and vehicles, printed 43-106 (67 rows)

Inventoried by a read of cache p044-p109; names with printed page, kind,
damage unit and whether a price is printed:

- **FAR** (43-45): laser rifle and pistol, four body armors (Half Suit,
  Light EBA, Standard Battle, Heavy Battle), Production Line Power Armor.
- **Krakyt** (50-52): the Kiktikti forearm blade and its energy version,
  light body armor plating.
- **Mogomian** (58-59): Robian Healing Elixir, Florasteel (a material that
  triples an item's price for a speed and dodge bonus).
- **Kisentite** (65): a rule converting Kisentite melee weapons to M.D.
- **TGE** (78-83): four armors (Light Security, Standard Security, Heavy
  Battle, Augmented Battle), the Targesspa XS-4 and winged XS-6 security
  power armor with three built-in weapons, the Class One Security Robot and
  its taser.
- **Toke Tuul** (86-87): Kisentite knife, the Robot Guard and its weapons
  package.
- **TMC** (95-106): 10 sidearms and rifles (laser, ion, particle beam,
  automatic, sonic stunner, stun club, strap gun, sniper laser, pulse laser,
  heavy ion, particle beam rifle), handcuffs in several kinds, two detectors
  and dampers, three radios and locators, helmet and four armors (Light,
  Standard, Heavy Battle, Heavy Assault), the Combat Support Power Armor
  with two weapons, the Robot Assault Trooper with four, the Comet Hovercycle
  and Armored Hover Car with their turrets and missiles.

Built-in weapons were counted as their own rows (unpriced). No spacecraft is
statted in this range: the TGE (83) and TMC (106) both defer to standard
designs.

### Printed 133-224

96 items, 20 standard spacecraft designs (183-190), 35 skills (201-206), 16 skill programs (191-200), 8 spells (209, 224), 6 super abilities (219-223), 0 psionic powers, 20 rules tables. Every damage figure in this range is S.D.C.

### Zero of these, and how that was checked

- **O.C.C.s and R.C.C.s: 0** in the Rifts sense: no `O.C.C. Skills`,
  `R.C.C. Skills` or `Attribute Requirement` line.
- **Experience tables: 0.** `Level of Experience` appears once (cache p131),
  inside a monster block.
- **Named NPC stat blocks: 0** (see above).
- **M.D.C. machines: 0** as `Model Type` blocks with `M.D.C. by Location`;
  the six `Model Type` hits (cache p081, 083, 087, 099, 101, 102) are S.D.C.
  robots and power armor that state an M.D.C. conversion.

## Rules it adds or changes

All of it is Heroes Unlimited 2nd Edition rules; none of it changes a rule
the catalog's creator applies today.

- **Alien races.** Six new playable races (36, 50, 63, 72, 85, 108), each
  with attribute dice, hit points, natural abilities and a power category
  fixed or limited by race, in the same shape as `aliens-unlimited`'s
  catalog. Kaech Ne Tobru learn spells in dreams and pay half P.P.E. for
  summoning (63); Perola lose their powers if they fight (72).
- **Planet creation tables** (23-27): five random steps from world type to
  dominant alien race, plus Planet Magic Levels (22) that multiply P.P.E. by
  world, and environment effects on characters (18-22).
- **Planet-fall** (17-18): skill modifiers for landing and stealth landing.
- **Bionics, robotics and genetic engineering** (134-147): back-street
  bionics side effects and a bionic insanity table pointing to HU2's
  insanity tables (135), repair rules, optional robot construction rules
  (142), limb and organ replacement and genetic weapons (144-147).
- **Spacecraft** (153-189): STL and FTL travel methods, speed and
  acceleration, FTL combat, a random damage chart (165) and crash table
  (166), construction in five steps with a secondhand malfunction table
  (167-181), standard designs (182-189).
- **Education** (190-200): 16 new scholastic skill programs for HU2's
  education step.
- **Space survival and zero gravity** (211-218): vacuum, suffocation and
  depressurization, breach and repair, zero-gravity combat penalties,
  passive and active sensors in ship combat.
- **New skills, spells and super abilities** (201-224), listed above.
- **Prices**: the TGE sells level 1 and 2 spells and runs a magic school
  (77); TMC prices are officer prices, three to five times that on the open
  market (95); TGE retail robots have less S.D.C. and cost less (82).

## Catalog diff

Run against **production** (`--remote`), 2026-12-20, names only, one run per
table as `node scripts/catalog-diff.mjs --remote --table T --entries T.json`.
The entries were built from the inventory above and are not in the repo.
The `aliens-unlimited` import has landed, so this diff already sees it.

| table | production rows | entries | matched | missing | after the hand-check |
|---|---|---|---|---|---|
| creatures | 1,175 | 19 | 1 | 18 | 19 real gaps; the match is the Rifts New West T-Rex |
| gear | 6,182 | 158 (62 organisation, 96 equipment) | 6 | 152 | 4 held under Rifts tags, 2 false alias matches, 154 to plan |
| vehicles | 1,080 | 25 (5 robots and vehicles, 20 spacecraft) | 0 | 25 | 25 real gaps |
| skills | 528 | 35 | 3 | 32 | 2 held under another name or tag, 1 false, 33 to plan |
| spells | 1,574 | 8 | 1 | 7 | the match is false; 8 to plan |
| super_abilities | 491 | 6 | 6 | 0 | all 6 held from Powers Unlimited Three |

**creatures.** Production holds **Riathenors** (Aliens Unlimited
p.170-172), one block, where this book gives four Riathenor types with
level-based hit points (111-124). Tyrannosaurus Rex matched New West
p.166-167, another block; Gorgons is near the Rifts Dyval demons, and
Krakyt the Rifts Krak: different creatures.

**gear.** Held by name under Rifts tags: Video Communicator (Rifts
Ultimate Edition), Sonar (Underseas p.191), Stinger (Atlantis p.110),
Bionic Jet Pack (Bionics Sourcebook p.87); figures not compared. Tail and
Tentacles matched other rows by alias, falsely. The 62 organisation rows
carry maker prefixes (FAR, TGE, TMC, Targesspa) no held row shares.

**skills.** Computer Hacking is held (Rifts Ultimate Edition p.320).
Spacecraft Mechanics is the held Space: Spacecraft Mechanics, already
tagged heroes-unlimited; this book prints 30% + 5%, `aliens-unlimited`
35%. Zero Gravity Combat: Elite to Fighter Combat: Elite is false.
Cyberjacking is held as a Rifts row; this book adds Military, Rogue and
Construction and Repair versions.

**spells.** Metamorphosis: Energy to Condition: Energy is a false alias
match; all 8 are new.

**super_abilities.** Five held from Powers Unlimited Three (p.13, 20, 47,
74, 99) and Superluminal Flight as Superluminal Flight (FTL).

## Extraction plan

Proposed, pending the rulings; one batch per PR:

1. Races and monsters: 19 creatures (36-133), two batches.
2. Spells and skills: 8 spells, about 33 skills (201-224).
3. Organisation gear: about 60 rows (43-106).
4. Equipment: about 90 rows (137-153), two batches.
5. Robots and vehicles: 5 rows (82-106).
6. Spacecraft: 20 standard designs (183-190).

Left, with reasons: the planet, travel and space-combat rules and their 20
tables (G.M. rules, no table holds them); the 96 construction options
(parts of a designed ship); the 16 skill programs (ruling 3); the 6 held
super abilities; Lightning Rider (210, no table).

## Rulings this import needs from Nate

1. Same line as `aliens-unlimited`? Recommended: the self-contained blocks
   only, not the HU2 creation and construction rules.
2. Four Riathenor types beside the held Riathenors row. Recommended: four
   new rows named by type; keep the held row.
3. Skill programs. Recommended: leave until HU2 education is modelled.
4. Skills held under a Rifts tag. Recommended: tag and base per system,
   as `aliens-unlimited` did.

## Rulings

Nate, 2026-12-20, all four taken as recommended above:

- **Same line as `aliens-unlimited`** (1): the self-contained blocks only; HU2's creation and construction rules are not imported.
- **Four Riathenor types become four new rows named by type** (2); the held Riathenors row stays.
- **Skill programs are left out** (3) until HU2 education is modelled.
- **Skills held under a Rifts tag are tagged for `heroes-unlimited` and given per-system bases** (4), not duplicated.

Taken on the recommendation, 2026-12-20: `aliens-unlimited`'s naming rule
carries over. A name production holds for a different item, or a bare weapon
type, takes its maker in front or `Galactic`. Not taken: bare names.

## Gaps filed

All four gaps this survey named are in `BOOK-INGEST-AUDIT.md`:

- HU2 skill programs (191-200): F256, filed 2026-12-26 with the last batch.
- Spacecraft built from priced parts (167-182): F257, filed the same day.
- Augmentations and precision weapons priced as a percentage (144-148): F176,
  with F160 for priced options. The rows are in, with the terms in `cost_note`.
- Playable races: F175, filed with `aliens-unlimited`.

The import filed two more, F213 (a rolled A.R. or Horror Factor) and F228 (a
skill taken once per type).

## What was not imported

- **HU2's creation and construction rules** (ruling 1): the planet creation
  steps and Planet Magic Levels (22-27), the back-street bionics tables, repair
  and optional robot construction (134-136, 141-143), and spacecraft built from
  priced parts (167-182). The 20 standard designs are in.
- **The 16 skill programs** (191-200, ruling 3).
- **Percentage prices as rules** (144-148): the items are rows, but nothing
  works out a price from the weapon it is bought for.
- **The held Riathenors row** (ruling 2) is kept as it was, beside the four new
  types.
- **Items held by name with the same figures**: the two bionic climbing systems
  (137-138) and the kisentite knife (86). The eight held skills are in *Held
  skills this book reprints*, and the six super abilities (219-223) are held
  from Powers Unlimited Three.
- **Rules no table holds**: Planet-Fall and environments (17-22), travel, damage
  and crash tables (153-166), Cyberjacking and Lightning Rider (205-210), space
  survival, zero gravity and space combat (211-218), and the Kisentite M.D.
  conversion (65).
- **Lore**: the setting, the time-line, the worlds and the Gallery of Rogues.

## Figures the book prints two ways

Facts for a later ruling; what was stored is named for each.

- **Velociraptor length** (54): 12-16 feet, converted as 3.6 to 4 m. 16 feet
  is 4.9 m, and 4.9 m is stored.
- **Kaech Ne Tobru spells per level** (63): new spells from second level come
  from levels 1-6 or 7-11, and spell levels 7-15 open at eighth level. Both
  limits are stored as printed, in `creatures.magic`.
- **Tyrannosaurus Rex claw** (55): the block's Weapons line adds the P.S.
  damage bonus to every claw attack, while the claw's own line prints 3D6 as
  the typical figure. 3D6 is stored and the note carries the rule.
- **Tyrannosaurus Rex** against the held Rifts New West row of that name: 400
  plus 1D4x100 M.D.C. and P.S. 50+2D6 there, 3D6x10+220 S.D.C. and P.S.
  30+4D6 here. Two blocks, so this one is `Tyrannosaurus Rex (Jerrick 7)`
  and the held row is untouched.
- **Mull Tiaii Fassinae height** (108): 6 feet plus 4D6 inches, glossed as six
  and a half to eight feet. The dice start at 6 ft 4 in; the dice are stored.
- **Mull Tiaii Fassinae sight** (108-109): the description has them see in
  complete darkness, the natural ability gives nightvision to 600 feet. The
  ability is stored.
- **Kreegor** (109) is this book's spelling of Phase World's Kreeghor; the
  row says Kreeghor.
- **Heretshi self teleport** (119): listed among the first-level spells and
  again as gained at tenth level. Both are stored, in `creatures.magic`.
- **Heretshi Detect Concealment** (119): printed 10% without the plus sign
  its neighbours carry; +10% is stored.
- **Heretshi alignment** (119): the block prints no alignment line; the
  Riathenor line on 111 is stored.
- **Heretshi energy weapons** (120): the same as the Warrior's, but growing
  from the front shoulders, occasionally the haunches or head. The Heat
  Blaster's shoulder range (117) is stored; its 1200 feet forearm range is
  the Warrior's only.
- **Dagotte skill bonuses** (120, 122): Detect Concealment is printed (10%)
  and the Rogue picks (+5), each without the other's sign. +10% and +5% are
  stored.
- **Dagotte energy payloads**: the limited ones are printed as double the
  Warrior's, not as numbers. 48 (Plasma Launcher) and 40 (Lightning Thrower)
  are stored.
- **Kilm'aktro blades** (123): printed as one extra die each over the
  Warrior's, not as figures. Read as one more die of the same size, so 4D4 is
  stored as 5D4, 6D6 as 7D6 and 1D4x10+6 as 2D4x10+6.
- **Bontu A.R. and Horror Factor** (125-126): dice, 2D4+7 and 1D6+6. The low
  ends, 9 and 7, are stored with the dice in `pools_note`
  (`BOOK-INGEST-AUDIT` F213).
- **Gari-Goma electric shock** (127): the Weapons line prints 1D4 or 1D6
  without saying when each applies. 1D4 is stored with the 1D6 in the note.
- **Gorgons** (129-130): each pint lost is 10% or 12% of the victim's hit
  points; the range is stored. The four typical alignments add up to 95%.
- **Gorgons** against the held Palladium Fantasy and Dyval rows of that name:
  different creatures, so this one's slug is `gorgons-galaxy-guide` and the
  held rows are untouched.
- **Void Whales length** (131-132): the text puts a typical adult at 400 to
  500 feet, the block at 1D4x100 feet. The block is stored.
- **Void Whales ages** (131-132): the attributes and size are printed for
  Juvenile, Mature Adult and Elder, the S.D.C. for Young, Young Adult and
  Elder. The Young Adult figure is stored as the mature adult's.
- **Void Whales attacks** (132-133): the damages are a juvenile's, doubled for
  an adult and tripled for an elder. The doubled figures are stored.
- **Area Gravity Field** (224): the Range line prints a 30 foot radius, the text
  a 30 foot diameter. Both are kept in the row.
- **Targesspa XS-4 main body** (80): the S.D.C. by location prints 275, the
  M.D.C. note says to turn S.D.C. into M.D.C. point for point and gives the
  main body as 250. 275 is stored, on the XS-4 and on the XS-6 that shares it.
- **TMC Signal Locator range** (98): 2 miles, glossed as 3.2 m. Read as a
  misprint for km; 3.2 km is stored.
- **TMC Precision (Sniper) Laser Rifle** (96): the payload counts double shots,
  the rate of fire allows single shots only. Both are stored as printed.
- **TMC electronic locking handcuffs** (96-97): one price for the light (60
  S.D.C.) and heavy or giant (200) models. `sdc` is NULL and the description
  has both.
- **TGE Class One Security Robot main body** (82-83): the S.D.C. by location
  prints 215, the M.D.C. note says to turn S.D.C. into M.D.C. point for point
  and gives the main body as 175. 215 is stored.
- **TMC Robot Assault Trooper heavy laser rifle** (101-102): named in the
  block with no figures and a pointer to the TMC weapons section (95-97),
  which lists no weapon of that name. The weapon entry has NULL figures.
- **TMC Armored Hover Car depth** (104-106): 800 feet, glossed as 224 m; the
  hovercycle's 800 feet is 244 m. The feet are stored, with the printed metres.
- **TMC Armored Hover Car thrusters** (104-106): six are listed, but the
  effects of losing them are printed for three, as on the hovercycle. Both are
  in the location's note.
- **Bionic zero-gravity maneuvering system** (137-138): 95,000 credits on the
  cyborg's own power, the weakest version, but 75,000 for super-solar. The
  robot version (140) runs 40,000, 75,000 and 350,000 in order. 75,000 is
  stored as the low end, with all three in `cost_note`.
- **Kirlios Throwing Circle damage** (148): 4D8, or 5D6 as an alternative.
  Both are in `damage`.
- **Kirlios warlord's circle** (148): nearly a million credits spent in one
  sentence, 800,000 in the same note. 800,000 is in the description.
- **Galactic Light Rail Gun (Humanoid)** (149): 6D6 per round, with 3D6 M.D.
  for a burst in Rifts. The S.D.C. figure is stored, with the other beside it.
- **Genetic Wings** (146): no price printed. `cost` is NULL.
- **Close Quarters Personal Gravity System range** (152): 100 feet, glossed as
  305 m; 100 feet is 30.5 m. The feet are stored, with the printed metres.
- **VR accessories and a Cyberjack** (151): "they are not cumulative" follows a
  sentence on bionic implants that duplicate the gear. It is stored as a limit
  on the implants; it can also be read as a limit on the worn gear.
- **Medium armor on spacecraft** (176, 184-186): the armor table gives A.R.
  13, the Insurgent, Cavalier, Dragon and Barbarian entries A.R. 14. The
  entry's 14 is stored for the ship, the table's 13 for its turrets.
- **Dragon and Barbarian S.D.C.** (185-186): the totals, 3,000 and 4,000, do
  not say whether they include the medium armor (1,500 and 2,000), as the
  other entries do. The printed totals are stored, read as including it.
- **Battleship armor on spacecraft** (176, 187-188): the armor table gives
  A.R. 16, the Gladiator and Marauder entries A.R. 17. The entry's 17 is
  stored for the ship, the entry's own 16 for its turrets.
- **Battleship armor's penalty** (176, 187-188): on a ship that is not a
  battleship it gives -2 to dodge and 10% less speed. The two destroyers'
  entries do not say whether their speed already counts it. The printed FTL
  factors are stored, with the rule in `description`.
- **Peon's drive** (158, 186): the drive rules call for a second drive beside a
  Microwave Sail to reach light speed; the entry prints Factor 10 and lists no
  second drive. The printed factor is stored.
- **Marauder's turrets** (188): 17 armored turrets are printed against 34
  weapons; the Gladiator's 32 match its 32. Both are stored as printed.
- **Battleship armor on the last four** (176, 188-190): the Gigantor, Leviathan,
  Eviscerator and Metropolis print A.R. 17 too, against the table's 16. The
  entry's 17 is stored for the craft, the entry's own 16 for the turrets.
- **Spike's heavy armor** (176, 189): the armor table gives A.R. 15, the entry
  A.R. 16. The entry's 16 is stored.
- **Gigantor and Spike S.D.C.** (188-189): the totals, 180,000 and 2,500, do not
  say whether they include the armor (80,000 and 2,000), as the other entries
  do. The printed totals are stored, read as including it.
- **Eviscerator's turrets** (189): 152 armored turrets are printed against 26
  weapons; the Leviathan's 152 match its 152. Both are stored as printed.
- **Metropolis diameter** (190): 100,000 feet, glossed as 18.9 miles or 30.2 km;
  100,000 feet is 30.5 km. The three are stored as printed.
- **Metropolis crew** (190): a crew of 1,000 against 525,000 crew quarters. Both
  are stored as printed, and `passengers` is NULL because no figure is given.

## Held bionics this book reprints

Read `--remote`, 2026-12-25; the held rows are Rifts, from the Bionics
Sourcebook, and none was changed. Facts for a later ruling.

| this book | printed | held row | what was done |
|---|---|---|---|
| Bionic Climbing System, chemical and mechanical | 137-138 | the two rows of that name (p.86), 125,000 and 75,000, same prices and bonuses | not added |
| Bionic Jet Pack: 250,000 / 375,000 / 600,000, 75 mph to Mach 1, +3 to dodge | 137 | Bionic Jet Pack (p.87): 250,000 / 450,000 / 1.2 million, 200 mph, +1 to dodge | new row, Galactic Bionic Jet Pack |
| Data Plug, or headjack: 14,000 | 138 | Advanced Bionic Headjack (p.85): 24,000, with a conventional one at 8,400 | new row, Data Plug (Headjack) |
| Built-in hacking computer: 650,000 to 800,000 | 138 | Hacking Computer (p.87): 195,000 | new row, Built-in Hacking Computer |

The held climbing systems stay tagged `rifts` only.

The genetic augmentations (144-147) meet held names too: Sonar, Stinger,
Prehensile Tail, Spike: Tail and Tentacles are Rifts bionics and
bio-wizardry at other prices. They are other items, so this book's rows carry
`Genetic` in front, and its rail guns, their rounds and its mini-missiles
`Galactic`.

The computers and devices (151-153) meet two, read `--remote` 2026-12-26:
Hacking Computer (Bionics Sourcebook) and Video Communicator (Rifts Ultimate
Edition) are other items at other prices, so this book's carry `Galactic`.

## Held skills this book reprints

The book lists 33 different skills (201-204; 205-208 are Cyberjacking rules
and Computer Hacking). 25 were gaps. The other eight are held (`--remote`,
2026-12-25); this book's figures were read off renders.

| this book | printed | held row | held figure | what was done |
|---|---|---|---|---|
| Cyberjacking | 25% + 5% | Cyberjacking | 50% + 3% (Rifts) | `heroes-unlimited` tag and base |
| Cybernetics M.D. | 60/50% + 5% | M.D. in Cybernetics | 40% + 5% (Rifts) | `heroes-unlimited` tag and base, 60 |
| Lore: Alien | 30% + 5% | Lore: Galactic/Alien | 25% + 5% (Rifts) | `heroes-unlimited` tag and base |
| Languages | not compared | Language: Other | 55% + 5% (Heroes Unlimited base) | untouched |
| Navigation: Space | 40% + 5% | Navigation: Stellar | 60% + 5% (Heroes Unlimited base) | untouched |
| Spacecraft Mechanics | 30% + 5% | Space: Spacecraft Mechanics | 35% + 5% | untouched |
| Military Spacecraft: Medium | 50% + 4% | Medium Class Military Vessels | 35% + 5% | untouched |
| Military Spacecraft: Large | 40% + 4% | Large Military Vessels | 25% + 5% | untouched |

The four untouched rows whose figures differ are facts for a later ruling;
production wins until then. Computer Hacking (205-208) is held at 15% + 5%
and already tagged `heroes-unlimited`.

## Not verified

- The Mull race's spelling (the row uses its heading's, printed 108); the
  skill counts of two programs.
- No figure of a held row was compared, the skills above excepted; names only.
- Equipment names come from the cache text, not renders.
- `source-coverage.mjs --remote` was not run by the survey: no row cited the
  book then.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-20 | `pal/docs/aliens-unlimited-galaxy-guide-survey` | `aliens-unlimited-galaxy-guide` registered in `books.json`; survey written. Nothing imported. |
| 2026-12-23 | `pal/data/aliens-unlimited-galaxy-guide-races-a` | `~782-aliens-unlimited-galaxy-guide-races-a.sql`: 6 `creatures` rows and 16 `stat_attacks`, `heroes-unlimited`, S.D.C., read off renders of printed 36, 50, 51, 54-57 and 63: Bwadenn, Krakyt and Kaech Ne Tobru (`playable` 1, `category` `alien`), Velociraptor, Tyrannosaurus Rex (Jerrick 7) and Plesiosaur (`category` `animal`). M.D.C. conversions are in `pools_note`; Summon Ally Spirit is prose in `natural_abilities`; race gear is prose in `description`. No new gap: the playable races are `BOOK-INGEST-AUDIT` F175 and the pools that grow by level are F169. Applied `--remote` before the merge. |
| 2026-12-23 | `pal/data/aliens-unlimited-galaxy-guide-races-b` | `~809-aliens-unlimited-galaxy-guide-races-b.sql`: 3 `creatures` rows, `heroes-unlimited`, S.D.C., `playable` 1, `category` `alien`, no `stat_attacks`: Perola, Toke Tuul and Mull Tiaii Fassinae, stat blocks read off renders of printed 71, 72, 85, 86, 108 and 109, which takes the book to 9 rows. Pools that grow by level are stored at first level with the rule in `pools_note`; race gear is prose in `description`, and the kisentite knife and the Tully Guard robot (86-87) wait for the gear batches. No new gap: `BOOK-INGEST-AUDIT` F175 and F169 cover them. Applied `--remote` before the merge. |
| 2026-12-24 | `pal/data/aliens-unlimited-galaxy-guide-riath-a` | `~810-aliens-unlimited-galaxy-guide-riath-a.sql`: 2 `creatures` rows and 41 `stat_attacks`, `heroes-unlimited`, S.D.C., `playable` 0, `category` `alien`: Riathenor Warrior (18 attacks) and Heretshi (23), stat blocks, weapons and spells read off renders of printed 111, 112 and 115-120, which takes the book to 11 rows. The held Riathenors row is unchanged. Hit points and A.R. are stored at first level with the rule in `pools_note`. A second reader's one correction, the Heretshi weapon mounts, is in. No new gap: `BOOK-INGEST-AUDIT` F169 covers the pools that grow. Applied `--remote` before the merge. |
| 2026-12-24 | `pal/data/aliens-unlimited-galaxy-guide-riath-b` | `~816-aliens-unlimited-galaxy-guide-riath-b.sql`: 4 `creatures` rows and 42 `stat_attacks`, `heroes-unlimited`, S.D.C., `playable` 0: Dagotte (20 attacks) and Kilm'aktro (18), `category` `alien`; Asteropids (4), `monster`; Bontu (none printed), `animal`. Read off renders of printed 120 and 122-126 (121 is art), which takes the book to 15 rows and completes the four Riathenor types; the held Riathenors row is unchanged. Hit points and A.R. that grow by level are stored at first level with the rule in `pools_note` (`BOOK-INGEST-AUDIT` F169). New gap: F213, a rolled A.R. or Horror Factor. Applied `--remote` before the merge. |
| 2026-12-24 | `pal/data/aliens-unlimited-galaxy-guide-monsters` | `~827-aliens-unlimited-galaxy-guide-monsters.sql`: 4 `creatures` rows and 12 `stat_attacks`, `heroes-unlimited`, S.D.C., `playable` 0: Gari-Goma (2 attacks, `entity`), Gammorites (none printed, `alien`), Gorgons (4, `alien`) and Void Whales (6, `monster`). Read off renders of printed 126-133, which takes the book to 19 rows and completes its race and creature stat blocks. The Void Whales are one row, the mature adult, with the juvenile and elder figures in `pools_note`. Hit points that grow by level are stored at first level with the rule in `pools_note`. No new gap: `BOOK-INGEST-AUDIT` F169 covers the pools that grow. Applied `--remote` before the merge. |
| 2026-12-24 | `pal/data/aliens-unlimited-galaxy-guide-spells` | `~842-aliens-unlimited-galaxy-guide-spells.sql`: 8 `spells` rows, `heroes-unlimited`: Machine Empathy and Metamorphosis: Energy (printed 209), Area Gravity Field, Atmosphere Bubble, Personal Gravity Field, Protection from Radiation, Protection from Space and Sticky Feet (printed 224), read off renders. `same_spell_as` and `tradition` are NULL on all eight. Completes the book's spells. Sticky Feet is whole on the page, so it carries no cut-off note. No new gap. Applied `--remote` before the merge. |
| 2026-12-25 | `pal/data/aliens-unlimited-galaxy-guide-skills` | `~855-aliens-unlimited-galaxy-guide-skills.sql`: 25 `skills` rows, `heroes-unlimited` (printed 201-204), and `~856-aliens-unlimited-galaxy-guide-skill-bases.sql`: 3 `skill_system_bases` rows and the `heroes-unlimited` tag on Cyberjacking, M.D. in Cybernetics and Lore: Galactic/Alien. Figures read off renders. 25 new rows, not the 33 planned: eight are held (*Held skills this book reprints*). Bonuses that hold only in one situation are `level_bonuses` entries with `applies_when`; the +10 S.D.C. and the weightless Spd are in `note`. New gap: `BOOK-INGEST-AUDIT` F228, a skill taken once per type. Completes the book's skills. Applied `--remote` before the merge. |
| 2026-12-25 | `pal/data/aliens-unlimited-galaxy-guide-org-gear-a` | `~868-aliens-unlimited-galaxy-guide-org-gear-a.sql`: 23 `gear` rows, `heroes-unlimited`, S.D.C., read off renders: 7 FAR (printed 43-45), 5 Krakyt (50-52), 2 Mogomian (58-59: Florasteel, and the Robian elixir under its printed name, Mogane Healer) and 9 TGE (78-81), which are four armors, the two Targesspa suits and their three built-in weapons. Two are beyond the inventory above: the Krakyt wing pack and environmental battle armor. Where the book prints a range the low end is stored and the range is in `cost_note` or `description`. The TGE Class One robot and its taser (82-83) wait for the later batches. No new gap: `BOOK-INGEST-AUDIT` F160 (priced options), F161 (mobility penalties), F168 (bonuses a worn suit gives) and F171 (S.D.C. by location) cover the prose. Applied `--remote` before the merge. |
| 2026-12-25 | `pal/data/aliens-unlimited-galaxy-guide-org-gear-b` | `~888-aliens-unlimited-galaxy-guide-org-gear-b.sql`: 35 `gear` rows, `heroes-unlimited`, S.D.C., read off renders of printed 83, 87 and 95-100, which takes the book to 58: the TGE Class One robot's taser, 4 built-in weapons of the Toke Tuul robot (Tully Guard) and 30 TMC rows (11 hand weapons, 5 handcuffs, 6 devices, the helmet, 5 suits and the power armor's 2 built-in weapons). `cost` is the TMC officer price with the open market multiple in `cost_note`; the Particle Beam Rifle, which is not for purchase, has its black market price, and the Heavy Assault Armor and power armor their full price. The kisentite knife (86) is not added: production holds it as Kisentite Knives (Aliens Unlimited p.175), same 2D6. The three robots, the Robot Assault Trooper's weapons and the two vehicles (82-106) wait for the later batches. No new gap: `BOOK-INGEST-AUDIT` F160, F161, F168 and F171 cover the prose. Applied `--remote` before the merge. |
| 2026-12-25 | `pal/data/aliens-unlimited-galaxy-guide-org-robots` | `~895-aliens-unlimited-galaxy-guide-org-robots.sql`: 5 `vehicles` rows with 27 `vehicle_locations` and 17 `vehicle_weapons`, `heroes-unlimited`, S.D.C., read off renders of printed 82-83, 86-87 and 101-106 (the hover car's block ends on 106): the TGE Class One Security Robot, the Toke Tuul Robot Guard and the TMC Robot Assault Trooper (class `drone`, as ruled for `aliens-unlimited`), and the TMC Comet Hovercycle and Armored Hover Car. Completes the organisation chapters' machines; the 20 spacecraft wait for their batch. No new gap: `BOOK-INGEST-AUDIT` F173 (a robot's attributes, attacks and bonuses), F188 (handling bonuses) and F160 (priced options) cover the prose. Applied `--remote` before the merge. |
| 2026-12-25 | `pal/data/aliens-unlimited-galaxy-guide-bionics` | `~903-aliens-unlimited-galaxy-guide-bionics.sql`: 27 `gear` rows, `heroes-unlimited`, S.D.C., read off renders of printed 137-141, which takes the book to 85: 12 bionic systems (`cybernetics`: wings, jet pack, hover jets, zero-gravity system, headjack hardware and filters, hacking computer), 10 robot systems and the transfer case among them, and 5 robotics kits and computers. `~901-aliens-unlimited-galaxy-guide-market-robot.sql`: 1 `vehicles` row with 1 `vehicle_locations`, the Mass Market Humanoid Robot (139, class `drone`), which takes the book to 6. The two climbing systems are held and not repeated (*Held bionics this book reprints*). Implant surgery at a further 10% of the parts cost is printed on 134. A second reader agreed every figure on 137-141. The back-street bionics tables, repair rules and optional robot construction rules (134-136, 141-143) are not imported. No new gap: `BOOK-INGEST-AUDIT` F160 (priced options), F168 (bonuses an item gives) and F173 (a robot's attributes and attacks) cover the prose. Applied `--remote` before the merge. |
| 2026-12-26 | `pal/data/aliens-unlimited-galaxy-guide-genetics` | `~907-aliens-unlimited-galaxy-guide-genetics.sql`: 59 `gear` rows, `heroes-unlimited`, S.D.C., read off renders of printed 144-149, which takes the book to 144: 43 genetic augmentations (`cybernetics`) and 16 `weapon` rows, which are three precision upgrades, the microjet upgrade, the Kirlios Throwing Circle, two rail gun rounds, four rail guns and five mini-missiles. One row per grade where the grade changes the dice, the A.R. or the S.D.C.; S.D.C. printed as dice is in `description`. The precision and microjet upgrades are priced against the weapon, so `cost` is NULL and `cost_note` has the terms. The other mini-missiles, their cases and launchers (150) wait for the next batch. No new gap: `BOOK-INGEST-AUDIT` F176 (a weapon upgrade priced against its weapon), F160 (priced options) and F168 (bonuses an item gives) cover the prose. Applied `--remote` before the merge. |
| 2026-12-26 | `pal/data/aliens-unlimited-galaxy-guide-computers` | `~911-aliens-unlimited-galaxy-guide-computers.sql`: 34 `gear` rows, `heroes-unlimited`, S.D.C., read off renders of printed 150-153, which takes the book to 178: two gas mini-missiles, five missile cases, four launchers, the satellite uplink and the Reality Enforcing System, five pieces of virtual reality gear, four VR filters, the hacking computer, and 11 miscellaneous rows (network access, climbing gloves and boots, gravity systems, reference library, communicator, quiet boots). An item priced by grade or option is one row at the low price with the rest in `cost_note`; the VR filters are four rows because A.R. and S.D.C. change. A second reader's one correction, the VR gear and a Cyberjack's bonuses, is in. Completes the equipment chapter. No new gap: `BOOK-INGEST-AUDIT` F160 (priced options) and F168 (bonuses an item gives) cover the prose. Applied `--remote` before the merge. |
| 2026-12-26 | `pal/data/aliens-unlimited-galaxy-guide-ships-a` | `~927-aliens-unlimited-galaxy-guide-ships-a.sql`: 7 `vehicles` rows of class `ship` with 3 `vehicle_locations` and 12 `vehicle_weapons`, `heroes-unlimited`, S.D.C., read off renders of printed 183-186, which takes the book to 13 vehicles: the Flitter and Atlantis shuttles, the Insurgent attack shuttle, and the Warshrike, Cavalier, Dragon and Barbarian interceptors. Space speed is in `speed_air`, as `~684` stores it. Weapon damage and range are the book's ratings for one weapon (174-175), not multiplied for a fire-linked group; missile damage is NULL because it varies with the missile. A cost range stores its low end. The Barbarian's pinpoint shields (177) were read off the text layer only. The next batch starts at the Peon (186). No new gap: `BOOK-INGEST-AUDIT` F177 (a turret's own A.R.) and F188 (handling bonuses) cover the prose. Applied `--remote` before the merge. |
| 2026-12-26 | `pal/data/aliens-unlimited-galaxy-guide-ships-b` | `~929-aliens-unlimited-galaxy-guide-ships-b.sql`: 6 `vehicles` rows of class `ship` with 4 `vehicle_locations` and 9 `vehicle_weapons`, `heroes-unlimited`, S.D.C., read off renders of printed 186-188, which takes the book to 19 vehicles: the Peon, Roundabout and Samson cargo transports, the Xanadu liner, and the Gladiator and Marauder destroyers. Stored as `~927` stores its seven: space speed in `speed_air`, weapon damage and range for one weapon or battery (174-175), missile damage NULL, the low end of a cost range. The next batch starts at the Gigantor (188). No new gap: `BOOK-INGEST-AUDIT` F177 (a turret's own A.R.) and F188 (handling bonuses) cover the prose. Applied `--remote` before the merge. |
| 2026-12-26 | `pal/data/aliens-unlimited-galaxy-guide-ships-c` | `~930-aliens-unlimited-galaxy-guide-ships-c.sql`: 7 `vehicles` rows with 6 `vehicle_locations` and 19 `vehicle_weapons`, `heroes-unlimited`, S.D.C., read off renders of printed 188-190, which takes the book to 26 vehicles: the Gigantor destroyer, the Leviathan and Eviscerator battleships and the Horde deployer (class `ship`), and the Spike satellite and the Outland and Metropolis stations (class `other`, as the held Tangent station is). Stored as `~927` and `~929` store theirs. The drive bonuses cited to 156 were read off the cache text only. Completes the 20 spacecraft and the import. New gaps, both the survey's own: `BOOK-INGEST-AUDIT` F256 (HU2 skill programs) and F257 (a spacecraft built from priced parts); F177 (a turret's own A.R.) and F188 (handling bonuses) cover the prose. Applied `--remote` before the merge. |
