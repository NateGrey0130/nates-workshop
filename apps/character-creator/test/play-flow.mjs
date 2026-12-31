// Play mode's queue, EXECUTED rather than read.
//
//   node apps/character-creator/test/play-flow.mjs
//
// WHY THIS EXISTS. Every other check on the queue reads sheet.js as TEXT -
// smoke.mjs's "Changes that could not be sent" section is regexes over it. They
// prove the code is SHAPED right and cannot prove it BEHAVES right, and the
// difference is not academic: the two-pool resolution path shipped in #874 with
// no way to tell a working rebase from a broken one. Six assertions were run by
// hand in a browser against a live dev server to close that, and existed
// nowhere afterwards. This is those assertions, kept.
//
// WHAT IT DOES. Loads the real sheet.js - and every classic script the page
// loads before it, read off the page's own tags - into a node:vm context (the
// page's module scripts are only import-checked), points its fetch at a real
// `wrangler pages dev` over a scratch D1 built from nothing, and drives the
// real functions: quickDamage(), flushQueue(), resolveConflict(), undoLast().
// Assertions are made against the DATABASE through the app's own endpoints, so
// a passing run means rows moved, not that a string matched.
//
// Isolated the way regression.mjs is: its own --persist-to under a temp dir,
// its own port, deleted afterwards. Nothing here touches production or your dev
// data, and a failed run leaves no debris.
//
// THREE HONEST CAVEATS, because a harness that overstates itself is worse than
// none:
//
//   1. THE DOM IS A STUB. Elements are objects that remember what was written
//      to them; they have no layout and no real events. So this proves
//      sequencing and arithmetic, and proves nothing about whether a control is
//      reachable, visible, or on screen. That remains verify-ui's job, and the
//      conflict UI's shape stays pinned by smoke.mjs.
//
//   2. THE QUEUE STORE IS A FAKE. play-queue.js is IndexedDB, which node does
//      not have; this installs an in-memory store honouring the same six-method
//      contract (push/all/remove/count/clear/available). So what is tested is
//      sheet.js's USE of that contract - the ordering, the field map, the
//      conflict sequencing - and NOT play-queue.js's own IndexedDB code, which
//      stays covered by smoke.mjs's text checks and by a browser.
//
//   3. IT BOOTS WRANGLER, so it is slow, and it is a SEPARATE COMMAND rather
//      than another section of the smoke test - the same call regression.mjs
//      made and for the same reason. It is not a merge gate.
//
// What it DOES prove, and nothing else here does: that a dropped Damage
// survives as one entry carrying both pools, that a half-answered clash sends
// nothing, that the resolved write is rebased onto what the server holds, that
// undo takes back the whole hit, and that a refusal still rolls back.

