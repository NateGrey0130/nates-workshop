// Finding and merging duplicate catalog rows.
//
// The importers dedupe on an EXACT name, which is the right default and misses
// a whole class of real duplicate. A single skill chapter produced ten pairs the
// exact match could not see, because the book and the hand-seeded catalog use
// different conventions for the same skill:
//
//   Skin and Prepare Animal Hides  /  Skin & Prepare Animal Hides
//   Lore — Demons and Monsters     /  Lore: Demons & Monsters
//   Mathematics — Basic            /  Basic Math
//   Tracking                       /  Tracking (people)
//
// So: normalise hard, suggest pairs, and let a human confirm each one. Nothing
// here merges anything on its own.
//
// REFERENCES DIFFER BY CATALOG, and that is the part worth reading carefully.
// Skills, spells and psionic powers are referenced BY NAME inside characters'
// JSON columns. Gear is referenced BY SLUG, through character_items.gear_slug -
// it was by id until migration 046, and the id is what made a gear merge a
// straight integer repoint. Merging therefore rewrites JSON for the first three
// and repoints a text key for the last.

import { CATALOGS, getCatalog } from '../../../../apps/character-creator/js/catalog-fields.js';
import { json } from './auth.js';
import { safeParse } from './character-json.js';
import { keysOf, redirectStatements, collapseStatement } from './catalog-redirects.js';

// Internal since resolveCatalog() moved into this file - the two endpoints that
// used to import it now call that instead.
const MERGE_REFS = {
  skills: { kind: 'json', column: 'skills' },
  spells: { kind: 'json', column: 'powers', type: 'spell' },
  psionics: { kind: 'json', column: 'powers', type: 'psionic' },
  // `key` is the column on the CATALOG row whose value the reference stores.
  // For gear that is the slug; before migration 046 the reference stored the
  // id and this branch could bind keepId/removeId directly.
  //
  // EVERY TABLE THAT REFERENCES gear(slug), not only the sheet. The party stash
  // (`campaign_items.gear_slug`, db/schema.sql) references it too, with no ON
  // DELETE clause, and D1 enforces foreign keys: while this listed only
  // character_items, one stash row on the losing slug - held or soft-removed,
  // since a removed row still holds the reference - made the DELETE below fail
  // and the whole merge come back as a 500 with nothing moved.
  //
  // `snapshots` is the reference no foreign key guards: an NPC library entry's
  // sheet is JSON, and its `items` carry gear slugs. A merge that skipped it
  // succeeded and left an entry that could never be pulled or transferred again.
  gear: {
    kind: 'fk', key: 'slug',
    tables: [
      { table: 'character_items', column: 'gear_slug' },
      { table: 'campaign_items', column: 'gear_slug' },
    ],
    snapshots: { table: 'npc_library', column: 'sheet', list: 'items', field: 'gear_slug' },
  },
};

// The tables holding one GAME's own numbers for a catalog row, keyed on the
// row's name and the game (db/schema.sql). Both reference the catalog name with
// ON DELETE CASCADE, so a merge that does not name them deletes the losing
// row's numbers without a word. Spells and gear have no such table.
const PER_GAME = {
  skills: { table: 'skill_system_bases', column: 'skill_name' },
  psionics: { table: 'psionic_system_costs', column: 'power_name' },
};

// ─── name normalisation ───

