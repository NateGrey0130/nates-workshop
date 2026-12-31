// The G.M. dashboard, and the undo toast its pages share with the sheet.
//
// Lifted out of rendered-ui.mjs whole on 2026-12-31.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { appDir, repoRoot, check, section, wantSection, appPath } from '../harness.mjs';
import { functionBody } from './rendered-ui.mjs';

const SECTIONS = [
  'Undo instead of confirm for one-row deletes',
  'The GM dashboard',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  // "Removed X. Undo" in place of confirm() (plan PR 7). What can go wrong
  // silently: a page that calls undoable() without loading the script throws
  // on the click, and a delete that quietly goes back to confirm() - or a
  // character delete that quietly LOSES its confirm - passes every other check.
  section('Undo instead of confirm for one-row deletes');
  {
    const toast = readFileSync(join(appDir, 'js', 'undo-toast.js'), 'utf8');
    check('the helper waits before sending, and sends on leaving the page',
      /setTimeout\(\(\) => send\(p, false\), WINDOW_MS\)/.test(toast)
        && /addEventListener\('pagehide', \(\) => \{ if \(pending\) send\(pending, true\); \}\)/.test(toast)
        && /if \(pending\) send\(pending, false\);/.test(toast),
      'undo-toast.js no longer delays the request, commits on pagehide, or keeps one pending');
    check('and a failed request puts the row back',
      /catch \(err\) \{[\s\S]{0,200}p\.restore\(\)/.test(toast),
      'a failed delete would leave a row that looks deleted and is not');
    // The campaign's deletes live in the shared views (shared/js/campaign/),
    // which reach the toast through the page's adapter - so the PAGE must load
    // the helper before its own script, which hands `undoable` over at init.
    const shared = (f) => ['shared/js/campaign', f];
    for (const [page, script, fns] of [
      ['character-sheet', 'sheet.js', [['removeItem', null], ['removeVessel', null]]],
      ['campaign', 'campaign.js', [['removeEntry', shared('notes.js')], ['remove', shared('people.js')], ['dropItem', null]]],
      ['gm-tools', 'dashboard.js', [['deletePicture', shared('setting.js')]]],
    ]) {
      const html = readFileSync(join(repoRoot, 'apps', page, 'index.html'), 'utf8');
      const pageSrc = readFileSync(join(repoRoot, 'apps', page, script), 'utf8');
      const at = (s) => html.indexOf(s);
      check(`${page} loads the helper before ${script}`,
        at('/apps/character-creator/js/undo-toast.js') > 0
          && at('/apps/character-creator/js/undo-toast.js') < at(`src="${script}"`),
        `${page}/index.html does not load undo-toast.js ahead of ${script}`);
      if (page !== 'character-sheet') {
        check(`and ${script} hands it to the shared views`, /ui: \{\s*esc: escHtml, escJs, undoable,/.test(pageSrc),
          `${script} does not pass undoable in its adapter`);
      }
      for (const [fn, where] of fns) {
        const file = where ? join(repoRoot, ...where) : join(repoRoot, 'apps', page, script);
        const src = readFileSync(file, 'utf8');
        const body = functionBody(src, `function ${fn}(`) || '';
        const label = where ? where[1] : script;
        check(`${label} ${fn}() uses the undo toast, not confirm()`,
          /undoable\(\{/.test(body) && !/confirm\(/.test(body) && !/modal\(/.test(body) && /keepalive/.test(body),
          `${fn} is back on a question, or its request would not survive the page closing`);
      }
    }
    const sheetSrc = readFileSync(join(repoRoot, 'apps', 'character-sheet', 'sheet.js'), 'utf8');
    const settingSrc = readFileSync(join(repoRoot, 'shared', 'js', 'campaign', 'setting.js'), 'utf8');
    check('and deleting a whole character, or a whole GM page, still asks first',
      /await confirmDialog\(`Delete \$\{c\.name\} \(level/.test(sheetSrc)
        && /await M\.ctx\.ui\.modal\(`Delete "\$\{S\.entry\.title\}"/.test(settingSrc),
      'a character or a GM page can now be deleted without a question');
    // A native alert box froze the sheet mid-session until it was dismissed, and
    // the sheet had 38 of them beside a flash() that already said the same
    // things in #msg. Every one is now flash(), or fieldErr() beside the field
    // the error is about. confirm() is not this check's business.
    const sheetAlerts = sheetSrc.split('\n').map((l, i) => [i + 1, l])
      .filter(([, l]) => /(?<![.\w])alert\(/.test(l)).map(([n]) => n);
    check('the sheet has no alert(): it flashes into #msg, or says it beside the field',
      !sheetAlerts.length, `alert( at sheet.js:${sheetAlerts.join(', ')}`);
  }

  // ---------- The GM dashboard ----------
  // The roster and the GM notes share a row; the journal runs full width under
  // them. Two of these pin things the redesign brief got wrong, so they are
  // worth more than the layout they describe.
  section('The GM dashboard');
  {
    const js = readFileSync(appPath('dashboard.js'), 'utf8');
    const css = readFileSync(join(appDir, 'styles.css'), 'utf8');
    const html = readFileSync(appPath('dashboard.html'), 'utf8');

    check('the dashboard has its own container',
      /\.wrap\.wrap-dash \{ max-width: 1280px; \}/.test(css), 'wrap-dash is gone');
    check('and dashboard.html asks for it',
      /<main class="wrap wrap-dash">/.test(html), 'the dashboard is back on the 900px container');

    check('the roster and the rail sit side by side',
      /\.dash-grid \{[\s\S]*?grid-template-columns: minmax\(0, 1fr\) 380px;/.test(css),
      'the dash grid is gone');
    check('and stack below 1100px',
      /@media \(max-width: 1100px\) \{[\s\S]*?\.dash-grid \{ grid-template-columns: 1fr; \}/.test(css),
      'the rail never collapses');

    // The notes panel is GM-only. A player gridded against it would get a 380px
    // column of nothing beside a squeezed roster, so the class is conditional.
    check('the grid is only applied when there is a rail to fill',
      /class="\$\{D\.isGm \? 'dash-grid' : ''\}"/.test(js),
      'a player gets a two-column layout with an empty rail');
    check('and the notes panel is still GM-only',
      /\$\{D\.isGm \? `/.test(js), 'the GM notes are no longer gated');

    // XP to CHOSEN characters (plan PR 6). The award reads the ticked party,
    // never the whole roster; the tick is stored as who is LEFT OUT, so a
    // roster refresh or a new arrival cannot silently drop someone; and an
    // NPC never gets a tick, since the award skips NPCs whatever is ticked.
    check('XP goes to the ticked party members, not the whole roster',
      /const party = xpTargets\(\);/.test(js)
        && /xpTargets = \(\) => xpParty\(\)\.filter\(\(c\) => !D\.xpSkip\.has\(c\.id\)\)/.test(js)
        && /xpParty = \(\) => D\.roster\.filter\(\(c\) => c\.kind !== 'npc'\)/.test(js),
      'the XP award no longer honours the ticks, or has started paying NPCs');
    check('and an NPC row has no tick to offer',
      /D\.isGm && c\.kind !== 'npc'\s*\? `<input type="checkbox" class="gm-xp-pick/.test(js),
      'the roster offers an XP tick the award would ignore');

    // Source order: notes before journal, which is the "surface it" change.
    // The journal panel is the shared notes view's feed now
    // (shared/js/campaign/notes.js), placed where this page calls it.
    check('the notes come before the journal',
      js.indexOf('gm-notes') > 0 && js.indexOf('gm-notes') < js.indexOf('C.notes.feedHtml('),
      'the notes panel is still below the journal');

    // Read DOWN the column, so the digits line up. This one never had a
    // font-family, so phase 2 - which moved rules that named a face - did not
    // touch it, and it kept proportional figures. Measured at `normal` on the
    // live page before the fix.
    const pools = css.match(/\.pools-cell \{[^}]*\}/)?.[0] || '';
    check('the pools column has tabular figures',
      /font-variant-numeric: tabular-nums/.test(pools),
      'pools read down a column with proportional digits');
    // THE FACE THIS PINS MOVED ON 2026-09-20 and the claim got stronger rather
    // than weaker. Board & Tissue sets every run of figures in a real mono face
    // instead of the condensed display face, so "like every other numeric
    // column" now means --font-mono. font-stretch: 75% is unchanged and still
    // asserted: Martian Mono's width axis starts at 75%, so the same
    // declaration that gave Saira its condensed instance gives Martian Mono its
    // narrowest one, which is what keeps a 44px pool value inside its card.
    check('and the figure face, like every other numeric column',
      /var\(--font-mono\)/.test(pools) && /font-stretch: 75%/.test(pools),
      'the pools column is the one numeric column still on the display face');
  }
}
