-- Aliens Unlimited: nine bionic implants, pp.20-21
-- 9 gear rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~655-aliens-unlimited-bionics.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Aliens Unlimited (1999) pp.20-21, the Bionics list under New Rules and Abilities
-- by Super Power Category: eleven items, nine imported. All S.D.C., costs in dollars.
--
-- Compared figure by figure with the rows production holds under a Rifts tag
-- (2026-12-19, --remote), per the plan ruling of 2026-12-18: a Heroes Unlimited
-- row (slug ending -hu) only where a figure differs.
--   Skipped, every figure the same:
--     Extendible Hydraulic Hands/Arm (extendible-hydraulic-arm, Triax p.154):
--       150,000, reach 3 to 6 feet, P.S. 10 to 20.
--     Finger Camera (universal-finger-camera, Triax p.153): 1,200, 48 microfilm photos.
--   Imported, a figure differs:
--     Bio-Comp Self-Monitoring System 15,000 (held 2,500); Gills 500,000 (held
--     90,000); Internal Comp-Calculator 10,000/15,000 (held 1,000/5,000);
--     Language Translator 15,000 (held Language Translator (Implant) 16,000);
--     Psionic Electro-Magnetic Dampers 350,000 (held no price); Third Eye
--     150,000 (held 350,000); Palm Laser Torch S.D.C. 300,000 (held PL-31, M.D.).
--   Imported, not held: Energy Melee Weapons, Gill-to-Lung Switching Mechanism.
-- The human prototype price the book prints for four items is in cost_note.
-- Text-layer dice read as the only expression they can be: 1 04 = 1D4,
-- 306 = 3D6, 606 = 6D6, 304x1 00,000 = 3D4x100,000.

INSERT OR IGNORE INTO gear (slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, description, source_book, vehicle_slug) VALUES
  ('bio-comp-self-monitoring-system-hu', 'Bio-Comp Self-Monitoring System', 'heroes-unlimited', 'cybernetics', NULL, 15000, '$15,000 for aliens. Not available to humans; an experimental prototype costs a human 3D4x100,000 dollars.', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'Nano-implants and a tiny computer that monitor the wearer''s pulse, blood pressure, temperature, blood sugar, respiration and foreign elements in the blood (drugs, poison). Shown on a wrist monitor, or on a computer, bio-scan or portable laboratory through a finger or head jack.', 'Aliens Unlimited p.20', NULL),
  ('energy-melee-weapons-hu', 'Energy Melee Weapons', 'heroes-unlimited', 'cybernetics', NULL, 100000, '$100,000 for aliens. Not available to humans; an experimental prototype costs a human 2D4x100,000 dollars.', 'Vibro-Blade: 2D6 single, 4D6 double claw, 6D6 triple claw; energy blade: 3D6 single, 6D6 double claw, 1D6x10 triple claw', 0, NULL, NULL, NULL, NULL, NULL, NULL, 'Retractable or concealed Vibro-Blades or energy blades built into the body. Energy blades need an energy hip or backpack generator (55 S.D.C., a called shot at -3 to strike); if it is destroyed the claws do ordinary damage. No P.S. damage bonus applies.', 'Aliens Unlimited p.20', NULL),
  ('gill-to-lung-switching-mechanism-hu', 'Gill-to-Lung Switching Mechanism', 'heroes-unlimited', 'cybernetics', NULL, 125000, '$125,000', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'Bionic lung implants that let a water-breathing alien keep its gills and switch between breathing water and air, for unrestricted activity above and below water.', 'Aliens Unlimited p.20', NULL),
  ('gills-hu', 'Gills', 'heroes-unlimited', 'cybernetics', NULL, 500000, '$500,000, including a gill-to-lung switching mechanism', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'Bionic gills implanted in the neck or between the ribs let a lung-breather breathe underwater without a tank. Gills between the ribs rule out chest armor or clothing while breathing underwater; the gills need an unrestricted flow of water.', 'Aliens Unlimited p.20', NULL),
  ('internal-comp-calculator-hu', 'Internal Comp-Calculator', 'heroes-unlimited', 'cybernetics', NULL, 10000, '$10,000 for basic math (addition, subtraction, multiplication, division and fractions at 98%); $15,000 for advanced math (algebra, geometry and calculus at 96%)', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'A tiny calculator linked to a head or ear implant or an artificial eye. It takes equations spoken, by radio or by computer, and returns the answer in 1D4 seconds depending on complexity.', 'Aliens Unlimited p.21', NULL),
  ('language-translator-hu', 'Language Translator', 'heroes-unlimited', 'cybernetics', NULL, 15000, '$15,000 for aliens. Not available to humans; an experimental prototype costs a human 3D4x100,000 dollars.', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'A built-in translator that tracks up to three voices and two languages or dialects at once, holding up to 16 languages. 98.7% accurate for known languages, 30% for a completely unknown one; a three second delay between speech and translation.', 'Aliens Unlimited p.21', NULL),
  ('palm-laser-torch-hu', 'Palm Laser Torch', 'heroes-unlimited', 'cybernetics', NULL, 300000, '$300,000', '3D6 per single blast, 6D6 per double blast (both hands)', 0, '1 foot (0.3 m)', 'Effectively unlimited; most tap the cyborg''s energy system', NULL, NULL, NULL, NULL, 'A high-intensity laser torch in the base of the palm and wrist of a cyborg or robot, for cutting armor and locks, soldering metal and sealing bulkheads.', 'Aliens Unlimited p.21', NULL),
  ('psionic-electro-magnetic-dampers-hu', 'Psionic Electro-Magnetic Dampers', 'heroes-unlimited', 'cybernetics', NULL, 350000, '$350,000 for aliens. Not available to humans; an experimental prototype costs a human 3D6 million dollars.', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'Brain implants that fog telepathic and other psionic probes, so the wearer''s thoughts and emotions are hard to read. Bonuses: +1 to save vs all psionic attacks, +2 to save vs possession, +1 to save vs magic illusions and mind control.', 'Aliens Unlimited p.21', NULL),
  ('third-eye-hu', 'Third Eye', 'heroes-unlimited', 'cybernetics', NULL, 150000, '$150,000', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'A cybernetic eye implanted above a real eye or in the center of the forehead; it can carry any of the available bionic eye optics or weapons. Penalty: reduce the character''s beauty by 20%.', 'Aliens Unlimited p.21', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 9 gear rows are in' AS assertion, count(*) AS got, 9 AS want
  FROM gear WHERE slug IN ('bio-comp-self-monitoring-system-hu', 'energy-melee-weapons-hu', 'gill-to-lung-switching-mechanism-hu', 'gills-hu', 'internal-comp-calculator-hu', 'language-translator-hu', 'palm-laser-torch-hu', 'psionic-electro-magnetic-dampers-hu', 'third-eye-hu') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~655-aliens-unlimited-bionics.sql');
