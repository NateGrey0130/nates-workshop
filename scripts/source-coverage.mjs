#!/usr/bin/env node
// Can what shipped still be traced back to a cached page? And what is stubbed?
//
//   node scripts/source-coverage.mjs            (--remote)
//   node scripts/source-coverage.mjs --local
//   node scripts/source-coverage.mjs --offenders   list every row, not the first few
//   node scripts/source-coverage.mjs --values      is the NUMBER printed on the cited
//                                                  page? gear numerics, advisory
//   node scripts/source-coverage.mjs --vs-build    the same table for a database
//                                                  built from the repo, side by side
//
// Two questions in one pass, because both are ledger lines nobody had:
//
//   COVERAGE  every published class and every catalog row carrying a
//             `source_book`, resolved through scripts/books.json, its page
//             range parsed, its window tested against the cache on this
//             machine. A count per bucket (`BUCKETS`) and per book, and the
//             offenders named.
//
//   BACKLOG   the rows the importers create by design and nobody has finished.
//             Small numbers today, which is the point of counting them now
//             rather than after a shelf of books.
//
// WHAT `traceable` MEANS, AND WHAT IT DOES NOT. It means the page a row
// cites is a page this machine holds, so a reader can go and check it. It
// says NOTHING about whether the row is printed there. The Book of Magic is
// the worked case: caching it moved 231 spells from `outside-cache` to
// `traceable` in one command while every one of them still pointed at two
// pages of Earth Warlock spell descriptions, and the data script that put
// them right afterwards moved this ledger by zero. Both numbers were correct.
// A row can only be wrong in a way this notices once it is cheap to notice.
//
// ADVISORY, AND IT ALWAYS EXITS 0. The cache is gitignored, so a clean clone
// has none and a merge gate built on this would fail for everyone but the one
// machine that cached the books. On a machine with no `.cache/books` it says so
// and stops, the same way drift-check's citation section does.
//
// Read-only. Safe to point at production, and pointed there by default,
// because the question is about what SHIPPED.
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdtempSync, rmSync }
  from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DB, d1Query, repoRoot, targetFromArgv } from './d1-query-lib.mjs';
import { loadBookRegistry, loadNotBooks, ocrCacheDir } from './books-lib.mjs';
import { BUCKETS, summarise, summariseValues } from './source-coverage-lib.mjs';

const target = targetFromArgv();
const showAll = process.argv.includes('--offenders');
const d1 = (sql) => d1Query(sql, { target, db: DB });

// ── the caches on this machine ──────────────────────────────────────────────
const cacheDir = ocrCacheDir();
const registry = loadBookRegistry();
const caches = {};
const manifests = {};
if (existsSync(cacheDir)) {
  for (const slug of readdirSync(cacheDir)) {
    const txtDir = join(cacheDir, slug, 'txt');
    if (!existsSync(txtDir)) continue;
    const pages = new Set();
    for (const f of readdirSync(txtDir)) {
      const m = f.match(/^p(\d+)\.txt$/);
      if (m) pages.add(Number(m[1]));
    }
    if (!pages.size) continue;
    caches[slug] = pages;
    const mf = join(cacheDir, slug, 'manifest.json');
    if (existsSync(mf)) {
      try { manifests[slug] = JSON.parse(readFileSync(mf, 'utf8')); } catch { /* a broken manifest still leaves the registry */ }
    }
  }
}
// Counted against the REGISTRY, not against the disk. "8 on this machine" is
// a fact about a directory; "8 of 13 registered books present" is a fact about
// what is missing, and it is the same sentence drift-check prints. Printed
// before the no-cache exit as well, because that exit is the case it is for.
const registeredSlugs = Object.keys(registry);
const presentSlugs = registeredSlugs.filter((s) => caches[s]);
const strays = Object.keys(caches).filter((s) => !registeredSlugs.includes(s));
const cacheStatus = `${presentSlugs.length} of ${registeredSlugs.length} registered books present`
  + (strays.length ? `; ${strays.length} not in the registry: ${strays.join(', ')}` : '');

