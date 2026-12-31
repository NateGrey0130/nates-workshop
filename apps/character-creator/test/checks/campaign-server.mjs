// The campaign's server side: note search, what a snippet may contain, who
// counts as a member, mentions, the NPC sweep and where portraits are kept.
//
// One subject, lifted out of smoke.mjs on 2026-10-10. `toMatchQuery` and
// `parseMentions` are used here and nowhere else in the suite.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { toMatchQuery } from '../../../../functions/api/character-creator/campaigns/[id]/search.js';
import { parseMentions } from '../../../../functions/api/character-creator/_lib/mentions.js';
import { appDir, repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Note search', 'Search snippets are not markup', 'Campaign membership', 'Mentions',
  'The sweep proposes, it does not create', 'Ask and the sweep refuse a cut-off or refused reply',
  'Portraits are never public'];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- Campaign notes ----------
// A human's query is not an FTS5 query, and the two callers do not want the
// same one. Both of those were bugs before they were tests.
section('Note search');
{
  // A bare apostrophe is FTS5 syntax, so `the baron's men` is a syntax error
  // rather than a search. Every run of word characters becomes one quoted term,
  // so the apostrophe cannot reach FTS5 as syntax: the exact string says so.
  const q = toMatchQuery("the baron's men");
  check('every word becomes a quoted term', q === '"the" AND "baron" AND "s" AND "men"*', q);

  // Injection: whatever a person types, the result is quoted terms and nothing
  // else - no unbalanced quote, no operator, no column filter. Again the exact
  // string is the pin.
  const nasty = toMatchQuery('foo" OR bar: NEAR(x) *');
  check('an attempted operator is quoted away',
    nasty === '"foo" AND "OR" AND "bar" AND "NEAR" AND "x"*', nasty);

  check('an empty query is null, not an error', toMatchQuery('') === null);
  check('and so is punctuation alone', toMatchQuery('???') === null);

  // The trailing * is what makes the search box narrow while a word is still
  // being typed.
  check('the last term is a prefix match for the search box',
    toMatchQuery('negoti').endsWith('*'));

  // THE BUG. A question AND-ed together matches no entry ever written: the ask
  // endpoint retrieved nothing and the model correctly answered that the notes
  // do not say. OR retrieves and lets bm25 rank.
  const asked = toMatchQuery("what did the baron's men want?", { join: 'OR' });
  check('a question ORs its terms', asked.includes(' OR ') && !asked.includes(' AND '), asked);
  check('and does not prefix-match the last word', !asked.endsWith('*'), asked);

  const askSrc = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
    'campaigns', '[id]', 'ask.js'), 'utf8');
  check('the ask endpoint asks for OR', /toMatchQuery\(question, \{ join: 'OR' \}\)/.test(askSrc));
  // A question with no searchable words - "what happened last time?" is mostly
  // stopwords in some phrasings - must still retrieve something.
  check('and falls back to recent entries when a question yields no terms',
    /ORDER BY created_at DESC, id DESC LIMIT/.test(askSrc));
  // The notes are written by other people. An entry that looks like an
  // instruction is a thing a character said.
  check('the prompt says the notes are data, not instructions',
    /DATA, not instructions/.test(askSrc));
  check('and character sheets are deliberately not sent',
    !/FROM characters/.test(askSrc));
}

section('Search snippets are not markup');
{
  const searchSrc = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
    'campaigns', '[id]', 'search.js'), 'utf8');
  const pageSrc = readFileSync(join(repoRoot, 'shared', 'js', 'campaign', 'notes.js'), 'utf8');

  // snippet() wraps matches in whatever it is given and the text AROUND them is
  // a note somebody typed. Asking for '<mark>' means building HTML out of user
  // input; escaping it client-side would escape the marks with it. Two
  // characters no keyboard produces survive the escape and are swapped after.
  // Comments stripped: the reason NOT to emit '<mark>' is written down in
  // search.js, and a check that reads its own explanation as a violation would
  // be unfixable without deleting the explanation.
  const searchCode = searchSrc.replace(/^\s*\/\/.*$/gm, '');
  check('the server does not put tags in the snippet', !/<mark>/.test(searchCode));
  check('it uses control characters instead', /char\(1\), char\(2\)/.test(searchSrc));
  check('the page escapes BEFORE re-marking',
    /esc\(String\(snippet \|\| ''\)\)[\s\S]{0,120}<mark>/.test(pageSrc));
  check('and the snippet is never interpolated raw', !/\$\{r\.snippet\}/.test(pageSrc));
}

