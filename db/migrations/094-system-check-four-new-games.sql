-- Widen every `system` CHECK to the four new games: `dead-reign`, `splicers`,
-- `beyond-the-supernatural` and `ninjas-and-superspies`.
--
-- The sixteen books surveyed on 2026-12-20 are four game systems the database
-- refuses outright: ten tables carry `CHECK (system IN (...))`, and a Dead Reign
-- campaign, gear row or creature fails it on the first write. All four values go
-- in at once, appended after `heroes-unlimited` in that order (ruling of
-- 2026-12-20; the option not taken was one migration per system, four rebuilds
-- of the same thirty tables). `creatures` widens with the rest (Nate,
-- 2026-12-20, the Dead Reign survey ruling). The app's own list of games,
-- `GAME_SYSTEMS`, is widened by the PR that ships this file, not here.
--
-- THE FILE NUMBER IS A PLACEHOLDER. It was written as 094 on 2026-12-20 so the
-- local apply and schema.sql's guard line could name it; the number is claimed
-- at merge, and renamed then if 094 has gone (CLAUDE.md -> Naming).
--
-- ===================================================================
-- WHY THIS REBUILDS THIRTY TABLES TO CHANGE TEN CONSTRAINTS
-- ===================================================================
--
-- SQLite cannot alter a CHECK, so each of the ten is rebuilt, and with it every
-- table that references one of them, transitively: D1 ignores
-- `PRAGMA foreign_keys = OFF` and `legacy_alter_table` (047 and 058 recorded
-- both, the second deleting a child row through ON DELETE CASCADE while the
-- apply reported success), so nothing here relies on either. The roots:
--
--   campaigns, npc_library, cities, city_themes, skill_system_bases,
--   psionic_system_costs              (the four games, no `both`)
--   gear, vehicles, notable_npcs, creatures   (the four games and `both`)
--
-- The closure, read from production's sqlite_master on 2026-12-20 and equal to
-- schema.sql's: `campaigns` drags eighteen more (cities is itself a root),
-- `gear` drags character_items and campaign_items (already in that set),
-- `vehicles` drags character_vehicles (likewise), vehicle_locations and
-- vehicle_weapons. The other six roots have no children. Thirty tables, no
-- foreign key out of the set, no view, and no trigger outside the set naming one
-- of them. The three FTS triggers on `journal_entries` go with it and come back.
--
-- THE ORDER DOES THE WORK, as in 058: every step is legal with foreign keys
-- enforced throughout.
--
--   0. snapshot every row count;
--   1. a suffixed copy of every table, its REFERENCES pointing at the copies;
--   2. the rows in, parents first, ids copied explicitly, and each
--      AUTOINCREMENT counter carried when the old one is higher (093: a
--      reissued id could make an old play event's undo reach another row);
--   3. the originals dropped, children first, each unreferenced by its turn;
--   4. the copies renamed back, SQLite rewriting the REFERENCES as it goes;
--   5. the 31 indexes and triggers recreated (the ten UNIQUE autoindexes come
--      with their tables);
--   6. every count written back against step 0, where a mismatch fails a
--      CHECK and so fails the file.
--
-- EVERY TABLE IS schema.sql's CREATE, comments stripped, not production's text
-- and not 058's. Production was read on 2026-12-20 and holds the same columns,
-- types, defaults, NOT NULLs, foreign keys, CHECKs, UNIQUEs and COLLATEs on all
-- thirty; it differs only in column ORDER on five (campaigns, characters, npcs,
-- pending_skill_picks, vehicles), where columns added by ALTER sit at the end.
-- Every copy names its columns, so a migrated database comes out in schema.sql's
-- order, the same table a fresh build gets.
--
-- ROWS AT THE TIME OF WRITING, production 2026-12-20: gear 6,182, vehicle
-- locations 8,239, vehicle weapons 3,452, notable_npcs 1,350, creatures 1,175,
-- vehicles 1,080, skill_system_bases 100, character_items 64, play_events 25,
-- and 39 more across the other twenty-one (ten of them empty). Step 6 asserts
-- every one back.
--
-- NO BEHAVIOUR CHANGE FOR ANY EXISTING GAME. Nothing is dropped, no column
-- changes type, no default moves. The database stops refusing four values.

-- 0. every row count, before anything moves. The CHECK on `after` is the
--    guard: step 6 writes each table's count back, and a table that lost a
--    row fails that UPDATE, which fails the file before it is recorded.

CREATE TABLE system_check_counts_094 (
  name TEXT PRIMARY KEY,
  before INTEGER NOT NULL,
  after INTEGER CHECK (after IS NULL OR after = before)
);
-- One INSERT per table: D1 refuses a compound SELECT of more than five terms.
INSERT INTO system_check_counts_094 (name, before) SELECT 'campaigns', count(*) FROM campaigns;
INSERT INTO system_check_counts_094 (name, before) SELECT 'characters', count(*) FROM characters;
INSERT INTO system_check_counts_094 (name, before) SELECT 'journal_entries', count(*) FROM journal_entries;
INSERT INTO system_check_counts_094 (name, before) SELECT 'campaign_currency', count(*) FROM campaign_currency;
INSERT INTO system_check_counts_094 (name, before) SELECT 'npcs', count(*) FROM npcs;
INSERT INTO system_check_counts_094 (name, before) SELECT 'campaign_entries', count(*) FROM campaign_entries;
INSERT INTO system_check_counts_094 (name, before) SELECT 'campaign_images', count(*) FROM campaign_images;
INSERT INTO system_check_counts_094 (name, before) SELECT 'table_sessions', count(*) FROM table_sessions;
INSERT INTO system_check_counts_094 (name, before) SELECT 'npc_library', count(*) FROM npc_library;
INSERT INTO system_check_counts_094 (name, before) SELECT 'cities', count(*) FROM cities;
INSERT INTO system_check_counts_094 (name, before) SELECT 'city_themes', count(*) FROM city_themes;
INSERT INTO system_check_counts_094 (name, before) SELECT 'npc_mentions', count(*) FROM npc_mentions;
INSERT INTO system_check_counts_094 (name, before) SELECT 'npc_sweeps', count(*) FROM npc_sweeps;
INSERT INTO system_check_counts_094 (name, before) SELECT 'npc_proposals_dismissed', count(*) FROM npc_proposals_dismissed;
INSERT INTO system_check_counts_094 (name, before) SELECT 'level_history', count(*) FROM level_history;
INSERT INTO system_check_counts_094 (name, before) SELECT 'pending_skill_picks', count(*) FROM pending_skill_picks;
INSERT INTO system_check_counts_094 (name, before) SELECT 'pending_power_picks', count(*) FROM pending_power_picks;
INSERT INTO system_check_counts_094 (name, before) SELECT 'character_grants', count(*) FROM character_grants;
INSERT INTO system_check_counts_094 (name, before) SELECT 'gear', count(*) FROM gear;
INSERT INTO system_check_counts_094 (name, before) SELECT 'vehicles', count(*) FROM vehicles;
INSERT INTO system_check_counts_094 (name, before) SELECT 'vehicle_locations', count(*) FROM vehicle_locations;
INSERT INTO system_check_counts_094 (name, before) SELECT 'vehicle_weapons', count(*) FROM vehicle_weapons;
INSERT INTO system_check_counts_094 (name, before) SELECT 'character_items', count(*) FROM character_items;
INSERT INTO system_check_counts_094 (name, before) SELECT 'character_vehicles', count(*) FROM character_vehicles;
INSERT INTO system_check_counts_094 (name, before) SELECT 'skill_system_bases', count(*) FROM skill_system_bases;
INSERT INTO system_check_counts_094 (name, before) SELECT 'psionic_system_costs', count(*) FROM psionic_system_costs;
INSERT INTO system_check_counts_094 (name, before) SELECT 'notable_npcs', count(*) FROM notable_npcs;
INSERT INTO system_check_counts_094 (name, before) SELECT 'creatures', count(*) FROM creatures;
INSERT INTO system_check_counts_094 (name, before) SELECT 'play_events', count(*) FROM play_events;
INSERT INTO system_check_counts_094 (name, before) SELECT 'campaign_items', count(*) FROM campaign_items;

-- 1. the suffixed copies, parents before children.

CREATE TABLE campaigns_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  system TEXT NOT NULL CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies')),
  gm_email TEXT NOT NULL,
  description TEXT,
  gm_notes TEXT,
  rest_rates TEXT,
  open INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT
);

