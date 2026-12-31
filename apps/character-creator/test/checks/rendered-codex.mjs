// The codex, and the tabs helper it shares with the campaign page.
//
// Lifted out of rendered-ui.mjs whole on 2026-12-31.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { appDir, repoRoot, check, section, wantSection, appPath } from '../harness.mjs';
import { printCss, functionBody } from './rendered-ui.mjs';

const SECTIONS = [
  'The codex',
  'One tabs helper: roles, ids, roving tabindex and arrow keys',
  'Campaign and codex tabs: the helper, aria-controls to a drawn panel',
  'The codex keeps focus and the caret across a redraw, and Back shows the default section',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  // ---------- The codex ----------
  // Plan 20's second half, widened: every spell, power, item and vessel with
  // its text, for the ones a character does NOT hold. A seventh page, read-only
  // by construction.
  section('The codex');
  {
    const html = readFileSync(appPath('codex.html'), 'utf8');
    const js = readFileSync(appPath('codex.js'), 'utf8');
    const css = readFileSync(join(appDir, 'styles.css'), 'utf8');
    const sheetHtml = readFileSync(appPath('sheet.html'), 'utf8');
    const wizardHtml = readFileSync(join(appDir, 'index.html'), 'utf8');
    const sheet = readFileSync(appPath('sheet.js'), 'utf8');

    check('the page exists and loads its script',
      /src="codex\.js"/.test(html) && /js\/api\.js/.test(html), 'codex.html does not load codex.js');

    // Read-only is the security posture AND the reason it can be a player page
    // at all: there is no write path to get wrong. Asserted against the file
    // rather than trusted, because adding one would be a one-line change.
    check('it is read-only by construction',
      !/method:\s*'(POST|PATCH|PUT|DELETE)'/i.test(js) && !/jsonReq\(/.test(js),
      'codex.js has grown a write path; it is served to every authenticated player');
    check('and it asks for its own route, not the boot payload',
      /api\('codex\?section=/.test(js) && !/api\('catalogs'\)/.test(js),
      'the codex is loading /catalogs, which is the payload plan 20 kept it out of');
    // A SECTION, not the whole route. The bare `/codex` used to serve spells
    // and psionics together; gear and vessels made that a 261 KB fetch before
    // the page paints, against a 25 KB boot payload, so each catalog is asked
    // for when its tab is first opened. A page that reverted to one fetch would
    // still pass the check above.
    check('and it fetches one section at a time, not the whole codex',
      !/api\('codex'\)/.test(js) && /section=' \+ encodeURIComponent/.test(js),
      'codex.js is asking for the whole codex in one request again');
    // Plan 22 D1. Super abilities were 323 KB gzipped with their text
    // (production, 2026-09-17), so the list travels without it and ONE entry's
    // is fetched when its row opens. regression.mjs holds the endpoint to that;
    // this holds the page to asking by name, ENCODED - 16 of the 364 names
    // carry an ampersand (production, 2026-09-17), and an unencoded one asks
    // for "Generate Fog " and gets a 404 that reads like missing data.
    // A link to ONE entry (#spells/<key>): the sheet builds these, so the
    // encoding and the lower-casing are a contract between two files, not a
    // detail of one. 378 spell names carry a colon and some an apostrophe;
    // an unencoded or case-sensitive key is a link that lands on nothing.
    check('a link can name one entry, encoded and matched case-insensitively',
      /function entryHash\(secId, key\)[\s\S]{0,120}encodeURIComponent\(key\)/.test(js)
        && /decodeURIComponent\([^)]*\)\)\.toLowerCase\(\)/.test(js)
        && /addEventListener\('hashchange', applyHash\)/.test(js),
      'codex.js no longer opens #<section>/<key> links the sheet relies on');
    check('and a link to an entry that is not there says so',
      /S\.missing = want\.slice/.test(js) && /has no entry by that name/.test(js),
      'a broken entry link would land on the top of the list as if it had worked');
    // Sort and group (plan PR 4). The group menu is each section's own META
    // line, so a new section inherits it; the sort keeps missing numbers LAST
    // in either order, since "no price" is not the cheapest item; and the
    // whole narrowing rides in the query string, so a filtered view is a link.
    check('the list can be narrowed to one group and sorted, and says so in its address',
      /if \(group && !groupsOf\(sec, r\)\.includes\(group\)\) return false/.test(js)
        && /return sec\.groups \? sec\.groups\(r\) : \[sec\.meta\(r\)\]/.test(js)
        && /return sortRows\(sec, rows\)/.test(js)
        && /x == null \? 1 : -1/.test(js)
        && /new URLSearchParams\(location\.search\)/.test(js)
        && /history\.replaceState\(null, '', location\.pathname \+ \(qs \?/.test(js),
      'codex.js lost its group filter, its sort, or the query string that makes a filtered view a link');
    // Gear lists one entry per NAME with every book inside it. Run, not read:
    // the fold has no DOM in it so that this can call it. The rows are the
    // shapes production holds - a name three books print in two spellings, a
    // name two books file under different categories, and a slug that sorts
    // after its entry's key, which is the one a sheet link is likeliest to
    // carry.
    {
      const mod = { exports: {} };
      new Function('module', 'window', readFileSync(join(appDir, '..', 'codex', 'name-groups.js'), 'utf8'))(mod, undefined);
      const G = mod.exports;
      const rows = [
        { slug: 'espandon', name: '2-Handed Espandon', system: 'palladium-fantasy', category: 'weapon', cost: 60, source_book: 'Palladium RPG Main Book p.271', description: 'pf' },
        { slug: 'lantern', name: 'Lantern', system: 'rifts', category: 'gear', cost: 5, source_book: 'Rifts Ultimate Edition p.262' },
        { slug: '2-handed-espandon-nb', name: '2-handed Espandon ', system: 'nightbane', category: 'weapon', cost: 460, source_book: 'Nightbane RPG p.205' },
        { slug: 'eggshell-bomb', name: 'Eggshell Bomb', system: 'heroes-unlimited', category: 'gear', cost: 5, source_book: 'Revised Heroes Unlimited p.197' },
        { slug: 'eggshell-bomb-rifts', name: 'Eggshell Bomb', system: 'rifts', category: 'weapon', cost: 35, source_book: 'Rifts World Book 8: Japan p.54' },
      ];
      const groups = G.fold(rows);
      const esp = groups.find((g) => g.slugs.includes('espandon'));
      check('gear is listed once per name, whatever the case, with every book inside',
        groups.length === 3 && esp?.printings.length === 2
          && groups.reduce((n, g) => n + g.printings.length, 0) === rows.length,
        JSON.stringify(groups.map((g) => [g.name, g.slugs])));
      check('and a name two books file under different categories is still one entry',
        groups.find((g) => g.name === 'Eggshell Bomb')?.printings.length === 2);
      check('any printing\'s slug opens its entry, not only the first',
        !!esp && G.resolve(groups, 'espandon') === esp.key
          && G.resolve(groups, '2-Handed-Espandon-NB') === esp.key
          && G.resolve(groups, 'no-such-slug') === null,
        `key ${esp?.key}`);
      const pf = esp && G.narrow(esp, 'palladium-fantasy');
      check('a system filter narrows an entry to that game\'s books and keeps its key',
        pf?.printings.length === 1 && pf.printings[0].slug === 'espandon' && pf.key === esp.key
          && G.narrow(esp, 'rifts') === null && G.narrow(esp, '') === esp,
        JSON.stringify(pf && [pf.key, pf.slugs]));
      check('the page loads the fold before the script that calls it, and asks it for gear',
        /src="name-groups\.js"[\s\S]*src="codex\.js"/.test(html)
          && /fold: \(rows\) => NameGroups\.fold\(rows\)/.test(js)
          && /sec\.fold \? sec\.fold\(res\[id\] \|\| \[\]\)/.test(js),
        'codex.html no longer loads name-groups.js first, or the gear section stopped folding its rows');
      // Vessels fold the same way. The two sections must not share a holdings
      // bucket: a book line's "yours" reads the section it is drawn in.
      check('vessels are listed once per name too, through the same fold',
        (js.match(/fold: \(rows\) => NameGroups\.fold\(rows\)/g) || []).length === 2
          && /countKey: 'vehicle_names'/.test(js)
          && /const VESSEL_LINES = \{ sec: 'vehicles'/.test(js) && /const GEAR_LINES = \{ sec: 'gear'/.test(js)
          && /S\.holdings\?\.holds\?\.\[lines\.sec\]/.test(js),
        'the Vessels tab stopped folding its rows, or its book lines read gear holdings');
      check('and an entry\'s "yours" reads every printing a character could hold',
        /sec\.keys \? sec\.keys\(r\) : \[sec\.key\(r\)\]/.test(js) && /keys: \(r\) => r\.slugs/.test(js),
        'a character holding the second printing of an item would not mark its entry');
    }
    // A class entry starts a character (plan PR 5). The codex half is a LINK
    // so the page stays read-only; the wizard half must take the class off the
    // address (or a reload starts a second build) and must NOT start over a
    // draft without asking - one draft per person, and a link followed from a
    // reference page is the last thing that should discard a rolled character.
    {
      const wizard = readFileSync(join(appDir, 'app.js'), 'utf8');
      check('a class entry links to the wizard with that class',
        /\/apps\/character-creator\/\?class=\$\{\s*encodeURIComponent\(r\.slug\)\}/.test(js),
        'the codex class entry lost its way into the wizard');
      check('and the wizard takes it, asking first when a draft is waiting',
        /new URLSearchParams\(location\.search\)\.get\('class'\)/.test(wizard)
          && /history\.replaceState\(null, '', location\.pathname \+ location\.hash\)/.test(wizard)
          && /else if \(S\.draftOffer\) S\.classOffer = c;\s*else \{ await startWithClass\(c\); return; \}/.test(wizard),
        'the wizard ignores ?class=, keeps it in the address, or starts over a draft without asking');
    }
    // "Your characters with this" (plan PR 9). One read for the whole page,
    // and a route that cannot be widened: it binds the caller's email and
    // reads NOTHING from the request. regression.mjs asks as a second person;
    // this holds the shape that makes that answer true for every request.
    {
      const holdings = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator', 'me', 'holdings.js'), 'utf8');
      check('the codex asks once which of the reader\'s own characters hold what',
        /api\('me\/holdings'\)/.test(js) && (js.match(/me\/holdings'/g) || []).length === 1
          && /function heldBy\(sec, r\)/.test(js),
        'the codex lost its holdings read, or asks for it more than once');
      check('and that route reads nothing from the request but who is asking',
        !/searchParams|new URL\(request|readJson|params\./.test(holdings)
          && (holdings.match(/player_email = \? AND c\.kind = 'pc'/g) || []).length === 1
          && /\.bind\(email\)/.test(holdings) && !/\.bind\((?!email\))/.test(holdings),
        'me/holdings can be steered by the request, or binds something other than the caller');
    }
    check('and a link to one entry clears whatever narrowing would hide it',
      /S\.system = '';\s*S\.filter = '';\s*S\.group = '';\s*S\.book = '';/.test(js),
      'an entry link can land under a filter that hides the entry it names');

    // One book. The server puts a registry slug on every row (`book`), and the
    // Book menu narrows every tab to it. Run, not read: the three functions
    // take what they read as arguments so they can be cut out and called, with
    // the real fold beside them. The rows are the shapes production holds: a
    // name two books print, a row with no book, and a book with nothing in
    // the tab.
    {
      const mod = { exports: {} };
      new Function('module', 'window', readFileSync(join(appDir, '..', 'codex', 'name-groups.js'), 'utf8'))(mod, undefined);
      const G = mod.exports;
      const cut = ['function booksOf(', 'function byBook(', 'function booksFor('].map((sig) => functionBody(js, sig));
      check('the codex\'s three book functions can be cut out of codex.js', cut.every(Boolean));
      const B = cut.every(Boolean) ? new Function('NO_BOOK',
        cut.map((b) => b + '\n}').join('\n') + '\nreturn { booksOf, byBook, booksFor };')('-') : null;
      const titles = { rue: 'Rifts Ultimate Edition', 'new-west': 'Rifts World Book 14: New West', japan: 'Rifts World Book 8: Japan' };
      const plain = { id: 'spells' };
      const spells = [
        { name: 'Armor of Ithan', book: 'rue' }, { name: 'Fire Bolt', book: 'rue' },
        { name: 'Gunslinger\'s Luck', book: 'new-west' }, { name: 'Homebrew', book: null },
      ];
      const one = B?.byBook(plain, spells, 'rue') || [];
      check('picking a book leaves only that book\'s rows',
        one.length === 2 && one.every((r) => r.book === 'rue')
          && B.byBook(plain, spells, '').length === 4
          && B.byBook(plain, spells, 'japan').length === 0,
        JSON.stringify(one.map((r) => r.name)));
      check('and the last choice is the rows with no book recorded',
        B?.byBook(plain, spells, '-').map((r) => r.name).join() === 'Homebrew');

      const folded = { id: 'gear', narrowBook: (r, book) => G.narrowBook(r, book, '-') };
      const gear = G.fold([
        { slug: 'ca-1', name: 'CA-1 Heavy Dead Boy Armor', cost: 100000, source_book: 'Rifts Ultimate Edition p.261', book: 'rue' },
        { slug: 'ca-1-nw', name: 'CA-1 Heavy Dead Boy Armor', cost: 150000, source_book: 'Rifts World Book 14: New West p.178', book: 'new-west' },
        { slug: 'lasso', name: 'Lasso', cost: 20, source_book: 'Rifts World Book 14: New West p.180', book: 'new-west' },
        { slug: 'rope', name: 'Rope', cost: 5, source_book: null, book: null },
      ]);
      const suit = gear.find((g) => g.slugs.includes('ca-1'));
      const nw = B?.byBook(folded, gear, 'new-west') || [];
      const nwSuit = nw.find((g) => g.name === suit?.name);
      check('an entry two books print narrows to the picked book\'s line and keeps its key',
        nw.length === 2 && nwSuit?.printings.length === 1 && nwSuit.printings[0].slug === 'ca-1-nw'
          && nwSuit.key === suit.key && suit.printings.length === 2,
        JSON.stringify(nw.map((g) => [g.name, g.slugs])));
      check('and an entry none of whose books is picked is gone, not kept whole',
        B?.byBook(folded, gear, 'rue').length === 1 && B.byBook(folded, gear, '-')[0]?.name === 'Rope');

      const menu = B?.booksFor(folded, gear, titles, 'japan') || [];
      check('the menu lists each book the tab holds by title with its entries, the picked book even at none, and no book last',
        JSON.stringify(menu) === JSON.stringify([
          ['rue', 'Rifts Ultimate Edition', 1], ['japan', 'Rifts World Book 8: Japan', 0],
          ['new-west', 'Rifts World Book 14: New West', 2], ['-', 'No book recorded', 1]]),
        JSON.stringify(menu));

      check('the book is a menu in the toolbar, read by the one change handler',
        /<select id="codex-book" aria-label="Only one book">/.test(js)
          && /'codex-book': 'book'/.test(js)
          && /const all = shelved\(sec, rowsFor\(S\.tab\), S\.system, S\.book\);/.test(js)
          && (js.match(/narrowBook: \(r, book\) => NameGroups\.narrowBook\(r, book, NO_BOOK\)/g) || []).length === 2,
        'codex.js lost its Book menu, stopped filtering by it, or one folded section no longer narrows by book');
      // It stays across tabs, as the system does, and rides in the address.
      const tabBody = functionBody(js, 'function selectTab(') || '';
      check('the picked book is in the address, survives a change of tab, and a tab without it says so by name',
        /if \(S\.book\) p\.set\('book', S\.book\);/.test(js)
          && /S\.book = \/\^\[a-z0-9-\]\+\$\/\.test\(book\) \? book : '';/.test(js)
          && /S\.group = '';/.test(tabBody) && !/S\.book\s*=/.test(tabBody)
          && /Nothing from \$\{escHtml\(picked\[1\]\)\} in \$\{escHtml\(sec\.label\)\}\./.test(js),
        'the book filter is not a link, is dropped on a tab change, or an empty tab no longer names the book');
    }

    // The tab labels under a picked book. Run, not read: tabCount and shelved
    // take what they read as arguments, as the three above do. The cases are
    // the label's four sources: the tab's own rows, the server's figure for
    // the book, the whole-tab count when neither is here, and the loaded rows
    // winning when a system is picked too.
    {
      const mod = { exports: {} };
      new Function('module', 'window', readFileSync(join(appDir, '..', 'codex', 'name-groups.js'), 'utf8'))(mod, undefined);
      const G = mod.exports;
      const cut = ['function booksOf(', 'function byBook(', 'function shelved(', 'function tabCount(']
        .map((sig) => functionBody(js, sig));
      check('the codex\'s tab count can be cut out of codex.js', cut.every(Boolean));
      const T = cut.every(Boolean) ? new Function('NO_BOOK',
        cut.map((b) => b + '\n}').join('\n') + '\nreturn tabCount;')('-') : null;
      const spellsTab = { id: 'spells' };
      const gearTab = { id: 'gear', countKey: 'gear_names',
        narrow: (r, system) => G.narrow(r, system), narrowBook: (r, book) => G.narrowBook(r, book, '-') };
      const counts = { spells: 40, gear: 9, gear_names: 7 };
      const perBook = { spells: { rue: 12, '-': 1 }, gear_names: { rue: 3, 'new-west': 2 } };
      const spells = [
        { name: 'Armor of Ithan', book: 'rue', system: 'rifts' }, { name: 'Fire Bolt', book: 'rue', system: 'palladium-fantasy' },
        { name: 'Gunslinger\'s Luck', book: 'new-west', system: 'rifts' }, { name: 'Homebrew', book: null, system: null },
      ];
      const gear = G.fold([
        { slug: 'ca-1', name: 'CA-1 Heavy Dead Boy Armor', system: 'rifts', source_book: 'Rifts Ultimate Edition p.261', book: 'rue' },
        { slug: 'ca-1-nw', name: 'CA-1 Heavy Dead Boy Armor', system: 'rifts', source_book: 'Rifts World Book 14: New West p.178', book: 'new-west' },
        { slug: 'lasso', name: 'Lasso', system: 'rifts', source_book: 'Rifts World Book 14: New West p.180', book: 'new-west' },
      ]);
      const say = (...a) => { const c = T?.(...a); return c ? `${c.n}${c.none ? ' none' : ''}` : 'no tabCount'; };
      const all = [say(spellsTab, null, counts, perBook, '', ''), say(gearTab, null, counts, perBook, '', ''),
        say(spellsTab, spells, counts, perBook, '', 'rifts'), say(gearTab, gear, counts, perBook, '', '')];
      check('with every book showing a tab is labelled as before: the index\'s count, then the entries it lists',
        all.join() === '40,7,4,2', all.join());
      const unopened = [say(spellsTab, null, counts, perBook, 'rue', ''), say(gearTab, null, counts, perBook, 'new-west', ''),
        say(spellsTab, null, counts, perBook, '-', ''), say(spellsTab, null, counts, perBook, 'new-west', ''),
        say(gearTab, null, counts, perBook, '-', '')];
      check('with a book picked an unopened tab says that book\'s count, by the tab\'s own count key, and none is marked',
        unopened.join() === '12,2,1,0 none,0 none', unopened.join());
      const opened = [say(spellsTab, spells, counts, perBook, 'rue', ''), say(gearTab, gear, counts, perBook, 'new-west', ''),
        say(gearTab, gear, counts, perBook, 'rue', ''), say(spellsTab, spells, counts, perBook, 'japan', ''),
        say(spellsTab, spells, counts, null, '-', '')];
      check('an opened tab counts the entries it lists under the book, whatever the server said',
        opened.join() === '2,2,1,0 none,1', opened.join());
      check('and under the system too, so the label is the list\'s own starting count',
        say(spellsTab, spells, counts, perBook, 'rue', 'rifts') === '1'
          && say(spellsTab, spells, counts, perBook, 'new-west', 'palladium-fantasy') === '0 none');
      check('until the per-book counts arrive an unopened tab keeps its whole count and is not dimmed',
        say(spellsTab, null, counts, null, 'rue', '') === '40' && say(spellsTab, null, null, null, 'rue', '') === 'null',
        say(spellsTab, null, counts, null, 'rue', ''));

      const strip = functionBody(js, 'function tabsHtml(') || '';
      const drawn = functionBody(js, 'function render(') || '';
      const route = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator', 'codex.js'), 'utf8');
      check('the strip draws that count on every tab and dims a tab with none, and a picked book fetches the counts once',
        /const \{ n, none \} = tabCount\(s, S\.rows\[s\.id\], S\.counts, S\.bookCounts, S\.book, S\.system\);/.test(strip)
          && /\$\{none \? ' tab-none' : ''\}/.test(strip)
          && /if \(S\.book\) loadBookCounts\(\);/.test(drawn)
          && /if \(S\.bookCountsAsked\) return;\s*S\.bookCountsAsked = true;/.test(js)
          && /api\('codex\?section=book-counts'\)/.test(js)
          && /'book-counts': async \(env\) =>/.test(route),
        'the tab strip no longer reads tabCount, lost its dimmed class, or the counts are not fetched (or fetched on every render)');
      check('a dimmed tab is still shown and clickable, and its label keeps a text colour of its own',
        /^\.codex-tabs \.tab\.tab-none:not\(\.on\) \{ color: var\(--text-muted\); \}/m.test(css)
          && !/\.tab-none[^{]*\{[^}]*(display:\s*none|pointer-events|opacity|visibility)/.test(css)
          && !/disabled/.test(strip),
        'styles.css hides or disables a .tab-none tab, or fades it by opacity, which takes its contrast with it');
    }

    // The server half. Every list section's rows go through withBook, which is
    // where `book` is put on; regression.mjs asks the running route and holds
    // every citation in a clean build to the registry. This holds the shape.
    {
      const route = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator', 'codex.js'), 'utf8')
        .replace(/\r\n/g, '\n');
      const lists = ['spells', 'psionics', 'gear', 'skills', 'classes', 'talents', '\'super-abilities\'',
        'notables', 'creatures', '\'bio-e\'', 'vehicles'];
      const bare = lists.filter((id) => {
        const at = route.indexOf(`\n  ${id}: async (env) =>`);
        if (at < 0) return true;
        const next = route.indexOf('\n  },\n', at) < 0 ? route.length : route.indexOf('\n  },\n', at);
        const end = route.indexOf('\n  }),\n', at);
        const body = route.slice(at, Math.min(...[next, end].filter((n) => n > at)));
        return !/withBook\(/.test(body);
      });
      check('every list section of the route puts a book on its rows, and the index lists the books',
        bare.length === 0 && /books: BOOK_LIST,/.test(route)
          && /const bookOf = bookLookup\(BOOKS, NOT_BOOKS\);/.test(route),
        'no withBook in: ' + bare.join(', '));
    }
    // Splicers' Bio-E enhancements (migration 101). Run, not read: the cost
    // line and the names are the page's, cut out of codex.js. regression.mjs
    // holds the route's half: the group order and slugs resolved to names.
    {
      const cut = ['function bioECost(', 'function bioENames('].map((sig) => functionBody(js, sig));
      check('the codex\'s Bio-E cost and name lines can be cut out of codex.js', cut.every(Boolean));
      const B = cut.every(Boolean)
        ? new Function(cut.map((b) => b + '\n}').join('\n') + '\nreturn { bioECost, bioENames };')() : null;
      const costs = B ? [B.bioECost({ cost: 10, step_cost: 5, cap: 3 }), B.bioECost({ cost: 20, step_cost: 10, cap: null }),
        B.bioECost({ cost: 15, step_cost: null, cap: 2 }), B.bioECost({ cost: 30, step_cost: null, cap: null })] : [];
      check('a Bio-E entry prints its cost as "cost (+step each, max cap)", each part only when the book prints it',
        costs.join('|') === '10 Bio-E (+5 each, max 3)|20 Bio-E (+10 each)|15 Bio-E (max 2)|30 Bio-E', costs.join('|'));
      const names = B ? B.bioENames([{ slug: 'a', name: 'Bio-Armor' }, { slug: 'gone', name: null }]) : '';
      check('and shows what it requires and replaces by name, never passing a slug off as one',
        names === 'Bio-Armor, gone (not in the catalog)', names);
      const sec = (js.replace(/\r\n/g, '\n').match(/\n  \{\n    id: 'bio-e',[\s\S]*?\n  \},\n/) || [''])[0];
      check('and the Bio-E tab prints that cost and those names, grouped by the book\'s group',
        /cost: \(r\) => bioECost\(r\)/.test(sec) && /meta: \(r\) => BIO_E_GROUP\[r\.grp\]/.test(sec)
          && /\['Requires', bioENames\(r\.requires\)\]/.test(sec) && /\['Replaces', bioENames\(/.test(sec),
        'the bio-e section of codex.js no longer prints bioECost, its group, or requires/replaces by name');
    }
    check('and a super ability\'s text is asked for one entry at a time, its name encoded',
      /'codex\?section=super-ability&name=' \+ encodeURIComponent\(r\.name\)/.test(js),
      'codex.js no longer fetches a super ability by encoded name');

    // THE TRAP: .tabbar is display:none above 820px, because the SHEET's tabs
    // are a narrow-screen affordance. Reusing the class without this rule makes
    // the codex's tabs vanish on a desktop, which is where you browse a codex.
    check('its tabs survive at desktop width',
      /^\.tabbar\.codex-tabs \{[^}]*\bdisplay: flex;/m.test(css),
      '.tabbar is display:none above 820px and the codex would show no tabs there');

    // Plan 22. `.tabbar` wraps only under 620px, and seven tabs need 759px: at
    // a 768px tablet the strip is 706, so the last tab sat behind a horizontal
    // scrollbar. Measured in a browser 2026-09-17; this only pins the rule that
    // fixed it, and a text check cannot tell you the bar still fits - look.
    check('and wrap at every width, so a tablet cannot scroll one out of sight',
      /^\.tabbar\.codex-tabs \{[^}]*\bflex-wrap: wrap;/m.test(css),
      'above 620px the codex tab bar scrolls sideways again and hides its last tab');

    // Same lesson as .power-toggle on the sheet: the shared print block hides
    // every button, and the codex row IS a button. A codex is a reference
    // document, so unlike the sheet it prints its prose.
    check('and its rows print, being a reference document',
      /\.codex-head \{ display: grid !important;/.test(printCss(css)),
      'the blanket button rule leaves the printed codex as stat blocks with no names');

    check('the sheet points at it from the powers tab',
      /\/apps\/codex\//.test(sheet), 'nothing on the sheet mentions the codex');
    // And from each thing it holds, to that thing's own entry. The key rule is
    // the codex's (encoded, lower-cased); a sheet that built it differently
    // would link every spell with a capital letter to "no entry by that name".
    check('and each held skill, power, item and vessel links to its own entry',
      /encodeURIComponent\(String\(key\)\.toLowerCase\(\)\)/.test(sheet)
        && /codexLink\('skills', s\.name/.test(sheet)
        && /codexLink\(POWER_SECTION\[kind\], p\.name/.test(sheet)
        && /codexLink\('gear', it\.item_slug/.test(sheet)
        && /codexLink\('vehicles', v\.vehicle_slug/.test(sheet),
      'a row on the sheet has lost its link into the codex');
    // Every power kind the sheet files must name a codex section, or its
    // link silently renders nothing.
    check('and every power kind the sheet sorts has a codex section to link to',
      ['spell', 'psionic', 'super', 'talent'].every((k) =>
        new RegExp(`POWER_SECTION = \\{[^}]*\\b${k}: '`).test(sheet))
        // A Martial Art Power (plan sys-04 row 11) is sorted and has no codex
        // section yet, so its row carries no link: named here, not missed.
        && /const KIND_ORDER = \{ spell: 0, psionic: 1, super: 2, talent: 3, martial_art: 4 \}/.test(sheet)
        && !/POWER_SECTION = \{[^}]*\bmartial_art:/.test(sheet),
      'a power kind has no codex section, or the sheet sorts a kind this check does not know');
    // This pinned a literal `codex.html` anchor in both headers until the app
    // switcher replaced every page's ad-hoc links (shared/js/appnav.js). What
    // the check was ever FOR is that neither page leaves the codex reachable
    // only by typing a URL, so it now asks for the switcher that carries it -
    // the rule, not the markup that used to satisfy it.
    const nav = readFileSync(join(repoRoot, 'shared', 'js', 'appnav.js'), 'utf8');
    check('and both pages carry the switcher that reaches it',
      /data-appnav/.test(sheetHtml) && /data-appnav/.test(wizardHtml)
        && /appnav\.js/.test(sheetHtml) && /appnav\.js/.test(wizardHtml)
        && /codex: '\/apps\/codex\/'/.test(nav),
      'the codex is reachable only by typing the URL');
  }

  // ---------- One tabs helper (creator retro row 20, 2026-10-27) ----------
  // The sheet's strip had role="tablist", role="tab" and aria-selected, and
  // nothing else of the pattern: no ids, no aria-controls, panels that were a
  // class and no role, every tab a Tab stop, and ArrowRight on a focused tab
  // did nothing (reproduced in a 600px frame on a local server). js/tabs.js
  // now carries the pattern for any page; the sheet is the first to load it.
  //
  // RUN, not matched: the real tabs.js over a stand-in list, tabs and panels.
  section('One tabs helper: roles, ids, roving tabindex and arrow keys');
  {
    const src = readFileSync(join(appDir, 'js', 'tabs.js'), 'utf8');
    const el = (doc, name) => {
      const attrs = new Map(); const on = {};
      return {
        name, attrs,
        setAttribute: (a, v) => attrs.set(a, String(v)),
        getAttribute: (a) => (attrs.has(a) ? attrs.get(a) : null),
        removeAttribute: (a) => attrs.delete(a),
        get id() { return attrs.get('id') || ''; },
        addEventListener: (type, h) => { (on[type] ||= []).push(h); },
        fire: (type, ev) => (on[type] || []).forEach((h) => h(ev)),
        handlers: (type) => (on[type] || []).length,
        focus() { doc.active = this; },
        contains(x) { return x === this; },
      };
    };
    const g = {};
    new Function('globalThis', src)(g);
    const T = g.tabs;
    check('tabs.js publishes wire, unwire and step', T && ['wire', 'unwire', 'step'].every((f) => typeof T?.[f] === 'function'),
      JSON.stringify(Object.keys(T || {})));

    // The arithmetic alone: wrapping both ways, Home and End, nothing else.
    const n = 6;
    check('ArrowRight from the last tab wraps to the first', T?.step('ArrowRight', 5, n) === 0);
    check('ArrowLeft from the first tab wraps to the last', T?.step('ArrowLeft', 0, n) === 5);
    check('ArrowRight and ArrowLeft move one', T?.step('ArrowRight', 2, n) === 3 && T?.step('ArrowLeft', 2, n) === 1);
    check('Home goes to the first and End to the last', T?.step('Home', 3, n) === 0 && T?.step('End', 1, n) === 5);
    check('any other key is not handled', T?.step('a', 1, n) === -1 && T?.step('ArrowDown', 1, n) === -1);

    // A page: four tabs, the second's panel split in two slices, the last with none.
    if (T) {
      const doc = { active: null };
      const keys = ['a', 'b', 'c', 'd'];
      const list = el(doc, 'list');
      const tabEls = keys.map((k) => { const t = el(doc, 'tab-' + k); t.key = k; return t; });
      const panels = { a: [el(doc, 'pa')], b: [el(doc, 'pb1'), el(doc, 'pb2')], c: [el(doc, 'pc')], d: [] };
      const page = { sel: 'a', selects: [] };
      const opts = {
        prefix: 't', tabs: tabEls, key: (t) => t.key, panel: (k) => panels[k],
        selected: (k) => k === page.sel,
        select: (k) => { page.sel = k; page.selects.push(k); },
      };
      const byId = (id) => [...Object.values(panels).flat(), ...tabEls].find((x) => x.id === id) || null;
      const attr = (x, a) => x.getAttribute(a);
      T.wire(list, opts);
      check('wire: the list is a tablist and each tab a tab with an id',
        attr(list, 'role') === 'tablist' && tabEls.every((t) => attr(t, 'role') === 'tab' && t.id === `t-tab-${t.key}`),
        tabEls.map((t) => t.id).join(','));
      check('and only the selected tab is aria-selected',
        tabEls.map((t) => attr(t, 'aria-selected')).join(',') === 'true,false,false,false');
      check('roving tabindex: the selected tab is the one Tab stop',
        tabEls.map((t) => attr(t, 'tabindex')).join(',') === '0,-1,-1,-1');
      const controls = tabEls.map((t) => attr(t, 'aria-controls'));
      check('aria-controls points at a panel that exists, every slice of it',
        controls[0] === 't-panel-a' && controls[1] === 't-panel-b t-panel-b-2'
          && controls.slice(0, 3).every((c) => c.split(' ').every((id) => byId(id) && attr(byId(id), 'role') === 'tabpanel')),
        JSON.stringify(controls));
      check('and a tab with no panel claims none', controls[3] === null);
      check('each panel is labelled by its own tab',
        Object.entries(panels).every(([k, ps]) => ps.every((p) => attr(p, 'aria-labelledby') === `t-tab-${k}`)));

      const press = (key, from = doc.active) => {
        const ev = { key, target: from, prevented: false, preventDefault() { this.prevented = true; } };
        list.fire('keydown', ev);
        return ev;
      };
      tabEls[0].focus();
      press('ArrowRight');
      check('ArrowRight selects the next tab and moves focus to it',
        page.sel === 'b' && doc.active === tabEls[1] && attr(tabEls[1], 'tabindex') === '0' && attr(tabEls[0], 'tabindex') === '-1',
        JSON.stringify({ sel: page.sel, focus: doc.active?.name }));
      press('End');
      check('End goes to the last tab', page.sel === 'd' && doc.active === tabEls[3]);
      press('ArrowRight');
      check('ArrowRight on the last tab wraps to the first', page.sel === 'a' && doc.active === tabEls[0]);
      press('ArrowLeft');
      check('ArrowLeft on the first tab wraps to the last', page.sel === 'd' && doc.active === tabEls[3]);
      press('Home');
      check('Home goes to the first tab', page.sel === 'a' && doc.active === tabEls[0]);
      const other = press('a');
      check('any other key is left alone', !other.prevented && page.sel === 'a');

      T.wire(list, opts);
      check('wire on every render adds no second key handler', list.handlers('keydown') === 1);

      T.unwire(list, opts);
      check('unwire takes every attribute off the tabs',
        attr(list, 'role') === null && tabEls.every((t) => ['role', 'aria-selected', 'aria-controls', 'tabindex'].every((a) => attr(t, a) === null)));
      check('and off the panels',
        Object.values(panels).flat().every((p) => ['role', 'aria-labelledby', 'tabindex'].every((a) => attr(p, a) === null)));
      const before = page.selects.length;
      tabEls[0].focus();
      const navPress = press('ArrowRight');
      check('and the arrow keys do nothing while unwired', page.selects.length === before && !navPress.prevented);
    }

    // The sheet: wired in tab mode, unwired in nav mode, on every render and
    // on every selection, and the page loads the helper before sheet.js.
    const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
    const wireFn = functionBody(sheet, 'function wireTabs()') || '';
    check('the sheet wires the helper in tab mode and unwires it in nav mode',
      /if \(inTabMode\(\)\) globalThis\.tabs\.wire\(nav, opts\); else globalThis\.tabs\.unwire\(nav, opts\);/.test(wireFn),
      'wireTabs no longer switches on the mode');
    check('and hands it every slice of a panel, not the first',
      /panel: \(tab\) => \[\.\.\.document\.querySelectorAll\(`\.tabpanel\[data-tab="\$\{tab\}"\]`\)\]/.test(wireFn));
    check('and it is called from syncStripMode and from pickTab',
      /wireTabs\(\);/.test(functionBody(sheet, 'function syncStripMode()') || '')
        && /wireTabs\(\);/.test(functionBody(sheet, 'function pickTab(tab)') || ''));
    const html = readFileSync(appPath('sheet.html'), 'utf8');
    const at = (s) => html.indexOf(s);
    check('the sheet page loads tabs.js before sheet.js',
      at('/apps/character-creator/js/tabs.js') > 0 && at('/apps/character-creator/js/tabs.js') < at('src="sheet.js"'));
  }

  // ---------- Campaign and codex tabs use the helper (creator retro row 21, 2026-10-27) ----------
  // Campaign's strip had role="tablist", role="tab" and aria-selected and
  // nothing else; the codex's had no ARIA at all. In both, ArrowRight on a
  // focused tab did nothing (reproduced on a local server). Each page now
  // wires js/tabs.js over a strip and ONE drawn panel, the selected tab's.
  // Both pages redraw the whole strip on a selection, so each hands focus to
  // the new selected tab after the redraw: the helper's own focus() lands on
  // the detached old button.
  section('Campaign and codex tabs: the helper, aria-controls to a drawn panel');
  {
    for (const [name, dir, file, fn, cls] of [
      ['campaign', 'campaign', 'campaign.js', 'function wireCampaignTabs()', 'campaign'],
      ['codex', 'codex', 'codex.js', 'function wireCodexTabs()', 'codex'],
    ]) {
      const js = readFileSync(join(repoRoot, 'apps', dir, file), 'utf8').replace(/\r\n/g, '\n');
      const html = readFileSync(join(repoRoot, 'apps', dir, 'index.html'), 'utf8');
      const at = (s) => html.indexOf(s);
      check(`${name}: the page loads tabs.js before ${file}`,
        at('/apps/character-creator/js/tabs.js') > 0 && at('/apps/character-creator/js/tabs.js') < at(`src="${file}"`));
      const wireFn = functionBody(js, fn) || '';
      check(`${name}: ${fn.slice(9, -2)} wires the helper over the .${cls}-tabs strip`,
        new RegExp(`querySelector\\('\\.${cls}-tabs'\\)`).test(wireFn) && /globalThis\.tabs\.wire\(nav, \{/.test(wireFn),
        `${file} has no ${fn}, or it no longer calls tabs.wire`);
      check(`${name}: the selected tab's aria-controls names the panel render drew`,
        new RegExp(`panel: \\(tab\\) => \\(tab === [DS]\\.tab \\? document\\.querySelector\\('\\.${cls}-tabpanel'\\) : null\\)`).test(wireFn));
      const render = functionBody(js, 'function render()') || '';
      check(`${name}: render draws the panel and wires the strip after it`,
        render.includes(`<div class="${cls}-tabpanel">`)
          && render.indexOf(`<div class="${cls}-tabpanel">`) < render.indexOf(`${fn.slice(9, -2)}();`));
      check(`${name}: focus follows the selection across the redraw`,
        new RegExp(`if \\(refocus\\) document\\.querySelector\\('\\.${cls}-tabs \\[aria-selected="true"\\]'\\)\\?\\.focus\\(\\);`).test(render));
      check(`${name}: the strip writes no role or aria-selected of its own`,
        !/role="tab(list)?"|aria-selected="\$\{/.test(js));
    }
  }

  // ---------- The codex keeps focus and the caret across a redraw (row B15, 2026-12-30) ----------
  // render() replaces #app whole, so whatever had focus is gone after it. It
  // handed focus back to the tab strip alone: a changed menu, an opened row or
  // fold dropped a keyboard user at the top of the document, the filter's caret
  // always went to the end, and Back to the address with no section left the
  // clicked tab showing. codex.js is RUN here, whole, over a page whose
  // innerHTML does what a browser's does: every element inside is replaced, and
  // document.activeElement becomes the body. Without that no check here can fail.
  section('The codex keeps focus and the caret across a redraw, and Back shows the default section');
  {
    const { createContext, runInContext } = await import('node:vm');
    const from = (...p) => readFileSync(join(repoRoot, ...p), 'utf8');
    const SOURCES = [['apps', 'character-creator', 'js', 'traditions.js'],
      ['apps', 'character-creator', 'js', 'tabs.js'], ['apps', 'codex', 'name-groups.js'], ['apps', 'codex', 'codex.js']];
    const escFn = from('shared', 'js', 'ui.js').match(/^function escHtml\([^]*?^}/m)[0];
    const answers = {
      'codex?section=spells': { spells: [
        { name: 'Fireball', level: 4, ppe: 10, source_book: 'Book A' },
        { name: 'Globe of Daylight', level: 1, ppe: 2, source_book: 'Book A' },
        { name: 'Air: Cloud of Smoke', level: 1, ppe: 2, tradition: 'warlock' }] },
      'codex?section=psionics': { psionics: [{ name: 'Mind Block', category: 'Sensitive', isp: 4 }] },
    };

    const openPage = async () => {
      const on = { document: {}, window: {} };
      const listen = (who) => (type, fn) => { (on[who][type] ||= []).push(fn); };
      const timers = new Map();
      let tick = 0;
      const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

      // One selector step: tag, #id, .class, [attr] and [attr="value"], joined.
      const fits = (el, step) => (step.match(/^[a-z]+|#[\w-]+|\.[\w-]+|\[[^\]]+\]/g) || []).every((p) => {
        if (p[0] === '.') return (el.attrs.class || '').split(/\s+/).includes(p.slice(1));
        if (p[0] === '#') return el.attrs.id === p.slice(1);
        if (p[0] !== '[') return el.tag === p;
        const [, name, , value] = p.match(/^\[([\w-]+)(="(.*)")?\]$/);
        return name in el.attrs && (value === undefined || el.attrs[name] === value);
      });
      const steps = (sel) => sel.match(/(?:\[[^\]]*\]|[^\s\[])+/g);
      const matches = (el, sel) => {
        const want = steps(sel);
        if (!fits(el, want.pop())) return false;
        for (let up = el.parent; want.length && up; up = up.parent) if (fits(up, want[want.length - 1])) want.pop();
        return !want.length;
      };
      const element = (tag, attrs, parent) => {
        const el = {
          tag, attrs, parent, kids: [], live: true, value: attrs.value ?? '', textContent: '',
          get id() { return attrs.id || ''; },
          get dataset() {
            return Object.fromEntries(Object.entries(attrs).filter(([k]) => k.startsWith('data-')).map(([k, v]) => [k.slice(5), v]));
          },
          setAttribute(k, v) { attrs[k] = String(v); },
          getAttribute: (k) => attrs[k] ?? null,
          removeAttribute(k) { delete attrs[k]; },
          addEventListener() {},
          scrollIntoView() {},
          closest(sel) { for (let e = el; e; e = e.parent) if (matches(e, sel)) return e; return null; },
          contains(o) { for (let e = o; e; e = e.parent) if (e === el) return true; return false; },
          querySelectorAll: (sel) => all().filter((e) => e !== el && el.contains(e) && matches(e, sel)),
          querySelector: (sel) => el.querySelectorAll(sel)[0] || null,
          focus() { if (el.live) doc.activeElement = el; },
          setSelectionRange(a, b) { el.selectionStart = a; el.selectionEnd = b; },
        };
        el.selectionStart = el.selectionEnd = el.value.length;
        return el;
      };
      const body = element('body', {}, null);
      const app = element('div', { id: 'app' }, body);
      let inside = [];
      const all = () => [body, app, ...inside];
      Object.defineProperty(app, 'innerHTML', { set(html) {
        if (inside.includes(doc.activeElement)) doc.activeElement = body;
        inside.forEach((e) => { e.live = false; });
        inside = [];
        let at = app;
        for (const [, close, tag, rest] of html.matchAll(/<(\/?)([a-z][a-z0-9]*)([^>]*)>/g)) {
          if (close) { while (at !== app && at.tag !== tag) at = at.parent; if (at !== app) at = at.parent; continue; }
          const attrs = {};
          for (const [, k, v] of rest.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) attrs[k] = unesc(v || '');
          const el = element(tag, attrs, at);
          inside.push(el);
          if (tag !== 'input') at = el;
        }
      } });
      const doc = {
        activeElement: body, body,
        getElementById: (id) => all().find((e) => e.id === id) || null,
        querySelector: (sel) => all().find((e) => matches(e, sel)) || null,
        querySelectorAll: (sel) => all().filter((e) => matches(e, sel)),
        addEventListener: listen('document'),
      };
      const location = { hash: '', search: '', pathname: '/apps/codex/', origin: 'http://x' };
      const g = {
        document: doc, location, URLSearchParams, console, navigator: {}, CSS: { escape: (s) => s },
        history: { replaceState(_s, _t, url) { location.hash = url.includes('#') ? url.slice(url.indexOf('#')) : ''; } },
        addEventListener: listen('window'),
        setTimeout: (fn) => { timers.set(++tick, fn); return tick; },
        clearTimeout: (id) => timers.delete(id),
        api: async (path) => answers[path] || {},
      };
      g.window = g;
      createContext(g);
      runInContext(escFn, g);
      for (const p of SOURCES) runInContext(from(...p), g, { filename: p.join('/') });
      const settle = async () => { for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r)); };
      await settle();
      return {
        doc, settle,
        find: (sel) => doc.querySelector(sel),
        fire: (type, target) => on.document[type].forEach((fn) => fn({ target })),
        go: async (hash) => { location.hash = hash; on.window.hashchange.forEach((fn) => fn()); await settle(); },
        runTimers: () => { const due = [...timers.values()]; timers.clear(); due.forEach((fn) => fn()); },
        get: (expr) => runInContext(expr, g),
        held: () => { const e = doc.activeElement; return e.attrs['data-key'] || e.attrs['data-fold'] || e.id || e.tag; },
      };
    };

    for (const id of ['codex-system', 'codex-book', 'codex-group', 'codex-sort']) {
      const p = await openPage();
      const menu = p.find(`#${id}`);
      menu.focus();
      p.fire('change', menu);
      check(`changing ${id} leaves focus on it`, !menu.live && p.doc.activeElement.id === id, `focus is on: ${p.held()}`);
    }
    for (const [what, sel, attr] of [['a row head', '.codex-head[data-key="spells:fireball"]', 'data-key'],
      ['a tradition fold', 'button.codex-fold', 'data-fold']]) {
      const p = await openPage();
      const el = p.find(sel);
      el.focus();
      p.fire('click', el);
      const now = p.doc.activeElement;
      check(`opening ${what} leaves focus on it, opened`,
        !el.live && now.attrs[attr] === el.attrs[attr] && now.attrs['aria-expanded'] === 'true', `focus is on: ${p.held()}`);
    }
    {
      const p = await openPage();
      const type = () => {
        const box = p.find('#codex-filter');
        box.value = 'fireb';
        box.focus();
        box.setSelectionRange(2, 2);
        p.fire('input', box);
        return box;
      };
      const old = type();
      p.runTimers();
      const box = p.find('#codex-filter');
      check('typing in the middle of the filter leaves the caret there after the redraw',
        !old.live && p.doc.activeElement === box && box.value === 'fireb' && box.selectionStart === 2 && box.selectionEnd === 2,
        `focus is on: ${p.held()}, caret ${box.selectionStart}-${box.selectionEnd}`);
      type();
      p.find('#codex-sort').focus();
      p.runTimers();
      check('and a reader who has left the filter before it redraws is not pulled back to it',
        p.doc.activeElement.id === 'codex-sort', `focus is on: ${p.held()}`);
    }
    {
      const p = await openPage();
      const first = p.get('S.tab');
      await p.go('#psionics');
      const there = p.get('S.tab');
      await p.go('');
      check('Back to the address with no section shows the default one',
        there === 'psionics' && p.get('S.tab') === first && p.find('.codex-tabs .tab.on')?.attrs['data-tab'] === first
          && !!p.find('.codex-head[data-key="spells:fireball"]'), `${first}, then ${there}, then ${p.get('S.tab')}`);
    }
  }
}
