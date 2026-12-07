---
id: rifts-secondary-vampire
name: Secondary Vampire
system: rifts
source_book: Rifts World Book 1: Vampire Kingdoms p.14-19
category: rcc
tags: [supernatural, shapeshifter, high-power]
attribute_dice:
  IQ: "3d6+2"
  ME: "3d6+6"
  MA: "3d6+6"
  PS: "3d6+14"
  PP: "3d6+8"
  PE: "1d6+16"
  PB: "2d6+4"
  Spd: "3d6+10"
hit_points_base: "3d4x10"
sdc_base: 0
ppe_base: "1d4x10"
horror_factor: 12
xp_table: [0, 5001, 10001, 20001, 40001, 80001, 120001, 160001, 200001, 250001, 300001, 400001, 500001, 600001, 1000001]
psionics:
  type: "major"
  isp_base: "3d6x10"
  powers: ["Death Trance", "Presence Sense", "Alter Aura", "Sense Evil", "Empathy", "Deaden Pain", "Mind Block", "Induce Sleep", "Hypnotic Suggestion", "Super-Hypnotic Suggestion"]
  powers_starting: 0
skills:
  occ_skills:
    - { choose: 10, categories: ["Communications", "Domestic", "Pilot", "Technical", "Rogue", "Wilderness", "Weapon Proficiencies"], per_level: 0, note: "Skills kept from the vampire's former life: ten, from Communication, Domestic, Piloting, Technical, Rogue, Wilderness and Weapon Proficiencies only. They start at first level proficiency and do not increase." }
  secondary_skills:
    count: 0
    note: "Two more skills at levels three, six, nine, eleven and fifteen, from the same seven categories. They start at first level proficiency and do not increase."
    categories:
      - "Communications"
      - "Domestic"
      - "Pilot"
      - "Technical"
      - "Rogue"
      - "Wilderness"
      - "Weapon Proficiencies"
    schedule: [{ level: 3, count: 2 }, { level: 6, count: 2 }, { level: 9, count: 2 }, { level: 11, count: 2 }, { level: 15, count: 2 }]
bonuses:
  combat: { attacks_base: 5, initiative: 2 }
  saves: { horror_factor: 3, mind_control: 3 }
  at_level:
    - { level: 8, combat: { initiative: 1, strike: 1, parry: 1 } }
special_abilities:
  - name: "Psionic Attacks in Combat"
    description: "Five hand to hand attacks per melee, or as many as two psionic attacks combined with physical ones: two by psionics plus one hand to hand attack. Each psionic attack counts roughly as two hand to hand attacks."
