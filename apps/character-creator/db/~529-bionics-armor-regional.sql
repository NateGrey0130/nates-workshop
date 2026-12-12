-- Rifts Sourcebook Five: Bionics Sourcebook - other notable bionics, bionic body armor and the Triax, Russian and Japanese extras, printed 99-109.
-- 16 gear rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~529-bionics-armor-regional.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- ALL 16 ARE NEW. catalog-diff --remote (2026-12-11, production gear 5,715) over the
-- 96 names printed with a Cost: line on p.99-109 (p.98 is art) found these 16 missing
-- once every MISSING name was checked against its nearest held row.
--
-- HELD ALREADY, SO LEFT OUT (production wins on any value difference):
-- Built-In Loudspeaker (Sovietski); Radio & Scrambler Implant, Security Clearance
-- Chip, Chest Blaster, Internal Energy Supply, Internal Ammo Drum, the five Palm
-- Energy Generators, Environmental Upgrade, Aerial Jet Thrusters, H.U.D. Visor
-- (Bionic), Internal IV Feed, Rebreather Lung, Underwater Propulsion (Bionic)
-- (Japan); Language Translator (this book's Language Translator (Implant), p.38,
-- same 16,000); Molecular Analyzer (this book's Molecular Analyzer (Lung Implant),
-- p.33, at 35,000; p.99 reprints it at 50,000, not written); Deep-Sea Environmental
-- Body Armor (Underseas, 56,000; p.101 also prints 75,000 in its bullet list, not
-- written); Boosters and Maneuvering Jets, Combat Computer, Customized Paint Job,
-- Customized Face or Armored Plate, Prehensile Tail and Extra Pair of Arms and
-- Hands (p.102's Extra Appendage/Arms), Extra Armor Plating, Quick Draw Holsters,
-- Stabilizing Anchors, Western Wilderness Survival Kit (p.102's Wilderness Survival
-- Kit, same 75,000) (New West); Depth Gauge & Alarm, Gills, Sonar, Sonic
-- Echo-Location System (Underseas); Psionic Electro-Magnetic Dampers, Multi-System
-- Eye Socket, Macro-Eye, Macro-Eye Laser, Third Eye, Bio-Comp Self-Monitoring
-- System, Internal Comp-Calculator, Extendible Hydraulic Hands/Arm, Laser Beam Eye,
-- LGL-31 Grapnel & Launcher, PL-31 Palm Laser Torch, RVB-31 Concealed Vibro-Blade
-- (Triax); and every other Russian entry on p.103-107 (Warlords of Russia, same
-- names and prices: Robot Strength, Interchangeable Parts, Light Filters
-- (Cyber-Optic), Panorama Cluster Lens, Passive Nightvision Eye, Wide-Angle Vision,
-- Spectra-Eye, Super-Telescopic Eye, the Low-Frequency (Earthquake) Audio Rig,
-- Audio Filter & Enhancement, Synthetic Voice Enhancer, Gromeko FFI Computer,
-- Cyborg Jet Pack, Cyberjet Nodes, Head Collar & Hood, Helmet and/or Face Plate
-- (Cyborg), Hydraulic Leg Boosters, Shoulder Weapon Mounts/Clamps, Schematic Sensor
-- Hand, Tool Hand, Tool Mechanic's Arm, Tread Leg Mode, Heavy Cyber-Shield (Small)
-- and (Large), Electro-Cannon Forearm Blaster, Forearm Weapon Guards, Hydraulic
-- Hammer Hand, Hydraulic Ram Arm, Laser Cannon Arm and the four Mekanikal arms).
-- Homemade M.D.C. Armor and Fury Beetle Armor (p.101) are held (Warlords of Russia,
-- Canada) and skipped by the plan brief.
--
-- MATCHED BY NAME BUT A DIFFERENT ITEM: Laser Eye (p.100) is a 1D6 M.D., six-shot
-- eye laser at 4,000, not the 130,000-credit Laser Beam Eye that the p.85-97 Laser
-- Eye was matched to, so it carries a suffix.
--
-- NOT ROWS: Radio Chip (advanced) and Video Camera point to the Cybernetics section;
-- the Bionic Eyes & Sensors and Bionic Body Armor openings are rules text.
--
-- CATEGORY: the five cyborg armors are armor (the catalog's armor category, as the
-- held Deep-Sea suit); everything else is cybernetics (plan brief).
--
-- PRICES: every figure was read off 110 dpi renders of p.99-103 (the cache is a
-- Tesseract scan) and agreed with the cache. Where an add-on price is printed the
-- base price is stored and the add-on is in cost_note.

INSERT OR IGNORE INTO gear (slug, name, system, category, weight_lbs, cost, cost_note, damage, is_mega_damage, range, payload, rate_of_fire, ar, sdc, mdc, description, source_book, vehicle_slug) VALUES
  ('bionics-bionic-lung-gas-filter-oxygen-cell', 'Bionic Lung with Gas Filter & Oxygen Storage Cell', 'rifts', 'cybernetics', NULL, 250000, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'An artificial lung whose microprocessor-controlled chemical cell stores oxygen from normal breathing and releases it when air runs short: up to two hours without breathing, then about three hours of normal breathing to recharge. Its filter stops tear gas, smoke and chemical fumes, and works against nerve and poison gases 94% of the time.', 'Rifts Sourcebook Five: Bionics Sourcebook p.99', NULL),
  ('bionics-built-in-radio-headjack', 'Built-In Radio Receiver & Transmitter Headjack', 'rifts', 'cybernetics', NULL, 22000, '22,000 credits; add 10,000 for scrambling and decoding radio messages.', NULL, 0, '20 miles (32 km)', NULL, NULL, NULL, NULL, NULL, 'A full radio built inside the head, with a microphone in the jaw. Channels are switched by working the jaw, messages are heard in the ear as with a cybernetic Headjack, and the cyborg transmits by mental command while speaking quietly. Range 20 miles.', 'Rifts Sourcebook Five: Bionics Sourcebook p.99', NULL),
  ('bionics-modulating-voice-synthesizer', 'Modulating Voice Synthesizer', 'rifts', 'cybernetics', NULL, 25000, '25,000 credits; add 12,000 for a voice disguise program of over 200 human and D-Bee accents.', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'Changes and disguises the voice (tone, bass, pitch) and can speak at a frequency humans cannot hear but dogs, bats, other ''Borgs and characters with an Ultra-Ear can. Imitate voices 10% plus 5% per level of experience.', 'Rifts Sourcebook Five: Bionics Sourcebook p.99', NULL),
  ('bionics-sound-voice-analyzer', 'Sound & Voice Analyzer', 'rifts', 'cybernetics', NULL, 24000, '24,000 credits; add 25,000 to store the voices and speech patterns of up to 500 specific individuals.', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'Listens to, briefly records and matches voices and sounds against over 9,000 in memory: 1D4+1 hours for a full search, or 4D6+4 minutes within one category (voices, animals, machines). With the add-on it can tell whether a transmitted voice is the genuine person or an impersonation.', 'Rifts Sourcebook Five: Bionics Sourcebook p.99-100', NULL),
  ('bionics-alarm-eye', 'Alarm Eye', 'rifts', 'cybernetics', NULL, 4000, '4,000 credits as an add-on to any bionic eye other than a Bio-System.', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'An eye that never sleeps: set to watch for movement or a particular person or light, it vibrates in its socket or buzzes a bionic ear, waking the wearer within one melee round.', 'Rifts Sourcebook Five: Bionics Sourcebook p.100', NULL),
  ('bionics-clock-eye', 'Clock Eye', 'rifts', 'cybernetics', NULL, 1500, '1,500 credits as an add-on to any bionic eye other than a Bio-System.', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'A digital time read-out in the corner of vision, accurate to half a second a year; also a stopwatch and countdown timer for air supplies, fuses and the like. Can be hidden and recalled at will.', 'Rifts Sourcebook Five: Bionics Sourcebook p.100', NULL),
  ('bionics-eye-light', 'Eye Light', 'rifts', 'cybernetics', NULL, 1200, '1,200 credits; 4,000 with a digital laser distancer (2,000 ft/610 m range).', NULL, 0, '70 feet (21 m)', NULL, NULL, NULL, NULL, NULL, 'Projects a small flashlight beam from the eye, up to 70 feet, for reading, targeting or signaling.', 'Rifts Sourcebook Five: Bionics Sourcebook p.100', NULL),
  ('bionics-image-enhancement-eye', 'Image Enhancement', 'rifts', 'cybernetics', NULL, 9000, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'Bionic eye feature that doubles the normal range of vision and digitally clears dark or foggy images. Available only as a bionic eye.', 'Rifts Sourcebook Five: Bionics Sourcebook p.100', NULL),
  ('bionics-laser-eye-light', 'Laser Eye (Light Bionic Eye Laser)', 'rifts', 'cybernetics', NULL, 4000, NULL, '1D6', 1, '150 feet (46 m)', '6 shots, then one hour to recharge', NULL, NULL, NULL, NULL, 'A small laser fired from the eye at will; +1 to strike and can be linked to a targeting system. Also usable for welding. Available only as a bionic eye. Printed as Laser Eye; a different item from the 130,000-credit Laser Beam Eye.', 'Rifts Sourcebook Five: Bionics Sourcebook p.100', NULL),
  ('bionics-zoom-lens-eye', 'Zoom Lens', 'rifts', 'cybernetics', NULL, 5000, NULL, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'Bionic eye magnification from normal up to fifty times, for distant objects or tiny details; at full power only a tiny fraction of the normal field of view is seen. Only for bionic eyes.', 'Rifts Sourcebook Five: Bionics Sourcebook p.100', NULL),
  ('bionics-ll-sb-light-labor-slave-borg-armor', 'LL-SB Light Labor Slave-''Borg Armor', 'rifts', 'armor', NULL, 3500, '3,500 credits; prices double outside North America.', NULL, 1, NULL, NULL, NULL, NULL, NULL, 70, 'Full-body cyborg armor with helmet and face plate, too heavy for humans; partial or full conversion ''Borgs only. Bulky: -15% to prowl, climb and swim. Not environmental.', 'Rifts Sourcebook Five: Bionics Sourcebook p.101', NULL),
  ('bionics-le-b1-light-espionage-armor', 'LE-B1 Light Espionage Armor', 'rifts', 'armor', NULL, 8000, '8,000 credits; prices double outside North America.', NULL, 1, NULL, NULL, NULL, NULL, NULL, 135, 'Full-body cyborg armor with helmet and face plate for partial or full conversion ''Borgs; the only ''Borg armor with no prowl penalty. Not environmental.', 'Rifts Sourcebook Five: Bionics Sourcebook p.101', NULL),
  ('bionics-li-b2-light-infantry-armor', 'LI-B2 Light Infantry Armor', 'rifts', 'armor', NULL, 20000, '20,000 credits; prices double outside North America.', NULL, 1, NULL, NULL, NULL, NULL, NULL, 270, 'Full-body cyborg armor with helmet and face plate for partial or full conversion ''Borgs. Bulky: -15% to prowl, climb and swim. Not environmental.', 'Rifts Sourcebook Five: Bionics Sourcebook p.101', NULL),
  ('bionics-mi-b2-medium-infantry-armor', 'MI-B2 Medium Infantry Armor', 'rifts', 'armor', NULL, 26000, '26,000 credits; prices double outside North America.', NULL, 1, NULL, NULL, NULL, NULL, NULL, 310, 'Full-body cyborg armor with helmet and face plate for partial or full conversion ''Borgs. Bulky: -15% to prowl, climb and swim. Not environmental.', 'Rifts Sourcebook Five: Bionics Sourcebook p.101', NULL),
  ('bionics-hi-b3-heavy-infantry-armor', 'HI-B3 Heavy Infantry Armor', 'rifts', 'armor', NULL, 32000, '32,000 credits; prices double outside North America.', NULL, 1, NULL, NULL, NULL, NULL, NULL, 420, 'Heavy full-body cyborg armor for full conversion ''Borgs only. Speed -20%, -2 to strike, parry and dodge, prowl impossible, -25% to acrobatics, gymnastics, climbing and swimming. Not environmental.', 'Rifts Sourcebook Five: Bionics Sourcebook p.101', NULL),
  ('bionics-pocket-survival-kit', 'Pocket Survival Kit', 'rifts', 'cybernetics', NULL, 2500, '2,500 credits, mostly for the hidden compartment.', NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, 'A small hidden body compartment of odds and ends adventurers forget: 20 feet of wire, rubber bands, safety pins, needles and thread, fishing line and hooks, mirror, 6 hand flares, pocket knife (1D4 S.D.C.), laser scalpel, lighter, flashlight, silver cross, aspirin, IRMSS and IRMK kits, compass and a week of dried rations.', 'Rifts Sourcebook Five: Bionics Sourcebook p.102-103', NULL);

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 16 gear rows are in' AS assertion, count(*) AS got, 16 AS want
  FROM gear WHERE slug IN ('bionics-bionic-lung-gas-filter-oxygen-cell', 'bionics-built-in-radio-headjack', 'bionics-modulating-voice-synthesizer', 'bionics-sound-voice-analyzer', 'bionics-alarm-eye', 'bionics-clock-eye', 'bionics-eye-light', 'bionics-image-enhancement-eye', 'bionics-laser-eye-light', 'bionics-zoom-lens-eye', 'bionics-ll-sb-light-labor-slave-borg-armor', 'bionics-le-b1-light-espionage-armor', 'bionics-li-b2-light-infantry-armor', 'bionics-mi-b2-medium-infantry-armor', 'bionics-hi-b3-heavy-infantry-armor', 'bionics-pocket-survival-kit') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~529-bionics-armor-regional.sql');
