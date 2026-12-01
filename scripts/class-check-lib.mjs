// The two pure pieces of class-check, split out so the smoke test can call them
// without running the CLI. Everything else in class-check.mjs either talks to
// wrangler or prints, and neither is worth testing.

import { CLASS_KEYS, PRODUCED_KEYS, SKILLS_KEYS } from '../apps/character-creator/js/class-keys.js';

// ── every top-level frontmatter key the app actually reads ──
// Anything outside this set parses fine and is then ignored by everything: the
// parser stores whatever YAML it finds and only ever looks these up.
//
// Kept as a literal list rather than derived from the parser, because the
// question is not "does the parser touch it" but "does anything downstream act
// on it" — and that answer is spread across parser.js, compose.js, derive.js,
// app.js and sheet.js. A list that has to be updated by hand when a key is
// modelled is the honest shape for that.
//
// THE LIST ITSELF is apps/character-creator/js/class-keys.js since 2026-10-10,
// where the parser reads it too. Add a key there.
export const KNOWN_KEYS = new Set([...CLASS_KEYS, ...PRODUCED_KEYS]);

/**
 * Top-level keys nothing in the app reads.
 *
 * This is the signal that a class wants something the app cannot yet express.
 * The Godling's occupation-demanding ability and the Magic Powers block both
 * looked exactly like this first: valid YAML, clean parse, stored fine, and
 * then nothing anywhere acted on them.
 */
export function unmodelledKeys(data) {
  if (!data || typeof data !== 'object') return [];
  return Object.keys(data).filter((k) => !KNOWN_KEYS.has(k));
}

/**
 * The keys the app reads UNDER `skills`.
 *
 * Derived from the readers, which is the only way it stays true:
 *
 *   occ_skills          parser.js validateSkillEntries, compose.js, app.js
 *   occ_related_skills  parser.js, _lib/grants.js, app.js
 *   secondary_skills    app.js `sk.secondary_skills || { count: 0 }`, parser.js
 *   skill_programs      parser.js, leveling.js
 *   mos                 parser.js, app.js - the NEWEST, added by F82
 *
 * THE TWO EASY TO MISS ARE `mos` AND `skill_programs`. Both hand-written sources
 * a taker would naturally copy from - `apps/character-creator/js/class-template.js`
 * and the class-import skill's `reference/frontmatter.md` - list only the first
 * three, and a list built from either would newly warn on EIGHTEEN correct
 * published classes: seventeen using `mos`, one using `skill_programs`.
 * Measured against production 2026-09-15, before this shipped.
 */
export const KNOWN_SKILL_KEYS = new Set(SKILLS_KEYS);

/**
 * Keys under `skills` that nothing in the app reads.
 *
 * BOOK-INGEST-AUDIT.md F87. `unmodelledKeys` reads `Object.keys(data)` - the TOP
 * level - and `skills` is in KNOWN_KEYS, so the whole subtree beneath it was
 * accepted without inspection. Sixteen live classes spelled a key
 * `occ_secondary_skills`, which nothing reads, and offered zero secondary skills
 * where their book gives 8 to 12; `class-check` called every one of them
 * `ready - 0 errors, 0 warnings`. That is this check's own stated purpose
 * missing its own case.
 *
 * A SEPARATE FUNCTION RATHER THAN A WIDER `unmodelledKeys`, because of the other
 * consumer. `test/checks/class-check-tool.mjs` gates a smoke check - "no shipped
 * class reports an unmodelled key" - by walking the `add-*-class.sql` files ON
 * DISK rather than the live catalog. F87's data half shipped as an UPDATE
 * (`zzzzzzzzzzz-hu-secondary-skills-key.sql`), so production is repaired and
 * those sixteen SOURCE files still carry the old spelling. Widening
 * `unmodelledKeys` itself would turn the suite red on sixteen files that must
 * not be edited - an applied data script is never edited here - to report a
 * state a later script in the same rebuild already corrects.
 *
 * So `class-check` reports this and the corpus gate does not, which is the split
 * F87 asked for: a warning for the author of a NEW class, and no new gate.
 * Running `class-check` on one of those sixteen files does now name the key,
 * which is the right answer for a file somebody is reading.
 */
export function unmodelledSkillKeys(data) {
  const skills = data && typeof data === 'object' ? data.skills : null;
  if (!skills || typeof skills !== 'object' || Array.isArray(skills)) return [];
  return Object.keys(skills).filter((k) => !KNOWN_SKILL_KEYS.has(k));
}

