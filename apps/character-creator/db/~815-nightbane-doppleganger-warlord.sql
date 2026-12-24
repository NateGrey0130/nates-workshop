-- Nightbane: the Doppleganger Warlord, a variant on the held nb-doppleganger.
-- Nightlands p.106-107. 1 imported_classes row edited, none added.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- a row, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~815-nightbane-doppleganger-warlord.sql
--
-- A variant and not a second class by Nate's ruling of 2026-12-20. Two variants
-- are stored, because the wizard asks for a pick: the standard Doppleganger,
-- which changes nothing, and the Warlord. A variant's bonuses REPLACE the
-- class's, so the Warlord's saves and S.D.C. are totals: horror factor 2 + 4,
-- S.D.C. 20 + 120. What a variant cannot carry is prose on the class, each
-- entry marked Warlord only.
--
-- Sorts after ~162-band-names-on-eight-classes-percentile-tables.sql, which
-- replaces this class's markdown whole. One UPDATE, guarded on all three
-- anchors and on there being no variants block, so a second run changes nothing
-- and a changed row is left alone rather than half edited.

UPDATE imported_classes
   SET markdown = replace(replace(replace(markdown,
  char(10) || 'special_abilities:',
  char(10) || 'variants:
  - id: standard
    name: "Doppleganger"
  - id: warlord
    name: "Doppleganger Warlord"
    hit_points_base: "P.E. x2 + 2d6 per level"
    horror_factor: "11 in body armor"
    bonuses:
      attributes: { PS: 6, PE: 3, PP: 2, Spd: 6 }
      combat: { initiative: 1 }
      saves: { horror_factor: 6 }
      pools: { sdc: 140 }
special_abilities:'),
  char(10) || 'restrictions: [',
  char(10) || '  - name: "Warlord Only: Rapid Healing"
    description: "Warlord only: heals 1 S.D.C. or Hit Point, plus P.E. bonuses if any, every minute instead of every hour."
  - name: "Warlord Only: Life Span"
    description: "Warlord only: lives for more than 2,000 years."
  - name: "Warlord Only: Magic"
    description: "Warlord only: the P.P.E. is the standard Doppleganger''s, except that the double of a human magician has the counterpart''s full P.P.E. rather than two-thirds of it."
  - name: "Warlord Only: Skill Bonus"
    description: "Warlord only: +5% to four skills of choice. Add it by hand."
  - name: "Warlord Only: Weakness and Play"
    description: "Warlord only: magic weapons and artifacts inflict double damage, as they do to any Doppleganger, and the chance of psionics is the same. Playable as a renegade, with the G.M.''s permission."
restrictions: ['),
  'No equipment and no money are printed."',
  'No equipment and no money are printed. DOPPLEGANGER WARLORD (Nightlands p.106-107): stored as a variant of this class (Nate, 2026-12-20), beside a standard variant that changes nothing. The book prints +120 S.D.C., double hit points, +6 P.S., +3 P.E., +2 P.P., +6 Spd, +1 initiative, +4 to save vs horror factor and Horror Factor 11 in body armor. The bonuses are read as added to the standard Doppleganger''s, so the variant states totals: S.D.C. 20 + 120 = 140, save vs horror factor 2 + 4 = 6. Double hit points is stored as P.E. x2 + 2D6 per level, which doubles both parts of the normal rule. The faster healing, the life span, the full P.P.E. of a magician''s double, the +5% to four skills of choice, the double damage from magic weapons and artifacts and the renegade line are natural_abilities entries marked Warlord Only."')
 WHERE class_id = 'nb-doppleganger'
   AND instr(markdown, char(10) || 'variants:') = 0
   AND instr(markdown, char(10) || 'special_abilities:') > 0
   AND instr(markdown, char(10) || 'restrictions: [') > 0
   AND instr(markdown, 'No equipment and no money are printed."') > 0;

-- Read the result back. This script asserts its OWN edits and nothing else.
SELECT 'nb-doppleganger has one variants block' AS assertion,
       (length(markdown) - length(replace(markdown, char(10) || 'variants:', ''))) / 10 AS got, 1 AS want
  FROM imported_classes WHERE class_id = 'nb-doppleganger';
SELECT 'the Warlord variant and its S.D.C. are in' AS assertion, count(*) AS got, 1 AS want
  FROM imported_classes WHERE class_id = 'nb-doppleganger'
   AND instr(markdown, '  - id: warlord') > 0 AND instr(markdown, 'pools: { sdc: 140 }') > 0;
SELECT 'the five Warlord Only entries are in' AS assertion,
       (length(markdown) - length(replace(markdown, 'name: "Warlord Only: ', ''))) / 21 AS got, 5 AS want
  FROM imported_classes WHERE class_id = 'nb-doppleganger';
SELECT 'the reading is in the extraction notes' AS assertion, count(*) AS got, 1 AS want
  FROM imported_classes WHERE class_id = 'nb-doppleganger'
   AND instr(markdown, 'DOPPLEGANGER WARLORD (Nightlands p.106-107)') > 0;
SELECT 'no CR in the stored markdown' AS assertion, count(*) AS got, 0 AS want
  FROM imported_classes WHERE class_id = 'nb-doppleganger' AND instr(markdown, char(13)) > 0;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~815-nightbane-doppleganger-warlord.sql');
