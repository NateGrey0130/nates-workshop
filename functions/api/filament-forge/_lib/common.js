// Shared by FilamentForge's two endpoints: the identity read and the JSON
// response shape. Identity comes from the site-wide Access helper,
// dev@localhost fallback included.

export { getUserEmail } from '../../_lib/access.js';

export function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
