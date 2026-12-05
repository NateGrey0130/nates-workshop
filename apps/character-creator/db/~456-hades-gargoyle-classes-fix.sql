-- Rifts Dimension Book 10: Hades - the gargoylite, gargoyle and gurgoyle classes.
-- 3 classes, each replaced whole: gargoylite, gargoyle, gurgoyle.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~456-hades-gargoyle-classes-fix.sql
--
-- Written by scripts/class-fix-sql.mjs. Each UPDATE is guarded on a sentence
-- of the text it replaces (or on the absence of a string only the new text
-- has) AND on the old text's exact length, so it cannot fire
-- against a row edited since, and a second run is a no-op. Every markdown
-- parsed clean before this was written.
-- Rifts Dimension Book 10: Hades - Pits of Hell, printed 32-37: the three
-- published gargoyle R.C.C.s gargoylite, gargoyle and gurgoyle (Rifts World
-- Book 5: Triax and the NGR p.197-202) brought to this book's printing. The
-- creature rows are ~455; gargoyle-mage and gargoyle-lord are a later script.
--
-- Standing ruling of 2026-12-03: an entry already held in the same system
-- takes the newest book's figures, the old ones noted beside them. DB10 ruling
-- of 2026-12-03: the held same-system gargoyles update in place; the Palladium
-- Fantasy gargoyles are not touched. Row 13 ruling of 2026-12-04: each class
-- keeps its World Book 5 source_book and names the Hades page beside each
-- change, and where Hades omits a held figure it is kept and the omission
-- recorded. So neither survey's row count moves.
--
-- Before this script all three rows held World Book 5 figures only (production
-- and local, 2026-12-04: 10235, 12667 and 8814 characters, none naming Hades).
-- What Hades changed, by class:
--   Gargoylite (32-34): alignment percentages; 90-120 lb; S.D.C.-setting
--     pools; +4 Perception and three resistances; stone-form immunities;
--     attacks +1 at levels 4, 8, 12; tackle only on a foe under 12 ft; Barter,
--     Gemology, Demongogian 95%, Literacy Dragonese/Elven 90%, Seduction,
--     Tailing added.
--   Gargoyle (34-35): alignment; flying Spd 2D4x10+14; wingspan 18-24 ft;
--     P.P.E. 3D6; I.S.P. adds M.E.; S.D.C.-setting pools; +2 strike, +1
--     disarm and entangle, +4 pull punch, immunities; attacks +1 at levels 2,
--     5, 8, 12, 15; claw, tail and bite damage; skill list; no cybernetics.
--   Gurgoyle (35-37): alignment; Spd 6D6+12; M.D.C. 1D4x100+42; I.S.P. adds
--     M.E.; S.D.C.-setting pools; bonuses as the gargoyle; attacks +1 at
--     levels 3, 7, 9, 13; claw, tail and bite damage; skill list; no
--     cybernetics.
-- The experience ladders did not move: Hades names the Dog Boy for the
-- gargoylite and the Psi-Stalker for the other two, the ladders the rows
-- already held.

-- == gargoylite ==
UPDATE imported_classes
   SET markdown = '---
id: gargoylite
name: Gargoylite
system: rifts
source_book: Rifts World Book 5: Triax and the NGR p.201-202
category: rcc
tags: [stealth, shapeshifter, flyer, psionics]
xp_table: [0, 1951, 3901, 8801, 17601, 25601, 35601, 50601, 70601, 95601, 125601, 175601, 225601, 275601, 325601]
attribute_dice:
  IQ: "2d6+2"
  ME: "3d6+1"
  MA: "3d6+2"
  PS: "1d6+18"
  PP: "1d6+16"
  PE: "2d6+16"
  PB: "2d6"
  Spd: "3d6"
mdc_base: "1d4x100"
ppe_base: "4d6"
bonuses:
  combat: { attacks_base: 4, initiative: 2, strike: 1, parry: 2, dodge: 2, perception: 4 }
  saves: { horror_factor: 10, spell_magic: 3, ritual_magic: 3, psionics: 3, mind_control: 3, possession: 3, illusionary_magic: 3, faerie_magic: 3, curses: 3, insanity: 3, toxins_poisons: 3, harmful_drugs: 3, disease: 3, pain: 3, fatigue: 3 }
  at_level:
    - { level: 4, combat: { attacks: 1 } }
    - { level: 8, combat: { attacks: 1 } }
    - { level: 12, combat: { attacks: 1 } }
psionics:
  isp_base: "6d6"
  powers: ["Meditation", "Mind Block", "Presence Sense", "Sense Magic", "See Aura", "Object Read (Psychometry)", "Telepathy", "Resist Hunger", "Resist Fatigue", "Resist Thirst"]
  powers_starting: 0
skills:
  occ_skills:
    - { name: "Language: Demongogian", base: 95, per_level: 0, note: "Native tongue at 95% (Hades printed 33)." }
    - { name: "Language: Dragonese", base: 98, per_level: 0, note: "At 98%. The book prints it as Dragonese/Elven." }
    - { name: "Language: Gobblely", base: 98, per_level: 0, note: "At 98%." }
    - { choose: 2, from: ["Language: Other"], bonus: 10, note: "Two other languages (+10%). Taken once per language - the picker asks which." }
    - { name: "Literacy: Dragonese/Elven", base: 90, per_level: 0, note: "At 90% (Hades printed 33)." }
    - { name: "Barter", base: 50, per_level: 4, note: "+20% (Hades printed 33)." }
    - { name: "Gemology", base: 50, per_level: 5, note: "+25% (Hades printed 33)." }
    - { name: "Seduction", base: 32, per_level: 3, note: "+12% (Hades printed 33)." }
    - { name: "Tailing", base: 40, per_level: 5, note: "+10% (Hades printed 33)." }
    - { name: "Escape Artist", base: 40, per_level: 5, note: "+10%" }
    - { name: "Intelligence", base: 42, per_level: 4, note: "+10%" }
    - { name: "Wilderness Survival", base: 40, per_level: 5, note: "+10%" }
    - { name: "Land Navigation", base: 46, per_level: 4, note: "+10%" }
    - { name: "Pick Locks", base: 40, per_level: 5, note: "+10%" }
    - { name: "Pick Pockets", base: 30, per_level: 5, note: "+5%" }
    - { name: "Palming", base: 30, per_level: 5, note: "+10%" }
    - { name: "Concealment", base: 25, per_level: 4, note: "+5%" }
    - { name: "Prowl", base: 35, per_level: 5, note: "+10%" }
    - { name: "Climbing", base: 50, per_level: 5, note: "+10%" }
    - { name: "Swimming", base: 40, per_level: 5, note: "MINUS 10%, as for the winged gargoyle." }
    - { name: "Mathematics: Basic", base: 60, per_level: 5, note: "Basic math (+15%)." }
    - { name: "W.P. Knife", base: 0, per_level: 0 }
    - { name: "W.P. Energy Pistol", base: 0, per_level: 0, note: "W.P. Handguns in S.D.C. settings (Hades printed 33)." }
  secondary_skills:
    count: 6
    note: "Six additional secondary skills. World Book 5 excludes electrical, mechanical, medical and science and allows no skill bonuses; Hades printed 33 prints no exclusion. The exclusion is kept and not enforced - see extraction_notes."
