// What every endpoint stands on and none of them is about: D1's hundred-bind
// ceiling, the Access token check and the Claude spend log behind it, and
// paging.
//
// Four sections lifted out of smoke.mjs whole on 2026-10-10. They were two
// runs there, not one - the bind sections sat some 3,000 lines above the
// other two - and they are together here because they are one subject. They
// now run at the position the bind sections held. No section reads state
// another one leaves, so the order between them and their old neighbours was
// never load-bearing.
//
// `paging` and the three bindings of `_lib/sql-chunk.js` are used here and
// nowhere else in the suite. The body moved verbatim, apart from the two
// `import()` paths, which are one directory deeper from here.

import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, posix } from 'node:path';
import { paging } from '../../../../functions/api/character-creator/_lib/paging.js';
import { chunks, D1_MAX_BINDS, BIND_CHUNK } from '../../../../functions/api/character-creator/_lib/sql-chunk.js';
import { jsonWithEtag } from '../../../../functions/api/character-creator/_lib/etag.js';
import { requireMember } from '../../../../functions/api/character-creator/_lib/auth.js';
import { once } from '../../../../functions/api/character-creator/_lib/once.js';
import { loadCharacterClass } from '../../../../functions/api/character-creator/_lib/class-loader.js';
import { loadPublished } from '../../../../functions/api/character-creator/_lib/class-store.js';
import * as classesRoute from '../../../../functions/api/character-creator/classes.js';
import { parseClassMarkdown } from '../../js/parser.js';
import { appDir, repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['SQL bind chunking', 'No query binds an unbounded list',
  'Who is signed in is read in one file', 'Access JWT verification',
  'The browser Claude proxy forwards only the fields it checked',
  'A person is limited to 100 Claude calls a day', 'Paging',
  'One revalidating answer, one member guard', 'A load made once per request',
  'The class list tag moves with the code that builds the list',
  'One bad class row does not fail the class list',
  'A deleted character is read by nothing', 'A deleted campaign is read by nothing',
  'A transfer is refused before the database is read', 'Client error reporting',
  'Undo restores only a play pool', 'Two writes that must land together share one batch',
  'The NPC library list is paged', 'Four routes answer writes only',
  'One browser fetch helper', 'One json() and one image upload check'];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- D1 binds 100 parameters per statement, and no more ----------
// Measured against the real binding, not assumed:
//   binds 100 -> ok, binds 101 -> D1_ERROR: too many SQL variables
//
// So any query building `IN (?,?,...)` from a list that grows with user data
// has to chunk. Four files already did, privately; the ones that did not are
// where it broke - the in-app importer, since retired, marked its rows
// confirmed AFTER the catalog write, so exceeding the limit there left 108
// spells inserted, none marked confirmed, and a 500 that read as though nothing
// had happened.
section('SQL bind chunking');
{
  const big = Array.from({ length: 313 }, (_, i) => i);

  check('the ceiling is recorded as the measured 100', D1_MAX_BINDS === 100);
  check('and the chunk size leaves room for a query\'s own binds',
    BIND_CHUNK < D1_MAX_BINDS);

  const parts = chunks(big);
  check('a long list is split', parts.length === Math.ceil(313 / BIND_CHUNK));
  check('no chunk can exceed the ceiling',
    parts.every((p) => p.length <= D1_MAX_BINDS));
  check('nothing is lost or duplicated',
    parts.flat().length === 313 && new Set(parts.flat()).size === 313);
  check('and order is preserved', parts.flat().every((v, i) => v === i));

  check('an empty list yields no chunks at all', chunks([]).length === 0);
  check('a short list yields exactly one', chunks([1, 2, 3]).length === 1);
  // A caller passing something silly must not produce a chunk over the ceiling.
  check('an oversized chunk size is clamped to the ceiling',
    chunks(big, 5000).every((p) => p.length <= D1_MAX_BINDS));
  check('a zero chunk size still makes progress rather than looping forever',
    chunks([1, 2, 3], 0).flat().length === 3);
}

// Every place that builds placeholders from a list must chunk. A new one added
// without chunking is the same bug again, and it only shows up once someone's
// data gets big - a level-fifteen caster, a long session note, a full import.
//
// Every .js file under the creator's API is read, not a list of files: the
// list this replaced named five, and five other files broke the rule unread.
// What passes is judged by where the array was BOUND, not by its name.
section('No query binds an unbounded list');
{
  const api = join(repoRoot, 'functions', 'api', 'character-creator');
  // Lists that cannot grow with anybody's data, or that must stay one statement.
  const BOUNDED = [
    { file: '_lib/grants.js', name: 'wanted', why: 'one skill name and, for a family name, its Other row: two at most' },
    { file: 'items.js', name: 'seen', why: 'systemsSeenBy: a system and its fixed ALSO_SEES entry, three at most' },
    { file: '_lib/pending-claim.js', name: 'rows', why: "one guarded UPDATE over a character's own pending grants; splitting it would change what the guard covers" },
    { file: '_lib/pending-claim.js', name: 'spentIds', why: 'the subset of those same rows spent to nothing, in the same UPDATE' },
  ];

  // Is `name`, as last bound above this point in its function, a chunk?
  const isChunk = (src, at, name) => {
    const above = src.slice(0, at);
    const scope = above.slice([...above.matchAll(/\n(?:export )?(?:async )?function /g)].at(-1)?.index ?? 0);
    const last = (re) => [...scope.matchAll(re)].at(-1);
    const chunked = [
      last(new RegExp('for \\(const ' + name + ' of chunks\\(', 'g')),
      last(new RegExp('selectInChunks\\([^;]*?, \\(' + name + '\\) =>', 'g')),
    ].map((m) => (m ? m.index + m[0].length : -1));
    // The private loops older than the helper: a slice of a size under the cap.
    const cut = last(new RegExp('const ' + name + ' = \\w+\\.slice\\(i, i \\+ (\\w+)\\)', 'g'));
    if (cut) {
      const size = Number(/^\d+$/.test(cut[1]) ? cut[1]
        : (src.match(new RegExp('const ' + cut[1] + ' = (\\d+);')) || [])[1]);
      if (size <= D1_MAX_BINDS) chunked.push(cut.index + cut[0].length);
    }
    const bound = last(new RegExp('(?:const|let) ' + name + ' =', 'g'));
    return Math.max(...chunked) > (bound ? bound.index + bound[0].length - 1 : -1);
  };

  // The placeholder lists in one file that are neither a chunk nor the columns
  // of a VALUES list, as { line, name }.
  const unchunked = (src) => {
    const found = [];
    for (const m of src.matchAll(/\.map\(\s*(?:\(\w*\)|\w+)\s*=>\s*(['"\x60])\?\1\s*\)/g)) {
      const before = src.slice(0, m.index);
      const name = (before.match(/(?:[\w$.]+|\[[^[\]]*\])$/) || ['(an expression)'])[0];
      if (/VALUES \((?:\?, )*\$\{$/.test(before.slice(0, before.length - name.length))) continue;
      // [...batch, ...SOME_CONSTANT] is a chunk with room left for the constant.
      const parts = name.startsWith('[') ? name.slice(1, -1).split(',').map((p) => p.trim()) : [name];
      const names = parts.map((p) => p.replace(/^\.\.\./, '')).filter((p) => !/^[A-Z][A-Z_]*$/.test(p));
      if (names.length && names.every((n) => /^\w+$/.test(n) && isChunk(src, m.index, n))) continue;
      found.push({ line: before.split('\n').length, name });
    }
    return found;
  };

  const offenders = [], usedBounds = new Set();
  let lists = 0;
  const walk = (dir, rel) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) { walk(join(dir, e.name), rel + e.name + '/'); continue; }
      if (!e.name.endsWith('.js')) continue;
      const src = readFileSync(join(dir, e.name), 'utf8').replace(/\r\n/g, '\n');
      lists += src.split("=> '?')").length - 1;
      for (const u of unchunked(src)) {
        const known = BOUNDED.find((b) => b.file === rel + e.name && b.name === u.name);
        if (known) usedBounds.add(known);
        else offenders.push(rel + e.name + ':' + u.line + ' ' + u.name + '.map');
      }
    }
  };
  walk(api, '');
  check('the walk found the placeholder lists', lists >= 20, String(lists));
  check('no file builds a placeholder list from an unchunked array', offenders.length === 0, offenders.join('; '));
  const stale = BOUNDED.filter((b) => !usedBounds.has(b)).map((b) => b.file + ' ' + b.name);
  check('every bounded list excused above is still there', stale.length === 0, stale.join('; '));

  // The reader itself, on shapes it must tell apart.
  const q = ".map(() => '?')";
  check('the reader flags a bare list, an inline one, and a name reused after its chunk',
    unchunked('const batch = body.ids;\nf(batch' + q + ')').length === 1
    && unchunked('f([...new Set(ids)]' + q + ')').length === 1
    && unchunked('for (const batch of chunks(a)) {}\nconst batch = all;\nf(batch' + q + ')').length === 1
    && unchunked('const part = ids.slice(i, i + 500);\nf(part' + q + ')').length === 1);
  check('and passes a chunk however it was handed out',
    unchunked('for (const c of chunks(a)) f(c' + q + ')').length === 0
    && unchunked('selectInChunks(a, (c) => f([...c, ...EXTRA_ROWS]' + q + '))').length === 0
    && unchunked('const part = ids.slice(i, i + 90);\nf(part' + q + ')').length === 0);

  // And two of the routes run, over a database that refuses what D1 refuses.
  const capped = (answer) => {
    const binds = [];
    return { binds, DB: { prepare: (sql) => ({ bind: (...args) => {
      const run = async () => {
        binds.push(args.length);
        if (args.length > D1_MAX_BINDS) throw new Error('D1_ERROR: too many SQL variables');
        return answer(sql, args);
      };
      return { all: async () => ({ results: await run() }), first: async () => (await run())[0] ?? null };
    } }) } };
  };
  const many = Array.from({ length: 101 }, (_, i) => 'rune-' + i);
  const itemRoute = await import('../../../../functions/api/character-creator/characters/[id]/items/[itemId].js');
  const itemEnv = capped((sql, args) => {
    if (/FROM enchantments/.test(sql)) return args.map((slug) => ({ slug, name: slug, applies_to: 'armor', max_per_item: 4 }));
    if (/FROM character_items/.test(sql)) return [{ id: 1, gear_slug: null }];
    return [{ id: 1, player_email: 'dev@localhost', gm_email: 'gm@example.com', campaign_id: 1, kind: 'pc' }];
  });
  // Every slug resolves, so the answer is the per-item cap counting all 101.
  const patched = await itemRoute.onRequestPatch({ env: itemEnv, params: { id: '1', itemId: '1' },
    request: new Request('http://localhost/x', { method: 'PATCH', body: JSON.stringify({ enchantments: many }) }),
  }).then(async (r) => r.status + ' ' + (await r.json()).error, (e) => 'threw ' + e.message);
  check('101 enchantments get the item cap as their answer, not a database error',
    patched === '400 Only 4 armor enchantments fit in one item; 101 given', patched);

  const { seatStats } = await import('../../../../functions/api/character-creator/_lib/table.js');
  const seatEnv = capped(() => []);
  const seated = await seatStats(seatEnv, 1, many.map((name, i) => ({ id: i + 1, name })))
    .catch((e) => 'threw ' + e.message);
  check('a player with 101 characters is still seated, every one in order',
    Array.isArray(seated) && seated.length === 101 && seated.every((c, i) => c.id === i + 1 && c.init)
      && seatEnv.binds.length > 1, Array.isArray(seated) ? seatEnv.binds.join(',') : seated);
}

// The identity header and the localhost exemption each have one home. A second
// copy of either is a rule that can be changed in one app and not the others.
section('Who is signed in is read in one file');
{
  const fnRoot = join(repoRoot, 'functions');
  const holding = { "'127.0.0.1'": [], 'Cf-Access-Authenticated-User-Email': [] };
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, e.name);
      if (e.isDirectory()) { walk(full); continue; }
      if (!e.name.endsWith('.js')) continue;
      const src = readFileSync(full, 'utf8');
      for (const text of Object.keys(holding)) {
        // Forward slashes, so the name below matches on Windows and on CI.
        if (src.includes(text)) holding[text].push(full.slice(repoRoot.length + 1).replaceAll('\\', '/'));
      }
    }
  };
  walk(fnRoot);
  for (const [text, files] of Object.entries(holding)) {
    check(`under functions/, only _lib/access.js holds ${text}`,
      files.length === 1 && files[0] === 'functions/api/_lib/access.js', files.join(', ') || 'no file holds it');
  }

  const access = await import('../../../../functions/api/_lib/access.js');
  const from = (origin, headers = {}) => access.getUserEmail?.(new Request(origin + '/api/x', { headers }));
  const signedIn = { 'Cf-Access-Authenticated-User-Email': 'nate@example.com' };
  check('the header is the caller, on the site and on localhost alike',
    from('https://site.example', signedIn) === 'nate@example.com'
    && from('http://localhost:8788', signedIn) === 'nate@example.com');
  check('with no header, localhost is dev@localhost', from('http://localhost:8788') === 'dev@localhost');
  check('and so is 127.0.0.1', from('http://127.0.0.1:8788') === 'dev@localhost');
  check('with no header, any other host is nobody',
    from('https://site.example') === null && from('https://localhost.example') === null);
}

// ---------- 1c5. Access JWT verification and Claude spend logging ----------
// The audit's F4 and F3. The verifier is a pure function of (token, keys,
// options), which is what lets this section sign real tokens with WebCrypto
// and prove every refusal path — no network, no Access team. The wiring is
// pinned as source, because the load-bearing properties (pass-through when
// unconfigured; metering that cannot break the call it measures) are exactly
// the kind that vanish silently in a refactor.
section('Access JWT verification');
{
  const { verifyAccessJwt, fetchAccessKeys } = await import('../../../../functions/api/_lib/access-jwt.js');
  const b64u = (buf) => Buffer.from(buf).toString('base64url');
  const enc = (obj) => b64u(JSON.stringify(obj));
  const { publicKey, privateKey } = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]) },
    true, ['sign', 'verify']);
  const jwk = { ...(await crypto.subtle.exportKey('jwk', publicKey)), kid: 'test-key', use: 'sig' };
  const now = Math.floor(Date.now() / 1000);
  const sign = async (payload, header = { alg: 'RS256', kid: 'test-key' }, signer = privateKey) => {
    const input = enc(header) + '.' + enc(payload);
    const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', signer,
      new TextEncoder().encode(input));
    return input + '.' + b64u(sig);
  };
  const claims = { aud: ['site-aud'], email: 'nate@example.com', exp: now + 300, iat: now };
  const good = await sign(claims);

  const ok = await verifyAccessJwt(good, [jwk], { aud: 'site-aud' });
  check('a valid token verifies and yields its email',
    ok.ok === true && ok.email === 'nate@example.com', JSON.stringify(ok));
  check('an expired token is refused',
    !(await verifyAccessJwt(await sign({ ...claims, exp: now - 3600 }), [jwk], { aud: 'site-aud' })).ok);
  check('the wrong audience is refused',
    !(await verifyAccessJwt(good, [jwk], { aud: 'some-other-app' })).ok);
  check('a tampered payload fails the signature, not the parse', (await verifyAccessJwt(
    good.replace(/\.[^.]+\./, '.' + enc({ ...claims, email: 'gm@example.com' }) + '.'),
    [jwk], { aud: 'site-aud' })).reason === 'signature does not verify');
  check('alg none dies before any key is consulted', (await verifyAccessJwt(
    enc({ alg: 'none', kid: 'test-key' }) + '.' + enc(claims) + '.',
    [jwk], { aud: 'site-aud' })).reason.startsWith('unsupported algorithm'));
  check('a token signed by a rotated-away key is refused',
    !(await verifyAccessJwt(await sign(claims, { alg: 'RS256', kid: 'rotated-away' }), [jwk], { aud: 'site-aud' })).ok);
  check('a token with no email claim is refused',
    (await verifyAccessJwt(await sign({ ...claims, email: undefined }), [jwk], { aud: 'site-aud' })).reason === 'no email claim');
  check('every refusal carries a readable reason', await (async () => {
    const bad = [
      await verifyAccessJwt('not-a-jwt', [jwk], { aud: 'site-aud' }),
      await verifyAccessJwt(good, [], { aud: 'site-aud' }),
      await verifyAccessJwt(good, [jwk], { aud: 'other' }),
    ];
    return bad.every((r) => r.ok === false && typeof r.reason === 'string' && r.reason.trim());
  })());

  // A key Access published after this isolate filled its cache. The real
  // middleware runs against a stubbed certs endpoint and a clock this block
  // moves, because the refetch is limited to one per minute.
  {
    const { onRequest } = await import('../../../../functions/api/_middleware.js');
    const second = await crypto.subtle.generateKey(
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]) },
      true, ['sign', 'verify']);
    const jwkB = { ...(await crypto.subtle.exportKey('jwk', second.publicKey)), kid: 'key-b', use: 'sig' };
    const signedByB = await sign(claims, { alg: 'RS256', kid: 'key-b' }, second.privateKey);
    const realFetch = globalThis.fetch;
    const realNow = Date.now;
    let published = [jwk];
    let fetches = 0;
    let skew = 0;
    const ask = async (token) => {
      let passed = false;
      const res = await onRequest({
        request: new Request('https://site.example/api/x', { headers: { 'Cf-Access-Jwt-Assertion': token } }),
        env: { ACCESS_TEAM_DOMAIN: 'team.example', ACCESS_AUD: 'site-aud' },
        next: async () => { passed = true; return new Response('next'); },
      });
      return { passed, status: res.status };
    };
    const forged = (kid) => sign(claims, { alg: 'RS256', kid });
    try {
      Date.now = () => realNow() + skew;
      globalThis.fetch = async (url) => {
        if (String(url) !== 'https://team.example/cdn-cgi/access/certs') throw new Error('unexpected fetch ' + url);
        fetches++;
        return published ? Response.json({ keys: published }) : new Response('down', { status: 500 });
      };
      await fetchAccessKeys('team.example');
      published = [jwk, jwkB];
      const rotated = await ask(signedByB);
      check('a token signed by a key published after the cache filled is let through',
        rotated.passed && fetches === 2, JSON.stringify({ ...rotated, fetches }));

      skew = 61 * 1000;
      fetches = 0;
      const unknown = await ask(await forged('in-neither-answer'));
      check('a key id in neither answer is refused after exactly one more fetch',
        !unknown.passed && unknown.status === 403 && fetches === 1, JSON.stringify({ ...unknown, fetches }));
      const again = await ask(await forged('another-unknown'));
      check('and a second unknown key id inside the minute fetches nothing',
        !again.passed && again.status === 403 && fetches === 1, JSON.stringify({ ...again, fetches }));

      skew = 122 * 1000;
      fetches = 0;
      published = null;
      const failed = await ask(await forged('unknown-while-down'));
      const kept = await ask(signedByB);
      check('a refetch that fails keeps the keys already held',
        failed.status === 403 && kept.passed && fetches === 1, JSON.stringify({ failed, kept, fetches }));
    } finally {
      globalThis.fetch = realFetch;
      Date.now = realNow;
    }
  }

  // A handler that throws. Every page's fetch wrapper expects JSON from /api/,
  // and Pages' own answer to an uncaught exception is not JSON and names no
  // route. `next` rejects rather than throwing synchronously, as a real
  // handler does, so a `return next()` that lost its await fails here too.
  {
    const { onRequest } = await import('../../../../functions/api/_middleware.js');
    const armed = { ACCESS_TEAM_DOMAIN: 'catch.example', ACCESS_AUD: 'site-aud' };
    const paths = [
      ['unconfigured', {}, 'https://site.example', {}],
      ['localhost', armed, 'http://localhost:8788', {}],
      ['verified', armed, 'https://site.example', { 'Cf-Access-Jwt-Assertion': good }],
    ];
    const realFetch = globalThis.fetch;
    const realError = console.error;
    const ask = async ([, env, origin, headers], next) => {
      const lines = [];
      console.error = (...args) => lines.push(args);
      try {
        const res = await onRequest({
          request: new Request(origin + '/api/x/7?secret=q', { method: 'POST', headers }), env, next,
        });
        return { res, lines };
      } catch (err) {
        return { escaped: String(err), lines };
      } finally {
        console.error = realError;
      }
    };
    try {
      globalThis.fetch = async () => Response.json({ keys: [jwk] });
      for (const p of paths) {
        const { res, lines, escaped } = await ask(p, async () => { throw new Error('boom'); });
        const text = res ? await res.text() : '';
        let body = null;
        try { body = JSON.parse(text); } catch { /* reported by the check below */ }
        check(`a handler that throws answers a JSON 500 (${p[0]} path)`,
          res?.status === 500 && res.headers.get('Content-Type') === 'application/json'
            && typeof body?.error === 'string' && Object.keys(body).length === 1,
          escaped ? 'the error escaped: ' + escaped : `${res?.status} ${text}`);
        check(`and the answer does not carry the error's own message (${p[0]} path)`,
          !!text && !text.includes('boom'), text || 'no answer');
        let entry = null;
        try { entry = JSON.parse(String(lines[0]?.[0]).replace(/^api-error /, '')); } catch { /* as above */ }
        check(`and writes one log line naming the method, path and message (${p[0]} path)`,
          lines.length === 1 && lines[0].length === 1 && !/[\r\n]/.test(lines[0][0])
            && lines[0][0].startsWith('api-error ') && entry?.method === 'POST'
            && entry.path === '/api/x/7' && entry.message === 'boom' && /boom/.test(entry.stack),
          JSON.stringify(lines));

        const own = new Response('teapot', { status: 503 });
        const kept = await ask(p, async () => own);
        check(`a Response a handler returned, even an error, is passed on untouched (${p[0]} path)`,
          kept.res === own && kept.lines.length === 0, kept.escaped || JSON.stringify(kept.lines));
      }
    } finally {
      globalThis.fetch = realFetch;
    }
  }

  const fnDir = join(appDir, '..', '..', 'functions', 'api');
  const mw =readFileSync(join(fnDir, '_middleware.js'), 'utf8');
  check('the middleware passes through when unconfigured — the original posture',
    /if \(!domain \|\| !aud\) return next\(\)/.test(mw));
  check('and requires the token identity to match the header everything reads',
    /const header = getAccessEmail\(request\)/.test(mw));
  // The arming vars live in wrangler.jsonc, so pages dev reads them too — and
  // local dev has no Access to mint a token. Without the exemption, arming
  // production bricks every local run, including this suite's sibling.
  check('and exempts localhost, where no Access exists to mint a token',
    /if \(isLocalDev\(request\)\) return next\(\)/.test(mw));
  // Armed is a statement the repo makes, so pin it: both vars present in
  // wrangler.jsonc, or the middleware silently returns to header-trust and
  // nothing says so.
  const wranglerCfg = readFileSync(join(appDir, '..', '..', 'wrangler.jsonc'), 'utf8');
  check('wrangler.jsonc arms the middleware with both variables',
    /"ACCESS_TEAM_DOMAIN":\s*"[^"]+\.cloudflareaccess\.com"/.test(wranglerCfg)
    && /"ACCESS_AUD":\s*"[0-9a-f]{64}"/.test(wranglerCfg));

  const client = readFileSync(join(fnDir, '_lib', 'claude-client.js'), 'utf8');
  check('usage recording is fail-open, so metering cannot break the call',
    /export async function recordUsage/.test(client)
    && /never the caller's problem/.test(client));
  const proxy = readFileSync(join(fnDir, 'claude.js'), 'utf8');
  check('the proxy records who spent the key',
    /recordUsage\(/.test(proxy) && /getAccessEmail\(request\)/.test(proxy));
  const askSrc = readFileSync(join(fnDir, 'character-creator', 'campaigns', '[id]', 'ask.js'), 'utf8');
  check('and so does the campaign Ask', /recordUsage\(/.test(askSrc));

  // What a call COST, not only its tokens (INGESTION-AUDIT F35, migration 077).
  // Run against a fake D1 rather than read as text: the row is the contract.
  {
    const { recordUsage } = await import('../../../../functions/api/_lib/claude-client.js');
    const rows = [];
    const env = { DB: { prepare: (sql) => ({ bind: (...args) => ({ run: async () => rows.push({ sql, args }) }) }) } };
    const reply = (usage) => ({ status: 200, text: JSON.stringify({ model: 'm', usage }) });
    await recordUsage(env, { email: 'a@b', endpoint: 'proxy', model: 'm',
      upstream: reply({ input_tokens: 100, output_tokens: 7, cache_creation_input_tokens: 900, cache_read_input_tokens: 4000 }) });
    await recordUsage(env, { email: 'a@b', endpoint: 'proxy', model: 'm',
      upstream: reply({ input_tokens: 100, output_tokens: 7 }) });
    const [cached, plain] = rows.map((r) => r.args);
    check('a cached call records its total input and the split beside it',
      /cache_write_tokens, cache_read_tokens/.test(rows[0]?.sql || '')
        && cached?.[3] === 5000 && cached?.[6] === 900 && cached?.[7] === 4000);
    check('and a call with no cache records NULL for both, not zero',
      plain?.[3] === 100 && plain?.[6] === null && plain?.[7] === null);
    const extractor = readFileSync(join(repoRoot, 'scripts', 'extract-class.mjs'), 'utf8');
    check('the extractor writes the same two columns',
      /cache_write_tokens, cache_read_tokens\) `/.test(extractor));
  }

  // Every remaining Claude call. Extraction sends a whole PDF page and is the
  // most expensive call in the repo; it was also the only one with no number
  // attached, which made "what did this book cost" unanswerable while the
  // table to answer it had existed since migration 038.
  //
  // Two checks over one sweep of functions/. Every file the sweep finds must
  // call recordUsage, named below or not: a new endpoint that calls the model
  // and forgets to meter it is what a list of filenames alone would not see.
  const claudeCalls = [];
  const walkFns = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, e.name);
      if (e.isDirectory()) { walkFns(full); continue; }
      if (!e.name.endsWith('.js')) continue;
      const src = readFileSync(full, 'utf8');
      if (/\bawait callAnthropic\(/.test(src)) {
        // Forward slashes, so the names below match on Windows and on CI.
        claudeCalls.push({ file: full.slice(fnDir.length + 1).replaceAll('\\', '/'),
          metered: /\brecordUsage\(/.test(src) });
      }
    }
  };
  walkFns(fnDir);
  // The callers the sweep must find, by name. A call reshaped so the pattern
  // above misses it leaves the sweep, and its metering is then unchecked; a
  // count of callers passes on that as long as enough others remain. The list
  // is a floor: a new caller need not be added here to be swept. A caller that
  // is deleted or moved is taken off it or renamed on purpose.
  for (const file of ['claude.js', 'character-creator/campaigns/[id]/ask.js',
    'character-creator/campaigns/[id]/npcs/sweep.js', 'marvel-heroes/campaigns/[id]/ask.js']) {
    check(`the metering sweep finds the Claude call in functions/api/${file}`,
      claudeCalls.some((c) => c.file === file), `found: ${claudeCalls.map((c) => c.file).join(', ')}`);
  }
  check('every file in functions/ that calls the model also meters it',
    claudeCalls.every((c) => c.metered),
    claudeCalls.filter((c) => !c.metered).map((c) => c.file).join(', '));

  // The labels are the whole point of the table - an endpoint column full of
  // `import` tells you nothing about what the tokens went to.
  //
  // EXTRACTION LEFT functions/ WITH THE IN-APP IMPORTER. It runs from
  // scripts/extract-class.mjs now, so these checks FOLLOW it rather than
  // being deleted with the routes: what F7 shipped is that extraction is
  // metered and says what it extracted, and that is still worth pinning.
  const extractor = readFileSync(join(repoRoot, 'scripts', 'extract-class.mjs'), 'utf8');
  check('the class extractor labels its spend',
    /'cc-extract-class'/.test(extractor));

  // Metered BEFORE the reply is parsed. A truncated or refused extraction has
  // already spent the input tokens for a whole page, and a run that cost money
  // and produced nothing is the run most worth having a number for. The INSERT
  // is what is positioned, not the first mention of the table: that is a
  // comment on line 10, so an indexOf on the bare word was always below the
  // die() and never read the code.
  const meterBeforeParse = (src) => {
    const at = src.indexOf('INSERT INTO claude_usage');
    const dieAt = src.indexOf('if (!payload) die(');
    return at !== -1 && dieAt !== -1 && at < dieAt;
  };
  check('a failed extraction is still recorded, because the tokens were still spent',
    meterBeforeParse(extractor),
    'the claude_usage INSERT in scripts/extract-class.mjs is missing or sits below the non-JSON die()');

  // Both places used to say the admin importers were deliberately unlogged,
  // and both now explain that they no longer are. So this pins the CURRENT
  // claim rather than the absence of the old one — a check that greps for the
  // stale phrase fails on the correction that quotes it, which is a trap this
  // repo has walked into before.
  const setupSrc = readFileSync(join(appDir, '..', '..', 'SETUP.md'), 'utf8');
  check('SETUP.md states that every Claude call in functions/ is metered',
    /Every Claude call in `functions\/` writes one row to\s*\r?\n?`claude_usage`/.test(setupSrc));
  check('and names the endpoints it can be read by',
    /cc-extract-class/.test(setupSrc) && /cc-npc-sweep/.test(setupSrc));
}

// ---------- The browser proxy forwards only the fields it checked ----------
// functions/api/claude.js used to forward `{ ...body }`, so a browser could put
// `tools`, `thinking` or anything else on the shared key unchecked. The route
// is driven here with a stubbed fetch, and the body that would have gone to
// Anthropic is what is read. The server callers build their own requests and
// send `thinking` on purpose; callAnthropic must keep passing it.
section('The browser Claude proxy forwards only the fields it checked');
{
  const { onRequestPost } = await import('../../../../functions/api/claude.js');
  const { callAnthropic, validateClaudeRequest, DEFAULT_MODEL, ALLOWED_MODELS } =
    await import('../../../../functions/api/_lib/claude-client.js');
  const realFetch = globalThis.fetch;
  let sent;
  globalThis.fetch = async (_url, init) => {
    sent = JSON.parse(init.body);
    return new Response('{"content":[]}', { status: 200 });
  };
  const env = { ANTHROPIC_API_KEY: 'test-key' };
  const post = async (body) => {
    sent = undefined;
    const res = await onRequestPost({ env, request: new Request('http://local/api/claude', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) });
    return { status: res.status, error: res.status === 400 ? (await res.json()).error : null };
  };
  const base = { model: DEFAULT_MODEL, max_tokens: 100, system: 's',
    messages: [{ role: 'user', content: 'hi' }] };
  try {
    // The shape apps/city-creator/city.js sends.
    const city = { ...base, output_config: { effort: 'low',
      format: { type: 'json_schema', schema: { type: 'object' } } } };
    const ok = await post(city);
    check('a city-creator-shaped body is forwarded with exactly its own keys',
      ok.status === 200 && sent
        && JSON.stringify(Object.keys(sent).sort()) === JSON.stringify(Object.keys(city).sort())
        && JSON.stringify(sent.output_config) === JSON.stringify(city.output_config),
      `status ${ok.status}, sent ${sent ? Object.keys(sent).join(',') : 'nothing'}`);

    for (const [key, value] of [['tools', [{ name: 't', input_schema: { type: 'object' } }]],
      ['thinking', { type: 'enabled', budget_tokens: 9000 }], ['metadata', { user_id: 'x' }]]) {
      const r = await post({ ...base, [key]: value });
      check(`\`${key}\` is refused 400 by name, and nothing is sent`,
        r.status === 400 && sent === undefined && String(r.error).includes(key),
        `status ${r.status}, error ${r.error}, sent ${sent ? 'yes' : 'no'}`);
    }

    for (const [label, oc] of [
      ['an unknown effort', { effort: 'max' }],
      ['an unknown key inside it', { effort: 'low', task_budget: 5 }],
      ['a format that is not json_schema', { format: { type: 'text' } }],
      ['a json_schema format with no schema object', { format: { type: 'json_schema', schema: 'x' } }],
      ['a non-object', 'low']]) {
      const r = await post({ ...base, output_config: oc });
      check(`output_config with ${label} is refused 400`,
        r.status === 400 && sent === undefined && /output_config/.test(String(r.error)),
        `status ${r.status}, error ${r.error}`);
    }

    // The route is open to every signed-in friend, so it takes what its callers
    // send and no more: the default model, and text (Nate, 2026-12-28). The
    // other ids and PDF blocks stay valid for server callers, which is why
    // these go through the route and not through validateClaudeRequest.
    const others = ALLOWED_MODELS.filter((m) => m !== DEFAULT_MODEL);
    check('there are other allowed models for the proxy to refuse', others.length > 0, ALLOWED_MODELS.join(', '));
    for (const model of others) {
      const r = await post({ ...base, model });
      check(`the proxy refuses ${model} 400 by field, and nothing is sent`,
        r.status === 400 && sent === undefined && /\bmodel\b/.test(String(r.error)),
        `status ${r.status}, error ${r.error}, sent ${sent ? 'yes' : 'no'}`);
    }
    const text = { type: 'text', text: 'hi' };
    const pdf = { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: 'JVBERi0=' } };
    for (const [label, messages] of [
      ['a `document` block', [{ role: 'user', content: [pdf] }]],
      ['a `document` block after text, in a later message',
        [{ role: 'user', content: 'hi' }, { role: 'assistant', content: 'yes' }, { role: 'user', content: [text, pdf] }]]]) {
      const r = await post({ ...base, messages });
      check(`the proxy refuses ${label} 400 by field, and nothing is sent`,
        r.status === 400 && sent === undefined && /\bmessages\b/.test(String(r.error)),
        `status ${r.status}, error ${r.error}, sent ${sent ? 'yes' : 'no'}`);
    }
    const capped = await post({ ...base, max_tokens: 20000 });
    check('a proxy body asking for 20000 tokens is sent on as 16000',
      capped.status === 200 && sent?.max_tokens === 16000, `status ${capped.status}, sent ${sent?.max_tokens}`);
    for (const [label, body] of [
      ['a city-creator-shaped body', city],
      ['a filament-forge-shaped body', { ...base, max_tokens: 2000 }],
      ['a body whose content is text blocks', { ...base, messages: [{ role: 'user', content: [text] }] }]]) {
      const r = await post(body);
      check(`${label} on the default model is answered 200`,
        r.status === 200 && sent?.model === DEFAULT_MODEL
          && JSON.stringify(sent.messages) === JSON.stringify(body.messages), `status ${r.status}, error ${r.error}`);
    }

    sent = undefined;
    await callAnthropic({ ...base, thinking: { type: 'disabled' } }, env);
    check('a server-side callAnthropic call still sends its `thinking`',
      sent?.thinking?.type === 'disabled', JSON.stringify(sent?.thinking));

    // How a reply ENDED. A cut-off or refused reply is a 200, so `status` alone
    // reads half an answer as a whole one. The same canned bodies go through
    // the server client and through shared/js/api.js, which cannot import it and
    // carries its own copy of the sentences: a kind either side misses, or a
    // sentence that differs, is red here.
    const { runInNewContext } = await import('node:vm');
    const reply = (stop) => JSON.stringify({ type: 'message', model: 'm',
      content: stop === 'refusal' ? [] : [{ type: 'text', text: '{"items": ["one", "tw' }],
      stop_reason: stop, usage: { input_tokens: 1, output_tokens: 2 } });
    const answer = (text, status = 200) => async () => new Response(text, { status });
    const viaServer = async (text, status) => {
      globalThis.fetch = answer(text, status);
      return callAnthropic(base, env, { sleep: async () => {} });
    };
    const browserSrc = readFileSync(join(repoRoot, 'shared', 'js', 'api.js'), 'utf8');
    const fetchHelper = readFileSync(join(repoRoot, 'shared', 'js', 'fetch-json.js'), 'utf8');
    const viaBrowser = async (text) => {
      const ctx = { fetch: async () => new Response(text, { headers: { 'Content-Type': 'application/json' } }) };
      runInNewContext(fetchHelper, ctx);
      const ask = runInNewContext(`${browserSrc}\n;claudeRequest`, ctx);
      try { return { value: await ask(base) }; } catch (err) { return { err }; }
    };

    for (const kind of ['max_tokens', 'refusal', 'model_context_window_exceeded', 'server_timeout',
      'schema_enforcement_failed', 'pause_turn', 'tool_use']) {
      const { status, text, failure } = await viaServer(reply(kind));
      check(`callAnthropic reports a \`${kind}\` reply as a failure, status and text unchanged`,
        failure?.kind === kind && typeof failure.message === 'string' && / .*\.$/.test(failure.message)
          && status === 200 && text === reply(kind),
        `status ${status}, failure ${JSON.stringify(failure)}`);
      const { err, value } = await viaBrowser(reply(kind));
      check(`claudeRequest throws on a \`${kind}\` reply, with the server's sentence`,
        !!err && err.stopReason === kind && err.message === failure?.message,
        err ? `${err.stopReason}: ${err.message}` : `resolved with ${JSON.stringify(value)}`);
    }
    for (const kind of ['end_turn', 'stop_sequence']) {
      const { failure } = await viaServer(reply(kind));
      check(`callAnthropic reports no failure on \`${kind}\``, failure === null, JSON.stringify(failure));
      const { err, value } = await viaBrowser(reply(kind));
      check(`claudeRequest returns a \`${kind}\` reply whole`,
        !err && JSON.stringify(value) === reply(kind), String(err));
    }
    // An upstream error is `status`'s to report, and its body may not be JSON.
    for (const [label, text] of [['a JSON', '{"type":"error","error":{"message":"overloaded"}}'],
      ['an HTML', '<html>bad gateway</html>']]) {
      const r = await viaServer(text, 529);
      check(`${label} error body leaves \`failure\` null beside its status`,
        r.failure === null && r.status === 529 && r.text === text, JSON.stringify(r));
    }
    // The proxy passes the reply through: the browser helper is what throws.
    globalThis.fetch = answer(reply('max_tokens'));
    const through = await onRequestPost({ env, request: new Request('http://local/api/claude', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(base) }) });
    const throughText = await through.text();
    check('the proxy still answers a `max_tokens` reply 200 with the upstream body byte for byte',
      through.status === 200 && throughText === reply('max_tokens'), `status ${through.status}, ${throughText}`);

    // One retry, and a limit on the whole call. `steps` is what the stub does on
    // each fetch, the last one repeating; the waits asked for are recorded and
    // not slept, and the clock is the test's own, so none of this takes time.
    const run = async (steps, options = {}) => {
      let fetches = 0;
      let clock = 0;
      const waits = [];
      globalThis.fetch = async (_url, init) => {
        const step = steps[Math.min(fetches, steps.length - 1)];
        fetches++;
        clock += step.took || 0;
        if (step.throws) throw new TypeError('fetch failed');
        if (step.hangs) {
          return new Promise((_, reject) => {
            init.signal?.addEventListener('abort', () => reject(init.signal.reason));
          });
        }
        return new Response(step.text ?? '{"type":"error","error":{"message":"upstream said no"}}',
          { status: step.status, headers: step.headers });
      };
      // The guard: a call nothing ends is reported by the check, not hung on.
      let guard;
      const hung = new Promise((resolve) => { guard = setTimeout(() => resolve({ status: 'hung' }), 1000); });
      const call = callAnthropic(base, env, {
        sleep: async (ms) => { waits.push(ms); }, now: () => clock, ...options,
      }).catch((err) => ({ status: 'threw', text: String(err) }));
      const r = await Promise.race([call, hung]);
      clearTimeout(guard);
      let message = null;
      try { message = JSON.parse(r.text).error.message; } catch { /* reported below */ }
      return { status: r.status, failure: r.failure, message, fetches, waits };
    };
    const ok200 = { status: 200, text: reply('end_turn') };
    const retried = async (label, steps, want) => {
      const r = await run(steps);
      check(label, Object.entries(want).every(([k, v]) => JSON.stringify(r[k]) === JSON.stringify(v)),
        JSON.stringify(r));
    };

    await retried('a 529 and then a 200 is a 200 after two fetches',
      [{ status: 529 }, ok200], { status: 200, fetches: 2 });
    for (const status of [408, 409, 429, 500, 503, 504]) {
      await retried(`a ${status} is retried once`, [{ status }, ok200], { status: 200, fetches: 2 });
    }
    await retried('a second 529 is returned as the 529 it is, after exactly two fetches',
      [{ status: 529 }], { status: 529, fetches: 2, failure: null, message: 'upstream said no' });
    for (const status of [400, 401, 403, 404, 413]) {
      await retried(`a ${status} is not retried`, [{ status }, ok200], { status, fetches: 1 });
    }
    await retried('a `retry-after` within the allowed wait is waited for, in seconds',
      [{ status: 429, headers: { 'retry-after': '3' } }, ok200], { status: 200, fetches: 2, waits: [3000] });
    await retried('a `retry-after` longer than the allowed wait means no retry',
      [{ status: 429, headers: { 'retry-after': '6' } }, ok200], { status: 429, fetches: 1, waits: [] });
    await retried('and so does one that is not a number of seconds',
      [{ status: 429, headers: { 'retry-after': 'soon' } }, ok200], { status: 429, fetches: 1, waits: [] });
    await retried('`x-should-retry: false` stops the retry of a 500',
      [{ status: 500, headers: { 'x-should-retry': 'false' } }, ok200], { status: 500, fetches: 1 });
    await retried('and `x-should-retry: true` allows one the status alone would not',
      [{ status: 400, headers: { 'x-should-retry': 'true' } }, ok200], { status: 200, fetches: 2 });
    await retried('a 429 for the monthly spend cap is not retried',
      [{ status: 429, text: JSON.stringify({ type: 'error', error: { type: 'rate_limit_error', message: 'cap',
        details: { error_code: 'enforced_spend_limit_reached' } } }) }, ok200], { status: 429, fetches: 1 });
    await retried('a first attempt of more than 10 seconds is not retried',
      [{ status: 529, took: 10001 }, ok200], { status: 529, fetches: 1 });
    await retried('and one of 10 seconds still is',
      [{ status: 529, took: 10000 }, ok200], { status: 200, fetches: 2 });
    await retried('a connection that fails is retried once',
      [{ throws: true }, ok200], { status: 200, fetches: 2 });
    {
      const r = await run([{ throws: true }]);
      check('and one that fails twice is a 502 with a message, not a throw',
        r.status === 502 && r.fetches === 2 && r.failure === null && / .*\.$/.test(r.message || ''), JSON.stringify(r));
    }
    for (const [label, steps, fetches] of [
      ['a call that never answers', [{ hangs: true }], 1],
      ['a retry that never answers', [{ status: 529 }, { hangs: true }], 2]]) {
      const r = await run(steps, { timeoutMs: 20 });
      check(`${label} is ended by the timer as a 504 with a message, and not tried again`,
        r.status === 504 && r.fetches === fetches && r.failure === null && /too long/.test(r.message || ''),
        JSON.stringify(r));
    }

    // A STREAMED call: `stream: true` through the route, and through the reader
    // in shared/js/api.js. The events are the docs' own example (read
    // 2026-12-29), with a character of more than one byte put in the text:
    // https://platform.claude.com/docs/en/build-with-claude/streaming
    const event = (data) => `event: ${data.type}\ndata: ${JSON.stringify(data)}\n\n`;
    const opening = event({ type: 'message_start', message: { id: 'msg_1', type: 'message', role: 'assistant',
      content: [], model: 'claude-opus-5-6', stop_reason: null, stop_sequence: null,
      usage: { input_tokens: 25, output_tokens: 1 } } })
      + event({ type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } })
      + event({ type: 'ping' })
      + event({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Hello' } });
    const ending = (stop) => event({ type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: ' – ok!' } })
      + event({ type: 'content_block_stop', index: 0 })
      + event({ type: 'message_delta', delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 15 } })
      + event({ type: 'message_stop' });
    const whole = opening + ending('end_turn');
    const overloaded = event({ type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } });

    // A body that hands over one step per read: text, a wait in ms, 'break' (the
    // connection fails) or 'hang' (nothing more until the call is aborted).
    const bodyOf = (steps, signal) => {
      const left = [...steps];
      return new ReadableStream({
        async pull(c) {
          while (typeof left[0] === 'number') await new Promise((r) => { setTimeout(r, left.shift()); });
          const step = left.shift();
          if (step === undefined) return c.close();
          if (step === 'break') throw new TypeError('terminated');
          if (step === 'hang') {
            return new Promise((_, reject) => {
              if (signal?.aborted) reject(signal.reason);
              signal?.addEventListener('abort', () => reject(signal.reason));
            });
          }
          c.enqueue(typeof step === 'string' ? new TextEncoder().encode(step) : step);
        },
      }, { highWaterMark: 0 });
    };
    const { DatabaseSync } = await import('node:sqlite');
    const usageTable = readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8')
      .match(/CREATE TABLE IF NOT EXISTS claude_usage \([\s\S]*?\n\);/)?.[0];
    // One streamed press. `replies` is what the stub answers fetch by fetch, the
    // last one repeating; `rows()` waits for what the route handed to waitUntil.
    const press = async (replies, body = { ...base, stream: true }) => {
      const sqlite = new DatabaseSync(':memory:');
      sqlite.exec(usageTable || '');
      const DB = { prepare: (sql) => {
        const st = sqlite.prepare(sql);
        return { bind: (...args) => ({ first: async () => st.get(...args) ?? null, run: async () => st.run(...args) }) };
      } };
      const later = [];
      const p = { fetches: 0, signal: null };
      sent = undefined;
      globalThis.fetch = async (_url, init) => {
        const r = replies[Math.min(p.fetches, replies.length - 1)];
        p.fetches++;
        p.signal = init.signal;
        sent = JSON.parse(init.body);
        return new Response(r.steps ? bodyOf(r.steps, init.signal) : r.text,
          { status: r.status ?? 200, headers: { 'Content-Type': 'text/event-stream', ...r.headers } });
      };
      p.res = await onRequestPost({ env: { ...env, DB }, waitUntil: (x) => { later.push(x); },
        request: new Request('http://local/api/claude', { method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Cf-Access-Authenticated-User-Email': 'friend@example.com' },
          body: JSON.stringify(body) }) });
      p.now = () => sqlite.prepare('SELECT * FROM claude_usage').all();
      p.rows = async () => { await Promise.all(later); return p.now(); };
      return p;
    };
    const rowIs = (rows, want) => rows.length === 1
      && Object.entries({ endpoint: 'proxy', email: 'friend@example.com', ...want }).every(([k, v]) => rows[0][k] === v);

    {
      const p = await press([{ steps: [opening, ending('end_turn')] }]);
      const before = p.now().length;
      const text = await p.res.text();
      const rows = await p.rows();
      check('a `stream: true` body is forwarded as one, and its events come through byte for byte',
        p.res.status === 200 && sent?.stream === true && text === whole
          && /^text\/event-stream/.test(p.res.headers.get('Content-Type') || ''),
        `status ${p.res.status}, sent.stream ${sent?.stream}, ${p.res.headers.get('Content-Type')}, ${text.slice(0, 200)}`);
      check('and it writes one `claude_usage` row, when the stream ends, with the tokens its own events gave',
        before === 0 && rowIs(rows, { status: 200, model: 'claude-opus-5-6', input_tokens: 25, output_tokens: 15 }),
        `${before} before the end, then ${JSON.stringify(rows)}`);
    }
    {
      // Seven bytes at a time: every event, and the dash, arrives split.
      const bytes = new TextEncoder().encode(whole);
      const p = await press([{ steps: Array.from({ length: Math.ceil(bytes.length / 7) }, (_, i) => bytes.slice(i * 7, i * 7 + 7)) }]);
      const text = await p.res.text();
      const rows = await p.rows();
      check('events split across chunks are passed on and metered the same',
        text === whole && rowIs(rows, { status: 200, input_tokens: 25, output_tokens: 15 }), JSON.stringify(rows));
    }
    for (const value of ['yes', 1, null]) {
      const p = await press([{ steps: [whole] }], { ...base, stream: value });
      const error = (await p.res.json()).error;
      check(`\`stream: ${JSON.stringify(value)}\` is refused 400 by name, and nothing is sent`,
        p.res.status === 400 && p.fetches === 0 && /^stream must be/.test(error), `status ${p.res.status}, ${error}`);
    }
    {
      const p = await press([{ text: reply('end_turn') }], { ...base, stream: false });
      const text = await p.res.text();
      check('`stream: false` is a buffered call',
        p.res.status === 200 && text === reply('end_turn') && p.res.headers.get('Content-Type') === 'application/json'
          && p.now().length === 1, text);
    }
    {
      const p = await press([{ status: 529, text: '{}', headers: { 'retry-after': '0' } }, { steps: [whole] }]);
      check('a streamed call refused with a 529 before it began is tried once more',
        p.res.status === 200 && p.fetches === 2 && (await p.res.text()) === whole, `status ${p.res.status}, ${p.fetches} fetches`);
    }
    {
      const body = '{"type":"error","error":{"message":"no such model"}}';
      const p = await press([{ status: 404, text: body }]);
      const text = await p.res.text();
      const rows = await p.rows();
      check('one that never begins is the upstream status and its JSON, and a row',
        p.res.status === 404 && text === body && p.res.headers.get('Content-Type') === 'application/json'
          && rowIs(rows, { status: 404, input_tokens: null }), `status ${p.res.status}, ${text}, ${JSON.stringify(rows)}`);
    }
    {
      const p = await press([{ steps: [opening, 'break'] }]);
      const text = await p.res.text().catch((err) => String(err));
      const rows = await p.rows();
      check('a stream that breaks off is not tried again: it ends in an `error` event, and the row is a 502 with what it had read',
        p.fetches === 1 && text.startsWith(opening) && /\nevent: error\ndata: \{"type":"error".*\}\n\n$/.test(text)
          && rowIs(rows, { status: 502, input_tokens: 25 }), `${p.fetches} fetches, ${text.slice(-200)}, ${JSON.stringify(rows)}`);
    }
    {
      const p = await press([{ steps: [opening, 'hang'] }]);
      const reader = p.res.body?.getReader();
      await reader?.read();
      await reader?.cancel();
      const rows = await p.rows();
      check('a page that stops reading ends the upstream call, and what it had spent is still a row',
        p.signal?.aborted === true && rowIs(rows, { input_tokens: 25 }), `aborted ${p.signal?.aborted}, ${JSON.stringify(rows)}`);
    }
    {
      // Each wait is under the idle limit and the whole is far over the call's.
      const timed = async (steps) => {
        globalThis.fetch = async (_url, init) => new Response(bodyOf(steps, init.signal), { status: 200 });
        const r = await callAnthropic({ ...base, stream: true }, env, { timeoutMs: 40, idleMs: 400 });
        const text = r.stream ? await new Response(r.stream).text() : '';
        return { text, status: r.stream ? (await r.finished).status : r.status };
      };
      const slow = await timed([opening, 60, event({ type: 'ping' }), 60, ending('end_turn')]);
      check('the buffered call\'s time limit does not cut a stream that is still arriving',
        slow.status === 200 && slow.text.endsWith(ending('end_turn')), JSON.stringify(slow).slice(-200));
      const stalled = await timed([opening, 'hang']);
      check('one that goes quiet is ended by the idle limit, as a 504 with a message',
        stalled.status === 504 && /too long/.test(stalled.text), JSON.stringify(stalled).slice(-200));
    }

    // The browser's reader, run rather than read.
    const stream = async (steps, status = 200) => {
      let asked;
      let ask;
      try {
        ask = runInNewContext(`${browserSrc}\n;claudeRequestStream`, { TextDecoder, fetch: async (url, init) => {
          asked = { url, body: JSON.parse(init.body) };
          return new Response(bodyOf(steps), { status });
        } });
        return { value: await ask(base), asked };
      } catch (err) { return { err, asked }; }
    };
    {
      const bytes = new TextEncoder().encode(whole);
      for (const [label, steps] of [['whole', [whole]], ['one byte at a time', [...bytes].map((b) => Uint8Array.of(b))],
        ['with CRLF line ends', [whole.replaceAll('\n', '\r\n')]]]) {
        const { value, err, asked } = await stream(steps);
        check(`claudeRequestStream resolves to the message claudeRequest would return (events ${label})`,
          !err && asked.url === '/api/claude' && asked.body.stream === true
            && value.content.length === 1 && value.content[0].type === 'text' && value.content[0].text === 'Hello – ok!'
            && value.type === 'message' && value.model === 'claude-opus-5-6' && value.stop_reason === 'end_turn'
            && value.usage.input_tokens === 25 && value.usage.output_tokens === 15,
          String(err || JSON.stringify(value)));
      }
    }
    {
      const { err } = await stream(['{"error":"You have made 100 Claude calls"}'], 429);
      check('it throws the proxy\'s { error } sentence on a non-200', err?.message === 'You have made 100 Claude calls', String(err));
    }
    for (const kind of ['max_tokens', 'refusal']) {
      const { err, value } = await stream([opening + ending(kind)]);
      check(`and on a \`${kind}\` reply throws as claudeRequest does`,
        err?.stopReason === kind && err.message === (await viaBrowser(reply(kind))).err.message, String(err || JSON.stringify(value)));
    }
    for (const [label, steps, want] of [
      ['an `error` event', [opening, overloaded], /^Overloaded$/],
      ['a stream that ends before `message_stop`', [opening], /before a whole reply arrived/],
      ['a connection that fails part-way', [opening, 'break'], /before a whole reply arrived/]]) {
      const { err, value } = await stream(steps);
      check(`${label} is a throw, never half an answer`, want.test(err?.message || ''), String(err || JSON.stringify(value)));
    }
  } finally {
    globalThis.fetch = realFetch;
  }

  // The default is allowed beside the older ids, and the one default
  // the server exports is the same string the browser reads from
  // shared/js/api.js, which cannot import the server module.
  for (const model of ['claude-sonnet-5-6', 'claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5',
    'claude-haiku-4-5-20251001', 'claude-sonnet-5', 'claude-opus-5']) {
    const err = validateClaudeRequest({ ...base, model });
    check(`model ${model} passes validateClaudeRequest`, err === null, String(err));
  }
  for (const model of ['claude-no-such-model', 'claude-opus-5-5-20260401', '', undefined]) {
    const err = validateClaudeRequest({ ...base, model });
    check(`an unknown model (${JSON.stringify(model)}) is refused`, err === 'Model not allowed', String(err));
  }
  check('DEFAULT_MODEL is claude-sonnet-5-6', DEFAULT_MODEL === 'claude-sonnet-5-6', String(DEFAULT_MODEL));
  check('DEFAULT_MODEL is an allowed model',ALLOWED_MODELS.includes(DEFAULT_MODEL), String(DEFAULT_MODEL));
  const browserApi = readFileSync(join(repoRoot, 'shared', 'js', 'api.js'), 'utf8');
  const browserDefault = browserApi.match(/^const CLAUDE_DEFAULT_MODEL = '([^']+)';\r?$/m)?.[1];
  check('shared/js/api.js CLAUDE_DEFAULT_MODEL matches the server DEFAULT_MODEL',
    browserDefault !== undefined && browserDefault === DEFAULT_MODEL,
    `browser ${browserDefault}, server ${DEFAULT_MODEL}`);

  // The Palladium callers take the default rather than naming a model, so
  // the next model change is one line in claude-client.js and api.js. And none
  // of them sends `thinking: { type: 'disabled' }`: Sonnet 5.5 answers it with
  // a 400 (measured 2026-10-27), so a caller still sending it is a feature
  // that fails on every press.
  for (const [rel, takes] of [
    ['functions/api/character-creator/campaigns/[id]/ask.js', 'DEFAULT_MODEL'],
    ['functions/api/character-creator/campaigns/[id]/npcs/sweep.js', 'DEFAULT_MODEL'],
    ['scripts/extract-class.mjs', 'DEFAULT_MODEL'],
    ['apps/city-creator/city.js', 'CLAUDE_DEFAULT_MODEL'],
  ]) {
    const src = readFileSync(join(repoRoot, ...rel.split('/')), 'utf8');
    const literal = src.match(/'claude-(?:haiku|sonnet|opus)-[0-9a-z-]+'/)?.[0];
    check(`${rel} names no model of its own`, !literal, literal);
    check(`${rel} sends ${takes}`, new RegExp(`model: ${takes}\\b`).test(src)
      || (takes === 'DEFAULT_MODEL' && /flag\('model', DEFAULT_MODEL\)/.test(src)));
    check(`${rel} sends no thinking: { type: 'disabled' }`,
      !/thinking:\s*\{\s*type:\s*'disabled'/.test(src));
  }
}

