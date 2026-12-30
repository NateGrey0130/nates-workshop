// The single place that talks to the Anthropic API, with the request guardrails.
//
// functions/api/claude.js exposes this over HTTP for browser code, and
// server-side callers import it directly: `git grep -l claude-client -- functions`
// lists them all, and this file.
// Server-side code must NOT reach the HTTP route by fetching the site's own
// URL — in production Cloudflare Access fronts the whole site, so a Function
// calling its own /api/claude gets redirected to the Access login page and
// receives HTML instead of JSON.

import { isAdminEmail } from './access.js';

// Every caller in functions/ and apps/ sends DEFAULT_MODEL, so none of them
// needs the older ids here. `scripts/extract-class.mjs --model` accepts any id
// on this list.
export const ALLOWED_MODELS = [
  'claude-haiku-4-5-20251001',
  'claude-sonnet-5',
  'claude-opus-5',
  'claude-haiku-5-5',
  'claude-sonnet-5-5',
  'claude-opus-5-5',
  'claude-sonnet-5-6',
];

// The model a caller uses when it has no reason to pick another. Browser code
// cannot import this module, so shared/js/api.js carries the same value as
// CLAUDE_DEFAULT_MODEL, and smoke fails when the two disagree.
export const DEFAULT_MODEL = 'claude-sonnet-5-6';

const MAX_TOKENS_CEILING = 16000;
const MAX_DOC_CHARS = 20000000; // ~15MB of base64

function checkBlocks(blocks) {
  if (blocks.length === 0 || blocks.length > 20) return 'content array must have 1-20 blocks';
  for (const b of blocks) {
    if (!b || typeof b !== 'object') return 'Each content block must be an object';
    if (b.type === 'text') {
      if (typeof b.text !== 'string' || !b.text || b.text.length > 100000) {
        return 'Text block needs a non-empty string under 100k chars';
      }
    } else if (b.type === 'document') {
      const src = b.source;
      if (!src || src.type !== 'base64') return 'Document block needs a base64 source';
      if (src.media_type !== 'application/pdf') return 'Only application/pdf documents are supported';
      if (typeof src.data !== 'string' || !src.data || src.data.length > MAX_DOC_CHARS) {
        return 'Document data must be base64 under ~15MB';
      }
    } else {
      return `Unsupported content block type: ${b.type}`;
    }
  }
  return null;
}

// Returns an error string, or null when the request is acceptable.
// Message content is either a plain string or an array of content blocks
// (what document/PDF attachments require).
export function validateClaudeRequest(body) {
  if (!body || typeof body !== 'object') return 'Body must be a JSON object';
  if (!ALLOWED_MODELS.includes(body.model)) return 'Model not allowed';
  if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 50) {
    return 'messages must be a non-empty array (max 50)';
  }
  for (const m of body.messages) {
    if (!m || typeof m !== 'object') return 'Each message must be an object';
    if (m.role !== 'user' && m.role !== 'assistant') return 'Message role must be user or assistant';
    if (typeof m.content === 'string') {
      if (!m.content || m.content.length > 100000) {
        return 'Message content must be a non-empty string under 100k chars';
      }
    } else if (Array.isArray(m.content)) {
      const err = checkBlocks(m.content);
      if (err) return err;
    } else {
      return 'Message content must be a string or an array of content blocks';
    }
  }
  if (body.system !== undefined && (typeof body.system !== 'string' || body.system.length > 50000)) {
    return 'system must be a string under 50k chars';
  }
  return null;
}

// What browser code may send through the HTTP route, and nothing else. The
// route forwards a payload built from these keys only, so a field nobody
// checked (`tools`, `thinking`, `metadata`, ...) never reaches Anthropic on the
// shared key. Server callers do not pass through here: they build their own
// request and may send `thinking` deliberately.
const PROXY_FIELDS = ['model', 'max_tokens', 'system', 'messages', 'output_config', 'stream'];
const OUTPUT_EFFORTS = ['low', 'medium', 'high'];

const isPlainObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

