---
id: tandori-agent
occ_group: men-of-arms
name: Tandori Agent
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.63
category: occ
tags: [pilot, stealth]
men_of_arms: true
xp_table: [0, 2601, 5201, 10501, 21201, 32301, 47401, 62501, 88001, 112001, 163001, 222001, 295001, 395001, 495001]
race_restrictions: { only: ["tandori"], note: "Most (68%) Tandori are Agents: Robot/Power Armor Pilots with a background in espionage, printed under the Tandori R.C.C." }
skills:
  occ_skills:
    - { name: "Mathematics: Basic", base: 60, per_level: 5, note: "Basic Math (+15%)." }
    - { name: "Radio: Basic", base: 60, per_level: 5, note: "+15%" }
    - { name: "Surveillance", base: 40, per_level: 5, note: "Printed as Surveillance Systems (+10%)." }
    - { name: "Intelligence", base: 52, per_level: 4, note: "+20%" }
    - { name: "Tracking (people)", base: 35, per_level: 5, note: "Printed as Tracking (humanoids; +10%)." }
    - { name: "Prowl", base: 35, per_level: 5, note: "+10%" }
    - { name: "Robots & Power Armor", base: 66, per_level: 3, note: "Printed as Pilot: Robots & Power Armor (+10%)." }
    - { name: "Robot Combat Elite", base: 0, per_level: 0, note: "Printed as Pilot: Robot Combat Elite: Light, Mobile Power Armor (including SAMAS, Titan and Triax types of light, flying suits)." }
    - { choose: 2, categories: ["Pilot"], note: "Pilot: two of choice." }
    - { name: "W.P. Sword", base: 0, per_level: 0, note: "Includes Vibro-Blades." }
    - { name: "W.P. Energy Rifle", base: 0, per_level: 0 }
    - { choose: 2, categories: ["Weapon Proficiencies"], note: "W.P.: two of choice." }
    - { choose: 1, from: ["Hand to Hand: Martial Arts", "Hand to Hand: Assassin"], note: "Hand to Hand: Martial Arts or Assassin (pick one)." }
  occ_related_skills:
    count: 6
    categories:
      - { name: "Communications", bonus: 5 }
      - "Domestic"
      - { name: "Electrical", only: ["Basic Electronics"] }
      - { name: "Mechanical", only: ["Basic Mechanics"] }
      - { name: "Medical", only: ["Paramedic"], bonus: 5 }
      - { name: "Military", bonus: 10 }
      - "Physical"
      - { name: "Pilot", bonus: 5 }
      - { name: "Pilot Related", bonus: 10 }
      - { name: "Rogue", bonus: 10 }
      - "Science"
      - { name: "Technical", bonus: 5 }
      - "Weapon Proficiencies"
      - "Wilderness"
    minimums:
      - { count: 2, categories: ["Rogue", "Military"] }
  secondary_skills:
    count: 2
    categories:
      - "Communications"
      - "Domestic"
      - { name: "Electrical", only: ["Basic Electronics"] }
      - { name: "Mechanical", only: ["Basic Mechanics"] }
      - { name: "Medical", only: ["Paramedic"] }
      - "Military"
      - "Physical"
      - "Pilot"
      - "Pilot Related"
      - "Rogue"
      - "Science"
      - "Technical"
      - "Weapon Proficiencies"
      - "Wilderness"
    schedule: [{ level: 2, count: 1 }, { level: 4, count: 1 }, { level: 6, count: 1 }, { level: 8, count: 1 }, { level: 10, count: 1 }, { level: 14, count: 1 }]
trackable_resources: []
restrictions:
  - "Cybernetics: none to start for a power armor or robot pilot."
  - "Equipment: a suit of Serpent's Tongue exoskeleton/body armor, a suit of standard Serpent power armor, jet pack Flight Wing, energy pistol, energy rifle and one weapon of choice, utility belt, backpack, satchel and personal items; each energy weapon has 2D4+2 E-Clips. Additional equipment must be acquired."
  - "Heroes Unlimited: effectively a spy and robot exoskeleton (power armor) pilot combined, with Basic Math (+15%), Radio: Basic (+15%), Surveillance Systems (+10%), W.P. Sword or Knives, W.P. Energy Rifle, W.P. two of choice, Hand to Hand: Martial Arts or Assassin, one Espionage Skill Program, one Piloting Skill Program and six secondary skills."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 63 (cache p063, page_offset 0, OCR of a scan, checked against a render). Printed as the Tandori Agent O.C.C. Skills under the Tandori R.C.C., the typical Tandori (68%), with no attribute requirements; hit points, S.D.C., P.P.E. and money are the race's. Stored as an O.C.C. open to the Tandori only, men of arms as a Robot/Power Armor Pilot. Related skills: two from Rogue or Military (+10%) plus four from the list, stored as six with a floor of two across Rogue and Military; Cowboy: None is left out. Secondary skills: two at level one and one at levels 2, 4, 6, 8, 10 and 14, from the same list without bonuses. Surveillance Systems is the catalog's Surveillance, Tracking (humanoids) is Tracking (people), Pilot: Robots & Power Armor is Robots & Power Armor, and the light-power-armor Robot Combat Elite is the generic Robot Combat Elite. The Tandori R.C.C. also grants Tracking at +15% for a Tandori in another O.C.C.; paired, the higher base wins and this class shows 40% rather than the printed 35%. Equipment is prose; the armors are drafted separately. Experience table: the Tandori Assassin R.C.C. column on printed 160, which the Agent takes as the race's typical occupation."
---

## Lore

The Tandori Agent is the typical Tandori: a robot and power armor pilot trained in espionage, who works as a mercenary, spy, saboteur, smuggler or assassin in the Serpent armor that hides every Tandori face.
