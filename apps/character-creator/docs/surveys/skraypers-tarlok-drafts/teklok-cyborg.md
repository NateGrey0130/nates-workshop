---
id: teklok-cyborg
name: Teklok Cyborg
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.21-23
category: rcc
tags: [combat, augmented]
attribute_dice: { IQ: "3d6", ME: "2d6+6", MA: "2d6", PS: "2d6+24", PP: "1d6+20", PB: "1d4", Spd: "2d6+140" }
mdc_base: 200
ppe_base: "1d6"
horror_factor: 14
psionics_allowed: false
xp_table: [0, 2121, 4241, 8481, 16961, 24961, 34961, 49961, 69961, 94961, 129961, 179961, 229961, 279961, 329961]
bonuses:
  combat: { attacks_base: 4, initiative: 2, pull_punch: 4, strike: 1, parry: 1, dodge: 1 }
  saves: { possession: 4, horror_factor: 1, coma_death_pct: 10 }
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
  occ_skills: []
  secondary_skills:
    count: 3
equipment_starting:
  - { item_id: "e-clip", qty: 8, note: "Four E-clips each for the energy pistol sidearm and the energy rifle." }
  - { item_id: "jet-pack", qty: 1 }
  - { item_id: "uniform", qty: 1 }
  - { item_id: "utility-belt", qty: 1 }
  - { item_id: "backpack", qty: 1 }
  - { item_id: "gas-mask", qty: 1 }
  - { item_id: "hand-held-communicator", qty: 1 }
  - { item_id: "canteen", qty: 1 }
variants:
  - id: lokdog
    name: "Teklok Cyborg (from Tarlok Lokdog)"
    xp_table: [0, 2121, 4241, 8481, 16961, 24961, 34961, 49961, 69961, 94961, 129961, 179961, 229961, 279961, 329961]
    skills_additional:
      occ_skills:
        - { name: "Mathematics: Basic", base: 55, per_level: 5, note: "+10%" }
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
        - { choose: 2, categories: ["Weapon Proficiencies"], note: "W.P.: two ancient of choice." }
        - { choose: 2, categories: ["Weapon Proficiencies"], note: "W.P.: two modern of choice." }
        - { choose: 4, categories: ["Communications", "Electrical", "Espionage", "Mechanical", "Medical", "Military", "Physical", "Pilot", "Rogue", "Wilderness", "Weapon Proficiencies"], note: "MOS: four skills from ONE category, as the Tarlok Warrior." }

  - id: tarbull
    name: "Teklok Cyborg (from Tarbull)"
    xp_table: [0, 2301, 4601, 9201, 18401, 26801, 36901, 51101, 71201, 100301, 140401, 196501, 250601, 300701, 350801]
    skills_additional:
      occ_skills:
        - { name: "Mathematics: Basic", base: 70, per_level: 5, note: "+25%" }
        - { name: "Radio: Basic", base: 75, per_level: 5, note: "+30%" }
        - { name: "Radio: Scramblers", base: 50, per_level: 5, note: "+15%" }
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
        - { choose: 2, categories: ["Physical"], bonus: 5, note: "Physical: two of choice." }
        - { name: "Climbing", base: 50, per_level: 5, note: "+10%" }
        - { name: "W.P. Axe", base: 0, per_level: 0 }
        - { name: "W.P. Energy Rifle", base: 0, per_level: 0 }
        - { choose: 2, categories: ["Weapon Proficiencies"], note: "W.P.: two ancient of choice." }
        - { choose: 3, categories: ["Weapon Proficiencies"], note: "W.P.: three energy or modern of choice." }
        - { choose: 4, categories: ["Espionage", "Military"], bonus: 20, note: "MOS: four from Espionage or Military (+20%)." }
        - { choose: 4, categories: ["Rogue", "Pilot"], bonus: 15, note: "MOS: four from Rogue or Piloting (+15%)." }

  - id: shertar
    name: "Teklok Cyborg (from Shertar)"
    xp_table: [0, 2301, 4601, 9201, 18401, 26801, 36901, 51101, 71201, 100301, 140401, 196501, 250601, 300701, 350801]
    skills_additional:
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
        - { choose: 4, categories: ["Communications", "Military"], bonus: 10, note: "MOS one: four from Communications (+15%) or Military (+10%)." }
        - { choose: 4, categories: ["Electrical", "Mechanical", "Pilot", "Pilot Related"], bonus: 15, note: "MOS two: four from Electrical/Mechanical (+20%) or Piloting/Pilot Related (+15%)." }

