-- Dead Reign Reaper: the eight Road Reaper Specializations (Fear the Reaper p.26-27)
-- 1 class, each replaced whole: dead-reign-reaper.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/fix-dead-reign-reaper-specializations.sql
--
-- Written by scripts/class-fix-sql.mjs. Each UPDATE is guarded on a sentence
-- of the text it replaces (or on the absence of a string only the new text
-- has) AND on the old text's exact length, so it cannot fire
-- against a row edited since, and a second run is a no-op. Every markdown
-- parsed clean before this was written.
-- The eight Optional Road Reaper Specializations of Dead Reign Sourcebook 4:
-- Fear the Reaper, printed p.26-27 (cache p027-p028), read off renders that agreed
-- with the text layer. Each replaces the Reaper's six Electives with five skill
-- lines, so each is a variant with related_skills_count 0 and skills_additional.
-- The first variant is the Reaper unchanged, and is what the wizard selects first.
--
-- Scout and Road Captain are four variants each: two of their either/or lines
-- offer a skill the Reaper already holds, and a pick group leaves a held skill out
-- (BOOK-INGEST-AUDIT F202). The higher figure wins when a variant adds a skill
-- already granted, so the held one is stored at the sum of both bonuses.
-- Nothing else in the class changes. Sorts after add-dead-reign-reaper-class.sql.

-- == dead-reign-reaper ==
UPDATE imported_classes
   SET markdown = '---
id: dead-reign-reaper
name: Reaper
system: dead-reign
source_book: Dead Reign p.75-78
category: occ
men_of_arms: false
tags: [combat, pilot, hunter]
occ_group: optional
attribute_requirements: { PS: 12 }
xp_table: [0, 2051, 4101, 8201, 16401, 25601, 35701, 50801, 69901, 95001, 130101, 180201, 230301, 282401, 354501]
bonuses:
  attributes: { PS: "1d4", PP: 1, PE: 1 }
  saves: { horror_factor: 4 }
  pools: { sdc: "2d6+8" }
