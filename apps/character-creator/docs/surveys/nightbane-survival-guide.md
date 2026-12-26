# Nightbane Survival Guide — survey

**Status:** `imported` — its 42 skills (printed 54-60): 3 new rows and 39 held rows tagged `nightbane`, four with this book's own figures; all 12 education packages (printed 60-65); all 28 Morphus tables (printed 70-101), though the generator cannot start on New Appearance yet (F237); all 22 Talents (7 common, 15 Elite, printed 101-107); and the 5 NPC stat blocks (printed 137-140, 145-147, 156-158). What was left out on purpose is under *What was not imported*. A sourcebook for the existing `nightbane` system, surveyed 2026-12-20. (2026-12-26)

**Rows citing this book:** classes 12, skills 3, skill_system_bases 4, talents 22, morphus_characteristics 280, notable_npcs 5

**MOS:** nb-package-associates 5 choose 1, nb-package-bachelors 6 choose 1, nb-package-light-laborer 5 choose 1, nb-package-heavy-laborer 4 choose 1

Slug `nightbane-survival-guide`. Cached 2026-12-20 from
`Nightbane - Sourcebook 1 - Survival Guide.pdf`, 162 PDF pages, **text layer**.
Copyright 2009, first printing July 2009. The copyright line calls it World
Book 5 and the credits page World Book Five (printed 2-3); the PDF's file name
says Sourcebook 1, the book never does. Written by Irvin Jackson and Mark
Oberle, additional text by Kevin Siembieda; the Morphus tables are credited to
Siembieda, drawing on Rifter articles.

*Facts about this book, not prose from it — see `book-survey` §7. Keep this
line.*

## Page offset

`page_offset: 1` (from `scripts/books.json`) — cache file page = printed folio
+ 1, so printed folio F is `p<F+1>.txt` and `read-columns.py <F+1>`. Verified by
folio off the cache text from cache p010 (9) to p160 (159); one region, no
exceptions. The trailing numbers on the contents pages (cache p005-p006) are
contents entries, not folios. Cache p147 (printed 146) is a full-page
illustration with no text; cache p161 is a Rifter subscription ad; cache p162
is the blank back cover.

Cache health: welded_pages cache p003 and p121 (printed 2, the copyright page,
and 120, faction options), both read whole; corrupt_pages none; substituted
digits on 28 pages, densest at printed 83 (9 substitutions), all in the
Morphus section (`lD6` is 1D6). The text layer scrambles column order on most
Morphus and Talent pages: use `read-columns.py`, and render the page when a
cost could belong to either of two Talents (printed 102, 104 and 106 were
rendered for this survey). The text layer drops Gorgon's Touch from the Elite
Talent list on printed 103; the rendered page has it. The 36-40 education
heading is cut off in the text layer after its first words; the rest is
inferred from the package text.

## The book's authority tables

| page | table | states |
|---|---|---|
| 5 | *Quick Find* | an alphabetical index of sections with pages |
| 71-72 | Morphus table index | each new Morphus table and its page |

**There are no experience tables in this book**, and no classes that would
need one. Nothing is printed twice, so every value is a single transcription.

## Inventory

Counted by structure over all 162 cached pages.

| section | printed | what is there |
|---|---|---|
| Fiction and setting; espionage tradecraft | 6-20 | prose; tradecraft methods (13-16) |
| Allies & Contacts | 21-24 | contact rules: thirteen motives, three level tiers, examples |
| Theories of origin, by faction | 24-31 | prose |
| Quest for Truth, origin subplots | 32-44 | eight adventure-hook artifacts and places |
| The Becoming; young and older Nightbane | 45-49 | prose |
| Transformation rules | 49-50 | optional M.E. save to keep the Facade under stress |
| Random character detail tables (optional) | 50-54 | 12 tables (sex, age, witnesses, alignment, height, birth order, aptitude bonuses, disposition and others) |
| New skills | 54-60 | 42 skill descriptions in 9 categories |
| Education table | 60-65 | 12 percentile skill packages for the Nightbane R.C.C. |
| Psychology; optional insanity table | 65-67 | one insanity table with Phobia (20) and Obsession (20) sub-tables |
| Anatomy of a Morphus; bonus caps | 68-70 | rules |
| Morphus tables | 70-101 | 28 tables and sub-tables, 252 rows; a 37-option Gimmick Toy Switches pick-list (83-84) |
| New Talents | 101-107 | 7 common + 15 Elite = 22 |
| Nightbane factions | 108-115 | prose on seven factions |
| Creating NPC factions | 115-124 | point-buy: 6 size templates, 14 feature categories, about 89 priced options |
| Sample factions | 125-127 | four factions built with the system |
| Nightbane Arbitration | 128-130 | Arbiter rank ladder, 9 levels |
| A Dangerous Life; anti-Nightbane operations | 130-137 | prose; named tactics |
| NPCs | 137-140 | Balashi, Victor DuBois |
| Dark Adventures (two-part scenario) | 142-157 | adventure with four stat blocks |
| Ads | 158-160 | |

