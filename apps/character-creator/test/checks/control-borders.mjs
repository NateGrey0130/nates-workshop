// The contrast of a border that identifies a control.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { appDir, repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['A border that identifies a control clears 3:1 (UI-AUDIT F55)'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('A border that identifies a control clears 3:1 (UI-AUDIT F55)');
{
  // The first contrast arithmetic in this suite. It exists because F6 shipped a
  // token raise, recorded the measured ratios in a comment, and the comment was
  // the only thing holding them - by 2026-09-12 every figure in F6's own text
  // was stale and the substance still held, which is the worst combination to
  // read. This recomputes from the declared values.
  const sharedCss = readFileSync(join(repoRoot, 'shared', 'styles.css'), 'utf8');
  const appCss = readFileSync(join(appDir, 'styles.css'), 'utf8');
  const noComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '');
  const tokenIn = (src, name) =>
    (noComments(src).match(new RegExp('--' + name + ':\\s*(#[0-9a-fA-F]{6});')) || [])[1];

  const lum = (h) => {
    const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  // 0 for anything that is not a six-digit hex, so a DELETED token fails these
  // checks instead of throwing and taking the other 1958 down with it. Proven
  // by stashing the stylesheets: the section reports nine failures, not a stack
  // trace.
  const ratio = (a, b) => {
    if (!/^#[0-9a-fA-F]{6}$/.test(a || '') || !/^#[0-9a-fA-F]{6}$/.test(b || '')) return 0;
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };

  // TWO PALETTES ARE LIVE SINCE 2026-09-20, so this runs twice. Board & Tissue
  // retoned the five RPG apps through a :root in THIS app's stylesheet, which
  // those five load after shared; FilamentForge and MediaVault load their own
  // file instead and keep shared's Ley Verdigris. Checking only
  // shared would have left the palette the RPG suite actually renders with
  // entirely unmeasured - and it is the one that changed.
  //
  // The override is read on its own rather than merged over shared: it declares
  // every token in this section, so a value that silently stopped being
  // overridden should fail here rather than fall back and pass.
  const palettes = [
    ['the RPG suite', appCss],
    ['the other three apps', sharedCss],
  ];

  for (const [who, css] of palettes) {
    const token = (n) => tokenIn(css, n);
    const grounds = ['bg-primary', 'bg-secondary', 'bg-tertiary'].map((n) => [n, token(n)]);
    check('every ground and both border tokens are declared as hex for ' + who,
      grounds.every(([, v]) => !!v) && !!token('border') && !!token('border-control'),
      JSON.stringify(grounds));

    // The point of the finding: a control edge owes 3:1 on every ground it can
    // be drawn on, and --border cannot carry one.
    for (const [name, bg] of grounds) {
      const r = ratio(token('border-control'), bg);
      check('--border-control clears 3:1 on --' + name + ' for ' + who, r >= 3, r.toFixed(2));
    }
    // And the pair that IS the depth idiom is deliberately still below it, so a
    // later "tidy" that points a control at --border-strong fails here. The
    // token must be declared: ratio() answers 0 for a missing one, and 0 < 3.
    check('--border-strong is still NOT a control colour for ' + who
      + ', which is why F55 added a third token',
      !!token('border-strong') && ratio(token('border-strong'), token('bg-tertiary')) < 3,
      token('border-strong') ? ratio(token('border-strong'), token('bg-tertiary')).toFixed(2) : '--border-strong is not declared as hex');
  }

  // The three call sites the finding moved, and the ones it deliberately did not.
  // `.mc-btn` rides on the same rule: the shared campaign views' buttons
  // (shared/js/campaign/) are this button under another name, not a second one.
  check('the shared button takes it', /\.btn, \.mc-btn \{[\s\S]{0,400}?border: 1px solid var\(--border-control\);/.test(sharedCss));
  check('every text-entry control takes it',
    /input\[type=text\], input\[type=number\], select, textarea \{[\s\S]{0,400}?border: 1px solid var\(--border-control\);/.test(appCss));
  check('and the stepper state that N4 left carrying itself',
    /\.st\.na \{ border-bottom-style: dashed; border-bottom-color: var\(--border-control\);/.test(appCss));
  check('plate edges are left on --border, so the lit-edge idiom survives',
    (appCss.match(/var\(--border\)/g) || []).length > 10);
}
}
