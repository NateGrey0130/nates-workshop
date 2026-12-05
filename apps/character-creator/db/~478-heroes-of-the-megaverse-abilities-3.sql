-- Rifts Dimension Book 15: Heroes of the Megaverse, 101 Random Super
-- Abilities, printed 53-60: the third batch of the 101, Magic: Death
-- through Regenerative Healing (35 abilities, all major).
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~478-heroes-of-the-megaverse-abilities-3.sql
--
-- THE RULINGS. Nate, 2026-12-03 (DB15): import every ability into the shared
-- pool, a colliding name suffixed; tier major, except the two entries headed
-- Minor; system NULL, the value ~405 gave every super ability so any game's
-- character can hold one; a name analogue is a new row, not a merge. Not
-- taken: a variant note on the held row.
--
-- THE DIFF. node scripts/catalog-diff.mjs --remote --table super_abilities,
-- 2026-12-05, 432 rows: 33 missing, 2 matched only by an alias. Those two
-- are Magic: Earth -> Control Elemental Force: Earth (Revised Heroes
-- Unlimited p.177) and Magic: Water -> Control Elemental Force: Water
-- (p.179): different powers (a spell list and P.P.E. here, elemental control
-- there). Both held rows stay as they are and this book's are new rows under
-- their own names, so no suffix is needed. No name collides exactly.
--
-- NAMES. From the book's Super Abilities Alphabetical Listing, printed 5,
-- not the headings, where the two differ: the headings Magic: Guardian and
-- Protector, Magic: Negation, Entropy and Chaos, Mind: Builder/Tinkerer,
-- Mind Over Matter, Power, Cosmic, Phoenix Effect; Can Not Die (conditional)
-- and Psychic Telekinesis Master are listed Magic: Guardian & Protector,
-- Magic: Negation, Entropy & Chaos, Mind: Builder/Tinker, Mind: Over Matter,
-- Power Cosmic, Phoenix Effect; Can Not Die (Conditional) and Psychic
-- Telekinetic Master.
--
-- TIER. None of these thirty-five is headed Minor; all are major.
--
-- STAT COLUMNS. No ability here prints one Range line governing the whole
-- power: ranges and damage sit inside sub-powers, so range, duration, damage
-- and saving_throw stay NULL. Granted spells (with their P.P.E. costs),
-- psionics (with their I.S.P. costs), skills, M.D.C., P.P.E., I.S.P. and
-- bonuses stay prose: the table has text columns only.
--
-- TEXT. Read off 130-dpi column renders of printed 53-60 (pdf index =
-- printed page), not the text layer, whose column order is scrambled on
-- these pages. Regenerative Healing runs onto printed 61 (its Bonuses and
-- Limitation), past this batch's 53-60, so that page was read for it alone;
-- Magic: Death opens on printed 53 below the tail of Magic: Control of
-- Elementals, which is batch 2's. Line-wrap hyphens rejoined between letters
-- only; trademark and registered signs folded away; italics and underlines
-- dropped. Indented skill lists are run together, comma-separated, each
-- printed item kept with its own bonus, and an item the book ends with a
-- full stop keeps it. The book's own slips are kept (tranfers in Magic:
-- Transforming & Transferal, Computer Programing in Mind: Deductive, Death
-- Trance with no cost in Magic: Negation, Entropy & Chaos, and the
-- Telekinetic Lift cost of 6 in Mind: Curious and Scientific against 8 in
-- Psychic Telekinetic Master). The percentile roll before each heading is
-- not part of the name.
--
-- CHECKED, 2026-12-05, independently of the draft: every description
-- compared word for word with the column-ordered text layer of printed 53-61
-- (read-columns.py), every difference then read off a 200-dpi render of the
-- page. Every difference was a text-layer misread (lthan, tum, poisonffoxin,
-- ID6xl0, JD4, 183m, spaced digits, column joins) or the line-end hyphen of
-- bio-regenerates; Deathword is printed Deathword (the text layer reads
-- Deathward). No figure, name or sentence of the draft disagreed with the
-- page, and nothing was changed. Each P.P.E. multiplier and per-level figure
-- matches its own ability. Names checked against the Alphabetical Listing,
-- printed 5; every first page and span against the pages the text is found
-- on. Nothing printed for this batch was skipped: the abilities numbered 43%
-- to 77% are these thirty-five, and 78% Shape Shifter: Dragon opens on
-- printed 61, the next batch's.
--
-- Keyed on name (UNIQUE), so a re-run is a no-op.

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Magic: Death', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.53', NULL, NULL, NULL, NULL, NULL, 'Not all Necromancers are evil or use their magic against people. Ours is one of the good guy practitioners of a magic that is easy to corrupt and misuse. The hero knows all Necromancy Spell Invocations levels 1-11 plus 1D4+1 additional Necromancy spells from levels 12 and 13, and all Bone Magic spells (see list and page number of descriptions on page 7 of the Rifts Book of Magic). Bonuses: +2 to Spell Strength (victims need to roll a 14 or higher to save), +1 to save vs magic, +3 to save vs voodoo magic, +2 to save vs possession, impervious to a vampire''s bite and can not be turned into a vampire/undead. P.P.E.: P.E. attribute number x10. +10 per level of experience. Note: The best reference for these spells is the Rifts Book of Magic.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Magic: Death');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Magic: Demons', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.53', NULL, NULL, NULL, NULL, NULL, 'The hero has the responsibility of using dark and dangerous Demon Magic for good. The character may have once been Anarchist or evil himself, or raised by dark forces, only to rebel against the darkness to become a champion of light. The character knows all Demon Magic spells (see pages 177-191 of Rifts Dimension Book 12: Dimensional Outbreak) plus the following: Armor Bizarre (15), Breathe Without Air (10), Expel Demons (35), Impervious to Fire (5), Life Blast (15), Mask of Deceit (15), See the Invisible (4), Shadow Meld (10), Tongues (12) and Words of Truth (15). Bonuses: +1 on Perception Rolls, +1 to Spell Strength (victims need to roll a 13 or higher to save), +3 to save vs demonic Charm and Seduction (no save against the charms and seduction attempts of mortals and other beings), and gives the hero the skills Lore: Demons & Monsters and Lore: Magic at 80% +1% per level of experience. P.P.E.: P.E. attribute number x10. +10 per level of experience. Note: The best reference for these and non-Demon Magic spells is the Rifts Book of Magic. Substitution: If you don''t own the Dimensional Outbreak book for Demon Magic, we recommend you consider picking up a copy because it offers a wealth of fun source material and is an important part of the Minion War. If that''s not possible, substitute the following: Spoiling Magic (all) and Necromancy spells levels 1-5, plus the specific spells listed above.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Magic: Demons');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Magic: Dimensions', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.53-54', NULL, NULL, NULL, NULL, NULL, 'The hero specializes in magic involving dimensions, dimensional travel and effects, time and opening dimensional portals. They include all Temporal Magic spells (see page 244 of the Rifts Book of Magic) plus the following: Astral Hole (120), Dimensional Portal (1,000), Dimensional Teleport (800), Dispel Magic Barriers (20), Energy Disruption (12), Mystic Portal (60), Plane Skip (65), Orb of Cold (6), Reality Flux (75), Realm of Chaos (70), Rift to Limbo (160), Rift Teleportation (200), Sanctum (390), Second Sight (20), Swallowing Rift (300), Swap Places (300), Teleport: Lesser (15), Teleport: Superior (600), Time Hole (210), Time Slip (20), Warped Space (90), and all Ley Line Magic spells (see list and page numbers of descriptions on page 7 of the Rifts Book of Magic). Bonuses: This character can cast any spell that involves opening a dimensional portal or traveling to another place (including Mystic Portal and Teleportation spells) at HALF the P.P.E. (some listed above), +2 on Perception Rolls involving dimensional anomalies, time and dimensional gateways of all kinds, +1 to Spell Strength (victims need to roll a 13 or higher to save), and +2 to save vs dimension/Temporal magic. P.P.E.: P.E. attribute number x12. +12 per level of experience. Note: The best reference for these spells is the Rifts Book of Magic.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Magic: Dimensions');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Magic: Dominion', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.54', NULL, NULL, NULL, NULL, NULL, 'The hero knows spells that can be used to influence, impair, confuse and control others. They include Banishment (65), Befuddle (6), Blind (6), Blinding Flash (1), Calling (8), Carpet of Adhesion (10), Charismatic Aura (10), Charm (8), Cloak of Darkness (6), Compulsion (20), Constrain Being (20), Control/Enslave Entity (80), Death Trance (1), Desiccate the Supernatural (50), Disharmonize (150), Distant Voice (10), Dominion (10), Ensorcel (400), Enemy Mind (100), Exorcism (30), Expel Demons (35), Fear (5), Force Bonds (25), Illusory Wall (15+), Influence the Beast (12), Light Healing (6), Locate (30), Luck Curse (40), Magic Net (7), Mask of Deceit (15), Multiple Image (7), Mute (50), Negate Poison/Toxin (5), Paralysis: Lesser (5), Remove Curse (140), Repel Animals (7), See Aura (6), Sheltering Force (20), Sleep (10), Sickness (50), Tame Beast (60), Tongues (12), Trance (10), Turn Dead (6), and Wisps of Confusion (40), plus 1D4 spells of choice from each level 1-4 of Spell Invocations. Bonuses: +2 to Spell Strength (victims need to roll a 14 or higher to save), and the hero is +2 to save vs illusions, +1 to save vs mind control of any kind, and +1 to save vs possession. P.P.E.: P.E. attribute number x10, +12 additional P.P.E. per level of experience. Note: The best reference for these spells is the Rifts Book of Magic.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Magic: Dominion');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Magic: Earth', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.54', NULL, NULL, NULL, NULL, NULL, 'The hero knows all Earth Elemental spells levels 1-7, plus 1D4 from level 8. Bonuses: +2 to Spell Strength, +4D6 to S.D.C. or M.D.C., and the hero''s strength is the equivalent of Robot P.S., unless the character already has a superior strength (use the better P.S.). P.P.E.: P.E. attribute number x10, +10 additional P.P.E. per level of experience. Note: The best reference for these spells is the Rifts Book of Magic.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Magic: Earth');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Magic: Fire', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.54', NULL, NULL, NULL, NULL, NULL, 'The hero knows all Fire Elemental spells levels 1-6, plus 1D4+1 from each subsequent level of Fire Elemental Magic through level 8. Bonuses: +1 to Spell Strength, impervious to normal fire, heat, and smoke, while magic fire and heat do half damage. P.P.E.: P.E. attribute number x10, +10 additional P.P.E. per level of experience. In the Alternative: If the player would prefer, his character can have all Living Fire Magic spells level 1-12 instead of the more traditional Warlock Elemental spells. Living Fire Magic is Russian in origin (see Rifts World Book 19: Mystic Russia or page 160 of Rifts Book of Magic). Note: The best reference for these spells is the Rifts Book of Magic.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Magic: Fire');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Magic: Guardian & Protector', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.54', NULL, NULL, NULL, NULL, NULL, 'The hero knows spells to shield, help and protect others - emphasis on protection. They include Armor of Ithan (10), Banishment (65), Breathe Without Air (5), Calm Storm (200), Chameleon (6), Chromatic Protection (10), Circle of Flame (10), Cleanse (6), Cloak of Darkness (6), Concealment (6), Constrain Being (20), Control/Enslave Entity (80), Cure Minor Disorder (10), Deflect (10), Desiccate the Supernatural (50), Dispel Magic Barriers (20), Energy Bolt (5), Energy Field (10), Extinguish Fire (4), Featherlight (10), Fortify Against Disease (15), Heal Wounds (10), Escape (8), Fly (15), Globe of Daylight (2), Impervious to Fire (5), Impervious to Poison (65), Implosion Neutralizer (12), Lantern Light (1), Life Blast (15), Life Source (2+), Light Healing (6), Magic Net (7), Magic Shield (6), Mystic Fulcrum (5), Negate Magic (30), Negate Poison/Toxin (6), Null Sphere (220), Power Weapon (35), Protection Circle: Simple (45), Purge Other (100), Restore Limb (80), Sheltering Force (20), Sustain (12), Stone to Flesh (30), Tongues (12), Turn Dead (6), Wall of Defense (55), and Watchguard (10). Bonuses: +2 to Spell Strength (victims need to roll a 14 or higher to save), +1 to Perception Rolls, +2 to save vs mind control in all forms, +4 to save vs Demon Magic and +2 to save vs Horror Factor. P.P.E.: P.E. attribute number x12, +12 additional P.P.E. per level of experience. Note: The best reference for these spells is the Rifts Book of Magic.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Magic: Guardian & Protector');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Magic: Illusionist', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.54-55', NULL, NULL, NULL, NULL, NULL, 'The hero is a master of deception and trickery, and his magic reflects that. Knows all illusion magic and a few others, including: Apparition (20), Aura of Death (12), Aura of Doom (40), Aura of Power (4), Befuddle (6), Blinding Flash (1), Chameleon (6), Charismatic Aura (10), Chromatic Protection (10), Cloud of Smoke (2), Concealment (6), Death Trance (1), Detect Concealment (6), Fool''s Gold (10), Hallucination (30), Horrific Illusion (10), Horror (10), Illusion Booster (15), Illusion Manipulation (25+), Illusory Forest (45+), Illusory Terrain (55+), Illusory Wall (15+), Manipulate Objects (2+), Mask of Deceit (15), Multiple Image (7), Telekinesis (6), and Thunderclap (4). Bonuses: +2 to Spell Strength (victims need to roll a 14 or higher to save), +2 to Perception Rolls, +3 to save vs illusions, +3 to save vs possession and +2 to save vs Horror Factor. P.P.E.: P.E. attribute number x10, +12 additional P.P.E. per level of experience. Note: The best reference for these spells is the Rifts Book of Magic.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Magic: Illusionist');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Magic: Nature', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.55', NULL, NULL, NULL, NULL, NULL, 'The hero feels strong ties to nature, growth and the cycle of life. He knows all the Nature Magic spells, plus those listed, below. Nature Magic is Russian in origin (see Rifts World Book 19: Mystic Russia or page 168 of Rifts Book of Magic). All Nature Magic spells levels 1-12, plus all Shamanistic Magic spells (see page 209 of Rifts Book of Magic or Spirit West) or the following (pick Shamanistic or these, not both): Globe of Daylight (2), Chameleon (6), Cleanse (6), Climb (3), Create Wood (10-20), Create Water (15), Eyes of the Wolf (25), Familiar Link (55), Float in Air (5), Fly (15), Frostblade (15), Influence the Beast (12), Life Source (2+), Light Healing (6), Magic Pigeon (20), Mend the Broken (10+), Negate Poison/Toxin (5), Purification (Food/Water; 20), Repel Animals (7), Sheltering Force (20), Swim as a Fish (6), Tame Beast (60), Tongues (12), Turn Dead (6), Wave of Frost (6) and Wind Rush (20). Bonuses: +1 to Spell Strength, and the Dowsing, Identify Plants and Fruits, Land Navigation and Wilderness Survival skills each at 90% (in addition to his other skills). P.P.E.: P.E. attribute number x10, +10 additional P.P.E. per level of experience.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Magic: Nature');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Magic: Negation, Entropy & Chaos', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.55', NULL, NULL, NULL, NULL, NULL, 'The hero possesses the fatalistic magic of entropy and chaos, but tries to use it for good and against evil. Knows all Spoiling magic, plus Annihilate (600), Armorbane (100), Aura of Death (12), Aura of Doom (40), Anti-Magic Cloud (140), Befuddle (6), Blind (6), Collapse (70+), Death Trance, Deathword (70), Desiccate the Supernatural (50), Disharmonize (150), Energy Disruption (12), Fear (5), Frequency Jamming (15), Globe of Daylight (2), Havoc (70), House of Glass (12), Life Drain (25), Luck Curse (40), Mindshatter (130), Minor Curse (40), Negate Magic (30), Negate Mechanics (20), Realm of Chaos (70), Remove Curse (140), Shatter (5), Sickness (50), Soultwist (220), Speed of the Snail (50), Spoil (Food/Water; 30), Wave of Frost (6), Weight of Duty (10). Bonuses: +2 to Spell Strength (victims need to roll a 14 or higher to save), +2 to save vs Horror Factor, and this character can perform all of the spells listed above at HALF the P.P.E. usually required, as listed above. P.P.E.: P.E. attribute number x12, +10 additional P.P.E. per level of experience. Note: The best reference for these spells is the Rifts Book of Magic.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Magic: Negation, Entropy & Chaos');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Magic: Outer Space', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.55', NULL, NULL, NULL, NULL, NULL, 'The hero knows all Space Magic spells levels 1-15 plus all Spell Invocations from Levels 1-2. Bonuses: +2 on Perception Rolls in space, +1 to Spell Strength (victims need to roll a 13 or higher to save), and +3 to save vs Space Magic. P.P.E.: P.E. attribute number x10. +10 per level of experience. Note: The reference for these spells is Rifts Dimension Book 13: Fleets of the Three Galaxies. Substitution: If you don''t own Rifts Dimension Book 13: Fleets of the Three Galaxies, select a different type of magic power.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Magic: Outer Space');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Magic: Transforming & Transferal', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.55-56', NULL, NULL, NULL, NULL, NULL, 'The hero wields magic that transforms, tranfers and confers power. This is magic that does not create, but changes/transforms something that already exists, or empowers it. Spell knowledge includes all Metamorphosis spell invocations plus Chameleon (6), Cleanse (6), Death Trance (1), Enchant Weapon (400+), Energy Disruption (12), Energize Spell (12+), Escape (8), Extinguish Fire (4), Fortify Against Disease (15), Fuel Flame (5), Giant (80), House of Glass (12), Impervious to Fire (5), Impervious to Poison (5), Implosion Neutralizer (12), Instill Knowledge (15), Invulnerability (25), Ironwood (50+), Life Source (2+), Magical-Adrenal Rush (45), Mend the Broken (10+), Petrification (40; see Earth Elemental spell), Power Weapon (35), Reality Flux (75), Reduce Self (20), Restore Limb (80), Restoration (750), Restore Life (275), Resurrection (650), Spoil (Water/Food; 30), Stone to Flesh (30), Superhuman Endurance (12), Superhuman Strength (10), Superhuman Speed (10), Swap Places (300), Swim as a Fish (6), Swim as a Fish: Superior (12), Swords to Snakes (50), Tongues (12), Transformation (2,000), Transferal (50), Water to Wine (40), and Winged Flight (35). Bonuses: +2 to Spell Strength (victims need to roll a 14 or higher to save), +5 to save vs any unwanted transformation magic leveled against the hero himself, and he can cast any Metamorphosis spell upon himself at HALF the usual P.P.E. cost, including Giant and Reduce Self. Likewise, all restorative magic, including Resurrection, is performed at HALF the usual P.P.E. cost. P.P.E.: P.E. attribute number x11, +11 additional P.P.E. per level of experience. Note: The best reference for these spells is the Rifts Book of Magic.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Magic: Transforming & Transferal');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Magic: Warrior', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.56-57', NULL, NULL, NULL, NULL, NULL, 'The hero is a warrior who uses a variety of magic spells in his war against evil, monsters and tyranny. Knows all Level 1-2 Spell Invocations, plus the following: Armor of Ithan (10), Armor Bizarre (15), Aura of Death (12), Ballistic Fire (25), Barrage (15), Breathe Without Air (5), Call Lightning (15), Electric Arc (8), Energy Bolt (5), Energy Disruption (12), Escape (8), Featherlight (10), Fire Ball (10), Fire Bolt (7), Forcebonds (25), Frequency Jamming (15), Frost Blade (15), Globe of Silence (25), Heal Self (20), Ignite Fire (6), Impervious to Energy (20), Implosion Neutralizer (12), Lifeblast (15), Lightblade (20), Light Target (6), Magic Shield (6), Negate Magic (30), Phantom Mount (45), Power Bolt (20), Power Weapon (35), Superhuman Endurance (12), Targeted Deflection (15), Ricochet Strike (12), See Wards (20), Sleep (10), Sonic Blast (25), Shockwave (45), Sub-Particle Acceleration (20), Swim as a Fish (6), Watchguard (10), and Weight of Duty (10). Bonuses: +1 to Spell Strength, +1 on initiative, +1 attack per melee round, +1 to strike, parry and disarm, and +1 to save vs magic and Horror Factor. P.P.E.: P.E. attribute number x10, +10 additional P.P.E. per level of experience. Note: The best reference for these spells is the Rifts Book of Magic.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Magic: Warrior');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Magic: Water', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.57', NULL, NULL, NULL, NULL, NULL, 'The hero knows all Water Elemental spells levels 1-6, plus all Ocean Magic spells (see page 200 of Rifts Book of Magic). Bonuses: +1 to Spell Strength, can breathe underwater indefinitely and survive any depth, and is resistant to normal cold (half damage). If the character does not have the Swimming skill, he gets it now at a base skill of 50% +5% per level of experience. P.P.E.: P.E. attribute number x10, +10 additional P.P.E. per level of experience. Note: The best reference for these spells is the Rifts Book of Magic.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Magic: Water');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Magic Spell Caster', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.57', NULL, NULL, NULL, NULL, NULL, 'The hero knows all Spell Invocations levels 1-6, plus 1D6+1 additional spells selected from each subsequent level up through level 8, and 1D4 spells from levels 9-11. Bonuses: +3 to Spell Strength (victims need to roll a 15 or higher to save), +1 to save vs magic, and +2 to save vs illusions and possession. P.P.E.: P.E. attribute number x15. +10 per level of experience. Note: The best reference for these spells is the Rifts Ultimate Edition or Rifts Book of Magic.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Magic Spell Caster');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Manifest Super-Weapon', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.57', NULL, NULL, NULL, NULL, NULL, 'The weapon is the manifestation of the character''s own willpower and inner strength and appears at will. Most crackle with energy, glow, or have some other unique feature that sets them apart from the ordinary (engulfed in flame, made of ice, etc.). When needed, the weapon magically appears in the hero''s hand. When not needed it vanishes. The hero can summon two types of weapons with the following stats: Melee Weapon: The type of weapon is a matter of personal preference (axe, mace, morning star, spear, sword, war hammer, etc.), but is always the same every time it manifests. Regardless of its shape, it does 5D6 M.D. to mortal opponents and 1D6x10 M.D. to supernatural evil and wicked creatures of magic; double when up against Demon or Deevil Lords, Dark Gods and Demon Stars. Melee weapons magically return when thrown, reappearing in the hero''s hand a split second later, and have a range of 500 feet (152 m) per level of experience. The weapon is +2 to parry and disarm. Long-Range Energy Weapon: The type of weapon is a matter of personal preference (pistol, rifle, shotgun, rail gun, oversized cannon, or even a bow and arrow that fires bolts of energy in place of arrows, and so on), but is always the same every time it manifests. Damage: 6D6+6 S.D.C. against Hit Point/S.D.C. opponents, 1D6x10 M.D. against most Mega-Damage creatures, M.D.C. power armor, robots, vehicles and spacecraft, 2D6x10 M.D. against Demon Lords, Dark Gods and evil Alien Intelligences. Range: 600 feet (183 m) per level of experience, double in space.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Manifest Super-Weapon');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Mind: Analytical', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.57', NULL, NULL, NULL, NULL, NULL, 'This character has a sharp mind that puts two plus two together in a third of the time of most other people. He sees the big picture and quickly runs all possible scenarios and results through his mind. This enables him to assess situations, the level of danger, and the best options to escape, survive or win. Bonuses: +1D4 to I.Q. and M.E. attributes, +3 on Perception Rolls, +1 to dodge and roll with impact. Skills: The following skills replace the character''s O.C.C. Skills except for W.P.s and Hand to Hand Combat. Anthropology (+30%), Appraise Goods (+30%), Creative Writing (+20%), Cryptography (+25%), History (all; +20%), Lore (pick four; +20% each), I.D. Undercover Agent (+30%), Intelligence (+40%), Interrogation (+20%), Philosophy (+20%), Psychology (+30%), Recognize Weapon Quality (+30%), Research (+30%). Psionics: Empathy (4), Group Mind Block (22), Intuitive Combat (10), Meditation (0), Mind Block (4), Object Read (6), Psi-Shield (30), Psi-Sword (30), Presence Sense (4), Psychic Omni-Sight (15), See Aura (6), See the Invisible (4), Sixth Sense (2) and Telepathy (4). I.S.P.: M.E. attribute number x8.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Mind: Analytical');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Mind: Builder/Tinker', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.57-58', NULL, NULL, NULL, NULL, NULL, 'This character loves to build, repair, maintain, tweak and improve machines and devices. He enjoys working with his hands provided it is done to fix, improve and be put to good use. Bonuses: +1D4+1 to I.Q., +1 to P.P. and +3 to Perception Rolls involving the designing, building, maintenance, repair and use of machines as well as recognizing and finding flaws and problems. Skills: The following skills replace the character''s O.C.C. Skills except for skills related to building. Also keep the Hand to Hand Combat skill. Computer Operation (+30%), Computer Programming (+20%), Computer Repair (+30%), Demolitions (+24%), Demolitions Disposal (+30%), Electrical Skills: Select two of choice (+35% each). Mechanical Skills: Select four of choice (+40% each). Jury-Rig (+40%), Pilot: Tracked & Construction Vehicles (+20%), Recognize Weapon Quality (+30%), Salvage (+30%). Psionics: Machine Ghost (12), Object Read (6), Telekinesis (varies), Telemechanics (10), Telemechanic Mental Operation (12) and Telemechanic Paralysis (20). I.S.P.: M.E. attribute number x8.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Mind: Builder/Tinker');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Mind: Cunning', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.58', NULL, NULL, NULL, NULL, NULL, 'This character is cunning, sneaky, and resourceful, able to think quick on his feet, adapts quickly to changing situations and is good at improvisation. Bonuses: +1D4+3 to M.A. and +1D4 to M.E. attributes, and +1 on Perception Rolls. Bonus Skills: The following skills replace the character''s O.C.C. Skills except for skills related to espionage, stealth and rogue activities. Also keep the Hand to Hand Combat skill. Barter (+30%), Disguise or Escape Artist (+20%); pick one. Intelligence (+24%), Performance (+30%), Prowl (+20%), Roadwise (+20%), Seduction (+20%), Streetwise (+20%), Tailing (+20%), Undercover Ops (+30%). Psionics: Alter Aura (2), Ectoplasm (6-12), Ectoplasmic Disguise (12), Empathic Transmission (6), Hypnotic Suggestion (6), Mask I.S.P. and Psionics (7), Mask P.P.E. (4), Mind Block (4), Mind Wipe (special), Psionic Invisibility (10), See Aura (6), and Sense Evil (2). I.S.P.: M.E. attribute number x7.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Mind: Cunning');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Mind: Deductive', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.58', NULL, NULL, NULL, NULL, NULL, 'A curious mind with an eye for details and a head for putting them together to solve puzzles and mysteries, uncover secrets, find the truth, and make logical conclusions. Bonuses: +1D4 to I.Q., +1 to M.A. and M.E., and +4 on Perception Rolls. Skills: The following skills replace the character''s O.C.C. Skills except for Physical skills, W.P.s and Hand to Hand Combat. Computer Operation (+40%), Computer Programing (+20%), Computer Hacking (+25%), Crime Science Investigation (+30%), Detect Concealment (+30%), Electronic Countermeasures (+40%), Find Contraband (+40%), Forgery (+40% to recognize a forgery only), I.D. Undercover Agent (+30%), Intelligence (+20%), Interrogation (+30%). The hero is likely to deduce when the suspect is telling the truth, holding back, and lying via observing his eyes and body language, as well as noticing details about his clothing, mannerisms, accent, behavior, and other tell-tale signs and evidence that might be overlooked by most people. Land Navigation (+20%), Surveillance (+30%). Psionics: Detect Psionics (6), Meditation (0), Mind Block (4), Mind Block Auto-Defense (special), Object Read (6), Mentally Possess Others (30), Psionic Invisibility (10), Psychic Diagnosis (4), Sense Evil (2), Sense Magic (3), Sense Time (2), Sixth Sense (2), Telepathy (4). I.S.P.: M.E. attribute number x8.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Mind: Deductive');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Mind: Curious and Scientific', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.58', NULL, NULL, NULL, NULL, NULL, 'The character loves science, logic, and discovering/learning new things. Bonuses: +1D4+1 to I.Q., +2 to M.E. attribute, and +2 on Perception Rolls. Skills: The following skills replace the character''s O.C.C. Skills except for W.P.s and Hand to Hand Combat. Basic Electronics (+30%), Basic Mechanics (+30%), Computer Operation (+40%), Medical: Select three skills of choice (+20% each). Science Skills: Select five of choice (+40% each). Mathematics: Basic at 97%. Psionics: Clairvoyance (4), Commune with Spirits (6), Detect Psionics (6), Electrokinesis (varies), Meditation (0), Mind Bolt (varies), Mind Bond (10), Object Read (6), See the Invisible (4), Sense Evil (2), Sense Time (2), Sixth Sense (2), Speed Reading (2), Telekinetic Lift (6), Psychic Diagnosis (4). I.S.P.: M.E. attribute number x7.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Mind: Curious and Scientific');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Mind: Math Wiz', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.58', NULL, NULL, NULL, NULL, NULL, 'This character has an affinity for numbers and calculations and uses them to his advantage. Bonuses: +1D4+2 to I.Q. and +2 to M.E. attribute. Bonus Skills: Add these skills to the character''s O.C.C. Skills. Astrophysics or Chemistry: Analytical (+40%), Computer Operation 98%, Computer Programming 94%, Computer Hacking 92%, Cryptography (+30%), Intelligence (+24%), Mathematics: Basic at 99%. Mathematics: Advanced at 98%. Navigation: All (+40%). Safe-Cracking (+30%). Psionics: Read Dimensional Portal (6), Sense Dimensional Anomaly (4), Sense Time (2), Meditation (0), Resist Fatigue (4), Resist Thirst (6), and Telekinetic Force Field (30). I.S.P.: M.E. attribute number x7.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Mind: Math Wiz');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Mind: Over Matter', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.58-59', NULL, NULL, NULL, NULL, NULL, 'This character has an affinity for imposing mind and will over the physical world to manipulate matter. Bonuses: +1D4 to M.E. and P.E. attributes, +3 to save vs possession, +10% to save vs coma and death. Bonus Skills: Add these skills to the character''s O.C.C. Skills. Art or Calligraphy (+30%), Begging (+30%), Cook or Play a Musical Instrument (+20%), Dowsing (+30%), Fasting (+40%), Paramedic (+20%), Philosophy (+20%). Psionics: Bio-Manipulation (10), Bio-Regeneration (self, 6), Exorcism (10), Deaden Pain (4), Deaden Senses (4), Death Trance (1), Healing Touch (6), Impervious to Cold (2), Impervious to Fire (4), Impervious to Poison (4), Levitation (varies), Meditation (0), Stop Bleeding (4), Telekinetic Leap (8), Telekinetic Punch (6), Telekinetic Push (4) and Super-Telekinesis. I.S.P.: M.E. attribute number x9.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Mind: Over Matter');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Power Cosmic', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.59', NULL, NULL, NULL, NULL, NULL, 'The hero has such an affinity to the universe that he feels connected to everything and every place in it, but feels most at home in the void of space. As a result, the character is impervious to radiation and cold (no damage - magic cold does half damage), can breathe without air indefinitely, and always has a sense of direction in space compared to where he''s been and where he considers "home." Of course, the cosmic hero has the ability to survive in the vacuum of space, hover and fly. Bonuses: +5D6 to P.P.E., +1 on initiative, +3 on Perception Rolls in outer space, and +1 attack per melee round in sunlight. Impervious to radiation and cold, can breathe without air indefinitely, and P.S. becomes Supernatural in outer space (equal to Robotic P.S. when on a planet or in an artificial environment). Also see Solar Powered and Vulnerability. Energy Blasts: The character can fire an energy blast from the eyes and hands at will. Damage from energy blasts is 1D6 up to a maximum of 1D6x10+6 S.D.C. against Hit Point/S.D.C. opponents, and 1D6 up to a maximum of 1D6x10+10 M.D. against Mega-Damage opponents. Range is 600 feet (183 m) per experience level of the hero, triple range in outer space. Double damage when within 30 million miles (48 million km) of a sun, or closer. Flying: He can fly in space up to a speed of Mach 20 or kick it into FTL of two light-years per hour. As a native of "space," the hero is rather like a fish in a very large ocean and is most at home, playful and happy in outer space. In an atmosphere, the character can hover and fly up to a maximum speed of Mach 6, but can break the gravitational pull to reach outer space from any planet. Prefers life and travel in space, but enjoys visits, civilizations and adventures on other worlds. Hitch a Ride: The cosmic hero can catch a ride on a comet, take a nap on an asteroid or attach himself to the hull of a passing spaceship to hitch a ride. Somehow, once planted on the surface of any moving body in space, the character can maintain his footing and is held snug no matter how fast his ''ride'' is moving. When he wants to hop off he can do so at any time, whether his ride has stopped or is still moving. M.D.C.: If the character started out as an S.D.C. being, add Hit Points and S.D.C. together and make them M.D.C., then add 5D6x10 M.D.C. to them. If a Mega-Damage being to begin with, just add the additional M.D.C. to the existing amount. (In S.D.C. settings, add 2D6x10 to Hit Points and 3D6x10 to S.D.C., plus in space, the character has a Natural A.R. of 15.) Solar Powered: Bio-regenerates at a rate of 3D6 M.D.C. per hour in sunlight. In space and in the path of a sun''s light, the hero bio-regenerates 6D6 M.D.C. per melee round, and injured internal organs heal or regrow and lost limbs completely regenerate in 1D6x10 minutes. Likewise, the character does not need food or water when he has the light of the sun to sustain him. On a planet, four hours of exposure to sunlight (even if it''s while working, fighting, flying, playing, sleeping, etc.) is all the nourishment (food and water) the character needs for the entire day. In space, near a sun, one hour of exposure provides all the nourishment the character needs. Can survive walking across the surface of a sun. Vulnerability: Darkness: Supernatural P.S. in space becomes the equivalent of Robot P.S. on planets and artificial environments, but becomes the equivalent of Augmented if stuck in darkness for 48 hours (needs at least 4 hours of sunlight a day to maintain abilities). After 72 hours without sunlight the hero''s P.S. becomes equal to an ordinary human and attacks per melee round, all bonuses, and Spd attribute are reduced by half; requires 9 hours of exposure to sunlight to power back up to normal levels.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Power Cosmic');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Phoenix Effect; Can Not Die (Conditional)', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.59-60', NULL, NULL, NULL, NULL, NULL, 'The character regenerates to full form, abilities and full M.D.C. (or Hit Points and S.D.C.) 1D4 melee rounds (15-60 seconds) after dying. If blown to pieces, regeneration takes 2D6 minutes. All limbs are intact, attributes, abilities and knowledge are unchanged, and the character does not suffer the usual trauma for having died. However, the character is "reborn" with his normal level of M.D.C. (or Hit Points and S.D.C.) temporarily at half. The missing half recover at the same rate the character usually recovers from damage, which, as a hero, might be at an accelerated rate or not. Any possessions destroyed at the moment of death are lost and do not reappear with him. When reborn, P.P.E. and/or I.S.P. points are at the same level they were at the moment of death and recover at the normal rate. If slain a second time within 24 hours, it takes the hero 1D4 hours to be reborn. If slain a third time within the same 24 hour period, it takes 1D4 days to be "reborn." A fourth death within 24 hours of the third rebirth means the hero is dead. If the character dies days apart, he is reborn without difficulty in a minute or less. Note: As impressive as this power is, it is not unlimited. The total number of times the character can regenerate and come back to life is once per P.E. attribute number +3D6. The G.M. should roll the 3D6, make a note and NOT tell the player the result. Thus, the hero does not know when his last Phoenix Effect may be, and does not know when he will die.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Phoenix Effect; Can Not Die (Conditional)');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Psychic Healer', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.60', NULL, NULL, NULL, NULL, NULL, 'The hero possesses all the psychic abilities listed under the Healing category plus Bio-Manipulation (10), Bio-Regeneration (Super; 20), and Psychosomatic Disease (30). I.S.P.: M.E. attribute number x10, plus any I.S.P. the character may have had to start with. Special: The hero is +1 to save vs disease and poison and +10% to save vs coma and death.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Psychic Healer');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Psychic Channeller', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.60', NULL, NULL, NULL, NULL, NULL, 'The hero possesses the following psychic abilities: Ectoplasm (6-12), Electrokinesis (varies), Exorcism (10), Healing Touch (6), Hydrokinesis (varies), Meditation (0), Psi-Shield (30), Psi-Sword (30), Psychic Purification (8), Pyrokinesis (varies), Radiate Horror Factor (8), Restore P.P.E. (4+), Sense Dimensional Anomaly (4), Sense Evil (2), Sense Magic (3), Sense Time (2), and Summon Inner Strength (4). I.S.P.: M.E. attribute number x10, plus any I.S.P. the character may have had to start with. Also gets a bonus 4D6 to P.P.E.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Psychic Channeller');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Psychic Master', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.60', NULL, NULL, NULL, NULL, NULL, 'The character possesses ALL Super Psionic powers and has six abilities of choice from each of the three other psychic categories: Healing, Physical and Sensitive. I.S.P.: M.E. attribute number x11, plus any I.S.P. the character may have had to start with.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Psychic Master');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Psychic Mind Controller', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.60', NULL, NULL, NULL, NULL, NULL, 'The hero possesses the following Super-Psionic powers: Empathic Transmission (6), Group Mind Block (22), Group Trance (15), Mentally Possess Others (30), Mind Block Auto-Defense (special), Mind Bolt (varies), Mind Bond (10), Mind Wipe (special), Psionic Invisibility (10), Psychosomatic Disease (30), and Radiate Horror Factor (8), plus Empathy (4), Induce Sleep (4), Mask I.S.P. & Psionics (7), Meditation (0), Mind Block (4), Telepathy (4), and Suppress Fear (8). I.S.P.: M.E. attribute number x9, plus any I.S.P. the character may have had to start with.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Psychic Mind Controller');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Psychic Physical Manipulator', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.60', NULL, NULL, NULL, NULL, NULL, 'The hero possesses all the psionic abilities listed under the Physical category, plus Bio-Manipulation (10), Bio-Regeneration Super (20) and Psi-Sword (30). I.S.P.: M.E. attribute number x8, plus any I.S.P. the character may have had to start with.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Psychic Physical Manipulator');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Psychic Savant', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.60', NULL, NULL, NULL, NULL, NULL, 'The hero possesses ten powers from the Physical or Sensitive category and 2D4 psi-powers from the other, plus 1D4+2 Super-Psionic powers of choice. I.S.P.: M.E. attribute number x9, plus any I.S.P. the character may have had to start with.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Psychic Savant');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Psychic Sensitive', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.60', NULL, NULL, NULL, NULL, NULL, 'The hero possesses all the psychic abilities listed under the Sensitive category plus Empathic Transmission (6) and Mind Bond (10). I.S.P.: M.E. attribute number x8, plus any I.S.P. the character may have had to start with.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Psychic Sensitive');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Psychic Telekinetic Master', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.60', NULL, NULL, NULL, NULL, NULL, 'The hero possesses the following psychic abilities: Levitation (varies), Telekinesis (varies), Telekinesis (Super; 10+), Telekinetic Acceleration Attack (10 or 20), Telekinetic Force Field (30), Telekinetic Leap (8), Telekinetic Lift (8), Telekinetic Punch (6), and Telekinetic Push (4). I.S.P.: M.E. attribute number x10, plus any I.S.P. the character may have had to start with.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Psychic Telekinetic Master');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Psychic Warrior', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.60', NULL, NULL, NULL, NULL, NULL, 'The hero possesses the following psychic abilities: Death Trance (1), Electro-Kinesis (varies), Exorcism (10), Hydrokinesis (varies), Intuitive Combat (10), Levitation (varies), Meditation (0), Group Mind Block (22), Mind Block (4), Mind Bolt (4), Psi-Shield (30), Psi-Sword (30), Pyrokinesis (varies), Sense Time (2), Sixth Sense (2), Telekinetic Leap (8), Telekinetic Punch (6) and Telekinetic Accelerated Attack (10-20). I.S.P.: M.E. attribute number x10, plus any I.S.P. the character may have had to start with.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Psychic Warrior');