CREATE TABLE characters_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns_sys094(id) ON DELETE CASCADE,
  player_email TEXT NOT NULL,
  name TEXT NOT NULL,
  class_id TEXT NOT NULL,
  class_variant TEXT,
  occ_class_id TEXT,
  occ_class_variant TEXT,
  mos TEXT,
  totem TEXT,
  psychic_tier TEXT,
  psychic_shape TEXT,
  attribute_bonuses TEXT,
  abilities TEXT,
  rolled_bonuses TEXT,
  level INTEGER NOT NULL DEFAULT 1,
  xp INTEGER NOT NULL DEFAULT 0,
  attributes TEXT NOT NULL DEFAULT '{}',
  skills TEXT NOT NULL DEFAULT '[]',
  powers TEXT NOT NULL DEFAULT '[]',
  hp_max INTEGER,  hp_current INTEGER,
  sdc_max INTEGER, sdc_current INTEGER,
  mdc_max INTEGER, mdc_current INTEGER,
  ppe_max INTEGER, ppe_current INTEGER,
  ppe_base_spent INTEGER NOT NULL DEFAULT 0,
  isp_max INTEGER, isp_current INTEGER,
  bio TEXT NOT NULL DEFAULT '{}',
  combat TEXT NOT NULL DEFAULT '{}',
  saves TEXT NOT NULL DEFAULT '{}',
  armor TEXT NOT NULL DEFAULT '[]',
  second_form TEXT NOT NULL DEFAULT '{}',
  kind TEXT NOT NULL DEFAULT 'pc',
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT
);

