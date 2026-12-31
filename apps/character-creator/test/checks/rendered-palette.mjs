// Board & Tissue's component rules, and the landing page's own copy of the
// palette.
//
// Lifted out of rendered-ui.mjs whole on 2026-12-31.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { appDir, repoRoot, check, section, wantSection, appPath } from '../harness.mjs';
import { printCss } from './rendered-ui.mjs';

const SECTIONS = [
  'Board & Tissue: the chip column and the mark',
  'The front door agrees with the rooms',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  // ---------- Board & Tissue's two component rules ----------
  // The palette and the faces landed first and are measured elsewhere (the F55
  // section in smoke.mjs runs over both live palettes). These are the two
  // rules the WORLD rests on, and both are the kind of thing a later tidy
  // removes without noticing what it was for.
  section('Board & Tissue: the chip column and the mark');
  {
    const css = readFileSync(join(appDir, 'styles.css'), 'utf8');
    const sheet = readFileSync(appPath('sheet.js'), 'utf8');

    // A ::before rather than a border-left, and the difference is not
    // cosmetic: a border-left REPLACES one of the box's four sides, which is
    // what turns a block into a callout. The chip sits behind the whole block
    // with all four borders still drawn.
    check('the chip is a column of board, not a border',
      /\.box::before \{[\s\S]{0,200}?width: 13px;/.test(css)
      && !/^\.box \{[^}]*border-left:/m.test(css),
      'the chip column is gone, or became a border-left');
    check('and its padding makes room for it',
      /^\.box \{[^}]*padding-left: 13px;/m.test(css));

    // data-col already ranked the boxes; the chip is the third thing that rank
    // buys. If someone re-points these at status colours the hue table in the
    // :root block stops being true, so the mapping is pinned by name.
    const chips = ['a', 'b', 'c']
      .filter((c) => new RegExp(`\\.box\\[data-col="${c}"\\] \\{ --chip:`).test(css));
    check('every column rank carries its own chip', chips.length === 3, 'have: ' + chips.join(', '));
    check('and the identity block takes the accent, being the document’s subject',
      /\.box\.identity \{ --chip: var\(--accent\); \}/.test(css));

    // Furniture does not print; state does. Both halves asserted, because
    // suppressing the wrong one is the easy mistake.
    check('the chip does not reach paper',
      /^\s*\.box::before \{ display: none; \}/m.test(printCss(css)),
      '13px of ink down every block on a three-page sheet');

    // THE MARK REPLACES AN OPACITY, which is the whole point of it. If the
    // class stops being emitted the rows silently go back to being told apart
    // by a 0.45 dim on the button alone.
    check('a power out of reach is marked, not merely dimmed',
      /\.power-row\.short::before \{/.test(css)
      && /\.power-row\.short > span:first-child \{[\s\S]{0,140}?text-decoration: line-through;/.test(css));
    check('the row grid made a cell for the mark',
      /\.power-row \{[\s\S]{0,160}?grid-template-columns: 10px 1fr auto auto;/.test(css),
      'the mark has no column, so it is sharing one with the name');
    check('and the sheet emits the class on the same condition usePower guards on',
      /const short = cost != null && left != null && left < cost;/.test(sheet)
      && /class="power-row\$\{short \? ' short' : ''\}"/.test(sheet),
      'the mark and the disabled button could now disagree');
    check('the shortfall says how much, which the dim never could',
      /class="short-by">short \$\{cost - left\}/.test(sheet));
    // Not gated on write access: a read-only sheet still answers "can she cast
    // this", and that is most of what the question is for.
    check('and it is not gated on write access',
      !/const short = w &&/.test(sheet));

    // A LONG POOL SHRINKS RATHER THAN CLIPS. Four digits overflowed the input
    // that clips them at every card width the grid can produce - before the
    // figure face as well as after it.
    const layout = readFileSync(join(appDir, 'js', 'sheet-layout.js'), 'utf8');
    check('the pool value takes its size from a property, not a literal',
      /\.vital \.val \{ font-size: var\(--val-size, 44px\);/.test(css),
      'the 44px is hard-coded again, so a long value has nothing to shrink to');
    check('and four and five digits each have one',
      /\.vital\[data-digits="4"\] \{ --val-size: 32px; \}/.test(css)
      && /\.vital\[data-digits="5"\] \{ --val-size: 26px; \}/.test(css));

    // THE SPECIFICITY IS THE POINT. Sized on .vital and read by .val, the two
    // font-size declarations tie at (0,2,0) and the print block wins on source
    // order. A `.vital[data-digits] .val` selector would be (0,3,0) and would
    // print a 32px number on a 10pt sheet - silently, because the print check
    // greps for a string that would still be sitting there.
    check('the size is set on the card, so the print rule still outranks it',
      !/\.vital\[data-digits="[45]"\] \.val \{/.test(css),
      'a (0,3,0) selector would beat the print rule');

    // It has to move WITH the value. paintPool is where a stepper, a damage
    // press and a queued change all land, so a pool crossing 999 either way
    // would otherwise keep whatever size it was first drawn at.
    check('the digit count is emitted on render',
      /data-digits="\$\{Math\.min\(digits, 5\)\}"/.test(layout));
    check('and repainted when the value changes, in both directions',
      /card\.setAttribute\('data-digits'/.test(layout)
      && /card\.removeAttribute\('data-digits'\)/.test(layout),
      'a pool dropping back under 1000 would keep the smaller size');
  }

  // ---------- The front door agrees with the rooms ----------
  // index.html does not load /shared/styles.css (nor does Marvel Heroes, which is
  // its own visual system) - it is deliberately self-contained - so it carries its own copy of the palette under
  // its own names. That copy drifted for the whole of the Rust & Ash redesign:
  // every app behind it was retoned in phase 1 and the landing page stayed blue
  // and violet until it was done deliberately, months of commits later.
  //
  // A comment already told it to keep in step and did not stop that happening.
  // This compares the values.
  //
  // It lives in this suite because no suite owns repo-root files and this is the
  // one that already reaches outside its own app.
  section('The front door agrees with the rooms');
  {
    const landing = readFileSync(join(repoRoot, 'index.html'), 'utf8');
    // THE ROOMS THIS DOOR OPENS ONTO ARE THE RPG SUITE, and since 2026-09-20
    // that is no longer shared/styles.css. Board & Tissue retoned the five RPG
    // apps through a :root in apps/character-creator/styles.css and left
    // FilamentForge and MediaVault on shared's Ley Verdigris, so comparing the
    // landing page against shared would now assert that the front door matches
    // the two apps it is deliberately NOT toned like. The hub is
    // orange because the suite is.
    const shared = readFileSync(join(appDir, 'styles.css'), 'utf8');

    // Comments first: the stylesheet records its measured contrast ratios
    // in prose that names the tokens, and a line reading
    // `--bg-primary: --text-primary 14.74, ...` matches a naive search.
    const noComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '');
    const declared = (src, name) =>
      (noComments(src).match(new RegExp(`--${name}:\\s*([^;]+);`)) || [])[1]?.trim().toLowerCase();

    // Its names are its own; the values have to match by ROLE.
    const pairs = [
      ['bg', 'bg-primary'], ['bg-card', 'bg-card'], ['border', 'border'],
      ['text', 'text-primary'], ['text-sub', 'text-secondary'],
      ['text-muted', 'text-muted'], ['accent', 'accent'],
      ['accent2', 'accent-secondary'], ['success', 'success'], ['warning', 'warning'],
    ];
    const wrong = pairs.filter(([here, there]) =>
      declared(landing, here) !== declared(shared, there));
    check('every colour on the landing page is the shared one under another name',
      wrong.length === 0,
      wrong.map(([a, b]) =>
        `--${a} is ${declared(landing, a)} where --${b} is ${declared(shared, b)}`).join('; '));

    // The two things phase 1 did to .logo, which this page's h1 had too.
    check('the wordmark is a colour, not a gradient clipped to text',
      !/-webkit-background-clip: text/.test(landing),
      'the hero still paints its heading with a gradient');
    check('and nothing here casts a shadow, because --shadow is none',
      !/box-shadow/.test(landing), 'a card still has a blur under it');

    // The same finding as the wizard's .st.na, on the same kind of element.
    check('the coming-soon card is not dimmed below readable',
      !/\.card-soon \{[^}]*opacity/.test(landing),
      'opacity on that card measured 2.48:1 on its description text');

    // WORKSHOP-UI-AUDIT W2. The cards are drawn icons now, and that rests on
    // ONE deliberate inconsistency: `icon` is the only manifest field the
    // renderer does not pass through esc(); `href` is escaped like the rest.
    // Escaping `icon` would print the markup as text on every card, and
    // nothing else would look wrong — so the omission is asserted here rather
    // than left to a comment. index.html points at this check by name; if it
    // moves, fix that comment too.
    const manifest = JSON.parse(readFileSync(join(repoRoot, 'apps', 'manifest.json'), 'utf8'));
    check('every card icon is drawn markup rather than an emoji glyph',
      manifest.apps.length > 0 && manifest.apps.every((a) => /^<svg\b/.test(a.icon || '')),
      manifest.apps.map((a) => `${a.slug || '(soon)'}=${(a.icon || '').slice(0, 12)}`).join(' '));
    check('and the renderer still does not escape it, which is what makes that work',
      /<div class="card-icon">\$\{app\.icon\}<\/div>/.test(landing),
      'esc() around app.icon would print five cards of SVG source');
    check('while the fields a person types stay escaped',
      /\$\{esc\(app\.name\)\}/.test(landing) && /\$\{esc\(app\.description\)\}/.test(landing),
      'name or description lost its esc()');

    // The hub and the Sourcebooks pages escape with shared/js/ui.js's escHtml,
    // each under the local name `esc`. Until 2026-12-30 each carried an escaper
    // of its own, the hub's left a double quote alone, and `href` went into its
    // attribute raw.
    const cardLinks = landing.match(/<a class="card" href="[^"]*"/g) || [];
    check('both card links put href through the escaper',
      cardLinks.length === 2 && cardLinks.every((l) => l.endsWith('href="${esc(href)}"')),
      cardLinks.join(' ') || 'no <a class="card" template found');
    // escHtml leaves an apostrophe alone, so an escaped value in a
    // single-quoted attribute would not be safe. Neither file has one.
    const sbApp = readFileSync(join(repoRoot, 'apps', 'sourcebooks', 'app.js'), 'utf8');
    const ownEscaper = (src) => [
      /\.replace\([^\n]*&amp;/.test(src) && 'a .replace() that writes &amp;',
      /\.textContent\s*=[^\n]*\s+return \w+\.innerHTML/.test(src) && 'a textContent to innerHTML round trip',
      !/const esc = \(s\) => escHtml\(s \?\? ''\);/.test(src) && 'esc is not escHtml',
      /='\$\{esc\(/.test(src) && 'an escaped value in a single-quoted attribute',
    ].filter(Boolean);
    const escaperFaults = [['index.html', landing], ['apps/sourcebooks/app.js', sbApp]]
      .flatMap(([file, src]) => ownEscaper(src).map((f) => `${file}: ${f}`));
    check('neither the hub nor Sourcebooks carries an escaper of its own',
      escaperFaults.length === 0, escaperFaults.join('; '));
    // A page that loads its script first finds no escHtml, and draws nothing.
    const uiTag = '<script src="/shared/js/ui.js"></script>';
    const loadsLate = [
      ['index.html', landing, '<script>'],
      ...['palladium', 'marvel'].map((s) => [`apps/sourcebooks/${s}/index.html`,
        readFileSync(join(repoRoot, 'apps', 'sourcebooks', s, 'index.html'), 'utf8'),
        '<script type="module" src="../app.js"></script>']),
    ].filter(([, src, own]) => {
      const at = src.indexOf(uiTag);
      return at < 0 || src.indexOf(own) < at;
    }).map(([file]) => file);
    check('and all three pages load shared/js/ui.js before their own script',
      loadsLate.length === 0, loadsLate.join(' '));

    // The hub is sectioned by manifest group since 2026-09-23. An app whose
    // group is misspelt still renders - in the last, catch-all section - so a
    // typo moves a tile and nothing on the page looks broken. This is the
    // only place that notices.
    const groupIds = (manifest.groups || []).map((g) => g.id);
    const ungrouped = manifest.apps.filter((a) => !groupIds.includes(a.group));
    check('every app names a group the manifest declares',
      groupIds.length > 0 && ungrouped.length === 0,
      groupIds.length ? ungrouped.map((a) => `${a.slug || '(soon)'}=${a.group}`).join(' ')
        : 'the manifest has no groups list');
    check('and the section titles are escaped like the other typed fields',
      /\$\{esc\(g\.title\)\}/.test(landing), 'g.title reaches innerHTML unescaped');

    // A tile with `href` in place of a slug is a site outside this repo
    // (Surf the Stream, 2026-10-21). It names no directory, so groups.mjs
    // has nothing to own and skips it; this is the check that reads it.
    // Escaping does not judge a scheme, so it must be a plain https URL, and
    // the hub must open it in a new tab without handing that tab window.opener.
    const outside = manifest.apps.filter((a) => 'href' in a);
    check('the manifest holds at least one tile that leaves the site', outside.length > 0,
      'no app has an href, so the next check judges nothing; if the last outside tile was removed on purpose, remove this check with it');
    check('a tile that leaves the site is an https URL and names no directory',
      outside.every((a) => !a.slug && /^https:\/\/[a-z0-9.-]+\/[^"'<>\s]*$/.test(a.href)),
      outside.map((a) => `${a.name}=${a.slug}|${a.href}`).join(' '));
    check('and the hub opens it in a new tab, saying so on the tag',
      /href="\$\{esc\(href\)\}" target="_blank" rel="noopener"/.test(landing)
      && /\$\{out \? ' ↗' : ''\}<\/span>/.test(landing),
      'the external branch of card() lost target, rel or its arrow');
  }
}
