-- Eight race and occupation pairs that the two classes disagreed about.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
-- Each pair was named by the race's occ_restrictions only and refused by the
-- occupation's race_restrictions, so nobody could pick it. Every page below
-- was read off a render on 2027-01-01.
--
-- THE RACE'S BOOK NAMES THE OCCUPATION, so the occupation lists the race:
--   bayou-ursine -> psi-slinger   D-Bees of North America p.35, by name twice
--   noli-bushman -> psi-slayer    D-Bees of North America p.145, by name
-- Each occupation's own book is older and says humans (and Psi-Stalkers) only.
-- The later book's named race is the exception, as the Faustian is in ~933.
--
-- THE RACE'S LIST WAS WRONG, so the occupation comes off it:
--   rifts-bearman, rifts-quillback, bayou-ursine -> coalition-grunt
--     RUE p.233: humans and Psi-Stalkers only. The Bearman's page (Conversion
--     Book One p.76) and the Ursine's (p.35) say Grunt "(equivalent)", a
--     soldier of some other army, which is the merc-soldier both already list.
--     The Quillback's (p.105) says plain Grunt, read the same way, as the
--     greot-hunter row reads Grunt/Soldier: merc-soldier takes its place.
--   rifts-minotaur -> atlantean-nomad, iss-intel-specter, iss-specter
--     Conversion Book One p.93 names none of the three. It says any Adventurer
--     or Scholar O.C.C., and the import listed the whole optional group. The
--     Nomad is a True Atlantean (Atlantis p.17). The Specters are Coalition
--     police, optional only by our filing, and the page gives the Minotaur
--     the equivalents of the CS military and not the CS itself.
--
-- LEFT ALONE: greot-hunter -> psi-slinger. The books conflict, and it waits on
-- Nate; regression-race-restrictions.mjs names it with the two pages.
--
-- Each UPDATE is guarded on the text it replaces, so a re-run is a no-op.

