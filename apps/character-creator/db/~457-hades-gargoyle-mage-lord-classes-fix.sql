-- Hades: the Gargoyle Mage and Gargoyle Lord classes brought to Rifts Dimension Book 10's printing.
-- 2 classes, each replaced whole: gargoyle-mage, gargoyle-lord.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~457-hades-gargoyle-mage-lord-classes-fix.sql
--
-- Written by scripts/class-fix-sql.mjs. Each UPDATE is guarded on a sentence
-- of the text it replaces (or on the absence of a string only the new text
-- has) AND on the old text's exact length, so it cannot fire
-- against a row edited since, and a second run is a no-op. Every markdown
-- parsed clean before this was written.
-- Rifts Dimension Book 10: Hades - Pits of Hell, printed 37-40: the published
-- Gargoyle Mage and Gargoyle Lord R.C.C.s (Rifts World Book 5: Triax and the
-- NGR p.199-201) brought to this book's printing. The creature rows are ~455's;
-- the other three gargoyle classes are ~456's.
--
-- Standing ruling of 2026-12-03: newest wins in the same system, old figures
-- noted. DB10 ruling of 2026-12-03: held same-system gargoyles update in place;
-- Palladium Fantasy gargoyle rows are not touched. Row 13 ruling of 2026-12-04:
-- each class keeps its World Book 5 source_book and names Hades and the page
-- beside each change; where Hades omits a held figure (the Mage's invisibility,
-- teleport and four psionic powers) it is kept and the omission recorded; the
-- Mage's two S.D.C.-world pools, both printed on p.37, are both kept.
--
-- Mage (37-38): M.A. 2D6+6 (held 3D6); P.P.E. adds P.E.; I.S.P. adds M.E. and
-- 6 a level; +2 Perception; attacks +1 at levels 4, 8, 12, 16; alignment; size
-- and weight; S.D.C.-world pools; fire breath 4D6 M.D. at 90 ft; languages by
-- magic at 65%; immunities; Hades' skill list whole; secondary skills without
-- the +10%; habitat, allies, enemies.
-- Lord (38-40): Spd 4D6+10 (held 5D6); flying 2D4x10+30; size and weight; life
-- span 500-800; P.P.E. adds P.E.; I.S.P. adds M.E. and 8 a level; five more
-- psionic powers and three of choice from Physical or Sensitive; +1 Perception,
-- +5 pull punch, +2 roll; attacks +1 at levels 2, 4, 6, 8, 11, 15; stone-form
-- uses rise with level; claw, horn, bite and tackle figures; vulnerabilities;
-- Hades' skill list whole; secondary skills without exclusion or +5%; habitat,
-- allies, enemies.
-- Both: the Dragon experience ladder Hades names is already stored and matches
-- dragon-hatchling in production (checked 2026-12-04); unchanged.
--
-- Built by scripts/class-fix-sql.mjs --remote. The tilde number is claimed at
-- merge.

-- == gargoyle-mage ==
UPDATE imported_classes
   SET markdown = '---
id: gargoyle-mage
name: Gargoyle Mage
system: rifts
source_book: Rifts World Book 5: Triax and the NGR p.200-201
category: rcc
tags: [flyer, psionics]
xp_table: [0, 3001, 5001, 10001, 20001, 30001, 50001, 80001, 120001, 170001, 230001, 300001, 380001, 470001, 600001]
attribute_dice:
  IQ: "2d6+6"
  ME: "3d6+3"
  MA: "2d6+6"
  PS: "2d6+18"
  PP: "2d6+18"
  PE: "2d6+18"
  PB: "2d6"
  Spd: "5d6"
mdc_base: "1d6x100+150"
ppe_base: "3d6x10 + P.E., +2d6 P.P.E. per level"
bonuses:
  combat: { attacks_base: 5, initiative: 3, strike: 2, parry: 2, dodge: 2, perception: 2 }
  saves: { horror_factor: 12, spell_magic: 4, ritual_magic: 3, psionics: 3, mind_control: 3, possession: 3, illusionary_magic: 3, faerie_magic: 3, curses: 3, insanity: 3, toxins_poisons: 3, harmful_drugs: 3, disease: 3, pain: 3, fatigue: 3 }
  at_level:
    - { level: 4, combat: { attacks: 1 } }
    - { level: 8, combat: { attacks: 1 } }
    - { level: 12, combat: { attacks: 1 } }
psionics:
  isp_base: "1d6x10 + M.E., +6 I.S.P. per level"
  powers: ["Meditation", "Mind Block", "Presence Sense", "Sense Magic", "Sense Evil", "Detect Psionics", "Healing Touch", "Exorcism", "Telepathy", "Resist Hunger", "Resist Fatigue", "Resist Thirst"]
  powers_starting: 0
