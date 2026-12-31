// What a skill or power category allows by name: the match itself, the names in
// one that no catalog row has, and the pickers that ask it.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { referencedMosSkills, restrictionNames }
  from '../../../../functions/api/character-creator/_lib/catalog.js';
import { categoryAllows, categoryLabel, namedByOnly, parseClassMarkdown } from '../../js/parser.js';
import { appDir, appPath, check, section, wantSection } from '../harness.mjs';

const SECTIONS = [
  'Category restrictions',
  'MOS option skill names are collected',
  'Unresolved category restrictions',
  "The wizard's split starting picker matches the same gate (BOOK-INGEST-AUDIT F69)",
  "The sheet's psionic pickers match an object category gate (BOOK-INGEST-AUDIT F66)",
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- 1c25. Per-category skill restrictions ----------
// Every book states what a category allows: "Espionage: Escape Artist only",
// "Physical: any except Acrobatics, Gymnastics and Wrestling". We offered each
// category wholesale, so a Long Bowman could take Pick Pockets as Espionage.
section('Category restrictions');
{
  const cats = ['Domestic',
    { name: 'Espionage', only: ['Escape Artist'] },
    { name: 'Physical', except: ['Acrobatics', 'Gymnastics'] }];
  const allows = (name, category) => categoryAllows(cats, { name, category });

  check('an unrestricted category admits anything in it', allows('Cook', 'Domestic'));
  check('a category not listed at all is refused', !allows('Basic Math', 'Science'));
  check('only-lists admit just what they name',
    allows('Escape Artist', 'Espionage') && !allows('Pick Pockets', 'Espionage'));
  check('except-lists admit everything but what they name',
    allows('Climbing', 'Physical') && !allows('Acrobatics', 'Physical') && !allows('Gymnastics', 'Physical'));
  check('matching ignores case and padding',
    categoryAllows(cats, { name: '  escape artist ', category: 'ESPIONAGE' }));
  // An empty or absent list means "any", which is what most classes state.
  check('no list restricts nothing',
    categoryAllows([], { name: 'X', category: 'Y' }) && categoryAllows(null, { name: 'X', category: 'Y' }));

  // A skill named in an `only` list reaches past the game filter for that grant
  // (the Chiang-Ku Dragon's modern W.P.s). Named is not "in the category": an
  // unrestricted or except-narrowed category names nothing.
  check('namedByOnly is true only for a name an only-list states',
    namedByOnly(cats, { name: ' escape artist', category: 'Espionage' })
    && !namedByOnly(cats, { name: 'Cook', category: 'Domestic' })
    && !namedByOnly(cats, { name: 'Climbing', category: 'Physical' })
    && !namedByOnly(null, { name: 'Escape Artist' }));
  check('the wizard and the NPC generator both let an only-named skill past the game filter', (() => {
    const app = readFileSync(join(appDir, 'app.js'), 'utf8');
    const gen = readFileSync(join(appDir, 'js', 'npc-generate.js'), 'utf8');
    return /namedByOnly\(categories, sk\)/.test(app) && /namedByOnly\(categories, r\)/.test(gen);
  })());

  check('a label says what the restriction is', (() => {
    const l = cats.map(categoryLabel);
    return l[0] === 'Domestic' && l[1] === 'Espionage (Escape Artist only)'
      && l[2] === 'Physical (except Acrobatics, Gymnastics)';
  })());

  const mk = (catsYaml) => parseClassMarkdown(
    `---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\nskills:\n  occ_related_skills:\n    count: 2\n    categories:\n${catsYaml}\n---\n\n## Lore\n\nx\n`);

  check('plain strings still parse', mk('      - "Wilderness"').ok);
  check('an object entry parses', mk('      - { name: "Espionage", only: ["Escape Artist"] }').ok);
  check('an object without a name is rejected', !mk('      - { only: ["X"] }').ok);
  check('a non-list only is rejected', !mk('      - { name: "Espionage", only: "Escape Artist" }').ok);
  // "only these, except some of them" is just a shorter only-list; guessing
  // which was meant is worse than refusing.
  check('setting both only and except is rejected', (() => {
    const r = mk('      - { name: "Espionage", only: ["A"], except: ["B"] }');
    return !r.ok && r.errors.some((e) => /both only and except/.test(e));
  })());

  // The picker and the server-side validator must not disagree about what is
  // legal, which is why they share one helper rather than each having a copy.
  check('the wizard filters through the shared helper', (() => {
    const src = readFileSync(join(appDir, 'app.js'), 'utf8');
    return /categoryAllows\(categories, sk\)/.test(src);
  })());
  check('the validator uses the same helper', (() => {
    const src = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
      '_lib', 'validate-character.js'), 'utf8');
    return src.includes('categoryAllows(allowed,');
  })());

  // ---- prefix forms (BOOK-INGEST-AUDIT.md F23(b)) ----
  // A book excluding a FAMILY: "Technical: All, except lore" is 14 rows, and
  // "Pilot: All, except robots & power armor and robot combat" is one exact
  // name plus 13 more. Enumerating either would rot as the catalog grows.
  const pilot = [{ name: 'Pilot', except: ['Robots & Power Armor'], except_prefix: ['Robot Combat'] }];
  check('an except_prefix excludes the whole family',
    !categoryAllows(pilot, { name: 'Robot Combat: Basic', category: 'Pilot' })
    && !categoryAllows(pilot, { name: 'Robot Combat Elite: SAMAS', category: 'Pilot' }));
  check('and leaves everything else in the category alone',
    categoryAllows(pilot, { name: 'Airplane', category: 'Pilot' }));
  // The Pilot line needs BOTH forms at once, and could not be written without
  // it: one exact name and one family.
  check('an exact except and a prefix except work together',
    !categoryAllows(pilot, { name: 'Robots & Power Armor', category: 'Pilot' })
    && !categoryAllows(pilot, { name: 'Robot Combat: Basic', category: 'Pilot' }));
  // Two `Lore:` rows are filed under Cowboy. A prefix that reached across
  // categories would strip them from a Cowboy grant that never mentioned lore.
  check('a prefix is scoped to its own category and does not leak',
    categoryAllows([{ name: 'Cowboy' }], { name: 'Lore: Cattle & Animals', category: 'Cowboy' })
    && !categoryAllows([{ name: 'Technical', except_prefix: ['Lore'] }],
      { name: 'Lore: Magic', category: 'Technical' }));
  check('an only_prefix admits just that family',
    categoryAllows([{ name: 'Pilot', only_prefix: ['Robot Combat'] }],
      { name: 'Robot Combat: Basic', category: 'Pilot' })
    && !categoryAllows([{ name: 'Pilot', only_prefix: ['Robot Combat'] }],
      { name: 'Airplane', category: 'Pilot' }));
  check('a label shows the prefix rather than hiding it',
    categoryLabel(pilot[0]) === 'Pilot (except Robots & Power Armor, Robot Combat...)');
  check('mixing an only form with an except form is still refused',
    !mk('      - { name: "Espionage", only: ["A"], except_prefix: ["B"] }').ok
    && !mk('      - { name: "Espionage", only_prefix: ["A"], except: ["B"] }').ok);
  check('but two EXCLUDING forms together are legal',
    mk('      - { name: "Pilot", except: ["A"], except_prefix: ["B"] }').ok);
  check('a non-list prefix is rejected',
    !mk('      - { name: "Pilot", except_prefix: "Robot Combat" }').ok);
}

