// reader.mjs - reads the plan driver's and Claude Code's own files for the
// Code rain display. It opens files for reading and does nothing else: no
// write, no lock, no `gh`, no plan-tick (a bare plan-tick writes count files).
//
// Transcripts are large (gigabytes in all), so each one is read once from the
// start and after that only from the byte it had reached.

import { promises as fsp } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { buildFeed, foldLine, newTally } from './feed-lib.mjs';

const CHUNK = 1 << 20;
const BRIEFS_MS = 60 * 1000;
const FORGET_MS = 6 * 60 * 60 * 1000;
const gone = (err) => err.code === 'ENOENT' || err.code === 'ENOTDIR';

export function defaultPaths(home = homedir(), env = process.env) {
  const claude = join(home, '.claude');
  return {
    plans: join(claude, 'projects', 'C--Users-natha-Projects-nates-apps', 'memory', 'plans'),
    sessions: join(claude, 'sessions'),
    projects: join(claude, 'projects'),
    // The desktop app keeps its schedule beside its session records, under a
    // folder named for the install, the account and the organisation.
    schedules: [env.LOCALAPPDATA && join(env.LOCALAPPDATA, 'Claude-Data'), env.APPDATA && join(env.APPDATA, 'Claude')].filter(Boolean),
  };
}

// EPERM means the process exists and is not ours to signal. Signal 0 sends nothing.
export function pidAlive(pid) {
  try { process.kill(pid, 0); return true; } catch (err) { return err.code === 'EPERM'; }
}