magic:
  type: "elemental"
  spells: ["Earth: Chameleon", "Earth: Create Wood", "Earth: Dowsing", "Earth: Dust Storm", "Earth: Fool''s Gold", "Earth: Identify Minerals", "Earth: Identify Plants", "Earth: Mystic Fulcrum", "Earth: Rock to Mud", "Earth: Rot Wood", "Earth: Shatter", "Earth: Create Dirt or Clay", "Earth: Dirt to Clay", "Earth: Dirt to Sand", "Earth: Grow Plants", "Earth: Hopping Stones", "Earth: Throwing Stones", "Earth: Track", "Earth: Wall of Clay", "Earth: Wither Plants", "Earth: Animate Plants", "Earth: Create Mound", "Earth: Crumble Stone", "Earth: Dig", "Earth: Earth Rumble", "Earth: Encase Object in Stone", "Earth: Locate Minerals", "Earth: Shrink Plant", "Earth: Wall of Stone"]
  spells_starting: 0
  spell_levels_allowed: [1, 2, 3]
skills:
  occ_skills:
    - { name: "Astronomy", base: 35, per_level: 5, note: "+10%" }
    - { name: "Climbing", base: 95, per_level: 0, note: "Climb 95%/90%, the second figure for rappelling. Hades p.37 also prints Climb (+10%) later in the same list; the fixed 95% is stored." }
    - { name: "First Aid", base: 55, per_level: 5, note: "+10%" }
    - { name: "Intelligence", base: 44, per_level: 4, note: "+12%" }
    - { name: "Land Navigation", base: 54, per_level: 4, note: "+18%" }
    - { name: "Literacy: Native Language", base: 60, per_level: 5, note: "Literacy, native tongue: Demongogian (+20%)." }
    - { name: "Literacy: Dragonese/Elven", base: 40, per_level: 5, note: "Literacy other: Dragonese/Elven (+10%)." }
    - { name: "Lore: Demons & Monsters", base: 45, per_level: 5, note: "+20%" }
    - { name: "Lore: Magic", base: 40, per_level: 5, note: "+15%" }
    - { choose: 2, bonus: 10, from: ["Lore: Aborigines", "Lore: American Indians", "Lore: Astral", "Lore: Cattle & Animals", "Lore: Chinese Classical Studies", "Lore: Chinese Mythology: Buddhist", "Lore: Chinese Mythology: Taoist", "Lore: Cities", "Lore: D-Bee", "Lore: Dimensions", "Lore: Dinosaurs", "Lore: Dreamtime Culture", "Lore: Faeries & Creatures of Magic", "Lore: Feng Shui/Geomancy", "Lore: Galactic/Alien", "Lore: General Law", "Lore: History of Russia", "Lore: Juicers", "Lore: Nightbane", "Lore: Nightlands", "Lore: Psychics & Psionics", "Lore: Religion", "Lore: Rifts China", "Lore: Sea Creatures", "Lore: Swamp & Everglades", "Lore: Vampires", "Lore: Western World", "Lore: Wormwood"], note: "Two Lore skills of choice (+10%)." }
    - { name: "Mathematics: Basic", base: 75, per_level: 5, note: "+30%" }
    - { name: "Mathematics: Advanced", base: 60, per_level: 5, note: "+15%" }
    - { name: "Prowl", base: 35, per_level: 5, note: "+10%" }
    - { name: "Research", base: 55, per_level: 5, note: "+15%" }
    - { name: "Streetwise", base: 30, per_level: 4, note: "+10%" }
    - { name: "Swimming", base: 40, per_level: 5, note: "MINUS 10%." }
    - { name: "Tracking (people)", base: 30, per_level: 5, note: "Track (people) +5%." }
    - { name: "Wilderness Survival", base: 40, per_level: 5, note: "+10%" }
    - { choose: 1, from: ["W.P. Pole Arm", "W.P. Staff"], note: "W.P. Pole Arm or Staff." }
    - { choose: 1, categories: ["Weapon Proficiencies"], note: "W.P. one of choice (any)." }
  secondary_skills:
    count: 12
    note: "Twelve additional secondary skills. Hades p.38 prints no exclusion and no bonus; World Book 5 gave +10% on all."