// ---------- 1c25a2. Skill names inside an MOS option ----------
// BOOK-INGEST-AUDIT F27. An MOS option's skills were collected by NOTHING, so a
// name no catalog row has read as `skills ok` and shipped. Proved by putting the
// SAME bogus name in an MOS option and in `occ_skills` and watching only the
// second be reported - a check that has only ever passed proves nothing.
//
// Two things are pinned here rather than one. `referencedMosSkills` must find
// the names; `restrictionNames` must reach an `only`/`except` nested one level
// deeper, inside an option's own choice group. The second was NOT assumed to be
// broken when the finding was written - it was measured, and it was.
section('MOS option skill names are collected');
{
  const cls = parseClassMarkdown(`---
id: t
name: T
system: rifts
source_book: b
category: occ
occ_group: men-of-arms
skills:
  occ_skills:
    - { name: "Radio: Basic", base: 45, per_level: 5 }
  mos:
    choose: 1
    options:
      - id: "gunner"
        name: "Gunner"
        skills:
          - { name: "Weapon Systems", base: 50, per_level: 5 }
          - { choose: 1, from: ["Demolitions", "Sniper"], bonus: 10 }
      - id: "scout"
        name: "Scout"
        skills:
          - { choose: 2, categories: [{ name: "Espionage", only: ["Tracking"] }], bonus: 5 }
---

## Lore

x
`).data;

  const mos = referencedMosSkills(cls);
  check('a plain skill inside an option is collected', mos.includes('Weapon Systems'));
  check('and every option of a choice group inside an option is too',
    mos.includes('Demolitions') && mos.includes('Sniper'),
    `got: ${mos.join(', ')}`);
  check('all of them, from every option, and nothing else', mos.length === 3,
    `got ${mos.length}: ${mos.join(', ')}`);
  // The separation that makes the no-stubbing structural. A caller stubs
  // `missing.skills`; if MOS names were folded in there, a typo would become a
  // permanent catalog row spelled the wrong way that the class then resolves
  // against happily.
  check('occ_skills does not swallow them, so they can be reported separately',
    !mos.includes('Radio: Basic'));

  const named = restrictionNames(cls);
  const inMos = named.filter((n) => n.name === 'Tracking');
  check('an only/except inside an MOS option is reached', inMos.length === 1,
    `got ${inMos.length}`);
  check('and it says which option it came from',
    inMos[0]?.category === 'scout/Espionage' && inMos[0]?.kind === 'only',
    `got ${inMos[0]?.category} ${inMos[0]?.kind}`);
}

