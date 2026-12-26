-- The Latent Psychic's P.P.E. purchases and its power a level from 3, Beyond the Supernatural p.53-54
-- 1 class, each replaced whole: bts-latent-psychic.
--
-- One-off data script, run once per environment. NOT a migration - it changes
-- rows, not schema.
--
--   node scripts/d1-apply.mjs --local apps/character-creator/db/fix-bts-latent-psychic-purchases.sql
--
-- Written by scripts/class-fix-sql.mjs. Each UPDATE is guarded on a sentence
-- of the text it replaces (or on the absence of a string only the new text
-- has) AND on the old text's exact length, so it cannot fire
-- against a row edited since, and a second run is a no-op. Every markdown
-- parsed clean before this was written.

-- == bts-latent-psychic ==
UPDATE imported_classes
   SET markdown = '---
id: bts-latent-psychic
name: "Latent Psychic"
system: beyond-the-supernatural
source_book: "Beyond the Supernatural (1st edition) p.53-54"
category: rcc
tags: []
men_of_arms: false
xp_table: [0, 2101, 4201, 8401, 17201, 25401, 35801, 51001, 71201, 96401, 131601, 181801, 232001, 282201, 342401]
ppe_base: "4d6+10"
ppe_purchases:
  keep: half
  options:
    - { kind: isp, name: "I.S.P.", ppe: 1, isp: 4 }
