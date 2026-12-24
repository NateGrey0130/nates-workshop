-- The Nightbane R.C.C. names the twelve education packages, Nightbane Survival
-- Guide printed 60-65.
--
-- One-off data script, run once per environment. NOT a migration.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/fix-nb-nightbane-education-packages.sql
--
-- nb-nightbane's occ_restrictions.only listed the four core packages, the
-- Sorcerer and the Mystic, so no character could take one of the twelve
-- packages this book prints as an optional replacement for the Basic package.
-- Nate's ruling, 2026-12-20: the twelve are package O.C.C.s offered beside the
-- core four. Three edits: the list, its note, and the one sentence of the lore
-- that counts the packages. Each is guarded on the text it replaces, so a
-- second run changes nothing. The restriction runs the other way already: every
-- package names nb-nightbane in its own race_restrictions.
--
-- Sorts after add-nb-nightbane-class.sql, which it corrects.

UPDATE imported_classes
   SET markdown = replace(markdown,
         '  only: ["nb-package-basic", "nb-package-resistance", "nb-package-nocturne", "nb-package-warlord", "nb-nightbane-sorcerer", "nb-nightbane-mystic"]',
         '  only: ["nb-package-basic", "nb-package-resistance", "nb-package-nocturne", "nb-package-warlord", "nb-nightbane-sorcerer", "nb-nightbane-mystic", "nb-package-street-schooled", "nb-package-street-thug", "nb-package-high-school", "nb-package-associates", "nb-package-bachelors", "nb-package-first-responder", "nb-package-light-laborer", "nb-package-heavy-laborer", "nb-package-mechanic", "nb-package-computer", "nb-package-soldier", "nb-package-driver"]'),
       updated_at = datetime('now')
 WHERE class_id = 'nb-nightbane'
   AND instr(markdown, '"nb-nightbane-sorcerer", "nb-nightbane-mystic"]') > 0;

UPDATE imported_classes
   SET markdown = replace(markdown,
         'or trains as a Nightbane Sorcerer or Nightbane Mystic (printed 118-120). Survey D2."',
         'or trains as a Nightbane Sorcerer or Nightbane Mystic (printed 118-120). Survey D2. With the G.M.''s permission, one of the twelve education packages in Nightbane Survival Guide p.60-65 may be taken in place of the Basic package."'),
       updated_at = datetime('now')
 WHERE class_id = 'nb-nightbane'
   AND instr(markdown, '(printed 118-120). Survey D2."') > 0;

UPDATE imported_classes
   SET markdown = replace(markdown,
         '- or learns magic as a Nightbane Sorcerer or Nightbane Mystic.' || char(10),
         '- or learns magic as a Nightbane Sorcerer or Nightbane Mystic. If the Game' || char(10) ||
         'Master allows it, one of twelve education packages, from Street Schooled to' || char(10) ||
         'Driver/Delivery/Trucker, may take the place of the Basic package.' || char(10)),
       updated_at = datetime('now')
 WHERE class_id = 'nb-nightbane'
   AND instr(markdown, '- or learns magic as a Nightbane Sorcerer or Nightbane Mystic.' || char(10)) > 0;

-- Read the result back.
SELECT 'nb-nightbane names the twelve education packages' AS assertion, count(*) AS got, 1 AS want
  FROM imported_classes
 WHERE class_id = 'nb-nightbane'
   AND instr(markdown, '"nb-nightbane-mystic", "nb-package-street-schooled", "nb-package-street-thug", "nb-package-high-school", "nb-package-associates", "nb-package-bachelors", "nb-package-first-responder", "nb-package-light-laborer", "nb-package-heavy-laborer", "nb-package-mechanic", "nb-package-computer", "nb-package-soldier", "nb-package-driver"]') > 0;

SELECT 'its note and its lore both say so' AS assertion, count(*) AS got, 1 AS want
  FROM imported_classes
 WHERE class_id = 'nb-nightbane'
   AND instr(markdown, 'Nightbane Survival Guide p.60-65 may be taken') > 0
   AND instr(markdown, 'may take the place of the Basic package.') > 0
   AND instr(markdown, char(13)) = 0;

INSERT INTO data_script_runs (filename) VALUES ('fix-nb-nightbane-education-packages.sql');