skills:
  hand_to_hand: { costs: {} }
  occ_skills:
    - { name: "Mathematics: Basic", base: 72, per_level: 3, note: "Common skill, no bonus" }
    - { name: "Language: Native Tongue", base: 88, per_level: 1, note: "Common skill, no bonus" }
    - { name: "Literacy: Native Language", base: 80, per_level: 2, note: "Common skill, no bonus" }
    - { name: "Automobile", base: 60, per_level: 3, note: "Common skill, no bonus" }
    - { name: "Lore: Death Cults", base: 36, per_level: 4, note: "+20%" }
    - { name: "Lore: Zombies", base: 60, per_level: 5, note: "+30%" }
    - { name: "Motorcycle Combat", base: 0, per_level: 0 }
    - { name: "Motorcycle Mechanics", base: 52, per_level: 4, note: "+12%" }
    - { name: "Athletics (general)", base: 0, per_level: 0 }
    - { name: "Combat Driving", base: 0, per_level: 0 }
    - { name: "Detect Ambush", base: 40, per_level: 5, note: "+10%" }
    - { name: "Intelligence", base: 42, per_level: 4, note: "+10%" }
    - { name: "Radio: Basic", base: 55, per_level: 5, note: "+5%" }
    - { name: "Tailing", base: 40, per_level: 5, note: "+10%" }
    - { name: "Motorcycles & Snowmobiles", base: 76, per_level: 4, note: "+16%" }
    - { choose: 1, categories: [{ name: "Pilot", except: ["Military: Jet Fighters", "Military: Combat Helicopter", "Military: Tanks & APCs", "Pilot/Control Drones"] }], bonus: 10, note: "One Transportation skill of choice (+10%)." }
    - { name: "Wilderness Survival", base: 35, per_level: 5, note: "+5%" }
    - { choose: 1, from: ["W.P. Archery", "W.P. Targeting"], note: "W.P. Archery or Targeting." }
    - { choose: 1, from: ["W.P. Archery", "W.P. Axe", "W.P. Blunt", "W.P. Chain", "W.P. Forked", "W.P. Grappling Hook", "W.P. Knife", "W.P. Paired Weapons", "W.P. Pole Arm", "W.P. Quick Draw", "W.P. Shield", "W.P. Slingshot", "W.P. Spear", "W.P. Staff", "W.P. Sword", "W.P. Targeting", "W.P. Whip"], note: "One ancient W.P. of choice, typically Blunt, Axe or Sword." }
    - { name: "W.P. Handguns", base: 0, per_level: 0 }
    - { name: "W.P. Shotgun", base: 0, per_level: 0 }
    - { choose: 1, from: ["W.P. Rifles", "W.P. Submachine-Gun", "W.P. Heavy Military Weapons", "W.P. Military Flamethrowers", "W.P. Trick Shooting"], note: "One modern W.P. of choice." }
    - { choose: 1, from: ["Hand to Hand: Expert", "Hand to Hand: Martial Arts"], note: "Hand to Hand: Expert or Martial Arts, pick one." }
  occ_related_skills:
    count: 6
    note: "Electives: select six from the standard available categories, no bonuses; they may reflect the occupation held before the Zombie Apocalypse (printed 78)."
    categories:
      - "Communications"
      - { name: "Pilot Related", only: ["Sensory Equipment"], note: "This game files Sensory Equipment under Communication (Dead Reign printed 192)." }
      - { name: "Pilot Related", only: ["Navigation"], note: "This game files Navigation under Technical (Dead Reign printed 194)." }
      - "Domestic"
      - { name: "Electrical", only: ["Basic Electronics", "Computer Repair"] }
      - { name: "Horsemanship" }
      - { name: "Cowboy", only: ["Horsemanship: Cowboy", "Herding Cattle"], note: "This game files these under Horsemanship and Wilderness." }
      - { name: "Mechanical", only: ["Basic Mechanics", "Automotive Mechanics", "Locksmith", "Munitions Expert"] }
      - { name: "Medical", only: ["Brewing"], note: "This game files Brewing under Domestic (Dead Reign printed 192)." }
      - { name: "Medical", only: ["Animal Husbandry", "Brewing: Medicinal", "First Aid", "Holistic Medicine", "Paramedic"] }
      - { name: "Medical", only: ["Psychology"], note: "Also a Science skill in this game (Dead Reign printed 194)." }
      - { name: "Military", only: ["Forced March"], note: "Also a Physical skill in this game (Dead Reign printed 193)." }
      - { name: "Physical", except: ["Acrobatics", "Wrestling", "Hand to Hand: Assassin", "Hand to Hand: Commando"], note: "Any except Acrobatics, Wrestling, Assassin or Commando (Dead Reign printed 190)." }
      - { name: "Science" }
      - "Technical"
      - { name: "Pilot", except: ["Military: Jet Fighters", "Military: Combat Helicopter", "Military: Tanks & APCs", "Pilot/Control Drones"], note: "The book''s Transportation category. Its jet fighters, combat helicopters and APCs & Tanks are Military skills (printed 193), which are closed; Pilot/Control Drones is the Drone Master''s own (Hell Followed printed 127)." }
      - { name: "Weapon Proficiencies", only: ["W.P. Archery", "W.P. Axe", "W.P. Blunt", "W.P. Chain", "W.P. Forked", "W.P. Grappling Hook", "W.P. Knife", "W.P. Paired Weapons", "W.P. Pole Arm", "W.P. Quick Draw", "W.P. Shield", "W.P. Slingshot", "W.P. Spear", "W.P. Staff", "W.P. Sword", "W.P. Targeting", "W.P. Whip", "W.P. Handguns", "W.P. Rifles", "W.P. Shotgun", "W.P. Submachine-Gun"], note: "Any ancient W.P.; of the modern ones Handguns, Rifles, Shotgun and Submachine-Gun only (Dead Reign printed 190)." }
      - { name: "Wilderness" }
  secondary_skills:
    count: 2
    schedule: [{ level: 3, count: 2 }, { level: 8, count: 2 }, { level: 12, count: 2 }, { level: 15, count: 2 }]
    note: "Two at levels 1, 3, 8, 12 and 15, at the base skill level (printed 78)."
    categories:
      - { name: "Communications", except: ["Electronic Countermeasures", "Laser Communications", "Optic Systems"] }
      - "Domestic"
      - { name: "Electrical", only: ["Basic Electronics"] }
      - { name: "Horsemanship", only: ["Horsemanship: General"] }
      - { name: "Mechanical", only: ["Basic Mechanics", "Automotive Mechanics"] }
      - { name: "Medical", only: ["Animal Husbandry", "Brewing", "Brewing: Medicinal", "First Aid"] }
      - { name: "Physical", except: ["Acrobatics", "Gymnastics", "Boxing", "Kick Boxing", "Wrestling", "Hand to Hand: Expert", "Hand to Hand: Martial Arts", "Hand to Hand: Assassin", "Hand to Hand: Commando"] }
      - { name: "Military", only: ["Forced March"] }
      - { name: "Rogue", only: ["Gambling (Standard)", "Gambling (Dirty Tricks)", "Streetwise"] }
      - { name: "Science", only: ["Astronomy & Navigation", "Mathematics: Advanced"] }
      - "Technical"
      - { name: "Pilot Related", only: ["Navigation"] }
      - { name: "Pilot", except: ["Airplane", "Helicopter", "Jet Aircraft", "Military: Jet Fighters", "Military: Combat Helicopter", "Military: Tanks & APCs", "Boat: Ships", "Combat Driving", "Pilot/Control Drones"] }
      - { name: "Weapon Proficiencies", only: ["W.P. Archery", "W.P. Axe", "W.P. Blunt", "W.P. Chain", "W.P. Knife", "W.P. Shield", "W.P. Staff", "W.P. Handguns", "W.P. Rifles", "W.P. Shotgun"] }
      - { name: "Wilderness", except: ["Spelunking", "Wilderness Survival"] }
