// MediaVault smoke test: the migration planner, the item sanitizer, the
// structural guarantee that no endpoint can replace a whole library again,
// every handler called in-process on a D1 stand-in (lookup on a stubbed fetch),
// and the claims this app's README makes — so none of them can quietly stop
// being true.
//
// Run from anywhere:  node apps/media-vault/test/smoke.mjs
//
// The harness is shared/test/harness.mjs: section/check/summary are app-
// agnostic, and a second copy would drift from the first.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { section, check, summary } from '../../../shared/test/harness.mjs';
import {
  ITEM_FIELDS, ITEM_TYPES, ITEM_FORMATS, MAX_ITEMS, MAX_FIELD_LEN, sanitizeItem, rowToItem, UPSERT_SQL,
  normalizeIsbn, isIsbnShape, looksLikeIsbn, isbnCheckDigitValid, json,
} from '../../../functions/api/media-vault/_lib/common.js';
import { mergeKey, planMigration, onRequestPost as migratePost } from '../../../functions/api/media-vault/migrate.js';
import {
  planDedupe, dupSurvivor, DUP_MERGE_FIELDS, DUP_BLOCKING_FIELDS,
} from '../../../functions/api/media-vault/_lib/dedupe.js';
import {
  onRequestGet as itemsGet, onRequestPost as itemsPost, onRequestDelete as itemsDelete,
} from '../../../functions/api/media-vault/items.js';
import { onRequestPost as bulkPost } from '../../../functions/api/media-vault/items/bulk.js';
import { onRequestPost as bulkUpdatePost } from '../../../functions/api/media-vault/items/bulk-update.js';
import { onRequestPost as bulkDeletePost } from '../../../functions/api/media-vault/items/bulk-delete.js';
import { onRequestGet as duplicatesGet } from '../../../functions/api/media-vault/duplicates.js';
import {
  onRequestGet as sharesGet, onRequestPost as sharesPost, onRequestDelete as sharesDelete,
} from '../../../functions/api/media-vault/shares.js';
import { shareCandidates } from '../../../functions/api/_lib/people.js';
import { onRequestGet as vaultGet } from '../../../functions/api/media-vault/vault.js';
import { onRequestGet as lookupGet } from '../../../functions/api/media-vault/lookup.js';
import { fakeD1 } from '../../filament-forge/test/fake-d1.mjs';

const appDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = join(appDir, '..', '..');
const apiDir = join(repoRoot, 'functions', 'api', 'media-vault');
const readme = readFileSync(join(appDir, 'README.md'), 'utf8');
const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
const schema = readFileSync(join(repoRoot, 'db', 'schema-tools.sql'), 'utf8');
const commonSrc = readFileSync(join(apiDir, '_lib', 'common.js'), 'utf8');

// DERIVED FROM DISK, not listed. This was a hardcoded array of seven until
// 2026-09-08, and the day a eighth endpoint landed it silently stopped covering
// the app: `shares.js` was added by SHARE-AUDIT V1 and nobody thought to add it
// here, so the structural checks below - the ones that exist to prove no
// endpoint can replace or escape a library - did not read it at all, and the
// suite passed. A list of files that must be kept in step with a directory is
// the same shape as every count in this repo that has ever gone stale.
//
// _lib is excluded here because these are ENDPOINT sources, and the two checks
// that need the shared SQL read `commonSrc` above. `allStatementSrc` below is
// the one that must see everything.
const walkJs = (dir, prefix = '') => {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (e.name !== '_lib') out.push(...walkJs(join(dir, e.name), prefix + e.name + '/')); }
    else if (e.name.endsWith('.js')) out.push(prefix + e.name);
  }
  return out;
};
const endpointFiles = walkJs(apiDir);
const endpointSrc = Object.fromEntries(
  endpointFiles.map((f) => [f.replace(/\\/g, '/'), readFileSync(join(apiDir, f), 'utf8')]));
const allEndpointSrc = Object.values(endpointSrc).join('\n');

// These files explain themselves at length, and a check that reads prose is
// reading the wrong thing: the cross-user check below reported BOTH shares.js
// and vault.js on its first run, because shares.js carries a comment mentioning
// media_items. Whole-line // comments and /* */ blocks only — a naive `//.*`
// would eat the `https://` inside every upstream URL in lookup.js.
const stripComments = (src) => src
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
const endpointCode = Object.fromEntries(
  Object.entries(endpointSrc).map(([f, src]) => [f, stripComments(src)]));

// Every source that can hold a media_items statement, _lib included: two of the
// app's statements live in _lib/common.js and would otherwise go unchecked.
const allStatementSrc = Object.values(endpointCode).join('\n') + '\n' + stripComments(commonSrc);

// A deterministic stand-in for crypto.randomUUID, so a re-id is provable.
let idCounter = 0;
const fakeId = () => 'fresh-' + (++idCounter);
const item = (over = {}) => sanitizeItem({
  id: 'i1', title: 'A Title', type: 'audiobook', format: 'digital', addedAt: 1, ...over,
});
const row = (over = {}) => ({ item_id: 'c1', title: 'A Title', type: 'audiobook', ...over });

// ---------- 1. The migration planner ----------
// This is the one place in the app where a bug silently loses or resurrects a
// user's collection, so it is tested as logic rather than through a database.
section('The migration planner');

check('title and type together make the key, lowercased',
  mergeKey({ title: 'Dune', type: 'movie' }) === 'dune|movie');
check('a missing title does not throw',
  mergeKey({ type: 'movie' }) === '|movie');

{
  const p = planMigration([row({ title: 'Dune', type: 'movie' })],
    [item({ id: 'l1', title: 'DUNE', type: 'movie' })], fakeId);
  check('an item already in the cloud is skipped, whatever its case',
    p.skipped === 1 && p.toInsert.length === 0);
}
{
  const p = planMigration([row({ title: 'Dune', type: 'movie' })],
    [item({ id: 'l1', title: 'Dune', type: 'audiobook' })], fakeId);
  check('the same title in another type is a different item, and lands',
    p.skipped === 0 && p.toInsert.length === 1);
}
{
  const p = planMigration([], [item({ id: 'l1', title: 'Dune' }), item({ id: 'l2', title: 'dune' })], fakeId);
  check('the batch dedupes against itself, not just against the cloud',
    p.toInsert.length === 1 && p.skipped === 1);
}
{
  // An id that a cloud row already owns must not UPSERT over that row: it
  // belongs to a different title, and overwriting it would be the data loss
  // this whole change exists to end.
  const cloud = [row({ item_id: 'shared', title: 'Cloud Title' })];
  const local = item({ id: 'shared', title: 'Local Title' });
  const p = planMigration(cloud, [local], fakeId);
  check('a local id colliding with a cloud row gets a fresh id',
    p.toInsert.length === 1 && p.toInsert[0].id === 'fresh-1');
  check('and the colliding item keeps its own title',
    p.toInsert[0].title === 'Local Title');
  check('and the caller’s item object is not mutated',
    local.id === 'shared');
}
{
  const p = planMigration([], [], fakeId);
  check('an empty local library plans nothing', p.toInsert.length === 0 && p.skipped === 0);
}
{
  // Idempotence is what makes "retry on the next load" safe.
  const cloud = [row({ item_id: 'c1', title: 'Kept', type: 'movie' })];
  const local = [item({ id: 'l1', title: 'New', type: 'movie' })];
  const first = planMigration(cloud, local, fakeId);
  const after = [...cloud, ...first.toInsert.map((i) => ({ item_id: i.id, title: i.title, type: i.type }))];
  const second = planMigration(after, local, fakeId);
  check('replanning after a successful migration inserts nothing',
    first.toInsert.length === 1 && second.toInsert.length === 0 && second.skipped === 1);
}
{
  const cloud = Array.from({ length: MAX_ITEMS }, (_, i) => row({ item_id: 'c' + i, title: 't' + i }));
  const p = planMigration(cloud, [item({ id: 'l1', title: 'One More' })], fakeId);
  check('a migration that would cross the cap is flagged, not silently truncated',
    p.overCap === true && p.toInsert.length === 1);
  check('and a migration that fits is not flagged',
    planMigration([row()], [item({ id: 'l1', title: 'Other' })], fakeId).overCap === false);
}

// ---------- 2. The item sanitizer ----------
section('The item sanitizer');

check('a non-object is refused', sanitizeItem(null) === null && sanitizeItem('x') === null);
check('an item without a string id is refused', sanitizeItem({ title: 'T' }) === null);
check('an absurdly long id is refused',
  sanitizeItem({ id: 'x'.repeat(101), title: 'T' }) === null);
check('a blank title is refused',
  sanitizeItem({ id: 'a', title: '   ' }) === null);
{
  const clean = sanitizeItem({ id: 'a', title: 'T' });
  check('a bare item gets the documented defaults',
    clean.type === 'audiobook' && clean.format === 'digital');
  check('and every documented field exists as a string',
    ITEM_FIELDS.every((f) => typeof clean[f] === 'string'));
  check('and a missing addedAt becomes a number',
    Number.isFinite(clean.addedAt));
}
check('a non-numeric addedAt does not survive as one',
  Number.isFinite(sanitizeItem({ id: 'a', title: 'T', addedAt: 'soon' }).addedAt));
check('an over-long field is truncated rather than rejected',
  sanitizeItem({ id: 'a', title: 'T', notes: 'n'.repeat(MAX_FIELD_LEN + 50) }).notes.length === MAX_FIELD_LEN);
check('a non-string field becomes an empty string, not the word',
  sanitizeItem({ id: 'a', title: 'T', genre: 42 }).genre === '');
{
  const clean = (over) => sanitizeItem({ id: 'a', title: 'T', ...over });
  check('a type outside the list falls to the default',
    clean({ type: 'x"><b>' }).type === 'audiobook', clean({ type: 'x"><b>' }).type);
  check('a format outside the list falls to the default',
    clean({ format: 'x"><b>' }).format === 'digital', clean({ format: 'x"><b>' }).format);
  check('and every type and format on the list is kept',
    ['audiobook', 'movie', 'series'].every((t) => clean({ type: t }).type === t)
    && ['digital', 'physical'].every((f) => clean({ format: f }).format === f));
  const bad = ['javascript:alert(1)', 'data:text/html,<b>', '"><img src=x onerror=1>']
    .filter((c) => clean({ cover: c }).cover !== '');
  check('a cover that is not an http, https or data:image address is stored empty',
    bad.length === 0, 'kept: ' + bad.join(' | '));
  const good = ['', 'http://x.test/a.jpg', 'https://x.test/a.jpg', 'HTTPS://x.test/a.jpg', 'data:image/png;base64,AA==']
    .filter((c) => clean({ cover: c }).cover !== c);
  check('and a cover that is one is stored as it came', good.length === 0, 'changed: ' + good.join(' | '));
}
{
  const stored = {
    item_id: 'a', type: 'movie', format: 'physical', title: 'T', author: 'A',
    actors: 'B', producers: 'C', genre: 'D', series: 'E', location: 'F',
    cover: 'G', notes: 'H', added_at: 7,
  };
  const out = rowToItem(stored);
  check('a row round-trips out of the database with its id and stamp renamed',
    out.id === 'a' && out.addedAt === 7);
  check('and carries every item field',
    ITEM_FIELDS.every((f) => out[f] === stored[f]));
}

// ---------- 2b. A stored item cannot become markup ----------
// A library can be shared, so one person's stored item is printed on another
// person's page. The three functions that print one are pure, so they are run
// here for real, beside the shared/js/ui.js the page loads before app.js.
section('A stored item cannot become markup');