// Everything that differs between two spellings of the same skill and carries
// no meaning: separators, ampersands, and trailing qualifiers like "(people)".
//
// A DOTTED ACRONYM COLLAPSES TO ONE TOKEN - `A.T.V.` to `atv`, `M.D.C.` to
// `mdc` - and that line is doing real work rather than tidying. Without it the
// separator strip below turns `A.T.V.` into the three tokens `a t v`, which can
// never match the single token `atv`, so the acronym that makes two names
// obviously the same machine becomes the thing that stops them scoring.
// Measured on production 2026-09-09 by calling `similarity` directly:
// `Big Boss ATV` / `The Big Boss A.T.V.` scored 0.500 and
// `Mountaineer ATV` / `The Mountaineer A.T.V.` scored 0.333, both under the 0.7
// threshold, so `findDuplicates` reported neither - and both are the same
// machine imported twice. `BOOK-INGEST-AUDIT.md` F44.
//
// TWO OR MORE letters, so a name ending in an initial (`A.`) or an ordinary
// abbreviation (`St. John`) is untouched; only a run reads as an acronym.
export function normaliseName(name) {
  return String(name ?? '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')          // drop "(people)", "(self)", "(general)"
    .replace(/&/g, ' and ')
    .replace(/\b(?:[a-z]\.){2,}/g, (m) => m.replace(/\./g, ''))  // A.T.V. -> atv
    .replace(/[—–:_/,.]/g, ' ')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// The bracketed qualifiers normaliseName throws away, normalised the same way.
// Two rows whose names differ ONLY inside their brackets are distinguished BY
// those brackets - "Gambling (Standard)" and "Gambling (Dirty Tricks)" are two
// skills on one RUE page at 30% and 20%. INGESTION-AUDIT F27.
export function qualifiers(name) {
  return [...String(name ?? '').matchAll(/\(([^)]*)\)/g)]
    .map((m) => m[1].toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim())
    .filter(Boolean);
}

// True when both names carry a qualifier and the sets differ. One name having
// none is the opposite case - "Law" against "Law (General)" is the bare form
// beside the qualified one, which is what a real duplicate of this shape looks
// like - so that stays confident.
export function qualifiersDisagree(nameA, nameB) {
  const a = qualifiers(nameA), b = qualifiers(nameB);
  if (!a.length || !b.length) return false;
  return a.join('|') !== b.join('|');
}

const STOPWORDS = new Set(['and', 'of', 'the', 'a', 'an']);

function tokens(name) {
  return normaliseName(name).split(' ').filter((t) => t && !STOPWORDS.has(t));
}

// "math" and "mathematics" are the same word for our purposes; "basic" and
// "basics" likewise. Prefix matching from 4 characters catches those without
// collapsing genuinely different short words.
function tokenPairs(a, b) {
  return a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a)));
}

// One pair, one identity. The detector walks rows in id order, so which of a
// pair arrives as `a` depends on insertion order and differs between production
// and a rebuilt database — a dismissal keyed the way it happened to be shown
// would silently stop matching. Sorting is what makes the stored UNIQUE
// constraint mean "this pair", and it is why the columns are written sorted
// rather than sorted on read: a row a human can query has to be canonical too.
//
// Case-folded to agree with the columns' own COLLATE NOCASE.
// BOOK-INGEST-AUDIT F33.
export function pairKey(keyA, keyB) {
  const [x, y] = [String(keyA ?? '').toLowerCase(), String(keyB ?? '').toLowerCase()].sort();
  // A NUL SEPARATOR, written as an ESCAPE rather than a literal byte. NUL
  // cannot occur in a catalog name, which is why it is the separator - no name
  // can contain one and be mistaken for a pair.
  //
  // It was a raw 0x00 in the source until 2026-09-09, and that made this whole
  // FILE read as binary: `grep` skipped it with "binary file matches", and
  // `git diff` rendered every change to it as `Bin 24839 -> 25820 bytes` - so
  // the F44 normaliser change shipped with a diff no reviewer could read.
  // `\u0000` is the same string at runtime, byte for byte, and leaves the file
  // as text. `BOOK-INGEST-AUDIT.md` F44 named it; F48 changed it.
  return `${x}\u0000${y}`;
}

// Write the NO. There is deliberately no counterpart for YES: a confirmed
// duplicate goes through `mergeRows`, which deletes the losing row, so the pair
// cannot be suggested again and a row recording the merge would be a second
// copy of something the catalog already says.
export async function dismissPair(env, catalogKey, keyA, keyB, note, email) {
  const cat = CATALOGS[catalogKey];
  if (!cat) return { error: 'Unknown catalog', status: 400 };
  const a = String(keyA ?? '').trim(), b = String(keyB ?? '').trim();
  if (!a || !b) return { error: 'Both keys are required', status: 400 };
  if (a.toLowerCase() === b.toLowerCase()) {
    return { error: 'A row is not a pair with itself', status: 400 };
  }

  // Sorted on the way IN, so the stored row is canonical and the UNIQUE
  // constraint does the de-duplicating rather than the reader.
  const [lo, hi] = [a, b].sort((x, y) => (x.toLowerCase() < y.toLowerCase() ? -1 : 1));
  await env.DB.prepare(
    `INSERT OR IGNORE INTO catalog_pair_dismissals (catalog, key_a, key_b, note, dismissed_by)
     VALUES (?, ?, ?, ?, ?)`
  ).bind(catalogKey, lo, hi, note ? String(note).slice(0, 500) : null, email).run();
  return { ok: true, catalog: catalogKey, key_a: lo, key_b: hi };
}