if (!Object.keys(caches).length) {
  console.log(`caches:       ${cacheStatus}`);
  console.log('no OCR caches under .cache/books — nothing to trace against.');
  console.log('Cache a book with scripts/ocr-book.py; the caches are gitignored.');
  console.log(`Looked in ${cacheDir}. A worktree or a fresh shell needs WORKSHOP_OCR_CACHE set to the main checkout's .cache/books.`);
  // Exit 1: a report that read nothing is not a clean report, and exit 0 let a worker read it as one.
  process.exit(1);
}

const opts = { registry, caches, manifests, notBooks: loadNotBooks() };
console.log(`caches:       ${cacheStatus} — `
  + Object.entries(caches).map(([s, p]) => `${s} (${p.size})`).join(', '));
console.log(`target:       ${target}\n`);

// ── coverage ────────────────────────────────────────────────────────────────
// The class's source_book lives in its markdown frontmatter, not in a column,
// so it is sliced out in SQL rather than pulling every whole document back (109
// of them when this was written, 2026-08-27).
const FRONTMATTER = "trim(replace(substr(markdown, instr(markdown, 'source_book:') + 12, "
  + "instr(substr(markdown, instr(markdown, 'source_book:') + 12), char(10)) - 1), char(13), ''))";

const groups = [
  {
    label: 'classes',
    rows: d1(`SELECT class_id AS label, ${FRONTMATTER} AS sb FROM imported_classes `
      + "WHERE deleted_at IS NULL AND status = 'published'"),
  },
  // `vehicles` was NOT in this list until BOOK-INGEST-AUDIT F28. It has the
  // same two columns as the four beside it and needed no special handling -
  // it was simply never added, so 105 vessels across two books carried
  // source_book values that the one ledger built to check citations did not
  // look at. The table was touched here only for the no-price count further
  // down, which is what made the omission easy to miss: `vehicles` appeared
  // in this file, just not in the part that checks anything.
  //
  // AND THREE MORE, F85, which is F28 again twice over. On 2026-09-14 this
  // list held five of the catalogs `catalog-fields.js` declared, so
  // `super_abilities` (364 rows), `enchantments` (62) and `totems` (40) were
  // checked by nothing - 466 rows, every one carrying a `source_book`,
  // invisible to the one ledger built to ask whether a shipped row can still
  // be traced to a page.
  //
  // NO COUNT OF THE CATALOGS IS WRITTEN HERE, deliberately. This sentence used
  // to say `catalog-fields.js` declares EIGHT, which was true when F85 was
  // taken and false the day `talents` landed. `CATALOGS` is the authority and
  // a number beside it is a second place to be wrong - the same argument
  // SKILL-AUDIT F7 makes for removing an ordinal rather than incrementing it,
  // because incrementing leaves the trap armed.
  //
  // WHAT THAT COST IS WORTH READING, because the failure was not abstract: two
  // Powers Unlimited surveys closed with "no production row cites this book",
  // which was true of this report and false of production by 295 rows - 100% of
  // Powers Unlimited Three's, since every row it contributed is a super
  // ability. A session was then briefed from those sentences to import two
  // books that had gone in two days earlier.
  //
  // The dates say it is a shape rather than an oversight: `totems` landed
  // 2026-09-10 and `super_abilities` 2026-09-13, both after this file was last
  // edited on 2026-09-08 - and `enchantments` landed 2026-08-23, four days
  // BEFORE this file existed, and was never in it. A hand-written list beside a
  // declared one drifts every time the declared one grows.
  //
  // F85 PREDICTED THE NINTH WOULD BE OMITTED TOO - `the ninth catalog will be
  // omitted too`, in its own ongoing-cost line. `talents` landed 2026-09-15
  // (migration 063, F76) and is in both lists here because a person remembered,
  // which is exactly the mechanism that failed three times before. Deriving
  // these lists from `CATALOGS` is the cause rather than the recurrence; F85
  // declined to and invited a taker to say so, and F100 now carries it.
  //
  // The tenth, `morphus_characteristics` (migration 068), landed after F100's
  // smoke check did, so it is here because that check failed until it was.
  // `name` labels its rows like every other group, though names repeat across
  // its tables: a label is what an offender is printed as, not a key.
  ...['gear', 'skills', 'spells', 'psionic_powers', 'vehicles',
      'super_abilities', 'enchantments', 'totems', 'talents', 'martial_art_powers', 'martial_art_forms',
      'bio_e_items', 'named_skill_programs', 'morphus_characteristics', 'notable_npcs', 'creatures'].map((t) => ({
    label: t,
    rows: d1(`SELECT name AS label, source_book AS sb FROM ${t}`),
  })),
  // NOT CATALOGS, AND CITED ALL THE SAME. BOOK-INGEST-AUDIT F107. A per-game
  // override of a catalog row carries its own `source_book` - 95 rows on
  // 2026-09-22, 89 of them Heroes Unlimited's - and neither table has a `name`,
  // so each is labelled by the row it overrides plus the game. F100's check ties
  // the spread above to CATALOGS and so could not see these; smoke now also ties
  // both halves of this file to every `source_book` column in db/schema.sql.
  {
    label: 'skill_system_bases',
    rows: d1("SELECT skill_name || ' (' || system || ')' AS label, source_book AS sb "
      + 'FROM skill_system_bases'),
  },
  {
    label: 'psionic_system_costs',
    rows: d1("SELECT power_name || ' (' || system || ')' AS label, source_book AS sb "
      + 'FROM psionic_system_costs'),
  },
];