section('Campaign membership');
{
  const authSrc = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
    '_lib', 'auth.js'), 'utf8');

  // No campaign_members table: owning a character in a campaign is what being a
  // player IS, and an invite list would be a second, weaker statement of it.
  check('membership is a query, not a table',
    /FROM characters WHERE campaign_id = \? AND player_email = \?/.test(authSrc));
  const schema = readFileSync(join(appDir, '..', '..', 'db', 'schema.sql'), 'utf8');
  check('and no campaign_members table was added', !/campaign_members/.test(schema));

  // canWrite is membership; isGm is the narrower right. Collapsing the two lets
  // any player edit the campaign's GM notes.
  check('membership and GM are separate answers',
    /canWrite: isMember, isGm/.test(authSrc));
  const campSrc = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
    'campaigns', '[id].js'), 'utf8');
  check('gm_notes stays GM-only after canWrite widened',
    /if \(!access\.isGm\) return forbidden\(\)/.test(campSrc));

  // One chokepoint. If a second place learned the rule, changing it later means
  // finding both.
  const files = ['journal.js', 'campaigns/[id]/search.js', 'campaigns/[id]/ask.js',
                 'campaigns/[id]/items.js', 'campaigns/[id]/currency.js'];
  const apiDir = join(appDir, '..', '..', 'functions', 'api', 'character-creator');
  for (const f of files) {
    const src = readFileSync(join(apiDir, ...f.split('/')), 'utf8');
    check(`${f} asks auth.js rather than querying characters itself`,
      !/FROM characters WHERE campaign_id/.test(src));
  }
}

// ---------- NPC dossiers ----------
// `@Name` is the deterministic path into a dossier, so what it does and does
// not match is the whole contract. The sweep is the safety net beside it.
section('Mentions');
{
  check('a plain mention is one name', JSON.stringify(parseMentions('@Kevik met us')) === '["Kevik"]');

  // Two words, because "@Lord Coake" is one person and stopping at the space
  // would link to a Lord nobody has met. Not three - at that point the pattern
  // starts swallowing sentences.
  check('two capitalised words are one person',
    JSON.stringify(parseMentions('@Lord Coake was there')) === '["Lord Coake"]');
  check('but a following capital is not dragged in',
    JSON.stringify(parseMentions('@Lord Coake And Then We Left')) === '["Lord Coake"]');
  // That a lowercase word after a name is not part of it is the first check
  // above: `met` is not in the name.

  // Trailing punctuation is how people actually type.
  check('trailing punctuation is trimmed',
    JSON.stringify(parseMentions('@Kevik, @Aldric. @Brannoc!')) === '["Kevik","Aldric","Brannoc"]');

  // Deduped case-insensitively, keeping the first spelling: one @ four times is
  // one person, and one dossier.
  const dupes = parseMentions('@Kevik and @kevik and @KEVIK');
  check('repeats are one person', dupes.length === 1 && dupes[0] === 'Kevik', JSON.stringify(dupes));

  // The things that are NOT people. A description is not a name, and an email
  // address in a note is not somebody to open a dossier for.
  check('an uncapitalised word is not a name', parseMentions('@guard said nothing').length === 0);
  check('a bare @ is nothing', parseMentions('email me @ the usual place').length === 0);
  check('an empty body is no names', parseMentions('').length === 0 && parseMentions(null).length === 0);

  check('an absurdly long name is refused',
    parseMentions('@' + 'A'.repeat(200)).length === 0);

  // Apostrophes and hyphens belong INSIDE names.
  check('a hyphenated name survives',
    JSON.stringify(parseMentions('@Jean-Luc waited')) === '["Jean-Luc"]');
  check("and an apostrophe does too",
    JSON.stringify(parseMentions("@O'Dell waited")) === '["O\'Dell"]');

  // But a possessive does not. The apostrophe the class allows for O'Brien also
  // let "@Kevik's men" parse as "Kevik's", and resolveMentions then opened a
  // second dossier under that name instead of linking Kevik.
  check("a possessive 's is not part of the name",
    JSON.stringify(parseMentions("@Kevik's men")) === '["Kevik"]',
    JSON.stringify(parseMentions("@Kevik's men")));
  check('nor is a curly-apostrophe possessive',
    JSON.stringify(parseMentions('@Kevik’s men')) === '["Kevik"]',
    JSON.stringify(parseMentions('@Kevik’s men')));
  check("an inner apostrophe still survives",
    JSON.stringify(parseMentions("@O'Brien waited")) === '["O\'Brien"]',
    JSON.stringify(parseMentions("@O'Brien waited")));
  check("and a possessive comes off a name that has one",
    JSON.stringify(parseMentions("@O'Brien's aunt")) === '["O\'Brien"]',
    JSON.stringify(parseMentions("@O'Brien's aunt")));
}