restrictions:
  - "Horror Factor: 16."
  - "Alignment: any, but usually Anarchist (30%), Aberrant (30%), Miscreant (25%) or Diabolic (10%) (Hades p.37; World Book 5: any, usually anarchist or evil)."
  - "Size: 3D4+7 feet (10-19 feet) tall, wingspan 18-24 feet, weighing 1200 to 2000 pounds (Hades p.37; World Book 5: 15 to 20 feet tall)."
  - "Speed flying is 2D4x10+10; the stored Spd is the running speed of 5D6."
  - "In S.D.C. settings Hades p.37 prints the pools twice, differently: 1D4x10+40 + P.E. Hit Points, 2D4x10 S.D.C. and A.R. 14; and, under the second M.D.C. line, 1D4x100 Hit Points, 3D6x10+120 S.D.C. and A.R. 14. Both are kept; the GM picks."
  - "Five physical attacks per melee, +1 at levels 4, 8, 12 and 16 (Hades p.38). Level 16 is past the stored ladder. World Book 5 gave five physical OR four magic attacks and no increase."
  - "The mage''s spells are the levels 1-3 Earth elemental spells. World Book 5 casts them at the proficiency of a FOURTH LEVEL WARLOCK regardless of the character''s own level; Hades p.38 does not restate it. The app has no per-spell proficiency level."
  - "Only about one gargoyle in 20,000 is a mage."
  - "Cybernetics and bionics: not possible."
natural_abilities:
  - name: "Earth Elemental Magic"
    description: "The mage is endowed with natural magic through a supernatural link with elemental forces, similar to the human warlock but limited to Earth. It possesses ALL of the level 1-3 Earth elemental spells. It can speak to all elemental beings, has an 80% chance of seeing even an invisible elemental, and can sense the presence of elementals within 1000 feet (305 m). World Book 5 put the speech at 80% and the spells at a fourth level warlock''s proficiency."
  - name: "Magically Understands All Languages"
    description: "Magically understands and speaks all languages, but only at 65% (Hades p.37). This replaces World Book 5''s Dragonese and Gobblely at 98%, literacy in Dragonese/Elven at 98%, four other languages and two other literacies at +20%."
  - name: "Invisibility at Will"
    description: "Turns invisible at will, with unlimited duration. World Book 5 only: Hades does not list it for the mage, and it is kept (row 13 ruling, 2026-12-04)."
  - name: "Teleport Self"
    description: "Twice per 24 hours, range 2400 feet (732 m), 93% accuracy. World Book 5 only: Hades does not list it for the mage, and it is kept."
  - name: "Fire Breath"
    description: "4D6 M.D., range 90 feet (27.4 m), once per melee round; counts as one melee attack (Hades p.37; World Book 5: 4-24 damage, no range)."
  - name: "Flight"
    description: "Flies on massive bat wings at a flying speed of 2D4x10+10 (20-60 mph). As the Gargoyle: maximum altitude 15,000 feet, silent glide (+10% Prowl), power dive (counts as three attacks, +3 to strike, Power Punch damage +10 M.D.), hover, and a glide-assisted leap of 100 feet (30.5 m). +4 to dodge while in flight - conditional, so it is prose; the +2 dodge that applies always is stored."
  - name: "Superior Night and Day Vision"
    description: "Nightvision 3000 feet (914 m), as the Gargoyle, and hawk-like day vision able to see a football-sized target two miles (3.2 km) away."
  - name: "Tail and Climbing"
    description: "As the Gargoyle: the tail can strike or trip an opponent; climbs rocks and mountain slopes up to 75 degrees at half running Spd, ledges at two-thirds and sheer cliffs at half speed."
  - name: "Bio-Regeneration"
    description: "Regenerates 4D6 M.D. every hour, as the Gargoyle does, and regrows a lost ear, horn, tail, finger, hand or foot in 48 hours, an arm, leg, eye, tongue or jaw in 96 hours."
  - name: "Impervious"
    description: "Impervious to heat and fire, and even magic fire does only half damage; impervious to disease and toxic gases (Hades p.38)."
  - name: "Mega-Damage Being"
    description: "Hit points and natural armour rating are the M.D.C. on Rifts Earth and in Hades."
  - name: "Natural Combat"
    description: "Damage as per Supernatural P.S., or via magic or weapon; mages love to acquire magic weapons and items (Hades p.38). World Book 5 gave a restrained claw 4D6 S.D.C. plus P.S. bonus, full strength claw, punch or kick 3D6 M.D., power punch 6D6 M.D., bite 2D6 M.D., and a flying tackle 2D6 M.D. with a 75% knockdown."
  - name: "Psionics"
    description: "I.S.P. 1D6x10 + M.E. attribute number, +6 per level. Hades p.38 lists Meditation, Mind Block, Presence Sense, Sense Magic, Telepathy, Resist Hunger, Resist Fatigue and Resist Thirst. World Book 5 adds Sense Evil, Detect Psionics, Healing Touch and Exorcism, which Hades does not list; they are kept."
  - name: "Further Study"
    description: "Gargoyle mages can also study other areas of magic, including herbology and the herbalist skill, though few pursue it. Most have a rudimentary understanding of the basic principles of magic, P.P.E. and ley lines."