const pad = (s, n) => String(s).padEnd(n);
// 16, not 14. `psionic_powers` is exactly 14 and already prints with no gap
// before its first column; `super_abilities` is 15 and would run into it. F85.
// 25 since migration 068: `morphus_characteristics` is 23, and padEnd never
// truncates, so at 16 its first count would print glued to its name.
const LABEL_W = 25;
console.log(`COVERAGE${' '.repeat(LABEL_W - 6)}${BUCKETS.map((b) => pad(b, 15)).join('')}`);
const allOffenders = [];
for (const g of groups) {
  const s = summarise(g.rows.map((r) => ({ label: r.label, sourceBook: r.sb })), opts);
  console.log(`  ${pad(g.label, LABEL_W)}${BUCKETS.map((b) => pad(s.counts[b], 15)).join('')}`
    + `  of ${s.total}`);
  for (const b of BUCKETS) {
    for (const o of s.offenders[b]) allOffenders.push({ group: g.label, ...o });
  }
}

// Per book, so "which book is the hole in" is one line rather than a grep.
console.log('\nBY BOOK       traceable / other');
const perBook = new Map();
for (const g of groups) {
  const s = summarise(g.rows.map((r) => ({ label: r.label, sourceBook: r.sb })), opts);
  for (const [slug, counts] of s.byBook) {
    const cur = perBook.get(slug) ?? { traceable: 0, other: 0 };
    for (const b of BUCKETS) {
      if (b === 'traceable') cur.traceable += counts[b];
      else cur.other += counts[b];
    }
    perBook.set(slug, cur);
  }
}
for (const [slug, c] of [...perBook].sort((a, b) => (b[1].traceable + b[1].other) - (a[1].traceable + a[1].other))) {
  console.log(`  ${pad(slug, 18)}${String(c.traceable).padStart(4)} / ${c.other}`);
}

// The rows themselves, GROUPED BY BOOK AND REASON. 231 of the 232 untraceable
// rows are one book with one cause, and printing 231 near-identical lines
// buries the one that is different (`stone-master`). One line per cause, three
// examples, and --offenders for the whole list.
const LOUD = ['unknown-book', 'not-cached', 'outside-cache'];
console.log('');
for (const b of BUCKETS) {
  const rows = allOffenders.filter((o) => o.bucket === b);
  if (!rows.length) continue;
  if (!LOUD.includes(b) && !showAll) {
    console.log(`${b} (${rows.length}) — pass --offenders to list them`);
    continue;
  }
  console.log(`${b} (${rows.length})`);
  const causes = new Map();
  for (const o of rows) {
    const key = `${o.slug ?? '(unresolved)'} :: ${o.reason ?? o.group}`;
    if (!causes.has(key)) causes.set(key, []);
    causes.get(key).push(o);
  }
  for (const [key, group] of [...causes].sort((a, b2) => b2[1].length - a[1].length)) {
    const [slug, reason] = key.split(' :: ');
    console.log(`  ${group.length} row(s)  ${slug}${reason ? ` — ${reason}` : ''}`);
    for (const o of showAll ? group : group.slice(0, 3)) {
      console.log(`      ${o.group}.${o.label}`);
    }
    if (!showAll && group.length > 3) console.log(`      ... and ${group.length - 3} more`);
  }
}

