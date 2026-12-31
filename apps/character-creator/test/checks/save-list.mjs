// The one list of saves, and the bonuses that land on it.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseClassMarkdown } from '../../js/parser.js';
import { appDir, check, section, appPath, wantSection } from '../harness.mjs';

const SECTIONS = [
  'Level-scheduled save bonuses, and the curses key',
  'The save list',
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// js/derive.js is a classic script, so it is evaluated against a stand-in global.
const deriveWindow = {};
new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(deriveWindow, deriveWindow);
const D = deriveWindow.derive;

// ---------- 1c25j. Level-scheduled save bonuses, and the curses key ----------
// bonuses.at_level had parser validation and derive support already; what the
// Ley Line Walker's "+3 vs curses at levels 3, 9, 11 and 14" lacked was a
// `curses` save key for the number to land on. It borrows the P.E. magic row,
// because a curse is magic - the same reasoning that gave illusionary magic
// its key.
section('Level-scheduled save bonuses, and the curses key');
{
  const cursed = parseClassMarkdown([
    '---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', 'category: occ',
    'bonuses:',
    '  saves: { mind_control: 2 }',
    '  at_level:',
    '    - { level: 3, saves: { curses: 3 } }',
    '    - { level: 9, saves: { curses: 3 } }',
    '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10)));
  check('an at_level curses entry parses clean', cursed.errors.length === 0,
    cursed.errors.join('; '));

  const cb = (lvl) => D.classBonuses(cursed.data, lvl, null);
  check('below the first step there is nothing', (cb(1).saves.curses || 0) === 0);
  check('each reached step accumulates',
    cb(3).saves.curses === 3 && cb(9).saves.curses === 6);
  check('the flat mind_control half rides along at every level',
    cb(1).saves.mind_control === 2 && cb(9).saves.mind_control === 2);

  // The key exists all the way to the rendered save: derive's table carries a
  // curses row (P.E. magic chart), and the class bonus folds onto it.
  const merged = D.saves({ PE: 16, ME: 10 }, {}, null, cb(9));
  check('the sheet-level save has a curses row and folds the bonus in',
    merged.curses === 7);  // +1 from P.E. 16 on the magic chart, +6 from class
  const plain = D.saves({ PE: 10, ME: 10 }, {}, null, { saves: {} });
  check('a class granting nothing still shows the row, at the table value',
    plain.curses === 0);

  const sheetSrcJ = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet lists vs Curses', sheetSrcJ.includes("['curses', 'vs Curses']"));
}

// ---------- 1c25j2. One list of saves, and the two the races needed ----------
// The sheet and play mode each held their own copy of the save label list, and
// they had drifted: the sheet printed thirteen rows and play mode offered eight
// buttons, so the Juicer's +6 vs mind control and the Ley Line Walker's +3 vs
// curses were visible on the sheet and unrollable at the table. There is now one
// list, and each row's roll is decided where the row is drawn.
//
// Faerie magic and disease were added because four Palladium Fantasy player
// races grant bonuses to them; fatigue is the newest, for the Operator's
// "+2 to save vs fatigue and disease" (RUE printed 92).
section('The save list');
{
  const src = readFileSync(appPath('sheet.js'), 'utf8');
  const saves = D.saves({ PE: 10, ME: 10 }, null);

  // Every save derive produces has a label, or it is computed and never shown.
  const listed = [...src.matchAll(/\['([a-z_]+)', 'vs [^']+'\]/g)].map((m) => m[1]);
  const missing = Object.keys(saves)
    .filter((k) => k !== 'psionics_target' && !listed.includes(k));
  check('every save derive produces is listed on the sheet', missing.length === 0,
    'not printed anywhere: ' + missing.join(', '));

  // And the reverse: a label for a key derive does not produce prints nothing.
  const dead = listed.filter((k) => !(k in saves));
  check('and every listed save is one derive produces', dead.length === 0,
    dead.join(', '));

  // One declaration. A second array literal of save labels is the drift.
  check('the save labels are declared exactly once',
    (src.match(/'vs Spell Magic'/g) || []).length === 1,
    'sheet.js declares the save list more than once');

  // The two new keys borrow the P.E. rows, like the magic and poison saves.
  check('faerie magic follows the P.E. magic row', (() => {
    const s = (pe) => D.saves({ PE: pe }, null);
    return s(15).faerie_magic === 0 && s(18).faerie_magic === s(18).spell_magic
      && s(30).faerie_magic === 8;
  })());
  check('disease follows the P.E. magic row', (() => {
    const s = (pe) => D.saves({ PE: pe }, null);
    return s(15).disease === 0 && s(18).disease === s(18).toxins_poisons
      && s(30).disease === 8;
  })());
  check('fatigue follows the P.E. magic row', (() => {
    const s = (pe) => D.saves({ PE: pe }, null);
    return s(15).fatigue === 0 && s(18).fatigue === s(18).toxins_poisons
      && s(30).fatigue === 8;
  })());
  check('wards follow the P.E. magic row', (() => {
    const s = (pe) => D.saves({ PE: pe }, null);
    return s(15).wards === 0 && s(18).wards === s(18).spell_magic
      && s(30).wards === 8;
  })());
  check('a race can grant both', (() => {
    const b = { attributes: {}, combat: {}, saves: { faerie_magic: 1, disease: 2 } };
    const s = D.saves({ PE: 10, ME: 10 }, null, null, b);
    return s.faerie_magic === 1 && s.disease === 2;
  })());
}
}