CREATE TABLE journal_entries_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns_sys094(id) ON DELETE CASCADE,
  character_id INTEGER REFERENCES characters_sys094(id) ON DELETE CASCADE,
  author_email TEXT NOT NULL,
  title TEXT,
  body TEXT NOT NULL,
  session_date TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE campaign_currency_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns_sys094(id) ON DELETE CASCADE,
  currency TEXT NOT NULL,
  delta INTEGER NOT NULL,
  reason TEXT,
  journal_entry_id INTEGER REFERENCES journal_entries_sys094(id) ON DELETE SET NULL,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE npcs_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns_sys094(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  aliases TEXT,
  faction TEXT,
  disposition TEXT,
  status TEXT NOT NULL DEFAULT 'unknown'
    CHECK (status IN ('alive', 'dead', 'unknown', 'never-met')),
  description TEXT,
  portrait_key TEXT,
  character_id INTEGER REFERENCES characters_sys094(id) ON DELETE SET NULL,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE campaign_entries_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns_sys094(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'lore'
    CHECK (kind IN ('place', 'faction', 'lore', 'handout', 'prep')),
  title TEXT NOT NULL,
  body TEXT,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE campaign_images_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns_sys094(id) ON DELETE CASCADE,
  entry_id INTEGER REFERENCES campaign_entries_sys094(id) ON DELETE CASCADE,
  r2_key TEXT NOT NULL,
  content_type TEXT,
  byte_size INTEGER,
  caption TEXT,
  revealed_at TEXT,
  sort INTEGER NOT NULL DEFAULT 0,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE table_sessions_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns_sys094(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  opened_by TEXT NOT NULL,
  opened_at TEXT NOT NULL DEFAULT (datetime('now')),
  closed_at TEXT,
  closed_reason TEXT CHECK (closed_reason IN ('gm', 'idle', 'lost')),
  feed TEXT,
  roll_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE npc_library_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_email TEXT NOT NULL,
  name TEXT NOT NULL,
  system TEXT CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies')),
  sheet TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('notable', 'creature', 'generated', 'campaign')),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE cities_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns_sys094(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  system TEXT CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies')),
  data TEXT NOT NULL,
  show_map INTEGER NOT NULL DEFAULT 0,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE city_themes_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_email TEXT NOT NULL,
  name TEXT NOT NULL,
  system TEXT NOT NULL CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies')),
  prompt TEXT NOT NULL,
  pack TEXT NOT NULL,
  adapted_from INTEGER REFERENCES city_themes_sys094(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE npc_mentions_sys094 (
  npc_id INTEGER NOT NULL REFERENCES npcs_sys094(id) ON DELETE CASCADE,
  journal_entry_id INTEGER NOT NULL REFERENCES journal_entries_sys094(id) ON DELETE CASCADE,
  source TEXT NOT NULL CHECK (source IN ('mention', 'ai')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (npc_id, journal_entry_id)
);

CREATE TABLE npc_sweeps_sys094 (
  journal_entry_id INTEGER PRIMARY KEY REFERENCES journal_entries_sys094(id) ON DELETE CASCADE,
  swept_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE npc_proposals_dismissed_sys094 (
  campaign_id INTEGER NOT NULL REFERENCES campaigns_sys094(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  dismissed_by TEXT NOT NULL,
  dismissed_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (campaign_id, name COLLATE NOCASE)
);

CREATE TABLE level_history_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters_sys094(id) ON DELETE CASCADE,
  from_level INTEGER NOT NULL,
  to_level INTEGER NOT NULL,
  xp_at_levelup INTEGER,
  changes TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE pending_skill_picks_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters_sys094(id) ON DELETE CASCADE,
  granted_at_level INTEGER NOT NULL,
  count INTEGER NOT NULL,
  categories TEXT,
  kind TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  claimed_at TEXT
);

CREATE TABLE pending_power_picks_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters_sys094(id) ON DELETE CASCADE,
  granted_at_level INTEGER NOT NULL,
  count INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('spell', 'psionic', 'talent', 'talent_purchase', 'ability')),
  spell_levels TEXT,
  spell_traditions TEXT,
  categories TEXT,
  slot INTEGER NOT NULL DEFAULT 0,
  from_names TEXT,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  claimed_at TEXT
);

CREATE TABLE character_grants_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters_sys094(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN
    ('skill', 'spell', 'psionic', 'ability', 'attribute', 'pool', 'combat', 'save')),
  name TEXT NOT NULL,
  value INTEGER,
  detail TEXT,
  reason TEXT NOT NULL,
  granted_by TEXT NOT NULL,
  granted_at_level INTEGER,
  claimed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE gear_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE CHECK (slug <> ''),
  name TEXT NOT NULL,
  system TEXT CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies', 'both')),
  category TEXT,
  weight_lbs REAL,
  cost INTEGER,
  cost_note TEXT,
  damage TEXT,
  is_mega_damage INTEGER NOT NULL DEFAULT 0,
  range TEXT,
  payload TEXT,
  rate_of_fire TEXT,
  ar INTEGER,
  sdc INTEGER,
  mdc INTEGER,
  description TEXT,
  source_book TEXT,
  vehicle_slug TEXT
);

CREATE TABLE vehicles_sys094 (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  slug          TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  system        TEXT CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies', 'both')),
  vehicle_class TEXT,
  crew          TEXT,
  passengers    TEXT,
  speed_ground  TEXT,
  speed_air     TEXT,
  speed_water   TEXT,
  dimensions    TEXT,
  weight_tons   TEXT,
  mdc_main_body INTEGER,
  is_mega_damage INTEGER NOT NULL DEFAULT 1,
  ar            INTEGER,
  cost          INTEGER,
  cost_note     TEXT,
  description   TEXT,
  source_book   TEXT
);

CREATE TABLE vehicle_locations_sys094 (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  vehicle_slug TEXT NOT NULL REFERENCES vehicles_sys094(slug) ON DELETE CASCADE,
  location     TEXT NOT NULL,
  mdc          INTEGER,
  mdc_note     TEXT,
  ordinal      INTEGER,
  UNIQUE (vehicle_slug, location)
);

CREATE TABLE vehicle_weapons_sys094 (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  vehicle_slug   TEXT NOT NULL REFERENCES vehicles_sys094(slug) ON DELETE CASCADE,
  ordinal        INTEGER,
  name           TEXT NOT NULL,
  damage         TEXT,
  is_mega_damage INTEGER NOT NULL DEFAULT 0,
  range          TEXT,
  rate_of_fire   TEXT,
  payload        TEXT,
  bonus          TEXT,
  note           TEXT,
  UNIQUE (vehicle_slug, ordinal, name)
);

CREATE TABLE character_items_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters_sys094(id) ON DELETE CASCADE,
  gear_slug TEXT REFERENCES gear_sys094(slug),
  custom_name TEXT,
  qty INTEGER NOT NULL DEFAULT 1,
  equipped INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  enchantments TEXT,
  ammo_current INTEGER,
  journal_entry_id INTEGER REFERENCES journal_entries_sys094(id) ON DELETE SET NULL,
  added_at TEXT NOT NULL DEFAULT (datetime('now')),
  removed_at TEXT,
  CHECK (gear_slug IS NOT NULL OR custom_name IS NOT NULL)
);

CREATE TABLE character_vehicles_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters_sys094(id) ON DELETE CASCADE,
  vehicle_slug TEXT REFERENCES vehicles_sys094(slug),
  custom_name TEXT,
  nickname TEXT,
  mdc_current TEXT,
  notes TEXT,
  journal_entry_id INTEGER REFERENCES journal_entries_sys094(id) ON DELETE SET NULL,
  added_at TEXT NOT NULL DEFAULT (datetime('now')),
  removed_at TEXT,
  CHECK (vehicle_slug IS NOT NULL OR custom_name IS NOT NULL)
);

CREATE TABLE skill_system_bases_sys094 (
  skill_name TEXT NOT NULL
    REFERENCES skills(name) ON DELETE CASCADE ON UPDATE CASCADE,
  system TEXT NOT NULL
    CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies')),
  base INTEGER,
  per_level INTEGER,
  level_bonuses TEXT
    CHECK (level_bonuses IS NULL OR json_valid(level_bonuses)),
  note TEXT,
  source_book TEXT,
  CHECK (base IS NOT NULL OR per_level IS NOT NULL OR level_bonuses IS NOT NULL),
  PRIMARY KEY (skill_name, system)
);

CREATE TABLE psionic_system_costs_sys094 (
  power_name TEXT NOT NULL
    REFERENCES psionic_powers(name) ON DELETE CASCADE ON UPDATE CASCADE,
  system TEXT NOT NULL
    CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies')),
  isp INTEGER,
  isp_note TEXT,
  note TEXT,
  source_book TEXT,
  CHECK (isp IS NOT NULL OR isp_note IS NOT NULL),
  PRIMARY KEY (power_name, system)
);

CREATE TABLE notable_npcs_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  real_name TEXT,
  title TEXT,
  system TEXT CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies', 'both')),
  race TEXT,
  occ TEXT,
  level INTEGER,
  alignment TEXT,
  age TEXT,
  height TEXT,
  weight TEXT,
  attributes TEXT,
  hp INTEGER,
  sdc INTEGER,
  mdc INTEGER,
  ppe INTEGER,
  isp INTEGER,
  ar INTEGER,
  horror_factor INTEGER,
  combat TEXT,
  bonuses_note TEXT,
  skills TEXT,
  skills_note TEXT,
  natural_abilities TEXT,
  magic TEXT,
  psionics TEXT,
  super_powers TEXT,
  cybernetics TEXT,
  weapons_and_equipment TEXT,
  money TEXT,
  disposition TEXT,
  allies TEXT,
  enemies TEXT,
  description TEXT,
  source_book TEXT
);

