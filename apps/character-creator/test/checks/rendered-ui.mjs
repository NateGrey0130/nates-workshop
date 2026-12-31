// The helpers the markup checks share: a print or media block cut out of a
// stylesheet, a function cut out of a page's source, and the wizard's System
// step run on its own. This file announces no section of its own.
//
// Every section it held moved on 2026-12-31. A document that names this file for
// one means one of: rendered-sheet-numbers, rendered-sheet-pools, rendered-sheet-layout,
// rendered-sheet-pickers, rendered-sheet-saves, rendered-sheet-items,
// rendered-pool-writes, rendered-wizard-steps, rendered-wizard-content,
// rendered-gm-pages, rendered-print, rendered-play-mode, rendered-palette,
// rendered-codex, rendered-shared-views, rendered-dialogs.
//
// Those read sheet.js, sheet.html, app.js, index.html, dashboard.js and
// styles.css as TEXT and assert against it, because the render path is
// browser-only and the test cannot execute it. That is the shared property
// that makes them one family - not the feature they cover.
//
// A text check is weaker than running the thing, and the compensation is that
// each one names the symptom it was written for. Keep that: a regex with no
// story is unmaintainable the day it fails.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { appDir, repoRoot } from '../harness.mjs';

// Every @media print block's body, brace-matched and concatenated.
//
// This replaces `css.slice(css.lastIndexOf('@media print'))`, which assumed the
// LAST print block was the sheet's. styles.css had seven of them (one since
// 2026-10-27, held there by 'The printed sheet'), and appending
// an eighth for the codex retargeted eighteen assertions at it — all eighteen
// failed at once, which was at least loud. The quiet version of that failure is
// worse: a rule that happens to match in the wrong block reads as a pass. The
// slice also swept up the ordinary screen CSS sitting between two print blocks,
// so a screen rule could satisfy a print assertion.
export const printCss = (css) => mediaCss(css, '@media print').join('\n');

// The body of every block that opens with `query`, in file order.
export function mediaCss(css, query) {
  const out = [];
  let i = 0;
  while ((i = css.indexOf(query, i)) !== -1) {
    const open = css.indexOf('{', i);
    if (open === -1) break;
    let depth = 0;
    let j = open;
    for (; j < css.length; j++) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}' && --depth === 0) break;
    }
    out.push(css.slice(open + 1, j));
    i = j + 1;
  }
  return out;
}

// Cut one function's body out of a source file, on either line ending.
//
// REPO-AUDIT.md G8, and this is what the first CI run on Linux found. Three
// places here sliced a function body by searching for a HARDCODED CRLF -
// `'\r\n}'`, or `String.fromCharCode(13, 10)`. On a LF checkout every one of
// those `indexOf` calls returns -1, and `slice(start, -1)` does not fail: it
// silently returns the whole rest of the file.
//
// That went two ways, and the quiet one is the reason this helper exists rather
// than three small edits:
//
//   * `togglePlay` FAILED loudly - the rest of the file contains `render()`,
//     which is exactly what that check forbids.
//   * `paintPool` PASSED VACUOUSLY. Its `painter` became the rest of the file,
//     so the `src.replace(painter, '')` below it deleted nearly everything and
//     the "no pool write bypasses it" check then searched a handful of lines
//     and found nothing wrong. Green, and testing almost none of the file.
//
// So this returns null when it cannot find both ends, and every caller asserts
// that before using the body. A missing delimiter is now a named failure
// instead of either a confusing one or a silent pass.
//
// The column-0 `}` assumption is the original's and is kept: a function body
// indents its inner braces, so the first line-initial `}` after the signature
// is the function's own.
// The body ends at the first `}` standing at the SIGNATURE'S OWN INDENT, so a
// function inside a module's IIFE (shared/js/campaign/, two spaces in) is read
// to its own close rather than to the end of the whole module - which is where
// a column-0 `}` would be. A top-level function reads exactly as it always did.
export function functionBody(src, signature) {
  const from = src.indexOf(signature);
  if (from === -1) return null;
  const indent = /[ \t]*$/.exec(src.slice(src.lastIndexOf('\n', from) + 1, from))[0];
  const rest = src.slice(from);
  const end = rest.search(new RegExp(`\\r?\\n${indent}\\}`));
  return end === -1 ? null : rest.slice(0, end);
}

// What the wizard's System step writes for a given list of games, by running
// it: renderSystem() is cut out of app.js with the tables it reads and called
// with that list as GAME_SYSTEMS. checks/catalog-editor.mjs asks it too. Null
// when it cannot be cut out; a string starting 'threw:' when it does not run.
export function runSystemStep(games, system) {
  const app = readFileSync(join(appDir, 'app.js'), 'utf8');
  const body = functionBody(app, 'function renderSystem(');
  const escFn = functionBody(readFileSync(join(repoRoot, 'shared', 'js', 'ui.js'), 'utf8'), 'function escHtml(');
  const labels = /const SYSTEM_LABEL = \{[\s\S]*?\};/.exec(app)?.[0];
  const cards = /const SYSTEM_CARDS = \{[\s\S]*?\n\};/.exec(app)?.[0] || '';
  if (!body || !escFn || !labels) return null;
  const el = { innerHTML: '' };
  try {
    new Function('S', '$', 'GAME_SYSTEMS',
      `${escFn}\n}\nconst esc = escHtml;\n${labels}\n${cards}\n${body}\n}\nrenderSystem();`)({ system }, () => el, games);
  } catch (e) { return `threw: ${e.message}`; }
  return el.innerHTML;
}
export const systemCards = (html) =>
  [...(html || '').matchAll(/<button\b[^>]*onclick="pickSystem\('([^']*)'\)[^]*?<\/button>/g)]
    .map((m) => ({ id: m[1], html: m[0] }));
