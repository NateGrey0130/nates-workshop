-- martial_art_forms: the martial art forms of Ninjas & Superspies and Mystic
-- China, the catalog that had no table. A form is more than a skill: years of
-- study, whether it is exclusive, which power categories it opens and on what
-- schedule, one-time attribute, Chi and S.D.C. bonuses with a Chi multiplier,
-- entrance requirements, and a 15-level table (survey ninjas-and-superspies.md,
-- the martial art forms section).
--
-- Ruling of 2026-12-20, taken on the recommendation: forms as their own table.
-- Not taken: `skills` rows named `Hand to Hand: <Form>`. Ten such names already
-- exist as Rifts-only `skills` rows (Hand to Hand: Aikido and the rest), and
-- `skills.name` is UNIQUE, so an N&S row of the same name cannot be a skill;
-- and a skill row has no place for power picks. Nate, 2026-12-20: N&S gets its
-- own martial art rows and the Rifts China 2 / Japan rows are not widened (not
-- taken: widening them). The four AGENT styles stay `skills` rows.
--
-- Keyed on (name, system), not on name: the same form name may be printed by
-- more than one game.
--
--   exclusive        1 = the form allows no second form; 0 otherwise.
--   years            years of study to learn it as a primary form.
--   secondary_years  years as a secondary form; NULL = not offered as one.
--                    Mystic China's forms print neither, so both are NULL.
--   level_bonuses    JSON, the `skills.level_bonuses` shape (migration 025),
--                    summed up to the character's level; `attacks_base` is the
--                    TOTAL at level 1.
--   bonuses          JSON, the class `bonuses` shape, applied once, carrying
--                    `pools.chi`, `pools.sdc` and a `chi_multiplier`.
--   power_categories JSON array of `martial_art_powers.category` values (097).
--   power_picks      JSON object, level -> how many powers: {"1": 2, "4": 1}.
--   requirements     JSON, entrance requirements on UNMODIFIED attributes.
--   skills_included  the skills the form teaches, as the book lists them.
--
-- The JSON columns are CHECKed json_valid so a malformed save is refused by
-- the database, not discovered by the first reader.
--
-- Nothing writes or reads rows yet: the data plans fill it, and no picker
-- offers it. The catalog editor and the wizard's boot SELECT reach it.
--
-- THE FILE NUMBER IS A PLACEHOLDER, claimed at merge (CLAUDE.md -> Naming).
CREATE TABLE IF NOT EXISTS martial_art_forms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  system TEXT,
  exclusive INTEGER NOT NULL DEFAULT 0 CHECK (exclusive IN (0, 1)),
  years INTEGER,
  secondary_years INTEGER,
  level_bonuses TEXT CHECK (level_bonuses IS NULL OR json_valid(level_bonuses)),
  bonuses TEXT CHECK (bonuses IS NULL OR json_valid(bonuses)),
  power_categories TEXT CHECK (power_categories IS NULL OR json_valid(power_categories)),
  power_picks TEXT CHECK (power_picks IS NULL OR json_valid(power_picks)),
  requirements TEXT CHECK (requirements IS NULL OR json_valid(requirements)),
  skills_included TEXT,
  source TEXT NOT NULL DEFAULT 'seed',
  source_book TEXT,
  description TEXT,
  variant_note TEXT,
  UNIQUE (name, system)
);

INSERT OR IGNORE INTO schema_migrations (filename) VALUES ('098-martial-art-forms.sql');
