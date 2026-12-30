// What the server re-checks about a character: the rules the wizard
// enforces on a saved sheet, and the ones it enforces on a new one.
//
// Two sections, adjacent in smoke.mjs and one subject, lifted out whole on
// 2026-10-10. This is the cut smoke.mjs's header named as its next candidate.
// No binding is exclusive to it; the reason is the subject and the size.
//
// `rel`, `legal` and `vio` are declared here and the names turn up in a dozen
// other sections, which is what made this look like a cut that needed a
// shared fixture. Every one of those is a local of the same name. Nothing
// outside these two sections reads the ones declared here.
//
// A third since 2026-12-20: the games with no psionics and no magic, which is
// the same question - what the server refuses - asked of a whole game system.
// A fourth since 2026-12-21, the same question again: the Secondary skills a
// game bars for every class (Splicers printed 186).

import { relatedAllowance, validateCharacter, storedNumberProblems }
  from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { categoryAllows, namedByOnly, secondaryCategoriesFor, parseClassMarkdown, combineClasses }
  from '../../js/parser.js';
import { skillGrantsFor } from '../../js/leveling.js';
import { generateNpc } from '../../js/npc-generate.js';
import { evalDice, rollAttribute, poolFormulaBounds, diceBounds, attributeCeiling, isAttributeExpr,
         isAbsentAttribute }
  from '../../js/dice.js';
import { convertedMdcBounds, startingGroups, startingPicksFor } from '../../js/leveling.js';
import { rollsForPsionics, withRolledPsionics } from '../../js/psionics.js';
import * as classKeys from '../../js/class-keys.js';
import { powerGrantsFor } from '../../../../functions/api/character-creator/_lib/power-picks.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { appDir, repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Character validation', 'Creation validation', 'Games without psionics or magic',
  'Secondary skills a game bars', 'Gear a game closes', 'Bio-E bought at creation'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- 1c3. Character validation ----------
// The rules the wizard enforces, re-checked server-side. Narrow on purpose:
// what a player CHOOSES, not the class's fixed skill list.
section('Character validation');
const vCls = {
  attribute_requirements: { ME: 12, MA: 'none' },
  skills: {
    occ_skills: [
      { name: 'Radio: Basic', base: 40 },
      { choose: 2, from: ['Pilot: Hovercycle', 'Pilot: Truck'] },
    ],
    occ_related_skills: { count: 2, categories: ['Physical', 'Rogue'],
                          schedule: [{ level: 3, count: 1 }] },
    secondary_skills: { count: 1 },
  },
};
const rel = (name, category, extra = {}) => ({ name, category, type: 'related', ...extra });
const legal = {
  character: { level: 1 }, cls: vCls,
  attributes: { ME: 14 },
  skills: [
    { name: 'Radio: Basic', category: 'Communications', type: 'occ' },
    { name: 'Pilot: Hovercycle', category: 'Pilot', type: 'occ' },
    { name: 'Pilot: Truck', category: 'Pilot', type: 'occ' },
    rel('Climbing', 'Physical'), rel('Prowl', 'Rogue'),
    { name: 'Basic Math', category: 'Science', type: 'secondary' },
  ],
};
const vio = (o) => validateCharacter({ ...legal, ...o }).violations.map((v) => v.rule);

// The fixture also proves three negatives that used to be their own checks:
// vCls's MA requirement of "none" imposes nothing, its secondary pick is not
// category-restricted, and a class with no floors is never refused for one.
check('a legal character produces no violations', vio({}).length === 0, JSON.stringify(vio({})));
check('no class definition skips validation entirely', (() => {
  const r = validateCharacter({ ...legal, cls: null });
  return r.skipped === true && r.violations.length === 0;
})());
check('an attribute below the minimum is a violation',
  vio({ attributes: { ME: 9 } }).includes('attribute_minimum'));
check('a missing required attribute is caught',
  vio({ attributes: {} }).includes('attribute_missing'));
check('too many related skills is a violation',
  vio({ skills: legal.skills.concat([rel('Swimming', 'Physical')]) }).includes('related_count'));
check('the related allowance grows with scheduled grants', (() => {
  const withExtra = { skills: legal.skills.concat([rel('Swimming', 'Physical')]) };
  // Illegal at level 1, legal at level 3 once the schedule has granted one.
  return vio({ ...withExtra }).includes('related_count')
      && !vio({ ...withExtra, character: { level: 3 } }).includes('related_count');
})());
// BOOK-INGEST-AUDIT.md F24. A psionic band is picked as an ability and may
// state the related-skill count, so the SERVER has to read it too - the wizard
// offering zero while this endpoint still accepted four is exactly the
// client/server disagreement RETRO-AUDIT R18 was filed about.
const bandCls = {
  ...vCls,
  special_abilities: [
    { choose: 1, from: ['Major Gift', 'Master Gift'] },
    { name: 'Major Gift' },
    { name: 'Master Gift', related_skills_count: 0 },
  ],
};
check('an ability stating a related count is enforced server-side',
  vio({ cls: bandCls, abilities: ['Master Gift'] }).includes('related_count'));
check('and a band stating none leaves the class allowance alone',
  !vio({ cls: bandCls, abilities: ['Major Gift'] }).includes('related_count'));
check('a character holding no abilities is unaffected either way',
  !vio({ cls: bandCls }).includes('related_count'));

check('a related skill outside the allowed categories is a violation',
  vio({ skills: legal.skills.map((s) => s.name === 'Prowl' ? rel('Prowl', 'Science') : s) })
    .includes('related_category'));
check('an explicit override makes an out-of-category pick legal',
  !vio({ skills: legal.skills.map((s) => s.name === 'Prowl' ? rel('Prowl', 'Science', { override: true }) : s) })
    .includes('related_category'));

// A per-category FLOOR, refused server-side (F6). Unlike the count and category
// rules above it cannot fire on a half-built character: a floor not yet met may
// still be met by picks not yet spent, so only an UNREACHABLE one is a
// violation. Without that gate every partial save would be refused.
{
  const floorCls = { ...vCls, name: 'Floor Test', skills: { ...vCls.skills,
    occ_related_skills: { count: 2, categories: ['Physical', 'Rogue'],
                          schedule: [{ level: 3, count: 1 }],
                          minimums: [{ count: 1, category: 'Rogue' }] } } };
  const withFloor = (relSkills) => validateCharacter({ ...legal, cls: floorCls,
    skills: legal.skills.filter((x) => x.type !== 'related').concat(relSkills) })
    .violations.map((v) => v.rule);

  check('a floor met is no violation',
    !withFloor([rel('Climbing', 'Physical'), rel('Prowl', 'Rogue')]).includes('related_minimum'));
  check('a floor spent out and unmet is a violation',
    withFloor([rel('Climbing', 'Physical'), rel('Swimming', 'Physical')]).includes('related_minimum'));
  check('a floor with a pick still to spend is NOT a violation',
    !withFloor([rel('Climbing', 'Physical')]).includes('related_minimum'));
  // The allowance grows on a schedule, and a floor rides along with it rather
  // than fighting it: level 3 grants one more pick, which is a pick the floor
  // can still be met with.
  check('a scheduled grant reopens a floor that was spent out',
    !validateCharacter({ ...legal, cls: floorCls, character: { level: 3 },
      skills: legal.skills.filter((x) => x.type !== 'related')
        .concat([rel('Climbing', 'Physical'), rel('Swimming', 'Physical')]) })
      .violations.map((v) => v.rule).includes('related_minimum'));
}
check('too many secondary skills is a violation',
  vio({ skills: legal.skills.concat([{ name: 'Astronomy', category: 'Science', type: 'secondary' }]) })
    .includes('secondary_count'));
