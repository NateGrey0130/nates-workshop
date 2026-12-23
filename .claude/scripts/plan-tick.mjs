#!/usr/bin/env node
// plan-tick.mjs - one verdict per armed plan, and the driver lock.
//
//   node .claude/scripts/plan-tick.mjs                    one line per armed plan: <plan>: <VERDICT> <detail>,
//                                                         the ones to take first, each with its lane
//   node .claude/scripts/plan-tick.mjs --claim <plan>     write driver.lock and print its owner id; exit 1 without
//                                                         writing unless the verdict is DRIVE, MERGE-FIRST,
//                                                         ADVANCE or RESUME and its lane has a place
//   node .claude/scripts/plan-tick.mjs --heartbeat <plan> --owner <id>   rewrite the lock's time
//   node .claude/scripts/plan-tick.mjs --release <plan> --owner <id>     delete driver.lock
//   node .claude/scripts/plan-tick.mjs --arm <plan>       write the plan's `armed` file
//   node .claude/scripts/plan-tick.mjs --disarm <plan>    delete it
//   node .claude/scripts/plan-tick.mjs --root <dir>       another plans directory
//   --session <id>      with --claim: the Claude session to watch (default $CLAUDE_CODE_SESSION_ID)
//   --transcripts <dir> where session transcripts live (default ~/.claude/projects)
//
// The lock names an owner, a random id the claim prints. --heartbeat and
// --release with another owner's id exit 1 and change nothing. Without
// --owner they still act, for one row of the tick-fix plan (Nate, 2026-11-21)
// while the plan-rows skill learns to pass it.
//
// A plan is armed only while a file named `armed` sits in its folder. Unarmed
// plans are never printed, claimed or driven. The verdicts and their order are
// in plan-tick-lib.mjs beside this file, which opens nothing itself.
//
// What it reads: each armed plan's state.md first line, the brief of the row
// it names next (or the stopped row's, for its `From row <id>: attempt <n>`
// lines), every plan's driver.lock, and for each lock the newest write to its
// session's transcript (<transcripts>/*/<session>.jsonl and
// <transcripts>/*/<session>/subagents/*.jsonl),
// and one `gh pr list --state open --json number,headRefName,headRefOid,statusCheckRollup`
// and one `gh pr list --state merged --limit 30 --json number,headRefName,mergedAt`,
// so a row merged by a driver that died before writing state.md is ADVANCE.
//
// Two lanes across every plan (assignLanes): one shipping row, merge or advance
// at a time, and up to MAX_EXTRACTIONS extraction rows beside it. A plan whose
// lane has no place prints WAIT, and --claim on it exits 1. A live driver.lock
// of an unarmed plan still holds its place. A driver.lock that does not parse
// is a stale lock, named in the detail. An UNKNOWN on the same plan on 8
// consecutive ticks prints STOP, so the driver writes a BLOCKED line: the run
// is counted in an `unknown.count` file beside `armed`, which any verdict
// deletes.
//
// With the shipping lane free, a plan's MERGE-FIRST goes first: every other
// plan's shipping verdict prints as `WAIT <plan> merges first`, since that pull
// request's D1 is already in production. A MERGE-FIRST on the same pull request
// on 8 consecutive ticks prints STOP, counted in a `merge.count` file beside
// `armed` (`#<pr> <count>`), which any other verdict deletes. Several drivers
// read in one tick, so either count moves at most once in 10 minutes. --claim
// neither reads nor writes either count.
//
// --claim and --heartbeat run one at a time across every plan: each holds an
// exclusive transaction on <root>/claim.sqlite while it reads the locks and
// writes its own, so two claims cannot both take the last place in a lane. The
// operating system drops it when the process ends, so it is never stale.
// --heartbeat exits 1 and deletes the lock when its place was taken while its
// driver was silent, and says so when the plan's next row belongs to the other lane.
//
// Exit 0 is every armed plan given a verdict. Exit 2 is a reading that failed:
// that plan's line says UNKNOWN and why, and no verdict is guessed for it.
// --claim exits 1 when the plan is not armed or its verdict is anything but
// DRIVE, MERGE-FIRST, ADVANCE or RESUME, and 2 on UNKNOWN.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import * as fs from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { CLAIMABLE, COUNT_GAP_MS, assignLanes, beatLock, claimLock, countMergeFirst, countUnknown, decide, laneName, laneOf, lockLive,
  lockText, lostLane, parseLock, parseState, releaseLock, sessionRefusal, takeOrder, validId, verdictLine } from './plan-tick-lib.mjs';

const { existsSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } = fs;
const REPO = 'NateGrey0130/nates-workshop';
const DEFAULT_ROOT = join(homedir(), '.claude', 'projects', 'C--Users-natha-Projects-nates-apps', 'memory', 'plans');

const args = process.argv.slice(2);
const valueOf = (name) => { const i = args.indexOf(name); return i === -1 ? null : args[i + 1] ?? ''; };
const ACTIONS = ['--claim', '--heartbeat', '--release', '--arm', '--disarm'];
const actions = ACTIONS.filter((a) => args.includes(a));
const root = valueOf('--root') ?? DEFAULT_ROOT;
const transcripts = valueOf('--transcripts') ?? join(homedir(), '.claude', 'projects');
const owner = valueOf('--owner');
const known = new Set([...ACTIONS, '--root', '--owner', '--session', '--transcripts']);
const stray = args.filter((a, i) => a.startsWith('--') ? !known.has(a) : !known.has(args[i - 1]));

if (args.includes('--help') || actions.length > 1 || stray.length) {
  console.error('usage: node .claude/scripts/plan-tick.mjs [--claim <plan> [--session <id>] | --heartbeat|--release <plan> --owner <id> | --arm|--disarm <plan>] [--root <dir>] [--transcripts <dir>]');
  process.exit(2);
}
if (owner !== null && !validId(owner)) {
  console.error(`plan-tick: --owner "${owner}" is not an owner id`);
  process.exit(2);
}
if (!existsSync(root)) {
  console.error(`plan-tick: UNKNOWN no plans directory at ${root}`);
  process.exit(2);
}

const planDir = (plan) => join(root, plan);
const lockPath = (plan) => join(planDir(plan), 'driver.lock');
const armedPath = (plan) => join(planDir(plan), 'armed');
const unknownPath = (plan) => join(planDir(plan), 'unknown.count');
const mergePath = (plan) => join(planDir(plan), 'merge.count');
const armedPlans = () => readdirSync(root, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(armedPath(d.name)))
  .map((d) => d.name)
  .sort();

class ReadFailure extends Error {}

// The newest write to the session's transcript, or null when none is found:
// the session's own JSONL in any project folder (a worktree session has a
// folder of its own), or a subagent's JSONL under it, which is where a worker
// the driver is waiting on writes.
function newestTranscriptWrite(session) {
  if (!session || !existsSync(transcripts)) return null;
  let newest = null;
  const consider = (file) => {
    try { newest = Math.max(newest ?? 0, statSync(file).mtimeMs); } catch (err) { if (err.code !== 'ENOENT') throw err; }
  };
  for (const project of readdirSync(transcripts, { withFileTypes: true })) {
    if (!project.isDirectory()) continue;
    consider(join(transcripts, project.name, `${session}.jsonl`));
    const subagents = join(transcripts, project.name, session, 'subagents');
    if (existsSync(subagents)) {
      for (const f of readdirSync(subagents)) if (f.endsWith('.jsonl')) consider(join(subagents, f));
    }
  }
  return newest;
}

// Every live driver.lock under the plans directory, armed plan or not.
function liveLocks(except = null) {
  const held = [];
  for (const d of readdirSync(root, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name === except || !existsSync(lockPath(d.name))) continue;
    let text;
    try { text = readFileSync(lockPath(d.name), 'utf8'); } catch (err) { if (err.code === 'ENOENT') continue; throw err; }
    const lock = parseLock(text);
    if (lock && lockLive(lock, newestTranscriptWrite(lock.session), Date.now()).live) held.push({ plan: d.name, lane: lock.lane, session: lock.session, timeMs: lock.timeMs });
  }
  return held;
}

// Run fn with every other --claim and --heartbeat shut out.
async function oneAtATime(fn) {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(join(root, 'claim.sqlite'));
  try {
    db.exec('PRAGMA busy_timeout = 30000');
    db.exec('BEGIN EXCLUSIVE');
    return fn();
  } finally {
    db.close();
  }
}

