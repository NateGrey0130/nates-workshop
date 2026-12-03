---
id: seerman
name: Seerman
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.76-78
category: rcc
tags: []
men_of_arms: false
attribute_dice: { IQ: "3d6", ME: "3d6+6", MA: "3d6", PS: "3d6", PP: "3d6", PE: "3d6", PB: "2d6+4", Spd: "3d6" }
hit_points_base: "P.E. + 1d6 per level"
ppe_base: "2d6"
xp_table: [0, 2001, 4001, 8201, 16401, 24501, 34601, 49701, 69801, 94901, 129001, 179101, 229201, 279301, 329401]
psionics_allowed: false
bonuses:
  pools: { sdc: "3d6+10" }
natural_abilities:
  - { name: "Seerman Physiology", description: "Fundamentally human, with rough, thick, somewhat scaly and less sensitive skin (evolved against the acid rain of the lower hemisphere), protruding elbow bone spines, a bony ridge above and between the eyes, high cheek bones and a bony protrusion from the chin; about 15% of males have a pair of small chin tusks. Can mate and bear offspring with Earth humans and Talus. Average height 6 to 6.5 feet (1.8 to 1.95 m), weight 150-200 pounds; life span about 100 years before the invasion (some reach 140), likely 10-20% shorter since." }
special_abilities:
  - { choose: 1, from: ["Seerman Psionics (01-33): Minor, Healing", "Seerman Psionics (01-33): Minor, Physical", "Seerman Psionics (01-33): Minor, Sensitive", "Seerman Psionics (34-80): Major, Healing", "Seerman Psionics (34-80): Major, Physical", "Seerman Psionics (34-80): Major, Sensitive", "Seerman Psionics (34-80): Major, Two or More Categories", "Seerman Psionics (81-00): Master"], note: "Psionics (printed 77-78): every Seerman has Clairvoyance, Mind Block, Sense Evil and Meditation, then rolls for the level of power and the number of additional powers. Roll or pick. Where a row offers a choice of categories, each choice is its own option under the same band." }
  - name: "Seerman Psionics (01-33): Minor, Healing"
    description: "Minor Psionic: the four basic powers plus a total of three more from the Healing category. I.S.P. M.E. +2D6, +1D6 per level."
    psionics: { type: "minor", isp_base: "M.E. + 2d6, +1d6 per level", powers: ["Clairvoyance", "Mind Block", "Sense Evil", "Meditation"], powers_starting: 3, categories_allowed: ["Healing"] }
  - name: "Seerman Psionics (01-33): Minor, Physical"
    description: "Minor Psionic: the four basic powers plus a total of three more from the Physical category. I.S.P. M.E. +2D6, +1D6 per level."
    psionics: { type: "minor", isp_base: "M.E. + 2d6, +1d6 per level", powers: ["Clairvoyance", "Mind Block", "Sense Evil", "Meditation"], powers_starting: 3, categories_allowed: ["Physical"] }
  - name: "Seerman Psionics (01-33): Minor, Sensitive"
    description: "Minor Psionic: the four basic powers plus a total of three more from the Sensitive category. I.S.P. M.E. +2D6, +1D6 per level."
    psionics: { type: "minor", isp_base: "M.E. + 2d6, +1d6 per level", powers: ["Clairvoyance", "Mind Block", "Sense Evil", "Meditation"], powers_starting: 3, categories_allowed: ["Sensitive"] }
  - name: "Seerman Psionics (34-80): Major, Healing"
    description: "Major (Latent) Psionic: the four basic powers plus eight from the Healing category alone. I.S.P. M.E. x2 +1D4x10, +1D6+1 per level."
    psionics: { type: "major", isp_base: "M.E. x2 + 1d4x10, +1d6+1 per level", powers: ["Clairvoyance", "Mind Block", "Sense Evil", "Meditation"], powers_starting: 8, categories_allowed: ["Healing"] }
  - name: "Seerman Psionics (34-80): Major, Physical"
    description: "Major (Latent) Psionic: the four basic powers plus eight from the Physical category alone. I.S.P. M.E. x2 +1D4x10, +1D6+1 per level."
    psionics: { type: "major", isp_base: "M.E. x2 + 1d4x10, +1d6+1 per level", powers: ["Clairvoyance", "Mind Block", "Sense Evil", "Meditation"], powers_starting: 8, categories_allowed: ["Physical"] }
  - name: "Seerman Psionics (34-80): Major, Sensitive"
    description: "Major (Latent) Psionic: the four basic powers plus eight from the Sensitive category alone. I.S.P. M.E. x2 +1D4x10, +1D6+1 per level."
    psionics: { type: "major", isp_base: "M.E. x2 + 1d4x10, +1d6+1 per level", powers: ["Clairvoyance", "Mind Block", "Sense Evil", "Meditation"], powers_starting: 8, categories_allowed: ["Sensitive"] }
  - name: "Seerman Psionics (34-80): Major, Two or More Categories"
    description: "Major (Latent) Psionic: the four basic powers plus a total of six when the picks span two or more of Healing, Physical and Sensitive. I.S.P. M.E. x2 +1D4x10, +1D6+1 per level."
    psionics: { type: "major", isp_base: "M.E. x2 + 1d4x10, +1d6+1 per level", powers: ["Clairvoyance", "Mind Block", "Sense Evil", "Meditation"], powers_starting: 6, categories_allowed: ["Healing", "Physical", "Sensitive"] }
  - name: "Seerman Psionics (81-00): Master"
    description: "Natural (Master) Psionic: the four basic powers, and the character is a standard Mind Melter or other Master Psychic, so takes one of the Psychic O.C.C.s of Rifts World Book 12: Psyscape (some are open to Major psychics too) and its powers; a new first-level character may instead become a Mystic, with both magic and psionics. Psyscape powers are available for selection. Rifts I.S.P. M.E. +3D6x10, +10 per level."
    psionics: { type: "master", isp_base: "M.E. + 3d6x10, +10 per level", powers: ["Clairvoyance", "Mind Block", "Sense Evil", "Meditation"] }
  - { choose: 1, from: ["Seerman Super Abilities (01-95): None", "Seerman Super Abilities (96-00): Superbeing"], note: "Seerman Super Abilities (printed 77): Seermans resist the Tarlok plague's mutation; only about 10% have super abilities, and half of those are Bio-Freaks (an R.C.C. of their own), so about 5% of Seermans are superbeings. Roll or pick." }
  - name: "Seerman Super Abilities (01-95): None"
    description: "No super abilities. Skip the Seerman Super Ability Table pick below; the app cannot tie it to this result, so leave it to the G.M. or remove those powers by hand."
  - name: "Seerman Super Abilities (96-00): Superbeing"
    description: "A Seerman superbeing keeps only the four basic psionic powers plus two lesser powers of choice, is a Minor Psychic whatever the psionics roll above, and has minimal I.S.P. (M.E. +1D6 per level). The app cannot replace the psionics pick for this result: set it to a Minor option and trim the powers by hand. Then take one result from the Seerman Super Ability Table below."
  - { choose: 1, from: ["Seerman Super Ability Table (01-30): Four Minor", "Seerman Super Ability Table (31-60): One Major and Two Minor", "Seerman Super Ability Table (61-90): Two Major", "Seerman Super Ability Table (91-00): Two Major and One Minor"], note: "Seerman super abilities (printed 77), for a Superbeing only: roll or pick. The selection is limited to the listed powers. Minor: Extraordinary M.A., Extraordinary M.E., Healing Factor, Heightened Senses (any), Mental Stun, Nightstalking, Radar, Super Vision (any). Major: Control Others or any Control power, Adapt to Environment, Bio-Ghost, Cloaking, Disruptive Touch, Divine Aura, Holographic Memory Projection, Karmic Power, Mimic, Negate Super Abilities, Transferal/Possession. Adapt to Environment, Bio-Ghost and Holographic Memory Projection have no catalog row: take one by hand in place of a listed Major pick." }
  - name: "Seerman Super Ability Table (01-30): Four Minor"
    description: "Four Minor super abilities from the Seerman list, plus one additional lesser psionic power of choice (record the psionic power by hand)."
    super_abilities: { abilities_starting: 4, abilities_starting_groups: [{ count: 4, from: ["Extraordinary Mental Affinity", "Extraordinary Mental Endurance", "Healing Factor", "Heightened Sense of Hearing", "Heightened Sense of Smell", "Heightened Sense of Taste", "Heightened Sense of Touch", "Mental Stun", "Nightstalking", "Radar", "Super Vision: Advanced Sight", "Super Vision: Nightvision", "Super Vision: Ultraviolet & Infrared", "Super Vision: X-Ray"] }] }
  - name: "Seerman Super Ability Table (31-60): One Major and Two Minor"
    description: "One Major and two Minor super abilities from the Seerman lists."
    super_abilities: { abilities_starting: 3, abilities_starting_groups: [{ count: 1, from: ["Control Others", "Control Elemental Force: Air", "Control Elemental Force: Earth", "Control Elemental Force: Fire", "Control Elemental Force: Water", "Darkness Control", "Plant Control", "Cloaking", "Disruptive Touch", "Divine Aura", "Karmic Power", "Mimic", "Negate Super Abilities", "Transferal/Possession"] }, { count: 2, from: ["Extraordinary Mental Affinity", "Extraordinary Mental Endurance", "Healing Factor", "Heightened Sense of Hearing", "Heightened Sense of Smell", "Heightened Sense of Taste", "Heightened Sense of Touch", "Mental Stun", "Nightstalking", "Radar", "Super Vision: Advanced Sight", "Super Vision: Nightvision", "Super Vision: Ultraviolet & Infrared", "Super Vision: X-Ray"] }] }
  - name: "Seerman Super Ability Table (61-90): Two Major"
    description: "Two Major super abilities from the Seerman list."
    super_abilities: { abilities_starting: 2, abilities_starting_groups: [{ count: 2, from: ["Control Others", "Control Elemental Force: Air", "Control Elemental Force: Earth", "Control Elemental Force: Fire", "Control Elemental Force: Water", "Darkness Control", "Plant Control", "Cloaking", "Disruptive Touch", "Divine Aura", "Karmic Power", "Mimic", "Negate Super Abilities", "Transferal/Possession"] }] }
  - name: "Seerman Super Ability Table (91-00): Two Major and One Minor"
    description: "Two Major and one Minor super ability from the Seerman lists."
    super_abilities: { abilities_starting: 3, abilities_starting_groups: [{ count: 2, from: ["Control Others", "Control Elemental Force: Air", "Control Elemental Force: Earth", "Control Elemental Force: Fire", "Control Elemental Force: Water", "Darkness Control", "Plant Control", "Cloaking", "Disruptive Touch", "Divine Aura", "Karmic Power", "Mimic", "Negate Super Abilities", "Transferal/Possession"] }, { count: 1, from: ["Extraordinary Mental Affinity", "Extraordinary Mental Endurance", "Healing Factor", "Heightened Sense of Hearing", "Heightened Sense of Smell", "Heightened Sense of Taste", "Heightened Sense of Touch", "Mental Stun", "Nightstalking", "Radar", "Super Vision: Advanced Sight", "Super Vision: Nightvision", "Super Vision: Ultraviolet & Infrared", "Super Vision: X-Ray"] }] }