variants:
  - id: no-specialization
    name: "Reaper, no specialization (six Electives)"
  - id: boater
    name: "Reaper, Boater (01-10)"
    related_skills_count: 0
    skills_additional:
      occ_skills:
        - { name: "Astronomy & Navigation", base: 40, per_level: 5, note: "+10% (Fear the Reaper p.26)" }
        - { choose: 1, from: [{ name: "Boat: Motor, Race & Hydrofoil", bonus: 15 }, { name: "Boat: Sail Type", bonus: 15 }], note: "Motor boats or sail boats (+15%) (Fear the Reaper p.26)." }
        - { name: "Boat: Ships", base: 40, per_level: 5, note: "+5% (Fear the Reaper p.26)" }
        - { choose: 1, from: [{ name: "Carpentry", bonus: 5 }, { name: "Rope Works", bonus: 10 }], note: "Carpentry (+5%) or Rope Works (+10%) (Fear the Reaper p.26)." }
        - { name: "Swimming", base: 60, per_level: 5, note: "+10% (Fear the Reaper p.26)" }
  - id: ex-con
    name: "Reaper, Ex-Con (11-20)"
    related_skills_count: 0
    skills_additional:
      occ_skills:
        - { choose: 1, from: [{ name: "Find Contraband", bonus: 10 }, { name: "Pick Pockets", bonus: 10 }], note: "Find Contraband or Pick Pockets (+10%) (Fear the Reaper p.26)." }
        - { choose: 1, from: [{ name: "Gambling (Dirty Tricks)", bonus: 10 }, { name: "Barter", bonus: 10 }], note: "Gambling (Dirty Tricks) or Barter (+10%) (Fear the Reaper p.26)." }
        - { choose: 1, from: [{ name: "Pick Locks", bonus: 5 }, { name: "Concealment", bonus: 5 }], note: "Pick Locks or Concealment (+5%) (Fear the Reaper p.26)." }
        - { choose: 1, from: [{ name: "Prowl", bonus: 5 }, "Body Building & Weight Lifting"], note: "Prowl (+5%) or Body Building & Weight Lifting (Fear the Reaper p.26)." }
        - { name: "Streetwise", base: 30, per_level: 4, note: "+10% (Fear the Reaper p.26)" }
  - id: scout-prowl-roadwise
    name: "Reaper, Scout (21-30): Prowl and Roadwise"
    related_skills_count: 0
    skills_additional:
      occ_skills:
        - { choose: 1, from: [{ name: "Detect Concealment", bonus: 5 }, "Outdoorsmanship"], note: "Detect Concealment (+5%) or Outdoorsmanship (Fear the Reaper p.26)." }
        - { name: "Prowl", base: 35, per_level: 5, note: "+10% (Fear the Reaper p.26)" }
        - { name: "Land Navigation", base: 46, per_level: 4, note: "+10% (Fear the Reaper p.26)" }
        - { name: "Roadwise", base: 36, per_level: 4, note: "+10% (Fear the Reaper p.26)" }
        - { name: "Surveillance", base: 35, per_level: 5, note: "+5% (Fear the Reaper p.26)" }
        - { name: "Tailing", base: 45, per_level: 5, note: "+10% as a Reaper, +5% with the Scout''s Surveillance (Fear the Reaper p.26)" }
  - id: scout-prowl-radio
    name: "Reaper, Scout (21-30): Prowl and better Radio: Basic"
    related_skills_count: 0
    skills_additional:
      occ_skills:
        - { choose: 1, from: [{ name: "Detect Concealment", bonus: 5 }, "Outdoorsmanship"], note: "Detect Concealment (+5%) or Outdoorsmanship (Fear the Reaper p.26)." }
        - { name: "Prowl", base: 35, per_level: 5, note: "+10% (Fear the Reaper p.26)" }
        - { name: "Land Navigation", base: 46, per_level: 4, note: "+10% (Fear the Reaper p.26)" }
        - { name: "Radio: Basic", base: 65, per_level: 5, note: "+5% as a Reaper, +10% more from the specialization (Fear the Reaper p.26)" }
        - { name: "Surveillance", base: 35, per_level: 5, note: "+5% (Fear the Reaper p.26)" }
        - { name: "Tailing", base: 45, per_level: 5, note: "+10% as a Reaper, +5% with the Scout''s Surveillance (Fear the Reaper p.26)" }
  - id: scout-survival-roadwise
    name: "Reaper, Scout (21-30): better Wilderness Survival and Roadwise"
    related_skills_count: 0
    skills_additional:
      occ_skills:
        - { choose: 1, from: [{ name: "Detect Concealment", bonus: 5 }, "Outdoorsmanship"], note: "Detect Concealment (+5%) or Outdoorsmanship (Fear the Reaper p.26)." }
        - { name: "Wilderness Survival", base: 45, per_level: 5, note: "+5% as a Reaper, +10% more from the specialization (Fear the Reaper p.26)" }
        - { name: "Land Navigation", base: 46, per_level: 4, note: "+10% (Fear the Reaper p.26)" }
        - { name: "Roadwise", base: 36, per_level: 4, note: "+10% (Fear the Reaper p.26)" }
        - { name: "Surveillance", base: 35, per_level: 5, note: "+5% (Fear the Reaper p.26)" }
        - { name: "Tailing", base: 45, per_level: 5, note: "+10% as a Reaper, +5% with the Scout''s Surveillance (Fear the Reaper p.26)" }
  - id: scout-survival-radio
    name: "Reaper, Scout (21-30): better Wilderness Survival and Radio: Basic"
    related_skills_count: 0
    skills_additional:
      occ_skills:
        - { choose: 1, from: [{ name: "Detect Concealment", bonus: 5 }, "Outdoorsmanship"], note: "Detect Concealment (+5%) or Outdoorsmanship (Fear the Reaper p.26)." }
        - { name: "Wilderness Survival", base: 45, per_level: 5, note: "+5% as a Reaper, +10% more from the specialization (Fear the Reaper p.26)" }
        - { name: "Land Navigation", base: 46, per_level: 4, note: "+10% (Fear the Reaper p.26)" }
        - { name: "Radio: Basic", base: 65, per_level: 5, note: "+5% as a Reaper, +10% more from the specialization (Fear the Reaper p.26)" }
        - { name: "Surveillance", base: 35, per_level: 5, note: "+5% (Fear the Reaper p.26)" }
        - { name: "Tailing", base: 45, per_level: 5, note: "+10% as a Reaper, +5% with the Scout''s Surveillance (Fear the Reaper p.26)" }
  - id: fix-it-man
    name: "Reaper, Fix-It Man (31-50)"
    related_skills_count: 0
    skills_additional:
      occ_skills:
        - { name: "Automotive Mechanics", base: 70, per_level: 3, note: "+10% (Fear the Reaper p.26)" }
        - { name: "Basic Electronics", base: 40, per_level: 5, note: "+10% (Fear the Reaper p.26)" }
        - { name: "Basic Mechanics", base: 50, per_level: 5, note: "+10% (Fear the Reaper p.26)" }
        - { name: "Jury-Rig", base: 35, per_level: 5, note: "+10% (Fear the Reaper p.26)" }
        - { choose: 1, from: [{ name: "Salvage", bonus: 5 }, { name: "Carpentry", bonus: 10 }], note: "Salvage (+5%) or Carpentry (+10%) (Fear the Reaper p.26)." }
  - id: makeshift-doctor
    name: "Reaper, Makeshift Doctor (51-65)"
    related_skills_count: 0
    skills_additional:
      occ_skills:
        - { name: "Biology", base: 50, per_level: 5, note: "+10% (Fear the Reaper p.27)" }
        - { name: "Chemistry", base: 55, per_level: 5, note: "+5% (Fear the Reaper p.27)" }
        - { choose: 1, from: [{ name: "Holistic Medicine", bonus: 10 }, { name: "Animal Husbandry", bonus: 10 }], note: "Holistic Medicine (+10%); a veterinarian takes Animal Husbandry (+10%) instead (Fear the Reaper p.27)." }
        - { name: "Paramedic", base: 50, per_level: 5, note: "+10% (Fear the Reaper p.27)" }
        - { choose: 1, from: [{ name: "Pathology", bonus: 5 }, { name: "Veterinary Science", bonus: 5 }], note: "Pathology (+5%); a veterinarian takes Veterinary Science (+5%) instead (Fear the Reaper p.27)." }
  - id: aircraft-pilot
    name: "Reaper, Aircraft Pilot (66-80)"
    related_skills_count: 0
    skills_additional:
      occ_skills:
        - { choose: 1, from: [{ name: "Airplane", bonus: 15 }, { name: "Helicopter", bonus: 15 }], note: "Propeller airplanes or helicopters (+15%) (Fear the Reaper p.27)." }
        - { name: "Aircraft Mechanics", base: 55, per_level: 4, note: "+5% (Fear the Reaper p.27)" }
        - { name: "Basic Mechanics", base: 50, per_level: 5, note: "+10% (Fear the Reaper p.27)" }
        - { name: "Navigation", base: 45, per_level: 5, note: "+5% (Fear the Reaper p.27)" }
        - { name: "Sensory Equipment", base: 35, per_level: 5, note: "+5% (Fear the Reaper p.27)" }
  - id: gun-hobbyist
    name: "Reaper, Gun Hobbyist (81-90)"
    related_skills_count: 0
    skills_additional:
      occ_skills:
        - { name: "Recognize Weapon Quality", base: 35, per_level: 5, note: "+10% (Fear the Reaper p.27)" }
        - { choose: 1, from: ["Hunting", "Outdoorsmanship"], note: "Hunting or Outdoorsmanship (Fear the Reaper p.27)." }
        - { name: "W.P. Rifles", base: 0, per_level: 0, note: "W.P. Handguns or Rifles; every Reaper already has Handguns (Fear the Reaper p.27)" }
        - { choose: 1, from: ["W.P. Submachine-Gun", "W.P. Archery"], note: "W.P. Submachine-Gun or Archery (Fear the Reaper p.27)." }
        - { choose: 1, from: ["W.P. Trick Shooting", { name: "Munitions Expert", bonus: 10 }], note: "W.P. Trick Shooting or Munitions Expert (+10%) (Fear the Reaper p.27)." }
  - id: captain-navigation-roadwise
    name: "Reaper, Road Captain (91-00): Land Navigation and Roadwise"
    related_skills_count: 0
    skills_additional:
      occ_skills:
        - { choose: 1, from: [{ name: "Automotive Mechanics", bonus: 5 }, { name: "General Repair & Maintenance", bonus: 10 }], note: "Automotive Mechanics (+5%) or General Repair & Maintenance (+10%) (Fear the Reaper p.27)." }
        - { name: "Land Navigation", base: 46, per_level: 4, note: "+10% (Fear the Reaper p.27)" }
        - { choose: 1, from: [{ name: "Public Speaking", bonus: 10 }, { name: "Language: Other", bonus: 10 }], note: "Public Speaking or Language: Other (+10%) (Fear the Reaper p.27)." }
        - { name: "Roadwise", base: 40, per_level: 4, note: "+14% (Fear the Reaper p.27)" }
        - { name: "Streetwise", base: 36, per_level: 4, note: "+16% (Fear the Reaper p.27)" }
  - id: captain-navigation-tailing
    name: "Reaper, Road Captain (91-00): Land Navigation and better Tailing"
    related_skills_count: 0
    skills_additional:
      occ_skills:
        - { choose: 1, from: [{ name: "Automotive Mechanics", bonus: 5 }, { name: "General Repair & Maintenance", bonus: 10 }], note: "Automotive Mechanics (+5%) or General Repair & Maintenance (+10%) (Fear the Reaper p.27)." }
        - { name: "Land Navigation", base: 46, per_level: 4, note: "+10% (Fear the Reaper p.27)" }
        - { choose: 1, from: [{ name: "Public Speaking", bonus: 10 }, { name: "Language: Other", bonus: 10 }], note: "Public Speaking or Language: Other (+10%) (Fear the Reaper p.27)." }
        - { name: "Tailing", base: 54, per_level: 5, note: "+10% as a Reaper, +14% more from the specialization (Fear the Reaper p.27)" }
        - { name: "Streetwise", base: 36, per_level: 4, note: "+16% (Fear the Reaper p.27)" }
  - id: captain-survival-roadwise
    name: "Reaper, Road Captain (91-00): better Wilderness Survival and Roadwise"
    related_skills_count: 0
    skills_additional:
      occ_skills:
        - { choose: 1, from: [{ name: "Automotive Mechanics", bonus: 5 }, { name: "General Repair & Maintenance", bonus: 10 }], note: "Automotive Mechanics (+5%) or General Repair & Maintenance (+10%) (Fear the Reaper p.27)." }
        - { name: "Wilderness Survival", base: 45, per_level: 5, note: "+5% as a Reaper, +10% more from the specialization (Fear the Reaper p.27)" }
        - { choose: 1, from: [{ name: "Public Speaking", bonus: 10 }, { name: "Language: Other", bonus: 10 }], note: "Public Speaking or Language: Other (+10%) (Fear the Reaper p.27)." }
        - { name: "Roadwise", base: 40, per_level: 4, note: "+14% (Fear the Reaper p.27)" }
        - { name: "Streetwise", base: 36, per_level: 4, note: "+16% (Fear the Reaper p.27)" }
  - id: captain-survival-tailing
    name: "Reaper, Road Captain (91-00): better Wilderness Survival and Tailing"
    related_skills_count: 0
    skills_additional:
      occ_skills:
        - { choose: 1, from: [{ name: "Automotive Mechanics", bonus: 5 }, { name: "General Repair & Maintenance", bonus: 10 }], note: "Automotive Mechanics (+5%) or General Repair & Maintenance (+10%) (Fear the Reaper p.27)." }
        - { name: "Wilderness Survival", base: 45, per_level: 5, note: "+5% as a Reaper, +10% more from the specialization (Fear the Reaper p.27)" }
        - { choose: 1, from: [{ name: "Public Speaking", bonus: 10 }, { name: "Language: Other", bonus: 10 }], note: "Public Speaking or Language: Other (+10%) (Fear the Reaper p.27)." }
        - { name: "Tailing", base: 54, per_level: 5, note: "+10% as a Reaper, +14% more from the specialization (Fear the Reaper p.27)" }
        - { name: "Streetwise", base: 36, per_level: 4, note: "+16% (Fear the Reaper p.27)" }
