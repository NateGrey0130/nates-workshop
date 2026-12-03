---
id: freedom-fighter-skraypers
occ_group: men-of-arms
name: Freedom Fighter/Rebel
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.108-109
category: occ
tags: [combat, beginner]
men_of_arms: true
attribute_requirements: { IQ: 7, PS: 8 }
xp_table: [0, 2121, 4241, 8481, 16961, 24961, 34961, 49961, 69961, 94961, 129961, 179961, 229961, 279961, 329961]
bonuses:
  combat: { initiative: 1 }
  saves: { horror_factor: 1 }
  pools: { sdc: "3d6" }
skills:
  hand_to_hand: { costs: { expert: 1, martial_arts: 2 } }
  occ_skills:
    - { name: "Language: Native Tongue", base: 98, per_level: 0, note: "Speaks the native language at 98%." }
    - { name: "Literacy: Native Language", base: 98, per_level: 0, note: "The literacy half of speaks and is literate in the native language at 98%." }
    - { choose: 1, from: ["Language: Other"], bonus: 20, note: "One additional language of choice (+20%). The picker asks which." }
    - { name: "Mathematics: Basic", base: 60, per_level: 5, note: "Basic Math (+15%)." }
    - { name: "Radio: Basic", base: 50, per_level: 5, note: "+5%" }
    - { name: "Computer Operation", base: 50, per_level: 5, note: "+10%" }
    - { name: "Hover Craft (ground)", base: 60, per_level: 5, note: "Printed as Pilot: Hover Vehicle (+10%)." }
    - { name: "Jet Packs", base: 47, per_level: 4, note: "Printed as Pilot: Jet Pack (+5%)." }
    - { name: "Land Navigation", base: 41, per_level: 4, note: "+5%" }
    - { name: "Intelligence", base: 42, per_level: 4, note: "+10%" }
    - { name: "Military Etiquette", base: 45, per_level: 5, note: "+10%" }
    - { name: "Find Contraband", base: 36, per_level: 4, note: "+10%" }
    - { name: "Streetwise", base: 22, per_level: 4, note: "+2%" }
    - { name: "Running", base: 0, per_level: 0 }
    - { name: "Climbing", base: 50, per_level: 5, note: "+10%" }
    - { name: "W.P. Energy Pistol", base: 0, per_level: 0 }
    - { name: "W.P. Energy Rifle", base: 0, per_level: 0 }
    - { choose: 1, categories: ["Weapon Proficiencies"], note: "W.P. of choice." }
    - { name: "Hand to Hand: Basic", base: 0, per_level: 0, note: "Can be changed to Expert for the cost of one O.C.C. Related skill, or to Martial Arts for the cost of two." }
    - { choose: 4, categories: ["Military", "Rogue"], bonus: 5, note: "The first four O.C.C. Related skills: four from either the Military or Rogue categories (+5% for either)." }
  occ_related_skills:
    count: 4
    categories:
      - { name: "Communications", bonus: 5 }
      - { name: "Domestic", bonus: 10 }
      - { name: "Electrical", only: ["Basic Electronics"], bonus: 5 }
      - { name: "Mechanical", only: ["Basic Mechanics"], bonus: 5 }
      - { name: "Medical", only: ["First Aid"], bonus: 10 }
      - "Military"
      - { name: "Physical", except: ["Acrobatics"] }
      - { name: "Pilot", except: ["Military: Jet Fighters", "Military: Tanks & APCs", "Military: Combat Helicopter", "Military: Submersibles", "Military: Warships & Patrol Boats", "Robots & Power Armor", "Robot Combat: Basic", "Robot Combat Elite", "Combat Driving", "Flight System Combat", "Jump Bike Combat", "Air Assault Armor", "Combat Pod", "Space: Space Fighter", "Fighter Combat: Basic", "Fighter Combat: Elite", "Symbiotic Conduit Vehicle Combat"] }
      - "Pilot Related"
      - "Rogue"
      - { name: "Science", only: ["Mathematics: Basic", "Mathematics: Advanced", "Chemistry"] }
      - { name: "Technical", bonus: 10 }
      - "Weapon Proficiencies"
      - "Wilderness"
    schedule: [{ level: 3, count: 1 }, { level: 6, count: 1 }, { level: 9, count: 1 }, { level: 12, count: 1 }]
    note: "Four other skills of choice, plus one at levels 3, 6, 9 and 12. Espionage: none. Pilot: any non-combat vehicle. A superbeing Freedom Fighter gets only half the number of O.C.C. Related and Secondary skills."
  secondary_skills:
    count: 2
    categories:
      - "Communications"
      - "Domestic"
      - { name: "Electrical", only: ["Basic Electronics"] }
      - { name: "Mechanical", only: ["Basic Mechanics"] }
      - { name: "Medical", only: ["First Aid"] }
      - "Military"
      - { name: "Physical", except: ["Acrobatics"] }
      - { name: "Pilot", except: ["Military: Jet Fighters", "Military: Tanks & APCs", "Military: Combat Helicopter", "Military: Submersibles", "Military: Warships & Patrol Boats", "Robots & Power Armor", "Robot Combat: Basic", "Robot Combat Elite", "Combat Driving", "Flight System Combat", "Jump Bike Combat", "Air Assault Armor", "Combat Pod", "Space: Space Fighter", "Fighter Combat: Basic", "Fighter Combat: Elite", "Symbiotic Conduit Vehicle Combat"] }
      - "Pilot Related"
      - "Rogue"
      - { name: "Science", only: ["Mathematics: Basic", "Mathematics: Advanced", "Chemistry"] }
      - "Technical"
      - "Weapon Proficiencies"
      - "Wilderness"
    schedule: [{ level: 3, count: 2 }, { level: 6, count: 2 }, { level: 10, count: 2 }, { level: 14, count: 2 }]