INSERT INTO super_abilities
  (name, tier, source, source_book, system, range, duration, damage, saving_throw, description)
SELECT 'Regenerative Healing', 'major', 'import', 'Rifts Dimension Book 15: Heroes of the Megaverse p.60-61', NULL, NULL, NULL, NULL, NULL, 'The character regenerates damaged and destroyed body parts, never scars and never seems to age past 30 years old. Lost appendages regenerate within 1D6 hours, eyes and internal organs (including the heart and brain) within 1D6 minutes. Tissue damage (cuts, open wounds, burns, etc.) heals within 1D4 hours. However, in all cases, the minimum M.D.C. or Hit Points/S.D.C. to get the body part replaced and functioning is all that is restored (i.e. 1D6+1 S.D.C./M.D.C.). Lost Hit Points/S.D.C. or M.D.C. recovers at a rate of 5D6 per hour. Even if the character loses all his limbs, they will grow back in a matter of hours. In short, the character will be restored, provided he does not actually die; i.e. his body, even if brain dead, is kept alive on life support. Disease, poison and drugs inflict full damage, though their penalties and duration are half and any damage done to the physical body heals quickly. Bonuses: +6D6 to P.P.E., +1D6 to P.B. attribute and +1D4 to M.A. and P.P. attributes, +20% to save vs coma and death even without medical treatment, and the character is less afraid of pain and torture (it has half the Horror Factor and interrogators using threats and torture see their skill performance reduced by half). Limitation: This character cannot get cybernetic implants or bionic augmentation because his body rejects them and forces them out of his body.'
WHERE NOT EXISTS (SELECT 1 FROM super_abilities WHERE name = 'Regenerative Healing');

