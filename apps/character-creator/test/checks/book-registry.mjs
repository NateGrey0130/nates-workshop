// The book registry: titles, spellings, slugs, printed-page offsets, and the
// source-coverage summary built on them.
//
// Against a FIXTURE, deliberately - a test that read the live vocabulary would
// pass on a machine whose database happens to be missing the rows it is about.
// That reasoning belongs to these checks and moved with them.
//
// Split out of smoke.mjs unchanged.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot, check, section, wantSection } from '../harness.mjs';
import { bookSpellings, bookTitles, cacheCoverage, loadBookRegistry, loadNotBooks, ocrCacheDir } from '../../../../scripts/books-lib.mjs';
import { detectPageOffset, detectPageOffsetRegions, isNotABook, normalizeBookTitle,
  offsetForPrintedPage, registryBookSlug, resolveBookSlug } from '../../../../scripts/class-check-lib.mjs';
import { parseRowsLine } from '../../../../scripts/book-rows-lib.mjs';
import { bookLookup, citedBookSlug } from '../../js/book-title.js';
import { BOOKS, NOT_BOOKS } from '../../js/book-registry.js';
import { stale as registryModuleStale } from '../../../../scripts/book-registry-module.mjs';
import { buildUserPrompt } from '../../../../scripts/extraction-prompt.mjs';
import { bucketFor, summarise, summariseValues, valuePresent, valueSpellings } from '../../../../scripts/source-coverage-lib.mjs';
import { projectDirName } from '../../../../scripts/book-worktree.mjs';
import { coreName, orderPrs, staleness, traceNames } from '../../../../scripts/merge-check-lib.mjs';

