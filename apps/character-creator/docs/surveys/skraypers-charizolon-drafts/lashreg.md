---
id: lashreg
name: Lashreg
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.43-46
category: rcc
tags: [combat]
men_of_arms: false
attribute_dice: { IQ: "2d6+2", ME: "2d6", MA: "2d4", PS: "4d6+18", PP: "2d6+10", PE: "2d6+8", PB: "2d6", Spd: "6d6+44" }
hit_points_base: "P.E. x2 + 1d6 per level"
mdc_from_hp_sdc: true
ppe_base: "2d6"
horror_factor: 9
psionics_allowed: false
xp_table: [0, 2101, 4201, 8401, 17201, 25401, 35801, 51001, 71201, 96401, 131601, 181801, 232001, 282201, 342401]
bonuses:
  combat: { attacks: 2, initiative: 1, pull_punch: 1, disarm: 2, strike: 1, parry: 1, dodge: 1 }
  pools: { sdc: "1d6x10" }
  saves: { psionics: 1, possession: 2, horror_factor: 10 }
  at_level:
    - { level: 2, combat: { initiative: 1 } }
    - { level: 4, combat: { initiative: 1 } }
    - { level: 6, combat: { initiative: 1 } }
    - { level: 8, combat: { initiative: 1 } }
    - { level: 10, combat: { initiative: 1 } }
    - { level: 12, combat: { initiative: 1 } }
    - { level: 14, combat: { initiative: 1 } }
variants:
  - id: male
    name: "Lashreg (Male)"
  - id: female
    name: "Lashreg (Female)"
    attribute_dice: { IQ: "2d6+7", ME: "3d6", MA: "2d6+1", PS: "3d6+10", PP: "2d6+6", PE: "2d6+4", PB: "2d6+2", Spd: "4d6+44" }
    hit_points_base: "P.E. + 2d6 per level"
natural_abilities:
  - { name: "Vision", description: "Keen color vision, a notch or two better than a human's, plus nightvision 200 feet (61 m)." }
  - { name: "Supernatural Strength", description: "In an S.D.C. setting the Lashreg P.S. counts as Extraordinary; in Rifts and other Mega-Damage settings it is supernatural, and Hit Points and S.D.C. combine into the main body's M.D.C. (a minor M.D.C. creature)." }
  - { name: "Natural Armor", description: "A.R. 12 from rough scales and back plates of tough cartilage that rise in anger and combat; not applicable in Rifts or other Mega-Damage settings." }
  - { name: "Cold Penalties", description: "Slow and sluggish at 50 degrees Fahrenheit or lower: one fewer attack per melee round, speed -20% and every physical attribute -10%. Not applied by the sheet." }
special_abilities:
  - { name: "Natural Attacks", description: "Four attacks per melee plus those from hand to hand (typically Expert). Bite 1D6 (one M.D. in Rifts); head butt 1D6 (half a supernatural punch in M.D.); one-hand claw strike 1D6+2 +P.S. bonus (1D6 M.D. plus supernatural P.S. M.D., and usable as a power punch); two-hand simultaneous claw strike 2D6+4 +P.S. bonus (2D6 M.D. plus a supernatural punch), one attack, but the Lashreg cannot parry or dodge the next attack against it; tail strike 2D6 +P.S. bonus (a supernatural punch in M.D.); +1D6 damage to body block/ram and kicks. Punches and kicks inflict Mega-Damage as supernatural P.S. in Rifts." }
  - { name: "Running Dodge", description: "+3 to dodge when running; fast and low to the ground." }
  - { name: "Paired Weapons", description: "Loves blade weapons, especially Tarlok axes and swords, and fights with a pair; a disarm uses tail, claws or weapon." }
trackable_resources: []
restrictions:
  - "Player character note: ideal for NPC villains. A player Lashreg is likely one of the rare good or selfish ones; those fighting the Tarlok or their own kind are hunted by other Lashreg as insane traitors."
  - "Alignment: any, but most are evil: aberrant 15%, miscreant 30%, diabolic 30%, anarchist 20%, other 5%."
  - "Psionics: none. Magic: none known on Talavera; in Rifts males seldom study it but love magic items and weapons, while females may take to Ley Line Wizardry, Warlock magic and Necromancy."
  - "Cybernetics: newly introduced and appealing; implants and partial to full bionics are open."
  - "Money: hoard what the Tarlok let them keep; free Lashreg are as greedy as humans."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 43-46 (cache p043-p046, page_offset 0, OCR of a scan, checked against renders of printed 45 and 46). The book prints male and female attribute lines and hit points: the parent and the male variant carry the male figures, the female variant restates her dice and hit points. S.D.C. 1D6x10 +2D6 per level of experience is a racial pool bonus of 1d6x10; a pool bonus takes dice only and pools inside at_level are not applied, so the 2D6 per level is added by hand. Attacks: four plus those from hand to hand, stored as attacks 2 on the default two, the Sky Knight reading (~003-class-attacks-are-bonuses.sql). The initiative ladder +1 at levels 1, 2, 4, 6, 8, 10, 12 and 14 is stored as 1 plus at_level. The +3 running dodge and cold penalties are conditional and kept as prose. The Lashreg Warrior O.C.C. printed under this R.C.C. is its own class, lashreg-warrior. Experience table: the Cyden, Klied, Nikari and Lashreg column on printed 160."
---

## Lore

The Lashreg are reptilian humanoids of Talavera, golden-scaled with cartilage armor plates down the neck, back and tail, long arms for a loping run on all fours, and clawed two-fingered hands. They live in large clans led by councils of females, who are the more intelligent sex; females keep harems of husbands and lay clutches of hatchlings. Hot-tempered, vengeful bullies and master swordsmiths, they believe they will inherit the universe. The Tarlok convinced them that the Seleniak and Seeronians were plotting against them, so millions now police Seeron as the Tarlok's favored allies.

## GM Notes

Rifts: another warring barbarian D-Bee race, likely assassins, enforcers, bandits, Pecos Raiders, bounty hunters and mercenaries, at home in hot climates and hostile to humans, whom they liken to the Seeronians.
