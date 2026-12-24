// The green gate in front of a production apply (scripts/d1-gate-lib.mjs).
//
// Data reaches production before the merge, and since 2026-12-23 a plan's worker
// applies it with no one asked, so "the required checks passed" has to be true
// at the apply and not only at the merge. The gate's git and gh calls live in
// d1-apply.mjs and no suite runs a --remote path; what is held here is every
// decision made on their answers, and that the script asks before it writes.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot, check, section, wantSection } from '../harness.mjs';
import { REQUIRED_CHECKS, bookmarkFrom, gateRefusal } from '../../../../scripts/d1-gate-lib.mjs';

const SECTIONS = ['A production apply waits for green checks'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

  section('A production apply waits for green checks');

  const f = (o = {}) => ({ file: 'apps/character-creator/db/~900-x.sql', disk: 'aaa', head: 'aaa', main: null, ...o });
  const green = REQUIRED_CHECKS.map((name) => ({ name, status: 'COMPLETED', conclusion: 'SUCCESS', startedAt: '2026-01-01T00:00:00Z' }));
  const pr = (checks) => ({ number: 7, checks });
  const ask = (files, p) => gateRefusal({ files, pr: p, head: 'c0ffee00c0ffee00' });
  const swap = (name, o) => green.map((c) => (c.name === name ? { ...c, ...o } : c));

  check('a green pull request at this commit lets the file through', ask([f()], pr(green)) === null);
  check('a file already on main needs no pull request', ask([f({ main: 'aaa' })], null) === null);
  check('a file edited since main does', ask([f({ main: 'bbb' })], null) !== null);
  check('no pull request at this commit is refused', /no open pull request/.test(ask([f()], null) ?? ''));
  check('a file changed after the commit is refused', /not committed/.test(ask([f({ disk: 'zzz' })], pr(green)) ?? ''));
  check('a file git cannot hash is refused', /not committed/.test(ask([f({ disk: null, head: null })], pr(green)) ?? ''));
  check('one unread file among good ones refuses the whole call', ask([f({ main: 'aaa' }), f({ head: null })], pr(green)) !== null);
  for (const name of REQUIRED_CHECKS) {
    check(`a red ${name} is refused by name`, (ask([f()], pr(swap(name, { conclusion: 'FAILURE' }))) ?? '').includes(`${name} failure`));
    check(`a missing ${name} is refused`, (ask([f()], pr(green.filter((c) => c.name !== name))) ?? '').includes(`${name} not reported`));
  }
  check('a running check is refused', /regression in_progress/.test(ask([f()], pr(swap('regression', { status: 'IN_PROGRESS', conclusion: '' }))) ?? ''));
  const again = { name: 'smoke', status: 'COMPLETED', startedAt: '2026-01-02T00:00:00Z' };
  check('a green re-run replaces the red run before it',
    ask([f()], pr([{ ...again, conclusion: 'SUCCESS' }, ...swap('smoke', { conclusion: 'FAILURE' })])) === null);
  check('a red re-run replaces the green run before it', ask([f()], pr([{ ...again, conclusion: 'FAILURE' }, ...green])) !== null);
  check('Marvel book text, which no pull request may carry, is let through',
    ask([f({ file: '.cache/msh/books/ma1/book-text.sql', head: null })], null) === null);
  check('no other untracked file is', ask([f({ file: '.cache/other/x.sql', head: null })], null) !== null);

  check('the bookmark is read past npx notices', bookmarkFrom('npm notice run npx\n{\n  "bookmark": "0001-ab"\n}') === '0001-ab');
  check('no bookmark reads as none', bookmarkFrom('Authentication error') === null);

  const src = readFileSync(join(repoRoot, 'scripts', 'd1-apply.mjs'), 'utf8');
  const gate = src.indexOf('gateRefusal({ files: readings');
  const mark = src.indexOf("'time-travel', 'info'");
  const write = src.indexOf("'d1', 'execute', binding");
  check('d1-apply asks the gate, then prints the restore point, then writes', gate > 0 && gate < mark && mark < write);
}