// ---------- 100 Claude calls per person in any 24 hours ----------
// Nate, 2026-10-12: calls, per person, rolling, every status counted; Nate
// exempt; fail-open when the count fails. Run against `claude_usage` as
// db/schema.sql creates it, in node:sqlite, so the window is SQLite's own
// datetime() arithmetic and not a stand-in's idea of it.
section('A person is limited to 100 Claude calls a day');
{
  const { refuseOverCallLimit, CALL_LIMIT } = await import('../../../../functions/api/_lib/claude-client.js');
  const { DatabaseSync } = await import('node:sqlite');
  const schema = readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8');
  const create = schema.match(/CREATE TABLE IF NOT EXISTS claude_usage \([\s\S]*?\n\);/)?.[0];
  check('db/schema.sql still creates claude_usage where this section reads it', !!create);
  const fresh = () => {
    const sqlite = new DatabaseSync(':memory:');
    sqlite.exec(create || '');
    const DB = { prepare: (sql) => {
      const st = sqlite.prepare(sql);
      return { bind: (...args) => ({ first: async () => st.get(...args) ?? null }) };
    } };
    // `ago` is an SQLite modifier such as '-5 minutes'.
    const add = (email, count, ago = (i) => `-${i} minutes`) => {
      const ins = sqlite.prepare(`INSERT INTO claude_usage (email, endpoint, status, created_at)
                                  VALUES (?, 'proxy', 200, datetime('now', ?))`);
      for (let i = 1; i <= count; i++) ins.run(email, ago(i));
    };
    return { sqlite, DB, add };
  };
  const who = 'friend@example.com';
  const limit = (env, email = who) => refuseOverCallLimit(env, email);
  const hm = (ms) => new Date(ms).toISOString().replace('T', ' ').slice(0, 16);
  const utc = (s) => Date.parse(s.replace(' ', 'T') + 'Z');

  check('the limit is 100', CALL_LIMIT === 100, String(CALL_LIMIT));

  {
    const { DB, add } = fresh();
    add(who, 99);
    add('someone-else@example.com', 150);
    check('99 calls in the last day: the 100th is allowed, and nobody else\'s calls count',
      (await limit({ DB })) === null);
  }

  {
    const { sqlite, DB, add } = fresh();
    add(who, 100);
    const oldest = sqlite.prepare('SELECT min(created_at) AS t FROM claude_usage').get().t;
    const freesAt = utc(oldest) + 24 * 3600 * 1000;
    const res = await limit({ DB });
    const body = res ? await res.json() : {};
    const retry = Number(res?.headers.get('Retry-After'));
    check('100 calls: the next is refused with a 429',
      res?.status === 429, String(res?.status));
    check('saying in { error } when the oldest call ages out, which is when the next frees up',
      typeof body.error === 'string' && body.error.includes(hm(freesAt) + ' UTC'), body.error);
    check('with Retry-After in seconds to that same time',
      Math.abs(retry - (freesAt - Date.now()) / 1000) < 10, `${retry} vs ${Math.round((freesAt - Date.now()) / 1000)}`);
  }

  {
    const { sqlite, DB, add } = fresh();
    add(who, 105);
    // Five past the limit (a burst the in-flight rows let through): the call
    // that brings it back under is the SIXTH oldest's, not the oldest's.
    const sixth = sqlite.prepare('SELECT created_at AS t FROM claude_usage ORDER BY created_at, id LIMIT 1 OFFSET 5').get().t;
    const body = await (await limit({ DB }))?.json();
    check('past the limit, the time given is when the count falls back under it',
      !!body?.error?.includes(hm(utc(sixth) + 24 * 3600 * 1000) + ' UTC'), body?.error);
  }

  {
    const { DB, add } = fresh();
    add(who, 99);
    add(who, 50, (i) => `-${24 * 60 + i} minutes`);
    check('calls older than 24 hours are not counted', (await limit({ DB })) === null);
  }

  {
    const { DB, add } = fresh();
    add(who, 300);
    add(null, 300);   // production holds rows with no email, from local runs and the Worker
    check('the admin email is never refused, in any case',
      (await limit({ DB, ADMIN_EMAIL: 'Friend@Example.com' })) === null);
    check('and a call with no email (local dev) is never refused',
      (await limit({ DB }, null)) === null && (await limit({ DB }, '')) === null);
    const throwing = { prepare: () => { throw new Error('no such table: claude_usage'); } };
    check('a count that throws lets the call through (fail-open)',
      (await limit({ DB: throwing })) === null);
    check('and so does an environment with no DB binding', (await limit({})) === null);
  }

  // Every file that calls the model asks the limit FIRST. Counted across
  // functions/ the same way the metering check above is, so a new caller that
  // forgets is caught without this list naming it.
  const unasked = [];
  let callers = 0;
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, e.name);
      if (e.isDirectory()) { walk(full); continue; }
      if (!e.name.endsWith('.js')) continue;
      const src = readFileSync(full, 'utf8');
      const call = src.search(/\bawait callAnthropic\(/);
      if (call === -1) continue;
      callers++;
      const ask = src.search(/\bawait refuseOverCallLimit\(/);
      if (ask === -1 || ask > call) unasked.push(full.slice(fnDir.length + 1));
    }
  };
  const fnDir = join(appDir, '..', '..', 'functions', 'api');
  walk(fnDir);
  check('every file in functions/ that calls the model asks the limit before it does',
    callers >= 4 && unasked.length === 0, unasked.join(', ') || `${callers} found`);
}

