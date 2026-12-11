#!/usr/bin/env node
// pr-merge.mjs - merge one plan row's pull request, and try again when GitHub
// itself fails the merge.
//
//   node .claude/scripts/pr-merge.mjs <pr>
//
// Step 1 of the plan-rows merge. Up to three attempts, 45 and 90 seconds apart
// (run it with the Bash tool's ten-minute timeout). Each attempt reads the
// pull request's state first: MERGED ends it at once, so a merge that went
// through on an attempt gh reported as failed is never made twice, and a state
// it cannot read is waited out, never merged blind. Then
// `gh pr merge <pr> --merge --repo NateGrey0130/nates-workshop` as its own
// call, and the state read back. What each attempt comes to is in
// pr-merge-lib.mjs beside this file.
//
// Exit 0: MERGED, printed with the attempt. Exit 1: MERGE REFUSED, plan-rows
// stop 2, as a failed `gh pr merge` was before. Exit 3: MERGE NOT DONE, GitHub
// failed every attempt with the pull request still open; not a stop, the row
// stays READY for the next tick. Exit 2: usage.
//
// No `--delete-branch`, ever: a plan row's worktree still holds its branch.
// Only the merge itself is retried. Nothing here applies D1, waits for CI or
// reads the deploy; `pr-landed.mjs --wait` is step 2.
import { spawnSync } from 'node:child_process';
import { ATTEMPTS, REPO, WAITS_MS, attemptVerdict, finalLine } from './pr-merge-lib.mjs';

const args = process.argv.slice(2);
const pr = args.length === 1 && /^\d+$/.test(args[0]) ? args[0] : null;
if (!pr) {
  console.error('usage: node .claude/scripts/pr-merge.mjs <pr-number>');
  process.exit(2);
}

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const gh = (ghArgs) => spawnSync('gh', ghArgs, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

// 'OPEN', 'MERGED', 'CLOSED', or null when it could not be read.
function readState() {
  const r = gh(['pr', 'view', pr, '--repo', REPO, '--json', 'state']);
  if (r.status !== 0) return null;
  try {
    const state = JSON.parse(r.stdout).state;
    return ['OPEN', 'MERGED', 'CLOSED'].includes(state) ? state : null;
  } catch {
    return null;
  }
}

let outcome = 'RETRY';
let why = '';
let attempt = 0;
while (attempt < ATTEMPTS && outcome === 'RETRY') {
  if (attempt > 0) {
    console.log(`#${pr}: attempt ${attempt} - ${why}; trying again in ${WAITS_MS[attempt - 1] / 1000}s`);
    sleep(WAITS_MS[attempt - 1]);
  }
  attempt += 1;
  const before = readState();
  if (before === 'MERGED') { outcome = 'MERGED'; why = attempt === 1 ? 'already merged before this run' : 'merged by an earlier attempt'; break; }
  if (before === 'CLOSED') { outcome = 'REFUSED'; why = 'the pull request is closed, not merged'; break; }
  if (before === null) { why = 'the state could not be read, so no merge call was made'; continue; }
  const r = gh(['pr', 'merge', pr, '--merge', '--repo', REPO]);
  ({ outcome, why } = attemptVerdict({ status: r.status ?? 1, output: `${r.stdout ?? ''}\n${r.stderr ?? ''}${r.error ? `\n${r.error.message}` : ''}`, state: readState() }));
}

const { code, line } = finalLine(pr, outcome, why, attempt);
console.log(line);
process.exit(code);
