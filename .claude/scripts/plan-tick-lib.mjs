// plan-tick-lib.mjs - the decisions behind plan-tick.mjs, with no file, clock
// or network access, so the smoke suite can drive them with text.
//
// One verdict per armed plan, read from five things: state.md's first line,
// the next row's brief, the plan's driver.lock, the open pull requests and the
// recently merged ones. The verdicts, in the order they are tried:
//
//   DONE                  state.md says so
//   BLOCKED <sentence>    state.md says so (only a driver writes BLOCKED:), or a
//                         worker's STOPPED row that a resume would not help:
//                         stopped a second time, or with no recommendation.
//                         A person reads it, nothing drives it
//   LIVE <why>            a driver is working: the lock's heartbeat is fresh, or
//                         the lock exists and its owner's transcript was
//                         written recently (with no transcript found, a longer
//                         fallback on the heartbeat), or the row's pull request
//                         has a required check pending
//   ADVANCE ...           the pull request the plan is waiting on has already
//                         merged: a driver died between the merge and the
//                         state.md write. `ADVANCE row <id> merged #<n> (next row
//                         <m>|next DONE)` for a NEXT row, from its brief's
//                         `Next row:`; `ADVANCE #<n> merged (READY; next ...)`
//                         for READY, from state.md's own NEXT line. The driver
//                         writes that state.md; it never merges or drives again
//   RESUME row <id> (<branch> <commit>, <cause>) as attempt <n>
//                         a worker stopped: state.md begins `STOPPED: <cause>`,
//                         names the row on a NEXT line and the commit on an
//                         optional `Resume: <branch> <commit>` line ("nothing
//                         pushed" without one). Attempts are counted from
//                         `From row <id>: attempt <n>` lines on the row's brief,
//                         never on state.md, which a worker replaces whole
//   MERGE-FIRST #<n>      READY names a pull request, or the next row's branch
//                         has an open pull request with every required check passing
//   DRIVE row <id>        the next row has a brief; a red check on its open pull
//                         request is still DRIVE, with the number and its head
//                         commit in the detail, so the worker resumes that commit
//   STOP <reason>         a missing brief, a merged row whose brief names no
//                         `Next row:`, a STOPPED naming no row, or a first line
//                         nothing here can parse
//
// LANES. Every claimable verdict belongs to one of two lanes, and a claim takes a
// place in it (assignLanes; Nate, 2026-12-23, in place of one driver at a time):
//
//   extraction   a DRIVE or RESUME of a row laneOf() recognises from its brief: it
//                ends at a pushed branch, with no pull request, no --remote apply
//                and no merge. Up to MAX_EXTRACTIONS at once, each on its own plan
//   shipping     everything else, one at a time across every plan: a shipping row
//                writes production before its merge, so a second one's drift check
//                would find rows whose files are not on main
//
// More verdicts are taken across ticks and plans, by the script, after the above:
//
//   WAIT <plan> holds the shipping lane
//                         another plan's lock, armed or not, or its pull request
//                         with a check pending, holds the lane this verdict needs
//   WAIT <n> extraction rows are live (<plans>)
//                         every extraction place is taken
//   WAIT <plan> merges first
//                         the shipping lane is free and another armed plan is
//                         MERGE-FIRST: its D1 is already in production, so a merge
//                         on this plan would fail its drift check on that plan's
//                         rows (2026-12-10). The first MERGE-FIRST by name goes
//                         first. An extraction row does not wait for it
//   STOP UNKNOWN on <n> consecutive ticks
//                         the same plan was UNKNOWN on UNKNOWN_TICKS ticks in a
//                         row, counted in its unknown.count (countUnknown)
//   STOP MERGE-FIRST #<n> on <m> consecutive ticks
//                         the same pull request was MERGE-FIRST on MERGE_TICKS
//                         ticks in a row, each tick's merge failing on GitHub's
//                         side, counted in merge.count (countMergeFirst)
//
// A reading that failed (gh, a file) is never a verdict: the script prints
// UNKNOWN for it and exits 2. A driver.lock that does not parse is not a failed
// reading: it names no owner and no time, so it is a stale lock, named in the
// detail, and a claim takes it over.

