// The rolled class of the occupation slot: OCCUPATION_ROLLS in js/rules.js and
// the Occupation step's button in app.js. Beyond the Supernatural rolls its
// Educational Level on d100 (printed 27); each class's own prose states its
// band, so the table is held to the classes rather than to a copy of itself.

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { occAllowedForRace, raceAllowedForOcc } from '../../js/parser.js';
import { appDir, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Rolled occupation tables'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Rolled occupation tables');
{
  const g = {};
  new Function('globalThis', readFileSync(join(appDir, 'js', 'rules.js'), 'utf8')).call(g, g);
  const R = g.rules;
  const systems = Object.keys(R.OCCUPATION_ROLLS);
  check('only Beyond the Supernatural rolls it; Heroes Unlimited stays a pick',
    systems.join() === 'beyond-the-supernatural' && R.occupationRollTable('heroes-unlimited') === null
      && R.occupationRollResult('heroes-unlimited', 50) === null, systems.join());

  // What the data scripts publish, read off each script's own markdown.
  const dbDir = join(appDir, 'db');
  const published = {};
  for (const f of readdirSync(dbDir).filter((n) => /^add-bts-edu-.*-class\.sql$/.test(n))) {
    const sql = readFileSync(join(dbDir, f), 'utf8');
    const id = /^id: (\S+)$/m.exec(sql)?.[1];
    const band = /^Rolled (\d\d)-(\d\d) on the Educational Level table/m.exec(sql);
    published[id] = {
      live: /^', 'published',/m.test(sql), category: /^category: (\S+)$/m.exec(sql)?.[1],
      system: /^system: (\S+)$/m.exec(sql)?.[1],
      band: band ? [Number(band[1]), Number(band[2]) || 100] : null,
    };
  }
  check('the eleven Educational Level scripts are found, each with a band in its prose',
    Object.keys(published).length === 11 && Object.values(published).every((c) => c.band),
    Object.entries(published).filter(([, c]) => !c.band).map(([id]) => id).join(', '));

  for (const system of systems) {
    const { rows } = R.OCCUPATION_ROLLS[system];
    const maxes = rows.map(([max]) => max);
    check(`${system}: the bands cover 01-00 with no gap and no overlap`,
      maxes.every((m, i) => Number.isInteger(m) && m > (i ? maxes[i - 1] : 0)) && maxes.at(-1) === 100,
      maxes.join(','));
    const lost = rows.filter(([, id]) => !(published[id]?.live && published[id].category === 'occ'
      && published[id].system === system)).map(([, id]) => id);
    check(`${system}: every band names a published occupation of that system`, !lost.length, lost.join(', '));
    check(`${system}: no class is left out or named twice`,
      JSON.stringify(rows.map(([, id]) => id).sort()) === JSON.stringify(Object.keys(published).sort()));
    // Both directions: a roll lands where one class claims it, and a claim no
    // roll reaches (two classes' prose overlapping) is wrong too.
    const wrong = [];
    for (let n = 1; n <= 100; n++) {
      const id = R.occupationRollResult(system, n);
      const claims = Object.keys(published).filter((c) => published[c].band && n >= published[c].band[0] && n <= published[c].band[1]);
      if (claims.join() !== id) wrong.push(`${n}: ${id}, claimed by ${claims.join(' and ') || 'none'}`);
    }
    check(`${system}: every roll 1-100 lands on the class whose prose claims it`, !wrong.length, wrong.join(', '));
  }
  check('a roll off the table is nothing',
    [0, 101, 1.5, null].every((n) => R.occupationRollResult('beyond-the-supernatural', n) === null));

  // The step's own two functions, cut out of app.js and run.
  const app = readFileSync(join(appDir, 'app.js'), 'utf8');
  const src = app.slice(app.indexOf('let occRoll = null;'), app.indexOf('// Abilities the class asks the player to choose.'));
  const edu = (id) => ({ id, name: id, category: 'occ', system: 'beyond-the-supernatural' });
  const step = (roll, { system = 'beyond-the-supernatural', rcc = {}, classes = Object.keys(published).map(edu) } = {}) => {
    const S = { system, classes, occ: null, rcc: { id: 'pcc', name: 'P.C.C.', category: 'rcc', system, ...rcc } };
    const picked = [];
    const it = new Function('S', 'rules', 'evalDice', 'esc', 'occAllowedForRace', 'raceAllowedForOcc', 'pickOcc', 'render',
      `${src}\nreturn { rollOcc, occRoller };`)(S, R, () => roll, String, occAllowedForRace, raceAllowedForOcc,
      (id) => { picked.push(id); S.occ = id; }, () => {});
    const before = it.occRoller();
    it.rollOcc();
    return { before, after: it.occRoller(), picked: picked.join() };
  };
  const took = step(47);
  check('the button is offered, and a roll takes the class it lands on and shows the number',
    /onclick="rollOcc\(\)"/.test(took.before) && took.picked === 'bts-edu-three-years-college'
      && took.after.includes('<b>47</b>: bts-edu-three-years-college'), JSON.stringify(took));
  const hu = step(47, { system: 'heroes-unlimited' });
  check('a system with no table draws no button and rolls nothing', hu.before === '' && hu.after === '' && !hu.picked);
  const barred = step(10, { rcc: { occ_restrictions: { except: ['bts-edu-military'] } } });
  check('a result the class may not take is shown and not taken',
    !barred.picked && /<b>10<\/b>/.test(barred.after) && /Not taken/.test(barred.after), JSON.stringify(barred));
  const gone = step(10, { classes: [] });
  check('nor is one the catalog does not hold', !gone.picked && /not in the catalog/.test(gone.after));
  check('the picker draws the button beside its list, and the page can call it',
    /\$\{occRoller\(\)\}\s+<div class="rowline">\s+<select aria-label="Occupation"/.test(app)
      && /Object\.assign\(window, \{[\s\S]*?\brollOcc\b[\s\S]*?\}\);/.test(app));
}
}
