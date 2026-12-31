// js/picker.js: what the filter box over a pick list matches, narrows and shows.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { appDir, repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Picker filtering'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- 1c9. Picker filtering ----------
// js/picker.js is a classic script, because the wizard is a module and the
// sheet is a plain script and both need it. So it is loaded the way a browser
// would: evaluated against a stand-in window, then the global it defines is
// taken off that.
section('Picker filtering');

// It escapes with shared/js/ui.js's escHtml, which every page loads before it,
// so that function is handed in the way the page's global scope would.
const pickerWindow = {};
const pickerSrc = readFileSync(join(appDir, 'js', 'picker.js'), 'utf8');
const uiSrc = readFileSync(join(repoRoot, 'shared', 'js', 'ui.js'), 'utf8');
const pickerEsc = new Function(uiSrc.slice(uiSrc.indexOf('function escHtml'),
  uiSrc.indexOf('\n}', uiSrc.indexOf('function escHtml')) + 2) + '\nreturn escHtml;')();
new Function('window', 'escHtml', pickerSrc)(pickerWindow, pickerEsc);
const Picker = pickerWindow.Picker;

// One escaper, not two: picker.js kept its own copy of escHtml's replacements,
// and two copies drift (row 25 of the 2026-10-26 creator plan).
check('picker.js escapes with the shared escHtml, not a copy of its own',
  !/escapeAttr/.test(pickerSrc) && /escHtml\(value/.test(pickerSrc));
// The tiered-picks heading put its title into markup unescaped.
{
  const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  const body = appSrc.slice(appSrc.indexOf('function tieredStartHtml('), appSrc.indexOf('function startingTalentHtml('));
  check('tieredStartHtml escapes its title, grantedBy and hint',
    body.length > 100 && !/\$\{o\.(title|grantedBy|hint)\}/.test(body)
    && /escHtml\(o\.title\)/.test(body) && /escHtml\(o\.grantedBy\)/.test(body));
}
// A small button is 22px tall; on a touch screen it gets the 44px floor.
{
  const css = readFileSync(join(appDir, 'styles.css'), 'utf8');
  check('a coarse pointer gives .btn-sm and .mc-btn-sm a 44px floor',
    /@media \(pointer: coarse\) \{\s*\.btn-sm, \.mc-btn-sm \{ min-height: 44px; \}/.test(css));
}

const skill = { name: 'Wilderness Survival', category: 'Wilderness', source_book: 'rifts-main' };

check('matches on a name fragment', Picker.match(skill, 'wilder'));
// Its own row: `skill` has its category's word in its name, so a name match
// would satisfy the check with `category` no longer searched.
const tracking = { name: 'Tracking', category: 'Wilderness', source_book: 'rifts-main' };
check('matches on category', Picker.match(tracking, 'wilderness'));
check('a word found in no field does not match', !Picker.match(tracking, 'espionage'));
check('matches on source book', Picker.match(skill, 'rifts'));
check('is case-insensitive', Picker.match(skill, 'WILDERNESS SURVIVAL'));
check('an empty query matches everything', Picker.match(skill, '') && Picker.match(skill, '   '));

// Multi-term is AND, not OR: typing more must narrow. A picker that widened as
// you typed would be worse than no filter at all.
check('every term must match', Picker.match(skill, 'survival rifts'));
check('one non-matching term excludes the row', !Picker.match(skill, 'survival palladium'));
check('term order does not matter', Picker.match(skill, 'rifts survival'));

// Fields the row does not display are deliberately not searched — a hit whose
// reason is invisible reads as a bug.
check('undisplayed fields are not searched',
  !Picker.match({ name: 'Backpack', description: 'holds a laser' }, 'laser'));

check('filter narrows a list', Picker.filter([skill, { name: 'Swimming', category: 'Physical' }], 'wilder').length === 1);
check('filter returns everything for a blank query', Picker.filter([skill, { name: 'Swimming' }], '').length === 2);
check('filter tolerates missing fields and empty input',
  Picker.filter([{ name: 'Nameless' }, {}], 'nameless').length === 1 && Picker.filter(undefined, 'x').length === 0);

// The count is what tells you whether an empty list means "no match" or
// "nothing in the catalog".
const html = Picker.inputHtml({ id: 'x-filter', value: 'a "quoted" value', shown: 3, total: 99 });
check('the input renders its count', html.includes('3 of 99'));
check('the input escapes quotes in its value', html.includes('&quot;quoted&quot;') && !html.includes('"quoted"'));
check('the count is omitted when there is no total', !Picker.inputHtml({ id: 'y' }).includes('pick-count'));
}
