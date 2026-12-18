-- Rifts Conversion Book 3: Dark Conversions - five Nightbane Talents (printed 168-170).
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~622-dark-conversions-talents.sql
--
-- The book's Nightbane Talents section (printed 168-170) prints 21 Talents and
-- notes that Elite Talents are not among them, so all five rows here are tier
-- 'common'. Sixteen of the 21 are already held from the Nightbane RPG
-- (zzzzzzzzzzzzz-nb-talents.sql; Splittin' Image and The Shroud among them) and
-- are left alone. The five below are the ones production lacked:
-- catalog-diff --remote --table talents on 2026-12-18 read 25 rows and matched
-- none of the five. Each nearest name (Anti-Arcane, Darksong, Reshape Facade,
-- Shadow Shield, Shadow Slide) is a different Talent the same section prints
-- under its own heading, so none is a false gap.
--
-- Hand-written in the shape of zzzzzzzzzzzzz-nb-talents.sql, because
-- scripts/rows-sql.mjs does not write the talents table.
--
-- Printed page = cache page (page_offset 0). The cache is a Tesseract SCAN;
-- every figure was read off 130 dpi half-page renders of printed 168 and 170
-- (folios confirmed at the page foot). The cache agreed with the renders except
-- its Sth for 5th (Remove Facade).
--
-- COSTS: acquire_ppe is the permanent price, ppe the activation minimum, and
-- ppe_note the rest of the schedule. Animate Shadow and Remove Facade print a
-- clean pair and carry no note. Shadow Storm prints only a per-yard price, so
-- its minimum is one yard's 4.
-- RANGE, DURATION AND SAVING THROW are short readings of the entry; NULL means
-- the book states none. Descriptions are written in our own words.

INSERT INTO talents
  (name, tier, acquire_ppe, ppe, ppe_note, min_character_level, form_required, prerequisite,
   source, source_book, system, range, duration, saving_throw, description, variant_note)
VALUES
  ('Animate Shadow', 'common', 15, 12, NULL, 3, 'morphus', NULL, 'import', 'Rifts Conversion Book 3: Dark Conversions p.168', 'nightbane', NULL, 'One minute per level of experience, or until destroyed or dismissed', NULL, 'Brings the shadow of the Nightbane''s Morphus to life as a featureless, ink-black copy of it that obeys mental commands, including complex orders, and can fight. It has half the Nightbane''s S.D.C. or M.D.C. and does not regenerate, uses the creator''s skills at -20% with Hand to Hand one level lower, and has the same attacks per melee round, but none of the creator''s Talents. Only one shadow can be animated at a time.', NULL),
  ('Darkbonds', 'common', 8, 6, 'plus 2 per +1 to the bonds'' P.S. above 18', NULL, 'morphus', NULL, 'import', 'Rifts Conversion Book 3: Dark Conversions p.168', 'nightbane', NULL, 'One minute per level of experience', 'Break free on 1D20 plus P.S. bonuses, equal to or above the bonds'' P.S. (18 at base)', 'Conjures dark restraints (energy tendrils, chains, ropes or the like) that the Nightbane controls to hold captives. They restrain like real rope or chain and inflict no damage. The bonds have P.S. 18 at the base cost and one more point of P.S. for every extra 2 P.P.E.; a captive breaks free by rolling 1D20 plus his P.S. bonuses and equalling or beating that number.', NULL),
  ('Remove Facade', 'common', 15, 20, NULL, 5, 'both', NULL, 'import', 'Rifts Conversion Book 3: Dark Conversions p.170', 'nightbane', NULL, NULL, 'Vs magic, 14 or higher', 'Forces a shape changer back into its true form: a Nightbane into its Morphus, and any creature hiding its real shape by magic, shape-shifting or metamorphosis into its original one. It has no effect on illusions or physical disguises, including the Hollow Men''s artificial constructs and a Skinner''s control of a corpse.', NULL),
  ('Shadows of Fear', 'common', 5, 4, 'plus 2 per extra 10 feet (3 m) of radius', NULL, 'morphus', NULL, 'import', 'Rifts Conversion Book 3: Dark Conversions p.170', 'nightbane', '20 foot (6 m) radius, plus 10 feet (3 m) per 2 extra P.P.E.', NULL, 'Horror Factor 12, at the G.M.''s discretion', 'Works only in a shadowy or dark area. Every shadow in the area seems to stir at the edge of vision and gives off unsettling sounds, from small scurrying to deep growls and heavy footsteps. Everyone in the area is at -4 on perception rolls while it lasts, and some, normal humans especially, may have to save against a Horror Factor of 12.', NULL),
  ('Shadow Storm', 'common', 10, 4, '4 per yard (0.9 m) of radius', 3, 'morphus', NULL, 'import', 'Rifts Conversion Book 3: Dark Conversions p.170', 'nightbane', 'Up to 500 feet (152 m) from the creator', NULL, 'Dodge on 16 or higher', 'Raises a whirling cloud of dark energy with a radius of one yard (0.9 m) per 4 P.P.E., which the Nightbane can send forward at Speed 30. Everything in its path takes 3D6 S.D.C., or 1D6 M.D. on Rifts Earth, three times per melee round.', NULL);

-- Read the result back. This batch asserts its OWN rows and nothing else.
SELECT 'five Dark Conversions Talents' AS assertion, count(*) AS got, 5 AS want
  FROM talents WHERE system = 'nightbane' AND source_book LIKE 'Rifts Conversion Book 3: Dark Conversions p.%'
   AND name IN ('Animate Shadow', 'Darkbonds', 'Remove Facade', 'Shadows of Fear', 'Shadow Storm');

SELECT 'none of them Elite' AS assertion, count(*) AS got, 0 AS want
  FROM talents WHERE source_book LIKE 'Rifts Conversion Book 3: Dark Conversions p.%' AND tier <> 'common';

SELECT 'three are level-gated' AS assertion, count(*) AS got, 3 AS want
  FROM talents WHERE source_book LIKE 'Rifts Conversion Book 3: Dark Conversions p.%' AND min_character_level IS NOT NULL;

SELECT 'four Morphus-only, Remove Facade in both forms' AS assertion, count(*) AS got, 5 AS want
  FROM talents WHERE source_book LIKE 'Rifts Conversion Book 3: Dark Conversions p.%'
   AND (form_required = 'morphus' OR (form_required = 'both' AND name = 'Remove Facade'));

SELECT 'every one carries its description and its permanent price' AS assertion, count(*) AS got, 5 AS want
  FROM talents WHERE source_book LIKE 'Rifts Conversion Book 3: Dark Conversions p.%' AND length(description) > 140 AND acquire_ppe > 0;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~622-dark-conversions-talents.sql');
