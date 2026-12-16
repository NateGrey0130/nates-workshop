-- Siege on Tolkeen 5: two unique magic items, Yuko the True Samurai Rune Sword (p.76) and the Magical Necklace of Protection (p.89)
-- 2 gear rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~551-siege-on-tolkeen-5-magic-items.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.

INSERT OR IGNORE INTO gear (slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, description, source_book, vehicle_slug) VALUES
  ('yuko-true-samurai-rune-sword', 'Yuko, the True Samurai Rune Sword', 'rifts', 'magic', NULL, NULL, 'Not for sale; the book calls it priceless and says samurai, swordsmen and collectors would pay upwards of 100 million credits.', '1D6x10 S.D.C. to mortal foes; 1D6x10 M.D. to creatures of magic, demons and the supernatural', 1, 'Melee', NULL, NULL, NULL, NULL, 1700, 'Lady White''s silver katana, a pre-Rifts Japanese blade some 900 years old, salvaged from a Chicago museum and taken by her from a dead Juicer. An intelligent rune weapon, probably a demon slayer: it is named Yuko, has an I.Q. of 10 and is Unprincipled, and bonds with its bearer the way it would with a true Samurai. It came to her before she turned evil, will not break the bond, and works to rouse her conscience and curb her killing. 1700 M.D.C., regenerating 20 M.D.C. per hour, so all but indestructible. Its owner is +1 on all saving throws. She will not part with it willingly and would hunt down anyone who stole it.', 'Rifts Coalition Wars: Siege on Tolkeen 5 - Shadows of Evil p.76', NULL),
  ('magical-necklace-of-protection', 'Magical Necklace of Protection', 'rifts', 'magic', NULL, NULL, NULL, NULL, 0, 'self', 'Body field six activations per 24 hours; two flight gems and two swim gems, each once per 24 hours; one poison gem', NULL, NULL, NULL, 120, 'The Seeker''s gem necklace, of unknown origin but suggesting Splugorth make; a gem glows while its magic is active, and several powers can run at once. (1) Protective body field of 120 M.D.C., lasting four hours or until depleted, six times per 24 hours. (2) Fly at up to 60 mph (96 km) with a 10,000 foot (3048 m) ceiling, 4 hours per activation; two gems, each once per 24 hours, for eight hours of flight a day. (3) Swim like a fish at up to 60 mph (96 km) underwater, half that on the surface, to a depth of 1000 feet (305 m), breathing water meanwhile; 4 hours per activation, two gems each once per 24 hours. (4) Impervious to poison and drugs for two hours, plus +2 to save vs disease and magic potions; one gem, its uses per day not printed.', 'Rifts Coalition Wars: Siege on Tolkeen 5 - Shadows of Evil p.89', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 2 gear rows are in' AS assertion, count(*) AS got, 2 AS want
  FROM gear WHERE slug IN ('yuko-true-samurai-rune-sword', 'magical-necklace-of-protection') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~551-siege-on-tolkeen-5-magic-items.sql');
