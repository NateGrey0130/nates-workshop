// The book's own Bio-E worked example, on the catalog's own rows (plan
// sys-13-splicers, row 49).
//
// Splicers pp.107-108 builds the Host Armor of Ralph "the Red", "Rush", from
// creation to 8th level and prints every roll, purchase and total. This runs
// that record through js/bio-e.js against the `bio_e_items` rows the repo's
// data scripts write, so it proves the rules and the rows agree with the book.
// The other bio-e checks use synthetic rows on purpose; this one must not.
//
// Every figure typed below is the EXAMPLE's, an input or a printed total. No
// cost comes from anywhere but the rows.
//
// The rules refuse three of Rush's purchases today (KNOWN, below). Each is a
// finding in BOOK-INGEST-AUDIT.md. A refusal of anything else fails here.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { allowed, applyReplaces, countHeld, deriveConstruct, isUpgrade, price, replay, spend, stepAllowed }
  from '../../js/bio-e.js';
import { diceBounds } from '../../js/dice.js';
import { appDir, check, repoRoot, section, wantSection } from '../harness.mjs';

const SECTIONS = ['The book\'s Bio-E worked example (Splicers pp.107-108)'];

const BLADES = 'forearm-blades-or-bone-blade-weapons';
const ROCKETS = 'organic-rockets';
const times = (n, slug) => Array(n).fill(slug);

// One row per level as printed. `rolled` includes the Librarian's +10 at 3rd
// and the Engineer's +40 at 6th. A blade is 10 Bio-E per 2D6 M.D., so two at
// 4D6 are four purchases and taking both to 6D6 is two more.
const RUSH = [
  { level: 1, rolled: 140, spent: 140, banked: 0, bought: ['ambidextrous', 'bio-force-field', 'chameleon-skin',
    ...times(4, BLADES), ...times(4, ROCKETS), 'righting-reflex', 'quick-clotting-blood'] },
  { level: 2, rolled: 20, spent: 0, banked: 20, bought: [] },
  { level: 3, rolled: 20 + 10, spent: 0, banked: 50, bought: [] },
  { level: 4, rolled: 20, spent: 70, banked: 0, bought: ['stealth-field', ...times(2, BLADES)] },
  { level: 5, rolled: 40, spent: 0, banked: 40, bought: [] },
  { level: 6, rolled: 30 + 40, spent: 95, banked: 15,
    bought: ['light-bore-cannon', ...times(8, ROCKETS), 'needle-death-blossom'] },
  { level: 7, rolled: 20, spent: 0, banked: 35, bought: [] },
  { level: 8, rolled: 10, spent: 0, banked: 45, bought: [] },
];

// What each line of the example costs in print: [level, slug, Bio-E].
const PRINTED_COSTS = [
  [1, 'ambidextrous', 15], [1, 'bio-force-field', 35], [1, 'chameleon-skin', 20], [1, BLADES, 40],
  [1, ROCKETS, 20], [1, 'righting-reflex', 5], [1, 'quick-clotting-blood', 5],
  [4, 'stealth-field', 50], [4, BLADES, 20],
  [6, 'light-bore-cannon', 25], [6, ROCKETS, 40], [6, 'needle-death-blossom', 30],
];

// Base M.D.C. by location: what was rolled at creation (p.107) and what the
// finished armor lists at 8th level (p.108).
const LOCATIONS = {
  main_body: [260, 330], head: [80, 115], arms: [90, 125], hands: [30, 40], legs: [110, 145], feet: [50, 62],
};

// The purchases the rules refuse and the book makes. Blades and rockets:
// another copy counts as an upgrade (F246). Ambidextrous: its own page asks for
// Enhanced Neurological Connections, which Rush never buys (the menu's finding
// on Ambidextrous).
const ANOTHER_COPY = /already grown a step|an upgrade at creation/;
const KNOWN = {
  [BLADES]: ANOTHER_COPY,
  [ROCKETS]: ANOTHER_COPY,
  ambidextrous: /needs enhanced-neurological-connections first/,
};

