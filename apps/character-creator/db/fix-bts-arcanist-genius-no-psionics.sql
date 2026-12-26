-- The Arcanist and the Natural / Genius roll for no psionics, Beyond the
-- Supernatural p.52 and p.59 (BOOK-INGEST-AUDIT.md F249).
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/fix-bts-arcanist-genius-no-psionics.sql
--
-- Both P.C.C.s print "needs a 15 or higher" to save vs psychic attack and have
-- no psychic powers. Neither stated psionics_allowed, so the wizard offered
-- them the random psionics roll, and a rolled minor or major tier gave powers
-- and a save of 12. With the key they never roll, and the save is the
-- non-psychic 15 that js/derive.js gives a class with no psionics block. The
-- Parapsychologist already states the key; the Nega-Psychic states its own 10.

-- == bts-arcanist ==
UPDATE imported_classes
   SET markdown = replace(markdown,
         char(10) || 'ppe_base: "6d6, +1d6 per additional level starting at level two"' || char(10),
         char(10) || 'ppe_base: "6d6, +1d6 per additional level starting at level two"' || char(10)
           || 'psionics_allowed: false' || char(10))
 WHERE class_id = 'bts-arcanist'
   AND instr(markdown, 'psionics_allowed') = 0;

-- == bts-natural-genius ==
UPDATE imported_classes
   SET markdown = replace(markdown,
         char(10) || 'ppe_base: "4d4+10"' || char(10),
         char(10) || 'ppe_base: "4d4+10"' || char(10)
           || 'psionics_allowed: false' || char(10))
 WHERE class_id = 'bts-natural-genius'
   AND instr(markdown, 'psionics_allowed') = 0;

-- Read back: expect 2 rows, each with one_key = 1 and has_cr = 0.
SELECT class_id,
       (length(markdown) - length(replace(markdown, char(10) || 'psionics_allowed: false' || char(10), '')))
         / length(char(10) || 'psionics_allowed: false' || char(10)) AS one_key,
       instr(markdown, char(13)) > 0 AS has_cr
  FROM imported_classes
 WHERE class_id IN ('bts-arcanist', 'bts-natural-genius')
 ORDER BY class_id;

-- Records this run. REQUIRED: the smoke test fails a data script that has no
-- footer, or whose footer names a different file.
INSERT INTO data_script_runs (filename) VALUES ('fix-bts-arcanist-genius-no-psionics.sql');
