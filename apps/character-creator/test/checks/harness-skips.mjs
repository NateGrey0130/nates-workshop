// A check that did not run is not a check that passed. Until 2026-12-29 the
// shared harness had no word for the difference, so a suite whose cache was
// missing recorded `check('... skipped ...', true)`: a pass, printed only under
// --verbose, and the summary line said nothing of what it had not looked at.
//
// skip() and skipTotals() in shared/test/harness.mjs are the word for it. Each
// case here runs a tiny suite of its own in a child process, because the
// harness counts in module state and this run's counts are not to be touched.

import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { check, repoRoot, section, wantSection } from '../harness.mjs';

const SECTIONS = ['The test harness counts a skipped check as skipped'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

  section('The test harness counts a skipped check as skipped');
  const dir = fs.mkdtempSync(join(tmpdir(), 'harness-skips-'));
  try {
    const harness = pathToFileURL(join(repoRoot, 'shared', 'test', 'harness.mjs')).href;
    // A parent run under --verbose must not make the child verbose: that a skip
    // prints WITHOUT it is one of the things asserted.
    const env = { ...process.env };
    delete env.WORKSHOP_VERBOSE;
    let n = 0;
    // `h` is the whole namespace, so a missing export throws in the child and
    // reads here as an exit code, never as a crash of this suite.
    const suite = (body, args = []) => {
      const file = join(dir, `suite-${++n}.mjs`);
      fs.writeFileSync(file, [
        `import * as h from ${JSON.stringify(harness)};`,
        'const { section, check, summary, skip, skipTotals } = h;',
        body,
        'const returned = summary();',
        "if (skipTotals) console.error('RESULT ' + JSON.stringify({ returned, totals: skipTotals() }));",
        'process.exit(returned === 0 ? 0 : 1);',
      ].join('\n'));
      const r = spawnSync(process.execPath, [file, ...args], { encoding: 'utf8', timeout: 30000, env });
      const result = /^RESULT (.*)$/m.exec(r.stderr);
      return {
        code: r.status, out: r.stdout, said: `exit ${r.status}: ${r.stdout}${r.stderr}`.trim(),
        lines: r.stdout.split('\n'), ...(result ? JSON.parse(result[1]) : {}),
      };
    };
    const totals = (r, gates, checks) => r.totals?.gates === gates && r.totals?.checks === checks;

    const one = suite("section('alpha');\ncheck('a', true);\nskip('needs the cache', 3);");
    check('a suite with a skip still passes', one.code === 0 && one.returned === 0, one.said);
    check('its summary line counts the check that ran, then the three that did not',
      one.lines.includes('SMOKE TEST PASSED (1 checks in 1 sections), 3 checks skipped behind 1 gate'), one.said);
    check('the skip prints its label without --verbose, and the passing check does not',
      one.lines.some((l) => /^\s*skip .*needs the cache/.test(l)) && !one.out.includes('ok  a'), one.said);
    check('skipTotals() returns the gates and the checks behind them', totals(one, 1, 3), one.said);

    const two = suite("section('alpha');\nskip('one');\nskip('two', 4);\nsection('beta');\ncheck('b', false);\ncheck('c', true);");
    check('a skip never joins the failures or the checks, and a failing line counts skips too',
      two.code === 1 && two.returned === 1
      && two.lines.includes('SMOKE TEST FAILED (1 of 2 checks), 5 checks skipped behind 2 gates'), two.said);
    check('a skip with no count stands for one check', totals(two, 2, 5), two.said);

    const beta = suite("section('alpha');\nskip('out of scope', 3);\nsection('beta');\ncheck('b', true);\nskip('in scope');",
      ['--section', 'beta']);
    check('a skip in a section --section filtered out is neither printed nor counted',
      beta.code === 0 && totals(beta, 1, 1) && !beta.out.includes('out of scope')
      && beta.lines.includes('PARTIAL SMOKE PASSED (1 checks in 1 sections), 1 check skipped behind 1 gate'
        + ' \u2014 --section beta; the merge gate is the flagless run'), beta.said);

    // Whole output, not a match: the line a pull request quotes does not move
    // for a suite that skips nothing.
    const plain = suite("section('alpha');\ncheck('a', true);");
    check('a suite with no skip prints what it always printed, byte for byte',
      plain.code === 0 && plain.out === '\nalpha\n\nSMOKE TEST PASSED (1 checks in 1 sections)\n', JSON.stringify(plain.out));
    const plainRed = suite("section('alpha');\ncheck('a', false);");
    check('and so does a failing one',
      plainRed.code === 1 && plainRed.out === '\nalpha\n\nSMOKE TEST FAILED (1 of 1 checks)\n', JSON.stringify(plainRed.out));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
