---
id: rifts-wild-vampire
name: Wild Vampire
system: rifts
source_book: Rifts World Book 1: Vampire Kingdoms p.15-19
category: rcc
tags: [supernatural, shapeshifter, high-power, evil]
attribute_dice:
  IQ: "2d6+1"
  ME: "3d6+4"
  MA: "2d6+2"
  PS: "3d6+14"
  PP: "3d6+8"
  PE: "1d6+16"
  PB: "1d6+2"
  Spd: "5d6+10"
hit_points_base: "2d4x10"
sdc_base: 0
ppe_base: "6d6"
horror_factor: 12
xp_table: [0, 5001, 10001, 20001, 40001, 80001, 120001, 160001, 200001, 250001, 300001, 400001, 500001, 600001, 1000001]
psionics:
  type: "minor"
  isp_base: "1d6x10"
  powers: ["Death Trance", "Presence Sense", "Alter Aura", "Sense Evil", "Empathy", "Deaden Pain", "Mind Block", "Induce Sleep", "Hypnotic Suggestion", "Super-Hypnotic Suggestion"]
  powers_starting: 0
skills:
  occ_skills:
    - { choose: 2, categories: ["Weapon Proficiencies"], per_level: 0, note: "Two ancient W.P.s kept from the vampire's former life. Frozen at second level proficiency; no skill bonuses apply." }
    - { choose: 1, categories: ["Weapon Proficiencies"], per_level: 0, note: "One modern W.P. kept from the vampire's former life. Frozen at second level proficiency." }
    - { choose: 1, categories: ["Pilot"], per_level: 0, note: "One common piloting skill. Frozen at second level proficiency; no skill bonuses apply." }
    - { choose: 3, categories: [{ name: "Technical", only_prefix: ["Language:"] }, { name: "Communications", only_prefix: ["Language:"] }], per_level: 0, note: "Three languages, not literacy. Frozen at second level proficiency; no skill bonuses apply." }
  secondary_skills:
    count: 0
    note: "New skills for player characters: one new secondary skill at levels two, four, six, eight, eleven and fourteen, from Communication, Domestic, Piloting, Technical, Rogue, Wilderness and Weapon Proficiencies. They start at first level proficiency and do not increase."
    categories:
      - "Communications"
      - "Domestic"
      - "Pilot"
      - "Technical"
      - "Rogue"
      - "Wilderness"
      - "Weapon Proficiencies"
    schedule: [{ level: 2, count: 1 }, { level: 4, count: 1 }, { level: 6, count: 1 }, { level: 8, count: 1 }, { level: 11, count: 1 }, { level: 14, count: 1 }]
bonuses:
  combat: { attacks_base: 5, initiative: 2 }
  saves: { horror_factor: 2, mind_control: 1 }
  at_level:
    - { level: 10, combat: { initiative: 1, strike: 1, parry: 1 } }
special_abilities:
  - name: "Psionic Attacks in Combat"
    description: "Five hand to hand attacks per melee, or as many as two psionic attacks combined with physical ones: two by psionics plus one hand to hand attack. Each psionic attack counts roughly as two hand to hand attacks."
