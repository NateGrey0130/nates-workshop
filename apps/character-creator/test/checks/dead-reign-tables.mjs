// Dead Reign's own background tables (printed p.159-163): the Quick Character
// Creation archetypes and the twelve tables of Ways to Round Out Your
// Character, in js/rules.js beside the Palladium nine. The nine and the
// machinery a tagged table and a granting row use are the smoke suite's
// `Background tables` section; this module pins Dead Reign's transcription.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { evalDiceBonus, diceBonusBounds } from '../../js/dice.js';
import { appDir, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Dead Reign background tables'];

// Each table's printed upper bounds, in the book's order. Read off the cache
// pages p160-p164 (printed 159-163) on 2026-12-20. A row lost, merged or
// mis-ranged in rules.js changes one of these lists.
const PRINTED = {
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

// The Special Aptitude rows that grant a number, by their upper bound. The
// other three stay text: Sure Shot (projectile weapons only) and Combat
// Driver (while driving only) are conditional, Fast Learner grants skills.
const GRANTING = [30, 40, 50, 60, 80, 90, 100];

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
  check('Dead Reign has thirteen tables of its own: the archetypes and the twelve round-out tables',
    dr.length === 13 && JSON.stringify(dr) === JSON.stringify(Object.keys(PRINTED)), dr.join(', '));
  check('each is offered in Dead Reign and in no other system',
    dr.every((k) => R.backgroundTablesFor('dead-reign').includes(k))
    && ['palladium-fantasy', 'rifts', 'splicers', 'nightbane', undefined].every((sys) =>
      dr.every((k) => !R.backgroundTablesFor(sys).includes(k))));
  check('each cites its printed page, within p.159-163', (() => {
    const bad = dr.filter((k) => {
      const pages = String(R.BACKGROUND_TABLES[k].source || '').match(/^Dead Reign p\.(\d+)(?:-(\d+))?$/);
      return !pages || [pages[1], pages[2] ?? pages[1]].some((p) => +p < 159 || +p > 163);
    });
    return bad.length === 0;
  })());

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
  check('an archetype shows its dice and suggested O.C.C.s',
    R.BACKGROUND_TABLES.dr_archetype.rows.every(([, t]) => /I\.Q\. \dD\d\+\d+/.test(t) && /Spd \dD\d\+\d+/.test(t) && /Best O\.C\.C\.s: /.test(t))
    && /Spd 2D6\+20/.test(R.backgroundResult('dr_archetype', 100)));

  // Special Aptitude: the rows that grant a number carry it, and only those.
  const apt = R.BACKGROUND_TABLES.dr_aptitude.rows;
  check('the Special Aptitude rows that grant a number carry a bonuses block, and only those',
    JSON.stringify(apt.filter((r) => r[2]).map((r) => r[0])) === JSON.stringify(GRANTING),
    apt.filter((r) => r[2]).map((r) => r[0]).join(','));
  check('no other Dead Reign table grants anything',
    dr.filter((k) => k !== 'dr_aptitude').every((k) => R.BACKGROUND_TABLES[k].rows.every((r) => r.length === 2)));
  check('every key an aptitude grants is one derive.js produces', (() => {
    const bad = [];
    for (const [max, , block] of apt.filter((r) => r[2])) {
      for (const [grp, vals] of Object.entries(block)) {
        for (const key of Object.keys(vals)) if (!realKeys[grp]?.includes(key)) bad.push(`${max}:${grp}.${key}`);
      }
    }
    return bad.length === 0;
  })());
  check('every dice grant rolls within its printed bounds', (() => {
    for (const [, , block] of apt.filter((r) => r[2])) {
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
}
}
