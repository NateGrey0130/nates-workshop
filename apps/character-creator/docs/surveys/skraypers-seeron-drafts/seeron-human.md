---
id: seeron-human
name: Seeronian Human
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.75-76
category: rcc
tags: []
men_of_arms: false
attribute_dice: { IQ: "3d6", ME: "3d6", MA: "3d6", PS: "3d6", PP: "3d6", PE: "3d6", PB: "3d6", Spd: "3d6" }
hit_points_base: "P.E. + 1d6 per level"
ppe_base: "3d6"
xp_table: [0, 2001, 4001, 8201, 16401, 24501, 34601, 49701, 69801, 94901, 129001, 179101, 229201, 279301, 329401]
bonuses:
  pools: { sdc: "2d6+10" }
natural_abilities:
  - { name: "Human", description: "Identical to Earth humans in appearance, but the Tarlok plague changed their genetic structure in subtle yet dramatic ways; they may be an entirely new breed of human. Average height six feet (1.8 m), weight 158 pounds; life span about 100 years before the invasion (some reach 140), likely 10-20% shorter since." }
special_abilities:
  - { choose: 1, from: ["Tarlok Plague (01-72): No Super Abilities", "Tarlok Plague (73-00): Superbeing"], note: "Human Super Abilities (printed 75): none before the Tarlok plague; now approximately 28% of all humans are superbeings with one or more super abilities (and about 12% became Bio-Freaks, an R.C.C. of their own). Roll or pick." }
  - name: "Tarlok Plague (01-72): No Super Abilities"
    description: "An ordinary human, a norm. Skip the Seeronian Powers pick below; the app cannot tie it to this result, so leave it to the G.M. or remove the powers by hand."
  - name: "Tarlok Plague (73-00): Superbeing"
    description: "Mutated by the Tarlok plague. Take one result from Seeronian Powers below (pick one or roll), or with the G.M.'s leave use the tables in Heroes Unlimited, 2nd Edition."
  - { choose: 1, from: ["Seeronian Powers (01-07): Intangibility and a Minor", "Seeronian Powers (01-07): Alter Physical Structure (Energy Form)", "Seeronian Powers (08-14): Manipulate Kinetic Energy and a Major", "Seeronian Powers (15-21): Energy Expulsion, Wingless Flight and a Major", "Seeronian Powers (22-29): Super-Energy Expulsion, Wingless Flight and a Major", "Seeronian Powers (22-29): Super-Energy Expulsion, Wingless Flight and Two Minor", "Seeronian Powers (30-37): Energy Resistance, Wingless Flight and Two Energy Expulsions", "Seeronian Powers (38-44): Energy Absorption and a Major", "Seeronian Powers (38-44): Energy Absorption and Three Minor", "Seeronian Powers (45-51): Power Channeling and Two Minor", "Seeronian Powers (45-51): Power Channeling and a Major", "Seeronian Powers (52-58): Weapon Energy Extensions and a Major", "Seeronian Powers (52-58): Weapon Energy Extensions and Two Minor", "Seeronian Powers (59-65): Invulnerability and Two Minor", "Seeronian Powers (59-65): Invulnerability and a Major", "Seeronian Powers (66-72): Supernatural Strength and Two Minor", "Seeronian Powers (66-72): Supernatural Strength and a Major", "Seeronian Powers (73-79): Healing Factor and All Heightened Senses", "Seeronian Powers (73-79): All Super Visions", "Seeronian Powers (80-86): Extraordinary Speed and a Major", "Seeronian Powers (80-86): Extraordinary Speed and Two Minor", "Seeronian Powers (87-93): One Major and Two Minor", "Seeronian Powers (94-00): Two Major and One Minor"], note: "Determining the Super Abilities of Seeronian Humans (printed 75-76), for a Superbeing only: pick one or roll. Where a row offers an either/or, both halves are listed under the same band." }
  - name: "Seeronian Powers (01-07): Intangibility and a Minor"
    description: "Intangibility and one Minor ability of choice."
    super_abilities: { abilities: ["Intangibility"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["minor"] }] }
  - name: "Seeronian Powers (01-07): Alter Physical Structure (Energy Form)"
    description: "Alter Physical Structure, limited to energy forms only. Offered here as the Electricity, Energy, Fire and Light forms."
    super_abilities: { abilities_starting: 1, abilities_starting_groups: [{ count: 1, from: ["Alter Physical Structure: Electricity", "Alter Physical Structure: Energy", "Alter Physical Structure: Fire", "Alter Physical Structure: Light"] }] }
  - name: "Seeronian Powers (08-14): Manipulate Kinetic Energy and a Major"
    description: "Manipulate Kinetic Energy plus any one Major super ability of choice."
    super_abilities: { abilities: ["Manipulate Kinetic Energy"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["major"] }] }
  - name: "Seeronian Powers (15-21): Energy Expulsion, Wingless Flight and a Major"
    description: "Energy Expulsion (pick any one), plus Wingless Flight and one Major ability of choice."
    super_abilities: { abilities: ["Flight: Wingless"], abilities_starting: 2, abilities_starting_groups: [{ count: 1, from: ["Energy Expulsion: Electrical Field", "Energy Expulsion: Electricity", "Energy Expulsion: Energy", "Energy Expulsion: Fire", "Energy Expulsion: Light"] }, { count: 1, tiers: ["major"] }] }
  - name: "Seeronian Powers (22-29): Super-Energy Expulsion, Wingless Flight and a Major"
    description: "Energy Expulsion Super (any) and Wingless Flight, plus one Major ability."
    super_abilities: { abilities: ["Super-Energy Expulsion", "Flight: Wingless"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["major"] }] }
  - name: "Seeronian Powers (22-29): Super-Energy Expulsion, Wingless Flight and Two Minor"
    description: "Energy Expulsion Super (any) and Wingless Flight, plus two Minor abilities."
    super_abilities: { abilities: ["Super-Energy Expulsion", "Flight: Wingless"], abilities_starting: 2, abilities_starting_groups: [{ count: 2, tiers: ["minor"] }] }
  - name: "Seeronian Powers (30-37): Energy Resistance, Wingless Flight and Two Energy Expulsions"
    description: "Energy Resistance, Wingless Flight and any two Energy Expulsion powers of choice (can include Power Channeling)."
    super_abilities: { abilities: ["Energy Resistance", "Flight: Wingless"], abilities_starting: 2, abilities_starting_groups: [{ count: 2, from: ["Energy Expulsion: Electrical Field", "Energy Expulsion: Electricity", "Energy Expulsion: Energy", "Energy Expulsion: Fire", "Energy Expulsion: Light", "Power Channeling"] }] }
  - name: "Seeronian Powers (38-44): Energy Absorption and a Major"
    description: "Energy Absorption (Major) plus any one Major ability of choice."
    super_abilities: { abilities: ["Energy Absorption"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["major"] }] }
  - name: "Seeronian Powers (38-44): Energy Absorption and Three Minor"
    description: "Energy Absorption (Major) plus three Minor abilities of choice."
    super_abilities: { abilities: ["Energy Absorption"], abilities_starting: 3, abilities_starting_groups: [{ count: 3, tiers: ["minor"] }] }
  - name: "Seeronian Powers (45-51): Power Channeling and Two Minor"
    description: "Power Channeling, plus any two Minor abilities."
    super_abilities: { abilities: ["Power Channeling"], abilities_starting: 2, abilities_starting_groups: [{ count: 2, tiers: ["minor"] }] }
  - name: "Seeronian Powers (45-51): Power Channeling and a Major"
    description: "Power Channeling, plus one Major ability."
    super_abilities: { abilities: ["Power Channeling"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["major"] }] }
  - name: "Seeronian Powers (52-58): Weapon Energy Extensions and a Major"
    description: "One Major ability plus Energy Weapon Extensions, a new Major power printed 76: a simple weapon (sword, sickle, axe, trident) formed of energy from the hands, like a Psi-Sword but a different and very powerful manifestation; each creation counts as one melee action, one per hand. Range self; damage 6D6 +2 per level; duration five minutes per level, can vanish at will; length six inches (0.15 m) per level; +1 on initiative, +1 to strike and parry."
    super_abilities: { abilities: ["Weapon Energy Extensions"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["major"] }] }
  - name: "Seeronian Powers (52-58): Weapon Energy Extensions and Two Minor"
    description: "Two Minor abilities plus Energy Weapon Extensions, a new Major power printed 76: a simple weapon (sword, sickle, axe, trident) formed of energy from the hands, like a Psi-Sword but a different and very powerful manifestation; each creation counts as one melee action, one per hand. Range self; damage 6D6 +2 per level; duration five minutes per level, can vanish at will; length six inches (0.15 m) per level; +1 on initiative, +1 to strike and parry."
    super_abilities: { abilities: ["Weapon Energy Extensions"], abilities_starting: 2, abilities_starting_groups: [{ count: 2, tiers: ["minor"] }] }
  - name: "Seeronian Powers (59-65): Invulnerability and Two Minor"
    description: "Invulnerability and two Minor abilities of choice."
    super_abilities: { abilities: ["Invulnerability"], abilities_starting: 2, abilities_starting_groups: [{ count: 2, tiers: ["minor"] }] }
  - name: "Seeronian Powers (59-65): Invulnerability and a Major"
    description: "Invulnerability and one Major ability of choice."
    super_abilities: { abilities: ["Invulnerability"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["major"] }] }
  - name: "Seeronian Powers (66-72): Supernatural Strength and Two Minor"
    description: "Supernatural Strength plus two Minor abilities of choice."
    super_abilities: { abilities: ["Supernatural Strength"], abilities_starting: 2, abilities_starting_groups: [{ count: 2, tiers: ["minor"] }] }
  - name: "Seeronian Powers (66-72): Supernatural Strength and a Major"
    description: "Supernatural Strength plus one Major ability of choice."
    super_abilities: { abilities: ["Supernatural Strength"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["major"] }] }
  - name: "Seeronian Powers (73-79): Healing Factor and All Heightened Senses"
    description: "Healing Factor and all Heightened Senses: the four Heightened Sense rows of Revised Heroes Unlimited."
    super_abilities: { abilities: ["Healing Factor", "Heightened Sense of Hearing", "Heightened Sense of Smell", "Heightened Sense of Taste", "Heightened Sense of Touch"] }
  - name: "Seeronian Powers (73-79): All Super Visions"
    description: "All super visions, the other half of the 73-79 row."
    super_abilities: { abilities: ["Super Vision: Advanced Sight", "Super Vision: Nightvision", "Super Vision: Ultraviolet & Infrared", "Super Vision: X-Ray"] }
  - name: "Seeronian Powers (80-86): Extraordinary Speed and a Major"
    description: "Extraordinary Speed and one Major ability."
    super_abilities: { abilities: ["Extraordinary Speed"], abilities_starting: 1, abilities_starting_groups: [{ count: 1, tiers: ["major"] }] }
  - name: "Seeronian Powers (80-86): Extraordinary Speed and Two Minor"
    description: "Extraordinary Speed and two Minor abilities."
    super_abilities: { abilities: ["Extraordinary Speed"], abilities_starting: 2, abilities_starting_groups: [{ count: 2, tiers: ["minor"] }] }
  - name: "Seeronian Powers (87-93): One Major and Two Minor"
    description: "Choice of one Major ability and two Minor ones."
    super_abilities: { abilities_starting: 3, abilities_starting_groups: [{ count: 1, tiers: ["major"] }, { count: 2, tiers: ["minor"] }] }
  - name: "Seeronian Powers (94-00): Two Major and One Minor"
    description: "Choice of two Major abilities and one Minor."
    super_abilities: { abilities_starting: 3, abilities_starting_groups: [{ count: 2, tiers: ["major"] }, { count: 1, tiers: ["minor"] }] }