Totals: 0 classes, 22 Talents, 28 Morphus tables (252 rows), 42 skills, 12
education packages, 1 spell (inside an NPC block), 0 psionic powers, 1
creature, 5 NPC stat blocks (6 names), 9 gear items, 0 vehicles.

### Zero of these, and how that was checked

- **Classes:** `Attribute Requirement` 0 hits; `experience table` 0 hits;
  `O.C.C. Skills` only in NPC blocks (139, 140, 157). The `R.C.C.` hits are the
  education packages, Morphus text and NPC blocks.
- **Spells:** `Spell Level` / `Level N Spell` 0 hits; `Range:` and `Duration:`
  hit only Talents (102-107) and W.P. Shotgun (60). Machinemerge (level 9, 200
  P.P.E., 157) is described in one sentence inside Doctor Heron's block, not as
  a spell entry.
- **Psionic powers:** `I.S.P.` in 5 files, every one an NPC block or the
  copyright page.
- **Vehicles:** `Crew:` 1 hit, a faction size.
- **Prices:** `$` followed by a digit on 13 pages, none an item price.

## Rules it adds or changes

Paraphrased, with the printed page:

- **New Appearance and Nightbane Characteristics tables replace the core
  ones** (70-71, replacing core printed 92). Every other new table extends the
  generator.
- **Numbered sequels.** Alien Shape II, Biomechanical III, Mineral II (Table I
  is in *Nightlands* printed 142), Stigmata III, Unusual Facial Features II and
  Unnatural Appendages & Limbs (the book's own note calls it Unnatural Limbs
  II). The player or G.M. may pick among numbered variants; the Aquatic tables
  may stand in for Animal Form (69).
- **Morphus bonus caps** (69-70): an attribute bonus total above +6 is halved,
  rounded up, Spd excepted; combat and Horror Factor bonuses are halved,
  rounded down; S.D.C. above 180 is cut to the greater of 180 or half.
- **Transformation under stress** (49-50): an optional M.E. save keeps the
  Facade, with stepped penalties; the same check governs changing back.
- **Education packages** (60-65): an optional replacement for the core Basic
  Nightbane Skill Package (core printed 89); each sets R.C.C. skills, related
  picks and secondary picks.
- **Undercover Ops replaces Fieldcraft** (55).
- **Talents:** visuals vary by Nightbane, mechanics do not (101). Most Elite
  Talents require a Morphus trait from a named table.
- **Contacts** (21-24), **faction point-buy** (115-124), **Arbiter levels**
  (129-130), optional insanity (65-67) and character-detail tables (50-54):
  G.M. systems, nothing a catalog row carries.

## Catalog diff

Run against **production** (`--remote`) on 2026-12-20 with
`node scripts/catalog-diff.mjs --remote --table <t> --entries <file>`.

| table | book | matched | disagree | missing | verdict |
|---|---|---|---|---|---|
| imported_classes | 0 | — | — | — | no classes in the book |
| talents (30 rows), `--compare acquire_ppe,ppe` | 22 | 0 | 0 | 22 | all new |
| morphus_characteristics (173 rows) | 252 | 14 | 0 | 238 | **all 252 new**: the 14 matches are same-named rows of other tables (below) |
| skills (528 rows) | 42 | 38 | 0 | 4 | 4 real gaps; 38 reprints held |
| spells (1,574 rows), `--compare level,ppe` | 1 | 0 | 0 | 1 | Machinemerge new |
| gear (6,182 rows) | 9 | 0 | 0 | 9 | 8 new; the MP5 is held (below) |
| creatures (1,175 rows) | 1 | 0 | 0 | 1 | new, adventure-only |
| notable_npcs | 5 blocks | — | — | — | not diffed by name; none cite this book |

**Morphus: the 14 matches are other tables' rows.** The diff matches by name
across the whole table. Marred Beauty, Lycanthrope and Monstrous Lycanthrope
match core `Appearance` rows; Unusual Facial Features, Biomechanical and
Unnatural Limbs match core `Nightbane Characteristics` rows; Biomechanical
also matches rows inside the core Stigmata and Unusual Facial Features tables.
The New Appearance and New Characteristics tables replace the core tables
rather than adding to them, so these are replacement rows, not reuse. Production
holds 19 Morphus tables; none of this book's 28 is among them. Biomechanical
III and Stigmata III presuppose a Table II that is neither in this book nor in
the catalog.

