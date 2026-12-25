// The wizard's Purchases step: what a class's P.P.E. price list offers, what a
// purchase does to the list held, and what stops the step (plan sys-17 row 10;
// BTS pp.50-74).
//
// ES module, pure: no DOM, no fetch, no S. app.js's renderPurchases draws what
// these return. The prices and the rules are js/ppe-purchases.js's, which the
// create endpoint judges by too: nothing here decides what a thing costs.
//
// A purchase list is what the request sends, [{ kind, name, count, skill? }].
// A CONTEXT is { cls, purchases, total, skills, powers, abilities }: `total` the
// P.P.E. rolled, `powers` and `abilities` the names chosen on earlier steps.
//
// Ruling of 2026-12-20, taken on the recommendation: unspent P.P.E. stays in the
// permanent base and nothing banks, so nothing here asks for it to be spent.

import { ppePurchaseOptions, ppePurchaseState } from './ppe-purchases.js';

const norm = (s) => String(s ?? '').trim().toLowerCase();
const same = (p, kind, name, skill) => p.kind === kind && norm(p.name) === norm(name) && norm(p.skill) === norm(skill);
const ONCE = ['psionic', 'ability'];

// Why a power or an ability chosen on an earlier step cannot be bought too: the
// save refuses the pair (`duplicate_power`, `ability_repeat`).
function alreadyChosen({ powers = [], abilities = [] }, kind, name) {
  const held = kind === 'psionic' ? powers : kind === 'ability' ? abilities : [];
  return held.some((n) => norm(n) === norm(name)) ? `${name} is already chosen, so it is not bought.` : '';
}

/** ppePurchaseState() for a context: { total, keep, spent, left, lines, findings }. */
export function ppeState(ctx) {
  return ppePurchaseState({ cls: ctx.cls, purchases: ctx.purchases || [], total: ctx.total, skills: ctx.skills || [] });
}

/** Every reason the save would refuse this list, as sentences. */
export function ppeProblems(ctx) {
  return [...ppeState(ctx).findings.map((f) => f.message),
    ...(ctx.purchases || []).map((p) => alreadyChosen(ctx, p.kind, p.name)).filter(Boolean)];
}

/** The list with one more of `option` on it. `skill` is read for a skill step only. */
export function buyPpe(purchases, option, skill = null) {
  const to = option.kind === 'skill_pct' ? skill : undefined;
  const list = purchases || [];
  if (list.some((p) => same(p, option.kind, option.name, to))) {
    return list.map((p) => (same(p, option.kind, option.name, to) ? { ...p, count: (p.count ?? 1) + 1 } : p));
  }
  return [...list, { kind: option.kind, name: option.name, count: 1, ...(to ? { skill: to } : {}) }];
}

/** The list with one of its entry `i` given back. */
export function dropPpe(purchases, i) {
  return (purchases || []).flatMap((p, j) => (j !== i ? [p]
    : (p.count ?? 1) > 1 ? [{ ...p, count: p.count - 1 }] : []));
}

/**
 * The price list as the step offers it, one entry per option in the class's
 * order: { option, bought, why }. `why` is '' when one more may be bought, else
 * the reason it may not. `skillFor(i)` names the skill chosen for option i.
 */
export function ppeOffer(ctx, skillFor = () => null) {
  const now = ppeState(ctx);
  return ppePurchaseOptions(ctx.cls).map((option, i) => {
    const bought = (ctx.purchases || []).filter((p) => p.kind === option.kind && norm(p.name) === norm(option.name))
      .reduce((n, p) => n + (p.count ?? 1), 0);
    const skill = option.kind === 'skill_pct' ? skillFor(i) : null;
    let why = '';
    if (ONCE.includes(option.kind) && bought) why = 'Bought.';
    else if (option.kind === 'skill_pct' && !skill) why = 'Choose a skill first.';
    else if (option.ppe > now.left) why = `Costs ${option.ppe} P.P.E.; ${Math.max(0, now.left)} left to spend.`;
    else {
      why = alreadyChosen(ctx, option.kind, option.name)
        || ppeState({ ...ctx, purchases: buyPpe(ctx.purchases, option, skill) }).findings
          .find((f) => norm(f.name) === norm(option.name))?.message || '';
    }
    return { option, bought, why };
  });
}

/** What one purchase of an option gives, in a few words; '' for a power or an ability. */
export function ppeGives(option) {
  if (option.kind === 'isp') return `+${option.isp} I.S.P.`;
  if (option.kind === 'skill_pct') return `+${option.pct}% to one skill`;
  if (option.kind === 'save_bonus') {
    return Object.entries(option.saves).map(([k, n]) => `+${n} ${k.replace(/_/g, ' ')}`).join(', ');
  }
  return '';
}

/** A purchase as one line: "I.S.P. x3, +12 I.S.P. (3 P.P.E.)". An entry the class no longer sells has no price. */
export function ppeLine(cls, p) {
  const n = p.count ?? 1;
  const option = ppePurchaseOptions(cls).find((o) => o.kind === p.kind && norm(o.name) === norm(p.name));
  const many = option && { ...option, isp: option.isp * n, pct: option.pct * n,
    saves: Object.fromEntries(Object.entries(option.saves || {}).map(([k, v]) => [k, v * n])) };
  const gives = !option ? '' : option.kind === 'skill_pct' ? `+${many.pct}% ${p.skill}` : ppeGives(many);
  return `${p.name}${n > 1 ? ` x${n}` : ''}${gives ? `, ${gives}` : ''}${option ? ` (${option.ppe * n} P.P.E.)` : ''}`;
}
