-- Rifts Dimension Book 13: Fleets of the Three Galaxies: two held TW missile
-- rows brought to this book's p.91.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~435-fleets-of-the-three-galaxies-held-missile-fixes.sql
--
-- Standing ruling of 2026-12-03: an entry already held in the same system
-- takes the newest book's figures, the old ones noted in the same field.
-- Read off a render of printed 91:
--   AMM-Mark 12: medium-range 750,000, long-range 900,000 per missile, TW
--     cruise missiles one million (held: long-range or cruise 900,000).
--     cost stays 750000, the medium-range price both books print.
--   NM-Mark 20: effective only on spacecraft equal to or smaller than a space
--     shuttle, or an individual weapon system (turret, sensor cluster, bay
--     door) of a sub-capital or capital ship (held: no larger than a star
--     fighter).
-- Ruling of 2026-12-04: both rows keep their Dimension Book 6 citation and
-- name this book in the corrected text, so neither survey's row count moves.
--
-- Guarded on the held text, so a re-run is a no-op. The tilde number is
-- claimed at merge.

UPDATE gear
   SET cost_note = 'Medium-range 750,000 credits per missile, long-range 900,000 per missile and TW cruise missiles one million, per Rifts Dimension Book 13: Fleets of the Three Galaxies p.91; The Three Galaxies p.130 priced long-range or cruise at 900,000 per missile.'
 WHERE slug = 'amm-mark-12-anti-magic-missile'
   AND cost_note = 'Medium-range 750,000 credits per missile; long-range or cruise 900,000 per missile.';

UPDATE gear
   SET description = replace(description,
         'but only on craft no larger than a star fighter,',
         'but only on spacecraft equal to or smaller than a space shuttle, or on an individual weapon system (turret, sensor cluster, bay door) of a sub-capital or capital ship (Rifts Dimension Book 13: Fleets of the Three Galaxies p.91; The Three Galaxies p.131 had said craft no larger than a star fighter),')
 WHERE slug = 'nm-mark-20-negate-mechanics-mini-missile'
   AND instr(description, 'but only on craft no larger than a star fighter,') > 0;

-- Read-backs.

SELECT 'the AMM-Mark 12 cost_note carries the p.91 prices and the older one' AS assertion, count(*) AS got, 1 AS want
  FROM gear
 WHERE slug = 'amm-mark-12-anti-magic-missile'
   AND cost = 750000
   AND instr(cost_note, 'TW cruise missiles one million, per Rifts Dimension Book 13: Fleets of the Three Galaxies p.91') > 0
   AND instr(cost_note, 'p.130 priced long-range or cruise at 900,000') > 0;

SELECT 'the NM-Mark 20 size limit is the p.91 one, the older one noted' AS assertion, count(*) AS got, 1 AS want
  FROM gear
 WHERE slug = 'nm-mark-20-negate-mechanics-mini-missile'
   AND instr(description, 'equal to or smaller than a space shuttle') > 0
   AND instr(description, 'p.131 had said craft no larger than a star fighter') > 0
   AND instr(description, 'but only on craft no larger than a star fighter,') = 0;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~435-fleets-of-the-three-galaxies-held-missile-fixes.sql');
