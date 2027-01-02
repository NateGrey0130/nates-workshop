// The examples in the class-import skill's reference, which an importer copies.
//
// Every ```yaml fence in reference/frontmatter.md is put in a minimal class and
// read by the real parser. Most fences are top-level keys and need only the
// `## Required` fence's five. A fence that opens part-way down a block is named
// in FRAGMENTS with the key it belongs under, and a shape the prose shows with
// stand-in names is named there with the one error those names cause.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseClassMarkdown } from '../../js/parser.js';
import { check, repoRoot, section, wantSection } from '../harness.mjs';

const SECTIONS = [
  'The class-import reference examples parse',
  'The reference gear stub names the columns the code writes',
];

// Keyed on the fence's first line, so an edit above it moves nothing here.
// `under`: the key whose block the fence continues.
// `refused`: why the parser must still refuse it, and the only error it may give.
const FRAGMENTS = [
  { first: '  saves:', under: 'bonuses:' },
  { first: '  - { name: "Strain (76-82): African Lion"', under: 'special_abilities:' },
  { first: '  - { name: "Damage Capacity (71-80): M.D.C. Being"', under: 'special_abilities:' },
  { first: '  - { choose: 1, at_levels: [1, 3, 6, 9, 12, 15]', under: 'special_abilities:' },
  { first: '  - name: "Mystic Martial Art Power: ..."', under: 'special_abilities:' },
  {
    first: '  - { rolls: 2, from: ["Feature (01-07): Rat Tail"', under: 'special_abilities:',
    refused: { why: 'it elides the rest of the table, so its bands do not cover 01-00', error: /bands that cover 01-00/ },
  },
  {
    first: '  - id: stage-b', under: 'variants:',
    refused: { why: 'it names a stand-in for a skill of the parent class', error: /names "<a parent skill>", which this class does not grant/ },
  },
];

const keyOf = (line) => line.match(/^([a-z_]+):/)?.[1];

function yamlFences(text) {
  const fences = [];
  let open = null;
  let heading = '';
  text.split(/\r?\n/).forEach((line, i) => {
    if (open) {
      if (line.trim() === '```') { fences.push(open); open = null; } else open.body.push(line);
    } else if (line.trim() === '```yaml') {
      open = { line: i + 1, heading, body: [] };
    } else if (/^#+ /.test(line)) {
      heading = line;
    }
  });
  return fences;
}

// The column list of the one INSERT that stubs a gear row.
const gearStubColumns = (text) => text
  .match(/INSERT OR IGNORE INTO gear \(([^)]+)\)/)?.[1].split(',').map((c) => c.trim()) ?? [];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

  const reference = join(repoRoot, '.claude', 'skills', 'class-import', 'reference');

  section('The class-import reference examples parse');
  {
    const text = readFileSync(join(reference, 'frontmatter.md'), 'utf8');
    const fences = yamlFences(text);
    // Counted a second way, so a fence the reader above walks past is not
    // skipped in silence.
    const opened = (text.match(/```ya?ml/g) || []).length;
    check('every yaml fence in frontmatter.md is read', fences.length > 0 && fences.length === opened,
      `${opened} opened, ${fences.length} read`);

    const required = fences.find((f) => f.heading === '## Required')?.body ?? [];
    const parse = (body) => parseClassMarkdown(
      ['---', ...body, '---', '', '## Lore', '', 'x', ''].join('\n'));
    check('the Required example is a class on its own', parse(required).ok, parse(required).errors.join('; '));

    for (const f of fences) {
      const fragment = FRAGMENTS.find((x) => f.body[0]?.startsWith(x.first));
      // A key the fence states itself is taken from the fence.
      const own = new Set(f.body.map(keyOf).filter(Boolean));
      const { ok, errors } = parse([
        ...required.filter((l) => !own.has(keyOf(l))),
        ...(fragment ? [fragment.under] : []),
        ...f.body,
      ]);
      const where = `frontmatter.md:${f.line} (${f.heading.replace(/^#+ /, '')})`;
      if (fragment?.refused) {
        check(`${where} is refused only because ${fragment.refused.why}`,
          errors.length > 0 && errors.every((e) => fragment.refused.error.test(e)),
          errors.join('; ') || 'it parses now, so drop its `refused`');
      } else {
        check(`${where} parses`, ok, errors.join('; '));
      }
    }

    for (const x of FRAGMENTS) {
      const found = fences.filter((f) => f.body[0]?.startsWith(x.first)).length;
      check(`one fence still opens with ${x.first.trim()}`, found === 1, `${found} found`);
    }
  }

  section('The reference gear stub names the columns the code writes');
  {
    const code = gearStubColumns(readFileSync(
      join(repoRoot, 'functions', 'api', 'character-creator', '_lib', 'catalog.js'), 'utf8'));
    const skeleton = gearStubColumns(readFileSync(join(reference, 'data-script.sql'), 'utf8'));
    check('catalog.js has a gear stub to compare with', code.length > 0);
    const missing = code.filter((c) => !skeleton.includes(c));
    check('data-script.sql names every column of it', missing.length === 0, `missing: ${missing.join(', ')}`);
  }
}
