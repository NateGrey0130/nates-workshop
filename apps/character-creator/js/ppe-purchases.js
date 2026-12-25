// P.P.E. spent on a class's own price list (plan sys-17 row 9; survey G9).
//
// Every Beyond the Supernatural P.C.C. but the Arcanist and the
// Parapsychologist rolls a P.P.E. total, keeps a fixed permanent base and
// spends the rest, once, on the list its own page prints (BTS pp.50-74).
//
// The class states it as one top-level key:
//
//   ppe_purchases:
//     keep: 8
//     options:
//       - { kind: psionic, name: "Mind Block", ppe: 2 }
//       - { kind: ability, name: "Computer Hacker", ppe: 15 }
//       - { kind: isp, name: "I.S.P.", ppe: 1, isp: 4 }
//       - { kind: skill_pct, name: "Skill training", ppe: 1, pct: 5 }
//       - { kind: save_bonus, name: "Save vs magic", ppe: 2, saves: { spell_magic: 1 }, max: 3 }
//
//   keep     what must stay: a whole number, or "half" of the total, rounded up.
//   options  the price list. `ppe` is the price of ONE purchase. A psionic power
//            and an ability are bought once; the other three may repeat, up to
//            `max` purchases of that option where it states one.
//
// Ruling of 2026-12-20, taken on the recommendation: modelled on Nightbane's
// Talent purchase, paid out of the permanent base and recorded in
// `characters.ppe_base_spent`, with the price on the class because it differs
// per class. Not taken: a price column on `psionic_powers`, or a new table.
//
// This module is the one reader: the parser validates the key through it and
// the create endpoint prices, refuses and applies a purchase list through it.
// A purchase list is [{ kind, name, count?, skill? }], `skill` only for
// `skill_pct`: the held skill the step goes to.

import { SKILL_PCT_CAP } from './leveling.js';

export const PURCHASE_KINDS = ['psionic', 'ability', 'isp', 'skill_pct', 'save_bonus'];
const ONCE = ['psionic', 'ability'];

// What each kind may state beside kind, name and ppe.
const EXTRA_KEYS = { psionic: [], ability: [], isp: ['isp', 'max'], skill_pct: ['pct', 'max'], save_bonus: ['saves', 'max'] };

const isMap = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = (n) => Number.isInteger(n) && n >= 1;
const norm = (s) => String(s ?? '').trim().toLowerCase();
const list = (v) => (Array.isArray(v) ? v : []);

/** What is wrong with a class's `ppe_purchases` block; [] when it is sound. */
export function ppePurchaseErrors(block) {
  if (!isMap(block)) return ['ppe_purchases must be a block: { keep: 8, options: [{ kind: psionic, name: "Mind Block", ppe: 2 }] }'];
  const errors = [];
  for (const k of Object.keys(block)) {
    if (!['keep', 'options'].includes(k)) errors.push(`ppe_purchases.${k} is not a key anything reads (keep, options)`);
  }
  if (block.keep !== 'half' && !(Number.isInteger(block.keep) && block.keep >= 0)) {
    errors.push(`ppe_purchases.keep must be a whole number of 0 or more, or "half"; got ${JSON.stringify(block.keep)}`);
  }
  if (!Array.isArray(block.options) || !block.options.length) {
    errors.push('ppe_purchases.options must be a list of what the P.P.E. buys');
    return errors;
  }
  const seen = new Set();
  block.options.forEach((o, i) => {
    const at = `ppe_purchases.options[${i}]`;
    if (!isMap(o)) { errors.push(`${at} must be a block: { kind, name, ppe }`); return; }
    if (!PURCHASE_KINDS.includes(o.kind)) {
      errors.push(`${at}.kind must be one of ${PURCHASE_KINDS.join(', ')}; got ${JSON.stringify(o.kind)}`);
      return;
    }
    if (typeof o.name !== 'string' || !o.name.trim()) errors.push(`${at}.name must be the name of what is bought`);
    else {
      const k = `${o.kind}:${norm(o.name)}`;
      if (seen.has(k)) errors.push(`${at}: ${o.name} is priced twice`);
      seen.add(k);
    }
    if (!whole(o.ppe)) errors.push(`${at}.ppe must be a whole number above zero, the P.P.E. one purchase costs`);
    const allowed = ['kind', 'name', 'ppe', ...EXTRA_KEYS[o.kind]];
    for (const k of Object.keys(o)) {
      if (!allowed.includes(k)) errors.push(`${at}.${k} is not a key a ${o.kind} purchase reads (${allowed.join(', ')})`);
    }
    if (o.kind === 'isp' && !whole(o.isp)) errors.push(`${at}.isp must be a whole number above zero, the I.S.P. one purchase adds`);
    if (o.kind === 'skill_pct' && !whole(o.pct)) errors.push(`${at}.pct must be a whole number above zero, the percentage one step adds`);
    if (o.kind === 'save_bonus' && !(isMap(o.saves) && Object.keys(o.saves).length && Object.values(o.saves).every(whole))) {
      errors.push(`${at}.saves must be a map of save to a whole number above zero, e.g. { spell_magic: 1 }`);
    }
    if (!ONCE.includes(o.kind) && o.max != null && !whole(o.max)) {
      errors.push(`${at}.max must be a whole number above zero, or null for no limit`);
    }
  });
  return errors;
}

