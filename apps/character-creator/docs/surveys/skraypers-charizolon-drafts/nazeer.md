---
id: nazeer
name: Nazeer
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.33-36
category: rcc
tags: [combat, hunter, evil]
attribute_dice: { IQ: "2d6+4", ME: "3d6", MA: "2d6", PS: "4d6+12", PP: "3d6+4", PE: "3d6+4", PB: "1d4", Spd: "2d6+6" }
hit_points_base: "P.E. + 2d6 per level"
sdc_base: "2d4x10 + 1d6 per level"
mdc_from_hp_sdc: true
ppe_base: "2d6"
horror_factor: 13
xp_table: [0, 2401, 4801, 9601, 19001, 27001, 37001, 52001, 72001, 96001, 131001, 180001, 229001, 278001, 337001]
bonuses:
  combat: { attacks_base: 5, initiative: 2, pull_punch: 3, disarm: 4, strike: 2, parry: 2, dodge: 2, automatic_dodge: 4 }
  saves: { toxins_poisons: 2, possession: 2, horror_factor: 6 }
  at_level:
    - { level: 3, combat: { initiative: 2, attacks: 1 } }
    - { level: 6, combat: { initiative: 2, attacks: 1 }, saves: { horror_factor: 1 } }
    - { level: 9, combat: { initiative: 2, attacks: 1 } }
    - { level: 12, combat: { initiative: 2, attacks: 1 }, saves: { horror_factor: 1 } }
psionics:
  type: "master"
  isp_base: "M.E. x6, +4d6 per level"
  powers: ["Telepathy", "Sixth Sense", "See Aura", "See The Invisible", "Mind Block", "Resist Fatigue", "Resist Hunger", "Telekinesis", "Telekinetic Punch", "Telekinetic Push", "Telekinetic Leap", "Levitation", "Hydrokinesis", "Deaden Senses", "Intuitive Combat", "Psionic Invisibility", "Psychic Body Field"]
  powers_starting: 2
  powers_starting_groups:
    - { count: 2, categories: ["Super"], note: "Two Super psionic powers of choice." }
  categories_allowed: ["Physical", "Sensitive", "Super"]
  powers_schedule:
    - { level: 3, count: 2, categories: ["Physical", "Sensitive"], note: "Two lesser powers from Physical or Sensitive, or one Super power instead. The Rifts Psyscape powers are also open at this pick." }
    - { level: 6, count: 2, categories: ["Physical", "Sensitive"], note: "Two lesser powers from Physical or Sensitive, or one Super power instead. The Rifts Psyscape powers are also open at this pick." }
    - { level: 9, count: 2, categories: ["Physical", "Sensitive"], note: "Two lesser powers from Physical or Sensitive, or one Super power instead. The Rifts Psyscape powers are also open at this pick." }
    - { level: 12, count: 2, categories: ["Physical", "Sensitive"], note: "Two lesser powers from Physical or Sensitive, or one Super power instead. The Rifts Psyscape powers are also open at this pick." }
skills:
  occ_skills:
    - { name: "Climbing", base: 60, per_level: 5, note: "+20%" }
    - { name: "Prowl", base: 45, per_level: 5, note: "+20%; +10% more when submerged in water." }
    - { name: "Acrobatics", base: 30, per_level: 5, note: "Swings through trees and along rooftops and scales walls." }
    - { name: "Land Navigation", base: 56, per_level: 4, note: "+20%" }
    - { name: "Intelligence", base: 42, per_level: 4, note: "+10%" }
    - { name: "Tracking (people)", base: 45, per_level: 5, note: "Tracking (+20%)." }
    - { name: "Wilderness Survival", base: 50, per_level: 5, note: "+20%" }
    - { name: "Streetwise", base: 30, per_level: 4, note: "+10%" }
    - { name: "W.P. Paired Weapons", base: 0, per_level: 0 }
    - { choose: 1, categories: ["Weapon Proficiencies"], note: "W.P. Ancient of choice; 60% take W.P. Axe." }
    - { name: "Mathematics: Basic", base: 55, per_level: 5, note: "+10%" }
    - { choose: 3, categories: ["Rogue", "Espionage"], note: "Three Rogue or Espionage skills of choice." }
    - { choose: 5, categories: ["Communications", "Military", "Pilot", "Technical", "Wilderness", "Weapon Proficiencies"], note: "Five skills of choice from Communications, Military, Pilot, Technical, Wilderness and W.P." }