extraction_notes: |
  - Triax and the NGR, printed 200-201. The entry opens with a Data Note -
    "All other information is the same as the gargoyle" - so life span and the
    shared natural abilities are the Gargoyle row''s.
  - RIFTS DIMENSION BOOK 10: HADES, PRINTED 37-38, IS NEWER AND IS TAKEN where
    it differs (standing ruling and DB10 ruling, 2026-12-03). The row keeps
    its World Book 5 source_book; each changed field names Hades and page and
    the old figure (row 13 ruling, 2026-12-04). Changed: M.A. 2D6+6 (was
    3D6); P.P.E. adds the P.E. attribute (was 3D6x10 + 2D6 per level); I.S.P.
    adds M.E. and 6 per level (was 1D6x10 flat); +2 Perception (new); attacks
    +1 at levels 4, 8, 12, 16 (was none); alignment percentages; size and
    weight; S.D.C.-world pools (new, printed twice, both kept); fire breath
    4D6 M.D. at 90 ft; magic understanding of all languages at 65%; immunities;
    the skill list (below); secondary skills without the +10%.
  - THE SKILL LIST IS HADES'' WHOLE. World Book 5 held Language: Dragonese 98,
    Language: Gobblely 98, Literacy: Dragonese/Elven 98, two Literacy: Other
    and four Language: Other at +20%, Intelligence +12, Tracking +5,
    Wilderness Survival +10, Land Navigation +8, Streetwise +10, Lore: Demons
    & Monsters +20, Astronomy +10, both Maths +15, First Aid +10, Prowl +10,
    Climbing +10, Swimming -10, and no W.P. Hades replaces the languages with
    the magical 65% understanding, adds Lore: Magic +15, two Lore of choice
    +10, Research +15, Literacy native Demongogian +20, W.P. Pole Arm or Staff
    and one W.P. of choice, and moves Land Navigation to +18, Basic Math to
    +30 and Climb to 95/90. Demongogian literacy is stored as Literacy: Native
    Language; the catalog has no Demongogian literacy row.
  - HADES OMITS WHAT WORLD BOOK 5 GAVE AND THE ROW KEEPS IT (row 13 ruling,
    2026-12-04): invisibility at will, teleport self, and the four psionic
    powers Sense Evil, Detect Psionics, Healing Touch and Exorcism.
  - THE EARTH ELEMENTAL SPELLS ARE GRANTED BY NAME: the 29 catalog `Earth:`
    spells at levels 1-3 as queried 2026-09-06. An `Earth:` spell of level
    1-3 imported later is not granted until it is added here. The mage
    POSSESSES all of them, so `spells_starting` is 0.
  - "+3 ON ALL OTHER SAVING THROWS" IS WRITTEN OUT, as on the Gargoyle Lord.
    `spell_magic` takes the +4 for magic; the other thirteen d20 saves +3;
    `horror_factor` +12; `coma_death_pct` excluded as a percentage. Ritual
    magic is stored at +3 on the literal reading of "all other".
  - World Book 5''s five physical OR four magic attacks is not restated by
    Hades; the stored five is the physical figure.
  - Hades p.38 and World Book 5 both send player characters to the DRAGON''s
    experience table. The stored ladder was copied 2026-09-26 from
    dragon-hatchling (RUE printed 295) and still matches it, checked against
    production 2026-12-04.
  - `psionics.type` is deliberately absent, for the reason recorded on the
    Gargoyle. `magic.type` is `elemental`.
---

# Gargoyle Mage

## Lore

The gargoyle mage is endowed with natural magic abilities through a supernatural link with elemental forces. These powers are similar to the human warlock''s, except that its magic is limited to one specific area: Earth. Those powers, and the lord''s ability to turn into living stone, suggest that gargoyles are somehow related to elementals. Gargoyles accept their powers without question, consider themselves demons, and do not worship or identify with elementals.

The mage is a rarity: only about one in every 20,000 gargoyles. They look exactly like any other winged gargoyle and can be of either sex. The mage is often the most charismatic member of the clan and uses that to its advantage. It may become the Supreme Lord of an entire flock, but is typically counsel to a gargoyle lord, high lord, or a Duke or Prince of Hell, and is often the real power behind the throne.

Where the typical gargoyle and gurgoyle show a flock mentality and loyalty to the tribe, the mage is an independent and free spirit who often sets out to establish its own kingdom or power bloc, and may encourage humans, orcs, goblins and D-Bees to worship it as a god or demigod. When not in a position of absolute power, it is likely to be a second-in-command or a bold, independent adventurer or defiant rogue.

Disposition (Hades p.37): cold, calculating, resourceful and selfish; craves power and enjoys manipulating and ruling others.

## GM Notes

