// The print stylesheet: what reaches paper.
//
// Lifted out of rendered-ui.mjs whole on 2026-12-31.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { appDir, check, section, wantSection } from '../harness.mjs';
import { printCss } from './rendered-ui.mjs';

const SECTIONS = [
  'The printed sheet',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  // ---------- The printed sheet ----------
  // Paper is not a screen, and every rule here exists because a screen decision
  // reached it and cost pages. The numbers in the comments are from real print
  // renders, so a change that undoes one of these shows up as a longer sheet
  // rather than as a failing assertion - which is why these pin the mechanism.
  section('The printed sheet');
  {
    const css = readFileSync(join(appDir, 'styles.css'), 'utf8');
    const print = printCss(css);

    // ONE PRINT BLOCK, AND IT IS LAST. There were eight, each beside the screen
    // rules it undid, and a print rule that sits before a screen rule of equal
    // specificity loses to it on paper: order decided what printed. Last in the
    // file, no screen rule can come after one. Comments are stripped first, since
    // the stylesheet mentions `@media print` in prose.
    const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const printBlocks = (bare.match(/@media\s+print\b/g) || []).length;
    check('the stylesheet has one print block',
      printBlocks === 1, `${printBlocks} @media print blocks; put the new rule in the one at the end of the file`);
    const lastAt = bare.lastIndexOf('@media print');
    let depth = 0, end = -1;
    for (let j = bare.indexOf('{', lastAt); j < bare.length && j >= 0; j++) {
      if (bare[j] === '{') depth++;
      else if (bare[j] === '}' && --depth === 0) { end = j; break; }
    }
    check('and nothing comes after it',
      end > 0 && bare.slice(end + 1).trim() === '',
      'a rule sits after the print block, where it can outrank a print rule on paper');

    // Multicol, not grid. A grid row is as tall as its tallest box, so a long
    // list beside a short one leaves the rest of the row blank; measured at five
    // pages either way before this changed.
    check('the body flows in columns on paper',
      /\.sheet-grid\.sheet-3 \{[\s\S]*?columns: 2;/.test(print),
      'paper is back on a grid, which leaves a row as tall as its tallest box');
    check('and the inner grids are plain blocks so the flow is continuous',
      /\.sheet-grid\.sheet-3 \.tabpanel > \.sheet-grid \{ display: block; \}/.test(print),
      'the inner grids still lay out on their own');

    // The page-count driver.
    check('short boxes stay whole',
      /\.sheet-grid\.sheet-3 \.box \{ break-inside: avoid;/.test(print),
      'a six-row box may now split for no reason');
    const longLists = ['equipment', 'class-skills', 'related-skills',
      'secondary-skills', 'skill-programs', 'psionics-magic', 'journal'];
    const missing = longLists.filter((b) =>
      !new RegExp(`\\.sheet-grid\\.sheet-3 \\.box\\[data-box="${b}"\\]`).test(print));
    check('and the long lists are allowed to split', missing.length === 0,
      `still unbreakable: ${missing.join(', ')} — an unbreakable long list pushes a page and leaves it blank`);
    // Specificity, not order alone: .sheet-grid.sheet-3 .box is (0,3,0) and the
    // exception must match it or the exception silently loses.
    check('the exception can actually win',
      print.indexOf('break-inside: auto') > print.indexOf('.sheet-grid.sheet-3 .box { break-inside: avoid'),
      'the break-inside exception is stated before the rule it overrides');

    // Screen decisions that must not reach paper. Each of these was measured.
    check('the 44px pool value does not go to paper',
      /\.vital \.val \{ font-size: 17px/.test(print), 'a 44px pool value prints');
    check('nor the prose cap',
      /\.box\[data-box\] \.box-body \{ max-width: none; \}/.test(print),
      '66ch is narrower than a page column and runs the sheet long');
    check('nor the three-column assignments',
      /grid-column: auto;/.test(print), 'boxes keep their screen columns on paper');
    check('the pools know there are five of them',
      /\.vitals \{ grid-template-columns: repeat\(5, 1fr\); \}/.test(print),
      'auto-fit gives eight tracks for five pools on a page');

    // The pool value reaches paper through the <b>, because print hides inputs.
    check('every pool still prints its number',
      /\.vital \.val b \{ display: inline !important; \}/.test(print),
      'the pools print blank');
    check('and the screen affordances do not',
      /\.vital \.bar, \.vital \.steppers \{ display: none !important; \}/.test(print),
      'the bar or the steppers print');

    check('the tab bar is hidden explicitly, not by the button rule',
      /\.tabbar \{ display: none !important; \}/.test(print),
      'the tab bar is a div and the blanket button rule does not reach it');

    // The same trap as the pool <b> above, and it was walked straight into: a
    // power name with a description became a <button> so it could be pressed,
    // and the blanket rule deleted every spell name from the printed sheet —
    // a P.P.E. column with nothing left to say what it was for. A print render
    // found it and nothing on screen could have. The fixture that caught it is
    // test/fixtures/print-power-desc.html; plan 20 has the rest.
    // These three read every print block. There is one now, but the split
    // they were written against had the power rules in a different block from
    // the multicol layout, and reading them all costs nothing.
    const everyPrint = css.split('@media print').slice(1).join('\n@media print ');
    check('a power name that became a button still prints',
      /\.power-toggle \{ display: inline !important;/.test(everyPrint),
      'the blanket button rule is deleting spell names from paper');
    check('but its caret does not, being an affordance',
      /\.power-toggle::after \{ display: none !important; \}/.test(everyPrint),
      'a press-me caret prints beside every named power');
    check('and a held power description stays off paper',
      /\.power-desc \{ display: none !important; \}/.test(everyPrint),
      'about 8,000 characters of book prose per character, roughly three pages');
  }
}
