-- A Faustian may be a Psi-Slayer or a Mind Bleeder.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
-- Rifts Dimension Book 5: The Anvil Galaxy p.36 says the Faustian takes a
-- Psychic O.C.C. only, and names both of these. The Faustian row allows
-- them (occ_restrictions only group:psychic). The two occupations refused:
-- each said race_restrictions only ["none"], the no-race case, and either
-- side may refuse a pairing. Psyscape wrote them for their own race before
-- the Faustian was printed.
--
-- "faustian" is added beside "none", as RUE and Juicer Uprising races are on
-- the Juicer. No other race is named, so no other race gains either one.
--
-- Each UPDATE is guarded on the text it replaces, so a re-run is a no-op.

UPDATE imported_classes SET markdown = replace(markdown,
'  only: ["none"]
  note: "Humans only (Psyscape p.73). In Rifts a human takes no R.C.C., so \"none\" is the human case."',
'  only: ["none", "faustian"]
  note: "Humans only (Psyscape p.73). In Rifts a human takes no R.C.C., so \"none\" is the human case. Rifts Dimension Book 5: The Anvil Galaxy p.36 adds the Faustian by name."')
 WHERE class_id = 'psi-slayer' AND instr(markdown,
'  only: ["none"]
  note: "Humans only (Psyscape p.73). In Rifts a human takes no R.C.C., so \"none\" is the human case."') > 0;

UPDATE imported_classes SET markdown = replace(markdown,
'stored as only ["none"],
    the reserved human case - it permits humans and forbids pairing with any
    D-bee/R.C.C. race.',
'stored as ["none"],
    the reserved human case. The Anvil Galaxy p.36 names the Faustian as a race
    that takes it, so "faustian" is listed too; no other race is.')
 WHERE class_id = 'psi-slayer' AND instr(markdown,
'stored as only ["none"],
    the reserved human case - it permits humans and forbids pairing with any
    D-bee/R.C.C. race.') > 0;

UPDATE imported_classes SET markdown = replace(markdown,
'  only: ["none"]
  note: "The Mind Bleeder is a human-looking D-bee race, so the R.C.C. IS the race and takes no other. In Rifts a human character takes no R.C.C., so \"none\" is the no-race case. Psyscape p.52-55."',
'  only: ["none", "faustian"]
  note: "The Mind Bleeder is a human-looking D-bee race, so the R.C.C. IS the race, and \"none\" is that no-race case (Psyscape p.52-55). The one exception is the Faustian: Rifts Dimension Book 5: The Anvil Galaxy p.36 lets it be the equivalent of a Mind Bleeder, on its own attribute dice."')
 WHERE class_id = 'mind-bleeder' AND instr(markdown,
'  only: ["none"]
  note: "The Mind Bleeder is a human-looking D-bee race, so the R.C.C. IS the race and takes no other. In Rifts a human character takes no R.C.C., so \"none\" is the no-race case. Psyscape p.52-55."') > 0;

UPDATE imported_classes SET markdown = replace(markdown,
'- category occ with attribute_dice and race_restrictions only ["none"],
    following',
'- category occ with attribute_dice and race_restrictions ["none"] (plus
    "faustian", named by The Anvil Galaxy p.36), following')
 WHERE class_id = 'mind-bleeder' AND instr(markdown,
'- category occ with attribute_dice and race_restrictions only ["none"],
    following') > 0;

UPDATE imported_classes SET markdown = replace(markdown,
'The page also names Psi-Slayers and the equivalent of Mind Bleeders, but the catalog''s psi-slayer and mind-bleeder rows are restricted to no race, so a faustian cannot pick them until those rows are changed.',
'The page also names Psi-Slayers and the equivalent of Mind Bleeders; the psi-slayer and mind-bleeder rows list faustian for it.')
 WHERE class_id = 'faustian' AND instr(markdown,
'The page also names Psi-Slayers and the equivalent of Mind Bleeders, but the catalog''s psi-slayer and mind-bleeder rows are restricted to no race, so a faustian cannot pick them until those rows are changed.') > 0;

-- Read the result back rather than trusting the exit code.
SELECT 'both occupations list the Faustian beside none' AS assertion, count(*) AS got, 2 AS want
  FROM imported_classes
 WHERE class_id IN ('psi-slayer', 'mind-bleeder')
   AND instr(markdown, '  only: ["none", "faustian"]') > 0
   AND instr(markdown, '  only: ["none"]') = 0;

SELECT 'their notes cite the page' AS assertion, count(*) AS got, 2 AS want
  FROM imported_classes
 WHERE class_id IN ('psi-slayer', 'mind-bleeder')
   AND instr(markdown, 'Rifts Dimension Book 5: The Anvil Galaxy p.36') > 0
   AND instr(markdown, 'race_restrictions only ["none"]') = 0
   AND instr(markdown, 'stored as only ["none"]') = 0;

SELECT 'the Faustian note no longer says it cannot pick them' AS assertion, count(*) AS got, 1 AS want
  FROM imported_classes
 WHERE class_id = 'faustian'
   AND instr(markdown, 'rows list faustian for it') > 0
   AND instr(markdown, 'cannot pick them') = 0;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~933-faustian-psi-slayer-mind-bleeder.sql');
