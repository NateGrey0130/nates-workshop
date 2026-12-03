---
id: talus
name: Talus
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.78-80
category: rcc
tags: [combat]
men_of_arms: false
attribute_dice: { IQ: "2d6+4", ME: "3d6", MA: "3d6", PS: "4d6", PP: "4d6", PE: "3d6", PB: "2d6+4", Spd: "5d6" }
hit_points_base: "P.E. + 1d6 per level"
ppe_base: "3d6"
xp_table: [0, 2001, 4001, 8201, 16401, 24501, 34601, 49701, 69801, 94901, 129001, 179101, 229201, 279301, 329401]
skills:
  occ_skills:
    - { name: "Acrobatics", base: 30, per_level: 5, note: "Talitsu skill equivalent (printed 78)." }
    - { name: "Body Building & Weight Lifting", base: 0, per_level: 0, note: "Talitsu skill equivalent (printed 78): Body Building." }
    - { name: "Climbing", base: 50, per_level: 5, note: "Talitsu skill equivalent (printed 78), +10%." }
    - { name: "Hand to Hand: Martial Arts", base: 0, per_level: 0, note: "Talitsu (printed 78): all the basic skills and bonuses per level of the standard Martial Arts combat skill." }
bonuses:
  combat: { attacks: 1, initiative: 1, automatic_dodge: 1, pull_punch: 2, disarm: 2 }
  pools: { sdc: "8d6+12" }
  at_level:
    - { level: 3, combat: { attacks: 1 } }
    - { level: 6, combat: { attacks: 1 } }
    - { level: 10, combat: { attacks: 1 } }
    - { level: 14, combat: { attacks: 1 } }
natural_abilities:
  - { name: "Prehensile Tail", description: "A long, extremely sensitive and coordinated prehensile tail that acts as a fifth limb, giving increased dexterity and physical prowess; striking and shooting weapons are made to attach to or be held by it. It may not pass to crossbreeds." }
  - { name: "Talus Physiology", description: "Fundamentally human, with a small nose, pronounced cheek bones and extremely smooth, soft and supple skin; little or no body hair except on the head. Especially gifted climbers and acrobats. Average height 6 to 7 feet (1.8 to 2.1 m), weight 160-250 pounds, usually of muscle; life span about 100 years before the invasion (some reach 140), likely 10-20% shorter since." }