import { parseBrief, parseState } from './plan-board-lib.mjs';

export { parseBrief, parseState };

// The staleness window for the heartbeat and the owner's transcript. A dated
// starting value (2026-11-21, taken on the recommendation over 20 or 90
// minutes), to be re-measured against real runs. Until 2026-12-23 the newest
// write to ANY worktree counted too, so one lane's work would have kept another
// lane's dead lock alive; a worker's own writes are in its driver's transcripts.
export const STALE_MS = 30 * 60 * 1000;

// When no transcript is found for the lock's owner, the heartbeat alone keeps
// the lock live for this long (Nate, 2026-11-21: liveness from the owner's
// transcript writes, with a 90-minute fallback; not taken: widening the
// 30-minute window to 90 alone).
export const FALLBACK_MS = 90 * 60 * 1000;

// Only these verdicts can be claimed: a plan that is DONE, BLOCKED, STOP, LIVE
// or UNKNOWN has nothing for a new driver to do. ADVANCE is claimed because its
// driver writes state.md, and two drivers must not both write it.
export const CLAIMABLE = ['DRIVE', 'MERGE-FIRST', 'ADVANCE', 'RESUME'];

// A stopped row is resumed once. Its second stop, or a stop whose cause says
// no option can be recommended (pr-worker's breaking stop), is BLOCKED.
export const MAX_ATTEMPTS = 2;
const NO_RECOMMENDATION = /\bno (?:option can be recommended|recommendation)\b/i;

// The highest `From row <id>: attempt <n>` on the row's brief, or 0 for none.
export function attemptsOf(id, briefText) {
  if (!/^\d+[a-z]*$/.test(String(id ?? ''))) return 0;
  const line = new RegExp(`^\\s*From row ${id}:\\s*attempt\\s+(\\d+)\\b`, 'gim');
  let most = 0;
  for (const m of String(briefText ?? '').matchAll(line)) most = Math.max(most, Number(m[1]));
  return most;
}

// How many extraction rows run at once, beside the one shipping lane (Nate,
// 2026-12-23). The only place the number is written in code.
export const MAX_EXTRACTIONS = 4;

// The lane a row needs, read off its brief: 'extract' only when BOTH marks are
// there, the title's closing bracket ("(extract)", "(extraction)", "(extract,
// resumed)") and an `End:` line that opens no pull request and applies nothing
// --remote. Anything else, one mark alone included, is 'ship': an extraction row
// taken for a shipping one waits its turn, and the reverse would put two plans
// in production at once.
export function laneOf(briefText) {
  const lines = String(briefText ?? '').split(/\r?\n/);
  const title = (lines.find((l) => l.trim()) ?? '').trim();
  const end = lines.find((l) => /^End:/.test(l)) ?? '';
  return /\([^()]*\bextract(?:ion)?\b[^()]*\)$/i.test(title)
    && /\bopen no pull request\b/i.test(end) && /\bapply nothing --remote(?![\w-])/i.test(end) ? 'extract' : 'ship';
}

export const laneName = (lane) => (lane === 'extract' ? 'extraction lane' : 'shipping lane');

// main's ruleset 22209348 requires these three.
export const REQUIRED_CHECKS = ['smoke', 'menus', 'regression'];

const PASSING = new Set(['SUCCESS', 'NEUTRAL', 'SKIPPED']);

// The lock is JSON: {"time": ISO string, "owner": id, "session": id or null,
// "lane": "ship" or "extract"}. A lock with no lane is one written before
// 2026-12-23, whose driver ships, so anything but "extract" reads as "ship".
// `owner` is a random id the claim prints and every later call passes back as
// --owner; `session` is the claiming Claude session, whose transcript writes
// count as the owner being alive. Anything else is null, which the script
// hands decide() as `badLock`: a stale lock (it was UNKNOWN on every tick
// until 2026-11-21). (A pid used to stand where the owner is: it was the
// caller's shell, a new one per call, so it named no one.)
const ID = /^[A-Za-z0-9-]{1,80}$/;
export function parseLock(text) {
  try {
    const lock = JSON.parse(String(text ?? ''));
    const timeMs = Date.parse(lock?.time);
    if (!Number.isFinite(timeMs) || typeof lock.owner !== 'string' || !ID.test(lock.owner)) return null;
    const session = lock.session ?? null;
    if (session !== null && (typeof session !== 'string' || !ID.test(session))) return null;
    return { timeMs, owner: lock.owner, session, lane: lock.lane === 'extract' ? 'extract' : 'ship' };
  } catch {
    return null;
  }
}