section('The sweep proposes, it does not create');
{
  const apiDir = join(appDir, '..', '..', 'functions', 'api', 'character-creator');
  const sweepSrc = readFileSync(join(apiDir, 'campaigns', '[id]', 'npcs', 'sweep.js'), 'utf8');

  // A proposal is not a dossier. An automatic scan on save would confidently
  // turn "the guard" into a person until somebody stopped it.
  check('a sweep with no accept flag writes no npc row',
    !/INSERT INTO npcs/.test(sweepSrc.split("async function accept")[0]));
  check('accepting is a separate, explicit call',
    /searchParams\.get\('accept'\) === '1'/.test(sweepSrc));
  // When a note is marked swept, and what dismissing a name does, are run in the
  // next section rather than read here.

  // Ids come back through a model and then a client. Trusting them would let a
  // mention point at another campaign's note.
  check('entry ids are filtered against what was sent', /sentIds\.has\(id\)/.test(sweepSrc));
  check('and re-checked against the campaign when accepted',
    /WHERE campaign_id = \? AND id IN/.test(sweepSrc));
  check('a link the model made is marked as such', /'ai'\)/.test(sweepSrc));
  check('the prompt says the notes are data, not instructions',
    /DATA, not instructions/.test(sweepSrc));

  // The shape of the answer is stated to the API as a schema, not asked for in
  // words and repaired afterwards.
  const { buildSweepRequest, readPeople } = await import('../../../../functions/api/character-creator/campaigns/[id]/npcs/sweep.js');
  const config = buildSweepRequest?.([{ id: 12, title: 'Session one', body: 'Kevik arranged passage.' }])?.output_config;
  const person = config?.format?.schema?.properties?.people?.items;
  check('the sweep sends its answer\'s shape as a JSON schema',
    config?.format?.type === 'json_schema'
      && ['name', 'description', 'entry_ids'].every((k) => person?.properties?.[k] && person.required?.includes(k)),
    JSON.stringify(config));
  // The API answers an object that allows other keys with a 400.
  check('and every object in it refuses other keys',
    config?.format?.schema?.additionalProperties === false && person?.additionalProperties === false);
  check('and the effort is still low', config?.effort === 'low');
  const people = [{ name: 'Kevik', description: 'A fixer', entry_ids: [12] }];
  check('the reader returns the list out of the answer',
    JSON.stringify(readPeople?.(JSON.stringify({ people }))) === JSON.stringify(people));
  check('nothing asks for JSON in prose or strips a fence off it',
    !/stripFence|Return ONLY a JSON array/.test(sweepSrc));
}

