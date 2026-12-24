// The Implant/Cyber Expense Account (plan sys-04 row 17).
//
// Six Ninjas & Superspies O.C.C.s are handed a sum that buys cybernetics and
// nothing else, before play and not after: it cannot be saved, and most of the
// six also cap how many items, and of which kind (printed 17, 49-55).
//
// The class states it as one line, a top-level key:
//
//   cybernetics: { account: 1000000, max_items: 4, kinds: { attachment: 1, disguise: 4, implant: 4 } }
//
//   account    the sum, a whole number in the gear catalog's own money.
//   max_items  how many items in all; null or absent, no limit.
//   kinds      null or absent, any kind. Otherwise the ONLY kinds the class may
//              buy, each with how many, or null for no limit of its own.
//
// Ruling of 2026-12-20, taken on the recommendation: an account key on the
// class. Not taken: an agency builder (N&S p60-65), which stays prose.
//
// It is NOT the character's money. Nothing here reads or writes `bio.money`:
// what is left of the account is lost, and is never added to the cash.
//
// This module is the one reader: the parser validates the key through it, the
// Equipment step shows the remainder and refuses a pick through it, and the
// create endpoint refuses through it (`_lib/validate-character.js`), so the
// step cannot offer what the save refuses.

import { grantedGearSlugs } from './class-keys.js';

// The three families the book sorts its cybernetics into (N&S p65-72).
export const CYBER_KINDS = ['attachment', 'disguise', 'implant'];

const KEYS = ['account', 'max_items', 'kinds'];
const isMap = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = (n) => Number.isInteger(n) && n >= 1;
const amount = (n) => Number(n).toLocaleString('en-US');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** What is wrong with a class's `cybernetics` block; [] when it is sound. */
export function cyberAccountErrors(block) {
  if (!isMap(block)) return ['cybernetics must be a block: { account: 500000, max_items: 2, kinds: { implant: 2 } }'];
  const errors = [];
  for (const k of Object.keys(block)) {
    if (!KEYS.includes(k)) errors.push(`cybernetics.${k} is not a key anything reads (${KEYS.join(', ')})`);
  }
  if (!whole(block.account)) {
    errors.push(`cybernetics.account must be a whole number above zero, with no commas; got ${JSON.stringify(block.account)}`);
  }
  if (block.max_items != null && !whole(block.max_items)) {
    errors.push('cybernetics.max_items must be a whole number above zero, or null for no limit');
  }
  if (block.kinds != null) {
    if (!isMap(block.kinds) || !Object.keys(block.kinds).length) {
      errors.push('cybernetics.kinds must be a map of kind to a count, or null for any kind');
    } else {
      for (const [k, n] of Object.entries(block.kinds)) {
        if (!CYBER_KINDS.includes(k)) errors.push(`cybernetics.kinds.${k} is not a kind (${CYBER_KINDS.join(', ')})`);
        if (n !== null && !whole(n)) errors.push(`cybernetics.kinds.${k} must be a whole number above zero, or null for no limit of its own`);
      }
    }
  }
  return errors;
}

/** The class's account, or null for a class that has none. */
export function cyberAccount(cls) {
  const c = cls?.cybernetics;
  if (!isMap(c) || !whole(c.account)) return null;
  return { account: c.account, maxItems: c.max_items ?? null, kinds: isMap(c.kinds) ? c.kinds : null };
}

export const isCybernetic = (row) => String(row?.category ?? '').trim().toLowerCase() === 'cybernetics';

/**
 * Which of CYBER_KINDS a gear row is, read off its NAME, because the `gear`
 * table has no column for it. A trailing "(Implant)" settles it; otherwise the
 * one kind the name mentions. Null when it mentions none, or two: an unsure
 * row is unsure, and a class limited by kind is refused it.
 */
export function cyberneticKind(row) {
  const name = String(row?.name ?? '').toLowerCase();
  const tail = name.match(/\((attachment|disguise|implant)s?\)\s*$/);
  if (tail) return tail[1];
  const said = CYBER_KINDS.filter((k) => new RegExp(`\\b${k}s?\\b`).test(name));
  return said.length === 1 ? said[0] : null;
}

