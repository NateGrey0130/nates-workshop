// Dead Reign's own background tables, in js/rules.js beside the Palladium
// nine: the core book's Quick Character Creation archetypes and twelve tables
// of Ways to Round Out Your Character (printed p.159-163), then six optional
// tables from three sourcebooks (Fear the Reaper, Endless Dead, In the Face of
// Death). The nine and the machinery a tagged table and a granting row use are
// the smoke suite's `Background tables` section; this module pins Dead
// Reign's transcription.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { evalDiceBonus, diceBonusBounds } from '../../js/dice.js';
import { appDir, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Dead Reign background tables'];

// Each table's printed upper bounds, in the book's order. The core's read off
// the cache pages p160-p164 (printed 159-163) on 2026-12-20. A row lost,
// merged or mis-ranged in rules.js changes one of these lists.
const CORE = {
  dr_archetype:   [12, 26, 39, 51, 65, 78, 88, 100],
  dr_alignment:   [25, 50, 75, 100],
  dr_sex:         [60, 100],
  dr_age:         [10, 20, 50, 70, 80, 85, 90, 93, 96, 98, 99, 100],
  dr_build:       [15, 40, 50, 80, 90, 100],
  dr_height:      [25, 75, 95, 100],
  dr_birth_order: [25, 50, 75, 100],
  dr_environment: [20, 40, 60, 85, 100],
  dr_family_loss: [60, 73, 88, 100],
  dr_teammates:   [10, 20, 40, 50, 70, 80, 90, 95, 100],
  dr_aptitude:    [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
  dr_outlook:     [30, 70, 80, 90, 100],
  dr_disposition: [5, 10, 15, 23, 29, 35, 43, 46, 50, 55, 58, 62, 67, 72, 76, 80, 84, 87, 91, 95, 98, 100],
};

// The sourcebooks' tables: the book each cites, the printed pages it may
// cite, and its printed upper bounds. Read off the caches on 2026-12-20, each
// one page ahead of the printed number: Fear the Reaper p024-p025, Endless
// Dead p024, In the Face of Death p114-p117.
const SOURCEBOOK = {
  dr_reaper_personality: { book: 'Fear the Reaper', pages: [23, 24],
    max: [20, 40, 50, 60, 70, 75, 80, 85, 95, 100] },
  dr_survivalist_blame:  { book: 'Endless Dead', pages: [23, 23],
    max: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] },
  dr_survivalist_belief: { book: 'Endless Dead', pages: [23, 23], max: [33, 66, 100] },
  dr_kid_alignment:      { book: 'In the Face of Death', pages: [113, 113], max: [40, 70, 88, 97, 99, 100] },
  dr_kid_trait:          { book: 'In the Face of Death', pages: [114, 116],
    max: [9, 18, 27, 36, 45, 54, 63, 72, 81, 90, 100] },
  dr_kid_family:         { book: 'In the Face of Death', pages: [116, 116],
    max: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] },
};
const PRINTED = { ...CORE, ...Object.fromEntries(Object.entries(SOURCEBOOK).map(([k, v]) => [k, v.max])) };

