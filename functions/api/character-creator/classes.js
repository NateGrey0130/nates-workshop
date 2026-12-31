// GET /api/character-creator/classes — all published RCC/OCC definitions.
// Optional filters: ?system=<a GAME_SYSTEMS value, js/class-keys.js>  ?category=rcc|occ
//
// ?include_retired=1 also returns classes that have been retired, flagged with
// `_retired: true`. Exclusion is the default so a caller that forgets the
// parameter shows a clean list rather than offering a retired class. No page
// sends it: a page that needs a retired class's name uses ?names=1 below.
//
// ?names=1 is the label projection — { id, name } per published class, read
// straight off the table with no parsing. Deliberately unfiltered and retired
// included: its one job is turning a class_id into a display name, and a
// character on a retired class must keep its label. To find the callers, grep
// apps/ for `classes?names=1`. Without it a page downloads every parsed class
// to label a short roster.
//
// Classes live in D1 (imported_classes) and arrive by data script
// (apps/character-creator/db/*.sql); no endpoint writes them. The markdown format
// is unchanged — it is the same file content, just stored rather than shipped.

import { getUserEmail, unauthorized, json } from './_lib/auth.js';
import { loadPublished } from './_lib/class-store.js';

// A hash of this file (without the next line) and of every file it imports, to
// any depth: the code that turns a row into the body. Do not work it out by
// hand. When one of those files changes, smoke fails and prints the line to
// paste here (test/checks/server-plumbing.mjs, "The class list tag moves ...").
export const CLASS_LIST_CODE = '713ac14943a6e73d';

export async function onRequestGet({ request, env }) {
  if (!getUserEmail(request)) return unauthorized();

  const url = new URL(request.url);
  const systemFilter = url.searchParams.get('system');
  const categoryFilter = url.searchParams.get('category');

  const includeRetired = url.searchParams.get('include_retired') === '1';

  // This is the app's heaviest response — ~750KB of parsed class markdown
  // when this was written (2026-08-23) and growing with every import, fetched
  // whole by the wizard on load (`api('classes')` in the creator's app.js) and
  // by system elsewhere — and between imports and deploys it never changes. The
  // validator has two parts. CLASS_LIST_CODE is the code that builds the body,
  // so a deploy that changes the parser changes the tag. One aggregate is the
  // rows: publish, edit, retire and restore all stamp updated_at (and the count
  // catches anything that would not). A warm boot revalidates to an empty 304
  // instead of re-downloading the catalog. The browser does the caching; api()
  // needs no change, because fetch handles If-None-Match/304 transparently. One
  // validator serves every filter variant of this URL — a change anywhere
  // conservatively refreshes them all, and each URL's cache entry keeps its own
  // body. `no-cache` means "store, but revalidate every time", never "serve
  // stale"; private because the whole site is.
  const state = await env.DB.prepare(
    "SELECT count(*) AS n, max(updated_at) AS ts FROM imported_classes WHERE status = 'published'"
  ).first().catch(() => null);
  const etag = state ? `W/"classes-${CLASS_LIST_CODE}-${state.n}-${String(state.ts || '').replace(/[^0-9]/g, '')}"` : null;
  const headers = etag ? { ETag: etag, 'Cache-Control': 'private, no-cache' } : {};
  if (etag && request.headers.get('If-None-Match') === etag) {
    return new Response(null, { status: 304, headers });
  }

  if (url.searchParams.get('names') === '1') {
    const { results } = await env.DB.prepare(
      "SELECT class_id AS id, name FROM imported_classes WHERE status = 'published' ORDER BY name"
    ).all();
    return json({ classes: results }, 200, headers);
  }

  const { classes: all, failures } = await loadPublished(env, { includeRetired });
  const classes = all.filter((c) =>
    (!systemFilter || c.system === systemFilter) &&
    (!categoryFilter || c.category === categoryFilter));

  return json({ classes, failures }, 200, headers);
}
