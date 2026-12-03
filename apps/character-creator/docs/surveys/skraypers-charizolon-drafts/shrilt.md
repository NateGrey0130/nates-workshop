---
id: shrilt
name: Shrilt
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.46-48
category: rcc
tags: [stealth, wilderness]
attribute_dice: { IQ: "1d4+4", ME: "2d6", MA: "4d6", PS: "3d6", PP: "3d6+6", PE: "3d6+6", PB: "2d6", Spd: "4d6+28" }
hit_points_base: "P.E. + 1d6 per level"
sdc_base: "2d4x10"
ppe_base: "5d6"
psionics_allowed: false
xp_table: [0, 1901, 3601, 7201, 14401, 24501, 35001, 45001, 65001, 85001, 115001, 145001, 185001, 250001, 310001]
occ_restrictions:
  except: ["group:clergy", "group:men-of-arms", "group:optional", "group:magic", "group:psychic"]
  note: "An O.C.C. cannot be selected (printed 48): the Shrilt has its R.C.C. skills and additional skills only. Every O.C.C. group is excluded."
bonuses:
  combat: { attacks_base: 3, initiative: 1, strike: 1 }
  saves: { toxins_poisons: 1, harmful_drugs: 1 }
  at_level:
    - { level: 2, combat: { attacks: 1, initiative: 1 } }
    - { level: 3, combat: { initiative: 1 } }
    - { level: 4, combat: { initiative: 1 } }
    - { level: 5, combat: { attacks: 1 } }
    - { level: 6, combat: { initiative: 1 } }
    - { level: 8, combat: { attacks: 1 } }
    - { level: 9, combat: { initiative: 1 } }
    - { level: 11, combat: { attacks: 1 } }
    - { level: 12, combat: { initiative: 1 } }
    - { level: 15, combat: { attacks: 1, initiative: 1 } }
skills:
  occ_skills:
    - { name: "Language: Native Tongue", base: 98, per_level: 0, note: "Understands and speaks Talaveran." }
    - { name: "Language: Other", base: 70, per_level: 5, note: "Seeronian (+20%). A third language of choice, also +20%, is added by hand." }
    - { name: "Gymnastics", base: 30, per_level: 5 }
    - { name: "Swimming", base: 50, per_level: 5, note: "Printed as Swim." }
    - { name: "Dance", base: 30, per_level: 5 }
    - { name: "Escape Artist", base: 40, per_level: 5, note: "+10%" }
    - { name: "Palming", base: 20, per_level: 5 }
    - { name: "Pick Locks", base: 20, per_level: 5, note: "-10%; yes, minus." }
    - { name: "Identify Plants & Fruit", base: 35, per_level: 5, note: "+10%" }
    - { name: "Land Navigation", base: 56, per_level: 4, note: "+20%" }
    - { name: "Wilderness Survival", base: 50, per_level: 5, note: "+20%" }
  occ_related_skills:
    count: 4
    schedule: [{ level: 2, count: 1 }, { level: 4, count: 1 }, { level: 6, count: 1 }, { level: 8, count: 1 }, { level: 10, count: 1 }, { level: 14, count: 1 }]
    categories:
      - "Domestic"
      - { name: "Rogue", except: ["Cardsharp", "Computer Hacking", "Safe-Cracking"] }
      - { name: "Technical", only: ["Art", "Language: Other"], bonus: 10 }
      - "Wilderness"
      - { name: "Weapon Proficiencies", note: "Rudimentary and light weapons only." }
  secondary_skills:
    count: 0
