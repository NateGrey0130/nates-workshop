---
id: elite-freedom-fighter
occ_group: men-of-arms
name: Elite Freedom Fighter
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.109-110
category: occ
tags: [combat, stealth]
men_of_arms: true
attribute_requirements: { IQ: 10, PS: 10 }
xp_table: [0, 2121, 4241, 8481, 16961, 24961, 34961, 49961, 69961, 94961, 129961, 179961, 229961, 279961, 329961]
bonuses:
  combat: { initiative: 1 }
  saves: { horror_factor: 3 }
  pools: { sdc: "4d6+10" }
skills:
  hand_to_hand: { costs: { martial_arts: 1, assassin: 1 }, conditions: { assassin: "anarchist or evil alignment" } }
  occ_skills:
    - { name: "Language: Native Tongue", base: 98, per_level: 0, note: "Speaks the native language at 98%." }
    - { name: "Literacy: Native Language", base: 98, per_level: 0, note: "The literacy half of speaks and is literate in the native language at 98%." }
    - { choose: 1, from: ["Language: Other"], bonus: 20, note: "One additional language of choice (+20%). The picker asks which." }
    - { name: "Mathematics: Basic", base: 65, per_level: 5, note: "Basic Math (+20%)." }
    - { name: "Radio: Basic", base: 50, per_level: 5, note: "+5%" }
    - { name: "Computer Operation", base: 50, per_level: 5, note: "+10%" }
    - { name: "Hover Craft (ground)", base: 60, per_level: 5, note: "Printed as Pilot: Hover Vehicle (+10%)." }
    - { name: "Jet Packs", base: 57, per_level: 4, note: "Printed as Pilot: Jet Pack (+15%)." }
    - { name: "Land Navigation", base: 51, per_level: 4, note: "+15%" }
    - { name: "Intelligence", base: 47, per_level: 4, note: "+15%" }
    - { name: "Military Etiquette", base: 45, per_level: 5, note: "+10%" }
    - { name: "Find Contraband", base: 46, per_level: 4, note: "+20%" }
    - { name: "Streetwise", base: 26, per_level: 4, note: "+6%" }
    - { name: "Pick Locks", base: 40, per_level: 5, note: "+10%" }
    - { name: "Basic Electronics", base: 40, per_level: 5, note: "+10%" }
    - { name: "Demolitions", base: 70, per_level: 3, note: "+10%" }
    - { name: "Demolitions Disposal", base: 70, per_level: 3, note: "Printed as Demolitions: Disposal (+10%)." }
    - { name: "Athletics (general)", base: 0, per_level: 0, note: "Printed as General Athletics." }
    - { name: "Running", base: 0, per_level: 0 }
    - { name: "Climbing", base: 50, per_level: 5, note: "+10%" }
    - { name: "W.P. Energy Pistol", base: 0, per_level: 0 }
    - { name: "W.P. Energy Rifle", base: 0, per_level: 0 }
    - { choose: 1, categories: ["Weapon Proficiencies"], note: "W.P. of choice." }
    - { name: "Hand to Hand: Expert", base: 0, per_level: 0, note: "Can be changed to Martial Arts, or Assassin if anarchist or evil, for the cost of one O.C.C. Related skill." }
    - { choose: 4, categories: ["Espionage", "Rogue"], bonus: 10, note: "The first four O.C.C. Related skills: four from either the Espionage or Rogue categories (+10%)." }
  occ_related_skills:
    count: 3
    categories:
      - { name: "Communications", bonus: 10 }
      - { name: "Domestic", bonus: 10 }
      - "Electrical"
      - { name: "Espionage", bonus: 10 }
      - { name: "Mechanical", only: ["Basic Mechanics", "Automotive Mechanics"], bonus: 5 }
      - { name: "Medical", only: ["Paramedic"], bonus: 10 }
      - { name: "Military", bonus: 10 }
      - { name: "Physical", except: ["Acrobatics"] }
      - { name: "Pilot", bonus: 10 }
      - { name: "Pilot Related", bonus: 10 }
      - { name: "Rogue", bonus: 5 }
      - { name: "Science", only: ["Mathematics: Basic", "Mathematics: Advanced", "Chemistry"], bonus: 10 }
      - { name: "Technical", bonus: 10 }
      - "Weapon Proficiencies"
      - "Wilderness"
    schedule: [{ level: 3, count: 1 }, { level: 6, count: 1 }, { level: 9, count: 1 }, { level: 12, count: 1 }]
    note: "Three other skills of choice, plus one at levels 3, 6, 9 and 12. A superbeing Elite Freedom Fighter gets only half the number of O.C.C. Related and Secondary skills."
  secondary_skills:
    count: 2
    categories:
      - "Communications"
      - "Domestic"
      - "Electrical"
      - "Espionage"
      - { name: "Mechanical", only: ["Basic Mechanics", "Automotive Mechanics"] }
      - { name: "Medical", only: ["Paramedic"] }
      - "Military"
      - { name: "Physical", except: ["Acrobatics"] }
      - "Pilot"
      - "Pilot Related"
      - "Rogue"
      - { name: "Science", only: ["Mathematics: Basic", "Mathematics: Advanced", "Chemistry"] }
      - "Technical"
      - "Weapon Proficiencies"
      - "Wilderness"
    schedule: [{ level: 4, count: 2 }, { level: 8, count: 2 }, { level: 12, count: 2 }, { level: 15, count: 2 }]
