// The numbers the character sheet derives: Perception, a row for every value
// derive.combat() produces, and a typed override drawn as text.
//
// Lifted out of rendered-ui.mjs whole on 2026-12-31.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { appDir, repoRoot, check, section, wantSection, appPath } from '../harness.mjs';
import { functionBody } from './rendered-ui.mjs';

const SECTIONS = [
  'Perception',
  'The sheet shows every derived combat row',
  'A typed override is drawn as text',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  // ---------- Perception is a roll RUE grants and the sheet had nowhere to put ----------
  // RUE gives Perception its own section (printed p367): D20 plus whatever the
  // O.C.C./R.C.C. grants, against 4 / 8 / 14 / 17 by difficulty. The book hands
  // out fifty such bonuses, and twelve catalog classes already mentioned one - as
  // prose, because no key existed. The Dog Boy's own file said it outright:
  // "+5 Perception, +2 disarm and +2 vs disease have no bonus key".
  section('Perception');
  {
    const win = {};
    new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(win, win);

    const plain = win.derive.combat({ PP: 16, PS: 16, Spd: 12 });
    check('a character with no class bonus has Perception 0', plain.perception === 0);
    check('and Perception is present rather than undefined, so a bonus has a base',
      'perception' in plain);

    const boosted = win.derive.combat({ PP: 16, PS: 16, Spd: 12 }, undefined,
      { combat: { perception: 5 } });
    check('a class bonus lands on it', boosted.perception === 5);
    check('and does not disturb the attribute-derived rows',
      boosted.strike === plain.strike && boosted.parry === plain.parry);

    // No attribute feeds Perception - RUE gives the bonus to the class, not to a
    // score - so P.P. must not leak into it the way it does for strike/parry.
    const highPP = win.derive.combat({ PP: 24, PS: 16, Spd: 12 });
    check('no attribute feeds Perception', highPP.perception === 0);
    check('even though the same call derives a higher strike from P.P.',
      highPP.strike > plain.strike);
  }

  // Every row derive.combat() produces needs somewhere to appear, or a class can
  // grant a bonus that lands in the data and never reaches the player. That is
  // exactly how Perception went missing.
  section('The sheet shows every derived combat row');
  {
    const win = {};
    new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(win, win);
    const derived = Object.keys(win.derive.combat({ PP: 12, PS: 12, Spd: 12 }));
    const sheet = readFileSync(appPath('sheet.js'), 'utf8');
    const block2 = sheet.slice(sheet.indexOf('const COMBAT_FIELDS'),
      sheet.indexOf('];', sheet.indexOf('const COMBAT_FIELDS')));
    const shown = [...block2.matchAll(/\['([a-z_]+)',/g)].map((m) => m[1]);
    const missing = derived.filter((k) => !shown.includes(k));
    check('every derived combat row has a labelled field on the sheet',
      missing.length === 0, missing.join(', '));

    // The same contract for saves - and this is the list that actually drifted.
    // sheet.js says so directly above SAVE_FIELDS: it "was not a shorter view
    // chosen on purpose - it was the first list before three keys were added to
    // derive.js and only one copy was updated". The combat check existed and this
    // one did not, so the guarded side was the side that never broke, and the
    // side with a recorded incident was unguarded (SKILL-AUDIT F22).
    //
    // `psionics_target` is excluded deliberately: the sheet renders it ABOVE the
    // save list as its own editField, because it is the number you roll against
    // rather than a bonus - the only absolute value in that box.
    const savesDerived = Object.keys(win.derive.saves({ ME: 12, PE: 12, PP: 12 }))
      .filter((k) => k !== 'psionics_target');
    const savesBlock = sheet.slice(sheet.indexOf('const SAVE_FIELDS'),
      sheet.indexOf('];', sheet.indexOf('const SAVE_FIELDS')));
    const savesShown = [...savesBlock.matchAll(/\['([a-z_]+)',/g)].map((m) => m[1]);
    const savesMissing = savesDerived.filter((k) => !savesShown.includes(k));
    check('every derived save row has a labelled field on the sheet',
      savesMissing.length === 0,
      `${savesMissing.join(', ')} - add it to SAVE_FIELDS in sheet.js, or the bonus lands in the data and never reaches the player`);
  }

  // ---------- A typed override is drawn as text ----------
  // "DERIVED - OVERRIDABLE": every combat and save row takes whatever is typed
  // over it and stores it as typed, because some of them are not numbers (a
  // punch is "1D4"). Two places drew such a value without treating it as text.
  // The psionic save's target went into the roll button's handler as it stood,
  // and attacks per melee went into the play strip as markup. Either ran as
  // script for whoever opened the sheet next, the G.M. included.
  //
  // RUN, not matched: the functions are cut out of sheet.js and called with the
  // page's own escapers, and what is asserted is the markup they return.
  section('A typed override is drawn as text');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8');
    const ui = readFileSync(join(repoRoot, 'shared', 'js', 'ui.js'), 'utf8');
    const whole = (src, sig) => { const b = functionBody(src, sig); return b === null ? null : b + '\n}'; };
    const parts = [whole(ui, 'function escHtml('), whole(ui, 'function escJs('),
      whole(sheet, 'function rollBtn('), whole(sheet, 'function playControlsHtml('),
      whole(sheet, 'function meleeLabel(')];
    // rollTarget is new with the fix, so it is optional here: against the old
    // file the checks below must FAIL, not stop at "cannot be located".
    const rollTargetSrc = whole(sheet, 'function rollTarget(') ?? '';
    check('the five functions these checks run can be located', parts.every((x) => x !== null),
      'a signature moved - nothing below would run');
    let fns = null;
    try {
      fns = new Function('C', 'meleeState', 'weaponCardsHtml', 'restPanelHtml',
        parts.join('\n') + '\n' + rollTargetSrc + '\nreturn { rollBtn, playControlsHtml };')(
        {}, () => ({ round: 1, attack: 1 }), () => '', () => '');
    } catch (e) {
      check('the roll button and the play strip run outside the page', false, e.message);
    }
    const handler = (html) => (/onclick="([^"]*)"/.exec(html) || [])[1] ?? null;
    const save = (target) => (fns ? fns.rollBtn({ kind: 'save', name: 'vs Psionics', bonus: 2, target }) : '');

    check('a save with no target rolls against nothing',
      handler(save(null)) === "rollD20('save', 'vs Psionics', 2, null)", save(null));
    check('a target typed as a number is the number',
      handler(save('12')) === "rollD20('save', 'vs Psionics', 2, 12)", save('12'));
    check('and so is one typed with its plus sign, which used to be a dead button',
      handler(save('12+')) === "rollD20('save', 'vs Psionics', 2, 12)", save('12+'));
    for (const hostile of ['0);alert(1);//', '0)" onmouseover="alert(1)', "0);alert('x');(", '<img src=x onerror=alert(1)>']) {
      const html = save(hostile);
      check('a target that is not a number writes ' + (hostile.startsWith('0') ? '0' : 'null')
        + ' and nothing else: ' + hostile,
        /^rollD20\('save', 'vs Psionics', 2, (0|null)\)$/.test(handler(html) ?? '')
          && (html.match(/="/g) || []).length === 4 && !html.includes('<img'), html);
    }

    const strip = (attacks) => (fns ? fns.playControlsHtml(false, { attacks, strike: 1 }) : '');
    const label = (html) => (/<span id="play-melee-label">([\s\S]*?)<\/span>/.exec(html) || [])[1] ?? null;
    check('attacks per melee is shown in the play strip', /attack 1 of 4$/.test(label(strip(4)) ?? ''), label(strip(4)));
    check('typed as a line of text, it is shown as that text',
      label(strip('4 (5 with a sword)'))?.endsWith('attack 1 of 4 (5 with a sword)'), label(strip('4 (5 with a sword)')));
    const marked = strip('<img src=x onerror=alert(1)>');
    check('typed as markup, it is still shown as text',
      !marked.includes('<img') && marked.includes('&lt;img src=x onerror=alert(1)&gt;'), label(marked));
    check('and the three buttons beside it take a number whatever was typed',
      (marked.match(/(nextAttack|newRound|resetMelee)\(0\)/g) || []).length === 3, marked);
  }
}
