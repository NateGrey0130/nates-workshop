// feed-lib.mjs - what the Code rain display says, decided from text alone.
// No file, clock or network access here, so the smoke suite drives it with
// invented text. reader.mjs reads the disk and hands it over.
//
// The rule behind every function: the screen is glanced at and believed, so a
// thing this cannot tell is shown as unknown (no stage, "Run a command",
// needs you) and never as the comfortable answer.

import { parseBrief, parseState, deriveRows } from '../plan-board-lib.mjs';
import { decide, parseLock } from '../plan-tick-lib.mjs';

export const PHASES = ['Brief', 'Build', 'Test', 'Pull request', 'Checks', 'Database', 'Merge'];
const [BRIEF, BUILD, TEST, PULL, CHECKS, DATABASE, MERGE] = PHASES.keys();

// An unfinished agent that has written nothing for this long is dropped. A
// regression run is silent for minutes, so the page says "quiet for N min"
// well before this.
export const SILENT_MS = 45 * 60 * 1000;

export function clip(text, max) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.(]+$/, '')}…`;
}

// ---------------------------------------------------------------- the steps

// What a shell command would run, as a list of simple commands: heredoc bodies
// and quoted text are removed first, so a commit message that mentions
// `gh pr merge` is not read as a merge.
export function commandParts(command) {
  let s = String(command ?? '').replace(/\r/g, '');
  s = s.replace(/<<-?\s*(['"]?)([A-Za-z_]\w*)\1([^\n]*)\n[\s\S]*?(?:\n\s*\2(?=\n|$)|$)/g, ' HEREDOC $3\n');
  s = s.replace(/\\\n/g, ' ');
  s = s.replace(/"(?:\\.|[^"\\])*"|'[^']*'/g, (q) => (/^.[\w@~:./\\*-]+.$/.test(q) ? q.slice(1, -1) : 'QUOTED'));
  return s.split(/\n|;|&&|\|\|?|&(?!\d)|\$\(|[()`]/)
    .map((p) => {
      let t = p.trim();
      for (let was = null; was !== t;) {
        was = t;
        t = t.replace(/^(?:if|then|do|else|while|until|!|time|nohup|\{)\s+/, '')
          .replace(/^[A-Za-z_]\w*=\S*\s*/, '')
          .replace(/^timeout\s+(?:-\S+\s+)*\S+\s+/, '');
      }
      return t;
    })
    .filter(Boolean);
}

const SUITE = { 'character-creator': 'character creator', 'marvel-heroes': 'Marvel', 'filament-forge': 'FilamentForge', 'media-vault': 'MediaVault' };

