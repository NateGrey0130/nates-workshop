// GET  /api/character-creator/characters/:id/power-picks — unspent spell,
//      psionic, Talent, class-ability and Martial Art Power grants.
// POST /api/character-creator/characters/:id/power-picks — spend some.
//      Body: { picks: [{ kind, name, granted_at_level }] }
//
// The other half of the level-up power picker, mirroring `picks.js` for skills:
// a grant skipped at level-up waits here until the player comes back to it.
// Without this endpoint the banking is a dead end, which is the same silent
// loss as not banking at all, just deferred.
//
// The cap travels with the grant rather than being recomputed from the class.
// A Ley Line Walker's level-4 pair stays capped at spell level 4 even if the
// class is re-imported with a different rule in between — what a character was
// granted cannot change retroactively.

import { json, readJson, requireCharacter } from '../../_lib/auth.js';
import { listPendingPowers, resolvePowerPicks, powerPickErrors, martialContext } from '../../_lib/power-picks.js';
import { loadCharacter } from '../../_lib/character-json.js';
import { loadCharacterClass } from '../../_lib/class-loader.js';
import { validateCharacter, loadSkillCategories } from '../../_lib/validate-character.js';
import { abilityPickEffects } from '../../_lib/ability-picks.js';
import { pendingGuard, claimStatement, batchApplied, STALE_PICKS } from '../../_lib/pending-claim.js';

export async function onRequestGet({ request, env, params }) {
  const guard = await requireCharacter(request, env, params.id, { write: false });
  if (guard.res) return guard.res;
  const pending = await listPendingPowers(env, params.id);
  return json({
    pending,
    total: pending.reduce((n, g) => n + g.count, 0),
    can_write: guard.access.canWrite,
  });
}