A mage usually keeps a handful of subservient gargoyles (2D4) and gurgoyles (3D4) as a trusted guard and seconds in command, and the number can run lower or much higher and may include a few gargoylites or other demonic minions. Gargoylites are one of the mage''s favourite minions, used for reconnaissance, spying, theft and assassination.

NPC mages are 2D4+2 levels of experience (Hades p.38), or as the GM sets. The highest level characters are incredibly dangerous, possess powerful magic, wield magic and rune weapons, and are likely to command a legion of gargoyles and gurgoyles. A mage can amass a fortune in magic items, gems and precious metals.

Habitat (Hades p.38): Hades, Rifts Earth, other Earth dimensions, the Three Galaxies, the Palladium World and other places across the Megaverse; prefers mountains, canyons and forest, but will fight anywhere.

Allies (Hades p.38): mages answer to gargoyle lords and serve Demon Lords, dark gods, and powerful Shifters, Summoners and other beings who wield real power, humans included - but they are ultimately out for themselves, and will deal with anyone who suits a hidden agenda. Of all the gargoyle species the mage is the most likely to leave the flock to build its own power base, crime network, secret lair, cult or kingdom elsewhere in the Megaverse.

Rivals and enemies (Hades p.38): most true supernatural beings; they hate vampires and detest most minions of Dyval, especially Deevils, Devilkins, Beasts and Serpents.
',
       updated_at = datetime('now')
 WHERE class_id = 'gargoyle-mage'
   AND instr(markdown, 'Combat is five PHYSICAL attacks per melee OR four MAGIC attacks.') > 0
   AND length(markdown) = 13482;

-- == gargoyle-lord ==
UPDATE imported_classes
   SET markdown = '---
id: gargoyle-lord
name: Gargoyle Lord
system: rifts
source_book: Rifts World Book 5: Triax and the NGR p.199-200
category: rcc
tags: [leader, shapeshifter, flyer, psionics]
xp_table: [0, 3001, 5001, 10001, 20001, 30001, 50001, 80001, 120001, 170001, 230001, 300001, 380001, 470001, 600001]
attribute_dice:
  IQ: "2d6+5"
  ME: "3d6+2"
  MA: "2d6+3"
  PS: "2d6+24"
  PP: "2d6+18"
  PE: "2d6+18"
  PB: "2d6+1"
  Spd: "4d6+10"
mdc_base: "1d4x100+300"
ppe_base: "6d6 + P.E."
bonuses:
  combat: { attacks_base: 6, initiative: 2, strike: 3, parry: 3, dodge: 3, perception: 1, pull_punch: 5, roll: 2 }
  saves: { horror_factor: 10, spell_magic: 3, ritual_magic: 3, psionics: 3, mind_control: 3, possession: 3, illusionary_magic: 3, faerie_magic: 3, curses: 3, insanity: 3, toxins_poisons: 3, harmful_drugs: 3, disease: 3, pain: 3, fatigue: 3 }
  at_level:
    - { level: 2, combat: { attacks: 1 } }
    - { level: 4, combat: { attacks: 1 } }
    - { level: 6, combat: { attacks: 1 } }
    - { level: 8, combat: { attacks: 1 } }
    - { level: 11, combat: { attacks: 1 } }
    - { level: 15, combat: { attacks: 1 } }
psionics:
  isp_base: "1d6x10 + M.E., +8 I.S.P. per level"
  powers: ["Electrokinesis", "Intuitive Combat", "Meditation", "Mind Block", "Presence Sense", "Sense Magic", "Telepathy", "Radiate Horror Factor", "Remote Viewing", "Resist Hunger", "Resist Fatigue", "Resist Thirst", "See Aura"]
  powers_starting: 3
  categories_allowed: ["Physical", "Sensitive"]
