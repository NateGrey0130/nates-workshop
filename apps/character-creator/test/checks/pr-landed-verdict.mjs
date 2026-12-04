// .claude/scripts/pr-landed.mjs is step 2 of a plan driver's merge, and anything
// but exit 0 there stops the plan. A wrong no halts every remaining row until a
// person clears it; a wrong yes builds the next row on a merge that is not on
// the site. It is run here as the driver runs it, with `gh` answered from a
// fixture by a module loaded ahead of the script.
//
// The case that started this: PR 2388 on 2026-12-03. Its deployment failed at
// initialize, its check-run went on reading in_progress, and it still read "not
// yet" after PR 2389 had merged and deployed main with 2388's commit under it.

import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { check, repoRoot, section, wantSection } from '../harness.mjs';

const SECTIONS = ['pr-landed.mjs: a merge a later deploy of main carried has landed'];

// Replaces execFileSync before the script imports it. A call the fixture has no
// answer for throws, as a failed `gh` does.
const STUB = `
import cp from 'node:child_process';
import { readFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
const world = JSON.parse(readFileSync(new URL('./world.json', import.meta.url), 'utf8'));
cp.execFileSync = (cmd, args) => {
  if (cmd !== 'gh') throw new Error('unexpected command ' + cmd);
  if (args[0] === 'pr') return JSON.stringify(world.view);
  const runs = args[1].match(/commits\\/([^/?]+)\\/check-runs$/);
  if (runs && world.runs[runs[1]]) return JSON.stringify({ check_runs: world.runs[runs[1]] });
  if (/\\/commits\\?sha=main&per_page=100&page=1$/.test(args[1]) && world.commits) return JSON.stringify(world.commits);
  throw new Error('HTTP 502 for ' + args[1]);
};
syncBuiltinESMExports();
`;

export function run() {
  if (!SECTIONS.some(wantSection)) return;

  section('pr-landed.mjs: a merge a later deploy of main carried has landed');
  const dir = fs.mkdtempSync(join(tmpdir(), 'pr-landed-'));
  try {
    fs.writeFileSync(join(dir, 'stub.mjs'), STUB);
    const script = join(repoRoot, '.claude', 'scripts', 'pr-landed.mjs');
    const pages = (conclusion) => [
      // Another workflow's success on the same commit is not a deployment.
      { name: 'check-recent-deploys', status: 'completed', conclusion: 'success' },
      { name: 'Cloudflare Pages', status: conclusion ? 'completed' : 'in_progress', conclusion },
    ];
    const commit = (sha, ...parents) => ({ sha, parents: parents.map((p) => ({ sha: p })) });
    const MERGE = 'aaaa1111';
    // As GitHub lists main, tip first: a later merge, the head of its branch
    // (which was cut from MERGE, so it contains it), then MERGE itself.
    const commits = [commit('bbbb2222', MERGE, 'cccc3333'), commit('cccc3333', MERGE), commit(MERGE, 'dddd4444', 'eeee5555')];
    const landed = (runs, list = commits, args = []) => {
      fs.writeFileSync(join(dir, 'world.json'), JSON.stringify(
        { view: { state: 'MERGED', mergeCommit: { oid: MERGE } }, commits: list, runs }));
      const r = spawnSync(process.execPath, ['--import', pathToFileURL(join(dir, 'stub.mjs')).href, script, '2388', ...args],
        { encoding: 'utf8', timeout: 30000 });
      return { code: r.status, out: `${r.stdout}${r.stderr}`.trim() };
    };
    const is = (name, got, code, pattern) =>
      check(name, got.code === code && pattern.test(got.out), `exit ${got.code}: ${got.out}`);

    is('its own successful deployment lands it',
      landed({ [MERGE]: pages('success') }), 0, /Pages: completed\/success$/);
    is('a pending deployment under a later success on main has landed, and names the carrier',
      landed({ [MERGE]: pages(null), bbbb2222: pages('success') }, commits, ['--wait']), 0,
      /Pages: in_progress\/pending, carried by bbbb2222/);
    is('a failed deployment under a later success on main has landed',
      landed({ [MERGE]: pages('failure'), bbbb2222: pages('success') }), 0, /completed\/failure, carried by bbbb2222/);
    is('a merge with no Pages run of its own is carried the same way',
      landed({ [MERGE]: [], bbbb2222: pages('success') }), 0, /NO RUN, carried by bbbb2222/);
    is('a branch preview that contains the merge carries nothing',
      landed({ [MERGE]: pages(null), bbbb2222: pages(null), cccc3333: pages('success') }), 1, /Pages: in_progress\/pending$/);
    is('a later deployment that failed carries nothing',
      landed({ [MERGE]: pages('failure'), bbbb2222: pages('failure') }), 1, /Pages: completed\/failure$/);
    is('a failed merge that is still the tip of main has not landed',
      landed({ [MERGE]: pages('failure'), dddd4444: pages('success') }, commits.slice(2)), 1, /Pages: completed\/failure$/);
    is('a main that cannot be listed is unreadable, not landed and not "not yet"',
      landed({ [MERGE]: pages(null) }, null), 2, /deploy unreadable - HTTP 502/);
    is('a merge missing from main\'s first-parent chain is unreadable',
      landed({ [MERGE]: pages(null), bbbb2222: pages('success') }, [commit('bbbb2222', 'ffff6666')]), 2,
      /not found on main's first-parent chain/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
