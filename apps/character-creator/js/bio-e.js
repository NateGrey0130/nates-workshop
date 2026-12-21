// Spending Bio-E on a Splicer's constructs (Splicers pp.77, 143-164).
//
// ES module, pure: no DOM, no fetch, no D1. The wizard's builder, the create
// validator and the level-up ledger all decide with these four, so the rules
// live once (plan sys-03-splicers-code, row 12).
//
// An ITEM is a `bio_e_items` row (migration 101): { slug, grp, cost,
// step_cost, cap, constructs, metabolisms, requires, replaces }. Its three
// JSON columns may come as the stored text or already parsed.
//
// HELD is a construct's `items` in `characters.bio_e` (migration 102):
// [{ slug, count, level }], `level` the level of its latest purchase.
//
// A LEDGER is that construct's `ledger`: [{ level, rolled, spent, banked,
// bought }], one row per level, lowest first (js/leveling.js rollBioE). The
// first row's level is the construct's creation. `bought` is the purchase
// record (replay, below), absent on a construct saved before it existed.
//
// Every function returns a new value and touches nothing it was given. A
// refusal is { ok: false, reason } with the reason in words a player reads.

// A JSON column as stored (text) or already parsed; null when unset or bad.
function parsed(v) {
  if (v == null || v === '') return null;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return null; }
}

const lower = (s) => String(s).trim().toLowerCase();

// The held entry for a slug, or null.
function heldOf(held, slug) {
  return (Array.isArray(held) ? held : []).find((h) => h && h.slug === slug && (h.count ?? 1) >= 1) || null;
}

// How many of an item are held (0 when none).
export function countHeld(held, slug) {
  const h = heldOf(held, slug);
  return h ? (Number.isInteger(h.count) ? h.count : 1) : 0;
}

// May this construct buy this item at all?
//
// `construct` is the construct's slug (`host-armor`) or its pool from the
// class's `bio_e_pools` ({ construct, groups }); a pool's `groups`, when it
// states them, are the only item groups that construct may buy from.
// `metabolism` is the construct's (any case), null when none was chosen.
// `held` is what it already has: every slug in the item's `requires` must be
// there, and a chain step must find the item it `replaces`.
export function allowed(item, construct, metabolism, held) {
  if (!item || typeof item.slug !== 'string') return { ok: false, reason: 'not a Bio-E item' };
  const pool = construct && typeof construct === 'object' ? construct : { construct };
  const who = pool.construct;
  const constructs = parsed(item.constructs);
  if (Array.isArray(constructs) && !constructs.includes(who)) {
    return { ok: false, reason: `${item.name || item.slug} is not offered to a ${who}` };
  }
  if (Array.isArray(pool.groups) && pool.groups.length && !pool.groups.includes(item.grp)) {
    return { ok: false, reason: `a ${who} buys no ${item.grp} features` };
  }
  const gate = parsed(item.metabolisms);
  if (gate && typeof gate === 'object') {
    const m = metabolism == null || metabolism === '' ? null : lower(metabolism);
    if (Array.isArray(gate.only) && !(m && gate.only.map(lower).includes(m))) {
      return { ok: false, reason: `${item.name || item.slug} needs a ${gate.only.join(' or ')} metabolism` };
    }
    if (Array.isArray(gate.except) && m && gate.except.map(lower).includes(m)) {
      return { ok: false, reason: `${item.name || item.slug} is not open to a ${metabolism} metabolism` };
    }
  }
  const requires = parsed(item.requires);
  for (const slug of Array.isArray(requires) ? requires : []) {
    if (!heldOf(held, slug)) return { ok: false, reason: `${item.name || item.slug} needs ${slug} first` };
  }
  if (item.replaces && !heldOf(held, item.replaces)) {
    return { ok: false, reason: `${item.name || item.slug} grows out of ${item.replaces}, which is not held` };
  }
  return { ok: true };
}

// What the next purchase of an item costs, `countHeld` of it already held:
// `cost` for the first, `step_cost` for each one after. An item with no
// `step_cost` is bought once; `cap` is the most that may be held.
export function price(item, held = 0) {
  const n = Number.isInteger(held) && held > 0 ? held : 0;
  if (!item || !Number.isInteger(item.cost)) return { ok: false, reason: 'the item states no cost' };
  if (Number.isInteger(item.cap) && n + 1 > item.cap) {
    return { ok: false, reason: `${item.name || item.slug} is at its most (${item.cap})` };
  }
  if (n === 0) return { ok: true, cost: item.cost };
  if (!Number.isInteger(item.step_cost)) {
    return { ok: false, reason: `${item.name || item.slug} is bought once` };
  }
  return { ok: true, cost: item.step_cost };
}

