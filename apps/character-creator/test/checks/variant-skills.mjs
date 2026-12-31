// A variant that overrides skills, and the major-psionic penalty.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { abilityOffersPsionics, applyAbilities, applyVariant, combineClasses, parseClassMarkdown,
         psionicsTableLeftRolling }
  from '../../js/parser.js';
import { rollsForPsionics, withRolledPsionics } from '../../js/psionics.js';
import { check, section, wantSection } from '../harness.mjs';

const SECTIONS = [
  'Variant skills & psionic penalty',
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- 1c27. Variant skill overrides & the major-psionic penalty ----------
section('Variant skills & psionic penalty');
{
  const mk = (variantBody) => parseClassMarkdown(
    `---\nid: t\nname: T\nsystem: palladium-fantasy\nsource_book: B\ncategory: rcc\nskills:\n  occ_skills:\n    - { name: "Basic Math", base: 96, per_level: 0 }\n    - { name: "Advanced Math", base: 96, per_level: 0 }\n  occ_related_skills:\n    count: 8\n    categories: ["Wilderness"]\n  secondary_skills:\n    count: 4\nvariants:\n  - id: hatchling\n    name: "T Hatchling"\n${variantBody}\n  - id: adult\n    name: "T Adult"\n---\n\n## Lore\n\nx\n`);

  const ok = mk('    skill_overrides:\n      - { name: "Advanced Math", base: 45, per_level: 5 }');
  check('a skill override parses', ok.ok, JSON.stringify(ok.errors));
  check('the override applies to its own stage only', (() => {
    const get = (c, n) => c.skills.occ_skills.find((s) => s.name === n)?.base;
    return get(applyVariant(ok.data, 'hatchling'), 'Advanced Math') === 45
      && get(applyVariant(ok.data, 'adult'), 'Advanced Math') === 96;
  })());
  check('skills the override does not name are untouched', (() => {
    const c = applyVariant(ok.data, 'hatchling');
    return c.skills.occ_skills.find((s) => s.name === 'Basic Math').base === 96;
  })());
  check('per_level can be overridden too', (() => {
    const c = applyVariant(ok.data, 'hatchling');
    return c.skills.occ_skills.find((s) => s.name === 'Advanced Math').per_level === 5;
  })());
  // The base class must not be mutated: applyVariant is called repeatedly on
  // the same parsed object, and a stage bleeding into the next would be silent.
  check('applying a variant does not mutate the class', (() => {
    applyVariant(ok.data, 'hatchling');
    return ok.data.skills.occ_skills.find((s) => s.name === 'Advanced Math').base === 96;
  })());
  check('skill_overrides does not leak onto the resolved class',
    !('skill_overrides' in applyVariant(ok.data, 'hatchling')));

  // An override restates a number; it is not a way to add a skill.
  check('naming a skill the class does not grant is an error', (() => {
    const r = mk('    skill_overrides:\n      - { name: "Prowl", base: 30 }');
    return !r.ok && r.errors.some((e) => /does not grant/.test(e));
  })());
  check('an override that changes nothing is an error',
    !mk('    skill_overrides:\n      - { name: "Basic Math" }').ok);
  check('a non-numeric override is an error',
    !mk('    skill_overrides:\n      - { name: "Basic Math", base: "lots" }').ok);
  check('skill_overrides must be a list',
    !mk('    skill_overrides: "Basic Math"').ok);

  // ── the major psionic's price (p.21) ──
  const cls = mk('').data;
  const rolled = (tier) => withRolledPsionics(cls, { psychic_tier: tier, psychic_shape: 'broad' });

  check('a rolled major halves the related-skill count',
    rolled('major').skills.occ_related_skills.count === 4);
  check('a rolled minor pays nothing',
    rolled('minor').skills.occ_related_skills.count === 8);
  check('halving rounds down', (() => {
    const odd = mk('').data;
    odd.skills.occ_related_skills = { ...odd.skills.occ_related_skills, count: 7 };
    return withRolledPsionics(odd, { psychic_tier: 'major' }).skills.occ_related_skills.count === 3;
  })());
  // "Secondary skills are not affected."
  check('secondary skills are untouched',
    rolled('major').skills.secondary_skills.count === 4);
  check('the class is not mutated by the penalty',
    cls.skills.occ_related_skills.count === 8);
  // A psychic O.C.C. never rolls, so it never pays this price.
  check('a class-granted major psionic pays nothing', (() => {
    const mage = { skills: { occ_related_skills: { count: 8 } }, psionics: { type: 'major' } };
    return withRolledPsionics(mage, { psychic_tier: 'major' }).skills.occ_related_skills.count === 8;
  })());

  // ── races with no psychic potential (p.21: troll, orc) ──
  check('a class may declare no psionics at all', (() => (
    rollsForPsionics({ psionics_allowed: false }) === false
  ))());
  check('an ordinary class still rolls', rollsForPsionics({}) === true);
  check('a class with its own psionics does not roll',
    rollsForPsionics({ psionics: { type: 'major' } }) === false);

  // ── a race that rolls on its OWN psionics table (BOOK-INGEST-AUDIT F118) ──
  // The table is a pick group whose options carry the psionics; the class
  // states psionics_allowed: false so the standard roll is never offered,
  // whatever is picked, and the options' blocks still apply.
  const ownTable = (flag) => ({
    id: 'own-table', name: 'Own Table', category: 'rcc',
    ...(flag ? { psionics_allowed: false } : {}),
    special_abilities: [
      { name: 'Psionics (01-77): None', description: 'No psionics.' },
      { name: 'Psionics (78-00): Minor', description: 'Two powers.',
        psionics: { type: 'minor', isp_base: '2d6', powers_starting: 2 } },
      { choose: 1, from: ['Psionics (01-77): None', 'Psionics (78-00): Minor'] },
    ],
  });
  check('without the flag, landing on None still sends the race to the standard roll',
    rollsForPsionics(applyAbilities(ownTable(false), ['Psionics (01-77): None'])) === true);
  check('with it the race never rolls: unpicked, on None, or on a psionic result',
    rollsForPsionics(ownTable(true)) === false
    && rollsForPsionics(applyAbilities(ownTable(true), ['Psionics (01-77): None'])) === false
    && rollsForPsionics(applyAbilities(ownTable(true), ['Psionics (78-00): Minor'])) === false);
  check('and the picked option still grants its psionics through the flag',
    applyAbilities(ownTable(true), ['Psionics (78-00): Minor']).psionics?.type === 'minor');
  check('a rolled tier is refused on a class that may not roll, so the server cannot be handed one',
    withRolledPsionics(applyAbilities(ownTable(true), ['Psionics (01-77): None']),
      { psychic_tier: 'major' }).psionics === undefined
    && withRolledPsionics({ psionics_allowed: false }, { psychic_tier: 'minor' }).psionics === undefined);
  check('while an ordinary class is still handed its rolled tier',
    withRolledPsionics({ skills: {} }, { psychic_tier: 'minor' }).psionics?.from_roll === true);
  // The flag was dropped from a class in the OCCUPATION slot: the race's rides
  // combineClasses' spread and the occupation's did not.
  const plainRace = { id: 'plain', name: 'Plain', category: 'rcc' };
  const flaggedOcc = { ...ownTable(true), id: 'own-occ', category: 'occ' };
  check('the flag survives a pairing from the occupation as well as from the race',
    rollsForPsionics(combineClasses(plainRace, flaggedOcc)) === false
    && rollsForPsionics(combineClasses(ownTable(true), { id: 'o', name: 'O', category: 'occ' })) === false);
  check('and a pairing where neither half states it still rolls',
    rollsForPsionics(combineClasses(plainRace, { id: 'o', name: 'O', category: 'occ' })) === true);
  check('the briefing can tell an own-table race from one with no psychic potential',
    abilityOffersPsionics(ownTable(true)) === true
    && abilityOffersPsionics({ psionics_allowed: false }) === false
    && abilityOffersPsionics({ special_abilities: [{ name: 'Loose', psionics: { type: 'minor' } }] }) === false);
  check('class-check is told about a table left rolling, by its None option',
    String(psionicsTableLeftRolling(ownTable(false))) === 'Psionics (01-77): None');
  check('and is told nothing once the flag is there, or when the class has psionics of its own',
    psionicsTableLeftRolling(ownTable(true)).length === 0
    && psionicsTableLeftRolling({ ...ownTable(false), psionics: { type: 'minor' } }).length === 0);
  check('nor about a group with no None option, or a None beside no psionic option',
    psionicsTableLeftRolling({ special_abilities: [
      { name: 'A', psionics: { type: 'minor' } }, { name: 'B' }, { choose: 1, from: ['A', 'B'] }] }).length === 0
    && psionicsTableLeftRolling({ special_abilities: [
      { name: 'Kind: none' }, { name: 'B' }, { choose: 1, from: ['Kind: none', 'B'] }] }).length === 0);
}
}