natural_abilities:
  - name: "Supernatural Strength and Combat Damage"
    description: "Killing bite 2D6 M.D.; restrained punch 4D6 S.D.C. plus the P.S. damage bonus; full strength punch 1D6 M.D.; power punch 3D6 M.D., counting as two attacks. Against another vampire every blow goes direct to hit points, P.S. bonus included: bite 2D6, restrained punch 1D4, full strength punch 1D6, power punch 3D6 (two attacks)."
  - name: "Impervious to Sleep and Paralysis"
    description: "Impervious to every form of psionic and magic sleep and paralysis."
  - name: "Vampire Psionics"
    description: "A minor psionic: needs 12 or higher to save vs psionic attack. The wild vampire has the least I.S.P. of its kind but the same ten powers, each equal to a fourth level psionic: Death Trance, Alter Aura (Self), Empathy, Mind Block, Hypnotic Suggestion, Presence Sense, Sense Evil, Deaden Pain, Induce Sleep and Super-Hypnotic Suggestion. They cost I.S.P.; none can be used in mist form, all can in animal form."
  - name: "Super-Hypnotic Suggestion"
    description: "New, and exclusive to vampires. Range line of sight, meeting the victim's eyes (the vampire's eyes glow red or yellow). Lasts five minutes per level, or until the vampire dies or lets the victim go. 20 I.S.P. per try, successful or not; standard save. A robot pilot watching through a TV monitor is not affected, but power armor and body armor give no protection. The victim falls into a light trance and obeys any command that is not morally out of character or repugnant; an order to kill a friend breaks it at once."
  - name: "Mind Control: Vampire over Vampire"
    description: "Natural and automatic, costing no I.S.P. Recognizes vampires of its own family and whether each is a master, secondary or wild vampire; those of another intelligence are known as rivals. A wild vampire can dominate only other wild vampires. It is always submissive to a master and usually to a secondary vampire, grumbling. A failed save against a superior leaves it subservient for at least 2D6 hours. Its penalties to resist: -10 vs any vampire intelligence, -8 vs a master of its own essence, -4 vs a master of another, -6 vs its secondary creator or lord, -4 vs any secondary vampire of its essence, -1 vs a secondary vampire of another, 0 vs a fellow wild vampire. The M.E. bonus to save vs psionics counts only against non-vampires and vampires of another family."
  - name: "Metamorphosis"
    description: "Becomes a large bat, a wolf or mist in about seven seconds (two melee attacks/actions). Keeps intelligence, identity and invulnerability, but cannot speak or perform skills. Clothing, jewelry, pocket money and light weapons vanish and return with the human shape; body armor, rifles, rail guns, backpacks and anything not its own fall to the ground. BAT: flies at Speed 50 (35 mph/56 km); sonar sees the invisible and flies in total darkness at full speed; ultrasonic hearing but cannot follow speech; thermo-imaging to 10 ft (3 m); +2 strike, +3 parry and dodge, +8 dodge in flight, +5% prowl; half the normal attacks, bite 2D6 S.D.C., claws 1D6 S.D.C. plus P.S. bonus; can make the slow kill bite. WOLF: runs at Speed 58 (40 mph/64 km); track by scent 70%; leaps 20 ft (6 m) across and 6 ft (1.8 m) high; +2 strike, +1 parry, +4 dodge, +1 initiative, +15% prowl; one more attack than in human form, bite 5D6 S.D.C. (no P.S. bonus). MIST: Speed 11 (7.5 mph/12 km); impervious to all physical attacks, wood, silver, fire and most magic, but still harmed by water and elemental magic; passes under doors and through cracks and keyholes; no attacks and no psionics; +10% prowl."
  - name: "Summoning"
    description: "Vermin: up to 100 rats or mice per level (Horror Factor 9; roll 1D6+1 per melee for their bites on unprotected victims), or up to 500 flies, gnats or cockroaches per level (Horror Factor 6 for flies and gnats, 9 for roaches; they blind optics and drown out enhanced hearing). Those caught in a horde lose one melee attack and are -4 initiative, -1 strike, -2 parry and dodge, with vision cut by 75%. Canines: up to six wolves or dogs per level (Horror Factor 8; two or three attacks each, 1D6 S.D.C./H.P.). Fog, from 7th level: a mile (1.6 km) of fog the vampire can steer, clear sight only to four feet (1.2 m) and shapes for 10 ft (3 m) more. Each lasts 20 minutes per level."
  - name: "Limited Invulnerability and Super Regeneration"
    description: "Energy blasts, electricity, explosives, bullets, steel blades, acid, radiation, disease, drugs, poison, gas, fire and cold do no damage; a rail gun, an explosion or a robot's power punch still knocks it down (loses one melee attack). Regenerates 2D6 hit points per melee; an arm regrows in 45 minutes, a leg in 60, a head in 4 hours, the whole body overnight. Fights on to -20 hit points; at -21 it drops into a death-like regenerative stasis and recovers unless properly destroyed (see To Kill a Vampire, printed 26)."
  - name: "Natural Vampire Abilities"
    description: "Nightvision 1600 ft (488 m). Smells blood up to a mile (1.6 km) away, with 50% +5% per level to tell human blood. Prowl 50% in human form. Does not breathe, bleed (unless impaled through the heart) or radiate heat (-20% to read a thermo-imager against it). No reflection, and invisible to still cameras that use mirrors. Impervious to knockout and stun attacks, normal fire, heat and cold; unharmed by artificial light. Needs no food and cannot get drunk. Recognizes other vampires on sight. Eyes glow when angry or using powers."
  - name: "The Slow Kill"
    description: "As a rule a wild vampire creates no new vampires: it can make only other wild ones, and is usually too crazed, savage or impatient for the three nights a slow kill takes. It seldom has the patience or the wish to enslave a human either."