import { spawn, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, rmSync, mkdtempSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import vm from 'node:vm';
import { choosePort, refuseIfTaken, runMarker, waitForOwnServer } from './dev-server.mjs';

const testDir = dirname(fileURLToPath(import.meta.url));
const appDir = join(testDir, '..');
const repoRoot = join(appDir, '..', '..');
// Was a fixed 8797, the shape that let a stale server from another worktree
// answer for regression.mjs on 2026-09-16. The OS picks a free port per run;
// PLAY_FLOW_PORT pins one, refused with its owner named if taken. See
// dev-server.mjs.
const PORT = await choosePort('PLAY_FLOW_PORT');
const ORIGIN = `http://127.0.0.1:${PORT}`;
const BASE = `${ORIGIN}/api/character-creator`;
const CHAR = 901;
const ITEM = 901;
const marker = runMarker();

let failures = 0;
let checks = 0;
function check(label, cond, why = '') {
  checks++;
  if (cond) console.log('  ok  ' + label);
  else { failures++; console.log('  FAIL ' + label + (why ? ' — ' + String(why).slice(0, 260) : '')); }
}
function section(name) { console.log('\n' + name); }

// ── the scratch database ────────────────────────────────────────────────────
const PREFIX = 'cc-play-flow-';

// SWEEP AT STARTUP, because teardown cannot be trusted to win. Deleting the
// scratch directory on the way out is a race against miniflare's sqlite handles
// and it does not always win - measured at two runs in three even with a retry
// budget and a pause. At startup there is no race: anything still here belongs
// to a run that is over, and its handles are gone with it. Between the two, the
// invariant is "at most one of these exists", which is what actually matters -
// the harm was never one directory, it was sixteen.
try {
  for (const d of readdirSync(tmpdir()).filter((x) => x.startsWith(PREFIX))) {
    try { rmSync(join(tmpdir(), d), { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); }
    catch { /* a concurrent run owns it - leave it alone */ }
  }
} catch { /* no temp dir listing; not worth failing a test run over */ }

const state = mkdtempSync(join(tmpdir(), PREFIX));
let server = null;

function killServer() {
  if (server && !server.killed) {
    // taskkill /T because the listening process is a workerd CHILD; killing the
    // pid alone leaves it holding the port.
    try { process.platform === 'win32' ? spawnSync('taskkill', ['/pid', server.pid, '/T', '/F']) : server.kill('SIGTERM'); }
    catch { /* already gone */ }
    server = null;
  }
}

// RETRIES because the sqlite files under this directory are still open for a
// moment after the processes holding them are killed - miniflare's D1 keeps a
// -wal and a -shm beside the database - and rmSync then fails EBUSY. A bare
// `catch {}` turns that into a whole scratch database left in TEMP on EVERY
// run: sixteen cc-regression-* directories had piled up from the suite this
// teardown was copied from, which makes the same promise this file does.
function removeState() {
  try { rmSync(state, { recursive: true, force: true, maxRetries: 30, retryDelay: 200 }); }
  catch { /* genuinely best effort now, rather than by default */ }
}

// The ORDERLY teardown, called on the way out while awaiting is still possible.
// This suite runs `wrangler d1 execute` against the same --persist-to WHILE the
// server is up (the second writer below), so more handles are in flight here
// than in regression.mjs, and the retry budget alone did not always win the
// race. A beat between the kill and the delete does.
async function shutdown() {
  killServer();
  await new Promise((r) => setTimeout(r, 750));
  removeState();
}
// The backstop, for a crash or a Ctrl-C that never reaches shutdown(). An exit
// handler cannot await, so this is the retry budget on its own.
process.on('exit', () => { killServer(); removeState(); });
process.on('SIGINT', () => { killServer(); removeState(); process.exit(130); });

function wrangler(args) {
  return spawnSync('npx', ['wrangler', ...args], {
    cwd: repoRoot, shell: true, encoding: 'utf8', timeout: 180000, maxBuffer: 1e9,
  });
}

// Before the build as well as before the spawn, so a pinned port that is taken
// refuses at once.
async function portGate() {
  try {
    await refuseIfTaken(PORT);
  } catch (e) {
    check('port ' + PORT + ' is free before the app is spawned', false);
    console.log('  ' + e.message);
    console.log('\nPLAY FLOW FAILED (port ' + PORT + ' is already in use)');
    process.exit(1);
  }
}
await portGate();

console.log('[1/4] Building a database from nothing');

// schema + catalogs only. The data scripts (500-odd files when this was
// written, 2026-09-09, and more with every import) add classes and gear this
// harness never reads; seed-catalogs carries the one published class the sheet
// GET needs to resolve.
//
// The fixture is shaped for the case under test: no mdc_max, so damage
// cascades, and sdc_current BELOW the amount, so one press spills into H.P. and
// moves TWO pools. A character with M.D.C. would move one and prove nothing.
const fixture = `
INSERT INTO campaigns (id, name, system, gm_email) VALUES (${CHAR}, 'Play Flow', 'rifts', 'dev@localhost');
INSERT INTO characters (id, campaign_id, player_email, name, class_id, level, attributes,
  hp_max, hp_current, sdc_max, sdc_current, mdc_max, mdc_current, ppe_max, ppe_current)
VALUES (${CHAR}, ${CHAR}, 'dev@localhost', 'Play Flow', 'cyber-knight', 1,
  '{"IQ":12,"ME":12,"MA":12,"PS":12,"PP":12,"PE":12,"PB":12,"SPD":12}',
  20, 20, 30, 5, NULL, NULL, 20, 20);
-- A freeform inventory row, for the ammo path. Custom rather than catalog gear
-- so the fixture does not depend on a particular slug surviving in the seed.
-- ammo_current NULL is a full magazine (migration 083). The notes are the
-- canary: an ammo write used to REWRITE them, and must not touch them now.
INSERT INTO character_items (id, character_id, custom_name, qty, equipped, notes)
VALUES (${ITEM}, ${CHAR}, 'Repro Rifle', 1, 1, 'scope zeroed at 300ft');
`;
const bootstrap = join(state, 'bootstrap.sql');
writeFileSync(bootstrap, [
  readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8'),
  readFileSync(join(repoRoot, 'db', 'seed-catalogs.sql'), 'utf8'),
  fixture,
  marker.sql,          // proves at boot that the server reads THIS database
].join('\n;\n'), 'utf8');

const applied = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', bootstrap]);
check('schema + catalogs + fixture apply to an empty database', applied.status === 0,
  (applied.stderr || applied.stdout || '').slice(-400));
if (applied.status !== 0) { console.log('\nPLAY FLOW FAILED (cannot build a database)'); process.exit(1); }

// ── boot the worker ─────────────────────────────────────────────────────────
console.log('\n[2/4] Booting the app');
await portGate();
server = spawn('npx', ['wrangler', 'pages', 'dev', '--port', String(PORT),
  '--persist-to', state, '--show-interactive-dev-session', 'false',
  '--binding', 'ADMIN_EMAIL=dev@localhost'],
  { cwd: repoRoot, shell: true, stdio: 'ignore' });

// Answering 200 on /me is not enough - ANY server does that, including another
// run's. The marker draft exists only in the database built above.
const boot = await waitForOwnServer({ base: BASE, child: server, marker, port: PORT });
check('the worker answers on port ' + PORT + ' and serves the database this run built', boot.ok);
if (!boot.ok) {
  console.log('  ' + boot.why);
  console.log('\nPLAY FLOW FAILED (worker never came up as this run\'s own)'); process.exit(1);
}

// ── reading the database back ───────────────────────────────────────────────
// Through the app's own endpoints, so an assertion exercises the read path too.
const pools = async () => {
  const r = await (await fetch(`${BASE}/characters/${CHAR}`)).json();
  return { hp: r.character.hp_current, sdc: r.character.sdc_current };
};
const events = async () => {
  const r = await (await fetch(`${BASE}/characters/${CHAR}/events?limit=50`)).json();
  return r.events || [];
};
// The second writer: somebody else moving the same pools while we were away.
//
// VIA A FILE, NEVER --command. spawnSync runs with shell:true, which joins the
// argv into one command line, so a --command containing spaces arrives at
// wrangler as several arguments and the UPDATE never runs. It fails quietly:
// the flush then replays onto values nobody moved, succeeds, and every
// conflict assertion below fails as though the CODE were wrong. That is how
// this harness read on its first run. regression.mjs uses --file for the same
// reason.
//
// And the exit status is CHECKED, because a fixture step that fails silently
// turns this whole file into a machine for producing confident wrong answers.
let sqlSeq = 0;
function sql(statement) {
  const f = join(state, `stmt-${++sqlSeq}.sql`);
  writeFileSync(f, statement + '\n', 'utf8');
  const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', f]);
  if (r.status !== 0) {
    console.log('\nPLAY FLOW FAILED (fixture write did not apply)\n  ' + statement
      + '\n  ' + (r.stderr || r.stdout || '').slice(-300));
    process.exit(1);
  }
  return r;
}
const movePoolsBehindOurBack = (hp, sdc) =>
  sql(`UPDATE characters SET hp_current=${hp}, sdc_current=${sdc} WHERE id=${CHAR};`);
const resetPools = movePoolsBehindOurBack;

// ── the page, in a vm ───────────────────────────────────────────────────────
console.log('\n[3/4] Loading the sheet');

// An element that remembers what was written to it. Enough for the painters to
// run; not enough to claim anything about layout. `closest` returning null is
// what makes paintPool stop before it needs a real card.
function makeEl(id) {
  const set = new Set();
  return {
    id, textContent: '', innerHTML: '', className: '', value: '', hidden: false,
    style: {}, dataset: {},
    classList: {
      add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c),
      toggle: (c, on) => { const want = on === undefined ? !set.has(c) : !!on; want ? set.add(c) : set.delete(c); },
    },
    closest: () => null, querySelector: () => null, querySelectorAll: () => [],
    appendChild: (x) => x, removeChild: (x) => x, remove: () => {},
    setAttribute: () => {}, getAttribute: () => null,
    removeAttribute: () => {}, hasAttribute: () => false,
    addEventListener: () => {}, removeEventListener: () => {},
    focus: () => {}, click: () => {}, insertAdjacentHTML: () => {},
    getBoundingClientRect: () => ({ top: 0, left: 0, width: 0, height: 0, bottom: 0, right: 0 }),
  };
}
const els = new Map();
const byId = (i) => { if (!els.has(i)) els.set(i, makeEl(i)); return els.get(i); };

// The transport switch. 'live' reaches the worker; 'drop' rejects the way a
// dead connection does, which is the ONLY way to produce an error with no
// .status; 'refuse' answers with a real HTTP error, which must NOT queue.
let mode = 'live';
let dropped = 0;
async function sandboxFetch(input, init) {
  const path = typeof input === 'string' ? input : (input && input.url) || '';
  const isEvents = path.includes('/events');
  if (isEvents && mode === 'drop') { dropped++; throw new TypeError('Failed to fetch'); }
  // 'page' is the sign-in wall answering for the API: a 200 carrying HTML.
  if (isEvents && mode === 'page') {
    return new Response('<!doctype html><title>Sign in</title>',
      { status: 200, headers: { 'Content-Type': 'text/html' } });
  }
  // 'busy' is an answer that is not about the change: the platform's 503.
  if (isEvents && mode === 'busy') {
    return new Response(JSON.stringify({ error: 'Service Unavailable' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } });
  }
  if (isEvents && mode === 'refuse') {
    return new Response(JSON.stringify({ error: 'refused on merit' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } });
  }
  return fetch(path.startsWith('http') ? path : ORIGIN + path, init);
}

// The in-memory stand-in for play-queue.js. Same six methods, and an
// autoIncrement seq, because ORDER IS THE CONTRACT and a store that returned
// entries in any other order would make the flush look correct when it is not.
let seq = 0;
const rows = [];
const fakeQueue = {
  async push(entry) { rows.push({ ...entry, seq: ++seq, queued_at: Date.now() }); return seq; },
  async all(characterId) { return rows.filter((r) => characterId == null || r.characterId === characterId); },
  async remove(s) { const i = rows.findIndex((r) => r.seq === s); if (i >= 0) rows.splice(i, 1); },
  async count(characterId) { return (await fakeQueue.all(characterId)).length; },
  async clear(characterId) { for (const e of await fakeQueue.all(characterId)) await fakeQueue.remove(e.seq); },
  async available() { return true; },
};

const listeners = new Map();
const ctx = {
  console,
  document: {
    getElementById: byId, querySelector: () => null, querySelectorAll: () => [],
    createElement: () => makeEl('new'), createTextNode: (t) => ({ textContent: t }),
    addEventListener: () => {}, body: makeEl('body'), documentElement: makeEl('html'),
    head: makeEl('head'), readyState: 'complete', title: '',
  },
  location: new URL(`${ORIGIN}/apps/character-creator/sheet.html?id=${CHAR}&play=1`),
  history: { replaceState: () => {}, pushState: () => {} },
  navigator: { onLine: true, userAgent: 'node' },
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  sessionStorage: { getItem: () => null, setItem: () => {} },
  fetch: sandboxFetch,
  alert: (m) => { ctx.__alert = m; },
  confirm: () => true,
  setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
  URL, URLSearchParams, Response, Request, Headers, AbortController,
  Event: class { constructor(t) { this.type = t; } },
  CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o?.detail; } },
  addEventListener: (e, f) => { if (!listeners.has(e)) listeners.set(e, []); listeners.get(e).push(f); },
  removeEventListener: () => {},
  dispatchEvent: (ev) => { for (const f of listeners.get(ev.type) || []) f(ev); return true; },
  matchMedia: () => ({ matches: false, addEventListener: () => {}, addListener: () => {} }),
  requestAnimationFrame: (f) => setTimeout(f, 0),
  crypto: globalThis.crypto,
  JSON, Math, Date, Object, Array, String, Number, Boolean, Promise, Map, Set, WeakMap,
  RegExp, Error, TypeError, Symbol, Intl, isNaN, parseInt, parseFloat,
  encodeURIComponent, decodeURIComponent, structuredClone,
};
ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
const sandbox = vm.createContext(ctx);

