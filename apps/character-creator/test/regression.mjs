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
import { firstCharacterChecks } from './checks/regression-first-character.mjs';
import { emptyCampaignChecks } from './checks/regression-empty-campaign.mjs';
import { softDeleteChecks } from './checks/regression-soft-deletes.mjs';
import { claudeCallLimitChecks } from './checks/regression-claude-call-limit.mjs';
import { ledgerAndSweepChecks } from './checks/regression-ledger-and-sweep.mjs';
import { pictureChecks } from './checks/regression-pictures.mjs';
import { joinGateChecks } from './checks/regression-join-gate.mjs';
import { stageAndGrantChecks } from './checks/regression-stages-and-grants.mjs';
import { duplicateRowChecks } from './checks/regression-duplicate-rows.mjs';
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
// The campaign and the character come back from the first module; the rest of the
// step, and every step after it, is handed them.
const setupContext = {
  check, api, apiAs, wrangler, cleanErr, state, BASE, appDir, classes,
};
const { campaignId, charId, cls, attrs, occSkills, missing } = await firstCharacterChecks(setupContext);
Object.assign(setupContext, { campaignId, charId, cls, attrs, occSkills, missing });
await emptyCampaignChecks(setupContext);
await softDeleteChecks(setupContext);
await claudeCallLimitChecks(setupContext);
await ledgerAndSweepChecks(setupContext);
await pictureChecks(setupContext);
await joinGateChecks(setupContext);
await stageAndGrantChecks(setupContext);
await duplicateRowChecks(setupContext);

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
