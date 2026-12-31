// Everything that asks about the ENVIRONMENT rather than about the rules: the
// D1 schema, whether schema.sql alone builds a current database, the data-script
// conventions, the SQL splitter, the documentation claims, whether the .claude
// skills still describe the repo, and the migration record.
//
// The catalog and rules checks that had grown in here live in catalog-data.mjs.
// This header used to promise a separation the file had stopped keeping.
//
// Split out of smoke.mjs, which had grown past 4,000 lines. This half barely
// touched the other: it needed four bindings from it, all of them harness.

import { spawnSync } from 'node:child_process';
import { createHash, createHmac } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { batchStatements, trailingSelects, collapseWhitespace, statements, stripComments } from '../../../../scripts/sql-statements.mjs';
import { appDir, repoRoot, check, section, wantSection } from '../harness.mjs';
import { globalWranglerJs, groupDatabases, localD1Args, runWrangler } from '../../../../scripts/d1-query-lib.mjs';

// The sections this file announces, declared once so a `--section` run can
// skip the whole module — this is the file that shells out to wrangler, which
// is nearly all of the suite's wall clock. Drift in either direction fails
// loud at use: a section added below but not here makes its filter match
// nothing, and a name listed here but renamed below runs the module and still
// matches nothing. Both end in "no section matched", which is a failure - but
// only for the person who typed that name, and it reads as their typo. The
// flagless run catches both directions in every module first (smoke.mjs,
// 'The checks modules declare the sections they run', since 2026-09-17).
const SECTIONS = ['D1 schema (scratch DB)', 'schema.sql self-sufficiency',
  'Data script conventions', 'SQL statement splitting', 'Documentation claims',
  'Skills stay true', 'Agents stay true', 'Rules stay true', 'Book surveys', 'Migration state',
  'What Pages will compile', 'Workflow actions are pinned'];

// Where wrangler keeps the local copy of one D1, under a --persist-to
// directory. The file name is miniflare's id for a Durable Object of that name,
// worked out from the database_id in wrangler.jsonc. That is wrangler's own
// business, so 'D1 schema (scratch DB)' holds this against a database wrangler
// has just made: the day the naming moves, that check says so.
function localD1File(persistTo, binding) {
  const config = readFileSync(join(repoRoot, 'wrangler.jsonc'), 'utf8');
  // The first match is production's; the preview environment's comes later.
  const id = config.match(new RegExp(`"binding":\\s*"${binding}",[^}]*?"database_id":\\s*"([^"]+)"`))?.[1] ?? '';
  const key = createHash('sha256').update('miniflare-D1DatabaseObject').digest();
  const hmac = (what) => createHmac('sha256', key).update(what).digest().subarray(0, 16);
  const name = hmac(id);
  return join(persistTo, 'v3', 'd1', 'miniflare-D1DatabaseObject',
    Buffer.concat([name, hmac(name)]).toString('hex') + '.sqlite');
}

// The migrations the developer's local database has recorded, or null when
// there is no such database: CI, a fresh worktree, or a file nothing has
// created a table in.
//
// OPENED READ-ONLY, and not through wrangler: `wrangler d1 execute` creates the
// database it does not find, writes to the one it does, and costs a spawn.
function localMigrations() {
  const file = localD1File(localD1Args('--local')[1] ?? join(repoRoot, '.wrangler', 'state'), 'DB');
  if (!existsSync(file)) return null;
  let db;
  try {
    db = new DatabaseSync(file, { readOnly: true });
    db.exec('PRAGMA busy_timeout = 30000');
    const tables = db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type = 'table' AND name NOT GLOB '_cf_*' AND name NOT GLOB 'sqlite_*'").get().n;
    if (tables === 0) return null;
    return { file, names: db.prepare('SELECT filename FROM schema_migrations ORDER BY filename').all().map((r) => r.filename) };
  } catch (err) {
    return { file, names: null, error: String(err.message) };
  } finally { db?.close(); }
}

