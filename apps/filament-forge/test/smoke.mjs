// FilamentForge smoke test: the deterministic parts of the OFD refresh (CSV
// in, ASCII SQL out), the data endpoint's sanitizers, the three route handlers
// against an in-memory database (fake-d1.mjs), and the claims the app's
// README makes — table names, caps, counts, and what the app talks to —
// so the README cannot quietly stop being true.
//
// Run from anywhere:  node apps/filament-forge/test/smoke.mjs
//
// The harness is shared/test/harness.mjs: section/check/summary are app-
// agnostic, and a second copy would drift from the first.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { section, check, summary } from '../../../shared/test/harness.mjs';
import {
  MIN_BRANDS, MIN_FILAMENTS, ROWS_PER_INSERT, FILAMENT_COLUMNS,
  parseCSV, parseCSVLine, dedupeById, sqlLit, insertChunks, buildSnapshotSql,
} from '../../../scripts/ofd-refresh-lib.mjs';
import {
  MAX_HISTORY, sanitizeEntry, sanitizePreset, sanitizeCustom, entryOut,
  onRequestGet as dataGet, onRequestPut as dataPut,
} from '../../../functions/api/filament-forge/data.js';
import { onRequestGet as catalogGet } from '../../../functions/api/filament-forge/catalog.js';
import { json } from '../../../functions/api/filament-forge/_lib/common.js';
import { DEFAULT_MODEL, validateProxyRequest } from '../../../functions/api/_lib/claude-client.js';
import { fakeD1 } from './fake-d1.mjs';

const appDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = join(appDir, '..', '..');
const readme = readFileSync(join(appDir, 'README.md'), 'utf8');
const appSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
const indexSrc = readFileSync(join(appDir, 'index.html'), 'utf8');
const schema = readFileSync(join(repoRoot, 'db', 'schema-tools.sql'), 'utf8');

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// The column names a CREATE TABLE declares, in order, or null without one.
const tableBody = (src, name) => {
  const m = src.match(new RegExp('CREATE TABLE IF NOT EXISTS ' + name + ' \\(([\\s\\S]*?)\\n\\);'));
  if (!m) return null;
  // Column names only: first word of each line that starts one.
  return m[1].split('\n')
    .map((l) => (l.trim().match(/^([a-z_]+)/) || [])[1])
    .filter((w) => w && w !== 'PRIMARY');
};

const ascii = (s) => [...s].every((ch) => {
  const c = ch.codePointAt(0);
  return c >= 32 && c <= 126 || ch === '\n';
});

// Reverse sqlLit: '...'||char(N)||'...' back to the original string, so the
// splice can be proven lossless rather than merely present.
const evalLit = (expr) => expr.split('||').map((part) => {
  const m = part.match(/^char\((\d+)\)$/);
  return m ? String.fromCodePoint(Number(m[1])) : part.slice(1, -1).replace(/''/g, "'");
}).join('');

// shared/js/ui.js, shared/js/fetch-json.js and then app.js, whole, in a page
// made of stubs. `answer` takes a request's method and gives its { status,
// body }, or throws for a server that is not there. `type` beside them is the
// content type when it is not JSON, and an answer with no `body` is one whose
// JSON does not parse. `stored` is what localStorage holds. DOMContentLoaded
// never fires, so a check calls what it wants run, and `run` reads the `let`
// state, which is not on the context object.
const appPage = ({ answer, stored = {} }) => {
  const calls = [], alerts = [], elements = {}, storage = { ...stored };
  const element = () => ({
    style: {}, dataset: {}, value: '', textContent: '', innerHTML: '', children: [],
    classList: { add() {}, remove() {}, toggle() {} },
    addEventListener() {},
    appendChild(child) { this.children.push(child); },
    querySelector: element,
    querySelectorAll: () => [],
  });
  const page = vm.createContext({
    document: {
      addEventListener() {},
      getElementById: (id) => (elements[id] ??= element()),
      createElement: element,
      querySelector: element,
      querySelectorAll: () => [],
    },
    localStorage: {
      getItem: (k) => storage[k] ?? null,
      setItem: (k, v) => { storage[k] = String(v); },
      removeItem: (k) => { delete storage[k]; },
    },
    console: { log() {}, error() {} },
    alert: (m) => { alerts.push(m); },
    prompt: () => 'A name',
    confirm: () => true,
    setTimeout() {},
    fetch: async (url, init = {}) => {
      const method = init.method ?? 'GET';
      calls.push({ url, method, body: init.body ? JSON.parse(init.body) : undefined });
      const { status, body, type = 'application/json' } = await answer(method);
      return {
        ok: status >= 200 && status < 300, status, headers: { get: () => type },
        json: async () => { if (body === undefined) throw new SyntaxError('Unexpected token'); return body; },
      };
    },
  });
  vm.runInContext(readFileSync(join(repoRoot, 'shared', 'js', 'ui.js'), 'utf8'), page);
  vm.runInContext(readFileSync(join(repoRoot, 'shared', 'js', 'fetch-json.js'), 'utf8'), page);
  vm.runInContext(appSrc, page);
  return {
    page, alerts, elements, storage, calls,
    puts: () => calls.filter((c) => c.method === 'PUT'),
    run: (code) => vm.runInContext(code, page),
  };
};

// ---------- 1. CSV parsing ----------
section('CSV parsing');

check('a plain line splits on commas',
  JSON.stringify(parseCSVLine('a,b,c')) === '["a","b","c"]');
check('a quoted field keeps its comma',
  JSON.stringify(parseCSVLine('a,"b,c",d')) === '["a","b,c","d"]');
check('a doubled quote is one literal quote',
  JSON.stringify(parseCSVLine('a,"say ""hi""",c')) === '["a","say \\"hi\\"","c"]');

{
  const rows = parseCSV('id,name,material\r\n1,PLA Basic,PLA\r\n2,"Tough, Very",PETG\r\n');
  check('CRLF input parses the same as LF',
    rows.length === 2 && rows[1].name === 'Tough, Very' && rows[1].material === 'PETG');
  check('headers become keys', rows[0].id === '1' && rows[0].name === 'PLA Basic');
}
check('a line far short of the header count is skipped as garbage',
  parseCSV('a,b,c,d\n1,2,3,4\njunk\n').length === 1);
check('a header-only file is no rows', parseCSV('id,name\n').length === 0);

{
  const d = dedupeById([{ id: '1', v: 'first' }, { id: '', v: 'no-id' }, { id: '1', v: 'second' }]);
  check('dedupe drops id-less rows and keeps one per id', d.length === 1);
  // Arbitrary but stated in the lib: the later row wins.
  check('and the later duplicate wins', d[0].v === 'second');
}

// ---------- 2. Snapshot SQL ----------
section('Snapshot SQL');

check('a quote is doubled, and doubles back',
  sqlLit("it's") === "'it''s'" && evalLit(sqlLit("it's")) === "it's");
{
  const tricky = 'Café – 90°C ™';
  check('non-ASCII input yields pure-ASCII SQL', ascii(sqlLit(tricky)));
  check('and splices back to the exact original', evalLit(sqlLit(tricky)) === tricky);
}
check('control characters are dropped, not emitted',
  evalLit(sqlLit('a\tb\nc')) === 'abc');
