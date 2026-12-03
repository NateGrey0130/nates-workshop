---
id: glinerach
name: Glinerach
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.30-33
category: rcc
tags: [scholar, aquatic]
attribute_dice: { IQ: "2d6+12", ME: "3d6+8", MA: "3d6+8", PS: "3d6+10", PP: "4d6", PE: "3d6+4", PB: "1d6+1", Spd: "1d6+1" }
hit_points_base: "P.E. + 1d6 per level"
sdc_base: "P.E. x3 + 1d6 per level"
mdc_from_hp_sdc: true
ppe_base: "4d6"
horror_factor: 12
xp_table: [0, 2241, 4481, 8961, 17921, 25921, 35921, 50921, 70921, 95921, 135921, 185921, 225921, 275921, 335921]
bonuses:
  combat: { attacks_base: 4 }
  saves: { possession: 5, horror_factor: 5, mind_control: 2, other: [ { label: "vs mind probes", bonus: 2 } ] }
  at_level:
    - { level: 6, saves: { horror_factor: 1 } }
    - { level: 12, saves: { horror_factor: 1 } }
psionics:
  type: "master"
  isp_base: "M.E. x6, +4d6 per level"
  powers: ["Telepathy", "Object Read", "See Aura", "Mind Block", "Mind Block Auto-Defense", "Group Mind Block", "Mind Bolt", "Telemechanics", "Telekinesis", "Telekinesis (Super)", "Telekinetic Push", "Float", "Levitation", "Ectoplasm", "Machine Ghost", "Mask I.S.P. & Psionics", "Read Dimensional Portal", "Telemechanic Mental Operation", "Telemechanic Paralysis"]
  powers_starting: 4
  powers_starting_groups:
    - { count: 2, categories: ["Physical"], note: "Two Physical powers of choice." }
    - { count: 2, categories: ["Healing", "Sensitive"], note: "Two from Healing or Sensitive." }
  categories_allowed: ["Healing", "Physical", "Sensitive", "Super"]
  powers_schedule:
    - { level: 4, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two lesser powers from Healing, Physical or Sensitive, or one Super power instead. The Rifts Psyscape powers are also open at this pick." }
    - { level: 8, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two lesser powers from Healing, Physical or Sensitive, or one Super power instead. The Rifts Psyscape powers are also open at this pick." }
    - { level: 12, count: 2, categories: ["Healing", "Physical", "Sensitive"], note: "Two lesser powers from Healing, Physical or Sensitive, or one Super power instead. The Rifts Psyscape powers are also open at this pick." }
skills:
  occ_skills:
    - { name: "Intelligence", base: 42, per_level: 4, note: "+10%" }
    - { name: "Interrogation", base: 50, per_level: 5, note: "+20%" }
    - { name: "Wilderness Survival", base: 50, per_level: 5, note: "+20%" }
    - { name: "Streetwise", base: 26, per_level: 4, note: "+6%" }
    - { name: "Sing", base: 65, per_level: 5, note: "+30%" }
    - { name: "Art", base: 65, per_level: 5, note: "+30%" }
    - { name: "Writing", base: 45, per_level: 5, note: "+20%; the use of words to tell a story, entertain and convey ideas." }
    - { name: "Philosophy", base: 30, per_level: 5, note: "Philosophy, advanced thinking and conceptualization; no percentage printed." }
  occ_related_skills:
    count: 6
    schedule: [{ level: 2, count: 2 }, { level: 4, count: 2 }, { level: 6, count: 2 }, { level: 8, count: 2 }, { level: 10, count: 2 }, { level: 12, count: 2 }, { level: 14, count: 2 }]
    categories:
      - { name: "Communications", bonus: 10 }
      - { name: "Pilot Related", bonus: 20 }
      - { name: "Science", bonus: 30 }
      - { name: "Technical", bonus: 20 }
      - { name: "Wilderness", bonus: 10 }
      - "Electrical"
      - "Mechanical"
      - "Medical"
      - "Military"
      - "Pilot"
      - { name: "Espionage", only: ["Detect Ambush", "Tracking (people)"] }
      - { name: "Rogue", only: ["Computer Hacking", "Find Contraband"] }
natural_abilities:
  - { name: "Day Vision", description: "Fair and a little nearsighted: clear to 100 feet (30.5 m), beyond which shapes and colors are recognizable but out of focus. Eighteen to thirty-two eye slits ring the head in a U, giving a 300 degree peripheral view." }
  - { name: "Nightvision and Infrared Sight", description: "Sees clearly in darkness or murky water to 800 feet; beyond that range images blur. Sees the infrared spectrum." }
  - { name: "Natural Swimmer", description: "Swimming 80% +1% per level of experience; holds breath 1D6+12 minutes; maximum depth 300 feet (91.5 m). Speed is quadrupled when swimming. Breathes through slits on the underside of the head." }
  - { name: "Understand and Speak All Languages", description: "Telepathy lets the Gline understand and speak virtually any language, equal to a universal language skill of 70% +1% per level of experience. Gline serving the Tarlok are usually fitted with a speech implant and synthesizer." }
  - { name: "Hallucinogenic Secretion", description: "Hundreds of back spines, raised or lowered at will (raising is instinctive with strangers, danger and fear; lowering then takes concentration; can raise only one body area). A prick needs a 16 or higher to save vs non-lethal poison. On a failed save, within 1D4 melee rounds the victim is dizzy, drops to his knees (crawls at one third speed), is reduced to two attacks or actions per melee, loses all sense of time, cannot perform skills and can barely communicate. Each prick adds 1D6 minutes of hallucination, cumulative. A punch or kick on a Gline with spines up gives 1D4 pricks; a grab, pin, flip or wrestle gives 2D6. Also works ingested in food or drink or on bare skin." }
  - { name: "Bio-Regeneration", description: "Regenerates 2D6 points of damage per 24 hours and regrows internal organs and eyes; as much as the lower half of the body regrows within six months. Destroying the head and brain kills." }
  - { name: "Natural Armor", description: "A.R. 14 on the top/back, A.R. 9 on the underbelly; A.R. does not apply in Rifts or other Mega-Damage settings. In a Mega-Damage setting Hit Points and S.D.C. combine into the main body's M.D.C.; a minor M.D.C. creature without supernatural P.S." }
special_abilities:
  - { name: "Psionic Attacks", description: "Four physical or psionic attacks per melee; +1 psionic attack (not physical) at levels 2, 4, 8 and 12. The extra psionic attacks are not added to the sheet's attacks." }
  - { name: "Natural Attacks", description: "Head butt 1D6 +P.S. bonus; shoulder/body strike 2D6 +P.S. bonus; tail strike 3D6 +P.S. bonus. A gun can be aimed and fired telekinetically, with no W.P. and no bonus to strike." }
trackable_resources: []
restrictions:
  - "Alignment: any, but most are good (66%), unprincipled (20%) or otherwise selfish (6%); 8% are evil."
  - "Weapon Proficiencies and Physical skills are not available. A Gline can fire a gun with unmodified rolls only."
  - "Electrical, Mechanical, Medical, Military, Piloting and Rogue skills cover only their methods, procedures and concepts; the Gline does the thinking rather than the handwork."
  - "-30% on all Piloting skills and on most skills needing hands and manual dexterity (pick locks, pick pockets, forgery, surgery, musical instruments, physical mechanical repair, electronics). Not applied by the sheet."
  - "Additional skills take no bonuses other than the I.Q. bonus unless one is printed."
  - "Magic: none; will not learn it, but studies its lore and uses magic items. Cybernetics: none by choice; Gline serving the Tarlok carry speech implants and may be given others against their will."
  - "Money: little interest; values art, books and items of sentimental or teaching worth."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 30-33 (cache p030-p033, page_offset 0, OCR of a scan; printed 31 opens with an illustration the OCR reads as noise). Heroes Unlimited and Rifts psionics are both printed; stored is the Rifts list, which is the H.U. list plus five powers; the Psyscape powers the book also opens at levels 4, 8 and 12 are noted on those picks. Telepathy is printed at ten times normal range and double duration. 'Six skills of choice from any of the available categories, +2 at levels 2, 4, 6, 8, 10, 12 and 14' is stored as related skills; Espionage is limited to Detect Ambush (+10%) and Tracking, the Detect Ambush bonus not stored. Rogue is also limited to Prowl, which the catalog files under Physical, a category the book closes to the Gline; Prowl is not offered. Philosophy is printed without a percentage and stored at its catalog base. Experience table: the Bio-Freak, Glinerach and Dreadmaster column on printed 160."
---

## Lore

The Glinerach (Gline) are slug-like psionic natives of the swamps of Razuul, a moon of Forschell, standing as tall as a human and moving by inch-worm crawl, levitation and telekinesis. Gentle, artistic thinkers who prize mental feats over possessions, they were conquered by the Tarlok about 800 years ago and now serve them unwillingly as interpreters, interrogators, investigators, scouts and university assistants, quietly helping refugees and rebels where they can. The Nazeer are their ancient enemies.

## GM Notes

Gline serving the Tarlok must be clothed from the neck down in public. Rifts: welcome among Cosmo-Knights, True Atlanteans and Prometheans; Phase World would fascinate them.