restrictions:
  - "Horror Factor: 10 - the lowest of the five gargoyle R.C.C.s, and the only one under 14."
  - "Alignment: most are Anarchist (60%) or Miscreant (20%), but they can be any (Hades printed 33; World Book 5: typically anarchist, but can be any)."
  - "Size: three feet tall (0.9 m). Weight: 90 to 120 pounds (40.5 to 54 kg) (Hades printed 33; World Book 5: 100 pounds)."
  - "Average life span: 400 to 600 years, and some have lived over a thousand."
  - "NO MAGIC, other than the natural abilities. World Book 5''s reason is that gargoylites are too lazy to study it."
  - "Speed flying is 1D4x10+10 (14-35 mph); the stored Spd is the running speed of 3D6. Flight cannot be sustained for more than 30 minutes, after which the gargoylite must rest or hitch a ride."
  - "Obsessively and psychotically greedy for precious and semi-precious stones, expensive jewelry and rare magic items. Hades printed 33 lists this as its vulnerability: the greed can lure it into traps, into betraying its master or into foolish risks, and it underestimates its opponents."
natural_abilities:
  - name: "Metamorphosis: Living Stone"
    description: "Three times per day, adding 100 M.D.C. and 1D6 M.D. to punches and kicks, and reducing speed by one-third. Flight is still possible in stone form, at half speed. Duration is limited to six hours per metamorphosis. In stone form it is impervious even to Mega-Damage heat, fire, lava and acid (Hades printed 33)."
  - name: "Flight"
    description: "Flies regardless of how disproportionately small the wings are, at a flying speed of 1D4x10+10, and can leap 20 feet (6 m) gliding. The wings carry the gargoylite and up to 500 pounds with ease, but cannot sustain a long flight - 30 minutes maximum - after which it must rest or hitch a ride. +4 to dodge while in flight; conditional, so it is prose, and the +2 dodge that applies always is stored."
  - name: "Nightvision"
    description: "120 feet (36.6 m), and can see in TOTAL DARKNESS - which the common gargoyle cannot. Superior hawk-like day vision sees a football-sized target (0.3 m) up to two miles (3.2 km) away (Hades printed 33). World Book 5 adds owl-like vision in darkness, seeing in one-tenth the light a human needs."
  - name: "Invisibility at Will"
    description: "Turns invisible at will."
  - name: "Fire Breath"
    description: "Once per melee round: 4D6 M.D. at a range of 60 feet (18.3 m). Counts as one melee action."
  - name: "Bio-Regeneration"
    description: "Regenerates 6D6 M.D.C. every hour - faster than the common gargoyle''s 4D6."
  - name: "Resistances"
    description: "Impervious to toxic gases; resistant to heat and fire (half damage, and none in stone form); cannot be turned to stone by magic or a Gorgon''s glare (Hades printed 33)."
  - name: "Mega-Damage Being"
    description: "Hit points and natural armour rating are the M.D.C.; gargoylites become mega-damage beings on Rifts Earth. In S.D.C. settings a gargoylite has 5D6 + P.E. Hit Points, 6D6 S.D.C. and an A.R. of 13 (Hades printed 33)."
  - name: "Natural Combat"
    description: "Four attacks per melee, +1 at levels 4, 8 and 12 (Hades printed 33; World Book 5 prints no increase). A restrained claw attack inflicts 3D6 S.D.C. plus P.S. bonus; a full strength claw, punch or kick does 2D6 M.D.; a power punch does 4D6 M.D. and counts as two attacks; a bite does 1D6 M.D. A flying tackle does 1D6 M.D., has a 50% chance of knocking down a target under 12 feet (3.6 m) tall - costing them one attack and initiative - and counts as two attacks; World Book 5 prints no size limit. The short tail is ineffectual in battle, unlike every other gargoyle''s."
  - name: "Psionics"
    description: "I.S.P. 6D6, with meditation, mind block, presence sense, sense magic, see aura, object read, telepathy, resist hunger, resist fatigue and resist thirst. Equal to a FOURTH level psychic, where the other four gargoyle R.C.C.s are sixth."
extraction_notes: |
  - UPDATED TO RIFTS DIMENSION BOOK 10: HADES, printed 32-34, on 2026-12-04
    (pal/data/hades-updates). Standing ruling of 2026-12-03: the newest book
    in the same system wins and the old figure is noted beside it; DB10 ruling
    of 2026-12-03: the held gargoyles update in place. The row keeps its World
    Book 5 source_book and names the Hades page beside each change. Hades
    changed or added: alignment percentages; weight 90-120 lb; S.D.C.-setting
    pools (5D6+P.E. H.P., 6D6 S.D.C., A.R. 13); +4 Perception; impervious to
    toxic gases, resistant to heat and fire, cannot be turned to stone;
    impervious to M.D. heat, fire, lava and acid in stone form; attacks +1 at
    levels 4, 8 and 12 (stored in at_level); the tackle knocks down only a foe
    under 12 ft; six skills added (Barter +20, Gemology +25, Demongogian 95%,
    Literacy Dragonese/Elven 90%, Seduction +12, Tailing +10); W.P. Energy
    Pistol is W.P. Handguns in S.D.C. settings. Hades prints the same
    experience ladder, the Dog Boy''s, so xp_table did not move.
  - WHERE HADES OMITS A HELD FIGURE IT IS KEPT (row 13 ruling, 2026-12-04):
    Hades prints no secondary-skill exclusion, no owl-like vision, no sight
    in total darkness, no psychic level and no reason for the absence of
    magic; all five are World Book 5''s and stay.
  - Triax and the NGR, printed 201-202. The smallest of the five gargoyle
    R.C.C.s and the only one that is not a warrior: the average gargoylite is a
    spy, thief and scavenger, and its skill list is a rogue''s rather than a
    soldier''s.
  - ITS EXPERIENCE LADDER SAYS "DOG PACK" AND THAT IS THE DOG BOY. Printed 202
    says player characters use the same experience table as the Dog Pack, and
    the survey left this open because no catalog row carries that name and an
    equivalence must not be assumed from two names that merely look alike.
    SETTLED 2026-09-07 from RUE, which is where the survey said to settle it.
    RUE names the class "Dog Boys (Coalition Dog Pack - Mutant Canines)" in its
    own O.C.C. list, and its contents page files "Coalition Dog Pack" as a
    section INSIDE the Dog Boy O.C.C. - the pack is the unit, the Dog Boy is
    the class. So the borrowed ladder is `dog-boy`''s, which RUE printed 295
    heads "CS Grunt & Dog Boys" and shares with `coalition-grunt`. Both rows
    are published here. Hades printed 33 names the Dog Boy outright.
    The import stored nothing because a Rifts class then carried no xp_table, so
    this was never a defect - it was a citation nobody could follow, and now it
    can be. Since 2026-09-26 xp_table carries dog-boy''s ladder (RUE printed 295), copied; Nate, 2026-09-26: a class whose book says to use another class''s experience table copies that class''s ladder.
  - THE BOOK WRITES ITS ATTRIBUTE DICE AS "18+1D6" AND THE APP''S GRAMMAR IS
    "1d6+18" - the same distribution, written the way `rollAttribute` parses.
  - "+3 ON ALL SAVING THROWS" IS WRITTEN OUT AS FOURTEEN KEYS, as on the
    Gargoyle Lord and the Mage: the sheet draws sixteen saves from a literal
    list, so a blanket bonus has to be stated against each one to appear at
    all. `horror_factor` takes its own +10 and `coma_death_pct` is excluded as
    a percentage rather than a d20 bonus.
  - THIS ENTRY DOES NOT GRANT LANGUAGE: GARGOYLE either, the same as the
    Gargoyle Mage - its skill list names Dragonese/Elven and Gobblely at 98%
    and, in Hades, Demongogian as the native tongue. Transcribed rather than
    corrected, and recorded here so the absence reads as deliberate.
  - THE GARGOYLITE IS A FOURTH LEVEL PSYCHIC where the other four are sixth,
    and it has ten powers to the common gargoyle''s eight - see aura and object
    read are the two it adds. `psionics.type` is deliberately absent for the
    reason recorded on the Gargoyle.
  - The secondary-skill exclusion (any category except electrical, mechanical,
    medical and science, no bonuses) is not enforced; `secondary_skills` takes
    a count and a schedule and no category restriction. It is in the note.
  - The metamorphosis into living stone is a natural ability rather than a
    variant, for the reason recorded on the Gargoyle Lord: it is a power the
    character turns on and off three times a day, not a permanent stage, and a
    pool bonus applied unconditionally would hand it 100 M.D.C. it only
    sometimes has.
