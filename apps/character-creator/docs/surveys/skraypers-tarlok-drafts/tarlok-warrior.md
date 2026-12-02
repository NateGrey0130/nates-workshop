---
id: tarlok-warrior
name: Tarlok Warrior
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.11-17
category: rcc
tags: [combat]
men_of_arms: false
attribute_dice: { IQ: "3d6", ME: "2d6+8", MA: "2d6", PS: "3d6+18", PP: "2d6+10", PE: "2d6+10", PB: "1d4", Spd: "2d6+10" }
hit_points_base: "P.E. + 2d6+20"
mdc_from_hp_sdc: true
ppe_base: "5d6"
horror_factor: 14
psionics_allowed: false
xp_table: [0, 2121, 4241, 8481, 16961, 24961, 34961, 49961, 69961, 94961, 129961, 179961, 229961, 279961, 329961]
bonuses:
  combat: { attacks_base: 4, initiative: 1, strike: 1, parry: 1, dodge: 1, pull_punch: 1 }
  saves: { coma_death_pct: 10, possession: 1 }
  pools: { sdc: "2d6x2+40" }
  at_level:
    - { level: 2, combat: { strike: 1, disarm: 1, pull_punch: 1, roll: 2, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 3, combat: { initiative: 1, parry: 1, dodge: 1 } }
    - { level: 4, combat: { strike: 1, disarm: 1, pull_punch: 1, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 5, combat: { initiative: 1, pull_punch: 1 }, saves: { horror_factor: 1 } }
    - { level: 6, combat: { strike: 1, parry: 1, dodge: 1, disarm: 1, pull_punch: 1, roll: 2, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 7, combat: { initiative: 1 }, saves: { coma_death_pct: 5 } }
    - { level: 8, combat: { strike: 1, parry: 1, dodge: 1, disarm: 1, pull_punch: 1, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 9, combat: { initiative: 1 }, saves: { possession: 1, horror_factor: 1 } }
    - { level: 10, combat: { pull_punch: 1, roll: 2, attacks: 1 }, saves: { coma_death_pct: 5, horror_factor: 1 } }
    - { level: 11, combat: { initiative: 1, parry: 1, dodge: 1 } }
    - { level: 12, combat: { strike: 1, disarm: 1, pull_punch: 1, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 13, combat: { initiative: 1 }, saves: { coma_death_pct: 5 } }
    - { level: 14, combat: { parry: 1, dodge: 1, pull_punch: 1, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 15, combat: { initiative: 1, strike: 1, disarm: 1 }, saves: { coma_death_pct: 5, possession: 1, horror_factor: 1 } }
skills:
  occ_skills:
    - { name: "Mathematics: Basic", base: 45, per_level: 5, note: "Females take Mathematics: Basic with no bonus; the male variant restates it at +10%." }
  secondary_skills:
    count: 3
equipment_starting:
  - { item_id: "byomer-axe", qty: 1 }
  - { item_id: "e-clip", qty: 8, note: "Four E-clips each for the energy pistol and the energy rifle." }
  - { item_id: "jet-pack", qty: 1 }
  - { item_id: "uniform", qty: 1 }
  - { item_id: "utility-belt", qty: 1 }
  - { item_id: "backpack", qty: 1 }
  - { item_id: "gas-mask", qty: 1 }
  - { item_id: "hand-held-communicator", qty: 1 }
  - { item_id: "canteen", qty: 1 }
variants:
  - id: male
    name: "Tarlok Warrior (Male)"
    skill_overrides:
      - { name: "Mathematics: Basic", base: 55, per_level: 5, note: "Math: Basic (+10%), Tarlok Infantry Training." }
    skills_additional:
      occ_skills:
        - { name: "Literacy: Native Language", base: 60, per_level: 5, note: "Literacy: Tarlok (+20%)." }
        - { name: "Radio: Basic", base: 65, per_level: 5, note: "+20%" }
        - { name: "Jet Packs", base: 62, per_level: 4, note: "Pilot: Jet Pack (+20%)." }
        - { name: "Hover Craft (ground)", base: 60, per_level: 5, note: "Pilot: Hover Craft (+10%)." }
        - { name: "Military Etiquette", base: 55, per_level: 5, note: "+20%" }
        - { name: "Climbing", base: 50, per_level: 5, note: "+10%" }
        - { choose: 2, categories: ["Physical"], note: "Physical: two skills of choice." }
        - { name: "W.P. Axe", base: 0, per_level: 0 }
        - { name: "W.P. Energy Pistol", base: 0, per_level: 0 }
        - { name: "W.P. Energy Rifle", base: 0, per_level: 0 }
        - { choose: 2, categories: ["Weapon Proficiencies"], note: "W.P.: two ancient weapons of choice. The catalog does not separate ancient from modern." }
        - { choose: 2, categories: ["Weapon Proficiencies"], note: "W.P.: two modern weapons of choice." }
        - { choose: 4, categories: ["Communications", "Electrical", "Espionage", "Mechanical", "Medical", "Military", "Physical", "Pilot", "Rogue", "Wilderness", "Weapon Proficiencies"], note: "Male MOS (Military Operations Specialty): four skills from ONE of these categories (or one Heroes Unlimited skill program); Pilot may draw on Basic and Advanced and also gives two Pilot Related skills. At age 100 or 6th level, whichever comes first, a second MOS or four more skills in the same MOS, starting at level one proficiency. In Rifts the Tarlok may instead take a military or Men at Arms O.C.C. other than Juicers, Crazies and Cyber-Knights." }

  - id: female
    name: "Tarlok Warrior (Female)"
    hit_points_base: "P.E. + 2d6+20"
    bonuses:
      combat: { attacks_base: 2, strike: 1, parry: 1, dodge: 1, disarm: 1, pull_punch: 2, roll: 3 }
      saves: { coma_death_pct: 10, possession: 1 }
      at_level:
        - { level: 2, saves: { horror_factor: 1 } }
        - { level: 3, combat: { initiative: 1, strike: 1, parry: 1, dodge: 1, attacks: 1 } }
        - { level: 4, saves: { horror_factor: 1 } }
        - { level: 6, combat: { initiative: 1, parry: 1, dodge: 1, attacks: 1 }, saves: { horror_factor: 1 } }
        - { level: 7, combat: { strike: 1 }, saves: { coma_death_pct: 5 } }
        - { level: 8, saves: { horror_factor: 1 }, combat: { attacks: 1 } }
        - { level: 9, combat: { initiative: 1, parry: 1, dodge: 1 }, saves: { possession: 1 } }
        - { level: 10, combat: { strike: 1, attacks: 1 }, saves: { coma_death_pct: 5, horror_factor: 1 } }
        - { level: 12, combat: { initiative: 1, parry: 1, dodge: 1 }, saves: { horror_factor: 1 } }
        - { level: 13, combat: { strike: 1, attacks: 1 }, saves: { coma_death_pct: 5 } }
        - { level: 15, combat: { initiative: 1, strike: 1, parry: 1, dodge: 1, attacks: 1 }, saves: { coma_death_pct: 5, possession: 1, horror_factor: 1 } }
    skills_additional:
      occ_skills:
        - { choose: 1, categories: ["Pilot"], note: "One non-military piloting skill (typically a hover vehicle)." }
        - { choose: 3, categories: ["Domestic"], note: "Three Domestic skills." }
        - { choose: 3, categories: ["Technical"], note: "Three Technical skills." }
        - { choose: 2, from: ["Language: Other"], note: "Speaks two languages of choice." }

natural_abilities:
  - { name: "Natural Body Armor", description: "Bony plates, tough hide and thick muscle form a natural exoskeleton that thickens with age. Male: A.R. 13 +1 for every 50 years of age beyond 50 (A.R. 14 at 100, 15 at 150). Female: A.R. 11 +1 for every 60 years of age. Male S.D.C. is two points per year of age, female 1.5 per year, plus S.D.C. from physical skills. Attacks on the fins along the head, neck and spine do half damage, including attacks from behind (the critical strike from behind or by surprise does not count). A.R. does not apply in a Mega-Damage setting like Rifts, where the Tarlok is a Mega-Damage creature and Hit Points and S.D.C. combine into one M.D.C. total for the main body. Optional M.D.C. by location: main head fin 20% of the main body, secondary fins and spikes 15%, head 30%, each leg 40%, each arm 30%, each hand 20%. A G.M. may convert S.D.C. and H.P. to M.D.C. two to one instead of one to one where one to one is too powerful." }
  - { name: "Grows Stronger with Age", description: "A male's attributes improve for each 30 years of age beyond 25: +1 M.E., +1 P.E. or P.P. (alternating as chosen), +2 Spd and +2 P.S. Hit Points are the P.E. attribute number +1 per year of age, and S.D.C. two per year of age plus physical skills. A player character starts at 20+2D6 years of age, before any of these increases. From age 270 the body declines: for every 15 years past 270, -1 A.R., -1 M.E. and P.E., -2 P.S., P.P. and Spd, -20 S.D.C. and -20 Hit Points (each -20 M.D.C. in Rifts), and the elder's Sleg is half as potent; by age 290 there is a 01-88% chance a male produces no Sleg. Age increases are not added by the sheet." }
  - { name: "Supernatural Strength", description: "Tarlok P.S. is supernatural in any setting. In Heroes Unlimited or any S.D.C. setting it equals the Major super ability Supernatural Strength using only the P.S. from attributes, skills and age; in a Mega-Damage setting like Rifts, punches and kicks inflict M.D. per the standard Supernatural P.S. table." }
  - { name: "Head Butt and Gore", description: "The bony fins, spines and spikes of the head and face can butt, jab and gore: a head butt does supernatural punch damage +1D6. The tusks and canine teeth bite and gore, and the elbow and arm spikes jab, gore and deflect attacks. The thick skull and the air sacks cushioning the brain protect against concussion." }
  - { name: "Dual Respiratory System", description: "Tiny nostrils below the lower lip give a sense of smell slightly better than a human's; two large air intake valves on each side of the neck oxygenate the muscles. Tires at one tenth the human rate and recovers from fatigue 20 times faster, equal to the minor super ability Extraordinary Physical Endurance, whose bonuses are already in the Tarlok stats. Can hold the breath for 10+1D6 minutes and survive depths of 500 feet (152 m)." }
  - { name: "Two Hearts", description: "If one heart is damaged or destroyed it shuts down and the other carries the load. The survivor is impaired for life: P.E., P.P. and Spd reduced by 20%, tires five times slower than humans and recovers only 10 times faster, and 1D6x10 years are lost from the life span." }
  - { name: "The King Finger", description: "Males grow a third, middle finger that is roughly equal to the other two around age 70 and keeps growing, a mark of age and power. Its deliberate amputation by an elder brands a traitor for life; it does not grow back." }
  - { name: "Sleg: Natural Healing", description: "A gland under the tongue secretes Sleg, a blue healing fluid, during combat or once more than 35% of S.D.C. or H.P. is lost. Spread on a wound it stops bleeding in 5 seconds, gels within one melee round and forms a rubbery film after another, at which point that application restores 1D6 S.D.C. and the wound heals completely in 1D4+2 days, restoring all S.D.C. and Hit Points. It heals burns, rashes, bruises and minor cuts in 1D4 days and fills holes in the natural armor, healing it within a further 1D4 days. Females can secrete up to four gallons (15 liters) at will; males only when injured or in sustained combat. A Recovery Tub of Sleg and healing solution restores 20% of H.P. and/or S.D.C. per 12 hours. On humans it is only a liquid bandage. Equal to the minor super ability Healing Factor." }
  - { name: "Endurance and Leaping", description: "Can run without pause or exhaustion for two hours. Leaps up to 20 feet (6 m) lengthwise and 12 feet (3.6 m) high, +2 feet (0.6 m) per level of experience; +20% with a running start, -20% from a standing position. Dislikes water but can learn to swim." }
  - { name: "Artificial Armor Penalty", description: "Artificial body armor gives -20% to most physical skills (prowl, climb, swim, gymnastics and the like) and -10% to skills needing touch and manual dexterity (pick pockets, palming, computer operation, mechanical work). Young warriors under 80 are commonly issued partial or full suits; many refuse them unless ordered or the environment is toxic." }
special_abilities:
  - { name: "Tarlok Martial Arts (Male)", description: "The Tarlok's own hand to hand combat; its bonuses and attacks are in the class bonuses. Critical Strike (double damage) from behind, by surprise attack and on a natural 18, 19 or 20. Death Blow on a natural, unmodified 17-20. Knock Out/Stun on a natural, unmodified 18, 19 or 20, announced beforehand. Disarm, Entangle, Paired Weapons and all types of kicks. Body Flip/Judo-style throw: 2D6 damage (M.D. in Rifts), and the victim loses initiative and two melee attacks. Karate-style punch: 2D6 +P.S. bonus (Rifts: 1D6 plus the normal supernatural M.D. of a punch). Karate-style kick: 3D6 +P.S. bonus (Rifts: 2D6 M.D. plus the normal supernatural M.D. of a punch)." }
  - { name: "Tarlok Martial Arts (Female)", description: "Critical Strike (double damage) from behind, by surprise attack and on a natural 19 or 20. Death Blow on a natural, unmodified 19 or 20. Disarm, Entangle, Paired Weapons. Body Flip/Judo-style throw: 2D6 damage (M.D. in Rifts), and the victim loses initiative and two melee attacks. Females have no psionic abilities." }
trackable_resources: []
restrictions:
  - "Alignment: Aberrant (55%), anarchist (15%), miscreant (15%), diabolic (10%), others (5%)."
  - "Magic: none; the Tarlok know nothing about magic and have no interest in it. Psionics: none (only Tarbulls and Dreadmasters have psionic powers)."
  - "Cybernetics: implants and bionics are reserved for Special Forces and medical prosthetics; most Tarlok refuse artificial augmentation. The Tarlok shy away from power armor, bionics and robots."
  - "In Rifts a female may take most Scholar or Adventurer O.C.C.s, except the Wilderness Scout. About 33% of females over 200 join the military in non-combat roles: two MOS from Communications, Electrical, Mechanical, Medical, Rogue, Science and Technical, at level two proficiency."
  - "Player characters start at first or second level, aged 20+2D6. A Tarlok player character who stands against his own people is a traitor to his race: if captured he is branded by having the king finger cut off, enslaved, beaten and, if he remains trouble, tortured and executed. Known traitors working with freedom fighters are hunted as Public Enemies Number One."
  - "Also issued: Loksuit environmental combat armor (A.R. 18, 230 S.D.C. or 115 M.D.C.; the tarlok-loksuit vehicle row), an energy pistol and an energy rifle of choice, and a large S.D.C. sword (3D6) and/or dagger (2D6). Money: the Military provides for every need in a Spartan way."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 11-17 (cache p011-p017, page_offset 0, OCR of a scan). Every number checked against renders of printed 11-17 and 160; the one disagreement with the earlier draft, the male's Math: Basic (+10%), is restated on the male variant through skill_overrides at 55. Experience: the printed 160 'Average & Tarlok/Lokdog' table, stored as each band's lower bound (the 15th band's printed upper bound, 389,961, is not stored). The male and the female are variants because the book prints one R.C.C. with sex-split attacks, combat bonuses, skills and body armor; the parent block is the male, the female variant restates its own bonuses ladder. Hit Points (P.E. +1 per year of age) and S.D.C. (two per year, 1.5 for a female) depend on age, which the app does not roll: they are stored for the player-character starting age of 20+2D6 as P.E. + 2d6+20 and an S.D.C. pool bonus of 2d6x2+40, rolled independently of each other, and the female keeps the male S.D.C. figure (her 1.5 per year is prose). In Rifts H.P. and S.D.C. combine into M.D.C. (mdc_from_hp_sdc). A.R., age increases and old-age decline are prose. Tarlok Martial Arts is modelled in the class bonuses (attacks_base 4, +1 at 2-14 even levels; the printed per-level combat ladder), not as a catalog Hand to Hand row, because the style's bonuses differ by sex and are halved for the Shertar. Horror Factor 14, +1 at ages 150, 200 and 250 (printed 16); the sheet does not add it. Secondary skills 1D4+1 stored as 3 (the count must be a number). The MOS rule 'four from ONE category' is not enforced; the choice group offers the union and says so. Literacy: Tarlok is Literacy: Native Language; Pilot: Jet Pack is Jet Packs; Pilot: Hover Craft is Hover Craft (ground). Female Tarlok skills carry no stated bonuses and her equipment is not stated separately, so the soldier's kit is shared."
---

## Lore

The Tarlok are a race bred by eons of war: huge, armored, long-lived humanoids from the planet Vuulok who grow stronger, tougher and more heavily plated the longer they live. A male can live to 350 and females to about 320, though most males die in combat. Their military society rules a growing empire in the Charizolon System, and four in five males serve in it. The average warrior, or Lokdog, is 8-9 feet tall and weighs 450-600 pounds.

## Random Age and Experience (NPC)

For the average male Tarlok warrior/grunt: 01-25 22 to 50 years old, 2nd or 3rd level; 26-50 90 +1D4x10 years, 4th-6th level; 51-75 130 +2D4x10 years, 1D4+5 level; 76-00 150 +2D4x10 years, 1D4+7 level.

For the average male Tarlok officer: 01-25 50-100 years old, 3rd-5th level; 26-50 130 +1D4x10 years, 6th-8th level; 51-75 170 +2D4x10 years, 1D4+7 level; 76-00 230 +2D4x10 years (Prime Elder), 1D4+9 level.

Most Tarlok over 70 are 4th to 10th level; rank is usually won on merit in combat.

## GM Notes

The Random Age table is for quick NPC soldiers; a G.M. may assign the level that fits the character's rank. Horror Factor 14, +1 at ages 150, 200 and 250 (printed 16); the sheet does not add it. A Tarlok player character who stands against his own people is a traitor to his race: if captured he is branded by having the king finger cut off, enslaved, beaten and, if he remains trouble, tortured and executed. Known traitors working with freedom fighters are hunted as Public Enemies Number One.
