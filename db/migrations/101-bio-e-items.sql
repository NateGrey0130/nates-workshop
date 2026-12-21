-- bio_e_items: Splicers' Bio-E enhancement catalog, the points-buy that had no
-- table. Splicers printed 77-107 prices 135 enhancements in Bio-E across 11
-- groups, each with a base cost, often a step cost and a cap, the constructs
-- that may buy it, metabolism gates, prerequisites and growth chains. The
-- nearest tables do not fit: `talents` prices in P.P.E., `gear` in credits.
--
-- Ruling of 2026-12-20, taken on the recommendation, names as written there
-- (the data plan fills them). Not taken: rows in `gear` or `talents`.
--
--   slug         the portable key; `requires` and `replaces` name slugs
--   grp          the book's group: sensory, defense, anatomical, limb, legs,
--                flight, tail, melee, ranged, light-cell, ranged-upgrade.
--                CHECKed, so a typo is refused rather than stored.
--   cost         the Bio-E the first purchase costs
--   step_cost    the Bio-E each further step costs; NULL = bought once
--   cap          the most steps (or instances) the book allows; NULL = none
--   unit         what one purchase buys, in the book's words: "per pair",
--                "per 10 M.D.C.", "per +1 to strike"
--   constructs   JSON array of who may buy it: host-armor, living-body-armor,
--                wing-pack, war-mount, gorehound, biotic-body,
--                proto-host-armor. NULL = not stated
--   metabolisms  JSON {"only":[...]} or {"except":[...]}; NULL = no gate
--   requires     JSON array of slugs that must be bought first
--   replaces     ONE slug this enhancement grows out of and replaces
--   damage       as printed, "2D6 M.D."
--   effects      JSON, the class `bonuses` shape plus `mdc_by_location`
--   page         the printed page
--
-- JSON columns are CHECKed json_valid, as martial_art_forms' are (098).
-- Nothing writes or reads rows yet: the data plan fills it and no builder
-- offers it. The catalog editor and the wizard's boot SELECT reach it.
--
-- THE FILE NUMBER IS A PLACEHOLDER, claimed at merge (CLAUDE.md -> Naming).
CREATE TABLE IF NOT EXISTS bio_e_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE CHECK (slug <> ''),
  name TEXT NOT NULL,
  grp TEXT NOT NULL CHECK (grp IN ('sensory', 'defense', 'anatomical', 'limb', 'legs', 'flight',
    'tail', 'melee', 'ranged', 'light-cell', 'ranged-upgrade')),
  cost INTEGER NOT NULL,
  step_cost INTEGER,
  cap INTEGER,
  unit TEXT,
  constructs TEXT CHECK (constructs IS NULL OR json_valid(constructs)),
  metabolisms TEXT CHECK (metabolisms IS NULL OR json_valid(metabolisms)),
  requires TEXT CHECK (requires IS NULL OR json_valid(requires)),
  replaces TEXT,
  damage TEXT,
  effects TEXT CHECK (effects IS NULL OR json_valid(effects)),
  description TEXT,
  source_book TEXT,
  page INTEGER
);

CREATE INDEX IF NOT EXISTS idx_bio_e_items_grp ON bio_e_items (grp);

INSERT OR IGNORE INTO schema_migrations (filename) VALUES ('101-bio-e-items.sql');