special_abilities:
  - { choose: 1, from: ["Talitsu"], note: "Special R.C.C./Martial Arts Abilities and Bonuses (printed 78)." }
  - name: "Talitsu"
    description: "The ancient Talus martial art of tail, balance, leaps, climbing and acrobatics, practised by 82% of Talus from age three; not suitable to tailless humanoids. Skill equivalents Acrobatics, Body Building, Climbing (+10%) and Hand to Hand: Martial Arts. Moves: Automatic Body Flip, Automatic Dodge, Back Flip. Bonuses: +1 attack with the tail at levels 1, 3, 6, 10 and 14; Tail Strike 2D6 damage (+1D6 if spiked at the end, +2D6 if the whole tail is spiked with spines a foot/0.3 m long or longer); +1 on initiative; +1 to automatic dodge; +2 to pull punch; +2 to disarm; +4D6 S.D.C. The numbers are on the class's own bonuses."
  - { choose: 1, from: ["Tarlok Plague (01-63): No Super Abilities", "Tarlok Plague (64-00): Superbeing"], note: "Talus Super Abilities (printed 79): none before the Tarlok plague; now approximately 37% of all Talus are superbeings with one or more super abilities (and about 23% became Bio-Freaks, an R.C.C. of their own). Roll or pick." }
  - name: "Tarlok Plague (01-63): No Super Abilities"
    description: "An ordinary Talus. Skip the Talus Powers pick below; the app cannot tie it to this result, so leave it to the G.M. or remove the powers by hand."
  - name: "Tarlok Plague (64-00): Superbeing"
    description: "Mutated by the Tarlok plague. Take one result from Talus Powers below (pick one or roll), or with the G.M.'s leave use the tables in Heroes Unlimited, 2nd Edition. With superhuman or supernatural P.S., a spiked tail does 1D6 or 2D6 M.D. on top of the supernatural P.S. punch damage."
  - { choose: 1, from: ["Talus Powers (01-05): Superhuman Strength, Invulnerability and a Minor", "Talus Powers (01-05): Superhuman Strength, Invisibility and a Minor", "Talus Powers (06-15): Supernatural Strength and a Major", "Talus Powers (06-15): Supernatural Strength and Two Minor", "Talus Powers (16-25): Extraordinary Strength, Extraordinary Speed, a Minor and a Major", "Talus Powers (26-35): Extraordinary Strength, Another Extraordinary and a Major", "Talus Powers (36-45): Weapon Energy Extensions and a Minor", "Talus Powers (46-55): Alter Limbs, Alter Metabolism and a Major", "Talus Powers (46-55): Alter Limbs, Alter Metabolism and Two Minor", "Talus Powers (56-60): Superhuman Strength and a Major", "Talus Powers (56-60): Superhuman Strength and Two Minor", "Talus Powers (61-70): Supernatural Strength and a Major", "Talus Powers (61-70): Supernatural Strength and Two Minor", "Talus Powers (71-75): Four Minor", "Talus Powers (71-75): One Major and One Minor", "Talus Powers (76-80): Tail Energy Weapon and a Major", "Talus Powers (76-80): Tail Energy Weapon and Three Minor", "Talus Powers (81-86): One Major and Two Minor", "Talus Powers (81-86): Five Minor", "Talus Powers (81-86): Two Major", "Talus Powers (87-93): One Major and Two Minor", "Talus Powers (94-00): Two Major and One Minor"], note: "Determining the Super Abilities of Talus Seeronians (printed 79-80), for a Superbeing only: pick one or roll. Where a row offers an either/or, each half is its own option under the same band. Each row's physical mutation is in its text; tail damage is not added to the sheet." }
  - name: "Talus Powers (01-05): Superhuman Strength, Invulnerability and a Minor"
    description: "Small spikes cover the whole tail (+2D6 damage). Superhuman Strength (M.D. in Mega-Damage settings), Invulnerability and one Minor power of choice."
    super_abilities: { abilities: ["Superhuman Strength", "Invulnerability"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["minor"] }] }
  - name: "Talus Powers (01-05): Superhuman Strength, Invisibility and a Minor"
    description: "Small spikes cover the whole tail (+2D6 damage). Superhuman Strength (M.D. in Mega-Damage settings), Invisibility and one Minor power of choice."
    super_abilities: { abilities: ["Superhuman Strength", "Invisibility"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["minor"] }] }
  - name: "Talus Powers (06-15): Supernatural Strength and a Major"
    description: "End of the tail spiked like a stegosaurus (+1D6 damage), black or brown patches on the body. Supernatural Strength and one Major ability of choice."
    super_abilities: { abilities: ["Supernatural Strength"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["major"] }] }
  - name: "Talus Powers (06-15): Supernatural Strength and Two Minor"
    description: "End of the tail spiked like a stegosaurus (+1D6 damage), black or brown patches on the body. Supernatural Strength and two Minor abilities of choice."
    super_abilities: { abilities: ["Supernatural Strength"], abilities_starting: 2, abilities_starting_groups: [{ count: 2, tiers: ["minor"] }] }
  - name: "Talus Powers (16-25): Extraordinary Strength, Extraordinary Speed, a Minor and a Major"
    description: "Small spikes cover the whole tail (+2D6 damage). Extraordinary Strength (never M.D.), Extraordinary Speed, and one Minor and one Major ability of choice."
    super_abilities: { abilities: ["Extraordinary Physical Strength", "Extraordinary Speed"], abilities_starting: 2, abilities_starting_groups: [{ count: 1, tiers: ["minor"] }, { count: 1, tiers: ["major"] }] }
  - name: "Talus Powers (26-35): Extraordinary Strength, Another Extraordinary and a Major"
    description: "1D4 spikes on each forearm (+1D6 damage to backhand strikes), end of the tail spiked (+1D6 damage). Extraordinary Strength plus any one of the other Minor Extraordinary powers, and one Major ability."
    super_abilities: { abilities: ["Extraordinary Physical Strength"], abilities_starting: 2, abilities_starting_groups: [{ count: 1, from: ["Extraordinary Intelligence", "Extraordinary Mental Affinity", "Extraordinary Mental Endurance", "Extraordinary Physical Beauty", "Extraordinary Physical Endurance", "Extraordinary Physical Prowess", "Extraordinary Speed"] }, { count: 1, tiers: ["major"] }] }
  - name: "Talus Powers (36-45): Weapon Energy Extensions and a Minor"
    description: "Small spikes cover the whole tail (+2D6 damage). One Minor ability of choice and Energy Weapon Extensions: a simple weapon formed of energy from the hands (or tail), 6D6 +2 damage per level of experience."
    super_abilities: { abilities: ["Weapon Energy Extensions"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["minor"] }] }
  - name: "Talus Powers (46-55): Alter Limbs, Alter Metabolism and a Major"
    description: "Ordinary tail and features. Alter Limbs, Alter Metabolism and one Major ability."
    super_abilities: { abilities: ["Alter Limbs", "Alter Metabolism"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["major"] }] }
  - name: "Talus Powers (46-55): Alter Limbs, Alter Metabolism and Two Minor"
    description: "Ordinary tail and features. Alter Limbs, Alter Metabolism and two Minor abilities."
    super_abilities: { abilities: ["Alter Limbs", "Alter Metabolism"], abilities_starting: 2, abilities_starting_groups: [{ count: 2, tiers: ["minor"] }] }
  - name: "Talus Powers (56-60): Superhuman Strength and a Major"
    description: "Disfigured by bony ridges on the face and small spikes on the arms and shoulders; the tail carries foot-long (0.3 m) spikes (+2D6 damage). Superhuman Strength (M.D. in Mega-Damage settings) plus one Major ability."
    super_abilities: { abilities: ["Superhuman Strength"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["major"] }] }
  - name: "Talus Powers (56-60): Superhuman Strength and Two Minor"
    description: "Disfigured by bony ridges on the face and small spikes on the arms and shoulders; the tail carries foot-long (0.3 m) spikes (+2D6 damage). Superhuman Strength (M.D. in Mega-Damage settings) plus two Minor abilities."
    super_abilities: { abilities: ["Superhuman Strength"], abilities_starting: 2, abilities_starting_groups: [{ count: 2, tiers: ["minor"] }] }
  - name: "Talus Powers (61-70): Supernatural Strength and a Major"
    description: "1D4+1 foot-long (0.3 m) spikes on top of the head (mohawk, horn or crown-like), tail spiked at the end (+1D6 damage short, 2D6 long). Supernatural Strength and one Major ability of choice."
    super_abilities: { abilities: ["Supernatural Strength"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["major"] }] }
  - name: "Talus Powers (61-70): Supernatural Strength and Two Minor"
    description: "1D4+1 foot-long (0.3 m) spikes on top of the head (mohawk, horn or crown-like), tail spiked at the end (+1D6 damage short, 2D6 long). Supernatural Strength and two Minor abilities of choice."
    super_abilities: { abilities: ["Supernatural Strength"], abilities_starting: 2, abilities_starting_groups: [{ count: 2, tiers: ["minor"] }] }
  - name: "Talus Powers (71-75): Four Minor"
    description: "Small spikes on the tail (end or whole length) and 1D4 spikes on each forearm (+1D6 damage to backhand strikes). Four Minor abilities."
    super_abilities: { abilities_starting: 4, abilities_starting_groups: [{ count: 4, tiers: ["minor"] }] }
  - name: "Talus Powers (71-75): One Major and One Minor"
    description: "Small spikes on the tail (end or whole length) and 1D4 spikes on each forearm (+1D6 damage to backhand strikes). One Major and one Minor ability."
    super_abilities: { abilities_starting: 2, abilities_starting_groups: [{ count: 1, tiers: ["major"] }, { count: 1, tiers: ["minor"] }] }
  - name: "Talus Powers (76-80): Tail Energy Weapon and a Major"
    description: "Ordinary looking or with a spiked tail (short or long, +1D6 damage). Energy Weapon Extensions, but with the tail only, plus one Major ability."
    super_abilities: { abilities: ["Weapon Energy Extensions"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["major"] }] }
  - name: "Talus Powers (76-80): Tail Energy Weapon and Three Minor"
    description: "Ordinary looking or with a spiked tail (short or long, +1D6 damage). Energy Weapon Extensions, but with the tail only, plus three Minor abilities."
    super_abilities: { abilities: ["Weapon Energy Extensions"], abilities_starting: 3, abilities_starting_groups: [{ count: 3, tiers: ["minor"] }] }
  - name: "Talus Powers (81-86): One Major and Two Minor"
    description: "Ordinary features with a normal or spiked tail. One Major ability and two Minor."
    super_abilities: { abilities_starting: 3, abilities_starting_groups: [{ count: 1, tiers: ["major"] }, { count: 2, tiers: ["minor"] }] }
  - name: "Talus Powers (81-86): Five Minor"
    description: "Ordinary features with a normal or spiked tail. Five Minor abilities."
    super_abilities: { abilities_starting: 5, abilities_starting_groups: [{ count: 5, tiers: ["minor"] }] }
  - name: "Talus Powers (81-86): Two Major"
    description: "Ordinary features with a normal or spiked tail. Two Major abilities."
    super_abilities: { abilities_starting: 2, abilities_starting_groups: [{ count: 2, tiers: ["major"] }] }
  - name: "Talus Powers (87-93): One Major and Two Minor"
    description: "Ordinary tail and features, but black or brown patches. One Major ability and two Minor ones."
    super_abilities: { abilities_starting: 3, abilities_starting_groups: [{ count: 1, tiers: ["major"] }, { count: 2, tiers: ["minor"] }] }
  - name: "Talus Powers (94-00): Two Major and One Minor"
    description: "Ordinary tail and features. Two Major abilities and one Minor."
    super_abilities: { abilities_starting: 3, abilities_starting_groups: [{ count: 2, tiers: ["major"] }, { count: 1, tiers: ["minor"] }] }