/**
 * Two class shapes the suites refuse, as predicates the suites and `class-check`
 * both import (BOOK-INGEST-AUDIT F113).
 *
 * Until 2026-09-27 each lived inline in its suite, and `class-check --remote`
 * called a draft in either shape `ready - 0 errors, 0 warnings`; the refusal
 * came a full regression run later. MOVED HERE RATHER THAN COPIED, so the rule
 * has one text: `test/regression.mjs` and `test/checks/catalog-data.mjs` call
 * these exact functions, and `catalog-data.mjs` already imported
 * `KNOWN_SKILL_KEYS` from this file. `class-check` WARNS on them and moves no
 * exit code - the suites stay the authority.
 *
 * The inputs differ and the predicate does not. Regression hands it a class the
 * running worker parsed; smoke reads `sdc_base:` and `men_of_arms:` off a data
 * script's text; `class-check` reads the draft it just parsed.
 */

// `Literacy: Other` is a placeholder row: it exists to be picked FROM, so the
// player names the script. An entry that grants it by name is a pick that was
// never offered, and the character holds a skill called "Literacy: Other".
// Regression: "no class GRANTS the placeholder row as a fixed skill".
export const LITERACY_PLACEHOLDER = 'Literacy: Other';
export function grantsLiteracyPlaceholder(entry) {
  return entry != null && typeof entry === 'object' && entry.name === LITERACY_PLACEHOLDER;
}

// `men_of_arms` picks the core S.D.C. roll for a class that states no formula of
// its own. Beside a stated `sdc_base` it is dead: compose.js's `withCorePools`
// consults it only when `sdc_base` is null, so the grouping never applies.
// Smoke: "no S.D.C. grouping sits on a class that states its own".
export function menOfArmsBesideOwnSdc(statesSdcBase, menOfArms) {
  return Boolean(statesSdcBase) && menOfArms != null;
}

// A category's printed bonus written only in its `note` (BOOK-INGEST-AUDIT
// F136). `categoryBonus` in js/parser.js reads the `bonus` key and nothing
// else, so `{ name: "Technical", note: "+10%" }` shows "+10%" in the picker and
// adds nothing to the pick. Sixty-four classes had shipped that way before
// anyone swept for it.
//
// Returns the entries, in `occ_related_skills`, `secondary_skills` and
// `skill_programs`, whose note carries a signed percentage and which state no
// `bonus`. An entry is left out when ANOTHER entry of the same name in the SAME
// list states one: a category printed with a bonus for part of it is two
// entries (F109), and the plain one's note then describes what its sibling
// pays (Nate's ruling, 2026-10-12).
const SIGNED_PERCENT = /(?<![\w.])[+-]\d+(?:\.\d+)?%/;
export function noteOnlyCategoryBonuses(data) {
  const norm = (s) => String(s ?? '').trim().toLowerCase();
  const out = [];
  for (const group of ['occ_related_skills', 'secondary_skills', 'skill_programs']) {
    const cats = data?.skills?.[group]?.categories;
    if (!Array.isArray(cats)) continue;
    const objects = cats.filter((c) => c && typeof c === 'object');
    for (const c of objects) {
      if (c.bonus != null) continue;
      const percent = String(c.note ?? '').match(SIGNED_PERCENT)?.[0];
      if (!percent) continue;
      if (objects.some((o) => o !== c && o.bonus != null && norm(o.name) === norm(c.name))) continue;
      out.push({ group, category: c.name, percent, note: String(c.note) });
    }
  }
  return out;
}

/**
 * Read the class markdown back out of a data script.
 *
 * A class arrives one of two ways: as loose markdown while it is being written,
 * or already wrapped in the INSERT that will ship it. Checking only the first
 * would leave the artifact you actually commit unverified, and the wrapping is
 * exactly where an escaping mistake hides.
 *
 * The stored value is a SQL string expression: single-quoted literals with ''
 * for an embedded quote, optionally concatenated with char(N) calls — which is
 * how a non-ASCII character reaches the database without putting a non-ASCII
 * byte in the file (see d1-apply.mjs's pre-flight).
 *
 * Returns null when the file inserts no class at all; throws when it inserts
 * one this cannot read, because that is a malformed script rather than a
 * different kind of script.
 */
