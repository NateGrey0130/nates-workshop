-- 105: an index on each child column that had none, and one unused index gone.
--
-- Deleting a hero or a statted sheet makes SQLite look up the rows that point
-- at it, for the CASCADE or the SET NULL. These four columns had no index that
-- starts with them, so each lookup read the whole child table.
-- idx_msh_campaign_heroes_one_open does start with hero_id, but it is partial
-- (campaign_open = 1), so it cannot answer for every link.
--
-- idx_msh_campaigns_gm is dropped: every query on gm_email also fixes the id,
-- or has it under an OR with `open`, so no plan chose it.
-- idx_msh_npcs_campaign stays. The unique index on (campaign_id, name) starts
-- with the same column, but SQLite picks this one for the People list, the
-- count, the portrait keys and a campaign's delete.
CREATE INDEX IF NOT EXISTS idx_msh_campaign_heroes_hero ON msh_campaign_heroes (hero_id);
CREATE INDEX IF NOT EXISTS idx_msh_hero_events_hero ON msh_hero_events (hero_id);
CREATE INDEX IF NOT EXISTS idx_msh_journal_hero ON msh_journal_entries (hero_id);
CREATE INDEX IF NOT EXISTS idx_msh_npcs_sheet ON msh_npcs (sheet_id);

DROP INDEX IF EXISTS idx_msh_campaigns_gm;

INSERT OR IGNORE INTO schema_migrations (filename) VALUES ('105-msh-child-indexes.sql');