// Choice groups warn but never block: a character does not record which group
// a skill was taken for, so counting by category is an approximation and must
// not be able to refuse a save.
check('an unsatisfied choice group warns rather than blocking', (() => {
  const r = validateCharacter({ ...legal, skills: legal.skills.filter((s) => s.name !== 'Pilot: Truck') });
  return r.warnings.some((w) => w.rule === 'choice_group')
      && !r.violations.some((v) => v.rule === 'choice_group');
})());

// Stored categories are unreliable — the wizard writes "Class" on every O.C.C.
// skill — so a supplied catalog wins over the stored value.
check('the catalog overrides a stored category', (() => {
  const catalog = new Map([['prowl', 'Science']]);
  const skills = legal.skills.map((s) => s.name === 'Prowl' ? { ...s, category: 'Rogue' } : s);
  const r = validateCharacter({ ...legal, skills, catalog });
  return r.violations.some((v) => v.rule === 'related_category' && v.skill === 'Prowl');
})());
check('a skill absent from the catalog falls back to its stored category', (() => {
  const r = validateCharacter({ ...legal, catalog: new Map() });
  return r.violations.length === 0;
})());
check('a duplicated skill is always a violation',
  vio({ skills: legal.skills.concat([rel('Climbing', 'Physical')]) }).includes('duplicate_skill'));
{
  // Radio: Basic removed — a class change, not the player's doing. No violation
  // of ANY name: a refusal added later would not have to be called `occ_…`.
  const without = vio({ skills: legal.skills.filter((s) => s.name !== 'Radio: Basic') });
  check('the class fixed skill list is not checked: a missing one is no violation of any rule',
    without.length === 0, JSON.stringify(without));
}
check('relatedAllowance adds base and grants',
  relatedAllowance(vCls, 1) === 2 && relatedAllowance(vCls, 3) === 3 && relatedAllowance(vCls, 9) === 3);

// Every violation must carry a readable `message`. The wizard prints these
// straight to the player, and a violation without one used to surface as
// "This character breaks its class rules" and nothing else — true, and useless
// for working out what to change.
{
  const cases = [
    // attribute_missing and attribute_minimum
    { character: { level: 1 }, cls: vCls, skills: [], attributes: {}, catalog: null },
    { character: { level: 1 }, cls: vCls, skills: [], attributes: { ME: 3 }, catalog: null },
    // related_count and secondary_count
    { character: { level: 1 }, cls: vCls, attributes: { ME: 12 }, catalog: null,
      skills: Array.from({ length: 9 }, (_, i) => ({ name: 'S' + i, type: 'related', category: 'Physical' })) },
    { character: { level: 1 }, cls: vCls, attributes: { ME: 12 }, catalog: null,
      skills: Array.from({ length: 9 }, (_, i) => ({ name: 'T' + i, type: 'secondary' })) },
    // duplicate_skill
    { character: { level: 1 }, cls: vCls, attributes: { ME: 12 }, catalog: null,
      skills: [{ name: 'Climbing', type: 'related', category: 'Physical' },
               { name: 'Climbing', type: 'related', category: 'Physical' }] },
  ];
  const seen = new Set();
  const unreadable = [];
  for (const c of cases) {
    for (const v of validateCharacter(c).violations) {
      seen.add(v.rule);
      if (typeof v.message !== 'string' || !v.message.trim()) unreadable.push(v.rule);
    }
  }
  check('the cases between them produce several distinct rules', seen.size >= 4,
    'only saw: ' + [...seen].join(', '));
  check('every violation carries a readable message', unreadable.length === 0,
    'missing on: ' + unreadable.join(', '));
  // The message has to name the thing, or it cannot be acted on.
  const attrCase = validateCharacter(cases[1]).violations.find((v) => v.rule === 'attribute_minimum');
  check('an attribute violation names the attribute and the minimum',
    !!attrCase && /ME/.test(attrCase.message) && /12/.test(attrCase.message), attrCase?.message);
}

