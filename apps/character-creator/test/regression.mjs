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
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import vm from 'node:vm';
import { TEXT_MAX } from '../../../functions/api/character-creator/_lib/auth.js';
import { CREATE_ITEMS_MAX } from '../../../functions/api/character-creator/characters.js';
import { bookRowsSql, citingTables, countRowsPerBook, formatRowsLine, parseRowsLine } from '../../../scripts/book-rows-lib.mjs';
import { loadBookRegistry, loadNotBooks } from '../../../scripts/books-lib.mjs';
import { bootstrapSql } from '../../../scripts/build-local-d1.mjs';
import { wranglerShellWords } from '../../../scripts/d1-query-lib.mjs';
import { normalizeBookTitle } from '../js/book-title.js';
import { choosePort, refuseIfTaken, runMarker, waitForOwnServer } from './dev-server.mjs';
import { publishedClassChecks } from './checks/regression-published-classes.mjs';
import { gearRowChecks } from './checks/regression-gear-rows.mjs';
import { racePairingChecks } from './checks/regression-race-pairings.mjs';
import { powerCompositionChecks } from './checks/regression-power-composition.mjs';
import { raceRestrictionChecks } from './checks/regression-race-restrictions.mjs';
import { enchantmentChecks } from './checks/regression-enchantments.mjs';
import { rebuildSweepChecks } from './checks/regression-rebuild-sweeps.mjs';
import { inventoryChecks } from './checks/regression-inventory.mjs';
import { catalogRepointChecks } from './checks/regression-catalog-repoints.mjs';
import { vesselChecks } from './checks/regression-vessels.mjs';
import { levellingChecks } from './checks/regression-levelling.mjs';
import { splicerBodyAndGearChecks } from './checks/regression-splicer-body-and-gear.mjs';
import { martialArtChecks } from './checks/regression-martial-arts.mjs';
import { splicerConstructChecks } from './checks/regression-splicer-constructs.mjs';
import { skillProgramChecks } from './checks/regression-skill-programs.mjs';
import { creationBudgetChecks } from './checks/regression-creation-budgets.mjs';
import { secondBodyChecks } from './checks/regression-second-body.mjs';
import { spellBurnChecks } from './checks/regression-spell-burn.mjs';
import { handToHandPriceChecks } from './checks/regression-hand-to-hand-price.mjs';
import { playModeChecks } from './checks/regression-play-mode.mjs';
import { journalAndDraftChecks } from './checks/regression-journal-and-drafts.mjs';
import { npcPrivacyChecks } from './checks/regression-npc-privacy.mjs';
import { npcGeneratorChecks } from './checks/regression-npc-generator.mjs';
import { nameChecks } from './checks/regression-names.mjs';
import { npcLibraryChecks } from './checks/regression-npc-library.mjs';
import { transferChecks } from './checks/regression-transfers.mjs';
import { cityChecks } from './checks/regression-cities.mjs';
import { notableNpcChecks } from './checks/regression-notable-npcs.mjs';
import { creatureChecks } from './checks/regression-creatures.mjs';
import { bioECodexChecks } from './checks/regression-bio-e-codex.mjs';
import { restRateChecks } from './checks/regression-rest-rates.mjs';
import { creationValidationChecks } from './checks/regression-creation-validation.mjs';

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
// Step [5/7] lives in modules too, as [7/7] does below: same shape, same rule
// about order. Each run reads what the ones before it wrote to the database.
{
  const context = {
    check, api, apiAs, wrangler, cleanErr, state, BASE, campaignId, charId, cls,
    attrs, occSkills, items, catalogs,
  };
  await inventoryChecks(context);
  await catalogRepointChecks(context);
  await vesselChecks(context);
  await levellingChecks(context);
  await splicerBodyAndGearChecks(context);
  await martialArtChecks(context);
  await splicerConstructChecks(context);
  await skillProgramChecks(context);
  await creationBudgetChecks(context);
  await secondBodyChecks(context);
  await spellBurnChecks(context);
  await handToHandPriceChecks(context);
  await playModeChecks(context);
}

// ── journal, draft, lists, admin ────────────────────────────────────────────
console.log('\n[6/7] Journal, drafts, lists, admin');
// Step [6/7] lives in modules as well, in the order the checks were written.
{
  const context = {
    check, api, apiAs, wrangler, cleanErr, state, BASE, appDir, campaignId, charId,
    cls, attrs, occSkills, missing, me, classes, catalogs,
  };
  await journalAndDraftChecks(context);
  await npcPrivacyChecks(context);
  await npcGeneratorChecks(context);
  await nameChecks(context);
  await npcLibraryChecks(context);
  await transferChecks(context);
  await cityChecks(context);
  await notableNpcChecks(context);
  await creatureChecks(context);
  await bioECodexChecks(context);
  await restRateChecks(context);
  await creationValidationChecks(context);
}

}  // end of the `play` block opened before [5/7]

// Step [7/7] lives in modules, `checks/regression-<subject>.mjs`, and each one
// exports a function that takes what it reads from here. They run in the order
// written: keep it, because the checks were written against that order. Every
// call belongs INSIDE the `if` below. One left outside it runs on a truncated
// run too, and the flagless run cannot see that, because there every check
// runs either way. `--upto setup` is what shows it.
//
// It is gated LAST and only last. This step reads the character that [5/7]
// filled - see the `--upto` block at the top for the check that would quietly
// change meaning if [5/7] were skipped under it - so `data` is reachable only
// when `play` has run. `runs()` is a prefix test, which is what makes that
// true by construction rather than by anyone remembering it.
if (runs('data')) {
  console.log('\n' + '[7/7] Checks that only a database can make');
  const context = {
    check, api, wrangler, cleanErr, state, appDir, campaignId, charId, attrs, items, catalogs,
  };
  await publishedClassChecks(context);
  await gearRowChecks(context);
  await racePairingChecks(context);
  await powerCompositionChecks(context);
  await raceRestrictionChecks(context);
  await enchantmentChecks(context);
  await rebuildSweepChecks(context);
}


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