// Undo one. A dismissal is a judgement and judgements are revisable — without
// this the only way back is the database, and a one-way button is one nobody
// presses.
export async function restorePair(env, catalogKey, keyA, keyB) {
  if (!CATALOGS[catalogKey]) return { error: 'Unknown catalog', status: 400 };
  const [lo, hi] = [String(keyA ?? '').trim(), String(keyB ?? '').trim()]
    .sort((x, y) => (x.toLowerCase() < y.toLowerCase() ? -1 : 1));
  const res = await env.DB.prepare(
    'DELETE FROM catalog_pair_dismissals WHERE catalog = ? AND key_a = ? AND key_b = ?'
  ).bind(catalogKey, lo, hi).run();
  return { ok: true, removed: res.meta?.changes ?? 0 };
}

// How alike two names are, 0 to 1. Deliberately generous — a false suggestion
// costs a glance, a missed duplicate costs a wrong catalog.
export function similarity(nameA, nameB) {
  const a = tokens(nameA), b = tokens(nameB);
  if (!a.length || !b.length) return 0;
  if (normaliseName(nameA) === normaliseName(nameB)) return 1;

  // Identical once spacing is ignored, which is as safe as ignoring punctuation
  // — "Back Pack" and "Backpack" are not similar names, they are one name typed
  // two ways. Without this they scored 0.75 and sat in the loosest tier, which
  // is where a real duplicate goes to be ignored.
  if (normaliseName(nameA).replace(/ /g, '') === normaliseName(nameB).replace(/ /g, '')) return 1;

  const [small, large] = a.length <= b.length ? [a, b] : [b, a];
  const used = new Set();
  let matched = 0;
  for (const t of small) {
    const i = large.findIndex((u, idx) => !used.has(idx) && tokenPairs(t, u));
    if (i >= 0) { used.add(i); matched++; }
  }
  if (matched !== small.length) return matched / large.length;

  // Every word of the shorter name appears in the longer one. That is either
  // the same skill written two ways, or a genuine narrowing like
  // "Chemistry" vs "Chemistry Analytical" — hence a score, not a verdict.
  return small.length === large.length ? 0.95 : 0.75;
}

// ─── candidates ───

const THRESHOLD = 0.7;

