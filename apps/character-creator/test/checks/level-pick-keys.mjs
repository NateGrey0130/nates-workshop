// A level-up pick is stored under the grant it spends.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { appDir, appPath, repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = [
  'A level-up pick is keyed by its grant, not by its position (BOOK-INGEST-AUDIT F72)',
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('A level-up pick is keyed by its grant, not by its position (BOOK-INGEST-AUDIT F72)');
{
  const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  const lvl = readFileSync(join(appDir, 'js', 'leveling.js'), 'utf8');
  const sheet = readFileSync(appPath('sheet.js'), 'utf8');
  const confirm = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator',
    'characters', '[id]', 'level-confirm.js'), 'utf8');

  check('grantKey is kind:level:slot',
    /export function grantKey\(kind, g\) \{[\s\S]{0,80}?\$\{kind\}:\$\{g\?\.level \?\? 0\}:\$\{g\?\.slot \?\? 0\}/.test(lvl));
  // The whole argument for option A over a key of its own: this string is
  // already what the live level-up path puts on the wire at BOTH ends. If either
  // side is ever re-spelled, this fails rather than the two drifting apart.
  // THIS USED TO PIN THE BUG AS THE SHAPE. It matched level-confirm's own
  // `${p.type === 'psionic' ? 'psionic' : 'spell'}:level:slot` literally - a
  // two-way guess at a three-way kind, which keyed a spent Talent as `spell` and
  // let its grant bank twice. Because it matched that exact expression, it
  // would have FAILED any correct fix, so it was guarding the defect it sat
  // beside. The shape it exists to protect - kind:level:slot, agreeing with
  // grantKey - now lives in ONE place, resolvePowerPicks, which hands the key out
  // rather than letting each route rebuild it. So that is where it is checked.
  const picksLib = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator',
    '_lib', 'power-picks.js'), 'utf8');
  check('and it is the SAME shape the server keys a consumed grant by',
    /const key = \(kind, level, slot\) => `\$\{kind\}:\$\{level\}:\$\{slot \?\? 0\}`/.test(picksLib));
  check('and level-confirm takes that key rather than building its own',
    /resolved\.spent/.test(confirm) && !/'psionic' : 'spell'\}/.test(confirm.replace(/\/\/.*$/gm, '')));
  check('and the sheet builds its level-up controls off level and slot too',
    /lu-power-\$\{kind\}-\$\{g\.level\}-\$\{slot\}/.test(sheet));

  // Skill grants had no slot before F72; two can share a level.
  check('skillGrantsFor assigns a slot per level, after the sort',
    /const slots = new Map\(\);\s*\n\s*for \(const g of sorted\) \{[\s\S]{0,200}?g\.slot = slot;/.test(lvl));

  // Every site that stores or reads a pick.
  check('the skill picker stores under a grant key', /const gk = grantKey\('skill', g\);/.test(appSrc));
  check('and its inline handler passes that key, not an index',
    /onchange="setLevelPick\('\$\{gk\}', \$\{slot\}, this\.value\)"/.test(appSrc));
  check('the spell and psionic pickers do the same',
    /const gk = grantKey\('spell', g\);/.test(appSrc) && /const gk = grantKey\('psionic', g\);/.test(appSrc));
  check('and the skills payload reads back by key',
    /S\.levelPicks\[grantKey\('skill', g\)\]/.test(appSrc));
  check('no pick map is indexed by a bare loop counter any more',
    !/S\.level(Picks|Spells|Psi)\[gi\] \|\| \[\];/.test(appSrc));

  // A starting GROUP is still positional - it indexes startingGroups, which is
  // not derived from a schedule - so the handler must not coerce a grant key.
  check('the click handler coerces only what is actually a number',
    /\/\^\\d\+\$\/\.test\(el\.dataset\.gi\) \? \+el\.dataset\.gi : el\.dataset\.gi/.test(appSrc));

  // The prune is now the migration: an integer key is no grant's key.
  check('the prune keeps only keys the composed class still derives',
    /const live = new Set\(\(grants \|\| \[\]\)\.map\(\(g\) => grantKey\(kind, g\)\)\);[\s\S]{0,160}?if \(!live\.has\(k\)\) delete map\[k\];/.test(appSrc));
  check('and it covers all three maps',
    /keep\(S\.levelPicks, 'skill'[\s\S]{0,260}?keep\(S\.levelSpells, 'spell'[\s\S]{0,260}?keep\(S\.levelPsi, 'psionic'/.test(appSrc));
  check('recompose is still its only caller',
    (appSrc.match(/pruneOrphanLevelPicks\(\);/g) || []).length === 1);
  // The guard as pruneOrphanLevelPicks's first statement: rollAdvancement opens
  // with the same line, which satisfied this until 2026-10-22.
  check('and it still does nothing at level 1',
    /function pruneOrphanLevelPicks\(\) \{\s*if \(!S\.cls \|\| S\.level <= 1\) return;/.test(appSrc),
    'the level-1 guard is no longer the first statement of pruneOrphanLevelPicks');
}
}
