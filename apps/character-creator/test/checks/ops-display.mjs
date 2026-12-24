// .claude/scripts/ops-display/ is a screen Nate glances at to learn whether
// anything is running and whether it needs him, so a wrong word is believed.
// Its decisions live in feed-lib.mjs and its disk reading in reader.mjs; both
// are driven here with invented plans, sessions and transcripts.

import { appendFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check, repoRoot, section, wantSection } from '../harness.mjs';
import { agentRunning, askingNow, buildFeed, commandParts, describeCall, driverSchedule, foldLine, newTally, nextCron, parsePlan, planStatus, planTitle, PHASES }
  from '../../../../.claude/scripts/ops-display/feed-lib.mjs';
import { makeReader } from '../../../../.claude/scripts/ops-display/reader.mjs';

const SECTIONS = ['ops-display: a step is named without showing its command', 'ops-display: red means Nate, and a hold is not red',
  'ops-display: what is running', 'ops-display: it reads new bytes only and writes nothing'];

const NOW = Date.parse('2030-01-02T12:00:00.000Z');
const ago = (min) => NOW - min * 60000;
const bash = (command, description) => describeCall('Bash', { command, ...(description && { description }) });
const stage = (command) => { const p = bash(command).phase; return p === null ? null : PHASES[p]; };
const use = (id, name, input, min, usage) => JSON.stringify({ type: 'assistant', timestamp: new Date(ago(min)).toISOString(),
  message: { id: `m${id}`, content: [{ type: 'tool_use', id, name, input }], usage } });