export function lockText(timeMs, owner, session = null, lane = 'ship') {
  return `${JSON.stringify({ time: new Date(timeMs).toISOString(), owner, session, lane })}\n`;
}

// Is the lock's own driver alive? Read off the lock and its own session's
// transcripts and nothing else. transcriptMs is the newest write to the owner's
// JSONL or a subagent's under it, null when none was found. Returns
// { live, why }.
export function lockLive(lock, transcriptMs, now) {
  const age = now - lock.timeMs;
  const beat = `driver.lock heartbeat ${ago(age)} old`;
  if (age < STALE_MS) return { live: true, why: `${beat} (owner ${lock.owner})` };
  if (transcriptMs !== null && now - transcriptMs < STALE_MS) {
    return { live: true, why: `${beat}, but the owner's transcript was written ${ago(now - transcriptMs)} ago` };
  }
  if (transcriptMs === null && age < FALLBACK_MS) {
    return { live: true, why: `${beat}, no transcript found for the owner, inside the ${ago(FALLBACK_MS)} fallback` };
  }
  return { live: false, why: `${beat} (owner ${lock.owner})` };
}

export const validId = (id) => typeof id === 'string' && ID.test(id);

// The lock-file operations, handed the fs module (or a stand-in) so this file
// still opens nothing itself and the smoke suite can drive them on a temp dir.
// Each returns { ok, why }.
const errCode = (fn) => { try { fn(); return null; } catch (err) { return err.code ?? 'ERROR'; } };

// Claim. `seen` is the lock text the verdict was taken on, null when there was
// no lock. With none, the write is exclusive. Over a stale lock, the lock is
// first renamed aside under a name of this claim's own: only one rename of a
// file can succeed, so a racing claim exits not claimed. If what was renamed is
// not what the verdict read, another claim got there first: it is put back and
// this claim stands down.
export function claimLock(fs, path, { seen, text, owner }) {
  const lost = { ok: false, why: 'another claim wrote driver.lock first' };
  if (seen !== null) {
    const aside = `${path}.${owner}.stale`;
    const code = errCode(() => fs.renameSync(path, aside));
    if (code === 'ENOENT') return lost;
    if (code) throw new Error(`renaming the stale driver.lock failed: ${code}`);
    const taken = fs.readFileSync(aside, 'utf8');
    if (taken !== seen) {
      errCode(() => fs.writeFileSync(path, taken, { encoding: 'utf8', flag: 'wx' }));
      fs.unlinkSync(aside);
      return lost;
    }
    fs.unlinkSync(aside);
  }
  const code = errCode(() => fs.writeFileSync(path, text, { encoding: 'utf8', flag: 'wx' }));
  if (code === 'EEXIST') return lost;
  if (code) throw new Error(`writing driver.lock failed: ${code}`);
  return { ok: true, why: '' };
}

// Read the lock and check the caller holds it. A null `owner` (no --owner
// given) is refused like another driver's id. A lock that does not parse is
// held by no one: only the next --claim clears it, reading it as stale.
function held(fs, path, owner) {
  let text;
  const code = errCode(() => { text = fs.readFileSync(path, 'utf8'); });
  if (code === 'ENOENT') return { lock: null, why: 'no driver.lock' };
  if (code) throw new Error(`reading driver.lock failed: ${code}`);
  const lock = parseLock(text);
  if (!lock) return { lock: null, why: 'driver.lock does not parse' };
  if (owner === null) return { lock: null, why: `no --owner given, and driver.lock is held by owner ${lock.owner}` };
  if (lock.owner !== owner) return { lock: null, why: `driver.lock is held by owner ${lock.owner}, not ${owner}` };
  return { lock, why: '' };
}