CREATE TABLE creatures_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT,
  system TEXT CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies', 'both')),
  playable INTEGER NOT NULL DEFAULT 0,
  alignment TEXT,
  attributes TEXT,
  hp TEXT,
  sdc TEXT,
  mdc TEXT,
  ppe TEXT,
  isp TEXT,
  pools_note TEXT,
  ar INTEGER,
  horror_factor INTEGER,
  combat TEXT,
  bonuses_note TEXT,
  skills_note TEXT,
  natural_abilities TEXT,
  magic TEXT,
  psionics TEXT,
  size TEXT,
  weight TEXT,
  life_span TEXT,
  habitat TEXT,
  allies TEXT,
  enemies TEXT,
  occ_note TEXT,
  description TEXT,
  source_book TEXT
);

CREATE TABLE play_events_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters_sys094(id) ON DELETE CASCADE,
  actor_email TEXT NOT NULL,
  kind TEXT NOT NULL,
  payload TEXT NOT NULL,
  undone_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE campaign_items_sys094 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns_sys094(id) ON DELETE CASCADE,
  gear_slug TEXT REFERENCES gear_sys094(slug),
  custom_name TEXT,
  qty INTEGER NOT NULL DEFAULT 1,
  notes TEXT,
  journal_entry_id INTEGER REFERENCES journal_entries_sys094(id) ON DELETE SET NULL,
  added_by TEXT NOT NULL,
  added_at TEXT NOT NULL DEFAULT (datetime('now')),
  removed_at TEXT,
  removed_by TEXT,
  claimed_by_character_id INTEGER REFERENCES characters_sys094(id) ON DELETE SET NULL,
  CHECK (gear_slug IS NOT NULL OR custom_name IS NOT NULL)
);

-- 2. the rows, parents before children, ids copied explicitly, and each
--    AUTOINCREMENT counter carried when the old one is higher (093).

INSERT INTO campaigns_sys094 (id, name, system, gm_email, description, gm_notes, rest_rates, open, created_at, deleted_at)
SELECT id, name, system, gm_email, description, gm_notes, rest_rates, open, created_at, deleted_at FROM campaigns;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'campaigns_sys094', seq FROM sqlite_sequence
 WHERE name = 'campaigns'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'campaigns_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'campaigns')
 WHERE name = 'campaigns_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'campaigns');

INSERT INTO characters_sys094 (id, campaign_id, player_email, name, class_id, class_variant, occ_class_id, occ_class_variant, mos, totem, psychic_tier, psychic_shape, attribute_bonuses, abilities, rolled_bonuses, level, xp, attributes, skills, powers, hp_max, hp_current, sdc_max, sdc_current, mdc_max, mdc_current, ppe_max, ppe_current, ppe_base_spent, isp_max, isp_current, bio, combat, saves, armor, second_form, kind, notes, created_at, updated_at, deleted_at)
SELECT id, campaign_id, player_email, name, class_id, class_variant, occ_class_id, occ_class_variant, mos, totem, psychic_tier, psychic_shape, attribute_bonuses, abilities, rolled_bonuses, level, xp, attributes, skills, powers, hp_max, hp_current, sdc_max, sdc_current, mdc_max, mdc_current, ppe_max, ppe_current, ppe_base_spent, isp_max, isp_current, bio, combat, saves, armor, second_form, kind, notes, created_at, updated_at, deleted_at FROM characters;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'characters_sys094', seq FROM sqlite_sequence
 WHERE name = 'characters'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'characters_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'characters')
 WHERE name = 'characters_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'characters');

INSERT INTO journal_entries_sys094 (id, campaign_id, character_id, author_email, title, body, session_date, created_at)
SELECT id, campaign_id, character_id, author_email, title, body, session_date, created_at FROM journal_entries;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'journal_entries_sys094', seq FROM sqlite_sequence
 WHERE name = 'journal_entries'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'journal_entries_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'journal_entries')
 WHERE name = 'journal_entries_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'journal_entries');

