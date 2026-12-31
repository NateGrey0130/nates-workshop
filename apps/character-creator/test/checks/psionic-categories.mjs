// A psionic category narrowed with `only` or `except`.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { categoryAllows, categoryLabel, parseClassMarkdown } from '../../js/parser.js';
import { repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = [
  'Psionic category narrowing',
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Psionic category narrowing');
{
  // BOOK-INGEST-AUDIT.md F16. A skill category has taken `only` / `except`
  // since the beginning; a psionic category could not. The Crazy's book allows
  // two categories "excluding Astral Projection, Ectoplasm, Object Read and
  // Telekinesis", and the only way to say that was `powers_from`, which
  // REPLACES the category gate rather than narrowing it - so it would have
  // meant enumerating the other forty-seven and re-enumerating them whenever a
  // Sensitive power was added.
  const mk = (block) => parseClassMarkdown(
    `---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\npsionics:\n${block}\n---\n\n## Lore\n\nx\n`);

  const narrowed = mk(`  type: "minor"
  powers_starting: 3
  categories_allowed:
    - { name: "Sensitive", except: ["Object Read (Psychometry)"] }
    - "Physical"`);
  check('a psionic category takes an except', narrowed.ok, JSON.stringify(narrowed.errors));

  // The SAME function the skill pickers use, so the two cannot disagree about
  // what a category entry means.
  const cats = narrowed.data.psionics.categories_allowed;
  check('and the excluded power is refused',
    !categoryAllows(cats, { name: 'Object Read (Psychometry)', category: 'Sensitive' }));
  check('while the rest of its category is allowed',
    categoryAllows(cats, { name: 'Sixth Sense', category: 'Sensitive' }));
  check('and an unnarrowed category is untouched',
    categoryAllows(cats, { name: 'Levitation', category: 'Physical' }));
  check('and a category the class never named is still refused',
    !categoryAllows(cats, { name: 'Bio-Regeneration', category: 'Healing' }));

  check('an only list narrows the other way', (() => {
    const only = mk('  type: "minor"\n  categories_allowed:\n    - { name: "Physical", only: ["Levitation"] }');
    const c = only.data.psionics.categories_allowed;
    return categoryAllows(c, { name: 'Levitation', category: 'Physical' })
      && !categoryAllows(c, { name: 'Ectoplasm', category: 'Physical' });
  })());

  // A plain string still means the whole category - every other class in the
  // catalog writes one, and none of them may change meaning.
  check('a plain string still opens the whole category', (() => {
    const plain = mk('  type: "minor"\n  categories_allowed: ["Physical"]');
    return categoryAllows(plain.data.psionics.categories_allowed,
      { name: 'Ectoplasm', category: 'Physical' });
  })());

  // A percentage is a SKILL idea: a psionic power has an I.S.P. cost and no
  // percentage to raise, so a bonus here would be stored and never read.
  check('a bonus on a psionic category is a parse error',
    !mk('  type: "minor"\n  categories_allowed:\n    - { name: "Physical", bonus: 10 }').ok);
  check('and both narrowings at once is still an error',
    !mk('  type: "minor"\n  categories_allowed:\n    - { name: "Physical", only: ["Levitation"], except: ["Ectoplasm"] }').ok);

  // An ability that GRANTS psionics carries the same block and reaches the same
  // gate, so it is validated too.
  check('an ability\'s psionics block is validated as well', (() => {
    const bad = parseClassMarkdown('---\nid: t\nname: T\nsystem: rifts\nsource_book: B\ncategory: occ\n'
      + 'special_abilities:\n  - name: "Awakening"\n    description: "d"\n    psionics: { type: master, categories_allowed: [{ name: "Super", bonus: 5 }] }\n'
      + '---\n\n## Lore\n\nx\n');
    return !bad.ok;
  })());

  // The server refuses what the picker will not offer - one function, three
  // call sites, the wizard twice and the grant checker once.
  const picks = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator',
    '_lib', 'power-picks.js'), 'utf8');
  check('the server gates psionic grants through the same function',
    picks.includes('categoryAllows(cats, row)'));
  const appSrc = readFileSync(join(repoRoot, 'apps', 'character-creator', 'app.js'), 'utf8');
  check('and neither wizard picker still tests membership by hand',
    !/allowed\.includes\(\w+\.category\)/.test(appSrc));

  // ---- and no psionic caption renders a category by string coercion (F96) ----
  // The level-up picker's caption used `cats.join(', ')` where every other
  // psionic caption uses categoryLabel, so an object category - live on
  // healing-shaman and totem-warrior - printed "[object Object]". The Totem
  // Warrior states one category and it is an object, so its WHOLE caption was
  // "[object Object]". Found by F92's premise pass, not by any check.
  //
  // A source check rather than a behavioural one because this is a page script:
  // the caption is a template literal inside a map, with no seam to call.
  check('no psionic caption joins raw category entries',
    !/\bcats\.join\(/.test(appSrc), 'use cats.map(categoryLabel).join instead');

  // And the function that makes it right must actually be reached from there.
  check('the level-up psionic caption goes through categoryLabel',
    /cats\.map\(categoryLabel\)\.join\(/.test(appSrc));

  // The defect itself, pinned as the shape rather than the line: a category
  // object must never stringify into a caption. This is what a reader sees.
  check('and an object category has a label that is not [object Object]', (() => {
    const label = categoryLabel({ name: 'Super', only: ['Bio-Manipulation'] });
    return label.includes('Super') && !label.includes('[object');
  })());

  // ---- and the two keys that WIN over categories_allowed (F91) ----
  // BOOK-INGEST-AUDIT.md F91, the same hole F88 closed one key over. A schedule
  // entry's own `categories` and a starting group's both REPLACE
  // categories_allowed at pick time, and neither was ever handed to
  // validateCategories - so the branch that wins was the branch nothing
  // checked, while the IDENTICAL entry on categories_allowed errored.
  const sched = (cats) => parseClassMarkdown('---\nid: t\nname: T\nsystem: rifts\n'
    + 'source_book: B\ncategory: occ\npsionics:\n  type: "minor"\n  powers_per_level: 1\n'
    + `  powers_schedule:\n    - { level: 3, count: 1, categories: ${cats} }\n`
    + '---\n\n## Lore\n\nx\n');
  const group = (cats) => parseClassMarkdown('---\nid: t\nname: T\nsystem: rifts\n'
    + 'source_book: B\ncategory: occ\npsionics:\n  type: "minor"\n  powers_starting: 4\n'
    + `  powers_starting_groups:\n    - { count: 4, categories: ${cats} }\n`
    + '---\n\n## Lore\n\nx\n');

  check('a schedule entry category setting both only and except is refused',
    !sched('[{ name: "Physical", only: ["Levitation"], except: ["Ectoplasm"] }]').ok);
  check('a schedule entry category with no name is refused',
    !sched('[{ only: ["Levitation"] }]').ok);
  check('and a prefix list on one written as a bare string',
    !sched('[{ name: "Physical", only_prefix: "Bio-" }]').ok);
  check('a starting group category entry is refused the same way',
    !group('[{ name: "Physical", only: ["Levitation"], except: ["Ectoplasm"] }]').ok);

  // THE OTHER DIRECTION, which is what stops this becoming a rule nobody can
  // satisfy. Both forms below are live in production - 446 schedule and 41
  // starting-group category entries across 318 classes, --remote 2026-09-15,
  // zero of them offenders - so either failing here would make classes vanish
  // from every picker rather than merely erroring.
  check('while a narrowed schedule entry still parses clean',
    sched('[{ name: "Sensitive", except: ["Object Read (Psychometry)"] }]').ok);
  check('and a bare string category is still accepted on both',
    sched('["Super"]').ok && group('["Physical", "Sensitive"]').ok);

  // The message names the key. Four callers now push into one errors array and
  // a bare "categories entries need a name" would not say which one.
  check('and the message names which key was wrong',
    (sched('[{ only: ["Levitation"] }]').errors || [])
      .some((m) => m.includes('psionics.powers_schedule.categories')));

  // ---- and a bonus is refused on all THREE lists, not one (F92) ----
  // `categories_allowed` has refused a bonus since F16. F91 then added two more
  // lists that reach the same gate and neither refused one, so
  // `{ name: "Super", bonus: 10 }` parsed clean on a schedule entry while the
  // identical entry one key over errored. A bonus is not inert either: F92's
  // premise pass found `categoryLabel` renders it, so the picker printed
  // "Super (+10%)" on a power that has no percentage to raise.
  const bonusErrs = (r) => (r.errors || []).filter((m) => m.includes('sets a bonus'));

  check('a bonus on a schedule entry category is refused',
    bonusErrs(sched('[{ name: "Super", bonus: 10 }]')).length === 1);
  check('and on a starting group category',
    bonusErrs(group('[{ name: "Physical", bonus: 10 }]')).length === 1);
  check('and categories_allowed still refuses one',
    bonusErrs(parseClassMarkdown('---\nid: t\nname: T\nsystem: rifts\nsource_book: B\n'
      + 'category: occ\npsionics:\n  type: "minor"\n  categories_allowed:\n'
      + '    - { name: "Physical", bonus: 10 }\n---\n\n## Lore\n\nx\n')).length === 1);

  // THE ABILITY-GRANTED SURFACES, which F92's own table does not name. The
  // refusal sits inside the psionicBlocks fold, so a class's own psionics and
  // any an ability grants are covered by one call rather than two - and a patch
  // written against `data.psionics` alone would have left these open.
  const ability = (block) => parseClassMarkdown('---\nid: t\nname: T\nsystem: rifts\n'
    + 'source_book: B\ncategory: occ\nspecial_abilities:\n  - name: "Awakening"\n'
    + `    description: "d"\n    psionics: { type: master, ${block} }\n`
    + '---\n\n## Lore\n\nx\n');

  check('an ability-granted schedule entry refuses a bonus too',
    bonusErrs(ability('powers_schedule: [{ level: 3, count: 1, '
      + 'categories: [{ name: "Super", bonus: 10 }] }]')).length === 1);
  check('and an ability-granted starting group',
    bonusErrs(ability('powers_starting_groups: [{ count: 2, '
      + 'categories: [{ name: "Super", bonus: 10 }] }]')).length === 1);

  // THE OTHER DIRECTION. A bonus of zero is still a bonus key and still refused;
  // a category with no bonus at all must stay clean on every list.
  check('while a schedule entry with no bonus stays clean',
    sched('[{ name: "Sensitive", except: ["Object Read (Psychometry)"] }]').ok === true
      && group('["Physical"]').ok === true);

  // One rule, one message. Three lists that disagreed about the same key is what
  // F92 was filed on, so the wording must not fork.
  check('and all three lists give the SAME message',
    new Set([
      bonusErrs(sched('[{ name: "Super", bonus: 10 }]'))[0],
      bonusErrs(group('[{ name: "Super", bonus: 10 }]'))[0],
    ].map((m) => m.replace(/^.*\.Super sets/, 'X sets'))).size === 1);
}
}