psionics:
  type: "major"
  isp_from_ppe: { multiplier: 1, per_level: "2d6" }
  save_target: { closed: 10, open: 15 }
  powers_starting: 0
  powers_schedule:
    - { level: 3, count: 1, from: ["Alter Aura", "Astral Projection", "Bio-Manipulation (the evil eye)", "Clairvoyance", "Death Trance", "Divination", "Ectoplasm", "Electrokinesis", "Empathic Transmission", "Empathy", "Hydrokinesis", "Impervious to Cold", "Impervious to Fire", "Impervious to Poison/Toxin", "Levitation", "Meditation", "Mediumship/Clairsentience", "Mind Block", "Object Read (Psychometry)", "Presence Sense", "Pyrokinesis", "Resist Fatigue", "Resist Hunger", "Resist Thirst", "See Aura", "See The Invisible", "Sense Evil", "Sense Magic", "Sixth Sense", "Speed Reading", "Suggestion (Hypnosis)", "Summon Inner Strength", "Telekinesis", "Telepathy", "Total Recall"], note: "Bought: only if the spending half still covers its P.P.E. price." }
    - { level: 4, count: 1, from: ["Alter Aura", "Astral Projection", "Bio-Manipulation (the evil eye)", "Clairvoyance", "Death Trance", "Divination", "Ectoplasm", "Electrokinesis", "Empathic Transmission", "Empathy", "Hydrokinesis", "Impervious to Cold", "Impervious to Fire", "Impervious to Poison/Toxin", "Levitation", "Meditation", "Mediumship/Clairsentience", "Mind Block", "Object Read (Psychometry)", "Presence Sense", "Pyrokinesis", "Resist Fatigue", "Resist Hunger", "Resist Thirst", "See Aura", "See The Invisible", "Sense Evil", "Sense Magic", "Sixth Sense", "Speed Reading", "Suggestion (Hypnosis)", "Summon Inner Strength", "Telekinesis", "Telepathy", "Total Recall"], note: "Bought: only if the spending half still covers its P.P.E. price." }
    - { level: 5, count: 1, from: ["Alter Aura", "Astral Projection", "Bio-Manipulation (the evil eye)", "Clairvoyance", "Death Trance", "Divination", "Ectoplasm", "Electrokinesis", "Empathic Transmission", "Empathy", "Hydrokinesis", "Impervious to Cold", "Impervious to Fire", "Impervious to Poison/Toxin", "Levitation", "Meditation", "Mediumship/Clairsentience", "Mind Block", "Object Read (Psychometry)", "Presence Sense", "Pyrokinesis", "Resist Fatigue", "Resist Hunger", "Resist Thirst", "See Aura", "See The Invisible", "Sense Evil", "Sense Magic", "Sixth Sense", "Speed Reading", "Suggestion (Hypnosis)", "Summon Inner Strength", "Telekinesis", "Telepathy", "Total Recall"], note: "Bought: only if the spending half still covers its P.P.E. price." }
    - { level: 6, count: 1, from: ["Alter Aura", "Astral Projection", "Bio-Manipulation (the evil eye)", "Clairvoyance", "Death Trance", "Divination", "Ectoplasm", "Electrokinesis", "Empathic Transmission", "Empathy", "Hydrokinesis", "Impervious to Cold", "Impervious to Fire", "Impervious to Poison/Toxin", "Levitation", "Meditation", "Mediumship/Clairsentience", "Mind Block", "Object Read (Psychometry)", "Presence Sense", "Pyrokinesis", "Resist Fatigue", "Resist Hunger", "Resist Thirst", "See Aura", "See The Invisible", "Sense Evil", "Sense Magic", "Sixth Sense", "Speed Reading", "Suggestion (Hypnosis)", "Summon Inner Strength", "Telekinesis", "Telepathy", "Total Recall"], note: "Bought: only if the spending half still covers its P.P.E. price." }
    - { level: 7, count: 1, from: ["Alter Aura", "Astral Projection", "Bio-Manipulation (the evil eye)", "Clairvoyance", "Death Trance", "Divination", "Ectoplasm", "Electrokinesis", "Empathic Transmission", "Empathy", "Hydrokinesis", "Impervious to Cold", "Impervious to Fire", "Impervious to Poison/Toxin", "Levitation", "Meditation", "Mediumship/Clairsentience", "Mind Block", "Object Read (Psychometry)", "Presence Sense", "Pyrokinesis", "Resist Fatigue", "Resist Hunger", "Resist Thirst", "See Aura", "See The Invisible", "Sense Evil", "Sense Magic", "Sixth Sense", "Speed Reading", "Suggestion (Hypnosis)", "Summon Inner Strength", "Telekinesis", "Telepathy", "Total Recall"], note: "Bought: only if the spending half still covers its P.P.E. price." }
    - { level: 8, count: 1, from: ["Alter Aura", "Astral Projection", "Bio-Manipulation (the evil eye)", "Clairvoyance", "Death Trance", "Divination", "Ectoplasm", "Electrokinesis", "Empathic Transmission", "Empathy", "Hydrokinesis", "Impervious to Cold", "Impervious to Fire", "Impervious to Poison/Toxin", "Levitation", "Meditation", "Mediumship/Clairsentience", "Mind Block", "Object Read (Psychometry)", "Presence Sense", "Pyrokinesis", "Resist Fatigue", "Resist Hunger", "Resist Thirst", "See Aura", "See The Invisible", "Sense Evil", "Sense Magic", "Sixth Sense", "Speed Reading", "Suggestion (Hypnosis)", "Summon Inner Strength", "Telekinesis", "Telepathy", "Total Recall"], note: "Bought: only if the spending half still covers its P.P.E. price." }
    - { level: 9, count: 1, from: ["Alter Aura", "Astral Projection", "Bio-Manipulation (the evil eye)", "Clairvoyance", "Death Trance", "Divination", "Ectoplasm", "Electrokinesis", "Empathic Transmission", "Empathy", "Hydrokinesis", "Impervious to Cold", "Impervious to Fire", "Impervious to Poison/Toxin", "Levitation", "Meditation", "Mediumship/Clairsentience", "Mind Block", "Object Read (Psychometry)", "Presence Sense", "Pyrokinesis", "Resist Fatigue", "Resist Hunger", "Resist Thirst", "See Aura", "See The Invisible", "Sense Evil", "Sense Magic", "Sixth Sense", "Speed Reading", "Suggestion (Hypnosis)", "Summon Inner Strength", "Telekinesis", "Telepathy", "Total Recall"], note: "Bought: only if the spending half still covers its P.P.E. price." }
    - { level: 10, count: 1, from: ["Alter Aura", "Astral Projection", "Bio-Manipulation (the evil eye)", "Clairvoyance", "Death Trance", "Divination", "Ectoplasm", "Electrokinesis", "Empathic Transmission", "Empathy", "Hydrokinesis", "Impervious to Cold", "Impervious to Fire", "Impervious to Poison/Toxin", "Levitation", "Meditation", "Mediumship/Clairsentience", "Mind Block", "Object Read (Psychometry)", "Presence Sense", "Pyrokinesis", "Resist Fatigue", "Resist Hunger", "Resist Thirst", "See Aura", "See The Invisible", "Sense Evil", "Sense Magic", "Sixth Sense", "Speed Reading", "Suggestion (Hypnosis)", "Summon Inner Strength", "Telekinesis", "Telepathy", "Total Recall"], note: "Bought: only if the spending half still covers its P.P.E. price." }
    - { level: 11, count: 1, from: ["Alter Aura", "Astral Projection", "Bio-Manipulation (the evil eye)", "Clairvoyance", "Death Trance", "Divination", "Ectoplasm", "Electrokinesis", "Empathic Transmission", "Empathy", "Hydrokinesis", "Impervious to Cold", "Impervious to Fire", "Impervious to Poison/Toxin", "Levitation", "Meditation", "Mediumship/Clairsentience", "Mind Block", "Object Read (Psychometry)", "Presence Sense", "Pyrokinesis", "Resist Fatigue", "Resist Hunger", "Resist Thirst", "See Aura", "See The Invisible", "Sense Evil", "Sense Magic", "Sixth Sense", "Speed Reading", "Suggestion (Hypnosis)", "Summon Inner Strength", "Telekinesis", "Telepathy", "Total Recall"], note: "Bought: only if the spending half still covers its P.P.E. price." }
    - { level: 12, count: 1, from: ["Alter Aura", "Astral Projection", "Bio-Manipulation (the evil eye)", "Clairvoyance", "Death Trance", "Divination", "Ectoplasm", "Electrokinesis", "Empathic Transmission", "Empathy", "Hydrokinesis", "Impervious to Cold", "Impervious to Fire", "Impervious to Poison/Toxin", "Levitation", "Meditation", "Mediumship/Clairsentience", "Mind Block", "Object Read (Psychometry)", "Presence Sense", "Pyrokinesis", "Resist Fatigue", "Resist Hunger", "Resist Thirst", "See Aura", "See The Invisible", "Sense Evil", "Sense Magic", "Sixth Sense", "Speed Reading", "Suggestion (Hypnosis)", "Summon Inner Strength", "Telekinesis", "Telepathy", "Total Recall"], note: "Bought: only if the spending half still covers its P.P.E. price." }
    - { level: 13, count: 1, from: ["Alter Aura", "Astral Projection", "Bio-Manipulation (the evil eye)", "Clairvoyance", "Death Trance", "Divination", "Ectoplasm", "Electrokinesis", "Empathic Transmission", "Empathy", "Hydrokinesis", "Impervious to Cold", "Impervious to Fire", "Impervious to Poison/Toxin", "Levitation", "Meditation", "Mediumship/Clairsentience", "Mind Block", "Object Read (Psychometry)", "Presence Sense", "Pyrokinesis", "Resist Fatigue", "Resist Hunger", "Resist Thirst", "See Aura", "See The Invisible", "Sense Evil", "Sense Magic", "Sixth Sense", "Speed Reading", "Suggestion (Hypnosis)", "Summon Inner Strength", "Telekinesis", "Telepathy", "Total Recall"], note: "Bought: only if the spending half still covers its P.P.E. price." }
    - { level: 14, count: 1, from: ["Alter Aura", "Astral Projection", "Bio-Manipulation (the evil eye)", "Clairvoyance", "Death Trance", "Divination", "Ectoplasm", "Electrokinesis", "Empathic Transmission", "Empathy", "Hydrokinesis", "Impervious to Cold", "Impervious to Fire", "Impervious to Poison/Toxin", "Levitation", "Meditation", "Mediumship/Clairsentience", "Mind Block", "Object Read (Psychometry)", "Presence Sense", "Pyrokinesis", "Resist Fatigue", "Resist Hunger", "Resist Thirst", "See Aura", "See The Invisible", "Sense Evil", "Sense Magic", "Sixth Sense", "Speed Reading", "Suggestion (Hypnosis)", "Summon Inner Strength", "Telekinesis", "Telepathy", "Total Recall"], note: "Bought: only if the spending half still covers its P.P.E. price." }
    - { level: 15, count: 1, from: ["Alter Aura", "Astral Projection", "Bio-Manipulation (the evil eye)", "Clairvoyance", "Death Trance", "Divination", "Ectoplasm", "Electrokinesis", "Empathic Transmission", "Empathy", "Hydrokinesis", "Impervious to Cold", "Impervious to Fire", "Impervious to Poison/Toxin", "Levitation", "Meditation", "Mediumship/Clairsentience", "Mind Block", "Object Read (Psychometry)", "Presence Sense", "Pyrokinesis", "Resist Fatigue", "Resist Hunger", "Resist Thirst", "See Aura", "See The Invisible", "Sense Evil", "Sense Magic", "Sixth Sense", "Speed Reading", "Suggestion (Hypnosis)", "Summon Inner Strength", "Telekinesis", "Telepathy", "Total Recall"], note: "Bought: only if the spending half still covers its P.P.E. price." }
