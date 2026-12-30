// scripts/class-check.mjs - the reviewer that reads a class back against the
// book it came from. Page-span resolution, field tokens, free-text fields,
// unmodelled keys and the unclosed-flow-scalar trap.
//
// It is a script rather than app code, so nothing else in the suite pins it;
// these checks are the whole guard. Split out of smoke.mjs unchanged.

import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { appDir, repoRoot, check, classScripts, section, wantSection } from '../harness.mjs';
import { bestMatchingPages, detectPageOffset, extractClassMarkdown, fieldSourceSpans,
  fieldTokens, freeTextFields, parseSourcePages, resolveBookSlug, unclosedFlowLines,
  unmodelledKeys, unmodelledSkillKeys, KNOWN_KEYS, KNOWN_SKILL_KEYS, LITERACY_PLACEHOLDER,
  grantsLiteracyPlaceholder, menOfArmsBesideOwnSdc, noteOnlyCategoryBonuses } from '../../../../scripts/class-check-lib.mjs';
import { SYSTEM_PROMPT_CACHE, buildUserPrompt } from '../../../../scripts/extraction-prompt.mjs';
import { money } from '../../../../scripts/ocr-fields-lib.mjs';
import { parseClassMarkdown, locateMessage } from '../../js/parser.js';
import { buildStubStatements } from '../../../../functions/api/character-creator/_lib/catalog.js';
import { CLASS_KEYS, PRODUCED_KEYS, SKILLS_KEYS } from '../../js/class-keys.js';