trackable_resources: []
restrictions:
  - "Alignment: any."
  - "Attacks per melee: standard plus the Talitsu tail attacks. In Heroes Unlimited, 2nd Ed., the average player character starts with two, plus those from hand to hand combat skills and boxing."
  - "Psionics: roughly 5% exhibit Latent Psionics and 0.5% Master Psionics (printed 80). Not the standard Random Psionics odds; the G.M. adjudicates."
  - "Rifts: virtually any O.C.C. Earthlings can take; most are the equivalent of a City Rat or Vagabond/Laborer, the better educated any O.C.C. category. Ordinary freedom fighters may be any Military O.C.C. or Men at Arms. Heroes Unlimited: any occupation; determine education and skills as any human."
  - "Magic: none, and no knowledge of magic or ley lines. In Rifts they can learn magic, become practitioners and use magic items and enchanted weapons."
  - "Cybernetics: Seeronian technology includes advanced cybernetics and bionics (equal to Triax); the average citizen has none except for medical purposes."
  - "Equipment: light body armor (A.R. 15, 120 S.D.C. or 60 M.D.C.); superbeings have a costume and a spare; backpack, satchel or sack, utility belt, rope, flashlight, canteen, binoculars, walkie-talkie or radio helmet, language translator, 1D6 markers or pens, pad of paper, a common weapon or two and personal items."
  - "Money: about the same as human Earthlings."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 78-80 (cache p078-p080, page_offset 0, OCR of a scan, checked against a render). Talus take an O.C.C. (printed 80), so the R.C.C.'s S.D.C. is a racial pool bonus with men_of_arms false, from the Talus of Seeron heading: 4D6+12 plus the Talitsu +4D6, stored together as 8d6+12. Talitsu (printed 78) is granted to every Talus though the book says 82% practise it: its skill equivalents are occ_skills (Body Building is the catalog's Body Building & Weight Lifting; Climbing at the catalog 40 +10), and its bonuses are the class's (+1 tail attack at levels 1, 3, 6, 10 and 14 as attacks 1 and at_level; initiative, automatic dodge, pull punch, disarm). The moves and tail strike damage are prose in the Talitsu ability. Hit Points P.E. +1D6 per level; P.P.E. 3D6. The 37% superbeing chance is a pick group (01-63 none, 64-00 superbeing), the 23% who become Bio-Freaks being their own R.C.C., and the super ability table a second pick group the app cannot tie to the first. Rows printed as an either/or are options sharing a band. Extraordinary Strength is the catalog's Extraordinary Physical Strength; Energy Weapon Extensions is the catalog's Weapon Energy Extensions. Psionics (5% latent, 0.5% master) are prose. Experience table: the Talus column on printed 160."
---

## Lore

The Talus (Homo-Sapiens Talus) are fundamentally human but for a small nose, pronounced cheek bones and a long prehensile tail. Curious, clever and inventive, strong, quick and athletic, they are gifted climbers and acrobats who move along rooftops and bridges as naturally as walking, and most practise the ancient martial art of Talitsu. Like most Seeronians they respect all life and freedom. Since the Tarlok plague a huge number have developed super abilities (60% including Bio-Freaks), and roughly 70% of the super-empowered have some physical deformity, most commonly a spiked tail.

## GM Notes

Enemies: the Tarlok, their minions and other dark forces. The Tarlok mark the Talus as the ideal labor force and recruit them as warrior slaves for law enforcement and the military; they are seriously considering banning Talitsu. Allies of the Seleniak for decades. Ironically, normal or slightly mutated Talus are repulsed and frightened by Bio-Freaks, many of whom were born of Talus parents. NPC average level 1D4+2; leaders and professionals 1D6+5.