export function makeReader({ paths = defaultPaths(), alive = pidAlive, clock = Date.now } = {}) {
  const texts = new Map(); // path -> { mtimeMs, size, text }, small files only
  const tails = new Map(); // transcript path -> { offset, rest, tally, birthMs, usedMs }
  const rows = new Map(); // plan folder -> { stateMs, readMs, briefs }
  const homes = new Map(); // session id -> its transcript folder
  let schedule = { path: null, lookedMs: -Infinity };

  const list = async (dir) => { try { return await fsp.readdir(dir, { withFileTypes: true }); } catch (err) { if (gone(err)) return []; throw err; } };
  const stat = async (path) => { try { return await fsp.stat(path); } catch (err) { if (gone(err)) return null; throw err; } };

  // A small file, read again only when it changed. null when it is not there.
  async function text(path) {
    const s = await stat(path);
    if (!s) { texts.delete(path); return null; }
    const held = texts.get(path);
    if (held && held.mtimeMs === s.mtimeMs && held.size === s.size) return held;
    const next = { mtimeMs: s.mtimeMs, size: s.size, text: await fsp.readFile(path, 'utf8') };
    texts.set(path, next);
    return next;
  }

  async function transcript(path) {
    const s = await stat(path);
    if (!s) return null;
    let t = tails.get(path);
    if (!t || s.size < t.offset) {
      t = { offset: 0, rest: Buffer.alloc(0), tally: newTally(), birthMs: s.birthtimeMs || s.mtimeMs };
      tails.set(path, t);
    }
    t.usedMs = clock();
    if (s.size > t.offset) {
      const handle = await fsp.open(path, 'r');
      try {
        const buffer = Buffer.allocUnsafe(Math.min(CHUNK, s.size - t.offset));
        while (t.offset < s.size) {
          const { bytesRead } = await handle.read(buffer, 0, Math.min(buffer.length, s.size - t.offset), t.offset);
          if (!bytesRead) break;
          t.offset += bytesRead;
          // Cut on the newline byte, so a character split across two reads stays whole.
          const data = Buffer.concat([t.rest, buffer.subarray(0, bytesRead)]);
          const end = data.lastIndexOf(10);
          if (end !== -1) for (const line of data.toString('utf8', 0, end).split('\n')) foldLine(t.tally, line);
          t.rest = Buffer.from(data.subarray(end + 1));
        }
      } finally { await handle.close(); }
    }
    return { tally: t.tally, birthMs: t.birthMs, writtenMs: s.mtimeMs };
  }

  // <projects>/<cwd with every other character a dash>/<session id>.jsonl, or
  // wherever it is if the session changed folder.
  async function homeOf(id, cwd) {
    if (homes.has(id)) return homes.get(id);
    const guess = join(paths.projects, String(cwd ?? '').replace(/[^A-Za-z0-9]/g, '-'));
    let found = await stat(join(guess, `${id}.jsonl`)) ? guess : null;
    if (!found) {
      for (const d of await list(paths.projects)) {
        if (d.isDirectory() && await stat(join(paths.projects, d.name, `${id}.jsonl`))) { found = join(paths.projects, d.name); break; }
      }
    }
    if (found) homes.set(id, found);
    return found;
  }

  async function readSession(path) {
    const raw = JSON.parse((await text(path)).text);
    if (typeof raw.sessionId !== 'string' || !/^[A-Za-z0-9-]{1,80}$/.test(raw.sessionId)) return null;
    const out = { id: raw.sessionId, name: raw.name ?? null, status: raw.status ?? null, alive: Number.isInteger(raw.pid) && alive(raw.pid),
      startedMs: raw.startedAt ?? null, statusMs: raw.statusUpdatedAt ?? null, tally: newTally(), writtenMs: null, agents: [] };
    if (!out.alive) return out;
    const home = await homeOf(raw.sessionId, raw.cwd);
    if (!home) return out;
    const own = await transcript(join(home, `${raw.sessionId}.jsonl`));
    if (own) { out.tally = own.tally; out.writtenMs = own.writtenMs; }
    const dir = join(home, raw.sessionId, 'subagents');
    for (const f of await list(dir)) {
      const id = /^(agent-[A-Za-z0-9_-]+)\.meta\.json$/.exec(f.name)?.[1];
      if (!id) continue;
      let meta = null;
      try { meta = JSON.parse((await text(join(dir, f.name)))?.text ?? 'null'); } catch { /* half-written: read again next time */ }
      if (meta?.finished === true) { tails.delete(join(dir, `${id}.jsonl`)); continue; }
      const t = await transcript(join(dir, `${id}.jsonl`));
      if (t) out.agents.push({ id, meta, tally: t.tally, startedMs: t.birthMs, writtenMs: t.writtenMs });
    }
    return out;
  }

  async function readPlan(folder, writtenBy) {
    const dir = join(paths.plans, folder);
    const state = await text(join(dir, 'state.md'));
    if (!state) throw new Error('no state.md');
    // Hundreds of briefs, which change about once an hour: looked at when
    // state.md moves, and otherwise every BRIEFS_MS.
    let held = rows.get(folder);
    if (!held || held.stateMs !== state.mtimeMs || clock() - held.readMs > BRIEFS_MS) {
      const briefs = [];
      for (const f of await list(join(dir, 'rows'))) {
        if (!f.name.endsWith('.md')) continue;
        const b = await text(join(dir, 'rows', f.name));
        if (b) briefs.push({ id: f.name.slice(0, -3), text: b.text });
      }
      held = { stateMs: state.mtimeMs, readMs: clock(), briefs };
      rows.set(folder, held);
    }
    const { briefs } = held;
    const lock = await text(join(dir, 'driver.lock'));
    let session = null;
    try { session = JSON.parse(lock?.text ?? 'null')?.session ?? null; } catch { /* plan-tick calls it stale too */ }
    return { folder, stateText: state.text, movedMs: state.mtimeMs, briefs, lockText: lock?.text ?? null, transcriptMs: session ? writtenBy(session) : null };
  }

  // Looked for once an hour: the folder names change only with the install.
  async function readTask(now) {
    if (now - schedule.lookedMs > 60 * 60 * 1000 || (schedule.path && !await stat(schedule.path))) {
      schedule = { path: null, lookedMs: now };
      let newest = -1;
      for (const base of paths.schedules) {
        const roots = [base, ...(await list(base)).filter((d) => d.isDirectory()).map((d) => join(base, d.name))];
        for (const root of roots) {
          for (const account of await list(join(root, 'claude-code-sessions'))) {
            for (const org of await list(join(root, 'claude-code-sessions', account.name))) {
              const path = join(root, 'claude-code-sessions', account.name, org.name, 'scheduled-tasks.json');
              const s = await stat(path);
              if (s && s.mtimeMs > newest) { newest = s.mtimeMs; schedule.path = path; }
            }
          }
        }
      }
    }
    if (!schedule.path) return null;
    const held = await text(schedule.path);
    return (JSON.parse(held?.text ?? '{}').scheduledTasks ?? []).find((t) => t.id === 'plan-driver') ?? null;
  }

  // One reading. A part that cannot be read is named in `problems`, so the page
  // never shows "nothing is running" for "could not look".
  return async function read() {
    const now = clock();
    const problems = [];
    const sessions = [];
    try {
      const files = (await fsp.readdir(paths.sessions)).filter((f) => f.endsWith('.json'));
      const held = await Promise.all(files.map(async (f) => {
        try { return await readSession(join(paths.sessions, f)); } catch (err) {
          // Gone or half-written between the listing and the read: the next poll has it.
          if (!gone(err) && !(err instanceof SyntaxError) && !(err instanceof TypeError)) problems.push('A session could not be read');
          return null;
        }
      }));
      sessions.push(...held.filter(Boolean));
    } catch { problems.push('The session list could not be read'); }

    const newest = new Map(sessions.map((s) => [s.id, Math.max(s.writtenMs ?? 0, ...s.agents.map((a) => a.writtenMs))]));
    const plans = [];
    try {
      const folders = (await fsp.readdir(paths.plans, { withFileTypes: true })).filter((d) => d.isDirectory() && d.name !== 'archive').map((d) => d.name).sort();
      for (const folder of folders) {
        try {
          if (!await stat(join(paths.plans, folder, 'armed'))) continue;
          plans.push(await readPlan(folder, (id) => newest.get(id) || null));
        } catch { problems.push(`Plan ${folder} could not be read`); }
      }
    } catch { problems.push('The plans folder could not be read'); }

    let task = null;
    try { task = await readTask(now); } catch { /* shown as an unknown schedule */ }
    for (const [path, t] of tails) if (now - t.usedMs > FORGET_MS) tails.delete(path);
    return buildFeed({ now, plans, sessions, task, problems });
  };
}
