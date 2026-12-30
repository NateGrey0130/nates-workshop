// POST /api/character-creator/characters — save a finished character, at level 1
// or at a higher starting level its class's XP table reaches.
// Body: { campaign_id, name, class_id, level, attributes{}, skills[], powers[],
//         pools{hp,sdc,mdc,ppe,isp}, items[{item_id|custom_name, qty, equipped, notes}], notes }
// and the optional fields createCharacter below reads off it.
// Skill counts, category restrictions and attribute minimums are checked here
// as well as in the wizard — the wizard's checks are a convenience that avoids a
// round trip, this is the boundary.

import { getUserEmail, unauthorized, json, readJson, campaignAccess, tooLong, TEXT_MAX } from './_lib/auth.js';
import { paging, pagedQuery, pageBody } from './_lib/paging.js';
import { loadCharacterClass } from './_lib/class-loader.js';
import { validateCharacter, loadSkillCategories, storedNumberProblems, loadGearRows, loadBioERows,
         loadNamedProgramRows } from './_lib/validate-character.js';
import { loadPowerCatalog, powerGrantsFor, insertPowerGrantStatements } from './_lib/power-picks.js';
import { xpTableFor, thresholdFor, skillGrantsFor } from './_lib/leveling.js';
import { insertGrantStatements, remainingGrants } from './_lib/skill-picks.js';
import { parseClassMarkdown, occAllowedForRace, raceAllowedForOcc, mosList,
         applyOccSkillPenalty, occSkillPenalty } from '../../../apps/character-creator/js/parser.js';
import { rollSecondForm, isEmptySecondForm, secondFormView } from '../../../apps/character-creator/js/second-form.js';
import { loadTraitRows, traitKeysOf } from './_lib/second-form.js';
import { decodeCharacter } from './_lib/character-json.js';
import { selectInChunks } from './_lib/sql-chunk.js';
import { once } from './_lib/once.js';
import { loadPsionicCosts, applyPsionicCosts } from './_lib/system-bases.js';
import { ppePurchaseState, unpaidPurchaseFindings, applyPpePurchases }
  from '../../../apps/character-creator/js/ppe-purchases.js';