INSERT INTO campaign_currency_sys094 (id, campaign_id, currency, delta, reason, journal_entry_id, created_by, created_at)
SELECT id, campaign_id, currency, delta, reason, journal_entry_id, created_by, created_at FROM campaign_currency;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'campaign_currency_sys094', seq FROM sqlite_sequence
 WHERE name = 'campaign_currency'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'campaign_currency_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'campaign_currency')
 WHERE name = 'campaign_currency_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'campaign_currency');

INSERT INTO npcs_sys094 (id, campaign_id, name, aliases, faction, disposition, status, description, portrait_key, character_id, created_by, created_at, updated_at)
SELECT id, campaign_id, name, aliases, faction, disposition, status, description, portrait_key, character_id, created_by, created_at, updated_at FROM npcs;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'npcs_sys094', seq FROM sqlite_sequence
 WHERE name = 'npcs'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'npcs_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'npcs')
 WHERE name = 'npcs_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'npcs');

INSERT INTO campaign_entries_sys094 (id, campaign_id, kind, title, body, created_by, created_at, updated_at)
SELECT id, campaign_id, kind, title, body, created_by, created_at, updated_at FROM campaign_entries;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'campaign_entries_sys094', seq FROM sqlite_sequence
 WHERE name = 'campaign_entries'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'campaign_entries_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'campaign_entries')
 WHERE name = 'campaign_entries_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'campaign_entries');

INSERT INTO campaign_images_sys094 (id, campaign_id, entry_id, r2_key, content_type, byte_size, caption, revealed_at, sort, created_by, created_at)
SELECT id, campaign_id, entry_id, r2_key, content_type, byte_size, caption, revealed_at, sort, created_by, created_at FROM campaign_images;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'campaign_images_sys094', seq FROM sqlite_sequence
 WHERE name = 'campaign_images'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'campaign_images_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'campaign_images')
 WHERE name = 'campaign_images_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'campaign_images');

INSERT INTO table_sessions_sys094 (id, campaign_id, code, opened_by, opened_at, closed_at, closed_reason, feed, roll_count)
SELECT id, campaign_id, code, opened_by, opened_at, closed_at, closed_reason, feed, roll_count FROM table_sessions;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'table_sessions_sys094', seq FROM sqlite_sequence
 WHERE name = 'table_sessions'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'table_sessions_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'table_sessions')
 WHERE name = 'table_sessions_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'table_sessions');

INSERT INTO npc_library_sys094 (id, owner_email, name, system, sheet, source, notes, created_at, updated_at)
SELECT id, owner_email, name, system, sheet, source, notes, created_at, updated_at FROM npc_library;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'npc_library_sys094', seq FROM sqlite_sequence
 WHERE name = 'npc_library'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'npc_library_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'npc_library')
 WHERE name = 'npc_library_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'npc_library');

INSERT INTO cities_sys094 (id, campaign_id, name, system, data, show_map, created_by, created_at, updated_at)
SELECT id, campaign_id, name, system, data, show_map, created_by, created_at, updated_at FROM cities;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'cities_sys094', seq FROM sqlite_sequence
 WHERE name = 'cities'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'cities_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'cities')
 WHERE name = 'cities_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'cities');

INSERT INTO city_themes_sys094 (id, owner_email, name, system, prompt, pack, adapted_from, created_at, updated_at)
SELECT id, owner_email, name, system, prompt, pack, adapted_from, created_at, updated_at FROM city_themes;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'city_themes_sys094', seq FROM sqlite_sequence
 WHERE name = 'city_themes'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'city_themes_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'city_themes')
 WHERE name = 'city_themes_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'city_themes');

INSERT INTO npc_mentions_sys094 (npc_id, journal_entry_id, source, created_at)
SELECT npc_id, journal_entry_id, source, created_at FROM npc_mentions;

INSERT INTO npc_sweeps_sys094 (journal_entry_id, swept_at)
SELECT journal_entry_id, swept_at FROM npc_sweeps;

INSERT INTO npc_proposals_dismissed_sys094 (campaign_id, name, dismissed_by, dismissed_at)
SELECT campaign_id, name, dismissed_by, dismissed_at FROM npc_proposals_dismissed;

INSERT INTO level_history_sys094 (id, character_id, from_level, to_level, xp_at_levelup, changes, created_at)
SELECT id, character_id, from_level, to_level, xp_at_levelup, changes, created_at FROM level_history;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'level_history_sys094', seq FROM sqlite_sequence
 WHERE name = 'level_history'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'level_history_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'level_history')
 WHERE name = 'level_history_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'level_history');

INSERT INTO pending_skill_picks_sys094 (id, character_id, granted_at_level, count, categories, kind, created_at, claimed_at)
SELECT id, character_id, granted_at_level, count, categories, kind, created_at, claimed_at FROM pending_skill_picks;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'pending_skill_picks_sys094', seq FROM sqlite_sequence
 WHERE name = 'pending_skill_picks'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'pending_skill_picks_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'pending_skill_picks')
 WHERE name = 'pending_skill_picks_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'pending_skill_picks');

INSERT INTO pending_power_picks_sys094 (id, character_id, granted_at_level, count, kind, spell_levels, spell_traditions, categories, slot, from_names, note, created_at, claimed_at)
SELECT id, character_id, granted_at_level, count, kind, spell_levels, spell_traditions, categories, slot, from_names, note, created_at, claimed_at FROM pending_power_picks;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'pending_power_picks_sys094', seq FROM sqlite_sequence
 WHERE name = 'pending_power_picks'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'pending_power_picks_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'pending_power_picks')
 WHERE name = 'pending_power_picks_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'pending_power_picks');

INSERT INTO character_grants_sys094 (id, character_id, kind, name, value, detail, reason, granted_by, granted_at_level, claimed_at, created_at)
SELECT id, character_id, kind, name, value, detail, reason, granted_by, granted_at_level, claimed_at, created_at FROM character_grants;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'character_grants_sys094', seq FROM sqlite_sequence
 WHERE name = 'character_grants'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'character_grants_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'character_grants')
 WHERE name = 'character_grants_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'character_grants');

