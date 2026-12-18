// Which book a `source_book` string names.
//
// Every catalog table cites its book as free text with a page suffix
// ("Rifts World Book 3: England p.42"), spelled as each import spelled it.
// These functions reduce a citation to something comparable and look it up in
// the registry (scripts/books.json). They are pure and import nothing, so the
// Workers runtime can run them as well as the scripts.
//
// Moved here unchanged from scripts/class-check-lib.mjs, which re-exports the
// three functions: every script and check that imported them from there still
// does. It also imports PAGE_CITATION, which resolveBookSlug there still uses.
// citedBookSlug was written here, for the Codex's book filter.

/**
 * A page citation: `p.72-73`, and every further range after it in the same
 * citation (`p.72-73, 123-124`, `p.149, 152`, `p.9; 12-14 & 20`). Stripping only
 * the first range left the rest on the title, so an exact registry match failed
 * and the word-overlap route took over and could tie.
 */
export const PAGE_CITATION = new RegExp(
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
 * The book a citation is filed under when it may name more than one.
 *
 * A few rows cite two books on purpose: the two Dead Boy suits and the Dog
 * Pack armour read `Rifts Ultimate Edition p.261-265; Rifts World Book 14: New
 * West p.178`, the book that prints the item and then the book that prints its
 * Black Market price (BOOK-INGEST-AUDIT F89 restored that string). The whole
 * string is no registry spelling, so registryBookSlug answers null, which is
 * right for a caller asking "which one book is this" and wrong for a reader
 * who wants the row on a shelf.
 *
 * The whole citation is tried first, because `;` also separates page ranges
 * (`p.9; 12-14 & 20`). Only when that fails is it split on `;`, and the first
 * part that names a book wins: the first book cited is the one that prints the
 * item. Null when no part names one.
 */
export function citedBookSlug(sourceBook, registry) {
  const whole = registryBookSlug(sourceBook, registry);
  if (whole) return whole;
  const parts = String(sourceBook ?? '').split(';');
  if (parts.length < 2) return null;
  for (const part of parts) {
    const slug = registryBookSlug(part, registry);
    if (slug) return slug;
  }
  return null;
}

/**
 * citedBookSlug for many rows: a function from a `source_book` to its slug, or
 * null for a blank citation, a `not_books` marker and a book the registry does
 * not know.
 *
 * registryBookSlug normalises every spelling in the registry on every call,
 * which is nothing for a script and too much for a request that resolves a few
 * thousand gear rows inside a Worker's CPU allowance. So the spellings are
 * normalised ONCE into a map, and each distinct citation is answered once and
 * remembered. A spelling two books claim is held as null, which is the refusal
 * registryBookSlug makes; smoke runs both over the whole registry and requires
 * the same answers.
 */
export function bookLookup(registry, notBooks = []) {
  const bySpelling = new Map();
  for (const [slug, book] of Object.entries(registry || {})) {
    for (const s of [book?.title, ...(book?.aliases ?? [])]) {
      const key = normalizeBookTitle(s);
      if (!key) continue;
      bySpelling.set(key, bySpelling.has(key) && bySpelling.get(key) !== slug ? null : slug);
    }
  }
  const notABook = new Set((notBooks || []).map(normalizeBookTitle).filter(Boolean));
  const one = (s) => bySpelling.get(normalizeBookTitle(s)) ?? null;
  const seen = new Map();
  return (sourceBook) => {
    if (sourceBook == null) return null;
    if (seen.has(sourceBook)) return seen.get(sourceBook);
    let slug = null;
    const whole = normalizeBookTitle(sourceBook);
    if (whole && !notABook.has(whole)) {
      slug = bySpelling.get(whole) ?? null;
      if (!slug) {
        const parts = String(sourceBook).split(';');
        if (parts.length > 1) slug = parts.map(one).find(Boolean) ?? null;
      }
    }
    seen.set(sourceBook, slug);
    return slug;
  };
}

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
