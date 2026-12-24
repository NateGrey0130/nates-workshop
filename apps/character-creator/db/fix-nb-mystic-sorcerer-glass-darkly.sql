-- The Mystic's 4th-level rule and two ladders, from Through the Glass Darkly p.12, 152.
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/fix-nb-mystic-sorcerer-glass-darkly.sql
--
-- The book reprints the core Mystic and Sorcerer. The Mystic's reprint (printed 12)
-- adds one rule: spells chosen from 4th level on may come from any magic category,
-- Fleshsculptor and Mirror included. The class named the core book's 131 invocations
-- only, so none of this book's spells could be picked at any level.
--
-- Printed 152 gives both classes a ladder of their own. Nate (2026-12-20): the core
-- ladders stay and this book's are recorded in extraction_notes. Compared band by
-- band off a render, both equal the ladder already stored.
--
-- Every replace is guarded so a second run is a no-op.

-- The list the twelve level 4-15 picks draw from gains this book's 78 chapter spells.
UPDATE imported_classes
   SET markdown = replace(markdown,
         '"Teleport: Superior"]',
         '"Teleport: Superior", "Reanimate Flesh", "The Knowing Candle", "Life Plant", "Bloodward", "Scarlet Pepper", "Traitorous Hand", "Destroy Dead Flesh", "Spirit Attack", "Call Ectoplasm from Others", "Watching Enchantment", "The Druid''s Head", "Draught of Life & Death", "Soul in a Bottle", "Nightbane: Create Zombie", "Friend in the Head", "Fatal Growth", "Destroy Undead Flesh", "Mictlantecutli''s Command", "Open Pathway", "Psychic Drain", "Maggots Curse", "Someone Makes Them", "Fleshsculptor: Destroy Dead Flesh", "Fleshsculptor: Preserve Living Flesh", "Fleshsculptor: Reanimate Flesh", "Fleshsculptor: Sense Life Essence", "Fleshsculptor: Disfigure Flesh/Skin", "Fleshsculptor: Fuse Bones", "Fleshsculptor: Replace Flesh", "Fleshsculptor: See Through Lifeless Eyes", "Fleshsculptor: Sculpt Flesh", "Fleshsculptor: See Health", "Fleshsculptor: Skin Rash", "Fleshsculptor: Alter Flesh/Skin", "Fleshsculptor: Crawling Flesh", "Fleshsculptor: Elongated Appendage", "Fleshsculptor: Heal Living Flesh", "Fleshsculptor: Heal Living Bone", "Fleshsculptor: Paralysis", "Fleshsculptor: Spoil Meat", "Fleshsculptor: Summon Tattoo", "Fleshsculptor: Open Living Flesh", "Fleshsculptor: Restore Living Flesh", "Fleshsculptor: Remove Skin", "Fleshsculptor: Remove Tumor", "Fleshsculptor: Replace Limb", "Fleshsculptor: Meld Living Flesh & Bone", "Fleshsculptor: Sculpt Senses", "Fleshsculptor: Absorb Object", "Fleshsculptor: Remove Living Bone", "Fleshsculptor: Create Living Tattoo", "Fleshsculptor: Living Hell - Temporary", "Fleshsculptor: Age", "Fleshsculptor: Destroy Undead Flesh", "Fleshsculptor: Total Replacement", "Fleshsculptor: Living Hell - Permanent", "Fleshsculptor: Embodiment", "Fleshsculptor: Mindsculpt", "Fleshsculptor: Reconstructive Restoration", "Mirror: Manipulate Reflection", "Mirror: Mirror Calling", "Mirror: Aura Mirror", "Mirror: Reflect Light", "Mirror: Dorian''s Mirror", "Mirror: Lens of True Sight", "Mirror: Fear Mirror", "Mirror: Scrying Mirror: Lesser", "Mirror: Draw Upon the Mirrorwall", "Mirror: Hidden Reflection", "Mirror: Opening the Mirrorwall", "Mirror: Amend Reflection", "Mirror: Steal Reflection", "Mirror: Mirror Divination", "Mirror: Man in the Mirror", "Mirror: Scrying Mirror: Greater", "Mirror: Walking the Mirrorwall: Lesser", "Mirror: Walking the Mirrorwall: Greater", "Mirror: Castle of Oblivion"]'),
       updated_at = datetime('now')
 WHERE class_id = 'nb-mystic'
   AND instr(markdown, '"Teleport: Superior"]') > 0;

-- The note a player reads on each of those picks.
UPDATE imported_classes
   SET markdown = replace(markdown,
         'Two more, from any spell level up to your own experience level.',
         'Two more, from any spell level up to your own experience level and any kind of magic: sorcery, Fleshsculptor or Mirror.'),
       updated_at = datetime('now')
 WHERE class_id = 'nb-mystic'
   AND instr(markdown, 'Two more, from any spell level up to your own experience level.') > 0;