trackable_resources: []
restrictions:
  - "Alignment: any."
  - "Attacks per melee: standard. In Heroes Unlimited, 2nd Ed., the average player character starts with two, plus those from hand to hand combat skills and boxing."
  - "Psionics: roughly 7% exhibit Latent Psionics and 0.5% Master Psionics (printed 76). Not the standard Random Psionics odds; the G.M. adjudicates."
  - "Rifts: virtually any O.C.C. Earthlings can take. The two most recent generations are typically the equivalent of a City Rat or Vagabond/Laborer; the better educated may be Military Grunt/Soldier, Police, Headhunter, Operator, Rogue Scholar or Rogue Scientist; occasionally a cyborg, Mind Melter or other Psyscape psychic. Ordinary freedom fighters may be any Military O.C.C. or Man at Arms. Heroes Unlimited: any occupation; determine education and skills as any human."
  - "Magic: none, and no knowledge of magic or ley lines. In Rifts they can learn magic, become practitioners and use magic items and enchanted weapons."
  - "Cybernetics: Seeronian technology includes advanced cybernetics and bionics (equal to Triax); the average citizen has none except for medical purposes."
  - "Equipment: light body armor (A.R. 15, 120 S.D.C. or 60 M.D.C.); superbeings have a costume and a spare; backpack, satchel or sack, utility belt, rope, flashlight, canteen, binoculars, walkie-talkie or radio helmet, language translator, 1D4 markers or pens, pad of paper, a common weapon or two and personal items."
  - "Money: about the same as human Earthlings."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 75-76 (cache p075-p076, page_offset 0, OCR of a scan, checked against a render). Humans of Seeron take an O.C.C. (printed 76), so the R.C.C. has no skills and its S.D.C. 2D6+10 is a racial pool bonus with men_of_arms false, from the Humans of Seeron heading. Hit Points P.E. +1D6 per level; P.P.E. 3D6. Attacks: standard, nothing stored. The 28% superbeing chance is a pick group (01-72 none, 73-00 superbeing) and the super ability table a second pick group; the app cannot tie the second to the first, so an ordinary human is told to skip it. Rows printed as an either/or are two options sharing a band. Energy Expulsion (pick any one) and Heightened Senses (all) are the Revised Heroes Unlimited rows the book was written against; Alter Physical Structure limited to energy forms is the Electricity, Energy, Fire and Light rows; Energy Weapon Extensions is the catalog's Weapon Energy Extensions, its printed stats kept in the option text. Psionics (7% latent, 0.5% master) are prose. Experience table: the Seeron human column on printed 160."
---

## Lore

The humans of Seeron are Homo-Sapiens Sapiens, presumably native to Seeron (True Atlanteans believe them one of the lost clans of Atlantis). Before the Tarlok they had made great strides in medicine and education; since the invasion most young Seeronians get no further than high school, and the Tarlok plague turned about a quarter of them into superbeings, most with energy-related powers. Superhumans and norms alike still look human.

## GM Notes

Enemies: the Tarlok, their minions and other dark forces. Allies of the Seleniak for decades; many have a soft spot for the Shrilt and other escaped slaves; any enemy of the Tarlok is a potential friend, though norms fear and avoid Bio-Freaks. The Tarlok target anyone with dangerous gifts for registration, brainwashing, work or extermination; slaves are the majority. NPC average level 1D4+2; leaders and professionals 1D6+5.
