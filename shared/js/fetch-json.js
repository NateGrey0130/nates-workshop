// One JSON request, for any page of any app.
//
// fetchJson(url, opts) takes a whole URL and the options `fetch` takes. It is
// the contract of the character creator's `api`
// (apps/character-creator/js/api.js) without that app's base path:
//   1. A GET with no `signal` of its own is aborted after 30 seconds. A write
//      never is: it may be a question put to Claude, which takes as long as it
//      takes.
//   2. A GET whose fetch rejected is tried once more. A write never is: it may
//      have landed before the connection went.
//   3. A success that is not JSON throws an Error with `notData` true and NO
//      `status`.
//   4. A failure throws an Error with the body's `error` as its message (or
//      `API <status>`), `status`, and the whole body as `detail`.
//   5. Anything else returns the parsed body, or `{}` when it does not parse.
//
// A classic script that sets one global, so a plain page, a module page and a
// node:vm test load the same file. `fetch`, `AbortController` and the timers
// are read from that global when a request is made, not when the file loads.
// Encoding a request body is the caller's.
'use strict';

(function (global) {
  const GET_TIMEOUT_MS = 30000;

  async function fetchJson(url, opts) {
    const o = opts || {};
    const isGet = !o.method || String(o.method).toUpperCase() === 'GET';
    const once = async () => {
      if (!isGet || o.signal || typeof global.AbortController !== 'function') {
        return global.fetch(url, opts);
      }
      const ctl = new global.AbortController();
      const timer = global.setTimeout(() => ctl.abort(), GET_TIMEOUT_MS);
      try { return await global.fetch(url, { ...o, signal: ctl.signal }); }
      finally { global.clearTimeout(timer); }
    };
    let res;
    try { res = await once(); }
    catch (err) {
      if (!isGet) throw err;
      res = await once();
    }
    // A PAGE WHERE DATA WAS EXPECTED. Pages answers an unrouted path with the
    // site's index.html and a 200, and an expired Access session answers with
    // its sign-in page. Parsed as JSON both would become `{}`, a success
    // carrying nothing. It is thrown without a status, the shape of a request
    // that never arrived, so a queue of unsaved changes keeps the change
    // rather than rolling it back. A stub with no headers counts as JSON.
    const type = res.headers && typeof res.headers.get === 'function' ? (res.headers.get('content-type') || '') : 'json';
    if (res.ok && res.status !== 204 && !/json/i.test(type)) {
      const err = new Error('The server sent a page instead of data. You may need to sign in again: reload the page.');
      err.notData = true;
      throw err;
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      // The whole body travels: `violations`, `errors`, `conflicts` and `code`
      // say what the one sentence cannot.
      const err = new Error(data.error || ('API ' + res.status));
      err.status = res.status;
      err.detail = data;
      throw err;
    }
    return data;
  }

  global.fetchJson = fetchJson;
})(globalThis);