check('null and undefined are empty strings, not the word',
  sqlLit(null) === "''" && sqlLit(undefined) === "''");

{
  const rows = Array.from({ length: 250 }, (_, i) => ({ id: String(i), name: 'n' + i }));
  const stmts = insertChunks('t', ['id', 'name'], rows);
  check(`inserts chunk at ${ROWS_PER_INSERT} rows`, stmts.length === 3);
  check('and no statement exceeds the chunk',
    stmts.every((s) => (s.match(/\n\(/g) || []).length <= ROWS_PER_INSERT));
  check('every chunk is a complete INSERT',
    stmts.every((s) => s.startsWith('INSERT INTO t (id, name) VALUES') && s.endsWith(';')));
}

{
  const sql = buildSnapshotSql(
    [{ id: 'b1', name: 'Café Brand' }],
    [{ id: 'f1', brand_id: 'b1', name: 'PLA™' }],
    '2026-01-01T00:00:00.000Z');
  check('the whole artifact is pure ASCII whatever the catalog holds', ascii(sql));
  check('filaments are deleted before brands',
    sql.indexOf('DELETE FROM ff_filaments;') < sql.indexOf('DELETE FROM ff_brands;'));
  check('and both come before any insert',
    sql.indexOf('DELETE FROM ff_brands;') < sql.indexOf('INSERT INTO'));
  // The table is read from schema-tools.sql and the insert from its own column
  // list. FILAMENT_COLUMNS builds the insert, so it cannot vouch for it.
  const inTable = (tableBody(schema, 'ff_filaments') ?? []).sort();
  const inInsert = (sql.match(/INSERT INTO ff_filaments \(([^)]*)\)/)?.[1] ?? '').split(', ').sort();
  check('FILAMENT_COLUMNS is every column ff_filaments has but fetched_at',
    same([...FILAMENT_COLUMNS].sort(), inTable.filter((c) => c !== 'fetched_at')),
    `table: ${inTable.join(',')}`);
  check('every filament column the table has is in the insert, and no other',
    inTable.length > 0 && same(inInsert, inTable),
    `table: ${inTable.join(',')} insert: ${inInsert.join(',')}`);
  check('the fetched_at stamp rides on both tables',
    (sql.match(/2026-01-01T00:00:00\.000Z/g) || []).length === 2);
  check('the header says the file is generated and uncommittable',
    sql.startsWith('--') && sql.includes('do not commit'));
}
check('the plausibility floors exist and are not trivial',
  MIN_BRANDS >= 10 && MIN_FILAMENTS >= 100);

// ---------- 3. The data endpoint's sanitizers ----------
section('Data sanitizers');

check('an entry without a string id is refused',
  sanitizeEntry(null) === null && sanitizeEntry({}) === null
  && sanitizeEntry({ id: 7 }) === null && sanitizeEntry({ id: 'x'.repeat(101) }) === null);
{
  const e = sanitizeEntry({ id: 'a1' });
  check('a bare id gets safe defaults',
    e.id === 'a1' && e.brand === '' && e.settings === '{}' && e.timestamp.length > 0);
}
{
  const e = sanitizeEntry({ id: 'a1', filament: { brand: 'B'.repeat(400) }, rawJSON: 'r'.repeat(30000) });
  check('short fields cap at 300 and blobs at 20000',
    e.brand.length === 300 && e.rawJSON.length === 20000);
}
check('a preset must carry a non-blank name',
  sanitizePreset({ id: 'p1' }) === null && sanitizePreset({ id: 'p1', presetName: '  ' }) === null
  && sanitizePreset({ id: 'p1', presetName: 'Mine' }).presetName === 'Mine');
check('a custom filament must carry brand and name',
  sanitizeCustom({ id: 'c1', brand: 'B' }) === null
  && sanitizeCustom({ id: 'c1', brand: ' ', name: 'N' }) === null
  && sanitizeCustom({ id: 'c1', brand: 'B', name: 'N' }).material === '');

{
  // The full round trip: client entry → sanitized → the row the INSERT would
  // write → what the GET would hand back. What goes in is what comes out.
  const original = {
    id: 'rt1', timestamp: '2026-08-01T12:00:00.000Z',
    filament: { brand: 'Polymaker', name: 'PolyLite PLA', material: 'PLA' },
    printer: 'Bambu Lab X1C', nozzle: '0.6', intent: 'quality',
    settings: { temperature: { nozzle: '215°C' } }, rawJSON: '{"x":1}',
  };
  const e = sanitizeEntry(original);
  const row = { entry_id: e.id, created_at: e.timestamp, brand: e.brand, name: e.name,
    material: e.material, printer: e.printer, nozzle: e.nozzle, intent: e.intent,
    settings: e.settings, raw_json: e.rawJSON };
  check('an entry survives the row round-trip',
    JSON.stringify(entryOut(row)) === JSON.stringify(original));
  check('and unparseable stored settings degrade to {} rather than a throw',
    JSON.stringify(entryOut({ ...row, settings: '{broken' }).settings) === '{}');
}

// ---------- 4. The handlers, called in-process ----------
// Each route handler runs the way Pages runs it, against a D1 stand-in built
// from db/schema-tools.sql. `who` is the Access identity header, and
// example.com is a host the dev@localhost fallback does not cover.
const caller = (db) => async (handler, { who = 'ann@x.org', host = 'example.com', body } = {}) => {
  const headers = who ? { 'Cf-Access-Authenticated-User-Email': who } : {};
  const init = body === undefined ? { headers }
    : { method: 'PUT', headers, body: typeof body === 'string' ? body : JSON.stringify(body) };
  const request = new Request(`https://${host}/api/filament-forge/`, init);
  // A handler that throws is a red check, not the end of the run.
  try {
    const res = await handler({ request, env: { DB_TOOLS: db } });
    return { status: res.status, body: await res.json() };
  } catch (err) {
    return { status: 'threw', body: { error: String(err) } };
  }
};

section('One JSON answer: the shared one, with no cache header');

