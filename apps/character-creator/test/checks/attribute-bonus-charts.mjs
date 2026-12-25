// One attribute bonus chart per game system (js/derive.js CHARTS). The
// default chart itself, read through the public functions, is the smoke
// suite's `Attribute bonus chart` section; this module pins what a system's own
// chart changes, that it changes nothing for any other system, and that the
// callers which know the game hand it in. It also pins the one other attribute
// rule a game changes: how many extra dice an exceptional roll can earn.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { appDir, appPath, check, repoRoot, section, wantSection } from '../harness.mjs';
import { rollAttribute, attributeCeiling } from '../../js/dice.js';

const SECTIONS = ['Attribute bonus charts per system', 'Exceptional roll per system'];

// The default chart, 16 through 30, as js/derive.js held it before a second
// chart existed (Palladium Fantasy 2nd Ed. p.16). A copy on purpose: the claim
// is that adding CHARTS left these numbers exactly as they were.
const DEFAULT = {
  iq:       [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
  psionic:  [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8],
  insanity: [1, 1, 2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
  ps:       [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  pp:       [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8],
  magic:    [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8],
  coma:     [4, 5, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30],
  ma:       [40, 45, 50, 55, 60, 65, 70, 75, 80, 84, 88, 92, 94, 96, 97],
  pb:       [30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 83, 86, 90, 92],
};

// Ninjas & Superspies, printed 17, read off a render of the PDF page (cache
// p018) on 2026-12-21: the attribute value -> the printed figure, at 16, 17,
// 22 and 30, plus M.A. 18, which the book prints as 50% again.
const NS = 'ninjas-and-superspies';
const NS_PRINTED = {
  iq:       { 16: 3, 17: 4, 22: 9, 30: 17 },
  psionic:  { 16: 1, 17: 1, 22: 4, 24: 4, 30: 7 },
  insanity: { 16: 1, 17: 1, 22: 4, 30: 7 },
  ps:       { 16: 1, 17: 2, 22: 7, 30: 15 },
  pp:       { 16: 1, 17: 1, 22: 4, 30: 8 },
  magic:    { 16: 1, 17: 1, 22: 4, 30: 8 },
  coma:     { 16: 5, 17: 6, 22: 11, 30: 19 },
  ma:       { 16: 45, 17: 50, 18: 50, 22: 75, 30: 98 },
  pb:       { 16: 40, 17: 45, 22: 70, 30: 96 },
};

// Beyond the Supernatural (1st edition), printed 9: the columns run 17 to 30
// with the default chart's values, and there is no 16.
const BTS = 'beyond-the-supernatural';

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Attribute bonus charts per system');
{
  const g = {};
  new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(g, g);
  const D = g.derive;
  // Every chart row, read through the public functions the sheet calls.
  const read = (row, v, system) => {
    switch (row) {
      case 'iq': return D.bio({ IQ: v }, null, null, system).iq_skill_bonus_pct;
      case 'ma': return D.bio({ MA: v }, null, null, system).invoke_trust_pct;
      case 'pb': return D.bio({ PB: v }, null, null, system).charm_impress_pct;
      case 'psionic': return D.saves({ ME: v }, null, null, null, system).psionics;
      case 'insanity': return D.saves({ ME: v }, null, null, null, system).insanity;
      case 'magic': return D.saves({ PE: v }, null, null, null, system).spell_magic;
      case 'coma': return D.saves({ PE: v }, null, null, null, system).coma_death_pct;
      case 'ps': return D.combat({ PS: v }, null, null, system).damage_bonus;
      case 'pp': return D.combat({ PP: v }, null, null, system).parry;
      default: throw new Error(row);
    }
  };

  for (const [row, want] of Object.entries(NS_PRINTED)) {
    const wrong = Object.entries(want).filter(([v, w]) => read(row, Number(v), NS) !== w)
      .map(([v, w]) => `${v} -> ${read(row, Number(v), NS)} (book ${w})`);
    check(`Ninjas & Superspies ${row} row reads the printed chart`, wrong.length === 0, wrong.join(', '));
  }

  const bts = [];
  for (const row of Object.keys(DEFAULT)) {
    for (let v = 1; v <= 40; v++) {
      const want = v <= 16 ? 0 : read(row, v, undefined);
      const got = read(row, v, BTS);
      if (got !== want) bts.push(`${row} ${v} -> ${got} (book ${want})`);
    }
  }
  check('Beyond the Supernatural grants nothing at 16 and the default values from 17', bts.length === 0,
    bts.slice(0, 10).join(', '));
  check('strike, dodge and the combat parts and second form read that chart too', (() => {
    const a = { PP: 16, PS: 16 };
    const c = D.combat(a, null, null, BTS);
    const p = D.parts('combat', a, null, null, { combat: {} }, BTS);
    // A form that adds one point crosses from nothing at 16 to the 17 column.
    const f = D.inForm('combat', a, null, null, { attributes: { PS: 1, PP: 1 } }, undefined, BTS);
    return c.strike === 0 && c.dodge === 0
      && p.damage_bonus.attrs === 0 && p.damage_bonus.from_class === 0 && p.strike.attrs === 0
      && f.damage_bonus === 2 && f.strike === 1;
  })());

  // The parts the sheet's hover text shows, and the second form, read the
  // same chart as the totals.
  check('derive.parts and derive.inForm read the system\'s chart too', (() => {
    const p = D.parts('saves', { PE: 22 }, null, null, null, NS).coma_death_pct.attrs;
    const b = D.inForm('bio', { IQ: 30 }, null, null, null, null, NS).iq_skill_bonus_pct;
    return p === 11 && b === 17;
  })());

  // No system, a game with no chart of its own, and an unknown name all read
  // the default chart, value for value, from 1 to 40 (past 30 is the house-rule
  // continuation) - and 16 to 30 is still the copy above.
  const systems = [undefined, null, 'rifts', 'palladium-fantasy', 'heroes-unlimited', 'no-such-game'];
  const drift = [];
  for (const row of Object.keys(DEFAULT)) {
    for (let v = 1; v <= 40; v++) {
      const base = read(row, v, undefined);
      const want = v < 16 ? 0 : v <= 30 ? DEFAULT[row][v - 16] : base;
      for (const s of systems) {
        const got = read(row, v, s);
        if (got !== want) drift.push(`${row} ${v} [${s}] -> ${got} (was ${want})`);
      }
    }
  }
  check('every other system reads the default chart, unchanged', drift.length === 0, drift.slice(0, 8).join(', '));

  // The callers that know the game hand it in. Each statement calling bio,
  // saves, combat, or inForm / parts on one of them, in these files must name
  // the system.
  const callers = [
    [appPath('sheet.js'), /\bsystem\b/],
    [join(appDir, 'app.js'), /S\.system/],
    [join(appDir, 'js', 'npc-generate.js'), /\bsystem\b/],
  ];
  const call = /derive\??\.(?:bio|saves|combat)\??\.?\(|derive\.(?:inForm|parts)\('(?:saves|bio|combat)'/;
  const missing = [];
  let seen = 0;
  for (const [file, names] of callers) {
    const lines = readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
      if (!call.test(line) || /^\s*\/\//.test(line)) return;
      seen++;
      // A call may wrap: read up to the line that closes the statement.
      let stmt = line;
      for (let j = i + 1; j < lines.length && !/[;,]\s*$|\)\s*$/.test(stmt); j++) stmt += lines[j];
      if (!names.test(stmt)) missing.push(`${file.split(/[\\/]/).slice(-2).join('/')}:${i + 1}`);
    });
  }
  check('every bio/saves/combat call in the sheet, the wizard and the NPC generator passes the system',
    seen >= 12 && missing.length === 0, `${seen} calls; missing: ${missing.join(', ')}`);
}

section('Exceptional roll per system');
{
  // d(6) is 1 + floor(random * 6), so (face - 1) / 6 forces that face.
  const roll = (expr, faces, system) => {
    const real = Math.random;
    let i = 0;
    Math.random = () => (faces[i++] - 1) / 6 + 1e-9;
    try { return rollAttribute(expr, system); } finally { Math.random = real; }
  };
  const six = [6, 6, 6, 6, 4];
  const got = roll('3d6', six, BTS);
  check('Beyond the Supernatural stops after one extra die, even on a six',
    got.exceptional.join() === '6' && got.total === 24, JSON.stringify(got));
  check('and still earns that one at 16, and none at 15',
    roll('3d6', [5, 5, 6, 3], BTS).total === 19 && roll('3d6', [5, 5, 5, 6], BTS).total === 15);
  const others = [undefined, null, 'rifts', 'palladium-fantasy', 'heroes-unlimited', 'nightbane', 'dead-reign',
    'splicers', NS, 'no-such-game'];
  const moved = others.filter((s) => roll('3d6', six, s).exceptional.join() !== '6,4'
    || attributeCeiling('3d6', s) !== 30 || attributeCeiling('2d6', s) !== 24);
  check('every other system still chains a second die on a six', moved.length === 0, moved.join(', '));
  check('the ceiling the server warns above is one die lower there',
    attributeCeiling('3d6', BTS) === 24 && attributeCeiling('4d6', BTS) === 24);

  // The rollers and the validator that know the game hand it in.
  const users = [
    [join(appDir, 'app.js'), /rollAttribute\([^;]*S\.system\)/],
    [join(appDir, 'js', 'npc-generate.js'), /rollAttribute\([^;]*, system\)/],
    [join(repoRoot, 'functions', 'api', 'character-creator', '_lib', 'validate-character.js'),
      /attributeCeiling\(dice, system \?\? cls\.system\)/],
  ];
  const silent = users.filter(([file, re]) => !re.test(readFileSync(file, 'utf8')))
    .map(([file]) => file.split(/[\\/]/).pop());
  check('the wizard, the NPC generator and the validator pass the system', silent.length === 0, silent.join(', '));
}
}
