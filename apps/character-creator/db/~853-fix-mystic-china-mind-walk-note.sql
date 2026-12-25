-- Mystic China: what its expanded Mind Walk adds to the Revised Ninjas &
-- Superspies power (p.161-162)
-- 1 martial_art_powers row, variant_note only.
--
-- One-off data script, run once per environment. NOT a migration - it changes a
-- row, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~853-fix-mystic-china-mind-walk-note.sql
--
-- Mystic China (1995, slug mystic-china). Cache page = printed page + 1;
-- printed 161-162 were read whole on 130 dpi renders and compared with the
-- Revised N&S text (printed 124) and the production row on 2026-12-25.
--
-- Ruling (2026-12-20): the expanded Mind Walk is a note on the N&S row, not a
-- second row. So no figure or source_book is changed here. Every figure the two
-- books both print is the same: Spd 2, four melee rounds, two hours, 20% and 60%.
--
-- Guarded: a row whose note already cites Mystic China is left alone, so a
-- re-run appends nothing. An existing note is kept in front of the new text.

UPDATE martial_art_powers SET variant_note = CASE WHEN COALESCE(variant_note, '') = '' THEN '' ELSE variant_note || ' ' END ||
  'Expanded in Mystic China p.161-162, as Meng Qiao, with every Ninjas & Superspies figure unchanged. Added: the spirit can also speak mind to mind with anyone who has telepathy. It can visit other realms, such as the Transition Plane of the Newly Dead, the Hells of the Yama Kings and the Heavens of the Jade Emperor, by following a guide spirit or by wandering, and can later teleport back to any place there it has been. In some realms it becomes embodied in a Spirit Body, seemingly physically present, and cannot teleport until it reaches a focus point or the Spirit Body is killed or dispelled. The spirit is also vulnerable to certain Chi Magic and to Chi Traps, and the empty body to possession by other Chi spirits.'
  WHERE name = 'Mind Walk' AND system = 'ninjas-and-superspies' AND instr(COALESCE(variant_note, ''), 'Mystic China p.') = 0;

-- Read the result back. This script asserts its OWN row and nothing else.
SELECT 'Mind Walk is one N&S row and carries the Mystic China note' AS assertion, count(*) AS got, 1 AS want
  FROM martial_art_powers WHERE name = 'Mind Walk' AND source_book LIKE 'Ninjas & Superspies p.%'
   AND instr(variant_note, 'Mystic China p.161-162') > 0;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~853-fix-mystic-china-mind-walk-note.sql');
