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
// The wizard spends at a construct's creation, its first ledger row; what the
// levels after it roll banks, and spending that is the level-up's (row 15).
// The items are the truth and the ledger's `spent` and `banked` are derived
// from them (withSpending), because a re-roll of the pools (Review's Reroll,
// an attribute moved) rolls the ledger afresh and keeps the items.
//
// Ruling of 2026-12-20, taken on the recommendation: unspent Bio-E banks, so
// nothing here asks for the pool to be spent.

import { allowed, price, spend, countHeld, isUpgrade, stepAllowed, applyReplaces } from './bio-e.js';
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

// What the items bought at creation cost, first purchase each (a further step
// is an upgrade, which creation may not buy, js/bio-e.js spend).
function spentAtCreation(entry, catalog) {
  const at = creationLevel(entry);
  let total = 0;
  for (const h of entry?.items || []) {
    if (!h || h.level !== at) continue;
    const row = bySlug(catalog, h.slug);
    if (row && Number.isInteger(row.cost)) total += row.cost;
  }
  return total;
}

// The ledger with no Bio-E spent anywhere.
function cleared(entry) {
  return (entry?.ledger || []).map((r) => ({ ...r, spent: null, banked: null }));
}

// The entry with its ledger's `spent` and `banked` written from its items.
// When the items no longer fit (a re-roll came in lower) the ledger is left
// unspent and bioEFindings says so; nothing is dropped behind the player.
export function withSpending(entry, catalog) {
  const at = creationLevel(entry);
  const ledger = cleared(entry);
  if (at == null) return { ...entry, ledger };
  const r = spend(ledger, at, spentAtCreation(entry, catalog));
  return { ...entry, ledger: r.ok ? r.ledger : ledger };
}

// Rolled, spent and left at the construct's creation.
export function creationTotals(entry, catalog) {
  const first = entry?.ledger?.[0];
  const rolled = Number.isInteger(first?.rolled) ? first.rolled : 0;
  const spent = spentAtCreation(entry, catalog);
  return { rolled, spent, left: rolled - spent };
}

// Buy one item for one construct at its creation. { ok: true, entry } with the
// entry's ledger re-spent, or { ok: false, reason } in js/bio-e.js's words.
export function buyBioE(entry, pool, item, catalog) {
  const at = creationLevel(entry);
  if (at == null) return { ok: false, reason: 'this construct has no Bio-E rolled yet' };
  const held = entry.items || [];
  const gate = allowed(item, pool, entry.metabolism, held);
  if (!gate.ok) return gate;
  const p = price(item, countHeld(held, item.slug));
  if (!p.ok) return p;
  const step = stepAllowed(held, item, at);
  if (!step.ok) return step;
  const base = withSpending(entry, catalog);
  const s = spend(base.ledger, at, p.cost, { upgrade: isUpgrade(item, held) });
  if (!s.ok) return s;
  const items = applyReplaces(held, item);
  const i = items.findIndex((h) => h.slug === item.slug);
  if (i >= 0) items[i] = { ...items[i], count: (items[i].count ?? 1) + 1, level: at };
  else items.push({ slug: item.slug, count: 1, level: at });
  return { ok: true, entry: { ...entry, items, ledger: s.ledger } };
}

// Give back an item bought at creation. Refused while another held item
// requires it.
export function dropBioE(entry, slug, catalog) {
  const held = entry?.items || [];
  if (!held.some((h) => h && h.slug === slug)) return { ok: false, reason: `${slug} is not held` };
  for (const h of held) {
    if (!h || h.slug === slug) continue;
    const row = bySlug(catalog, h.slug);
    let req = row?.requires;
    if (typeof req === 'string') { try { req = JSON.parse(req); } catch { req = null; } }
    if (Array.isArray(req) && req.includes(slug)) {
      return { ok: false, reason: `${row.name || h.slug} needs ${bySlug(catalog, slug)?.name || slug}; give that back first` };
    }
  }
  const items = held.filter((h) => h && h.slug !== slug);
  return { ok: true, entry: withSpending({ ...entry, items }, catalog) };
}

// What the construct is offered, catalog order: every item its construct and
// its pool's groups admit, each with whether it is held, what it costs and,
// when it cannot be bought now, why.
export function bioEOffer(entry, pool, catalog) {
  const out = [];
  for (const item of Array.isArray(catalog) ? catalog : []) {
    // The construct and group gates alone: an item this construct can never
    // buy is not listed. The metabolism, prerequisite and price refusals are,
    // with their reason, because the player can change those.
    const open = allowed({ ...item, metabolisms: null, requires: null, replaces: null }, pool, null, []);
    if (!open.ok) continue;
    const held = countHeld(entry?.items, item.slug);
    const cost = Number.isInteger(item.cost) ? item.cost : null;
    const tryBuy = held ? null : buyBioE(entry, pool, item, catalog);
    out.push({ item, held, cost, why: held ? '' : (tryBuy.ok ? '' : tryBuy.reason) });
  }
  return out;
}

// What still stops the step, one sentence each: a Host Armor with no
// metabolism, an item its construct may no longer hold (the metabolism moved),
// and Bio-E spent past what was rolled (a re-roll came in lower).
export function bioEFindings(entries, cls, catalog) {
  const out = [];
  const list = Array.isArray(entries) ? entries : [];
  const counts = new Map();
  for (const e of list) counts.set(e.construct, (counts.get(e.construct) || 0) + 1);
  for (const e of list) {
    const name = constructLabel(e.construct) + (counts.get(e.construct) > 1 ? ` ${(e.copy ?? 0) + 1}` : '');
    if (takesMetabolism(e.construct) && !e.metabolism) out.push(`${name}: choose a metabolism.`);
    for (const h of e.items || []) {
      const row = bySlug(catalog, h.slug);
      if (!row) { out.push(`${name}: ${h.slug} is not in the Bio-E catalog.`); continue; }
      const others = (e.items || []).filter((x) => x !== h);
      const gate = allowed({ ...row, replaces: null }, poolOf(cls, e), e.metabolism, others);
      if (!gate.ok) out.push(`${name}: ${gate.reason}.`);
    }
    const t = creationTotals(e, catalog);
    if (t.left < 0) out.push(`${name}: ${t.spent} Bio-E spent of ${t.rolled} rolled.`);
  }
  return out;
}
