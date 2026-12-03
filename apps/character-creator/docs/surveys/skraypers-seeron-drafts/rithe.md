---
id: rithe
name: Rithe
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.59-61
category: rcc
tags: [flyer, evil]
men_of_arms: false
attribute_dice: { IQ: "3d6", ME: "4d6+6", MA: "4d6", PS: "2d6+6", PP: "2d6+6", PE: "3d6+6", PB: "1d6", Spd: "2d6" }
hit_points_base: "P.E. x3 + 1d6 per level"
mdc_from_hp_sdc: true
ppe_base: "2d6"
horror_factor: 13
xp_table: [0, 2401, 4801, 9601, 19201, 28401, 38601, 52201, 72401, 98601, 140201, 200401, 260601, 310201, 410401]
pairing_counts: [{ related: { factor: 0.5 }, secondary: { factor: 0.5 } }]
super_abilities: { abilities: ["Cloaking", "Heightened Sense of Touch"] }
psionics:
  type: "master"
  isp_base: "M.E. x6 + 3d6 per level"
  powers: ["Bio-Regeneration (Super)", "Psi-Sword", "Telekinetic Force Field", "Telekinesis (Super)", "Telekinesis", "Telekinetic Punch", "Telekinetic Push", "Levitation", "Telepathy", "Mind Block", "Telekinetic Lift", "Mask I.S.P. & Psionics", "Read Dimensional Portal", "Sense Dimensional Anomaly", "Psychic Body Field"]
  powers_starting: 3
  categories_allowed: ["Healing", "Physical", "Sensitive"]
  powers_schedule:
    - { level: 2, count: 1, categories: ["Super"] }
    - { level: 3, count: 1, categories: ["Super"] }
    - { level: 4, count: 1, categories: ["Super"] }
    - { level: 5, count: 1, categories: ["Super"] }
    - { level: 6, count: 1, categories: ["Super"] }
    - { level: 7, count: 1, categories: ["Super"] }
    - { level: 8, count: 1, categories: ["Super"] }
    - { level: 9, count: 1, categories: ["Super"] }
    - { level: 10, count: 1, categories: ["Super"] }
    - { level: 11, count: 1, categories: ["Super"] }
    - { level: 12, count: 1, categories: ["Super"] }
    - { level: 13, count: 1, categories: ["Super"] }
    - { level: 14, count: 1, categories: ["Super"] }
    - { level: 15, count: 1, categories: ["Super"] }
bonuses:
  combat: { attacks_base: 5, initiative: 1, pull_punch: 3 }
  pools: { sdc: "2d6x10" }
  saves: { horror_factor: 6, possession: 4, other: [ { label: "vs illusions", bonus: 3 } ] }
  at_level:
    - { level: 2, combat: { initiative: 1 } }
    - { level: 3, combat: { attacks: 1 } }
    - { level: 4, combat: { initiative: 1 } }
    - { level: 6, combat: { attacks: 1, initiative: 1 } }
    - { level: 8, combat: { initiative: 1 } }
    - { level: 9, combat: { attacks: 1 } }
    - { level: 10, combat: { initiative: 1 } }
    - { level: 12, combat: { attacks: 1, initiative: 1 } }
    - { level: 15, combat: { attacks: 1 } }
natural_abilities:
  - { name: "Vision", description: "Exceptional, keen and sharp, but no special nightvision or supersenses." }
  - { name: "Float and Hover", description: "The Rithe's natural state is floating in the air like a macabre balloon. Maximum flying speed 30 mph (48 km); maximum altitude 10,000 feet (3048 m). Spd 2D6 walking or crawling on four tiny, nearly useless crab-like legs." }
  - { name: "Prehensile Tentacles", description: "Two arms, each a cluster of three extremely articulated tentacles, about five feet (1.5 m) of reach: nearly as capable as human hands, and +10% to Card Sharp, Palming, Concealment, Pick Pockets, Pick Locks and all Electronic, Mechanical and Medical skills (not applied by the sheet)." }
  - { name: "Minor Mega-Damage Creature", description: "Natural A.R. 10, not applicable in a Mega-Damage setting, where Hit Points and S.D.C. combine into the main body's M.D.C. Not supernatural and no M.D. strength, but many psionic powers inflict M.D., and they use all manner of M.D. weaponry. Psionic force fields and telekinesis add protection." }