// The rows that grant a number, by their upper bound; every other row of
// every Dead Reign table is text. Special Aptitude: Sure Shot (projectile
// weapons only) and Combat Driver (while driving only) are conditional, Fast
// Learner grants skills. Road Reaper: Untrusting and Psycho-Biker grant only
// in some fights. Survivalist: only The Devil grants. Every kid trait grants.
const GRANTING = {
  dr_aptitude:           [30, 40, 50, 60, 80, 90, 100],
  dr_reaper_personality: [20, 40, 50, 60, 75, 80, 85, 95],
  dr_survivalist_blame:  [60],
  dr_kid_trait:          [9, 18, 27, 36, 45, 54, 63, 72, 81, 90, 100],
};

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Dead Reign background tables');
{
  const g = {};
  new Function('globalThis', readFileSync(join(appDir, 'js', 'rules.js'), 'utf8')).call(g, g);
  const R = g.rules;
  const d = {};
  new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(d, d);
  const realKeys = {
    attributes: ['IQ', 'ME', 'MA', 'PS', 'PP', 'PE', 'PB', 'Spd'],
    combat: Object.keys(d.derive.combat({})),
    saves: Object.keys(d.derive.saves({})),
  };

  const dr = Object.keys(R.BACKGROUND_TABLES).filter((k) => R.BACKGROUND_TABLES[k].systems?.includes('dead-reign'));
  check('Dead Reign has nineteen tables of its own: the core\'s thirteen, then six from three sourcebooks',
    dr.length === 19 && JSON.stringify(dr) === JSON.stringify(Object.keys(PRINTED)), dr.join(', '));
  check('each is offered in Dead Reign and in no other system',
    dr.every((k) => R.backgroundTablesFor('dead-reign').includes(k))
    && ['palladium-fantasy', 'rifts', 'splicers', 'nightbane', undefined].every((sys) =>
      dr.every((k) => !R.backgroundTablesFor(sys).includes(k))));
  check('each core table cites its printed page, within p.159-163', (() => {
    const bad = Object.keys(CORE).filter((k) => {
      const pages = String(R.BACKGROUND_TABLES[k]?.source || '').match(/^Dead Reign p\.(\d+)(?:-(\d+))?$/);
      return !pages || [pages[1], pages[2] ?? pages[1]].some((p) => +p < 159 || +p > 163);
    });
    return bad.length === 0;
  })());
  check('each sourcebook table cites its book and its printed pages', (() => {
    const bad = Object.entries(SOURCEBOOK).filter(([k, { book, pages: [lo, hi] }]) => {
      const m = String(R.BACKGROUND_TABLES[k]?.source || '').match(/^Dead Reign: (.+) p\.(\d+)(?:-(\d+))?$/);
      return !m || m[1] !== book || [m[2], m[3] ?? m[2]].some((p) => +p < lo || +p > hi);
    }).map(([k]) => k);
    return bad.length === 0;
  })());
  check('each sourcebook table names its book in its label, so a player sees which apply',
    Object.entries(SOURCEBOOK).every(([k, { book }]) => R.BACKGROUND_TABLES[k]?.label.endsWith(`(${book})`)));

  // Every roll 1-100 lands on exactly one row: ascending bounds ending at 100
  // leave no gap and no overlap, and the bounds are the printed ones.
  for (const k of dr) {
    const rows = R.BACKGROUND_TABLES[k].rows;
    const maxes = rows.map((r) => r[0]);
    check(`${k} has the printed ranges`, JSON.stringify(maxes) === JSON.stringify(PRINTED[k]), maxes.join(','));
    check(`${k} covers 01-00 with no gap`, (() => {
      if (!maxes.every((m, i) => Number.isInteger(m) && (i === 0 ? m >= 1 : m > maxes[i - 1]))) return false;
      for (let n = 1; n <= 100; n++) if (!R.backgroundResult(k, n)) return false;
      return maxes[maxes.length - 1] === 100;
    })());
  }

  // Spot-checks against the printed text.
  check('age reads as printed at its single-number rows',
    R.backgroundResult('dr_age', 99) === '66-70 years old' && R.backgroundResult('dr_age', 100) === '71 years or older');
  check('the alignment table has no evil alignment, as printed',
    R.BACKGROUND_TABLES.dr_alignment.rows.every(([, t]) => ['Principled', 'Scrupulous', 'Unprincipled', 'Anarchist'].includes(t)));
  check('the youngster alignment table prints its two evil rows at 98-99 and 00',
    R.backgroundResult('dr_kid_alignment', 98) === 'Aberrant' && R.backgroundResult('dr_kid_alignment', 99) === 'Aberrant'
    && R.backgroundResult('dr_kid_alignment', 100) === 'Miscreant' && R.backgroundResult('dr_kid_alignment', 97) === 'Anarchist');
  check('an archetype shows its dice and suggested O.C.C.s',
    R.BACKGROUND_TABLES.dr_archetype.rows.every(([, t]) => /I\.Q\. \dD\d\+\d+/.test(t) && /Spd \dD\d\+\d+/.test(t) && /Best O\.C\.C\.s: /.test(t))
    && /Spd 2D6\+20/.test(R.backgroundResult('dr_archetype', 100)));
  check('the Road Reaper and kid tables keep their printed names in order',
    JSON.stringify(R.BACKGROUND_TABLES.dr_reaper_personality.rows.map(([, t]) => t.split(':')[0]))
      === JSON.stringify(['Soldier Looking for Orders', 'Looking for Redemption', 'Grim to the Grave', 'Grinning Reaper',
        'Untrusting', 'Avenger', 'Free Spirit', 'Rebel with a Cause', 'Natural Leader', 'Psycho-Biker'])
    && JSON.stringify(R.BACKGROUND_TABLES.dr_kid_trait.rows.map(([, t]) => t.split(':')[0]))
      === JSON.stringify(['Bookworm/Nerd', 'Brave and Quick to Action', 'Gentle and Kind', 'Hothead',
        'Impatient and Distracted', 'Show Off', 'Shy and Slow to Action', 'Street Urchin', 'Tall and Lanky',
        'Tiny but Wiry', 'Tough Bruiser']));

  // The rows that grant a number carry it, and only those.
  for (const k of dr) {
    const got = R.BACKGROUND_TABLES[k].rows.filter((r) => r[2]).map((r) => r[0]);
    check(`${k}: the rows that grant a number carry a bonuses block, and only those`,
      JSON.stringify(got) === JSON.stringify(GRANTING[k] || []), got.join(','));
  }
  const granting = dr.flatMap((k) => R.BACKGROUND_TABLES[k].rows.filter((r) => r[2]).map((r) => [k, ...r]));
  check('every key a row grants is one derive.js produces', (() => {
    const bad = [];
    for (const [k, max, , block] of granting) {
      for (const [grp, vals] of Object.entries(block)) {
        for (const key of Object.keys(vals)) if (!realKeys[grp]?.includes(key)) bad.push(`${k}@${max}:${grp}.${key}`);
      }
    }
    return bad.length === 0;
  })());
  // A block's text says the number it grants: each granted value appears in
  // the row's printed result, sign and dice included, so a grant cannot drift
  // from the text the player reads.
  const NAME = { IQ: 'I.Q.', ME: 'M.E.', MA: 'M.A.', PS: 'P.S.', PP: 'P.P.', PE: 'P.E.', Spd: 'Spd' };
  check('every grant is a number its row\'s text prints', (() => {
    const bad = [];
    for (const [k, max, text, block] of granting) {
      for (const [grp, vals] of Object.entries(block)) {
        for (const [key, v] of Object.entries(vals)) {
          const shown = typeof v === 'number' ? `${v > 0 ? '+' : '-'}${Math.abs(v)}` : `+${v}`;
          if (!text.includes(shown)) bad.push(`${k}@${max}:${key}=${v}`);
          if (grp === 'attributes' && !text.includes(NAME[key])) bad.push(`${k}@${max}:${key} unnamed`);
        }
      }
    }
    return bad.length === 0 ? true : (console.log('    ', bad.join(' ')), false);
  })());
  check('every dice grant rolls within its printed bounds', (() => {
    for (const [, , , block] of granting) {
      for (let i = 0; i < 20; i++) {
        const rolled = R.rollBonusBlock(block, evalDiceBonus);
        for (const [grp, vals] of Object.entries(block)) {
          for (const [key, v] of Object.entries(vals)) {
            const got = rolled?.[grp]?.[key];
            const b = typeof v === 'number' ? { min: v, max: v } : diceBonusBounds(v);
            if (!b || !Number.isFinite(got) || got < b.min || got > b.max) return false;
          }
        }
      }
    }
    return true;
  })());
  check('Zombie Hunter and Strongman grant as printed', (() => {
    const zh = R.rollBonusBlock(R.backgroundRow('dr_aptitude', 25)[2], evalDiceBonus);
    const sm = R.rollBonusBlock(R.backgroundRow('dr_aptitude', 55)[2], evalDiceBonus);
    return JSON.stringify(zh) === '{"combat":{"initiative":1,"strike":1,"dodge":1},"saves":{"disease":2,"horror_factor":2,"coma_death_pct":5}}'
      && sm.combat.pull_punch === 1 && sm.attributes.PS >= 4 && sm.attributes.PS <= 9;
  })());
  check('a kid trait\'s penalties are negative grants: Bookworm and Tiny but Wiry as printed', (() => {
    const bw = R.rollBonusBlock(R.backgroundRow('dr_kid_trait', 5)[2], evalDiceBonus);
    const tw = R.rollBonusBlock(R.backgroundRow('dr_kid_trait', 85)[2], evalDiceBonus);
    return JSON.stringify(bw) === '{"attributes":{"IQ":2,"ME":2,"PS":-2,"PP":-1},"combat":{"perception":1}}'
      && JSON.stringify(tw) === '{"attributes":{"PP":2,"PS":-2,"Spd":-2},"combat":{"dodge":1}}';
  })());
  check('a conditional bonus is not granted: the Avenger gets only his Horror Factor save, the Psycho-Biker nothing',
    JSON.stringify(R.backgroundRow('dr_reaper_personality', 73)[2]) === '{"saves":{"horror_factor":1}}'
    && R.backgroundRow('dr_reaper_personality', 98).length === 2);
}
}