natural_abilities:
  - name: "Supernatural Strength and Combat Damage"
    description: "Killing bite 2D6 M.D.; restrained punch 3D6 S.D.C. plus the P.S. damage bonus; full strength punch 2D6 M.D.; power punch 4D6 M.D., counting as two attacks. The P.S. damage bonus does not apply to M.D. attacks. Against another vampire every blow goes direct to hit points, P.S. bonus included: bite 2D6, restrained punch 1D4, full strength punch 2D6, power punch 4D6 (two attacks)."
  - name: "Impervious to Sleep and Paralysis"
    description: "Impervious to every form of psionic and magic sleep and paralysis."
  - name: "Vampire Psionics"
    description: "A major psionic: needs 12 or higher to save vs psionic attack. Ten powers, each equal to a fourth level psionic: Death Trance, Alter Aura (Self), Empathy, Mind Block, Hypnotic Suggestion, Presence Sense, Sense Evil, Deaden Pain, Induce Sleep and Super-Hypnotic Suggestion. They cost I.S.P.; none can be used in mist form, all can in animal form."
  - name: "Super-Hypnotic Suggestion"
    description: "New, and exclusive to vampires. Range line of sight, meeting the victim's eyes (the vampire's eyes glow red or yellow). Lasts five minutes per level, or until the vampire dies or lets the victim go. 20 I.S.P. per try, successful or not; standard save. A robot pilot watching through a TV monitor is not affected, but power armor and body armor give no protection. The victim falls into a light trance and obeys any command that is not morally out of character or repugnant; an order to kill a friend breaks it at once."
  - name: "Mind Control: Vampire over Vampire"
    description: "Natural and automatic, costing no I.S.P. Recognizes vampires of its own family and whether each is a master, secondary or wild vampire; those of another intelligence are known as rivals. Eyes blazing and voice like thunder, it may try to dominate a lesser vampire, which saves vs psionic attack or obeys. A secondary vampire may try the same vampire once every five minutes (20 melee rounds). It is itself impervious to a wild vampire's mind control, and a failed save against a superior leaves it subservient for about 1D4 hours (2D6 against an intelligence). Its penalties to resist: -6 vs a vampire intelligence, -4 vs a master of its own essence, -2 vs a master of another, -3 vs its secondary creator or lord, -1 vs a secondary vampire 100 or more years older of its own essence, and 0 otherwise. The M.E. bonus to save vs psionics counts only against non-vampires and vampires of another family."
  - name: "Metamorphosis"
    description: "Becomes a large bat, a wolf or mist in about seven seconds (two melee attacks/actions). Keeps intelligence, identity and invulnerability, but cannot speak or perform skills. Clothing, jewelry, pocket money and light weapons vanish and return with the human shape; body armor, rifles, rail guns, backpacks and anything not its own fall to the ground. BAT: flies at Speed 50 (35 mph/56 km); sonar sees the invisible and flies in total darkness at full speed; ultrasonic hearing but cannot follow speech; thermo-imaging to 10 ft (3 m); +2 strike, +3 parry and dodge, +8 dodge in flight, +5% prowl; half the normal attacks, bite 2D6 S.D.C., claws 1D6 S.D.C. plus P.S. bonus; can make the slow kill bite. WOLF: runs at Speed 58 (40 mph/64 km); track by scent 70%; leaps 20 ft (6 m) across and 6 ft (1.8 m) high; +2 strike, +1 parry, +4 dodge, +1 initiative, +15% prowl; one more attack than in human form, bite 5D6 S.D.C. (no P.S. bonus). MIST: Speed 11 (7.5 mph/12 km); impervious to all physical attacks, wood, silver, fire and most magic, but still harmed by water and elemental magic; passes under doors and through cracks and keyholes; no attacks and no psionics; +10% prowl."
  - name: "Summoning"
    description: "Vermin: up to 100 rats or mice per level (Horror Factor 9; roll 1D6+1 per melee for their bites on unprotected victims), or up to 500 flies, gnats or cockroaches per level (Horror Factor 6 for flies and gnats, 9 for roaches; they blind optics and drown out enhanced hearing). Those caught in a horde lose one melee attack and are -4 initiative, -1 strike, -2 parry and dodge, with vision cut by 75%. Canines: up to six wolves or dogs per level (Horror Factor 8; two or three attacks each, 1D6 S.D.C./H.P.). Fog, from 7th level: a mile (1.6 km) of fog the vampire can steer, clear sight only to four feet (1.2 m) and shapes for 10 ft (3 m) more. Each lasts 20 minutes per level."
  - name: "Limited Invulnerability and Super Regeneration"
    description: "Energy blasts, electricity, explosives, bullets, steel blades, acid, radiation, disease, drugs, poison, gas, fire and cold do no damage; a rail gun, an explosion or a robot's power punch still knocks it down (loses one melee attack). Regenerates 2D6 hit points per melee; an arm regrows in 45 minutes, a leg in 60, a head in 4 hours, the whole body overnight. Fights on to -20 hit points; at -21 it drops into a death-like regenerative stasis and recovers unless properly destroyed (see To Kill a Vampire, printed 26)."
  - name: "Natural Vampire Abilities"
    description: "Nightvision 1600 ft (488 m). Smells blood up to a mile (1.6 km) away, with 50% +5% per level to tell human blood. Prowl 50% in human form. Does not breathe, bleed (unless impaled through the heart) or radiate heat (-20% to read a thermo-imager against it). No reflection, and invisible to still cameras that use mirrors. Impervious to knockout and stun attacks, normal fire, heat and cold; unharmed by artificial light. Needs no food and cannot get drunk. Recognizes other vampires on sight. Eyes glow when angry or using powers."
  - name: "The Slow Kill"
    description: "Drains a chosen humanoid a little on each of three consecutive nights; on the third the victim dies, and rises three days later. A secondary vampire's victim rolls percentile: 01-42 a new secondary vampire, 43-00 a wild vampire. Borgs and most supernatural or magic creatures cannot be turned. The victim offers no resistance after the first bite, is at half skills and attacks, can be called from 100 ft (30.5 m) and given simple commands, and can be found up to 400 miles away."
  - name: "Human Enslavement"
    description: "Three nights of non-lethal bites enslave a human, who never betrays or flees the master, is -6 to save against a repugnant command, and can be called telepathically from a mile (1.6 km). A secondary vampire may hold only one slave this way."