---

# Gargoylite

## Lore

Gargoylites are a comparatively tiny, squat version of the gargoyle lords, and may be further evidence of the gargoyle''s strange evolution. Physically they are unimposing: three feet tall, with round pudgy bodies, stumpy legs and small, seemingly underdeveloped wings. Their skin is green, their horns tiny, their eyes yellow-orange, and their short tail is ineffectual in battle.

As for instinct, gargoylites do not share the aggressiveness and joy of combat of their larger kin. They tend toward mischief, thievery, deception and manipulation rather than wholesale destruction. They also lack the lust for power and the need to dominate others - but they are obsessive and psychotically greedy for precious and semi-precious stones.

Their deceptive nature has made them the favourite spies of gargoyle lords and mages. Shifters, summoners and other powerful beings have also found gargoylites to be wonderful spies and allies.

In Hades they rank lowest of the five gargoyle types, beneath the gurgoyles, gargoyles, mages and lords. They smile, seem friendly and shy, and let mortals think them harmless, so as to win their trust and steer them toward greed, betrayal and murder.

## GM Notes

The average NPC gargoylite ranges from 1D4+1 levels, but can be virtually any level. Gargoylites of high level - ninth and higher - are often revered and envied by other gargoylites as master thieves and spies, and are likely to command a pack of 3D4 gargoylite thieves and a dozen gurgoyles or other lesser minions.

Gargoylites are one of the gargoyle mage''s favourite minions, used for reconnaissance, spying, theft and assassination.

Their short, stubby little wings appear useless but can carry the gargoylite and up to 500 pounds with ease. They cannot sustain long flights - thirty minutes at most - and must take frequent rests or hitch a ride.

Habitat (Hades printed 33-34): Hades, Rifts Earth, other Earth dimensions, the Three Galaxies, the Palladium World and other places across the Megaverse. Allies: besides serving gargoyle mages and lords, they serve other masters and sometimes join mortal adventurers for a share of the spoils, then cheat, steal from and betray them; their loyalty can be bought, and sold again. Enemies: as denizens of Hades they count every minion of Dyval a sworn enemy, above all imps, deevils and devilkins; they are jealous of the succubus and incubus, and envious of anyone rich in gems or magic items.

Everything else about how Europeans treat these creatures is the common Gargoyle''s; see that class.
',
       updated_at = datetime('now')
 WHERE class_id = 'gargoylite'
   AND instr(markdown, 'Alignment: typically anarchist, but can be any.') > 0
   AND length(markdown) = 10235;

-- == gargoyle ==
UPDATE imported_classes
   SET markdown = '---
id: gargoyle
name: Gargoyle
system: rifts
source_book: Rifts World Book 5: Triax and the NGR p.197-199
category: rcc
tags: [combat, flyer, psionics]
xp_table: [0, 2051, 4101, 8251, 16501, 24601, 34701, 49801, 69901, 95001, 130101, 180201, 230301, 280401, 340501]
attribute_dice:
  IQ: "2d6+2"
  ME: "3d6+1"
  MA: "2d6+2"
  PS: "2d6+18"
  PP: "2d6+18"
  PE: "2d6+18"
  PB: "2d6"
  Spd: "5d6"
mdc_base: "1d6x100+100"
ppe_base: "3d6"
bonuses:
  combat: { attacks_base: 5, initiative: 2, strike: 2, parry: 2, dodge: 2, disarm: 1, entangle: 1, pull_punch: 4 }
  saves: { psionics: 1, horror_factor: 10 }
  at_level:
    - { level: 2, combat: { attacks: 1 } }
    - { level: 5, combat: { attacks: 1 } }
    - { level: 8, combat: { attacks: 1 } }
    - { level: 12, combat: { attacks: 1 } }
    - { level: 15, combat: { attacks: 1 } }
psionics:
  isp_base: "M.E. + 1d4x10"
  powers: ["Meditation", "Mind Block", "Presence Sense", "Sense Magic", "Telepathy", "Resist Hunger", "Resist Fatigue", "Resist Thirst"]
  powers_starting: 0