// ---------- 1c3b. Creation-time powers, pool bounds, attribute ceilings ----
// The audit's F2. The powers a character is CREATED holding get the boundary
// level-up picks always had; pool maxima and attributes get advisory range
// checks. Violations only where no legitimate path exists — the class's
// auto-granted powers are exempt, per-grant attribution is never guessed at
// (a pick passes if ANY applicable pool admits it), and everything a class
// edit or a table ruling could explain warns instead of blocking.
section('Creation validation');
{
  // What a character is stored holding is drawn into the sheet's markup, so
  // the numbers among it have to be numbers. Its own function because
  // validateCharacter checks nothing for a character whose class was retired.
  const np = (o) => storedNumberProblems({ skills: legal.skills, attributes: legal.attributes, ...o });
  const withSkill = (extra) => ({ skills: [{ name: 'Prowl', category: 'Rogue', type: 'related', ...extra }] });
  check('a character whose numbers are numbers has no problem to report',
    np({}).length === 0 && np(withSkill({ pct: 25, per_level: 5, iq_bonus: 0 })).length === 0
    && np(withSkill({ pct: null })).length === 0 && np({ skills: undefined, attributes: undefined }).length === 0,
    JSON.stringify(np({})));
  check('a skill percentage, climb or I.Q. bonus that is a string is named',
    ['pct', 'per_level', 'iq_bonus'].every((k) =>
      np(withSkill({ [k]: '<b>' })).join() === `skill ${k} must be a number`
      && np(withSkill({ [k]: '5' })).length === 1));
  check('and so is an attribute that is one, or is not finite',
    np({ attributes: { ME: '<b>' } }).join() === 'attribute ME must be a number'
    && np({ attributes: { ME: Infinity } }).length === 1 && np({ attributes: { ME: {} } }).length === 1);
  check('skills that are not a list and attributes that are not an object are refused whole',
    np({ skills: 'x' }).length === 1 && np({ attributes: [1] }).length === 1 && np({ attributes: 'x' }).length === 1);
}
{
  const magicCls = { ...vCls, magic: { spells_starting: 2, spell_levels_allowed: [1, 2] } };
  const pcat = {
    spell: new Map([
      ['zap', { name: 'Zap', level: 1, ppe: 2, system: null }],
      ['big zap', { name: 'Big Zap', level: 5, ppe: 20, system: null }],
      ['gold zap', { name: 'Gold Zap', level: 1, ppe: 2, system: 'palladium-fantasy' }],
    ]),
    psionic: new Map([
      ['see', { name: 'See', category: 'Sensitive', isp: 2, system: null }],
      ['mend', { name: 'Mend', category: 'Healing', isp: 4, system: null }],
      ['crush', { name: 'Crush', category: 'Super', isp: 10, system: null }],
    ]),
  };
  const val = (o) => validateCharacter({ ...legal, cls: magicCls, powerCatalog: pcat, ...o });
  const rules = (o) => val(o).violations.map((v) => v.rule);
  const sp = (n) => ({ type: 'spell', name: n });
  const psi = (n) => ({ type: 'psionic', name: n });

  check('powers within the starting allowance pass',
    rules({ powers: [sp('Zap')] }).length === 0,
    JSON.stringify(val({ powers: [sp('Zap')] }).violations));
  check('a caller that supplies no powers has none checked', rules({}).length === 0);
  check('over the starting count is a violation',
    rules({ powers: [sp('Zap'), sp('Gold Zap'), sp('Big Zap')] }).includes('power_count'));
  check('a spell above the allowed levels is a violation',
    rules({ powers: [sp('Big Zap')] }).includes('power_level_cap'));
  check('a power the catalog lacks is a violation',
    rules({ powers: [sp('Nonsense')] }).includes('power_unknown'));
  check('a wrong-system pick is named as such, not reported missing',
    rules({ system: 'rifts', powers: [sp('Gold Zap')] }).includes('power_system'));
  check('an auto-granted power is exempt from the count and the caps', (() => {
    const cls2 = { ...vCls, magic: { spells_starting: 1, spell_levels_allowed: [1], spells: ['Big Zap'] } };
    return validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat,
      powers: [sp('Big Zap'), sp('Zap')] }).violations.length === 0;
  })());
  check('a duplicated power is a violation',
    rules({ powers: [sp('Zap'), sp('Zap')] }).includes('duplicate_power'));
  check('a psionic outside the allowed categories is a violation', (() => {
    const cls2 = { ...vCls, psionics: { type: 'major', powers_starting: 2, categories_allowed: ['Sensitive', 'Healing'] } };
    return validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat, powers: [psi('Crush')] })
      .violations.some((v) => v.rule === 'power_category');
  })());
  check('a named list replaces the category gate, both ways', (() => {
    const cls2 = { ...vCls, psionics: { type: 'major', powers_starting: 2, categories_allowed: ['Sensitive'], powers_from: ['Crush'] } };
    const on = validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat, powers: [psi('Crush')] });
    const off = validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat, powers: [psi('Mend')] });
    return on.violations.length === 0 && off.violations.some((v) => v.rule === 'power_not_on_list');
  })());
  // BOOK-INGEST-AUDIT F65: the same at level-up. A list on a schedule entry
  // replaces that grant's categories, so a listed Super power fills it under a
  // Sensitive gate - the Healing Shaman's eight, levels 3-12 - and an unlisted
  // Healing power cannot. Nothing in the validator changed: it reads the grants
  // powerGrantsFor builds, which used to drop the list.
  check('a level-up grant\'s named list replaces its category gate, both ways', (() => {
    const cls2 = { ...vCls, psionics: { type: 'major', powers_starting: 1, categories_allowed: ['Sensitive'],
      powers_schedule: [{ level: 3, count: 1, from: ['Crush'] }] } };
    const at3 = (names) => validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat,
      character: { level: 3 }, powers: names.map(psi) });
    const on = at3(['See', 'Crush']);
    const off = at3(['See', 'Mend']);
    return on.violations.length === 0 && off.violations.some((v) => v.rule === 'power_category');
  })());
  // BOOK-INGEST-AUDIT F69: a category entry may be an OBJECT narrowing what it
  // admits (F16), and the allowed set was built by String()-ing each entry, so
  // an object became the literal "[object object]", no power's category ever
  // matched, and the CREATE endpoint answered 422. Three live classes could not
  // be saved with the starting psionics their own books grant.
  check('an object category gate admits a power in it, and still refuses the one it excepts', (() => {
    const pcat2 = { spell: pcat.spell, psionic: new Map([...pcat.psionic,
      ['sense', { name: 'Sense', category: 'Sensitive', isp: 2, system: null }]]) };
    const cls2 = { ...vCls, psionics: { type: 'major', powers_starting: 1,
      powers_starting_groups: [{ count: 1, categories: [{ name: 'Sensitive', except: ['See'] }] }] } };
    const run = (n) => validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat2, powers: [psi(n)] });
    return run('Sense').violations.length === 0
      && run('See').violations.some((v) => v.rule === 'power_category');
  })());
  check('and a refusal names the category rather than [object Object]', (() => {
    const cls2 = { ...vCls, psionics: { type: 'major', powers_starting: 1,
      powers_starting_groups: [{ count: 1, categories: [{ name: 'Sensitive', except: ['See'] }] }] } };
    const v = validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat, powers: [psi('Mend')] })
      .violations.find((x) => x.rule === 'power_category');
    return !!v && v.message.includes('Sensitive') && !v.message.toLowerCase().includes('[object');
  })());
  // A string gate has to behave exactly as it did - the whole point of using
  // the shared matcher rather than a second rule.
  check('a plain string gate is unchanged by that', (() => {
    const cls2 = { ...vCls, psionics: { type: 'major', powers_starting: 2, categories_allowed: ['Sensitive', 'Healing'] } };
    const ok = validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat, powers: [psi('See'), psi('Mend')] });
    const no = validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat, powers: [psi('Crush')] });
    return ok.violations.length === 0 && no.violations.some((v) => v.rule === 'power_category');
  })());
  // The starting pick used to be ONE count and ONE gate, so a spell pick could
  // not be bounded by a name at all and a split pick had to be flattened into
  // its widest gate - which is how the Delphi Juicer came to allow four Super
  // where its book grants one. CLASS-AUDIT.md S1 and S9.
  check('a named list bounds the STARTING spell pick, not just a level cap', (() => {
    const cls2 = { ...vCls, magic: { spells_starting: 1, spell_levels_allowed: [1, 2], spells_from: ['Big Zap'] } };
    // Big Zap is a level 5 spell, so the named list has to REPLACE the cap
    // rather than intersect with it, or the book's own list would be illegal.
    const on = validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat, powers: [sp('Big Zap')] });
    const off = validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat, powers: [sp('Zap')] });
    return on.violations.length === 0 && off.violations.some((v) => v.rule === 'power_not_on_list');
  })());
  check('a split starting pick holds each group to its own categories', (() => {
    const cls2 = { ...vCls, psionics: { type: 'master', powers_starting: 2,
      powers_starting_groups: [{ count: 1, categories: ['Healing'] }, { count: 1, categories: ['Super'] }] } };
    const legalPick = validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat,
      powers: [psi('Mend'), psi('Crush')] });
    // Two Super is the loadout the flattened shape allowed and the book forbids.
    const bothSuper = validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat,
      powers: [psi('Crush'), psi('See')] });
    return legalPick.violations.length === 0
        && bothSuper.violations.some((v) => v.rule === 'power_category');
  })());
  check('a split pick still counts against the total, not per group', (() => {
    const cls2 = { ...vCls, psionics: { type: 'master', powers_starting: 2,
      powers_starting_groups: [{ count: 1, categories: ['Healing'] }, { count: 1, categories: ['Super'] }] } };
    return validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat,
      powers: [psi('Mend'), psi('Crush'), psi('See')] }).violations.some((v) => v.rule === 'power_count');
  })());
  check('a group inherits the block gate when it names none', (() => {
    const cls2 = { ...vCls, psionics: { type: 'major', powers_starting: 2, categories_allowed: ['Healing'],
      powers_starting_groups: [{ count: 1 }, { count: 1, categories: ['Sensitive'] }] } };
    const ok = validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat, powers: [psi('Mend'), psi('See')] });
    const no = validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat, powers: [psi('Crush')] });
    return ok.violations.length === 0 && no.violations.some((v) => v.rule === 'power_category');
  })());
  // That stating only a count is unchanged by any of this is 'a plain string
  // gate is unchanged by that' above: the same class and the same two powers.
  check('a rolled focused psychic must keep to one category', (() => {
    const cls2 = { ...vCls, psionics: { type: 'major', powers_starting: 8,
      categories_allowed: ['Healing', 'Physical', 'Sensitive'], from_roll: true } };
    return validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat,
      character: { level: 1, psychic_shape: 'focused' }, powers: [psi('See'), psi('Mend')] })
      .violations.some((v) => v.rule === 'psionic_single_category');
  })());
  check('per-level grants raise the allowance for a veteran build', (() => {
    const cls2 = { ...vCls, magic: { spells_starting: 1, spells_per_level: 1 } };
    const three = [sp('Zap'), sp('Big Zap'), sp('Gold Zap')];
    const atOne = validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat, powers: three });
    const atThree = validateCharacter({ ...legal, cls: cls2, powerCatalog: pcat, powers: three,
      character: { level: 3 } });
    return atOne.violations.some((v) => v.rule === 'power_count')
        && !atThree.violations.some((v) => v.rule === 'power_count');
  })());
  check('every power violation carries a readable message', (() => {
    const all = val({ system: 'rifts',
      powers: [sp('Zap'), sp('Zap'), sp('Big Zap'), sp('Nonsense'), sp('Gold Zap')] }).violations;
    return all.length >= 4 && all.every((v) => typeof v.message === 'string' && v.message.trim());
  })());

  // Pool maxima: the dice are rolled client-side by design, so the check is
  // what the formula COULD roll, and a warning rather than a violation - a
  // re-imported formula would falsify an honest roll.
  const poolCls = { ...vCls, hit_points_base: 'P.E. + 1d6 per level', sdc_base: '3d6',
    bonuses: { pools: { sdc: 12 } } };
  const pw = (pools, character = { level: 1 }) => validateCharacter({
    ...legal, cls: poolCls, attributes: { ME: 14, PE: 10 }, pools, character });
  check('a pool inside its formula range raises nothing',
    !pw({ hp_max: 12, sdc_max: 20 }).warnings.some((w) => w.rule === 'pool_out_of_range'));
  check('a pool outside it warns rather than blocks', (() => {
    const r = pw({ hp_max: 900 });
    return r.warnings.some((w) => w.rule === 'pool_out_of_range') && r.violations.length === 0;
  })());
  check('a pool bonus widens the range it checks against',
    !pw({ sdc_max: 30 }).warnings.some((w) => w.rule === 'pool_out_of_range')
    && pw({ sdc_max: 31 }).warnings.some((w) => w.rule === 'pool_out_of_range'));
  check('the range grows with the levels climbed',
    pw({ hp_max: 40 }).warnings.some((w) => w.rule === 'pool_out_of_range')
    && !pw({ hp_max: 40 }, { level: 6 }).warnings.some((w) => w.rule === 'pool_out_of_range'));
  check('a pool with no formula is skipped, never guessed at',
    !pw({ mdc_max: 5000 }).warnings.some((w) => w.rule === 'pool_out_of_range'));

  // A BARE NUMBER per level (BOOK-INGEST-AUDIT F133) started being added on
  // level-up on 2026-10-12. It widens the range at the TOP only: a character
  // levelled before that gained nothing, so the old minimum is still legal,
  // and nothing is back-filled. The formula is the Tattooed Man's, 87-112 at
  // level 1.
  const flatCls = { ...vCls, ppe_base: '5d6+82, +10 per level of experience' };
  const fw = (ppe_max, level) => validateCharacter({ ...legal, cls: flatCls, attributes: { ME: 14, PE: 10 },
    pools: { ppe_max }, character: { level } }).warnings.find((w) => w.rule === 'pool_out_of_range');
  check('a level-5 pool at the minimum from before the bare number was read draws no warning',
    fw(87, 5) === undefined);
  check('a level-5 pool at the new maximum draws none either',
    fw(152, 5) === undefined);
  check('one over that maximum warns, and the range it names keeps the old floor', (() => {
    const w = fw(153, 5);
    return !!w && w.min === 87 && w.max === 152;
  })());
  check('one under the old floor still warns', !!fw(86, 5));
  check('dice per level still raise both ends, as they did', (() => {
    const w = pw({ hp_max: 14 }, { level: 6 });
    return !!w.warnings.find((x) => x.rule === 'pool_out_of_range' && x.min === 16 && x.max === 46);
  })());
  // "PER ADDITIONAL LEVEL" (F133's second phrasing) is DICE, and still raises
  // the top only: before it was read a Ley Line Walker gained nothing at any
  // level, so a level-5 one holding its level-1 minimum is legal. The formula
  // is production's, 60-210 at level 1 with P.E. 10.
  const llwCls = { ...vCls, ppe_base: '3d6x10+20 plus P.E. attribute number, +3d6 per additional level starting at level two' };
  const lw = (ppe_max, level) => validateCharacter({ ...legal, cls: llwCls, attributes: { ME: 14, PE: 10 },
    pools: { ppe_max }, character: { level } }).warnings.find((w) => w.rule === 'pool_out_of_range');
  check('a level-5 Ley Line Walker at the minimum from before "per additional level" was read draws no warning',
    lw(60, 5) === undefined);
  check('nor does one at the new maximum, and one over it warns with the old floor kept', (() => {
    const w = lw(283, 5);
    return lw(282, 5) === undefined && !!w && w.min === 60 && w.max === 282;
  })());
  // AN AMOUNT WITH A WORD BEFORE THE PHRASE (F133's third phrasing) goes the
  // same way: the top only. The formula is the Night Witch's P.P.E. in
  // production, 30-90 at level 1 with P.E. 10, and the Flame Wind hatchling's
  // M.D.C., 100-400.
  const nwCls = { ...vCls, ppe_base: '2d4x10 plus the P.E. attribute number, and 2d6 more per level of experience',
    mdc_base: '1D4x100, +10 M.D.C. per level of experience' };
  const nw = (pools, level) => validateCharacter({ ...legal, cls: nwCls, attributes: { ME: 14, PE: 10 },
    pools, character: { level } }).warnings.find((w) => w.rule === 'pool_out_of_range');
  check('a level-5 Night Witch at the minimum from before "2d6 more per level" was read draws no warning',
    nw({ ppe_max: 30 }, 5) === undefined && nw({ mdc_max: 100 }, 5) === undefined);
  check('nor does one at the new maximum, and one over it warns with the old floor kept', (() => {
    const w = nw({ ppe_max: 139 }, 5);
    const m = nw({ mdc_max: 441 }, 5);
    return nw({ ppe_max: 138 }, 5) === undefined && !!w && w.min === 30 && w.max === 138
      && nw({ mdc_max: 440 }, 5) === undefined && !!m && m.min === 100 && m.max === 440;
  })());
  // A converted class's one M.D.C. maximum is bounded by the same rule.
  check('a converted M.D.C. pool takes a bare number at the top only',
    JSON.stringify(convertedMdcBounds({ mdc_from_hp_sdc: true, hit_points_base: 'P.E. x8, +10 per level',
      sdc_base: '3d6' }, { PE: 10 }, 5)) === '{"min":83,"max":138}');

  // The hard cap (F2 follow-up): the same finding becomes a violation when the
  // caller enforces — the create endpoint does, for a creator who is not the
  // campaign's GM — and stays the GM's warning otherwise. One finding, one
  // range computation, two homes; it must never appear in both.
  check('enforced, an out-of-range pool is a violation that names the range', (() => {
    const r = validateCharacter({ ...legal, cls: poolCls, attributes: { ME: 14, PE: 10 },
      pools: { hp_max: 900 }, enforcePools: true });
    const v = r.violations.find((x) => x.rule === 'pool_out_of_range');
    return !!v && /11-16/.test(v.message)
      && !r.warnings.some((x) => x.rule === 'pool_out_of_range');
  })());
  check('enforced, a rollable pool still passes',
    validateCharacter({ ...legal, cls: poolCls, attributes: { ME: 14, PE: 10 },
      pools: { hp_max: 12 }, enforcePools: true }).violations.length === 0);
  check('unenforced stays the warning — the GM tolerance and the audit', (() => {
    const r = validateCharacter({ ...legal, cls: poolCls, attributes: { ME: 14, PE: 10 },
      pools: { hp_max: 900 } });
    return r.violations.length === 0 && r.warnings.some((w) => w.rule === 'pool_out_of_range');
  })());

  // Attribute ceilings: advisory, because Manual entry exists for numbers a
  // table decided, and the app must not become the GM.
  check('an attribute above its dice ceiling warns and never blocks', (() => {
    const r = validateCharacter({ ...legal, attributes: { ME: 14, PS: 45 } });
    return r.warnings.some((w) => w.rule === 'attribute_above_ceiling' && w.attribute === 'PS')
        && r.violations.length === 0;
  })());
  check('30 off a plain 3d6 is exceptional dice, not a flag',
    !validateCharacter({ ...legal, attributes: { ME: 14, PS: 30 } })
      .warnings.some((w) => w.rule === 'attribute_above_ceiling'));
  check('racial dice raise the ceiling with them', (() => {
    const cls2 = { ...vCls, attribute_dice: { PS: '4d6+12' } };
    return !validateCharacter({ ...legal, cls: cls2, attributes: { ME: 14, PS: 34 } })
      .warnings.some((w) => w.rule === 'attribute_above_ceiling');
  })());

  // A CLASS's own cap on an attribute (F32), advisory for the same reason and
  // by the same decision - AUDIT.md F2's follow-up made pools a hard cap for
  // non-GM creators and deliberately left every attribute check a warning.
  // The posture is the half of this worth pinning: the character still saves.
  const capCls = { ...vCls, attribute_maximums: { PB: 12 } };
  check('an attribute above the class maximum warns and never blocks', (() => {
    const r = validateCharacter({ ...legal, cls: capCls, attributes: { ME: 14, PB: 18 } });
    return r.violations.length === 0
        && r.warnings.some((w) => w.rule === 'attribute_above_class_maximum'
             && w.attribute === 'PB' && w.maximum === 12 && w.value === 18);
  })());
  check('a value exactly at the cap is not flagged',
    !validateCharacter({ ...legal, cls: capCls, attributes: { ME: 14, PB: 12 } })
      .warnings.some((w) => w.rule === 'attribute_above_class_maximum'));
  check('an attribute the character does not have cannot break the cap',
    !validateCharacter({ ...legal, cls: capCls, attributes: { ME: 14 } })
      .warnings.some((w) => w.rule === 'attribute_above_class_maximum'));
  check('the cap warning names the attribute and the number',
    /PB/.test(validateCharacter({ ...legal, cls: capCls, attributes: { ME: 14, PB: 18 } })
      .warnings.find((w) => w.rule === 'attribute_above_class_maximum').message));

  // The primitives, pinned directly: one parse path serves the roll and the
  // bounds, so these numbers are the contract.
  check('poolFormulaBounds brackets the Stone Master formula exactly',
    JSON.stringify(poolFormulaBounds('P.E. x2 + 2d6 per level', { PE: 18 }, 30)) === '{"min":68,"max":78}');
  check('diceBounds reads a modifier with the dice',
    JSON.stringify(diceBounds('1d6+1')) === '{"min":2,"max":7}');
  check('attributeCeiling knows the exceptional chain and its limits',
    attributeCeiling('3d6') === 30 && attributeCeiling('2d6') === 24
    && attributeCeiling('4d6') === 24 && attributeCeiling('3d6+6') === 36
    && attributeCeiling('not dice') === null);

  // ── a FIXED attribute value (BOOK-INGEST-AUDIT.md F8) ────────────────────
  // The Naruni Repo-Bot's chassis has "a P.S. of 50, P.P. 26". Before this, a
  // bare integer matched no grammar, so rollAttribute discarded it, rolled 3d6,
  // AND rewrote the notation to match — a class that says the attribute is 50
  // and is not heard.
  {
    const r = rollAttribute('50');
    check('a fixed attribute value is returned unchanged, not rolled',
      r.total === 50 && r.base === 50 && r.modifier === 0);
    check('and it reports its OWN notation rather than 3d6',
      r.notation === '50', `notation was ${r.notation}`);
    check('a fixed value earns no exceptional die - it is not a roll',
      r.exceptional.length === 0);
    check('and it is its own ceiling, so the server-side gate finally covers it',
      attributeCeiling('50') === 50);
    check('a fixed value reads the same through evalDice and diceBounds',
      evalDice('50') === 50 && JSON.stringify(diceBounds('50')) === '{"min":50,"max":50}');
  }

  // The grammar must stay NARROW, or this trades a silent substitution for a
  // silent acceptance. Only a bare integer counts; anything else still falls
  // through to 3d6, and is now an ERROR at import time rather than a surprise.
  check('dice still parse as dice, and the fallback still fires for real junk',
    rollAttribute('3d6+2').notation === '3d6+2'
    && rollAttribute('garbage').notation === '3d6'
    && rollAttribute('50 lbs').notation === '3d6');
  check('isAttributeExpr admits all three grammars and nothing else',
    isAttributeExpr('50') && isAttributeExpr('3d6') && isAttributeExpr('2d4x10+6')
    && isAttributeExpr('N/A')
    && !isAttributeExpr('50 lbs') && !isAttributeExpr('none') && !isAttributeExpr(''));

  // ── an ABSENT attribute (BOOK-INGEST-AUDIT.md F5) ────────────────────────
  // The Machine People have no constitution and the Pleasurer no fixed beauty,
  // and their books say so with "N/A". Omitting the key and writing a number
  // produced the SAME character, because app.js resolved a missing entry as
  // 3d6 — so both sheets showed a score the book denies.
  check('an absent attribute is null, not a roll and not a zero',
    rollAttribute('N/A') === null && rollAttribute('n/a') === null);
  check('and it has no ceiling to exceed',
    attributeCeiling('N/A') === null);
  check('isAbsentAttribute is narrow — only the literal the books print',
    isAbsentAttribute('N/A') && isAbsentAttribute(' n/a ')
    && !isAbsentAttribute('NA') && !isAbsentAttribute('none')
    && !isAbsentAttribute('0') && !isAbsentAttribute('3d6'));
  // null is the ONE thing that must not be confused with a rolled value, so
  // pin the difference from the two neighbours it sits between.
  check('absent, fixed and rolled are three different answers',
    rollAttribute('N/A') === null
    && rollAttribute('0').total === 0
    && rollAttribute('3d6').total >= 3);
}