skills:
  occ_skills:
    - { name: "Climbing", base: 95, per_level: 0, note: "Climb 95%/90%, the second figure for rappelling." }
    - { name: "Detect Ambush", base: 45, per_level: 5, note: "+15%" }
    - { name: "Detect Concealment", base: 40, per_level: 5, note: "+15%" }
    - { name: "Dowsing", base: 30, per_level: 5, note: "+10%" }
    - { name: "Horsemanship: Exotic Animals", base: 45, per_level: 5, note: "Horsemanship: Exotic (+15%)." }
    - { name: "Intelligence", base: 52, per_level: 4, note: "+20%" }
    - { name: "Interrogation", base: 45, per_level: 5, note: "+15%" }
    - { name: "Tracking (people)", base: 40, per_level: 5, note: "+15%" }
    - { name: "Land Navigation", base: 46, per_level: 4, note: "+10%" }
    - { name: "Literacy: Native Language", base: 60, per_level: 5, note: "Literacy, native tongue: Demongogian (+20%)." }
    - { name: "Literacy: Dragonese/Elven", base: 40, per_level: 5, note: "Literacy other: Dragonese/Elven (+10%)." }
    - { name: "Lore: Psychics & Psionics", base: 40, per_level: 5, note: "+15%" }
    - { name: "Mathematics: Basic", base: 65, per_level: 5, note: "+20%" }
    - { name: "Prowl", base: 35, per_level: 5, note: "+10%" }
    - { name: "Public Speaking", base: 50, per_level: 5, note: "+20%" }
    - { name: "Seduction", base: 30, per_level: 3, note: "+10%" }
    - { name: "Swimming", base: 40, per_level: 5, note: "MINUS 10%." }
    - { name: "Wilderness Survival", base: 45, per_level: 5, note: "+15%" }
    - { name: "W.P. Sword", base: 0, per_level: 0 }
    - { name: "W.P. Whip", base: 0, per_level: 0 }
    - { choose: 1, categories: ["Weapon Proficiencies"], note: "W.P. one energy weapon of choice." }
    - { choose: 3, categories: ["Weapon Proficiencies"], note: "Three other W.P.s of choice (any)." }
  secondary_skills:
    count: 8
    note: "Eight additional secondary skills. Hades p.40 prints no exclusion and no bonus; World Book 5 excluded electrical, mechanical, medical and science and gave +5%."
restrictions:
  - "Horror Factor: 16 (17 when turned to stone)."
  - "Alignment: any, but usually Anarchist (40%), Aberrant (30%) or Miscreant (20%) (Hades p.38; World Book 5: any, usually anarchist or evil)."
  - "Size: 1D6+14 feet (15-20 feet) tall, weighing 1-2 tons (Hades p.38; World Book 5: over two tons)."
  - "Only gargoyle mages can learn magic. A gargoyle lord has P.P.E., powerful natural abilities and no spells."
  - "Speed flying is 2D4x10+30 (35-77 mph) (Hades p.38; World Book 5: 2D4x10+10); the stored Spd is the running speed of 4D6+10 (World Book 5: 5D6). In stone form flying speed and altitude are halved."
  - "In S.D.C. settings (Hades p.38): 1D6x10+40 + P.E. Hit Points, 3D4x10 S.D.C. and A.R. 14."
  - "One gargoyle in a hundred is a lord; one in 4,000 to 8,000 is the flock''s HIGH lord, effectively a general or royal duke, of 1D6+5 level. A Supreme Lord is effectively emperor of several million gargoyles and answers to a Demon Lord."
  - "Also known as Warlord, High Lord and Supreme Lord."
  - "Cybernetics and bionics: not possible."
