-- Mystic China: modern guns and ammunition (p.29)
-- 19 gear rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~915-mystic-china-gear-modern-weapons.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Mystic China (1995, slug mystic-china). Cache page = printed page + 1. Every
-- figure was read off 170 dpi renders of printed 29-30. The cost column is the US
-- price; the yuan and Hong Kong dollar prices are in cost_note.
--
-- * The book prints 24 guns and 4 ammunition entries. 17 guns and 2 ammunition
--   entries are here.
-- * HELD by Ninjas & Superspies p.155 with the same damage and US price, so not
--   repeated: .22 Magnum Advantage 422, .38 Special Single Shot Derringer, the
--   9 mm, .45 Magnum and .30-06 tube guns, and the Throw-Away Automatic Pistol.
--   This book adds only foreign prices: 500 yuan / HK$1,000; 300 / 550;
--   300 / 1,800; 450 / 2,000; 500 / 2,200; 10,000 / 30,000, in that order.
-- * HELD under heroes-unlimited and nightbane, which this system reaches: Browning
--   High Power 9 mm is Browning GP 35 (the same 2D6 and 13 rounds; $590 there,
--   $750 here). Standard Pistol Ammunition ($0.20 a bullet) and Standard Rifle
--   Ammunition ($0.40) are the caliber rows, priced per box of 100 there.
-- * Colt .45 Automatic Pistol (Used) prints 2D6 on the render, so it is its own row
--   and not the .45 Colt (4D6). The same page gives a .45 Magnum tube gun 4D6.
-- * 7.62 mm Automatic Pistol has the 1D8 and 8 rounds of 7.62mm TT-33 Tokarev in
--   Heroes Unlimited, but the book names no model and asks $30, not $400.
-- * The names of the three unnamed Chinese military weapons carry (Chinese).
-- * Ammunition is stored per 100 rounds: $0.05 a bullet does not fit a whole-dollar
--   column, and the held ammunition rows are priced per 100.