function checkOutputConfig(oc) {
  if (!isPlainObject(oc)) return 'output_config must be an object';
  for (const k of Object.keys(oc)) {
    if (k !== 'effort' && k !== 'format') return `output_config.${k} is not allowed`;
  }
  if (oc.effort !== undefined && !OUTPUT_EFFORTS.includes(oc.effort)) {
    return 'output_config.effort must be low, medium or high';
  }
  if (oc.format !== undefined) {
    const f = oc.format;
    if (!isPlainObject(f) || f.type !== 'json_schema' || !isPlainObject(f.schema)
      || Object.keys(f).some((k) => k !== 'type' && k !== 'schema')) {
      return 'output_config.format must be { type: "json_schema", schema: <object> }';
    }
  }
  return null;
}

// validateClaudeRequest plus the browser route's own limits: every top-level
// key must be one of PROXY_FIELDS, output_config must have the one shape the
// city creator sends, the model must be DEFAULT_MODEL and the messages text
// (Nate, 2026-12-28: the route is open to every signed-in friend, so it takes
// what its callers send). The other models and PDF blocks are for server
// callers. Returns an error string naming the field, or null.
export function validateProxyRequest(body) {
  if (!isPlainObject(body)) return 'Body must be a JSON object';
  const extra = Object.keys(body).filter((k) => !PROXY_FIELDS.includes(k));
  if (extra.length) return `Field not allowed: ${extra.join(', ')}`;
  if (body.max_tokens !== undefined && (!Number.isInteger(body.max_tokens) || body.max_tokens < 1)) {
    return 'max_tokens must be a positive integer';
  }
  if (body.stream !== undefined && typeof body.stream !== 'boolean') return 'stream must be true or false';
  if (body.output_config !== undefined) {
    const err = checkOutputConfig(body.output_config);
    if (err) return err;
  }
  if (body.model !== DEFAULT_MODEL) return `model must be ${DEFAULT_MODEL}`;
  const invalid = validateClaudeRequest(body);
  if (invalid) return invalid;
  if (body.messages.some((m) => Array.isArray(m.content) && m.content.some((b) => b.type !== 'text'))) {
    return 'messages may hold text only';
  }
  return null;
}

// The payload the HTTP route forwards: the allowed fields that are present.
export function proxyPayload(body) {
  const out = {};
  for (const k of PROXY_FIELDS) if (body[k] !== undefined) out[k] = body[k];
  return out;
}

// The `stop_reason` values that mean a 200 is not a finished answer, each with
// a sentence a person can read. From the API's own list (read 2026-12-28):
// https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons
// `end_turn` and `stop_sequence` are the finished ones. `pause_turn` and
// `tool_use` ask the caller to carry on, and no caller here sends tools or
// would; one that starts to must take them out. A value the list does not have
// is not a failure, so a new benign one cannot take every model feature down.
// shared/js/api.js carries the same sentences for the browser, which cannot
// import this module; smoke fails when the two disagree.
const STOP_FAILURES = {
  max_tokens: 'Claude\'s reply was cut off at its length limit before it finished. Try again, or ask for less at once.',
  model_context_window_exceeded: 'Claude\'s reply was cut off because the request and the reply together were too long. Try again with less text.',
  server_timeout: 'Claude ran out of time before its reply was finished. Try again.',
  refusal: 'Claude declined to answer this request. Try wording it differently.',
  schema_enforcement_failed: 'Claude\'s reply did not come back in the form that was asked for. Try again.',
  pause_turn: 'Claude paused before its reply was finished. Try again.',
  tool_use: 'Claude asked for a tool instead of answering. Try again.',
};

function stopFailure(text) {
  let kind;
  try { kind = JSON.parse(text)?.stop_reason; } catch { return null; }
  return Object.hasOwn(STOP_FAILURES, kind) ? { kind, message: STOP_FAILURES[kind] } : null;
}

// ONE retry, not a series, and a limit on the whole call (2026-12-28): a person is waiting on a page. A first attempt that was already
// slow is not tried again, nor one Anthropic asks us to hold off for longer
// than a person would sit through.
const CALL_TIMEOUT_MS = 90 * 1000;      // both attempts and the wait between them
const RETRY_AFTER_SLOW_MS = 10 * 1000;  // a first attempt longer than this is final
const MAX_RETRY_WAIT_MS = 5 * 1000;
const DEFAULT_RETRY_WAIT_MS = 1000;     // when the reply names no wait
// A streamed call has no limit on the whole: CALL_TIMEOUT_MS covers only the
// wait for it to begin, and this the silence between two reads. The API's
// `ping` events can be 30 seconds apart (read 2026-12-29):
// https://platform.claude.com/docs/en/build-with-claude/structured-outputs#streaming-structured-outputs
const STREAM_IDLE_MS = 90 * 1000;

