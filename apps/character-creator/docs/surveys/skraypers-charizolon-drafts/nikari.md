---
id: nikari
name: Nikari
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.52-54
category: rcc
tags: [flyer, combat]
attribute_dice: { IQ: "3d6", ME: "3d6", MA: "2d6", PS: "4d6+28", PP: "3d6+4", PE: "3d6+6", PB: "2d6", Spd: "2d6" }
hit_points_base: "P.E. + 2d6 per level"
sdc_base: "1d6x100 + 5d6 per level"
mdc_from_hp_sdc: true
ppe_base: "5d6"
horror_factor: 16
psionics_allowed: false
xp_table: [0, 2101, 4201, 8401, 17201, 25401, 35801, 51001, 71201, 96401, 131601, 181801, 232001, 282201, 342401]
super_abilities: { abilities: ["Energy Expulsion: Fire", "Radar", "Super Vision: Advanced Sight"] }
occ_restrictions:
  except: ["group:clergy", "group:men-of-arms", "group:optional", "group:magic", "group:psychic"]
  note: "An O.C.C. cannot be selected (printed 54): the Nikari has its R.C.C. skills and additional skills only. Every O.C.C. group is excluded."
bonuses:
  combat: { attacks_base: 3, initiative: 1, pull_punch: 3, roll: 4 }
  saves: { horror_factor: 4 }
  at_level:
    - { level: 2, combat: { attacks: 1 } }
    - { level: 3, combat: { initiative: 1 } }
    - { level: 4, combat: { attacks: 1 } }
    - { level: 6, combat: { attacks: 1, initiative: 1 } }
    - { level: 8, combat: { attacks: 1 } }
    - { level: 9, combat: { initiative: 1 } }
    - { level: 11, combat: { attacks: 1 } }
    - { level: 12, combat: { initiative: 1 } }
    - { level: 14, combat: { attacks: 1 } }
    - { level: 15, combat: { initiative: 1 } }
skills:
  occ_skills:
    - { name: "Language: Native Tongue", base: 98, per_level: 0, note: "Understands and speaks Dilmean." }
    - { name: "Language: Other", base: 60, per_level: 5, note: "Two languages of choice (+10%); the second is added by hand." }
    - { name: "Climbing", base: 45, per_level: 5, note: "Climb (+5%)." }
    - { name: "Camouflage", base: 30, per_level: 5, note: "+10%" }
    - { name: "Mathematics: Basic", base: 55, per_level: 5, note: "+10%" }
    - { name: "Navigation", base: 50, per_level: 5, note: "+10%" }
    - { name: "Land Navigation", base: 56, per_level: 4, note: "+20%" }
    - { name: "Wilderness Survival", base: 50, per_level: 5, note: "+20%" }
  occ_related_skills:
    count: 5
    schedule: [{ level: 2, count: 2 }, { level: 4, count: 2 }, { level: 7, count: 2 }, { level: 10, count: 2 }, { level: 14, count: 2 }]
    categories:
      - "Communications"
      - "Domestic"
      - "Espionage"
      - "Military"
      - "Rogue"
      - { name: "Science", only: ["Mathematics: Basic", "Mathematics: Advanced"], note: "Math only." }
      - "Technical"
      - "Wilderness"
      - "Weapon Proficiencies"
  secondary_skills:
    count: 0
natural_abilities:
  - { name: "Vision", description: "Keen, sharp, hawk-like color vision, but no special nightvision or supersenses; can see a cactus or a rabbit two miles (3.2 km) away (equal to the power Advanced Sight)." }
  - { name: "Flight", description: "Wings with a wingspan of about 20 feet (6 m); flies as fast as the lighter Klied, perhaps more by superhuman power than nature. Spd 6D6+90 flying, rolled by hand (the sheet's Spd is the 2D6 running and climbing figure); double when diving from on high, but -3 to parry, dodge and pull punch in a dive." }
  - { name: "Superhuman P.S.", description: "P.S. equals the Minor Super Ability: carries 200 times P.S. in pounds and lifts 300 times P.S. Already factored into the attribute; do not roll for increased strength. Supernatural P.S. in Rifts or any Mega-Damage setting." }
  - { name: "High Tolerance to Cold", description: "Comfortable from about 60 degrees Fahrenheit down to 60 below zero; above 75 feels hot and 90 or more an inferno. From 60 below down to 120 below zero is tolerable for short periods or with protective covering, but hurts over time, like a human in a light jacket and gloves around zero degrees." }
  - { name: "Natural Exoskeleton", description: "Rock-hard exoskeleton: A.R. 17, not applicable in a Mega-Damage setting, where Hit Points and S.D.C. combine into the main body's M.D.C. A Mega-Damage creature with supernatural P.S. in Rifts. Considered a superbeing." }