trackable_resources: []
restrictions:
  - "Alignment: any, but usually good or selfish."
  - "Who: most are ordinary Humans, Seermans and Talus with their racial characteristics and bonuses, and none has super abilities (Seermans keep their psionics). About 65% keep civilian identities and jobs; about 35% are full-time fighters underground. A superbeing may be a Freedom Fighter with the same skills, but gets only half the number of O.C.C. Related and Secondary skills."
  - "Equipment: light body armor, one energy pistol and 1D4+1 E-Clips, one energy rifle or Tarlok energy melee weapon (axe, sword and the like), one non-energy weapon of choice, survival knife, multi-blade pocket-knife, compass, wristwatch, gloves, utility belt, first-aid kit, air filter and gas mask, fatigues, combat boots, backpack, canteen and personal items. Extra weapons, explosives, forged documents and data from the freedom fighter organizations only for special assignments."
  - "Heroes Unlimited: may roll for Money and Equipment and use the Optional Rules (Heroes Unlimited, 2nd Ed., p.24-25)."
  - "Cybernetics: most have none to start, usually restricted to medical implants and prosthetics."
  - "Money: about the same as human Earthlings; everyone needs a job. Full-time rebels have food, shelter and basic equipment from the sponsoring organization plus an allowance of around 300 to 500 Seeronian credits a month."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 108-109 (cache p108-p109, page_offset 0, OCR of a scan, checked against renders of both pages). Printed as the Freedom Fighter O.C.C., stat block headed Freedom Fighter/Rebel O.C.C.; the id carries the book because Phase World's Freedom Fighter holds freedom-fighter. Stored as a men of arms O.C.C. (a paramilitary O.C.C.): the +3D6 S.D.C. is a pool bonus, with initiative +1 and save vs Horror Factor +1. The related skills' four from Military or Rogue (+5% for either) are an occ_skills choice group (bonus 5), leaving four related picks of choice plus one at levels 3, 6, 9 and 12. Pilot: any non-combat vehicles is the Pilot category less its combat and military rows (an except list); Espionage: None is left out. Secondary: two at levels 1, 3, 6, 10 and 14. The superbeing's halved related and secondary skills are prose. Hand to Hand: Basic to Expert costs one related skill, to Martial Arts two. Pilot: Hover Vehicle is Hover Craft (ground), Pilot: Jet Pack is Jet Packs, Science: Math is the two Mathematics rows. No starting money: the book prints Money as about the same as human Earthlings plus a monthly allowance, kept as prose. Equipment is prose. Experience table: no Freedom Fighter column on printed 160; the Average column, which the page's notes give to ordinary characters."
---

## Lore

The freedom fighters and rebels of Seeron come in all races, shapes and sizes, men and women devoted to freeing Seeron from the invading Tarlok. Most keep civilian lives and meet in secret, waging urban guerilla war of defiance, vandalism, sabotage and small strikes, and helping the Skraypers with shelter, food, medicine, information and the odd bit of firepower. The full-time fighters who have gone underground are the core of the movement.

## GM Notes

Enemies: the Tarlok, their evil minions and other dark forces. Allies: other freedom fighters, Skraypers and sympathizers; any enemy of the Tarlok is a potential friend. NPC average level 1-5.