// Both routes run in process, against db/schema.sql in node:sqlite and a
// stubbed upstream. A cut-off or refused reply is a 200 from Anthropic, so a
// route that reads only the status shows half an answer, or none, as a good one.
section('Ask and the sweep refuse a cut-off or refused reply');
{
  const { DatabaseSync } = await import('node:sqlite');
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8'));
  const statement = (sql, args) => ({
    first: async () => sqlite.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
    run: async () => sqlite.prepare(sql).run(...args),
  });
  const env = { ANTHROPIC_API_KEY: 'test-key', DB: {
    prepare: (sql) => ({ bind: (...args) => statement(sql, args), ...statement(sql, []) }),
    batch: (list) => Promise.all(list.map((s) => s.all())),
  } };
  sqlite.exec(`INSERT INTO campaigns (id, name, system, gm_email) VALUES (1, 'Kingsdale', 'rifts', 'gm@x.org');
    INSERT INTO journal_entries (id, campaign_id, author_email, title, body)
      VALUES (12, 1, 'gm@x.org', 'Session one', 'Kevik arranged passage.');`);
  const count = (table) => sqlite.prepare(`SELECT count(*) AS n FROM ${table}`).get().n;

  const realFetch = globalThis.fetch;
  // How many notes were marked swept when the model was called; null when it was not.
  let sweptAtCall = null;
  const post = async (mod, reply, body, query = '') => {
    sweptAtCall = null;
    globalThis.fetch = async () => { sweptAtCall = count('npc_sweeps'); return reply(); };
    const res = await mod.onRequestPost({ env, params: { id: '1' }, request: new Request('https://example.com/x' + query, {
      method: 'POST', body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', 'Cf-Access-Authenticated-User-Email': 'gm@x.org' },
    }) });
    return { status: res.status, body: await res.json() };
  };
  const press = (mod, stop, text) => post(mod, () => Response.json({ model: 'claude-sonnet-5-5', stop_reason: stop,
    content: text ? [{ type: 'text', text }] : [], usage: { input_tokens: 10, output_tokens: 5 } }),
  { question: 'Who is Kevik?' });
  try {
    const campaigns = '../../../../functions/api/character-creator/campaigns/[id]/';
    const ask = await import(campaigns + 'ask.js');
    const sweep = await import(campaigns + 'npcs/sweep.js');
    const list = '{"people":[{"name":"Kevik","description":"A fixer","entry_ids":[12]}]}';

    // Marked swept only AFTER a good answer: a note marked by a call that failed
    // is one nobody will ever look at again. `x-should-retry` skips the wait
    // before callAnthropic's second try.
    const down = await post(sweep, () => Response.json({ type: 'error', error: { type: 'api_error', message: 'Down' } },
      { status: 500, headers: { 'x-should-retry': 'false' } }), {});
    check('no note is marked swept when the model is called', sweptAtCall === 0, String(sweptAtCall));
    check('nor after the call fails', down.status === 502 && count('npc_sweeps') === 0,
      `${count('npc_sweeps')} marked, ${JSON.stringify(down)}`);

    for (const [name, mod, half] of [['Ask', ask, 'Kevik arranged'], ['the sweep', sweep, list.slice(0, 30)]]) {
      for (const [stop, text, says] of [['max_tokens', half, /cut off at its length limit/], ['refusal', '', /declined to answer/]]) {
        const before = count('claude_usage');
        const r = await press(mod, stop, text);
        check(`${name} answers ${stop} with a 502 that says so`,
          r.status === 502 && Object.keys(r.body).join() === 'error' && says.test(r.body.error),
          `${r.status} ${JSON.stringify(r.body)}`);
        check(`and the ${stop} call ${name} made is still metered`, count('claude_usage') === before + 1);
      }
    }
    for (const [what, text] of [['prose', 'I found one person: Kevik.'], ['a fenced list', '```json\n' + list + '\n```']]) {
      const r = await press(sweep, 'end_turn', text);
      check(`a sweep answered with ${what} is a 502 that shows it`,
        r.status === 502 && /usable JSON/.test(r.body.error) && r.body.preview === text, JSON.stringify(r));
    }
    const noList = await press(sweep, 'end_turn', '{}');
    check('and JSON with no list in it is a 502 too',
      noList.status === 502 && /did not return a list/.test(noList.body.error), JSON.stringify(noList));
    check('a failed sweep marks no note as swept', count('npc_sweeps') === 0);
    const asked = await press(ask, 'end_turn', 'Kevik arranged passage [#12].');
    check('a finished answer is still a 200 with its citation',
      asked.status === 200 && asked.body.cited?.[0]?.id === 12, JSON.stringify(asked));
    const swept = await press(sweep, 'end_turn', list);
    check('and a finished sweep still proposes the person and marks the note',
      swept.status === 200 && swept.body.proposals?.[0]?.name === 'Kevik' && count('npc_sweeps') === 1,
      JSON.stringify(swept));
    sqlite.exec(`INSERT INTO journal_entries (id, campaign_id, author_email, title, body)
      VALUES (13, 1, 'gm@x.org', 'Session two', 'It rained.');`);
    const nobody = await press(sweep, 'end_turn', '{"people":[]}');
    check('an empty list is a correct answer, and its note is swept',
      nobody.status === 200 && nobody.body.proposals?.length === 0 && count('npc_sweeps') === 2,
      JSON.stringify(nobody));

    // Dismissed, the name is kept and a later sweep that finds it again does
    // not offer it. Aldric is there so that an empty list cannot pass.
    const dismissed = await post(sweep, () => { throw new Error('dismissing calls no model'); },
      { name: 'Kevik' }, '?dismiss=1');
    const kept = sqlite.prepare('SELECT campaign_id, name, dismissed_by FROM npc_proposals_dismissed').all();
    check('dismissing a name records it for the campaign',
      dismissed.status === 200 && sweptAtCall === null && kept.length === 1 && kept[0].campaign_id === 1
        && kept[0].name === 'Kevik' && kept[0].dismissed_by === 'gm@x.org', JSON.stringify([dismissed, kept]));
    sqlite.exec(`INSERT INTO journal_entries (id, campaign_id, author_email, title, body)
      VALUES (14, 1, 'gm@x.org', 'Session three', 'Kevik brought Aldric.');`);
    const later = await press(sweep, 'end_turn', JSON.stringify({ people: ['Kevik', 'Aldric']
      .map((name) => ({ name, description: null, entry_ids: [14] })) }));
    check('and a later sweep that finds the name does not offer it again',
      later.status === 200 && later.body.proposals?.map((p) => p.name).join() === 'Aldric', JSON.stringify(later));
  } finally {
    globalThis.fetch = realFetch;
  }
}

