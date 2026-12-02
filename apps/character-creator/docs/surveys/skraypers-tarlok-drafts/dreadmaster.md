---
id: dreadmaster
name: Dreadmaster
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.26-28
category: rcc
tags: [stealth, leader]
men_of_arms: false
attribute_dice: { IQ: "3d6", ME: "2d6+8", MA: "2d6", PS: "3d6+18", PP: "2d6+10", PE: "2d6+10", PB: "1d4", Spd: "2d6+10" }
hit_points_base: "P.E. + 2d6+20"
mdc_from_hp_sdc: true
ppe_base: "3d6"
horror_factor: 15
xp_table: [0, 2241, 4481, 8961, 17921, 25921, 35921, 50921, 70921, 95921, 135921, 185921, 225921, 275921, 335921]
bonuses:
  attributes: { IQ: 1, ME: "1d6", MA: "1d4" }
  combat: { attacks_base: 4, initiative: 3, pull_punch: 4, strike: 1, parry: 1, dodge: 1 }
  saves: { possession: 6, coma_death_pct: 10, horror_factor: 2, other: [ { label: "vs illusions", bonus: 2 } ] }
  pools: { sdc: "2d6x2+40" }
  at_level:
    - { level: 2, combat: { strike: 1, disarm: 1, pull_punch: 1, roll: 2, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 3, combat: { initiative: 1, parry: 1, dodge: 1 }, saves: { horror_factor: 2 } }
    - { level: 4, combat: { strike: 1, disarm: 1, pull_punch: 1, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 5, combat: { initiative: 1, pull_punch: 1 }, saves: { horror_factor: 3 } }
    - { level: 6, combat: { strike: 1, parry: 1, dodge: 1, disarm: 1, pull_punch: 1, roll: 2, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 7, combat: { initiative: 1 }, saves: { coma_death_pct: 5, horror_factor: 2 } }
    - { level: 8, combat: { strike: 1, parry: 1, dodge: 1, disarm: 1, pull_punch: 1, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 9, combat: { initiative: 1 }, saves: { possession: 1, horror_factor: 3 } }
    - { level: 10, combat: { pull_punch: 1, roll: 2, attacks: 1 }, saves: { coma_death_pct: 5, horror_factor: 1 } }
    - { level: 11, combat: { initiative: 1, parry: 1, dodge: 1 }, saves: { horror_factor: 2 } }
    - { level: 12, combat: { strike: 1, disarm: 1, pull_punch: 1, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 13, combat: { initiative: 1 }, saves: { coma_death_pct: 5, horror_factor: 2 } }
    - { level: 14, combat: { parry: 1, dodge: 1, pull_punch: 1, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 15, combat: { initiative: 1, strike: 1, disarm: 1 }, saves: { coma_death_pct: 5, possession: 1, horror_factor: 1 } }
psionics:
  type: "master"
  isp_base: "M.E. x4, +2d6 per level"
  powers: ["Empathy", "Telepathy", "Mind Block", "Bio-Manipulation (the evil eye)", "Bio-Regeneration (Super)", "Empathic Transmission"]
  powers_starting: 5
  powers_starting_groups:
    - { count: 3, categories: ["Sensitive"], note: "Three Sensitive powers of choice." }
    - { count: 2, categories: ["Super"], note: "Two Super psionic powers of choice." }
  categories_allowed: ["Healing", "Physical", "Sensitive", "Super"]
  powers_schedule:
    - { level: 2, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two from Healing, Physical or Sensitive, or one Super power instead." }
    - { level: 4, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two from Healing, Physical or Sensitive, or one Super power instead." }
    - { level: 5, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two from Healing, Physical or Sensitive, or one Super power instead." }
    - { level: 6, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two from Healing, Physical or Sensitive, or one Super power instead." }
    - { level: 8, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two from Healing, Physical or Sensitive, or one Super power instead." }
    - { level: 10, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two from Healing, Physical or Sensitive, or one Super power instead." }
    - { level: 12, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two from Healing, Physical or Sensitive, or one Super power instead." }
    - { level: 14, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two from Healing, Physical or Sensitive, or one Super power instead." }
skills:
  occ_skills:
    - { name: "Mathematics: Basic", base: 65, per_level: 5, note: "+20%" }
    - { name: "Radio: Basic", base: 65, per_level: 5, note: "+20%" }
    - { name: "Radio: Scramblers", base: 50, per_level: 5, note: "Radio: Scrambler (+15%)." }
    - { name: "Literacy: Native Language", base: 60, per_level: 5, note: "Literacy: Tarlok (+20%)." }
    - { name: "Language: Native Tongue", base: 95, per_level: 0, note: "Tarlok at 95%." }
    - { choose: 1, from: ["Language: Other"], bonus: 25, note: "One language of choice (+25%)." }
    - { name: "Military Etiquette", base: 50, per_level: 5, note: "+15%" }
    - { name: "Land Navigation", base: 46, per_level: 4, note: "+10%" }
    - { name: "Intelligence", base: 52, per_level: 4, note: "+20%" }
    - { name: "Interrogation", base: 50, per_level: 5, note: "+20%" }
    - { name: "Track & Trap Animals", base: 30, per_level: 5, note: "Track Animals (+10%)." }
    - { name: "Tracking (people)", base: 35, per_level: 5, note: "Tracking (humanoids; +10%)." }
    - { name: "Wilderness Survival", base: 45, per_level: 5, note: "+15%" }
    - { name: "Streetwise", base: 30, per_level: 4, note: "+10%" }
    - { choose: 2, categories: ["Pilot"], bonus: 5, note: "Pilot: two of choice (+5%)." }
    - { name: "W.P. Axe", base: 0, per_level: 0 }
    - { name: "W.P. Energy Rifle", base: 0, per_level: 0 }
    - { choose: 4, categories: ["Espionage", "Military", "Rogue", "Communications"], bonus: 10, note: "MOS: four skills from Espionage or Military (+10%; demolitions are common), OR four from Rogue or Communications (+15%). The group adds 10%; add the other 5% by hand on a Rogue or Communications pick, and keep all four on one side." }
  secondary_skills:
    count: 3
    schedule: [{ level: 4, count: 1 }, { level: 8, count: 1 }, { level: 12, count: 1 }]
equipment_starting:
  - { item_id: "laser-scalpel", qty: 1 }
  - { item_id: "survival-knife", qty: "1d4", note: "1D4 knives." }
  - { item_id: "e-clip", qty: 10, note: "Ten E-clips for the energy rifle of choice." }
  - { item_id: "utility-belt", qty: 1 }
  - { item_id: "backpack", qty: 1 }
  - { item_id: "hand-held-communicator", qty: 1 }
  - { item_id: "canteen", qty: 1 }
natural_abilities:
  - { name: "Natural Body Armor", description: "Bony plates, tough hide and thick muscle form a natural exoskeleton that thickens with age. A.R. 13 +1 for every 50 years of age beyond 50. S.D.C. is two points per year of age plus physical skills, -10% (Dreadmasters rely on psionics more than physical power). Attacks on the fins along the head, neck and spine do half damage, including attacks from behind (the critical strike from behind or by surprise does not count). A.R. does not apply in a Mega-Damage setting like Rifts, where the Tarlok is a Mega-Damage creature and Hit Points and S.D.C. combine into one M.D.C. total for the main body. Optional M.D.C. by location: main head fin 20% of the main body, secondary fins and spikes 15%, head 30%, each leg 40%, each arm 30%, each hand 20%. A G.M. may convert S.D.C. and H.P. to M.D.C. two to one instead of one to one where one to one is too powerful." }
  - { name: "Grows Stronger with Age", description: "A male's attributes improve for each 30 years of age beyond 25: +1 M.E., +1 P.E. or P.P. (alternating as chosen), +2 Spd and +2 P.S. Hit Points are the P.E. attribute number +1 per year of age, and S.D.C. two per year of age plus physical skills. A player character starts at 20+2D6 years of age, before any of these increases. From age 270 the body declines: for every 15 years past 270, -1 A.R., -1 M.E. and P.E., -2 P.S., P.P. and Spd, -20 S.D.C. and -20 Hit Points (each -20 M.D.C. in Rifts), and the elder's Sleg is half as potent; by age 290 there is a 01-88% chance a male produces no Sleg. Age increases are not added by the sheet." }
  - { name: "Supernatural Strength", description: "Tarlok P.S. is supernatural in any setting. In Heroes Unlimited or any S.D.C. setting it equals the Major super ability Supernatural Strength using only the P.S. from attributes, skills and age; in a Mega-Damage setting like Rifts, punches and kicks inflict M.D. per the standard Supernatural P.S. table." }
  - { name: "Head Butt and Gore", description: "The bony fins, spines and spikes of the head and face can butt, jab and gore: a head butt does supernatural punch damage +1D6. The tusks and canine teeth bite and gore, and the elbow and arm spikes jab, gore and deflect attacks. The thick skull and the air sacks cushioning the brain protect against concussion." }
  - { name: "Dual Respiratory System", description: "Tiny nostrils below the lower lip give a sense of smell slightly better than a human's; two large air intake valves on each side of the neck oxygenate the muscles. Tires at one tenth the human rate and recovers from fatigue 20 times faster, equal to the minor super ability Extraordinary Physical Endurance, whose bonuses are already in the Tarlok stats. Can hold the breath for 10+1D6 minutes and survive depths of 500 feet (152 m)." }
  - { name: "Two Hearts", description: "If one heart is damaged or destroyed it shuts down and the other carries the load. The survivor is impaired for life: P.E., P.P. and Spd reduced by 20%, tires five times slower than humans and recovers only 10 times faster, and 1D6x10 years are lost from the life span." }
  - { name: "The King Finger", description: "Males grow a third, middle finger that is roughly equal to the other two around age 70 and keeps growing, a mark of age and power. Its deliberate amputation by an elder brands a traitor for life; it does not grow back." }
  - { name: "Sleg: Natural Healing", description: "A gland under the tongue secretes Sleg, a blue healing fluid, during combat or once more than 35% of S.D.C. or H.P. is lost. Spread on a wound it stops bleeding in 5 seconds, gels within one melee round and forms a rubbery film after another, at which point that application restores 1D6 S.D.C. and the wound heals completely in 1D4+2 days, restoring all S.D.C. and Hit Points. It heals burns, rashes, bruises and minor cuts in 1D4 days and fills holes in the natural armor, healing it within a further 1D4 days. Females can secrete up to four gallons (15 liters) at will; males only when injured or in sustained combat. A Recovery Tub of Sleg and healing solution restores 20% of H.P. and/or S.D.C. per 12 hours. On humans it is only a liquid bandage. Equal to the minor super ability Healing Factor." }
  - { name: "Endurance and Leaping", description: "Can run without pause or exhaustion for two hours. Leaps up to 20 feet (6 m) lengthwise and 12 feet (3.6 m) high, +2 feet (0.6 m) per level of experience; +20% with a running start, -20% from a standing position. Dislikes water but can learn to swim." }
special_abilities:
  - { name: "Tarlok Martial Arts (Male)", description: "The Tarlok's own hand to hand combat; its bonuses and attacks are in the class bonuses. Critical Strike (double damage) from behind, by surprise attack and on a natural 18, 19 or 20. Death Blow on a natural, unmodified 17-20. Knock Out/Stun on a natural, unmodified 18, 19 or 20, announced beforehand. Disarm, Entangle, Paired Weapons and all types of kicks. Body Flip/Judo-style throw: 2D6 damage (M.D. in Rifts), and the victim loses initiative and two melee attacks. Karate-style punch: 2D6 +P.S. bonus (Rifts: 1D6 plus the normal supernatural M.D. of a punch). Karate-style kick: 3D6 +P.S. bonus (Rifts: 2D6 M.D. plus the normal supernatural M.D. of a punch)." }
  - { name: "Dreadlor Bond", description: "A Dreadmaster bonded to Dreadlor (typically 10-20, up to 40) senses the death of any of them and any deep distress: life-threatening injury or torture, fear, and mental attacks or possession. He can usually identify the source of such an attack (01-70% +1% per level). A possessed Dreadlor cannot be made to harm him, and he cannot be controlled or possessed by the force that seized his minion (impervious to possession from any force that has possessed one of his Dreadlor). The Dreadlor sense his death. About 57% of Dreadmasters command Dreadlor; the rest serve as spies, assassins and Special Forces leaders." }
  - { name: "Psionic Attacks", description: "Considered a Master Psionic, though limited in power compared to most. Psionic attacks per melee round equal the hand to hand attacks." }
trackable_resources: []
restrictions:
  - "Alignment: miscreant (32%), diabolic (30%), aberrant (23%), anarchist (12%), other (3%)."
  - "An ordinary Tarlok of great psionic power: less than one percent of Tarlok. Magic: none. Cybernetics: none except for extreme medical reasons; cybernetics interfere with psionics. Never becomes a Teklok."
  - "Starting rank Swoopboss; maximum rank Warlor Gar."
  - "Also issued: the black leather Dreadmaster mask with a built-in two-way radio (impersonators are tortured and executed), boots and the blue-gray and black uniform with a combat harness, a small stun weapon, an energy melee weapon or vibro-blade, a set of picks and blades for torture, and an energy sidearm and energy rifle of choice. Money: the Military provides for every need."
  - "-10% to S.D.C. (or total M.D.C.); not applied by the sheet."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 26-28 (cache p026-p028, page_offset 0, OCR of a scan). The survey's pass 1 found no Dreadmaster heading; the section heading is 'Dreadmasters' on printed 26 and the stat block is printed 27-28. Attributes, H.P. and S.D.C. are the standard Tarlok male (stored as tarlok-warrior's, see its notes) plus the printed modifiers: +1 I.Q., +1D6 M.E., +1D4 M.A., +2 initiative, +3 pull punch, +2 save vs illusions (saves.other), +2 save vs Horror Factor at levels 1, 3, 5, 7, 9, 11 and 13, +5 save vs possession, on top of the male Tarlok Martial Arts ladder. The -10% S.D.C. is prose. I.S.P. M.E. x4 +2D6 per level. Psionics: six powers granted by name (Bio-Manipulation is the catalog's Bio-Manipulation (the evil eye), Bio-Regeneration the Super row), five more at creation (three Sensitive, two Super), and at levels 2, 4, 5, 6, 8, 10, 12 and 14 two from Healing, Physical or Sensitive, stored as two from those three with the Super alternative in the note. The MOS either/or is one choice group across the four categories with the lower bonus. Secondary skills 1D4+1 stored as 3. Average NPC level 1D4+4. Experience: the printed 160 'Bio-Freak, Glinerach & Dreadmaster' table, stored as each band's lower bound (level 13 starts at 225,921, as printed). Every number checked against renders of printed 26-28 and 160, which agreed."
---

## Lore

Dreadmasters are ordinary Tarlok born with tremendous psionic power, fewer than one in a hundred, a respected class of warriors for over 90,000 years, serving as fightleaders, assassins, spies, saboteurs and interrogators. When the Dreadlor were created the psychic Dreadmasters became their natural commanders, and they come to regard their monstrous troops as their own children. Most are clever, crafty tacticians who drill small-squad stealth, ambush and guerrilla tactics; their weaknesses are underestimating opponents, overestimating themselves, and sloth. Many are posted to Seeron to root out resistance and superbeings.

## GM Notes

Average NPC level 1D4+4. Horror Factor 15, +1 at experience levels 6 and 15.
