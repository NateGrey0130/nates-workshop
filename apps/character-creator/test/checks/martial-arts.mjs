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
import { bonusesFromSkills, combatPerForm, formLevelFrom, heldFormLevel, combineClasses } from '../../js/combine.js';
import { oneHandToHand, holdsForm } from '../../js/hand-to-hand.js';
import { rollStartingPools, rollStartingChi } from '../../js/leveling.js';
import { CLASS_KEYS, CLASS_MERGE } from '../../js/class-keys.js';
import { classForms, formsOfSystem, formRow, formYears, heldYears, requirementsUnmet, requirementsText,
  formRefusal, primaryIsExclusive, martialArtsFindings } from '../../js/martial-forms.js';
import { validateCharacter } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { appDir, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Martial art forms: the class key', 'Martial art forms: combat per form',
  'Martial art forms: what may be chosen'];

// derive.js is a classic script: evaluated against a stand-in global, as
// skill-rules.mjs does.
const deriveWindow = {};
new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(deriveWindow, deriveWindow);
const derive = deriveWindow.derive;

export function run() {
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
}