/** The class's price list, [] for a class that sells nothing for P.P.E. */
export function ppePurchaseOptions(cls) {
  return list(cls?.ppe_purchases?.options);
}

/** The names the class sells under one kind. */
export function ppePurchaseNames(cls, kind) {
  return ppePurchaseOptions(cls).filter((o) => o?.kind === kind && typeof o.name === 'string').map((o) => o.name.trim());
}

/** What must stay of a `total`: the class's number, or half of it, rounded up. */
export function ppeKept(cls, total) {
  const keep = cls?.ppe_purchases?.keep;
  return keep === 'half' ? Math.ceil(total / 2) : Number(keep) || 0;
}

/**
 * The most I.S.P. `spent` P.P.E. can have bought, 0 where the class sells none.
 * What a purchase bought is not stored apart, so the audit widens a stored
 * maximum's range by this rather than calling bought I.S.P. an impossible roll.
 */
export function ppeIspCeiling(cls, spent) {
  const paid = Math.max(0, Number(spent) || 0);
  return ppePurchaseOptions(cls).filter((o) => o?.kind === 'isp')
    .reduce((best, o) => Math.max(best, Math.min(Math.floor(paid / o.ppe), o.max ?? Infinity) * o.isp), 0);
}

/**
 * A purchase list, priced against the class.
 *
 * `total` is the P.P.E. rolled, `skills` the character's rows before any step.
 * Returns { total, keep, spent, left, lines: [{ option, count, skill }],
 * findings: [{ rule, message }] }. `left` is what may still be spent. A list
 * with any finding is refused whole; a class with no price list sells nothing.
 */
export function ppePurchaseState({ cls, purchases, total, skills = [] }) {
  const findings = [];
  const add = (rule, message, more = {}) => findings.push({ rule, ...more, message });
  const have = Math.max(0, Math.floor(Number(total) || 0));
  const keep = ppeKept(cls, have);
  const state = { total: have, keep, spent: 0, left: Math.max(0, have - keep), lines: [], findings };
  if (purchases == null) return state;
  if (!Array.isArray(purchases)) {
    add('ppe_purchase_shape', 'ppe_purchases must be a list of { kind, name, count }');
    return state;
  }
  const options = new Map(ppePurchaseOptions(cls).map((o) => [`${o.kind}:${norm(o.name)}`, o]));
  const granted = new Set(list(cls?.psionics?.powers).map(norm));
  const bySkill = new Map(list(skills).map((s) => [norm(s?.name), s]));
  const bought = new Map();
  const steps = new Map();

  for (const p of purchases) {
    const label = typeof p?.name === 'string' && p.name.trim() ? p.name.trim() : 'A purchase';
    const option = options.get(`${p?.kind}:${norm(p?.name)}`);
    if (!option) {
      add('ppe_purchase_unknown', `${label} is not something this class buys with P.P.E.`, { name: label });
      continue;
    }
    const count = p.count === undefined ? 1 : p.count;
    if (!whole(count)) {
      add('ppe_purchase_shape', `${label}: the count must be a whole number above zero`, { name: label });
      continue;
    }
    state.spent += option.ppe * count;
    const times = (bought.get(option) || 0) + count;
    bought.set(option, times);

    let skill = null;
    if (option.kind === 'skill_pct') {
      skill = bySkill.get(norm(p.skill)) || null;
      if (!skill || !norm(p.skill)) {
        add('ppe_purchase_skill', `${label} must name a skill this character holds`, { name: label });
        continue;
      }
      if (!(Number(skill.pct) > 0)) {
        add('ppe_purchase_skill', `${skill.name} has no percentage, so P.P.E. cannot raise it`, { name: label });
        continue;
      }
      const before = steps.get(skill) || 0;
      steps.set(skill, before + option.pct * count);
      // The LAST step must still move the number: P.P.E. spent past the cap buys nothing.
      if (Number(skill.pct) + before + option.pct * (count - 1) >= SKILL_PCT_CAP) {
        add('ppe_purchase_skill', `${skill.name} is at ${skill.pct}% and stops at ${SKILL_PCT_CAP}%; that many steps would buy nothing`, { name: label });
      }
    }
    if (option.kind === 'psionic' && granted.has(norm(option.name))) {
      add('ppe_purchase_held', `${option.name} is granted by the class, so it is not bought`, { name: option.name });
    }
    state.lines.push({ option, count, skill: skill?.name ?? null });
  }
  for (const [option, times] of bought) {
    const max = ONCE.includes(option.kind) ? 1 : option.max ?? null;
    if (max != null && times > max) {
      add('ppe_purchase_count', `${option.name} may be bought ${max === 1 ? 'once' : `${max} times`}; that would be ${times}.`,
        { name: option.name, max, count: times });
    }
  }
  state.left = have - keep - state.spent;
  if (state.spent > 0 && state.left < 0) {
    const room = Math.max(0, have - keep);
    add('ppe_purchase_overspent', `Those purchases cost ${state.spent} P.P.E.; of ${have}, ${keep} must stay, `
      + `so ${room} may be spent.`, { spent: state.spent, room });
  }
  return state;
}