natural_abilities:
  - { name: "Natural Climbers and Acrobats", description: "As the Seleniak: fearless of heights; climbs, runs and leaps through trees and across rooftops two to three times faster than a human runs on the flat. Sense of balance 80% +2% per level; walk a tightrope or ledge 80% +2% per level; climb walls 82% +1% per level; climb rope, vines and trees 90% +1% per level; back flip 70% +2% per level. Smaller and lighter, a Shrilt lives higher in the thinner branches. Speed doubles when climbing or swinging." }
  - { name: "Leaping", description: "From a standing position, 15 feet (4.6 m) high or 8 feet (2.4 m) lengthwise, +2 feet (0.6 m) per level of experience; double from a running start or a leap down from a height, +150% when swinging through the air." }
  - { name: "Landing on One's Feet", description: "83% +1% per level to land without injury or losing a step from a drop of up to 150 feet (45.7 m), and keep moving without pause; -10% per 50 feet (15.2 m) above that. A failed roll takes 2D6 damage per 50 feet of height and loses two melee actions and initiative." }
  - { name: "Precision Leaping and Grabbing", description: "As the Seleniak, except a leaping tackle knocks a larger opponent down only 01-35%. Pulling an item from a hand: 1D20 for surprise, then 1D20 contest, +2 with surprise, defender wins ties." }
  - { name: "Vision", description: "Keen, hawk-like color vision; can see a flagpole a mile and a half (2.4 km) away. No nightvision or supersenses." }
  - { name: "Prehensile Feet and Tail", description: "Double jointed throughout and can pop the hip joints in and out; ambidextrous, though without a human's or Seleniak's manual dexterity. The feet grasp and carry as hands and perform skills at -10%. The prehensile tail is a fifth limb: it grabs, carries, wields hand-held melee weapons and whips out fast and accurately; strike and parry bonuses apply to it." }
  - { name: "Not a Mega-Damage Creature", description: "Needs M.D.C. armor or magic in Rifts and other Mega-Damage settings. No natural A.R. and no Horror Factor. Punches and kicks do not inflict Mega-Damage." }
special_abilities:
  - { name: "Natural Attacks", description: "Three attacks, +1 at levels 2, 5, 8, 11 and 15; using the tail counts as one extra attack or action per round. Not aggressive fighters. Bite 1D4; whipping tail strike and head butt as a punch; one-handed claw strike 1D6 +P.S. punch damage; +1 point of damage to every kick. Can use simple tools and light weapons, pistols included." }
  - { name: "Acrobatic Dodge", description: "+4 to dodge when running, leaping or swinging." }
trackable_resources: []
restrictions:
  - "Optional player character: ideal as a mischievous, gentle, child-like character or NPC; some are selfish or evil spies, thieves and assassins."
  - "Alignment: any, but most are unprincipled (45%) or anarchist (30%)."
  - "Intelligence and maturity of a 6-10 year old human child: speaks in short sentences with simple words, but learns languages quickly and reads body language well."
  - "Magic: none, and lacks the intelligence and discipline to learn; may use simple magic items. Psionics: none."
  - "Cybernetics: none except for health; a Shrilt slave or minion might get simple implants or partial bionics such as a sensor or weapon hand."
  - "Money: no real use for it and cannot count, though it grasps that money buys food and toys."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 46-48 (cache p046-p048, page_offset 0, OCR of a scan, checked against renders of printed 47 and 48). The Shrilt cannot select an O.C.C. (printed 48), so its S.D.C. 2D4x10 is stored as sdc_base and every O.C.C. group is excluded; its four additional skills at level one and one more at levels 2, 4, 6, 8, 10 and 14 are stored as related skills. Attacks: three, +1 at levels 2, 5, 8, 11 and 15; the tail's extra attack or action is read as one of those, not added. Talaveran is the native language; Seeronian is Language: Other at +20%, and the third language of choice is left to the player because the catalog holds one Language: Other row. Pick Locks is printed at -10% and stored 10 below the catalog base. Card sharp, computer hacking and safecracking are the catalog's Cardsharp, Computer Hacking and Safe-Cracking. Natural Climbers and Acrobats repeats the Seleniak figures (printed 40-41). Experience table: the Shrilt column on printed 160."
---

## Lore

The Shrilt are small, lemur-like tree people of Talavera's rain forests, perhaps distant cousins of the Seleniak, with a black mane, long thin limbs, prehensile feet and tail, and tiny squinting eyes. Gentle, curious, playful and lazy, they scavenge insects, fruit and garbage, love to dress up in "fun clothes" and play pranks, and are especially devoted to children and the sick. Hundreds brought to Rylor on Seeron to eat the insect pests called Wikkles escaped into the skraypers and multiplied past a hundred thousand, earning the name Girder Rats. The Tarlok and Lashreg treat them as pests marked for extermination.

## GM Notes

Rifts: another D-Bee refugee group, at home in jungles, forests, cities with tall buildings and the 'Burbs, accepting of those who accept them. Slavers and the Splugorth may want them as pets, simple-minded henchmen or test subjects.