// ── values ──────────────────────────────────────────────────────────────────
// BOOK-INGEST-AUDIT.md F1. COVERAGE above asks whether the cited page is one
// this machine holds; this asks whether the number is printed on it.
//
// GEAR ONLY, and F1 says why: `skills.base` / `per_level` are two-digit values
// and a bare `30` appears on almost any page, so that half would be nearly all
// noise. `imported_classes.starting_money` is deliberately absent too - it is a
// dice expression rather than a number, and `class-check --field-sources`
// already traces it to the cache lines it was drawn from, one draft at a time.
// What has never had a check of any kind is the gear numerics, and what has
// never had one at all is a SWEEP over rows that already shipped.
//
// Advisory. It prints a rate beside the misses because the rate is the thing
// that tells you how much to trust the list, and it never touches the exit code.
if (process.argv.includes('--values')) {
  const gear = d1('SELECT name AS label, source_book AS sb, cost, mdc, ar, sdc, weight_lbs FROM gear');
  const rows = gear.map((r) => ({
    label: r.label,
    sourceBook: r.sb,
    values: { cost: r.cost, mdc: r.mdc, ar: r.ar, sdc: r.sdc, weight_lbs: r.weight_lbs },
  }));
  const cache = new Map();
  const pageText = (slug, n) => {
    const key = `${slug}/${n}`;
    if (!cache.has(key)) {
      const f = join(cacheDir, slug, 'txt', `p${String(n).padStart(3, '0')}.txt`);
      cache.set(key, existsSync(f) ? readFileSync(f, 'utf8') : null);
    }
    return cache.get(key);
  };
  const v = summariseValues(rows, opts, pageText);
  const rate = (m, t) => (t ? `${((m / t) * 100).toFixed(1)}%` : '-');

  console.log('\nVALUES        gear numerics, tested against the pages their own row cites');
  for (const [col, c] of [...v.columns].sort((a, b) => b[1].tested - a[1].tested)) {
    console.log(`  ${pad('gear.' + col, 18)}${String(c.tested).padStart(5)} tested`
      + `${String(c.misses.length).padStart(6)} not found   ${rate(c.misses.length, c.tested)}`);
  }
  console.log(`  ${pad('overall', 18)}${String(v.tested).padStart(5)} tested`
    + `${String(v.missed).padStart(6)} not found   ${rate(v.missed, v.tested)}`);
  if (v.noWindow) {
    console.log(`  ${v.noWindow} row(s) had no page window to test against `
      + '- that is a COVERAGE gap, counted above, not a value one.');
  }

  // The split is the useful half. `late` and `early` say the VALUE is right and
  // the CITATION is short by a page; only `absent` is a question about the row.
  console.log(`\n  of the ${v.missed} not found: ${v.byWhere.late} are on the page AFTER `
    + `the cited window, ${v.byWhere.early} on the page BEFORE, ${v.byWhere.absent} nowhere near.`);
  console.log('  The first two are short CITATIONS on entries that straddle a page break,');
  console.log('  which is a fixable defect in the row rather than a wrong number. The window');
  console.log('  is deliberately NOT widened to absorb them - that would hide them.');

  for (const [col, c] of v.columns) {
    if (!c.misses.length) continue;
    const absent = c.misses.filter((m) => m.where === 'absent');
    const near = c.misses.filter((m) => m.where !== 'absent');
    console.log(`\n  gear.${col} (${c.misses.length}: ${absent.length} absent, ${near.length} off by a page)`);
    for (const m of showAll ? absent : absent.slice(0, 3)) {
      console.log(`      ABSENT  ${m.label} = ${m.value} — not on ${m.slug} p${m.window[0]}-p${m.window[1]} or either side`);
    }
    if (!showAll && absent.length > 3) console.log(`      ... and ${absent.length - 3} more absent`);
    for (const m of showAll ? near : near.slice(0, 2)) {
      console.log(`      ${m.where.toUpperCase().padEnd(7)} ${m.label} = ${m.value} — cites ${m.slug} p${m.window[0]}-p${m.window[1]}, printed one page ${m.where === 'late' ? 'later' : 'earlier'}`);
    }
    if (!showAll && near.length > 2) console.log(`      ... and ${near.length - 2} more off by a page`);
  }

  console.log('\n  A MISS IS A ROW WORTH READING BY EYE, NEVER A FAILURE. Known causes that');
  console.log('  are not errors: a price the book states in words ("3.6 million credits"),');
  console.log('  a figure derived from a table rather than printed, and a value the row');
  console.log('  carries a cost_note for. Three bare/comma/dot spellings of each number');
  console.log('  are tried; words are not. This never changes the exit code.');
}