skills:
  occ_skills:
    - { name: "Language: Demongogian", base: 98, per_level: 0, note: "Native tongue (Hades printed 35). No percentage is printed; stored at 98%, the figure the held native tongue carried." }
    - { name: "Language: Dragonese", base: 70, per_level: 5, note: "+20% (Hades printed 35; World Book 5: 98%). The book prints it as Dragonese/Elven." }
    - { name: "Language: Gobblely", base: 70, per_level: 5, note: "+20% (Hades printed 35; World Book 5: 98%)." }
    - { choose: 2, from: ["Language: Other"], bonus: 10, note: "Two other languages of choice (+10%). Taken once per language - the picker asks which." }
    - { name: "Language: Gargoyle", base: 98, per_level: 0, note: "At 98%. World Book 5 only: Hades printed 35 omits it, and the row 13 ruling keeps an omitted held figure." }
    - { name: "Barter", base: 42, per_level: 4, note: "+12% (Hades printed 35)." }
    - { name: "Climbing", base: 95, per_level: 5, note: "95/90% (Hades printed 35; World Book 5: +10%)." }
    - { name: "Detect Ambush", base: 40, per_level: 5, note: "+10%" }
    - { name: "Detect Concealment", base: 35, per_level: 5, note: "+10%" }
    - { name: "First Aid", base: 50, per_level: 5, note: "+5%" }
    - { name: "Horsemanship: Exotic Animals", base: 60, per_level: 5, note: "60/50% (Hades printed 35)." }
    - { name: "Hunting", base: 0, per_level: 0, note: "Hades printed 35." }
    - { name: "Intelligence", base: 40, per_level: 4, note: "+8%. World Book 5 only: Hades printed 35 omits it, and the row 13 ruling keeps an omitted held figure." }
    - { name: "Land Navigation", base: 66, per_level: 4, note: "+30% (Hades printed 35)." }
    - { name: "Prowl", base: 35, per_level: 5, note: "+10%" }
    - { name: "Recognize Weapon Quality", base: 45, per_level: 5, note: "+20% (Hades printed 35)." }
    - { name: "Swimming", base: 40, per_level: 5, note: "MINUS 10%. Gargoyles swim badly; the gurgoyle takes the same skill at +10%." }
    - { name: "Tracking (people)", base: 35, per_level: 5, note: "Track people (+10%); the catalog files this row as Tracking (people)." }
    - { name: "Wilderness Survival", base: 45, per_level: 5, note: "+15%" }
    - { name: "W.P. Pole Arm", base: 0, per_level: 0, note: "Hades printed 35." }
    - { name: "W.P. Spear", base: 0, per_level: 0, note: "Hades printed 35." }
    - { name: "W.P. Sword", base: 0, per_level: 0 }
    - { name: "W.P. Chain", base: 0, per_level: 0, note: "Hades printed 35." }
    - { choose: 1, categories: ["Weapon Proficiencies"], note: "W.P. energy weapon of choice." }
    - { choose: 2, categories: ["Weapon Proficiencies"], note: "Two additional W.P.s of choice (any)." }
  secondary_skills:
    count: 6
    note: "Six additional secondary skills. World Book 5 excludes electrical, mechanical, medical and science and allows no skill bonuses; Hades printed 35 prints no exclusion. The exclusion is kept and not enforced - see extraction_notes."
restrictions:
  - "Horror Factor: 16."
  - "Alignment: any, but Anarchist (30%), Miscreant (20%), Diabolic (15%) and Aberrant (25%) are typical (Hades printed 35; World Book 5: typically anarchist or evil)."
  - "Size: 10 to 20 feet tall (3 to 6.1 m), wingspan 18 to 24 feet (5.5 to 7.3 m), weight 1200 to 2000 pounds (540 to 900 kg) (Hades printed 35; World Book 5: wingspan 20 ft)."
  - "Average life span: 300 to 500 years, and some have lived a thousand."
  - "Only gargoyle mages can learn magic. A gargoyle has P.P.E. and no spells."
  - "Speed flying is 2D4x10+14 (23-65 mph) (Hades printed 35; World Book 5: 2D4x10+10); the stored Spd is the running speed of 5D6. A flying speed is one number the app holds per character."
  - "Cybernetics and bionics: not possible (Hades printed 35)."
  - "Vulnerability: obedient soldiers who lack resourcefulness and military expertise; without a strong leader they break rank and are easily divided or defeated (Hades printed 35)."
  - "R.C.C.s open to a gargoyle: the average gargoyle is a warrior. See also the Gargoyle Lord, Gargoyle Mage and Gargoylite, which are separate R.C.C.s rather than options on this one."
natural_abilities:
  - name: "Flight"
    description: "Flies on massive bat wings at a flying speed of 2D4x10+14, to a maximum altitude of 15,000 feet (4572 m). It can hover, glide silently (+10% to Prowl), and leap 100 feet (30.5 m) assisted by its wings. A power dive counts as three melee attacks, is +3 to strike and does Power Punch damage +10 M.D. (Hades printed 35)."
  - name: "Nightvision"
    description: "3000 feet (914 m) (Hades printed 35). World Book 5: can see in one-tenth the light a human needs."
  - name: "Hawk-Like Day Vision"
    description: "Can see a football-sized target (0.3 m) up to two miles (3.2 km) away."
  - name: "Prehensile-Strength Tail"
    description: "The tail is not prehensile, but is agile and strong enough to strike or trip an opponent. A tail strike does the same damage as a punch and counts as one melee attack (Hades printed 35; World Book 5: 2D6 M.D.)."
  - name: "Climbing"
    description: "Climbs rocks and mountainous terrain of no more than a 75 degree angle at half running Spd, runs across ledges and beams a few inches wide at two-thirds Spd, and scales sheer vertical cliffs and walls at half speed (Hades printed 35)."
  - name: "Bio-Regeneration"
    description: "Regenerates 4D6 M.D. every hour, and completely regrows a lost ear, horn, tail, finger, hand or foot in 48 hours, and an arm, leg, eye, tongue or jaw in 96 hours (Hades printed 35)."
  - name: "Resistances"
    description: "Impervious to fire and heat, though magic fire does full damage; resistant to cold (half damage); impervious to disease, toxic gases and most poisons and toxins that are not magical (Hades printed 35)."
  - name: "Mega-Damage Being"
    description: "Hit points and natural armour rating are the M.D.C.; gargoyles become mega-damage beings on Rifts Earth. In S.D.C. settings a gargoyle has 1D6x10 + P.E. Hit Points, 2D4x10 S.D.C. and an A.R. of 14 (Hades printed 35)."
  - name: "Natural Combat"
    description: "Five attacks per melee, +1 at levels 2, 5, 8, 12 and 15 (Hades printed 35; World Book 5 prints no increase). Damage is per Supernatural P.S. plus: +1D6+4 M.D. for a claw strike; a tail strike is the same as a punch; a bite does 3D6 M.D.; or by weapon (Hades printed 35). World Book 5 printed: restrained claw 4D6 S.D.C. plus P.S. bonus, full strength claw, punch or kick 3D6 M.D. (4D6 at P.S. 31 or higher), power punch 6D6 M.D., tail 2D6 M.D., bite 2D6 M.D. World Book 5 also gives a flying tackle - 2D6 M.D., a 75% chance of knocking the target down, costing them one attack and initiative, and counting as two attacks - which Hades omits; it is kept."
  - name: "Flight Bonuses"
    description: "+4 to dodge while in flight (World Book 5; Hades printed 35 omits it, and it is kept). Conditional, so it is prose rather than a stored bonus; the +2 dodge that applies always is stored."
  - name: "Psionics"
    description: "I.S.P. 1D4x10 + the M.E. attribute number (Hades printed 35; World Book 5: 1D4x10), with meditation, mind block, presence sense, sense magic, telepathy, resist hunger, resist fatigue and resist thirst. Equal to a 6th level psychic."
