// A smoke run leaves the developer's local D1 alone. Until 2026-12-31 every
// flagless run applied db/schema.sql twice and db/schema-tools.sql once to the
// shared database under .wrangler/state (or $WORKSHOP_LOCAL_D1). `--local`
// accumulates, so running the tests changed what the next query there read.
//
// checks/environment.mjs is the module that spawns wrangler, and it builds a
// scratch database now, the way regression.mjs always has. This reads its
// source as text, so it costs no spawn and holds in CI, where there is no local
// database to be written to and the mistake would never show.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { appDir, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Smoke writes to a scratch database only'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

  section('Smoke writes to a scratch database only');
  // Whole-line comments go first: one that quotes a call is not a call.
  const src = readFileSync(join(appDir, 'test', 'checks', 'environment.mjs'), 'utf8')
    .replace(/^[ \t]*\/\/.*$/gm, '');
  const calls = [...src.matchAll(/\[\s*'d1',\s*'execute'[^\]]*\]/g)].map((m) => m[0].replace(/\s+/g, ' '));
  // A call spelled some other way would not be read above, so the two counts
  // are held together.
  const mentions = (src.match(/['"`]execute['"`]/g) || []).length;
  check('every d1 execute call in environment.mjs can be read here',
    calls.length > 0 && calls.length === mentions, `${mentions} mentions, ${calls.length} readable`);

  const toScratch = (c) => /'--persist-to', scratch\b/.test(c);
  const applies = calls.filter((c) => c.includes("'--file'") && c.includes("'db/schema"));
  check('it applies the schema files somewhere', applies.length > 0);
  const shared = applies.filter((c) => !toScratch(c));
  check('every schema file it applies goes to the scratch database', shared.length === 0,
    `${shared.length} of ${applies.length} go to the shared one: ${shared.join(' | ')}`);
  // wrangler creates a database it is asked to read and does not find, so a
  // read is a write too.
  const others = calls.filter((c) => !applies.includes(c) && !toScratch(c));
  check('and so does every other d1 execute call', others.length === 0, others.join(' | '));
  check('the scratch database is a directory made for the run',
    /\bconst scratch = mkdtempSync\(/.test(src), 'no `const scratch = mkdtempSync(` in environment.mjs');
}