// ── backlog ─────────────────────────────────────────────────────────────────
// What the importers create by design and nobody has finished.
//
// THE SIGNATURE MATTERS MORE THAN IT LOOKS. "an imported skill at 0/0" counts
// 21 rows and 20 of them are correct: a W.P., a Hand to Hand, or a physical
// skill whose whole content is bonuses and a long `note` saying why nothing is
// stored (Fencing, Combat Driving, Robot Combat: Basic). A stub is a row the
// importer created and NOBODY TOUCHED SINCE - no note, no bonuses, no book.
// Counting the other 20 would be crying wolf twenty times.
const backlog = [
  ['gear stubs', "SELECT count(*) AS n FROM gear WHERE description LIKE 'STUB%'",
    'description still says STUB — created by class import'],
  // 'gear with no price' USED TO BE HERE AND IS NOT BACKLOG. Decided
  // 2026-09-07: a book that prints no price for an item is not an unfinished
  // import, and a number invented to fill the column would be
  // indistinguishable from one the book gave. NULL is the finished state. It
  // is still COUNTED, below the table, because knowing how many is useful and
  // calling them owed work is not. See the gear.cost comment in db/schema.sql.
  ['skill stubs', "SELECT count(*) AS n FROM skills WHERE source = 'import' AND base = 0 "
    + "AND per_level = 0 AND bonuses IS NULL AND (note IS NULL OR note = '') "
    + "AND name NOT LIKE 'W.P.%'",
    'created by an import and never given a base %, a bonus or a note'],
  ['spell stubs', "SELECT count(*) AS n FROM spells WHERE source = 'import' "
    + 'AND level = 0 AND ppe = 0', 'level 0 and 0 P.P.E.'],
  ['psionic stubs', "SELECT count(*) AS n FROM psionic_powers WHERE source = 'import' "
    + 'AND isp = 0', '0 I.S.P.'],
  // A row with no TEXT is the stub with no marker. It carries its name, its
  // level or category and its cost, so every signature above reports it
  // finished, and the codex - the page that exists to render this column -
  // draws it blank. BOOK-INGEST-AUDIT F22.
  //
  // NO `source = 'import'` FILTER, unlike the three above and like both gear
  // lines. Of the 23 rows backfill-spell-descriptions.sql filled - the last
  // blank descriptions this catalog actually had - 17 are seed and 6 are
  // import (--remote, 2026-09-06), so watching importers alone would have
  // missed seventeen of twenty-three.
  ['spell text missing', 'SELECT count(*) AS n FROM spells '
    + "WHERE description IS NULL OR trim(description) = ''",
    'nothing for the codex to show'],
  ['psionic text missing', 'SELECT count(*) AS n FROM psionic_powers '
    + "WHERE description IS NULL OR trim(description) = ''",
    'nothing for the codex to show'],
];
console.log('\nBACKLOG       rows an importer created and nobody finished');
for (const [label, sql, why] of backlog) {
  const n = d1(sql)[0]?.n ?? 0;
  console.log(`  ${pad(label, 20)}${String(n).padStart(4)}   ${why}`);
}

