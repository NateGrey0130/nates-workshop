-- Whether a piece of gear is made of metal, so the Splicers picker can hold it
-- back.
--
-- In Splicers the Nanobot Plague attacks metal, and the book (pp.9-12) forbids
-- metal gear to every O.C.C. but the Technojacker. Its robot weapons
-- (pp.63-64) are the metal rows a Splicers character must not be handed.
-- `gear` had no material at all, so nothing could tell a bone blade from a
-- rail gun short of reading the description.
--
-- A flag rather than a free-text material, because the one rule that reads it
-- asks one yes-or-no question (does the plague apply?), and a material string
-- would have to be parsed back into that answer. 1 = metal, the plague
-- applies; 0 = not metal, or never asked. Other systems' gear keeps the
-- default 0 and is not back-filled: nothing outside Splicers reads the flag.
-- Decided 2026-12-20 (sys-03 row 6).

ALTER TABLE gear ADD COLUMN metal INTEGER NOT NULL DEFAULT 0;

INSERT OR IGNORE INTO schema_migrations (filename) VALUES ('096-gear-metal.sql');
