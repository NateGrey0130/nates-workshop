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
import * as gateLib from '../../../../scripts/d1-gate-lib.mjs';

const SECTIONS = ['A production apply waits for green checks', 'A recorded migration is not applied twice'];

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

  section('A recorded migration is not applied twice');

  // Through the namespace, so a lib without the function fails these checks
  // instead of stopping the whole suite at load. `undefined` is no answer: it is
  // neither a refusal nor the null that lets a file through.
  const twice = (files, recorded, extra = {}) => gateLib.recordedRefusal?.({ files, recorded, ...extra });
  const refused = (r, name) => typeof r === 'string' && r.includes(name);
  const old = 'db/migrations/058-campaign-system-third-game.sql';
  const ledger = new Set(['058-campaign-system-third-game.sql', '087-msh-book-text.sql', '039-filament-forge.sql', 'x.sql']);

  check('a recorded migration is refused by name', refused(twice([old], ledger), '058-campaign-system-third-game.sql'));
  check('the refusal says nothing overrides it', /no override/i.test(twice([old], ledger) ?? ''));
  check('no argument overrides it', refused(twice([old], ledger,
    { allowRecorded: true, allowNumber: true, allowUnchecked: true, skipPreflight: true, force: true }), '058-'));
  for (const file of ['db/migrations/marvel/087-msh-book-text.sql', 'db/migrations/tools/039-filament-forge.sql']) {
    check(`so is a recorded ${file.split('/')[2]} migration`, refused(twice([file], ledger), file));
  }
  check('a Windows spelling of the path is the same migration',
    refused(twice(['C:\\repo\\DB\\Migrations\\058-Campaign-system-third-game.sql'], ledger), '058-'));
  check('one recorded migration among new files refuses the whole call',
    refused(twice(['db/migrations/900-new.sql', old], ledger), '058-'));
  check('an unrecorded migration is let through', twice(['db/migrations/900-new.sql'], ledger) === null);
  check('a recorded data script is let through', twice(['apps/character-creator/db/x.sql'], ledger) === null);
  check('a ledger that could not be read refuses a migration', refused(twice(['db/migrations/900-new.sql'], null), '900-new.sql'));
  check('and does not stop a data script', twice(['apps/character-creator/db/x.sql'], null) === null);

  const checkEnds = src.indexOf("console.log('\\nNothing was applied.');");
  const asked = src.indexOf('recordedRefusal({ files');
  check('d1-apply asks the ledger after --check has left, before the restore point and the first write',
    checkEnds > 0 && asked > checkEnds && asked < mark && mark < write);
  check('d1-apply stops on that answer under --remote', /if \(why && remote\) die\(/.test(src));
  check('d1-apply parses no flag that overrides it', !src.includes('--allow-recorded'));
}
