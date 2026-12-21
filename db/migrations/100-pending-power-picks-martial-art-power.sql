-- Widen `pending_power_picks.kind` so a MARTIAL ART POWER pick can be banked.
--
-- Ninjas & Superspies' martial art forms (printed 82-113) grant more Martial
-- Art Power picks at set levels, and the Worldly martial artist adds extras at
-- 6 and 10. A level-up is never blocked on choosing, so each of those grants
-- banks here like a Talent or a class ability, and this table's `kind` is a
-- five-value CHECK that refuses 'martial_art_power'.
--
-- NO NEW COLUMN. A grant's option list, if it has one, rides in `from_names`
-- (migration 030) the way an ability grant's does, and `slot` tells two grants
-- at one level apart.
--
-- A KIND OF ITS OWN rather than an 'ability' row with `from_names` (ruled on
-- the plan's recommendation, 2026-12-20): an ability pick is spent into
-- `characters.abilities`; a Martial Art Power lands in `characters.powers`
-- with type 'martial_art', where the level-1 picks already put it (plan sys-04
-- row 11).
--
-- THE SAME SINGLE-TABLE REBUILD AS 064, 066 AND 090, measured again rather
-- than assumed, all `--remote` 2026-12-21:
--
--   nothing references it  - sqlite_master rows naming `pending_power_picks`:
--                            the table and idx_pending_power_picks_character
--   one outgoing key       - character_id -> characters(id) ON DELETE CASCADE
--   rows in production     - 10 (8 spell, 2 talent)
--   columns                - 13, in schema.sql's order since 064
--
-- Columns are copied BY NAME, on 066's reasoning: a positional copy is the
-- shape that breaks the next time someone ALTERs this table.
--
-- 'martial_art_power' IS ADDED ALONE, on 064's reasoning: a value nothing can
-- produce is a claim about a future nobody has read a book for.

CREATE TABLE pending_power_picks_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  granted_at_level INTEGER NOT NULL,
  count INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('spell', 'psionic', 'talent', 'talent_purchase', 'ability', 'martial_art_power')),
  spell_levels TEXT,
  spell_traditions TEXT,
  categories TEXT,
  slot INTEGER NOT NULL DEFAULT 0,
  from_names TEXT,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  claimed_at TEXT
);

INSERT INTO pending_power_picks_new
  (id, character_id, granted_at_level, count, kind, spell_levels, spell_traditions,
   categories, slot, from_names, note, created_at, claimed_at)
SELECT
   id, character_id, granted_at_level, count, kind, spell_levels, spell_traditions,
   categories, slot, from_names, note, created_at, claimed_at
  FROM pending_power_picks;

DROP TABLE pending_power_picks;

ALTER TABLE pending_power_picks_new RENAME TO pending_power_picks;

CREATE INDEX IF NOT EXISTS idx_pending_power_picks_character
  ON pending_power_picks (character_id, claimed_at);

-- READBACKS. `d1-apply` applies the file even when one of these fails, so they
-- are a report and not a gate - read them.

SELECT 'the CHECK admits a martial art power' AS assertion, count(*) AS got, 1 AS want
  FROM sqlite_master
 WHERE type = 'table' AND name = 'pending_power_picks'
   AND instr(sql, '''martial_art_power''') > 0;

SELECT 'and still admits the five kinds that existed before' AS assertion, count(*) AS got, 1 AS want
  FROM sqlite_master
 WHERE type = 'table' AND name = 'pending_power_picks'
   AND instr(sql, '''spell''') > 0 AND instr(sql, '''psionic''') > 0
   AND instr(sql, '''talent''') > 0 AND instr(sql, '''talent_purchase''') > 0
   AND instr(sql, '''ability''') > 0;

SELECT 'the index came back with it' AS assertion, count(*) AS got, 1 AS want
  FROM sqlite_master
 WHERE type = 'index' AND name = 'idx_pending_power_picks_character';

SELECT 'all thirteen columns survived the rebuild' AS assertion,
       count(*) AS got, 13 AS want
  FROM pragma_table_info('pending_power_picks');

INSERT OR IGNORE INTO schema_migrations (filename) VALUES ('100-pending-power-picks-martial-art-power.sql');