-- The Intuitive Magic ability.
UPDATE imported_classes
   SET markdown = replace(markdown,
         'two per level from fourth level on, from any spell level up to his own experience level.',
         'two per level from fourth level on, from any spell level up to his own experience level and from any category of magic: sorcery, Fleshsculptor, Mirror and the like (Through the Glass Darkly printed 12). A Mirror spell costs him twice the P.P.E. listed (printed 71).'),
       updated_at = datetime('now')
 WHERE class_id = 'nb-mystic'
   AND instr(markdown, 'two per level from fourth level on, from any spell level up to his own experience level.') > 0;

-- The record: the second ladder, and where the wider list comes from.
UPDATE imported_classes
   SET markdown = replace(markdown,
         'experience ladder ''Snakebird & Mystic'', printed 233, stored as the lower bound of each band.',
         'experience ladder ''Snakebird & Mystic'', printed 233, stored as the lower bound of each band. Through the Glass Darkly prints a Mystic ladder of its own (printed 152): 0, 2,051, 4,101, 8,251, 16,501, 24,601, 34,701, 49,801, 69,901, 95,001, 130,101, 180,201, 230,301, 280,401, 340,501, the same fifteen bands. FROM 4TH LEVEL ANY CATEGORY OF MAGIC: that book''s reprint of this O.C.C. (printed 12) adds that spells chosen from 4th level on may come from any magic category, so the all-invocations list also holds its 22 Sorcery, 37 Fleshsculptor and 19 Mirror spells; the lists for levels 1-3 are unchanged. The Masters'' Syrem (93) and The Puppet-Slaves Ritual (144) are restricted to their owners and are left out. The Mirror rows hold the Mirrormage''s price (BOOK-INGEST-AUDIT F214).'),
       updated_at = datetime('now')
 WHERE class_id = 'nb-mystic'
   AND instr(markdown, 'experience ladder ''Snakebird & Mystic'', printed 233, stored as the lower bound of each band.') > 0
   AND instr(markdown, 'Through the Glass Darkly prints a Mystic ladder') = 0;

-- The Sorcerer: the ladder only.
UPDATE imported_classes
   SET markdown = replace(markdown,
         'SPELLS ARE A NAMED LIST, NOT A LEVEL GATE.',
         'LADDER: Through the Glass Darkly prints a Sorcerer ladder of its own (printed 152): 0, 2,241, 4,481, 8,961, 17,921, 25,921, 35,921, 50,921, 70,921, 95,921, 135,921, 185,921, 225,921, 275,921, 335,921, the same fifteen bands as the core ladder stored here. SPELLS ARE A NAMED LIST AND NOT A LEVEL GATE.'),
       updated_at = datetime('now')
 WHERE class_id = 'nb-sorcerer'
   AND instr(markdown, 'SPELLS ARE A NAMED LIST, NOT A LEVEL GATE.') > 0;

-- Read the result back.
SELECT 'the Mystic''s level 4+ list ends with this book''s 78 spells' AS assertion, count(*) AS got, 1 AS want
  FROM imported_classes
 WHERE class_id = 'nb-mystic'
   AND instr(markdown, '"Teleport: Superior", "Reanimate Flesh", ') > 0
   AND instr(markdown, '"Fleshsculptor: Reconstructive Restoration", "Mirror: Manipulate Reflection", ') > 0
   AND instr(markdown, '"Mirror: Castle of Oblivion"]') > 0;
SELECT 'the Mystic''s twelve picks, ability and notes say any kind of magic' AS assertion, count(*) AS got, 1 AS want
  FROM imported_classes
 WHERE class_id = 'nb-mystic'
   AND instr(markdown, 'Two more, from any spell level up to your own experience level.') = 0
   AND instr(markdown, 'and any kind of magic: sorcery, Fleshsculptor or Mirror.') > 0
   AND instr(markdown, 'and from any category of magic: sorcery, Fleshsculptor, Mirror and the like') > 0
   AND instr(markdown, 'FROM 4TH LEVEL ANY CATEGORY OF MAGIC') > 0;
SELECT 'both classes record the printed 152 ladder and keep the core one' AS assertion, count(*) AS got, 2 AS want
  FROM imported_classes
 WHERE (class_id = 'nb-mystic' AND instr(markdown, 'prints a Mystic ladder of its own (printed 152)') > 0
        AND instr(markdown, 'xp_table: [0, 2051, 4101, 8251,') > 0)
    OR (class_id = 'nb-sorcerer' AND instr(markdown, 'prints a Sorcerer ladder of its own (printed 152)') > 0
        AND instr(markdown, 'xp_table: [0, 2241, 4481, 8961,') > 0);

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('fix-nb-mystic-sorcerer-glass-darkly.sql');