// Is buying this item an UPGRADE: a further step of one already held, or a
// chain step that grows out of another?
export function isUpgrade(item, held) {
  return Boolean(item?.replaces) || countHeld(held, item?.slug) > 0;
}

// The construct's items once a chain step is bought: the item it `replaces`
// is consumed (one of it; the entry goes at none). The bought item itself is
// the caller's to add. Not a chain step: `held` as it was, copied.
export function applyReplaces(held, item) {
  const list = (Array.isArray(held) ? held : []).map((h) => ({ ...h }));
  if (!item?.replaces) return list;
  const i = list.findIndex((h) => h && h.slug === item.replaces && (h.count ?? 1) >= 1);
  if (i < 0) return list;
  const left = (Number.isInteger(list[i].count) ? list[i].count : 1) - 1;
  if (left > 0) list[i].count = left; else list.splice(i, 1);
  return list;
}

// One chain step per item per level: an upgrade is refused when the item it
// steps (itself, or the one it replaces) was bought or stepped at `level`.
export function stepAllowed(held, item, level) {
  if (!isUpgrade(item, held)) return { ok: true };
  for (const slug of [item.slug, item.replaces].filter(Boolean)) {
    const h = heldOf(held, slug);
    if (h && h.level === level) {
      return { ok: false, reason: `${slug} has already grown a step at level ${level}` };
    }
  }
  return { ok: true };
}

// Spend `cost` Bio-E from the construct's ledger at `level` (p.77).
//
// What a level may spend is its own `rolled` plus what the level before it
// banked; what it does not spend banks to the next. So a spend refuses past
// that sum, and refuses when it would leave a LATER level short of what that
// level already spent. `upgrade: true` marks a further step or a chain step,
// which the construct's creation level (its first ledger row) may not buy.
// Every row's `banked` is written; a `spent` stays null on a level nothing was
// spent at.
export function spend(ledger, level, cost, { upgrade = false } = {}) {
  const rows = (Array.isArray(ledger) ? ledger : []).map((r) => ({ ...r }));
  if (!Number.isInteger(cost) || cost < 0) return { ok: false, reason: `${cost} is not a Bio-E cost` };
  const at = rows.findIndex((r) => r.level === level);
  if (at < 0) return { ok: false, reason: `the construct has no Bio-E at level ${level}` };
  if (upgrade && at === 0) return { ok: false, reason: 'nothing is upgraded at creation' };
  let banked = 0;
  for (const [i, r] of rows.entries()) {
    const available = (Number.isInteger(r.rolled) ? r.rolled : 0) + banked;
    const before = Number.isInteger(r.spent) ? r.spent : 0;
    const spent = i === at ? before + cost : before;
    if (spent > available) {
      return { ok: false, reason: i === at
        ? `level ${level} has ${available - before} Bio-E left; this costs ${cost}`
        : `level ${r.level} already spent Bio-E that level ${level} would bank` };
    }
    if (i === at) r.spent = spent;
    banked = available - spent;
    r.banked = banked;
  }
  return { ok: true, ledger: rows };
}

// Every row's `banked` written from its `rolled` and `spent`, nothing spent:
// what a level does not spend banks to the next (p.77). A row past what it
// could spend banks none. A new ledger; `spent` is kept as it was, null too.
export function bank(ledger) {
  let banked = 0;
  return (Array.isArray(ledger) ? ledger : []).map((r) => {
    const available = (Number.isInteger(r?.rolled) ? r.rolled : 0) + banked;
    banked = Math.max(0, available - (Number.isInteger(r?.spent) ? r.spent : 0));
    return { ...r, banked };
  });
}

// ─── The purchase record (plan sys-03-splicers-code, row 15) ───
//
// A level-up spends that level's Bio-E, so what was bought WHEN is part of the
// character: an item's `level` keeps only its latest purchase, and a chain step
// consumes the item it grew from. So each ledger row may carry `bought`, the
// slugs bought at that level in the order they were bought, and the items and
// every row's `spent` are derived from it by replaying it through the four
// rules above.

// Does this ledger carry a purchase record? A construct saved before row 15
// holds only `items`, every one bought at its creation.
export function hasRecord(ledger) {
  return (Array.isArray(ledger) ? ledger : []).some((r) => Array.isArray(r?.bought));
}