/**
 * How long to wait before trying a failed reply again, in ms, or null when it
 * must not be tried again. From the API's own pages (read 2026-12-28):
 * https://platform.claude.com/docs/en/api/errors#retries
 * https://platform.claude.com/docs/en/api/rate-limits#reaching-your-spend-cap
 * `x-should-retry` decides when it is there; otherwise 408, 409, 429 and 500
 * and above may be retried. `retry-after` is a number of seconds. The monthly
 * spend cap is a 429 too, and fails until access resumes.
 */
function retryWait(res, text) {
  if (res.ok) return null;
  const should = res.headers.get('x-should-retry');
  if (should === 'false') return null;
  if (should !== 'true' && ![408, 409, 429].includes(res.status) && res.status < 500) return null;
  try {
    if (JSON.parse(text)?.error?.details?.error_code === 'enforced_spend_limit_reached') return null;
  } catch { /* an error body need not be JSON */ }
  const after = res.headers.get('retry-after');
  if (after === null) return DEFAULT_RETRY_WAIT_MS;
  // A wait we cannot read is one we cannot honour, so it is not guessed at.
  const ms = /^\d+(\.\d+)?$/.test(after.trim()) ? Number(after) * 1000 : Infinity;
  return ms <= MAX_RETRY_WAIT_MS ? ms : null;
}

// A call that got no whole reply, in the shape of an upstream error.
const noReply = (status, type, message) => ({
  status, text: JSON.stringify({ type: 'error', error: { type, message } }), failure: null,
});
const timedOut = () => noReply(504, 'timeout_error', 'Claude took too long to answer. Try again.');
const brokenOff = () => noReply(502, 'api_error', 'The connection to Claude failed before a whole reply arrived. Try again.');

/**
 * Reads `model` and `usage` out of an event stream as its bytes go past, for
 * the usage row. `message_start` carries both; the counts in a `message_delta`
 * are cumulative, so a later one replaces an earlier (read 2026-12-29):
 * https://platform.claude.com/docs/en/build-with-claude/streaming#event-types
 * A line it cannot read is skipped: metering must not break the stream.
 */
function streamMeter() {
  const decoder = new TextDecoder();
  const seen = {};
  let rest = '';
  return {
    seen,
    feed(chunk) {
      const lines = (rest + decoder.decode(chunk, { stream: true })).split('\n');
      rest = lines.pop();
      for (const line of lines) {
        // Only the two events that count are parsed; the text deltas are most
        // of the stream, and CPU time is what a Function is short of.
        if (!line.startsWith('data:') || !line.includes('"message_')) continue;
        try {
          const event = JSON.parse(line.slice(5));
          if (event.type === 'message_start') {
            seen.model = event.message?.model;
            seen.usage = { ...event.message?.usage };
          } else if (event.type === 'message_delta') {
            seen.usage = { ...seen.usage, ...event.usage };
          }
        } catch { /* see above */ }
      }
    },
  };
}

/**
 * Passes a reply that has begun on, byte for byte. Returns { stream, finished }.
 * `finished` resolves once, never rejects, and is what recordUsage takes: the
 * tokens the events gave, with 200, or 502 or 504 when the stream broke off or
 * went quiet. Those two end in an `error` event like Anthropic's own, because
 * the 200 has already been sent. A reader that goes away ends the upstream call.
 */
function passStream(body, abort, idleMs) {
  const reader = body.getReader();
  const meter = streamMeter();
  let over = false;
  let settle;
  const finished = new Promise((resolve) => { settle = resolve; });
  const end = (status) => {
    over = true;
    settle({ status, text: JSON.stringify(meter.seen) });
  };
  const stream = new ReadableStream({
    async pull(controller) {
      const timer = setTimeout(() => abort.abort(), idleMs);
      try {
        const { done, value } = await reader.read();
        if (over) return;
        if (done) {
          end(200);
          controller.close();
          return;
        }
        meter.feed(value);
        controller.enqueue(value);
      } catch {
        if (over) return;
        const failed = abort.signal.aborted ? timedOut() : brokenOff();
        end(failed.status);
        // The blank line first ends an event the break cut in half.
        controller.enqueue(new TextEncoder().encode(`\n\nevent: error\ndata: ${failed.text}\n\n`));
        controller.close();
      } finally {
        clearTimeout(timer);
      }
    },
    cancel() {
      end(200);
      abort.abort();
    },
  });
  return { stream, finished };
}

