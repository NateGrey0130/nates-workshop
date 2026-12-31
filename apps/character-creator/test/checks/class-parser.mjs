// What js/parser.js reads out of a class's markdown: its exports by name, the
// language and literacy rows three consumers share, the three fixture files
// field by field, and the frontmatter it refuses rather than half-reads.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { LANGUAGE_OTHER, LITERACY_OTHER, isFamilyName, isRepeatableRow, otherRowFor, familySkillName }
  from '../../js/language-skills.js';
import { parseClassMarkdown, parseYaml } from '../../js/parser.js';
import * as ParserModule from '../../js/parser.js';
import { appDir, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Parser'];

function parseFile(name) {
  return parseClassMarkdown(readFileSync(join(appDir, 'test', 'fixtures', name), 'utf8'));
}

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Parser');

// parser.js re-exports from abilities, class-tags, combine and categories. The
// list is pinned by name so a re-export nothing imports (the four merge*
// helpers were one) cannot linger, and a new one has to be added here on purpose.
const PARSER_EXPORTS = ['ABILITY_GRANTS','CLASS_TAGS','MAX_AUTHORED_TAGS','OCC_GROUPS','OVERRIDES_RACE_KEYS',
  'POOL_BONUS_KEYS','RACE_NONE','SECOND_FORM_POOLS','SECOND_FORM_TRAIT_CATALOGS','SECONDARY_SKILL_NOTES','VARIANT_OVERRIDES',
  'abilityGroupAllowance','abilityGroupCounts','abilityGroupIndexFor','abilityGroupLevels','abilityGroupOwed',
  'abilityLevelGrants','abilityOccOptions','abilityOffersPsionics','abilityOptions','abilityProgressionAt',
  'abilityRollBands','abilityRollLimit','abilityRollMatches','abilityTouchesPool','applyAbilities',
  'applyAbilityPoolBases','applyOccSkillPenalty','applyVariant','bonusesFromSkills','categoryAllows','categoryBonus','categoryLabel',
  'categoryName','classSlotLabel','classTagInfo','classTags','combineClasses','isAbilityChoice','isAbilityDefinition',
  'isChoiceGroup','isDiceBonus','isGearChoice','isSignedDiceBonus','levelGrants','locateMessage','mosHeading','mosList',
  'namedByOnly','needsOccupation','normName','normalizeAbilities','occAllowedForRace',
  'occPenaltyEligible','occPenaltyExemptWanted','occSkillPenalty','pairedSkillCounts',
  'parseClassMarkdown','parseYaml','psionicsTableLeftRolling','raceAllowedForOcc','relatedFloorStatus',
  'relatedMinimums','rollAbilityTable','sdcBackgroundsFor','secondaryCategoriesFor','skillConditionalBonuses','skillGroupForPick','skillLevelNotes',
  'skillOptionName','suggestClassTags','sumBonusGroups','validateBonuses','validateMos','validateSkillEntries',
  'validateTotem'];
{
  const actual = Object.keys(ParserModule).sort();
  const extra = actual.filter((k) => !PARSER_EXPORTS.includes(k));
  const missing = PARSER_EXPORTS.filter((k) => !actual.includes(k));
  check('parser.js exports exactly the pinned names',
    !extra.length && !missing.length, `extra: ${extra.join(', ') || 'none'}; missing: ${missing.join(', ') || 'none'}`);
}

// Custom languages: three consumers (wizard, sheet, server validator) share
// these, so the rule is asserted here once rather than trusted three times.
check('familySkillName composes', familySkillName(LANGUAGE_OTHER, 'Spanish') === 'Language: Spanish');
check('familySkillName tolerates typed prefix',
  familySkillName(LANGUAGE_OTHER, 'language:  Orc') === 'Language: Orc');
check('familySkillName rejects blank', familySkillName(LANGUAGE_OTHER, '   ') === null
  && familySkillName(LANGUAGE_OTHER, 'Language:') === null);
check('isFamilyName covers the Language family',
  isFamilyName('Language: Elvish') && isFamilyName(LANGUAGE_OTHER) && !isFamilyName('Sign Language'));

// LITERACY is the second family, and it had no rule at all until now: the same
// row, for reading rather than speaking, treated as one ordinary skill.
check('and the Literacy family', isFamilyName('Literacy: Elven') && isFamilyName(LITERACY_OTHER));
check('but not the bare Literacy row', !isFamilyName('Literacy'));
check('familySkillName composes a written language',
  familySkillName(LITERACY_OTHER, 'Gobblely') === 'Literacy: Gobblely');
check('and tolerates the typed prefix there too',
  familySkillName(LITERACY_OTHER, 'literacy: Elven') === 'Literacy: Elven');
check('the Other rows are repeatable and their members are not',
  isRepeatableRow(LANGUAGE_OTHER) && isRepeatableRow(LITERACY_OTHER)
  && !isRepeatableRow('Language: Elven') && !isRepeatableRow('Literacy: Elven'));
// A member takes its numbers from ITS OWN family's row. Crossing them would
// price a written language off the spoken row, which is a different percentage.
check('each family resolves to its own Other row',
  otherRowFor('Language: Elven') === LANGUAGE_OTHER
  && otherRowFor('Literacy: Elven') === LITERACY_OTHER
  && otherRowFor('Boxing') === null);

// A FOURTH consumer: an occ_skills choice group. Seven classes say "two
// languages of choice" and were written as the whole Technical category,
// because the repeatable-row rule only ever reached the related/secondary
// picker. In a group the same row was a plain checkbox, so ticking it gave the
// character a skill named, literally, "Language: Other" - which two Priests of
// Light in production are carrying.
{
  const group = (line) => parseClassMarkdown([
    '---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', 'category: occ',
    'skills:', '  occ_skills:', '    ' + line,
    '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10)));

  // The count check has to KNOW the row is repeatable, or "three languages of
  // choice" cannot be written at all.
  check('a group may ask for more languages than the from list is long',
    group('- { choose: 3, from: ["Language: Other"], bonus: 30 }').errors.length === 0);
  check('and the same exemption does not loosen an ordinary from list',
    group('- { choose: 3, from: ["Boxing", "Prowl"] }').errors.length === 1);
  check('a mixed list carrying the repeatable row is exempt too',
    group('- { choose: 3, from: ["Language: Other", "Language: Dragonese"] }').errors.length === 0);

  // Both wizard controls have to apply the rule, and they are separate
  // functions: toggleSkill for related/secondary, toggleGroupPick for a group.
  const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  const fn = (name) => {
    const at = appSrc.indexOf(`function ${name}(`);
    return at < 0 ? '' : appSrc.slice(at, appSrc.indexOf('\n}\n', at));
  };
  check('toggleSkill prompts for the language', fn('toggleSkill').includes('isRepeatableRow'));
  check('and toggleGroupPick does too', fn('toggleGroupPick').includes('isRepeatableRow'));
  // The pick is stored under the language's OWN name, which has no catalog row
  // by design - so the resolver has to fall back, or it saves at 0% +0/lvl.
  check('resolveSkill falls back to the Other row for a named language',
    fn('resolveSkill').includes('isFamilyName') && fn('resolveSkill').includes('otherRowFor'));
  // Neither control may hardcode ONE family's row: the same rule covers spoken
  // languages and written ones, and hardcoding is how literacy was left out.
  for (const name of ['toggleSkill', 'toggleGroupPick', 'resolveSkill']) {
    check(`${name} names no single family's row`, !fn(name).includes('LANGUAGE_OTHER'),
      'use isRepeatableRow / otherRowFor');
  }

  // And no class may go back to offering a whole category for languages.
  const dbDir = join(appDir, 'db');
  const offending = readdirSync(dbDir).filter((f) => f.endsWith('.sql'))
    .filter((f) => readFileSync(join(dbDir, f), 'utf8').includes('no individual language rows'))
    .filter((f) => f > 'fix-language-picks.sql');
  check('no data script after the fix reintroduces the category offer',
    offending.length === 0, offending.join(', '));
}

const ck = parseFile('cyber-knight.md');
check('cyber-knight parses', ck.ok, JSON.stringify(ck.errors));
check('cyber-knight core fields', ck.data.id === 'cyber-knight' && ck.data.system === 'rifts' && ck.data.category === 'occ');
check('attribute_requirements map', ck.data.attribute_requirements?.ME === 12 && ck.data.attribute_requirements?.MA === 12);
check('occ_skills inline objects', ck.data.skills?.occ_skills?.length === 7 && ck.data.skills.occ_skills[0].name === 'Radio: Basic' && ck.data.skills.occ_skills[0].base === 40);
check('occ_related_skills count/categories', ck.data.skills?.occ_related_skills?.count === 6 && ck.data.skills.occ_related_skills.categories.includes('Espionage'));
check('equipment_starting', ck.data.equipment_starting?.length === 3 && ck.data.equipment_starting[0].item_id === 'ns-turbo-cyclone');
check('psionics block', ck.data.psionics?.type === 'major' && ck.data.psionics?.isp_base === '1d4x10+20');
check('special_abilities block-form list', ck.data.special_abilities?.length === 2 && ck.data.special_abilities[0].name === 'Psi-Sword');
check('level_progression', ck.data.level_progression?.length === 3 && ck.data.level_progression[2].grants.length === 2);
check('lore + gm_notes sections', !!ck.data.lore?.includes('Cyber-Knights') && !!ck.data.gm_notes?.includes('Code of Chivalry'));

const lb = parseFile('long-bowman.md');
check('long-bowman parses', lb.ok, JSON.stringify(lb.errors));
check('palladium-fantasy system', lb.data.system === 'palladium-fantasy' && lb.data.category === 'occ');
check('secondary_skills count', lb.data.skills?.secondary_skills?.count === 4);

const dh = parseFile('dragon-hatchling.md');
check('dragon-hatchling parses', dh.ok, JSON.stringify(dh.errors));
check('rcc category', dh.data.category === 'rcc');
check('attribute_dice map', dh.data.attribute_dice?.PS === '4d6+12');
check('mdc_base + magic block', dh.data.mdc_base === '1d4x100' && dh.data.magic?.spell_levels_allowed?.length === 2);
check('natural_abilities', dh.data.natural_abilities?.length === 4);
check('restrictions scalar list', dh.data.restrictions?.length === 2);

// Quoted scalars. The two YAML styles escape differently, and stripping the
// outer pair without unescaping left backslashes in the value — reachable from
// book text, which quotes things often enough to matter.
check('a double-quoted string is unescaped', (() => {
  const y = parseYaml('a: "Adult: the \\"big\\" one"\nb: "back\\\\slash"');
  return y.a === 'Adult: the "big" one' && y.b === 'back\\slash';
})());
check('a single-quoted string doubles its quote instead',
  parseYaml("a: 'it''s here'").a === "it's here");
check('an unquoted string is untouched', parseYaml('a: plain value').a === 'plain value');
check('a lone quote character is not treated as quoting', parseYaml('a: "').a === '"');

// Invalid input must be rejected, not silently accepted.
const bad = parseClassMarkdown('---\nname: Nameless\nsystem: gurps\ncategory: occ\n---\nbody');
check('invalid file rejected', !bad.ok && bad.errors.some((e) => e.includes('id')) && bad.errors.some((e) => e.includes('system')));
const noFm = parseClassMarkdown('# just markdown, no frontmatter');
check('missing frontmatter rejected', !noFm.ok);

// A line at an indent no open block has. The block parser stops there, and the
// rest of the frontmatter used to be dropped without a word: the class came
// back `ok` with half its keys.
{
  const yamlError = (text) => {
    try { return 'parsed as ' + JSON.stringify(parseYaml(text)); } catch (e) { return e.message; }
  };
  const refuses = (label, text, line) => {
    const got = yamlError(text);
    check(label, !got.startsWith('parsed as') && got.includes(`"${line}"`), got);
  };
  refuses('a line indented past its map is refused, and named', 'a: 1\n b: 2\nc: 3', 'b: 2');
  refuses('a dedent to a level no open block has is refused', 'a:\n    b:\n        c: 1\n      d: 2\ne: 3', 'd: 2');
  refuses('a stray indent inside a list item is refused', 'a:\n  - x: 1\n     y: 2\n    z: 3\nb: 4', 'y: 2');

  const head = ['id: stray-indent', 'name: Stray Indent', 'system: rifts', 'source_book: Test', 'category: occ', 'hp_base: "1d6"'];
  const asClass = (lines) => parseClassMarkdown(`---\n${lines.join('\n')}\n---\nbody`);
  const straight = asClass(head);
  check('the control for the stray-indent class parses', straight.ok, JSON.stringify(straight.errors));
  const stray = asClass(head.map((l) => (l.startsWith('hp_base') ? ' ' + l : l)));
  check('a class with one top-level line indented by a space is refused, and the line named',
    !stray.ok && stray.errors.some((e) => e.includes('hp_base: "1d6"')), JSON.stringify(stray.errors));

  // An inline map used to drop a part with no `key:`, so an unquoted comma in a
  // number cost the value: 1,000,000 read back as 1.
  refuses('an inline map refuses a number split by its commas', 'cybernetics: { account: 1,000,000, max_items: 4 }', '000');
  refuses('an inline map refuses a part with no key', 'a: { b: 1, just text, c: 2 }', 'just text');
  refuses('a map inside an inline list refuses one too', 'a:\n  - [{ b: 1, loose }]', 'loose');
  refuses('an unclosed brace inside an inline map is refused', 'a: { b: 1, c: {d: 2 }', '{ b: 1, c: {d: 2 }');
  refuses('an inline map that never closes is refused', 'a: { b: 1', '{ b: 1');
  refuses('an inline list that never closes is refused', 'a: [1, 2', '[1, 2');
  refuses('a brace closed by a bracket is refused', 'a: { b: [1, 2} }', '{ b: [1, 2} }');
  refuses('one closing brace too many is refused', 'a: { b: 1 }}', '{ b: 1 }}');
  const reads = (label, text, want) => check(label, yamlError(text) === 'parsed as ' + JSON.stringify(want), yamlError(text));
  reads('a nested inline map still parses', 'a: { b: 1, c: { d: [2, 3] }, }', { a: { b: 1, c: { d: [2, 3] } } });
  reads('a quoted value keeps its comma and its brace', 'a: { note: "a, b {", n: 2 }', { a: { note: 'a, b {', n: 2 } });
  reads('an apostrophe in the last inline value still parses', "a: { n: 2, note: don't }", { a: { n: 2, note: "don't" } });
  reads('a block line keeps its commas', 'account: 1,000,000', { account: '1,000,000' });

  // A variant's added skills are the same list the class's own are, and only
  // the class's were ever validated.
  const withVariantSkills = (entry) => asClass([...head, 'variants:', '  - id: scout', '    name: Scout',
    `    skills_additional: { occ_skills: [${entry}] }`]);
  const goodVariant = withVariantSkills('{ name: Boxing, base: 0, per_level: 0 }');
  check('the control for a variant\'s added skills parses', goodVariant.ok, JSON.stringify(goodVariant.errors));
  for (const [label, entry] of [['that is not an object', '5'], ['with no name', '{ base: 30, per_level: 5 }']]) {
    const got = withVariantSkills(entry);
    check(`a variant's added skill ${label} is refused, and the variant named`,
      !got.ok && got.errors.some((e) => e.includes('variant "scout" skills_additional.occ_skills')),
      JSON.stringify(got.errors));
  }
}
}