// ---------- 1c25b. Restrictions that name nothing ----------
// A category restriction names skills by hand, and `categoryAllows` compares
// literal names. So a name no catalog row has does not fail — an `except`
// excludes NOTHING and the class silently offers a skill the book forbids.
// Found importing the Godling R.C.C.: it bars robots, power armor and
// cybernetics, and the catalog spells those "Robots & Power Armor",
// "Robot Combat: Basic" and "M.D. in Cybernetics", so all three did nothing.
// The Godling then outlived the fix. Its import corrected two of the three and
// left "Robots and Power Armor"; the catalog LATER renamed that row to the
// ampersand spelling and kept the old one as a redirect, which restrictions do
// not consult, so the exclusion went on doing nothing for months while every
// catalog check passed. A rename can break a restriction that was right when it
// was written, and only this cross-reference will say so.
section('Unresolved category restrictions');
{
  const cls = parseClassMarkdown(`---
id: t
name: T
system: rifts
source_book: b
category: rcc
skills:
  occ_related_skills:
    count: 8
    categories:
      - "Physical"
      - { name: "Medical", except: ["Cybernetics"] }
      - { name: "Pilot", except: ["Robot Combat", "Power Armor Combat"] }
      - { name: "Rogue", except: ["Computer Hacking"] }
      - { name: "Mechanical", only: ["Locksmith"] }
  secondary_skills:
    count: 5
    categories:
      - { name: "Science", only: ["Astrophysics"] }
---

## Lore

x
`).data;

  const named = restrictionNames(cls);
  check('every named skill in every restriction is collected', named.length === 6,
    `got ${named.length}: ${named.map((n) => n.name).join(', ')}`);
  check('a bare category name contributes nothing',
    !named.some((n) => n.category === 'Physical'));
  check('secondary restrictions are collected too',
    named.some((n) => n.category === 'Science' && n.kind === 'only'));
  check('each carries its category and which kind it is',
    named.every((n) => n.category && (n.kind === 'only' || n.kind === 'except') && n.name));

  // The filter the endpoint applies, with a stand-in catalog.
  const catalogHas = new Set(['computer hacking', 'locksmith', 'astrophysics']);
  const unresolved = named.filter((n) => !catalogHas.has(n.name.toLowerCase()));
  check('the three the catalog spells differently are reported',
    unresolved.length === 3
    && unresolved.every((n) => ['Cybernetics', 'Robot Combat', 'Power Armor Combat'].includes(n.name)),
    unresolved.map((n) => n.name).join(', '));
  check('and the ones that do resolve are not',
    !unresolved.some((n) => ['Computer Hacking', 'Locksmith', 'Astrophysics'].includes(n.name)));

  // The point of reporting it: this is what the unmatched `except` actually does.
  check('an unmatched except really does fail open',
    categoryAllows(cls.skills.occ_related_skills.categories,
      { name: 'M.D. in Cybernetics', category: 'Medical' }) === true);
  // While `only` fails closed, which is why the two are labelled differently.
  check('while an unmatched only fails closed',
    categoryAllows(cls.skills.secondary_skills.categories,
      { name: 'Astronomy', category: 'Science' }) === false);

  check('a class with no restrictions collects nothing',
    restrictionNames({ skills: { occ_related_skills: { categories: ['Physical'] } } }).length === 0);
  check('and nothing at all does not throw', restrictionNames(undefined).length === 0);
}

