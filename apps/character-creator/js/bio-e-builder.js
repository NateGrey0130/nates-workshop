// The wizard's Bio-E step: what a Splicer's constructs are offered, what a
// purchase does to one, and what still stops the step (plan
// sys-03-splicers-code, row 13; Splicers pp.72-77, 143-164).
//
// ES module, pure: no DOM, no fetch, no S. app.js's renderBioE draws what these
// return and its three handlers call them. The rules themselves are
// js/bio-e.js's (row 12): nothing here decides whether an item may be bought or
// what it costs, it only asks.
//
// An ENTRY is one construct as the wizard holds it (js/leveling.js rollBioE):
// { pool, copy, construct, metabolism, ledger: [{ level, rolled, spent,
// banked }], items: [{ slug, count, level }] }. The CATALOG is the
// `bio_e_items` rows catalogs.js boots with.
//
// The Bio-E step spends at a construct's creation, its first ledger row; the
// Advancement step spends each later level's (row 15), one step per item per
// level. The PURCHASE RECORD is the truth, each ledger row's `bought`
// (js/bio-e.js replay), and the items and the ledger's `spent` and `banked` are
// derived from it (withSpending), because a re-roll of the pools (Review's
// Reroll, an attribute moved) rolls the ledger afresh and keeps the record.
//
// Ruling of 2026-12-20, taken on the recommendation: unspent Bio-E banks, so
// nothing here asks for the pool to be spent.

import { allowed, price, countHeld, hasRecord, replay } from './bio-e.js';
import { METABOLISM_BIO_E } from './class-keys.js';

// The constructs that take a metabolism: Host Armor (pp.72-76).
const METABOLISM_CONSTRUCTS = ['host-armor'];

// The metabolisms offered, by name as a player reads them.
export const METABOLISMS = Object.keys(METABOLISM_BIO_E)
  .map((k) => k.charAt(0).toUpperCase() + k.slice(1));

export function takesMetabolism(construct) {
  return METABOLISM_CONSTRUCTS.includes(construct);
}