// Declared so a --section run can skip the module without reading it.
const SECTIONS = ['Book registry', 'Merge check'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

  // ---------- 1e-bis. The book registry ----------
  // `source_book` is free text, and three separate mechanisms parse it:
  // resolveBookSlug (a row -> its cached pages), drift-check's citation check,
  // and the extraction prompt that writes the field. They used to disagree.
  // The Palladium Fantasy main book was spelled FIVE ways in production, and the
  // 312 gear rows saying `Palladium RPG Main Book` resolved to nothing at all -
  // every word of that title is generic, so the word-overlap route is disabled by
  // design and the initialism route needs a `pf` the title never spells.
  //
  // Against a FIXTURE, deliberately. A test that read the live vocabulary would
  // pass on a machine whose database happens to be missing the rows it is about.
  section('Book registry');

  {
    const fixture = {
      pf: {
        title: 'Palladium Fantasy RPG Main Book',
        aliases: ['Palladium RPG Main Book', 'palladium-fantasy-core'],
      },
      rue: { title: 'Rifts Ultimate Edition', aliases: [] },
      triax: { title: 'Rifts World Book 5: Triax and the NGR', aliases: [] },
    };

    check('a page range, case and punctuation all fall out of a title',
      normalizeBookTitle('Palladium-Fantasy_Core p.96-97') === 'palladium fantasy core'
      && normalizeBookTitle('  Rifts Ultimate Edition  ') === 'rifts ultimate edition');

    check('every trailing page range falls out of a title, not only the first',
      normalizeBookTitle('Palladium Fantasy Core p.72-73, 123-124') === 'palladium fantasy core'
      && normalizeBookTitle('Palladium Fantasy Core p.149, 152') === 'palladium fantasy core'
      && normalizeBookTitle('Palladium Fantasy Core p.9; 12-14 & 20') === 'palladium fantasy core');
    check('a repeated p. marker, "and", a slash, pp. and a long dash fall out too',
      ['p.77, p.84', 'p.94 and 99', 'p.196 and p.200', 'p.149/152', 'pp.72-74, 78', 'p.72–73, 123–124']
        .every((c) => normalizeBookTitle(`Palladium Fantasy Core ${c}`) === 'palladium fantasy core'));
    check('the canonical title names its book',
      registryBookSlug('Palladium Fantasy RPG Main Book p.288-289', fixture) === 'pf');
    check('and so does every alias',
      registryBookSlug('Palladium RPG Main Book p.273', fixture) === 'pf'
      && registryBookSlug('palladium-fantasy-core p.96-97', fixture) === 'pf');
    check('a book the registry has never heard of is null, not a guess',
      registryBookSlug('Rifts World Book 04: Africa p.12', fixture) === null);

    // A row may cite two books on purpose (the Dead Boy suits: the book that
    // prints the item, then the book that prints its Black Market price).
    // registryBookSlug stays strict about that; citedBookSlug files the row
    // under the first book named.
    const twoBooks = 'Rifts Ultimate Edition p.261-265; Rifts World Book 5: Triax and the NGR p.178';
    check('a citation naming two books is no single book to the strict lookup',
      registryBookSlug(twoBooks, fixture) === null);
    check('and is filed under the first book it names',
      citedBookSlug(twoBooks, fixture) === 'rue'
      && citedBookSlug('Rifts World Book 04: Africa p.12; Rifts Ultimate Edition p.9', fixture) === 'rue');
    check('a semicolon between page ranges is still one book, and an unknown book is still null',
      citedBookSlug('Palladium RPG Main Book p.9; 12-14 & 20', fixture) === 'pf'
      && citedBookSlug('Rifts World Book 04: Africa p.12', fixture) === null
      && citedBookSlug('Rifts World Book 04: Africa p.12; 14', fixture) === null
      && citedBookSlug(null, fixture) === null);

    // The Codex route resolves thousands of rows a request, so it asks
    // bookLookup, which normalises the registry once. It must answer as
    // citedBookSlug does, with blank and not-a-book both null: held over the
    // fixture's hard cases and then over every spelling the real registry has.
    {
      const notBooks = ['Estimate - no published price found'];
      const of = bookLookup(fixture, notBooks);
      const hard = [twoBooks, 'Palladium RPG Main Book p.9; 12-14 & 20', 'palladium-fantasy-core p.96-97',
        'Rifts World Book 04: Africa p.12', 'Rifts World Book 04: Africa p.12; Rifts Ultimate Edition p.9'];
      check('the fast lookup answers a citation exactly as citedBookSlug does',
        hard.every((s) => of(s) === citedBookSlug(s, fixture)) && of(twoBooks) === 'rue',
        hard.filter((s) => of(s) !== citedBookSlug(s, fixture)).join(' | '));
      check('and a blank citation or a marker that is not a book is no book',
        of(null) === null && of('') === null && of('   ') === null
          && of('Estimate - no published price found') === null);
      const clash = bookLookup({ a: { title: 'Same Name', aliases: [] }, b: { title: 'Other', aliases: ['same name'] } });
      check('and a spelling two books claim is refused by both lookups, not given to either',
        clash('Same Name p.4') === null
          && registryBookSlug('Same Name p.4', { a: { title: 'Same Name', aliases: [] }, b: { title: 'Other', aliases: ['same name'] } }) === null
          && clash('Other p.4') === 'b');

      const real = loadBookRegistry();
      const realOf = bookLookup(real, loadNotBooks());
      const spellings = Object.values(real).flatMap((b) => [b.title, ...(b.aliases || [])]);
      const differ = spellings.filter((s) => realOf(`${s} p.12`) !== citedBookSlug(`${s} p.12`, real) || !realOf(`${s} p.12`));
      check('every spelling in scripts/books.json resolves, the same through both',
        spellings.length > 80 && differ.length === 0, differ.join(' | '));

      // The route cannot read scripts/books.json (Pages bundles nothing from
      // scripts/), so it imports a generated copy. A book added to the registry
      // and not to the copy would have no shelf in the Codex.
      const why = registryModuleStale();
      check('js/book-registry.js is a fresh build of scripts/books.json (run node scripts/book-registry-module.mjs after changing the registry)',
        why === null, why || '');
      check('and it carries every book and every marker, and nothing of where the PDFs are',
        JSON.stringify(Object.keys(BOOKS)) === JSON.stringify(Object.keys(real))
          && JSON.stringify(NOT_BOOKS) === JSON.stringify(loadNotBooks())
          && Object.values(BOOKS).every((b) => JSON.stringify(Object.keys(b)) === '["title","aliases"]'));
    }

    // The registry answers WHICH BOOK. Whether that book is readable here is a
    // separate question, and conflating them is how a Triax citation would get
    // traced against whichever cache looked closest.
    const cached = [{ slug: 'pf', sourcePdf: null }, { slug: 'rue', sourcePdf: null }];
    check('an alias reaches the cache no heuristic could reach',
      resolveBookSlug('Palladium RPG Main Book p.273', cached, fixture) === 'pf'
      && resolveBookSlug('Palladium RPG Main Book p.273', cached) === null);
    check('a citation with several page ranges still names its book exactly, so no word overlap can tie',
      resolveBookSlug('Rifts Ultimate Edition p.72-73, 123-124', cached, fixture) === 'rue'
      && resolveBookSlug('Rifts Ultimate Edition p.149, 152', cached, fixture) === 'rue');
    check('a known book with no cache is null, not the nearest cache',
      resolveBookSlug('Rifts World Book 5: Triax and the NGR p.20', cached, fixture) === null);
    check('without a registry the two heuristic routes are unchanged',
      resolveBookSlug('Rifts Ultimate Edition p.100-104', cached) === 'rue');

    // The shipped file, not the fixture: two books claiming one spelling would
    // make registryBookSlug refuse both, silently.
    const registry = loadBookRegistry();
    const seen = new Map();
    const clashes = [];
    for (const slug of Object.keys(registry)) {
      for (const s of bookSpellings(registry, slug)) {
        const k = normalizeBookTitle(s);
        if (seen.has(k) && seen.get(k) !== slug) clashes.push(`${s} (${seen.get(k)} / ${slug})`);
        seen.set(k, slug);
      }
    }
    check('no two books in scripts/books.json claim the same spelling',
      clashes.length === 0, clashes.join(', '));

    // SORTED BY SLUG, so two book sessions registering a book in parallel
    // insert at different points instead of both appending at the end of the
    // object, where their entries touch the same lines and conflict. Read from
    // the live file: the order is the file's text, and loadBookRegistry keeps
    // it because JSON.parse preserves string-key order. Nothing looks a book up
    // by position (registryBookSlug refuses an ambiguous match), so this is a
    // convention for merges and not for correctness.
    const slugs = Object.keys(registry);
    const outOfOrder = slugs.filter((s, i) => i > 0 && slugs[i - 1] > s);
    check('scripts/books.json lists its books sorted by slug',
      outOfOrder.length === 0, `out of place: ${outOfOrder.join(', ')}`);

    // A BOOK'S STATUS IS ITS SURVEY'S `**Status:**` LINE, and only that line
    // (docs/surveys/README.md, since 2026-09-24). It used to be a column in
    // BOOK-INGEST-QUEUE.md, where two book sessions in parallel edited
    // neighbouring rows and conflicted, and where mystic-russia read
    // `surveyed` for eight days after its survey said fully imported.
    // Three halves: every survey states one status in the vocabulary, every
    // registered book has a survey (bar the two that are not books to import),
    // and neither queue table has grown the column back.
    {
      const STATUSES = ['cached', 'surveyed', 'importing', 'imported', 'excluded', 'backfilled'];
      // Registered for citations only; there is nothing to survey.
      const NO_SURVEY = {
        'rifts-core': 'the original core book, superseded by rue and not to be cached',
        'rifts-skill-list': 'a compiled skill list, not a Palladium book',
      };
      const surveyDir = join(repoRoot, 'apps', 'character-creator', 'docs', 'surveys');
      const surveys = readdirSync(surveyDir).filter((f) => f.endsWith('.md') && f !== 'README.md')
        .map((f) => f.replace(/\.md$/, ''));
      // null when the text states exactly one status in the vocabulary, else why
      // not. One function, so the template below is held to the surveys' rule.
      const statusProblem = (text) => {
        const lines = [...text.matchAll(/^\*\*Status:\*\* `([a-z-]+)`/gm)];
        if (lines.length !== 1) return `${lines.length} status lines`;
        return STATUSES.includes(lines[0][1]) ? null : `"${lines[0][1]}" is not a status`;
      };
      const bad = [];
      for (const slug of surveys) {
        const why = statusProblem(readFileSync(join(surveyDir, `${slug}.md`), 'utf8'));
        if (why) bad.push(`${slug}: ${why}`);
      }
      check('every survey states exactly one status, in the README\'s vocabulary',
        surveys.length > 0 && bad.length === 0, bad.join('; '));
      const unregistered = surveys.filter((s) => !registry[s]);
      check('every survey is named for a registered book',
        unregistered.length === 0, unregistered.join(', '));
      const unsurveyed = Object.keys(registry).filter((s) => !surveys.includes(s) && !NO_SURVEY[s]);
      check('every registered book has a survey, so it has a status',
        unsurveyed.length === 0, `${unsurveyed.join(', ')} - write docs/surveys/<slug>.md with a **Status:** \`cached\` line`);

      // A survey starts as a copy of the book-survey template, so the template
      // carries both pinned lines, and the step that registers a book asks for
      // the survey file the check above demands. regression.mjs reads the rows
      // line through the same parseRowsLine.
      const skillDir = join(repoRoot, '.claude', 'skills', 'book-survey');
      const template = readFileSync(join(skillDir, 'reference', 'SURVEY.md'), 'utf8');
      const templateWhy = statusProblem(template);
      check('the survey template states exactly one status, by the rule the surveys are held to',
        templateWhy === null, templateWhy || '');
      check('the survey template has a rows line that regression can parse',
        parseRowsLine(template) !== null, 'no **Rows citing this book:** line, or one parseRowsLine refuses');
      const registering = readFileSync(join(skillDir, 'SKILL.md'), 'utf8').split(/\r?\n\s*\r?\n/)
        .filter((p) => /add\s+the\s+book\s+to\s+`scripts\/books\.json`/i.test(p));
      check('the book-survey step that registers a book also names its survey file',
        registering.length > 0 && registering.every((p) => p.includes('docs/surveys/')),
        registering.length ? 'that paragraph does not name docs/surveys/' : 'no paragraph says to add the book to `scripts/books.json`');

      const queue = readFileSync(join(repoRoot, 'BOOK-INGEST-QUEUE.md'), 'utf8');
      check('BOOK-INGEST-QUEUE.md tables carry no status column',
        !/^\|[^\n]*\|\s*status\s*\|\s*$/im.test(queue),
        'the status lives in each survey; see docs/surveys/README.md');
    }

    // book-worktree.mjs links a book worktree's memory by computing the
    // directory Claude Code keeps for it. Pinned against the names the
    // directories already carry on this machine (2026-09-24), because a wrong
    // name links memory into a directory no session ever opens, and nothing
    // would say so.
    check('book-worktree names a working directory\'s project directory the way Claude Code does',
      projectDirName('C:\\Users\\natha\\Projects\\nates-apps') === 'C--Users-natha-Projects-nates-apps'
        && projectDirName('C:\\Users\\natha\\Projects\\nates-apps\\.claude\\worktrees\\elastic-boyd-06e35b')
          === 'C--Users-natha-Projects-nates-apps--claude-worktrees-elastic-boyd-06e35b',
      projectDirName('C:\\Users\\natha\\Projects\\nates-apps') + ' / '
        + projectDirName('C:\\Users\\natha\\Projects\\nates-apps\\.claude\\worktrees\\elastic-boyd-06e35b'));

    // THE TWO BOOK AGENTS AND THE SPLITS. Both convert a folio to a cache page
    // from what their own file says, so a count or a closed list of the books
    // that change offset goes false with the next one registered, and tells an
    // agent sent to that book that it has a single offset. The slugs are read
    // from the registry. Whitespace is collapsed first: these files wrap.
    {
      const split = Object.keys(registry).filter((s) => registry[s].page_offset_exceptions?.length);
      const zeroSplit = split.filter((s) => registry[s].page_offset === 0);
      check('the registry still holds a split book, and one whose page_offset is 0, for the agent checks to be about',
        split.length > 0 && zeroSplit.length > 0, `split: ${split.join(', ')}; of those at 0: ${zeroSplit.join(', ')}`);
      const COUNT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
      const countOf = (w) => (/^\d+$/.test(w) ? Number(w) : COUNT_WORDS.indexOf(w.toLowerCase()));
      for (const agent of ['book-extract-worker', 'book-reconcile']) {
        const paragraphs = readFileSync(join(repoRoot, '.claude', 'agents', `${agent}.md`), 'utf8')
          .split(/\r?\n\s*\r?\n/).map((p) => p.replace(/\s+/g, ' '));
        const wrongCounts = paragraphs
          .flatMap((p) => [...p.matchAll(new RegExp(`\\b(\\d+|${COUNT_WORDS.join('|')}) books? changes? offset`, 'gi'))])
          .filter((m) => countOf(m[1]) !== split.length).map((m) => m[0]);
        check(`${agent}.md states no wrong count of the books that change offset`,
          wrongCounts.length === 0, `"${wrongCounts.join('", "')}", and scripts/books.json has ${split.length}`);

        const closedLists = paragraphs.filter((p) => p.includes('page_offset_exceptions'))
          .map((p) => ({ p, named: split.filter((s) => p.includes(`\`${s}\``)) }))
          .filter(({ p, named }) => named.length > 0 && named.length < split.length
            && !/\b(examples?|such as|e\.g\.)/i.test(p));
        check(`${agent}.md names every book with page_offset_exceptions, or marks the ones it names as examples`,
          closedLists.length === 0, closedLists.map(({ named }) => `names only ${named.join(', ')} of ${split.join(', ')}`).join('; '));

        const zeroSentences = paragraphs.flatMap((p) => p.split(/(?<=[.!?]\**) /))
          .filter((s) => /\bzero offset\b/i.test(s));
        const unqualified = zeroSentences.filter((s) => !s.includes('page_offset_exceptions'));
        check(`${agent}.md says a zero offset is final only for a book with no page_offset_exceptions`,
          zeroSentences.length > 0 && (zeroSplit.length === 0 || unqualified.length === 0),
          zeroSentences.length ? `false for ${zeroSplit.join(', ')}: ${unqualified.join(' | ')}` : 'no sentence about a zero offset was found');
      }
    }

    // THE PROMPTS ARE PASTED AND RUN AS WRITTEN. class-check takes exactly one
    // class file and exits 1 without it, so a prompt's command has to carry one
    // or a <placeholder> for one. And the registry records a PDF folder PER
    // BOOK: while those differ, a prompt that gives one folder as all of them
    // sends a session to the wrong place for the rest.
    {
      const promptDir = join(repoRoot, 'docs', 'prompts');
      const prompts = readdirSync(promptDir).filter((f) => f.endsWith('.md'))
        .map((f) => ({ f, text: readFileSync(join(promptDir, f), 'utf8') }));
      // From the script's name to the end of its code span, or of its line.
      const commands = prompts.flatMap(({ f, text }) => text.split(/\r?\n/).flatMap((line, i) =>
        [...line.matchAll(/node scripts\/class-check\.mjs([^`]*)/g)]
          .filter((m) => m[1].includes('--field-sources'))
          .map((m) => ({ at: `${f}:${i + 1}`, args: m[1].replace(/--(?:book|offset)\s+(?:<[^>]*>|\S+)/g, '') }))));
      const fileless = commands.filter(({ args }) => !/<[^>]+>|[^\s<>]+\.(?:md|sql)(?=\s|$)/.test(args));
      check('every class-check --field-sources command in docs/prompts/ names the class file it needs',
        commands.length > 0 && fileless.length === 0,
        commands.length ? `no file argument: ${fileless.map((c) => c.at).join(', ')}` : 'no such command was found');

      const pdfDirs = new Set(Object.values(registry).map((b) => b.source_pdf_dir).filter(Boolean));
      const oneFolder = prompts.filter(({ text }) =>
        /\b(?:every|all)(?: the)? books?['’]s?\s+`?source_pdf_dir/i.test(text.replace(/\s*\r?\n(?:>\s?)*\s*/g, ' ')));
      check('no prompt gives one folder as every book\'s source_pdf_dir while the registry records several',
        pdfDirs.size <= 1 || oneFolder.length === 0,
        `${oneFolder.map((p) => p.f).join(', ')}; scripts/books.json records ${pdfDirs.size} folders`);
    }

    // A NOTE MAY NOT MAKE A STANDING CLAIM ABOUT LIVE DATA. Six notes ended
    // "Nothing in production cites this book yet" and FOUR of the six were false
    // when measured on 2026-09-09 - underseas by 87 gear rows, 74 spells, 50
    // vessels, 15 skills and 30 classes. Each stopped being true the day its
    // book was imported, and nothing updates a registry note. The sentence sits
    // three lines from the page_offset a book session reads, so a reader meets a
    // false claim while looking up a true one. `BOOK-INGEST-AUDIT.md` F45.
    //
    // A DATED MEASUREMENT IS FINE and is what the corrected notes carry - "No
    // production row cited this book as of 2026-09-09" cannot rot, because it
    // says when it was true. Only the timeless present tense is banned.
    //
    // THE CLAIM, NOT TWO WORDINGS OF IT. `BOOK-INGEST-AUDIT.md` F106. The two
    // original wordings passed three false notes for days - "cited by 48
    // skills", "the most-cited book in the database", "no catalog row can cite
    // it" - until PR #1264 corrected them by hand. So: F45's two wordings,
    // always; and three more shapes (a quantity citing the book, a rank, whether
    // rows can cite it), unless the SENTENCE carries a date that is not
    // introduced by "since" - "Cited by NOTHING since 2026-08-28" was one of
    // F45's six, and "since" is how a standing claim wears a date.
    //
    // The splitter is part of the rule: a sentence ends at . ; ! or ? followed
    // by a capital, so "...could cite it...; that stopped being true with the
    // 2026-09-16 gear import" stays one dated sentence. Scanned across every
    // version of books.json in history on 2026-09-22: every known false claim
    // is refused, and no mechanism or history sentence is. A bare row count
    // ("One gear row.") is NOT covered - F106 records why.
    const NUMBER = '[\\d,]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve'
      + '|dozens?|hundreds?|all|every|no|nobody|none|nothing|several|many|few|most';
    const ALWAYS = /cites this book yet|[Cc]ited by NOTHING/;
    const UNLESS_DATED = [
      new RegExp(`\\bcited by\\s+(${NUMBER})\\b`, 'i'),
      /\b(most|least|best|widely)[- ]cited\b/i,
      /\b(can|could|does|do|will|would)(\s*not|n't)?\s+cite\s+(it|this book)\b/i,
    ];
    const MEASURED = /(?<!since\s)\b20\d\d-\d\d-\d\d\b/i;
    const standingClaim = (note) => (note || '')
      .split(/(?<=[.;!?])\s+(?=[A-Z(*`"'])/)
      .some((s) => ALWAYS.test(s)
        || (UNLESS_DATED.some((p) => p.test(s)) && !MEASURED.test(s)));
    const standing = Object.entries(registry)
      .filter(([, b]) => standingClaim(b.note))
      .map(([slug]) => slug);
    check('no book note makes a standing claim about what cites it',
      standing.length === 0,
      standing.join(', ') + ' - state a DATED measurement instead, or drop the sentence');

    const shapeBad = Object.entries(registry).filter(([slug, b]) =>
      !/^[a-z0-9-]+$/.test(slug) || typeof b.title !== 'string' || !b.title
      || !Array.isArray(b.aliases)
      || !['number', 'object'].includes(typeof b.printed_pages)
      || !['number', 'object'].includes(typeof b.page_offset)).map(([slug]) => slug);
    check('every registry entry has the shape its readers assume',
      shapeBad.length === 0, shapeBad.join(', '));

    // THE RECOVERY RECORD. .cache/books/ is gitignored on purpose and holds the
    // full text of books Palladium still sells, so every cache is a working file
    // that can be rebuilt - but only from a PDF somebody still has. One
    // ocr-book.py run rebuilds a cache from source_pdf + source_pdf_dir; nothing
    // rebuilds a PDF that was never kept. A book that names its PDF and not the
    // directory it was read from is half a record, which is why this is pinned
    // rather than left to whoever adds the next book.
    const noDir = Object.entries(registry)
      .filter(([, b]) => b.source_pdf && typeof b.source_pdf_dir !== 'string')
      .map(([slug]) => slug);
    check('every book that names a source PDF also names the directory it was in',
      noDir.length === 0, noDir.join(', '));

    // And the other half: a directory for a PDF that is not named points nowhere.
    const dirNoPdf = Object.entries(registry)
      .filter(([, b]) => !b.source_pdf && b.source_pdf_dir)
      .map(([slug]) => slug);
    check('no book records a directory without the PDF that was in it',
      dirNoPdf.length === 0, dirNoPdf.join(', '));

    // The prompt is where the vocabulary is set: asking for a `kebab-case slug`
    // is what produced five spellings of one book. It offers the registry's
    // titles now, and the ` p.N-M` suffix that --field-sources takes its window
    // from - which the prompt had never once mentioned.
    const prompt = buildUserPrompt([{ name: 'X', text: 'md' }], null);
    const missingTitles = bookTitles(registry).filter((t) => !prompt.includes(t));
    check('the extraction prompt offers every registry title',
      missingTitles.length === 0, missingTitles.join(', '));
    check('and asks for the page range the field-source window needs',
      prompt.includes('<Title> p.N-M'));

    // ---- cache completeness ----
    // The gate that decides whether a citation check may believe a cache. It
    // used to compare the file count against `manifest.pages`, which is the
    // SOURCE PDF's page count -- a property of the file, not of the book.
    //
    // `fom` was the case that breaks: a 73-page cache of a 161-page book, built
    // from a truncated PDF, whose manifest therefore said `"pages": 73`. It
    // PASSED (73 >= 73), and half a book read as all of it. These numbers are
    // the real ones, kept as a fixture because the live cache has since been
    // completed and can no longer demonstrate the bug.
    const fomAsItWas = {
      cachedPages: 73,
      manifest: { pages: 73, cached_pages: 73, printed_pages: 72, page_offset: 1 },
      registryEntry: { printed_pages: 159, page_offset: 1 },
    };
    check('the book\'s own last folio catches the 73-page cache of a 161-page book',
      cacheCoverage(fomAsItWas).complete === false
      && cacheCoverage(fomAsItWas).needed === 160);

    // Why the registry outranks the manifest, in one check: ocr-book.py derives
    // printed_pages by reading the last folio it can SEE, so a truncated cache
    // derives its own truncation and passes itself. A number that comes from the
    // cache cannot judge the cache.
    check('a manifest derived from a truncated cache does not get to judge it',
      cacheCoverage({ ...fomAsItWas, registryEntry: undefined }).complete === true
      && cacheCoverage(fomAsItWas).printedFrom === 'scripts/books.json');

    // bom: six pages of a 352-page book, and no folio in those six survived OCR,
    // so the registry is the only source of the length at all.
    const bom = cacheCoverage({
      cachedPages: 6,
      manifest: { pages: 360, printed_pages: null, page_offset: null },
      registryEntry: { printed_pages: 352, page_offset: 1 },
    });
    check('a cache too short to read its own folio still gets measured',
      bom.complete === false && bom.cached === 6 && bom.needed === 353);

    // Unnumbered back matter means a complete cache holds MORE files than the
    // last printed page needs. rue: 382 files, last folio 374, offset +3.
    check('unnumbered back matter does not make a complete cache look short',
      cacheCoverage({ cachedPages: 382, manifest: { pages: 382 },
        registryEntry: { printed_pages: 374, page_offset: 3 } }).complete === true);

    // A book in no registry with no folio anywhere falls back to the old, weaker
    // test rather than to nothing -- and says which test it used.
    const fallback = cacheCoverage({ cachedPages: 100, manifest: { pages: 100 } });
    check('with no folio anywhere it falls back to the PDF page count, and says so',
      fallback.complete === true && fallback.basis.includes('PDF page count')
      && fallback.printedFrom === null);
    check('and unknown is not complete',
      cacheCoverage({ cachedPages: 100, manifest: null }).complete === false);

    // ---- the offset is recorded, not re-guessed ----
    // A per-book constant that was computed by a human at survey time, thrown
    // away, and re-derived by majority vote at every check. Recording it would be
    // dull if not for `pf`, whose offset is NOT constant: +1 for printed 1-15 and
    // +2 for printed 18-336, because an extra page sits at cache p018/p019. The
    // majority is +2 by 287 votes to 11, so a single recorded number sends every
    // lookup in the first sixteen pages one page early - which is the failure
    // book-survey 0d is thirty lines about, and its worked example is the
    // Attribute Bonus Chart at printed 16.
    // Shaped like the real thing: a SHORT head region and a long tail, so the
    // majority is the tail's offset and the head is the part that gets lost.
    const pfPages = [
      ...[2, 3, 4].map((p) => ({ page: p, lines: ['prose', String(p - 1)] })),
      ...[20, 21, 22, 23, 24, 25, 26, 27].map((p) => ({ page: p, lines: ['prose', String(p - 2)] })),
    ];
    const pfRegions = detectPageOffsetRegions(pfPages);
    check('a book that paginates two ways reports two regions',
      pfRegions.length === 2
      && pfRegions[0].offset === 1 && pfRegions[0].fromPrinted === 1 && pfRegions[0].toPrinted === 3
      && pfRegions[1].offset === 2 && pfRegions[1].fromPrinted === 18);
    check('and a majority vote flattens it to the wrong one for the minority region',
      detectPageOffset(pfPages).offset === 2);

    // pf's duplicated page, as the rebuilt cache shows it: printed 17 on BOTH
    // p018 and p019. Neither copy may claim the folio for its region, or the +1
    // head grows to 17 and disagrees with the registry's deliberate choice.
    const dupPages = [
      ...[14, 15, 16, 17, 18].map((p) => ({ page: p, lines: ['prose', String(p - 1)] })),
      ...[19, 20, 21, 22].map((p) => ({ page: p, lines: ['prose', String(p - 2)] })),
    ];
    const dupRegions = detectPageOffsetRegions(dupPages);
    check('a folio printed on two cache pages belongs to neither region',
      dupRegions.length === 2
      && dupRegions[0].offset === 1 && dupRegions[0].toPrinted === 16
      && dupRegions[1].offset === 2 && dupRegions[1].fromPrinted === 18);

    // `fom` has one page voting -3 and `rue` two voting +33 and +38, all single
    // votes in front matter. A stray bare number is not a pagination, and the
    // runs it splits must be re-joined or every book looks split.
    const strayed = [
      { page: 1, lines: ['x', '0'] }, { page: 2, lines: ['x', '1'] },
      { page: 3, lines: ['x', '2'] },
      { page: 9, lines: ['1994', '12'] },
      { page: 11, lines: ['x', '10'] }, { page: 12, lines: ['x', '11'] },
      { page: 13, lines: ['x', '12'] },
    ];
    check('a stray bare number is not a region, and does not split the one it is in',
      detectPageOffsetRegions(strayed).length === 1
      && detectPageOffsetRegions(strayed)[0].offset === 1);

    // The registry is the only one of the three sources that can express a split:
    // the manifest and live detection both hold one number.
    const pfEntry = { page_offset: 2, page_offset_exceptions: [{ printed_through: 16, offset: 1 }] };
    check('a recorded exception answers per printed page',
      offsetForPrintedPage(16, pfEntry).offset === 1
      && offsetForPrintedPage(17, pfEntry).offset === 2
      && offsetForPrintedPage(308, pfEntry).offset === 2);
    check('and says which rule it applied',
      offsetForPrintedPage(16, pfEntry).from === 'printed <= 16'
      && offsetForPrintedPage(17, pfEntry).from === 'page_offset');
    check('a book with no exceptions is a one-line lookup',
      offsetForPrintedPage(1, { page_offset: 3 }).offset === 3
      && offsetForPrintedPage(999, { page_offset: 3 }).offset === 3);
    check('and an entry with no offset at all resolves to nothing, not to zero',
      offsetForPrintedPage(1, { page_offset: null }) === null
      && offsetForPrintedPage(1, undefined) === null);

    // The shipped registry against the shipped caches: every book that detection
    // says paginates two ways must SAY so, or --field-sources reads the minority
    // region one page out and nothing notices.
    const splitButUnrecorded = [];
    const uncached = [];
    for (const [slug, book] of Object.entries(registry)) {
      const txtDir = join(ocrCacheDir(), slug, 'txt');
      if (!existsSync(txtDir)) { uncached.push(slug); continue; }
      const cachePages = readdirSync(txtDir)
        .map((f) => f.match(/^p(\d+)\.txt$/)).filter(Boolean)
        .map((m) => ({ page: Number(m[1]),
          lines: readFileSync(join(txtDir, m[0]), 'utf8').split(/\r?\n/) }));
      for (const r of detectPageOffsetRegions(cachePages)) {
        if (offsetForPrintedPage(r.fromPrinted, book)?.offset !== r.offset
          || offsetForPrintedPage(r.toPrinted, book)?.offset !== r.offset) {
          splitButUnrecorded.push(`${slug} ${r.offset >= 0 ? '+' : ''}${r.offset} `
            + `over printed ${r.fromPrinted}-${r.toPrinted}`);
        }
      }
    }
    // A book with no cache is skipped, on purpose: the caches are gitignored, so
    // CI has none and compares nothing. The pass must SAY so. Printed here, not
    // only in the label, because a quiet run prints no passing label.
    const skippedNote = uncached.length
      ? `no cache for ${uncached.length} of ${Object.keys(registry).length} books, their offset regions were not compared`
      : '';
    if (skippedNote && wantSection('Book registry')) console.log(`  (${skippedNote})`);
    check('every offset region the caches show is recorded in scripts/books.json'
      + (skippedNote && ` (${skippedNote})`),
      splitButUnrecorded.length === 0, splitButUnrecorded.join(' | '));

    // ---- source coverage ----
    // "Can what shipped still be traced back to a cached page?" was a question
    // nobody had asked across the corpus, so nobody knew the answer - and it is
    // exactly the kind of answer that stops being yes as books are cached
    // partially, re-sliced, or cited under a new spelling.
    //
    // The BUCKETING is pinned here, against a fixture. The live numbers are not
    // and must not be: the caches are gitignored, so a clean clone traces nothing
    // and a test that asserted otherwise would fail for everyone.
    {
      const reg = {
        rue: { title: 'Rifts Ultimate Edition', aliases: [], page_offset: 3, source_pdf: null },
        pf: {
          title: 'Palladium Fantasy RPG Main Book', aliases: ['palladium-fantasy-core'],
          page_offset: 2, page_offset_exceptions: [{ printed_through: 16, offset: 1 }],
          source_pdf: null,
        },
        bom: { title: 'Rifts Book of Magic', aliases: [], page_offset: 1, source_pdf: null },
        'rifts-core': { title: 'Rifts RPG (original core book)', aliases: [], source_pdf: null },
      };
      const notBooks = ['Estimate - no published price found'];
      // rue holds p100-p110, bom holds only p090-p095 — the shape of the real one.
      const caches = {
        rue: new Set(Array.from({ length: 11 }, (_, i) => 100 + i)),
        bom: new Set([90, 91, 92, 93, 94, 95]),
        pf: new Set(Array.from({ length: 20 }, (_, i) => 1 + i)),
      };
      const opts = { registry: reg, caches, notBooks };
      const b = (s) => bucketFor(s, opts);

      check('a window inside the cache is traceable',
        b('Rifts Ultimate Edition p.100-104').bucket === 'traceable');
      check('and the offset it used is the recorded one, not zero',
        b('Rifts Ultimate Edition p.100-104').window[0] === 103);
      check('a row citing nothing is its own bucket',
        b(null).bucket === 'no-source-book' && b('   ').bucket === 'no-source-book');
      check('a book with no page range cannot be located in it',
        b('Rifts Ultimate Edition').bucket === 'no-page-range');

      // The two that the audit lumped together, and why they must not be: one is
      // fixed by caching a book, the other by finishing one.
      check('a registered book with no cache here is not-cached',
        b('Rifts RPG (original core book) p.98-101').bucket === 'not-cached'
        && b('Rifts RPG (original core book) p.98-101').slug === 'rifts-core');
      check('a cached book that does not hold those pages is outside-cache',
        b('Rifts Book of Magic p.223-228').bucket === 'outside-cache'
        && b('Rifts Book of Magic p.223-228').reason === 'no page of it cached');
      check('and a half-covered window says how much of it is there',
        b('Rifts Ultimate Edition p.105-115').bucket === 'outside-cache'
        && b('Rifts Ultimate Edition p.105-115').reason === '3 of 11 pages cached');

      check('a spelling the registry has never seen is unknown-book',
        b('Rifts World Book 04: Africa p.12').bucket === 'unknown-book');

      // `Estimate - no published price found` resolved to `pf` for 104 gear rows
      // before `not_books` existed: the initialism route reads e-n-p-p-f and
      // finds `pf` inside it. Reporting those as gaps would be 104 false alarms.
      check('a provenance marker is not a book and not a gap',
        b('Estimate - no published price found').bucket === 'not-a-book');
      check('and it does not resolve to a cache through the initialism route',
        resolveBookSlug('Estimate - no published price found',
          [{ slug: 'pf', sourcePdf: null }], reg, notBooks) === null
        && resolveBookSlug('Estimate - no published price found',
          [{ slug: 'pf', sourcePdf: null }], reg) === 'pf');
      check('the shipped registry names both markers',
        loadNotBooks().length === 2
        && isNotABook('Web reference (not book-verified)', loadNotBooks()));

      // The reading this report invites and must refuse. `bom` read 232/177
      // both before and after the citation repair: caching the book flipped 231
      // rows to `traceable` while every one still pointed at two pages of Earth
      // Warlock descriptions, and fixing them moved nothing. Pin the CURRENT
      // claim, in the output a reader actually sees - not the absence of the
      // old wording, which any deletion would satisfy.
      const coverageSrc = readFileSync(
        join(repoRoot, 'scripts', 'source-coverage.mjs'), 'utf8');
      const printed = [...coverageSrc.matchAll(/console\.log\('([^']*)'\)/g)]
        .map((m) => m[1]).join(' ');
      check('the report says traceable is not the same as correct',
        /traceable means CHECKABLE, not correct/.test(printed));
      check('and names the case that proves it',
        /Book of\s+Magic/.test(printed) && printed.includes('231'));

      // The offset exception has to reach this too, or every pf row in the head
      // of the book is reported as untraceable.
      check('a page inside a recorded offset exception traces at that offset',
        b('Palladium Fantasy RPG Main Book p.14-16').window[0] === 15);

      const rolled = summarise([
        { label: 'a', sourceBook: 'Rifts Ultimate Edition p.100-104' },
        { label: 'b', sourceBook: 'Rifts Book of Magic p.223-228' },
        { label: 'c', sourceBook: null },
      ], opts);
      check('the roll-up counts every bucket and names only the offenders',
        rolled.total === 3 && rolled.counts.traceable === 1
        && rolled.offenders['outside-cache'][0].label === 'b'
        && rolled.offenders.traceable.length === 0);

      // ── the VALUES pass (BOOK-INGEST-AUDIT.md F1) ───────────────────────────
      // Is the NUMBER printed on the page the row cites? Driven from a fixture
      // here rather than from whatever caches this machine has, which is the
      // whole reason the pure half lives in the lib.
      check('a number is spelled three ways: bare, comma-grouped, and the dot form the OCR produces',
        JSON.stringify(valueSpellings(18000)) === JSON.stringify(['18000', '18,000', '18.000']));
      check('and a value with nothing to check yields no spellings at all',
        valueSpellings(0).length === 0 && valueSpellings(null).length === 0);

      check('the comma form is found where the book prints one',
        valuePresent(18000, 'Black Market Cost: 18,000 credits.'));
      check('and so is the dot form a scan produces for it',
        valuePresent(18000, 'Black Market Cost: 18.000 credits.'));

      // The boundary rule, both directions. Both were live bugs in the first
      // draft: the first over-matched, the second under-matched.
      check('a value is NOT found inside a longer number',
        !valuePresent(18000, 'costs 118,000 credits') && !valuePresent(500, 'adds 1,500 M.D.C.'));
      check('but a trailing comma is punctuation, not a digit group',
        valuePresent(12, 'Steelcloth loose-fitting robes (A.R. 12,')
        && valuePresent(65, 'Main body M.D.C. 65. The turret'));

      // A price the book states in words is the false positive this pass cannot
      // see past, and pretending otherwise would trade it for a silent miss.
      check('a figure printed in words reads as absent, and that is known and accepted',
        !valuePresent(3600000, 'Cost: 3.6 million credits'));

      const vpages = {
        'rue/103': 'NG-101 Rail Gun. Weight: 128 lbs.',
        'rue/104': 'Black Market Cost: 55,000 credits.',
        'rue/102': 'Main body M.D.C. 140.',
      };
      const vals = summariseValues([
        { label: 'on-the-page', sourceBook: 'Rifts Ultimate Edition p.100-100', values: { weight_lbs: 128 } },
        { label: 'one-page-late', sourceBook: 'Rifts Ultimate Edition p.100-100', values: { cost: 55000 } },
        { label: 'one-page-early', sourceBook: 'Rifts Ultimate Edition p.100-100', values: { mdc: 140 } },
        { label: 'nowhere', sourceBook: 'Rifts Ultimate Edition p.100-100', values: { cost: 987654 } },
        { label: 'no-window', sourceBook: null, values: { cost: 12 } },
      ], opts, (slug, n) => vpages[`${slug}/${n}`] ?? null);

      check('a value printed on the cited page is not a miss',
        vals.columns.get('weight_lbs').misses.length === 0);
      check('a miss on the NEXT page is reported as a short citation, not a wrong number',
        vals.byWhere.late === 1 && vals.columns.get('cost').misses[0].where === 'late');
      check('and a miss on the PREVIOUS page the same way',
        vals.byWhere.early === 1 && vals.columns.get('mdc').misses[0].where === 'early');
      check('only a value near neither page counts as absent',
        vals.byWhere.absent === 1);
      check('a row with no page window is a coverage gap, not a value one',
        vals.noWindow === 1 && vals.tested === 4);
    }

    // catalog-diff answers the question that decides what gets extracted, and
    // phase 4 is the only step in the pipeline that costs money. It defaults to
    // --local ON PURPOSE — an offline diff is legitimate — so the guard is that
    // a --local answer never travels without production's number beside it.
    //
    // This is not hypothetical: local held 336 skills against production's 333
    // the day it was written, and 327 against 324 in an earlier session.
    const diffSrc = readFileSync(join(repoRoot, 'scripts', 'catalog-diff.mjs'), 'utf8');
    check('catalog-diff still defaults to --local, deliberately',
      /argv\.includes\('--remote'\) \? '--remote' : '--local'/.test(diffSrc));
    check('and prints its target on the first line of output',
      /console\.log\(`\$\{table\} \(\$\{target\}\)/.test(diffSrc));
    check('a --local diff asks production for a second opinion',
      /if \(target === '--local'\)/.test(diffSrc)
      && /target: '--remote'/.test(diffSrc));
    check('and being offline costs the second opinion, never the diff',
      /catch \{ \/\* offline/.test(diffSrc)
      && /could not reach production/.test(diffSrc));

    // The skill is where the command is copied from, so the form it shows is the
    // form that gets run.
    const survey = readFileSync(join(repoRoot, '.claude', 'skills', 'book-survey', 'SKILL.md'), 'utf8');
    check('and book-survey phase 3 shows the --remote form',
      /node scripts\/catalog-diff\.mjs --remote --table/.test(survey));

    // ---------- a text layer that is long and unreadable (F79) ----------
    // READ OFF THE SOURCE, and that limitation is worth stating rather than
    // hiding: this suite is Node and never invokes Python, a CI runner has no
    // pymupdf, and the book PDFs are not in the repo - .gitignore excludes
    // .cache/ and the only PDF known to carry the fault lives outside it. So
    // the behaviour was proved by RUNNING it, in both directions, and what is
    // pinned here is the part a machine without the book can still check:
    //
    //   Powers Unlimited 3   79.7% private-use glyphs,  3.1% stop words -> ILLEGIBLE
    //   Rifts Book of Magic   0.0%                     33.5%            -> clean
    //   Conversion Book 1     0.0%                     32.4%            -> clean
    //
    const ocr = readFileSync(join(repoRoot, 'scripts', 'ocr-book.py'), 'utf8');

    // THE FLOORS MUST STAY IN THE GAP, which is the check here that earns its
    // place. Both populations were measured and neither is near its floor, so
    // the way this stops working is an edit that widens one INTO a population -
    // and a range assertion catches exactly that.
    const num = (name) => {
      const m = ocr.match(new RegExp(`^${name}\\s*=\\s*([0-9.]+)`, 'm'));
      return m ? Number(m[1]) : NaN;
    };
    check('the private-use floor sits between the two measured populations',
      num('PUA_MAX') > 0.001 && num('PUA_MAX') < 0.79);
    check('and so does the stop-word floor',
      num('STOPWORD_MIN') > 0.05 && num('STOPWORD_MIN') < 0.36);

    // The refusal has to be on BOTH paths. A probe is advice a reader may not
    // have taken; the caching path is what writes 120 pages of garbage and
    // records `text_layer: true` beside them.
    check('the probe reports legibility, not only length',
      /if has_text_layer\(samples\):[\s\S]{0,400}legibility_report/.test(ocr));
    check('and the caching path refuses an illegible layer',
      /REFUSING to cache an illegible text layer/.test(ocr));
    check('naming --force-ocr, which is both the remedy and the escape hatch',
      /Re-run with --force-ocr/.test(ocr));

    // The reader who meets the refusal is following book-survey, so the skill
    // names every flag the script says to re-run with. The flags are read out
    // of the script's printed lines: a renamed flag fails here, not in a book.
    const rerunFlags = [...new Set([...ocr.matchAll(/re-run with (--[a-z][a-z-]*)/gi)].map((m) => m[1]))];
    const unnamed = rerunFlags.filter((f) => !new RegExp(`${f}(?![a-z-])`).test(survey));
    check('book-survey names every flag ocr-book.py tells the reader to re-run with',
      rerunFlags.length > 0 && unnamed.length === 0,
      rerunFlags.length ? `not in SKILL.md: ${unnamed.join(', ')}` : 'no "re-run with --flag" line found in scripts/ocr-book.py');

    // book-worktree.mjs refuses a slug the registry does not hold, so the step
    // that runs it has to say where the slug comes from first. A step is a
    // numbered item and its indented lines, up to the next item or heading.
    const batches = readFileSync(join(repoRoot, '.claude', 'skills', 'book-survey', 'reference', 'batches.md'), 'utf8');
    const treeSteps = batches.split(/\r?\n(?=\d+\. |#|\*\*)/)
      .filter((s) => /^\d+\. /.test(s) && s.includes('book-worktree.mjs <slug>'));
    check('the batches.md step that makes a book its tree says the slug must be in scripts/books.json',
      treeSteps.length > 0 && treeSteps.every((s) => s.includes('scripts/books.json')),
      treeSteps.length ? 'that step does not name scripts/books.json' : 'no numbered step runs book-worktree.mjs <slug>');

    // A discarded return value would have made that refusal report success.
    check('and the refusal reaches the exit code',
      /sys\.exit\(main\(\) or 0\)/.test(ocr));

    // The wordlist scores this fault BACKWARDS - 39.2% on the known-bad book
    // against 6.2-15.4% on every clean cache - because it is a Tesseract
    // user-words file of proper nouns whose tokens include twelve bare letters.
    // F79 proposed it, believing this script already read it. Pinned so nobody
    // reaches for it again.
    // Matched against the CODE, not the docstring - which names WORDS on
    // purpose, to say why it is the wrong instrument.
    check('legibility does not score against the Tesseract user-words file', (() => {
      const fn = ocr.slice(ocr.indexOf('def text_layer_legibility'),
                           ocr.indexOf('def legibility_report'));
      if (!fn) return false;
      const body = fn.slice(fn.indexOf('"""', fn.indexOf('"""') + 3) + 3);
      return body.length > 0 && !/\bWORDS\b/.test(body);
    })());
  }

  // ---------- The merge check (book-board.mjs --merge-check) ----------
  // Several book PRs merge as a batch, and each one's CI ran against the main
  // it branched from. The order and the trace below are the two judgements the
  // mode makes without asking git or production, so they are pinned here, on
  // the batch that prompted it (2026-09-25): #1382 carried #1379's commit and
  // #1383 carried #1376's, and a script renamed after it was applied left
  // production a run record naming a file nothing held.
  section('Merge check');

  {
    // Numbered so that PR-number order is the WRONG order - the 2026-09-25
    // batch happened to be right by number, so it could not tell a working
    // rule from none at all.
    const { order, before, partial } = orderPrs([
      { number: 20, commits: ['s2', 's1'] },
      { number: 21, commits: ['s1'] },
      { number: 22, commits: ['c1'] },
    ]);
    check('a PR carrying the commits of another merges after it',
      order.indexOf(21) < order.indexOf(20), `order was ${order.join(', ')}`);
    check('and says which one it waits for', before[20].join() === '21', JSON.stringify(before));
    check('an unrelated PR keeps its place and waits for nothing', before[22].length === 0 && partial.length === 0);
    check('two PRs sharing SOME commits are reported, since no order is safe',
      orderPrs([{ number: 1, commits: ['s', 'a'] }, { number: 2, commits: ['s', 'b'] }]).partial.length === 1);
    check('and so are two PRs on identical commits',
      orderPrs([{ number: 1, commits: ['a'] }, { number: 2, commits: ['a'] }]).partial.length === 1);
  }

  {
    check('a sort-order prefix is not part of the name of a script',
      coreName('zzzzzzzzzzzzzzzzz-add-ship-mechanics-skill.sql') === 'add-ship-mechanics-skill.sql'
        && coreName('~001-men-of-arms-frontmatter.sql') === 'men-of-arms-frontmatter.sql'
        && coreName('add-zzz-class.sql') === 'add-zzz-class.sql');
    const traced = traceNames(['add-ship-mechanics-skill.sql', 'add-cwc-gear.sql', 'gone.sql'], {
      'worktree south-america': ['zzzzzzzzzzzzzzzzz-add-ship-mechanics-skill.sql', 'south-america.md'],
      'branch origin/cwc-gear': ['add-cwc-gear.sql'],
    });
    check('a run record whose file was renamed is traced to the new name, not called held',
      traced['add-ship-mechanics-skill.sql'].exact.length === 0
        && traced['add-ship-mechanics-skill.sql'].renamed.join() === 'worktree south-america: zzzzzzzzzzzzzzzzz-add-ship-mechanics-skill.sql',
      JSON.stringify(traced['add-ship-mechanics-skill.sql']));
    check('a script applied ahead of its PR is traced to the branch holding it',
      traced['add-cwc-gear.sql'].exact.join() === 'branch origin/cwc-gear');
    check('and one nothing holds is traced to nothing',
      traced['gone.sql'].exact.length === 0 && traced['gone.sql'].renamed.length === 0);
  }

  {
    // The guard: a full run takes minutes, and on 2026-09-25 other sessions
    // merged under two runs in a row and opened a PR mid-run that no run held.
    const start = { main: 'aaaaaaaa11', heads: { 1397: 'bbbbbbbb11', 1401: 'cccccccc11' } };
    check('nothing moved, nothing reported', staleness(start, structuredClone(start)).length === 0);
    const moved = staleness(start, { main: 'dddddddd11', heads: { 1397: 'bbbbbbbb11', 1401: 'eeeeeeee11', 1402: 'ffffffff11' } });
    check('main moving under the check is reported', moved.some((m) => /^main moved/.test(m)), moved.join(' | '));
    check('a push to a PR in the check is reported', moved.some((m) => /^#1401 was pushed to/.test(m)), moved.join(' | '));
    check('a PR opened mid-run is reported as not in the check', moved.some((m) => /^#1402 opened/.test(m)), moved.join(' | '));
    check('and a PR merged or closed mid-run is reported',
      staleness(start, { main: 'aaaaaaaa11', heads: { 1401: 'cccccccc11' } }).join() === '#1397 closed or merged during the check');
  }
}
