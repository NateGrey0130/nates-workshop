// P.P.E. spent on a class's own price list (plan sys-17 row 9; BTS pp.50-74).
//
// A class states it as `ppe_purchases: { keep, options }`. js/ppe-purchases.js
// is the one reader: the parser validates the key through it, and the create
// endpoint prices, refuses and applies a purchase list through it. The
// endpoint itself is driven by regression.mjs.
//
// The fixtures are SYNTHETIC, never a P.C.C. of the book, so a later data fix
// cannot move these checks.

import { ppePurchaseErrors, ppePurchaseOptions, ppePurchaseNames, ppeKept, ppeIspCeiling, ppePurchaseState,
         unpaidPurchaseFindings, applyPpePurchases, PURCHASE_KINDS } from '../../js/ppe-purchases.js';
import { parseClassMarkdown, combineClasses } from '../../js/parser.js';
import { CLASS_KEYS, CLASS_MERGE } from '../../js/class-keys.js';
import { validateCharacter, storedNumberProblems } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['P.P.E. purchases priced per class (BTS pp.50-74)'];

const BTS = 'beyond-the-supernatural';
const json = (v) => JSON.stringify(v);
const OPTIONS = [
  '    - { kind: psionic, name: "T Block", ppe: 2 }',
  '    - { kind: ability, name: "T Hacker", ppe: 15 }',
  '    - { kind: isp, name: "I.S.P.", ppe: 1, isp: 4 }',
  '    - { kind: skill_pct, name: "T Training", ppe: 1, pct: 5 }',
  '    - { kind: save_bonus, name: "T Save", ppe: 2, saves: { spell_magic: 1 }, max: 3 }',
];
const md = (keep, options = OPTIONS, more = []) => parseClassMarkdown(['---', 'id: t', 'name: T', `system: ${BTS}`,
  'source_book: B', 'category: occ', 'ppe_base: "2d6+20"', ...more, 'ppe_purchases:', `  keep: ${keep}`,
  '  options:', ...options, '---', '', '## Lore', '', 'x', ''].join('\n'));

const SKILLS = [{ name: 'T Skill', pct: 40, per_level: 5, type: 'occ' }, { name: 'T High', pct: 95, type: 'occ' },
  { name: 'T W.P.', type: 'occ' }];
const buy = (kind, name, more = {}) => ({ kind, name, ...more });

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

