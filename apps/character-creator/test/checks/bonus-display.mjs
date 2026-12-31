// A bonus reaches the player: credited to its source, named in the briefing,
// and never written under a key the sheet does not draw.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { extractClassMarkdown, sheetDrawableKeys, undrawnBonusKeys }
  from '../../../../scripts/class-check-lib.mjs';
import { parseClassMarkdown } from '../../js/parser.js';
import { appDir, repoRoot, check, section, appPath, wantSection } from '../harness.mjs';

const SECTIONS = [
  'Bonus attribution',
  'Race briefing',
  'A class cannot write a bonus the sheet will not draw',
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// js/derive.js is a classic script, so it is evaluated against a stand-in global.
const deriveWindow = {};
new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(deriveWindow, deriveWindow);
const D = deriveWindow.derive;

// ---------- 1h. Bonus attribution ----------
// Once skills fold into the same bonuses block, "+1 attack from the class" is
// wrong whenever the attack is Boxing's. derive.parts splits the two so the
// sheet can name the real source.
section('Bonus attribution');

const baStats = { IQ: 12, ME: 12, MA: 12, PS: 12, PP: 12, PE: 12, PB: 12, Spd: 12 };
const baClass = { attributes: {}, combat: { attacks: 1 }, saves: {} };
const baBoth  = { attributes: {}, combat: { attacks: 3 }, saves: {} };

// Omitting the class-only block keeps the old behaviour exactly: every caller
// before skills could grant anything passed four arguments.
check('without a class-only block everything is from_class', (() => {
  const p = D.parts('combat', baStats, baBoth);
  return p.attacks.from_class === 3 && p.attacks.from_skills === 0;
})());

check('with one, the class and skill halves are separated', (() => {
  const p = D.parts('combat', baStats, baBoth, undefined, baClass);
  return p.attacks.from_class === 1 && p.attacks.from_skills === 2;
})());

check('a bonus entirely from skills reports no class half', (() => {
  const p = D.parts('combat', baStats, baBoth, undefined,
    { attributes: {}, combat: {}, saves: {} });
  return p.attacks.from_class === 0 && p.attacks.from_skills === 3;
})());

// An attribute bonus reaches combat through the tables, not directly, so the
// split has to survive that route too.
check('an attribute-driven bonus is attributed correctly', (() => {
  const cls = { attributes: { PP: 6 }, combat: {}, saves: {} };
  const both = { attributes: { PP: 12 }, combat: {}, saves: {} };
  const p = D.parts('combat', baStats, both, undefined, cls);
  return p.parry.from_class > 0 && p.parry.from_skills > 0
    && p.parry.from_class + p.parry.from_skills
       === D.parts('combat', baStats, both).parry.from_class;
})());

check('saves split the same way', (() => {
  const p = D.parts('saves', baStats,
    { attributes: {}, combat: {}, saves: { spell_magic: 4 } }, null,
    { attributes: {}, combat: {}, saves: { spell_magic: 1 } });
  return p.spell_magic.from_class === 1 && p.spell_magic.from_skills === 3;
})());

// ---------- The Race briefing names every bonus group ----------
// The briefing exists so a player sees what a class grants BEFORE committing to
// it, and it listed attributes, combat and saves but not POOLS. A pool bonus
// does not show in the briefing's `Pools` line either, because that line prints
// the FORMULA and a class that adds to another's roll states no formula - so
// the Troll's +40 S.D.C., its single most distinctive number, appeared nowhere.
// Fifteen classes published before the races grant one, so it was never only a
// race problem.
section('Race briefing');
{
  const src = readFileSync(join(appDir, 'app.js'), 'utf8');
  const fn = src.slice(src.indexOf('function raceBriefing()'));
  const body = fn.slice(0, fn.indexOf('\n}\n'));
  const BRIEFED = ['attributes', 'pools', 'combat', 'saves'];
  for (const group of BRIEFED) {
    check(`the briefing reads bonuses.${group}`,
      new RegExp(`b\\.${group} \\|\\| \\{\\}`).test(body),
      `bonuses.${group} is granted by real classes and the briefing never prints it`);
  }
  // Every group derive.js can act on, so adding one to the parser without
  // adding it here fails rather than showing the player nothing. The array is
  // read out of parser.js and compared to the four names above; until
  // 2026-10-22 this pinned the token BONUS_GROUPS and nothing about its contents.
  const groupsDecl = /const BONUS_GROUPS = \[([^\]]*)\]/.exec(readFileSync(join(appDir, 'js', 'parser.js'), 'utf8'));
  const bonusGroups = groupsDecl ? [...groupsDecl[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : [];
  const unbriefed = bonusGroups.filter((g) => !BRIEFED.includes(g));
  check('and that is every group a class bonus can name',
    bonusGroups.length > 0 && unbriefed.length === 0,
    bonusGroups.length ? `parser.js BONUS_GROUPS names ${unbriefed.join(', ')} and the briefing never reads it` : 'BONUS_GROUPS is not an array literal in parser.js');
  check('pool keys are labelled, not printed raw',
    /POOL_LABELS_SHORT/.test(body), 'a bonus would read "sdc +40" rather than "S.D.C. +40"');
}

section('A class cannot write a bonus the sheet will not draw');
{
  // `bonuses.combat` and `bonuses.saves` are open at the VALIDATOR - group
  // names are checked, the keys inside them are not, and derive.js's addBonus
  // adds any finite number under any key. They are CLOSED at the sheet, which
  // draws SAVE_FIELDS and COMBAT_FIELDS as literal lists. So an invented or
  // misspelled key parses, validates, composes, and renders NOWHERE.
  //
  // The two checks above start from derive*() output, so neither can see a key
  // a CLASS writes - a class-authored key is never in the derived set.
  // vacuum-wasp's own extraction_notes is the only place this was written
  // down: "combat: { dogfighting: 2 } would parse, validate and render
  // NOWHERE". SKILL-AUDIT F23.
  //
  // Parsed through the REAL parser, not a regex over the SQL. A naive inline
  // `{ }` match reads that very note's prose as data and reports a key that
  // is not there - which is what happened while F1 was being taken, and is
  // CLASS-AUDIT F17's shape.
  //
  // The lists and the walk are scripts/class-check-lib.mjs's since 2026-10-10,
  // shared with class-check, which now warns about the same key before the
  // script is written. Until then this suite was the first to say so.
  const drawable = sheetDrawableKeys(readFileSync(appPath('sheet.js'), 'utf8'));
  check('the sheet\'s two field lists are found',
    drawable.combat.size > 5 && drawable.saves.size > 10,
    `${drawable.combat.size} combat, ${drawable.saves.size} saves`);

  // The predicate on its own, against a class that gets every place wrong.
  const wrong = undrawnBonusKeys({
    bonuses: { combat: { strike: 1, dogfighting: 2 }, saves: { spell_magic: 1, other: [] },
      at_level: [{ level: 3, saves: { horor_factor: 1 } }] },
    variants: [{ id: 'adult', bonuses: { combat: { parry: 1, parrry: 1 } } }],
    second_form: { bonuses: { saves: { poisen: 2 } } },
  }, drawable);
  check('a key the sheet does not draw is named by its path, wherever it was written',
    wrong.join() === ['bonuses.combat.dogfighting', 'bonuses.at_level[0].saves.horor_factor',
      'variants.adult.bonuses.combat.parrry', 'second_form.bonuses.saves.poisen'].join(),
    wrong.join(', '));
  check('and a class with none, or with no bonuses at all, names nothing',
    undrawnBonusKeys({ bonuses: { combat: { strike: 1, attacks_base: 4 }, saves: { psionics_target: 10 } } }, drawable).length === 0
    && undrawnBonusKeys({}, drawable).length === 0 && undrawnBonusKeys(null, drawable).length === 0);

  // EVERY script a whole class can be read out of, not only the ones named
  // add-*-class.sql. On 2026-10-10 that filter read 760 of 761: it missed
  // `~120-coalition-military-specialist-class.sql`, and would miss any class
  // restated by a script under another name.
  const offenders = [];
  let parsed = 0;
  let outsideTheOldFilter = 0;
  for (const f of readdirSync(join(appDir, 'db')).filter((n) => n.endsWith('.sql'))) {
    let md = null;
    try { md = extractClassMarkdown(readFileSync(join(appDir, 'db', f), 'utf8')); } catch { md = null; }
    if (!md) continue;
    const res = parseClassMarkdown(md);
    if (!res?.ok || !res.data) continue;
    parsed++;
    if (!/^add-.*-class\.sql$/.test(f)) outsideTheOldFilter++;
    for (const path of undrawnBonusKeys(res.data, drawable)) offenders.push(`${f}: ${path}`);
  }

  check('every script that writes a class was parsed', parsed > 100, `only ${parsed}`);
  check('including the ones not named add-*-class.sql', outsideTheOldFilter > 0, String(outsideTheOldFilter));
  check('no class writes a combat or save key the sheet cannot draw',
    offenders.length === 0,
    `${offenders.join('; ')} - add it to COMBAT_FIELDS/SAVE_FIELDS in sheet.js, or use saves.other / a special_ability`);

  // And class-check says it at authoring time, as a warning that moves no
  // exit code - run for real, on a draft with one misspelled save.
  {
    const draft = join(process.env.TEMP || process.env.TMPDIR || '/tmp', `smoke-undrawn-${process.pid}.md`);
    writeFileSync(draft, ['---', 'id: undrawn-probe', 'name: Undrawn Probe', 'system: rifts',
      'source_book: "Probe"', 'category: occ', 'hit_points_base: "P.E. + 1D6 per level"', 'sdc_base: "3D6"',
      'bonuses:', '  saves: { horor_factor: 2 }', '---', '', '## Lore', '', 'x', ''].join('\n'));
    const run = spawnSync(process.execPath, [join(repoRoot, 'scripts', 'class-check.mjs'), draft, '--no-catalog'],
      { encoding: 'utf8', cwd: repoRoot });
    rmSync(draft, { force: true });
    const out = `${run.stdout || ''}${run.stderr || ''}`;
    check('class-check warns about an undrawn key, by path',
      /bonus key\(s\) the sheet has no field for - bonuses\.saves\.horor_factor/.test(out),
      out.slice(0, 300));
    check('and does not fail the run for it', run.status === 0, `exit ${run.status}`);
  }
}
}
