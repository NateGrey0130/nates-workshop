// Martial art forms (plan sys-04-ninjas-code, row 9): the `martial_arts` class
// key, and a held form's bonuses and level table reaching combat.
//
// Ninjas & Superspies p47-55 (how many forms a class studies, and from which),
// p81-83 (a Primary and a Secondary form never combine their bonuses) and
// p164-165 (a form's attacks are its own total, with no automatic two). The
// forms are the `martial_art_forms` catalog (migration 098); which ones a
// character holds is `characters.martial_arts` (migration 099).
//
// Three sections: the class key the parser accepts and refuses, the numbers
// a held form gives, read end to end through derive.js the way the sheet reads
// a class's, and what a character may choose (js/martial-forms.js, row 10),
// read through the create endpoint's validator too.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseClassMarkdown } from '../../js/parser.js';
import { bonusesFromSkills, combatPerForm, formLevelFrom, heldFormLevel, classFormLevel, combineClasses } from '../../js/combine.js';
import { oneHandToHand, holdsForm } from '../../js/hand-to-hand.js';
import { rollStartingPools, rollStartingChi } from '../../js/leveling.js';
import { CLASS_KEYS, CLASS_MERGE } from '../../js/class-keys.js';
import { classForms, formsOfSystem, formRow, formYears, heldYears, requirementsUnmet, requirementsText,
  formRefusal, primaryIsExclusive, martialArtsFindings, martialPowerBuckets, powerRefusal, grantedMartialPowers,
  martialPowerFindings, isAutomaticPower, powerIsEvilOnly, isEvilAlignment, picksAtLevel,
  martialPowerGrantsFor } from '../../js/martial-forms.js';
import { DatabaseSync } from 'node:sqlite';
import { powerGrantsFor, resolvePowerPicks, remainingPowerGrants }
  from '../../../../functions/api/character-creator/_lib/power-picks.js';
import { S as WS } from '../../js/wizard-state.js';
import { martialPowersPayload } from '../../js/wizard-payload.js';
import { validateCharacter } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { appDir, repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Martial art forms: the class key', 'Martial art forms: combat per form',
  'Martial art forms: what may be chosen', 'Martial art powers: the level-1 picks',
  'Martial art powers: banked at later levels'];