**Skills.** Missing and hand-checked: **Netwise**, **Business & Finance**,
**Construction** (only Tracked & Construction Vehicles and Trap Construction
are held) and **Lore: Factions**. The 38 matches agree with the publisher's
note on 54 that most are reprints; Boats: Paddle Types/Canoe/Kayak matched only
by alias to the held Boat: Paddle Types/Canoe/Kayak.

**Skills, diffed again on 2026-12-23** (576 production rows): 39 held, 3
missing. Business & Finance had arrived with Dead Reign at the same 35% +5%.
The held rows' own figures and citations are untouched. Where this book prints
a different figure:

| skill | held row | this book | page | what was done |
|---|---|---|---|---|
| Excavation | 40% +5% | 30% +5% | 58 | `skill_system_bases` row |
| Firefighting | 30% +5% | 40% +5% | 58 | `skill_system_bases` row |
| History | 30% +5% | 60%/40% +4% (general / one region or subject) | 58 | `skill_system_bases` row, base 60, the pair in its note |
| W.P. Shotgun | +1 strike at 1, 3, 6, 10, 14 | +1 strike at 3, 6, 10, 14 | 60 | `skill_system_bases` row with its own schedule |
| Find Contraband | 26% +4% | 26% +5% in the list, 26% +4% in the description | 54, 57 | none; the description agrees with the held row |

**Gear.** The book's H&K MP5 is the held `9mm MP5 Heckler & Koch` (two rows);
a false gap. The three shotguns inside W.P. Shotgun have no exact match; the
held sawed-off and police shotguns are specific named models from other books.
The cybermagic implants, the Echelon chamber and the Scarab Armband are new and
belong to NPCs.

