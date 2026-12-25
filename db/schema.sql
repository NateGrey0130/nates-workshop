-- ═══════════════════════════════════════════════════════════════════
-- PALLADIUM'S DATABASE (DB, nates-workshop-media): the character creator and
-- the apps split from it. Since 2026-09-25 each group of apps has a D1 of its
-- own (groups.json): Marvel's is db/schema-marvel.sql and the tools' is
-- db/schema-tools.sql. The database's name is older than the split.
-- ═══════════════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════════════
-- Migration bookkeeping. Which db/migrations/*.sql files a database has
-- had applied. Everything else in this file is CREATE ... IF NOT EXISTS,
-- so re-running it is safe; the seeding block at the bottom keeps this
-- table honest on databases that predate it.
-- ═══════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS schema_migrations (
  filename   TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Who is spending the Anthropic key, on what. Site-level: it belongs to the
-- /api/claude proxy rather than to any one app, and lives in this database by
-- decision (2026-09-25) - the shared Claude client is the one file outside
-- Palladium allowed to write it (groups.json cross_group_tables). One row per
-- call, written fail-open (a metering failure must never break the call it
-- measures). The log half of the audit's F3, and since PR #1868 the ledger
-- the call limit counts: 100 rows for one email in the last 24 hours and that
-- person's next call is refused (refuseOverCallLimit; the admin email and a
-- call with no email are not limited).
CREATE TABLE IF NOT EXISTS claude_usage (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT,                            -- Cloudflare Access identity; NULL on local dev
  endpoint TEXT NOT NULL,                -- 'proxy' | 'campaign-ask' | ...
  model TEXT,
  input_tokens INTEGER,                  -- everything the call processed, cached or not
  output_tokens INTEGER,
  status INTEGER,                        -- upstream HTTP status; a 4xx/5xx row is a
                                         -- failed call that still cost an attempt
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  -- The cached part of input_tokens, split by how it bills: a write at 1.25x,
  -- a read at 0.1x. NULL = the response carried no figure. Migration 077,
  -- INGESTION-AUDIT F35.
  cache_write_tokens INTEGER,
  cache_read_tokens INTEGER
);
CREATE INDEX IF NOT EXISTS idx_claude_usage_email ON claude_usage (email, created_at);

-- ═══════════════════════════════════════════════════════════════════
-- Character Creator — Palladium Fantasy / Rifts characters & campaigns.
-- R.C.C./O.C.C. definitions live in `imported_classes` below as markdown;
-- characters reference them by class_id slug. (An earlier design kept them
-- as committed files under apps/character-creator/data — that is gone.)
-- ═══════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS campaigns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  -- EIGHT games. `parser.js` has admitted `nightbane` and
  -- `heroes-unlimited` since PR #996; migration 058 is the table catching up,
  -- and it had to rebuild sixteen tables to do it because SQLite cannot alter
  -- a CHECK in place and `campaigns` is referenced six deep. Migration 094
  -- added the last four with every other system CHECK, thirty tables rebuilt.
  system TEXT NOT NULL CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies')),
  gm_email TEXT NOT NULL,
  description TEXT,
  gm_notes TEXT,                        -- GM-only; stripped from non-GM API responses
  rest_rates TEXT,                      -- JSON {pool: per-hour recovery}, set by the GM,
                                        -- or NULL for none. The table's OWN rates: the
                                        -- app ships no default. Migration 054.
  open INTEGER NOT NULL DEFAULT 1,      -- 1 = anyone on the site may join by creating a
                                        -- character in it; 0 = GM and existing members
                                        -- only. Joining IS creating a character, so this
                                        -- is the door onto the campaign's notes, stash
                                        -- and ledger. Migration 037.
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  -- Set by DELETE /campaigns/:id; NULL = live. The row, its characters (whose
  -- own deleted_at stays NULL), its pages, stash, dossiers and pictures all
  -- stay, every read skips the campaign and the characters in it, and
  -- restoring is setting this back to NULL by SQL. Migration 092.
  deleted_at TEXT
);

-- 092 directly after the table its column is on.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '092-campaigns-soft-delete.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('campaigns') WHERE name = 'deleted_at');

CREATE TABLE IF NOT EXISTS characters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  player_email TEXT NOT NULL,           -- Cloudflare Access identity of the owner
  name TEXT NOT NULL,
  class_id TEXT NOT NULL,               -- slug of the RCC/OCC markdown file, e.g. 'cyber-knight'
  class_variant TEXT,                   -- which `variants` entry, e.g. 'hatchling'; NULL = the class as written
  occ_class_id TEXT,                    -- the O.C.C. taken alongside an R.C.C.; NULL = none
  occ_class_variant TEXT,
  mos TEXT,                             -- which `skills.mos` option was taken; NULL = the class offers none
  totem TEXT,                           -- which `totems.slug` a class's `totem:` key had picked; NULL = none

  psychic_tier TEXT,                    -- rolled on the Random Psionics Table; NULL = none, or psychic by class
  psychic_shape TEXT,                   -- which power allowance was taken ('focused' | 'broad')
  attribute_bonuses TEXT,                -- JSON: what the class's dice attribute bonuses rolled
  abilities TEXT,                        -- JSON array of chosen ability names; duplicates are meaningful
  rolled_bonuses TEXT,                   -- JSON: what a class's dice combat/save bonuses came up
  level INTEGER NOT NULL DEFAULT 1,
  xp INTEGER NOT NULL DEFAULT 0,
  attributes TEXT NOT NULL DEFAULT '{}',  -- JSON: {"IQ": 12, "ME": 14, ...}
  -- "program" is a skill granted by a chosen SKILL PROGRAM - a whole category
  -- taken at one flat percentage (BOOK-INGEST-AUDIT.md F23(b)). "gm" is a
  -- skill a G.M. granted directly. Not a CHECK: the sheet and the validator
  -- read these by name, and a constraint here would refuse a saved character
  -- rather than a bad write.
  skills TEXT NOT NULL DEFAULT '[]',      -- JSON: [{"name", "pct", "per_level", "type": "occ|related|secondary|program|gm"}]
  powers TEXT NOT NULL DEFAULT '[]',      -- JSON: [{"type": "spell|psionic", "name", "cost", ...}]
  hp_max INTEGER,  hp_current INTEGER,
  sdc_max INTEGER, sdc_current INTEGER,
  mdc_max INTEGER, mdc_current INTEGER,   -- M.D.C. beings (e.g. dragon hatchlings) use this instead of HP/SDC
  ppe_max INTEGER, ppe_current INTEGER,
  -- P.P.E. taken PERMANENTLY out of the base - bought Talents, and the spells
  -- that burn the caster's base. ppe_max stays the ROLLED maximum and the
  -- effective one is ppe_max - ppe_base_spent, so the validator, level-up and
  -- the variant re-roll - which all read or rewrite ppe_max - cannot refuse or
  -- erase it. Migration 065, BOOK-INGEST-AUDIT F101.
  ppe_base_spent INTEGER NOT NULL DEFAULT 0,
  isp_max INTEGER, isp_current INTEGER,
  -- Chi, the Ninjas & Superspies pool that converts to neither of the two
  -- above (N&S p16, p166), and which way it runs. Migration 099.
  chi_max INTEGER, chi_current INTEGER,
  chi_polarity TEXT CHECK (chi_polarity IS NULL OR chi_polarity IN ('positive', 'negative')),
  -- JSON: the martial art forms studied, Primary and Secondary (N&S p47):
  -- [{ "name", "role": "primary"|"secondary", "form_level": null|int }].
  -- `[]` = none. Migration 099.
  martial_arts TEXT NOT NULL DEFAULT '[]',
  -- JSON: a Splicer's constructs and the Bio-E spent on them:
  -- [{ "construct", "metabolism", "ledger": [{ "level", "rolled", "spent",
  -- "banked" }], "items": [{ "slug", "count", "level" }] }]. `construct` is a
  -- `bio_e_items.constructs` value, `items[].slug` a `bio_e_items.slug`.
  -- `[]` = none. Migration 102.
  bio_e TEXT NOT NULL DEFAULT '[]',
  -- Sheet sections stored as JSON rather than ~40 scalar columns, because the
  -- shapes are sparse and this file only ever CREATEs. See db/migrations/ for
  -- the one-shot ALTERs that add these to an existing database.
  bio TEXT NOT NULL DEFAULT '{}',        -- race, alignment, age, height, sentiments, …
  combat TEXT NOT NULL DEFAULT '{}',     -- attacks, initiative, strike/parry/dodge, punches
  saves TEXT NOT NULL DEFAULT '{}',      -- save vs magic, psionics, poison, insanity, …
  armor TEXT NOT NULL DEFAULT '[]',      -- [{ name, ar, mdc_max, mdc_current, weight, cost, prowl }]
  -- The SECOND BODY a class's `second_form` block describes - what was rolled
  -- for it, and its own current S.D.C. and hit points. `{}` for a character
  -- with one body. Migration 069, BOOK-INGEST-AUDIT F74, js/second-form.js.
  second_form TEXT NOT NULL DEFAULT '{}',
  -- 'pc' or 'npc'. An NPC is a character row the campaign's G.M. statted and
  -- owns, readable by that G.M. alone. No CHECK - see migration 070.
  kind TEXT NOT NULL DEFAULT 'pc',
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  -- Set by DELETE /characters/:id; NULL = live. The row and everything that
  -- hangs off it stay, every read skips it, and restoring is setting this
  -- back to NULL by SQL. Migration 091.
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_characters_campaign ON characters (campaign_id);
CREATE INDEX IF NOT EXISTS idx_characters_player ON characters (player_email);

-- Guarded on the COLUMN 065 adds, and placed HERE, directly after the table it
-- tests, rather than in the seeding block - a guard that runs before its own
-- CREATE never fires on a database built from this file in one pass, which is
-- what BOOK-INGEST-AUDIT F99 found in two rows and regression.mjs now asserts.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '065-character-ppe-base-spent.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('characters') WHERE name = 'ppe_base_spent');

-- 069 the same way, directly after the table its column is on.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '069-character-second-form.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('characters') WHERE name = 'second_form');

-- 070 the same way.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '070-character-kind.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('characters') WHERE name = 'kind');

-- 091 the same way.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '091-characters-soft-delete.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('characters') WHERE name = 'deleted_at');

-- 099 the same way, on the last of its four columns.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '099-character-chi-and-forms.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('characters') WHERE name = 'martial_arts');

-- 102 the same way.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '102-character-bio-e.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('characters') WHERE name = 'bio_e');

CREATE TABLE IF NOT EXISTS journal_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  character_id INTEGER REFERENCES characters(id) ON DELETE CASCADE,  -- NULL = campaign-level entry
  author_email TEXT NOT NULL,
  title TEXT,
  body TEXT NOT NULL,
  session_date TEXT,                    -- in-world or real session date, freeform ISO string
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_journal_campaign ON journal_entries (campaign_id);
CREATE INDEX IF NOT EXISTS idx_journal_character ON journal_entries (character_id);

-- Full-text search over the journal. External-content FTS5, so the index holds
-- no copy of the text and journal_entries stays the single source; the triggers
-- are what keep it current, because an external-content table does not notice
-- writes on its own.
CREATE VIRTUAL TABLE IF NOT EXISTS journal_fts USING fts5(
  title, body,
  content='journal_entries', content_rowid='id',
  tokenize='porter unicode61'
);

CREATE TRIGGER IF NOT EXISTS journal_fts_ai AFTER INSERT ON journal_entries BEGIN
  INSERT INTO journal_fts(rowid, title, body) VALUES (new.id, new.title, new.body);
END;
-- 'delete' carries the OLD values because the index has no copy to look up.
CREATE TRIGGER IF NOT EXISTS journal_fts_ad AFTER DELETE ON journal_entries BEGIN
  INSERT INTO journal_fts(journal_fts, rowid, title, body)
  VALUES ('delete', old.id, old.title, old.body);
END;
CREATE TRIGGER IF NOT EXISTS journal_fts_au AFTER UPDATE ON journal_entries BEGIN
  INSERT INTO journal_fts(journal_fts, rowid, title, body)
  VALUES ('delete', old.id, old.title, old.body);
  INSERT INTO journal_fts(rowid, title, body) VALUES (new.id, new.title, new.body);
END;

-- The party stash: character_items' shape, owned by a campaign. Soft-deleted
-- via removed_at, and tied to the journal entry explaining how it was acquired.
CREATE TABLE IF NOT EXISTS campaign_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  gear_slug TEXT REFERENCES gear(slug),            -- NULL = freeform custom item, and the
                                                   -- only key; see migrations 044-046
  custom_name TEXT,                                 -- required for freeform items
  qty INTEGER NOT NULL DEFAULT 1,
  notes TEXT,
  journal_entry_id INTEGER REFERENCES journal_entries(id) ON DELETE SET NULL,
  added_by TEXT NOT NULL,
  added_at TEXT NOT NULL DEFAULT (datetime('now')),
  removed_at TEXT,                                  -- NULL = still in the stash
  removed_by TEXT,
  claimed_by_character_id INTEGER REFERENCES characters(id) ON DELETE SET NULL,
  CHECK (gear_slug IS NOT NULL OR custom_name IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_campaign_items_campaign ON campaign_items (campaign_id);

-- Party currency as a ledger, not a number: the balance is SUM(delta), so no
-- stored total can disagree with its own history. Rows are appended, never
-- updated. `currency` is free text because the two systems use different coin.
CREATE TABLE IF NOT EXISTS campaign_currency (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  currency TEXT NOT NULL,
  delta INTEGER NOT NULL,                           -- signed; positive is income
  reason TEXT,
  journal_entry_id INTEGER REFERENCES journal_entries(id) ON DELETE SET NULL,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_campaign_currency_campaign
  ON campaign_currency (campaign_id, currency);

-- NPC dossiers, campaign-scoped. An NPC belongs to one table's game; a shared
-- dossier would leak what one group knows into another's.
CREATE TABLE IF NOT EXISTS npcs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  aliases TEXT,                          -- JSON array; matched by the sweep too
  faction TEXT,
  disposition TEXT,                      -- free text: 'hostile', 'owes us a favour'
  status TEXT NOT NULL DEFAULT 'unknown'
    CHECK (status IN ('alive', 'dead', 'unknown', 'never-met')),
  description TEXT,
  portrait_key TEXT,                     -- R2 object key; NULL = no portrait
  -- The statted sheet behind this person, a characters row with kind = 'npc'.
  -- Optional, and SET NULL on delete so the dossier outlives it. Migration 071.
  character_id INTEGER REFERENCES characters(id) ON DELETE SET NULL,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_npcs_campaign ON npcs (campaign_id);
-- One dossier per name per campaign: what makes @Kevik resolve to a person
-- rather than to three near-identical rows nobody merges.
CREATE UNIQUE INDEX IF NOT EXISTS idx_npcs_campaign_name
  ON npcs (campaign_id, name COLLATE NOCASE);

-- 071 directly after the table its column is on, as 065, 069 and 070 are.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '071-npc-character-link.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('npcs') WHERE name = 'character_id');

-- The GM's own pages, and the pictures they show the table (migration 078).
--
-- An ENTRY is the GM's and is never revealed - title and body stay behind the
-- GM check for as long as it exists. An IMAGE can be revealed one at a time,
-- and its CAPTION is the only text a player ever reads from here. That is why
-- `revealed_at` sits on the image and not on the entry: a map of the city gets
-- shown while the notes behind it do not.
CREATE TABLE IF NOT EXISTS campaign_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'lore'
    CHECK (kind IN ('place', 'faction', 'lore', 'handout', 'prep')),
  title TEXT NOT NULL,
  body TEXT,                             -- GM-only, always. Never revealed.
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_campaign_entries_campaign
  ON campaign_entries (campaign_id, kind);

-- `revealed_at` is a timestamp rather than a flag: "what have I shown them,
-- and when" is a question asked mid-session. NULL means never shown.
-- `entry_id` is nullable so a picture can exist with no page behind it, and
-- ON DELETE CASCADE takes the ROWS with a deleted page - the R2 OBJECTS are
-- deleted by the endpoint in the same request, because a cascade cannot reach
-- a bucket. npcs.portrait_key learned that first.
CREATE TABLE IF NOT EXISTS campaign_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  entry_id INTEGER REFERENCES campaign_entries(id) ON DELETE CASCADE,
  r2_key TEXT NOT NULL,
  content_type TEXT,
  byte_size INTEGER,
  caption TEXT,                          -- the one thing a player reads from here
  revealed_at TEXT,                      -- NULL = the GM's alone; a timestamp = shown
  sort INTEGER NOT NULL DEFAULT 0,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_campaign_images_revealed
  ON campaign_images (campaign_id, revealed_at);
CREATE INDEX IF NOT EXISTS idx_campaign_images_entry
  ON campaign_images (entry_id, sort);

-- Guarded on the tables, directly after them, per BOOK-INGEST-AUDIT F99.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '078-campaign-entries.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'campaign_images');

-- The Table's game sessions (migration 088): one row per table a G.M. opened,
-- open while closed_at is NULL, and its roll feed once it closed. The live room
-- is a Durable Object that never reads D1; the migration's header says how the
-- feed is filtered per reader. Seed line directly after the table.
CREATE TABLE IF NOT EXISTS table_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  opened_by TEXT NOT NULL,
  opened_at TEXT NOT NULL DEFAULT (datetime('now')),
  closed_at TEXT,                        -- NULL = the table is open under `code`
  closed_reason TEXT CHECK (closed_reason IN ('gm', 'idle', 'lost')),
  feed TEXT,                             -- JSON: every roll, with its visibility
  roll_count INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_table_sessions_one_open
  ON table_sessions (campaign_id) WHERE closed_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_table_sessions_campaign ON table_sessions (campaign_id, id);

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '088-table-sessions.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'index' AND name = 'idx_table_sessions_one_open');

-- A G.M.'s own statted NPCs, belonging to no campaign (migration 079). A
-- statted NPC is a characters row, and characters.campaign_id is NOT NULL and
-- cascades - so the library is its own table rather than a nullable column,
-- and an entry is a SNAPSHOT of the sheet: the row's columns and the rows that
-- hang off it (open picks, grants, items, vehicles), as JSON in `sheet`.
-- OWNER ONLY: read and written by owner_email, and a 404 to anyone else.
-- Pulling one into a campaign makes an independent copy there.
CREATE TABLE IF NOT EXISTS npc_library (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_email TEXT NOT NULL,
  name TEXT NOT NULL,
  system TEXT CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies')),
  sheet TEXT NOT NULL,                   -- JSON { version, character, skill_picks, power_picks, grants, items, vehicles }
  source TEXT NOT NULL CHECK (source IN ('notable', 'creature', 'generated', 'campaign')),
  notes TEXT,                            -- the G.M.'s note on the ENTRY, not the sheet's own notes
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_npc_library_owner ON npc_library (owner_email);

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '079-npc-library.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'npc_library');

-- The City Creator's saved cities (migration 080), each in a campaign. `data`
-- is the city AS GENERATED - map and name pool included - not its seed, so a
-- later change to the tables or the layout never changes a saved city. NO
-- OWNER COLUMN: a city's G.M. is its campaign's gm_email, and requireCampaign
-- is the check. Everything is the G.M.'s until shown: `show_map` lets the
-- players see the map, and inside `data` each pin's `reveal` and each entry's
-- separate `public` text say what they may read. The player view is built by
-- the server from those, never by sending the city and hiding parts of it.
CREATE TABLE IF NOT EXISTS cities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  system TEXT CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies')),
  data TEXT NOT NULL,                    -- JSON: the whole generated city, its `reveal` and `public` included
  show_map INTEGER NOT NULL DEFAULT 0,   -- 1 = the campaign's players may see the map
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_cities_campaign ON cities (campaign_id, show_map);

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '080-cities.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'cities');

-- The City Creator's saved themes (migration 084), a G.M.'s own for reuse.
-- OWNER ONLY by owner_email, a 404 to anyone else. `pack` is the whole theme
-- (validateThemePack's shape, name pool included), checked by the engine on
-- every write; a city made from one keeps its own copy, so an edit here never
-- changes a kept city. One game per pack: its shops and roles are that game's.
CREATE TABLE IF NOT EXISTS city_themes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_email TEXT NOT NULL,
  name TEXT NOT NULL,
  system TEXT NOT NULL CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies')),
  prompt TEXT NOT NULL,
  pack TEXT NOT NULL,                    -- JSON, the theme pack
  adapted_from INTEGER REFERENCES city_themes(id) ON DELETE SET NULL,  -- the theme this was adapted from, for another game
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_city_themes_owner ON city_themes (owner_email, system);

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '084-city-themes.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'city_themes');

-- Which entries mention whom, and who said so: `source` distinguishes a link a
-- person typed from one the sweep inferred.
CREATE TABLE IF NOT EXISTS npc_mentions (
  npc_id INTEGER NOT NULL REFERENCES npcs(id) ON DELETE CASCADE,
  journal_entry_id INTEGER NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
  source TEXT NOT NULL CHECK (source IN ('mention', 'ai')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (npc_id, journal_entry_id)
);
CREATE INDEX IF NOT EXISTS idx_npc_mentions_entry ON npc_mentions (journal_entry_id);

-- What the sweep has already read, and the names a human said are not people.
CREATE TABLE IF NOT EXISTS npc_sweeps (
  journal_entry_id INTEGER PRIMARY KEY REFERENCES journal_entries(id) ON DELETE CASCADE,
  swept_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS npc_proposals_dismissed (
  campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  dismissed_by TEXT NOT NULL,
  dismissed_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (campaign_id, name COLLATE NOCASE)
);

CREATE TABLE IF NOT EXISTS level_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  from_level INTEGER NOT NULL,
  to_level INTEGER NOT NULL,
  xp_at_levelup INTEGER,
  changes TEXT NOT NULL DEFAULT '{}',   -- JSON diff of what the level-up actually applied
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_level_history_character ON level_history (character_id);

-- Skill picks a level-up granted but the player has not spent yet. One row per
-- GRANT rather than per pick, so "2 picks from Physical or Rogue, earned at
-- level 3" stays itemised. `categories` is copied from the class at the moment
-- of the level-up — the class can change later, what you were granted cannot.
CREATE TABLE IF NOT EXISTS pending_skill_picks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  granted_at_level INTEGER NOT NULL,
  count INTEGER NOT NULL,
  categories TEXT,                       -- JSON array; NULL = no category restriction
  kind TEXT,                             -- 'related' | 'secondary'; NULL means related
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  claimed_at TEXT                       -- NULL = still unspent
);
CREATE INDEX IF NOT EXISTS idx_pending_picks_character
  ON pending_skill_picks (character_id, claimed_at);

-- Spells and psionic powers a level-up granted and nobody has chosen yet.
-- pending_skill_picks with a different subject, and for the same reason:
-- levelling up is never blocked on choosing, so an unspent grant has to go
-- somewhere or the spells that level earned are silently lost.
CREATE TABLE IF NOT EXISTS pending_power_picks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  granted_at_level INTEGER NOT NULL,
  count INTEGER NOT NULL,
  -- 'talent' arrived with migration 064 (BOOK-INGEST-AUDIT F76). A Nightbane's
  -- FREE Talents are a level schedule - one at first level and one more at
  -- levels four, seven, ten and twelve, printed 106 - so a talent grant banks
  -- here like any other. It needs none of the restriction columns below: a
  -- Talent's gate is its own `min_character_level` and `prerequisite`, both
  -- properties of the catalog row and the character rather than of the grant,
  -- and both evaluated when the pick is spent. That is what makes this a CHECK
  -- widening and not a new column, which is the difference between it and the
  -- super-ability grant `js/leveling.js` still refuses.
  --
  -- 'talent_purchase' arrived with migration 066 (BOOK-INGEST-AUDIT F101): the
  -- two Talents a Nightbane may BUY at level one and every level after, paid in
  -- permanent P.P.E. A kind of its own rather than a 'talent' row, because a
  -- purchase is spent by choosing AND paying, and the two would otherwise share
  -- the key `talent:level:slot` at levels four, seven, ten and twelve.
  --
  -- 'ability' arrived with migration 090 (BOOK-INGEST-AUDIT F116): a CLASS
  -- ABILITY picked at a set level - the Mystic Ninja's art of invisibility at 3,
  -- 6, 9, 12 and 15. Its option list rides in `from_names`, which already
  -- existed, so this too is a CHECK widening and not a new column. A kind of
  -- its own because it is spent into `characters.abilities`, not `powers`.
  --
  -- `martial_art_power` arrived with migration 100 (plan sys-04 row 12): the
  -- Martial Art Power picks a Ninjas & Superspies form grants at set levels
  -- (printed 82-113; the Worldly martial artist's extras at 6 and 10). A kind
  -- of its own rather than an `ability` with `from_names`, because it is spent
  -- into `characters.powers` (type `martial_art`), not `abilities`. Quoted in
  -- backticks here, never single quotes: this comment is part of the CREATE's
  -- text in sqlite_master, which the seed guard below searches.
  kind TEXT NOT NULL CHECK (kind IN ('spell', 'psionic', 'talent', 'talent_purchase', 'ability', 'martial_art_power')),
  -- JSON array of SPELL levels this grant may draw from; NULL is unrestricted,
  -- and always NULL for a psionic grant. Copied from the class at grant time,
  -- as pending_skill_picks copies its categories.
  spell_levels TEXT,
  -- JSON array of spell TRADITIONS a level-gated grant may reach, copied from
  -- the class's magic.spell_traditions_allowed at grant time like the cap
  -- above. [] is general spells only; NULL - a row banked before migration 055,
  -- and every psionic row - is unrestricted. BOOK-INGEST-AUDIT F57.
  spell_traditions TEXT,
  -- JSON array of psionic CATEGORIES this grant may draw from; NULL is
  -- unrestricted, and always NULL for a spell grant. A grant's categories
  -- REPLACE the class's: the Mystic's level-4 power comes from Super, which a
  -- major psychic could not otherwise take.
  categories TEXT,
  -- Several grants can share a level with different restrictions: the Shifter
  -- gains two spells from its named list and one of any kind each level. `slot`
  -- is what tells them apart, and everything that keys a grant keys on level
  -- AND slot.
  slot INTEGER NOT NULL DEFAULT 0,
  from_names TEXT,                        -- JSON array; a grant drawn from a named list
  -- A restriction the catalog CANNOT enforce, shown to the player instead.
  -- Spells carry no tag, so "non-dimension related or control based" has
  -- nothing to filter on; stating it beats dropping it or guessing at it.
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  claimed_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_pending_power_picks_character
  ON pending_power_picks (character_id, claimed_at);

-- Guarded on the CHECK text itself, and placed HERE rather than in the seeding
-- block, because a guard that runs before its own table never fires - F76's
-- `063` row sits beside its CREATE for the same reason, and `057` and `061`
-- were moved to join them when F99 was taken. EVERY seed row in this file now
-- sits after the thing it is guarded on, and `regression.mjs` asserts it on a
-- database built from nothing.
--
-- `pragma_table_info` CANNOT see a CHECK: it reports columns, types, defaults
-- and nullability and says nothing about constraints, which is why this reads
-- `sqlite_master.sql` the way 058-060's guards do.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '064-pending-power-picks-talent.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'pending_power_picks'
                AND instr(sql, '''talent''') > 0);

-- 066 the same way, on its own value.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '066-pending-power-picks-talent-purchase.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'pending_power_picks'
                AND instr(sql, '''talent_purchase''') > 0);

-- 090 the same way, on its own value.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '090-pending-power-picks-ability.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'pending_power_picks'
                AND instr(sql, '''ability''') > 0);

-- 100 the same way, on its own value.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '100-pending-power-picks-martial-art-power.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'pending_power_picks'
                AND instr(sql, '''martial_art_power''') > 0);

-- Things a table hands out that no class schedule granted: a patron teaches a
-- skill, an artefact confers a power, an implant adds S.D.C. The G.M. usually
-- says so out loud mid-session, so the PLAYER types it in on their own sheet.
-- That is why this is not a G.M.-only table, and why `reason` is NOT NULL with
-- no default: the person entering a grant is usually its beneficiary, and the
-- reason is the only thing between a record and an unfalsifiable claim.
--
-- All eight kinds are in the CHECK though only 'skill' is implemented, because
-- SQLite cannot alter one -- adding a kind later would mean the table rebuild
-- 036 had to do. Removal is a hard DELETE, logged to play_events: a grant is
-- current state, and a withdrawn ruling is not a stash item that left the
-- party. See apps/character-creator/docs/plans/19-gm-grants.md. Migration 043.
CREATE TABLE IF NOT EXISTS character_grants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN
    ('skill', 'spell', 'psionic', 'ability', 'attribute', 'pool', 'combat', 'save')),
  name TEXT NOT NULL,                   -- catalog name, or the key: 'PS', 'sdc_max', 'attacks'
  value INTEGER,                        -- the delta, for the four numeric kinds; NULL otherwise
  detail TEXT,                          -- JSON: what was written, or a choice's terms
  reason TEXT NOT NULL,                 -- why the table gave it
  granted_by TEXT NOT NULL,             -- Access identity of whoever typed it in
  granted_at_level INTEGER,             -- what level the character was when it landed
  claimed_at TEXT,                      -- for a CHOICE: NULL until the player spends it
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_character_grants_character
  ON character_grants (character_id, kind);
-- Shared gear catalog for character sheets. Named `gear` rather than `items`
-- because this database was shared with MediaVault's `media_items` until
-- 2026-09-25, and a table called `items` beside it was the likeliest collision.
CREATE TABLE IF NOT EXISTS gear (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE CHECK (slug <> ''),
                                        -- matches equipment_starting item_id refs in class markdown,
                                        -- and since migration 046 the only key inventory
                                        -- holds. NOT NULL since 047: UNIQUE alone permits
                                        -- any number of NULLs, and a slugless gear row
                                        -- would join to nothing. Not empty since 093, for
                                        -- the same reason: '' satisfies both and joins to
                                        -- nothing too.
  name TEXT NOT NULL,
  system TEXT CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies', 'both')),   -- migrations 059, 094
  category TEXT,                        -- weapon | armor | vehicle | cybernetics | gear
  weight_lbs REAL,
  cost INTEGER,                         -- credits (rifts) or gold (palladium-fantasy).
                                        -- A range's LOW end, the way spells.ppe holds a
                                        -- variable cost's minimum; see cost_note.
                                        --
                                        -- NULL IS A FINISHED ROW, NOT AN UNFINISHED ONE.
                                        -- Books print items with no price all the time -
                                        -- issued kit, a unique artifact, a machine no
                                        -- market sells - and a number invented to fill
                                        -- this column would be indistinguishable from
                                        -- one the book actually gave. An item with no
                                        -- printed price stores NULL and is left alone.
                                        -- Decided 2026-09-07; source-coverage stopped
                                        -- counting these as backlog in the same change.
                                        --
                                        -- THIS DOES NOT ABOLISH THE ESTIMATE TIER, which
                                        -- is the opposite decision made deliberately for
                                        -- a narrow case: an item a table needs to BUY -
                                        -- clothing, food - that no source prices, gets a
                                        -- figure plus the exact marker "Estimate - no
                                        -- published price found" in cost_note. That is an
                                        -- opt-in, marked, replaceable guess and it is
                                        -- documented under "A third tier, for what
                                        -- nothing publishes" in the README. NULL is the
                                        -- RESTING state; an estimate is an upgrade
                                        -- somebody chooses and signs. Never write a bare
                                        -- number here for a price no book printed.
  cost_note TEXT,                       -- a range or qualifier the integer cannot hold:
                                        -- "20-100 cr.", "double for gold". Migration 032.
                                        -- WELCOME BESIDE A NULL cost, never required. A
                                        -- book that says "priceless" gives you something
                                        -- to store; a book that says nothing does not.
                                        -- Neither is a defect.
  -- Stat block. TEXT where books write prose as often as figures
  -- ("2D6 M.D. single shot, 6D6 M.D. burst"); ar and mdc are numbers because
  -- the sheet's armour block uses them as such. is_mega_damage is structured
  -- because S.D.C. versus M.D.C. is the distinction that matters most in Rifts
  -- and reading it back out of a damage string is error-prone.
  damage TEXT,
  is_mega_damage INTEGER NOT NULL DEFAULT 0,
  range TEXT,
  payload TEXT,
  rate_of_fire TEXT,
  ar INTEGER,
  sdc INTEGER,                          -- Structural Damage Capacity: how much the OBJECT
                                        -- takes before it breaks. The other half of what
                                        -- Palladium armour is, and spent by the rules that
                                        -- follow the table - at half S.D.C. the A.R. drops
                                        -- two points. Never the "1D6 S.D.C." a knife DEALS,
                                        -- which is damage. Migration 034.
  mdc INTEGER,
  metal INTEGER NOT NULL DEFAULT 0,     -- 1 = made of metal, so the Splicers Nanobot
                                        -- Plague applies and the book forbids it to
                                        -- every O.C.C. but the Technojacker.
                                        -- 0 = not metal, or never asked: other systems'
                                        -- gear is not back-filled. Migration 096.
  description TEXT,
  source_book TEXT,
  -- This gear row is really a VESSEL, and the vessel is in `vehicles` under
  -- this slug. Migration 053, BOOK-INGEST-AUDIT.md F41.
  --
  -- The row stays here rather than moving, because class markdown cites gear
  -- by slug and `catalog_redirects` cannot forward a key out of its own
  -- catalog - its `to_id` is "row in that catalog's table". Moving one would
  -- leave those citations resolving to nothing, silently, in the wizard.
  --
  -- NULL is the normal state: almost all gear is gear. NO foreign key, so a
  -- pointer naming a vessel a later book session has not imported yet is
  -- inert rather than broken - the 24 rows this exists for span five books.
  vehicle_slug TEXT
);

-- What an alchemist puts INTO an object, as opposed to the object. THREE
-- families, and the book draws every one of them the same way - a property
-- with a price and a cap, instilled into ordinary gear:
--
--   armor   11 features, printed 249, four to a suit
--   weapon  21 properties, printed 249-250, three to a weapon
--   charm   30 powers, printed 253, three to a ring, bracelet or medallion
--
-- "+1 A.R., 4,000 gold" is a modifier on any of the armour rows the catalog
-- already has, not a row of its own. Nor is "Chameleon, 40,000 gold" a ring:
-- the book says the effect is PLACED IN one, three powers to an item.
CREATE TABLE IF NOT EXISTS enchantments (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  slug         TEXT UNIQUE,
  name         TEXT NOT NULL,
  applies_to   TEXT NOT NULL CHECK (applies_to IN ('weapon', 'armor', 'charm')),
  cost         INTEGER,                -- gold, the LOW end; see cost_note
  cost_note    TEXT,                   -- a range, a per-unit rate, or a cap
  max_per_item INTEGER,                -- 4 for armour, 3 for weapons
  limits       TEXT,                   -- "blunt weapons only, excluding ball & chain"
  bonuses      TEXT,                   -- the same JSON shape skills.bonuses uses
  description  TEXT,
  system       TEXT,
  source_book  TEXT
);

-- Vessels: power armour, robots, drones, borg models, combat vehicles and
-- ships. Migration 048. BOOK-INGEST-AUDIT.md F3 named the gap and closed it
-- once as keep-dropping; it was reopened on 2026-09-07 and this is F3's own
-- first option, built as described. THREE tables because a vessel is not a
-- row: M.D.C. arrives BY LOCATION and weapon systems arrive as a numbered
-- list, and folding either into one column is the loss F3 refused.
--
-- Nothing migrates the 36 existing gear rows with category = 'vehicle'.
-- Those stay where they are; backfilling them is its own job.
CREATE TABLE IF NOT EXISTS vehicles (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  slug          TEXT NOT NULL UNIQUE,   -- the portable key, as gear.slug is
  name          TEXT NOT NULL,
  system        TEXT CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies', 'both')),  -- migrations 060, 094
  vehicle_class TEXT,                   -- power-armor | robot | drone | borg |
                                        -- vehicle | ship | other. Free text: a
                                        -- CHECK would reject a book rather than
                                        -- record it.
  crew          TEXT,                   -- prose as often as a number
  passengers    TEXT,
  speed_ground  TEXT,                   -- three regimes, each printed its own
  speed_air     TEXT,                   -- way - "Mach 1.2" and "80 mph" and
  speed_water   TEXT,                   -- "1 light year per hour"
  dimensions    TEXT,
  weight_tons   TEXT,
  mdc_main_body INTEGER,                -- main body ONLY; the rest are
                                        -- vehicle_locations rows. The UNIT is
                                        -- is_mega_damage below, not this name:
                                        -- a Heroes Unlimited vehicle stores
                                        -- S.D.C. here (migration 062)
  is_mega_damage INTEGER NOT NULL DEFAULT 1,  -- migration 062. 0 = the numbers
                                        -- in mdc_main_body AND in this
                                        -- vehicle's vehicle_locations rows are
                                        -- S.D.C. One M.D.C. point absorbs a
                                        -- hundred S.D.C., so this is a unit and
                                        -- not a label. Defaults to 1 because
                                        -- every row that existed when it landed
                                        -- was a Rifts vessel
  ar            INTEGER,                -- migration 062. Armour Rating: a
                                        -- to-hit threshold the rules read, the
                                        -- same number gear.ar holds for body
                                        -- armour. NULL for M.D.C. vessels,
                                        -- which do not have one
  cost          INTEGER,                -- credits; a range's LOW end. NULL is a
                                        -- finished row here too - see gear.cost.
                                        -- Vessels make the case better than gear
                                        -- does: a book that says "Not available"
                                        -- of a machine no market sells has given
                                        -- a real answer, and it is not a number.
  cost_note     TEXT,
  description   TEXT,
  source_book   TEXT
);

CREATE TABLE IF NOT EXISTS vehicle_locations (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  vehicle_slug TEXT NOT NULL REFERENCES vehicles(slug) ON DELETE CASCADE,
  location     TEXT NOT NULL,           -- "Main Body", "Arms (2)"
  mdc          INTEGER,                 -- NULL where a book prints a formula
  mdc_note     TEXT,
  ordinal      INTEGER,                 -- printed order
  UNIQUE (vehicle_slug, location)
);

CREATE TABLE IF NOT EXISTS vehicle_weapons (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  vehicle_slug   TEXT NOT NULL REFERENCES vehicles(slug) ON DELETE CASCADE,
  ordinal        INTEGER,               -- the book's own numbering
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

CREATE INDEX IF NOT EXISTS idx_vehicle_locations_slug ON vehicle_locations(vehicle_slug);
CREATE INDEX IF NOT EXISTS idx_vehicle_weapons_slug ON vehicle_weapons(vehicle_slug);

-- A totem animal: the forty Spirit West prints on printed 96-105, one row each,
-- shared by every class whose frontmatter says `totem:` (BOOK-INGEST-AUDIT.md
-- F56). `skills` is JSON shaped like an occ_skills list and `bonuses` a class
-- bonuses block, dice and pools allowed; `powers` is prose, shown only to a
-- class whose key says `powers: true`. Slug-keyed, because `characters.totem`
-- has to name the same animal in every database.
CREATE TABLE IF NOT EXISTS totems (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  slug        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  skills      TEXT,                     -- JSON: [{"name": "Swimming", "bonus": 10}, ...]
  bonuses     TEXT,                     -- JSON: a class bonuses block
  bonus_note  TEXT,                     -- what the block cannot hold
  powers      TEXT,                     -- the Totem Warrior's giant-form powers
  description TEXT,                     -- the animal's traits
  source_book TEXT
);

CREATE TABLE IF NOT EXISTS character_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  gear_slug TEXT REFERENCES gear(slug),              -- NULL = freeform custom item.
                                                     -- The PORTABLE key, and since
                                                     -- migration 046 the ONLY one: a gear
                                                     -- id is insertion order and means
                                                     -- nothing in another database, where
                                                     -- a slug means the same thing
                                                     -- everywhere. RETRO-AUDIT R21.
  custom_name TEXT,                                   -- required for freeform items
  qty INTEGER NOT NULL DEFAULT 1,
  equipped INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  enchantments TEXT,                                  -- JSON array of enchantment slugs. On the
                                                      -- INSTANCE: one long sword in a party of four
                                                      -- can be the Demon Slayer, the rest ordinary.
                                                      -- Migration 035.
  ammo_current INTEGER,                               -- rounds left in a carried weapon; NULL = full,
                                                      -- the magazine size being the gear row's payload.
                                                      -- Migration 083.
  journal_entry_id INTEGER REFERENCES journal_entries(id) ON DELETE SET NULL,  -- ties acquisition/loss to a session
  added_at TEXT NOT NULL DEFAULT (datetime('now')),
  removed_at TEXT,                                    -- NULL = currently in inventory
  CHECK (gear_slug IS NOT NULL OR custom_name IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_character_items_character ON character_items (character_id);

-- The vessel a character owns, and the damage it carries. Migration 052.
--
-- A SEPARATE TABLE FROM `character_items` rather than a column on it:
-- that table's CHECK and its gear(slug) foreign key are load-bearing and
-- widening them to mean "gear OR vessel" makes both weaker; the sheet's
-- inventory table renders every row that endpoint returns, so a robot would
-- arrive as a line item with a quantity box; and a vessel is not a thing you
-- carry three of. `qty` and `equipped` are the wrong questions about a robot
-- and `mdc_current` is the right one.
--
-- `mdc_current` IS JSON KEYED BY LOCATION NAME, because the maxima are catalog
-- data and the damage is per-instance: two Glitter Boys in a party take
-- different hits to the same arm. `vehicle_locations` gives the maximum for
-- "Left Arm"; this holds {"Left Arm": 180} for THIS one. A location absent from
-- the object is undamaged, so a fresh vessel is `{}` rather than a copy of the
-- catalog - which also means a book correcting a location's M.D.C. does not
-- have to rewrite every character who owns one. `_lib/character-json.js` owns
-- the empty value: `{}`, not `[]` and not NULL.
CREATE TABLE IF NOT EXISTS character_vehicles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  vehicle_slug TEXT REFERENCES vehicles(slug),        -- NULL = freeform, custom_name required
  custom_name TEXT,
  nickname TEXT,                                      -- people name their machines; the catalog name is the model
  mdc_current TEXT,                                   -- JSON object keyed by vehicle_locations.location
  notes TEXT,
  journal_entry_id INTEGER REFERENCES journal_entries(id) ON DELETE SET NULL,
  added_at TEXT NOT NULL DEFAULT (datetime('now')),
  removed_at TEXT,                                    -- NULL = still owned; removal is soft, as inventory's is
  CHECK (vehicle_slug IS NOT NULL OR custom_name IS NOT NULL)
);
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '053-gear-vehicle-slug.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('gear') WHERE name = 'vehicle_slug');
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '054-campaign-rest-rates.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('campaigns') WHERE name = 'rest_rates');
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '056-totems.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'totems')
  AND EXISTS (SELECT 1 FROM pragma_table_info('characters') WHERE name = 'totem');


-- 058-060 widen a CHECK, and a CHECK is the one schema feature
-- `pragma_table_info` cannot see: it reports columns, types, defaults and
-- nullability, and says nothing about constraints. So these three guards read
-- `sqlite_master.sql` instead, which is where the constraint text lives, and
-- test for BOTH new values - a database that had only one of them would be
-- half-migrated and these would otherwise call it done.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '058-campaign-system-third-game.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE name = 'campaigns'
                AND instr(sql, '''nightbane''') > 0
                AND instr(sql, '''heroes-unlimited''') > 0);

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '059-gear-system-third-game.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE name = 'gear'
                AND instr(sql, '''nightbane''') > 0
                AND instr(sql, '''heroes-unlimited''') > 0);

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '060-vehicle-system-third-game.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE name = 'vehicles'
                AND instr(sql, '''nightbane''') > 0
                AND instr(sql, '''heroes-unlimited''') > 0);

-- Guarded on BOTH columns 062 adds, not one. They arrive together and a guard
-- naming only the first would mark a half-applied database as migrated.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '062-vehicle-sdc-and-armor-rating.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('vehicles') WHERE name = 'ar')
  AND EXISTS (SELECT 1 FROM pragma_table_info('vehicles') WHERE name = 'is_mega_damage');

CREATE INDEX IF NOT EXISTS idx_character_vehicles_character
  ON character_vehicles (character_id);

-- Guarded on the table this migration adds, never unconditional: on an existing
-- database every CREATE above is skipped, so an unguarded row would mark an
-- un-migrated database as migrated - the exact lie schema_migrations exists to
-- prevent. The seeding block below carries the rest of these; this one lives
-- beside its CREATE because the table is the feature.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '052-character-vehicles.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'character_vehicles');

-- Classes created by the PDF import tool, and the ONLY source of class
-- definitions. A row goes live immediately, without a redeploy. (Committed
-- markdown under apps/character-creator/data/classes used to win on an id
-- collision; that design is gone — see _lib/class-store.js.)
-- A row is saved as 'draft' the moment extraction succeeds (so a closed tab
-- never loses the work) and flips to 'published' when the import is confirmed.
CREATE TABLE IF NOT EXISTS imported_classes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id TEXT NOT NULL UNIQUE,        -- kebab-case slug from the frontmatter
  name TEXT,
  system TEXT,
  markdown TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  -- NULL = live, timestamp = retired. Characters built on a retired class keep
  -- working; only the pickers and the published list filter on it.
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_imported_classes_status ON imported_classes (status);
CREATE INDEX IF NOT EXISTS idx_imported_classes_deleted ON imported_classes (deleted_at);

-- Reference catalogs. These began as static JSON shipped with the deploy, which
-- meant a commit and a redeploy to add a single skill. They live here so the
-- import tool can create missing entries live, the same way it does for items.
-- `name` is unique: the same skill imported from a second book with different
-- numbers is stored under a distinguished name (e.g. "Climbing (Rifts UE)"),
-- decided during import review rather than silently merged or duplicated.
CREATE TABLE IF NOT EXISTS skills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  category TEXT,
  base INTEGER NOT NULL DEFAULT 0,        -- 0 = non-percentile (W.P.s, hand to hand)
  -- An attribute-derived starting percentage: "PP*5" for a skill a book states
  -- as the P.P. attribute number times five. Consulted only when set, so `base`
  -- above keeps its meaning and stays the fallback; see migration 042.
  base_formula TEXT,
  per_level INTEGER NOT NULL DEFAULT 0,
  systems TEXT,                           -- JSON array of games; NULL means every game
  source TEXT NOT NULL DEFAULT 'seed',    -- seed | import
  source_book TEXT,
  note TEXT,                              -- "40%/30% climb/rappel", "counts as two skills"
  bonuses TEXT,                           -- JSON, the class `bonuses:` shape; see migration 023
  -- JSON array of per-level grants, summed up to the character's level.
  -- Hand to Hand tables are level-by-level and accumulative; see migration 025.
  level_bonuses TEXT
);

-- A skill's percentage where one GAME prints a different one (migration 061,
-- BOOK-INGEST-AUDIT.md F83). The catalog holds one `base` per skill, which was
-- true enough while every book in it was Palladium's own; Heroes Unlimited
-- prints its own figure for every skill and 48 of the 55 names it shares with
-- the catalog disagree.
--
-- A CLASS CAN ALREADY STATE AN ABSOLUTE for a skill it NAMES. What it cannot do
-- is state one for a skill the PLAYER picks: a choice group's `bonus:` adds to
-- whatever the picked row holds, and a quarter of what this book's classes
-- grant is choice groups. The divergence belongs to (skill, system) rather than
-- to any class, which is what the key here says.
--
-- Keyed on `name` and not `id`, because `skills.id` is AUTOINCREMENT and so is
-- insertion order - it differs per environment. ON UPDATE CASCADE so a catalog
-- rename carries the override with it rather than stranding it.
CREATE TABLE IF NOT EXISTS skill_system_bases (
  skill_name TEXT NOT NULL
    REFERENCES skills(name) ON DELETE CASCADE ON UPDATE CASCADE,
  system TEXT NOT NULL
    CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies')),
  base INTEGER,                           -- NULL = this game does not change it
  per_level INTEGER,                      -- NULL = same
  -- A W.P.'s own schedule in this game, REPLACING skills.level_bonuses (migration
  -- 075, BOOK-INGEST-AUDIT.md F102). A W.P. is base 0 / per_level 0, so this is
  -- the only column its override can use - which is why the CHECK below admits it.
  level_bonuses TEXT                      -- NULL = same
    CHECK (level_bonuses IS NULL OR json_valid(level_bonuses)),
  note TEXT,
  source_book TEXT,
  CHECK (base IS NOT NULL OR per_level IS NOT NULL OR level_bonuses IS NOT NULL),
  PRIMARY KEY (skill_name, system)
);

CREATE INDEX IF NOT EXISTS idx_skill_system_bases_system
  ON skill_system_bases(system);

-- Guarded on the TABLE this migration adds, and placed HERE rather than in the
-- seeding block below, which is where it used to sit.
--
-- IT NEVER FIRED THERE. That block runs BEFORE this CREATE, so on a database
-- built from this file in one pass the guard found no table and the migration
-- was never recorded - 64 files, 62 recorded, measured two independent ways on
-- 2026-09-16 (node:sqlite, and wrangler against a fresh --persist-to). That is
-- the failure 055-spell-tradition.sql's note further down describes, and the
-- opposite lie from an unguarded row: the migration then fails with
-- "table already exists" if anyone later runs it against such a database.
-- BOOK-INGEST-AUDIT F99.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '061-skill-system-bases.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master
               WHERE type = 'table' AND name = 'skill_system_bases');

-- 075 rebuilt the table to add `level_bonuses` and widen the CHECK, so it is
-- guarded on the column, and sits here for the same reason 061's line does.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '075-skill-system-bases-level-bonuses.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('skill_system_bases') WHERE name = 'level_bonuses');

CREATE TABLE IF NOT EXISTS spells (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  level INTEGER NOT NULL DEFAULT 0,
  ppe INTEGER NOT NULL DEFAULT 0,
  ppe_note TEXT,                          -- a variable cost's schedule in a few words.
                                          -- `ppe` holds the MINIMUM, which is what the
                                          -- sheet's use button spends; see migration 021.
  variant_note TEXT,                      -- what an OLDER book prints instead. The later
                                          -- book wins (RUE > Book of Magic > Palladium
                                          -- Fantasy); the losing number is kept, not
                                          -- discarded. NOT ppe_note: the wizard treats
                                          -- that column's presence as "this cost varies".
                                          -- See migration 033.
  source TEXT NOT NULL DEFAULT 'seed',
  source_book TEXT,
  system TEXT,                            -- rifts | palladium-fantasy | both; NULL = unrestricted
  -- Stat block. TEXT rather than numbers because book values are prose as often
  -- as figures: "100 feet per level of experience", "2D6 melee rounds".
  range TEXT,
  duration TEXT,
  damage TEXT,
  saving_throw TEXT,
  area_of_effect TEXT,
  casting_time TEXT,
  description TEXT,
  same_spell_as TEXT,                     -- this row is another book's RETELLING of
                                          -- the named row: the same spell, published by
                                          -- a second tradition at its own level and cost.
                                          -- Points retelling -> established, by `name`
                                          -- rather than id (ids are insertion order and
                                          -- differ per environment). Nothing reads it at
                                          -- runtime; it exists so the pair can be CHECKED
                                          -- for drift, which drift-check cannot do - both
                                          -- rows cite pages that agree with them.
                                          -- See migration 049, BOOK-INGEST-AUDIT F26.
  tradition TEXT,                         -- the family a spell belongs to: warlock,
                                          -- ocean, dolphin, spellsong, cloud, shaman.
                                          -- NULL is a general invocation. A class whose
                                          -- pick is a LEVEL RANGE reaches a tradition
                                          -- only if its magic block names it in
                                          -- spell_traditions_allowed; a named list is
                                          -- unaffected. A new spell import must set it.
                                          -- See migration 055, BOOK-INGEST-AUDIT F57.
  ppe_permanent TEXT                      -- P.P.E. burned out of the CASTER'S BASE, as a
                                          -- dice expression ("2", "2D6"). NULL for a
                                          -- spell that burns none. The number only: WHEN
                                          -- it is burned stays in the description. See
                                          -- migration 067, BOOK-INGEST-AUDIT F101.
);

CREATE INDEX IF NOT EXISTS idx_spells_same_spell_as ON spells(same_spell_as);

CREATE TABLE IF NOT EXISTS psionic_powers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  category TEXT,                          -- Healing | Physical | Sensitive | Super
  isp INTEGER NOT NULL DEFAULT 0,
  isp_note TEXT,                          -- a variable cost's schedule in a few words.
                                          -- `isp` holds the MINIMUM, which is what the
                                          -- sheet's use button spends; see migration 020.
  variant_note TEXT,                      -- what an OLDER book prints instead. The later
                                          -- book wins; the losing number is kept, not
                                          -- discarded. NOT isp_note: the wizard treats
                                          -- that column's presence as "this cost varies".
                                          -- See migration 033.
  source TEXT NOT NULL DEFAULT 'seed',
  source_book TEXT,
  system TEXT,                            -- rifts | palladium-fantasy | both; NULL = unrestricted
  -- Field names match spells on purpose, so the sheet renders both the same way.
  range TEXT,
  duration TEXT,
  saving_throw TEXT,
  description TEXT,
  -- minor | major | master. NULL = no restriction beyond the power's category,
  -- which is today's behaviour. Books state tier at the category level far more
  -- often than per power, so most rows legitimately have none. Nothing enforces
  -- this yet — that needs real imported data behind it first.
  min_tier TEXT
);

-- A psionic power's I.S.P. price where one GAME prints a different one
-- (migration 076, BOOK-INGEST-AUDIT.md F102). The sibling of
-- skill_system_bases above, for the same reasons: a second row per game would
-- split the one name every game prints, so the price belongs to (power, system).
-- `isp` and `isp_note` mean what they mean on psionic_powers - the minimum, and
-- the variable schedule in a few words - and NULL in either is "the catalog's
-- own". Keyed on the name, ON UPDATE CASCADE, as skill_system_bases is. A row
-- also offers the power to its game, whatever game the power is tagged for
-- (BOOK-INGEST-AUDIT.md F203), so one at the held price can still be needed.
CREATE TABLE IF NOT EXISTS psionic_system_costs (
  power_name TEXT NOT NULL
    REFERENCES psionic_powers(name) ON DELETE CASCADE ON UPDATE CASCADE,
  system TEXT NOT NULL
    CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies')),
  isp INTEGER,                            -- NULL = this game charges the catalog's price
  isp_note TEXT,                          -- NULL = same
  note TEXT,
  source_book TEXT,
  CHECK (isp IS NOT NULL OR isp_note IS NOT NULL),
  PRIMARY KEY (power_name, system)
);

CREATE INDEX IF NOT EXISTS idx_psionic_system_costs_system
  ON psionic_system_costs(system);

-- Guarded on the table, and placed after its CREATE, for the reason 061's line
-- gives (BOOK-INGEST-AUDIT F99).
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '076-psionic-system-costs.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master
               WHERE type = 'table' AND name = 'psionic_system_costs');

-- Super abilities: the fifth kind of power here, after spells, psionics, skills
-- and enchantments, and the one that has NEITHER a cost NOR a level. A Heroes
-- Unlimited super ability is a permanent trait the character simply has; what it
-- prints instead is a stat block describing the trait in use. See migration 057
-- for why it is not stored in `spells` or `psionic_powers`, and D3 in
-- apps/character-creator/docs/surveys/heroes-unlimited-core.md for the decision.
CREATE TABLE IF NOT EXISTS super_abilities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  tier TEXT,                              -- minor | major; NULL = the book does not say
  source TEXT NOT NULL DEFAULT 'seed',
  source_book TEXT,
  system TEXT,                            -- NULL = unrestricted, as everywhere else
  -- Field names match `spells` and `psionic_powers` on purpose, so the sheet
  -- renders all three the same way.
  range TEXT,
  duration TEXT,
  damage TEXT,
  saving_throw TEXT,
  description TEXT,
  variant_note TEXT                       -- what an EARLIER book prints instead
);

CREATE INDEX IF NOT EXISTS idx_super_abilities_tier ON super_abilities (tier);

-- Guarded on the TABLE this migration adds, and placed HERE rather than in the
-- seeding block below, for the reason 061's row above gives: that block runs
-- before this CREATE, so the guard never fired and a database built from this
-- file alone never recorded 057. BOOK-INGEST-AUDIT F99.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '057-super-abilities.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'super_abilities');

-- Nightbane Talents: the ninth catalog, and the only power here that costs
-- something to HAVE as well as something to USE. A Talent is bought once with a
-- permanent P.P.E. expenditure and then paid for again every activation, so
-- neither `spells` nor `psionic_powers` can hold it - each has one integer cost
-- column and a Talent stored in either loses a number. Migration 063, from
-- `BOOK-INGEST-AUDIT.md` F76, which has the full reading of the 25 Talents and
-- the three things it got wrong about them.
--
-- `ppe` is the activation MINIMUM and `ppe_note` the schedule in words, exactly
-- as on `spells` - only THREE of the 25 Talents are a clean acquire/activate
-- pair, so the note is the common case rather than the exception.
-- `form_required` is free text and not a flag because the book gives four
-- answers across 25 rows, one of them silence.
CREATE TABLE IF NOT EXISTS talents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  tier TEXT,                              -- common | elite; NULL = the book does not say
  acquire_ppe INTEGER NOT NULL DEFAULT 0, -- the permanent price, paid once, for life
  ppe INTEGER NOT NULL DEFAULT 0,         -- the activation MINIMUM; 0 = varies, see the
                                          -- note. Same meaning as `spells.ppe`
  ppe_note TEXT,                          -- the activation schedule in a few words.
                                          -- 22 of the 25 Talents need one
  min_character_level INTEGER,            -- NULL = no level gate. 10 of 25 have one
  form_required TEXT,                     -- morphus | facade | both; NULL = not stated
  prerequisite TEXT,                      -- another Talent, or a Morphus characteristic
  source TEXT NOT NULL DEFAULT 'seed',
  source_book TEXT,
  system TEXT,                            -- NULL = unrestricted, as everywhere else
  -- Field names match `spells`, `psionic_powers` and `super_abilities` on
  -- purpose, so the sheet renders all four the same way.
  range TEXT,
  duration TEXT,
  saving_throw TEXT,
  description TEXT,
  variant_note TEXT                       -- what a different book prints instead
);

CREATE INDEX IF NOT EXISTS idx_talents_tier ON talents (tier);

-- Guarded on the table 063 creates, and placed HERE, immediately after that
-- CREATE, rather than in the seeding block below.
--
-- THAT POSITION IS THE WHOLE POINT. A guard that runs before its own CREATE
-- finds nothing and never fires, so a database built from this file in one pass
-- never records the migration - the failure `055-spell-tradition.sql`'s note
-- further down describes, and the opposite lie from an unguarded row: the
-- migration then fails with "table already exists" if anyone later runs it.
-- Verified on a one-pass `node:sqlite` build of this file, 2026-09-15: with the
-- row here, 063 is recorded.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '063-talents.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'talents');

-- Martial Art Powers: Ninjas & Superspies' powers and Mystic China's, a catalog
-- of their own (ruling of 2026-12-20; not taken: `special_abilities` copies on
-- every class, or rows in `super_abilities`). Migration 097 says what each
-- column holds. `category` and `polarity` are free text with no CHECK, as
-- `talents.tier` is.
CREATE TABLE IF NOT EXISTS martial_art_powers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  category TEXT,                          -- invisibility | atemi | body_hardening | chi_mastery |
                                          -- techniques | special_kata | zenjoriki, and Mystic
                                          -- China's advanced_atemi | advanced_chi_mastery |
                                          -- demon_hunter_body_hardening | chi_kata
  polarity TEXT,                          -- automatic | positive | negative | either; NULL = not stated
  chi_cost INTEGER,                       -- NULL = no Chi cost printed
  chi_note TEXT,                          -- the cost in words when it is not one number
  form TEXT,                              -- NULL = any form; a kata printed inside one form names it
  alignment TEXT,                         -- a printed restriction; NULL = none
  min_level INTEGER,                      -- NULL = no level gate
  source TEXT NOT NULL DEFAULT 'seed',
  source_book TEXT,
  system TEXT,                            -- NULL = unrestricted, as everywhere else
  -- Field names match `talents` and `super_abilities` on purpose, so the sheet
  -- renders them the same way.
  range TEXT,
  duration TEXT,
  damage TEXT,
  saving_throw TEXT,
  description TEXT,
  variant_note TEXT                       -- what a different book prints instead
);

CREATE INDEX IF NOT EXISTS idx_martial_art_powers_category ON martial_art_powers (category);

-- Guarded on the table 097 creates, and placed directly after its CREATE for
-- the reason 063's line above gives.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '097-martial-art-powers.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'martial_art_powers');

-- Martial art forms: Ninjas & Superspies' and Mystic China's, a catalog of
-- their own (ruling of 2026-12-20; not taken: `skills` rows named
-- `Hand to Hand: <Form>`, whose names collide with ten Rifts-only skills and
-- which have no place for power picks). Migration 098 says what each column
-- holds. Keyed on (name, system): a form name may be printed by more than one
-- game.
CREATE TABLE IF NOT EXISTS martial_art_forms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  system TEXT,
  exclusive INTEGER NOT NULL DEFAULT 0 CHECK (exclusive IN (0, 1)),
  years INTEGER,                          -- as a primary form
  secondary_years INTEGER,                -- NULL = not offered as a secondary form
  -- JSON, the skills.level_bonuses shape; `attacks_base` is the TOTAL at level 1
  level_bonuses TEXT CHECK (level_bonuses IS NULL OR json_valid(level_bonuses)),
  -- JSON, the class `bonuses` shape, applied once: pools.chi, pools.sdc, chi_multiplier
  bonuses TEXT CHECK (bonuses IS NULL OR json_valid(bonuses)),
  -- JSON array of martial_art_powers.category values
  power_categories TEXT CHECK (power_categories IS NULL OR json_valid(power_categories)),
  -- JSON object, level -> count: {"1": 2, "4": 1}
  power_picks TEXT CHECK (power_picks IS NULL OR json_valid(power_picks)),
  -- JSON, on UNMODIFIED attributes
  requirements TEXT CHECK (requirements IS NULL OR json_valid(requirements)),
  skills_included TEXT,
  source TEXT NOT NULL DEFAULT 'seed',
  source_book TEXT,
  description TEXT,
  variant_note TEXT,                      -- what a different book prints instead
  UNIQUE (name, system)
);

-- Guarded on the table 098 creates, and placed directly after its CREATE for
-- the reason 063's line above gives.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '098-martial-art-forms.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'martial_art_forms');

-- Bio-E enhancements: Splicers' points-buy catalog (printed 77-107), a table of
-- its own because `talents` prices in P.P.E. and `gear` in credits (ruling of
-- 2026-12-20; not taken: rows in either). Migration 101 says what each column
-- holds. Keyed on `slug`, which `requires` and `replaces` name.
CREATE TABLE IF NOT EXISTS bio_e_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE CHECK (slug <> ''),
  name TEXT NOT NULL,
  grp TEXT NOT NULL CHECK (grp IN ('sensory', 'defense', 'anatomical', 'limb', 'legs', 'flight',
    'tail', 'melee', 'ranged', 'light-cell', 'ranged-upgrade')),
  cost INTEGER NOT NULL,                  -- Bio-E for the first purchase
  step_cost INTEGER,                      -- Bio-E per further step; NULL = bought once
  cap INTEGER,                            -- most steps or instances; NULL = no cap printed
  unit TEXT,                              -- what one purchase buys, in the book's words
  -- JSON array: host-armor | living-body-armor | wing-pack | war-mount |
  -- gorehound | biotic-body | proto-host-armor; NULL = not stated
  constructs TEXT CHECK (constructs IS NULL OR json_valid(constructs)),
  -- JSON {"only":[...]} or {"except":[...]}; NULL = no metabolism gate
  metabolisms TEXT CHECK (metabolisms IS NULL OR json_valid(metabolisms)),
  -- JSON array of slugs bought first
  requires TEXT CHECK (requires IS NULL OR json_valid(requires)),
  replaces TEXT,                          -- one slug this grows out of and replaces
  damage TEXT,
  -- JSON, the class `bonuses` shape plus `mdc_by_location`
  effects TEXT CHECK (effects IS NULL OR json_valid(effects)),
  description TEXT,
  source_book TEXT,
  page INTEGER
);

CREATE INDEX IF NOT EXISTS idx_bio_e_items_grp ON bio_e_items (grp);

-- Guarded on the table 101 creates, and placed directly after its CREATE for
-- the reason 063's line above gives.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '101-bio-e-items.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'bio_e_items');

-- Named skill programs: Ninjas & Superspies', Splicers' and Beyond the
-- Supernatural's, one shared catalog (ruling of 2026-12-20; not taken:
-- `skills.mos` copies per class). Migration 103 says what each column holds.
-- Keyed on (name, system): the games print programs of the same name.
CREATE TABLE IF NOT EXISTS named_skill_programs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  system TEXT,
  kind TEXT,                              -- the book's division: N&S gizmoteer, medical, ...
  -- JSON array: [{"name", "bonus": int|null, "choose_group": int|null}]
  skills TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(skills)),
  -- JSON array: [{"group", "count"}]; NULL = nothing to choose
  choose TEXT CHECK (choose IS NULL OR json_valid(choose)),
  note TEXT,
  source TEXT NOT NULL DEFAULT 'seed',
  source_book TEXT,
  description TEXT,
  UNIQUE (name, system)
);

-- Guarded on the table 103 creates, and placed directly after its CREATE for
-- the reason 063's line above gives.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '103-named-skill-programs.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'named_skill_programs');

-- The Morphus tables: the tenth catalog, one row per ENTRY of the 19 percentile
-- tables Nightbane prints on 91-106 (154 entries), plus one `intro` row per
-- table for its preamble. Migration 068, from D5 of
-- apps/character-creator/docs/surveys/nightbane-core.md, which has the reading
-- of the tables; the migration has the reasons for each column.
--
-- `key` exists because `catalog-fields.js` keys a catalog on ONE column and an
-- entry is identified by three. The CHECK keeps it equal to what it is built
-- from, so a rename in the editor cannot leave it stale. `bonuses` is a class
-- `bonuses` block through the same validateBonuses; `routes` and `sub_choices`
-- are JSON lists; Horror Factor is two columns because three entries SET it,
-- and the added one is TEXT because 73 entries add a roll rather than a number.
CREATE TABLE IF NOT EXISTS morphus_characteristics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,               -- '<table_name>: <name>'
  table_name TEXT NOT NULL,               -- one of the printed tables; no CHECK,
                                          -- a later book may print another
  roll_low INTEGER NOT NULL,              -- 1-100, with 00 as 100; intro rows 0
  roll_high INTEGER NOT NULL,             -- 1-100; intro rows 0
  name TEXT NOT NULL,                     -- an intro row's is the printed heading
  kind TEXT NOT NULL,                     -- effect | route | combination | intro
  routes TEXT,                            -- JSON [{"table": name, "count": n}]; a
                                          -- table may be one the book never prints
  route_rule TEXT,
  bonuses TEXT,                           -- JSON, a class `bonuses` block
  horror_factor TEXT,                     -- ADDED: a number or dice ("1d4+1"),
                                          -- rolled once when the Morphus is made
  horror_factor_set INTEGER,              -- SETS it instead
  sub_choices TEXT,                       -- JSON list of strings
  description TEXT,
  note TEXT,
  source TEXT NOT NULL DEFAULT 'seed',
  source_book TEXT,
  system TEXT,                            -- NULL = unrestricted, as everywhere else
  UNIQUE (table_name, roll_low, name),
  CHECK (key = table_name || ': ' || name)
);

-- Beside its CREATE, for the reason 063's row above gives: a guard that runs
-- before its own table never fires on a one-pass build. Verified on a one-pass
-- `node:sqlite` build of this file, 2026-09-16: with the row here, 068 is
-- recorded.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '068-morphus-characteristics.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'morphus_characteristics');

-- The named people the books stat, one row each: a catalog a G.M. copies into
-- a campaign as a kind = 'npc' character (campaigns/:id/npcs/from-notable).
-- The book's FIXED numbers for one person, structured where a sheet reads them
-- (attributes, pools, combat, skills as JSON) and prose where the book writes
-- prose. Migration 072, which explains the filing rule and every choice.
CREATE TABLE IF NOT EXISTS notable_npcs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,                   -- what the book calls them: "Power Master"
  real_name TEXT,
  title TEXT,                           -- "Mayor", "Prime Minister of Free Quebec"
  system TEXT CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies', 'both')),
  race TEXT,
  occ TEXT,                             -- as printed: "24th level Lord Magus"
  level INTEGER,
  alignment TEXT,
  age TEXT,
  height TEXT,
  weight TEXT,
  attributes TEXT,                      -- JSON { IQ, ME, MA, PS, PP, PE, PB, Spd }
  hp INTEGER,
  sdc INTEGER,
  mdc INTEGER,
  ppe INTEGER,
  isp INTEGER,
  ar INTEGER,
  horror_factor INTEGER,
  combat TEXT,                          -- JSON, the sheet's combat keys: attacks, strike, ...
  bonuses_note TEXT,                    -- what the combat block cannot hold
  skills TEXT,                          -- JSON [{ name, pct }]
  skills_note TEXT,
  natural_abilities TEXT,
  magic TEXT,                           -- prose, by decision - not catalog links
  psionics TEXT,
  super_powers TEXT,
  cybernetics TEXT,
  weapons_and_equipment TEXT,
  money TEXT,
  disposition TEXT,
  allies TEXT,
  enemies TEXT,
  description TEXT,                     -- a short cited paraphrase, never the book's prose
  source_book TEXT
);

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '072-notable-npcs.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'notable_npcs');

-- A stat block's attacks, for any owner: 'notable_npc' now, 'creature' when
-- the bestiary lands. No foreign key, gear.vehicle_slug's reason. Migration 073.
CREATE TABLE IF NOT EXISTS stat_attacks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_kind TEXT NOT NULL,
  owner_slug TEXT NOT NULL,
  name TEXT NOT NULL,
  damage TEXT,
  is_mega_damage INTEGER NOT NULL DEFAULT 0,
  range TEXT,
  note TEXT,
  sort INTEGER NOT NULL DEFAULT 0,
  UNIQUE (owner_kind, owner_slug, name)
);
CREATE INDEX IF NOT EXISTS idx_stat_attacks_owner ON stat_attacks (owner_kind, owner_slug);

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '073-stat-attacks.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'stat_attacks');

-- The species the books stat, as formulas a campaign copy ROLLS (Phase 3 of the
-- NPC / bestiary work). One grammar for every formula - js/creature-roll.js -
-- so a formula is rollable or refused, never guessed. Migration 074.
CREATE TABLE IF NOT EXISTS creatures (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT,                        -- free text: animal, monster, demon, faerie...
  system TEXT CHECK (system IN ('rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'beyond-the-supernatural', 'ninjas-and-superspies', 'both')),
  playable INTEGER NOT NULL DEFAULT 0,  -- the book offers it as an optional player race
  alignment TEXT,
  attributes TEXT,                      -- JSON: sheet key -> formula, or "N/A"
  hp TEXT,                              -- formulas, e.g. "PE+20", "PEx10", "1D4x100"
  sdc TEXT,
  mdc TEXT,
  ppe TEXT,
  isp TEXT,
  pools_note TEXT,                      -- printed wording a formula simplified
  ar INTEGER,
  horror_factor INTEGER,
  combat TEXT,                          -- JSON: the sheet's combat keys, fixed numbers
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
  occ_note TEXT,                        -- the optional O.C.C.s the book allows
  description TEXT,                     -- a short cited paraphrase, never the book's prose
  source_book TEXT
);

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '074-creatures.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'creatures');

-- A creature's S.D.C. and M.D.C. BY LOCATION, one row per named part (migration
-- 095): Dead Reign's zombies and Splicers' War Mounts print hands, arms, legs,
-- head and main body separately. Modelled on vehicle_locations, but `sdc` and
-- `mdc` are formula TEXT because a species prints dice. `creatures.sdc` / `.mdc`
-- stay the whole-body figure.
CREATE TABLE IF NOT EXISTS creature_locations (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  creature_slug TEXT NOT NULL REFERENCES creatures(slug) ON DELETE CASCADE,
  location      TEXT NOT NULL,          -- "Main Body", "Head", "Arms (2)"
  sdc           TEXT,                   -- a formula or a number, as printed
  mdc           TEXT,
  note          TEXT,                   -- printed wording a formula cannot hold
  ordinal       INTEGER,                -- printed order
  UNIQUE (creature_slug, location)
);

-- ═══════════════════════════════════════════════════════════════════
-- Migration seeding. The CREATEs above already contain the columns that
-- db/migrations/*.sql add, so a database built from this file is current
-- the moment it exists and should say so.
--
-- But on an EXISTING database every CREATE above is skipped, so this file
-- alone cannot bring old tables up to date — that is what the migrations
-- are for. An unconditional insert here would therefore mark an old,
-- un-migrated database as migrated, which is precisely the lie this table
-- exists to prevent.
--
-- So each row is guarded by the schema feature its migration adds. The
-- record is derived from what the database actually looks like, never
-- assumed. Add a guarded line here whenever you add a migration.
-- ═══════════════════════════════════════════════════════════════════
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '001-character-detail.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('characters') WHERE name = 'bio');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '002-catalog-provenance.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('skills') WHERE name = 'note');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '003-class-soft-delete.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('imported_classes') WHERE name = 'deleted_at');

-- ═══════════════════════════════════════════════════════════════════
-- Resumable catalog imports. A spell chapter is hundreds of entries across
-- many pages, so extracted rows are staged here rather than living in a
-- browser tab. Catalog-agnostic on purpose — psionics and gear reuse them.
-- ═══════════════════════════════════════════════════════════════════
-- A rename needs both halves checked. The CREATE above makes an empty `gear`
-- on a database that still has a populated `items`, so "gear exists" alone
-- would record this migration on a database that has not actually had it.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '004-items-to-gear.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'gear')
  AND NOT EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'items');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '005-spell-detail.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('spells') WHERE name = 'saving_throw');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '041-drop-import-staging.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'imported_classes')
  AND NOT EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'import_staged');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '042-skill-base-formula.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('skills') WHERE name = 'base_formula');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '006-import-sessions.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'imported_classes')
  AND NOT EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'import_staged');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '007-psionic-detail.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('psionic_powers') WHERE name = 'min_tier');

-- Both halves again: 008 adds columns AND drops `stats`, so a database that has
-- the new columns but still has the blob has not finished the migration.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '008-gear-detail.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('gear') WHERE name = 'ar')
  AND NOT EXISTS (SELECT 1 FROM pragma_table_info('gear') WHERE name = 'stats');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '009-pending-skill-picks.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'pending_skill_picks');

-- ═══════════════════════════════════════════════════════════════════
-- Forwarding pointers for retired catalog keys. A merge deletes one of two
-- rows and repoints the characters that held it, but class markdown cites
-- gear by slug and skills by name, and a merge never rewrites markdown. This
-- remembers where the key went so those citations still resolve.
-- ═══════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS catalog_redirects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  catalog TEXT NOT NULL,                          -- skills | spells | psionics | gear
  from_key TEXT NOT NULL COLLATE NOCASE,          -- the retired slug or name
  to_id INTEGER NOT NULL,                         -- row in that catalog's table
  reason TEXT NOT NULL DEFAULT 'merge',           -- merge | rename
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (catalog, from_key)
);
CREATE INDEX IF NOT EXISTS idx_catalog_redirects_target ON catalog_redirects (catalog, to_id);

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '010-catalog-redirects.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'catalog_redirects');

-- Guarded on the column the migration adds, on BOTH tables, because 044 alters
-- both and a database with one of them is not migrated.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '044-inventory-gear-slug.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('character_items') WHERE name = 'gear_slug')
  AND EXISTS (SELECT 1 FROM pragma_table_info('campaign_items') WHERE name = 'gear_slug');

-- 045 only MOVES the CHECK, so its guard has to read the constraint itself -
-- pragma_table_info cannot see a CHECK, and no column appears or disappears.
-- sqlite_master's stored CREATE text is the only place it shows. True after 046
-- as well, which is right: a fresh database built from this file has both.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '045-inventory-check-on-slug.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'character_items'
                AND sql LIKE '%CHECK (gear_slug IS NOT NULL%')
  AND EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'campaign_items'
                AND sql LIKE '%CHECK (gear_slug IS NOT NULL%');

-- 046 DROPS `item_id` from both tables, so its guard checks BOTH HALVES the way
-- 004's rename does: the new column present AND the old one gone. Testing only
-- for the absence would mark a database that never had the column as migrated,
-- and testing only for the presence would mark 044 as 045.
-- 047 adds a constraint rather than a column, and `notnull` is the one schema
-- feature pragma_table_info DOES expose - so unlike 045's guard this needs no
-- sqlite_master text match.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '047-gear-slug-not-null.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('gear')
               WHERE name = 'slug' AND "notnull" = 1);

-- 093 adds a CHECK, which pragma_table_info cannot see, so its guard reads the
-- constraint's own text out of sqlite_master the way 045's does. After gear's
-- CREATE, so a database built from this file in one pass records it.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '093-gear-slug-check.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'gear'
                AND instr(sql, 'CHECK (slug <> '''')') > 0);

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '096-gear-metal.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('gear') WHERE name = 'metal');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '046-drop-inventory-item-id.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('character_items') WHERE name = 'gear_slug')
  AND NOT EXISTS (SELECT 1 FROM pragma_table_info('character_items') WHERE name = 'item_id')
  AND EXISTS (SELECT 1 FROM pragma_table_info('campaign_items') WHERE name = 'gear_slug')
  AND NOT EXISTS (SELECT 1 FROM pragma_table_info('campaign_items') WHERE name = 'item_id');

-- ═══════════════════════════════════════════════════════════════════
-- Play mode's event log. Commentary, not a ledger: the character row stays
-- the source of truth and nothing replays events to derive state. Buys undo
-- (payload carries from/to), a who-did-what trail, and the session recap.
-- ═══════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS play_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  actor_email TEXT NOT NULL,
  kind TEXT NOT NULL,                   -- damage | pool | power | ammo | roll | recap
  payload TEXT NOT NULL,                -- JSON: note, and changes {from, to} for undo
  undone_at TEXT,                       -- NULL = stands
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_play_events_character ON play_events (character_id, id);

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '020-psionic-isp-note.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('psionic_powers') WHERE name = 'isp_note');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '021-spell-ppe-note.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('spells') WHERE name = 'ppe_note');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '022-play-events.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'play_events');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '023-skill-bonuses.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('skills') WHERE name = 'bonuses');

-- ═══════════════════════════════════════════════════════════════════
-- Bookkeeping for apps/character-creator/db/*.sql, which change ROWS
-- rather than schema and are therefore NOT migrations. One row per RUN
-- rather than per file: those scripts guard every statement, so one is
-- safe to run twice and safe to run early, and an applied-once flag
-- would record a deliberate no-op run as done. See migration 024.
-- ═══════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS data_script_runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT NOT NULL,               -- basename only, e.g. 'fix-juicer.sql'
  note TEXT,                            -- NULL = an ordinary observed run
  run_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_data_script_runs_file ON data_script_runs (filename, run_at);

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '024-data-script-runs.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'data_script_runs');

-- ═══════════════════════════════════════════════════════════════════
-- A suggested duplicate pair that a human looked at and judged DISTINCT.
--
-- `findDuplicates` proposes; this is where the answer goes when the answer is
-- no. A confirmed duplicate needs no row here - the merge deletes the losing
-- row, so the pair cannot be suggested again - which is why there is no verdict
-- column and no 'duplicate' value. See BOOK-INGEST-AUDIT.md F33 and migration
-- 050 for why the keys are sorted, why they are keys rather than ids, and why
-- there is no foreign key.
-- ═══════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS catalog_pair_dismissals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  catalog TEXT NOT NULL,                     -- skills | spells | psionics | gear
  key_a TEXT NOT NULL COLLATE NOCASE,        -- the pair's two unique keys, sorted,
  key_b TEXT NOT NULL COLLATE NOCASE,        -- so one pair has exactly one identity
  note TEXT,                                 -- why they are distinct, in a human's words
  dismissed_by TEXT NOT NULL,
  dismissed_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (catalog, key_a, key_b)
);
CREATE INDEX IF NOT EXISTS idx_catalog_pair_dismissals_catalog
  ON catalog_pair_dismissals (catalog);

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '050-catalog-pair-dismissals.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'catalog_pair_dismissals');

-- ═══════════════════════════════════════════════════════════════════
-- An in-progress character build. Its own table rather than a `draft` status
-- on `characters`: a half-built character has no name, no campaign and
-- possibly no attributes, and putting one in `characters` would make every
-- list, the dashboard, the audit and the validator filter it out forever to
-- serve a state that lasts minutes. UNIQUE(owner_email) is what enforces one
-- draft at a time — saving is an upsert.
-- ═══════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS character_drafts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_email TEXT NOT NULL UNIQUE,
  system TEXT,
  class_id TEXT,
  class_name TEXT,
  char_name TEXT,
  step INTEGER NOT NULL DEFAULT 0,
  state TEXT NOT NULL,                            -- JSON: the wizard's build state
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '011-character-drafts.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'character_drafts');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '014-character-occ.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('characters') WHERE name = 'occ_class_id');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '015-character-psychic-tier.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('characters') WHERE name = 'psychic_tier');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '016-character-attribute-bonuses.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('characters') WHERE name = 'attribute_bonuses');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '017-pick-kind.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('pending_skill_picks') WHERE name = 'kind');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '018-character-abilities.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('characters') WHERE name = 'abilities');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '019-character-rolled-bonuses.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('characters') WHERE name = 'rolled_bonuses');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '013-character-variant.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('characters') WHERE name = 'class_variant');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '012-catalog-system.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('spells') WHERE name = 'system')
  AND EXISTS (SELECT 1 FROM pragma_table_info('psionic_powers') WHERE name = 'system');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '025-skill-level-bonuses.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('skills') WHERE name = 'level_bonuses');

-- Both halves: 026 adds the search index AND the two campaign-owned tables, so
-- a database with the tables but no index has not finished the migration.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '026-campaign-notes.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'campaign_items')
  AND EXISTS (SELECT 1 FROM sqlite_master WHERE name = 'journal_fts');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '027-npc-dossiers.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'npcs');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '028-pending-power-picks.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'pending_power_picks');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '029-power-pick-categories.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('pending_power_picks') WHERE name = 'categories');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '030-power-pick-slots.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('pending_power_picks') WHERE name = 'slot');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '031-character-mos.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('characters') WHERE name = 'mos');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '032-gear-cost-note.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('gear') WHERE name = 'cost_note');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '033-variant-note.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('spells') WHERE name = 'variant_note');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '034-gear-sdc.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('gear') WHERE name = 'sdc');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '035-enchantments.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('character_items') WHERE name = 'enchantments');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '083-character-item-ammo.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('character_items') WHERE name = 'ammo_current');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '036-enchantments-charm.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master
               WHERE type = 'table' AND name = 'enchantments' AND sql LIKE '%charm%');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '037-campaign-open.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('campaigns') WHERE name = 'open');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '038-claude-usage.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'claude_usage');

-- 077 beside 038, on the column it adds. claude_usage's CREATE is near the top
-- of this file, so this block runs after it.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '077-claude-usage-cache-tokens.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('claude_usage') WHERE name = 'cache_read_tokens');

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '043-character-grants.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'character_grants');

-- Guarded on the table the migration creates, never unconditionally: on an
-- existing database every CREATE above is skipped, and an unguarded row would
-- mark an un-migrated database as migrated.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '048-vehicles.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'vehicles');

-- Guarded on the COLUMN rather than a table, 049 adding one to `spells`. Same
-- rule as every line above it: an unguarded row would mark an un-migrated
-- database as migrated.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '049-spell-same-spell-as.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('spells') WHERE name = 'same_spell_as');

-- 055 adds a column to `spells` as 049 does, so its row lives here, AFTER the
-- `spells` CREATE, for the same reason. It first sat beside 054's in the block
-- above, where on a single pass `spells` does not exist yet: the guard found no
-- column and a database built from this file alone never recorded 055 - the
-- opposite lie from an unguarded row, and one that makes the migration fail
-- with "duplicate column name" if anyone then runs it.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '055-spell-tradition.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('spells') WHERE name = 'tradition')
  AND EXISTS (SELECT 1 FROM pragma_table_info('pending_power_picks') WHERE name = 'spell_traditions');

-- 067 (BOOK-INGEST-AUDIT F101). After the spells CREATE, like every guard above.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '067-spell-ppe-permanent.sql'
WHERE EXISTS (SELECT 1 FROM pragma_table_info('spells') WHERE name = 'ppe_permanent');

-- 085 drops the ten tables that moved to DB_MARVEL and DB_TOOLS. This file
-- never creates them, so a database built from it is already past 085; the
-- guard is that none of the ten exists.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '085-drop-moved-group-tables.sql'
WHERE NOT EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name IN ('ff_brands', 'ff_filaments', 'ff_config', 'ff_history', 'ff_presets', 'ff_custom_filaments', 'media_items', 'media_shares', 'msh_power_text', 'msh_heroes'));

-- 094 widens a CHECK on ten tables, which pragma_table_info cannot see, so like
-- 058-060 its guard reads sqlite_master.sql. It needs ALL TEN tables to carry
-- ALL FOUR new values: one table or one value short is a half-migrated database.
-- At the foot of this file, after the last of the ten CREATEs (creatures), so a
-- database built from this file in one pass records it.
INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '094-system-check-four-new-games.sql'
WHERE EXISTS (SELECT count(*) FROM sqlite_master
               WHERE type = 'table'
                 AND name IN ('campaigns', 'npc_library', 'cities', 'city_themes', 'skill_system_bases',
                              'psionic_system_costs', 'gear', 'vehicles', 'notable_npcs', 'creatures')
                 AND instr(sql, '''dead-reign''') > 0
                 AND instr(sql, '''splicers''') > 0
                 AND instr(sql, '''beyond-the-supernatural''') > 0
                 AND instr(sql, '''ninjas-and-superspies''') > 0
              HAVING count(*) = 10);

INSERT OR IGNORE INTO schema_migrations (filename)
SELECT '095-creature-locations.sql'
WHERE EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'creature_locations');
