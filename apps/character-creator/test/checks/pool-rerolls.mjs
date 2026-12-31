// What clears the rolled pools in the wizard: an ability, a variant, an
// occupation, an attribute or a psionic tier.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as WR from '../../js/wizard-rules.js';
import { freshBuild } from '../../js/wizard-state.js';
import { appDir, check, section, wantSection } from '../harness.mjs';

const SECTIONS = [
  'An ability that changes a pool clears the rolled pools (BOOK-INGEST-AUDIT F67)',
  'A variant or an occupation change re-rolls the pools (BOOK-INGEST-AUDIT F68)',
  'An attribute or a psionic tier re-rolls the pools (BOOK-INGEST-AUDIT F70)',
  'The level pools are cleared with the pools they sit on (BOOK-INGEST-AUDIT F71)',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

section('An ability that changes a pool clears the rolled pools (BOOK-INGEST-AUDIT F67)');
{
  // Loaded as a NAMESPACE so a missing export fails a check rather than the
  // whole run at import - which is what these had to do before the fix existed.
  const P = await import('../../js/parser.js');
  const touches = (def) => (typeof P.abilityTouchesPool === 'function' ? P.abilityTouchesPool(def) : undefined);

  check('a pool bonus counts', touches({ name: 'Super-Tough', bonuses: { pools: { mdc: '3d4x10' } } }) === true);
  check('so does the mega-damage conversion flag (F62/F64)',
    touches({ name: 'Powers of the Earth Realm', mdc_from_hp_sdc: true }) === true);
  // computePools rolls I.S.P. off the COMPOSED psionics block, which
  // applyAbilities merges an ability's into - so a Gift carrying its own
  // formula moves a rolled pool exactly as a pool bonus does.
  check('and so does an I.S.P. formula',
    touches({ name: 'The Gift', psionics: { type: 'major', isp_base: '2d6x10 + M.E. attribute' } }) === true);
  check('an ability granting none of the three does not', touches({ name: 'Nightvision', description: 'x' }) === false);
  check('an empty pools map does not', touches({ name: 'x', bonuses: { pools: {} } }) === false);
  check('a bonus to something else does not', touches({ name: 'x', bonuses: { attributes: { PS: '1d6' } } }) === false);
  check('and nothing at all is false rather than a crash', touches(null) === false && touches(undefined) === false);

  // app.js boots on import, so its two call sites are pinned as SOURCE - the
  // shape F61 and F65 pinned for the same reason.
  const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('the wizard reads the shared predicate rather than keeping its own copy',
    /abilityTouchesPool\b/.test(appSrc));
  check('taking an ability clears the rolled pools',
    /S\.abilities\.push\(name\);\s*\n\s*poolsMayHaveChanged\(name\);/.test(appSrc));
  check('and both handlers do it', (appSrc.match(/poolsMayHaveChanged\(name\);/g) || []).length === 2);
  check('the definition lookup is case-folded, as applyAbilities keys its own',
    /d\.name\.trim\(\)\.toLowerCase\(\) === key/.test(appSrc));
}

section('A variant or an occupation change re-rolls the pools (BOOK-INGEST-AUDIT F68)');
{
  // app.js boots on import, so these are source pins. They are only worth
  // anything because 'Browser scripts parse' above now proves the file
  // the pins matched can actually load - on 2026-09-11 three pins passed
  // against an app.js that could not parse at all.
  const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  const clearsAndRecomposes = (fn) => {
    const body = new RegExp('function ' + fn + '\\(id\\) \\{([\\s\\S]{0,400}?)\\n\\}').exec(appSrc);
    return !!body && /clearRolledPools\(\);/.test(body[1]) && /recompose\(\);/.test(body[1]);
  };
  check('pickVariant clears the rolled pools and recomposes', clearsAndRecomposes('pickVariant'));
  check('pickOccVariant does the same for the occupation stage', clearsAndRecomposes('pickOccVariant'));
  check('the occupation variant select calls it instead of assigning S.occVariant inline',
    /onchange="pickOccVariant\(this\.value\)"/.test(appSrc) && !/S\.occVariant = this\.value/.test(appSrc));
  check('and it is exported to the global scope the inline handler evaluates in',
    /pickVariant, pickOccVariant, pickOcc/.test(appSrc));
  // Inside pickOcc's own body: the same two calls sit near each other in two
  // other handlers, which is what this matched until 2026-10-22.
  const pickOccAt = appSrc.indexOf('function pickOcc(id) {');
  const pickOccBody = pickOccAt < 0 ? '' : appSrc.slice(pickOccAt, appSrc.indexOf('\n}', pickOccAt));
  check('pickOcc clears them too, after rolling its own bonuses',
    /rollOccBonuses\(\);[\s\S]*?clearRolledPools\(\);/.test(pickOccBody),
    'pickOcc has moved, or no longer clears the rolled pools after rollOccBonuses');
  // pickTotem is the pattern all of this cites and was never pinned.
  check('and pickTotem, the handler this pattern came from, still does',
    /function pickTotem\(slug\) \{[\s\S]{0,300}?clearRolledPools\(\);/.test(appSrc));
}

section('An attribute or a psionic tier re-rolls the pools (BOOK-INGEST-AUDIT F70)');
{
  // Source pins again, for the reason the F68 section gives: app.js boots on
  // import. 'Browser scripts parse' above is what makes them mean
  // something.
  const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  const body = (fn) => {
    const m = new RegExp('function ' + fn + '\\(([^)]*)\\) \\{([\\s\\S]{0,600}?)\\n\\}').exec(appSrc);
    return m ? m[2] : '';
  };
  const oneLiner = (fn) => (new RegExp('function ' + fn + '\\([^)]*\\) \\{.*').exec(appSrc) || [''])[0];

  check('attrsChanged() is the one place the attribute handlers clear the pools',
    /function attrsChanged\(\) \{ clearRolledPools\(\); \}/.test(appSrc));
  check('setRoll calls it, so every rolled attribute is covered by one line',
    /attrsChanged\(\);/.test(body('setRoll')));
  for (const fn of ['setMethod', 'setAllMethod', 'manualSet']) {
    check(fn + ' calls it too', /attrsChanged\(\);/.test(oneLiner(fn)));
  }
  check('pbAdj calls it after the point-buy budget guard, not before',
    /S\.attrs\[a\] = cur; return; \}\s+attrsChanged\(\);/.test(appSrc));
  check('doPsiRoll clears them, because the rolled TIER is where isp_base comes from',
    /clearRolledPools\(\);/.test(body('doPsiRoll')));
  check('and skipPsiRoll, which moves the same input the other way',
    /clearRolledPools\(\);/.test(body('skipPsiRoll')));
  // The correction F70 itself got wrong, and the one most likely to be
  // "fixed" back: a shape selects powers_starting and categories_allowed and
  // moves no pool formula, so clearing there would re-roll the pools and the
  // starting money for nothing.
  check('setPsiShape deliberately does NOT, and says so in a comment',
    !/clearRolledPools/.test(oneLiner('setPsiShape'))
    && /setPsiShape below is deliberately NOT given this line/.test(appSrc));

  check('clearAttrsWhoseDiceChanged compares the dice by VALUE and only where they moved',
    /const moved = ATTRS\.filter\(\(a\) => method\(a\) === 'roll' && !same\(a\)\);/.test(appSrc));
  check('and drops the minimum-reroll log entries that would name cleared attributes',
    /S\.minRerolls = \(S\.minRerolls \|\| \[\]\)\.filter\(\(r\) => !moved\.includes\(r\.attr\)\);/.test(appSrc));
  for (const fn of ['pickVariant', 'pickOccVariant']) {
    const b = body(fn);
    check(fn + ' reads the dice BEFORE recompose and clears after',
      /const dice = S\.cls\?\.attribute_dice;/.test(b)
      && /clearAttrsWhoseDiceChanged\(dice\);/.test(b)
      && b.indexOf('const dice') < b.indexOf('recompose()'));
  }
}

section('The level pools are cleared with the pools they sit on (BOOK-INGEST-AUDIT F71)');
{
  // Source pins, same standing as F67/F68/F70's: app.js boots on import, and
  // 'Browser scripts parse' above is what makes a text match mean the
  // file can actually load.
  const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('one helper clears both halves of the sheet maximum',
    /function clearRolledPools\(\) \{ S\.pools = null; S\.levelPools = \{\}; \}/.test(appSrc));
  // The count is the point of the finding: nine statements, and a tenth that
  // forgets S.levelPools is exactly what this shape exists to prevent.
  const bare = (appSrc.match(/S\.pools = null/g) || []).length;
  check('and it is the ONLY place S.pools is nulled', bare === 1, 'sites: ' + bare);
  // The tenth is occAbilitiesChanged (F125): a pick from an occupation's group.
  // Nine since 2026-10-10: resetBuild was one of the ten, and it now clears the
  // whole build from js/wizard-state.js's list, which holds both halves.
  // Ten again since the S.D.C. background answer (pickSdcBackground): it moves
  // the S.D.C. formula, so a pool rolled before it is not its roll.
  check('every clear site calls it - ten of them',
    (appSrc.match(/clearRolledPools\(\);/g) || []).length === 10,
    'calls: ' + (appSrc.match(/clearRolledPools\(\);/g) || []).length);
  check('and a class change clears both halves with the rest of the build',
    freshBuild().pools === null && JSON.stringify(freshBuild().levelPools) === '{}');
  // rerollAdvancement(lvl) reaches computePools() through rollAdvancement's
  // lazy branch, so a clear inside computePools would wipe the other levels.
  // The rule is js/wizard-rules.js's and is run; app.js's wrapper, which could
  // still clear around it, is read.
  const cp = /function computePools\(force = false\) \{([\s\S]*?)\n\}/.exec(appSrc);
  {
    const st = { cls: { hit_points_base: '10' }, attrs: {}, bio: {}, moneyTyped: false,
      pools: null, levelPools: { 3: { hp_max: 4 } } };
    WR.computePools(st, false, { psiClass: () => st.cls, rollAttrBonuses: () => {}, rollAdvancement: () => {} });
    check('computePools does NOT clear the level pools, or rolling one level would wipe the rest',
      JSON.stringify(st.levelPools) === '{"3":{"hp_max":4}}' && st.pools?.hp === 10
      && !!cp && !/clearRolledPools/.test(cp[1]), JSON.stringify([st.levelPools, st.pools]));
  }
  check('and the reason is written where the helper is',
    /Deliberately NOT called from computePools\(\)/.test(appSrc));
  // The level picks are choices, not rolls. F72.
  check('the level spells, psionics and skill picks are left standing, and say why',
    !/clearRolledPools\(\) \{[^}]*levelSpells/.test(appSrc)
    && /what the player CHOSE, not what the dice produced/.test(appSrc));
  check('rollAdvancement still short-circuits on a non-empty S.levelPools',
    /if \(!force && !onlyLevel && Object\.keys\(S\.levelPools\)\.length\) return;/.test(appSrc));
}
}