special_abilities:
  - { name: "Bonuses vs Zombies", description: "Only when fighting zombies: +1 attack per melee round, +1 on initiative, +1 to strike, parry and dodge, and +1 to Called Shots (printed 78)." }
  - { name: "Reaper Reputation", description: "People who appreciate, respect or fear Reapers usually give them a 10-40% discount (printed 78)." }
  - { name: "Vehicle", description: "One reliable favorite motorcycle, probably an Enduro or Dual Sport bike, and 1D10+4 gallons of extra fuel. A Safe Haven may provide other bikes, spare parts, fuel, vehicles and equipment for an assignment (printed 78)." }
  - { name: "Trade Goods", description: "$1D6x1,000 worth of trade goods, some of it perhaps stashed in a safe place. No cash: pay is barter and trade (printed 78)." }
equipment_starting:
  - { choose: 1, label: "suit of riding armor", qty: 1, from: ["leather-riding-suit-soft", "leather-riding-suit-padded", "leather-riding-suit-studded", "leather-riding-suit-reinforced"] }
  - { choose: 1, label: "modern combat armor of choice", qty: 1, from: ["riot-jacket", "armor-vest", "point-blank-vest", "hard-armor-vest", "frag-cape-vest", "riot-armor", "hard-armor", "class-4-armor"] }
  - { item_id: "clothing", qty: 1 }
  - { item_id: "running-shoes", qty: 1 }
  - { item_id: "steel-toe-boots", qty: 1 }
  - { item_id: "gloves", qty: 1 }
  - { item_id: "jacket-leather", qty: 1 }
  - { item_id: "rain-poncho", qty: 1 }
  - { item_id: "camouflage-netting", qty: 1 }
  - { item_id: "knife-survival", qty: 1 }
  - { item_id: "first-aid-kit", qty: 1 }
  - { item_id: "flashlight-large-hu", qty: 1 }
  - { item_id: "flashlight-small", qty: 1 }
  - { item_id: "pocket-mirror", qty: 1 }
  - { item_id: "cigarette-lighter-refillable", qty: 1 }
  - { item_id: "disposable-lighter-or-box-of-200-matches", qty: 1 }
  - { item_id: "duct-tape", qty: 1 }
  - { item_id: "utensil-kit", qty: 1 }
  - { item_id: "binoculars", qty: 1 }
  - { item_id: "walkie-talkie", qty: 1 }
  - { item_id: "sunglasses", qty: 1 }
  - { item_id: "canteen-plastic-hu", qty: 2 }
  - { item_id: "back-pack-hu", qty: 1 }
  - { item_id: "duffle-bag", qty: 1 }
  - { item_id: "knapsack-hu", qty: 1 }
  - { item_id: "food-rations", qty: 1 }
  - { item_id: "large-crowbar", qty: 1 }
  - { choose: 1, label: "handgun", qty: 1, from: ["low-caliber-pistol", "medium-to-heavy-handgun"] }
  - { choose: 1, label: "shotgun", qty: 1, from: ["semi-automatic-shotgun", "sawed-off-shotgun"] }
  - { choose: 1, label: "weapon for the ancient W.P.", qty: 1, from: ["modern-compound-bow", "light-crossbow", "medium-crossbow", "fire-axe", "machete", "rapier", "kukri-knife", "baseball-bat-wood", "baseball-bat-aluminum"] }