/**
 * Powers and abilities a request marks `purchased` without paying for them.
 * The mark takes an entry out of the free allowance, so only a purchase priced
 * above may set it. A Talent's is Nightbane's own (`talents_purchases_per_level`).
 */
export function unpaidPurchaseFindings({ powers, abilities }) {
  const marked = [...list(powers).filter((p) => p?.type === 'psionic' && p.purchased),
    ...list(abilities).filter((a) => a?.purchased)];
  return marked.map((p) => ({ rule: 'ppe_purchase_unpaid', name: p.name,
    message: `${p.name} is marked as bought; send it in ppe_purchases, where it is priced` }));
}

/**
 * What a priced list gives, in the shapes a character stores.
 *
 * `rowOf(name)` hands back the psionic catalog row, whose cost and category the
 * stored power carries as any other's does. Nothing is mutated, and a list
 * that bought nothing hands every argument back as it came.
 */
export function applyPpePurchases(state, { powers, abilities, skills, rolledBonuses, isp, rowOf = () => null }) {
  const out = { powers, abilities, skills, rolledBonuses, isp, spent: state.spent };
  const steps = new Map();
  for (const { option, count, skill } of state.lines) {
    if (option.kind === 'psionic') {
      const row = rowOf(option.name);
      out.powers = [...list(out.powers), { type: 'psionic', name: row?.name ?? option.name,
        category: row?.category, cost: row?.isp, ...(row?.isp_note ? { cost_note: row.isp_note } : {}),
        purchased: true, ppe_paid: option.ppe }];
    } else if (option.kind === 'ability') {
      out.abilities = [...list(out.abilities), { name: option.name, purchased: true, ppe_paid: option.ppe }];
    } else if (option.kind === 'isp') {
      out.isp = (Number(out.isp) || 0) + option.isp * count;
    } else if (option.kind === 'skill_pct') {
      steps.set(norm(skill), (steps.get(norm(skill)) || 0) + option.pct * count);
    } else if (option.kind === 'save_bonus') {
      const saves = { ...(out.rolledBonuses?.saves || {}) };
      for (const [k, n] of Object.entries(option.saves)) saves[k] = (Number(saves[k]) || 0) + n * count;
      out.rolledBonuses = { ...(out.rolledBonuses || {}), saves };
    }
  }
  if (steps.size) {
    // `ppe_bonus` says how much of the percentage was bought, as `iq_bonus`
    // does for I.Q.: `pct` stays the true current figure.
    out.skills = list(skills).map((s) => {
      const step = steps.get(norm(s?.name));
      if (!step) return s;
      const pct = Math.min(SKILL_PCT_CAP, Number(s.pct) + step);
      return { ...s, pct, ppe_bonus: pct - Number(s.pct) };
    });
  }
  return out;
}
