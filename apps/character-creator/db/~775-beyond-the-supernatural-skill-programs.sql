-- Beyond the Supernatural (1st edition): the 17 Available Skill Programs
-- (printed 28), as named_skill_programs rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~775-beyond-the-supernatural-skill-programs.sql
--
-- Names, contents and the count of 17 read off a 230 dpi render of printed 28;
-- the availability limits are the Special Restrictions on printed 27. Sorts
-- after ~773-beyond-the-supernatural-new-skills.sql, whose
-- skills four of these programs name.
--
-- Every skill is named as the catalog holds it. A "select N" program offers
-- its category's list on printed 30-31, so S.C.U.B.A. (p.37) and W.P.
-- Targeting (p.41), described but not listed, are not candidates. kind is the
-- program's own category in lower case, so a class slot can leave out
-- espionage and military. bonus is null throughout: the page prints none, and
-- the educational bonus belongs to the class. Medical Doctor is listed as
-- printed, its condition in the note.
--
-- Guarded: INSERT OR IGNORE on (name, system). A re-run is a no-op.

INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('Communications', 'beyond-the-supernatural', 'communications',
   '[{"name":"Cryptography","bonus":null,"choose_group":null},{"name":"Laser Communications","bonus":null,"choose_group":null},{"name":"Optic Systems","bonus":null,"choose_group":null},{"name":"Radio: Basic","bonus":null,"choose_group":null},{"name":"Radio: Scramblers","bonus":null,"choose_group":null},{"name":"Radio: Satellite Relay","bonus":null,"choose_group":null},{"name":"T.V./Video","bonus":null,"choose_group":null},{"name":"Sensory Equipment","bonus":null,"choose_group":null}]',
   NULL, NULL, 'import', 'Beyond the Supernatural (1st edition) p.28');
INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('Computer', 'beyond-the-supernatural', 'computer',
   '[{"name":"Computer Operation","bonus":null,"choose_group":null},{"name":"Computer Programming","bonus":null,"choose_group":null}]',
   NULL, NULL, 'import', 'Beyond the Supernatural (1st edition) p.28');
INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('Domestic', 'beyond-the-supernatural', 'domestic',
   '[{"name":"Cook","bonus":null,"choose_group":1},{"name":"Dance","bonus":null,"choose_group":1},{"name":"Fishing","bonus":null,"choose_group":1},{"name":"Sewing","bonus":null,"choose_group":1},{"name":"Sing","bonus":null,"choose_group":1}]',
   '[{"group":1,"count":3}]', NULL, 'import', 'Beyond the Supernatural (1st edition) p.28');
INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('Electrical', 'beyond-the-supernatural', 'electrical',
   '[{"name":"Electrical Engineer","bonus":null,"choose_group":null},{"name":"Surveillance","bonus":null,"choose_group":null},{"name":"Computer Repair","bonus":null,"choose_group":null},{"name":"Computer Operation","bonus":null,"choose_group":1},{"name":"T.V./Video","bonus":null,"choose_group":1},{"name":"Computer Programming","bonus":null,"choose_group":1}]',
   '[{"group":1,"count":1}]', NULL, 'import', 'Beyond the Supernatural (1st edition) p.28');
INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('Espionage', 'beyond-the-supernatural', 'espionage',
   '[{"name":"Concealment","bonus":null,"choose_group":1},{"name":"Detect Ambush","bonus":null,"choose_group":1},{"name":"Detect Concealment","bonus":null,"choose_group":1},{"name":"Disguise","bonus":null,"choose_group":1},{"name":"Escape Artist","bonus":null,"choose_group":1},{"name":"Forgery","bonus":null,"choose_group":1},{"name":"Intelligence","bonus":null,"choose_group":1},{"name":"Impersonation","bonus":null,"choose_group":1},{"name":"Interrogation","bonus":null,"choose_group":1},{"name":"Land Navigation","bonus":null,"choose_group":1},{"name":"Palming","bonus":null,"choose_group":1},{"name":"Pick Locks","bonus":null,"choose_group":1},{"name":"Pick Pockets","bonus":null,"choose_group":1},{"name":"Sniper","bonus":null,"choose_group":1},{"name":"Tracking (people)","bonus":null,"choose_group":1},{"name":"Wilderness Survival","bonus":null,"choose_group":1}]',
   '[{"group":1,"count":6}]', 'Only for the Military Specialist and Trade School educational levels. The Military Specialist already has six Espionage skills and may take this program for six more (p.27).', 'import', 'Beyond the Supernatural (1st edition) p.28');
INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('Journalist/Investigation', 'beyond-the-supernatural', 'journalist',
   '[{"name":"Computer Operation","bonus":null,"choose_group":null},{"name":"Intelligence","bonus":null,"choose_group":null},{"name":"Photography","bonus":null,"choose_group":null},{"name":"Research","bonus":null,"choose_group":null},{"name":"Creative Writing","bonus":null,"choose_group":null}]',
   NULL, 'The writing skill is in a journalistic style.', 'import', 'Beyond the Supernatural (1st edition) p.28');
INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('Language', 'beyond-the-supernatural', 'language',
   '[{"name":"Language: Other","bonus":null,"choose_group":1},{"name":"Language: Ancient Greek","bonus":null,"choose_group":1},{"name":"Language: Aymara","bonus":null,"choose_group":1},{"name":"Language: Chinese","bonus":null,"choose_group":1},{"name":"Language: Mongolian","bonus":null,"choose_group":1},{"name":"Language: Old Norse","bonus":null,"choose_group":1},{"name":"Language: Quechua","bonus":null,"choose_group":1},{"name":"Language: Russian","bonus":null,"choose_group":1},{"name":"Language: Spanish","bonus":null,"choose_group":1}]',
   '[{"group":1,"count":3}]', 'Any three languages; Language: Other stands for one the catalog does not name. The program may be selected repeatedly for different languages (p.40).', 'import', 'Beyond the Supernatural (1st edition) p.28');
INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('Mechanical', 'beyond-the-supernatural', 'mechanical',
   '[{"name":"Mechanical Engineer","bonus":null,"choose_group":null},{"name":"Locksmith","bonus":null,"choose_group":null},{"name":"Automotive Mechanics","bonus":null,"choose_group":1},{"name":"Aircraft Mechanics","bonus":null,"choose_group":1},{"name":"Computer Repair","bonus":null,"choose_group":1}]',
   '[{"group":1,"count":1}]', NULL, 'import', 'Beyond the Supernatural (1st edition) p.28');
INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('Medical', 'beyond-the-supernatural', 'medical',
   '[{"name":"Biology","bonus":null,"choose_group":null},{"name":"Forensics","bonus":null,"choose_group":null},{"name":"Paramedic","bonus":null,"choose_group":null},{"name":"Pathology","bonus":null,"choose_group":null},{"name":"Medical Doctor","bonus":null,"choose_group":null}]',
   NULL, 'Medical Doctor is conditional: only at the Master''s or Doctorate educational level, and only with the Science program too; a Master''s is not a legal, practicing doctor. Everyone else stops at Paramedic (p.27).', 'import', 'Beyond the Supernatural (1st edition) p.28');
INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('Military', 'beyond-the-supernatural', 'military',
   '[{"name":"Hand to Hand: Basic","bonus":null,"choose_group":null},{"name":"Demolitions","bonus":null,"choose_group":null},{"name":"Demolitions Disposal","bonus":null,"choose_group":null},{"name":"Military: Tanks & APCs","bonus":null,"choose_group":null},{"name":"Sensory Equipment","bonus":null,"choose_group":null}]',
   NULL, 'Only for the Military, Military Specialist and Trade School educational levels (p.27).', 'import', 'Beyond the Supernatural (1st edition) p.28');
INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('Pilot Advanced', 'beyond-the-supernatural', 'pilot advanced',
   '[{"name":"Navigation: Stellar","bonus":null,"choose_group":null},{"name":"Navigation","bonus":null,"choose_group":null},{"name":"Sensory Equipment","bonus":null,"choose_group":null},{"name":"Weapon Systems","bonus":null,"choose_group":null},{"name":"Helicopter","bonus":null,"choose_group":1},{"name":"Military: Combat Helicopter","bonus":null,"choose_group":1},{"name":"Jet Aircraft","bonus":null,"choose_group":1},{"name":"Military: Jet Fighters","bonus":null,"choose_group":1},{"name":"Space Shuttle","bonus":null,"choose_group":1}]',
   '[{"group":1,"count":2}]', 'Only for the Military, Military Specialist, Trade School and Doctorate educational levels (p.27).', 'import', 'Beyond the Supernatural (1st edition) p.28');
INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('Physical', 'beyond-the-supernatural', 'physical',
   '[{"name":"Hand to Hand: Basic","bonus":null,"choose_group":1},{"name":"Hand to Hand: Expert","bonus":null,"choose_group":1},{"name":"Hand to Hand: Martial Arts","bonus":null,"choose_group":1},{"name":"Acrobatics","bonus":null,"choose_group":1},{"name":"W.P. Archery","bonus":null,"choose_group":1},{"name":"Athletics (general)","bonus":null,"choose_group":1},{"name":"Body Building & Weight Lifting","bonus":null,"choose_group":1},{"name":"Boxing","bonus":null,"choose_group":1},{"name":"Climbing","bonus":null,"choose_group":1},{"name":"Fencing","bonus":null,"choose_group":1},{"name":"Gymnastics","bonus":null,"choose_group":1},{"name":"Prowl","bonus":null,"choose_group":1},{"name":"Running","bonus":null,"choose_group":1},{"name":"Swimming","bonus":null,"choose_group":1},{"name":"Swimming Advanced","bonus":null,"choose_group":1},{"name":"Wrestling","bonus":null,"choose_group":1}]',
   '[{"group":1,"count":4}]', 'Only one Hand to Hand skill in all (p.27); Expert and Martial Arts each count as two skills (pp.35-36).', 'import', 'Beyond the Supernatural (1st edition) p.28');
INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('Science', 'beyond-the-supernatural', 'science',
   '[{"name":"Computer Operation","bonus":null,"choose_group":null},{"name":"Anthropology","bonus":null,"choose_group":1},{"name":"Archaeology","bonus":null,"choose_group":1},{"name":"Astronomy","bonus":null,"choose_group":1},{"name":"Astrophysics","bonus":null,"choose_group":1},{"name":"Biology","bonus":null,"choose_group":1},{"name":"Botany","bonus":null,"choose_group":1},{"name":"Chemistry","bonus":null,"choose_group":1},{"name":"Chemistry ' || char(8212) || ' Analytical","bonus":null,"choose_group":1},{"name":"Chemistry: Pharmaceutical","bonus":null,"choose_group":1},{"name":"Mathematics: Basic","bonus":null,"choose_group":1},{"name":"Mathematics: Advanced","bonus":null,"choose_group":1},{"name":"Psychology","bonus":null,"choose_group":1},{"name":"Psychotherapy","bonus":null,"choose_group":1}]',
   '[{"group":1,"count":5}]', NULL, 'import', 'Beyond the Supernatural (1st edition) p.28');
INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('Stage Magic', 'beyond-the-supernatural', 'stage magic',
   '[{"name":"Concealment","bonus":null,"choose_group":1},{"name":"Detect Concealment","bonus":null,"choose_group":1},{"name":"Disguise","bonus":null,"choose_group":1},{"name":"Escape Artist","bonus":null,"choose_group":1},{"name":"Palming","bonus":null,"choose_group":1},{"name":"Pick Locks","bonus":null,"choose_group":1},{"name":"Pick Pockets","bonus":null,"choose_group":1},{"name":"Sleight of Hand","bonus":null,"choose_group":1},{"name":"Contortionist","bonus":null,"choose_group":1},{"name":"Juggling","bonus":null,"choose_group":1}]',
   '[{"group":1,"count":5}]', 'Only for the Trade School or On The Job Training educational level (p.27). Sleight of Hand counts as two skills. Bases taken here (p.39): Concealment 25%, Detect Concealment 35%, Disguise 35%, Escape Artist 35%, Palming 30%, Pick Locks 37%, Pick Pockets 40%.', 'import', 'Beyond the Supernatural (1st edition) p.28');
INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('Technical', 'beyond-the-supernatural', 'technical',
   '[{"name":"Art","bonus":null,"choose_group":1},{"name":"History","bonus":null,"choose_group":1},{"name":"Journalism","bonus":null,"choose_group":1},{"name":"Lore: Demons & Monsters","bonus":null,"choose_group":1},{"name":"Lore: Ghosts and Faeries","bonus":null,"choose_group":1},{"name":"Lore: Geomancy or Lines of Power","bonus":null,"choose_group":1},{"name":"Lore: Religion","bonus":null,"choose_group":1},{"name":"Photography","bonus":null,"choose_group":1},{"name":"Research","bonus":null,"choose_group":1},{"name":"Creative Writing","bonus":null,"choose_group":1}]',
   '[{"group":1,"count":5}]', 'Any Technical skill except Language.', 'import', 'Beyond the Supernatural (1st edition) p.28');
INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('W.P. Ancient Weapons', 'beyond-the-supernatural', 'weapon proficiencies',
   '[{"name":"W.P. Blunt","bonus":null,"choose_group":1},{"name":"W.P. Chain","bonus":null,"choose_group":1},{"name":"W.P. Knife","bonus":null,"choose_group":1},{"name":"W.P. Sword","bonus":null,"choose_group":1},{"name":"W.P. Staff","bonus":null,"choose_group":1}]',
   '[{"group":1,"count":3}]', 'The candidates are the list on p.31; W.P. Targeting is described on p.41 but not listed.', 'import', 'Beyond the Supernatural (1st edition) p.28');
INSERT OR IGNORE INTO named_skill_programs (name, system, kind, skills, choose, note, source, source_book) VALUES
  ('W.P. Modern Weapons', 'beyond-the-supernatural', 'weapon proficiencies',
   '[{"name":"W.P. Revolver","bonus":null,"choose_group":1},{"name":"W.P. Automatic Pistol","bonus":null,"choose_group":1},{"name":"W.P. Automatic and Semi-automatic Rifles","bonus":null,"choose_group":1},{"name":"W.P. Rifles","bonus":null,"choose_group":1},{"name":"W.P. Submachine-Gun","bonus":null,"choose_group":1},{"name":"W.P. Heavy Military Weapons","bonus":null,"choose_group":1},{"name":"W.P. Energy Pistol","bonus":null,"choose_group":1},{"name":"W.P. Energy Rifle","bonus":null,"choose_group":1}]',
   '[{"group":1,"count":3}]', 'The two energy W.P.s are only for the Military, Military Specialist and Trade School educational levels (p.31).', 'import', 'Beyond the Supernatural (1st edition) p.28');

-- Read the result back.
SELECT 'the 17 programs are in' AS assertion, count(*) AS got, 17 AS want
  FROM named_skill_programs WHERE system = 'beyond-the-supernatural';
SELECT 'every skill they name is a skills row' AS assertion, count(*) AS got, 138 AS want
  FROM named_skill_programs p, json_each(p.skills) j
  JOIN skills s ON s.name = json_extract(j.value, '$.name')
 WHERE p.system = 'beyond-the-supernatural';
SELECT 'every choose group offers at least its count' AS assertion, count(*) AS got, 12 AS want
  FROM named_skill_programs p, json_each(p.choose) c
 WHERE p.system = 'beyond-the-supernatural'
   AND (SELECT count(*) FROM json_each(p.skills) j
         WHERE json_extract(j.value, '$.choose_group') = json_extract(c.value, '$.group'))
       >= json_extract(c.value, '$.count');

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~775-beyond-the-supernatural-skill-programs.sql');