// GET /api/character-creator/characters — list for linking to sheets.
// ?campaign_id= filters; ?mine=1 keeps only the caller's own characters;
// ?limit= and ?offset= page (default 200, max 500). NPCs appear only to their
// campaign's G.M., and every row carries `kind` so that G.M.'s view can tell
// them apart.
//
// `mine` is filtered HERE rather than by the page (UI-AUDIT F39): the list is
// paged at 200 and ordered newest first, so a client-side filter over one page
// can push somebody's own oldest character off the end of it.
export async function onRequestGet({ request, env }) {
  const email = getUserEmail(request);
  if (!email) return unauthorized();
  const params = new URL(request.url).searchParams;
  const campaignId = params.get('campaign_id');
  const mine = params.get('mine') === '1';
  const { limit, offset } = paging(request);

  const base = `SELECT characters.id, characters.name, characters.class_id, characters.occ_class_id, characters.level,
                       characters.xp, characters.player_email, characters.campaign_id,
                       characters.hp_current, characters.hp_max, characters.sdc_current, characters.sdc_max,
                       characters.mdc_current, characters.mdc_max, characters.ppe_current, characters.ppe_max,
                       characters.isp_current, characters.isp_max, characters.kind,
                       campaigns.name AS campaign_name, campaigns.system AS campaign_system
                FROM characters JOIN campaigns ON campaigns.id = characters.campaign_id
                                                AND characters.deleted_at IS NULL
                                                AND campaigns.deleted_at IS NULL`;
  // An NPC (migration 070) lists for its campaign's G.M. and nobody else - the
  // same rule characterAccess applies to a single read, and for the same F39
  // reason as `mine`, applied HERE: a client-side filter over one 200-row page
  // would both lose rows and ship the hidden ones to the browser first.
  const conds = ["(characters.kind = 'pc' OR campaigns.gm_email = ?)"], binds = [email];
  if (campaignId) { conds.push('characters.campaign_id = ?'); binds.push(campaignId); }
  // `mine` is the characters the caller PLAYS - the home screen's list. A G.M.'s
  // statted NPCs are owned by them and played by nobody, and six rolled bandits
  // do not belong beside their own character; they are on the campaign page.
  if (mine) { conds.push("characters.player_email = ? AND characters.kind = 'pc'"); binds.push(email); }
  const where = ' WHERE ' + conds.join(' AND ');

  const page = await pagedQuery(env, {
    // The count joins campaigns now too, because the NPC condition reads
    // gm_email - a count that skipped it would page over rows the list hides.
    // A deleted character (migration 091) is skipped in the join, by both, and
    // so is a character in a deleted campaign (migration 092), whose own
    // deleted_at stays NULL so that restoring the campaign brings it back.
    countSql: `SELECT count(*) AS n FROM characters JOIN campaigns ON campaigns.id = characters.campaign_id
                                                    AND characters.deleted_at IS NULL
                                                    AND campaigns.deleted_at IS NULL${where}`,
    countBinds: binds,
    rowsSql: base + where + ' ORDER BY characters.id DESC',
    rowsBinds: binds,
    limit, offset,
  });

  // A CAMPAIGN ROSTER SHOWS EACH CHARACTER'S ACTIVE FORM (Nightbane follow-up 5,
  // 2026-09-17). The G.M. dashboard damages and heals from this list, and a
  // Nightbane in their Morphus takes it on the Morphus's own pools - so a row
  // whose character holds a second body carries `second_form`: the form's
  // names, which is active, and its S.D.C. and hit points folded by the same
  // secondFormView the sheet reads. Every other row is exactly what it was.
  //
  // Only for ?campaign_id=, the roster: folding means loading each such
  // character's class, and ?mine=1 lists a player's characters across every
  // campaign, where nothing reads a pool.
  if (campaignId && page.results.length) {
    // One class row per class, not per character: a table of Nightbane is a
    // table of one R.C.C., and each row used to read it again.
    const loads = new Map();
    const held = await selectInChunks(page.results.map((r) => r.id), (batch) => env.DB.prepare(
      `SELECT * FROM characters WHERE id IN (${batch.map(() => '?').join(',')})
       AND deleted_at IS NULL AND json_valid(second_form) AND second_form <> '{}'`
    ).bind(...batch));
    for (const row of held) {
      decodeCharacter(row);
      const cls = await loadCharacterClass(env, request.url, row, { loads });
      if (!cls?.second_form) continue;
      const v = secondFormView({ cls, character: row,
        rows: await loadTraitRows(env, cls.second_form, traitKeysOf(row.second_form)) });
      const target = page.results.find((r) => r.id === row.id);
      if (target && v) {
        target.second_form = { name: v.name, first_name: v.first_name, active: v.active,
          sdc_current: v.sdc_current, sdc_max: v.sdc_max, hp_current: v.hp_current, hp_max: v.hp_max };
      }
    }
  }

  return json(pageBody('characters', page));
}

// Whether a race may take an occupation, read off the two class rows.
//
// Returns null when either side cannot be resolved or the race states no
// restriction - the same "cannot check, do not block" rule the class resolution
// above follows. A missing class must not become a refusal.
function occRestrictionOnce(env, raceId, occId, loads) {
  return once(loads, 'occ-restriction:' + raceId + ':' + occId, () => occRestrictionFor(env, raceId, occId));
}

async function occRestrictionFor(env, raceId, occId) {
  const { results } = await env.DB.prepare(
    "SELECT class_id, markdown FROM imported_classes WHERE class_id IN (?, ?) AND status = 'published'"
  ).bind(raceId, occId).all();
  const md = Object.fromEntries((results || []).map((r) => [r.class_id, r.markdown]));
  if (!md[raceId] || !md[occId]) return null;
  const race = parseClassMarkdown(md[raceId])?.data;
  const occ = parseClassMarkdown(md[occId])?.data;
  if (!race || !occ) return null;
  // Both directions, and either may refuse: the race bars the occupation, or
  // the occupation bars the race.
  const byRace = occAllowedForRace(race, occ);
  return byRace.allowed ? raceAllowedForOcc(occ, race) : byRace;
}

// The item list a create may carry. Every item is an INSERT of its own, so an
// unbounded list is an unbounded batch. The largest starting kit of any live
// class is 41 rows (geofront-gun-master: 36 fixed items and 5 choices, read
// from production 2026-10-27), and the wizard adds hand-picked items on top,
// so the cap is about five times that.
export const CREATE_ITEMS_MAX = 200;

