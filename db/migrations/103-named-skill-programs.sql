-- named_skill_programs: the named skill programs of Ninjas & Superspies,
-- Splicers and Beyond the Supernatural, the catalog that had no table. N&S
-- prints 38 programs in five kinds (Gizmoteer, Medical, Espionage, Military,
-- Basic; printed 26-35), each a list of NAMED skills drawn from several
-- categories, with a bonus per skill, and a skill taken twice keeps the better
-- bonus (p.26). Neither existing shape holds one: `skills.skill_programs` is a
-- whole category at a fixed base, and `skills.mos` is options written out
-- inside each class, so 38 programs across 16 classes would be copied up to
-- 16 times.
--
-- Ruling of 2026-12-20, taken on the recommendation: one shared catalog for
-- N&S, Splicers and BTS programs. Not taken: `skills.mos` copies per class.
--
-- Keyed on (name, system), not on name: the games print programs of the same
-- name (Communications, Computer, Medical) with different contents.
--
--   kind      the book's division of programs: N&S's gizmoteer, medical,
--             espionage, military, basic. Not CHECKed: Splicers and BTS print
--             divisions of their own, and the data plans fill them.
--   skills    JSON array: [{ "name", "bonus": int|null, "choose_group": int|null }].
--             `name` a `skills.name`; `bonus` the program's +% for it, NULL
--             for none; `choose_group` NULL for a skill the program grants
--             outright, else the group of a select-N part it is offered in.
--   choose    JSON array: [{ "group", "count" }], how many of each
--             `choose_group` the player picks. NULL = nothing to choose.
--   note      what the book says about the program outside its list.
--
-- The JSON columns are CHECKed json_valid so a malformed save is refused by
-- the database, not discovered by the first reader.
--
-- Nothing writes or reads rows yet: the data plans fill it, and the picker is
-- a later row. The catalog editor and the wizard's boot SELECT reach it.
--
-- THE FILE NUMBER IS A PLACEHOLDER, claimed at merge (CLAUDE.md -> Naming).
CREATE TABLE IF NOT EXISTS named_skill_programs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  system TEXT,
  kind TEXT,
  skills TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(skills)),
  choose TEXT CHECK (choose IS NULL OR json_valid(choose)),
  note TEXT,
  source TEXT NOT NULL DEFAULT 'seed',
  source_book TEXT,
  description TEXT,
  UNIQUE (name, system)
);

INSERT OR IGNORE INTO schema_migrations (filename) VALUES ('103-named-skill-programs.sql');