/**
 * The account as it stands: what is held against it and what is left.
 *
 * `items` is the character's gear as the save sends it ([{ item_id, qty }]),
 * `rows` the gear catalog rows those ids name. Only a row in category
 * `cybernetics` counts; a custom item is no catalog row, and gear the class's
 * `equipment_starting` names was handed over rather than bought.
 * Null when the class has no account.
 */
export function cyberAccountState({ cls, items, rows, redirects = null }) {
  const acct = cyberAccount(cls);
  if (!acct) return null;
  const byId = new Map((rows || []).map((r) => [Number(r.id), r]));
  const granted = grantedGearSlugs(cls, redirects || {});
  const held = [];
  for (const it of Array.isArray(items) ? items : []) {
    const row = it?.item_id != null ? byId.get(Number(it.item_id)) : null;
    if (!row || !isCybernetic(row) || granted.has(String(row.slug ?? '').toLowerCase())) continue;
    // Never below one: a negative quantity would buy the account back.
    const n = Number(it.qty);
    held.push({ row, kind: cyberneticKind(row), qty: Number.isFinite(n) && n > 1 ? Math.ceil(n) : 1 });
  }
  const spent = held.reduce((t, h) => t + (Number(h.row.cost) || 0) * h.qty, 0);
  const byKind = Object.fromEntries(CYBER_KINDS.map((k) => [k,
    held.reduce((t, h) => t + (h.kind === k ? h.qty : 0), 0)]));
  return { ...acct, held, spent, left: acct.account - spent, byKind,
    count: held.reduce((t, h) => t + h.qty, 0) };
}

/** Every rule the state breaks, as [{ rule, message }]; [] when it is legal. */
export function cyberAccountFindings(state) {
  if (!state) return [];
  const out = [];
  const allowed = state.kinds ? Object.keys(state.kinds) : null;
  const seen = new Set();
  for (const { row, kind } of state.held) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    if (row.cost == null) {
      out.push({ rule: 'cyber_account_unpriced', item: row.name,
        message: `${row.name} has no price in the catalog, so the cybernetics account cannot pay for it.` });
    }
    if (allowed && !allowed.includes(kind)) {
      out.push({ rule: 'cyber_account_kind', item: row.name, kind,
        message: `${row.name} ${kind ? `is ${kind === 'attachment' || kind === 'implant' ? 'an' : 'a'} ${kind}`
          : 'does not say which kind it is'}; this account buys only ${allowed.map((k) => `${k}s`).join(' and ')}.` });
    }
  }
  for (const k of allowed || []) {
    const cap = state.kinds[k];
    if (cap != null && state.byKind[k] > cap) {
      out.push({ rule: 'cyber_account_kind', kind: k, max: cap, count: state.byKind[k],
        message: `The cybernetics account buys at most ${plural(cap, k)}; that would be ${state.byKind[k]}.` });
    }
  }
  if (state.maxItems != null && state.count > state.maxItems) {
    out.push({ rule: 'cyber_account_count', max: state.maxItems, count: state.count,
      message: `The cybernetics account buys at most ${plural(state.maxItems, 'item')}; that would be ${state.count}.` });
  }
  if (state.left < 0) {
    out.push({ rule: 'cyber_account_overspent', account: state.account, spent: state.spent,
      message: `The cybernetics account holds ${amount(state.account)}; that would spend ${amount(state.spent)}.` });
  }
  return out;
}

/** Why `row` may not be added, `qty` of it, to what is held; '' when it may. */
export function cyberPickRefusal({ cls, items, rows, redirects = null, row, qty = 1 }) {
  if (!isCybernetic(row)) return '';
  const next = cyberAccountState({ cls, rows, redirects, items: [...(items || []), { item_id: row.id, qty }] });
  return cyberAccountFindings(next)[0]?.message || '';
}

/** "2 of 4 items · 1 of 1 attachment · 1 of 4 implants", for the step. */
export function cyberCountLine(state) {
  const parts = [state.maxItems == null ? `${plural(state.count, 'item')}, no limit on the number`
    : `${state.count} of ${plural(state.maxItems, 'item')}`];
  for (const [k, cap] of Object.entries(state.kinds || {})) {
    parts.push(cap == null ? plural(state.byKind[k], k) : `${state.byKind[k]} of ${plural(cap, k)}`);
  }
  return parts.join(' · ');
}