// What a create stores is bounded the way the PATCH in characters/[id].js
// bounds the same fields (TEXT_MAX.section each), plus the item list, by count
// and by size. Checked before anything is read or written.
function createTooLarge(b) {
  if (Array.isArray(b.items) && b.items.length > CREATE_ITEMS_MAX) {
    return json({ error: `The item list is too long: ${b.items.length.toLocaleString('en-US')} items, and the limit is ${CREATE_ITEMS_MAX}.` }, 413);
  }
  return tooLong([['The notes', b.notes, TEXT_MAX.section],
    ...['bio', 'combat', 'saves', 'armor'].map((s) => [`The ${s} section`, b[s], TEXT_MAX.section]),
    // The PATCH has no cap on these (the sheet edits them through their own
    // endpoints), so a section's size is the one bound on create too. The NPC
    // generator is not held to it: it calls createCharacter, not this, and
    // builds all five from the class and the skill/power catalogs.
    ...['skills', 'powers', 'abilities', 'attributes', 'second_form', 'martial_arts', 'bio_e', 'ppe_purchases'].map((s) => [`The ${s} list`, b[s], TEXT_MAX.section]),
    ['The item list', b.items, TEXT_MAX.section]]);
}

// The martial art forms a character studies (migration 099, N&S p47): a list
// of { name, role: 'primary'|'secondary', form_level: null|int }. Returns the
// list to store, or { error } naming what is wrong. Absent is `[]`, the
// column's own empty value. The shape is checked here because the column is
// JSON and nothing downstream would refuse a wrong one. Whether each NAME is a
// form the class may take is the validator's (js/martial-forms.js), against
// the rows loadFormRows reads.
function martialArtsProblem(value) {
  if (value === undefined || value === null) return { list: [] };
  if (!Array.isArray(value)) return { error: 'martial_arts must be a list' };
  const list = [];
  for (const [i, e] of value.entries()) {
    const name = typeof e?.name === 'string' ? e.name.trim() : '';
    if (!name) return { error: `martial_arts[${i}].name must be a form name` };
    if (!['primary', 'secondary'].includes(e.role)) {
      return { error: `martial_arts[${i}].role must be "primary" or "secondary"` };
    }
    const lvl = e.form_level ?? null;
    if (lvl !== null && !Number.isInteger(lvl)) {
      return { error: `martial_arts[${i}].form_level must be a whole number or null` };
    }
    list.push({ name, role: e.role, form_level: lvl });
  }
  return { list };
}

// A Splicer's constructs and the Bio-E spent on them (migration 102): a list
// of { construct, metabolism, ledger: [{ level, rolled, spent, banked }],
// items: [{ slug, count, level }] }. Returns the list to store, or { error }
// naming what is wrong. Absent is `[]`, the column's own empty value. Only the
// SHAPE is checked here, as martialArtsProblem's is: whether a construct, a
// metabolism or an item is one the class may take, and what it cost, is the
// validator's (bioEViolations, row 14). It rolls nothing: the wizard's roll is stored as
// sent (plan sys-03 row 11; exported for checks/bio-e-pools.mjs).
export function bioEProblem(value) {
  if (value === undefined || value === null) return { list: [] };
  if (!Array.isArray(value)) return { error: 'bio_e must be a list' };
  const intOrNull = (v) => v === undefined || v === null || Number.isInteger(v);
  const list = [];
  for (const [i, e] of value.entries()) {
    const at = `bio_e[${i}]`;
    const construct = typeof e?.construct === 'string' ? e.construct.trim() : '';
    if (!construct) return { error: `${at}.construct must be a construct name` };
    const metabolism = e.metabolism ?? null;
    if (metabolism !== null && typeof metabolism !== 'string') {
      return { error: `${at}.metabolism must be text or null` };
    }
    const ledger = e.ledger ?? [];
    if (!Array.isArray(ledger)) return { error: `${at}.ledger must be a list` };
    for (const [j, r] of ledger.entries()) {
      if (!Number.isInteger(r?.level) || r.level < 1) {
        return { error: `${at}.ledger[${j}].level must be a whole number of 1 or more` };
      }
      for (const k of ['rolled', 'spent', 'banked']) {
        if (!intOrNull(r[k])) return { error: `${at}.ledger[${j}].${k} must be a whole number or null` };
      }
      // The purchase record (js/bio-e.js replay, plan sys-03 row 15): the
      // slugs bought at that level, in order. Absent on a construct without one.
      if (r.bought !== undefined && !(Array.isArray(r.bought)
        && r.bought.every((s) => typeof s === 'string' && s.trim()))) {
        return { error: `${at}.ledger[${j}].bought must be a list of bio_e_items slugs` };
      }
    }
    const items = e.items ?? [];
    if (!Array.isArray(items)) return { error: `${at}.items must be a list` };
    for (const [j, it] of items.entries()) {
      if (typeof it?.slug !== 'string' || !it.slug.trim()) {
        return { error: `${at}.items[${j}].slug must be a bio_e_items slug` };
      }
      for (const k of ['count', 'level']) {
        if (!intOrNull(it[k])) return { error: `${at}.items[${j}].${k} must be a whole number or null` };
      }
    }
    list.push({
      construct, metabolism,
      ledger: ledger.map((r) => ({ level: r.level, rolled: r.rolled ?? null,
        spent: r.spent ?? null, banked: r.banked ?? null,
        ...(Array.isArray(r.bought) ? { bought: r.bought.map((s) => s.trim()) } : {}) })),
      items: items.map((it) => ({ slug: it.slug.trim(), count: it.count ?? 1, level: it.level ?? null })),
    });
  }
  return { list };
}