export function run() {
if (!SECTIONS.some(wantSection)) return;
// ---------- 2. D1 schema ----------
// Runs against a database of its own, built from nothing in a temp directory
// and deleted at the end of the section, the way regression.mjs does it. Until
// 2026-12-31 this applied the schema to the developer's local database, so a
// test run changed what the next --local query there read. Every d1 execute
// call below names the scratch directory; checks/smoke-scratch-db.mjs reads
// this file to hold it to that. wrangler.jsonc is the root's, so each one
// executes from the repo root, not the app dir.
section('D1 schema (scratch DB)');

function wrangler(args) {
  // maxBuffer: a result set here can be large - the schema and citation
  // queries pull whole markdown columns back as JSON, which overruns
  // spawnSync's 1 MB default and truncates the output mid-parse.
  //
  // runWrangler: the global wrangler.js under node when there is one, which is
  // what `npx wrangler` ends up running anyway, about 3.3 s later on each spawn.
  return runWrangler(args, { timeout: 120000 });
}

// ── how long wrangler takes to START, before it does anything ──────────────
// `npx wrangler` resolves whatever is current - there is no package.json here
// and tests.yml says so in as many words: "NOT A VERSION PIN". That is a
// deliberate trade and this check is the other half of it.
//
// WHAT IT IS FOR, measured rather than imagined. On 2026-09-21 the globally
// installed wrangler was 4.114.0, which took **11.5 seconds to start** against
// 4.127.1's 1.2 - the same flags, the same machine, a no-op `--version`. The
// suite spawns wrangler once per `wrangler(` call regression reaches, so that
// version cost roughly 500 seconds per full local gate. Nothing reported it. It surfaced
// only because somebody timed a command by hand while looking for something
// else, and the symptom until then was "the tests feel slow".
//
// 7000ms is 4x what 4.145.0 does here called directly (~1,700ms, 2026-10-12)
// and well under the 11,500 the bad version did. A cold or busy machine has
// room; a version that regresses start-up the way 4.114.0 did does not. Through
// npx the same version reads ~5,100ms, so a machine with no global install has
// far less room under the same line. The threshold was set when npx read
// ~2,850ms and has not moved.
//
// LOCAL ONLY, and that is not a hedge. A GitHub runner resolves its own
// wrangler, its timings are nobody's to act on, and a required check that fails
// on a slow runner would be flaky in the one direction that gets a check
// deleted.
if (process.env.CI === 'true' || process.env.GITHUB_ACTIONS) {
  check('wrangler start-up is not timed in CI', true,
    'a runner resolves its own wrangler and its timings are not actionable here');
} else {
  // BEST OF TWO, and the second spawn is the whole point. A SINGLE reading
  // straddles this threshold on this machine: four failures on 2026-09-22 -
  // 9194, 9383, 10952 and 12435ms - across TWO sessions, against roughly 58
  // runs that passed, every one clearing on a re-run seconds later. One of
  // them passed 50 seconds after it failed. That is a ~7% misfire on a check
  // that blocks a required gate (`MACHINE-AUDIT` M25).
  //
  // A flap now has to hit BOTH spawns. The regression this exists for does
  // not care: 4.114.0 took ~11,500ms EVERY time, not once in fourteen. The
  // extra spawn costs ~2.6s and is paid only when the first reading is
  // already over the line, on a machine about to spawn wrangler ~25 more
  // times before this suite finishes.
  //
  // RAISING THE THRESHOLD INSTEAD WAS CONSIDERED AND IS WRONG: the observed
  // flap reached 12,435ms, which is ABOVE the ~11,500 this check was built to
  // catch, so any threshold clear of the flap band disarms it entirely.
  //
  // IT TIMES THE SPAWN THE SUITE MAKES, which since 2026-10-12 is the global
  // wrangler.js under node where there is one, and `npx wrangler` only where
  // there is not. Timing npx here while every later call skipped it would
  // measure npx's own 3.3 s and report it as wrangler's.
  const how = globalWranglerJs() ? 'the global wrangler.js under node' : 'npx wrangler';
  const time = () => {
    const startedAt = Date.now();
    const r = runWrangler(['--version'], { timeout: 120000 });
    return { ms: Date.now() - startedAt, out: (r.stdout || '').trim() };
  };
  const first = time();
  // A fast first reading is conclusive. Only a slow one buys a second opinion.
  const second = first.ms < 7000 ? null : time();
  const best = second && second.ms < first.ms ? second : first;
  const version = (best.out.match(/\d+\.\d+\.\d+/) || ['unknown'])[0];
  check('wrangler starts in under 7s', best.ms < 7000,
    `${best.ms}ms for a no-op --version through ${how}, best of ${second ? 2 : 1}, on wrangler ${version}. `
    + 'BOTH spawns were over the line, so this is not the transient straddle M25 measured - '
    + 'but re-run once before believing it. 4.145.0 starts in ~1,700ms here called directly and '
    + '~5,100ms through npx (2026-10-12), so 7000 is 4x the direct baseline and 1.4x the npx one. '
    + 'WHAT THE THRESHOLD IS FOR is a START-UP REGRESSION rather than a '
    + "broken install: 4.114.0 took ~11,500ms against 4.127.1's ~1,240, and this suite spawns "
    + 'wrangler ~25 times in regression alone, so that version cost ~500s per full local gate. '
    + 'The remedy is: npm i -g --allow-scripts=esbuild,workerd wrangler@latest. npm 12 blocks '
    + 'those postinstall scripts by default, and a wrangler whose workerd never unpacked installs '
    + 'cleanly and then fails the NEXT check, not this one.');
}

const scratch = mkdtempSync(join(tmpdir(), 'cc-smoke-'));
let migQuery;
try {
const apply = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', scratch, '--file', 'db/schema.sql']);
check('schema applies cleanly', apply.status === 0, (apply.stderr || apply.stdout || '').slice(-500));
check('and wrangler keeps it in the file Migration state looks for', existsSync(localD1File(scratch, 'DB')),
  'localD1File() no longer names the file wrangler makes, so Migration state cannot find the local database');

// SQL goes through a temp file — a quoted --command string doesn't survive the Windows shell.
const readDb = (stmts) => {
  const file = join(scratch, 'smoke-check.sql');
  writeFileSync(file, stmts.join('\n') + '\n');
  return wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', scratch, '--json', '--file', file]);
};
const checkSql = "SELECT (SELECT count(*) FROM sqlite_master WHERE type='table' AND name IN ('campaigns','characters','journal_entries','level_history','gear','character_items')) AS cc_tables, (SELECT count(*) FROM sqlite_master WHERE type='table' AND name IN ('imported_classes','skills','spells','psionic_powers')) AS catalog_tables, (SELECT count(*) FROM sqlite_master WHERE type='table' AND name='catalog_redirects') AS redirect_table, (SELECT count(*) FROM sqlite_master WHERE type='table' AND name='character_drafts') AS draft_table, (SELECT count(*) FROM pragma_table_info('spells') WHERE name='system') AS spells_system, (SELECT count(*) FROM sqlite_master WHERE type='table' AND name IN ('import_sessions','import_staged')) AS stale_import_tables, (SELECT count(*) FROM sqlite_master WHERE type='table' AND name='items') AS stale_items_table, (SELECT sql FROM sqlite_master WHERE name='character_items') AS ci_ddl;";
const migSql = 'SELECT filename FROM schema_migrations ORDER BY filename;';

// BOTH READ-ONLY QUERIES AGAINST DB, IN ONE SPAWN (since 2026-10-12). This one
// and 'Migration state' far below each used to start their own wrangler, at
// about 1.7 s apiece, to read the same database. 'Migration state' reads this
// answer only where there is no local database. A --file with two statements
// comes back as two result blocks in order, and each is handed on in the shape
// its own spawn returned, so nothing below reads differently.
//
// WHAT MOVED: the migration read now happens HERE, before the re-apply at the
// end of this section rather than after it. Measured 2026-10-12 on an empty
// local database: 82 rows after one apply and the same 82 after two. Every
// write schema.sql makes to that table is INSERT OR IGNORE, so a second apply
// can only add a row the first one failed to, and a schema.sql that needs two
// applies to record a migration is a defect this position reports and the old
// one hid.
//
// A FAILED STATEMENT TAKES THE WHOLE FILE WITH IT: wrangler prints one error
// object and no blocks. So anything short of two blocks falls back to the two
// spawns this replaced, and a database with no schema_migrations still fails
// 'schema_migrations is queryable' alone instead of every check in this
// section.
const both = readDb([checkSql, migSql]);
let blocks = null;
try { blocks = JSON.parse(both.stdout); } catch { /* falls back below */ }
const together = both.status === 0 && Array.isArray(blocks) && blocks.length === 2;
const query = together ? { stdout: JSON.stringify([blocks[0]]) } : readDb([checkSql]);
migQuery = together ? { stdout: JSON.stringify([blocks[1]]) } : readDb([migSql]);
let row = null;
try { row = JSON.parse(query.stdout)[0].results[0]; } catch { /* fall through to checks */ }
check('all 6 character-creator tables exist', row?.cc_tables === 6, query.stdout?.slice(-300));
// MediaVault's table used to sit in this database, and this line held that it
// survived the character creator's schema. Since 2026-09-25 it lives in the
// tools group's own database (groups.json), so the same question is asked
// there: the tools schema applies to DB_TOOLS, and media_items is in it.
const toolsApply = wrangler(['d1', 'execute', 'DB_TOOLS', '--local', '--persist-to', scratch, '--file', 'db/schema-tools.sql']);
check('the tools schema applies to its own database', toolsApply.status === 0,
  (toolsApply.stderr || toolsApply.stdout || '').slice(-500));
const toolsSql = join(scratch, 'smoke-tools.sql');
writeFileSync(toolsSql, "SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name = 'media_items';\n");
const toolsQuery = wrangler(['d1', 'execute', 'DB_TOOLS', '--local', '--persist-to', scratch, '--json', '--file', toolsSql]);
let toolsRow = null;
try { toolsRow = JSON.parse(toolsQuery.stdout)[0].results[0]; } catch { /* checked below */ }
check('and media_items is in it', toolsRow?.n === 1, toolsQuery.stdout?.slice(-300));
check('class + catalog tables exist', row?.catalog_tables === 4, query.stdout?.slice(-300));
check('catalog_redirects exists', row?.redirect_table === 1, query.stdout?.slice(-300));
check('character_drafts exists', row?.draft_table === 1, query.stdout?.slice(-300));
check('spells carries a system column',
  row?.spells_system === 1, query.stdout?.slice(-300));

// 041 dropped the in-app importer's two staging tables. Checked the same way
// the `items` rename is checked below: a drop is only done when the old thing
// is GONE, and a schema.sql that still created them would show up right here.
check('the retired importer\'s staging tables are gone',
  row?.stale_import_tables === 0, query.stdout?.slice(-300));

// The rename must leave nothing behind. A surviving `items` alongside `gear`
// means schema.sql created an empty gear table on an un-migrated database.
check('no stale `items` table remains', row?.stale_items_table === 0,
  'both items and gear exist — db/schema.sql creates the old table again');

// SQLite rewrites REFERENCES in dependent tables on rename, but only with
// legacy_alter_table off. Assert it rather than trusting the default.
// It quotes the new name — the DDL reads REFERENCES "gear"(id) — so the
// identifier may or may not be wrapped.
check('character_items foreign key follows the rename',
  /REFERENCES\s+["'`[]?gear["'`\]]?\s*\(/i.test(row?.ci_ddl || ''),
  'character_items still references items — the foreign key did not follow');

// Re-applying must be a no-op (every statement is IF NOT EXISTS).
const reapply = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', scratch, '--file', 'db/schema.sql']);
check('schema is idempotent (re-apply is clean)', reapply.status === 0, (reapply.stderr || '').slice(-300));
} finally {
  // Retries: on Windows workerd can hold a file here for a moment after exit.
  try { rmSync(scratch, { recursive: true, force: true, maxRetries: 20, retryDelay: 150 }); }
  catch { /* the check below reports it */ }
}
check('the scratch database is deleted afterwards', !existsSync(scratch), scratch);

// ---------- 3. schema.sql is self-sufficient ----------
// A database built from db/schema.sql ALONE must already be current. Section 4
// cannot show that: it reads the developer's local database, which has had the
// migrations applied to it by hand, so it reports "current" no matter what
// schema.sql says. That gap shipped — 020 and 021 added `isp_note`/`ppe_note`
// and neither the column nor its guarded seed line was ever mirrored here, so
// a fresh environment built the documented way came up without them and the
// wizard's very first call (`/catalogs`, which selects both) 500'd.
//
// Text checks, deliberately: they read the files the way a new environment
// would, and they hold even where there is no local D1 to apply them to.
section('schema.sql self-sufficiency');

// Once per group database (d1-query-lib.mjs groupDatabases): Palladium's is
// db/schema.sql with db/migrations/*.sql, and a group whose tables have moved
// has db/schema-<group>.sql with db/migrations/<group>/*.sql. The same rules
// hold for each; a label names the group when it is not Palladium.
for (const g of groupDatabases(repoRoot)) {
  const label = g.group === 'palladium' ? '' : `${g.group}: `;
  const schemaSql = readFileSync(join(repoRoot, g.schema), 'utf8');
  const migrationFiles = existsSync(join(repoRoot, g.migrations))
    ? readdirSync(join(repoRoot, g.migrations)).filter((f) => f.endsWith('.sql')).sort()
    : [];

  // The CREATE body for one table, comments stripped, so a column named only in
  // prose does not count as declared.
  function createdColumns(table) {
    const m = schemaSql.match(
      new RegExp('CREATE TABLE IF NOT EXISTS ' + table + '\\s*\\(([\\s\\S]*?)\\n\\);')
    );
    if (!m) return null;
    return new Set(
      m[1].replace(/--[^\n]*/g, '')
        .split('\n')
        .flatMap((line) => [...line.matchAll(/(?:^|,)\s*(\w+)\s+(?:TEXT|INTEGER|REAL|BLOB|NUMERIC)/g)])
        .map((mm) => mm[1])
    );
  }

  const missingColumns = [];
  const missingSeeds = [];
  for (const file of migrationFiles) {
    const sql = readFileSync(join(repoRoot, g.migrations, file), 'utf8').replace(/--[^\n]*/g, '');
    for (const m of sql.matchAll(/ALTER TABLE (\w+) ADD COLUMN (\w+)/gi)) {
      const cols = createdColumns(m[1]);
      if (cols && !cols.has(m[2])) missingColumns.push(`${m[1]}.${m[2]} (${file})`);
    }
    if (!schemaSql.includes(`'${file}'`)) missingSeeds.push(file);
  }

  check(label + 'every migrated column is also in a schema.sql CREATE', missingColumns.length === 0,
    'missing from schema.sql: ' + missingColumns.join(', ') +
    ' — a database built from ' + g.schema + ' alone would not have it');

  check(label + 'every migration has a guarded seed line in schema.sql', missingSeeds.length === 0,
    'no seed line for: ' + missingSeeds.join(', ') +
    ' — a fresh database would report itself un-migrated');

  // The guard has to test the schema feature, never insert unconditionally: on an
  // existing database every CREATE above it is skipped, so an unguarded row would
  // mark an un-migrated database as migrated. That is the lie the table exists to
  // prevent, and it is invisible until someone trusts the record. A migration
  // that DROPS something is guarded by its absence, WHERE NOT EXISTS (085).
  //
  // The guard is looked for in the seed's OWN statement, from its filename to
  // its `;`. This read the next 400 characters until 2026-12-29, which run on
  // into the following seed, so 60 of the 95 seeds in db/schema.sql could lose
  // their guard and pass on a neighbour's.
  const seedStatements = statements(schemaSql).filter((st) => /\bINTO schema_migrations\b/i.test(st));
  const unguarded = [];
  let judged = 0;
  for (const f of migrationFiles) {
    const own = seedStatements.filter((st) => st.includes(`'${f}'`));
    if (!own.length) continue;
    judged++;
    if (!own.every((st) => /\bWHERE (?:NOT )?EXISTS\b/.test(st.slice(st.indexOf(`'${f}'`))))) unguarded.push(f);
  }
  // A seed the filter above does not recognise would be skipped, not failed, so
  // the number judged is held to the number of migrations, and to at least one.
  check(label + `every seed line was judged (${judged})`,
    judged > 0 && judged === migrationFiles.length,
    `${judged} seed statements found for ${migrationFiles.length} migrations`);
  check(label + 'every seed line is guarded by a schema feature', unguarded.length === 0,
    'unguarded seed line for: ' + unguarded.join(', '));

  // Two sessions on two branches each take the next free number, both pull
  // requests pass on their own, and main ends up holding two 085s. That is
  // caught by checks/sequence-numbers.mjs ('no two migrations share a number,
  // across every group folder'), which reads every group's folder at once.
}

section('Data script conventions');

// Data scripts (apps/character-creator/db/*.sql) are not migrations - they
// change rows, not schema - but they had the same hole migrations used to:
// nothing recorded which had been run where. Migration 024 added the log and
// every script now ends by writing itself into it. These checks keep that
// true, because a footer copy-pasted with the previous file's name records a
// run of the wrong script and looks completely fine.
const dataScriptDir = join(appDir, 'db');
const dataScripts = readdirSync(dataScriptDir).filter((f) => f.endsWith('.sql')).sort();
check('data scripts found on disk', dataScripts.length > 0, 'apps/character-creator/db/ is empty');

const unrecorded = [];
const misnamed = [];
const notAscii = [];
const hasCr = [];
for (const f of dataScripts) {
  const raw = readFileSync(join(dataScriptDir, f));
  // The same pre-flight scripts/d1-apply.mjs enforces. A file that fails it is
  // a file the documented tool refuses to apply, which is worth knowing here
  // rather than at the moment you are trying to ship a correction.
  if (raw.includes(0x0d)) hasCr.push(f);
  if (raw.some((b) => b > 0x7f)) notAscii.push(f);

  const sql = raw.toString('utf8');
  const recorded = [...sql.matchAll(/INSERT INTO data_script_runs \(filename\) VALUES \('([^']+)'\)/g)]
    .map((m) => m[1]);
  if (!recorded.length) unrecorded.push(f);
  else if (!recorded.includes(f)) misnamed.push(`${f} records '${recorded.join(", ")}'`);
}

check('every data script records its own run', unrecorded.length === 0,
  'no data_script_runs footer in: ' + unrecorded.join(', '));
check('no data script records another script\'s name', misnamed.length === 0,
  misnamed.join('; ') + ' — a copy-pasted footer logs the wrong script');
check('every data script is pure ASCII', notAscii.length === 0,
  'non-ASCII in: ' + notAscii.join(', ') + ' — scripts/d1-apply.mjs refuses these in EXECUTABLE SQL '
  + '(this check is stricter and covers comments too), and '
  + 'wrangler on Windows has turned them into mojibake in production');
check('no data script carries a CR', hasCr.length === 0,
  'CRLF in: ' + hasCr.join(', ') + ' — the .gitattributes *.sql rule pins LF');

// ── the z- tier is a unary counter, and this is its ceiling ─────────────────
// A data script that must run after everything else takes a `z` prefix, and one
// that must run after THAT takes another.
// `apps/character-creator/docs/operations.md` documents the tiers a row each and
// they reach SEVENTEEN z's. The mechanism works; what it does not have is an
// end, and every new last-running script costs one more `z` plus one more row
// of that table.
//
// So the counter stops here. Anything that needs to sort after every `z` tier
// takes `~NNN-` instead: `~` is U+007E and `z` is U+007A, so a `~` prefix sorts
// after any number of z's and gives a NUMERIC counter with room left, which is
// what the z's were standing in for.
//
// WHY THAT IS SAFE HERE, checked rather than assumed: every script that orders
// these files uses JavaScript's own `.sort()` — `scripts/build-local-d1.mjs`
// (which `test/regression.mjs` step [1/7] builds from), `scripts/rebuild-local.mjs`,
// `scripts/repo-vs-live.mjs` and `scripts/d1-apply.mjs` (which re-globs a
// directory itself rather than trusting the shell) among them;
// `grep -n "sort()" scripts/*.mjs` finds the rest.
// That is UTF-16 code-unit order and it does not read a locale, so `~` after `z`
// holds on every machine and in CI. A shell glob WOULD be locale-sensitive; none
// of these depend on one.
const zDepth = (f) => (f.match(/^z+/) || [''])[0].length;
const overDeep = dataScripts.filter((f) => zDepth(f) > 17);
check('no data script carries an eighteenth z', overDeep.length === 0,
  overDeep.join(', ') + ' — the z- counter stops at seventeen. A file that has to '
  + 'sort after every z tier takes `~NNN-` instead; see the last row of the '
  + 'ordering table in apps/character-creator/docs/operations.md');

// `~` (0x7E) sorts after `z` (0x7A) in the code-unit order `.sort()` uses, so a
// `~NNN-` file sorts after every z- tier. That is a property of the character
// set, not of this repo, and no check here pins it: one did until 2026-10-22,
// sorting four literals it had typed itself, and could not fail.

// The same two rules across EVERY .sql in the repo, not just the data scripts.
// db/seed-catalogs.sql carried six em-dashes inside class markdown and is the
// FIRST file a new environment applies, so a mangled character there would be
// baked into every class it seeds. Nothing was checking it.
//
// Comments are exempt on purpose. Checking whole files made d1-apply refuse 11
// of this repo's own migrations over em-dashes in prose, and a guard that
// rejects the files it is documented to apply does not survive contact.
//
// db/ is walked to the bottom: each group's migrations have a folder of their
// own under db/migrations/, and a flat list of folders never read them.
{
  const sqlUnder = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? sqlUnder(join(dir, e.name)) : e.name.endsWith('.sql') ? [join(dir, e.name)] : []);
  const files = [...sqlUnder(join(repoRoot, 'db')), ...sqlUnder(join(appDir, 'db'))];
  const badAscii = [];
  const badCr = [];
  for (const path of files) {
    const f = relative(repoRoot, path).replaceAll('\\', '/');
    const buf = readFileSync(path);
    if (buf.includes(0x0d)) badCr.push(f);
    const code = stripComments(buf.toString('utf8'));
    if ([...code].some((ch) => ch.codePointAt(0) > 0x7f)) badAscii.push(f);
  }
  check('every .sql file was inspected', files.length > 80, 'only ' + files.length + ' seen');
  // The floor above is met by the data scripts alone, so it cannot notice a
  // group's folder going unread. This can.
  const unreadGroups = groupDatabases(repoRoot).map((g) => g.migrations)
    .filter((m) => !files.some((path) => dirname(path) === join(repoRoot, m)));
  check('every group\'s migrations folder was inspected', unreadGroups.length === 0,
    'no .sql read from: ' + unreadGroups.join(', '));
  check('no .sql has non-ASCII in executable SQL', badAscii.length === 0,
    badAscii.join(', ') + ' — splice it: \'a \' || char(8212) || \' b\'');
  check('no .sql carries a CR', badCr.length === 0, badCr.join(', '));
}

section('SQL statement splitting');

// scripts/d1-apply.mjs replays a data script's own verification SELECTs after a
// remote apply, because --remote --file goes to D1's import endpoint and returns
// aggregate counts with no result sets. Getting the split wrong is invisible in
// the apply - the rows land either way - and only shows up as a read-back that
// silently never happened.
//
// The first version of this shipped broken: it returned the SELECTs across the
// several lines they are written on, and `--command` TRUNCATES AT THE FIRST
// NEWLINE and reports the remainder as `incomplete input: SQLITE_ERROR`. That
// reads like malformed SQL in the script rather than a mangled argument, so the
// single-line property is the one worth pinning hardest.
check('a replayed SELECT is single-line', (() => {
  const sql = "SELECT a,\n       b\n  FROM t;";
  return trailingSelects(sql).every((x) => !x.includes('\n'));
})());

// Collapsing blindly would rewrite the data a query matches on. Class markdown
// cites gear as `item_id: "slug"`, and these read-backs match on that string.
check('collapsing does not touch string literals',
  collapseWhitespace("SELECT  instr(m, 'item_id:  \"x\"')  FROM t")
    === "SELECT instr(m, 'item_id:  \"x\"') FROM t");

check('a semicolon inside a literal does not split a statement',
  statements("UPDATE t SET x = 'a;b'; SELECT 1;").length === 2);

// SQL escapes a quote by doubling it; a state machine that misses that ends the
// literal early and starts splitting on punctuation inside it.
check('a doubled quote does not end a literal',
  statements("SELECT 'it''s; fine' AS x; SELECT 2;").length === 2);

check('a -- inside a literal is not a comment',
  statements("SELECT 'a--b' AS x;")[0].includes('a--b'));

// q.mjs --batch runs a whole file's statements as ONE --command, so every
// statement — not just the SELECTs trailingSelects() keeps — must come out
// single-line and terminated, or the join truncates at the first newline and
// every statement after it silently never runs.
check('a batch keeps every statement, single-line and terminated', (() => {
  const b = batchStatements("SELECT a,\n       b\n  FROM t;\nUPDATE t SET x = 'a;b';");
  return b.length === 2 && b.every((x) => !x.includes('\n') && /;$/.test(x))
    && /^UPDATE/.test(b[1]) && b[1].includes("'a;b'");
})());

// A SELECT inside an UPDATE's guard belongs to that UPDATE. Replaying it alone
// would be meaningless, and replaying anything that is not a SELECT would make
// a read-back into a second write.
check('a SELECT inside an UPDATE guard is not replayed',
  trailingSelects('UPDATE g SET a = 1 WHERE (SELECT count(*) FROM h) = 4; SELECT 9 AS r;').length === 1);

check('only SELECTs are ever replayed', (() => {
  const sql = readFileSync(join(appDir, 'db', 'retire-orphan-gear-stubs.sql'), 'utf8');
  return trailingSelects(sql).every((t) => /^select\b/i.test(t));
})());

// Every data script's own read-back must survive the round trip. This is the
// check that would have caught the shipped bug.
{
  const dir = join(appDir, 'db');
  const offenders = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql'))) {
    for (const st of trailingSelects(readFileSync(join(dir, f), 'utf8'))) {
      if (st.includes('\n') || !/;$/.test(st)) offenders.push(f);
    }
  }
  check('every data script replays as single-line, terminated SQL',
    offenders.length === 0, offenders.join(', '));
}

section('Documentation claims');

// Three checks for three ways the docs went wrong in one session. All of them
// read the repo rather than the database, so they cost nothing.

// ---- 1. A column claimed for a table that does not have it ----------------
// The README said "All catalogs carry `source`". `gear` never has - it uses a
// STUB marker in its description instead; class-check generates the SQL.
// A query written from that sentence was rejected by production.
//
// The rule that catches it: inside a data-model row for table X, a backticked
// name that IS a column on some OTHER table but not on X is a misplaced claim.
// Names that are columns nowhere are skipped - those are JSON keys inside JSON
// columns (`iq_bonus`, `gained_at_level`), which the tables document on purpose.
{
  const schemaText = readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8');
  const columnsOf = {};
  for (const m of schemaText.matchAll(/CREATE TABLE IF NOT EXISTS (\w+)\s*\(([\s\S]*?)\n\);/g)) {
    const cols = new Set();
    for (const line of m[2].replace(/--[^\n]*/g, '').split('\n')) {
      const c = line.match(/^\s*(\w+)\s+(?:TEXT|INTEGER|REAL|BLOB|NUMERIC)/);
      if (c) cols.add(c[1]);
    }
    columnsOf[m[1]] = cols;
  }
  const everyColumn = new Set(Object.values(columnsOf).flatMap((s2) => [...s2]));
  const readmeText = readFileSync(join(appDir, 'README.md'), 'utf8');

  const misplaced = [];
  for (const row of readmeText.matchAll(/^\| `([a-z_]+)` \|(.*)\|$/gm)) {
    const table = row[1];
    if (!columnsOf[table]) continue;                    // not a table row
    for (const cell of row[2].matchAll(/`([a-z_]{3,})`/g)) {
      const name = cell[1];
      if (columnsOf[table].has(name)) continue;         // correct
      if (columnsOf[name]) continue;                    // naming another table
      if (!everyColumn.has(name)) continue;             // a JSON key, not a column
      misplaced.push(`${table} row claims \`${name}\``);
    }
  }
  check('no data-model row claims a column its table lacks', misplaced.length === 0,
    misplaced.join('; ') + ' — that name is a column on a different table');
}

// ---- 2. Every internal markdown link resolves ----------------------------
// 23 files linking to each other by relative path and to their own headings.
// A renamed section leaves a link that looks fine and goes nowhere.
{
  // GitHub's rule rather than an approximation of it: render the heading,
  // downcase, delete everything that is not a letter, digit, space or hyphen,
  // then replace EACH remaining space with one hyphen.
  //
  // The `\s+` this used to end with was the bug. A heading of the form
  // `### R4 - medium - Title`, written here with em dashes, loses them to the
  // delete step and keeps the two spaces that surrounded each - so GitHub emits
  // `r4--medium--title` while a collapsing rule emits `r4-medium-title`. The
  // two agree on ordinary prose, which is why every anchor in the repo worked
  // and why this stayed hidden until a finding tried to link to a finding and
  // put a red link on main for a few minutes.
  //
  // Backticks and asterisks are deleted first because they are MARKUP: GitHub
  // slugs the RENDERED heading, where a code span and a bold run have already
  // become their contents. An underscore is NOT markup here - GFM does not
  // parse emphasis inside a word, so `text_layer` renders literally and GitHub
  // keeps the underscore. Stripping it was a second, quieter disagreement.
  const slug = (h) => h.trim().toLowerCase().replace(/[`*]/g, '')
    .replace(/[^\w\s-]/g, '').replace(/\s/g, '-');
  const docs = [];
  const walkMd = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (['.git', '.wrangler', 'node_modules'].includes(e.name)) continue;
      const full = join(dir, e.name);
      if (e.isDirectory()) walkMd(full);
      else if (e.name.endsWith('.md')) docs.push(full);
    }
  };
  walkMd(repoRoot);
  const anchorsOf = (text) =>
    new Set([...text.matchAll(/^#{1,6}\s+(.*)$/gm)].map((m) => slug(m[1])));

  const broken = [];
  for (const doc of docs) {
    const text = readFileSync(doc, 'utf8');
    const own = anchorsOf(text);
    const base = dirname(doc);
    for (const m of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
      const target = m[1].trim();
      if (/^(https?:|mailto:)/.test(target)) continue;
      const [path, frag] = target.split('#');
      const rel = doc.slice(repoRoot.length + 1).replace(/\\/g, '/');
      if (!path) {
        if (frag && !own.has(frag)) broken.push(`${rel} -> #${frag}`);
        continue;
      }
      const full = join(base, path);
      if (!existsSync(full)) { broken.push(`${rel} -> ${target}`); continue; }
      if (frag && full.endsWith('.md') && !anchorsOf(readFileSync(full, 'utf8')).has(frag)) {
        broken.push(`${rel} -> ${target}`);
      }
    }
  }
  check(`all internal markdown links resolve (${docs.length} files)`,
    broken.length === 0, broken.slice(0, 6).join('; '));
}

