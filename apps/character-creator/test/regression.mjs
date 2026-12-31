// End-to-end regression: real HTTP against real endpoints, against a D1 built
// from nothing.
//
// smoke.mjs proves the machinery is correct — the parser, the dice, the
// composition rules, the schema. It has never proved that a REQUEST works. Both
// bugs that reached production this week lived in that gap: a fresh database
// missing two columns, and a wizard step whose result rendered off-screen. The
// first would have been caught here on the first run.
//
//   node apps/character-creator/test/regression.mjs
//
// Isolated on purpose. It builds its own D1 under a scratch --persist-to
// directory and deletes it afterwards, so it never sees your dev data and a
// failed run cannot leave debris in it. Nothing here talks to production.
//
// Slow relative to smoke.mjs — it boots wrangler and waits for a port — so it
// is a separate command rather than another section of the smoke test.

import { spawn, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync, mkdtempSync, readdirSync,
  openSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import vm from 'node:vm';
import { validateBonuses, occAllowedForRace, raceAllowedForOcc, OCC_GROUPS, RACE_NONE,
  parseClassMarkdown, combineClasses, isChoiceGroup } from '../js/parser.js';
import { composeClass } from '../js/compose.js';
import { referencedGear } from '../../../functions/api/character-creator/_lib/catalog.js';
import { TEXT_MAX } from '../../../functions/api/character-creator/_lib/auth.js';
import { CREATE_ITEMS_MAX } from '../../../functions/api/character-creator/characters.js';
import { comparePair } from '../../../scripts/same-spell-lib.mjs';
import { bookRowsSql, citingTables, countRowsPerBook, formatRowsLine, parseMosLine, parseRowsLine } from '../../../scripts/book-rows-lib.mjs';
import { loadBookRegistry, loadNotBooks } from '../../../scripts/books-lib.mjs';
import { bootstrapSql } from '../../../scripts/build-local-d1.mjs';
import { wranglerShellWords } from '../../../scripts/d1-query-lib.mjs';
import { creatureFormulaGaps } from '../js/creature-roll.js';
import { grantsLiteracyPlaceholder, sheetDrawableKeys } from '../../../scripts/class-check-lib.mjs';
import { normalizeBookTitle } from '../js/book-title.js';
import { heldPrograms, programGrants } from '../js/named-programs.js';
import { skillsAtLevelOne } from '../js/wizard-rules.js';
import { choosePort, refuseIfTaken, runMarker, waitForOwnServer } from './dev-server.mjs';

const testDir = dirname(fileURLToPath(import.meta.url));
const appDir = join(testDir, '..');
const repoRoot = join(appDir, '..', '..');
// NOT 8799 ANY MORE. A fixed port let a stale workerd from another worktree's
// run answer for this one, and the suite reported that tree's counts as a
// regression in this one (2026-09-16). The OS picks a free port per run;
// REGRESSION_PORT pins one, and is refused with its owner named if it is taken.
// See dev-server.mjs.
const PORT = await choosePort('REGRESSION_PORT');
const BASE = `http://127.0.0.1:${PORT}/api/character-creator`;
const marker = runMarker();

// A passing check prints nothing unless asked, the same two switches as
// shared/test/harness.mjs: --verbose, or WORKSHOP_VERBOSE set to anything but
// empty or 0, prints its `  ok  <label>` line again. This suite has its own
// check() and does not import the harness (it is standalone on purpose), so
// the harness's quiet mode never reached it and a flagless run printed one ok
// line per check. A FAIL line still prints where it happens, and every FAIL is
// listed again before the summary line (Nate, 2026-11-03: quiet in CI too).
const verbose = process.argv.slice(2).includes('--verbose')
  || (process.env.WORKSHOP_VERBOSE !== undefined && process.env.WORKSHOP_VERBOSE !== ''
    && process.env.WORKSHOP_VERBOSE !== '0');
let failures = 0;
let checks = 0;
const failedLines = [];
function check(label, cond, detail = '') {
  checks++;
  if (cond) {
    if (verbose) console.log('  ok  ' + label);
  } else {
    failures++;
    const why = detail && typeof detail === 'object' ? JSON.stringify(detail) : String(detail ?? '');
    const line = 'FAIL ' + label + (why ? ' — ' + why.slice(0, 260) : '');
    failedLines.push(line);
    console.log('  ' + line);
  }
}

// ── how much of the suite to run ────────────────────────────────────────────
// `--upto <stage>`, for iterating between edits. The smoke test grew a
// `--section` flag first (EFFICIENCY-AUDIT F2) and the obvious move was to copy
// it here. IT WOULD HAVE BEEN WRONG, and the reason is the only thing in this
// block worth reading.
//
// THIS SUITE IS A PIPELINE, NOT A SET OF SECTIONS. Every stage inherits the
// character state the stage before it built. Step [5/7] posts gear to
// `/characters/<id>/items`; step [7/7] then fetches that character and asserts
// `an unenchanted inventory row decodes to an empty array` against
// `items[0]`. Skip [5/7] and that row does not exist, so the check does not
// test enchantment decoding any more - it tests an empty inventory, and reports
// on a state no real run ever has.
//
// So a flag that skips a MIDDLE stage can make a later check assert against
// state that never existed. A flag that stops EARLY cannot: every check that
// runs, runs with exactly the state a full run would have given it. Truncation
// preserves the semantics; omission does not. That is why this is `--upto` and
// why there is deliberately no way to ask for [7/7] without [5/7].
//
//   --upto setup   steps 1-4 only          ~183s
//   --upto play    steps 1-6, skips [7/7]  ~249s
//   (no flag)      everything              ~325s
//
// STEPS 1-4 ALWAYS RUN. They build the database, boot the server and create the
// campaign and character every later check reads, and they were 183 of this
// suite's 325 seconds measured on 2026-09-21 - step [1/7] alone was 172. The
// floor for any truncated run is therefore about three minutes, and the most
// this flag can save is roughly 142 seconds. Worth knowing before reaching for
// it: it is a smaller win than the smoke test's flag and for a structural
// reason, not a fixable one.
//
// THE MERGE GATE IS THE FLAGLESS RUN, and `regression.yml` passes no flag. A
// truncated run labels itself PARTIAL for the same reason the smoke test's
// does: so its output cannot be pasted into a PR as step 4 of `ship-pr`.
const STAGES = ['setup', 'play', 'data'];   // cumulative, in pipeline order
let uptoArg = null;
for (let i = 2; i < process.argv.length; i++) {
  if (process.argv[i] === '--upto' && process.argv[i + 1]) uptoArg = process.argv[++i].trim().toLowerCase();
}
if (uptoArg !== null && !STAGES.includes(uptoArg)) {
  console.error(`unknown --upto ${uptoArg} - known stages, in order: ${STAGES.join(', ')}`);
  process.exit(2);
}
const uptoIndex = uptoArg === null ? STAGES.length - 1 : STAGES.indexOf(uptoArg);
const partialRun = uptoIndex < STAGES.length - 1;
/** Does this run reach <stage>? No flag means all of them. */
function runs(stage) {
  return STAGES.indexOf(stage) <= uptoIndex;
}

// ── the scratch database ────────────────────────────────────────────────────
const state = mkdtempSync(join(tmpdir(), 'cc-regression-'));
let server = null;

// REPO-AUDIT G20. Eight failures on 2026-09-22, all `UND_ERR_SOCKET: other side
// closed` as an UNCAUGHT exception, and nothing kept to say why. What the kept
// logs did show, and what these four record on the next one:
//   - five of six died on the SAME request, regression.mjs's first POST to
//     /characters, and the sixth on the first GET after a similar gap;
//   - each came after a 5.2-6.0s idle while the suite sat in blocking
//     spawnSync wrangler calls. The one kept PASSING log idled 4.24s there.
// So the quantity to record is the idle gap, not the elapsed run, and the
// question to settle is whether a pooled connection went stale under it.
const suiteStartedAt = Date.now();
let serverLog = null;
let serverExit = null;
let lastOkAt = null;        // a response came back
let lastRequestAt = null;   // a request went out
let connectionReuse = 'stock (the REPO-AUDIT G24 block has not run yet)';

function cleanup() {
  if (server && !server.killed) {
    try { process.platform === 'win32' ? spawnSync('taskkill', ['/pid', server.pid, '/T', '/F']) : server.kill('SIGTERM'); }
    catch { /* already gone */ }
  }
  // RETRIES, because on Windows the workerd CHILD still holds handles under
  // this directory for a moment after taskkill returns; rmSync fails EBUSY and
  // the bare catch below turned that into a scratch database left in TEMP on
  // every run. This file has promised "deleted afterwards" since it was
  // written and was not doing it: SIXTEEN cc-regression-* directories, each a
  // whole built database, were sitting in TEMP when it was measured.
  try { rmSync(state, { recursive: true, force: true, maxRetries: 20, retryDelay: 150 }); }
  catch { /* genuinely best effort now, rather than by default */ }
}
// REPO-AUDIT G20: say what happened instead of printing an uncaught stack.
// This covers all seventeen places a fetch can throw here - `api`, `apiAs` and
// fifteen bare `await fetch(...)` calls - which wrapping one helper would not,
// and it asserts nothing, so no check's verdict moves.
function reportDeath(err) {
  const secs = (ms) => (ms === null ? 'never' : ((Date.now() - ms) / 1000).toFixed(2) + 's ago');
  console.log('\n--- the run died, and this is what was around it (REPO-AUDIT G20) ---');
  console.log(`  ${err && err.cause ? err.cause.code || err.cause.message : (err && err.message) || err}`);
  console.log(`  ${((Date.now() - suiteStartedAt) / 1000).toFixed(2)}s into the suite`);
  console.log(`  last request sent ${secs(lastRequestAt)}, last response ${secs(lastOkAt)}`);
  if (lastOkAt !== null && lastRequestAt !== null) {
    // No band beside it. One printed here from 2026-09-22 until REPO-AUDIT G22
    // and was outgrown within a day; the deaths on record are in G20 and G22.
    console.log(`  IDLE BEFORE THIS REQUEST: ${((lastRequestAt - lastOkAt) / 1000).toFixed(2)}s`
      + '   (compare REPO-AUDIT G20 and G22, not a range printed here)');
  }
  // A death printing `off` here refutes REPO-AUDIT G24's cause: with no
  // connection reused, there is no stale one to write to.
  console.log(`  connection reuse: ${connectionReuse}`);
  console.log(`  the dev server: ${serverExit
    ? `exited code=${serverExit.code} signal=${serverExit.signal}`
    : 'STILL RUNNING - so it did not go away, and only the connection did'}`);
  try {
    const size = statSync(serverLog).size;
    const fh = readFileSync(serverLog, 'utf8');
    console.log(`  its output, last 2000 of ${size} bytes:\n${fh.slice(-2000)}`);
  } catch (e) { console.log(`  its output could not be read: ${e.message}`); }
  console.log('--- end ---\n');
}
process.on('uncaughtException', (err) => { reportDeath(err); process.exit(1); });
process.on('unhandledRejection', (err) => { reportDeath(err); process.exit(1); });

process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(130); });

// 180000 UNTIL 2026-09-14, WHEN THE BOOTSTRAP OUTGREW IT. Step [1/7] builds a
// database from db/schema.sql, db/seed-catalogs.sql and every data script -
// 682 files, 9.97 MB of SQL in one --file - and that call was measured at
// 183.2s on the development machine, three seconds past the limit. It failed
// twice in a row with "cannot build a database" while the SQL was fine.
//
// THE COMMENT BELOW USED TO SAY THIS LIMIT SHOULD NOT MOVE, citing SHIP-PR-AUDIT
// F13. That reason no longer reaches this file. F13 was about a budget spent on
// something other than the work: `npx wrangler` DOWNLOADING inside the timed
// region on a cold runner cache, which is why it recommended warming the cache
// rather than raising the number - so the timeout kept meaning what it said.
// regression.yml now does exactly that ("warm the npx cache", before the timed
// step), so the cause F13 named is already treated here, and what is left is
// 183 seconds of genuine work against a 180-second ceiling. Raising it now is
// the honest reading of the limit, not a way around a real failure.
//
// SIX MINUTES, not three-and-a-bit: the bootstrap grows with every import and a
// ceiling set just above today's measurement would be crossed again by the next
// book. It stays far inside regression.yml's own `timeout-minutes: 20`, and the
// ETIMEDOUT branch below still reports a genuine hang as a timeout rather than a
// SQL fault. CI is not the constraint either way - the runner builds this in a
// fraction of the Windows time.
const WRANGLER_TIMEOUT_MS = 360000;

function wrangler(args) {
  // maxBuffer: the gear-citation sweep at the end pulls every published class's
  // whole markdown back as JSON, which overruns spawnSync's 1 MB default - the
  // output is then truncated mid-JSON and the parse fails with no hint that
  // SIZE was the problem. This setting moved here with that sweep.
  //
  // wranglerShellWords: the global wrangler.js under node when there is one,
  // which is what `npx wrangler` ends up running anyway, about 3.3 s later on
  // every spawn this suite makes. Still through a shell, because the
  // --command callers below quote their own SQL for one.
  const started = Date.now();
  const [command, ...words] = wranglerShellWords();
  const r = spawnSync(command, [...words, ...args], {
    cwd: repoRoot, shell: true, encoding: 'utf8', timeout: WRANGLER_TIMEOUT_MS, maxBuffer: 1e9,
  });
  // A TIMEOUT USED TO READ EXACTLY LIKE A SQL FAULT. spawnSync reports it as
  // error.code ETIMEDOUT with status null, and nothing here read `error`: every
  // call site shows stderr, which by then holds only npm's two "npm notice run"
  // lines. Step [1/7] printed "cannot build a database" with those as its only
  // reason while the bootstrap was fine and merely slow (BOOK-INGEST-AUDIT F58).
  //
  // So say it, in stderr, where all seven call sites already look - the raw tail
  // at step [1/7] and cleanErr() everywhere else, which keeps lines containing
  // "error". FIRST, not last: check() shows only the first 260 characters of a
  // detail, and appending put the line after npm's notices and the bootstrap
  // path, where it was cut off - measured by injecting a 3 s limit. It says
  // "timed out", not "killed": with shell: true the timeout stops the shell, and
  // on Windows wrangler itself keeps running.
  //
  // This message changes no check and no exit code; it only names the cause.
  // THE LIMIT ITSELF DID MOVE, on 2026-09-14, and the reason this paragraph used
  // to give against that - SHIP-PR-AUDIT F13 - is answered where the constant is
  // declared above. Reporting a timeout clearly and setting it correctly are
  // still two separate things, and this half is the first one.
  if (r.error && r.error.code === 'ETIMEDOUT') {
    const secs = Math.round((Date.now() - started) / 1000);
    r.stderr = `error: wrangler timed out after ${secs}s (limit ${WRANGLER_TIMEOUT_MS / 1000}s) - `
      + 'this is a timeout, not a SQL error. On Windows the shell is stopped and wrangler may still be running.\n'
      + (r.stderr || '');
  }
  return r;
}

// wrangler paints its errors with ANSI colour and wraps them in a box; a check
// detail wants the sentence, not the artwork.
function cleanErr(text) {
  const raw = String(text || '');
  const lines = raw.replace(/\u001b\[[0-9;]*m/g, '').split('\n')
    .map((l) => l.replace(/[^\x20-\x7e]/g, '').trim())
    .filter((l) => /error/i.test(l) && l.length > 8);
  return (lines.join(' | ') || raw.trim()).slice(0, 300) || 'no output';
}

// Before the build as well as before the spawn, so a pinned port that is taken
// refuses in a second rather than after minutes of building a database.
async function portGate() {
  try {
    await refuseIfTaken(PORT);
  } catch (e) {
    check('port ' + PORT + ' is free before the app is spawned', false);
    console.log('  ' + e.message);
    console.log('\nREGRESSION FAILED (port ' + PORT + ' is already in use)');
    process.exit(1);
  }
}
await portGate();

console.log('[1/7] Building a database from nothing');

// One concatenated file rather than 60 wrangler invocations: each costs seconds,
// and the point is to prove the SQL composes, not to time the CLI.
// scripts/build-local-d1.mjs owns what a clean build is (schema, seed, every
// data script in sorted order, local-only files skipped), so a book worktree's
// fresh D1 and this one cannot drift apart. The run marker proves at boot that
// the server reads THIS database.
const bootstrap = join(state, 'bootstrap.sql');
writeFileSync(bootstrap, bootstrapSql(repoRoot, { extra: [marker.sql] }), 'utf8');

const applied = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', bootstrap]);
check('schema + catalogs + data scripts apply to an empty database',
  applied.status === 0, (applied.stderr || applied.stdout || '').slice(-400));
if (applied.status !== 0) { console.log('\nREGRESSION FAILED (cannot build a database)'); process.exit(1); }

// AND THE DATABASE IT JUST BUILT KNOWS WHICH MIGRATIONS IT HAS.
//
// db/schema.sql already contains every column the migrations add, so a fresh
// database does not RUN them - it RECORDS them, each row guarded by the schema
// feature its migration adds. A guard placed before its own CREATE therefore
// never fires, and the database comes up understating what it has: run those
// migrations against it later and they fail with `table already exists`. That
// is the opposite lie from an unguarded row, and it is silent in every
// direction.
//
// THIS IS NOT NEW MACHINERY. IT IS AN EXISTING CHECK POINTED SOMEWHERE ELSE.
// `test/checks/environment.mjs` already asserts `every migration on disk is
// recorded as applied` - against the DEVELOPER's local D1, which accumulates,
// so it stays quiet on a machine whose database was migrated by hand over
// time. This file is the only place a database built the DOCUMENTED way
// exists, and that is the database the defect lives in. The build above has
// already happened, so the question costs one query and no second build.
//
// BOOK-INGEST-AUDIT F99, which found 057-super-abilities.sql and
// 061-skill-system-bases.sql both guarded from the seeding block while their
// CREATEs sit ~200 lines below it: a one-pass build recorded 62 of 64.
// Production was never affected - it RAN the migrations - which is exactly why
// nothing noticed for as long as nothing looked.
{
  const migFile = join(state, 'migrations-recorded.sql');
  writeFileSync(migFile, 'SELECT filename FROM schema_migrations ORDER BY filename;', 'utf8');
  const mig = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--file', migFile]);
  let recorded = null;
  try { recorded = JSON.parse(mig.stdout)[0].results.map((x) => x.filename); } catch { /* checked below */ }
  check('the built database can say which migrations it has', Array.isArray(recorded),
    (mig.stdout || mig.stderr || '').slice(-300));
  if (Array.isArray(recorded)) {
    const onDisk = readdirSync(join(repoRoot, 'db', 'migrations'))
      .filter((f) => f.endsWith('.sql')).sort();
    const missing = onDisk.filter((f) => !recorded.includes(f));
    check('and every migration is recorded on a database built from nothing',
      missing.length === 0,
      'not recorded: ' + missing.join(', ')
      + ' - each of these has its seed line BEFORE the CREATE it is guarded on, so the'
      + ' guard never fires; move it to sit after that CREATE, the way 063 and 064 do');
    // The other direction: a row with no file means a migration was renamed or
    // deleted after being seeded here, which breaks their immutability.
    const orphans = recorded.filter((f) => !onDisk.includes(f));
    check('and nothing is recorded that has no file', orphans.length === 0,
      'recorded with no file: ' + orphans.join(', '));
  }
}

// ── boot the worker ─────────────────────────────────────────────────────────
console.log('\n[2/7] Booting the app');
await portGate();              // again: the build above takes minutes
// stdio went to a FILE rather than to 'ignore' when REPO-AUDIT G20 was taken:
// eight failures in one day left nothing to read, because the server's own
// output was discarded. A file descriptor and not a pipe, deliberately - this
// suite spends 1.4-2.0s at a stretch inside spawnSync dozens of times, during
// which nothing drains a pipe, and a full pipe blocks the child's write. A
// regular file never blocks, needs no draining, and cannot hold the loop open
// at exit. Read it BEFORE cleanup(), which removes `state`.
serverLog = join(state, 'dev-server.log');
const serverLogFd = openSync(serverLog, 'a');
server = spawn('npx', ['wrangler', 'pages', 'dev', '--port', String(PORT),
  '--persist-to', state, '--show-interactive-dev-session', 'false',
  '--binding', 'ADMIN_EMAIL=dev@localhost',
  // Who the character transfer may hand a sheet to (functions/api/_lib/people.js).
  '--binding', 'MV_SHARE_CANDIDATES=player2@example.com,fresh-recipient@example.com,spelled.person@example.com'],
  { cwd: repoRoot, shell: true, stdio: ['ignore', serverLogFd, serverLogFd] });

// Liveness is the answer, not just the exit code. G20 named two candidates -
// the runner killing workerd, or the server exiting on its own - and the kept
// logs support neither: the wrangler tree is in the job's orphan list on
// PASSING runs too, so it was alive. Expect `still running` here, and record
// it as a result rather than as a failed instrument.
server.on('exit', (code, signal) => { serverExit = { code, signal, at: Date.now() }; });

// Answering 200 on /me is not enough - ANY server does that, including another
// run's. The marker draft exists only in the database built above.
const boot = await waitForOwnServer({ base: BASE, child: server, marker, port: PORT });
check('the worker answers on port ' + PORT + ' and serves the database this run built', boot.ok);
if (!boot.ok) {
  console.log('  ' + boot.why);
  console.log('\nREGRESSION FAILED (worker never came up as this run\'s own)');
  process.exit(1);
}

// ── REPO-AUDIT G24: no connection is ever reused ────────────────────────────
//
// THE CAUSE OF THE G20 DEATHS, reproduced on Linux 2026-09-23 - 3 of 3 runs of
// this suite died with the CI signature, and a 30-line probe died 3 of 6. This
// suite blocks node's event loop inside spawnSync wrangler calls for 5-6s at a
// stretch. workerd closes an idle connection at 5.0s, but while the loop is
// blocked the client can neither read that close nor fire its own keep-alive
// timer - so the first fetch after the pause is written to the pooled socket
// the server already closed: UND_ERR_SOCKET, "other side closed", server STILL
// RUNNING. That is why G23's 1s keep-alive changed nothing: a timer, however
// short, cannot fire while spawnSync holds the loop. It died 5 times in CI
// under that lever before this replaced it.
//
// pipelining: 0 is undici's documented "keep-alive disabled": every request
// opens its own connection and nothing is pooled, so there is no stale socket
// to write to. Local connections cost well under a millisecond. Nothing is
// retried and no check's verdict moves. The symbol is node's own and
// undocumented, so if it is missing that is a FAILED check rather than a note -
// silently running without this would bring the flake back unannounced.
{
  const KEY = Symbol.for('undici.globalDispatcher.1');
  const stock = globalThis[KEY];
  const settable = typeof stock?.constructor === 'function';
  if (settable) {
    globalThis[KEY] = new stock.constructor({ pipelining: 0 });
    connectionReuse = 'off (REPO-AUDIT G24)';
  }
  check('connections are not reused across the suite\'s blocking pauses (REPO-AUDIT G24)', settable,
    'node has no global dispatcher at Symbol.for(\'undici.globalDispatcher.1\') - a node upgrade renamed it');
}

// ── helpers ─────────────────────────────────────────────────────────────────
async function api(method, path, body) {
  lastRequestAt = Date.now();
  const res = await fetch(BASE + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  lastOkAt = Date.now();
  let payload = null;
  const text = await res.text();
  try { payload = JSON.parse(text); } catch { payload = { raw: text.slice(0, 200) }; }
  return { status: res.status, body: payload };
}

// The same request as somebody else. Local dev has no Access in front of it,
// so the identity header is ours to state — the technique the README already
// documents for testing owner/GM rules by hand. Without it every request is
// dev@localhost, who is the GM of everything this file creates, and a
// permission check exercised only as the GM proves nothing.
async function apiAs(who, method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      'Cf-Access-Authenticated-User-Email': who,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let payload = null;
  const text = await res.text();
  try { payload = JSON.parse(text); } catch { payload = { raw: text.slice(0, 200) }; }
  return { status: res.status, body: payload };
}

// ── the boot calls ──────────────────────────────────────────────────────────
console.log('\n[3/7] What the wizard loads on start');
const me = await api('GET', '/me');
check('/me identifies the caller', me.status === 200 && !!me.body.email, me.body);

const classes = await api('GET', '/classes');
check('/classes returns published classes', classes.status === 200 && classes.body.classes.length > 0, classes.body);
check('and none of them failed to parse',
  !(classes.body.failures || []).length, JSON.stringify(classes.body.failures || []).slice(0, 200));

// The heaviest response in the app, and between imports it never changes — so
// it carries a validator, and a warm load is an empty 304 rather than ~750KB
// of markdown again. Node's fetch has no HTTP cache, which is exactly what
// makes the round-trip testable: the conditional request is ours to send.
{
  const first = await fetch(`${BASE}/classes`);
  const tag = first.headers.get('ETag');
  check('/classes sends a validator', !!tag, 'no ETag header');
  check('and says to revalidate, never to serve stale',
    /no-cache/.test(first.headers.get('Cache-Control') || ''), first.headers.get('Cache-Control'));
  const again = await fetch(`${BASE}/classes`, { headers: { 'If-None-Match': tag || '' } });
  check('a warm load revalidates to a 304', again.status === 304, again.status);
  check('with no body to re-download', (await again.text()).length === 0);

  // The label projection: id and name straight off the table, no parsing. Its
  // one job is turning a class_id into a display name, so it must cover every
  // class the full list serves.
  const names = await api('GET', '/classes?names=1');
  const fullIds = new Set(classes.body.classes.map((c) => c.id));
  check('the names projection answers for every published class',
    names.status === 200 && [...fullIds].every((id) => names.body.classes.some((c) => c.id === id))
    && names.body.classes.every((c) => c.id && c.name),
    JSON.stringify((names.body.classes || []).slice(0, 3)));
  const namesSize = JSON.stringify(names.body).length;
  const fullSize = JSON.stringify(classes.body).length;
  check('and is a small fraction of the full response — its whole point',
    namesSize * 10 < fullSize, `${namesSize} bytes vs ${fullSize}`);
}

// This is the call a fresh database used to 500 on: it selects ppe_note and
// isp_note, the two columns that never made it into schema.sql.
const catalogs = await api('GET', '/catalogs');
check('/catalogs answers on a database built only from schema.sql',
  catalogs.status === 200, catalogs.body);
check('and carries skills, spells and psionics',
  catalogs.status === 200 && catalogs.body.skills?.length > 0
  && catalogs.body.spells?.length > 0 && catalogs.body.psionics?.length > 0,
  Object.keys(catalogs.body || {}));
// The wizard's totem pick reads these (BOOK-INGEST-AUDIT F56), and a totem
// whose skills or bonuses failed to decode would grant nothing silently.
check('and the forty totems, their JSON decoded',
  catalogs.body.totems?.length === 40
  && catalogs.body.totems.every((t) => Array.isArray(t.skills) && t.skills.length > 0),
  `${catalogs.body.totems?.length} totems`);

// The wizard boots on this and the sheet fetches it again on every load, so it
// carries a validator the way /classes does. Its validator is a hash of the
// body rather than count-and-max-updated_at, because no catalog table has a
// timestamp column — so the check that earns its place is not "an ETag exists"
// but "an edit in place changes it", which is what a count-based validator
// would get wrong. Node's fetch has no HTTP cache, so the conditional request
// is ours to send.
{
  const first = await fetch(`${BASE}/catalogs`);
  const tag = first.headers.get('ETag');
  check('/catalogs sends a validator', !!tag, 'no ETag header');
  check('and says to revalidate, never to serve stale',
    /no-cache/.test(first.headers.get('Cache-Control') || ''), first.headers.get('Cache-Control'));
  const again = await fetch(`${BASE}/catalogs`, { headers: { 'If-None-Match': tag || '' } });
  check('a warm load revalidates to a 304', again.status === 304, again.status);
  check('with no body to re-download', (await again.text()).length === 0);

  // Vessels became an editable catalog by declaring one config entry - no new
  // endpoint, no new UI - which is the property `catalog-fields.js` exists to
  // have. 127 rows that nothing could edit before.
  //
  // AND THE DUPLICATE DETECTOR STAYS OUT OF IT, which is the half worth
  // pinning. `resolveCatalog` requires both the config entry AND a `MERGE_REFS`
  // entry, so declaring a catalog does not enlist it in duplicate review;
  // `enchantments` has been in that position since it landed. Get this wrong
  // and 127 vessels arrive in a review queue nobody asked for. The route must
  // decline by NAME - a 400 - rather than 500 on a missing ref.
  {
    const vessels = await api('GET', '/catalogs/rows?catalog=vehicles');
    check('the editor can list vessels', vessels.status === 200
      && Array.isArray(vessels.body.rows), vessels.status);
    const dupes = await api('GET', '/catalogs/duplicates?counts_only=1&catalog=vehicles');
    check('and duplicate review declines vessels cleanly rather than crashing',
      dupes.status === 400, dupes.status);
    // The precedent, asserted rather than described: enchantments is in exactly
    // the same position, so this is a shape the codebase already has and not a
    // special case built for vessels.
    const ench = await api('GET', '/catalogs/duplicates?counts_only=1&catalog=enchantments');
    check('the same way it already declines enchantments', ench.status === 400, ench.status);

    // `gear.vehicle_slug` - migration 053, BOOK-INGEST-AUDIT F41. A gear row
    // that is really a vessel points at it and STAYS, because class markdown
    // cites gear by slug and catalog_redirects cannot forward a key out of its
    // own catalog.
    //
    // The whole path is exercised rather than the column: set it through the
    // editor, read it back through the codex, and require the vessel's NAME to
    // resolve. A slug alone renders as something that looks like a name and is
    // not.
    const someVessel = (vessels.body.rows || [])[0];
    const gearRows = await api('GET', '/catalogs/rows?catalog=gear');
    const someGear = (gearRows.body.rows || [])[0];
    // Its own check, because the five below sit inside the `if` and an empty
    // list would skip them all with the suite still green.
    check('there is a vessel and a gear row to point at', !!someVessel && !!someGear,
      `vessels: ${vessels.status}, ${vessels.body.rows?.length} rows; `
        + `gear: ${gearRows.status}, ${gearRows.body.rows?.length} rows`);
    if (someVessel && someGear) {
      const point = await api('PATCH', `/catalogs/rows?catalog=gear&id=${someGear.id}`,
        { vehicle_slug: someVessel.slug });
      check('a gear row can be pointed at a vessel', point.status === 200, point.body);

      const gearSection = await api('GET', '/codex?section=gear');
      const pointed = (gearSection.body.gear || []).find((g) => g.slug === someGear.slug);
      check('and the codex resolves the pointer to the vessel NAME, not its slug',
        pointed?.vessel_name === someVessel.name,
        `vehicle_slug=${pointed?.vehicle_slug} vessel_name=${pointed?.vessel_name}`);
      // The row is not moved, hidden or re-categorised - the citation target has
      // to keep existing, or the class equipment lists it answers for break.
      check('while the gear row itself stays exactly where it was',
        !!pointed && pointed.name === someGear.name,
        'the pointed row left the gear catalog');

      // NULL is the normal state, and there is no foreign key: a pointer naming
      // a vessel no book session has imported yet must be INERT, not an error.
      // The 24 rows this exists for span five books.
      const dangling = await api('PATCH', `/catalogs/rows?catalog=gear&id=${someGear.id}`,
        { vehicle_slug: 'a-vessel-no-book-has-imported' });
      check('a pointer to a vessel that does not exist is accepted',
        dangling.status === 200, dangling.body);
      const after = await api('GET', '/codex?section=gear');
      const orphan = (after.body.gear || []).find((g) => g.slug === someGear.slug);
      check('and comes back with no vessel name rather than failing the section',
        after.status === 200 && orphan?.vessel_name == null, orphan?.vessel_name);

      await api('PATCH', `/catalogs/rows?catalog=gear&id=${someGear.id}`, { vehicle_slug: null });
    }
  }

  // The Morphus tables (migration 068) arrive the way vessels did: one config
  // entry, no endpoint. What smoke cannot see is the WRITE PATH against a real
  // D1 - that the stored key's CHECK refuses a drifted key as a 422 rather than
  // a 500, that a JSON list is validated on the way in, and that duplicate
  // review stays out, as it does for vessels. The fixture row is deleted again.
  {
    const entry = {
      key: 'Canine: Regression Probe', table_name: 'Canine', name: 'Regression Probe',
      roll_low: 21, roll_high: 45, kind: 'effect', source_book: 'fixture',
      bonuses: '{"attributes":{"PS":"1d6"},"pools":{"sdc":"1d4x10"}}',
      routes: '[{"table":"Bear","count":1}]', sub_choices: '["Wolf","Fox"]', horror_factor: '1d4+1',
    };
    const made = await api('POST', '/catalogs/rows?catalog=morphus', entry);
    check('an admin can create a Morphus table entry', made.status === 201, made.body);
    const listed = await api('GET', '/catalogs/rows?catalog=morphus');
    const back = (listed.body.rows || []).find((r) => r.key === entry.key);
    check('and it reads back with its JSON intact',
      back?.routes === entry.routes && back?.sub_choices === entry.sub_choices
      && back?.bonuses === entry.bonuses && back?.horror_factor === '1d4+1'
      && back?.source === 'manual', back);

    const drifted = await api('PATCH', `/catalogs/rows?catalog=morphus&id=${made.body.id}`,
      { name: 'Renamed Without Its Key' });
    check('a rename that leaves the key behind is refused as a 422, not a 500',
      drifted.status === 422 && /CHECK/.test(drifted.body.error || ''), drifted);
    const badRoute = await api('POST', '/catalogs/rows?catalog=morphus',
      { ...entry, key: 'Canine: Probe Two', name: 'Probe Two', routes: '[{"table":"Bear","count":0}]' });
    check('and a route with no count is refused before it reaches the database',
      badRoute.status === 422 && /Routes/.test(badRoute.body.error || ''), badRoute);
    const dupes = await api('GET', '/catalogs/duplicates?counts_only=1&catalog=morphus');
    check('duplicate review declines the Morphus tables cleanly, as it does vessels',
      dupes.status === 400, dupes.status);

    const removed = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--command',
      `"DELETE FROM morphus_characteristics WHERE source_book = 'fixture'"`]);
    check('the Morphus fixture row is removed again', removed.status === 0, cleanErr(removed.stderr || ''));
  }

  // Martial art forms (migration 098): one config entry, no endpoint, like the
  // Morphus tables above. What only a real D1 shows: the editor lists the
  // table, its JSON columns read back as stored, a malformed one is refused by
  // the json_valid CHECK as a 422, and the key is (name, system) - the same
  // name in another game is a second row, the same pair is a 409.
  {
    const form = {
      name: 'Regression Probe Form', system: 'ninjas-and-superspies', exclusive: true,
      years: 4, secondary_years: 6, source_book: 'fixture',
      level_bonuses: '[{"level":1,"attacks_base":4,"parry":3}]',
      bonuses: '{"attributes":{"PP":2},"pools":{"chi":10,"sdc":20},"chi_multiplier":2}',
      power_categories: '["atemi","chi_mastery"]', power_picks: '{"1":2,"4":1}',
      requirements: '{"PP":12}',
    };
    const made = await api('POST', '/catalogs/rows?catalog=martialArtForms', form);
    check('an admin can create a martial art form', made.status === 201, made.body);
    const listed = await api('GET', '/catalogs/rows?catalog=martialArtForms');
    const back = (listed.body.rows || []).find((r) => r.name === form.name);
    check('and the catalog editor lists it with its JSON intact',
      back?.level_bonuses === form.level_bonuses && back?.bonuses === form.bonuses
      && back?.power_categories === form.power_categories && back?.power_picks === form.power_picks
      && back?.requirements === form.requirements && back?.exclusive === true
      && back?.source === 'manual', back);
    const badJson = await api('POST', '/catalogs/rows?catalog=martialArtForms',
      { ...form, name: 'Regression Probe Two', power_picks: '{"1":2' });
    check('a malformed JSON column is refused as a 422, not a 500',
      badJson.status === 422 && /CHECK/.test(badJson.body.error || ''), badJson);
    const otherGame = await api('POST', '/catalogs/rows?catalog=martialArtForms', { ...form, system: 'rifts' });
    check('the same form name in another game is a second row', otherGame.status === 201, otherGame.body);
    const twice = await api('POST', '/catalogs/rows?catalog=martialArtForms', form);
    check('and the same name in the same game is a 409', twice.status === 409, twice);

    const removed = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--command',
      `"DELETE FROM martial_art_forms WHERE source_book = 'fixture'"`]);
    check('the martial art form fixture rows are removed again', removed.status === 0, cleanErr(removed.stderr || ''));
  }

  // Change a percentage in place: no row added, no id moved, nothing a count
  // or a max(id) could see. The validator has to move anyway.
  const rows = await api('GET', '/catalogs/rows?catalog=skills');
  const row = (rows.body.rows || []).find((r) => typeof r.base === 'number');
  check('a skills row is available to edit', !!row, rows.status);
  if (row) {
    const bump = await api('PATCH', `/catalogs/rows?catalog=skills&id=${row.id}`, { base: row.base + 1 });
    check('an admin can edit a catalog row in place', bump.status === 200, bump.body);
    const afterEdit = await fetch(`${BASE}/catalogs`, { headers: { 'If-None-Match': tag || '' } });
    check('and an in-place edit invalidates the cached catalog', afterEdit.status === 200,
      `${afterEdit.status} — a count-based validator would have answered 304 here`);
    await api('PATCH', `/catalogs/rows?catalog=skills&id=${row.id}`, { base: row.base });
  }
}

// Fetched before the codex block rather than after it, because the codex's
// gear section is checked against this count — the two routes project the same
// table and a codex missing rows the picker has is the failure worth catching.
const items = await api('GET', '/items');
check('/items returns the gear catalog', items.status === 200 && items.body.items.length > 0, items.body);

// ?system= is what the sheet and the campaign page send. Dead Reign, Beyond the
// Supernatural and Ninjas & Superspies also see Heroes Unlimited's and
// Nightbane's gear (ALSO_SEES in js/class-keys.js, Nate 2026-12-20), with no
// row retagged; Rifts and Palladium Fantasy stay out of their lists. Every
// other game's list is exactly what it was: its own rows, NULL and 'both',
// in the unfiltered list's order.
{
  const own = (s) => (it) => it.system == null || it.system === 'both' || it.system === s;
  for (const s of ['dead-reign', 'beyond-the-supernatural', 'ninjas-and-superspies']) {
    const r = await api('GET', `/items?system=${s}`);
    const sys = new Set((r.body.items || []).map((it) => it.system));
    check(`/items?system=${s} carries Heroes Unlimited and Nightbane gear`,
      r.status === 200 && sys.has('heroes-unlimited') && sys.has('nightbane'), [...sys].join(', '));
    check(`and no Rifts or Palladium Fantasy gear`,
      !sys.has('rifts') && !sys.has('palladium-fantasy'), [...sys].join(', '));
  }
  for (const s of ['rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'splicers']) {
    const r = await api('GET', `/items?system=${s}`);
    const want = JSON.stringify(items.body.items.filter(own(s)));
    const got = JSON.stringify(r.body.items);
    check(`/items?system=${s} lists exactly its own, NULL and 'both' rows, as before`,
      r.status === 200 && got === want, `${(r.body.items || []).length} rows, ${items.body.items.filter(own(s)).length} expected`);
  }
}

// The codex: four catalogs WITH their description text and stat blocks, for
// everything a character does NOT hold. Its own route rather than a wider
// /catalogs, because that payload is paid on every wizard boot and every sheet
// load. See docs/plans/20-power-descriptions.md.
//
// ONE SECTION PER REQUEST since gear and vessels joined it: all four in one
// response is 261 KB gzipped against a 25 KB boot payload, so the page fetches
// a section when its tab is first opened. `section` is required.
{
  const spells = await api('GET', '/codex?section=spells');
  check('/codex answers on a database built only from schema.sql',
    spells.status === 200, spells.body);
  check('and carries the spell catalog whole',
    (spells.body.spells || []).length === catalogs.body.spells.length,
    `${(spells.body.spells || []).length}/${catalogs.body.spells.length} spells`);
  // The whole reason the route exists: the fields /catalogs deliberately omits.
  check('with the description and stat-block fields /catalogs leaves out',
    ['description', 'range', 'duration', 'saving_throw', 'casting_time']
      .every((f) => f in (spells.body.spells?.[0] || {})),
    Object.keys(spells.body.spells?.[0] || {}).join(', '));

  const psionics = await api('GET', '/codex?section=psionics');
  check('the psionics section carries that catalog whole',
    (psionics.body.psionics || []).length === catalogs.body.psionics.length,
    `${(psionics.body.psionics || []).length}/${catalogs.body.psionics.length} psionics`);

  const gear = await api('GET', '/codex?section=gear');
  check('the gear section carries the gear catalog whole',
    gear.status === 200 && (gear.body.gear || []).length === items.body.items.length,
    `${(gear.body.gear || []).length}/${items.body.items.length} gear`);
  check('and the stat block /items deliberately leaves out of the picker',
    ['damage', 'payload', 'rate_of_fire', 'ar', 'sdc', 'mdc', 'description']
      .every((f) => f in (gear.body.gear?.[0] || {})),
    Object.keys(gear.body.gear?.[0] || {}).join(', '));

  // Vessels are THREE tables and arrive nested, which is the shape that makes
  // them renderable at all: M.D.C. by location and a numbered weapon list
  // cannot live in a column, and a client should not have to regroup them.
  const vehicles = await api('GET', '/codex?section=vehicles');
  check('the vessels section answers', vehicles.status === 200, vehicles.body);
  check('and nests locations and weapons inside their vessel',
    (vehicles.body.vehicles || []).every((v) => Array.isArray(v.locations) && Array.isArray(v.weapons)),
    'a vessel came back without its two child arrays');

  const index = await api('GET', '/codex?section=index');
  check('the index section counts all four catalogs',
    index.status === 200
    && index.body.counts?.spells === catalogs.body.spells.length
    && index.body.counts?.gear === items.body.items.length,
    JSON.stringify(index.body.counts));
  // The Gear tab lists one entry per name (apps/codex/name-groups.js), so its
  // label is a second count. Held against the names the section itself serves,
  // folded the way the page folds them.
  const gearNames = new Set((gear.body.gear || []).map((g) => String(g.name).trim().toLowerCase())).size;
  check('and counts gear names apart from gear rows, for a tab that lists names',
    index.body.counts?.gear_names === gearNames && gearNames > 0 && gearNames <= (gear.body.gear || []).length,
    `index says ${index.body.counts?.gear_names}, the section holds ${gearNames} names in ${(gear.body.gear || []).length} rows`);
  const vesselNames = new Set((vehicles.body.vehicles || []).map((v) => String(v.name).trim().toLowerCase())).size;
  check('and vessel names apart from vessel rows, the same way',
    index.body.counts?.vehicle_names === vesselNames && vesselNames > 0
      && index.body.counts?.vehicles === (vehicles.body.vehicles || []).length,
    `index says ${index.body.counts?.vehicle_names} names and ${index.body.counts?.vehicles} rows, the section holds ${vesselNames} in ${(vehicles.body.vehicles || []).length}`);

  // One book (the Codex's Book menu). The route resolves each row's free-text
  // `source_book` to a registry slug and sends it as `book`, and the page
  // filters on that alone. So a citation the registry does not know is a row
  // on no shelf: it would show only under "No book recorded", beside the rows
  // that honestly have none. Held here against every row a clean build makes,
  // which is the only place every data script's spelling is in one database.
  {
    const notBooks = loadNotBooks().map(normalizeBookTitle);
    const have = { spells, psionics, gear, vehicles };
    const lists = ['spells', 'psionics', 'gear', 'vehicles', 'skills', 'classes', 'talents',
      'super-abilities', 'notables', 'creatures', 'bio-e'];
    const listed = new Set((index.body.books || []).map((b) => b.slug));
    const keyless = [], unknown = [], unlisted = [];
    // What each tab lists under each book, folded from the rows as the page
    // folds them: a row per row, but one entry per NAME for Gear and Vessels.
    const NAMED = { gear: 'gear_names', vehicles: 'vehicle_names' };
    const shelf = {};
    let seen = 0, filed = 0;
    for (const id of lists) {
      const res = have[id] || await api('GET', `/codex?section=${id}`);
      const mine = shelf[NAMED[id] || id] = {};
      for (const r of res.body?.[id] || []) {
        (mine[r.book || '-'] ||= new Set()).add(NAMED[id] ? String(r.name).trim().toLowerCase() : seen);
        seen++;
        if (!('book' in r)) { keyless.push(`${id}: ${r.name}`); continue; }
        if (r.book) { filed++; if (!listed.has(r.book)) unlisted.push(`${id}: ${r.book}`); continue; }
        const cited = normalizeBookTitle(r.source_book);
        if (cited && !notBooks.includes(cited)) unknown.push(`${id}: ${r.name} cites "${r.source_book}"`);
      }
    }
    check('every row of every codex list section says which book it is from',
      seen > 1000 && filed > 1000 && keyless.length === 0,
      `${seen} rows, ${filed} filed under a book; no book key on: ${keyless.slice(0, 5).join('; ')}`);
    check('and no row cites a book the registry does not know',
      unknown.length === 0,
      `${unknown.length}: ${unknown.slice(0, 8).join('; ')} - add the spelling to scripts/books.json, then run node scripts/book-registry-module.mjs`);
    check('and the index lists every book a row is filed under, by slug and title',
      listed.size === Object.keys(loadBookRegistry()).length && unlisted.length === 0
        && (index.body.books || []).every((b) => b.slug && b.title),
      `${listed.size} books listed; not among them: ${[...new Set(unlisted)].join(', ')}`);

    // One book's count for every tab (the Codex's tab labels, once a book is
    // picked). The route counts in SQL by citation and folds to slugs; the
    // page, once a tab is open, counts the rows it was sent. Two routes to one
    // number, so they are held to each other here: every tab, every book, and
    // "-" for the rows with no book recorded.
    const perBook = await api('GET', '/codex?section=book-counts');
    const byTab = perBook.body?.['book-counts'] || {};
    const off = [], short = [];
    for (const [key, books] of Object.entries(shelf)) {
      const got = byTab[key] || {};
      for (const b of new Set([...Object.keys(books), ...Object.keys(got)])) {
        if ((books[b]?.size || 0) !== (got[b] || 0)) off.push(`${key}/${b}: the section lists ${books[b]?.size || 0}, book-counts says ${got[b] || 0}`);
      }
      // Every entry is under exactly one book or under "-", so a tab's books
      // add up to the tab. A NAME two books print is listed under each, so
      // the two name tabs add up to at least their names and at most their rows.
      const sum = Object.values(got).reduce((a, n) => a + n, 0);
      const total = index.body.counts?.[key];
      const rows = NAMED.gear === key ? index.body.counts?.gear : NAMED.vehicles === key ? index.body.counts?.vehicles : total;
      if (!(sum >= total && sum <= rows)) short.push(`${key}: its books add up to ${sum}, the index counts ${total}${rows === total ? '' : ` names in ${rows} rows`}`);
    }
    check('book-counts gives each tab the entries the tab lists under each book',
      perBook.status === 200 && Object.keys(shelf).length === 11 && Object.keys(byTab).length === 11 && off.length === 0,
      `${perBook.status}; ${off.length} differ: ${off.slice(0, 8).join('; ')}`);
    check('and each tab\'s books add up to the tab\'s total in the index',
      perBook.status === 200 && short.length === 0, short.join('; '));
  }

  // A section is REQUIRED. The bare route used to serve spells and psionics
  // together; serving one of them by default would be a second contract to keep
  // working, and silently serving the wrong catalog is worse than a 400.
  const bare = await api('GET', '/codex');
  check('a request with no section is refused rather than defaulted',
    bare.status === 400, bare.status);
  const bogus = await api('GET', '/codex?section=wands');
  check('and an unknown section is refused by name', bogus.status === 400
    && Array.isArray(bogus.body.sections), JSON.stringify(bogus.body));

  // A player, not an admin. `catalogs/rows` is requireAdmin because it WRITES;
  // this one only reads, and a codex only an admin can open is no codex.
  const asPlayer = await apiAs('stranger@example.com', 'GET', '/codex?section=spells');
  check('any authenticated friend can read it, not just an admin',
    asPlayer.status === 200, asPlayer.status);
  const rowsAsPlayer = await apiAs('stranger@example.com', 'GET', '/catalogs/rows?catalog=spells');
  check('while the editor route it replaces stays admin-only',
    rowsAsPlayer.status === 403, rowsAsPlayer.status);

  const firstHit = await fetch(`${BASE}/codex?section=spells`);
  const tag = firstHit.headers.get('ETag');
  check('/codex sends a validator', !!tag, 'no ETag header');
  const again = await fetch(`${BASE}/codex?section=spells`,
    { headers: { 'If-None-Match': tag || '' } });
  check('and a second visit revalidates to a 304', again.status === 304, again.status);

  // The section is IN the tag. Prove it by making the wrong one fail: a Gear
  // request carrying the Spells tag must serve a body, not a 304. Two sections
  // that serialised identically would otherwise revalidate into each other,
  // which is exactly what two EMPTY catalogs do on a fresh database.
  const crossed = await fetch(`${BASE}/codex?section=gear`,
    { headers: { 'If-None-Match': tag || '' } });
  check("and one section's validator does not satisfy another",
    crossed.status === 200, crossed.status);
}

// ── rows per book, and what the endpoints serve ─────────────────────────────
// A clean-run count is only honest here. smoke.mjs never builds a full
// database and drift-check talks to an environment somebody has been using;
// this one was built from schema + seed + every data script, minutes ago.
//
// PER BOOK since 2026-09-24. docs/operations.md used to pin catalog TOTALS
// (classes, skills, spells, gear...). Every import moved one, so two book
// sessions in parallel edited the same lines, and the second to merge was
// wrong until rebased. Now each survey pins its own book's rows on the line
// under its status, and only the rows citing NO surveyed book stay in
// operations.md. Together they still account for every counted row, so a row
// gained or lost anywhere fails a check. scripts/book-rows-lib.mjs has the
// mechanism. The tables come from db/schema.sql, not from a list here.
{
  const tables = citingTables(repoRoot);
  const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
    '--command', `"${bookRowsSql(tables)}"`]);
  let rows = [];
  const out = r.stdout || '';
  for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
    try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) { rows = v.flatMap((x) => x.results || []); break; } }
    catch { /* wrangler's own log line opens with a bracket too */ }
  }
  check('the rows citing each book can be read from the fresh database', rows.length > 1000,
    `${rows.length} rows; ${(r.stderr || '').slice(0, 300)}`);

  const surveyDir = join(appDir, 'docs', 'surveys');
  const surveyed = readdirSync(surveyDir).filter((f) => f.endsWith('.md') && f !== 'README.md')
    .map((f) => f.replace(/\.md$/, ''));
  const { perBook, unsurveyed } = countRowsPerBook(rows,
    { registry: loadBookRegistry(), notBooks: loadNotBooks(), surveyed });
  for (const slug of surveyed) {
    const want = parseRowsLine(readFileSync(join(surveyDir, `${slug}.md`), 'utf8'));
    const got = perBook[slug] || {};
    const same = want !== null && JSON.stringify(Object.entries(want).sort())
      === JSON.stringify(Object.entries(got).sort());
    check(`${slug}: the survey's row counts match a clean build`, same,
      `set the line in docs/surveys/${slug}.md to: ${formatRowsLine(got, tables)}`);
  }

  const OPERATIONS = readFileSync(join(appDir, 'docs', 'operations.md'), 'utf8');
  // Anchored to the table: matching the label anywhere in the file once read a
  // different table's row and asserted the catalog held five spells.
  const TABLE = (OPERATIONS.split('| After | Rows |')[1] || '').replace(/\r\n/g, '\n').split('\n\n')[0];
  const m = /^\|\s*catalog rows citing no surveyed book\s*\|\s*(\d+)\s*\|/m.exec(TABLE);
  check('docs/operations.md: the rows citing no surveyed book match a clean build',
    m && Number(m[1]) === unsurveyed,
    m ? `operations.md says ${m[1]}, a clean build has ${unsurveyed}` : 'no such row in the | After | Rows | table');

  // WHAT THE TOTALS ALSO PROVED, kept without a written number: that each
  // endpoint serves every row the database holds. `vehicles` goes through the
  // codex index because it is the only route that reports it.
  const inDb = {};
  for (const row of rows) inDb[row.t] = (inDb[row.t] ?? 0) + 1;
  const codexIndex = await api('GET', '/codex?section=index');
  const served = {
    classes: classes.body.classes.length,
    skills: catalogs.body.skills.length,
    // One game's own percentages (BOOK-INGEST-AUDIT.md F83); the boot payload
    // is the only route that reports them.
    skill_system_bases: (catalogs.body.skillSystemBases || []).length,
    spells: catalogs.body.spells.length,
    psionic_powers: catalogs.body.psionics.length,
    gear: items.body.items.length,
    vehicles: codexIndex.body.counts?.vehicles,
  };
  for (const [t, got] of Object.entries(served)) {
    check(`the endpoints serve every ${t} row the database holds`, got === inDb[t],
      `served ${got}, the database holds ${inDb[t]}`);
  }
}

// BOOK-INGEST-AUDIT F103. The count above moves for any reason; this pins the
// ROW, because the thing that was wrong was a rules difference and not a
// tally. The catalog row is Rifts Ultimate Edition's entry - four strike
// bonuses - and Palladium Fantasy prints six, so a PF character reading the
// catalog row alone was short two.
{
  const bases = catalogs.body.skillSystemBases || [];
  const pfWp = bases.find((b) => b.skill_name === 'W.P. Targeting' && b.system === 'palladium-fantasy');
  check('Palladium Fantasy has its own W.P. Targeting schedule', !!pfWp,
    'a PF character is back on Rifts Ultimate Edition\'s four strike bonuses');
  const strikes = (t) => { try { return JSON.parse(t || '[]').filter((e) => e?.combat?.strike).length; } catch { return -1; } };
  check('and it prints six strike bonuses where the catalog row prints four',
    strikes(pfWp?.level_bonuses) === 6
    && strikes((catalogs.body.skills.find((s) => s.name === 'W.P. Targeting') || {}).level_bonuses) === 4,
    `override ${strikes(pfWp?.level_bonuses)}, catalog row ${strikes((catalogs.body.skills.find((s) => s.name === 'W.P. Targeting') || {}).level_bonuses)}`);
  // The citation the finding was named for: the row holds RUE's text, so it
  // cites RUE. Production and a fresh build disagreed about this until F103 -
  // production said Palladium Fantasy p.84, a rebuild said Rifts Ultimate
  // Edition with no page - and this is the first check that pins either.
  const wp = catalogs.body.skills.find((s) => s.name === 'W.P. Targeting');
  check('and the catalog row cites the book its text came from',
    wp?.source_book === 'Rifts Ultimate Edition p.328', wp?.source_book);
}


// ── a character, end to end ─────────────────────────────────────────────────
console.log('\n[4/7] Creating a campaign and a character');
const camp = await api('POST', '/campaigns', { name: 'Regression Run', system: 'rifts' });
check('a campaign is created', camp.status === 201 || camp.status === 200, camp.body);
const campaignId = camp.body.id ?? camp.body.campaign?.id;
check('and it has an id', !!campaignId, camp.body);

// Pick a class with no variant, no ability choices and no O.C.C. requirement,
// so the payload stays about the endpoint rather than about class rules.
const cls = classes.body.classes.find((c) => c.id === 'cyber-knight')
  || classes.body.classes.find((c) => !(c.variants || []).length && c.system === 'rifts');
check('a test class is available', !!cls, 'no usable class in /classes');

const attrs = { IQ: 16, ME: 16, MA: 16, PS: 16, PP: 16, PE: 16, PB: 16, Spd: 16 };
const occSkills = (cls.skills?.occ_skills || []).map((s) => ({
  name: typeof s === 'string' ? s : s.name, category: 'Class', type: 'occ', pct: 40, per_level: 5,
})).filter((s) => s.name);

const made = await api('POST', '/characters', {
  campaign_id: campaignId, name: 'Regression Character', class_id: cls.id,
  attributes: attrs, skills: occSkills, abilities: [],
  pools: { hp: 30, sdc: 40, ppe: 20, isp: 0 },
  bio: { alignment: 'Principled' },
});
check('a character is created and passes server validation',
  made.status === 201, JSON.stringify(made.body).slice(0, 300));
const charId = made.body.id;

const sheet = await api('GET', `/characters/${charId}`);
check('its sheet loads', sheet.status === 200 && sheet.body.character?.id === charId, sheet.body);

// me/holdings - the codex's "Your characters with this". It is keyed the way
// the codex keys its entries (lower-cased names, slugs, class ids), and its
// whole scope is the CALLER'S OWN characters: asked as somebody else, none of
// this character may come back, which is the property the route exists to keep.
{
  const mine = await api('GET', '/me/holdings');
  const firstSkill = String(occSkills[0]?.name || '').toLowerCase();
  check('me/holdings lists the caller\'s own character, by class and by skill',
    mine.status === 200
      && (mine.body.characters || []).some((c) => c.id === charId)
      && (mine.body.holds?.classes?.[cls.id] || []).includes(charId)
      && (!firstSkill || (mine.body.holds?.skills?.[firstSkill] || []).includes(charId)),
    JSON.stringify({ status: mine.status, classes: mine.body.holds?.classes, skill: firstSkill }).slice(0, 300));
  const theirs = await apiAs('someone-else-holdings@example.com', 'GET', '/me/holdings');
  const leaked = (theirs.body.characters || []).some((c) => c.id === charId)
    || Object.values(theirs.body.holds || {}).some((b) => Object.values(b).some((ids) => ids.includes(charId)));
  check('and asked as somebody else, none of it comes back',
    theirs.status === 200 && !leaked && (theirs.body.characters || []).length === 0,
    JSON.stringify(theirs.body).slice(0, 300));
}

// A fighting style is a level schedule (RUE p.347), and the only proof that
// matters is the number the sheet actually serves. Every piece has to line up -
// the column exists, the data script ran, the loader selects it, compose passes
// the level, derive treats attacks_base as a floor - and any one of them failing
// looks like a character who simply fights slightly worse.
const h2hChar = await api('POST', '/characters', {
  campaign_id: campaignId, name: 'Trained Fighter', class_id: cls.id, level: 1,
  attributes: attrs, skills: [{ name: 'Hand to Hand: Expert', pct: 0, per_level: 0, type: 'occ' }],
  abilities: [],
});
if (h2hChar.status === 200 || h2hChar.status === 201) {
  const id = h2hChar.body.id;
  const s1 = await api('GET', `/characters/${id}`);
  const notes1 = s1.body.skill_level_notes || [];
  check('a first level Expert is served four attacks per melee',
    s1.body.character?.combat?.attacks === 4 || s1.body.class?.bonuses?.combat?.attacks_base === 4,
    JSON.stringify({ combat: s1.body.character?.combat, bonuses: s1.body.class?.bonuses?.combat }));
  check('and the moves the level grants come back as text',
    notes1.length > 0 && notes1.every((n) => n.level <= 1), JSON.stringify(notes1));

  globalThis.__h2hId = id;
  globalThis.__h2hNotes1 = notes1.length;
} else {
  check('a character can be created with a Hand to Hand skill', false, h2hChar.body);
}

// A background table's result can grant bonuses (js/rules.js): rolled once in
// the wizard, sent inside rolled_bonuses, and summed by derive like a class
// bonus. The create has to keep the block, and the sheet has to serve it back
// where derive.characterBonuses reads it - a create that rebuilt the column
// from its two class halves would drop it without an error.
{
  const background = { attributes: { PS: 5 }, combat: { strike: 2 }, saves: { magic: 1 } };
  const bgChar = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'Background Grant', class_id: cls.id, level: 1,
    attributes: attrs, skills: occSkills, abilities: [],
    rolled_bonuses: { combat: {}, saves: {}, background },
    bio: { alignment: 'Principled' },
  });
  const got = bgChar.status === 201 ? await api('GET', `/characters/${bgChar.body.id}`) : null;
  const stored = got?.body?.character?.rolled_bonuses?.background;
  check('a background table\'s grant is stored with the character it was rolled for',
    JSON.stringify(stored) === JSON.stringify(background),
    JSON.stringify({ status: bgChar.status, body: bgChar.status === 201 ? stored : bgChar.body }));
  await import('../js/derive.js');  // a classic script: installs globalThis.derive
  const D = globalThis.derive;
  const c = got?.body?.character || {};
  const k = got?.body?.class || {};
  const withBg = D.classBonuses(k, c.level, D.characterBonuses(c));
  const without = D.classBonuses(k, c.level, D.characterBonuses({ ...c, rolled_bonuses: { combat: {}, saves: {} } }));
  check('and derive sums it into the served character\'s numbers like a class bonus',
    withBg.attributes.PS === (without.attributes.PS || 0) + 5
      && withBg.combat.strike === (without.combat.strike || 0) + 2
      && withBg.saves.magic === (without.saves.magic || 0) + 1,
    JSON.stringify({ withBg, without }));
}
check('and reports write permission for its owner', sheet.body.can_write === true, sheet.body.can_write);

// the guard folded into requireCharacter, on a real request
const missing = await api('GET', '/characters/99999999');
check('a character that does not exist is a 404, not a 403', missing.status === 404, missing.status);

// ── a campaign with no character in it ──────────────────────────────────────
// The list's "Create a campaign" form makes a campaign on its own. Before it,
// every campaign was born in the wizard alongside a character, so nothing here
// had ever run with a G.M. who owns no characters row - and the G.M. is
// campaigns.gm_email, so nothing SHOULD need one. Each claim below is a place
// that could have assumed otherwise.
{
  const loneGm = 'lone-gm@example.com';
  const made = await apiAs(loneGm, 'POST', '/campaigns',
    { name: '  The Empty Table  ', system: cls.system, description: 'Prep before anyone rolls.', open: false });
  const lone = made.body.campaign || {};
  check('a campaign is created with no character behind it',
    made.status === 201 && lone.gm_email === loneGm && lone.name === 'The Empty Table',
    JSON.stringify(made.body));
  check('and the create request keeps its description and open flag',
    lone.description === 'Prep before anyone rolls.' && lone.open === 0, JSON.stringify(lone));
  const bare = await api('POST', '/campaigns', { name: 'Wizard Shape', system: 'rifts' });
  check('while the wizard\'s two-field create still makes an open campaign with no description',
    bare.status === 201 && bare.body.campaign?.open === 1 && bare.body.campaign?.description === null,
    JSON.stringify(bare.body));
  const badDesc = await apiAs(loneGm, 'POST', '/campaigns', { name: 'X', system: 'rifts', description: 7 });
  check('a description that is not text is a 400', badDesc.status === 400, badDesc.status);

  // The "Your campaigns" list is campaignList.pick() over two requests. Run the
  // page's own code against this G.M.'s real responses, not a copy of its rule.
  const [listed, mine] = await Promise.all([
    apiAs(loneGm, 'GET', '/campaigns'), apiAs(loneGm, 'GET', '/characters?mine=1')]);
  const ctx = { window: {} };
  vm.runInNewContext(readFileSync(join(appDir, 'js', 'campaign-list.js'), 'utf8'), ctx);
  const shown = ctx.window.campaignList.pick(listed.body.campaigns, mine.body.characters, loneGm);
  const row = shown.find((c) => c.id === lone.id);
  check('it is in its G.M.\'s "Your campaigns" though they own no character',
    (mine.body.characters || []).length === 0 && row?.is_gm === true,
    JSON.stringify({ mine: mine.body.characters?.length, row }));
  check('and its players count reads 0', row?.character_count === 0, JSON.stringify(row));

  const page = await apiAs(loneGm, 'GET', `/campaigns/${lone.id}`);
  check('the campaign page gives that G.M. G.M. access',
    page.status === 200 && page.body.is_gm === true && page.body.is_member === true,
    JSON.stringify({ status: page.status, is_gm: page.body.is_gm, is_member: page.body.is_member }));

  // A PLAYER at the G.M.-only endpoints - a member, so the refusal has to come
  // from the G.M. check and not from membership, which a stranger hits first
  // (seen: with generate's G.M. guard removed, a stranger was still refused).
  // The G.M. opens the door and the player joins by creating a character.
  await apiAs(loneGm, 'PATCH', `/campaigns/${lone.id}`, { open: true });
  const player = 'lone-player@example.com';
  const joined = await apiAs(player, 'POST', '/characters', {
    campaign_id: lone.id, name: 'First Player', class_id: cls.id,
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
  });
  check('a player can join it', joined.status === 201, JSON.stringify(joined.body).slice(0, 200));
  const gen = await apiAs(player, 'POST', `/campaigns/${lone.id}/npcs/generate`, { class_id: cls.id });
  const patch = await apiAs(player, 'PATCH', `/campaigns/${lone.id}`, { gm_notes: 'mine now' });
  // A member write, from somebody who owns no character here and so is not in it.
  const npcsPost = await apiAs('stranger@example.com', 'POST', `/campaigns/${lone.id}/npcs`, { name: 'Gate Crasher' });
  check('a player in it is still refused its G.M. endpoints',
    gen.status === 403 && patch.status === 403,
    JSON.stringify({ generate: gen.status, patch: patch.status }));
  check('and a stranger is not a member of it', npcsPost.status === 403, `POST npcs → ${npcsPost.status}`);

  // A DOSSIER IS DELETED BY WHOEVER MADE IT, OR THE G.M. Any member could
  // delete anybody's until 2026-10-10. Two members here, so the refusal has to
  // come from authorship and not from membership.
  {
    const dossiers = `/campaigns/${lone.id}/npcs`;
    const idOf = (r) => r.body.npc?.id ?? r.body.id;
    const byGm = idOf(await apiAs(loneGm, 'POST', dossiers, { name: 'Made By The GM' }));
    const byPlayer = idOf(await apiAs(player, 'POST', dossiers, { name: 'Made By A Player' }));
    const second = 'lone-second@example.com';
    const joined2 = await apiAs(second, 'POST', '/characters', {
      campaign_id: lone.id, name: 'Second Player', class_id: cls.id,
      attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
    });
    check('a second player joins, and both dossiers exist',
      joined2.status === 201 && !!byGm && !!byPlayer, JSON.stringify({ joined2: joined2.status, byGm, byPlayer }));

    const flags = async (who, id) => (await apiAs(who, 'GET', `${dossiers}/${id}`)).body.can_delete;
    check('the dossier says who may delete it: its maker and the G.M., not another member',
      await flags(player, byPlayer) === true && await flags(loneGm, byPlayer) === true
      && await flags(second, byPlayer) === false && await flags(player, byGm) === false,
      JSON.stringify({ maker: await flags(player, byPlayer), gm: await flags(loneGm, byPlayer),
        other: await flags(second, byPlayer), playerOnGms: await flags(player, byGm) }));

    const other = await apiAs(second, 'DELETE', `${dossiers}/${byPlayer}`);
    const onGms = await apiAs(player, 'DELETE', `${dossiers}/${byGm}`);
    const still = await apiAs(loneGm, 'GET', dossiers);
    check('another member is refused, and so is a player at the one the G.M. made',
      other.status === 403 && onGms.status === 403, JSON.stringify({ other: other.status, onGms: onGms.status }));
    check('and a refused delete removed nothing',
      [byGm, byPlayer].every((id) => (still.body.npcs || []).some((n) => n.id === id)),
      JSON.stringify((still.body.npcs || []).map((n) => n.id)));
    const edit = await apiAs(second, 'PATCH', `${dossiers}/${byPlayer}`, { faction: 'Edited by another member' });
    check('editing a dossier somebody else made is still open to any member', edit.status === 200, edit.status);

    const own = await apiAs(player, 'DELETE', `${dossiers}/${byPlayer}`);
    check('its maker can delete it', own.status === 200, own.status);
    const third = idOf(await apiAs(second, 'POST', dossiers, { name: 'Made By The Second' }));
    const gmTakes = await apiAs(loneGm, 'DELETE', `${dossiers}/${third}`);
    const gmOwn = await apiAs(loneGm, 'DELETE', `${dossiers}/${byGm}`);
    check('and the G.M. can delete any of them', gmTakes.status === 200 && gmOwn.status === 200,
      JSON.stringify({ gmTakes: gmTakes.status, gmOwn: gmOwn.status }));
    // The second player leaves, so the campaign below still has exactly the
    // one character its delete is refused over.
    const gone = await apiAs(second, 'DELETE', `/characters/${joined2.body.character?.id ?? joined2.body.id}`);
    check('and the second player can leave again', gone.status === 200, gone.status);
  }

  // DELETING IT. Only the G.M. who created it, and not while another player's
  // character is in it: a deleted campaign hides every character in it, so a
  // delete that ignored them would take the player's sheet too. The G.M.'s own
  // things - a setting page, a statted NPC - are theirs, and are hidden with it
  // (migration 092; the block after the next one asks what is kept).
  const byPlayer = await apiAs(player, 'DELETE', `/campaigns/${lone.id}`);
  const byStranger = await apiAs('stranger@example.com', 'DELETE', `/campaigns/${lone.id}`);
  check('only its G.M. can delete a campaign',
    byPlayer.status === 403 && byStranger.status === 403,
    JSON.stringify({ player: byPlayer.status, stranger: byStranger.status }));
  const blocked = await apiAs(loneGm, 'DELETE', `/campaigns/${lone.id}`);
  check('and not while another player still has a character in it, which it names',
    blocked.status === 409 && blocked.body.characters?.[0]?.name === 'First Player',
    JSON.stringify(blocked.body));

  const prep = await apiAs(loneGm, 'POST', `/campaigns/${lone.id}/entries`, { title: 'Prep' });
  const gmNpc = await apiAs(loneGm, 'POST', '/characters', {
    campaign_id: lone.id, name: 'Lone NPC', class_id: cls.id, kind: 'npc',
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
  });
  await apiAs(player, 'DELETE', `/characters/${joined.body.id}`);
  const deleted = await apiAs(loneGm, 'DELETE', `/campaigns/${lone.id}`);
  const [after, pageAfter, npcAfter] = await Promise.all([
    apiAs(loneGm, 'GET', `/campaigns/${lone.id}`),
    apiAs(loneGm, 'GET', `/campaigns/${lone.id}/entries/${prep.body.entry?.id}`),
    apiAs(loneGm, 'GET', `/characters/${gmNpc.body.id}`),
  ]);
  check('once the players are out, its G.M. deletes it',
    prep.status === 201 && gmNpc.status === 201 && deleted.status === 200 && after.status === 404,
    JSON.stringify({ page: prep.status, npc: gmNpc.status, deleted: deleted.status, after: after.status }));
  check('and its setting pages and the G.M.\'s own characters are hidden with it',
    pageAfter.status === 404 && npcAfter.status === 404,
    JSON.stringify({ page: pageAfter.status, npc: npcAfter.status }));
}

// ── deleting a character marks it deleted (migration 091) ───────────────────
// The DELETE used to remove the row, and twenty foreign keys cascade from
// `characters`, so a mistaken delete could not be undone. Now it sets
// `deleted_at` and every read skips the row. Two players in one campaign, one
// deletes their character, and each place a deleted character could come back
// is asked: the row, its journal, both lists, the sheet, two routes under it,
// the campaign's count, membership, and the G.M.'s campaign delete.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((x) => x.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    return [];
  };
  const gm = 'soft-gm@example.com', keeps = 'soft-keeps@example.com', leaves = 'soft-leaves@example.com';
  const made = await apiAs(gm, 'POST', '/campaigns', { name: 'Soft Delete Table', system: cls.system, open: true });
  const camp = made.body.campaign || {};
  const join = (who, name) => apiAs(who, 'POST', '/characters', {
    campaign_id: camp.id, name, class_id: cls.id,
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
  });
  const kept = await join(keeps, 'Stays At The Table');
  const gone = await join(leaves, 'Leaves The Table');
  const goneId = gone.body.id;
  const posted = await apiAs(leaves, 'POST', '/journal', { character_id: goneId, body: 'What I saw.' });
  const countOf = async () => ((await apiAs(gm, 'GET', '/campaigns')).body.campaigns || [])
    .find((c) => c.id === camp.id)?.character_count;
  const countBefore = await countOf();
  check('two players join one campaign, and one writes in the journal',
    made.status === 201 && kept.status === 201 && gone.status === 201
      && [200, 201].includes(posted.status) && countBefore === 2,
    JSON.stringify({ camp: made.status, kept: kept.status, gone: gone.status, posted: posted.status, countBefore }));

  // Something the leaving character took from the party stash, so the history
  // has a claimant to name once it is deleted (read below).
  const LANTERN = 'Soft delete lantern';
  const stashed = await apiAs(leaves, 'POST', `/campaigns/${camp.id}/items`, { custom_name: LANTERN, qty: 1 });
  const claimed = await apiAs(leaves, 'POST', `/campaigns/${camp.id}/items/${stashed.body.item?.id}`,
    { claim_for_character_id: goneId });
  check('it claims an item from the party stash first',
    stashed.status === 201 && claimed.status === 200,
    JSON.stringify({ stashed: stashed.status, claimed: claimed.body }));

  const del = await apiAs(leaves, 'DELETE', `/characters/${goneId}`);
  check('its owner deletes the character', del.status === 200, JSON.stringify(del.body));

  const row = q(`SELECT id, deleted_at FROM characters WHERE id = ${Number(goneId)}`)[0];
  check('the row is still there, with deleted_at set', !!row && !!row.deleted_at, JSON.stringify(row ?? null));
  const journal = q(`SELECT count(*) AS n FROM journal_entries WHERE character_id = ${Number(goneId)}`)[0];
  check('and its journal entry is still attached to it', journal?.n === 1, JSON.stringify(journal ?? null));

  const [roster, mine, sheetAsOwner, sheetAsGm, events, items, page] = await Promise.all([
    apiAs(gm, 'GET', `/characters?campaign_id=${camp.id}`),
    apiAs(leaves, 'GET', '/characters?mine=1'),
    apiAs(leaves, 'GET', `/characters/${goneId}`),
    apiAs(gm, 'GET', `/characters/${goneId}`),
    apiAs(leaves, 'GET', `/characters/${goneId}/events`),
    apiAs(leaves, 'POST', `/characters/${goneId}/items`, { custom_name: 'A keepsake', qty: 1 }),
    apiAs(leaves, 'GET', `/campaigns/${camp.id}`),
  ]);
  const ids = (r) => (r.body.characters || []).map((c) => c.id);
  check('it is in neither the campaign roster nor its owner\'s list',
    roster.status === 200 && !ids(roster).includes(goneId) && ids(roster).includes(kept.body.id)
      && roster.body.total === 1 && mine.status === 200 && !ids(mine).includes(goneId),
    JSON.stringify({ roster: ids(roster), total: roster.body.total, mine: ids(mine) }));
  check('its sheet answers as a missing one does, to its owner and the G.M.',
    sheetAsOwner.status === 404 && sheetAsGm.status === 404,
    JSON.stringify({ owner: sheetAsOwner.status, gm: sheetAsGm.status }));
  check('and the routes under it refuse it',
    events.status === 404 && items.status === 404,
    JSON.stringify({ events: events.status, items: items.status }));
  const countAfter = await countOf();
  check('the campaign counts one character fewer', countAfter === countBefore - 1,
    JSON.stringify({ countBefore, countAfter }));
  check('and its owner is no longer a member', page.status === 200 && page.body.is_member === false,
    JSON.stringify({ status: page.status, is_member: page.body.is_member }));
  const blocked = await apiAs(gm, 'DELETE', `/campaigns/${camp.id}`);
  check('the G.M.\'s campaign delete is blocked by the player still in it, and not by the deleted one',
    blocked.status === 409 && (blocked.body.characters || []).map((c) => c.name).join() === 'Stays At The Table',
    JSON.stringify(blocked.body));

  // The stash history says who took a thing, and a character deleted since
  // still took it: the history keeps its name (Nate, 2026-10-19).
  const history = ((await apiAs(gm, 'GET', `/campaigns/${camp.id}/items?include_removed=1`)).body.items || [])
    .filter((i) => i.custom_name === LANTERN);
  check('the stash history still names the deleted character that claimed an item',
    history.length === 1 && history[0].claimed_by_character_id === goneId
      && history[0].claimed_by_name === 'Leaves The Table',
    JSON.stringify(history.map((i) => [i.claimed_by_character_id, i.claimed_by_name])));

  // A dossier's statted sheet (migration 071), deleted. The hard delete set
  // the link to NULL; the mark leaves the id stored, so every read of the
  // dossier answers null while the sheet is deleted, and the stored id is
  // what brings the link back when the sheet is restored by SQL.
  const rolled = await apiAs(gm, 'POST', `/campaigns/${camp.id}/npcs/generate`, { class_id: cls.id, name: 'Ferryman Oake' });
  const sheetId = rolled.body.npcs?.[0]?.id;
  const dossier = await apiAs(gm, 'POST', `/campaigns/${camp.id}/npcs`, { name: 'The Ferryman' });
  const npcId = dossier.body.npc?.id;
  const linked = await apiAs(gm, 'PATCH', `/campaigns/${camp.id}/npcs/${npcId}`, { character_id: sheetId });
  const sheetDel = await apiAs(gm, 'DELETE', `/characters/${sheetId}`);
  check('the G.M. links a dossier to an NPC sheet, then deletes the sheet',
    rolled.status === 201 && !!sheetId && linked.body.npc?.character_id === sheetId && sheetDel.status === 200,
    JSON.stringify({ rolled: rolled.status, dossier: dossier.status, linked: linked.body.npc?.character_id, del: sheetDel.status }));
  const links = async () => {
    const [one, list, edited] = await Promise.all([
      apiAs(gm, 'GET', `/campaigns/${camp.id}/npcs/${npcId}`),
      apiAs(gm, 'GET', `/campaigns/${camp.id}/npcs`),
      apiAs(gm, 'PATCH', `/campaigns/${camp.id}/npcs/${npcId}`, { faction: 'River Guild' }),
    ]);
    return {
      one: one.body.npc?.character_id,
      list: (list.body.npcs || []).find((n) => n.id === npcId)?.character_id,
      edited: edited.body.npc?.character_id,
    };
  };
  const whileGone = await links();
  check('every dossier read gives the G.M. no link to the deleted sheet: the dossier, the roster, an edit',
    whileGone.one === null && whileGone.list === null && whileGone.edited === null, JSON.stringify(whileGone));
  const stored = q(`SELECT character_id FROM npcs WHERE id = ${Number(npcId)}`)[0];
  check('while the dossier row still holds the sheet\'s id', stored?.character_id === sheetId, JSON.stringify(stored ?? null));
  q(`UPDATE characters SET deleted_at = NULL WHERE id = ${Number(sheetId)}`);
  const restored = await links();
  check('so restoring the sheet by SQL brings the link back',
    restored.one === sheetId && restored.list === sheetId && restored.edited === sheetId, JSON.stringify(restored));
  await apiAs(gm, 'DELETE', `/characters/${sheetId}`);
}

// ── deleting a campaign marks it deleted (migration 092) ────────────────────
// The DELETE used to remove the row, after deleting its pictures from R2, and
// `characters.campaign_id` cascades: every character, page, stash item and
// dossier went with it, and nothing could be put back. Now it sets
// `deleted_at`, leaves every child attached and every object in the bucket,
// and every read skips the campaign - and the characters in it, whose own
// `deleted_at` stays NULL so that clearing the campaign's brings them back.
// Restore is that column, by SQL (Nate, 2026-10-12), so this asks both ways.
{
  // One line: the command goes through a shell, which a newline would end.
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command',
      `"${sql.replace(/\s+/g, ' ')}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((x) => x.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    return [];
  };
  const gm = 'soft-camp-gm@example.com';
  const made = await apiAs(gm, 'POST', '/campaigns', { name: 'Soft Deleted Campaign', system: cls.system, open: true });
  const camp = made.body.campaign || {};
  const cid = Number(camp.id);
  const pc = await apiAs(gm, 'POST', '/characters', {
    campaign_id: cid, name: 'Kept In The Campaign', class_id: cls.id,
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
  });
  const pcId = pc.body.id;
  const page = await apiAs(gm, 'POST', `/campaigns/${cid}/entries`, { title: 'The Docks' });
  const note = await apiAs(gm, 'POST', '/journal', { character_id: pcId, body: 'We reached the docks.' });
  const stash = await apiAs(gm, 'POST', `/campaigns/${cid}/items`, { custom_name: 'Shared Rope', qty: 1 });
  const npc = await apiAs(gm, 'POST', `/campaigns/${cid}/npcs`, { name: 'Harbourmaster Quill' });
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  const upRes = await fetch(BASE + `/campaigns/${cid}/entries/${page.body.entry?.id}/images`,
    { method: 'POST', headers: { 'Content-Type': 'image/png', 'Cf-Access-Authenticated-User-Email': gm }, body: png });
  const up = { status: upRes.status, body: await upRes.json().catch(() => ({})) };
  const imageId = up.body.image?.id;
  check('a campaign with a character, a note, a page, a picture, a stash item and a dossier',
    made.status === 201 && pc.status === 201 && [200, 201].includes(note.status) && page.status === 201
      && stash.status === 201 && npc.status === 201 && up.status === 201,
    JSON.stringify({ camp: made.status, pc: pc.status, note: note.status, page: page.status, stash: stash.status,
      npc: npc.status, image: up.status }));

  const del = await apiAs(gm, 'DELETE', `/campaigns/${cid}`);
  check('its G.M. deletes it', del.status === 200, JSON.stringify(del.body));

  const row = q(`SELECT id, deleted_at FROM campaigns WHERE id = ${cid}`)[0];
  check('the campaign row is still there, with deleted_at set', !!row && !!row.deleted_at,
    JSON.stringify(row ?? null));
  const kids = q(`SELECT
      (SELECT count(*) FROM characters WHERE campaign_id = ${cid} AND deleted_at IS NULL) AS characters,
      (SELECT count(*) FROM campaign_entries WHERE campaign_id = ${cid}) AS pages,
      (SELECT count(*) FROM journal_entries WHERE campaign_id = ${cid}) AS notes,
      (SELECT count(*) FROM campaign_images WHERE campaign_id = ${cid}) AS images,
      (SELECT count(*) FROM campaign_items WHERE campaign_id = ${cid}) AS stash,
      (SELECT count(*) FROM npcs WHERE campaign_id = ${cid}) AS npcs`)[0] || {};
  check('and every child is still attached to it, its character not marked deleted',
    kids.characters === 1 && kids.pages === 1 && kids.notes === 1 && kids.stash === 1 && kids.npcs === 1
      && kids.images === 1,
    JSON.stringify(kids));

  // Everywhere the campaign or its character could come back.
  const ask = () => Promise.all([
    apiAs(gm, 'GET', '/campaigns'),
    apiAs(gm, 'GET', `/campaigns/${cid}`),
    apiAs(gm, 'GET', `/campaigns/${cid}/items`),
    apiAs(gm, 'GET', `/campaigns/${cid}/npcs`),
    apiAs(gm, 'GET', '/characters?mine=1'),
    apiAs(gm, 'GET', `/characters?campaign_id=${cid}`),
    apiAs(gm, 'GET', `/characters/${pcId}`),
    apiAs(gm, 'GET', `/campaigns/${cid}/images/${imageId}`),
  ]);
  const listed = (r, key) => (r.body?.[key] || []).map((x) => x.id);
  const [list, campPage, items, npcs, mine, roster, sheet, image] = await ask();
  check('it is in no campaign list, and its page and the routes under it answer as missing',
    list.status === 200 && !listed(list, 'campaigns').includes(cid)
      && campPage.status === 404 && items.status === 404 && npcs.status === 404
      && !!imageId && image.status === 404,
    JSON.stringify({ listed: listed(list, 'campaigns').includes(cid), page: campPage.status,
      items: items.status, npcs: npcs.status, image: image.status }));
  check('its character is in neither its owner\'s list nor a roster, and its sheet answers as missing',
    mine.status === 200 && !listed(mine, 'characters').includes(pcId)
      && !listed(roster, 'characters').includes(pcId) && sheet.status === 404,
    JSON.stringify({ mine: listed(mine, 'characters').includes(pcId), roster: roster.status,
      sheet: sheet.status }));
  const join = await apiAs(gm, 'POST', '/characters', {
    campaign_id: cid, name: 'Too Late', class_id: cls.id,
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
  });
  check('and no character can be made in it', join.status === 404, JSON.stringify(join.body));

  // Restore: the column, by SQL, and nothing else.
  q(`UPDATE campaigns SET deleted_at = NULL WHERE id = ${cid}`);
  const [list2, campPage2, items2, npcs2, mine2, roster2, sheet2, image2] = await ask();
  check('clearing deleted_at by SQL brings the campaign back whole',
    listed(list2, 'campaigns').includes(cid) && campPage2.status === 200
      && listed(items2, 'items').includes(stash.body.item?.id)
      && listed(npcs2, 'npcs').includes(npc.body.npc?.id),
    JSON.stringify({ listed: listed(list2, 'campaigns').includes(cid), page: campPage2.status,
      items: listed(items2, 'items'), npcs: listed(npcs2, 'npcs') }));
  check('and its character with it',
    listed(mine2, 'characters').includes(pcId) && listed(roster2, 'characters').includes(pcId)
      && sheet2.status === 200,
    JSON.stringify({ mine: listed(mine2, 'characters').includes(pcId),
      roster: listed(roster2, 'characters').includes(pcId), sheet: sheet2.status }));
  // The delete no longer empties the bucket (Nate, 2026-10-12: a deleted
  // campaign keeps its pictures), so the picture is still there to serve.
  check('and its picture is still in the bucket',
    image2.status === 200,
    JSON.stringify({ upload: up.status, image: image2.status }));
}

// ── 100 Claude calls per person in any 24 hours ─────────────────────────────
// A G.M. who has made 100 calls in the last day asks the proxy, the campaign
// Ask and the NPC sweep. Each must answer 429 with a sentence saying when the
// next call frees up and a Retry-After header: the two campaign routes turn
// any upstream failure into a 502, and that is what a limit there must not
// look like. None of these requests could reach the model if the limit were
// broken - the proxy's model is not allowed, and the campaign has no notes to
// ask about or sweep - so a regression here costs nothing on a machine that
// holds a real key. The admin, no-email, window and fail-open cases are run
// against the function itself in the smoke suite.
{
  const who = 'call-limit-gm@example.com';
  const made = await apiAs(who, 'POST', '/campaigns', { name: 'Over The Call Limit', system: cls.system, open: true });
  const cid = Number(made.body.campaign?.id);
  const seed = join(state, 'call-limit-seed.sql');
  writeFileSync(seed, `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 100)
INSERT INTO claude_usage (email, endpoint, status, created_at)
SELECT '${who}', 'proxy', 200, datetime('now', '-' || i || ' minutes') FROM n;
`, 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', seed]);
  check('a G.M. with a campaign, and 100 Claude calls in the last day',
    made.status === 201 && seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout));

  const origin = BASE.slice(0, BASE.indexOf('/api/'));
  const post = async (url, body) => {
    const res = await fetch(url, { method: 'POST', body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', 'Cf-Access-Authenticated-User-Email': who } });
    const text = await res.text();
    let payload = null;
    try { payload = JSON.parse(text); } catch { payload = { raw: text.slice(0, 200) }; }
    return { status: res.status, retry: Number(res.headers.get('Retry-After')), body: payload };
  };
  const [proxy, ask, sweep] = await Promise.all([
    post(`${origin}/api/claude`, { model: 'not-an-allowed-model', max_tokens: 10, messages: [{ role: 'user', content: 'hi' }] }),
    post(`${BASE}/campaigns/${cid}/ask`, { question: 'What happened last time?' }),
    post(`${BASE}/campaigns/${cid}/npcs/sweep`, {}),
  ]);
  const refused = (r) => r.status === 429 && r.retry > 0 && r.retry <= 86400
    && /frees up at \d{4}-\d\d-\d\d \d\d:\d\d UTC/.test(r.body?.error || '');
  check('the proxy refuses the 101st call with a 429 saying when the next frees up, and Retry-After',
    refused(proxy), JSON.stringify(proxy));
  check('so does the campaign Ask, as a 429 and not a 502', refused(ask), JSON.stringify(ask));
  check('and the NPC sweep', refused(sweep), JSON.stringify(sweep));

  const countFile = join(state, 'call-limit-count.sql');
  writeFileSync(countFile, `SELECT count(*) AS n FROM claude_usage WHERE email = '${who}';`, 'utf8');
  const counted = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--file', countFile]);
  let rows = null;
  try { rows = JSON.parse(counted.stdout)[0].results[0].n; } catch { /* reported below */ }
  check('and no refusal wrote a usage row, or refusals would hold the window shut', rows === 100,
    String(rows ?? (counted.stdout || counted.stderr || '').slice(-200)));
}

// ── the ledger, search, the sweep's accept and dismiss, and the journal edit ─
// Two campaigns under one G.M., with a player in the first who wrote the note
// and another who did not. The G.M. has already made 100 Claude calls today, so
// a sweep accept or dismiss that met the call limit would answer 429 here.
{
  const gm = 'ledger-gm@example.com';
  const author = 'ledger-author@example.com';
  const other = 'ledger-other@example.com';
  const outsider = 'ledger-outsider@example.com';
  const made = await apiAs(gm, 'POST', '/campaigns', { name: 'Ledger Table', system: cls.system, open: true });
  const made2 = await apiAs(gm, 'POST', '/campaigns', { name: 'Ledger Table Next Door', system: cls.system });
  const cid = Number(made.body.campaign?.id);
  const nextDoor = Number(made2.body.campaign?.id);
  const at = `/campaigns/${cid}`;
  const join1 = (who, name) => apiAs(who, 'POST', '/characters', {
    campaign_id: cid, name, class_id: cls.id,
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
  });
  const pcs = [await join1(author, 'Ledger Author'), await join1(other, 'Ledger Other')];
  const note = await apiAs(author, 'POST', '/journal',
    { campaign_id: cid, title: 'The mill', body: 'A quibblewort grew by the mill.' });
  const elsewhere = await apiAs(gm, 'POST', '/journal',
    { campaign_id: nextDoor, title: 'Next door', body: 'A quibblewort grew there too.' });
  const noteId = note.body.entry?.id;
  const elsewhereId = elsewhere.body.entry?.id;
  const seed = join(state, 'ledger-seed.sql');
  writeFileSync(seed, `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 100)
INSERT INTO claude_usage (email, endpoint, status, created_at)
SELECT '${gm}', 'proxy', 200, datetime('now', '-' || i || ' minutes') FROM n;
`, 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', seed]);
  check('two campaigns, two players and a note in each, for the ledger, search, sweep and journal checks',
    [made, made2, ...pcs, note, elsewhere].every((r) => r.status === 201) && !!noteId && !!elsewhereId
      && seeded.status === 0,
    JSON.stringify([made, made2, ...pcs, note, elsewhere].map((r) => r.status)) + cleanErr(seeded.stderr || ''));

  // The ledger. Two spellings of one currency are one pile of money.
  const pay = (body, who = gm) => apiAs(who, 'POST', `${at}/currency`, body);
  const paid = [await pay({ currency: 'gold', delta: 50 }), await pay({ currency: 'gold', delta: -20 }),
    await pay({ currency: 'silver', delta: 7 }),
    await pay({ currency: 'Credits ', delta: 100 }), await pay({ currency: 'credits', delta: 11 })];
  const purse = await apiAs(author, 'GET', `${at}/currency`);
  const pile = (re) => (purse.body.balances || []).filter((b) => re.test(b.currency))
    .map((b) => `${b.currency}:${b.balance}/${b.entries}`).join(' ');
  check('the ledger adds each currency up by itself, with its count of entries',
    paid.every((r) => r.status === 201) && purse.status === 200
      && pile(/gold|silver/) === 'gold:30/2 silver:7/1', JSON.stringify(purse.body.balances));
  check('and "Credits " and "credits" land in one balance', pile(/credits/i) === 'credits:111/2',
    JSON.stringify(purse.body.balances));
  const unnamed = await pay({ delta: 5 });
  check('a ledger entry with no currency is refused',
    unnamed.status === 400 && /currency is required/.test(unnamed.body.error || ''), unnamed);
  const longName = await pay({ currency: 'c'.repeat(41), delta: 5 });
  check('and one whose currency is over 40 characters',
    longName.status === 400 && /too long/.test(longName.body.error || ''), longName);
  const peek = await apiAs(outsider, 'GET', `${at}/currency`);
  check('someone outside the campaign cannot read its ledger', peek.status === 403 && !peek.body.balances, peek);
  const slip = await pay({ currency: 'gold', delta: 1000 }, outsider);
  check('or write to it', slip.status === 403, slip);

  // Search.
  const hit = await apiAs(other, 'GET', `${at}/search?q=quibblewort`);
  check('search finds the note holding the word, and not another campaign\'s',
    hit.status === 200 && hit.body.total === 1 && hit.body.entries?.length === 1 && hit.body.entries[0].id === noteId,
    hit);
  const blank = await apiAs(other, 'GET', `${at}/search?q=`);
  check('an empty search answers an empty page without running one',
    blank.status === 200 && blank.body.entries?.length === 0 && blank.body.total === 0
      && blank.body.limit === 0 && blank.body.query === null, blank);
  const pry = await apiAs(outsider, 'GET', `${at}/search?q=quibblewort`);
  check('someone outside the campaign cannot search it', pry.status === 403 && !pry.body.entries, pry);

  // The sweep's second step: accept a proposed name, or dismiss it.
  const sweep = (mode, body, who = gm) => apiAs(who, 'POST', `${at}/npcs/sweep?${mode}=1`, body);
  const accepted = await sweep('accept',
    { name: 'Miller Oswin', description: 'Keeps the mill.', entry_ids: [noteId, elsewhereId] });
  const dossier = await apiAs(gm, 'GET', `${at}/npcs/${accepted.body.npc_id}`);
  check('accepting a proposed name creates its dossier',
    accepted.status === 201 && accepted.body.created === true && dossier.body.npc?.name === 'Miller Oswin'
      && dossier.body.npc?.description === 'Keeps the mill.', [accepted, dossier.body.npc]);
  check('linked to this campaign\'s note and not to the other campaign\'s',
    JSON.stringify((dossier.body.mentions || []).map((m) => [m.id, m.source])) === JSON.stringify([[noteId, 'ai']]),
    dossier.body.mentions);
  const again = await sweep('accept', { name: 'miller oswin' });
  const oswins = ((await apiAs(gm, 'GET', `${at}/npcs`)).body.npcs || []).filter((n) => /oswin/i.test(n.name));
  check('accepting the same name again answers the same dossier and adds no second one',
    again.status === 200 && again.body.created === false && again.body.npc_id === accepted.body.npc_id
      && oswins.length === 1, [again, oswins.map((n) => n.name)]);
  const nobody = await sweep('accept', { description: 'No name.' });
  check('accepting with no name is refused',
    nobody.status === 400 && /name is required/.test(nobody.body.error || ''), nobody);
  const dismissed = [await sweep('dismiss', { name: 'The Guard' }), await sweep('dismiss', { name: 'The Guard' })];
  const nothing = await sweep('dismiss', {});
  check('dismissing with no name is refused',
    nothing.status === 400 && /name is required/.test(nothing.body.error || ''), nothing);
  const pushy = [await sweep('accept', { name: 'Gate Crasher' }, outsider),
    await sweep('dismiss', { name: 'Gate Crasher' }, outsider)];
  check('someone outside the campaign can neither accept nor dismiss',
    pushy.every((r) => r.status === 403), pushy);
  // No route lists the dismissed names, so the table is asked.
  const countFile = join(state, 'ledger-count.sql');
  writeFileSync(countFile, `SELECT (SELECT count(*) FROM npc_proposals_dismissed WHERE campaign_id = ${cid}) AS rows_kept,
  (SELECT group_concat(name) FROM npc_proposals_dismissed WHERE campaign_id = ${cid}) AS names,
  (SELECT count(*) FROM claude_usage WHERE email = '${gm}') AS calls;`, 'utf8');
  const counted = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--file', countFile]);
  let kept = null;
  try { kept = JSON.parse(counted.stdout)[0].results[0]; } catch { /* reported below */ }
  const why = JSON.stringify(kept) + (kept ? '' : cleanErr(counted.stderr || counted.stdout));
  check('dismissing a name twice keeps it once',
    dismissed.every((r) => r.status === 200 && r.body.ok === true)
      && kept?.rows_kept === 1 && kept?.names === 'The Guard', JSON.stringify(dismissed) + why);
  check('and neither accept nor dismiss meets the Claude call limit or records a call',
    [accepted, again, ...dismissed].every((r) => r.status === 200 || r.status === 201) && kept?.calls === 100,
    JSON.stringify([accepted, again, ...dismissed].map((r) => r.status)) + why);

  // The journal edit.
  const edit = (body, who = author) => apiAs(who, 'PATCH', `/journal/${noteId}`, body);
  const read = async () => ((await apiAs(gm, 'GET', `/journal?campaign_id=${cid}`)).body.entries || [])
    .find((e) => e.id === noteId);
  const edited = await edit({ title: 'The old mill', body: 'It had burned down.' });
  const after = await read();
  check('a note\'s author changes its title and body',
    edited.status === 200 && after?.title === 'The old mill' && after?.body === 'It had burned down.',
    [edited, after]);
  const emptied = await edit({ body: '' });
  check('a note cannot be emptied by an edit',
    emptied.status === 400 && /body cannot be emptied/.test(emptied.body.error || ''), emptied);
  const idle = await edit({});
  check('an edit that names nothing is refused',
    idle.status === 400 && /Nothing to update/.test(idle.body.error || ''), idle);
  const meddled = await edit({ title: 'Mine now' }, other);
  check('and another player who is not the G.M. cannot edit it', meddled.status === 403, meddled);
  const last = await read();
  check('and none of those refusals changed the note',
    !!last && last.title === after?.title && last.body === after?.body, [after, last]);

  // Nothing here is read again. The rows go, and their children by cascade.
  const cleanup = join(state, 'ledger-cleanup.sql');
  writeFileSync(cleanup, `DELETE FROM campaigns WHERE id IN (${cid}, ${nextDoor});
DELETE FROM claude_usage WHERE email = '${gm}';`, 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  const left = await apiAs(gm, 'GET', '/campaigns');
  const pcsLeft = await apiAs(author, 'GET', '/characters?mine=1');
  check('the ledger and journal fixture is cleaned up',
    cleaned.status === 0 && !(left.body.campaigns || []).some((c) => [cid, nextDoor].includes(c.id))
      && pcsLeft.body.total === 0, cleanErr(cleaned.stderr || ''));
}

// ── an NPC's portrait, and deleting one picture ─────────────────────────────
// The two routes that keep bytes in R2 one object at a time. Every success is
// read back twice: the row through a route, and the object from the bucket
// itself, because each route swallows a failed bucket delete and answers ok.
{
  const gm = 'portrait-gm@example.com';
  const player = 'portrait-player@example.com';
  const outsider = 'portrait-outsider@example.com';
  const made = await apiAs(gm, 'POST', '/campaigns', { name: 'Portrait Table', system: cls.system, open: true });
  const made2 = await apiAs(gm, 'POST', '/campaigns', { name: 'Portrait Table Next Door', system: cls.system });
  const cid = Number(made.body.campaign?.id);
  const nextDoor = Number(made2.body.campaign?.id);
  const at = `/campaigns/${cid}`;
  const pc = await apiAs(player, 'POST', '/characters', {
    campaign_id: cid, name: 'Portrait Player', class_id: cls.id,
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
  });
  const npc = await apiAs(gm, 'POST', `${at}/npcs`, { name: 'Lockkeeper Brannic' });
  const theirs = await apiAs(gm, 'POST', `/campaigns/${nextDoor}/npcs`, { name: 'Next Door Brannic' });
  const page = await apiAs(gm, 'POST', `${at}/entries`, { title: 'The Lock' });
  const npcId = npc.body.npc?.id;
  const theirsId = theirs.body.npc?.id;
  check('a campaign with a player, a dossier and a page, and a dossier in another campaign, for the picture checks',
    made.status === 201 && made2.status === 201 && pc.status === 201 && page.status === 201 && !!npcId && !!theirsId,
    JSON.stringify([made.status, made2.status, pc.status, npc.status, theirs.status, page.status]));

  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  // Raw bodies: apiAs() sends JSON.
  const send = async (who, path, type, body) => {
    const r = await fetch(BASE + path,
      { method: 'POST', headers: { 'Content-Type': type, 'Cf-Access-Authenticated-User-Email': who }, body });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  };
  const portrait = `${at}/npcs/${npcId}/portrait`;
  const recorded = async () => (await apiAs(gm, 'GET', `${at}/npcs/${npcId}`)).body.npc?.portrait_key;
  const inBucket = (key) => {
    if (!key) return 'no key';
    const r = wrangler(['r2', 'object', 'get', `nates-workshop-media/${key}`, '--local', '--persist-to', state,
      '--file', join(state, 'portrait-read-back.png')]);
    if (r.status === 0) return 'there';
    return /key does not exist/i.test((r.stderr || '') + (r.stdout || '')) ? 'gone' : cleanErr(r.stderr || r.stdout);
  };
  const said = (r) => `${r.status} ${JSON.stringify(r.body).slice(0, 160)}`;

  const none = await apiAs(player, 'GET', portrait);
  check('an NPC with no portrait answers 404 "No portrait"',
    none.status === 404 && none.body.error === 'No portrait', said(none));

  // A dossier belongs to the table: any member may write one, its portrait too.
  const first = await send(player, portrait, 'image/png', png);
  const firstKey = first.body.portrait_key;
  const firstRow = await recorded();
  check('a member uploads a portrait, and the dossier records its key',
    first.status === 200 && !!firstKey && firstRow === firstKey, `${said(first)}, recorded ${firstRow}`);
  const firstThere = inBucket(firstKey);
  check('and it is an object in the bucket', firstThere === 'there', firstThere);

  // One byte more than the first, so the read-back below can only be this one.
  const second = Buffer.concat([png, Buffer.from([0])]);
  const again = await send(gm, portrait, 'image/png', second);
  const key = again.body.portrait_key;
  const secondRow = await recorded();
  check('a second upload replaces the key',
    again.status === 200 && !!key && key !== firstKey && secondRow === key, `${said(again)}, recorded ${secondRow}`);
  const firstAfter = inBucket(firstKey);
  check('and the first object is gone from the bucket', firstAfter === 'gone', firstAfter);

  const text = await send(gm, portrait, 'text/plain', 'not a picture');
  check('a portrait that is not an image is refused with 415', text.status === 415, said(text));
  const empty = await send(gm, portrait, 'image/png', Buffer.alloc(0));
  check('an empty portrait is refused with 400',
    empty.status === 400 && empty.body.error === 'Empty upload', said(empty));
  const big = await send(gm, portrait, 'image/png', Buffer.alloc(5 * 1024 * 1024 + 1));
  check('a portrait one byte over 5MB is refused with 413', big.status === 413, said(big));
  const crossed = await send(gm, `${at}/npcs/${theirsId}/portrait`, 'image/png', png);
  check('an NPC of another campaign is not found, even by the G.M. of both',
    crossed.status === 404 && crossed.body.error === 'NPC not found', said(crossed));
  const barred = await send(outsider, portrait, 'image/png', png);
  check('and someone outside the campaign cannot upload one', barred.status === 403, said(barred));
  const barredDelete = await apiAs(outsider, 'DELETE', portrait);
  check('nor delete it', barredDelete.status === 403, said(barredDelete));
  const kept = await recorded();
  check('and none of those refusals changed the portrait', !!key && kept === key, `${kept} vs ${key}`);

  const seen = await fetch(BASE + portrait, { headers: { 'Cf-Access-Authenticated-User-Email': player } });
  const bytes = Buffer.from(await seen.arrayBuffer());
  check('a member reads back the same bytes and content type',
    seen.status === 200 && seen.headers.get('content-type') === 'image/png' && bytes.equals(second),
    `${seen.status} ${seen.headers.get('content-type')} ${bytes.length} bytes of ${second.length}`);
  const unseen = await apiAs(outsider, 'GET', portrait);
  check('someone outside the campaign cannot read it', unseen.status === 403, said(unseen));

  const removed = await apiAs(player, 'DELETE', portrait);
  const afterRemoval = await apiAs(player, 'GET', portrait);
  check('a member deletes the portrait, and it then answers 404 "No portrait"',
    removed.status === 200 && removed.body.ok === true
      && afterRemoval.status === 404 && afterRemoval.body.error === 'No portrait',
    `${said(removed)}, then ${said(afterRemoval)}`);
  const secondAfter = inBucket(key);
  check('and its object is gone from the bucket', secondAfter === 'gone', secondAfter);
  const twice = await apiAs(player, 'DELETE', portrait);
  check('deleting it a second time is still ok', twice.status === 200 && twice.body.ok === true, said(twice));

  // One picture, deleted by itself. The other way a picture goes is with its
  // page, which the setting-page checks below cover.
  const up = await send(gm, `${at}/entries/${page.body.entry?.id}/images`, 'image/png', png);
  const picId = up.body.image?.id;
  const pic = `${at}/images/${picId}`;
  const keyed = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command',
    `"SELECT r2_key FROM campaign_images WHERE id = ${Number(picId)}"`]);
  const picKey = (keyed.stdout || '').match(/"r2_key":\s*"([^"]+)"/)?.[1];
  const picBefore = inBucket(picKey);
  check('a picture on a page, in the bucket, to delete by itself', up.status === 201 && !!picId && picBefore === 'there',
    `${said(up)}, ${picBefore}`);
  const notTheirs = await apiAs(player, 'DELETE', pic);
  const stillThere = await fetch(BASE + pic, { headers: { 'Cf-Access-Authenticated-User-Email': gm } });
  check('a player cannot delete it, and it is still served to the G.M.',
    notTheirs.status === 403 && stillThere.status === 200, `${said(notTheirs)}, then ${stillThere.status}`);
  const unknown = await apiAs(gm, 'DELETE', `${at}/images/999999999`);
  check('deleting a picture that does not exist answers 404 "Image not found"',
    unknown.status === 404 && unknown.body.error === 'Image not found', said(unknown));
  const dropped = await apiAs(gm, 'DELETE', pic);
  const picGone = await apiAs(gm, 'GET', pic);
  check('the G.M. deletes it, and it then answers 404 "Image not found"',
    dropped.status === 200 && dropped.body.ok === true
      && picGone.status === 404 && picGone.body.error === 'Image not found',
    `${said(dropped)}, then ${said(picGone)}`);
  const picAfter = inBucket(picKey);
  check('and that picture\'s object is gone from the bucket', picAfter === 'gone', picAfter);

  // Nothing here is read again. The rows go, and their children by cascade.
  const cleanup = join(state, 'portrait-cleanup.sql');
  writeFileSync(cleanup, `DELETE FROM campaigns WHERE id IN (${cid}, ${nextDoor});`, 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  const left = await apiAs(gm, 'GET', '/campaigns');
  const pcsLeft = await apiAs(player, 'GET', '/characters?mine=1');
  check('the picture fixture is cleaned up',
    cleaned.status === 0 && left.status === 200
      && !(left.body.campaigns || []).some((c) => [cid, nextDoor].includes(c.id)) && pcsLeft.body.total === 0,
    cleanErr(cleaned.stderr || ''));
}

// ── the join gate ───────────────────────────────────────────────────────────
// Joining a campaign IS creating a character in it — membership is "owns a
// character here" — so campaigns.open is the door onto its notes, stash and
// ledger. Closed admits only the GM and the people already in, and who is
// "in" stays campaignAccess's question. Migration 037.
{
  const joinable = (name) => ({
    campaign_id: campaignId, name, class_id: cls.id,
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
  });

  const listedOpen = await apiAs('stranger@example.com', 'GET', '/campaigns');
  const rowOpen = (listedOpen.body.campaigns || []).find((c) => c.id === campaignId);
  check('an open campaign lists as joinable to a stranger', rowOpen?.can_join === true,
    JSON.stringify(rowOpen));

  const closed = await api('PATCH', `/campaigns/${campaignId}`, { open: false });
  check('the GM can close it to new characters', closed.status === 200, closed.body);
  const barred = await apiAs('stranger@example.com', 'PATCH', `/campaigns/${campaignId}`, { open: true });
  check('and nobody else can reopen it', barred.status === 403, barred.status);

  const crasher = await apiAs('stranger@example.com', 'POST', '/characters', joinable('Gate Crasher'));
  check('a stranger cannot create a character in a closed campaign',
    crasher.status === 403, JSON.stringify(crasher.body).slice(0, 200));
  const listedClosed = await apiAs('stranger@example.com', 'GET', '/campaigns');
  const rowClosed = (listedClosed.body.campaigns || []).find((c) => c.id === campaignId);
  check('and the list says so, per caller', rowClosed?.can_join === false,
    JSON.stringify(rowClosed));

  // dev@localhost is the GM and a member at once, so the member path gets its
  // own person: joined while the door was open, then admitted through it
  // closed. That is the distinction the gate exists to draw — joining is
  // gated, being in is not.
  await api('PATCH', `/campaigns/${campaignId}`, { open: true });
  const joined = await apiAs('player2@example.com', 'POST', '/characters', joinable('Second Chair'));
  check('anyone may join an OPEN campaign by creating a character',
    joined.status === 201, JSON.stringify(joined.body).slice(0, 200));
  await api('PATCH', `/campaigns/${campaignId}`, { open: false });
  const second = await apiAs('player2@example.com', 'POST', '/characters', joinable('Second Chair Again'));
  check('an existing member still may once it closes', second.status === 201,
    JSON.stringify(second.body).slice(0, 200));
  const gmNpc = await api('POST', '/characters', joinable('GM NPC'));
  check('and so may the GM', gmNpc.status === 201, JSON.stringify(gmNpc.body).slice(0, 200));

  // The sheet draws a skill's percentage and an attribute into its markup, and
  // both are stored as sent, so a string in either was markup on every screen
  // that opened the character. Refused at the door, before anything is stored.
  const markup = '<img src=x onerror=alert(1)>';
  const before = (await api('GET', `/characters?campaign_id=${campaignId}`)).body.characters.length;
  const badPct = await api('POST', '/characters', { ...joinable('Markup pct'),
    skills: [{ name: 'Literacy', category: 'Class', type: 'occ', pct: markup, per_level: 5 }] });
  check('a skill percentage that is not a number is refused',
    badPct.status === 400 && /pct must be a number/.test(badPct.body?.error || ''), badPct.body);
  const badAttr = await api('POST', '/characters', { ...joinable('Markup attribute'),
    attributes: { ...attrs, PB: markup } });
  check('and so is an attribute that is not one',
    badAttr.status === 400 && /attribute PB must be a number/.test(badAttr.body?.error || ''), badAttr.body);
  const after = (await api('GET', `/characters?campaign_id=${campaignId}`)).body.characters.length;
  check('and neither left a character behind', after === before, `${before} -> ${after}`);

  // Creating a character bounds what it stores, with the PATCH's caps for the
  // same fields (auth.js TEXT_MAX.section) and a count on the item list, each
  // one a 413 before anything is written. A normal create is proved above
  // (`and so may the GM`), with a bio and an empty item list.
  const TEXT_MAX_SECTION = TEXT_MAX.section;
  const big = 'x'.repeat(TEXT_MAX_SECTION + 1);
  const oversized = [
    ['bio', { bio: { story: big } }],
    ['notes', { notes: big }],
    ['combat', { combat: { note: big } }],
    ['saves', { saves: { note: big } }],
    ['skills', { skills: [{ name: big }] }],
    ['powers', { powers: [{ name: big }] }],
    ['abilities', { abilities: [big] }],
    ['attributes', { attributes: { IQ: big } }],
    ['second_form', { second_form: { note: big } }],
    ['armor', { armor: [{ name: big }] }],
    ['items, by count', { items: Array.from({ length: CREATE_ITEMS_MAX + 1 }, (_, i) => ({ custom_name: `Pebble ${i}` })) }],
    ['items, by size', { items: [{ custom_name: 'Diary', notes: big }] }],
  ];
  for (const [field, extra] of oversized) {
    const res = await api('POST', '/characters', { ...joinable(`Oversized ${field}`), ...extra });
    check(`a create with an oversized ${field} is refused with 413`,
      res.status === 413 && /too (long|many)/.test(res.body?.error || ''), `${res.status} ${JSON.stringify(res.body).slice(0, 160)}`);
  }
  const atCap = await api('POST', '/characters', { ...joinable('Full pack'),
    notes: 'x'.repeat(TEXT_MAX_SECTION),
    items: Array.from({ length: CREATE_ITEMS_MAX }, (_, i) => ({ custom_name: `Pebble ${i}` })) });
  check(`and one at the limits (${CREATE_ITEMS_MAX} items) is kept`, atCap.status === 201, `${atCap.status} ${JSON.stringify(atCap.body).slice(0, 160)}`);
  const afterBig = (await api('GET', `/characters?campaign_id=${campaignId}`)).body.characters.length;
  check('and no refused create left a character behind', afterBig === after + 1, `${after} -> ${afterBig}`);
  if (atCap.body?.id) await api('DELETE', `/characters/${atCap.body.id}`);

  // Back to open, so nothing downstream inherits the closed state.
  await api('PATCH', `/campaigns/${campaignId}`, { open: true });

  // ── the GM's pages, and the pictures shown from them (migration 078) ──
  //
  // THE RULE THIS PROVES: an entry is the GM's for as long as it exists, and an
  // image does not exist for a player until it is revealed. Both are checked as
  // somebody else - player2@example.com joined above and is a member, not the
  // GM - because a permission exercised only as the GM proves nothing.
  const entry = await api('POST', `/campaigns/${campaignId}/entries`,
    { title: 'Port Ferris', kind: 'place', body: 'The harbourmaster is on the take.' });
  check('the GM can write a setting page', entry.status === 201, JSON.stringify(entry.body).slice(0, 200));
  const entryId = entry.body.entry?.id;

  const asMember = await apiAs('player2@example.com', 'GET', `/campaigns/${campaignId}/entries`);
  check('a member cannot read the GM\'s pages at all', asMember.status === 403, asMember.status);
  const onePage = await apiAs('player2@example.com', 'GET', `/campaigns/${campaignId}/entries/${entryId}`);
  check('nor one of them by id', onePage.status === 403, onePage.status);

  // A 1x1 PNG, raw body - the shape the endpoint takes. api() sends JSON, so
  // this one goes through fetch directly.
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  const upRes = await fetch(BASE + `/campaigns/${campaignId}/entries/${entryId}/images?caption=The%20east%20docks`,
    { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: png });
  const up = { status: upRes.status, body: await upRes.json().catch(() => ({})) };
  // 201 and nothing else. wrangler.jsonc binds MEDIA for this server, so a 501
  // here is a lost binding. It used to pass, and took the checks below with it.
  // They always run now, and the ones that expect an absence also ask for
  // `imageId`, because a picture that was never uploaded is absent too.
  const imageId = up.body.image?.id;
  check('a picture uploads to the page', up.status === 201 && !!imageId,
    up.status + ' ' + JSON.stringify(up.body).slice(0, 200));

  {
    check('and arrives unrevealed', up.body.image?.revealed_at === null, up.body.image?.revealed_at);

    const hidden = await apiAs('player2@example.com', 'GET', `/campaigns/${campaignId}/images/${imageId}`);
    // 404 rather than 403 on purpose: a refusal that says "not for you" tells a
    // player the picture exists and is being held back.
    check('a member cannot fetch an unrevealed picture, and is not told it exists',
      !!imageId && hidden.status === 404, hidden.status);
    const gmSees = await fetch(BASE + `/campaigns/${campaignId}/images/${imageId}`);
    check('while the GM can', gmSees.status === 200 && (gmSees.headers.get('content-type') || '').startsWith('image/'),
      gmSees.status + ' ' + gmSees.headers.get('content-type'));
    const emptyList = await apiAs('player2@example.com', 'GET', `/campaigns/${campaignId}/handouts`);
    check('and it is in no handout list yet', !!imageId && emptyList.body.handouts?.length === 0,
      JSON.stringify(emptyList.body).slice(0, 120));

    const revealed = await api('PATCH', `/campaigns/${campaignId}/images/${imageId}`, { revealed: true });
    check('the GM reveals it', revealed.status === 200 && !!revealed.body.image?.revealed_at,
      JSON.stringify(revealed.body).slice(0, 160));
    const shownAt = revealed.body.image?.revealed_at;

    const nowSees = await apiAs('player2@example.com', 'GET', `/campaigns/${campaignId}/images/${imageId}`);
    check('now the member can fetch it', nowSees.status === 200, nowSees.status);
    const list = await apiAs('player2@example.com', 'GET', `/campaigns/${campaignId}/handouts`);
    const handout = (list.body.handouts || [])[0];
    check('and it is in their handouts, with its caption',
      handout?.id === imageId && handout?.caption === 'The east docks', JSON.stringify(handout));
    // The page behind it is the GM's. A handout carries no title, no body, and
    // not even the id of the entry it came from.
    check('carrying nothing of the page behind it',
      handout && !('title' in handout) && !('body' in handout) && !('entry_id' in handout),
      Object.keys(handout || {}).join(', '));

    const again = await api('PATCH', `/campaigns/${campaignId}/images/${imageId}`, { revealed: true });
    check('revealing twice does not move the moment they first saw it',
      !!shownAt && again.body.image?.revealed_at === shownAt, again.body.image?.revealed_at + ' vs ' + shownAt);

    const hiddenAgain = await api('PATCH', `/campaigns/${campaignId}/images/${imageId}`, { revealed: false });
    check('and it can be taken back', hiddenAgain.body.image?.revealed_at === null,
      hiddenAgain.body.image?.revealed_at);
    const goneAgain = await apiAs('player2@example.com', 'GET', `/campaigns/${campaignId}/images/${imageId}`);
    check('after which the member cannot see it again', !!imageId && goneAgain.status === 404, goneAgain.status);
  }

  const memberWrite = await apiAs('player2@example.com', 'POST', `/campaigns/${campaignId}/entries`,
    { title: 'A page of my own' });
  check('a member cannot write a setting page', memberWrite.status === 403, memberWrite.status);

  // Two halves, asked separately. The route's count comes from a SELECT made
  // before anything is deleted, and its 404 afterwards comes from the D1 row,
  // which cascades with the page. Neither can see an object left in the bucket,
  // so the bucket is read directly, before the delete as well as after: a wrong
  // key or bucket name would also read as "gone".
  const keyed = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command',
    `"SELECT r2_key FROM campaign_images WHERE entry_id = ${Number(entryId)}"`]);
  const r2Key = (keyed.stdout || '').match(/"r2_key":\s*"([^"]+)"/)?.[1];
  const inBucket = () => {
    if (!r2Key) return 'no key';
    const r = wrangler(['r2', 'object', 'get', `nates-workshop-media/${r2Key}`, '--local', '--persist-to', state,
      '--file', join(state, 'picture-read-back.png')]);
    if (r.status === 0) return 'there';
    return /key does not exist/i.test((r.stderr || '') + (r.stdout || '')) ? 'gone' : cleanErr(r.stderr || r.stdout);
  };
  const objectBefore = inBucket();
  check('the picture is an object in the bucket before its page is deleted', objectBefore === 'there', objectBefore);

  const gone = await api('DELETE', `/campaigns/${campaignId}/entries/${entryId}`);
  check('the GM deletes the page, and its pictures go with it',
    gone.status === 200 && gone.body.images_deleted === 1, JSON.stringify(gone.body));
  const picGone = await api('GET', `/campaigns/${campaignId}/images/${imageId}`);
  check('after which the picture answers as missing, to the GM too', !!imageId && picGone.status === 404, picGone.status);
  const objectAfter = inBucket();
  check('and its object is gone from the bucket', objectAfter === 'gone', objectAfter);
}

// ── growing a stage, and what a table hands out ─────────────────────────────
// characters/:id/variant and characters/:id/grants, each driven once through and
// refused at least once, and every write read back from a fresh GET rather than
// from its own answer. On a campaign and a character of their own, removed at
// the end, so no later stage counts either.
{
  const stranger = (method, path, body) => apiAs('stranger@example.com', method, path, body);
  const camp = await api('POST', '/campaigns', { name: 'Regression Stages', system: 'palladium-fantasy' });
  const stageCampaign = Number(camp.body.id ?? camp.body.campaign?.id) || 0;
  const made = await api('POST', '/characters', {
    campaign_id: stageCampaign, name: 'Regression Hatchling',
    class_id: 'chiang-ku-dragon', class_variant: 'hatchling',
    attributes: attrs, skills: [], abilities: [],
    pools: { hp: 200, sdc: 80, ppe: 60, isp: 40 }, bio: { alignment: 'Principled' },
  });
  const id = Number(made.body.id) || 0;
  const read = async () => (await api('GET', `/characters/${id}`)).body.character || {};
  const start = await read();
  check('a character at the first of its class\'s stages is created',
    made.status === 201 && start.class_variant === 'hatchling', JSON.stringify(made.body).slice(0, 250));

  const variant = `/characters/${id}/variant`;
  const noStage = await api('POST', variant, { to_variant: 'no-such-stage', confirm: true });
  check('a stage the class does not have is refused, and the answer lists the ones it has',
    noStage.status === 400 && JSON.stringify(noStage.body.stages) === '["hatchling","adult"]', noStage);
  const already = await api('POST', variant, { to_variant: 'hatchling', confirm: true });
  check('and so is the stage the character is already at', already.status === 409, already);
  const notTheirs = await stranger('POST', variant, { to_variant: 'adult', confirm: true });
  check('and a stranger cannot change the stage', notTheirs.status === 403, notTheirs);

  const proposed = await api('POST', variant, { to_variant: 'adult' });
  check('asking without a confirm proposes the new stage\'s rolls',
    proposed.status === 200 && proposed.body.proposal?.to_variant === 'adult'
      && proposed.body.proposal.attributes?.IQ?.dice === '3d6+12' && proposed.body.proposal.pools?.ppe?.from_max === 60,
    proposed);
  check('and neither a refusal nor a proposal moved the character', (await read()).class_variant === 'hatchling');

  const grown = await api('POST', variant, { to_variant: 'adult', confirm: true, attributes: { IQ: 25 }, pools: { ppe: 400 } });
  const adult = await read();
  check('confirming moves it to the new stage with the rolls that were accepted, and only those',
    grown.status === 200 && adult.class_variant === 'adult' && adult.attributes?.IQ === 25
      && adult.attributes?.ME === 16 && adult.ppe_max === 400 && adult.hp_max === start.hp_max,
    JSON.stringify({ status: grown.status, body: grown.body, stage: adult.class_variant, iq: adult.attributes?.IQ, ppe: adult.ppe_max }));

  const grants = `/characters/${id}/grants`;
  const listed = async () => (await api('GET', `/characters/${id}`)).body.grants;
  const swims = async () => ((await read()).skills || []).filter((k) => k.name === 'Swimming' && k.type === 'gm').length;
  const noReason = await api('POST', grants, { kind: 'skill', name: 'Swimming' });
  check('a grant with no reason is refused', noReason.status === 400 && /reason is required/.test(noReason.body.error || ''), noReason);
  const notGiven = await stranger('POST', grants, { kind: 'skill', name: 'Swimming', reason: 'I say so' });
  check('and so is one from somebody who can only read the sheet', notGiven.status === 403, notGiven);
  check('and neither left a grant behind', JSON.stringify(await listed()) === '[]');

  const given = await api('POST', grants, { kind: 'skill', name: 'Swimming', reason: 'Taught by the river folk' });
  const grantId = Number(given.body.grant?.id) || 0;
  const afterGrant = await listed();
  check('a skill grant lands: the list has it with its reason, and the sheet has the skill',
    given.status === 200 && afterGrant?.length === 1 && afterGrant[0].id === grantId && afterGrant[0].name === 'Swimming'
      && afterGrant[0].reason === 'Taught by the river folk' && await swims() === 1,
    JSON.stringify({ given, afterGrant }));

  const unknown = await api('DELETE', `${grants}/999999999`);
  check('taking back a grant that does not exist is a 404', unknown.status === 404 && unknown.body.error === 'Grant not found', unknown);
  const notTaken = await stranger('DELETE', `${grants}/${grantId}`);
  check('and a stranger cannot take back a real one', notTaken.status === 403 && (await listed())?.length === 1, notTaken);
  const taken = await api('DELETE', `${grants}/${grantId}`);
  check('taking it back removes the grant from the list and the skill from the sheet',
    taken.status === 200 && JSON.stringify(await listed()) === '[]' && await swims() === 0, taken);

  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--command',
    `"DELETE FROM characters WHERE id = ${id}; DELETE FROM campaigns WHERE id = ${stageCampaign}"`]);
  check('the stage fixture is removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── the two answers to a suggested duplicate, and the redirect a merge leaves ─
// Two psionic rows whose names differ by a hyphen: suggested, dismissed,
// restored, then merged, and the redirect that merge filed is listed and
// removed. Psionics are keyed by name, so the merge files exactly one.
{
  const player = (method, path, body) => apiAs('player2@example.com', method, path, body);
  const A = 'Regression Twin Lantern', B = 'Regression Twin-Lantern';
  const DUPES = '/catalogs/duplicates?catalog=psionics', REDIRECTS = '/catalogs/redirects?catalog=psionics';
  const keep = await api('POST', '/catalogs/rows?catalog=psionics', { name: A, category: 'Sensitive', isp: 4 });
  const lose = await api('POST', '/catalogs/rows?catalog=psionics', { name: B, category: 'Sensitive', isp: 4 });
  check('two rows with nearly one name are added', keep.status === 201 && lose.status === 201, { keep, lose });
  const suggested = async () => {
    const res = await api('GET', DUPES);
    return res.status === 200 ? (res.body.pairs || []).filter((p) => JSON.stringify(p).includes(B)).length : `HTTP ${res.status}`;
  };
  const first = await suggested();
  check('and are suggested as a pair', first === 1, first);

  const pair = { key_a: A, key_b: B, note: 'regression' };
  const self = await api('POST', DUPES + '&dismiss=1', { key_a: A, key_b: A });
  check('a row dismissed against itself is refused', self.status === 400 && /not a pair with itself/.test(self.body.error || ''), self);
  const playerNo = await player('POST', DUPES + '&dismiss=1', pair);
  const stillThere = await suggested();
  check('and a player cannot dismiss a pair', playerNo.status === 403 && stillThere === 1, { playerNo, stillThere });
  const dismissed = await api('POST', DUPES + '&dismiss=1', pair);
  const afterDismiss = await suggested();
  check('a dismissed pair is no longer suggested', dismissed.status === 200 && afterDismiss === 0, { dismissed, afterDismiss });
  const playerBack = await player('POST', DUPES + '&restore=1', pair);
  const stillGone = await suggested();
  check('a player cannot restore it', playerBack.status === 403 && stillGone === 0, { playerBack, stillGone });
  const restored = await api('POST', DUPES + '&restore=1', pair);
  const afterRestore = await suggested();
  check('and restoring it brings the suggestion back',
    restored.status === 200 && restored.body.removed === 1 && afterRestore === 1, { restored, afterRestore });

  const merged = await api('POST', DUPES, { keep_id: keep.body.id, remove_id: lose.body.id });
  const filed = async () => ((await api('GET', REDIRECTS)).body.redirects || []).filter((r) => r.from_key === B);
  const found = await filed();
  check('the redirect list has the one the merge filed, naming the row it leads to',
    merged.status === 200 && found.length === 1 && found[0].reason === 'merge'
      && found[0].to_id === keep.body.id && found[0].target_name === A, { merged: merged.status, found });
  const playerList = await player('GET', REDIRECTS);
  check('a player cannot read the redirects', playerList.status === 403 && !playerList.body.redirects, playerList.status);
  const one = REDIRECTS + '&id=' + found[0]?.id;
  const playerDrop = await player('DELETE', one);
  check('nor remove one', playerDrop.status === 403 && (await filed()).length === 1, playerDrop);
  const notNumber = await api('DELETE', REDIRECTS + '&id=lantern');
  check('an id that is not a number is refused', notNumber.status === 400 && /numeric id/.test(notNumber.body.error || ''), notNumber);
  const dropped = await api('DELETE', one);
  const afterDrop = await filed();
  check('removing a redirect takes it off the list', dropped.status === 200 && afterDrop.length === 0, { dropped, afterDrop });
  const again = await api('DELETE', one);
  check('and removing it a second time is a 404', again.status === 404 && again.body.error === 'No redirect with that id', again);

  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--command',
    `"DELETE FROM catalog_redirects WHERE from_key = '${B}'; DELETE FROM catalog_pair_dismissals WHERE key_a IN ('${A}', '${B}'); DELETE FROM psionic_powers WHERE name IN ('${A}', '${B}')"`]);
  check('the twin rows are removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── inventory ───────────────────────────────────────────────────────────────
// THE BODY OF THIS BLOCK IS NOT RE-INDENTED, on purpose. Indenting steps [5/7]
// and [6/7] to match the brace would have turned a two-line change into a
// 1,750-line diff in which the one line that matters is invisible, and this
// suite is a required check - it is reviewed by people who need to see what
// moved. The brace is a scope, not a nesting level. Top-level `await` is still
// legal in here: a block at module top level is still module top level.
if (runs('play')) {
console.log('\n[5/7] Inventory, XP, level-up, picks, play');
// By SLUG, not id — the catalog exposes ids but this endpoint keys on the slug,
// because class markdown cites gear that way and one spelling is enough.
const gearRow = items.body.items.find((i) => i.slug) || items.body.items[0];
const added = await api('POST', `/characters/${charId}/items`, { slug: gearRow.slug, qty: 2 });
check('gear is added to the inventory', added.status === 201 || added.status === 200, added.body);
const itemId = added.body.id ?? added.body.item?.id;

const badSlug = await api('POST', `/characters/${charId}/items`, { slug: 'no-such-item-anywhere', qty: 1 });
check('an unknown gear slug is refused', badSlug.status === 400, badSlug.body);
const noRef = await api('POST', `/characters/${charId}/items`, { qty: 1 });
check('an item with neither slug nor custom_name is refused', noRef.status === 400, noRef.body);
const freeform = await api('POST', `/characters/${charId}/items`, { custom_name: 'A thing from play', qty: 1 });
check('a freeform item is accepted', freeform.status === 201, freeform.body);

// ── inventory is keyed on the slug and on nothing else — RETRO-AUDIT R21 ──
//
// `gear_slug` was added beside `item_id` by migration 044 and this block used
// to assert the two never drifted apart. Migration 046 dropped the id, so the
// invariant is stronger and simpler: the slug is the only key there is, and a
// row must come back carrying it and NOT carrying an id.
//
// The id is still what the wizard POSTs - `character_drafts.state` holds raw
// gear ids in its JSON - so the wire format outliving the column is the point,
// not an oversight. The slug is derived inside the insert statement.
{
  const addedRow = added.body.item ?? added.body;
  check('adding gear writes the portable slug',
    addedRow.gear_slug === gearRow.slug,
    `gear_slug ${JSON.stringify(addedRow.gear_slug)} for slug ${gearRow.slug}`);
  check('and the row carries no gear id at all any more',
    !('item_id' in addedRow),
    `item_id is still on the row: ${JSON.stringify(addedRow.item_id)}`);
  check('and the freeform item gets no key',
    (freeform.body.item ?? freeform.body).gear_slug == null,
    JSON.stringify((freeform.body.item ?? freeform.body).gear_slug));

  // The sheet's read joins on the slug and has no id arm left to fall back on,
  // so the item has to come BACK with its catalog row attached - a join that
  // silently matched nothing would leave item_name null and render as a bare
  // custom line.
  const sheet = await api('GET', `/characters/${charId}`);
  // `items` is returned at the TOP level of the sheet payload, not under
  // `character` - the first version of this check looked in the wrong place and
  // reported a join failure that was its own.
  const held = (sheet.body.items || []).find((i) => i.gear_slug === gearRow.slug);
  check('and the slug-joined read still resolves the catalog row',
    !!held && held.item_name === gearRow.name,
    held ? `item_name ${JSON.stringify(held.item_name)}` : 'row not found on the sheet');
}

if (itemId) {
  const patched = await api('PATCH', `/characters/${charId}/items/${itemId}`, { qty: 3, equipped: true });
  check('an inventory row can be updated', patched.status === 200, patched.body);
  const removed = await api('DELETE', `/characters/${charId}/items/${itemId}`);
  check('and soft-removed', removed.status === 200, removed.body);
  const after = await api('GET', `/characters/${charId}`);
  const stillThere = (after.body.items || []).some((i) => i.id === itemId && !i.removed_at);
  check('a removed row leaves the active inventory', !stillThere);
}

// ── a typed override is text or a number, never something nested ────────────
// The sheet draws these values, and until this was checked the route stored
// whatever shape arrived. What the sheet itself sends is a flat object of
// strings, so that is all the route takes.
{
  const before = (await api('GET', `/characters/${charId}`)).body.character || {};
  const typed = await api('PATCH', `/characters/${charId}`, { saves: { psionics_target: '12' }, combat: { punch: '1D4' } });
  check('a typed override is stored: a number as text, and a line of text', typed.status === 200, typed.body);
  const nested = await api('PATCH', `/characters/${charId}`, { saves: { psionics_target: { toString: 'x' } } });
  check('an override that is an object is refused',
    nested.status === 400 && /text and numbers only/.test(nested.body?.error || ''), nested.body);
  const listed = await api('PATCH', `/characters/${charId}`, { combat: { attacks: ['4'] } });
  check('and so is one that is a list', listed.status === 400, listed.body);
  const armour = await api('PATCH', `/characters/${charId}`, { armor: [{ name: 'Plate', ar: { n: 1 } }] });
  check('and an armour slot holding one', armour.status === 400, armour.body);
  const kept = (await api('GET', `/characters/${charId}`)).body.character || {};
  check('a refused write changed nothing', kept.saves?.psionics_target === '12' && kept.combat?.punch === '1D4',
    JSON.stringify({ saves: kept.saves, combat: kept.combat }));
  const restored = await api('PATCH', `/characters/${charId}`, { saves: before.saves || {}, combat: before.combat || {} });
  check('and the character is put back as it was', restored.status === 200, restored.body);
}

// ── the party stash, both ways ──────────────────────────────────────────────
// Part of a stack claimed onto a sheet, and an item handed back. Each is a
// batch whose two halves are one fact - left one place, arrived at the other -
// so each is checked from BOTH ends, never from the response alone. The stash
// had no regression coverage at all before this.
{
  const ARROWS = 'Regression arrows';
  const stashRows = async () => ((await api('GET', `/campaigns/${campaignId}/items?include_removed=1`)).body.items || [])
    .filter((i) => i.custom_name === ARROWS);
  const sheetRows = async () => ((await api('GET', `/characters/${charId}`)).body.items || [])
    .filter((i) => i.custom_name === ARROWS && !i.removed_at);

  const put = await api('POST', `/campaigns/${campaignId}/items`, { custom_name: ARROWS, qty: 12 });
  const stashId = put.body.item?.id;
  check('a stack of twelve goes into the party stash', put.status === 201 && !!stashId, put.body);

  const over = await api('POST', `/campaigns/${campaignId}/items/${stashId}`, { claim_for_character_id: charId, qty: 13 });
  check('claiming more than the stack holds is refused', over.status === 400, over.body);

  const part = await api('POST', `/campaigns/${campaignId}/items/${stashId}`, { claim_for_character_id: charId, qty: 3 });
  check('three of the twelve can be claimed',
    part.status === 200 && part.body.claimed === 3 && part.body.left === 9, part.body);
  let rows = await stashRows();
  const heldRow = rows.find((i) => !i.removed_at);
  const takenRow = rows.find((i) => i.removed_at);
  check('and nine stay in the stash, beside a history row naming who took three',
    heldRow?.qty === 9 && takenRow?.qty === 3 && takenRow?.claimed_by_character_id === charId,
    JSON.stringify(rows.map((i) => [i.qty, i.removed_at, i.claimed_by_character_id])));
  let mine = await sheetRows();
  check('and the three arrive on the sheet', mine.length === 1 && mine[0].qty === 3,
    JSON.stringify(mine.map((i) => i.qty)));

  const back = await api('POST', `/characters/${charId}/items/${mine[0]?.id}/stash`, { qty: 1 });
  check('one can be given back to the stash', back.status === 200 && back.body.moved === 1 && back.body.left === 2, back.body);
  mine = await sheetRows();
  rows = await stashRows();
  check('and it leaves the sheet and arrives in the stash',
    mine[0]?.qty === 2 && rows.filter((i) => !i.removed_at).map((i) => i.qty).sort((a, b) => a - b).join() === '1,9',
    JSON.stringify({ sheet: mine.map((i) => i.qty), stash: rows.filter((i) => !i.removed_at).map((i) => i.qty) }));

  const rest = await api('POST', `/characters/${charId}/items/${mine[0]?.id}/stash`, {});
  check('and the rest of the row goes whole', rest.status === 200 && rest.body.moved === 2 && rest.body.left === 0, rest.body);
  check('leaving no arrows on the sheet', (await sheetRows()).length === 0);

  const again = await api('POST', `/characters/${charId}/items/${mine[0]?.id}/stash`, {});
  check('and a row already given away cannot be given twice', again.status === 404, again.body);

  const events = (await api('GET', `/characters/${charId}/events`)).body.events || [];
  check('each gift is in the play log as a stash event',
    events.filter((e) => e.kind === 'stash').length === 2,
    JSON.stringify(events.map((e) => e.kind)));
}

// ── a part-used weapon stays on the sheet ───────────────────────────────────
// campaign_items has no ammo_current, so a weapon with 3 of 20 rounds used to
// come back out of the stash with 20. Refused, as an enchanted item is (that
// refusal is checked in the enchantments block). A weapon never fired, and one
// fired and then reloaded, have nothing to lose and still move.
{
  const GUN = 'bg-20-blue-green-laser-rifle';
  const CAP = 20;
  const onSheet = async (id) => ((await api('GET', `/characters/${charId}`)).body.items || [])
    .find((i) => i.id === id && !i.removed_at);
  const inStash = async (what) => ((await api('GET', `/campaigns/${campaignId}/items?include_removed=1`)).body.items || [])
    .filter((i) => i.gear_slug === what || i.custom_name === what).length;
  const ammo = (id, from, to) => api('POST', `/characters/${charId}/events`,
    { kind: 'ammo', note: 'regression', changes: { item: { id, ammo_current: { from, to, cap: CAP } } } });
  const give = (id) => api('POST', `/characters/${charId}/items/${id}/stash`, {});
  const carry = async (item) => {
    const r = await api('POST', `/characters/${charId}/items`, { ...item, qty: 1 });
    return r.body.id ?? r.body.item?.id;
  };

  const used = await carry({ slug: GUN });
  check('the fixture weapon holds twenty', parseInt((await onSheet(used))?.item_payload, 10) === CAP,
    (await onSheet(used))?.item_payload);
  const shot = await ammo(used, 20, 3);
  check('it is fired down to three', shot.status < 300 && (await onSheet(used))?.ammo_current === 3, shot.body);
  const refused = await give(used);
  check('a weapon with 3 of 20 rounds is refused by the stash, saying why and what to do',
    refused.status === 409 && /3 of 20/.test(refused.body?.error || '') && /[Rr]eload/.test(refused.body?.error || ''),
    refused.body);
  check('and it is still on the sheet with three', (await onSheet(used))?.ammo_current === 3);
  check('and no stash row was written', (await inStash(GUN)) === 0, await inStash(GUN));

  const topped = await carry({ slug: GUN });
  await ammo(topped, 20, 3);
  await ammo(topped, 3, 20);
  check('a weapon fired and then reloaded stores the full count, not NULL', (await onSheet(topped))?.ammo_current === 20);
  const reloaded = await give(topped);
  check('and it still moves', reloaded.status === 200, reloaded.body);

  const fresh = await carry({ slug: GUN });
  const unfired = await give(fresh);
  check('and one never fired moves', unfired.status === 200, unfired.body);

  // No catalog row, so no magazine size to compare with: the count would be
  // lost whatever it is.
  const HOMEMADE = 'Regression zip gun';
  const odd = await carry({ custom_name: HOMEMADE });
  await ammo(odd, 6, 6);
  const unknown = await give(odd);
  check('a stored count with no magazine size to read is refused too', unknown.status === 409, unknown.body);
  check('and that one stays on the sheet as well',
    (await onSheet(odd))?.ammo_current === 6 && (await inStash(HOMEMADE)) === 0);

  for (const id of [used, odd]) if (await onSheet(id)) await api('DELETE', `/characters/${charId}/items/${id}`);
}

// ── a gear merge repoints the party stash as well as the sheet ──────────────
// Two tables reference gear(slug): character_items and campaign_items. The
// merge used to repoint only the first, and campaign_items' reference has no
// ON DELETE clause, so one stash row on the losing slug - held or soft-removed -
// made the merge's DELETE fail and the whole batch come back a 500 with nothing
// moved. Driven through the real duplicates route on two fixture gear rows that
// exist only in this scratch database, with a sheet item, a held stash row and
// a removed stash row all on the loser; every fixture row is removed at the end.
// Until this block no check had run a gear merge at all.
//
// The G.M.'s NPC library holds gear slugs too, inside each entry's JSON, where
// no foreign key guards them. A merge that skipped it left an entry naming a row
// that was gone, and every pull of that entry answered 500. So one entry here
// holds the loser, its NPC is deleted before the merge (the library copy is then
// the only place the slug is left), and the entry is pulled afterwards.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((x) => x.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    return [];
  };
  const KEEP = 'regression-merge-keep', LOSE = 'regression-merge-lose';
  // The library takes a statted NPC, never a player's character.
  const npc = await api('POST', `/campaigns/${campaignId}/npcs/generate`, { class_id: cls.id, level: 1, name: 'Merge Shelved' });
  const npcId = Number(npc.body.npcs?.[0]?.id) || 0;
  const fixture = join(state, 'gear-merge-fixture.sql');
  writeFileSync(fixture, [
    `INSERT INTO gear (slug, name, system, category, source_book) VALUES ('${KEEP}', 'Regression Merge Keep', 'rifts', 'gear', 'fixture'), ('${LOSE}', 'Regression Merge Lose', 'rifts', 'gear', 'fixture')`,
    `INSERT INTO character_items (character_id, gear_slug, qty) VALUES (${Number(charId)}, '${LOSE}', 1)`,
    `INSERT INTO character_items (character_id, gear_slug, qty, notes) VALUES (${npcId}, '${LOSE}', 4, 'kept in the library')`,
    `INSERT INTO campaign_items (campaign_id, gear_slug, qty, added_by) VALUES (${Number(campaignId)}, '${LOSE}', 2, 'regression@localhost')`,
    `INSERT INTO campaign_items (campaign_id, gear_slug, qty, added_by, removed_at, removed_by) VALUES (${Number(campaignId)}, '${LOSE}', 1, 'regression@localhost', datetime('now'), 'regression@localhost')`,
  ].join(';\n') + ';\n', 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the gear merge fixture is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  const shelved = await api('POST', '/npc-library', { character_id: npcId });
  const entryId = Number(shelved.body.entry?.id) || 0;
  // Asked of the database: no route returns an entry's whole sheet.
  const sheetOf = async () => {
    const [entry] = q(`SELECT sheet FROM npc_library WHERE id = ${entryId}`);
    return entry ? JSON.parse(entry.sheet) : undefined;
  };
  const shelfBefore = await sheetOf();
  check('an NPC holding the losing row is kept in the library',
    shelved.status === 201 && (shelfBefore?.items || []).filter((i) => i.gear_slug === LOSE).length === 1,
    JSON.stringify(shelfBefore?.items ?? shelved.body));
  q(`DELETE FROM characters WHERE id = ${npcId}`);

  const ids = Object.fromEntries(q(`SELECT slug, id FROM gear WHERE slug IN ('${KEEP}', '${LOSE}')`)
    .map((r) => [r.slug, r.id]));
  const merged = await api('POST', '/catalogs/duplicates?catalog=gear', { keep_id: ids[KEEP], remove_id: ids[LOSE] });
  check('a gear merge succeeds with the losing row on a sheet and in the stash, held and removed',
    merged.status === 200 && merged.body.ok === true, JSON.stringify(merged.body).slice(0, 300));
  const repointed = Object.fromEntries((merged.body.repointed || []).map((r) => [r.table, r.rows]));
  check('and its response names both tables it repointed',
    repointed.character_items === 1 && repointed.campaign_items === 2, JSON.stringify(merged.body.repointed));

  const sheet = q(`SELECT gear_slug FROM character_items WHERE gear_slug IN ('${KEEP}', '${LOSE}')`);
  check('the sheet item now carries the keeper\'s slug',
    sheet.length === 1 && sheet[0].gear_slug === KEEP, JSON.stringify(sheet));
  const stash = q(`SELECT gear_slug, removed_at IS NOT NULL AS removed FROM campaign_items WHERE gear_slug IN ('${KEEP}', '${LOSE}') ORDER BY removed`);
  check('and both stash rows do, the soft-removed one included',
    JSON.stringify(stash.map((r) => [r.gear_slug, r.removed])) === JSON.stringify([[KEEP, 0], [KEEP, 1]]),
    JSON.stringify(stash));
  const left = q(`SELECT slug FROM gear WHERE slug IN ('${KEEP}', '${LOSE}')`).map((r) => r.slug);
  check('the losing gear row is gone and the keeper stays', JSON.stringify(left) === JSON.stringify([KEEP]),
    JSON.stringify(left));
  const redirects = q(`SELECT from_key, to_id, reason FROM catalog_redirects WHERE catalog = 'gear' AND to_id = ${Number(ids[KEEP]) || 0} ORDER BY from_key`);
  check('and the old slug and name redirect to the keeper',
    JSON.stringify(redirects.map((r) => [r.from_key, r.reason]))
      === JSON.stringify([['Regression Merge Lose', 'merge'], [LOSE, 'merge']]),
    JSON.stringify(redirects));

  const shelfNote = (merged.body.repointed || []).find((r) => r.table === 'npc_library');
  check('and it lists the library entry it rewrote',
    shelfNote?.rows === 1 && JSON.stringify(shelfNote.entries) === JSON.stringify([entryId]),
    JSON.stringify(merged.body.repointed));
  check('and skipped nothing: the library text it read matched the stored text',
    JSON.stringify(merged.body.skipped) === '[]', JSON.stringify(merged.body.skipped));
  const shelfAfter = await sheetOf();
  check('the library copy names the keeper, and nothing else in it changed',
    !!shelfBefore && JSON.stringify(shelfAfter) === JSON.stringify({ ...shelfBefore,
      items: shelfBefore.items.map((i) => (i.gear_slug === LOSE ? { ...i, gear_slug: KEEP } : i)) }),
    JSON.stringify(shelfAfter?.items));
  const pulled = await api('POST', `/npc-library/${entryId}/pull`, { campaign_id: campaignId });
  const pulledId = Number(pulled.body.character?.id) || 0;
  const pulledItems = pulledId ? (await api('GET', `/characters/${pulledId}`)).body.items || [] : [];
  check('and pulling it after the merge puts the kept item on the new sheet',
    pulled.status === 201 && pulledItems.some((i) => i.gear_slug === KEEP && i.qty === 4 && i.item_name === 'Regression Merge Keep'),
    JSON.stringify({ status: pulled.status, body: pulled.body, items: pulledItems.map((i) => i.gear_slug) }));

  const cleanup = join(state, 'gear-merge-cleanup.sql');
  writeFileSync(cleanup, [
    `DELETE FROM npc_library WHERE id = ${entryId}`,
    `DELETE FROM characters WHERE id IN (${npcId}, ${pulledId})`,
    `DELETE FROM character_items WHERE gear_slug IN ('${KEEP}', '${LOSE}')`,
    `DELETE FROM campaign_items WHERE gear_slug IN ('${KEEP}', '${LOSE}')`,
    `DELETE FROM catalog_redirects WHERE catalog = 'gear' AND from_key IN ('${LOSE}', 'Regression Merge Lose')`,
    `DELETE FROM gear WHERE slug IN ('${KEEP}', '${LOSE}')`,
  ].join(';\n') + ';\n', 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the gear merge fixture is removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── renaming a slug takes the rows that point at it along ───────────────────
// A catalog slug is stored in other tables. Six of those columns are foreign
// keys with no ON UPDATE, so renaming a referenced gear, vessel or creature row
// was a 500; three more places have no key at all, so the rename succeeded and
// stranded them (a notable NPC lost its attacks in the Codex, silently). One
// fixture row per catalog here, every table that points at it holding a row,
// and the slug renamed through the editor's own route.
//
// The notable NPC and the creature share one slug on purpose: stat_attacks
// holds both kinds in one column, so renaming one must leave the other's alone.
{
  const exec = (name, sql) => {
    const file = join(state, name);
    writeFileSync(file, sql.join(';\n') + ';\n', 'utf8');
    return wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', file]);
  };
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((x) => x.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    return [];
  };
  const OLD = 'regression-rename-old', NEW = 'regression-rename-new';
  const both = `('${OLD}', '${NEW}')`;
  const REFS = {
    gear: [['character_items', 'gear_slug'], ['campaign_items', 'gear_slug']],
    vehicles: [['vehicle_locations', 'vehicle_slug'], ['vehicle_weapons', 'vehicle_slug'],
      ['character_vehicles', 'vehicle_slug'], ['gear', 'vehicle_slug']],
    creatures: [['creature_locations', 'creature_slug'], ['stat_attacks', 'owner_slug', 'creature']],
    notableNpcs: [['stat_attacks', 'owner_slug', 'notable_npc']],
  };
  const TABLES = { gear: 'gear', vehicles: 'vehicles', creatures: 'creatures', notableNpcs: 'notable_npcs' };
  const seeded = exec('slug-rename-fixture.sql', [
    ...Object.values(TABLES).map((t) => `INSERT INTO ${t} (slug, name, system, source_book) VALUES ('${OLD}', 'Regression Rename', 'rifts', 'fixture')`),
    `UPDATE gear SET vehicle_slug = '${OLD}' WHERE slug = '${OLD}'`,
    `INSERT INTO character_items (character_id, gear_slug, qty) VALUES (${Number(charId)}, '${OLD}', 1)`,
    `INSERT INTO campaign_items (campaign_id, gear_slug, qty, added_by, removed_at) VALUES (${Number(campaignId)}, '${OLD}', 2, 'regression@localhost', datetime('now'))`,
    `INSERT INTO vehicle_locations (vehicle_slug, location, mdc) VALUES ('${OLD}', 'Main Body', 100)`,
    `INSERT INTO vehicle_weapons (vehicle_slug, ordinal, name) VALUES ('${OLD}', 1, 'Fixture Gun')`,
    `INSERT INTO character_vehicles (character_id, vehicle_slug) VALUES (${Number(charId)}, '${OLD}')`,
    `INSERT INTO creature_locations (creature_slug, location, sdc) VALUES ('${OLD}', 'Head', '2D6')`,
    `INSERT INTO stat_attacks (owner_kind, owner_slug, name, damage) VALUES ('notable_npc', '${OLD}', 'Fixture Pistol', '2D6'), ('creature', '${OLD}', 'Fixture Claws', '1D6')`,
  ]);
  check('the slug rename fixture is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  for (const [catalog, refs] of Object.entries(REFS)) {
    const id = Number(q(`SELECT id FROM ${TABLES[catalog]} WHERE slug = '${OLD}'`)[0]?.id) || 0;
    const res = await api('PATCH', `/catalogs/rows?catalog=${catalog}&id=${id}`, { slug: NEW });
    check(`renaming a referenced ${catalog} slug succeeds`, id > 0 && res.status === 200 && res.body.ok === true,
      JSON.stringify({ status: res.status, body: res.body }).slice(0, 300));
    const own = q(`SELECT slug FROM ${TABLES[catalog]} WHERE slug IN ${both}`).map((r) => r.slug);
    check(`and the ${catalog} row holds the new slug`, JSON.stringify(own) === JSON.stringify([NEW]), JSON.stringify(own));
    for (const [table, column, kind] of refs) {
      const held = q(`SELECT ${column} AS slug FROM ${table} WHERE ${column} IN ${both}${kind ? ` AND owner_kind = '${kind}'` : ''}`).map((r) => r.slug);
      check(`and ${table} followed the ${catalog} rename`, JSON.stringify(held) === JSON.stringify([NEW]), JSON.stringify(held));
    }
    check(`and the ${catalog} answer names each table it repointed`,
      JSON.stringify(res.body.repointed) === JSON.stringify(refs.map(([table]) => ({ table, rows: 1 }))),
      JSON.stringify(res.body.repointed));
    if (catalog === 'creatures') {
      const other = q(`SELECT owner_slug FROM stat_attacks WHERE owner_kind = 'notable_npc' AND owner_slug IN ${both}`);
      check('and the attack of a notable NPC with the same slug stayed where it was',
        other.length === 1 && other[0].owner_slug === OLD, JSON.stringify(other));
    }
  }
  const served = (await api('GET', '/codex?section=notables')).body.notables?.find((r) => r.slug === NEW);
  check('the Codex still serves the renamed notable NPC with its attack',
    served?.attacks?.[0]?.name === 'Fixture Pistol', JSON.stringify(served?.attacks));

  // A save that does not change the slug repoints nothing and says so.
  const gearId = Number(q(`SELECT id FROM gear WHERE slug IN ${both}`)[0]?.id) || 0;
  const same = await api('PATCH', `/catalogs/rows?catalog=gear&id=${gearId}`, { cost: 5 });
  check('and an edit that leaves the slug alone repoints nothing',
    same.status === 200 && JSON.stringify(same.body.repointed) === '[]', JSON.stringify(same.body));

  const cleaned = exec('slug-rename-cleanup.sql', [
    ...Object.values(REFS).flat().filter(([table]) => table !== 'gear')
      .map(([table, column]) => `DELETE FROM ${table} WHERE ${column} IN ${both}`),
    `DELETE FROM catalog_redirects WHERE from_key IN ${both}`,
    ...Object.values(TABLES).map((t) => `DELETE FROM ${t} WHERE slug IN ${both}`),
  ]);
  check('the slug rename fixture is removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── a skill or psionics merge keeps the loser's per-game numbers ─────────────
// skill_system_bases and psionic_system_costs are keyed on the catalog NAME with
// ON DELETE CASCADE, so the merge's DELETE took the losing row's per-game rows
// with it and the answer said nothing. The loser here holds a row for one game
// the keeper has none for, which must move, and both hold a row for a second,
// where the keeper's stays and the loser's is named as dropped.
//
// A character holds the loser too. The merge writes a sheet back only where the
// stored text still equals the text it read, so this is the proof that a text
// read through the Worker and bound back matches on a real database. The note
// carries quotes and characters outside ASCII for that reason.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((x) => x.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    return [];
  };
  for (const [catalog, table, rows, nameCol, number, column, type] of [
    ['skills', 'skills', 'skill_system_bases', 'skill_name', 'base', 'skills', 'occ'],
    ['psionics', 'psionic_powers', 'psionic_system_costs', 'power_name', 'isp', 'powers', 'psionic'],
  ]) {
    const holder = `Regression ${catalog} Holder`;
    const held0 = (name) => JSON.stringify([{ type, name, note: 'caf\u00e9 \u2014 "quoted" \u{1F409}' }]);
    const KEEP = `Regression ${catalog} Keep`, LOSE = `Regression ${catalog} Lose`;
    const both = `('${KEEP}', '${LOSE}')`;
    const fixture = join(state, `${catalog}-merge-fixture.sql`);
    writeFileSync(fixture, [
      `INSERT INTO ${table} (name, source_book) VALUES ('${KEEP}', 'fixture'), ('${LOSE}', 'fixture')`,
      `INSERT INTO ${rows} (${nameCol}, system, ${number}, source_book) VALUES ('${LOSE}', 'rifts', 11, 'fixture'), ('${LOSE}', 'nightbane', 22, 'fixture'), ('${KEEP}', 'nightbane', 33, 'fixture')`,
      `INSERT INTO characters (campaign_id, player_email, name, class_id, ${column}) VALUES (${Number(campaignId)}, 'regression@localhost', '${holder}', '${cls.id}', '${held0(LOSE)}')`,
    ].join(';\n') + ';\n', 'utf8');
    const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
    check(`the ${catalog} merge fixture is seeded`, seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

    const ids = Object.fromEntries(q(`SELECT name, id FROM ${table} WHERE name IN ${both}`).map((r) => [r.name, r.id]));
    const merged = await api('POST', `/catalogs/duplicates?catalog=${catalog}`, { keep_id: ids[KEEP], remove_id: ids[LOSE] });
    check(`a ${catalog} merge succeeds with per-game rows on both sides`,
      merged.status === 200 && merged.body.ok === true, JSON.stringify(merged.body).slice(0, 300));

    const sheet = q(`SELECT id, ${column} AS payload FROM characters WHERE name = '${holder}'`);
    check(`the ${catalog} merge rewrites the sheet holding the loser, lists it, and skips none`,
      sheet.length === 1 && sheet[0].payload === held0(KEEP)
        && JSON.stringify(merged.body.repointed) === JSON.stringify([{ character_id: sheet[0].id, character: holder }])
        && JSON.stringify(merged.body.skipped) === '[]',
      JSON.stringify({ sheet, repointed: merged.body.repointed, skipped: merged.body.skipped }));

    const held = q(`SELECT ${nameCol} AS name, system, ${number} AS n FROM ${rows} WHERE ${nameCol} IN ${both} ORDER BY system`);
    check(`the ${catalog} keeper takes the loser's row for the game it had none for, and keeps its own for the other`,
      JSON.stringify(held.map((r) => [r.name, r.system, r.n]))
        === JSON.stringify([[KEEP, 'nightbane', 33], [KEEP, 'rifts', 11]]),
      JSON.stringify(held));
    const named = (list) => JSON.stringify((list || []).map((r) => [r.system, r[number]]));
    check(`and the ${catalog} answer names the row it moved and the row it dropped, with their numbers`,
      named(merged.body.per_game_moved) === '[["rifts",11]]' && named(merged.body.per_game_dropped) === '[["nightbane",22]]',
      JSON.stringify({ moved: merged.body.per_game_moved, dropped: merged.body.per_game_dropped }) + ' in keys ' + Object.keys(merged.body).join());

    const cleanup = join(state, `${catalog}-merge-cleanup.sql`);
    writeFileSync(cleanup, [
      `DELETE FROM characters WHERE name = '${holder}'`,
      `DELETE FROM ${rows} WHERE ${nameCol} IN ${both}`,
      `DELETE FROM catalog_redirects WHERE catalog = '${catalog}' AND from_key = '${LOSE}'`,
      `DELETE FROM ${table} WHERE name IN ${both}`,
    ].join(';\n') + ';\n', 'utf8');
    const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
    check(`the ${catalog} merge fixture is removed again`, cleaned.status === 0
      && q(`SELECT name FROM ${table} WHERE name IN ${both}`).length === 0, cleanErr(cleaned.stderr || ''));
  }
}

// ── owning a vessel ─────────────────────────────────────────────────────────
// Migration 052. Vessels have been a catalog since 048 and readable since the
// codex learned the section, but nothing could OWN one: character_items.gear_slug
// REFERENCES gear(slug), so a robot could not go in an inventory even in
// principle.
{
  const vRows = await api('GET', '/codex?section=vehicles');
  const vessel = (vRows.body.vehicles || []).find((v) => (v.locations || []).length > 1);
  check('a vessel with named locations exists to own', !!vessel,
    `${(vRows.body.vehicles || []).length} vessels, none with locations`);

  if (vessel) {
    const bad = await api('POST', `/characters/${charId}/vehicles`, { slug: 'no-such-vessel-anywhere' });
    check('a slug the catalog does not have is refused', bad.status === 400, bad.status);
    const neither = await api('POST', `/characters/${charId}/vehicles`, { nickname: 'nothing' });
    check('and so is a body with neither slug nor custom_name', neither.status === 400, neither.status);

    const added = await api('POST', `/characters/${charId}/vehicles`, { slug: vessel.slug, nickname: 'Betsy' });
    check('a character can be given a vessel', added.status === 201, added.body);
    const vid = added.body.vehicle?.id;

    const sheet = await api('GET', `/characters/${charId}`);
    const held = (sheet.body.vehicles || []).find((v) => v.id === vid);
    check('and it arrives with the character', !!held, JSON.stringify(sheet.body.vehicles));
    // The nesting is the point: three tables, one object, the same shape the
    // codex returns. A client should not have to regroup 80 rows.
    check('carrying its catalog row, its locations and its weapon systems',
      !!held?.vehicle_name && (held?.locations || []).length === vessel.locations.length,
      `${held?.locations?.length} locations vs ${vessel.locations.length} in the catalog`);
    // NULL decodes to {} and not to null or []. Object.entries() is what a
    // renderer writes, and it throws on null.
    check('an undamaged vessel reports {} rather than null',
      held && typeof held.mdc_current === 'object' && !Array.isArray(held.mdc_current)
      && Object.keys(held.mdc_current).length === 0, JSON.stringify(held?.mdc_current));

    // Damage is checked against THIS vessel's own locations. Stored unchecked,
    // a typo renders as a damaged part that does not exist and no reader can
    // tell that from a book they have not read.
    //
    // One location a request, with the number it replaces: {location, mdc:
    // {from, to, absent}}. `absent` is a location nothing is stored for yet.
    const loc = vessel.locations[0].location;
    const other = vessel.locations[1].location;
    const setMdc = (id, location, mdc) => api('PATCH', `/characters/${charId}/vehicles/${id}`, { location, mdc });
    const mdcNow = async (id) => ((await api('GET', `/characters/${charId}`)).body.vehicles || [])
      .find((v) => v.id === id)?.mdc_current;
    const hit = await setMdc(vid, loc, { from: null, to: 120, absent: true });
    check('damage can be recorded against a named location', hit.status === 200, hit.body);
    const ghost = await setMdc(vid, 'Tail Fin Of Nowhere', { from: null, to: 10, absent: true });
    check('a location this vessel does not have is refused by name',
      ghost.status === 400 && /Tail Fin Of Nowhere/.test(ghost.body?.error || ''), ghost.body);
    const notNumber = await setMdc(vid, loc, { from: 120, to: 'lots' });
    check('and so is damage that is not a number', notNumber.status === 400, notNumber.body);
    const noFrom = await setMdc(vid, loc, { to: 90 });
    check('and a change that does not say what it replaces', noFrom.status === 400, noFrom.body);
    const noLocation = await api('PATCH', `/characters/${charId}/vehicles/${vid}`, { mdc: { from: 120, to: 90 } });
    check('and one that names no location', noLocation.status === 400, noLocation.body);
    check('the recorded damage reads back, and the refused ones left it alone',
      JSON.stringify(await mdcNow(vid)) === JSON.stringify({ [loc]: 120 }), JSON.stringify(await mdcNow(vid)));

    // TWO BROWSERS, ONE VESSEL (reproduced on a local server, 2026-10-12). The
    // route took the whole object and stored it as sent, so two requests built
    // from one read both answered 200 and the second put the first one's
    // location back. That shape is refused now, and neither of these writes.
    const whole = await api('PATCH', `/characters/${charId}/vehicles/${vid}`, { mdc_current: { [other]: 7 } });
    check('the whole object can no longer be sent over what is stored',
      whole.status === 400 && JSON.stringify(await mdcNow(vid)) === JSON.stringify({ [loc]: 120 }),
      `${whole.status} ${JSON.stringify(await mdcNow(vid))}`);
    const asArray = await api('PATCH', `/characters/${charId}/vehicles/${vid}`, { mdc_current: [1, 2] });
    check('nor an array, which parses fine and is the wrong shape', asArray.status === 400, asArray.body);

    // Both of these were read off a page that showed only [loc] at 120.
    const theirs = await setMdc(vid, other, { from: null, to: 33, absent: true });
    const mine = await setMdc(vid, loc, { from: 120, to: 110 });
    check('two people on different locations both land',
      theirs.status === 200 && mine.status === 200
        && JSON.stringify(await mdcNow(vid)) === JSON.stringify({ [loc]: 110, [other]: 33 }),
      `${theirs.status} ${mine.status} ${JSON.stringify(await mdcNow(vid))}`);
    const stale = await setMdc(vid, loc, { from: 120, to: 60 });
    check('a change to a location that moved since it was read is refused with both sides',
      stale.status === 409 && stale.body?.conflict === true && stale.body?.location === loc
        && stale.body?.mine === 60 && stale.body?.theirs === 110 && stale.body?.base === 120, stale.body);
    const staleAbsent = await setMdc(vid, other, { from: null, to: 5, absent: true });
    check('and so is one that believes the location undamaged when it no longer is',
      staleAbsent.status === 409 && staleAbsent.body?.theirs === 33, staleAbsent.body);
    check('and neither refusal wrote anything',
      JSON.stringify(await mdcNow(vid)) === JSON.stringify({ [loc]: 110, [other]: 33 }), JSON.stringify(await mdcNow(vid)));
    const same = await setMdc(vid, loc, { from: 120, to: 110 });
    check('the number already stored, asked for again, is not a clash', same.status === 200, same.body);
    const fresh = await setMdc(vid, loc, { from: 110, to: -15 });
    check('read afresh, the change lands, below zero included',
      fresh.status === 200 && (await mdcNow(vid))?.[loc] === -15, JSON.stringify(await mdcNow(vid)));
    const cleared = await setMdc(vid, other, { from: 33, to: null });
    check('a location can be put back to undamaged, which stores nothing for it',
      cleared.status === 200 && JSON.stringify(await mdcNow(vid)) === JSON.stringify({ [loc]: -15 }),
      JSON.stringify(await mdcNow(vid)));
    const gone33 = await setMdc(vid, other, { from: 33, to: 20 });
    check('and a change that still believes the old number is told it is undamaged',
      gone33.status === 409 && gone33.body?.theirs === null, gone33.body);
    const named = await api('PATCH', `/characters/${charId}/vehicles/${vid}`, { nickname: 'Old Betsy' });
    const afterName = ((await api('GET', `/characters/${charId}`)).body.vehicles || []).find((v) => v.id === vid);
    check('a nickname is still changed on its own, and leaves the damage alone',
      named.status === 200 && afterName?.nickname === 'Old Betsy'
        && JSON.stringify(afterName?.mdc_current) === JSON.stringify({ [loc]: -15 }), JSON.stringify(afterName));

    // A freeform vessel joins to no catalog row, so it has no location list to
    // check against and any key is allowed - the same concession a freeform
    // item gets for enchantments.
    const free = await api('POST', `/characters/${charId}/vehicles`, { custom_name: 'The stolen barge' });
    check('a freeform vessel needs no catalog row', free.status === 201, free.body);
    const freeHit = await setMdc(free.body.vehicle?.id, 'Hull', { from: null, to: 40, absent: true });
    check('and takes damage anywhere, having no locations to check',
      freeHit.status === 200 && (await mdcNow(free.body.vehicle?.id))?.Hull === 40, freeHit.body);

    const gone = await api('DELETE', `/characters/${charId}/vehicles/${vid}`);
    check('a vessel is soft-removed', gone.status === 200, gone.body);
    const afterV = await api('GET', `/characters/${charId}`);
    check('and leaves the active list', !(afterV.body.vehicles || []).some((v) => v.id === vid));
  }
}

// ── xp and levelling ────────────────────────────────────────────────────────
const xp = await api('POST', `/characters/${charId}/xp`, { total: 100000 });
check('XP can be set', xp.status === 200, xp.body);
check('crossing a threshold returns a PROPOSAL rather than applying it',
  !!xp.body.proposal, JSON.stringify(xp.body).slice(0, 200));

// UI-AUDIT F42: a level that is owed is known on LOAD, not only from POST /xp,
// so a sheet opened with enough XP says so before anybody logs any.
const owed = await api('GET', `/characters/${charId}`);
check('the character GET says a level is owed once XP pays for one',
  owed.body.level_up_ready === true && typeof owed.body.next_threshold === 'number',
  JSON.stringify({ ready: owed.body.level_up_ready, next: owed.body.next_threshold }));

if (xp.body.proposal) {
  const target = xp.body.proposal.to_level ?? xp.body.level + 1;
  // Sent TWICE at once: a double tap, or the G.M. and the player together. One
  // lands; the other must change nothing, whichever side of the first's write
  // its own read fell on (409 after it read the old level, 400 after the new).
  const pair = await Promise.all([1, 2].map(() => api('POST', `/characters/${charId}/level-confirm`, {
    to_level: target, picks: [],
  })));
  const confirmed = pair.find((r) => r.status === 200) || pair[0];
  check('a level-up can be confirmed', confirmed.status === 200, JSON.stringify(confirmed.body).slice(0, 250));
  check('and confirmed only once when two confirms arrive together',
    pair.filter((r) => r.status === 200).length === 1 && pair.some((r) => r.status === 409 || r.status === 400),
    JSON.stringify(pair.map((r) => r.status)));
  const history = await api('GET', `/characters/${charId}`);
  const bankOf = async () => {
    const { pending_picks, pending_picks_total } = (await api('GET', `/characters/${charId}`)).body;
    return { pending_picks, pending_picks_total };
  };
  const banked = await bankOf();
  const twice = await api('POST', `/characters/${charId}/level-confirm`, { to_level: target, picks: [] });
  check('a repeat of a level-up already taken is refused', twice.status === 400, twice.status);
  check('and banks nothing more',
    Array.isArray(banked.pending_picks) && JSON.stringify(await bankOf()) === JSON.stringify(banked)
      && history.status === 200, 'pending picks moved');

  // Two awards at once are both kept: the delta is added in the statement.
  const before = (await api('GET', `/characters/${charId}`)).body.character.xp;
  await Promise.all([7, 11].map((delta) => api('POST', `/characters/${charId}/xp`, { delta })));
  const after = (await api('GET', `/characters/${charId}`)).body.character.xp;
  check('two XP awards arriving together are both kept', after === before + 18, `${before} -> ${after}`);
  const floor = await api('POST', `/characters/${charId}/xp`, { delta: -99999999 });
  check('XP does not go below zero', floor.body.xp === 0, floor.body.xp);
  await api('POST', `/characters/${charId}/xp`, { total: before });
  const levelled = await api('GET', `/characters/${charId}`);
  check('and the character is actually at the new level',
    levelled.body.character.level === target,
    'level is ' + levelled.body.character?.level + ', expected ' + target);
  check('and stops saying a level is owed once it is taken',
    levelled.body.level_up_ready === false, levelled.body.level_up_ready);
}

const picks = await api('GET', `/characters/${charId}`);
check('pending skill picks are listed', picks.status === 200 && Array.isArray(picks.body.pending_picks), picks.body.pending_picks);
// ── Talent purchases are paid for out of the P.P.E. base (BOOK-INGEST-AUDIT F101) ──
//
// Printed 106 lets a Nightbane BUY two Talents at level one and at every level
// after, each for a permanent expenditure of P.P.E. Driven through the three real
// routes that touch it - create banks the level-one allowance, the spend
// endpoint charges it, level-confirm charges it against the RAISED maximum - on
// a fixture class and three fixture Talents that exist only in this scratch
// database and are removed again at the end, so no later sweep of published
// classes or catalog rows sees them.
{
  const fixture = join(state, 'f101-fixture.sql');
  writeFileSync(fixture, [
    "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) VALUES ('f101-probe', 'F101 Probe', 'nightbane', 'published', '---\nid: f101-probe\nname: F101 Probe\nsystem: nightbane\nsource_book: Nightbane RPG p.106\ncategory: rcc\nhit_points_base: \"P.E. + 1D6 per level\"\nsdc_base: \"3D6\"\ntalents:\n  talents_starting: 1\n  talents_purchases_per_level: 2\n  talents_schedule:\n    - { level: 4, count: 1 }\n---\n\n## Lore\n\nA regression fixture.\n', 'regression', datetime('now'))",
    "INSERT INTO talents (name, tier, acquire_ppe, ppe, min_character_level, system, source_book) VALUES ('F101 Probe Small', 'common', 10, 2, NULL, 'nightbane', 'fixture'), ('F101 Probe Mid', 'common', 15, 2, NULL, 'nightbane', 'fixture'), ('F101 Probe Big', 'common', 25, 2, NULL, 'nightbane', 'fixture'), ('F101 Probe Fifth', 'common', 5, 2, 5, 'nightbane', 'fixture')",
  ].join(';\n') + ';\n', 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the Talent purchase fixture is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  const nbCamp = await api('POST', '/campaigns', { name: 'Regression Nightbane', system: 'nightbane' });
  const nbCampId = nbCamp.body.id ?? nbCamp.body.campaign?.id;
  const nb = await api('POST', '/characters', {
    campaign_id: nbCampId, name: 'Talent Buyer', class_id: 'f101-probe',
    attributes: attrs, skills: [], abilities: [], powers: [],
    pools: { hp: 20, sdc: 20, ppe: 30 },
  });
  check('a character whose class may buy Talents is created', nb.status === 201, JSON.stringify(nb.body).slice(0, 300));
  const nbId = nb.body.id;
  const pendingOf = async () => (await api('GET', `/characters/${nbId}`)).body.pending_powers || [];
  const bought = (rows) => rows.filter((g) => g.kind === 'talent_purchase');

  const atCreate = bought(await pendingOf());
  check('creation banks the level-one purchase allowance of two',
    atCreate.length === 1 && atCreate[0].granted_at_level === 1 && atCreate[0].count === 2,
    JSON.stringify(atCreate));

  const buy = (picks) => api('POST', `/characters/${nbId}/power-picks`, { picks });
  const P = (name, level = 1) => ({ kind: 'talent_purchase', name, granted_at_level: level, slot: 0 });
  const readChar = async () => (await api('GET', `/characters/${nbId}`)).body.character || {};

  // 25 + 10 is 35, against a base of 30. Each fits alone; together they do not.
  const tooMuch = await buy([P('F101 Probe Big'), P('F101 Probe Small')]);
  check('two purchases the base cannot cover TOGETHER are refused as a whole',
    tooMuch.status === 422 && /35 permanent P\.P\.E\./.test(JSON.stringify(tooMuch.body)),
    JSON.stringify(tooMuch.body).slice(0, 300));
  const untouched = await readChar();
  check('and nothing was charged or learned',
    (untouched.ppe_base_spent ?? 0) === 0 && !(untouched.powers || []).some((p) => /F101 Probe/.test(p.name)),
    JSON.stringify({ spent: untouched.ppe_base_spent, powers: untouched.powers }));

  const early = await buy([P('F101 Probe Fifth')]);
  check('a fifth-level Talent cannot be bought with a level-one allowance', early.status === 422,
    JSON.stringify(early.body).slice(0, 200));

  const free = await api('POST', `/characters/${nbId}/power-picks`,
    { picks: [{ kind: 'talent', name: 'F101 Probe Small', granted_at_level: 1, slot: 0 }] });
  check('and a purchase allowance cannot be spent as a free Talent', free.status >= 400,
    JSON.stringify(free.body).slice(0, 200));

  const small = await buy([P('F101 Probe Small')]);
  check('a purchase the base covers is accepted', small.status === 200 && small.body.ppe_spent === 10,
    JSON.stringify(small.body).slice(0, 300));
  const afterSmall = await readChar();
  check('it is paid out of the base, and current P.P.E. is clamped to what can still be filled',
    afterSmall.ppe_base_spent === 10 && afterSmall.ppe_max === 30 && afterSmall.ppe_current === 20,
    JSON.stringify({ max: afterSmall.ppe_max, spent: afterSmall.ppe_base_spent, current: afterSmall.ppe_current }));
  const smallRow = (afterSmall.powers || []).find((p) => p.name === 'F101 Probe Small');
  check('and the Talent is stored as bought, with its price',
    smallRow?.type === 'talent' && smallRow?.purchased === true && smallRow?.acquire_cost === 10,
    JSON.stringify(smallRow));
  check('one purchase is left in the level-one allowance',
    bought(await pendingOf()).reduce((n, g) => n + g.count, 0) === 1);

  // Level two. The allowance grows by two, and the base a purchase is paid from
  // is the maximum AFTER the level-up less what is already spent: 36 - 10 = 26.
  await api('POST', `/characters/${nbId}/xp`, { total: 2000 });
  const overLevel = await api('POST', `/characters/${nbId}/level-confirm`, {
    to_level: 2, picks: [], pools: { ppe_max: 36 },
    power_picks: [P('F101 Probe Big', 2), P('F101 Probe Mid', 2)],
  });
  check('level-confirm refuses purchases the raised base cannot cover (25 + 15 against 26)',
    overLevel.status === 422, JSON.stringify(overLevel.body).slice(0, 300));
  const stillOne = await readChar();
  check('and the refused level-up did not happen', stillOne.level === 1, 'level ' + stillOne.level);

  const levelled = await api('POST', `/characters/${nbId}/level-confirm`, {
    to_level: 2, picks: [], pools: { ppe_max: 36 },
    power_picks: [P('F101 Probe Big', 2)],
  });
  check('level-confirm accepts a purchase the raised base covers', levelled.status === 200,
    JSON.stringify(levelled.body).slice(0, 300));
  const afterLevel = await readChar();
  // current was 20 and rose with the maximum by 6 to 26; the effective maximum is
  // now 36 - 35 = 1, so it clamps to 1.
  check('it is charged against the new maximum and current is clamped to what is left',
    afterLevel.level === 2 && afterLevel.ppe_max === 36 && afterLevel.ppe_base_spent === 35
    && afterLevel.ppe_current === 1,
    JSON.stringify({ level: afterLevel.level, max: afterLevel.ppe_max, spent: afterLevel.ppe_base_spent,
                     current: afterLevel.ppe_current }));
  const leftAfter = bought(await pendingOf());
  check('and the unspent purchases bank: one from level one, one from level two',
    JSON.stringify(leftAfter.map((g) => [g.granted_at_level, g.count])) === '[[1,1],[2,1]]',
    JSON.stringify(leftAfter.map((g) => [g.granted_at_level, g.count])));

  const cleanup = join(state, 'f101-cleanup.sql');
  writeFileSync(cleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'f101-probe';\n"
    + "DELETE FROM talents WHERE source_book = 'fixture';\n", 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the Talent purchase fixture is removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── A class ability picked at set levels (BOOK-INGEST-AUDIT F116) ──
//
// Rifts Japan's Mystic Ninja takes an art of invisibility at 1, 3, 6, 9, 12 and
// 15. A choice group states `at_levels`; the level-1 pick is the wizard's, and
// every later level banks a `pending_power_picks` row of kind 'ability'
// (migration 090) that the banked-picks endpoint spends into `abilities`,
// rolling the pick's dice and pool bonuses into the stored character. Driven
// through the real routes, on a fixture class that exists only in this scratch
// database and is unpublished again at the end.
{
  const md = ['---', 'id: f116-probe', 'name: F116 Probe', 'system: rifts', 'source_book: fixture',
    'category: occ', 'occ_group: men-of-arms', 'tags: []', 'men_of_arms: true',
    'hit_points_base: "P.E. + 1d6 per level"', 'sdc_base: "3d6+20"',
    'special_abilities:',
    '  - { name: "F116 Stone Ox", description: "x", bonuses: { pools: { sdc: "4d4x10" } } }',
    '  - { name: "F116 Wrist", description: "x", bonuses: { attributes: { PS: "1d6" } } }',
    '  - { name: "F116 Iron Hand", description: "x" }',
    '  - { name: "F116 Vanish", description: "x" }',
    '  - { name: "F116 Fade", description: "x" }',
    '  - { choose: 1, at_levels: [1, 2], from: ["F116 Stone Ox", "F116 Wrist", "F116 Iron Hand"] }',
    '  - { choose: 1, at_levels: [2], from: ["F116 Vanish", "F116 Fade"] }',
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const fixture = join(state, 'f116-fixture.sql');
  writeFileSync(fixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + "VALUES ('f116-probe', 'F116 Probe', 'rifts', 'published', '" + md.replace(/'/g, "''")
    + "', 'regression', datetime('now'));\n", 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the levelled-ability fixture is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  const make = (name, abilities, level) => api('POST', '/characters', {
    campaign_id: campaignId, name, class_id: 'f116-probe', attributes: attrs, skills: [], abilities,
    pools: { hp: 20, sdc: 30 }, ...(level ? { level } : {}),
  });
  const tooMany = await make('F116 Too Many', ['F116 Iron Hand', 'F116 Stone Ox']);
  check('creation allows a levelled group only its level-1 pick',
    tooMany.status === 422 && (tooMany.body.violations || []).some((v) => v.rule === 'ability_count'),
    JSON.stringify(tooMany.body).slice(0, 200));
  const early = await make('F116 Too Early', ['F116 Iron Hand', 'F116 Vanish']);
  check('and none from a group whose first level is later',
    early.status === 422 && (early.body.violations || []).some((v) => v.rule === 'ability_count'),
    JSON.stringify(early.body).slice(0, 200));

  const made = await make('F116 Levelled', ['F116 Iron Hand']);
  check('a character holding its level-1 pick is created', made.status === 201, JSON.stringify(made.body).slice(0, 300));
  const pid = made.body.id;
  const pendingOf = async () => (await api('GET', `/characters/${pid}`)).body.pending_powers || [];
  check('and nothing is banked at level one', (await pendingOf()).length === 0);

  const xp = await api('POST', `/characters/${pid}/xp`, { total: 2500 });
  const to = xp.body.proposal?.to_level;
  check('enough XP proposes level two', to === 2, JSON.stringify(xp.body).slice(0, 200));
  const inDialog = await api('POST', `/characters/${pid}/level-confirm`, { to_level: 2, picks: [],
    power_picks: [{ kind: 'ability', name: 'F116 Vanish', granted_at_level: 2, slot: 1 }] });
  check('level-confirm refuses to spend an ability pick itself',
    inDialog.status === 400 && /banked picks/.test(inDialog.body.error || ''), JSON.stringify(inDialog.body).slice(0, 200));
  const lvl = await api('POST', `/characters/${pid}/level-confirm`, { to_level: 2, picks: [] });
  check('the level-up confirms with the picks unspent', lvl.status === 200, JSON.stringify(lvl.body).slice(0, 250));
  const banked = await pendingOf();
  check('and both groups\' level-two picks are banked as kind ability, each with its own list and slot',
    JSON.stringify(banked.map((g) => [g.kind, g.granted_at_level, g.slot, g.count, (g.from || []).length]))
      === '[["ability",2,0,1,3],["ability",2,1,1,2]]',
    JSON.stringify(banked));

  const spend = (picks) => api('POST', `/characters/${pid}/power-picks`, { picks });
  const held = await spend([{ kind: 'ability', name: 'F116 Iron Hand', granted_at_level: 2, slot: 0 }]);
  check('an ability already held cannot be picked again',
    held.status === 422 && JSON.stringify(held.body).includes('already held'), JSON.stringify(held.body).slice(0, 200));
  const offList = await spend([{ kind: 'ability', name: 'F116 Vanish', granted_at_level: 2, slot: 0 }]);
  check('nor one from the other group\'s list',
    offList.status === 422 && JSON.stringify(offList.body).includes('not on the list'), JSON.stringify(offList.body).slice(0, 200));

  const before = (await api('GET', `/characters/${pid}`)).body.character;
  const took = await spend([{ kind: 'ability', name: 'F116 Stone Ox', granted_at_level: 2, slot: 0 },
    { kind: 'ability', name: 'F116 Vanish', granted_at_level: 2, slot: 1 }]);
  check('both banked picks are spent in one request', took.status === 200 && took.body.pending_total === 0,
    JSON.stringify(took.body).slice(0, 250));
  const after = (await api('GET', `/characters/${pid}`)).body.character;
  check('the picks land in abilities, beside the level-1 one',
    JSON.stringify(after.abilities) === '["F116 Iron Hand","F116 Stone Ox","F116 Vanish"]', JSON.stringify(after.abilities));
  const gain = after.sdc_max - before.sdc_max;
  check('and the pool bonus the pick carries is rolled into the stored S.D.C., maximum and current',
    gain >= 40 && gain <= 160 && gain % 10 === 0 && after.sdc_current - before.sdc_current === gain,
    `sdc_max ${before.sdc_max} -> ${after.sdc_max}`);
  check('the spend reports what it rolled',
    (took.body.rolled || []).some((r) => r.ability === 'F116 Stone Ox' && r.dice === '4d4x10' && r.value === gain),
    JSON.stringify(took.body.rolled));
  check('the powers list is untouched by an ability-only spend',
    JSON.stringify(after.powers) === JSON.stringify(before.powers));
  const again = await spend([{ kind: 'ability', name: 'F116 Wrist', granted_at_level: 2, slot: 0 }]);
  check('a spent grant cannot be spent twice', again.status === 400 || again.status === 422,
    JSON.stringify(again.body).slice(0, 160));

  // Created ABOVE level one, the wizard has no picker for the levels skipped:
  // they are banked at creation.
  const high = await make('F116 Starts At Two', ['F116 Iron Hand'], 2);
  check('a character created at level two is created', high.status === 201, JSON.stringify(high.body).slice(0, 250));
  const highPending = high.status === 201
    ? ((await api('GET', `/characters/${high.body.id}`)).body.pending_powers || []) : [];
  check('and is owed the level-two picks it skipped, banked once',
    JSON.stringify(highPending.map((g) => [g.kind, g.granted_at_level, g.slot, g.count])) === '[["ability",2,0,1],["ability",2,1,1]]',
    JSON.stringify(highPending));

  const cleanup = join(state, 'f116-cleanup.sql');
  writeFileSync(cleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'f116-probe';\n", 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the levelled-ability fixture is unpublished again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── A level of a levelled group carries its own count (BOOK-INGEST-AUDIT F127) ──
//
// China 2's body hardening: several at creation and one more at later levels,
// from one list. An `at_levels` entry may be `{ level, count }`; a bare number
// still gives `choose`. Driven through the real routes on a fixture class:
// creation is held to the level-1 count, the next level banks `choose`, and a
// later level that states a count of two banks one grant of two.
{
  const md = ['---', 'id: f127-probe', 'name: F127 Probe', 'system: rifts', 'source_book: fixture',
    'category: occ', 'occ_group: men-of-arms', 'tags: []', 'men_of_arms: true',
    'hit_points_base: "P.E. + 1d6 per level"', 'sdc_base: "3d6+20"',
    'special_abilities:',
    '  - { name: "F127 One", description: "x" }',
    '  - { name: "F127 Two", description: "x" }',
    '  - { name: "F127 Three", description: "x" }',
    '  - { name: "F127 Four", description: "x" }',
    '  - { name: "F127 Vanish", description: "x" }',
    '  - { name: "F127 Fade", description: "x" }',
    '  - { choose: 1, at_levels: [{ level: 1, count: 2 }, 2], from: ["F127 One", "F127 Two", "F127 Three", "F127 Four"] }',
    '  - { choose: 1, at_levels: [{ level: 2, count: 2 }], from: ["F127 Vanish", "F127 Fade"] }',
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const fixture = join(state, 'f127-fixture.sql');
  writeFileSync(fixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + "VALUES ('f127-probe', 'F127 Probe', 'rifts', 'published', '" + md.replace(/'/g, "''")
    + "', 'regression', datetime('now'));\n", 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the per-level-count fixture is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  const make = (name, abilities) => api('POST', '/characters', {
    campaign_id: campaignId, name, class_id: 'f127-probe', attributes: attrs, skills: [], abilities,
    pools: { hp: 20, sdc: 30 },
  });
  const tooMany = await make('F127 Too Many', ['F127 One', 'F127 Two', 'F127 Three']);
  check('creation refuses a third pick from a group whose level 1 states a count of two',
    tooMany.status === 422 && (tooMany.body.violations || []).some((v) => v.rule === 'ability_count'),
    JSON.stringify(tooMany.body).slice(0, 200));
  const made = await make('F127 Levelled', ['F127 One', 'F127 Two']);
  check('and allows the two, which choose alone would have refused', made.status === 201,
    JSON.stringify(made.body).slice(0, 300));
  const pid = made.body.id;
  const pendingOf = async () => (await api('GET', `/characters/${pid}`)).body.pending_powers || [];
  check('nothing is banked at level one', (await pendingOf()).length === 0);

  const xp = await api('POST', `/characters/${pid}/xp`, { total: 2500 });
  check('enough XP proposes level two', xp.body.proposal?.to_level === 2, JSON.stringify(xp.body).slice(0, 200));
  const lvl = await api('POST', `/characters/${pid}/level-confirm`, { to_level: 2, picks: [] });
  check('the level-up confirms', lvl.status === 200, JSON.stringify(lvl.body).slice(0, 250));
  const banked = await pendingOf();
  check('level two banks choose for the bare level and two for the level that states its count',
    JSON.stringify(banked.map((g) => [g.kind, g.granted_at_level, g.slot, g.count, (g.from || []).length]))
      === '[["ability",2,0,1,4],["ability",2,1,2,2]]',
    JSON.stringify(banked));

  const spend = (picks) => api('POST', `/characters/${pid}/power-picks`, { picks });
  const over = await spend([{ kind: 'ability', name: 'F127 Three', granted_at_level: 2, slot: 0 },
    { kind: 'ability', name: 'F127 Four', granted_at_level: 2, slot: 0 }]);
  check('the bare level\'s grant of one refuses two picks',
    over.status === 422 && JSON.stringify(over.body).includes('already full'), JSON.stringify(over.body).slice(0, 200));
  const took = await spend([{ kind: 'ability', name: 'F127 Three', granted_at_level: 2, slot: 0 },
    { kind: 'ability', name: 'F127 Vanish', granted_at_level: 2, slot: 1 },
    { kind: 'ability', name: 'F127 Fade', granted_at_level: 2, slot: 1 }]);
  check('the grant of two is spent on two picks, beside the grant of one',
    took.status === 200 && took.body.pending_total === 0, JSON.stringify(took.body).slice(0, 250));
  const after = (await api('GET', `/characters/${pid}`)).body.character;
  check('and all five abilities are held, which the server accepts at level two',
    JSON.stringify(after.abilities) === '["F127 One","F127 Two","F127 Three","F127 Vanish","F127 Fade"]',
    JSON.stringify(after.abilities));

  const cleanup = join(state, 'f127-cleanup.sql');
  writeFileSync(cleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'f127-probe';\n", 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the per-level-count fixture is unpublished again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── An M.D.C. being that still rolls hit points (Splicers pp.146-164, p.173) ──
//
// Four Splicers O.C.C.s have an M.D.C. body with its own per-level gain, and
// every Splicers character rolls H.P. as well. compose.js leaves an M.D.C.
// class's pools as the class states them, so one stating both `mdc_base` and
// `hit_points_base` must keep both: accepted at creation inside both formulas'
// ranges, and BOTH grown by a level-up, each on its own per-level dice. Driven
// through the real routes on a fixture class unpublished again at the end.
{
  const md = ['---', 'id: mdc-hp-probe', 'name: MDC HP Probe', 'system: splicers', 'source_book: fixture',
    'category: occ', 'men_of_arms: true', 'tags: []',
    'mdc_base: "P.E. x10, +1D8 per level"', 'hit_points_base: "P.E. + 1D6 per level"',
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const fixture = join(state, 'mdc-hp-fixture.sql');
  writeFileSync(fixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + "VALUES ('mdc-hp-probe', 'MDC HP Probe', 'splicers', 'published', '" + md.replace(/'/g, "''")
    + "', 'regression', datetime('now'));\n", 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the M.D.C.-being-with-hit-points fixture is seeded', seeded.status === 0,
    cleanErr(seeded.stderr || seeded.stdout || ''));

  // Created by player2, a member and not the G.M., so a pool outside its
  // formula's range is REFUSED rather than warned (enforcePools): the 201 below
  // is the server judging both pools against both formulas. P.E. 16 gives hit
  // points 17-22 and M.D.C. 161-168 at level one.
  const as = (method, path, body) => apiAs('player2@example.com', method, path, body);
  const make = (name, pools) => as('POST', '/characters', {
    campaign_id: campaignId, name, class_id: 'mdc-hp-probe', attributes: attrs, skills: [], pools });
  const inflated = await make('MDC HP Inflated', { hp: 90, mdc: 164 });
  check('an M.D.C. class stating hit points judges the hit points against their own formula',
    inflated.status === 422 && (inflated.body.violations || []).some((v) => v.rule === 'pool_out_of_range' && v.field === 'hp_max'),
    JSON.stringify(inflated.body).slice(0, 300));
  const made = await make('MDC HP Being', { hp: 19, mdc: 164 });
  check('and a character holding both pools inside their ranges is created', made.status === 201,
    JSON.stringify(made.body).slice(0, 300));
  const pid = made.body.id;
  const before = (await as('GET', `/characters/${pid}`)).body.character || {};
  check('and both maxima are stored, with no S.D.C.',
    before.hp_max === 19 && before.mdc_max === 164 && before.sdc_max == null,
    `hp_max ${before.hp_max}, mdc_max ${before.mdc_max}, sdc_max ${before.sdc_max}`);

  const xp = await as('POST', `/characters/${pid}/xp`, { total: 4000 });
  const pools = xp.body.proposal?.pools || {};
  check('reaching level three proposes a gain to BOTH pools',
    xp.body.proposal?.to_level === 3 && pools.hp_max && pools.mdc_max && !pools.sdc_max,
    JSON.stringify(xp.body.proposal?.pools));
  const hpGain = (pools.hp_max?.to ?? 0) - 19;
  const mdcGain = (pools.mdc_max?.to ?? 0) - 164;
  check('each on its own per-level dice, two levels of 1D6 and of 1D8',
    hpGain >= 2 && hpGain <= 12 && mdcGain >= 2 && mdcGain <= 16, `H.P. +${hpGain}, M.D.C. +${mdcGain}`);
  const lvl = await as('POST', `/characters/${pid}/level-confirm`, { to_level: 3, picks: [],
    pools: { hp_max: pools.hp_max?.to, mdc_max: pools.mdc_max?.to } });
  check('the level-up confirms', lvl.status === 200, JSON.stringify(lvl.body).slice(0, 250));
  const after = (await as('GET', `/characters/${pid}`)).body.character || {};
  check('and the level-three character holds both grown maxima',
    after.level === 3 && after.hp_max === 19 + hpGain && after.mdc_max === 164 + mdcGain && after.sdc_max == null,
    `level ${after.level}, hp_max ${after.hp_max}, mdc_max ${after.mdc_max}, sdc_max ${after.sdc_max}`);

  const cleanup = join(state, 'mdc-hp-cleanup.sql');
  writeFileSync(cleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'mdc-hp-probe';\n", 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the M.D.C.-being-with-hit-points fixture is unpublished again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── A Splicers character's gear (Splicers pp.9-12, p.164; sys-03 row 7) ──
//
// Splicers closes its gear list: a Splicers character takes Splicers, 'both'
// and NULL gear, none of it metal unless its class is immune to the Nanobot
// Plague (`nanobot_immune`), and gear its class grants passes whatever it is
// (gearOffered in js/class-keys.js). Driven through the real create route on
// two fixture classes and two fixture gear rows, all removed again below.
{
  const classMd = (id, extra) => ['---', `id: ${id}`, `name: ${id}`, 'system: splicers', 'source_book: fixture',
    'category: occ', 'tags: []', ...extra, '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const cls = (id, extra) => "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + `VALUES ('${id}', '${id}', 'splicers', 'published', '` + classMd(id, extra).replace(/'/g, "''")
    + "', 'regression', datetime('now'));\n";
  const fixture = join(state, 'splicers-gear-fixture.sql');
  writeFileSync(fixture,
    "INSERT INTO gear (slug, name, system, metal) VALUES ('gear-probe-metal', 'Gear Probe Metal', 'splicers', 1);\n"
    + "INSERT INTO gear (slug, name, system, metal) VALUES ('gear-probe-bone', 'Gear Probe Bone', 'splicers', 0);\n"
    + "INSERT INTO gear (slug, name, system, metal) VALUES ('gear-probe-granted', 'Gear Probe Granted', 'splicers', 1);\n"
    + cls('gear-probe-plagued', ['equipment_starting: [{ item_id: gear-probe-granted, qty: 1 }]'])
    + cls('gear-probe-immune', ['nanobot_immune: true']), 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the Splicers gear fixture is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  const list = (await api('GET', '/items')).body.items || [];
  const id = (slug) => list.find((it) => it.slug === slug)?.id;
  const rifts = list.find((it) => it.system === 'rifts');
  check('/items carries each row\'s metal flag', list.length > 0 && list.every((it) => it.metal === 0 || it.metal === 1)
    && list.find((it) => it.slug === 'gear-probe-metal')?.metal === 1, JSON.stringify(list[0]));

  const as = (method, path, body) => apiAs('player2@example.com', method, path, body);
  const make = (name, classId, slugs) => as('POST', '/characters', {
    campaign_id: campaignId, name, class_id: classId, attributes: attrs, skills: [], pools: {},
    items: slugs.map((s) => ({ item_id: s === 'rifts' ? rifts?.id : id(s), qty: 1 })) });
  const refusedSlugs = (r) => (r.body.violations || []).filter((v) => v.rule === 'gear_not_offered')
    .map((v) => v.slug).sort().join(', ');
  const crafted = await make('Gear Probe Crafted', 'gear-probe-plagued', ['gear-probe-metal', 'rifts', 'gear-probe-bone']);
  check('a plague-bound Splicers class is refused metal gear and another game\'s gear',
    !!rifts && crafted.status === 422 && refusedSlugs(crafted) === ['gear-probe-metal', rifts.slug].sort().join(', '),
    `${crafted.status}: ${refusedSlugs(crafted)}`);
  const granted = await make('Gear Probe Granted', 'gear-probe-plagued', ['gear-probe-granted', 'gear-probe-bone']);
  check('and created holding its own non-metal gear and the metal gear its class grants', granted.status === 201,
    JSON.stringify(granted.body).slice(0, 300));
  const immune = await make('Gear Probe Immune', 'gear-probe-immune', ['gear-probe-metal', 'gear-probe-bone']);
  check('a nanobot_immune class is created holding metal gear', immune.status === 201,
    JSON.stringify(immune.body).slice(0, 300));
  const immuneRifts = await make('Gear Probe Immune Rifts', 'gear-probe-immune', ['rifts']);
  check('and is still refused another game\'s gear', immuneRifts.status === 422 && refusedSlugs(immuneRifts) === rifts?.slug,
    JSON.stringify(immuneRifts.body).slice(0, 300));

  const cleanup = join(state, 'splicers-gear-cleanup.sql');
  writeFileSync(cleanup,
    "DELETE FROM character_items WHERE gear_slug LIKE 'gear-probe-%';\n"
    + "DELETE FROM gear WHERE slug LIKE 'gear-probe-%';\n"
    + "UPDATE imported_classes SET status = 'draft' WHERE class_id IN ('gear-probe-plagued', 'gear-probe-immune');\n", 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the Splicers gear fixture is removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── Chi and the martial art forms studied (migration 099) ──
//
// Ninjas & Superspies' third pool and the forms a character studies are four
// `characters` columns. A character is created carrying all four and read back
// through the sheet endpoint, so the INSERT, the column list and the JSON
// decode are proved together; one created without them reads `[]` and NULL.
{
  const chiBody = (extra) => ({
    campaign_id: campaignId, name: 'Chi Probe', class_id: cls.id, attributes: attrs, skills: occSkills,
    abilities: [], pools: { hp: 30, sdc: 40, ppe: 20, isp: 0, chi: 18 }, ...extra,
  });
  const forms = [{ name: 'Fixture Ch\'uan', role: 'primary', form_level: null },
                 { name: 'Jujitsu', role: 'secondary', form_level: 3 }];
  // Since row 10 the create endpoint judges each form against the class and
  // the `martial_art_forms` catalog (js/martial-forms.js), whose rows
  // are the books' own. So the forms are held by a fixture class that studies
  // two, from two fixture catalog rows, all three removed again below. A
  // fixture form takes a name no book prints: (name, system) is unique, and
  // Tai-Chi Ch'uan served here until its real row arrived (~799).
  const maMd = ['---', 'id: ma-probe', 'name: MA Probe', 'system: ninjas-and-superspies', 'source_book: fixture',
    'category: occ', 'tags: []',
    'martial_arts: { forms: 2, from: any, extra_power_picks: { 1: 1, 3: { count: 1, categories: [zenjoriki] } } }',
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const maFixture = join(state, 'ma-fixture.sql');
  writeFileSync(maFixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + "VALUES ('ma-probe', 'MA Probe', 'ninjas-and-superspies', 'published', '" + maMd.replace(/'/g, "''")
    + "', 'regression', datetime('now'));\n"
    + "INSERT INTO martial_art_forms (name, system, years, secondary_years, power_categories, power_picks, source, source_book) VALUES "
    + "('Fixture Ch''uan', 'ninjas-and-superspies', 4, 2, '[\"atemi\",\"chi_mastery\"]', '{\"1\":3,\"3\":1}', 'regression', 'fixture'), "
    + "('Jujitsu', 'ninjas-and-superspies', 3, 2, NULL, NULL, 'regression', 'fixture');\n"
    // Row 11's fixture powers: three Atemi, one of them evil-only, and Chi
    // Mastery's automatic Chi Awareness, granted with the category. Row 13
    // adds a fourth Atemi and a Zenjoriki power for the level-3 picks.
    + "INSERT INTO martial_art_powers (name, category, polarity, chi_cost, system, source, source_book, description) VALUES "
    + "('Fixture Blow', 'atemi', NULL, 2, 'ninjas-and-superspies', 'regression', 'fixture', 'A fixture.'), "
    + "('Fixture Strike', 'atemi', NULL, 1, 'ninjas-and-superspies', 'regression', 'fixture', NULL), "
    + "('Fixture Touch', 'atemi', NULL, 3, 'ninjas-and-superspies', 'regression', 'fixture', NULL), "
    + "('Fixture Calm', 'chi_mastery', 'positive', 1, 'ninjas-and-superspies', 'regression', 'fixture', NULL), "
    + "('Dim Mak Fixture', 'atemi', NULL, 4, 'ninjas-and-superspies', 'regression', 'fixture', NULL), "
    + "('Fixture Jab', 'atemi', NULL, 1, 'ninjas-and-superspies', 'regression', 'fixture', NULL), "
    + "('Fixture Stillness', 'zenjoriki', NULL, 2, 'ninjas-and-superspies', 'regression', 'fixture', NULL), "
    + "('Chi Awareness Fixture', 'chi_mastery', 'automatic', NULL, 'ninjas-and-superspies', 'regression', 'fixture', NULL);\n", 'utf8');
  const maSeeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', maFixture]);
  check('the martial-arts fixture class and forms are seeded', maSeeded.status === 0,
    cleanErr(maSeeded.stderr || maSeeded.stdout || ''));
  const made = await api('POST', '/characters', chiBody({ class_id: 'ma-probe', skills: [],
    chi_polarity: 'positive', martial_arts: forms }));
  check('a character with Chi and two forms is created', made.status === 201, JSON.stringify(made.body).slice(0, 300));
  const refusedForms = await api('POST', '/characters', chiBody({ name: 'Forms Refused', martial_arts: forms }));
  check('and the same forms on a class that studies none are refused', refusedForms.status === 422
    && (refusedForms.body.violations || []).some((v) => v.rule === 'martial_arts_not_offered'),
    JSON.stringify(refusedForms.body).slice(0, 300));
  let c = (await api('GET', `/characters/${made.body.id}`)).body?.character;
  check('and it reads back: Chi 18 of 18, positive, both forms in order',
    c?.chi_max === 18 && c?.chi_current === 18 && c?.chi_polarity === 'positive'
    && JSON.stringify(c?.martial_arts) === JSON.stringify(forms),
    JSON.stringify({ max: c?.chi_max, cur: c?.chi_current, pol: c?.chi_polarity, ma: c?.martial_arts }));
  await api('PATCH', `/characters/${made.body.id}`, { chi_current: 99 });
  c = (await api('GET', `/characters/${made.body.id}`)).body?.character;
  check('a Chi spend is written by the PATCH, clamped to chi_max', c?.chi_current === 18, JSON.stringify(c?.chi_current));
  await api('PATCH', `/characters/${made.body.id}`, { chi_current: 5 });
  c = (await api('GET', `/characters/${made.body.id}`)).body?.character;
  check('and a spend below the maximum sticks', c?.chi_current === 5, JSON.stringify(c?.chi_current));

  // Row 11: the level-1 Martial Art Power picks. Fixture Ch'uan grants three from
  // Atemi and Chi Mastery and the class one more; Chi Mastery's automatic
  // power is granted, not picked. They ride in `powers` as type martial_art.
  const M = (name, extra = {}) => ({ type: 'martial_art', name, form: "Fixture Ch'uan", cost: 2, ...extra });
  const legalPowers = [M('Chi Awareness Fixture', { granted: true }), M('Fixture Blow'), M('Fixture Strike'),
    M('Fixture Calm'), M('Fixture Touch', { pick: 'class' })];
  // In a Ninjas & Superspies campaign: a banked pick is read from the catalog
  // filtered by the campaign's game (loadPowerCatalog), as a spell's is, so a
  // Rifts campaign would hide the fixture powers at the level-3 claim below.
  const nsCamp = await api('POST', '/campaigns', { name: 'Regression Martial Arts', system: 'ninjas-and-superspies' });
  const nsCampId = nsCamp.body?.id ?? nsCamp.body?.campaign?.id;
  check('a Ninjas & Superspies campaign is created for the Martial Art Power probes', !!nsCampId,
    JSON.stringify(nsCamp.body).slice(0, 200));
  const withPowers = (extra) => chiBody({ campaign_id: nsCampId, class_id: 'ma-probe', skills: [], martial_arts: forms,
    bio: { alignment: 'Principled' }, ...extra });
  const picked = await api('POST', '/characters', withPowers({ name: 'Powers Probe', powers: legalPowers }));
  check('a character holding its four level-1 Martial Art Powers and the granted one is created',
    picked.status === 201, JSON.stringify(picked.body).slice(0, 300));
  const pc = (await api('GET', `/characters/${picked.body?.id}`)).body;
  check('and its powers read back as martial_art, under the form, with the Chi cost and the description',
    JSON.stringify((pc?.character?.powers || []).map((x) => [x.type, x.name, x.form])) === JSON.stringify(
      legalPowers.map((x) => [x.type, x.name, x.form]))
    && pc?.power_descriptions?.['fixture blow'] === 'A fixture.',
    JSON.stringify({ powers: pc?.character?.powers, desc: pc?.power_descriptions }).slice(0, 400));
  const overCount = await api('POST', '/characters', withPowers({ name: 'Too Many',
    powers: [...legalPowers.slice(0, 4), M('Fixture Touch')] }));
  check('one Martial Art Power more than the form grants at level 1 is refused', overCount.status === 422
    && (overCount.body.violations || []).some((v) => v.rule === 'martial_power_count'),
    JSON.stringify(overCount.body).slice(0, 300));
  const evilOnly = await api('POST', '/characters', withPowers({ name: 'Not Evil', powers: [M('Dim Mak Fixture')] }));
  check('Dim Mak on a character who is not evil is refused', evilOnly.status === 422
    && (evilOnly.body.violations || []).some((v) => v.rule === 'martial_power_gate'),
    JSON.stringify(evilOnly.body).slice(0, 300));
  const evil = await api('POST', '/characters', withPowers({ name: 'Evil', bio: { alignment: 'Diabolic' },
    powers: [M('Dim Mak Fixture')] }));
  check('and on a Diabolic one it is not', evil.status === 201, JSON.stringify(evil.body).slice(0, 300));

  // Row 13: the picks past level 1 bank on a level-up and are claimed on the
  // sheet. At level 3 Fixture Ch'uan grants one more from Atemi and Chi Mastery and
  // the class one from Zenjoriki only; Jujitsu grants none.
  const ppId = picked.body?.id;
  const maPending = async () => (await api('GET', `/characters/${ppId}`)).body?.pending_powers || [];
  await api('POST', `/characters/${ppId}/xp`, { total: 10000 });
  const maInDialog = await api('POST', `/characters/${ppId}/level-confirm`, { to_level: 3, pools: {}, picks: [],
    power_picks: [{ kind: 'martial_art_power', name: 'Fixture Jab', granted_at_level: 3, slot: 0 }] });
  check('level-confirm refuses a Martial Art Power sent with the level-up itself',
    maInDialog.status === 400 && /banked picks/.test(maInDialog.body?.error || ''),
    JSON.stringify(maInDialog.body).slice(0, 200));
  const maLevelled = await api('POST', `/characters/${ppId}/level-confirm`, { to_level: 3, pools: {}, picks: [] });
  const maBanked = (await maPending()).filter((g) => g.kind === 'martial_art_power');
  check('levelled to 3, it banks two Martial Art Power picks: one under Fixture Ch\'uan, one the class\'s with no form',
    maLevelled.status === 200 && JSON.stringify(maBanked.map((g) => [g.granted_at_level, g.slot, g.count, g.form,
      (g.categories || []).join('+')])) === JSON.stringify([[3, 0, 1, "Fixture Ch'uan", 'atemi+chi_mastery'],
      [3, 1, 1, null, 'zenjoriki']]),
    JSON.stringify({ status: maLevelled.status, err: maLevelled.body?.error, pending: maBanked }).slice(0, 500));
  const maSpend = (picks) => api('POST', `/characters/${ppId}/power-picks`,
    { picks: picks.map(([name, slot]) => ({ kind: 'martial_art_power', name, granted_at_level: 3, slot })) });
  const maOutside = await maSpend([['Fixture Jab', 1]]);
  check('a banked pick outside its grant\'s categories is refused (an Atemi from the Zenjoriki extra)',
    maOutside.status === 422 && /picks from Zenjoriki/.test(JSON.stringify(maOutside.body)),
    JSON.stringify(maOutside.body).slice(0, 300));
  const maEvil = await maSpend([['Dim Mak Fixture', 0]]);
  check('and an evil-only one on a Principled character is refused',
    maEvil.status === 422 && /evil character only/.test(JSON.stringify(maEvil.body)),
    JSON.stringify(maEvil.body).slice(0, 300));
  const maTook = await maSpend([['Fixture Jab', 0], ['Fixture Stillness', 1]]);
  const maAfter = (await api('GET', `/characters/${ppId}`)).body?.character;
  const maGained = (maAfter?.powers || []).filter((x) => x.gained_at_level === 3);
  check('the legal picks land in powers as type martial_art at level 3, under Fixture Ch\'uan and as the class\'s',
    maTook.status === 200 && (await maPending()).filter((g) => g.kind === 'martial_art_power').length === 0
    && JSON.stringify(maGained.map((x) => [x.type, x.name, x.form, x.pick || '', x.gained_at_level])) === JSON.stringify([
      ['martial_art', 'Fixture Jab', "Fixture Ch'uan", '', 3], ['martial_art', 'Fixture Stillness', null, 'class', 3]]),
    JSON.stringify({ status: maTook.status, body: maTook.body, gained: maGained }).slice(0, 500));

  const plain = await api('POST', '/characters', chiBody({ name: 'No Chi', pools: { hp: 30, sdc: 40, ppe: 20, isp: 0 } }));
  const p = (await api('GET', `/characters/${plain.body.id}`)).body?.character;
  check('a character without them reads no Chi and an EMPTY ARRAY of forms',
    plain.status === 201 && p?.chi_max === null && p?.chi_polarity === null
    && Array.isArray(p?.martial_arts) && p.martial_arts.length === 0,
    JSON.stringify({ status: plain.status, max: p?.chi_max, ma: p?.martial_arts }));

  const badPol = await api('POST', '/characters', chiBody({ chi_polarity: 'neutral' }));
  check('create refuses a Chi polarity that is neither positive nor negative', badPol.status === 400,
    JSON.stringify(badPol.body).slice(0, 200));
  const badRole = await api('POST', '/characters', chiBody({ martial_arts: [{ name: 'Jujitsu', role: 'tertiary' }] }));
  check('create refuses a form whose role is not primary or secondary', badRole.status === 400,
    JSON.stringify(badRole.body).slice(0, 200));

  const maCleanup = join(state, 'ma-cleanup.sql');
  writeFileSync(maCleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'ma-probe';\n"
    + "DELETE FROM martial_art_forms WHERE source = 'regression';\n"
    + "DELETE FROM martial_art_powers WHERE source = 'regression';\n", 'utf8');
  const maCleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', maCleanup]);
  check('the martial-arts fixture is unpublished and its forms removed', maCleaned.status === 0,
    cleanErr(maCleaned.stderr || ''));
}

// ── A Splicer's constructs and their Bio-E (migration 102) ──
//
// `characters.bio_e` holds each construct's metabolism, its Bio-E ledger per
// level and the enhancements bought. A character is created carrying two and
// read back through the sheet endpoint, so the INSERT, the column list and the
// JSON decode are proved together; one created without it reads `[]`.
//
// Since plan sys-03 row 14 the create endpoint judges what each construct
// bought (js/bio-e.js, against `bio_e_items`). The constructs are held by a
// fixture class that grows them, from two fixture items rather than the book's,
// so a catalog correction cannot move these figures; all three are removed
// again below.
{
  const bioMd = ['---', 'id: bio-probe', 'name: Bio Probe', 'system: splicers', 'source_book: fixture',
    'category: occ', 'tags: []',
    'bio_e_pools: [{ construct: host-armor, dice: "1D6x10+100", per_level: "1D6" }, { construct: gorehound, dice: "1D6x10" }]',
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const bioFixture = join(state, 'bio-e-fixture.sql');
  writeFileSync(bioFixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + "VALUES ('bio-probe', 'Bio Probe', 'splicers', 'published', '" + bioMd.replace(/'/g, "''")
    + "', 'regression', datetime('now'));\n"
    + "INSERT INTO bio_e_items (slug, name, grp, cost, constructs, source_book) VALUES "
    + "('fixture-claws', 'Fixture Claws', 'melee', 100, '[\"host-armor\"]', 'fixture'), "
    + "('fixture-wings', 'Fixture Wings', 'flight', 40, NULL, 'fixture');\n", 'utf8');
  const bioSeeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', bioFixture]);
  check('the Bio-E fixture class and items are seeded', bioSeeded.status === 0,
    cleanErr(bioSeeded.stderr || bioSeeded.stdout || ''));
  const bioBody = (extra) => ({
    campaign_id: campaignId, name: 'Bio-E Probe', class_id: 'bio-probe', attributes: attrs, skills: [],
    abilities: [], pools: { hp: 30, sdc: 40, ppe: 20, isp: 0 }, ...extra,
  });
  const constructs = [
    { construct: 'host-armor', metabolism: 'Carnivore',
      ledger: [{ level: 1, rolled: 160, spent: 140, banked: 20 }, { level: 2, rolled: 10, spent: 30, banked: 0 }],
      items: [{ slug: 'fixture-claws', count: 1, level: 1 }, { slug: 'fixture-wings', count: 1, level: 1 }] },
    { construct: 'gorehound', metabolism: null, ledger: [], items: [] },
  ];
  const made = await api('POST', '/characters', bioBody({ bio_e: constructs }));
  check('a character holding two constructs and their Bio-E is created', made.status === 201,
    JSON.stringify(made.body).slice(0, 300));
  const overspent = await api('POST', '/characters', bioBody({ name: 'Bio-E Overspent',
    bio_e: [{ ...constructs[0], ledger: [{ level: 1, rolled: 120, spent: 120, banked: 0 }] }] }));
  check('and the same items on a Host Armor that rolled 120 are refused, the rule named',
    overspent.status === 422 && (overspent.body.violations || []).some((v) => v.rule === 'bio_e'),
    JSON.stringify(overspent.body).slice(0, 300));
  const elsewhere = await api('POST', '/characters', bioBody({ name: 'Bio-E Elsewhere', class_id: cls.id,
    skills: occSkills, bio_e: constructs }));
  check('and the same constructs on a class that grows none are refused',
    elsewhere.status === 422 && (elsewhere.body.violations || []).some((v) => v.rule === 'bio_e'),
    JSON.stringify(elsewhere.body).slice(0, 300));
  const c = (await api('GET', `/characters/${made.body?.id}`)).body?.character;
  check('and its bio_e reads back whole: both constructs, the ledger and the items, in order',
    JSON.stringify(c?.bio_e) === JSON.stringify(constructs), JSON.stringify(c?.bio_e).slice(0, 400));

  const plain = await api('POST', '/characters', bioBody({ name: 'No Bio-E' }));
  const p = (await api('GET', `/characters/${plain.body?.id}`)).body?.character;
  check('a character without constructs reads bio_e as an EMPTY ARRAY',
    plain.status === 201 && Array.isArray(p?.bio_e) && p.bio_e.length === 0,
    JSON.stringify({ status: plain.status, bio_e: p?.bio_e }));

  // A level-up on the sheet rolls each construct's Bio-E for the level and
  // banks it, nothing spent (plan sys-03 row 15b): level-confirm stores it.
  // The fixture's Host Armor grows 1D6 a level and its Gorehound nothing.
  const atOne = [
    { construct: 'host-armor', metabolism: 'Carnivore', ledger: [{ level: 1, rolled: 160, spent: 140, banked: 20 }],
      items: [{ slug: 'fixture-claws', count: 1, level: 1 }, { slug: 'fixture-wings', count: 1, level: 1 }] },
    { construct: 'gorehound', metabolism: null, ledger: [{ level: 1, rolled: 30, spent: null, banked: 30 }], items: [] },
  ];
  const climber = await api('POST', '/characters', bioBody({ name: 'Bio-E Climber', bio_e: atOne }));
  await api('POST', `/characters/${climber.body?.id}/xp`, { total: 2000 });
  const climbed = await api('POST', `/characters/${climber.body?.id}/level-confirm`, { to_level: 2, pools: {}, picks: [] });
  const after = (await api('GET', `/characters/${climber.body?.id}`)).body?.character;
  const armorAt2 = after?.bio_e?.[0]?.ledger?.[1];
  check('a level-up from the sheet stores a new Bio-E row for the Host Armor, rolled on 1D6, banked and unspent',
    climber.status === 201 && climbed.status === 200 && after?.level === 2 && after?.bio_e?.[0]?.ledger?.length === 2
      && armorAt2?.level === 2 && armorAt2.rolled >= 1 && armorAt2.rolled <= 6 && armorAt2.spent === null
      && armorAt2.banked === 20 + armorAt2.rolled,
    JSON.stringify({ status: climbed.status, body: climbed.body?.error, bio_e: after?.bio_e }).slice(0, 500));
  check('and keeps what each construct held before: the level-1 rows, the items, the Gorehound as it was',
    JSON.stringify(after?.bio_e?.[0]?.ledger?.[0]) === JSON.stringify(atOne[0].ledger[0])
      && JSON.stringify(after?.bio_e?.[0]?.items) === JSON.stringify(atOne[0].items)
      && JSON.stringify(after?.bio_e?.[1]) === JSON.stringify(atOne[1]),
    JSON.stringify(after?.bio_e).slice(0, 500));
  check('and the level\'s history records the Bio-E it rolled',
    climbed.body?.changes?.bio_e?.[0]?.construct === 'host-armor'
      && climbed.body.changes.bio_e[0].rolled?.[0]?.level === 2,
    JSON.stringify(climbed.body?.changes?.bio_e));

  for (const [why, bad] of [
    ['a bio_e that is not a list', { construct: 'host-armor' }],
    ['a construct with no name', [{ metabolism: 'Feeder' }]],
    ['a ledger level that is not a whole number', [{ construct: 'host-armor', ledger: [{ level: 'one' }] }]],
    ['an item with no slug', [{ construct: 'host-armor', items: [{ count: 1 }] }]],
  ]) {
    const r = await api('POST', '/characters', bioBody({ name: 'Bad Bio-E', bio_e: bad }));
    check(`create refuses ${why}`, r.status === 400 && /bio_e/.test(r.body?.error || ''),
      JSON.stringify(r.body).slice(0, 200));
  }

  const bioCleanup = join(state, 'bio-e-cleanup.sql');
  writeFileSync(bioCleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'bio-probe';\n"
    + "DELETE FROM bio_e_items WHERE slug IN ('fixture-claws', 'fixture-wings') AND source_book = 'fixture';\n", 'utf8');
  const bioCleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', bioCleanup]);
  check('the Bio-E fixture class is unpublished and its items removed', bioCleaned.status === 0,
    cleanErr(bioCleaned.stderr || ''));
}

// ── Named skill programs picked by kind (migration 103; plan sys-04 row 16) ──
//
// A Ninjas & Superspies O.C.C. states its program slots under
// `skills.program_picks`, and the picks travel in the create request as
// `program_picks` / `program_parts`: not stored, judged by the create endpoint
// against the game's `named_skill_programs` rows (js/named-programs.js). The
// skills they grant are in `skills`, built here by the wizard's own
// skillsAtLevelOne from the module's grants, so the rows stored are the rows
// the wizard would send. A fixture class and four fixture programs, removed
// again below; the catalog has no N&S rows yet.
{
  const NS = 'ninjas-and-superspies';
  const slots = '[{ kinds: [espionage], count: 2 }, { kinds: any, count: 1, named: [NP Basic Military, NP Linguist] }]';
  const npMd = ['---', 'id: np-probe', 'name: NP Probe', `system: ${NS}`, 'source_book: fixture',
    'category: occ', 'tags: []', 'skills:', '  occ_skills: [{ name: NP Computer }]', `  program_picks: ${slots}`,
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const prog = (name, kind, skills, choose = null) => `('${name}', '${NS}', '${kind}', '${JSON.stringify(skills)}', `
    + `${choose ? `'${JSON.stringify(choose)}'` : 'NULL'}, 'regression', 'fixture')`;
  const npFixture = join(state, 'named-programs-fixture.sql');
  writeFileSync(npFixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + `VALUES ('np-probe', 'NP Probe', '${NS}', 'published', '` + npMd.replace(/'/g, "''")
    + "', 'regression', datetime('now'));\n"
    + 'INSERT INTO named_skill_programs (name, system, kind, skills, choose, source, source_book) VALUES '
    + [prog('NP Spy', 'espionage', [{ name: 'NP Computer', bonus: 10, choose_group: null },
                                     { name: 'NP Disguise', bonus: 10, choose_group: null },
                                     { name: 'NP Surveillance', bonus: 5, choose_group: null }]),
       prog('NP Thief', 'espionage', [{ name: 'NP Computer', bonus: 15, choose_group: null },
                                      { name: 'NP Surveillance', bonus: 20, choose_group: null }]),
       prog('NP Basic Military', 'military', [{ name: 'NP Rifle', bonus: null, choose_group: null }]),
       prog('NP Linguist', 'basic', [{ name: 'NP Lang A', bonus: 5, choose_group: 1 },
                                     { name: 'NP Lang B', bonus: 5, choose_group: 1 },
                                     { name: 'NP Lang C', bonus: 5, choose_group: 1 }], [{ group: 1, count: 2 }]),
    ].join(', ') + ';\n', 'utf8');
  const npSeeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', npFixture]);
  check('the named-program fixture class and four programs are seeded', npSeeded.status === 0,
    cleanErr(npSeeded.stderr || npSeeded.stdout || ''));
  const npCamp = await api('POST', '/campaigns', { name: 'Regression Named Programs', system: NS });
  const npCampId = npCamp.body?.id ?? npCamp.body?.campaign?.id;
  check('a Ninjas & Superspies campaign is created for the named-program probes', !!npCampId,
    JSON.stringify(npCamp.body).slice(0, 200));

  // The rows the wizard would send for these picks: the module's grants
  // through skillsAtLevelOne, the O.C.C. skill at a class base of 30.
  const catalog = (await api('GET', '/catalogs')).body?.namedSkillPrograms || [];
  check('/catalogs sends the four fixture programs the wizard offers from',
    ['NP Spy', 'NP Thief', 'NP Basic Military', 'NP Linguist'].every((n) =>
      catalog.some((r) => r.name === n && r.system === NS)), JSON.stringify(catalog.map((r) => r.name)));
  const npCls = { id: 'np-probe', name: 'NP Probe', system: NS, skills: { occ_skills: [{ name: 'NP Computer' }],
    program_picks: [{ kinds: ['espionage'], count: 2 }, { kinds: 'any', count: 1, named: ['NP Basic Military', 'NP Linguist'] }] } };
  const base = new Map(['NP Computer', 'NP Disguise', 'NP Surveillance', 'NP Lang A', 'NP Lang B', 'NP Lang C']
    .map((n) => [n, { name: n, category: 'Fixture', base: 40, per_level: 5 }]).concat([['NP Rifle', { name: 'NP Rifle', category: 'Fixture', base: 0, per_level: 0 }]]));
  const rowsFor = (picks, parts) => skillsAtLevelOne({ cls: npCls, groupPicks: {}, related: [], secondary: [], attrs: {} }, {
    skillByName: () => base, replaced: new Map(), iq: 0, psiClass: () => npCls, programSkills: () => [],
    pairedWith: () => '', resolveSkill: () => ({ base: 30, per_level: 5 }),
    namedProgramSkills: () => programGrants(heldPrograms(npCls, picks, catalog, NS), parts) });
  const legalPicks = [{ slot: 0, name: 'NP Spy' }, { slot: 0, name: 'NP Thief' }, { slot: 1, name: 'NP Linguist' }];
  const legalParts = { 'NP Linguist': { 1: ['NP Lang A', 'NP Lang B'] } };
  const npBody = (extra) => ({
    campaign_id: npCampId, name: 'Program Probe', class_id: 'np-probe', attributes: attrs,
    skills: rowsFor(legalPicks, legalParts), program_picks: legalPicks, program_parts: legalParts,
    abilities: [], pools: { hp: 30, sdc: 40, ppe: 0, isp: 0 }, ...extra,
  });
  const made = await api('POST', '/characters', npBody({}));
  check('a character holding two espionage programs and a named one, its part answered, is created',
    made.status === 201, JSON.stringify(made.body).slice(0, 400));
  const held = (await api('GET', `/characters/${made.body?.id}`)).body?.character?.skills || [];
  const one = (n) => held.filter((r) => r.name === n);
  check('and its program skills read back carrying their program',
    one('NP Disguise')[0]?.type === 'program' && one('NP Disguise')[0]?.program === 'NP Spy'
      && one('NP Lang A')[0]?.program === 'NP Linguist' && one('NP Lang B').length === 1 && one('NP Lang C').length === 0,
    JSON.stringify(held).slice(0, 600));
  check('a skill in two programs is stored once, at the better bonus (+20 of NP Thief, never +25)',
    one('NP Surveillance').length === 1 && one('NP Surveillance')[0].pct === 60
      && one('NP Surveillance')[0].program === 'NP Thief', JSON.stringify(one('NP Surveillance')));
  check('a program skill that is also an O.C.C. skill is ONE occ row, lifted to the program\'s 55',
    one('NP Computer').length === 1 && one('NP Computer')[0].type === 'occ' && one('NP Computer')[0].pct === 55
      && one('NP Computer')[0].program === 'NP Thief', JSON.stringify(one('NP Computer')));

  for (const [why, rule, extra] of [
    ['a military program in the espionage slot', 'program_pick_kind',
      { program_picks: [{ slot: 0, name: 'NP Spy' }, { slot: 0, name: 'NP Basic Military' }, legalPicks[2]] }],
    ['an espionage program in the slot naming two others', 'program_pick_kind',
      { program_picks: [legalPicks[0], legalPicks[1], { slot: 1, name: 'NP Spy' }] }],
    ['the espionage slot one short', 'program_pick_count',
      { program_picks: [legalPicks[0], legalPicks[2]] }],
    ['a program held twice', 'program_pick_twice',
      { program_picks: [legalPicks[0], legalPicks[0], legalPicks[2]] }],
    ['a program the game does not have', 'program_pick_unknown',
      { program_picks: [legalPicks[0], { slot: 0, name: 'NP Nope' }, legalPicks[2]] }],
    ['a part answered with a skill it does not offer', 'program_part_offer',
      { program_parts: { 'NP Linguist': { 1: ['NP Lang A', 'NP Disguise'] } } }],
    ['a part answered short', 'program_part_count',
      { program_parts: { 'NP Linguist': { 1: ['NP Lang A'] } } }],
    ['no picks sent at all', 'program_pick_count', { program_picks: undefined, program_parts: undefined }],
  ]) {
    const r = await api('POST', '/characters', npBody({ name: 'Bad Programs', ...extra }));
    check(`create refuses ${why}, the rule named (${rule})`,
      r.status === 422 && (r.body?.violations || []).some((v) => v.rule === rule),
      JSON.stringify(r.body).slice(0, 300));
  }

  const npCleanup = join(state, 'named-programs-cleanup.sql');
  writeFileSync(npCleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'np-probe';\n"
    + "DELETE FROM named_skill_programs WHERE source = 'regression';\n", 'utf8');
  const npCleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', npCleanup]);
  check('the named-program fixture class is unpublished and its programs removed', npCleaned.status === 0,
    cleanErr(npCleaned.stderr || ''));
}

// ── The cybernetics expense account (plan sys-04 row 17; N&S p17, p49-55) ──
//
// A class's `cybernetics` key caps what it may buy of category cybernetics
// (js/cyber-account.js). The endpoint reads the items' own gear rows, so this
// drives the real join: price, category and the kind in the name all come from
// the table, and the request states only ids and quantities. A fixture class
// and three fixture rows, removed again below.
{
  const NS = 'ninjas-and-superspies';
  const cyMd = ['---', 'id: cy-probe', 'name: CY Probe', `system: ${NS}`, 'source_book: fixture',
    'category: occ', 'tags: []', 'skills:', '  occ_skills: []',
    'cybernetics: { account: 500000, max_items: 2, kinds: { implant: 2, disguise: 2 } }',
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const cyFixture = join(state, 'cyber-account-fixture.sql');
  writeFileSync(cyFixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + `VALUES ('cy-probe', 'CY Probe', '${NS}', 'published', '${cyMd.replace(/'/g, "''")}', 'regression', datetime('now'));\n`
    + 'INSERT INTO gear (slug, name, system, category, cost) VALUES '
    + `('cy-eye', 'CY Eye (Implant)', '${NS}', 'cybernetics', 200000), `
    + `('cy-hook', 'CY Hook (Attachment)', '${NS}', 'cybernetics', 1000), `
    + `('cy-heart', 'CY Heart (Implant)', '${NS}', 'cybernetics', 400000);\n`, 'utf8');
  const cySeeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cyFixture]);
  check('the cybernetics-account fixture class and three gear rows are seeded', cySeeded.status === 0,
    cleanErr(cySeeded.stderr || cySeeded.stdout || ''));
  const cyCamp = await api('POST', '/campaigns', { name: 'Regression Cybernetics', system: NS });
  const cyCampId = cyCamp.body?.id ?? cyCamp.body?.campaign?.id;
  const listed = (await api('GET', '/items')).body?.items || [];
  const idOf = (slug) => listed.find((r) => r.slug === slug)?.id;
  check('/items sends the price and category the Equipment step counts by',
    listed.some((r) => r.slug === 'cy-eye' && r.cost === 200000 && r.category === 'cybernetics'));
  const cyMade = (items) => api('POST', '/characters', { campaign_id: cyCampId, name: 'Cyber Probe', class_id: 'cy-probe',
    attributes: attrs, skills: [], abilities: [], pools: { hp: 30, sdc: 40, ppe: 0, isp: 0 }, bio: { money: '750' }, items });
  const legal = await cyMade([{ item_id: idOf('cy-eye'), qty: 2 }, { custom_name: 'Rope', qty: 1 }]);
  check('a character inside its cybernetics account is created', legal.status === 201, JSON.stringify(legal.body).slice(0, 400));
  const back = (await api('GET', `/characters/${legal.body?.id}`)).body;
  check('and the 100,000 left over is not in its money', String(back?.character?.bio?.money) === '750' && back?.items?.length === 2,
    JSON.stringify([back?.character?.bio, back?.items?.length]));
  for (const [why, rule, items] of [
    ['an over-spend', 'cyber_account_overspent', [{ item_id: idOf('cy-eye') }, { item_id: idOf('cy-heart') }]],
    ['a kind the class may not buy', 'cyber_account_kind', [{ item_id: idOf('cy-hook') }]],
    ['one item too many', 'cyber_account_count', [{ item_id: idOf('cy-eye'), qty: 3 }]],
  ]) {
    const r = await cyMade(items);
    check(`the create endpoint refuses ${why} (${rule})`,
      r.status === 422 && (r.body?.violations || []).some((v) => v.rule === rule), JSON.stringify(r.body).slice(0, 400));
  }
  const cyClean = join(state, 'cyber-account-clean.sql');
  writeFileSync(cyClean, `DELETE FROM character_items WHERE character_id IN (SELECT id FROM characters WHERE class_id = 'cy-probe');\n`
    + "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'cy-probe';\n"
    + "DELETE FROM gear WHERE slug IN ('cy-eye', 'cy-hook', 'cy-heart');\n", 'utf8');
  const cyCleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cyClean]);
  check('and the cybernetics-account fixtures are removed again', cyCleaned.status === 0,
    cleanErr(cyCleaned.stderr || ''));
}

// ── P.P.E. purchases priced per class (plan sys-17 row 9; BTS pp.50-74) ──
//
// A class's `ppe_purchases` key prices what P.P.E. buys (js/ppe-purchases.js).
// The request names purchases and no prices, and sends every other number as it
// stood before them; the endpoint adds what they give. Two fixture classes, the
// same but for the list, unpublished again below.
{
  const BTS = 'beyond-the-supernatural';
  const ppMd = (id, list, isp = '  isp_base: "2d6+10"') => ['---', `id: ${id}`, `name: ${id}`, `system: ${BTS}`, 'source_book: fixture',
    'category: occ', 'tags: []', 'ppe_base: "2d6+20"', 'skills:', '  occ_skills:', '    - { name: "Computer Operation", bonus: 0 }',
    'psionics:', '  type: major', isp, '  powers: ["Sixth Sense"]', ...list,
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const ppList = ['ppe_purchases:', '  keep: 8', '  options:',
    '    - { kind: psionic, name: "Mind Block", ppe: 2 }',
    '    - { kind: ability, name: "PP Hacker", ppe: 10 }',
    '    - { kind: isp, name: "I.S.P.", ppe: 1, isp: 4 }',
    '    - { kind: skill_pct, name: "Skill training", ppe: 1, pct: 5 }',
    '    - { kind: save_bonus, name: "Save vs magic", ppe: 2, saves: { spell_magic: 1 }, max: 3 }'];
  const ppFixture = join(state, 'ppe-purchases-fixture.sql');
  writeFileSync(ppFixture, [['pp-probe', ppList], ['pp-plain', []],
    ['pp-derived', ppList, '  isp_from_ppe: { multiplier: 2, per_level: 10 }']].map(([id, list, isp]) =>
    'INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) '
    + `VALUES ('${id}', '${id}', '${BTS}', 'published', '${ppMd(id, list, isp).replace(/'/g, "''")}', 'regression', datetime('now'));\n`).join(''), 'utf8');
  const ppSeeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', ppFixture]);
  check('the three P.P.E. purchase fixture classes are seeded', ppSeeded.status === 0,
    cleanErr(ppSeeded.stderr || ppSeeded.stdout || ''));
  const ppCamp = await api('POST', '/campaigns', { name: 'Regression P.P.E. Purchases', system: BTS });
  const ppCampId = ppCamp.body?.id ?? ppCamp.body?.campaign?.id;
  const ppMade = (classId, more = {}) => api('POST', '/characters', { campaign_id: ppCampId, name: 'Buyer', class_id: classId,
    attributes: attrs, skills: [{ name: 'Computer Operation', type: 'occ', pct: 40, per_level: 5 }], abilities: [],
    powers: [{ type: 'psionic', name: 'Sixth Sense', category: 'Sensitive', cost: 2 }],
    rolled_bonuses: { saves: { spell_magic: 1 } }, pools: { hp: 20, sdc: 20, ppe: 30, isp: 15 }, ...more });
  const ppRead = async (r) => (await api('GET', `/characters/${r.body?.id}`)).body?.character || {};

  const ppAll = await ppMade('pp-probe', { ppe_purchases: [{ kind: 'psionic', name: 'Mind Block' }, { kind: 'ability', name: 'PP Hacker' },
    { kind: 'isp', name: 'I.S.P.', count: 3 }, { kind: 'skill_pct', name: 'Skill training', skill: 'Computer Operation', count: 2 },
    { kind: 'save_bonus', name: 'Save vs magic', count: 2 }] });
  check('a character buying one of each kind with P.P.E. is created', ppAll.status === 201, JSON.stringify(ppAll.body).slice(0, 400));
  const pp = await ppRead(ppAll);
  const ppPower = (pp.powers || []).find((w) => w.name === 'Mind Block');
  check('the bought power is stored at its catalog cost, marked and priced', pp.powers?.length === 2
    && ppPower?.type === 'psionic' && ppPower?.cost === 4 && ppPower?.purchased === true && ppPower?.ppe_paid === 2, JSON.stringify(pp.powers));
  check('and the bought ability', JSON.stringify(pp.abilities) === '[{"name":"PP Hacker","purchased":true,"ppe_paid":10}]',
    JSON.stringify(pp.abilities));
  check('and the I.S.P., full', pp.isp_max === 27 && pp.isp_current === 27, JSON.stringify([pp.isp_max, pp.isp_current]));
  check('and the skill steps', pp.skills?.[0]?.pct === 50 && pp.skills?.[0]?.ppe_bonus === 10, JSON.stringify(pp.skills));
  check('and the save, on top of what was rolled', pp.rolled_bonuses?.saves?.spell_magic === 3, JSON.stringify(pp.rolled_bonuses));
  check('21 P.P.E. is spent out of the base and the maximum stays what was rolled',
    pp.ppe_max === 30 && pp.ppe_base_spent === 21 && pp.ppe_current === 9, JSON.stringify([pp.ppe_max, pp.ppe_base_spent, pp.ppe_current]));

  for (const [why, rule, more] of [
    ['an over-spend', 'ppe_purchase_overspent', { ppe_purchases: [{ kind: 'isp', name: 'I.S.P.', count: 23 }] }],
    ['a power marked as bought and not paid for', 'ppe_purchase_unpaid',
      { powers: [{ type: 'psionic', name: 'Mind Block', purchased: true }] }],
  ]) {
    const r = await ppMade('pp-probe', more);
    check(`the create endpoint refuses ${why} (${rule})`,
      r.status === 422 && (r.body?.violations || []).some((v) => v.rule === rule), JSON.stringify(r.body).slice(0, 400));
  }
  const ppNone = await ppMade('pp-plain');
  const plain = await ppRead(ppNone);
  check('a class with no price list stores what it was sent', ppNone.status === 201
    && plain.ppe_max === 30 && plain.ppe_current === 30 && !plain.ppe_base_spent && plain.isp_max === 15 && plain.isp_current === 15
    && plain.powers?.length === 1 && JSON.stringify(plain.abilities) === '[]' && plain.skills?.[0]?.pct === 40
    && !('ppe_bonus' in plain.skills[0]) && JSON.stringify(plain.rolled_bonuses) === '{"saves":{"spell_magic":1}}',
    JSON.stringify([ppNone.body, plain]).slice(0, 600));
  const ppSold = await ppMade('pp-plain', { ppe_purchases: [{ kind: 'isp', name: 'I.S.P.' }] });
  check('and sells nothing', ppSold.status === 422
    && (ppSold.body?.violations || []).some((v) => v.rule === 'ppe_purchase_unknown'), JSON.stringify(ppSold.body).slice(0, 300));

  // I.S.P. made from the P.P.E. total (plan sys-17 row 11; BTS pp.66-72): 2 x 30
  // rolled, 12 bought on top, and the level adds 10 to both numbers.
  const ppMade2 = await ppMade('pp-derived', { pools: { hp: 20, sdc: 20, ppe: 30, isp: 60 },
    ppe_purchases: [{ kind: 'isp', name: 'I.S.P.', count: 3 }] });
  const derived = await ppRead(ppMade2);
  check('I.S.P. made from the P.P.E. total is stored with what was bought on top', ppMade2.status === 201
    && derived.isp_max === 72 && derived.ppe_max === 30 && derived.ppe_base_spent === 3, JSON.stringify(ppMade2.body).slice(0, 300));
  const ppXp = await api('POST', `/characters/${derived.id}/xp`, { total: 2500 });
  const ppProp = ppXp.body?.proposal;
  check('its level-up proposes per_level', ppProp?.pools?.isp_max?.to - 72 === 10 * (ppProp?.to_level - 1),
    JSON.stringify(ppXp.body).slice(0, 300));
  const ppLvl = await api('POST', `/characters/${derived.id}/level-confirm`, { to_level: ppProp?.to_level, picks: [],
    pools: { isp_max: ppProp?.pools?.isp_max?.to } });
  const ppAfter = await ppRead(ppMade2);
  check('and confirming it raises both I.S.P. numbers', ppLvl.status === 200 && ppAfter.isp_max > 72
    && ppAfter.isp_max === ppProp.pools.isp_max.to && ppAfter.isp_current === ppAfter.isp_max,
    JSON.stringify([ppLvl.body, ppAfter.isp_max, ppAfter.isp_current]).slice(0, 300));

  const ppClean = join(state, 'ppe-purchases-clean.sql');
  writeFileSync(ppClean, "UPDATE imported_classes SET status = 'draft' WHERE class_id IN ('pp-probe', 'pp-plain', 'pp-derived');\n", 'utf8');
  const ppCleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', ppClean]);
  check('and the P.P.E. purchase fixtures are unpublished again', ppCleaned.status === 0, cleanErr(ppCleaned.stderr || ''));
}

// ── Starting invocations that are rolled (plan sys-17 row 13; BTS pp.99-100) ──
//
// A class's `magic.spells_starting_dice` rolls the picks per spell level
// (js/starting-invocations.js). The request sends what came up in `spell_rolls`
// and a `form` on each spell. The endpoint judges both and stores the form only.
{
  const BTS = 'beyond-the-supernatural';
  const siMd = (id, magic) => ['---', `id: ${id}`, `name: ${id}`, `system: ${BTS}`, 'source_book: fixture',
    'category: occ', 'tags: []', 'ppe_base: "2d6+20"', 'skills:', '  occ_skills:', '    - { name: "Computer Operation", bonus: 0 }',
    'magic:', '  type: "arcane"', ...magic, '  spells_per_level: 0',
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const siFixture = join(state, 'starting-invocations-fixture.sql');
  writeFileSync(siFixture, [
    ['si-rolled', ['  spells_starting_dice: { levels: { 1: "1d4", 2: "1d4" }, both: "1d4" }']],
    ['si-counted', ['  spells_starting: 2', '  spell_levels_allowed: [1, 2]']],
    ['si-retold', ['  spells_starting: 2', '  spell_levels_allowed: [1, 2]', `  spell_traditions_allowed: ["${BTS}"]`]],
  ].map(([id, magic]) => 'INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) '
    + `VALUES ('${id}', '${id}', '${BTS}', 'published', '${siMd(id, magic).replace(/'/g, "''")}', 'regression', datetime('now'));\n`).join(''), 'utf8');
  const siSeeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', siFixture]);
  check('the three starting-invocation fixture classes are seeded', siSeeded.status === 0,
    cleanErr(siSeeded.stderr || siSeeded.stdout || ''));
  const siCamp = await api('POST', '/campaigns', { name: 'Regression Starting Invocations', system: BTS });
  const siSpell = (name, level, form) => ({ type: 'spell', name, level, cost: 1, ...(form ? { form } : {}) });
  const siPicks = [siSpell('Blinding Flash', 1, 'spell'), siSpell('Globe of Daylight', 1, 'ritual'),
    siSpell('Climb', 2, 'spell'), siSpell('Sense Magic', 1, 'both')];
  const siRoll = { levels: { 1: 2, 2: 1 }, both: 1 };
  const siMake = (classId, powers, more = {}) => api('POST', '/characters', {
    campaign_id: siCamp.body?.id ?? siCamp.body?.campaign?.id, name: 'Caster', class_id: classId,
    attributes: attrs, skills: [{ name: 'Computer Operation', type: 'occ', pct: 40, per_level: 5 }], abilities: [],
    powers, pools: { hp: 20, sdc: 20, ppe: 30 }, ...more });
  const siForms = async (r) => JSON.stringify(((await api('GET', `/characters/${r.body?.id}`)).body?.character?.powers || [])
    .map((p) => [p.name, p.form]));

  const siGood = await siMake('si-rolled', siPicks, { spell_rolls: siRoll });
  check('a character who rolled its starting invocations is created', siGood.status === 201, JSON.stringify(siGood.body).slice(0, 400));
  const siStored = await siForms(siGood);
  check('and each is stored in the form it is known in',
    siStored === JSON.stringify(siPicks.map((p) => [p.name, p.form])), siStored);

  for (const [why, rule, powers, spellRolls] of [
    ['a roll the dice cannot make', 'spell_rolls', siPicks, { ...siRoll, both: 5 }],
    ['no roll at all', 'spell_rolls', siPicks, undefined],
    ['more of a spell level than was rolled', 'spell_level_count', siPicks, { ...siRoll, levels: { 1: 1, 2: 2 } }],
    ['an invocation with no form', 'spell_form', [siSpell('Blinding Flash', 1), ...siPicks.slice(1)], siRoll],
  ]) {
    const r = await siMake('si-rolled', powers, spellRolls ? { spell_rolls: spellRolls } : {});
    check(`the create endpoint refuses ${why} (${rule})`,
      r.status === 422 && (r.body?.violations || []).some((v) => v.rule === rule), JSON.stringify(r.body).slice(0, 400));
  }

  const siCounted = await siMake('si-counted', [siSpell('Blinding Flash', 1), siSpell('Climb', 2)]);
  const siPlain = await siForms(siCounted);
  check('a caster whose picks are counted stores no form', siCounted.status === 201
    && siPlain === '[["Blinding Flash",null],["Climb",null]]' , JSON.stringify([siCounted.body, siPlain]).slice(0, 400));

  // A spell this game retells is picked as the retelling only (retoldSpells in
  // js/leveling.js; the pickers are run by checks/spell-retellings.mjs). The pair
  // is the book's own, read off /catalogs, which must carry the link.
  const siRetelling = catalogs.body.spells.find((s) => s.system === BTS && s.same_spell_as && s.level <= 2
    && catalogs.body.spells.some((h) => h.name === s.same_spell_as && !h.system && h.level <= 2));
  check('/catalogs carries a retelling and the row it retells', !!siRetelling);
  if (siRetelling) {
    const siHeld = await siMake('si-retold', [siSpell(siRetelling.same_spell_as, siRetelling.level)]);
    check('the create endpoint refuses the held row of a spell its game retells', siHeld.status === 422
      && siHeld.body?.violations?.some((v) => v.rule === 'power_retold'), JSON.stringify(siHeld.body).slice(0, 400));
    const siOwn = await siMake('si-retold', [siSpell(siRetelling.name, siRetelling.level)]);
    check('and accepts the retelling', siOwn.status === 201, JSON.stringify(siOwn.body).slice(0, 400));
    const siGeneral = await siMake('si-counted', [siSpell(siRetelling.same_spell_as, siRetelling.level)]);
    check('and a class that cannot reach the retelling keeps the held row', siGeneral.status === 201,
      JSON.stringify(siGeneral.body).slice(0, 400));
  }

  const siClean = join(state, 'starting-invocations-clean.sql');
  writeFileSync(siClean, "UPDATE imported_classes SET status = 'draft' WHERE class_id IN ('si-rolled', 'si-counted', 'si-retold');\n", 'utf8');
  const siCleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', siClean]);
  check('and the starting-invocation fixtures are unpublished again', siCleaned.status === 0, cleanErr(siCleaned.stderr || ''));
}

// ── A second body: the Facade and the Morphus (BOOK-INGEST-AUDIT F74) ──
//
// Nightbane survey D5. A fixture class states a `second_form`; a character is
// created holding two REAL Morphus table results (the catalog's data script is
// in the bootstrap) with every die pre-rolled, so the numbers the sheet
// endpoint folds are known exactly. Each form's current S.D.C. is then written
// on its own, and the sheet endpoint is read back to prove neither touched the
// other. smoke.mjs pins the fold; this proves the routes, the column and the
// catalog join agree with it.
{
  const fixture = join(state, 'f74-fixture.sql');
  const md = '---\nid: f74-probe\nname: F74 Probe\nsystem: nightbane\nsource_book: Nightbane RPG p.87\n'
    + 'category: rcc\nhit_points_base: "P.E. + 1D6 per level"\nsdc_base: 30\nsecond_form:\n'
    + '  name: "Morphus"\n  first_name: "Facade"\n  bonuses:\n'
    + '    attributes: { PS: 10, PE: 10, Spd: 10, PP: 6 }\n    pools: { sdc: "2d6x10" }\n'
    + '    combat: { initiative: 1, strike: 2, parry: 2, dodge: 2, attacks: 1 }\n'
    + '    saves: { psionics: 3, horror_factor: 3 }\n'
    + '  hit_points_base: "P.E. x2 + 2d6 per level"\n  horror_factor: 6\n  horror_factor_max: 18\n'
    + '  traits_from: morphus\n---\n\n## Lore\n\nA regression fixture.\n';
  writeFileSync(fixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + `VALUES ('f74-probe', 'F74 Probe', 'nightbane', 'published', '${md.replace(/'/g, "''")}', 'regression', datetime('now'));\n`, 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the second-body fixture class is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  const sfCamp = await api('POST', '/campaigns', { name: 'Regression Morphus', system: 'nightbane' });
  const sfCampId = sfCamp.body.id ?? sfCamp.body.campaign?.id;
  const form = {
    active: 'first',
    form_rolls: { pools: { sdc: 70 } },
    hp_rolls: [7],
    results: [
      { key: 'Unearthly Beauty: Physical Perfection', sub_choice: null,
        rolls: { attributes: { PB: 2, PE: 3, PS: 1 }, pools: { sdc: 14 } } },
      { key: 'Stigmata: Missing Skin', sub_choice: 'patches of skin missing',
        rolls: { horror_factor: 4, pools: { sdc: 10 } } },
    ],
    sdc_current: null, hp_current: null,
  };
  const body = (second_form) => ({
    campaign_id: sfCampId, name: 'Two Bodies', class_id: 'f74-probe',
    attributes: attrs, skills: [], abilities: [], powers: [], pools: { hp: 20, sdc: 30, ppe: 20 },
    ...(second_form ? { second_form } : {}),
  });
  const rules = (r) => (r.body?.violations || []).map((v) => v.rule);

  const badKey = await api('POST', '/characters', body({ ...form, results: [{ key: 'Stigmata: Not A Stigma', rolls: {} }] }));
  check('create refuses a result that is no Morphus table entry',
    badKey.status === 422 && rules(badKey).includes('second_form_result_unknown'), JSON.stringify(badKey.body).slice(0, 300));
  const badRoll = await api('POST', '/characters', body({ ...form,
    results: [form.results[0], { ...form.results[1], rolls: { horror_factor: 6, pools: { sdc: 10 } } }] }));
  check('create refuses a roll its dice cannot make (1d4+1 rolling 6)',
    badRoll.status === 422 && rules(badRoll).includes('second_form_roll_out_of_range'), JSON.stringify(badRoll.body).slice(0, 300));
  const badCurrent = await api('POST', '/characters', body({ ...form, sdc_current: 500 }));
  check('create refuses a current S.D.C. above the form\'s maximum',
    badCurrent.status === 422 && rules(badCurrent).includes('second_form_current_above_max'), JSON.stringify(badCurrent.body).slice(0, 300));
  const oneBody = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'One Body', class_id: cls.id, attributes: attrs, skills: occSkills,
    abilities: [], pools: { hp: 30, sdc: 40, ppe: 20, isp: 0 }, second_form: form,
  });
  check('create refuses a second body on a class that states none',
    oneBody.status === 422 && rules(oneBody).includes('second_form_not_allowed'), JSON.stringify(oneBody.body).slice(0, 300));

  const sf = await api('POST', '/characters', body(form));
  check('a character with a second body is created', sf.status === 201, JSON.stringify(sf.body).slice(0, 300));
  const sfId = sf.body.id;
  const read = async () => (await api('GET', `/characters/${sfId}`)).body;

  let r = await read();
  const v = r.second_form;
  // P.E. 16 + 10 + 3 = 29: hit points 29 x 2 + 7. S.D.C. 30 + 70 + 14 + 10.
  // Physical Perfection SETS the Horror Factor to 6, Missing Skin adds its 4.
  check('the sheet endpoint folds the form: hit points on the Morphus P.E. (29 x 2 + 7 = 65)',
    v?.hp_max === 65 && v?.attributes?.PE === 29 && v?.attributes?.PS === 27, JSON.stringify(v).slice(0, 300));
  check('S.D.C. is the Facade\'s 30 plus every rolled bonus (124)', v?.sdc_max === 124 && v?.sdc_current === 124,
    JSON.stringify({ max: v?.sdc_max, cur: v?.sdc_current }));
  check('the Horror Factor is the set 6 plus the rolled 4', v?.horror_factor === 10, JSON.stringify(v?.horror_factor_parts));
  check('both results resolve against the catalog, table and all',
    v?.results?.length === 2 && v.results.every((x) => x.found) && v.results[1].table === 'Stigmata',
    JSON.stringify(v?.results));
  check('the form\'s bonuses reach the sheet', v?.form_bonuses?.combat?.strike === 2 && v?.active === 'first');

  // Each form's damage on its own.
  const facadeHit = await api('PATCH', `/characters/${sfId}`, { sdc_current: 12 });
  check('the Facade\'s S.D.C. is written', facadeHit.status === 200, JSON.stringify(facadeHit.body));
  const morphusHit = await api('PATCH', `/characters/${sfId}`, { second_form: { sdc_current: 100 } });
  check('the Morphus\'s S.D.C. is written on its own', morphusHit.status === 200, JSON.stringify(morphusHit.body));
  r = await read();
  check('and neither touched the other: Facade 12 of 30, Morphus 100 of 124',
    r.character.sdc_current === 12 && r.character.sdc_max === 30
    && r.second_form.sdc_current === 100 && r.second_form.sdc_max === 124,
    JSON.stringify({ facade: r.character.sdc_current, morphus: r.second_form.sdc_current }));
  check('and the stored results survived the field-by-field write',
    r.character.second_form?.results?.length === 2 && r.character.second_form.form_rolls?.pools?.sdc === 70,
    JSON.stringify(r.character.second_form).slice(0, 300));

  await api('PATCH', `/characters/${sfId}`, { sdc_current: 30 });
  r = await read();
  check('healing the Facade leaves the Morphus where it was', r.second_form.sdc_current === 100 && r.character.sdc_current === 30);

  const over = await api('PATCH', `/characters/${sfId}`, { second_form: { sdc_current: 999, hp_current: -4, active: 'second' } });
  r = await read();
  check('a Morphus value above its maximum is clamped, and below zero floored',
    over.status === 200 && r.second_form.sdc_current === 124 && r.second_form.hp_current === 0,
    JSON.stringify({ sdc: r.second_form.sdc_current, hp: r.second_form.hp_current }));
  check('and the form shown is saved', r.second_form.active === 'second' && r.character.second_form.active === 'second');
  const rolls = await api('PATCH', `/characters/${sfId}`, { second_form: { results: [] } });
  check('the PATCH will not rewrite the rolls or results', rolls.status === 400, JSON.stringify(rolls.body));
  const noForm = await api('PATCH', `/characters/${charId}`, { second_form: { sdc_current: 5 } });
  check('nor write a second body onto a character whose class has none', noForm.status === 400, JSON.stringify(noForm.body));

  // Level two: one more 2D6 for the Morphus's hit points.
  await api('PATCH', `/characters/${sfId}`, { second_form: { hp_current: 50 } });
  const xp = await api('POST', `/characters/${sfId}/xp`, { total: 2000 });
  const extra = xp.body?.proposal?.second_form?.hp_rolls;
  check('the level-up proposal rolls the Morphus\'s hit points',
    Array.isArray(extra) && extra.length === 1 && extra[0] >= 2 && extra[0] <= 12, JSON.stringify(xp.body?.proposal?.second_form));
  const badLevel = await api('POST', `/characters/${sfId}/level-confirm`, { to_level: 2, pools: {}, picks: [], second_form_hp_rolls: [13] });
  check('level-confirm refuses a roll 2D6 cannot make', badLevel.status === 400, JSON.stringify(badLevel.body).slice(0, 200));
  const lvl = await api('POST', `/characters/${sfId}/level-confirm`, { to_level: 2, pools: {}, picks: [],
    second_form_hp_rolls: extra });
  r = await read();
  check('level-confirm appends it, raising the maximum and the current value by the roll',
    lvl.status === 200 && r.character.second_form.hp_rolls.length === 2
    && r.second_form.hp_max === 65 + extra[0] && r.second_form.hp_current === 50 + extra[0],
    JSON.stringify({ status: lvl.status, rolls: r.character.second_form?.hp_rolls, max: r.second_form?.hp_max, cur: r.second_form?.hp_current }));

  // ── Damage, healing and rest on the ACTIVE form (Nightbane follow-up 5) ──
  //
  // Nate, 2026-09-17: they apply to whichever form is active, and a Morphus
  // pool goes below zero into hit points like the Facade's. Each press is built
  // the way the sheet builds it - derive.damageCascade over derive.activePools,
  // routed by derive.playChanges - and sent through the real events route; the
  // sheet endpoint is read back after each to see which body moved.
  await import('../js/derive.js');  // a classic script: installs globalThis.derive
  const D = globalThis.derive;
  const press = async (kind, note, patchOf) => {
    const cur = await read();
    const changes = D.playChanges(cur.character, cur.second_form, patchOf(D.activePools(cur.character, cur.second_form)));
    return { res: await api('POST', `/characters/${sfId}/events`, { kind, note, changes }), changes };
  };
  r = await read();
  const facade0 = { sdc: r.character.sdc_current, hp: r.character.hp_current };
  const morph0 = { sdc: r.second_form.sdc_current, hp: r.second_form.hp_current, hpMax: r.second_form.hp_max };
  check('the fixture is in its Morphus, with both bodies holding their own pools',
    r.second_form.active === 'second' && morph0.sdc === 124 && morph0.hp > 0,
    JSON.stringify({ facade0, morph0 }));

  // A hit 7 past everything the Morphus has left: S.D.C. to 0, hit points to -7.
  const bigHit = morph0.sdc + morph0.hp + 7;
  const dmg = await press('damage', `took ${bigHit}`, (p) => D.damageCascade(p, bigHit));
  r = await read();
  check('Damage in the Morphus goes through the events route, as a second-form change',
    dmg.res.status === 200 && !!dmg.changes.second_form && !dmg.changes.character, JSON.stringify(dmg.res.body));
  check('it runs the Morphus\'s S.D.C. to 0 and its hit points below zero (-7)',
    r.second_form.sdc_current === 0 && r.second_form.hp_current === -7
    && r.character.second_form.sdc_current === 0 && r.character.second_form.hp_current === -7,
    JSON.stringify({ sdc: r.second_form.sdc_current, hp: r.second_form.hp_current }));
  check('and only the Morphus: the Facade\'s pools did not move',
    r.character.sdc_current === facade0.sdc && r.character.hp_current === facade0.hp,
    JSON.stringify({ facade0, now: { sdc: r.character.sdc_current, hp: r.character.hp_current } }));
  check('the stored results survived the event write',
    r.character.second_form.results?.length === 2 && r.character.second_form.hp_rolls?.length === 2);

  const log = (await api('GET', `/characters/${sfId}/events?limit=5`)).body?.events || [];
  const last = log[log.length - 1];
  check('the log says which form took it', last?.kind === 'damage' && last.payload?.note === `took ${bigHit} (Morphus)`
    && last.payload?.form === 'Morphus', JSON.stringify(last?.payload));

  // Undo puts the Morphus back, and still not the Facade.
  const und = await api('POST', `/characters/${sfId}/events/undo`);
  r = await read();
  check('undo restores the Morphus\'s pools and reports them as the second form\'s',
    und.status === 200 && r.second_form.sdc_current === morph0.sdc && r.second_form.hp_current === morph0.hp
    && und.body?.restored?.second_form?.hp_current === morph0.hp && r.character.sdc_current === facade0.sdc,
    JSON.stringify(und.body));
  await press('damage', `took ${bigHit}`, (p) => D.damageCascade(p, bigHit));

  // A guarded replay onto a Morphus pool someone else moved is a conflict, on
  // the form's side, and applies nothing.
  const stale = await api('POST', `/characters/${sfId}/events`, { kind: 'damage', note: 'queued', guard: true,
    changes: { second_form: { hp_current: { from: 12, to: 2 } } } });
  r = await read();
  check('a queued Morphus change onto a moved pool is refused as a conflict on the form',
    stale.status === 409 && stale.body?.form_fields?.hp_current?.theirs === -7 && r.second_form.hp_current === -7,
    JSON.stringify(stale.body));
  const fresh = await api('POST', `/characters/${sfId}/events`, { kind: 'pool', note: 'queued', guard: true,
    changes: { second_form: { hp_current: { from: -7, to: -5 } } } });
  r = await read();
  check('and one whose pool did not move replays', fresh.status === 200 && r.second_form.hp_current === -5,
    JSON.stringify(fresh.body));

  // Rest, capped at the Morphus's OWN maximum and climbing back through zero.
  const rest = await press('pool', 'rested 8h', (p) => ({
    hp_current: p.hp_current + D.restGain(p.hp_current, p.hp_max, 20, 8),
    sdc_current: p.sdc_current + D.restGain(p.sdc_current, p.sdc_max, 5, 8),
  }));
  r = await read();
  check('rest in the Morphus recovers its hit points from below zero to its own maximum, and 40 S.D.C.',
    rest.res.status === 200 && r.second_form.hp_current === morph0.hpMax && r.second_form.sdc_current === 40,
    JSON.stringify({ hp: r.second_form.hp_current, max: morph0.hpMax, sdc: r.second_form.sdc_current }));
  check('and the Facade rested nothing', r.character.sdc_current === facade0.sdc && r.character.hp_current === facade0.hp);

  // The G.M. dashboard's roster carries the active form and its pools.
  const roster = (await api('GET', `/characters?campaign_id=${sfCampId}`)).body?.characters || [];
  const row = roster.find((x) => x.id === sfId);
  check('the campaign roster shows the Morphus active, with its own pools',
    row?.second_form?.active === 'second' && row.second_form.name === 'Morphus'
    && row.second_form.hp_current === morph0.hpMax && row.second_form.sdc_current === 40
    && row.sdc_current === facade0.sdc, JSON.stringify(row?.second_form));
  const plainRoster = (await api('GET', `/characters?campaign_id=${campaignId}`)).body?.characters || [];
  check('a one-body character\'s roster row is unchanged: no second_form',
    plainRoster.length > 0 && plainRoster.every((x) => !('second_form' in x)), JSON.stringify(plainRoster[0]).slice(0, 200));
  const refused = await api('POST', `/characters/${charId}/events`, { kind: 'damage', note: 'x',
    changes: { second_form: { sdc_current: { from: 5, to: 1 } } } });
  check('and the events route refuses a second-form change for a class with none', refused.status === 400,
    JSON.stringify(refused.body));

  // Back to the Facade: nothing moves on the switch, and damage lands there.
  await api('PATCH', `/characters/${sfId}`, { second_form: { active: 'first' } });
  r = await read();
  check('switching to the Facade moves no damage between the forms',
    r.second_form.active === 'first' && r.second_form.sdc_current === 40 && r.character.sdc_current === facade0.sdc);
  const facadeHit2 = await press('damage', 'took 5', (p) => D.damageCascade(p, 5));
  r = await read();
  check('and Damage in the Facade lands on the Facade, leaving the Morphus as it was',
    facadeHit2.res.status === 200 && !facadeHit2.changes.second_form
    && r.character.sdc_current === facade0.sdc - 5 && r.second_form.sdc_current === 40
    && r.second_form.hp_current === morph0.hpMax, JSON.stringify({ facade: r.character.sdc_current, morphus: r.second_form }));
  const facadeLog = (await api('GET', `/characters/${sfId}/events?limit=1`)).body?.events?.[0];
  check('and its log note names no form', facadeLog?.payload?.note === 'took 5' && facadeLog.payload.form === undefined,
    JSON.stringify(facadeLog?.payload));

  const cleanup = join(state, 'f74-cleanup.sql');
  writeFileSync(cleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'f74-probe';\n", 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the second-body fixture is removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── The Morphus generator, through create and back (survey D5, PR 3 of 4) ──
//
// The wizard's generator is js/morphus.js over the rows `catalogs/traits` serves.
// Here the same module builds a Morphus from those served rows - an Animal Form
// combination whose 1D6s send bonuses to one animal, a sub-choice, and
// Stigmata's Biomechanical route with its +1 - and the result goes through the
// create endpoint and back out of the sheet endpoint. smoke.mjs pins the rules;
// this proves the endpoint serves what the engine needs, create accepts what the
// engine sends (`omit` included), and the sheet folds it to the numbers the
// wizard's preview computes from the same inputs.
{
  const fixture = join(state, 'gen-fixture.sql');
  const md = '---\nid: gen-probe\nname: Generator Probe\nsystem: nightbane\nsource_book: Nightbane RPG p.87\n'
    + 'category: rcc\nhit_points_base: "P.E. + 1D6 per level"\nsdc_base: 30\nsecond_form:\n'
    + '  name: "Morphus"\n  first_name: "Facade"\n  bonuses:\n'
    + '    attributes: { PS: 10, PE: 10, Spd: 10, PP: 6 }\n    pools: { sdc: "2d6x10" }\n'
    + '  hit_points_base: "P.E. x2 + 2d6 per level"\n  horror_factor: 6\n  horror_factor_max: 18\n'
    + '  traits_from: morphus\n---\n\n## Lore\n\nA regression fixture for the generator.\n';
  writeFileSync(fixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + `VALUES ('gen-probe', 'Generator Probe', 'nightbane', 'published', '${md.replace(/'/g, "''")}', 'regression', datetime('now'));\n`, 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the generator fixture class is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  const traits = await api('GET', '/catalogs/traits?catalog=morphus');
  check('catalogs/traits serves every Morphus row, JSON decoded',
    // 173 core rows (zzzzzzzzzzzzz-nb-morphus-characteristics.sql), 18 from
    // Nightlands (~710-nightbane-nightlands-morphus.sql) and 280 from the Survival
    // Guide (42 in ~821-nightbane-survival-guide-morphus-aquatic.sql, 33 in
    // ~832-nightbane-survival-guide-morphus-artificial.sql, 72 in
    // ~841-nightbane-survival-guide-morphus-dinosaur.sql, 33 in
    // ~863-nightbane-survival-guide-morphus-infernal.sql, 39 in
    // ~881-nightbane-survival-guide-morphus-undead.sql, 25 in
    // ~894-nightbane-survival-guide-morphus-alien.sql, 36 in
    // ~897-nightbane-survival-guide-morphus-new-pair.sql).
    traits.status === 200 && traits.body.rows?.length === 471
    && Array.isArray(traits.body.rows.find((r) => r.key === 'Appearance: Bizarre')?.routes),
    JSON.stringify(traits.body).slice(0, 200));
  const traitsRes = await fetch(BASE + '/catalogs/traits?catalog=morphus');
  const etag = traitsRes.headers.get('etag');
  await traitsRes.arrayBuffer();
  const again = etag ? await fetch(BASE + '/catalogs/traits?catalog=morphus', { headers: { 'If-None-Match': etag } }) : null;
  check('and revalidates to a 304 on its ETag', !!etag && again?.status === 304, `etag ${etag}, status ${again?.status}`);
  const notTraits = await api('GET', '/catalogs/traits?catalog=spells');
  check('but serves no catalog a second form cannot draw on', notTraits.status === 400, JSON.stringify(notTraits.body));

  const { morphusTables, pickNext, decide, chooseSub, morphusResults, replayMorphus } = await import('../js/morphus.js');
  const { secondFormView, rollTraitResult } = await import('../js/second-form.js');
  const T = morphusTables(traits.body.rows || []);
  const atMax = (row) => {
    const real = Math.random;
    Math.random = () => 0.999999;
    try { return rollTraitResult(row); } finally { Math.random = real; }
  };
  const opts = { rollResult: atMax };
  let dec = [];
  for (const key of ['Appearance: Monstrous Lycanthrope', 'Animal Form: Combination of Two', 'Animal Form: Canine',
    'Canine: Were-Canine', 'Animal Form: Arachnid']) dec = pickNext(T, dec, key, opts);
  // Eight bonuses between the two, sorted: PE PP PS Spd attacks initiative perception sdc.
  const d6 = [1, 6, 1, 6, 6, 1, 6, 1].map((v) => (v - 0.5) / 6);
  dec = decide(T, dec, { key: 'Arachnid: Were-Arachnid', how: 'pick' }, { ...opts, rng: () => d6.shift() });
  dec = chooseSub(T, dec, dec.length - 1, 'scorpion');
  for (const key of ['Stigmata: Biomechanical', 'Biomechanical: Armorgraft', 'Nightbane Characteristics: Alien Creature',
    'Alien Shape: Thorns']) dec = pickNext(T, dec, key, opts);
  const results = morphusResults(T, dec);
  check('the engine builds a finished Morphus from the served rows, with an animal\'s bonuses omitted',
    replayMorphus(T, dec).done && results.length === 10 && results.some((r) => Array.isArray(r.omit) && r.omit.length),
    JSON.stringify(replayMorphus(T, dec).problems));

  const genCamp = await api('POST', '/campaigns', { name: 'Regression Generator', system: 'nightbane' });
  const genCampId = genCamp.body.id ?? genCamp.body.campaign?.id;
  const second_form = { active: 'first', form_rolls: { pools: { sdc: 70 } }, hp_rolls: [7], results,
    sdc_current: null, hp_current: null };
  const made = await api('POST', '/characters', {
    campaign_id: genCampId, name: 'Generated', class_id: 'gen-probe', attributes: attrs,
    skills: [], abilities: [], powers: [], pools: { hp: 20, sdc: 30 }, second_form,
  });
  check('a character holding the generated Morphus is created', made.status === 201, JSON.stringify(made.body).slice(0, 300));
  const read = await api('GET', `/characters/${made.body.id}`);
  const stored = read.body?.character?.second_form;
  check('and stores the results exactly as sent, `omit` and sub-choice included',
    JSON.stringify(stored?.results) === JSON.stringify(results) && JSON.stringify(stored?.form_rolls) === '{"pools":{"sdc":70}}',
    JSON.stringify(stored).slice(0, 300));
  const view = read.body?.second_form;
  // The preview's own call, on the class and character the sheet endpoint returned.
  const local = secondFormView({ cls: read.body?.class, character: read.body?.character, rows: T.byKey });
  check('the sheet endpoint folds it to the numbers the wizard previews',
    !!view && view.horror_factor === local.horror_factor && view.sdc_max === local.sdc_max && view.hp_max === local.hp_max
    && JSON.stringify(view.attributes) === JSON.stringify(local.attributes) && view.unrolled.length === 0,
    JSON.stringify({ sheet: [view?.horror_factor, view?.sdc_max, view?.hp_max], wizard: [local.horror_factor, local.sdc_max, local.hp_max] }));
  // P.S. 16 + form 10 + ONE animal's bonus: die 1 on P.S. names the Were-Canine's +4, not +4 + +2.
  // Horror Factor 6 + Were-Canine 5 + Were-Arachnid 6 + Stigmata route 1 + Armorgraft 2 + Thorns 4 = 24, capped 18.
  check('one animal\'s bonus per attribute, and the Horror Factor capped at the form\'s 18',
    view?.attributes?.PS === 30 && view?.horror_factor === 18 && view.horror_factor_parts.added === 18,
    JSON.stringify({ attrs: view?.attributes, hf: view?.horror_factor_parts }));
  check('every result resolves against the catalog, the route rows among them',
    view?.results?.length === 10 && view.results.every((r) => r.found)
    && view.results.some((r) => r.key === 'Stigmata: Biomechanical' && r.table === 'Stigmata'));

  const cleanup = join(state, 'gen-cleanup.sql');
  writeFileSync(cleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'gen-probe';\n", 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the generator fixture is removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── A spell burns P.P.E. out of the caster's base (BOOK-INGEST-AUDIT F101, 3 of 3) ──
//
// Seven catalog spells carry `ppe_permanent` (migration 067): one inserted with
// it (Castle of Oblivion, `~819`) and six filled by a data
// script that must sort AFTER the scripts inserting those spells - so the first
// question is whether a database built from nothing has all seven. Then the real
// burn route, on a fixture class that grants three spells outright: two that
// burn and one that does not. Removed again at the end.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((x) => x.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    return [];
  };
  const burners = q("SELECT name, ppe_permanent FROM spells WHERE ppe_permanent IS NOT NULL ORDER BY name");
  check('a database built from nothing carries all seven permanent burns',
    JSON.stringify(burners.map((r) => [r.name, r.ppe_permanent])) === JSON.stringify([
      ['Bone: Return from the Grave', '3'], ['Close Rift', '2'], ['Enchant Weapon (Minor)', '2D4'],
      ['Ley Line Restoration', '6D6'], ['Ley Line Resurrection', '2D6'],
      ['Mirror: Castle of Oblivion', '15'], ['Nature: Sacred Oath', '2D6']]),
    JSON.stringify(burners));

  const fixture = join(state, 'f101-burner.sql');
  writeFileSync(fixture,
    "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) VALUES ('f101-burner', 'F101 Burner', 'rifts', 'published', '---\nid: f101-burner\nname: F101 Burner\nsystem: rifts\nsource_book: Rifts Book of Magic p.150\ncategory: occ\nhit_points_base: \"P.E. + 1D6 per level\"\nsdc_base: \"3D6\"\nmagic:\n  spells: [\"Close Rift\", \"Ley Line Resurrection\", \"Globe of Daylight\"]\n---\n\n## Lore\n\nA regression fixture.\n', 'regression', datetime('now'));\n",
    'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the spell burn fixture is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  const mage = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'Rift Closer', class_id: 'f101-burner',
    attributes: attrs, skills: [], abilities: [],
    powers: [{ type: 'spell', name: 'Close Rift', level: 14, cost: 200 },
             { type: 'spell', name: 'Ley Line Resurrection', level: 15, cost: 2000 },
             { type: 'spell', name: 'Globe of Daylight', level: 1, cost: 2 }],
    pools: { hp: 20, sdc: 20, ppe: 10 },
  });
  check('a character holding burning spells is created', mage.status === 201, JSON.stringify(mage.body).slice(0, 300));
  const mageId = mage.body.id;
  const burn = (name) => api('POST', `/characters/${mageId}/ppe-burn`, { name });
  const read = async () => (await api('GET', `/characters/${mageId}`)).body.character || {};

  const rift = await burn('Close Rift');
  check('Close Rift burns its 2 out of the base', rift.status === 200 && rift.body.rolled === 2 && rift.body.burned === 2,
    JSON.stringify(rift.body));
  const afterRift = await read();
  check('which lands in ppe_base_spent, with current clamped to the 8 still fillable',
    afterRift.ppe_base_spent === 2 && afterRift.ppe_max === 10 && afterRift.ppe_current === 8,
    JSON.stringify({ spent: afterRift.ppe_base_spent, max: afterRift.ppe_max, current: afterRift.ppe_current }));

  const res = await burn('Ley Line Resurrection');
  check('a dice burn rolls inside its dice and never burns more than the base has left',
    res.status === 200 && res.body.rolled >= 2 && res.body.rolled <= 12
    && res.body.burned === Math.min(res.body.rolled, 8),
    JSON.stringify(res.body));
  const afterRes = await read();
  check('and the base agrees with what the route reported',
    afterRes.ppe_base_spent === 2 + res.body.burned
    && afterRes.ppe_current === Math.min(8, 10 - afterRes.ppe_base_spent),
    JSON.stringify({ spent: afterRes.ppe_base_spent, current: afterRes.ppe_current, burned: res.body.burned }));

  check('a held spell that burns nothing is refused', (await burn('Globe of Daylight')).status === 400);
  check('and a spell the character does not hold is refused', (await burn('Ley Line Restoration')).status === 400);

  const cleanup = join(state, 'f101-burner-cleanup.sql');
  writeFileSync(cleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'f101-burner';\n", 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the spell burn fixture is removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}


// The same fighting style, read at a level the character actually reached.
// Creation is always level 1 (by design), so this drives the real xp and
// level-confirm path - which is also the path that would break if compose
// stopped passing the level through.
if (globalThis.__h2hId) {
  const id = globalThis.__h2hId;
  const gain = await api('POST', `/characters/${id}/xp`, { total: 100000 });
  const target = gain.body?.proposal?.to_level ?? null;
  if (target && target >= 4) {
    await api('POST', `/characters/${id}/level-confirm`, { to_level: target, picks: [] });
    const after = await api('GET', `/characters/${id}`);
    const b = after.body.class?.bonuses?.combat || {};
    // The Expert gains its second attack at level 4 and +2 strike at 3, so any
    // level past 4 must show more than the level 1 grant did.
    check('a levelled Expert has accumulated more of the table',
      after.body.character.level === target && (b.attacks ?? 0) >= 1 && (b.strike ?? 0) >= 2,
      'level ' + after.body.character?.level + ' ' + JSON.stringify(b));
    check('and has more moves to read than at level 1',
      (after.body.skill_level_notes || []).length > globalThis.__h2hNotes1,
      (after.body.skill_level_notes || []).length + ' vs ' + globalThis.__h2hNotes1);

    // ONE STYLE (js/hand-to-hand.js). The picks that level-up banked are spent
    // on a second Hand to Hand, which is exactly how a live Juicer came to hold
    // Expert and Commando side by side with both schedules summed. The pick
    // must REPLACE the Expert, and say that it did.
    const bank = await api('GET', `/characters/${id}`);
    if ((bank.body.pending_picks_total || 0) > 0) {
      if (bank.body.pending_picks_total >= 2) {
        const both = await api('POST', `/characters/${id}/picks`, { picks: [
          { name: 'Hand to Hand: Martial Arts', override: true },
          { name: 'Hand to Hand: Commando', override: true },
        ] });
        check('two Hand to Hand styles in one request are refused', both.status === 422,
          both.status + ' ' + JSON.stringify(both.body).slice(0, 200));
      }
      const swap = await api('POST', `/characters/${id}/picks`,
        { picks: [{ name: 'Hand to Hand: Martial Arts', override: true }] });
      check('a Hand to Hand pick is accepted while another style is held', swap.status === 200,
        swap.status + ' ' + JSON.stringify(swap.body).slice(0, 300));
      check('and the response names what it replaced',
        (swap.body.replaced || []).some((r) => r.name === 'Hand to Hand: Expert'
          && r.by === 'Hand to Hand: Martial Arts'), JSON.stringify(swap.body.replaced));
      const swapped = await api('GET', `/characters/${id}`);
      const styles = (swapped.body.character.skills || [])
        .filter((s) => /^hand to hand/i.test(s.name)).map((s) => s.name);
      check('leaving the character exactly one style, the one picked',
        styles.length === 1 && styles[0] === 'Hand to Hand: Martial Arts', JSON.stringify(styles));
    } else {
      check('the levelled Hand to Hand character banked a pick to spend', false,
        'no pending picks - this class grants none, so the replacement is unproven here');
    }
  } else {
    check('the Hand to Hand character can be levelled', false, JSON.stringify(gain.body).slice(0, 200));
  }
}

// ── the price of a Hand to Hand style ───────────────────────────────────────
// `skills.hand_to_hand` is the class's price list (js/hand-to-hand.js), loaded
// into 199 classes by zzzzzzzzzzzzzz-hand-to-hand-prices.sql. Three things can
// rot, and each fails silently: a fighting style imported under a name the
// one-style rule does not recognise STACKS; a class imported with its price in
// a note and no block charges ONE pick whatever it prints; and an endpoint that
// stops passing the class to resolvePicks charges one pick for everything.
{
  const { isHandToHand, handToHandCost } = await import('../js/hand-to-hand.js');

  // What makes a row a fighting style is that it STATES the attacks the
  // character starts with. The rule recognises a style by name, so the two
  // have to agree - in the catalog as built, not in one data script.
  const stating = (catalogs.body.skills || []).filter((s) =>
    /attacks_base/.test(JSON.stringify([s.bonuses ?? null, s.level_bonuses ?? null])));
  check('the catalog holds fighting styles to look at', stating.length >= 5, stating.length);
  const misnamed = stating.filter((s) => !isHandToHand(s.name)).map((s) => s.name);
  check('every skill that states attacks_base is named Hand to Hand: <style>',
    misnamed.length === 0,
    `${misnamed.join(', ')} - the one-style rule matches by name, so a style under another `
      + 'spelling is held ALONGSIDE the class\'s own and both schedules are summed');

  // A class whose Hand to Hand entry prints a price carries the block. Read off
  // the NOTE, which is where an import puts the sentence.
  const PRICE = /\b(cost of|costs?|for) (the cost of )?(no|one|two|three|four)\b|at no cost/i;
  const live = (await api('GET', '/classes')).body.classes || [];
  const printing = live.filter((c) => (c.skills?.occ_skills || [])
    .some((e) => isHandToHand(e?.name) && PRICE.test(String(e?.note || ''))));
  check('the sweep found classes that print a price', printing.length > 100, printing.length);
  const unpriced = printing.filter((c) => !c.skills?.hand_to_hand).map((c) => c.id);
  check('every class that prints a Hand to Hand price carries skills.hand_to_hand',
    unpriced.length === 0,
    `${unpriced.join(', ')} - add the block, or the app charges one pick whatever the book says`);

  // And the price is CHARGED, on the real route. The Ley Line Walker is granted
  // Basic and sells Expert for one pick and Martial Arts for two.
  const llw = live.find((c) => c.id === 'ley-line-walker');
  check('the Ley Line Walker prices Martial Arts at two picks and does not sell Commando',
    handToHandCost(llw, 'Hand to Hand: Martial Arts') === 2
    && handToHandCost(llw, 'Hand to Hand: Commando') === null,
    JSON.stringify(llw?.skills?.hand_to_hand));
  const walker = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'Priced Fighter', class_id: 'ley-line-walker', level: 1,
    attributes: attrs, skills: [{ name: 'Hand to Hand: Basic', pct: 0, per_level: 0, type: 'occ' }],
    abilities: [],
  });
  if (walker.status === 200 || walker.status === 201) {
    const id = walker.body.id;
    const gain = await api('POST', `/characters/${id}/xp`, { total: 100000 });
    const target = gain.body?.proposal?.to_level ?? null;
    if (target) await api('POST', `/characters/${id}/level-confirm`, { to_level: target, picks: [] });
    const bank = await api('GET', `/characters/${id}`);
    const total = bank.body.pending_picks_total || 0;
    if (total >= 2) {
      const barred = await api('POST', `/characters/${id}/picks`, { picks: [{ name: 'Hand to Hand: Commando' }] });
      check('a style the class does not offer is refused', barred.status === 422
        && /not a Hand to Hand style this class offers/.test(JSON.stringify(barred.body)),
        barred.status + ' ' + JSON.stringify(barred.body).slice(0, 200));
      const bought = await api('POST', `/characters/${id}/picks`, { picks: [{ name: 'Hand to Hand: Martial Arts' }] });
      check('a two-pick style is accepted', bought.status === 200,
        bought.status + ' ' + JSON.stringify(bought.body).slice(0, 300));
      check('and spends TWO of the banked picks, not one', bought.body.remaining === total - 2,
        `banked ${total}, remaining ${bought.body.remaining}`);
      check('replacing the Basic the class granted',
        (bought.body.replaced || []).some((r) => r.name === 'Hand to Hand: Basic'), JSON.stringify(bought.body.replaced));
    } else {
      check('the priced character banked two picks to spend', false, `banked ${total}`);
    }
  } else {
    check('a Ley Line Walker can be created', false, JSON.stringify(walker.body).slice(0, 300));
  }
}


// ── play mode ───────────────────────────────────────────────────────────────
const before = await api('GET', `/characters/${charId}`);
const hpBefore = before.body.character.hp_current;
const ev = await api('POST', `/characters/${charId}/events`, {
  kind: 'damage', note: 'regression hit',
  changes: { character: { hp_current: { from: hpBefore, to: hpBefore - 5 } } },
});
check('a play event applies and records in one call', ev.status === 200 || ev.status === 201, ev.body);
const afterHit = await api('GET', `/characters/${charId}`);
check('the pool actually moved', afterHit.body.character.hp_current === hpBefore - 5,
  'hp is ' + afterHit.body.character.hp_current + ', expected ' + (hpBefore - 5));

const undone = await api('POST', `/characters/${charId}/events/undo`);
check('the latest event can be undone', undone.status === 200, undone.body);
const restored = await api('GET', `/characters/${charId}`);
check('and the pool is restored', restored.body.character.hp_current === hpBefore,
  'hp is ' + restored.body.character.hp_current + ', expected ' + hpBefore);

// UI-AUDIT F40: a hit that lands on armour, through the same route, and back.
// The armour starts BLANK - undamaged, full - which is the case undo has to
// restore exactly rather than as the number the hit started from.
const armorSet = await api('PATCH', `/characters/${charId}`, {
  armor: [{ name: 'Regression Plate', ar: '', mdc_current: '', mdc_max: '50', weight: '', cost: '', prowl: '' }],
});
check('armour can be set for the hit test', armorSet.status === 200, armorSet.body);
const armorHit = await api('POST', `/characters/${charId}/events`, {
  kind: 'damage', note: 'regression armour hit',
  changes: { armor: { index: 0, mdc_current: { from: 50, to: 30, raw_from: '' } } },
});
check('a hit can land on armour through the events route', armorHit.status === 200, armorHit.body);
const afterArmor = await api('GET', `/characters/${charId}`);
check('and the armour took it', afterArmor.body.character.armor?.[0]?.mdc_current === '30',
  JSON.stringify(afterArmor.body.character.armor));
const armorUndo = await api('POST', `/characters/${charId}/events/undo`);
check('and undo reports what it put back',
  armorUndo.status === 200 && armorUndo.body.restored?.armor?.mdc_current === '', armorUndo.body);
const afterArmorUndo = await api('GET', `/characters/${charId}`);
check('which is exactly what was there - blank, not the 50 the hit started from',
  afterArmorUndo.body.character.armor?.[0]?.mdc_current === '',
  JSON.stringify(afterArmorUndo.body.character.armor));
const noArmor = await api('POST', `/characters/${charId}/events`, {
  kind: 'damage', changes: { armor: { index: 7, mdc_current: { from: 1, to: 0 } } },
});
check('a hit on armour the character does not have is refused', noArmor.status === 404, noArmor.status);

// ...and one that lands on a vessel location. A vessel arrives undamaged - no
// key for the location at all - and undo has to leave it that way, not write
// the maximum back in. The codex nests each vessel's locations; the first with
// a printed maximum is the target.
{
  const codexVessels = await api('GET', '/codex?section=vehicles');
  const targetVessel = (codexVessels.body.vehicles || [])
    .find((v) => (v.locations || []).some((l) => l.mdc != null));
  if (targetVessel) {
    const loc = targetVessel.locations.find((l) => l.mdc != null);
    const added = await api('POST', `/characters/${charId}/vehicles`, { slug: targetVessel.slug });
    check('a vessel can be added for the hit test', added.status === 201, added.body);
    const vid = added.body.vehicle?.id;
    const vHit = await api('POST', `/characters/${charId}/events`, {
      kind: 'damage', note: 'regression vessel hit',
      changes: { vehicle: { id: vid, location: loc.location, mdc: { from: loc.mdc, to: loc.mdc - 10, absent: true } } },
    });
    check('a hit can land on a vessel location', vHit.status === 200, vHit.body);
    const vAfter = (await api('GET', `/characters/${charId}`)).body.vehicles?.find((v) => v.id === vid);
    check('and the location took it', vAfter?.mdc_current?.[loc.location] === loc.mdc - 10,
      JSON.stringify(vAfter?.mdc_current));
    const vUndo = await api('POST', `/characters/${charId}/events/undo`);
    const vBack = (await api('GET', `/characters/${charId}`)).body.vehicles?.find((v) => v.id === vid);
    check('and undo leaves the location untouched again, not written back at its maximum',
      vUndo.status === 200 && !Object.prototype.hasOwnProperty.call(vBack?.mdc_current || {}, loc.location),
      JSON.stringify(vBack?.mdc_current));
    const badLoc = await api('POST', `/characters/${charId}/events`, {
      kind: 'damage', changes: { vehicle: { id: vid, location: 'No Such Part', mdc: { from: 1, to: 0 } } },
    });
    check('a hit on a location the vessel does not have is refused', badLoc.status === 400, badLoc.status);
  } else {
    check('the scratch catalog has a vessel with a numbered location to hit', false,
      'no vessel with a numeric location maximum');
  }
}

// UI-AUDIT F48: the codex reads skills and classes as well. Classes travel as a
// SUMMARY - the check that no row carries its markdown is the one that keeps
// ~750KB of class text out of a page meant for reading.
{
  const cxIndex = await api('GET', '/codex?section=index');
  check('the codex counts skills and classes',
    typeof cxIndex.body.counts?.skills === 'number' && typeof cxIndex.body.counts?.classes === 'number',
    cxIndex.body.counts);
  const cxSkills = await api('GET', '/codex?section=skills');
  check('the codex serves every skill it counts',
    cxSkills.status === 200 && cxSkills.body.skills?.length === cxIndex.body.counts?.skills,
    `${cxSkills.body.skills?.length} vs ${cxIndex.body.counts?.skills}`);
  const cxClasses = await api('GET', '/codex?section=classes');
  const first = cxClasses.body.classes?.[0] || {};
  check('and every published class it counts',
    cxClasses.status === 200 && cxClasses.body.classes?.length === cxIndex.body.counts?.classes,
    `${cxClasses.body.classes?.length} vs ${cxIndex.body.counts?.classes}`);
  check('as a summary - a name and a type on every row, and no markdown',
    (cxClasses.body.classes || []).every((c) => c.name && c.category) && !('markdown' in first),
    JSON.stringify(first).slice(0, 200));
}

// docs/plans/22: the codex reads Nightbane Talents. The count is held against
// `catalogs` as well as against the index, because those are the two readers of
// one table and a codex missing a Talent the picker offers is the failure worth
// catching. BOTH costs are asserted on every row: a Talent stored with one
// number is the defect migration 063 exists to prevent, and a projection that
// dropped `acquire_ppe` would put it straight back.
{
  const cxIndex = await api('GET', '/codex?section=index');
  const cxTalents = await api('GET', '/codex?section=talents');
  const rows = cxTalents.body.talents || [];
  check('the codex counts Talents, and the scratch catalog has some',
    typeof cxIndex.body.counts?.talents === 'number' && cxIndex.body.counts.talents > 0,
    cxIndex.body.counts);
  check('the codex serves every Talent it counts',
    cxTalents.status === 200 && rows.length === cxIndex.body.counts?.talents,
    `${rows.length} vs ${cxIndex.body.counts?.talents}`);
  check('and exactly the Talents the picker is sent',
    JSON.stringify(rows.map((t) => t.name).sort())
      === JSON.stringify((catalogs.body.talents || []).map((t) => t.name).sort()),
    `${rows.length} in the codex vs ${(catalogs.body.talents || []).length} in /catalogs`);
  check('each with BOTH of its costs and its text',
    rows.every((t) => Number.isInteger(t.acquire_ppe) && Number.isInteger(t.ppe)
      && t.description && String(t.description).trim()),
    JSON.stringify(rows.find((t) => !Number.isInteger(t.acquire_ppe) || !t.description) || {}).slice(0, 200));
  const asPlayer = await apiAs('stranger@example.com', 'GET', '/codex?section=talents');
  check('and a player who is no admin can read them', asPlayer.status === 200, asPlayer.status);
}

// docs/plans/22 D1: super abilities are the one section that is LIST-THEN-DETAIL,
// because with their text they are 323 KB gzipped. The check that matters most
// is the absence one - a `description` key on any list row means the whole
// catalog's text is travelling on tab open again, and nothing else would notice:
// the page would simply work, slowly, on a phone.
{
  const cxIndex = await api('GET', '/codex?section=index');
  const cxSupers = await api('GET', '/codex?section=super-abilities');
  const rows = cxSupers.body['super-abilities'] || [];
  check('the codex counts super abilities, and the scratch catalog has some',
    typeof cxIndex.body.counts?.['super-abilities'] === 'number' && cxIndex.body.counts['super-abilities'] > 0,
    cxIndex.body.counts);
  check('the codex lists every super ability it counts',
    cxSupers.status === 200 && rows.length === cxIndex.body.counts?.['super-abilities'],
    `${rows.length} vs ${cxIndex.body.counts?.['super-abilities']}`);
  check('and exactly the ones the picker is sent',
    JSON.stringify(rows.map((p) => p.name).sort())
      === JSON.stringify((catalogs.body.superAbilities || []).map((p) => p.name).sort()),
    `${rows.length} in the codex vs ${(catalogs.body.superAbilities || []).length} in /catalogs`);
  check('WITHOUT their descriptions - no list row carries one',
    rows.length > 0 && rows.every((p) => !('description' in p)),
    JSON.stringify(rows.find((p) => 'description' in p) || {}).slice(0, 120));
  check('but each says whether it has text',
    rows.every((p) => p.has_text === 0 || p.has_text === 1), JSON.stringify(rows[0] || {}).slice(0, 200));

  // A name with a colon AND one with an ampersand: the first is a third of the
  // catalog's shape (`Family: Name`), the second is the one that breaks a query
  // string built without encodeURIComponent.
  for (const probe of [rows.find((p) => p.has_text && p.name.includes(':')),
                       rows.find((p) => p.has_text && p.name.includes('&'))]) {
    if (!probe) { check('the scratch catalog has a super ability named with a colon and one with an ampersand', false); continue; }
    const one = await api('GET', '/codex?section=super-ability&name=' + encodeURIComponent(probe.name));
    check(`one entry's text is served by name - ${probe.name}`,
      one.status === 200 && one.body['super-ability']?.name === probe.name
        && String(one.body['super-ability']?.description || '').trim().length > 0,
      JSON.stringify(one.body).slice(0, 160));
  }

  const noName = await api('GET', '/codex?section=super-ability');
  check('a text request with no name is a 400', noName.status === 400, noName.status);
  const unknown = await api('GET', '/codex?section=super-ability&name=' + encodeURIComponent('No Such Power'));
  check('and an unknown name is a 404, not an empty 200', unknown.status === 404, unknown.status);

  const first = rows.find((p) => p.has_text);
  const path = `${BASE}/codex?section=super-ability&name=` + encodeURIComponent(first?.name || '');
  const hit = await fetch(path);
  const tag = hit.headers.get('etag');
  check('an entry sends a validator', !!tag, 'no ETag header');
  const again = await fetch(path, { headers: { 'If-None-Match': tag || '' } });
  check('and revalidates to a 304', again.status === 304, again.status);

  const asPlayer = await apiAs('stranger@example.com', 'GET',
    '/codex?section=super-ability&name=' + encodeURIComponent(first?.name || ''));
  check('and a player who is no admin can read one', asPlayer.status === 200, asPlayer.status);
}

// What that entry SAYS. The codex is the first reader to show a whole super
// ability description, and on its first day it showed 198 of the 364 carrying
// OCR damage: a page number or the next entry's heading on the end, a picture
// read as text, the Revised core's bullets read as "@". Every row passed the
// import's own assertions, which counted rows and never read one to its end.
// fix-super-ability-ocr-text.sql repaired them; this holds the next import to
// the same shapes. The same sweep over spells, psionic powers and talents is
// the loop at the end of this block.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
      '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((b) => b.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    throw new Error(cleanErr(r.stderr || out));
  };

  let rows = [];
  let err = '';
  try { rows = q('SELECT * FROM super_abilities'); }
  catch (e) { err = e.message; }
  check('super ability descriptions are readable for the OCR sweep', rows.length > 0, err || 'no rows');

  const names = (bad) => bad.map((r) => r.name).join(', ');
  const pageEnd = rows.filter((r) => / \d{1,3}$/.test(r.description || ''));
  check('no super ability description ends in a printed page number', pageEnd.length === 0, names(pageEnd));
  const headingEnd = rows.filter((r) =>
    /(Alter Physical Structure:|Energy Expulsion:| Impervious to| Immune to| Charge Object with)$/.test(r.description || ''));
  check('or in the heading of the entry after it', headingEnd.length === 0, names(headingEnd));
  const junk = rows.filter((r) => /[@{}~|\\<>]/.test(r.description || ''));
  check('and none carries a bullet read as "@" or scan junk', junk.length === 0, names(junk));

  // The digit cipher every text-layer cache carries: 1D6x10 set as "!D6xlO",
  // 40ft as "4O0ft". Read across EVERY text column, because the import files
  // dice into `damage` as often as into the description. Case-sensitive on
  // purpose - the note on the cipher says LIKE over-reports it.
  const CIPHER = /!D\d|\dD\dx[lO!][O0-9]|\d[OQ]\d/;
  const inCipher = (r) => Object.values(r).some((v) => typeof v === 'string' && CIPHER.test(v));
  const saCipher = rows.filter(inCipher);
  check('and no super ability carries a number in the digit cipher', saCipher.length === 0, names(saCipher));

  // The same sweep, run over three more catalogs on 2026-09-18, found 46 spells,
  // 1 psionic power and 2 more super abilities: Mystic Russia's "Level Two"
  // headings read onto the last spell of each level, a psionic power ending in
  // the next section's heading, page numbers, the cipher.
  // zzzzzzzzzzzzzz-fix-spell-psionic-ocr-text.sql repaired them. Skills are not
  // read here: their notes are written by hand, not scanned. ONE ending that
  // looks like a page number is printed that way - the last cell of Crawling
  // Bones' table - and is named rather than tolerated.
  const PRINTED_NUMBER_END = new Set(['Bone: Crawling Bones']);
  const NEXT_SECTION = / Level (One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Eleven|Twelve|Thirteen|Fourteen|Fifteen)$| (Sensitive|Physical|Healing|Super) Psionics$/;
  for (const [table, label] of [['spells', 'spell'], ['psionic_powers', 'psionic power'], ['talents', 'talent']]) {
    let trows = [];
    let terr = '';
    try { trows = q(`SELECT * FROM ${table}`); }
    catch (e) { terr = e.message; }
    check(`${label} descriptions are readable for the OCR sweep`, trows.length > 0, terr || 'no rows');
    const tPage = trows.filter((r) => / \d{1,3}$/.test(r.description || '') && !PRINTED_NUMBER_END.has(r.name));
    check(`no ${label} description ends in a printed page number`, tPage.length === 0, names(tPage));
    const tNext = trows.filter((r) => NEXT_SECTION.test(r.description || ''));
    check(`or in the heading of the ${label} section after it`, tNext.length === 0, names(tNext));
    const tJunk = trows.filter((r) => /[@{}~|\\<>]/.test(r.description || ''));
    check(`and no ${label} description carries scan junk`, tJunk.length === 0, names(tJunk));
    const tCipher = trows.filter(inCipher);
    check(`and no ${label} carries a number in the digit cipher`, tCipher.length === 0, names(tCipher));
  }
}

// A psionic power's GAME TAG, on a database built from nothing. Two untag
// scripts end in an UPDATE that names no row - `SET system = NULL WHERE system
// IS NOT NULL` - so on a rebuild they also cleared 29 tags that imports sorting
// before them had set on purpose: Heroes Unlimited's and Nightbane's powers
// belong to their game, and the Phase powers are tagged rifts. Production ran
// the files in the order written and kept all 32; a rebuild kept 3, and only
// repo-vs-live noticed. zzzzzzzzzzzzzzz-retag-game-psionics.sql restores them.
// This holds the next import from those books to the same rule, and the untag
// decision to everything else.
//
// Psyscape and Africa joined the list on 2026-09-27 (BOOK-INGEST-AUDIT F105).
// Their add scripts tag `rifts` on purpose for categories only a class naming
// them reaches - the Phase precedent - and the same untags cleared them on a
// rebuild. This check could not see it, because it was written before those
// imports and the rebuild agreed with it. ~042-f105-sync-repo-to-production.sql
// restores production's tags. Keyed on the CATEGORY as well as the book: five
// Psyscape rows in `Special` are untagged in production, and stay so.
//
// Rifts China 2 joined on 2026-10-02: its 29 Chi-Gung powers are `Special`,
// reached only by the Chi-Gung Seng Ren naming them - Africa's case exactly -
// and ~070-china-2-chi-gung-systems.sql restores the tag the untags clear.
//
// The Phase World Sourcebook joined on 2026-12-22: its 16 Oni Ninja Techniques
// are `Special`, reached only by the Oni Ninja naming them, and
// ~760-sync-repo-to-production-2026-12-22.sql restores the tag the untags clear.
//
// Aliens Unlimited joined on 2026-12-19: a Heroes Unlimited book, so its two
// powers (~653-aliens-unlimited-psionics-skills.sql) carry heroes-unlimited,
// and that file sorts after both untags, so a rebuild keeps the tag.
//
// Beyond the Supernatural (1st edition) joined on 2026-12-23: a game of its
// own, so its Suggestion (Hypnosis) (~805-beyond-the-supernatural-suggestion.sql)
// carries beyond-the-supernatural, and that file sorts after both untags too.
//
// A book this list does not name is expected to hold NULL, which is also what a
// wiped tag leaves, so a NEW book's wipe passes here. checks/undone-tags.mjs in
// smoke catches that one: it reads the tag each script sets, not this list.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
      '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((b) => b.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    throw new Error(cleanErr(r.stderr || out));
  };

  let rows = [];
  let err = '';
  try { rows = q('SELECT name, system, source_book, category FROM psionic_powers'); }
  catch (e) { err = e.message; }
  check('psionic powers are readable for the game-tag check', rows.length > 0, err || 'no rows');

  const gameOf = (book, category) => (/^(Powers Unlimited |Revised Heroes Unlimited|Aliens Unlimited )/.test(book || '') ? 'heroes-unlimited'
    : /^Beyond the Supernatural \(1st edition\)/.test(book || '') ? 'beyond-the-supernatural'
    : /^Nightbane RPG/.test(book || '') ? 'nightbane'
      : /^Rifts Dimension Book 2: Phase World/.test(book || '') ? 'rifts'
        : /^Rifts World Book 12: Psyscape/.test(book || '') && ['Mind Bleeder', 'Super'].includes(category) ? 'rifts'
          : /^Rifts World Book 4: Africa/.test(book || '') && category === 'Special' ? 'rifts'
            : /^Rifts World Book 25: China 2/.test(book || '') && category === 'Special' ? 'rifts'
              : /^Rifts Dimension Book 3: Phase World Sourcebook/.test(book || '') && category === 'Special' ? 'rifts' : null);
  const wrong = rows.filter((r) => (r.system ?? null) !== gameOf(r.source_book, r.category));
  check('every psionic power from a single-game book carries that game, and every other one none',
    wrong.length === 0, wrong.map((r) => `${r.name}: ${r.system ?? 'NULL'}`).join(', '));
}

const events = await api('GET', `/characters/${charId}/events`);
check('the event log still holds the undone event',
  events.status === 200 && events.body.events.some((e) => e.undone_at), events.body.events?.length);

// THE TABLE (apps/table/): a roll the player sends To the GM is private in the
// session log too. Its owner and the G.M. read it; to anyone else it is not in
// the log at all - filtered in the SQL, so a page of events is still a page.
// Only a literal `true` on a roll marks one.
const privRoll = await api('POST', `/characters/${charId}/events`, { kind: 'roll', note: 'Perception: d20 12 = 12 (table-private)', private: true });
const notPriv = await api('POST', `/characters/${charId}/events`, { kind: 'roll', note: 'Climb: d20 9 = 9 (table-loose)', private: 'yes' });
check('a roll can be logged as private', privRoll.status === 200 && notPriv.status === 200, [privRoll.body, notPriv.body]);
const ownerLog = (await api('GET', `/characters/${charId}/events`)).body.events || [];
const strangerLog = (await apiAs('nobody-table@example.com', 'GET', `/characters/${charId}/events`)).body.events;
const noteOf = (e) => e.payload?.note || '';
check('the owner reads their private roll, marked private',
  ownerLog.some((e) => noteOf(e).includes('(table-private)') && e.payload.private === true));
check('someone else reads the log without it',
  Array.isArray(strangerLog) && strangerLog.length > 0 && !strangerLog.some((e) => noteOf(e).includes('(table-private)')),
  strangerLog?.map(noteOf));
check('and a private flag that is not true marks nothing',
  ownerLog.some((e) => noteOf(e).includes('(table-loose)') && e.payload.private === undefined)
    && strangerLog?.some((e) => noteOf(e).includes('(table-loose)')));

// A LIMIT IS A CAP. `?limit=-1` reached SQLite as LIMIT -1, which is no limit
// at all, so the play log and the campaign ledger returned every row they had.
// Anything that is not a whole number above zero now reads as the default of
// 100. Each list is seeded past its own maximum first: with fewer rows than the
// cap, a list with no cap at all would pass.
{
  const seed = async (n, post) => {
    const bad = [];
    for (let i = 0; i < n; i += 20) {
      const made = await Promise.all(Array.from({ length: Math.min(20, n - i) }, (_, k) => post(i + k)));
      bad.push(...made.filter((r) => r.status !== 200 && r.status !== 201));
    }
    return bad;
  };
  for (const { what, path, key, max, post } of [
    { what: 'the play log', path: `/characters/${charId}/events`, key: 'events', max: 300,
      post: (i) => ({ kind: 'roll', note: `limit fixture ${i}` }) },
    { what: 'the campaign ledger', path: `/campaigns/${campaignId}/currency`, key: 'ledger', max: 500,
      post: () => ({ currency: 'limit-fixture', delta: 1 }) },
  ]) {
    const bad = await seed(max + 1, (i) => api('POST', path, post(i)));
    check(`${what} holds more rows than its cap of ${max}`, bad.length === 0, bad[0]?.body);
    for (const [asked, want] of [['-1', 100], ['0', 100], ['2.5', 100], ['', 100], ['7', 7], ['9999', max]]) {
      const got = await api('GET', `${path}?limit=${asked}`);
      check(`${what} at ?limit=${asked} returns ${want} rows`,
        got.status === 200 && got.body[key]?.length === want, `HTTP ${got.status}, ${got.body[key]?.length} rows`);
    }
  }
}

// ── journal, draft, lists, admin ────────────────────────────────────────────
console.log('\n[6/7] Journal, drafts, lists, admin');
const entry = await api('POST', '/journal', { character_id: charId, title: 'Session 1', body: 'It happened.' });
check('a journal entry is written', entry.status === 201 || entry.status === 200, entry.body);
// Free text is bounded (auth.js TEXT_MAX): far above anything typed, and a
// 413 that says the size rather than a row the page then chokes on.
const huge = await api('POST', '/journal', { character_id: charId, body: 'x'.repeat(50001) });
check('a note past the limit is refused with 413 and its size',
  huge.status === 413 && /50,001/.test(huge.body?.error || ''), JSON.stringify(huge.body).slice(0, 160));
const atLimit = await api('POST', '/journal', { character_id: charId, body: 'x'.repeat(50000) });
check('and one at the limit is kept', atLimit.status === 201 || atLimit.status === 200, atLimit.status);
const unsent = await api('DELETE', `/journal/${atLimit.body?.entry?.id}`);
const notesLeft = await api('GET', `/journal?campaign_id=${campaignId}&limit=500`);
check('and its author can delete it, which removes that note and no other',
  unsent.status === 200 && unsent.body.ok === true && notesLeft.status === 200
    && !notesLeft.body.entries.some((e) => e.id === atLimit.body?.entry?.id)
    && notesLeft.body.entries.some((e) => e.id === entry.body.entry?.id),
  JSON.stringify({ status: unsent.status, left: notesLeft.body.entries?.map((e) => e.id) }));
const bigSection = await api('PATCH', `/characters/${charId}`, { bio: { story: 'x'.repeat(200001) } });
check('a character section past its limit is refused the same way', bigSection.status === 413, bigSection.status);
// The campaign's own PATCHes are bounded too: a dossier's description, a
// prep page's body and a stash item's notes. Each over its limit is a 413
// that writes nothing (read back), and a normal edit still lands.
{
  const dossier = (await api('POST', `/campaigns/${campaignId}/npcs`, { name: 'Cap Probe' })).body.npc;
  const npcPath = `/campaigns/${campaignId}/npcs/${dossier?.id}`;
  const npcBig = await api('PATCH', npcPath, { description: 'x'.repeat(TEXT_MAX.note + 1) });
  const npcOk = await api('PATCH', npcPath, { description: 'Runs the docks.' });
  const npcBack = (await api('GET', npcPath)).body.npc;
  check('a dossier description past its limit is refused with 413, and a normal one is kept',
    npcBig.status === 413 && npcOk.status === 200 && npcBack?.description === 'Runs the docks.',
    JSON.stringify({ big: npcBig.status, ok: npcOk.status, len: npcBack?.description?.length }));

  const page = (await api('POST', `/campaigns/${campaignId}/entries`, { title: 'Cap Probe Page' })).body.entry;
  const pagePath = `/campaigns/${campaignId}/entries/${page?.id}`;
  const pageBig = await api('PATCH', pagePath, { body: 'x'.repeat(TEXT_MAX.section + 1) });
  const pageOk = await api('PATCH', pagePath, { body: 'The docks at night.' });
  const pageBack = (await api('GET', pagePath)).body.entry;
  check('a prep page body past its limit is refused with 413, and a normal one is kept',
    pageBig.status === 413 && pageOk.status === 200 && pageBack?.body === 'The docks at night.',
    JSON.stringify({ big: pageBig.status, ok: pageOk.status, len: pageBack?.body?.length }));
  await api('DELETE', pagePath);

  const loot = (await api('POST', `/campaigns/${campaignId}/items`, { custom_name: 'Cap Probe Rope', qty: 1 })).body.item;
  const lootPath = `/campaigns/${campaignId}/items/${loot?.id}`;
  const lootBig = await api('PATCH', lootPath, { notes: 'x'.repeat(TEXT_MAX.note + 1) });
  const lootOk = await api('PATCH', lootPath, { notes: 'Fifty feet.' });
  const lootBack = ((await api('GET', `/campaigns/${campaignId}/items`)).body.items || []).find((i) => i.id === loot?.id);
  check('a stash item note past its limit is refused with 413, and a normal one is kept',
    lootBig.status === 413 && lootOk.status === 200 && lootBack?.notes === 'Fifty feet.',
    JSON.stringify({ big: lootBig.status, ok: lootOk.status, len: lootBack?.notes?.length }));
  await api('DELETE', lootPath);
  await api('DELETE', npcPath);
}
// Creating them is bounded at the same sizes as editing them: a POST over its
// limit is a 413 that writes no row (read back by name), and a normal POST
// still creates one.
{
  const npcsPath = `/campaigns/${campaignId}/npcs`;
  const npcBig = await api('POST', npcsPath, { name: 'Cap Post Big', description: 'x'.repeat(TEXT_MAX.note + 1) });
  const npcBigFaction = await api('POST', npcsPath, { name: 'Cap Post Faction', faction: 'x'.repeat(TEXT_MAX.line + 1) });
  const npcOk = await api('POST', npcsPath, { name: 'Cap Post Ok', description: 'Runs the docks.' });
  const npcNames = ((await api('GET', `${npcsPath}?q=Cap%20Post`)).body.npcs || []).map((n) => n.name);
  check('creating a dossier past a field limit is refused with 413 and writes nothing, and a normal one is created',
    npcBig.status === 413 && npcBigFaction.status === 413 && npcOk.status === 201
      && npcOk.body.npc?.description === 'Runs the docks.'
      && !npcNames.includes('Cap Post Big') && !npcNames.includes('Cap Post Faction'),
    JSON.stringify({ big: npcBig.status, faction: npcBigFaction.status, ok: npcOk.status, names: npcNames }));
  if (npcOk.body.npc?.id) await api('DELETE', `${npcsPath}/${npcOk.body.npc.id}`);

  const entriesPath = `/campaigns/${campaignId}/entries`;
  const pageBig = await api('POST', entriesPath, { title: 'Cap Post Big Page', body: 'x'.repeat(TEXT_MAX.section + 1) });
  const pageOk = await api('POST', entriesPath, { title: 'Cap Post Ok Page', body: 'The docks at night.' });
  const pageTitles = ((await api('GET', `${entriesPath}?q=Cap%20Post`)).body.entries || []).map((e) => e.title);
  check('creating a prep page past its limit is refused with 413 and writes nothing, and a normal one is created',
    pageBig.status === 413 && pageOk.status === 201 && pageOk.body.entry?.body === 'The docks at night.'
      && !pageTitles.includes('Cap Post Big Page'),
    JSON.stringify({ big: pageBig.status, ok: pageOk.status, titles: pageTitles }));
  if (pageOk.body.entry?.id) await api('DELETE', `${entriesPath}/${pageOk.body.entry.id}`);

  const stashPath = `/campaigns/${campaignId}/items`;
  const lootBig = await api('POST', stashPath, { custom_name: 'Cap Post Big Rope', qty: 1, notes: 'x'.repeat(TEXT_MAX.note + 1) });
  const lootOk = await api('POST', stashPath, { custom_name: 'Cap Post Ok Rope', qty: 1, notes: 'Fifty feet.' });
  const lootNames = ((await api('GET', `${stashPath}?include_removed=1`)).body.items || []).map((i) => i.custom_name);
  check('adding a stash item past its note limit is refused with 413 and writes nothing, and a normal one is added',
    lootBig.status === 413 && lootOk.status === 201 && lootOk.body.item?.notes === 'Fifty feet.'
      && !lootNames.includes('Cap Post Big Rope'),
    JSON.stringify({ big: lootBig.status, ok: lootOk.status }));
  if (lootOk.body.item?.id) await api('DELETE', `${stashPath}/${lootOk.body.item.id}`);

  // A character's item note is capped at a line on PATCH (items/[itemId].js),
  // so its POST is too.
  const invPath = `/characters/${charId}/items`;
  const invBig = await api('POST', invPath, { custom_name: 'Cap Post Big Lamp', qty: 1, notes: 'x'.repeat(TEXT_MAX.line + 1) });
  const invOk = await api('POST', invPath, { custom_name: 'Cap Post Ok Lamp', qty: 1, notes: 'Half full.' });
  const invNames = ((await api('GET', `/characters/${charId}`)).body.items || []).map((i) => i.custom_name);
  check('adding a character item past its note limit is refused with 413 and writes nothing, and a normal one is added',
    invBig.status === 413 && invOk.status === 201 && invOk.body.item?.notes === 'Half full.'
      && !invNames.includes('Cap Post Big Lamp'),
    JSON.stringify({ big: invBig.status, ok: invOk.status }));
  if (invOk.body.item?.id) await api('DELETE', `${invPath}/${invOk.body.item.id}`);

  // A name or title is capped at TEXT_MAX.title everywhere: the dossier and
  // page POSTs used to refuse at 120 and 200 (a 400) where their PATCHes allow
  // 300, and custom_name on both item POSTs had no cap at all.
  const longName = 'n'.repeat(TEXT_MAX.title);
  const tooLongName = 'n'.repeat(TEXT_MAX.title + 1);
  const dossier300 = await api('POST', npcsPath, { name: longName });
  const dossier301 = await api('POST', npcsPath, { name: tooLongName });
  const page300 = await api('POST', entriesPath, { title: longName, body: 'x' });
  const page301 = await api('POST', entriesPath, { title: tooLongName, body: 'x' });
  const loot301 = await api('POST', stashPath, { custom_name: tooLongName, qty: 1 });
  const loot300 = await api('POST', stashPath, { custom_name: longName, qty: 1 });
  const inv301 = await api('POST', invPath, { custom_name: tooLongName, qty: 1 });
  const inv300 = await api('POST', invPath, { custom_name: longName, qty: 1 });
  check('a dossier name and a page title take the full 300 characters on create and refuse one more with 413',
    dossier300.status === 201 && page300.status === 201 && dossier301.status === 413 && page301.status === 413,
    JSON.stringify({ d300: dossier300.status, d301: dossier301.status, p300: page300.status, p301: page301.status }));
  check('custom_name on the stash and character item POSTs takes 300 characters and refuses 301 with 413',
    loot300.status === 201 && inv300.status === 201 && loot301.status === 413 && inv301.status === 413,
    JSON.stringify({ l300: loot300.status, l301: loot301.status, i300: inv300.status, i301: inv301.status }));
  if (dossier300.body.npc?.id) await api('DELETE', `${npcsPath}/${dossier300.body.npc.id}`);
  if (page300.body.entry?.id) await api('DELETE', `${entriesPath}/${page300.body.entry.id}`);
  if (loot300.body.item?.id) await api('DELETE', `${stashPath}/${loot300.body.item.id}`);
  if (inv300.body.item?.id) await api('DELETE', `${invPath}/${inv300.body.item.id}`);
}
const journal = await api('GET', `/journal?campaign_id=${campaignId}`);
check('and read back', journal.status === 200 && journal.body.entries.length > 0, journal.body);
check('journal paging reports its shape',
  typeof journal.body.total === 'number' && typeof journal.body.limit === 'number', journal.body);

// A draft is one row per person, so every PUT is a replace. The guard is what
// stops a second tab - or a script driving the wizard - silently discarding a
// build in progress.
const draftPut = await api('PUT', '/draft', {
  system: 'rifts', class_id: cls.id, step: 2, state: { x: 1 }, expect_updated_at: null });
check('a wizard draft is created when none exists', draftPut.status === 200 || draftPut.status === 201, draftPut.body);
check('and the save reports the new version', !!draftPut.body.updated_at, draftPut.body);
const draftGet = await api('GET', '/draft');
check('and it reads back', draftGet.status === 200 && !!draftGet.body.draft, draftGet.body);

// The case that cost a real draft: a caller that does not say which version
// it is replacing must not be allowed to replace anything.
const blind = await api('PUT', '/draft', { system: 'rifts', class_id: cls.id, step: 9, state: { clobbered: true } });
check('a PUT claiming no version is REFUSED when a draft exists', blind.status === 409, blind.status);
check('and the refusal says what is there now',
  blind.status === 409 && !!blind.body.conflict && !!blind.body.current, blind.body);

const stale = await api('PUT', '/draft', {
  system: 'rifts', class_id: cls.id, step: 9, state: { clobbered: true },
  expect_updated_at: '1999-01-01 00:00:00' });
check('a PUT claiming a STALE version is refused', stale.status === 409, stale.status);

const survived = await api('GET', '/draft');
check('and neither refusal changed the stored draft',
  survived.body.draft?.step === 2 && survived.body.draft?.state?.x === 1,
  survived.body.draft);

const correct = await api('PUT', '/draft', {
  system: 'rifts', class_id: cls.id, step: 4, state: { x: 2 },
  expect_updated_at: survived.body.draft.updated_at });
check('a PUT claiming the CURRENT version succeeds', correct.status === 200, correct.body);
const moved = await api('GET', '/draft');
check('and it actually replaced the draft', moved.body.draft?.step === 4, moved.body.draft);

const draftDel = await api('DELETE', '/draft');
check('a draft can be deleted', draftDel.status === 200, draftDel.body);
check('leaving none', (await api('GET', '/draft')).body.draft === null);
const afterDelete = await api('PUT', '/draft', {
  system: 'rifts', class_id: cls.id, step: 1, state: { fresh: true }, expect_updated_at: null });
check('and a fresh build can then create one again', afterDelete.status === 200, afterDelete.body);
await api('DELETE', '/draft');

const list = await api('GET', `/characters?campaign_id=${campaignId}`);
check('the character list is paged', list.status === 200 && typeof list.body.total === 'number', list.body);
const nonsense = await api('GET', '/characters?limit=banana');
check('a nonsense limit falls back rather than 400ing',
  nonsense.status === 200 && nonsense.body.limit === 200, nonsense.body.limit);

// ?mine=1 keeps the caller's own (UI-AUDIT F39) - the home view's list. Every
// other call in this file is the same caller, so the first check alone would
// pass with the filter doing nothing; the second identity is what proves it.
const mineList = await api('GET', '/characters?mine=1');
check('?mine=1 lists only the caller\'s own characters',
  mineList.status === 200 && mineList.body.characters.length > 0
    && mineList.body.characters.every((c) => c.player_email === me.body.email),
  mineList.body.characters?.map((c) => c.player_email));
const asStranger = (path) => fetch(BASE + path, {
  headers: { 'Cf-Access-Authenticated-User-Email': 'nobody-f39@example.com' },
}).then((r) => r.json());
const strangerAll = await asStranger('/characters');
const strangerMine = await asStranger('/characters?mine=1');
check('someone with no characters sees everyone\'s unfiltered',
  strangerAll.total > 0, strangerAll.total);
check('and none of them with ?mine=1',
  Array.isArray(strangerMine.characters) && strangerMine.characters.length === 0
    && strangerMine.total === 0, strangerMine);

// ── An NPC is its G.M.'s alone (migration 070) ──────────────────────────────
//
// Character reads are open to any signed-in user, and kind = 'npc' is the one
// exception: to anyone but the campaign's G.M. an NPC is NOT FOUND, never 403,
// on every route that can reach one. Nothing in the API writes 'npc' yet, so
// the row is flipped directly, the way the P.P.E.-burn fixture below writes
// what no route can. Every check runs as a STRANGER as well as the G.M. -
// this file's default caller is the G.M. of everything, and a privacy rule
// exercised only as the person it admits proves nothing.
{
  const made = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'Hidden Villain', class_id: cls.id,
    attributes: attrs, skills: occSkills, abilities: [],
    pools: { hp: 30, sdc: 40, ppe: 20, isp: 0 }, bio: { alignment: 'Diabolic' },
  });
  const npcId = made.body.id;
  check('a character for the NPC checks is created', made.status === 201 && !!npcId,
    JSON.stringify(made.body).slice(0, 200));
  const asPc = await api('GET', `/characters/${npcId}`);
  check('and a character is a PLAYER character unless something says otherwise',
    asPc.body.character?.kind === 'pc', asPc.body.character?.kind);

  const countBefore = (await apiAs('stranger@example.com', 'GET', '/campaigns')).body.campaigns
    ?.find((c) => c.id === campaignId)?.character_count;

  const flipped = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--command',
    `"UPDATE characters SET kind = 'npc' WHERE id = ${Number(npcId)}"`]);
  check('the row is flipped to an NPC', flipped.status === 0, cleanErr(flipped.stderr || ''));

  const gmSheet = await api('GET', `/characters/${npcId}`);
  check('its G.M. still reads the sheet, marked as an NPC',
    gmSheet.status === 200 && gmSheet.body.character?.kind === 'npc', gmSheet.status);

  const stranger = (method, path, body) => apiAs('stranger@example.com', method, path, body);
  const sheetAs = await stranger('GET', `/characters/${npcId}`);
  check('a stranger reading the NPC\'s sheet gets 404, exactly as for a missing id',
    sheetAs.status === 404 && sheetAs.body.error === missing.body.error, sheetAs);
  const grantsAs = await stranger('POST', `/characters/${npcId}/grants`, { kind: 'skill', name: 'Swimming', reason: 'probe' });
  check('and every route under it answers the same - its grants',
    grantsAs.status === 404, grantsAs.status);
  const picksAs = await stranger('POST', `/characters/${npcId}/picks`, { picks: [{ name: 'Swimming' }] });
  check('its pending picks', picksAs.status === 404, picksAs.status);
  const eventsAs = await stranger('GET', `/characters/${npcId}/events`);
  check('its play log', eventsAs.status === 404, eventsAs.status);
  const patchAs = await stranger('PATCH', `/characters/${npcId}`, { notes: 'probe' });
  check('and a write is 404 too, not the 403 that would confirm the id is real',
    patchAs.status === 404, patchAs.status);

  const listedAs = await stranger('GET', `/characters?campaign_id=${campaignId}`);
  check('the character list leaves it out for anyone but the G.M.',
    listedAs.status === 200 && !(listedAs.body.characters || []).some((c) => c.id === npcId),
    (listedAs.body.characters || []).map((c) => c.id));
  check('and the total it pages over leaves it out too',
    listedAs.body.total === (listedAs.body.characters || []).length, listedAs.body.total);
  const listedGm = await api('GET', `/characters?campaign_id=${campaignId}`);
  const npcRow = (listedGm.body.characters || []).find((c) => c.id === npcId);
  check('while the G.M.\'s own list carries it, marked',
    npcRow?.kind === 'npc', JSON.stringify(npcRow));

  const countAfter = (await apiAs('stranger@example.com', 'GET', '/campaigns')).body.campaigns
    ?.find((c) => c.id === campaignId)?.character_count;
  check('and the campaign list\'s character count does not count NPCs',
    typeof countBefore === 'number' && countAfter === countBefore - 1,
    JSON.stringify({ countBefore, countAfter }));

  // The party stash is read by every member, and a claimed row names its
  // claimant. The G.M. can claim for an NPC, so the reader here is a PLAYER
  // with a character in the campaign: a stranger is refused the stash outright.
  const PLAYER = 'stash-reader@example.com';
  const joined = await apiAs(PLAYER, 'POST', '/characters', {
    campaign_id: campaignId, name: 'Stash Reader', class_id: cls.id,
    attributes: attrs, skills: occSkills, abilities: [],
    bio: { alignment: 'Principled' },
  });
  const readerId = joined.body.id;
  const claimFor = async (name, qty, take, characterId) => {
    const put = await api('POST', `/campaigns/${campaignId}/items`, { custom_name: name, qty });
    return api('POST', `/campaigns/${campaignId}/items/${put.body.item?.id}`,
      { claim_for_character_id: characterId, qty: take });
  };
  const claims = [
    await claimFor('Villain whole claim', 1, 1, npcId),
    await claimFor('Villain part claim', 5, 2, npcId),
    await claimFor('Player claim', 1, 1, readerId),
  ];
  check('the G.M. claims stash items for the NPC, whole and in part, and one for a player',
    joined.status === 201 && claims.every((c) => c.status === 200),
    JSON.stringify({ joined: joined.body, claims: claims.map((c) => c.body) }));

  const historyAs = async (who) => {
    const r = await apiAs(who, 'GET', `/campaigns/${campaignId}/items?include_removed=1&limit=500`);
    const taken = (r.body.items || []).filter((i) => i.removed_at);
    return { status: r.status, npc: taken.filter((i) => /^Villain (whole|part) claim$/.test(i.custom_name)),
      pc: taken.filter((i) => i.custom_name === 'Player claim') };
  };
  const hidesNpc = (h) => h.status === 200 && h.npc.length === 2
    && h.npc.every((i) => i.claimed_by_name === null && i.claimed_by_character_id === null
      && i.claimed_hidden === true && !('claimed_by_kind' in i))
    && !JSON.stringify(h.npc).includes('Hidden Villain');
  const claimant = (h) => JSON.stringify([...h.npc, ...h.pc].map((i) => [i.custom_name,
    i.claimed_by_character_id, i.claimed_by_name, i.claimed_hidden]));
  const asPlayer = await historyAs(PLAYER);
  check('a player reading the stash history is told neither the name nor the id of the NPC that claimed',
    hidesNpc(asPlayer), claimant(asPlayer));
  const asGm = await historyAs(me.body.email);
  check('while the G.M. still reads both',
    asGm.npc.length === 2 && asGm.npc.every((i) => i.claimed_by_name === 'Hidden Villain'
      && i.claimed_by_character_id === npcId && !i.claimed_hidden), claimant(asGm));
  check('and a player character that claimed is named to both',
    [asPlayer, asGm].every((h) => h.pc.length === 1 && h.pc[0].claimed_by_name === 'Stash Reader'
      && h.pc[0].claimed_by_character_id === readerId && !('claimed_hidden' in h.pc[0])),
    claimant(asPlayer));

  // A note filed under an NPC is the G.M.'s alone (Nate, 2026-12-28): its body,
  // its id and the NPC's id reach no player, by any read of the journal, and no
  // total counts it. The controls are a player character's note and one filed
  // under nobody, which everyone still reads. All three name one dossier and
  // carry one rare word, so every read below has the same three to choose from.
  const noteFor = (title, characterId) => api('POST', '/journal', {
    ...(characterId ? { character_id: characterId } : { campaign_id: campaignId }),
    title, body: `@Quillon spoke of the zyzzogeton. ${title}.`,
  });
  const filed = [await noteFor('Villain note', npcId), await noteFor('Reader note', readerId),
    await noteFor('Table note', null)];
  const quillonId = filed[0].body.mentioned?.[0];
  check('the G.M. files one note under the NPC, one under a player character and one under nobody',
    filed.every((r) => r.status === 201) && !!quillonId, JSON.stringify(filed.map((r) => r.body)).slice(0, 400));
  const NOTE_READS = [
    ['the journal list', `/journal?campaign_id=${campaignId}&limit=500`, 'entries', 'Reader note|Table note|Villain note'],
    ['the journal list asked for the NPC by id', `/journal?campaign_id=${campaignId}&character_id=${npcId}`, 'entries', 'Villain note'],
    ['that list with the campaign\'s own notes', `/journal?campaign_id=${campaignId}&character_id=${npcId}&include_campaign=1&limit=500`, 'entries', 'Table note|Villain note'],
    ['search', `/campaigns/${campaignId}/search?q=zyzzogeton`, 'entries', 'Reader note|Table note|Villain note'],
    ['the dossier page', `/campaigns/${campaignId}/npcs/${quillonId}`, 'mentions', 'Reader note|Table note|Villain note'],
  ];
  const noteChecks = async (when) => {
    for (const [name, path, key, all] of NOTE_READS) {
      const [player, gm] = [await apiAs(PLAYER, 'GET', path), await api('GET', path)];
      const titles = (r) => (r.body[key] || []).map((e) => e.title)
        .filter((t) => / note$/.test(t || '')).sort().join('|');
      check(`${name} hides the NPC's note from a player${when}`,
        player.status === 200 && titles(player) === all.split('|').filter((t) => t !== 'Villain note').join('|')
          && !JSON.stringify(player.body).includes('Villain note'),
        `${player.status} ${titles(player)}`);
      check(`and ${name} gives the G.M. every one${when}`, gm.status === 200 && titles(gm) === all,
        `${gm.status} ${titles(gm)}`);
      if (key === 'entries') {
        check(`and the total beside ${name} leaves it out for the player only${when}`,
          gm.body.total - player.body.total === 1, JSON.stringify({ gm: gm.body.total, player: player.body.total }));
      }
    }
  };
  await noteChecks('');
  // Ask and the sweep hand the notes to a model, which nothing here may call,
  // so their half is read from the source: every statement that reads a note's
  // body carries the filter the reads above are proved on.
  for (const [file, reads] of [['ask.js', 2], ['npcs/sweep.js', 2]]) {
    const src = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
      'campaigns', '[id]', ...file.split('/')), 'utf8');
    const statements = (src.match(/`[^`]*\b(?:FROM|JOIN)\s+journal_entries\b[^`]*`/g) || [])
      .filter((t) => !/SELECT id FROM journal_entries/.test(t));  // the accept path: ids only
    check(`every note ${file} reads for the model is filtered the same way`,
      statements.length === reads && statements.every((t) => /\$\{hiddenNotes\(guard\.access\.isGm, '\w+'\)\}/.test(t)),
      `${statements.length} statements, ${statements.filter((t) => t.includes('hiddenNotes(')).length} filtered`);
  }

  const removed = await api('DELETE', `/characters/${npcId}`);
  check('its G.M. can delete it', removed.status === 200 || removed.status === 204, removed.status);

  // A deleted claimant is still named in the history, so a deleted NPC has to
  // stay hidden there too.
  const afterDelete = await historyAs(PLAYER);
  check('and the stash history hides it from a player after that as well',
    hidesNpc(afterDelete), claimant(afterDelete));
  await noteChecks(', the NPC deleted');
  await api('DELETE', `/characters/${readerId}`);
}

// ── The NPC generator (js/npc-generate.js, campaigns/:id/npcs/generate) ──────
//
// A G.M. rolls statted NPCs from a class. The roll is a pure module; the WRITE
// is createCharacter(), the path a player's character takes - so the endpoint
// below is checked through the real route, and the module is swept across
// every class this database publishes, through the create endpoint's own
// validator, in-process.
{
  const { generateNpc, chooseClassOptions, NpcGap, skillsNamedByClasses } = await import('../js/npc-generate.js');
  const { validateCharacter } = await import('../../../functions/api/character-creator/_lib/validate-character.js');
  const { needsOccupation } = await import('../js/parser.js');
  const { xpTableFor, thresholdFor } = await import('../js/leveling.js');
  await import('../js/derive.js');  // a classic script: installs globalThis.derive
  const D = globalThis.derive;

  const gen = (body, who = null) => (who
    ? apiAs(who, 'POST', `/campaigns/${campaignId}/npcs/generate`, body)
    : api('POST', `/campaigns/${campaignId}/npcs/generate`, body));

  const refused = await gen({ class_id: cls.id, level: 3 }, 'stranger@example.com');
  check('only the campaign\'s G.M. can roll an NPC', refused.status === 403, refused.status);

  const rolled = await gen({ class_id: cls.id, level: 3, count: 2, name: 'Checkpoint Guard' });
  const made = rolled.body.npcs || [];
  check('the G.M. rolls two level-3 NPCs of a class in one request',
    rolled.status === 201 && made.length === 2 && made.every((n) => n.level === 3),
    JSON.stringify(rolled.body).slice(0, 300));
  check('and each is named from the name given, numbered',
    made.map((n) => n.name).join('|') === 'Checkpoint Guard 1|Checkpoint Guard 2', made.map((n) => n.name));

  if (made[0]) {
    const sheet = await api('GET', `/characters/${made[0].id}`);
    const c = sheet.body.character || {};
    check('an NPC\'s sheet reads back as an NPC the G.M. owns',
      sheet.status === 200 && c.kind === 'npc' && c.player_email === me.body.email,
      JSON.stringify({ status: sheet.status, kind: c.kind, owner: c.player_email }));
    check('at the level asked for, with the XP that level starts at',
      c.level === 3 && c.xp === (thresholdFor(xpTableFor(sheet.body.class || {}), 3) ?? c.xp),
      JSON.stringify({ level: c.level, xp: c.xp }));
    check('holding every attribute rolled and every O.C.C. skill its class grants',
      ['IQ', 'ME', 'MA', 'PS', 'PP', 'PE', 'PB', 'Spd'].every((a) => Number.isFinite(c.attributes?.[a]))
        && (cls.skills?.occ_skills || []).filter((s) => s?.name)
          .every((s) => (c.skills || []).some((k) => k.name.toLowerCase() === s.name.toLowerCase())),
      JSON.stringify({ attrs: c.attributes, skills: (c.skills || []).map((k) => k.name) }).slice(0, 300));
    const hidden = await apiAs('stranger@example.com', 'GET', `/characters/${made[0].id}`);
    check('and to anyone else it does not exist', hidden.status === 404, hidden.status);

    // The dossier link (migration 071): a plan-16 dossier points at the sheet.
    const dossier = await api('POST', `/campaigns/${campaignId}/npcs`, { name: 'Sergeant Voss' });
    const npcDossierId = dossier.body.npc?.id ?? dossier.body.id;
    const linked = await api('PATCH', `/campaigns/${campaignId}/npcs/${npcDossierId}`, { character_id: made[0].id });
    check('the G.M. can link a dossier to the NPC sheet behind it',
      linked.status === 200 && linked.body.npc?.character_id === made[0].id, JSON.stringify(linked.body).slice(0, 200));
    const toPc = await api('PATCH', `/campaigns/${campaignId}/npcs/${npcDossierId}`, { character_id: charId });
    check('but not to a player\'s character - only to an NPC sheet in this campaign',
      toPc.status === 400, toPc.status);
    const unlinked = await api('PATCH', `/campaigns/${campaignId}/npcs/${npcDossierId}`, { character_id: null });
    check('and null unlinks it', unlinked.status === 200 && unlinked.body.npc?.character_id === null, unlinked.body.npc);
    await api('DELETE', `/campaigns/${campaignId}/npcs/${npcDossierId}`);
  }
  for (const n of made) await api('DELETE', `/characters/${n.id}`);

  // Named refusals, never a guess. A race whose entry grants no related or
  // secondary skills is built WITH an occupation, and which one is the G.M.'s.
  const race = classes.body.classes.find((c) => needsOccupation(c));
  if (race) {
    const r = await gen({ class_id: race.id });
    check('a race that takes an occupation is refused without one, by name',
      r.status === 422 && r.body.code === 'needs_occupation', JSON.stringify(r.body).slice(0, 200));
  }
  // The Nightbane is ALSO a race that takes an occupation, and that refusal
  // comes first - so it is given one, to reach the refusal this checks.
  const twoBodies = classes.body.classes.find((c) => c.second_form);
  if (twoBodies) {
    const job = needsOccupation(twoBodies)
      ? classes.body.classes.find((o) => o.category === 'occ' && o.system === twoBodies.system
          && occAllowedForRace(twoBodies, o).allowed && raceAllowedForOcc(o, twoBodies).allowed)
      : null;
    const r = await gen({ class_id: twoBodies.id, occ_class_id: job?.id ?? null });
    check('a class with a second form is refused, naming it, rather than built with half a body',
      r.status === 422 && r.body.code === 'second_form', JSON.stringify(r.body).slice(0, 200));
  }

  // The sweep. Every published class, at level one and at five: the generator
  // either builds an NPC the create validator ACCEPTS, or refuses by name. A
  // violation is the generator and the validator disagreeing about what a
  // character may hold, and a crash is neither - both fail this. No count of
  // refusals is pinned: a class import can legitimately add one.
  const all = classes.body.classes;
  const occs = all.filter((c) => c.category === 'occ');
  const cat = catalogs.body;
  const catalogMap = new Map((cat.skills || []).map((r) => [String(r.name).trim().toLowerCase(), r.category]));
  const byName = (rows) => new Map((rows || []).map((r) => [String(r.name).toLowerCase(), r]));
  const powerCatalog = { spell: byName(cat.spells), psionic: byName(cat.psionics),
                         super: byName(cat.superAbilities), talent: byName(cat.talents) };
  const tally = { built: 0, refused: 0 };
  const bad = [];
  // Each game's own skill names, from its classes' raw markdown - the rule the
  // endpoint applies (skillsNamedByClasses). Read back out of the database the
  // same way, so this checks the rule against data built from nothing.
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((x) => x.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    return [];
  };
  const mdRows = q("SELECT system, markdown FROM imported_classes WHERE status = 'published' AND deleted_at IS NULL");
  const gameSkillsBy = new Map();
  for (const sys of new Set(mdRows.map((r) => r.system))) {
    gameSkillsBy.set(sys, skillsNamedByClasses(mdRows.filter((r) => r.system === sys).map((r) => r.markdown), cat.skills));
  }
  let pfPicks = 0;
  let pfPastGame = 0;
  const pfStray = new Set();
  // EVERY occupation a race allows, not the first one. Until 2026-09-23 this
  // rolled each race with fits[0] alone, so a race rolled as one occupation
  // out of twenty and the other nineteen pairings were never built - and a
  // Palladium Fantasy race + occupation refusal on the occupations' shared
  // language pick went unseen. The first pairing is still built at level
  // five as well; the rest at level one, which is where a starting pick is.
  const builds = [];
  for (const c of all) {
    if (!needsOccupation(c)) { builds.push([c, null, [1, 5]]); continue; }
    const fits = occs.filter((o) => o.system === c.system && occAllowedForRace(c, o).allowed
      && raceAllowedForOcc(o, c).allowed);
    fits.forEach((o, i) => builds.push([c, o, i === 0 ? [1, 5] : [1]]));
  }
  // A refusal is a finished answer, so the check above counts it as one - but
  // a Language: Other or Literacy: Other pick names a whole family, and that
  // family is untagged on purpose (zzzzzzzzzzzzzzzz-tag-skill-systems.sql) so
  // that every game can draw from it. A build refused because one of those
  // picks ran dry means the family has been narrowed, which is how a local
  // database carrying the tag script's first version refused every Palladium
  // Fantasy race + occupation. Collected here and checked below.
  const familyDry = [];
  const refusedBy = {};
  for (const [c, occ, levels] of builds) {
    for (const level of levels) {
      try {
        const first = composeClass({ rcc: c, occ, character: {} });
        const chosen = chooseClassOptions(first, { totems: cat.totems || [] });
        const totem = chosen.totem ? (cat.totems || []).find((t) => t.slug === chosen.totem) : null;
        const composed = composeClass({ rcc: c, occ, totem,
          character: { mos: chosen.mos, abilities: chosen.abilities, totem: chosen.totem } });
        const at = Math.min(level, xpTableFor(composed).length || 1);
        const gameSkills = gameSkillsBy.get(c.system) ?? null;
        const pastGame = new Map();
        const body = generateNpc({ cls: composed, level: at, catalog: cat.skills, derive: D,
          system: c.system, chosen, powerCatalog, gameSkills,
          onPastGame: (p) => pastGame.set(p.name.toLowerCase(), p) });
        if (c.system === 'palladium-fantasy' && gameSkills) {
          for (const s of body.skills.filter((k) => k.type !== 'occ')) {
            pfPicks++;
            if (gameSkills.has(s.name.toLowerCase())) continue;
            // Past the game, which is right only once the pick's pool held no
            // skill the game's classes name. Unreported, or reported with one
            // still open, is the leak.
            const why = pastGame.get(s.name.toLowerCase());
            if (why && why.in_game_left === 0) pfPastGame++;
            else pfStray.add(`${s.name} (${why ? `${why.in_game_left} in-game left` : 'unreported'}, ${c.id}@${at})`);
          }
        }
        const p = body.pools;
        const { violations } = validateCharacter({
          character: { level: at, mos: chosen.mos, totem: chosen.totem, occ_class_id: occ?.id ?? null,
            attribute_bonuses: body.attribute_bonuses, rolled_bonuses: body.rolled_bonuses,
            hp_max: p.hp ?? null, sdc_max: p.sdc ?? null },
          secondForm: {}, cls: composed, skills: body.skills, abilities: chosen.abilities,
          attributes: body.attributes, catalog: catalogMap, powers: body.powers,
          pools: { hp_max: p.hp, sdc_max: p.sdc, mdc_max: p.mdc, ppe_max: p.ppe, isp_max: p.isp },
          enforcePools: true, system: c.system, powerCatalog: body.powers.length ? powerCatalog : null,
        });
        if (violations.length) bad.push(`${c.id}@${at}: ${violations.map((v) => v.rule).join(', ')}`);
        else tally.built++;
      } catch (e) {
        if (e instanceof NpcGap) {
          tally.refused++;
          refusedBy[e.code] = (refusedBy[e.code] || 0) + 1;
          if (e.code === 'choice_group' && /\b(Language|Literacy): Other\b/.test(e.message)) {
            familyDry.push(`${c.id}${occ ? '+' + occ.id : ''}@${level}`);
          }
        } else bad.push(`${c.id}${occ ? '+' + occ.id : ''}@${level}: CRASH ${e.message}`);
      }
    }
  }
  const pairs = builds.filter(([, o]) => o).length;
  console.log(`      (${all.length} classes, ${pairs} race + occupation pairings: ${tally.built} NPCs built and accepted, `
    + `${tally.refused} refused by name - ${Object.entries(refusedBy).map(([k, n]) => `${k} ${n}`).join(', ') || 'none'})`);
  check('every published class, and every race with every occupation it allows, either builds an NPC its validator accepts, or refuses by name',
    bad.length === 0 && tally.built > 0 && pairs > all.filter((c) => needsOccupation(c)).length, bad.slice(0, 6).join(' | '));
  check('and none is refused because a Language: Other or Literacy: Other pick ran out of languages',
    familyDry.length === 0, `${familyDry.length}: ${familyDry.slice(0, 8).join(', ')}`);
  // What went wrong while skills.systems was NULL on every row: a Palladium
  // Fantasy mercenary rolled W.P. Heavy Military Weapons and Language: Gargoyle.
  // The catalog is tagged now, and random picks still prefer, within the game,
  // the skills Palladium Fantasy classes name.
  //
  // THE RULE, NOT THE ODDS. Until 2026-10-03 this asserted that no pick ever
  // left the game. But the generator's preference is a preference: a pick that
  // has used up the game's own skills in its pool reaches past them, and with
  // thousands of seeded-random picks that happens now and then - CI run
  // 37112561435 failed on one Language: Dolphin/Whale in 6116 picks, and passed
  // on re-run. So the generator reports every pick past the game with how many
  // in-game skills were still open in its pool, and this holds each one to
  // zero. A picker that stopped preferring the game would leave one open and
  // fail here every run, not one run in sixty.
  check("a Palladium Fantasy NPC's random skill picks leave the game only when the pool has no in-game skill left",
    pfPicks > 0 && pfStray.size === 0,
    `${pfPicks} picks, ${pfPastGame} past the game with the pool exhausted; wrong: ${[...pfStray].slice(0, 6).join('; ')}`);

  // A skill with systems NULL is offered to EVERY game. That is right for the
  // 54 all four games print and the 25-row Language:/Literacy: family, and it
  // is the leak zzzzzzzzzzzzzzzz-tag-skill-systems.sql closed for everything
  // else - so a new skill that arrives untagged fails here rather than quietly
  // reopening it. A new language, or a skill every game really does print,
  // moves this number on purpose.
  const untagged = q('SELECT name FROM skills WHERE systems IS NULL').map((r) => r.name);
  check('only the four-game skills and the language family are left untagged (skills.systems NULL)',
    untagged.length === 92, `${untagged.length} untagged, want 92 - tag a new skill with its game(s)`);
}

// ── Names (shared/js/namegen.js, campaigns/:id/names, names/themes) ─────────
//
// The generator is a pure module the smoke suite sweeps; this is the part only
// a request can prove: the G.M. guard, the exclusion of names the campaign
// already uses (read from D1), and the roller refusing a batch it cannot name
// BEFORE it writes anything. The exhaustion is driven for real - a small space
// is walked to its end through the list endpoint, then filled with dossiers.
{
  const { THEMES: NAME_THEMES, CLASS_THEMES } = await import('../../../shared/js/namegen.js');
  const names = (qs, who = null) => (who
    ? apiAs(who, 'GET', `/campaigns/${campaignId}/names?${qs}`)
    : api('GET', `/campaigns/${campaignId}/names?${qs}`));
  const key = (s) => s.trim().toLowerCase();

  const themes = await api('GET', '/names/themes?system=rifts');
  const ids = (themes.body.themes || []).map((t) => t.id);
  check('the themes request lists a game\'s own themes and the generic ones, and no other game\'s',
    themes.status === 200 && ids.includes('rifts-coalition') && ids.includes('nb-modern')
      && !ids.includes('pf-elf'), JSON.stringify(ids));
  const allClasses = (await api('GET', '/classes?limit=500')).body.classes || [];
  const liveIds = new Set(allClasses.map((c) => c.id));
  const strays = Object.keys(themes.body.class_themes || {}).filter((id) => !liveIds.has(id));
  check('and every class its default map names is a published class',
    Object.keys(themes.body.class_themes || {}).length === Object.keys(CLASS_THEMES).length
      && liveIds.size > 300 && strays.length === 0, `not a published class: ${strays.join(', ')}`);

  const twelve = await names('theme=rifts-frontier&count=50');
  check('a list is clamped to 12 distinct names',
    twelve.status === 200 && twelve.body.names?.length === 12
      && new Set(twelve.body.names.map(key)).size === 12 && twelve.body.exhausted === false,
    JSON.stringify(twelve.body));
  const asStranger = await names('theme=rifts-frontier', 'stranger@example.com');
  const asPlayer = await names('theme=rifts-frontier', 'player2@example.com');
  check('only the campaign\'s G.M. may ask for one - not a stranger, not a player',
    asStranger.status === 403 && asPlayer.status === 403, `${asStranger.status} / ${asPlayer.status}`);
  const noTheme = await names('theme=no-such-theme');
  const noKind = await names('theme=rifts-frontier&kind=ship');
  check('an unknown theme, or a kind the theme does not make, is a 400 that says so',
    noTheme.status === 400 && noKind.status === 400 && /ship/.test(noKind.body.error || ''),
    JSON.stringify([noTheme.body, noKind.body]));

  // A space small enough to walk: the Coalition theme's neutral given names.
  const small = 'theme=rifts-coalition&gender=neutral&shape=given';
  const spaceSize = NAME_THEMES.find((t) => t.id === 'rifts-coalition').kinds.person.lists.given.neutral.length;
  const seen = [];
  let last = null;
  for (let i = 0; i < 10; i++) {
    last = await names(`${small}&count=12${seen.map((n) => '&avoid=' + encodeURIComponent(n)).join('')}`);
    seen.push(...(last.body.names || []));
    if (last.body.exhausted) break;
  }
  check('"avoid" is honoured: walking a theme with it lists every name once, then says it has run out',
    seen.length === spaceSize && new Set(seen.map(key)).size === spaceSize && last.body.exhausted === true
      && /none left|only/.test(last.body.reason || ''),
    JSON.stringify({ seen: seen.length, spaceSize, last: last.body }));

  // Use all but three of them in the campaign, as dossiers. One is written with
  // odd case and spacing, because a campaign's names are typed by people.
  const keep = seen.slice(-3);
  for (const [i, n] of seen.slice(0, -3).entries()) {
    await api('POST', `/campaigns/${campaignId}/npcs`, { name: i === 0 ? `  ${n.toUpperCase()} ` : n });
  }
  const left = await names(`${small}&count=12`);
  check('the campaign\'s own names are excluded, case and spacing aside - only three are left',
    left.body.names?.length === 3 && left.body.names.every((n) => keep.includes(n))
      && left.body.exhausted === true, JSON.stringify(left.body));

  // The campaign-free list (Phase 4c, GET names, the character wizard): the
  // same space, asked by someone at no table, is whole again - no campaign's
  // names are left out, only the `avoid` chips.
  const free = (qs, who = 'stranger@example.com') => apiAs(who, 'GET', `/names?${qs}`);
  const whole = await free(`${small}&count=12`);
  check('the campaign-free list is open to anyone signed in, and leaves out no campaign\'s names',
    whole.status === 200 && whole.body.names?.length === Math.min(12, spaceSize)
      && whole.body.names.some((n) => !keep.includes(n)), JSON.stringify(whole.body));
  const freeAvoid = await free(`${small}&count=12${seen.slice(0, -2).map((n) => '&avoid=' + encodeURIComponent(n)).join('')}`);
  check('it honours "avoid", and runs out rather than padding',
    freeAvoid.body.names?.length === 2 && freeAvoid.body.names.every((n) => seen.slice(-2).includes(n))
      && freeAvoid.body.exhausted === true && !!freeAvoid.body.reason, JSON.stringify(freeAvoid.body));
  const freeMany = await free('theme=rifts-frontier&count=50');
  const freeBad = await free('theme=no-such-theme');
  const freeNone = await free('count=3');
  check('it clamps to 12, and an unknown or missing theme is a 400',
    freeMany.body.names?.length === 12 && freeBad.status === 400 && freeNone.status === 400,
    JSON.stringify([freeMany.body.names?.length, freeBad.status, freeNone.status]));

  const genNamed = (body) => api('POST', `/campaigns/${campaignId}/npcs/generate`,
    { class_id: cls.id, name_theme: 'rifts-coalition', name_gender: 'neutral', name_shape: 'given', ...body });
  const tooMany = await genNamed({ count: 5 });
  const afterRefusal = await names(`${small}&count=12`);
  check('the roller refuses a batch its theme cannot name: a 422 with the reason, and nothing written',
    tooMany.status === 422 && tooMany.body.code === 'names_exhausted' && /3/.test(tooMany.body.error || '')
      && afterRefusal.body.names?.length === 3, JSON.stringify({ gen: tooMany.body, left: afterRefusal.body }));
  const three = await genNamed({ count: 3 });
  const rolledNames = (three.body.npcs || []).map((n) => n.name);
  check('and names a batch it can, each NPC differently, from the names not yet used',
    three.status === 201 && rolledNames.length === 3 && rolledNames.every((n) => keep.includes(n))
      && new Set(rolledNames).size === 3, JSON.stringify(three.body).slice(0, 300));
  const none = await names(`${small}&count=12`);
  check('after which the theme has none left, and says so rather than padding',
    none.body.names?.length === 0 && none.body.exhausted === true && /none left/.test(none.body.reason || ''),
    JSON.stringify(none.body));
  const both = await genNamed({ count: 1, name: 'Guard' });
  check('a name and a name theme together are a 400', both.status === 400, both.status);
}

// ── The G.M.'s NPC library (migration 079, npc-library) ─────────────────────
//
// A statted NPC kept for any campaign: a snapshot of the sheet and the rows off
// it, owned by one G.M. and nobody else. What only requests can prove: the
// owner-only 404s, the pull's two guards, the game check, that a pull is an
// independent copy carrying the sheet's children, and that the rollers'
// to_library leaves nothing in the campaign.
{
  const lib = (method, path, body, who = null) => (who ? apiAs(who, method, path, body) : api(method, path, body));
  const listedEntry = async (id) => (await lib('GET', '/npc-library')).body.entries.find((e) => e.id === id);
  const rolled = await api('POST', `/campaigns/${campaignId}/npcs/generate`, { class_id: cls.id, level: 2, name: 'Library Candidate' });
  const npcId = rolled.body.npcs?.[0]?.id;
  await api('POST', `/characters/${npcId}/items`, { custom_name: 'Lucky Coin', qty: 1 });
  const src = (await api('GET', `/characters/${npcId}`)).body.character;

  const kept = await lib('POST', '/npc-library', { character_id: npcId });
  const entryId = kept.body.entry?.id;
  check('the G.M. keeps a statted NPC in their library', kept.status === 201 && !!entryId && kept.body.entry.system === 'rifts',
    JSON.stringify(kept.body));
  const mine = await lib('GET', '/npc-library');
  const row = (mine.body.entries || []).find((e) => e.id === entryId);
  check('and it is listed as a summary, not the sheet', row?.level === 2 && row?.class_id === cls.id && !('sheet' in row),
    JSON.stringify(row));
  const pc = await lib('POST', '/npc-library', { character_id: charId });
  check('a player\'s character cannot go in the library', pc.status === 400, pc.status);

  // Owner only - 404 to everyone else, as a hidden NPC is.
  const stranger = 'stranger@example.com', otherGm = 'other-gm@example.com';
  const theirs = await lib('GET', '/npc-library', null, stranger);
  check('nobody else\'s list shows it', !(theirs.body.entries || []).some((e) => e.id === entryId));
  // One at a time and DELETE last: with the owner check removed, a stranger's
  // DELETE really deleted the entry, and run in parallel it raced the other.
  const probes = [];
  probes.push(await lib('PATCH', `/npc-library/${entryId}`, { name: 'Mine now' }, stranger));
  probes.push(await lib('DELETE', `/npc-library/${entryId}`, null, stranger));
  check('and to anyone else it does not exist - rename and delete are both 404',
    probes.length === 2 && probes.every((p) => p.status === 404), probes.map((p) => p.status).join(', '));
  const otherCamp = (await apiAs(otherGm, 'POST', '/campaigns', { name: 'Other Table', system: 'rifts' })).body.campaign;
  const stolen = await lib('POST', `/npc-library/${entryId}/pull`, { campaign_id: otherCamp.id }, otherGm);
  check('another G.M. cannot pull it into their own campaign', stolen.status === 404, stolen.status);
  const intoTheirs = await lib('POST', `/npc-library/${entryId}/pull`, { campaign_id: otherCamp.id });
  check('nor can its owner pull it into a campaign they do not run', intoTheirs.status === 403, intoTheirs.status);

  // A pull is an independent copy, children and all.
  const pulled = await lib('POST', `/npc-library/${entryId}/pull`, { campaign_id: campaignId });
  const copyId = pulled.body.character?.id;
  const copy = (await api('GET', `/characters/${copyId}`)).body;
  const copyItems = copy.items || [];
  check('pulling it makes a new statted NPC in the campaign, the same sheet',
    pulled.status === 201 && copyId !== npcId && copy.character?.kind === 'npc'
      && JSON.stringify(copy.character.attributes) === JSON.stringify(src.attributes)
      && copy.character.level === src.level && copy.character.class_id === src.class_id,
    JSON.stringify({ status: pulled.status, kind: copy.character?.kind }));
  check('with its gear, and a note of where it came from',
    copyItems.some((i) => i.custom_name === 'Lucky Coin') && /Pulled from your NPC library/.test(copy.character.notes || ''),
    JSON.stringify(copyItems.map((i) => i.custom_name)));
  await lib('PATCH', `/npc-library/${entryId}`, { name: 'Renamed In Library' });
  await api('PATCH', `/characters/${copyId}`, { notes: 'changed at the table' });
  const copyAfter = (await api('GET', `/characters/${copyId}`)).body.character;
  const entryAfter = await listedEntry(entryId);
  // The list carries no sheet, so the entry's own notes are read off a second copy.
  const again = await lib('POST', `/npc-library/${entryId}/pull`, { campaign_id: campaignId });
  const againNotes = (await api('GET', `/characters/${again.body.character?.id}`)).body.character?.notes || '';
  check('and the two never touch again: a rename in the library, a note on the copy',
    copyAfter.name === src.name && copyAfter.notes === 'changed at the table' && entryAfter?.name === 'Renamed In Library'
      && again.status === 201 && /Pulled from your NPC library/.test(againNotes) && !againNotes.includes('changed at the table'),
    JSON.stringify({ copy: copyAfter.name, entry: entryAfter?.name, again: again.status, againNotes }));

  // The game has to match, unless the G.M. says so.
  const pfCamp = (await api('POST', '/campaigns', { name: 'Library PF Table', system: 'palladium-fantasy' })).body.campaign;
  const mismatch = await lib('POST', `/npc-library/${entryId}/pull`, { campaign_id: pfCamp.id });
  check('a Rifts NPC is refused by a Palladium Fantasy campaign, with a code the page can ask about',
    mismatch.status === 409 && mismatch.body.code === 'system_mismatch', JSON.stringify(mismatch.body));
  const forced = await lib('POST', `/npc-library/${entryId}/pull`, { campaign_id: pfCamp.id, force: true });
  check('and goes in when the G.M. says to', forced.status === 201, forced.status);

  // Straight into the library from each roller: nothing stays in the campaign.
  const before = (await api('GET', `/characters?campaign_id=${campaignId}`)).body.characters.length;
  const libBefore = (await lib('GET', '/npc-library')).body.entries.length;
  const direct = await api('POST', `/campaigns/${campaignId}/npcs/generate`, { class_id: cls.id, count: 2, name: 'Straight In', to_library: true });
  const notable = (await api('GET', '/codex?section=notables')).body.notables?.find((n) => n.system === 'rifts' || n.system === 'both');
  const viaBook = notable ? await api('POST', `/campaigns/${campaignId}/npcs/from-notable`, { slug: notable.slug, to_library: true }) : null;
  const after = (await api('GET', `/characters?campaign_id=${campaignId}`)).body.characters.length;
  const libAfter = (await lib('GET', '/npc-library')).body.entries;
  check('rolling "into my library" leaves nothing in the campaign and keeps each one',
    direct.status === 201 && direct.body.library?.length === 2 && after === before
      && libAfter.length === libBefore + 2 + (viaBook ? 1 : 0)
      && libAfter.filter((e) => e.source === 'generated').length >= 2 && (!viaBook || viaBook.body.library?.[0]?.source === 'notable'),
    JSON.stringify({ before, after, libBefore, libAfter: libAfter.length, direct: direct.status, book: viaBook?.status }));

  const blank = await lib('PATCH', `/npc-library/${entryId}`, { name: '  ' });
  check('an entry cannot be renamed to nothing', blank.status === 400, blank.status);
  // Bounded like every other free text (auth.js TEXT_MAX): a 413 that writes
  // nothing, and a normal note still lands.
  const longName = await lib('PATCH', `/npc-library/${entryId}`, { name: 'x'.repeat(TEXT_MAX.title + 1) });
  const longNotes = await lib('PATCH', `/npc-library/${entryId}`, { notes: 'x'.repeat(TEXT_MAX.note + 1) });
  const okNotes = await lib('PATCH', `/npc-library/${entryId}`, { notes: 'Met in the Docks.' });
  const capped = await listedEntry(entryId);
  check('a library name or note past its limit is refused with 413, and a normal note is kept',
    longName.status === 413 && longNotes.status === 413 && okNotes.status === 200
      && capped?.name === 'Renamed In Library' && capped?.notes === 'Met in the Docks.',
    JSON.stringify({ name: longName.status, notes: longNotes.status, ok: okNotes.status, back: capped?.name }));
  const gone = await lib('DELETE', `/npc-library/${entryId}`);
  const afterDelete = await lib('GET', '/npc-library');
  check('its owner can delete it, and copies already pulled stay',
    gone.status === 200 && afterDelete.status === 200 && !afterDelete.body.entries.some((e) => e.id === entryId)
      && (await api('GET', `/characters/${copyId}`)).status === 200);
}

// ── A G.M. transfers a character to a player (_lib/transfer.js) ─────────────
//
// A move, instant, of a character the G.M. owns, to someone on the
// MV_SHARE_CANDIDATES list this server was booted with. What only requests can
// prove: each refusal, that the row arrives as the player's own PC in their
// `mine` list, that the G.M.'s notes and play log do not travel, and that a
// library transfer leaves no entry behind. In a CLOSED campaign of its own,
// because closing is no bar and no other block's counts should move.
// The list being unset is proved in smoke (`A transfer is refused before the
// database is read`), since this server has it set.
{
  const gm = 'dev@localhost', player = 'player2@example.com', fresh = 'fresh-recipient@example.com';
  const cand = await api('GET', '/transfer-candidates');
  const candSelf = await apiAs(player, 'GET', '/transfer-candidates');
  check('the transfer picker offers the list, and never the caller',
    cand.status === 200 && cand.body.candidates?.includes(player) && cand.body.candidates.includes(fresh)
      && !candSelf.body.candidates?.includes(player) && candSelf.body.candidates?.includes(fresh),
    JSON.stringify({ gm: cand.body, player: candSelf.body }));

  const table = (await api('POST', '/campaigns', { name: 'Transfer Table', system: cls.system, open: true })).body.campaign;
  const sheet = (name, extra = {}) => ({ campaign_id: table.id, name, class_id: cls.id,
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' }, ...extra });
  const theirs = (await apiAs(player, 'POST', '/characters', sheet('Player Owned'))).body.id;
  await api('PATCH', `/campaigns/${table.id}`, { open: false });
  const gmPc = (await api('POST', '/characters', sheet('Built For A Player', { notes: 'G.M. secret: he is the heir' }))).body.id;
  await api('POST', `/characters/${gmPc}/items`, { custom_name: 'Signet Ring', qty: 1, notes: 'a plain ring' });
  await api('POST', `/characters/${gmPc}/events`, { kind: 'roll', note: 'G.M. rolled in secret', private: true });
  const move = (id, to, who = gm) => apiAs(who, 'POST', `/characters/${id}/transfer`, { to_email: to });

  const nonGm = await move(theirs, fresh, player);
  check('a player cannot transfer, even their own character', nonGm.status === 403, JSON.stringify(nonGm.body));
  const notMine = await move(theirs, fresh);
  check('the G.M. cannot transfer a player\'s character', notMine.status === 403, JSON.stringify(notMine.body));
  const offList = await move(gmPc, 'nobody-on-the-list@example.com');
  check('an address not on the list is refused, with a code the page can read',
    offList.status === 403 && offList.body.code === 'not_a_candidate', JSON.stringify(offList.body));
  const toSelf = await move(gmPc, gm);
  check('and so is the G.M. themself', toSelf.status === 400, toSelf.status);
  const untouched = (await api('GET', `/characters/${gmPc}`)).body.character;
  check('and every refusal leaves the character as it was',
    untouched?.player_email === gm && untouched.notes === 'G.M. secret: he is the heir', JSON.stringify(untouched));

  const moved = await move(gmPc, ' Fresh-Recipient@Example.com ');
  const after = await apiAs(fresh, 'GET', `/characters/${gmPc}`);
  const line = /^Transferred from the G\.M\. on \d{4}-\d{2}-\d{2}\.$/;
  check('the G.M. transfers a character they own: the player\'s PC, its notes one line',
    moved.status === 200 && moved.body.character?.player_email === fresh && after.body.character?.kind === 'pc'
      && line.test(after.body.character.notes || ''),
    JSON.stringify({ moved: moved.body, notes: after.body.character?.notes }));
  const freshMine = (await apiAs(fresh, 'GET', '/characters?mine=1')).body.characters || [];
  const gmMine = (await api('GET', '/characters?mine=1')).body.characters || [];
  check('it is in the player\'s own list at once, and gone from the G.M.\'s',
    freshMine.some((c) => c.id === gmPc) && !gmMine.some((c) => c.id === gmPc),
    JSON.stringify(freshMine.map((c) => c.id)));
  const log = (await apiAs(fresh, 'GET', `/characters/${gmPc}/events`)).body.events;
  check('the G.M.\'s play log does not travel - private rolls included', Array.isArray(log) && log.length === 0,
    JSON.stringify(log));
  check('a PC\'s gear notes, readable by anyone already, stay',
    (after.body.items || []).some((i) => i.custom_name === 'Signet Ring' && i.notes === 'a plain ring'),
    JSON.stringify(after.body.items));
  const again = await move(gmPc, player);
  check('and it is the player\'s now: the G.M. cannot move it on', again.status === 403, again.status);

  // A statted NPC: hidden from the player until the moment it is theirs.
  const npcId = (await api('POST', `/campaigns/${table.id}/npcs/generate`, { class_id: cls.id, level: 1, name: 'Turncoat' })).body.npcs?.[0]?.id;
  await api('PATCH', `/characters/${npcId}`, { notes: 'Betrays the party in act three' });
  await api('POST', `/characters/${npcId}/items`, { custom_name: 'Poisoned Dagger', qty: 1, notes: 'secretly poisoned' });
  const dossier = (await api('POST', `/campaigns/${table.id}/npcs`, { name: 'Turncoat Dossier' })).body.npc;
  await api('PATCH', `/campaigns/${table.id}/npcs/${dossier.id}`, { character_id: npcId });
  const hidden = await apiAs(player, 'GET', `/characters/${npcId}`);
  const npcMoved = await move(npcId, player);
  const npcAfter = await apiAs(player, 'GET', `/characters/${npcId}`);
  check('a statted NPC, a 404 to the player before, is their PC after, its notes one line',
    hidden.status === 404 && npcMoved.status === 200 && npcAfter.body.character?.kind === 'pc'
      && line.test(npcAfter.body.character.notes || ''),
    JSON.stringify({ hidden: hidden.status, moved: npcMoved.body, notes: npcAfter.body.character?.notes }));
  check('and the notes on its gear, which only the G.M. could read, are cleared',
    (npcAfter.body.items || []).some((i) => i.custom_name === 'Poisoned Dagger' && !i.notes),
    JSON.stringify(npcAfter.body.items));
  const roster = (await api('GET', `/campaigns/${table.id}/npcs`)).body.npcs || [];
  check('its dossier stays linked, and stays the G.M.\'s',
    roster.find((n) => n.id === dossier.id)?.character_id === npcId, JSON.stringify(roster.find((n) => n.id === dossier.id)));

  // The owner is written the way the recipient's own requests arrive: a
  // spelling Access has sent before wins over the list's lowercase.
  const spelled = 'Spelled.Person@Example.com';
  await apiAs(spelled, 'POST', '/campaigns', { name: 'Spelled Table', system: cls.system });
  const third = (await api('POST', '/characters', sheet('Spelled Out'))).body.id;
  const toSpelled = await move(third, 'spelled.person@example.com');
  const spelledMine = (await apiAs(spelled, 'GET', '/characters?mine=1')).body.characters || [];
  check('a recipient seen before keeps the spelling their requests carry, so it is in their list',
    toSpelled.body.character?.player_email === spelled && spelledMine.some((c) => c.id === third),
    JSON.stringify({ moved: toSpelled.body, mine: spelledMine.map((c) => c.id) }));

  // From the library: the entry becomes the player's PC, and is gone.
  const libNpc = (await api('POST', `/campaigns/${table.id}/npcs/generate`, { class_id: cls.id, level: 1, name: 'Shelved' })).body.npcs?.[0]?.id;
  await api('PATCH', `/characters/${libNpc}`, { notes: 'Library secret' });
  const entryId = (await api('POST', '/npc-library', { character_id: libNpc })).body.entry?.id;
  const give = (body, who = gm) => apiAs(who, 'POST', `/npc-library/${entryId}/transfer`, body);
  const libOff = await give({ to_email: 'nobody-on-the-list@example.com', campaign_id: table.id });
  const otherTable = (await apiAs('other-gm@example.com', 'POST', '/campaigns', { name: 'Not Yours', system: cls.system })).body.campaign;
  const libNotGm = await give({ to_email: fresh, campaign_id: otherTable.id });
  const libStolen = await give({ to_email: fresh, campaign_id: otherTable.id }, 'other-gm@example.com');
  check('a library transfer refuses an address off the list, a campaign not the G.M.\'s, and another G.M.',
    libOff.status === 403 && libNotGm.status === 403 && libStolen.status === 404,
    [libOff.status, libNotGm.status, libStolen.status].join(', '));
  const pfTable = (await api('POST', '/campaigns', { name: 'Transfer PF Table', system: 'palladium-fantasy' })).body.campaign;
  const libMismatch = await give({ to_email: fresh, campaign_id: pfTable.id });
  check('and the game has to match, as for a pull', libMismatch.status === 409 && libMismatch.body.code === 'system_mismatch',
    JSON.stringify(libMismatch.body));
  const given = await give({ to_email: fresh, campaign_id: table.id });
  const givenId = given.body.character?.id;
  const givenRow = (await apiAs(fresh, 'GET', `/characters/${givenId}`)).body.character;
  const freshMine2 = (await apiAs(fresh, 'GET', '/characters?mine=1')).body.characters || [];
  check('a library entry transferred is the player\'s PC in the campaign, in their list, its notes one line',
    given.status === 201 && givenRow?.kind === 'pc' && givenRow.player_email === fresh && givenRow.campaign_id === table.id
      && line.test(givenRow.notes || '') && freshMine2.some((c) => c.id === givenId),
    JSON.stringify({ given: given.body, row: givenRow && { kind: givenRow.kind, notes: givenRow.notes } }));
  const libraryNow = await apiAs(gm, 'GET', '/npc-library');
  const stillListed = (libraryNow.body.entries || []).some((e) => e.id === entryId);
  const twice = await give({ to_email: fresh, campaign_id: table.id });
  check('and the entry is gone from the library - a move, so a second transfer finds nothing',
    libraryNow.status === 200 && !stillListed && twice.status === 404, JSON.stringify({ list: libraryNow.status, stillListed, twice: twice.status }));
}

// ── The City Creator's saved cities (migration 080, cities) ─────────────────
//
// A city is the G.M.'s: its G.M. is its campaign's, there is no owner column,
// and to anyone else a whole city is a 404 whether or not its map is shown.
// A real city from the engine, saved and read back through the routes.
{
  const { generateCity } = await import('../../city-creator/js/city-engine.js');
  const { layoutMap } = await import('../../city-creator/js/city-map.js');
  const built = generateCity({ system: 'palladium-fantasy', population: 12000, npcCount: 10, everyRace: true,
    races: [{ id: 'human', name: 'Human', pct: 75 }, { id: 'dwarf', name: 'Dwarf', pct: 25 }] }, 31337);
  const city = { ...built, map: layoutMap(built) };
  const player = 'player2@example.com', stranger = 'stranger@example.com';

  const saved = await api('POST', `/campaigns/${campaignId}/cities`, { city });
  const cityId = saved.body.city?.id;
  check('the G.M. keeps a city in their campaign, and the answer is a summary, not the city',
    saved.status === 201 && !!cityId && saved.body.city.show_map === false && !('data' in saved.body.city)
      && !('city' in saved.body.city), JSON.stringify(saved.body).slice(0, 200));
  const byPlayer = await apiAs(player, 'POST', `/campaigns/${campaignId}/cities`, { city });
  check('a player in the campaign cannot save one there', byPlayer.status === 403, byPlayer.status);
  const junk = await api('POST', `/campaigns/${campaignId}/cities`, { city: { version: 1, overview: {} } });
  check('and something that is not a City Creator city is a 400', junk.status === 400, junk.status);

  const full = await api('GET', `/cities/${cityId}`);
  check('the G.M. reads the whole city back exactly as saved',
    full.status === 200 && JSON.stringify(full.body.city) === JSON.stringify(city), full.status);
  const hiddenList = await apiAs(player, 'GET', `/campaigns/${campaignId}/cities`);
  const hiddenFull = await apiAs(player, 'GET', `/cities/${cityId}`);
  check('to a player a city with its map hidden is not listed, and does not exist',
    !(hiddenList.body.cities || []).some((c) => c.id === cityId) && hiddenFull.status === 404,
    JSON.stringify({ list: hiddenList.body.cities?.length, full: hiddenFull.status }));

  const shown = await api('PATCH', `/cities/${cityId}`, { show_map: true, reveal: { 'place-0': true },
    public: { 'place-0': 'A crumbling tower the watch avoids.' } });
  check('the G.M. shows the map, reveals a pin and writes what the players read',
    shown.status === 200 && shown.body.show_map === true && shown.body.reveal?.['place-0'] === true
      && shown.body.public?.['place-0'] === 'A crumbling tower the watch avoids.', JSON.stringify(shown.body).slice(0, 200));
  const shownList = await apiAs(player, 'GET', `/campaigns/${campaignId}/cities`);
  const listed = (shownList.body.cities || []).find((c) => c.id === cityId);
  const shownFull = await apiAs(player, 'GET', `/cities/${cityId}`);
  check('once shown, a player sees it listed - as a summary with no contents - and still cannot read the city',
    !!listed && !('data' in listed) && !('city' in listed) && shownFull.status === 404,
    JSON.stringify({ listed, full: shownFull.status }));
  const probes = [];
  probes.push(await apiAs(player, 'PATCH', `/cities/${cityId}`, { show_map: false }));
  probes.push(await apiAs(stranger, 'GET', `/cities/${cityId}`));
  probes.push(await apiAs(player, 'DELETE', `/cities/${cityId}`));
  check('and nobody but the G.M. can change or delete it - all 404', probes.every((p) => p.status === 404),
    probes.map((p) => p.status).join(', '));
  const badId = await api('PATCH', `/cities/${cityId}`, { reveal: { 'secret-sauce': true } });
  check('a reveal for something that is not an entry is a 400', badId.status === 400, badId.status);

  const renamed = { ...city, overview: { ...city.overview, name: 'Re-rolled Town' },
    reveal: shown.body.reveal, public: shown.body.public };
  const resaved = await api('PATCH', `/cities/${cityId}`, { city: renamed });
  const after = await api('GET', `/cities/${cityId}`);
  check('re-saving after a reroll replaces the city and keeps what was shown',
    resaved.body.name === 'Re-rolled Town' && after.body.city.public?.['place-0'] === 'A crumbling tower the watch avoids.'
      && after.body.show_map === true, JSON.stringify({ name: resaved.body.name, show: after.body.show_map }));
  // "Roll stats" (Phase 4a): the page's request is the engine's rollRequest,
  // sent to the ordinary roller in the city's campaign. The jobs the roles map
  // to must be real, published Palladium Fantasy O.C.C.s - a stale slug would
  // be refused as "no such class" for every NPC holding that role.
  const { rollRequest, linkSheet, tablesFor } = await import('../../city-creator/js/city-engine.js');
  const PF = tablesFor('palladium-fantasy');
  const pfOccs = new Set(((await api('GET', '/classes?system=palladium-fantasy&limit=500')).body.classes || [])
    .filter((c) => c.category !== 'rcc').map((c) => c.id));
  const jobs = [...new Set([...Object.values(PF.ROLE_OCC), PF.OWNER_OCC])];
  const unpublished = jobs.filter((j) => !pfOccs.has(j));
  check('every job a city NPC\'s role maps to is a published Palladium Fantasy O.C.C.',
    pfOccs.size > 10 && unpublished.length === 0, unpublished.join(', '));
  const pfCampaign = (await api('POST', '/campaigns', { name: 'City Roll Table', system: 'palladium-fantasy' })).body.campaign;
  const guard = { ...renamed, npcs: renamed.npcs.map((n, i) => (i === 0 ? { ...n, raceId: 'human', role: 'soldier' } : n)) };
  const req = rollRequest(guard, guard.npcs[0].id);
  const rolledNpc = await api('POST', `/campaigns/${pfCampaign.id}/npcs/generate`, req);
  const sheetId = rolledNpc.body.npcs?.[0]?.id;
  check('a city NPC rolls through the ordinary roller as their race and job, under their name',
    rolledNpc.status === 201 && !!sheetId && rolledNpc.body.npcs[0].name === guard.npcs[0].name
      && req.class_id === 'human' && req.occ_class_id === 'soldier', JSON.stringify(rolledNpc.body).slice(0, 200));
  const relinked = await api('PATCH', `/cities/${cityId}`, { city: linkSheet(guard, guard.npcs[0].id, sheetId) });
  const withSheet = await api('GET', `/cities/${cityId}`);
  check('and the kept city remembers which sheet is theirs',
    relinked.status === 200 && withSheet.body.city.npcs[0].sheet_id === sheetId, JSON.stringify(withSheet.body.city?.npcs?.[0]));

  // Shop inventories (Phase 4b): "6-10 real gear rows per shop from the Codex".
  // Only the real catalog can say whether every kind of shop CAN be stocked
  // that full - a rule whose pattern matches four rows is a shelf that is
  // always short, and the smoke fixture cannot see it.
  const { stockShop } = await import('../../city-creator/js/city-engine.js');
  const codexGear = (await api('GET', '/codex?section=gear')).body.gear || [];
  const kinds = [...PF.SHOP_TYPES.map((x) => x.label), ...Object.values(PF.RACE_LINES).flatMap((r) => r.shops.map((x) => x.label))];
  const thin = [];
  for (const type of kinds) {
    const one = { ...city, shops: [{ ...city.shops[0], id: 'shop-0', type }] };
    const got = stockShop(one, 'shop-0', codexGear).shops[0];
    // Six or more on the shelf. A NOTE alone is not thin: the Bowyer's rule
    // matches nine real rows, and a draw that asks for ten says it is short.
    if (got.inventory.length < 6) thin.push(`${type} ${got.inventory.length}`);
  }
  check('every kind of shop can be stocked with 6 or more real Palladium Fantasy rows from the Codex',
    codexGear.length > 100 && thin.length === 0, thin.join(', '));

  // The Rifts tables (Phase 5), against the real catalog the same way: its
  // jobs are published Rifts O.C.C.s, every Rifts shop fills a shelf, and a
  // city NPC rolls - a human as their O.C.C. alone, and a race that takes an
  // occupation (the Noro) with one.
  const RT = tablesFor('rifts');
  const riftsClasses = (await api('GET', '/classes?system=rifts&limit=500')).body.classes || [];
  const riftsOccs = new Set(riftsClasses.filter((c) => c.category !== 'rcc').map((c) => c.id));
  const riftsJobs = [...new Set([...Object.values(RT.ROLE_OCC), RT.OWNER_OCC])];
  const riftsMissing = riftsJobs.filter((j) => !riftsOccs.has(j));
  check('every job a Rifts city NPC\'s role maps to is a published Rifts O.C.C.',
    riftsOccs.size > 10 && riftsMissing.length === 0, riftsMissing.join(', '));
  const riftsCity = generateCity({ system: 'rifts', population: 12000, npcCount: 6, everyRace: true,
    races: [{ id: 'human', name: 'Human', pct: 80 }, { id: 'noro', name: 'Noro', pct: 20, takesOcc: true }] }, 2468);
  const riftsThin = [];
  for (const t of RT.SHOP_TYPES) {
    const one = { ...riftsCity, shops: [{ ...riftsCity.shops[0], id: 'shop-0', type: t.label }] };
    const got = stockShop(one, 'shop-0', codexGear).shops[0];
    if (got.inventory.length < 6) riftsThin.push(`${t.label} ${got.inventory.length}`);
  }
  check('every kind of Rifts shop can be stocked with 6 or more real Rifts rows from the Codex',
    riftsThin.length === 0, riftsThin.join(', '));
  const noroRow = riftsClasses.find((c) => c.id === 'noro');
  check('and the Noro, marked as taking an O.C.C. here, is one by the roller\'s own rule',
    !!noroRow && !(noroRow.skills?.occ_related_skills?.count) && !(noroRow.skills?.secondary_skills?.count));
  const riftsCampaign = (await api('POST', '/campaigns', { name: 'Rifts City Rolls', system: 'rifts' })).body.campaign;
  const riftsGuard = { ...riftsCity, npcs: riftsCity.npcs.map((n, i) => (i === 0 ? { ...n, raceId: 'human', role: 'gate guard' }
    : i === 1 ? { ...n, raceId: 'noro', role: 'mercenary' } : n)) };
  const rolls = [];
  for (const n of riftsGuard.npcs.slice(0, 2)) {
    const req = rollRequest(riftsGuard, n.id);
    const res = await api('POST', `/campaigns/${riftsCampaign.id}/npcs/generate`, req);
    rolls.push({ req, status: res.status, error: res.body.error });
  }
  check('a Rifts human rolls as their O.C.C. alone, and a Noro as their R.C.C. with one',
    rolls.every((x) => x.status === 201) && rolls[0].req.class_id === 'merc-soldier' && !rolls[0].req.occ_class_id
      && rolls[1].req.class_id === 'noro' && rolls[1].req.occ_class_id === 'merc-soldier', JSON.stringify(rolls));

  // A theme's own roles and shops, through the real roller and the real
  // Codex: a themed role rolls as the class the theme mapped it to, and a
  // themed shop kind fills its shelf through the stock rule it named.
  const { validateThemePack } = await import('../../city-creator/js/city-engine.js');
  const { westPack } = await import('./fixtures/city-theme-pack.mjs');
  const pfSettings = { system: 'palladium-fantasy', population: 12000, npcCount: 4, everyRace: false,
    races: [{ id: 'human', name: 'Human', pct: 100 }] };
  const riftsSettings = { system: 'rifts', population: 12000, npcCount: 4, everyRace: false,
    races: [{ id: 'human', name: 'Human', pct: 100 }] };
  const riftsStock = ['Bar', 'Gun shop', 'Vehicle lot'];
  const themedPacks = [
    [pfSettings, validateThemePack(westPack(), pfSettings), pfCampaign],
    [riftsSettings, validateThemePack({ ...westPack(), raceLines: {},
      shopTypes: westPack().shopTypes.map((k, i) => ({ ...k, stockAs: riftsStock[i] })),
      roleOcc: { '[W] npc_roles 1': 'merc-soldier' } }, riftsSettings), riftsCampaign],
  ];
  const themedRolls = [];
  const themedThin = [];
  for (const [settings, pack, camp] of themedPacks) {
    const tc = generateCity(settings, 97, null, { intensity: 'total', pack });
    const one = { ...tc, npcs: tc.npcs.map((n, i) => (i ? n : { ...n, role: '[W] npc_roles 1' })) };
    const req = rollRequest(one, one.npcs[0].id);
    const res = await api('POST', `/campaigns/${camp.id}/npcs/generate`, req);
    themedRolls.push({ system: settings.system, occ: req.occ_class_id || req.class_id, status: res.status, error: res.body.error });
    for (const k of pack.shopTypes) {
      const shelf = { ...tc, shops: [{ ...tc.shops[0], id: 'shop-0', type: k.label, stockAs: k.stockAs }] };
      const got = stockShop(shelf, 'shop-0', codexGear).shops[0];
      if (got.inventory.length < 6) themedThin.push(`${settings.system} ${k.label} as ${k.stockAs}: ${got.inventory.length}`);
    }
  }
  check('a themed role rolls through the real roller as the class its theme gave it, in both settings',
    themedRolls.every((x) => x.status === 201) && themedRolls.map((x) => x.occ).join() === 'soldier,merc-soldier',
    JSON.stringify(themedRolls));
  check('and every themed shop kind fills a shelf of 6 or more real rows through the stock rule it names',
    themedThin.length === 0, themedThin.join(', '));

  const gone = await api('DELETE', `/cities/${cityId}`);
  check('the G.M. can delete it', gone.status === 200 && (await api('GET', `/cities/${cityId}`)).status === 404);
}

// ── Saved City Creator themes (migration 084, city-themes) ─────────────────
//
// OWNER ONLY, and every pack is checked by the engine before it is stored:
// the same rules a freshly written theme meets. Nobody else can list, read,
// change or delete one - a 404, not a 403.
{
  const { validateThemePack } = await import('../../city-creator/js/city-engine.js');
  const { westPack } = await import('./fixtures/city-theme-pack.mjs');
  const settings = { system: 'palladium-fantasy', population: 12000, npcCount: 4, everyRace: false,
    races: [{ id: 'human', name: 'Human', pct: 75 }, { id: 'wolfen', name: 'Wolfen', pct: 25 }] };
  const pack = { ...validateThemePack(westPack(), settings),
    names: { city: ['Dust Creek'], district: ['Railside'], street: ['Main'], shop: ['The Last Chance'], cultures: {} } };
  const stranger = 'stranger@example.com';

  const made = await api('POST', '/city-themes', { pack });
  const themeId = made.body.theme?.id;
  check('a G.M. saves a theme, and the answer is a summary, not the pack',
    made.status === 201 && !!themeId && made.body.theme.name === 'Old West boomtown' && !('pack' in made.body.theme),
    JSON.stringify(made.body).slice(0, 200));
  const badPack = await api('POST', '/city-themes', { pack: { ...pack, shopTypes: [{ ...pack.shopTypes[0], stockAs: 'Gun shop' }, ...pack.shopTypes.slice(1)] } });
  check('a pack that breaks a theme\'s rules is a 400 that says which', badPack.status === 400 && /stock rules/.test(badPack.body.error || ''),
    JSON.stringify(badPack.body));
  const noNames = await api('POST', '/city-themes', { pack: { ...pack, names: undefined } });
  check('and so is one without its name pool', noNames.status === 400, noNames.status);
  const whole = await api('GET', `/city-themes/${themeId}`);
  check('the owner reads the whole pack back, a named race\'s lines and the name pool included',
    whole.status === 200 && whole.body.theme.pack.raceLines?.wolfen?.name === 'Wolfen'
      && whole.body.theme.pack.names?.city?.[0] === 'Dust Creek' && whole.body.theme.pack.tables.LOOKS.length === 12);
  const mine = await api('GET', '/city-themes?system=palladium-fantasy');
  const otherGame = await api('GET', '/city-themes?system=rifts');
  check('the list is the owner\'s, by game, as summaries',
    (mine.body.themes || []).some((t) => t.id === themeId && !('pack' in t)) && !(otherGame.body.themes || []).some((t) => t.id === themeId));
  const theirs = await apiAs(stranger, 'GET', '/city-themes');
  const probes = [await apiAs(stranger, 'GET', `/city-themes/${themeId}`),
    await apiAs(stranger, 'PATCH', `/city-themes/${themeId}`, { name: 'Mine now' }),
    await apiAs(stranger, 'DELETE', `/city-themes/${themeId}`),
    await apiAs(stranger, 'POST', '/city-themes', { pack, adapted_from: themeId })];
  check('to anyone else it is not listed and does not exist - all 404, and they cannot point a theme at it',
    !(theirs.body.themes || []).some((t) => t.id === themeId) && probes.slice(0, 3).every((p) => p.status === 404)
      && probes[3].status === 400, probes.map((p) => p.status).join(', '));
  const renamed = await api('PATCH', `/city-themes/${themeId}`, { name: 'Dust and Hooves' });
  const repacked = await api('PATCH', `/city-themes/${themeId}`, { pack: { ...pack, tables: { ...pack.tables, LOOKS: ['a fresh look', ...pack.tables.LOOKS.slice(1)] } } });
  const reread = await api('GET', `/city-themes/${themeId}`);
  check('the owner renames it and replaces its pack, which is checked again',
    renamed.body.theme?.name === 'Dust and Hooves' && repacked.status === 200 && reread.body.theme.pack.tables.LOOKS[0] === 'a fresh look');
  const badRepack = await api('PATCH', `/city-themes/${themeId}`, { pack: { ...pack, tables: { ...pack.tables, MOODS: ['one mood'] } } });
  const riftsRepack = await api('PATCH', `/city-themes/${themeId}`, { pack: { ...pack, system: 'rifts' } });
  check('a replacement that breaks the rules, or is for another game, is a 400',
    badRepack.status === 400 && riftsRepack.status === 400, `${badRepack.status} / ${riftsRepack.status}`);
  // Adapting (PR 6): the adapted theme is a NEW theme for the new game that
  // points at the one it came from - and deleting that one keeps the adapted
  // theme, its pointer cleared (ON DELETE SET NULL).
  const riftsPack = { ...validateThemePack({ ...westPack(), raceLines: {},
    shopTypes: westPack().shopTypes.map((k, i) => ({ ...k, stockAs: ['Bar', 'Gun shop', 'Vehicle lot'][i] })),
    roleOcc: { '[W] npc_roles 1': 'merc-soldier' } }, { system: 'rifts', races: [{ id: 'human', name: 'Human' }] }),
    names: pack.names };
  const adaptedTheme = await api('POST', '/city-themes', { pack: riftsPack, name: 'Dust and Hooves (Rifts)', adapted_from: themeId });
  const adaptedId = adaptedTheme.body.theme?.id;
  check('an adapted theme is saved as a new theme for its game, pointing at the one it came from',
    adaptedTheme.status === 201 && adaptedTheme.body.theme.system === 'rifts' && adaptedTheme.body.theme.adapted_from === themeId,
    JSON.stringify(adaptedTheme.body).slice(0, 200));
  const gone = await api('DELETE', `/city-themes/${themeId}`);
  check('the owner deletes it', gone.status === 200 && (await api('GET', `/city-themes/${themeId}`)).status === 404);
  const orphan = await api('GET', `/city-themes/${adaptedId}`);
  check('and the theme adapted from it stays, with nothing to point at',
    orphan.status === 200 && orphan.body.theme.adapted_from === null, JSON.stringify(orphan.body.theme?.adapted_from));
  await api('DELETE', `/city-themes/${adaptedId}`);
}

// ── The players' view of a city (Phase 4c, cities/:id/view) ─────────────────
//
// THE CHECK THAT FAILS IF A G.M.-ONLY FIELD REACHES A NON-G.M. The view is
// BUILT on the server from the map, the revealed pins and the players' lines;
// this reads it as a player and a stranger and fails if any text the city
// holds for the G.M. alone appears anywhere in the response - an NPC, a
// secret, a hook, a rumour true or false, an encounter, a shop's owner or
// stock, the overview, or a pin that was not revealed. The city carries a
// theme, which is the G.M.'s too: its description and title never reach them.
{
  const { generateCity, stockShop, validateThemePack } = await import('../../city-creator/js/city-engine.js');
  const { westPack } = await import('./fixtures/city-theme-pack.mjs');
  const { layoutMap } = await import('../../city-creator/js/city-map.js');
  const gear = (await api('GET', '/codex?section=gear')).body.gear || [];
  const citySettings = { system: 'palladium-fantasy', population: 12000, npcCount: 12, everyRace: true,
    races: [{ id: 'human', name: 'Human', pct: 75 }, { id: 'dwarf', name: 'Dwarf', pct: 25 }] };
  const pack = validateThemePack({ ...westPack(), prompt: 'THEME-PROMPT-FOR-THE-GM a frontier boomtown', title: 'THEME-TITLE-FOR-THE-GM' },
    citySettings);
  let city = generateCity(citySettings, 424242, null, { intensity: 'strong', pack });
  for (const s of city.shops) city = stockShop(city, s.id, gear);
  // "Flesh out" (Phase 4d) is the G.M.'s, even on a pin the players can see.
  city.places[0].flesh = 'GM-FLESH-ON-A-REVEALED-PLACE';
  city.npcs[0].flesh = 'GM-FLESH-ON-AN-NPC';
  city = { ...city, map: layoutMap(city), reveal: { 'place-0': true, 'shop-0': true },
    public: { 'place-0': 'Anyone can see the old tower from the road.', [city.districts[0].id]: 'The busy heart of town.',
      'npc-0': 'SECRET-PUBLIC-TEXT-ON-AN-NPC' } };
  const cid = (await api('POST', `/campaigns/${campaignId}/cities`, { city })).body.city.id;
  const player = 'player2@example.com', stranger = 'stranger@example.com';

  const hidden = await apiAs(player, 'GET', `/cities/${cid}/view`);
  check('a city whose map is not shown has no player view', hidden.status === 404, hidden.status);
  const preview = await api('GET', `/cities/${cid}/view`);
  check('while its G.M. can open the players\' view before showing it', preview.status === 200 && preview.body.is_gm === true);
  await api('PATCH', `/cities/${cid}`, { show_map: true });
  const asPlayer = await apiAs(player, 'GET', `/cities/${cid}/view`);
  const asStranger = await apiAs(stranger, 'GET', `/cities/${cid}/view`);
  check('once shown, the players - anyone signed in - get the view', asPlayer.status === 200 && asStranger.status === 200,
    `${asPlayer.status} / ${asStranger.status}`);

  // What a player may read, and everything else the city holds. The allowed
  // text comes from what THIS TEST revealed, never from the response: read
  // off the response, a leaked string would count as allowed and pass.
  const v = asPlayer.body.city;
  const shownPins = city.map.pins.filter((p) => city.reveal[p.id] === true);
  const allowed = [city.overview.name, ...city.map.districts.map((d) => d.name),
    city.public['place-0'], city.public[city.districts[0].id],
    ...shownPins.flatMap((p) => [p.label, p.district])].filter(Boolean).join('\n');
  const gmOnly = [
    ...city.npcs.flatMap((n) => [n.name, n.role, n.look, n.quirk, n.want, n.secret]),
    ...city.rumours.map((r) => r.text),
    ...city.districts.flatMap((d) => [d.mood, ...d.encounters.map((e) => e.text)]),
    city.overview.government, city.overview.trade, city.overview.walls, ...city.overview.factions.flatMap((f) => [f.name, f.goal]),
    ...city.quirks.map((q) => q.text),
    ...city.shops.flatMap((s) => [s.specialty, s.quirk, ...(s.inventory || []).map((i) => i.name)]),
    ...city.shops.filter((s) => s.id !== 'shop-0').map((s) => s.name),
    ...city.places.filter((p) => p.id !== 'place-0').map((p) => p.name),
    'SECRET-PUBLIC-TEXT-ON-AN-NPC', 'GM-FLESH-ON-A-REVEALED-PLACE', 'GM-FLESH-ON-AN-NPC',
    pack.prompt, pack.title, ...(city.overview.extras || []).map((x) => x.text),
  ].filter((t) => typeof t === 'string' && t.length > 3 && !allowed.includes(t));
  // Searched as parsed values, keys included, never as JSON.stringify's text:
  // that writes a double quote as \", so a string holding one was never found.
  const valuesIn = (x) => (x && typeof x === 'object'
    ? Object.entries(x).flatMap(([k, inner]) => [k, ...valuesIn(inner)]) : [String(x)]);
  const leakedFrom = (body, strings) => {
    const values = valuesIn(body);
    return strings.filter((t) => values.some((held) => held.includes(t)));
  };
  const escapedSamples = ['say "hi" now', 'a back\\slash here', 'line one\nline two'];
  const missed = escapedSamples.filter((t) => leakedFrom({ a: [{ b: `before ${t} after` }] }, [t]).length !== 1
    || leakedFrom({ a: [{ [t]: 1 }] }, [t]).length !== 1);
  check('the leak search finds a string holding a double quote, a backslash or a newline',
    missed.length === 0 && leakedFrom({ a: [{ b: 'nothing here' }] }, escapedSamples).length === 0, `missed: ${JSON.stringify(missed)}`);
  const leaked = leakedFrom(asPlayer.body, gmOnly);
  check('NOTHING the city holds for the G.M. reaches a player - no NPC, secret, rumour, encounter, stock, hidden pin or theme',
    gmOnly.length > 100 && leaked.length === 0, `${gmOnly.length} G.M.-only strings; leaked: ${leaked.slice(0, 5).join(' | ')}`);
  check('the view carries only its own fields',
    JSON.stringify(Object.keys(v).sort()) === JSON.stringify(['campaign_id', 'id', 'map', 'name', 'pins'])
      && v.pins.every((p) => JSON.stringify(Object.keys(p).sort()) === JSON.stringify(['at', 'district', 'id', 'kind', 'label', 'n', 'text'])),
    JSON.stringify(Object.keys(v)));
  check('only the revealed pins, numbered 1..n so the hidden ones leave no gaps',
    v.pins.length === 2 && v.pins.map((p) => p.n).join() === '1,2' && v.pins.some((p) => p.text === 'Anyone can see the old tower from the road.'),
    JSON.stringify(v.pins.map((p) => [p.id, p.n])));
  // The theme's street plan (a railway, for the test pack) is part of the map
  // the players see - shapes only.
  check('the players\' map carries the theme\'s street plan - the railway and its station',
    v.map.rail?.length === 2 && JSON.stringify(v.map.rail) === JSON.stringify(city.map.rail)
      && JSON.stringify(v.map.station) === JSON.stringify(city.map.station), JSON.stringify(v.map.rail));
  // By id: the map lists districts in its own order (the centre first), not the city's.
  check('and a district\'s players\' line comes with it',
    v.map.districts.find((d) => d.id === city.districts[0].id)?.text === 'The busy heart of town.');
  await api('PATCH', `/cities/${cid}`, { show_map: false });
  check('hiding the map again takes the view away', (await apiAs(player, 'GET', `/cities/${cid}/view`)).status === 404);
  await api('DELETE', `/cities/${cid}`);
}

// ── Notable NPCs from the books (migrations 072/073, from-notable) ──────────
//
// A book prints FIXED numbers for one person, and a G.M. copies that person
// into a campaign. A fixture row and one attack are written directly - no
// route writes the catalog but the admin editor - and removed at the end. The
// copy is read back off the real sheet route, because a class_id no class can
// load (`notable:<slug>`) is exactly the case a sheet could crash on.
{
  // Through a FILE, as the fixtures above are: the JSON columns are full of
  // double quotes, and a --command argument goes through the Windows shell.
  const exec = (name, sql) => {
    const file = join(state, name);
    writeFileSync(file, sql);
    return wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', file]);
  };
  const seeded = exec('notable-fixture.sql', [
    "INSERT INTO notable_npcs (slug, name, title, system, race, occ, level, alignment,",
    "  attributes, hp, sdc, ppe, horror_factor, combat, skills, magic, source_book) VALUES",
    "  ('fixture-mayor', 'Fixture Mayor', 'Mayor', 'rifts', 'Human', '7th level Fixture', 7, 'Scrupulous',",
    '   \'{"IQ":14,"ME":12,"MA":20,"PS":11,"PP":13,"PE":12,"PB":15,"Spd":10}\',',
    '   41, 30, 12, 9, \'{"attacks":5,"strike":2,"parry":3}\',',
    '   \'[{"name":"Public Speaking","pct":85}]\', \'Knows two fixture spells.\', \'fixture p.1\');',
    "INSERT INTO stat_attacks (owner_kind, owner_slug, name, damage, is_mega_damage, sort) VALUES",
    "  ('notable_npc', 'fixture-mayor', 'Fixture Pistol', '2D6 M.D.', 1, 0);",
  ].join('\n'));
  check('a notable NPC and its attack can be written to a database built from nothing',
    seeded.status === 0, cleanErr(seeded.stderr || ''));

  const index = await api('GET', '/codex?section=index');
  check('the codex counts the notable NPCs', index.body.counts?.notables >= 1, JSON.stringify(index.body.counts));
  const codex = await api('GET', '/codex?section=notables');
  const row = (codex.body.notables || []).find((r) => r.slug === 'fixture-mayor');
  check('and serves one with its JSON decoded and its attacks folded in',
    row?.attributes?.MA === 20 && row?.combat?.attacks === 5 && row?.skills?.[0]?.pct === 85
      && row?.attacks?.[0]?.name === 'Fixture Pistol', JSON.stringify(row).slice(0, 300));

  const place = (body, who = null) => (who
    ? apiAs(who, 'POST', `/campaigns/${campaignId}/npcs/from-notable`, body)
    : api('POST', `/campaigns/${campaignId}/npcs/from-notable`, body));
  const barred = await place({ slug: 'fixture-mayor' }, 'stranger@example.com');
  check('only the campaign\'s G.M. can place a notable NPC', barred.status === 403, barred.status);
  const unknown = await place({ slug: 'nobody-at-all' });
  check('and an unknown one is a 404, not an empty copy', unknown.status === 404, unknown.status);

  const placed = await place({ slug: 'fixture-mayor', name: 'Mayor of Fixtureville' });
  check('the G.M. places one in the campaign, under the name given',
    placed.status === 201 && placed.body.name === 'Mayor of Fixtureville', JSON.stringify(placed.body));
  if (placed.body.id) {
    const sheet = await api('GET', `/characters/${placed.body.id}`);
    const c = sheet.body.character || {};
    check('its sheet loads, though no class can be loaded for it',
      sheet.status === 200 && c.class_id === 'notable:fixture-mayor', JSON.stringify({ s: sheet.status, id: c.class_id }));
    check('as a G.M.-only NPC at the book\'s level, holding the book\'s numbers',
      c.kind === 'npc' && c.level === 7 && c.attributes?.MA === 20 && c.hp_max === 41 && c.sdc_max === 30
        && c.ppe_max === 12 && c.combat?.attacks === 5 && c.combat?.parry === 3,
      JSON.stringify({ kind: c.kind, level: c.level, attrs: c.attributes, hp: c.hp_max, combat: c.combat }));
    check('with the book\'s skills at the book\'s figures',
      (c.skills || []).some((s) => s.name === 'Public Speaking' && s.pct === 85), JSON.stringify(c.skills));
    check('and its attacks and prose in the notes',
      /Fixture Pistol: 2D6 M\.D\./.test(c.notes || '') && /Magic: Knows two fixture spells/.test(c.notes || '')
        && /Horror Factor: 9/.test(c.notes || ''), String(c.notes).slice(0, 300));
    const hidden = await apiAs('stranger@example.com', 'GET', `/characters/${placed.body.id}`);
    check('and to anyone else it does not exist', hidden.status === 404, hidden.status);

    // One-way: the copy is the table's. Damage it and the book is untouched.
    await api('PATCH', `/characters/${placed.body.id}`, { hp_current: 10 });
    const again = (await api('GET', '/codex?section=notables')).body.notables.find((r) => r.slug === 'fixture-mayor');
    check('a change to the copy never reaches the book', again?.hp === 41, again?.hp);
    await api('DELETE', `/characters/${placed.body.id}`);
  }

  const cleaned = exec('notable-cleanup.sql', "DELETE FROM stat_attacks WHERE owner_slug = 'fixture-mayor';\n"
    + "DELETE FROM notable_npcs WHERE slug = 'fixture-mayor';\n");
  check('the notable NPC fixture is removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── Creatures from the books (migration 074, from-creature) ─────────────────
//
// A species prints DICE, and a G.M. rolls individuals from them. Two fixtures:
// one the grammar can roll, and one it cannot - which must be refused by name
// with nothing written, never rolled as a number the book did not print
// (decided 2026-09-17). Each individual's pools are checked against its OWN
// rolled attributes, which is the point of rolling attributes first.
{
  const exec = (name, sql) => {
    const file = join(state, name);
    writeFileSync(file, sql);
    return wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', file]);
  };
  const seeded = exec('creature-fixture.sql', [
    "INSERT INTO creatures (slug, name, category, system, playable, alignment, attributes,",
    "  hp, sdc, ppe, ar, horror_factor, combat, natural_abilities, source_book) VALUES",
    "  ('fixture-beast', 'Fixture Beast', 'monster', 'rifts', 1, 'Any',",
    '   \'{"IQ":"2D6","ME":"2D6 min 11","MA":"1D6","PS":"4D6","PP":"3D6","PE":"2D6","PB":"N/A","Spd":"2D6x10"}\',',
    "   'PE+20', 'P.E. x 10', '3D6', 5, 10, '{\"attacks\":3,\"dodge\":4}', 'Flies; sees in the dark.', 'fixture p.2'),",
    "  ('fixture-broken', 'Fixture Broken', 'monster', 'rifts', 0, 'Any',",
    '   \'{"IQ":"2D6"}\', \'2D6 on foot\', NULL, NULL, NULL, NULL, NULL, NULL, \'fixture p.3\');',
    "INSERT INTO stat_attacks (owner_kind, owner_slug, name, damage, is_mega_damage, sort) VALUES",
    "  ('creature', 'fixture-beast', 'Fixture Claws', '1D6 S.D.C.', 0, 0);",
    // S.D.C. by location (migration 095), written out of printed order so the
    // codex's ordering is what the check sees: the Head is printed second.
    "INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES",
    "  ('fixture-beast', 'Fixture Head', 'PE+5', NULL, 'destroying it kills the beast', 2),",
    "  ('fixture-beast', 'Fixture Body', '2D6x10', '1D6', NULL, 1);",
  ].join('\n'));
  check('a creature and its attack can be written to a database built from nothing',
    seeded.status === 0, cleanErr(seeded.stderr || ''));

  const index = await api('GET', '/codex?section=index');
  check('the codex counts the creatures', index.body.counts?.creatures >= 2, JSON.stringify(index.body.counts));
  const codex = await api('GET', '/codex?section=creatures');
  const row = (codex.body.creatures || []).find((r) => r.slug === 'fixture-beast');
  check('and serves one with its formulas decoded and its attacks folded in',
    row?.attributes?.PS === '4D6' && row?.attributes?.PB === 'N/A' && row?.hp === 'PE+20'
      && row?.combat?.attacks === 3 && row?.attacks?.[0]?.name === 'Fixture Claws', JSON.stringify(row).slice(0, 300));
  check('with its S.D.C. and M.D.C. by location folded in, in printed (ordinal) order',
    JSON.stringify(row?.locations) === JSON.stringify([
      { location: 'Fixture Body', sdc: '2D6x10', mdc: '1D6', note: null },
      { location: 'Fixture Head', sdc: 'PE+5', mdc: null, note: 'destroying it kills the beast' },
    ]), JSON.stringify(row?.locations));
  const unrollable = (codex.body.creatures || []).filter((r) => !r.slug.startsWith('fixture-'))
    .flatMap((r) => creatureFormulaGaps(r).map((g) => `${r.slug} ${g.field}: ${g.formula}`));
  check('every creature in the catalog has only formulas the grammar can roll',
    unrollable.length === 0, unrollable.slice(0, 6).join('; '));
  const locGap = creatureFormulaGaps({ attributes: {}, locations: [{ location: 'Tail', sdc: 'a lot' }] });
  check('and a location formula outside the grammar is a gap like any other',
    locGap.length === 1 && locGap[0].field === 'locations.Tail.sdc', JSON.stringify(locGap));

  const roll = (body, who = null) => (who
    ? apiAs(who, 'POST', `/campaigns/${campaignId}/npcs/from-creature`, body)
    : api('POST', `/campaigns/${campaignId}/npcs/from-creature`, body));
  const barred = await roll({ slug: 'fixture-beast' }, 'stranger@example.com');
  check('only the campaign\'s G.M. can roll creatures', barred.status === 403, barred.status);
  const unknown = await roll({ slug: 'nothing-like-it' });
  check('an unknown species is a 404', unknown.status === 404, unknown.status);
  const tooMany = await roll({ slug: 'fixture-beast', count: 13 });
  check('and more than twelve at once is a 400', tooMany.status === 400, tooMany.status);

  const before = (await api('GET', `/characters?campaign_id=${campaignId}`)).body.characters?.length;
  const broken = await roll({ slug: 'fixture-broken', count: 2 });
  const after = (await api('GET', `/characters?campaign_id=${campaignId}`)).body.characters?.length;
  check('a formula outside the grammar is refused by name, not rolled as something else',
    broken.status === 422 && broken.body.field === 'hp' && /2D6 on foot/.test(broken.body.error || ''),
    JSON.stringify(broken.body));
  check('and nothing is placed when it is', before === after, `${before} -> ${after}`);

  const placed = await roll({ slug: 'fixture-beast', count: 3 });
  const made = placed.body.characters || [];
  check('the G.M. rolls three at once, numbered',
    placed.status === 201 && made.map((c) => c.name).join('|') === 'Fixture Beast 1|Fixture Beast 2|Fixture Beast 3',
    JSON.stringify(placed.body));
  const sheets = [];
  for (const m of made) sheets.push((await api('GET', `/characters/${m.id}`)).body.character || {});
  const inRange = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  check('each sheet loads as a G.M.-only NPC of the species',
    sheets.length === 3 && sheets.every((c) => c.kind === 'npc' && c.class_id === 'creature:fixture-beast'
      && c.bio?.race === 'Fixture Beast'), JSON.stringify(sheets.map((c) => [c.kind, c.class_id, c.bio])));
  check('with every attribute inside its dice, a floored one never under its floor, and the one it lacks as null',
    sheets.every((c) => inRange(c.attributes?.PS, 4, 24) && inRange(c.attributes?.MA, 1, 6)
      && inRange(c.attributes?.ME, 11, 12)
      && inRange(c.attributes?.Spd, 20, 120) && c.attributes?.Spd % 10 === 0 && c.attributes?.PB === null),
    JSON.stringify(sheets.map((c) => c.attributes)));
  check('and each pool rolled from its OWN attributes',
    sheets.every((c) => c.hp_max === c.attributes.PE + 20 && c.sdc_max === c.attributes.PE * 10
      && inRange(c.ppe_max, 3, 18) && c.mdc_max == null),
    JSON.stringify(sheets.map((c) => ({ PE: c.attributes?.PE, hp: c.hp_max, sdc: c.sdc_max, ppe: c.ppe_max }))));
  check('its attacks and abilities in the notes',
    sheets.every((c) => /Fixture Claws: 1D6 S\.D\.C\./.test(c.notes || '') && /Natural abilities: Flies/.test(c.notes || '')
      && /Horror Factor: 10/.test(c.notes || '')), String(sheets[0]?.notes).slice(0, 300));
  // Each location's formula rolled for THIS individual (the Head's names P.E.),
  // written into the notes as "Location: value", in printed order. Not live
  // pools: per-location damage tracking was not taken (ruling 2026-12-20).
  const locs = (c) => {
    const m = /By location:\n((?:.+\n?)+)/.exec(c.notes || '');
    return m ? m[1].trim().split('\n') : [];
  };
  check('and each location rolled for that individual, into the notes as "Location: value" in printed order',
    sheets.length === 3 && sheets.every((c) => {
      const lines = locs(c);
      const body = /^- Fixture Body: (\d+) S\.D\.C\., (\d+) M\.D\.C\.$/.exec(lines[0] || '');
      return lines.length === 2 && body && inRange(+body[1], 20, 120) && +body[1] % 10 === 0
        && inRange(+body[2], 1, 6)
        && lines[1] === `- Fixture Head: ${c.attributes.PE + 5} S.D.C. (destroying it kills the beast)`;
    }), JSON.stringify(sheets.map((c) => ({ PE: c.attributes?.PE, locations: locs(c) }))));
  if (made[0]) {
    const hidden = await apiAs('stranger@example.com', 'GET', `/characters/${made[0].id}`);
    check('and to anyone else a creature does not exist', hidden.status === 404, hidden.status);
  }
  for (const m of made) await api('DELETE', `/characters/${m.id}`);

  const cleaned = exec('creature-cleanup.sql', "DELETE FROM creature_locations WHERE creature_slug IN ('fixture-beast', 'fixture-broken');\n"
    + "DELETE FROM stat_attacks WHERE owner_kind = 'creature' AND owner_slug IN ('fixture-beast', 'fixture-broken');\n"
    + "DELETE FROM creatures WHERE slug IN ('fixture-beast', 'fixture-broken');\n");
  check('the creature fixtures are removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── Splicers' Bio-E enhancements in the Codex (migration 101) ───────────────
//
// Shown before any builder offers them (Splicers survey Q2, 2026-12-20). The
// rows are written out of the book's group order (melee, then defense, then
// sensory), so the order the route sends is the route's own. `requires` and
// `replaces` are slugs in the table and must arrive as names; one names a slug
// no row holds, which must say so rather than pass for a name.
{
  const exec = (name, sql) => {
    const file = join(state, name);
    writeFileSync(file, sql);
    return wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', file]);
  };
  const seeded = exec('bio-e-fixture.sql', [
    "INSERT INTO bio_e_items (slug, name, grp, cost, step_cost, cap, unit, constructs, metabolisms,",
    "  requires, replaces, damage, description, source_book, page) VALUES",
    "  ('fixture-bio-claws', 'Fixture Claws', 'melee', 15, NULL, NULL, NULL, '[\"host-armor\"]', NULL,",
    "   '[\"fixture-bio-armor\",\"fixture-bio-gone\"]', 'fixture-bio-eyes', '2D6 M.D.', 'Fixture claws.', 'Splicers p.97', 97),",
    "  ('fixture-bio-armor', 'Fixture Armor', 'defense', 5, 5, 10, 'per 10 M.D.C.', NULL, '{\"except\":[\"fixture\"]}',",
    "   NULL, NULL, NULL, NULL, 'Splicers p.80', 80),",
    "  ('fixture-bio-eyes', 'Fixture Eyes', 'sensory', 10, NULL, NULL, NULL, NULL, NULL,",
    "   NULL, NULL, NULL, NULL, 'Splicers p.78', 78);",
  ].join('\n'));
  check('Bio-E enhancements can be written to a database built from nothing',
    seeded.status === 0, cleanErr(seeded.stderr || ''));

  const index = await api('GET', '/codex?section=index');
  const codex = await api('GET', '/codex?section=bio-e');
  const rows = codex.body?.['bio-e'] || [];
  check('the codex serves Bio-E enhancements as a section, and counts them',
    codex.status === 200 && index.body.counts?.['bio-e'] === rows.length && rows.length >= 3,
    `${codex.status}; index ${index.body.counts?.['bio-e']}, section ${rows.length}`);
  // Grouped: each group is one run, and the runs are in the book's order.
  const order = ['sensory', 'defense', 'anatomical', 'limb', 'legs', 'flight', 'tail', 'melee',
    'ranged', 'light-cell', 'ranged-upgrade'];
  const runs = rows.map((r) => r.grp).filter((g, i, a) => g !== a[i - 1]);
  check('grouped by the book\'s group, each group once and in the order Splicers prints them',
    new Set(runs).size === runs.length && runs.every((g, i) => i === 0 || order.indexOf(g) > order.indexOf(runs[i - 1]))
      && rows.filter((r) => r.slug.startsWith('fixture-bio-')).map((r) => r.slug).join() === 'fixture-bio-eyes,fixture-bio-armor,fixture-bio-claws',
    runs.join(', '));
  const claws = rows.find((r) => r.slug === 'fixture-bio-claws');
  const armor = rows.find((r) => r.slug === 'fixture-bio-armor');
  check('with its cost, step and cap as stored, for the page to print',
    armor?.cost === 5 && armor?.step_cost === 5 && armor?.cap === 10 && armor?.unit === 'per 10 M.D.C.'
      && claws?.step_cost === null && claws?.cap === null, JSON.stringify(armor));
  check('and what it requires and replaces by NAME, a slug no row holds named as missing',
    JSON.stringify(claws?.requires) === JSON.stringify([{ slug: 'fixture-bio-armor', name: 'Fixture Armor' },
      { slug: 'fixture-bio-gone', name: null }])
      && JSON.stringify(claws?.replaces) === JSON.stringify({ slug: 'fixture-bio-eyes', name: 'Fixture Eyes' })
      && armor?.replaces === null && JSON.stringify(armor?.requires) === '[]',
    JSON.stringify({ requires: claws?.requires, replaces: claws?.replaces }));
  check('its JSON decoded, filed under Splicers and its book, its text along',
    JSON.stringify(claws?.constructs) === '["host-armor"]' && JSON.stringify(armor?.metabolisms) === '{"except":["fixture"]}'
      && claws?.system === 'splicers' && claws?.book === 'splicers' && claws?.description === 'Fixture claws.',
    JSON.stringify({ constructs: claws?.constructs, system: claws?.system, book: claws?.book }));

  const cleaned = exec('bio-e-cleanup.sql', "DELETE FROM bio_e_items WHERE slug LIKE 'fixture-bio-%';\n");
  check('the Bio-E fixtures are removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// UI-AUDIT F52: the table's rest rates live on the campaign, set by its G.M.
// A zero is dropped, a pool that is not one is refused, and null clears.
{
  const setRates = await api('PATCH', `/campaigns/${campaignId}`, { rest_rates: { hp: 2, ppe: 5, isp: 0 } });
  check('a GM can set the campaign\'s rest rates', setRates.status === 200, setRates.body);
  const camp = await api('GET', `/campaigns/${campaignId}`);
  check('and they are stored without the zero',
    camp.body.campaign?.rest_rates === JSON.stringify({ hp: 2, ppe: 5 }), camp.body.campaign?.rest_rates);
  const inCamp = (await api('GET', `/characters?campaign_id=${campaignId}`)).body.characters?.[0];
  if (inCamp) {
    const sheet = await api('GET', `/characters/${inCamp.id}`);
    check('and a sheet in that campaign receives them, decoded',
      sheet.body.character?.campaign_rest_rates?.hp === 2 && sheet.body.character?.campaign_rest_rates?.ppe === 5,
      JSON.stringify(sheet.body.character?.campaign_rest_rates));
  }
  const badPool = await api('PATCH', `/campaigns/${campaignId}`, { rest_rates: { stamina: 3 } });
  check('a rate for something that is not a pool is refused', badPool.status === 400, badPool.status);
  const cleared = await api('PATCH', `/campaigns/${campaignId}`, { rest_rates: null });
  const after = await api('GET', `/campaigns/${campaignId}`);
  check('and null clears them', cleared.status === 200 && after.body.campaign?.rest_rates === null,
    after.body.campaign?.rest_rates);
}

// ── creation-time validation (the audit's F2) ───────────────────────────────
// The powers a character is created holding get the boundary level-up picks
// always had; pool maxima and attributes get advisory range checks that
// surface in the admin audit rather than blocking anything.
{
  const llw = classes.body.classes.find((c) => c.id === 'ley-line-walker');
  check('the Ley Line Walker is available to craft against', !!llw, 'no ley-line-walker');
  const allowedLevels = new Set(llw?.magic?.spell_levels_allowed || []);
  const auto = new Set((llw?.magic?.spells || []).map((n) => String(n).toLowerCase()));
  const usable = (s) => (!s.system || s.system === 'rifts' || s.system === 'both')
    && !auto.has(String(s.name).toLowerCase());
  // Legal means inside the level cap AND outside every spell tradition: the
  // walker states no spell_traditions_allowed, so a warlock or ocean spell at
  // level 1-4 is refused (BOOK-INGEST-AUDIT F57). Before F57 this pool was
  // levels only, and its first two picks were warlock spells.
  const inCap = catalogs.body.spells.filter((s) => usable(s) && allowedLevels.has(s.level) && !s.tradition);
  const foreign = catalogs.body.spells.find((s) => usable(s) && allowedLevels.has(s.level) && s.tradition);
  const overCap = catalogs.body.spells.find((s) => usable(s) && s.level > Math.max(...allowedLevels));
  const spell = (s) => ({ type: 'spell', name: s.name, level: s.level, cost: s.ppe });
  const base = (extra) => ({
    campaign_id: campaignId, class_id: 'ley-line-walker',
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' }, ...extra,
  });

  const starting = Number(llw?.magic?.spells_starting) || 0;
  const over = await api('POST', '/characters',
    base({ name: 'Greedy Caster', powers: inCap.slice(0, starting + 1).map(spell) }));
  check('one spell over the starting allowance is refused',
    over.status === 422 && over.body.violations?.some((v) => v.rule === 'power_count'),
    JSON.stringify(over.body).slice(0, 250));

  const high = await api('POST', '/characters',
    base({ name: 'Overreaching Caster', powers: [spell(overCap)] }));
  check('a spell above the allowed levels is refused',
    high.status === 422 && high.body.violations?.some((v) => v.rule === 'power_level_cap'),
    JSON.stringify(high.body).slice(0, 250));

  const fake = await api('POST', '/characters',
    base({ name: 'Inventive Caster', powers: [{ type: 'spell', name: 'Spell Of My Own Devising' }] }));
  check('a spell the catalog does not hold is refused',
    fake.status === 422 && fake.body.violations?.some((v) => v.rule === 'power_unknown'),
    JSON.stringify(fake.body).slice(0, 250));

  // The server refuses what the picker hides (BOOK-INGEST-AUDIT F57): a
  // warlock spell inside the walker's levels is a tradition it does not allow.
  check('the catalog carries a tagged spell inside the walker\'s levels', !!foreign, 'no tagged spell at levels 1-4');
  const foreignPick = foreign && await api('POST', '/characters',
    base({ name: 'Borrowing Caster', powers: [spell(foreign)] }));
  check('a spell from a tradition the class does not allow is refused',
    foreignPick?.status === 422 && foreignPick.body.violations?.some((v) => v.rule === 'power_tradition'),
    JSON.stringify(foreignPick?.body).slice(0, 250));

  const legit = await api('POST', '/characters',
    base({ name: 'Honest Caster', powers: inCap.slice(0, Math.min(2, starting)).map(spell),
           pools: { hp: 9999, ppe: 20 } }));
  check('a legal pick within the allowance still creates',
    legit.status === 201, JSON.stringify(legit.body).slice(0, 250));

  // The description of a power the character HOLDS rides with the character,
  // so the sheet can open it in place with no second request at a table. Data
  // scripts write descriptions for some spells and not others, so which held
  // spell has text is the catalog's business and changes with it. This sets
  // both cases through the admin route instead: text on the first held spell,
  // none on the second. Writing them after the character was made also proves
  // the join is live rather than a snapshot taken at creation.
  if (legit.status === 201) {
    const [held, bare] = inCap.slice(0, Math.min(2, starting));
    const before = await api('GET', `/characters/${legit.body.id}`);
    check('a character carries a power_descriptions map',
      before.status === 200 && before.body.power_descriptions
      && typeof before.body.power_descriptions === 'object',
      Object.keys(before.body || {}).join(', '));

    if (held) {
      const rows = await api('GET', '/catalogs/rows?catalog=spells');
      const row = (rows.body.rows || []).find((r) => r.name === held.name);
      const text = 'A test description, written by the regression suite.';
      const wrote = await api('PATCH', `/catalogs/rows?catalog=spells&id=${row?.id}`, { description: text });
      check('a spell can be given description text', wrote.status === 200, wrote.body);

      // The second held spell is left with no text on purpose: without one, no
      // held power is certain to lack text and the absence check cannot fail.
      const bareId = (rows.body.rows || []).find((r) => r.name === bare?.name)?.id;
      const blanked = await api('PATCH', `/catalogs/rows?catalog=spells&id=${bareId}`, { description: '' });
      const reread = await api('GET', '/catalogs/rows?catalog=spells');
      const bareRow = (reread.body.rows || []).find((r) => r.id === bareId);
      check('a second held spell is left with no description text',
        blanked.status === 200 && !!bareRow && !bareRow.description
        && (before.body.character?.powers || []).some((p) => p.name === bare.name),
        `${bare?.name}: ${JSON.stringify(blanked.body)}`);

      const after = await api('GET', `/characters/${legit.body.id}`);
      check('and a character holding that spell is sent the text',
        after.body.power_descriptions?.[held.name.toLowerCase()] === text,
        JSON.stringify(after.body.power_descriptions || {}).slice(0, 200));
      check('keyed by the lowercased name the character holds',
        Object.keys(after.body.power_descriptions || {}).every((k) => k === k.toLowerCase()),
        Object.keys(after.body.power_descriptions || {}).join(', '));
      // A power the catalog has no text for is ABSENT rather than present and
      // empty — the sheet decides whether a row is expandable on that.
      check('and a power with no text is absent rather than empty',
        !Object.values(after.body.power_descriptions || {}).some((v) => !v),
        JSON.stringify(after.body.power_descriptions || {}).slice(0, 200));
      const map = after.body.power_descriptions || {};
      check('the held spell with no text has no key, beside the one that has text',
        !!bare && !Object.hasOwn(map, bare.name.toLowerCase())
        && map[held.name.toLowerCase()] === text,
        `${bare?.name}: ${JSON.stringify(map).slice(0, 200)}`);
    }
  }

  // Out-of-range pools and over-ceiling attributes create fine FOR THE GM —
  // dev@localhost made this campaign, and a GM ruling beats a computed number
  // — and the audit below is where the warnings surface. 'Honest Caster'
  // above (hp 9999, created 201) is the GM half of the pool tolerance.
  const strong = await api('POST', '/characters',
    base({ name: 'Implausibly Strong', attributes: { ...attrs, PS: 45 } }));
  check('an attribute above its dice ceiling still creates',
    strong.status === 201, JSON.stringify(strong.body).slice(0, 250));

  // The pool hard cap (F2 follow-up): the same impossible maximum that the GM
  // may assert refuses anyone else. player2 is already a member (the join-gate
  // section seated them), so the gate is not what refuses here.
  const inflated = await apiAs('player2@example.com', 'POST', '/characters',
    base({ name: 'Inflated Chair', pools: { hp: 9000 } }));
  check('a non-GM creator with an impossible pool maximum is refused',
    inflated.status === 422 && inflated.body.violations?.some((v) => v.rule === 'pool_out_of_range'),
    JSON.stringify(inflated.body).slice(0, 250));
}

const audit = await api('GET', '/admin/audit');
check('the admin audit runs', audit.status === 200, audit.body);
// This used to read `audit.body.characters`, a field the response has never
// had, and so asserted nothing at all. The response's own vocabulary:
// `blocked` counts characters with violations, and warnings surface offenders
// without blocking anyone.
check('and no character in a fresh database would be refused on save',
  audit.status === 200 && audit.body.blocked === 0,
  JSON.stringify(audit.body.offenders || []).slice(0, 300));
check('the audit surfaces the out-of-range pool as a warning',
  (audit.body.by_rule?.pool_out_of_range || 0) >= 1, JSON.stringify(audit.body.by_rule));
check('and the over-ceiling attribute',
  (audit.body.by_rule?.attribute_above_ceiling || 0) >= 1, JSON.stringify(audit.body.by_rule));

}  // end of the `play` block opened before [5/7]

// Step [7/7] is SIXTEEN sibling `{ ... }` blocks, not one - each a scope so
// two groups can both call a local `classes` without colliding. That matters
// here for one reason: an `if` wrapped around the first of them guards ONLY
// the first, and the other fifteen keep running. That is exactly the bug this
// flag shipped with for an hour, and the flagless run cannot see it - every
// block runs either way, so all 666 checks pass and the suite looks fine. It
// took running `--upto setup` and reading a FAIL to find it. The `if` below
// therefore opens here and closes after the LAST block, near the summary.
//
// It is gated LAST and only last. This step reads the character that [5/7]
// filled - see the `--upto` block at the top for the check that would quietly
// change meaning if [5/7] were skipped under it - so `data` is reachable only
// when `play` has run. `runs()` is a prefix test, which is what makes that
// true by construction rather than by anyone remembering it.
if (runs('data')) {
console.log('\n' + '[7/7] Checks that only a database can make');
{
  const readme = readFileSync(join(appDir, 'README.md'), 'utf8');

  const listed = await api('GET', '/classes');
  const classes = (listed.body.classes || []);
  check('the class list is readable for counting', classes.length > 0, listed.body);

  // An M.D.C. being tracks M.D.C. INSTEAD of hit points, so its silence is a
  // statement and the core-rules default deliberately skips it.
  let silent = 0;
  for (const c of classes) {
    if (c.mdc_base != null) continue;
    if (c.hit_points_base == null) silent++;
  }

  // A class that prints no S.D.C. formula rolls the core 3D6 or 1D6 by its own
  // `men_of_arms` line (since 2026-09-25; a map in compose.js before). Smoke
  // reads the line out of the data scripts' TEXT; this reads what a database
  // built from nothing actually serves, which is the only place a later script
  // that rewrites a whole markdown and drops the line would show.
  // A staged class (the Chiang-Ku Dragon's hatchling and adult) states its pool
  // per stage in `variants`, so it prints a formula even though the base row
  // does not: smoke's text reading counts it the same way.
  const stagesState = (c) => Object.values(c.variants || {})
    .some((v) => v && (v.sdc_base != null || v.mdc_base != null));
  const unclassified = classes.filter((c) => c.mdc_base == null && c.sdc_base == null
    && !stagesState(c) && typeof c.men_of_arms !== 'boolean');
  check('every published class that prints no S.D.C. formula says whether it is a man of arms',
    unclassified.length === 0, unclassified.map((c) => c.id).join(', '));

  // The README says ABOUT HALF, in words, since 2026-09-24. It used to state
  // both numbers ("one-hundred-and-seventy-one of three-hundred-and-forty-nine"),
  // parsed as words and pinned exactly, so every class import edited that line.
  // Two book sessions in parallel then conflicted on it, and the second to merge
  // was wrong until rebased. The claim that matters is the proportion: silence
  // is the COMMON path, not an edge case. So the sentence says that, and this
  // holds it to a band wide enough that one book cannot cross it by accident.
  check('the README still says about half of the published classes state no hit point formula',
    /About half of the published classes state no hit point/.test(readme), 'the sentence changed shape');
  const silentShare = silent / classes.length;
  check('and it is still about half (between 35% and 65%)',
    silentShare >= 0.35 && silentShare <= 0.65,
    `${silent} of ${classes.length} (${Math.round(silentShare * 100)}%) - reword the README sentence if the share has moved`);

  // Every named spell list must still resolve, or the README's "all 34 resolve
  // now" becomes the next stale claim.
  //
  // WIDENED FOR RETRO-AUDIT R20, in the PR that renamed eight spells. This loop
  // used to walk TWO class ids - shifter and ley-line-rifter - so the eleven
  // classes carrying 134 elemental spell citations sat outside it entirely, and
  // renaming a Warlock spell could break every Warlock in the catalog without
  // turning this red. It now walks every published class.
  //
  // The per-class fetch went with it. `GET /classes` already returns fully
  // parsed classes - `names=1` is the roster variant - so the extra request per
  // id was re-fetching what was already in hand.
  //
  // THE LIST KEYS ARE NOT GUESSED. `parser.js` deliberately does not enumerate
  // the magic block's keys, so they were measured off the corpus instead: three
  // keys hold names a class DRAWS FROM - spell_lists.<level> (4,850 names),
  // spells_from (182) and spells_per_level_from (71). `magic.spells` also holds
  // names but is a different question - what a class is GIVEN, not what it may
  // draw from - and folding it in here would quietly change what this check
  // asserts.
  const catalogs = await api('GET', '/catalogs');
  const norm = (x) => String(x).toLowerCase().replace(/&/g, 'and')
    .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const exact = (x) => String(x).toLowerCase();
  const haveSpell = new Set((catalogs.body.spells || []).map((r) => norm(r.name)));
  const haveSpellExact = new Set((catalogs.body.spells || []).map((r) => exact(r.name)));

  let unresolved = [], inexact = [], spellNamesSeen = 0, classesWithLists = 0;
  for (const cls of classes) {
    if (!cls || !cls.magic) continue;
    const lists = { ...(cls.magic.spell_lists || {}) };
    if (cls.magic.spells_per_level_from) lists.spells_per_level_from = cls.magic.spells_per_level_from;
    if (cls.magic.spells_from) lists.spells_from = cls.magic.spells_from;
    if (!Object.keys(lists).length) continue;
    classesWithLists++;
    for (const [listName, list] of Object.entries(lists)) {
      for (const n of (Array.isArray(list) ? list : [])) {
        if (typeof n !== 'string') continue;
        spellNamesSeen++;
        if (!haveSpell.has(norm(n))) unresolved.push(cls.id + '/' + listName + ': ' + n);
        else if (!haveSpellExact.has(exact(n))) inexact.push(cls.id + '/' + listName + ': ' + n);
      }
    }
  }
  check('every named spell list resolves against the catalog',
    unresolved.length === 0, unresolved.slice(0, 6).join('; '));

  // AND ON THE NAME THE APP ACTUALLY COMPARES. norm() folds & to "and" and
  // strips punctuation, which is LOOSER than every path that resolves a spell
  // citation for real: catalogs.js sends plain names, app.js filters a class's
  // named list by exact lowercased name, and loadPowerCatalog matches NOCASE.
  // None of them sees catalog_redirects. So a citation differing from the
  // catalog only in punctuation would pass the check above and still 422 a
  // level-up confirm in both directions. That gap is what R20's premise audit
  // found.
  //
  // BOTH CHECKS WERE PROVED BY MAKING THEM FAIL, one case each, and the first
  // case chosen was wrong in a way worth recording: reverting one citation to
  // "Fire: Heat Object/Boil Water" turned the NORMALISED check red, not this
  // one, because norm() maps & to the WORD "and" rather than deleting it - so
  // "object and boil" and "object boil" do not collide after all. What only
  // this check sees is punctuation norm() strips outright: dropping the colon
  // from "Water: Swim as a Fish: Superior" left the check above green and this
  // one red, across all seven of that class's cumulative level lists.
  check('and resolves on the EXACT name the app compares, not a normalised one',
    inexact.length === 0, inexact.slice(0, 6).join('; '));

  // A check that examined nothing would pass both of the above. These floors are
  // MEASURED: 18 published classes carry a draw-from list and the three keys
  // hold 5,103 names between them. The first version of this line said 25
  // classes, reasoning from the 40 that carry a magic block - and went red on
  // its own first run, which is the whole argument for asserting a floor rather
  // than trusting that the loop found something. Set under the real figures so
  // adding a caster does not turn it red.
  check('and it examined enough of the corpus to mean anything',
    classesWithLists >= 15 && spellNamesSeen >= 4500,
    classesWithLists + ' classes with lists, ' + spellNamesSeen + ' names seen');

  // -- every only/except name must match a real skill row --------------------
  //
  // js/parser.js matches a restriction against the skill name as a raw
  // normalised string, and it runs in the BROWSER, where catalog_redirects is
  // not available - catalogs.js never sends it. So a restriction naming a row
  // that does not exist fails silently, in whichever direction is worse:
  //
  //   except: ["X"]  ->  excludes nothing, the class grants MORE than the book
  //   only:   ["X"]  ->  narrows to nothing, the class grants nothing
  //
  // The Shifter shipped that way: it excluded "Military: Jet Fighters" while
  // the catalog row was "Jet Fighters", so the exclusion excluded nothing and
  // the Shifter could take a skill the book denies it. Nothing reported it.
  const skillNames = new Set((catalogs.body.skills || []).map((r) => norm(r.name)));
  const dead = [];
  for (const c of classes) {
    const groups = [
      ...(c.skills?.occ_skills || []),
      c.skills?.occ_related_skills,
      c.skills?.secondary_skills,
    ].filter(Boolean);
    // Restrictions ride on the CATEGORY entries as well as the group: a
    // category is either a plain string or an object carrying only/except.
    const entries = [];
    for (const g of groups) {
      entries.push(g);
      for (const cat of (Array.isArray(g.categories) ? g.categories : [])) {
        if (cat && typeof cat === 'object') entries.push(cat);
      }
    }
    for (const e of entries) {
      for (const key of ['only', 'except']) {
        for (const n of (Array.isArray(e[key]) ? e[key] : [])) {
          if (!skillNames.has(norm(n))) dead.push(`${c.id} ${key}: "${n}"`);
        }
      }
    }
  }

  // Two are deliberate and documented: the Priest of Light names W.P. Siege and
  // W.P. Large Axes ahead of those rows existing, and says so in its own note.
  // They activate by themselves when the rows arrive. The audit floor is two,
  // not zero - so this pins the NAMES, not just the count, and a third dead
  // restriction fails the run.
  //
  // It was three. W.P. Lance was the third, and add-knight-class.sql created
  // that row - so the placeholder did exactly what the note said it would and
  // stopped being dead. The floor comes down with it: leaving it at three would
  // mean the suite went red for a placeholder resolving, which is the outcome
  // the design was aiming at.
  const ALLOWED = new Set(['W.P. Siege', 'W.P. Large Axes']);
  const unexpected = dead.filter((d) => ![...ALLOWED].some((a) => d.includes(`"${a}"`)));
  check('every skill restriction names a skill that exists',
    unexpected.length === 0, unexpected.slice(0, 8).join('; '));
  check('and the two documented placeholders are still the only exceptions',
    dead.length === unexpected.length + 2,
    `${dead.length} dead, ${unexpected.length} unexpected`);

  // -- who has an MOS, and how many packages ---------------------------------
  //
  // A count in a comment goes stale silently, and both written records of this
  // one were wrong at once: parser.js said the Technical Officer offered five
  // where it offers seven, and the README said the Robot Pilot offered two
  // where it had NONE - it carried its packages as GM prose plus a note saying
  // the schema could not hold them, which it could.
  //
  // This lives here rather than in smoke.mjs because the answer is a property
  // of the COMPOSED class, and the Merc Soldier's and Robot Pilot's arrive by
  // correction rather than at import: no single file has the answer.
  //
  // THE PINS LIVE IN THE SURVEYS since 2026-09-25: one `**MOS:**` line in
  // each book that prints an MOS class, `<class-id> <packages>[ choose <n>]`
  // (scripts/book-rows-lib.mjs parseMosLine), with the page reasoning beside
  // it. They were two literals here, which every book with an MOS class
  // edited, so two book sessions in parallel conflicted on them.
  //
  // `packages` is how many MOS options the class offers; `choose` is how many
  // it GRANTS, the half that did nothing before BOOK-INGEST-AUDIT F82. Pinned
  // separately: a class offering the right list and granting the wrong number
  // is the exact failure F82 describes, and it is invisible in a composed class.
  const MOS_PACKAGES = {};
  const MOS_CHOOSE = {};
  {
    const surveyDir = join(appDir, 'docs', 'surveys');
    const unparsed = [];
    for (const f of readdirSync(surveyDir).filter((x) => x.endsWith('.md') && x !== 'README.md')) {
      const pins = parseMosLine(readFileSync(join(surveyDir, f), 'utf8'));
      if (pins === null) { unparsed.push(f); continue; }
      for (const [id, pin] of Object.entries(pins)) {
        MOS_PACKAGES[id] = pin.packages;
        if (pin.choose !== null) MOS_CHOOSE[id] = pin.choose;
      }
    }
    check('every survey MOS line parses', unparsed.length === 0,
      unparsed.join(', ') + ' - expected <class-id> <packages>[ choose <n>], comma-separated');
    check('and the surveys pin some MOS classes', Object.keys(MOS_PACKAGES).length > 0);
    // The loop below makes one check per class in MOS_CHOOSE, so an empty map
    // would make none and stay green. The line above reads the other map. A
    // floor and not a pin: 47 classes on 2026-12-29.
    const chosen = Object.keys(MOS_CHOOSE).length;
    check('and at least 30 of them say how many programs they grant', chosen >= 30, `found ${chosen}`);
  }
  for (const [id, want] of Object.entries(MOS_CHOOSE)) {
    const cls = classes.find((c) => c.id === id);
    check(`${id} grants ${want} skill program${want === 1 ? '' : 's'}`,
      cls?.skills?.mos?.choose === want, `found ${cls?.skills?.mos?.choose}`);
  }
  // And it actually COMPOSES that way, which is the thing `choose` could not do
  // before F82 and the reason the counts above are not enough on their own: a
  // class may declare four and grant one, which is exactly what every class
  // with an MOS did until 2026-09-14.
  {
    const doc = classes.find((c) => c.id === 'hu-edu-doctorate');
    const mut = classes.find((c) => c.id === 'hu-mutants');
    if (doc && mut) {
      const nameCount = (c) => (c.skills.occ_skills || []).filter((e) => e.name).length;
      const bare = composeClass({ rcc: mut, occ: doc, character: {} });
      const four = composeClass({ rcc: mut, occ: doc,
        character: { mos: ['communications', 'computer', 'medical', 'science'] } });
      // 8 Communications + 2 Computer + 4 Medical (Medical Doctor included at
      // this level) + 1 Science = 15 on top of the three automatic skills.
      check('a Doctorate composes all FOUR chosen programs, not one',
        nameCount(four) - nameCount(bare) === 15,
        `added ${nameCount(four) - nameCount(bare)} named skills`);
      check('and Medical Doctor is among them - only Masters and Doctorate get it',
        (four.skills.occ_skills || []).some((e) => e.name === 'Medical Doctor'));
      // The percentage is THIS BOOK's, not the catalog's. Computer Operation is
      // 60% in Heroes Unlimited and 40% in the catalog; +35% educational bonus
      // makes 95. A 75 here would mean the catalog's number leaked in.
      const co = (four.skills.occ_skills || []).find((e) => e.name === 'Computer Operation');
      check("and carries the book's own percentage, not the catalog's",
        co?.base === 95, `Computer Operation base ${co?.base}`);
      // The stored form and the pre-F82 form both still read.
      const asText = composeClass({ rcc: mut, occ: doc,
        character: { mos: '["communications","computer","medical","science"]' } });
      check('the JSON-text form characters.mos stores composes identically',
        nameCount(asText) === nameCount(four));
      const one = composeClass({ rcc: mut, occ: doc, character: { mos: 'computer' } });
      check('and a bare pre-F82 string still grants its one package',
        nameCount(one) - nameCount(bare) === 2);
    }
  }
  for (const [id, want] of Object.entries(MOS_PACKAGES)) {
    const cls = classes.find((c) => c.id === id);
    check(`${id} still exists`, !!cls);
    const opts = cls?.skills?.mos?.options;
    check(`and offers ${want} MOS packages`, Array.isArray(opts) && opts.length === want,
      `found ${opts ? opts.length : 'no mos block'}`);
    // Every package has to grant something, or choosing it is a no-op the
    // player cannot tell apart from choosing nothing.
    check('and every one of them grants at least one skill',
      (opts || []).every((o) => Array.isArray(o.skills) && o.skills.length > 0),
      (opts || []).filter((o) => !o.skills?.length).map((o) => o.id).join(', '));
  }
  // Nothing else may claim an MOS the list does not know about.
  const withMos = classes.filter((c) => c.skills?.mos).map((c) => c.id).sort();
  check('and no other class has one',
    withMos.join() === Object.keys(MOS_PACKAGES).sort().join(),
    'classes with an MOS: ' + withMos.join(', ') + ' - a class with an MOS block needs its pin on the **MOS:** line of its book survey');

  // -- totems (BOOK-INGEST-AUDIT F56) ----------------------------------------
  //
  // The nine Spirit West O.C.C.s that pick a totem carry the key - the Totem
  // Warrior alone with powers - and nothing else claims one. The Elemental
  // Shaman picks an ELEMENT (printed 65) and must not be among them.
  const TOTEM_CLASSES = ['animal-shaman', 'fetish-shaman', 'healing-shaman', 'mask-shaman',
    'mystic-warrior', 'paradox-shaman', 'plant-shaman', 'totem-warrior', 'tribal-warrior'];
  const withTotem = classes.filter((c) => c.totem).map((c) => c.id).sort();
  check('exactly the nine Spirit West classes pick a totem',
    withTotem.join() === TOTEM_CLASSES.join(), 'classes with a totem: ' + withTotem.join(', '));
  check('and only the Totem Warrior sees its powers',
    classes.filter((c) => c.totem?.powers === true).map((c) => c.id).join() === 'totem-warrior');

  // -- mega-damage conversion (BOOK-INGEST-AUDIT F62) -------------------------
  //
  // The Totem Warrior's supernatural P.E. turns its S.D.C. and hit points into
  // one M.D.C. total, permanently. The Psycho-Stalker's conversion is temporary
  // and the Spirit Warrior's rides on two of its realms (F64), so neither may
  // carry the class-wide flag.
  // The Spirit Host (Rifts China 2, printed 70) is the second: its hit points
  // and S.D.C. become M.D.C. in its half-animal form, which the book calls its
  // natural and most comfortable one, and its totems add M.D.C. on top. It
  // reverts only when it chooses mortal form, so it is the Totem Warrior's case
  // and not the Psycho-Stalker's.
  // The Blood Warrior (Megaverse in Flames, printed 88-91) is the third: his
  // demonic link makes him a minor supernatural being whose hit points and
  // S.D.C. become M.D.C., with no form or duration that reverts it. Losing his
  // master halves that M.D.C.; it does not undo the conversion.
  // The five flesh-and-blood Tarlok classes of Skraypers (Tarlok Warrior,
  // Tarbull, Shertar, Dreadlor, Dreadmaster) are the rest: the book makes the
  // Tarlok a Mega-Damage creature in a Mega-Damage setting like Rifts, its hit
  // points and S.D.C. combining into one M.D.C. total, with no form or
  // duration that reverts it. The Teklok Cyborg is left out: its body is
  // bionic, and its M.D.C. is armor's, not a conversion.
  // Five Charizolon races of the same book (Glinerach, Nazeer, Cyden, Lashreg,
  // Nikari) are the same case as the Tarlok: in a Mega-Damage setting their hit
  // points and S.D.C. combine into one M.D.C. total, and nothing reverts it.
  // The Klied, Seleniak and Shrilt are printed as not Mega-Damage creatures,
  // and the Lashreg Warrior is an occupation, so none carries the flag.
  // Two Seeron races of the same book (Blhaze, Rithe) are the same case again:
  // in Rifts their skin or S.D.C. and hit points are M.D.C., and nothing
  // reverts it. The Tandori is printed as not a Mega-Damage creature, the
  // Tandori Agent is an occupation, and the Seeronian Human, Seerman, Talus
  // and Bio-Freak drafts print no whole-body conversion, so none carries it.
  const converting = classes.filter((c) => c.mdc_from_hp_sdc === true).map((c) => c.id).sort();
  check('only the Totem Warrior, the Spirit Host, the Blood Warrior, the five Tarlok classes, five Charizolon races and two Seeron races turn S.D.C. and hit points into M.D.C.',
    converting.join() === 'blhaze,blood-warrior,cyden,dreadlor,dreadmaster,glinerach,lashreg,nazeer,nikari,rithe,shertar,spirit-host,tarbull,tarlok-warrior,totem-warrior',
    'classes with the flag: ' + converting.join(', '));
  // F64: the Spirit Warrior's rides on its Earth and Plant realms instead, and
  // arrives only when one is chosen. Asked of the real composer.
  {
    const { composeClass: compose } = await import(pathToFileURL(join(appDir, 'js', 'compose.js')).href);
    const { convertsToMdc } = await import(pathToFileURL(join(appDir, 'js', 'leveling.js')).href);
    const sw = classes.find((x) => x.id === 'spirit-warrior');
    const converts = (...realms) => !!sw
      && convertsToMdc(compose({ rcc: sw, character: { abilities: realms.map((r) => `Powers of the ${r} Realm`) } }));
    check('a Spirit Warrior with the Earth or Plant realm converts S.D.C. and hit points into M.D.C.',
      converts('Earth', 'Air', 'Fire') && converts('Plant', 'Water', 'Animal') && converts('Earth', 'Plant', 'Air'));
    check('and one with neither does not',
      !!sw && !converts('Air', 'Fire', 'Water') && !convertsToMdc(compose({ rcc: sw })));
  }

  // -- and changing that choice has to re-roll the pools (F67) ----------------
  //
  // Whether the wizard clears them is pinned in smoke; what this checks is the
  // DATA half - that the shared predicate and the live classes agree about
  // which abilities move a pool. The Spirit Warrior's realms are F64's case,
  // and the Gypsy Gifted's Gifts each state their own I.S.P. formula.
  {
    const { abilityTouchesPool } = await import(pathToFileURL(join(appDir, 'js', 'parser.js')).href);
    const defs = (id) => (classes.find((x) => x.id === id)?.special_abilities || []).filter((d) => d?.name);
    const named = (id, name) => defs(id).find((d) => d.name === name);
    const earth = named('spirit-warrior', 'Powers of the Earth Realm');
    const air = named('spirit-warrior', 'Powers of the Air Realm');
    check('a realm that converts hit points and S.D.C. moves a pool',
      !!earth && abilityTouchesPool(earth) === true);
    check('and a realm that grants no pool does not', !!air && abilityTouchesPool(air) === false);
    const gifts = defs('gypsy-gifted').filter((d) => d.psionics?.isp_base != null);
    check("the Gypsy Gifted's Gifts each state an I.S.P. formula, so swapping one re-rolls it",
      gifts.length > 0 && gifts.every((d) => abilityTouchesPool(d) === true),
      gifts.length + ' gift(s) with an isp_base');
  }

  // -- per-level spell lists (BOOK-INGEST-AUDIT F59) ---------------------------
  //
  // New West printed 135 binds both Lyn-Srial picks to a category set, from
  // level one: the Sky-Knight one spell a level from any category but Clouds
  // of Creation, the Cloudweaver two from any but Clouds of War. The list sat in
  // `spells_from` with no starting count, so it bounded nothing. Asked of the
  // real leveling module, so a shape it cannot read fails here.
  const { startingGroups, spellGrantsFor, spellNamesForGrant } = await import(
    pathToFileURL(join(appDir, 'js', 'leveling.js')).href);
  for (const [id, per, excluded] of [['lyn-srial-sky-knight', 1, 'Clouds of Creation:'],
                                     ['lyn-srial-cloudweaver', 2, 'Clouds of War:']]) {
    const c = classes.find((x) => x.id === id);
    const start = c ? startingGroups(c, 'spell') : [];
    const listed = c ? spellNamesForGrant(c, 2, 0) || [] : [];
    check(`${id} picks ${per} at level one from a list without ${excluded}`,
      start.length === 1 && start[0].count === per && start[0].from?.length > 0
      && !start[0].from.some((n) => n.startsWith(excluded)), JSON.stringify(start.map((g) => g.count)));
    check(`and ${per} a level at 2-15 from the same list`,
      c && spellGrantsFor(c, 1, 15).grants.length === 14
      && spellGrantsFor(c, 1, 15).grants.every((g) => g.count === per)
      && listed.length === start[0]?.from?.length && !listed.some((n) => n.startsWith(excluded)));
  }
  // `true` is read by nothing; the key is an ARRAY paired with `from_list: true`.
  check('no class carries spells_per_level_from: true',
    !classes.some((c) => c.magic?.spells_per_level_from === true),
    classes.filter((c) => c.magic?.spells_per_level_from === true).map((c) => c.id).join(', '));

  // -- a list-bound pick keeps its level cap where the book states one (F61) --
  //
  // Three Spirit West shamans pick later spells from their Shamanistic list,
  // no higher than their own level. Asked of the real cap function, so the
  // data and the rule are checked together.
  const { spellLevelsForGrant } = await import(pathToFileURL(join(appDir, 'js', 'leveling.js')).href);
  const upTo = (lv) => JSON.stringify(Array.from({ length: lv }, (_, i) => i + 1));
  // The Elemental Shaman is four classes since F63, each carrying the cap.
  for (const [id, from, to] of [['plant-shaman', 3, 15], ['animal-shaman', 3, 15],
    ['elemental-shaman-air', 2, 15], ['elemental-shaman-earth', 2, 15],
    ['elemental-shaman-fire', 2, 15], ['elemental-shaman-water', 2, 15]]) {
    const c = classes.find((x) => x.id === id);
    const capped = [];
    for (let lv = from; lv <= to; lv++) if (c && JSON.stringify(spellLevelsForGrant(c, lv, 0)) === upTo(lv)) capped.push(lv);
    check(`${id} caps its list picks at the character's level, levels ${from}-${to}`,
      capped.length === to - from + 1, `capped at: ${capped.join(', ')}`);
  }
  // "Every remaining Shamanistic spell" spans spell levels 1-11 and 1-12; a cap
  // there would make the grant impossible to fill.
  for (const id of ['plant-shaman', 'animal-shaman']) {
    const c = classes.find((x) => x.id === id);
    check(`and ${id}'s level-2 remaining-spells grant stays uncapped`, !!c && spellLevelsForGrant(c, 2, 0) === null);
  }

  // -- the Elemental Shaman is one class per element (F63) --------------------
  //
  // An element CHOICE could neither narrow the three starting spells nor grant
  // the element's 98% skill, so the one class offered all 37 elemental spells
  // and kept the skill in ability text. Split per element as the Warlocks were
  // (RETRO-AUDIT R3); the one-class row is retired, not deleted.
  check('the one-class elemental shaman is no longer offered', !classes.some((c) => c.id === 'elemental-shaman'));
  for (const [el, spells, skill] of [['air', 7, 'Astronomy'], ['earth', 11, 'Holistic Medicine'],
                                     ['fire', 9, null], ['water', 10, 'Swimming']]) {
    const c = classes.find((x) => x.id === `elemental-shaman-${el}`);
    const E = el[0].toUpperCase() + el.slice(1);
    const three = (c ? startingGroups(c, 'spell') : []).find((g) => g.count === 3);
    check(`elemental-shaman-${el} picks three from its ${spells} level-one ${E} spells and no other element's`,
      !!three && three.from.length === spells && three.from.every((n) => n.startsWith(`${E}: `)),
      three ? `${three.from.length} offered` : 'no three-pick group');
    const at98 = (c?.skills?.occ_skills || [])
      .filter((s) => s.name && s.base === 98 && !s.name.startsWith('Language')).map((s) => s.name);
    check(`and ${skill ? `knows ${skill} at 98% as a skill` : 'has no 98% element skill, as printed'}`,
      !!c && JSON.stringify(at98) === JSON.stringify(skill ? [skill] : []), at98.join(', '));
    const abilities = c?.special_abilities || [];
    check('and offers no choice of element',
      abilities.length > 0 && !abilities.some((a) => a.choose)
      && abilities.filter((a) => / Shaman$/.test(a.name || '')).map((a) => a.name).join() === `${E} Shaman`);
  }

  // -- a variant or an occupation moves the pools (F68) -----------------------
  //
  // Whether the wizard clears them is pinned in smoke; this is the half that
  // says the staleness MATTERS. Composed from the live classes: the Mining
  // 'Borg's two chassis differ by 70 M.D.C., and the Chiang-Ku's two stages by
  // their whole hit point formula, so a pool rolled under one is wrong under
  // the other.
  {
    const { composeClass: composeFor } = await import(pathToFileURL(join(appDir, 'js', 'compose.js')).href);
    const sig = (c) => JSON.stringify([c?.hit_points_base ?? null, c?.sdc_base ?? null,
      c?.mdc_base ?? null, c?.ppe_base ?? null, c?.bonuses?.pools ?? null]);
    const borg = classes.find((x) => x.id === 'mining-borg');
    const race = classes.find((x) => x.id === 'space-wolfen');
    const occSigs = (borg?.variants || []).map((v) =>
      sig(composeFor({ rcc: race, occ: borg, character: { occ_class_variant: v.id } })));
    check("the Mining 'Borg's two chassis compose to different pools",
      occSigs.length === 2 && occSigs[0] !== occSigs[1], occSigs.join(' | '));
    const dragon = classes.find((x) => x.id === 'chiang-ku-dragon');
    const raceSigs = (dragon?.variants || []).map((v) =>
      sig(composeFor({ rcc: dragon, character: { class_variant: v.id } })));
    check("and the Chiang-Ku's two stages likewise",
      raceSigs.length === 2 && raceSigs[0] !== raceSigs[1], raceSigs.join(' | '));
  }

  // -- which attributes a variant actually moves (F70) -------------------------
  //
  // F70 asked for "clear the attribute rolls" when a variant restates
  // attribute_dice. These are the two measurements that made it narrower:
  // attribute_dice is in VARIANT_MERGED, so a variant may move a SUBSET; and a
  // variant may restate the block with the parent's own values, moving nothing
  // at all. Clearing on presence would throw away rolls in both cases.
  {
    const { composeClass: composeFor } = await import(pathToFileURL(join(appDir, 'js', 'compose.js')).href);
    const ATTR_KEYS = ['IQ', 'ME', 'MA', 'PS', 'PP', 'PE', 'PB', 'Spd'];
    const dice = (c) => c?.attribute_dice || {};
    const movedBetween = (a, b) => ATTR_KEYS.filter((k) =>
      JSON.stringify(dice(a)[k] ?? null) !== JSON.stringify(dice(b)[k] ?? null));

    const daitya = classes.find((x) => x.id === 'daitya');
    const asVariant = (cls, id) => composeFor({ rcc: cls, character: { class_variant: id } });
    const dParent = composeFor({ rcc: daitya, character: {} });
    const dAverage = asVariant(daitya, 'average');
    const dRoyal = asVariant(daitya, 'royal');
    check('the daitya royal moves five of the eight attribute dice and leaves MA, PP and PE',
      movedBetween(dParent, dRoyal).join(',') === 'IQ,ME,PS,PB,Spd',
      movedBetween(dParent, dRoyal).join(',') || '(none)');
    check('and its average restates the block with the parent\'s own values, moving none',
      (daitya?.variants || []).some((v) => v.id === 'average' && v.attribute_dice)
      && movedBetween(dParent, dAverage).length === 0,
      movedBetween(dParent, dAverage).join(',') || '(none)');

    const dragon = classes.find((x) => x.id === 'chiang-ku-dragon');
    const hatch = asVariant(dragon, 'hatchling');
    const adult = asVariant(dragon, 'adult');
    check("and the Chiang-Ku's two stages move all eight, the class stating none itself",
      movedBetween(hatch, adult).length === 8 && Object.keys(dice(dragon)).length === 0,
      movedBetween(hatch, adult).join(','));
  }

  // -- a psionic level-up grant keeps its named list (F65) --------------------
  //
  // The Healing Shaman takes its remaining ten Healing powers at level 2 and
  // one super power from a named eight at levels 3, 6, 9 and 12; the Fetish
  // Shaman gains Psi-Sword at 3 and Psi-Shield at 6 by name. Its gates hold no
  // Super category, so the list has to REPLACE the gate or none could be taken.
  // Asked of the real grant builder, so the data and the carry are checked
  // together.
  {
    const { powerGrantsFor } = await import(pathToFileURL(join(appDir, '..', '..', 'functions',
      'api', 'character-creator', '_lib', 'power-picks.js')).href);
    const psiListed = (id) => {
      const c = classes.find((x) => x.id === id);
      return c ? powerGrantsFor(c, 1, 15).filter((g) => g.kind === 'psionic' && Array.isArray(g.from) && g.from.length) : [];
    };
    const hs = psiListed('healing-shaman');
    check('the Healing Shaman\'s five listed psionic grants carry their lists, with no category gate',
      hs.length === 5 && hs.every((g) => g.categories === null)
      && JSON.stringify(hs.map((g) => [g.level, g.from.length])) === '[[2,10],[3,8],[6,8],[9,8],[12,8]]',
      JSON.stringify(hs.map((g) => [g.level, g.from.length, g.categories])));
    const fsh = psiListed('fetish-shaman');
    check('and the Fetish Shaman\'s two name Psi-Sword and Psi-Shield',
      JSON.stringify(fsh.map((g) => [g.level, g.from])) === '[[3,["Psi-Sword"]],[6,["Psi-Shield"]]]'
      && fsh.every((g) => g.categories === null),
      JSON.stringify(fsh.map((g) => [g.level, g.from, g.categories])));
  }

  // -- languages of choice come from languages ------------------------------
  //
  // Seven classes said "two languages of choice" and offered the whole
  // Technical category - about sixty skills - because the repeatable
  // Language: Other row only behaved repeatably on the related/secondary
  // picker. They now offer that row and nothing else.
  // Stated as an INVARIANT over every class rather than a list of ids, because
  // the list was the thing that was wrong: the defect was reported as seven
  // classes and was thirty-two. Seven offered the whole Technical category,
  // which is merely too wide. Twenty-five offered Communications, which does
  // not contain `Language: Other` at all - it is filed under Technical - so
  // those classes could not grant a single ordinary language.
  const ABOUT_LANGUAGES = /^Language: Other,|languages? of choice|additional [Ll]anguages/;
  // A LITERACY pick reads the same way in prose - "literate in two languages of
  // choice" - and is a different thing: Literacy, Literacy: Other and the rest
  // are real catalog rows, so those groups are enumerated correctly already.
  const isLiteracy = (e) => /^Literate/i.test(e.note || '')
    || (Array.isArray(e.from) && e.from.every((n) => /^Literacy/.test(n)));
  const languageGroups = [];
  for (const c of classes) {
    for (const e of (c.skills?.occ_skills || [])) {
      if (!e || e.name || !ABOUT_LANGUAGES.test(e.note || '') || isLiteracy(e)) continue;
      languageGroups.push({ id: c.id, e });
    }
  }
  check('the language picks are still there to check', languageGroups.length >= 30,
    `found ${languageGroups.length}`);

  const viaCategory = languageGroups.filter(({ e }) => Array.isArray(e.categories));
  check('no class offers a CATEGORY for a language pick', viaCategory.length === 0,
    viaCategory.map((x) => x.id).join(', '));

  const notFromTheRow = languageGroups.filter(({ e }) =>
    !Array.isArray(e.from) || !e.from.includes('Language: Other'));
  check('and every one of them offers the repeatable language row',
    notFromTheRow.length === 0, notFromTheRow.map((x) => x.id).join(', '));

  // ── the SECOND, INDEPENDENT detector (BOOK-INGEST-AUDIT.md F4) ─────────────
  //
  // Everything above finds the group by READING ITS NOTE, and an invariant
  // stated over every class is then narrowed by a regex over free text - which
  // is the same shape as the bug it guards. The CAF Trooper transcribes its
  // book as "Language: any two", which matches none of the three alternatives,
  // and its identical defect passed the whole suite.
  //
  // So this asks the question from the other side and shares no regex with it:
  // a choice group offered through a CATEGORY whose note mentions a language at
  // all is either the bug or a rare deliberate pick, and there are currently
  // none of either. Measured across all published classes: zero hits whether
  // the categories are restricted to Technical/Communications as F4 proposed or
  // left open, so the wider form is used - it cannot miss and costs nothing.
  //
  // WIDENING `ABOUT_LANGUAGES` INSTEAD WOULD BREAK A GOOD CLASS, which is why
  // this is a second check rather than a bigger regex. Adding `^Language: `
  // would pull in the CAF Trooper's OTHER group - a pick of one specific Trade
  // Tongue from three named rows - which correctly offers no `Language: Other`
  // and would fail the assertion above.
  //
  // F4's PRIMARY proposal was to decide the group by shape alone: `categories`
  // naming Technical or Communications with no `from`. That was tried against
  // the corpus first and it does not work - it finds nine groups and not one is
  // a language pick. They are Lore picks (the catalog files lore under
  // Technical), science-or-technical picks, and general skill choices. Naming
  // them would rebuild the id list this invariant was written to replace.
  const catNameOf = (x) => (typeof x === 'string' ? x : x?.name) || '';
  const categoryLanguagePicks = [];
  const categoryLiteracyPicks = [];
  for (const c of classes) {
    for (const e of (c.skills?.occ_skills || [])) {
      if (!e || e.name || !Array.isArray(e.categories) || !e.categories.length) continue;
      const note = e.note || '';
      const where = `${c.id} (${e.categories.map(catNameOf).join('/')}): ${note.slice(0, 60)}`;
      if (/\blanguages?\b/i.test(note)) categoryLanguagePicks.push(where);
      if (/\bliterac(y|ies)\b|\bliterate\b/i.test(note)) categoryLiteracyPicks.push(where);
    }
  }
  check('no choice group offers a CATEGORY for a pick whose note mentions a language',
    categoryLanguagePicks.length === 0, categoryLanguagePicks.join('; '));
  // F4 asked whether the literacy family below has the same hole. It does - it
  // reads the same free text with a different regex - so it gets the same
  // independent check, and is also at zero.
  check('and none offers a CATEGORY for a pick whose note mentions literacy',
    categoryLiteracyPicks.length === 0, categoryLiteracyPicks.join('; '));

  // The bonus is what makes the pick worth taking, and losing one in the
  // rewrite would be silent because the row still resolves. Two classes had
  // none to begin with and gained the figure their own note recorded.
  //
  // The test is that a bonus was STATED, not that it is positive. It read
  // `> 0` until the Fallen Cosmo-Knight, whose book grants the Cosmo-Knight's
  // skills - three languages at +20% among them - and then reduces every one
  // of them by 20 points. Zero is that class's correct figure, and the row
  // resolves at the catalog's own 50% +5%/level, which is right. The failure
  // this check was written for is an ABSENT bonus, and `>= 0` still catches
  // every one of those: a bonus lost in a rewrite is undefined, not zero.
  const noBonus = languageGroups.filter(({ e }) => !(typeof e.bonus === 'number' && e.bonus >= 0));
  check('and every one states a bonus, none of them negative', noBonus.length === 0,
    noBonus.map((x) => x.id).join(', '));

  // A language must never be FIXED at a flat percentage: it resolves off the
  // Other row's 50% +5/lvl, and `base` would freeze it. The Cyber-Doc read the
  // printed "+20%" as `base: 20, per_level: 0` - a language stuck at 20% for
  // fifteen levels.
  const frozen = languageGroups.filter(({ e }) => e.base !== undefined || e.per_level === 0);
  check('and none is frozen at a flat percentage', frozen.length === 0,
    frozen.map((x) => `${x.id} base=${x.e.base} per_level=${x.e.per_level}`).join(', '));

  // Spot-check the three shapes end to end.
  for (const [id, want] of Object.entries({ knight: 2, 'chiang-ku-dragon': 3, 'cyber-doc': 1 })) {
    const g = languageGroups.find((x) => x.id === id)?.e;
    check(`${id} asks for ${want} language(s)`, g?.choose === want, `asks for ${g?.choose}`);
  }

  // -- and the same for LITERACY ---------------------------------------------
  //
  // The second family, and the one that had no rule at all: `Literacy: Other`
  // is the same escape hatch for reading rather than speaking, and was treated
  // as one ordinary skill. So a Wizard "literate in two languages of choice"
  // picked twice from four generic rows and ended up literate in "Other".
  const literacyGroups = [];
  const literacyFixed = [];
  for (const c of classes) {
    for (const e of (c.skills?.occ_skills || [])) {
      if (!e) continue;
      // Shared with class-check, which warns on it (BOOK-INGEST-AUDIT F113).
      if (grantsLiteracyPlaceholder(e)) literacyFixed.push(c.id);
      if (e.name) continue;
      const about = /^Literate/i.test(e.note || '') || /^Literacy: Other,/.test(e.note || '')
        || (Array.isArray(e.from) && e.from.length > 0 && e.from.every((n) => /^Literacy/.test(n)));
      // `every`, not `some`, as `isLiteracy` above has it: a Lore pick that
      // names one specific literacy row among its Lore rows (Rifts China 2's
      // "Lore: Ancient & Classical Chinese", which the catalog holds as a
      // Literacy row) is a Lore pick and needs no Literacy: Other.
      if (about) literacyGroups.push({ id: c.id, e });
    }
  }
  check('the literacy picks are still there to check', literacyGroups.length >= 6,
    `found ${literacyGroups.length}`);

  const litViaCategory = literacyGroups.filter(({ e }) => Array.isArray(e.categories));
  check('no class offers a CATEGORY for a literacy pick', litViaCategory.length === 0,
    litViaCategory.map((x) => x.id).join(', '));

  const litNotFromRow = literacyGroups.filter(({ e }) =>
    !Array.isArray(e.from) || !e.from.includes('Literacy: Other'));
  check('and every literacy pick offers the repeatable row',
    litNotFromRow.length === 0, litNotFromRow.map((x) => x.id).join(', '));

  // A grant of the placeholder is a pick that was never offered: the character
  // ends up holding a skill named, literally, "Literacy: Other".
  check('no class GRANTS the placeholder row as a fixed skill',
    literacyFixed.length === 0, literacyFixed.join(', '));

  // The same guard for the LANGUAGE family, which did not have one - so the
  // identical mistake was fatal on literacy and invisible here. F34.
  //
  // NOT `=== 0`, and that is the whole design. A fixed `Language: Other` is
  // legitimate when the book NAMES the tongue and the catalog has no row for
  // it: the demon-hound-rider's Br'talb, the four Promethean classes'
  // Promethean. Asserting zero would go red on those forever, and the
  // standing temptation would then be to weaken it to a warning.
  //
  // So the rule is the SHAPE, not a list of class ids. A named tongue is a
  // FIXED percentage - `base` set, `per_level: 0` - because the character
  // simply speaks it. A missing selection looks like the catalog row it was
  // copied from: `per_level: 5`, climbing, with a note saying "select one" or
  // "of choice". Nine classes had the second shape. A list of names would need
  // editing the next time a book names a tongue; this does not.
  const languageFixed = [];
  for (const c of classes) {
    for (const e of (c.skills?.occ_skills || [])) {
      if (!e || e.name !== 'Language: Other') continue;
      const named = typeof e.base === 'number' && e.per_level === 0;
      if (!named) languageFixed.push(`${c.id} (base ${e.base ?? '-'}, per_level ${e.per_level ?? '-'})`);
    }
  }
  check('a fixed Language: Other is a NAMED tongue, not a missing selection',
    languageFixed.length === 0, languageFixed.join('; '));

  // And the other half of the shape: the ones that stay fixed must still BE
  // there. A check that only forbids can be satisfied by deleting the thing it
  // was protecting, which would lose languages the books name. The floor is the
  // count on the day it was set, 2026-12-29. A class corrected on purpose lowers
  // it in the same PR; a book that adds a named tongue need not raise it.
  const namedTongues = classes.flatMap((c) => (c.skills?.occ_skills || [])
    .filter((e) => e && e.name === 'Language: Other' && e.per_level === 0).map(() => c.id));
  check('and the named tongues survive as fixed skills', namedTongues.length >= 41,
    `found ${namedTongues.length}: ${namedTongues.join(', ')}`);

  // -- every fixed skill a class names must exist -----------------------------
  //
  // The Stone Master cited "Literacy: Dragonese/Elf" - no such row, no redirect
  // - so the skill resolved to nothing, and "Language: American" sat at base 0
  // per_level 0, frozen at 0% for fifteen levels. A name in one of the two
  // families is exempt: those resolve off their family's Other row BY DESIGN
  // and are the whole reason the families exist.
  const catalogNames = new Set((catalogs.body.skills || []).map((r) => r.name));
  // A RENAME deliberately leaves class markdown alone and records a redirect
  // instead, so a name with no row is not automatically dead - the Glitter Boy
  // still cites both pre-rename Robot Combat spellings on purpose. /catalogs
  // never sends redirects, so this asks the scratch database, which the test
  // owns.
  // `wrangler()` spawns with shell: true, so an argument with spaces has to
  // carry its own quotes - every other caller here passes --file, which has
  // none, and an unquoted SQL string arrives as a dozen unknown arguments.
  const redirectRows = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
    '--command', `"SELECT from_key FROM catalog_redirects WHERE catalog = 'skills'"`]);
  let redirected = new Set();
  let redirectErr = '';
  try {
    const out = redirectRows.stdout || '';
    // wrangler prefixes its own log line - "[string] [d1, execute, ...]" - so the
    // first "[" in the output is NOT the JSON. Take the first one that parses.
    let parsed = null;
    for (let at = out.indexOf('['); at >= 0 && !parsed; at = out.indexOf('[', at + 1)) {
      try {
        const v = JSON.parse(out.slice(at));
        if (Array.isArray(v)) parsed = v;
      } catch { /* not the array; keep looking */ }
    }
    if (!parsed) throw new Error(cleanErr(redirectRows.stderr || out));
    redirected = new Set(parsed.flatMap((b) => b.results || []).map((r) => r.from_key));
  } catch (e) { redirectErr = e.message; }
  check('the redirect table is readable', redirected.size > 0,
    redirectErr || 'query ran but returned no skill redirects');

  const isFamily = (n) => /^(Language|Literacy):\s*\S/.test(n);
  const resolves = (n) => catalogNames.has(n) || isFamily(n) || redirected.has(n);
  const deadFixed = [];
  const frozenAtZero = [];
  const bonusOnNothing = [];
  for (const c of classes) {
    for (const e of (c.skills?.occ_skills || [])) {
      if (!e?.name) continue;
      if (!resolves(e.name)) {
        // A class-specific skill the catalog never got still resolves IF the
        // class states its own numbers; what cannot resolve is a name with
        // neither a row, a redirect, nor a base.
        if (typeof e.base !== 'number') deadFixed.push(`${c.id}: ${e.name}`);
      }
      if (isFamily(e.name) && e.base === 0) frozenAtZero.push(`${c.id}: ${e.name}`);
      // A `bonus` is meaningless without a row to add it to. `resolveSkill`
      // sums it onto the catalog base, so a bonus on a name the catalog does
      // not have does not fall back to the bonus - it falls to ZERO, which is
      // worse than the wrong number it replaced.
      if (e.bonus !== undefined && !resolves(e.name)) {
        bonusOnNothing.push(`${c.id}: ${e.name}`);
      }
    }
  }
  check('no fixed skill puts a bonus on a name the catalog does not have',
    bonusOnNothing.length === 0, bonusOnNothing.join(', '));

  // -- a printed BONUS is never stored as the BASE ----------------------------
  //
  // "Chemistry (+10%)" means ten points on top of Chemistry's own 30%, not a
  // Chemistry of 10%. Storing the second for the first put 48 skills across six
  // classes BELOW the catalog row they are supposed to excel at - the Cyber-Doc
  // diagnosing at Computer Operation 5% where any passer-by has 40%.
  //
  // Written over every class rather than the six, so a new import inherits it.
  // A below-base fixed skill is legitimate when the book prints a flat figure -
  // "Language: Native Tongue at 88%", the Warrior Monk's "Base Skill: 20%" - so
  // the rule is not "never below base"; it is that such a row must SAY SO, in a
  // note or by being one of the two language families. What must never happen
  // again is a bare number sitting under the catalog with nothing to explain it.
  const catalogByName = new Map((catalogs.body.skills || []).map((r) => [r.name, r]));
  const unexplainedBelowBase = [];
  let compared = 0;
  for (const c of classes) {
    for (const e of (c.skills?.occ_skills || [])) {
      if (!e?.name || typeof e.base !== 'number') continue;
      const row = catalogByName.get(e.name);
      if (!row) continue;
      compared += 1;
      if (e.base >= row.base) continue;
      // The family exemption is GONE. It was there because a `Language: X` with
      // no catalog row of its own resolves off the Other row, where comparing
      // to a base is meaningless - but this branch already skipped names the
      // catalog does not have, so all the exemption ever did was hide the
      // twelve `Language: Native Tongue` rows, which DO have a catalog row and
      // really are below it. Eight of them carried no explanation, and every
      // audit re-derived the same answer from the same scans. Now the rule is
      // simply: below the line, say why.
      if (e.note && e.note.trim()) continue;
      unexplainedBelowBase.push(`${c.id}: ${e.name} ${e.base} < ${row.base}`);
    }
  }
  // A rule that silently compares nothing passes forever. This one has hundreds
  // of rows to look at; if a rename or a shape change ever leaves it with none,
  // the failure should be the missing comparison, not the empty result.
  check('the below-base rule actually compared fixed skills against the catalog',
    compared > 200, `compared ${compared}`);
  check('no fixed skill sits under its catalog base without saying why',
    unexplainedBelowBase.length === 0, unexplainedBelowBase.join(', '));
  check('every fixed skill resolves to real numbers',
    deadFixed.length === 0, deadFixed.join(', '));
  check('and no language or literacy skill is pinned to 0%',
    frozenAtZero.length === 0, frozenAtZero.join(', '));

  // -- every Palladium O.C.C. levels on its own chart -------------------------
  //
  // Palladium Fantasy printed 336: 15 tables, 15 levels each. `xp_table` stores
  // the LOWER bound of each band, which is what `levelForXp` compares against.
  //
  // The shape is checked over the whole catalog rather than a list of 25 ids,
  // so a new Palladium O.C.C. arriving without a chart is a failure here rather
  // than a character quietly levelling on the house-rule default.
  const pfOcc = classes.filter((c) => c.system === 'palladium-fantasy' && c.category === 'occ');
  const rccs = classes.filter((c) => c.category === 'rcc');
  check('the Palladium O.C.C.s are still there to check', pfOcc.length >= 25, `${pfOcc.length}`);

  const noTable = pfOcc.filter((c) => !Array.isArray(c.xp_table));
  check('every Palladium O.C.C. has its own experience table',
    noTable.length === 0, noTable.map((c) => c.id).join(', '));

  const misshapen = pfOcc.filter((c) => {
    const t = c.xp_table;
    return !Array.isArray(t) || t.length !== 15 || t[0] !== 0
      || t.some((n, i) => !Number.isInteger(n) || (i > 0 && n <= t[i - 1]));
  });
  check('and each is 15 levels, starting at 0, strictly rising',
    misshapen.length === 0, misshapen.map((c) => c.id).join(', '));

  // -- a race MAY carry a ladder, and an occupation's still wins a pairing ----
  //
  // This block asserted "and no R.C.C. carries one" until 2026-09-17, and #222's
  // composition fix leaned on it: the race won `xp_table` in a pairing, so a
  // race carrying one would have dropped its occupation's chart. Nate's call
  // that day (docs/surveys/nightbane-core.md, "Follow-up decisions after the
  // import"): an R.C.C. carries the ladder its book prints for the race, used
  // when the race is played alone, and an O.C.C.'s ladder wins a pairing.
  // Nightbane printed 233 prints nine such race ladders. So the invariant moved
  // from "none carries one" to "whatever carries one is a real ladder, and
  // never beats an occupation's".
  const rccWithTable = rccs.filter((c) => c.xp_table !== undefined);
  // One race ends early by the book. Mystic China printed 207 stops the Reformed
  // Demon at level 10, where it becomes human and starts again at level 1 of any
  // O.C.C., so it is held to exactly 10 rather than let off the length check.
  const rccShortLadders = { 'ns-reformed-demon': 10 };
  const rccMisshapen = rccWithTable.filter((c) => {
    const t = c.xp_table;
    return !Array.isArray(t) || t.length !== (rccShortLadders[c.id] || 15) || t[0] !== 0
      || t.some((n, i) => !Number.isInteger(n) || (i > 0 && n <= t[i - 1]));
  });
  check('every R.C.C. that carries a ladder carries 15 levels (the Reformed Demon exactly 10), starting at 0, strictly rising',
    rccMisshapen.length === 0, rccMisshapen.map((c) => c.id).join(', '));

  // Pinned by name, both ways: the nine races whose ladders moved out of their
  // extraction notes, and the Nightbane R.C.C. that deliberately states none -
  // its package O.C.C.s carry "Nightbane & Guardian", and a Nightbane is never
  // played without one.
  const nbRaceLadders = ['nb-doppleganger', 'nb-hunter', 'nb-ashmedai', 'nb-namtar',
    'nb-snake-bird', 'nb-secondary-vampire', 'nb-wild-vampire', 'nb-wampyr', 'nb-guardian'];
  const nbMissing = nbRaceLadders.filter((id) => !rccWithTable.some((c) => c.id === id));
  check('the nine Nightbane races with a printed ladder carry it',
    nbMissing.length === 0, nbMissing.join(', '));
  check('and the Nightbane R.C.C. itself still carries none',
    classes.some((c) => c.id === 'nb-nightbane')
    && classes.find((c) => c.id === 'nb-nightbane').xp_table === undefined);

  // Heroes Unlimited prints its ladders per POWER CATEGORY (printed 17: "Each
  // random power category has a listing for levels of experience"), and the
  // category sits in the R.C.C. slot with the Educational Level in the O.C.C.
  // slot. So every category carries one and no education does: an education's
  // ladder would win the pairing and replace the category's. Stored by #1463.
  const huCategories = rccs.filter((c) => c.system === 'heroes-unlimited');
  const huEducations = classes.filter((c) => c.system === 'heroes-unlimited' && c.category === 'occ');
  check('the Heroes Unlimited Power Categories and educations are there to check',
    huCategories.length >= 14 && huEducations.length >= 16,
    `${huCategories.length} categories, ${huEducations.length} educations`);
  const huNoLadder = huCategories.filter((c) => !Array.isArray(c.xp_table));
  check('every Heroes Unlimited Power Category carries its printed ladder',
    huNoLadder.length === 0, huNoLadder.map((c) => c.id).join(', '));
  const huEduLadder = huEducations.filter((c) => c.xp_table !== undefined);
  check('and no Heroes Unlimited education carries one',
    huEduLadder.length === 0, huEduLadder.map((c) => c.id).join(', '));
  // Every pairing, not a sample: 14 x 16 is cheap, and a sample misses the one
  // education that went wrong.
  const huPairLost = [];
  for (const c of huCategories) for (const e of huEducations) {
    if (JSON.stringify(combineClasses(c, e).xp_table) !== JSON.stringify(c.xp_table)) huPairLost.push(`${c.id}+${e.id}`);
  }
  check('so a category paired with any education levels on the category’s ladder',
    huEducations.length > 0 && huPairLost.length === 0, huPairLost.slice(0, 5).join(', '));

  // The composition half, over every race that carries one rather than a
  // fixture: paired with an O.C.C. whose ladder DIFFERS from the race's, the
  // occupation's is the one the character levels on - and alone, the race's.
  const occWithTable = classes.filter((c) => c.category === 'occ' && Array.isArray(c.xp_table));
  const raceWonPairing = [];
  const raceLostAlone = [];
  let paired = 0;
  // A race stating `keeps_xp_table` is the exception its own book prints
  // (BOOK-INGEST-AUDIT F122), and is held to the opposite: its ladder survives.
  const keeperLost = [];
  for (const r of rccWithTable) {
    const job = occWithTable.find((o) => JSON.stringify(o.xp_table) !== JSON.stringify(r.xp_table));
    if (!job) continue;
    paired++;
    if (r.keeps_xp_table === true) {
      if (JSON.stringify(combineClasses(r, job).xp_table) !== JSON.stringify(r.xp_table)) {
        keeperLost.push(`${r.id}+${job.id}`);
      }
    } else if (JSON.stringify(combineClasses(r, job).xp_table) !== JSON.stringify(job.xp_table)) {
      raceWonPairing.push(`${r.id}+${job.id}`);
    }
    if (JSON.stringify(composeClass({ rcc: r, character: {} })?.xp_table) !== JSON.stringify(r.xp_table)) {
      raceLostAlone.push(r.id);
    }
  }
  check('the ladder composition was actually exercised on real races',
    paired >= nbRaceLadders.length, `paired ${paired}`);
  check('paired with an O.C.C. that states a ladder, the occupation’s wins',
    raceWonPairing.length === 0, raceWonPairing.join(', '));
  // PINNED BY NAME, like the yielders: a race here is one whose page says it
  // levels on its own table whatever occupation it takes. Phase World's
  // Draconid is the one the flag was built for; `~160` gave it the flag.
  const keepers = classes.filter((c) => c.keeps_xp_table != null).map((c) => c.id).sort();
  // Palladium Fantasy Book 9: The Baalgor Wastelands prints a Baalizad R.C.C.
  // column (printed 215) for a race whose only occupation is the Vagabond
  // (printed 28), so the printed column is kept for that pairing. The
  // importer's reading, recorded in the survey. Added 2026-10-10.
  // Rifts World Book 21: Splynn Dimensional Market printed 85-87 tells the
  // Pythonan to use the dragon's experience table "regardless of the chosen
  // O.C.C. or R.C.C.". Added 2026-11-19.
  // Rifts Dimension Book 3: Phase World Sourcebook printed 110 prints an
  // In'Valian Robo-Jockeys ladder for a race that takes an O.C.C., and its
  // note sends only the Monro and the T'Zee to the O.C.C.'s ladder. The
  // importer's reading, as for the Baalizad. Added 2026-12-01.
  // Rifts Dimension Book 12: Dimensional Outbreak printed 169 gives the
  // Mercurial, a race that takes an O.C.C., the dragons' experience table with
  // no O.C.C. exception. Added 2026-12-04.
  const wantKeepers = ['baalizad', 'draconid', 'mercurial', 'phase-world-sourcebook-invalian', 'pythonan'];
  check('the races declaring keeps_xp_table are the pinned ones',
    JSON.stringify(keepers) === JSON.stringify(wantKeepers), `got ${JSON.stringify(keepers)}`);
  check('and each keeps its own ladder beside an occupation that states one',
    keeperLost.length === 0, keeperLost.join(', '));
  check('and a race played alone keeps its own',
    raceLostAlone.length === 0, raceLostAlone.join(', '));

  // The pairs the book prints together must stay together - "Knight & Noble" is
  // one chart, and two classes drifting apart means a transcription went wrong.
  // Nightbane printed 233 names a race and an occupation on one chart three
  // times, so the pairing rule reaches across the R.C.C./O.C.C. line there.
  for (const [a, b] of [['knight', 'noble'], ['thief', 'merchant'],
    ['mind-mage', 'wizard'], ['priest-of-light', 'priest-of-darkness'],
    ['nb-ashmedai', 'nb-psychic'], ['nb-ashmedai', 'nb-sorcerer'],
    ['nb-snake-bird', 'nb-mystic'], ['nb-guardian', 'nb-package-basic'],
    ['hu-ancient-master', 'hu-hunter'], ['hu-ancient-master', 'hu-secret-operative'],
    ['hu-ancient-master', 'hu-stage-magician'], ['hu-ancient-master', 'hu-super-sleuth']]) {
    const ta = classes.find((c) => c.id === a)?.xp_table;
    const tb = classes.find((c) => c.id === b)?.xp_table;
    check(`${a} and ${b} share the chart the book prints for both`,
      JSON.stringify(ta) === JSON.stringify(tb) && Array.isArray(ta));
  }

  // The Warlock's row is the Rifts printing, so its Palladium figures belong in
  // its delta section and NOT in its frontmatter.
  //
  // Checked across ALL TEN per-Force Warlocks rather than the one generic class
  // this used to name: RETRO-AUDIT R3 retired `warlock` and replaced it with one
  // class per Elemental Force and one per pair, so a lookup by that id now finds
  // nothing and the check would pass vacuously on `undefined === undefined`.
  const warlocks = classes.filter((c) => c.id.startsWith('warlock-'));
  check('all ten Warlocks are live to check', warlocks.length === 10, warlocks.length);
  check('the Warlock takes its Palladium experience as a delta, not a table',
    warlocks.length === 10 && warlocks.every((w) => w.xp_table === undefined),
    JSON.stringify(warlocks.filter((w) => w.xp_table !== undefined).map((w) => w.id)));
}

// ---------- gear.sdc ----------
// The book calls A.R. and S.D.C. the TWO attributes of armour (printed 270),
// and the rules spend the second: damage subtracts from it, at half S.D.C. the
// A.R. drops two points. It lived in free-text `description` until migration
// 034, where no arithmetic could reach it.
//
// `/items` projects only the fields the pickers render, so this asks the
// scratch database - the same way the redirect check does.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
      '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((b) => b.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    throw new Error(cleanErr(r.stderr || out));
  };

  let rows = [];
  let err = '';
  try { rows = q('SELECT slug, category, system, ar, sdc, mdc, damage FROM gear'); }
  catch (e) { err = e.message; }
  check('gear is readable and has an sdc column', rows.length > 0, err || 'no rows');

  // The Types of Armor table, printed 270, plus the shield from printed 60.
  const BOOK = { 'soft-leather': 20, 'hard-leather': 30, 'studded-leather': 38,
    'chain-mail': 44, 'scale-mail': 75, 'small-shield': 30 };
  const wrong = Object.entries(BOOK)
    .map(([slug, want]) => [slug, want, rows.find((r) => r.slug === slug)?.sdc])
    .filter(([, want, got]) => got !== want);
  check('every Palladium armour row carries the S.D.C. its book prints',
    wrong.length === 0, wrong.map(([s, w, g]) => `${s} want ${w} got ${g}`).join(', '));

  const pfArmourEmpty = rows.filter((r) => r.category === 'armor'
    && r.system === 'palladium-fantasy' && r.sdc == null);
  check('and none of them is still empty', pfArmourEmpty.length === 0,
    pfArmourEmpty.map((r) => r.slug).join(', '));

  // A suit has one scale or the other. (A row that CONFLATES two products can
  // legitimately carry both - polarized goggles are 15 S.D.C. ordinary and
  // 1 M.D.C. high-impact - which is why this is scoped to armour.)
  const bothScales = rows.filter((r) => r.category === 'armor' && r.sdc != null && r.mdc != null);
  check('no armour row carries both an S.D.C. and an M.D.C.',
    bothScales.length === 0, bothScales.map((r) => r.slug).join(', '));

  // The trap this column invites. "Does 1D6 S.D.C." on a knife is DAMAGE, and a
  // regex over descriptions would file it as durability - a knife that can
  // absorb six points of punishment because it deals six.
  //
  // NAMED EXCEPTIONS, because a THROWN object legitimately has both: its own
  // structure, and what it does when it goes off. BOOK-INGEST-AUDIT.md F54.
  // Scoped the way the armour check above is scoped rather than relaxed - an
  // unlisted row still fails, so the knife case is untouched. Listed by SLUG
  // and not by category, because `weapon` is where the knife lives too; the
  // Palladium armour map twenty lines up is the same shape for the same reason.
  const SELF_SDC = new Set([
    // Rifts New West printed 209 gives both Wilk's grenades S.D.C. 20 and
    // A.R. 10 - the casing - but only the BEEHIVE also does dice damage. The
    // Blinder's damage reads "None; it blinds rather than injures", so it never
    // tripped the check and is deliberately NOT listed here. The narrowness
    // check below is what found that, on the first run after this list was
    // written.
    'wilk-s-beehive-laser-grenade',
    // Rifts Japan printed 119: the shikomi-zue's hidden blade does 1D8, and
    // the staff around it doubles as a fragile bo staff the book gives S.D.C.
    // 50. Durability of the object, printed as such.
    'shikomi-zue-rifts',
    // Rifts Japan printed 131: the AT-D52 bullet mine fires a 4D6 M.D. round,
    // and the plastic tube holding it has 20 S.D.C. of its own.
    'at-d52-bullet-anti-personnel-mine',
    // Revised Ninjas & Superspies printed 68: the Claw Hand is an artificial
    // hand that is itself the weapon. Its blade does 2D6, and the book gives
    // the hand A.R. 16 and S.D.C. 60.
    'claw-hand-attachment',
  ]);
  const damageAsSdc = rows.filter((r) => r.sdc != null && /\dD\d/.test(r.damage || '')
    && !SELF_SDC.has(r.slug));
  check('and no weapon was given its own damage as durability',
    damageAsSdc.length === 0, damageAsSdc.map((r) => `${r.slug} sdc=${r.sdc} damage=${r.damage}`).join(', '));

  // The allowance must stay NARROW, so it is checked in both directions: every
  // slug in it has to exist and has to actually carry both columns. A stale
  // name here would silently widen the check it is exempting.
  const staleExempt = [...SELF_SDC].filter((slug) => {
    const row = rows.find((r) => r.slug === slug);
    return !row || row.sdc == null || !/\dD\d/.test(row.damage || '');
  });
  check('and every named exception still needs to be one',
    staleExempt.length === 0, `no longer carries both: ${staleExempt.join(', ')}`);

  // The check that used to sit here asked whether the gear IMPORTER could write
  // this column. That importer is gone - gear rows are written by data script -
  // so the question it protected against is now answered by the rows themselves,
  // which the three checks above already read straight out of the database.
}

// ---------- the finished magic items ----------
// The other half of printed 249-267. The enchantments are what an alchemist
// puts INTO an object; these are the objects he sells finished.
//
// Written against the scratch database rather than /items, which projects only
// the fields the pickers render - cost_note, ar and sdc are not among them.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
      '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((b) => b.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    throw new Error(cleanErr(r.stderr || out));
  };
  const BOOK = 'Palladium Fantasy RPG p.249-267';
  let rows = [];
  let err = '';
  try {
    rows = q(`SELECT slug, name, category, cost, cost_note, ar, sdc, description FROM gear WHERE source_book = '${BOOK}'`);
  } catch (e) { err = e.message; }

  check('the magic items are in the gear catalog', rows.length === 175, err || `${rows.length} rows`);

  // The three finished suits are ARMOUR and carry the numbers the page prints.
  // Everything else is 'magic'.
  const suits = rows.filter((r) => r.category === 'armor');
  check('the three magic suits went in as armour', suits.length === 3,
    suits.map((r) => r.slug).join(', '));
  const SUIT = { 'cloak-of-armor': [14, 50], 'cloak-of-protection': [12, 50],
    'leather-of-iron': [15, 60] };
  const wrongSuit = Object.entries(SUIT).filter(([slug, [ar, sdc]]) => {
    const r = rows.find((x) => x.slug === slug);
    return !r || r.ar !== ar || r.sdc !== sdc;
  });
  check('and each with the A.R. and S.D.C. its page prints',
    wrongSuit.length === 0, wrongSuit.map(([s]) => s).join(', '));

  // A 'magic' row claiming armour numbers would be a row in the wrong category.
  const pretender = rows.filter((r) => r.category === 'magic' && (r.ar != null || r.sdc != null));
  check('and no magic row claims an armour rating', pretender.length === 0,
    pretender.map((r) => r.slug).join(', '));

  // Exactly one item in the book has no price: the Crystal Ball is "considered
  // priceless and sells for millions", and a number there would be invented.
  const unpriced = rows.filter((r) => r.cost == null);
  check('one item is priceless, and only one', unpriced.length === 1,
    unpriced.map((r) => r.slug).join(', '));
  check('and it is the crystal ball', unpriced[0]?.slug === 'crystal-ball',
    unpriced[0]?.slug);

  // The wrapped-range bug: "20,000-\n30,000" rejoins as 2,000,030,000 if the
  // de-hyphenation that fixes a broken WORD is let near a number. Both of the
  // rows it hit are pinned at the figure the page actually prints.
  const wrapped = { 'fright-wig': 20000, chasers: 2000 };
  const wrongWrap = Object.entries(wrapped)
    .filter(([slug, cost]) => rows.find((r) => r.slug === slug)?.cost !== cost);
  check('a price wrapped across a line kept its range',
    wrongWrap.length === 0, wrongWrap.map(([s]) => s).join(', '));
  const absurd = rows.filter((r) => r.cost > 10000000);
  check('and nothing costs more than ten million gold', absurd.length === 0,
    absurd.map((r) => `${r.slug}=${r.cost}`).join(', '));

  // A price the integer cannot hold keeps its wording. The book prices in
  // ranges far more often than in figures.
  const noted = rows.filter((r) => r.cost_note);
  check('most of them carry the wording a single integer cannot hold',
    noted.length > 60, `${noted.length} of ${rows.length}`);

  // Faerie foods are priced by BAND, which their own preamble states, and are
  // prefixed because the catalog already sells an ordinary goose.
  // `faerie-wings` is a magic COMPONENT at 20,000 gold, not a food, and it is
  // the reason this is not simply a prefix match.
  const faerie = rows.filter((r) => r.slug.startsWith('faerie-') && r.slug !== 'faerie-wings');
  check('the faerie foods are all prefixed', faerie.length === 28, `${faerie.length}`);
  const bands = new Set(faerie.map((r) => r.cost));
  check('and priced in the two bands the book gives, plus one override',
    bands.size === 3 && bands.has(500) && bands.has(2000) && bands.has(5000),
    [...bands].join(', '));

  // Nothing here may collide with gear that was already in the catalog.
  const all = q('SELECT slug, count(*) AS n FROM gear GROUP BY slug HAVING n > 1');
  check('no gear slug is duplicated', all.length === 0,
    all.map((r) => r.slug).join(', '));
}

// ---------- the armour table, and the duplicates ----------
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
      '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((b) => b.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    throw new Error(cleanErr(r.stderr || out));
  };

  // Printed 270 has SIXTEEN rows and the catalog held five, so a Palladium
  // character could buy leather, chain or scale and nothing else - no cloth,
  // no plate, and not one half suit.
  const pf = q("SELECT slug, name, ar, sdc, cost, weight_lbs FROM gear "
    + "WHERE system = 'palladium-fantasy' AND category = 'armor'");
  check('the Palladium armour catalog covers the whole table', pf.length >= 27,
    `${pf.length} rows`);

  // The five that were already there come from the same table as the fourteen
  // that arrived, so they are a check on the reading rather than just data.
  const TABLE = {
    'cloth-armor': [5, 6, 20], 'padded-armor': [8, 15, 50],
    'soft-leather': [10, 20, 75], 'hard-leather': [11, 30, 150],
    'studded-leather': [13, 38, 200], 'chain-mail': [14, 44, 280],
    'chain-mail-half': [9, 20, 170], 'double-mail': [15, 55, 340],
    'double-mail-half': [10, 28, 200], 'scale-mail': [15, 75, 650],
    'scale-mail-half': [11, 35, 300], 'splint-armor': [16, 82, 700],
    'splint-armor-half': [12, 40, 400], 'plate-and-chain': [15, 100, 800],
    'plate-armor': [17, 160, 1000], 'plate-armor-half': [14, 60, 450],
  };
  const wrong = Object.entries(TABLE).filter(([slug, [ar, sdc, cost]]) => {
    const r = pf.find((x) => x.slug === slug);
    return !r || r.ar !== ar || r.sdc !== sdc || r.cost !== cost;
  });
  check('and every row matches the A.R., S.D.C. and price the table prints',
    wrong.length === 0, wrong.map(([s2]) => s2).join(', '));

  // The three leather half suits are given in prose with no price, and a
  // number there would be invented.
  const halves = ['soft-leather-half', 'hard-leather-half', 'studded-leather-half']
    .map((sl) => pf.find((x) => x.slug === sl));
  check('the three leather half suits exist', halves.every(Boolean));
  check('and none of them invents a price the book withholds',
    halves.every((h) => h && h.cost == null),
    halves.map((h) => `${h?.slug}=${h?.cost}`).join(', '));

  // Scoped to the Palladium table's own system: a Rifts shield (Madhaven's
  // tw-barrier-shield, 2026-09-24) is not one of the five and made this six.
  const shields = q("SELECT slug, sdc, cost FROM gear WHERE slug LIKE '%shield%' "
    + "AND system = 'palladium-fantasy'");
  check('all five shields are in the catalog', shields.length === 5,
    shields.map((r) => r.slug).join(', '));

  // -- the duplicates ------------------------------------------------------
  const RETIRED = ['crusader-body-armor', 'gladiator-body-armor',
    'plastic-man-body-armor', 'urban-warrior-body-armor',
    'dead-boy-armor-ca-1-heavy', 'dead-boy-armor-ca-2-light',
    'dead-boy-armor-black-market'];
  const left = q(`SELECT slug FROM gear WHERE slug IN (${RETIRED.map((r) => `'${r}'`).join(', ')})`);
  check('the duplicated armour rows are gone', left.length === 0,
    left.map((r) => r.slug).join(', '));

  // Retired keys keep resolving. That is the whole contract of the table.
  const redir = q(`SELECT from_key FROM catalog_redirects WHERE catalog = 'gear' `
    + `AND from_key IN (${RETIRED.map((r) => `'${r}'`).join(', ')})`);
  check('and every one of them still resolves through a redirect',
    redir.length === RETIRED.length, `${redir.length} of ${RETIRED.length}`);

  // 'dead-boy-body-armor' pointed at a row that was retired here. A redirect
  // to a row that no longer exists is the one failure this table exists to
  // prevent, so it is checked over the WHOLE catalog and not just these seven.
  const dangling = q("SELECT r.from_key FROM catalog_redirects r WHERE r.catalog = 'gear' "
    + 'AND NOT EXISTS (SELECT 1 FROM gear g WHERE g.id = r.to_id)');
  check('no gear redirect points at a row that no longer exists',
    dangling.length === 0, dangling.map((r) => r.from_key).join(', '));

  // The black market price was a ROW; printed 261 puts it under "Features
  // Common to All Dead Boy Armor", so it belongs to both suits.
  const deadBoy = q("SELECT slug, cost_note FROM gear WHERE slug IN "
    + "('ca-1-heavy-dead-boy-armor', 'ca-2-light-dead-boy-armor')");
  check('both Dead Boy suits carry the black market price as a note',
    deadBoy.length === 2 && deadBoy.every((r) => /Black market/.test(r.cost_note || '')),
    JSON.stringify(deadBoy.map((r) => r.cost_note)));

  // Checked and found distinct - a rating in common is not a duplicate.
  const kept = q("SELECT slug FROM gear WHERE slug IN ('bushman-trooper', "
    + "'bushman-full-composite-environmental-body-armor', 'cyber-armor', "
    + "'huntsman-plate-padded-armor-non-environmental', "
    + "'juicer-assassin-plate-armor-non-environmental')");
  check('and the five that only look like duplicates are still there',
    kept.length === 5, kept.map((r) => r.slug).join(', '));
}

// ---------- a live catalog row on a RETIRED key ----------
// BOOK-INGEST-AUDIT.md F90. A key a redirect has retired is ABSENT FROM THE
// CATALOG AND STILL SPOKEN FOR, and every collision check in the ingest path
// reads only the table - an `INSERT OR IGNORE` sees the table's UNIQUE
// constraint and nothing else. So a new row can land on a retired key, and two
// things follow, neither of which announces itself:
//
//   * the redirect stops firing, because _lib/catalog.js consults redirects
//     only for keys it does NOT find - which silently defeats whatever the
//     redirect was filed to do;
//   * on a clean rebuild the file that retired the key usually sorts LATER, so
//     the new row is created and then deleted again, every build. That is how
//     `back-pack` reached production and left a rebuilt database one gear row
//     short, with only a pinned TOTAL to say so and no row named.
//
// The block above is the hand-maintained version of this, over seven slugs it
// lists by name. This is the same rule over every catalog.
//
// INNER JOIN ON THE TARGET, mirroring `redirectTarget`. _lib/catalog-redirects.js
// says it in so many words - "a dead redirect must not block anyone from
// reusing the key" - so a redirect whose target has itself been deleted must
// NOT make this fail. Every redirect in production has a live target today, so
// the join changes nothing now and keeps the check honest when it does not.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
      '--command', `"${sql}"`]);
    const out = r.stdout || '';
    let rows = null;
    for (let at = out.indexOf('['); at >= 0 && !rows; at = out.indexOf('[', at + 1)) {
      try {
        const results = JSON.parse(out.slice(at))?.[0]?.results;
        if (Array.isArray(results)) rows = results;
      } catch { /* a bracket in wrangler's own text: try the next one */ }
    }
    // A QUERY THAT FAILED IS NOT A QUERY THAT FOUND NOTHING. Both checks below
    // pass on an empty list, so a wrong table name, a locked database or a
    // truncated answer used to read as "no offenders". The SQL is in the label
    // because check() cuts a detail at 260 characters.
    check(`the redirect guard's query was answered: ${sql}`, r.status === 0 && rows !== null,
      `exit ${r.status}: ${(out.trim() || cleanErr(r.stderr)).slice(0, 200)}`);
    return rows || [];
  };

  // catalog key -> [table, unique column], mirroring js/catalog-fields.js.
  //
  // KEYED BY THE CATALOGS KEY, NOT THE TABLE NAME, and that is load-bearing:
  // `redirectStatements` is called with the CATALOGS key, so
  // `catalog_redirects.catalog` stores `superAbilities`, never
  // `super_abilities`. This map carried `super_abilities` until
  // BOOK-INGEST-AUDIT F100, which meant the first super-ability rename or merge
  // would have tripped the guard below - and, worse, the retired-key JOIN would
  // have matched no row and skipped super abilities in silence. It was latent
  // only because no super-ability redirect exists yet (production, 2026-09-16:
  // gear 25, psionics 6, skills 27, spells 8).
  //
  // `talents` was missing too - the ninth catalog, added to four other hand
  // lists in F76 and not to this one, which nothing knew was a fifth. The smoke
  // check `every catalog is in every hand-written catalog list` now reads this
  // map as text and fails if a CATALOGS key is absent.
  const CATALOGS = {
    gear: ['gear', 'slug'],
    skills: ['skills', 'name'],
    spells: ['spells', 'name'],
    psionics: ['psionic_powers', 'name'],
    enchantments: ['enchantments', 'slug'],
    vehicles: ['vehicles', 'slug'],
    totems: ['totems', 'slug'],
    superAbilities: ['super_abilities', 'name'],
    talents: ['talents', 'name'],
    martialArtPowers: ['martial_art_powers', 'name'],
    martialArtForms: ['martial_art_forms', 'name'],
    bioEItems: ['bio_e_items', 'slug'],
    namedSkillPrograms: ['named_skill_programs', 'name'],
    // Keyed on `key`, not `name`: a Morphus entry's name repeats across tables
    // (migration 068), so a retired name would match rows in other tables.
    morphus: ['morphus_characteristics', 'key'],
    notableNpcs: ['notable_npcs', 'slug'],
    creatures: ['creatures', 'slug'],
  };

  // A catalog the redirect table uses that this map does not know would be
  // skipped IN SILENCE, and a check that can stop covering something without
  // saying so is the shape regression.yml's own header refuses. Fail loudly.
  const used = q('SELECT DISTINCT catalog FROM catalog_redirects').map((r) => r.catalog);
  // This database is built from the repo, whose data scripts file redirects, so
  // it is never legitimately empty here.
  check('the redirect table names at least one catalog', used.length > 0,
    'catalog_redirects came back empty, so the two checks below compare nothing');
  const unmapped = used.filter((c) => !CATALOGS[c]);
  check('every catalog the redirect table uses is one this check knows',
    unmapped.length === 0, unmapped.join(', '));

  const onRetired = [];
  for (const [cat, [table, key]] of Object.entries(CATALOGS)) {
    const rows = q(`SELECT t.${key} AS k FROM ${table} t `
      + `JOIN catalog_redirects r ON r.catalog = '${cat}' AND r.from_key = t.${key} `
      + `JOIN ${table} live ON live.id = r.to_id`);
    for (const row of rows) onRetired.push(`${cat}: ${row.k}`);
  }
  check('no live catalog row sits on a key a redirect has retired',
    onRetired.length === 0, onRetired.join(', '));
}

// ---------- a class that supersedes its race ----------
// BOOK-INGEST-AUDIT.md F11. The Cosmo-Knight is a transformation: the entry
// prints its own dice, M.D.C. and P.P.E., and its skills line says the skills
// of the past life are lost. Composed race-first it arrived wrong in 56 of its
// 57 possible pairings.
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];
  const races = classes.filter((c) => c.category === 'rcc');
  const flagged = classes.filter((c) => c.supersedes_race === true);

  // The flag is opt-in and only an O.C.C. can act on it.
  const misplaced = flagged.filter((c) => c.category !== 'occ');
  check('every class declaring supersedes_race is an O.C.C.',
    misplaced.length === 0, misplaced.map((c) => c.id).join(', '));

  // The mean of an attribute expression, computed here rather than imported, so
  // this checks the parser's answer instead of restating it.
  const reach = (e) => {
    const m = String(e ?? '').trim().match(/^(\d+)d(\d+)(?:x(\d+))?(?:([+-])(\d+))?$/i);
    if (!m) return null;
    const mult = m[3] ? +m[3] : 1;
    return ((+m[1] + (+m[1] * +m[2])) * mult) / 2 + (m[4] ? (m[4] === '-' ? -1 : 1) * +m[5] : 0);
  };

  const lostPool = [], carried = [], weaker = [], invented = [];
  let pairs = 0;
  for (const occ of flagged) {
    const own = new Set((occ.skills?.occ_skills || []).filter((e) => e?.name).map((e) => e.name));
    for (const r of races) {
      pairs++;
      const c = combineClasses(r, occ);

      // The transformed body is the class's, not the race's.
      for (const k of ['hit_points_base', 'sdc_base', 'mdc_base', 'ppe_base', 'starting_money']) {
        if (occ[k] != null && c[k] !== occ[k]) lostPool.push(`${r.id}+${occ.id}: ${k}`);
      }
      // "the skills of his past life are lost and the character is reborn"
      const through = (c.skills?.occ_skills || []).filter((e) => e?.name && !own.has(e.name));
      if (through.length) carried.push(`${r.id}+${occ.id}: ${through.length}`);

      // Attributes are the carve-out: whichever reaches higher, per attribute,
      // and never below what the class prints on its own.
      for (const a of ['IQ', 'ME', 'MA', 'PS', 'PP', 'PE', 'PB', 'Spd']) {
        const got = c.attribute_dice?.[a];
        if (got == null) continue;
        if (got !== occ.attribute_dice?.[a] && got !== r.attribute_dice?.[a]) {
          invented.push(`${r.id}+${occ.id}: ${a}`);
        }
        const mine = reach(occ.attribute_dice?.[a]), now = reach(got);
        if (mine != null && now != null && now < mine) weaker.push(`${r.id}+${occ.id}: ${a} ${got} < ${occ.attribute_dice[a]}`);
      }
    }
  }
  check('a superseding class composes against every race',
    flagged.length === 0 || pairs === flagged.length * races.length,
    `${flagged.length} flagged x ${races.length} races = ${pairs}`);
  check('and keeps its own pools rather than the race\'s',
    lostPool.length === 0, lostPool.slice(0, 5).join('; '));
  check('and no past-life skill survives the transformation',
    carried.length === 0, carried.slice(0, 5).join('; '));
  check('and no attribute comes out below what the class prints alone',
    weaker.length === 0, weaker.slice(0, 5).join('; '));
  check('and every attribute expression is one of the two, never invented',
    invented.length === 0, invented.slice(0, 5).join('; '));

  // THE POSTURE. Every class WITHOUT the flag must compose exactly as it did
  // before F11 - race-primary, pools from the race wherever it states them.
  const plain = classes.filter((c) => c.category === 'occ' && c.supersedes_race !== true);
  const drifted = [];
  for (const occ of plain.slice(0, 25)) {
    for (const r of races.slice(0, 12)) {
      const c = combineClasses(r, occ);
      // A key the occupation opts into through `overrides_race` (F111) is its
      // own by declaration and is checked in the block below, not here.
      const taken = Array.isArray(occ.overrides_race) ? occ.overrides_race : [];
      // starting_money joined this list with F111, the second key an
      // occupation may now opt into, so its race-first default is asserted too.
      for (const k of ['mdc_base', 'ppe_base', 'sdc_base', 'starting_money']) {
        if (taken.includes(k)) continue;
        // And a key the RACE yields to this occupation's group through
        // `yields_to_occupation` (F111, the Larhold part), likewise below.
        const yielded = r.yields_to_occupation?.[k];
        if (Array.isArray(yielded) && yielded.includes(occ.occ_group) && occ[k] != null) continue;
        if (r[k] != null && c[k] !== r[k]) drifted.push(`${r.id}+${occ.id}: ${k}`);
      }
    }
  }
  check('and an occupation without the flag still loses its pools to the race',
    drifted.length === 0, drifted.slice(0, 5).join('; '));
}

// ---------- an occupation that takes its P.P.E. or money over the race ----------
// BOOK-INGEST-AUDIT.md F111, taken 2026-09-27 as an OPT-IN per occupation on
// Nate's word, not as the global rule it proposed: a census of every legal
// published pairing found that rule would move ~9,390 pairings' P.P.E. (2,451
// of them down) and ~6,048 pairings' money. `overrides_race` lists which of
// ppe_base and starting_money the occupation takes over.
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];
  const byId = new Map(classes.map((c) => [c.id, c]));
  const races = classes.filter((c) => c.category === 'rcc');
  const takers = classes.filter((c) => c.overrides_race != null);

  // PINNED BY NAME, because the key reaches every race the occupation can be
  // taken with: adding it to an occupation open to all races (the Larhold
  // Shaman, which F111 names) moves some 200 pairings, the ADD and own-figure
  // races among them. That should be a decision someone makes, so it fails here.
  // Rifts World Book 32: Lemuria prints the Serpent Hunter its own P.P.E.
  // (printed 76: P.E. x2, +2D6 per level) for the eleven spells it grants, and
  // the class is open to every race (95% are Lemurians), so the override
  // reaches them all. Added 2026-10-05 with the class.
  // Palladium Fantasy Book 9: The Baalgor Wastelands: the Quorian
  // Oneiromancer is the Psi-Mystic in all respects (printed 57), P.P.E.
  // included, and the Soldier of Darkness prints its own P.E. x2 +2D6 per
  // level (printed 144). Each pairs with one race only. Added 2026-10-10.
  // Rifts Dimension Book 14: The Thundercloud Galaxy: the Shakdan
  // Doctor/Interrogator prints its own P.P.E. (printed 74) over the Shakdan
  // race's 6D6 (printed 73), and pairs with the Shakdan only. Added 2026-12-04.
  const want = ['arkhon-esp-specialist', 'arkhon-spectral-hunter', 'kwarla-mystic', 'quorian-oneiromancer', 'serpent-hunter', 'shakdan-doctor-interrogator', 'soldier-of-darkness'];
  const got = takers.map((c) => c.id).sort();
  check('the occupations declaring overrides_race are the pinned ones',
    JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)}`);

  // Each taker composes to its OWN value for every listed key, with every race
  // it can be taken with; every key it does not list stays the race's.
  const wrong = [];
  for (const occ of takers) {
    const only = occ.race_restrictions?.only;
    const with_ = Array.isArray(only) ? races.filter((r) => only.includes(r.id)) : races;
    for (const r of with_) {
      const c = combineClasses(r, occ);
      for (const k of ['ppe_base', 'starting_money']) {
        // A key the RACE yields to this occupation's group is the occupation's
        // too, the same rule the yield check below states from the other side.
        // No taker met a yielding race on an unlisted key until the Serpent
        // Hunter (men-of-arms, open to every race) met the Larhold Barbarian,
        // which yields its money to men-of-arms.
        const yielded = r.yields_to_occupation?.[k];
        const listed = occ.overrides_race.includes(k)
          || (Array.isArray(yielded) && yielded.includes(occ.occ_group));
        const expect = listed && occ[k] != null ? occ[k] : (r[k] ?? occ[k]);
        if (c[k] !== expect) wrong.push(`${r.id}+${occ.id}: ${k} ${c[k]} (want ${expect})`);
      }
    }
  }
  check('and each composes to its own figure for the keys it lists, and only those',
    takers.length > 0 && wrong.length === 0, wrong.slice(0, 5).join('; '));

  // The two production pairings, against the stored figures the book prints:
  // South America 2 printed 74 (2D4x1000) and 76 (2D6x1000) over the Arkhon
  // R.C.C.'s 1D6x1000 (printed 73).
  const arkhon = byId.get('arkhon');
  const hunter = byId.get('arkhon-spectral-hunter');
  const esp = byId.get('arkhon-esp-specialist');
  check('an Arkhon Spectral Hunter starts with its own 2D4x1000, not the race\'s 1D6x1000',
    !!(arkhon && hunter) && arkhon.starting_money === '1d6x1000'
    && combineClasses(arkhon, hunter).starting_money === '2d4x1000',
    arkhon && hunter ? String(combineClasses(arkhon, hunter).starting_money) : 'class missing');
  check('and an Arkhon ESP Specialist with its own 2D6x1000',
    !!(arkhon && esp) && combineClasses(arkhon, esp).starting_money === '2d6x1000',
    arkhon && esp ? String(combineClasses(arkhon, esp).starting_money) : 'class missing');
}

// ---------- a race that yields its P.P.E. or money to an occupation ----------
// BOOK-INGEST-AUDIT.md F111, the Larhold part, taken 2026-09-27 on Nate's word
// as a RACE-side key: the Larhold Shaman is open to every race, so the
// occupation-side `overrides_race` would have reached the races whose P.P.E.
// adds to a mage's or prints its own. `yields_to_occupation` maps ppe_base or
// starting_money to the occupation groups whose stated figure wins it, and
// only a race whose own book says so carries it.
{
  const classes = (await api('GET', '/classes')).body.classes || [];
  const byId = new Map(classes.map((c) => [c.id, c]));
  const races = classes.filter((c) => c.category === 'rcc');
  const occs = classes.filter((c) => c.category === 'occ');
  const yielders = races.filter((c) => c.yields_to_occupation != null);

  // PINNED BY NAME: each of these prints its P.P.E. as the figure for a
  // character who does NOT take a magic (or, in Palladium Fantasy, clergy)
  // occupation - Underseas printed 99, PF printed 289 and 291, South America 2
  // printed 186, Canada printed 131 (the Aardan Tek's "5D6 or per magic
  // O.C.C."), and D-Bees of North America printed 26 (the A'rac's identical
  // "2D6 or per magic O.C.C."), and Rifts World Book 32: Lemuria printed 49
  // (the Lemurian's 5D6 + P.E. is the figure of one "who does not take up a
  // magic O.C.C.") and printed 41-42 (the Ichthylean, whose only printed
  // occupations are magic ones; its page gives a mage no figure, and the
  // yield is the importer's reading, recorded in the survey).
  // A race added here should be a decision someone
  // reads the book for, and the ADD races (rifts-cyclops, rifts-elf) must never
  // be among them.
  // Palladium Fantasy Book 9: The Baalgor Wastelands prints the Cyclops's
  // and the Nimro's P.P.E. with "or by magic O.C.C." (printed 40 and 43);
  // these are the Palladium Fantasy rows, not rifts-cyclops. Added 2026-10-10.
  // Rifts World Book 21: Splynn Dimensional Market printed 81 gives the
  // Octoman "P.P.E. Base: 4D6, unless a magic O.C.C. is selected". 2026-11-19.
  // Printed 85-87 gives the Pythonan 3D6+10, or the usual for a magic O.C.C. if
  // one is selected. 2026-11-19.
  // Rifts Dimension Book 3: Phase World Sourcebook printed 15-16 gives the Oni
  // a P.P.E. that a magic O.C.C. replaces. 2026-12-01.
  // Rifts Dimension Book 5: The Anvil Galaxy: the Iborian Healer's racial
  // character who takes another O.C.C. has that occupation's money (printed 39),
  // and the Ultrovian's P.P.E. gives way to a magic O.C.C.'s (printed 61-62).
  // The same book printed 44-45 gives the Star Elf "5D6 or by magic O.C.C.".
  // 2026-12-02.
  const want = ['aardan-tek', 'amphib', 'arac', 'cyclops', 'draconid', 'elf', 'human', 'iborian-healer', 'ichthylean', 'larhold-barbarian', 'lemurian', 'nimro', 'octoman', 'phase-world-sourcebook-oni', 'pythonan', 'star-elf', 'ultrovian'];
  const got = yielders.map((c) => c.id).sort();
  check('the races declaring yields_to_occupation are the pinned ones',
    JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)}`);

  // Every legal pairing of each: a key the race yields to the occupation's
  // group is the occupation's when it states one, and every other stays the
  // race's. Legal as the wizard offers it: same system, both restrictions.
  const wrong = [];
  let pairs = 0;
  for (const r of yielders) {
    for (const occ of occs) {
      if (occ.system !== r.system || occ.supersedes_race === true) continue;
      if (!occAllowedForRace(r, occ).allowed || !raceAllowedForOcc(occ, r).allowed) continue;
      pairs++;
      const c = combineClasses(r, occ);
      for (const k of ['ppe_base', 'starting_money']) {
        const groups = r.yields_to_occupation[k];
        const takes = (Array.isArray(groups) && groups.includes(occ.occ_group))
          || (Array.isArray(occ.overrides_race) && occ.overrides_race.includes(k));
        const expect = takes && occ[k] != null ? occ[k] : (r[k] ?? occ[k]);
        if (c[k] !== expect) wrong.push(`${r.id}+${occ.id}: ${k} ${c[k]} (want ${expect})`);
      }
    }
  }
  check('and each yields exactly the keys and groups it names, in every legal pairing',
    yielders.length > 0 && pairs > 0 && wrong.length === 0, `${pairs} pairings; ` + wrong.slice(0, 5).join('; '));

  // The pairing F111 opened on, against the stored figures the book prints:
  // the Shaman's 3D6x10 + P.E. and 2D6x1000 (printed 189-190) over the
  // Barbarian's 3D6 and 1D6x1000 (printed 186).
  const larhold = byId.get('larhold-barbarian');
  const shaman = byId.get('larhold-shaman');
  const ls = larhold && shaman ? combineClasses(larhold, shaman) : null;
  check('a Larhold Shaman casts from the Shaman\'s P.P.E., not the Barbarian\'s 3D6',
    !!ls && larhold.ppe_base === '3d6' && /^3d6x10/.test(shaman.ppe_base) && ls.ppe_base === shaman.ppe_base,
    ls ? String(ls.ppe_base) : 'class missing');
  check('and starts with the Shaman\'s 2D6x1000, not the Barbarian\'s 1D6x1000',
    !!ls && larhold.starting_money === '1d6x1000' && ls.starting_money === '2d6x1000',
    ls ? String(ls.starting_money) : 'class missing');
  // And the ADD race beside it, which carries no key, is untouched.
  const cyclops = byId.get('rifts-cyclops');
  const llw = byId.get('ley-line-walker');
  check('while a Cyclops ley line walker keeps the race\'s P.P.E. (its book adds, so it yields nothing)',
    !!(cyclops && llw) && cyclops.yields_to_occupation == null
    && combineClasses(cyclops, llw).ppe_base === cyclops.ppe_base,
    cyclops && llw ? String(combineClasses(cyclops, llw).ppe_base) : 'class missing');
  // Palladium Fantasy: "2D6 for most adults, unless a mage or clergy O.C.C."
  const human = byId.get('human');
  const wizard = byId.get('wizard');
  const priest = byId.get('priest-of-light');
  check('a PF human wizard and priest of light take their occupation\'s P.P.E., not the race\'s 2D6',
    !!(human && wizard && priest) && human.ppe_base === '2d6'
    && combineClasses(human, wizard).ppe_base === wizard.ppe_base
    && combineClasses(human, priest).ppe_base === priest.ppe_base,
    human && wizard ? String(combineClasses(human, wizard).ppe_base) : 'class missing');
}

// ---------- a race that keeps only a few skills in a pairing ----------
// BOOK-INGEST-AUDIT.md F114, taken 2026-09-27: a race's `pairing_skills` names
// which of its named occ_skills survive a pairing, where its book's R.C.C. list
// is the kit of a member who takes no occupation. F11's union stays the default
// for every race that does not declare it.
{
  const classes = (await api('GET', '/classes')).body.classes || [];
  const byId = new Map(classes.map((c) => [c.id, c]));
  const races = classes.filter((c) => c.category === 'rcc');
  const occs = classes.filter((c) => c.category === 'occ');
  const keepers = races.filter((c) => c.pairing_skills != null);

  // PINNED BY NAME: a wrap-aware search of every cached book on 2026-09-27
  // found only South America 2 printed 186 keeping a subset of a full R.C.C.
  // list; every other "in addition to O.C.C. skills" race ADDS its list. A
  // race added here should be a decision someone reads the book for.
  // Rifts Dimension Book 5: The Anvil Galaxy, read 2026-12-02: the Iborian
  // Healer, Kelesh Collector and Sinestrian Mechanic rows each print an R.C.C.
  // list that a character taking another O.C.C. does not keep (printed 39-43),
  // and so do the True Naruni's and Uteni's (printed 48-51), so only the
  // book-wide native language lines (printed 34) survive.
  const want = ['iborian-healer', 'kelesh-collector', 'larhold-barbarian', 'sinestrian-mechanic', 'true-naruni', 'uteni'];
  const got = keepers.map((c) => c.id).sort();
  check('the races declaring pairing_skills are the pinned ones',
    JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)}`);

  // Every legal pairing of each: none of the race's unlisted named skills and
  // none of its choice groups survive unless the occupation grants them too.
  const leaked = [];
  let pairs = 0;
  for (const r of keepers) {
    const kept = new Set(r.pairing_skills.map((p) => String(p.name).toLowerCase()));
    for (const occ of occs) {
      if (occ.system !== r.system || occ.supersedes_race === true) continue;
      if (!occAllowedForRace(r, occ).allowed || !raceAllowedForOcc(occ, r).allowed) continue;
      pairs++;
      const c = combineClasses(r, occ).skills.occ_skills;
      const occNamed = new Set((occ.skills?.occ_skills || []).filter((s) => s.name).map((s) => String(s.name).toLowerCase()));
      for (const s of r.skills?.occ_skills || []) {
        if (s.name) {
          const k = String(s.name).toLowerCase();
          const held = c.some((x) => x.name && String(x.name).toLowerCase() === k);
          if (kept.has(k) !== held && !occNamed.has(k)) leaked.push(`${r.id}+${occ.id}: ${s.name} ${held ? 'held' : 'lost'}`);
        } else if (c.includes(s)) {
          leaked.push(`${r.id}+${occ.id}: a race choice group`);
        }
      }
    }
  }
  check('and each keeps exactly the skills it lists, in every legal pairing',
    keepers.length > 0 && pairs > 0 && leaked.length === 0, `${pairs} pairings; ` + leaked.slice(0, 5).join('; '));

  // The pairing F114 opened on, against the book: War Bison at the Shaman's
  // own 60 over the key's 50, W.P. Archery and Language: Larhold kept, and
  // none of Detect Ambush, the second Hand to Hand or the race's W.P. pick.
  const larhold = byId.get('larhold-barbarian');
  const shaman = byId.get('larhold-shaman');
  const ls = larhold && shaman ? combineClasses(larhold, shaman).skills.occ_skills : null;
  const base = (n) => ls?.find((s) => s.name === n)?.base;
  check('a Larhold Shaman keeps War Bison at its own 60, W.P. Archery and Language: Larhold 98',
    !!ls && base('Riding: War Bison') === 60 && base('W.P. Archery') === 0 && base('Language: Larhold') === 98,
    ls ? `${base('Riding: War Bison')}/${base('W.P. Archery')}/${base('Language: Larhold')}` : 'class missing');
  check('and none of the race\'s Detect Ambush, Hand to Hand: Expert or W.P. of choice',
    !!ls && base('Detect Ambush') == null && base('Hand to Hand: Expert') == null
    && !ls.some((s) => !s.name && (s.categories || []).includes('Weapon Proficiencies')),
    ls ? ls.map((s) => s.name || '[group]').join(', ') : 'class missing');
  const llw = byId.get('ley-line-walker');
  const ll = larhold && llw ? combineClasses(larhold, llw).skills.occ_skills : null;
  check('and a Larhold ley line walker carries War Bison at the key\'s 50',
    !!ll && ll.find((s) => s.name === 'Riding: War Bison')?.base === 50,
    ll ? String(ll.find((s) => s.name === 'Riding: War Bison')?.base) : 'class missing');

  // The Hand to Hand price list in a pairing is the occupation's, and NONE
  // where the occupation states none (Nate, 2026-10-12, for every race; the
  // aside under F114). It was the race's as a fallback, so a Larhold
  // Cyber-Knight bought styles off the Barbarian's list over the Martial Arts
  // the Cyber-Knight grants.
  const ck = byId.get('cyber-knight');
  const lck = larhold && ck ? combineClasses(larhold, ck) : null;
  check('a Larhold Cyber-Knight carries no Hand to Hand price list, where the Cyber-Knight states none',
    !!lck && larhold.skills?.hand_to_hand != null && ck.skills?.hand_to_hand == null
    && lck.skills.hand_to_hand === undefined,
    lck ? JSON.stringify(lck.skills.hand_to_hand) : 'class missing');
  const h2hKept = [];
  const h2hLent = [];
  let statesOne = 0;
  let statesNone = 0;
  for (const r of races) {
    if (r.skills?.hand_to_hand == null) continue;
    for (const occ of occs) {
      if (occ.system !== r.system || occ.supersedes_race === true) continue;
      if (!occAllowedForRace(r, occ).allowed || !raceAllowedForOcc(occ, r).allowed) continue;
      const got = combineClasses(r, occ).skills.hand_to_hand;
      if (occ.skills?.hand_to_hand != null) {
        statesOne++;
        if (JSON.stringify(got) !== JSON.stringify(occ.skills.hand_to_hand)) h2hKept.push(`${r.id}+${occ.id}`);
      } else {
        statesNone++;
        if (got !== undefined) h2hLent.push(`${r.id}+${occ.id}`);
      }
    }
  }
  check('and in every legal pairing of a race with a price list, an occupation that states one keeps exactly its own',
    statesOne > 0 && h2hKept.length === 0, `${statesOne} pairings; ` + h2hKept.slice(0, 5).join('; '));
  check('and one that states none is lent nothing by the race',
    statesNone > 0 && h2hLent.length === 0, `${statesNone} pairings; ` + h2hLent.slice(0, 5).join('; '));
  const alone = larhold ? composeClass({ rcc: larhold }) : null;
  check('while a Larhold played with no occupation keeps its own price list',
    !!alone && alone.skills?.hand_to_hand != null
    && JSON.stringify(alone.skills.hand_to_hand) === JSON.stringify(larhold.skills.hand_to_hand),
    alone ? JSON.stringify(alone.skills?.hand_to_hand) : 'class missing');
}

// ---------- a race that takes fewer of a paired occupation's picks ----------
// BOOK-INGEST-AUDIT.md F129, the mechanic built 2026-10-13: a race's
// `pairing_counts` cuts the related and secondary counts of the occupation it
// pairs with, by a factor or a cap, for every occupation or the ones it names.
// The occupation's whole counts stay the default for every race without it.
{
  const classes = (await api('GET', '/classes')).body.classes || [];
  const races = classes.filter((c) => c.category === 'rcc');
  const occIds = new Set(classes.filter((c) => c.category === 'occ').map((c) => c.id));
  const trimmers = classes.filter((c) => c.pairing_counts != null);

  // PINNED BY NAME: the two classes whose book prints a cut (`~186`, D-Bees of
  // North America printed 144 and 145). A race added here should be a decision
  // someone reads the book for. Rifts World Book 21: Splynn Dimensional
  // Market printed 85-87 halves the Pythonan's O.C.C. Related and Secondary
  // skills. Added 2026-11-19. Printed 89-90 of the same book halves the
  // Rulian Translator's for any scholar or adventurer O.C.C. Added 2026-11-19.
  // Rifts World Book 36: Sovietski printed 66-68 cuts the Shu-Shuum's O.C.C.
  // Related and Secondary skills to zero with any O.C.C. Added 2026-11-22.
  // Rifts Dimension Book 4: Skraypers printed 61 halves the Rithe's O.C.C.
  // Related and Secondary skills with virtually any O.C.C. Added 2026-12-03.
  // Rifts Dimension Book 12: Dimensional Outbreak halves the O.C.C. Related
  // and Secondary skills of the Mercurial (printed 167-169) and of the Zangerine
  // warrior (printed 176). Added 2026-12-04.
  const want = ['mercurial', 'nmbyr-gorilla-man', 'noli-bushman', 'pythonan', 'rithe', 'rulian-translator', 'sovietski-shu-shuum', 'zangerine'];
  const got = trimmers.map((c) => c.id).sort();
  check('the races declaring pairing_counts are the pinned ones',
    races.length > 0 && JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)}`);

  // What each one's page asks for, composed through the real parser against
  // the occupations this build holds. The Noli's is "reduce to three each" for
  // two occupations, so the Cowboy keeps its counts and a list already under
  // three is left alone; the N'mbyr's is "by half" for any occupation, an odd
  // count rounding down (Nate, 2026-10-12).
  const byId = new Map(classes.map((c) => [c.id, c]));
  const count = (c, key) => (typeof c?.skills?.[key]?.count === 'number' ? c.skills[key].count : null);
  const pair = (c) => `${count(c, 'occ_related_skills')}/${count(c, 'secondary_skills')}`;
  const [noli, nmbyr, scout, vagabond, cowboy, grunt] =
    ['noli-bushman', 'nmbyr-gorilla-man', 'wilderness-scout', 'vagabond', 'cowboy', 'coalition-grunt'].map((id) => byId.get(id));
  const have = !!(noli && nmbyr && scout && vagabond && cowboy && grunt);
  const atMost3 = (n) => (n == null ? null : Math.min(n, 3));
  const halved = (n) => (n == null ? null : Math.floor(n / 2));
  const wantPair = (occ, f) => `${f(count(occ, 'occ_related_skills'))}/${f(count(occ, 'secondary_skills'))}`;
  check('a Noli Wilderness Scout and a Noli Vagabond have at most three of each',
    have && pair(combineClasses(noli, scout)) === wantPair(scout, atMost3)
      && pair(combineClasses(noli, vagabond)) === wantPair(vagabond, atMost3)
      && count(combineClasses(noli, vagabond), 'occ_related_skills') === 3,
    have ? `scout ${pair(combineClasses(noli, scout))}, vagabond ${pair(combineClasses(noli, vagabond))}` : 'class missing');
  check('and a Noli Cowboy keeps the Cowboy\'s counts',
    have && pair(combineClasses(noli, cowboy)) === pair(cowboy) && count(cowboy, 'occ_related_skills') > 3,
    have ? `${pair(combineClasses(noli, cowboy))} of ${pair(cowboy)}` : 'class missing');
  check('and a N\'mbyr Coalition Grunt has half of each, an odd count rounded down',
    have && pair(combineClasses(nmbyr, grunt)) === wantPair(grunt, halved)
      && count(grunt, 'occ_related_skills') % 2 === 1
      && count(combineClasses(nmbyr, grunt), 'occ_related_skills') === (count(grunt, 'occ_related_skills') - 1) / 2,
    have ? `${pair(combineClasses(nmbyr, grunt))} of ${pair(grunt)}` : 'class missing');

  // The parser cannot see the catalog, so an occupation id it accepts may name
  // nothing - and an entry that reaches no occupation trims nothing, silently.
  const strays = [];
  for (const r of trimmers) {
    for (const entry of r.pairing_counts) {
      for (const id of entry.occupations || []) if (!occIds.has(id)) strays.push(`${r.id}: ${id}`);
    }
  }
  check('and every occupation one names is a published O.C.C.', strays.length === 0, strays.join('; '));
}

// ---------- a pool formula copied from its neighbour ----------
// BOOK-INGEST-AUDIT.md F17. The Crazy's `isp_base` was "6d6" where its book
// prints "6D6 plus the M.E. attribute number, +1D6 per level" - and two lines
// below on the same page sits "P.P.E. Base: 6D6 P.P.E.", which the class stores
// correctly. Two adjacent figures, identical at a glance, only one carrying the
// extra terms.
//
// An INVARIANT rather than a fix: a class whose I.S.P. and P.P.E. formulas are
// the identical string is not proof of anything, but it is the shape this error
// takes and it costs one comparison to ask. Zero across the corpus after F17.
//
// A class whose page was read and DOES print the same formula twice is named
// here with the page, and only that class is excused.
const POOL_TWINS_READ = {
  // England printed 143 (cache p144): "Each of the four life nodes has 4D6x10
  // P.P.E." and the same for I.S.P., each with its own all-four bonus; the
  // stat summary on printed 144 repeats both. Read 2026-11-12.
  ogeeyin: '4d6x10',
  // Vampire Kingdoms printed 162 (cache p162): "P.P.E.: 1D6x10, I.S.P.:
  // 1D6x10" on one line of the Ti-Xibalban stat block, read off a render
  // whose folio prints 162. Read 2026-12-06.
  'ti-xibalban': '1d6x10',
};
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];
  const twins = classes.filter((c) => {
    const isp = c.psionics?.isp_base, ppe = c.ppe_base;
    const same = isp && ppe && String(isp).trim().toLowerCase() === String(ppe).trim().toLowerCase();
    return same && POOL_TWINS_READ[c.id] !== String(ppe).trim().toLowerCase();
  });
  check('no class states the same formula for its I.S.P. and its P.P.E.',
    twins.length === 0,
    twins.map((c) => `${c.id}: ${c.ppe_base}`).join('; ')
      + ' - check the page; the two sit next to each other in a stat block');
}

// ---------- psionic category vocabulary ----------
// BOOK-INGEST-AUDIT.md F15. `categories_allowed` gates the psionic picker by
// EXACT category name, and the Crazy asked for "Psychic Sensitive" and
// "Physical Psychic" - the words its own book prints, and not the words the
// catalog files powers under. Three starting picks from a pool of nothing, and
// nothing said so.
//
// This is the psionic twin of the restriction failure class-import documents:
// six classes naming `Robots and Power Armor` after the catalog renamed that
// row. An unmatched name fails silently. It fails CLOSED here, which is the
// safer direction and the reason it went unnoticed.
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];
  const cats = new Set(((await api('GET', '/catalogs')).body.psionics || [])
    .map((p) => String(p.category ?? '').trim().toLowerCase()).filter(Boolean));

  const powerNames = new Set(((await api('GET', '/catalogs')).body.psionics || [])
    .map((p) => String(p.name ?? '').trim().toLowerCase()).filter(Boolean));
  const orphans = [];
  const deadNames = [];
  let entries = 0;
  let narrowed = 0;
  for (const c of classes) {
    const blocks = [c.psionics, ...((c.special_abilities || [])
      .filter((d) => d && typeof d === 'object' && d.psionics).map((d) => d.psionics))];
    for (const p of blocks) {
      for (const entry of (p?.categories_allowed || [])) {
        entries++;
        // An entry is a plain string or an object narrowing itself with
        // only/except since F16, so the NAME is what has to resolve.
        const name = typeof entry === 'string' ? entry : entry?.name;
        if (!cats.has(String(name).trim().toLowerCase())) orphans.push(`${c.id}: ${name}`);
        // And a narrowing that names a power the catalog does not carry
        // excludes nothing, silently - the Robots and Power Armor failure,
        // on the psionic side. "Object Read" is that trap here: the row is
        // "Object Read (Psychometry)".
        for (const key of ['only', 'except']) {
          for (const n of (entry && typeof entry === 'object' && entry[key]) || []) {
            narrowed++;
            if (!powerNames.has(String(n).trim().toLowerCase())) {
              deadNames.push(`${c.id}: ${key} "${n}"`);
            }
          }
        }
      }
    }
  }
  check('the psionic catalog reports categories at all', cats.size >= 4, [...cats].join(', '));
  check('every categories_allowed entry names a category the catalog has',
    entries > 0 && orphans.length === 0,
    `${orphans.length} of ${entries} resolve to nothing: ${orphans.slice(0, 6).join('; ')}`);
  // The check after this one passes on an empty list, so count what it judged.
  check('at least 50 only/except names were reached', narrowed >= 50, `found ${narrowed}`);
  check('and every only/except inside one names a power it has',
    deadNames.length === 0,
    `${deadNames.length} exclude or admit nothing: ${deadNames.slice(0, 6).join('; ')}`);
}

// ---------- magic composition ----------
// BOOK-INGEST-AUDIT.md F14, the magic half of F10. Thirteen races and eighteen
// occupations state `magic`; before the merge the occupation won all 234 pairs
// outright, with no comparison at all.
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];
  const races = classes.filter((c) => c.category === 'rcc' && c.magic);
  const occs = classes.filter((c) => c.category === 'occ' && c.magic);
  const norm = (x) => String((typeof x === 'string' ? x : x?.name) ?? '').trim().toLowerCase();

  const lostSpells = [], lostLevels = [], weakened = [], wrongType = [];
  // A superseding occupation is a transformation that takes every former
  // ability, so its pairs carry its own magic alone (combine.js hands back
  // `occ.magic || rcc.magic`) and the add-up below does not apply to them.
  // Rifts Dimension Book 12: Dimensional Outbreak's Demon Knight (printed
  // 113) is the first superseding occupation to state magic. Added 2026-12-04.
  const supersededWrong = [];
  let superseded = 0;
  let pairs = 0;
  for (const r of races) {
    for (const o of occs) {
      pairs++;
      if (o.supersedes_race === true) {
        superseded++;
        if (JSON.stringify(combineClasses(r, o).magic) !== JSON.stringify(o.magic)) {
          supersededWrong.push(`${r.id}+${o.id}`);
        }
        continue;
      }
      const c = combineClasses(r, o).magic || {};
      const held = new Set((c.spells || []).map(norm));
      for (const x of [...(r.magic.spells || []), ...(o.magic.spells || [])]) {
        if (!held.has(norm(x))) lostSpells.push(`${r.id}+${o.id}: ${norm(x)}`);
      }
      const levels = new Set(c.spell_levels_allowed || []);
      for (const L of [...(r.magic.spell_levels_allowed || []), ...(o.magic.spell_levels_allowed || [])]) {
        if (!levels.has(L)) lostLevels.push(`${r.id}+${o.id}: level ${L}`);
      }
      for (const k of ['spells_starting', 'spells_per_level']) {
        const floor = Math.max(Number.isFinite(r.magic[k]) ? r.magic[k] : -Infinity,
                               Number.isFinite(o.magic[k]) ? o.magic[k] : -Infinity);
        if (floor > -Infinity && !(c[k] >= floor)) weakened.push(`${r.id}+${o.id}: ${k} ${c[k]} < ${floor}`);
      }
      // The type is a KIND, not a degree - the occupation's statement about how
      // it casts must not be overwritten by a race's generic "spell".
      if (o.magic.type !== undefined && c.type !== o.magic.type) {
        wrongType.push(`${r.id}+${o.id}: ${c.type} not ${o.magic.type}`);
      }
    }
  }
  check('every magic race composes with every magic occupation',
    pairs === races.length * occs.length && pairs > 0,
    `${races.length} races x ${occs.length} occupations = ${pairs}`);
  check('and no granted spell is lost to composition',
    lostSpells.length === 0, lostSpells.slice(0, 5).join('; '));
  check('and no allowed spell level is lost',
    lostLevels.length === 0, lostLevels.slice(0, 5).join('; '));
  check('and no starting count comes out below what either side states alone',
    weakened.length === 0, weakened.slice(0, 5).join('; '));
  check('and the magic TYPE is the occupation\'s wherever it states one',
    wrongType.length === 0, wrongType.slice(0, 5).join('; '));
  check('and a superseding occupation\'s pairs carry its own magic alone',
    superseded > 0 && supersededWrong.length === 0, `${supersededWrong.length} of ${superseded}: ${supersededWrong.slice(0, 5).join('; ')}`);
}

// ---------- psionics composition ----------
// BOOK-INGEST-AUDIT.md F10. Composing a psychic race with a psychic occupation
// used to keep ONE of the two blocks and throw the other away entire. Measured
// on the live catalog the day it was fixed: 19 races and 19 occupations state
// psionics, and 113 of their 361 pairings discarded a block with content in it.
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];
  const races = classes.filter((c) => c.category === 'rcc' && c.psionics);
  const occs = classes.filter((c) => c.category === 'occ' && c.psionics);
  const norm = (x) => String((typeof x === 'string' ? x : x?.name) ?? '').trim().toLowerCase();

  const lostPowers = [];
  const lostCats = [];
  const weakened = [];
  const droppedTier = [];
  const noIsp = [];
  let pairs = 0;
  for (const r of races) {
    for (const o of occs) {
      pairs++;
      const c = combineClasses(r, o).psionics || {};
      const R = r.psionics, O = o.psionics;

      // Nothing either side grants outright may vanish. This is the finding.
      const held = new Set((c.powers || []).map(norm));
      for (const x of [...(R.powers || []), ...(O.powers || [])]) {
        if (!held.has(norm(x))) lostPowers.push(`${r.id}+${o.id}: ${norm(x)}`);
      }
      const cats = new Set((c.categories_allowed || []).map(norm));
      for (const x of [...(R.categories_allowed || []), ...(O.categories_allowed || [])]) {
        if (!cats.has(norm(x))) lostCats.push(`${r.id}+${o.id}: ${norm(x)}`);
      }

      // A count may never come out below what either side states ALONE. Written
      // as an inequality rather than a rule, because the rule is what is being
      // tested: preferring the occupation's figure - which is what F10 asked
      // for - is lower in the majority of these pairs.
      for (const k of ['powers_starting', 'powers_per_level']) {
        const floor = Math.max(Number.isFinite(R[k]) ? R[k] : -Infinity,
                               Number.isFinite(O[k]) ? O[k] : -Infinity);
        if (floor > -Infinity && !(c[k] >= floor)) weakened.push(`${r.id}+${o.id}: ${k} ${c[k]} < ${floor}`);
      }

      // The tier is the one thing the pre-F10 comment was right about.
      const rank = (t) => ['minor', 'major', 'master'].indexOf(norm(t));
      if (rank(c.type) < Math.max(rank(R.type), rank(O.type))) droppedTier.push(`${r.id}+${o.id}`);

      // An I.S.P. formula is always one of the two, never invented and never
      // blanked - the Godling lost its formula this way to an ability grant.
      // A block states it as `isp_base` or as `isp_from_ppe` (the Latent Psychic
      // is the first class to use the second), so the two are read as one value:
      // a pair holding one from each side is neither side's, and reads invented.
      const isp = (b) => (b.isp_base || b.isp_from_ppe
        ? JSON.stringify([b.isp_base ?? null, b.isp_from_ppe ?? null]) : null);
      if ((isp(R) || isp(O)) && !isp(c)) noIsp.push(`${r.id}+${o.id}: blanked`);
      if (isp(c) && isp(c) !== isp(R) && isp(c) !== isp(O)) noIsp.push(`${r.id}+${o.id}: invented`);
    }
  }
  check('every psychic race composes with every psychic occupation',
    pairs > 0 && races.length > 0 && occs.length > 0, `${races.length} races x ${occs.length} occupations`);
  check('and no granted psionic power is lost to composition',
    lostPowers.length === 0, lostPowers.slice(0, 5).join('; '));
  check('and no allowed category is lost',
    lostCats.length === 0, lostCats.slice(0, 5).join('; '));
  check('and no starting count comes out below what either side states alone',
    weakened.length === 0, weakened.slice(0, 5).join('; '));
  check('and the tier is never below the stronger half',
    droppedTier.length === 0, droppedTier.slice(0, 5).join('; '));
  check('and the I.S.P. formula is always one of the two',
    noIsp.length === 0, noIsp.slice(0, 5).join('; '));
}

// ---------- per-category skill floors ----------
// BOOK-INGEST-AUDIT.md F6. Published classes print "select N other skills, but
// at least two must be selected from espionage" or its like, and every one of
// them offered all its picks freely until `minimums` existed.
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];

  // Asserted as an INVARIANT rather than a list of ids. A count would pass
  // forever while the next book imported the next one as prose - which is
  // exactly how the first ten sat for months. The question asked here is "does
  // any class STATE a floor it does not HOLD".
  //
  // WIDENED BY RETRO-AUDIT R16, because this comment used to claim it "catches
  // the next one" and then did not - twice in two days. R14 gave five classes a
  // floor and R15 two more, and it saw NONE of the seven:
  //
  //   1. it read the BLOCK note only, and all five of R14's state their floor
  //      in a per-CATEGORY note;
  //   2. it matched "at least" / "no fewer than" only, and R15's two say
  //      "must be from".
  //
  // So it now reads both places and five verbs. Derived over the live corpus
  // before being written here: 29 classes match and all 29 hold a floor, up
  // from 11 - the 18 new ones being R14's five, R15's two, the ten Warlocks and
  // the assassin.
  //
  // TWO THINGS TO KNOW BEFORE TOUCHING THE PATTERN.
  //
  // The numeral must stay ADJACENT to the phrase. `naruni-repo-bot` says "this
  // book does it in at least a dozen entries and five is the most any of them
  // bars" - not a floor, and it holds none. It misses only because "a dozen" is
  // not a numeral; loosen that branch, or match a number anywhere in the same
  // sentence, and that class goes red.
  //
  // `techno-wizard` prints a SIXTH phrasing this still does not catch - "TWO of
  // the seven must be Electrical or Mechanical skills", with no "from". It
  // holds its floor, so the check is silent rather than wrong, and it is left
  // as the standing example of what a hand-maintained phrase list costs. The
  // fix for that is to read the SHAPE - a floor sentence beside no `minimums` -
  // which is a bigger change than R16 asked for.
  const NUM = '(?:one|two|three|four|five|six|seven|eight|nine|ten|\\d+)';
  const FLOOR_PHRASE = new RegExp([
    `(?:at least|no fewer than)\\s+${NUM}\\b`,
    `\\b${NUM}\\b[^.]{0,80}?must\\s+(?:be|come)\\s+(?:from|selected\\s+from)`,
  ].join('|'), 'i');

  // A floor can be written in the block note or in any category note, so both
  // are searched. A `categories` entry is a bare STRING or an object - 716 and
  // 900 of them respectively across the live corpus - so reading `e.note`
  // without the typeof guard is a TypeError on nearly half the entries.
  const floorText = (rel) => {
    if (!rel) return '';
    const cats = Array.isArray(rel.categories) ? rel.categories : [];
    return [rel.note || '', ...cats.map((e) => (typeof e === 'string' ? '' : (e?.note || '')))]
      .filter(Boolean).join(' ');
  };

  const statesFloor = classes.filter((c) => FLOOR_PHRASE.test(floorText(c.skills?.occ_related_skills)));
  const unheld = statesFloor.filter((c) => !(c.skills.occ_related_skills.minimums || []).length);
  check('every class whose note states a per-category floor also holds one',
    statesFloor.length > 0 && unheld.length === 0,
    `${unheld.length} of ${statesFloor.length} state a floor and hold none: ${unheld.map((c) => c.id).join(', ')}`);

  // A floor naming a category the class does not grant would refuse EVERY
  // character of that class - the worst failure this key can have, and one the
  // parser rejects at load. Re-checked against live data because a CATEGORY
  // RENAME breaks it later, the same way a rename broke six classes' `except`
  // restrictions and nothing routine said so.
  const norm = (x) => String((typeof x === 'string' ? x : x?.name) ?? '').trim().toLowerCase();
  const orphaned = [];
  const oversized = [];
  for (const c of classes) {
    const rel = c.skills?.occ_related_skills;
    const mins = rel?.minimums || [];
    if (!mins.length) continue;
    const granted = new Set((rel.categories || []).map(norm));
    for (const m of mins) {
      const cats = Array.isArray(m.categories) ? m.categories : [m.category];
      for (const cat of cats) {
        if (!granted.has(norm(cat))) orphaned.push(`${c.id}: ${cat}`);
      }
    }
    const sum = mins.reduce((n, m) => n + (m.count || 0), 0);
    if (sum > rel.count) oversized.push(`${c.id}: ${sum} > ${rel.count}`);
  }
  check('every floor names a category its class actually grants',
    orphaned.length === 0, orphaned.join('; '));
  check('and no class floors more picks than it grants',
    oversized.length === 0, oversized.join('; '));
}

// ---------- race and O.C.C. restrictions ----------
// Printed 21: not all O.C.C.s are open to every race. Eight of the fourteen
// Palladium races print a real limit, and until `occ_restrictions` landed the
// prose was display-only - the player was told and nothing stopped them.
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];
  const byId = Object.fromEntries(classes.map((c) => [c.id, c]));

  // Asserted as an INVARIANT rather than a count. This used to read
  // `grouped.length === 25` and passed happily for months while all 34 Rifts
  // O.C.C.s carried no group at all - so a `group:` token matched nothing on
  // the Rifts side, and a race written with one would have failed CLOSED as an
  // `only` or, far worse, OPEN as an `except`. A hardcoded number cannot see
  // that; "every occupation has a group" can, and it catches the next O.C.C.
  // imported without one instead of waiting for a race to trip over it.
  const occs = classes.filter((c) => c.category === 'occ');
  const ungrouped = occs.filter((c) => !c.occ_group);
  check('every O.C.C. carries the group its book section gives it',
    occs.length > 0 && ungrouped.length === 0,
    `${ungrouped.length} of ${occs.length} ungrouped: ${ungrouped.map((c) => c.id).join(', ')}`);

  const grouped = classes.filter((c) => c.occ_group);
  const badGroup = grouped.filter((c) => !OCC_GROUPS.includes(c.occ_group));
  check('and every group is one of the five the book prints',
    badGroup.length === 0, badGroup.map((c) => `${c.id}=${c.occ_group}`).join(', '));
  const wrongSide = classes.filter((c) => (c.occ_group && c.category !== 'occ')
    || (c.occ_restrictions && c.category !== 'rcc'));
  check('a group is on an O.C.C. and a restriction on a race, never the other way',
    wrongSide.length === 0, wrongSide.map((c) => c.id).join(', '));

  // The eight Palladium races the rule was written for are NAMED rather than
  // counted, so importing a race that carries a restriction of its own - the
  // Norse Giant and the Warriors of Valhalla were the first - adds to this list
  // instead of breaking it, while a Palladium race silently LOSING its
  // restriction still fails. A bare count could not tell those two apart.
  const restricted = classes.filter((c) => c.occ_restrictions);
  const PALLADIUM_RESTRICTED = ['dwarf', 'gnome', 'goblin', 'hob-goblin', 'kobold',
    'orc', 'troglodyte', 'troll'];
  const lost = PALLADIUM_RESTRICTED.filter((id) => !restricted.some((r) => r.id === id));
  check('the eight Palladium races still carry their restrictions',
    lost.length === 0, 'missing: ' + lost.join(', '));

  // THE HAZARD. A name with no class silently ALLOWS what it meant to forbid,
  // and nothing else in the app would ever say so.
  const dangling = [];
  for (const r of restricted) {
    for (const n of (r.occ_restrictions.only || r.occ_restrictions.except || [])) {
      if (String(n).startsWith('group:')) continue;
      if (!byId[n] || byId[n].category !== 'occ') dangling.push(`${r.id} -> ${n}`);
    }
  }
  check('and every occupation they name is a real O.C.C.',
    dangling.length === 0, dangling.join(', '));

  // A closed list or an open one, never both, and never empty.
  const shape = restricted.filter((r) => {
    const o = Array.isArray(r.occ_restrictions.only);
    const e = Array.isArray(r.occ_restrictions.except);
    return (o && e) || (!o && !e)
      || (o && !r.occ_restrictions.only.length) || (e && !r.occ_restrictions.except.length);
  });
  check('each states only or except, never both and never empty',
    shape.length === 0, shape.map((r) => r.id).join(', '));

  // ── A RESTRICTION ON THE CHOICE GROUP INSTEAD OF ON THE CATEGORY ─────────
  //
  // BOOK-INGEST-AUDIT.md F84. `categoryAllows` reads only/except/only_prefix/
  // except_prefix off the CATEGORY ENTRY matching the skill's own category, and
  // returns true outright for a bare string entry. The same four keys written
  // one level out - beside `choose`, `categories` and `bonus`, where they read
  // as if they belong - are stored and never looked at.
  //
  // IT FAILS OPEN IN BOTH DIRECTIONS. An ignored `only` or `only_prefix` means
  // the whole category; an ignored `except`/`except_prefix` means nothing is
  // excluded. Both grant MORE than the book allows, so a player sees a longer
  // list and nothing anywhere complains. `class-check` reports such a class
  // `ready`: every NAME is real, and the names were never the problem.
  //
  // The Night Witch shipped this way and offered all 87 Technical skills where
  // printed 116 gives it a choice of four lores - measured by calling
  // categoryAllows over the live catalog, 87 against 4. It is the only hit this
  // sweep has ever had, out of 803 choice groups, and it is fixed in
  // zzzzzzz-fix-night-witch-lore-scope.sql. This pins the sweep so it cannot
  // come back while the parser still accepts the shape.
  const GROUP_LEVEL_KEYS = ['only', 'except', 'only_prefix', 'except_prefix'];
  const misScoped = [];
  const walkGroups = (id, where, entries) => {
    for (const e of entries || []) {
      if (!isChoiceGroup(e)) continue;
      const bad = GROUP_LEVEL_KEYS.filter((k) => e[k] !== undefined);
      if (bad.length) misScoped.push(`${id} ${where}: ${bad.join('/')}`);
    }
  };
  for (const c of classes) {
    const s = c.skills || {};
    walkGroups(c.id, 'occ_skills', s.occ_skills);
    walkGroups(c.id, 'related', s.occ_related_skills?.entries);
    walkGroups(c.id, 'secondary', s.occ_secondary_skills?.entries);
    for (const o of s.mos?.options || []) walkGroups(c.id, `mos:${o.id || o.name}`, o.skills);
  }
  check('no choice group restricts on the GROUP instead of on the category',
    misScoped.length === 0, misScoped.join(', '));

  // The rules themselves, through the resolver a player hits.
  const CASES = [
    ['dwarf', 'wizard', false], ['dwarf', 'knight', true], ['dwarf', 'psi-healer', true],
    ['kobold', 'knight', false], ['kobold', 'thief', true],
    ['troll', 'mind-mage', false], ['troll', 'witch', true],
    ['troglodyte', 'warrior-monk', true], ['troglodyte', 'wizard', false],
    ['gnome', 'wizard', true], ['gnome', 'knight', false],
    ['orc', 'priest-of-darkness', true], ['orc', 'priest-of-light', false],
    // The goblin may take the occasional psychic and the hob-goblin may not,
    // which is the pair that proves this is reading the data and not a habit.
    ['goblin', 'psi-healer', true], ['hob-goblin', 'psi-healer', false],
    ['human', 'wizard', true],
    // ---- Heroes Unlimited, printed 27 and printed 56 ----------------------
    //
    // Every Power Category rolls its schooling on the Educational Level table
    // on printed 27 - except the ALIEN, which rolls there and is then sent to
    // a five-outcome table of its own on printed 56 that REPLACES it. So the
    // Alien takes one of its own five and none of the eleven, and the other
    // eight Power Categories take any of the eleven and none of the Alien's.
    //
    // BOTH DIRECTIONS ARE PINNED because a restriction that fails OPEN is the
    // failure mode: `except` naming nothing removes nothing, and an `only`
    // silently dropped admits everything. Each pair below would pass with the
    // restriction deleted if only its own direction were checked.
    ['hu-aliens', 'hu-alien-edu-engineer', true],
    ['hu-aliens', 'hu-edu-doctorate', false],
    ['hu-aliens', 'hu-edu-high-school', false],
    ['hu-mutants', 'hu-edu-doctorate', true],
    ['hu-mutants', 'hu-alien-edu-engineer', false],
    ['hu-hardware', 'hu-edu-trade-school', true],
    ['hu-hardware', 'hu-alien-edu-combat-specialist', false],
    ['hu-physical-training', 'hu-alien-edu-general-studies', false],
  ];
  const wrongCase = CASES.filter(([race, occ, want]) =>
    occAllowedForRace(byId[race], byId[occ]).allowed !== want);
  check('every race and occupation pair resolves the way the book reads',
    wrongCase.length === 0, wrongCase.map(([r, o]) => `${r}+${o}`).join(', '));

  // -- and the server refuses one ------------------------------------------
  // The wizard disables the option; a disabled <option> is a hint, not a rule.
  const refused = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'Dwarf Wizard', class_id: 'dwarf', occ_class_id: 'wizard',
    attributes: attrs, abilities: [],
  });
  check('the server refuses a dwarf wizard', refused.status === 400, refused.body);
  check('and says why, in words a player can read',
    /dwarf/i.test(JSON.stringify(refused.body)) && /wizard/i.test(JSON.stringify(refused.body)),
    JSON.stringify(refused.body));

  const allowed = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'Dwarf Knight', class_id: 'dwarf', occ_class_id: 'knight',
    attributes: attrs, abilities: [],
  });
  check('and allows a dwarf knight', [200, 201].includes(allowed.status), allowed.body);

  // A race with no restriction must not be caught by the check at all.
  const human = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'Human Wizard', class_id: 'human', occ_class_id: 'wizard',
    attributes: attrs, abilities: [],
  });
  check('a race that restricts nothing is unaffected',
    [200, 201].includes(human.status), human.body);
}

// ---------- the mirror: which races may take an occupation ----------
// A Juicer's abilities add to an existing person, and the book is specific
// about which person: "Racial Requirement: 95% human" (RUE p.81). Rifts prints
// no Human R.C.C. - its contents list exactly one Racial Character Class, the
// Dragon Hatchling - because human is the default and the unstated. So the
// human case is the ABSENCE of a race, which is what the reserved `none` says.
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];
  const byId = Object.fromEntries(classes.map((c) => [c.id, c]));

  const restricted = classes.filter((c) => c.race_restrictions);
  // NAMED, not counted. This read `restricted.length === 7` until the Juicer
  // Uprising import took it to twelve in one go, and it would have had to be
  // bumped again with every batch while proving less each time - the same
  // lesson the FOUNDING list below already records. What matters is that the
  // seven the rule was written against still carry their bar.
  const RACE_BARRED = ['juicer', 'psi-stalker', 'wild-psi-stalker', 'coalition-grunt',
    'coalition-samas-pilot', 'coalition-technical-officer', 'dog-boy'];
  const lostBar = RACE_BARRED.filter((id) => !restricted.some((c) => c.id === id));
  check('every O.C.C. the race bar was written against still carries it',
    lostBar.length === 0, `no longer restricted: ${lostBar.join(', ')}`);
  const onOcc = restricted.every((c) => c.category === 'occ');
  check('and every one of them is an O.C.C.', onOcc);

  // Every entry must resolve, the same hazard the other direction carries.
  const dangling = [];
  for (const c of restricted) {
    for (const n of (c.race_restrictions.only || c.race_restrictions.except || [])) {
      if (n === RACE_NONE) continue;
      if (!byId[n] || byId[n].category !== 'rcc') dangling.push(`${c.id} -> ${n}`);
    }
  }
  check('and names only real races, or the reserved "none"',
    dangling.length === 0, dangling.join(', '));

  // The reserved word is the whole mechanism: without it "human only" has no
  // race to name, because Rifts prints none.
  const humanOnly = restricted.filter((c) => (c.race_restrictions.only || []).includes(RACE_NONE));
  // Every bar in the catalog admits the human case, and a new one that forgets
  // to is a real bug rather than a moving number - so this compares the two
  // populations instead of counting either.
  //
  // EXCEPT the O.C.C.s that are one race's OWN training, which the book offers
  // to nobody else. The Nightbane's four skill packages and the Nightbane
  // Sorcerer and Mystic (Nightbane RPG printed 88-90, 118-120) exist only as a
  // Nightbane's half of a pairing - survey D2, DECIDED in #1124, restricts them
  // both ways - and a human cannot be one, so admitting RACE_NONE would offer a
  // human character a Nightbane package. NAMED, so a new bar that forgets the
  // human case still fails here; an exemption has to be argued into this list.
  // pucara-mind-mage (Rifts World Book 9: South America 2 printed 55-56) is
  // the Pucara Red Giant's own psychic training: it grants the giant's stone
  // powers and nothing a human could hold, and the book offers it to no other
  // race. So are four more of that book's: the Arkhon Spectral Hunter and ESP
  // Specialist (printed 73-76, an Arkhon volunteer program and the Arkhons'
  // psychics), the Fallam Battlemaster (77-79, open to the Fallam only) and the
  // Ojahee 'Borg (109-111, a conversion built on an Ojahee body).
  // atlantean-nomad (Rifts World Book 2: Atlantis printed 17) is the True
  // Atlantean's own wandering life: the book gives it the race's abilities and
  // nobody else's, so it pairs only with the true-atlantean R.C.C.
  // Rifts Conversion Book One prints three occupations inside a race's own
  // entry: the Gosai Assassin (printed 100, and "ONLY the Gosai Assassin" may
  // take its Hand to Hand: Skudasa), the Quillback Scavenger (105) and the
  // Quorian Oneiromancer (107). Each is that race's R.C.C., offered to no one
  // else, so each pairs only with its rifts- race.
  // BOOK-INGEST-AUDIT F110 (2026-09-27) split four combined classes into a race
  // and its occupation: the Civilized and Wild Psi-Stalker (RUE printed 152,
  // 155, "mutant humans only") pair only with mutant-psi-stalker, and the Dog
  // Boy (printed 142) and the NTSET Psi-Hound (Coalition War Campaign printed
  // 187, "Race: Mutant Dog") only with mutant-dog. A human is none of them.
  // Rifts World Book 19: Australia prints one stat block for the Kwarla race
  // (printed 132-135) and two trained castes inside it, the Demon Hunter (134)
  // and the Mystic (135): each pairs only with the kwarla R.C.C.
  // Rifts World Book 20: Canada prints the Worldly Sasquatch O.C.C. (printed
  // 166) inside the True Sasquatch's entry, for a Sasquatch who has left the
  // wild: it pairs only with the true-sasquatch R.C.C.
  // Rifts World Book 30: D-Bees of North America prints the Roane Musician
  // O.C.C. (printed 172-173) inside the Roane Pipers' entry, written for the
  // Roane alone: it pairs only with the roane-piper R.C.C.
  // Rifts World Book 32: Lemuria prints the Sea Sentinel O.C.C. (printed 72)
  // as exclusive to Lemurians: it pairs only with the lemurian R.C.C.
  const RACE_OWN_TRAINING = ['nb-package-basic', 'nb-package-resistance', 'nb-package-nocturne',
    'nb-package-warlord', 'nb-nightbane-sorcerer', 'nb-nightbane-mystic',
    'pucara-mind-mage', 'arkhon-spectral-hunter', 'arkhon-esp-specialist',
    'fallam-battlemaster', 'ojahee-borg', 'atlantean-nomad',
    'rifts-gosai-assassin', 'rifts-quillback-scavenger', 'rifts-quorian-oneiromancer',
    'psi-stalker', 'wild-psi-stalker', 'dog-boy', 'ntset-psi-hound',
    'kwarla-demon-hunter', 'kwarla-mystic', 'worldly-sasquatch', 'roane-musician',
    'sea-sentinel',
    // Palladium Fantasy Book 9: The Baalgor Wastelands, each printed inside
    // its race's entry: printed 45, 53, 57, 143 and 144.
    'gosai-assassin', 'quillback-scavenger', 'quorian-oneiromancer',
    'crusader-of-light', 'soldier-of-darkness',
    // Rifts Dimension Book 3: Phase World Sourcebook printed 16-19: the
    // Cyberai is an oni warrior rebuilt, so it pairs only with the oni R.C.C.
    'phase-world-sourcebook-cyberai',
    // Rifts Dimension Book 4: Skraypers printed 45: the Lashreg Warrior is
    // printed under the Lashreg R.C.C. as the male Lashreg's training, so it
    // pairs only with the lashreg R.C.C.
    'lashreg-warrior',
    // Rifts Dimension Book 4: Skraypers printed 63: the Tandori Agent is
    // printed under the Tandori R.C.C. as most Tandori's training, so it
    // pairs only with the tandori R.C.C.
    'tandori-agent',
    // Rifts Dimension Book 14: The Thundercloud Galaxy printed 74: the
    // Shakdan Doctor/Interrogator is the training of a race "dedicated to
    // medicine and science", so it pairs only with the shakdan R.C.C.
    'shakdan-doctor-interrogator',
    // Rifts Sourcebook Three: Mindwerks printed 42-43: the Psi-Bloodhound is a
    // M.O.M. conversion done to psi-stalkers and mutant dog boys only, so it
    // pairs only with mutant-psi-stalker and mutant-dog. A human is neither.
    'psi-bloodhound',
    // Dead Reign Sourcebook 3: Endless Dead printed 24-26: the eight jobs on
    // the Wheelman's occupation table. Each is a Wheelman's prior job and is
    // offered to nobody else, so it pairs only with dead-reign-wheelman. (Taken
    // on the plan's recommendation, 2026-12-22; not taken: adding "none".)
    'dead-reign-wheelman-trucker', 'dead-reign-wheelman-highway-patrol-police-officer',
    'dead-reign-wheelman-construction-worker', 'dead-reign-wheelman-bus-driver',
    'dead-reign-wheelman-taxi-driver', 'dead-reign-wheelman-delivery-ambulance-driver',
    'dead-reign-wheelman-farmer', 'dead-reign-wheelman-racing-stunt-driver',
    // Endless Dead printed 29-30: the Zombie Researcher's nine professions,
    // each paired only with dead-reign-zombie-researcher for the same reason.
    'dead-reign-researcher-anthropologist', 'dead-reign-researcher-chemist',
    'dead-reign-researcher-crime-scene-investigator', 'dead-reign-researcher-medical-doctor',
    'dead-reign-researcher-military-research-scientist', 'dead-reign-researcher-paranormal-investigator',
    'dead-reign-researcher-physicist', 'dead-reign-researcher-research-scientist',
    'dead-reign-researcher-veterinarian',
    // Dead Reign printed 86-90: the occupations a Survivor held before the Wave,
    // each paired only with dead-reign-survivor and dead-reign-masked-lunatic.
    'dead-reign-commercial-illustrator', 'dead-reign-arts-crafts', 'dead-reign-amateur-competitor',
    'dead-reign-extreme-sports', 'dead-reign-fighting-competitor', 'dead-reign-sportsman',
    'dead-reign-automotive-mechanic', 'dead-reign-builder', 'dead-reign-communications-engineer',
    'dead-reign-computer-programmer', 'dead-reign-computer-technician',
    'dead-reign-construction-worker', 'dead-reign-con-artist',
    'dead-reign-hit-man', 'dead-reign-professional-thief', 'dead-reign-thug',
    'dead-reign-engineer', 'dead-reign-entertainer', 'dead-reign-factory-worker',
    'dead-reign-farmer', 'dead-reign-firefighter', 'dead-reign-housekeeper',
    'dead-reign-journalist', 'dead-reign-groundskeeper',
    'dead-reign-medical-doctor', 'dead-reign-paramedic', 'dead-reign-psychiatrist',
    'dead-reign-veterinarian', 'dead-reign-police-officer', 'dead-reign-police-detective',
    'dead-reign-police-undercover', 'dead-reign-police-swat', 'dead-reign-private-detective',
    'dead-reign-professional-driver', 'dead-reign-professional-driver-big-rigs',
    'dead-reign-professional-driver-specialized', 'dead-reign-scholar', 'dead-reign-store-clerk',
    'dead-reign-store-retailer', 'dead-reign-college-student', 'dead-reign-survivalist-militia',
    'dead-reign-wait-staff',
    // Nightbane Survival Guide printed 60-65: the education packages a
    // Nightbane may take in place of nb-package-basic, each paired only with
    // nb-nightbane as the core packages above are.
    'nb-package-street-schooled', 'nb-package-street-thug', 'nb-package-high-school',
    'nb-package-associates', 'nb-package-bachelors', 'nb-package-first-responder',
    'nb-package-light-laborer', 'nb-package-heavy-laborer', 'nb-package-mechanic',
    'nb-package-computer', 'nb-package-soldier', 'nb-package-driver'];
  const barsHumans = restricted.filter((c) => !RACE_OWN_TRAINING.includes(c.id));
  check(`and every restricted O.C.C. keeps the reserved "${RACE_NONE}" for the human case`,
    humanOnly.length === barsHumans.length && humanOnly.every((c) => barsHumans.includes(c)),
    `${humanOnly.length} of ${barsHumans.length}`);
  const ownTrainingShipped = restricted.filter((c) => RACE_OWN_TRAINING.includes(c.id));
  check('and the race-own-training O.C.C.s refuse a character with no race',
    ownTrainingShipped.length === RACE_OWN_TRAINING.length
      && ownTrainingShipped.every((c) => !raceAllowedForOcc(c, null).allowed),
    ownTrainingShipped.map((c) => c.id).join(', '));

  // The rule itself. A Juicer with no race is a human Juicer and is fine; a
  // Juicer paired with any of the three Rifts races is not.
  const juicer = byId.juicer;
  check('a Juicer with no race is the human case, and allowed',
    raceAllowedForOcc(juicer, null).allowed);
  // Named rather than counted, for the same reason as the restricted races
  // above: the Norse block added five more Rifts races and every one of them
  // must be refused too, so a count of three would have had to grow with each
  // import while proving less each time. What matters is that the three the
  // rule was written against are still present AND that the check below sees
  // every Rifts race there is.
  const rifts = classes.filter((c) => c.category === 'rcc' && c.system === 'rifts');
  const FOUNDING = ['dragon-hatchling', 'godling', 'demigod'];
  const goneMissing = FOUNDING.filter((id) => !rifts.some((r) => r.id === id));
  check('the Rifts races are still there to be refused',
    goneMissing.length === 0 && rifts.length >= FOUNDING.length,
    `${rifts.length} races, missing: ${goneMissing.join(', ')}`);
  const wronglyAllowed = rifts.filter((r) => raceAllowedForOcc(juicer, r).allowed);
  check('and every one of them is closed to a Juicer',
    wronglyAllowed.length === 0, wronglyAllowed.map((r) => r.id).join(', '));

  // An O.C.C. with no race_restrictions must be unaffected in both directions.
  check('an occupation that bars nothing takes any race',
    raceAllowedForOcc(byId['ley-line-walker'], byId['dragon-hatchling']).allowed);

  // -- and the server refuses the pairing -----------------------------------
  const refused = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'Dragon Juicer', class_id: 'dragon-hatchling',
    occ_class_id: 'juicer', attributes: attrs, abilities: [],
  });
  check('the server refuses a Dragon Hatchling Juicer', refused.status === 400, refused.body);
  check('and names the occupation and the race',
    /juicer/i.test(JSON.stringify(refused.body)) && /dragon/i.test(JSON.stringify(refused.body)),
    JSON.stringify(refused.body));

  // The same race with an occupation that does not bar it still works, so the
  // refusal is the rule and not the pairing.
  const ok = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'Dragon Walker', class_id: 'dragon-hatchling',
    occ_class_id: 'ley-line-walker', attributes: attrs, abilities: [],
  });
  check('while a Dragon Hatchling Ley Line Walker is allowed',
    [200, 201].includes(ok.status), ok.body);

  // -- every gear id a class cites must resolve -----------------------------
  //
  // A class grants equipment by slug. A slug with no row and no redirect is a
  // character starting play holding something that does not exist, and nothing
  // else in the app notices - the wizard renders the name it was given.
  //
  // Three ids were retired from the README's outstanding list by correcting
  // the classes that cited them rather than by leaving a redirect behind, so
  // the thing worth asserting is not a list of names in prose but that the
  // citations still land.
  // /items returns redirects as an OBJECT keyed by the lowercased retired slug,
  // not an array, so both sides are compared lowercased.
  const gearSlugs = new Set((items.body.items || []).map((i) => String(i.slug).toLowerCase()));
  for (const k of Object.keys(items.body.redirects || {})) gearSlugs.add(k.toLowerCase());
  const cited = new Map();
  for (const c of classes) {
    for (const m of JSON.stringify(c).matchAll(/"item_id":"([^"]+)"/g)) {
      if (!cited.has(m[1])) cited.set(m[1], c.id);
    }
  }
  const unresolved = [...cited].filter(([slug]) => !gearSlugs.has(slug.toLowerCase()));
  check('every gear id a class cites resolves to a row or a redirect',
    unresolved.length === 0, unresolved.map(([s2, c]) => `${s2} (${c})`).join(', '));
  check('and the check actually looked at some', cited.size > 50, `${cited.size} cited ids`);
}

// ---------- enchantments ----------
// What an alchemist puts INTO a sword, as opposed to a sword. Printed 249-250
// sells three finished suits and then 32 PROPERTIES that go into ordinary gear,
// four to a suit and three to a weapon, cumulatively.
{
  const ench = catalogs.body.enchantments || [];
  check('/catalogs serves the enchantments catalog', ench.length === 62, `${ench.length} rows`);

  // Three families, and the book draws every one the same way: a property with
  // a price and a cap, instilled into ordinary gear.
  const armour = ench.filter((e) => e.applies_to === 'armor');
  const weapon = ench.filter((e) => e.applies_to === 'weapon');
  const charm = ench.filter((e) => e.applies_to === 'charm');
  check('eleven armour features, twenty-one weapon properties, thirty charm powers',
    armour.length === 11 && weapon.length === 21 && charm.length === 30,
    `${armour.length} / ${weapon.length} / ${charm.length}`);
  check('and nothing sits outside the three families',
    armour.length + weapon.length + charm.length === ench.length);

  // The book's caps, carried on the row so a picker enforces them from data.
  // Four to a suit; three to a weapon, and three to a ring.
  const wrongCap = ench.filter((e) => e.max_per_item !== (e.applies_to === 'armor' ? 4 : 3));
  check('and each carries the cap its family is given', wrongCap.length === 0,
    wrongCap.map((e) => `${e.slug}=${e.max_per_item}`).join(', '));

  // Color and Continual Glow are printed on BOTH sides at different prices, so
  // they are separate rows. A single row would have to pick one price and lie
  // about the other.
  for (const [a, b] of [['armor-color', 'weapon-color'],
    ['armor-continual-glow', 'weapon-continual-glow']]) {
    const x = ench.find((e) => e.slug === a);
    const y = ench.find((e) => e.slug === b);
    check(`${a} and ${b} are separate rows`, x && y && x.applies_to !== y.applies_to);
  }
  const colours = ench.filter((e) => e.name === 'Color');
  check('and the two Color rows keep their own prices',
    colours.length === 2 && new Set(colours.map((c) => c.cost)).size === 2,
    colours.map((c) => `${c.slug}=${c.cost}`).join(', '));

  // The whole affordability argument: bonuses reuse the block classes and
  // skills already use, so derive.js needs no new cases. If these stopped
  // validating, that claim would be false and nothing else would say so.
  const withBonuses = ench.filter((e) => e.bonuses);
  check('seven enchantments carry mechanical bonuses', withBonuses.length === 7,
    withBonuses.map((e) => e.slug).join(', '));

  // A bonus on a save the sheet does not render is stored, ignored, and
  // indistinguishable from one that works. Protection from Circles and from
  // Witches are real book bonuses with no save to land on, and are prose for
  // exactly that reason - so nothing here may name a key the sheet lacks.
  //
  // Read from the sheet's own SAVE_FIELDS. This was a list typed here, and it
  // named `wards` while the sheet had no such row, so it could not fail. The
  // two keys the reader adds by hand are dropped: `psionics_target` is a number
  // to roll against and `other` is a class's labelled list, and neither is a
  // save an enchantment may give a bonus to.
  const SHEET_SAVES = sheetDrawableKeys(
    readFileSync(join(appDir, '..', 'character-sheet', 'sheet.js'), 'utf8')).saves;
  SHEET_SAVES.delete('psionics_target');
  SHEET_SAVES.delete('other');
  check('the sheet\'s save list was read, not come back empty', SHEET_SAVES.has('spell_magic'),
    [...SHEET_SAVES].join(', '));
  const unrendered = withBonuses.flatMap((e) => Object.keys(e.bonuses.saves || {})
    .filter((k) => !SHEET_SAVES.has(k)).map((k) => `${e.slug}.${k}`));
  check('and no save bonus names a category the sheet cannot show',
    unrendered.length === 0, unrendered.join(', '));
  for (const slug of ['charm-protection-from-circles', 'charm-protection-from-witches']) {
    const row = ench.find((e) => e.slug === slug);
    check(`${slug} stays prose, having no save to land on`, row && !row.bonuses);
  }
  const badBonus = [];
  for (const e of withBonuses) {
    const errors = [], warnings = [];
    validateBonuses(e.bonuses, errors, warnings);
    if (errors.length) badBonus.push(`${e.slug}: ${errors.join('; ')}`);
  }
  check('and every one validates as a class or skill bonus block',
    badBonus.length === 0, badBonus.join(' | '));

  // Dice where the book prints dice. The Thunder Hammer's extra 2D6 is not a 2.
  const hammer = ench.find((e) => e.slug === 'thunder-hammer');
  check('the Thunder Hammer keeps its 2D6 as dice, not as a number',
    hammer?.bonuses?.combat?.damage === '2d6', JSON.stringify(hammer?.bonuses));
  const sharp = ench.find((e) => e.slug === 'eternally-sharp-blade');
  check('and the Eternally Sharp Blade keeps its flat +3',
    sharp?.bonuses?.combat?.damage === 3, JSON.stringify(sharp?.bonuses));

  // A price that is really a formula keeps the formula. Magic S.D.C. is the
  // most-used armour feature and the one gear.sdc exists to make possible.
  const magicSdc = ench.find((e) => e.slug === 'magic-sdc');
  check('Magic S.D.C. keeps its per-unit rate and its caps',
    magicSdc && magicSdc.cost === 2000 && /20 S\.D\.C\..*200.*100/.test(magicSdc.cost_note || ''),
    JSON.stringify(magicSdc?.cost_note));

  // The instance column, decoded. An item nobody has enchanted must read as an
  // empty array, not as null - a sheet mapping over it would throw.
  const held = await api('GET', `/characters/${charId}`);
  const anyItem = (held.body.items || [])[0];
  check('an unenchanted inventory row decodes to an empty array',
    anyItem && Array.isArray(anyItem.enchantments) && anyItem.enchantments.length === 0,
    JSON.stringify(anyItem?.enchantments));

  // -- instilling one, and everything the server must refuse ----------------
  //
  // The rules are the book's, and the server is where they live: the sheet is
  // not the only caller, and a stored slug that resolves to nothing renders as
  // a slug forever.
  // /items projects `category`, which is what says armour from weapon.
  const gearRows = (items.body.items || []).filter((g) => ['armor', 'weapon'].includes(g.category));
  const armourRow = gearRows.find((g) => g.category === 'armor');
  const weaponRow = gearRows.find((g) => g.category === 'weapon');
  check('the gear catalog has an armour and a weapon to enchant',
    !!armourRow && !!weaponRow, `${armourRow?.slug} / ${weaponRow?.slug}`);

  const addArm = await api('POST', `/characters/${charId}/items`, { slug: armourRow.slug, qty: 1 });
  const addWep = await api('POST', `/characters/${charId}/items`, { slug: weaponRow.slug, qty: 1 });
  check('both are added to the inventory',
    [200, 201].includes(addArm.status) && [200, 201].includes(addWep.status),
    `${addArm.status} / ${addWep.status}`);

  const after = await api('GET', `/characters/${charId}`);
  const armId = (after.body.items || []).find((i) => i.item_slug === armourRow.slug)?.id;
  const wepId = (after.body.items || []).find((i) => i.item_slug === weaponRow.slug)?.id;

  const ok1 = await api('PATCH', `/characters/${charId}/items/${armId}`,
    { enchantments: ['noiseless-armor', 'magic-sdc'] });
  check('two armour features go into a suit of armour', ok1.status === 200, ok1.body);

  const readBack = await api('GET', `/characters/${charId}`);
  const armAfter = (readBack.body.items || []).find((i) => i.id === armId);
  check('and come back as an array of slugs, not a string',
    Array.isArray(armAfter?.enchantments)
      && armAfter.enchantments.join(',') === 'noiseless-armor,magic-sdc',
    JSON.stringify(armAfter?.enchantments));

  const enchantedGift = await api('POST', `/characters/${charId}/items/${armId}/stash`, {});
  check('an enchanted item is refused by the party stash',
    enchantedGift.status === 409 && /enchant/.test(enchantedGift.body?.error || ''), enchantedGift.body);

  // The instance, not the catalog: the weapon beside it is untouched.
  const wepAfter = (readBack.body.items || []).find((i) => i.id === wepId);
  check('the other item is not enchanted by association',
    Array.isArray(wepAfter?.enchantments) && wepAfter.enchantments.length === 0,
    JSON.stringify(wepAfter?.enchantments));

  const wrongFamily = await api('PATCH', `/characters/${charId}/items/${wepId}`,
    { enchantments: ['noiseless-armor'] });
  check('an armour feature is refused on a weapon', wrongFamily.status === 400, wrongFamily.body);

  const inWeapon = await api('PATCH', `/characters/${charId}/items/${wepId}`,
    { enchantments: ['charm-chameleon'] });
  check('and a charm power is refused on a weapon, as the book says',
    inWeapon.status === 400, inWeapon.body);

  const mixed = await api('PATCH', `/characters/${charId}/items/${armId}`,
    { enchantments: ['noiseless-armor', 'demon-slayer'] });
  check('one item cannot mix two families', mixed.status === 400, mixed.body);

  const overCap = await api('PATCH', `/characters/${charId}/items/${armId}`,
    { enchantments: ['noiseless-armor', 'magic-sdc', 'buoyancy', 'lightweight-armor',
      'weightless-armor'] });
  check('and five features will not fit in a suit that takes four',
    overCap.status === 400, overCap.body);

  const unknown = await api('PATCH', `/characters/${charId}/items/${armId}`,
    { enchantments: ['ring-of-not-a-thing'] });
  check('a slug the catalog does not have is refused', unknown.status === 400, unknown.body);

  // The cap is read off the row rather than hardcoded, so four must still fit.
  const four = await api('PATCH', `/characters/${charId}/items/${armId}`,
    { enchantments: ['noiseless-armor', 'magic-sdc', 'buoyancy', 'lightweight-armor'] });
  check('four features do fit, which is the cap the book prints', four.status === 200, four.body);

  const cleared = await api('PATCH', `/characters/${charId}/items/${armId}`, { enchantments: [] });
  check('and the list can be emptied again', cleared.status === 200, cleared.body);
}

// ---- the gear-citation sweep, against THIS database ----------------------
// Moved here from smoke.mjs (REBUILD-AUDIT.md F11). It used to run against the
// SHARED local database, so its answer depended on what that machine's
// .wrangler/state happened to hold - and that is not a property a merge gate
// should have. On a machine synced from production it passed while a database
// built from the repo cited ten gear slugs that exist in neither database,
// across five classes, because retire-gear-placeholders.sql deletes the
// placeholder rows with a guard that only sees fixed `item_id:` entries and
// never a choice group's `from:` list. Same blind spot class audit F2 found in
// retire-orphan-gear-stubs.sql.
//
// Here the database was built from nothing, minutes ago, so the question it
// answers is the one worth asking: can a REBUILD serve these classes?
{
  const sweepSql = join(state, 'gear-citations.sql');
  writeFileSync(sweepSql,
    "SELECT class_id, markdown FROM imported_classes WHERE status = 'published' AND deleted_at IS NULL;\n"
    + 'SELECT slug FROM gear;\n'
    + "SELECT from_key FROM catalog_redirects WHERE catalog = 'gear';\n");
  const sweep = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state,
    '--json', '--file', sweepSql]);

  // wrangler prefixes its own log line - "[string] [d1, execute, ...]" - so the
  // first "[" in the output is NOT the JSON. Take the first one that parses.
  let blocks = null;
  const sweepOut = sweep.stdout || '';
  for (let at = sweepOut.indexOf('['); at >= 0 && !blocks; at = sweepOut.indexOf('[', at + 1)) {
    try {
      const v = JSON.parse(sweepOut.slice(at));
      if (Array.isArray(v)) blocks = v;
    } catch { /* not the JSON yet */ }
  }
  check('the gear-citation sweep is queryable', Array.isArray(blocks) && blocks.length === 3,
    cleanErr(sweep.stderr || sweep.stdout));

  if (Array.isArray(blocks) && blocks.length === 3) {
    const sweepClasses = blocks[0].results || [];
    const known = new Set((blocks[1].results || []).map((r) => String(r.slug).toLowerCase()));
    for (const r of blocks[2].results || []) known.add(String(r.from_key).toLowerCase());

    const unparsed = [];
    const unresolved = [];
    const danglingWith = [];
    let cited = 0;
    let withLists = 0;
    for (const c of sweepClasses) {
      const p = parseClassMarkdown(c.markdown);
      if (!p.ok) { unparsed.push(c.class_id); continue; }
      for (const slug of referencedGear(p.data)) {
        cited++;
        if (!known.has(String(slug).toLowerCase())) unresolved.push(`${c.class_id} -> ${slug}`);
      }
      // A `with` list names OTHER skills this class grants - the Gunfighter
      // takes W.P. Sharpshooting once per weapon, and the weapons are grants of
      // its own. Naming one it does not grant would put a weapon on the sheet
      // the character never had. BOOK-INGEST-AUDIT.md F49.
      const occSkills = p.data.skills?.occ_skills || [];
      const grantedNames = new Set(occSkills
        .filter((e) => e && typeof e.name === 'string')
        .map((e) => e.name.trim().toLowerCase()));
      for (const e of occSkills) {
        if (!Array.isArray(e?.with)) continue;
        withLists++;
        for (const n of e.with) {
          if (!grantedNames.has(String(n).trim().toLowerCase())) {
            danglingWith.push(`${c.class_id}: ${e.name} is paired with ${n}, which the class does not grant`);
          }
        }
      }
    }
    check('every published class in a rebuilt database parses',
      unparsed.length === 0, unparsed.join(', '));
    check('every gear slug a rebuilt class references resolves, choice lists included',
      unresolved.length === 0, unresolved.slice(0, 10).join('; '));
    check('and the sweep actually looked at some',
      sweepClasses.length > 100 && cited > 500,
      `${sweepClasses.length} classes, ${cited} citations`);
    // The pairing must reference grants the class actually has, or the sheet
    // shows a weapon the character never took. Both directions are checked:
    // no dangling name, AND the sweep found some lists to check.
    check('every paired-skill `with` names a skill the class grants',
      danglingWith.length === 0, danglingWith.slice(0, 6).join('; '));
    check('and the pairing sweep found some to check',
      withLists >= 3, `${withLists} with-list(s) seen`);

    // -- a declared COPY pair must still match ------------------------------
    // BOOK-INGEST-AUDIT.md F25. Some books define a class AS another class and
    // state nothing of their own: Triax printed 175 says of the Euro-Juicer
    // "create the character as usual", and RUE printed 118 says "Ley Line
    // Rifter Stats. Same as the Ley Line Walker." Nothing here composes one
    // class from another, so those are stored as full copies - and nothing
    // recorded that the two must stay identical, or compared them.
    //
    // What that cost, before this check existed: fix-pre-rue-class-audit.sql
    // applied seven related-skill category bonuses to the Ley Line Walker and
    // not to the Rifter, which had none at all; the Rifter was missing two
    // equipment entries the book grants it; and the Walker's small sacks were
    // a fixed 4 against the book's 1D4, where the Rifter was right. Three
    // divergences in one declared pair, none of them visible to anything that
    // ran. F25's own Confidence line said this had never happened.
    //
    // `except` lists the keys that legitimately differ, rather than an
    // allowlist of what to compare, so a block added to one row later and not
    // the other fails by DEFAULT. An allowlist would silently not cover it.
    // `tags` is a picker label - what a player looks for the class under - and
    // a copy is often a different thing to pick than its source: the Sky Knight
    // is a knight where the Lyn-Srial is a race, the Quorian Oneiromancer a
    // village priest where the Mystic is not. Like the name, it is the copy's
    // own, not a block the book makes it share.
    const NEVER_COMPARED = new Set([
      'id', 'name', 'source_book', 'extraction_notes', 'copy_of',
      'lore', 'gm_notes', 'sections', 'tags',
    ]);
    const parsedById = new Map();
    for (const c of sweepClasses) {
      const p = parseClassMarkdown(c.markdown);
      if (p.ok) parsedById.set(c.class_id, p.data);
    }
    const copyProblems = [];
    let copyPairs = 0;
    let copyKeys = 0;
    for (const [id, data] of parsedById) {
      const decl = data.copy_of;
      if (!decl) continue;
      copyPairs++;
      const baseId = (decl && typeof decl === 'object') ? decl.class : decl;
      const except = new Set((decl && typeof decl === 'object' && Array.isArray(decl.except))
        ? decl.except : []);
      const base = parsedById.get(baseId);
      if (!base) {
        copyProblems.push(`${id}: copy_of names "${baseId}", which is not a published class here`);
        continue;
      }
      const keys = [...new Set([...Object.keys(data), ...Object.keys(base)])]
        .filter((k) => !NEVER_COMPARED.has(k) && !except.has(k)).sort();
      for (const k of keys) {
        copyKeys++;
        if (JSON.stringify(data[k]) !== JSON.stringify(base[k])) {
          copyProblems.push(`${id} vs ${baseId}: ${k} differs`);
        }
      }
      // A stale `except` is its own defect: it names a key the two now agree
      // on, so it hides nothing today and will go on hiding nothing after
      // someone makes them disagree. That is exactly how the Rifter's category
      // bonuses would have been re-hidden.
      for (const k of except) {
        if (NEVER_COMPARED.has(k)) {
          copyProblems.push(`${id} vs ${baseId}: except lists "${k}", which is never compared anyway`);
        } else if (JSON.stringify(data[k]) === JSON.stringify(base[k])) {
          copyProblems.push(`${id} vs ${baseId}: except lists "${k}", but the two agree on it`);
        }
      }
    }
    check('every declared copy pair still matches outside its except list',
      copyProblems.length === 0, copyProblems.slice(0, 8).join('; '));
    // A floor, not a count: the invariant passing because it found no pairs is
    // the failure mode this whole check exists to avoid.
    check('and the copy sweep examined the pairs it should',
      copyPairs >= 11 && copyKeys >= 80,
      `${copyPairs} pairs, ${copyKeys} keys compared`);
  }
}

// ---------- a spell against the row it retells ----------
// BOOK-INGEST-AUDIT F26. smoke.mjs pins the COMPARISON against fixtures; this
// runs it over the rows a clean rebuild actually produces, which is the half
// that catches a real edit. `drift-check` cannot do it - it compares a row to
// its cited page, and both rows of a retelling cite pages that agree with them.
{
  const spellRows = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
    '--command', `"SELECT name, level, ppe, range, duration, saving_throw, area_of_effect, description, same_spell_as FROM spells WHERE same_spell_as IS NOT NULL OR name IN (SELECT same_spell_as FROM spells WHERE same_spell_as IS NOT NULL)"`]);
  let rows = null;
  let err = '';
  try {
    const out = spellRows.stdout || '';
    for (let at = out.indexOf('['); at >= 0 && !rows; at = out.indexOf('[', at + 1)) {
      try {
        const v = JSON.parse(out.slice(at));
        if (Array.isArray(v)) rows = v.flatMap((b) => b.results || []);
      } catch { /* not the array; keep looking */ }
    }
    if (!rows) throw new Error(cleanErr(spellRows.stderr || out));
  } catch (e) { err = e.message; }

  const byName = new Map((rows || []).map((r) => [r.name, r]));
  const links = (rows || []).filter((r) => r.same_spell_as);
  // A floor, not a count. The invariant passing because it found no pairs is
  // the failure this check exists to avoid, and it is exactly what a rebuild
  // that silently dropped the data script would look like.
  check('the retelling links survive a clean rebuild', links.length >= 6,
    err || `${links.length} linked rows`);

  const problems = [];
  for (const r of links) {
    const target = byName.get(r.same_spell_as);
    if (!target) { problems.push(`${r.name} -> ${r.same_spell_as}: target missing`); continue; }
    for (const p of comparePair(r, target)) problems.push(`${r.name} -> ${r.same_spell_as}: ${p}`);
  }
  check('and every linked pair still agrees with the row it retells',
    problems.length === 0, problems.slice(0, 6).join('; '));

  // The same-named pairs that are DIFFERENT spells must stay unlinked. Linking
  // one would make the check above start failing, which is the point - this
  // list is the belt to that braces, naming the pairs somebody has already
  // looked at and ruled on, so a later session does not re-litigate them from
  // the name alone. No count is quoted here: it grows every time a book lands.
  //
  // The Living Fire six were added 2026-09-12, and they are the case the list
  // is for. That batch was first written with its links chosen BY NAME and this
  // check refused the merge; the judgement belongs to
  // scripts/same-spell-lib.mjs, which rejects six of the fourteen candidates on
  // mechanics - a range that covers one more person, a per-level bonus the
  // established row does not have, a saving throw on one side only.
  const mustNotLink = ['Ocean: Calm Waters', 'Ocean: Ride the Waves',
    'Ocean: Float on Water', 'Ocean: Water Seal', 'Dolphin: Sonic Blast',
    'Living Fire: Cloud of Smoke', 'Living Fire: Extinguish Fire',
    'Living Fire: Impervious to Fire', 'Living Fire: Fire Ball',
    'Living Fire: Ballistic Fire', 'Living Fire: Fire Gout',
    'Bad Medicine: Poison Touch'];
  const wronglyLinked = links.filter((r) => mustNotLink.includes(r.name)).map((r) => r.name);
  check('and the pairs that only share a NAME are not linked',
    wronglyLinked.length === 0, wronglyLinked.join(', '));
}
}  // end of the `data` block opened before [7/7] - closes ALL sixteen of the
   // sibling blocks above, not just the last one. See the note at the open.


// PARTIAL is the whole point of the label: `ship-pr` step 4 says the merge gate
// is the flagless run, and this is what stops a truncated run's output being
// pasted in as if it were one. The stages that did NOT run are named rather
// than left for the reader to work out from the stage that did.
const partialTag = partialRun ? 'PARTIAL ' : '';
const partialWhy = partialRun
  ? ` — --upto ${STAGES[uptoIndex]}, so ${STAGES.slice(uptoIndex + 1).join(' and ')} did not run;`
    + ' the merge gate is the flagless run'
  : '';
// Every failure again, together, so a red run is read here rather than found
// by searching the log for FAIL.
if (failedLines.length) {
  console.log('\nfailed checks:');
  for (const line of failedLines) console.log('  ' + line);
}
console.log('\n' + (failures === 0
  ? `${partialTag}REGRESSION PASSED (${checks} checks)${partialWhy}`
  : `${partialTag}REGRESSION FAILED (${failures} of ${checks} checks)${partialWhy}`));
cleanup();
process.exit(failures === 0 ? 0 : 1);
