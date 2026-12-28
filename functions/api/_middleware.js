// Defence-in-depth on every /api/* route — the audit's F4.
//
// The identity the whole site runs on is a header Access injects, and the
// guarantee that nobody else can inject it is entirely Access's. This
// middleware adds the second check Cloudflare recommends: verify the
// Cf-Access-Jwt-Assertion token against the team's published signing keys,
// and require its email claim to match the header everything downstream
// reads.
//
// OPT-IN, and pass-through until both variables are set. With no
// ACCESS_TEAM_DOMAIN / ACCESS_AUD configured this returns next() immediately
// with nobody checked, which is what makes it safe to deploy ahead of the
// dashboard configuration, and what keeps local dev (which has no Access and
// no JWT) working.
//
// It also catches what a handler throws, on every path through it: one log
// line naming the route, and a JSON 500, because every page expects JSON from
// /api/ and Pages' own answer to an uncaught exception is not JSON.
//
// Sits at functions/api/ rather than functions/ on purpose: the API is where
// the data is. Static pages carry none, and a site-wide middleware would bill
// a function invocation for every asset request.

import { verifyAccessJwt, fetchAccessKeys, NO_MATCHING_KEY } from './_lib/access-jwt.js';

const refuse = (status, error) => new Response(JSON.stringify({ error }), {
  status, headers: { 'Content-Type': 'application/json' },
});

// One line, a fixed prefix and then JSON, the shape client-error.js writes.
// The query string is left out: it can hold what a person typed.
function logError(request, err) {
  console.error('api-error ' + JSON.stringify({
    method: request.method,
    path: new URL(request.url).pathname,
    message: String(err?.message ?? err).slice(0, 500),
    stack: String(err?.stack ?? '').slice(0, 2048),
  }));
}

export async function onRequest(context) {
  try {
    // The await is load-bearing: without it a rejection leaves this try.
    return await checkAccess(context);
  } catch (err) {
    logError(context.request, err);
    // A fixed sentence. The error's own words go to the log only.
    return refuse(500, 'Something went wrong on the server. The error has been logged.');
  }
}

// No route sits outside the login wall. A route that must be public needs an
// Access BYPASS policy on the dashboard AND an early return here before the
// check below, because a bypass lets the request through WITHOUT minting a
// JWT and every such request would take a hard 403. Adding one opens a hole in
// the site's only wall, so it should cost a deliberate line.
async function checkAccess({ request, env, next }) {
  const domain = (env.ACCESS_TEAM_DOMAIN || '').trim();
  const aud = (env.ACCESS_AUD || '').trim();
  if (!domain || !aud) return next();

  // The arming variables live in wrangler.jsonc, so `wrangler pages dev`
  // reads them too — and local dev has no Access in front of it to mint a
  // token. The same reality auth.js's dev@localhost fallback answers, answered
  // the same way; a production request can never arrive with this hostname,
  // because Cloudflare routes by Host.
  const host = new URL(request.url).hostname;
  if (host === 'localhost' || host === '127.0.0.1') return next();

  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return refuse(403, 'No Access token on the request');

  let keys;
  try {
    keys = await fetchAccessKeys(domain);
  } catch {
    // Configured but unverifiable is a hard stop with a message naming the
    // fix, not a silent fall-back to trusting the header — falling back would
    // make the verification decorative exactly when it matters.
    return refuse(503, 'Access verification is configured but the signing keys could not be '
      + `fetched from ${domain} - check ACCESS_TEAM_DOMAIN`);
  }

  let v = await verifyAccessJwt(token, keys, { aud });
  if (!v.ok && v.reason === NO_MATCHING_KEY) {
    // Access may have published this key after the cache was filled, so look
    // once more before refusing. This cannot throw: the call above left keys
    // in the cache, and a failed refetch returns those.
    keys = await fetchAccessKeys(domain, { force: true });
    v = await verifyAccessJwt(token, keys, { aud });
  }
  if (!v.ok) return refuse(403, 'Access token rejected: ' + v.reason);

  // The token and the header must agree about who this is: the header is what
  // every endpoint reads, so a mismatch means the identity story is broken
  // somewhere and nothing should proceed on it.
  const header = request.headers.get('Cf-Access-Authenticated-User-Email');
  if (header && header.trim().toLowerCase() !== v.email.toLowerCase()) {
    return refuse(403, 'Access token identity does not match the identity header');
  }

  return next();
}