section('P.P.E. purchases priced per class (BTS pp.50-74)');
{
  // ── the key ──
  const parsed = md(8);
  const cls = parsed.data;
  check('the price list parses, every kind of it', parsed.errors.length === 0
    && ppePurchaseOptions(cls).map((o) => o.kind).join() === PURCHASE_KINDS.join(), json(parsed.errors));
  check('and names what it sells of one kind', ppePurchaseNames(cls, 'psionic').join() === 'T Block'
    && ppePurchaseNames(cls, 'ability').join() === 'T Hacker');
  const one = (line) => [`    - ${line}`];
  for (const [why, r, want] of [
    ['no keep that is a number or half', md('most'), 'ppe_purchases.keep must be'],
    ['a kind nothing applies', md(8, one('{ kind: gear, name: "X", ppe: 1 }')), '.kind must be one of'],
    ['a price of zero', md(8, one('{ kind: psionic, name: "X", ppe: 0 }')), '.ppe must be'],
    ['a thing priced twice', md(8, [OPTIONS[0], OPTIONS[0]]), 'priced twice'],
    ['a key the kind does not read', md(8, one('{ kind: psionic, name: "X", ppe: 1, max: 2 }')), '.max is not a key'],
    ['I.S.P. of no amount', md(8, one('{ kind: isp, name: "X", ppe: 1 }')), '.isp must be'],
    ['a step of no percentage', md(8, one('{ kind: skill_pct, name: "X", ppe: 1 }')), '.pct must be'],
    ['a save bonus naming no save', md(8, one('{ kind: save_bonus, name: "X", ppe: 1 }')), '.saves must be'],
  ]) check(`the price list refuses ${why}`, r.errors.some((e) => e.includes(want)), json(r.errors));
  check('and one that is no block', ppePurchaseErrors(8).length === 1 && ppePurchaseErrors({ keep: 8 }).length === 1);
  const race = { id: 'r', name: 'R', category: 'rcc', system: BTS, skills: { occ_skills: [] } };
  check('ppe_purchases is a class key, and a pairing keeps the race\'s where it states one',
    CLASS_KEYS.includes('ppe_purchases') && CLASS_MERGE.ppe_purchases === 'race-first'
      && combineClasses(race, cls).ppe_purchases?.keep === 8
      && combineClasses({ ...race, ppe_purchases: { keep: 3, options: [] } }, cls).ppe_purchases?.keep === 3);

  // ── what must stay ──
  const half = md('half').data;
  check('keep as a number stays whatever was rolled', ppeKept(cls, 31) === 8 && ppeKept(cls, 9) === 8);
  check('keep as half is half the total, rounded up', ppeKept(half, 30) === 15 && ppeKept(half, 31) === 16);
  const price = (c, total, purchases) => ppePurchaseState({ cls: c, purchases, total, skills: SKILLS });
  const rules = (c, total, purchases) => price(c, total, purchases).findings.map((f) => f.rule).join();
  const isp = (count) => [buy('isp', 'I.S.P.', { count })];
  check('spending down to a kept number is legal, one more is refused',
    rules(cls, 30, isp(22)) === '' && rules(cls, 30, isp(23)) === 'ppe_purchase_overspent', rules(cls, 30, isp(23)));
  check('spending down to half is legal, one more is refused',
    rules(half, 31, isp(15)) === '' && rules(half, 31, isp(16)) === 'ppe_purchase_overspent', rules(half, 31, isp(16)));
  check('purchases that fit alone and not together are refused',
    rules(cls, 24, [buy('ability', 'T Hacker')]) === '' && rules(cls, 24, [buy('ability', 'T Hacker'), ...isp(2)]) === 'ppe_purchase_overspent');

  // ── what may be bought ──
  for (const [why, want, list] of [
    ['a thing the class does not sell', 'ppe_purchase_unknown', [buy('psionic', 'T Other')]],
    ['the same power twice', 'ppe_purchase_count', [buy('psionic', 'T Block'), buy('psionic', 't block')]],
    ['more than an option\'s max', 'ppe_purchase_count', [buy('save_bonus', 'T Save', { count: 4 })]],
    ['a count below one', 'ppe_purchase_shape', isp(-5)],
    ['a list that is no list', 'ppe_purchase_shape', { kind: 'isp' }],
    ['a step to a skill not held', 'ppe_purchase_skill', [buy('skill_pct', 'T Training', { skill: 'Nope' })]],
    ['a step to a skill with no percentage', 'ppe_purchase_skill', [buy('skill_pct', 'T Training', { skill: 'T W.P.' })]],
    ['a step past the cap', 'ppe_purchase_skill', [buy('skill_pct', 'T Training', { skill: 'T High', count: 2 })]],
  ]) check(`P.P.E. does not buy ${why}`, rules(cls, 32, list) === want, rules(cls, 32, list));
  check('nor a power the class grants', rules({ ...cls, psionics: { powers: ['T Block'] } }, 32, [buy('psionic', 'T Block')]) === 'ppe_purchase_held');
  check('a class with no list sells nothing', rules(race, 32, isp(1)) === 'ppe_purchase_unknown' && rules(race, 32, null) === '');

  // ── what it gives ──
  const before = { powers: [], abilities: [], skills: SKILLS, rolledBonuses: { saves: { spell_magic: 1 } }, isp: 10 };
  const all = price(cls, 32, [buy('psionic', 't block'), buy('ability', 'T Hacker'), ...isp(2),
    buy('skill_pct', 'T Training', { skill: 'T Skill', count: 1 }), buy('save_bonus', 'T Save', { count: 2 })]);
  const got = applyPpePurchases(all, { ...before, rowOf: () => ({ name: 'T Block', category: 'Physical', isp: 4 }) });
  check('all five kinds are priced together', all.findings.length === 0 && all.spent === 24 && all.left === 0, json(all));
  check('and each is stored in the shape a character keeps',
    json(got.powers) === '[{"type":"psionic","name":"T Block","category":"Physical","cost":4,"purchased":true,"ppe_paid":2}]'
      && json(got.abilities) === '[{"name":"T Hacker","purchased":true,"ppe_paid":15}]'
      && got.isp === 18 && got.skills[0].pct === 45 && got.skills[0].ppe_bonus === 5 && got.skills[1] === SKILLS[1]
      && got.rolledBonuses.saves.spell_magic === 3, json(got));
  check('a step that crosses the cap records only what it moved', applyPpePurchases(
    price(cls, 32, [buy('skill_pct', 'T Training', { skill: 'T High' })]), before).skills[1].ppe_bonus === 3);
  const idle = applyPpePurchases(price(cls, 32, null), before);
  check('no purchase hands everything back as it came', idle.spent === 0
    && ['powers', 'abilities', 'skills', 'rolledBonuses', 'isp'].every((k) => idle[k] === before[k]));
  check('the audit\'s I.S.P. ceiling is what the P.P.E. spent could have bought',
    ppeIspCeiling(cls, 6) === 24 && ppeIspCeiling(cls, 0) === 0 && ppeIspCeiling(race, 6) === 0);

  // ── the mark, and the validator ──
  const bought = { type: 'psionic', name: 'T Block', purchased: true };
  check('a purchased mark nobody paid for is refused',
    unpaidPurchaseFindings({ powers: [bought], abilities: [{ name: 'T Hacker', purchased: true }] })
      .map((f) => f.rule).join() === 'ppe_purchase_unpaid,ppe_purchase_unpaid');
  check('and a Talent bought Nightbane\'s way is not', unpaidPurchaseFindings({
    powers: [{ type: 'talent', name: 'A', purchased: true }, { type: 'psionic', name: 'B' }], abilities: ['C', { name: 'D', gm: true }] }).length === 0);
  const row = (name, system, more) => [name.toLowerCase(), { name, system, ...more }];
  const powerCatalog = { spell: new Map(), super: new Map(),
    psionic: new Map(['T Block', 'T Other'].map((n) => row(n, null, { category: 'Physical', isp: 4 }))),
    talent: new Map(['A', 'B', 'C', 'D'].map((n) => row(n, 'nightbane', { tier: 'common', min_character_level: null }))) };
  const judge = (c, more) => validateCharacter({ character: { level: 1 }, cls: c, skills: [], attributes: {},
    abilities: [], catalog: null, powers: [], pools: {}, system: c.system, powerCatalog, ...more })
    .violations.map((v) => v.rule + (v.kind ? `:${v.kind}` : '')).join();
  check('the validator refuses what the price list refuses',
    judge(cls, { ppePurchases: price(cls, 30, isp(23)) }) === 'ppe_purchase_overspent'
      && judge(cls, { ppePurchases: price(cls, 30, isp(22)) }) === '');
  check('a bought power takes no free pick, and one not sold is refused',
    judge(cls, { powers: [bought] }) === '' && judge(cls, { powers: [{ ...bought, name: 'T Other' }] }).includes('psionic_purchase'),
    judge(cls, { powers: [bought] }));
  check('a bought ability takes no free pick, and an unsold one does',
    judge(cls, { abilities: got.abilities }) === ''
      && judge({ ...cls, special_abilities: [{ choose: 1, from: ['T One', 'T Two'] }], ppe_purchases: undefined },
        { abilities: ['T One', ...got.abilities] }) === 'ability_count');
  const nb = { id: 'n', name: 'N', system: 'nightbane', category: 'rcc', talents: { talents_starting: 1, talents_purchases_per_level: 2 } };
  const T = (name, purchased) => ({ type: 'talent', name, ...(purchased ? { purchased: true } : {}) });
  check('a Nightbane Talent purchase is judged as it was: two beside the free one, and no third',
    judge(nb, { powers: [T('A'), T('B', 1), T('C', 1)] }) === ''
      && judge(nb, { powers: [T('A'), T('B', 1), T('C', 1), T('D', 1)] }) === 'power_count:talent_purchase',
    judge(nb, { powers: [T('A'), T('B', 1), T('C', 1), T('D', 1)] }));

  // ── a stored number is a number ──
  check('ppe_bonus on a skill row must be a number',
    storedNumberProblems({ skills: [{ name: 'X', ppe_bonus: '<b>' }] }).join() === 'skill ppe_bonus must be a number'
      && storedNumberProblems({ skills: got.skills }).length === 0);
}
}
