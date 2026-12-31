// scripts/source-book-lib.mjs: the label a catalog row carries, composed from
// a session's book and the row's own pages.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { composeSourceBook } from '../../../../scripts/source-book-lib.mjs';
import { check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Composing a row\'s source_book'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- Composing a row's source_book ----------
// `scripts/source-book-lib.mjs` has one export and its own header says "its
// only reader is the smoke test". THAT WAS NOT TRUE: this file imported
// `composeSourceBook` and never called it, so the module was referenced but
// never exercised, and the import was the only thing keeping the export off
// the 'no export is named nowhere else' check.
//
// Dropping the import instead would have been the tidy-looking move and the
// wrong one. The file is deliberately retained - it was moved out of
// `functions/_lib/` because Pages' esbuild cannot parse the `with { type:
// 'json' }` attribute Node requires, which broke every production deploy for
// two days, and its header ends "Keep it out. A route that needs this again
// should import it from here." Deleting it would throw that away; propping it
// up with an unused import would keep lying about who reads it. So it gets a
// reader.
//
// The cases are the ones its doc comment argues for, which had no test behind
// them until now.
section('Composing a row\'s source_book');
{
  check('no session book at all is null, not an empty string',
    composeSourceBook('', 'p. 12') === null && composeSourceBook(null, null) === null,
    JSON.stringify([composeSourceBook('', 'p. 12'), composeSourceBook(null, null)]));

  // A not_books marker says where a value came from INSTEAD of a book, so
  // composing pages onto it would claim a printing that does not exist.
  const marker = 'Estimate - no published price found';
  check('a not_books marker comes back verbatim, pages and all ignored',
    composeSourceBook(marker, 'p. 88') === marker,
    composeSourceBook(marker, 'p. 88'));

  // Resolved THROUGH books.json rather than taken verbatim: the alias is the
  // point, since a session is labelled by hand.
  const oneRow = composeSourceBook('Rifts Ultimate Edition', 'p. 180');
  check('a registry book resolves to its canonical title with a single page',
    typeof oneRow === 'string' && / p\.180$/.test(oneRow), oneRow);

  const rangeRow = composeSourceBook('Rifts Ultimate Edition', 'p. 180-190');
  check('and a range renders as p.first-last',
    typeof rangeRow === 'string' && / p\.180-190$/.test(rangeRow), rangeRow);

  // THE POINT OF THE FUNCTION, and the one assertion here that had to be
  // rewritten before it meant anything. It first read the canonical title back
  // out of a canonical title, which passes whether or not the registry is ever
  // consulted. An ALIAS cannot: `Wormwood` only becomes `Rifts Dimension Book
  // 1: Wormwood` by going through books.json.
  const viaAlias = composeSourceBook('Wormwood', 'p. 12');
  check('an alias resolves through books.json to the canonical title',
    viaAlias === 'Rifts Dimension Book 1: Wormwood p.12', viaAlias);

  const viaAmpersand = composeSourceBook('Triax & The NGR', 'p. 12');
  check('and an alias the registry spells differently resolves too',
    viaAmpersand === 'Rifts World Book 5: Triax and the NGR p.12', viaAmpersand);

  check('a single page and a range agree on the title they compose onto',
    rangeRow.replace(/ p\..*$/, '') === oneRow.replace(/ p\..*$/, ''),
    `${oneRow} / ${rangeRow}`);

  // One session covers many page ranges, so the ROW's label wins - but a
  // range-less row still lands on the session's own pages rather than losing
  // them.
  check('a row with no pages falls back to the range on the session label',
    / p\.180-190$/.test(composeSourceBook('Rifts Ultimate Edition p.180-190', null)),
    composeSourceBook('Rifts Ultimate Edition p.180-190', null));

  check('and the row\'s own label beats the session\'s',
    / p\.7$/.test(composeSourceBook('Rifts Ultimate Edition p.180-190', 'p. 7')),
    composeSourceBook('Rifts Ultimate Edition p.180-190', 'p. 7'));

  check('a book with no pages anywhere is the bare title',
    !/ p\./.test(composeSourceBook('Rifts Ultimate Edition', null)),
    composeSourceBook('Rifts Ultimate Edition', null));

  // A backwards range is stored the way it reads, not the way it was typed.
  check('a reversed range is normalised rather than echoed',
    / p\.10-20$/.test(composeSourceBook('Rifts Ultimate Edition', 'p. 20-10')),
    composeSourceBook('Rifts Ultimate Edition', 'p. 20-10'));

  // Unknown books keep their own words, minus a page range that would
  // otherwise be written twice.
  const unknown = composeSourceBook('Some Book Nobody Registered p.5', 'p. 5');
  check('an unregistered book keeps its text and its range is not doubled',
    unknown === 'Some Book Nobody Registered p.5', unknown);
}
}
