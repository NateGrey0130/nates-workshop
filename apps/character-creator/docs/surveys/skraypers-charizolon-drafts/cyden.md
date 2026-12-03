---
id: cyden
name: Cyden
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.37-39
category: rcc
tags: [aquatic, combat]
attribute_dice: { IQ: "2d6+12", ME: "3d6", MA: "3d6", PS: "3d6+20", PP: "3d6+6", PE: "3d6+6", PB: "2d6", Spd: "3d6" }
hit_points_base: "P.E. + 2d6 per level"
men_of_arms: false
mdc_from_hp_sdc: true
ppe_base: "3d6"
horror_factor: 12
psionics_allowed: false
xp_table: [0, 2101, 4201, 8401, 17201, 25401, 35801, 51001, 71201, 96401, 131601, 181801, 232001, 282201, 342401]
super_abilities: { abilities: ["Healing Factor", "Underwater"] }
occ_restrictions:
  only: ["group:men-of-arms"]
  note: "Technically any O.C.C.; most are Wilderness Scouts, Warrior/Hunters or Nomadic Tribesmen. In Rifts, a Cyden not serving the Tarlok may take any Military O.C.C., Tribal O.C.C. (not Shaman or Spirit Warrior) and most Men at Arms O.C.C.s, but no Juicer of any kind, Crazy or Cyber-Knight, and no combat R.C.C. At least half its O.C.C. Related Skills must be Underwater skills (Rifts Underseas or Coalition Navy)."
bonuses:
  combat: { initiative: 3 }
  pools: { sdc: "5d6x3" }
  saves: { toxins_poisons: 3, horror_factor: 4 }
  at_level:
    - { level: 3, saves: { horror_factor: 1 } }
    - { level: 7, saves: { horror_factor: 1 } }
    - { level: 14, saves: { horror_factor: 1 } }
skills:
  occ_skills:
    - { name: "Mathematics: Basic", base: 55, per_level: 5, note: "+10%" }
    - { choose: 1, from: ["Literacy: Other"], bonus: 5, note: "Literacy: Tarlok (+5%)." }
    - { name: "Radio: Basic", base: 55, per_level: 5, note: "+10%" }
    - { name: "Jet Packs", base: 52, per_level: 4, note: "Pilot: Jet Pack (+10%)." }
    - { name: "Military Etiquette", base: 45, per_level: 5, note: "+10%" }
    - { name: "Intelligence", base: 42, per_level: 4, note: "+10%" }
    - { name: "Tracking (people)", base: 35, per_level: 5, note: "Tracking (+10% underwater, only +5% on land; the land figure is 5 lower)." }
    - { name: "Land Navigation", base: 46, per_level: 4, note: "+10%; +20% underwater (add 10 by hand)." }
    - { name: "Wilderness Survival", base: 50, per_level: 5, note: "+20%" }
    - { choose: 2, categories: ["Weapon Proficiencies"], note: "Two ancient W.P.s of choice." }
    - { choose: 2, categories: ["Weapon Proficiencies"], note: "Two modern W.P.s of choice." }
    - { choose: 1, from: ["Hand to Hand: Expert", "Hand to Hand: Assassin"], note: "Hand to Hand: Expert or Assassin, pick one." }
    - { choose: 4, categories: ["Communications", "Espionage", "Military", "Physical", "Pilot", "Rogue", "Wilderness", "Weapon Proficiencies"], note: "MOS: four skills from ONE of these categories, or one skill program. A Pilot MOS may draw on Basic and Advanced piloting and adds two Pilot Related skills." }
  secondary_skills:
    count: 3
