---
id: control-agent
occ_group: men-of-arms
name: Control Agent
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.106-107
category: occ
tags: [hunter, stealth, evil]
men_of_arms: true
attribute_requirements: { IQ: 10, PS: 10 }
xp_table: [0, 2121, 4241, 8481, 16961, 24961, 34961, 49961, 69961, 94961, 129961, 179961, 229961, 279961, 329961]
bonuses:
  combat: { initiative: 2, disarm: 1 }
  saves: { horror_factor: 4 }
  pools: { sdc: "5d6+6" }
skills:
  hand_to_hand: { costs: { martial_arts: 1, assassin: 1 }, conditions: { assassin: "anarchist or evil alignment" } }
  occ_skills:
    - { name: "Language: Native Tongue", base: 98, per_level: 0, note: "Speaks the native language at 98%." }
    - { name: "Literacy: Native Language", base: 98, per_level: 0, note: "The literacy half of speaks and literate in the native language at 98%." }
    - { choose: 1, from: ["Language: Other"], bonus: 20, note: "One additional language of choice (+20%). The picker asks which." }
    - { name: "Mathematics: Basic", base: 65, per_level: 5, note: "Basic Math (+20%)." }
    - { name: "Radio: Basic", base: 55, per_level: 5, note: "+10%" }
    - { name: "Surveillance", base: 45, per_level: 5, note: "Printed as Surveillance Systems (+15%)." }
    - { name: "Computer Operation", base: 50, per_level: 5, note: "+10%" }
    - { name: "Hover Craft (ground)", base: 60, per_level: 5, note: "Printed as Pilot: Hover Vehicle (+10%)." }
    - { name: "Jet Packs", base: 57, per_level: 4, note: "Printed as Pilot: Jet Pack (+15%)." }
    - { name: "Intelligence", base: 47, per_level: 4, note: "+15%" }
    - { name: "Land Navigation", base: 51, per_level: 4, note: "+15%" }
    - { name: "Tracking (people)", base: 40, per_level: 5, note: "Printed as Tracking (+15%); the agents are manhunters." }
    - { name: "Military Etiquette", base: 45, per_level: 5, note: "+10%" }
    - { name: "Find Contraband", base: 41, per_level: 4, note: "+15%" }
    - { name: "Streetwise", base: 24, per_level: 4, note: "+4%" }
    - { name: "Athletics (general)", base: 0, per_level: 0, note: "Printed as General Athletics." }
    - { name: "Body Building & Weight Lifting", base: 0, per_level: 0, note: "Printed as Body Building." }
    - { name: "Running", base: 0, per_level: 0 }
    - { name: "Climbing", base: 50, per_level: 5, note: "+10%" }
    - { name: "W.P. Energy Pistol", base: 0, per_level: 0 }
    - { name: "W.P. Energy Rifle", base: 0, per_level: 0 }
    - { choose: 1, categories: ["Weapon Proficiencies"], note: "W.P. of choice." }
    - { name: "Hand to Hand: Expert", base: 0, per_level: 0, note: "Can be changed to Martial Arts, or Assassin if anarchist or evil, for the cost of one O.C.C. Related skill." }
    - { choose: 4, categories: ["Espionage", "Military"], bonus: 15, note: "The first four O.C.C. Related skills: four from either the Espionage or Military categories, these four at +15%." }
  occ_related_skills:
    count: 4
    categories:
      - { name: "Communications", bonus: 10 }
      - { name: "Domestic", bonus: 10 }
      - "Electrical"
      - { name: "Espionage", bonus: 5 }
      - { name: "Mechanical", only: ["Basic Mechanics", "Automotive Mechanics"], bonus: 5 }
      - { name: "Medical", only: ["Paramedic"], bonus: 10 }
      - { name: "Military", bonus: 5 }
      - { name: "Physical", except: ["Acrobatics"] }
      - { name: "Pilot", bonus: 10 }
      - "Pilot Related"
      - { name: "Rogue", bonus: 5 }
      - { name: "Science", only: ["Mathematics: Basic", "Mathematics: Advanced"], bonus: 10 }
      - { name: "Technical", bonus: 10 }
      - "Weapon Proficiencies"
    schedule: [{ level: 3, count: 1 }, { level: 6, count: 1 }, { level: 9, count: 1 }, { level: 12, count: 1 }]
    note: "Four other skills of choice, plus one at levels 3, 6, 9 and 12. Wilderness: none."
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
      - { name: "Science", only: ["Mathematics: Basic", "Mathematics: Advanced"] }
      - "Technical"
      - "Weapon Proficiencies"
    schedule: [{ level: 4, count: 2 }, { level: 8, count: 2 }, { level: 12, count: 2 }, { level: 15, count: 2 }]