natural_abilities:
  - name: "Metamorphosis: Living Stone"
    description: "Turns into living stone at will, three times per day, +1 at levels 3, 6, 9, 12, 15 and 20 (Hades p.40; World Book 5: three a day, no increase). Adds 200 M.D.C. (or 200 S.D.C. and A.R. 18 in S.D.C. settings) and 1D6 M.D. to punches and kicks; running Spd is reduced by one-third and flying Spd and altitude are halved. Lasts up to six hours per transformation. In stone form fire does no damage, Horror Factor is 17, and a flying tackle does 5D6 M.D."
  - name: "Invisibility at Will"
    description: "Turns invisible at will."
  - name: "Teleport Self"
    description: "Twice daily, range 2400 feet (732 m), 93% accuracy, 100% with direct line of sight (Hades p.38)."
  - name: "Magically Understands All Languages"
    description: "Magically understands and speaks all languages, but only at a base of 60% (Hades p.38). This replaces World Book 5''s Gargoyle, Dragonese and Gobblely at 98%, literacy in Dragonese/Elven at 88% and four other languages at +10%."
  - name: "Fire Breath"
    description: "4D6 M.D., range 90 feet (27.4 m), once per melee round; counts as one of the lord''s melee attacks."
  - name: "Flight"
    description: "Flies on massive bat wings at a flying speed of 2D4x10+30. Maximum altitude 25,000 feet (7620 m); silent glide (+10% Prowl); power dive (counts as three melee attacks, +4 to strike, Power Punch damage +10 M.D.); hover; glide-assisted leap of 100 feet (30.5 m). +6 to dodge while in flight (Hades p.40; World Book 5: +4) - conditional, so it is prose; the +3 dodge that applies always is stored."
  - name: "Superior Night and Day Vision"
    description: "Nightvision 4,000 feet (1219 m), and hawk-like day vision able to see a football-sized target two miles (3.2 km) away (Hades p.38)."
  - name: "Tail and Climbing"
    description: "The tail is not prehensile but can strike or trip an opponent. Climbs rocks and mountainous terrain as the Gargoyle."
  - name: "Bio-Regeneration"
    description: "Regenerates 4D6 M.D. every hour, and regrows a lost ear, horn, tail, finger, hand or foot in 18 hours, an arm, leg, eye, tongue or jaw in 36 hours (Hades p.38)."
  - name: "Impervious"
    description: "Impervious to fire and heat, and even magic fire does only half damage (none in stone form); impervious to disease and toxic gases; cannot be turned to stone by magic or the Gorgon''s glare (Hades p.40)."
  - name: "Mega-Damage Being"
    description: "Hit points and natural armour rating are the M.D.C. on Rifts Earth and in Hades."
  - name: "Natural Combat"
    description: "Six attacks per melee, +1 at levels 2, 4, 6, 8, 11 and 15 (Hades p.40). Punch, kick, wing strike, tail strike and head butt do Supernatural P.S. damage; a claw strike does an extra 2D6+3 M.D.; a horn butt an extra 1D6 M.D.; a bite 4D6 M.D. A flying tackle or ram does 3D6 M.D. (5D6 in stone form), has a 01-85% chance of knocking down an opponent under 30 feet (9.1 m) tall, who loses two attacks and initiative, and counts as two melee attacks. World Book 5: claw or punch 4D6 M.D., power punch 1D6x10, tail 3D6, bite 2D6, tackle 2D6 (+2D6 in stone) with a 75% knockdown costing one attack."
  - name: "Psionics"
    description: "I.S.P. 1D6x10 + M.E. attribute number, +8 per level (Hades p.40; World Book 5: 1D6x10 flat). Electrokinesis, Intuitive Combat, Meditation, Mind Block, Presence Sense, Sense Magic, Telepathy, Radiate Horror Factor, Remote Viewing, Resist Hunger, Resist Fatigue, Resist Thirst and See Aura, plus three of choice from the Physical or Sensitive category."
  - name: "Vulnerabilities"
    description: "Magic holy weapons do double damage. Rune and other magic weapons inflict their usual damage, and S.D.C. weapons made of stone do their S.D.C. damage as M.D. (a 2D6 S.D.C. stone weapon does 2D6 M.D.); in an S.D.C. setting stone weapons do double damage (Hades p.40)."
extraction_notes: |
  - Triax and the NGR, printed 199-200. The entry opens with a Data Note -
    "All other information is the same as the basic gargoyle".
  - RIFTS DIMENSION BOOK 10: HADES, PRINTED 38-40, IS NEWER AND IS TAKEN where
    it differs (standing ruling and DB10 ruling, 2026-12-03). The row keeps
    its World Book 5 source_book; each changed field names Hades and page and
    the old figure (row 13 ruling, 2026-12-04). Changed: Spd 4D6+10 (was
    5D6); flying 2D4x10+30 (was +10); size and weight; P.P.E. adds P.E. (was
    6D6); I.S.P. adds M.E. and 8 per level; five more psionic powers and three
    of choice from Physical or Sensitive (was eight, none of choice); +1
    Perception, +5 pull punch, +2 roll, +6 flight dodge (was +4); attacks +1
    at levels 2, 4, 6, 8, 11, 15; stone form uses rise with level; claw,
    horn, bite and tackle figures; immunities; vulnerabilities (new); the
    skill list (below); secondary skills without the exclusion or the +5%;
    life span 500-800 years, some to 1000 (was 300-500, the Gargoyle''s).
  - THE SKILL LIST IS HADES'' WHOLE. World Book 5 held Language: Gargoyle,
    Dragonese and Gobblely at 98, Literacy: Dragonese/Elven 88, four
    Language: Other at +10, Detect Ambush +10, Detect Concealment +10,
    Intelligence +12, Tracking +15, Wilderness Survival +15, Land Navigation
    +10, Prowl +5, Climbing +10, Swimming -10, W.P. Sword, one energy W.P. and
    three others. Hades replaces the languages with the magical 60%
    understanding and adds Dowsing, Horsemanship: Exotic, Interrogation,
    Literacy native Demongogian, Lore: Psychics & Psionics, Basic Math,
    Public Speaking, Seduction and W.P. Whip. Demongogian literacy is stored
    as Literacy: Native Language; the catalog has no Demongogian literacy row.
  - The book''s energy-weapon pick is a W.P. category group with a note, as
    World Book 5''s was: the catalog''s energy W.P.s are not one category.
  - "+3 ON ALL SAVING THROWS" IS WRITTEN OUT AS FOURTEEN KEYS; `horror_factor`
    takes its own +10 and `coma_death_pct` is excluded as a percentage.
  - THE BOOK WRITES ITS ATTRIBUTE DICE AS "24+2D6" AND THE APP''S GRAMMAR IS
    "2d6+24" - the same distribution.
  - Hades p.40 and World Book 5 both send player characters to the DRAGON''s
    experience table. The stored ladder was copied 2026-09-26 from
    dragon-hatchling (RUE printed 295) and still matches it, checked against
    production 2026-12-04.
  - `psionics.type` is deliberately absent, for the reason recorded on the
    Gargoyle.
  - The metamorphosis into living stone is a natural ability rather than a
    variant: it is turned on and off, and a pool bonus applied
    unconditionally would hand the lord 200 M.D.C. it only sometimes has.