// First match wins, over every part of the command, so the telling half of a
// chain ("smoke, then tail the log") names the step. [pattern, label, stage].
const RULES = [
  [/^gh pr merge\b|^node \S*pr-merge\.mjs/, 'Merge the pull request', MERGE],
  [/^node \S*d1-apply\.mjs(?=.*--check)(?=.*--remote)/, 'Check what the live database has', null],
  [/^node \S*d1-apply\.mjs(?=.*--remote)/, 'Apply to the live database', DATABASE],
  [/^node \S*pr-d1-applied\.mjs/, 'Check the apply landed in the live database', DATABASE],
  [/^gh pr create\b/, 'Open the pull request', PULL],
  [/^gh pr (?:checks|view)\b|^gh run\b/, 'Read the pull request checks', CHECKS],
  [/^gh pr (?:edit|ready|comment)\b/, 'Update the pull request', PULL],
  [/^git push\b/, 'Push the branch', PULL],
  [/^node \S*\/regression\.mjs/, 'Run the regression suite', TEST],
  [/^node \S*apps\/([a-z-]+)\/test\/smoke\.mjs/, (m) => `Run the ${SUITE[m[1]] ?? m[1]} smoke suite`, TEST],
  [/^node \S*(?:ui-shots|play-flow)\.mjs/, 'Check the pages in a browser', TEST],
  [/^node \S*menu-check\.mjs/, 'Run the menu check', TEST],
  [/^node \S*d1-apply\.mjs(?=.*(?:--check|db\/migrations))/, 'Bring the local database up to date', null],
  [/^node \S*d1-apply\.mjs/, 'Apply the data script to the local database', BUILD],
  [/^git commit\b/, 'Commit the work', BUILD],
  [/^node \S*plan-tick\.mjs(?=.*--claim)/, 'Claim the plan', null],
  [/^node \S*plan-tick\.mjs(?=.*--heartbeat)/, 'Refresh the driver lock', null],
  [/^node \S*plan-tick\.mjs(?=.*--release)/, 'Release the plan', null],
  [/^node \S*plan-tick\.mjs/, 'Read where every plan stands', null],
  [/^node \S*plan-board\.mjs/, 'Read the plan board', null],
  [/^node \S*pr-landed\.mjs/, 'Check the pull request landed', MERGE],
  [/^node \S*q\.mjs(?=.*--remote)/, 'Look something up in the live database', null],
  [/^node \S*q\.mjs/, 'Look something up in the local database', null],
  [/^node \S*groups\.mjs/, 'Check which group the change is in', null],
  [/^npx wrangler pages dev\b/, 'Start a local copy of the site', null],
  [/^npx wrangler\b/, 'Run wrangler', null],
  [/^git merge\b/, 'Merge the latest main into the branch', null],
  [/^git (?:checkout|switch) -[bB]/, 'Start the branch', null],
  [/^git (?:add|mv|rm)\b/, 'Stage the changes', BUILD],
  [/^git (?:fetch|pull|ls-remote)\b/, 'Fetch the latest from GitHub', null],
  [/^git worktree\b/, 'Tidy the worktrees', null],
  [/^git (?:diff|status)\b/, 'Look over the changes', null],
  [/^git\b/, 'Look through the history', null],
  [/^gh pr list\b/, 'Look at the pull requests', null],
  [/^gh\b/, 'Ask GitHub', null],
  [/^(?:node|python|python3|py)(?: -\S+)* \S*?([a-z][a-z0-9_-]{2,38})\.(?:mjs|cjs|js|py)(?:\s|$)/, (m) => `Run ${m[1].replace(/[-_]+/g, ' ')}`, null],
  [/^(?:node|python|python3|py)\b/, 'Run a short script', null],
  [/^(?:grep|rg|find|sed|cat|head|tail|awk|ls|wc)\b.*\.cache\/books\//, 'Read the book pages', null],
  [/^(?:grep|rg|find)\b/, 'Search the files', null],
  [/^(?:cat|tee)\b.*HEREDOC/, 'Write a file', null],
  [/^(?:sed|cat|head|tail|awk|ls|wc|less)\b/, 'Read through the files', null],
  [/^(?:cp|mv|mkdir|rm|touch)\b/, 'Arrange some files', null],
  [/^(?:sleep|wait)\b/, 'Wait for a result', null],
];

// A model's own description is shown, but never one that looks like it carries
// a credential.
const SECRETISH = /(?:token|secret|password|api[_-]?key|bearer)\s*[:=]\s*\S|\b(?:sk|gh[pousr]|xox[bp]|eyJ)[-_A-Za-z0-9]{12,}|\b[A-Za-z0-9+/_-]{40,}\b/i;
const plain = (text, fallback) => (text && !SECRETISH.test(text) ? clip(text, 88) : fallback);
const file = (path) => {
  const base = String(path ?? '').split(/[\\/]/).pop();
  return base && base.length <= 48 && !SECRETISH.test(base) ? base : null;
};
const SCRATCH = /[\\/](?:Temp|tmp|scratchpad|memory)[\\/]/i;
const BOOK = /[\\/]\.cache[\\/]books[\\/]/;

// One tool call as { tool, text, phase }: phase is an index into PHASES, or
// null when the call says nothing about the stage.
export function describeCall(name, input = {}) {
  const of = (tool, text, phase = null) => ({ tool, text, phase });
  const path = input.file_path ?? input.notebook_path ?? input.path;
  if (name === 'Bash' || name === 'PowerShell') {
    const parts = commandParts(input.command);
    for (const [pattern, text, phase] of RULES) {
      for (const part of parts) {
        const m = pattern.exec(part);
        if (!m) continue;
        const label = typeof text === 'function' ? text(m) : text;
        return of(/^Wait/.test(label) ? 'Wait' : 'Run', plain(input.description, label), phase);
      }
    }
    return of('Run', plain(input.description, 'Run a command'));
  }
  if (name === 'Read') {
    if (/[\\/]rows[\\/][^\\/]+\.md$/.test(path ?? '')) return of('Read', 'Read the brief', BRIEF);
    if (BOOK.test(path ?? '')) return of('Read', 'Read the book pages');
    return of('Read', file(path) ? `Read ${file(path)}` : 'Read a file');
  }
  if (name === 'Edit' || name === 'Write' || name === 'NotebookEdit') {
    const verb = name === 'Write' ? 'Write' : 'Edit';
    return of(verb, file(path) ? `${verb} ${file(path)}` : `${verb} a file`, SCRATCH.test(path ?? '') ? null : BUILD);
  }
  if (name === 'Grep' || name === 'Glob') return of('Read', 'Search the files');
  if (name === 'Skill') return of('Read', plain(input.skill && `Read the ${input.skill} skill`, 'Read a skill'));
  if (name === 'Agent' || name === 'Task') return of('Agent', plain(input.description && `Start an agent: ${input.description}`, 'Start an agent'));
  if (name === 'AskUserQuestion') return of('Ask', 'Ask you a question');
  if (name === 'ExitPlanMode') return of('Ask', 'Ask you to approve a plan');
  if (name === 'SubagentHandback') return of('Done', 'Hand back the report');
  if (name === 'WebSearch' || name === 'WebFetch') return of('Read', 'Look something up on the web');
  if (name === 'TaskOutput' || name === 'Monitor' || name === 'ScheduleWakeup') return of('Wait', 'Wait for a result');
  if (/Browser|chrome/i.test(name)) return of('Run', 'Look at a page in the browser');
  const tail = String(name ?? '').split('__').pop().replace(/[_-]+/g, ' ').trim();
  return of('Run', tail && tail.length <= 40 ? `Use ${tail}` : 'Use a tool');
}

// Bookkeeping calls: counted as steps by nobody, shown to nobody.
const HIDDEN = /__(?:update_plan|wrap_up|mark_chapter)$|^(?:ToolSearch|TodoWrite|TaskCreate|TaskUpdate|TaskList|TaskGet|MarkChapter)$/;

// A transcript, folded one line at a time. Lines repeat (a message is logged
// again for each of its blocks, and whole messages are logged twice), so calls
// are counted by tool_use id. Only `assistant` and `user` lines count: other
// line types carry copies of the same blocks.
export function newTally() {
  return { calls: 0, seen: new Set(), steps: [], phase: null, ctx: 0, lastMs: 0, open: new Map(), handedBack: false, pulled: false };
}

export function foldLine(tally, line) {
  const assistant = line.includes('"type":"assistant"');
  if (!assistant && !line.includes('"type":"user"')) return tally;
  let row;
  try { row = JSON.parse(line); } catch { return tally; }
  if (row.type !== 'assistant' && row.type !== 'user') return tally;
  const at = Date.parse(row.timestamp ?? '') || 0;
  if (at > tally.lastMs) tally.lastMs = at;
  const content = Array.isArray(row.message?.content) ? row.message.content : [];
  if (row.type === 'user') {
    for (const block of content) if (block.type === 'tool_result') tally.open.delete(block.tool_use_id);
    return tally;
  }
  const usage = row.message?.usage;
  if (usage) {
    tally.ctx = (usage.input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) || tally.ctx;
  }
  for (const block of content) {
    if (block.type !== 'tool_use' || tally.seen.has(block.id)) continue;
    tally.seen.add(block.id);
    if (HIDDEN.test(block.name)) continue;
    const step = describeCall(block.name, block.input ?? {});
    tally.calls += 1;
    tally.handedBack = block.name === 'SubagentHandback';
    tally.open.set(block.id, block.name);
    tally.steps.push({ n: tally.calls, tool: step.tool, text: step.text });
    if (tally.steps.length > 8) tally.steps.shift();
    // Reading a pull request says Checks only once this agent has one of its own:
    // a worker looks at other people's while it starts.
    if (step.phase === PULL) tally.pulled = true;
    if (step.phase !== null && (step.phase !== CHECKS || tally.pulled)) tally.phase = step.phase;
  }
  return tally;
}

// The session is stopped on a question only Nate can answer.
export const askingNow = (tally) => [...(tally?.open?.values() ?? [])].some((n) => n === 'AskUserQuestion' || n === 'ExitPlanMode');

// meta.json says `finished` when an agent ends; a handback is the older sign.
// Silence alone only ends it after SILENT_MS.
export function agentRunning({ meta, tally, parentAlive, writtenMs, now }) {
  if (!parentAlive || meta?.finished === true || tally?.handedBack) return false;
  return now - Math.max(writtenMs ?? 0, tally?.lastMs ?? 0) < SILENT_MS;
}

// ---------------------------------------------------------------- the plans

// The name most of a plan's briefs open with ("Row 3: Some Book, the ..."),
// or the folder name without its batch prefix.
export function planTitle(folder, titles) {
  const count = new Map();
  for (const t of titles) {
    const lead = t.split(',')[0].trim();
    if (lead && lead !== t.trim() && lead.length <= 40) count.set(lead, (count.get(lead) ?? 0) + 1);
  }
  const [best] = [...count].sort((a, b) => b[1] - a[1]);
  if (best && best[1] > titles.length / 2) return best[0].replace(/\s*\([^)]*\)$/, '').replace(/^Revised /, '');
  const words = folder.replace(/^[a-z]+-\d+[a-z]*-/, '').split('-').map((w) => (/^[b-df-hj-np-tv-z]{2,4}$/.test(w) ? w.toUpperCase() : w)).join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const ID = /^(\d+)([a-z]*)$/;
const idAfter = (a, b) => {
  const x = ID.exec(a), y = ID.exec(b);
  return Number(x[1]) - Number(y[1]) || x[2].localeCompare(y[2]);
};

// Whether another plan is past a row. true, false, or null for "cannot tell".
function rowLanded(plan, row) {
  if (!plan) return null;
  if (plan.state.kind === 'DONE') return true;
  const at = plan.state.nextId ?? null;
  if (at !== null) return idAfter(row, at) < 0;
  const last = plan.state.lastRowId;
  return last !== null && idAfter(row, last) > 0 ? false : null;
}

// BLOCKED: <cause>; <what was tried>; <what unblocks it>. A hold is claimed
// only when the unblocking clause names rows of another plan, at least one of
// them has not landed, and it asks Nate for nothing but clearing the line.
// Everything else, whatever it says, needs him.
export function readBlock(text, plans) {
  const body = String(text ?? '').replace(/^(?:BLOCKED|STOPPED):\s*/, '').trim();
  const flat = body.replace(/\([^()]*\)/g, ' ');
  const clauses = flat.split(/;\s+/);
  const unblock = [...clauses].reverse().find((c) => /\bNate\b|\bmust\b|\bmerges?\b|\blands?\b/i.test(c)) ?? clauses.at(-1);
  const pr = /#(\d+)\b/.exec(body)?.[1] ?? null;

  const waits = [];
  const mention = /\b([a-z]+-\d+[a-z]*)(?:-[a-z0-9-]+)?\s+rows?\s+(\d+[a-z]*)(?:\s*(?:-|to|and|,)\s*(\d+[a-z]*))?/g;
  for (const m of unblock.matchAll(mention)) {
    const other = plans.find((p) => p.folder === m[1] || p.folder.startsWith(`${m[1]}-`)) ?? null;
    waits.push({ other, from: m[2], to: m[3] ?? m[2] });
  }
  const asksNate = [...unblock.matchAll(/\b(?:Nate|he)\s+(?:then\s+)?([a-z]+)/g)].some((m) => !/^clears?$/.test(m[1]));
  if (waits.length && !asksNate) {
    const open = waits.filter((w) => rowLanded(w.other, w.to) === false);
    if (open.length) {
      const names = open.map((w) => `${w.other.name} row${w.from === w.to ? '' : 's'} ${w.from}${w.from === w.to ? '' : ` to ${w.to}`}`);
      return { status: 'held', note: `Waits for ${names.join(' and ')}`, on: open[0].other.name };
    }
  }

  const apply = /\bD1 apply\b/i.test(body) && /\b(?:refused|not applied|approves?)\b/i.test(body);
  if (apply) {
    const what = [...body.matchAll(/\(([^()]*)\)/g)].map((m) => m[1]).find((t) => /^\d/.test(t));
    const adds = what ? clip(what.split(/,\s+/).filter((t) => /^\d/.test(t)).join(', '), 60) : null;
    return { status: 'you', title: 'Approve the apply to the live database', short: 'Approve database apply', pr: pr && Number(pr),
      what: pr ? `Pull request ${pr}${adds ? ` adds ${adds}` : ' is waiting on it'}` : adds ?? 'A data script was refused' };
  }
  if (waits.length && !asksNate) {
    return { status: 'you', title: 'Clear the block', short: 'Clear the block', pr: null,
      what: 'What it waited for may have landed' };
  }
  return { status: 'you', title: 'Read why it stopped', short: 'Read why it stopped', pr: pr && Number(pr), what: clip(unblock || body, 130) };
}

// One armed plan: its bar, and whether it is live, resting, held or red.
// raw: { folder, stateText, briefs: [{ id, text }], lockText, movedMs,
//        transcriptMs }. `plans` is every plan parsed by parsePlan.
const parsedBriefs = new WeakMap(); // the reader hands the same array until a brief changes
export function parsePlan(raw) {
  const state = parseState(raw.stateText);
  if (!parsedBriefs.has(raw.briefs)) parsedBriefs.set(raw.briefs, raw.briefs.map((b) => parseBrief(b.id, b.text)));
  const briefs = parsedBriefs.get(raw.briefs);
  const { rows, total } = deriveRows(state, briefs, null);
  let done = rows.filter((r) => ['merged', 'pushed', 'done'].includes(r.status)).length;
  // Without GitHub, a blocked plan's last row counts as behind the position.
  // Its own line says when it is not: "12 open as #9", "6 STOPPED with #9".
  if (state.nextId === null && state.kind !== 'DONE' && /^(?:row\s+)?\d+[a-z]*\s+(?:open|STOPPED)\b/i.test(state.lastRow ?? '') && done > 0) done -= 1;
  return { folder: raw.folder, name: planTitle(raw.folder, briefs.map((b) => b.title)), state, done, total, raw };
}

export function planStatus(plan, plans, now) {
  const { raw, state } = plan;
  const lock = raw.lockText ? parseLock(raw.lockText) : null;
  const brief = state.nextId === null ? null : raw.briefs.find((b) => b.id === state.nextId);
  const { verdict, detail } = decide({
    stateText: raw.stateText, brief: brief ? { exists: true, text: brief.text } : { exists: false, text: '' },
    lock, badLock: Boolean(raw.lockText) && !lock, transcriptMs: raw.transcriptMs ?? null, now,
  });
  if (verdict === 'DONE') return { status: 'done' };
  if (verdict === 'LIVE') return { status: 'live' };
  if (verdict === 'BLOCKED') return readBlock(state.kind === 'BLOCKED' ? state.first : detail, plans);
  if (verdict === 'STOP') return { status: 'you', title: 'Read why it stopped', short: 'Read why it stopped', pr: null, what: clip(detail, 130) };
  return { status: 'ready' }; // DRIVE, RESUME, MERGE-FIRST, or UNKNOWN only because no pull request was read
}

// ------------------------------------------------------------- the schedule

const field = (spec, value, min) => String(spec).split(',').some((part) => {
  const m = /^(\*|\d+(?:-\d+)?)(?:\/(\d+))?$/.exec(part);
  if (!m) throw new Error(`cron field ${spec}`);
  const [lo, hi] = m[1] === '*' ? [min, Infinity] : m[1].split('-').map(Number);
  const top = hi ?? (m[2] ? Infinity : lo);
  return value >= lo && value <= top && (value - lo) % Number(m[2] ?? 1) === 0;
});

// The first minute after `afterMs` a five-field cron line matches, local time.
// null when the line is not one this reads: then no countdown is shown.
export function nextCron(expression, afterMs) {
  const f = String(expression ?? '').trim().split(/\s+/);
  if (f.length !== 5) return null;
  const at = new Date(afterMs);
  at.setSeconds(0, 0);
  try {
    for (let i = 0; i < 8 * 24 * 60; i++) {
      at.setMinutes(at.getMinutes() + 1);
      const day = field(f[2], at.getDate(), 1), weekday = field(f[4], at.getDay(), 0) || (at.getDay() === 0 && field(f[4], 7, 0));
      const dayOk = f[2] === '*' || f[4] === '*' ? day && weekday : day || weekday;
      if (field(f[0], at.getMinutes(), 0) && field(f[1], at.getHours(), 0) && field(f[3], at.getMonth() + 1, 1) && dayOk) return at.getTime();
    }
  } catch { /* not a line this reads */ }
  return null;
}

// The app starts a task some fixed minutes after its cron time; its last run
// shows how many, and the next one is expected the same distance after.
export function driverSchedule(task, now) {
  if (!task) return { known: false, enabled: null, lastMs: null, nextMs: null, late: false };
  const lastMs = Date.parse(task.lastRunAt ?? '') || null;
  const slot = Date.parse(task.lastScheduledFor ?? '') || null;
  const lag = lastMs && slot && lastMs - slot >= 0 && lastMs - slot < 60 * 60 * 1000 ? lastMs - slot : 0;
  const enabled = task.enabled === true;
  let nextMs = null;
  if (enabled) {
    nextMs = nextCron(task.cronExpression, now - lag);
    if (nextMs !== null) nextMs += lag;
  }
  // Late once two runs in a row are missing: the app or the PC was not awake.
  const gap = nextMs === null ? null : nextCron(task.cronExpression, nextMs - lag) - (nextMs - lag);
  const late = Boolean(gap && lastMs && now - lastMs > 2 * gap + 60000);
  return { known: true, enabled, lastMs, nextMs, late };
}

// ------------------------------------------------------------ the whole feed

const ROLES = { 'pr-worker': 'Worker', 'book-extract-worker': 'Extractor', 'book-reconcile': 'Checker', Explore: 'Scout', Plan: 'Planner', 'general-purpose': 'Helper', claude: 'Helper' };
const ORDER = ['Worker', 'Extractor', 'Checker', 'Helper', 'Scout', 'Planner'];
const roleOf = (type) => ROLES[type] ?? clip(String(type ?? 'agent').replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase()), 24);