// The `martial_art_forms` rows a held list names, every game's: the validator
// picks the class's game. [] when the list is empty, without a query.
async function loadFormRows(env, list) {
  const names = [...new Set(list.map((e) => e.name))];
  if (!names.length) return [];
  return selectInChunks(names, (batch) => env.DB.prepare(
    `SELECT name, system, exclusive, years, secondary_years, requirements, power_categories, power_picks
       FROM martial_art_forms WHERE name IN (${batch.map(() => '?').join(', ')})`
  ).bind(...batch));
}

// The `martial_art_powers` rows the validator judges the level-1 picks by
// (plan sys-04 row 11): every row, because the automatic powers a held
// category grants are judged too, and the table is small (the two N&S books
// print about ninety). None read for a character with no form and no
// martial-art power.
async function loadMartialPowerRows(env, list, powers) {
  const any = list.length || (Array.isArray(powers) && powers.some((p) => p?.type === 'martial_art'));
  if (!any) return [];
  const { results } = await env.DB.prepare(
    'SELECT name, category, polarity, chi_cost, form, alignment, min_level, system FROM martial_art_powers'
  ).all();
  return results || [];
}

export async function onRequestPost({ request, env }) {
  const email = getUserEmail(request);
  if (!email) return unauthorized();

  const b = await readJson(request);
  if (!b) return json({ error: 'Invalid JSON body' }, 400);
  const over = createTooLarge(b);
  if (over) return over;
  const r = await createCharacter(env, request, email, b);
  return json(r.body, r.status);
}

