// Chi, Ninjas & Superspies' third pool (plan sys-04-ninjas-code, row 7).
//
// N&S p16: Chi is the P.E. attribute after its bonuses, plus what the martial
// art forms add, times at most ONE multiplier. Mystic China printed 7 says the
// same unless a class says otherwise. Ruling of 2026-12-20: a game default
// (leveling.js CHI_BY_SYSTEM) with a class `chi_base` override.
//
// One section, one subject: the roll, the class keys that feed it, the
// wizard's wiring and the create endpoint's validator.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { rollStartingChi, chiBaseFor, chiMultiplierOf, buildProposal, peGainedBetween } from '../../js/leveling.js';
import { parseClassMarkdown } from '../../js/parser.js';
import { computePools } from '../../js/wizard-rules.js';
import { poolsPayload } from '../../js/wizard-payload.js';
import { S } from '../../js/wizard-state.js';
import { validateCharacter } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { appDir, appPath, repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Chi pool (N&S p16)', 'Chi on the sheet and at level-up'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Chi pool (N&S p16)');
{
  const ns = { id: 'ns-t', name: 'T', system: 'ninjas-and-superspies' };
  const rifts = { id: 'r-t', name: 'R', system: 'rifts' };
  const adj = { PE: 14 };

  // The default: adjusted P.E., stated nowhere on the class.
  check('an N&S class with no chi_base has Chi = adjusted P.E.',
    rollStartingChi(ns, adj) === 14, String(rollStartingChi(ns, adj)));
  check('and its formula is the game default', chiBaseFor(ns) === 'P.E.');

  // A class bonus adds, as bonuses.pools.ppe does.
  const withBonus = { ...ns, bonuses: { pools: { chi: 5 } } };
  check('bonuses.pools.chi adds to Chi', rollStartingChi(withBonus, adj) === 19,
    String(rollStartingChi(withBonus, adj)));

  // A held form's one-time bonuses: pools.chi adds and chi_multiplier
  // multiplies ONCE; two multipliers take the larger. Rows straight from D1
  // carry the JSON as text, so one of these is a string.
  const doubler = { name: 'A', bonuses: '{"chi_multiplier":2}' };
  const tripler = { name: 'B', bonuses: { chi_multiplier: 3, pools: { chi: 1 } } };
  check('a held form\'s chi_multiplier multiplies Chi', rollStartingChi(ns, adj, [doubler]) === 28,
    String(rollStartingChi(ns, adj, [doubler])));
  check('two multipliers take the larger, once', chiMultiplierOf([doubler, tripler]) === 3
    && rollStartingChi(ns, adj, [doubler, tripler]) === (14 + 1) * 3,
    String(rollStartingChi(ns, adj, [doubler, tripler])));
  check('no form, no multiplier', chiMultiplierOf([]) === 1);

  // Another game: no Chi, and a bonus does not conjure it.
  check('a class of another system gets no Chi', rollStartingChi(rifts, adj) === null
    && rollStartingChi({ ...rifts, bonuses: { pools: { chi: 5 } } }, adj) === null);

  // The override, a formula as ppe_base is.
  check('chi_base overrides the default', rollStartingChi({ ...ns, chi_base: 'P.E. x 2' }, adj) === 28);
  check('and gives a class of another game its Chi', rollStartingChi({ ...rifts, chi_base: 20 }, adj) === 20);

  // The class file: chi_base and bonuses.pools.chi parse, a junk formula refuses.
  const mk = (extra) => parseClassMarkdown(['---', 'id: t', 'name: T', 'system: ninjas-and-superspies',
    'source_book: b', 'category: occ', ...extra, '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10)));
  const good = mk(['chi_base: "P.E. x 2"', 'bonuses:', '  pools: { chi: "2d6" }']);
  check('a class file may state chi_base and bonuses.pools.chi', good.errors.length === 0
    && good.data.chi_base === 'P.E. x 2' && !good.warnings.some((w) => /chi_base/.test(w)),
    [...good.errors, ...good.warnings].join('; '));
  const junk = mk(['chi_base: "lots"']);
  check('an unreadable chi_base is refused', junk.errors.some((e) => /chi_base/.test(e)), junk.errors.join('; '));

  // The wizard: Chi is rolled from the ADJUSTED attributes the app hands in,
  // after the race's bonuses are rolled, and the save carries it.
  const s = { cls: ns, attrs: { PE: 10 }, bio: {} };
  let order = [];
  computePools(s, false, {
    psiClass: () => ns,
    rollAttrBonuses: () => order.push('bonuses'),
    rollAdvancement: () => {},
    adjustedAttrs: () => { order.push('adjusted'); return { PE: 13 }; },
  });
  check('the wizard rolls Chi from P.E. after bonuses', s.pools.chi === 13, String(s.pools.chi));
  check('after the bonuses are rolled', order.join() === 'bonuses,adjusted', order.join());
  const saved = { ...S.pools };
  S.pools = { hp: 10, chi: 13 };
  const levelPools = S.levelPools;
  S.levelPools = {};
  check('the save payload carries Chi', poolsPayload().chi === 13, JSON.stringify(poolsPayload()));
  S.pools = saved; S.levelPools = levelPools;

  const app = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('app.js hands computePools the adjusted attributes',
    /computePoolsFor\(S, force, \{[^}]*adjustedAttrs: chiAttrs/.test(app)
    && /function chiAttrs\(\)[\s\S]{0,200}derive\.effective\(/.test(app));
  check('Review prints the Chi pool', /poolRow\('Chi', p\.chi\)/.test(app));
  const create = readFileSync(join(repoRoot, 'functions/api/character-creator/characters.js'), 'utf8');
  check('the create endpoint validates chi_max and stores it as chi_max and chi_current',
    /chi_max: p\.chi \}/.test(create) && /p\.chi \?\? null, p\.chi \?\? null/.test(create));

  // The validator: Chi on a class that has none is refused for a non-GM.
  const v = (cls) => validateCharacter({ character: { level: 1 }, cls, skills: [], attributes: { PE: 12 },
    abilities: [], catalog: null, powers: [], pools: { chi_max: 12 }, enforcePools: true });
  const onRifts = v({ ...rifts, skills: {} }).violations.filter((x) => x.field === 'chi_max');
  const onNs = v({ ...ns, skills: {} }).violations.filter((x) => x.field === 'chi_max');
  check('chi_max on a class with no Chi is refused', onRifts.length === 1, JSON.stringify(onRifts));
  check('and allowed on an N&S class', onNs.length === 0, JSON.stringify(onNs));
}

// Row 8: the sheet shows and spends Chi, and a level-up keeps it.
section('Chi on the sheet and at level-up');
{
  const ns = { id: 'ns-t', name: 'T', system: 'ninjas-and-superspies',
    bonuses: { at_level: [{ level: 3, attributes: { PE: 2 } }, { level: 5, attributes: { PS: 1 } }] } };
  const ch = { level: 2, skills: [], attributes: { PE: 14 }, chi_max: 14, chi_current: 9 };
  const p = buildProposal(ch, ns, 3);
  check('a level whose class bonus raises P.E. raises chi_max by it',
    p.pools.chi_max?.from === 14 && p.pools.chi_max?.to === 16, JSON.stringify(p.pools));
  check('a level that moves no P.E. proposes no chi_max',
    !('chi_max' in buildProposal({ ...ch, level: 3 }, ns, 5).pools));
  check('the held forms\' multiplier applies to the gain',
    buildProposal(ch, ns, 3, { forms: [{ name: 'A', bonuses: '{"chi_multiplier":2}' }] }).pools.chi_max?.to === 18);
  check('a class chi_base formula scales the gain',
    buildProposal(ch, { ...ns, chi_base: 'P.E. x 2' }, 3).pools.chi_max?.to === 18);
  check('a character with no Chi grows none',
    !('chi_max' in buildProposal({ ...ch, chi_max: null }, ns, 3).pools));
  check('a dice P.E. step is not counted (rolled at creation)',
    peGainedBetween({ bonuses: { at_level: [{ level: 3, attributes: { PE: '1d4' } }] } }, 2, 3) === 0);

  const confirm = readFileSync(join(repoRoot, 'functions/api/character-creator/characters/[id]/level-confirm.js'), 'utf8');
  check('level-confirm applies chi_max and raises chi_current with it',
    /const POOL_FIELDS = \[[^\]]*'chi_max'/.test(confirm));
  const xp = readFileSync(join(repoRoot, 'functions/api/character-creator/characters/[id]/xp.js'), 'utf8');
  check('the xp route hands buildProposal the held forms',
    /buildProposal\(character, cls, earnedLevel, \{ forms: await heldForms\(env, character\) \}\)/.test(xp));
  const events = readFileSync(join(repoRoot, 'functions/api/character-creator/characters/[id]/events.js'), 'utf8');
  check('the events route lets a press spend and restore chi_current',
    /export const POOL_FIELDS = new Set\(\[[^\]]*'chi_current'/.test(events));

  const sheet = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet draws, steps and autosaves a Chi pool card',
    /const SHEET_POOLS = \[\.\.\.POOLS, \['chi', 'Chi'\]\];/.test(sheet)
    && /const vitals = SHEET_POOLS\.map\(/.test(sheet)
    && /SHEET_POOLS\.some\(\(\[k\]\) => k === m\[1\]\)/.test(sheet));
  check('with its polarity and recovery note on it',
    /key === 'chi' \? chiCardExtra\(pd\)/.test(sheet) && /function chiCardExtra[\s\S]{0,400}8h sleep: full/.test(sheet));
  check('and a tab return re-reads Chi with the other pools',
    /moved\.chi_current = \{ to: fresh\.chi_current \}/.test(sheet));
  check('and the Rest panel offers Chi no per-hour rate (a note, not a timer)',
    !/\['chi', 'Chi'\]/.test(sheet.match(/const POOLS = [^\n]*/)?.[0] || 'x')
    && !/SHEET_POOLS/.test(sheet.slice(sheet.indexOf('function restPreview('), sheet.indexOf('function restPanelHtml(') + 1200)));
}
}
