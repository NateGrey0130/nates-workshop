-- martial_art_powers: Ninjas & Superspies' Martial Art Powers, the catalog that
-- had no table. 17 of the book's 49 survive only as Rifts Japan wordings
-- inside class `special_abilities` (survey ninjas-and-superspies.md), and
-- Mystic China adds about forty more in new categories (survey mystic-china.md,
-- "Martial art powers by category").
--
-- Ruling of 2026-12-20, taken on the recommendation: a catalog table of its
-- own. Not taken: the powers as `special_abilities` copies on every class that
-- teaches them (the Rifts Japan shape, which is how the 17 sit today), or rows
-- in `super_abilities`, whose `tier` is minor/major and has no Chi.
--
-- A power is a catalog row like a Talent (migration 063), and the stat-block
-- fields are named as `talents`, `super_abilities` and `spells` name them, so
-- the sheet can render all of them the same way. What is its own:
--
--   category   the book's division: invisibility, atemi, body_hardening,
--              chi_mastery, techniques, special_kata, zenjoriki; Mystic China
--              adds advanced_atemi, advanced_chi_mastery,
--              demon_hunter_body_hardening and chi_kata. Free text, no CHECK,
--              as `talents.tier` is: a later book may print another.
--   polarity   automatic | positive | negative | either; NULL = not stated.
--              Which Chi the power draws on, or none.
--   chi_cost   the Chi it costs, as a whole number; NULL = none printed.
--   chi_note   the cost in words when it is not one number, as `ppe_note`.
--   form       NULL = any martial art form; a kata printed inside one form
--              names it.
--   alignment  a restriction the book prints, in its words; NULL = none.
--   min_level  NULL = no level gate.
--
-- Nothing writes or reads rows yet: the data plans fill it, and no picker
-- offers it. The catalog editor and the wizard's boot SELECT reach it.
--
-- THE FILE NUMBER IS A PLACEHOLDER, claimed at merge (CLAUDE.md -> Naming).
CREATE TABLE IF NOT EXISTS martial_art_powers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  category TEXT,
  polarity TEXT,
  chi_cost INTEGER,
  chi_note TEXT,
  form TEXT,
  alignment TEXT,
  min_level INTEGER,
  source TEXT NOT NULL DEFAULT 'seed',
  source_book TEXT,
  system TEXT,
  range TEXT,
  duration TEXT,
  damage TEXT,
  saving_throw TEXT,
  description TEXT,
  variant_note TEXT
);

CREATE INDEX IF NOT EXISTS idx_martial_art_powers_category ON martial_art_powers (category);

INSERT OR IGNORE INTO schema_migrations (filename) VALUES ('097-martial-art-powers.sql');