// ---------- Games without psionics or magic ----------
// Dead Reign (p.187-188) and Splicers (pp.167-168) rule psionics and magic out
// for the whole game (Nate, 2026-12-20). The switch is one map in
// js/class-keys.js, read where a class is asked whether it rolls on the Random
// Psionics Table and where its starting and level-up picks are built, so a
// class that forgets `psionics_allowed: false` is still offered neither. The
// list is read off the map, not typed here; the two the ruling names are
// pinned beside it so an emptied map cannot pass.
section('Games without psionics or magic');
{
  const without = classKeys.SYSTEMS_WITHOUT;
  check('one map lists the systems without psionics and without magic, and both rulings are in it',
    !!without && ['dead-reign', 'splicers'].every((s) =>
      without.psionics?.includes(s) && without.magic?.includes(s)),
    JSON.stringify(without));
  // A class that says nothing about psionics, and carries a spell pick and a
  // psionic pick anyway: what a data script that missed the ruling would write.
  const careless = (system) => ({
    ...vCls, system,
    magic: { type: 'spell', spells_starting: 1, spells_per_level: 1 },
    psionics: { type: 'minor', isp_base: 'M.E.', powers_starting: 1, powers_per_level: 1 },
  });
  const quiet = (system) => ({ ...vCls, system });
  const pcat = {
    spell: new Map([['zap', { name: 'Zap', level: 1, ppe: 2, system: null }]]),
    psionic: new Map([['see', { name: 'See', category: 'Sensitive', isp: 2, system: null }]]),
  };
  const picks = [{ type: 'spell', name: 'Zap' }, { type: 'psionic', name: 'See' }];
  const refused = (cls) => validateCharacter({ ...legal, cls, system: cls.system, powerCatalog: pcat,
    powers: picks }).violations.filter((v) => v.rule === 'power_count').map((v) => v.kind).sort().join();
  const app = readFileSync(join(appDir, 'app.js'), 'utf8');
  const from = app.indexOf('function psiConfig(cls)');
  const end = from === -1 ? -1 : app.indexOf('\n}', from);
  const psiConfig = end === -1 ? null : new Function('systemAllows', 'PSI_DEFAULT_COUNTS',
    app.slice(from, end) + '\n}\nreturn psiConfig;')(classKeys.systemAllows, { minor: 2, major: 6, master: 8 });
  check('the wizard\'s psionic picker can be cut out of app.js', !!psiConfig);
  for (const system of [...new Set(['dead-reign', 'splicers',
    ...(without?.psionics || []), ...(without?.magic || [])])]) {
    check(`${system}: a class with no psionics_allowed key is not offered the Random Psionics Table`,
      rollsForPsionics(quiet(system)) === false
      && withRolledPsionics(quiet(system), { psychic_tier: 'major' }).psionics === undefined);
    check(`${system}: no starting spell or psionic pick is offered, and no level-up grants one`, (() => {
      const c = careless(system);
      return startingPicksFor(c, 'spell').applicable === false
        && startingGroups(c, 'psionic').length === 0
        && (psiConfig ? psiConfig(c) === null : false)
        && powerGrantsFor(c, 1, 5).every((g) => g.kind !== 'spell' && g.kind !== 'psionic');
    })());
    check(`${system}: the server refuses a submitted spell and psionic pick`,
      refused(careless(system)) === 'psionic,spell', refused(careless(system)));
  }
  // And nothing moves for a game that has both.
  check('rifts: the same classes still roll, are offered both picks, and keep them',
    rollsForPsionics(quiet('rifts')) === true
    && startingPicksFor(careless('rifts'), 'spell').total === 1
    && startingGroups(careless('rifts'), 'psionic').length === 1
    && (psiConfig ? psiConfig(careless('rifts'))?.count === 1 : false)
    && powerGrantsFor(careless('rifts'), 1, 3).filter((g) => g.kind === 'spell' || g.kind === 'psionic').length === 4
    && refused(careless('rifts')) === '', refused(careless('rifts')));
}

