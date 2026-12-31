-- 106: two indexes no query needed are gone.
--
-- idx_ff_filaments_brand (039): nothing searches ff_filaments by brand_id. The
-- catalog endpoint reads the whole table and the page groups it, so the index
-- only cost a write for each row of an OFD refresh.
--
-- idx_media_items_user: the primary key of media_items is
-- (user_email, item_id), and its own index already starts with user_email.
--
-- No table, column or row changes. CREATE INDEX puts either one back.
DROP INDEX IF EXISTS idx_ff_filaments_brand;
DROP INDEX IF EXISTS idx_media_items_user;

INSERT OR IGNORE INTO schema_migrations (filename) VALUES ('106-drop-two-unused-indexes.sql');
