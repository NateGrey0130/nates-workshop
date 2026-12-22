-- Mystic China: ten skills no game held, for Ninjas & Superspies (p.10-13, 34, 42, 68)
-- 10 skills rows.
--
-- One-off data script, run once per environment. NOT a migration - it adds
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/~694-mystic-china-skills.sql
--
-- Written by scripts/rows-sql.mjs from 1 worker file(s). Every value is
-- printable ASCII and every row cites its book. Rows are keyed on their
-- portable identity, never an id; a row already held is left as it is.
-- Mystic China (1995, the Ninjas & Superspies sourcebook, slug mystic-china;
-- not Rifts China 1 or 2) prints its skill list on p.9-13 (cache p010-p014,
-- page_offset 1; folios 9 to 13, 34, 42 and 68 confirmed on a 110 dpi render) and
-- four more skills inside class and weapon text: W.P. Shen Biau (p.34), W.P.
-- Demon Snare and Arm Wrestling (p.42), Read/Acquire Magic (p.68). Every
-- figure below was read off a render.
--
-- The 45 names were diffed against production on 2026-12-22
-- (catalog-diff.mjs --remote --table skills --compare base,per_level): 24
-- matched, 4 disagreed on a base, 7 matched by an alias and 17 were missing.
-- Seven of the missing are held under another name (Artistic Calligraphy as
-- Calligraphy, Wei Qi or Go as Go, Chemistry - Chinese Alchemical as Chinese
-- Alchemy, Chinese History as History, Chinese, Language (Other Oriental) as
-- Language: Other, W.P. Polearm as W.P. Pole Arm, W.P. Crossbow as W.P. Cross
-- Bow) and are tagged by the next script. The ten below are the gaps. Chinese
-- Language & Literacy is kept apart from China 2's Literacy: Chinese and
-- Literacy: Ancient & Classical Chinese, as the survey's diff decided; it
-- stores Stage 2 (an O.C.C. skill) as its base and the other stages in its
-- note. W.P. Large Sword and W.P. Short Sword: no Ninjas & Superspies row
-- held either name that day, so this book writes them.
--
-- Each new row is tagged ["ninjas-and-superspies"] alone (Nate, 2026-12-20).

