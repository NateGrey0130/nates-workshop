---
id: tarbull
name: Tarbull
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.17-19
category: rcc
tags: [combat]
men_of_arms: false
attribute_dice: { IQ: "3d6", ME: "2d6+8", MA: "2d6", PS: "3d6+18", PP: "2d6+10", PE: "2d6+10", PB: "1d4", Spd: "2d6+10" }
hit_points_base: "P.E. + 2d6+20"
mdc_from_hp_sdc: true
ppe_base: "5d6"
horror_factor: 14
xp_table: [0, 2301, 4601, 9201, 18401, 26801, 36901, 51101, 71201, 100301, 140401, 196501, 250601, 300701, 350801]
bonuses:
  attributes: { ME: "1d4", PS: "2d6", PE: "1d4" }
  combat: { attacks_base: 4, initiative: 2, pull_punch: 3, strike: 1, parry: 1, dodge: 1 }
  saves: { coma_death_pct: 10, possession: 1 }
  pools: { sdc: "2d6x2+40", hp: "2d6" }
  at_level:
    - { level: 2, combat: { strike: 1, disarm: 1, pull_punch: 1, roll: 2, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 3, combat: { initiative: 1, parry: 1, dodge: 1, attacks: 1 } }
    - { level: 4, combat: { strike: 1, disarm: 1, pull_punch: 1, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 5, combat: { initiative: 1, pull_punch: 1 }, saves: { horror_factor: 1 } }
    - { level: 6, combat: { strike: 1, parry: 1, dodge: 1, disarm: 1, pull_punch: 1, roll: 2, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 7, combat: { initiative: 1 }, saves: { coma_death_pct: 5 } }
    - { level: 8, combat: { strike: 1, parry: 1, dodge: 1, disarm: 1, pull_punch: 1, attacks: 2 }, saves: { horror_factor: 1 } }
    - { level: 9, combat: { initiative: 1 }, saves: { possession: 1, horror_factor: 1 } }
    - { level: 10, combat: { pull_punch: 1, roll: 2, attacks: 1 }, saves: { coma_death_pct: 5, horror_factor: 1 } }
    - { level: 11, combat: { initiative: 1, parry: 1, dodge: 1 } }
    - { level: 12, combat: { strike: 1, disarm: 1, pull_punch: 1, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 13, combat: { initiative: 1 }, saves: { coma_death_pct: 5 } }
    - { level: 14, combat: { parry: 1, dodge: 1, pull_punch: 1, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 15, combat: { initiative: 1, strike: 1, disarm: 1, attacks: 1 }, saves: { coma_death_pct: 5, possession: 1, horror_factor: 1 } }
psionics:
  type: "major"
  isp_base: "M.E. x3, +2d4 per level"
  powers_schedule:
    - { level: 3, count: 4, from: ["Meditation", "Mind Block", "Psi-Shield", "Psi-Sword"], note: "Tarbull psionics appear at 3rd level: Meditation, Mind Block, the Tarbull Psi-Shield and the Tarbull Psi-Sword/Axe (take all four). The Tarbull versions are described under special abilities." }
skills:
  occ_skills:
    - { name: "Mathematics: Basic", base: 70, per_level: 5, note: "+25%" }
    - { name: "Radio: Basic", base: 75, per_level: 5, note: "+30%" }
    - { name: "Radio: Scramblers", base: 50, per_level: 5, note: "Radio: Scrambler (+15%)." }
    - { name: "Literacy: Native Language", base: 65, per_level: 5, note: "Literacy: Tarlok (+25%)." }
    - { name: "Language: Native Tongue", base: 94, per_level: 0, note: "Tarlok at 94%." }
    - { choose: 1, from: ["Language: Other"], bonus: 20, note: "One language of choice (+20%)." }
    - { name: "Tarlok History", base: 50, per_level: 5, note: "+30%" }
    - { name: "Military Etiquette", base: 65, per_level: 5, note: "+30%" }
    - { name: "Land Navigation", base: 51, per_level: 4, note: "+15%" }
    - { name: "Detect Ambush", base: 45, per_level: 5, note: "+15%" }
    - { name: "Intelligence", base: 47, per_level: 4, note: "+15%" }
    - { name: "Interrogation", base: 45, per_level: 5, note: "+15%" }
    - { choose: 2, categories: ["Pilot"], bonus: 15, note: "Pilot: two of choice (+15%)." }
    - { choose: 2, categories: ["Physical"], bonus: 5, note: "Physical: two of choice (+5% when applicable)." }
    - { name: "Climbing", base: 50, per_level: 5, note: "+10%" }
    - { name: "W.P. Axe", base: 0, per_level: 0 }
    - { name: "W.P. Energy Rifle", base: 0, per_level: 0 }
    - { choose: 2, categories: ["Weapon Proficiencies"], note: "W.P.: two ancient weapons of choice." }
    - { choose: 3, categories: ["Weapon Proficiencies"], note: "W.P.: three energy or modern weapons of choice." }
    - { choose: 4, categories: ["Espionage", "Military"], bonus: 20, note: "MOS: four skills from Espionage or Military (+20%)." }
    - { choose: 4, categories: ["Rogue", "Pilot"], bonus: 15, note: "MOS: four skills from Rogue or Piloting (+15%)." }
  secondary_skills:
    count: 4
    schedule: [{ level: 4, count: 1 }, { level: 8, count: 1 }, { level: 12, count: 1 }]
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
  - { name: "Natural Body Armor", description: "Bony plates, tough hide and thick muscle form a natural exoskeleton that thickens with age. A.R. 13 +1 for every 50 years of age beyond 50 (A.R. 14 at 100, 15 at 150). S.D.C. is two points per year of age plus S.D.C. from physical skills. Attacks on the fins along the head, neck and spine do half damage, including attacks from behind (the critical strike from behind or by surprise does not count). A.R. does not apply in a Mega-Damage setting like Rifts, where the Tarlok is a Mega-Damage creature and Hit Points and S.D.C. combine into one M.D.C. total for the main body. Optional M.D.C. by location: main head fin 20% of the main body, secondary fins and spikes 15%, head 30%, each leg 40%, each arm 30%, each hand 20%. A G.M. may convert S.D.C. and H.P. to M.D.C. two to one instead of one to one where one to one is too powerful." }
  - { name: "Grows Stronger with Age", description: "A male's attributes improve for each 30 years of age beyond 25: +1 M.E., +1 P.E. or P.P. (alternating as chosen), +2 Spd and +2 P.S. Hit Points are the P.E. attribute number +1 per year of age, and S.D.C. two per year of age plus physical skills. A player character starts at 20+2D6 years of age, before any of these increases. From age 270 the body declines: for every 15 years past 270, -1 A.R., -1 M.E. and P.E., -2 P.S., P.P. and Spd, -20 S.D.C. and -20 Hit Points (each -20 M.D.C. in Rifts), and the elder's Sleg is half as potent; by age 290 there is a 01-88% chance a male produces no Sleg. Age increases are not added by the sheet." }
  - { name: "Supernatural Strength", description: "Tarlok P.S. is supernatural in any setting. In Heroes Unlimited or any S.D.C. setting it equals the Major super ability Supernatural Strength using only the P.S. from attributes, skills and age; in a Mega-Damage setting like Rifts, punches and kicks inflict M.D. per the standard Supernatural P.S. table." }
  - { name: "Head Butt and Gore", description: "The bony fins, spines and spikes of the head and face can butt, jab and gore: a head butt does supernatural punch damage +1D6. The tusks and canine teeth bite and gore, and the elbow and arm spikes jab, gore and deflect attacks. The thick skull and the air sacks cushioning the brain protect against concussion." }
  - { name: "Dual Respiratory System", description: "Tiny nostrils below the lower lip give a sense of smell slightly better than a human's; two large air intake valves on each side of the neck oxygenate the muscles. Tires at one tenth the human rate and recovers from fatigue 20 times faster, equal to the minor super ability Extraordinary Physical Endurance, whose bonuses are already in the Tarlok stats. Can hold the breath for 10+1D6 minutes and survive depths of 500 feet (152 m)." }
  - { name: "Two Hearts", description: "If one heart is damaged or destroyed it shuts down and the other carries the load. The survivor is impaired for life: P.E., P.P. and Spd reduced by 20%, tires five times slower than humans and recovers only 10 times faster, and 1D6x10 years are lost from the life span." }
  - { name: "The King Finger", description: "Males grow a third, middle finger that is roughly equal to the other two around age 70 and keeps growing, a mark of age and power. Its deliberate amputation by an elder brands a traitor for life; it does not grow back." }
  - { name: "Sleg: Natural Healing", description: "A gland under the tongue secretes Sleg, a blue healing fluid, during combat or once more than 35% of S.D.C. or H.P. is lost. Spread on a wound it stops bleeding in 5 seconds, gels within one melee round and forms a rubbery film after another, at which point that application restores 1D6 S.D.C. and the wound heals completely in 1D4+2 days, restoring all S.D.C. and Hit Points. It heals burns, rashes, bruises and minor cuts in 1D4 days and fills holes in the natural armor, healing it within a further 1D4 days. Females can secrete up to four gallons (15 liters) at will; males only when injured or in sustained combat. A Recovery Tub of Sleg and healing solution restores 20% of H.P. and/or S.D.C. per 12 hours. On humans it is only a liquid bandage. Equal to the minor super ability Healing Factor." }
  - { name: "Endurance and Leaping", description: "Can run without pause or exhaustion for two hours. Leaps up to 20 feet (6 m) lengthwise and 12 feet (3.6 m) high, +2 feet (0.6 m) per level of experience; +20% with a running start, -20% from a standing position. Tarbulls are one foot taller (9-10 feet, 2.7-3 m) and weigh 500-600 pounds. Dislikes water but can learn to swim." }
  - { name: "Artificial Armor Penalty", description: "Artificial body armor gives -20% to most physical skills (prowl, climb, swim, gymnastics and the like) and -10% to skills needing touch and manual dexterity (pick pockets, palming, computer operation, mechanical work). Young warriors under 80 are commonly issued partial or full suits; many refuse them unless ordered or the environment is toxic." }
special_abilities:
  - { name: "Tarlok Martial Arts (Male)", description: "The Tarlok's own hand to hand combat; its bonuses and attacks are in the class bonuses. Critical Strike (double damage) from behind, by surprise attack and on a natural 18, 19 or 20. Death Blow on a natural, unmodified 17-20. Knock Out/Stun on a natural, unmodified 18, 19 or 20, announced beforehand. Disarm, Entangle, Paired Weapons and all types of kicks. Body Flip/Judo-style throw: 2D6 damage (M.D. in Rifts), and the victim loses initiative and two melee attacks. Karate-style punch: 2D6 +P.S. bonus (Rifts: 1D6 plus the normal supernatural M.D. of a punch). Karate-style kick: 3D6 +P.S. bonus (Rifts: 2D6 M.D. plus the normal supernatural M.D. of a punch)." }
  - { name: "Tarbull Psionics", description: "From 3rd level (typically age 50+) a Tarbull is a major psychic: needs 12 or higher to save vs psionic attack, with I.S.P. of M.E. x3 +2D4 per level of experience. Meditation: self, restores six I.S.P. per hour of trance. Mind Block: self, ten minutes per level, 4 I.S.P. per duration; closes the mind to telepathy, empathy, hypnotic suggestion, induced nightmares and empathic transfer, +1 to save vs all psychic and mental attacks while up, and no psionics of his own meanwhile. Tarbull Psi-Shield: self, five minutes per level, 30 I.S.P.; an energy shield that parries all hand to hand attacks including those of demons, dragons and magic (fire balls and dragon's breath cannot damage it), and energy blasts and projectiles at -3; 100 S.D.C./80 M.D.C." }
  - { name: "Tarbull Psi-Sword/Axe", description: "30 I.S.P., five minutes per level of experience; formed in one melee round, usually as a Byomer axe or a large two-headed battle axe, sometimes a sword. 4D6 H.P./S.D.C. (M.D. in a Mega-Damage setting) at 3rd level, +2D6 at levels 4, 7, 9, 12 and 15; may be set as low as 2D6 or raised in 1D6 steps to the current maximum. Full damage to creatures of magic, demons, supernatural beings and anything impervious to normal weapons. Vanishes if he is knocked unconscious; dispelling and re-forming costs another 30 I.S.P.; cannot be given to another." }
trackable_resources: []
restrictions:
  - "Male only. Alignment: as the average Tarlok (Aberrant 55%, anarchist 15%, miscreant 15%, diabolic 10%, others 5%); Tarbulls are the most bloodthirsty and cruel of the Tarlok."
  - "Magic: none. Cybernetics: none except for extreme medical reasons; the most fanatical would rather be crippled or die."
  - "Player characters start at first or second level, aged 20+2D6. A Tarlok player character who stands against his own people is a traitor to his race: if captured he is branded by having the king finger cut off, enslaved, beaten and, if he remains trouble, tortured and executed. Known traitors working with freedom fighters are hunted as Public Enemies Number One."
  - "Standard equipment: the usual soldier gear plus heavy weapons and equipment for their MOS, and access to Military facilities. Money: the Military provides for every need in a Spartan way. Maximum rank: unlimited."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 17-19 (cache p017-p019, page_offset 0, OCR of a scan); every number checked against renders of printed 12-19 and 160, which agreed. The page says to roll a Tarbull as the average male Tarlok, so this class carries the Tarlok Warrior male's attributes, pools, natural abilities and Tarlok Martial Arts ladder (see tarlok-warrior's notes for how age-based H.P. and S.D.C. are stored) plus the Tarbull bonuses: +1D4 M.E., +2D6 P.S., +1D4 P.E., +1 initiative, +2 pull punch, +2D6 H.P. one time, +1 attack at levels 3, 8 and 15. Its own skill list replaces the Tarlok Infantry Training. Secondary skills 1D4+2 stored as 4. Psionics: the four powers are granted through a level-3 schedule entry from a list of exactly four; the I.S.P. pool exists from level one although the book says the powers manifest at 3rd level. The Tarbull Psi-Shield and Psi-Sword/Axe differ from the catalog Psi-Shield and Psi-Sword (costs, durations, damage); the catalog rows are granted by name and the Tarbull figures are in special abilities. The book's equipment line is 'the usual soldier gear', taken as the Tarlok Warrior kit. Interrogation is the Espionage row Interrogation. Experience: the printed 160 'Shertar & Tarbull' table, stored as each band's lower bound; printed 19 sends the NPC level to the Random Age and Experience table. Horror Factor 14, +1 at ages 150, 200 and 250 (printed 16); the sheet does not add it."
---

## Lore

Tarbulls are the biggest, strongest and most ruthless Tarlok warriors, the elite infantry that makes up about 38% of the military. They train hardest, let their fins and spikes grow unchecked, and see themselves as the only true keepers of the Tarlok warrior heritage. They prefer high-tech versions of ancient melee weapons and close combat, but reach for energy rifles, jet packs and heavy weapons when the fight calls for them. They hold the Shertar in contempt and are uneasy around the Teklok, Dreadlor and Dreadmasters.

## GM Notes

Average NPC level: roll or select from the Random Age and Experience table under the Tarlok Warrior R.C.C. Horror Factor 14, +1 at ages 150, 200 and 250 (printed 16); the sheet does not add it.