extraction_notes: |
  - UPDATED TO RIFTS DIMENSION BOOK 10: HADES, printed 34-35, on 2026-12-04
    (pal/data/hades-updates). Standing ruling of 2026-12-03: the newest book
    in the same system wins and the old figure is noted beside it; DB10 ruling
    of 2026-12-03: the held gargoyles update in place. The row keeps its World
    Book 5 source_book and names the Hades page beside each change. Hades
    changed or added: alignment percentages; flying Spd 2D4x10+14; wingspan
    18-24 ft; P.P.E. 3D6 (World Book 5: 2D6); I.S.P. adds M.E.; S.D.C.-setting
    pools; +2 strike (World Book 5: +1), +1 disarm, +1 entangle, +4 pull
    punch, and the immunities; attacks +1 at levels 2, 5, 8, 12 and 15
    (stored in at_level); claw, tail and bite damage; flight, nightvision,
    climbing and regrowth figures; the skill list (Barter, Climb 95/90%,
    Horsemanship: Exotic 60/50%, Hunting, Land Navigation +30, Demongogian as
    the native tongue, Dragonese/Elven and Gobblely at +20 rather than 98%,
    Recognize Weapon Quality, W.P. Pole Arm, Spear and Chain); cybernetics
    not possible. Hades prints the same experience ladder, the Psi-Stalker''s,
    so xp_table did not move. NPC level is 1D6+1 (World Book 5: 1D4).
  - WHERE HADES OMITS A HELD FIGURE IT IS KEPT (row 13 ruling, 2026-12-04):
    Language: Gargoyle 98%, Intelligence +8%, the flying tackle, the +4 dodge
    in flight and the secondary-skill exclusion are World Book 5''s alone, and
    each says so where it is stored. So are the one-tenth-light vision and
    "equal to a 6th level psychic", which Hades printed 35 does not print.
  - DEMONGOGIAN HAS NO PRINTED PERCENTAGE. Hades names it as the native tongue
    and gives no figure; it is stored at 98%, the figure the held native
    tongue (Language: Gargoyle) carried.
  - Triax and the NGR, printed 197-199, under the heading *Optional Player
    Characters*. One of five gargoyle R.C.C.s in this book.
  - THIS ENTRY AND THE GURGOYLE''S ARE ONE ENTRY IN WORLD BOOK 5 AND TWO ROWS
    HERE. Printed 198 heads them together and then states them separately at
    every point that matters: two attribute lines, two M.D.C. formulas, two
    horror factors, two running speeds, two leap distances, and a skills list
    that diverges by species. Hades prints them as two entries.
  - AN ABSENT LADDER ON PRINTED 224 IS NOT A VERDICT HERE. None of the five
    gargoyle R.C.C.s has one there, and each states outright that player
    characters use another class''s table - this one the psi-stalker''s, which
    resolves in this catalog as `psi-stalker` and `wild-psi-stalker`. That is
    affirmative language about playability, and the section heading on printed
    197 calls them optional player characters. The psi-stalker ladder is stored,
    copied 2026-09-26 from psi-stalker (RUE printed 295); Nate, 2026-09-26: a class whose book says to use another class''s experience table copies that class''s ladder.
  - `Language: Gargoyle` IS A CATALOG ROW created by the World Book 5 batch. It
    is one of the two new skills the survey''s diff found on printed 155, the
    other being Language: Brodkil, which no class in that book grants.
  - RELATED AND SECONDARY SKILLS NORMALLY COME FROM THE O.C.C. AND THIS R.C.C.
    GRANTS SECONDARY SKILLS ANYWAY, because the book does: these are optional
    player characters played AS the race, with no occupation, so the R.C.C.''s
    own list is all they get. It grants no O.C.C. Related Skills and that
    absence is correct.
  - THE SECONDARY-SKILL EXCLUSION IS NOT ENFORCED. World Book 5 allows six from
    any category except electrical, mechanical, medical and science.
    `secondary_skills` takes a count and a schedule; a category restriction on
    it is not a shape the block has, and a category `bonus` there is a parse
    error by design. The exclusion is in the block''s note, where the player
    sees it at the pick.
  - THE FLYING SPEED IS NOT STORED. Spd is one attribute and it holds the
    running speed of 5D6; the flying speed of 2D4x10+14 is in the natural
    abilities and the restrictions. Same for the +4 to dodge while in flight,
    which is conditional and therefore prose by rule - the +2 dodge that
    applies always is stored.
  - `psionics.type` IS DELIBERATELY ABSENT. World Book 5 names eight powers and
    says the creature is "equal to a 6th level psychic", which is a power level
    rather than one of the minor/major/master tiers, and it states no psionic
    save target of its own. Writing a tier here would invent one; the +1 to
    save vs psionic attacks the entry DOES print is stored as a save bonus.
---

# Gargoyle

## Lore

Gargoyles are huge demonic-looking creatures, giant lizard-like humanoids with massive bat wings, a sharp-toothed maw, dark green or grey-green skin and blazing yellow eyes. The reptilian appearance is deceptive: though they are hatched from eggs, they are warm-blooded. Their grim visage appears in legends throughout Earth''s history, which means they have visited this planet before.

Although considered demons, they are creatures from another dimension. They have a pack mentality and travel in vast flocks. In days past one rarely met more than a pair on Earth; since the coming of the rifts they are all too common, especially in Europe and China. Vast legions have joined forces with other supernatural and alien beings to create scattered kingdoms across Spain, France, Italy, Austria, Germany, Poland, Czechoslovakia, Hungary, Romania and Russia, and they war constantly against the New German Republic.

Gargoyles have a low intelligence and tend to rely on brute strength, natural powers and superior numbers - but they are not stupid, and they can be treacherous and are always ruthless. They are instinctively aggressive predators who work as individuals, in small groups, and as part of a large flock. They love to fight and will die with a toothy grin etched across their lips. Part of the pack mentality is to secure a territory, mate and expand, so their presence could spell disaster for Earth if the population is not held in check.

Gargoyles prefer heavy weapons - rail guns, pulse rifles, particle beam and plasma weapons - and both they and gurgoyles have a special fondness for vibro-blades, rune weapons and whips or chain weapons. Both are carnivores who feast on the flesh of any living creature that falls prey to them, from cattle to humans.