export function extractClassMarkdown(sql) {
  // Both spellings are in use — plain INSERT ... WHERE NOT EXISTS, and
  // INSERT OR IGNORE. Matching only the first silently skipped a real file.
  const m = sql.match(/INSERT\s+(?:OR\s+IGNORE\s+)?INTO\s+imported_classes/i);
  if (!m) return null;

  // The markdown is the literal that opens the frontmatter block. Anchoring on
  // '--- rather than on argument position keeps this working whatever order the
  // columns are listed in.
  const start = sql.indexOf("'---", m.index);
  if (start < 0) {
    throw new Error("found the imported_classes INSERT but no markdown literal starting with '---");
  }

  let i = start;
  let out = '';
  for (;;) {
    if (sql[i] !== "'") throw new Error('unexpected token in the markdown expression at offset ' + i);
    i++;
    for (;;) {
      if (i >= sql.length) throw new Error('unterminated SQL string literal in the markdown');
      if (sql[i] === "'") {
        if (sql[i + 1] === "'") { out += "'"; i += 2; continue; }
        i++; break;
      }
      out += sql[i++];
    }
    // Concatenated onto something else?
    const cont = sql.slice(i).match(/^\s*\|\|\s*/);
    if (!cont) break;
    i += cont[0].length;
    const ch = sql.slice(i).match(/^char\(\s*(\d+)\s*\)/i);
    if (!ch) continue; // another quoted literal — the loop head handles it
    out += String.fromCharCode(Number(ch[1]));
    i += ch[0].length;
    const more = sql.slice(i).match(/^\s*\|\|\s*/);
    if (!more) break;
    i += more[0].length;
  }
  return out;
}

/**
 * Frontmatter lines that open an inline `[...]` or `{...}` and never close it
 * on the same line.
 *
 * The YAML subset in parser.js reads flow sequences and inline maps on ONE
 * line only. A list wrapped across lines —
 *
 *   from: [
 *     "a", "b"
 *   ]
 *
 * — parses the `[` as a scalar string and the following lines as structure, so
 * the failure surfaces later as a shape error ("equipment_starting entries
 * must be objects") that points nowhere near the cause. That loop has cost
 * real transcription sessions; this names the exact line instead.
 *
 * Comment stripping and quote handling mirror the parser's own rules, and
 * block-scalar bodies (`key: |` / `key: >`) are skipped entirely — sourcebook
 * prose may carry any bracket it likes. A warning, not an error: the accepted
 * rewrites are one (arbitrarily long) line, or a block sequence under the key.
 */
export function unclosedFlowLines(markdown) {
  const text = String(markdown ?? '');
  const fm = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!fm) return [];
  const lines = fm[1].split(/\r?\n/);
  const out = [];
  let skipIndent = null; // inside a block-scalar body: skip deeper lines
  for (let idx = 0; idx < lines.length; idx++) {
    const raw = lines[idx];
    if (!raw.trim()) continue;
    const indent = raw.length - raw.trimStart().length;
    if (skipIndent !== null) {
      if (indent > skipIndent) continue;
      skipIndent = null;
    }
    // Strip a comment, respecting quotes — the same rule stripComment applies.
    let inQuote = null;
    let line = raw;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (inQuote) {
        if (ch === inQuote) inQuote = null;
      } else if (ch === '"' || ch === "'") {
        inQuote = ch;
      } else if (ch === '#' && (i === 0 || raw[i - 1] === ' ' || raw[i - 1] === '\t')) {
        line = raw.slice(0, i);
        break;
      }
    }
    const t = line.trim();
    if (!t) continue;
    // A `key: |` / `key: >` value starts a block scalar; its body is prose.
    if (/^(?:-\s+)?[^:]+:\s*[|>][-+]?\d*\s*$/.test(t)) { skipIndent = indent; continue; }
    // Bracket balance outside quotes. Positive at end of line = left open.
    let depth = 0;
    inQuote = null;
    for (const ch of t) {
      if (inQuote) {
        if (ch === inQuote) inQuote = null;
      } else if (ch === '"' || ch === "'") {
        inQuote = ch;
      } else if (ch === '[' || ch === '{') {
        depth++;
      } else if (ch === ']' || ch === '}') {
        depth--;
      }
    }
    // idx is 0-based inside the frontmatter; +2 restores the file's own
    // numbering (1-based, plus the opening `---` line).
    if (depth > 0) out.push({ line: idx + 2, text: t.length > 80 ? t.slice(0, 77) + '...' : t });
  }
  return out;
}

// ── field sources ──
// The free-text fields (`starting_money`, `equipment_starting`) are the fields
// no test pins, and the two on-record transcription errors were both a value
// read from a paragraph that continued past a page break (fixed in PR #280).
// These functions locate a field's value in the page-addressed OCR cache under
// .cache/books/<slug>/txt/ so class-check can print the lines a value was
// drawn from — and, when the source span ends near the bottom of its page,
// the first lines of the following page, which is where the missing half of a
// broken paragraph lives. Pure text against text: the CLI does the file I/O.

/**
 * The printed page range out of a `source_book` line —
 * "Rifts Ultimate Edition p.100-104" → { first: 100, last: 104 }.
 * A single page reads as a one-page range; no `p.N` at all is null.
 */
export function parseSourcePages(sourceBook) {
  const m = String(sourceBook ?? '').match(/\bp\.?\s*(\d+)(?:\s*-\s*(\d+))?/i);
  if (!m) return null;
  const a = Number(m[1]);
  const b = m[2] ? Number(m[2]) : a;
  return a <= b ? { first: a, last: b } : { first: b, last: a };
}

