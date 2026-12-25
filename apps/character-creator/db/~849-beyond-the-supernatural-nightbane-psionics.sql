-- Beyond the Supernatural (1st edition): the three psychic powers it prints that
-- the catalog holds under Nightbane's name (BOOK-INGEST-AUDIT F203).
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~849-beyond-the-supernatural-nightbane-psionics.sql
--
-- `psionic_powers.system` holds one game, and these three say `nightbane`, so a
-- character of this game was never offered them. A price row for a game now
-- also offers the power to it (js/psionic-costs.js), so each gets one, at the
-- held price, which is the printed one: Induce Pain 2 per minute (p.77, the
-- held isp_note, kept by the NULL), Divination 3 (p.86) and
-- Mediumship/Clairsentience 4 (p.87).
--
-- The held rows keep their tag: Rifts, which has no price row, is still not
-- offered them.
--
-- INSERT OR IGNORE on the (power_name, system) key. A re-run is a no-op.

INSERT OR IGNORE INTO psionic_system_costs (power_name, system, isp, isp_note, note, source_book)
SELECT 'Induce Pain', 'beyond-the-supernatural', 2, NULL, NULL,
       'Beyond the Supernatural (1st edition) p.77'
 WHERE EXISTS (SELECT 1 FROM psionic_powers WHERE name = 'Induce Pain');

INSERT OR IGNORE INTO psionic_system_costs (power_name, system, isp, isp_note, note, source_book)
SELECT 'Divination', 'beyond-the-supernatural', 3, NULL, NULL,
       'Beyond the Supernatural (1st edition) p.86'
 WHERE EXISTS (SELECT 1 FROM psionic_powers WHERE name = 'Divination');

INSERT OR IGNORE INTO psionic_system_costs (power_name, system, isp, isp_note, note, source_book)
SELECT 'Mediumship/Clairsentience', 'beyond-the-supernatural', 4, NULL, NULL,
       'Beyond the Supernatural (1st edition) p.87'
 WHERE EXISTS (SELECT 1 FROM psionic_powers WHERE name = 'Mediumship/Clairsentience');

-- Read the result back. This script asserts its OWN rows and nothing else.

SELECT 'three Nightbane-held powers priced for this game' AS assertion, count(*) AS got, 3 AS want
  FROM psionic_system_costs
 WHERE system = 'beyond-the-supernatural'
   AND ((power_name = 'Induce Pain' AND isp = 2)
     OR (power_name = 'Divination' AND isp = 3)
     OR (power_name = 'Mediumship/Clairsentience' AND isp = 4));

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~849-beyond-the-supernatural-nightbane-psionics.sql');
