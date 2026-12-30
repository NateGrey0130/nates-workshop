// One game's own skill percentages, on the server side.
//
// BOOK-INGEST-AUDIT.md F83. The catalog holds one `base` and one `per_level`
// per skill, which was true enough while every book in it was Palladium's own.
// Heroes Unlimited is a different GAME and prints its own figure for every
// skill: 48 of the 55 names it shares with the catalog disagree.
//
// The substitution itself lives in `js/skill-base.js` and is shared with the
// wizard, deliberately. Two implementations of one rule is the pair that
// drifts, and this one has a precedent: `skills.base_formula` had a client
// resolver and a server path that never called it, so a skill taken at creation
// and the same skill taken at level-up disagreed for weeks (F18). This module
// is only the I/O the wizard does not need.

import { systemBaseMap, applySystemBases } from '../../../../apps/character-creator/js/skill-base.js';
import { psionicCostMap, applyPsionicCosts } from '../../../../apps/character-creator/js/psionic-costs.js';

export { applySystemBases, applyPsionicCosts };

/**
 * The system a character is played in, from its campaign, or null.
 *
 * Null is a real answer and not a failure: a character whose campaign has gone
 * takes the catalog's own numbers, which is what every character did before
 * this table existed. Refusing to resolve a skill because a campaign row is
 * missing would be a worse trade than showing a Palladium percentage.
 */
export async function systemForCharacter(env, characterId) {
  const row = await env.DB.prepare(
    `SELECT campaigns.system AS system
       FROM characters JOIN campaigns ON campaigns.id = characters.campaign_id
      WHERE characters.id = ? AND characters.deleted_at IS NULL`
  ).bind(characterId).first();
  return row?.system ?? null;
}

/**
 * The override lookup for one system, as `applySystemBases` wants it.
 *
 * An empty map for a null system and for a system with no rows, which are the
 * same thing to every caller: `applySystemBases` returns its input untouched.
 * RIFTS HAS NONE, and that is the design rather than a gap - the catalog rows
 * themselves are Rifts', so a Rifts request has nothing to override and takes
 * the empty path. Which other games have rows changes with the books, and a
 * list kept here went stale twice, so ask production:
 *   node scripts/q.mjs --remote "SELECT DISTINCT system FROM skill_system_bases"
 * On 2026-12-30 every game but Rifts had some.
 */
export async function loadSystemBases(env, system) {
  if (!system) return new Map();
  const { results } = await env.DB.prepare(
    'SELECT skill_name, base, per_level, level_bonuses, source_book FROM skill_system_bases WHERE system = ?'
  ).bind(system).all();
  return systemBaseMap(results);
}

/**
 * One system's own psionic costs, as `applyPsionicCosts` wants them
 * (BOOK-INGEST-AUDIT.md F102). An empty map for a null system, for the reason
 * `loadSystemBases` gives: the catalog's own price is what every character
 * paid before this table existed.
 */
export async function loadPsionicCosts(env, system) {
  if (!system) return new Map();
  const { results } = await env.DB.prepare(
    'SELECT power_name, system, isp, isp_note, source_book FROM psionic_system_costs WHERE system = ?'
  ).bind(system).all();
  return psionicCostMap(results);
}
