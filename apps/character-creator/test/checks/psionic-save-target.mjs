// A class's own save vs psionics (plan sys-17 row 12; BTS p.45).
//
// The target comes from the psychic tier (js/derive.js, 15 / 12 / 10). A class
// whose book prints its own number states `psionics.save_target`: a number, or
// `{ closed, open }` for a psychic who saves differently when open.
//
// The fixtures are SYNTHETIC, never a P.C.C. of the book, so a later data fix
// cannot move these checks.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseClassMarkdown, combineClasses } from '../../js/parser.js';
import { appDir, appPath, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['A class states its own save vs psionics (BTS p.45)'];
const json = (v) => JSON.stringify(v);

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('A class states its own save vs psionics (BTS p.45)');
{
  const world = {};
  new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(world, world);
  const D = world.derive;
  const ME = { ME: 10 };
  const md = (...lines) => parseClassMarkdown(['---', 'id: t', 'name: T', 'system: beyond-the-supernatural', 'source_book: B',
    'category: occ', 'psionics:', ...lines.map((l) => `  ${l}`), '---', '', '## Lore', '', 'x', ''].join('\n'));

  // ── the parser ──
  const one = md('save_target: 13');
  const two = md('type: major', 'save_target: { closed: 10, open: 15 }');
  check('a number and a two-state block both parse', one.errors.length === 0 && two.errors.length === 0
    && one.data.psionics.save_target === 13 && json(two.data.psionics.save_target) === '{"closed":10,"open":15}', json([one.errors, two.errors]));
  for (const bad of ['"13"', '0', '21', '12.5', '{ closed: 10 }', '{ closed: 10, open: "15" }', '{ closed: 10, open: 15, latent: 9 }', '[10, 15]']) {
    const e = md(`save_target: ${bad}`).errors;
    check(`the parser refuses save_target: ${bad}`, e.length === 1 && e[0].includes('psionics.save_target must be'), json(e));
  }

  // ── derive ──
  const target = (psi, stored = null, bonuses = null) => D.saves(ME, stored, psi, bonuses).psionics_target;
  check('the class\'s number outranks its tier, and needs none', target(one.data.psionics) === 13
    && target({ type: 'master', save_target: 15 }) === 15);
  check('two states come back as both numbers', target(two.data.psionics) === '10 closed / 15 open', target(two.data.psionics));
  check('a block without the key derives exactly what its tier does',
    ['minor', 'major', 'master', 'Master', 'odd', undefined].every((type) => json(D.saves({ ME: 18, PE: 17 }, null, { type }))
      === json(D.saves({ ME: 18, PE: 17 }, null, type))) && target({}) === 15 && target(undefined) === 15
      && target({ type: 'master' }) === 10 && target({ type: 'minor' }) === 12);
  check('a typed override wins over both shapes', target(one.data.psionics, { psionics_target: '9' }) === '9'
    && target(two.data.psionics, { psionics_target: '9' }) === '9');
  check('a bonus moves one number and leaves two alone', target({ save_target: 13 }, null, { saves: { psionics_target: 1 } }) === 14
    && target(two.data.psionics, null, { saves: { psionics_target: 1 } }) === '10 closed / 15 open');
  check('a second form keeps the class\'s target',
    D.inForm('saves', ME, null, null, { saves: { psionics: 2 } }, one.data.psionics).psionics_target === 13
      && D.inForm('saves', ME, null, null, { saves: { psionics: 2 } }, two.data.psionics).psionics_target === '10 closed / 15 open');

  // ── a pairing ──
  const pair = (race, occ) => json(combineClasses(
    { id: 'r', name: 'R', system: 'rifts', category: 'rcc', psionics: race },
    { id: 'o', name: 'O', system: 'rifts', category: 'occ', psionics: occ }).psionics.save_target);
  check('in a pairing the target comes from the block that sets the tier',
    pair({ type: 'master', save_target: 9 }, { type: 'minor', save_target: 13 }) === '9'
      && pair({ type: 'master' }, { type: 'minor', save_target: 13 }) === undefined
      && pair({ type: 'minor', save_target: 13 }, { type: 'master' }) === undefined);
  check('and on a tie from the occupation, else the race',
    pair({ save_target: 9 }, { save_target: 13 }) === '13' && pair({ type: 'major', save_target: 9 }, { type: 'major' }) === '9');

  // ── the sheet ──
  const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
  const at = sheet.indexOf('function psionicSaveRow(');
  const src = at < 0 ? 'function psionicSaveRow() { return {}; }' : sheet.slice(at, sheet.indexOf('\n}\n', at) + 2);
  const psionicSaveRow = new Function(`${src}\nreturn psionicSaveRow;`)();
  const row = (psionics, stored) => json(Object.values(psionicSaveRow(target(psionics, stored), stored, { psionics })));
  check('a tier row reads as it always has', row({ type: 'major' }) === '["vs Psionics — roll (major)",12,12,"vs Psionics"]'
    && row(undefined) === '["vs Psionics — roll",15,15,"vs Psionics"]', row({ type: 'major' }));
  check('a stated number is rolled against, with no tier beside it',
    row({ type: 'major', save_target: 13 }) === '["vs Psionics — roll",13,13,"vs Psionics"]', row({ type: 'major', save_target: 13 }));
  check('two states show both, and the roll is judged against neither', row(two.data.psionics)
    === '["vs Psionics (10 closed / 15 open)","10/15",null,"vs Psionics (10 closed / 15 open)"]', row(two.data.psionics));
  check('until a number is typed over them', row(two.data.psionics, { psionics_target: '10' })
    === '["vs Psionics — roll","10","10","vs Psionics"]', row(two.data.psionics, { psionics_target: '10' }));
  // The three derive calls hand over the whole block; a bare `.type` would drop
  // the class's number with nothing on the page to say so.
  check('every saves call on the sheet passes the whole psionics block',
    (sheet.match(/derive\.(?:saves|parts|inForm)\([^\n]*cls\.psionics,/g) || []).length === 3 && !/cls\.psionics\?\.type,/.test(sheet));
}
}