special_abilities:
  - { name: "Bladed Prehensile Tail", description: "A long tail tipped with two blades: the long double-edged blade stabs or slashes for 2D6; the smaller serrated blade stabs for 1D6 or saws for 2D6. M.D. in Rifts and similar settings. A Psi-Sword can extend from the large blade, doubling its length and inflicting considerably more damage." }
  - { name: "Tentacle Psi-Swords", description: "Can make a Psi-Sword for each of the three tentacles of one arm: the initial I.S.P. for one sword and 15 more for the other two (60 I.S.P. total); each does the same damage." }
  - { name: "Flying Combat", description: "+1 to strike and parry and +2 to dodge when flying. Not added to the sheet." }
  - { name: "R.C.C. Combat", description: "Five attacks: three physical with the tentacles plus two with the tail weapon, or five psionic attacks; +1 physical attack (tentacles or tail) at levels 3, 6, 9, 12 and 15. Do not take a Hand to Hand Combat skill, whatever the O.C.C." }
  - { name: "Rifts Psionics", description: "In Rifts the psionics of Psyscape are also available for selection at levels 4, 8 and 12." }
trackable_resources: []
restrictions:
  - "Optional player character: generally NPCs and villainous masterminds; a player character will be a young, inexperienced Rithe (printed 59)."
  - "Alignment: any; most are aberrant (30%), miscreant (25%), diabolic (25%) or anarchist (15%)."
  - "Rifts: virtually any O.C.C., with half the normal O.C.C. Related and Secondary skills; cannot become cyborgs, Juicers, Crazies or other O.C.C.s requiring similar augmentation. Heroes Unlimited: advanced and highly educated (1-4+ years of college), any occupation, skills as humans."
  - "Magic: none, and no knowledge of magic or ley lines. In Rifts most have no interest; a tiny handful might become Mystics, and they may use magic items and enchanted weapons."
  - "Cybernetics: none, and they avoid them."
  - "Equipment: protective body armor (A.R. 16 and 140 S.D.C. or 90 M.D.C.), 2D4 grenades of choice, two hand-held weapons of choice with 1D4+4 E-Clips each, utility belt, crisscrossing shoulder/chest vest, backpack, language translator and personal items."
  - "Money: the Rithe with the Tarlok are wealthy and influential: criminal kingpins, slavers, politicians, military advisors, mercenaries and adventurers."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 59-61 (cache p059-p061, page_offset 0, OCR of a scan). The Rithe takes an O.C.C. (printed 61) with half the O.C.C. Related and Secondary skills, stored as pairing_counts factor 0.5 on each; its S.D.C. 2D6x10 is a racial pool bonus with men_of_arms false, from the R.C.C. heading. A minor Mega-Damage creature whose Hit Points and S.D.C. combine (F62). Attacks: five, +1 at levels 3, 6, 9, 12 and 15, stored as attacks_base 5 because the book forbids a Hand to Hand skill. Initiative +1 at levels 1, 2, 4, 6, 8, 10 and 12. Psionics: a Master Psychic with the Heroes Unlimited list and the five Rifts additions granted by catalog name (Telekinetics (super) and (lesser) are Telekinesis (Super) and Telekinesis; Levitate is Levitation), three from Healing, Physical and Sensitive at creation, and one Super power per level from level two; the Psyscape picks at 4, 8 and 12 are prose. I.S.P. M.E. x6 +3D6 per level. Super abilities Cloaking and Heightened Sense of Touch by catalog name. The +3 save vs illusions is saves.other. The starting equipment is prose. Experience table: the Rithe column on printed 160."
---

## Lore

The Rithe are powerful psionic creatures from the distant world of Vek who say they have conquered their own system and travel between galaxies by a space warp they will not share. For 230 years they have traded weapons, spacecraft and raw materials with the Tarlok for goods and millions of slaves, for purposes unknown, and they pay obscene amounts for Seeron's superbeings. About a thousand are on Seeron studying, interrogating and experimenting on the rebel superbeings. Physically alien: a thick V-shaped floating body tapering to a spiked, bladed tail, no neck, large dark almond eyes, a toothless side-opening mouth, and three-tentacle arms. Proud, stoic, cold and calculating.

## GM Notes

Allies of the Tarlok, usually given the honorary rank of Warlor Gar; respected and feared by the Lashreg and Nazeer; they use the Tandori as agents and enforcers. Hated by the Seleniak and Seeronians, and perhaps by the Blhaze through Victor and Nebular. Rifts: thought dangerously pathological in Phase World and disliked by the Prometheans; chess masters who use living beings as pawns; ties to the Splugorth, Naruni and a group of Sunaj assassins; they hope to reach Rifts Earth and each carve out a territory. NPC average level 1D4+3; leaders and elders 1D6+6. Size 5-6 feet plus a 6-7 foot tail, 140-180 pounds, lifespan about 90 years.