const answer = (id, min) => JSON.stringify({ type: 'user', timestamp: new Date(ago(min)).toISOString(), message: { content: [{ type: 'tool_result', tool_use_id: id }] } });
const plan = (folder, stateText, more = {}) => ({ folder, stateText, movedMs: ago(30), lockText: null, transcriptMs: null,
  briefs: [1, 2, 3, 4, 5, 6].map((id) => ({ id: String(id), text: `# Row ${id}: ${folder.includes('alpha') ? 'Alpha Book' : 'Beta Book'}, part ${id}\n\nBranch \`x/${folder}/${id}\`. Next row: ${id + 1}.` })), ...more });

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  section('ops-display: a step is named without showing its command');
  {
    const hidden = bash('curl -H "X: hunter2-value" https://example.test/?k=hunter2-value | jq .');
    check('an unknown command gives a plain label and none of its text', hidden.text === 'Run a command' && hidden.phase === null, JSON.stringify(hidden));
    check('a description that carries a credential is not shown', bash('foo', 'Call it with token: abcd1234').text === 'Run a command'
      && bash('foo', `Send ${'Zm9v'.repeat(12)}`).text === 'Run a command' && bash('foo', 'Check the totals').text === 'Check the totals');
    check('the telling half of a chain names the step', bash('cd /x && node apps/marvel-heroes/test/smoke.mjs > o.txt 2>&1; tail -5 o.txt').text === 'Run the Marvel smoke suite');
    check('each stage is read off the command that reaches it', stage('git commit -F m.txt') === 'Build' && stage('node apps/character-creator/test/regression.mjs') === 'Test'
      && stage('git push origin HEAD') === 'Pull request' && stage('gh pr checks 9') === 'Checks' && stage('node scripts/d1-apply.mjs --remote a.sql') === 'Database'
      && stage('node .claude/scripts/pr-merge.mjs 9') === 'Merge');
    check('an apply to the local database, or a --check of the live one, is not the Database stage',
      stage('node scripts/d1-apply.mjs --local a.sql') === 'Build' && stage('node scripts/d1-apply.mjs --check --remote a.sql') === null);
    check('a command only quoted, or in a heredoc, is not what was run',
      stage('grep -n "gh pr merge" notes.md') === null && stage("cat > body.md <<'EOF'\ngit push\nnode scripts/d1-apply.mjs --remote a.sql\nEOF") === null
        && stage("cat <<EOF > b\ngit push\nEOF\ngh pr create --body-file b") === 'Pull request', JSON.stringify(commandParts('grep -n "gh pr merge" notes.md')));
    check('a wait, a brief and an edit are told apart', bash('sleep 60').tool === 'Wait' && PHASES[describeCall('Read', { file_path: 'C:\\p\\rows\\4.md' }).phase] === 'Brief'
      && PHASES[describeCall('Edit', { file_path: '/repo/a.js' }).phase] === 'Build' && describeCall('Write', { file_path: '/x/Temp/pr-body.md' }).phase === null);

    const t = newTally();
    const first = use('t1', 'Bash', { command: 'git push' }, 9, { input_tokens: 2, cache_creation_input_tokens: 1000, cache_read_input_tokens: 90000 });
    for (const line of [first, first, `{"type":"api-request-blob","copy":${use('t9', 'Bash', { command: 'ls' }, 8)}}`, '{"type":"assistant" broken', use('t2', 'mcp__ccd_turn__update_plan', {}, 7), use('t3', 'Bash', { command: 'true-thing' }, 6)]) foldLine(t, line);
    check('a repeated line counts once, copies in other line types and bookkeeping calls not at all', t.calls === 2 && t.steps.length === 2, `${t.calls}`);
    check('context is what the last message read, and an unclear step keeps the last known stage', t.ctx === 91002 && PHASES[t.phase] === 'Pull request');
    check('no evidence is no stage', newTally().phase === null);
    const early = foldLine(newTally(), use('e1', 'Bash', { command: 'gh pr view 9' }, 3));
    check('reading a pull request is the Checks stage only after the agent has pushed', early.phase === null
      && PHASES[foldLine(foldLine(early, use('e2', 'Bash', { command: 'git push' }, 2)), use('e3', 'Bash', { command: 'gh pr checks 9' }, 1)).phase] === 'Checks');
  }

  section('ops-display: red means Nate, and a hold is not red');
  {
    const status = (blocked, others = []) => { const all = [plan('sys-02-beta', blocked), ...others].map(parsePlan); return planStatus(all[0], all, NOW); };
    const waits = 'BLOCKED: row 6 needs a race that is not on main; nothing was built; sys-01-alpha rows 4-5 must land it, then Nate clears this line and row 6 resumes.\nNEXT: row 6 (brief: rows/6.md).';
    const held = status(waits, [plan('sys-01-alpha', 'NEXT: row 5 (brief: rows/5.md), then row 6.')]);
    check('a block on another plan\'s unlanded rows is a hold that names them', held.status === 'held' && held.note === 'Waits for Alpha Book rows 4 to 5', JSON.stringify(held));
    check('and it turns red once those rows have landed', status(waits, [plan('sys-01-alpha', 'NEXT: row 6 (brief: rows/6.md).')]).status === 'you'
      && status(waits, [plan('sys-01-alpha', 'DONE')]).status === 'you');
    check('a hold on a plan that cannot be found is red, not assumed', status(waits).status === 'you');
    const apply = status('BLOCKED: row 6\'s production D1 apply of a.sql (24 made-up rows, inserts only) was refused by the classifier, so #901 is open; it was tried once; Nate approves that apply, then he clears this line.', [plan('sys-01-alpha', 'NEXT: row 2')]);
    check('a refused apply is red and says what it adds', apply.status === 'you' && /apply/.test(apply.title) && apply.what === 'Pull request 901 adds 24 made-up rows', JSON.stringify(apply));
    check('a block that waits for a row AND asks Nate something is red',
      status('BLOCKED: x; y; sys-01-alpha row 5 merges and Nate rules on the name.', [plan('sys-01-alpha', 'NEXT: row 2 (brief: rows/2.md).')]).status === 'you');
    check('a block nothing here can classify is red', status('BLOCKED: something odd').status === 'you' && status('Row 3 is nearly there').status === 'you');
    check('an armed plan whose next row has no brief is red', status('NEXT: row 40 (brief: rows/40.md).').status === 'you');
    check('a plan waiting its turn is resting, and a worker\'s first stop is the driver\'s to resume', status('NEXT: row 3 (brief: rows/3.md).').status === 'ready'
      && status('STOPPED: the cap.\nNEXT: row 3 (brief: rows/3.md).').status === 'ready');
    const lock = (min) => JSON.stringify({ time: new Date(ago(min)).toISOString(), owner: 'o1', session: 's1' });
    const locked = (min, transcriptMs) => { const p = [parsePlan(plan('sys-02-beta', 'NEXT: row 3 (brief: rows/3.md).', { lockText: lock(min), transcriptMs }))]; return planStatus(p[0], p, NOW).status; };
    check('a fresh lock is live, a stale one with a silent owner is not', locked(5, null) === 'live' && locked(60, ago(2)) === 'live' && locked(60, ago(50)) === 'ready');
    const counts = (text) => { const p = parsePlan(plan('sys-02-beta', text)); return `${p.done}/${p.total}`; };
    check('rows done are the ones behind the position; a last row still open is not done', counts('NEXT: row 4 (brief: rows/4.md).') === '3/6'
      && counts('BLOCKED: x\nLast row: 4 open as #9.') === '3/6' && counts('BLOCKED: x\nLast row: 4 MERGED #9.') === '4/6');
    check('a plan is named by its briefs, or by its folder', planTitle('sys-02-beta', ['Beta Book, a', 'Beta Book, b', 'other']) === 'Beta Book' && planTitle('sys-17-bts-code', ['one', 'two']) === 'BTS code');
  }

  section('ops-display: what is running');
  {
    const t = (min) => { const x = newTally(); foldLine(x, use('a', 'Bash', { command: 'git push' }, min)); return x; };
    const going = (o) => agentRunning({ meta: {}, tally: t(o.min ?? 1), parentAlive: true, writtenMs: ago(o.min ?? 1), now: NOW, ...o });
    check('an agent runs until it is marked finished, hands back or its session dies', going({}) && !going({ meta: { finished: true } }) && !going({ parentAlive: false })
      && !going({ tally: foldLine(newTally(), use('h', 'SubagentHandback', {}, 1)) }));
    check('a long silent test run is still running; a silent hour is not', going({ min: 30 }) && !going({ min: 60 }));
    const asked = foldLine(newTally(), use('q', 'AskUserQuestion', {}, 3));
    check('a question is open until it is answered', askingNow(asked) && !askingNow(foldLine(asked, answer('q', 1))));

    const session = (o) => ({ id: 's1', name: 'Some chat', status: 'busy', alive: true, startedMs: ago(20), statusMs: ago(5), tally: t(1), writtenMs: ago(1), agents: [], ...o });
    const worker = { id: 'agent-1', meta: { agentType: 'pr-worker', description: 'Run sys-02 row 3' }, tally: t(1), startedMs: ago(9), writtenMs: ago(1) };
    const lockText = JSON.stringify({ time: new Date(ago(5)).toISOString(), owner: 'o1', session: 's1' });
    const feed = (sessions, plans = [], more = {}) => buildFeed({ now: NOW, plans, sessions, task: null, ...more });
    const f = feed([session({ name: 'Plan driver', status: 'idle', agents: [worker] })], [plan('sys-02-beta', 'NEXT: row 3 (brief: rows/3.md).', { lockText })]);
    check('the worker leads, named by its plan and row, and an idle driver is shown waiting on it', f.agents.map((a) => `${a.role}|${a.name}|${a.tool}`).join() === 'Worker|Beta Book, row 3|Run,Driver|Plan driver|Wait'
      && f.agents[0].plan === 'sys-02-beta' && f.plans[0].status === 'live', JSON.stringify(f.agents));
    const two = feed([session({ name: 'Plan driver', status: 'idle', agents: [{ ...worker, meta: { agentType: 'pr-worker', description: 'Extract row 3' } }, { ...worker, id: 'agent-2', meta: { agentType: 'pr-worker', description: 'sys-01 row 2' } }] })],
      [plan('sys-01-alpha', 'NEXT: row 2 (brief: rows/2.md).', { lockText }), plan('sys-02-beta', 'NEXT: row 3 (brief: rows/3.md).', { lockText })]);
    check('one driver with two extraction rows shows each worker on its own plan', two.agents.map((a) => `${a.role}|${a.plan}|${a.name}`).join() === 'Worker|sys-02-beta|Beta Book, row 3,Worker|sys-01-alpha|Alpha Book, row 2,Driver|null|Plan driver',
      JSON.stringify(two.agents.map((a) => [a.role, a.plan, a.name])));
    check('idle, dead and long-silent sessions are not running', feed([session({ status: 'idle' }), session({ alive: false }), session({ writtenMs: ago(90), statusMs: ago(90) })]).agents.length === 0);
    const ask = feed([session({ tally: foldLine(newTally(), use('q', 'AskUserQuestion', {}, 3)) })]);
    check('a session stopped on a question is red and not at work', ask.needs.length === 1 && ask.agents.length === 0);
    check('a reading that failed is passed on, not swallowed', feed([], [], { problems: ['x'] }).problems.length === 1);

    const at = (h, m) => new Date(2030, 0, 2, h, m).getTime();
    check('the cron lines the app writes are read, and others give no countdown', nextCron('*/15 * * * *', at(9, 7)) === at(9, 15) && nextCron('0 4 * * *', at(3, 59)) === at(4, 0) && nextCron('5,35 9-10 * * *', at(9, 5)) === at(9, 35)
      && nextCron('@daily', NOW) === null && nextCron('x * * * *', NOW) === null);
    const task = (o) => ({ enabled: true, cronExpression: '*/15 * * * *', lastScheduledFor: new Date(at(9, 0)).toISOString(), lastRunAt: new Date(at(9, 8)).toISOString(), ...o });
    check('the next check keeps the app\'s own delay', driverSchedule(task(), at(9, 10)).nextMs === at(9, 23) && driverSchedule(task(), at(9, 22)).nextMs === at(9, 23));
    check('a driver that missed two runs is late; off and unreadable give no countdown', driverSchedule(task(), at(10, 0)).late && !driverSchedule(task(), at(9, 30)).late
      && driverSchedule(task({ enabled: false }), at(9, 10)).nextMs === null && driverSchedule(null, NOW).known === false);
  }

  section('ops-display: it reads new bytes only and writes nothing');
  {
    const root = mkdtempSync(join(tmpdir(), 'ops-display-'));
    try {
      const paths = { plans: join(root, 'plans'), sessions: join(root, 'sessions'), projects: join(root, 'projects'), schedules: [] };
      const home = join(paths.projects, 'C--work'), sub = join(home, 's1', 'subagents'), log = join(sub, 'agent-1.jsonl');
      for (const d of [join(paths.plans, 'sys-02-beta', 'rows'), join(paths.plans, 'sys-03-unarmed'), join(paths.plans, 'archive'), paths.sessions, sub]) mkdirSync(d, { recursive: true });
      writeFileSync(join(paths.plans, 'sys-02-beta', 'armed'), 'x'); writeFileSync(join(paths.plans, 'sys-02-beta', 'state.md'), 'NEXT: row 1 (brief: rows/1.md).');
      writeFileSync(join(paths.plans, 'sys-02-beta', 'rows', '1.md'), '# Row 1: Beta Book, one'); writeFileSync(join(paths.plans, 'sys-03-unarmed', 'state.md'), 'BLOCKED: x');
      writeFileSync(join(paths.sessions, '7.json'), JSON.stringify({ pid: 7, sessionId: 's1', cwd: 'C:\\work', name: 'Chat', status: 'busy', statusUpdatedAt: NOW, startedAt: NOW }));
      writeFileSync(join(paths.sessions, '8.json'), '{"pid":8,"sess');
      writeFileSync(join(home, 's1.jsonl'), `${use('c1', 'Read', { file_path: '/a/b.md' }, 1)}\n`);
      writeFileSync(join(sub, 'agent-1.meta.json'), JSON.stringify({ agentType: 'pr-worker', description: 'Run sys-02 row 1' }));
      const next = `${use('w2', 'Edit', { file_path: '/a/naïve-ﾊ.md' }, 0)}\n`, bytes = Buffer.from(next), cut = bytes.indexOf(0xc3) + 1; // splits a character
      writeFileSync(log, `${use('w1', 'Bash', { command: 'git push' }, 1)}\n`);
      const read = makeReader({ paths, alive: (pid) => pid === 7, clock: () => NOW });
      const calls = (f) => f.agents.find((a) => a.role === 'Worker')?.calls;
      const before = readdirSync(root, { recursive: true }).length;
      const one = await read();
      check('armed plans only, a half-written session file skipped, the live agent found', one.plans.length === 1 && one.needs.length === 0 && one.problems.length === 0 && calls(one) === 1, JSON.stringify(one));
      appendFileSync(log, bytes.subarray(0, cut));
      check('half a line is not a step yet', calls(await read()) === 1);
      appendFileSync(log, bytes.subarray(cut));
      const three = await read();
      check('and is one, whole, when the rest arrives', calls(three) === 2 && three.agents[0].text === 'Edit naïve-ﾊ.md', three.agents[0].text);
      check('reading created and removed no file', readdirSync(root, { recursive: true }).length === before);
      rmSync(paths.sessions, { recursive: true });
      check('a session folder that cannot be read is reported', (await read()).problems.length === 1);
    } finally { rmSync(root, { recursive: true, force: true }); }

    const dir = join(repoRoot, '.claude', 'scripts', 'ops-display');
    const source = (f) => readFileSync(join(dir, f), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    const writes = readdirSync(dir).filter((f) => /\.m?js$/.test(f)).filter((f) => /child_process|\b(?:writeFile|appendFile|createWriteStream|unlink|rename|rm|rmdir|mkdir|copyFile|claimLock|beatLock|releaseLock)(?:Sync)?\(/.test(source(f)));
    check('no file of the display can write, take a lock or start a program', writes.length === 0, writes.join());
    check('it listens on this PC only', /listen\(port, '127\.0\.0\.1'/.test(source('server.mjs')));
  }
}