/**
 * A page citation: `p.72-73`, and every further range after it in the same
 * citation (`p.72-73, 123-124`, `p.149, 152`, `p.9; 12-14 & 20`). Stripping only
 * the first range left the rest on the title, so an exact registry match failed
 * and the word-overlap route took over and could tie.
 */
const PAGE_CITATION = new RegExp(
  String.raw`\bpp?\.?\s*\d+(?:\s*[-–—]\s*\d+)?`
  + String.raw`(?:\s*(?:[,;&/]|\band\b)\s*(?:pp?\.?\s*)?\d+(?:\s*[-–—]\s*\d+)?)*`,
  'i');

/**
 * A `source_book` string reduced to something comparable: page range gone,
 * case gone, punctuation gone, runs of space collapsed. `palladium-fantasy-
 * core`, `Palladium Fantasy Core` and `palladium fantasy core.` all land on
 * the same string, which is the whole point — the vocabulary in production is
 * one book spelled five ways, not five books.
 */
export function normalizeBookTitle(sourceBook) {
  return String(sourceBook ?? '')
    .replace(PAGE_CITATION, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * The registry slug a `source_book` names, by exact title or alias — or null.
 *
 * `registry` is the `books` map out of scripts/books.json (loadBookRegistry in
 * books-lib.mjs does the reading). Pure lookup, no heuristics: a book is
 * either spelled a way the registry knows or it is not. Two books claiming the
 * same spelling is a registry bug rather than an ambiguous title, so it
 * refuses rather than picking — and the smoke test pins that they never do.
 */
export function registryBookSlug(sourceBook, registry) {
  const want = normalizeBookTitle(sourceBook);
  if (!want || !registry) return null;
  let hit = null;
  for (const [slug, book] of Object.entries(registry)) {
    const spellings = [book?.title, ...(book?.aliases ?? [])];
    if (!spellings.some((s) => normalizeBookTitle(s) === want)) continue;
    if (hit && hit !== slug) return null;
    hit = slug;
  }
  return hit;
}

/**
 * Which cached book a `source_book` title means.
 *
 * `books` is [{ slug, sourcePdf }] — the directories under .cache/books plus
 * whatever their manifests name as the source PDF. `registry`, when given, is
 * consulted FIRST: a spelling the registry knows names its book outright, and
 * the answer is that book's cache or nothing. The 312 gear rows spelling the
 * Palladium Fantasy main book `Palladium RPG Main Book` reach `pf` by no other
 * route — every word of that title is generic, so the overlap route below is
 * disabled by design and the initialism route needs a `pf` the title never
 * spells.
 *
 * A registry hit whose cache is absent returns null rather than falling
 * through to the heuristics. The heuristics answer "which of these caches
 * looks like this title"; once the book is KNOWN and simply not cached, that
 * question has a wrong answer available and no right one.
 *
 * Without a registry, or for a spelling it does not carry, the two original
 * deterministic routes are unchanged: the slug as an initialism of consecutive
 * title words ("rue" in "Rifts Ultimate Edition", "pf" in "Palladium Fantasy
 * RPG Main Book"), and word overlap with the manifest's PDF name. Returns the
 * unique best match, or null — a tie is refused rather than guessed, and the
 * CLI asks for --book.
 *
 * The overlap route needs at least one word that actually names the book.
 * Words this publisher stamps on most covers carry no identity — "Rifts" and
 * "Book" together routed a Juicer Uprising class to the Book of Magic cache,
 * caught only because that cache happened to hold six pages — and a bare
 * volume number ("World Book 10") is no better, since every line of the
 * series has one.
 */
const GENERIC_TITLE_WORDS = new Set([
  'rifts', 'palladium', 'book', 'books', 'world', 'rpg', 'main', 'edition',
  'of', 'the', 'and',
]);

/**
 * Is this `source_book` a provenance marker rather than a book?
 *
 * `Estimate - no published price found` and `Web reference (not
 * book-verified)` say where a value came from. Left to the heuristics below,
 * the first of them resolves to `pf` -- its initials read e-n-p-p-f and `pf`
 * is a substring of that -- and 104 gear rows were attributed to the
 * Palladium Fantasy main book. `not_books` in scripts/books.json names them.
 */
export function isNotABook(sourceBook, notBooks) {
  const want = normalizeBookTitle(sourceBook);
  if (!want || !notBooks?.length) return false;
  return notBooks.some((n) => normalizeBookTitle(n) === want);
}

export function resolveBookSlug(sourceBook, books, registry = null, notBooks = null) {
  if (isNotABook(sourceBook, notBooks)) return null;
  const known = registryBookSlug(sourceBook, registry);
  if (known) return books.some((b) => b.slug === known) ? known : null;

  const title = String(sourceBook ?? '').replace(PAGE_CITATION, '');
  const wordsOf = (s) => (String(s ?? '').toLowerCase().match(/[a-z0-9]+/g) || []);
  const titleWords = wordsOf(title);
  const titleSet = new Set(titleWords);
  const initials = titleWords.map((w) => w[0]).join('');

  let best = null;
  let tied = false;
  for (const { slug, sourcePdf } of books) {
    let score = 0;
    if (slug && initials.includes(String(slug).toLowerCase())) score = 3 + slug.length;
    const shared = [...new Set(wordsOf(sourcePdf))].filter((w) => titleSet.has(w));
    const distinctive = shared.filter((w) => !GENERIC_TITLE_WORDS.has(w) && !/^\d+$/.test(w));
    if (shared.length >= 2 && distinctive.length >= 1) score = Math.max(score, shared.length);
    if (!score) continue;
    if (!best || score > best.score) { best = { slug, score }; tied = false; }
    else if (score === best.score) tied = true;
  }
  return best && !tied ? best.slug : null;
}

/**
 * The printed-page → PDF-page offset, read off the pages themselves.
 *
 * OCR'd pages usually carry their printed page number as a bare integer near
 * the top or bottom — the pf cache prints "307" at the head of p309.txt, an
 * offset of +2 that would otherwise send every p.N lookup two pages early.
 * One vote per page (pdf page minus printed number, implausible gaps
 * discarded), majority wins; ties go to the offset nearest zero. Returns
 * { offset, votes, sampled } or null when no page shows a number — the caller
 * decides how many votes it takes to act on.
 */
export function detectPageOffset(pages) {
  const votes = new Map();
  let sampled = 0;
  for (const { page, lines } of pages) {
    const nonblank = lines.map((l) => l.trim()).filter(Boolean);
    for (const t of [...nonblank.slice(0, 5), ...nonblank.slice(-5)]) {
      const m = t.match(/^(\d{1,4})$/);
      if (!m) continue;
      const off = page - Number(m[1]);
      if (Math.abs(off) > 40) continue;
      votes.set(off, (votes.get(off) ?? 0) + 1);
      sampled++;
      break;
    }
  }
  let best = null;
  for (const [offset, n] of votes) {
    if (!best || n > best.votes
      || (n === best.votes && Math.abs(offset) < Math.abs(best.offset))) {
      best = { offset, votes: n };
    }
  }
  return best ? { ...best, sampled } : null;
}

/**
 * The offset regions a cache actually shows, in printed-page order.
 *
 * `detectPageOffset` answers "what is this book's offset" with one number.
 * That question has a wrong answer for `pf`: its offset is **+1 for printed
 * 1-15 and +2 for printed 18-336**, because an extra page sits at cache p018
 * / p019. Eleven votes against 287, so the majority is +2 and every lookup in
 * the first sixteen pages lands one page early -- which is precisely the
 * failure `book-survey` 0d is thirty lines about, and its worked example is
 * the Attribute Bonus Chart at printed 16.
 *
 * A run needs `minVotes` pages agreeing to count as a region. Below that it is
 * a stray bare number, not a pagination: `fom` has one page voting -3 and
 * `rue` two voting +33 and +38, all of them single votes in front matter, and
 * none of them is a region. Three is the same bar `class-check` already uses
 * before it will act on a detected offset at all.
 *
 * Returns [{ offset, fromPrinted, toPrinted, votes }]. One entry is a constant
 * offset; more than one is a book that needs `page_offset_exceptions` in
 * scripts/books.json.
 */
export function detectPageOffsetRegions(pages, { minVotes = 3 } = {}) {
  const votes = [];
  for (const { page, lines } of pages) {
    const nonblank = lines.map((l) => l.trim()).filter(Boolean);
    for (const t of [...nonblank.slice(0, 5), ...nonblank.slice(-5)]) {
      const m = t.match(/^(\d{1,4})$/);
      if (!m) continue;
      const printed = Number(m[1]);
      const offset = page - printed;
      if (Math.abs(offset) > 40) continue;
      votes.push({ printed, offset });
      break;
    }
  }
  // A folio printed on TWO cache pages at two offsets is a duplicated page,
  // and says nothing about which region it belongs to. `pf` prints "17" on
  // both p018 and p019 (p019 is p018 again plus a table) - so a vote for each
  // would stretch the +1 region to printed 17, and whichever sorted first
  // would win. That is a question `scripts/books.json` answers deliberately
  // (printed 17 goes to p019, the fuller copy), not one a vote can settle.
  // Seen once the pf cache was rebuilt through ocr-book.py on 2026-09-19; the
  // earlier hand-built cache carried no folio on p018.
  const offsetsAt = new Map();
  for (const v of votes) {
    if (!offsetsAt.has(v.printed)) offsetsAt.set(v.printed, new Set());
    offsetsAt.get(v.printed).add(v.offset);
  }
  for (let i = votes.length - 1; i >= 0; i--) {
    if (offsetsAt.get(votes[i].printed).size > 1) votes.splice(i, 1);
  }
  votes.sort((a, b) => a.printed - b.printed);

  const runs = [];
  for (const v of votes) {
    const last = runs[runs.length - 1];
    if (last && last.offset === v.offset) {
      last.toPrinted = v.printed;
      last.votes++;
    } else {
      runs.push({ offset: v.offset, fromPrinted: v.printed, toPrinted: v.printed, votes: 1 });
    }
  }
  // Drop the strays FIRST, then re-join what they had split. A single stray
  // vote inside a constant run (`fom` has one page reading -3) leaves two
  // adjacent runs of the SAME offset behind it, and two runs is the signal
  // that a book paginates in two ways.
  const kept = runs.filter((r) => r.votes >= minVotes);
  const out = [];
  for (const r of kept) {
    const last = out[out.length - 1];
    if (last && last.offset === r.offset) {
      last.toPrinted = r.toPrinted;
      last.votes += r.votes;
    } else {
      out.push({ ...r });
    }
  }
  return out;
}

/**
 * The offset to use for one printed page, out of a registry entry.
 *
 * `page_offset` is the book's dominant offset and `page_offset_exceptions` is
 * an ordered list of `{ printed_through, offset }` for the head of a book that
 * paginates differently — the FIRST entry whose `printed_through` covers the
 * page wins, and everything past the last one falls through to `page_offset`.
 * A book with a constant offset carries no exceptions and this is a one-line
 * lookup.
 *
 * Returns { offset, from } where `from` is 'page_offset' or the exception's
 * range, so the caller can say which rule it applied — an offset that cannot
 * be explained is one nobody checks.
 */
export function offsetForPrintedPage(printedPage, entry) {
  if (!entry || !Number.isInteger(entry.page_offset)) return null;
  for (const ex of entry.page_offset_exceptions ?? []) {
    if (Number.isInteger(ex?.printed_through) && Number.isInteger(ex?.offset)
        && printedPage <= ex.printed_through) {
      return { offset: ex.offset, from: `printed <= ${ex.printed_through}` };
    }
  }
  return { offset: entry.page_offset, from: 'page_offset' };
}


/**
 * The free-text fields of a parsed class worth tracing to the page.
 *
 * Exactly the fields no test pins: `starting_money`, and the equipment list
 * flattened to prose (slugs de-hyphenated, choice labels and options
 * included) so its words can be looked for in the book's own equipment
 * paragraph.
 */
export function freeTextFields(data) {
  const out = [];
  if (data?.starting_money != null && String(data.starting_money).trim() !== '') {
    out.push({ field: 'starting_money', value: String(data.starting_money) });
  }
  const eq = data?.equipment_starting;
  if (Array.isArray(eq) && eq.length) {
    const parts = [];
    for (const e of eq) {
      if (typeof e === 'string') { parts.push(e); continue; }
      if (!e || typeof e !== 'object') continue;
      // qty stays out on purpose: the books word quantities ("a dozen pair"),
      // and a bare "12" matched level-progression prose three paragraphs away.
      if (e.item_id) parts.push(String(e.item_id).replace(/-/g, ' '));
      if (e.label) parts.push(String(e.label));
      for (const f of e.from || []) parts.push(String(f).replace(/-/g, ' '));
    }
    if (parts.length) out.push({ field: 'equipment_starting', value: parts.join(' ') });
  }
  return out;
}

const FIELD_ANCHORS = {
  // The books head these paragraphs "Money:" / "Standard Equipment:", and the
  // heading is worth finding even when OCR mangled the value beside it — the
  // paragraph is the source whether or not the number in it survived.
  starting_money: /^\W*(?:starting\s+)?money\b/i,
  equipment_starting: /^\W*(?:standard\s+|starting\s+)?equipment\b/i,
};

const STOP_WORDS = new Set(['with', 'from', 'and', 'the', 'each', 'item', 'items', 'plus', 'worth']);

const normalizeLine = (s) => String(s).toLowerCase()
  .replace(/(\d),(?=\d)/g, '$1')   // "3,000" and "3000" are the same figure
  .replace(/\s+/g, ' ');

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * What to look for on the page: numeric/dice tokens ("2d4x1000", "3000" —
 * two-digit figures only when nothing longer exists, they match too much),
 * words of four letters and up, and the field's paragraph-heading anchor.
 */
export function fieldTokens(field, value) {
  const v = normalizeLine(value);
  const rawNums = v.match(/\d[\dxd.+]*/g) || [];
  const cleaned = rawNums.map((t) => t.replace(/[.+]+$/, ''));
  let nums = cleaned.filter((t) => t.length >= 3 || /d/.test(t));
  if (!nums.length) nums = cleaned.filter((t) => t.length === 2);
  const words = (v.match(/[a-z][a-z']{3,}/g) || []).filter((w) => !STOP_WORDS.has(w));
  return { nums: new Set(nums), words: new Set(words), anchor: FIELD_ANCHORS[field] ?? null };
}

// A token only counts against whole figures: "100" must not match the "1000"
// in "2D4x1000". Anchors score like a number because the heading alone is a
// source line; words are weak evidence and only add up.
function lineScore(tokens, rawLine) {
  const line = normalizeLine(rawLine);
  let score = 0;
  for (const n of tokens.nums) {
    if (new RegExp(`(?<!\\d)${escapeRe(n)}(?!\\d)`).test(line)) score += 3;
  }
  for (const w of tokens.words) if (line.includes(w)) score += 1;
  if (tokens.anchor && tokens.anchor.test(rawLine)) score += 3;
  return score;
}

/**
 * Where on the page a field's value came from.
 *
 * `pages` is the window to search, [{ page, lines }] in PDF numbering. Each
 * matching line is grown to its paragraph (blank-line bounded, capped), and
 * whenever a span ends within `near` lines of the bottom of its page the
 * result carries the first `follow` lines of the following page — fetched via
 * `lookup(pageNo)`, which returns that page's lines or null. A continuation
 * with `lines: null` still names the page: the span reaches the boundary and
 * the cache has nothing to show, which is itself worth seeing.
 */
export function fieldSourceSpans(tokens, pages, { near = 6, follow = 10, threshold = 3, lookup = null } = {}) {
  const spans = [];
  for (const { page, lines } of pages) {
    const scores = lines.map((l) => lineScore(tokens, l));
    const groups = [];
    scores.forEach((s, i) => {
      if (s < threshold) return;
      const g = groups[groups.length - 1];
      if (g && i - g.end <= 3) { g.end = i; g.score += s; }
      else groups.push({ start: i, end: i, score: s });
    });
    // Grow each group to its paragraph, then merge the overlaps the growth made.
    const grown = groups.map((g) => {
      let start = g.start;
      for (let k = 0; k < 4 && start > 0 && lines[start - 1].trim(); k++) start--;
      let end = g.end;
      for (let k = 0; k < 12 && end < lines.length - 1 && lines[end + 1].trim(); k++) end++;
      return { start, end, score: g.score };
    });
    const merged = [];
    for (const g of grown) {
      const m = merged[merged.length - 1];
      if (m && g.start <= m.end + 1) { m.end = Math.max(m.end, g.end); m.score += g.score; }
      else merged.push({ ...g });
    }
    for (const g of merged) {
      const span = {
        page,
        start: g.start + 1,
        end: g.end + 1,
        score: g.score,
        lines: lines.slice(g.start, g.end + 1),
      };
      if (lines.length - (g.end + 1) <= near) {
        const next = lookup ? lookup(page + 1) : null;
        if (next) {
          let i = 0;
          while (i < next.length && !next[i].trim()) i++;
          span.continuation = { page: page + 1, lines: next.slice(i, i + follow) };
        } else {
          span.continuation = { page: page + 1, lines: null };
        }
      }
      spans.push(span);
    }
  }
  spans.sort((a, b) => b.score - a.score || a.page - b.page || a.start - b.start);
  return spans;
}

/**
 * The strongest-scoring pages anywhere in the book — the hint printed when
 * the stated range matches nothing, which is what a wrong page offset looks
 * like from inside the window.
 */
export function bestMatchingPages(tokens, pages, top = 3) {
  return pages
    .map(({ page, lines }) => ({ page, score: lines.reduce((s, l) => s + lineScore(tokens, l), 0) }))
    .filter((p) => p.score > 0)
    .sort((a, b) => b.score - a.score || a.page - b.page)
    .slice(0, top);
}

/**
 * Restriction names that resolve to a catalog row in a DIFFERENT category.
 *
 * `class-check` cannot see these through the missing-row check: the name
 * matches a skill, so it stays quiet. But the catalog files each skill under
 * exactly one category while the books file a skill under whichever category a
 * given class spends its pick from. "Espionage: Wilderness Survival only" is an
 * ordinary book line about a Wilderness skill.
 *
 * Three outcomes, and the difference is the whole point of checking:
 *
 *   granted      an `only` naming the skill, AND the class also lists the
 *                skill's real category. categoryAllows admits it, so the
 *                cross-category grant works. Worth showing so it reads as
 *                deliberate rather than as a typo.
 *   unreachable  an `only` naming the skill where the class does NOT list its
 *                real category. categoryAllows is bounded by that, so the
 *                class grants a skill nobody can take. A real defect.
 *   noop         an `except` naming a skill from another category. Excludes
 *                nothing, because nothing was offered there to exclude.
 *
 * Walks the class data itself rather than taking restrictionNames() output,
 * because the bound has to be checked against the SAME skill group the
 * restriction came from - an occ_related_skills entry is not made reachable by
 * a category that only secondary_skills grants.
 *
 * `categoryOf` maps a normalised skill name to its catalog category.
 */
export function crossCategoryRestrictions(data, categoryOf) {
  const norm = (s) => String(s ?? '').trim().toLowerCase();
  const nameOf = (entry) => (typeof entry === 'string' ? entry : entry?.name ?? null);
  const out = { granted: [], unreachable: [], noop: [] };

  // `skill_programs` walks with them (F23(b)). Its `only` lists carry the same
  // cross-category shape - Triax printed 170 grants "Espionage: tracking,
  // intelligence, and wilderness survival only", and Wilderness Survival is a
  // WILDERNESS row - so without this the one block whose restrictions matter
  // most would be the only one nothing reported on.
  for (const group of ['occ_related_skills', 'secondary_skills', 'skill_programs']) {
    const cats = data?.skills?.[group]?.categories || [];
    const listed = new Set(cats.map((c) => norm(nameOf(c))).filter(Boolean));
    for (const c of cats) {
      if (!c || typeof c !== 'object') continue;
      for (const kind of ['only', 'except']) {
        for (const name of c[kind] || []) {
          const actual = categoryOf.get(norm(name));
          if (actual === undefined) continue;        // no row - the missing-row check owns it
          if (norm(actual) === norm(c.name)) continue;
          const hit = { group, category: c.name, kind, name, actual };
          if (kind === 'except') out.noop.push(hit);
          else if (listed.has(norm(actual))) out.granted.push(hit);
          else out.unreachable.push(hit);
        }
      }
    }
  }
  return out;
}

/**
 * The combat and save keys the SHEET draws, read out of sheet.js's own text.
 *
 * `bonuses.combat` and `bonuses.saves` are open at the validator - the group
 * names are checked, the keys inside them are not, and derive.js adds any
 * finite number under any key. They are closed at the sheet, which draws
 * COMBAT_FIELDS and SAVE_FIELDS as literal lists. sheet.js is a classic script
 * and cannot be imported, so the lists are read as text, which is what the
 * smoke suite already did before this was shared with class-check.
 *
 * Three keys are drawn or consumed some other way and are added by hand:
 *   attacks_base      states a starting number; parser.js folds it and
 *                     derive.js strips it before the combat map reaches the
 *                     sheet
 *   psionics_target   rendered above the save list as its own field
 *   other             a LIST of { label, bonus }, the escape hatch for a save
 *                     the list does not name (BOOK-INGEST-AUDIT F7)
 */
export function sheetDrawableKeys(sheetSrc) {
  const listKeys = (name) => {
    const at = sheetSrc.indexOf(`const ${name}`);
    if (at < 0) return [];
    const body = sheetSrc.slice(at, sheetSrc.indexOf('];', at));
    return [...body.matchAll(/\['([a-z_]+)',/g)].map((m) => m[1]);
  };
  return {
    combat: new Set([...listKeys('COMBAT_FIELDS'), 'attacks_base']),
    saves: new Set([...listKeys('SAVE_FIELDS'), 'psionics_target', 'other']),
  };
}

/**
 * Every `bonuses.combat` / `bonuses.saves` key a class writes that the sheet
 * has no field for, as paths. Such a key parses, validates, composes and
 * renders NOWHERE (SKILL-AUDIT F23), so a misspelling reads as a bonus that
 * was imported and is in fact lost.
 *
 * Walks every place a class can state a bonus block: its own, each
 * `at_level` step, each variant's, and a second form's.
 */
export function undrawnBonusKeys(data, drawable) {
  const blocks = [
    ['bonuses', data?.bonuses],
    ...(data?.bonuses?.at_level || []).map((b, i) => [`bonuses.at_level[${i}]`, b]),
    ...(Array.isArray(data?.variants) ? data.variants : [])
      .map((v) => [`variants.${v?.id ?? '?'}.bonuses`, v?.bonuses]),
    ['second_form.bonuses', data?.second_form?.bonuses],
  ];
  const out = [];
  for (const [where, block] of blocks) {
    if (!block || typeof block !== 'object') continue;
    for (const kind of ['combat', 'saves']) {
      for (const key of Object.keys(block[kind] || {})) {
        if (!drawable[kind].has(key)) out.push(`${where}.${kind}.${key}`);
      }
    }
  }
  return out;
}