Males and females look nearly identical; females tend to be a little less muscular, have small horns and look a little softer. They are hatched from eggs and are not mammals, so females have no breasts, and none have nipples or a belly button.

In Hades, gargoyles are Sub-Demons: archaic supernatural beings who predate the true demons, rank below the Lesser Demons and barely above slaves, and serve the Lords of Hades as front-line troops, guards and enforcers.

## Playing a Gargoyle

Most gargoyles are anarchist or evil. Their anarchist society, predatory instincts and philosophy of "might makes right" leave little room for a good alignment to develop. Those who persist in being good are either reclusive individuals of the lowest social rank in the flock, or rogues who leave or are thrown out.

A gargoyle of good or anarchist alignment can join forces with humans and D-bees, but it will lead to hardship. Most Europeans loathe all gargoyles regardless of alignment or past good deeds, and many have adopted an attitude of shoot first and don''t bother with questions. Few Europeans other than gypsies and foreigners will ever trust a gargoyle; merchants will not sell to them, and people will spit in their faces rather than give them the time of day. Anyone who associates with them is regarded as the worst kind of scum. Asians share the sentiment. Gargoyles are far less feared and hated in North and South America, Canada and Africa, and in Atlantis, the New Phoenix Empire and other monster-dominated kingdoms they are welcomed and treated with respect.

Other gargoyles view a character who associates with humans, or who has a good alignment and a regard for all life, as weak, stupid and inferior. Evil and warlike gargoyles may call such a character a traitor and a coward, which leads to duels - and, if the character loses, to enslavement, imprisonment, torture or death.

## GM Notes

Gargoyles and gurgoyles are always loyal to their tribe or flock, even when that community has been adopted and is composed mostly of non-gargoyles. They work very well in a small team, and especially well under a gargoyle lord or a powerful supernatural being.

They do not get along with most true supernatural beings: they hate vampires, and detest ghouls and devilkins. The Gargoyle Empire has broken that rule and freely associates with most monster races other than vampires, which other gargoyles regard as a disturbing anomaly. They are especially friendly toward trolls and other giants, mutant animals and lesser demons, and many work for the Splugorth as guardians, scouts and slavers.

Hades printed 34-35: habitat is Hades, Rifts Earth, other Earth dimensions, the Three Galaxies, the Palladium World and elsewhere, preferring mountains, canyons and forests. They serve their own kind, gargoyle lords and mages and the Lords of Hades, and also other supernatural beings, dark gods, Shifters and Summoners; the Splugorth command a few million, and gargoyles fought for Tolkeen in the Coalition War. They see Brodkil as rivals, detest the minions of Dyval - especially devilkins, Dire Harpies and Beasts - and dislike those who use magic and words rather than fists and weapons.

In most cases a gargoyle could never create, build or repair a device as simple as a flashlight - but they know how to use and maintain one, and they understand its function, value and danger well enough to respond appropriately. The Gargoyle Empire has added mega-damage weapons and armour to its arsenal: rail guns, laser rifles, vibro-blades, Kittani plasma weapons, explosives, the occasional vehicle, cybernetic implants, bionic limbs and weapons, M.O.M. conversions, power armour and robot vehicles. Hades printed 35 says cybernetics and bionics are not possible for a gargoyle; World Book 5''s account of the Empire''s implants is kept as written.

As a slave in the gladiatorial arena a gargoyle commands 75,000 to 150,000 credits.
',
       updated_at = datetime('now')
 WHERE class_id = 'gargoyle'
   AND instr(markdown, 'Alignment: typically anarchist or evil, but can be any.') > 0
   AND length(markdown) = 12667;

-- == gurgoyle ==
UPDATE imported_classes
   SET markdown = '---
id: gurgoyle
name: Gurgoyle
system: rifts
source_book: Rifts World Book 5: Triax and the NGR p.197-199
category: rcc
tags: [combat, psionics]
xp_table: [0, 2051, 4101, 8251, 16501, 24601, 34701, 49801, 69901, 95001, 130101, 180201, 230301, 280401, 340501]
attribute_dice:
  IQ: "2d6"
  ME: "3d6"
  MA: "2d6"
  PS: "2d6+24"
  PP: "2d6+18"
  PE: "2d6+18"
  PB: "2d6"
  Spd: "6d6+12"
mdc_base: "1d4x100+42"
ppe_base: "2d6"
bonuses:
  combat: { attacks_base: 5, initiative: 2, strike: 2, parry: 2, dodge: 2, disarm: 1, entangle: 1, pull_punch: 4 }
  saves: { psionics: 1, horror_factor: 10 }
  at_level:
    - { level: 3, combat: { attacks: 1 } }
    - { level: 7, combat: { attacks: 1 } }
    - { level: 9, combat: { attacks: 1 } }
    - { level: 13, combat: { attacks: 1 } }
psionics:
  isp_base: "M.E. + 1d4x10"
  powers: ["Meditation", "Mind Block", "Presence Sense", "Sense Magic", "Telepathy", "Resist Hunger", "Resist Fatigue", "Resist Thirst"]
  powers_starting: 0
skills:
  occ_skills:
    - { name: "Language: Demongogian", base: 98, per_level: 0, note: "Native tongue (Hades printed 36). No percentage is printed; stored at 98%, the figure the held native tongue carried." }
    - { name: "Language: Dragonese", base: 70, per_level: 5, note: "+20% (Hades printed 36; World Book 5: 98%). The book prints it as Dragonese/Elven." }
    - { name: "Language: Gobblely", base: 70, per_level: 5, note: "+20% (Hades printed 36; World Book 5: 98%)." }
    - { choose: 2, from: ["Language: Other"], bonus: 10, note: "Two other languages of choice (+10%). Taken once per language - the picker asks which." }
    - { name: "Language: Gargoyle", base: 98, per_level: 0, note: "At 98%. World Book 5 only: Hades printed 36 omits it, and the row 13 ruling keeps an omitted held figure." }
    - { name: "Barter", base: 42, per_level: 4, note: "+12% (Hades printed 36)." }
    - { name: "Climbing", base: 98, per_level: 5, note: "98/95% (Hades printed 36; World Book 5: +10%)." }
    - { name: "Detect Ambush", base: 40, per_level: 5, note: "+10%" }
    - { name: "Detect Concealment", base: 35, per_level: 5, note: "+10%" }
    - { name: "Escape Artist", base: 40, per_level: 5, note: "+10%. World Book 5 only: Hades printed 36 omits it, and the row 13 ruling keeps an omitted held figure." }
    - { name: "First Aid", base: 50, per_level: 5, note: "+5%" }
    - { name: "Forced March", base: 0, per_level: 0, note: "Hades printed 36." }
    - { name: "Horsemanship: Exotic Animals", base: 70, per_level: 5, note: "70/50% (Hades printed 36)." }
    - { name: "Hunting", base: 0, per_level: 0, note: "Hades printed 36." }
    - { name: "Intelligence", base: 40, per_level: 4, note: "+8%. World Book 5 only: Hades printed 36 omits it, and the row 13 ruling keeps an omitted held figure." }
    - { name: "Prowl", base: 35, per_level: 5, note: "+10%" }
    - { name: "Recognize Weapon Quality", base: 45, per_level: 5, note: "+20% (Hades printed 36)." }
    - { name: "Swimming", base: 60, per_level: 5, note: "+10%. The gargoyle takes the same skill at MINUS 10%." }
    - { name: "Tracking (people)", base: 35, per_level: 5, note: "Track people (+10%); the catalog files this row as Tracking (people)." }
    - { name: "Wilderness Survival", base: 45, per_level: 5, note: "+15%" }
    - { name: "W.P. Sword", base: 0, per_level: 0 }
    - { name: "W.P. Pole Arm", base: 0, per_level: 0, note: "Hades printed 36." }
    - { name: "W.P. Spear", base: 0, per_level: 0, note: "Hades printed 36." }
    - { choose: 1, categories: ["Weapon Proficiencies"], note: "W.P. one energy weapon of choice." }
    - { choose: 2, categories: ["Weapon Proficiencies"], note: "Two additional W.P.s of choice (any)." }
  secondary_skills:
    count: 6
    note: "Six additional secondary skills. World Book 5 excludes electrical, mechanical, medical and science and allows no skill bonuses; Hades printed 36 prints no exclusion. The exclusion is kept and not enforced - see extraction_notes."
