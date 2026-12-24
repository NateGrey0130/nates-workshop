-- The seven Human Predator archetypes of Dead Reign Sourcebook 7: In the Face
-- of Death (printed 146-151) as variants of the core Survivor, with a plain
-- Survivor first, because the wizard makes a variant compulsory.
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/fix-dead-reign-survivor-human-predators.sql
--
-- Guarded insertions, not a whole-markdown UPDATE: another script extends this
-- class's occ_restrictions list, and the two apply in either order. Each guard
-- is the text its own insertion adds, so a re-run is a no-op. Sorts after
-- add-dead-reign-survivor-class.sql, which writes the class.
--
-- related_skills_count and secondary_skills_count are what the book says and
-- do not reach the paired occupation yet (BOOK-INGEST-AUDIT.md F206), so the
-- restriction says it to the player.

UPDATE imported_classes SET markdown = replace(markdown, char(10) || 'equipment_starting:' || char(10), '
variants:
  - id: survivor
    name: "Survivor"
  - id: lone-hunter
    name: "Lone Hunter (Human Predator)"
    bonuses:
      attributes: { ME: 2, PS: "1d4+4", PP: 2, PE: 2 }
      pools: { sdc: 20 }
      saves: { horror_factor: 1 }
    related_skills_count: 0
    secondary_skills_count: 0
    skills_additional:
      occ_skills:
        - { choose: 1, from: ["Boxing", "Kick Boxing"], note: "Boxing or Kick Boxing." }
        - { name: "Climbing", base: 60, per_level: 5, note: "+20%" }
        - { choose: 1, from: ["Hand to Hand: Martial Arts", "Hand to Hand: Commando"], note: "Hand to Hand: Martial Arts or Hand to Hand: Commando." }
        - { name: "Land Navigation", base: 56, per_level: 4, note: "+20%" }
        - { name: "Prowl", base: 45, per_level: 5, note: "+20%" }
        - { name: "Streetwise", base: 40, per_level: 4, note: "+20%" }
        - { name: "Tailing", base: 60, per_level: 5, note: "+30%" }
        - { choose: 2, categories: [{ name: "Pilot", except: ["Military: Jet Fighters", "Military: Combat Helicopter", "Military: Tanks & APCs", "Pilot/Control Drones"] }], bonus: 0, note: "Two Transportation skills of choice." }
        - { name: "Wilderness Survival", base: 50, per_level: 5, note: "+20%" }
        - { choose: 1, from: ["W.P. Archery", "W.P. Axe", "W.P. Blunt", "W.P. Chain", "W.P. Forked", "W.P. Grappling Hook", "W.P. Knife", "W.P. Paired Weapons", "W.P. Pole Arm", "W.P. Quick Draw", "W.P. Shield", "W.P. Slingshot", "W.P. Spear", "W.P. Staff", "W.P. Sword", "W.P. Targeting", "W.P. Whip"], note: "One Ancient W.P. of choice." }
        - { choose: 2, from: ["W.P. Handguns", "W.P. Rifles", "W.P. Shotgun", "W.P. Submachine-Gun", "W.P. Heavy Military Weapons", "W.P. Military Flamethrowers", "W.P. Trick Shooting"], note: "Two Modern W.P.s of choice." }
  - id: lion-or-wolf
    name: "Lion or Wolf (Human Predator)"
    bonuses:
      attributes: { ME: 2, PS: "1d6+1", PP: 2, PE: 2 }
      pools: { sdc: 20 }
      saves: { horror_factor: 1 }
    related_skills_count: 0
    secondary_skills_count: 0
    skills_additional:
      occ_skills:
        - { choose: 1, from: ["Boxing", "Athletics (general)"], note: "Boxing or Athletics (general)." }
        - { choose: 1, from: ["Hand to Hand: Expert", "Hand to Hand: Martial Arts"], note: "Hand to Hand: Expert or Hand to Hand: Martial Arts." }
        - { name: "Intelligence", base: 62, per_level: 4, note: "+30%" }
        - { name: "Interrogation", base: 45, per_level: 5, note: "+15%" }
        - { name: "Land Navigation", base: 56, per_level: 4, note: "+20%" }
        - { name: "Streetwise", base: 50, per_level: 4, note: "+30%" }
        - { name: "Tailing", base: 50, per_level: 5, note: "+20%" }
        - { choose: 2, categories: [{ name: "Pilot", except: ["Military: Jet Fighters", "Military: Combat Helicopter", "Military: Tanks & APCs", "Pilot/Control Drones"] }], bonus: 20, note: "Two Transportation skills of choice (+20%)." }
        - { choose: 1, from: ["W.P. Archery", "W.P. Axe", "W.P. Blunt", "W.P. Chain", "W.P. Forked", "W.P. Grappling Hook", "W.P. Knife", "W.P. Paired Weapons", "W.P. Pole Arm", "W.P. Quick Draw", "W.P. Shield", "W.P. Slingshot", "W.P. Spear", "W.P. Staff", "W.P. Sword", "W.P. Targeting", "W.P. Whip"], note: "One Ancient W.P. of choice." }
        - { choose: 1, from: ["W.P. Handguns", "W.P. Rifles", "W.P. Shotgun", "W.P. Submachine-Gun", "W.P. Heavy Military Weapons", "W.P. Military Flamethrowers", "W.P. Trick Shooting"], note: "One Modern W.P. of choice." }
  - id: jackal
    name: "Jackal, Hyena or Coyote (Human Predator)"
    bonuses:
      attributes: { PS: "1d4", PP: 1, Spd: 2 }
      pools: { sdc: 10 }
      saves: { horror_factor: 1 }
    related_skills_count: 0
    secondary_skills_count: 0
    skills_additional:
      occ_skills:
        - { choose: 1, from: ["Aerobic Athletics", "Forced March"], note: "Aerobic Athletics or Forced March." }
        - { name: "Climbing", base: 50, per_level: 5, note: "+10%" }
        - { name: "Detect Ambush", base: 40, per_level: 5, note: "+10%" }
        - { name: "Detect Concealment", base: 35, per_level: 5, note: "+10%" }
        - { choose: 1, from: ["Hand to Hand: Expert"], note: "Hand to Hand: Expert; it replaces the style of the occupation." }
        - { name: "Prowl", base: 35, per_level: 5, note: "+10%" }
        - { name: "Land Navigation", base: 56, per_level: 4, note: "+20%" }
        - { name: "Streetwise", base: 40, per_level: 4, note: "+20%" }
        - { name: "Tailing", base: 50, per_level: 5, note: "+20%" }
        - { choose: 1, categories: [{ name: "Pilot", except: ["Military: Jet Fighters", "Military: Combat Helicopter", "Military: Tanks & APCs", "Pilot/Control Drones"] }], bonus: 0, note: "One Transportation skill of choice." }
        - { choose: 1, from: ["W.P. Archery", "W.P. Axe", "W.P. Blunt", "W.P. Chain", "W.P. Forked", "W.P. Grappling Hook", "W.P. Knife", "W.P. Paired Weapons", "W.P. Pole Arm", "W.P. Quick Draw", "W.P. Shield", "W.P. Slingshot", "W.P. Spear", "W.P. Staff", "W.P. Sword", "W.P. Targeting", "W.P. Whip"], note: "One Ancient W.P. of choice." }
        - { choose: 1, from: ["W.P. Handguns", "W.P. Rifles", "W.P. Shotgun", "W.P. Submachine-Gun", "W.P. Heavy Military Weapons", "W.P. Military Flamethrowers", "W.P. Trick Shooting"], note: "One Modern W.P. of choice." }
  - id: rat
    name: "Rat (Human Predator)"
    bonuses:
      attributes: { IQ: 2, PE: 2, Spd: "1d6" }
      saves: { horror_factor: 1 }
    related_skills_count: 0
    secondary_skills_count: 0
    skills_additional:
      occ_skills:
        - { name: "Appraise Goods", base: 50, per_level: 5, note: "+20%" }
        - { name: "Climbing", base: 50, per_level: 5, note: "+10%" }
        - { name: "Find Contraband", base: 46, per_level: 4, note: "+20%" }
        - { name: "Hand to Hand: Basic", base: 0, per_level: 0 }
        - { choose: 1, from: [{ name: "Parkour", bonus: 30 }, { name: "Escape Artist", bonus: 30 }], note: "Parkour or Escape Artist (+30%)." }
        - { name: "Prowl", base: 39, per_level: 5, note: "+14%" }
        - { name: "Tailing", base: 40, per_level: 5, note: "+10%" }
        - { name: "Radio: Basic", base: 60, per_level: 5, note: "+10%" }
        - { name: "Streetwise", base: 40, per_level: 4, note: "+20%" }
        - { choose: 1, from: ["W.P. Archery", "W.P. Axe", "W.P. Blunt", "W.P. Chain", "W.P. Forked", "W.P. Grappling Hook", "W.P. Knife", "W.P. Paired Weapons", "W.P. Pole Arm", "W.P. Quick Draw", "W.P. Shield", "W.P. Slingshot", "W.P. Spear", "W.P. Staff", "W.P. Sword", "W.P. Targeting", "W.P. Whip"], note: "One Ancient W.P. of choice." }
        - { choose: 1, from: ["W.P. Handguns", "W.P. Rifles", "W.P. Shotgun", "W.P. Submachine-Gun", "W.P. Heavy Military Weapons", "W.P. Military Flamethrowers", "W.P. Trick Shooting"], note: "One Modern W.P. of choice, usually something easy to conceal." }
  - id: viper
    name: "Viper (Human Predator)"
    bonuses:
      attributes: { IQ: 2, MA: 2, PP: 2 }
      saves: { horror_factor: 1 }
    related_skills_count: 0
    secondary_skills_count: 0
    skills_additional:
      occ_skills:
        - { name: "Escape Artist", base: 40, per_level: 5, note: "+10%" }
        - { choose: 1, from: ["Hand to Hand: Assassin", "Hand to Hand: Martial Arts"], note: "Hand to Hand: Assassin or Hand to Hand: Martial Arts." }
        - { name: "Impersonation", base: 42, per_level: 4, note: "+12%" }
        - { name: "Performance", base: 45, per_level: 5, note: "+20%" }
        - { name: "Recognize Weapon Quality", base: 45, per_level: 5, note: "+20%" }
        - { name: "Seduction", base: 50, per_level: 3, note: "+30%" }
        - { name: "Streetwise", base: 40, per_level: 4, note: "+20%" }
        - { choose: 1, from: [{ name: "Surveillance", bonus: 10 }, { name: "Disguise", bonus: 10 }], note: "Surveillance or Disguise (+10%)." }
        - { choose: 1, from: ["W.P. Archery", "W.P. Axe", "W.P. Blunt", "W.P. Chain", "W.P. Forked", "W.P. Grappling Hook", "W.P. Knife", "W.P. Paired Weapons", "W.P. Pole Arm", "W.P. Quick Draw", "W.P. Shield", "W.P. Slingshot", "W.P. Spear", "W.P. Staff", "W.P. Sword", "W.P. Targeting", "W.P. Whip"], note: "One Ancient W.P. of choice." }
        - { choose: 1, from: ["W.P. Handguns", "W.P. Rifles", "W.P. Shotgun", "W.P. Submachine-Gun", "W.P. Heavy Military Weapons", "W.P. Military Flamethrowers", "W.P. Trick Shooting"], note: "One Modern W.P. of choice." }
  - id: vulture
    name: "Vulture (Human Predator)"
    bonuses:
      attributes: { IQ: 2, PE: 2, Spd: "1d6" }
      saves: { horror_factor: 1 }
    related_skills_count: 0
    secondary_skills_count: 0
    skills_additional:
      occ_skills:
        - { name: "Appraise Goods", base: 50, per_level: 5, note: "+20%" }
        - { name: "Barter", base: 50, per_level: 4, note: "+20%" }
        - { name: "Escape Artist", base: 50, per_level: 5, note: "+20%" }
        - { name: "Find Contraband", base: 36, per_level: 4, note: "+10%" }
        - { name: "Hand to Hand: Basic", base: 0, per_level: 0 }
        - { name: "Prowl", base: 35, per_level: 5, note: "+10%" }
        - { name: "Salvage", base: 45, per_level: 5, note: "+10%" }
        - { name: "Tailing", base: 40, per_level: 5, note: "+10%" }
        - { name: "Radio: Basic", base: 60, per_level: 5, note: "+10%" }
        - { name: "Streetwise", base: 30, per_level: 4, note: "+10%" }
        - { choose: 1, from: ["W.P. Archery", "W.P. Axe", "W.P. Blunt", "W.P. Chain", "W.P. Forked", "W.P. Grappling Hook", "W.P. Knife", "W.P. Paired Weapons", "W.P. Pole Arm", "W.P. Quick Draw", "W.P. Shield", "W.P. Slingshot", "W.P. Spear", "W.P. Staff", "W.P. Sword", "W.P. Targeting", "W.P. Whip", "W.P. Handguns", "W.P. Rifles", "W.P. Shotgun", "W.P. Submachine-Gun", "W.P. Heavy Military Weapons", "W.P. Military Flamethrowers", "W.P. Trick Shooting"], note: "One W.P. of choice, Ancient or Modern." }
  - id: weasel
    name: "Weasel (Human Predator)"
    bonuses:
      attributes: { IQ: 3, ME: 2, MA: "1d4+3", Spd: 2 }
      saves: { horror_factor: 1 }
    related_skills_count: 0
    secondary_skills_count: 0
    skills_additional:
      occ_skills:
        - { name: "Concealment", base: 40, per_level: 4, note: "+20%" }
        - { name: "Find Contraband", base: 46, per_level: 4, note: "+20%" }
        - { choose: 1, from: ["Hand to Hand: Expert"], note: "Hand to Hand: Expert; it replaces the style of the occupation." }
        - { name: "Impersonation", base: 60, per_level: 4, note: "+30%" }
        - { name: "Intelligence", base: 42, per_level: 4, note: "+10%" }
        - { name: "Palming", base: 30, per_level: 5, note: "+10%" }
        - { choose: 1, from: [{ name: "Parkour", bonus: 10 }, { name: "Escape Artist", bonus: 10 }], note: "Parkour or Escape Artist (+10%)." }
        - { name: "Performance", base: 45, per_level: 5, note: "+20%" }
        - { choose: 1, from: [{ name: "Pick Pockets", bonus: 10 }, { name: "Pick Locks", bonus: 10 }], note: "Pick Pockets or Pick Locks (+10%)." }
        - { name: "Streetwise", base: 30, per_level: 4, note: "+10%" }
        - { name: "Undercover Ops", base: 50, per_level: 5, note: "+20%" }
        - { choose: 1, from: ["W.P. Archery", "W.P. Axe", "W.P. Blunt", "W.P. Chain", "W.P. Forked", "W.P. Grappling Hook", "W.P. Knife", "W.P. Paired Weapons", "W.P. Pole Arm", "W.P. Quick Draw", "W.P. Shield", "W.P. Slingshot", "W.P. Spear", "W.P. Staff", "W.P. Sword", "W.P. Targeting", "W.P. Whip", "W.P. Handguns", "W.P. Rifles", "W.P. Shotgun", "W.P. Submachine-Gun", "W.P. Heavy Military Weapons", "W.P. Military Flamethrowers", "W.P. Trick Shooting"], note: "One W.P. of choice, Ancient or Modern." }
equipment_starting:
')
 WHERE class_id = 'dead-reign-survivor'
   AND instr(markdown, char(10) || 'variants:' || char(10)) = 0
   AND instr(markdown, char(10) || 'equipment_starting:' || char(10)) > 0;

UPDATE imported_classes SET markdown = replace(markdown, char(10) || 'extraction_notes: "Dead Reign printed 85-87;', '
  - "Human Predators (In the Face of Death p.147-151): seven villain archetypes a Survivor may be instead of the plain one. The archetype list REPLACES the Elective and Secondary skills of the occupation: take none of those, whatever number the wizard offers. The Common and Occupational skills stand. The archetype skills start at level 1, 2 or 3, by how long the apocalypse has run."
  - "Human Predator alignments: Lone Hunter (p.148) Anarchist 20%, Aberrant 20%, Miscreant 50%, Diabolic 10%; Lion or Wolf (p.148) Anarchist 20%, Aberrant 25%, Miscreant 45%, Diabolic 10%; Jackal, Hyena or Coyote (p.149) Anarchist 10%, Miscreant 50%, Diabolic 40%; Rat (p.149) Anarchist 10%, Miscreant 70%, Diabolic 20%; Viper (p.150) Aberrant 20%, Miscreant 40%, Diabolic 40%; Vulture (p.150) Anarchist 20%, Miscreant 60%, Diabolic 20%; Weasel (p.151) Anarchist 30%, Aberrant 25%, Miscreant 35%, Diabolic 10%."
  - "Lion or Wolf S.D.C. bonus (In the Face of Death p.149): +20, the figure stored; +25 for the Beta of the pack, +30 for the Alpha."
extraction_notes: "Dead Reign printed 85-87;')
 WHERE class_id = 'dead-reign-survivor'
   AND instr(markdown, 'Human Predators (In the Face of Death') = 0
   AND instr(markdown, char(10) || 'extraction_notes: "Dead Reign printed 85-87;') > 0;

UPDATE imported_classes SET markdown = replace(markdown, 'are listed in the restrictions."' || char(10) || '---' || char(10), 'are listed in the restrictions. The seven Human Predator variants are In the Face of Death printed 148-151: catalog bases plus the printed bonus, a bonus printed after a pair of skills read as covering both; the skill counts they set to 0 do not reach the occupation, see BOOK-INGEST-AUDIT.md F206."
---
')
 WHERE class_id = 'dead-reign-survivor'
   AND instr(markdown, 'The seven Human Predator variants are') = 0
   AND instr(markdown, 'are listed in the restrictions."' || char(10) || '---' || char(10)) > 0;

-- Read the result back.
SELECT 'the plain Survivor and the seven archetypes are variants' AS assertion,
       (instr(markdown, '  - id: survivor' || char(10)) > 0)
       + (instr(markdown, '  - id: lone-hunter' || char(10)) > 0)
       + (instr(markdown, '  - id: lion-or-wolf' || char(10)) > 0)
       + (instr(markdown, '  - id: jackal' || char(10)) > 0)
       + (instr(markdown, '  - id: rat' || char(10)) > 0)
       + (instr(markdown, '  - id: viper' || char(10)) > 0)
       + (instr(markdown, '  - id: vulture' || char(10)) > 0)
       + (instr(markdown, '  - id: weasel' || char(10)) > 0) AS got, 8 AS want
  FROM imported_classes WHERE class_id = 'dead-reign-survivor';
SELECT 'one variants block, the restriction and the note are in, and no CR' AS assertion,
       ((length(markdown) - length(replace(markdown, char(10) || 'variants:' || char(10), ''))) = 11)
       + (instr(markdown, 'Human Predator alignments:') > 0)
       + (instr(markdown, 'The seven Human Predator variants are') > 0)
       + (instr(markdown, char(13)) = 0) AS got, 4 AS want
  FROM imported_classes WHERE class_id = 'dead-reign-survivor';

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('fix-dead-reign-survivor-human-predators.sql');
