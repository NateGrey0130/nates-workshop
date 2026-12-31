// This app's API, for every page that loads this file: `api` binds the shared
// fetchJson (/shared/js/fetch-json.js) to the app's base path.
//
// A classic script, like derive.js and picker.js, so the module pages (the
// wizard, the catalog editor) and the plain ones (the sheet, the dashboard) can
// share it. Exposes `api` and `errorDetails`.
//
// There were five copies of this, in three variants. That is a nuisance while
// they agree and a bug when they do not: the wizard and the sheet learned to
// carry a failed response's `violations` through to the reader, and the catalog
// editor and the importer kept throwing that half away — so the same 422 said
// which rule broke on one page and "Request failed (422)" on another.
//
// `jsonReq` is deliberately NOT here. The sheet's takes (method, body) and the
// importer's takes (body) and posts; unifying them would change call sites in
// both for no gain.

(function (global) {
  // The shared helper with this app's base path in front. What it aborts,
  // retries and throws (`status`, `detail`, `notData`) is said and kept in
  // /shared/js/fetch-json.js, which every page loads before this file.
  function api(path, opts) {
    return global.fetchJson('/api/character-creator/' + path, opts);
  }

  // The readable half of a failed request, as a list. Empty when the failure
  // carried no structured detail, so callers can fall back to the message.
  function errorDetails(err) {
    const d = err?.detail || {};
    return [
      ...(d.violations || []).map((v) => v.message || `${v.rule}: ${JSON.stringify(v)}`),
      ...(d.errors || []),
      ...(d.conflicts || []).map((c) => `${c.name}: ${c.reason}`),
    ].filter(Boolean);
  }

  global.api = api;
  global.errorDetails = errorDetails;
})(globalThis);