INSERT INTO gear_sys094 (id, slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, description, source_book, vehicle_slug)
SELECT id, slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, description, source_book, vehicle_slug FROM gear;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'gear_sys094', seq FROM sqlite_sequence
 WHERE name = 'gear'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'gear_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'gear')
 WHERE name = 'gear_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'gear');

INSERT INTO vehicles_sys094 (id, slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book)
SELECT id, slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book FROM vehicles;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'vehicles_sys094', seq FROM sqlite_sequence
 WHERE name = 'vehicles'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'vehicles_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'vehicles')
 WHERE name = 'vehicles_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'vehicles');

INSERT INTO vehicle_locations_sys094 (id, vehicle_slug, location, mdc, mdc_note, ordinal)
SELECT id, vehicle_slug, location, mdc, mdc_note, ordinal FROM vehicle_locations;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'vehicle_locations_sys094', seq FROM sqlite_sequence
 WHERE name = 'vehicle_locations'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'vehicle_locations_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'vehicle_locations')
 WHERE name = 'vehicle_locations_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'vehicle_locations');

INSERT INTO vehicle_weapons_sys094 (id, vehicle_slug, ordinal, name, damage, is_mega_damage, range, rate_of_fire, payload, bonus, note)
SELECT id, vehicle_slug, ordinal, name, damage, is_mega_damage, range, rate_of_fire, payload, bonus, note FROM vehicle_weapons;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'vehicle_weapons_sys094', seq FROM sqlite_sequence
 WHERE name = 'vehicle_weapons'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'vehicle_weapons_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'vehicle_weapons')
 WHERE name = 'vehicle_weapons_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'vehicle_weapons');

INSERT INTO character_items_sys094 (id, character_id, gear_slug, custom_name, qty, equipped, notes, enchantments, ammo_current, journal_entry_id, added_at, removed_at)
SELECT id, character_id, gear_slug, custom_name, qty, equipped, notes, enchantments, ammo_current, journal_entry_id, added_at, removed_at FROM character_items;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'character_items_sys094', seq FROM sqlite_sequence
 WHERE name = 'character_items'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'character_items_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'character_items')
 WHERE name = 'character_items_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'character_items');

INSERT INTO character_vehicles_sys094 (id, character_id, vehicle_slug, custom_name, nickname, mdc_current, notes, journal_entry_id, added_at, removed_at)
SELECT id, character_id, vehicle_slug, custom_name, nickname, mdc_current, notes, journal_entry_id, added_at, removed_at FROM character_vehicles;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'character_vehicles_sys094', seq FROM sqlite_sequence
 WHERE name = 'character_vehicles'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'character_vehicles_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'character_vehicles')
 WHERE name = 'character_vehicles_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'character_vehicles');

INSERT INTO skill_system_bases_sys094 (skill_name, system, base, per_level, level_bonuses, note, source_book)
SELECT skill_name, system, base, per_level, level_bonuses, note, source_book FROM skill_system_bases;

INSERT INTO psionic_system_costs_sys094 (power_name, system, isp, isp_note, note, source_book)
SELECT power_name, system, isp, isp_note, note, source_book FROM psionic_system_costs;

INSERT INTO notable_npcs_sys094 (id, slug, name, real_name, title, system, race, occ, level, alignment, age, height, weight, attributes, hp, sdc, mdc, ppe, isp, ar, horror_factor, combat, bonuses_note, skills, skills_note, natural_abilities, magic, psionics, super_powers, cybernetics, weapons_and_equipment, money, disposition, allies, enemies, description, source_book)
SELECT id, slug, name, real_name, title, system, race, occ, level, alignment, age, height, weight, attributes, hp, sdc, mdc, ppe, isp, ar, horror_factor, combat, bonuses_note, skills, skills_note, natural_abilities, magic, psionics, super_powers, cybernetics, weapons_and_equipment, money, disposition, allies, enemies, description, source_book FROM notable_npcs;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'notable_npcs_sys094', seq FROM sqlite_sequence
 WHERE name = 'notable_npcs'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'notable_npcs_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'notable_npcs')
 WHERE name = 'notable_npcs_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'notable_npcs');

INSERT INTO creatures_sys094 (id, slug, name, category, system, playable, alignment, attributes, hp, sdc, mdc, ppe, isp, pools_note, ar, horror_factor, combat, bonuses_note, skills_note, natural_abilities, magic, psionics, size, weight, life_span, habitat, allies, enemies, occ_note, description, source_book)
SELECT id, slug, name, category, system, playable, alignment, attributes, hp, sdc, mdc, ppe, isp, pools_note, ar, horror_factor, combat, bonuses_note, skills_note, natural_abilities, magic, psionics, size, weight, life_span, habitat, allies, enemies, occ_note, description, source_book FROM creatures;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'creatures_sys094', seq FROM sqlite_sequence
 WHERE name = 'creatures'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'creatures_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'creatures')
 WHERE name = 'creatures_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'creatures');

INSERT INTO play_events_sys094 (id, character_id, actor_email, kind, payload, undone_at, created_at)
SELECT id, character_id, actor_email, kind, payload, undone_at, created_at FROM play_events;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'play_events_sys094', seq FROM sqlite_sequence
 WHERE name = 'play_events'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'play_events_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'play_events')
 WHERE name = 'play_events_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'play_events');

INSERT INTO campaign_items_sys094 (id, campaign_id, gear_slug, custom_name, qty, notes, journal_entry_id, added_by, added_at, removed_at, removed_by, claimed_by_character_id)
SELECT id, campaign_id, gear_slug, custom_name, qty, notes, journal_entry_id, added_by, added_at, removed_at, removed_by, claimed_by_character_id FROM campaign_items;
INSERT INTO sqlite_sequence (name, seq)
SELECT 'campaign_items_sys094', seq FROM sqlite_sequence
 WHERE name = 'campaign_items'
   AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'campaign_items_sys094');
UPDATE sqlite_sequence
   SET seq = (SELECT seq FROM sqlite_sequence WHERE name = 'campaign_items')
 WHERE name = 'campaign_items_sys094'
   AND seq < (SELECT seq FROM sqlite_sequence WHERE name = 'campaign_items');

