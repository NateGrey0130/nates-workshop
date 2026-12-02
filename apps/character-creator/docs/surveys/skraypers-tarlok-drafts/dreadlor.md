---
id: dreadlor
name: Dreadlor
system: rifts
source_book: Rifts Dimension Book 4: Skraypers p.23-26
category: rcc
tags: [combat, hunter, evil]
men_of_arms: false
attribute_dice: { IQ: "1d6+3", ME: "2d6", MA: "2d4", PS: "3d6+32", PP: "1d6+21", PE: "1d6+20", PB: "1d4", Spd: "2d6+128" }
hit_points_base: "P.E. x3"
mdc_from_hp_sdc: true
ppe_base: "1d6x10"
horror_factor: 15
psionics_allowed: false
ignores_style_attacks: true
xp_table: [0, 2401, 4801, 9601, 19001, 27001, 37001, 52001, 72001, 96001, 131001, 180001, 229001, 278001, 337001]
bonuses:
  combat: { attacks_base: 5, initiative: 4, pull_punch: 4, roll: 3, strike: 2 }
  saves: { horror_factor: 7 }
  pools: { sdc: 300 }
  at_level:
    - { level: 3, combat: { attacks: 1 } }
    - { level: 6, combat: { attacks: 1 } }
    - { level: 9, combat: { attacks: 1 } }
    - { level: 12, combat: { attacks: 1 } }
    - { level: 15, combat: { attacks: 1 } }
skills:
  occ_skills:
    - { name: "Radio: Basic", base: 45, per_level: 5 }
    - { name: "Mathematics: Basic", base: 45, per_level: 5 }
    - { name: "Language: Native Tongue", base: 80, per_level: 0, note: "Speaks and understands Tarlok at 80%." }
    - { name: "Literacy: Native Language", base: 50, per_level: 2, note: "Reads Tarlok at 50% +2% per level of experience." }
    - { name: "Military Etiquette", base: 35, per_level: 5 }
    - { name: "Camouflage", base: 25, per_level: 5, note: "+5%" }
    - { name: "Detect Ambush", base: 40, per_level: 5, note: "+10%" }
    - { name: "Land Navigation", base: 46, per_level: 4, note: "+10%" }
    - { name: "Track & Trap Animals", base: 35, per_level: 5, note: "Track Animals (+15%)." }
    - { name: "Tracking (people)", base: 45, per_level: 5, note: "Tracking (humanoids; +20%)." }
    - { name: "Wilderness Survival", base: 60, per_level: 5, note: "+30%" }
    - { name: "Streetwise", base: 26, per_level: 4, note: "+6%" }
    - { name: "Climbing", base: 50, per_level: 5, note: "+10%" }
    - { name: "Prowl", base: 30, per_level: 5, note: "+5%" }
    - { name: "Swimming", base: 50, per_level: 5 }
    - { name: "W.P. Blunt", base: 0, per_level: 0 }
    - { choose: 1, categories: ["Weapon Proficiencies"], note: "W.P.: one ancient weapon of choice." }
    - { name: "W.P. Energy Rifle", base: 0, per_level: 0 }
  secondary_skills:
    count: 2
    categories: ["Domestic", "Technical", "Wilderness", "Weapon Proficiencies"]
equipment_starting:
  - { item_id: "e-clip", qty: 10, note: "Ten E-clips for the energy rifle of choice." }
  - { item_id: "utility-belt", qty: 1 }
  - { item_id: "backpack", qty: 1 }
  - { item_id: "hand-held-communicator", qty: 1 }
  - { item_id: "canteen", qty: 1 }
natural_abilities:
  - { name: "Monster Tarlok Body", description: "Taller, leaner and quicker than a Tarlok, with natural armor plates thicker than a Tarbull's, a large flat shoulder plate, 6-8 dagger-like neck spines, a long head fin, armored forearms that cover the hands to the three clawed fingers, and long three-piece raptor legs with clawed toes. 12 feet (3.6 m) erect, 6-7 feet crouching, 500-700 pounds. P.S. and P.E. are supernatural in any setting. Hit Points are P.E. x3 +1 per year of age; the main body is 300 S.D.C./M.D.C. +50 per fifty years of age over 50, and in a Mega-Damage setting the Hit Points count as M.D.C. on the main body. By location: head 100*, head fin 100*, body spines 40* each (8-14), clawed fingers 15* each (3 per hand), forearms 125* each, legs 200 each; those marked * can only be hit by a called shot at -4 (fingers -7). Spd 2D6+128 is roughly 90 mph (148 km)." }
  - { name: "Leaping", description: "Leaps up to 40 feet (12.2 m) high and 60 feet (18.3 m) lengthwise; +25% with a running start." }
  - { name: "Hunter's Senses", description: "Track by smell alone 56% +2% per level of experience (+10% following a blood scent or other strong smell). Recognize the scent of an enemy race 40% +2% per level (-10% to recognize a specific individual)." }
  - { name: "Tarlok Features", description: "All the Special Tarlok R.C.C. Features and Abilities of the Tarlok Warrior (natural armor, two hearts, dual respiration, Sleg healing and the rest), with the Dreadlor's own figures above where they differ. The center finger is not a king finger. Cybernetic implants and prosthetics are torn out." }