// Replay a ledger's `bought`, lowest level first: the items it leaves held and
// the ledger spent and banked. `catalog` is the `bio_e_items` rows (any that
// hold the slugs bought). `judge: true` applies every rule, `allowed` against
// `pool` and `metabolism` and the one step per item per level included;
// `judge: false` only prices and spends, for a ledger whose rules are judged
// elsewhere (the wizard's findings).
//
// Every purchase is walked whatever goes wrong, so `items` and `spentAt` (the
// cost bought at each level) always describe the whole record. `reason` is the
// first refusal, prefixed with its level after the first row; `ok` is that
// there was none. A ledger that refuses comes back unspent.
export function replay(ledger, catalog, { pool = null, metabolism = null, judge = true } = {}) {
  const rows = (Array.isArray(ledger) ? ledger : []).map((r) => ({ ...r, spent: null, banked: null }));
  const bySlug = new Map((Array.isArray(catalog) ? catalog : []).filter((r) => r && r.slug).map((r) => [r.slug, r]));
  let spentRows = rows;
  let held = [];
  let reason = null;
  const spentAt = {};
  for (const [i, r] of rows.entries()) {
    for (const slug of Array.isArray(r.bought) ? r.bought : []) {
      const item = bySlug.get(slug);
      const fail = (why) => {
        if (!reason) reason = i === 0 ? why : `level ${r.level}: ${why}`;
      };
      let cost = 0;
      if (!item) {
        if (judge) fail(`${slug} is not in the Bio-E catalog`);
      } else {
        const gate = judge ? allowed(item, pool, metabolism, held) : { ok: true };
        if (!gate.ok) fail(gate.reason);
        const p = price(item, countHeld(held, slug));
        if (p.ok) cost = p.cost; else if (judge) fail(p.reason);
        const step = judge ? stepAllowed(held, item, r.level) : { ok: true };
        if (!step.ok) fail(step.reason);
        if (!reason) {
          const s = spend(spentRows, r.level, cost, { upgrade: isUpgrade(item, held) });
          if (s.ok) spentRows = s.ledger; else fail(s.reason);
        }
        held = applyReplaces(held, item);
      }
      spentAt[r.level] = (spentAt[r.level] || 0) + cost;
      const h = held.findIndex((x) => x.slug === slug);
      if (h >= 0) held[h] = { ...held[h], count: (held[h].count ?? 1) + 1, level: r.level };
      else held.push({ slug, count: 1, level: r.level });
    }
  }
  return { ok: !reason, reason, items: held, spentAt, ledger: bank(reason ? rows : spentRows) };
}

// ─── A construct's statistics after its purchases (row 16) ───
//
// Host Armor's base statistics as printed, Splicers pp.70-72 ("Basic
// Statistics for All Host Armors"). Ruling of 2026-12-20, taken on the
// recommendation: constants here, read off the page; not taken, a constructs
// table. Dice stay dice: the book has the player roll them, and nothing stores
// what they came up, so a stat is its printed dice plus what Bio-E added.
// Every other construct's base is printed with its O.C.C. or item, so it has
// none here and shows only what its purchases add.
export const CONSTRUCT_BASE = {
  'host-armor': {
    page: '70-72',
    locations: [
      { key: 'main_body', label: 'Main body', dice: '4D6x10+60', per_level: '+2D8+8 per level from 2nd' },
      { key: 'head', label: 'Head', dice: '2D6x10+20', per_level: '+5 per level from 2nd' },
      { key: 'arms', label: 'Arms (2)', dice: '2D6x10+10', per_level: '+5 per level from 2nd' },
      { key: 'hands', label: 'Hands (2)', dice: '1D6x10+10', per_level: '+10 at 7th and 14th' },
      { key: 'legs', label: 'Legs (2)', dice: '3D6x10+10', per_level: '+5 per level from 2nd' },
      { key: 'feet', label: 'Feet (2)', dice: '1D8x10+10', per_level: '+12 at 7th and 14th' },
    ],
    // Running, in mph: "60 mph + 1D6x10 mph".
    speed: '60+1D6x10',
    // "4D6+10 - Splicer P.S. is equal to Robotic Strength."
    ps: '4D6+10',
    // The instinct-driven reflexes: +1 to strike, parry and dodge.
    combat: { strike: 1, parry: 1, dodge: 1 },
  },
};

// A location as an `effects.mdc_by_location` key may spell it: "Main Body",
// "main_body", "arm". Plural for the paired ones, as the book prints them.
const PAIRED = { arm: 'arms', leg: 'legs', hand: 'hands', foot: 'feet' };
function locationKey(k) {
  const key = String(k).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return PAIRED[key] || key;
}