// ---------- 1c25f. A race and an occupation, as the normal structure ----------
// A player picks a race and then an occupation. Both halves stay optional in the
// data because the exceptions are real - a human takes an O.C.C. and has no race
// at all, a Godling grants its own skills and stands alone - but the pairing is
// the normal case, and a racial class with nothing to CHOOSE is not a playable
// character by itself.
section("The wizard's split starting picker matches the same gate (BOOK-INGEST-AUDIT F69)");
{
  // app.js boots on import, so this is a source pin - and the entry-point parse
  // check above is what keeps a pin from passing against a file that cannot
  // parse at all.
  const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('startingPsiHtml matches its categories with categoryAllows',
    /categoryAllows\(g\.categories, p\)/.test(appSrc));
  check('and no psionic picker matches a category with a plain includes',
    !/g\.categories\.includes\(p\.category\)/.test(appSrc));
  check('its caption labels the entries rather than joining objects',
    /g\.categories\.map\(categoryLabel\)/.test(appSrc));
}

section("The sheet's psionic pickers match an object category gate (BOOK-INGEST-AUDIT F66)");
{
  // The matcher itself, on the shape that broke the pickers: a category entry
  // that narrows itself with an except list, which a string never equals.
  const GATE = [{ name: 'Physical', except: ['Telekinesis'] }, 'Sensitive'];
  check('the shared matcher admits a power in an object-gated category',
    categoryAllows(GATE, { name: 'Alter Aura', category: 'Physical' }) === true);
  check('and refuses the one the entry excepts',
    categoryAllows(GATE, { name: 'Telekinesis', category: 'Physical' }) === false);
  check('and the entry has a label rather than printing as an object',
    categoryLabel(GATE[0]).includes('Physical'));

  // sheet.js is a classic script that cannot be imported, so its two pickers
  // are pinned as source - the shape F61 and F65 pinned for the same reason.
  const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet has one psionic category matcher, reached through the bridge',
    /const psiAdmits = \(cats, power\)/.test(sheetSrc)
    && /globalThis\.skillCats[\s\S]{0,40}categoryAllows\(cats, power\)/.test(sheetSrc));
  check('both psionic pickers use it', (sheetSrc.match(/psiAdmits\(/g) || []).length === 2);
  check('and neither matches a category with a plain includes any more',
    !/cats\.includes\(x\.category\)/.test(sheetSrc)
    && !/g\.categories\.includes\(x\.category\)/.test(sheetSrc));
  check('both captions label the entries rather than joining objects',
    (sheetSrc.match(/psiCatLabel\(/g) || []).length === 2);
  check('and the bridge exports the label helper those captions need',
    /globalThis\.skillCats = \{ categoryAllows, categoryLabel(, \w+)* \}/
      .test(readFileSync(appPath('sheet.html'), 'utf8')));
}
}