export async function findDuplicates(env, catalogKey) {
  const cat = CATALOGS[catalogKey];
  const cols = ['id', cat.uniqueField, cat.displayField, ...cat.fields.map((f) => f.name)];
  const { results } = await env.DB.prepare(
    `SELECT ${[...new Set(cols)].join(', ')} FROM ${cat.table} ORDER BY id`
  ).all();

  // Fields whose disagreement is worth showing: the numbers, not the prose.
  const numeric = cat.fields.filter((f) => f.type === 'int' || f.type === 'real').map((f) => f.name);

  // Pairs a human has already judged DISTINCT. Filtered here rather than in the
  // caller so every reader gets the same answer - the panel, the badge the
  // catalog page fires on every load, and the tests.
  //
  // The same argument the NPC sweep makes about its own dismissals: a
  // suggestion somebody already rejected is worse than noise, because it is the
  // button asking the same question again. Gear suggests 591 pairs, 589 of them
  // in the loosest tier, so without this the 45 pairs INGESTION-AUDIT F29 read
  // and judged on 2026-09-06 sit in that list indistinguishable from pairs
  // nobody has ever looked at. BOOK-INGEST-AUDIT F33.
  const dismissed = new Set();
  try {
    const { results: rows } = await env.DB.prepare(
      'SELECT key_a, key_b FROM catalog_pair_dismissals WHERE catalog = ?'
    ).bind(catalogKey).all();
    for (const r of rows) dismissed.add(pairKey(r.key_a, r.key_b));
  } catch {
    // A database that has not had migration 050 applied still answers this
    // endpoint. Suggesting a pair somebody dismissed is the OLD behaviour and
    // is survivable; a 500 that hides every suggestion is not.
  }

  // Only pairs that share a token are candidates, and that is exact rather than
  // an approximation. `similarity` returns at least THRESHOLD only when at least
  // one token matched - `matched / large.length` needs `matched >= 1` to clear
  // 0.7 - and `tokenPairs` matches either identical tokens or two tokens of four
  // or more characters where one prefixes the other. Both cases share the first
  // four characters, so bucketing on that key cannot drop a pair the all-pairs
  // walk would have found. INGESTION-AUDIT F29.
  //
  // The walk it replaces was O(n^2): gear is roughly 900 rows, ~404,000 pairs,
  // and the endpoint exceeded the Worker CPU limit and returned 503 every time -
  // including the counts_only request the catalog page fires on every load to
  // badge the button, where the failure was silent and no badge read as no
  // duplicates.
  const bucketKey = (t) => (t.length >= 4 ? t.slice(0, 4) : t);
  const buckets = new Map();
  results.forEach((row, idx) => {
    for (const k of new Set(tokens(row[cat.displayField]).map(bucketKey))) {
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(idx);
    }
  });

  const pairs = [];
  const seen = new Set();
  for (const idxs of buckets.values()) {
    for (let x = 0; x < idxs.length; x++) {
      for (let y = x + 1; y < idxs.length; y++) {
        // i < j preserved, so `a` and `b` keep the order the all-pairs walk gave
        // them and a pair reached through two shared tokens is only built once.
        const i = Math.min(idxs[x], idxs[y]), j = Math.max(idxs[x], idxs[y]);
        const seenKey = i * results.length + j;
        if (seen.has(seenKey)) continue;
        seen.add(seenKey);

      const a = results[i], b = results[j];
      const score = similarity(a[cat.displayField], b[cat.displayField]);
      if (score < THRESHOLD) continue;
      if (dismissed.has(pairKey(a[cat.uniqueField], b[cat.uniqueField]))) continue;
      const sameNumbers = numeric.every((f) => a[f] === b[f]);

      // Two rows filed under different categories are not the same row, however
      // alike the names look. normaliseName strips every bracketed qualifier,
      // which is right for "Tracking (people)" and wrong for the psionics
      // chapter: `Telekinesis` is Physical at 3 I.S.P. and `Telekinesis (Super)`
      // is Super at 10, and stripping "(Super)" made them score a perfect 1.
      // Three of eight confident suggestions on that catalog were this.
      //
      // Demoted rather than dropped, because a category can also simply be
      // wrong on one of the rows — which is itself worth a look.
      const clash = a.category && b.category
        && String(a.category).toLowerCase() !== String(b.category).toLowerCase();

      // The same argument one column over. Gear carries `system` and the catalog
      // holds ONE ROW PER BOOK on purpose, because the economies differ: `Large
      // sack` is 3 in Palladium Fantasy and `Large Sack` is 2 in Rifts, and the
      // `-pf` slugs say the split is deliberate. 18 of gear's 34 confident pairs
      // were this. INGESTION-AUDIT F31.
      //
      // `both` is NOT a clash with either specific system: a row offered to
      // everyone and a row offered to one system can genuinely be the same item
      // filed twice, which is the case worth keeping confident. Only two
      // DIFFERENT specific systems are evidence of two different books.
      const specific = (v) => v && String(v).toLowerCase() !== 'both';
      const systemClash = specific(a.system) && specific(b.system)
        && String(a.system).toLowerCase() !== String(b.system).toLowerCase();

      // THE THIRD COLUMN THAT CARRIES IDENTITY RATHER THAN VALUE.
      // BOOK-INGEST-AUDIT.md F93. `clash` reads `category` and `systemClash`
      // reads `system`; `enchantments` has NO `category` column at all and every
      // one of its 62 rows is `palladium-fantasy`, so neither could ever fire on
      // it - and what separates its rows is `applies_to`, which is
      // `weapon | armor | charm`.
      //
      // Palladium Fantasy prints three enchantment lists and repeats names
      // across them at different prices: printed 249-250 gives armour and
      // weapons, printed 253 gives charms. `Impervious to Fire` is printed three
      // times at 12,000, 8,000 and 30,000 gold. Before this, five of the SIX
      // `certain` suggestions in the whole database were that one shape.
      //
      // Guarded the way `clash` is, so a fixture omitting the key is unaffected;
      // on real rows the column is `NOT NULL` with a three-value CHECK.
      // `applies_to` is already SELECTed - it is in `CATALOGS.enchantments.fields`
      // and the query is built from those - so no query changes, and no other
      // catalog declares the field, which makes this inert everywhere else.
      // Read 2026-09-15.
      //
      // NOT REACHABLE THROUGH THE ENDPOINT: resolveCatalog refuses a catalog
      // with no MERGE_REFS entry, and `enchantments` has none. Only a direct
      // findDuplicates(env, 'enchantments') gets here, as
      // test/checks/catalog-duplicates.mjs does. The guard is kept for the day
      // enchantments gains an entry.
      const appliesClash = a.applies_to && b.applies_to
        && String(a.applies_to).toLowerCase() !== String(b.applies_to).toLowerCase();

      // Same shape as `clash`, for the case a category cannot see: the names
      // are identical once normaliseName drops their brackets, and the brackets
      // are the whole distinction. On gear that is 68 pairs across 36 groups -
      // Acid three ways, Jacket five - all in one category. Demoted rather than
      // dropped, for `clash`'s reason: the pair is still worth a glance.
      const bracketed = qualifiersDisagree(a[cat.displayField], b[cat.displayField]);

      // The other half of the same shape, added by INGESTION-AUDIT F30 after F27
      // got it wrong. F27 kept a BARE name beside a QUALIFIED one confident, on
      // the strength of one instance - `Law` against `Law (General)`, which was a
      // real duplicate. Gear gave 24 counterexamples and no supporting cases:
      // `Plate Armor` against `Plate Armor (Half Suit)`, `Cape` against `(Short)`
      // and `(Long)`, `Tent` against `(One man)`. On a gear catalog that shape is
      // a base item and its variant, which is what a catalog should hold twice.
      //
      // The numbers separate them. 22 of those 24 differ in price - a half suit
      // is 450 against 1000 - and a variant that costs something different is a
      // different product. The two that matched were `Gas Mask` against
      // `Gas Mask (human-size)`, a real duplicate, and `Robe (Heavy)` against
      // `Robe`, a coincidence inside a 20/30/35 clothing set.
      //
      // Stated rather than hidden: this would have demoted `Law` too, whose base
      // was 25 against 35. F28 would have been found in `contains` instead of
      // `certain`. That is the accepted cost.
      const qualifierCount = (n) => qualifiers(n).length;
      const oneSideQualified =
        (qualifierCount(a[cat.displayField]) > 0) !== (qualifierCount(b[cat.displayField]) > 0);
      const variantByNumbers = oneSideQualified && !sameNumbers;

      // The tiers have different precision. `contains` was measured at about
      // 40% on a real catalog. `certain` and `likely` were measured at no false
      // positives, and `certain` no longer holds that: on the skills catalog it
      // offers two pairs and one of them - `Gambling (Standard)` against
      // `Gambling (Dirty Tricks)` - is wrong, which is what `bracketed` above
      // now demotes. Do not restore the old claim without re-measuring it.
      // INGESTION-AUDIT F27.
      const tier = clash || systemClash || appliesClash || bracketed || variantByNumbers ? 'contains'
        : score >= 1 ? 'certain' : score >= 0.9 ? 'likely' : 'contains';
      pairs.push({
        score: Math.round(score * 100) / 100,
        same_numbers: sameNumbers,
        tier,
        category_clash: !!clash,
        system_clash: !!systemClash,
        applies_to_clash: !!appliesClash,
        a, b,
        confidence: clash ? `same name, but filed as ${a.category} and ${b.category} — probably different powers`
          : systemClash ? `same name, but ${a.system} and ${b.system} — one row per book, probably deliberate`
          // WITHOUT THIS LINE the pair falls through to 'one name contains the
          // other', which is flatly false for `Color` against `Color` - the
          // names are identical. F93 asked only for the demotion and never
          // mentioned the string; a demotion with no explanation is a worse
          // answer than the confident suggestion it replaces.
          : appliesClash ? `same name, but ${a.applies_to} and ${b.applies_to} — one row per target, probably deliberate`
          : bracketed ? 'same name, but the brackets differ — probably two variants, not one row'
          : variantByNumbers ? 'one name is the other plus a qualifier, and the numbers differ — probably a variant'
          : tier === 'certain' ? 'identical once punctuation is ignored'
          : tier === 'likely' ? 'same words, different order or ending'
          : 'one name contains the other — check this one',
      });
      }
    }
  }
  // Strongest first, and identical numbers ahead of differing ones at the same
  // score, because that is the pair you can decide fastest.
  pairs.sort((x, y) => y.score - x.score || Number(y.same_numbers) - Number(x.same_numbers));
  return pairs;
}