// Declared so a --section run can skip the module without reading it.
const SECTIONS = ['class-check', 'A class message says which line it is about'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

  // ---------- 1e. class-check ----------
  // The CLI validator reads a class back out of its data script. If that
  // extraction drifts from the shape the scripts actually use, the checker
  // silently checks nothing — which is worse than not having it, because a clean
  // run would then be read as a verified class.
  section('class-check');

  const sqlWrap = (md, insert = 'INSERT INTO imported_classes') =>
    `${insert} (class_id, name, system, markdown, status, created_by)\n`
    + `SELECT 'x', 'X', 'rifts', '${md.replace(/'/g, "''")}', 'published', 'data-script'\n`
    + "WHERE NOT EXISTS (SELECT 1 FROM imported_classes WHERE class_id = 'x');";

  const tinyClass = '---\nid: x\nname: X\nsystem: rifts\nsource_book: B\ncategory: occ\n---\n\n## Lore\n\nA class.\n';

  check('reads the markdown back out of a data script',
    extractClassMarkdown(sqlWrap(tinyClass)) === tinyClass);

  // Both spellings ship. Matching only the plain one skipped add-godling-class.sql
  // entirely, and the checker reported "no class found" rather than checking it.
  check('handles INSERT OR IGNORE as well as plain INSERT',
    extractClassMarkdown(sqlWrap(tinyClass, 'INSERT OR IGNORE INTO imported_classes')) === tinyClass);

  check('unescapes a doubled quote back to one',
    extractClassMarkdown(sqlWrap("---\nid: x\n---\nthe Mystic's power")).includes("the Mystic's power"));

  // A non-ASCII character reaches D1 spliced in with char(N), because the file
  // itself must stay ASCII. Reassembling it is what lets the parser see the real
  // text rather than a broken literal.
  check('reassembles a char(N) splice',
    extractClassMarkdown(
      "INSERT INTO imported_classes (class_id, name, system, markdown, status, created_by)\n"
      + "SELECT 'x', 'X', 'rifts', '---' || char(10) || 'id: x' || char(8212) || 'y', 'published', 'd';")
      === '---\nid: x—y');

  check('gear stubs alone are not mistaken for a class',
    extractClassMarkdown("INSERT OR IGNORE INTO gear (slug) VALUES ('x');") === null);

  // The stub SQL is run and the row read back, not matched as text, so a column
  // and its value cannot drift apart. The app's Confirm and --emit-script both
  // take their stubs from this function. The table has no DEFAULT, as in
  // db/schema.sql, so a category the INSERT leaves out reads back NULL.
  check('a gear stub is filed under a category', (() => {
    const db = new DatabaseSync(':memory:');
    try {
      db.exec('CREATE TABLE gear (slug TEXT UNIQUE, name TEXT, system TEXT, category TEXT, '
        + 'description TEXT, source_book TEXT)');
      const env = { DB: { prepare: (sql) => ({ bind: (...args) => ({ sql, args }) }) } };
      const { statements } = buildStubStatements(env,
        { items: ['rope-x', 'lamp-x'], skills: [], spells: [], psionics: [] },
        { system: 'rifts', sourceBook: 'B p.1' });
      for (const s of statements) db.prepare(s.sql).run(...s.args);
      const rows = db.prepare('SELECT * FROM gear').all();
      return rows.length === 2 && rows.every((r) => r.category === 'gear'
        && r.system === 'rifts' && r.source_book === 'B p.1'
        && r.description === 'STUB \u2014 created by class import, needs stats');
    } finally { db.close(); }
  })(), 'buildStubStatements writes a gear row whose category is not \'gear\'');

  check('a malformed markdown expression throws rather than returning junk', (() => {
    try {
      extractClassMarkdown('INSERT INTO imported_classes (class_id) SELECT 1;');
      return false;
    } catch { return true; }
  })());

  // The signal that a class wants something the app cannot express yet.
  check('an unmodelled top-level key is reported',
    unmodelledKeys({ id: 'x', name: 'X', elemental_affinity: {} }).join() === 'elemental_affinity');

  // ONE LIST (2026-10-10). It is js/class-keys.js, beside the rule for how a
  // race and an occupation merge each key; this tool builds its sets from it.
  check('the known keys of class-check ARE the registry, with nothing added by hand',
    JSON.stringify([...KNOWN_KEYS]) === JSON.stringify([...CLASS_KEYS, ...PRODUCED_KEYS])
    && JSON.stringify([...KNOWN_SKILL_KEYS]) === JSON.stringify(SKILLS_KEYS));
  check('the registry names no key twice',
    new Set(CLASS_KEYS).size === CLASS_KEYS.length && new Set(SKILLS_KEYS).size === SKILLS_KEYS.length);

  // ── one level down, under `skills` (BOOK-INGEST-AUDIT F87) ──
  // `unmodelledKeys` reads Object.keys(data), and `skills` is in KNOWN_KEYS, so
  // everything beneath it was accepted unseen. Sixteen live classes wrote
  // `occ_secondary_skills`, offered zero secondary skills where their book gives
  // 8 to 12, and class-check called every one of them ready.
  check('an unmodelled key UNDER skills is reported',
    unmodelledSkillKeys({ skills: { occ_skills: [], occ_secondary_skills: { count: 8 } } })
      .join() === 'occ_secondary_skills');
  check('and a class with no skills block reports nothing',
    unmodelledSkillKeys({ id: 'x' }).length === 0);
  check('nor does a skills block that is not an object',
    unmodelledSkillKeys({ skills: ['occ_skills'] }).length === 0);

  // EVERY KEY, NAMED ONE AT A TIME rather than counted: a count would still
  // pass with one swapped for a wrong name, and the comparison with the
  // registry above passes when a key is deleted from the registry itself.
  // `mos` and `skill_programs` are the two easiest to drop: neither
  // js/class-template.js nor the class-import skill's frontmatter.md shows how
  // to write them, and published classes use both. A key added to SKILLS_KEYS
  // is added here too.
  for (const k of ['occ_skills', 'occ_related_skills', 'secondary_skills',
                   'skill_programs', 'mos', 'hand_to_hand', 'program_picks']) {
    check(`skills.${k} is known`, KNOWN_SKILL_KEYS.has(k));
  }

  // The list every class sweep walks, held against the directory itself: a
  // filter that also asks how a name STARTS drops a class and says nothing.
  const listedScripts = new Set(classScripts());
  const unlisted = readdirSync(join(appDir, 'db'))
    .filter((n) => /class\.sql$/i.test(n) && !listedScripts.has(n));
  check('the class sweeps read every file in db/ ending class.sql',
    listedScripts.size > 0 && unlisted.length === 0, unlisted.join(', '));

  // Every shipped class must come back clean. If one does not, KNOWN_KEYS has
  // gone stale and every future run cries wolf.
  const unmodelledOffenders = (() => {
    const dbDir = join(appDir, 'db');
    const out = [];
    for (const f of classScripts()) {
      const md = extractClassMarkdown(readFileSync(join(dbDir, f), 'utf8'));
      if (!md) { out.push(f + ' (no class found)'); continue; }
      const keys = unmodelledKeys(parseClassMarkdown(md).data);
      if (keys.length) out.push(`${f}: ${keys.join(', ')}`);
    }
    return out;
  })();
  check('no shipped class reports an unmodelled key', unmodelledOffenders.length === 0,
    unmodelledOffenders.join(' | ') + ' — CLASS_KEYS in apps/character-creator/js/class-keys.js is out of date');

  // The parser reads inline [...] / {...} on ONE line only. A flow list wrapped
  // across lines parses the opener as a scalar and fails later with a shape
  // error that points nowhere near the cause — class-check now names the exact
  // line, and these pin what it fires on and, as importantly, what it ignores.
  {
    const md = (...lines) => '---\n' + lines.join('\n') + '\n---\n';
    check('an unclosed flow value is named by line', (() => {
      const hits = unclosedFlowLines(md('id: x', 'skills:', '  occ_skills:',
        '    - { choose: 2, from: [', '      "a", "b"', '    ] }'));
      return hits.length === 1 && hits[0].line === 5;
    })());
    check('a closed one-line flow value is clean',
      unclosedFlowLines(md('id: x', 'from: ["a", "b"]', 'b: { c: 1 }')).length === 0);
    check('a bracket inside a quoted value is not an opener',
      unclosedFlowLines(md('note: "uses [sic] brackets"')).length === 0);
    check('block-scalar prose may carry any bracket it likes',
      unclosedFlowLines(md('extraction_notes: |', '  The book prints [ ranges', '  across lines.')).length === 0);
    check('a bracket after a comment marker is not an opener',
      unclosedFlowLines(md('id: x # todo [check')).length === 0);
    check('a block sequence needs no brackets and is clean',
      unclosedFlowLines(md('from:', '  - "a"', '  - "b"')).length === 0);
  }

  // And the corpus: no shipped class trips it.
  const unclosedOffenders = (() => {
    const dbDir = join(appDir, 'db');
    const out = [];
    for (const f of classScripts()) {
      const md = extractClassMarkdown(readFileSync(join(dbDir, f), 'utf8'));
      if (!md) continue;
      const hits = unclosedFlowLines(md);
      if (hits.length) out.push(`${f}: line ${hits.map((h) => h.line).join(', ')}`);
    }
    return out;
  })();
  check('no shipped class leaves a flow value unclosed', unclosedOffenders.length === 0,
    unclosedOffenders.join(' | '));

  // ── two shapes the suites refuse, warned on at class-check time (BOOK-INGEST-AUDIT F113) ──
  // The predicates are the ones regression.mjs and catalog-data.mjs call. These
  // pin the predicates, then run the real CLI on a draft in each shape: a
  // warning that is computed and never printed would pass the first half.
  check('a fixed grant of the literacy placeholder is recognised',
    grantsLiteracyPlaceholder({ name: LITERACY_PLACEHOLDER, base: 30 }));
  check('and a choice group FROM it is not',
    !grantsLiteracyPlaceholder({ choose: 1, from: [LITERACY_PLACEHOLDER] })
    && !grantsLiteracyPlaceholder('Literacy: Other') && !grantsLiteracyPlaceholder(null));
  check('men_of_arms beside a stated sdc_base is recognised, false included',
    menOfArmsBesideOwnSdc(true, false) && menOfArmsBesideOwnSdc(true, true));
  check('and neither half alone is',
    !menOfArmsBesideOwnSdc(false, true) && !menOfArmsBesideOwnSdc(true, null)
    && !menOfArmsBesideOwnSdc(true, undefined));
  {
    const dir = mkdtempSync(join(tmpdir(), 'f113-'));
    const cli = join(repoRoot, 'scripts', 'class-check.mjs');
    const runOn = (name, body) => {
      const f = join(dir, name + '.md');
      writeFileSync(f, '---\nid: x\nname: X\nsystem: rifts\nsource_book: B\ncategory: rcc\n'
        + body + '---\n\n## Lore\n\nA class.\n');
      return spawnSync(process.execPath, [cli, f, '--no-catalog'], { encoding: 'utf8' });
    };
    try {
      const lit = runOn('lit', 'skills:\n  occ_skills:\n    - { name: "Literacy: Other", base: 30, per_level: 5 }\n');
      check('class-check WARNS on a fixed literacy placeholder, and exits 0',
        lit.status === 0 && /WARNINGS[\s\S]*grants "Literacy: Other" by name/.test(lit.stdout),
        `exit ${lit.status}: ${lit.stdout.slice(-400)}`);
      const moa = runOn('moa', 'sdc_base: "2d6"\nmen_of_arms: true\n');
      check('class-check WARNS on men_of_arms beside sdc_base, and exits 0',
        moa.status === 0 && /WARNINGS[\s\S]*men_of_arms sits beside a stated sdc_base/.test(moa.stdout),
        `exit ${moa.status}: ${moa.stdout.slice(-400)}`);
      const clean = runOn('clean', 'men_of_arms: true\nskills:\n  occ_skills:\n'
        + '    - { choose: 1, from: ["Literacy: Other"], bonus: 10 }\n');
      check('and says neither on a class in the accepted shapes',
        clean.status === 0 && !/placeholder row|men_of_arms sits/.test(clean.stdout),
        clean.stdout.slice(-400));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  // ── a category bonus written only in its note (BOOK-INGEST-AUDIT F136) ──
  // categoryBonus reads `bonus` and nothing else, so "+10%" in a `note` shows in
  // the picker and adds nothing. The predicate first, then the real CLI: the
  // draft warns, the same draft with a same-name sibling carrying the bonus does
  // not (Nate's ruling, 2026-10-12), and the exit code is the same both ways.
  {
    const only = (cats, group = 'occ_related_skills') =>
      noteOnlyCategoryBonuses({ skills: { [group]: { categories: cats } } });
    check('a signed percentage in a note with no bonus beside it is found',
      only([{ name: 'Technical', note: '+10%' }]).length === 1
      && only([{ name: 'Technical', note: '+10%' }])[0].category === 'Technical'
      && only([{ name: 'Rogue', note: 'Prowl only; -5%' }]).length === 1);
    check('in all three lists that carry categories',
      ['occ_related_skills', 'secondary_skills', 'skill_programs']
        .every((g) => only([{ name: 'Technical', note: '+10%' }], g)[0]?.group === g));
    check('an entry that states its bonus is not, nor a note with no signed percentage',
      only([{ name: 'Technical', note: '+10%', bonus: 10 }]).length === 0
      && only([{ name: 'Technical', note: 'any' }, 'Domestic', { name: 'Science' }]).length === 0
      && only([{ name: 'Medical', note: 'Paramedic only, 10% of the time' }]).length === 0);
    check('a same-name sibling carrying a bonus silences it, whichever comes first',
      only([{ name: 'Technical', note: '+10%' }, { name: 'technical', only: ['Art'], bonus: 10 }]).length === 0
      && only([{ name: 'Technical', only: ['Art'], bonus: 10 }, { name: 'Technical', note: '+10%' }]).length === 0);
    check('and a sibling of another name, or in another list, does not',
      only([{ name: 'Technical', note: '+10%' }, { name: 'Science', bonus: 10 }]).length === 1
      && noteOnlyCategoryBonuses({ skills: {
        occ_related_skills: { categories: [{ name: 'Technical', note: '+10%' }] },
        secondary_skills: { categories: [{ name: 'Technical', bonus: 10 }] } } }).length === 1);
    check('a class with no skills block has none', noteOnlyCategoryBonuses({ id: 'x' }).length === 0
      && noteOnlyCategoryBonuses(null).length === 0);

    const dir = mkdtempSync(join(tmpdir(), 'f136-'));
    const cli = join(repoRoot, 'scripts', 'class-check.mjs');
    const runOn = (name, cats) => {
      const f = join(dir, name + '.md');
      writeFileSync(f, '---\nid: x\nname: X\nsystem: rifts\nsource_book: B\ncategory: occ\n'
        + 'skills:\n  occ_related_skills:\n    count: 4\n    categories:\n'
        + cats.map((c) => `      - ${c}\n`).join('')
        + '---\n\n## Lore\n\nA class.\n');
      return spawnSync(process.execPath, [cli, f, '--no-catalog'], { encoding: 'utf8' });
    };
    const said = /WARNINGS[\s\S]*skills\.occ_related_skills\.categories "Technical" carries "\+10%" in its note and states no bonus/;
    try {
      const bare = runOn('bare', ['{ name: "Technical", note: "+10%" }']);
      check('class-check WARNS on a category whose bonus is only in its note',
        said.test(bare.stdout), `exit ${bare.status}: ${bare.stdout.slice(-600)}`);
      check('and names the line the entry is on',
        /states no bonus[^\n]*\(line 11\)/.test(bare.stdout), bare.stdout.slice(-600));
      const sibling = runOn('sibling', ['{ name: "Technical", note: "+10%" }',
        '{ name: "Technical", only: ["Art"], bonus: 10 }']);
      check('and is silent when a same-name sibling in the list carries the bonus',
        !/states no bonus/.test(sibling.stdout), sibling.stdout.slice(-600));
      check('and the exit code is 0 both ways: a warning, never a gate',
        bare.status === 0 && sibling.status === 0, `${bare.status} / ${sibling.status}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  // The --field-sources mode: trace a free-text field (starting_money, the
  // equipment prose — the fields nothing else pins) back to the OCR-cache lines
  // it was drawn from. The rule that earns it its place is the page boundary:
  // both shipped starting_money errors were paragraphs that continued past a
  // page break the reading stopped at (PR #280), so a span ending near the
  // bottom of a page must carry the first lines of the page after it.
  {
    const psp = parseSourcePages('Rifts Ultimate Edition p.100-104');
    check('a source_book page range is read out of the title',
      psp !== null && psp.first === 100 && psp.last === 104);
    const one = parseSourcePages('Palladium Fantasy RPG Main Book p.312');
    check('a single page is a one-page range', one !== null && one.first === 312 && one.last === 312);
    // "Uprising" has a p in it; a word-internal p must not read as a page marker.
    check('a title with no page marker is null', parseSourcePages('Rifts World Book 10: Juicer Uprising') === null);

    const books = [{ slug: 'rue', sourcePdf: 'Rifts - Ultimate Edition.pdf' }, { slug: 'pf', sourcePdf: null }, { slug: 'bom', sourcePdf: null }];
    check('a slug resolves as an initialism of the title',
      resolveBookSlug('Rifts Ultimate Edition p.100-104', books) === 'rue'
      && resolveBookSlug('Palladium Fantasy RPG Main Book p.288-289', books) === 'pf'
      && resolveBookSlug('Rifts Book of Magic p.66-70', books) === 'bom');
    check('the manifest PDF name resolves when the initialism does not',
      resolveBookSlug('Ultimate Edition p.1', [{ slug: 'x1', sourcePdf: 'Rifts - Ultimate Edition.pdf' }]) === 'x1');
    check('an ambiguous title is refused, not guessed',
      resolveBookSlug('Rifts Ultimate Edition p.1', [{ slug: 'ru', sourcePdf: null }, { slug: 'ue', sourcePdf: null }]) === null);
    check('a title matching nothing is null', resolveBookSlug('Some Other Book p.5', books) === null);

    // The live near-miss: "Rifts" + "Book" routed fifteen Juicer Uprising
    // classes to the Book of Magic cache, caught only because that cache
    // happened to hold six pages. Words on most of this publisher's covers
    // carry no identity; the overlap route needs one that names the book.
    check('shared generic words do not resolve a book',
      resolveBookSlug('Rifts World Book 10: Juicer Uprising p.41-45',
        [{ slug: 'bom', sourcePdf: '526065744-Rifts-Book-of-Magic.pdf' }, ...books]) === null);
    check('a distinctive shared word still resolves',
      resolveBookSlug('Rifts World Book 10: Juicer Uprising p.41-45',
        [{ slug: 'zz', sourcePdf: 'Rifts - World Book 10 - Juicer Uprising.pdf' }]) === 'zz');
    check('a bare volume number is not a distinctive word',
      resolveBookSlug('Rifts World Book 10: Juicer Uprising p.41',
        [{ slug: 'q1', sourcePdf: 'Rifts World Book 10 New West.pdf' }]) === null);

    // The pf cache is the live case: printed "307" heads the file p309.txt.
    const off = detectPageOffset([
      { page: 309, lines: ['307', '', 'prose'] },
      { page: 310, lines: ['more prose', '', '308'] },
      { page: 311, lines: ['no number on this page at all'] },
    ]);
    check('the printed-page offset is read off the pages themselves',
      off !== null && off.offset === 2 && off.votes === 2 && off.sampled === 2);
    check('a book whose pages show no numbers detects nothing', detectPageOffset([{ page: 5, lines: ['prose only'] }]) === null);

    const fields = freeTextFields({
      starting_money: '2d4x1000',
      equipment_starting: [
        { item_id: 'wooden-arrows', qty: '2d6' },
        { choose: 1, label: 'energy pistol', from: ['ng-33-northern-gun-laser-pistol'] },
      ],
    });
    check('the free-text fields are starting_money and the equipment prose',
      fields.length === 2 && fields[0].field === 'starting_money' && fields[0].value === '2d4x1000'
      && fields[1].value.includes('wooden arrows') && fields[1].value.includes('northern gun laser pistol')
      && fields[1].value.includes('energy pistol'));
    check('a qty is not a search token — a bare number matched prose three paragraphs away',
      !freeTextFields({ equipment_starting: [{ item_id: 'rope', qty: 12 }] })[0].value.includes('12'));
    check('a class with neither field traces nothing', freeTextFields({ id: 'x' }).length === 0);

    const money = fieldTokens('starting_money', '2d4x1000');
    const boundaryPage = {
      page: 41,
      lines: [
        'lore prose that mentions no figures at all', '',
        'Money: 2D4x1,000 in credits', 'to start.', '',
        'filler', 'filler', 'filler',
      ],
    };
    const spans = fieldSourceSpans(money, [boundaryPage], { near: 6, lookup: (n) => (n === 42 ? ['', 'and 1D4x1000 in Black Market items.', 'Cybernetics: none.'] : null) });
    check('the value is found through the OCR comma and grown to its paragraph',
      spans.length === 1 && spans[0].page === 41 && spans[0].start === 3 && spans[0].end === 4
      && spans[0].lines[1] === 'to start.');
    check('a span ending near the page bottom carries the first lines of the next page',
      spans[0].continuation?.page === 42 && spans[0].continuation.lines[0] === 'and 1D4x1000 in Black Market items.');
    check('the next page missing from the cache is still named',
      fieldSourceSpans(money, [boundaryPage], { near: 6, lookup: () => null })[0].continuation?.lines === null);

    const midPage = { page: 50, lines: ['Money: 2d4x1000 credits', ...Array(20).fill('later prose, no figures')] };
    check('a span ending mid-page carries no continuation',
      fieldSourceSpans(money, [midPage], { near: 6, lookup: () => ['x'] })[0].continuation === undefined);

    check('the Money: heading alone is a source line even when OCR ate the figure',
      fieldSourceSpans(fieldTokens('starting_money', '3000'), [midPage], {}).length === 1);
    check('a figure only matches whole — 100 is not the 100 in 1000',
      fieldSourceSpans(fieldTokens('equipment_starting', 'ammo 100'), [{ page: 1, lines: ['costs 1000 credits', 'x', 'x', 'x', 'x', 'x', 'x', 'x'] }], {}).length === 0);

    check('the whole-book hint ranks pages for a wrong offset',
      bestMatchingPages(money, [midPage, boundaryPage, { page: 60, lines: ['nothing'] }]).map((h) => h.page).join() === '41,50');
  }

  // ---------- A message says which line it is about ----------
  // A parser error names what is wrong by path and never said where that is.
  // The line is read back off the path (js/parser.js, locateMessage). One
  // class, broken in seven places on known lines, so a wrong answer is a
  // wrong number and not a judgement.
  section('A class message says which line it is about');
  {
    const src = [
      '---',                                              // 1
      'id: bad-probe',                                    // 2
      'name: Bad Probe',                                  // 3
      'system: rifts',                                    // 4
      'source_book: "Probe"',                             // 5
      'category: occ',                                    // 6
      'hit_points_base: "P.E. + 1D6 per level"',          // 7
      'sdc_base: "3D6"',                                  // 8
      'attribute_maximums: { PB: zero }',                 // 9
      'skills:',                                          // 10
      '  occ_skills:',                                    // 11
      '    - { name: "Boxing" }',                         // 12
      '    - { choose: 2, from: ["A"] }',                 // 13
      '  # a comment inside the block does not end it',   // 14
      '  occ_related_skills:',                            // 15
      '    count: lots',                                  // 16
      'bonuses:',                                         // 17
      '  saves: { magic: "x" }',                          // 18
      '  at_level:',                                      // 19
      '    - { level: 3, combat: { strike: "soon" } }',   // 20
      'variants:',                                        // 21
      '  - id: child',                                    // 22
      '    name: Child',                                  // 23
      '  - id: adult',                                    // 24
      '    name: Adult',                                  // 25
      '    skill_overrides: { Nope: 5 }',                 // 26
      '---', '', '## Lore', '', 'x', ''].join('\n');
    const res = parseClassMarkdown(src);
    const lineFor = (re) => {
      for (const kind of ['errors', 'warnings']) {
        const i = res[kind].findIndex((m) => re.test(m));
        if (i >= 0) return res.lines[kind][i];
      }
      return 'no such message';
    };
    check('the probe is refused, and every message has a slot beside it',
      res.ok === false && res.lines.errors.length === res.errors.length
      && res.lines.warnings.length === res.warnings.length, res.errors.join(' | '));
    const want = [
      [/^attribute_maximums\.PB /, 9, 'a top-level key written inline'],
      [/^skills\.occ_skills choice-group /, 11, 'a nested key'],
      [/^skills\.occ_skills "Boxing" /, 12, 'an entry named where the path ends, on its own line'],
      [/^skills\.occ_related_skills\.count /, 16, 'a key two levels down, past a comment'],
      [/^bonuses\.saves\.magic /, 18, 'a key inside an inline map, on the map\'s line'],
      [/^bonuses\.at_level\[3\]/, 19, 'a list step, on its list'],
      [/^variant "adult"/, 24, 'a variant, on its own id and not the first one\'s'],
    ];
    for (const [re, line, what] of want) {
      check(`${what} is line ${line}`, lineFor(re) === line, `${re} -> ${lineFor(re)}`);
    }

    check('a message that names no key has no line, and says null rather than guessing',
      locateMessage('Missing required field: name', src) === null
      && locateMessage('No ## Lore section in body', src) === null
      && locateMessage('magic.spells_starting must be a number', src) === null);
    check('and a path that runs out part-way stops at the last key that exists',
      JSON.stringify(locateMessage('skills.secondary_skills.count must be a number', src))
        === JSON.stringify({ key: 'skills', line: 10 }));
    // "Boxing" is on line 12, under occ_skills. A message about a list this
    // class does not have must not borrow that line.
    check('a quoted name is only looked for under the key the path reached',
      locateMessage('skills.secondary_skills "Boxing" has no numeric base', src)?.line === 10);
    check('text with no frontmatter has no lines to point at',
      locateMessage('skills.occ_skills is wrong', '# just markdown') === null);

    // EVERY message a shipped class produces, not a sample. A message that
    // opens with one of the class's own top-level keys must resolve.
    let messages = 0;
    const lost = [];
    for (const f of readdirSync(join(appDir, 'db')).filter((n) => n.endsWith('.sql'))) {
      let md = null;
      try { md = extractClassMarkdown(readFileSync(join(appDir, 'db', f), 'utf8')); } catch { md = null; }
      if (!md) continue;
      const r = parseClassMarkdown(md);
      if (!r?.data) continue;
      for (const kind of ['errors', 'warnings']) {
        r[kind].forEach((m, i) => {
          const head = m.match(/^[a-z_][a-z0-9_]*/)?.[0];
          if (!head || !(head in r.data)) return;
          messages++;
          if (!r.lines[kind][i]) lost.push(`${f}: ${m.slice(0, 60)}`);
        });
      }
    }
    check('the shipped classes still produce messages to place', messages > 20, String(messages));
    check('and every one that opens with a key of its class is placed', lost.length === 0, lost.slice(0, 5).join('; '));

    // class-check prints it, for the parser's messages and its own.
    const dir = mkdtempSync(join(tmpdir(), 'lines-'));
    try {
      const f = join(dir, 'bad-probe.md');
      writeFileSync(f, src);
      const out = spawnSync(process.execPath, [join(repoRoot, 'scripts', 'class-check.mjs'), f, '--no-catalog'],
        { encoding: 'utf8' });
      const text = `${out.stdout || ''}${out.stderr || ''}`;
      check('class-check prints the line beside a parser error',
        /- skills\.occ_related_skills\.count must be a number {2}\(line 16\)/.test(text), text.slice(0, 400));
      check('and beside a warning of its own',
        /- source_book "Probe" matches no title[^\n]*\(line 5\)/.test(text));
      check('and leaves a message with no line as it was',
        /- \d+ field\(s\) a racial class would discard[^\n]*(?<!\(line \d+\))\n/.test(text));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
}