natural_abilities:
  - { name: "Day Vision", description: "Fairly good daylight vision to 1000 feet (305 m); beyond that, shapes and colors are recognizable but out of focus." }
  - { name: "Nightvision and Infrared Sight", description: "600 feet (183 m); beyond that range images blur." }
  - { name: "Natural Swimmer", description: "Swimming 88% +1% per level of experience; holds breath 1D6+10 minutes; maximum depth 300 feet (91.5 m). Speed is six times normal when swimming. Breathes through slots on top of the head, so it can move through water with only the top of the head showing (+10% to prowl when submerged)." }
  - { name: "Understand and Speak Most Languages", description: "Telepathy lets the Nazeer understand and speak most languages, equal to a universal language skill of 60% +1% per level of experience." }
  - { name: "Extraordinary Strength and Ambidexterity", description: "Superhuman strength and equal use of both hands. P.S. counts as Extraordinary in an S.D.C. setting and Supernatural in Rifts or another Mega-Damage setting, where bite, claw, tail and punches inflict Mega-Damage." }
  - { name: "Prehensile Tail", description: "The muscular serpentine body ends in a prehensile tail that grabs, holds and carries objects, wields them as weapons, and helps it climb and swim. The neck turns through 200 degrees and bends almost fully back. Bone spines on the back and elbows defend against surprise attacks." }
  - { name: "Bio-Regeneration", description: "Regenerates 2D6 points of damage per 24 hours and regrows internal organs and eyes: half the lower body within four months, a hand in six months, an entire arm in one year. Destroying the head and brain kills." }
  - { name: "Natural Armor", description: "A.R. 11; not applicable in Rifts or other Mega-Damage settings, where Hit Points and S.D.C. combine into the main body's M.D.C.; a minor M.D.C. creature with supernatural P.S. Some wear partial upper-body armor (90 S.D.C. or 50 M.D.C.)." }
special_abilities:
  - { name: "Natural Attacks", description: "Five physical or psionic attacks per melee, +1 at levels 3, 6, 9 and 12. S.D.C. settings: bite with mandibles only 4D6; bite with mandibles and mouth 6D6; head butt as a punch +P.S. bonus; elbow strike 1D6 +P.S. bonus; one-hand claw 2D6+3 +P.S. bonus; two-hand simultaneous claw 5D6 +P.S. bonus (one attack, but cannot parry or dodge the next attack); tail strike 4D6 +P.S. bonus. Rifts: punches and head butts by supernatural P.S.; mandible bite 4D6 M.D.; full bite 6D6 M.D.; elbow 1D6 M.D., tail 2D6 M.D., one-hand claw 3D6 M.D. and two-hand claw 6D6 M.D., each plus supernatural P.S. damage. A tail or single-hand claw strike can be a power punch; the bite and two-hand claw cannot." }
  - { name: "Paired Weapons", description: "Loves blade weapons, especially Tarlok axes and Byomers, and Vibro-Blades and magic weapons." }
  - { name: "Horror Factor in Packs", description: "Horror Factor 13, +3 when facing a pack of four or more." }
trackable_resources: []
restrictions:
  - "Player characters: the book calls the Nazeer ideal NPC villains; a player Nazeer is likely one of the rare good or selfish ones, and those who fight the Tarlok or other Nazeer are hunted as insane traitors."
  - "Alignment: any, but most are evil: aberrant (10%), miscreant (50%), diabolic (20%), anarchist (10%), other (10%)."
  - "Magic: none, but they use magic items and love magic weapons, especially rune and Bio-Wizard weapons. Cybernetics: none by choice."
  - "Money: hoards whatever money and possessions it can, like a greedy dragon."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 33-36 (cache p033-p036, page_offset 0, OCR of a scan). +2 on initiative at levels 1, 3, 6, 9 and 12 is stored as a base of 2 and +2 at each later level. Heroes Unlimited and Rifts psionics are both printed; stored is the Rifts list, the H.U. list plus four powers. Telepathy is printed at three times normal range; Telekinesis is the lesser, Physical power. The Psyscape powers the book opens at levels 3, 6, 9 and 12 are noted on those picks. 'W.P. Ancient of choice' is stored as one W.P. of choice. The additional skills (Basic Math, three Rogue or Espionage, five from six categories) are a fixed set at creation and are stored as R.C.C. skills. Experience table: the Nazeer and Dreadlor column on printed 160."
---

## Lore

The Nazeer are serpentine, insect-mandibled predators from the swamps of Razuul, a moon of Forschell, once nomadic hunters who fought the Tarlok invasion until 70% of them were dead. Within a generation they embraced their conquerors, and today they are the most trusted of the Tarlok slave races: guards, trackers, assassins, torturers, slave masters and Special Forces troops who hunt Seeronian rebels and superbeings in pairs and squads. They hate the Glinerach, their ancient prey.

## GM Notes

Rifts: drawn to evil sorcerers, the Federation of Magic, dragons, demons and the Splugorth; natural assassins, bandits, pirates, bounty hunters and mercenaries.
