// The codex, one section per request.
//
// Part of regression.mjs step [3/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { loadNotBooks, loadBookRegistry } from '../../../../scripts/books-lib.mjs';
import { normalizeBookTitle } from '../../js/book-title.js';

export async function codexChecks({ check, api, apiAs, BASE, items, catalogs }) {
// The codex: four catalogs WITH their description text and stat blocks, for
// everything a character does NOT hold. Its own route rather than a wider
// /catalogs, because that payload is paid on every wizard boot and every sheet
// load. See docs/plans/20-power-descriptions.md.
//
// ONE SECTION PER REQUEST since gear and vessels joined it: all four in one
// response is 261 KB gzipped against a 25 KB boot payload, so the page fetches
// a section when its tab is first opened. `section` is required.
{
  const spells = await api('GET', '/codex?section=spells');
  check('/codex answers on a database built only from schema.sql',
    spells.status === 200, spells.body);
  check('and carries the spell catalog whole',
    (spells.body.spells || []).length === catalogs.body.spells.length,
    `${(spells.body.spells || []).length}/${catalogs.body.spells.length} spells`);
  // The whole reason the route exists: the fields /catalogs deliberately omits.
  check('with the description and stat-block fields /catalogs leaves out',
    ['description', 'range', 'duration', 'saving_throw', 'casting_time']
      .every((f) => f in (spells.body.spells?.[0] || {})),
    Object.keys(spells.body.spells?.[0] || {}).join(', '));

  const psionics = await api('GET', '/codex?section=psionics');
  check('the psionics section carries that catalog whole',
    (psionics.body.psionics || []).length === catalogs.body.psionics.length,
    `${(psionics.body.psionics || []).length}/${catalogs.body.psionics.length} psionics`);

  const gear = await api('GET', '/codex?section=gear');
  check('the gear section carries the gear catalog whole',
    gear.status === 200 && (gear.body.gear || []).length === items.body.items.length,
    `${(gear.body.gear || []).length}/${items.body.items.length} gear`);
  check('and the stat block /items deliberately leaves out of the picker',
    ['damage', 'payload', 'rate_of_fire', 'ar', 'sdc', 'mdc', 'description']
      .every((f) => f in (gear.body.gear?.[0] || {})),
    Object.keys(gear.body.gear?.[0] || {}).join(', '));

  // Vessels are THREE tables and arrive nested, which is the shape that makes
  // them renderable at all: M.D.C. by location and a numbered weapon list
  // cannot live in a column, and a client should not have to regroup them.
  const vehicles = await api('GET', '/codex?section=vehicles');
  check('the vessels section answers', vehicles.status === 200, vehicles.body);
  check('and nests locations and weapons inside their vessel',
    (vehicles.body.vehicles || []).every((v) => Array.isArray(v.locations) && Array.isArray(v.weapons)),
    'a vessel came back without its two child arrays');

  const index = await api('GET', '/codex?section=index');
  check('the index section counts all four catalogs',
    index.status === 200
    && index.body.counts?.spells === catalogs.body.spells.length
    && index.body.counts?.gear === items.body.items.length,
    JSON.stringify(index.body.counts));
  // The Gear tab lists one entry per name (apps/codex/name-groups.js), so its
  // label is a second count. Held against the names the section itself serves,
  // folded the way the page folds them.
  const gearNames = new Set((gear.body.gear || []).map((g) => String(g.name).trim().toLowerCase())).size;
  check('and counts gear names apart from gear rows, for a tab that lists names',
    index.body.counts?.gear_names === gearNames && gearNames > 0 && gearNames <= (gear.body.gear || []).length,
    `index says ${index.body.counts?.gear_names}, the section holds ${gearNames} names in ${(gear.body.gear || []).length} rows`);
  const vesselNames = new Set((vehicles.body.vehicles || []).map((v) => String(v.name).trim().toLowerCase())).size;
  check('and vessel names apart from vessel rows, the same way',
    index.body.counts?.vehicle_names === vesselNames && vesselNames > 0
      && index.body.counts?.vehicles === (vehicles.body.vehicles || []).length,
    `index says ${index.body.counts?.vehicle_names} names and ${index.body.counts?.vehicles} rows, the section holds ${vesselNames} in ${(vehicles.body.vehicles || []).length}`);

  // One book (the Codex's Book menu). The route resolves each row's free-text
  // `source_book` to a registry slug and sends it as `book`, and the page
  // filters on that alone. So a citation the registry does not know is a row
  // on no shelf: it would show only under "No book recorded", beside the rows
  // that honestly have none. Held here against every row a clean build makes,
  // which is the only place every data script's spelling is in one database.
  {
    const notBooks = loadNotBooks().map(normalizeBookTitle);
    const have = { spells, psionics, gear, vehicles };
    const lists = ['spells', 'psionics', 'gear', 'vehicles', 'skills', 'classes', 'talents',
      'super-abilities', 'notables', 'creatures', 'bio-e'];
    const listed = new Set((index.body.books || []).map((b) => b.slug));
    const keyless = [], unknown = [], unlisted = [];
    // What each tab lists under each book, folded from the rows as the page
    // folds them: a row per row, but one entry per NAME for Gear and Vessels.
    const NAMED = { gear: 'gear_names', vehicles: 'vehicle_names' };
    const shelf = {};
    let seen = 0, filed = 0;
    for (const id of lists) {
      const res = have[id] || await api('GET', `/codex?section=${id}`);
      const mine = shelf[NAMED[id] || id] = {};
      for (const r of res.body?.[id] || []) {
        (mine[r.book || '-'] ||= new Set()).add(NAMED[id] ? String(r.name).trim().toLowerCase() : seen);
        seen++;
        if (!('book' in r)) { keyless.push(`${id}: ${r.name}`); continue; }
        if (r.book) { filed++; if (!listed.has(r.book)) unlisted.push(`${id}: ${r.book}`); continue; }
        const cited = normalizeBookTitle(r.source_book);
        if (cited && !notBooks.includes(cited)) unknown.push(`${id}: ${r.name} cites "${r.source_book}"`);
      }
    }
    check('every row of every codex list section says which book it is from',
      seen > 1000 && filed > 1000 && keyless.length === 0,
      `${seen} rows, ${filed} filed under a book; no book key on: ${keyless.slice(0, 5).join('; ')}`);
    check('and no row cites a book the registry does not know',
      unknown.length === 0,
      `${unknown.length}: ${unknown.slice(0, 8).join('; ')} - add the spelling to scripts/books.json, then run node scripts/book-registry-module.mjs`);
    check('and the index lists every book a row is filed under, by slug and title',
      listed.size === Object.keys(loadBookRegistry()).length && unlisted.length === 0
        && (index.body.books || []).every((b) => b.slug && b.title),
      `${listed.size} books listed; not among them: ${[...new Set(unlisted)].join(', ')}`);

    // One book's count for every tab (the Codex's tab labels, once a book is
    // picked). The route counts in SQL by citation and folds to slugs; the
    // page, once a tab is open, counts the rows it was sent. Two routes to one
    // number, so they are held to each other here: every tab, every book, and
    // "-" for the rows with no book recorded.
    const perBook = await api('GET', '/codex?section=book-counts');
    const byTab = perBook.body?.['book-counts'] || {};
    const off = [], short = [];
    for (const [key, books] of Object.entries(shelf)) {
      const got = byTab[key] || {};
      for (const b of new Set([...Object.keys(books), ...Object.keys(got)])) {
        if ((books[b]?.size || 0) !== (got[b] || 0)) off.push(`${key}/${b}: the section lists ${books[b]?.size || 0}, book-counts says ${got[b] || 0}`);
      }
      // Every entry is under exactly one book or under "-", so a tab's books
      // add up to the tab. A NAME two books print is listed under each, so
      // the two name tabs add up to at least their names and at most their rows.
      const sum = Object.values(got).reduce((a, n) => a + n, 0);
      const total = index.body.counts?.[key];
      const rows = NAMED.gear === key ? index.body.counts?.gear : NAMED.vehicles === key ? index.body.counts?.vehicles : total;
      if (!(sum >= total && sum <= rows)) short.push(`${key}: its books add up to ${sum}, the index counts ${total}${rows === total ? '' : ` names in ${rows} rows`}`);
    }
    check('book-counts gives each tab the entries the tab lists under each book',
      perBook.status === 200 && Object.keys(shelf).length === 11 && Object.keys(byTab).length === 11 && off.length === 0,
      `${perBook.status}; ${off.length} differ: ${off.slice(0, 8).join('; ')}`);
    check('and each tab\'s books add up to the tab\'s total in the index',
      perBook.status === 200 && short.length === 0, short.join('; '));
  }

  // A section is REQUIRED. The bare route used to serve spells and psionics
  // together; serving one of them by default would be a second contract to keep
  // working, and silently serving the wrong catalog is worse than a 400.
  const bare = await api('GET', '/codex');
  check('a request with no section is refused rather than defaulted',
    bare.status === 400, bare.status);
  const bogus = await api('GET', '/codex?section=wands');
  check('and an unknown section is refused by name', bogus.status === 400
    && Array.isArray(bogus.body.sections), JSON.stringify(bogus.body));

  // A player, not an admin. `catalogs/rows` is requireAdmin because it WRITES;
  // this one only reads, and a codex only an admin can open is no codex.
  const asPlayer = await apiAs('stranger@example.com', 'GET', '/codex?section=spells');
  check('any authenticated friend can read it, not just an admin',
    asPlayer.status === 200, asPlayer.status);
  const rowsAsPlayer = await apiAs('stranger@example.com', 'GET', '/catalogs/rows?catalog=spells');
  check('while the editor route it replaces stays admin-only',
    rowsAsPlayer.status === 403, rowsAsPlayer.status);

  const firstHit = await fetch(`${BASE}/codex?section=spells`);
  const tag = firstHit.headers.get('ETag');
  check('/codex sends a validator', !!tag, 'no ETag header');
  const again = await fetch(`${BASE}/codex?section=spells`,
    { headers: { 'If-None-Match': tag || '' } });
  check('and a second visit revalidates to a 304', again.status === 304, again.status);

  // The section is IN the tag. Prove it by making the wrong one fail: a Gear
  // request carrying the Spells tag must serve a body, not a 304. Two sections
  // that serialised identically would otherwise revalidate into each other,
  // which is exactly what two EMPTY catalogs do on a fresh database.
  const crossed = await fetch(`${BASE}/codex?section=gear`,
    { headers: { 'If-None-Match': tag || '' } });
  check("and one section's validator does not satisfy another",
    crossed.status === 200, crossed.status);
}
}