/**
 * Calls the Anthropic Messages API. Assumes the body already passed
 * validateClaudeRequest(). Returns { status, text, failure }.
 *
 * `status` and `text` are the raw upstream status and body, so the HTTP route
 * can pass them through untouched. `failure` is null, or { kind, message } when
 * the reply was cut off, refused or otherwise not a finished answer: `kind` is
 * the upstream `stop_reason` and `message` a sentence to show a person. Such a
 * reply is a 200, so a caller checks both: `failure` is null on an upstream
 * error, which `status` reports.
 *
 * A failure that may be temporary is tried once more (see retryWait), and what
 * comes back is the last attempt's. A network failure does not throw: a call
 * with no whole reply is a 502, and one the timer ended is a 504, each with an
 * error body like Anthropic's.
 *
 * With `stream: true` in the body, a call that begins returns
 * { status, stream, finished, failure: null } instead, as soon as it begins and
 * with no `text`: see passStream. It is past being retried, and how it ended is
 * for whoever reads the events. One that does not begin is returned as above.
 *
 * `options` is for tests: the limits, the wait and the clock.
 */
export async function callAnthropic(body, env, options = {}) {
  const {
    timeoutMs = CALL_TIMEOUT_MS,
    idleMs = STREAM_IDLE_MS,
    sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); }),
    now = Date.now,
  } = options;
  const payload = { ...body, max_tokens: Math.min(body.max_tokens || 2000, MAX_TOKENS_CEILING) };
  const abort = new AbortController();
  const init = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(payload),
    signal: abort.signal,
  };
  const attempt = async () => {
    let res;
    try {
      res = await fetch('https://api.anthropic.com/v1/messages', init);
      if (payload.stream === true && res.ok) {
        return { result: { status: res.status, failure: null, ...passStream(res.body, abort, idleMs) }, wait: null };
      }
      const text = await res.text();
      return { result: { status: res.status, text, failure: stopFailure(text) }, wait: retryWait(res, text) };
    } catch {
      if (abort.signal.aborted) {
        return { result: timedOut(), wait: null };
      }
      // Tried again only when nothing had arrived: a reply that broke off
      // part-way was already being written, and paid for.
      return {
        result: brokenOff(),
        wait: res ? null : DEFAULT_RETRY_WAIT_MS,
      };
    }
  };

  const timer = setTimeout(() => abort.abort(), timeoutMs);
  try {
    const started = now();
    const first = await attempt();
    if (first.wait === null || now() - started > RETRY_AFTER_SLOW_MS) return first.result;
    await sleep(first.wait);
    return (await attempt()).result;
  } finally {
    clearTimeout(timer);
  }
}

// How many model calls one person may make in any rolling 24 hours (Nate,
// 2026-10-12). Calls, not tokens; every status counts, because a refused or
// failed upstream call was still an attempt someone made. A call callAnthropic
// tried twice is one press: one `claude_usage` row, counted once.
export const CALL_LIMIT = 100;
const CALL_WINDOW_MS = 24 * 60 * 60 * 1000;

// `created_at` is SQLite's datetime('now'): 'YYYY-MM-DD HH:MM:SS', in UTC.
const parseUtc = (s) => Date.parse(String(s).replace(' ', 'T') + 'Z');

/**
 * May this person make a model call now? Returns null when they may, and a
 * ready 429 Response when they may not, carrying `{ error }` (the shape
 * shared/js/api.js reads) with the time the next call frees up, and a
 * Retry-After header in seconds. Every caller asks this before callAnthropic.
 *
 * It counts the person's `claude_usage` rows of the last 24 hours, so it is
 * as exact as that table and no more. A row is written after the upstream
 * answers, which means calls still in flight are not counted: a burst of
 * parallel calls can pass the limit by a few. That is accepted - the limit
 * bounds a person's day, not a single second of it.
 *
 * Not limited: the site admin (isAdminEmail, which is Nate), and a call with
 * no email, which is local dev - Access always supplies one in production, and
 * there is no person to count. Fail-OPEN like the write below: a count that
 * throws, or no `DB` binding, lets the call through rather than taking a model
 * feature down with the meter. A refusal writes no row, or refusals would hold
 * the window shut.
 */