export async function onRequestPost({ request, env, params }) {
  const guard = await requireCharacter(request, env, params.id);
  if (guard.res) return guard.res;

  const b = await readJson(request);
  if (!b || !Array.isArray(b.picks) || !b.picks.length) {
    return json({ error: 'picks is required' }, 400);
  }

  const pending = await listPendingPowers(env, params.id);
  if (!pending.length) return json({ error: 'This character has no unspent power picks' }, 400);

  const character = await loadCharacter(env, params.id);
  const campaign = await env.DB.prepare('SELECT system FROM campaigns WHERE id = ?')
    .bind(character.campaign_id).first();

  // The banked rows ARE the grants, so what was stored is what is spent
  // against — including the cap each one carried.
  const grants = pending.map((g) => ({
    level: g.granted_at_level, slot: g.slot, count: g.count, kind: g.kind,
    spell_levels: g.spell_levels, traditions: g.traditions, categories: g.categories,
    from: g.from, note: g.note, form: g.form ?? null,
  }));
  // A banked Martial Art Power is judged against the forms held and the
  // alignment (plan sys-04 row 13); read only when one is being spent.
  const martial = b.picks.some((p) => p?.kind === 'martial_art_power')
    ? await martialContext(env, await loadCharacterClass(env, request.url, character), character, campaign?.system)
    : null;

  // What a banked Talent PURCHASE is paid from: the base as it stands now,
  // `ppe_max - ppe_base_spent` (BOOK-INGEST-AUDIT F101).
  const baseSpent = Number(character.ppe_base_spent) || 0;
  const resolved = await resolvePowerPicks(env, {
    picks: b.picks,
    grants,
    existingPowers: character.powers,
    existingAbilities: character.abilities,
    system: campaign?.system ?? null,
    ppeAvailable: character.ppe_max == null ? null : character.ppe_max - baseSpent,
    martial,
  });
  if (resolved.errors?.length) return powerPickErrors(resolved.errors);
  const gainedAbilities = resolved.abilities || [];
  if (!resolved.powers.length && !gainedAbilities.length) return json({ error: 'Nothing to spend' }, 400);

  // CLASS ABILITIES picked from a levelled group (BOOK-INGEST-AUDIT F116) go
  // into `abilities`, and what they roll is written where the wizard would have
  // written it - see _lib/ability-picks.js. The character is validated WITH the
  // new picks, against the class composed with them, before anything is stored.
  let abilityWrite = null;
  if (gainedAbilities.length) {
    const abilities = (character.abilities || []).concat(gainedAbilities.map((a) => a.name));
    const cls = await loadCharacterClass(env, request.url, { ...character, abilities });
    if (cls) {
      const { violations } = validateCharacter({
        character: { level: character.level }, cls, skills: character.skills,
        attributes: character.attributes, abilities,
        catalog: await loadSkillCategories(env),
      });
      if (violations.length) {
        return json({ error: 'Those picks would break the class rules', violations }, 422);
      }
    }
    const effects = abilityPickEffects(cls, gainedAbilities.map((a) => a.name), character);
    const sets = ['abilities = ?'];
    const binds = [JSON.stringify(abilities)];
    if (effects.attribute_bonuses) { sets.push('attribute_bonuses = ?'); binds.push(JSON.stringify(effects.attribute_bonuses)); }
    if (effects.rolled_bonuses) { sets.push('rolled_bonuses = ?'); binds.push(JSON.stringify(effects.rolled_bonuses)); }
    for (const [col, v] of Object.entries(effects.pools)) { sets.push(`${col} = ?`); binds.push(v); }
    abilityWrite = { sets, binds, rolled: effects.rolled };
  }

  // Consume from the earliest row of the right kind and level, decrementing
  // rather than deleting so a grant only PARTLY spent keeps its remainder and
  // its cap. A row that reaches zero is marked claimed rather than removed, so
  // the history of what was granted survives.
  // Every statement below is guarded on the grants still being as this request
  // read them, and the claim is one statement that goes last
  // (_lib/pending-claim.js).
  const unchanged = pendingGuard('pending_power_picks', params.id, pending);
  const statements = [];
  const plan = [];
  // What was consumed, keyed the way the banked rows are - handed out by
  // resolvePowerPicks rather than rebuilt here from each power's type, which is
  // what let a banked Talent row go unconsumed and be spent again.
  const spent = new Map(resolved.spent);
  for (const g of pending) {
    const key = `${g.kind}:${g.granted_at_level}:${g.slot ?? 0}`;
    const take = Math.min(g.count, spent.get(key) || 0);
    if (!take) continue;
    spent.set(key, (spent.get(key) || 0) - take);
    const left = g.count - take;
    plan.push({ id: g.id, left, claim: left === 0 });
  }

  const powers = character.powers.concat(resolved.powers);
  // A purchase is paid in the same statement that stores it, and current P.P.E.
  // is clamped to the maximum the character can still fill - not reduced by the
  // price, the rule level-confirm applies too.
  const ppeSpent = resolved.ppeSpent || 0;
  const cap = character.ppe_max == null ? null : character.ppe_max - baseSpent - ppeSpent;
  if (abilityWrite) {
    statements.unshift(env.DB.prepare(
      `UPDATE characters SET ${abilityWrite.sets.join(', ')}, updated_at = datetime('now') WHERE id = ? AND ${unchanged.sql}`
    ).bind(...abilityWrite.binds, params.id, ...unchanged.binds));
  }
  // Only when a power was picked: an ability-only spend leaves `powers` alone.
  if (resolved.powers.length) statements.unshift(ppeSpent > 0
    ? env.DB.prepare(
        `UPDATE characters SET powers = ?, ppe_base_spent = ?,
           ppe_current = CASE WHEN ppe_current IS NOT NULL AND ppe_current > ? THEN ? ELSE ppe_current END,
           updated_at = datetime('now') WHERE id = ? AND ${unchanged.sql}`
      ).bind(JSON.stringify(powers), baseSpent + ppeSpent, cap, cap, params.id, ...unchanged.binds)
    : env.DB.prepare(
        `UPDATE characters SET powers = ?, updated_at = datetime('now') WHERE id = ? AND ${unchanged.sql}`
      ).bind(JSON.stringify(powers), params.id, ...unchanged.binds));

  // One batch: a power written without its grant consumed can be claimed twice,
  // and a grant consumed without the power written is simply lost.
  const claim = claimStatement(env, 'pending_power_picks', unchanged, plan);
  if (claim) statements.push(claim);
  const written = await env.DB.batch(statements);
  if (!batchApplied(written)) return json({ error: STALE_PICKS }, 409);

  const left = await listPendingPowers(env, params.id);
  return json({
    ok: true,
    gained: resolved.powers.map((p) => ({ type: p.type, name: p.name, level: p.gained_at_level }))
      .concat(gainedAbilities.map((a) => ({ type: 'ability', name: a.name, level: a.gained_at_level }))),
    ...(abilityWrite?.rolled.length ? { rolled: abilityWrite.rolled } : {}),
    ppe_spent: ppeSpent,
    pending_total: left.reduce((n, g) => n + g.count, 0),
  });
}
