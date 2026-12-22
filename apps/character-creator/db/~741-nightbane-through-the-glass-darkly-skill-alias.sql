-- Through the Glass Darkly: the held Whittling & Sculpting under this book's
-- name, tagged for Nightbane (printed 10).
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~741-nightbane-through-the-glass-darkly-skill-alias.sql
--
-- Nightbane World Book Three: Through the Glass Darkly (1997) prints
-- Sculpting & Whittling (Technical) on p.10 (cache p011, page_offset 1; folio
-- read off a 150 dpi render) at 30% +5% per level. Production holds it as
-- Whittling & Sculpting (Rifts Ultimate Edition), Technical, 30% +5%, tagged
-- ["rifts","palladium-fantasy","dead-reign"] on 2026-12-22 (--remote). Same
-- skill, same figures: no second row (survey recommendation, ruled by Nate
-- 2026-12-20). Instead:
--   - this book's name resolves to the held row through catalog_redirects
--     (reason 'rename', the shape rename-skills-to-rue.sql gives a book's
--     other name), keyed on the held row's name, never an id;
--   - nightbane joins its systems, so a Nightbane character can pick it.
-- No skill_system_bases row: the base and per-level figures do not differ.
-- The held row's own figures and citation are untouched.
--
-- A SEPARATE FILE, sorted after the generated ~694, because rows-sql.mjs
-- writes only INSERT OR IGNORE catalog rows. It sorts after
-- zzzzzzzzzzzzzzzz-tag-skill-systems.sql, which sets systems on a clean
-- build, so the tag is not undone by a rebuild; the tag is appended to the
-- array the row holds, so every other game's tag stays.
--
-- Guarded: INSERT OR IGNORE on the (catalog, from_key) key, and the systems
-- update only where the array lacks "nightbane". A re-run is a no-op.

INSERT OR IGNORE INTO catalog_redirects (catalog, from_key, to_id, reason)
SELECT 'skills', 'Sculpting & Whittling', id, 'rename' FROM skills WHERE name = 'Whittling & Sculpting';

UPDATE skills SET systems = json_insert(systems, '$[#]', 'nightbane')
 WHERE name = 'Whittling & Sculpting'
   AND systems IS NOT NULL AND json_valid(systems) AND instr(systems, '"nightbane"') = 0;

-- Read the result back.
SELECT 'Sculpting & Whittling resolves to the held Whittling & Sculpting' AS assertion,
       count(*) AS got, 1 AS want
  FROM catalog_redirects r JOIN skills s ON s.id = r.to_id
 WHERE r.catalog = 'skills' AND r.from_key = 'Sculpting & Whittling'
   AND s.name = 'Whittling & Sculpting';
SELECT 'Whittling & Sculpting is tagged nightbane' AS assertion,
       count(*) AS got, 1 AS want
  FROM skills
 WHERE name = 'Whittling & Sculpting'
   AND (systems IS NULL OR instr(systems, '"nightbane"') > 0);

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~741-nightbane-through-the-glass-darkly-skill-alias.sql');
