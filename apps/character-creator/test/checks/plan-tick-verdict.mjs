// .claude/scripts/plan-tick.mjs decides whether a plan has a live driver, and a
// scheduled driver acts on the word it prints: a wrong LIVE leaves a plan idle,
// a wrong DRIVE starts a second driver that removes the first one's worktrees
// (Splynn rows 42 and 56, 2026-11-18 to 20). The decisions live in
// .claude/scripts/plan-tick-lib.mjs and are driven here with text shaped like a
// real state.md, a real brief, a driver.lock and `gh pr list` rows.

import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check, repoRoot, section, wantSection } from '../harness.mjs';
import { CLAIMABLE, FALLBACK_MS, MAX_EXTRACTIONS, MERGE_TICKS, STALE_MS, UNKNOWN_TICKS, assignLanes, attemptsOf, beatLock, claimLock,
  countMergeFirst, countUnknown, decide, laneOf, lockText, lostLane, parseLock, readyNumber, releaseLock, requiredChecks, sessionRefusal,
  takeOrder, verdictLine } from '../../../../.claude/scripts/plan-tick-lib.mjs';
import { warningFor } from '../../../../.claude/hooks/session-budget.mjs';
import { ATTEMPTS, WAITS_MS, attemptVerdict, finalLine, isTransient } from '../../../../.claude/scripts/pr-merge-lib.mjs';
import { d1FilesByDb, parseCheck, verdict as d1Verdict } from '../../../../.claude/scripts/pr-d1-lib.mjs';