// ---------- 1d. Paging ----------
// A stray query string must not turn a list endpoint into a 400, so anything
// nonsensical falls back to the default rather than erroring.
section('Paging');
const pageOf = (qs) => paging(new Request('https://x/list' + qs));
check('defaults with no parameters', (() => {
  const p = pageOf('');
  return p.limit === 200 && p.offset === 0;
})());
check('honours a sensible limit and offset', (() => {
  const p = pageOf('?limit=50&offset=100');
  return p.limit === 50 && p.offset === 100;
})());
check('clamps an oversized limit to the maximum', pageOf('?limit=99999').limit === 500);
check('a negative or zero limit falls back to the default',
  pageOf('?limit=-1').limit === 200 && pageOf('?limit=0').limit === 200);
check('a non-numeric limit falls back to the default', pageOf('?limit=abc').limit === 200);
check('a negative offset floors at zero', pageOf('?offset=-5').offset === 0);

// ---------- One json() and one image upload check ----------
// Nine functions named json each built their own Response, and three routes
// each carried the same upload check. functions/api/_lib/http.js holds the one
// of each. It is RUN here; then the shared server files are read so that none
// grows a private json again. Every caller keeps the Cache-Control it sent.
section('One json() and one image upload check');
{
  const apiDir = join(repoRoot, 'functions', 'api');
  let http = {};
  let loadError = '';
  try { http = await import('../../../../functions/api/_lib/http.js'); } catch (e) { loadError = e.message; }
  check('functions/api/_lib/http.js exports json and readImageUpload',
    typeof http.json === 'function' && typeof http.readImageUpload === 'function', loadError);

  if (typeof http.json === 'function') {
    const plain = http.json({ a: 1 });
    check('json(body) is a 200 with the body, a JSON type and no Cache-Control',
      plain.status === 200 && plain.headers.get('Content-Type') === 'application/json'
      && plain.headers.get('Cache-Control') === null && await plain.text() === '{"a":1}');
    const cached = http.json({ error: 'x' }, 404, { 'Cache-Control': 'private, max-age=3600' });
    check('json(body, status, headers) sends the status and the header it was given',
      cached.status === 404 && cached.headers.get('Content-Type') === 'application/json'
      && cached.headers.get('Cache-Control') === 'private, max-age=3600');
  }

  if (typeof http.readImageUpload === 'function') {
    const MB = 1024 * 1024;
    const upload = (type, bytes) => new Request('https://x/upload', {
      method: 'POST', headers: type ? { 'Content-Type': type } : {}, body: new Uint8Array(bytes) });
    const same = (got, want) => JSON.stringify(got) === JSON.stringify(want);
    const unsupported = { error: 'Unsupported image type. Send one of: image/jpeg, image/png, image/webp, image/gif', status: 415 };
    const svg = await http.readImageUpload(upload('image/svg+xml', 3), 'An image');
    check('an unknown type is a 415 naming the four allowed', same(svg, unsupported), JSON.stringify(svg));
    check('and so is an upload with no type', same(await http.readImageUpload(upload('', 3), 'An image'), unsupported));
    const typed = http.imageUploadType(upload('image/webp', 0));
    check('the type can be asked alone, before the body is read',
      same(typed, { contentType: 'image/webp', ext: 'webp' }) && same(http.imageUploadType(upload('text/html', 3)), unsupported));
    const empty = await http.readImageUpload(upload('image/png', 0), 'An image');
    check('an empty upload is a 400', same(empty, { error: 'Empty upload', status: 400 }), JSON.stringify(empty));
    const big = await http.readImageUpload(upload('image/png', 5 * MB + 1), 'Portrait');
    check('one byte over 5MB is a 413 that uses the caller\'s noun',
      same(big, { error: 'Portrait must be under 5MB', status: 413 }), JSON.stringify(big));
    const edge = await http.readImageUpload(upload('image/gif', 5 * MB), 'An image');
    check('exactly 5MB is accepted', !edge.error && edge.bytes?.byteLength === 5 * MB);
    const png = await http.readImageUpload(upload('Image/PNG; charset=binary', 3), 'An image');
    check('a good png gives its bytes, content type and ext',
      !png.error && png.bytes?.byteLength === 3 && png.contentType === 'image/png' && png.ext === 'png');
  }

  // A definition runs from its own line to the first line that closes it at
  // the same indent; one that ends on its own line is that line alone.
  const buildsOwnJson = (src) => {
    const lines = src.split(/\r?\n/);
    return lines.some((line, i) => {
      const def = line.match(/^(\s*)(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:function|const|let|var)\s+json\b/);
      if (!def) return false;
      let end = i;
      if (!/[;}]\s*$/.test(line)) {
        const close = new RegExp('^' + def[1] + '[})]');
        end = lines.findIndex((l, n) => n > i && close.test(l));
        if (end === -1) end = lines.length - 1;
      }
      return /new Response\(/.test(lines.slice(i, end + 1).join('\n'));
    });
  };
  check('the reader sees a function, an arrow and a one-line json, and not a wrapper',
    buildsOwnJson('export function json(b) {\n  return new Response(b, {\n    status: 1,\n  });\n}')
    && buildsOwnJson('const json = (b, status) => new Response(b, {\n  status,\n});')
    && buildsOwnJson('const json = (b) => new Response(b);')
    && !buildsOwnJson('export const json = (b) => sharedJson(b);\nconst other = () => new Response(1);'));

  const shared = ['claude.js'];
  for (const dir of ['_lib', 'table']) {
    for (const f of readdirSync(join(apiDir, dir), { recursive: true })) {
      if (String(f).endsWith('.js')) shared.push(posix.join(dir, String(f).replaceAll('\\', '/')));
    }
  }
  check('the sweep reads the files it is about',
    ['claude.js', '_lib/table-room.js', 'table/lookup.js'].every((f) => shared.includes(f)), shared.join(', '));
  const own = shared.filter((f) => f !== '_lib/http.js'
    && buildsOwnJson(readFileSync(join(apiDir, f), 'utf8')));
  check('no shared server file builds its own json Response', own.length === 0, own.join(', '));

  const room = await import('../../../../functions/api/_lib/table-room.js');
  const answer = room.json({ ok: true });
  check('the table routes still answer 200 JSON with no-store',
    answer.status === 200 && answer.headers.get('Content-Type') === 'application/json'
    && answer.headers.get('Cache-Control') === 'no-store' && room.json({}, 410).status === 410);
  const claude = await import('../../../../functions/api/claude.js');
  const noKey = await claude.onRequestPost({ env: {}, request: new Request('https://x/api/claude', { method: 'POST', body: '{}' }) });
  check('the Claude proxy still answers its own errors as JSON with no Cache-Control',
    noKey.status === 500 && noKey.headers.get('Content-Type') === 'application/json'
    && noKey.headers.get('Cache-Control') === null
    && await noKey.text() === '{"error":"API key not configured on server"}');
}