-- 3. the originals, children before parents: each is unreferenced by the
--    time its turn comes.

DROP TABLE campaign_items;
DROP TABLE play_events;
DROP TABLE creatures;
DROP TABLE notable_npcs;
DROP TABLE psionic_system_costs;
DROP TABLE skill_system_bases;
DROP TABLE character_vehicles;
DROP TABLE character_items;
DROP TABLE vehicle_weapons;
DROP TABLE vehicle_locations;
DROP TABLE vehicles;
DROP TABLE gear;
DROP TABLE character_grants;
DROP TABLE pending_power_picks;
DROP TABLE pending_skill_picks;
DROP TABLE level_history;
DROP TABLE npc_proposals_dismissed;
DROP TABLE npc_sweeps;
DROP TABLE npc_mentions;
DROP TABLE city_themes;
DROP TABLE cities;
DROP TABLE npc_library;
DROP TABLE table_sessions;
DROP TABLE campaign_images;
DROP TABLE campaign_entries;
DROP TABLE npcs;
DROP TABLE campaign_currency;
DROP TABLE journal_entries;
DROP TABLE characters;
DROP TABLE campaigns;

-- 4. the copies take their names back. SQLite rewrites every REFERENCES
--    clause in the other copies as each rename lands.

ALTER TABLE campaigns_sys094 RENAME TO campaigns;
ALTER TABLE characters_sys094 RENAME TO characters;
ALTER TABLE journal_entries_sys094 RENAME TO journal_entries;
ALTER TABLE campaign_currency_sys094 RENAME TO campaign_currency;
ALTER TABLE npcs_sys094 RENAME TO npcs;
ALTER TABLE campaign_entries_sys094 RENAME TO campaign_entries;
ALTER TABLE campaign_images_sys094 RENAME TO campaign_images;
ALTER TABLE table_sessions_sys094 RENAME TO table_sessions;
ALTER TABLE npc_library_sys094 RENAME TO npc_library;
ALTER TABLE cities_sys094 RENAME TO cities;
ALTER TABLE city_themes_sys094 RENAME TO city_themes;
ALTER TABLE npc_mentions_sys094 RENAME TO npc_mentions;
ALTER TABLE npc_sweeps_sys094 RENAME TO npc_sweeps;
ALTER TABLE npc_proposals_dismissed_sys094 RENAME TO npc_proposals_dismissed;
ALTER TABLE level_history_sys094 RENAME TO level_history;
ALTER TABLE pending_skill_picks_sys094 RENAME TO pending_skill_picks;
ALTER TABLE pending_power_picks_sys094 RENAME TO pending_power_picks;
ALTER TABLE character_grants_sys094 RENAME TO character_grants;
ALTER TABLE gear_sys094 RENAME TO gear;
ALTER TABLE vehicles_sys094 RENAME TO vehicles;
ALTER TABLE vehicle_locations_sys094 RENAME TO vehicle_locations;
ALTER TABLE vehicle_weapons_sys094 RENAME TO vehicle_weapons;
ALTER TABLE character_items_sys094 RENAME TO character_items;
ALTER TABLE character_vehicles_sys094 RENAME TO character_vehicles;
ALTER TABLE skill_system_bases_sys094 RENAME TO skill_system_bases;
ALTER TABLE psionic_system_costs_sys094 RENAME TO psionic_system_costs;
ALTER TABLE notable_npcs_sys094 RENAME TO notable_npcs;
ALTER TABLE creatures_sys094 RENAME TO creatures;
ALTER TABLE play_events_sys094 RENAME TO play_events;
ALTER TABLE campaign_items_sys094 RENAME TO campaign_items;

-- 5. the 31 indexes and triggers that went with the tables in step 3,
--    as schema.sql writes them.

CREATE INDEX idx_characters_campaign ON characters (campaign_id);
CREATE INDEX idx_characters_player ON characters (player_email);
CREATE INDEX idx_journal_campaign ON journal_entries (campaign_id);
CREATE INDEX idx_journal_character ON journal_entries (character_id);
CREATE TRIGGER journal_fts_ad AFTER DELETE ON journal_entries BEGIN
  INSERT INTO journal_fts(journal_fts, rowid, title, body)
  VALUES ('delete', old.id, old.title, old.body);
END;
CREATE TRIGGER journal_fts_ai AFTER INSERT ON journal_entries BEGIN
  INSERT INTO journal_fts(rowid, title, body) VALUES (new.id, new.title, new.body);
END;
CREATE TRIGGER journal_fts_au AFTER UPDATE ON journal_entries BEGIN
  INSERT INTO journal_fts(journal_fts, rowid, title, body)
  VALUES ('delete', old.id, old.title, old.body);
  INSERT INTO journal_fts(rowid, title, body) VALUES (new.id, new.title, new.body);
END;
CREATE INDEX idx_campaign_currency_campaign
  ON campaign_currency (campaign_id, currency);
CREATE INDEX idx_npcs_campaign ON npcs (campaign_id);
CREATE UNIQUE INDEX idx_npcs_campaign_name
  ON npcs (campaign_id, name COLLATE NOCASE);
CREATE INDEX idx_campaign_entries_campaign
  ON campaign_entries (campaign_id, kind);
CREATE INDEX idx_campaign_images_entry
  ON campaign_images (entry_id, sort);
CREATE INDEX idx_campaign_images_revealed
  ON campaign_images (campaign_id, revealed_at);
CREATE INDEX idx_table_sessions_campaign ON table_sessions (campaign_id, id);
CREATE UNIQUE INDEX idx_table_sessions_one_open
  ON table_sessions (campaign_id) WHERE closed_at IS NULL;
CREATE INDEX idx_npc_library_owner ON npc_library (owner_email);
CREATE INDEX idx_cities_campaign ON cities (campaign_id, show_map);
CREATE INDEX idx_city_themes_owner ON city_themes (owner_email, system);
CREATE INDEX idx_npc_mentions_entry ON npc_mentions (journal_entry_id);
CREATE INDEX idx_level_history_character ON level_history (character_id);
CREATE INDEX idx_pending_picks_character
  ON pending_skill_picks (character_id, claimed_at);