trackable_resources: []
restrictions:
  - "Alignment: any, but usually good or selfish."
  - "Who: warriors trained in espionage, guerilla warfare, demolitions and serious fighting; most (90%) are full-time freedom fighters. A superbeing may be an Elite Freedom Fighter with the same skills, but gets only half the number of O.C.C. Related and Secondary skills."
  - "Equipment: light body armor (A.R. 14, 80 S.D.C./40 M.D.C.) and heavy body armor (A.R. 17, 140 S.D.C./70 M.D.C.), one energy pistol and six E-Clips, one energy rifle and six E-Clips, a Vibro-Sword (3D6 S.D.C./2D6 M.D.) or Tarlok energy melee weapon (axe, sword and the like), one non-energy weapon of choice, survival knife, 1D4+1 hand grenades, 1D4 flares, radio communicator built into the armor's helmet, pocket calculator, pocket flashlight, compass, wristwatch, cigarette lighter, language translator, a pair of handcuffs, lock-picking tools, gloves, utility belt, first-aid kit, air filter and gas mask, fatigues, black jumpsuit, combat boots, backpack, canteen and personal items. Extra weapons, explosives, forged documents and data from the freedom fighter organization only for special assignments."
  - "Heroes Unlimited: may roll for Money and Equipment and use the Optional Rules (Heroes Unlimited, 2nd Ed., p.24-25)."
  - "Cybernetics: most have none to start, usually restricted to medical implants and prosthetics."
  - "Money: about the same as human Earthlings; everyone needs a job. Full-time rebels have food, shelter and basic equipment from the sponsoring organization plus an allowance of around 500 to 700 Seeronian credits a month."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 109-110 (cache p109-p110, page_offset 0, OCR of a scan, checked against renders of both pages; Money, Enemies and Allies continue at the head of printed 110). Printed as the Elite Freedom Fighter O.C.C., stat block headed Elite Freedom Fighter/Special Forces/Saboteur. Stored as a men of arms O.C.C.: the Bonuses line's 4D6+10 S.D.C. is a pool bonus, with initiative +1 and save vs Horror Factor +3. The related skills' four from Espionage or Rogue (+10%) are an occ_skills choice group (bonus 10), leaving three related picks of choice plus one at levels 3, 6, 9 and 12; the category list prints Rogue at +5% for the other picks. Secondary: two at levels 1, 4, 8, 12 and 15. The superbeing's halved related and secondary skills are prose. Hand to Hand: Expert to Martial Arts, or Assassin if anarchist or evil, costs one related skill. Pilot: Hover Vehicle is Hover Craft (ground), Pilot: Jet Pack is Jet Packs, Demolitions: Disposal is Demolitions Disposal, General Athletics is Athletics (general), Science: Math is the two Mathematics rows. No starting money: the book prints Money as about the same as human Earthlings plus a monthly allowance, kept as prose. Equipment is prose. Experience table: no Elite Freedom Fighter column on printed 160; the Average column, which the page's notes give to ordinary characters."
---

## Lore

The elite of Seeron's resistance: special forces and saboteurs with training and experience in espionage, guerilla warfare, demolitions and serious fighting, nearly all of them full-time fighters.

## GM Notes

Enemies: the Tarlok, their evil minions and other dark forces. Allies: other freedom fighters, Skraypers and sympathizers; any enemy of the Tarlok is a potential friend. NPC average level 2-7.
