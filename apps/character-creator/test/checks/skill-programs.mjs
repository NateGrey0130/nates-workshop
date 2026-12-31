// Skill programs: a class that picks categories and is granted their contents.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { combineClasses, parseClassMarkdown } from '../../js/parser.js';
import { appDir, appPath, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Skill programs'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- Skill programs ----------
// BOOK-INGEST-AUDIT.md F23(b). Triax printed 170 gives the NGR Robot Soldier up
// to THREE skill CATEGORIES, granting every skill each one allows at a flat 38%
// with no bonuses and no gain per level. `occ_related_skills` picks skills from
// a list of categories; this picks categories and grants their contents, and a
// count large enough to cover them would let the player spend it anywhere.
section('Skill programs');
{
  const prog = (yaml) => parseClassMarkdown(
    `---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\nskills:\n  skill_programs:\n${yaml}\n---\n\n## Lore\n\nx\n`);
  const ok3 = '    choose: 3\n    base: 38\n    per_level: 0\n    categories:\n'
    + '      - "Communications"\n      - "Domestic"\n      - "Military"\n';

  check('a well-formed block parses', prog(ok3).ok, JSON.stringify(prog(ok3).errors));
  check('and keeps the flat base and the zero per-level', (() => {
    const p = prog(ok3).data.skills.skill_programs;
    return p.base === 38 && p.per_level === 0 && p.choose === 3;
  })());
  check('a block with no base is rejected',
    !prog('    choose: 1\n    categories:\n      - "Domestic"\n').ok);
  check('choose must be a whole number above zero',
    !prog('    choose: 0\n    base: 38\n    categories:\n      - "Domestic"\n').ok);
  // Offering three picks from two categories is a transcription slip every
  // time, and it fails as a quietly short list rather than as anything visible.
  check('choosing more programs than are offered is rejected',
    !prog('    choose: 3\n    base: 38\n    categories:\n      - "Domestic"\n').ok);
  check('a block with no categories is rejected',
    !prog('    choose: 1\n    base: 38\n').ok);
  // One flat percentage is the whole idea, so a per-category adjustment would
  // be stored and never read - the silent no-op this rejects up front.
  check('a per-category bonus is rejected',
    !prog('    choose: 1\n    base: 38\n    categories:\n      - { name: "Domestic", bonus: 5 }\n').ok);
  check('the category grammar is the shared one, prefixes included',
    prog('    choose: 1\n    base: 38\n    categories:\n'
      + '      - { name: "Technical", except_prefix: ["Lore"] }\n').ok);

  // THE CARRY. combineClasses rebuilds `skills` wholesale from the RACE's
  // block, so without an explicit line an occupation's programs vanish while a
  // race's survive - and the only class that has one is an O.C.C. The block
  // would have done nothing for the class it was built for, silently.
  check('combineClasses carries an occupation\'s programs across the merge', (() => {
    const occ = prog(ok3).data;
    const race = { id: 'r', name: 'R', skills: { occ_skills: [] } };
    const merged = combineClasses(race, { ...occ, id: 'o', name: 'O' });
    return merged.skills.skill_programs?.choose === 3
      && merged.skills.skill_programs?.base === 38;
  })());
  check('and a race\'s programs survive a merge too', (() => {
    const race = { ...prog(ok3).data, id: 'r', name: 'R' };
    const merged = combineClasses(race, { id: 'o', name: 'O', skills: { occ_skills: [] } });
    return merged.skills.skill_programs?.choose === 3;
  })());
  check('a class with no programs gains none from the merge', (() => {
    const merged = combineClasses(
      { id: 'r', name: 'R', skills: { occ_skills: [] } },
      { id: 'o', name: 'O', skills: { occ_skills: [] } });
    return merged.skills.skill_programs === undefined;
  })());

  // The sheet renders skills by an explicit list of types, so a type it does
  // not name is SAVED AND INVISIBLE.
  check('the sheet renders the program type', (() => {
    const src = readFileSync(appPath('sheet.js'), 'utf8');
    return /byType\('program'\)/.test(src);
  })());
  // A program's restriction names have to be checked like any other, and the
  // `only` direction fails CLOSED - a typo grants the player nothing.
  check('class-check walks skill_programs for restriction names', (() => {
    const src = readFileSync(join(appDir, '..', '..', 'scripts', 'class-check-lib.mjs'), 'utf8');
    return src.includes("'skill_programs'");
  })());
  check('and so does the server-side collector', (() => {
    const src = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
      '_lib', 'catalog.js'), 'utf8');
    // In the walked array, not anywhere in the file: the comment above the
    // loop names skill_programs too, and satisfied this until 2026-10-22.
    return /for \(const group of \[[^\]]*data\?\.skills\?\.skill_programs\]/.test(src);
  })());
}
}