export async function refuseOverCallLimit(env, email) {
  if (!email || isAdminEmail(email, env)) return null;
  let n;
  let freesAt;
  try {
    if (!env?.DB) return null;
    const since = `datetime('now', '-24 hours')`;
    const row = await env.DB.prepare(
      `SELECT count(*) AS n FROM claude_usage WHERE email = ? AND created_at > ${since}`
    ).bind(email).first();
    n = Number(row?.n) || 0;
    if (n < CALL_LIMIT) return null;
    // The row whose ageing out brings the count back under the limit: the
    // oldest one when the count is exactly the limit, a later one when a burst
    // went past it.
    const edge = await env.DB.prepare(
      `SELECT created_at FROM claude_usage WHERE email = ? AND created_at > ${since}
       ORDER BY created_at, id LIMIT 1 OFFSET ?`
    ).bind(email, n - CALL_LIMIT).first();
    freesAt = parseUtc(edge?.created_at) + CALL_WINDOW_MS;
    if (!Number.isFinite(freesAt)) return null;
  } catch {
    return null;   // fail-open: see above
  }
  const seconds = Math.max(1, Math.ceil((freesAt - Date.now()) / 1000));
  const at = new Date(freesAt).toISOString().replace('T', ' ').slice(0, 16);
  const wait = seconds >= 3600
    ? `${Math.floor(seconds / 3600)} h ${Math.floor((seconds % 3600) / 60)} min`
    : `${Math.max(1, Math.ceil(seconds / 60))} min`;
  return new Response(JSON.stringify({
    error: `You have made ${n} Claude calls in the last 24 hours, and the limit is ${CALL_LIMIT}. `
      + `Your next call frees up at ${at} UTC, in about ${wait}.`,
  }), {
    status: 429,
    headers: { 'Content-Type': 'application/json', 'Retry-After': String(seconds) },
  });
}

/**
 * One row in `claude_usage` per model call — who spent the key, on what. The
 * proxy is open to every authenticated friend by design, and until this table
 * nothing recorded a single call (the audit's F3). The table is also what
 * refuseOverCallLimit above counts on the request path, so a row that does not
 * land is a call the limit never sees; query patterns live in SETUP.md.
 *
 * Fail-open on purpose, and it must stay that way: metering that can break
 * the call it measures — a missing table on an unmigrated environment, a D1
 * hiccup — would be a new failure mode for every feature that calls Claude.
 *
 * `upstream` is callAnthropic's { status, text }; usage and model are read
 * from the response body when it parses (an error body has neither, and the
 * row still records the attempt). For a streamed call it is what `finished`
 * resolves to, so the row lands when the stream ends.
 */
export async function recordUsage(env, { email, endpoint, model, upstream }) {
  try {
    if (!env?.DB) return;
    let usage = null;
    let servedModel = model ?? null;
    try {
      const payload = JSON.parse(upstream?.text ?? '');
      usage = payload?.usage ?? null;
      servedModel = payload?.model ?? servedModel;
    } catch { /* an upstream error body is still a recorded attempt */ }
    // With a cache breakpoint, `usage.input_tokens` counts only the UNCACHED
    // part; the cached span arrives as a write or a read beside it. The row's
    // `input_tokens` is the total the call processed, as the extractor has
    // recorded it since INGESTION-AUDIT F23, and the split is kept because the
    // two bill differently (F35, migration 077). No caller sends a breakpoint
    // today, so both come back absent and are stored NULL.
    const count = (v) => (Number.isFinite(v) ? v : null);
    const cacheWrite = count(usage?.cache_creation_input_tokens);
    const cacheRead = count(usage?.cache_read_input_tokens);
    const fresh = count(usage?.input_tokens);
    await env.DB.prepare(
      `INSERT INTO claude_usage (email, endpoint, model, input_tokens, output_tokens, status,
                                 cache_write_tokens, cache_read_tokens)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(email ?? null, endpoint, servedModel,
      fresh === null ? null : fresh + (cacheWrite ?? 0) + (cacheRead ?? 0),
      count(usage?.output_tokens),
      upstream?.status ?? null, cacheWrite, cacheRead).run();
  } catch { /* see above — never the caller's problem */ }
}