natural_abilities:
  - { name: "Full Conversion Bionic Body", description: "A Tarlok brain in a cyborg body with long, triple-jointed legs, thick artificial muscles, glistening plastic-like skin and a Tarlok head, without fins, spines or natural armor: 10 feet (3 m) erect, 6-7 feet crouching, one ton. Bionic body 200 S.D.C. (200 M.D.C. in a Mega-Damage setting), A.R. 12 unprotected. By location: head 100*, hand 25*, tentacles 7* each (3-4 per arm), blades 60* each (2 per arm), weapon appendage 85 each (1 or 2), legs 100 each, main body 200; those marked * can only be hit by a called shot at -4. Spd 2D6+140 is roughly 120 mph (192 km). A body lasts up to 200 years (possibly 4D6 more) before a new one is needed." }
  - { name: "Bionic Strength", description: "Bionic P.S. is not supernatural; at best it equals the minor super ability Extraordinary Strength. In Rifts the punches and kicks do not inflict Mega-Damage, though the blades and most weapon systems do; only a power punch or power kick inflicts 1D6 M.D. +1 per 10 P.S. points, and it counts as two melee attacks." }
  - { name: "Bionic Body Armor", description: "Partial suit (not environmental): A.R. 13, 200 S.D.C. (100 M.D.C.). Full environmental armor: A.R. 18, 420 S.D.C. (210 M.D.C.). Artificial M.D.C. armor is half its S.D.C. figure; A.R. does not apply in a Mega-Damage setting. One suit of each is standard." }
  - { name: "Bionic Resistances", description: "Leaps twice as far and high as normal. Endures cold to 100 degrees below freezing and fire and heat to 600 degrees Fahrenheit; plasma blasts and magical fire do half damage. Impervious to smoke, gases, disease, poison, psionic Bio-Manipulation and similar powers that affect the physical body (age, paralysis, pain). Susceptible to all mental attacks and most physical damage." }
  - { name: "Standard Bionic Systems", description: "Bionic lung features (all), amplified hearing, built-in wide-band radio and scrambler, built-in loudspeaker, multi-optic eyes, one eye weapon or special optic or sensor of choice, and modular hand and arm mounts for weapon appendages." }
special_abilities:
  - { name: "Tarlok Martial Arts (Male)", description: "The Tarlok's own hand to hand combat; its bonuses and attacks are in the class bonuses. Critical Strike (double damage) from behind, by surprise attack and on a natural 18, 19 or 20. Death Blow on a natural, unmodified 17-20. Knock Out/Stun on a natural, unmodified 18, 19 or 20, announced beforehand. Disarm, Entangle, Paired Weapons and all types of kicks. Body Flip/Judo-style throw: 2D6 damage (M.D. in Rifts), and the victim loses initiative and two melee attacks. Karate-style punch: 2D6 +P.S. bonus (Rifts: 1D6 plus the normal supernatural M.D. of a punch). Karate-style kick: 3D6 +P.S. bonus (Rifts: 2D6 M.D. plus the normal supernatural M.D. of a punch)." }
  - { name: "Multi-Weapon Appendage", description: "At least one arm is a modular weapon housing: a pair of large blades (retractable or not; 6D6 S.D.C. or M.D. per dual blade strike) plus two or three arm weapons of choice, typically one short-range, one medium-range (or payload-limited: 2-4 mini-missiles or an ammo clip) and one long-range (laser, plasma or mini-missile); lasers, ion beams, plasma and particle beams are popular. 3-4 retractable prehensile tentacles in place of the hand, P.S. 12, reach about two feet (0.6 m), good for grasping and climbing." }
  - { name: "Bionic Hand and Arm or Second Weapon Appendage", description: "The other arm is a two-fingered bionic Tarlok hand with 2-3 hand or wrist weapons and one forearm weapon, or a second Multi-Weapon Appendage for heavy combat missions (not recommended otherwise)." }
trackable_resources: []
restrictions:
  - "Alignment: Aberrant (35%), anarchist (19%), miscreant (20%), diabolic (22%), others (4%)."
  - "Only male Tarlok become Teklok: females, Dreadlor and Dreadmasters never do, though life-saving partial bionics are available to them. The origin variant is the Tarlok class the character was before conversion: Lokdog, Tarbull, or Shertar minus one non-military MOS."
  - "Magic: none. Psionics: none. P.P.E. 1D6; bionics destroys most innate P.P.E."
  - "Teklok are second-class citizens and career soldiers, never respected as Prime Elders; maximum rank Warlor Gar. Deactivation means volunteering to be shut off and die."
  - "Also issued: an energy pistol sidearm, an energy rifle of choice and a large dagger (2D6). Money: the Military provides for every need."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 21-23 (cache p021-p023, page_offset 0, OCR of a scan); every number checked against renders of printed 21-23 and 160, which agreed. P.E. is n/a in the book and no die is stored for it. The bionic body is mdc_base 200, the book's Mega-Damage reading of 200 S.D.C. Attacks and Tarlok Martial Arts are the average Tarlok warrior's, per the page, plus the bionic bonuses (+1 initiative, +3 save vs possession, +1 save vs Horror Factor, +3 pull punch). Skills come from the originating class, so each origin is a variant whose skills_additional copies that class's skill list as stored for tarlok-warrior (male), tarbull and shertar; the Shertar origin drops its Science/Medical MOS as the one non-military MOS removed (the page does not say which; that one was chosen as the least military). Secondary skills are limited to 1D4+1, stored as 3. Weapon appendage and bionic hand weapons are open choices recorded as special abilities, not gear rows. Horror Factor 14, +1 at levels 5, 10 and 15 (the increments are prose). Average NPC level 1D4+4. Experience: printed 160 gives no Teklok table, so each origin variant takes its origin's ladder, stored as each band's lower bound: the Lokdog the 'Average & Tarlok/Lokdog' table (also the class's own), the Tarbull and the Shertar the 'Shertar & Tarbull' table. Printed 160 also places Teklok in the Heroes Unlimited Bionic power category, which is not modelled."
---

## Lore

Teklok are Tarlok rebuilt as cyborgs. Some are warriors so badly maimed that the choice was death or Teklok Metamorphosis, and these often see themselves as abominations and fight with unchecked fury. Others, about half of them Shertar, volunteer because they embrace technology and see themselves as triumphs of Tarlok science. Out of deference to traditionalists the Teklok are built to look plainly unlike ordinary Tarlok. They make up about 5% of the military and are often sent to Seeron and other trouble spots to hunt freedom fighters.

## GM Notes

Average NPC level 1D4+4. Horror Factor 14, +1 at experience levels 5, 10 and 15.
