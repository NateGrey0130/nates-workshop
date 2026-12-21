// GET /api/character-creator/items — shared item catalog (optionally ?system=)

import { getUserEmail, unauthorized } from './_lib/auth.js';
import { jsonWithEtag } from './_lib/etag.js';
import { systemsSeenBy } from '../../../apps/character-creator/js/class-keys.js';

export async function onRequestGet({ request, env }) {
  if (!getUserEmail(request)) return unauthorized();
  const system = new URL(request.url).searchParams.get('system');
  // Only the fields the pickers actually render — the catalog grows by a stub
  // per referenced item on every class import, and `stats` is a JSON blob.
  // source_book is in the projection so the pickers can filter on it — typing
  // "rifts main" should narrow the list the same way a name does.
  // `metal` (migration 096) because the wizard's Equipment step holds metal
  // gear back from a Splicers character (gearOffered in js/class-keys.js), and
  // it loads this list once at boot, before the class is known.
  const cols = 'id, slug, name, system, category, weight_lbs, cost, source_book, metal';
  // A NULL system means "not stated", which is unrestricted — the same reading
  // `skills.systems` already gets. The gear importer does not ask which system a
  // book is for, so every one of the 34 items from the first real import landed
  // NULL and was invisible here, while the wizard (which passes no system at
  // all) showed them. Same catalog, two different answers.
  //
  // A game may also see another game's gear (ALSO_SEES in js/class-keys.js):
  // Dead Reign, Beyond the Supernatural and Ninjas & Superspies reuse Heroes
  // Unlimited's and Nightbane's equipment by name, and no row is retagged.
  const seen = system ? systemsSeenBy(system) : [];
  const stmt = system
    ? env.DB.prepare(`SELECT ${cols} FROM gear WHERE system IS NULL OR system IN (${seen.map(() => '?').join(', ')}) OR system = 'both' ORDER BY name`).bind(...seen)
    : env.DB.prepare(`SELECT ${cols} FROM gear ORDER BY name`);
  const { results } = await stmt.all();

  // Retired slugs, so the wizard can still resolve a class whose
  // equipment_starting cites gear that has since been merged or renamed.
  // Unfiltered by system on purpose: the redirect says where a slug went, and
  // whether the target is in this system's list is the caller's business.
  const { results: redirects } = await env.DB.prepare(
    `SELECT r.from_key, g.slug AS to_slug
     FROM catalog_redirects r JOIN gear g ON g.id = r.to_id
     WHERE r.catalog = 'gear'`
  ).all();

  // Revalidated by content hash, as catalogs.js does and for its reason: the
  // wizard and every sheet load ask for this, and it changes only when a data
  // script runs.
  const body = JSON.stringify({
    items: results,
    redirects: Object.fromEntries(redirects.map((r) => [String(r.from_key).toLowerCase(), r.to_slug])),
  });
  return jsonWithEtag(request, body, 'items');
}