restrictions:
  - "Alignment: selfish or evil; radiates supernatural evil. A player character who fights the blood lust may be unprincipled; a higher good alignment is impossible."
  - "Magic: keeps about half the spells it knew in life (the player chooses), frozen forever; cannot learn new magic or raise its P.P.E."
  - "Skills do not increase with experience."
  - "Cannot take cybernetics or bionics; the body expels them."
  - "No speech, skills or psionics in mist form."
side_effects: "LUST FOR BLOOD: must drink at least two pints (about one liter) of blood every 48 hours, if not every night. The third night of fasting brings stomach pains and a junkie's craving, still resistible. From the fourth night: -2 initiative and -10% on all skills, and the scent of human blood within 500 ft (153 m) forces a save vs feeding frenzy, with none of its psionic save bonuses; a failed save sends it off to feed, and only 1D4 hours of restraint or a feeding ends the frenzy. A good or anarchist vampire may pick an evil victim, and may roll to stop after two pints and again after each further pint. -1 to that save for each night beyond the fourth. About three weeks without blood leaves it a speechless animal that attacks the first person it meets, lucid again minutes after feeding; six months or more drives a secondary vampire permanently insane, a wild vampire from then on. It cannot drink the blood of animals or of other vampires. WEAKNESSES: wood, silver, herbs, the cross, water, daylight, its native soil and fire, described in To Kill a Vampire from printed 26."
level_progression:
  - { level: 2, grants: ["+2D6 hit points"] }
  - { level: 3, grants: ["Two new skills", "+2D6 I.S.P."] }
  - { level: 4, grants: ["+1 to save vs vampire mind control", "+2D6 hit points", "Summon +1D4x10 more rats or mice, or +2D6 canines"] }
  - { level: 5, grants: ["+5% on all skills"] }
  - { level: 6, grants: ["Two new skills", "+1 to Horror Factor", "+4% to create a secondary vampire from a slow kill", "+2D6 I.S.P."] }
  - { level: 7, grants: ["Can summon fog"] }
  - { level: 8, grants: ["+1 to save vs vampire mind control", "+2D6 hit points", "Summon +1D4x10 more rats or mice, or +2D6 canines", "+1 to initiative, strike and parry"] }
  - { level: 9, grants: ["Two new skills", "Psionic powers rise from fourth to fifth level", "+2D6 I.S.P."] }
  - { level: 10, grants: ["+1 to Horror Factor", "+5% on all skills"] }
  - { level: 11, grants: ["Two new skills"] }
  - { level: 12, grants: ["+1 to save vs vampire mind control", "+2D6 hit points", "Summon +1D4x10 more rats or mice, or +2D6 canines", "+4% to create a secondary vampire from a slow kill", "+2D6 I.S.P."] }
  - { level: 15, grants: ["Two new skills", "+1 to save vs vampire mind control", "+1 to Horror Factor", "+5% on all skills", "+2D6 hit points", "+4% to create a secondary vampire from a slow kill", "+2D6 I.S.P."] }