// The rows as a fresh build holds them: the schema, then every data script
// that writes the table, in filename order.
function catalogRows() {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8'));
    const dir = join(appDir, 'db');
    for (const f of readdirSync(dir).filter((n) => n.endsWith('.sql')).sort()) {
      const sql = readFileSync(join(dir, f), 'utf8');
      if (/\b(INTO|UPDATE|FROM)\s+bio_e_items\b/i.test(sql)) db.exec(sql);
    }
    return db.prepare('SELECT * FROM bio_e_items').all().map((r) => ({ ...r }));
  } finally {
    db.close();
  }
}

// Can these dice come up as `n`? Within bounds, and on a multiple when the
// dice are multiplied ("2D6x10+20" gives tens).
function canRoll(dice, n) {
  const b = diceBounds(dice);
  const by = Number(/x(\d+)/.exec(dice)?.[1] || 1);
  return Boolean(b) && n >= b.min && n <= b.max && (n - b.min) % by === 0;
}

// The least and most a location's printed `per_level` adds from creation to
// `level`: "+5 per level from 2nd", "+10 at 7th and 14th".
function grown(text, level) {
  const every = /^\+(\S+) per level from 2nd$/.exec(text);
  const at = /^\+(\d+) at (\d+)th and (\d+)th$/.exec(text);
  if (every) {
    const b = diceBounds(every[1]);
    return b && { min: b.min * (level - 1), max: b.max * (level - 1) };
  }
  if (at) {
    const n = Number(at[1]) * [at[2], at[3]].filter((l) => Number(l) <= level).length;
    return { min: n, max: n };
  }
  return null;
}

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('The book\'s Bio-E worked example (Splicers pp.107-108)');
{
  const catalog = catalogRows();
  const by = new Map(catalog.map((r) => [r.slug, r]));
  const missing = [...new Set(RUSH.flatMap((r) => r.bought))].filter((s) => !by.has(s));
  check('every enhancement Rush buys is a row the data scripts write', missing.length === 0, missing.join(', '));

  // Walk the record once, pricing and judging each purchase as the builder does.
  const POOL = { construct: 'host-armor' };
  const paid = {};
  const refused = [];
  let held = [];
  for (const [i, r] of RUSH.entries()) {
    for (const slug of r.bought.filter((s) => by.has(s))) {
      const item = by.get(slug);
      const p = price(item, countHeld(held, slug));
      paid[`${r.level} ${slug}`] = (paid[`${r.level} ${slug}`] || 0) + (p.ok ? p.cost : 0);
      for (const v of [allowed(item, POOL, 'Photosynthetic', held), p, stepAllowed(held, item, r.level)]) {
        if (!v.ok) refused.push({ slug, why: `level ${r.level}: ${v.reason}` });
      }
      if (i === 0 && isUpgrade(item, held)) refused.push({ slug, why: 'level 1: an upgrade at creation' });
      held = applyReplaces(held, item);
      const h = held.find((x) => x.slug === slug);
      if (h) { h.count += 1; h.level = r.level; } else held.push({ slug, count: 1, level: r.level });
    }
  }
  const costs = PRINTED_COSTS.filter(([level, slug, cost]) => paid[`${level} ${slug}`] !== cost)
    .map(([level, slug, cost]) => `level ${level} ${slug}: rows ${paid[`${level} ${slug}`]}, page ${cost}`);
  check('each line of the example costs what the page prints', costs.length === 0, costs.join('; '));
  const news = refused.filter((x) => !KNOWN[x.slug]?.test(x.why)).map((x) => `${x.slug}, ${x.why}`);
  check('the rules refuse nothing Rush buys beyond the refusals already on the menu', news.length === 0, news.join('; '));
  for (const slug of Object.keys(KNOWN).filter((s) => !refused.some((x) => x.slug === s))) {
    console.log(`  (${slug} is no longer refused: take it out of KNOWN in checks/bio-e-worked-example.mjs)`);
  }

  // replay prices the whole record level by level and says what is left held.
  const built = replay(RUSH.map(({ level, rolled, bought }) => ({ level, rolled, bought })), catalog, { judge: false });
  check('level 1 spends the whole 140 Bio-E pool', built.spentAt[1] === 140, JSON.stringify(built.spentAt));

  // Each level's spending against the ledger. `upgrade` is left off: the
  // refusal it carries is judged above, and this is the arithmetic.
  let ledger = RUSH.map(({ level, rolled }) => ({ level, rolled, spent: null, banked: null }));
  const refusals = [];
  for (const r of RUSH.filter((x) => built.spentAt[x.level])) {
    const s = spend(ledger, r.level, built.spentAt[r.level]);
    if (s.ok) ledger = s.ledger; else refusals.push(s.reason);
  }
  check('no level spends more than it rolled and banked', refusals.length === 0, refusals.join('; '));
  const off = RUSH.filter((r, i) => (ledger[i].spent || 0) !== r.spent || ledger[i].banked !== r.banked)
    .map((r) => { const l = ledger.find((x) => x.level === r.level);
      return `level ${r.level}: spent ${l.spent || 0}, banked ${l.banked}; page ${r.spent}, ${r.banked}`; });
  check('every level spends and banks what the page prints', off.length === 0, off.join('; '));
  const total = ledger.reduce((n, r) => n + (r.spent || 0), 0);
  check('Total Bio-E Spent is the printed 305', total === 305, total);
  check('Bio-E Remaining is the printed 45', ledger.at(-1).banked === 45, ledger.at(-1).banked);

  // The finished armor.
  const count = (slug) => countHeld(built.items, slug);
  check('the finished Rush has 12 rockets, two 6D6 blades and a Stealth Field in place of Chameleon Skin',
    count(ROCKETS) === 12 && count(BLADES) === 6 && count('stealth-field') === 1 && count('chameleon-skin') === 0,
    JSON.stringify(built.items));

  // The app keeps dice, not what they came up. So the printed creation roll
  // must be one the base dice can give, nothing Rush bought may move a
  // location, and the per-level growth must reach the 8th-level figure.
  const stats = deriveConstruct({ construct: 'host-armor', metabolism: 'Photosynthetic', items: built.items }, catalog);
  check('deriveConstruct knows every item Rush holds', stats.unknown.length === 0, stats.unknown.join(', '));
  const wrong = [];
  for (const [key, [first, eighth]] of Object.entries(LOCATIONS)) {
    const l = stats.locations.find((x) => x.key === key);
    if (!l) { wrong.push(`${key}: no such location`); continue; }
    if (!canRoll(l.base, first)) wrong.push(`${key}: ${l.base} cannot roll ${first}`);
    if (l.dice.length) wrong.push(`${key}: an item adds ${l.dice.join(' ')}`);
    const g = grown(l.per_level, 8);
    if (!g) { wrong.push(`${key}: cannot read "${l.per_level}"`); continue; }
    const at8 = [first + l.add + g.min, first + l.add + g.max];
    if (eighth < at8[0] || eighth > at8[1]) wrong.push(`${key}: ${at8.join(' to ')} at 8th, page ${eighth}`);
  }
  check('each location starts at its printed roll and reaches its printed M.D.C. at 8th level',
    wrong.length === 0, wrong.join('; '));
  check('his P.S. 30 and 80 mph are the base dice with nothing added',
    canRoll(stats.ps.base, 30) && !stats.ps.add && !stats.ps.dice.length
      && stats.speed.base === '60+1D6x10' && !stats.speed.add && !stats.speed.dice.length,
    JSON.stringify([stats.ps, stats.speed]));
}
}
