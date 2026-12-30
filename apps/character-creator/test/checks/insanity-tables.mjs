// The insanity tables in js/rules.js and the sheet's roller for them. The
// transcription is pinned by printed range, and the sheet's two functions are
// lifted out of sheet.js and RUN against a stand-in page.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { appDir, appPath, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Insanity tables'];
const BTS = 'beyond-the-supernatural';

// Printed upper bounds, read off page renders of printed 21-23 on 2026-12-25
// (the text cache loses the first two Psychosis ranges and a third of the
// Phobia ones), and off the text cache for printed 24, whose ranges are whole.
const PRINTED = {
  random:              [10, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100],
  random_optional:     [19, 45, 65, 85, 100],
  affective:           [19, 35, 54, 75, 88, 100],
  neurosis:            [18, 34, 49, 64, 85, 100],
  phobia:              [3, 6, 9, 12, 15, 19, 22, 26, 29, 32, 35, 39, 44, 48, 51, 54, 57, 61, 64, 67, 70, 73, 77, 80, 84, 87, 90, 93, 96, 100],
  obsession:           [5, 12, 20, 27, 35, 43, 50, 55, 63, 70, 78, 86, 92, 100],
  obsession_focus:     [50, 100],
  psychosis:           [15, 28, 49, 73, 85, 100],
  mindless_aggression: [94, 100],
  alcoholism:          [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
  drug_addiction:      [10, 20, 30, 40, 50, 60, 70, 80, 85, 91, 100],
};

// Upper bounds of whole numbers, strictly ascending from 1 or more to 100,
// leave no gap and no overlap under "roll <= max, first match wins".
const covers = (maxes) => maxes.at(-1) === 100
  && maxes.every((m, i) => Number.isInteger(m) && m > (i ? maxes[i - 1] : 0));

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Insanity tables');
{
  const g = {};
  new Function('globalThis', readFileSync(join(appDir, 'js', 'rules.js'), 'utf8')).call(g, g);
  const R = g.rules;
  const { tables, reference } = R.insanityTablesFor(BTS);

  check('only Beyond the Supernatural has insanity tables',
    Object.keys(R.INSANITY_TABLES).join() === BTS
    && ['palladium-fantasy', 'rifts', 'nightbane', 'dead-reign', 'toString', undefined].every((s) => R.insanityTablesFor(s) === null));
  check('its tables are the printed ones', Object.keys(tables).join() === Object.keys(PRINTED).join(), Object.keys(tables).join());

  // Every system's tables, so another game's set is held to the same rule.
  for (const [system, set] of Object.entries(R.INSANITY_TABLES)) {
    for (const [k, t] of Object.entries(set.tables)) {
      const maxes = t.rows.map((r) => r[0]);
      check(`${system} ${k} covers 01-00 with no gap and no overlap`, covers(maxes), maxes.join(','));
    }
    const next = (k) => [...set.tables[k].rows.map((r) => r[2]), set.tables[k].then].filter(Boolean);
    const all = Object.keys(set.tables);
    check(`${system}: every onward roll names a table that exists`, all.every((k) => next(k).every((n) => Object.hasOwn(set.tables, n))));
    const loops = (k, seen = []) => seen.includes(k) || next(k).some((n) => loops(n, [...seen, k]));
    check(`${system}: no table leads back to itself`, !all.some((k) => loops(k)));
    check(`${system}: a table the list leaves out is reached from another`,
      all.filter((k) => set.tables[k].part).every((k) => all.some((from) => next(from).includes(k))));
  }
  // The check above passes on an empty list, so a renamed `part` key would hide
  // it. Only this system is known to print tables reached from another.
  const parts = Object.keys(tables).filter((k) => tables[k].part);
  check(`${BTS}: at least one table is left out of the list`, parts.length >= 1, `found ${parts.length} with part set`);
  for (const [k, want] of Object.entries(PRINTED)) {
    const maxes = (tables[k]?.rows || []).map((r) => r[0]);
    check(`${k} has the printed ranges`, JSON.stringify(maxes) === JSON.stringify(want), maxes.join(','));
  }
  check('each table cites its printed page, 21 to 24',
    Object.values(tables).every((t) => /^Beyond the Supernatural p\.2[1-4](-2[1-4])?$/.test(t.source)));
  check('triggers, cures and both withdrawals are reference text',
    ['What calls for a roll', 'Cures', 'Alcoholism', 'Drug addiction'].every((t) => reference.some(([title, x]) => title.startsWith(t) && x.length > 100)));

  // The roll, with the dice said.
  const dice = (...n) => () => n.shift();
  const said = (key, ...n) => R.rollInsanity(BTS, key, dice(...n))?.map((r) => `${r.roll} ${r.text}`).join(' | ');
  check('a result that names another table rolls it, and an obsession rolls its focus',
    said('random', 31, 27, 51) === '31 Obsession | 27 Wealth | 51 Hate/destroy', said('random', 31, 27, 51));
  check('Mindless Aggression rolls its own two results', /^74 Mindless aggression \| 95 Non-functional/.test(said('psychosis', 74, 95)));
  check('a plain result is one roll', said('phobia', 58) === '58 Cats');
  check('an unknown table, a system without any, and a roll off the table are nothing',
    R.rollInsanity(BTS, 'nope') === null && R.rollInsanity('rifts', 'phobia') === null
    && R.rollInsanity(BTS, 'phobia', () => 0) === null && R.rollInsanity(BTS, 'phobia', () => 101) === null);

  // The sheet's own two functions, run.
  const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
  const lift = (name) => sheet.match(new RegExp(`^function ${name}\\([\\s\\S]*?^}$`, 'm'))?.[0] || '';
  const page = {};
  const dirty = [];
  const C = { data: { campaign_system: BTS } };
  const make = new Function('window', '$', 'C', 'markDirty', 'escHtml',
    `${lift('insanityHtml')}\n${lift('rollInsanityToNotes')}\nreturn { insanityHtml, rollInsanityToNotes };`);
  const S = make({ rules: R }, (id) => page[id] || null, C, (k, d) => dirty.push([k, d]), (s) => String(s));

  const html = S.insanityHtml(BTS, true);
  const listed = [...html.matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]);
  check('the sheet lists every table but the ones only reached from another',
    /onclick="rollInsanityToNotes\(\)"/.test(html)
    && listed.join() === Object.keys(tables).filter((k) => !tables[k].part).join(), listed.join());
  check('a character in any other system gets no control',
    ['palladium-fantasy', 'rifts', 'nightbane', 'heroes-unlimited', 'dead-reign', 'splicers', 'ninjas-and-superspies', undefined, null]
      .every((s) => S.insanityHtml(s, true) === ''));
  check('a reader who cannot write gets the reference and no button',
    !/<button|<select/.test(S.insanityHtml(BTS, false)) && /<details/.test(S.insanityHtml(BTS, false)));
  check('the notes box draws it', /\$\{insanityHtml\(c\.campaign_system, w\)\}/.test(sheet));

  const real = Math.random;
  Math.random = () => 0.575;
  try {
    page['insanity-table'] = { value: 'phobia' };
    page['stat-notes'] = { value: 'Typed, not saved.\n' };
    page['insanity-out'] = {};
    S.rollInsanityToNotes();
    S.rollInsanityToNotes();
  } finally { Math.random = real; }
  check('a roll is added under what is already typed, one line each',
    page['stat-notes'].value === 'Typed, not saved.\nInsanity - Phobia (58): Cats\nInsanity - Phobia (58): Cats', page['stat-notes'].value);
  check('and handed to autosave as the notes', JSON.stringify(dirty) === '[["notes",0],["notes",0]]', JSON.stringify(dirty));
  check('a roll of 100 reads 00, as the book prints it', R.insanityNote([{ label: 'X', roll: 100, text: 'y' }]) === 'Insanity - X (00): y');
}
}
