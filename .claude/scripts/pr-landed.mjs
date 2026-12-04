#!/usr/bin/env node
// pr-landed.mjs - has this pull request merged, and has its merge deployed?
//
//   node .claude/scripts/pr-landed.mjs <pr>          read once
//   node .claude/scripts/pr-landed.mjs <pr> --wait   poll the Pages run, up to two minutes
//
// Prints two lines at most and exits 0 only for MERGED and deployed: the merge
// commit's `Cloudflare Pages` check-run is completed/success, or a later commit
// on main that contains it has one (CARRIED, below). Exit 1 is "not yet" (the
// pull request is open, or neither has deployed); exit 2 is "could not read",
// which is not a pass.
//
// CARRIED. A Pages build publishes the whole repo root at its commit, so a
// later production deployment of main ships this merge whatever its own
// check-run says: failed, pending for good, or absent. On 2026-12-03 the
// deployment of PR 2388 failed at initialize ('unable to submit build job'),
// its check-run went on reading in_progress after PR 2389 had merged and
// deployed main, and the plan driver wrote BLOCKED. ONLY MAIN'S FIRST-PARENT
// CHAIN COUNTS: a commit that reached main as a second parent was built as a
// branch preview, and its success says nothing about the site, though it can
// contain the merge (any branch started from it does).
//
// WHY IT EXISTS. `ship-pr` steps 8 and 9 answer this with two `gh` calls and a
// `--jq` filter. A `pr-worker` agent cannot run that shape: its `gh` calls are
// refused when they carry `--jq`, `$(...)`, a pipe or `;`, so every row of the
// 2026-10-12 trial wrote its own throwaway node filter for the same question.
//
// FILTERED TO THE PAGES RUN, for the reason `scripts/deploy-sweep.mjs` gives
// above its own query: another workflow posts check-runs to main too.
//
// `--wait` DOES NOT WAIT FOR CI. It waits only for the Pages build of a commit
// that has already merged, which takes 20-35 seconds. A build that a later
// merge overtook stays pending for good (`ship-pr` -> "The deploy is not
// guaranteed") and passes as soon as that later commit has deployed; two
// minutes of pending with nothing later is reported as pending, and
// `node scripts/deploy-sweep.mjs` is the tool that tells slow from wedged.
import { execFileSync } from 'node:child_process';

const REPO = 'NateGrey0130/nates-workshop';

const args = process.argv.slice(2);
const wait = args.includes('--wait');
const pr = args.find((a) => /^\d+$/.test(a));
if (!pr) {
  console.error('usage: node .claude/scripts/pr-landed.mjs <pr-number> [--wait]');
  process.exit(2);
}

const gh = (ghArgs) => JSON.parse(
  execFileSync('gh', ghArgs, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }));

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

let view;
try {
  view = gh(['pr', 'view', pr, '--repo', REPO, '--json', 'state,mergeCommit,statusCheckRollup']);
} catch (err) {
  console.error(`PR ${pr}: unreadable - ${String(err.message).split('\n')[0]}`);
  process.exit(2);
}

if (view.state !== 'MERGED') {
  const checks = (view.statusCheckRollup || [])
    .map((c) => `${c.name || c.context}=${c.conclusion || c.state || c.status || 'pending'}`)
    .join(' ');
  console.log(`PR ${pr}: ${view.state}`);
  console.log(`checks: ${checks || 'none reported'}`);
  process.exit(1);
}

const sha = view.mergeCommit.oid;
const OK = 'completed/success';
const pagesState = (commit) => {
  const runs = gh(['api', `repos/${REPO}/commits/${commit}/check-runs`]).check_runs
    .filter((r) => r.name === 'Cloudflare Pages');
  return runs.length === 0 ? 'NO RUN' : `${runs[0].status}/${runs[0].conclusion ?? 'pending'}`;
};

// The commits main has been at since this merge, oldest first. Found by
// following FIRST parents down from the tip; the list GitHub returns also holds
// the branch commits, which are skipped over. Empty if the merge is the tip.
const mainSince = () => {
  const parents = new Map();
  let at;
  const later = [];
  for (let page = 1; page <= 5; page += 1) {
    const commits = gh(['api', `repos/${REPO}/commits?sha=main&per_page=100&page=${page}`]);
    for (const c of commits) parents.set(c.sha, c.parents[0]?.sha);
    at ??= commits[0]?.sha;
    while (at !== sha && parents.has(at)) {
      later.unshift(at);
      at = parents.get(at);
    }
    if (at === sha) return later;
    if (commits.length < 100) break;
  }
  // Not an empty answer: the walk never met the merge, so nothing was compared.
  throw new Error(`${sha.slice(0, 8)} not found on main's first-parent chain`);
};

let pages;
let carrier;
const deadline = Date.now() + 120000;
for (;;) {
  try {
    pages = pagesState(sha);
    carrier = pages === OK ? undefined : mainSince().find((c) => pagesState(c) === OK);
  } catch (err) {
    console.error(`PR ${pr}: MERGED ${sha.slice(0, 8)}, deploy unreadable - ${String(err.message).split('\n')[0]}`);
    process.exit(2);
  }
  if (pages === OK || carrier || !wait || Date.now() > deadline) break;
  // A conclusion other than success will not change by waiting for it.
  if (pages.startsWith('completed/')) break;
  sleep(10000);
}

console.log(`PR ${pr}: MERGED ${sha.slice(0, 8)}`);
console.log(carrier ? `Pages: ${pages}, carried by ${carrier.slice(0, 8)}, a later main commit that deployed` : `Pages: ${pages}`);
process.exit(pages === OK || carrier ? 0 : 1);