restrictions:
  - "Also starts with one weapon for W.P. Archery or Targeting, one for the modern W.P. of choice, 2D6x10+120 extra rounds for each modern weapon (not all carried) and personal items; the matches are printed as 1D4 books. The survival knife does 2D4 S.D.C. and the crowbar 2D6 (printed 78)."
extraction_notes: "Dead Reign printed 75-78, the stat block on 78 read off a render; experience table printed 159, lower bound of each band. The attribute line also asks for the spirit of a hero, which is not a number. The bonuses against zombies are conditional, so they are an ability and not totals. The four Reaper skills (Motorcycle Combat, Motorcycle Mechanics, Lore: Death Cults, Lore: Zombies) carry the Reaper bonuses of printed 77. Common skills are printed 190, with no bonus (All; basic). Skill bases are Dead Reign printed 192-195 plus the printed bonus; a pick from a list uses the catalog base plus the printed bonus. HAND TO HAND: the page grants Expert or Martial Arts and prints no price for another style, so none is sold. TRANSPORTATION is stored as Pilot, without the three military vehicle skills this book files under Military (printed 193). The standard Elective and Secondary categories are printed 190-191. S.D.C. is the core roll plus the printed 2D6+8. ARMOR: modern combat armor is read as the Modern Body Armor list of printed 117. The motorcycle is a vehicle, so it is in an ability. Trade goods are not cash, so no starting_money. Mundane gear is granted from rows of other games. SPECIALIZATIONS: the eight optional Road Reaper Specializations of Fear the Reaper p.26-27 are variants, chosen or rolled on the percentile range in each name; one replaces the six Electives (p.26), so each sets the related count to 0. Their bases are this game''s own figure plus the printed bonus. A skill the Reaper already has takes the specialization''s bonus on top (p.26): Wilderness Survival, Radio: Basic and Tailing are stored at the sum. Scout and Road Captain are four variants each, because two of their either/or lines offer a skill already held, which a pick group leaves out; see BOOK-INGEST-AUDIT.md F202. The Scout line Surveillance (+5%; includes Tailing) is read as +5% on Tailing too. Gun Hobbyist prints W.P. Handguns or Rifles; Handguns is already held and has no bonus, so Rifles is granted. W.P. Hunting is Hunting."
---