restrictions:
  - "Horror Factor: 14."
  - "Alignment: any, but Anarchist (30%), Miscreant (20%), Diabolic (15%) and Aberrant (25%) are typical (Hades printed 36; World Book 5: typically anarchist or evil)."
  - "Size: 8 to 12 feet tall (2.4 to 3.6 m), weight 800 to 1000 pounds (360 to 450 kg)."
  - "Average life span: 300 to 500 years, and some have lived a thousand."
  - "Only gargoyle mages can learn magic. A gurgoyle has P.P.E. and no spells."
  - "NO FLIGHT. Gurgoyles are the wingless version of the gargoyle; they leap 40 feet (12.2 m) high or across, where a winged gargoyle leaps 100 and glides."
  - "Cybernetics and bionics: not possible (Hades printed 36)."
  - "Vulnerability: obedient foot soldiers who lack resourcefulness and military expertise; without a strong leader they break rank and are easily divided or defeated (Hades printed 36)."
  - "Always submissive and loyal to gargoyle mages, lords, and their winged brothers the gargoyles."
natural_abilities:
  - name: "Leaping"
    description: "Leaps 40 feet (12.2 m) high or across. A gurgoyle has no wings and cannot fly."
  - name: "Nightvision"
    description: "2000 feet (610 m) (Hades printed 36). World Book 5: can see in one-tenth the light a human needs."
  - name: "Hawk-Like Day Vision"
    description: "Can see a football-sized target (0.3 m) up to two miles (3.2 km) away."
  - name: "Prehensile-Strength Tail"
    description: "The tail is not prehensile, but is agile and strong enough to strike or trip an opponent. A tail strike does half the damage of a punch (Hades printed 36; World Book 5: 2D6 M.D.)."
  - name: "Climbing"
    description: "Navigates and climbs rocks and mountainous terrain of no more than a 75 degree angle at FULL Spd, runs across ledges and beams a few inches wide at two-thirds Spd, and scales sheer vertical cliffs and walls at half speed (Hades printed 36)."
  - name: "Bio-Regeneration"
    description: "Regenerates 4D6 M.D. every hour, and completely regrows a lost ear, horn, tail, finger, hand or foot in 48 hours, and an arm, leg, eye, tongue or jaw in 96 hours (Hades printed 36)."
  - name: "Resistances"
    description: "Impervious to fire and heat, though magic fire does full damage; resistant to cold (half damage); impervious to disease and most poisons and toxins that are not magical (Hades printed 36)."
  - name: "Mega-Damage Being"
    description: "Hit points and natural armour rating are the M.D.C.; gurgoyles become mega-damage beings on Rifts Earth. In S.D.C. settings a gurgoyle has 1D6x10 + P.E. Hit Points, 1D6x10+40 S.D.C. and an A.R. of 12 (Hades printed 36)."
  - name: "Natural Combat"
    description: "Five attacks per melee, +1 at levels 3, 7, 9 and 13 (Hades printed 36; World Book 5 prints no increase). Damage is per Supernatural P.S. plus: +1D6 M.D. for a claw strike; a tail strike is half a punch; a bite does 2D6 M.D.; or by weapon (Hades printed 36). World Book 5 printed: restrained claw 4D6 S.D.C. plus P.S. bonus, full strength claw, punch or kick 3D6 M.D. (4D6 at P.S. 31 or higher), power punch 6D6 M.D., tail 2D6 M.D., bite 2D6 M.D. The flying tackle in World Book 5''s shared entry is the gargoyle''s, and a gurgoyle cannot perform it."
  - name: "Psionics"
    description: "I.S.P. 1D4x10 + the M.E. attribute number (Hades printed 36; World Book 5: 1D4x10), with meditation, mind block, presence sense, sense magic, telepathy, resist hunger, resist fatigue and resist thirst. Equal to a 6th level psychic."
  - name: "Soldier of the Horde"
    description: "Gurgoyles are the foot soldiers of the invading hordes: excellent warriors, ruthless in combat, familiar with energy weapons, and the ones who wear plate body armour and operate the newly developed power armour and giant robots. Some non-human kingdoms manufacture energy weapons for them."