// ---------- One revalidating answer, one member guard ----------
// Three things every route did for itself until 2026-10-10. Four catalog
// routes ended in the same eight lines of body-hash ETag; seven member-only
// GETs each re-tested membership and re-typed the refusal; two character
// routes re-typed requireCharacter. Run here, then held as source so the next
// route reaches for the helper.
section('One revalidating answer, one member guard');
{
  const ask = (tag) => new Request('https://x/catalogs', tag ? { headers: { 'If-None-Match': tag } } : {});
  const first = await jsonWithEtag(ask(), '{"gear":[]}', 'catalogs');
  const tag = first.headers.get('ETag');
  check('a first answer carries the body, a weak tag and store-but-ask',
    first.status === 200 && await first.clone().text() === '{"gear":[]}'
    && /^W\/"catalogs-[0-9a-f]{16}"$/.test(tag) && first.headers.get('Cache-Control') === 'private, no-cache'
    && first.headers.get('Content-Type') === 'application/json', tag);
  // The tag is the one these routes produced before the helper, byte for byte,
  // so a browser holding one from last week still revalidates against it.
  const old = await (async (body) => {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body));
    return `W/"catalogs-${[...new Uint8Array(digest, 0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('')}"`;
  })('{"gear":[]}');
  check('and the tag is the one the routes wrote out by hand', tag === old, `${tag} vs ${old}`);
  const again = await jsonWithEtag(ask(tag), '{"gear":[]}', 'catalogs');
  check('the same body asked for again is an empty 304 with the same tag',
    again.status === 304 && await again.text() === '' && again.headers.get('ETag') === tag);
  const changed = await jsonWithEtag(ask(tag), '{"gear":[1]}', 'catalogs');
  check('a changed body is sent whole', changed.status === 200 && changed.headers.get('ETag') !== tag);
  const other = await jsonWithEtag(ask(tag), '{"gear":[]}', 'codex-gear');
  check('and the same bytes under another label do not 304 into each other',
    other.status === 200 && other.headers.get('ETag') !== tag);

  // requireMember against a stand-in database: who is asking decides.
  const db = (gm, members) => ({ prepare: (sql) => ({ bind: (...b) => ({ first: async () => (
    /FROM campaigns/.test(sql) ? (b[0] === 7 ? { id: 7, gm_email: gm } : null)
      : (members.includes(b[1]) ? { n: 1 } : null)) }) }) });
  const as = (email) => new Request('https://x/', email
    ? { headers: { 'Cf-Access-Authenticated-User-Email': email } } : {});
  const env = { DB: db('gm@x', ['player@x']) };
  const who = async (email, id = 7) => {
    const g = await requireMember(as(email), env, id);
    return g.res ? g.res.status : 'in';
  };
  check('the G.M. and a player with a character are let in',
    await who('gm@x') === 'in' && await who('player@x') === 'in');
  check('a stranger is refused, a missing campaign is not found, and nobody is unauthorised',
    await who('stranger@x') === 403 && await who('gm@x', 8) === 404 && await who(null) === 401,
    JSON.stringify([await who('stranger@x'), await who('gm@x', 8), await who(null)]));
  const refusal = await (await requireMember(as('stranger@x'), env, 7)).res.json();
  check('with the sentence the seven handlers each used to type',
    refusal.error === 'Only the GM or a player with a character in this campaign can do that', refusal.error);

  const fnRoot = join(repoRoot, 'functions', 'api', 'character-creator');
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []));
  const routes = walk(fnRoot).map((f) => ({ f: f.slice(fnRoot.length + 1).replace(/\\/g, '/'), src: readFileSync(f, 'utf8') }));
  check('the routes are found', routes.length > 60, String(routes.length));
  const ownHash = routes.filter((r) => r.f !== '_lib/etag.js' && /crypto\.subtle\.digest/.test(r.src) && /ETag/.test(r.src));
  check('no route hashes its own body into an ETag', ownHash.length === 0, ownHash.map((r) => r.f).join(', '));
  const usesHelper = routes.filter((r) => r.f !== '_lib/etag.js' && /jsonWithEtag\(request, body, /.test(r.src))
    .map((r) => r.f).sort();
  check('four routes answer through the helper',
    usesHelper.join() === 'catalogs.js,catalogs/traits.js,codex.js,items.js', usesHelper.join());
  const retyped = routes.filter((r) => r.f !== '_lib/auth.js'
    && (r.src.match(/Only the GM or a player with a character in this campaign can do that/g) || []).length
    && /write: false \}\);\s+if \(guard\.res\) return guard\.res;\s+(?:\/\/[^\n]*\s+)*if \(!guard\.access\.isMember\)/.test(r.src));
  check('no read re-tests membership after asking for a read guard', retyped.length === 0, retyped.map((r) => r.f).join(', '));
  const ownGuard = routes.filter((r) => r.f.startsWith('characters/[id]/') && /characterAccess\(/.test(r.src)).map((r) => r.f);
  // stash.js calls characterAccess itself rather than through the guard, and
  // characterAccess applies the hidden-NPC rule for it.
  check('and the item and vessel routes go through requireCharacter',
    ownGuard.join() === 'characters/[id]/items/[itemId]/stash.js', ownGuard.join());
}