// One stat: its printed base (dice text or null), the flat Bio-E added, and
// any dice an effect adds that cannot be summed.
const stat = (base = null) => ({ base, add: 0, dice: [] });
function addTo(s, v, times) {
  if (typeof v === 'number' && Number.isFinite(v)) s.add += v * times;
  else if (typeof v === 'string' && v.trim()) for (let i = 0; i < times; i += 1) s.dice.push(v.trim());
}

// A construct's statistics: its base (CONSTRUCT_BASE) plus the `effects` of
// every item it holds, each counted once per step held. `construct` is one
// entry of `characters.bio_e` ({ construct, metabolism, items }); `catalog` is
// the `bio_e_items` rows (any that hold its slugs).
//
// An item's `effects` is the class `bonuses` shape plus `mdc_by_location`
// (migration 101): `mdc_by_location` adds to a location, `attributes.PS` to
// the construct's P.S. (on the Robot table, p.72), `attributes.Spd` to its
// running speed in mph, and every other bonus is summed by group.
//
// Returns { construct, metabolism, page, items: [{ slug, name, count, damage }],
// unknown: [slugs not in the catalog], locations: [{ key, label, per_level,
// ...stat }], speed: stat, ps: stat, bonuses: { group: { key: stat } } }, where
// a stat is { base, add, dice }. A stat with nothing in it is null.
export function deriveConstruct(construct, catalog) {
  const who = construct?.construct ?? null;
  const base = CONSTRUCT_BASE[who] || null;
  const bySlug = new Map((Array.isArray(catalog) ? catalog : []).filter((r) => r && r.slug).map((r) => [r.slug, r]));
  const locations = (base?.locations || []).map((l) => ({ key: l.key, label: l.label, per_level: l.per_level, ...stat(l.dice) }));
  const speed = stat(base?.speed ?? null);
  const ps = stat(base?.ps ?? null);
  const bonuses = {};
  const bonus = (group, key) => {
    bonuses[group] = bonuses[group] || {};
    return (bonuses[group][key] = bonuses[group][key] || stat());
  };
  for (const [k, v] of Object.entries(base?.combat || {})) bonus('combat', k).add += v;

  const items = [];
  const unknown = [];
  for (const h of Array.isArray(construct?.items) ? construct.items : []) {
    if (!h || typeof h.slug !== 'string') continue;
    const times = Number.isInteger(h.count) && h.count >= 1 ? h.count : 1;
    const row = bySlug.get(h.slug);
    if (!row) { unknown.push(h.slug); continue; }
    items.push({ slug: h.slug, name: row.name || h.slug, count: times, damage: row.damage || null });
    const fx = parsed(row.effects);
    if (!fx || typeof fx !== 'object') continue;
    for (const [k, v] of Object.entries(fx.mdc_by_location || {})) {
      const key = locationKey(k);
      let loc = locations.find((l) => l.key === key);
      if (!loc) {
        loc = { key, label: String(k).trim(), per_level: null, ...stat() };
        locations.push(loc);
      }
      addTo(loc, v, times);
    }
    for (const group of ['attributes', 'combat', 'saves', 'pools']) {
      for (const [k, v] of Object.entries(fx[group] || {})) {
        if (group === 'saves' && k === 'other') continue;
        const target = group === 'attributes' && k === 'PS' ? ps
          : group === 'attributes' && k === 'Spd' ? speed : bonus(group, k);
        addTo(target, v, times);
      }
    }
  }
  const some = (s) => (s.base || s.add || s.dice.length ? s : null);
  for (const g of Object.keys(bonuses)) {
    for (const k of Object.keys(bonuses[g])) if (!some(bonuses[g][k])) delete bonuses[g][k];
    if (!Object.keys(bonuses[g]).length) delete bonuses[g];
  }
  return {
    construct: who,
    metabolism: construct?.metabolism ?? null,
    page: base?.page ?? null,
    items,
    unknown,
    locations: locations.filter(some),
    speed: some(speed),
    ps: some(ps),
    bonuses,
  };
}

// A stat as a player reads it: "4D6x10+60 +30 +1D6x10", "+2", or null.
export function statText(s) {
  if (!s) return null;
  const parts = [];
  if (s.base) parts.push(s.base);
  if (s.add) parts.push((s.add > 0 ? '+' : '') + s.add);
  for (const d of s.dice || []) parts.push(/^[+-]/.test(d) ? d : '+' + d);
  return parts.length ? parts.join(' ') : null;
}