restrictions:
  - "Alignment: evil or anarchist, most of them diabolic or miscreant; radiates supernatural evil. Anarchist is the best possible."
  - "No magic: any spells known in life are forgotten."
  - "Skills do not increase with experience."
  - "Cannot take cybernetics or bionics; the body expels them."
  - "No speech, skills or psionics in mist form."
side_effects: "SAVAGE: even a player character wild vampire who is not wholly evil is crazed and animalistic: easily provoked, attacks when angered whatever the consequences, flies into berserker rages, tends to cruelty and loves human blood. Printed 18 asks that it be played as dim, loud-mouthed, aggressive, easily bored and hungry for action as much as blood. LUST FOR BLOOD: must drink at least two pints (about one liter) of blood every 48 hours, if not every night. The third night of fasting brings stomach pains and a junkie's craving, still resistible. From the fourth night: -2 initiative and -10% on all skills, and the scent of human blood within 500 ft (153 m) forces a save vs feeding frenzy, with none of its psionic save bonuses; a failed save sends it off to feed, and only 1D4 hours of restraint or a feeding ends the frenzy. An anarchist vampire may pick an evil victim, and may roll to stop after two pints and again after each further pint. -1 to that save for each night beyond the fourth. About three weeks without blood leaves it a speechless animal that attacks the first person it meets, lucid again minutes after feeding; six months or more drives it permanently insane. It cannot drink the blood of animals or of other vampires. WEAKNESSES: wood, silver, herbs, the cross, water, daylight, its native soil and fire, described in To Kill a Vampire from printed 26."
level_progression:
  - { level: 2, grants: ["One new secondary skill", "+2D6 hit points"] }
  - { level: 3, grants: ["+2D6 I.S.P."] }
  - { level: 4, grants: ["One new secondary skill", "+1 to save vs vampire mind control", "+2D6 hit points", "Summon +1D4x10 more rats or mice, or +2D6 canines"] }
  - { level: 5, grants: ["+5% on all skills"] }
  - { level: 6, grants: ["One new secondary skill", "+1 to Horror Factor", "+2D6 I.S.P."] }
  - { level: 7, grants: ["Can summon fog"] }
  - { level: 8, grants: ["One new secondary skill", "+1 to save vs vampire mind control", "+2D6 hit points", "Summon +1D4x10 more rats or mice, or +2D6 canines"] }
  - { level: 9, grants: ["Psionic powers rise from fourth to fifth level", "+2D6 I.S.P."] }
  - { level: 10, grants: ["+1 to Horror Factor", "+5% on all skills", "+1 to initiative, strike and parry"] }
  - { level: 11, grants: ["One new secondary skill"] }
  - { level: 12, grants: ["+1 to save vs vampire mind control", "+2D6 hit points", "Summon +1D4x10 more rats or mice, or +2D6 canines", "+2D6 I.S.P."] }
  - { level: 14, grants: ["One new secondary skill"] }
  - { level: 15, grants: ["+1 to save vs vampire mind control", "+1 to Horror Factor", "+5% on all skills", "+2D6 hit points", "+2D6 I.S.P."] }
