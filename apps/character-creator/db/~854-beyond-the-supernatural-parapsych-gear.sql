-- Beyond the Supernatural (1st edition): the Parapsychologist's special equipment (p.63-64)
-- 15 gear rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~854-beyond-the-supernatural-parapsych-gear.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Beyond the Supernatural (1st edition, 1988), slug beyond-the-supernatural.
-- The scan is two-up: printed 63 is the right half of cache p032, printed 64 the
-- left half of cache p033. Every figure was read off renders of both pages.
-- catalog-diff --remote found none of these names on 2026-12-25; the nearest
-- real items (Thermometer, Portable Microscope, Conventional Tape Measure) are
-- different rifts rows.
--
-- * The Infrared and Ultraviolet Optic Systems on p.63 are held rows and are not
--   repeated here.
-- * "Magnitometer" is as printed.
-- * Dust Off, pocket size: the book prints "15" with no dollar sign. Stored as $15.
-- * The Digital Pocket Thermometer's Celsius range (-78 to 75.6) does not convert
--   from its Fahrenheit one, so only the Fahrenheit range is stored.
-- * No weight is printed for any item, so weight_lbs is NULL. Dust Off's 12 oz
--   and 2 oz are the size it is sold in, and are in the name only.
-- * Kirlian film is priced in the cameras' cost_note, not as rows of its own.
-- * Prices are US dollars.

