---
id: blhaze
name: Blhaze
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.55-59
category: rcc
tags: [flyer, combat]
attribute_dice: { IQ: "2d6+9", ME: "3d6+8", MA: "3d6+10", PS: "6d6+18", PP: "3d6+8", PE: "3d6+10", PB: "3d6+8", Spd: "4d6+88" }
hit_points_base: "P.E. x3 + 2d6 per level"
sdc_base: "P.E. x4, +20 per level"
mdc_from_hp_sdc: true
psionics_allowed: false
xp_table: [0, 3001, 6001, 10001, 20001, 35001, 50001, 75001, 100001, 150001, 200001, 275001, 350001, 425001, 500001]
super_abilities: { abilities: ["Super-Energy Expulsion", "Bend Light", "Sonic Flight", "Supernatural Strength", "Energy Absorption", "Super Vision: Advanced Sight", "Super Vision: Nightvision", "Super Vision: Ultraviolet & Infrared", "Super Vision: X-Ray"] }
occ_restrictions:
  except: ["group:clergy", "group:men-of-arms", "group:optional", "group:magic", "group:psychic"]
  note: "A unique R.C.C. that does not offer a range of occupations (printed 160): the Blhaze has its R.C.C. skills only. Every O.C.C. group is excluded."
bonuses:
  combat: { attacks_base: 5, initiative: 4, strike: 4, parry: 4, dodge: 5, damage_bonus: 17, disarm: 2, pull_punch: 2, roll: 2 }
  saves: { horror_factor: 3 }
  at_level:
    - { level: 5, combat: { attacks: 1 } }
    - { level: 10, combat: { attacks: 1 } }
    - { level: 15, combat: { attacks: 1 } }
skills:
  occ_skills:
    - { name: "Mathematics: Basic", base: 75, per_level: 5, note: "Basic and Advanced Math (+30%)." }
    - { name: "Mathematics: Advanced", base: 75, per_level: 5, note: "Basic and Advanced Math (+30%)." }
    - { name: "Intelligence", base: 32, per_level: 4 }
    - { name: "Navigation", base: 50, per_level: 5, note: "+10%" }
    - { name: "Navigation: Stellar", base: 50, per_level: 5, note: "Printed as Navigation: Space (+10%)." }
    - { name: "Land Navigation", base: 56, per_level: 4, note: "+20%" }
    - { choose: 1, categories: ["Weapon Proficiencies"], note: "W.P. Ancient: one of choice." }
  occ_related_skills:
    count: 3
    categories:
      - "Communications"
      - "Electrical"
      - "Science"
      - "Technical"
  secondary_skills:
    count: 0
natural_abilities:
  - { name: "Energy Being", description: "No internal organs or skeleton: an energy being inside a containment skin or casing of silicon, 6.5-7 feet (1.95 to 2.1 m) tall and 50-100 pounds (22.6 to 90 kg). Hit Points belong to the energy essence and S.D.C. to the outer skin, which must be depleted first unless an attack bypasses it (some super abilities, psionics and magic go straight to Hit Points). In Rifts the skin's S.D.C. and the essence's Hit Points are both M.D.C., the skin's spent first." }
  - { name: "Supernatural P.S. and P.E.", description: "P.S. and P.E. are supernatural. Running Spd 4D6+88 (about 65 mph/104 km)." }
  - { name: "Flight", description: "All Blhaze fly: Sonic Flight (700 mph/1126 km) in humanoid form; up to the speed of light as an energy being, for a very limited time only." }
  - { name: "Needs", description: "Does not breathe, eat or drink; needs four hours of rest or meditation a day. Impervious to normal heat, fire, cold, disease, gases and fumes. Speaks by manipulating energy and radio waves and understands all spoken languages." }
  - { name: "Minor Shapeshifting", description: "Can open and close openings in the skin: energy streaming from eyes, nose, ears or fingertips, energy hair, or a face that seems to dissolve into radiant energy, which adds one point to the character's Horror/Awe Factor. Can slightly alter the body, but cannot assume the opposite gender or mold the face to look like another person; always appears an attractive humanoid. Can close the eyes and mouth to slits and hide the energy hair at night." }
