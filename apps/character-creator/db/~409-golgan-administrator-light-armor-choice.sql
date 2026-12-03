-- The Golgan Administrator gets the light body armour choice that
-- fix-category-gear-rows.sql gives every other class - the BOOK-INGEST-AUDIT
-- F115 correction, for a class imported after it.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local  apps/character-creator/db/~409-golgan-administrator-light-armor-choice.sql
--   node scripts/d1-apply.mjs --remote apps/character-creator/db/~409-golgan-administrator-light-armor-choice.sql
--
-- add-golgan-administrator-class.sql names `item_id: "light-mdc-body-armor"`,
-- the category row fix-category-gear-rows.sql turns into a choice of real
-- suits. On a clean build that fix sorts after the add script, so the repo
-- rebuilds the choice; production ran the fix before the class existed and
-- kept the placeholder. repo-vs-live.mjs --offenders reported this one field
-- on 2026-12-02.
--
-- The book agrees: printed 58 gives the Administrator a generic light suit of
-- M.D. body armor, not a named one.
--
-- The statement and its guard are ~073-adna-nomad-light-armor-choice.sql's, for
-- this one class. THIS SCRIPT CHANGES PRODUCTION: one row, and on a clean build
-- it finds nothing to replace. The tilde number is claimed at merge.

UPDATE imported_classes
   SET markdown = replace(markdown,
         '  - { item_id: "light-mdc-body-armor", qty: 1 }',
         '  - { choose: 1, label: "light M.D.C. body armor", qty: 1, from: ["dog-pack-dpm-riot-armor", "plastic-man-body-armor", "ca-2-light-dead-boy-armor", "urban-warrior-body-armor"] }'),
       updated_at = datetime('now')
 WHERE class_id = 'golgan-administrator'
   AND instr(markdown, '  - { item_id: "light-mdc-body-armor", qty: 1 }') > 0
   AND (SELECT count(*) FROM gear
         WHERE slug IN ('dog-pack-dpm-riot-armor', 'plastic-man-body-armor', 'ca-2-light-dead-boy-armor', 'urban-warrior-body-armor'))
     + (SELECT count(*) FROM catalog_redirects r JOIN gear g ON g.id = r.to_id
         WHERE r.catalog = 'gear'
           AND r.from_key IN ('dog-pack-dpm-riot-armor', 'plastic-man-body-armor', 'ca-2-light-dead-boy-armor', 'urban-warrior-body-armor')) = 4;

-- Read the result back. A guard that matched nothing must fail here, not pass.

SELECT 'the Golgan Administrator holds the light armour choice' AS assertion, count(*) AS got, 1 AS want
  FROM imported_classes
 WHERE class_id = 'golgan-administrator'
   AND instr(markdown, 'label: "light M.D.C. body armor", qty: 1, from: ["dog-pack-dpm-riot-armor"') > 0
   AND instr(markdown, 'item_id: "light-mdc-body-armor"') = 0;

INSERT INTO data_script_runs (filename) VALUES ('~409-golgan-administrator-light-armor-choice.sql');