// ── counted, and deliberately NOT backlog ───────────────────────────────────
// An item the book prices in nothing at all. This was a backlog line until
// 2026-09-07 and it never belonged there: the row is finished, the book simply
// did not give a figure. Reported so the number stays visible - if it jumped by
// two hundred overnight somebody would want to know - and reported HERE so
// nobody reads it as owed work again.
const priceless = [
  ['gear with no price', 'SELECT count(*) AS n FROM gear WHERE cost IS NULL '
    + "AND (cost_note IS NULL OR cost_note = '')"],
  ['vessels with no price', 'SELECT count(*) AS n FROM vehicles WHERE cost IS NULL '
    + "AND (cost_note IS NULL OR cost_note = '')"],
];
console.log('\nNO PRICE, AND THAT IS FINE   the book printed none; NULL is the finished state');
for (const [label, sql] of priceless) {
  const n = d1(sql)[0]?.n ?? 0;
  console.log(`  ${pad(label, 22)}${String(n).padStart(4)}`);
}
console.log('  Not backlog, and not to be moved back into it. See gear.cost in');
console.log('  db/schema.sql for why a number invented here would be worse than none.');

// ── the same ledger, for a database built from the repo ─────────────────────
// `--vs-build` exists because the 148-citation regression was measured as ONE
// bucket - "rows carrying a bare book title" - and a row that lost its
// source_book ENTIRELY leaves that bucket. So losing a citation outright made
// the number go DOWN, and 37 rows that ended a rebuild citing nothing at all
// were never in view. One bucket cannot show that. The whole table, for both
// datasets, can. See REBUILD-AUDIT.md F4.
//
// Slow - it builds a database, the same way repo-vs-live.mjs and
// test/regression.mjs do, into a scratch --persist-to directory that is deleted
// afterwards. Read-only against production, and advisory like the rest of this
// script: it never moves the exit code.
if (process.argv.includes('--vs-build')) {
  const state = mkdtempSync(join(tmpdir(), 'coverage-build-'));
  try {
    const parts = [
      readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8'),
      readFileSync(join(repoRoot, 'db', 'seed-catalogs.sql'), 'utf8'),
    ];
    const dataDir = join(repoRoot, 'apps', 'character-creator', 'db');
    for (const f of readdirSync(dataDir).filter((x) => x.endsWith('.sql')).sort()) {
      const sql = readFileSync(join(dataDir, f), 'utf8');
      if (/^--\s*local-only\b/m.test(sql)) continue;
      parts.push(sql);
    }
    writeFileSync(join(state, 'bootstrap.sql'), parts.join('\n;\n'), 'utf8');

    process.stdout.write('\nbuilding a database from the repo... ');
    const wr = (args) => spawnSync('npx', ['wrangler', ...args],
      { cwd: repoRoot, shell: true, encoding: 'utf8', timeout: 900000, maxBuffer: 1e9 });
    const applied = wr(['d1', 'execute', 'DB', '--local', '--persist-to', state,
      '--file', join(state, 'bootstrap.sql')]);
    if (applied.status !== 0) {
      console.log('FAILED');
      console.error((applied.stderr || applied.stdout || '').slice(-800));
    } else {
      console.log('ok');

      const fromBuild = (sql) => {
        const r = wr(['d1', 'execute', 'DB', '--local', '--persist-to', state,
          '--json', '--command', `"${sql}"`]);
        const out = r.stdout || '';
        // wrangler prefixes a log line that ALSO starts with '[', so the first
        // '[' is not the JSON. Take the first slice that parses - the same
        // trick repo-vs-live.mjs uses, and for the same reason.
        for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
          try {
            const v = JSON.parse(out.slice(at));
            if (Array.isArray(v)) return v.flatMap((b) => b.results || []);
          } catch { /* not the JSON yet */ }
        }
        return [];
      };

      const buildGroups = [
        {
          label: 'classes',
          rows: fromBuild(`SELECT class_id AS label, ${FRONTMATTER} AS sb FROM imported_classes `
            + "WHERE deleted_at IS NULL AND status = 'published'"),
        },
        // THE SAME LIST AGAIN, AND IT IS THE HALF THAT MISREPORTS RATHER THAN
        // OMITS. F28 added `vehicles` to the live list above and not to this
        // one, so the build side counted one fewer TABLE than the live side it
        // is subtracted from, and every run printed a standing negative delta
        // that was the whole vehicles table rather than a regression. F85
        // measured it at -171 on 2026-09-14; it is the live vehicles count, so
        // it had already moved to -220 by the time this shipped.
        //
        // That is worse than the omission above, because a reader is told a
        // number and the number is wrong. `REBUILD-AUDIT.md` F4 built this
        // comparison to catch 148 lost citations; a standing phantom is exactly
        // the noise that hides the next 148.
        //
        // Kept in step with the list above BY HAND, which is the thing F85
        // declined to fix and named as its own recurring cost. When a
        // catalog is added, both lists need it.
        ...['gear', 'skills', 'spells', 'psionic_powers', 'vehicles',
            'super_abilities', 'enchantments', 'totems', 'talents', 'martial_art_powers', 'martial_art_forms',
            'bio_e_items', 'named_skill_programs', 'morphus_characteristics', 'notable_npcs', 'creatures'].map((t) => ({
          label: t,
          rows: fromBuild(`SELECT name AS label, source_book AS sb FROM ${t}`),
        })),
        // The two non-catalog tables, as above (F107). Both halves or neither,
        // for the reason the comment on this list gives.
        {
          label: 'skill_system_bases',
          rows: fromBuild("SELECT skill_name || ' (' || system || ')' AS label, source_book AS sb "
            + 'FROM skill_system_bases'),
        },
        {
          label: 'psionic_system_costs',
          rows: fromBuild("SELECT power_name || ' (' || system || ')' AS label, source_book AS sb "
            + 'FROM psionic_system_costs'),
        },
      ];

      const totals = (gs) => {
        const c = Object.fromEntries(BUCKETS.map((b) => [b, 0]));
        let n = 0;
        for (const g of gs) {
          const s = summarise(g.rows.map((r) => ({ label: r.label, sourceBook: r.sb })), opts);
          for (const b of BUCKETS) c[b] += s.counts[b];
          n += s.total;
        }
        return { c, n };
      };
      const live = totals(groups);
      const built = totals(buildGroups);

      console.log(`\nCITATION COVERAGE  ${target.replace('--', '')} vs a build from the repo`);
      console.log(`  ${pad('bucket', 18)}${pad(target.replace('--', ''), 10)}${pad('build', 10)}delta`);
      for (const b of BUCKETS) {
        const d = built.c[b] - live.c[b];
        console.log(`  ${pad(b, 18)}${pad(live.c[b], 10)}${pad(built.c[b], 10)}`
          + (d === 0 ? '-' : (d > 0 ? '+' : '') + d));
      }
      console.log(`  ${pad('rows', 18)}${pad(live.n, 10)}${pad(built.n, 10)}`
        + (built.n === live.n ? '-' : built.n - live.n));

      console.log('\nRead the WHOLE table, never one row of it. `no-page-range` and');
      console.log('`no-source-book` move against each other: a row that loses its citation');
      console.log('ENTIRELY leaves the first bucket and lands in the second, so a rebuild');
      console.log('that got worse can report a smaller bare-title count than production.');
      console.log('That is exactly how 148 lost citations were once read as an improvement.');
    }
  } finally {
    rmSync(state, { recursive: true, force: true });
  }
}

console.log('\nAdvisory: this never gates a merge. The caches are gitignored, so a');
console.log('clean clone traces nothing and that is not a defect.');
console.log('\nAnd traceable means CHECKABLE, not correct: the cited page is one this');
console.log('machine holds, never that the row is printed on it. Caching the Book of');
console.log('Magic moved 231 spells here while every one still cited the wrong page,');
console.log('and the repair that fixed them moved this ledger by zero.');
process.exit(0);
