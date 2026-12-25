// The wizard's Purchases step, and the sheet's list of what it bought (plan
// sys-17 row 10; BTS pp.50-74).
//
// js/ppe-builder.js is run on synthetic classes; app.js's stepApplies() and the
// sheet's ppePurchasesHtml() are cut out of their files and called. The prices
// themselves are checks/ppe-purchases.mjs's.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ppeState, ppeProblems, buyPpe, dropPpe, ppeOffer, ppeLine } from '../../js/ppe-builder.js';
import { ppePurchaseOptions } from '../../js/ppe-purchases.js';
import { freshState, freshBuild, BUILD_KEYS, DRAFT_KEYS } from '../../js/wizard-state.js';
import { check, section, wantSection, appDir, appPath } from '../harness.mjs';

const SECTIONS = ['Purchases step (BTS pp.50-74)'];

const OPTIONS = [
  { kind: 'psionic', name: 'T Block', ppe: 2 },
  { kind: 'ability', name: 'T Hacker', ppe: 15 },
  { kind: 'isp', name: 'I.S.P.', ppe: 1, isp: 4 },
  { kind: 'skill_pct', name: 'T Training', ppe: 1, pct: 5 },
  { kind: 'save_bonus', name: 'T Save', ppe: 2, saves: { spell_magic: 1 }, max: 2 },
];
const CLS = { id: 't', name: 'T', ppe_purchases: { keep: 8, options: OPTIONS } };
const SKILLS = [{ name: 'T Skill', pct: 40 }, { name: 'T High', pct: 95 }];
const [BLOCK, HACKER, ISP, TRAIN, SAVE] = OPTIONS;
const json = (v) => JSON.stringify(v);

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Purchases step (BTS pp.50-74)');
{
  const ctx = (purchases, more = {}) => ({ cls: CLS, purchases, total: 30, skills: SKILLS, powers: [], abilities: [], ...more });
  const whyOf = (c, option, skill = null) => ppeOffer(c, () => skill).find((o) => o.option === option).why;

  // ── buying and giving back ──
  const list = [[BLOCK], [ISP], [ISP], [TRAIN, 'T Skill'], [TRAIN, 'T High']].reduce((l, [o, s]) => buyPpe(l, o, s), []);
  check('a purchase is the entry the create request sends, and a second of the same counts up', json(list) === json([
    { kind: 'psionic', name: 'T Block', count: 1 }, { kind: 'isp', name: 'I.S.P.', count: 2 },
    { kind: 'skill_pct', name: 'T Training', count: 1, skill: 'T Skill' },
    { kind: 'skill_pct', name: 'T Training', count: 1, skill: 'T High' }]), json(list));
  const state = ppeState(ctx(list));
  check('the step shows the total, the keep, the spent and what is left',
    [state.total, state.keep, state.spent, state.left].join() === '30,8,6,16', json(state));
  check('giving back takes one, then the entry', dropPpe(list, 1)[1].count === 1
    && dropPpe(dropPpe(list, 1), 1).length === 3 && dropPpe(list, 0).length === 3);

  // ── what may be bought ──
  check('everything is offered while the keep allows it',
    [BLOCK, HACKER, ISP, SAVE].every((o) => whyOf(ctx([]), o) === '') && whyOf(ctx([]), TRAIN, 'T Skill') === '');
  const full = ctx([{ kind: 'isp', name: 'I.S.P.', count: 21 }]);
  check('a pick past the keep is refused, the last P.P.E. above it is not',
    whyOf(full, ISP) === '' && whyOf(full, BLOCK) === 'Costs 2 P.P.E.; 1 left to spend.', whyOf(full, BLOCK));
  check('a power is bought once, and a save up to its max', whyOf(ctx(buyPpe([], BLOCK)), BLOCK) === 'Bought.'
    && /2 times/.test(whyOf(ctx(buyPpe(buyPpe([], SAVE), SAVE)), SAVE)));
  check('a skill step asks for a skill, and stops at the cap', whyOf(ctx([]), TRAIN) === 'Choose a skill first.'
    && whyOf(ctx(buyPpe([], TRAIN, 'T High')), TRAIN, 'T High') !== '' && whyOf(ctx(buyPpe([], TRAIN, 'T High')), TRAIN, 'T Skill') === '');
  check('a power or an ability chosen on an earlier step is not sold again',
    /already chosen/.test(whyOf(ctx([], { powers: ['t block'] }), BLOCK)) && /already chosen/.test(whyOf(ctx([], { abilities: ['T Hacker'] }), HACKER)));

  // ── what stops the step ──
  check('unspent P.P.E. stops nothing', ppeProblems(ctx([])).length === 0 && ppeProblems(ctx(list)).length === 0);
  check('a lower re-roll, a skill dropped and a power chosen since each do',
    /may be spent/.test(ppeProblems(ctx(full.purchases, { total: 20 }))[0])
      && /must name a skill/.test(ppeProblems(ctx(list, { skills: [SKILLS[1]] }))[0])
      && /already chosen/.test(ppeProblems(ctx(list, { powers: ['T Block'] }))[0]));
  check('a line says what was bought and for how much', ppeLine(CLS, list[1]) === 'I.S.P. x2, +8 I.S.P. (2 P.P.E.)'
    && ppeLine(CLS, list[2]) === 'T Training, +5% T Skill (1 P.P.E.)' && ppeLine({}, list[0]) === 'T Block',
    [ppeLine(CLS, list[1]), ppeLine(CLS, list[2])].join(' | '));

  // ── the draft ──
  check('the purchases are part of the build, so a draft carries them and a new class clears them',
    BUILD_KEYS.includes('ppePurchases') && DRAFT_KEYS.includes('ppePurchases') && json(freshBuild().ppePurchases) === '[]');
  const saved = { ...freshState(), ppePurchases: list };
  const draft = JSON.parse(json(Object.fromEntries(DRAFT_KEYS.map((k) => [k, saved[k]]))));
  const back = Object.assign(freshState(), freshBuild(), draft);
  check('and they round-trip through one', json(back.ppePurchases) === json(list));

  // ── app.js ──
  const app = readFileSync(join(appDir, 'app.js'), 'utf8').replace(/\r\n/g, '\n');
  const cut = (src, head) => { const at = src.indexOf(head); return at < 0 ? '' : src.slice(at, src.indexOf('\n}\n', at) + 2); };
  const applies = (cls) => new Function('S', 'ST', 'ppePurchaseOptions', `${cut(app, 'function stepApplies(i) {')}\nreturn stepApplies(ST.PURCHASES);`)(
    { cls, level: 1 }, { PURCHASES: 11, OCCUPATION: 3 }, ppePurchaseOptions);
  check('the step applies only when the composed class has ppe_purchases',
    applies(CLS) === true && applies({ id: 'n', talents: { talents_purchases_per_level: 2 } }) === false && applies(null) === false);
  const renderers = app.match(/\[(renderSystem[^\]]*)\]\[S\.step\]\(\)/)?.[1]?.split(',').map((x) => x.trim()) || [];
  const steps = app.match(/const STEPS = \[([^\]]*)\]/)?.[1]?.match(/'([^']+)'/g)?.map((x) => x.slice(1, -1)) || [];
  check('renderPurchases is drawn at the step\'s index', renderers.length === steps.length
    && renderers[steps.indexOf('Purchases')] === 'renderPurchases', json(renderers));
  check('the pools and every level\'s growth are rolled on arriving',
    /if \(step === ST\.REVIEW \|\| step === ST\.PURCHASES\) \{\n\s*if \(!S\.pools\) computePools\(\);\n\s*if \(S\.level > 1\) rollAdvancement\(\);/.test(app));
  check('the rail, the Next button and the save read the same problems',
    /if \(i === ST\.PURCHASES\) return purchasesBlocker\(\);/.test(app) && /return ppeProblems\(ppeCtx\(\)\)\[0\]/.test(app)
      && /for \(const f of ppeProblems\(ppeCtx\(\)\)\) problems\.push/.test(app));
  check('the save sends the list only for a class that sells',
    /\.\.\.\(stepApplies\(ST\.PURCHASES\) && S\.ppePurchases\.length \? \{ ppe_purchases: S\.ppePurchases \} : \{\}\)/.test(app));
  check('the handlers are on window for their inline markup', /setPpeSkill, buyPurchase, dropPurchase,/.test(app));

  // ── the sheet ──
  const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
  const html = new Function('escHtml', `${cut(sheet, 'function ppePurchasesHtml(c, cls) {')}\nreturn ppePurchasesHtml;`)(
    (s) => String(s).replace(/</g, '&lt;'));
  const shown = html({ ppe_base_spent: 21, powers: [{ name: 'T <Block', ppe_paid: 2 }, { name: 'Free' }],
    abilities: ['Picked', { name: 'T Hacker', purchased: true, ppe_paid: 15 }], skills: [{ name: 'T Skill', ppe_bonus: 5 }, { name: 'Other' }] }, CLS);
  check('the sheet lists what was bought, its price, and the total spent',
    /<b>21<\/b> P\.P\.E\. spent/.test(shown) && /T &lt;Block <span[^>]*>— 2 P\.P\.E\./.test(shown) && /T Hacker <span[^>]*>— 15 P\.P\.E\./.test(shown)
      && /T Skill <span[^>]*>— \+5%/.test(shown) && /4 P\.P\.E\. went on/.test(shown) && !/Free|Picked|Other/.test(shown), shown);
  check('a character who bought only I.S.P. still sees the spend', /<b>3<\/b> P\.P\.E\./.test(html({ ppe_base_spent: 3 }, CLS)));
  check('a Nightbane who bought Talents sees no such list, nor does anyone else',
    html({ ppe_base_spent: 10, powers: [{ type: 'talent', name: 'A', purchased: true, acquire_cost: 10 }] }, { id: 'n' }) === ''
      && html({}, CLS) === '' && html({ powers: null }, null) === '');
}
}