**Education packages, readings to rule on later** (2026-12-23; each is also in
the class's `extraction_notes`):

| package | page | the page prints | stored as |
|---|---|---|---|
| Street Thug | 61 | "Body Building, Wrestling or Boxing (pick one)" | Body Building, plus one of Wrestling or Boxing; it can equally mean one of all three |
| Associate and Bachelor Degree | 62 | three special training skills at +10% / +20% | the training bonus replaces the category's own bonus and is not added to it |
| First Responder | 62-63 | +20% after "two Pilot ... and two from Medical or Technical" | +20% on the two Medical or Technical picks only |
| First Responder | 62-63 | Espionage and some modern weapons for law enforcement only | offered to the whole package, the condition in a note |
| Light and Heavy Laborer | 63 | special training skills at +15% / +20% | the training bonus replaces the category's own bonus and is not added to it |
| Heavy Laborer | 63 | a Pilot speciality, silent on the exclusions of the package's Pilot line | the speciality keeps those exclusions |
| Computer/Electronics | 64 | Writing +10% | nothing carries it: the catalog holds no Writing skill for this game |
| Military/Soldier | 64 | +20% on the special training picks | on the Military and the Communications or Espionage picks; a W.P. has no percentage, and the page excludes Physical |
| Military/Soldier | 64 | Pilot "Any" | Military: Jet Fighters and Military: Tanks & APCs are named outright, because neither row is tagged `nightbane` though the core book lists both |
| Driver/Delivery/Trucker | 64-65 | three skills from Technical (+15%) or Pilot (+20%) | the three may be mixed between the two |

The experience ladder, starting cash and free Talents are not printed with the
packages; they are copied from the core `nb-package-basic`.

**Aquatic Morphus tables, readings to rule on later** (2026-12-24; each is also
in the row's `note` or `route_rule`):

| entry | page | the page prints | stored as |
|---|---|---|---|
| Aquatic Animal Form, Combination of Two / Three | 75 | one animal's whole set of bonuses / two sets, the third dropped | the rule in `route_rule`; the core table rolls 1D6 per attribute instead (F217) |
| Full Cetacean, Were-Cetacean, Humanoid Dolphin or Whale | 76-77 | one set of bonuses for a dolphin, another for a whale | what both share in `bonuses`, the rest described by species (F218) |
| Puffer Fish Skin | 78 | +2 Horror Factor while inflated | described, not in `horror_factor` |
| Shark Head | 80 | +1 on initiative twice in one entry | +1, once |
| Full Shark Form, Were-Shark, Shark Head | 79-80 | a further +2 to strike with a bite | described, not in `bonuses` |

**Artificial and Biomechanical Morphus tables, readings to rule on later**
(2026-12-24; each is also in the row's `note` or `route_rule`):

| entry | page | the page prints | stored as |
|---|---|---|---|
| Store Mannequin | 80 | both "impervious to cold" and "resistant to cold (half damage)" | impervious, the stronger |
| Junk Golem, Glass | 81 | +1D6 to damage | described: a die per blow, and `bonuses` rolls a die once |
| Stuffed Animal | 81-82 | an Animal Form roll at half the animal's S.D.C., Spd and bonuses, or a Teddy Bear | no route; the rule in `route_rule` (F221) |
| Sonar Screen | 82 | a range of 1,000 feet, once given as "305 km" | 305 m |
| Sonar Screen, Fins | 82-83 | combat bonuses that hold only in or under water | described, not in `bonuses` |
| Torpedo Tubes | 83 | 6 P.P.E. spent permanently per tube | described; the row does not take it off |
| Radar System | 85 | initiative, parry and dodge bonuses with no condition | in `bonuses`; they may be meant only against what the radar tracks |
| Heavy Plating | 85 | two Spd penalties, 30% and -2D6 | -2D6 in `bonuses`, the 30% described |

Eight of the 30 entries print no Horror Factor, and none is stored for them.

**Dinosaur, Disproportion, Extraterrestrial and Fantasy Morphus tables, readings
to rule on later** (2026-12-24; each is also in the row's `note`, the script's
header or a finding):

| entry | page | the page prints | stored as |
|---|---|---|---|
| Ankylosaur Humanoid | 86 | S.D.C. for the front shell, the back shell and the tail | described; not added to the body's S.D.C. |
| Two Disproportions | 87 | two rolls on the same table, silent on a second 91-00% | `count` 2 on the Disproportion table; a second 91-00% is not ruled out |
| Large Head; No Chin, Tiny Teeth, Pencil Neck | 87 | -2; -1 each to the Horror Factor | as printed in `horror_factor`; the sheet ignores a reduction (F225) |
| Wee Folk | 91 | -1D4 to the Horror Factor | described: the column refuses negative dice (F225) |
| Alien Robotic Body | 89-90 | one set of bonuses for a small robot, another for a large one | what both share in `bonuses`, the rest described (F218) |
| B-Movie Alien | 89 | I.Q. and M.E. down 1D4 for a savage monster, up 1D4 for a mastermind | described; the shared bonuses in `bonuses` (F218) |
| Wizard Robes, Aura of Magical Power, Wee Folk | 90-91 | bonus P.P.E. | described: a Morphus result has no P.P.E. pool (F226) |

**Infernal, Mineral II and Stigmata III Morphus tables, readings to rule on
later** (2026-12-25; each is also in the row's `note` or the script's header):

| entry | page | the page prints | stored as |
|---|---|---|---|
| Demon Claw | 92 | +2 Horror Factor, only when speaking | described, not in `horror_factor` |
| Fire & Brimstone | 92 | impervious to airborne toxins and poisons, and +4 to save | both: the +4 in `bonuses`, for the poisons it is not impervious to |
| Mark of the Profane | 92 | +1 to save vs magic, +3 against three kinds; double damage from Holy Weapons where the table says 50% more | +1 in `bonuses`, the +3 described; this entry's own double damage |
| The Mask of Darkness | 92-93 | +1 to all saving throws | +1 on each of the 15 saves that take a plain number; not on coma/death, a percentage |
| The Mask of Darkness | 92-93 | +2D6 P.P.E. per level | described: a Morphus result has no P.P.E. pool (F226) |
| Arsenic | 93 | both impervious to poison and +3 to save vs toxins and drugs | the save in `bonuses`, the immunity described |
| Gold, Hematite, Magnetite, Silver, Uraninite | 94-95 | +3 to +6 damage with punches and kicks | described, not in `bonuses` |
| Clear Crystal/Quartz | 94-95 | +2 Horror Factor for crystal rods, +1 for cut crystal | `horror_factor` 1, two sub-choices; the other +1 is added by hand |
| Nightmare Pet | 95 | a roll on Animal Form for the kind of animal, and the entry's own bonuses | no route; the roll in `route_rule`. The animal's own +3s described |
| Crushed | 95-96 | penalties that depend on the part crushed | described, not in `bonuses` |

Nine of the 30 entries print no Horror Factor, and none is stored for them.

**Undead, Unnatural Appendages & Limbs, Unusual Facial Features II and Victim
Morphus tables, readings to rule on later** (2026-12-25; each is also in the
row's `note` or the script's header):

| entry | page | the page prints | stored as |
|---|---|---|---|
| Walking Mummy | 96 | 50% more damage from fire, where the table says immune to extreme heat | both, described |
| Snake Body | 98 | initiative, strike and automatic dodge bonuses while risen up on the tail | described, not in `bonuses` |
| Additional Arms in Unusual Places | 98 | +2 Horror Factor (the text layer reads -2) | `horror_factor` 2 |
| Multiple Faces | 98 | 1D4 additional faces, +1 on Perception Rolls for each | `perception` 1d4; that roll is also the number of faces |
| Snake, Worm, or Millipede for a Tongue | 99 | +2 Horror Factor while the mouth is open or the tongue is out | described, not in `horror_factor` |
| Metal Head | 99 | S.D.C. for the face and head | described; not added to the body's S.D.C. |
| Beaten | 100 | +2 P.E. among the bonuses, -1 P.E. among the penalties | the net +1 |
| Child | 100 | both +4 Spd and a 10% cut to Spd | +4 in `bonuses`, the 10% described (F234) |
| Child | 100 | +3D6 P.P.E. | described: a Morphus result has no P.P.E. pool (F226) |
| Frail, Faceless Victim | 100 | S.D.C. (and, for the second, I.Q.) cut by a percentage | described (F234) |
| Faceless Victim | 100 | +1 attack, or +2 against Nightlords and Night Princes | +1 in `bonuses`, the +2 described |

Twelve of the 35 entries store no Horror Factor: eleven print none, and the
Tongue's is conditional.

**Alien Shape II and Angelic Morphus tables, readings to rule on later**
(2026-12-25; each is also in the row's `note` or the script's header):

| entry | page | the page prints | stored as |
|---|---|---|---|
| Multiple Heads | 72 | +1 on Perception Rolls and +1 Horror Factor for each extra head, -1 P.B. for each head | the figures for two heads; a third or fourth is added by hand |
| Slimy, Slug-Like Skin | 72 | -10% to Prowl, twice in one entry | one penalty of 10%, described |
| No Bones; Baggy Flaps of Skin; Noble Bearing | 72-74 | P.S. and Spd cut 20%; P.B. 30% and Spd 10%; Spd 10% | described (F234) |
| Angelic Wings | 73-74 | +1 to strike and parry; +2 to dodge and pull punch | the first pair in `bonuses`; the second read as holding only in flight, described |
| Living Holy Weapon, Living Holy Shield | 74 | combat bonuses beside the item | read as holding only with the item, described |
| Heroic Proportions | 74 | -1D4 to the Horror Factor | described: the column refuses negative dice (F225) |
| Mystical Protection | 74 | +1 to all other saving throws | +1 on each other save that takes a plain number; not on coma/death, a percentage |
| Icon of the Faith | 74-75 | both +2 to all saving throws and impervious to possession | the +2 in `bonuses`, possession included, the immunity described |
| seven Angelic entries | 73-74 | an "Awe/Horror Factor" | `horror_factor` |

Six of the 23 entries store no Horror Factor: five print none, and Heroic
Proportions' is the reduction above.

**New Appearance and New Nightbane Characteristics Morphus tables, readings to
rule on later** (2026-12-25; each is also in the row's `note` or `route_rule`):

| entry | page | the page prints | stored as |
|---|---|---|---|
| Almost Human, Lycanthrope, Anthromorph, Inorganic, Bizarre, Condemned, Victim, Living Myth | 70-71 | a choice between two tables, or two sets of tables | one complete way through in `routes`, the first printed; the whole choice in `route_rule` (F238) |
| Geo-Creature, Divine, Depraved, Alien Creature, Unnatural, Botanical, Underwater | 71 | a choice between tables | the same (F238) |
| Dimensional Traveler | 70 | 1D4 rolls on one of two tables, or one roll on each of three | the second way in `routes`, because a route's count is a fixed number (F238) |
| Condemned | 71 | two lists of tables joined by one "or" | read as dividing two whole sets, four tables or three |
| Inhuman Shape | 71 | "Nightbane Characteristics Table", without "New" | routes to the new table |
| Bizarre | 71 | "Unusual Limbs Table II" | read as Unnatural Appendages & Limbs, named in `route_rule` |
| Dinosaur Freak | 71 | "Animal: Reptilian" | routes to the core Reptilian table |
| Biomechanical | 71 | any Biomechanical table, Table II among them | routes to the core table; Table II is in no book held here |

**Common Talents, readings to rule on later** (2026-12-26; the first is also in
the script's header):

| entry | page | the page prints | stored as |
|---|---|---|---|
| Speed Darkling | 103 | 15 P.P.E. "per melee" to activate "for the first minute" | 15 for the first minute, the reading its 5 per additional minute needs |
| Shadow Pockets | 102 | up to 5 lb per level in all, and no single object over 15 lb | both, as printed |
| Air Swim, Severance | 102 | nothing on which form can use it | `form_required` empty |
| Heal Facade | 102 | no form for the use, only that the healing reaches the Facade alone | `form_required` facade |

**Elite Talents, A Face in the Crowd to Lend a Hand, readings to rule on
later** (2026-12-26; each is also in the script's header):

| entry | page | the page prints | stored as |
|---|---|---|---|
| Forbidding Woods | 104 | 5 P.P.E. per 100-foot radius in its opening text, 7 on its Cost line | 7, the Cost line |
| Guardian Angel | 105 | a single target, and also as many as two people per level | both, described |
| Abduction | 103-104 | no level at which it can be taken | `min_character_level` empty |

**Elite Talents, Nightshade to Zombie Master, readings to rule on later**
(2026-12-26; all but the last are also in the script's header):

| entry | page | the page prints | stored as |
|---|---|---|---|
| The Taint | 106 | 8 P.P.E. for 4D6 in its text, which counts only the damage; 9 to activate in front of that on its Cost line | 9 to activate, plus the damage, the Cost line |
| Spelljack | 106 | no flat cost, a quarter of the spell's | `ppe` 0, the rule in `ppe_note` |
| True Reflection | 107 | nothing on which form can use it | `form_required` empty |
| Vicious Cycle | 107 | only that it cannot affect the Facade | `form_required` morphus |
| Voice of the Beast | 107 | no level at which it can be taken | `min_character_level` empty |
| Zombie Master | 107 | one corpse per level under Limitations; one corpse and one more per level on its Cost line | one per level, the Limitations line; 11 P.P.E. each in both |

**NPC stat blocks, readings to rule on later** (2026-12-26; all but the last two are
also in the script's header):

| entry | page | the page prints | stored as |
|---|---|---|---|
| Yassur-adu and Nabi-sin | 145-147 | one block for both twins | one row under both names; the figures are for each |
| Victor DuBois | 139-140 | "Vincent" once, inside Balashi's text; "Victor" in the block and elsewhere | Victor |
| Doctor Heron | 157-158 | no O.C.C. | Cybermage, read from his Cybermagic creations and his Cybermage allies |
| Echelon Entity | 156-157 | no fixed I.S.P., and a P.B. that varies | neither is a number; both are in `bonuses_note` |
| Balashi's armband, Heron's implants | 137-139, 157 | an A.R. and S.D.C. for the item | in the NPC's row with the item; `ar` is empty, because neither is his own |
| Heron's mastiffs | 153, 158 | four dogs with their own stat block, on 153 | named in his row; no creature row (below) |
| Heron's enemies | 155 | the Nightlords will pursue him if he escapes | in `enemies` |

## Extraction plan

The survey itself extracted nothing; the ledger says what is in. In order:

1. 22 Talents (7 common, 15 Elite), with their Morphus-trait requirements in
   `talents.prerequisite`. **Done 2026-12-26:** the seven common ones, listed on
   printed 101 and described on 102-103. None prints a prerequisite. **Also
   done 2026-12-26:** the first eight Elite ones, printed 103-105, each with its
   prerequisite, and the other seven, printed 105-107, each with its own.
2. 28 Morphus tables (252 rows). **Done 2026-12-24:** the six aquatic tables,
   printed 75-80 (Aquatic Animal Form, Crustacean, Dolphin/Whale, Fish,
   Octopus/Squid, Shark): 36 entries and one intro row per table, 42 rows. The
   Shark table ends on printed 80. No core row routes to them: a player takes
   Aquatic Animal Form in place of Animal Form by choice (69, F183).
   **Also done 2026-12-24:** Artificial Appearance, Biomechanical: Aquatic and
   Biomechanical III, printed 80-85: 30 entries and three intro rows, 33 rows.
   Table III ends on printed 85. No core row routes to them; the New
   Appearance table (71) and New Characteristics table send rolls to Artificial Appearance
   and to Biomechanical: Aquatic. The two Biomechanical tables are otherwise a
   choice in place of the core one (69, F183).
   **Also done 2026-12-24:** Dinosaur Form, Disproportion and its four part
   tables (Head, Arms & Hands, Legs & Feet, Torso), Extraterrestrial and
   Fantasy, printed 85-91: 64 rolled entries and eight intro rows, 72 rows. The
   Fantasy table ends on printed 91. No core row routes to Dinosaur Form,
   Disproportion, Extraterrestrial or Fantasy; the New Appearance and New
   Characteristics tables (70-71) now do.
   **Also done 2026-12-25:** Infernal, Mineral II and Stigmata III, printed
   91-96: 30 entries and three intro rows, 33 rows. Stigmata III runs over to
   the top of printed 96, where the Undead table begins. No core row routes to
   them; the New Appearance and New Characteristics tables (70-71) send rolls to
   Infernal. Mineral II and Stigmata III are a choice in place of the held
   Mineral and Stigmata tables (69, F183).
   **Also done 2026-12-25:** Undead, Unnatural Appendages & Limbs, Unusual
   Facial Features II and Victim, printed 96-101: 35 entries and four intro
   rows, 39 rows. No core row routes to them; the New Appearance and New
   Characteristics tables (70-71) send rolls to Undead and
   Victim. The other two are a choice in place of the core Unnatural Limbs and
   Unusual Facial Features tables (69, F183).
   **Also done 2026-12-25:** Alien Shape II and Angelic, printed 72-75: 23
   entries and two intro rows, 25 rows. Angelic runs over to the top of printed
   75. The New Appearance and New Characteristics tables (70-71)
   send rolls to Angelic, and the second of them to an Alien Shape table. Alien Shape II is
   a choice in place of the core Alien Shape table (69, F183).
   **Also done 2026-12-25, the last two:** New Appearance and New Nightbane
   Characteristics, printed 70-71: 34 entries and two intro rows, 36 rows. They
   are held beside the core pair and no core row routes to them; the generator
   starts at the core Appearance table, so neither is offered until F237 is
   taken.
3. **Done 2026-12-23:** 3 new skills (Netwise, Construction, Lore: Factions) and
   the `nightbane` tag on the 39 held reprints.
4. **Done 2026-12-24:** the 12 education packages, printed 60-65. The first six
   went in on 2026-12-23. The last six are Laborer/Worker: Light,
   Heavy Laborer/Construction, Mechanic & Repair, Computer/Electronics,
   Military/Soldier and Driver/Delivery/Trucker. `nb-nightbane` names all
   twelve in its `occ_restrictions`, so a Nightbane can take any of them.
5. **Done 2026-12-26:** the 5 NPC stat blocks (6 names), printed 137-140,
   145-147 and 156-158, to `notable_npcs`, with Balashi's Scarab Armband and
   Heron's implants riding with them.

### What was not imported

- **The Gimmick Toy Switches pick-list** (83-84, in the Artificial tables): 37
  options with no dice ranges.
- **New Appearance as a starting table.** The table and its pair are held, but
  the generator starts only on the core Appearance table: F237.
- **The 39 held skills.** They were tagged `nightbane`, not imported again; four
  took a `skill_system_bases` row. The figures that differ are under *Catalog
  diff*. No Talent was held: all 22 were new.
- **Machinemerge** (157): one sentence inside Heron's block, no spell entry. Its
  level, cost and duration are in his row.
- **Heron's Attack Mastiffs** (153): adventure-only.
- **The three generic shotguns** (60): their stats live in the W.P. text.
- **Faction point-buy, contacts, Arbiter levels, insanity and character-detail
  tables**: G.M. systems. And lore.

## Gaps to file

Not filed in `BOOK-INGEST-AUDIT.md` by this session (parallel surveys would
collide on numbers); for the importing session:

- **Filed as F237 (the start) and F183 (the sequels).** `morphus_characteristics`
  has no way to say a table **replaces** another
  (New Appearance and New Characteristics over the core printed 92 tables), or
  that a numbered sequel is an alternative to its Table I.
- **Filed as F239.** No carrier for the Morphus bonus caps (69-70): the generator would need to
  halve stacked bonuses above a threshold.
- **Not a gap.** A Talent's Morphus-trait prerequisite (most Elite Talents) goes
  in `talents.prerequisite`; this survey first said no column held it.
- Biomechanical II and Stigmata II, which Tables III presuppose, are in no
  registered book.

## Questions for Nate

- **Replace or add the core Appearance and Characteristics tables?** The book
  says replace. Recommend adding them as a second table pair the generator can
  choose between, so the core generator still works. **Ruled 2026-12-20: as recommended, see *Rulings*.**
- **Education packages:** the core survey imported its four skill packages as
  package O.C.C.s. Recommend the same shape for these twelve, as an option
  beside the core Basic package rather than a replacement. **Ruled 2026-12-20: as recommended, see *Rulings*.**

## Rulings

Nate, 2026-12-20, each taken as this survey recommended:

- **The Appearance and Characteristics tables are added as a second table pair** (Q1, the first question). The generator can choose between them and the core pair, so the core generator still works.
- **The twelve education packages are package O.C.C.s, as the core's four are** (Q2, the second question), offered beside the core Basic package rather than replacing it.

## Ledger

| date | branch | what went in |
|---|---|---|
| 2026-12-20 | `pal/docs/nightbane-nightlands-survey` | registered in `books.json`; survey written; offset +1 verified; nothing extracted |
| 2026-12-23 | `pal/data/nightbane-survival-guide-skills` | 3 new skills (Netwise, Construction, Lore: Factions; `~777`); 39 held skills tagged `nightbane`, 4 `skill_system_bases` rows and a redirect for the Boats spelling (`~778`). Catalog skills 576 to 579. Applied `--remote` first. No app gap found. |
| 2026-12-23 | `pal/data/nightbane-survival-guide-packages-a` | 6 education packages as package O.C.C.s, printed 60-63 (`add-nb-package-street-schooled`, `-street-thug`, `-high-school`, `-associates`, `-bachelors`, `-first-responder`). Classes from this book 0 to 6. Applied `--remote` before the merge. No app gap found. |
| 2026-12-24 | `pal/data/nightbane-survival-guide-packages-b` | the last 6 education packages, printed 63-65 (`add-nb-package-light-laborer`, `-heavy-laborer`, `-mechanic`, `-computer`, `-soldier`, `-driver`), and `fix-nb-nightbane-education-packages`, which adds all twelve to `nb-nightbane`'s `occ_restrictions`. Classes from this book 6 to 12. Applied `--remote` before the merge. No app gap found. |
| 2026-12-24 | `pal/data/nightbane-survival-guide-mor-aquatic` | 6 aquatic Morphus tables, printed 75-80, 42 rows (`~821`). Morphus rows from this book 0 to 42. Applied `--remote` before the merge. F217 and F218 filed, F183 extended. |
| 2026-12-24 | `pal/data/nightbane-survival-guide-mor-artificial` | 3 Morphus tables, printed 80-85, 33 rows (`~832`): Artificial Appearance, Biomechanical: Aquatic, Biomechanical III. Morphus rows from this book 42 to 75. Applied `--remote` before the merge. F221 filed, F183 extended. |
| 2026-12-24 | `pal/data/nightbane-survival-guide-mor-dinosaur` | 8 Morphus tables, printed 85-91, 72 rows (`~841`): Dinosaur Form, Disproportion, Disproportionate Head, Arms & Hands, Legs & Feet and Torso, Extraterrestrial, Fantasy. Morphus rows from this book 75 to 147. Applied `--remote` before the merge. F225 and F226 filed. |
| 2026-12-25 | `pal/data/nightbane-survival-guide-mor-infernal` | 3 Morphus tables, printed 91-96, 33 rows (`~863`): Infernal, Mineral II, Stigmata III. Morphus rows from this book 147 to 180. Applied `--remote` before the merge. F183 and F226 extended. |
| 2026-12-25 | `pal/data/nightbane-survival-guide-mor-undead` | 4 Morphus tables, printed 96-101, 39 rows (`~881`): Undead, Unnatural Appendages & Limbs, Unusual Facial Features II, Victim. Morphus rows from this book 180 to 219. Applied `--remote` before the merge. F234 filed, F183 and F226 extended. |
| 2026-12-25 | `pal/data/nightbane-survival-guide-mor-alien` | 2 Morphus tables, printed 72-75, 25 rows (`~894`): Alien Shape II, Angelic. Morphus rows from this book 219 to 244. Applied `--remote` before the merge. F183, F225 and F234 extended. |
| 2026-12-25 | `pal/data/nightbane-survival-guide-mor-new-pair` | the last 2 Morphus tables, printed 70-71, 36 rows (`~897`): New Appearance, New Nightbane Characteristics. Morphus rows from this book 244 to 280. Applied `--remote` before the merge. F237, F238 and F239 filed. |
| 2026-12-26 | `pal/data/nightbane-survival-guide-talents-common` | the 7 common Talents, printed 101-103 (`~900`): Air Swim, Fire Breather, Heal Facade, Severance, Shadow Pockets, Shadow Weapon, Speed Darkling. Catalog Talents 31 to 38. Applied `--remote` before the merge. No app gap found. |
| 2026-12-26 | `pal/data/nightbane-survival-guide-talents-elite-a` | the first 8 Elite Talents, printed 103-105 (`~913`): A Face in the Crowd, Abduction, Commanding Presence, Forbidding Woods, Gorgon's Touch, Guardian Angel, Kill Switch, Lend a Hand. Catalog Talents 38 to 46. Applied `--remote` before the merge. No app gap found. |
| 2026-12-26 | `pal/data/nightbane-survival-guide-talents-elite-b` | the last 7 Elite Talents, printed 105-107 (`~916`): Nightshade, Spelljack, The Taint, True Reflection, Vicious Cycle, Voice of the Beast, Zombie Master. Catalog Talents 46 to 53. Applied `--remote` before the merge. No app gap found. |
| 2026-12-26 | `pal/data/nightbane-survival-guide-npcs` | the 5 NPC stat blocks, printed 137-140, 145-147 and 156-158 (`~918`): Balashi, Victor DuBois, Yassur-adu and Nabi-sin, the Echelon Entity, Doctor Winslow Heron, with 11 attacks. Notable NPCs from this book 0 to 5. Applied `--remote` before the merge. No app gap found. The last batch: the book is `imported`. |

### What remains

`node scripts/source-coverage.mjs --remote` (2026-12-20, before any import)
listed no line for this book. Its BACKLOG block on that run, for comparison after an
import:

```
  gear stubs            13
  skill stubs            6
  spell stubs           58
  psionic stubs          3
  spell text missing     1
  psionic text missing   0
```