// ─── merging ───

// Rewrite one name to another inside a character's JSON column.
function rewriteJson(raw, { column, type }, fromName, toName) {
  const list = safeParse(raw, null);
  if (!Array.isArray(list)) return null;

  let changed = false;
  const out = list.map((entry) => {
    if (!entry || typeof entry !== 'object') return entry;
    if (type && entry.type !== type) return entry;
    if (String(entry.name ?? '').toLowerCase() !== fromName.toLowerCase()) return entry;
    changed = true;
    return { ...entry, name: toName };
  });

  // A character holding BOTH names ends up with the same skill twice, which the
  // validator would then flag. Collapse them, keeping the first.
  const seen = new Set();
  const deduped = out.filter((entry) => {
    if (!entry || typeof entry !== 'object' || !entry.name) return true;
    const key = `${entry.type ?? ''}|${String(entry.name).toLowerCase()}`;
    if (seen.has(key)) { changed = true; return false; }
    seen.add(key);
    return true;
  });

  return changed ? JSON.stringify(deduped) : null;
}

// Rewrite one key to another in one list of a library snapshot. Null when the
// snapshot does not hold it, or cannot be read - pull.js reports that one.
function rewriteSnapshot(raw, { list, field }, fromKey, toKey) {
  const snap = safeParse(raw, null);
  if (!Array.isArray(snap?.[list]) || !snap[list].some((r) => r?.[field] === fromKey)) return null;
  return JSON.stringify({
    ...snap,
    [list]: snap[list].map((r) => (r?.[field] === fromKey ? { ...r, [field]: toKey } : r)),
  });
}

