// One attribute bonus chart per game system (js/derive.js CHARTS). The
// default chart itself, read through the public functions, is the smoke
// suite's `Attribute bonus chart` section; this module pins what a system's own
// chart changes, that it changes nothing for any other system, and that the
// callers which know the game hand it in.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { appDir, appPath, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Attribute bonus charts per system'];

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
      case 'ps': return D.combat({ PS: v }, null, null).damage_bonus;
      case 'pp': return D.combat({ PP: v }, null, null).parry;
      default: throw new Error(row);
    }
  };

  for (const [row, want] of Object.entries(NS_PRINTED)) {
    const wrong = Object.entries(want).filter(([v, w]) => read(row, Number(v), NS) !== w)
      .map(([v, w]) => `${v} -> ${read(row, Number(v), NS)} (book ${w})`);
    check(`Ninjas & Superspies ${row} row reads the printed chart`, wrong.length === 0, wrong.join(', '));
  }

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

  // Combat is derived without a system, so no system's chart may replace a
  // row combat reads: it would be silently ignored on every sheet.
  const combatRows = ['ps_damage', 'pp_combat'];
  const overriding = Object.entries(D.chartOverrides || {})
    .filter(([, rows]) => rows.some((r) => combatRows.includes(r))).map(([s]) => s);
  check('no system\'s chart replaces P.S. damage or P.P. combat', D.chartOverrides?.[NS] && overriding.length === 0,
    overriding.join(', '));

  // The callers that know the game hand it in. Each statement calling bio,
  // saves, or inForm / parts on bio or saves, in these files must name the
  // system. Combat takes none (above).
  const callers = [
    [appPath('sheet.js'), /\bsystem\b/],
    [join(appDir, 'app.js'), /S\.system/],
    [join(appDir, 'js', 'npc-generate.js'), /\bsystem\b/],
  ];
  const call = /derive\??\.(?:bio|saves)\??\.?\(|derive\.(?:inForm|parts)\('(?:saves|bio)'/;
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
  check('every bio/saves call in the sheet, the wizard and the NPC generator passes the system',
    seen >= 7 && missing.length === 0, `${seen} calls; missing: ${missing.join(', ')}`);
}
}