special_abilities:
  - { name: "Super-Energy Expulsion: Energy and Light", description: "The Major Super Ability, at double the normal range in an atmosphere (1200 ft/365.7 m instead of 600 ft) and five times it in outer space (3000 ft/914 m)." }
  - { name: "Super-Energy Pulse Attack", description: "Special to Blhaze only: a rapid-fire pulse of energy blasts at one target. 6D6+6 (S.D.C. or M.D.) counts as one melee attack; 1D6x10 as two; 2D4x10 as three; 2D6x10 as four. Range 1200 feet (365.7 m); 4000 feet (1219 m) in space." }
  - { name: "Energy Attacks", description: "Instead of five physical attacks (+1 at levels 5, 10, 15, 20 and 25), six energy attacks per melee, +1 at levels 3, 6, 9, 12, 15, 20 and 25. Not added to the sheet." }
  - { name: "Resistant to Energy", description: "Lasers, plasma, ion blasts, particle beams and similar energy do half damage, in the skin and as energy essence. Normal physical attacks (punches, kicks, melee weapons, arrows, bullets, falls, thrown objects) also do half damage to the skin; extraordinary or supernatural P.S., rail guns, powerful explosive force (most full-size missiles), magic and psionics do full damage." }
  - { name: "Control Static Electricity", description: "One of the other super abilities every Blhaze has (printed 57, with Bend Light, Sonic Flight, Supernatural Strength, Energy Absorption and all Super Vision). Granted here as prose." }
  - { name: "Self-Regeneration of Outer Skin", description: "Regenerates the containment skin's S.D.C. at 1D4x10 per melee round, counting as one melee attack. At half S.D.C. or worse the shell looks cracked like an eggshell, energy visible through the holes. At zero S.D.C. damage goes to Hit Points; at zero Hit Points the Blhaze dissipates, which most cannot survive, so most flee to make a new skin first." }
  - { name: "Recreate Outer Casing/Skin", description: "Can recreate a destroyed skin (it cannot be lost or stolen: the Blhaze always senses where it is). Takes 1D4+1 minutes of complete attention, then attacks per melee, speed and energy blast damage are halved for 2D4 minutes. The skin's S.D.C. is P.E. x4 +20 per level." }
  - { name: "Shedding Energy Containment Skin", description: "Can leave the skin for three minutes per level; the empty skin crumbles to stone powder if left unclaimed more than a few hours. In energy form: hovers and flies, energy bolts at 50% greater range, +1 attack per melee and +2 on initiative, slips through small openings like light, and senses the direction of light and traces it to its source (10% +5% per level). Each melee round past the time limit roll: 01-33 keeps control; 34-66 lose 10% of Hit Points, S.D.C. and blast range, -1 to bonuses and attacks, -5% skills; 67-00 lose 25% of Hit Points and S.D.C., -2 to bonuses and attacks, -20% to blast range and damage, flying speed, P.S. and skills. Cumulative; attacks bottom out at one and P.S. at 10. At zero Hit Points and S.D.C. it shrinks to a dim sphere of light and must return to the skin within 1D6 melee rounds or die; below zero it dissipates completely. Its touch in energy form does 1D6 (or 1D6 M.D.)." }
  - { name: "Reforming after Complete Dissipation", description: "2% chance per level, +10% at levels 7, 14 and 21. Takes 6D6 hours; half power (speed, blast damage, range, combat; not skills) for 2D6 days, then recovers one level of power every 48 hours. Reroll M.E. and M.A.; P.S. -1D6 for 2D4x10 years or until the next level; S.D.C. permanently -2D4%." }
  - { name: "Achilles' Heel", description: "Magic spells, magic weapons, creatures of magic, supernatural beings and psionics inflict full damage; so do explosions, extraordinary or supernatural P.S., sonic speed attacks, and tremendous impacts or falls. Cannot have a physical relationship with humans or most mortal humanoids." }
trackable_resources: []
restrictions:
  - "Optional player character: as Mega-Heroes they are incredibly powerful, more suitable as NPCs and villains than player characters (printed 58)."
  - "Alignment: any; scrupulous (34%), principled (29%) and unprincipled (12%) are most common, about 12% anarchist and 13% evil."
  - "Psionics: none. Magic: none. Cybernetics: not possible."
  - "Equipment: a costume, two spares, basic equipment and some personal items; relies on natural powers."
  - "Money: most have little need for wealth and use it to help the less fortunate; some evil rogues amass vast fortunes."
  - "Related skills: 1D4+2 from Communications, Electrical, Science and Technical, no bonuses. Three are stored; roll 1D4-1 more and add them by hand."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 55-59 (cache p055-p059, page_offset 0, OCR of a scan; the heading reads Bihaze in the cache and Blhaze on the page). A unique R.C.C. with no range of occupations (printed 160), so its skin S.D.C. P.E. x4 +20 per level is stored as sdc_base and every O.C.C. group is excluded; Hit Points P.E. x3 +2D6 per level. In Rifts both pools are M.D.C., stored as mdc_from_hp_sdc; the book spends the skin first, which is prose. Attacks: five physical, +1 at levels 5, 10 and 15 (20 and 25 are past the ladder); the six energy attacks are prose. The 1D4+2 related skills are stored as three. Navigation: Space is the catalog's Navigation: Stellar. Super abilities are granted by catalog name: Super-Energy Expulsion for Energy and Light, and all four Super Vision rows for Super Vision (all); Control Static Electricity has no catalog row and is prose. No P.P.E. or Horror Factor is printed. Experience table: the Blhaze Alien column on printed 160, which runs to level 25; levels 16-25 start at 575,001, 650,001, 725,001, 800,001, 875,001, 1,000,001, 1,500,001, 2,000,001, 2,500,001 and 3,000,001."
---

## Lore

Blhaze are alien energy beings and Mega-Heroes whose homeworld, said to be a blazing sun, was obliterated by invaders who could not enslave them; the survivors swore vengeance on all tyrants. Like knights-errant they roam the cosmos to topple those who enslave whole worlds, inspiring and protecting the oppressed rather than striking the heart of a tyranny themselves, since slaves cannot be freed unless they fight for it. Victor and Nebular have adopted Seeron as their cause.

## GM Notes

Allies of good people everywhere; enemies of slavers, dictators, world conquerors, dark gods and powerful supernatural forces. The Tarlok are said to have enlisted an ancient evil Blhaze (12-18th level) against Victor and Nebular. Rifts: known to Cosmo-Knights, Temporal Raiders, dragons, True Atlanteans and Prometheans; foes of the Splugorth, Naruni and Kreeghor; rumored to know where the Cosmic Forge is hidden. None has visited Rifts Earth. NPC average level 1D6+5; ancient ones 2D4+10.