// ---------- The class list's tag moves with the code that builds it ----------
// /classes answers 304 before it parses anything, so its tag cannot come from
// the body. Built from the table alone it stood still when a deploy changed the
// parser, and a browser kept classes the old parser had read. The tag carries
// CLASS_LIST_CODE, and the second half here holds that constant to the files.
section('The class list tag moves with the code that builds the list');
{
  const code = classesRoute.CLASS_LIST_CODE;
  check('classes.js exports the version of its code', typeof code === 'string' && /^[0-9a-f]{16}$/.test(code), String(code));

  const env = { DB: { prepare: () => ({
    first: async () => ({ n: 3, ts: '2026-12-28 01:02:03' }), all: async () => ({ results: [] }),
  }) } };
  const ask = (tag) => classesRoute.onRequestGet({ env, request: new Request(
    'http://localhost/api/character-creator/classes?names=1', tag ? { headers: { 'If-None-Match': tag } } : {}) });
  const tag = (await ask()).headers.get('ETag') || '';
  check('the /classes tag carries that version', !!code && tag.includes(code), tag);
  check('the /classes tag still revalidates to a 304', (await ask(tag)).status === 304);
  const before = code ? tag.replace(code, '0'.repeat(16)) : tag;
  const stale = await ask(before);
  check('a tag the same rows gave under other code is answered whole',
    stale.status === 200, `${before} was answered ${stale.status}`);

  // Every file reached from classes.js by a relative import. CRLF is folded
  // because the same commit is CRLF on this machine and LF in CI.
  const start = 'functions/api/character-creator/classes.js';
  const ownLine = /^export const CLASS_LIST_CODE = .*\n/m;
  const files = new Map();
  const visit = (f) => {
    if (files.has(f)) return;
    const src = readFileSync(join(repoRoot, f), 'utf8').replace(/\r\n/g, '\n');
    files.set(f, f === start ? src.replace(ownLine, '') : src);
    const code = src.replace(/^\s*(?:\/\/|\*).*$/gm, '');
    for (const m of code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) {
      visit(posix.join(posix.dirname(f), m[1]));
    }
  };
  visit(start);
  check('the walk reaches the store, the parser and what the parser imports',
    ['functions/api/character-creator/_lib/class-store.js', 'apps/character-creator/js/parser.js',
      'apps/character-creator/js/class-keys.js', 'apps/character-creator/js/dice.js'].every((f) => files.has(f)),
    [...files.keys()].join(', '));
  const hash = createHash('sha256');
  for (const f of [...files.keys()].sort()) hash.update(`${f}\0${files.get(f)}\0`);
  const want = hash.digest('hex').slice(0, 16);
  check('CLASS_LIST_CODE is the hash of the files that build the list', code === want,
    `a file behind /classes changed; in ${start} paste: export const CLASS_LIST_CODE = '${want}';`);
}

// ---------- One bad class row does not fail the class list ----------
// The parser refuses most bad markdown by returning `ok: false`, but some
// input makes it throw, and a throw used to reject the whole list. Rows go
// through the real loadPublished here, against a stand-in database.
section('One bad class row does not fail the class list');
{
  const fixture = readFileSync(join(appDir, 'test', 'fixtures', 'cyber-knight.md'), 'utf8').replace(/\r\n/g, '\n');
  const named = (id) => fixture.replace(/^id: .*$/m, 'id: ' + id);
  const bad = named('list-bad').replace(/^equipment_starting:.*(?:\n[ \t].*)*/m, 'equipment_starting: 5');
  let thrown = null;
  try { parseClassMarkdown(bad); } catch (e) { thrown = e; }
  // If this one fails the parser has learned to refuse the input: find another
  // that throws, or the checks below prove nothing.
  check('the bad row makes the parser throw rather than return a refusal', thrown !== null);

  const row = (id, markdown) => ({ class_id: id, markdown, updated_at: '2026-01-01 00:00:00', deleted_at: null });
  const rows = [row('list-good-1', named('list-good-1')), row('list-bad', bad), row('list-good-2', named('list-good-2'))];
  const env = { DB: { prepare: () => ({ all: async () => ({ results: rows }) }) } };
  const load = () => loadPublished(env).catch((e) => ({ rejected: String(e), classes: [], failures: [] }));
  const right = (r) => !r.rejected
    && r.classes.map((c) => c.id).join() === 'list-good-1,list-good-2'
    && r.failures.length === 1 && r.failures[0].file === 'list-bad (imported)'
    && Array.isArray(r.failures[0].errors) && r.failures[0].errors.length === 1
    && r.failures[0].errors[0].includes(thrown?.message);
  const seen = (r) => r.rejected || JSON.stringify({ classes: r.classes.map((c) => c.id), failures: r.failures });

  const first = await load();
  check('a row that makes the parser throw is reported and the classes either side of it still load', right(first), seen(first));
  const second = await load();
  check('and a second load of the same rows reports it again', right(second), seen(second));
  // Same updated_at, so a cached throw would still be served here.
  rows[1] = row('list-bad', named('list-bad'));
  const third = await load();
  check('and the throw itself is never cached', !third.rejected && third.classes.length === 3 && third.failures.length === 0, seen(third));
}

// ---------- A load made once per request ----------
// Rolling several NPCs is createCharacter called in a loop, and each call read
// the campaign, both class rows, the race-and-occupation verdict and every
// skill's category again. A roster read the class of every second-form holder
// again. Counted here against a stand-in database that answers the class
// query from a fixture and counts how often it was asked.
section('A load made once per request');
{
  let n = 0;
  const once1 = await once(null, 'k', async () => ++n);
  const once2 = await once(null, 'k', async () => ++n);
  check('with no cache every call loads for itself', once1 === 1 && once2 === 2);
  const loads = new Map();
  const a = once(loads, 'k', async () => ++n);
  const b = once(loads, 'k', async () => ++n);
  check('with one, two askers share a single load, even before it answers',
    a === b && await a === 3 && await b === 3 && n === 3);
  check('and a different key is a different load', await once(loads, 'other', async () => ++n) === 4);

  const markdown = readFileSync(join(appDir, 'test', 'fixtures', 'cyber-knight.md'), 'utf8');
  const asked = [];
  const env = { DB: { prepare: (sql) => ({ bind: (...binds) => ({
    first: async () => { asked.push(sql); return /FROM imported_classes WHERE class_id = \?/.test(sql)
      ? { class_id: binds[0], status: 'published', markdown } : null; },
    all: async () => { asked.push(sql); return { results: [] }; },
  }) }) } };
  const sheet = (id) => ({ id, class_id: 'cyber-knight', class_variant: null, skills: [] });
  const alone1 = await loadCharacterClass(env, 'https://x/', sheet(1));
  const alone2 = await loadCharacterClass(env, 'https://x/', sheet(2));
  const classReads = () => asked.filter((q) => /FROM imported_classes/.test(q)).length;
  check('two characters of one class read it twice when nothing is shared',
    classReads() === 2 && alone1?.name === 'Cyber-Knight' && alone2?.name === 'Cyber-Knight', String(classReads()));
  asked.length = 0;
  const shared = new Map();
  const one = await loadCharacterClass(env, 'https://x/', sheet(1), { loads: shared });
  const two = await loadCharacterClass(env, 'https://x/', sheet(2), { loads: shared });
  check('and once when the request shares its loads', classReads() === 1, String(classReads()));
  // The row is shared; what each caller composes from it is its own.
  check('each still gets its own composed class, equal and not the same object',
    one !== two && JSON.stringify(one) === JSON.stringify(two) && JSON.stringify(one) === JSON.stringify(alone1));

  const fnRoot = join(repoRoot, 'functions', 'api', 'character-creator');
  const gen = readFileSync(join(fnRoot, 'campaigns', '[id]', 'npcs', 'generate.js'), 'utf8');
  const chars = readFileSync(join(fnRoot, 'characters.js'), 'utf8');
  check('the NPC roll makes one cache outside its loop and hands it to every create',
    /const loads = new Map\(\);\s+for \(let i = 0; i < count; i\+\+\) \{/.test(gen)
    && /\{ kind: 'npc', bankPowers: bank, loads \}/.test(gen));
  check('createCharacter reads the campaign, the class, the verdict and the categories through it',
    /once\(loads, 'campaign:' \+ b\.campaign_id/.test(chars) && /\}, \{ loads \}\);/.test(chars)
    && /occRestrictionOnce\(env, b\.class_id, occId, loads\)/.test(chars)
    && /once\(loads, 'skill-categories', \(\) => loadSkillCategories\(env\)\)/.test(chars));
  check('and the roster shares one across its second-form holders',
    /const loads = new Map\(\);\s+const held = await selectInChunks/.test(chars)
    && /loadCharacterClass\(env, request\.url, row, \{ loads \}\)/.test(chars));
  // An isolate outlives a request: a cache at module level would serve a class
  // edited since.
  const libOnce = readFileSync(join(fnRoot, '_lib', 'once.js'), 'utf8');
  check('the cache is the caller\'s, never the module\'s',
    !/^(?:const|let|var)\s+\w+\s*=\s*new (?:Map|WeakMap)/m.test(libOnce));
}