// derive.js is a classic script: evaluated against a stand-in global, as
// skill-rules.mjs does.
const deriveWindow = {};
new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(deriveWindow, deriveWindow);
const derive = deriveWindow.derive;

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Martial art forms: the class key');
{
  check('martial_arts is a class key, merged occupation-first',
    CLASS_KEYS.includes('martial_arts') && CLASS_MERGE.martial_arts === 'occupation-first');

  const mk = (line) => parseClassMarkdown(['---', 'id: t', 'name: T', 'system: ninjas-and-superspies',
    'source_book: b', 'category: occ', line, '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10)));

  const full = mk('martial_arts: { forms: 2, from: any, exclusive_allowed: false, secondary_from: [Karate, Kung Fu], '
    + 'agent_only: false, extra_power_picks: { 3: 1, 6: { count: 2, categories: [atemi, chi_mastery] } }, form_level: "level - 2" }');
  check('every key of the block parses, with no error', full.errors.length === 0
    && full.data.martial_arts.forms === 2 && full.data.martial_arts.from === 'any'
    && full.data.martial_arts.secondary_from.length === 2
    && full.data.martial_arts.extra_power_picks['6'].count === 2,
    full.errors.join('; ') || JSON.stringify(full.data.martial_arts));
  const one = mk('martial_arts: { forms: 1, from: [Karate], form_level: null }');
  check('one form from a named list, form_level null', one.errors.length === 0, one.errors.join('; '));
  check('a whole-number form_level parses', mk('martial_arts: { forms: 1, form_level: 3 }').errors.length === 0);

  const refused = [
    ['a block that is not a map', 'martial_arts: 2'],
    ['forms other than 1 or 2', 'martial_arts: { forms: 3 }'],
    ['no forms at all', 'martial_arts: { from: any }'],
    ['a key nothing reads', 'martial_arts: { forms: 1, style: kick }'],
    ['an empty from list', 'martial_arts: { forms: 1, from: [] }'],
    ['a name listed twice', 'martial_arts: { forms: 1, from: [Karate, karate] }'],
    ['secondary_from on a one-form class', 'martial_arts: { forms: 1, secondary_from: any }'],
    ['exclusive_allowed that is not a flag', 'martial_arts: { forms: 1, exclusive_allowed: yes }'],
    ['agent_only that is not a flag', 'martial_arts: { forms: 1, agent_only: 1 }'],
    ['a quoted level key', 'martial_arts: { forms: 1, extra_power_picks: { "3": 1 } }'],
    ['a level of 0', 'martial_arts: { forms: 1, extra_power_picks: { 0: 1 } }'],
    ['a count of 0', 'martial_arts: { forms: 1, extra_power_picks: { 3: 0 } }'],
    ['a pick with no count', 'martial_arts: { forms: 1, extra_power_picks: { 3: { categories: [atemi] } } }'],
    ['a pick category that is not a bare key', 'martial_arts: { forms: 1, extra_power_picks: { 3: { count: 1, categories: ["Chi Mastery"] } } }'],
    ['an unread key on a pick', 'martial_arts: { forms: 1, extra_power_picks: { 3: { count: 1, from: x } } }'],
    ['an unreadable form_level', 'martial_arts: { forms: 1, form_level: "half the level" }'],
    ['a form_level of 0', 'martial_arts: { forms: 1, form_level: 0 }'],
  ];
  const passed = refused.filter(([, line]) => !mk(line).errors.some((e) => /martial_arts/.test(e)));
  check(`each of ${refused.length} malformed shapes is refused`, passed.length === 0,
    passed.map(([why]) => why).join('; '));

  check('form_level formulas read as the parser reads them',
    formLevelFrom(null, 4) === 4 && formLevelFrom(3, 7) === 3 && formLevelFrom('level', 5) === 5
    && formLevelFrom('level - 2', 5) === 3 && formLevelFrom('level - 2', 1) === 1
    && formLevelFrom('level + 1', 2) === 3 && formLevelFrom('level / 2', 5) === 2
    && formLevelFrom('half', 5) === null && formLevelFrom('level / 0', 5) === null);

  // The occupation's key stands, the race's is the fallback.
  const race = { id: 'r', name: 'R', category: 'rcc', martial_arts: { forms: 1 } };
  const job = { id: 'o', name: 'O', category: 'occ', martial_arts: { forms: 2 } };
  check('a pairing takes the occupation\'s martial_arts, else the race\'s',
    combineClasses(race, job).martial_arts.forms === 2
    && combineClasses(race, { id: 'o', name: 'O', category: 'occ' }).martial_arts.forms === 1);
}

section('Martial art forms: combat per form');
{
  const ns = { id: 'ns-t', name: 'T', system: 'ninjas-and-superspies', hit_points_base: 10, sdc_base: 10 };
  // Two forms as D1 hands them over: the JSON columns are text.
  const formA = {
    name: 'Test Form A', system: 'ninjas-and-superspies',
    level_bonuses: JSON.stringify([
      { level: 1, combat: { attacks_base: 4, parry: 3, dodge: 3 } },
      { level: 2, combat: { strike: 2 } },
      { level: 3, combat: { attacks: 1 } },
    ]),
    bonuses: JSON.stringify({ attributes: { PP: 4 }, pools: { sdc: 20, chi: 10 }, chi_multiplier: 2 }),
  };
  const formB = {
    name: 'Test Form B', system: 'ninjas-and-superspies',
    level_bonuses: JSON.stringify([{ level: 1, combat: { attacks_base: 3, strike: 1 } }]),
    bonuses: JSON.stringify({ attributes: { PS: 2 } }),
  };
  // The sheet's route: a bonuses block on the class, folded by classBonuses at
  // the level, then derive.combat against the RAW attributes.
  const attrs = { PP: 14, PS: 10, PE: 10 };
  const combatAt = (block, level) => derive.combat(attrs, null, derive.classBonuses({ bonuses: block }, level));
  const blockAt = (level, form = formA, rows = []) => bonusesFromSkills(rows, level, ns, { row: form, level });

  const l1 = combatAt(blockAt(1), 1);
  check('a held form\'s attacks_base is the total at level 1, with no automatic two (N&S p164-165)',
    l1.attacks === 4, String(l1.attacks));
  // P.P. 14 + 4 = 18 reads +2 on the chart; read against 14 it would be 0.
  check('a form\'s attribute bonus lands BEFORE the chart is read', l1.strike === 2 && l1.parry === 5 && l1.dodge === 5,
    `strike ${l1.strike}, parry ${l1.parry}, dodge ${l1.dodge}`);
  const l3 = combatAt(blockAt(3), 3);
  check('its level table accumulates to the character\'s level', l3.attacks === 5 && l3.strike === 4,
    `attacks ${l3.attacks}, strike ${l3.strike}`);

  const l5 = blockAt(5);
  check('its one-time attributes apply once, whatever the level', l5.attributes?.PP === 4, JSON.stringify(l5.attributes));
  check('its pools and chi_multiplier are not a combat number', l5.pools === undefined && l5.chi_multiplier === undefined,
    JSON.stringify(l5));
  const sdc = rollStartingPools(ns, {}, null, [formA]).sdc;
  check('its S.D.C. adds once, at creation', sdc === 30 && rollStartingPools(ns, {}, null, []).sdc === 10, String(sdc));
  check('its Chi adds and multiplies once', rollStartingChi(ns, { PE: 10 }, [formA]) === (10 + 10) * 2);

  // Never combined: each form's numbers are its own.
  const both = combatPerForm([], 1, ns,
    [{ name: 'Test Form B', role: 'secondary', form_level: null }, { name: 'Test Form A', role: 'primary', form_level: null }],
    [formA, formB]);
  const [primary, secondary] = both;
  check('combat is computed once per held form, the Primary first', both.length === 2
    && primary.name === 'Test Form A' && primary.role === 'primary' && secondary.role === 'secondary',
    both.map((f) => `${f.name}/${f.role}`).join(', '));
  check('a Primary and a Secondary never combine (N&S p81-83)',
    primary.bonuses.combat.attacks_base === 4 && primary.bonuses.combat.strike === undefined
    && secondary.bonuses.combat.attacks_base === 3 && secondary.bonuses.combat.strike === 1
    && secondary.bonuses.attributes?.PP === undefined && primary.bonuses.attributes?.PS === undefined,
    JSON.stringify(both.map((f) => f.bonuses)));
  const pinned = combatPerForm([], 3, ns, [{ name: 'Test Form A', role: 'primary', form_level: 1 }], [formA])[0];
  check('a form held at its own level reads its table there', pinned.level === 1
    && pinned.bonuses.combat.attacks === undefined && heldFormLevel({ form_level: null }, 6) === 6,
    JSON.stringify(pinned.bonuses));
  check('a character with no form has no per-form block', combatPerForm([], 1, ns, [], [formA]).length === 0);

  // Plan sys-04 row 14: a class that freezes its form's level (Mystic China's
  // Antiquarian, printed 49-52; the Wu Shih at 3rd, 67-68). formA plus a
  // level-5 row, so a form read at 5, at 3 and at 2 all differ.
  const formA5 = { ...formA, level_bonuses: JSON.stringify([...JSON.parse(formA.level_bonuses),
    { level: 5, combat: { roll: 2 } }]) };
  const frozenCls = (spec) => ({ ...ns, martial_arts: { forms: 1, form_level: spec } });
  const unsaved = [{ name: 'Test Form A', role: 'primary', form_level: null }];
  const atFive = combatPerForm([], 5, frozenCls(3), unsaved, [formA5])[0];
  check('a class form_level of 3 pins the table row: levelled to 5, the form reads its level-3 row',
    atFive.level === 3 && atFive.bonuses.combat.attacks === 1 && atFive.bonuses.combat.strike === 2
    && atFive.bonuses.combat.roll === undefined
    && combatPerForm([], 5, ns, unsaved, [formA5])[0].bonuses.combat.roll === 2,
    `level ${atFive.level}, ${JSON.stringify(atFive.bonuses.combat)}`);
  check('the class freeze is worked at the creation level: a whole number as itself, a formula once, none as null',
    classFormLevel(frozenCls(3), 1) === 3 && classFormLevel(frozenCls(3), 9) === 3
    && classFormLevel(frozenCls('level + 1'), 2) === 3 && classFormLevel(frozenCls(null), 4) === null
    && classFormLevel(ns, 4) === null);
  // A formula's result is stored on the entry at creation; read later, the
  // stored level stands and the class's formula is not worked again.
  const stored = [{ name: 'Test Form A', role: 'primary', form_level: classFormLevel(frozenCls('level + 1'), 1) }];
  const later = combatPerForm([], 6, frozenCls('level + 1'), stored, [formA5])[0];
  check('a formula rolled once at creation stays where it was rolled, levelled to 6',
    later.level === 2 && later.bonuses.combat.attacks === undefined && later.bonuses.combat.strike === 2
    && later.bonuses.combat.roll === undefined,
    `level ${later.level}, ${JSON.stringify(later.bonuses.combat)}`);
  check('a class with no freeze still advances its form with the character',
    combatPerForm([], 5, frozenCls(null), unsaved, [formA5])[0].level === 5
    && heldFormLevel({ form_level: null }, 5, ns) === 5);
  // The creation save: app.js stores the class's freeze on every held entry.
  const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  const payloadFn = appSrc.slice(appSrc.indexOf('function martialArtsPayload('), appSrc.indexOf('function martialArtsPayload(') + 400);
  check('the creation save stores the class\'s frozen level in martial_arts[].form_level',
    /const frozen = classFormLevel\(S\.cls, S\.level\)/.test(payloadFn) && /form_level: e\.form_level \?\? frozen/.test(payloadFn),
    payloadFn.slice(0, 200));

  // A Hand to Hand skill and a named form are not both held.
  const expert = { name: 'Hand to Hand: Expert', type: 'occ',
    level_bonuses: JSON.stringify([{ level: 1, combat: { attacks_base: 6, strike: 5 } }]) };
  const boxing = { name: 'Boxing', type: 'related', bonuses: JSON.stringify({ combat: { attacks: 1 } }) };
  const withSkill = blockAt(1, formA, [expert, boxing]);
  check('beside a form, a Hand to Hand row is not read; a skill like Boxing still adds',
    withSkill.combat.attacks_base === 4 && withSkill.combat.strike === undefined && withSkill.combat.attacks === 1,
    JSON.stringify(withSkill.combat));
  const held = [{ name: 'Test Form A', role: 'primary', form_level: null }];
  const kept = oneHandToHand([expert, boxing], held);
  check('oneHandToHand drops every style when a form is held', kept.kept === null
    && kept.skills.length === 1 && kept.skills[0] === boxing && kept.dropped[0] === expert);
  const none = [expert, boxing];
  check('and with no form it is unchanged', oneHandToHand(none, []).skills === none
    && oneHandToHand(none).kept === expert && !holdsForm([]) && !holdsForm([{ name: ' ' }]) && holdsForm(held));
  // A game's no-style schedule (Dead Reign p.176) is not taken beside a form.
  const dr = bonusesFromSkills([], 1, { system: 'dead-reign' }, { row: formB, level: 1 });
  check('a form replaces a game\'s no-style schedule', dr.combat.attacks_base === 3
    && dr.combat.non_combat_actions === undefined, JSON.stringify(dr.combat));
}

section('Martial art forms: what may be chosen');
{
  // js/martial-forms.js is what the wizard's Martial Arts step offers by and
  // the create endpoint's validator refuses by (row 10), so both are read here.
  const sys = 'ninjas-and-superspies';
  const form = (name, extra = {}) => ({ name, system: sys, years: 4, secondary_years: 2, exclusive: 0, ...extra });
  const karate = form('Karate', { requirements: JSON.stringify({ PP: 12 }) });
  const kungFu = form('Kung Fu');
  const ninjutsu = form('Ninjutsu', { exclusive: 1, secondary_years: null, years: 6 });
  const mystic = form('Mystic Form', { years: null, secondary_years: null });
  const otherGame = { ...form('Karate'), system: 'heroes-unlimited' };
  const catalog = [karate, kungFu, ninjutsu, mystic, otherGame];
  const two = { name: 'Two', system: sys, martial_arts: { forms: 2, from: 'any' } };
  const one = { name: 'One', system: sys, martial_arts: { forms: 1, from: ['Kung Fu', 'Ninjutsu'] } };
  const noEx = { name: 'NoEx', system: sys, martial_arts: { forms: 2, from: 'any', exclusive_allowed: false } };
  const listed = { name: 'Listed', system: sys, martial_arts: { forms: 2, from: ['Karate'], secondary_from: ['Kung Fu'] } };
  const plain = { name: 'Plain', system: sys };
  const attrs = { PP: 12, PE: 10 };

  check('classForms reads forms 1 or 2 only',
    classForms(two) === two.martial_arts && classForms(one) === one.martial_arts
    && classForms(plain) === null && classForms({ martial_arts: { forms: 3 } }) === null && classForms(null) === null);
  check('formsOfSystem and formRow keep to the game, by name in any case',
    formsOfSystem(catalog, sys).length === 4 && formRow(catalog, sys, ' karate ') === karate
    && formRow(catalog, 'heroes-unlimited', 'Karate') === otherGame && formRow(catalog, sys, 'Boxing') === null);

  const ok = (cls, row, role, a = attrs, held = []) => formRefusal(cls, row, role, a, held) === '';
  const says = (cls, row, role, re, a = attrs, held = []) => re.test(formRefusal(cls, row, role, a, held));
  check('a form the class may take is not refused', ok(two, karate, 'primary') && ok(two, kungFu, 'secondary')
    && ok(one, kungFu, 'primary'));
  check('a class with no martial_arts is refused every form', says(plain, karate, 'primary', /studies no martial art form/));
  check('a one-form class has no Secondary', says(one, kungFu, 'secondary', /one form, with no Secondary/));
  check('a form off the class\'s list is refused in that role',
    says(one, karate, 'primary', /not a form One may take as its Primary/)
    && says(listed, kungFu, 'primary', /as its Primary/) && says(listed, karate, 'secondary', /as its Secondary/)
    && ok(listed, kungFu, 'secondary'));
  // Row 10's ruling: secondary_from absent falls back to `from`.
  const fallback = { name: 'Fallback', system: sys, martial_arts: { forms: 2, from: ['Karate', 'Kung Fu'] } };
  check('with no secondary_from, the Secondary is chosen from `from`',
    ok(fallback, kungFu, 'secondary') && says(fallback, mystic, 'secondary', /as its Secondary/));
  // Row 10's ruling: exclusive is refused only on an explicit exclusive_allowed: false.
  check('an exclusive form is refused only where exclusive_allowed is false',
    ok(two, ninjutsu, 'primary') && says(noEx, ninjutsu, 'primary', /exclusive form, and NoEx may not take one/));
  check('an exclusive form is never a Secondary', says(two, ninjutsu, 'secondary', /cannot be a Secondary/));
  check('a form with no Secondary years is not offered as a Secondary',
    says(two, mystic, 'secondary', /not offered as a Secondary/));
  check('the Primary form is not also the Secondary',
    says(two, kungFu, 'secondary', /already the Primary/, attrs, [{ name: 'kung fu', role: 'primary' }]));

  // N&S p8: the requirements are read against the attributes as rolled. The
  // caller passes those; a bonus that would lift P.P. 11 to 13 is not seen.
  check('requirements are met at the number and refused below it',
    requirementsUnmet(karate, { PP: 12 }).length === 0 && ok(two, karate, 'primary', { PP: 12 })
    && says(two, karate, 'primary', /Karate needs PP 12; this character has PP 11 \(unmodified\)/, { PP: 11 }));
  const short = requirementsUnmet(karate, {});
  check('a missing attribute is unmet, with have null', short.length === 1 && short[0].attribute === 'PP'
    && short[0].needed === 12 && short[0].have === null, JSON.stringify(short));
  const odd = form('Odd', { requirements: { PP: 10, 'Hand to Hand': 'Martial Arts' } });
  check('a requirement that is not an attribute is shown and not judged',
    requirementsUnmet(odd, { PP: 10 }).length === 0 && requirementsText(odd) === 'PP 10+, Hand to Hand: Martial Arts'
    && requirementsText(form('Bare')) === '' && requirementsUnmet(form('Bad', { requirements: '{not json' }), {}).length === 0);

  // N&S p10: a form's years add to the age; Mystic China's print none.
  check('years by role, null when the book prints none',
    formYears(karate, 'primary') === 4 && formYears(karate, 'secondary') === 2
    && formYears(mystic, 'primary') === null && formYears(ninjutsu, 'secondary') === null);
  check('heldYears sums every held form, and a form with no years adds nothing',
    heldYears([{ name: 'Karate', role: 'primary' }, { name: 'Kung Fu', role: 'secondary' }], catalog, sys) === 6
    && heldYears([{ name: 'Mystic Form', role: 'primary' }], catalog, sys) === 0
    && heldYears([{ name: 'Boxing', role: 'primary' }], catalog, sys) === 0 && heldYears(null, catalog, sys) === 0);
  check('primaryIsExclusive reads the held Primary',
    primaryIsExclusive([{ name: 'Ninjutsu', role: 'primary' }], catalog, sys)
    && !primaryIsExclusive([{ name: 'Karate', role: 'primary' }], catalog, sys) && !primaryIsExclusive([], catalog, sys));

  const rules = (cls, held, a = attrs) => {
    const f = martialArtsFindings({ cls, held, catalog, attributes: a, system: sys });
    return { v: f.violations.map((x) => x.rule), w: f.warnings.map((x) => x.rule) };
  };
  const same = (x, want) => JSON.stringify(x) === JSON.stringify(want);
  const P = (name) => ({ name, role: 'primary', form_level: null });
  const S2 = (name) => ({ name, role: 'secondary', form_level: null });
  check('a legal Primary and Secondary find nothing', same(rules(two, [P('Karate'), S2('Kung Fu')]), { v: [], w: [] }));
  check('a class with no forms holding one is refused',
    same(rules(plain, [P('Karate')]), { v: ['martial_arts_not_offered'], w: [] })
    && same(rules(plain, []), { v: [], w: [] }));
  check('none chosen is a warning, not a refusal (row 10\'s ruling)',
    same(rules(two, []), { v: [], w: ['martial_arts_unchosen'] }));
  check('one form more than the class studies is refused',
    rules(one, [P('Kung Fu'), S2('Karate')]).v.includes('martial_arts_count')
    && rules(two, [P('Karate'), P('Kung Fu')]).v.includes('martial_arts_count')
    && rules(two, [S2('Kung Fu')]).v.includes('martial_arts_count'));
  check('a form not of this game is refused', same(rules(two, [P('Boxing')]).v, ['martial_arts_unknown']));
  check('a form the attributes miss is refused', same(rules(two, [P('Karate')], { PP: 9 }).v, ['martial_arts_form']));
  check('an exclusive Primary beside a Secondary is refused',
    rules(two, [P('Ninjutsu'), S2('Kung Fu')]).v.includes('martial_arts_exclusive'));
  check('the class\'s own game wins over the system passed',
    same(martialArtsFindings({ cls: two, held: [P('Karate')], catalog, attributes: attrs, system: 'heroes-unlimited' })
      .violations, []));

  // The create endpoint's validator, with and without the catalog rows.
  const vc = (formRows, held, a = attrs) => {
    const r = validateCharacter({ character: { martial_arts: held }, cls: two, skills: [], attributes: a,
      abilities: [], catalog: [], powers: [], pools: null, system: sys, formRows });
    return {
      v: (r.violations || []).map((x) => x.rule).filter((x) => /^martial_arts/.test(x)),
      w: (r.warnings || []).map((x) => x.rule).filter((x) => /^martial_arts/.test(x)),
    };
  };
  check('validateCharacter refuses what martialArtsFindings refuses, given formRows',
    same(vc(catalog, [P('Karate')], { PP: 9 }), { v: ['martial_arts_form'], w: [] })
    && same(vc(catalog, [P('Karate'), S2('Kung Fu')]), { v: [], w: [] })
    && same(vc(catalog, []), { v: [], w: ['martial_arts_unchosen'] }), JSON.stringify(vc(catalog, [P('Karate')], { PP: 9 })));
  check('and judges no form when it is handed no catalog', same(vc(null, [P('Boxing')]), { v: [], w: [] }));
}

section('Martial art powers: the level-1 picks');
{
  // Plan sys-04 row 11 (N&S p82-85, p116-120): each held form's power picks
  // at level 1 from its categories, plus the class's extra; the gates a pick
  // passes; Chi Mastery's automatic three granted, never picked. One module,
  // js/martial-forms.js, for the wizard's cards and the create endpoint.
  const sys = 'ninjas-and-superspies';
  const karate = { name: 'Karate', system: sys, years: 4, secondary_years: 2, exclusive: 0,
    power_categories: JSON.stringify(['atemi', 'chi_mastery']), power_picks: JSON.stringify({ 1: 3, 4: 1 }) };
  const kungFu = { name: 'Kung Fu', system: sys, years: 4, secondary_years: 2, exclusive: 0,
    power_categories: JSON.stringify(['body_hardening', 'special_kata']), power_picks: JSON.stringify({ 1: 1 }) };
  const forms = [karate, kungFu];
  const pw = (name, category, extra = {}) => ({ name, category, system: sys, polarity: null, chi_cost: 2,
    form: null, alignment: null, min_level: null, ...extra });
  const powers = [
    pw('Death Blow', 'atemi'), pw('Paralysis Blow', 'atemi'), pw('Dim Mak', 'atemi'),
    pw('Late Blow', 'atemi', { min_level: 3 }),
    pw('Chi Awareness', 'chi_mastery', { polarity: 'automatic' }), pw('Chi Relaxation', 'chi_mastery'),
    pw('Chi Combat', 'chi_mastery', { polarity: 'automatic' }),
    pw('Negative Chi Blast', 'chi_mastery', { polarity: 'negative' }),
    pw('Positive Chi Healing', 'chi_mastery', { polarity: 'positive' }),
    pw('Iron Shirt', 'body_hardening'), pw('Stone Skin', 'body_hardening'), pw('Crane Kata', 'special_kata', { form: 'Kung Fu' }),
    pw('Tiger Kata', 'special_kata', { form: 'Tai Chi' }),
    pw('Death Blow', 'atemi', { system: 'heroes-unlimited' }),
  ].filter((p, i, a) => a.findIndex((q) => q.name === p.name && q.system === p.system) === i);
  const cls = { name: 'Worldly', system: sys, martial_arts: { forms: 2, from: 'any', extra_power_picks: { 1: 1, 3: 1 } } };
  const held = [{ name: 'Karate', role: 'primary', form_level: null }, { name: 'Kung Fu', role: 'secondary', form_level: null }];
  const ctx = { cls, held, formCatalog: forms, system: sys };

  check('picksAtLevel reads a count at exactly that level, from JSON or an object',
    picksAtLevel(karate.power_picks, 1) === 3 && picksAtLevel(karate.power_picks, 2) === 0
    && picksAtLevel({ 1: { count: 2 } }, 1) === 2 && picksAtLevel('{bad', 1) === 0 && picksAtLevel(null, 1) === 0);
  const buckets = martialPowerBuckets(ctx);
  check('the level-1 picks are each held form\'s plus the class\'s extra, by category',
    JSON.stringify(buckets.map((b) => [b.key, b.count, b.categories])) === JSON.stringify([
      ['form:karate', 3, ['atemi', 'chi_mastery']], ['form:kung fu', 1, ['body_hardening', 'special_kata']],
      ['class', 1, ['atemi', 'chi_mastery', 'body_hardening', 'special_kata']]]),
    JSON.stringify(buckets));
  check('so the wizard owes 3 + 1 + 1 = 5 picks, and none for later levels here',
    buckets.reduce((n, b) => n + b.count, 0) === 5
    && martialPowerBuckets({ ...ctx, level: 3 }).reduce((n, b) => n + b.count, 0) === 1);
  check('a class extra naming categories draws from those only',
    JSON.stringify(martialPowerBuckets({ ...ctx, cls: { ...cls, martial_arts: { forms: 2,
      extra_power_picks: { 1: { count: 2, categories: ['atemi'] } } } } }).find((b) => b.key === 'class')?.categories)
      === JSON.stringify(['atemi']));
  check('no form held, or a class with no forms, owes no pick',
    martialPowerBuckets({ ...ctx, held: [] }).length === 0
    && martialPowerBuckets({ ...ctx, cls: { name: 'X', system: sys } }).length === 0);

  const kb = buckets[0], fb = buckets[1], cb = buckets[2];
  const by = (n) => powers.find((p) => p.name === n && p.system === sys);
  const why = (n, b, alignment = 'Principled') => powerRefusal(by(n), b, { held, alignment, level: 1 });
  check('a power in the bucket\'s categories is open', why('Death Blow', kb) === '' && why('Iron Shirt', fb) === ''
    && why('Iron Shirt', cb) === '' && why('Positive Chi Healing', kb) === '');
  check('a power outside the bucket\'s categories is refused, naming them',
    /Iron Shirt is Body Hardening; Karate picks from Atemi, Chi Mastery/.test(why('Iron Shirt', kb)));
  check('a power with `form` set belongs to that form only',
    why('Crane Kata', fb) === '' && why('Crane Kata', cb) === ''
    && /belongs to Tai Chi only/.test(why('Tiger Kata', fb)) && /belongs to Tai Chi only/.test(why('Tiger Kata', cb)));
  check('min_level is read against level 1', /open from level 3/.test(why('Late Blow', kb)));
  check('Dim Mak and a negative Chi Mastery power are for an evil character only (p116, p120)',
    powerIsEvilOnly(by('Dim Mak')) && powerIsEvilOnly(by('Negative Chi Blast')) && !powerIsEvilOnly(by('Positive Chi Healing'))
    && /evil character only/.test(why('Dim Mak', kb)) && /no alignment is chosen yet/.test(why('Dim Mak', kb, null))
    && why('Dim Mak', kb, 'Diabolic') === '' && why('Negative Chi Blast', kb, 'Miscreant') === ''
    && isEvilAlignment('aberrant') && !isEvilAlignment('Anarchist'));
  check('the automatic Chi Mastery abilities are never a pick (p118)',
    isAutomaticPower(by('Chi Awareness')) && isAutomaticPower(by('Chi Relaxation')) && !isAutomaticPower(by('Death Blow'))
    && /granted with Chi Mastery, not picked/.test(why('Chi Awareness', kb)));
  const granted = grantedMartialPowers({ ...ctx, powerCatalog: powers });
  check('and are granted, under the form that opens Chi Mastery, when the category is held',
    JSON.stringify(granted.map((g) => [g.row.name, g.form])) === JSON.stringify(
      [['Chi Awareness', 'Karate'], ['Chi Relaxation', 'Karate'], ['Chi Combat', 'Karate']])
    && grantedMartialPowers({ ...ctx, held: [held[1]], powerCatalog: powers }).length === 0,
    JSON.stringify(granted.map((g) => g.row.name)));

  const M = (name, form, extra = {}) => ({ type: 'martial_art', name, form, ...extra });
  const legal = [M('Chi Awareness', 'Karate', { granted: true }), M('Death Blow', 'Karate'), M('Paralysis Blow', 'Karate'),
    M('Positive Chi Healing', 'Karate'), M('Crane Kata', 'Kung Fu'), M('Iron Shirt', 'Kung Fu', { pick: 'class' }),
    { type: 'spell', name: 'Blinding Flash' }];
  const find = (chosen, alignment = 'Principled', c = cls) => {
    const f = martialPowerFindings({ cls: c, held, formCatalog: forms, powerCatalog: powers, system: sys, alignment, chosen });
    return { v: f.violations.map((x) => x.rule), w: f.warnings.map((x) => x.rule) };
  };
  const same = (x, want) => JSON.stringify(x) === JSON.stringify(want);
  check('the full level-1 allowance, granted ones beside it, finds nothing', same(find(legal), { v: [], w: [] }),
    JSON.stringify(find(legal)));
  check('one pick more than a form grants is refused',
    find([...legal, M('Stone Skin', 'Kung Fu')]).v.includes('martial_power_count')
    && find([...legal.slice(0, 4), M('Dim Mak', 'Karate')], 'Diabolic').v.includes('martial_power_count'));
  check('a gated pick is refused: wrong category, another form\'s kata, evil-only on a good character',
    same(find([M('Iron Shirt', 'Karate')]).v, ['martial_power_gate'])
    && same(find([M('Tiger Kata', 'Kung Fu')]).v, ['martial_power_gate'])
    && same(find([M('Dim Mak', 'Karate')]).v, ['martial_power_gate'])
    && same(find([M('Dim Mak', 'Karate')], 'Diabolic').v, []));
  check('a power claimed as granted that no held category grants is refused, and an automatic one is never a pick',
    same(find([M('Death Blow', 'Karate', { granted: true })]).v, ['martial_power_not_granted'])
    && same(find([M('Chi Awareness', 'Karate')]).v, ['martial_power_gate']));
  check('a pick of a form not held, of another game, or listed twice is refused',
    same(find([M('Death Blow', 'Tai Chi')]).v, ['martial_power_no_pick'])
    && same(find([M('Unheard Of', 'Karate')]).v, ['martial_power_unknown'])
    && same(find([M('Death Blow', 'Karate'), M('Death Blow', 'Karate')]).v, ['martial_power_duplicate'])
    && same(find([M('Death Blow', 'Karate')], 'Principled', { name: 'None', system: sys }).v, ['martial_power_no_pick']));
  check('picks left unmade are a warning per bucket, not a refusal',
    same(find([]), { v: [], w: ['martial_powers_unchosen', 'martial_powers_unchosen', 'martial_powers_unchosen'] }));

  const vc = (powersHeld, martialPowerRows = powers, bio = { alignment: 'Principled' }) => {
    const r = validateCharacter({ character: { martial_arts: held, bio }, cls, skills: [], attributes: {},
      abilities: [], catalog: [], powers: powersHeld, pools: null, system: sys, formRows: forms, martialPowerRows });
    return (r.violations || []).map((x) => x.rule).filter((x) => /^martial_power/.test(x));
  };
  check('validateCharacter refuses an over-count and a gated pick, given the power rows',
    same(vc(legal), []) && same(vc([...legal, M('Stone Skin', 'Kung Fu')]), ['martial_power_count'])
    && same(vc([M('Dim Mak', 'Karate')]), ['martial_power_gate'])
    && same(vc([M('Dim Mak', 'Karate')], powers, { alignment: 'Aberrant' }), []));
  check('and judges no power when it is handed no power rows', same(vc([M('Dim Mak', 'Karate')], null), []));

  // The wizard's payload, from its own state: the granted three first, then
  // the picks under the form each is listed with, the class extra marked.
  Object.assign(WS, { cls, system: sys, martialArts: held, martialFormCatalog: forms, martialPowerCatalog: powers,
    martialPowers: [{ name: 'Death Blow', bucket: 'form:karate' }, { name: 'Crane Kata', bucket: 'form:kung fu' },
      { name: 'Iron Shirt', bucket: 'class' }, { name: 'Gone', bucket: 'form:karate' }, { name: 'Death Blow', bucket: 'class' }] });
  const pay = martialPowersPayload();
  check('the wizard saves { type: martial_art, name, form } with the Chi cost, granted first, unknown and repeated picks dropped',
    same(pay.map((p) => [p.name, p.form, p.granted ? 'g' : p.pick || '']), [
      ['Chi Awareness', 'Karate', 'g'], ['Chi Relaxation', 'Karate', 'g'], ['Chi Combat', 'Karate', 'g'],
      ['Death Blow', 'Karate', ''], ['Crane Kata', 'Kung Fu', ''], ['Iron Shirt', 'Kung Fu', 'class']])
    && pay.every((p) => p.type === 'martial_art' && p.cost === 2),
    JSON.stringify(pay));
  check('and the validator accepts what the wizard saves', same(vc(pay), []), JSON.stringify(vc(pay)));
  Object.assign(WS, { cls: null, system: null, martialArts: [], martialFormCatalog: [], martialPowerCatalog: [], martialPowers: [] });
  check('a class with no forms saves no martial-art power', martialPowersPayload().length === 0);
}

section('Martial art powers: banked at later levels');
{
  // Plan sys-04 row 13: a form's `power_picks` past level 1 and the class's
  // `extra_power_picks` bank on a level-up, as a Talent does, and are claimed
  // on the sheet through resolvePowerPicks under row 11's gates. The class is
  // shaped like the Worldly martial artist (N&S): extras at 6 and at 10, the
  // level-10 one from Zenjoriki only.
  const sys = 'ninjas-and-superspies';
  const karate = { name: 'Karate', system: sys, power_categories: JSON.stringify(['atemi', 'chi_mastery']),
    power_picks: JSON.stringify({ 1: 3, 3: 1, 6: 2 }) };
  const kungFu = { name: 'Kung Fu', system: sys, power_categories: JSON.stringify(['body_hardening', 'special_kata']),
    power_picks: JSON.stringify({ 1: 1, 3: 1 }) };
  const forms = [karate, kungFu];
  const cls = { name: 'Worldly', system: sys, martial_arts: { forms: 2, from: 'any',
    extra_power_picks: { 1: 1, 6: 1, 10: { count: 1, categories: ['zenjoriki'] } } } };
  const held = [{ name: 'Karate', role: 'primary', form_level: null }, { name: 'Kung Fu', role: 'secondary', form_level: null }];
  const ctx = { cls, held, formCatalog: forms, system: sys };
  const brief = (gs) => gs.map((g) => [g.level, g.slot, g.count, g.form, g.categories.join('+')]);
  const same = (x, want) => JSON.stringify(x) === JSON.stringify(want);

  const upTo10 = martialPowerGrantsFor({ ...ctx, fromLevel: 1, toLevel: 10 });
  check('the grants per level: each held form\'s picks and the class\'s extras, none at level 1',
    same(brief(upTo10), [
      [3, 0, 1, 'Karate', 'atemi+chi_mastery'], [3, 1, 1, 'Kung Fu', 'body_hardening+special_kata'],
      [6, 0, 2, 'Karate', 'atemi+chi_mastery'], [6, 1, 1, null, 'atemi+chi_mastery+body_hardening+special_kata'],
      [10, 0, 1, null, 'zenjoriki']]), JSON.stringify(brief(upTo10)));
  check('a Secondary form\'s picks bank too, and a span asks only the levels crossed',
    same(brief(martialPowerGrantsFor({ ...ctx, fromLevel: 2, toLevel: 3 })).map((g) => g[3]), ['Karate', 'Kung Fu'])
    && martialPowerGrantsFor({ ...ctx, fromLevel: 3, toLevel: 5 }).length === 0
    && martialPowerGrantsFor({ ...ctx, held: [], fromLevel: 1, toLevel: 10 }).length === 0);

  // Plan sys-04 row 14: a frozen form crosses no level, so it banks no picks
  // of its own; the class's extras still bank on the character's levels. An
  // entry stored at 3 at creation, and a class freezing at 3 with nothing
  // stored, read the same.
  const frozenHeld = [{ name: 'Karate', role: 'primary', form_level: 3 }, { name: 'Kung Fu', role: 'secondary', form_level: 3 }];
  const frozenCtx = { ...ctx, held: frozenHeld };
  check('later power picks follow the frozen form level, not the character\'s: only the class\'s extras bank',
    same(brief(martialPowerGrantsFor({ ...frozenCtx, fromLevel: 1, toLevel: 10 })), [
      [6, 0, 1, null, 'atemi+chi_mastery+body_hardening+special_kata'], [10, 0, 1, null, 'zenjoriki']])
    && same(brief(martialPowerGrantsFor({ ...ctx, cls: { ...cls, martial_arts: { ...cls.martial_arts, form_level: 3 } },
      fromLevel: 1, toLevel: 10 })).map((g) => g[3]), [null, null]),
    JSON.stringify(brief(martialPowerGrantsFor({ ...frozenCtx, fromLevel: 1, toLevel: 10 }))));
  // A form held a step behind the character (`level - 2`, unstored) reaches
  // its level 3 when the character reaches 5, and banks its level-3 pick then.
  const behind = { ...ctx, cls: { ...cls, martial_arts: { ...cls.martial_arts, form_level: 'level - 2' } } };
  check('a form that advances behind the character banks its picks at the levels the FORM reaches',
    same(brief(martialPowerGrantsFor({ ...behind, fromLevel: 1, toLevel: 8 })).filter((g) => g[3]).map((g) => [g[0], g[3]]),
      [[5, 'Karate'], [5, 'Kung Fu'], [8, 'Karate']]),
    JSON.stringify(brief(martialPowerGrantsFor({ ...behind, fromLevel: 1, toLevel: 8 }))));

  const banked = powerGrantsFor(cls, 5, 10, ctx).filter((g) => g.kind === 'martial_art_power');
  check('powerGrantsFor banks them as kind martial_art_power, the form in `note` and the categories frozen',
    banked.length === 3 && banked[0].note === 'Karate' && banked[1].note === null
    && same(banked[2].categories, ['zenjoriki']) && banked.every((g) => g.from === null && g.spell_levels === null),
    JSON.stringify(banked));
  check('and none without the martial context, which is every caller that never banked them',
    powerGrantsFor(cls, 1, 10).every((g) => g.kind !== 'martial_art_power'));

  // The claim, through the real resolver on schema.sql in memory.
  const mem = new DatabaseSync(':memory:');
  mem.exec(readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8'));
  const ins = mem.prepare('INSERT INTO martial_art_powers (name, category, polarity, chi_cost, form, min_level, system) VALUES (?,?,?,?,?,?,?)');
  ins.run('Death Blow', 'atemi', null, 2, null, null, sys);
  ins.run('Dim Mak', 'atemi', null, 4, null, null, sys);
  ins.run('Late Blow', 'atemi', null, 2, null, 8, sys);
  ins.run('Iron Shirt', 'body_hardening', null, 1, null, null, sys);
  ins.run('Crane Kata', 'special_kata', null, null, 'Kung Fu', null, sys);
  ins.run('Mind Over Body', 'zenjoriki', null, 3, null, null, sys);
  const wrap = (sql) => ({
    bind: (...b) => ({ all: async () => ({ results: mem.prepare(sql).all(...b) }) }),
    all: async () => ({ results: mem.prepare(sql).all() }),
  });
  const env = { DB: { prepare: wrap, batch: async (s) => Promise.all(s.map((x) => x.all())) } };
  const grants = powerGrantsFor(cls, 1, 10, ctx).filter((g) => g.kind === 'martial_art_power');
  const claim = (picks, alignment = 'Principled', martial = { ...ctx, alignment }) => resolvePowerPicks(env, {
    picks: picks.map(([name, level, slot]) => ({ kind: 'martial_art_power', name, granted_at_level: level, slot })),
    grants, existingPowers: [{ type: 'martial_art', name: 'Death Blow', form: 'Karate' }], system: sys, martial });
  const ok = await claim([['Iron Shirt', 3, 1], ['Mind Over Body', 10, 0], ['Crane Kata', 6, 1]]);
  check('a banked pick within its grant resolves into `powers` as type martial_art, under its form',
    ok.errors.length === 0 && same(ok.powers.map((p) => [p.type, p.name, p.form, p.pick || '', p.gained_at_level, p.cost]), [
      ['martial_art', 'Iron Shirt', 'Kung Fu', '', 3, 1], ['martial_art', 'Mind Over Body', null, 'class', 10, 3],
      ['martial_art', 'Crane Kata', 'Kung Fu', 'class', 6, null]]),
    JSON.stringify({ e: ok.errors, p: ok.powers }));
  check('and consumes the grant it was spent against, keyed by kind, level and slot',
    ok.spent.get('martial_art_power:3:1') === 1 && ok.spent.get('martial_art_power:10:0') === 1
    && remainingPowerGrants(grants, ok.spent).reduce((n, g) => n + g.count, 0) === 3);
  const refused = async (picks, re, alignment) => {
    const r = await claim(picks, alignment);
    return r.powers.length === 0 && r.errors.length === 1 && re.test(r.errors[0]) ? '' : JSON.stringify(r.errors);
  };
  const gates = [
    ['a power outside the grant\'s categories', [['Iron Shirt', 3, 0]], /Iron Shirt is Body Hardening; Karate picks from Atemi, Chi Mastery/],
    ['the level-10 extra from anything but Zenjoriki', [['Dim Mak', 10, 0]], /Worldly's extra picks from Zenjoriki/, 'Diabolic'],
    ['another form\'s kata from a form grant', [['Crane Kata', 6, 0]], /Crane Kata is Special Kata/],
    ['a power above the level the grant is from', [['Late Blow', 6, 0]], /open from level 8/],
    ['an evil-only power on a character who is not evil', [['Dim Mak', 3, 0]], /evil character only/],
    ['a power already held', [['Death Blow', 3, 0]], /already known/],
    ['a grant the character does not have', [['Iron Shirt', 4, 0]], /no Martial Art Power grant from level 4/],
  ];
  for (const [what, picks, re, alignment] of gates) {
    const why = await refused(picks, re, alignment);
    check(`a banked pick is refused: ${what}`, why === '', why);
  }
  const evil = await claim([['Dim Mak', 3, 0]], 'Diabolic');
  check('and the evil-only power is open to a Diabolic one', evil.errors.length === 0, evil.errors.join('; '));
  const noForms = await claim([['Iron Shirt', 3, 1]], 'Principled', null);
  check('a pick with no martial context is refused, never taken ungated',
    noForms.powers.length === 0 && /studies no martial art form/.test(noForms.errors[0] || ''), noForms.errors.join('; '));
  mem.close();

  // The routes: level-confirm banks with the context and refuses the pick in
  // its own request; the spend endpoint hands the context to the resolver.
  const route = (f) => readFileSync(join(repoRoot, 'functions', 'api', 'character-creator',
    'characters', '[id]', f), 'utf8').replace(/\/\/.*$/gm, '');
  check('level-confirm banks the martial grants and refuses a Martial Art Power in its own request',
    /powerGrantsFor\(cls, character\.level, toLevel, martial\)/.test(route('level-confirm.js'))
    && /kind === 'martial_art_power'\)\) \{\s*return json\(\{ error: 'A Martial Art Power is chosen from the banked picks/.test(route('level-confirm.js')));
  check('and the spend endpoint judges a banked one with the held forms',
    /martial,\s*\}\);/.test(route('power-picks.js')) && /martialContext\(/.test(route('power-picks.js')));
}
}