// The Secondary skills a whole game bars (Splicers printed 186): one list for
// every class, read by the wizard's Secondary picker, the level-up grants, the
// NPC generator and the validator. Every other game stays unrestricted.
section('Secondary skills a game bars');
{
  const row = (name, category) => ({ name, category, systems: null, base: 30, per_level: 5 });
  // Catalog names and categories as the catalog files them (read off --local
  // 2026-12-21): Espionage, a Medical skill outside the named few, a Hand to
  // Hand style, a barred W.P. family - and one allowed row from each of the
  // categories the book narrows.
  const BARRED = [row('Intelligence', 'Espionage'), row('Pick Locks', 'Espionage'),
    row('Paramedic', 'Medical'), row('Hand to Hand: Expert', 'Physical'), row('Acrobatics', 'Physical'),
    row('W.P. Bio-Weapons (Light)', 'Weapon Proficiencies'), row('W.P. Paired Weapons', 'Weapon Proficiencies'),
    row('Cryptography', 'Communications'), row('Masonry', 'Technical'), row('Spelunking', 'Wilderness'),
    row('Mathematics: Basic', 'Science'), row('Streetwise: Drugs', 'Rogue'), row('Sniper', 'Military')];
  const ALLOWED = [row('First Aid', 'Medical'), row('Holistic Medicine', 'Medical'), row('Swimming', 'Physical'),
    row('W.P. Knife', 'Weapon Proficiencies'), row('Radio: Basic', 'Communications'), row('Cook', 'Domestic'),
    row('Mathematics: Advanced', 'Science'), row('Gambling (Standard)', 'Rogue'), row('Camouflage', 'Military'),
    row('Land Navigation', 'Wilderness'), row('Computer Operation', 'Technical')];
  const CATALOG = [...BARRED, ...ALLOWED];
  const names = (rows) => rows.map((r) => r.name).sort().join(', ');
  const admitted = (cats) => CATALOG.filter((r) => categoryAllows(cats, r));

  const list = secondaryCategoriesFor('splicers');
  check('splicers has a Secondary list, every other game none', !!list
    && ['rifts', 'palladium-fantasy', 'heroes-unlimited', 'nightbane', 'dead-reign', null, undefined]
      .every((s) => secondaryCategoriesFor(s) === null));
  check('the Splicers list admits exactly the allowed rows', names(admitted(list)) === names(ALLOWED),
    names(admitted(list)));

  // The wizard: secondaryCatalog and catalogFor cut out of app.js and run.
  const app = readFileSync(join(appDir, 'app.js'), 'utf8');
  const cut = (head) => {
    const from = app.indexOf(head);
    const end = from === -1 ? -1 : app.indexOf('\n}', from);
    return end === -1 ? null : app.slice(from, end + 2);
  };
  const src = [cut('function catalogFor(categories)'), cut('function secondaryCatalog()')];
  const wizardPool = (system) => (src.every(Boolean)
    ? new Function('S', 'categoryAllows', 'namedByOnly', 'secondaryCategoriesFor',
      `${src.join('\n')}\nreturn secondaryCatalog();`)({ system, skillCatalog: CATALOG },
      categoryAllows, namedByOnly, secondaryCategoriesFor)
    : []);
  check('the wizard\'s Secondary picker can be cut out of app.js', src.every(Boolean));
  check('splicers: the wizard\'s Secondary picker offers the allowed rows and none of the barred',
    names(wizardPool('splicers')) === names(ALLOWED), names(wizardPool('splicers')));
  check('rifts: the wizard\'s Secondary picker is unchanged', names(wizardPool('rifts')) === names(CATALOG));

  // The level-up grants carry the game's list on a secondary grant only.
  const sched = (system) => ({ ...vCls, system, skills: { ...vCls.skills,
    secondary_skills: { count: 1, schedule: [{ level: 2, count: 1 }] } } });
  const second = (system) => skillGrantsFor(sched(system), 1, 3).find((g) => g.kind === 'secondary');
  check('splicers: a level-up Secondary grant admits the allowed rows and none of the barred',
    names(admitted(second('splicers')?.categories)) === names(ALLOWED),
    JSON.stringify(second('splicers')?.categories ?? null).slice(0, 80));
  check('rifts: a level-up Secondary grant is unrestricted, its related grant unchanged',
    second('rifts')?.categories === null
    && JSON.stringify(skillGrantsFor(sched('splicers'), 1, 3).find((g) => g.kind === 'related')?.categories)
      === JSON.stringify(vCls.skills.occ_related_skills.categories));

  // The validator, by the campaign's game and by the class's own.
  const secCls = { ...vCls, skills: { ...vCls.skills, secondary_skills: { count: 30 } } };
  const sec = (rows) => [...legal.skills.filter((s) => s.type !== 'secondary'),
    ...rows.map((r) => ({ name: r.name, category: r.category, type: 'secondary' }))];
  const refusedNames = (o) => validateCharacter({ ...legal, cls: secCls, ...o }).violations
    .filter((v) => v.rule === 'secondary_category').map((v) => v.skill).sort().join(', ');
  check('splicers campaign: the validator refuses every barred Secondary skill and no allowed one',
    refusedNames({ system: 'splicers', skills: sec(CATALOG) }) === names(BARRED),
    refusedNames({ system: 'splicers', skills: sec(CATALOG) }));
  check('a splicers class with no campaign given is judged by its own game',
    refusedNames({ cls: { ...secCls, system: 'splicers' }, skills: sec(BARRED.slice(0, 1)) }) === 'Intelligence');
  check('an override on a barred Secondary skill stands, as it does for a related one',
    refusedNames({ system: 'splicers', skills: [...sec([]),
      { name: 'Intelligence', category: 'Espionage', type: 'secondary', override: true }] }) === '');
  check('rifts: the validator refuses no Secondary skill by category',
    refusedNames({ system: 'rifts', skills: sec(CATALOG) }) === '');

  // The NPC generator, or a generated Splicers NPC is refused on create.
  const world = {};
  new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(world, world);
  const npcCls = { name: 'Test', system: 'splicers', attribute_requirements: {},
    skills: { occ_skills: [], occ_related_skills: { count: 0, categories: [] },
      secondary_skills: { count: ALLOWED.length, schedule: [{ level: 2, count: 1 }] } } };
  let npcSecondary = null;
  try {
    // The level-2 pick has no row left to take once level 1 took every allowed
    // one - so it is given one more, which only the right filter leaves alone.
    const extra = row('Sing', 'Domestic');
    const npc = generateNpc({ cls: npcCls, level: 2, catalog: [...CATALOG, extra], derive: world.derive,
      system: 'splicers' });
    npcSecondary = (npc.skills || []).filter((s) => s.type === 'secondary').map((s) => s.name).sort().join(', ');
  } catch (err) { npcSecondary = `threw: ${err.message}`; }
  check('splicers: a generated NPC\'s Secondary skills, level one and level two, are all allowed ones',
    npcSecondary === names([...ALLOWED, row('Sing', 'Domestic')]), npcSecondary);
}