CREATE INDEX idx_pending_power_picks_character
  ON pending_power_picks (character_id, claimed_at);
CREATE INDEX idx_character_grants_character
  ON character_grants (character_id, kind);
CREATE INDEX idx_vehicle_locations_slug ON vehicle_locations(vehicle_slug);
CREATE INDEX idx_vehicle_weapons_slug ON vehicle_weapons(vehicle_slug);
CREATE INDEX idx_character_items_character ON character_items (character_id);
CREATE INDEX idx_character_vehicles_character
  ON character_vehicles (character_id);
CREATE INDEX idx_skill_system_bases_system
  ON skill_system_bases(system);
CREATE INDEX idx_psionic_system_costs_system
  ON psionic_system_costs(system);
CREATE INDEX idx_play_events_character ON play_events (character_id, id);
CREATE INDEX idx_campaign_items_campaign ON campaign_items (campaign_id);

-- 6. every count written back against step 0. A mismatch fails the CHECK.

UPDATE system_check_counts_094 SET after = CASE name
  WHEN 'campaigns' THEN (SELECT count(*) FROM campaigns)
  WHEN 'characters' THEN (SELECT count(*) FROM characters)
  WHEN 'journal_entries' THEN (SELECT count(*) FROM journal_entries)
  WHEN 'campaign_currency' THEN (SELECT count(*) FROM campaign_currency)
  WHEN 'npcs' THEN (SELECT count(*) FROM npcs)
  WHEN 'campaign_entries' THEN (SELECT count(*) FROM campaign_entries)
  WHEN 'campaign_images' THEN (SELECT count(*) FROM campaign_images)
  WHEN 'table_sessions' THEN (SELECT count(*) FROM table_sessions)
  WHEN 'npc_library' THEN (SELECT count(*) FROM npc_library)
  WHEN 'cities' THEN (SELECT count(*) FROM cities)
  WHEN 'city_themes' THEN (SELECT count(*) FROM city_themes)
  WHEN 'npc_mentions' THEN (SELECT count(*) FROM npc_mentions)
  WHEN 'npc_sweeps' THEN (SELECT count(*) FROM npc_sweeps)
  WHEN 'npc_proposals_dismissed' THEN (SELECT count(*) FROM npc_proposals_dismissed)
  WHEN 'level_history' THEN (SELECT count(*) FROM level_history)
  WHEN 'pending_skill_picks' THEN (SELECT count(*) FROM pending_skill_picks)
  WHEN 'pending_power_picks' THEN (SELECT count(*) FROM pending_power_picks)
  WHEN 'character_grants' THEN (SELECT count(*) FROM character_grants)
  WHEN 'gear' THEN (SELECT count(*) FROM gear)
  WHEN 'vehicles' THEN (SELECT count(*) FROM vehicles)
  WHEN 'vehicle_locations' THEN (SELECT count(*) FROM vehicle_locations)
  WHEN 'vehicle_weapons' THEN (SELECT count(*) FROM vehicle_weapons)
  WHEN 'character_items' THEN (SELECT count(*) FROM character_items)
  WHEN 'character_vehicles' THEN (SELECT count(*) FROM character_vehicles)
  WHEN 'skill_system_bases' THEN (SELECT count(*) FROM skill_system_bases)
  WHEN 'psionic_system_costs' THEN (SELECT count(*) FROM psionic_system_costs)
  WHEN 'notable_npcs' THEN (SELECT count(*) FROM notable_npcs)
  WHEN 'creatures' THEN (SELECT count(*) FROM creatures)
  WHEN 'play_events' THEN (SELECT count(*) FROM play_events)
  WHEN 'campaign_items' THEN (SELECT count(*) FROM campaign_items)
END;
DROP TABLE system_check_counts_094;

INSERT OR IGNORE INTO schema_migrations (filename) VALUES ('094-system-check-four-new-games.sql');

-- READBACK, off sqlite_master (schema-change: pragma_table_info has answered
-- from a stale replica over --remote mid-migration). Row counts are asserted in
-- step 6, inside the apply, because a snapshot table cannot outlive it.
SELECT 'ten system CHECKs admit all four new games' AS assertion, count(*) AS got, 10 AS want
  FROM sqlite_master
 WHERE type = 'table'
   AND name IN ('campaigns', 'npc_library', 'cities', 'city_themes', 'skill_system_bases', 'psionic_system_costs', 'gear', 'vehicles', 'notable_npcs', 'creatures')
   AND instr(sql, '''dead-reign''') > 0 AND instr(sql, '''splicers''') > 0
   AND instr(sql, '''beyond-the-supernatural''') > 0 AND instr(sql, '''ninjas-and-superspies''') > 0;
SELECT 'every index and trigger is back' AS assertion, count(*) AS got, 31 AS want
  FROM sqlite_master
 WHERE type IN ('index', 'trigger') AND sql IS NOT NULL
   AND tbl_name IN ('campaigns', 'characters', 'journal_entries', 'campaign_currency', 'npcs', 'campaign_entries', 'campaign_images', 'table_sessions', 'npc_library', 'cities', 'city_themes', 'npc_mentions', 'npc_sweeps', 'npc_proposals_dismissed', 'level_history', 'pending_skill_picks', 'pending_power_picks', 'character_grants', 'gear', 'vehicles', 'vehicle_locations', 'vehicle_weapons', 'character_items', 'character_vehicles', 'skill_system_bases', 'psionic_system_costs', 'notable_npcs', 'creatures', 'play_events', 'campaign_items');
SELECT 'no copy or snapshot is left, and nothing references one' AS assertion, count(*) AS got, 0 AS want
  FROM sqlite_master
 WHERE instr(name, '_sys094') > 0 OR name = 'system_check_counts_094' OR instr(sql, '_sys094') > 0;
