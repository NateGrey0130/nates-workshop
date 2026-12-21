-- characters: a Chi pool, its polarity, and the martial art forms studied.
--
-- Ninjas & Superspies' Chi is a third pool beside P.P.E. and I.S.P., and it
-- converts to neither (N&S p16, p166). A character also studies one or two
-- martial art forms, a Primary and a Secondary (N&S p47), and nothing recorded
-- which (survey ninjas-and-superspies.md; the forms catalog is migration 098).
--
-- Ruling of 2026-12-20, taken on the recommendation: columns beside the other
-- pools. Not taken: Chi inside the `bio` or `combat` JSON, because the sheet's
-- pool cards read columns.
--
--   chi_max, chi_current  the pool, as ppe_max/ppe_current are. NULL = none.
--   chi_polarity          'positive' or 'negative' (Chi turns negative, N&S
--                         p166); NULL = no Chi, or not yet known.
--   martial_arts          JSON array, `[]` for a character with no form:
--                         [{ "name", "role": "primary"|"secondary",
--                            "form_level": null|int }]. `name` is a
--                         `martial_art_forms.name`; `form_level` NULL means the
--                         form advances with the character's own level.
--
-- Nothing rolls or displays Chi yet: that is later rows of the same plan.

ALTER TABLE characters ADD COLUMN chi_max INTEGER;
ALTER TABLE characters ADD COLUMN chi_current INTEGER;
ALTER TABLE characters ADD COLUMN chi_polarity TEXT CHECK (chi_polarity IS NULL OR chi_polarity IN ('positive', 'negative'));
ALTER TABLE characters ADD COLUMN martial_arts TEXT NOT NULL DEFAULT '[]';

INSERT OR IGNORE INTO schema_migrations (filename) VALUES ('099-character-chi-and-forms.sql');
