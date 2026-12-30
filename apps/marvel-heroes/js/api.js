// The one request the Campaigns and GM pages share: this app's API path and a
// JSON body, over the site's fetch helper (shared/js/fetch-json.js), which owns
// the contract. A call answers the parsed body and throws on a failure, so
// every caller catches it and shows errorOf(err): the server's own refusal
// ("already in an open campaign") rather than a generic one.
//
// The helper is a classic script the page loads first, so it is read off
// globalThis when a call is made.

export const API = '/api/marvel-heroes';

export async function api(path, { method = 'GET', body } = {}) {
  const init = { method, headers: {} };
  if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  return globalThis.fetchJson(`${API}/${path}`, init);
}

// The sentence for a failed call. Without a status either a page came back in
// place of data (notData), which the helper words itself, or nothing answered.
export const errorOf = (err) => err.detail?.error
  || (err.status ? `The server answered ${err.status}`
    : err.notData ? err.message : `Could not reach the server: ${err.message}`);