// One gh read per state per run, cached; a failure is null and its reason,
// which the plan's line prints as UNKNOWN.
const pullReads = new Map();
function readPulls(state, limit, fields) {
  if (!pullReads.has(state)) {
    let list = null, error = null;
    try {
      list = JSON.parse(execFileSync('gh',
        ['pr', 'list', '--repo', REPO, '--state', state, '--limit', String(limit), '--json', fields],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 }));
      if (!Array.isArray(list)) throw new Error('gh pr list did not return a list');
    } catch (err) {
      list = null;
      error = `gh pr list --state ${state} failed: ${String(err.message).split('\n')[0]}`;
    }
    pullReads.set(state, { list, error });
  }
  return pullReads.get(state);
}
const openPulls = () => readPulls('open', 200, 'number,headRefName,headRefOid,statusCheckRollup');
const mergedPulls = () => readPulls('merged', 30, 'number,headRefName,mergedAt');

// One plan's verdict, or UNKNOWN with the reading that failed.
function tick(plan) {
  try {
    const statePath = join(planDir(plan), 'state.md');
    if (!existsSync(statePath)) throw new ReadFailure('no state.md');
    const stateText = readFileSync(statePath, 'utf8');
    const state = parseState(stateText);
    let brief = null;
    // NEXT's row, or a STOPPED row, whose brief carries its attempt lines.
    if (state.nextId !== null && (state.kind === 'NEXT' || state.kind === 'STOPPED')) {
      const path = join(planDir(plan), 'rows', `${state.nextId}.md`);
      brief = existsSync(path) ? { exists: true, text: readFileSync(path, 'utf8') } : { exists: false, text: '' };
    }
    let lock = null;
    let lockRaw = null;
    if (existsSync(lockPath(plan))) {
      // A lock that does not parse names no owner and no time: stale. lockRaw
      // keeps its text, so a claim renames exactly that text aside.
      lockRaw = readFileSync(lockPath(plan), 'utf8');
      lock = parseLock(lockRaw);
    }
    const badLock = lockRaw !== null && !lock;
    const transcriptMs = lock ? newestTranscriptWrite(lock.session) : null;
    const live = state.kind === 'READY' || state.kind === 'NEXT';
    const open = live ? openPulls() : null;
    const merged = live ? mergedPulls() : null;
    const result = decide({ stateText, brief, lock, badLock, transcriptMs, pulls: open?.list ?? null, merged: merged?.list ?? null, now: Date.now() });
    if (result.verdict === 'UNKNOWN') return { verdict: 'UNKNOWN', detail: open?.error ?? merged?.error ?? result.detail };
    return { ...result, lockRaw, stateMs: statSync(statePath).mtimeMs };
  } catch (err) {
    return { verdict: 'UNKNOWN', detail: err instanceof ReadFailure ? err.message : `read failed: ${String(err.message).split('\n')[0]}` };
  }
}

// A lock or a claim.sqlite that cannot be read is a failed reading, never a verdict.
process.on('uncaughtException', (err) => {
  console.error(`plan-tick: UNKNOWN ${String(err.message).split('\n')[0]}`);
  process.exit(2);
});