section('Portraits are never public');
{
  const apiDir = join(appDir, '..', '..', 'functions', 'api', 'character-creator');
  const src = readFileSync(join(apiDir, 'campaigns', '[id]', 'npcs', '[npcId]', 'portrait.js'), 'utf8');

  // The whole site is behind Access. An unauthenticated image endpoint would be
  // the one hole in it, so every read goes through the membership check.
  // requireMember since 2026-10-10; what it refuses is run in
  // server-plumbing.mjs. This read `isMember` in the source, which the guard
  // now holds for it.
  check('the portrait GET checks membership',
    /export async function onRequestGet\(\{ request, env, params \}\) \{\s+const guard = await requireMember\(request, env, params\.id\);\s+if \(guard\.res\) return guard\.res;/.test(src));

  // A missing NPC and an NPC with no portrait are different answers. `!npc?.x`
  // is the tidier-looking form and collapses them, which is why this is pinned
  // rather than left to whoever next reads the file.
  check('a missing NPC is distinguished from a missing portrait',
    /if \(!npc\) return json\(\{ error: 'NPC not found' \}, 404\);/.test(src));
  check('and the two are not collapsed into one check',
    !/!npc\?\.portrait_key/.test(src));

  // One json() and one upload check, in functions/api/_lib/http.js. Comments are
  // stripped so that a file may still describe what it no longer holds.
  {
    const files = readdirSync(apiDir, { recursive: true }).map(String).filter((f) => f.endsWith('.js'));
    const own = [];
    for (const f of files) {
      const code = readFileSync(join(apiDir, f), 'utf8').replace(/^\s*\/\/.*$/gm, '');
      for (const m of code.matchAll(/\bfunction\s+json\s*\(|\bjson\s*=(?!=)/g)) {
        // To the end of that definition: its closing brace, or its last `;`.
        const rest = code.slice(m.index);
        if (/new Response\(/.test(rest.slice(0, rest.search(/\n\}|;\r?\n(?=\S|\r?\n)/) >>> 0))) own.push(`${f}: a json() of its own`);
      }
      if (/\b5\s*\*\s*1024\s*\*\s*1024\b/.test(code)) own.push(`${f}: a 5 MB cap of its own`);
      if ((code.match(/['"]image\/(jpeg|png|webp|gif)['"]/g) || []).length > 1) own.push(`${f}: an image type list of its own`);
    }
    check('no creator route holds its own json(), 5 MB cap or image type list',
      files.length > 50 && own.length === 0, `${files.length} files read; ${own.join('; ')}`);
  }

  // Both upload routes run in process, so these hold wherever the check lives.
  {
    const { DatabaseSync } = await import('node:sqlite');
    const sqlite = new DatabaseSync(':memory:');
    sqlite.exec(readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8'));
    sqlite.exec(`INSERT INTO campaigns (id, name, system, gm_email) VALUES (1, 'Kingsdale', 'rifts', 'gm@x.org');
      INSERT INTO npcs (id, campaign_id, name, created_by) VALUES (7, 1, 'Kevik', 'gm@x.org');
      INSERT INTO campaign_entries (id, campaign_id, title, created_by) VALUES (3, 1, 'The keep', 'gm@x.org');`);
    const statement = (sql, args) => ({
      first: async () => sqlite.prepare(sql).get(...args) ?? null,
      all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
      run: async () => sqlite.prepare(sql).run(...args),
    });
    let stored = [];
    const env = {
      DB: { prepare: (sql) => ({ bind: (...args) => statement(sql, args), ...statement(sql, []) }) },
      MEDIA: { put: async (key, bytes) => { stored.push([key, bytes.byteLength]); }, delete: async () => {} },
    };
    const send = async (mod, type, size) => {
      stored = [];
      const res = await mod.onRequestPost({ env, params: { id: '1', npcId: '7', entryId: '3' },
        request: new Request('https://example.com/x', { method: 'POST', body: new Uint8Array(size),
          headers: { 'Content-Type': type, 'Cf-Access-Authenticated-User-Email': 'gm@x.org' } }) });
      return { status: res.status, error: (await res.json()).error, stored };
    };
    const FIVE_MB = 5 * 1024 * 1024;
    const campaigns = '../../../../functions/api/character-creator/campaigns/[id]/';
    const portrait = await import(campaigns + 'npcs/[npcId]/portrait.js');
    const images = await import(campaigns + 'entries/[entryId]/images.js');
    const says = (r, status, error) => r.status === status && r.error === error && r.stored.length === 0;
    const allowed = 'Unsupported image type. Send one of: image/jpeg, image/png, image/webp, image/gif';

    for (const [what, mod, noun, ok] of [['a portrait', portrait, 'Portrait', 200], ['a page picture', images, 'An image', 201]]) {
      const svg = await send(mod, 'image/svg+xml', 10);
      check(`${what}: an allowlist decides the type, not a blocklist`, says(svg, 415, allowed), JSON.stringify(svg));
      const unknown = await send(mod, 'text/html', 10);
      check(`${what}: and an unknown type is refused`, says(unknown, 415, allowed), JSON.stringify(unknown));
      const empty = await send(mod, 'image/png', 0);
      check(`${what}: an empty body is refused`, says(empty, 400, 'Empty upload'), JSON.stringify(empty));
      const over = await send(mod, 'image/png', FIVE_MB + 1);
      check(`${what}: uploads are size-bounded, and the 413 says "${noun}"`,
        says(over, 413, `${noun} must be under 5MB`), JSON.stringify(over));
      const full = await send(mod, 'image/webp; charset=binary', FIVE_MB);
      check(`${what}: one of exactly 5 MB is stored whole, under its type's extension`,
        full.status === ok && full.stored.length === 1 && /\.webp$/.test(full.stored[0][0]) && full.stored[0][1] === FIVE_MB,
        JSON.stringify(full));
    }

    // The count sits between the type and the body: a full page refuses a
    // picture without reading it, and still names a wrong type first.
    const add = sqlite.prepare("INSERT INTO campaign_images (campaign_id, entry_id, r2_key, created_by) VALUES (1, 3, 'k', 'gm@x.org')");
    while (sqlite.prepare('SELECT count(*) AS n FROM campaign_images').get().n < 20) add.run();
    const crowded = await send(images, 'image/png', FIVE_MB + 1);
    check('a full page refuses a picture before its size is looked at',
      says(crowded, 409, 'A page holds at most 20 pictures'), JSON.stringify(crowded));
    const wrong = await send(images, 'text/html', 10);
    check('and answers a wrong type with the 415 first', says(wrong, 415, allowed), JSON.stringify(wrong));
  }

  // Write the row BEFORE deleting the old object: the other order can leave a
  // dossier pointing at nothing, this one can at worst orphan an object.
  const post = src.slice(src.indexOf('onRequestPost'));
  const updateAt = post.indexOf('UPDATE npcs SET portrait_key');
  const deleteAt = post.indexOf('MEDIA.delete');
  check('the row is updated before the old object is deleted',
    updateAt > 0 && deleteAt > updateAt, `update@${updateAt} delete@${deleteAt}`);

  // A stable URL with an immutable cache header needs the query to change, or
  // a replaced portrait is never seen again.
  const pageSrc = readFileSync(join(repoRoot, 'shared', 'js', 'campaign', 'people.js'), 'utf8');
  check('the page busts the cache with the object key', /portrait_key \|\| ''\)/.test(pageSrc));
  check('and encodes it', /encodeURIComponent/.test(pageSrc));
  check('no img src interpolates a raw timestamp', !/portrait\?v=\$\{esc\(n\.updated_at\)\}/.test(pageSrc));

  // The Palladium dossier says who may delete it (`can_delete`, creator or
  // G.M.), and the page stops offering a button the server would refuse.
  // `=== false`, not falsy: the Marvel campaign loads this same file and its
  // dossier endpoint sends no such key, so an absent answer keeps the button.
  // Run rather than read: the foot of the template, built for each answer.
  {
    const at = pageSrc.indexOf('${S.npc.can_delete === false');
    const end = pageSrc.indexOf('</div>`}', at);
    check('the dossier foot asks the dossier whether it may be deleted', at > 0 && end > at);
    const foot = (canDelete) => new Function('S', 'n',
      'return `' + pageSrc.slice(at, end + '</div>`}'.length) + '`;')({ npc: { can_delete: canDelete } }, { id: 7 });
    const offers = (html) => /onclick="mcCampaign\.people\.remove\(7\)"/.test(html);
    check('someone who may not delete it is told who can, and is offered no button',
      !offers(foot(false)) && /Only whoever made this dossier, or the G\.M\./.test(foot(false)));
    check('its maker and the G.M. are offered the button', offers(foot(true)));
    check('and so is a page whose server does not say', offers(foot(undefined)));
    const route = readFileSync(join(apiDir, 'campaigns', '[id]', 'npcs', '[npcId].js'), 'utf8');
    check('which the Palladium route does say', /can_delete: mayDelete\(npc, guard\)/.test(route));
  }

  // The binding is named for the site, not the app that needed it first.
  const wrangler = readFileSync(join(appDir, '..', '..', 'wrangler.jsonc'), 'utf8');
  check('the R2 binding exists', /"binding":\s*"MEDIA"/.test(wrangler));
}

}