INSERT OR IGNORE INTO gear (slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, metal, description, source_book, vehicle_slug) VALUES
  ('22lr-firing-combat-knife', '.22LR Firing Combat Knife', 'ninjas-and-superspies', 'weapon', NULL, 35, '$ is the US price; 50 yuan in mainland China, HK$135 in Hong Kong', '1D8 per round fired, or 1D4 as a knife', 0, NULL, '4 pre-loaded barrels', NULL, NULL, NULL, NULL, 0, 'Chinese military issue, inexpensive and plentiful on the black market. Passes for a combat knife, with four loaded .22LR barrels set in the back end.', 'Mystic China p.29', NULL),
  ('7-62mm-automatic-pistol-chinese', '7.62 mm Automatic Pistol (Chinese)', 'ninjas-and-superspies', 'weapon', NULL, 30, '$ is the US price; 40 yuan in mainland China, HK$85 in Hong Kong', '1D8', 0, NULL, '8 round magazine', NULL, NULL, NULL, NULL, 0, 'Chinese military issue, inexpensive and plentiful on the black market. Extremely common; a carton of cigarettes or a good pair of sunglasses may buy one.', 'Mystic China p.29', NULL),
  ('7-65mm-silenced-automatic-pistol-chinese', '7.65 mm Silenced Automatic Pistol (Chinese)', 'ninjas-and-superspies', 'weapon', NULL, 125, '$ is the US price; 200 yuan in mainland China, HK$600 in Hong Kong', '2D6', 0, NULL, '8 round magazine', NULL, NULL, NULL, NULL, 0, 'Chinese military issue, inexpensive and plentiful on the black market. Takes special 7.65 mm ammunition that can be hard to find (see Rare Ammunition).', 'Mystic China p.29', NULL),
  ('7-62mm-type-64-sub-machinegun', '7.62 mm Type 64 Sub-machinegun', 'ninjas-and-superspies', 'weapon', NULL, 200, '$ is the US price; 400 yuan in mainland China, HK$1,200 in Hong Kong', '2D6', 0, NULL, '30 round magazine', NULL, NULL, NULL, NULL, 0, 'Chinese military issue, inexpensive and plentiful on the black market.', 'Mystic China p.29', NULL),
  ('7-62mm-assault-rifle-chinese', '7.62 mm Assault Rifle (Chinese)', 'ninjas-and-superspies', 'weapon', NULL, 100, '$ is the US price; 200 yuan in mainland China, HK$650 in Hong Kong', '3D6', 0, NULL, '15 or 30 round magazine', NULL, NULL, NULL, NULL, 0, 'Chinese military issue, inexpensive and plentiful on the black market.', 'Mystic China p.29', NULL),
  ('7-62mm-type-67-light-machinegun', '7.62 mm Type 67 Light Machinegun', 'ninjas-and-superspies', 'weapon', NULL, 500, '$ is the US price; 1,000 yuan in mainland China, HK$3,500 in Hong Kong', '6D6', 0, NULL, '100 round belt', NULL, NULL, NULL, NULL, 0, 'Chinese military issue, inexpensive and plentiful on the black market.', 'Mystic China p.29', NULL),
  ('7-92mm-model-37-medium-machinegun', '7.92 mm Model 37 Medium Machinegun', 'ninjas-and-superspies', 'weapon', NULL, 1000, '$ is the US price; 2,000 yuan in mainland China, HK$7,000 in Hong Kong', '5D10', 0, NULL, 'Belt-fed; 50 round belts, or boxes of 500 rounds', NULL, NULL, NULL, NULL, 0, 'Chinese military issue, inexpensive and plentiful on the black market. The 50 round belts are durable and can be carried slung on a shoulder. Most ammunition comes in 500 round boxes, on a much more fragile cloth belt.', 'Mystic China p.29', NULL),
  ('38-revolver', '.38 Revolver', 'ninjas-and-superspies', 'weapon', NULL, 250, '$ is the US price; 500 yuan in mainland China, HK$1,250 in Hong Kong. Black market price; it doubles or triples in major trouble', '2D6', 0, NULL, '6-shot cylinder', NULL, NULL, NULL, NULL, 0, 'Made in various countries, in many models of varying quality. Carried by many armies, police forces and private security firms.', 'Mystic China p.29', NULL),
  ('colt-45-automatic-pistol-used', 'Colt .45 Automatic Pistol (Used)', 'ninjas-and-superspies', 'weapon', NULL, 55, '$ is the US price; 100 yuan in mainland China, HK$300 in Hong Kong. Black market price; it doubles or triples in major trouble', '2D6', 0, NULL, '7 round magazine', NULL, NULL, NULL, NULL, 0, 'A used pistol, mostly U.S. military stock left over from the Vietnam war. The book prints 2D6 for it, less than the 4D6 of the .45 Colt in Heroes Unlimited.', 'Mystic China p.29', NULL),
  ('beretta-model-92-9mm-double-action', 'Beretta Model 92 9 mm Double-Action', 'ninjas-and-superspies', 'weapon', NULL, 300, '$ is the US price; 1,000 yuan in mainland China, HK$2,750 in Hong Kong. Black market price; it doubles or triples in major trouble', '2D6', 0, NULL, '15 round magazine', NULL, NULL, NULL, NULL, 0, 'Double-action automatic pistol, made in Italy.', 'Mystic China p.29', NULL),
  ('glock-9mm', 'Glock 9 mm', 'ninjas-and-superspies', 'weapon', NULL, 1500, '$ is the US price; 5,000 yuan in mainland China, HK$10,000 in Hong Kong. Black market price; it doubles or triples in major trouble', '2D6', 0, NULL, '17 round magazine', NULL, NULL, NULL, NULL, 0, 'Automatic pistol, made in Austria.', 'Mystic China p.29', NULL),
  ('heckler-koch-9mm-vp70', 'Heckler & Koch 9 mm VP70', 'ninjas-and-superspies', 'weapon', NULL, 1000, '$ is the US price; 3,500 yuan in mainland China, HK$7,500 in Hong Kong. Black market price; it doubles or triples in major trouble', '2D6', 0, NULL, '18 round magazine', NULL, NULL, NULL, NULL, 0, 'Automatic pistol, made in Germany.', 'Mystic China p.29', NULL),
  ('new-nambu-model-57a-9mm', 'New Nambu Model 57A 9 mm', 'ninjas-and-superspies', 'weapon', NULL, 225, '$ is the US price; 600 yuan in mainland China, HK$1,500 in Hong Kong. Black market price; it doubles or triples in major trouble', '2D6', 0, NULL, '18 round magazine', NULL, NULL, NULL, NULL, 0, 'Automatic pistol, made in Japan.', 'Mystic China p.29', NULL),
  ('9mm-pa15-mab', '9 mm PA15 MAB', 'ninjas-and-superspies', 'weapon', NULL, 450, '$ is the US price; 1,500 yuan in mainland China, HK$4,000 in Hong Kong. Black market price; it doubles or triples in major trouble', '2D6', 0, NULL, '15 round magazine', NULL, NULL, NULL, NULL, 0, 'Automatic pistol, made in France.', 'Mystic China p.29', NULL),
  ('pindad-9mm', 'Pindad 9 mm', 'ninjas-and-superspies', 'weapon', NULL, 85, '$ is the US price; 250 yuan in mainland China, HK$550 in Hong Kong. Black market price; it doubles or triples in major trouble', '2D6', 0, NULL, '13 round magazine', NULL, NULL, NULL, NULL, 0, 'Automatic pistol, made in Indonesia. Fairly cheap, and it suits what the Triads need.', 'Mystic China p.29', NULL),
  ('9mm-pm-model-vii-sub-machinegun', '9 mm PM Model VII Sub-machinegun', 'ninjas-and-superspies', 'weapon', NULL, 650, '$ is the US price; 1,300 yuan in mainland China, HK$3,000 in Hong Kong. Black market price; it doubles or triples in major trouble', '2D6', 0, NULL, '33 round magazine', NULL, NULL, NULL, NULL, 0, 'Made in Indonesia.', 'Mystic China p.29', NULL),
  ('5-56mm-sar80-assault-rifle', '5.56 mm SAR80 Assault Rifle', 'ninjas-and-superspies', 'weapon', NULL, 800, '$ is the US price; 1,900 yuan in mainland China, HK$4,000 in Hong Kong. Black market price; it doubles or triples in major trouble', '3D6', 0, NULL, '20 or 30 round magazine', NULL, NULL, NULL, NULL, 0, 'Made in Singapore.', 'Mystic China p.29', NULL),
  ('chinese-military-ammunition', 'Chinese Military Ammunition (7.62 mm)', 'ninjas-and-superspies', 'gear', NULL, 5, 'Per 100 rounds. The book prices it by the bullet: $0.05, 0.2 yuan in mainland China, HK$0.5 in Hong Kong', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, '7.62 mm pistol rounds, for automatic pistols and sub-machineguns, and 7.62 mm rifle rounds. Very common and easy to buy on the black market almost anywhere, because poorly paid soldiers trade them away.', 'Mystic China p.29', NULL),
  ('rare-ammunition', 'Rare Ammunition', 'ninjas-and-superspies', 'gear', NULL, 100, 'Per 100 rounds. The book prices it by the bullet: roughly $1, 10 yuan in mainland China, HK$5 in Hong Kong', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Non-standard rounds, such as teflon bullets or the 7.65 mm rounds of the Chinese silenced pistol.', 'Mystic China p.29', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 19 gear rows are in' AS assertion, count(*) AS got, 19 AS want
  FROM gear WHERE slug IN ('22lr-firing-combat-knife', '7-62mm-automatic-pistol-chinese', '7-65mm-silenced-automatic-pistol-chinese', '7-62mm-type-64-sub-machinegun', '7-62mm-assault-rifle-chinese', '7-62mm-type-67-light-machinegun', '7-92mm-model-37-medium-machinegun', '38-revolver', 'colt-45-automatic-pistol-used', 'beretta-model-92-9mm-double-action', 'glock-9mm', 'heckler-koch-9mm-vp70', 'new-nambu-model-57a-9mm', '9mm-pa15-mab', 'pindad-9mm', '9mm-pm-model-vii-sub-machinegun', '5-56mm-sar80-assault-rifle', 'chinese-military-ammunition', 'rare-ammunition') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~915-mystic-china-gear-modern-weapons.sql');
