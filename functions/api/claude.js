// Cloudflare Pages Function — proxies requests to the Anthropic API for
// browser code. Your API key is stored as a Cloudflare environment secret,
// never exposed to the browser.
//
// The actual call and its guardrails live in _lib/claude-client.js so that
// server-side callers can reuse them without going back out through this HTTP
// route (which Cloudflare Access would intercept).

import { validateProxyRequest, proxyPayload, callAnthropic, recordUsage, refuseOverCallLimit } from './_lib/claude-client.js';
import { getAccessEmail } from './_lib/access.js';

const json = (body, status) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
});

export async function onRequestPost(context) {
  const { request, env } = context;
  const email = getAccessEmail(request);

  // A person over the day's limit gets a 429 saying when the next call frees
  // up, before anything else is looked at. See refuseOverCallLimit.
  const limited = await refuseOverCallLimit(env, email);
  if (limited) return limited;

  if (!env.ANTHROPIC_API_KEY) {
    return json({ error: 'API key not configured on server' }, 500);
  }

  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: 'Invalid JSON body' }, 400);
    }

    // Only the fields the browser apps use, each checked, and only those are
    // forwarded: anything else (tools, thinking, ...) is a 400 naming it.
    const invalid = validateProxyRequest(body);
    if (invalid) return json({ error: invalid }, 400);

    const upstream = await callAnthropic(proxyPayload(body), env);
    // Who spent the key, recorded fail-open — the response below is what the
    // caller gets whether or not the row lands. See recordUsage.
    const record = (reply) => recordUsage(env, {
      email, endpoint: 'proxy', model: body.model, upstream: reply,
    });
    if (upstream.stream) {
      // The tokens are known only when the stream ends, after this returns.
      context.waitUntil(upstream.finished.then(record));
      return new Response(upstream.stream, {
        status: upstream.status,
        headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform' },
      });
    }
    await record(upstream);
    return new Response(upstream.text, { status: upstream.status, headers: { 'Content-Type': 'application/json' } });
  } catch (err) {
    return json({ error: 'Proxy error: ' + err.message }, 500);
  }
}