// input: { now, plans: [raw], sessions: [{ id, name, status, alive, startedMs,
//   statusMs, tally, writtenMs, agents: [{ id, meta, tally, startedMs,
//   writtenMs }] }], task, problems: [string] }
export function buildFeed({ now, plans: raws, sessions, task, problems = [] }) {
  const parsed = raws.map(parsePlan);
  const plans = [];
  const needs = [];
  const byLock = new Map(); // session id -> the plans it is driving: several, when they are extraction rows
  for (const plan of parsed) {
    const s = planStatus(plan, parsed, now);
    if (s.status === 'done') continue;
    plans.push({ id: plan.folder, name: plan.name, done: plan.done, total: plan.total, status: s.status, note: s.note ?? '', on: s.on ?? '' });
    if (s.status === 'you') {
      needs.push({ id: `plan:${plan.folder}`, plan: plan.folder, name: plan.name, title: s.title, short: s.short, what: s.what, pr: s.pr, sinceMs: plan.raw.movedMs });
    }
    const lock = plan.raw.lockText ? parseLock(plan.raw.lockText) : null;
    if (lock?.session && s.status === 'live') byLock.set(lock.session, [...(byLock.get(lock.session) ?? []), plan]);
  }

  const agents = [];
  for (const session of sessions) {
    if (!session.alive) continue;
    const driving = byLock.get(session.id) ?? [];
    const drives = driving.length === 1 ? driving[0] : null;
    const running = session.agents.filter((a) => agentRunning({ ...a, parentAlive: true, now }));
    for (const a of running) {
      const said = String(a.meta?.description ?? '');
      const row = /\brow\s+(\d+[a-z]*)\b/i.exec(said)?.[1] ?? null;
      const prefix = /\b([a-z]+-\d+[a-z]*)\b/.exec(said)?.[1] ?? null;
      const plan = (prefix && parsed.find((p) => p.folder === prefix || p.folder.startsWith(`${prefix}-`)))
        || drives || (row && driving.find((p) => p.state.nextId === row)) || null;
      const role = roleOf(a.meta?.agentType);
      agents.push({ id: a.id, role, plan: plan?.folder ?? null, start: a.startedMs, tally: a.tally, writtenMs: a.writtenMs,
        name: role === 'Worker' && plan && row ? `${plan.name}, row ${row}` : clip(said || role, 48),
        phase: role === 'Worker' ? a.tally.phase : null });
    }
    const busy = session.status === 'busy' && now - Math.max(session.writtenMs ?? 0, session.statusMs ?? 0) < SILENT_MS;
    const asking = askingNow(session.tally);
    const driver = driving.length > 0 || /^plan driver$/i.test(session.name ?? '');
    if (asking) {
      needs.push({ id: `ask:${session.id}`, plan: null, name: clip(session.name || 'A session', 48), title: 'Answer its question', short: 'Answer its question',
        what: 'It stopped to ask you something', pr: null, sinceMs: session.tally.lastMs || session.statusMs });
    }
    if (asking || !(busy || running.length)) continue;
    // A driver whose last act was starting an agent is waiting on it, busy or not.
    const waiting = running.length > 0 && (!busy || session.tally.steps.at(-1)?.tool === 'Agent');
    agents.push({ id: session.id, role: driver ? 'Driver' : 'Session', plan: drives?.folder ?? null, name: clip(session.name || 'Session', 48),
      start: busy && !driver ? session.statusMs : session.startedMs, tally: session.tally, writtenMs: session.writtenMs, phase: null,
      wait: waiting ? `Waiting for ${running.length === 1 ? 'its agent' : `${running.length} agents`} to finish` : null });
  }
  const rank = (a) => { const i = ORDER.indexOf(a.role); return i !== -1 ? i : a.role === 'Session' ? 90 : a.role === 'Driver' ? 91 : 50; };
  agents.sort((a, b) => rank(a) - rank(b) || a.start - b.start || a.id.localeCompare(b.id));
  needs.sort((a, b) => (a.sinceMs ?? 0) - (b.sinceMs ?? 0));

  return {
    now, phases: PHASES, plans, needs, problems, driver: driverSchedule(task, now),
    agents: agents.map(({ tally, writtenMs, wait = null, ...a }) => {
      const last = tally.steps.at(-1);
      return { ...a, calls: tally.calls, ctx: Math.round(tally.ctx / 1000), tool: wait ? 'Wait' : last?.tool ?? 'Run', text: wait ?? last?.text ?? 'Getting started',
        steps: tally.steps, lastMs: Math.max(tally.lastMs, writtenMs ?? 0) || a.start };
    }),
  };
}