## Lore

A dedicated zombie killer, usually on a motorcycle. The name comes from a Chicago-area motorcycle club that was on the road in Wisconsin when the Wave struck, fought its way home and won fame in the Battle of Chicago. Its members have since scattered to teach their methods, and many who were never in the club have taken the name. Reapers ride in packs or larger legions, hit fast along planned escape routes and leave before the dead close in, or clear nests quietly one building at a time. Recruits are called Prospects, and few live to earn the name. Destroying zombies comes first; rescue is often the by-product. A Reaper will not let himself or a comrade rise as one of the dead.

**Also known as:** Zombie Killer, Zombie Slayer, Biker Knight.

**Alignment:** any; most are Principled (25%), Scrupulous (40%), Unprincipled (20%) or Anarchist (10%).
',
       updated_at = datetime('now')
 WHERE class_id = 'dead-reign-reaper'
   AND instr(markdown, 'id: no-specialization') = 0
   AND length(markdown) = 12174;

-- Read the result back. A guard that matched nothing must fail here, not pass.
SELECT 'all 1 classes carry their new text' AS assertion, count(*) AS got, 1 AS want
  FROM imported_classes
 WHERE (class_id = 'dead-reign-reaper' AND instr(markdown, 'Reaper, Road Captain (91-00): Land Navigation and Roadwise') > 0);
SELECT 'no CR in any of them' AS assertion, count(*) AS got, 0 AS want
  FROM imported_classes
 WHERE class_id IN ('dead-reign-reaper') AND instr(markdown, char(13)) > 0;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('fix-dead-reign-reaper-specializations.sql');