{
  // functions/api/_lib/http.js builds it. A route file may pass it on and must
  // not build the Response again.
  const dir = join(repoRoot, 'functions', 'api', 'filament-forge');
  const files = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.js'));
  // Each whole definition: one line, or down to the closing brace in column 0.
  const own = (src) => [...src.matchAll(/(?:function json\b|\bjson\s*=(?!=))[^\n]*(?:[};]\r?\n|\n[\s\S]*?\n\})/g)]
    .filter((m) => m[0].includes('new Response('));
  const hits = files.flatMap((f) => own(readFileSync(join(dir, f), 'utf8')).map(() => f.replace(/\\/g, '/')));
  check(`no FilamentForge route file builds its own json() (${files.length} files read)`,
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

section('The D1 stand-in');

{
  // What MediaVault's handlers read from D1 and FilamentForge's do not.
  const { db } = fakeD1();
  const add = db.prepare('INSERT INTO ff_config (email) VALUES (?)');
  const [first, second, read] = await db.batch([
    add.bind('a'), add.bind('b'), db.prepare('SELECT email FROM ff_config ORDER BY email')]);
  check('a batch answers a SELECT with its rows',
    same(read.results, [{ email: 'a' }, { email: 'b' }]), JSON.stringify(read));
  const gone = await db.prepare('DELETE FROM ff_config').run();
  check('a write reports how many rows it changed',
    first.meta.changes === 1 && second.meta.changes === 1 && gone.meta.changes === 2, JSON.stringify(gone));
  check('first() with no row is null',
    await db.prepare('SELECT 1 FROM ff_config').first() === null);
  const ids = Array.from({ length: 101 }, () => 'x');
  const over = await db.prepare(`SELECT 1 FROM ff_config WHERE email IN (${ids.map(() => '?').join(', ')})`)
    .bind(...ids).all().then(() => 'accepted', (err) => err.message);
  check('a statement with 101 values is refused, as D1 refuses it',
    /too many SQL variables/.test(over), over);
}

section('The catalog handler');

{
  const { db, sqlite } = fakeD1();
  sqlite.exec(`INSERT INTO ff_brands (id, name, fetched_at) VALUES
    ('b2', 'Zeta', '2026-01-01'), ('b1', 'Alpha', '2026-01-01')`);
  sqlite.exec(`INSERT INTO ff_filaments (id, brand_id, name, material, min_print_temperature, fetched_at) VALUES
    ('f1', 'b1', 'PLA One', 'PLA', '190', '2026-01-01'),
    ('f2', 'b2', 'PETG Two', 'PETG', '230', '2026-02-02')`);
  const call = caller(db);

  const refused = await call(catalogGet, { who: null });
  check('GET catalog without an identity is a 401 that carries no rows',
    refused.status === 401 && same(Object.keys(refused.body), ['error']), JSON.stringify(refused));

  const ok = await call(catalogGet);
  check('GET catalog answers 200 with the brands in name order',
    ok.status === 200 && same(ok.body.brands, [{ id: 'b1', name: 'Alpha' }, { id: 'b2', name: 'Zeta' }]),
    JSON.stringify(ok.body.brands));
  check('and every filament under the column names the client reads',
    ok.body.filaments?.length === 2
    && FILAMENT_COLUMNS.every((c) => c in ok.body.filaments[0])
    && ok.body.filaments.find((f) => f.id === 'f2')?.min_print_temperature === '230',
    JSON.stringify(ok.body.filaments));
  check('and the newest snapshot date as fetchedAt', ok.body.fetchedAt === '2026-02-02', ok.body.fetchedAt);

  sqlite.exec('DROP TABLE ff_filaments');
  const broken = await call(catalogGet);
  check('a database error in GET catalog is a 500 with an error, not a throw',
    broken.status === 500 && /^DB error: /.test(broken.body.error), JSON.stringify(broken));
}

{
  // The snapshot date is in the filament rows already, so it costs no statement
  // of its own. The newest row is neither first nor last.
  const { db, sqlite } = fakeD1();
  sqlite.exec(`INSERT INTO ff_brands (id, name, fetched_at) VALUES
    ('b1', 'Alpha', '2026-01-01'), ('b2', 'Zeta', '2026-01-01')`);
  sqlite.exec(`INSERT INTO ff_filaments (id, brand_id, name, fetched_at) VALUES
    ('f1', 'b1', 'One', '2026-01-01'), ('f2', 'b1', 'Two', '2026-02-02'), ('f3', 'b2', 'Three', '2026-01-01')`);
  const prepared = [];
  const call = caller({ prepare: (sql) => { prepared.push(sql); return db.prepare(sql); } });

  const ok = await call(catalogGet, { who: null, host: 'localhost' });
  check('GET catalog prepares two statements, and neither asks for a MAX(',
    prepared.length === 2 && !prepared.some((sql) => /MAX\(/i.test(sql)), prepared.join(' | '));
  check('and fetchedAt is the greatest among the rows, each of which keeps its own',
    ok.body.fetchedAt === '2026-02-02' && ok.body.brands?.length === 2
    && same(ok.body.filaments?.map((f) => [f.id, f.fetched_at]),
      [['f1', '2026-01-01'], ['f2', '2026-02-02'], ['f3', '2026-01-01']]), JSON.stringify(ok.body));

  sqlite.exec('DELETE FROM ff_filaments');
  const empty = await call(catalogGet);
  check('and with no filaments fetchedAt is null',
    empty.status === 200 && empty.body.fetchedAt === null && same(empty.body.filaments, []), JSON.stringify(empty));
}

section('The data handlers');

{
  const { db, sqlite } = fakeD1();
  const call = caller(db);
  const get = async (who) => (await call(dataGet, { who })).body;
  const rowCount = () => ['ff_config', 'ff_history', 'ff_presets', 'ff_custom_filaments']
    .reduce((n, t) => n + sqlite.prepare(`SELECT count(*) AS n FROM ${t}`).get().n, 0);

  const entry = (id, name) => ({
    id, timestamp: '2026-08-01T12:00:00.000Z',
    filament: { brand: 'Polymaker', name, material: 'PLA' },
    printer: 'x1c', nozzle: '0.6', intent: 'quality',
    settings: { temperature: { nozzle: '215' } }, rawJSON: '{"x":1}',
  });
  // Ids run backwards, so an answer in id order is not the order sent.
  const library = {
    config: { printer: 'x1c', nozzle: '0.6', ams: 'yes' },
    history: [entry('h2', 'Newest'), entry('h1', 'Oldest')],
    presets: [{ ...entry('p1', 'Kept'), presetName: 'Mine', savedAt: '2026-08-02T12:00:00.000Z' }],
    customFilaments: [{
      id: 'c1', source: 'custom', brand: 'Local', name: 'Mystery', material: 'PETG',
      min_print_temp: '220', max_print_temp: '240', min_bed_temp: '70', max_bed_temp: '80',
    }],
  };
  const nothing = { config: null, history: [], presets: [], customFilaments: [] };

  const refusedPut = await call(dataPut, { who: null, body: library });
  check('PUT data without an identity is a 401 and writes nothing',
    refusedPut.status === 401 && rowCount() === 0, `${refusedPut.status}, ${rowCount()} rows`);

  const put = await call(dataPut, { body: library });
  check('PUT data answers 200 { ok: true }',
    put.status === 200 && same(put.body, { ok: true }), JSON.stringify(put));
  const mine = await call(dataGet);
  check('and GET data by the same email returns all four collections as sent',
    mine.status === 200 && same(mine.body, { email: 'ann@x.org', ...library }), JSON.stringify(mine));

  const refusedGet = await call(dataGet, { who: null });
  check('GET data without an identity is a 401 that carries no rows',
    refusedGet.status === 401 && same(Object.keys(refusedGet.body), ['error']), JSON.stringify(refusedGet));
  const local = await call(dataGet, { who: null, host: 'localhost' });
  check('on localhost the same request is dev@localhost',
    local.status === 200 && local.body.email === 'dev@localhost', JSON.stringify(local));

  const other = await get('bob@x.org');
  check('a second email reads none of the first one\'s rows',
    same(other, { email: 'bob@x.org', ...nothing }), JSON.stringify(other));
  await call(dataPut, { who: 'bob@x.org', body: { ...nothing, config: { printer: 'p1s' } } });
  check('and its own PUT, empty collections included, leaves the first one\'s alone',
    same(await get('ann@x.org'), { email: 'ann@x.org', ...library })
    && (await get('bob@x.org')).config?.printer === 'p1s');

  // Refusals. Each is a 400, and none may touch what is stored.
  const refuses = async (label, body) => {
    const res = await call(dataPut, { body });
    check(`PUT data refuses ${label} with a 400`,
      res.status === 400 && typeof res.body.error === 'string', JSON.stringify(res));
  };
  await refuses('a body that is not JSON', '{not json');
  await refuses('a body that is not an object', '7');
  await refuses('a body with none of the four collections', { other: 1 });
  await refuses('a history that is not an array', { history: {} });
  await refuses('a history entry without an id', { history: [{ printer: 'x1c' }] });
  await refuses('presets that are not an array', { presets: {} });
  await refuses('a preset without a name', { presets: [entry('p9', 'Nameless')] });
  await refuses('201 presets',
    { presets: Array.from({ length: 201 }, (_, i) => ({ ...entry('p' + i, 'N'), presetName: 'N' })) });
  await refuses('custom filaments that are not an array', { customFilaments: {} });
  await refuses('a custom filament without a brand', { customFilaments: [{ id: 'c9', name: 'N' }] });
  await refuses('201 custom filaments',
    { customFilaments: Array.from({ length: 201 }, (_, i) => ({ id: 'c' + i, brand: 'B', name: 'N' })) });
  check('and after every refusal the stored rows are as they were',
    same(await get('ann@x.org'), { email: 'ann@x.org', ...library }));

  // The DELETE and the INSERTs are one batch: a repeated id fails the second
  // INSERT, and the history that was there has to survive it.
  const clash = await call(dataPut, { body: { history: [entry('h3', 'A'), entry('h3', 'B')] } });
  check('a PUT the database refuses is a 500 with an error, not a throw',
    clash.status === 500 && /^DB error: /.test(clash.body.error), JSON.stringify(clash));
  check('and it leaves the old history in place',
    same((await get('ann@x.org')).history, library.history));

  await call(dataPut, { body: { history: [entry('h4', 'Only')] } });
  check('a PUT of one collection replaces it and leaves the other three',
    same(await get('ann@x.org'), { email: 'ann@x.org', ...library, history: [entry('h4', 'Only')] }));
  await call(dataPut, { body: { config: { printer: 'a1', nozzle: '0.4', ams: 'no' } } });
  check('a second config replaces the first',
    same((await get('ann@x.org')).config, { printer: 'a1', nozzle: '0.4', ams: 'no' }));

  const many = Array.from({ length: MAX_HISTORY + 1 }, (_, i) => entry('m' + i, 'N'));
  await call(dataPut, { body: { history: many } });
  const kept = (await get('ann@x.org')).history;
  check('a history over the cap keeps the first MAX_HISTORY entries',
    kept.length === MAX_HISTORY && kept[0].id === 'm0' && kept.at(-1).id === 'm' + (MAX_HISTORY - 1),
    `${kept.length} kept`);

  sqlite.exec('DROP TABLE ff_presets');
  const broken = await call(dataGet);
  check('a database error in GET data is a 500 with an error, not a throw',
    broken.status === 500 && /^DB error: /.test(broken.body.error), JSON.stringify(broken));
}

section('Nothing is saved before a load');

{
  // A PUT replaces the whole collection, so a page that never got the stored
  // one must send none: its first save would be all that is left.
  const kept = {
    id: 'h1', timestamp: '2026-08-01T12:00:00.000Z',
    filament: { brand: 'Polymaker', name: 'Stored', material: 'PLA' },
    printer: 'Bambu Lab X1C', nozzle: '0.4', intent: 'quality', settings: {}, rawJSON: '{}',
  };
  const library = { config: null, history: [kept], presets: [], customFilaments: [] };
  const generate = (p) => p.page.addToHistory(
    { brand: 'Polymaker', name: 'New', material: 'PLA' }, 'Bambu Lab X1C', '0.4', 'quality', {}, '{}');
  const sent = (p) => JSON.stringify(p.puts().map((c) => c.body));

  for (const [label, answer] of [
    ['answered 500', () => ({ status: 500, body: { error: 'DB error' } })],
    ['never reached the server', () => { throw new Error('Failed to fetch'); }],
  ]) {
    const p = appPage({ answer });
    await p.page.loadUserData();
    generate(p);
    await p.page.saveData({ presets: [] });
    check(`after a load that ${label}, no save is sent`, p.puts().length === 0, sent(p));
    check('and the user is told once', p.alerts.length === 1 && /not loaded/.test(p.alerts[0]),
      JSON.stringify(p.alerts));
    check('and the new entry is still on the page', p.run('history.length') === 1);
  }

  {
    const stored = { ff_history: JSON.stringify([kept]) };
    const p = appPage({ answer: () => ({ status: 500, body: {} }), stored });
    await p.page.loadUserData();
    const shown = p.run('history.length');
    generate(p);
    await p.page.saveData({ presets: [] });
    check('a failed load on a browser with old local data shows it, sends nothing and keeps its keys',
      shown === 1 && p.puts().length === 0 && same(p.storage, stored), sent(p));
  }

  {
    const p = appPage({ answer: () => ({ status: 200, body: structuredClone(library) }) });
    const loading = p.page.loadUserData();
    await p.page.saveData({ presets: [] });
    check('a save made while the load is still out is not sent', p.puts().length === 0, sent(p));
    await loading;
    generate(p);
    check('after a load that answered 200, one generation is one PUT with the stored entry still in it',
      p.puts().length === 1 && same(p.puts()[0].body.history?.map((h) => h.filament.name), ['New', 'Stored']),
      sent(p));
  }

  {
    const p = appPage({ answer: () => ({ status: 200, body: { ...library, history: [] } }) });
    await p.page.loadUserData();
    generate(p);
    check('a user with nothing stored can save as well, and is told nothing',
      p.puts().length === 1 && p.alerts.length === 0, sent(p));
  }
}

section('An answer that is not data');

{
  // Pages answers an unrouted path with index.html and a 200, and an expired
  // Access session answers with its sign-in page. Neither is a save or a read.
  const PAGE = { status: 200, type: 'text/html' };
  const CUT_SHORT = { status: 200 };
  const empty = { config: null, history: [], presets: [], customFilaments: [] };
  const entry = { id: 'h1', filament: { brand: 'B', name: 'Stored', material: 'PLA' }, printer: 'P', nozzle: '0.4', settings: {} };
  const stored = {
    ff_config: 'null', ff_history: JSON.stringify([entry]), ff_presets: '[]', ff_custom_filaments: '[]',
  };
  const data = (body) => ({ status: 200, body: structuredClone(body) });

  // A page whose load worked, then one save answered with `put`.
  const saved = async (put) => {
    const p = appPage({ answer: (method) => (method === 'GET' ? data(empty) : put) });
    await p.page.loadUserData();
    return { ...p, value: await p.page.saveData({ presets: [] }) };
  };
  {
    const p = await saved(PAGE);
    check('a save answered by a page is a failed save, and alerts once',
      p.value === false && p.alerts.length === 1 && /sent a page instead of data/.test(p.alerts[0]),
      `returned ${p.value}, alerts: ${JSON.stringify(p.alerts)}`);
  }
  {
    const p = await saved(data({ ok: true }));
    check('a save answered by data alerts nothing', p.value === true && p.alerts.length === 0, JSON.stringify(p.alerts));
  }
  {
    const p = await saved({ status: 500, body: { error: 'x' } });
    check('a refused save alerts with the server\'s own words',
      p.value === false && same(p.alerts,
        ['Saving to the server failed (x). Changes made this session may not survive a reload.']),
      JSON.stringify(p.alerts));
  }

  // The import of the four old keys, which are the only copy until it lands.
  for (const [label, put, kept] of [
    ['answered by a page', () => PAGE, true],
    ['the server refuses', () => ({ status: 500, body: { error: 'x' } }), true],
    ['that never reached the server', () => { throw new Error('Failed to fetch'); }, true],
    ['the server stored', () => data({ ok: true }), false],
  ]) {
    const p = appPage({ answer: (method) => (method === 'GET' ? data(empty) : put()), stored });
    await p.page.loadUserData();
    check(`an import ${label} ${kept ? 'keeps' : 'removes'} the four old keys, and is sent once`,
      same(p.storage, kept ? stored : {}) && p.puts().length === 1 && p.run('history.length') === 1,
      `${p.puts().length} PUTs, left: ${Object.keys(p.storage).join(', ')}`);
  }

  // The helper answers {} for JSON that does not parse, so a read has to look
  // for its fields before it takes them.
  for (const [label, answer] of [['by a page', PAGE], ['with JSON cut short', CUT_SHORT]]) {
    const p = appPage({ answer: () => answer, stored });
    const err = await p.page.loadUserData().then(() => null, (e) => e);
    await p.page.saveData({ presets: [] });
    check(`a data read answered ${label} falls back to the local copy, sends nothing and keeps its keys`,
      !err && p.run('history.length') === 1 && p.puts().length === 0 && same(p.storage, stored),
      err ? 'threw ' + err.message : `${p.puts().length} PUTs`);

    const c = appPage({ answer: () => answer });
    await c.page.loadCatalog();
    check(`a catalog read answered ${label} says so on the page and leaves the lists as lists`,
      /unavailable/.test(c.elements.ofdText.textContent)
      && c.run('Array.isArray(ofdBrands) && Array.isArray(ofdFilaments)'), c.elements.ofdText.textContent);
  }

  {
    let gets = 0;
    const p = appPage({ answer: () => { if (++gets === 1) throw new Error('Failed to fetch'); return data(empty); } });
    await p.page.loadUserData();
    check('a read whose connection fails once is tried again', gets === 2 && p.run('userDataLoaded') === true, `${gets} GETs`);
  }

  const code = appSrc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
  const bare = code.match(/\bfetch\s*\(/g) ?? [];
  check('app.js makes no request but through the shared helper',
    bare.length === 0 && (code.match(/\bfetchJson\(/g) ?? []).length === 4, `${bare.length} bare fetch calls`);
  const page_ = indexSrc.replace(/<!--[\s\S]*?-->/g, '');
  const at = ['/shared/js/fetch-json.js', '/shared/js/api.js', 'app.js'].map((src) => page_.indexOf(`<script src="${src}">`));
  check('index.html loads fetch-json.js, then api.js, then app.js',
    at[0] !== -1 && at[0] < at[1] && at[1] < at[2], at.join(', '));
}

section('Saving a preset');

{
  // ff_presets is keyed on (email, entry_id) and a PUT sends every preset, so
  // two with one id fail that save and each one after it.
  const kept = {
    id: 'h1', timestamp: '2026-08-01T12:00:00.000Z',
    filament: { brand: 'Polymaker', name: 'Stored', material: 'PLA' },
    printer: 'Bambu Lab X1C', nozzle: '0.4', intent: 'quality', settings: {}, rawJSON: '{}',
  };
  const old = { ...kept, id: 'p1', presetName: 'Old', savedAt: '2026-08-02T12:00:00.000Z' };
  const library = { config: null, history: [kept], presets: [old], customFilaments: [] };
  // A page showing the stored history entry. `labels` is every text its save
  // button is given.
  const opened = async (server) => {
    const p = appPage({ answer: (method) => (method === 'GET'
      ? { status: server.get ?? 200, body: structuredClone(library) }
      : { status: server.put, body: server.put === 200 ? { ok: true } : { error: 'DB error' } }) });
    await p.page.loadUserData();
    const labels = [];
    Object.defineProperty(p.page.document.getElementById('btnSavePreset'), 'textContent',
      { set: (text) => { labels.push(text); }, get: () => labels.at(-1) ?? '' });
    p.page.showing = structuredClone(kept);
    p.page.document.getElementById('printerModel').value = 'bambu-x1c'; // loading a preset reads its specs
    p.run('lastGeneratedResult = showing');
    return { ...p, labels, ids: () => JSON.parse(p.run('JSON.stringify(presets.map((e) => e.id))')) };
  };
  const SAVED = '✅ Saved!';

  {
    const p = await opened({ put: 200 });
    await p.page.savePreset();
    await p.page.savePreset();
    const sent = p.puts().at(-1)?.body.presets?.map((e) => e.id) ?? [];
    check('one result saved twice is two presets with ids of their own, neither the history entry\'s',
      sent.length === 3 && new Set([...sent, kept.id]).size === 4, sent.join(', '));
    check('and the button says so each time', same(p.labels, [SAVED, SAVED]), p.labels.join(', '));

    p.page.loadPreset(0);
    await p.page.savePreset();
    const again = p.puts().at(-1)?.body.presets?.map((e) => e.id) ?? [];
    check('a preset loaded and saved again gets a new id too',
      again.length === 4 && new Set(again).size === 4, again.join(', '));
  }

  for (const [label, server, puts] of [
    ['the server refuses', { put: 500 }, 1],
    ['is not sent because the load failed', { get: 500, put: 200 }, 0],
  ]) {
    const p = await opened(server);
    const before = p.ids();
    await p.page.savePreset();
    check(`a preset save that ${label} never reads "Saved!", and the button says it was not`,
      p.puts().length === puts && p.labels.length > 0 && !p.labels.includes(SAVED)
      && /not saved/i.test(p.labels.at(-1)), `${p.puts().length} PUTs, labels: ${p.labels.join(', ')}`);
    check('and the preset is taken back out, the others left',
      same(p.ids(), before), p.ids().join(', '));
  }

  {
    const server = { put: 500 };
    const p = await opened(server);
    const saving = p.page.savePreset();
    const during = p.elements.btnSavePreset.disabled;
    await saving;
    check('the button is off while a save is out, and back on after it',
      during === true && p.elements.btnSavePreset.disabled === false);
    server.put = 200;
    await p.page.savePreset();
    check('after a refused save the next one sends only itself and what was stored',
      p.puts().at(-1)?.body.presets?.length === 2 && p.labels.at(-1) === SAVED,
      JSON.stringify(p.puts().at(-1)?.body));
  }
}

section('Values written into the page');

{
  // Every template literal in a stretch of source, those inside another's
  // `${...}` included, as { at, text, holes }. Strings and comments are
  // skipped; a regex literal is not known, so one holding a quote would throw
  // the count off, which the second check below would show.
  const templatesIn = (src) => {
    const found = [];
    const template = (start) => {
      const t = { at: start, text: '', holes: [] };
      found.push(t);
      let i = start + 1;
      while (i < src.length && src[i] !== '`') {
        if (src[i] === '\\') { t.text += src.slice(i, i + 2); i += 2; }
        else if (src.startsWith('${', i)) {
          const end = code(i + 2, true);
          t.holes.push(src.slice(i + 2, end).trim());
          i = end + 1;
        } else t.text += src[i++];
      }
      return i + 1;
    };
    const code = (from, inHole) => {
      let depth = 0, i = from;
      while (i < src.length) {
        const c = src[i];
        if (c === '`') { i = template(i); continue; }
        if (c === "'" || c === '"') {
          for (i++; i < src.length && src[i] !== c; i++) if (src[i] === '\\') i++;
        } else if (src.startsWith('//', i)) {
          while (i < src.length && src[i] !== '\n') i++;
        } else if (src.startsWith('/*', i)) i = src.indexOf('*/', i) + 1;
        else if (c === '{') depth++;
        else if (c === '}' && depth-- === 0 && inHole) return i;
        i++;
      }
      return i;
    };
    code(0, false);
    return found;
  };

  // escHtml( ... ) around the whole of it, not around its first part.
  const escaped = (hole) => {
    if (!hole.startsWith('escHtml(')) return false;
    let depth = 0;
    for (let i = 'escHtml'.length; i < hole.length; i++) {
      if (hole[i] === '(') depth++;
      if (hole[i] === ')' && --depth === 0) return i === hole.length - 1;
    }
    return false;
  };
  // Written out in full: a pattern such as `.toLocaleString(` would let a
  // string through, because a string has that method too.
  const SAFE = {
    'idx': 'a forEach index',
    'customFilaments.length': 'a count',
    '(file.size / 1024).toFixed(0)': 'a number',
    'modelData.width.toFixed(1)': 'a number',
    'modelData.depth.toFixed(1)': 'a number',
    'modelData.height.toFixed(1)': 'a number',
    'modelData.triangles.toLocaleString()': 'a number, counted by the parser',
    "modelData.volumeEst ? modelData.volumeEst.toFixed(1) + ' cm³' : 'N/A'": 'a number or a literal',
    'rows': 'markup from a template this check reads',
    'sec.icon': 'a literal in renderSettings',
    'sec.title': 'a literal in renderSettings',
    "allNotes.map(n => `<li>${escHtml(n)}</li>`).join('')": 'markup from a template this check reads',
  };
  const bare = (src) => templatesIn(src)
    .filter((t) => /<\/?[a-z]/i.test(t.text) || /innerHTML\s*\+?=\s*$/.test(src.slice(0, t.at)))
    .flatMap((t) => t.holes)
    .filter((h) => !escaped(h) && !Object.hasOwn(SAFE, h));

  const unescaped = bare(appSrc);
  check('every value in a template that becomes markup is escaped, or on the list with its reason',
    unescaped.length === 0, `${unescaped.length} bare: ${unescaped.join(' | ')}`);
  const all = templatesIn(appSrc);
  const assigned = [...appSrc.matchAll(/innerHTML\s*\+?=\s*(?=`)/g)].map((m) => m.index + m[0].length);
  check('and the reader found every template given to an innerHTML',
    assigned.length > 0 && assigned.every((at) => all.some((t) => t.at === at)), `${assigned.length} assigned`);
  const holes = new Set(all.flatMap((t) => t.holes));
  const unused = Object.keys(SAFE).filter((k) => !holes.has(k));
  check('and the list holds nothing app.js no longer writes', unused.length === 0, unused.join(' | '));
  // Anything but one literal on the right would pass the first check unread.
  const unread = (src) => [...src.matchAll(
    /(?:innerHTML|outerHTML)\s*\+?=(?!\s*(?:`|'[^'\n]*';))[^\n]*|insertAdjacentHTML[^\n]*/g)].map((m) => m[0]);
  const other = unread(appSrc);
  check('and markup is only ever written as one literal', other.length === 0, other.join(' | '));
  check('a bare variable, a joined string or insertAdjacentHTML would be named',
    ['x.innerHTML = name;', "x.innerHTML += '<b>' + name;", "x.insertAdjacentHTML('beforeend', name);"]
      .every((src) => unread(src).length === 1));
  check('a value escaped only in part, or nested in another, would be named',
    bare('x.innerHTML = `${escHtml(a) + b}`; y = `<ul>${l.map(n => `<li>${n}</li>`)}</ul>`;').length === 3);
}

{
  // The same, by running each renderer with a tag in every value it shows.
  const TAG = '<img src=x onerror=alert(1)>';
  const entry = {
    id: 'h1', timestamp: '2026-08-01T12:00:00.000Z', presetName: TAG,
    filament: { brand: TAG, name: TAG, material: TAG }, printer: TAG, nozzle: TAG, intent: TAG,
    settings: {}, rawJSON: '{}',
  };
  const custom = { id: 'c1', brand: TAG, name: TAG, material: TAG, min_print_temp: TAG, max_print_temp: TAG };
  const settings = {
    temperature: { nozzle: TAG, bed: TAG, [TAG]: 'x' }, layers: { layer_height: TAG }, infill: { density: TAG },
    bambu_studio_profile: TAG, notes: [TAG], model_specific_notes: [TAG],
  };
  const opened = () => {
    const p = appPage({ answer: () => ({ status: 200, body: {} }) });
    Object.assign(p.page, { entry, custom, settings });
    p.page.document.getElementById('printerModel').value = 'bambu-x1c'; // renderSettings reads its specs
    return p;
  };
  // `count` is how many times the tag is shown; a label is title-cased, hence /i.
  const shows = (label, p, ids, count) => {
    const markup = ids.flatMap((id) => [p.elements[id].innerHTML, ...p.elements[id].children.map((c) => c.innerHTML)]).join('\n');
    const asText = (markup.match(/&lt;img/gi) ?? []).length, asTag = (markup.match(/<img/gi) ?? []).length;
    check(`${label} shows a tag as text`, asTag === 0 && asText === count, `${asTag} as a tag, ${asText} of ${count} as text`);
  };

  const p = opened();
  p.run('presets = [entry]; renderPresets()');
  shows('a preset', p, ['presetsList'], 6);
  p.run('history = [entry]; renderHistory()');
  shows('a history entry', p, ['historyList'], 5);
  p.run('customFilaments = [custom]; renderCustomFilaments()');
  shows('a custom filament', p, ['customFilamentSelectList', 'customFilamentsList'], 8);
  p.run('selectedFilament = custom; renderSettings(settings)');
  shows('a model note', p, ['notesCard'], 2);
  shows('the bar of chips', p, ['specsBar'], 6);
  shows('a settings card, key and value', p, ['settingsGrid'], 5);

  // A binary STL of one triangle, all zeros.
  const stl = new ArrayBuffer(134);
  new DataView(stl).setUint32(80, 1, true);
  await p.page.handleFileUpload({ target: { files: [{ name: `${TAG}.stl`, size: 134, arrayBuffer: async () => stl }] } });
  shows('an uploaded file\'s name', p, ['uploadZone', 'modelInfo'], 2);
}

// ---------- 5. What the app talks to ----------
section('What the app talks to');

check('openfilamentdatabase.org appears nowhere in the app',
  !appSrc.includes('openfilamentdatabase'));
{
  const external = [...new Set([...appSrc.matchAll(/https?:\/\/([^/'"`]+)/g)].map((m) => m[1]))];
  check('no external origin appears in app.js at all',
    external.length === 0, external.join(', '));

  // index.html credits two sites. A link is followed by a person, so an
  // <a href> to either is allowed; the same address anywhere else is a load.
  const credited = ['github.com', 'anthropic.com'];
  const strayUrls = (html) => {
    const rest = html.replace(/<a\s[^>]*>/gi, (tag) =>
      tag.replace(/(\shref=")(https:\/\/[^"]*)(?=")/i, (whole, attr, url) =>
        (URL.canParse(url) && credited.includes(new URL(url).host) ? attr : whole)));
    // With a scheme, or without one: src="//host" loads from outside too.
    return rest.match(/(?:https?:)?\/\/[a-z0-9][^\s"'`<>)]*/gi) ?? [];
  };
  check('index.html was read', indexSrc.length > 0);
  const stray = strayUrls(indexSrc);
  check('index.html names no external origin but its two credit links',
    stray.length === 0, stray.join(', '));
  const missed = [
    '<script src="https://cdn.example.com/x.js"></script>',
    '<script src="//cdn.example.com/x.js"></script>',
    '<a href="https://example.com">x</a>',
    '<a href="https://github.com.example.com">x</a>',
    '<script src="https://github.com/x.js"></script>',
    '<link rel="stylesheet" href="https://anthropic.com/x.css">',
    "<script>fetch('https://github.com/x')</script>",
  ].filter((html) => strayUrls(html).length !== 1);
  check('and a credited site in a src, a <link> or a fetch would be named, as any other site would',
    missed.length === 0, missed.join(' '));
}
{
  // JSZip is vendored, not fetched: the file must exist, the app must load
  // that path, and the version this README claims must be the version the
  // file's own header announces.
  const vendored = join(appDir, 'vendor', 'jszip.min.js');
  check('the vendored JSZip exists and the app loads it',
    existsSync(vendored) && appSrc.includes("'vendor/jszip.min.js'"));
  const header = readFileSync(vendored, 'utf8').slice(0, 300);
  const fileVersion = (header.match(/JSZip v(\d+\.\d+\.\d+)/) || [])[1];
  const readmeVersion = (readme.match(/JSZip v(\d+\.\d+\.\d+)/) || [])[1];
  check('the README and the file agree on the JSZip version',
    fileVersion && fileVersion === readmeVersion,
    `file: ${fileVersion} readme: ${readmeVersion}`);
  check('the vendor directory is exempt from line-ending normalization',
    readFileSync(join(repoRoot, '.gitattributes'), 'utf8')
      .includes('apps/filament-forge/vendor/* -text'));
}
{
  const writes = [...new Set([...appSrc.matchAll(/localStorage\.setItem\(\s*'([^']+)'/g)].map((m) => m[1]))];
  check('localStorage is written only for onboarding',
    writes.length === 1 && writes[0] === 'ff_onboarding_done');
  const reads = [...new Set([...appSrc.matchAll(/localStorage\.getItem\(\s*(?:'([^']+)'|k)/g)].map((m) => m[1]))];
  const legacy = ['ff_config', 'ff_history', 'ff_presets', 'ff_custom_filaments'];
  check('the import path names exactly the four legacy keys',
    legacy.every((k) => appSrc.includes(`'${k}'`)));
  check('and the README lists all five keys it discusses',
    [...legacy, 'ff_onboarding_done'].every((k) => readme.includes('`' + k + '`')));
  check('reads beyond onboarding go through the parse helper',
    reads.filter(Boolean).every((k) => k === 'ff_onboarding_done'));
}
{
  // The recommendation takes the shared browser default rather than naming a
  // model, so the next model change is one line in shared/js/api.js. That
  // constant exists only if api.js loads before app.js.
  const literal = appSrc.match(/'claude-(?:haiku|sonnet|opus)-[0-9a-z-]+'/)?.[0];
  check('app.js names no model of its own', !literal, literal);
  check('app.js sends CLAUDE_DEFAULT_MODEL', /model: CLAUDE_DEFAULT_MODEL\b/.test(appSrc));
  const apiAt = indexSrc.indexOf('<script src="/shared/js/api.js">');
  const appAt = indexSrc.indexOf('<script src="app.js">');
  check('index.html loads shared/js/api.js before app.js',
    apiAt !== -1 && appAt !== -1 && apiAt < appAt, `api.js at ${apiAt}, app.js at ${appAt}`);
}

section('The settings request');

{
  // generateSettings and renderSettings, run as they are against a page made of
  // blank elements. The model's reply is a stand-in, so nothing is spent.
  const from = appSrc.indexOf('// ─── GENERATE SETTINGS ───');
  const to = appSrc.indexOf('// ─── COPY SETTINGS ───');
  check('the generate and render code is where this check looks', from !== -1 && to > from);
  const elements = {};
  const blank = () => ({ style: {}, classList: { add() {}, remove() {} }, appendChild() {}, value: 'p1s' });
  const out = { sent: null, history: null, alerts: [] };
  // A fence inside a value is the answer's own text, and has to survive.
  const reply = JSON.stringify({ temperature: { nozzle: '215°C' }, notes: ['Paste ```json``` as it is'] });
  const page = vm.createContext({
    document: {
      getElementById: (id) => (elements[id] ??= blank()),
      createElement: blank,
      querySelector: blank,
    },
    console: { error() {} },
    alert: (m) => out.alerts.push(m),
    selectedFilament: { brand: 'Polymaker', name: 'PolyLite PLA', material: 'PLA' },
    modelData: null, currentIntent: 'quality', lastGeneratedResult: null,
    PRINTER_SPECS: { p1s: { name: 'Bambu Lab P1S', maxVolFlow: 32, chamber: 'enclosed', bedType: 'PEI' } },
    CLAUDE_DEFAULT_MODEL: DEFAULT_MODEL,
    claudeRequest: async (payload) => {
      out.sent = JSON.parse(JSON.stringify(payload));
      return { content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: reply }], stop_reason: 'end_turn' };
    },
    addToHistory: (...args) => (out.history = { settings: args[4], rawJSON: args[5] }),
  });
  vm.runInContext(readFileSync(join(repoRoot, 'shared', 'js', 'ui.js'), 'utf8'), page); // for escHtml
  vm.runInContext(appSrc.slice(from, to), page);
  await page.generateSettings();

  const format = out.sent?.output_config?.format;
  check('the request states its answer as a JSON schema',
    format?.type === 'json_schema' && format.schema?.type === 'object', JSON.stringify(out.sent?.output_config));

  // The keys renderSettings reads are the ones it is seen to read.
  const read = new Set();
  page.renderSettings(new Proxy({}, { get: (_, key) => { read.add(key); return undefined; } }));
  const missing = [...read].filter((k) => !Object.hasOwn(format?.schema?.properties ?? {}, k));
  check('the schema names every key renderSettings reads',
    read.size > 0 && missing.length === 0, `read ${read.size}, missing: ${missing.join(', ')}`);
  // Four of the values are read by name inside their section as well.
  const inner = [['temperature', 'nozzle'], ['temperature', 'bed'], ['layers', 'layer_height'], ['infill', 'density']]
    .filter(([a, b]) => !format?.schema?.properties?.[a]?.properties?.[b]);
  check('and the four values the bar above the cards shows', inner.length === 0, inner.join(' '));

  // The API's rules: every object closed, and here every key required and every
  // value text, because history and presets hold text.
  const faults = [];
  const walk = (node, path) => {
    if (node?.type === 'object') {
      const keys = Object.keys(node.properties ?? {});
      if (!keys.length) faults.push(`${path} lists no keys`);
      if (node.additionalProperties !== false) faults.push(`${path} is open`);
      if (!same([...keys].sort(), [...(node.required ?? [])].sort())) faults.push(`${path} has optional keys`);
      for (const k of keys) walk(node.properties[k], `${path}.${k}`);
    } else if (node?.type === 'array') walk(node.items, `${path}[]`);
    else if (node?.type !== 'string') faults.push(`${path} is ${node?.type}`);
  };
  walk(format?.schema, 'schema');
  check('every object in it is closed and complete, and every value is text', faults.length === 0, faults.join('; '));

  check('the prompt no longer asks for JSON in words',
    out.sent && !/RESPOND ONLY WITH A JSON OBJECT|backticks/i.test(out.sent.system));
  check('and still carries its rules', !!out.sent?.system.includes('- All values should be specific numbers, not ranges'));
  check('the answer reaches the raw view and the history exactly as it was sent',
    out.alerts.length === 0 && elements.rawResponse?.textContent === reply
    && out.history?.rawJSON === reply && same(out.history.settings, JSON.parse(reply)),
    out.alerts.join('; ') || out.history?.rawJSON);
  const refusal = validateProxyRequest(out.sent);
  check('and the proxy accepts the request', refusal === null, refusal);
}

// ---------- 6. The README's claims ----------
section('The README’s claims');

const schemaTables = [...schema.matchAll(/CREATE TABLE IF NOT EXISTS (ff_[a-z_]+)/g)].map((m) => m[1]);
const readmeTables = [...readme.matchAll(/^\| `(ff_[a-z_]+)` \|/gm)].map((m) => m[1]);
check('the data-model table lists every ff_ table in schema.sql',
  schemaTables.length === 6
  && JSON.stringify([...schemaTables].sort()) === JSON.stringify([...readmeTables].sort()),
  `schema: ${schemaTables.join(',')} readme: ${readmeTables.join(',')}`);

check('the migration the README names exists',
  readme.includes('039-filament-forge.sql')
  && existsSync(join(repoRoot, 'db', 'migrations', 'tools', '039-filament-forge.sql')));

{
  const endpoints = readdirSync(join(repoRoot, 'functions', 'api', 'filament-forge'))
    .filter((f) => f.endsWith('.js'));
  check('the API surface is exactly the two documented files',
    JSON.stringify(endpoints.sort()) === '["catalog.js","data.js"]');
  check('and both are named in the README',
    endpoints.every((f) => readme.includes(f)));
}

{
  const words = { fifty: 50, six: 6, seven: 7 };
  const cap = readme.match(/capped at (\w+) per user/);
  check('the README states the history cap', !!cap);
  check('and it matches the endpoint’s constant',
    cap && words[cap[1]] === MAX_HISTORY,
    cap ? `README says ${cap[1]}, endpoint says ${MAX_HISTORY}` : '');

  const printers = readme.match(/(\w+) Bambu Lab models are hardcoded/);
  const specCount = (appSrc.match(/^  '[a-z0-9-]+': \{ name: 'Bambu Lab /gm) || []).length;
  check('the README states the printer count', !!printers);
  check('and it matches PRINTER_SPECS',
    printers && words[printers[1].toLowerCase()] === specCount,
    printers ? `README says ${printers[1]}, app.js has ${specCount}` : '');
  // The chamber is a description, not a boolean — a flag once mislabelled the
  // P2S as open and could not say the H2C's 65°C at all.
  check('every printer describes its chamber in words, and the prompt sends it',
    (appSrc.match(/chamber: '/g) || []).length === specCount
    && appSrc.includes('Chamber: ${printerSpec.chamber}'));
}

check('the refresh procedure is documented with its real command',
  readme.includes('node scripts/ofd-refresh.mjs --remote')
  && existsSync(join(repoRoot, 'scripts', 'ofd-refresh.mjs'))
  && existsSync(join(repoRoot, 'scripts', 'ofd-refresh-lib.mjs')));
check('the README says how to run this test',
  readme.includes('node apps/filament-forge/test/smoke.mjs'));

// ---------- 7. The two copies of the schema agree ----------
// The migration brings an existing database forward; the schema.sql CREATE is
// what a brand-new one gets. Both, every time — and nothing fails at the
// moment they diverge, so they are compared here.
section('Schema copies agree');

{
  const migration = readFileSync(join(repoRoot, 'db', 'migrations', 'tools', '039-filament-forge.sql'), 'utf8');
  for (const t of schemaTables) {
    const a = tableBody(schema, t);
    const b = tableBody(migration, t);
    check(`${t} has the same columns in schema.sql and the migration`,
      a && b && JSON.stringify(a) === JSON.stringify(b),
      `schema: ${a ? a.join(',') : 'MISSING'} migration: ${b ? b.join(',') : 'MISSING'}`);
  }

  // Two indexes no query needed: nothing searches ff_filaments by brand_id, and
  // the primary key of media_items already starts with user_email.
  const DROPPED = { ff_filaments: 'idx_ff_filaments_brand', media_items: 'idx_media_items_user' };
  const dropFile = join(repoRoot, 'db', 'migrations', 'tools', '106-drop-two-unused-indexes.sql');
  const drop = existsSync(dropFile) ? readFileSync(dropFile, 'utf8') : '';
  check('migration 039 creates the filament brand index, 106 drops it and the schema file has none',
    /CREATE INDEX IF NOT EXISTS idx_ff_filaments_brand\b/.test(migration)
    && /^DROP INDEX IF EXISTS idx_ff_filaments_brand;/m.test(drop)
    && !/CREATE INDEX[^;]*idx_ff_filaments_brand\b/.test(schema));

  // A new database is the schema file alone. One brought forward held both
  // indexes until 106 ran.
  const fresh = fakeD1().sqlite;
  const forward = fakeD1().sqlite;
  forward.exec(`CREATE INDEX IF NOT EXISTS idx_ff_filaments_brand ON ff_filaments (brand_id);
    CREATE INDEX IF NOT EXISTS idx_media_items_user ON media_items (user_email);`);
  const indexes = (db, table) => db.prepare(`PRAGMA index_list('${table}')`).all().map((r) => r.name);
  check('the stand-in for an existing database holds both indexes before 106',
    Object.entries(DROPPED).every(([table, name]) => indexes(forward, table).includes(name)));
  forward.exec(drop);
  for (const [built, db] of [['a new database', fresh], ['a database after 106', forward]]) {
    for (const [table, name] of Object.entries(DROPPED)) {
      const names = indexes(db, table);
      check(`${built}: ${table} has no ${name}`, names.length > 0 && !names.includes(name), names.join(', '));
    }
    const plan = db.prepare('EXPLAIN QUERY PLAN SELECT * FROM media_items WHERE user_email = ? ORDER BY added_at, rowid')
      .all().map((r) => r.detail).join(' | ');
    check(`${built}: a library is searched by its owner, not scanned`,
      /\bSEARCH\b/.test(plan) && !/\bSCAN\b/.test(plan), plan);
  }
}

process.exit(summary() === 0 ? 0 : 1);