bonuses:
  saves: { horror_factor: 1, possession: 1, spell_magic: 1, ritual_magic: 1 }
special_abilities:
  - { name: "Minor Sensitive (01-20): Death Trance", description: "2 I.S.P. as a Sensitive power (printed 85).", psionics: { type: "major", powers: ["Death Trance"] } }
  - { name: "Minor Sensitive (21-35): Meditation", description: "Restores 4 I.S.P. per full hour.", psionics: { type: "major", powers: ["Meditation"] } }
  - { name: "Minor Sensitive (36-51): Mind Block", description: "Grants Mind Block.", psionics: { type: "major", powers: ["Mind Block"] } }
  - { name: "Minor Sensitive (52-67): Sense Evil", description: "Grants Sense Evil.", psionics: { type: "major", powers: ["Sense Evil"] } }
  - { name: "Minor Sensitive (68-83): Sense Magic", description: "Grants Sense Magic.", psionics: { type: "major", powers: ["Sense Magic"] } }
  - { name: "Minor Sensitive (84-00): Sixth Sense", description: "Grants Sixth Sense.", psionics: { type: "major", powers: ["Sixth Sense"] } }
  - { choose: 1, from: ["Minor Sensitive (01-20): Death Trance", "Minor Sensitive (21-35): Meditation", "Minor Sensitive (36-51): Mind Block", "Minor Sensitive (52-67): Sense Evil", "Minor Sensitive (68-83): Sense Magic", "Minor Sensitive (84-00): Sixth Sense"] }
  - { name: "Major Sensitive (01-11): Astral Projection", description: "Grants Astral Projection.", psionics: { type: "major", powers: ["Astral Projection"] } }
  - { name: "Major Sensitive (12-22): Clairvoyance", description: "Grants Clairvoyance.", psionics: { type: "major", powers: ["Clairvoyance"] } }
  - { name: "Major Sensitive (23-33): Divination", description: "Grants Divination.", psionics: { type: "major", powers: ["Divination"] } }
  - { name: "Major Sensitive (34-44): Empathy", description: "Grants Empathy.", psionics: { type: "major", powers: ["Empathy"] } }
  - { name: "Major Sensitive (45-55): Mediumship", description: "Grants Mediumship/Clairsentience.", psionics: { type: "major", powers: ["Mediumship/Clairsentience"] } }
  - { name: "Major Sensitive (56-66): Object Read", description: "Grants Object Read (Psychometry).", psionics: { type: "major", powers: ["Object Read (Psychometry)"] } }
  - { name: "Major Sensitive (67-77): See Aura", description: "Grants See Aura.", psionics: { type: "major", powers: ["See Aura"] } }
  - { name: "Major Sensitive (78-88): Speed Reading", description: "Grants Speed Reading.", psionics: { type: "major", powers: ["Speed Reading"] } }
  - { name: "Major Sensitive (89-00): Total Recall", description: "Grants Total Recall.", psionics: { type: "major", powers: ["Total Recall"] } }
  - { choose: 1, from: ["Major Sensitive (01-11): Astral Projection", "Major Sensitive (12-22): Clairvoyance", "Major Sensitive (23-33): Divination", "Major Sensitive (34-44): Empathy", "Major Sensitive (45-55): Mediumship", "Major Sensitive (56-66): Object Read", "Major Sensitive (67-77): See Aura", "Major Sensitive (78-88): Speed Reading", "Major Sensitive (89-00): Total Recall"] }
  - { name: "Physical Power (01-14): Ectoplasm", description: "Grants Ectoplasm.", psionics: { type: "major", powers: ["Ectoplasm"] } }
  - { name: "Physical Power (15-26): Hydrokinesis", description: "Grants Hydrokinesis.", psionics: { type: "major", powers: ["Hydrokinesis"] } }
  - { name: "Physical Power (27-39): Impervious to Cold", description: "Grants Impervious to Cold.", psionics: { type: "major", powers: ["Impervious to Cold"] } }
  - { name: "Physical Power (40-52): Impervious to Fire", description: "Grants Impervious to Fire.", psionics: { type: "major", powers: ["Impervious to Fire"] } }
  - { name: "Physical Power (53-64): Levitation", description: "Grants Levitation.", psionics: { type: "major", powers: ["Levitation"] } }
  - { name: "Physical Power (65-76): Resist Fatigue", description: "Grants Resist Fatigue.", psionics: { type: "major", powers: ["Resist Fatigue"] } }
  - { name: "Physical Power (77-88): Resist Hunger", description: "Grants Resist Hunger.", psionics: { type: "major", powers: ["Resist Hunger"] } }
  - { name: "Physical Power (89-00): Summon Inner Strength", description: "Grants Summon Inner Strength.", psionics: { type: "major", powers: ["Summon Inner Strength"] } }
  - { choose: 1, from: ["Physical Power (01-14): Ectoplasm", "Physical Power (15-26): Hydrokinesis", "Physical Power (27-39): Impervious to Cold", "Physical Power (40-52): Impervious to Fire", "Physical Power (53-64): Levitation", "Physical Power (65-76): Resist Fatigue", "Physical Power (77-88): Resist Hunger", "Physical Power (89-00): Summon Inner Strength"] }
  - { name: "Psychic Character Class", description: "A P.C.C. is layered over an ordinary human''s education and occupation, not an occupation itself (printed 13). Skills come from the Educational Level." }
  - { name: "First Three Powers", description: "The book rolls percentile dice once on each of the three tables of printed 54; the numbers beside each name are its band. They cost no P.P.E." }
  - { name: "Divided P.P.E.", description: "Half the P.P.E. total is the permanent base and can never buy anything; the other half is for spending. An odd total rounds up to the next even number first. I.S.P. is figured from the total before it is divided." }
  - { name: "Developing Powers", description: "From level 3, one more power may be bought at each new level with the spending half, until it is spent, from any the Psychic Sensitive (printed 73) or Physical Psychic (printed 66) can buy, at the P.P.E. price printed there. The two lists differ on two: Summon Inner Strength is 4 for a Sensitive and 2 for a Physical Psychic, Total Recall 4 and 3. I.S.P. may be bought instead of a power, 4 for each P.P.E. point." }
  - { name: "Recovering I.S.P.", description: "2 I.S.P. per full hour of rest or sleep, or 4 per hour of meditation, only if the character has the Meditation power." }
  - { name: "Opening Oneself to the Supernatural", description: "Must open up to use a sensing ability or Mediumship/Clairsentience. While open, senses supernatural evil within 100 feet (30.5 m), saves vs psychic attack on 15 or higher, loses initiative and one melee attack, and attracts psychic vampires and ghosts." }
  - { name: "Psychic Combat", description: "Psychic attacks per melee equal physical attacks per melee. Any melee in which psychic powers are used costs the initiative and one attack or action, however many powers are used, and the save vs psychic attack is then 15 or higher." }
  - { name: "Sensed by Evil", description: "Supernatural evil can sense the character''s presence as that of a psychic sensitive." }
