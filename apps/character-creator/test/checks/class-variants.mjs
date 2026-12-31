// A class that comes in stages: what a variant replaces, what it merges, and
// what it may not touch.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateCharacter } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { composeClass } from '../../js/compose.js';
import { applyVariant, parseClassMarkdown } from '../../js/parser.js';
import { appDir, repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Class variants'];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

// js/derive.js is a classic script, so it is evaluated against a stand-in
// global rather than imported.
const deriveWindow = {};
new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(deriveWindow, deriveWindow);
const derive = deriveWindow.derive;

// ---------- 1c12. Class variants ----------
// Several RCCs come in stages: a Dragon is a hatchling, then an adult, sharing
// lore, skills and abilities while differing in attribute dice, M.D.C. and what
// the class grants. Four unrelated class files means maintaining the shared 90%
// four times.
section('Class variants');

const dragonMd = `---
id: dragon
name: Dragon
system: rifts
source_book: test-book
category: rcc
mdc_base: "1d4x100"
ppe_base: "2d4x10+40"
attribute_dice: { PS: "4d6+12" }
bonuses:
  combat: { attacks: 1 }
variants:
  - id: hatchling
    name: "Dragon Hatchling"
  - id: adult
    name: "Adult Dragon"
    attribute_dice: { PS: "4d6+30" }
    mdc_base: "1d6x1000"
    bonuses:
      attributes: { PS: 4 }
      combat: { attacks: 3 }
---

## Lore

Shared by every stage.
`;
const dragonParsed = parseClassMarkdown(dragonMd);
check('a class with variants parses', dragonParsed.ok, JSON.stringify(dragonParsed.errors));

const asAdult = applyVariant(dragonParsed.data, 'adult');
const asHatchling = applyVariant(dragonParsed.data, 'hatchling');

check('a variant overrides only what it states', (() => (
  asAdult.attribute_dice.PS === '4d6+30' && asAdult.mdc_base === '1d6x1000'
  // Not stated by the adult, so it comes from the class.
  && asAdult.ppe_base === '2d4x10+40'
))());

// attribute_dice and attribute_requirements MERGE per key; everything else
// replaces. A variant naming one attribute says nothing about the other seven,
// and replacing the map wholesale left an adult that overrode only P.S. rolling
// a plain 3d6 for I.Q.
check('attribute_dice merges per attribute rather than replacing', (() => {
  const md = dragonMd.replace('attribute_dice: { PS: "4d6+12" }',
                              'attribute_dice: { PS: "4d6+12", IQ: "3d6+6" }');
  const adult = applyVariant(parseClassMarkdown(md).data, 'adult');
  // The adult states only PS.
  return adult.attribute_dice.PS === '4d6+30' && adult.attribute_dice.IQ === '3d6+6';
})());
check('a scalar override still replaces', asAdult.mdc_base === '1d6x1000');
check('a variant that states nothing inherits everything',
  asHatchling.mdc_base === '1d4x100' && asHatchling.attribute_dice.PS === '4d6+12');
check('the variant name replaces the class name for display',
  asAdult.name === 'Adult Dragon' && asHatchling.name === 'Dragon Hatchling');
check('the shared half is untouched',
  asAdult.id === 'dragon' && asAdult.sections !== undefined);

// Replacement, not merging — the same rule mdc_base follows. A variant's
// bonuses ARE its bonuses, so there is no question of which half won.
check('variant bonuses replace the class’s rather than merging', (() => {
  const b = derive.classBonuses(asAdult, 1);
  return b.combat.attacks === 3 && b.attributes.PS === 4;
})());
check('a variant with no bonuses keeps the class’s',
  derive.classBonuses(asHatchling, 1).combat.attacks === 1);

// Every caller applies this unconditionally, so the no-variant paths matter as
// much as the variant ones.
check('no variant id returns the class unchanged',
  applyVariant(dragonParsed.data, null).name === 'Dragon');
check('an unknown variant id returns the class unchanged',
  applyVariant(dragonParsed.data, 'wyrmling').name === 'Dragon');
check('a class with no variants is unaffected',
  applyVariant({ name: 'Juicer' }, 'adult').name === 'Juicer');

// ── a variant that ADDS skills and moves the related count ──────────────────
// F31. The shape a book uses more often than the staged dragon: one training
// course plus a per-chassis supplement, "In addition to the Basic O.C.C.
// Skills... but other O.C.C. skills are reduced to three (not six)".
{
  const base = {
    name: 'Cyborg', skills: {
      occ_skills: [
        { name: 'Radio: Basic', base: 50 },
        { name: 'Climbing', base: 40 },
        { choose: 2, categories: ['Physical'] },
      ],
      occ_related_skills: { count: 6, categories: ['Technical'] },
    },
    variants: [{
      id: 'dervish', name: 'FX-320C Dervish',
      skills_additional: { occ_skills: [
        { name: 'Acrobatics', base: 60 },
        { name: 'Climbing', base: 70 },      // already granted, at a lower base
      ] },
      related_skills_count: 3,
    }],
  };
  const v = applyVariant(base, 'dervish');
  const names = v.skills.occ_skills.filter((e) => e.name).map((e) => e.name).sort();

  check('a variant ADDS its own skills to the parent\'s',
    names.join(',') === 'Acrobatics,Climbing,Radio: Basic');
  // Union, not replace: the parent's whole list survives, which is what keeps
  // "a variant cannot take a skill away" true by construction.
  check('and the parent\'s skills all survive',
    names.includes('Radio: Basic') && names.includes('Climbing'));
  // combineClasses' policy, reused: higher base wins on a name collision.
  check('a collision keeps the HIGHER base, as combineClasses does',
    v.skills.occ_skills.find((e) => e.name === 'Climbing').base === 70);
  // Choice groups have no identity to match on, so they are never deduped.
  check('and the choice group is carried, not collapsed',
    v.skills.occ_skills.filter((e) => !e.name).length === 1);
  check('related_skills_count moves the related count',
    v.skills.occ_related_skills.count === 3);
  // The categories the count applies to are the parent's - the variant said
  // nothing about them, so it must not have silently replaced them.
  check('and leaves the categories the parent set',
    JSON.stringify(v.skills.occ_related_skills.categories) === '["Technical"]');
  // Neither key may survive onto the composed class: they are instructions,
  // not fields, and `skill_overrides` is deleted for the same reason.
  check('neither key is left on the composed class',
    v.skills_additional === undefined && v.related_skills_count === undefined);
  // The base class must be untouched - applyVariant returns a new object and
  // every caller applies it unconditionally, often more than once.
  check('and the parent class is not mutated',
    base.skills.occ_skills.length === 3 && base.skills.occ_related_skills.count === 6);

  const bad = (frag) => parseClassMarkdown(['---', 'id: c', 'name: C', 'system: rifts',
    'source_book: b', 'category: occ', 'skills:', '  occ_skills:',
    '    - { name: "Radio: Basic", base: 50 }', 'variants:', frag,
    '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10)));
  check('skills_additional must carry occ_skills',
    !bad('  - { id: a, name: A, skills_additional: { secondary_skills: { count: 2 } } }').ok);
  check('and may not restate the related ALLOWANCE wholesale',
    bad('  - { id: a, name: A, skills_additional: { occ_skills: [], occ_related_skills: { count: 2 } } }')
      .errors.some((e) => /not addable/.test(e)));
  check('related_skills_count must be a whole number',
    !bad('  - { id: a, name: A, related_skills_count: "three" }').ok);
}

// ── a variant that moves the SECONDARY count ────────────────────────────────
// The twin of related_skills_count. In the Face of Death's age bands (printed
// 111-112): a 10-15 year old gets no Secondary Skills, a 16-18 year old one,
// and each band is a variant of a kid O.C.C. The number moves; the categories
// and a `schedule` of later picks stay the parent's.
{
  const LV = await import('../../js/leveling.js');
  const kidMd = ['---', 'id: kid', 'name: Kid', 'system: rifts', 'source_book: b', 'category: occ',
    'skills:', '  occ_skills:', '    - { name: "Radio: Basic", base: 50 }',
    '  secondary_skills: { count: 4, categories: ["Physical"], schedule: [{ level: 3, count: 1 }] }',
    'variants:', '  - { id: young, name: "Kid (10-15)", secondary_skills_count: 0 }',
    '  - { id: teen, name: "Kid (16-18)", secondary_skills_count: 1 }',
    '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10));
  const kid = parseClassMarkdown(kidMd);
  check('secondary_skills_count parses on a variant without a warning',
    kid.ok && !kid.warnings.some((w) => /secondary_skills_count/.test(w)),
    JSON.stringify([kid.errors, kid.warnings]));
  const young = applyVariant(kid.data, 'young');
  const teen = applyVariant(kid.data, 'teen');
  check('applyVariant moves the secondary count',
    young.skills.secondary_skills.count === 0 && teen.skills.secondary_skills.count === 1,
    `${young.skills.secondary_skills.count} ${teen.skills.secondary_skills.count}`);
  check('and keeps the parent\'s categories and schedule',
    JSON.stringify(teen.skills.secondary_skills.categories) === '["Physical"]'
      && teen.skills.secondary_skills.schedule?.[0]?.level === 3);
  check('the key is not left on the composed class, and the parent is not mutated',
    teen.secondary_skills_count === undefined && kid.data.skills.secondary_skills.count === 4);
  check('composeClass gives the overridden count, alone and as an occupation',
    composeClass({ rcc: kid.data, character: { class_variant: 'young' } }).skills.secondary_skills.count === 0
      && composeClass({ rcc: { id: 'human', name: 'Human', category: 'rcc' }, occ: kid.data,
        character: { occ_class_variant: 'teen' } }).skills.secondary_skills.count === 1);
  check('secondaryAllowance reads the overridden count, and a schedule still adds on top',
    LV.secondaryAllowance(young, 1) === 0 && LV.secondaryAllowance(young, 3) === 1
      && LV.secondaryAllowance(teen, 2) === 1 && LV.secondaryAllowance(teen, 3) === 2);
  const secondaryRule = (cls, level, n) => validateCharacter({ character: { level }, cls,
    skills: Array.from({ length: n }, (_, i) => ({ name: `Skill ${i}`, type: 'secondary' })) })
    .violations.some((x) => x.rule === 'secondary_count');
  check('the validator bounds secondary picks by the variant\'s count',
    secondaryRule(young, 1, 1) && !secondaryRule(young, 1, 0)
      && secondaryRule(teen, 1, 2) && !secondaryRule(teen, 1, 1) && !secondaryRule(teen, 3, 2));
  const badKid = (v) => parseClassMarkdown(kidMd.replace('secondary_skills_count: 0', `secondary_skills_count: ${v}`));
  check('secondary_skills_count must be a whole number',
    !badKid('"none"').ok && !badKid('-1').ok && !badKid('1.5').ok);
}

// ── a variant that lowers the O.C.C. skills but N the player keeps ──────────
// In the Face of Death's age bands (printed 111-112): "all O.C.C. skills -20%
// but one" (10-12), -15% but two, -10% but three, -5% but six. The player
// names the kept ones on the Skills step; the rows carry `penalty_exempt`, the
// create endpoint re-applies the cut and refuses a different number kept.
{
  const P = await import('../../js/parser.js');
  const WR = await import('../../js/wizard-rules.js');
  const kidMd = ['---', 'id: kid', 'name: Kid', 'system: dead-reign', 'source_book: b', 'category: occ',
    'skills:', '  occ_skills:',
    '    - { name: "Radio: Basic", base: 50 }', '    - { name: "Pilot: Automobile", base: 40 }',
    '    - { name: "W.P. Knife" }', '    - { name: "Swim", base: 10 }',
    '    - { choose: 1, from: ["Climbing", "Prowl"], base: 30 }',
    'variants:', '  - { id: ten, name: "Kid (10-12)", occ_skill_penalty: { percent: 20, exempt: 1 } }',
    '  - { id: thirteen, name: "Kid (13-15)", occ_skill_penalty: { percent: 15, exempt: 2 } }',
    '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10));
  const kid = parseClassMarkdown(kidMd);
  check('occ_skill_penalty parses on a variant without a warning',
    kid.ok && !kid.warnings.some((w) => /occ_skill_penalty/.test(w)), JSON.stringify([kid.errors, kid.warnings]));
  const badPenalty = (v) => parseClassMarkdown(kidMd.replace('{ percent: 20, exempt: 1 }', v));
  check('occ_skill_penalty must be { percent: 1-100, exempt: a whole number }',
    !badPenalty('20').ok && !badPenalty('{ percent: 0, exempt: 1 }').ok && !badPenalty('{ percent: 20 }').ok
      && !badPenalty('{ percent: 20, exempt: -1 }').ok && !badPenalty('{ percent: 20, exempt: 1, why: x }').ok
      && !badPenalty('{ percent: 2.5, exempt: 1 }').ok);
  const ten = applyVariant(kid.data, 'ten');
  check('applyVariant moves the penalty under skills, leaving the parent and the top level clean',
    P.occSkillPenalty(ten)?.percent === 20 && P.occSkillPenalty(ten)?.exempt === 1
      && ten.occ_skill_penalty === undefined && P.occSkillPenalty(kid.data) === null);
  const human = { id: 'human', name: 'Human', category: 'rcc', skills: { occ_skills: [{ name: 'Lore: Local', base: 30 }] } };
  check('composeClass carries it, alone and as the occupation of a race',
    P.occSkillPenalty(composeClass({ rcc: kid.data, character: { class_variant: 'ten' } }))?.percent === 20
      && P.occSkillPenalty(composeClass({ rcc: human, occ: kid.data,
        character: { occ_class_variant: 'thirteen' } }))?.exempt === 2
      && P.occSkillPenalty(composeClass({ rcc: kid.data, character: {} })) === null);

  // The wizard's level-1 rows: every O.C.C. skill with a percentage is cut, the
  // kept one is not, a W.P. is untouched, and the cut lands after the I.Q. bonus.
  const rowsFor = (cls, exempt, iq = 0) => WR.skillsAtLevelOne(
    { cls, groupPicks: { 4: ['Prowl'] }, related: [], secondary: [], attrs: {}, penaltyExempt: exempt },
    { skillByName: () => new Map(), replaced: new Map(), iq, psiClass: () => cls,
      resolveSkill: (n, sk) => ({ base: sk?.base ?? 0, per_level: sk?.per_level ?? 0 }),
      programSkills: () => [], pairedWith: () => '' });
  const byRow = (rows) => Object.fromEntries(rows.map((r) => [r.name, r]));
  const kept = byRow(rowsFor(ten, ['Radio: Basic'], 5));
  check('the composed O.C.C. skills carry the penalty and the kept one does not',
    kept['Radio: Basic'].pct === 55 && kept['Radio: Basic'].penalty_exempt === true
      && kept['Pilot: Automobile'].pct === 25 && kept['Pilot: Automobile'].occ_penalty === 20
      && kept['Prowl'].pct === 15 && kept['Swim'].pct === 0 && kept['W.P. Knife'].pct === 0
      && kept['W.P. Knife'].occ_penalty === undefined,
    JSON.stringify(Object.values(kept).map((r) => [r.name, r.pct, r.penalty_exempt, r.occ_penalty])));
  check('a class with no penalty is unaffected',
    byRow(rowsFor(kid.data, ['Radio: Basic']))['Pilot: Automobile'].pct === 40
      && byRow(rowsFor(kid.data, ['Radio: Basic']))['Radio: Basic'].penalty_exempt === undefined);
  check('the count wanted is the class\'s, or every eligible row when there are fewer',
    P.occPenaltyExemptWanted(P.occSkillPenalty(ten), Object.values(kept)) === 1
      && P.occPenaltyExemptWanted({ percent: 5, exempt: 6 }, Object.values(kept)) === 4);
  const once = Object.values(kept);
  check('the server\'s re-apply is idempotent on the wizard\'s rows, and cuts rows that skipped it',
    JSON.stringify(P.applyOccSkillPenalty(once, P.occSkillPenalty(ten))) === JSON.stringify(once)
      && P.applyOccSkillPenalty([{ name: 'Radio: Basic', pct: 50, type: 'occ' },
        { name: 'Swim', pct: 60, type: 'occ', penalty_exempt: true }, { name: 'Cook', pct: 40, type: 'secondary' }],
        P.occSkillPenalty(ten)).map((r) => r.pct).join() === '30,60,40');

  // The validator: a wrong number kept refuses where the character is made,
  // and only warns anywhere else.
  const exemptRule = (rows, enforce) => {
    const r = validateCharacter({ character: { level: 1 }, cls: ten, skills: rows, enforcePenaltyExempt: enforce });
    return { v: r.violations.some((x) => x.rule === 'occ_penalty_exempt'),
             w: r.warnings.some((x) => x.rule === 'occ_penalty_exempt') };
  };
  const none = byRow(rowsFor(ten, []));
  const two = byRow(rowsFor(ten, ['Radio: Basic', 'Prowl']));
  check('the validator refuses a different number kept when creating, and warns otherwise',
    !exemptRule(once, true).v && !exemptRule(once, true).w
      && exemptRule(Object.values(none), true).v && exemptRule(Object.values(two), true).v
      && !exemptRule(Object.values(none), false).v && exemptRule(Object.values(none), false).w);
  check('and refuses a kept flag on a skill that is not an O.C.C. skill',
    exemptRule([...once.map((r) => ({ ...r, penalty_exempt: undefined })),
      { name: 'Cook', pct: 40, type: 'secondary', penalty_exempt: true }], true).v);

  // The three places that are not a function a test can call: the create
  // endpoint, the Skills step's gate and the draft.
  const createSrc = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator', 'characters.js'), 'utf8');
  check('the create endpoint re-applies the penalty, validates and stores the re-applied rows',
    /const skills = applyOccSkillPenalty\(b\.skills \|\| \[\], occSkillPenalty\(cls\)\)/.test(createSrc)
      && /\r?\n    skills,\r?\n[\s\S]{0,120}enforcePenaltyExempt: true/.test(createSrc)
      && /applyPpePurchases\(priced, \{\r?\n[^\n]*\bskills,\r?\n/.test(createSrc)
      && /JSON\.stringify\(got\.skills\), JSON\.stringify\(got\.powers/.test(createSrc)
      && !/JSON\.stringify\(b\.skills/.test(createSrc));
  const wizSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('the Skills step blocks until the kept skills are chosen, on its button and on the rail',
    // Since plan sys-04 row 16 a named-program slot still owed holds it too.
    /if \(i === ST\.SKILLS\) return penaltyBlocker\(\) \|\| namedProgramBlocker\(\);/.test(wizSrc)
      // nextStep(), since the Martial Arts step (row 10) may come between.
      && /\$\{penaltyWhy \? 'disabled' : ''\} onclick="nextStep\(\)"/.test(wizSrc)
      && /\r?\n  togglePenaltyExempt,\r?\n/.test(wizSrc));
  const { BUILD_KEYS } = await import('../../js/wizard-state.js');
  check('the kept skills are part of the draft', BUILD_KEYS.includes('penaltyExempt'));
}

const variantErr = (yaml) => parseClassMarkdown(dragonMd.replace(/variants:[\s\S]*?---/, yaml + '\n---'));
check('a variant without an id is rejected',
  !variantErr('variants:\n  - { name: "Nameless" }').ok);
check('two variants with the same id are rejected',
  !variantErr('variants:\n  - { id: a, name: A }\n  - { id: a, name: B }').ok);
// A field a variant cannot override would silently do nothing.
check('a variant overriding something it may not warns', (() => {
  const p = variantErr('variants:\n  - { id: a, name: A, skills: { secondary_skills: { count: 9 } } }');
  return p.ok && p.warnings.some((w) => /cannot override/.test(w));
})());
}