special_abilities:
  - { name: "Instinctive Combat", description: "No hand to hand skill; the Dreadlor fights by instinct. Automatic Dodge. Bite 4D6 damage (S.D.C./H.P. or M.D.). Claw strike 3D6 plus normal P.S. damage. Kick 2D6 plus normal P.S. damage. Critical strike from behind, by surprise or on a natural, unmodified 18, 19 or 20. Death Blow: double damage direct to Hit Points (or triple M.D. that cannot be healed except by magic for 24 hours) on an announced attempt to kill and on a natural, unmodified 18, 19 or 20; uses two melee attacks whether or not it succeeds. The armored forearm is used as a bludgeon." }
  - { name: "Mutant Super Abilities", description: "Roll percentile: 01-51 no super abilities; 52-98 superpowered, roll (or pick) on the common table; 99-00 other super abilities, either two minor or one major of choice, never psionics. Common table: 01-10 minor Healing Factor and Nightstalking; 11-20 minor Extraordinary Speed and Advanced Sight; 21-30 minor Energy Resistance and Energy Expulsion: Energy; 31-40 major Invisibility; 41-50 major Energy Absorption; 51-60 major Growth; 61-70 major Sonic Power; 71-80 major Super-Energy Expulsion; 81-90 major Disruptive Touch; 91-00 major Teleport. Without Heroes Unlimited the G.M. may substitute other abilities or ignore this table." }
  - { name: "Bond to the Dreadmaster", description: "A Dreadlor takes the first person it sees on leaving the cocoon (it gravitates to psychics) as parent and life-master, a Dreadmaster, and obeys only him. Separated, it completes its last order and waits at a set point; after 36 hours it grows agitated, after 72 it stops eating, and only one third accept a new master. If it witnesses the master's death: about one third go berserk; 50% collapse into despair and die within 1D6 weeks; one third flee to the rendezvous and may accept a new master; 17% go slaughterhouse, rampaging against everyone resembling the killers and living as feral hunters." }
trackable_resources: []
restrictions:
  - "Alignment: generally miscreant or diabolic evil."
  - "Created only by the Dreadlor Metamorphosis: impaired Tarlok infants (or fetuses) genetically rebuilt in a five-year cocoon process; low intelligence, animal instincts and little personality. Never becomes a Teklok."
  - "Magic: none. Psionics: none. P.P.E. 1D6x10."
  - "Never wears body armor except in outer space; prefers tooth and claw, likes blunt and blade weapons, and uses energy rifles when its Dreadmaster directs. Also carries one blunt weapon and one blade weapon (energy types allowed), and a loincloth or shorts. Kept apart from the general population; maximum rank not applicable."
  - "Lives about as long as a Tarlok in theory, but most die in combat before 100 and none is known past 142. Never exceeds 10th level."
extraction_notes: "Rifts Dimension Book 4: Skraypers printed 23-26 (cache p023-p026, page_offset 0, OCR of a scan); every number checked against renders of printed 23-26 and 160, which agreed. The Dreadlor heading is printed 23, its stat block 25-26. Hit Points P.E. x3 +1 per year of age: the age part is not stored, because the book gives no age roll for a Dreadlor (grown in five years, most die before 100); the main body 300 is an S.D.C. pool bonus and, by the page's M.D.C. conversion note ('same as the average Tarlok male'), H.P. and S.D.C. combine into M.D.C. Its +50 per fifty years over 50 is prose. Attacks 5 +1 at 3, 6, 9, 12, 15 with no hand to hand skill (ignores_style_attacks). Automatic Dodge, the bite, claw and kick, critical strike and Death Blow are prose under Instinctive Combat. The super-ability table nests a second table and is prose; the catalog super_abilities rows are not granted by roll. Horror Factor 15, +1 at levels 6 and 15 (prose). Secondary skills 1D4 stored as 2, limited to Domestic, Technical, Wilderness and W.P. Track Animals is Track & Trap Animals; Tracking (humanoids) is Tracking (people). Reads Tarlok 50% +2% per level is Literacy: Native Language at base 50, per_level 2. Playable by Nate's ruling of 2026-12-02 (the page does not mark it NPC-only); the evil tag follows the alignment line. Average NPC level 1D4+2. Experience: the printed 160 'Nazeer & Dreadlor' table, stored as each band's lower bound; the page's never-above-10th-level limit is prose."
---

## Lore

Dreadlor are the Monster Tarlok: impaired Tarlok children who would once have been mercifully killed, given instead to Shertar geneticists who rebuild them in a five-year cocoon into hunter-killers with raptor legs, near-impenetrable plating and primal instincts. Their creators believe they recapture the savage essence of the Tarlok of 300,000 years ago. About half manifest super abilities. They number about one for every thousand grunts, are kept apart from the general population, and are bonded for life to the Dreadmaster who commands them.

## GM Notes

Average NPC level 1D4+2, never above 10th. A Dreadlor that has gone slaughterhouse attacks anyone resembling its master's killers, including other Tarlok who interfere.