// `host-armor` as a player reads it: "Host Armor".
export function constructLabel(construct) {
  return String(construct || '').split('-').filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

// The class's pool an entry was rolled from, filtered as rollBioE filters it.
export function poolOf(cls, entry) {
  const pools = Array.isArray(cls?.bio_e_pools)
    ? cls.bio_e_pools.filter((p) => p && typeof p.construct === 'string') : [];
  return pools[entry?.pool] || { construct: entry?.construct };
}

// The level the construct was grown at: its first ledger row's.
function creationLevel(entry) {
  const l = entry?.ledger?.[0]?.level;
  return Number.isInteger(l) ? l : null;
}

const bySlug = (catalog, slug) => (Array.isArray(catalog) ? catalog : []).find((r) => r && r.slug === slug) || null;

/// The entry with its purchase record on its ledger (js/bio-e.js replay). One
// saved before the record existed holds only `items`, each bought at its
// `level`; those become that row's `bought`, `count` times. An entry with a
// record, or with nothing held, comes back as it went in.
export function recorded(entry) {
  const ledger = entry?.ledger || [];
  if (hasRecord(ledger) || !(entry?.items || []).length) return entry;
  const at = new Map();
  for (const h of entry.items) {
    if (!h || typeof h.slug !== 'string') continue;
    const n = Number.isInteger(h.count) && h.count > 0 ? h.count : 1;
    const lvl = Number.isInteger(h.level) ? h.level : creationLevel(entry);
    if (!at.has(lvl)) at.set(lvl, []);
    for (let i = 0; i < n; i++) at.get(lvl).push(h.slug);
  }
  return { ...entry, ledger: ledger.map((r) => (at.has(r.level) ? { ...r, bought: at.get(r.level) } : r)) };
}

// The entry with its items and its ledger's `spent` and `banked` written from
// the purchase record. When the record no longer fits (a re-roll came in
// lower) the ledger is left unspent and bioEFindings says so; nothing is
// dropped behind the player.
export function withSpending(entry, catalog) {
  const e = recorded(entry);
  const r = replay(e?.ledger, catalog, { judge: false });
  return { ...e, items: r.items, ledger: r.ledger };
}

// Rolled, spent and left at the construct's creation.
export function creationTotals(entry, catalog) {
  return levelTotals(entry, catalog, creationLevel(entry));
}

// Rolled, banked from the level before, spent and left at one ledger level.
// `left` is what that level banks; below 0 when the record overspends it.
export function levelTotals(entry, catalog, level) {
  const e = recorded(entry);
  const { spentAt } = replay(e?.ledger, catalog, { judge: false });
  let carried = 0;
  for (const row of e?.ledger || []) {
    const rolled = Number.isInteger(row.rolled) ? row.rolled : 0;
    const spent = spentAt[row.level] || 0;
    if (row.level === level) return { rolled, carried, spent, left: rolled + carried - spent };
    carried = Math.max(0, rolled + carried - spent);
  }
  return { rolled: 0, carried: 0, spent: 0, left: 0 };
}

// The record with one slug added to, or its last purchase taken off, `level`.
function rebought(entry, level, edit) {
  return { ...entry, ledger: (entry.ledger || []).map((r) => (r.level === level
    ? { ...r, bought: edit(Array.isArray(r.bought) ? [...r.bought] : []) } : r)) };
}

// Buy one item for one construct at `level` (its creation unless a later
// ledger level is named: a level-up's spending). { ok: true, entry } with the
// items and ledger replayed from the record, or { ok: false, reason } in
// js/bio-e.js's words. Every rule applies, the one step per item per level and
// no upgrade at creation among them.
export function buyBioE(entry, pool, item, catalog, level = creationLevel(entry)) {
  if (creationLevel(entry) == null) return { ok: false, reason: 'this construct has no Bio-E rolled yet' };
  if (!(entry.ledger || []).some((r) => r.level === level)) {
    return { ok: false, reason: `the construct has no Bio-E at level ${level}` };
  }
  const next = rebought(recorded(entry), level, (b) => [...b, item.slug]);
  const r = replay(next.ledger, catalog, { pool, metabolism: entry.metabolism, judge: true });
  if (!r.ok) return { ok: false, reason: r.reason.replace(/^level \d+: /, '') };
  return { ok: true, entry: { ...next, items: r.items, ledger: r.ledger } };
}

// Give back the last of an item bought at `level` (the construct's creation
// unless named). Refused while another held item requires it, and while a
// later purchase grew out of it.
export function dropBioE(entry, slug, catalog, level = creationLevel(entry)) {
  const e = recorded(entry);
  const row = (e?.ledger || []).find((r) => r.level === level);
  if (!row || !(row.bought || []).includes(slug)) return { ok: false, reason: `${slug} was not bought at level ${level}` };
  const held = e.items || [];
  if (countHeld(held, slug) <= 1) {
    for (const h of held) {
      if (!h || h.slug === slug) continue;
      const other = bySlug(catalog, h.slug);
      let req = other?.requires;
      if (typeof req === 'string') { try { req = JSON.parse(req); } catch { req = null; } }
      if (Array.isArray(req) && req.includes(slug)) {
        return { ok: false, reason: `${other.name || h.slug} needs ${bySlug(catalog, slug)?.name || slug}; give that back first` };
      }
    }
  }
  const next = rebought(e, level, (b) => { b.splice(b.lastIndexOf(slug), 1); return b; });
  // A later purchase that grew out of this one, or now costs what is not
  // there: refused when the record was sound before and is not after. One
  // already unsound (the metabolism moved) is the findings' to name.
  const judged = (l) => replay(l, catalog, { pool: { construct: e.construct }, metabolism: e.metabolism, judge: true });
  const after = judged(next.ledger);
  if (!after.ok && judged(e.ledger).ok) {
    return { ok: false, reason: `giving ${bySlug(catalog, slug)?.name || slug} back leaves ${after.reason}` };
  }
  const r = replay(next.ledger, catalog, { judge: false });
  return { ok: true, entry: { ...next, items: r.items, ledger: r.ledger } };
}

// What the construct is offered at `level` (its creation unless named),
// catalog order: every item its construct and its pool's groups admit, each
// with how many are held, how many were bought at this level, what the next
// one costs and, when it cannot be bought here, why.
export function bioEOffer(entry, pool, catalog, level = creationLevel(entry)) {
  const out = [];
  const e = recorded(entry);
  const here = ((e?.ledger || []).find((r) => r.level === level)?.bought) || [];
  for (const item of Array.isArray(catalog) ? catalog : []) {
    // The construct and group gates alone: an item this construct can never
    // buy is not listed. The metabolism, prerequisite and price refusals are,
    // with their reason, because the player can change those.
    const open = allowed({ ...item, metabolisms: null, requires: null, replaces: null }, pool, null, []);
    if (!open.ok) continue;
    const held = countHeld(e?.items, item.slug);
    const boughtHere = here.filter((s) => s === item.slug).length;
    const p = price(item, held);
    const cost = p.ok ? p.cost : (Number.isInteger(item.cost) ? item.cost : null);
    const tryBuy = buyBioE(e, pool, item, catalog, level);
    out.push({ item, held, boughtHere, cost, why: tryBuy.ok ? '' : tryBuy.reason });
  }
  return out;
}

// What still stops the step, one sentence each: a Host Armor with no
// metabolism, an item its construct may no longer hold (the metabolism moved),
// Bio-E spent past what a level had (a re-roll came in lower), and any other
// rule the purchase record breaks.
export function bioEFindings(entries, cls, catalog) {
  const out = [];
  const list = Array.isArray(entries) ? entries : [];
  const counts = new Map();
  for (const e of list) counts.set(e.construct, (counts.get(e.construct) || 0) + 1);
  for (const raw of list) {
    const e = recorded(raw);
    const name = constructLabel(e.construct) + (counts.get(e.construct) > 1 ? ` ${(e.copy ?? 0) + 1}` : '');
    const before = out.length;
    if (takesMetabolism(e.construct) && !e.metabolism) out.push(`${name}: choose a metabolism.`);
    for (const h of e.items || []) {
      const row = bySlug(catalog, h.slug);
      if (!row) { out.push(`${name}: ${h.slug} is not in the Bio-E catalog.`); continue; }
      const others = (e.items || []).filter((x) => x !== h);
      const gate = allowed({ ...row, replaces: null }, poolOf(cls, e), e.metabolism, others);
      if (!gate.ok) out.push(`${name}: ${gate.reason}.`);
    }
    const first = creationLevel(e);
    for (const row of e.ledger || []) {
      const t = levelTotals(e, catalog, row.level);
      if (t.left >= 0) continue;
      out.push(row.level === first
        ? `${name}: ${t.spent} Bio-E spent of ${t.rolled} rolled.`
        : `${name}: ${t.spent} Bio-E spent at level ${row.level} of ${t.rolled + t.carried} it had.`);
    }
    if (out.length > before) continue;
    const r = replay(e.ledger, catalog, { pool: poolOf(cls, e), metabolism: e.metabolism, judge: true });
    if (!r.ok) out.push(`${name}: ${r.reason}.`);
  }
  return out;
}