{
  const names = ['cardHtml', 'listRowHtml', 'detailHtml'];
  const decl = (name) => {
    const at = appSrc.indexOf('function ' + name + '(');
    if (at < 0) return '';
    const m = /\r?\n\}/.exec(appSrc.slice(at));
    return m ? appSrc.slice(at, at + m.index + m[0].length) : '';
  };
  const missing = names.filter((n) => !decl(n));
  check('the card, list row and detail are functions this suite can run',
    missing.length === 0, 'not found: ' + missing.join(', '));

  // No document: the shared escapers are string walks, and app.js's esc() is
  // an alias of one, so all three functions run without a page.
  const ctx = vm.createContext({});
  vm.runInContext(readFileSync(join(repoRoot, 'shared', 'js', 'ui.js'), 'utf8'), ctx);
  vm.runInContext((/^const esc = .*$/m.exec(appSrc)?.[0] ?? '') + '\n' + names.map(decl).join('\n'), ctx);
  const render = (it) => ({
    card: ctx.cardHtml(it, 0, true),
    'list row': ctx.listRowHtml(it, 0, { selected: true, selectMode: false, canWrite: true }),
    detail: ctx.detailHtml(it),
  });

  // Undoes escHtml, as a browser does to an attribute before using it.
  const decode = (v) => v.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  // Tags as a browser cuts them: a quoted attribute value may hold a `>`.
  const shape = (html) => [...html.matchAll(/<([a-z]+)((?:\s+[a-z-]+(?:="[^"]*")?|[^>"]|"[^"]*")*)>/g)]
    .map((m) => m[1] + ':' + [...m[2].matchAll(/([^\s"=]+)(?:="[^"]*")?/g)].map((a) => a[1]).join(','));

  const plain = {
    id: 'x1', title: 'T', type: 'movie1', format: 'digital1', cover: 'https://x.test/a.jpg',
    author: 'A', genre: 'G', series: 'S', location: 'L', notes: 'N', addedAt: 1,
  };
  const safe = render(plain);
  const fields = {
    id: `x');alert(1);//`,
    cover: '"><img src=x onerror=1>',
    type: 't"><b>',
    format: 'f"><b>',
    title: 'T" onmouseover="alert(1)',
  };
  // One field at a time, so a failure names the field and the place. The tags
  // and attribute names must be those of the plain item: a value that got out
  // of its attribute adds one.
  for (const [field, value] of Object.entries(fields)) {
    const out = render({ ...plain, [field]: value });
    const broken = Object.keys(out).filter((k) =>
      JSON.stringify(shape(out[k])) !== JSON.stringify(shape(safe[k])) || (value.includes('<') && out[k].includes(value)));
    check(`a hostile ${field} adds no tag and no attribute`, broken.length === 0, 'got out in: ' + broken.join(', '));
  }

  // The id also lands in a JS string inside a handler, where the entity decode
  // comes first. So decode, then RUN each handler, as a click would.
  const ids = [fields.id, `o'brien`, 'back\\slash', 'q"uote'];
  const wrong = [];
  let ran = 0;
  for (const id of ids) {
    const out = render({ ...plain, id });
    for (const [k, html] of Object.entries(out)) {
      for (const [, raw] of html.matchAll(/ onclick="([^"]*)"/g)) {
        const got = [];
        const take = (v) => { got.push(v); };
        const sandbox = {
          event: { stopPropagation() {} }, alert: () => got.push('ALERT'),
          handleCardClick: (e, v) => take(v), toggleSelect: take, editItem: take, deleteItem: take,
        };
        try { vm.runInNewContext(decode(raw), sandbox); } catch (err) { got.push(err.name); }
        ran++;
        if (got.length !== 1 || got[0] !== id) wrong.push(`${k}: ${raw}`);
      }
    }
  }
  check('every inline handler passes the id it was given, and runs nothing else',
    ran === ids.length * 6 && wrong.length === 0, `${ran} ran; wrong: ${wrong.join(' | ')}`);
}

// ---------- 2c. One escaper, the shared one ----------
// app.js carried its own, a textContent-to-innerHTML trip that left the double
// quote alone. The name esc() stays; what it does belongs to shared/js/ui.js.
section('MediaVault escapes with the shared escaper');

{
  const appCode = stripComments(appSrc);
  const bodies = [
    /\.textContent\s*=[^;]*;\s*return\s+\w+\.innerHTML/,
    /\.replace\([^;]*&amp;/,
  ].map((re) => re.exec(appCode)?.[0]).filter(Boolean);
  check('app.js holds no escaper body of its own', bodies.length === 0, 'found: ' + bodies.join(' | '));

  // escHtml leaves the apostrophe alone, so a single-quoted attribute is open.
  check('app.js puts no esc() in a single-quoted attribute', !appCode.includes("='${esc("));

  const page = readFileSync(join(appDir, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const uiAt = page.indexOf('<script src="/shared/js/ui.js">');
  const appAt = page.indexOf('<script src="app.js">');
  check('index.html loads /shared/js/ui.js before app.js', uiAt >= 0 && appAt > uiAt,
    `ui.js at ${uiAt}, app.js at ${appAt}`);
}

// ---------- 3. No endpoint can replace a library ----------
// The bug this app was rebuilt to fix was a whole-library replace. These are
// structural checks: they fail if one comes back, however it is spelled.
section('No endpoint replaces a library');

{
  const deletes = [...allEndpointSrc.matchAll(/DELETE FROM media_items[^`'"]*/g)].map((m) => m[0]);
  check('every delete statement names item_id',
    deletes.length > 0 && deletes.every((d) => d.includes('item_id')),
    deletes.filter((d) => !d.includes('item_id')).join(' | '));
}
check('no endpoint handles PUT at all',
  !allEndpointSrc.includes('onRequestPut'));

// SHARE-AUDIT V2. Sharing made one endpoint return rows the caller does not
// own, and these two checks are what that split was for. Neither can prove the
// CALLER'S email is the one bound - that is positional, decided by bindUpsert
// and by the argument order in each .bind(), and no reading of source text sees
// it. What they can prove is the two things that ARE structural.
{
  // 1. No statement can touch every user's rows. Verb-restricted on purpose:
  // UPSERT_SQL is an INSERT ... ON CONFLICT and carries no WHERE clause at all,
  // because its scoping is the user_email column it inserts. A predicate that
  // demanded `user_email = ?` of every statement would flag the one statement
  // behind every write in this app. HEALTH-AUDIT.md reached the same phrasing
  // by hand, counting SELECT/UPDATE/DELETE and leaving INSERT out.
  const scoped = [...allStatementSrc.matchAll(/\b(?:SELECT|UPDATE|DELETE)\b[^`'"]*?\bmedia_items\b[^`'"]*/g)]
    .map((m) => m[0].replace(/\s+/g, ' ').trim());
  check('every media_items read, update and delete is scoped to one user',
    scoped.length > 0 && scoped.every((s) => s.includes('user_email = ?')),
    scoped.filter((s) => !s.includes('user_email = ?')).join(' | ') || `${scoped.length} statements`);

  // 2. Exactly one file decides whose rows to return by consulting a grant.
  // media_shares is what makes a cross-user read possible, so the file that
  // reads BOTH tables is the whole surface of it. A second one appearing is the
  // event this check exists for - it means somewhere else has learned to serve
  // another person's library, and that should cost a deliberate edit here.
  const crossUser = Object.entries(endpointCode)
    .filter(([, src]) => src.includes('media_shares') && src.includes('media_items'))
    .map(([f]) => f);
  check('exactly one endpoint reads rows it does not own, and it is vault.js',
    crossUser.length === 1 && crossUser[0] === 'vault.js',
    crossUser.join(', ') || 'none — vault.js should be the one');
}
check('the old whole-library endpoint is gone',
  !existsSync(join(repoRoot, 'functions', 'api', 'media.js')));
check('and nothing still calls its path',
  !appSrc.includes("'/api/media'") && !appSrc.includes('"/api/media"'));
{
  const chunked = ['items/bulk.js', 'items/bulk-update.js', 'items/bulk-delete.js'];
  const readmeChunk = Number((readme.match(/chunked at \*\*(\d+)\*\* ids/) || [])[1]);
  check('the README states the id-chunk size', Number.isFinite(readmeChunk) && readmeChunk > 0);
  check('and every bulk endpoint chunks its id list at that size',
    chunked.every((f) => new RegExp('i \\+= ' + readmeChunk).test(endpointSrc[f])
      && new RegExp('slice\\(i, i \\+ ' + readmeChunk + '\\)').test(endpointSrc[f])));
}
{
  // The whitelist allowed `format` from the day it was written and the bulk bar
  // offered only `type`, so the capability sat unreachable. Both are wired now;
  // this fails if one is dropped from the bar while the server still takes it.
  const html = readFileSync(join(appDir, 'index.html'), 'utf8');
  const wired = [...html.matchAll(/bulkChange(Type|Format)\('([a-z]+)'\)/g)]
    .map((m) => m[1].toLowerCase() + ':' + m[2]);
  check('every value the server will bulk-set has a button in the bulk bar',
    ['type:audiobook', 'type:movie', 'type:series', 'format:digital', 'format:physical']
      .every((v) => wired.includes(v)), wired.join(' '));
  check('and both bulk edits go through one function rather than two copies',
    /async function bulkSet\(/.test(appSrc)
    && /return bulkSet\(\{ type/.test(appSrc) && /return bulkSet\(\{ format/.test(appSrc));

  // The client's list of text fields and the server's must agree. The server
  // is the one that enforces it, so a client offering a fourth would produce a
  // 400 the user cannot act on — and a server field the client never offers is
  // the exact way `format` sat unreachable for months.
  const clientText = [...appSrc.matchAll(/^  ([a-z]+): '([a-z]+)',$/gm)]
    .filter((m) => m[1] === m[2]).map((m) => m[1]);
  const serverText = [...endpointSrc['items/bulk-update.js']
    .matchAll(/^  ([a-z]+): \{ text: true \}/gm)].map((m) => m[1]);
  check('every free-text field the server accepts is offered by the picker, and none beyond',
    serverText.length > 0
    && JSON.stringify(clientText.slice().sort()) === JSON.stringify(serverText.slice().sort()),
    `client ${clientText.join(',')} vs server ${serverText.join(',')}`);
  // Scoped to the picker's own <select>. Read across the whole document this
  // collected every option in the app — the search-field chooser, the sort
  // order, the type and format selects in the add form — and compared 18
  // values against 3.
  const pickerBlock = (html.match(/<select[^>]*id="bulkField"[\s\S]*?<\/select>/) || [''])[0];
  const picker = [...pickerBlock.matchAll(/<option value="([a-z]+)"/g)].map((m) => m[1]);
  check('and the picker in the markup offers exactly those',
    !!pickerBlock && JSON.stringify(picker.slice().sort()) === JSON.stringify(serverText.slice().sort()),
    picker.join(',') || 'no #bulkField select found');
  check('Apply is reachable by the Enter key as well as the button',
    /onkeydown="if\(event\.key==='Enter'\)bulkSetField\(\)"/.test(html)
    && html.includes('onclick="bulkSetField()"'));

  // The bar wraps — it has to, or it runs off both edges — and a bare label is
  // a flex child like any other, so it wraps away from the buttons it
  // introduces. Measured at 768px before this: the three "Change … to →"
  // labels sat on a line of their own. Every label and its controls are one
  // group now.
  const bar = (html.match(/<div class="bulk-bar"[\s\S]*?\n<\/div>/) || [''])[0];
  // WORKSHOP-UI-AUDIT W3 put the three change-groups inside #bulkMore, a
  // wrapper that folds behind a toggle on a phone. This used to scan the bar's
  // DIRECT children at two spaces of indent, which cannot see inside a wrapper —
  // and measured, a classless wrapper hid an ORPHANED label from it entirely and
  // passed. So the check is now the intent rather than the nesting: every label
  // on the bar sits inside some group, wherever that group is.
  const groups = [...bar.matchAll(/<div class="bulk-group">([\s\S]*?)<\/div>/g)].map((m) => m[1]);
  const labelsInBar = (bar.match(/class="bulk-bar-label"/g) || []).length;
  const labelsInGroups = groups.reduce((n, g) => n + (g.match(/class="bulk-bar-label"/g) || []).length, 0);
  check('every label on the bulk bar sits inside a group with the controls it introduces',
    labelsInBar > 0 && labelsInGroups === labelsInBar,
    labelsInGroups + ' of ' + labelsInBar + ' labels are inside a group');
  // "the two actions" until W3: it has held Fill blanks, Delete and Cancel since
  // the day it was written.
  check('and the four groups are the type buttons, the format buttons, the field form and the actions',
    groups.length === 4);
  // The fold must never take the way out with it. Delete and Cancel live in the
  // fourth group, which stays OUTSIDE #bulkMore.
  const more = (bar.match(/<div class="bulk-more" id="bulkMore">([\s\S]*?)<\/div><!-- \/#bulkMore -->/) || ['', ''])[1];
  const foldedGroups = (more.match(/class="bulk-group"/g) || []).length;
  check('the fold holds the three change-groups and never the delete group',
    foldedGroups === 3 && !/bulkDelete\(\)/.test(more),
    'bulkMore holds ' + foldedGroups + ' groups');
  // A toggle elsewhere once had no aria-expanded until it was first pressed.
  // This one carries its state in the markup at rest.
  check('and the fold toggle announces its state before it has ever been pressed',
    /id="bulkMoreToggle"[\s\S]*?aria-expanded="false"[\s\S]*?aria-controls="bulkMore"/.test(bar));
}
{
  const declOf = (name) => {
    const at = appSrc.indexOf('function ' + name + '(');
    if (at < 0) return '';
    const m = /\r?\n\}/.exec(appSrc.slice(at));
    return m ? appSrc.slice(at, at + m.index + m[0].length) : appSrc.slice(at);
  };
  // A blank box is easy to press Apply on by accident, so clearing a field
  // across a selection has to announce itself as clearing.
  check('clearing a field asks a different question from setting one',
    /Clear the \$\{label\} on \$\{plural\(n\)\}\?/.test(appSrc)
    && /Set the \$\{label\} on \$\{plural\(n\)\} to/.test(appSrc));
  check('and the question is built from the count at confirm time, not baked in early',
    /confirm\(question\(selectedIds\.size\)\)/.test(appSrc)
    && /bulkSet\(set, question\)/.test(appSrc));
  check('the value is trimmed before it is quoted back, so the dialog matches the write',
    declOf('bulkSetField').includes('input.value.trim()'));
  check('and the box is emptied afterwards, whether or not the write happened',
    /await bulkSet\(\{ \[field\]: value \}, question\);\r?\n[\s\S]{0,400}?input\.value = '';\r?\n\}/
      .test(declOf('bulkSetField')));
}
{
  // ─── source_id, and the five ways a column silently stops round-tripping ───
  // It records where a row came from, so a re-lookup can be exact rather than a
  // guess. Every check here guards a path that would drop it WITHOUT FAILING
  // ANYTHING — which is the whole hazard: nothing breaks, the column just goes
  // quietly empty and the re-lookup it exists for degrades back to guessing.
  const html = readFileSync(join(appDir, 'index.html'), 'utf8');
  const declOf = (name) => {
    const at = appSrc.indexOf('function ' + name + '(');
    if (at < 0) return '';
    const m = /\r?\n\}/.exec(appSrc.slice(at));
    return m ? appSrc.slice(at, at + m.index + m[0].length) : appSrc.slice(at);
  };
  check('source_id is an item field, so the sanitizer, row mapper and upsert all carry it',
    ITEM_FIELDS.includes('source_id'));
  // Named in three places, and all three matter: the INSERT column list, the
  // ON CONFLICT assignment (without which an UPDATE would leave the old value
  // — invisible until a re-lookup used a stale id), and the binding.
  check('the upsert names it in the insert, the conflict update and the bindings',
    /\(user_email, item_id,[^)]*\bsource_id\b/.test(UPSERT_SQL)
    && UPSERT_SQL.includes('source_id = excluded.source_id')
    && commonSrc.includes('it.source_id'));
  check('and the bound parameter count still matches the columns it lists',
    (UPSERT_SQL.match(/\?/g) || []).length
      === UPSERT_SQL.slice(UPSERT_SQL.indexOf('(') + 1, UPSERT_SQL.indexOf(')')).split(',').length,
    `${(UPSERT_SQL.match(/\?/g) || []).length} placeholders`);
  check('rowToItem reads the column back out, or a GET would return it undefined',
    /source_id: row\.source_id,/.test(commonSrc));

  check('the form has a hidden input for it',
    /<input type="hidden" id="sourceId">/.test(html));
  // Two callers, one with a source id and one deliberately without: an ISBN
  // lookup knows the number, a title search does not and must not invent one.
  check('the ISBN lookup stores the NORMALISED number, not the raw typing',
    appSrc.includes('fillBookFields(result.book, result.isbn)'));
  check('and a title-or-author search stores nothing, because it has nothing exact',
    /function fillBookFields\(book, sourceId = ''\)/.test(appSrc)
    && declOf('selectBookResult').includes('fillBookFields(book)'));
  check('selecting a TMDB result stores a prefixed id that says which lookup to re-run',
    /sourceId'\)\.value = `tmdb:\$\{mediaType\}:\$\{tmdbId\}`/.test(appSrc));
  check('the paste-add path carries each row’s own ISBN',
    appSrc.includes('bookToItem(r.book, r.isbn)')
    && appSrc.includes('bookToItem(result.book, result.isbn)'));

  // The four quiet erasures. Each of these once had, or would have had, no
  // symptom at all beyond the column going empty.
  check('saving reads the hidden input rather than defaulting it away',
    declOf('saveItem').includes("source_id: document.getElementById('sourceId').value.trim()"));
  check('opening an item for edit carries it back INTO the form',
    declOf('editItem').includes("document.getElementById('sourceId').value = item.source_id"));
  check('a fresh lookup clears it, so one book cannot inherit another’s source',
    /'coverUrl', 'sourceId'\]/.test(declOf('clearForm')));
  check('and a CSV round trip keeps it, on both the way out and the way back',
    /'notes', 'source_id'\]/.test(declOf('exportCSV'))
    && declOf('importCSV').includes("source_id: obj.source_id"));

  // Whitespace-flattened, because the phrase this looks for straddles a hard
  // line wrap in the README and `includes` does not care that the prose is the
  // same — it just quietly fails.
  const readmeFlat = readme.replace(/\s+/g, ' ');
  check('the README states the column, what writes it, and what deliberately does not',
    readmeFlat.includes('`source_id` is where the row came from')
    && readmeFlat.includes('twelve item fields')
    && readmeFlat.includes('leaves it **empty on purpose**')
    && readmeFlat.includes('carried through the edit form, the CSV export and the CSV import'));
}
{
  // ─── Filling in the blanks ───
  // This feature writes to rows the user has already curated, from a source
  // that is sometimes a GUESS. Every check here guards one of the rules that
  // makes that safe; without them it is a bulk overwrite with a friendly name.
  const html = readFileSync(join(appDir, 'index.html'), 'utf8');
  const declOf = (name) => {
    const at = appSrc.indexOf('function ' + name + '(');
    if (at < 0) return '';
    const m = /\r?\n\}/.exec(appSrc.slice(at));
    return m ? appSrc.slice(at, at + m.index + m[0].length) : appSrc.slice(at);
  };
  const fields = (appSrc.match(/const ENRICH_FIELDS = \[([^\]]*)\]/) || [])[1] || '';

  // The rule everything else rests on. `title` here would rewrite a
  // hand-corrected title from a fuzzy search — data loss wearing a feature's
  // clothes — and `notes`, `location` and `series` are the user's alone.
  check('only cover, author and genre can be filled — never title, notes, location or series',
    /'cover', 'author', 'genre'/.test(fields)
    && !/title|notes|location|series|format|type/.test(fields), fields.trim());
  const fills = declOf('enrichFills');
  check('a field that already has something is skipped',
    /if \(row\[f\] && !\(f === 'cover' && replaceCovers\)\) continue;/.test(fills));
  check('and the ONLY exception is covers, behind an opt-in that starts off',
    /<input type="checkbox" id="enrichReplaceCovers">/.test(html)
    && declOf('openEnrichModal').includes("getElementById('enrichReplaceCovers').checked = false"));
  check('a source id is filled but never replaced, so a guess cannot overwrite an exact one',
    /if \(found\.sourceId && !row\.source_id\)/.test(fills));

  // Exact vs guessed. The tick is what makes a guess trustworthy.
  check('an exact match arrives ticked and a guessed one does not',
    /entry\.include = entry\.status === 'filled' && entry\.exact;/.test(declOf('runEnrich')));
  check('and only a row with something to write can be ticked at all',
    declOf('toggleEnrichRow').includes("r.status !== 'filled'")
    && declOf('commitEnrich').includes('r.include && r.fills'));
  check('exactness means a source id this app recognises, not merely a non-empty one',
    declOf('openEnrichModal').includes('isIsbnShape(item.source_id) || isTmdbSource(item.source_id)'));

  // The loop: capped, cancellable, one write at the end.
  const cap = Number((appSrc.match(/const ENRICH_MAX = (\d+);/) || [])[1]);
  check('a run is capped, and the cap is stated rather than silently truncating',
    cap > 0 && declOf('openEnrichModal').includes('.slice(0, ENRICH_MAX)')
    && declOf('openEnrichModal').includes('left out of this run'), String(cap));
  check('the loop runs in the browser and can be stopped, like the ISBN paste',
    declOf('runEnrich').includes('if (!enrichRunning) break;')
    && declOf('runEnrich').includes("textContent = 'Stop'"));
  check('one item failing upstream does not end the run',
    /catch \(err\) \{[\s\S]*?entry\.status = 'failed';/.test(declOf('runEnrich')));
  check('and every change lands in ONE transactional write, or none of it does',
    (declOf('commitEnrich').match(/apiFetch\(/g) || []).length === 1
    && declOf('commitEnrich').includes("'/api/media-vault/items/bulk'"));
  // items/bulk upserts the WHOLE row, so a partial object would blank every
  // column left out of it.
  check('the written row is the current one overlaid, not a partial object',
    /\{ \.\.\.row, \.\.\.r\.fills \}/.test(declOf('commitEnrich')));
  check('failures are named afterwards, and re-running them is just re-selecting them',
    declOf('commitEnrich').includes('nothing about them was changed'));

  check('the README states the never-overwrite rule and the cap',
    readme.includes('never overwrites a non-empty field')
    && readme.includes(`up to **${cap}**`)
    && readme.includes('arrive unticked'));
}
{
  // The whitelist used to be `field: [allowed, values]`, which cannot express a
  // field like `location` — there is no list of every shelf a person owns. It
  // carries a KIND now, and these checks moved with it rather than being
  // deleted: the enumerated fields must still be enumerated, and the text
  // fields must still be a closed set.
  const wl = endpointSrc['items/bulk-update.js'];
  const enumerated = [...wl.matchAll(/^  ([a-z]+): \{ values: [A-Z_]+ \}/gm)].map((m) => m[1]);
  const text = [...wl.matchAll(/^  ([a-z]+): \{ text: true \}/gm)].map((m) => m[1]);
  check('bulk-update still enumerates the values of exactly type and format',
    JSON.stringify(enumerated) === '["type","format"]', enumerated.join(','));
  check('and those two are still checked against that list, not merely typed',
    wl.includes('rule.values.includes(set[f])'));
  check('and the lists are the ones the sanitizer uses, not a second copy',
    wl.includes('type: { values: ITEM_TYPES }') && wl.includes('format: { values: ITEM_FORMATS }')
    && JSON.stringify([ITEM_TYPES, ITEM_FORMATS])
      === '[["audiobook","movie","series"],["digital","physical"]]');
  check('the free-text fields are exactly location, series and genre',
    JSON.stringify(text) === '["location","series","genre"]', text.join(','));
  // The whole reason the other eight columns are not here. Setting every
  // selected row's title to one string has no use that is not a mistake.
  check('and nothing destructive is bulk-settable — no title, author, cover or notes',
    !['title', 'author', 'cover', 'notes'].some((f) => enumerated.includes(f) || text.includes(f)));
  check('a text field is validated as a string rather than against a value list',
    wl.includes("typeof set[f] !== 'string'"));
  // Clearing a location across a selection is a legitimate bulk edit, so the
  // validator must not reject the empty string — nothing here may test for it.
  check('and a blank value is allowed through, because clearing is a real edit',
    !/set\[f\]\s*===\s*''/.test(wl) && !/!set\[f\]\.trim\(\)/.test(wl));
  check('bulk-set text is trimmed before it is stored',
    /function cleanText\(v\) \{\r?\n\s+return v\.trim\(\)\.slice\(0, MAX_FIELD_LEN\);/.test(wl)
    && wl.includes('cleanText(set[f])'));

  // D1 binds one parameter per field, one for the email, and one per id in the
  // chunk, against a documented ceiling of 100. At 90 ids a chunk nine fields
  // still fit and a tenth does not, so this is the arithmetic that stops a
  // tenth being added without anyone noticing the chunk size has to come down
  // with it. A sixth fails sooner, on the field list above and the README below.
  const chunk = Number((wl.match(/i \+= (\d+)/) || [])[1]);
  const worst = enumerated.length + text.length + 1 + chunk;
  check('setting every settable field at once still fits D1’s 100 bound parameters',
    Number.isFinite(chunk) && worst <= 100,
    `${enumerated.length + text.length} fields + 1 email + ${chunk} ids = ${worst}`);
  check('and the README states that sum, and the same field list',
    readme.includes(`${enumerated.length + text.length} + 1 + ${chunk}`)
    && [...enumerated, ...text].every((f) => new RegExp('^\\| `' + f + '` \\|', 'm').test(readme)),
    `README should say ${enumerated.length + text.length} + 1 + ${chunk}`);
  check('and it names what is deliberately NOT settable',
    /`title`, `author`, `cover` and `notes` are absent/.test(readme));
}

section('One JSON answer: the shared one, with no cache header');

{
  // functions/api/_lib/http.js builds it. A route file may pass it on and must
  // not build the Response again.
  const files = readdirSync(apiDir, { recursive: true }).filter((f) => f.endsWith('.js'));
  // Each whole definition: one line, or down to the closing brace in column 0.
  const own = (src) => [...src.matchAll(/(?:function json\b|\bjson\s*=(?!=))[^\n]*(?:[};]\r?\n|\n[\s\S]*?\n\})/g)]
    .filter((m) => m[0].includes('new Response('));
  const hits = files.flatMap((f) => own(readFileSync(join(apiDir, f), 'utf8')).map(() => f.replace(/\\/g, '/')));
  check(`no MediaVault route file builds its own json() (${files.length} files read)`,
    files.length > 0 && hits.length === 0, `${hits.length} hit(s): ${hits.join(', ')}`);
  check('and one written as an arrow, on one line or several, would be named',
    own('const json = (b) => new Response(JSON.stringify(b));\n').length === 1
    && own('export const json = (b) =>\n  new Response(JSON.stringify(b), {\n  status: 200,\n});\n').length === 1);

  const seen = async (res) => [res.status, res.headers.get('Content-Type'), res.headers.get('Cache-Control'), await res.text()];
  const answers = [await seen(json({ a: 1 })), await seen(json({ error: 'x' }, 403))];
  check('json() answers 200 or the status given, as application/json, and sets no Cache-Control',
    JSON.stringify(answers) === JSON.stringify([
      [200, 'application/json', null, '{"a":1}'], [403, 'application/json', null, '{"error":"x"}']]),
    JSON.stringify(answers));
}

// ---------- 4. What the app talks to ----------
section('What the app talks to');

{
  const external = [...new Set([...appSrc.matchAll(/https?:\/\/([^/'"`\s]+)/g)].map((m) => m[1]))];
  check('no external origin appears in the app at all',
    external.length === 0, external.join(', '));
}
check('no API key is hardcoded in the app',
  !/['"][0-9a-f]{32}['"]/.test(appSrc));
check('the TMDB key is read from the environment, not the source',
  endpointSrc['lookup.js'].includes('env.TMDB_API_KEY')
  && !/['"][0-9a-f]{32}['"]/.test(endpointSrc['lookup.js']));
{
  // SHARE-AUDIT V4. The picker is only worth something if the endpoint enforces
  // it: a closed list the client renders and the server ignores is decorative.
  // Both halves are structural and both are asserted here, because the second
  // is the one a finished-looking modal makes easy to skip.
  const sh = endpointCode['shares.js'];
  // The list itself is read in the shared people helper, so other apps can
  // offer and re-check the same people; shares.js must take it from there
  // rather than keep a second reader that could drift from the first.
  const people = stripComments(readFileSync(join(repoRoot, 'functions', 'api', '_lib', 'people.js'), 'utf8'));
  check('the share candidate list is read from the environment, not the source',
    people.includes('env.MV_SHARE_CANDIDATES')
    && !/@[a-z0-9-]+\.(com|net|org)/i.test(people + sh),
    'an address hardcoded here is a list that cannot be changed without a deploy');
  check('and shares.js takes it from the shared people helper',
    /import\s*\{[^}]*\bshareCandidates\b[^}]*\}\s*from\s*'\.\.\/_lib\/people\.js'/.test(sh)
    && !/function shareCandidates|env\.MV_SHARE_CANDIDATES/.test(sh),
    'a second reader of the list is a second place for it to go stale');
  // The POST must consult it BEFORE the INSERT. Order matters and a substring
  // test cannot see order, so compare positions in the source.
  const post = sh.slice(sh.indexOf('onRequestPost'));
  const gate = post.indexOf('shareCandidates(');
  const insert = post.indexOf('INSERT INTO media_shares');
  check('and the grant endpoint re-checks it before inserting a row',
    gate !== -1 && insert !== -1 && gate < insert,
    'a picker the server does not enforce is decorative');
  check('and an unset list means nobody, rather than everybody',
    [{}, undefined].every((env) => {
      const list = shareCandidates(env);
      return Array.isArray(list) && list.length === 0;
    }),
    'shareCandidates must default to an empty list');

  // SHARE-AUDIT V8. The mirror is secret_text and cannot be read back, so the
  // only way to see it has fallen behind the Access policy is to compare their
  // LENGTHS. V6 declined a check because "there is no request that reveals who
  // is on an email allow list" - true, and a count is not who.
  const get = sh.slice(sh.indexOf('onRequestGet'), sh.indexOf('onRequestPost'));
  check('the GET reports how many addresses the mirror holds',
    /candidateCount: shareCandidates\(context\.env\)\.length/.test(get),
    'without it nothing can tell that the hand-kept mirror has fallen behind Access');
  // The whole reason this is safe: a length, never the addresses. If someone
  // ever "helpfully" returns the raw list beside it, this fails.
  check('and it is a LENGTH, so no address leaves the deployment',
    /candidateCount:[^\n]*\.length/.test(get)
    && !/candidateEmails|allCandidates|candidateList/.test(sh));
  check('SETUP.md says what the count should equal',
    readFileSync(join(repoRoot, 'SETUP.md'), 'utf8')
      .includes('should equal the number of email rules on the *Friends Only* Access'));
}
{
  const writes = [...appSrc.matchAll(/localStorage\.setItem\(/g)];
  check('the app never writes library data to localStorage', writes.length === 0);
  const keys = [...new Set([...appSrc.matchAll(/localStorage\.\w+\(\s*'([^']+)'/g)].map((m) => m[1]))];
  check('the only localStorage key it names is the one it is retiring',
    JSON.stringify(keys) === '["mv_library"]', keys.join(','));
  check('and it removes that key rather than keeping it in step',
    appSrc.includes("localStorage.removeItem('mv_library')"));
}
{
  const calls = [...new Set([...appSrc.matchAll(/['"`](\/api\/[a-z0-9-]+(?:\/[a-z0-9-]+)*)/g)].map((m) => m[1]))];
  check('every API path the app calls is its own',
    calls.length > 0 && calls.every((c) => c.startsWith('/api/media-vault/')), calls.join(' '));
}

// ---------- 5. The README's claims ----------
section('The README’s claims');

{
  const onDisk = [];
  const walk = (dir, prefix) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) { if (e.name !== '_lib') walk(join(dir, e.name), prefix + e.name + '/'); }
      else if (e.name.endsWith('.js')) onDisk.push(prefix + e.name);
    }
  };
  walk(apiDir, '');
  check('the file map lists every endpoint file that exists',
    onDisk.every((f) => readme.includes(f.split('/').pop())), onDisk.join(' '));
  check('and the endpoint files are exactly the nine documented',
    onDisk.length === 9, onDisk.join(' '));
}
{
  const documented = [...readme.matchAll(/^\| `([a-z-]+)` \| (?:OpenLibrary|TMDB) \|/gm)].map((m) => m[1]);
  const implemented = [...endpointSrc['lookup.js'].matchAll(/case '([a-z-]+)':/g)].map((m) => m[1]);
  check('the README documents every lookup mode the proxy implements',
    implemented.length === 6
    && JSON.stringify([...documented].sort()) === JSON.stringify([...implemented].sort()),
    `readme: ${documented.join(',')} code: ${implemented.join(',')}`);
}
{
  const cap = readme.match(/\*\*(\d+) items per user\*\*/);
  check('the README states the per-user item cap', !!cap);
  check('and it matches the endpoint constant',
    cap && Number(cap[1]) === MAX_ITEMS,
    cap ? `README ${cap[1]}, code ${MAX_ITEMS}` : '');
  const field = readme.match(/(\d+) characters per\s+field/);
  check('the README states the per-field cap', !!field);
  check('and it matches the endpoint constant',
    field && Number(field[1]) === MAX_FIELD_LEN,
    field ? `README ${field[1]}, code ${MAX_FIELD_LEN}` : '');
}
{
  const cols = (schema.match(/CREATE TABLE IF NOT EXISTS media_items \(([\s\S]*?)\n\);/) || [])[1];
  check('media_items still exists in schema-tools.sql', !!cols);
  const names = cols.split('\n')
    .map((l) => (l.trim().match(/^([a-z_]+)/) || [])[1])
    .filter((w) => w && w !== 'PRIMARY');
  check('every item field the sanitizer produces is a column',
    ITEM_FIELDS.every((f) => names.includes(f)), names.join(','));
  check('and the README names every one of them',
    ITEM_FIELDS.every((f) => readme.includes('`' + f + '`')));
  check('the README names the key the table is scoped by',
    readme.includes('`(user_email, item_id)`') && names.includes('user_email'));
  check('the README explains why the table is not prefixed',
    /not\*\* prefixed/.test(readme) && readme.includes('ff_'));
}
check('the proxy does not repeat the prefix its callers already add',
  !/error: 'Lookup failed/.test(endpointSrc['lookup.js'])
  && appSrc.includes("'Lookup failed: ' + err.message"));
check('the README names the secret the lookup proxy needs',
  readme.includes('`TMDB_API_KEY`'));
check('and describes both failure modes the code distinguishes',
  readme.includes('503') && endpointSrc['lookup.js'].includes('503')
  && endpointSrc['lookup.js'].includes('TMDB rejected the API key'));
check('the README documents the localStorage key being retired',
  readme.includes('`mv_library`'));
check('the README names the pure planner the migration turns on',
  readme.includes('`planMigration`'));
check('the README says how to run this test',
  readme.includes('node apps/media-vault/test/smoke.mjs'));

// ---------- 6. ISBN input ----------
// The gate this replaced was `/^\d{10,13}$/`, which rejected every ISBN-10
// ending in X — about one book in eleven — and accepted 11- and 12-digit
// strings that are not ISBNs at all. It lived in two files and the client's
// copy decided routing, so the same input could be searched for as a film.
// These are the properties that made it wrong, pinned so it cannot come back.
section('ISBN input');

check('an ISBN-10 whose check digit is X is a valid shape',
  isIsbnShape('043935806X') && isIsbnShape('052562483X'));
check('an all-digit ISBN-10 and ISBN-13 still are',
  isIsbnShape('0743273567') && isIsbnShape('9780743273565') && isIsbnShape('9798465662277'));
check('a length that is not an ISBN in any scheme is refused',
  !isIsbnShape('12345678901') && !isIsbnShape('978074327356') && !isIsbnShape('12345'));
check('X is refused where only a digit belongs',
  !isIsbnShape('978074327356X') && !isIsbnShape('04393X806X'));
check('the normaliser upper-cases, because OpenLibrary answers ISBN:…X and not ISBN:…x',
  normalizeIsbn('0-439-35806-x') === '043935806X'
  && normalizeIsbn(' 978 0 06 112008 4 ') === '9780061120084');
check('and it survives a missing value rather than throwing',
  normalizeIsbn(null) === '' && normalizeIsbn(undefined) === '');
{
  // Everything a publisher's page, a retailer listing or a spreadsheet puts
  // between the digits. Each of these came back "Invalid ISBN" before.
  const pasted = [
    '978–0–06–112008–4',  // en dashes
    '978‑0‑06‑112008‑4',  // non-breaking hyphens
    'ISBN 978-0-06-112008-4',                 // a pasted label
    'ISBN: 9780061120084',                    // and with a colon
    '9780061120084.',                         // a sentence's full stop
    '9780061120084​',                    // a zero-width space
    '978 0 06 112008 4',  // non-breaking spaces
  ];
  check('every way a real page writes an ISBN normalises to the same thirteen digits',
    pasted.every((p) => normalizeIsbn(p) === '9780061120084'),
    pasted.filter((p) => normalizeIsbn(p) !== '9780061120084').map((p) => JSON.stringify(p)).join(' '));
}
{
  check('a correct check digit is accepted, X and 13-digit alike',
    ['043935806X', '052562483X', '054792822X', '0743273567', '9780743273565',
      '9780061120084', '9798465662277', '9780262033848'].every(isbnCheckDigitValid));
  check('a single mistyped digit is caught',
    !isbnCheckDigitValid('9780743273566') && !isbnCheckDigitValid('0439358061'));
  check('and something that is not an ISBN at all is not "valid"',
    !isbnCheckDigitValid('978074327356') && !isbnCheckDigitValid('12345678901')
    && !isbnCheckDigitValid(''));
}
{
  // Routing, where the alternative is a film search. The Apollo case is the
  // one that matters: its digits alone normalise to a ten-character string
  // that isIsbnShape happily accepts.
  check('an attempt at an ISBN routes to the ISBN path however it was written',
    ['043935806X', '0-439-35806-x', '978–0–06–112008–4',
      'ISBN 978-0-06-112008-4', '978074327356', '12345678901'].every(looksLikeIsbn));
  check('and a film title does not, even one made mostly of digits',
    !['Blade Runner', '1984', 'Apollo 13 1995 1080p', 'The Matrix', 'Malcolm X',
      'Se7en', ''].some(looksLikeIsbn));
}
{
  // app.js has no module loader, so it carries its own copy of every rule it
  // needs. Copies of one rule drift; this is where that has to fail.
  //
  // NOTE: an earlier version of this section asserted the SHAPE test was not
  // duplicated into the client. That was right while the proxy owned every
  // ISBN message, and became wrong the moment the client had to tell "not an
  // ISBN" apart from "check digit wrong" before making a request. Pin the
  // copies against each other instead of forbidding them.
  const grab = (name, src) =>
    (src.match(new RegExp(`function ${name}\\((\\w+)\\) \\{\\r?\\n([\\s\\S]*?)\\r?\\n\\}`)) || [])[0];
  for (const name of ['normalizeIsbn', 'isIsbnShape', 'looksLikeIsbn', 'isbnCheckDigitValid']) {
    const inProxy = grab(name, commonSrc);
    const inApp = grab(name, appSrc);
    check(`${name} is defined once in the proxy and copied byte-for-byte into app.js`,
      !!inProxy && !!inApp && inProxy === inApp,
      !inProxy ? 'missing from common.js' : !inApp ? 'missing from app.js' : 'the two copies differ');
  }
}
{
  // OpenLibrary answers 200-with-an-empty-body while it is struggling, and that
  // is byte-for-byte how it answers for a book it has never catalogued — so the
  // one thing this endpoint most needs to tell apart, it could not tell apart
  // at all. It now asks twice. These pins are what stops "twice" drifting back
  // to once, or on to five, and what stops the retry ever making things worse.
  const src = endpointSrc['lookup.js'];
  const msOf = (name) => Number((src.match(new RegExp('const ' + name + ' = (\\d+);')) || [])[1]);
  const primary = msOf('ISBN_LOOKUP_MS');
  const delay = msOf('ISBN_RETRY_DELAY_MS');
  const retry = msOf('ISBN_RETRY_MS');
  const body = (src.match(/async function olSecondOpinion[\s\S]*?\r?\n\}/) || [''])[0];
  const inner = body.split('\n').slice(1).join('\n');

  check('the primary ISBN call is bounded, so a hung upstream is named rather than opaque',
    /fetchJson\(url, ISBN_LOOKUP_MS\)/.test(src) && /AbortSignal\.timeout\(timeoutMs\)/.test(src));
  check('an empty answer is asked again exactly once',
    (src.match(/olSecondOpinion\(/g) || []).length === 2);
  check('and the retry can neither loop nor call itself',
    !!body && !/\b(for|while)\b/.test(body) && !inner.includes('olSecondOpinion('));
  check('every failing path out of the retry returns null, so it can only turn a no into a yes',
    /if \(!res\.ok\) return null;/.test(body) && /catch \{\r?\n\s+return null;/.test(body));
  check('the retry is bounded too, on a tighter budget than the call it follows',
    /AbortSignal\.timeout\(ISBN_RETRY_MS\)/.test(body) && retry > 0 && retry < primary);
  // 21s is not arbitrary: it is the longest this endpoint was measured taking
  // before any retry existed. A second retry would put it back over.
  check('and the worst case stays under the 21s this endpoint was already measured taking',
    primary > 0 && delay > 0 && primary + delay + retry < 21000,
    `${primary} + ${delay} + ${retry} = ${primary + delay + retry}ms`);
  check('the client no longer tells the user to do the retry the proxy now does',
    !appSrc.includes('worth one retry') && appSrc.includes('returned nothing for it twice'));
  check('and the README’s "asks twice" and ten seconds are the numbers in the code',
    readme.includes('**asks twice**') && readme.includes('at **ten seconds**')
    && primary === 10000, `README says ten seconds; ISBN_LOOKUP_MS is ${primary}`);
}
{
  // The bulk bar is fixed-position, so nothing stops it floating over a page
  // that has no checkboxes on it. Leaving the library has to end select mode —
  // not merely hide the bar, which would restore it, still armed, on the way
  // back.
  check('leaving the library ends select mode rather than hiding the bar',
    /if \(!isLibrary && selectMode\) setSelectMode\(false\);/.test(appSrc));
  check('and every entry to select mode goes through one setter',
    /function setSelectMode\(on\)/.test(appSrc)
    && (appSrc.match(/^\s+selectMode = /gm) || []).length === 1);

  // ─── The Stats screen has no selection, deliberately ───
  // A decision, pinned so it cannot be undone by someone being helpful. The
  // ranked lists show AGGREGATES — "Brandon Sanderson · 47" — so a checkbox
  // beside one would mean selecting 47 rows the user is not looking at: the
  // off-screen-selection hazard by DESIGN rather than by accident. The lists
  // also cap at 50 entries, so any selection built from them would silently
  // miss the tail.
  //
  // The capability already exists in two clicks and does not need rebuilding:
  // a ranked row calls jumpToSearch, which lands in a filtered library view,
  // and Select All there already spans the whole filter.
  const statsHtml = readFileSync(join(appDir, 'index.html'), 'utf8');
  const statsBlock = (statsHtml.match(/<div[^>]*id="statsPage"[\s\S]*?\n<\/div>/) || [''])[0];
  check('the Stats page markup has no checkboxes, and that is a decision not an omission',
    !!statsBlock && !statsBlock.includes('type="checkbox"'));
  {
    const declOf = (name) => {
      const at = appSrc.indexOf('function ' + name + '(');
      if (at < 0) return '';
      const m = /\r?\n\}/.exec(appSrc.slice(at));
      return m ? appSrc.slice(at, at + m.index + m[0].length) : appSrc.slice(at);
    };
    const rendered = declOf('renderStats') + declOf('renderRankedList');
    check('and neither stats renderer emits one, or reads the selection at all',
      rendered.length > 0 && !/checkbox/i.test(rendered) && !rendered.includes('selectedIds'));
    // The call, with its paren, and the function it names. A bare substring
    // test passed happily when the call was renamed to `jumpToSearchDisabled`.
    check('a ranked row still routes to the filtered library, which is where selection lives',
      declOf('renderRankedList').includes('jumpToSearch(')
      && /function jumpToSearch\(/.test(appSrc));
  }
  check('and the README records the reasoning, so the decision outlives whoever made it',
    readme.includes('The Stats screen has no selection'));
}
{
  // The library filter, run rather than read. A ranked actor or producer on
  // the Stats page searches "all", and "all" did not read either field, so the
  // click landed on an empty library.
  const at = appSrc.indexOf('function getFilteredLibrary(');
  const end = /\r?\n\}/.exec(appSrc.slice(at));
  const src = at >= 0 && end ? appSrc.slice(at, at + end.index + end[0].length) : '';
  const shelf = [
    { id: 'film', type: 'movie', title: 'Harbour Lights', author: 'Dee Rector', actors: 'Ann Actor, Bob Player', producers: 'Pat Producer' },
    { id: 'show', type: 'series', title: 'Night Ferry', author: 'Lee Helm', actors: 'Cy Star', producers: 'Quinn Backer' },
    // No actors or producers at all, as an older row can be.
    { id: 'book', type: 'audiobook', title: 'Tide Tables', author: 'Wren Writer' },
  ];
  const find = (query, field = 'all', filter = 'all') => {
    const values = { searchInput: query, searchField: field };
    const document = { getElementById: (id) => ({ value: values[id] }) };
    return new Function('document', 'library', 'currentFilter',
      `${src}\nreturn getFilteredLibrary();`)(document, shelf, filter).map((i) => i.id).join();
  };
  check('searching everything for an actor finds that actor\'s item and no other',
    !!src && find('Bob Player') === 'film', `got "${find('Bob Player')}"`);
  check('and the same for a producer',
    find('Quinn Backer') === 'show', `got "${find('Quinn Backer')}"`);
  check('a title still matches, and a query nothing carries matches nothing',
    find('tide tables') === 'book' && find('zzz nobody') === '' && find('undefined') === '');
  check('the type filter still applies to an actor search',
    find('Bob Player', 'all', 'series') === '' && find('Bob Player', 'all', 'movie') === 'film');
  // The field each Stats list hands to the search, read off its call, has to be
  // one the filter finds that name through.
  const fieldOf = (list) =>
    (appSrc.match(new RegExp(`renderRankedList\\('${list}',[^)]*, '([^']+)', '[^']+'\\);`)) || [])[1];
  check('the Stats lists of actors and producers pass a field that finds them',
    find('Ann Actor', fieldOf('listActors') || 'none') === 'film'
    && find('Pat Producer', fieldOf('listProducers') || 'none') === 'film',
    `actors search "${fieldOf('listActors')}", producers search "${fieldOf('listProducers')}"`);
}
{
  // A selection that survives a view change can be acted on while its items
  // are off screen: select everything, filter to Movies, and Delete still
  // targeted the lot. Both paths that change what is shown have to prune it.
  const declOf = (name) => {
    const at = appSrc.indexOf('function ' + name + '(');
    return at < 0 ? '' : appSrc.slice(at, at + 500);
  };
  check('changing the type filter prunes the selection to what is shown',
    declOf('setFilter').includes('pruneSelectionToView();'));
  check('and so does typing in the search box',
    declOf('resetPageAndRender').includes('pruneSelectionToView();'));
  check('and pruning refreshes the bar, so the Select All label cannot go stale',
    declOf('pruneSelectionToView').includes('updateBulkBar();'));
}
{
  // Select All spans the whole filter, not the visible page. That is the
  // asked-for behaviour and it was invisible: one click could put thousands
  // into a selection while twenty rows were on screen.
  const declOf = (name) => {
    const at = appSrc.indexOf('function ' + name + '(');
    return at < 0 ? '' : appSrc.slice(at, at + 900);
  };
  check('the page slice has one definition that the bar and the render share',
    /function getPageView\(/.test(appSrc)
    && declOf('renderLibrary').includes('getPageView()')
    && declOf('updateBulkBar').includes('getPageView()'));
  check('the bulk bar says how many of the selection are off the page',
    appSrc.includes('not on this page'));
  check('and the Select All button names how many it would take',
    /Select all \$\{inFilter\.length\}/.test(appSrc)
    && /Deselect all \$\{inFilter\.length\}/.test(appSrc));
  const threshold = appSrc.match(/const TYPE_TO_DELETE_ABOVE = (\d+);/);
  check('a big delete asks for the number to be typed, not just an OK',
    !!threshold && declOf('bulkDelete').includes('TYPE_TO_DELETE_ABOVE')
    && declOf('bulkDelete').includes('prompt('), threshold ? threshold[1] : 'no threshold');
}
{
  // A bulk delete has no undo on the server and never will: there is no
  // deleted_at column and no trash table. The whole safety net is the copy the
  // client already holds, so these are the properties that make it a net.
  // Bounded by the function's own closing brace rather than by a character
  // count. The fixed 2000-char window this replaced had a hole that pointed
  // the wrong way: a pattern falling outside it gives indexOf -1, and the
  // ordering test below reads `-1 < n` as TRUE — so the check could go on
  // passing while the property it guards was broken. It also failed for the
  // honest reason the moment the function grew past the window.
  const declOf = (name) => {
    const at = appSrc.indexOf('function ' + name + '(');
    if (at < 0) return '';
    const m = /\r?\n\}/.exec(appSrc.slice(at));
    return m ? appSrc.slice(at, at + m.index + m[0].length) : appSrc.slice(at);
  };
  {
    const bd = declOf('bulkDelete');
    const capture = bd.indexOf('library.filter((item) => selectedIds.has(item.id))');
    const destroy = bd.indexOf('library = library.filter');
    check('the deleted rows are captured before the array that held them is filtered',
      capture >= 0 && destroy >= 0 && capture < destroy,
      capture < 0 ? 'the capture is gone' : destroy < 0 ? 'the filter is gone' : 'the capture happens after it');
  }
  check('and the restore goes through the upsert endpoint that round-trips ids',
    declOf('undoBulkDelete').includes("'/api/media-vault/items/bulk'"));
  check('the undo buffer never reaches localStorage',
    !/undo/i.test(appSrc.slice(appSrc.indexOf('migrateLocalIfNeeded')).slice(0, 1200))
    && !/localStorage/.test(declOf('undoBulkDelete') + declOf('offerUndo') + declOf('cancelUndo')));
  const window_ = appSrc.match(/const UNDO_WINDOW_SECONDS = (\d+);/);
  check('the window is a stated number of seconds', !!window_,
    window_ ? window_[1] : 'not found');
  check('and the toast admits that leaving the page finishes the delete',
    appSrc.includes('Closing this page will finish the delete'));
  check('a failed restore keeps the buffer for one retry, then names what was lost',
    declOf('undoBulkDelete').includes('undoFailures >= 2')
    && declOf('undoBulkDelete').includes('items are gone'));
  check('the README states the undo window and that a reload finishes the delete',
    /\*\*10 seconds\*\*/.test(readme)
    && readme.includes('Closing this page will')
    && readme.includes('memory only'));

  // The server counts the rows it really changed. Throwing that number away
  // and rewriting the client's copy regardless is how a screen goes quietly
  // wrong, which is the one failure this app was rebuilt to end.
  check('apiWrite hands the response body back instead of a bare true',
    /const body = await fn\(\);/.test(declOf('apiWrite'))
    && /return body == null \? true : body;/.test(declOf('apiWrite')));
  // The compatibility hinge: every call site reads a falsy answer as a failed
  // write. The shared helper answers {} for an empty body, which is truthy, and
  // this holds for a JSON `null` as well.
  check('and a success can never come back falsy, whatever the endpoint answers',
    !declOf('apiWrite').includes('return body;'));
  // These RUN the two wrappers, because the bug was in what they did with an
  // answer: a 200 carrying a page (an expired Access session, or Pages serving
  // index.html for an unrouted path) came back as null, which apiWrite reads as
  // a save that worked.
  {
    // The shared helper is run in the same context, because the page loads it
    // and apiFetch only hands over to it. `fetchStub` is that context's fetch.
    const wrappersOver = (fetchStub) => {
      const seen = { status: [], alerts: [] };
      const ctx = vm.createContext({
        fetch: fetchStub, AbortController, setTimeout, clearTimeout,
        setSaveStatus: (s) => seen.status.push(s), alert: (m) => seen.alerts.push(m),
        currentLibraryUrl: () => '/items', renderLibrary: () => {},
      });
      vm.runInContext(readFileSync(join(repoRoot, 'shared', 'js', 'fetch-json.js'), 'utf8'), ctx);
      vm.runInContext(`let library = [];\nasync ${declOf('apiFetch')}\nasync ${declOf('apiWrite')}`, ctx);
      return { apiFetch: ctx.apiFetch, apiWrite: ctx.apiWrite, seen };
    };
    const wrappers = (answer) => wrappersOver(async () => answer);
    const answerOf = (status, type, json) => ({
      ok: status >= 200 && status < 300, status,
      headers: { get: (h) => (h.toLowerCase() === 'content-type' ? type : null) }, json,
    });
    const settle = (p) => p.then((value) => ({ value }), (err) => ({ err }));

    const page = answerOf(200, 'text/html', async () => { throw new SyntaxError('x'); });
    const read = await settle(wrappers(page).apiFetch('/x'));
    check('apiFetch throws on a 200 that is a page, and says to sign in again',
      !!read.err && /sign in again/.test(read.err.message),
      read.err ? read.err.message : 'returned ' + JSON.stringify(read.value));

    const good = await settle(wrappers(answerOf(200, 'application/json', async () => ({ count: 3 }))).apiFetch('/x'));
    const refused = await settle(wrappers(answerOf(400, 'application/json', async () => ({ error: 'too many' }))).apiFetch('/x'));
    check('and still returns a JSON body, and still throws a refusal in its own words',
      !!good.value && good.value.count === 3 && !!refused.err && refused.err.message === 'too many',
      JSON.stringify(good.value) + ' / ' + (refused.err && refused.err.message));

    const w = wrappers(page);
    const wrote = await settle(w.apiWrite(() => w.apiFetch('/x')));
    check('so a write answered with a page is a failed save, and the dot says error',
      wrote.value === false && w.seen.status.at(-1) === 'error' && w.seen.alerts.length === 1,
      'returned ' + JSON.stringify(wrote.value) + ', status ' + w.seen.status.join(' > '));

    // What the shared helper adds: a read whose connection failed is tried once
    // more, a write never is, and a refusal carries its status.
    const failsOnce = (then) => {
      const stub = async () => { stub.calls += 1; if (stub.calls === 1) throw new TypeError('Failed to fetch'); return then; };
      stub.calls = 0;
      return stub;
    };
    const items = answerOf(200, 'application/json', async () => ({ items: [] }));
    const readStub = failsOnce(items);
    const reread = await settle(wrappersOver(readStub).apiFetch('/api/media-vault/items'));
    check('a library read whose connection fails once is tried again and resolves',
      Array.isArray(reread.value?.items) && readStub.calls === 2,
      `${readStub.calls} call(s), ${reread.err ? 'rejected: ' + reread.err.message : JSON.stringify(reread.value)}`);
    const writeStub = failsOnce(items);
    const rewrite = await settle(wrappersOver(writeStub).apiFetch('/api/media-vault/items', { method: 'POST' }));
    check('and a write whose connection fails is not sent twice',
      !!rewrite.err && writeStub.calls === 1, `${writeStub.calls} call(s)`);
    const conflict = await settle(wrappers(answerOf(409, 'application/json', async () => ({ error: 'x' }))).apiFetch('/x'));
    check('a refusal carries its status beside its message',
      conflict.err?.message === 'x' && conflict.err?.status === 409,
      `message ${conflict.err?.message}, status ${conflict.err?.status}`);
    const empty = wrappers(answerOf(204, null, async () => { throw new SyntaxError('x'); }));
    check('a write answered with no body at all is still a save',
      !!(await empty.apiWrite(() => empty.apiFetch('/x', { method: 'DELETE' }))) && empty.seen.status.at(-1) === 'synced',
      empty.seen.status.join(' > '));

    // The helper answers {} for a body it cannot parse. Every read here takes a
    // named field off the answer, so {} would put `undefined` in `library`.
    const cutShort = answerOf(200, 'application/json', async () => { throw new SyntaxError('x'); });
    const partial = await settle(wrappers(cutShort).apiFetch('/api/media-vault/items'));
    check('a read whose JSON was cut short throws rather than answering an empty object',
      /cut short/.test(partial.err?.message || ''),
      partial.err ? partial.err.message : 'returned ' + JSON.stringify(partial.value));

    const binder = stripComments(declOf('apiFetch'));
    check('apiFetch holds no fetch of its own',
      /\bfetchJson\(url, opts\)/.test(binder) && !/\bfetch\(/.test(binder), binder);
    const page_ = readFileSync(join(appDir, 'index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    const helperAt = page_.indexOf('src="/shared/js/fetch-json.js"');
    const appAt = page_.indexOf('src="app.js"');
    check('index.html loads /shared/js/fetch-json.js before app.js', helperAt >= 0 && appAt > helperAt,
      `fetch-json.js at ${helperAt}, app.js at ${appAt}`);
  }
  check('the two endpoints that measure their own work are both compared against',
    declOf('bulkSet').includes('agreesWithServer(res, ids.length)')
    && declOf('bulkDelete').includes('agreesWithServer(res, ids.length)'));
  // The URL is no longer a literal, and that is the point: it re-reads whichever
  // library is ON SCREEN. This asserted `apiFetch('/api/media-vault/items')`
  // until 2026-09-08 — right while a caller could only ever see their own rows,
  // and silently wrong once a shared library could be displayed, because the
  // recovery would replace somebody else's rows with the viewer's own, under
  // their name in the header, saying nothing. SHARE-AUDIT V3.
  check('a disagreement re-reads the library rather than alerting',
    declOf('agreesWithServer').includes('apiFetch(currentLibraryUrl())')
    && declOf('agreesWithServer').includes('library = data.items;')
    && !declOf('agreesWithServer').includes('alert('));
  check('and the library it re-reads is the one on screen, not always your own',
    /currentVault\s*\?\s*'\/api\/media-vault\/vault\?owner=' \+ encodeURIComponent\(currentVault\)\s*:\s*'\/api\/media-vault\/items'/
      .test(declOf('currentLibraryUrl')),
    'currentLibraryUrl must follow currentVault');
  check('and the failed-write recovery re-reads the same one',
    declOf('apiWrite').includes('apiFetch(currentLibraryUrl())'));
  // SHARE-AUDIT V7. A viewer sees `location` and `notes` on screen, which is
  // settled; a CSV they still hold after the share is revoked is a different
  // question. Off by DEFAULT and reversible — so this asserts the default and
  // the reversibility, not that export is impossible.
  check('export is off by default while viewing somebody else’s library',
    /let exportInViewMode = false;/.test(appSrc)
    && declOf('exportCSV').includes('!canWrite && !exportInViewMode'),
    'the guard must read the flag, not merely the mode');
  check('and it is a flag that can be turned back on, not a deletion',
    /function setExportInViewMode/.test(appSrc)
    && appSrc.includes("classList.toggle('allow-export'"));
  // The one that matters: `removed` names rows the server says it did not
  // delete, so restoring it would resurrect what another tab threw away.
  check('and a short delete count withdraws the undo instead of offering it',
    /if \(!await agreesWithServer\(res, ids\.length\)\) \{[\s\S]*?return;\r?\n  \}/.test(declOf('bulkDelete'))
    && declOf('bulkDelete').indexOf('agreesWithServer')
       < declOf('bulkDelete').indexOf('offerUndo(removed)'));
  check('the paths whose count is only an echo of the request are left alone',
    !declOf('undoBulkDelete').includes('agreesWithServer')
    && /count` is an echo/.test(appSrc));
  check('and the README says both that the counts are compared and that Undo is withdrawn',
    readme.includes('fewer rows than it named')
    && readme.includes('withdraws the Undo')
    && readme.includes('echo of the request'));
}
check('the proxy rejects a malformed ISBN by saying what it wanted',
  /10- or 13-digit ISBN/.test(endpointSrc['lookup.js'])
  && !endpointSrc['lookup.js'].includes("'Invalid ISBN'"));
{
  const declOf = (name) => {
    const at = appSrc.indexOf('function ' + name + '(');
    if (at < 0) return '';
    const m = /\r?\n\}/.exec(appSrc.slice(at));
    return m ? appSrc.slice(at, at + m.index + m[0].length) : appSrc.slice(at);
  };
  // Read in the function that must do it: the definition of the digit check,
  // and other features' lookups and bulk writes, all match a whole-file search.
  const resolve = declOf('resolveIsbn');
  check('but the proxy does NOT check the digit — that answer belongs to the client',
    !endpointSrc['lookup.js'].includes('isbnCheckDigitValid')
    && /if \(!isbnCheckDigitValid\(isbn\)\) return [^\n]*'checkdigit'/.test(resolve));
  // The pasted-list feature reuses what exists. If it ever grows an endpoint
  // of its own, the two checks in section 5 fail as well — this one names why.
  check('paste-add calls the lookup mode and the bulk endpoint that already exist',
    declOf('runIsbnPaste').includes('await resolveIsbn(')
    && resolve.includes('apiFetch(`/api/media-vault/lookup?mode=isbn&')
    && declOf('commitIsbnPaste').includes("apiFetch('/api/media-vault/items/bulk'"));
  const cap = appSrc.match(/const ISBN_PASTE_MAX = (\d+);/);
  check('a single paste-add run is capped, and the cap is a number the README states',
    !!cap && readme.includes(`up to **${cap[1]}**`), cap ? `code ${cap[1]}` : 'no cap found');
  check('and the run reports what it left out rather than truncating silently',
    appSrc.includes('leaving ${over} out'));
  // The modal's own Cancel sits beside this button. Two adjacent controls
  // reading 'Cancel' and doing different things is a coin toss for the user.
  check('the in-flight stop control is not a second button called Cancel',
    appSrc.includes("lookupBtn.textContent = 'Stop'")
    && !/lookupBtn\.textContent = 'Cancel'/.test(appSrc));
}

// ---------- 7. The duplicate scanner ----------
// The library it was written against holds 662 rows that share a title and a
// type with another row. Three of eight sampled author-disagreeing groups were
// separate works — Candyman (1992) and Candyman (2021), two unrelated novels
// called Burned — so the property that matters most here is not how much it
// finds. It is what it refuses to decide.
section('The duplicate scanner');

{
  const p = planDedupe([
    item({ id: 'a', title: 'Dune', type: 'movie' }),
    item({ id: 'b', title: 'Dune', type: 'audiobook' }),
    item({ id: 'c', title: 'Solaris', type: 'movie' }),
  ]);
  check('a library with nothing repeated produces no groups at all',
    p.groups.length === 0 && p.removable === 0);
  check('and the paperback and the audiobook of one title are not a repeat',
    p.scanned === 3);
}
{
  const rows = [
    item({ id: 'a', title: 'Dune', type: 'movie', addedAt: 20 }),
    item({ id: 'b', title: 'DUNE', type: 'movie', addedAt: 10 }),
  ];
  const g = planDedupe(rows).groups[0];
  check('a title differing only in case is the same group',
    !!g && g.loserIds.length === 1);
  check('and it is keyed exactly as the migration keys it, so the two can never disagree',
    g.key === mergeKey({ title: 'Dune', type: 'movie' }));
  check('the earliest row survives, so addedAt still answers when this entered the library',
    g.survivorId === 'b' && g.loserIds[0] === 'a');
}
{
  // CSV import stamps one Date.now() across every row it creates, so a whole
  // import shares a millisecond. Without the id tie-break the survivor would be
  // whichever row the database happened to return first.
  const tied = [
    item({ id: 'zz', title: 'Dune', type: 'movie', addedAt: 5 }),
    item({ id: 'aa', title: 'Dune', type: 'movie', addedAt: 5 }),
  ];
  check('rows added in the same millisecond still pick one survivor, deterministically',
    dupSurvivor(tied).id === 'aa' && dupSurvivor(tied.slice().reverse()).id === 'aa');
}
{
  const g = planDedupe([
    item({ id: 'a', title: 'Dune', type: 'movie', author: 'Villeneuve', addedAt: 1 }),
    item({ id: 'b', title: 'Dune', type: 'movie', author: 'Villeneuve', addedAt: 2 }),
  ]).groups[0];
  check('a byte-identical pair is marked identical and fills nothing',
    g.tier === 'identical' && Object.keys(g.fills).length === 0 && g.include);
}
{
  const g = planDedupe([
    item({ id: 'a', title: 'Dune', type: 'movie', author: 'Villeneuve', addedAt: 1 }),
    item({ id: 'b', title: 'Dune', type: 'movie', genre: 'Sci-Fi', cover: 'http://x/y.jpg', addedAt: 2 }),
  ]).groups[0];
  check('empty-versus-filled is not a disagreement, it is the merge doing its job',
    g.tier === 'mergeable' && g.include && g.conflicts.length === 0);
  check('and the blanks on the survivor are filled from the row that is about to go',
    g.fills.genre === 'Sci-Fi' && g.fills.cover === 'http://x/y.jpg');
  check('while a field the survivor already answered is never rewritten',
    !('author' in g.fills));
}
{
  // The one this feature exists to get right.
  const g = planDedupe([
    item({ id: 'a', title: 'Candyman', type: 'movie', author: 'Bernard Rose', addedAt: 1 }),
    item({ id: 'b', title: 'Candyman', type: 'movie', author: 'Nia DaCosta', addedAt: 2 }),
  ]).groups[0];
  check('two works that share a title and a type are flagged, never merged',
    g.tier === 'conflict' && g.include === false);
  check('and the group names the field and quotes BOTH values, because that is the decision',
    g.conflicts.length === 1 && g.conflicts[0].field === 'author'
    && g.conflicts[0].values.join(' vs ') === 'Bernard Rose vs Nia DaCosta');
}
{
  // Ticking a conflicting group is allowed — it is the user's call — and even
  // then the surviving row cannot lose anything it already said.
  const g = planDedupe([
    item({ id: 'a', title: 'Candyman', type: 'movie', author: 'Bernard Rose', addedAt: 1 }),
    item({ id: 'b', title: 'Candyman', type: 'movie', author: 'Nia DaCosta', genre: 'Horror', addedAt: 2 }),
  ]).groups[0];
  check('accepting a conflict can only discard the losing rows, never rewrite the surviving one',
    !('author' in g.fills) && g.fills.genre === 'Horror');
}
{
  const g = planDedupe([
    item({ id: 'a', title: 'Dune', type: 'movie', author: 'Hamilton Wright Mabie', addedAt: 1 }),
    item({ id: 'b', title: 'Dune', type: 'movie', author: 'hamilton wright mabie ', addedAt: 2 }),
  ]).groups[0];
  check('case and stray space are not a disagreement between two spellings of one name',
    g.tier === 'mergeable' && g.conflicts.length === 0);
}
{
  const noisy = planDedupe([
    item({ id: 'a', title: 'Dune', type: 'movie', genre: 'Sci-Fi', cover: 'a.jpg', addedAt: 1 }),
    item({ id: 'b', title: 'Dune', type: 'movie', genre: 'Adventure', cover: 'b.jpg', addedAt: 2 }),
  ]).groups[0];
  check('genre and cover disagreeing does NOT make a group need review',
    noisy.tier === 'mergeable' && noisy.include && noisy.conflicts.length === 0);
  check('and the survivor keeps its own genre and cover rather than taking the other',
    Object.keys(noisy.fills).length === 0);

  const sourced = planDedupe([
    item({ id: 'a', title: 'Candyman', type: 'movie', source_id: 'tmdb:movie:9529', addedAt: 1 }),
    item({ id: 'b', title: 'Candyman', type: 'movie', source_id: 'tmdb:movie:505262', addedAt: 2 }),
  ]).groups[0];
  check('but two different source ids are the strongest proof there is that these differ',
    sourced.tier === 'conflict' && !sourced.include);
}
{
  const p = planDedupe([
    item({ id: 'a', title: 'Deadpool', type: 'movie', addedAt: 1 }),
    item({ id: 'b', title: 'Deadpool', type: 'movie', addedAt: 2 }),
    item({ id: 'c', title: 'Deadpool', type: 'movie', addedAt: 3 }),
  ]);
  check('a group of three gives up two rows',
    p.groups.length === 1 && p.groups[0].loserIds.length === 2);
  check('and the count reported is rows, not groups — the number the user is about to lose',
    p.removable === 2);
}
{
  const p = planDedupe([
    item({ id: 'a', title: 'Zebra', type: 'movie', addedAt: 1 }),
    item({ id: 'b', title: 'Zebra', type: 'movie', addedAt: 2 }),
    item({ id: 'c', title: 'Apple', type: 'movie', author: 'One', addedAt: 1 }),
    item({ id: 'd', title: 'Apple', type: 'movie', author: 'Two', addedAt: 2 }),
  ]);
  check('conflicts sort to the top, so the decisions are not below hundreds of safe rows',
    p.groups[0].tier === 'conflict' && p.groups[0].title === 'Apple');
}
{
  check('the two field lists agree about what a merge may carry',
    DUP_BLOCKING_FIELDS.every((f) => DUP_MERGE_FIELDS.includes(f)),
    DUP_BLOCKING_FIELDS.filter((f) => !DUP_MERGE_FIELDS.includes(f)).join(','));
  check('and neither list contains the fields that ARE the key',
    !DUP_MERGE_FIELDS.includes('title') && !DUP_MERGE_FIELDS.includes('type'));
  check('genre and cover are the only fields a merge treats as noise',
    DUP_MERGE_FIELDS.filter((f) => !DUP_BLOCKING_FIELDS.includes(f)).join(',') === 'genre,cover');
  check('the rule is defined once rather than copied into the client',
    !appSrc.includes('DUP_BLOCKING_FIELDS') && !/function planDedupe\(/.test(appSrc));
}
{
  // The scanner finds and explains. Applying a group goes through the two
  // endpoints that already exist, already batch as transactions and already
  // feed the undo buffer — a second way to delete rows in bulk is exactly what
  // this app was rebuilt to stop having.
  const src = endpointSrc['duplicates.js'];
  check('the scan endpoint only ever reads',
    !/DELETE|INSERT|UPDATE/.test(src) && !src.includes('onRequestPost')
    && !src.includes('onRequestDelete') && src.includes('onRequestGet'));
  check('and it decides in the pure planner rather than in the handler',
    src.includes('planDedupe') && src.includes('_lib/dedupe.js'));
}
{
  const declOf = (name) => {
    const at = appSrc.indexOf('function ' + name + '(');
    if (at < 0) return '';
    const m = /\r?\n\}/.exec(appSrc.slice(at));
    return m ? appSrc.slice(at, at + m.index + m[0].length) : appSrc.slice(at);
  };
  const cd = declOf('commitDuplicates');
  check('the client applies a group through the endpoints that already exist',
    cd.includes("'/api/media-vault/items/bulk'")
    && cd.includes("'/api/media-vault/items/bulk-delete'"));
  // THE ORDERING BUG THIS EXISTS TO CATCH: delete first and a failure between
  // the two calls destroys the only copy of every field the merge was carrying.
  check('and it writes the merged survivors BEFORE deleting the rows they inherit from',
    cd.indexOf("items/bulk'") >= 0
    && cd.indexOf("items/bulk'") < cd.indexOf('items/bulk-delete'));
  check('the undo buffer carries the survivor as it was before the merge, not just the deletions',
    cd.includes('restore.push({ ...survivor })') && cd.includes('restore.push(...losers)'));
  check('a short delete count withdraws the undo here too',
    cd.includes('agreesWithServer(res, ids.length)')
    && cd.indexOf('agreesWithServer') < cd.indexOf('offerUndo('));
  check('and the toast says what really happened rather than borrowing the delete sentence',
    cd.includes('offerUndo(restore,') && /Merged \$\{chosen\.length\}/.test(cd));
  // Caught by driving it rather than by reading it: the buffer stopped being
  // "rows that are gone" the moment a merge put an EDITED row in it, and a
  // blind push then held the same id twice — a duplicate of the thing the user
  // had just finished de-duplicating.
  check('the restore replaces by id and appends only what is genuinely missing',
    declOf('undoBulkDelete').includes('library.map((i) => back.get(i.id) || i)')
    && !/library\.push\(\.\.\.rows\);/.test(appSrc));
  check('the head count is rebuilt on every tick, so it cannot lag the checkbox',
    declOf('toggleDupGroup').includes('renderDuplicateResults()'));
  check('a group naming a row this tab no longer holds is dropped before it can be rendered',
    declOf('runDuplicateScan').includes('library.some((i) => i.id === g.survivorId)'));
  check('nothing is written by opening the scanner',
    !declOf('runDuplicateScan').includes('apiWrite'));
}
{
  check('the README documents the scanner and the key it groups by',
    readme.includes('`/api/media-vault/duplicates`') && readme.includes('`planDedupe`'));
  check('and says plainly that a shared title is not proof of a duplicate',
    readme.includes('Candyman'));
  check('the README names the two fields a merge treats as noise',
    /`genre` and `cover`/.test(readme));
  // The Fill-blanks section says "never overwrites" too, so read the merge's
  // own paragraph.
  const mergePara = readme.split(/\r?\n\r?\n/).find((p) => /^Empty-versus-filled/m.test(p)) || '';
  check('and states that the merge never overwrites a value that is already there',
    mergePara.includes('never overwrites'));
}

// ---------- 8. The handlers, called in-process ----------
// The structural checks in section 3 read SQL text, so they cannot see WHICH
// email is bound. These can: every case runs the real handler as Ann, on a
// database where Bob holds rows under the SAME item ids, and compares Bob's
// rows before and after. example.com is a host the dev@localhost fallback does
// not cover.
section('The item handlers, called in-process');

const ANN = 'ann@x.org';
const BOB = 'bob@x.org';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const idRange = (from, to) => Array.from({ length: to - from }, (_, i) => 'i' + (from + i));

// Calls a handler the way Pages does: { request, env }, the identity a header.
const callerOn = (env) => async (handler, { who = ANN, body, query = '' } = {}) => {
  const headers = who ? { 'Cf-Access-Authenticated-User-Email': who } : {};
  const init = body === undefined ? { headers }
    : { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) };
  const request = new Request('https://example.com/api/media-vault/' + query, init);
  // A handler that throws is a red check, not the end of the run.
  try {
    const res = await handler({ request, env });
    return { status: res.status, body: await res.json() };
  } catch (err) {
    return { status: 'threw', body: { error: String(err) } };
  }
};

// A fresh database holding `annIds` for Ann and i0-i209 for Bob, written by SQL
// so that no handler is trusted to set up the test of another.
const twoLibraries = (annIds) => {
  const { db, sqlite } = fakeD1();
  const add = sqlite.prepare(
    'INSERT INTO media_items (user_email, item_id, type, title, location, added_at) VALUES (?, ?, ?, ?, ?, ?)');
  sqlite.exec('BEGIN');
  annIds.forEach((id, i) => add.run(ANN, id, 'movie', 'Ann ' + id, 'Ann shelf', i));
  idRange(0, 210).forEach((id, i) => add.run(BOB, id, 'movie', 'Bob ' + id, 'Bob shelf', i));
  sqlite.exec('COMMIT');
  const rows = (email) => sqlite.prepare('SELECT * FROM media_items WHERE user_email = ? ORDER BY added_at, item_id').all(email);
  const total = () => sqlite.prepare('SELECT count(*) AS n FROM media_items').get().n;
  const call = callerOn({ DB_TOOLS: db });
  // Bob's rows are as seeded, and nobody but the two of them holds any.
  const bobBefore = JSON.stringify(rows(BOB));
  const bobUntouched = () => JSON.stringify(rows(BOB)) === bobBefore
    && total() === rows(ANN).length + rows(BOB).length;
  return { sqlite, rows, call, bobUntouched };
};
const brief = (r) => JSON.stringify(r).slice(0, 300);

{
  // Each request is one the handler accepts from a signed-in caller, so the
  // missing identity is the only reason to refuse it.
  const calls = {
    'GET items': [itemsGet, {}],
    'POST items': [itemsPost, { body: item({ id: 'new' }) }],
    'DELETE items': [itemsDelete, { query: '?id=i1' }],
    'POST items/bulk': [bulkPost, { body: { items: [item({ id: 'new' })] } }],
    'POST items/bulk-update': [bulkUpdatePost, { body: { ids: ['i1'], set: { type: 'series' } } }],
    'POST items/bulk-delete': [bulkDeletePost, { body: { ids: ['i1'] } }],
    'GET duplicates': [duplicatesGet, {}],
  };
  for (const [name, [handler, req]] of Object.entries(calls)) {
    const lib = twoLibraries(idRange(0, 3));
    const annBefore = lib.rows(ANN);
    const refused = await lib.call(handler, { ...req, who: null });
    check(`${name} without an identity is a 401 that returns and changes nothing`,
      refused.status === 401 && same(Object.keys(refused.body), ['error'])
      && same(lib.rows(ANN), annBefore) && lib.bobUntouched(), brief(refused));
  }
  // And a database error is an answer, not a throw.
  for (const [name, [handler, req]] of Object.entries(calls)) {
    const lib = twoLibraries([]);
    lib.sqlite.exec('DROP TABLE media_items');
    const broken = await lib.call(handler, req);
    check(`a database error in ${name} is a 500 with an error`,
      broken.status === 500 && /^DB error: /.test(broken.body.error), brief(broken));
  }
}

{
  const lib = twoLibraries(['i2', 'i1']);
  const got = await lib.call(itemsGet);
  check('GET items answers with the caller’s rows only, oldest first',
    got.status === 200 && got.body.email === ANN && got.body.can_write === true
    && same(got.body.items?.map((i) => i.title), ['Ann i2', 'Ann i1']), brief(got));
}

{
  const lib = twoLibraries(idRange(0, 3));
  const others = () => lib.rows(ANN).filter((r) => r.item_id !== 'i1');
  const othersBefore = others();
  const sent = item({ id: 'i1', title: 'Changed', author: 'Someone', type: 'series', addedAt: 7 });
  const saved = await lib.call(itemsPost, { body: sent });
  const stored = lib.rows(ANN).find((r) => r.item_id === 'i1');
  check('POST items overwrites the caller’s row of that id and no other row of theirs',
    saved.status === 200 && saved.body.ok === true && same(rowToItem(stored), rowToItem({
      ...sent, item_id: 'i1', added_at: 7,
    })) && lib.rows(ANN).length === 3 && same(others(), othersBefore), brief(saved));
  check('and leaves another owner’s row of the same id alone', lib.bobUntouched());

  const added = await lib.call(itemsPost, { body: item({ id: 'brand-new', title: 'Added' }) });
  check('POST items adds a row for an id the caller does not hold',
    added.status === 200 && lib.rows(ANN).length === 4
    && lib.rows(ANN).some((r) => r.item_id === 'brand-new' && r.title === 'Added') && lib.bobUntouched(), brief(added));

  const before = lib.rows(ANN);
  const blank = await lib.call(itemsPost, { body: { id: 'bad', title: '   ' } });
  check('POST items refuses an item the sanitizer refuses, and stores nothing',
    blank.status === 400 && same(lib.rows(ANN), before), brief(blank));
  const notJson = await lib.call(itemsPost, { body: '{' });
  check('POST items answers a body that is not JSON with a 400', notJson.status === 400, brief(notJson));
}

{
  const lib = twoLibraries(idRange(0, 3));
  const gone = await lib.call(itemsDelete, { query: '?id=i1' });
  check('DELETE items removes the caller’s one row',
    gone.status === 200 && same(lib.rows(ANN).map((r) => r.item_id), ['i0', 'i2']), brief(gone));
  check('and leaves another owner’s row of the same id in place', lib.bobUntouched());
  const noId = await lib.call(itemsDelete);
  check('DELETE items without an id is a 400 that deletes nothing',
    noId.status === 400 && lib.rows(ANN).length === 2 && lib.bobUntouched(), brief(noId));
}

section('The bulk handlers, called in-process');

{
  // 200 ids, over the 90 one statement takes: i0-i99 are Ann's already.
  const lib = twoLibraries([...idRange(0, 100), 'kept']);
  const keptBefore = lib.rows(ANN).find((r) => r.item_id === 'kept');
  const items = idRange(0, 200).map((id) => item({ id, title: 'Imported ' + id }));
  const done = await lib.call(bulkPost, { body: { items } });
  const after = lib.rows(ANN);
  check('bulk upsert writes all of 200 items, over and beside what was there',
    done.status === 200 && done.body.count === 200 && after.length === 201
    && after.filter((r) => r.title === 'Imported ' + r.item_id).length === 200, brief(done));
  check('and is not a replace: a row the body does not name is unchanged',
    same(after.find((r) => r.item_id === 'kept'), keptBefore));
  check('and leaves another owner’s rows of the same ids alone', lib.bobUntouched());

  const mixed = await lib.call(bulkPost, { body: { items: [item({ id: 'good' }), { id: 'bad', title: '' }] } });
  check('bulk upsert with one item the sanitizer refuses is a 400 that stores none of them',
    mixed.status === 400 && same(lib.rows(ANN), after), brief(mixed));
}

{
  const lib = twoLibraries(idRange(0, MAX_ITEMS));
  const single = await lib.call(itemsPost, { body: item({ id: 'one-more' }) });
  check('POST items refuses a new row in a full library',
    single.status === 400 && lib.rows(ANN).length === MAX_ITEMS, brief(single));
  const edit = await lib.call(itemsPost, { body: item({ id: 'i5', title: 'Edited' }) });
  check('but still saves a change to a row a full library holds',
    edit.status === 200 && lib.rows(ANN).some((r) => r.item_id === 'i5' && r.title === 'Edited'), brief(edit));
  const bulk = await lib.call(bulkPost, { body: { items: [item({ id: 'i6' }), item({ id: 'one-more' })] } });
  check('bulk upsert refuses a batch that would pass the cap, and writes none of it',
    bulk.status === 400 && lib.rows(ANN).length === MAX_ITEMS
    && lib.rows(ANN).find((r) => r.item_id === 'i6').title === 'Ann i6', brief(bulk));
  const again = await lib.call(bulkPost, { body: { items: idRange(0, 200).map((id) => item({ id, title: 'Again' })) } });
  check('but rewrites 200 rows a full library already holds, since none of them is new',
    again.status === 200 && lib.rows(ANN).filter((r) => r.title === 'Again').length === 200, brief(again));
}

{
  const lib = twoLibraries(idRange(0, 205));
  const spared = () => lib.rows(ANN).filter((r) => Number(r.item_id.slice(1)) >= 200);
  const sparedBefore = spared();
  const set = { type: 'series', format: 'physical', location: '  Shelf B  ', series: 'S', genre: 'G' };
  // The last id is nobody's, so a count of ids sent is not a count of rows.
  const done = await lib.call(bulkUpdatePost, { body: { ids: [...idRange(0, 200), 'nobody'], set } });
  const changed = lib.rows(ANN).filter((r) => r.type === 'series' && r.format === 'physical'
    && r.location === 'Shelf B' && r.series === 'S' && r.genre === 'G').length;
  check('bulk update sets every field on all 200 rows, trimmed, with all five fields at once',
    done.status === 200 && changed === 200, `${changed} ${brief(done)}`);
  check('and reports the rows really changed, not the ids sent', done.body.count === 200, brief(done));
  check('and changes no row it was not given', same(spared(), sparedBefore) && lib.rows(ANN).length === 205);
  check('and leaves another owner’s rows of the same ids alone', lib.bobUntouched());

  const before = lib.rows(ANN);
  const title = await lib.call(bulkUpdatePost, { body: { ids: ['i1'], set: { title: 'All one title' } } });
  check('bulk update refuses a field that is not bulk-settable', title.status === 400
    && same(lib.rows(ANN), before), brief(title));
  const badType = await lib.call(bulkUpdatePost, { body: { ids: ['i1'], set: { type: 'vinyl' } } });
  check('bulk update refuses a type outside the list', badType.status === 400
    && same(lib.rows(ANN), before), brief(badType));
}

{
  const lib = twoLibraries(idRange(0, 205));
  const done = await lib.call(bulkDeletePost, { body: { ids: [...idRange(0, 200), 'nobody'] } });
  check('bulk delete removes all 200 named rows and only those',
    done.status === 200 && same(lib.rows(ANN).map((r) => r.item_id), idRange(200, 205)), brief(done));
  check('and reports the rows really deleted, not the ids sent', done.body.count === 200, brief(done));
  check('and leaves another owner’s rows of the same ids in place', lib.bobUntouched());
  const none = await lib.call(bulkDeletePost, { body: { ids: [] } });
  check('bulk delete with no ids is a 400, never a delete of everything',
    none.status === 400 && lib.rows(ANN).length === 5 && lib.bobUntouched(), brief(none));
}

section('The duplicates handler, called in-process');

{
  // Ann repeats one title; Bob repeats another, and holds Ann's title too.
  const lib = twoLibraries(['i1', 'i2', 'i3']);
  lib.sqlite.exec(`UPDATE media_items SET title = 'Dune' WHERE item_id IN ('i1', 'i2');
    UPDATE media_items SET title = 'Solaris' WHERE user_email = '${BOB}' AND item_id IN ('i3', 'i4')`);
  const annBefore = lib.rows(ANN);
  const bobBefore = lib.rows(BOB);
  const scan = await lib.call(duplicatesGet);
  check('GET duplicates scans the caller’s rows and none of another owner’s',
    scan.status === 200 && scan.body.scanned === 3 && scan.body.removable === 1
    && same(scan.body.groups?.map((g) => [g.title, g.survivorId, g.loserIds]), [['Dune', 'i1', ['i2']]]), brief(scan));
  check('and writes nothing', same(lib.rows(ANN), annBefore) && same(lib.rows(BOB), bobBefore));
}

section('The sharing and vault handlers, called in-process');

// Headers in mixed case on purpose: an owner is stored exactly as the header
// gave it and a viewer lowercased, and only a header with capitals can tell a
// bind that keeps to that from one that does not.
const OWNER = 'Ann.Lee@X.org';
const VIEWER = 'Bob@X.org';
const VIEWER_STORED = 'bob@x.org';
const CAT = 'cat@x.org';
const DEE = 'dee@x.org';
const CANDIDATES = `${OWNER}, ${VIEWER}, ${CAT}, ${DEE}`;

// Four people, two libraries that matter, and a third under the owner's address
// in lower case, which nobody was ever given.
const shareWorld = ({ shares = [], candidates = CANDIDATES } = {}) => {
  const { db, sqlite } = fakeD1();
  const add = sqlite.prepare(
    'INSERT INTO media_items (user_email, item_id, type, title, added_at) VALUES (?, ?, ?, ?, ?)');
  add.run(OWNER, 'a2', 'movie', 'Ann second', 2);
  add.run(OWNER, 'a1', 'movie', 'Ann first', 1);
  add.run(VIEWER, 'a1', 'movie', 'Bob first', 1);
  add.run(OWNER.toLowerCase(), 'a1', 'movie', 'Lower-case library', 1);
  const grant = sqlite.prepare('INSERT INTO media_shares (owner_email, viewer_email, created_at) VALUES (?, ?, ?)');
  shares.forEach(([owner, viewer], i) => grant.run(owner, viewer, i + 1));
  const grants = () => sqlite.prepare('SELECT owner_email, viewer_email FROM media_shares ORDER BY owner_email, viewer_email')
    .all().map((r) => [r.owner_email, r.viewer_email]);
  const call = callerOn({ DB_TOOLS: db, MV_SHARE_CANDIDATES: candidates });
  const readAs = (who, owner = OWNER) => call(vaultGet, { who, query: '?owner=' + encodeURIComponent(owner) });
  return { sqlite, call, grants, readAs };
};
const refusedVault = (r) => r.status === 403 && same(Object.keys(r.body), ['error']);

{
  const calls = {
    'GET shares': [sharesGet, {}],
    'POST shares': [sharesPost, { body: { email: CAT } }],
    'DELETE shares': [sharesDelete, { query: '?email=' + VIEWER_STORED }],
    'GET vault': [vaultGet, { query: '?owner=' + encodeURIComponent(OWNER) }],
    'POST migrate': [migratePost, { body: { items: [item({ id: 'new' })] } }],
  };
  for (const [name, [handler, req]] of Object.entries(calls)) {
    const world = shareWorld({ shares: [[OWNER, VIEWER_STORED]] });
    const items = () => world.sqlite.prepare('SELECT * FROM media_items ORDER BY user_email, item_id').all();
    const itemsBefore = items();
    const refused = await world.call(handler, { ...req, who: null });
    check(`${name} without an identity is a 401 that returns and changes nothing`,
      refused.status === 401 && same(Object.keys(refused.body), ['error'])
      && same(world.grants(), [[OWNER, VIEWER_STORED]]) && same(items(), itemsBefore), brief(refused));

    world.sqlite.exec('DROP TABLE media_shares; DROP TABLE media_items');
    const broken = await world.call(handler, { ...req, who: OWNER });
    check(`a database error in ${name} is a 500 with an error`,
      broken.status === 500 && /^DB error: /.test(broken.body.error), brief(broken));
  }
}

{
  // One share, from before it exists to after it is withdrawn.
  const world = shareWorld({ shares: [[OWNER, DEE]] });
  const early = await world.readAs(VIEWER);
  check('GET vault refuses a viewer before the owner shares', refusedVault(early), brief(early));

  const shared = await world.call(sharesPost, { who: OWNER, body: { email: '  BOB@x.org ' } });
  check('POST shares stores the owner as the header gave it and the viewer lowercased',
    shared.status === 200 && shared.body.email === VIEWER_STORED
    && same(world.grants(), [[OWNER, VIEWER_STORED], [OWNER, DEE]]), brief([shared, world.grants()]));
  const twice = await world.call(sharesPost, { who: OWNER, body: { email: VIEWER_STORED } });
  check('and sharing twice is one grant', twice.status === 200 && world.grants().length === 2, brief(twice));

  const read = await world.readAs(VIEWER);
  check('GET vault then gives a viewer whose header has capitals the owner’s items and no others, read-only',
    read.status === 200 && read.body.owner === OWNER && read.body.can_write === false
    && same(read.body.items?.map((i) => i.title), ['Ann first', 'Ann second']), brief(read));
  const outsider = await world.readAs(CAT);
  check('and still refuses somebody it was not shared with', refusedVault(outsider), brief(outsider));
  const back = await world.readAs(OWNER, VIEWER);
  check('and the share runs one way: the owner cannot read the viewer’s library', refusedVault(back), brief(back));
  const lower = await world.readAs(VIEWER, OWNER.toLowerCase());
  check('and the owner is matched exactly: the same address in lower case is another library',
    refusedVault(lower), brief(lower));
  const noOwner = await world.call(vaultGet, { who: VIEWER });
  check('GET vault without an owner is a 400', noOwner.status === 400 && !noOwner.body.items, brief(noOwner));

  const before = world.grants();
  await world.call(sharesDelete, { who: VIEWER, query: '?email=' + DEE });
  check('DELETE shares by a viewer cannot withdraw the owner’s share with somebody else',
    same(world.grants(), before), brief(world.grants()));
  const noEmail = await world.call(sharesDelete, { who: OWNER });
  check('DELETE shares without an address is a 400 that withdraws nothing',
    noEmail.status === 400 && same(world.grants(), before), brief(noEmail));

  const gone = await world.call(sharesDelete, { who: OWNER, query: '?email=' + encodeURIComponent(VIEWER) });
  check('DELETE shares by the owner withdraws that one share, whatever its letter case',
    gone.status === 200 && same(world.grants(), [[OWNER, DEE]]), brief([gone, world.grants()]));
  const late = await world.readAs(VIEWER);
  check('and GET vault refuses the viewer again', refusedVault(late), brief(late));
  const outsiderLate = await world.readAs(CAT);
  check('and still refuses the outsider', refusedVault(outsiderLate), brief(outsiderLate));
}

{
  const world = shareWorld({ shares: [[OWNER, VIEWER_STORED], [OWNER, DEE], [VIEWER, CAT]] });
  const lists = async (who) => {
    const r = await world.call(sharesGet, { who });
    return [r.status, r.body.email, r.body.sharedByMe?.map((s) => s.email), r.body.sharedWithMe?.map((s) => s.email),
      r.body.candidates, r.body.candidateCount];
  };
  const owner = await lists(OWNER);
  check('GET shares lists what the owner gave, and offers only people not yet given it',
    same(owner, [200, OWNER, [VIEWER_STORED, DEE], [], [CAT], 4]), brief(owner));
  const viewer = await lists(VIEWER);
  check('GET shares lists both directions for a person who has both',
    same(viewer, [200, VIEWER, [CAT], [OWNER], [OWNER.toLowerCase(), DEE], 4]), brief(viewer));
  const cat = await lists(CAT);
  check('and shows a third person only the share made to them',
    same(cat, [200, CAT, [], [VIEWER], [OWNER.toLowerCase(), VIEWER_STORED, DEE], 4]), brief(cat));
}

{
  const world = shareWorld();
  const refusals = {
    'a body that is not JSON': ['{', /Invalid JSON/],
    'something that is not an address': [{ email: 'bob' }, /Needs an email address/],
    'the caller’s own address in another letter case': [{ email: 'ANN.LEE@x.org' }, /your own library/],
    'an address that cannot sign in': [{ email: 'stranger@x.org' }, /cannot sign in/],
  };
  for (const [what, [body, says]] of Object.entries(refusals)) {
    const r = await world.call(sharesPost, { who: OWNER, body });
    check(`POST shares refuses ${what}, and stores nothing`,
      r.status === 400 && says.test(r.body.error) && world.grants().length === 0, brief(r));
  }
  const blank = shareWorld({ candidates: null });
  const closed = await blank.call(sharesPost, { who: OWNER, body: { email: CAT } });
  check('POST shares refuses everybody when the candidate list is not configured',
    closed.status === 400 && /not configured/.test(closed.body.error) && blank.grants().length === 0, brief(closed));

  const many = Array.from({ length: 50 }, (_, i) => `v${i}@x.org`);
  const full = shareWorld({ shares: many.map((v) => [OWNER, v]), candidates: [...many, CAT].join(' ') });
  const over = await full.call(sharesPost, { who: OWNER, body: { email: CAT } });
  check('POST shares refuses a 51st person', over.status === 400 && full.grants().length === 50, brief(over));
  const held = await full.call(sharesPost, { who: OWNER, body: { email: 'v3@x.org' } });
  check('but not one the owner already shares with', held.status === 200 && full.grants().length === 50, brief(held));
}

section('Rows added at one moment keep the order they were added in');

{
  // A CSV import gives all its rows one added_at. The ids sort differently from
  // the order the rows went in, so a read that sorts by added_at alone shows it.
  const IMPORTED = ['z', 'm', 'a', 'q'];
  const world = shareWorld({ shares: [['tie@x.org', VIEWER_STORED]] });
  const add = world.sqlite.prepare(
    'INSERT INTO media_items (user_email, item_id, type, title, added_at) VALUES (?, ?, ?, ?, ?)');
  // One title, so the four are one group. The survivor is picked by id (a).
  IMPORTED.forEach((id) => add.run('tie@x.org', id, 'movie', 'Dune', 5));
  add.run('tie@x.org', 'zz-earlier', 'movie', 'Alien', 4);
  const expected = ['zz-earlier', ...IMPORTED];

  const own = await world.call(itemsGet, { who: 'tie@x.org' });
  check('GET items sorts by added_at, then by the order added',
    same(own.body.items?.map((i) => i.id), expected), brief(own.body.items?.map((i) => i.id)));
  const lent = await world.readAs(VIEWER, 'tie@x.org');
  check('GET vault does the same',
    same(lent.body.items?.map((i) => i.id), expected), brief(lent.body.items?.map((i) => i.id)));
  const scan = await world.call(duplicatesGet, { who: 'tie@x.org' });
  check('GET duplicates lists a group’s losing rows in that order',
    same(scan.body.groups?.map((g) => g.loserIds), [['z', 'm', 'q']]), brief(scan));
}

section('The migration handler, called in-process');

{
  const lib = twoLibraries(idRange(0, 3));
  const annBefore = lib.rows(ANN);
  const items = [
    { ...item({ id: 'x1', title: 'ANN I0', type: 'movie' }) },            // held, in another letter case
    { ...item({ id: 'x2', title: 'Ann i0', type: 'audiobook' }) },        // held title, another type
    { ...item({ id: 'x3', title: 'Bob i5', type: 'movie' }), user_email: BOB }, // only Bob holds it
    { ...item({ id: 'i1', title: 'New under a taken id', type: 'movie' }) },
    { ...item({ id: 'x4', title: 'bob I5', type: 'movie' }) },            // repeats x3
  ];
  const moved = await lib.call(migratePost, { body: { items } });
  const added = () => lib.rows(ANN).filter((r) => !annBefore.some((b) => b.item_id === r.item_id));
  check('POST migrate inserts only the items whose title and type the caller does not hold',
    moved.status === 200 && moved.body.imported === 3 && moved.body.skipped === 2
    && same(added().map((r) => [r.title, r.type]).sort(),
      [['Ann i0', 'audiobook'], ['Bob i5', 'movie'], ['New under a taken id', 'movie']]), brief([moved, added()]));
  check('and leaves every row the caller held as it was',
    same(lib.rows(ANN).filter((r) => annBefore.some((b) => b.item_id === r.item_id)), annBefore));
  check('and writes under the caller’s email only', lib.bobUntouched());
  const again = await lib.call(migratePost, { body: { items } });
  check('and the same call again inserts nothing',
    again.status === 200 && again.body.imported === 0 && again.body.skipped === 5 && lib.rows(ANN).length === 6, brief(again));

  const before = lib.rows(ANN);
  for (const [what, body] of Object.entries({
    'one item the sanitizer refuses': { items: [item({ id: 'ok', title: 'Fine' }), { id: 'bad', title: '' }] },
    'no items list': { items: 'all' },
    'a body that is not JSON': '{',
  })) {
    const r = await lib.call(migratePost, { body });
    check(`POST migrate with ${what} is a 400 that stores nothing`,
      r.status === 400 && same(lib.rows(ANN), before), brief(r));
  }

  const full = twoLibraries(idRange(0, MAX_ITEMS));
  const over = await full.call(migratePost, { body: { items: [item({ id: 'one-more' })] } });
  check('POST migrate refuses to pass the library cap',
    over.status === 400 && full.rows(ANN).length === MAX_ITEMS, brief(over));
}

section('The lookup handler, called in-process on a stubbed fetch');

{
  const KEY = 'made-up-key';
  const ISBN = '043935806X';
  const BOOK_URL = `https://openlibrary.org/api/books?bibkeys=ISBN:${ISBN}&format=json&jscmd=data`;
  const COVER_URL = `https://openlibrary.org/search.json?isbn=${ISBN}&limit=1&fields=cover_i`;
  const FOUND = {
    title: 'A Book', authors: [{ name: 'One' }, { name: 'Two' }],
    subjects: ['a', 'b', 'c', 'd'].map((name) => ({ name })), cover: { large: 'https://covers.example/L.jpg' },
  };
  const answer = (body, status = 200) => () => new Response(JSON.stringify(body), { status });
  const realFetch = globalThis.fetch;
  // `replies` are used in order, one a call. A call past the last one throws, so
  // nothing here can reach the network.
  const lookup = async (query, replies = [], { who = ANN, env = { TMDB_API_KEY: KEY } } = {}) => {
    const urls = [];
    globalThis.fetch = async (url) => {
      const reply = replies[urls.length];
      urls.push(String(url));
      if (!reply) throw new Error('no canned answer');
      return reply();
    };
    try {
      return { ...await callerOn(env)(lookupGet, { who, query }), urls };
    } finally {
      globalThis.fetch = realFetch;
    }
  };

  const anon = await lookup('?mode=isbn&isbn=' + ISBN, [answer({ ['ISBN:' + ISBN]: FOUND })], { who: null });
  check('GET lookup without an identity is a 401 that asks nobody',
    anon.status === 401 && anon.urls.length === 0, brief(anon));
  const short = await lookup('?mode=isbn&isbn=04393580', [answer({})]);
  check('GET lookup refuses a number that is not an ISBN with a 400, and asks nobody',
    short.status === 400 && /ISBN/.test(short.body.error) && short.urls.length === 0, brief(short));
  for (const mode of ['video-title', 'video-person', 'video-detail']) {
    const r = await lookup(`?mode=${mode}&q=Alien&id=1`, [answer({})], { env: {} });
    check(`GET lookup ${mode} with no TMDB key is a 503 that asks nobody`,
      r.status === 503 && /TMDB_API_KEY/.test(r.body.error) && r.urls.length === 0, brief(r));
  }
  const unknown = await lookup('?mode=music');
  check('GET lookup refuses a mode it does not have', unknown.status === 400, brief(unknown));

  const book = await lookup('?mode=isbn&isbn=0-439-35806-x', [answer({ ['ISBN:' + ISBN]: FOUND })], { env: {} });
  check('GET lookup finds a book by ISBN in one request, with no TMDB key',
    book.status === 200 && same(book.urls, [BOOK_URL]) && same(book.body, { found: true, book: {
      title: 'A Book', authors: 'One, Two', genre: 'a, b, c', cover: 'https://covers.example/L.jpg' } }), brief(book));
  const bare = await lookup('?mode=isbn&isbn=' + ISBN,
    [answer({ ['ISBN:' + ISBN]: { title: 'Bare' } }), answer({ docs: [{ cover_i: 77 }] })]);
  check('and asks for a cover when the edition has none',
    same(bare.urls, [BOOK_URL, COVER_URL])
    && bare.body.book?.cover === 'https://covers.openlibrary.org/b/id/77-L.jpg', brief(bare));
  const bareFailed = await lookup('?mode=isbn&isbn=' + ISBN, [answer({ ['ISBN:' + ISBN]: { title: 'Bare' } })]);
  check('and still returns the book when that second request fails',
    bareFailed.status === 200 && bareFailed.body.book?.title === 'Bare' && bareFailed.body.book.cover === ''
    && bareFailed.urls.length === 2, brief(bareFailed));
  const second = await lookup('?mode=isbn&isbn=' + ISBN, [answer({}), answer({ ['ISBN:' + ISBN]: FOUND })]);
  check('an empty answer is asked once more before it is believed',
    second.body.found === true && same(second.urls, [BOOK_URL, BOOK_URL]), brief(second));
  const nobody = await lookup('?mode=isbn&isbn=' + ISBN, [answer({}), answer({}, 500)]);
  check('and a failed second try is “not found”, not an error',
    nobody.status === 200 && same(nobody.body, { found: false }) && nobody.urls.length === 2, brief(nobody));

  const down = await lookup('?mode=isbn&isbn=' + ISBN, [answer({}, 500)]);
  check('an upstream that answers with an error is a 502 that says so',
    down.status === 502 && down.body.error === 'Upstream error 500', brief(down));
  const unreachable = await lookup('?mode=book-title&q=Dune');
  check('an upstream that cannot be reached is a 502, not a throw',
    unreachable.status === 502 && unreachable.body.error === 'no canned answer', brief(unreachable));
  const slow = await lookup('?mode=isbn&isbn=' + ISBN,
    [() => { throw new DOMException('timed out', 'TimeoutError'); }]);
  check('an upstream that times out is a 502 that names the service',
    slow.status === 502 && /^OpenLibrary didn’t answer/.test(slow.body.error), brief(slow));

  const film = await lookup('?mode=video-title&q=Alien&year=1979',
    [answer({ results: [{ id: 348, title: 'Alien', release_date: '1979-05-25', poster_path: '/p.jpg', overview: 'O', secret: 1 }] })]);
  check('GET lookup finds a film with the key, and answers without it or the raw payload',
    film.status === 200 && film.urls.length === 1 && film.urls[0].startsWith('https://api.themoviedb.org/3/search/movie?')
    && new URL(film.urls[0]).searchParams.get('api_key') === KEY && !JSON.stringify(film.body).includes(KEY)
    && same(film.body.results, [{ id: 348, title: 'Alien', year: '1979',
      poster: 'https://image.tmdb.org/t/p/w92/p.jpg', overview: 'O', kind: 'movie' }]), brief(film));
  const badKey = await lookup('?mode=video-title&q=Alien', [answer({}, 401)]);
  check('a key TMDB rejects is a 502 that names the secret and not its value',
    badKey.status === 502 && /TMDB_API_KEY/.test(badKey.body.error) && !badKey.body.error.includes(KEY), brief(badKey));
}

process.exit(summary() === 0 ? 0 : 1);