INSERT OR IGNORE INTO skills (name, category, base, base_formula, per_level, systems, source, source_book, note, bonuses, level_bonuses) VALUES
  ('Oriental Philosophies', 'Technical', 70, NULL, 2, '["ninjas-and-superspies"]', 'import', 'Mystic China p.12', 'One philosophy per selection, taken again for more: Taoism, Confucianism, Legalism or Chinese Buddhism; Shinto, Buddhism or Zen; or Tibetan Lore. The book marks it modified from Ninjas & Superspies.', NULL, NULL),
  ('Chinese Language & Literacy', 'Technical', 55, NULL, 5, '["ninjas-and-superspies"]', 'import', 'Mystic China p.11', 'Speaking, reading and writing Chinese, in four stages. Stage 1, Thousand Character Literacy, 40% +5%: taken as a secondary skill, one dialect. Stage 2, Chinese Literacy, 55% +5% (stored as the base): an O.C.C. skill or a native speaker, Mandarin and Cantonese. Stage 3, Advanced, 60% +5%: also one of Chinese Antiquarianism, Classical Studies, History or Mythology; cursive script and ancient texts with references. Stage 4, Classical, 60% +5%: also Classical Studies, History and Mythology; any script back to pre-dynastic pictographs. Held apart from Language: Chinese, Literacy: Chinese and Literacy: Ancient & Classical Chinese (Rifts China 2).', NULL, NULL),
  ('Chinese Calligraphic Codes & Code Breaking', 'Technical', 10, NULL, 2, '["ninjas-and-superspies"]', 'import', 'Mystic China p.10', 'A Chinese form of cryptography: altered or invented characters carrying cryptic historical and mythic references, so it draws on mythology, the literary classics and calligraphy styles.', NULL, NULL),
  ('W.P. Large Sword', 'Weapon Proficiencies', 0, NULL, 0, '["ninjas-and-superspies"]', 'import', 'Mystic China p.13', 'Combat skill with large swords.', NULL, '[{"level":1,"applies_when":"with a large sword","combat":{"strike":1}},{"level":2,"applies_when":"with a large sword","combat":{"parry":1}},{"level":3,"applies_when":"with a large sword","combat":{"strike":1,"parry":1}},{"level":5,"applies_when":"with a large sword","combat":{"parry":1}},{"level":5,"applies_when":"throwing a large sword","combat":{"strike":1}},{"level":6,"applies_when":"with a large sword","combat":{"strike":1}},{"level":7,"applies_when":"with a large sword","combat":{"parry":1}},{"level":9,"applies_when":"with a large sword","combat":{"strike":1,"parry":1}},{"level":10,"applies_when":"throwing a large sword","combat":{"strike":1}},{"level":11,"applies_when":"with a large sword","combat":{"parry":1}},{"level":12,"applies_when":"with a large sword","combat":{"strike":1}},{"level":14,"applies_when":"with a large sword","combat":{"parry":1}},{"level":14,"applies_when":"throwing a large sword","combat":{"strike":1}},{"level":15,"applies_when":"with a large sword","combat":{"strike":1}}]'),
  ('W.P. Short Sword', 'Weapon Proficiencies', 0, NULL, 0, '["ninjas-and-superspies"]', 'import', 'Mystic China p.13', 'Combat skill with short swords.', NULL, '[{"level":1,"applies_when":"with a short sword","combat":{"strike":1,"parry":1}},{"level":2,"applies_when":"throwing a short sword","combat":{"strike":1}},{"level":3,"applies_when":"with a short sword","combat":{"strike":1}},{"level":4,"applies_when":"with a short sword","combat":{"parry":1}},{"level":6,"applies_when":"with a short sword","combat":{"strike":1}},{"level":6,"applies_when":"throwing a short sword","combat":{"strike":1}},{"level":7,"applies_when":"with a short sword","combat":{"parry":1}},{"level":9,"applies_when":"with a short sword","combat":{"strike":1}},{"level":10,"applies_when":"throwing a short sword","combat":{"strike":1}},{"level":11,"applies_when":"with a short sword","combat":{"parry":1}},{"level":12,"applies_when":"with a short sword","combat":{"strike":1}},{"level":13,"applies_when":"throwing a short sword","combat":{"strike":1}},{"level":15,"applies_when":"with a short sword","combat":{"strike":1,"parry":1}}]'),
  ('W.P. Weapon Improvisation', 'Weapon Proficiencies', 0, NULL, 0, '["ninjas-and-superspies"]', 'import', 'Mystic China p.13', 'Turns any object into a weapon. An improvised weapon usually takes as much S.D.C. damage as it deals and falls apart after a melee round or two. Printed as Weapon Improvisation; the skill list names it W.P. Weapon Improvisation.', NULL, '[{"level":1,"note":"Pick one: +1 to strike, parry, damage, entangle or throw with an improvised weapon."},{"level":2,"applies_when":"with an improvised weapon","combat":{"damage_bonus":1}},{"level":2,"note":"+1 to throw or entangle with an improvised weapon."},{"level":3,"note":"+1 to strike or parry with an improvised weapon."},{"level":3,"note":"+1 to throw or entangle with an improvised weapon."},{"level":4,"applies_when":"with an improvised weapon","combat":{"damage_bonus":1}},{"level":5,"note":"+1 to throw or entangle with an improvised weapon."},{"level":6,"applies_when":"with an improvised weapon","combat":{"damage_bonus":1}},{"level":6,"note":"+1 to strike or parry with an improvised weapon."},{"level":6,"note":"+1 to throw or entangle with an improvised weapon."},{"level":8,"applies_when":"with an improvised weapon","combat":{"damage_bonus":1}},{"level":8,"note":"+1 to throw or entangle with an improvised weapon."},{"level":9,"note":"+1 to strike or parry with an improvised weapon."},{"level":9,"note":"+1 to throw or entangle with an improvised weapon."},{"level":10,"applies_when":"with an improvised weapon","combat":{"damage_bonus":1}},{"level":11,"note":"+1 to throw or entangle with an improvised weapon."},{"level":12,"applies_when":"with an improvised weapon","combat":{"damage_bonus":1}},{"level":12,"note":"+1 to strike or parry with an improvised weapon."},{"level":12,"note":"+1 to throw or entangle with an improvised weapon."},{"level":14,"applies_when":"with an improvised weapon","combat":{"damage_bonus":1}},{"level":14,"note":"+1 to throw or entangle with an improvised weapon."},{"level":15,"note":"+1 to strike or parry with an improvised weapon."},{"level":15,"note":"+1 to throw or entangle with an improvised weapon."}]'),
  ('W.P. Demon Snare', 'Weapon Proficiencies', 0, NULL, 0, '["ninjas-and-superspies"]', 'import', 'Mystic China p.42', 'Demon Hunter skill: a snare used only to entrap an opponent''s neck, wrist or ankle; it cannot parry and does no damage on impact, but pains susceptible demons as it tightens. Includes braiding snares from string, rope, cloth or leather. No bonus schedule is printed.', NULL, NULL),
  ('Arm Wrestling', 'Physical', 0, NULL, 0, '["ninjas-and-superspies"]', 'import', 'Mystic China p.42', 'Opposed 1D20 rolls; the winner must beat the other roll three times in a row, ties roll again. Every 3 points of P.S. above 16 is +1 to win. The skill adds +1 to win at levels 1, 5, 10 and 15. A Demon Hunter skill; another O.C.C. may take it as two skill selections.', NULL, NULL),
  ('Read/Acquire Magic', 'Technical', 25, NULL, 3, '["ninjas-and-superspies"]', 'import', 'Mystic China p.68', 'Wu Shih ability: reads magical scripts, Celestial Calligraphy included, to learn what a written spell or procedure does; a second roll casts a deciphered spell, and success adds it to the known spells.', NULL, NULL),
  ('W.P. Shen Biau', 'Weapon Proficiencies', 0, NULL, 0, '["ninjas-and-superspies"]', 'import', 'Mystic China p.34', 'The rope dart, printed unique to this weapon (1D6 damage).', NULL, '[{"level":1,"applies_when":"with a rope dart","combat":{"strike":1}},{"level":3,"applies_when":"with a rope dart","combat":{"strike":1}},{"level":6,"applies_when":"with a rope dart","combat":{"strike":1}},{"level":10,"applies_when":"with a rope dart","combat":{"strike":1}},{"level":15,"applies_when":"with a rope dart","combat":{"strike":1}}]');

-- Read the result back. This script asserts its OWN rows and nothing else.
SELECT 'all 10 skills rows are in' AS assertion, count(*) AS got, 10 AS want
  FROM skills WHERE name IN ('Oriental Philosophies', 'Chinese Language & Literacy', 'Chinese Calligraphic Codes & Code Breaking', 'W.P. Large Sword', 'W.P. Short Sword', 'W.P. Weapon Improvisation', 'W.P. Demon Snare', 'Arm Wrestling', 'Read/Acquire Magic', 'W.P. Shen Biau') AND source_book IS NOT NULL;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('~694-mystic-china-skills.sql');