extraction_notes: "Read off renders of printed 20, 53 and 54. Every table band is as printed. The powers bought from level 3 are one pick a level from the combined lists of printed 66 and 73, and their P.P.E. price is not charged; see BOOK-INGEST-AUDIT.md F251. The page prints the I.S.P. purchase as the alternative to a new power, so its place is level 3 and later; it is stored as a purchase at creation, the only time one is priced. Which price holds for the two powers the lists price differently is not printed. The three tables are printed on 54. The sensing range is 100 feet in both places; the bonus list converts it to 91.5 m and the text to 30.5 m, which is the right one. Saves vs magic are unqualified and stored for spells and rituals both. S.D.C. is by background (printed 10) and money by table (printed 15-16)."
---

## Lore

A psychic whose powers never settled on one focus. The character has a little of the Psychic Sensitive and a little of the Physical Psychic, can learn to work a Psi-Mechanic''s devices, and keeps developing new abilities with experience. Usually inquisitive and full of life, if a little insecure.
',
       updated_at = datetime('now')
 WHERE class_id = 'bts-latent-psychic'
   AND instr(markdown, 'The powers bought from level 3 are prose') > 0
   AND length(markdown) = 7466;

-- Read the result back. A guard that matched nothing must fail here, not pass.
SELECT 'all 1 classes carry their new text' AS assertion, count(*) AS got, 1 AS want
  FROM imported_classes
 WHERE (class_id = 'bts-latent-psychic' AND instr(markdown, 'powers_schedule:') > 0);
SELECT 'none still carries the sentence it replaced' AS assertion, count(*) AS got, 0 AS want
  FROM imported_classes
 WHERE (class_id = 'bts-latent-psychic' AND instr(markdown, 'The powers bought from level 3 are prose') > 0);
SELECT 'no CR in any of them' AS assertion, count(*) AS got, 0 AS want
  FROM imported_classes
 WHERE class_id IN ('bts-latent-psychic') AND instr(markdown, char(13)) > 0;

-- Records this run. See db/migrations/024-data-script-runs.sql.
INSERT INTO data_script_runs (filename) VALUES ('fix-bts-latent-psychic-purchases.sql');