extraction_notes: "SOURCE: the R.C.C. stat block is printed 15-16, read off renders whose folios print 15 and 16; the shared Vampire Powers are printed 18-24 and the natural abilities printed 26, all read off renders. This is the Rifts printing; the Nightbane class of the same name is nb-wild-vampire (Nate's ruling 2026-12-06: own id, name as printed), and the picker shows each only under its own game. PLAYABILITY: the heading on printed 15 reads An Optional Player Character R.C.C.; printed 16 leaves vampire player characters entirely to the Game Master, hence the high-power tag. The alignment line allows only evil or anarchist, hence the evil tag. EXPERIENCE: the Vampire R.C.C. Experience Table on printed 18, shared with the Secondary Vampire, stored as xp_table with each band's lower bound (1 Million printed as 1,000,000). Its Experience Bonuses are listed in level_progression; only the +1 initiative, strike and parry at level 10 (the wild vampire's level, printed 18) is stored as a number (bonuses.at_level). The hit point, I.S.P., horror factor, skill-percentage and summoning gains are display text, not applied; the +1 vs vampire mind control stays text because it is narrower than the general mind_control save. Bonus 8 (slow kill odds) is for secondary vampires only and is left out. HIT POINTS: Hit Point Equivalent 2D4x10, M.D.C. not applicable (printed 15): stored as hit_points_base with sdc_base 0. I.S.P.: 1D6x10 (printed 15); a minor psionic needing 12 to save. BONUSES: +2 save vs horror factor, +2 initiative and +1 save vs magic or psionic mind control (printed 16), stored as saves.horror_factor, combat.initiative and saves.mind_control. Five attacks stored as attacks_base. COMBAT DAMAGE: the printed damage table (printed 15-16) is carried as a natural ability. PSIONICS: the ten powers of printed 22, which all true vampires have, at fourth level; Alter Aura (self) is the catalog's Alter Aura. SKILLS: printed 16 limits retained skills to two ancient W.P.s, one modern W.P., one common piloting skill and three languages (not literacy), all frozen at second level with no skill bonuses; they are four choice groups with per_level 0, and second-level proficiency is a note, not applied. The catalog does not file W.P.s as ancient or modern, so the two W.P. groups differ only by note. New secondary skills at levels 2, 4, 6, 8, 11 and 14, first level and never increasing, from Communication, Domestic, Piloting, Technical, Rogue, Wilderness and Weapon Proficiencies, are a secondary_skills schedule of count 0. Horsemanship is its own catalog category and the book does not name it, so it is not offered. MAGIC: printed 15 says magic known in life is all forgotten. WEAKNESSES: the To Kill a Vampire section (printed 26 on) is not transcribed into this class. EQUIPMENT AND MONEY: none printed."
---

# Wild Vampire

## Lore

Wild vampires come about in two ways: a vampire driven mad and animal, often by
starvation, or the victim of a secondary vampire's slow kill. These third-generation
undead are often flawed, savage and barely reasoning, predators that live to stalk,
kill and feed. They are generally subservient to their creator, to master vampires
and to most secondary vampires, and every one of them to the vampire intelligence
(printed 15).

They run in nomadic packs of a half dozen to five dozen, about 24 in a typical pack,
roaming the vampire lands of old Mexico, New Mexico and parts of Arizona, Colorado
and Texas. A large pack is mostly wild vampires led by a few secondary ones; status
in the pack is won by fighting. They hate humanoid life and its machines, rarely
leave their native land, and sleep in graveyards, caves or shallow graves
(printed 16).

## GM Notes

A typical wild vampire villain is first or second level (1D4), and seldom rises past
fourth (printed 18, 26). Non-player wild vampires are mostly diabolic or miscreant.
They prefer tooth and claw to weapons, and when they do arm themselves they favour
ancient weapons for the close, bloody fighting (printed 16).

Packs prey on travellers and caravans, slaughtering a weak group and wrecking its
vehicles and cargo, or shadowing a strong one for miles with threats and curses
(printed 16).