---

# Gargoyle Lord

## Lore

Gargoyle lords are the natural leaders of the gargoyle race: smarter, stronger, more charismatic and more formidable than their lesser brethren. They have a good head for military strategy and tactics and for organisation, and possess powers not shared by others of their kind - most notably a greater range of psionics and metamorphosis into living stone. A lord is considered to be of royal heritage and an elite warrior, and either sex can rule.

One out of every hundred gargoyles is a lord. One out of every 4,000 to 8,000 is recognised as the flock''s high lord: effectively a general or royal duke. The ultimate leader of any massive flock is an experienced lord or mage elevated to high lord, and a Supreme Lord is effectively the emperor of several million gargoyles and answers to a Demon Lord. Lords and mages also rule and lead gurgoyles.

A gargoyle lord looks like a winged gargoyle except that it ranges in colour from light green to emerald, has a pair of large horns at the top of its head, 3-5 small horns running down both sides of the face from cheek to lower jaw, and two more protruding from the chin.

Disposition (Hades p.38): a natural leader; decisive, resourceful and ruthless. Every other member of the gargoyle race respects, fears and obeys the lords, even the gargoylites.

## GM Notes

Average life span is 500-800 years, and some live to a thousand (Hades p.38; World Book 5 gave the Gargoyle''s 300-500).

NPC lords are 1D6+3 levels; high lords are 1D6+5 (Hades p.40). The Supreme (or Ultimate) Lord is usually 9th level or higher and commands an entire flock of 4D4x100,000, sometimes double that. Lords are likely to command a legion of gargoyles and gurgoyles, scores of gargoylites and gargoyle mages, and may command other Sub-Demons, the Fallen, slave armies and occasionally Lesser Demons. They can amass a treasure trove of weapons, armour, artifacts, gems, precious metals and the occasional magic item.

Habitat (Hades p.40): Hades, Rifts Earth, other Earth dimensions, the Three Galaxies, the Palladium World and other places across the Megaverse; prefers mountains, canyons and subterranean environments, but will fight anywhere.

Allies (Hades p.40): even a gargoyle lord answers to one of the Demon Lords, Dukes or Princes of Hell. Lords may serve other masters in need of demonic foot soldiers - the Splugorth, dark gods, powerful Shifters, Summoners and other mages - and accept non-humans, giants, mutant animals and Lesser Demons who accept the lord as leader. Always loyal to their tribe or flock.

Rivals and enemies (Hades p.40): resentful and envious of most greater supernatural beings; they hate vampires and other Sub-Demons, detest most minions of Dyval, especially Dire Harpies, Beasts, Serpents and Deevil Lords, and dislike those who use magic and words rather than fists and weapons.
',
       updated_at = datetime('now')
 WHERE class_id = 'gargoyle-lord'
   AND instr(markdown, 'Speaks four other languages (+10%).') > 0
   AND length(markdown) = 9849;

-- Read the result back. A guard that matched nothing must fail here, not pass.
SELECT 'all 2 classes carry their new text' AS assertion, count(*) AS got, 2 AS want
  FROM imported_classes
 WHERE (class_id = 'gargoyle-mage' AND instr(markdown, 'HADES, PRINTED 37-38, IS NEWER AND IS TAKEN') > 0)
    OR (class_id = 'gargoyle-lord' AND instr(markdown, 'HADES, PRINTED 38-40, IS NEWER AND IS TAKEN') > 0);
SELECT 'none still carries the sentence it replaced' AS assertion, count(*) AS got, 0 AS want
  FROM imported_classes
 WHERE (class_id = 'gargoyle-mage' AND instr(markdown, 'Combat is five PHYSICAL attacks per melee OR four MAGIC attacks.') > 0)
    OR (class_id = 'gargoyle-lord' AND instr(markdown, 'Speaks four other languages (+10%).') > 0);
SELECT 'no CR in any of them' AS assertion, count(*) AS got, 0 AS want
  FROM imported_classes
 WHERE class_id IN ('gargoyle-mage', 'gargoyle-lord') AND instr(markdown, char(13)) > 0;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~457-hades-gargoyle-mage-lord-classes-fix.sql');
