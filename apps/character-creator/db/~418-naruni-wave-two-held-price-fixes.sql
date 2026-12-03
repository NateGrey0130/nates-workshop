-- Rifts Dimension Book 8: Naruni Wave Two (2004): three held K-HEX rows
-- brought to this book's p.95 prices.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~418-naruni-wave-two-held-price-fixes.sql
--
-- Batch choice of 2026-12-03, taken on the survey's recommendation under the
-- standing ruling that the newest book wins in the same system: the K-HEX
-- plastique cube and the NE-10G grenades take this book's p.95 prices, the
-- Phase World Sourcebook (p.56) figures noted on each row. Read off a render
-- of printed 95: cube 250 credits (held 1000), NE-10G fragmentation 500
-- (held 400), high explosive 600 (held 500). Damage and areas agree. The
-- NE-20G micro-grenades print the held 300 and 350 and are not touched.
-- The rows keep their Phase World Sourcebook citation: this book is named in
-- cost_note, so neither survey's row count moves.
--
-- Guarded on the held price, so a re-run is a no-op. The tilde number is
-- claimed at merge.

UPDATE gear
   SET cost = 250,
       cost_note = 'Per cube. 250 credits in Rifts Dimension Book 8: Naruni Wave Two p.95 (2004); the Phase World Sourcebook p.56 priced it at 1000, and Naruni Wave Two''s own back-stock list (p.22) still repeats 1000.'
 WHERE slug = 'k-hex-plastique-cube'
   AND cost = 1000;

UPDATE gear
   SET cost = 500,
       cost_note = '500 credits in Rifts Dimension Book 8: Naruni Wave Two p.95 (2004); the Phase World Sourcebook p.56 priced it at 400.'
 WHERE slug = 'ne-10g-fragmentation-grenade'
   AND cost = 400;

UPDATE gear
   SET cost = 600,
       cost_note = '600 credits in Rifts Dimension Book 8: Naruni Wave Two p.95 (2004); the Phase World Sourcebook p.56 priced it at 500.'
 WHERE slug = 'ne-10g-high-explosive-grenade'
   AND cost = 500;

-- Read-backs.

SELECT 'the three K-HEX rows carry the p.95 prices' AS assertion, count(*) AS got, 3 AS want
  FROM gear
 WHERE (slug = 'k-hex-plastique-cube' AND cost = 250)
    OR (slug = 'ne-10g-fragmentation-grenade' AND cost = 500)
    OR (slug = 'ne-10g-high-explosive-grenade' AND cost = 600);

SELECT 'each names this book and the older price' AS assertion, count(*) AS got, 3 AS want
  FROM gear
 WHERE slug IN ('k-hex-plastique-cube', 'ne-10g-fragmentation-grenade', 'ne-10g-high-explosive-grenade')
   AND instr(cost_note, 'Naruni Wave Two p.95') > 0
   AND instr(cost_note, 'Phase World Sourcebook p.56 priced it at') > 0;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~418-naruni-wave-two-held-price-fixes.sql');