// ── what the page loads ─────────────────────────────────────────────────────
// Read off the page's own tags, so a script added there tomorrow is run here or
// turns a check red. Comments go first: a <script> written in one is not a tag.
const SHEET_PAGE = '/apps/character-sheet/index.html';
const pageHtml = readFileSync(join(repoRoot, SHEET_PAGE), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const pageScripts = [...pageHtml.matchAll(/<script\b([^>]*)>/gi)].map(([, attrs]) => {
  const src = (attrs.match(/(?:^|\s)src\s*=\s*["']([^"']+)["']/i) || [])[1];
  return {
    // Resolved the way the browser does, so sheet.js's bare name lands beside the page.
    path: src ? new URL(src, ORIGIN + SHEET_PAGE).pathname : null,
    module: /\btype\s*=\s*["']module["']/i.test(attrs),
  };
});
const classicScripts = pageScripts.filter((s) => s.path && !s.module).map((s) => s.path);
const moduleScripts = pageScripts.filter((s) => s.path && s.module).map((s) => s.path);
const inlineScripts = pageScripts.filter((s) => !s.path);

// A classic script that cannot run against the stub DOM goes here by its page
// path, with the reason. Empty today: all of them run.
const CANNOT_RUN = {};

const ran = [];
const threw = [];
for (const path of classicScripts) {
  if (CANNOT_RUN[path]) continue;
  const f = join(repoRoot, path);
  try { vm.runInContext(readFileSync(f, 'utf8'), sandbox, { filename: f }); ran.push(path); }
  catch (e) { threw.push(path + ': ' + e.message); }
}
// An excuse for a script the page no longer loads is a failure too.
const expected = classicScripts.filter((s) => !CANNOT_RUN[s]);
const staleExcuses = Object.keys(CANNOT_RUN).filter((s) => !classicScripts.includes(s));
const classicOk = classicScripts.includes('/apps/character-sheet/sheet.js')
  && JSON.stringify(ran) === JSON.stringify(expected) && staleExcuses.length === 0;
check('the harness runs every classic script the page loads, in the page\'s order'
  + ` (${ran.length} of ${classicScripts.length})`, classicOk,
  [...threw, ...expected.filter((s) => !ran.includes(s)).map((s) => 'not run: ' + s),
    ...staleExcuses.map((s) => 'excused but not on the page: ' + s)].join(' | '));
if (!classicOk) { console.log('\nPLAY FLOW FAILED (the page did not load)'); process.exit(1); }

// What vm.runInContext cannot run: the module scripts and the two inline ones,
// which import modules. Pinned, so a new one is a decision made here rather
// than a script nobody noticed was never run.
check('and what it cannot run is 3 module scripts and 2 inline ones',
  moduleScripts.length === 3 && inlineScripts.length === 2,
  `${moduleScripts.length} modules (${moduleScripts.join(', ')}), ${inlineScripts.length} inline`);
for (const path of moduleScripts) {
  let why = '';
  try { await import(pathToFileURL(join(repoRoot, path)).href); }
  catch (e) { why = e.message || String(e); }
  check(`the module ${path.split('/').pop()} imports without throwing (outside the sandbox)`, !why, why);
}

// The IndexedDB store is replaced AFTER play-queue.js has installed the real
// one - see caveat 2 in the header.
ctx.playQueue = fakeQueue;

// `C` is a top-level const in sheet.js, so it is a lexical binding rather than
// a property of the global object - exactly as in the browser, where a later
// script can still see it. Reaching it means evaluating in the same context.
const evalIn = (expr) => vm.runInContext(expr, sandbox);
const run = async (expr) => await evalIn(`(async () => { ${expr} })()`);

await run('await load();');
check('the sheet loaded the fixture character',
  evalIn('C.data && C.data.hp_current') === 20 && evalIn('C.data && C.data.sdc_current') === 5,
  'C.data = ' + JSON.stringify(evalIn('C.data && {hp: C.data.hp_current, sdc: C.data.sdc_current}')));
check('and it is writable, so the queue is in play', evalIn('C.canWrite') === true,
  'canWrite=' + evalIn('C.canWrite'));
evalIn('C.playAmt = 10');

console.log('\n[4/4] Driving the queue');

// ── a refusal is not a silence ──────────────────────────────────────────────
section('A refusal rolls back and does not queue');
{
  mode = 'refuse';
  await run('await quickDamage();');
  const after = evalIn('({hp: C.data.hp_current, sdc: C.data.sdc_current})');
  check('the pools go back where they were', after.hp === 20 && after.sdc === 5, JSON.stringify(after));
  check('nothing is queued', (await fakeQueue.count(CHAR)) === 0);
  // Told in #msg, as an error: the sheet no longer opens an alert box.
  const said = byId('msg');
  check('and the player is told', /refused on merit/.test(said.textContent) && /\berr\b/.test(said.className)
    && ctx.__alert === undefined, JSON.stringify({ msg: said.textContent, cls: said.className, alert: ctx.__alert }));
  check('the database never moved', JSON.stringify(await pools()) === JSON.stringify({ hp: 20, sdc: 5 }));
}

// ── a drop queues, and keeps the press whole ────────────────────────────────
section('A dropped Damage queues as ONE entry carrying BOTH pools');
{
  mode = 'drop';
  // Without this, a press that never reached the transport would pass below.
  const droppedBefore = dropped;
  await run('await quickDamage();');
  check('the press sent a request, and it was dropped', dropped > droppedBefore,
    `${dropped - droppedBefore} requests dropped`);
  const after = evalIn('({hp: C.data.hp_current, sdc: C.data.sdc_current})');
  check('the hit stands on screen', after.hp === 15 && after.sdc === 0, JSON.stringify(after));
  const q = await fakeQueue.all(CHAR);
  check('exactly one entry', q.length === 1, q.length + ' entries');
  check('carrying BOTH pools, not one', q[0] && q[0].fields
    && q[0].fields.hp_current && q[0].fields.sdc_current, JSON.stringify(q[0] && q[0].fields));
  check('with the from/to the press made', q[0] && q[0].fields.sdc_current.from === 5
    && q[0].fields.sdc_current.to === 0 && q[0].fields.hp_current.from === 20
    && q[0].fields.hp_current.to === 15, JSON.stringify(q[0] && q[0].fields));
  check("and the press's own kind", q[0] && q[0].kind === 'damage', q[0] && q[0].kind);
  check('the database has not moved', JSON.stringify(await pools()) === JSON.stringify({ hp: 20, sdc: 5 }));
  // The browser says it is connected, so "the network" is not what is missing.
  check('the counter says so, and does not blame the network while the browser is online',
    /1 change waiting — the server is not answering/.test(byId('queue-state').textContent),
    byId('queue-state').textContent);
}

// ── no answer is not always no network ──────────────────────────────────────
// The entry queued above is replayed three ways. None of them may send it,
// lose it, or say the same thing about why it is still waiting.
section('A change still waiting says why');
{
  ctx.navigator.onLine = false;
  await run('await flushQueue();');
  check('offline, it waits for the network', /1 change waiting for the network/.test(byId('queue-state').textContent),
    byId('queue-state').textContent);
  ctx.navigator.onLine = true;

  mode = 'page';
  await run('await flushQueue();');
  check('a sign-in page where data was expected reads as signed out',
    /1 change waiting — you are signed out\. Reload the page to sign in/.test(byId('queue-state').textContent),
    byId('queue-state').textContent);
  check('and the entry is kept, not counted as sent', (await fakeQueue.count(CHAR)) === 1);
  check('the database has still not moved', JSON.stringify(await pools()) === JSON.stringify({ hp: 20, sdc: 5 }));

  // A STATUS IS NOT ALWAYS A REFUSAL. A 503 says nothing about the entry, and
  // the replay used to drop it for one, then reload the pools over the hit.
  mode = 'busy';
  await run('await flushQueue();');
  check('a replay answered 503 keeps the entry', (await fakeQueue.count(CHAR)) === 1,
    (await fakeQueue.count(CHAR)) + ' queued');
  const busy = evalIn('({hp: C.data.hp_current, sdc: C.data.sdc_current})');
  check('the hit still stands on screen', busy.hp === 15 && busy.sdc === 0, JSON.stringify(busy));
  check('and the counter says the server is the reason',
    /1 change waiting — the server is not answering/.test(byId('queue-state').textContent),
    byId('queue-state').textContent);
  mode = 'page';

  // A press made while signed out, not only a replay.
  await run("await adjustPool('hp', -1);");
  check('a press made while signed out queues and says so',
    /2 changes waiting — you are signed out/.test(byId('queue-state').textContent),
    byId('queue-state').textContent);
  // Taken back out, so the clash below meets the one Damage it was written for.
  const extra = (await fakeQueue.all(CHAR)).sort((a, b) => b.seq - a.seq)[0];
  await fakeQueue.remove(extra.seq);
  evalIn('C.data.hp_current = 15');
}

// ── the clash ───────────────────────────────────────────────────────────────
section('Two pools moved behind our back is TWO choices on ONE press');
{
  movePoolsBehindOurBack(18, 3);
  mode = 'live';
  await run('await flushQueue();');
  const c = evalIn('JSON.parse(JSON.stringify(C.conflicts))');
  check('both pools raise a conflict', Object.keys(c).sort().join(',') === 'hp,sdc', Object.keys(c).join(','));
  check('both carry the same queue entry', c.hp && c.sdc && c.hp.seq === c.sdc.seq,
    JSON.stringify([c.hp && c.hp.seq, c.sdc && c.sdc.seq]));
  check('each knows both sides', c.sdc && c.sdc.mine === 0 && c.sdc.theirs === 3
    && c.hp.mine === 15 && c.hp.theirs === 18, JSON.stringify(c));
  check('the entry is still queued', (await fakeQueue.count(CHAR)) === 1);
  check('nothing was written', (await events()).length === 0, (await events()).length + ' events');
  check('and the counter is plural', /highlighted pools/.test(byId('queue-state').textContent),
    byId('queue-state').textContent);
}

section('Answering ONE pool sends nothing');
{
  await run("await resolveConflict('sdc', 'mine');");
  check('that pool stops offering the choice',
    evalIn("Object.keys(C.conflicts).join(',')") === 'hp', evalIn("Object.keys(C.conflicts).join(',')"));
  check('the answer is held against its press', evalIn('Object.keys(C.resolved).length') === 1);
  check('THE DATABASE IS UNTOUCHED', (await events()).length === 0, (await events()).length + ' events');
  check('and the entry is still queued', (await fakeQueue.count(CHAR)) === 1);
  check('the counter is singular again', /highlighted pool(?!s)/.test(byId('queue-state').textContent),
    byId('queue-state').textContent);
}

section('Answering the LAST pool sends the press whole, rebased');
{
  await run("await resolveConflict('hp', 'mine');");
  const ev = await events();
  check('exactly one event', ev.length === 1, ev.length + ' events');
  const e = ev[0] || {};
  const payload = typeof e.payload === 'string' ? JSON.parse(e.payload) : (e.payload || {});
  const ch = (payload.changes || {}).character || {};
  check("it kept the press's kind", e.kind === 'damage', e.kind);
  check('it carries BOTH pools', !!ch.hp_current && !!ch.sdc_current, JSON.stringify(ch));
  check('REBASED on what the server holds, not what was queued',
    ch.sdc_current && ch.sdc_current.from === 3 && ch.hp_current.from === 18,
    JSON.stringify(ch));
  check('and lands on the values the player chose',
    ch.sdc_current && ch.sdc_current.to === 0 && ch.hp_current.to === 15, JSON.stringify(ch));
  check('the character row agrees',
    JSON.stringify(await pools()) === JSON.stringify({ hp: 15, sdc: 0 }), JSON.stringify(await pools()));
  check('the queue is empty', (await fakeQueue.count(CHAR)) === 0);
  check('and no conflict is left', evalIn('Object.keys(C.conflicts).length') === 0);
}

// ── the reason it had to stay one event ─────────────────────────────────────
section('Undo takes back the WHOLE hit, because it stayed one event');
{
  await run('await undoLast();');
  check('both pools reverse together',
    JSON.stringify(await pools()) === JSON.stringify({ hp: 18, sdc: 3 }), JSON.stringify(await pools()));
}

// ── choosing theirs ─────────────────────────────────────────────────────────
section('Choosing theirs for every pool writes nothing at all');
{
  resetPools(20, 5);
  await run('await load();');
  const before = (await events()).length;
  mode = 'drop';
  await run('await quickDamage();');
  movePoolsBehindOurBack(18, 3);
  mode = 'live';
  await run('await flushQueue();');
  check('both pools clash again', evalIn('Object.keys(C.conflicts).length') === 2);
  await run("await resolveConflict('sdc', 'theirs');");
  await run("await resolveConflict('hp', 'theirs');");
  check('NO new event was written', (await events()).length === before,
    `${(await events()).length} vs ${before}`);
  check('the pools stay where the other writer left them',
    JSON.stringify(await pools()) === JSON.stringify({ hp: 18, sdc: 3 }), JSON.stringify(await pools()));
  check('and the queue is empty', (await fakeQueue.count(CHAR)) === 0);
}

// ── order, and the shape that predates the field map ────────────────────────
section('Order is the contract');
{
  resetPools(20, 30);
  await run('await load();');
  const before = (await events()).length;
  mode = 'drop';
  await run('C.playAmt = 1; await adjustPool("hp", -3); await adjustPool("hp", -4);');
  check('two entries waiting', (await fakeQueue.count(CHAR)) === 2, await fakeQueue.count(CHAR));
  mode = 'live';
  await run('await flushQueue();');
  check('both applied, oldest first, and they COMPOSE',
    (await pools()).hp === 13, JSON.stringify(await pools()));
  check('as two events', (await events()).length === before + 2, (await events()).length);
  check('and the queue drained', (await fakeQueue.count(CHAR)) === 0);
}

section('An entry queued before the field map still replays');
{
  resetPools(20, 30);
  await run('await load();');
  const before = (await events()).length;
  // The shape queueChange wrote before #874: one field, no `kind`. IndexedDB
  // outlives a deploy, so this is a real row in a real browser somewhere.
  rows.push({ characterId: CHAR, key: 'hp', from: 20, to: 16, note: 'HP -4', seq: ++seq });
  mode = 'live';
  await run('await flushQueue();');
  check('it applied rather than being dropped', (await pools()).hp === 16, JSON.stringify(await pools()));
  check('as a pool event', (await events()).length === before + 1, (await events()).length);
  check('and it left the queue', (await fakeQueue.count(CHAR)) === 0);
}

// ── the other play writes ───────────────────────────────────────────────────
// Damage and the steppers were the first two. These three followed, each for
// its own reason, and each is here because "it queues" is exactly the kind of
// claim that reads true and is not.
section('Rest queues too, all its pools in one entry');
{
  resetPools(10, 10);
  await run('await load();');
  const before = (await events()).length;
  mode = 'drop';
  // The panel's inputs do not exist under a stub DOM, so the rates and hours
  // are put in where restPreview() reads them from.
  await run(`
    document.getElementById('rest-hours').value = '2';
    document.getElementById('rest-rate-hp').value = '2';
    document.getElementById('rest-rate-sdc').value = '3';
    await applyRest();
  `);
  const q = await fakeQueue.all(CHAR);
  check('one entry for the whole rest', q.length === 1, q.length + ' entries');
  check('carrying every pool it recovered', q[0] && q[0].fields
    && Object.keys(q[0].fields).sort().join(',') === 'hp_current,sdc_current',
    JSON.stringify(q[0] && q[0].fields));
  check('the recovery stands on screen',
    evalIn('C.data.hp_current') === 14 && evalIn('C.data.sdc_current') === 16,
    JSON.stringify(evalIn('({hp: C.data.hp_current, sdc: C.data.sdc_current})')));
  mode = 'live';
  await run('await flushQueue();');
  check('and it replays as one event',
    (await events()).length === before + 1, (await events()).length);
  check('landing on the recovered values',
    JSON.stringify(await pools()) === JSON.stringify({ hp: 14, sdc: 16 }),
    JSON.stringify(await pools()));
}

section('A power spend is optimistic now, and queues');
{
  resetPools(20, 30);
  await run('await load();');
  // A spendable power, put on the character the way the sheet reads it.
  sql(`UPDATE characters SET powers = '[{"type":"spell","name":"Repro Bolt","cost":5}]',
       ppe_current = 20 WHERE id = ${CHAR};`);
  await run('await load();');
  const before = (await events()).length;
  mode = 'drop';
  await run('await usePower(0);');
  check('THE COST COMES OFF WITHOUT WAITING FOR THE WRITE',
    evalIn('C.data.ppe_current') === 15, evalIn('C.data.ppe_current'));
  const q = await fakeQueue.all(CHAR);
  check('and the spend is queued', q.length === 1 && q[0].kind === 'power',
    JSON.stringify(q.map((x) => x.kind)));
  mode = 'live';
  await run('await flushQueue();');
  check('it replays as a power event', (await events()).length === before + 1);
  check('and the P.P.E. is spent in the database',
    (await (await fetch(`${BASE}/characters/${CHAR}`)).json()).character.ppe_current === 15);
}

section('Ammo queues as an item change with no pools');
{
  const before = (await events()).length;
  mode = 'drop';
  await run(`await writeAmmo(${ITEM}, 7, 10, 'Repro Rifle: 3 fired');`);
  const q = await fakeQueue.all(CHAR);
  check('one entry', q.length === 1, q.length + ' entries');
  check('carrying the item change, as a count', q[0] && q[0].item && q[0].item.id === ITEM
    && JSON.stringify(q[0].item.ammo_current) === JSON.stringify({ from: 10, to: 7, cap: 10 })
    && q[0].item.notes === undefined,
    JSON.stringify(q[0] && q[0].item));
  // THE SHAPE THAT WOULD HAVE BROKEN IT: no pools at all. entryFields must
  // answer {} rather than building a field named `undefined_current`, which the
  // endpoint refuses outright.
  check('and NO pool fields', q[0] && JSON.stringify(q[0].fields) === '{}',
    JSON.stringify(q[0] && q[0].fields));
  check('which entryFields reports as no fields, not a broken one',
    JSON.stringify(evalIn(`entryFields({characterId: ${CHAR}, item: {id: 1}})`)) === '{}',
    JSON.stringify(evalIn(`entryFields({characterId: ${CHAR}, item: {id: 1}})`)));
  mode = 'live';
  await run('await flushQueue();');
  check('it replays as an ammo event', (await events()).length === before + 1,
    (await events()).length);
  const itemRow = async () => (await (await fetch(`${BASE}/characters/${CHAR}`)).json())
    .items.find((x) => x.id === ITEM);
  let item = await itemRow();
  check('and the count is written to its own column',
    item && item.ammo_current === 7, item && item.ammo_current);
  check('leaving the row\'s notes exactly as they were',
    item && item.notes === 'scope zeroed at 300ft', item && item.notes);
  check('the queue drained', (await fakeQueue.count(CHAR)) === 0);

  // THE CASE THE COLUMN EXISTS FOR. One more shot offline (7 -> 6), and while
  // it waits somebody else's write moves the count to 4. The replay must
  // COMPOSE - 4, then one shot, is 3 - rather than overwrite to 6 (the other
  // write lost) or be refused (the shot lost; a 409 naming no pool is dropped).
  mode = 'drop';
  await run(`await writeAmmo(${ITEM}, 6, 10, 'Repro Rifle: 1 fired');`);
  sql(`UPDATE character_items SET ammo_current = 4 WHERE id = ${ITEM};`);
  mode = 'live';
  await run('await flushQueue();');
  item = await itemRow();
  check('a replayed shot composes onto a count moved elsewhere',
    item && item.ammo_current === 3, item && item.ammo_current);
  check('and that queue drained too', (await fakeQueue.count(CHAR)) === 0);
}

section('A roll is not queued, and does not fail in silence');
{
  resetPools(20, 30);
  await run('await load();');
  const before = (await events()).length;
  mode = 'drop';
  await run('rollPercentile(); await new Promise((r) => setTimeout(r, 300));');
  check('the roll is NOT queued - it carries no change to replay',
    (await fakeQueue.count(CHAR)) === 0, await fakeQueue.count(CHAR));
  check('nothing reached the log', (await events()).length === before);
  check('AND THE PLAYER IS TOLD, rather than a console.warn nobody reads',
    /1 roll not logged/.test(byId('queue-state').textContent),
    byId('queue-state').textContent);
  // It is a loss, not a backlog: a second one counts, and coming back online
  // does NOT clear the notice, because the rolls are gone rather than pending.
  await run('rollPercentile(); await new Promise((r) => setTimeout(r, 300));');
  check('a second one counts', /2 rolls not logged/.test(byId('queue-state').textContent),
    byId('queue-state').textContent);
  mode = 'live';
  await run('await flushQueue();');
  check('and the notice survives the network coming back',
    /2 rolls not logged/.test(byId('queue-state').textContent),
    byId('queue-state').textContent);
  await run('rollPercentile(); await new Promise((r) => setTimeout(r, 400));');
  check('while a roll that DOES log still reaches the log',
    (await events()).length === before + 1, (await events()).length);
}

// ── done ────────────────────────────────────────────────────────────────────
await shutdown();
console.log('\n' + (failures
  ? `PLAY FLOW FAILED (${failures} of ${checks} checks)`
  : `PLAY FLOW PASSED (${checks} checks)`));
process.exit(failures ? 1 : 0);