// ---------- A deleted character is read by nothing ----------
// Since migration 091 the character DELETE sets `characters.deleted_at` and
// leaves the row, so a mistaken delete can be put back. That is only a delete
// if every read skips the row, and there is no helper that does it: each
// query says `deleted_at IS NULL` itself, as `imported_classes` is read. So
// every SQL string under functions/ that reads FROM or JOINs `characters` has
// to say `deleted_at`, or be on the short list below with its reason. A new
// read that forgets is the bug this section exists for: its deleted character
// would come back in a list, a count or a membership.
//
// Read as STRING LITERALS, not lines: a FROM whose table is on the next line
// is one string, and a comment naming the table is no string at all.
//
// The reader, the walk and the exceptions are shared with the campaign
// section below, which runs the same sweep over `campaigns`.
let literalsOf, fnLiterals, CHARACTER_EXCEPTIONS;
section('A deleted character is read by nothing');
{
  // Every string and template literal in a JS file, comments skipped. A
  // template's `${...}` is read through, nested strings and all, so its text
  // is the whole literal as written.
  literalsOf = (src) => {
    const out = [];
    const regexAhead = (i) => {
      let j = i - 1;
      while (j >= 0 && /\s/.test(src[j])) j--;
      return j < 0 || /[(,=:[!&|?{};]/.test(src[j]) || /\breturn$/.test(src.slice(Math.max(0, j - 6), j + 1));
    };
    const skipRegex = (i) => {
      let k = i + 1, inClass = false;
      while (k < src.length && src[k] !== '\n') {
        if (src[k] === '\\') { k += 2; continue; }
        if (src[k] === '[') inClass = true;
        else if (src[k] === ']') inClass = false;
        else if (src[k] === '/' && !inClass) return k + 1;
        k++;
      }
      return k;
    };
    const skipString = (i) => {
      const q = src[i];
      let k = i + 1;
      while (k < src.length && src[k] !== q) k += src[k] === '\\' ? 2 : 1;
      return k + 1;
    };
    let skipTemplate;
    const skipCode = (i) => {
      let depth = 0, k = i;
      while (k < src.length) {
        const c = src[k];
        if (c === '/' && src[k + 1] === '/') { const e = src.indexOf('\n', k); k = e < 0 ? src.length : e; continue; }
        if (c === '/' && src[k + 1] === '*') { k = src.indexOf('*/', k + 2) + 2; continue; }
        if (c === '/' && regexAhead(k)) { k = skipRegex(k); continue; }
        if (c === "'" || c === '"') { k = skipString(k); continue; }
        if (c === '`') { k = skipTemplate(k); continue; }
        if (c === '{') depth++;
        if (c === '}') { if (depth === 0) return k + 1; depth--; }
        k++;
      }
      return k;
    };
    skipTemplate = (i) => {
      let k = i + 1;
      while (k < src.length && src[k] !== '`') {
        if (src[k] === '\\') { k += 2; continue; }
        if (src[k] === '$' && src[k + 1] === '{') { k = skipCode(k + 2); continue; }
        k++;
      }
      return k + 1;
    };
    for (let i = 0; i < src.length;) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '/') { const e = src.indexOf('\n', i); i = e < 0 ? src.length : e; continue; }
      if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 2; continue; }
      if (c === '/' && regexAhead(i)) { i = skipRegex(i); continue; }
      if (c === "'" || c === '"' || c === '`') {
        const end = c === '`' ? skipTemplate(i) : skipString(i);
        out.push({ line: src.slice(0, i).split('\n').length, text: src.slice(i, end) });
        i = end;
        continue;
      }
      i++;
    }
    return out;
  };

  // The reads that see a deleted character ON PURPOSE, each with its reason.
  // `has` is a piece of the statement, unique within its file.
  const EXCEPTIONS = CHARACTER_EXCEPTIONS = [
    { file: '_lib/catalog-merge.js', has: 'AS payload FROM characters',
      why: 'a catalog merge rewrites every stored character, so one put back by SQL holds no name the merge removed' },
    { file: 'characters.js', has: 'DELETE FROM characters',
      why: 'a cleanup delete of the row this request just wrote, hard by ruling (2026-10-12)' },
    { file: '_lib/npc-snapshot.js', has: 'DELETE FROM characters', count: 2,
      why: 'the half-copied restore and the move to the NPC library, both hard by ruling (2026-10-12)' },
    { file: 'npc-library/[id]/transfer.js', has: 'DELETE FROM characters',
      why: 'a library transfer that lost the race for its entry takes back the row it just wrote, as the restore does' },
    { file: 'campaigns/[id]/items.js', has: 'AS claimed_by_name',
      why: 'the stash history names a claimant deleted since, by ruling (2026-10-19); it reads the name, and the kind that hides an NPC\'s' },
    { file: '_lib/auth.js', has: "characters.kind = 'npc'",
      why: 'hiddenNotes: a note filed under an NPC stays the G.M.\'s after the NPC is deleted, by ruling (2026-12-28)' },
  ];

  const fnDir = join(repoRoot, 'functions');
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.js') ? [join(dir, e.name)] : []);
  const READ = /\b(?:FROM|JOIN)\s+characters\b/gi;
  const sites = [], missing = [];
  const used = new Map(EXCEPTIONS.map((x) => [x, 0]));
  fnLiterals = walk(fnDir).flatMap((path) => {
    const rel = path.slice(fnDir.length + 1).replace(/\\/g, '/').replace(/^api\/character-creator\//, '');
    return literalsOf(readFileSync(path, 'utf8')).map((lit) => ({ rel, ...lit }));
  });
  for (const lit of fnLiterals) {
    const { rel } = lit;
    {
      const reads = (lit.text.match(READ) || []).length;
      if (!reads) continue;
      sites.push(`${rel}:${lit.line}`);
      const excused = EXCEPTIONS.find((x) => x.file === rel && lit.text.includes(x.has));
      if (excused) { used.set(excused, used.get(excused) + 1); continue; }
      const says = (lit.text.match(/\bdeleted_at\b/g) || []).length;
      if (says < reads) missing.push(`${rel}:${lit.line}`);
    }
  }

  // The reader has to be reading, or every check below passes on nothing.
  check('the sweep finds the reads of characters under functions/', sites.length >= 40,
    `${sites.length} sites`);
  check('and every one says deleted_at or is a named exception', missing.length === 0,
    missing.join(', '));
  const stale = EXCEPTIONS.filter((x) => used.get(x) !== (x.count ?? 1));
  check('and every exception still names a read that is there', stale.length === 0,
    stale.map((x) => `${x.file} "${x.has}" matched ${used.get(x)}`).join('; '));

  // The DELETE itself: the column set, the row kept, the journal left alone.
  const route = readFileSync(join(fnDir, 'api', 'character-creator', 'characters', '[id].js'), 'utf8');
  const del = route.slice(route.indexOf('export async function onRequestDelete'));
  check('the character DELETE sets deleted_at', /UPDATE characters SET deleted_at = datetime\('now'\)/.test(del));
  check('and removes no row and detaches no journal entry',
    !/DELETE FROM characters/.test(del) && !/journal_entries/.test(del));

  // The sheet's roster asks before that DELETE, and what it asks has to be
  // what the route now does: the character is hidden, not gone, and comes back
  // only by SQL (Nate, 2026-10-12), and nothing it claimed from the stash goes
  // back there - no cascade fires, so the item stays in its inventory.
  const sheet = readFileSync(join(repoRoot, 'apps', 'character-sheet', 'sheet.js'), 'utf8');
  const ask = sheet.slice(sheet.indexOf('async function deleteFromRoster'),
    sheet.indexOf('// ─── changing stage ───'));
  check('the roster\'s delete prompt says it hides the character and only Nate can restore it',
    ask.includes('hides them from everyone') && ask.includes('Only Nate can restore them'), ask.slice(0, 400));
  check('and no longer says it cannot be undone, or that a claimed item returns to the stash',
    ask.length > 0 && !/cannot be undone/i.test(ask) && !/returns to it/.test(ask));
}