extraction_notes: "SOURCE: the R.C.C. stat block is printed 14-15, read off renders whose folios print 14 and 15; the shared Vampire Powers are printed 18-24 and the natural abilities printed 26, all read off renders. This is the Rifts printing; the Nightbane class of the same name is nb-secondary-vampire (Nate's ruling 2026-12-06: own id, name as printed), and the picker shows each only under its own game. PLAYABILITY: the heading on printed 14 reads An Optional Player Character R.C.C.; printed 16 leaves vampire player characters entirely to the Game Master, hence the high-power tag. EXPERIENCE: the Vampire R.C.C. Experience Table on printed 18, shared with the Wild Vampire, stored as xp_table with each band's lower bound (1 Million printed as 1,000,000). Its ten Experience Bonuses are listed in level_progression; only the +1 initiative, strike and parry at level 8 is stored as a number (bonuses.at_level). The hit point, I.S.P., horror factor, skill-percentage and summoning gains are not applied by the app, because pools inside at_level are not applied and they are not per-level gains; they are display text. The +1 vs vampire mind control is narrower than the general mind_control save and stays text. HIT POINTS: Hit Point Equivalent 3D4x10, M.D.C. not applicable (printed 15): stored as hit_points_base with sdc_base 0. I.S.P.: 3D6x10 (printed 15). BONUSES: +3 save vs horror factor, +2 initiative and +3 save vs magic or psionic mind control, stored as saves.horror_factor, combat.initiative and saves.mind_control. Five attacks stored as attacks_base. COMBAT DAMAGE: the printed damage table is carried as a natural ability. PSIONICS: the ten powers of printed 22, all at fourth level; Alter Aura (self) is the catalog's Alter Aura. SKILLS: printed 15 gives ten retained skills and two more at levels 3, 6, 9, 11 and 15, all at first level proficiency and never increasing, from Communication, Domestic, Piloting, Technical, Rogue, Wilderness and Weapon Proficiencies; printed 19 calls the later picks secondary skills, so they are a secondary_skills schedule of count 0. Horsemanship is its own catalog category and the book does not name it, so it is not offered. Printed 19 also gives the rule for a player character turned into a vampire (keeps O.C.C. skills without bonuses, half the secondary skills, frozen); that path is not modelled. SLOW KILL: printed 14 says 58% of a secondary vampire's slow kill victims rise as wild vampires; the table on printed 19 gives 43-00, which is 58%. WEAKNESSES: the To Kill a Vampire section (printed 26 on) is not transcribed into this class. EQUIPMENT AND MONEY: none printed."
---

# Secondary Vampire

## Lore

A master vampire makes secondary vampires with the slow kill, a bite that passes a
fragment of the vampire intelligence's essence into the victim. With the
intelligence anchored in the world through its master, willing and unwilling
victims alike can be turned, and every new vampire tightens the intelligence's
grip on that dimension.

Secondary vampires have all the supernatural powers of their master. They are a
little more savage and a little less clever, and they are usually subservient to
their creator and to other masters. They remember more of their human lives than
any other undead, and sometimes defy the intelligence. Evil ones accept what they
have become; good ones often loathe it, and a few hold on to some humanity. Those
unprincipled, anarchist and aberrant vampires keep apart from masters, rarely prey
on innocents and make the likeliest player characters (printed 14).

## GM Notes

Non-player secondary vampires are mostly miscreant or diabolic, and typically 2nd
to 7th level (1D6+1). They prefer their own powers to technology, though some can
drive a hover vehicle (printed 15, 18).

A vampire player character raises problems the book spells out on printed 16-18:
an evil or blood-drinking companion strains a good party, the vampire is active only
at night, and somebody has to guard and move its resting place by day.