export function beatLock(fs, path, owner, nowMs) {
  const { lock, why } = held(fs, path, owner);
  if (!lock) return { ok: false, why };
  fs.writeFileSync(path, lockText(nowMs, lock.owner, lock.session, lock.lane), 'utf8');
  return { ok: true, why: '' };
}

// Releasing a lock that is already gone succeeds: the plan is free either way.
export function releaseLock(fs, path, owner) {
  const { lock, why } = held(fs, path, owner);
  if (!lock && why === 'no driver.lock') return { ok: true, why: 'no driver.lock to release' };
  if (!lock) return { ok: false, why };
  fs.unlinkSync(path);
  return { ok: true, why: '' };
}

// READY: #2317 is open and green.  /  READY: https://github.com/o/r/pull/9 (row 4)
export function readyNumber(first) {
  const m = /^READY:\s*(?:#(\d+)\b|\S*\/pull\/(\d+)\b)/.exec(String(first ?? ''));
  return m ? Number(m[1] ?? m[2]) : null;
}

// statusCheckRollup holds CheckRuns (name, status, conclusion) and
// StatusContexts (context, state). The newest entry per required name counts;
// a required name with no entry yet is pending, since CI has not listed it.
export function requiredChecks(rollup) {
  const newest = new Map();
  (rollup ?? []).forEach((entry, index) => {
    const name = entry?.name ?? entry?.context;
    if (!REQUIRED_CHECKS.includes(name)) return;
    const at = Date.parse(entry.startedAt ?? entry.createdAt ?? '') || 0;
    const held = newest.get(name);
    if (!held || at > held.at || (at === held.at && index > held.index)) newest.set(name, { entry, at, index });
  });
  const pending = [], failing = [], passing = [];
  for (const name of REQUIRED_CHECKS) {
    const entry = newest.get(name)?.entry;
    let outcome;
    if (!entry) outcome = 'pending';
    else if (entry.__typename === 'StatusContext' || ('state' in entry && !('status' in entry))) {
      outcome = entry.state === 'SUCCESS' ? 'pass' : (entry.state === 'PENDING' || entry.state === 'EXPECTED') ? 'pending' : 'fail';
    } else if (entry.status !== 'COMPLETED') outcome = 'pending';
    else outcome = PASSING.has(entry.conclusion) ? 'pass' : 'fail';
    ({ pass: passing, pending, fail: failing })[outcome].push(name);
  }
  return { passing, pending, failing, green: passing.length === REQUIRED_CHECKS.length };
}

const ago = (ms) => `${Math.max(0, Math.floor(ms / 60000))}m`;

// input:
//   stateText     state.md as read
//   brief         { exists, text } for the row state.md names next (NEXT, or the
//                 stopped row under STOPPED), or null when it names none
//   lock          null (no driver.lock, or one that does not parse) or parseLock's answer
//   badLock       true when a driver.lock exists and does not parse: stale, named
//   transcriptMs  the newest write to the lock owner's session transcript (its
//                 JSONL or a subagent's under it), in ms, or null when none was
//                 found, which falls back to FALLBACK_MS on the heartbeat
//   pulls         the open pull requests from gh, or null when gh was not needed
//   merged        the recently merged pull requests from gh (number,
//                 headRefName, mergedAt), or null when not read
//   now           ms
// Returns { verdict, detail, state, lane }, lane being the one the verdict needs
// or, for LIVE, holds. UNKNOWN only when the answer turned on
// pull requests, open or merged, that were not given; a fresh lock answers
// LIVE without them.
export function decide({ stateText, brief = null, lock = null, badLock = false, transcriptMs = null, pulls = null, merged = null, now }) {
  const state = parseState(stateText);
  const first = state.first;
  const out = (verdict, detail = '', lane = 'ship') => ({ verdict, detail, state, lane });

  if (state.kind === 'DONE') return out('DONE');
  if (state.kind === 'BLOCKED') return out('BLOCKED', first.replace(/^BLOCKED:\s*/, ''));

  // The lock answers LIVE on its own, with no pull request read. A driver
  // waiting on a long foreground worker beats no heartbeat and may move no
  // worktree index, but its session's transcript (the worker's included) is
  // still being written.
  if (lock) {
    const { live, why } = lockLive(lock, transcriptMs, now);
    if (live) return out('LIVE', why, lock.lane);
  }

  // A worker's stop. Resumed once from the commit it pushed; a second stop, or
  // one with nothing a driver could take, waits for a person.
  // A lock that got this far is stale; one that does not parse is stale too.
  const staleLock = lock ? `; driver.lock is stale (${ago(now - lock.timeMs)}, owner ${lock.owner})`
    : badLock ? '; driver.lock does not parse, so it is treated as stale' : '';

  if (state.kind === 'STOPPED') {
    const id = state.nextId;
    const lockNote = staleLock;
    if (id === null) return out('STOP', `state.md says STOPPED but names no row to resume: no NEXT: row <id> line under "${first}"`);
    if (!brief?.exists) return out('STOP', `state.md names row ${id} stopped, and rows/${id}.md does not exist`);
    const cause = state.cause || '(no cause given)';
    if (!state.cause || NO_RECOMMENDATION.test(state.cause)) {
      return out('BLOCKED', `row ${id} stopped with no recommendation a driver could take: ${cause}`);
    }
    const attempts = attemptsOf(id, brief.text);
    if (attempts >= MAX_ATTEMPTS) {
      return out('BLOCKED', `row ${id} stopped again after attempt ${attempts} (rows/${id}.md): ${cause}`);
    }
    const from = state.resume ? `${state.resume.branch} ${state.resume.commit}` : 'nothing pushed';
    return out('RESUME', `row ${id} (${from}, ${cause}) as attempt ${Math.max(attempts, 1) + 1}${lockNote}`, laneOf(brief.text));
  }

  // The pull request the plan is waiting on: READY's, or the next row's branch's.
  const briefInfo = brief?.exists ? parseBrief(state.nextId, brief.text) : null;
  const wantedNumber = state.kind === 'READY' ? readyNumber(first) : null;
  const wantedBranch = state.kind === 'NEXT' ? briefInfo?.branch ?? null : null;
  const needsPulls = wantedNumber !== null || wantedBranch !== null;
  if (needsPulls && pulls === null) return out('UNKNOWN', 'pull requests not read');
  if (needsPulls && merged === null) return out('UNKNOWN', 'merged pull requests not read');
  const wanted = (p) => (wantedNumber !== null ? p.number === wantedNumber : p.headRefName === wantedBranch);
  const pr = !needsPulls ? null : (pulls.find(wanted) ?? null);
  const checks = pr ? requiredChecks(pr.statusCheckRollup) : null;

  // Merged already: the driver that merged it died before writing state.md.
  // The newest merge on the branch counts. Never a second merge, never a re-drive.
  const done = !needsPulls ? null
    : (merged.filter(wanted).sort((a, b) => (Date.parse(b.mergedAt ?? '') || 0) - (Date.parse(a.mergedAt ?? '') || 0))[0] ?? null);
  if (done && state.kind === 'READY') {
    const then = state.nextId !== null ? `next row ${state.nextId}` : 'next DONE';
    return out('ADVANCE', `#${done.number} merged (READY; ${then})${staleLock}`);
  }
  if (done && state.kind === 'NEXT' && brief?.exists) {
    if (briefInfo.nextRow === null) {
      return out('STOP', `row ${state.nextId} merged #${done.number}, and rows/${state.nextId}.md names no Next row: to advance to`);
    }
    const then = briefInfo.nextRow === 'DONE' ? 'next DONE' : `next row ${briefInfo.nextRow}`;
    return out('ADVANCE', `row ${state.nextId} merged #${done.number} (${then})${staleLock}`);
  }

  if (checks?.pending.length) return out('LIVE', `#${pr.number} has ${checks.pending.join(', ')} pending`);

  if (state.kind === 'READY') {
    if (wantedNumber === null) {
      return out('STOP', `state.md says READY but names no pull request: "${first}"; nothing else on disk names one`);
    }
    return out('MERGE-FIRST', `#${wantedNumber}${pr ? '' : ' (not among the open pull requests)'}${staleLock}`);
  }

  if (state.kind === 'NEXT') {
    if (!brief?.exists) {
      return out('STOP', `state.md names row ${state.nextId} next, and rows/${state.nextId}.md does not exist`);
    }
    if (checks?.green) return out('MERGE-FIRST', `#${pr.number} (row ${state.nextId}, ${pr.headRefName}, every required check passing)${staleLock}`);
    let detail = briefInfo.branch ? `branch ${briefInfo.branch}` : 'its brief names no branch';
    if (pr) detail += `, #${pr.number} open with ${checks.failing.join(', ')} failing, resume ${pr.headRefOid ?? 'head commit not read'}`;
    // An open pull request is a shipping row's, whatever the brief says.
    return out('DRIVE', `row ${state.nextId} (${detail}${staleLock})`, pr ? 'ship' : laneOf(brief.text));
  }

  return out('STOP', `state.md begins "${first || '(nothing)'}", which is none of DONE, BLOCKED:, STOPPED:, READY: or NEXT: row <id>; plan-board reads it as UNKNOWN too`);
}

// The lanes across plans. Each plan's verdict is decided alone; this holds back
// the ones whose lane has no place left, as WAIT, which cannot be claimed.
//
// results: [{ plan, result }], result as decide() returns it; same shape back.
// held: [{ plan, lane }], every live driver.lock under the plans directory, an
// unarmed plan's included: disarming a plan does not stop its driver. A LIVE
// result with no lock is a pull request with a check pending, a shipping row's.
//
// With the shipping lane free, a MERGE-FIRST goes before every other shipping
// verdict. Its pull request's D1 is in production and its files are not on
// main, so any other plan's merge would fail its drift check on those rows and
// write BLOCKED: on 2026-12-10 one failed merge stopped two other plans that
// way. The first MERGE-FIRST by plan name is the one that goes, so a --claim
// reads the same order as a bare tick.
export function assignLanes(results, held = []) {
  const holders = { ship: new Set(), extract: new Set() };
  for (const h of held) holders[h.lane === 'extract' ? 'extract' : 'ship'].add(h.plan);
  for (const { plan, result } of results) {
    if (result.verdict === 'LIVE') holders[result.lane === 'extract' ? 'extract' : 'ship'].add(plan);
  }
  const merging = results.filter((r) => r.result.verdict === 'MERGE-FIRST').map((r) => r.plan).sort()[0];
  return results.map(({ plan, result }) => {
    if (!CLAIMABLE.includes(result.verdict)) return { plan, result };
    const wait = (why) => ({ plan, result: { ...result, verdict: 'WAIT',
      detail: `${why} (held back: ${result.verdict}${result.detail ? ` ${result.detail}` : ''})` } });
    const lane = result.lane === 'extract' ? 'extract' : 'ship';
    const others = [...holders[lane]].filter((p) => p !== plan).sort();
    if (lane === 'extract') {
      return others.length >= MAX_EXTRACTIONS ? wait(`${others.length} extraction rows are live (${others.join(', ')})`) : { plan, result };
    }
    if (others.length) return wait(`${others[0]} holds the shipping lane`);
    if (merging !== undefined && merging !== plan) return wait(`${merging} merges first`);
    return { plan, result };
  });
}

// The order a tick prints plans in, which is the order a driver takes them:
// shipping before extraction, what production is already ahead of before what it
// is not, then the plan whose state.md has stood longest, so a plan that has
// just moved goes behind every finished draft that is waiting. What cannot be
// claimed follows, by name. rows: [{ plan, result, stateMs }].
const URGENCY = ['MERGE-FIRST', 'ADVANCE', 'RESUME', 'DRIVE'];
export function takeOrder(rows) {
  const key = ({ result, stateMs }) => (CLAIMABLE.includes(result.verdict)
    ? [result.lane === 'extract' ? 1 : 0, URGENCY.indexOf(result.verdict), stateMs ?? 0] : [2, 0, 0]);
  return [...rows].sort((a, b) => {
    const ka = key(a), kb = key(b);
    return ka[0] - kb[0] || ka[1] - kb[1] || ka[2] - kb[2] || a.plan.localeCompare(b.plan);
  });
}

// One session drives one lane: a shipping row alone, or several extraction rows
// together. It would otherwise ship while its extraction workers' locks lean on
// the same transcript. Returns why this session may not claim, or null.
// held: [{ plan, lane, session }], the live locks of other plans.
export function sessionRefusal(lane, session, held) {
  if (session === null) return null;
  const clash = held.find((h) => h.session === session && (h.lane !== 'extract' || lane !== 'extract'));
  return clash ? `this session still holds ${clash.plan} (${laneName(clash.lane)}); release it first` : null;
}

// Has this lock's place gone to someone else? A driver silent past the window is
// taken for dead and its place claimed. When it wakes, its transcript is written
// again, so its old lock reads as live: what settles it is who beat last. Counts
// the locks in the same lane written after this one; a lane never holds more
// than its places otherwise. held: [{ plan, lane, timeMs }], the live locks of
// other plans. Returns why the lock is lost, or null.
export function lostLane(lock, held) {
  const others = held.filter((h) => h.lane === lock.lane && h.timeMs > lock.timeMs).map((h) => h.plan);
  if (others.length < (lock.lane === 'extract' ? MAX_EXTRACTIONS : 1)) return null;
  return `the ${laneName(lock.lane)} was taken by ${others.join(', ')} while this driver was silent`;
}

// Several drivers read the plans in one 15-minute tick, so a repeat is counted
// at most once in this long: a count is of ticks, not of readings.
export const COUNT_GAP_MS = 10 * 60 * 1000;

// An UNKNOWN that repeats becomes a STOP, so the driver writes a BLOCKED line
// instead of ticking on it forever with nothing written anywhere. Counted per
// plan in an `unknown.count` file beside `armed`; any verdict clears it. Eight
// ticks since 2026-12-03, when the tick went from 30 minutes to 15, so a failed
// reading still has about two hours (Nate; not taken: keeping four).
export const UNKNOWN_TICKS = 8;

// countText: the plan's unknown.count as read, or null. Returns the count to
// write (0: delete the file) and the result to print. `again` says the count was
// written under COUNT_GAP_MS ago, so this reading adds nothing to it.
export function countUnknown(countText, result, again = false) {
  if (result.verdict !== 'UNKNOWN') return { count: 0, result };
  const prev = /^\s*(\d+)\s*$/.exec(String(countText ?? ''));
  const count = prev && again ? Number(prev[1]) : (prev ? Number(prev[1]) : 0) + 1;
  if (count < UNKNOWN_TICKS) return { count, result };
  return { count, result: { ...result, verdict: 'STOP', detail: `UNKNOWN on ${count} consecutive ticks, the last: ${result.detail}` } };
}

// The printed line: `<plan>: <VERDICT> <detail>`.
export function verdictLine(plan, result) {
  return `${plan}: ${result.verdict}${result.detail ? ` ${result.detail}` : ''}`;
}

// A MERGE-FIRST that repeats on the same pull request becomes a STOP. A merge
// GitHub fails on every attempt (pr-merge.mjs exit 3) leaves the row READY, and
// the next tick reads MERGE-FIRST and tries again: that is the retry across
// ticks. Counted per plan in a `merge.count` file beside `armed`, holding
// `#<pr> <count>`; another pull request starts again at one, and any other
// verdict clears it. Eight ticks, as for UNKNOWN: about two hours of GitHub
// failing before a person is asked (2026-12-11, a starting value). Counted on
// the verdict after assignLanes, so a MERGE-FIRST held back by another plan is not
// counted. `again` as for countUnknown.
export const MERGE_TICKS = 8;

// countText: the plan's merge.count as read, or null. Returns the text to
// write (null: delete the file) and the result to print.
export function countMergeFirst(countText, result, again = false) {
  const pr = result.verdict === 'MERGE-FIRST' ? /^#(\d+)\b/.exec(result.detail ?? '')?.[1] ?? null : null;
  if (pr === null) return { text: null, result };
  const prev = /^#(\d+)\s+(\d+)\s*$/.exec(String(countText ?? '').trim());
  const count = prev && prev[1] === pr ? Number(prev[2]) + (again ? 0 : 1) : 1;
  const text = `#${pr} ${count}\n`;
  if (count < MERGE_TICKS) return { text, result };
  return { text, result: { ...result, verdict: 'STOP', detail: `MERGE-FIRST #${pr} on ${count} consecutive ticks, the merge failing on GitHub's side each time: ${result.detail}` } };
}
