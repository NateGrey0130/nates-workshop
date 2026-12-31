// Shared by FilamentForge's two endpoints: the identity read and the JSON
// response shape. Identity comes from the site-wide Access helper,
// dev@localhost fallback included, and the response from the shared json(),
// which sends no Cache-Control unless a caller passes one.

export { getUserEmail } from '../../_lib/access.js';
export { json } from '../../_lib/http.js';
