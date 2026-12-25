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
import { rollStartingPools, buildProposal, ispFromPpeBounds, ispFormulaText } from '../../js/leveling.js';
import { abilityTouchesPool } from '../../js/abilities.js';
import { check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['P.P.E. purchases priced per class (BTS pp.50-74)', 'I.S.P. made from the P.P.E. total (BTS pp.53, 66-72)'];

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

section('I.S.P. made from the P.P.E. total (BTS pp.53, 66-72)');
{
  const psi = (...lines) => md(8, OPTIONS, ['psionics:', '  type: major', ...lines.map((l) => `  ${l}`)]);
  const parsed = psi('isp_from_ppe: { multiplier: 2, per_level: 10 }');
  const cls = parsed.data;
  const latent = psi('isp_from_ppe: { multiplier: 1, per_level: "2d6" }').data;
  const spec = json(cls.psionics?.isp_from_ppe);
  check('the key parses', parsed.errors.length === 0 && !parsed.warnings.some((w) => w.includes('isp_from_ppe'))
    && spec === '{"multiplier":2,"per_level":10}', json([parsed.errors, parsed.warnings, spec]));
  for (const [why, lines, want] of [
    ['no multiplier', ['isp_from_ppe: { per_level: 10 }'], 'isp_from_ppe.multiplier must be'],
    ['a multiplier of nothing', ['isp_from_ppe: { multiplier: 0 }'], 'isp_from_ppe.multiplier must be'],
    ['a per_level that is no dice', ['isp_from_ppe: { multiplier: 2, per_level: "ten" }'], 'isp_from_ppe.per_level must be'],
    ['a key nothing reads', ['isp_from_ppe: { multiplier: 2, plus: 3 }'], 'isp_from_ppe.plus is not a key'],
    ['a bare number', ['isp_from_ppe: 2'], 'isp_from_ppe must be a block'],
    ['isp_base beside it', ['isp_base: "2d6"', 'isp_from_ppe: { multiplier: 2 }'], 'states both isp_base and isp_from_ppe'],
  ]) {
    const e = psi(...lines).errors;
    check(`the parser refuses ${why}`, e.length === 1 && e[0].includes(want), json(e));
  }
  const dry = parseClassMarkdown(['---', 'id: t', 'name: T', `system: ${BTS}`, 'source_book: B', 'category: occ', 'psionics:',
    '  type: major', '  isp_from_ppe: { multiplier: 2 }', '---', '', '## Lore', '', 'x', ''].join('\n'));
  check('and warns of a class with no P.P.E. to multiply', dry.errors.length === 0
    && dry.warnings.some((w) => w.includes('states no ppe_base')) && rollStartingPools(dry.data, {}).isp === null, json(dry.warnings));

  // ── level one ──
  const rolls = Array.from({ length: 200 }, () => rollStartingPools(cls, {}));
  check('level-one I.S.P. is the multiplier times the P.P.E. rolled beside it',
    rolls.every((p) => p.ppe >= 22 && p.isp === 2 * p.ppe) && new Set(rolls.map((p) => p.ppe)).size > 1, json(rolls[0]));
  const plus = { ...cls, bonuses: { pools: { ppe: 5, isp: 3 } } };
  check('a P.P.E. bonus is in the total, and an I.S.P. bonus is added once', Array.from({ length: 50 }, () => rollStartingPools(plus, {}))
    .every((p) => p.ppe >= 27 && p.isp === 2 * p.ppe + 3));
  const row = buy('isp', 'I.S.P.', { count: 3 });
  const bought = applyPpePurchases(ppePurchaseState({ cls, purchases: [row], total: 30 }), { isp: 60 });
  check('bought I.S.P. goes on top, and the P.P.E. spent takes none away', bought.isp === 72 && bought.spent === 3, json(bought));

  // ── the level-up ──
  const grow = (c, to) => buildProposal({ level: 1, ppe_max: 30, isp_max: 72, skills: [] }, c, to).pools;
  check('a level adds per_level to what is stored', json(grow(cls, 2)) === '{"isp_max":{"from":72,"to":82}}'
    && grow(cls, 4).isp_max.to === 102, json(grow(cls, 2)));
  const latentGains = Array.from({ length: 200 }, () => grow(latent, 2).isp_max.to - 72);
  check('and dice are rolled', latentGains.every((n) => n >= 2 && n <= 12) && new Set(latentGains).size > 1);
  check('no per_level, no gain', grow({ ...cls, psionics: { type: 'major', isp_from_ppe: { multiplier: 2 } } }, 3).isp_max === undefined);

  // ── the validator ──
  const judge = (c, level, pools, more = {}) => {
    const r = validateCharacter({ character: { level, ...more }, cls: c, skills: [], attributes: {}, abilities: [], catalog: null,
      powers: [], pools, system: c.system, enforcePools: !more.ppe_base_spent });
    return [...r.violations, ...r.warnings].filter((v) => v.field === 'isp_max').map((v) => v.rule).join();
  };
  const at = (c, level, ppe, isp, more) => judge(c, level, { ppe_max: ppe, isp_max: isp }, more);
  check('the validator holds I.S.P. to the P.P.E. beside it', at(cls, 1, 30, 60) === ''
    && at(cls, 1, 30, 61) === 'pool_out_of_range' && at(cls, 1, 30, 59) === 'pool_out_of_range');
  check('and to per_level for each level after', at(cls, 3, 30, 80) === '' && at(cls, 3, 30, 60) === 'pool_out_of_range'
    && at(latent, 3, 30, 34) === '' && at(latent, 3, 30, 54) === '' && at(latent, 3, 30, 55) === 'pool_out_of_range');
  check('I.S.P. bought with P.P.E. widens the audit\'s range', at(cls, 1, 30, 72, { ppe_base_spent: 3 }) === ''
    && at(cls, 1, 30, 73, { ppe_base_spent: 3 }) === 'pool_out_of_range');
  check('a request with no P.P.E. maximum is held to what ppe_base rolls', judge(cls, 1, { isp_max: 64 }) === ''
    && judge(cls, 1, { isp_max: 65 }) === 'pool_out_of_range' && judge(cls, 1, { isp_max: 43 }) === 'pool_out_of_range');
  const growing = { ...cls, ppe_base: '2d6+20, +1d6 per level' };
  check('P.P.E. gained at a later level multiplies nothing',
    json(ispFromPpeBounds(growing, {}, 2, 36)) === '{"min":70,"max":80}', json(ispFromPpeBounds(growing, {}, 2, 36)));

  // ── a pairing, an option, a card ──
  const race = (type, more) => ({ id: 'r', name: 'R', system: BTS, category: 'rcc', psionics: { type, ...more } });
  const pair = (r, o) => { const p = combineClasses(r, o).psionics; return [p.isp_base ?? null, p.isp_from_ppe?.multiplier ?? null].join(); };
  check('a pairing carries one of the two, the stronger tier\'s', pair(race('minor', { isp_base: '2d6' }), cls) === ',2'
    && pair(race('master', { isp_base: '2d6' }), cls) === '2d6,' && pair(race('master', {}), cls) === ',2'
    && pair(race('master', { isp_from_ppe: { multiplier: 3 } }), { ...cls, psionics: { type: 'minor', isp_base: '1d6' } }) === ',3');
  check('an ability carrying it re-rolls the pools', abilityTouchesPool({ name: 'X', psionics: cls.psionics }) === true);
  check('and a card can print it', ispFormulaText(cls.psionics) === '2 x total P.P.E., +10 per level'
    && ispFormulaText(latent.psionics) === 'total P.P.E., +2d6 per level'
    && ispFormulaText({ isp_base: '2d6' }) === '2d6' && ispFormulaText(undefined) === undefined);
}
}