const SECTIONS = ['plan-tick.mjs: one verdict per plan, never guessed', 'plan-tick.mjs: the driver lock has one owner',
  'plan-tick.mjs: one shipping lane and four extraction rows across plans, and an UNKNOWN that repeats stops',
  'local-d1-copy.mjs: a worker starts from a whole copy of the local D1',
  'pr-d1-applied.mjs: a pull request\'s D1 files are read from production, never assumed',
  'pr-merge.mjs: a merge GitHub failed is tried again, and never made twice',
  'the claim verifiers: the driver runs what a worker cannot spawn, and pr-worker.md agrees with itself'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

  section('plan-tick.mjs: one verdict per plan, never guessed');
  {
    const now = Date.parse('2026-11-21T12:00:00Z');
    const min = 60 * 1000;
    const brief = { exists: true, text: '# Row 4: do the thing\r\n\r\nGroup `shared`, branch `shared/feat/thing`. Skills: `ship-pr`. Next row: 5.\r\n' };
    const next = 'NEXT: row 4 (brief: rows/4.md), then row 5.\r\nLast row: 3 MERGED, #20.\r\nIn flight: nothing.\r\n';
    const run = (name, status, conclusion = null) => ({ __typename: 'CheckRun', name, status, conclusion, startedAt: '2026-11-21T11:50:00Z' });
    const green = ['smoke', 'menus', 'regression'].map((n) => run(n, 'COMPLETED', 'SUCCESS'));
    const pr = (number, rollup, headRefName = 'shared/feat/thing') => ({ number, headRefName, headRefOid: `${number}`.repeat(4) + 'c0ffee', statusCheckRollup: rollup });
    const tick = (input) => decide({ now, pulls: [], merged: [], ...input });
    const line = (input) => verdictLine('p', tick(input));

    const L = (ageMin, owner = 'a77') => ({ timeMs: now - ageMin * min, owner, session: 's1' });
    // A transcript found and quiet, so the 90-minute fallback is not in play.
    const tquiet = now - 40 * min;
    check('DONE is DONE, whatever else is on disk',
      line({ stateText: 'DONE\nLast row: 9 MERGED.', lock: L(0) }) === 'p: DONE');
    check('BLOCKED prints its sentence',
      line({ stateText: 'BLOCKED: the survey is not merged.\nLast row: 2.' }) === 'p: BLOCKED the survey is not merged.');

    const fresh = line({ stateText: next, brief, lock: L(5) });
    check('a lock with a heartbeat under 30 minutes is LIVE', fresh === 'p: LIVE driver.lock heartbeat 5m old (owner a77)', fresh);
    // Until 2026-12-23 the newest write to ANY worktree kept a lock live, so one
    // lane's work would have kept another lane's dead lock alive for good.
    const quiet = tick({ stateText: next, brief, lock: L(45), gitMovedMs: now - 3 * min, transcriptMs: tquiet });
    check('a stale lock with its own transcript quiet is not LIVE, whatever another worktree wrote: the row is driven, and the stale lock named',
      quiet.verdict === 'DRIVE' && /stale \(45m, owner a77\)/.test(quiet.detail), `${quiet.verdict} ${quiet.detail}`);
    check('no lock, and a transcript that moved, is not LIVE: the window needs the lock',
      tick({ stateText: next, brief, transcriptMs: now - min }).verdict === 'DRIVE');
    check('the window is 30 minutes', STALE_MS === 30 * min
      && tick({ stateText: next, brief, lock: L(30 - 1 / 60000), transcriptMs: tquiet }).verdict === 'LIVE'
      && tick({ stateText: next, brief, lock: L(30), transcriptMs: tquiet }).verdict === 'DRIVE');

    // A driver waiting on a long foreground worker: heartbeat 31 minutes quiet,
    // which DROVE a second driver before the transcript counted.
    const working = tick({ stateText: next, brief, lock: L(31), transcriptMs: now - 2 * min });
    check('a stale lock whose owner\'s transcript was written under 30 minutes ago is LIVE',
      working.verdict === 'LIVE' && /owner's transcript was written 2m ago/.test(working.detail), `${working.verdict} ${working.detail}`);
    check('the transcript window is 30 minutes too',
      tick({ stateText: next, brief, lock: L(45), transcriptMs: now - 30 * min + 1 }).verdict === 'LIVE'
        && tick({ stateText: next, brief, lock: L(45), transcriptMs: now - 30 * min }).verdict === 'DRIVE');
    const fallback = tick({ stateText: next, brief, lock: L(31), transcriptMs: null });
    check('no transcript found: the heartbeat holds the lock for the 90-minute fallback',
      FALLBACK_MS === 90 * min && fallback.verdict === 'LIVE' && /no transcript found for the owner, inside the 90m fallback/.test(fallback.detail)
        && tick({ stateText: next, brief, lock: L(90 - 1 / 60000) }).verdict === 'LIVE'
        && tick({ stateText: next, brief, lock: L(90) }).verdict === 'DRIVE', `${fallback.verdict} ${fallback.detail}`);
    check('a transcript found but quiet does not get the fallback',
      tick({ stateText: next, brief, lock: L(31), transcriptMs: now - 31 * min }).verdict === 'DRIVE');

    const pending = line({ stateText: next, brief, pulls: [pr(31, [...green.slice(0, 2), run('regression', 'IN_PROGRESS')])] });
    check('the next row\'s pull request with a required check pending is LIVE', pending === 'p: LIVE #31 has regression pending', pending);
    check('a required check not listed yet counts as pending',
      tick({ stateText: next, brief, pulls: [pr(31, green.slice(0, 2))] }).verdict === 'LIVE');
    check('a pending check that is not required does not hold the plan',
      tick({ stateText: next, brief, pulls: [pr(31, [...green, run('play-flow', 'IN_PROGRESS')])] }).verdict === 'MERGE-FIRST');

    check('READY is MERGE-FIRST with its number, in either shape',
      line({ stateText: 'READY: #2317 is open and green.\nNEXT: row 5 (brief: rows/5.md).' }) === 'p: MERGE-FIRST #2317 (not among the open pull requests)'
        && line({ stateText: 'READY: https://github.com/o/r/pull/9 (row 4)', pulls: [pr(9, green)] }) === 'p: MERGE-FIRST #9');
    const mergeFirst = line({ stateText: next, brief, pulls: [pr(30, green, 'other/branch'), pr(31, green)] });
    check('NEXT whose brief\'s branch has an open pull request with all three checks passing is MERGE-FIRST',
      mergeFirst.startsWith('p: MERGE-FIRST #31 '), mergeFirst);
    const drive = line({ stateText: next, brief });
    check('NEXT with a brief and no pull request is DRIVE row <id>',
      drive === 'p: DRIVE row 4 (branch shared/feat/thing)', drive);
    const red = line({ stateText: next, brief, pulls: [pr(31, [green[0], green[1], run('regression', 'COMPLETED', 'FAILURE')])] });
    check('a red required check is still DRIVE, with the number and the head commit to resume in the detail',
      red === 'p: DRIVE row 4 (branch shared/feat/thing, #31 open with regression failing, resume 31313131c0ffee)', red);

    // A driver that died between `gh pr merge` and the state.md write leaves
    // NEXT (or READY) naming a row that has merged. Re-driving it, or merging
    // it again, is the wrong answer; the plan advances.
    const mergedPr = (number, headRefName = 'shared/feat/thing', mergedAt = '2026-11-21T11:00:00Z') => ({ number, headRefName, mergedAt });
    const advance = line({ stateText: next, brief, merged: [mergedPr(29, 'other/branch'), mergedPr(31)] });
    check('NEXT whose brief\'s branch has a merged pull request is ADVANCE, to the brief\'s Next row:, never DRIVE',
      advance === 'p: ADVANCE row 4 merged #31 (next row 5)', advance);
    const lastBrief = { exists: true, text: brief.text.replace('Next row: 5.', 'Next row: none (the last row).') };
    check('a merged last row advances to DONE',
      line({ stateText: next, brief: lastBrief, merged: [mergedPr(31)] }) === 'p: ADVANCE row 4 merged #31 (next DONE)');
    const noNext = tick({ stateText: next, brief: { exists: true, text: brief.text.replace(' Next row: 5.', '') }, merged: [mergedPr(31)] });
    check('a merged row whose brief names no Next row: is STOP, not a guessed next row',
      noNext.verdict === 'STOP' && /merged #31/.test(noNext.detail) && /names no Next row:/.test(noNext.detail), `${noNext.verdict} ${noNext.detail}`);
    check('a merged row beats an open pull request on the same branch, and the newest merge is named',
      line({ stateText: next, brief, pulls: [pr(33, green)], merged: [mergedPr(30, undefined, '2026-11-20T10:00:00Z'), mergedPr(31)] })
        === 'p: ADVANCE row 4 merged #31 (next row 5)');
    const readyMerged = line({ stateText: 'READY: #31 is open and green.\nNEXT: row 5 (brief: rows/5.md).', merged: [mergedPr(31)] });
    check('READY whose number has merged is ADVANCE to state.md\'s own NEXT line, never a second merge',
      readyMerged === 'p: ADVANCE #31 merged (READY; next row 5)', readyMerged);
    check('READY merged with no NEXT line under it advances to DONE',
      line({ stateText: 'READY: #31 is open and green.', merged: [mergedPr(31)] }) === 'p: ADVANCE #31 merged (READY; next DONE)');
    const staleAdvance = tick({ stateText: next, brief, lock: L(45), transcriptMs: tquiet, merged: [mergedPr(31)] });
    check('a stale lock over a merged row is ADVANCE with the stale lock named',
      staleAdvance.verdict === 'ADVANCE' && /stale \(45m, owner a77\)/.test(staleAdvance.detail), `${staleAdvance.verdict} ${staleAdvance.detail}`);
    check('a fresh lock over a merged row is still LIVE: its driver is writing state.md',
      tick({ stateText: next, brief, lock: L(5), merged: [mergedPr(31)] }).verdict === 'LIVE');

    // A worker's stop is STOPPED, which a later tick resumes once; BLOCKED is the
    // driver's. Before this, a worker wrote BLOCKED: and the plan parked for good.
    const capped = 'BLOCKED: stopped at the 200k cap with work pushed on shared/feat/thing at abc1234.\nNEXT: row 4 (brief: rows/4.md).';
    check('a BLOCKED: line is still BLOCKED, on every tick: only the driver writes it',
      [0, 1, 2].every((i) => tick({ stateText: capped, brief, now: now + i * 10 * min }).verdict === 'BLOCKED'));
    const stopped = 'STOPPED: stopped at the 200k cap with work pushed.\r\nResume: shared/feat/thing abc1234\r\nNEXT: row 4 (brief: rows/4.md).\r\n';
    const resumed = line({ stateText: stopped, brief });
    check('STOPPED with a Resume: line is RESUME row <id> (<branch> <commit>, <cause>) as attempt 2',
      resumed === 'p: RESUME row 4 (shared/feat/thing abc1234, stopped at the 200k cap with work pushed.) as attempt 2', resumed);
    const bare = line({ stateText: 'STOPPED: the row is larger than the brief.\nNEXT: row 4 (brief: rows/4.md).', brief });
    check('STOPPED with no Resume: line resumes from nothing pushed',
      bare === 'p: RESUME row 4 (nothing pushed, the row is larger than the brief.) as attempt 2', bare);
    const once = { exists: true, text: `${brief.text}From row 4: attempt 2\r\n` };
    const again = tick({ stateText: stopped, brief: once });
    check('a row stopped again with attempt 2 already on its brief is BLOCKED, never a third run',
      again.verdict === 'BLOCKED' && /stopped again after attempt 2/.test(again.detail), `${again.verdict} ${again.detail}`);
    check('attempts are read off the brief, never state.md: an attempt line in state.md does not count',
      tick({ stateText: `${stopped}From row 4: attempt 2\n`, brief }).verdict === 'RESUME');
    check('another row\'s attempt line on the brief does not count',
      tick({ stateText: stopped, brief: { exists: true, text: `${brief.text}From row 3: attempt 2\n` } }).verdict === 'RESUME');
    const noRec = tick({ stateText: 'STOPPED: two options; no option can be recommended, because both lose data.\nNEXT: row 4 (brief: rows/4.md).', brief });
    check('a STOPPED cause that carries no recommendation is BLOCKED',
      noRec.verdict === 'BLOCKED' && /no recommendation/.test(noRec.detail), `${noRec.verdict} ${noRec.detail}`);
    check('a STOPPED with no cause is BLOCKED',
      tick({ stateText: 'STOPPED:\nNEXT: row 4 (brief: rows/4.md).', brief }).verdict === 'BLOCKED');
    const nowhere = tick({ stateText: 'STOPPED: the cap.\nResume: shared/feat/thing abc1234', brief: null });
    check('a STOPPED naming no row is STOP, not a guessed row',
      nowhere.verdict === 'STOP' && /names no row to resume/.test(nowhere.detail), `${nowhere.verdict} ${nowhere.detail}`);
    check('a STOPPED row whose brief is missing is STOP',
      tick({ stateText: stopped, brief: { exists: false, text: '' } }).verdict === 'STOP');
    check('a fresh lock over a STOPPED row is LIVE: a driver is acting on it',
      tick({ stateText: stopped, brief, lock: L(5) }).verdict === 'LIVE');
    check('a STOPPED row needs no gh reading',
      decide({ now, stateText: stopped, brief, pulls: null, merged: null }).verdict === 'RESUME');
    // The worker writes that state.md from the shape its agent file teaches, so
    // the shape is read back through decide() here: a worker that writes what
    // pr-worker.md shows is resumed, never parked under BLOCKED.
    const agentPath = join(repoRoot, '.claude', 'agents', 'pr-worker.md');
    const agent = fs.existsSync(agentPath) ? fs.readFileSync(agentPath, 'utf8') : '';
    const fence = /```\r?\n(STOPPED:[^]*?)```/.exec(agent)?.[1] ?? '';
    const taught = fence.replace(/<branch>/g, 'shared/feat/thing').replace(/<commit>/g, 'abc1234').replace(/<your own row>/g, '4');
    const taughtTick = tick({ stateText: taught, brief });
    check('pr-worker.md teaches a stopped state.md that plan-tick resumes from its Resume: line, on its own row',
      taughtTick.verdict === 'RESUME' && /^row 4 \(shared\/feat\/thing abc1234, /.test(taughtTick.detail),
      fence ? `${taughtTick.verdict} ${taughtTick.detail}` : 'no ``` fence opening STOPPED: in .claude/agents/pr-worker.md');
    check('pr-worker.md never has the worker write BLOCKED:, and its report may open PUSHED: <branch> <commit>',
      agent !== '' && !/`BLOCKED: </.test(agent) && !/`READY: …`, `DROPPED: …` or `BLOCKED: …`/.test(agent)
        && /`PUSHED: <branch> <commit>`/.test(agent));
    check('pr-worker.md counts the driver\'s merge in the four steps plan-rows gives it, not three calls',
      /four steps/.test(agent) && !/three calls/.test(agent)
        && /merge it by the four steps/.test(fs.readFileSync(join(repoRoot, '.claude', 'skills', 'plan-rows', 'SKILL.md'), 'utf8')));
    // The driver acts on the word plan-tick prints, and plan-rows is all it
    // reads: a verdict the skill never names is one the driver has no step for
    // (ADVANCE, RESUME and WAIT, 2026-11-21). The words are read off the lib's
    // own out('...') and verdict: '...' calls, so a new verdict fails here.
    const libSrc = fs.readFileSync(join(repoRoot, '.claude', 'scripts', 'plan-tick-lib.mjs'), 'utf8');
    const verdicts = [...new Set([...libSrc.matchAll(/\b(?:out\(|verdict: )'([A-Z-]+)'/g)].map((m) => m[1]))];
    const skill = fs.readFileSync(join(repoRoot, '.claude', 'skills', 'plan-rows', 'SKILL.md'), 'utf8');
    const unnamed = verdicts.filter((v) => !skill.includes(`\`${v}\``) && !skill.includes(`\`${v} `));
    check('plan-rows names every verdict plan-tick-lib can print, and passes --owner to --heartbeat and --release',
      verdicts.length >= 10 && !unnamed.length && /--heartbeat <plan> --owner <id>/.test(skill) && /--release <plan> --owner <id>/.test(skill),
      `${verdicts.length} verdicts read; not named: ${unnamed.join(', ') || 'none'}`);
    // After a compaction only about the first 5,000 tokens of a skill come back,
    // and the driver's half is this file's last, so its explanation belongs in
    // reference/. The file was 659 lines when this limit was set (2027-01-01).
    const skillLines = skill.replace(/\r?\n$/, '').split('\n').length;
    check('plan-rows\' SKILL.md has at most 500 lines: explanation goes to its reference/ files',
      skillLines <= 500, `${skillLines} lines`);
    // The budget line a driver is told to end on is the one session-budget.mjs
    // prints for a driver's own calls. Until 2027-01-01 the skill named the
    // post-merge line, which pr-merge.mjs never triggers, and not the heartbeat
    // one. Both lines are printed by the hook itself here, over a 160k transcript.
    const flat = (s) => s.replace(/\s+/g, ' ');
    const budgetDir = fs.mkdtempSync(join(tmpdir(), 'budget-line-'));
    try {
      const transcript = join(budgetDir, 't.jsonl');
      fs.writeFileSync(transcript, JSON.stringify({ type: 'assistant', timestamp: new Date().toISOString(), message: { usage: { input_tokens: 160_000 } } }) + '\n');
      const lineFor = (command) => warningFor({ hook_event_name: 'PostToolUse', tool_input: { command }, transcript_path: transcript });
      const beatLine = (lineFor('node .claude/scripts/plan-tick.mjs --heartbeat p --owner ab') ?? '').split('. ')[0].replace('160k', '…');
      const mergePhrase = /a PR just merged/.exec(lineFor('gh pr merge 12') ?? '')?.[0];
      const driverMerge = lineFor('node .claude/scripts/pr-merge.mjs 12');
      check('plan-rows quotes the budget line a heartbeat prints, and offers the post-merge line only if pr-merge.mjs prints it',
        /end the tick$/.test(beatLine) && flat(skill).includes(beatLine) && Boolean(mergePhrase) && (driverMerge !== null || !flat(skill).includes(mergePhrase)),
        `heartbeat line "${beatLine}" quoted: ${flat(skill).includes(beatLine)}; pr-merge.mjs prints: ${driverMerge}; post-merge line offered: ${flat(skill).includes(mergePhrase)}`);
    } finally { fs.rmSync(budgetDir, { recursive: true, force: true }); }
    // docs/cloudflare-credentials.md holds the rationale for the allow list, since
    // settings.json takes no comments, so each of the tick's own rules is named there.
    const allow = JSON.parse(fs.readFileSync(join(repoRoot, '.claude', 'settings.json'), 'utf8')).permissions.allow;
    const tickRules = allow.filter((a) => /^Bash\((?:node \.claude\/scripts\/|git pull)/.test(a)).map((a) => a.slice('Bash('.length, -1));
    const credentials = flat(fs.readFileSync(join(repoRoot, 'docs', 'cloudflare-credentials.md'), 'utf8'));
    const unlisted = tickRules.filter((r) => !credentials.includes(`\`${r}\``));
    check('cloudflare-credentials.md names every allow rule the plan tick runs under',
      tickRules.length > 0 && !unlisted.length, `${tickRules.length} rules read; not named: ${unlisted.join(', ') || 'none'}`);
    check('plan-rows runs the DONE clean-up on a still-armed plan, ending with the plan-driver task disabled',
      /--disarm <plan>/.test(skill) && /disable[sd]? the `plan-driver` task|`plan-driver` task disabled/i.test(skill));
    // /go arms a plan and resumes one by the same words. Until 2026-11-22 its
    // step 5 armed without enabling the task the DONE clean-up disables, and its
    // resume list had no ADVANCE, RESUME or WAIT.
    const go = fs.readFileSync(join(repoRoot, '.claude', 'skills', 'go', 'SKILL.md'), 'utf8');
    const resumeAt = go.indexOf('## `/go resume');
    const goArm = resumeAt < 0 ? '' : go.slice(0, resumeAt);
    const goResume = resumeAt < 0 ? '' : go.slice(resumeAt);
    const goUnnamed = verdicts.filter((v) => !goResume.includes(`\`${v}\``));
    check('/go resume says what to do on every verdict plan-tick-lib can print',
      resumeAt >= 0 && verdicts.length >= 10 && !goUnnamed.length,
      `${verdicts.length} verdicts read; not named under /go resume: ${goUnnamed.join(', ') || 'none'}`);
    check('/go enables the plan-driver task when it arms, and skips --arm on a plan whose armed file exists',
      /--arm <plan>/.test(goArm) && /`mcp__scheduled-tasks__update_scheduled_task` on `plan-driver` with it\s+enabled/.test(goArm)
        && /file named `armed`/.test(goArm) && /never a stop/.test(goArm));
    const planning = /^## Before a brief is written\r?\n([^]*?)^## /m.exec(skill)?.[1] ?? '';
    const planSteps = [...planning.matchAll(/^\d+\. /gm)].length;
    const stepWord = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][planSteps];
    const goWord = /\*Before a brief is written\*\*\*, all\s+(\w+)\s+steps/.exec(go)?.[1];
    check('/go counts the steps of plan-rows\' *Before a brief is written* as that section numbers them',
      planSteps > 0 && goWord === stepWord, `${planSteps} steps (${stepWord}); /go says "${goWord}"`);
    // One closed stop list, and one stop shape. Until 2026-11-22 the skill
    // listed five stops while STOP was written as a BLOCKED line in another
    // section, taught `BLOCKED: <one sentence>` beside the three-clause rule,
    // merged MERGE-FIRST rows while saying it merged READY "and nothing else",
    // and made a failed local migration a closing-message line only.
    const templates = [...skill.matchAll(/`BLOCKED: (<[^`]*)`/g)].map((m) => m[1]);
    const badShape = templates.filter((t) => (t.match(/; </g) || []).length !== 2);
    check('plan-rows teaches one BLOCKED shape, the three clauses, everywhere it shows one',
      templates.length >= 2 && !badShape.length, `${templates.length} shapes; not three clauses: ${badShape.join(' | ') || 'none'}`);
    const stopsBlock = /\*\*The stops\.\*\*[^]*?\n\n((?:\d+\. [^]*?\n)+)\n/.exec(skill.replace(/\r\n/g, '\n'))?.[1] ?? '';
    const stopItems = stopsBlock.split(/\n(?=\d+\. )/).filter((s) => /^\d+\. /.test(s));
    check('plan-rows closes its stop list: a failed local migration and plan-tick\'s STOP are on it',
      stopItems.length === 7 && /migration/.test(stopItems[5] || '') && /`STOP`/.test(stopItems[6] || '')
        && /`pr-d1-applied\.mjs`/.test(stopItems[2] || '') && /budget line/.test(skill.slice(skill.indexOf('The list is closed'))),
      `${stopItems.length} stops read`);
    check('plan-rows merges READY and MERGE-FIRST rows, MERGE-FIRST only after pr-d1-applied.mjs exits 0',
      !/merges a\s+`READY` row and nothing else/.test(skill)
        && /`READY` row and a `MERGE-FIRST` row are the rows the driver merges/.test(skill)
        && /`MERGE-FIRST #<n>`[^]*?pr-d1-applied\.mjs <n>[^]*?`NO D1 FILES`[^]*?merge it by the four steps/.test(skill));
    check('plan-rows makes a failed local migration a stop and a failed local data script a line',
      /migration that fails here\s+is stop 6/.test(skill) && /data script that fails is a closing-message line/.test(skill));
    check('attemptsOf takes the highest attempt line for its row',attemptsOf('4', 'From row 4: attempt 2\nFrom row 4: attempt 3\nFrom row 44: attempt 9') === 3
      && attemptsOf('4', '') === 0);

    const missing = tick({ stateText: next, brief: { exists: false, text: '' } });
    check('a missing brief is STOP, with both readings',
      missing.verdict === 'STOP' && /names row 4 next/.test(missing.detail) && /rows\/4\.md does not exist/.test(missing.detail), missing.detail);
    for (const text of ['Row 3 is nearly there', '', 'NEXT: see the plan']) {
      const r = tick({ stateText: text });
      check(`an unparseable first line is STOP, not guessed (${JSON.stringify(text)})`,
        r.verdict === 'STOP' && r.detail.includes(text || '(nothing)'), `${r.verdict} ${r.detail}`);
    }
    check('READY naming no pull request is STOP', tick({ stateText: 'READY: the row is done' }).verdict === 'STOP');

    check('pull requests unread are UNKNOWN, never a verdict',
      decide({ now, stateText: next, brief, pulls: null, merged: [] }).verdict === 'UNKNOWN'
        && decide({ now, stateText: 'READY: #5 is open', pulls: null, merged: [] }).verdict === 'UNKNOWN');
    const mergedUnread = [decide({ now, stateText: next, brief, pulls: [], merged: null }),
      decide({ now, stateText: 'READY: #5 is open', pulls: [], merged: null })];
    check('merged pull requests unread are UNKNOWN too, never DRIVE or MERGE-FIRST',
      mergedUnread.every((r) => r.verdict === 'UNKNOWN' && /merged pull requests not read/.test(r.detail)), JSON.stringify(mergedUnread.map((r) => r.verdict)));
    check('a fresh lock is LIVE with the pull requests unread: it needs no gh reading',
      decide({ now, stateText: next, brief, pulls: null, lock: L(1) }).verdict === 'LIVE');

    const lock = parseLock(lockText(now, '4242abcd', 'b34ff7ce-ddea'));
    check('a lock written is a lock read', lock?.timeMs === now && lock.owner === '4242abcd' && lock.session === 'b34ff7ce-ddea', JSON.stringify(lock));
    check('a lock with no session reads as session null', parseLock(lockText(now, 'ab12'))?.session === null);
    check('a lock that does not parse is null, which the script hands decide() as badLock',
      parseLock('') === null && parseLock('{"time":"soon","owner":"ab"}') === null && parseLock('{"time":"2026-11-21T00:00:00Z"}') === null
        && parseLock('{"time":"2026-11-21T00:00:00Z","owner":"ab","session":"../x"}') === null);
    check('the old pid-only lock does not parse: a pid named the caller\'s shell, a new one per call',
      parseLock('{"time":"2026-11-21T00:00:00Z","pid":35344}') === null);
    check('READY numbers are read off the first line only', readyNumber('READY: #12 is open') === 12 && readyNumber('NEXT: row 1') === null);
    const status = requiredChecks([{ __typename: 'StatusContext', context: 'smoke', state: 'SUCCESS' },
      run('menus', 'COMPLETED', 'FAILURE'), { ...run('menus', 'COMPLETED', 'SUCCESS'), startedAt: '2026-11-21T11:55:00Z' }]);
    check('the newest run of a check counts, and status contexts are read too',
      status.passing.join() === 'smoke,menus' && status.pending.join() === 'regression' && !status.green, JSON.stringify(status));
  }

  section('plan-tick.mjs: the driver lock has one owner');
  {
    // The lock-file operations on a real file in a temp dir, through node:fs,
    // the way plan-tick.mjs calls them.
    const dir = fs.mkdtempSync(join(tmpdir(), 'plan-tick-lock-'));
    try {
      const path = join(dir, 'driver.lock');
      const read = () => (fs.existsSync(path) ? fs.readFileSync(path, 'utf8') : null);
      const t0 = Date.parse('2026-11-21T12:00:00Z');

      check('only DRIVE, MERGE-FIRST, ADVANCE and RESUME can be claimed; DONE, BLOCKED, STOP, LIVE and UNKNOWN cannot',
        CLAIMABLE.join() === 'DRIVE,MERGE-FIRST,ADVANCE,RESUME');

      const a = lockText(t0, 'aaaa', 's1');
      const first = claimLock(fs, path, { seen: null, text: a, owner: 'aaaa' });
      check('a claim on a free plan writes the lock', first.ok && read() === a, JSON.stringify(first));
      const second = claimLock(fs, path, { seen: null, text: lockText(t0, 'bbbb'), owner: 'bbbb' });
      check('a second claim that also saw no lock is refused, and the first lock stands',
        !second.ok && read() === a, JSON.stringify(second));

      const before = read();
      const beatOther = beatLock(fs, path, 'bbbb', t0 + 60000);
      check('a heartbeat with another owner\'s id is refused and changes nothing',
        !beatOther.ok && /held by owner aaaa, not bbbb/.test(beatOther.why) && read() === before, beatOther.why);
      const relOther = releaseLock(fs, path, 'bbbb');
      check('a release with another owner\'s id is refused and changes nothing', !relOther.ok && read() === before, relOther.why);
      const beat = beatLock(fs, path, 'aaaa', t0 + 60000);
      const beaten = parseLock(read());
      check('a heartbeat with the owner\'s id moves the time and keeps owner and session',
        beat.ok && beaten.timeMs === t0 + 60000 && beaten.owner === 'aaaa' && beaten.session === 's1', read());

      // Two claims judged the same lock stale. The first takes it over; the
      // second, still holding the stale text it read, must not take it again.
      const stale = read();
      const c = lockText(t0 + 120000, 'cccc', 's2');
      const takeover = claimLock(fs, path, { seen: stale, text: c, owner: 'cccc' });
      check('a claim over the stale lock it read takes the lock', takeover.ok && read() === c, JSON.stringify(takeover));
      const racer = claimLock(fs, path, { seen: stale, text: lockText(t0 + 120001, 'dddd'), owner: 'dddd' });
      check('a racing claim over the same stale lock is refused, and the winner\'s lock is put back as it was',
        !racer.ok && read() === c, `${JSON.stringify(racer)} ${read()}`);
      check('no renamed-aside lock is left behind', fs.readdirSync(dir).join() === 'driver.lock', fs.readdirSync(dir).join());
      fs.unlinkSync(path);
      const gone = claimLock(fs, path, { seen: stale, text: lockText(t0, 'eeee'), owner: 'eeee' });
      check('a claim over a stale lock that has since gone is refused rather than guessed', !gone.ok && read() === null);

      fs.writeFileSync(path, c);
      const rel = releaseLock(fs, path, 'cccc');
      check('a release with the owner\'s id deletes the lock', rel.ok && read() === null);
      check('a release with no lock on disk succeeds: the plan is free either way', releaseLock(fs, path, 'cccc').ok);
      check('a heartbeat with no lock on disk is refused', !beatLock(fs, path, 'cccc', t0).ok && read() === null);

      // A call with no owner id is refused like one with another's. Until
      // 2026-12-30 it acted on any driver's lock.
      fs.writeFileSync(path, c);
      const beatNone = beatLock(fs, path, null, t0 + 1);
      check('a heartbeat with no owner id is refused and the lock\'s time does not move', !beatNone.ok && read() === c, `${JSON.stringify(beatNone)} ${read()}`);
      fs.writeFileSync(path, c);
      const relNone = releaseLock(fs, path, null);
      check('a release with no owner id is refused and the lock is still on disk', !relNone.ok && read() === c, `${JSON.stringify(relNone)} ${read()}`);
      const corrupt = '{"time":"2026-11-21T00:00:00Z","pid":35344}\n';
      fs.writeFileSync(path, corrupt);
      const relCorrupt = [releaseLock(fs, path, 'cccc'), releaseLock(fs, path, null)];
      check('a lock that does not parse is refused to a release, with an owner id or with none',
        relCorrupt.every((r) => !r.ok) && read() === corrupt, `${JSON.stringify(relCorrupt)} ${read()}`);
      fs.writeFileSync(path, corrupt);
      const f = lockText(t0, 'ffff', 's3');
      const cleared = claimLock(fs, path, { seen: corrupt, text: f, owner: 'ffff' });
      check('a claim takes over a lock that does not parse, and its owner\'s release deletes it',
        cleared.ok && read() === f && releaseLock(fs, path, 'ffff').ok && read() === null, JSON.stringify(cleared));

      // The script itself, on a scratch plan that needs no gh reading.
      const script = join(repoRoot, '.claude', 'scripts', 'plan-tick.mjs');
      const lockFile = join(dir, 'p', 'driver.lock');
      const readPlan = () => (fs.existsSync(lockFile) ? fs.readFileSync(lockFile, 'utf8') : null);
      const call = (...extra) => spawnSync(process.execPath, [script, '--root', dir, ...extra], { encoding: 'utf8' });
      fs.mkdirSync(join(dir, 'p', 'rows'), { recursive: true });
      fs.writeFileSync(join(dir, 'p', 'armed'), 'armed\n');
      fs.writeFileSync(join(dir, 'p', 'state.md'), 'STOPPED: the cap.\nNEXT: row 4 (brief: rows/4.md).\n');
      fs.writeFileSync(join(dir, 'p', 'rows', '4.md'), '# Row 4: x\n\nBranch `shared/feat/thing`. Next row: 5.\n');
      const theirs = lockText(Date.now(), 'aaaa');
      for (const flag of ['--release', '--heartbeat']) {
        fs.writeFileSync(lockFile, theirs);
        const r = call(flag, 'p');
        check(`the script: ${flag} with no --owner exits 1 and leaves the lock as it was`,
          r.status === 1 && /--owner/.test(r.stderr) && readPlan() === theirs, `${r.status} ${r.stdout}${r.stderr}`);
      }
      fs.writeFileSync(lockFile, corrupt);
      const taken = call('--claim', 'p', '--session', 'scratch-2');
      const id = parseLock(readPlan())?.owner;
      const freed = call('--release', 'p', '--owner', id ?? 'none');
      check('the script: --claim takes a lock that does not parse, and --release with the id it printed deletes it',
        taken.status === 0 && taken.stdout.includes(`pass --owner ${id} `) && freed.status === 0 && readPlan() === null,
        taken.stdout + taken.stderr + freed.stdout + freed.stderr);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }

  section('plan-tick.mjs: one shipping lane and four extraction rows across plans, and an UNKNOWN that repeats stops');
  {
    const now = Date.parse('2026-11-21T12:00:00Z');
    const min = 60 * 1000;
    const brief = { exists: true, text: '# Row 4: x\n\nGroup `shared`, branch `shared/feat/thing`. Skills: `ship-pr`. Next row: 5.\n' };
    const next = 'NEXT: row 4 (brief: rows/4.md).\n';
    const r = (verdict, detail = '') => ({ verdict, detail });

    // Which lane a row needs is read off its brief. The End: line is the one
    // every (extract) brief of the sys-* plans carried on 2026-12-23.
    const endLine = 'End: commit and push the branch, open NO pull request, apply nothing --remote. Append a line to `rows/5.md`.';
    const row = (title, end = endLine) => ({ exists: true, text: `# Row 4: ${title}\r\n\r\nGroup \`palladium\`, branch \`pal/data/x\`. Skills: \`ship-pr\`. Next row: 5.\r\n${end}\r\n` });
    check('a brief titled (extract), (extraction) or (extract, resumed) whose End: line opens no pull request and applies nothing --remote is an extraction row',
      ['Skills, pp.27-36 (extract)', 'Skills (extraction)', 'Skills, pp.1-2 (the list) (extract, resumed)', 'Skills (finish the extraction)']
        .every((t) => laneOf(row(t).text) === 'extract'));
    const shipping = [row('Skills (ship)'), row('Skills, pp.27-36'), row('Skills (extract)', ''), row('Skills (extract)', 'End: push the branch.'),
      row('Skills (extract)', 'End: open NO pull request.'), row('Extract the parser into a module'), row('Skills (extracted earlier)'), { text: '' }, { text: null }];
    check('anything else needs the shipping lane: one mark without the other, a title that only says the word, no brief text',
      shipping.every((b) => laneOf(b.text) === 'ship'), shipping.map((b) => laneOf(b.text)).join());
    const tick2 = (input) => decide({ now, pulls: [], merged: [], ...input });
    const xrow = row('Skills (extract)');
    const xstop = 'STOPPED: the cap.\nResume: pal/data/x abc1234\nNEXT: row 4 (brief: rows/4.md).\n';
    check('DRIVE and RESUME of an extraction row need the extraction lane, and of any other row the shipping lane',
      tick2({ stateText: next, brief: xrow }).lane === 'extract' && tick2({ stateText: xstop, brief: xrow }).lane === 'extract'
        && tick2({ stateText: next, brief }).lane === 'ship' && tick2({ stateText: xstop, brief }).lane === 'ship');
    const checksOf = (conclusion) => ['smoke', 'menus', 'regression'].map((name) => ({ name, status: 'COMPLETED', conclusion }));
    const withPull = (o) => tick2({ stateText: next, brief: xrow, ...o });
    check('a row with a pull request ships, whatever its brief says: DRIVE on a red one, MERGE-FIRST, ADVANCE, and LIVE on a pending one',
      [withPull({ pulls: [{ number: 9, headRefName: 'pal/data/x', statusCheckRollup: checksOf('FAILURE') }] }),
        withPull({ pulls: [{ number: 9, headRefName: 'pal/data/x', statusCheckRollup: checksOf('SUCCESS') }] }),
        withPull({ merged: [{ number: 9, headRefName: 'pal/data/x' }] }),
        withPull({ pulls: [{ number: 9, headRefName: 'pal/data/x', statusCheckRollup: [] }] })]
        .map((x) => `${x.verdict} ${x.lane}`).join() === 'DRIVE ship,MERGE-FIRST ship,ADVANCE ship,LIVE ship');
    const laneLock = (lane) => parseLock(lockText(now, 'aaaa', 's1', lane));
    check('a lock keeps its lane, a LIVE verdict carries it, and a lock written before there were lanes ships',
      laneLock('extract').lane === 'extract' && laneLock('ship').lane === 'ship'
        && tick2({ stateText: next, brief, lock: laneLock('extract') }).lane === 'extract'
        && parseLock('{"time":"2026-11-21T00:00:00Z","owner":"ab","session":null}').lane === 'ship');

    const X = (plan) => ({ plan, result: { ...r('DRIVE', 'row 4'), lane: 'extract' } });
    const S = (plan, verdict = 'DRIVE', detail = 'row 4') => ({ plan, result: { ...r(verdict, detail), lane: 'ship' } });
    const lines = (results, held) => assignLanes(results, held).map(({ plan, result }) => verdictLine(plan, result));
    const H = (plan, lane, session = null) => ({ plan, lane, session });
    const shipHeld = lines([S('b'), S('c', 'MERGE-FIRST', '#9'), S('d', 'ADVANCE', '#8 merged'), S('e', 'RESUME', 'row 2'), X('x'),
      { plan: 'f', result: r('BLOCKED', 'x') }, { plan: 'g', result: r('UNKNOWN', 'gh failed') }], [H('a', 'ship')]);
    check('while one plan holds the shipping lane, every other plan\'s shipping DRIVE, MERGE-FIRST, ADVANCE or RESUME is WAIT',
      shipHeld[0] === 'b: WAIT a holds the shipping lane (held back: DRIVE row 4)'
        && ['c', 'd', 'e'].every((p, i) => shipHeld[i + 1].startsWith(`${p}: WAIT a holds the shipping lane (held back: `)), shipHeld.join(' | '));
    check('an extraction row runs beside the shipping lane', shipHeld[4] === 'x: DRIVE row 4', shipHeld[4]);
    check('BLOCKED and UNKNOWN beside a held lane are left as they are', shipHeld[5] === 'f: BLOCKED x' && shipHeld[6] === 'g: UNKNOWN gh failed');
    check('WAIT cannot be claimed', !CLAIMABLE.includes('WAIT'));
    check('a pull request with a check pending holds the shipping lane with no lock',
      lines([S('a', 'LIVE', '#7 has smoke pending'), S('b'), X('x')])[1] === 'b: WAIT a holds the shipping lane (held back: DRIVE row 4)');
    const three = ['p', 'q', 'r'].map((p) => H(p, 'extract'));
    check('extraction rows run four at once, and the number is one constant',
      MAX_EXTRACTIONS === 4 && lines([X('x')], three)[0] === 'x: DRIVE row 4');
    const full = lines([X('x'), S('b')], [...three, H('s', 'extract')]);
    check('a fifth extraction row waits, and four of them do not hold the shipping lane',
      full[0] === 'x: WAIT 4 extraction rows are live (p, q, r, s) (held back: DRIVE row 4)' && full[1] === 'b: DRIVE row 4', full.join(' | '));
    check('a plan held by its lock and LIVE in the results is one place, not two',
      lines([{ plan: 'p', result: { ...r('LIVE'), lane: 'extract' } }, X('x')], three)[1] === 'x: DRIVE row 4');

    // 2026-12-10: #2498's merge failed on a GitHub server error with its D1 in
    // production; the two other plans then merged a row each and their drift
    // checks found #2498's rows, so all three stopped.
    const first = lines([S('sbimp-5', 'DRIVE', 'row 3'), S('sbimp-4', 'MERGE-FIRST', '#2498'), S('sbimp-6', 'RESUME', 'row 3'),
      S('sbimp-7', 'MERGE-FIRST', '#2510'), { plan: 'sbimp-8', result: r('BLOCKED', 'x') }, X('sbimp-9')]);
    check('a MERGE-FIRST goes first: every other shipping verdict, another MERGE-FIRST too, is WAIT <plan> merges first',
      first[1] === 'sbimp-4: MERGE-FIRST #2498' && first[0] === 'sbimp-5: WAIT sbimp-4 merges first (held back: DRIVE row 3)'
        && first[2] === 'sbimp-6: WAIT sbimp-4 merges first (held back: RESUME row 3)'
        && first[3] === 'sbimp-7: WAIT sbimp-4 merges first (held back: MERGE-FIRST #2510)' && first[4] === 'sbimp-8: BLOCKED x',
      first.join(' | '));
    check('an extraction row does not wait for a MERGE-FIRST: it writes nothing a drift check reads', first[5] === 'sbimp-9: DRIVE row 4', first[5]);

    const order = takeOrder([{ ...X('a'), stateMs: 1 }, { ...S('b'), stateMs: 50 }, { ...S('c'), stateMs: 10 }, { ...S('d', 'RESUME'), stateMs: 90 },
      { plan: 'e', result: r('BLOCKED') }, { ...X('f'), stateMs: 0 }, { ...S('g', 'MERGE-FIRST'), stateMs: 99 }]).map((x) => x.plan).join('');
    check('plans are printed in the order to take them: shipping first, the most urgent verdict, then the draft that has waited longest', order === 'gdcbfae', order);

    check('a session that ships holds nothing else, and one with extraction rows may take more of them but not ship',
      /still holds a \(shipping lane\); release it first/.test(sessionRefusal('extract', 's1', [H('a', 'ship', 's1')]))
        && sessionRefusal('ship', 's1', [H('a', 'extract', 's1')]) !== null && sessionRefusal('extract', 's1', [H('a', 'extract', 's1')]) === null
        && sessionRefusal('ship', 's1', [H('a', 'ship', 's2')]) === null && sessionRefusal('ship', null, [H('a', 'ship', null)]) === null);
    const mine = parseLock(lockText(now - 60 * min, 'aaaa', 's1', 'ship'));
    const at = (plan, lane, ageMin) => ({ plan, lane, timeMs: now - ageMin * min });
    check('a lock is lost to a lane filled after it, never to an older lock, the other lane, or fewer extraction rows than there are places',
      /shipping lane was taken by b/.test(lostLane(mine, [at('b', 'ship', 5)])) && lostLane(mine, [at('b', 'ship', 70)]) === null
        && lostLane(mine, [at('b', 'extract', 5)]) === null && lostLane({ ...mine, lane: 'extract' }, ['b', 'c', 'd'].map((p) => at(p, 'extract', 5))) === null
        && lostLane({ ...mine, lane: 'extract' }, ['b', 'c', 'd', 'e'].map((p) => at(p, 'extract', 5))) !== null);

    check('eight MERGE-FIRST ticks on one pull request become STOP, as for UNKNOWN', MERGE_TICKS === 8);
    let mtext = null;
    const mseen = [];
    for (let i = 0; i < 9; i++) {
      const { text: t, result } = countMergeFirst(mtext, r('MERGE-FIRST', '#2498'));
      mseen.push(result.verdict);
      mtext = t;
    }
    check('a MERGE-FIRST on the same pull request on eight consecutive ticks prints STOP, and stays STOP while it repeats',
      mseen.join() === 'MERGE-FIRST,MERGE-FIRST,MERGE-FIRST,MERGE-FIRST,MERGE-FIRST,MERGE-FIRST,MERGE-FIRST,STOP,STOP' && mtext === '#2498 9\n', mseen.join());
    const mstop = countMergeFirst('#2498 7\n', r('MERGE-FIRST', '#2498'));
    check('the STOP names the pull request and the count',
      /^MERGE-FIRST #2498 on 8 consecutive ticks, the merge failing on GitHub's side each time: #2498$/.test(mstop.result.detail), mstop.result.detail);
    check('another pull request starts again at one', countMergeFirst('#2498 7\n', r('MERGE-FIRST', '#2510 (row 6)')).text === '#2510 1\n');
    check('a second reading of the same tick adds nothing to either count: several drivers read every few minutes',
      countMergeFirst('#2498 7\n', r('MERGE-FIRST', '#2498'), true).text === '#2498 7\n' && countUnknown('7\n', r('UNKNOWN'), true).count === 7
        && countUnknown(null, r('UNKNOWN'), true).count === 1);
    check('any other verdict clears the count, a WAIT included',
      ['DRIVE', 'WAIT', 'LIVE', 'UNKNOWN'].every((v) => countMergeFirst('#2498 7\n', r(v, '#2498')).text === null));
    check('an unreadable merge.count starts again at one', countMergeFirst('garbage', r('MERGE-FIRST', '#9')).text === '#9 1\n');

    // A corrupt lock was UNKNOWN on every tick, forever, with nothing written.
    const bad = tick2({ stateText: next, brief, badLock: true });
    check('a lock that does not parse is stale: the row is driven and the lock named in the detail',
      bad.verdict === 'DRIVE' && /driver\.lock does not parse, so it is treated as stale/.test(bad.detail), `${bad.verdict} ${bad.detail}`);
    const badStopped = tick2({ stateText: 'STOPPED: the cap.\nNEXT: row 4 (brief: rows/4.md).', brief, badLock: true });
    check('a STOPPED row under a lock that does not parse is RESUME, the lock named',
      badStopped.verdict === 'RESUME' && /does not parse/.test(badStopped.detail), `${badStopped.verdict} ${badStopped.detail}`);

    check('eight UNKNOWN ticks become STOP (2026-12-03, with the 15-minute tick; not four)', UNKNOWN_TICKS === 8);
    let text = null;
    const seen = [];
    for (let i = 0; i < 9; i++) {
      const { count, result } = countUnknown(text, r('UNKNOWN', 'gh pr list failed'));
      seen.push(result.verdict);
      text = `${count}\n`;
    }
    check('an UNKNOWN on eight consecutive ticks prints STOP, and stays STOP while it repeats',
      seen.join() === 'UNKNOWN,UNKNOWN,UNKNOWN,UNKNOWN,UNKNOWN,UNKNOWN,UNKNOWN,STOP,STOP', seen.join());
    const stopped = countUnknown('7\n', r('UNKNOWN', 'gh pr list failed'));
    check('the STOP names the count and the last reading',
      stopped.result.detail === 'UNKNOWN on 8 consecutive ticks, the last: gh pr list failed', stopped.result.detail);
    const cleared = countUnknown('7\n', r('DRIVE', 'row 4'));
    check('any verdict clears the count', cleared.count === 0 && cleared.result.verdict === 'DRIVE');
    check('an unreadable count starts again at one', countUnknown('garbage', r('UNKNOWN')).count === 1);

    // The script end to end, on scratch plans that need no gh reading: a LIVE
    // lock on a, a STOPPED row on b, a corrupt lock on c, no state.md on d.
    const root = fs.mkdtempSync(join(tmpdir(), 'plan-tick-plans-'));
    try {
      const script = join(repoRoot, '.claude', 'scripts', 'plan-tick.mjs');
      const plan = (name, state, lock) => {
        fs.mkdirSync(join(root, name, 'rows'), { recursive: true });
        fs.writeFileSync(join(root, name, 'armed'), 'armed\n');
        if (state !== null) fs.writeFileSync(join(root, name, 'state.md'), state);
        fs.writeFileSync(join(root, name, 'rows', '4.md'), brief.text);
        if (lock !== null) fs.writeFileSync(join(root, name, 'driver.lock'), lock);
      };
      const stop = 'STOPPED: the cap.\nResume: shared/feat/thing abc1234\nNEXT: row 4 (brief: rows/4.md).\n';
      plan('a', stop, lockText(Date.now(), 'aaaa', null));
      plan('b', stop, null);
      plan('c', stop, 'garbage\n');
      plan('d', null, null);
      const runTick = (...extra) => spawnSync(process.execPath, [script, '--root', root, ...extra], { encoding: 'utf8' });
      // Each tick stands 15 minutes after the last: the count file is dated back.
      const later = () => { const f = join(root, 'd', 'unknown.count'); const t = new Date(Date.now() - 15 * min); if (fs.existsSync(f)) fs.utimesSync(f, t, t); };
      const ticks = [1, 2, 3, 4, 5, 6, 7, 8].map(() => { later(); return runTick(); });
      const out = (t, p) => t.stdout.split('\n').find((l) => l.startsWith(`${p}: `)) ?? '';
      check('the script: a LIVE plan makes another plan\'s RESUME print WAIT',
        /^b: WAIT a holds the shipping lane \(held back: RESUME row 4/.test(out(ticks[0], 'b')), ticks[0].stdout + ticks[0].stderr);
      check('the script: a corrupt lock is stale, named, and the plan waits like any other',
        /^c: WAIT a holds the shipping lane \(held back: RESUME row 4 .*driver\.lock does not parse/.test(out(ticks[0], 'c')), out(ticks[0], 'c'));
      check('the script: UNKNOWN on seven ticks exits 2, the eighth prints STOP and exits 0',
        ticks.slice(0, 7).every((t) => t.status === 2 && out(t, 'd') === 'd: UNKNOWN no state.md')
          && ticks[7].status === 0 && out(ticks[7], 'd') === 'd: STOP UNKNOWN on 8 consecutive ticks, the last: no state.md',
        ticks.map((t) => `${t.status} ${out(t, 'd')}`).join(' | '));
      const claim = runTick('--claim', 'b');
      check('the script: --claim on a plan that waits exits 1 and writes no lock',
        claim.status === 1 && !fs.existsSync(join(root, 'b', 'driver.lock')), claim.stdout + claim.stderr);
      fs.writeFileSync(join(root, 'd', 'state.md'), 'DONE\n');
      runTick();
      check('the script: a verdict deletes unknown.count', !fs.existsSync(join(root, 'd', 'unknown.count')));
      fs.unlinkSync(join(root, 'a', 'driver.lock'));
      const take = runTick('--claim', 'c', '--session', 'scratch-1');
      check('the script: --claim takes over a lock that does not parse',
        take.status === 0 && parseLock(fs.readFileSync(join(root, 'c', 'driver.lock'), 'utf8'))?.session === 'scratch-1', take.stdout + take.stderr);

      // Claims at the same moment on different plans. Each plan's own lock file
      // is exclusive and always was; what is shared is the lane.
      const race = (label, briefText, n, before = () => {}) => {
        const dir = join(root, label);
        fs.mkdirSync(dir);
        const names = Array.from({ length: n }, (_, i) => `p${i}`);
        for (const name of names) {
          fs.mkdirSync(join(dir, name, 'rows'), { recursive: true });
          fs.writeFileSync(join(dir, name, 'armed'), 'armed\n');
          fs.writeFileSync(join(dir, name, 'state.md'), stop);
          fs.writeFileSync(join(dir, name, 'rows', '4.md'), briefText);
        }
        before(dir);
        // spawnSync cannot run two at once, so one child starts them all.
        const starter = `const { spawn } = require('node:child_process'); const [script, dir, ...names] = process.argv.slice(1);
          for (const n of names) spawn(process.execPath, [script, '--root', dir, '--claim', n, '--session', 'race-' + n], { stdio: 'inherit' });`;
        const out = spawnSync(process.execPath, ['-e', starter, script, dir, ...names], { encoding: 'utf8' });
        const locks = names.filter((name) => fs.existsSync(join(dir, name, 'driver.lock')));
        return { locks, claimed: (out.stdout.match(/: claimed the /g) ?? []).length, out: out.stdout + out.stderr, dir };
      };
      const ships = race('ships', brief.text, 6);
      check('the script: six claims at once on six plans with a shipping row, and exactly one takes the shipping lane',
        ships.locks.length === 1 && ships.claimed === 1, ships.out);
      const extracts = race('extracts', xrow.text, 7);
      check('the script: seven claims at once on seven extraction rows, and exactly four are taken',
        extracts.locks.length === MAX_EXTRACTIONS && extracts.claimed === MAX_EXTRACTIONS, extracts.out);
      const unarmed = race('unarmed', brief.text, 2, (dir) => {
        fs.unlinkSync(join(dir, 'p0', 'armed'));
        fs.writeFileSync(join(dir, 'p0', 'driver.lock'), lockText(Date.now(), 'aaaa', null, 'ship'));
      });
      check('the script: a plan disarmed under a working driver still holds the shipping lane',
        unarmed.claimed === 0 && /p1: WAIT p0 holds the shipping lane/.test(unarmed.out), unarmed.out);

      // A worker that ends PUSHED leaves its driver's extraction lock on a plan
      // whose next row ships.
      const pushed = extracts.locks[0];
      const held = parseLock(fs.readFileSync(join(extracts.dir, pushed, 'driver.lock'), 'utf8'));
      fs.writeFileSync(join(extracts.dir, pushed, 'state.md'), 'NEXT: row 5 (brief: rows/5.md).\n');
      fs.writeFileSync(join(extracts.dir, pushed, 'rows', '5.md'), row('Skills (ship)', '').text);
      const beat = spawnSync(process.execPath, [script, '--root', extracts.dir, '--heartbeat', pushed, '--owner', held.owner], { encoding: 'utf8' });
      check('the script: a heartbeat under an extraction lock says the plan\'s shipping row is not this lock\'s to spawn',
        beat.status === 0 && /row 5 needs the shipping lane and this lock holds the extraction lane: do not spawn it/.test(beat.stdout), beat.stdout + beat.stderr);

      // A driver asleep for an hour lost the lane, then woke: the heartbeat call
      // is itself a write to its transcript, so its old lock reads as live again.
      const woken = race('woken', brief.text, 2, (dir) => {
        for (const [p, age, who] of [['p0', 60, 'aaaa'], ['p1', 5, 'bbbb']]) fs.writeFileSync(join(dir, p, 'driver.lock'), lockText(Date.now() - age * min, who, `s-${who}`, 'ship'));
        fs.mkdirSync(join(dir, 'transcripts', 'proj'), { recursive: true });
        for (const who of ['aaaa', 'bbbb']) fs.writeFileSync(join(dir, 'transcripts', 'proj', `s-${who}.jsonl`), '{}\n');
      });
      const wake = (p, who) => spawnSync(process.execPath, [script, '--root', woken.dir, '--transcripts', join(woken.dir, 'transcripts'), '--heartbeat', p, '--owner', who], { encoding: 'utf8' });
      const [sleeper, taker] = [wake('p0', 'aaaa'), wake('p1', 'bbbb')];
      check('the script: a driver that slept and woke has lost the shipping lane and its old lock goes, while the one that took it keeps it',
        sleeper.status === 1 && /shipping lane was taken by p1/.test(sleeper.stderr) && !fs.existsSync(join(woken.dir, 'p0', 'driver.lock')) && taker.status === 0,
        sleeper.stdout + sleeper.stderr + taker.stdout + taker.stderr);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }

    const skill = fs.readFileSync(join(repoRoot, '.claude', 'skills', 'plan-rows', 'SKILL.md'), 'utf8').replace(/\r\n/g, '\n');
    check('plan-rows teaches the marks laneOf reads: a title ending (extract) and the End: line, read back through laneOf',
      laneOf(`# Row 4: x (extract)\n\n${/^End: .*$/m.exec(skill)?.[0] ?? ''}`) === 'extract' && /\(extract\)/.test(skill));
    const readers = ['.claude/skills/plan-rows/SKILL.md', '.claude/skills/go/SKILL.md', '.claude/scripts/plan-tick.mjs', '.claude/scripts/plan-tick-lib.mjs'];
    const stale = readers.filter((f) => /WAIT <plan> is live|one plan is\s+driven\s+at a\s+time|One plan is driven\s+at a time/.test(fs.readFileSync(join(repoRoot, f), 'utf8')));
    check('no reader of the lanes still says one plan is driven at a time', !stale.length, stale.join(', '));
  }

  section('local-d1-copy.mjs: a worker starts from a whole copy of the local D1');
  {
    const root = fs.mkdtempSync(join(tmpdir(), 'local-d1-copy-'));
    try {
      const at = (tree, ...rest) => join(root, tree, 'v3', 'd1', ...rest);
      for (const tree of ['main', 'tree']) fs.mkdirSync(at(tree), { recursive: true });
      // A writer that keeps two tables in step, one transaction at a time, and
      // folds its -wal in as it goes: what an apply does under a copy.
      const writer = `const { DatabaseSync } = require('node:sqlite'); const db = new DatabaseSync(process.argv[1]);
        db.exec("PRAGMA journal_mode = WAL; CREATE TABLE a (n INTEGER, pad TEXT); CREATE TABLE b (n INTEGER, pad TEXT)");
        const step = () => db.exec("BEGIN; INSERT INTO a SELECT coalesce(max(n), 0) + 1, hex(randomblob(2000)) FROM a; INSERT INTO b SELECT coalesce(max(n), 0) + 1, hex(randomblob(2000)) FROM b; COMMIT");
        for (let i = 0; i < 300; i++) step();
        console.log('ready'); const end = Date.now() + Number(process.argv[2]);
        while (Date.now() < end) { step(); if (Math.random() < 0.2) db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); }`;
      const starter = `const { spawn, spawnSync } = require('node:child_process'); const fs = require('node:fs'); const { DatabaseSync } = require('node:sqlite');
        const [writer, script, src, from, to, dest] = process.argv.slice(1); const w = spawn(process.execPath, ['-e', writer, src, '6000'], { stdio: ['ignore', 'pipe', 'inherit'] });
        w.stdout.once('data', () => { const seen = []; for (let i = 0; i < 6; i++) {
          const c = spawnSync(process.execPath, [script, '--from', from, '--to', to], { encoding: 'utf8' });
          if (c.status !== 0) { seen.push(c.stderr); continue; }
          const wal = fs.existsSync(dest + '-wal'); const db = new DatabaseSync(dest);
          const one = (q) => Object.values(db.prepare(q).get())[0];
          seen.push({ wal, ok: one('PRAGMA integrity_check'), a: one('SELECT max(n) FROM a'), b: one('SELECT max(n) FROM b') }); db.close(); }
          w.kill(); console.log(JSON.stringify(seen)); });`;
      const src = at('main', 'x.sqlite'), dest = at('tree', 'x.sqlite');
      fs.writeFileSync(`${dest}-wal`, 'left by an older copy');
      const copyScript = join(repoRoot, '.claude', 'scripts', 'local-d1-copy.mjs');
      const ran = spawnSync(process.execPath, ['-e', starter, writer, copyScript, src, join(root, 'main'), join(root, 'tree'), dest], { encoding: 'utf8' });
      const seen = JSON.parse(ran.stdout.trim().split('\n').at(-1) || '[]');
      check('six copies taken while a writer commits and checkpoints are each whole: sound, both tables in step, no -wal carried over',
        seen.length === 6 && seen.every((x) => x.ok === 'ok' && x.a >= 300 && x.a === x.b && !x.wal), ran.stdout + ran.stderr);
      const self = spawnSync(process.execPath, [copyScript, '--from', join(root, 'main'), '--to', join(root, 'main')], { encoding: 'utf8' });
      check('it refuses to copy a database onto itself', self.status === 1 && fs.existsSync(src), self.stderr);
      const agent = fs.readFileSync(join(repoRoot, '.claude', 'agents', 'pr-worker.md'), 'utf8');
      check('pr-worker starts from local-d1-copy.mjs, never from cp -r', /node \.claude\/scripts\/local-d1-copy\.mjs/.test(agent) && !/cp -r \S*\.wrangler/.test(agent));
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  }

  section('pr-d1-applied.mjs: a pull request\'s D1 files are read from production, never assumed');
  {
    // A MERGE-FIRST merged a green pull request with nothing reading whether its
    // migrations were applied (`ship-pr` -> *The ordering rule*). The script asks
    // `d1-apply.mjs --check --remote`; its output here is shaped on a real run of
    // 2026-11-22 (one recorded migration, one scratch file production lacks).
    const byDb = d1FilesByDb(['db/migrations/094-x.sql', 'db/migrations/marvel/095-m.sql', 'db/migrations/tools/096-t.sql',
      'apps/character-creator/db/~400-y.sql', 'db/schema.sql', 'db/schema-marvel.sql', 'db/seed-catalogs.sql',
      '.claude/skills/class-import/reference/data-script.sql', 'apps/character-creator/db/sub/z.sql', 'apps/character-creator/js/a.js',
      'db\\migrations\\097-win.sql', '']);
    check('the D1 files are migrations (palladium, marvel, tools) and data scripts directly in apps/character-creator/db, by database',
      JSON.stringify([...byDb]) === JSON.stringify([['palladium', ['db/migrations/094-x.sql', 'apps/character-creator/db/~400-y.sql', 'db/migrations/097-win.sql']],
        ['marvel', ['db/migrations/marvel/095-m.sql']], ['tools', ['db/migrations/tools/096-t.sql']]]), JSON.stringify([...byDb]));
    check('a diff with no migration or data script has no D1 files',
      d1FilesByDb(['db/schema.sql', 'README.md', '.claude/scripts/plan-tick.mjs']).size === 0);

    const T = 'C:\\Users\\x\\AppData\\Local\\Temp\\pr-d1-9-abc\\db\\migrations\\';
    const files = [`${T}093-gear-slug-check.sql`, `${T}999-nothing-here.sql`];
    const plan = (rows) => '\n!! --skip-preflight: read-back assertions will NOT be checked before applying. !!\n\n'
      + `--check: ${rows.length} file(s) would be applied to --remote (palladium: DB), in this order:\n${rows.map((r) => `  ${r}\n`).join('')}\nNothing was applied.\n`;
    const mixed = parseCheck({ status: 0, stdout: plan([`${files[0]}   <- ALREADY RECORDED on this target`, files[1]]) }, files);
    check('--check output reads as recorded and unrecorded basenames',
      JSON.stringify(mixed) === JSON.stringify({ recorded: ['093-gear-slug-check.sql'], unrecorded: ['999-nothing-here.sql'], localOnly: [] }), JSON.stringify(mixed));
    check('one unrecorded file is D1 NOT APPLIED, exit 1, naming only it',
      JSON.stringify(d1Verdict([{ db: 'palladium', files, parsed: mixed }])) === JSON.stringify({ code: 1, line: 'D1 NOT APPLIED 999-nothing-here.sql' }));
    const all = parseCheck({ status: 0, stdout: plan(files.map((f) => `${f}   <- ALREADY RECORDED on this target`)) }, files);
    check('every file recorded is D1 APPLIED, exit 0',
      JSON.stringify(d1Verdict([{ db: 'palladium', files, parsed: all }])) === JSON.stringify({ code: 0, line: 'D1 APPLIED 093-gear-slug-check.sql 999-nothing-here.sql' }));
    check('another database is named beside its file',
      d1Verdict([{ db: 'palladium', files, parsed: all }, { db: 'marvel', files: ['095-m.sql'], parsed: { recorded: [], unrecorded: ['095-m.sql'], localOnly: [] } }]).line
        === 'D1 NOT APPLIED 095-m.sql (marvel)');
    check('no D1 files is NO D1 FILES, exit 0', JSON.stringify(d1Verdict([])) === JSON.stringify({ code: 0, line: 'NO D1 FILES' }));

    const unread = [
      ['a ledger it could not read', { status: 0, stdout: plan(files) + '  (could not read which files this target has recorded)\n' }],
      ['a non-zero exit', { status: 1, stdout: '', stderr: '\nd1-apply: x.sql: contains CR\n' }],
      ['no plan printed', { status: 0, stdout: 'Nothing was applied.\n' }],
      ['a file the plan does not list', { status: 0, stdout: plan([files[0]]) }],
    ].map(([why, r]) => [why, d1Verdict([{ db: 'palladium', files, parsed: parseCheck(r, files) }])]);
    check('an answer that cannot be read is D1 UNREADABLE, exit 2, never a pass: ' + unread.map(([w]) => w).join(', '),
      unread.every(([, v]) => v.code === 2 && v.line.startsWith('D1 UNREADABLE palladium: ')), unread.map(([w, v]) => `${w}: ${v.code} ${v.line}`).join(' | '));
    check('a non-zero exit carries d1-apply\'s own reason', /contains CR/.test(unread[1][1].line), unread[1][1].line);

    const seed = `${T}seed-dev.sql`;
    const skipped = parseCheck({ status: 0, stdout: `skipping ${seed} \u2014 marked local-only; apply it on its own.\n` + plan([files[1]]) }, [seed, files[1]]);
    check('a local-only file is left out, not called unapplied', JSON.stringify(skipped.unrecorded) === '["999-nothing-here.sql"]' && skipped.localOnly[0] === 'seed-dev.sql', JSON.stringify(skipped));
    const onlySeed = parseCheck({ status: 1, stdout: `skipping ${seed} \u2014 marked local-only; apply it on its own.\n`,
      stderr: '\nd1-apply: nothing left to apply: every file given is local-only\n' }, [seed]);
    check('a diff whose only D1 file is local-only is not a failure',
      d1Verdict([{ db: 'palladium', files: [seed], parsed: onlySeed }]).code === 0, JSON.stringify(onlySeed));

    const usage = spawnSync(process.execPath, [join(repoRoot, '.claude', 'scripts', 'pr-d1-applied.mjs')], { encoding: 'utf8' });
    check('the script with no pull request number exits 2', usage.status === 2, `${usage.status} ${usage.stderr}`);
  }

  section('pr-merge.mjs: a merge GitHub failed is tried again, and never made twice');
  {
    // gh's words on 2026-12-10 for #2498 (the request id shortened), and the
    // shapes a ruleset or a red check refuses with.
    const graphql = 'GraphQL: Something went wrong while executing your query. This may be the result of a timeout, or it could be a GitHub bug. (mergePullRequest)';
    check('GitHub\'s own trouble reads as transient: the 2026-12-10 GraphQL error, a 502, a timeout, a dropped connection, main moving under the merge',
      [graphql, 'HTTP 502: Bad Gateway (https://api.github.com/graphql)', 'Post "https://api.github.com/graphql": net/http: TLS handshake timeout',
        'read tcp 10.0.0.2:5555->140.82.112.6:443: read: connection reset by peer', 'GraphQL: Base branch was modified. Review and try the merge again. (mergePullRequest)']
        .every(isTransient));
    check('a refusal on the pull request itself is not transient: a check, a conflict, a ruleset, a permission, a pull request numbered 502',
      !['X Pull request NateGrey0130/nates-workshop#2498 is not mergeable: the merge commit cannot be cleanly created.',
        'GraphQL: Repository rule violations found: 3 of 3 required status checks are expected. (mergePullRequest)',
        'GraphQL: NateGrey0130 does not have the correct permissions to execute `MergePullRequest` (mergePullRequest)',
        'X Pull request #502 is not mergeable: the base branch policy prohibits the merge.', ''].some(isTransient));

    const v = (input) => { const { outcome, why } = attemptVerdict(input); return `${outcome} ${why}`.trim(); };
    check('a read-back of MERGED is MERGED whatever gh exited, and says gh failed',
      v({ status: 0, output: '', state: 'MERGED' }) === 'MERGED'
        && /^MERGED gh exited 1 but the merge went through: GraphQL: Something/.test(v({ status: 1, output: graphql, state: 'MERGED' })));
    check('the 2026-12-10 failure, still OPEN, is RETRY', /^RETRY GitHub failed the merge: GraphQL: Something/.test(v({ status: 1, output: graphql, state: 'OPEN' })));
    check('a refusal with the pull request OPEN is REFUSED: stop 2, as before',
      /^REFUSED GraphQL: Repository rule violations/.test(v({ status: 1, output: 'GraphQL: Repository rule violations found (mergePullRequest)', state: 'OPEN' })));
    check('a closed pull request is REFUSED', v({ status: 1, output: '', state: 'CLOSED' }) === 'REFUSED the pull request is closed, not merged');
    check('a read-back that failed is RETRY, never MERGED', /^RETRY the state could not be read back/.test(v({ status: 0, output: '', state: null })));
    check('gh exiting 0 with the pull request still OPEN is RETRY, read again first', /^RETRY gh exited 0/.test(v({ status: 0, output: '', state: 'OPEN' })));

    check('three attempts, 45 and 90 seconds apart: under three minutes, inside the ten-minute timeout plan-rows asks for',
      ATTEMPTS === 3 && WAITS_MS.join() === '45000,90000' && WAITS_MS.reduce((a, b) => a + b, 0) < 3 * 60 * 1000);
    check('exit 0 is MERGED, 1 is REFUSED (stop 2), 3 is MERGE NOT DONE (not a stop)',
      JSON.stringify(finalLine('2498', 'MERGED', '', 1)) === JSON.stringify({ code: 0, line: 'MERGED #2498' })
        && finalLine('2498', 'MERGED', 'merged by an earlier attempt', 2).line === 'MERGED #2498 on attempt 2 (merged by an earlier attempt)'
        && finalLine('2498', 'REFUSED', 'x', 1).code === 1
        && JSON.stringify(finalLine('2498', 'RETRY', 'GitHub failed the merge: y', 3)) === JSON.stringify({ code: 3, line: 'MERGE NOT DONE #2498 after 3 attempts, still open: GitHub failed the merge: y' }));

    const skill = fs.readFileSync(join(repoRoot, '.claude', 'skills', 'plan-rows', 'SKILL.md'), 'utf8');
    const settings = JSON.parse(fs.readFileSync(join(repoRoot, '.claude', 'settings.json'), 'utf8'));
    check('plan-rows merges through pr-merge.mjs with a ten-minute timeout, and its exit 3 is not a stop; settings allow it',
      /`node \.claude\/scripts\/pr-merge\.mjs <n>`, with the Bash tool's timeout at\s+600000/.test(skill) && /Exit 3 prints `MERGE NOT DONE` and is not a stop/.test(skill)
        && settings.permissions.allow.includes('Bash(node .claude/scripts/pr-merge.mjs *)'));

    for (const bad of [[], ['x'], ['12', '13']]) {
      const usage = spawnSync(process.execPath, [join(repoRoot, '.claude', 'scripts', 'pr-merge.mjs'), ...bad], { encoding: 'utf8' });
      check(`the script with arguments [${bad.join(' ')}] exits 2 and calls nothing`, usage.status === 2 && /usage/.test(usage.stderr), `${usage.status} ${usage.stderr}`);
    }
  }

  section('the claim verifiers: the driver runs what a worker cannot spawn, and pr-worker.md agrees with itself');
  {
    // ship-pr hands changed sentences to two verifier agents, and pr-worker has
    // no Agent tool, so until 2026-12-30 every plan row skipped that step in
    // silence. Three files now carry one hand-over; each is read here.
    const read = (...p) => fs.readFileSync(join(repoRoot, '.claude', ...p), 'utf8').replace(/\r\n/g, '\n');
    const verifiers = ['claim-capability-verifier', 'claim-count-verifier'];
    const worker = read('agents', 'pr-worker.md');
    const tools = /^tools: (.*)$/m.exec(worker)?.[1] ?? '';
    const spawns = tools.split(/,\s*/).some((t) => /^Agent\b/.test(t));
    check('pr-worker.md, with no Agent tool, names both claim verifiers and the Verify: line its report carries',
      tools !== '' && (spawns || (verifiers.every((v) => worker.includes(v)) && /`Verify: </.test(worker) && /`Verify: none`/.test(worker))),
      `tools read: ${tools !== ''}; Agent: ${spawns}; not named: ${[...verifiers, '`Verify: <', '`Verify: none`'].filter((v) => !worker.includes(v)).join(', ') || 'none'}`);

    // SKILL.md and reference/ are one text: a paragraph may move between them.
    const refDir = join(repoRoot, '.claude', 'skills', 'plan-rows', 'reference');
    const planRows = [read('skills', 'plan-rows', 'SKILL.md'),
      ...fs.readdirSync(refDir).filter((f) => f.endsWith('.md')).map((f) => read('skills', 'plan-rows', 'reference', f))].join('\n');
    const types = [...new Set([...planRows.matchAll(/subagent_type: ([\w-]+)/g)].map((m) => m[1]))];
    // general-purpose is Claude Code's own agent and has no file here.
    const noFile = types.filter((t) => t !== 'general-purpose' && !fs.existsSync(join(repoRoot, '.claude', 'agents', `${t}.md`)));
    check('plan-rows has the driver spawn both claim verifiers off the Verify: line, and every subagent_type it names has an agent file',
      verifiers.every((v) => types.includes(v)) && /`Verify:/.test(planRows) && !noFile.length,
      `subagent_type: ${types.join(', ')}; no file: ${noFile.join(', ') || 'none'}; Verify: ${/`Verify:/.test(planRows)}`);

    const bullet = read('skills', 'ship-pr', 'SKILL.md').split(/\n(?= *- \*\*)/).find((b) => b.includes(verifiers[0])) ?? '';
    check('ship-pr\'s verifier bullet says what a pr-worker does instead of spawning them',
      bullet.includes(verifiers[1]) && /pr-worker|Verify:/.test(bullet), bullet ? bullet.trim() : 'no bullet names a verifier');

    // drift-check compares the repo's files with the live database. It reads no merge.
    const flat = worker.replace(/\s+/g, ' ');
    const merges = flat.split(/(?<=\.\**) (?=[A-Z*`])/).filter((x) => /drift-check\.mjs/.test(x) && /both read a merge|drift-check\.mjs`?[^`]{0,20}reads? (?:a|the) merge/.test(x));
    check('pr-worker.md does not say drift-check.mjs reads a merge', !merges.length, merges.join(' | '));

    const globbed = [...flat.matchAll(/`[^`]*db\/migrations\/[^`]*\*\.sql`/g)].map((m) => m[0]);
    const refusal = flat.split(/ (?=- \*\*)/).find((b) => /a glob in the path/.test(b)) ?? '';
    check('pr-worker.md does not hand over a node command with *.sql in it and refuse every glob in a path',
      !globbed.length || !refusal || /\*\.sql/.test(refusal), `${globbed.length} globbed commands; the refusal: ${refusal}`);
  }
}
