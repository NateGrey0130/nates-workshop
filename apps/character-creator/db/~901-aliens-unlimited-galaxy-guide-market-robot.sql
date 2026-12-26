-- Aliens Unlimited Galaxy Guide: Mass Market Humanoid Robot, printed 139.
-- 1 vehicle rows, with 1 locations and 0 weapon entries.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~901-aliens-unlimited-galaxy-guide-market-robot.sql
--
-- Written by scripts/vessel-sql.mjs from 1 worker file(s). Every value
-- is printable ASCII, every row cites its book, and a Main Body location
-- agrees with its vehicle's mdc_main_body.
-- Production held no vehicle of this name or slug on 2026-12-25 (catalog-diff
-- --remote). Class drone, as ruled for this book's other robots; no creatures row.
-- S.D.C. (is_mega_damage 0); cost in galactic credits. Read off a render of
-- printed 139, folio confirmed.

INSERT OR IGNORE INTO vehicles (slug, name, system, vehicle_class, crew, passengers, speed_ground, speed_air, speed_water, dimensions, weight_tons, mdc_main_body, is_mega_damage, ar, cost, cost_note, description, source_book) VALUES
  ('mass-market-humanoid-robot', 'Mass Market Humanoid Robot', 'heroes-unlimited', 'drone', 'None; automated', NULL, NULL, NULL, NULL, 'Height 5 to 7 ft (1.5 to 2.1 m)', NULL, 75, 0, 7, 95000, 'galactic credits, bargain model; +125,000 for three more skills at 80% or half that at 60% (once only; no Espionage, Military, Physical or Rogue), +120,000 for +100 S.D.C. main body (all other S.D.C. +20%; once only, military robots three times), +20,000 per point of I.Q. (maximum 10), +15,000 lifelike head and face, +2,000 human speech, +2,000 natural mannerisms, +2,500 soft skin or +8,000 realistic skin and hair (maximum A.R. 10 with either); illegal combat program 15,000 to 50,000. Legal security robots only: +125,000 for three W.P., +100,000 for three Military or Piloting skills at 80% (twice at most), +100,000 for one more attack per melee (once only), +250,000 for A.R. 12', 'Printed 139. Common domestic and labor robot of the galaxy, featureless or cosmetically made to resemble any race. Two arms and legs, bipedal. Normal human hearing and color sight; basic A.I. equal to I.Q. 8. All physical attributes are 10, except the one that suits its main duty, which is 12. Six skills at 60%, one or two of them specialized at 90%. No combat ability: it can not punch, kick or use a weapon and has no attacks or combat bonuses, but it has three melee actions and can call the police, bar a door or stand in harm''s way if told to. Recognizes common emergencies and calls the right agency. Can wear clothes or normal armor. Power: batteries recharged overnight from a wall outlet. Illegal combat program: four attacks per melee, +1 to strike, parry and dodge and two W.P. of choice (typically energy pistol or rifle, and blunt or knife); attacks on command and answers obvious threats. Penalties for having one: the robot is impounded, a 10,000 credit fine and one year without robots, rising with each offense to a lifetime ban at the fourth, and 1D6 years in prison if anyone is hurt or serious damage done.', 'Aliens Unlimited Galaxy Guide p.139');

INSERT OR IGNORE INTO vehicle_locations (vehicle_slug, location, mdc, mdc_note, ordinal) VALUES
  ('mass-market-humanoid-robot', 'Main Body', 75, NULL, 1);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 1 machines are in' AS assertion, count(*) AS got, 1 AS want
  FROM vehicles WHERE slug IN ('mass-market-humanoid-robot');
SELECT 'their 1 locations are in' AS assertion, count(*) AS got, 1 AS want
  FROM vehicle_locations WHERE vehicle_slug IN ('mass-market-humanoid-robot');
SELECT 'their 0 weapon entries are in' AS assertion, count(*) AS got, 0 AS want
  FROM vehicle_weapons WHERE vehicle_slug IN ('mass-market-humanoid-robot');
SELECT 'each main body location equals mdc_main_body' AS assertion, count(*) AS got, 0 AS want
  FROM vehicles v JOIN vehicle_locations l ON l.vehicle_slug = v.slug AND l.location = 'Main Body'
  WHERE v.slug IN ('mass-market-humanoid-robot') AND l.mdc IS NOT NULL AND v.mdc_main_body IS NOT NULL AND l.mdc <> v.mdc_main_body;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~901-aliens-unlimited-galaxy-guide-market-robot.sql');