// ---- 3. SETUP.md's endpoint count ----------------------------------------
// It said ~20 where there were 35. The same drift the README's table count
// check exists for, one file over.
{
  const setup = readFileSync(join(repoRoot, 'SETUP.md'), 'utf8');
  const countEndpoints = (dir) => readdirSync(dir, { withFileTypes: true })
    .reduce((n, e) => e.isDirectory()
      ? n + (e.name === '_lib' ? 0 : countEndpoints(join(dir, e.name)))
      : n + (e.name.endsWith('.js') ? 1 : 0), 0);
  const actual = countEndpoints(join(repoRoot, 'functions', 'api', 'character-creator'));
  const stated = setup.match(/(~?\d+) endpoints \+ _lib/);
  check('SETUP.md states the endpoint count', !!stated);
  check('and it matches the routing tree',
    !!stated && parseInt(stated[1].replace('~', ''), 10) === actual,
    stated ? `SETUP says ${stated[1]}, there are ${actual}` : '');
}

// ---- 4. The README's tree must not enumerate the checks modules -----------
// It used to list TWO of them, and the second with a `└──`, which in a tree
// drawn with box characters is the mark for "last in this directory". There
// were eight more. A reader counting modules from that tree was off by eight,
// and the two it named were simply the two that existed when it was written.
//
// The remedy is the one this repo keeps arriving at: stop enumerating. The
// machine's own CLAUDE.md names no skill and no agent, and the repo CLAUDE.md
// points at `.claude/agents/` without listing the agents in it. This is that
// rule for the checks directory, which had grown the fastest of the three.
//
// Deliberately NOT a count check. "The README states how many modules there
// are" would be a number to keep in step, which is the failure one line up.
// The assertion is that it names none, which cannot go stale.
{
  const readmeText = readFileSync(join(appDir, 'README.md'), 'utf8');
  const moduleFiles = readdirSync(join(appDir, 'test', 'checks'))
    .filter((f) => f.endsWith('.mjs'));
  check('there are checks modules to look for', moduleFiles.length > 0);

  // SCOPED TO THE TREES, not to the whole file. This landed file-wide in #1218
  // on the reading that "the block has no machine-readable bounds", and that
  // was simply wrong: both trees are fenced code blocks, and a fence is a
  // bound. File-wide, this would have refused a perfectly good sentence
  // elsewhere in the README explaining what one module does - which is a check
  // picking a fight it has no stake in.
  //
  // A tree is a fenced block containing box-drawing characters. There are two
  // (the app layout and the scripts list) and the count is not asserted,
  // because a third would be fine and this check has no opinion about it.
  const trees = [];
  {
    const lines = readmeText.split(/\r?\n/);
    let open = null;
    lines.forEach((l, i) => {
      if (!/^```/.test(l)) return;
      if (open === null) { open = i + 1; return; }
      const body = lines.slice(open, i);
      if (body.some((x) => /[├└│]/.test(x))) trees.push(body.join('\n'));
      open = null;
    });
  }
  check('the README has at least one file tree to check', trees.length > 0,
    'no fenced block carried box-drawing characters — has the tree been reformatted?');

  const treeText = trees.join('\n');
  const named = moduleFiles.filter((f) => treeText.includes(f));
  check('no README file tree names an individual checks module',
    named.length === 0,
    named.join(', ') + ' — the tree points at `ls test/checks/` instead, because a '
    + 'list there goes stale the next time a module lands. See the note above the tree. '
    + 'Prose outside the trees may name whatever it likes.');
}

section('Skills stay true');

// Skills are instructions with no runtime, so they rot silently. Migration 024
// added the data_script_runs footer and made the smoke test require it; the
// class-import skill's template kept teaching the old shape for hours, and
// anyone following it produced a script that failed the build immediately.
//
// These checks tie the skills to the things they describe.
{
  const skillsDir = join(repoRoot, '.claude', 'skills');
  const skills = existsSync(skillsDir)
    ? readdirSync(skillsDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
    : [];
  check('skills are present', skills.length > 0, 'no .claude/skills/*');

  const badPaths = [];
  const badChecks = [];
  const noFrontmatter = [];
  // EVERY check file, not just smoke.mjs. The checks used to all live in one
  // file; splitting them moved half out from under this scan, and this check
  // failed the moment they did - correctly, since a skill quoting a check name
  // it can no longer find is exactly what it exists to catch.
  const checkFiles = [join(appDir, 'test', 'smoke.mjs'),
    ...readdirSync(join(appDir, 'test', 'checks'))
      .filter((f) => f.endsWith('.mjs'))
      .map((f) => join(appDir, 'test', 'checks', f))];
  const smokeSelf = checkFiles.map((f) => readFileSync(f, 'utf8')).join('\n');

  for (const name of skills) {
    const dir = join(skillsDir, name);
    const files = [];
    const walkSkill = (d) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const full = join(d, e.name);
        if (e.isDirectory()) walkSkill(full);
        else files.push(full);
      }
    };
    walkSkill(dir);

    const main = join(dir, 'SKILL.md');
    if (!existsSync(main)) { noFrontmatter.push(name + ' (no SKILL.md)'); continue; }
    const md = readFileSync(main, 'utf8');
    if (!/^---[\s\S]*?\nname:\s*\S+[\s\S]*?\ndescription:\s*\S+[\s\S]*?\n---/.test(md)) {
      noFrontmatter.push(name);
    }

    for (const f of files) {
      const text = readFileSync(f, 'utf8');
      const rel = f.slice(repoRoot.length + 1).replace(/\\/g, '/');

      // A repo path a skill tells you to open must exist.
      for (const m of text.matchAll(/`((?:db|scripts|apps|functions|shared|docs)\/[A-Za-z0-9_./-]+\.(?:js|mjs|sql|md|json|css|html))`/g)) {
        // Skip placeholders and elisions: NNN-kebab.sql, <id>.sql, api/.../x.js
        if (/\.\.\.|NNN|<|>|\*/.test(m[1])) continue;
        if (!existsSync(join(repoRoot, m[1]))) badPaths.push(`${rel} -> ${m[1]}`);
      }

      // A smoke-check name a skill quotes must still be one.
      for (const m of text.matchAll(/`(every [a-z][^`]{12,})`/g)) {
        if (!smokeSelf.includes(m[1])) badChecks.push(`${rel} -> "${m[1]}"`);
      }
    }
  }

  check('every SKILL.md has name/description frontmatter', noFrontmatter.length === 0,
    noFrontmatter.join(', '));
  check('every repo path a skill names exists', badPaths.length === 0,
    badPaths.slice(0, 6).join('; '));
  // Pruning stale branches is configuration, not a step anyone performs:
  // `remote.origin.prune` makes every fetch do it, and `gh pr merge
  // --delete-branch` removes both copies of the branch. The four-command
  // version was in this skill for months and was re-run by hand every few
  // PRs, which is the tell that it should have been config all along.
  //
  // Only RUNNABLE lines are examined. The skill discusses the old commands in
  // prose to explain why they are gone, and that prose must stay legal.
  // `skills` holds directory names, not paths.
  const shipPr = skills.includes('ship-pr')
    ? join(skillsDir, 'ship-pr', 'SKILL.md') : null;
  if (shipPr && existsSync(shipPr)) {
    const text = readFileSync(shipPr, 'utf8');
    // \r? because this file is CRLF. Without it the match found nothing,
    // `fenced` came back empty, and the NEGATIVE check below passed on an
    // empty string — a green tick proving nothing at all. The length
    // guard is here so that cannot happen quietly again.
    const fenced = [...text.matchAll(/```bash\r?\n([\s\S]*?)```/g)]
      .map((m) => m[1]).join('\n');
    check('the ship-pr skill has runnable commands to examine',
      fenced.length > 0,
      'no bash fences matched, so every check below would pass vacuously');
    check('ship-pr no longer tells anyone to prune by hand',
      !/git fetch --prune/.test(fenced) && !/git push origin --delete/.test(fenced),
      'a runnable line still teaches the manual dance');
    check('and merges with --delete-branch instead',
      /gh pr merge[^\n]*--delete-branch/.test(fenced),
      'without it the branch survives on GitHub and locally');
    check('and records the one-time config a fresh clone needs',
      fenced.includes('git config remote.origin.prune true'),
      'the setting lives per clone, so a checkout without it silently accumulates refs');
  }

  check('every smoke check a skill quotes still exists', badChecks.length === 0,
    badChecks.slice(0, 6).join('; ') + ' — a renamed check leaves the skill lying');

  // The data-script template must satisfy the conventions the smoke test
  // enforces on the scripts it produces, or it teaches a failing shape.
  const tpl = join(skillsDir, 'class-import', 'reference', 'data-script.sql');
  if (existsSync(tpl)) {
    const t = readFileSync(tpl, 'utf8');
    check('the data-script template records a run',
      /INSERT INTO data_script_runs \(filename\) VALUES/.test(t),
      'reference/data-script.sql would produce a script the smoke test rejects');
  }
}

// ---------- 3a. Book surveys ----------
// INGESTION-AUDIT F21: the survey moved out of the gitignored .cache/ and into
// apps/character-creator/docs/surveys/, so the ledger the skills call durable
// state can survive this machine. Three checks, and the shapes they are NOT.
//
// NOT CHECKED, deliberately: that a cached book HAS a survey. The caches are
// gitignored and a clean clone has none, so such a check could only fail on the
// machines that matter - F10 says this outright, and F21 keeps it. This is a
// relocation, not a new gate.
// ---------------------------------------------------------------------------
section('Agents stay true');

// An agent file is instructions with no runtime, exactly like a skill - and
// unlike a skill, nothing here opened one until SKILL-AUDIT F51.
// instruction-paths.mjs pins the absolute paths inside them, and does not
// open an agent file to ask
// whether it is well formed. So a name: that disagrees with the filename, a
// malformed tools: line, or frontmatter that does not parse all reach the
// harness instead of the suite - and the harness reports them mid-task, in the
// session that needed the agent.
//
// DERIVED FROM THE DIRECTORY, AND NO COUNT IS ASSERTED. The same rule the
// documentation-claims block states for the checks modules: the directory is
// the list, and the repo CLAUDE.md points at it without listing what is in it. A
// check that knows how many there are is one more thing to keep in step.
//
// The tools: check is SHAPE ONLY, and deliberately. There is no roster of
// valid tool names anywhere in this repo to validate against - the only tool
// names on disk are the ones these five files already use - so a membership
// check would have to carry its own hand-written list of somebody else's
// vocabulary, which is the staleness shape this module keeps refusing. Shape
// catches what actually breaks: an empty or malformed line.
{
  const agentsDir = join(repoRoot, '.claude', 'agents');
  const agentFiles = existsSync(agentsDir)
    ? readdirSync(agentsDir).filter((f) => f.endsWith('.md'))
    : [];
  check('agent files are present to check', agentFiles.length > 0,
    'no .claude/agents/*.md - every check below would pass vacuously');

  const noFrontmatter = [];
  const missingField = [];
  const nameMismatch = [];
  const badTools = [];

  // One file's text in, what is wrong with it out, so the fixtures below can
  // feed it frontmatter no real agent file should ever hold.
  const judgeAgent = (file, text) => {
    // \r? because these files are CRLF. Without it the block never matches,
    // every list below stays empty, and three checks go green on nothing -
    // the vacuous pass the ship-pr fence check above exists to prevent.
    const block = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
    if (!block) return { noFrontmatter: true };
    const front = block[1];
    // null when the line is absent, '' when it is there and empty.
    const field = (k) => {
      const hit = new RegExp('^' + k + ':[ \\t]*(.*?)[ \\t]*$', 'm').exec(front);
      return hit ? hit[1] : null;
    };

    const name = field('name');
    const description = field('description');
    const tools = field('tools');

    if (!name || !description) return { missingField: true };
    return {
      // The harness spawns by the name field; the filename is how a person finds
      // the file. A disagreement means the agent someone edits is not the agent
      // that runs.
      nameMismatch: name !== file.replace(/\.md$/, '') ? name : null,
      // tools: is optional - an agent without one inherits everything. When it
      // is present it is a comma-separated list of bare tool names, and an
      // empty line is an error: it reads as "no tools" to a person, and nobody
      // can tell whether that or an omitted line was meant.
      badTools: tools !== null && !/^[A-Za-z][A-Za-z0-9_]*(?:\s*,\s*[A-Za-z][A-Za-z0-9_]*)*$/.test(tools)
        ? tools || '(empty)' : null,
    };
  };

  for (const file of agentFiles) {
    const got = judgeAgent(file, readFileSync(join(agentsDir, file), 'utf8'));
    if (got.noFrontmatter) { noFrontmatter.push(file); continue; }
    if (got.missingField) { missingField.push(file); continue; }
    if (got.nameMismatch !== null) nameMismatch.push(file + ' -> ' + got.nameMismatch);
    if (got.badTools !== null) badTools.push(file + ' -> ' + got.badTools);
  }

  check('every agent file opens with frontmatter', noFrontmatter.length === 0,
    noFrontmatter.join(', ') + ' - the harness cannot register a file it cannot parse');
  check('and every one declares name and description', missingField.length === 0,
    missingField.join(', '));
  check('and every name matches its filename', nameMismatch.length === 0,
    nameMismatch.join('; '));
  check('and every tools line is a comma-separated list of tool names',
    badTools.length === 0, badTools.join('; '));

  // CRLF, like the real files.
  const fixture = (...extra) =>
    ['---', 'name: fixture', 'description: A fixture.', ...extra, 'model: sonnet', '---', 'Body.', ''].join('\r\n');
  const emptyTools = judgeAgent('fixture.md', fixture('tools:'));
  const noTools = judgeAgent('fixture.md', fixture());
  check('an empty tools: line is flagged', typeof emptyTools.badTools === 'string',
    'judged ' + JSON.stringify(emptyTools));
  check('and an omitted tools: line is not', noTools.badTools === null,
    'judged ' + JSON.stringify(noTools));

  // maxTurns is a count that was measured, not chosen. #2135 set the
  // pr-worker's to the p95 of tool calls per run that scripts/pr-worker-cost.mjs
  // read off 489 runs (#2134): 150, rounded up to the next ten, floor 100.
  // Nothing read it back until this check, so dropping the line or editing the
  // number failed nothing. Pinned to the number, like the skill count in
  // CLAUDE.md: a change to it comes with a re-measurement, and edits this
  // constant in the same PR.
  const PR_WORKER_MAX_TURNS = 150;
  const prWorker = agentFiles.includes('pr-worker.md')
    ? readFileSync(join(agentsDir, 'pr-worker.md'), 'utf8') : '';
  const prWorkerFront = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(prWorker)?.[1] ?? '';
  const maxTurns = /^maxTurns:[ \t]*(\S.*?)[ \t]*$/m.exec(prWorkerFront)?.[1] ?? null;
  check(`pr-worker declares maxTurns: ${PR_WORKER_MAX_TURNS}, the p95 tool calls per run #2134 measured`,
    maxTurns === String(PR_WORKER_MAX_TURNS),
    maxTurns === null ? 'no maxTurns line in .claude/agents/pr-worker.md frontmatter' : `maxTurns is ${maxTurns}`);
}

section('Rules stay true');

// A path-scoped rule (.claude/rules/*.md) loads when a session reads a file one
// of its `paths:` globs matches, and nothing else loads it. So a glob that
// matches no tracked file is a rule nobody will read, and it fails nothing: the
// file parses, the harness registers it, and it waits for a path that does not
// exist. Five rules were moved out of skills on 2026-11-06 (#2143-#2147), and
// each said in its header that nothing pinned its frontmatter.
//
// Each glob is matched against `git ls-files`, not the working tree, so an
// untracked local file cannot satisfy it. The matcher reads the three tokens
// the rules use (`**`, `*`, `?`) and reports any other glob syntax rather than
// guessing, because a glob this check cannot read is one it would otherwise
// pass vacuously.
{
  const rulesDir = join(repoRoot, '.claude', 'rules');
  const ruleFiles = existsSync(rulesDir)
    ? readdirSync(rulesDir).filter((f) => f.endsWith('.md'))
    : [];
  check('rule files are present to check', ruleFiles.length > 0,
    'no .claude/rules/*.md - every check below would pass vacuously');

  const ls = spawnSync('git', ['ls-files', '-z'], { cwd: repoRoot, encoding: 'utf8' });
  const tracked = (ls.stdout ?? '').split('\0').filter(Boolean);
  check('git ls-files answers from the repo root', ls.status === 0 && tracked.length > 100,
    `exit ${ls.status}, ${tracked.length} paths`);

  const globToRegex = (glob) => {
    let re = '';
    for (let i = 0; i < glob.length; i++) {
      const c = glob[i];
      if (c === '*') {
        if (glob[i + 1] === '*') {
          // `**/` eats whole segments, zero or more; a trailing `**` eats the rest.
          i++;
          if (glob[i + 1] === '/') { i++; re += '(?:[^/]+/)*'; } else re += '.*';
        } else re += '[^/]*';
      } else if (c === '?') re += '[^/]';
      else if ('{}[]!'.includes(c)) return null;   // syntax this matcher does not read
      else re += c.replace(/[.+^$()|\\]/g, '\\$&');
    }
    return new RegExp(`^${re}$`);
  };

  const noPaths = [];
  const unreadable = [];
  const matchesNothing = [];
  for (const file of ruleFiles) {
    const text = readFileSync(join(rulesDir, file), 'utf8');
    const block = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
    const front = (block?.[1] ?? '').replace(/\r/g, '');
    // `paths:` as a YAML list (one `- "glob"` per line) or inline (`paths: ["a", "b"]`).
    const inline = /^paths:[ \t]*\[([^\]]*)\]/m.exec(front);
    const listed = /^paths:[ \t]*\n((?:[ \t]+-[ \t]*.*\n?)+)/m.exec(front);
    const globs = inline
      ? [...inline[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1])
      : listed
        ? [...listed[1].matchAll(/^[ \t]+-[ \t]*["']?([^"'\n]+?)["']?[ \t]*$/gm)].map((m) => m[1])
        : [];
    if (!block || globs.length === 0) { noPaths.push(file); continue; }
    for (const g of globs) {
      const re = globToRegex(g);
      if (!re) { unreadable.push(`${file} -> ${g}`); continue; }
      if (!tracked.some((p) => re.test(p))) matchesNothing.push(`${file} -> ${g}`);
    }
  }
  check('every rule opens with frontmatter naming at least one paths: glob', noPaths.length === 0,
    noPaths.join(', ') + ' - a rule without paths: is not path-scoped');
  check('every paths: glob uses only the syntax this check reads (** * ?)', unreadable.length === 0,
    unreadable.join('; '));
  check('every paths: glob in .claude/rules matches at least one tracked file', matchesNothing.length === 0,
    matchesNothing.join('; ') + ' - a rule no file can load');
}

section('Book surveys');
{
  const surveyDir = join(appDir, 'docs', 'surveys');
  // README.md is the directory's INDEX, not a survey - DOCS-AUDIT-2 D2. It is
  // excluded here rather than special-cased in each check below, because every
  // rule in this section is a rule about a survey: the filename is a book slug,
  // and the body paraphrases a book it must not quote. The index has no book.
  const surveys = existsSync(surveyDir)
    ? readdirSync(surveyDir).filter((f) => f.endsWith('.md') && f !== 'README.md') : [];

  check('surveys are present', surveys.length > 0, 'no docs/surveys/*.md');

  // ---- 1. Every survey names a registered slug -------------------------
  // The filename IS the slug, and scripts/books.json is the registry three
  // other mechanisms resolve against. A survey for a slug that registry does
  // not hold is a file nothing can find its book from.
  {
    const registry = JSON.parse(readFileSync(join(repoRoot, 'scripts', 'books.json'), 'utf8'));
    const slugs = new Set(Object.keys(registry.books));
    const unknown = surveys.map((f) => f.replace(/\.md$/, ''))
      .filter((slug) => !slugs.has(slug));
    check(`every survey names a slug scripts/books.json registers (${surveys.length} files)`,
      unknown.length === 0,
      unknown.join(', ') + ' — no book registry entry, so the file has no book');
  }

  // ---- 2. No survey quotes the book ------------------------------------
  // The rule that lets these files be tracked at all: a survey states FACTS
  // about a book - pages, offsets, counts, names - and quotes no prose from it.
  // EFFICIENCY-AUDIT F1 put the survey in .cache/ to keep commercial text out
  // of the repo, and that reason was real; the file moved because it turned out
  // not to need the quotes.
  //
  // This is a CRUDE PROXY and is documented as one in book-survey §7. Verbatim
  // excerpts are written as blockquotes by convention here, so a blockquote is
  // the mechanical grip. It cannot see an inline quotation in italics, and
  // Wormwood's survey carried two of those as well as the blockquote it was
  // written for. The check is a floor, not the rule.
  {
    const quoting = [];
    for (const f of surveys) {
      const lines = readFileSync(join(surveyDir, f), 'utf8').split('\n');
      const n = lines.findIndex((l) => /^\s{0,3}>/.test(l));
      if (n >= 0) quoting.push(`${f}:${n + 1}`);
    }
    check('no survey contains a markdown blockquote', quoting.length === 0,
      quoting.join(', ') + ' — paraphrase it and cite the page instead');
  }

  // ---- 3. The README file map names the directory ----------------------
  // Pinning the CURRENT claim, not the absence of the old one. A check asserting
  // that the README no longer names the old gitignored location would pass the
  // day someone deleted the row entirely - and spelling that old path here would
  // defeat a grep for it, which is the shape F7 caught.
  {
    const readme = readFileSync(join(appDir, 'README.md'), 'utf8');
    check('the README file map names docs/surveys/',
      readme.includes('docs/surveys/'),
      'a directory no map mentions is a directory nobody opens');
  }
}

// ---------- 4. Migration state ----------
// Every file in db/migrations/ should have a schema_migrations row. A missing
// one means this database never had that migration applied — the question that
// used to be answered by guessing at pragma_table_info output.
//
// WHICH DATABASE: the developer's local one, read and never written, because
// what has been done to IT is the question. Where there is none (CI, a fresh
// worktree) the scratch database of 'D1 schema (scratch DB)' answers instead,
// which asks only that schema.sql records every migration. The label of the
// first query below says which it was.
section('Migration state');

const onDisk = readdirSync(join(repoRoot, 'db', 'migrations'))
  .filter((f) => f.endsWith('.sql'))
  .sort();
check('migration files found on disk', onDisk.length > 0, 'db/migrations/ is empty');

// migQuery was read in 'D1 schema (scratch DB)' above, in the same spawn as
// that section's own query. This module runs whole whenever any one of its
// sections is asked for, so a `--section "Migration state"` run has it too.
const local = localMigrations();
let recorded = local?.names ?? null;
if (!local) {
  try { recorded = JSON.parse(migQuery.stdout)[0].results.map((r) => r.filename); } catch { /* checked below */ }
}
const readFrom = local ? 'the local database' : 'the scratch database, there being no local one';
check(`schema_migrations is queryable (${readFrom})`, Array.isArray(recorded),
  local ? `${local.file}: ${local.error}` : migQuery.stdout?.slice(-300));

if (Array.isArray(recorded)) {
  const missing = onDisk.filter((f) => !recorded.includes(f));
  check('every migration on disk is recorded as applied', missing.length === 0,
    `not recorded in ${readFrom}: ` + missing.join(', ') + (local
      ? ' — apply it with scripts/d1-apply.mjs --local, or re-run db/schema.sql there if the schema is already current'
      : ' — db/schema.sql has no seed line that records it'));

  // A row with no matching file means a migration was renamed or deleted after
  // being applied somewhere, which breaks the convention that they are immutable.
  // Except one that MOVED: a group's migrations went with its tables to that
  // group's own database (db/migrations/<group>/), and this database applied
  // them first, so its record of them is history rather than an orphan.
  const moved = new Set(groupDatabases(repoRoot).filter((g) => g.group !== 'palladium')
    .flatMap((g) => readdirSync(join(repoRoot, g.migrations)).filter((f) => f.endsWith('.sql'))));
  const orphans = recorded.filter((f) => !onDisk.includes(f) && !moved.has(f));
  check('no recorded migration is missing its file', orphans.length === 0,
    'recorded but not on disk: ' + orphans.join(', '));
}


// ---------- 9. What Pages will compile ----------
// Cloudflare Pages compiles every file under functions/ - reachable from a
// route or not - AND everything they import, with the wrangler its build image
// ships rather than the one this repo runs. That gap cost two days of
// production: a JSON import written the way Node REQUIRES it
// (`with { type: 'json' }`) parses under a current wrangler and does NOT parse
// under the build image's 3.114.17, so every deploy from 2026-08-27 failed
// while every local check stayed green. Fifty-seven merges landed on main and
// not one of them reached production.
//
// THIS IS DELIBERATELY NOT "run the build and see". Shelling out to `npx
// wrangler pages functions build` uses whatever version resolves here, which
// is newer than the build image and compiles the very syntax that broke
// production - a check that would have passed through the whole outage. That
// was measured, not assumed. So the rule is checked as text, where it cannot
// drift with a version.
//
// The closure is the point. Half of what Pages bundles is NOT under functions/
// at all: the routes share `apps/character-creator/js/` with the browser, on
// purpose, and that is fine because browser modules cannot contain Node-only
// syntax either. Checking the directory would have missed a bad import one
// file deeper.
section('What Pages will compile');
{
  const fnDir = join(repoRoot, 'functions');
  const seeds = [];
  const walkFn = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, e.name);
      if (e.isDirectory()) walkFn(full);
      else if (/\.(js|mjs|ts)$/.test(e.name)) seeds.push(full);
    }
  };
  walkFn(fnDir);

  // Follow relative imports out from every route. Bare specifiers are runtime
  // builtins and never files here. A side-effect import (`import './x.js'`) has
  // no `from` and is bundled all the same, so it is followed too.
  const bundled = new Set();
  const queue = [...seeds];
  const IMPORTS = /^\s*(?:(?:import|export)[^'"]*?from|import)\s*['"](\.[^'"]+)['"]/gm;
  while (queue.length) {
    const f = queue.pop();
    if (bundled.has(f) || !existsSync(f)) continue;
    bundled.add(f);
    const text = readFileSync(f, 'utf8');
    for (const m of text.matchAll(IMPORTS)) queue.push(join(dirname(f), m[1]));
  }
  const relB = (f) => f.slice(repoRoot.length + 1).replace(/\\/g, '/');
  check('the bundle closure resolves past functions/ itself',
    bundled.size > seeds.length, bundled.size + ' files from ' + seeds.length + ' routes');
  // combat-numbers.js reaches this one by `import '...'`, with no `from`.
  check('and it follows a bare side-effect import',
    [...bundled].some((f) => relB(f) === 'apps/character-creator/js/derive.js'),
    'apps/character-creator/js/derive.js is not among the ' + bundled.size + ' files');

  // Import attributes, in either spelling. `assert` is the older one and is
  // gone from Node 24, so neither form satisfies both runtimes: a module that
  // needs one cannot be in this bundle at all.
  const attrs = [...bundled].filter((f) =>
    /\b(?:with|assert)\s*\{\s*type\s*:/.test(readFileSync(f, 'utf8')));
  check('nothing Pages bundles uses an import attribute',
    attrs.length === 0,
    attrs.map(relB).join(', ') + " - the build image's esbuild cannot parse one; "
      + 'the module belongs in scripts/, not in the bundle');

  // scripts/ is Node CLIs and their pure halves - fs, process, node: imports.
  // Sharing `apps/character-creator/js/` with the browser is the intended
  // pattern; reaching into scripts/ is how a Node-only import got in.
  const fromScripts = [...bundled].filter((f) => f.startsWith(join(repoRoot, 'scripts')));
  check('and none of it reaches into scripts/', fromScripts.length === 0,
    fromScripts.map(relB).join(', ') + ' - scripts/ is Node-only; move what the '
      + 'routes need into functions/ or apps/character-creator/js/');
}

// ---------- 10. What a workflow run executes ----------
// A tag such as `@v4` can be moved by whoever owns the action, so the code a
// run executes could change with no commit here. A full commit hash cannot
// move. The comment after it says which release the hash is, for a reader.
// A local action (`uses: ./...`) is this repo's own code at this commit, so it
// is exempt.
section('Workflow actions are pinned');
{
  const wfDir = join(repoRoot, '.github', 'workflows');
  const uses = [];
  for (const f of readdirSync(wfDir).filter((n) => /\.ya?ml$/.test(n)).sort()) {
    readFileSync(join(wfDir, f), 'utf8').split(/\r?\n/).forEach((line, i) => {
      const m = line.match(/^[^#]*\buses:\s*(.*)$/);
      if (m) uses.push({ at: `${f}:${i + 1}`, value: m[1].trim() });
    });
  }
  // Without this, a moved directory or a broken pattern would pass on nothing.
  check('the workflows were read and use at least one action', uses.length > 0,
    'no `uses:` line found under .github/workflows');
  const loose = uses.filter((u) => !/^\.\//.test(u.value)
    && !/^[^@\s]+@[0-9a-f]{40}\s+#\s*v\d/.test(u.value));
  check('every action is a full commit hash with its tag in a comment (local ./ actions exempt)',
    loose.length === 0,
    loose.map((u) => `${u.at} ${u.value}`).join('; ')
      + ' - write `owner/action@<40 hex> # v4.x.y`; `git ls-remote <repo> "refs/tags/v4*"` prints the hash');
}
}