// Write one rewritten JSON text back, only where the row still holds the text it
// was made from. Guarded on the text and not on `updated_at`: that is stored to
// the second, so a save in the same second would pass, and renaming a library
// entry moves it without touching the sheet.
function writeBack(env, { table, column }, id, next, read) {
  return env.DB.prepare(
    `UPDATE ${table} SET ${column} = ?, updated_at = datetime('now') WHERE id = ? AND ${column} = ?`
  ).bind(next, id, read);
}

// Which class definitions mention the losing name. Reported, never rewritten:
// class markdown is frontmatter plus prose, and a blind replace would hit lore
// text as readily as a skill list.
// Class definitions reference catalog rows two different ways: skills, spells
// and psionic powers by DISPLAY NAME in prose-ish frontmatter lists, and gear by
// SLUG in equipment_starting[].item_id. Both are checked.
//
// The slug case matters most and was missed at first, because it is the one
// structured reference: after the merge, building a character from that class
// drops the item to a bare custom line, and re-importing the class re-creates
// the very stub the merge just removed.
//
// A redirect now keeps both of those working (see catalog-redirects.js), so
// this list is no longer a repair queue — it is the record of which classes
// still SAY the old key, which is worth knowing but no longer urgent.
export async function classesMentioning(env, terms) {
  const list = [...new Set(terms.filter(Boolean).map(String))];
  if (!list.length) return [];
  const where = list.map(() => 'markdown LIKE ?').join(' OR ');
  const { results } = await env.DB.prepare(
    `SELECT class_id, name FROM imported_classes
     WHERE deleted_at IS NULL AND (${where})`
  ).bind(...list.map((t) => `%${t}%`)).all();
  return results;
}