special_abilities:
  - { name: "Flying Combat", description: "+1 to strike and parry and +4 to dodge when flying. Not added to the sheet." }
  - { name: "Natural Attacks", description: "Three physical attacks, +1 at levels 2, 4, 6, 8, 11 and 14; use of the tail counts as one extra attack or action per round. S.D.C. damage: wing strike as a punch +P.S. bonus; head butt 2D6 +P.S. bonus; bite 1D6; stinger slash 3D6 and stinger stab 4D6 +P.S. bonus (the stingers are the size of a sword and a long dagger); forearm strike 3D6 +P.S. bonus; one-handed claw strike 2D6 +P.S. bonus; two-handed simultaneous claw strike 5D6 +P.S. bonus, one attack, but cannot parry or dodge the next attack. Can also use tools and weapons." }
  - { name: "Rifts Mega-Damage Attacks", description: "Punches, kicks and head butts inflict supernatural P.S. M.D., except: wing strike as a supernatural punch; head butt 1D6 M.D.; bite 1D6 S.D.C. only; stinger slash 2D6 M.D.; stinger stab 3D6 M.D.; forearm strike 2D6 M.D.; one-handed claw 2D6 M.D.; each plus supernatural P.S. M.D. Two-handed claw strike 4D6 M.D. plus punch damage, one attack, no parry or dodge of the next attack. Flying claw, forearm or stinger: 6D6 M.D. plus punch damage, counts as two attacks, only when flying at Spd 50 or higher. A one-handed claw strike can be a power punch; the bite, tail strike and two-handed claw strike cannot." }
  - { name: "Super Abilities", description: "Energy Expulsion: Fire (Major Super Ability) and Radar (Minor Super Ability), as described in Heroes Unlimited." }
trackable_resources: []
restrictions:
  - "Optional player character: size and alien appearance make them harder to play, but experienced players should have minimal problems; great NPCs, villains and henchmen. Some serve the Tarlok."
  - "Alignment: any."
  - "Skill penalties: -20% (yes, minus) to Swimming and Prowl; Disguise and Gymnastics are impossible, because the wings get in the way. Not applied by the sheet."
  - "Magic: none in the Charizolon System. In Rifts most have no interest; the few who do favor Ley Line Walker, Warlock and Stone Magic, and may use magic items and enchanted weapons. Psionics: none."
  - "Cybernetics: none, and they avoid them."
  - "Equipment: player characters start with two weapons of choice and 1D4+2 additional E-clips or ammo, a knife, backpack, utility belt, web belt, 1D4 sacks, a language translator and some personal items."
  - "Money: as humans and Seeronians; slaves are provided for by their masters, refugees and freedom fighters scrounge."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 52-54 (cache p052-p054, page_offset 0, OCR of a scan; cache p053 holds only the text under an illustration, checked against renders of printed 52, 53 and 54). The Nikari cannot select an O.C.C. (printed 54), so its S.D.C. 1D6x100 +5D6 per level is stored as sdc_base and every O.C.C. group is excluded; its five additional skills at level one and two more at levels 2, 4, 7, 10 and 14 are stored as related skills, Science limited to the two Mathematics rows. Attacks: three, +1 at levels 2, 4, 6, 8, 11 and 14; the tail's extra attack or action is read as one of those, not added, as for the Shrilt. Initiative +1 at levels 1, 3, 6, 9, 12 and 15. The flying Spd 6D6+90 is not stored; the 2D6 running and climbing roll is. Dilmean is the native language; the two languages of choice share the one Language: Other row. Super abilities are granted by catalog name; the Superhuman P.S. is already in the P.S. roll, so it is prose. The starting equipment is prose, not equipment_starting. Experience table: the Cyden, Klied, Nikari and Lashreg column on printed 160."
---

## Lore

The Nikari, the "Devil Hornets," are cousins of the Klied: huge winged monstrosities with an insect-like lower body, six tiny legs, a pair of sword- and dagger-sized stingers, spiked armored forearms and a black and purple exoskeleton. Loners, suspicious and pragmatic, they see combat as life or death, rarely bluff, and offer surrender only once. They live in clans of 4-16 high in Dilm's northern mountains, 80% above 20,000 feet where Tarlok vehicles struggle, so the plague touched only 10% of them and only 26% have fallen to the Tarlok, who mostly leave them be.

## GM Notes

Rifts: much the same as the Klied. A few hundred escaped slaves are on Seeron, and some evil Nikari work for the Tarlok as loyal slaves and hunters.