-- psi-slinger takes the Bayou Ursine.
UPDATE imported_classes SET markdown = replace(markdown,
'  only: ["none", "mutant-psi-stalker"]
  note: "Racial Restrictions: Humans and Psi-Stalkers only (printed 100). ',
'  only: ["none", "mutant-psi-stalker", "bayou-ursine"]
  note: "Racial Restrictions: Humans and Psi-Stalkers only (printed 100). Rifts World Book 30: D-Bees of North America p.35 adds the Bayou Ursine by name. ')
 WHERE class_id = 'psi-slinger' AND instr(markdown,
'  only: ["none", "mutant-psi-stalker"]
  note: "Racial Restrictions: Humans and Psi-Stalkers only (printed 100). ') > 0;

-- psi-slayer takes the Noli.
UPDATE imported_classes SET markdown = replace(markdown,
'  only: ["none", "faustian"]',
'  only: ["none", "faustian", "noli-bushman"]')
 WHERE class_id = 'psi-slayer' AND instr(markdown,
'  only: ["none", "faustian"]') > 0;

UPDATE imported_classes SET markdown = replace(markdown,
'The Anvil Galaxy p.36 adds the Faustian by name."',
'The Anvil Galaxy p.36 adds the Faustian by name, and Rifts World Book 30: D-Bees of North America p.145 the Noli."')
 WHERE class_id = 'psi-slayer' AND instr(markdown,
'The Anvil Galaxy p.36 adds the Faustian by name."') > 0;

UPDATE imported_classes SET markdown = replace(markdown,
'The Anvil Galaxy p.36 names the Faustian as a race
    that takes it, so "faustian" is listed too; no other race is.',
'The Anvil Galaxy p.36 names the Faustian as a race
    that takes it, and D-Bees of North America p.145 the Noli, so "faustian"
    and "noli-bushman" are listed too; no other race is.')
 WHERE class_id = 'psi-slayer' AND instr(markdown,
'The Anvil Galaxy p.36 names the Faustian as a race
    that takes it, so "faustian" is listed too; no other race is.') > 0;

-- The Bearman's Grunt (equivalent) is the Merc Soldier it already lists.
UPDATE imported_classes SET markdown = replace(replace(markdown,
'"coalition-grunt", "merc-soldier"',
'"merc-soldier"'),
'and the Grunt is the Coalition Grunt plus the Merc Soldier as its non-Coalition equivalent.',
'and the Grunt (equivalent) is the Merc Soldier, because the Coalition Grunt is humans and Psi-Stalkers only (RUE p.233).')
 WHERE class_id = 'rifts-bearman' AND instr(markdown, '"coalition-grunt", "merc-soldier"') > 0;

-- The Quillback's Grunt is the Merc Soldier. The sentence is in the note and in
-- the extraction notes, and replace() corrects both.
UPDATE imported_classes SET markdown = replace(replace(markdown,
'"coalition-grunt", "sheriffs-deputy"',
'"merc-soldier", "sheriffs-deputy"'),
'and Grunt the Coalition Grunt.',
'and Grunt the Merc Soldier, because the Coalition Grunt is humans and Psi-Stalkers only (RUE p.233).')
 WHERE class_id = 'rifts-quillback' AND instr(markdown, '"coalition-grunt", "sheriffs-deputy"') > 0;

-- The Ursine's Coalition Grunt (equivalent) is the Merc Soldier it already
-- lists. Its restriction note quotes the page, so that stays.
UPDATE imported_classes SET markdown = replace(replace(markdown,
'"combat-cyborg", "coalition-grunt", ',
'"combat-cyborg", '),
'Combat Cyborg, Coalition Grunt, the four non-Momano Headhunters, Merc Soldier, Pirate,',
'Combat Cyborg, the four non-Momano Headhunters, Merc Soldier (also the Coalition Grunt (equivalent), because RUE p.233 limits the Coalition Grunt itself to humans and Psi-Stalkers), Pirate,')
 WHERE class_id = 'bayou-ursine' AND instr(markdown, '"combat-cyborg", "coalition-grunt", ') > 0;

-- The Minotaur loses the three its page never names.
UPDATE imported_classes SET markdown = replace(replace(replace(replace(markdown,
'"saloon-bum", "atlantean-nomad", "body-fixer"',
'"saloon-bum", "body-fixer"'),
'"wilderness-scout", "iss-intel-specter", "iss-specter", "caf-scientist"',
'"wilderness-scout", "caf-scientist"'),
'(its `optional` group) except `cyber-doc`.',
'(its `optional` group) except `cyber-doc`, the Atlantean Nomad (a True Atlantean) and the two ISS Specters (Coalition police, humans only).'),
'minus `cyber-doc`, because a group token cannot carve out one exception.',
'minus `cyber-doc`, because a group token cannot carve out one exception. Three came off on 2027-01-01, none of them named by the page: `atlantean-nomad` is a True Atlantean (Atlantis p.17), and `iss-specter` and `iss-intel-specter` are Coalition police, where the page gives the equivalents of the CS military.')
 WHERE class_id = 'rifts-minotaur' AND instr(markdown, '"saloon-bum", "atlantean-nomad", "body-fixer"') > 0;

-- Read the result back rather than trusting the exit code.
SELECT 'the two occupations list the race its book names' AS assertion, count(*) AS got, 2 AS want
  FROM imported_classes
 WHERE (class_id = 'psi-slinger'
        AND instr(markdown, '  only: ["none", "mutant-psi-stalker", "bayou-ursine"]') > 0
        AND instr(markdown, 'p.35 adds the Bayou Ursine by name') > 0)
    OR (class_id = 'psi-slayer'
        AND instr(markdown, '  only: ["none", "faustian", "noli-bushman"]') > 0
        AND instr(markdown, 'D-Bees of North America p.145 the Noli."') > 0
        AND instr(markdown, 'and "noli-bushman" are listed too') > 0);

SELECT 'three races offer the Merc Soldier and not the Coalition Grunt' AS assertion, count(*) AS got, 3 AS want
  FROM imported_classes
 WHERE class_id IN ('rifts-bearman', 'rifts-quillback', 'bayou-ursine')
   AND instr(markdown, '"merc-soldier"') > 0
   AND instr(markdown, 'coalition-grunt') = 0
   AND instr(markdown, 'RUE p.233') > 0;

SELECT 'the Minotaur no longer offers the Nomad or the Specters' AS assertion, count(*) AS got, 1 AS want
  FROM imported_classes
 WHERE class_id = 'rifts-minotaur'
   AND instr(markdown, '"atlantean-nomad"') = 0
   AND instr(markdown, '"iss-specter"') = 0
   AND instr(markdown, '"iss-intel-specter"') = 0
   AND instr(markdown, 'Three came off on 2027-01-01') > 0
   AND instr(markdown, 'the Atlantean Nomad (a True Atlantean)') > 0;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~934-race-and-occupation-lists-agree.sql');