// Merge `removeId` into `keepId`. Returns a description of everything it did.
export async function mergeRows(env, catalogKey, keepId, removeId) {
  const cat = CATALOGS[catalogKey];
  const ref = MERGE_REFS[catalogKey];
  if (!cat || !ref) return { error: 'Unknown catalog', status: 400 };
  if (keepId === removeId) return { error: 'Cannot merge a row into itself', status: 400 };

  const [keep, remove] = await Promise.all([
    env.DB.prepare(`SELECT * FROM ${cat.table} WHERE id = ?`).bind(keepId).first(),
    env.DB.prepare(`SELECT * FROM ${cat.table} WHERE id = ?`).bind(removeId).first(),
  ]);
  if (!keep || !remove) return { error: 'One of those rows no longer exists', status: 404 };

  const statements = [];
  const repointed = [];

  // The sheets rewritten in JS: read here, written back in the batch. `at` is
  // the row's statement in that batch, so its change count can be read after it.
  // `read` names its table in full, not through `table`, so the smoke sweep for
  // reads of a deleted character still sees this one.
  const sheets = ref.kind === 'fk'
    ? { ...ref.snapshots,
      read: `SELECT id, name, ${ref.snapshots.column} AS payload FROM npc_library`,
      rewrite: (raw) => rewriteSnapshot(raw, ref.snapshots, remove[ref.key], keep[ref.key]) }
    : { table: 'characters', column: ref.column,
      read: `SELECT id, name, ${ref.column} AS payload FROM characters`,
      rewrite: (raw) => rewriteJson(raw, ref, remove[cat.displayField], keep[cat.displayField]) };
  const written = [];
  const queueSheets = async () => {
    const { results } = await env.DB.prepare(sheets.read).all();
    for (const row of results) {
      const next = sheets.rewrite(row.payload);
      if (!next) continue;
      written.push({ id: row.id, name: row.name, at: statements.length });
      statements.push(writeBack(env, sheets, row.id, next, row.payload));
    }
  };

  if (ref.kind === 'fk') {
    // Gear: inventory points at the row by SLUG, so this is a straight repoint
    // of one text key onto another. A character holding both rows keeps both
    // inventory lines, which is correct — two of the same item is a quantity,
    // not a duplicate.
    //
    // Binds keep[ref.key] rather than keepId. Before migration 046 the stored
    // reference WAS the id, so binding the ids was right; it is now a slug, and
    // binding an integer here would match nothing and silently repoint no rows -
    // the merge would appear to succeed and leave every inventory line pointing
    // at the row it just deleted. RETRO-AUDIT R21.
    //
    // Each referencing table is repointed in the same batch as the DELETE and
    // ahead of it, with no `removed_at` filter: a soft-removed stash row is
    // still a foreign key onto the losing slug.
    const keepKey = keep[ref.key], removeKey = remove[ref.key];
    for (const { table, column } of ref.tables) {
      const { results } = await env.DB.prepare(
        `SELECT id FROM ${table} WHERE ${column} = ?`
      ).bind(removeKey).all();
      if (!results.length) continue;
      statements.push(env.DB.prepare(
        `UPDATE ${table} SET ${column} = ? WHERE ${column} = ?`
      ).bind(keepKey, removeKey));
      repointed.push({ table, rows: results.length });
    }

    // The NPC library, every owner's.
    await queueSheets();
  } else {
    // Skills, spells, psionics: referenced by name inside a JSON column.
    // EVERY row, a deleted character's included (migration 091): a delete is
    // undone by SQL, and a character put back should not come back holding a
    // name the catalog merged away while it was gone.
    await queueSheets();
  }

  // Anything already redirecting to the row about to disappear has to move onto
  // the survivor first, or the chain breaks at the first hop.
  statements.push(collapseStatement(env, catalogKey, removeId, keepId));

  // Leave a forwarding address for the keys the removed row answered to. Class
  // markdown still cites them and is never rewritten by a merge.
  const forwarded = keysOf(cat, remove);
  statements.push(...redirectStatements(env, catalogKey, forwarded, keepId, 'merge', keysOf(cat, keep)));

  // The losing row's per-game numbers go to the keeper. Where both have a row
  // for one game the keeper's stays (OR IGNORE leaves the loser's where it is)
  // and the loser's is dropped. Deleted here by name rather than left to the
  // cascade so that RETURNING can say what went: both lists are read back from
  // the batch itself, so they cannot differ from what it did.
  const perGame = PER_GAME[catalogKey];
  const perGameAt = statements.length;
  if (perGame) {
    const { table, column } = perGame;
    statements.push(
      env.DB.prepare(`UPDATE OR IGNORE ${table} SET ${column} = ? WHERE ${column} = ? RETURNING *`)
        .bind(keep.name, remove.name),
      env.DB.prepare(`DELETE FROM ${table} WHERE ${column} = ? RETURNING *`).bind(remove.name),
    );
  }

  statements.push(env.DB.prepare(`DELETE FROM ${cat.table} WHERE id = ?`).bind(removeId));

  // One batch: a repoint that landed without the delete would leave both rows
  // in the catalog with everything pointing at one of them, which is a stranger
  // state than either doing both or doing neither. The redirects belong in it
  // for the same reason — a forwarding address to a row that still exists, or a
  // deleted row with no forwarding address, are both worse than doing nothing.
  const done = await env.DB.batch(statements);
  const perGameRows = (offset) => (perGame ? done[perGameAt + offset].results : [])
    .map(({ [perGame?.column]: _name, ...row }) => row);

  // A write that changed no row met a sheet saved since it was read. That save
  // stands: read the sheet again and rewrite the new text, once. The losing row
  // is already deleted, so a sheet passed over twice has no later repair and is
  // named in the answer. A row that is gone, or no longer holds the loser, needs
  // nothing and is neither repointed nor skipped.
  const landed = [];
  const missed = [];
  for (const row of written) {
    if (done[row.at].meta?.changes) { landed.push(row); continue; }
    const now = await env.DB.prepare(`${sheets.read} WHERE id = ?`).bind(row.id).first();
    const next = now && sheets.rewrite(now.payload);
    if (!next) continue;
    const again = await writeBack(env, sheets, row.id, next, now.payload).run();
    (again.meta?.changes ? landed : missed).push(row);
  }

  // A rewritten library entry is listed by id only: it is its owner's alone, and
  // whoever runs the merge need not be that G.M. A skipped one carries its name,
  // because somebody has to be told which entry to mend.
  let skipped;
  if (ref.kind === 'fk') {
    if (landed.length) repointed.push({ table: sheets.table, rows: landed.length, entries: landed.map((r) => r.id) });
    skipped = missed.map((r) => ({ library_id: r.id, name: r.name }));
  } else {
    repointed.push(...landed.map((r) => ({ character_id: r.id, character: r.name })));
    skipped = missed.map((r) => ({ character_id: r.id, character: r.name }));
  }

  return {
    ok: true,
    kept: { id: keep.id, name: keep[cat.displayField] },
    removed: { id: remove.id, name: remove[cat.displayField] },
    repointed,
    // Sheets still holding the removed row's name or slug, saved twice over
    // while the merge ran.
    skipped,
    redirected: forwarded,
    // One entry per game, the whole override row less its name. A dropped one is
    // gone after this, so its numbers are here and nowhere else.
    per_game_moved: perGameRows(0),
    per_game_dropped: perGameRows(1),
    // Advisory: these still reference the removed row and need a human edit in
    // the class importer. Checked for EVERY catalog, by both the display name
    // and the unique key, since classes cite skills by name and gear by slug.
    classes_mentioning: await classesMentioning(env, [
      remove[cat.displayField],
      remove[cat.uniqueField],
    ]),
  };
}

// The `?catalog=` query parameter, validated once. Both admin endpoints that
// take one wrote their own `resolve()` - near-identical, and differing only in
// that one also returned the URLSearchParams it had already built. Returning
// both makes one function serve both callers.
//
// The check is deliberately two-sided: a key must name a catalog the field
// config knows AND one MERGE_REFS can rewrite references for. A catalog added
// to the first without the second would otherwise reach a merge that cannot
// repoint anything that cites it.
export function resolveCatalog(request) {
  const params = new URL(request.url).searchParams;
  const key = params.get('catalog');
  if (!getCatalog(key) || !MERGE_REFS[key]) return { err: json({ error: 'Unknown catalog' }, 400) };
  return { key, params };
}
