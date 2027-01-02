// What this repo says about itself, checked against what it is.
//
// Counts in prose, the scripts file map, the data-script and migration tables,
// the skill list and the shared-path bullet in CLAUDE.md, the file-size table in
// docs/known-limitations.md and the paragraph under it. Every one of these was
// prose once, and every one went stale - which is why they are assertions now
// rather than sentences.
//
// Split out of smoke.mjs unchanged. Node loads this natively, so a check file
// costs nothing at runtime: the no-build-step rule that keeps the PAGE scripts
// whole does not reach a script only Node ever runs.

import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { appDir, repoRoot, check, section, wantSection, appPath } from '../harness.mjs';
import { CHARACTER_JSON_COLUMNS } from '../../../../functions/api/character-creator/_lib/character-json.js';
import { VARIANT_OVERRIDES, parseClassMarkdown } from '../../js/parser.js';
import { ownerOf } from '../../../../scripts/groups.mjs';

// Declared so a --section run can skip the module without reading it.
const SECTIONS = ['Documented counts'];

// Lines of a doc that tell the reader to apply SQL with a hand-typed
// `wrangler d1 execute` instead of scripts/d1-apply.mjs. Two shapes:
//   file   - the command itself carries --file, continuation lines joined
//   manual - a sentence calls applying a migration or the schema a manual
//            `wrangler d1 execute`. Read per sentence, because prose wraps. A
//            sentence that forbids the command ("never with ...") is not one.
// A `--command` query is neither. Returns [{ line, shape }], line 1-based.
function rawD1Applies(text) {
  const lines = text.split(/\r?\n/);
  const hits = [];
  for (let i = 0; i < lines.length; i++) {
    const at = i;
    let command = lines[i];
    while (/\\\s*$/.test(command) && i + 1 < lines.length) command = command.replace(/\\\s*$/, ' ') + lines[++i];
    if (/wrangler d1 execute\b.*\s--file\b/.test(command)) hits.push({ line: at + 1, shape: 'file' });
  }
  const FORBIDS = /\b(?:never|not|rather than|instead of)\b[^,;:]*?wrangler d1 execute/gi;
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const start = i;
    while (i + 1 < lines.length && lines[i + 1].trim()) i++;
    const para = lines.slice(start, i + 1).join('\n');
    let offset = 0;
    for (const sentence of para.split(/(?<=[.!?][*`)]*\s)/)) {
      const said = sentence.replace(FORBIDS, '');
      const at = sentence.search(/wrangler\s+d1\s+execute/);
      if (at >= 0 && /wrangler\s+d1\s+execute/.test(said)
          && /\b(?:manual(?:ly)?|by\s+hand|hand-typed)\b/i.test(said) && /\b(?:migrations?|schema)\b/i.test(said)) {
        hits.push({ line: start + 1 + para.slice(0, offset + at).split('\n').length - 1, shape: 'manual' });
      }
      offset += sentence.length;
    }
  }
  return hits;
}

export function run() {
  if (!SECTIONS.some(wantSection)) return;

  section('Documented counts');
  {
    const readme = readFileSync(join(appDir, 'README.md'), 'utf8');
    // Chapters these checks read moved to docs/ when the README was split.
    // Each names the FILE it moved to rather than reading README plus docs/ as
    // one corpus: a corpus read keeps passing when the section it was written for
    // disappears, because some other page still happens to contain the word.
    // Naming the file is what keeps the check failing for the right reason.
    const doc = (name) => readFileSync(join(appDir, 'docs', name), 'utf8');
    const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
      nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
      sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30,
      forty: 40, fifty: 50 };
    // Hyphenated compounds sum their parts, so 'twenty-one' does not have to be
    // listed and neither does the count after it. Before this, the capture group
    // stopped at the hyphen and 'Twenty-one tables' read as one table - which the
    // check then reported as a documentation drift rather than as its own bug.
    const num = (word) => {
      const parts = String(word).toLowerCase().split('-');
      if (parts.every((p) => p in WORDS)) return parts.reduce((n, p) => n + WORDS[p], 0);
      return Number(word);
    };

    const cols = readme.match(/`characters` stores (\w+) JSON columns/);
    check('README states the character JSON column count',
      !!cols, 'the sentence itself has changed shape');
    check('and it matches CHARACTER_JSON_COLUMNS',
      cols && num(cols[1]) === CHARACTER_JSON_COLUMNS.length,
      cols ? `README says ${cols[1]} (${num(cols[1])}), code has ${CHARACTER_JSON_COLUMNS.length}` : '');

    // Every JSON column needs a row in the data-model table, or a reader learns
    // the count is 8 and then finds 7 described.
    const missing = CHARACTER_JSON_COLUMNS.filter((c) => !readme.includes('| `' + c + '` |'));
    check('every JSON column has a row in the data-model table',
      missing.length === 0, missing.join(', '));

    // The variant override list is a closed set the README spells out. It had
    // already gained `starting_money` and `skill_overrides` without the prose
    // noticing, so the README claimed a variant could do less than it can.
    // Every key is enumerated in one passage under `Classes that come in
    // stages`, so the file that chapter moved to is the exact place to ask.
    const leveling = doc('leveling.md');
    const unlisted = VARIANT_OVERRIDES.filter((k) => !leveling.includes('`' + k + '`'));
    check('docs/leveling.md names every VARIANT_OVERRIDES key',
      unlisted.length === 0, unlisted.join(', '));

    // The migration table had listed 001-009 while 017 was on disk — and the same
    // page discussed 011 and 012 further down, so it was provably stale in place.
    // The one table covers all three databases, so the group folders
    // (db/migrations/marvel/, db/migrations/tools/) are read with it.
    const migDir = join(appDir, '..', '..', 'db', 'migrations');
    const operations = doc('operations.md');
    const undocumented = readdirSync(migDir, { withFileTypes: true })
      .flatMap((e) => (e.isDirectory() ? readdirSync(join(migDir, e.name)) : [e.name]))
      .filter((f) => f.endsWith('.sql'))
      .filter((f) => !operations.includes('`' + f + '`'));
    check('every migration has a row in the docs/operations.md table',
      undocumented.length === 0, undocumented.join(', '));

    // The migration table sent a reader to a Marvel migration by a number that
    // belongs to another database's file: the three databases share one sequence,
    // so a wrong number usually exists somewhere. "migration NNN in
    // `db/migrations/<group>/`" is held to that directory, and the file has to
    // hold the `<group>_` table the same sentence names, when it names one.
    {
      const wrongNumbers = (text) => [...text.matchAll(/(?:`([a-z_]+)`, )?migration (\d{3})\s+in\s+`db\/migrations\/([a-z]+)\/`/g)]
        .filter(([, table, number, group]) => {
          const dir = join(migDir, group);
          const file = readdirSync(dir).find((f) => f.startsWith(`${number}-`) && f.endsWith('.sql'));
          return !file || (table && !new RegExp(`CREATE TABLE IF NOT EXISTS ${table}\\b`).test(readFileSync(join(dir, file), 'utf8')));
        }).map((m) => m[0]);
      const pages = readdirSync(join(appDir, 'docs')).filter((f) => f.endsWith('.md'));
      const cases = [
        ['a number the directory lacks', '`msh_heroes`, migration 090 in `db/migrations/marvel/`', 1],
        ['a number that is another table\'s file', '`msh_heroes`, migration 089 in `db/migrations/marvel/`', 1],
        ['the right number', '`msh_heroes`, migration 082 in `db/migrations/marvel/`', 0],
      ];
      const misread = cases.filter(([, text, want]) => wrongNumbers(text).length !== want).map(([name]) => name);
      check('the group-migration rule catches a missing number and another table\'s number',
        misread.length === 0, misread.join('; '));
      const wrong = pages.flatMap((f) => wrongNumbers(doc(f)).map((w) => `docs/${f}: ${w}`));
      check('every migration a doc places in a group\'s directory is there, under that number',
        pages.length > 0 && wrong.length === 0, wrong.join('; '));
    }

    // What the docs say about a SECOND run. operations.md and the schema-change
    // skill both called one safe, and it is not: a migration that rebuilds a
    // table by naming its columns drops every later column without an error, and
    // schema.sql errors on a database that lacks migration 049.
    {
      const flat = (s) => s.replace(/\s+/g, ' ');
      const skill = readFileSync(join(repoRoot, '.claude', 'skills', 'schema-change', 'SKILL.md'), 'utf8');
      const rule = readFileSync(join(repoRoot, '.claude', 'rules', 'd1-schema.md'), 'utf8');
      const unsafe = [];
      for (const [name, text] of [['operations.md', operations], ['schema-change/SKILL.md', skill]]) {
        if (/safe to re-run regardless/i.test(flat(text))) unsafe.push(`${name}: a migration is called safe to re-run`);
        if (/schema\.sql` is safe to re-run/i.test(flat(text))) unsafe.push(`${name}: schema.sql is called safe to re-run`);
        const row = text.split(/\r?\n/).find((l) => /^\| `db\/schema\.sql` \|/.test(l));
        if (!row) unsafe.push(`${name}: no db/schema.sql row in its new/existing table`);
        else if (/harmless/i.test(row) || !/up to date with its migrations/i.test(row)) {
          unsafe.push(`${name}: the db/schema.sql row does not say which existing database it is for`);
        }
      }
      check('no doc calls a second run of a migration or schema.sql safe without its condition',
        unsafe.length === 0, unsafe.join('; '));

      // The paragraphs that describe the refusal, and the flags they name. The
      // accepted flags are read out of the script, so a renamed one fails here.
      const refusal = operations.split(/\r?\n\s*\r?\n/).map(flat)
        .filter((p) => /refuses a recorded migration/i.test(p));
      check('operations.md says d1-apply refuses a recorded migration under --remote, with no override',
        refusal.some((p) => /d1-apply\.mjs/.test(p) && /`--remote`/.test(p) && /no flag overrides/i.test(p)),
        `${refusal.length} paragraph(s) mention the refusal`);
      const apply = readFileSync(join(repoRoot, 'scripts', 'd1-apply.mjs'), 'utf8');
      const parsed = new Set([...apply.matchAll(/args\.includes\('(--[a-z-]+)'\)/g)].map((m) => m[1]));
      const unknown = refusal.flatMap((p) => p.match(/--[a-z][a-z-]*/g) ?? []).filter((f) => !parsed.has(f));
      check('and every flag those sentences name is one d1-apply.mjs parses',
        refusal.length > 0 && parsed.size > 0 && unknown.length === 0,
        unknown.length ? unknown.join(', ') : `${refusal.length} paragraph(s), ${parsed.size} flag(s) read`);

      const writing = rule.split(/\n## /).find((s) => s.startsWith('Writing the migration')) ?? '';
      check('d1-schema.md says a by-name rebuild run again drops a later column',
        /drops every column added since/i.test(flat(writing)),
        'the note is missing from Writing the migration');
    }

    // CLAUDE.md -> D1 and Cloudflare: SQL is applied with scripts/d1-apply.mjs,
    // never with a hand-typed `wrangler d1 execute`. Two pages here taught the
    // command the rule forbids. Top level only: docs/plans/ is history.
    {
      const shapes = (text) => rawD1Applies(text).map((h) => `${h.line}:${h.shape}`).join(' ');
      const cases = [
        ['a fenced --file', 'Run:\n\nnpx wrangler d1 execute nates-workshop-media --remote --file db/schema.sql', '3:file'],
        ['a --file on a continuation line', 'npx wrangler d1 execute DB --remote \\\n  --file db/schema.sql', '1:file'],
        ['a wrapped "manual" sentence', 'It is checked, but applying a migration is still a\nmanual `wrangler d1 execute` per environment.', '2:manual'],
        ['a --command query', 'npx wrangler d1 execute DB --remote --command "SELECT filename FROM schema_migrations"', ''],
        ['a --command query on a continuation line', 'npx wrangler d1 execute DB --remote --command \\\n  "SELECT count(*) FROM schema_migrations;"', ''],
        ['a sentence that forbids it', 'Apply a migration with d1-apply, never with a hand-typed `wrangler d1 execute`.', ''],
      ];
      const misread = cases.filter(([, text, want]) => shapes(text) !== want)
        .map(([name, text, want]) => `${name}: got "${shapes(text)}", want "${want}"`);
      check('the hand-typed D1 apply rule reads both shapes, and passes a --command query',
        misread.length === 0, misread.join('; '));

      const pages = readdirSync(join(appDir, 'docs')).filter((f) => f.endsWith('.md'));
      const raw = pages.flatMap((f) => rawD1Applies(doc(f)).map((h) => `docs/${f}:${h.line} (${h.shape})`));
      check('no doc tells the reader to apply SQL with a hand-typed wrangler d1 execute',
        pages.length > 0 && raw.length === 0,
        `${raw.join(', ')} - name node scripts/d1-apply.mjs instead (${pages.length} pages read)`);
    }

    // Two statements about the whole repo that outlived what they described: one
    // D1 for every app (there are three, one per group), and a merge that nothing
    // gates. The recipe is held to the schema files on disk, so a fourth
    // database's schema fails here until a new environment is told to build it.
    {
      const paras = operations.split(/\r?\n\s*\r?\n/).map((p) => p.replace(/\s+/g, ' '));
      const oneD1 = paras.filter((p) => /shares one D1/i.test(p));
      check('operations.md does not say every app shares one D1',
        oneD1.length === 0, oneD1.map((p) => p.slice(0, 90)).join(' | '));

      const from = operations.split(/^### Standing up a new environment\r?$/m)[1] ?? '';
      const recipe = from.split(/^#{1,6} /m)[0].match(/```bash\r?\n([\s\S]*?)```/)?.[1] ?? '';
      const commands = recipe.split(/\r?\n/).map((l) => l.trim().split(/\s+/).join(' '));
      // db/schema.sql is the default database; schema-<group>.sql needs --db <group>.
      const wanted = readdirSync(join(repoRoot, 'db'))
        .filter((f) => /^schema(?:-[a-z]+)?\.sql$/.test(f))
        .map((f) => {
          const group = f.match(/^schema-([a-z]+)\.sql$/)?.[1];
          return `node scripts/d1-apply.mjs --remote ${group ? `--db ${group} ` : ''}db/${f}`;
        });
      const absent = wanted.filter((w) => !commands.includes(w));
      check('the new-environment recipe applies every db/schema*.sql to its own database',
        wanted.length > 0 && absent.length === 0,
        `not in the fenced recipe: ${absent.join('; ')} (${wanted.length} schema files on disk)`);

      const ungated = paras.filter((p) => /nothing gates the merge/i.test(p));
      check('operations.md does not say nothing gates the merge',
        ungated.length === 0, ungated.map((p) => p.slice(0, 90)).join(' | '));
      // The names ruleset 22209348 requires. CI has no credentials to ask it.
      const deploys = paras.find((p) => /^Merging to `main` is the deploy/.test(p)) ?? '';
      const unsaid = ['smoke', 'menus', 'regression'].filter((c) => !deploys.includes('`' + c + '`'));
      check('and the paragraph on merging names the three required checks',
        unsaid.length === 0, deploys ? `not named: ${unsaid.join(', ')}` : 'no paragraph opens "Merging to `main` is the deploy"');
    }

    // Every endpoint must appear in the API surface table, or it is undiscoverable
    // to anyone reading the docs rather than the routing tree.
    const walkFns = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? (e.name === '_lib' ? [] : walkFns(join(dir, e.name))) : (e.name.endsWith('.js') ? [join(dir, e.name)] : []));
    const fnRoot = join(appDir, '..', '..', 'functions', 'api', 'character-creator');
    const surface = readme.slice(readme.indexOf('## API surface'));
    const surfaceTable = surface.slice(0, surface.indexOf('\n## ', 10));
    const unlistedRoutes = walkFns(fnRoot)
      .map((f) => f.slice(fnRoot.length + 1).replace(/\\/g, '/').replace(/\.js$/, ''))
      .filter((r) => !surfaceTable.includes('`' + r + '`'));
    check('every endpoint appears in the API surface table',
      unlistedRoutes.length === 0, unlistedRoutes.join(', '));

    // A migration's row is written when it lands, so "nothing reads it yet" is
    // true that day and nobody goes back when the reader is built: eight rows
    // said so over tables and columns in daily use. A row that says it is held
    // to what the endpoints name: the table its cell names first in backticks,
    // and the column too when that name is `table.column`.
    //
    // It reads names, not meaning: a table catalogs.js serves with no rows in it
    // is named too. A row whose words are still true goes in the list below by
    // file name, with the reason.
    {
      const NOT_YET = /\bnothing (?:reads|writes|rolls|shows|banks|spends)\b[^.]*\byet\b|\bno filter reads it yet\b|\bno rows yet\b|\bno (?:picker|builder)\b/i;
      const STILL_TRUE = {
        '057-super-abilities.sql': 'speaks of a `bonuses` column the table does not have, not of the table',
        '068-morphus-characteristics.sql': 'marked in the cell as true when it landed, with its correction beside it',
      };
      const endpoints = readdirSync(fnRoot, { recursive: true }).filter((f) => f.endsWith('.js'))
        .map((f) => [f.replace(/\\/g, '/'), readFileSync(join(fnRoot, f), 'utf8')]);
      const saysNotYet = operations.split(/\r?\n/)
        .map((l) => l.match(/^\| `(\d{3}-[a-z0-9-]+\.sql)` \| (.*)$/))
        .filter((m) => m && NOT_YET.test(m[2]));
      const inUse = [];
      for (const [, file, cell] of saysNotYet) {
        if (STILL_TRUE[file]) continue;
        const name = cell.match(/`([a-z_]+(?:\.[a-z_]+)?)\b[^`]*`/)?.[1];
        if (!name) { inUse.push(`${file}: names no table in backticks`); continue; }
        const words = name.split('.').map((w) => new RegExp(`\\b${w}\\b`));
        const by = endpoints.filter(([, src]) => words.every((w) => w.test(src))).map(([f]) => f);
        if (by.length) inUse.push(`${file}: ${name} is named by ${by.slice(0, 3).join(', ')}${by.length > 3 ? ` and ${by.length - 3} more` : ''}`);
      }
      check('no migration row says "not yet" of a table or column an endpoint names',
        endpoints.length > 0 && inUse.length === 0, inUse.join('; '));
      const spent = Object.keys(STILL_TRUE).filter((f) => !saysNotYet.some((m) => m[1] === f));
      check('and every row excused from that still says it',
        spent.length === 0, `${spent.join(', ')} - take it out of STILL_TRUE`);
    }

    // operations.md kept a table of columns nothing rendered, dated 2026-09-04,
    // and the codex came to show every one of them. A table row whose last cell
    // opens "**nothing.**" is held to what the page scripts and endpoints name.
    {
      const readByNothing = (text) => text.split(/\r?\n/)
        .map((l) => l.match(/^\| ([^|]+) \|.*\| \*\*nothing\.\*\*[^|]*\|\s*$/))
        .filter(Boolean)
        .flatMap((m) => [...m[1].matchAll(/`([a-z_]+)\.([a-z_]+)`/g)].map((c) => `${c[1]}.${c[2]}`));
      const sample = '| `a.one`, `b.two` | `033` | 20 | **nothing.** Not in any `x.js` |\n| `c.three` | `034` | 4 | the catalog editor only |';
      check('the read-by-nothing rule reads every column of such a row, and passes a row with a reader',
        readByNothing(sample).join(' ') === 'a.one b.two', readByNothing(sample).join(' '));

      const scripts = [fnRoot, join(repoRoot, 'apps')].flatMap((root) =>
        readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.js'))
          .map((f) => [join(root, f).slice(repoRoot.length + 1).replace(/\\/g, '/'), readFileSync(join(root, f), 'utf8')]));
      const read = readByNothing(operations).flatMap((name) => {
        const word = new RegExp(`\\b${name.split('.')[1]}\\b`);
        const by = scripts.filter(([, src]) => word.test(src)).map(([f]) => f);
        return by.length ? [`${name} is named by ${by.join(', ')}`] : [];
      });
      check('no operations.md table says nothing reads a column a .js file names',
        scripts.length > 0 && read.length === 0, read.join('; '));

      // The sentences that replaced the table: each column they name is selected
      // from its own table by the codex endpoint, and read by the codex page.
      const rendered = (operations.split(/^### The columns that were once stored but not rendered\r?$/m)[1] ?? '')
        .split(/^#{1,6} /m)[0];
      const listed = [...rendered.matchAll(/`([a-z_]+)\.([a-z_]+)`/g)].filter((m) => m[2] !== 'js');
      const selects = [...readFileSync(join(fnRoot, 'codex.js'), 'utf8').matchAll(/SELECT([^`]*?)\sFROM ([a-z_]+)/g)];
      const codexPage = readFileSync(appPath('codex.js'), 'utf8');
      const unshown = listed.filter(([, table, col]) =>
        !selects.some((s) => s[2] === table && new RegExp(`\\b${col}\\b`).test(s[1]))
        || !new RegExp(`\\.${col}\\b`).test(codexPage)).map((m) => `${m[1]}.${m[2]}`);
      check('and every column operations.md says is rendered now is one the codex selects and shows',
        listed.length > 0 && unshown.length === 0,
        listed.length ? unshown.join(', ') : 'the section names no column, or its heading changed');
    }

    // catalog.md went on describing the in-app importer in the present tense after
    // its routes were deleted. While no endpoint has "import" in its path, the
    // page may not speak of importers or of starting an import. Matched over
    // the whole text, because prose wraps.
    {
      const speaksOfImporters = (text) => [...text.matchAll(/\bimporters\b|\bStarting\s+an\s+import\b/gi)]
        .map((m) => text.slice(0, m.index).split('\n').length);
      const sample = 'A row.\nThe PDF importers read it.\nStarting\nan import asks.\nIts import plans tag it.';
      check('the importer rule reads both phrases, a wrapped one too, and passes an import plan',
        speaksOfImporters(sample).join(' ') === '2 3', speaksOfImporters(sample).join(' '));

      const endpoints = readdirSync(fnRoot, { recursive: true }).filter((f) => f.endsWith('.js'));
      const importRoutes = endpoints.filter((f) => /import/i.test(f));
      const said = speaksOfImporters(doc('catalog.md'));
      check('docs/catalog.md describes no in-app importer while no endpoint is one',
        endpoints.length > 0 && (importRoutes.length > 0 || said.length === 0),
        `${said.map((n) => `catalog.md:${n}`).join(', ')} (${endpoints.length} endpoint files read, none named import)`);
    }

    // Documented and routed is not the same as reachable. `admin/audit` shipped
    // complete and had no caller in any page script for as long as it existed —
    // curl-only by accident rather than by decision, and so exercised by nothing.
    // The routes built dynamically (`import/${mode}/extract`) are why this names
    // one endpoint rather than sweeping them all.
    // The Creator's own page scripts, and the pages listed by name below that
    // left it. Not every script of those apps is read. The sheet,
    // the codex, the notes and the dashboard moved out on 2026-09-19 and a
    // readdir of one folder stopped seeing four of them - which would have
    // reported this endpoint as unreachable while sheet.js was still calling it.
    const pageScripts = [
      ...readdirSync(appDir).filter((f) => f.endsWith('.js')).map((f) => appPath(f)),
      ...['sheet.js', 'codex.js', 'catalog.js', 'campaign.js', 'dashboard.js'].map(appPath),
    ].map((f) => readFileSync(f, 'utf8')).join('\n');
    // A call, not the string: a comment naming the path satisfied this until
    // 2026-10-22.
    check('the character audit is reachable from the UI',
      /\bapi\(\s*['"`]admin\/audit['"`?]/.test(pageScripts),
      'no page script calls it — it is an endpoint nobody can run');

    // The class-format example is the reference anyone writing a class by hand
    // copies from. If it stops parsing, the docs teach a shape the parser rejects.
    const lf = readme.replace(/\r\n/g, '\n');
    const example = lf.match(/```yaml\n(---\nid: cyber-knight[\s\S]*?)```/);
    check('the README class-format example is still there', !!example);
    if (example) {
      const parsed = parseClassMarkdown(example[1]);
      check('and it parses with no errors',
        (parsed.errors || []).length === 0, (parsed.errors || []).join('; '));
      // Keys the example must actually demonstrate, because each was documented
      // only in prose until it was added here.
      check('and it demonstrates the newer class keys', !!(
        parsed.data?.starting_money
        && parsed.data?.bonuses?.attribute_minimums
        && parsed.data?.skills?.secondary_skills?.schedule
        && (parsed.data?.skills?.occ_related_skills?.categories || []).some((c) => c && typeof c === 'object')
      ));
    }

    // The set of modules both runtimes load grew twice without the sentence
    // noticing ("three" survived compose.js and psionics.js joining). Recompute it
    // from the actual imports: every file the creator's endpoints are made of,
    // then those modules' own relative imports until nothing new turns up.
    // Its own walk, not walkFns: that one skips every `_lib` because a file
    // there is not a route, and two modules that only the creator's `_lib`
    // imports went unnamed that way.
    const walkAll = (dir) => readdirSync(dir, { recursive: true })
      .filter((f) => f.endsWith('.js')).map((f) => join(dir, f));
    const shared = new Set();
    for (const f of [...walkAll(fnRoot), ...walkAll(join(fnRoot, '..', '_lib'))]) {
      for (const m of readFileSync(f, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"][^'"]*apps\/character-creator\/js\/([a-z0-9-]+\.js)['"]/g)) {
        shared.add(m[1]);
      }
    }
    // A Set hands its loop what is added during it, so this runs to the end.
    for (const mod of shared) {
      const src = readFileSync(join(appDir, 'js', mod), 'utf8');
      for (const m of src.matchAll(/(?:from|import)\s*\(?\s*['"]\.\/([a-z0-9-]+\.js)['"]/g)) shared.add(m[1]);
    }
    // To the end of the list, not a fixed 400 characters: the fifteenth name
    // pushed the last two past that, and the check then reported two modules
    // the sentence does name. What follows names its modules without `js/`.
    const bothAt = readme.indexOf('modules are imported by both');
    const bothEnd = readme.indexOf('server-only today', bothAt);
    const bothSentence = readme.slice(bothAt, bothEnd > bothAt ? bothEnd : bothAt + 400);
    const unnamed = [...shared].filter((m) => !bothSentence.includes('`js/' + m + '`'));
    check('every module both runtimes load is named in the README',
      bothAt >= 0 && shared.size > 0 && unnamed.length === 0,
      bothAt < 0 ? 'the sentence itself has changed shape' : 'not in the sentence: ' + unnamed.join(', '));
    const bothCount = readme.match(/([\w-]+) modules are imported by both/);
    check('and its count word is the number of them',
      bothCount && num(bothCount[1]) === shared.size,
      bothCount ? `README says ${bothCount[1]} (${num(bothCount[1])}), the imports reach ${shared.size}` : 'the sentence itself has changed shape');

    // The composition sequence is written down twice - the README's numbered list
    // and compose.js's header comment - and the README's copy sat at three steps
    // after the code grew a fourth. They must agree.
    const compSection = readme.slice(readme.indexOf('## One place composes a class'));
    const readmeSteps = [...compSection.slice(0, compSection.indexOf('Six places'))
      .matchAll(/^\d+\. \*\*/gm)].length;
    const composeSrc = readFileSync(join(appDir, 'js', 'compose.js'), 'utf8');
    const codeSteps = [...composeSrc.matchAll(/^\/\/ {3}\d+\. /gm)].length;
    check('the README and compose.js agree on the number of composition steps',
      readmeSteps === codeSteps && readmeSteps >= 4,
      `README lists ${readmeSteps}, compose.js lists ${codeSteps}`);

    const schema = readFileSync(join(appDir, '..', '..', 'db', 'schema.sql'), 'utf8');
    const tables = (schema.match(/CREATE TABLE IF NOT EXISTS/g) || []).length;
    const stated = readme.match(/([\w-]+) tables in one shared D1 database/);
    check('README states the table count', !!stated);
    check('and it matches schema.sql',
      stated && num(stated[1]) === tables,
      stated ? `README says ${stated[1]} (${num(stated[1])}), schema has ${tables}` : '');

    // The same sentence, quoted inside a SKILL, where nothing parses it.
    // schema-change/SKILL.md illustrated step 9 with "Twenty-six tables in one
    // shared D1 database" while the README said thirty-three and schema.sql had
    // 33 — seven tables stale, in the file that tells you to update the README.
    // The README survived because the check above reads it back out of the prose.
    // Skill bodies are the largest body of live instruction with nothing doing
    // that for them, which is where the rot moved rather than stopped.
    //
    // Narrow on purpose: this pins ONE sentence shape, not skill prose in
    // general. The audit-menu skill's argument against mechanical readers of
    // these files is correct and this does not overturn it. A skill may quote
    // the value — it just cannot quote a WRONG one, which is what happened.
    const skillFiles = [];
    const walkSkills = (dir) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, e.name);
        if (e.isDirectory()) walkSkills(full);
        else if (e.name.endsWith('.md')) skillFiles.push(full);
      }
    };
    walkSkills(join(appDir, '..', '..', '.claude', 'skills'));
    const staleQuotes = [];
    for (const f of skillFiles) {
      for (const m of readFileSync(f, 'utf8').matchAll(/([\w-]+) tables in one shared D1 database/g)) {
        if (num(m[1]) !== tables) staleQuotes.push(`${f.replace(/\\/g, '/').split('/.claude/')[1]} says ${m[1]}`);
      }
    }
    check('and no skill quotes a table count that disagrees with it',
      staleQuotes.length === 0,
      `${staleQuotes.join('; ')} — schema has ${tables}. Describe the row, not its value`);

    // A correct count over an incomplete description is the worse failure of the
    // two, because the number reassures you the list is whole. The README said
    // seventeen and described fifteen — `import_sessions` and `import_staged` had
    // a migration row and an API section but no data-model row anywhere.
    const named = new Set([...readme.matchAll(/^\| `([a-z_]+)` \|/gm)].map((m) => m[1]));
    // The two the section explicitly disclaims: site-level tables belonging to
    // no app. claude_usage belongs to the /api/claude proxy (the audit's F3
    // spend log); schema_migrations is database bookkeeping shared by all.
    const notOurs = ['schema_migrations', 'claude_usage'];
    // Another APP's tables are exempt by PREFIX, which is the collision boundary
    // this README states: this app's tables are unprefixed, so anything another
    // app adds must not be. FilamentForge is ff_, MediaVault is media_, and each
    // documents its own data model rather than borrowing a row here.
    //
    // media_items sat in the literal list above until 2026-09-08. That worked
    // for exactly one table and fails for the second: a new MediaVault table is
    // not named in this README, is not in that list, and does not start with
    // ff_, so a table documented perfectly well in apps/media-vault/README.md
    // fails `every table has a row in a data-model table`. OBSERVED, not
    // predicted — a media_shares CREATE appended to schema.sql failed this exact
    // check before the prefix was widened. SHARE-AUDIT V5. Marvel Heroes' msh_
    // joined on 2026-09-23 the same way.
    const notOursPrefixes = ['ff_', 'media_', 'msh_'];
    const undescribed = [...schema.matchAll(/CREATE TABLE IF NOT EXISTS ([a-z_]+)/g)]
      .map((m) => m[1])
      .filter((t) => !named.has(t) && !notOurs.includes(t)
        && !notOursPrefixes.some((p) => t.startsWith(p)));
    check('every table has a row in a data-model table',
      undescribed.length === 0, undescribed.join(', '));
    check('and the two it disclaims are still disclaimed',
      notOurs.every((t) => readme.includes('`' + t + '`')));
    check('and the ff_ prefix is disclaimed', readme.includes('`ff_`'));

    // The data scripts grow with the audit — five landed in two days — and nothing
    // else records that one exists. A script nobody knows to run is a correction
    // that silently did not happen.
    const dataScripts = readdirSync(join(appDir, 'db')).filter((f) => f.endsWith('.sql'));
    // Bounded by the next heading of ANY depth, which is the rule
    // scripts/readme-section.mjs exists to enforce. This used to stop only at the
    // next `## ` and got the right answer by luck twice over: Data scripts was
    // the last subsection of its chapter, and after the split it is the last
    // thing in operations.md, so `indexOf` returned -1 and `slice(0, -1)` quietly
    // meant "to the end". Neither is a boundary; both look like one.
    const dsStart = operations.indexOf('### Data scripts');
    const dsRest = operations.slice(dsStart);
    const dsEnd = dsRest.slice(1).search(/\r?\n#{1,6} /);
    const dsSection = dsEnd === -1 ? dsRest : dsRest.slice(0, dsEnd + 1);
    // `~` since 2026-09-25: the tier after every z- tier is `~NNN-`, and a
    // pattern this could not read left its first file uncovered.
    const patterns = [...dsSection.matchAll(/`([~a-z0-9*-]+\.sql)`/g)].map((m) =>
      new RegExp('^' + m[1].replace(/[.]/g, '\\.').replace(/\*/g, '.*') + '$'));
    const uncovered = dataScripts.filter((f) => !patterns.some((p) => p.test(f)));
    check('every data script is covered by the Data scripts table',
      uncovered.length === 0, uncovered.join(', '));

    // The same failure, one directory up. `read-columns.py` and
    // `ocr-fields-lib.mjs` both sat in scripts/ undocumented for several PRs -
    // and the first is now the whole basis of every Palladium Fantasy
    // extraction. A file map that quietly stops being a map is worse than none,
    // because the count of entries reassures you the list is whole.
    const scriptsDir = join(repoRoot, 'scripts');
    // .json is in the list because scripts/books.json is DATA that three
    // mechanisms read as a contract, not a config file - the map covering
    // every executable but not the registry they all consult would be the same
    // map quietly stopping being one.
    const onDisk = readdirSync(scriptsDir)
      .filter((f) => /\.(mjs|py|txt|json)$/.test(f));
    const sc = readme.slice(readme.indexOf('## The scripts at the repo root'));
    const scSection = sc.slice(0, sc.indexOf('\n## ', 10));
    const listed = new Set([...scSection.matchAll(/^\S*\s*([\w.-]+\.(?:mjs|py|txt|json))\s/gm)]
      .map((m) => m[1]));
    const unmapped = onDisk.filter((f) => !listed.has(f));
    check('every script in scripts/ is named in the file map',
      unmapped.length === 0, unmapped.join(', ') + ' - add it or delete it');
    const ghosts = [...listed].filter((f) => !onDisk.includes(f));
    check('and every name in the map is a script that exists',
      ghosts.length === 0, ghosts.join(', '));

    // The skills are DIRECTORY-SCOPED: a session of the repo or of a worktree
    // of it reads them from the main checkout, and a session started anywhere
    // else does not see them. CLAUDE.md carries the list, and a list is only
    // useful while it is complete.
    const skillsDir = join(repoRoot, '.claude', 'skills');
    const skills = readdirSync(skillsDir, { withFileTypes: true })
      .filter((e) => e.isDirectory()).map((e) => e.name).sort();
    const claudeMd = readFileSync(join(repoRoot, 'CLAUDE.md'), 'utf8');
    const skillsUnnamed = skills.filter((s) => !claudeMd.includes('`' + s + '`'));
    check('every skill is named in CLAUDE.md', skillsUnnamed.length === 0,
      skillsUnnamed.join(', ') + ' - CLAUDE.md is the list every session of the repo reads');
    const claimed = [...claudeMd.matchAll(/^\| `([a-z0-9-]+)` \| /gm)].map((m) => m[1]).sort();
    check('and CLAUDE.md names no skill that does not exist',
      claimed.length > 0 && claimed.every((c) => skills.includes(c)),
      claimed.length ? claimed.filter((c) => !skills.includes(c)).join(', ')
        : 'the skill table in CLAUDE.md matched no `| `name` | ` row, so nothing was compared');
    // The list ran to `twelve` and there were ten skills, so it had two spare.
    // Running off the end fails in a way that reads like a stale count in
    // CLAUDE.md - the regex looks for the literal `<no word for this many>` -
    // when the actual fix is here. Extended to twenty, and the detail below now
    // says which of the two it is.
    const NUMBER_WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight',
      'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
      'seventeen', 'eighteen', 'nineteen', 'twenty'];
    const word = NUMBER_WORDS[skills.length - 1];
    check('and says how many there are',
      word !== undefined && new RegExp(`\\b${word} skills\\b`, 'i').test(claudeMd),
      word === undefined
        ? `${skills.length} skills, and NUMBER_WORDS in this file stops at ${NUMBER_WORDS.length} - extend it`
        : `there are ${skills.length}, so CLAUDE.md should say "${word} skills"`);

    // The marvel-book skill said three books were done while the registry held
    // thirty. Its count is held to the registry, which every new book joins.
    const marvelSkill = readFileSync(join(skillsDir, 'marvel-book', 'SKILL.md'), 'utf8');
    const booksDone = marvelSkill.match(/([\w-]+)\s+books\s+are\s+done\b/i);
    const registered = Object.keys(
      JSON.parse(readFileSync(join(repoRoot, 'scripts', 'msh', 'books.json'), 'utf8')).books).length;
    check('the marvel-book skill counts the books scripts/msh/books.json registers',
      booksDone !== null && num(booksDone[1]) === registered,
      booksDone ? `SKILL.md says ${booksDone[1]} (${num(booksDone[1])}), the registry has ${registered}`
        : 'no "<count> books are done" sentence, so nothing was compared');

    // CLAUDE.md's bullet on shared paths, held to groups.json. It said every
    // root file is shared while CLAUDE.md itself and the audit menus are not,
    // so it disagreed with its own Naming section.
    const groups = JSON.parse(readFileSync(join(repoRoot, 'groups.json'), 'utf8')).groups;
    const rootFiles = execFileSync('git', ['ls-files'], { cwd: repoRoot, encoding: 'utf8' })
      .split('\n').filter((f) => f && !f.includes('/'));
    const sharedBullet = (claudeMd.replace(/\r\n/g, '\n')
      .match(/^- A \*\*shared\*\* path[^\n]*(?:\n {2}[^\n]*)*/m)?.[0] ?? '').replace(/\s+/g, ' ');
    const namedRoot = [...sharedBullet.matchAll(/`([^`/\s]+\.[a-z]+)`/g)].map((m) => m[1]);
    const notShared = namedRoot.filter((f) => !rootFiles.includes(f) || ownerOf(f, groups) !== 'shared');
    check('every root file the shared bullet in CLAUDE.md names is shared in groups.json',
      namedRoot.length > 0 && notShared.length === 0,
      namedRoot.length ? notShared.map((f) => `${f}: ${rootFiles.includes(f) ? ownerOf(f, groups) : 'not a tracked root file'}`).join(', ')
        : 'no "- A **shared** path" bullet naming a root file in backticks, so nothing was compared');
    const otherOwned = rootFiles.filter((f) => ownerOf(f, groups) !== 'shared');
    check('and it does not claim every root file while another owner has one',
      sharedBullet !== '' && !(otherOwned.length && /\b(?:every|all)(?: the)? root files?\b/i.test(sharedBullet)),
      `${otherOwned.length} of ${rootFiles.length} root files are not shared: ${otherOwned.join(', ')}`);

    // A skill's reference/ must not FORK repo code. book-survey shipped its own
    // copy of read-columns.py and the two diverged completely - the copy was an
    // older implementation the repo does not have, while every extraction ran the
    // one in scripts/. A reference that is a fork reads as authoritative and is not.
    const forks = [];
    for (const s of skills) {
      const ref = join(skillsDir, s, 'reference');
      let entries = [];
      try { entries = readdirSync(ref); } catch { continue; }
      for (const f of entries) if (onDisk.includes(f)) forks.push(`${s}/reference/${f}`);
    }
    check('no skill reference forks a file in scripts/', forks.length === 0,
      forks.join(', ') + ' - point at the real one instead');

    // An export nothing imports. Four were found by an audit: applyMos, which
    // invited callers past composeClass; looseCounts and stemCounts, written
    // beside aliasCounts and never called by anything; and a READERS map whose
    // own comment claimed a consumer it did not have. All four are gone, and this
    // keeps the count at zero rather than letting the next one accumulate quietly.
    const codeFiles = [];
    const walkCode = (dir) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
        const p = join(dir, e.name);
        if (e.isDirectory()) walkCode(p);
        else if (/\.(js|mjs)$/.test(e.name)) codeFiles.push(p);
      }
    };
    for (const d of ['apps', 'functions', 'scripts', 'shared']) walkCode(join(repoRoot, d));
    // workers/ is read as a place an export is USED, never as a source of one:
    // The Table's room test is the only importer of table-room.js's ALPHABET
    // since the retired party game's same-named copy went (2026-10-28). The Worker's own exports stay
    // out of this check, as they always were.
    const sources = new Set(codeFiles);
    walkCode(join(repoRoot, 'workers'));
    const bodies = new Map(codeFiles.map((f) => [f, readFileSync(f, 'utf8')]));
    // A name in an HTML file counts as used: the wizard binds inline handlers.
    const htmlFiles = [];
    const walkHtml = (dir) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
        const p = join(dir, e.name);
        if (e.isDirectory()) walkHtml(p);
        else if (e.name.endsWith('.html')) htmlFiles.push(readFileSync(p, 'utf8'));
      }
    };
    walkHtml(repoRoot);
    const markup = htmlFiles.join('\n');

    const orphanExports = [];
    for (const [f, text] of bodies) {
      if (!sources.has(f) || /[\\/]test[\\/]/.test(f)) continue;
      const names = new Set();
      for (const m of text.matchAll(/^export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/gm)) names.add(m[1]);
      for (const m of text.matchAll(/^export\s+(?:const|let|class)\s+([A-Za-z_$][\w$]*)/gm)) names.add(m[1]);
      for (const n of names) {
        // A Pages Function exports onRequest* as its HTTP contract.
        if (/^onRequest/.test(n)) continue;
        const elsewhere = [...bodies.entries()].some(([g, t]) => g !== f && new RegExp(`\\b${n}\\b`).test(t));
        if (!elsewhere && !new RegExp(`\\b${n}\\b`).test(markup)) {
          orphanExports.push(`${f.slice(repoRoot.length + 1).replace(/\\/g, '/')}: ${n}`);
        }
      }
    }
    check('no export is named nowhere else', orphanExports.length === 0,
      orphanExports.join(', ') + ' - import it, un-export it, or delete it');

    // The README's file-size table. Two successive sets of these figures went
    // stale the same way - one drifted 80% on sheet.js while claiming a 20%
    // tolerance, the next said app.js was "roughly 1,900" at 2,950 and called
    // parser.js the second-largest file when sheet.js sits between them. Prose
    // saying "treat these as orders of magnitude" is not a tolerance; this is.
    {
      const TOLERANCE = 0.25;
      const rows = [...doc('known-limitations.md').replace(/\r/g, '')
        .matchAll(/^\| `((?:js\/)?[a-z-]+\.js)` \| ~([\d,]+) \|/gm)];
      check('the docs/known-limitations.md file-size table is readable',
        rows.length >= 5, `${rows.length} rows`);
      const off = [];
      for (const [, file, claimed] of rows) {
        const want = Number(claimed.replace(/,/g, ''));
        const actual = readFileSync(appPath(file), 'utf8').split('\n').length;
        if (Math.abs(actual - want) / actual > TOLERANCE) {
          off.push(`${file}: README ~${want}, actually ${actual}`);
        }
      }
      check(`and every figure in it is within ${TOLERANCE * 100}%`, off.length === 0,
        off.join('; '));

      // The ordering claim is the one that was flatly wrong, and it is cheap to
      // hold: the table is printed largest first.
      const sizes = rows.map(([, f]) => readFileSync(appPath(f), 'utf8').split('\n').length);
      check('and the table is still in descending order of size',
        sizes.every((n, i) => i === 0 || sizes[i - 1] >= n),
        rows.map(([, f], i) => `${f}=${sizes[i]}`).join(' '));

      // The PARAGRAPH under the table, not the figures. It argues the cost of
      // splitting in script tags and load order - a cost that is real for a
      // classic script and not for a module. app.js stopped being a classic
      // script, and the paragraph went on recommending a file that had been
      // deleted weeks earlier (`import.js`, retired with the in-app importer)
      // because prose is what was holding the claim. Whichever way either half
      // moves next, one of these fails and the paragraph gets reread.
      const moduleTag = (html, src) =>
        new RegExp(`<script[^>]*\\btype="module"[^>]*\\bsrc="${src}"|<script[^>]*\\bsrc="${src}"[^>]*\\btype="module"`)
          .test(readFileSync(appPath(html), 'utf8'));
      check('app.js is still a module, as known-limitations.md says it is',
        moduleTag('index.html', 'app\\.js'),
        'index.html no longer loads app.js as type="module" - the split-cost paragraph now overstates the cost');
      // The negative needs its positive: a page that stopped loading sheet.js at
      // all would also carry no module tag for it.
      const loadsSheet = /<script[^>]*\bsrc="sheet\.js"/.test(readFileSync(appPath('sheet.html'), 'utf8'));
      check('and sheet.js is still a classic script, as the same paragraph says',
        loadsSheet && !moduleTag('sheet.html', 'sheet\\.js'),
        loadsSheet ? 'sheet.html loads sheet.js as a module - the split-cost paragraph now overstates the cost for it too'
          : 'sheet.html no longer loads sheet.js by that name');
    }
  }
}
