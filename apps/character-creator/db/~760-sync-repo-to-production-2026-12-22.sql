-- The repo is brought up to production: 18 fields across 18 rows.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local  apps/character-creator/db/~760-sync-repo-to-production-2026-12-22.sql
--   node scripts/d1-apply.mjs --remote apps/character-creator/db/~760-sync-repo-to-production-2026-12-22.sql
--
-- THE POLICY is BOOK-INGEST-AUDIT F105 (Nate, 2026-09-27): where a rebuild and
-- production disagree on a value, PRODUCTION WINS and the repo is repaired.
-- Every statement is guarded on the rebuild's own text, so IN PRODUCTION THIS
-- CHANGES NOTHING. ~042-f105-sync-repo-to-production.sql is the precedent.
--
-- Found by `repo-vs-live.mjs --offenders` on a clean tree at 64775c77. No row
-- was missing or extra, and these 18 were every difference it printed. All
-- have one shape: a rebuild runs the files in filename order, and production
-- ran them in the order they were written (data_script_runs, read --remote).
--
-- PSIONIC POWERS, 16 rows, live 'rifts' / repo NULL. The Oni Ninja Techniques.
-- add-phase-world-sourcebook-ninja-techniques.sql writes 'rifts' on purpose and
-- ran live on 2026-12-01. untag-cross-system.sql and
-- zzzz-untag-escaped-psionics.sql clear EVERY tag, and ran live in August; on a
-- rebuild both sort after the add script. The same fault as the Phase powers
-- (zzzzzzzzzzzzzzz-retag-game-psionics.sql), Psyscape and Africa (~042) and
-- China 2 (~070). Keyed on the book: all 16 rows citing it carry the tag live.
--
-- MILITARY FORTIFICATION, skills.systems, the same three games in another
-- order. ~702 appends dead-reign and ~704 appends splicers. Live, ~704 ran
-- first (12:53 against 13:13 on 2026-12-22), after ~702 was renumbered.
-- Nothing reads the order; it is written so the comparison comes back clean.
--
-- GLINERACH, one skill name in the class markdown, live "Writing" / repo
-- "Creative Writing". add-glinerach-class.sql writes the book's "Writing" and
-- ran live on 2026-12-03. fix-class-skill-names-to-rue.sql and
-- zz-canonicalise-class-skill-names.sql rename it, and ran live in August; on a
-- rebuild both sort after the add script. The old name still resolves through
-- its catalog_redirects row, and the entry states its own base (45%, +5%), so
-- the class plays the same either way. Whether glinerach should say Creative
-- Writing is a separate question and is not settled here.

UPDATE psionic_powers SET system = 'rifts'
 WHERE system IS NULL
   AND source_book LIKE 'Rifts Dimension Book 3: Phase World Sourcebook p.%';

UPDATE skills SET systems = '["rifts","splicers","dead-reign"]'
 WHERE name = 'Military Fortification'
   AND systems = '["rifts","dead-reign","splicers"]';

UPDATE imported_classes
   SET markdown = replace(markdown,
         '{ name: "Creative Writing", base: 45, per_level: 5, note: "+20%; the use of words',
         '{ name: "Writing", base: 45, per_level: 5, note: "+20%; the use of words'),
       updated_at = datetime('now')
 WHERE class_id = 'glinerach'
   AND instr(markdown, '{ name: "Creative Writing", base: 45, per_level: 5, note: "+20%; the use of words') > 0;

-- ASSERTIONS. Each reads only the rows above.

SELECT 'the 16 Oni Ninja Techniques are tagged rifts' AS assertion, count(*) AS got, 16 AS want
  FROM psionic_powers
 WHERE system = 'rifts' AND source_book LIKE 'Rifts Dimension Book 3: Phase World Sourcebook p.%';

SELECT 'Military Fortification holds its games in the production order' AS assertion, count(*) AS got, 1 AS want
  FROM skills WHERE name = 'Military Fortification' AND systems = '["rifts","splicers","dead-reign"]';

SELECT 'glinerach holds the production skill name' AS assertion, count(*) AS got, 1 AS want
  FROM imported_classes
 WHERE class_id = 'glinerach' AND instr(markdown, '{ name: "Writing", base: 45') > 0
   AND instr(markdown, '"Creative Writing"') = 0;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~760-sync-repo-to-production-2026-12-22.sql');