section('Gear a game closes');
{
  // A catalog of every shape the rule tells apart: own-game metal and not,
  // 'both' and NULL rows, metal among them, and two other games' gear.
  const gear = (id, slug, system, metal = 0) => ({ id, slug, name: slug, system, metal });
  const CATALOG = [
    gear(1, 'bone-blade', 'splicers'), gear(2, 'rail-gun', 'splicers', 1),
    gear(3, 'rope', 'both'), gear(4, 'iron-pot', 'both', 1), gear(5, 'canteen', null),
    gear(6, 'nails', null, 1), gear(7, 'vibro-blade', 'rifts'), gear(8, 'longsword', 'palladium-fantasy'),
  ];
  const ids = (rows) => rows.map((r) => r.slug).sort().join(', ');
  const plagued = { id: 'splicer-occ', name: 'Splicer', system: 'splicers' };
  const immune = { ...plagued, id: 'technojacker', name: 'Technojacker', nanobot_immune: true };
  const { gearOffered, grantedGearSlugs, CLOSED_GEAR_SYSTEMS } = classKeys;

  check('splicers is the one closed-gear game', JSON.stringify(CLOSED_GEAR_SYSTEMS) === '["splicers"]');
  check('splicers: a plague-bound class is offered its own, both and NULL gear, none of it metal',
    ids(CATALOG.filter((r) => gearOffered(r, plagued))) === 'bone-blade, canteen, rope',
    ids(CATALOG.filter((r) => gearOffered(r, plagued))));
  check('splicers: a nanobot_immune class is offered the metal rows as well, still no other game\'s',
    ids(CATALOG.filter((r) => gearOffered(r, immune))) === 'bone-blade, canteen, iron-pot, nails, rail-gun, rope',
    ids(CATALOG.filter((r) => gearOffered(r, immune))));
  check('every other game is offered the whole catalog, as before',
    ['rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'dead-reign', 'beyond-the-supernatural',
      'ninjas-and-superspies', undefined].every((system) => CATALOG.every((r) => gearOffered(r, { system }))));

  // The wizard's picker: gearOnOffer cut out of app.js and run.
  const app = readFileSync(join(appDir, 'app.js'), 'utf8');
  const from = app.indexOf('function gearOnOffer()');
  const end = from === -1 ? -1 : app.indexOf('\n}', from);
  const src = end === -1 ? null : app.slice(from, end + 2);
  const offer = (cls) => (src
    ? new Function('S', 'gearOffered', `${src}\nreturn gearOnOffer();`)({ items: CATALOG, cls }, gearOffered)
    : []);
  check('the wizard\'s gear picker can be cut out of app.js', !!src);
  check('splicers: the wizard\'s Equipment picker offers no other game\'s gear and no metal',
    ids(offer(plagued)) === 'bone-blade, canteen, rope', ids(offer(plagued)));
  check('rifts: the wizard\'s Equipment picker is unchanged', offer({ system: 'rifts' }).length === CATALOG.length);
  check('the Equipment step lists, filters and adds from that picker, not the raw catalog',
    /const offered = gearOnOffer\(\);/.test(app) && /lone: only\(Picker\.filter\(gearOnOffer\(\)/.test(app)
    && /function addCatalog\(\) \{\n  const item = gearOnOffer\(\)\.find/.test(app.replace(/\r\n/g, '\n')));
  check('and granted gear still resolves against the whole catalog (findItem)',
    /function findItem\(slug\) \{[^}]*S\.items\.find/.test(app));

  // The create validator.
  const picked = (...slugs) => slugs.map((s) => ({ item_id: CATALOG.find((r) => r.slug === s).id, qty: 1 }));
  const refused = (cls, items, gearRedirects = {}) => validateCharacter({ ...legal, cls: { ...vCls, ...cls },
    items, gearRows: CATALOG, gearRedirects }).violations
    .filter((v) => v.rule === 'gear_not_offered').map((v) => v.slug).sort().join(', ');
  const ALL = CATALOG.map((r) => r.slug);
  check('splicers: the validator refuses another game\'s gear and metal, and nothing else',
    refused(plagued, picked(...ALL)) === 'iron-pot, longsword, nails, rail-gun, vibro-blade',
    refused(plagued, picked(...ALL)));
  check('splicers: a nanobot_immune class may hold metal, never another game\'s gear',
    refused(immune, picked(...ALL)) === 'longsword, vibro-blade', refused(immune, picked(...ALL)));
  const granting = { ...plagued, equipment_starting: [{ item_id: 'rail-gun' }, { choose: 1, from: ['old-sword', 'rope'] }] };
  check('gear the class grants passes, a fixed item or a choice\'s option through a redirect',
    refused(granting, picked('rail-gun', 'vibro-blade'), { 'old-sword': 'vibro-blade' }) === '',
    refused(granting, picked('rail-gun', 'vibro-blade'), { 'old-sword': 'vibro-blade' }));
  check('grantedGearSlugs names fixed items, choice options and their redirect targets',
    [...grantedGearSlugs(granting, { 'old-sword': 'vibro-blade' })].sort().join(', ')
      === 'old-sword, rail-gun, rope, vibro-blade');
  check('rifts: the validator refuses no gear', refused({ system: 'rifts' }, picked(...ALL)) === '');
  check('and judges nothing when the caller sends no gear rows',
    validateCharacter({ ...legal, cls: { ...vCls, ...plagued }, items: picked(...ALL) }).violations
      .every((v) => v.rule !== 'gear_not_offered'));

  // The flag itself.
  const md = (lines) => parseClassMarkdown(['---', 'id: x', 'name: X', 'system: splicers',
    'source_book: B p.1', 'category: occ', ...lines, '---', ''].join('\n'));
  const ok = md(['nanobot_immune: true']);
  check('nanobot_immune parses as a flag', ok.ok && ok.data.nanobot_immune === true, ok.errors.join('; '));
  check('and may only be true', md(['nanobot_immune: yes']).errors.some((e) => /^nanobot_immune is a flag/.test(e)));
  check('and warns on a game that closes no gear',
    parseClassMarkdown('---\nid: x\nname: X\nsystem: rifts\nsource_book: B p.1\ncategory: occ\nnanobot_immune: true\n---\n')
      .warnings.some((w) => /^nanobot_immune is read only in splicers/.test(w)));
  check('an immune occupation makes its race-and-occupation pair immune',
    combineClasses({ id: 'r', name: 'R', category: 'rcc', system: 'splicers' },
      { id: 'o', name: 'O', category: 'occ', system: 'splicers', nanobot_immune: true }).nanobot_immune === true);
}

// ---------- Bio-E bought at creation (plan sys-03-splicers-code, row 14) ----------
// A crafted create cannot buy what the wizard's Bio-E step would refuse: the
// validator judges `bio_e` with js/bio-e.js. SYNTHETIC rows in migration 101's
// shape, never book rows, so a data fix cannot move these checks.
section('Bio-E bought at creation');
{
  const row = (slug, grp, cost, extra = {}) => ({ slug, name: slug, grp, cost, step_cost: null, cap: null,
    constructs: null, metabolisms: null, requires: null, replaces: null, ...extra });
  const ROWS = [
    row('t-eyes', 'sensory', 10, { constructs: '["host-armor","war-mount"]' }),
    row('t-plates', 'defense', 20, { step_cost: 5, cap: 3 }),
    row('t-sun', 'light-cell', 30, { constructs: '["host-armor"]', metabolisms: '{"only":["Photosynthetic"]}' }),
    row('t-gun', 'ranged', 40, { constructs: '["host-armor"]', requires: '["t-eyes"]' }),
    row('t-gun-mk2', 'ranged', 25, { constructs: '["host-armor"]', replaces: 't-gun' }),
    row('t-horn', 'melee', 15, { cap: 1 }),
  ];
  const splicer = { ...vCls, name: 'Test Splicer', system: 'splicers', bio_e_pools: [
    { construct: 'host-armor', dice: '1d6x10', count: 1 },
    { construct: 'war-mount', dice: '1d6x10', count: 1, groups: ['defense', 'sensory'] },
  ] };
  const it = (slug, extra = {}) => ({ slug, count: 1, level: 1, ...extra });
  const armor = (items, extra = {}) => ({ construct: 'host-armor', metabolism: 'Photosynthetic',
    ledger: [{ level: 1, rolled: 100, spent: null, banked: null }], items, ...extra });
  const mount = (items, extra = {}) => ({ construct: 'war-mount', metabolism: null,
    ledger: [{ level: 1, rolled: 40, spent: null, banked: null }], items, ...extra });
  const GOOD = [armor([it('t-eyes'), it('t-sun'), it('t-gun')]), mount([it('t-plates'), it('t-eyes')])];
  const judge = (bioE, o = {}) => validateCharacter({ ...legal, cls: splicer, bioE, bioERows: ROWS, ...o })
    .violations.filter((v) => v.rule === 'bio_e');
  const says = (bioE, re) => {
    const found = judge(bioE);
    return [found.length === 1 && re.test(found[0].message), found.map((v) => v.message).join(' | ') || 'saved'];
  };

  check('a build the rules allow saves: 80 of 100 at creation and 30 of 40, prerequisite held',
    judge(GOOD).length === 0, judge(GOOD).map((v) => v.message).join(' | '));
  check('and so does a character holding no constructs at all', judge([]).length === 0);

  check('overspend: 115 Bio-E of items on a construct that rolled 100 is refused',
    ...says([armor([it('t-eyes'), it('t-sun'), it('t-gun'), it('t-plates'), it('t-horn')])],
      /level 1 has 100 Bio-E left; this costs 115/));
  check('overspend: the ledger\'s own spent and banked cannot hide it (the items are the truth)',
    ...says([armor([it('t-eyes'), it('t-sun'), it('t-gun'), it('t-plates'), it('t-horn')],
      { ledger: [{ level: 1, rolled: 100, spent: 0, banked: 100 }] })], /Bio-E left/));

  check('wrong construct: one the class does not grow is refused',
    ...says([...GOOD, mount([], { construct: 'wing-pack' })], /Test Splicer grows no Wing Pack/));
  check('wrong construct: a second Host Armor where the class grows one is refused',
    ...says([...GOOD, armor([])], /grows 1 Host Armor at level 1; this character holds more/));
  check('wrong construct: an item not offered to it is refused',
    ...says([mount([it('t-gun')])], /t-gun is not offered to a war-mount/));
  check('wrong construct: an item outside its pool\'s groups is refused',
    ...says([mount([it('t-horn')])], /a war-mount buys no melee features/));
  check('an item the catalog lacks is refused by name',
    ...says([armor([it('t-nothing')])], /t-nothing is not in the Bio-E catalog/));

  check('wrong metabolism: a Photosynthetic-only item on a Carnivore is refused',
    ...says([armor([it('t-sun')], { metabolism: 'Carnivore' })], /t-sun needs a Photosynthetic metabolism/));
  check('wrong metabolism: one the game does not print is refused',
    ...says([armor([], { metabolism: 'Granite' })], /Granite is not a metabolism/));
  check('wrong metabolism: a metabolism on a construct that takes none is refused',
    ...says([mount([], { metabolism: 'Carnivore' })], /a War Mount takes no metabolism/));

  check('missing requires: a gun without the eyes it needs is refused',
    ...says([armor([it('t-gun')])], /t-gun needs t-eyes first/));

  check('past cap: four plates where the cap is three are refused',
    ...says([armor([it('t-plates', { count: 4 })])], /t-plates is at its most \(3\)/));
  check('past cap: the count is summed when one item is split across two entries',
    ...says([armor([it('t-horn'), it('t-horn')])], /t-horn is at its most \(1\)/));
  check('a second of an item bought once is refused',
    ...says([armor([it('t-sun', { count: 2 })])], /t-sun is bought once/));

  check('upgrade at creation: a chain step that replaces another is refused',
    ...says([armor([it('t-eyes'), it('t-gun-mk2')])], /t-gun-mk2 is an upgrade, and nothing is upgraded at creation/));
  check('upgrade at creation: a further step of a stepped item is refused',
    ...says([armor([it('t-plates', { count: 2 })])], /t-plates is an upgrade/));
  check('an item dated to a later level than the construct\'s creation is refused',
    ...says([armor([it('t-eyes', { level: 2 })], { ledger: [{ level: 1, rolled: 100 }, { level: 2, rolled: 10 }] })],
      /dated level 2; creation buys at the level the Host Armor was grown \(1\)/));

  check('nothing is judged when the caller sends no bio_e_items rows',
    validateCharacter({ ...legal, cls: splicer, bioE: [armor([it('t-nothing')])] }).violations
      .every((v) => v.rule !== 'bio_e'));
  const create = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator', 'characters.js'), 'utf8');
  check('the create endpoint hands the validator its bio_e and the rows those items name',
    /bioE: bioE\.list,\s*\n\s*bioERows: cls \? await loadBioERows\(env, bioE\.list\) : null,/.test(create.replace(/\r\n/g, '\n')));
}

}