// Validate and save one character, returning { status, body } rather than a
// Response so a second caller can act on the outcome.
//
// There are two callers, and that is the point of it being one function: the
// POST above, for a player's character, and campaigns/[id]/npcs/generate, for
// an NPC the G.M. rolled. An NPC is validated against its class, inserted, and
// has its level picks banked by EXACTLY the code a player's character goes
// through, so the two cannot drift into different rules.
//
// `kind` is never read from the body - a player cannot make their character an
// NPC, or anything else, by saying so. Only a caller passes it.
// `bankPowers` are extra pending_power_picks rows to write with the character,
// in the shape insertPowerGrantStatements takes - the generator banks the
// spells, psionics and Talents an NPC's class lets it choose. A player's
// character passes none; the wizard spent them.
//
// `loads` is a request's own cache (_lib/once.js), for a caller that creates
// several characters in one request: the NPC generator rolls up to ten. What it
// keeps is what does not depend on the character - the campaign, the class
// rows, the race-and-occupation verdict, the skill categories.
export async function createCharacter(env, request, email, b, { kind = 'pc', bankPowers = [], loads = null } = {}) {
  const out = (body, status) => ({ body, status });
  for (const field of ['campaign_id', 'name', 'class_id']) {
    if (!b[field]) return out({ error: `Missing required field: ${field}` }, 400);
  }
  const notNumbers = storedNumberProblems({ skills: b.skills, attributes: b.attributes });
  if (notNumbers.length) return out({ error: `Not a character: ${notNumbers.join('; ')}` }, 400);
  // Chi's polarity and the forms studied (migration 099). Refused here rather
  // than by the column's CHECK, which would surface as a 500.
  const chiPolarity = b.chi_polarity ?? null;
  if (chiPolarity !== null && !['positive', 'negative'].includes(chiPolarity)) {
    return out({ error: 'chi_polarity must be "positive", "negative" or null' }, 400);
  }
  const martial = martialArtsProblem(b.martial_arts);
  if (martial.error) return out({ error: martial.error }, 400);
  // A Splicer's constructs (migration 102): the shape only.
  const bioE = bioEProblem(b.bio_e);
  if (bioE.error) return out({ error: bioE.error }, 400);
  const campaign = await once(loads, 'campaign:' + b.campaign_id, () => env.DB
    .prepare('SELECT id, open, system, gm_email FROM campaigns WHERE id = ? AND deleted_at IS NULL').bind(b.campaign_id).first());
  if (!campaign) return out({ error: 'Campaign not found' }, 404);

  // Creating a character in a campaign is how you JOIN it — membership is
  // "owns a character here", so an ungated create was an ungated door onto the
  // campaign's notes, stash and ledger. A closed campaign admits only its GM
  // and the people already in it; who counts as "in" stays campaignAccess's
  // question, the one place that knows. Open (the default) is the original
  // open-table behaviour, unchanged.
  if (!campaign.open) {
    const access = await campaignAccess(env, b.campaign_id, email);
    if (!access.isMember) {
      return out({ error: 'This campaign is closed to new characters — ask its GM to open it' }, 403);
    }
  }

  // Which stage of the class this is — a Dragon hatchling rather than an adult.
  // Blank means the class as written, which is right for every class that has
  // no variants.
  const variant = typeof b.class_variant === 'string' && b.class_variant.trim()
    ? b.class_variant.trim() : null;

  // The O.C.C. taken alongside an R.C.C. Optional: most characters have one
  // class, and every character created before this had exactly one.
  const occId = typeof b.occ_class_id === 'string' && b.occ_class_id.trim() ? b.occ_class_id.trim() : null;
  const occVariant = typeof b.occ_class_variant === 'string' && b.occ_class_variant.trim()
    ? b.occ_class_variant.trim() : null;
  // Which Military Occupational Specialties were taken. Stored as the ids the
  // class declares, exactly like a variant - the granted skills are already in
  // `skills`, but which packages produced them is not recoverable from that.
  //
  // SEVERAL, since BOOK-INGEST-AUDIT.md F82 made `skills.mos.choose` mean what
  // it says. A list is stored as JSON text, a lone id as itself, so a request
  // that was already right writes exactly the bytes it used to and `mosList`
  // reads either form back. Until F82 this read `typeof b.mos === 'string'`,
  // which would have taken the new wizard's array and stored NULL in silence.
  const mosPicked = mosList(b.mos);
  const mos = !mosPicked.length ? null
    : (Array.isArray(b.mos) ? JSON.stringify(mosPicked) : mosPicked[0]);
  // Which totem animal, by `totems.slug` (BOOK-INGEST-AUDIT.md F56), stored for
  // the MOS's reason: the skills it granted are in `skills`, but which animal
  // produced them is not recoverable from that, and its bonuses are not there.
  const totem = typeof b.totem === 'string' && b.totem.trim() ? b.totem.trim().toLowerCase() : null;

  // Psionics rolled on the table (p.21). Only 'minor' and 'major' are reachable
  // by rolling — master comes from a psychic O.C.C., so anything else is
  // discarded rather than trusted from the client. A class that grants its own
  // psionics never rolls, so a tier arriving alongside one is ignored too.
  const rolledTier = ['minor', 'major'].includes(b.psychic_tier) ? b.psychic_tier : null;
  const psychicShape = rolledTier && typeof b.psychic_shape === 'string' && b.psychic_shape.trim()
    ? b.psychic_shape.trim() : null;

  // What the P.P.E. buys (js/ppe-purchases.js), a list of { kind, name, count,
  // skill } and no prices: the class holds those. Absent on every class that
  // sells nothing, which then stores exactly what it did before.
  const buying = Array.isArray(b.ppe_purchases) && !b.ppe_purchases.length ? null : b.ppe_purchases ?? null;
  const boughtAbilities = (Array.isArray(buying) ? buying : [])
    .filter((e) => e?.kind === 'ability' && typeof e.name === 'string' && e.name.trim())
    .map((e) => ({ name: e.name.trim(), purchased: true }));

  // The wizard enforces these too; this is the boundary. A class that cannot be
  // resolved skips the check rather than blocking the save.
  const cls = await loadCharacterClass(env, request.url, {
    class_id: b.class_id, class_variant: variant,
    occ_class_id: occId, occ_class_variant: occVariant,
    psychic_tier: rolledTier, psychic_shape: psychicShape,
    // Abilities and the MOS fold into the composed class — an ability can grant
    // a magic or psionics block and pool bonuses, and without them here the
    // powers a chosen ability legitimately grants would read as over-allowance
    // and a Super-Tough M.D.C. roll as out of range.
    // An ability bought with P.P.E. folds the same way.
    abilities: [...(b.abilities || []), ...boughtAbilities], mos, totem,
    // And the background that picks the S.D.C. roll in a game that asks one,
    // or a 3D6 roll would be judged against 2D6 and refused.
    bio: b.bio && typeof b.bio === 'object' ? b.bio : {},
  }, { loads });
  // A race may bar an occupation outright: a dwarf takes no magic O.C.C., a
  // kobold no knight or palladin. The wizard disables those options, and a
  // disabled <option> is a hint rather than a rule - this is the boundary.
  //
  // Refused rather than warned, because unlike most of what the validator says
  // this one is not a judgement call: the race's own page prints the list. The
  // two classes are fetched raw, since the COMPOSED class has already merged
  // them and no longer knows which half was which.
  if (occId && b.class_id && occId !== b.class_id) {
    const verdict = await occRestrictionOnce(env, b.class_id, occId, loads);
    if (verdict && !verdict.allowed) return out({ error: verdict.reason }, 400);
  }

  // A class that grants psionics has already answered the question, so a rolled
  // tier is not recorded alongside it — the two would contradict each other.
  const tier = cls?.psionics?.from_roll ? rolledTier : null;
  // Likewise a totem on a class that picks none: composition would ignore it,
  // and a stored value would read as a choice the character made.
  const totemKept = cls?.totem ? totem : null;
  // A character may START above level 1 - a player joining an established
  // party, or one built to match the table. Bounded by the class's own XP
  // table, so a class whose curve stops at 10 cannot be asked for 12, and
  // floored at 1 because there is no level 0.
  const xpTable = xpTableFor(cls);
  const level = Math.max(1, Math.min(
    Number.isFinite(Number(b.level)) ? Math.trunc(Number(b.level)) : 1,
    xpTable.length));

  // XP is the level's own threshold rather than zero. A level-6 character with
  // 0 XP reads as under-levelled to the XP endpoint, and the very next award
  // proposes a level-up the character has already had.
  const xp = thresholdFor(xpTable, level) ?? 0;

  const p = b.pools || {};

  // Validated at the level being CREATED, not at 1: the related and secondary
  // allowances grow with level, and judging a level-6 character against a
  // level-1 allowance refuses skills the class legitimately granted.
  //
  // Powers and pools go through the same validator. The powers a character is
  // created holding used to be stored unvalidated — the one write path
  // resolvePowerPicks did not cover — and the pool maxima are checked against
  // what the class formulas can actually roll (advisory: the audit is where
  // those surface).
  // A SECOND BODY (BOOK-INGEST-AUDIT F74, survey D5). The wizard's generator
  // sends one, rolled; a class that states a second form and a request that
  // sends none gets the form's own dice rolled HERE, with no table results yet,
  // so the character is never created holding a toggle with nothing behind it.
  // A request sending one for a class with none is refused by the validator
  // rather than quietly dropped.
  const secondForm = !isEmptySecondForm(b.second_form) ? b.second_form
    : (cls?.second_form ? rollSecondForm(cls.second_form, level) : {});
  const traitRows = cls?.second_form && !isEmptySecondForm(secondForm)
    ? await loadTraitRows(env, cls.second_form, traitKeysOf(secondForm)) : null;

  // A stage's O.C.C. skill penalty (In the Face of Death printed 111-112) is
  // RE-APPLIED here from the stored choice - the rows flagged `penalty_exempt`
  // keep their number and every other O.C.C. skill with a percentage is
  // lowered. Idempotent: a row the wizard already lowered carries
  // `occ_penalty` and passes through unchanged, so only a request that skipped
  // the cut is changed by it. The count of kept rows is the validator's, below.
  const skills = applyOccSkillPenalty(b.skills || [], occSkillPenalty(cls));

  // The purchases, priced against the P.P.E. rolled. The request carries every
  // number as it stood BEFORE them; what they give is added here, on the server.
  if (buying && !cls) {
    return out({ error: 'This class could not be loaded, so its P.P.E. purchases cannot be priced' }, 422);
  }
  const priced = ppePurchaseState({ cls, purchases: buying, total: p.ppe, skills });
  priced.findings.push(...unpaidPurchaseFindings({ powers: b.powers, abilities: b.abilities }));

  const powerNames = [...new Set([...(b.powers || []),
    ...priced.lines.filter((l) => l.option.kind === 'psionic').map((l) => l.option)]
    .map((pw) => String(pw?.name || '').trim()).filter(Boolean))];
  // Loaded without a system filter; the validator applies the campaign's
  // system itself so a wrong-system pick is named as such rather than
  // reported as missing.
  const powerCatalog = cls && powerNames.length ? await loadPowerCatalog(env, powerNames, null) : null;
  // This game's own I.S.P. price for a bought power, as a pick's is.
  const psionicCosts = priced.lines.some((l) => l.option.kind === 'psionic')
    ? await loadPsionicCosts(env, campaign.system ?? null) : null;
  const got = applyPpePurchases(priced, {
    powers: b.powers || [], abilities: b.abilities || [], skills,
    rolledBonuses: b.rolled_bonuses || {}, isp: p.isp ?? null,
    rowOf: (name) => applyPsionicCosts([powerCatalog?.psionic.get(name.toLowerCase())].filter(Boolean), psionicCosts)[0],
  });
  // The gear picked, for a Splicers class (CLOSED_GEAR_SYSTEMS): another game's
  // gear, or metal on a class the Nanobot Plague attacks, refuses. And for a
  // class with a cybernetics account (js/cyber-account.js): an over-spend does.
  const gear = await loadGearRows(env, cls, b.items);
  const { violations } = validateCharacter({
    items: b.items || [], gearRows: gear.gearRows, gearRedirects: gear.gearRedirects,
    character: { level, psychic_shape: psychicShape, mos, totem: totemKept, occ_class_id: occId,
                 attribute_bonuses: b.attribute_bonuses || {}, rolled_bonuses: b.rolled_bonuses || {},
                 hp_max: p.hp ?? null, sdc_max: p.sdc ?? null, martial_arts: martial.list,
                 bio: b.bio && typeof b.bio === 'object' ? b.bio : {} },
    secondForm, traitRows,
    // The catalog rows of the forms held, so the validator can judge each one
    // against the class (js/martial-forms.js). None held, none read.
    formRows: cls ? await loadFormRows(env, martial.list) : null,
    // And the Martial Art Powers, for the level-1 picks those forms grant.
    martialPowerRows: cls ? await loadMartialPowerRows(env, martial.list, b.powers) : null,
    // A Splicer's constructs, judged against the rows of the items they hold.
    bioE: bioE.list,
    bioERows: cls ? await loadBioERows(env, bioE.list) : null,
    // The named skill programs picked by kind, judged against the game's
    // program rows (js/named-programs.js). Null for a class with no slots.
    programRows: cls ? await loadNamedProgramRows(env, cls, campaign.system ?? null) : null,
    programPicks: Array.isArray(b.program_picks) ? b.program_picks : [],
    programParts: b.program_parts && typeof b.program_parts === 'object' ? b.program_parts : {},
    cls,
    skills,
    // Creation is where the kept skills are chosen, so a wrong number refuses.
    enforcePenaltyExempt: true,
    ppePurchases: priced,
    // What the starting-invocation dice came up, for a class that rolls them
    // (js/starting-invocations.js). Judged, never stored.
    spellRolls: b.spell_rolls ?? null,
    abilities: got.abilities,
    attributes: b.attributes || {},
    catalog: cls ? await once(loads, 'skill-categories', () => loadSkillCategories(env)) : null,
    powers: got.powers,
    pools: { hp_max: p.hp, sdc_max: p.sdc, mdc_max: p.mdc, ppe_max: p.ppe, isp_max: p.isp, chi_max: p.chi },
    // The F2 hard cap, with the proposal's own tolerance: a pool maximum
    // outside what the class formulas can roll REFUSES the create — unless
    // the creator is the campaign's GM, whose ruling beats a computed number
    // everywhere else in the app (transcribing a long-running character
    // faithfully is exactly that case). The wizard cannot produce an
    // out-of-range value; only a crafted request can.
    enforcePools: email !== campaign.gm_email,
    system: campaign.system ?? null,
    powerCatalog,
  });
  if (violations.length) {
    return out({ error: 'This character breaks its class rules', violations }, 422);
  }
  const row = await env.DB.prepare(
    `INSERT INTO characters (
       campaign_id, player_email, name, class_id, class_variant, occ_class_id, occ_class_variant,
       mos, totem, psychic_tier, psychic_shape, level, xp,
       attributes, attribute_bonuses, rolled_bonuses, skills, powers, abilities,
       hp_max, hp_current, sdc_max, sdc_current, mdc_max, mdc_current,
       ppe_max, ppe_current, ppe_base_spent, isp_max, isp_current,
       chi_max, chi_current, chi_polarity, martial_arts, bio_e,
       bio, combat, saves, armor, notes, second_form, kind
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     RETURNING id`
  ).bind(
    b.campaign_id, email, b.name, b.class_id, variant, occId, occVariant, mos, totemKept, tier, tier ? psychicShape : null,
    level, xp,
    JSON.stringify(b.attributes || {}), JSON.stringify(b.attribute_bonuses || {}),
    JSON.stringify(got.rolledBonuses),
    JSON.stringify(got.skills), JSON.stringify(got.powers),
    JSON.stringify(got.abilities),
    p.hp ?? null, p.hp ?? null, p.sdc ?? null, p.sdc ?? null, p.mdc ?? null, p.mdc ?? null,
    // `ppe_max` stays what was rolled; a purchase is recorded beside it.
    p.ppe ?? null, got.spent ? priced.total - got.spent : p.ppe ?? null, got.spent, got.isp, got.isp,
    p.chi ?? null, p.chi ?? null, chiPolarity, JSON.stringify(martial.list), JSON.stringify(bioE.list),
    JSON.stringify(b.bio || {}), JSON.stringify(b.combat || {}),
    JSON.stringify(b.saves || {}), JSON.stringify(b.armor || []), b.notes ?? null,
    JSON.stringify(secondForm), kind === 'npc' ? 'npc' : 'pc'
  ).first();

  const items = (b.items || []).filter((it) => it.item_id || it.custom_name);
  // The wizard still POSTs a numeric item_id, and `character_drafts.state` holds
  // raw gear ids in its JSON, so a draft saved before this deploy and resumed
  // after it will keep doing so. That is exactly why the slug is DERIVED here,
  // inside the statement, rather than expected from the client - the stored
  // column is gone since migration 046, but the wire format is unchanged and
  // nothing outside had to be redeployed in step. RETRO-AUDIT R21.
  const statements = items.map((it) =>
    env.DB.prepare(
      'INSERT INTO character_items (character_id, gear_slug, custom_name, qty, equipped, notes) '
      + 'VALUES (?, (SELECT slug FROM gear WHERE id = ?), ?, ?, ?, ?)'
    ).bind(row.id, it.item_id ?? null, it.custom_name ?? null,
           it.qty || 1, it.equipped ? 1 : 0, it.notes ?? null));

  // Skill picks the levels above 1 earned and the player did not spend. The
  // wizard says how many it spent; what it cannot do is grant itself more than
  // the class allows, so the allowance is recomputed here and the claim is
  // clamped to it.
  //
  // Banked rather than required, the same rule a live level-up follows:
  // creating a character is never blocked on choosing a skill.
  let pending = 0;
  if (level > 1 && cls) {
    const grants = skillGrantsFor(cls, 1, level);
    const allowance = grants.reduce((n, g) => n + g.count, 0);
    const spent = Math.max(0, Math.min(allowance,
      Number.isFinite(Number(b.picks_spent)) ? Math.trunc(Number(b.picks_spent)) : 0));
    const remaining = remainingGrants(grants, spent);
    pending = remaining.reduce((n, g) => n + g.count, 0);
    statements.push(...insertGrantStatements(env, row.id, remaining));
  }

  // Talents the character may BUY with permanent P.P.E. - two at level one and
  // two more at every level after, printed 106 (BOOK-INGEST-AUDIT F101). BANKED
  // at creation for every level from one up, rather than offered by the wizard:
  // a purchase is optional and paid out of a base the wizard is still rolling,
  // and Nate's answer (2026-09-16) was that an unused purchase banks like a free
  // pick. The sheet's banked-picks panel spends them.
  if (cls) {
    const purchases = powerGrantsFor(cls, 0, level).filter((g) => g.kind === 'talent_purchase');
    statements.push(...insertPowerGrantStatements(env, row.id, purchases));
  }

  // Class abilities picked at set levels (BOOK-INGEST-AUDIT F116). A character
  // created above level one is owed the picks of every level it skipped; the
  // wizard has no picker for them, so they bank, as the purchases above do. A
  // generated NPC's caller already passes them among its own grants, so they
  // are not banked a second time.
  if (cls && level > 1 && !bankPowers.some((g) => g?.kind === 'ability')) {
    const levelled = powerGrantsFor(cls, 1, level).filter((g) => g.kind === 'ability');
    statements.push(...insertPowerGrantStatements(env, row.id, levelled));
  }

  // The caller's extra grants - a generated NPC's spells, psionics and Talents
  // to choose, banked for the sheet's picks panel. Empty for a player's
  // character, whose wizard spent its own.
  if (bankPowers.length) statements.push(...insertPowerGrantStatements(env, row.id, bankPowers));

  // The row above and this batch are two writes. If the batch fails the
  // character would exist with no gear and no banked picks, and a retry would
  // make a second one - so take the row back out and let the failure show.
  if (statements.length) {
    try { await env.DB.batch(statements); }
    catch (err) {
      await env.DB.prepare('DELETE FROM characters WHERE id = ?').bind(row.id).run().catch(() => {});
      throw err;
    }
  }
  return out({ id: row.id, level, xp, picks_pending: pending }, 201);
}