const action = actions[0];
if (action) {
  const plan = valueOf(action);
  if (!plan || plan.startsWith('--') || /[\\/]|^\.\.?$/.test(plan) || !existsSync(join(planDir(plan), 'state.md'))) {
    console.error(`plan-tick: no plan "${plan}" with a state.md under ${root}`);
    process.exit(2);
  }
  if (action === '--arm') {
    writeFileSync(armedPath(plan), `armed ${new Date().toISOString()}\n`, 'utf8');
    console.log(`${plan}: armed`);
  } else if (action === '--disarm') {
    if (existsSync(armedPath(plan))) unlinkSync(armedPath(plan));
    console.log(`${plan}: disarmed`);
  } else if (action === '--release' || action === '--heartbeat') {
    const beat = () => {
      const text = existsSync(lockPath(plan)) ? readFileSync(lockPath(plan), 'utf8') : null;
      const lock = parseLock(text);
      if (lock && (owner === null || lock.owner === owner)) {
        const lost = lostLane(lock, liveLocks(plan));
        if (lost) {
          unlinkSync(lockPath(plan));
          return { ok: false, lost: true, why: lost };
        }
      }
      return { ...beatLock(fs, lockPath(plan), owner, Date.now()), lock };
    };
    const r = action === '--release' ? releaseLock(fs, lockPath(plan), owner) : await oneAtATime(beat);
    if (!r.ok) {
      console.error(`${plan}: ${r.why}; ${r.lost ? 'its driver.lock is deleted' : 'nothing changed'}`);
      process.exit(1);
    }
    const legacy = owner === null ? ' (no --owner given: accepted for now, pass the id --claim printed)' : '';
    console.log(`${plan}: ${action === '--release' ? (r.why || 'driver.lock released') : 'heartbeat'}${legacy}`);
    if (r.lock) {
      const state = parseState(readFileSync(join(planDir(plan), 'state.md'), 'utf8'));
      const brief = join(planDir(plan), 'rows', `${state.nextId}.md`);
      const needs = state.kind === 'NEXT' && existsSync(brief) ? laneOf(readFileSync(brief, 'utf8')) : r.lock.lane;
      if (needs !== r.lock.lane) {
        console.log(`${plan}: row ${state.nextId} needs the ${laneName(needs)} and this lock holds the ${laneName(r.lock.lane)}: do not spawn it, release and read the plans again`);
      }
    }
  } else {
    if (!existsSync(armedPath(plan))) {
      console.log(`${plan}: not armed; not claimed`);
      process.exit(1);
    }
    const session = valueOf('--session') ?? process.env.CLAUDE_CODE_SESSION_ID ?? null;
    if (session !== null && !validId(session)) {
      console.error(`plan-tick: session "${session}" is not a session id`);
      process.exit(2);
    }
    // Read once for gh, whose answers are kept, so the exclusive part below is files only.
    for (const p of armedPlans()) tick(p);
    const id = randomBytes(8).toString('hex');
    const taken = await oneAtATime(() => {
      const held = liveLocks(plan);
      const all = armedPlans().map((p) => ({ plan: p, result: tick(p) }));
      const { result } = assignLanes(all, held).find((r) => r.plan === plan);
      if (!CLAIMABLE.includes(result.verdict)) return { result };
      const refused = sessionRefusal(result.lane, session, held);
      if (refused) return { result, why: refused };
      const r = claimLock(fs, lockPath(plan), { seen: result.lockRaw, text: lockText(Date.now(), id, session, result.lane), owner: id });
      return { result, why: r.ok ? null : r.why, ok: r.ok };
    });
    const { result } = taken;
    console.log(verdictLine(plan, result));
    if (result.verdict === 'UNKNOWN') process.exit(2);
    if (!taken.ok) {
      console.log(`${plan}: ${taken.why ? `${taken.why}; not claimed` : `not claimed (only ${CLAIMABLE.join(' or ')} is claimed)`}`);
      process.exit(1);
    }
    console.log(`${plan}: claimed the ${laneName(result.lane)} (owner ${id}${session ? `, session ${session}` : ', no session: liveness falls back to the heartbeat'})`);
    console.log(`${plan}: pass --owner ${id} to --heartbeat and --release`);
  }
  process.exit(0);
}

const armed = armedPlans();
if (!armed.length) console.error('plan-tick: no plan is armed');
// A count file as read, and whether another tick wrote it moments ago.
function readCount(path) {
  if (!existsSync(path)) return { text: null, again: false };
  return { text: readFileSync(path, 'utf8'), again: Date.now() - statSync(path).mtimeMs < COUNT_GAP_MS };
}
const counted = armed.map((plan) => {
  const path = unknownPath(plan);
  const { text, again } = readCount(path);
  const { count, result } = countUnknown(text, tick(plan), again);
  if (!count) { if (existsSync(path)) unlinkSync(path); } else if (!again) writeFileSync(path, `${count}\n`, 'utf8');
  return { plan, result };
});
let unknown = false;
for (const { plan, result: laned } of takeOrder(assignLanes(counted, liveLocks()).map((r) => ({ ...r, stateMs: r.result.stateMs })))) {
  const path = mergePath(plan);
  const { text: was, again } = readCount(path);
  const { text, result } = countMergeFirst(was, laned, again);
  if (!text) { if (existsSync(path)) unlinkSync(path); } else if (text !== was) writeFileSync(path, text, 'utf8');
  if (result.verdict === 'UNKNOWN') unknown = true;
  console.log(`${verdictLine(plan, result)}${CLAIMABLE.includes(result.verdict) ? ` [${laneName(result.lane)}]` : ''}`);
}
process.exit(unknown ? 2 : 0);