trackable_resources: []
restrictions:
  - "Alignment: any."
  - "Attacks per melee: standard. In Heroes Unlimited, 2nd Ed., the average player character starts with two, plus those from hand to hand combat skills and boxing."
  - "Rifts: a Seerman with Minor or Major psionics can take virtually any O.C.C. Earthlings can; most are the equivalent of a City Rat or Vagabond/Laborer, the better educated Military, Operator, Rogue Scholar, Rogue Scientist or any applicable psychic O.C.C. (Coalition War Campaign, Psyscape). Many are Mind Melters. Heroes Unlimited: any occupation; determine education and skills as any human."
  - "Magic: none, and no knowledge of magic or ley lines. In Rifts they may learn about magic but cannot become practitioners other than the Mystic; they may use magic items and enchanted weapons."
  - "Cybernetics: avoided; implants halve psionic range, duration and damage, and partial or full reconstruction destroys psionics."
  - "Equipment: light body armor (A.R. 15, 120 S.D.C. or 60 M.D.C.); superbeings have a costume and a spare; backpack, satchel or sack, utility belt, rope, flashlight, canteen, binoculars, walkie-talkie or radio helmet, language translator, 1D4 markers or pens, pad of paper, a common weapon or two and personal items."
  - "Money: about the same as Earth humans."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 76-78 (cache p076-p078, page_offset 0, OCR of a scan, checked against a render). Seermans take an O.C.C. (printed 77), so the R.C.C. has no skills and its S.D.C. 3D6+10 is a racial pool bonus with men_of_arms false, from the Seerman heading. Hit Points P.E. +1D6 per level; P.P.E. 2D6. Attacks: standard, nothing stored. Psionics: psionics_allowed false and a pick group on the book's own roll (01-33 minor, 34-80 major, 81-00 master), each option granting the four basic powers; the one-category and several-category choices are options sharing a band. Printed 77 gives the H.U. 2 version and printed 78 the Rifts version: the picks follow printed 78 (three from one lesser category; eight from one or six across several); minor and major I.S.P. are the H.U. 2 figures printed 77-78 because the Rifts entry says only Standard, and master I.S.P. is the Rifts figure printed 78. A master's powers come from its Psyscape O.C.C., so the master option grants the four basic powers only. Super abilities: about 10% have them and half of those are Bio-Freaks, read as 5% superbeings (01-95 none, 96-00 superbeing); the superbeing's reduction to a Minor Psychic with M.E. +1D6 per level I.S.P. is prose, as the app cannot override the psionics pick. Any Control power is read as Control Others, the four Control Elemental Force rows, Darkness Control and Plant Control; Heightened Senses (any) and Super Vision (any) are the four Revised Heroes Unlimited rows each, as for seeron-human. Adapt to Environment, Bio-Ghost and Holographic Memory Projection have no catalog row and are named in the group note. The extra lesser psionic power of the 01-30 row is prose. Experience table: the Seerman column on printed 160."
---

## Lore

The Seermans (Homo-Sapiens Olecrus) are another race apparently indigenous to Seeron: fundamentally human, but evolved slightly differently, with rough skin, bony ridges and elbow spines. Their most impressive trait is that virtually all are Latent or Major psychics, about 20% Masters. Before the Tarlok plague 5% were Masters, 55% Minor and 40% Major psychics. They resist the plague's mutations better than humans or Talus, and those with super abilities often have larger, more pronounced bony spurs.

## GM Notes

Enemies: the Tarlok, their minions and other dark forces. No racial prejudice among the three original Seeronian races (humans, Seermans, Talus); Bio-Freaks are generally second-class citizens, but Seermans, sensitive to their feelings through psionics, are the least prejudiced against them. The Tarlok are suspicious of all people with dangerous gifts, especially Master Psychics, who are targeted for abuse, recruited into Control and the Military, and made to register with the BCR. NPC average level 1D4+2; leaders and professionals 1D6+5.