-- Read-backs.
SELECT 'Heroes of the Megaverse batch 3 holds its 35 abilities' AS assertion,
       count(*) AS got, 35 AS want
  FROM super_abilities
 WHERE source_book LIKE '%Heroes of the Megaverse p.%'
   AND tier = 'major'
   AND name IN (
     'Magic: Death', 'Magic: Demons',
     'Magic: Dimensions', 'Magic: Dominion',
     'Magic: Earth', 'Magic: Fire',
     'Magic: Guardian & Protector', 'Magic: Illusionist',
     'Magic: Nature', 'Magic: Negation, Entropy & Chaos',
     'Magic: Outer Space', 'Magic: Transforming & Transferal',
     'Magic: Warrior', 'Magic: Water',
     'Magic Spell Caster', 'Manifest Super-Weapon',
     'Mind: Analytical', 'Mind: Builder/Tinker',
     'Mind: Cunning', 'Mind: Deductive',
     'Mind: Curious and Scientific', 'Mind: Math Wiz',
     'Mind: Over Matter', 'Power Cosmic',
     'Phoenix Effect; Can Not Die (Conditional)', 'Psychic Healer',
     'Psychic Channeller', 'Psychic Master',
     'Psychic Mind Controller', 'Psychic Physical Manipulator',
     'Psychic Savant', 'Psychic Sensitive',
     'Psychic Telekinetic Master', 'Psychic Warrior',
     'Regenerative Healing');

SELECT 'none of them is restricted to one game' AS assertion, count(*) AS got, 0 AS want
  FROM super_abilities
 WHERE source_book LIKE '%Heroes of the Megaverse p.%' AND system IS NOT NULL;

SELECT 'the held Control Elemental Force rows are untouched' AS assertion, count(*) AS got, 2 AS want
  FROM super_abilities
 WHERE name IN ('Control Elemental Force: Earth', 'Control Elemental Force: Water')
   AND source_book NOT LIKE '%Heroes of the Megaverse%';

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~478-heroes-of-the-megaverse-abilities-3.sql');
