// The Palladium Sourcebooks page's list (apps/sourcebooks/palladium/books.json)
// is what scripts/sourcebooks.mjs builds from the surveys today.
//
// A book PR moves its survey's Status and Rows lines, and nothing else would
// notice that the committed list no longer says so: the page reads the file,
// not the surveys. So a fresh build is compared with the committed file, and a
// stale one fails here, in the book's own group's suite. The Marvel list is
// held the same way by the Marvel suite.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot, check, section, wantSection } from '../harness.mjs';
import { buildPalladium, stale } from '../../../../scripts/sourcebooks.mjs';

// Declared so a --section run can skip the module without reading it.
const SECTIONS = ['Sourcebooks: the Palladium list is the surveys\' own'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

  section('Sourcebooks: the Palladium list is the surveys\' own');

  const list = buildPalladium();
  const slugs = list.books.map((b) => b.slug);
  // The filter, on books whose status is known and will not move: an excluded
  // book and a backfilled one, so a filter that kept everything or dropped a
  // status cannot pass by finding nothing to compare.
  check('the list keeps a backfilled book (bom) and leaves an excluded one out (powers-unlimited-2)',
    slugs.includes('bom') && !slugs.includes('powers-unlimited-2'), slugs.join());
  check('every listed book is imported or backfilled, with a title and a count',
    list.books.length > 0 && list.books.every((b) => ['imported', 'backfilled'].includes(b.status) && b.title && b.total > 0),
    list.books.filter((b) => !b.total).map((b) => b.slug).join());
  // The missing list: the wanted file less every listed book. A wanted entry
  // that is already listed must not show, and nothing may be both.
  const wanted = JSON.parse(readFileSync(join(repoRoot, 'apps', 'sourcebooks', 'palladium', 'wanted.json'), 'utf8')).books;
  const wslugs = wanted.map((w) => w.slug);
  check('every wanted book has a slug, a title and a product line, and no slug is listed twice',
    wanted.length > 0 && wanted.every((w) => w.slug && w.title && w.line) && new Set(wslugs).size === wslugs.length,
    wslugs.filter((s, i) => wslugs.indexOf(s) !== i).join());
  check('no book is both listed and missing',
    list.missing.every((m) => !slugs.includes(m.slug)), list.missing.filter((m) => slugs.includes(m.slug)).map((m) => m.slug).join());
  check('the missing list is the wanted file less the listed books',
    list.missing.length === wanted.filter((w) => !slugs.includes(w.slug)).length, String(list.missing.length));
  // The grouping (apps/sourcebooks/palladium/series.json): every book placed,
  // in a group the page draws, and a numbered series in number order. Checked
  // on books whose place will not move, so a rule list that matched nothing,
  // or put everything in its catch-all, cannot pass.
  const bySlug = Object.fromEntries(list.books.map((b) => [b.slug, b]));
  const drawn = new Set(list.groups.flatMap((g) => g.series.map((s) => `${g.system}\n${s}`)));
  check('every listed book has a game system and a series the page draws',
    list.books.every((b) => drawn.has(`${b.system}\n${b.series}`)),
    list.books.filter((b) => !drawn.has(`${b.system}\n${b.series}`)).map((b) => b.slug).join());
  check('series.json places known books: Triax is Rifts World Book 5, Wormwood Dimension Book 1, Bionics Sourcebook 5, Old Ones Palladium Fantasy book 2, Aliens Unlimited a Heroes Unlimited supplement',
    bySlug.triax?.series === 'World Books' && bySlug.triax.number === 5 && bySlug.triax.short === 'Triax and the NGR'
      && bySlug.ww?.series === 'Dimension Books' && bySlug.ww.number === 1
      && bySlug.bionics?.series === 'Sourcebooks' && bySlug.bionics.number === 5
      && bySlug['old-ones']?.system === 'Palladium Fantasy' && bySlug['old-ones'].number === 2
      && bySlug['aliens-unlimited']?.system === 'Heroes Unlimited' && bySlug['aliens-unlimited'].series === 'Supplements',
    JSON.stringify(['triax', 'ww', 'bionics', 'old-ones', 'aliens-unlimited'].map((s) => [bySlug[s]?.series, bySlug[s]?.number])));
  const worldBooks = list.books.filter((b) => b.series === 'World Books').map((b) => b.number);
  check('the World Books are listed in number order, 2 before 10',
    worldBooks.length > 10 && worldBooks.every((x, i) => i === 0 || worldBooks[i - 1] < x), worldBooks.join());
  const why = stale('palladium');
  check('apps/sourcebooks/palladium/books.json is a fresh build (run node scripts/sourcebooks.mjs after a book PR moves a survey)',
    why === null, why || '');
  const manifest = JSON.parse(readFileSync(join(repoRoot, 'apps', 'manifest.json'), 'utf8'));
  const tile = manifest.apps.find((a) => a.slug === 'sourcebooks/palladium');
  check('the hub has a live Sourcebooks tile in the Palladium section',
    tile?.status === 'live' && tile.group === 'palladium' && /^<svg /.test(tile.icon || ''), JSON.stringify(tile?.group));
}