trackable_resources: []
restrictions:
  - "Alignment: any, but usually anarchist or evil."
  - "Who: the average non-superhuman agent of the Tarlok's BCR (Control). Talus, Seerman, Lashreg and other alien agents keep their racial abilities; superbeings are Special BCR Agents, and those recruited older keep whatever skills they developed on their own."
  - "Equipment: standard Control light environmental body armor (A.R. 15, 80 S.D.C./40 M.D.C.; no encumbrance penalties; black and grey) and heavy body armor (A.R. 17, 180 S.D.C./90 M.D.C.; -10% to prowl, climb and the like), one energy pistol and five E-Clips, one energy rifle and six E-Clips, one tranquilizer pistol, one Tarlok energy melee weapon (axe, sword and the like), survival knife, two smoke grenades, 1D4+1 flares, radio communicator built into the armor's helmet, pocket flashlight, pocket computer, wristwatch, cigarette lighter, language translator, two pairs of handcuffs, gloves, utility belt, fatigues, black jumpsuit, dress uniform, combat boots, backpack, canteen and personal items. Heavy weapons and special equipment only for special assignments."
  - "Heroes Unlimited: may roll for Money and Equipment and use the Optional Rules (Heroes Unlimited, 2nd Ed., p.24-25)."
  - "Cybernetics: most have none to start, usually restricted to medical implants and prosthetics; any cyborg counts as a Special Agent."
  - "Money: all basic needs (quarters, food, equipment) are provided by the Tarlok, plus a salary of 1,500 to 2,000 credits a month. Keeping loot found on the streets is stealing from the Tarlok Empire and is punished harshly, up to death."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 106-107 (cache p106-p107, page_offset 0, OCR of a scan, checked against renders of both pages). Printed as Typical Control Agent O.C.C., stat block headed Control Agents, Manhunters. Stored as a men of arms O.C.C. from that heading: the O.C.C. Bonuses' 5D6+6 S.D.C. is a pool bonus, with initiative +2, disarm +1 and save vs Horror Factor +4. The related skills' four from Espionage or Military at +15% are an occ_skills choice group (bonus 15), leaving four related picks of choice plus one at levels 3, 6, 9 and 12; Wilderness: None is left out of the lists. Secondary: two at levels 1, 4, 8, 12 and 15. Hand to Hand: Expert to Martial Arts, or Assassin if anarchist or evil, costs one related skill. Surveillance Systems is the catalog's Surveillance, Pilot: Hover Vehicle is Hover Craft (ground), Pilot: Jet Pack is Jet Packs, Tracking is Tracking (people), General Athletics is Athletics (general), Body Building is Body Building & Weight Lifting, Science: Math only is the two Mathematics rows. No starting money: the book prints a monthly salary, kept as prose. Equipment is prose. Experience table: no Control column on printed 160; the Average column, which the page's notes give to ordinary characters."
---

## Lore

Control, the Tarlok's BCR, trains its agents in surveillance, espionage and manhunting. Many of the slave races serve the Tarlok as Control Agents, law officers and slave soldiers. Most agents are willing, and typically sadistic and cruel; about 15% are blackmailed or extorted into service and 25% brainwashed.

## GM Notes

Enemies: Skraypers, unregistered Bio-Freaks and superbeings, freedom fighters and rebels, and their sympathizers. Allies: other Control operatives, the Tarlok and their minions (often working with the military), the Rithe and Tandori, and any enemy of the Skraypers as a stool pigeon, pawn or ally. NPC average level 3-8.