extraction_notes: |
  - UPDATED TO RIFTS DIMENSION BOOK 10: HADES, printed 35-37, on 2026-12-04
    (pal/data/hades-updates). Standing ruling of 2026-12-03: the newest book
    in the same system wins and the old figure is noted beside it; DB10 ruling
    of 2026-12-03: the held gargoyles update in place. The row keeps its World
    Book 5 source_book and names the Hades page beside each change. Hades
    changed or added: alignment percentages; Spd 6D6+12 (World Book 5:
    6D6+10); M.D.C. 1D4x100+42 (World Book 5: 1D4x100); I.S.P. adds M.E.;
    S.D.C.-setting pools; +2 strike (World Book 5: +1), +1 disarm, +1
    entangle, +4 pull punch, and the immunities; attacks +1 at levels 3, 7, 9
    and 13 (stored in at_level); claw, tail and bite damage; nightvision,
    leap, climbing and regrowth figures; the skill list (Barter, Climb
    98/95%, Forced March, Horsemanship: Exotic 70/50%, Hunting, Demongogian
    as the native tongue, Dragonese/Elven and Gobblely at +20 rather than
    98%, Recognize Weapon Quality, W.P. Pole Arm and Spear); cybernetics not
    possible. Hades prints the same experience ladder, the Psi-Stalker''s, so
    xp_table did not move. NPC level is 1D6 (World Book 5: 1D4).
  - WHERE HADES OMITS A HELD FIGURE IT IS KEPT (row 13 ruling, 2026-12-04):
    Language: Gargoyle 98%, Escape Artist +10%, Intelligence +8% and the
    secondary-skill exclusion are World Book 5''s alone, and each says so
    where it is stored. So are the one-tenth-light vision and "equal to a
    6th level psychic", which Hades printed 36 does not print.
  - DEMONGOGIAN HAS NO PRINTED PERCENTAGE. Hades names it as the native tongue
    and gives no figure; it is stored at 98%, the figure the held native
    tongue (Language: Gargoyle) carried.
  - Triax and the NGR, printed 197-199, under the heading *Optional Player
    Characters*. SPLIT FROM THE GARGOYLE, which shares its entry in World Book
    5: printed 198 heads the two together and then states them separately at
    every point that matters - two attribute lines, two M.D.C. formulas, two
    horror factors, two running speeds, two leap distances, and a skills list
    that diverges by species. Swim is +10% here against the gargoyle''s MINUS
    10%. The survey called this split before the import; Hades prints the two
    as separate entries.
  - THE GURGOYLE HAS NO WINGS, so the gargoyle''s flight, its 100 foot gliding
    leap, its +4 to dodge in flight and its flying tackle are all absent here.
    Its Spd of 6D6+12 is a plain running speed with no second figure behind it,
    which is the one place this row is simpler than its sibling.
  - THE BOOK WRITES ITS ATTRIBUTE DICE AS "24+2D6" AND THE APP''S GRAMMAR IS
    "2d6+24". The same distribution, written the way `rollAttribute` parses;
    written the book''s way round, `class-check` rejects it as neither dice nor
    a fixed number and says the roller would silently substitute 3d6.
  - An absent ladder on printed 224 is not a verdict: this R.C.C. states that
    player characters use the psi-stalker''s table, which resolves in this
    catalog. It is stored, copied 2026-09-26 from psi-stalker (RUE printed 295); Nate, 2026-09-26: a class whose book says to use another class''s experience table copies that class''s ladder.
  - The secondary-skill exclusion (any category except electrical, mechanical,
    medical and science) is not enforced; `secondary_skills` takes a count and
    a schedule and no category restriction. It is in the block''s note.
  - `psionics.type` is deliberately absent, for the reason recorded on the
    Gargoyle: "equal to a 6th level psychic" is a power level rather than a
    minor/major/master tier, and the entry states no psionic save target of its
    own. The +1 to save vs psionic attacks it DOES print is stored.
---

# Gurgoyle

## Lore

Gurgoyles are somewhat smaller, wingless versions of gargoyles. They are equally vicious and serve as the foot soldiers of the invading hordes - excellent warriors, ruthless in combat, and familiar with the use of energy weapons. Some of the non-human kingdoms actually manufacture energy weapons for them. It is the gurgoyles who wear plate body armour and who operate the newly developed power armour and giant robots.

Gurgoyles are always submissive and loyal to gargoyle mages, lords and their winged brothers, the gargoyles. Both gurgoyles and gargoyles are carnivores who feast on the flesh of any living creature that falls prey to them, from cattle to humans. Both have a special fondness for vibro-blades, rune weapons and whips or chain weapons. Although gurgoyles and gargoyles possess some psychic abilities, only the gargoyle lords and mages possess great magic or psionic power.

Like the gargoyle, the gurgoyle is a creature from another dimension rather than a true demon, hatched from an egg but warm-blooded, with a pack mentality and a loyalty to its flock that survives even when that flock has been adopted and is composed mostly of non-gargoyles.

## GM Notes

Everything the Gargoyle''s GM notes say about how Europeans treat gargoyles applies to the gurgoyle: most Europeans loathe them regardless of alignment, merchants will not sell to them, and anyone who associates with them is regarded as scum. Asians share the sentiment; the Americas, Canada and Africa care far less, and Atlantis and the New Phoenix Empire welcome them.

Gurgoyles are the ones who actually use the Gargoyle Empire''s technology - the plate armour, the power armour and the giant robots - even though no gurgoyle could build or repair any of it. They know how to use and maintain a device, and they understand its function, value and danger well enough to respond appropriately. Hades printed 36 says cybernetics and bionics are not possible for a gurgoyle.

Hades printed 36-37: habitat is Hades, Rifts Earth, other Earth dimensions, the Three Galaxies, the Palladium World and elsewhere, preferring mountains, canyons and subterranean places. Besides gargoyle mages and lords they serve other supernatural beings, dark gods, Shifters, Summoners and mages, and mortals who are natural military leaders or powerful warriors; the Splugorth command a few million, and gurgoyles fought in the Siege on Tolkeen. They hate vampires, see Brodkil as rivals, detest the minions of Dyval - especially deevils, devilkins and Gorgons - and dislike those who use magic and words rather than fists and weapons.
',
       updated_at = datetime('now')
 WHERE class_id = 'gurgoyle'
   AND instr(markdown, 'Alignment: typically anarchist or evil, but can be any.') > 0
   AND length(markdown) = 8814;

-- Read the result back. A guard that matched nothing must fail here, not pass.
SELECT 'all 3 classes carry their new text' AS assertion, count(*) AS got, 3 AS want
  FROM imported_classes
 WHERE (class_id = 'gargoylite' AND instr(markdown, 'UPDATED TO RIFTS DIMENSION BOOK 10: HADES, printed 32-34') > 0)
    OR (class_id = 'gargoyle' AND instr(markdown, 'UPDATED TO RIFTS DIMENSION BOOK 10: HADES, printed 34-35') > 0)
    OR (class_id = 'gurgoyle' AND instr(markdown, 'UPDATED TO RIFTS DIMENSION BOOK 10: HADES, printed 35-37') > 0);
SELECT 'none still carries the sentence it replaced' AS assertion, count(*) AS got, 0 AS want
  FROM imported_classes
 WHERE (class_id = 'gargoylite' AND instr(markdown, 'Alignment: typically anarchist, but can be any.') > 0)
    OR (class_id = 'gargoyle' AND instr(markdown, 'Alignment: typically anarchist or evil, but can be any.') > 0)
    OR (class_id = 'gurgoyle' AND instr(markdown, 'Alignment: typically anarchist or evil, but can be any.') > 0);
SELECT 'no CR in any of them' AS assertion, count(*) AS got, 0 AS want
  FROM imported_classes
 WHERE class_id IN ('gargoylite', 'gargoyle', 'gurgoyle') AND instr(markdown, char(13)) > 0;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~456-hades-gargoyle-classes-fix.sql');