// ---------- A deleted campaign is read by nothing ----------
// The same sweep over `campaigns`, since migration 092 made the campaign
// DELETE set `campaigns.deleted_at` and leave the row, its children and its
// pictures. A character in a deleted campaign keeps its own `deleted_at` NULL
// and is hidden WITH the campaign, so a statement that reads both tables -
// `FROM characters JOIN campaigns` - has to say `deleted_at` once for each:
// the character's, and the campaign's. A character read that is a named
// exception above needs no `deleted_at` here either.
section('A deleted campaign is read by nothing');
{
  // The reads that see a deleted campaign ON PURPOSE. Each only reads the
  // game of a campaign the request has already been let into: through
  // characterAccess (which refuses a character in a deleted campaign) or
  // requireCampaign (which refuses the campaign). Filtering one could only
  // turn a known game into none, and no game is a permissive catalog.
  const GATED = 'the game of a campaign this request\'s guard already found live';
  const EXCEPTIONS = [
    { file: 'characters/[id]/level-confirm.js', has: 'SELECT system FROM campaigns WHERE id = ?', why: GATED },
    { file: 'characters/[id]/power-picks.js', has: 'SELECT system FROM campaigns WHERE id = ?', why: GATED },
    { file: '_lib/skill-bonuses.js', has: 'SELECT system FROM campaigns WHERE id = ?', why: GATED },
    { file: '_lib/system-bases.js', has: 'SELECT campaigns.system AS system', why: GATED },
    { file: '_lib/npc-snapshot.js', has: 'SELECT campaigns.system FROM characters JOIN campaigns', why: GATED },
    { file: 'npc-library/[id]/pull.js', has: 'SELECT system FROM campaigns WHERE id = ?', why: GATED },
    { file: 'npc-library/[id]/transfer.js', has: 'SELECT system FROM campaigns WHERE id = ?', why: GATED },
    { file: 'campaigns/[id]/npcs/generate.js', has: 'SELECT id, system FROM campaigns WHERE id = ?', why: GATED },
  ];

  const READ = /\b(?:FROM|JOIN)\s+campaigns\b/gi;
  const CHAR_READ = /\b(?:FROM|JOIN)\s+characters\b/gi;
  const sites = [], missing = [];
  const used = new Map(EXCEPTIONS.map((x) => [x, 0]));
  for (const lit of fnLiterals) {
    const reads = (lit.text.match(READ) || []).length;
    if (!reads) continue;
    sites.push(`${lit.rel}:${lit.line}`);
    const excused = EXCEPTIONS.find((x) => x.file === lit.rel && lit.text.includes(x.has));
    if (excused) { used.set(excused, used.get(excused) + 1); continue; }
    const charExcused = CHARACTER_EXCEPTIONS.some((x) => x.file === lit.rel && lit.text.includes(x.has));
    const charReads = charExcused ? 0 : (lit.text.match(CHAR_READ) || []).length;
    const says = (lit.text.match(/\bdeleted_at\b/g) || []).length;
    if (says < reads + charReads) missing.push(`${lit.rel}:${lit.line}`);
  }

  check('the sweep finds the reads of campaigns under functions/', sites.length >= 18,
    `${sites.length} sites`);
  check('and every one says deleted_at, once per table it reads, or is a named exception',
    missing.length === 0, missing.join(', '));
  const stale = EXCEPTIONS.filter((x) => used.get(x) !== (x.count ?? 1));
  check('and every exception still names a read that is there', stale.length === 0,
    stale.map((x) => `${x.file} "${x.has}" matched ${used.get(x)}`).join('; '));

  // The DELETE itself: the column set, the row kept, the bucket untouched
  // (Nate, 2026-10-12: a deleted campaign keeps its pictures).
  const route = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator', 'campaigns', '[id].js'), 'utf8');
  const del = route.slice(route.indexOf('export async function onRequestDelete'));
  check('the campaign DELETE sets deleted_at', /UPDATE campaigns SET deleted_at = datetime\('now'\)/.test(del));
  check('and removes no row and deletes nothing from the bucket',
    !/DELETE\s+FROM\s+campaigns/i.test(del) && !/\bMEDIA\b/.test(del) && !/\.delete\(/.test(del));

  // The G.M. dashboard asks before that DELETE, and what it asks has to be
  // what the route now does (Nate, 2026-10-19: "hides it from everyone; only
  // Nate can restore it"). The typed name and the 409's list of players stay.
  const dash = readFileSync(join(repoRoot, 'apps', 'gm-tools', 'dashboard.js'), 'utf8');
  const ask = dash.slice(dash.indexOf('async function deleteCampaign'), dash.indexOf('if (!campaignId)'));
  check('the dashboard\'s delete prompt says it hides the campaign and only Nate can restore it',
    ask.includes('from everyone') && ask.includes('Only Nate can restore it'), ask.slice(0, 400));
  check('and no longer says it cannot be undone', ask.length > 0 && !/cannot be undone/i.test(ask));
  check('and still asks for the name typed, and names the players a 409 lists',
    ask.includes('Type the campaign\'s name to confirm') && ask.includes('typed.trim() !== name')
      && ask.includes('err.detail?.characters'));
}

// ---------- A G.M.'s character transfer (_lib/transfer.js) ----------
// The list of who may receive a character is MV_SHARE_CANDIDATES, and unset
// means nobody. regression boots its server with the list set, so the unset
// case is here: each route is called as a function with a database that fails
// the check if it is touched at all, which is also the proof that an address
// off the list is refused before anything is read or written.
section('A transfer is refused before the database is read');
{
  const { onRequestGet: candidatesGet } = await import('../../../../functions/api/character-creator/transfer-candidates.js');
  const { onRequestPost: sheetPost } = await import('../../../../functions/api/character-creator/characters/[id]/transfer.js');
  const { onRequestPost: libraryPost } = await import('../../../../functions/api/character-creator/npc-library/[id]/transfer.js');
  let touched = 0;
  const DB = new Proxy({}, { get: () => () => { touched++; throw new Error('the database was read'); } });
  const unset = { DB }, listed = { DB, MV_SHARE_CANDIDATES: 'Dev@Localhost, friend@example.com' };
  const post = (path, body) => new Request(`http://localhost/api/character-creator${path}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  // A handler that reached the database throws, and that is a FAIL line, not a crash.
  const call = async (handler, ctx) => {
    try { const res = await handler(ctx); return { status: res.status, body: await res.json() }; }
    catch (e) { return { status: 'threw', body: { error: e.message } }; }
  };

  const none = await call(candidatesGet, { request: new Request('http://localhost/x'), env: unset });
  check('with the list unset, the picker offers nobody', none.status === 200 && Array.isArray(none.body.candidates)
    && none.body.candidates.length === 0, JSON.stringify(none));
  const some = await call(candidatesGet, { request: new Request('http://localhost/x'), env: listed });
  check('and with it set, everyone on it but the caller, whatever the case',
    JSON.stringify(some.body.candidates) === '["friend@example.com"]', JSON.stringify(some));

  const refusals = [
    ['a sheet, list unset', await call(sheetPost, { request: post('/characters/1/transfer', { to_email: 'friend@example.com' }), env: unset, params: { id: '1' } })],
    ['a library entry, list unset', await call(libraryPost, { request: post('/npc-library/1/transfer', { to_email: 'friend@example.com', campaign_id: 1 }), env: unset, params: { id: '1' } })],
    ['a sheet, address off the list', await call(sheetPost, { request: post('/characters/1/transfer', { to_email: 'stranger@example.com' }), env: listed, params: { id: '1' } })],
    ['a library entry, address off the list', await call(libraryPost, { request: post('/npc-library/1/transfer', { to_email: 'stranger@example.com', campaign_id: 1 }), env: listed, params: { id: '1' } })],
  ];
  for (const [what, r] of refusals) {
    check(`${what}: refused with not_a_candidate`, r.status === 403 && r.body.code === 'not_a_candidate', JSON.stringify(r));
  }
  const unsetMsg = (await call(sheetPost, { request: post('/characters/1/transfer', { to_email: 'friend@example.com' }), env: unset, params: { id: '1' } })).body.error;
  check('and the unset list says which knob is wrong', /MV_SHARE_CANDIDATES is unset/.test(unsetMsg || ''), unsetMsg);
  check('and none of them touched the database', touched === 0, `${touched} reads`);
}

// ---------- Undo puts only a play pool's name into SQL ----------
// events/undo.js writes `SET ${field}` from the field names in the stored
// event's payload. The events route admits only POOL_FIELDS on the way in;
// undo re-checks the same set on the way out, so a tampered or legacy row is
// a 409 and writes nothing. Called as a function over a stand-in database
// that records every statement it is handed.
section('Undo restores only a play pool');
{
  const { onRequestPost: undoPost } = await import('../../../../functions/api/character-creator/characters/[id]/events/undo.js');
  const stub = (payload) => {
    const log = { batches: [], sql: [] };
    const DB = {
      prepare(sql) {
        log.sql.push(sql);
        const st = { sql, binds: [], bind(...b) { st.binds = b; return st; },
          first: async () => (/FROM characters JOIN campaigns/.test(sql)
            ? { id: 1, player_email: 'dev@localhost', campaign_id: 1, kind: 'pc', gm_email: 'gm@example.com' } : null),
          all: async () => ({ results: /FROM play_events/.test(sql)
            ? [{ id: 7, kind: 'damage', payload: JSON.stringify(payload) }] : [] }) };
        return st;
      },
      batch: async (sts) => { log.batches.push(sts.map((s) => s.sql)); return sts.map(() => ({ results: [] })); },
    };
    return { DB, log };
  };
  const undo = async (payload) => {
    const { DB, log } = stub(payload);
    let status, body;
    try {
      const res = await undoPost({ request: new Request('http://localhost/api/character-creator/characters/1/events/undo', { method: 'POST' }),
        env: { DB }, params: { id: '1' } });
      status = res.status; body = await res.json();
    } catch (e) { status = 'threw'; body = { error: e.message }; }
    return { status, body, log };
  };

  const tampered = await undo({ changes: { character: { 'hp_current = 0, name': { from: 5 } } } });
  check('an undo whose field is not a play pool is a 409', tampered.status === 409, JSON.stringify(tampered.body));
  check('and writes nothing, the event stamp included', tampered.log.batches.length === 0,
    JSON.stringify(tampered.log.batches));
  check('and its field name reaches no statement', !tampered.log.sql.some((s) => s.includes('name =')),
    tampered.log.sql.filter((s) => s.includes('name =')).join(' | '));
  const mixed = await undo({ changes: { character: { hp_current: { from: 9 }, gm_notes: { from: 1 } } } });
  check('one bad field among good ones refuses the whole undo', mixed.status === 409 && mixed.log.batches.length === 0,
    JSON.stringify({ status: mixed.status, batches: mixed.log.batches }));
  const fine = await undo({ changes: { character: { hp_current: { from: 9 }, ppe_current: { from: 3 } } } });
  check('a play pool is still restored', fine.status === 200
    && fine.log.batches[0]?.some((s) => /UPDATE characters SET hp_current = \?, ppe_current = \?/.test(s))
    && fine.body.restored?.character?.hp_current === 9, JSON.stringify({ status: fine.status, body: fine.body }));
}

// ---------- Two writes that must land together share one batch ----------
// D1 runs a batch as one transaction and two statements sent one after the
// other as two, so a failure between them leaves half: an item moved with no
// log line, a dossier with no links, an NPC in the campaign AND the library.
// Each route runs in process over db/schema.sql in node:sqlite, twice: once to
// see which call each write came in, and once with the pair's other write made
// to fail by a trigger, after which neither may be there.
section('Two writes that must land together share one batch');
{
  const { DatabaseSync } = await import('node:sqlite');
  const cc = '../../../../functions/api/character-creator/';
  const stash = await import(cc + 'characters/[id]/items/[itemId]/stash.js');
  const sweep = await import(cc + 'campaigns/[id]/npcs/sweep.js');
  const { moveToLibrary } = await import(cc + '_lib/npc-snapshot.js');
  const schema = readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8');

  // `calls` is one entry per trip to the database: a batch's statements, or
  // the one statement a run()/first()/all() sent alone.
  const world = (trigger) => {
    const db = new DatabaseSync(':memory:');
    db.exec(schema);
    db.exec(`INSERT INTO campaigns (id, name, system, gm_email) VALUES (1, 'C', 'rifts', 'dev@localhost');
      INSERT INTO characters (id, campaign_id, player_email, name, class_id, kind)
        VALUES (1, 1, 'dev@localhost', 'Alda', 'x', 'npc');
      INSERT INTO character_items (id, character_id, custom_name, qty) VALUES (1, 1, 'Silver flask', 3);
      INSERT INTO journal_entries (id, campaign_id, author_email, title, body)
        VALUES (12, 1, 'dev@localhost', 'One', 'Kevik.'), (13, 1, 'dev@localhost', 'Two', 'Kevik again.');`);
    if (trigger) db.exec(`CREATE TRIGGER broken BEFORE ${trigger} BEGIN SELECT RAISE(ABORT, 'broken on purpose'); END;`);
    const calls = [];
    const exec = (st) => {
      const q = db.prepare(st.sql);
      if (!/^\s*SELECT|RETURNING/i.test(st.sql)) return { results: [], meta: { changes: Number(q.run(...st.binds).changes) } };
      const results = q.all(...st.binds);
      return { results, meta: { changes: results.length } };
    };
    const alone = (st) => { calls.push([st.sql]); return exec(st); };
    const DB = {
      prepare(sql) {
        const st = { sql, binds: [], bind(...b) { st.binds = b; return st; },
          first: async () => alone(st).results[0] ?? null, all: async () => alone(st), run: async () => alone(st) };
        return st;
      },
      batch: async (sts) => {
        calls.push(sts.map((st) => st.sql));
        db.exec('BEGIN');
        try { const out = sts.map(exec); db.exec('COMMIT'); return out; }
        catch (e) { db.exec('ROLLBACK'); throw e; }
      },
    };
    const n = (from) => db.prepare(`SELECT count(*) AS n FROM ${from}`).get().n;
    return { env: { DB }, calls, n };
  };
  const post = (body) => new Request('http://localhost/x?accept=1', { method: 'POST', body: JSON.stringify(body) });

  const pairs = [
    { what: 'a move to the stash and its log line',
      call: (env) => stash.onRequestPost({ request: post({}), env, params: { id: '1', itemId: '1' } }),
      first: /INSERT INTO campaign_items/, second: /INSERT INTO play_events/, breaks: 'INSERT ON play_events',
      state: (n) => [n('campaign_items'), n('character_items WHERE removed_at IS NULL'), n('play_events')],
      done: [1, 0, 1], untouched: [0, 1, 0] },
    { what: 'an accepted dossier and its links',
      call: (env) => sweep.onRequestPost({ request: post({ name: 'Kevik', entry_ids: [12, 13] }), env, params: { id: '1' } }),
      first: /INSERT INTO npcs/, second: /INTO npc_mentions/, breaks: 'INSERT ON npc_mentions',
      state: (n) => [n('npcs'), n("npc_mentions WHERE source = 'ai' AND npc_id = (SELECT id FROM npcs WHERE name = 'Kevik')")],
      done: [1, 2], untouched: [0, 0] },
    { what: 'an NPC\'s library copy and the delete of its row',
      call: (env) => moveToLibrary(env, 1, 'dev@localhost', 'generated'),
      first: /INSERT INTO npc_library/, second: /DELETE FROM characters/, breaks: 'DELETE ON characters',
      state: (n) => [n('npc_library'), n('characters')],
      done: [1, 0], untouched: [0, 1] },
  ];
  for (const p of pairs) {
    const good = world(null);
    let threw = '';
    try { await p.call(good.env); } catch (e) { threw = e.message; }
    const both = good.calls.filter((c) => c.some((s) => p.first.test(s)) && c.some((s) => p.second.test(s)));
    const either = good.calls.filter((c) => c.some((s) => p.first.test(s) || p.second.test(s)));
    check(`${p.what} arrive in one batch`, both.length === 1 && either.length === 1,
      threw + JSON.stringify(either));
    check('and both are written', JSON.stringify(p.state(good.n)) === JSON.stringify(p.done),
      threw + JSON.stringify(p.state(good.n)));

    const bad = world(p.breaks);
    threw = '';
    try { await p.call(bad.env); } catch (e) { threw = e.message; }
    check('and when one fails, neither is', threw === 'broken on purpose'
      && JSON.stringify(p.state(bad.n)) === JSON.stringify(p.untouched), `${threw} ${JSON.stringify(p.state(bad.n))}`);
  }
}

// ---------- The NPC library list is paged ----------
// GET npc-library used to return every entry the caller owns in one answer.
// It now takes the shared `limit`/`offset`, and says where the next page
// starts (null on the last one). Columns are unchanged: still summaries.
section('The NPC library list is paged');
{
  const { onRequestGet: libGet } = await import('../../../../functions/api/character-creator/npc-library.js');
  const rows = ['Alda', 'Brom', 'Cael'].map((name, i) => ({ id: i + 1, name, system: 'rifts', source: 'campaign',
    notes: null, sheet: JSON.stringify({ character: { class_id: 4, level: i + 1 } }), created_at: 'c', updated_at: 'u' }));
  const seen = [];
  const DB = {
    prepare(sql) {
      const st = { sql, binds: [], bind(...b) { st.binds = b; return st; },
        all: async () => ({ results: rows }), first: async () => null };
      return st;
    },
    batch: async (sts) => sts.map((s) => {
      seen.push({ sql: s.sql, binds: s.binds });
      if (/COUNT\(\*\)/i.test(s.sql)) return { results: [{ n: rows.length }] };
      const m = /LIMIT \? OFFSET \?/.test(s.sql);
      const [limit, offset] = m ? s.binds.slice(-2) : [rows.length, 0];
      return { results: rows.slice(offset, offset + limit) };
    }),
  };
  const list = async (qs) => {
    try {
      const res = await libGet({ request: new Request(`http://localhost/api/character-creator/npc-library${qs}`), env: { DB } });
      return { status: res.status, body: await res.json() };
    } catch (e) { return { status: 'threw', body: { error: e.message } }; }
  };
  const first = await list('?limit=2');
  check('the list honours limit', first.status === 200 && first.body.entries?.length === 2,
    JSON.stringify(first.body).slice(0, 300));
  check('and says where the next page starts', first.body.next_offset === 2 && first.body.total === 3,
    JSON.stringify({ next_offset: first.body.next_offset, total: first.body.total }));
  const last = await list('?limit=2&offset=2');
  check('the last page names no next page', last.body.entries?.length === 1 && last.body.next_offset === null
    && last.body.entries[0].name === 'Cael', JSON.stringify(last.body).slice(0, 300));
  seen.length = 0;
  await list('');
  const page = seen.find((s) => /LIMIT \? OFFSET \?/.test(s.sql));
  check('with no limit asked, the query is still bounded', !!page && page.binds.slice(-2).join() === '200,0',
    JSON.stringify(seen));
  const e = first.body.entries?.[0] || {};
  check('and the entries are still summaries, no sheet',
    ['id', 'name', 'system', 'source', 'notes', 'class_id', 'occ_class_id', 'level', 'created_at', 'updated_at']
      .every((k) => k in e) && !('sheet' in e), JSON.stringify(e));
}

// ---------- Four routes answer writes only ----------
// Each had a GET that no page called. The sheet reads its picks and grants from
// GET characters/:id, and the library panel reads the list. A read nobody uses
// is a second answer to keep in step, so one that comes back needs a caller.
section('Four routes answer writes only');
{
  const routes = [
    ['characters/[id]/picks.js', ['onRequestPost']],
    ['characters/[id]/power-picks.js', ['onRequestPost']],
    ['characters/[id]/grants.js', ['onRequestPost']],
    ['npc-library/[id].js', ['onRequestPatch', 'onRequestDelete']],
  ];
  for (const [file, writes] of routes) {
    const mod = await import(`../../../../functions/api/character-creator/${file}`);
    check(`${file} has no GET, which no page calls`, mod.onRequestGet === undefined, typeof mod.onRequestGet);
    check(`and ${file} still answers its writes`, writes.every((w) => typeof mod[w] === 'function'),
      writes.map((w) => `${w}: ${typeof mod[w]}`).join(', '));
  }
}