INSERT OR IGNORE INTO gear (slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, metal, description, source_book, vehicle_slug) VALUES
  ('kirlian-still-camera', 'Kirlian Still Camera', 'beyond-the-supernatural', 'gear', NULL, 3200, 'Film costs $5', NULL, 0, '30 ft (9.1 m)', NULL, NULL, NULL, NULL, NULL, 0, 'Shows the aura or energy flow of living things, so it can point to strong or unnatural psychic or magic energy, such as a possessed person or an enchanted or entity-inhabited object. It cannot tell whether the energy comes from an outside influence or is natural. Only about 60% consistent: roughly 40% of the time a new picture of the same subject differs markedly, so it is supporting evidence, not proof.', 'Beyond the Supernatural (1st edition) p.63', NULL),
  ('kirlian-video-camera-with-monitor', 'Kirlian Video Camera with Monitor', 'beyond-the-supernatural', 'gear', NULL, 6900, 'Low light system. One hour of film costs $200', NULL, 0, '40 ft (12.2 m)', NULL, NULL, NULL, NULL, NULL, 0, 'New and experimental. Records images that can be watched on the monitor as they are filmed or played back later. Shows the aura or energy flow of living things, so it can point to strong or unnatural psychic or magic energy, such as a possessed person or an enchanted or entity-inhabited object. It cannot tell whether the energy comes from an outside influence or is natural. Only about 60% consistent: roughly 40% of the time a new picture of the same subject differs markedly, so it is supporting evidence, not proof.', 'Beyond the Supernatural (1st edition) p.63', NULL),
  ('portable-magnitometer', 'Portable Magnitometer', 'beyond-the-supernatural', 'gear', NULL, 850, NULL, NULL, 0, '20 ft (6.1 m)', NULL, NULL, NULL, NULL, NULL, 0, 'Hand-held, 8 inches long and 6 inches wide and tall. Measures and records electromagnetic energy in the air and on surfaces, shows changes in the field, and pinpoints the area of the energy, though not always its source. Magic use always causes a jump; magic objects, ley lines, haunted houses and megaliths read unusually high, often varying with the time of day, the season or a paranormal presence.', 'Beyond the Supernatural (1st edition) p.63', NULL),
  ('temperature-humidity-recorder-24-hour', 'Portable Temperature/Humidity Recorder (24 hour)', 'beyond-the-supernatural', 'gear', NULL, 450, NULL, NULL, 0, 'A 1200 square foot room', NULL, NULL, NULL, NULL, NULL, 0, 'Records temperature from 0 to 100 degrees Fahrenheit and humidity from 0 to 100%, each accurate to within 2% of the scale. An 8 inch chart recorder with two pens and a glass window in its door; charts and pens are easily replaced. This is the 24 hour model; a seven day model is sold separately.', 'Beyond the Supernatural (1st edition) p.63', NULL),
  ('temperature-humidity-recorder-seven-day', 'Portable Temperature/Humidity Recorder (seven day)', 'beyond-the-supernatural', 'gear', NULL, 550, NULL, NULL, 0, 'A 1200 square foot room', NULL, NULL, NULL, NULL, NULL, 0, 'Records temperature from 0 to 100 degrees Fahrenheit and humidity from 0 to 100%, each accurate to within 2% of the scale. An 8 inch chart recorder with two pens and a glass window in its door; charts and pens are easily replaced. This is the seven day model; a 24 hour model is sold separately.', 'Beyond the Supernatural (1st edition) p.63', NULL),
  ('temperature-humidity-recorder-chart', 'Temperature/Humidity Recorder Replacement Chart', 'beyond-the-supernatural', 'gear', NULL, 20, '$20 each', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'A replacement chart for the portable temperature/humidity recorder.', 'Beyond the Supernatural (1st edition) p.63', NULL),
  ('temperature-humidity-recorder-pen', 'Temperature/Humidity Recorder Replacement Pen', 'beyond-the-supernatural', 'gear', NULL, 7, '$7 each', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'A replacement pen for the portable temperature/humidity recorder, which uses two.', 'Beyond the Supernatural (1st edition) p.63', NULL),
  ('digital-pocket-thermometer', 'Digital Pocket Thermometer', 'beyond-the-supernatural', 'gear', NULL, 50, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'Lightweight and battery operated. Measures air and surface temperature from -60 to +199 degrees Fahrenheit, with an LCD display and a switch that holds the reading. Useful for finding cold spots in haunted houses.', 'Beyond the Supernatural (1st edition) p.63', NULL),
  ('pocket-ionization-sensor', 'Pocket Ionization Sensor', 'beyond-the-supernatural', 'gear', NULL, 220, NULL, NULL, 0, '20 ft (6.1 m)', NULL, NULL, NULL, NULL, NULL, 0, 'Lightweight, with a digital readout. Measures and records positive and negative ions in the air.', 'Beyond the Supernatural (1st edition) p.63', NULL),
  ('dust-off-regular', 'Dust Off (regular, 12 oz)', 'beyond-the-supernatural', 'gear', NULL, 25, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'An aerosol canister that cleans with a controlled burst of Freon gas. Removes ordinary dust, lint, carbon specks and powder from lenses, precision mechanisms, artifacts and carved inscriptions.', 'Beyond the Supernatural (1st edition) p.63', NULL),
  ('dust-off-pocket', 'Dust Off (pocket, 2 oz)', 'beyond-the-supernatural', 'gear', NULL, 15, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'The pocket size of an aerosol canister that cleans with a controlled burst of Freon gas. Removes ordinary dust, lint, carbon specks and powder from lenses, precision mechanisms, artifacts and carved inscriptions.', 'Beyond the Supernatural (1st edition) p.63', NULL),
  ('pocket-microscope', 'Pocket Microscope', 'beyond-the-supernatural', 'gear', NULL, 20, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'About the size and weight of a fountain pen. Four-lens optics with 10x magnification, a .001 reticle scale and a .265 inch field.', 'Beyond the Supernatural (1st edition) p.63', NULL),
  ('electronic-stopwatch', 'Electronic Stopwatch', 'beyond-the-supernatural', 'gear', NULL, 80, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 0, 'LED display. Times a full 60 minutes, then starts over by itself.', 'Beyond the Supernatural (1st edition) p.64', NULL),
  ('self-igniting-micro-torch', 'Self Igniting Micro Torch', 'beyond-the-supernatural', 'gear', NULL, 60, NULL, '1D4', 0, 'Hand held', 'Two hours of butane (refillable)', NULL, NULL, NULL, NULL, 0, 'A one-handed torch with two valves for fine control of the flame, for pinpoint soldering, welding and brazing.', 'Beyond the Supernatural (1st edition) p.64', NULL),
  ('optical-tape-measure', 'Optical Tape Measure', 'beyond-the-supernatural', 'gear', NULL, 130, 'Includes the carrying case', NULL, 0, '3000 ft (914 m)', NULL, NULL, NULL, NULL, NULL, 0, 'Measures distance by sight: look at the object through the viewfinder, turn the dial until the two images merge, and read off the distance. 96% accurate.', 'Beyond the Supernatural (1st edition) p.64', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 15 gear rows are in' AS assertion, count(*) AS got, 15 AS want
  FROM gear WHERE slug IN ('kirlian-still-camera', 'kirlian-video-camera-with-monitor', 'portable-magnitometer', 'temperature-humidity-recorder-24-hour', 'temperature-humidity-recorder-seven-day', 'temperature-humidity-recorder-chart', 'temperature-humidity-recorder-pen', 'digital-pocket-thermometer', 'pocket-ionization-sensor', 'dust-off-regular', 'dust-off-pocket', 'pocket-microscope', 'electronic-stopwatch', 'self-igniting-micro-torch', 'optical-tape-measure') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~854-beyond-the-supernatural-parapsych-gear.sql');