natural_abilities:
  - { name: "Infrared and Ultraviolet Sight", description: "Sees both spectrums, ideal for murky or dim water. Eyes suit dim light; anything brighter than an overcast day makes the Cyden squint and halves its vision. Otherwise hawk-like: a life raft or sea animal five miles (8 km) away, reduced by 66% underwater." }
  - { name: "Nightvision", description: "600 feet (183 m) in total darkness." }
  - { name: "Natural Swimmer", description: "Swimming 96%; breathes Breen indefinitely, holds breath 1D4+6 minutes, dives 400 feet (122 m), and tolerates depths to 1.5 miles (2.4 km). Speed is ten times normal in Breen or underwater. Jets of Breen pumped through body chambers propel it as easily as a dolphin swims." }
  - { name: "Cyden Language", description: "Whale-like squeals, whistles, clicks and songs that carry up to five miles (8 km) in Breen or underwater; quick to pick up whale and dolphin language at base skill. Cyden working with the Tarlok speak Tarlok at 70%; about a third of the rest manage 40%." }
  - { name: "Super Abilities", description: "Healing Factor and Underwater Abilities (or their equivalents); the catalog names the second Underwater." }
  - { name: "Natural Armor and Strength", description: "A.R. 10 from tough, scaly skin; not applicable in Rifts or other Mega-Damage settings, where Hit Points and S.D.C. combine into the main body's M.D.C.; a minor M.D.C. creature with supernatural P.S. while in Breen. After 15 minutes out of Breen its P.S. drops to exceptional human and inflicts no M.D." }
  - { name: "Breen Dependence", description: "Can live out of Breen for about a week, then sickens and dies after 3D6 weeks unless immersed in Breen at least four hours once a week. Water (H2O) is toxic: in water without a Breen-filled suit it takes 2D4x10 damage direct to Hit Points (3D4x10 M.D.C. to the main body), attacks and speed are halved, bonuses drop to zero and skills to -30%; unless in Breen within an hour it dies, and needs 60 hours in Breen to recover." }
trackable_resources: []
restrictions:
  - "Alignment: any, but most are anarchist (55%) or evil (30%). Most Cyden working for the Tarlok are evil, aggressive warriors."
  - "The R.C.C. skills above are those of a Tarlok henchman. A Rifts Cyden not associated with the Tarlok takes an O.C.C. instead of them; the sheet adds them anyway, so drop them by hand in that pairing."
  - "-10% to skills needing human hands and fine dexterity (pick locks, pick pockets, forgery, surgery, mechanics, electronics): a small thumb and two webbed fingers. Not applied by the sheet."
  - "Magic: none, though a Cyden on Rifts Earth could in theory learn Whale Singer Spellsongs or Dolphin Magic after 1D4+1 years. Psionics: none. Cybernetics: none by choice, but accepted to survive or overcome an injury."
  - "Money: ordinary needs; those serving the Tarlok are provided for, Breen pools included."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 37-39 (cache p037-p039, page_offset 0, OCR of a scan; an illustration on printed 38 reads as noise). The printed R.C.C. skills are the Tarlok henchman's, with 1D4+1 secondary skills stored as 3 and the Heroes Unlimited MOS stored as one choice of four. Tracking and Land Navigation carry the underwater and land bonuses the book splits; the higher-on-land figure is stored for Land Navigation (+10%) and the underwater figure for Tracking (+10%), each note giving the other. S.D.C. 5D6x3 plus the P.E. attribute number is a racial pool bonus of 5d6x3; a pool bonus takes dice only, so the P.E. number is added by hand. Literacy: Tarlok is stored as Literacy: Other. The Rifts O.C.C. list is stored as men-of-arms with the exceptions in the note. Experience table: the Cyden, Klied, Nikari and Lashreg column on printed 160."
---

## Lore

The Cyden are scaly, web-fingered humanoids of Avulor, a world 90% covered by Breen, a thick, acidic, lavender ocean they breathe and jet through. Most live in the shallows in some nine rival factions with a 10,000-year tradition; the Tarlok did not find them for 76 years after colonizing the land. They formally accept the Tarlok as masters in word only and otherwise ignore them, but thousands of evil Cyden from the violent factions serve the Tarlok as henchmen, spies, assassins and aquatic explorers in Breen-filled suits, so outsiders tend to think the whole race is evil.

## GM Notes

Rifts: likely slaves or agents of the Splugorth, or mercenaries and explorers; they treat other aquatic races as rivals and surface dwellers as lesser beings.