// ---------- The one browser fetch helper keeps its contract ----------
// shared/js/fetch-json.js is run in a vm context against a stubbed fetch and a
// stubbed clock, so each promise in its header is proved by what it does. No
// wait here is real: the 30 second timer is fired by hand.
section('One browser fetch helper');
{
  const { runInNewContext } = await import('node:vm');
  let helperSrc = '';
  try { helperSrc = readFileSync(join(repoRoot, 'shared', 'js', 'fetch-json.js'), 'utf8'); } catch { /* the next check says so */ }
  check('shared/js/fetch-json.js exists', helperSrc !== '');

  // A fresh page. `answers` are functions of (url, opts), one per fetch call.
  // The stubs go on AFTER the file has run: it must read them at call time.
  const load = (...answers) => {
    const calls = [];
    const timers = [];
    const ctx = {};
    runInNewContext(helperSrc, ctx);
    ctx.AbortController = AbortController;
    ctx.setTimeout = (fn, ms) => timers.push({ fn, ms, live: true });
    ctx.clearTimeout = (id) => { if (timers[id - 1]) timers[id - 1].live = false; };
    ctx.fetch = async (url, opts) => {
      calls.push({ url, opts });
      return answers[calls.length - 1](url, opts);
    };
    const go = async (...args) => {
      try { return { value: await ctx.fetchJson(...args) }; } catch (err) { return { err }; }
    };
    return { go, calls, timers };
  };
  const answer = (status, body, type = 'application/json') => () =>
    new Response(body, { status, headers: type ? { 'content-type': type } : {} });
  const drop = () => { throw new TypeError('Failed to fetch'); };
  // Never answers, and rejects when its signal aborts, as a real fetch does.
  const hang = (url, opts) => new Promise((resolve, reject) => {
    opts?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
  });

  const good = load(answer(200, '{"a":1}'));
  const goodR = await good.go('/api/x/y?z=1');
  check('a JSON answer is returned parsed, from the whole URL it was given',
    goodR.value?.a === 1 && good.calls.length === 1 && good.calls[0].url === '/api/x/y?z=1',
    goodR.err?.message);
  check('and its timer is cleared', good.timers.length === 1 && !good.timers[0].live);

  const page = await load(answer(200, '<!doctype html>', 'text/html')).go('/api/x');
  check('a 200 page rejects with notData and no status',
    page.err?.notData === true && page.err.status === undefined && /page instead of data/.test(page.err.message),
    page.err ? page.err.message : 'it resolved');

  const empty = await load(answer(204, null, null)).go('/api/x', { method: 'DELETE' });
  check('a 204 resolves to an empty object', !empty.err && JSON.stringify(empty.value) === '{}', empty.err?.message);
  const broken = await load(answer(200, '{oops')).go('/api/x');
  check('a JSON answer that does not parse resolves to an empty object',
    !broken.err && JSON.stringify(broken.value) === '{}', broken.err?.message);

  const refused = await load(answer(409, '{"error":"x","code":"y"}')).go('/api/x', { method: 'PUT' });
  check('a 409 rejects with the message, the status and the whole body as detail',
    refused.err?.message === 'x' && refused.err.status === 409 && refused.err.detail?.code === 'y', refused.err?.message);
  const bare = await load(answer(502, '<h1>Bad gateway</h1>', 'text/html')).go('/api/x');
  check('a failed answer with no JSON rejects as API and its status',
    bare.err?.message === 'API 502' && bare.err.status === 502 && bare.err.notData === undefined, bare.err?.message);

  const retried = load(drop, answer(200, '{"a":2}'));
  const retriedR = await retried.go('/api/x');
  check('a GET whose fetch rejects is tried once more',
    retriedR.value?.a === 2 && retried.calls.length === 2, `${retried.calls.length} calls`);
  const down = load(drop, drop, answer(200, '{}'));
  const downR = await down.go('/api/x');
  check('and only once more', downR.err?.message === 'Failed to fetch' && down.calls.length === 2, `${down.calls.length} calls`);
  const failed = load(answer(500, '{}'), answer(200, '{}'));
  await failed.go('/api/x');
  check('a GET that was answered, however badly, is not', failed.calls.length === 1, `${failed.calls.length} calls`);

  const post = load(drop, answer(200, '{}'));
  const postR = await post.go('/api/x', { method: 'POST' });
  check('a POST whose fetch rejects is called once and rejects',
    postR.err?.message === 'Failed to fetch' && post.calls.length === 1, `${post.calls.length} calls`);
  check('and a write is given no timer and no signal',
    post.calls.length === 1 && post.timers.length === 0 && post.calls[0].opts.signal === undefined);

  const slow = load(hang, hang);
  const slowP = slow.go('/api/x', { headers: { a: 'b' } });
  const settled = slowP.then(() => 'settled');
  const turn = () => new Promise((r) => setTimeout(r, 0));
  for (let i = 0; i < 2; i++) { slow.timers[i]?.fn(); await turn(); }
  const ended = await Promise.race([settled, turn().then(() => 'still waiting')]);
  check('a GET that never answers is aborted after 30 seconds, on both tries',
    ended === 'settled' && (await slowP).err?.message === 'aborted' && slow.calls.length === 2
      && slow.timers.every((t) => t.ms === 30000),
    `${ended}, ${slow.calls.length} calls, timers ${slow.timers.map((t) => t.ms)}`);
  check('and its other options still reach fetch', slow.calls[0]?.opts?.headers?.a === 'b');

  const own = new AbortController();
  const mine = load(answer(200, '{}'));
  await mine.go('/api/x', { signal: own.signal });
  check('a GET with a signal of its own keeps it and gets no timer',
    mine.calls[0]?.opts?.signal === own.signal && mine.timers.length === 0);

  // claudeRequest (shared/js/api.js) goes through the helper and keeps its own
  // failure sentences: the proxy passes Anthropic's error OBJECT through, which
  // the helper alone would show as "[object Object]".
  const claudeSrc = readFileSync(join(repoRoot, 'shared', 'js', 'api.js'), 'utf8');
  const askClaude = async (respond) => {
    const asked = [];
    const ctx = { fetch: async (url, opts) => { asked.push({ url, opts }); return respond(url, opts); } };
    runInNewContext(helperSrc, ctx);
    const ask = runInNewContext(`${claudeSrc}\n;claudeRequest`, ctx);
    try { return { value: await ask({ max_tokens: 5 }), asked }; } catch (err) { return { err, asked }; }
  };
  // The answer an expired Access session gives: a sign-in page, with a 200.
  const signIn = await askClaude(() => ({ ok: true, status: 200, headers: new Headers({ 'content-type': 'text/html' }),
    json: async () => { throw new SyntaxError("Unexpected token '<'"); } }));
  check('claudeRequest rejects a 200 page with notData, not with the parser\'s error',
    signIn.err?.notData === true, signIn.err ? String(signIn.err) : 'it resolved');
  for (const [label, respond, want] of [
    ['a 500 with Anthropic\'s error object', answer(500, '{"error":{"message":"Overloaded"}}'), 'Overloaded'],
    ['a 400 with the proxy\'s error string', answer(400, '{"error":"Unknown key"}'), 'Unknown key'],
    ['a 502 with no JSON body', answer(502, '<h1>Bad gateway</h1>', 'text/html'), 'API error 502'],
    ['a connection that fails', drop, 'Failed to fetch']]) {
    const { err, asked } = await askClaude(respond);
    check(`claudeRequest rejects ${label} with \`${want}\`, after one call`,
      err?.message === want && asked.length === 1, `${err ? err.message : 'it resolved'}, ${asked.length} calls`);
  }
  const cut = await askClaude(answer(200, '{"content":[{"te'));
  check('claudeRequest rejects a 200 JSON answer that does not parse, never resolving to an empty object',
    !!cut.err, JSON.stringify(cut.value));
  const said = await askClaude(answer(200, '{"content":[{"type":"text","text":"hi"}],"stop_reason":"end_turn"}'));
  check('and resolves to the body of one that does, from one JSON POST to /api/claude',
    said.value?.content?.[0]?.text === 'hi' && said.asked.length === 1 && said.asked[0].url === '/api/claude'
      && said.asked[0].opts.method === 'POST' && said.asked[0].opts.headers['Content-Type'] === 'application/json'
      && said.asked[0].opts.body === '{"max_tokens":5}', String(said.err || JSON.stringify(said.asked)));

  // The sweep: no browser file asks our own API with a bare fetch. Read from
  // disk, so a new app is in it without being listed. The number is how many
  // bare calls an exempt file may hold.
  const exempt = {
    'shared/js/fetch-json.js': 0, // the helper itself, whose URL is an argument
    'shared/js/client-errors.js': 1, // the error reporter must not depend on the helper it would report
    // claudeRequestStream reads the body as it arrives, and the helper hands
    // over parsed JSON only. The check after the sweep holds it to that function.
    'shared/js/api.js': 1,
  };
  const browserFiles = [];
  const walk = (dir, rel) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) { if (e.name !== 'test' && e.name !== 'node_modules') walk(join(dir, e.name), `${rel}${e.name}/`); continue; }
      if (/\.(js|html)$/.test(e.name)) browserFiles.push({ path: rel + e.name, src: readFileSync(join(dir, e.name), 'utf8') });
    }
  };
  walk(join(repoRoot, 'apps'), 'apps/');
  walk(join(repoRoot, 'shared'), 'shared/');
  // A comment opens at a line's start or after a space, so a `//` in a URL and
  // a `/*` in a MIME type are not one.
  const uncomment = (src) => src.replace(/<!--[\s\S]*?-->/g, '').replace(/(^|\s)\/\*[\s\S]*?\*\//g, '$1')
    .replace(/(^|\s)\/\/.*$/gm, '$1');
  const apiFetch = /\bfetch\(\s*['"`]\/api\//g;
  const bareCalls = browserFiles.map((f) => ({ path: f.path, n: (uncomment(f.src).match(apiFetch) || []).length }))
    .filter((f) => f.n > (exempt[f.path] ?? 0)).map((f) => `${f.path} (${f.n})`);
  check('no browser file but the exempt ones calls fetch on /api/ itself',
    browserFiles.length > 50 && bareCalls.length === 0, bareCalls.join(', ') || `${browserFiles.length} files`);
  const claudeCode = uncomment(claudeSrc);
  const streamAt = claudeCode.indexOf('async function claudeRequestStream(');
  const claudeFetches = [...claudeCode.matchAll(apiFetch)].map((m) => m.index);
  check('and the one in shared/js/api.js is the streamed call\'s',
    streamAt >= 0 && claudeFetches.length === 1 && claudeFetches[0] > streamAt, `stream at ${streamAt}, fetch at ${claudeFetches}`);
  const loaders = browserFiles.filter((f) => f.path.endsWith('.html')).map((f) => {
    const srcs = [...uncomment(f.src).matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
    return { path: f.path, api: srcs.indexOf('/shared/js/api.js'), helper: srcs.indexOf('/shared/js/fetch-json.js') };
  }).filter((p) => p.api >= 0);
  const unhelped = loaders.filter((p) => p.helper < 0 || p.helper > p.api).map((p) => p.path);
  check('every page that loads /shared/js/api.js loads fetch-json.js before it',
    loaders.length >= 3 && unhelped.length === 0, unhelped.join(', ') || `${loaders.length} pages`);
}

// ---------- A page's own errors reach the server, and not too many ----------
// shared/js/client-errors.js listens for `error` and `unhandledrejection` and
// posts to functions/api/client-error.js, which logs one console.error line.
// Both are driven here, not read as text: the client runs in a vm context
// with a stubbed window and fetch, and the route is called directly with a
// stubbed console.error.
section('Client error reporting');
{
  const { runInNewContext } = await import('node:vm');
  const clientSrc = readFileSync(join(repoRoot, 'shared', 'js', 'client-errors.js'), 'utf8');
  // A fresh page load: its own listeners, its own fetch.
  const load = (fetchImpl) => {
    const listeners = {};
    const posts = [];
    const win = {
      location: { href: 'http://localhost/apps/codex/' },
      navigator: { userAgent: 'smoke' },
      addEventListener: (type, fn) => { listeners[type] = fn; },
      fetch: (url, init) => { posts.push({ url, init }); return fetchImpl(); },
    };
    win.window = win;
    runInNewContext(clientSrc, win);
    const fire = (type, event) => {
      try { listeners[type](event); return null; } catch (e) { return e; }
    };
    return { listeners, posts, fire, win };
  };
  const ok = () => Promise.resolve({ status: 204 });

  const page = load(ok);
  check('the client listens for both error and unhandledrejection',
    typeof page.listeners.error === 'function' && typeof page.listeners.unhandledrejection === 'function',
    Object.keys(page.listeners).join(', ') || 'no listeners');
  page.fire('error', { message: 'boom', filename: '/apps/codex/codex.js', lineno: 12, colno: 3,
    error: { message: 'boom', stack: 'Error: boom\n' + 'x'.repeat(5000) } });
  const first = page.posts[0] && JSON.parse(page.posts[0].init.body);
  check('one error is one POST to /api/client-error with keepalive',
    page.posts.length === 1 && page.posts[0].url === '/api/client-error' && page.posts[0].init.keepalive === true,
    JSON.stringify(page.posts.map((p) => p.url)));
  check('and it carries the seven fields, the stack cut to 2 KB',
    first && first.message === 'boom' && first.source === '/apps/codex/codex.js' && first.line === 12
      && first.col === 3 && first.page === 'http://localhost/apps/codex/' && first.ua === 'smoke'
      && first.stack.length === 2048,
    JSON.stringify(first && { ...first, stack: first.stack.length }));
  page.fire('error', { message: 'boom', error: { message: 'boom' } });
  check('the same message twice is reported once', page.posts.length === 1, `${page.posts.length} posts`);
  for (let i = 0; i < 9; i++) page.fire('error', { message: `distinct ${i}` });
  check('and a page load sends at most five', page.posts.length === 5, `${page.posts.length} posts`);

  const rej = load(ok);
  rej.fire('unhandledrejection', { reason: new Error('nope') });
  rej.fire('unhandledrejection', { reason: 'plain string' });
  const rejMsgs = rej.posts.map((p) => JSON.parse(p.init.body).message);
  check('a rejection is reported with its reason, Error or not',
    JSON.stringify(rejMsgs) === JSON.stringify(['Unhandled rejection: nope', 'Unhandled rejection: plain string']),
    JSON.stringify(rejMsgs));

  // The reporter must never be the next error. A fetch that throws on the
  // call, and one whose promise rejects, are both swallowed.
  const throwing = load(() => { throw new Error('fetch is gone'); });
  const thrown = throwing.fire('error', { message: 'a' });
  let unhandled = 0;
  const onUnhandled = () => { unhandled += 1; };
  process.on('unhandledRejection', onUnhandled);
  const rejecting = load(() => Promise.reject(new Error('offline')));
  const thrown2 = rejecting.fire('error', { message: 'b' });
  const thrown3 = rejecting.fire('unhandledrejection', { get reason() { throw new Error('hostile'); } });
  const thrown4 = rejecting.fire('error', null);
  await new Promise((r) => setTimeout(r, 20));
  process.off('unhandledRejection', onUnhandled);
  check('a fetch that throws or rejects, and a hostile event, never throw out of the handler',
    !thrown && !thrown2 && !thrown3 && !thrown4 && unhandled === 0,
    `${[thrown, thrown2, thrown3, thrown4].filter(Boolean).map((e) => e.message).join('; ')}; ${unhandled} unhandled`);

  // The endpoint.
  const route = await import('../../../../functions/api/client-error.js');
  const logged = [];
  const realError = console.error;
  // console.error is stubbed only for the call, so a FAIL line the harness
  // prints is never swallowed into `logged`.
  const send = async (body, email = 'friend@example.com') => {
    console.error = (...args) => { logged.push(args.join(' ')); };
    try {
      return await route.onRequestPost({ request: new Request('http://localhost/api/client-error', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Cf-Access-Authenticated-User-Email': email },
        body: typeof body === 'string' ? body : JSON.stringify(body) }) });
    } finally {
      console.error = realError;
    }
  };
  try {
    route.resetRateLimit();
    const res = await send({ message: 'boom', source: 's.js', line: 4, col: 2, stack: 'Error: boom\n  at f', page: '/apps/codex/', ua: 'u' });
    check('a report answers 204', res.status === 204, `status ${res.status}`);
    check('and logs exactly one line naming the person and the message',
      logged.length === 1 && !logged[0].includes('\n') && logged[0].startsWith('client-error ')
        && logged[0].includes('"email":"friend@example.com"') && logged[0].includes('"message":"boom"'),
      JSON.stringify(logged));

    logged.length = 0;
    const huge = 'y'.repeat(1000);
    await send({ message: huge, source: huge, page: huge, ua: huge, stack: 'z'.repeat(3000).slice(0, 3000), line: 1e12, col: -5 });
    const rec = logged[0] ? JSON.parse(logged[0].slice('client-error '.length)) : {};
    check('every field is capped on the server too',
      rec.message?.length === route.CAPS.message && rec.source?.length === route.CAPS.source
        && rec.page?.length === route.CAPS.page && rec.ua?.length === route.CAPS.ua
        && rec.stack?.length === route.CAPS.stack && rec.line === 1e9 && rec.col === 0,
      JSON.stringify({ m: rec.message?.length, s: rec.source?.length, p: rec.page?.length, u: rec.ua?.length, st: rec.stack?.length, l: rec.line, c: rec.col }));
    const longMail = await send({ message: 'm' }, 'a'.repeat(500) + '@example.com');
    check('the email too', longMail.status === 204
      && JSON.parse(logged.at(-1).slice('client-error '.length)).email.length === route.CAPS.email);

    const big = await send('{"message":"' + 'q'.repeat(route.MAX_BODY) + '"}');
    const notJson = await send('not json');
    check('an oversized body is 413 and a non-JSON one 400, neither logged',
      big.status === 413 && notJson.status === 400 && logged.length === 2, `${big.status} ${notJson.status}, ${logged.length} lines`);

    route.resetRateLimit();
    logged.length = 0;
    const statuses = [];
    for (let i = 0; i < route.RATE_LIMIT + 3; i++) statuses.push((await send({ message: `n${i}` }, 'loop@example.com')).status);
    const other = await send({ message: 'other person' }, 'other@example.com');
    check(`one person is cut off after ${route.RATE_LIMIT} a minute, with nothing logged past it`,
      statuses.slice(0, route.RATE_LIMIT).every((s) => s === 204)
        && statuses.slice(route.RATE_LIMIT).every((s) => s === 429) && logged.length === route.RATE_LIMIT + 1,
      `${statuses.join(',')}; ${logged.length} lines`);
    check('and another person is not', other.status === 204, `status ${other.status}`);
  } finally {
    console.error = realError;
    route.resetRateLimit();
  }

  // Which pages load it: every HTML page under apps/ at any depth, and the
  // root page. Rows 6a and 6b of the 2026-10-26 plan. It must come first, so it is listening before the
  // other scripts run. The walk is of the directory, not of a list, so a page
  // added without the tag fails here; test/ directories hold fixtures.
  const appsDir = join(repoRoot, 'apps');
  const pages = [{ path: 'index.html', html: readFileSync(join(repoRoot, 'index.html'), 'utf8') }];
  const walk = (dir, rel) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) { if (e.name !== 'test' && e.name !== 'node_modules') walk(join(dir, e.name), `${rel}${e.name}/`); continue; }
      if (e.name.endsWith('.html')) pages.push({ path: `${rel}${e.name}`, html: readFileSync(join(dir, e.name), 'utf8') });
    }
  };
  walk(appsDir, 'apps/');
  const firstScript = (html) => (html.match(/<script\b[^>]*\bsrc="([^"]+)"/) || [])[1];
  const missing = pages.filter((p) => firstScript(p.html) !== '/shared/js/client-errors.js').map((p) => p.path);
  check('every page under apps/ and the root loads client-errors.js as its first script',
    pages.length >= 27 && missing.length === 0, missing.join(', ') || `${pages.length} pages`);
  // And every page the hub links is one of them, so a manifest slug whose
  // page sits outside the walk cannot slip past it.
  const manifest = JSON.parse(readFileSync(join(appsDir, 'manifest.json'), 'utf8'));
  const walked = new Set(pages.map((p) => p.path));
  const unwalked = (manifest.apps || []).filter((a) => a.slug && !walked.has(`apps/${a.slug}/index.html`)).map((a) => a.slug);
  check('and every slug apps/manifest.json lists has its page in that walk',
    (manifest.apps || []).some((a) => a.slug) && unwalked.length === 0, unwalked.join(', '));
}

}
