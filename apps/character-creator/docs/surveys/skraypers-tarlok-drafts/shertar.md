---
id: shertar
name: Shertar
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.20-21
category: rcc
tags: [scholar, tech]
men_of_arms: false
attribute_dice: { IQ: "3d6", ME: "2d6+8", MA: "2d6", PS: "3d6+18", PP: "2d6+10", PE: "2d6+10", PB: "1d4", Spd: "2d6+10" }
hit_points_base: "P.E. + 2d6+20"
mdc_from_hp_sdc: true
ppe_base: "5d6"
horror_factor: 14
psionics_allowed: false
xp_table: [0, 2301, 4601, 9201, 18401, 26801, 36901, 51101, 71201, 100301, 140401, 196501, 250601, 300701, 350801]
bonuses:
  attributes: { IQ: 2, MA: "1d6", ME: "1d4", PS: "-2d4", PE: "-1d4" }
  combat: { attacks_base: 2, pull_punch: 2 }
  saves: { coma_death_pct: 5 }
  pools: { sdc: "2d6+20" }
  at_level:
    - { level: 2, combat: { strike: 1, pull_punch: 1, roll: 1, attacks: 1 } }
    - { level: 3, combat: { initiative: 1, parry: 1, dodge: 1 } }
    - { level: 4, combat: { disarm: 1, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 5, combat: { pull_punch: 1 } }
    - { level: 6, combat: { strike: 1, roll: 1, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 7, combat: { initiative: 1 }, saves: { coma_death_pct: 2 } }
    - { level: 8, combat: { parry: 1, dodge: 1, disarm: 1, pull_punch: 1, attacks: 1 } }
    - { level: 9, saves: { possession: 1, horror_factor: 1 } }
    - { level: 10, combat: { roll: 1, attacks: 1 }, saves: { coma_death_pct: 3 } }
    - { level: 11, combat: { initiative: 1 } }
    - { level: 12, combat: { strike: 1, pull_punch: 1, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 13, saves: { coma_death_pct: 2 } }
    - { level: 14, combat: { parry: 1, dodge: 1, attacks: 1 } }
    - { level: 15, combat: { initiative: 1, disarm: 1 }, saves: { coma_death_pct: 3, horror_factor: 1 } }
skills:
  occ_skills:
    - { name: "Mathematics: Basic", base: 75, per_level: 5, note: "+30%" }
    - { name: "Mathematics: Advanced", base: 75, per_level: 5, note: "+30%" }
    - { name: "Radio: Basic", base: 75, per_level: 5, note: "+30%" }
    - { name: "Literacy: Native Language", base: 70, per_level: 5, note: "Literacy: Tarlok (+30%)." }
    - { name: "Language: Native Tongue", base: 98, per_level: 0, note: "Tarlok at 98%." }
    - { choose: 3, from: ["Language: Other"], bonus: 20, note: "Three languages of choice (+20%)." }
    - { name: "Tarlok History", base: 40, per_level: 5, note: "+20%" }
    - { name: "Military Etiquette", base: 45, per_level: 5, note: "+10%" }
    - { name: "Interrogation", base: 45, per_level: 5, note: "+15%" }
    - { choose: 2, categories: ["Pilot"], bonus: 10, note: "Pilot: two of choice (+10%)." }
    - { name: "Computer Operation", base: 70, per_level: 5, note: "+30%" }
    - { name: "Computer Programming", base: 50, per_level: 5, note: "+20%" }
    - { name: "Computer Hacking", base: 30, per_level: 5, note: "+15%" }
    - { name: "Climbing", base: 45, per_level: 5, note: "+5%" }
    - { name: "W.P. Axe", base: 0, per_level: 0 }
    - { name: "W.P. Energy Rifle", base: 0, per_level: 0 }
    - { choose: 1, categories: ["Weapon Proficiencies"], note: "W.P. of choice (any)." }
    - { choose: 4, categories: ["Communications", "Military"], bonus: 10, note: "MOS one: four skills from Communications (+15%) or Military (+10%). The group adds 10%; add the other 5% by hand on a Communications pick." }
    - { choose: 4, categories: ["Electrical", "Mechanical", "Pilot", "Pilot Related"], bonus: 15, note: "MOS two: four skills from Engineering, Electrical and/or Mechanical (+20%), or Piloting/Pilot Related (+15%). The group adds 15%; add the other 5% by hand on an engineering pick." }
    - { choose: 4, categories: ["Science", "Medical"], bonus: 20, note: "MOS three: four skills from Science or Medical (+20%). Genetic Engineering may be taken as a Science or Medical skill; Shertar take it at +20% (requires Biology, Chemistry and Pathology)." }
  secondary_skills:
    count: 4
    schedule: [{ level: 3, count: 1 }, { level: 6, count: 1 }, { level: 9, count: 1 }, { level: 12, count: 1 }]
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
natural_abilities:
  - { name: "Natural Body Armor", description: "Bony plates, tough hide and thick muscle form a natural exoskeleton that thickens with age. Reduced: A.R. 11 +1 for every 50 years of age above 50 (A.R. 12 at 100, 13 at 150). S.D.C. is only one point per year of age, plus S.D.C. from physical skills. Shertar trim and shave their fins, spikes and spines but keep the king finger. Attacks on the fins along the head, neck and spine do half damage, including attacks from behind (the critical strike from behind or by surprise does not count). A.R. does not apply in a Mega-Damage setting like Rifts, where the Tarlok is a Mega-Damage creature and Hit Points and S.D.C. combine into one M.D.C. total for the main body. Optional M.D.C. by location: main head fin 20% of the main body, secondary fins and spikes 15%, head 30%, each leg 40%, each arm 30%, each hand 20%. A G.M. may convert S.D.C. and H.P. to M.D.C. two to one instead of one to one where one to one is too powerful." }
  - { name: "Grows Stronger with Age", description: "A male's attributes improve for each 30 years of age beyond 25: +1 M.E., +1 P.E. or P.P. (alternating as chosen), +2 Spd and +2 P.S. Hit Points are the P.E. attribute number +1 per year of age, and S.D.C. two per year of age plus physical skills. A player character starts at 20+2D6 years of age, before any of these increases. From age 270 the body declines: for every 15 years past 270, -1 A.R., -1 M.E. and P.E., -2 P.S., P.P. and Spd, -20 S.D.C. and -20 Hit Points (each -20 M.D.C. in Rifts), and the elder's Sleg is half as potent; by age 290 there is a 01-88% chance a male produces no Sleg. Age increases are not added by the sheet." }
  - { name: "Supernatural Strength", description: "Tarlok P.S. is supernatural in any setting. In Heroes Unlimited or any S.D.C. setting it equals the Major super ability Supernatural Strength using only the P.S. from attributes, skills and age; in a Mega-Damage setting like Rifts, punches and kicks inflict M.D. per the standard Supernatural P.S. table." }
  - { name: "Dual Respiratory System", description: "Tiny nostrils below the lower lip give a sense of smell slightly better than a human's; two large air intake valves on each side of the neck oxygenate the muscles. Tires at one tenth the human rate and recovers from fatigue 20 times faster, equal to the minor super ability Extraordinary Physical Endurance, whose bonuses are already in the Tarlok stats. Can hold the breath for 10+1D6 minutes and survive depths of 500 feet (152 m)." }
  - { name: "Two Hearts", description: "If one heart is damaged or destroyed it shuts down and the other carries the load. The survivor is impaired for life: P.E., P.P. and Spd reduced by 20%, tires five times slower than humans and recovers only 10 times faster, and 1D6x10 years are lost from the life span." }
  - { name: "The King Finger", description: "Males grow a third, middle finger that is roughly equal to the other two around age 70 and keeps growing, a mark of age and power. Its deliberate amputation by an elder brands a traitor for life; it does not grow back." }
  - { name: "Sleg: Natural Healing", description: "A gland under the tongue secretes Sleg, a blue healing fluid, during combat or once more than 35% of S.D.C. or H.P. is lost. Spread on a wound it stops bleeding in 5 seconds, gels within one melee round and forms a rubbery film after another, at which point that application restores 1D6 S.D.C. and the wound heals completely in 1D4+2 days, restoring all S.D.C. and Hit Points. It heals burns, rashes, bruises and minor cuts in 1D4 days and fills holes in the natural armor, healing it within a further 1D4 days. Females can secrete up to four gallons (15 liters) at will; males only when injured or in sustained combat. A Recovery Tub of Sleg and healing solution restores 20% of H.P. and/or S.D.C. per 12 hours. On humans it is only a liquid bandage. Equal to the minor super ability Healing Factor." }
  - { name: "Endurance and Leaping", description: "Can run without pause or exhaustion for two hours. Leaps up to 20 feet (6 m) lengthwise and 12 feet (3.6 m) high, +2 feet (0.6 m) per level of experience; +20% with a running start, -20% from a standing position. Dislikes water but can learn to swim." }
  - { name: "Artificial Armor Penalty", description: "Artificial body armor gives -20% to most physical skills (prowl, climb, swim, gymnastics and the like) and -10% to skills needing touch and manual dexterity (pick pockets, palming, computer operation, mechanical work). Young warriors under 80 are commonly issued partial or full suits; many refuse them unless ordered or the environment is toxic." }
special_abilities:
  - { name: "Tarlok Martial Arts (Shertar)", description: "Shertar reduce every Tarlok Martial Arts combat bonus by half and attacks per melee by two; the halved bonuses and attacks are in the class bonuses. The Tarlok's own hand to hand combat; its bonuses and attacks are in the class bonuses. Critical Strike (double damage) from behind, by surprise attack and on a natural 18, 19 or 20. Death Blow on a natural, unmodified 17-20. Knock Out/Stun on a natural, unmodified 18, 19 or 20, announced beforehand. Disarm, Entangle, Paired Weapons and all types of kicks. Body Flip/Judo-style throw: 2D6 damage (M.D. in Rifts), and the victim loses initiative and two melee attacks. Karate-style punch: 2D6 +P.S. bonus (Rifts: 1D6 plus the normal supernatural M.D. of a punch). Karate-style kick: 3D6 +P.S. bonus (Rifts: 2D6 M.D. plus the normal supernatural M.D. of a punch)." }
trackable_resources: []
restrictions:
  - "Male. Alignment: basically the same as the average Tarlok."
  - "Magic: none. Psionics: none."
  - "Cybernetics: typically none because Tarlok society frowns on them, but Shertar special operatives and officers may have 2-6 implants or minor bionics (one bionic hand or arm with 1-3 concealed weapons, implants, sensors or optics)."
  - "Civilian Shertar replace half the military skills (especially W.P., Physical and Espionage) with engineering, computer, science and technical skills; not modelled, by hand."
  - "Player characters start at first or second level, aged 20+2D6. A Tarlok player character who stands against his own people is a traitor to his race: if captured he is branded by having the king finger cut off, enslaved, beaten and, if he remains trouble, tortured and executed. Known traitors working with freedom fighters are hunted as Public Enemies Number One."
  - "Standard equipment: the usual soldier gear plus tools for their MOS and access to Military computers and laboratories. Money: the Military provides for every need. Maximum rank: UnderChief (DreadChief or TekChief), though few rise above Warlor Gar."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 20-21 (cache p020-p021, page_offset 0, OCR of a scan); every number checked against renders of printed 12-16, 20-21 and 160, which agreed. Rolled as the average male Tarlok with the printed modifiers: +2 I.Q., +1D6 M.A., +1D4 M.E., -2D4 P.S., -1D4 P.E., +2 pull punch; A.R. 11 and one S.D.C. per year of age, stored for the starting age 20+2D6 as an S.D.C. pool bonus of 2d6+20. 'Reduce all Tarlok Martial Arts combat bonuses by half and attacks per melee by two': the male ladder is halved cumulatively, rounded down at each level (including its saves), and attacks_base is 2 with the male's +1 at even levels. The three MOS groups carry one bonus each; where a group's two categories print different bonuses the lower is stored and the note says to add the difference. Secondary skills 1D4+2 stored as 4. Average NPC level 1D4+5. Experience: the printed 160 'Shertar & Tarbull' table, stored as each band's lower bound. Horror Factor 14, +1 at ages 150, 200 and 250 (printed 16); the sheet does not add it."
---

## Lore

The Shertar are the Tarlok intelligentsia, a movement some seven and a half centuries old of Tarlok who treat the body as a temple, trim away their fins and spines, and turn the race's fury toward science, medicine and engineering. They make up about half of the Tarlok who do not join the military. Their geneticists created the Tarlok plague virus, the Dreadlor and the Teklok, and they are feared on the slave planets for their experiments and their inventive interrogations. Other Tarlok call them Snips and treat them as second-class citizens, yet they stay fiercely loyal to the Empire.

## GM Notes

Average NPC level: 1D4+5. Horror Factor 14, +1 at ages 150, 200 and 250 (printed 16); the sheet does not add it.
