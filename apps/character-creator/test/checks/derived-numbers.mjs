// js/derive.js on its own: the psychic tiers and their save targets, the
// Attribute Bonus Chart, and what a class's own bonuses add to both.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseClassMarkdown } from '../../js/parser.js';
import * as WR from '../../js/wizard-rules.js';
import { appDir, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Psychic tiers', 'Attribute Bonus Chart', 'Class bonuses'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- 1c4. Psychic tiers ----------
// derive.js is a classic script, so it is loaded by evaluating it against a
// stand-in global rather than imported.
section('Psychic tiers');
const deriveGlobal = {};
new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8'))
  .call(deriveGlobal, deriveGlobal);
const D = deriveGlobal.derive;
check('derive exposes the tier helpers', !!D?.meetsTier && Array.isArray(D?.tiers));

check('a higher tier meets a lower requirement',
  D.meetsTier('master', 'major') && D.meetsTier('master', 'minor') && D.meetsTier('major', 'minor'));
check('the same tier meets its own requirement',
  D.meetsTier('minor', 'minor') && D.meetsTier('master', 'master'));
check('a lower tier does not meet a higher requirement',
  !D.meetsTier('minor', 'major') && !D.meetsTier('major', 'master') && !D.meetsTier('minor', 'master'));
// NULL min_tier means "no restriction", never "master only" — the whole
// psionic importer depends on an absent tier gating nothing.
check('no requirement is met by anyone, including a non-psychic',
  D.meetsTier('minor', null) && D.meetsTier(null, null) && D.meetsTier(null, undefined));
check('a non-psychic meets no stated requirement',
  !D.meetsTier(null, 'minor') && !D.meetsTier('', 'master'));
check('tier comparison ignores case', D.meetsTier('Master', 'MAJOR'));
check('an unrecognised requirement gates nothing', D.meetsTier('minor', 'grandmaster'));

// Three targets, not two, and both books agree: 15 / 12 / 10. This check used
// to assert `major and master at 12, everyone else at 15`, which pinned two
// wrong answers - a minor psychic at the non-psychic 15, and a master at the
// major's 12. See the table in derive.js.
check('a master psionic saves vs psionics at 10, minor and major at 12, everyone else at 15', (() => {
  const t = (tier) => D.saves({ ME: 10 }, null, tier).psionics_target;
  return t('master') === 10
      && t('major') === 12 && t('minor') === 12
      && t(null) === 15 && t(undefined) === 15;
})());
check('the tier is matched case-insensitively, as meetsTier already was', (() => {
  const t = (tier) => D.saves({ ME: 10 }, null, tier).psionics_target;
  return t('Master') === 10 && t('MINOR') === 12;
})());
check('an unrecognised tier still falls to the non-psychic target',
  D.saves({ ME: 10 }, null, 'grandmaster').psionics_target === 15);
check('the psionic save BONUS is still purely M.E.', (() => {
  const strong = D.saves({ ME: 18 }, null, 'master');
  const weak = D.saves({ ME: 18 }, null, null);
  // 2, not 3: the M.E. row gains one per TWO points, not one per point.
  return strong.psionics === weak.psionics && strong.psionics === 2;
})());
check('a stored override still wins over the derived target',
  D.saves({ ME: 10 }, { psionics_target: 8 }, 'minor').psionics_target === 8);

// ---------- The Attribute Bonus Chart ----------
// Palladium Fantasy printed 16, transcribed column by column. Nothing else in
// the app checks derive.js against the book, and the last time this file was
// wrong it was wrong EVERYWHERE: it applied `v - 15` to every row and called
// that "the standard Palladium tables", which left every parry, dodge, strike
// and save at roughly double the printed value and let M.A. and P.B. climb past
// 100%. A table that is wrong is not a bug anybody reports; it is a character
// sheet that is quietly generous.
//
// The chart runs 16 to 30. Below 16 the book gives nothing, and above 30 the
// app extends each row by its own step, which is a house rule and is checked
// separately below.
section('Attribute Bonus Chart');
{
  //                        16  17  18  19  20  21  22  23  24  25  26  27  28  29  30
  const PRINTED = {
    iq_skills:   [ 2,  3,  4,  5,  6,  7,  8,  9, 10, 11, 12, 13, 14, 15, 16],
    me_psionic:  [ 1,  1,  2,  2,  3,  3,  4,  4,  5,  5,  6,  6,  7,  7,  8],
    me_insanity: [ 1,  1,  2,  2,  3,  4,  5,  6,  7,  8,  9, 10, 11, 12, 13],
    ma_trust:    [40, 45, 50, 55, 60, 65, 70, 75, 80, 84, 88, 92, 94, 96, 97],
    ps_damage:   [ 1,  2,  3,  4,  5,  6,  7,  8,  9, 10, 11, 12, 13, 14, 15],
    pp_combat:   [ 1,  1,  2,  2,  3,  3,  4,  4,  5,  5,  6,  6,  7,  7,  8],
    pe_coma_pct: [ 4,  5,  6,  8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30],
    pe_magic:    [ 1,  1,  2,  2,  3,  3,  4,  4,  5,  5,  6,  6,  7,  7,  8],
    pb_charm:    [30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 83, 86, 90, 92],
  };

  // Read off the source rather than through a public helper: `chart()` is
  // internal, and what needs pinning is the DATA, one column at a time, so a
  // failure names the attribute value that moved.
  const src = readFileSync(join(appDir, 'js', 'derive.js'), 'utf8');
  for (const [name, want] of Object.entries(PRINTED)) {
    const m = new RegExp(`${name}:\\s*row\\(\\[([^\\]]*)\\]`).exec(src);
    const got = m ? m[1].split(',').map((n) => Number(n.trim())) : null;
    check(`${name} has all fifteen columns`, got && got.length === 15,
      got ? `${got.length}` : 'row not found in derive.js');
    if (!got || got.length !== 15) continue;
    const bad = want.map((v, i) => (got[i] === v ? null : `${16 + i}: ${got[i]} not ${v}`))
      .filter(Boolean);
    check(`and every one matches printed 16`, bad.length === 0, `${name} - ${bad.join(', ')}`);
  }

  // The P.P. row drives strike as well as parry and dodge, which the book gives
  // as one row. Read through the real function at every printed column, so a
  // second copy of the row for strike alone would fail here. (The old line
  // compared two of this test's own literals to each other.)
  const ppDrift = PRINTED.pp_combat.map((want, i) => {
    const c = D.combat({ PP: 16 + i }, null);
    return c.strike === want && c.parry === want && c.dodge === want ? null : `P.P. ${16 + i}: ${c.strike}/${c.parry}/${c.dodge} not ${want}`;
  }).filter(Boolean);
  check('strike shares the parry and dodge row, as the book prints it',
    ppDrift.length === 0, ppDrift.join(', '));

  // Below the chart the book gives nothing, and the app must not invent it.
  check('an attribute of 15 earns nothing', D.bio({ IQ: 15 }).iq_skill_bonus_pct === 0);
  check('and 16 earns the first step', D.bio({ IQ: 16 }).iq_skill_bonus_pct === 2);

  // A column read end to end through the real function, not just off the source.
  check('M.A. 24 invokes trust at the printed 80%', D.bio({ MA: 24 }).invoke_trust_pct === 80);
  check('and P.B. 24 charms at 70%', D.bio({ PB: 24 }).charm_impress_pct === 70);

  // Above 30 is a HOUSE RULE and is labelled as one - the book stops, dragons
  // do not. Each row continues by the step it ends on.
  check('above 30 the row continues by its own step',
    D.bio({ IQ: 32 }).iq_skill_bonus_pct === 18, `${D.bio({ IQ: 32 }).iq_skill_bonus_pct}`);

  // The two percentile rows are capped at the same 98% the skills use, or a
  // high-M.A. dragon would talk its way past certainty.
  const big = D.bio({ MA: 60, PB: 60 });
  check('and the percentile rows stop at 98%',
    big.invoke_trust_pct <= 98 && big.charm_impress_pct <= 98, JSON.stringify(big));
}

// ---------- 1c11. Class bonuses ----------
// What a class GRANTS mechanically. `natural_abilities` and
// `level_progression.grants` are the book's wording and display-only, so a
// Dragon's "+2 to P.S." and "+1 attack at level 5" were prose nothing could act
// on. These are numbers the sheet adds up.
section('Class bonuses');

const withBonuses = (yaml) => parseClassMarkdown(
  `---
id: test-class
name: Test Class
system: rifts
source_book: test-book
category: occ
${yaml}
---

## Lore

Body.
`);

check('a full bonuses block parses', (() => {
  const p = withBonuses(`bonuses:
  attributes: { PS: 2 }
  combat: { attacks: 1, strike: 2 }
  saves: { spell_magic: 2 }
  at_level:
    - { level: 5, combat: { attacks: 1 } }`);
  return p.ok && p.data.bonuses.attributes.PS === 2 && p.data.bonuses.at_level.length === 1;
})(), JSON.stringify(withBonuses('bonuses:\n  attributes: { PS: 2 }').errors));

// A bonus filed under a key nothing reads would silently do nothing, which is
// the whole failure this validation exists to prevent.
check('an unknown attribute is rejected', !withBonuses('bonuses:\n  attributes: { STR: 2 }').ok);
check('a non-numeric bonus is rejected', !withBonuses('bonuses:\n  attributes: { PS: "two" }').ok);
check('an at_level entry without a level is rejected',
  !withBonuses('bonuses:\n  at_level:\n    - { combat: { attacks: 1 } }').ok);
check('a zero bonus warns rather than fails', (() => {
  const p = withBonuses('bonuses:\n  combat: { strike: 0 }');
  return p.ok && p.warnings.some((x) => /will do nothing/.test(x));
})());
check('an unrecognised group warns rather than fails', (() => {
  const p = withBonuses('bonuses:\n  skills: { Climbing: 10 }');
  return p.ok && p.warnings.some((x) => /not a recognised group/.test(x));
})());

// derive.js is a classic script, loaded the way the browser loads it.
const deriveWindow = {};
new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(deriveWindow, deriveWindow);
const D2 = deriveWindow.derive;
const derive = D2;

const dragon = { bonuses: { attributes: { PS: 2 }, combat: { attacks: 1 },
                            at_level: [{ level: 5, combat: { attacks: 1 } }] } };

check('at_level bonuses only count once their level is reached',
  D2.classBonuses(dragon, 1).combat.attacks === 1 && D2.classBonuses(dragon, 5).combat.attacks === 2);
check('a class with no bonuses yields empty groups',
  Object.keys(D2.classBonuses({}, 9).combat).length === 0);

// The attribute bonus is NOT stored on the character — it is added on the way
// past, so everything derived has to read through effective().
check('effective() adds the class bonus without touching the input', (() => {
  const raw = { PS: 24 };
  const eff = D2.effective(raw, D2.classBonuses(dragon, 1));
  return eff.PS === 26 && raw.PS === 24;
})());
check('a bonus to an attribute the character lacks is ignored',
  D2.effective({}, { attributes: { PS: 2 } }).PS === undefined);

// P.S. 24 gives a damage bonus of 9; the class's +2 must carry through to 11,
// or the bonus is decorative.
check('an attribute bonus reaches the derived numbers',
  D2.combat({ PS: 24 }, null, D2.classBonuses(dragon, 1)).damage_bonus === 11);
check('a direct combat bonus is added on top',
  D2.combat({ PS: 10 }, null, D2.classBonuses(dragon, 1)).attacks === 3);
check('a human override still wins over both',
  D2.combat({ PS: 10 }, { attacks: 7 }, D2.classBonuses(dragon, 1)).attacks === 7);
// Asserted as an equivalence rather than a literal: the point is that the two
// call shapes agree, and pinning the number here just duplicates [1c17].
check('omitting bonuses behaves exactly as passing none',
  D2.combat({ PP: 18 }).strike === D2.combat({ PP: 18 }, null, null).strike
  && D2.combat({ PP: 18 }).strike === 2);

// The sheet shows one number; the hover has to be able to say why.
check('parts() separates the attribute half from the class half', (() => {
  const p = D2.parts('combat', { PS: 24 }, D2.classBonuses(dragon, 1));
  return p.damage_bonus.attrs === 9 && p.damage_bonus.from_class === 2
      && p.attacks.attrs === 2 && p.attacks.from_class === 1;
})());

// The wizard read these at a literal level 1 in six places, under a comment
// saying it "only ever builds a level 1 character". It has built higher ones
// since the Advancement step. Nothing on screen was wrong: on 2026-10-10 no
// published class and no skill carried a level-gated ATTRIBUTE bonus (199
// classes gate combat and saves, which these screens do not print). The
// first one that does would have shown level-1 numbers beside a sheet that
// shows the real ones.
{
  const later = { bonuses: { attributes: { PS: 1 }, at_level: [{ level: 4, attributes: { PS: 2 } }] } };
  check('a level-gated attribute bonus is read at the level asked for',
    D2.classBonuses(later, 1).attributes.PS === 1 && D2.classBonuses(later, 4).attributes.PS === 3);
  const appText = readFileSync(join(appDir, 'app.js'), 'utf8');
  const calls = [...appText.matchAll(/derive\.classBonuses\(([^,()]+(?:\([^()]*\))?),\s*([^,()]+)/g)];
  check('the wizard\'s class-bonus reads are found', calls.length >= 6, String(calls.length));
  const atOne = calls.filter((m) => m[2].trim() === '1');
  check('exactly one of them is still at level one',
    atOne.length === 1, atOne.map((m) => m[0]).join(' | '));
  // The level is app.js's wiring, so that half stays a text check; the rule
  // that applies the bonus is js/wizard-rules.js's and is run.
  check('and it is the I.Q. bonus on the skills held since level one, read with level-one skills',
    /function skillsAtLevelOne\(\) \{[\s\S]{0,900}derive\.classBonuses\(skillBonusClass\(1\), 1, rolledAll\(\)\), S\.system\)\.iq_skill_bonus_pct[\s\S]{0,200}skillsAtLevelOneFor\(S, \{[^}]*\biq\b/.test(appText));
  {
    const st = { cls: { skills: { occ_skills: [{ name: 'Lore: Demons', base: 40 }] } },
      groupPicks: {}, related: [], secondary: [], attrs: {} };
    const rows = WR.skillsAtLevelOne(st, { skillByName: () => new Map(), replaced: new Map(), iq: 5,
      psiClass: () => st.cls, resolveSkill: (n, x) => ({ base: x.base ?? 0, per_level: 0 }),
      programSkills: () => [], pairedWith: () => '' });
    check('the level-one skills carry the I.Q. bonus they are handed, and say how much it was',
      rows.length === 1 && rows[0].pct === 45 && rows[0].iq_bonus === 5, JSON.stringify(rows));
  }
  check('the skills\' own schedule is read at the same level as the class\'s',
    /function skillBonusClass\(level = S\.level\) \{[\s\S]{0,900}bonusesFromSkills\(rows, level, S\.cls\)/.test(appText));
}
}
