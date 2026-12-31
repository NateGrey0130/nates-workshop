// Moving through the creation wizard: the rail, the browser's Back button, a
// forward jump, and where keyboard focus goes.
//
// Lifted out of rendered-ui.mjs whole on 2026-12-31.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { appDir, check, section, wantSection, appPath } from '../harness.mjs';
import { mediaCss, functionBody } from './rendered-ui.mjs';

const SECTIONS = [
  'The wizard rail',
  'The browser Back button walks the wizard steps',
  'A forward jump on the rail stops where Forward does',
  'A wizard control keeps keyboard focus when its own change redraws the step',
  'A step change puts focus on the step\'s heading and announces it',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  // ---------- The wizard rail ----------
  // The stepper is a sticky rail, one label per entry of app.js's STEPS, with a
  // summary strip under it.
  // These pin the parts that go wrong quietly.
  //
  // The first one is the reason this section exists. The redesign brief that
  // produced this phase specified `repeat(7, 1fr)` and "seven progress bars",
  // twice, because it was written against a seven-step wizard that has not
  // existed for a long time. A hardcoded column count does not fail loudly when
  // the step list changes - it just puts the last steps off the end of the grid.
  section('The wizard rail');
  {
    const app = readFileSync(join(appDir, 'app.js'), 'utf8');
    const css = readFileSync(join(appDir, 'styles.css'), 'utf8');
    const html = readFileSync(join(appDir, 'index.html'), 'utf8');

    const stepCount = (app.match(/const STEPS = \[([^\]]*)\]/)?.[1] || '')
      .split(',').map((x) => x.trim()).filter(Boolean).length;
    const cols = Number(css.match(/\.step-rail \{[\s\S]*?repeat\((\d+), 1fr\)/)?.[1]);
    check('the rail has one column per step', cols === stepCount,
      `STEPS is ${stepCount} and the grid is ${cols}; the brief said 7`);

    check('the step number is its own element, not text in the label',
      /const stepNum = \(i\) =>[^;]*class="n"/.test(app), 'stepNum does not write class="n"');
    check('and it is padded, so step ten does not shift its column',
      /padStart\(2, "0"\)/.test(app), 'the number is not two digits');

    // The N/A step's full opacity is load-bearing and measured: 1.84:1 at 0.4,
    // 3.49 at 0.75, 4.45 at 0.9. Nothing short of 1 clears the bar.
    const naRule = css.match(/\.step-rail \.st\.na \{[^}]*\}/)?.[0] || '';
    check('a step that does not apply is never dimmed',
      naRule.length > 0 && !/opacity/.test(naRule),
      'opacity is back on .st.na; the comment above it says what that measures');
    check('it is marked by a dashed rule instead',
      /border-bottom-style: dashed/.test(naRule), '.na has lost its dashed border');

    // Seen 2026-12-21, when Martial Arts made it twelve columns (plan sys-04
    // row 10b; the grid has gained columns since): at 15px ADVANCEMENT ran past
    // its column at the wizard's widest, with 2px between labels MARTIAL ARTS
    // and EQUIPMENT read as one phrase, and a
    // wrapped label left every reached step (a <button>, which centres) lower
    // than every unreached one (a <span>). The measurements are in the CSS
    // comment above the phone rail.
    const stRule = css.match(/\.stepper \.step-rail \.st \{[^}]*\}/)?.[0] || '';
    const maxFont = Number(stRule.match(/font-size: clamp\([^,]+,[^,]+,\s*(\d+)px\)/)?.[1]);
    check('the rail labels are capped at 12px, so ADVANCEMENT fits a twelfth of the wizard',
      maxFont > 0 && maxFont <= 12, `the label rule is ${stRule.match(/font-size:[^;]*/)?.[0] || 'missing'}`);
    check('and the columns are at least 6px apart',
      Number(css.match(/\.stepper \.step-rail \{[^}]*gap: \d+px (\d+)px/)?.[1]) >= 6,
      'the rail column gap is under 6px');
    check('and a reached step starts its label at the top, as an unreached one does',
      /\.stepper \.step-rail button\.st \{[^}]*flex-direction: column;[^}]*justify-content: flex-start/.test(css),
      'button.st centres its content again');
    // The home page said "Eleven steps" after the twelfth joined.
    check('the home page counts the steps from STEPS, not in a word',
      /\$\{STEPS\.length\} steps, and the dice/.test(app), 'the home sentence hardcodes a step count');
    // Review's forms were a browser-default <ul>: a bullet past the panel's
    // edge and text larger than the lists beside it.
    check('Review lists its martial art forms without a bullet',
      /\.review-forms \{[^}]*list-style: none/.test(css), '.review-forms has no rule');

    // The strip carries what used to be two paragraphs under the stepper.
    check('the greyed-step sentence lives in the summary strip',
      /<p class="ws-note">[^<]*not apply to this character\.<\/p>/.test(app)
      && !/class="attr-note"[^`]*does not apply/.test(app),
      'the strip has no N/A sentence, or it is still its own paragraph');
    check('and so does the autosave warning',
      /ws-note warn err/.test(app), 'the draft-conflict notice is outside the strip');

    // Derived, stored nowhere new - the plan's constraint.
    const summary = app.slice(app.indexOf('function summaryItems()'),
      app.indexOf('function renderStepper()'));
    check('the summary is built from wizard state', summary.length > 0, 'summaryItems is gone');
    check('and stores nothing of its own',
      !/localStorage|sessionStorage|S\.summary/.test(summary),
      'the summary strip has grown its own state');
    check('every settled item links back to its step',
      /onclick="goStep\(\$\{step\}\)"/.test(summary), 'summary items are not links back');

    // Gold in Palladium, credits in Rifts. The brief said "credits".
    check('money is labelled by the system, not called credits',
      /rules\.currencyLabel\(S\.system\)/.test(summary) && !/'Credits'/.test(summary),
      'the strip hardcodes a currency name');

    // The rail sticks under a header whose height is measured, not assumed.
    check('sizeSticky is shared rather than copied',
      existsSync(join(appDir, 'js', 'sticky.js')), 'js/sticky.js is missing');
    const sheet = readFileSync(appPath('sheet.js'), 'utf8');
    check('and neither page keeps its own copy',
      !/function sizeSticky\(/.test(sheet) && !/function sizeSticky\(/.test(app),
      'a page still defines its own sizeSticky');
    for (const page of ['index.html', 'sheet.html']) {
      check(`${page} loads it`,
        readFileSync(appPath(page), 'utf8').includes('js/sticky.js'),
        `${page} sticks against an unset --header-h`);
    }
    check('the wizard measures the header on render',
      /sticky\.sizeSticky\(\);/.test(app), 'the wizard never measures the header');

    // On a phone the labels go and the bars remain. font-size: 0 rather than
    // display: none, so the button keeps its accessible name.
    // Only that block, and only the label's own rule in it: a slice to the end of
    // the file let any later `font-size: 0.9em` answer for the zero. The
    // display: none half reads the whole file, because no width may hide a step.
    const phone = mediaCss(css, '@media (max-width: 900px)')[0] || '';
    check('the labels are hidden without removing them from the accessibility tree',
      /\.stepper \.step-rail \.st \{[^}]*font-size: 0;/.test(phone)
      && !/\.st \{[^}]*display: none/.test(css),
      'the phone rail shows its labels, or hides the steps outright');
    check('and every step still has a visible track',
      /border-bottom-color: var\(--border\)/.test(phone),
      'unreached steps are transparent, so the phone shows gaps rather than ten bars');

    check('the wizard has its own container',
      /\.wrap\.wrap-wizard \{ max-width: 1180px; \}/.test(css) && /wrap wrap-wizard/.test(html),
      'the rail is back inside a 900px container it does not fit');
  }

  // The browser's Back button used to leave the wizard from whatever step it
  // was on: app.js kept no history, so the only guard was the unload prompt.
  // Each visit to a step is an entry now, the step in history.state only
  // (Nate, 2026-10-12: not the URL hash), and Back walks visits. Text checks,
  // because no gating suite drives a browser (Nate, 2026-10-15); the drive in
  // real Chrome is in the pull request that added this.
  section('The browser Back button walks the wizard steps');
  {
    const app = readFileSync(join(appDir, 'app.js'), 'utf8');
    const render = functionBody(app, 'function render() {');
    const record = functionBody(app, 'function stepHistory() {');
    const go = functionBody(app, 'function goStep(i) {');
    const reach = functionBody(app, 'function reachableStep(want) {');
    const popAt = app.indexOf("window.addEventListener('popstate'");
    const pop = popAt === -1 ? null : app.slice(popAt, app.indexOf('\n});', popAt));
    check('render(), stepHistory(), goStep(), reachableStep() and a popstate listener are all found',
      !!render && !!record && !!go && !!reach && !!pop,
      `render ${!!render}, stepHistory ${!!record}, goStep ${!!go}, reachableStep ${!!reach}, popstate ${!!pop}`);
    if (render && record && go && reach && pop) {
      // Recorded at the end of render() and after the home and saved views
      // have returned, so only a wizard step is ever an entry.
      const saved = render.indexOf('return renderSaved()');
      const call = render.indexOf('stepHistory();');
      check('every wizard render records its step, and the home and saved views do not',
        saved !== -1 && call > saved, 'render() no longer calls stepHistory() after the saved view returns');
      check('goStep() reaches it through render()', /\brender\(\)/.test(go), 'goStep no longer renders');
      check('and the rail\'s step buttons go through goStep()',
        /onclick="goStep\(\$\{i\}\)"/.test(app), 'the rail no longer calls goStep');
      check('a step changed by render pushes an entry whose state names the step and its place',
        /history\.pushState\(\{ wizStep: S\.step, wizBuild: histBuild, wizPos: histPos \}, ''\)/.test(record)
          && /histPos = here \+ 1;/.test(record),
        'stepHistory does not push { wizStep, wizPos } for a new step');
      check('and a render on the step already recorded pushes nothing',
        /at\.wizStep === S\.step\) return;/.test(record), 'every render pushes, so a keystroke is a history entry');
      check('the first render of a build replaces the entry it lands on instead of pushing',
        /at\?\.wizBuild !== histBuild\) \{\s*histPos = here;\s*history\.replaceState\(/.test(record),
        'a new build pushes its first step, so Back on it does not leave the page');
      for (const fn of ['async function newCharacter()', 'async function startWithClass(c)', 'function resumeDraft()', 'function startOver()']) {
        const body = functionBody(app, fn);
        check(`${fn.replace(/^(async )?function /, '')} starts a fresh history`,
          !!body && /freshHistory\(\);/.test(body), `${fn} carries the last build's history on`);
      }
      // The step is in the state only. A URL argument, or any write to the
      // address, would put it in the address bar (the ruling not taken).
      check('the step never reaches the address',
        !/history\.(pushState|replaceState)\(\{[^}]*\}, '', /.test(app) && !/location\.hash\s*=[^=]/.test(app),
        'a history call or an assignment carries the step into the URL');
      check('the popstate listener sets the step from the entry and renders',
        /S\.step = reachableStep\(want\)/.test(pop) && /render\(\)/.test(pop) && /ev\.state\?\.wizStep/.test(pop),
        'popstate no longer restores the step');
      check('and renders without pushing',
        /histRestoring = true/.test(pop) && !/pushState/.test(pop)
          && /if \(histRestoring \|\| /.test(record),
        'a Back would add an entry, so Forward is lost and history grows on every press');
      // Entries outlive their build: Chrome keeps them across a reload, and a
      // second build in the tab sits after the first. Passed over, so Back on
      // a build's first step still leaves the page.
      check('another build\'s entry, or one reached from the home or saved view, is passed over',
        /ev\.state\.wizBuild !== histBuild \|\| S\.home \|\| S\.savedId\) \{\s*if \(dir\) history\.go\(dir\);\s*return;/.test(pop),
        'popstate shows an old build\'s step, or redraws a step over the home or saved view');
      check('in the direction the button was going',
        /const dir = Math\.sign\(pos - histPos\);/.test(pop), 'popstate cannot tell Back from Forward');
      // Back never undoes a class or system change, and never passes a gate.
      check('Back and Forward land no higher than the furthest step reached',
        /S\.maxStep \?\? 0/.test(reach), 'an entry above maxStep is shown as it stands');
      check('nor past a step whose own Next button is refusing',
        /forwardStop\(/.test(reach), 'Forward walks past a blocked step');
      check('nor on a step that does not apply', /!stepApplies\(i\)/.test(reach),
        'an entry naming a skipped step is shown');
      check('and change nothing but the step',
        !/pickClass|pickSystem|resetBuild|recompose|S\.rcc\s*=/.test(pop + reach),
        'Back reapplies or undoes a class or system change');
    }
  }

  // The rail made a visited step past the current one a button whenever the
  // CURRENT step had no blocker, so a jump from Race to Skills walked past an
  // unmet Attributes minimum that Forward stops at. Rendered rather than read:
  // renderStepper(), reachableStep() and the walk they share are lifted out of
  // app.js and drawn against a stand-in build, with every step on the rail
  // compared with where Forward would land.
  section('A forward jump on the rail stops where Forward does');
  {
    const app = readFileSync(join(appDir, 'app.js'), 'utf8');
    const stepper = functionBody(app, 'function renderStepper() {');
    const reach = functionBody(app, 'function reachableStep(want) {');
    const stop = functionBody(app, 'function forwardStop(to) {');
    const steps = app.match(/const STEPS = \[[^\]]*\];/)?.[0];
    const named = app.match(/const ST = Object\.fromEntries\([^\n]*/)?.[0];
    const num = app.match(/const stepNum = \(i\) => [^\n]*/)?.[0];
    check('renderStepper(), reachableStep(), forwardStop(), STEPS, ST and stepNum are all found',
      !!stepper && !!reach && !!stop && !!steps && !!named && !!num,
      `renderStepper ${!!stepper}, reachableStep ${!!reach}, forwardStop ${!!stop}, STEPS ${!!steps}, ST ${!!named}, stepNum ${!!num}`);
    // forwardStop() is lifted when present and the rest runs without it, so
    // the rail is still drawn and judged on a tree that has lost the helper.
    if (stepper && reach && steps && named && num) {
      const lib = new Function(`${steps}\n${named}\nreturn { STEPS, ST };`)();
      const { ST } = lib;
      const N = lib.STEPS.length;
      // One build drawn: `blocked` are the steps whose own Next refuses, `na`
      // the steps that do not apply. Returns the indices the rail made buttons
      // and the step Forward would land on for each wanted step.
      const draw = ({ step, maxStep, blocked = [], na = [] }) => {
        const page = { stepper: { innerHTML: '' } };
        const S = { step, maxStep, home: false, rcc: { name: 'X' } };
        const built = new Function('S', 'stepBlocker', 'stepApplies', '$', 'document', 'sticky',
          'summaryItems', 'draftWorthSaving', 'esc',
          `${steps}\n${named}\n${num}\n${stop ? `${stop}\n}` : ''}\n${reach}\n}\n${stepper}\n}\nreturn { renderStepper, reachableStep };`)(
          S, (k) => (blocked.includes(k) ? 'blocked' : ''), (k) => !na.includes(k),
          (id) => page[id], { querySelector: () => null }, { sizeSticky() {} },
          () => [], () => false, (x) => String(x));
        built.renderStepper();
        const rail = page.stepper.innerHTML.match(/<div class="step-rail">([\s\S]*?)<\/div>/)?.[1] || '';
        const buttons = [...rail.matchAll(/<button [^>]*onclick="goStep\((\d+)\)"/g)].map((m) => Number(m[1]));
        return { buttons, reach: built.reachableStep };
      };

      // The row's own case: on Race, Skills visited, Attributes refusing.
      const race = draw({ step: ST.RACE, maxStep: ST.SKILLS, blocked: [ST.ATTRIBUTES] });
      check('on Race with Skills visited and Attributes blocked, no step past Attributes is a button',
        race.buttons.every((i) => i <= ST.ATTRIBUTES), `buttons ${race.buttons.join(',')}`);
      check('but Attributes itself is, since Race lets you leave it',
        race.buttons.includes(ST.ATTRIBUTES), `buttons ${race.buttons.join(',')}`);
      check('and Forward to Skills stops on Attributes too', race.reach(ST.SKILLS) === ST.ATTRIBUTES,
        `Forward lands on ${race.reach(ST.SKILLS)}`);

      // Every placement of one blocked step, with and without a step that does
      // not apply in the way: a step past the current one is a button exactly
      // when Forward to it lands on it.
      const wrong = [];
      for (const na of [[], [ST.MORPHUS], [ST.OCCUPATION, ST.MORPHUS]]) {
        for (let b = 0; b < N; b++) {
          for (const step of [ST.SYSTEM, ST.RACE, ST.ATTRIBUTES]) {
            if (na.includes(step)) continue;
            const maxStep = N - 1;
            const w = draw({ step, maxStep, blocked: [b], na });
            for (let i = step + 1; i <= maxStep; i++) {
              if (na.includes(i)) continue;
              if (w.buttons.includes(i) !== (w.reach(i) === i)) {
                wrong.push(`on ${step}, ${b} blocked, na [${na}]: step ${i} button ${w.buttons.includes(i)}, Forward lands ${w.reach(i)}`);
              }
            }
          }
        }
      }
      check('across every blocked step, the rail offers a forward step exactly when Forward reaches it',
        wrong.length === 0, wrong.slice(0, 4).join('; '));

      const open = draw({ step: ST.RACE, maxStep: ST.SKILLS });
      check('with nothing blocked, every visited step is a button and none past the furthest reached',
        [ST.SYSTEM, ST.ATTRIBUTES, ST.OCCUPATION, ST.MORPHUS, ST.SKILLS].every((i) => open.buttons.includes(i))
          && open.buttons.every((i) => i <= ST.SKILLS),
        `buttons ${open.buttons.join(',')}`);
      const stuck = draw({ step: ST.RACE, maxStep: ST.SKILLS, blocked: [ST.RACE] });
      check('and a blocked current step offers nothing forward, only the steps behind it',
        stuck.buttons.join(',') === String(ST.SYSTEM), `buttons ${stuck.buttons.join(',')}`);

      check('the rail and Forward share the walk rather than each keeping a copy',
        !!stop && /forwardStop\(/.test(stepper) && /forwardStop\(/.test(reach) && /stepBlocker\(k\)/.test(stop)
          && !/stepBlocker\(/.test(stepper) && !/stepBlocker\(/.test(reach),
        'renderStepper or reachableStep reads stepBlocker itself');
    }
  }

  // Every step renderer replaces #app whole and the rail replaces #stepper, so a
  // control whose own change calls render() used to be destroyed while it had
  // focus: a manual attribute left by Tab, a method or starting-level select, a
  // skill checkbox toggled by Space, each dropped a keyboard user onto the body.
  // One mechanism in render(), not a patch per handler. Text checks, because no
  // gating suite drives a browser (Nate, 2026-10-15); the drive in real Chrome
  // is in the pull request that added this.
  section('A wizard control keeps keyboard focus when its own change redraws the step');
  {
    const app = readFileSync(join(appDir, 'app.js'), 'utf8');
    const picker = readFileSync(join(appDir, 'js', 'picker.js'), 'utf8');
    const render = functionBody(app, 'function render() {');
    const hold = functionBody(app, 'function holdFocus() {');
    const restore = functionBody(app, 'function restoreFocus(held) {');
    const key = functionBody(app, 'function focusKey(el) {');
    const next = functionBody(app, 'function nextTabbable(from, dir) {');
    const wire = functionBody(picker, 'function wire(id, { onInput, onEnter, lone } = {}) {');
    check('render(), holdFocus(), restoreFocus(), focusKey(), nextTabbable() and Picker.wire are all found',
      !!render && !!hold && !!restore && !!key && !!next && !!wire,
      `render ${!!render}, holdFocus ${!!hold}, restoreFocus ${!!restore}, focusKey ${!!key}, nextTabbable ${!!next}, wire ${!!wire}`);
    if (render && hold && restore && key && next && wire) {
      const held = render.indexOf('const held = holdFocus();');
      check('render() notes the focused control before the rail or the step is redrawn',
        held !== -1 && held < render.indexOf('renderStepper()'), 'holdFocus() is not the first thing render() does');
      const drawn = render.indexOf('[S.step]()');
      check('and restores it after the step is drawn',
        drawn !== -1 && render.indexOf('restoreFocus(held);') > drawn, 'render() does not call restoreFocus(held) after the step renderer');
      check('by a key: the control\'s id where it has one, its own markup where it has none',
        /if \(el\.id\) return \{ id: el\.id \};/.test(key) && /focusSig\(el\)/.test(key),
        'focusKey() no longer keys a control by its id, then by its markup');
      check('a text field\'s caret is noted and put back',
        /selectionStart/.test(hold) && /setSelectionRange\(/.test(restore), 'the selection range is not carried across');
      check('the restore never scrolls the page',
        /\.focus\(\{ preventScroll: true \}\)/.test(restore), 'restoreFocus() focuses without preventScroll');
      // Two places since creator retro row 18: this one, and announceStep(),
      // which a step change calls (next section).
      const announce = functionBody(app, 'function announceStep() {') || '';
      check('and it and announceStep() are the only places app.js moves focus',
        (app.match(/\.focus\(/g) || []).length === 2
          && (restore.match(/\.focus\(/g) || []).length === 1 && (announce.match(/\.focus\(/g) || []).length === 1,
        'app.js moves focus somewhere other than restoreFocus() and announceStep()');
      // A Tab that changed a field redraws under the Tab, after focus has left
      // the field and before any focusout says where it went; the keydown does.
      check('a Tab is noted at keydown, Shift+Tab as backwards',
        /addEventListener\('keydown', \(ev\) => \{\s*if \(ev\.key !== 'Tab'\) return;\s*tabbing = \{ from: ev\.target, back: ev\.shiftKey \};/.test(app),
        'no keydown listener records where a Tab started');
      check('and the redraw it caused lands focus on the control after the one left',
        /tabbing\.back \? -1 : 1/.test(hold) && /nextTabbable\(el, held\.step\)/.test(restore),
        'a Tab that redraws puts focus back on the field it left, or nowhere');
      // A step change (Next, the rail, Back) puts focus where it always did.
      check('only on the view it was noted on',
        /held\.view !== view/.test(restore) && /focusView = view;/.test(hold),
        'a step change restores focus into the new step');
      // The filter boxes were already restored by Picker.wire, which the sheet
      // still relies on; it now leaves alone a box render() already focused.
      check('Picker.wire does not restore a filter box render() already restored',
        /again && again !== el && document\.activeElement !== again/.test(wire),
        'Picker.wire focuses the filter box a second time');
    }
  }

  // ---------- A step change puts focus on the step's heading ----------
  // goStep() redrew the page and scrolled to the top and did nothing else, so
  // the Next, Back or rail button just pressed was drawn over while it held
  // focus and a keyboard user landed on <body>, with nothing announcing the new
  // step (creator retro row 18, 2026-10-27; reproduced in the browser on
  // 3aff94eb: Back focused, clicked, activeElement BODY). Rendered rather than
  // read: goStep(), announceStep() and stepHeading() are lifted out of app.js
  // and run against a stand-in page whose render() replaces the heading and the
  // pressed button the way innerHTML does.
  section('A step change puts focus on the step\'s heading and announces it');
  {
    const app = readFileSync(join(appDir, 'app.js'), 'utf8');
    const html = readFileSync(join(appDir, 'index.html'), 'utf8');
    const css = readFileSync(join(appDir, 'styles.css'), 'utf8');
    const go = functionBody(app, 'function goStep(i) {');
    const announce = functionBody(app, 'function announceStep() {');
    const heading = functionBody(app, 'function stepHeading() {');
    const render = functionBody(app, 'function render() {');
    const pick = functionBody(app, 'async function pickSystem(sys) {');
    const steps = app.match(/const STEPS = \[[^\]]*\];/)?.[0];
    check('goStep(), announceStep(), stepHeading(), render(), pickSystem() and STEPS are all found',
      !!go && !!announce && !!heading && !!render && !!pick && !!steps,
      `goStep ${!!go}, announceStep ${!!announce}, stepHeading ${!!heading}, render ${!!render}, pickSystem ${!!pick}, STEPS ${!!steps}`);
    if (go && announce && heading && render && pick && steps) {
      const STEPS = new Function(`${steps}\nreturn STEPS;`)();
      // The stand-in page. render() draws a fresh heading and a fresh Next
      // button for the step; whatever held focus inside the old markup is gone,
      // so focus falls to the body, as it does in Chrome.
      const body = { tagName: 'BODY' };
      const doc = { activeElement: body };
      const live = { textContent: '' };
      const el = (tagName, text) => {
        const attrs = {};
        const e = { tagName, text, attrs, focusOpts: null,
          setAttribute(k, v) { attrs[k] = String(v); },
          getAttribute(k) { return k in attrs ? attrs[k] : null; },
          focus(o) { e.focusOpts = o; doc.activeElement = e; } };
        return e;
      };
      const S = { step: 1 };
      let drawn = { h2: el('H2', 'step 1'), next: el('BUTTON', 'Next') };
      const page = { 'step-live': live, app: { querySelector: (q) => (q === 'h2' ? drawn.h2 : null) } };
      const renderStub = () => {
        const old = drawn;
        drawn = { h2: el('H2', `step ${S.step}`), next: el('BUTTON', 'Next') };
        if (doc.activeElement === old.h2 || doc.activeElement === old.next) doc.activeElement = body;
      };
      const lib = new Function('S', 'STEPS', '$', 'document', 'window', 'render', 'stepApplies',
        `${go}\n}\n${announce}\n}\n${heading}\n}\nreturn { goStep };`)(
        S, STEPS, (id) => page[id], doc, { scrollTo() {} }, renderStub, () => true);

      doc.activeElement = drawn.next;
      lib.goStep(2);
      check('after Next, focus is on the new step\'s heading, not the body',
        doc.activeElement === drawn.h2, `active element is ${doc.activeElement.tagName} "${doc.activeElement.text || ''}"`);
      check('which is made focusable with tabindex -1, so it takes no Tab stop',
        drawn.h2.getAttribute('tabindex') === '-1', `tabindex ${drawn.h2.getAttribute('tabindex')}`);
      check('and is focused without scrolling the page',
        drawn.h2.focusOpts?.preventScroll === true, `focus options ${JSON.stringify(drawn.h2.focusOpts)}`);
      check('and the live region holds the step\'s name',
        live.textContent.includes(STEPS[2]) && live.textContent.includes('Step 3'), `live region "${live.textContent}"`);

      // A press on the step already showing is a redraw, not a step change:
      // focus stays where render() put it and nothing is announced again.
      live.textContent = '';
      doc.activeElement = drawn.next;
      lib.goStep(2);
      check('a goStep() to the step already showing moves no focus and announces nothing',
        doc.activeElement === body && live.textContent === '',
        `active ${doc.activeElement.tagName}, live "${live.textContent}"`);

      // The other two ways a step changes: the system cards and the browser's
      // Back and Forward. And a redraw while the heading holds focus must find
      // the same heading, tabindex and all, or restoreFocus() cannot match it.
      check('render() marks the heading before restoreFocus(), so a same-step redraw keeps focus on it',
        render.indexOf('stepHeading();') !== -1 && render.indexOf('stepHeading();') < render.indexOf('restoreFocus(held);')
          && render.indexOf('stepHeading();') > render.indexOf('[S.step]()'),
        'render() does not call stepHeading() between the step renderer and restoreFocus()');
      check('pickSystem() announces the Race step it moves to',
        /S\.step = ST\.RACE; render\(\); announceStep\(\);/.test(pick), 'choosing a system leaves focus on the body');
      const popAt = app.indexOf("window.addEventListener('popstate'");
      const pop = popAt === -1 ? '' : app.slice(popAt, app.indexOf('\n});', popAt));
      check('the browser Back button announces a step it changed, and only then',
        /const was = S\.step;/.test(pop) && /if \(S\.step !== was\) announceStep\(\);/.test(pop),
        'popstate does not announce, or announces when the step did not change');

      const region = html.match(/<[^>]*id="step-live"[^>]*>/)?.[0] || '';
      check('index.html has one polite live region for the step',
        /aria-live="polite"/.test(region) && (html.match(/id="step-live"/g) || []).length === 1,
        `region ${region || 'missing'}`);
      const sr = css.match(/\.sr-only \{[^}]*\}/)?.[0] || '';
      check('and it is hidden by clipping, never display: none, which would silence it',
        /class="sr-only"/.test(region) && /clip-path: inset\(50%\)/.test(sr) && !/display: none|visibility: hidden/.test(sr),
        `.sr-only is ${sr || 'missing'}`);
    }
  }
}
