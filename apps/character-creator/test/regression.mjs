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
import { bootstrapSql } from '../../../scripts/build-local-d1.mjs';
import { wranglerShellWords } from '../../../scripts/d1-query-lib.mjs';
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
import { bootCallChecks } from './checks/regression-boot-calls.mjs';
import { codexChecks } from './checks/regression-codex.mjs';
import { bookRowChecks } from './checks/regression-book-rows.mjs';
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
//   --upto setup   steps 1-4 only          ~183s on 2026-09-21
//   --upto play    steps 1-6, skips [7/7]  ~249s on 2026-09-21
//   (no flag)      everything              ~325s on 2026-09-21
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

// One concatenated file rather than one wrangler invocation per file (60 of
// them when this was written, 2026-08-19): each costs seconds, and the point is
// to prove the SQL composes, not to time the CLI. scripts/build-local-d1.mjs
// owns what a clean build is (schema, seed, every data script in sorted order,
// local-only files skipped), so a book worktree's fresh D1 and this one cannot
// drift apart. The run marker proves at boot that the server reads THIS
// database.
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
// Steps [3/7] and [4/7] live in modules like the rest, and always run. The first
// module of each hands back what every later step reads.
const bootContext = {
  check, api, apiAs, wrangler, cleanErr, state, BASE, repoRoot, appDir,
};
const { me, classes, catalogs, items } = await bootCallChecks(bootContext);
Object.assign(bootContext, { me, classes, catalogs, items });
await codexChecks(bootContext);
await bookRowChecks(bootContext);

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
