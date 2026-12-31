// Every browser script parses as what its page loads it as, and every import
// one states resolves to a file.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { execFile } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { basename, join } from 'node:path';
import { appDir, check, section, siblingAppDirs, wantSection } from '../harness.mjs';

const SECTIONS = ['Browser scripts parse'];

// `node --check` on each path, several at a time, answered in the order asked.
// Each file still gets its own process, so one that fails to parse names
// itself and cannot stop the rest; only the waiting overlaps. The 41 spawns
// the two sections below make cost about 3.6 s one after another and about
// 0.7 s this way (measured 2026-10-12). Capped, and awaited before anything
// else runs, so none of them is alive when environment.mjs times wrangler's
// start-up, which fails under CPU load.
async function nodeCheckAll(paths) {
  const results = new Array(paths.length);
  let next = 0;
  const worker = async () => {
    while (next < paths.length) {
      const i = next++;
      results[i] = await new Promise((resolve) => {
        execFile(process.execPath, ['--check', paths[i]], { encoding: 'utf8' },
          (err, _stdout, stderr) => resolve({ ok: !err, stderr: stderr || (err ? String(err.message) : '') }));
      });
    }
  };
  await Promise.all(Array.from({ length: Math.min(8, availableParallelism(), paths.length) }, worker));
  return results;
}

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

// NOTHING imports app.js or sheet.js - the wizard boots on import - so this
// suite reads them as TEXT, for its source pins. That left a hole, and on
// 2026-09-11 a missing comma in an import list walked straight through it:
// `node --check` reads a .js file as a SCRIPT and said nothing, the whole
// suite and CI were green, and the module would have failed to parse in the
// browser - which is the wizard not loading at all. codex.js and catalog.js
// are the other two browser entry points, and the same hole in two more pages
// (BOOK-INGEST-AUDIT F73). Until 2026-10-22 a section here parsed those four
// by hand, each as what its HTML asks for; 'Browser scripts parse' below
// parses every page script the same way, those four among them, and reads
// the kind off the file and the tag that loads it rather than a list typed
// here.
// ---------- 1a. Every browser script parses ----------
// Cheap, and it would have caught a real one: a prompt string written with real
// newlines inside single quotes shipped a SyntaxError in import.js, which meant
// the whole page — not just that prompt — did nothing. Nothing else here loads
// the page scripts, because they are full of DOM calls or boot on import, so a
// syntax error in one was invisible to the entire suite.
section('Browser scripts parse');
{
  // Each app's own folder and its js/, where it has one. Without the sibling
  // apps this check quietly stopped opening sheet.js, codex.js, campaign.js and
  // dashboard.js when they moved, and it never opened city.js - page scripts
  // whose syntax errors nothing else in the suite would catch.
  const scripts = [appDir, ...siblingAppDirs].flatMap((d) => [d, join(d, 'js')]).filter((d) => existsSync(d))
    .flatMap((d) => readdirSync(d).filter((f) => f.endsWith('.js')).map((f) => join(d, f)));
  check('found the page scripts', scripts.length >= 10, `only ${scripts.length}`);
  // By name, because a count does not notice one app's folder going missing.
  const unswept = ['city.js', join('js', 'city-engine.js')]
    .filter((f) => !scripts.includes(join(appDir, '..', 'city-creator', f)));
  check('and the City Creator\'s are among them', unswept.length === 0, `missing ${unswept.join(', ')}`);
  // `node --check` on a .js file that holds an ES module exits 0 WHATEVER is
  // in it: `const = ;` appended to js/creature-roll.js left its check green
  // (measured 2026-10-12, node 24.18.0). About half of these files are
  // modules, so each one is copied to a temp file whose extension says what
  // it is, as the entry-point section above does, and node parses it as that.
  // Fourteen of the modules never reach their check when they are broken:
  // this suite imports them, so it dies at link naming the file. A module is a
  // file that states a top-level import or export. A wrong guess cannot go
  // quiet: `import` in a .cjs is a SyntaxError, and a classic script read as
  // a .mjs is still parsed, only more strictly.
  const texts = scripts.map((path) => readFileSync(path, 'utf8'));
  const isModule = texts.map((text) => /^(?:import\s*["'{*\w$]|export\s*[{*\w])/m.test(text));
  const stem = join(process.env.TEMP || process.env.TMPDIR || '/tmp', 'smoke-scripts-' + process.pid);
  const copies = scripts.map((path, i) => (
    `${stem}-${i}-${basename(path, '.js').replace(/\W/g, '-')}.${isModule[i] ? 'mjs' : 'cjs'}`));
  copies.forEach((copy, i) => writeFileSync(copy, texts[i]));
  const parsed = await nodeCheckAll(copies);
  for (const copy of copies) rmSync(copy, { force: true });
  check('and some are ES modules and some classic scripts',
    isModule.includes(true) && isModule.includes(false));
  // The other witness to what a file is: the tag that loads it. A file that
  // states an export and is loaded without type="module" parses here and
  // fails in the browser.
  const mismatched = [];
  let tagsRead = 0;
  for (const dir of [appDir, ...siblingAppDirs]) {
    for (const page of readdirSync(dir).filter((f) => f.endsWith('.html'))) {
      for (const m of readFileSync(join(dir, page), 'utf8').matchAll(/<script\b[^>]*\bsrc=["']([^"'?#]+)[^>]*>/g)) {
        const i = scripts.indexOf(m[1].startsWith('/') ? join(appDir, '..', '..', m[1]) : join(dir, m[1]));
        if (i === -1) continue;
        tagsRead++;
        if (/\btype=["']module["']/.test(m[0]) !== isModule[i]) mismatched.push(`${page} loads ${m[1]}`);
      }
    }
  }
  // A floor, not a count: with no tag matched, the check below passes on nothing.
  check('the pages\' script tags are found', tagsRead >= 20, `only ${tagsRead}`);
  check('and every page loads each one as the kind it states', mismatched.length === 0, mismatched.join(' | '));
  scripts.forEach((path, i) => {
    const name = path.slice(join(appDir, '..').length + 1).replace(/\\/g, '/');
    check(`${name} parses`, parsed[i].ok,
      parsed[i].stderr.split('\n').slice(0, 3).join(' ').trim());
  });

  // A script that parses can still fail to LOAD. The Codex's catalog editor
  // imported `./js/catalog-fields.js` from a folder that has no js/ - the file
  // had moved apps and its import had not - and the page showed "Checking
  // access…" for three weeks. So every import a page script states is resolved
  // against the tree: a relative one from the script's own folder, an absolute
  // one from the site root, which is the repo root.
  const siteRoot = join(appDir, '..', '..');
  const broken = [];
  let imports = 0;
  for (const path of scripts) {
    const text = readFileSync(path, 'utf8');
    for (const m of text.matchAll(/^\s*(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]/gm)) {
      const spec = m[1] || m[2];
      if (!/^[./]/.test(spec)) continue;
      imports += 1;
      const target = spec.startsWith('/') ? join(siteRoot, spec) : join(path, '..', spec);
      if (!existsSync(target)) {
        broken.push(`${path.slice(siteRoot.length + 1).replace(/\\/g, '/')} imports ${spec}`);
      }
    }
  }
  check('the page scripts state imports to resolve', imports > 20, `only ${imports}`);
  check('every import a page script states resolves to a file', broken.length === 0, broken.join(' | '));
}
}
