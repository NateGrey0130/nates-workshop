// Server-side check of the rules the wizard enforces.
//
// The wizard has always enforced skill counts, category restrictions and
// attribute minimums; the server checked shape, ownership and campaign
// existence only. That is fine for a friends-only app behind Access, but it is
// not a boundary — a client bug writes an illegal character and nothing notices.
//
// Deliberately narrow. It checks what a PLAYER CHOOSES:
//
//   - how many related and secondary skills they took
//   - whether those skills are in the categories the class allows, and the
//     secondary ones in the categories the game allows (Splicers)
//   - whether their attributes meet the class's minimums
//   - whether choice-groups in occ_skills look satisfied (advisory only)
//   - when the caller supplies `powers`: the spells and psionic powers the
//     character was CREATED holding, against the class's starting counts,
//     level caps, categories and named lists (the class's auto-granted ones
//     are exempt — they are granted, not chosen)
//   - when the caller supplies `pools`: whether each stored maximum is inside
//     the range its class formula can actually roll — a violation when the
//     caller sets `enforcePools` (the create endpoint does, for a creator who
//     is not the campaign's GM), a warning otherwise
//   - whether an attribute exceeds the highest its dice can come up
//     (advisory only — Manual entry exists for numbers a table decided)
//   - when the caller supplies `bioERows`: a Splicer's constructs and the
//     Bio-E items bought for them (bioEViolations)
//   - when the caller supplies `programRows`: the named skill programs picked
//     into the class's `skills.program_picks` slots (js/named-programs.js)
//   - when the caller supplies `gearRows`: gear of another game or metal on a
//     plague-bound Splicer, and what a class with an Implant/Cyber Expense
//     Account bought with it (js/cyber-account.js)
//
// It does NOT check the class's fixed occ_skills list. That is not a choice, so
// a mismatch means the class was edited or re-imported since the character was
// built — not the player's fault, and not something that should block a save.
//
// Returns violations (which block a write) and warnings (which do not), so the
// write path and the audit report share one definition of "legal" and cannot
// disagree about it.
//
// TWO THINGS ABOUT SKILL CATEGORIES, both learned from real data:
//
// 1. A character's stored skill rows are not a reliable source of category.
//    The wizard writes `category: "Class"` on every O.C.C. skill, so checking
//    against the stored value reports nonsense. Pass `catalog` — a Map of
//    lowercased skill name to its real category — and it is used in preference.
//
// 2. A character does not record WHICH choice-group a skill was taken to
//    satisfy. A Juicer granted "W.P. Knife" by name is indistinguishable from
//    one who spent a "choose 2 Weapon Proficiencies" pick on it, so counting by
//    category both over- and under-counts. Choice groups are therefore reported
//    as WARNINGS and never block a save.

import { abilityGroupAllowance } from '../../../../apps/character-creator/js/parser.js';
import { isChoiceGroup, categoryAllows, categoryLabel, categoryName, needsOccupation, relatedFloorStatus,
         isAbilityChoice, isAbilityDefinition, abilityOptions, normalizeAbilities, abilityOccOptions,
         applyAbilities, mosList, mosHeading, skillOptionName,
         occSkillPenalty, occPenaltyExemptWanted, secondaryCategoriesFor } from '../../../../apps/character-creator/js/parser.js';

import { skillGrantsFor, xpTableFor, thresholdFor, perLevelBounds, ispFromPpeBounds,
         startingGroups, relatedAllowance, secondaryAllowance,
         convertsToMdc, convertedMdcBounds, chiBaseFor, bioESlots, retoldSpells } from './leveling.js';
import { allowed as bioEAllowed, price as bioEPrice, spend as bioESpend, hasRecord as bioEHasRecord,
         replay as bioEReplay } from '../../../../apps/character-creator/js/bio-e.js';
import { takesMetabolism, constructLabel } from '../../../../apps/character-creator/js/bio-e-builder.js';
import { programPickSlots, programFindings } from '../../../../apps/character-creator/js/named-programs.js';
import { ppePurchaseNames, ppeIspCeiling } from '../../../../apps/character-creator/js/ppe-purchases.js';
import { startingDice, startingRollsProblem, startingFormFindings, withStartingRolls }
  from '../../../../apps/character-creator/js/starting-invocations.js';
import { cyberAccount, cyberAccountState, cyberAccountFindings } from '../../../../apps/character-creator/js/cyber-account.js';

// RE-EXPORTED, NOT DEFINED HERE, since RETRO-AUDIT R18. Both allowances moved to
// `js/leveling.js` so the wizard can read the same implementation - it cannot
// import from `functions/`, and a second copy is exactly the disagreement R18
// was filed about. Re-exported so every existing server import and
// `test/smoke.mjs` are unchanged.
export { relatedAllowance, secondaryAllowance };
import { isRepeatableRow, otherRowFor } from '../../../../apps/character-creator/js/language-skills.js';
import { isHandToHand, handToHandCost, handToHandSurcharge } from '../../../../apps/character-creator/js/hand-to-hand.js';
import { poolFormulaBounds, attributeCeiling } from '../../../../apps/character-creator/js/dice.js';
import { psionicShape } from '../../../../apps/character-creator/js/psionics.js';
import { powerGrantsFor } from './power-picks.js';
import { secondFormViolations } from '../../../../apps/character-creator/js/second-form.js';
import { martialArtsFindings, martialPowerFindings } from '../../../../apps/character-creator/js/martial-forms.js';
import { gearOffered, grantedGearSlugs, CLOSED_GEAR_SYSTEMS, METABOLISM_BIO_E } from '../../../../apps/character-creator/js/class-keys.js';

const norm = (s) => String(s ?? '').trim().toLowerCase();

// Build the name → category map the validator wants.
export async function loadSkillCategories(env) {
  const { results } = await env.DB.prepare('SELECT name, category FROM skills').all();
  return new Map(results.map((r) => [norm(r.name), r.category]));
}

// The gear rows a create request picked, and the gear redirects, for the
// validator's gear rule. Null - nothing read, nothing judged - unless the
// class is of a closed-gear game (CLOSED_GEAR_SYSTEMS) or has a cybernetics
// account, because nothing else restricts what gear a character holds.
export async function loadGearRows(env, cls, items) {
  if (!cls || !(CLOSED_GEAR_SYSTEMS.includes(cls.system) || cyberAccount(cls))) return { gearRows: null, gearRedirects: null };
  const ids = [...new Set((Array.isArray(items) ? items : [])
    .map((it) => Number(it?.item_id)).filter((n) => Number.isInteger(n) && n > 0))];
  if (!ids.length) return { gearRows: [], gearRedirects: {} };
  // In chunks, because D1 binds at most 100 parameters to one statement.
  const results = [];
  for (let i = 0; i < ids.length; i += 90) {
    const part = ids.slice(i, i + 90);
    const r = await env.DB.prepare(
      `SELECT id, slug, name, system, metal, category, cost FROM gear WHERE id IN (${part.map(() => '?').join(', ')})`
    ).bind(...part).all();
    results.push(...r.results);
  }
  const { results: redirects } = await env.DB.prepare(
    `SELECT r.from_key, g.slug AS to_slug FROM catalog_redirects r JOIN gear g ON g.id = r.to_id
     WHERE r.catalog = 'gear'`
  ).all();
  return {
    gearRows: results,
    gearRedirects: Object.fromEntries(redirects.map((r) => [String(r.from_key).toLowerCase(), r.to_slug])),
  };
}

// The `bio_e_items` rows a Splicer's constructs name (migration 101), for the
// validator's Bio-E rule: the items held and every slug the purchase record
// bought (a chain step consumes what it grew out of, which is still priced).
// [] when nothing is held, without a query. A slug the table lacks simply has
// no row, which the rule refuses by name.
export async function loadBioERows(env, entries) {
  const slugs = [...new Set((Array.isArray(entries) ? entries : [])
    .flatMap((e) => [
      ...(Array.isArray(e?.items) ? e.items : []).map((it) => it?.slug),
      ...(Array.isArray(e?.ledger) ? e.ledger : []).flatMap((r) => (Array.isArray(r?.bought) ? r.bought : [])),
    ])
    .filter((s) => typeof s === 'string' && s))];
  if (!slugs.length) return [];
  const results = [];
  for (let i = 0; i < slugs.length; i += 90) {
    const part = slugs.slice(i, i + 90);
    const r = await env.DB.prepare(
      `SELECT slug, name, grp, cost, step_cost, cap, constructs, metabolisms, requires, replaces
         FROM bio_e_items WHERE slug IN (${part.map(() => '?').join(', ')})`
    ).bind(...part).all();
    results.push(...(r.results || []));
  }
  return results;
}

// The `named_skill_programs` rows of one game (migration 103), for the
// validator's named-program rule (js/named-programs.js). Null - nothing read,
// nothing judged - unless the class picks programs by kind. One game's rows
// are a few dozen, so they are read whole rather than by the names sent: a
// slot granted outright names its programs on the class, not in the request.
export async function loadNamedProgramRows(env, cls, system) {
  if (!programPickSlots(cls).length) return null;
  const { results } = await env.DB.prepare(
    'SELECT name, system, kind, skills, choose FROM named_skill_programs WHERE system = ?'
  ).bind(system ?? cls.system ?? null).all();
  return results || [];
}

// A Splicer's constructs as created (`characters.bio_e`, migration 102), judged
// with js/bio-e.js, the rules the wizard's Bio-E step buys by (Splicers p.77,
// pp.143-164). Every finding REFUSES: the wizard cannot send one, so each is a
// crafted request or a client bug, and unlike a pool maximum no table ruling
// stands behind an item the rules do not sell.
//
// - a construct the class does not grow, or more of one than it grows at
//   `level` (leveling.js bioESlots, the slots the wizard rolls);
// - a metabolism the game does not print, or one on a construct that takes none;
// - an item not in the catalog, one its construct, its pool's groups or its
//   metabolism refuses, or one whose `requires` are not held;
// - more of an item than its `cap`, or a second of one bought once;
// - an UPGRADE (a further step, or a chain step that `replaces` another) or an
//   item dated to any level but the construct's creation: creation buys first
//   purchases only, and spending a later level's Bio-E is the level-up's;
// - first purchases costing more than the creation level rolled.
//
// The ledger's `rolled` is the client's roll, as every pool's is, and is not
// re-bounded here; its `spent` and `banked` are not read, because the items are
// the truth they are derived from (js/bio-e-builder.js withSpending).
//
// A construct whose ledger carries the PURCHASE RECORD (`bought` per row, plan
// sys-03 row 15: a character started above level 1 spends each level's Bio-E
// in the Advancement step) is judged by replaying it instead (bioERecordViolation
// below), so a later level's purchases and upgrades are allowed there and
// nowhere else. One without a record keeps the creation-only rules above.
export function bioEViolations({ cls, entries, rows, level = 1 }) {
  const list = Array.isArray(entries) ? entries : [];
  if (!list.length) return [];
  const out = [];
  const bySlug = new Map((Array.isArray(rows) ? rows : []).map((r) => [r.slug, r]));
  const pools = Array.isArray(cls?.bio_e_pools) ? cls.bio_e_pools.filter((p) => p && typeof p.construct === 'string') : [];
  // The slots the class grows at this level, by construct, each with its pool.
  const slots = new Map();
  for (const s of bioESlots(cls, Number.isInteger(level) && level >= 1 ? level : 1)) {
    if (!slots.has(s.construct)) slots.set(s.construct, []);
    slots.get(s.construct).push(pools[s.pool]);
  }
  const seen = new Map();
  const refuse = (construct, message) => out.push({ rule: 'bio_e', construct, message });
  for (const e of list) {
    const k = seen.get(e.construct) || 0;
    seen.set(e.construct, k + 1);
    const name = constructLabel(e.construct);
    const grown = slots.get(e.construct) || [];
    if (!grown.length) {
      refuse(e.construct, `${cls?.name || 'This class'} grows no ${name}`);
      continue;
    }
    if (k >= grown.length) {
      refuse(e.construct, `${cls?.name || 'This class'} grows ${grown.length} ${name} at level ${level}; this character holds more`);
      continue;
    }
    const pool = grown[k];
    const metabolism = e.metabolism ?? null;
    if (metabolism != null && metabolism !== '') {
      if (!takesMetabolism(e.construct)) {
        refuse(e.construct, `a ${name} takes no metabolism`);
        continue;
      }
      if (!Object.hasOwn(METABOLISM_BIO_E, String(metabolism).trim().toLowerCase())) {
        refuse(e.construct, `${metabolism} is not a metabolism`);
        continue;
      }
    }
    if (bioEHasRecord(e.ledger)) {
      const why = bioERecordViolation(e, pool, rows, level);
      if (why) refuse(e.construct, `${name}: ${why}`);
      continue;
    }
    const created = Number.isInteger(e.ledger?.[0]?.level) ? e.ledger[0].level : null;
    // One entry per slug, however the request split it.
    const held = [];
    for (const it of Array.isArray(e.items) ? e.items : []) {
      const n = Number.isInteger(it?.count) ? it.count : 1;
      if (n < 1) continue;
      const h = held.find((x) => x.slug === it.slug);
      if (h) { h.count += n; if (h.level !== it.level) h.level = 'mixed'; }
      else held.push({ slug: it.slug, count: n, level: it.level ?? null });
    }
    let total = 0;
    for (const h of held) {
      const row = bySlug.get(h.slug);
      const label = `${name}: ${row?.name || h.slug}`;
      if (!row) { refuse(e.construct, `${name}: ${h.slug} is not in the Bio-E catalog`); continue; }
      const others = held.filter((x) => x !== h);
      const gate = bioEAllowed({ ...row, replaces: null }, pool, metabolism, others);
      if (!gate.ok) { refuse(e.construct, `${name}: ${gate.reason}`); continue; }
      const p = bioEPrice(row, h.count - 1);
      if (!p.ok) { refuse(e.construct, `${name}: ${p.reason}`); continue; }
      if (row.replaces || h.count > 1) {
        refuse(e.construct, `${label} is an upgrade, and nothing is upgraded at creation`);
        continue;
      }
      if (created == null || h.level !== created) {
        refuse(e.construct, `${label} is dated level ${h.level ?? 'none'}; creation buys at the level `
          + `the ${name} was grown${created == null ? ', and it has no Bio-E rolled' : ` (${created})`}`);
        continue;
      }
      total += Number.isInteger(row.cost) ? row.cost : 0;
    }
    if (total > 0) {
      const cleared = (e.ledger || []).map((r) => ({ ...r, spent: null, banked: null }));
      const s = bioESpend(cleared, created, total);
      if (!s.ok) refuse(e.construct, `${name}: ${s.reason}`);
    }
  }
  return out;
}

// One construct with a purchase record, or '' when it stands: the ledger runs
// no further than the character's level, the record replays through every rule
// of js/bio-e.js (each level spends what it rolled and banked, one step per
// item per level, no upgrade at creation, every gate at the moment of
// purchase), and what it sent as held and as spent is what the replay leaves.
function bioERecordViolation(e, pool, rows, level) {
  const ledger = Array.isArray(e.ledger) ? e.ledger : [];
  const past = ledger.find((r) => r.level > level);
  if (past) return `its ledger runs to level ${past.level}, past the character's ${level}`;
  for (const [i, r] of ledger.entries()) {
    if (i && r.level <= ledger[i - 1].level) return 'its ledger is not one row per level, lowest first';
  }
  const r = bioEReplay(ledger, rows, { pool, metabolism: e.metabolism ?? null, judge: true });
  if (!r.ok) return r.reason;
  const key = (list) => JSON.stringify((Array.isArray(list) ? list : [])
    .map((h) => [h.slug, Number.isInteger(h.count) ? h.count : 1, h.level ?? null]).sort());
  if (key(e.items) !== key(r.items)) {
    return `the items held are not what its purchase record bought (${r.items.map((h) => `${h.slug} x${h.count}`).join(', ') || 'nothing'})`;
  }
  for (const [i, row] of ledger.entries()) {
    if ((row.spent ?? 0) !== (r.ledger[i].spent ?? 0)) {
      return `level ${row.level} says ${row.spent ?? 0} Bio-E spent; its purchases cost ${r.ledger[i].spent ?? 0}`;
    }
  }
  return '';
}

// The numbers a character is created holding must BE numbers. `skills` and
// `attributes` are stored as the request sent them, and the sheet draws a
// skill's percentage and an attribute into its markup, so a string in one of
// them was markup on every screen that opened the character - the owner's, the
// G.M.'s and the table's. Its own function and not a rule in validateCharacter,
// which checks nothing at all for a character whose class was retired.
// Absent and null pass: a Weapon Proficiency has no percentage.
const SKILL_NUMBERS = ['pct', 'per_level', 'iq_bonus', 'ppe_bonus'];
const isNumberOrAbsent = (v) => v == null || (typeof v === 'number' && Number.isFinite(v));
export function storedNumberProblems({ skills, attributes }) {
  const problems = [];
  if (skills != null && !Array.isArray(skills)) problems.push('skills must be a list');
  for (const s of Array.isArray(skills) ? skills : []) {
    for (const key of SKILL_NUMBERS) {
      if (!isNumberOrAbsent(s?.[key])) problems.push(`skill ${key} must be a number`);
    }
  }
  const attrs = attributes == null ? {} : attributes;
  if (typeof attrs !== 'object' || Array.isArray(attrs)) problems.push('attributes must be an object');
  else {
    for (const [attr, v] of Object.entries(attrs)) {
      if (!isNumberOrAbsent(v)) problems.push(`attribute ${attr.slice(0, 20)} must be a number`);
    }
  }
  return [...new Set(problems)];
}

export function validateCharacter({ character, cls, skills, attributes, abilities, catalog,
                                    powers, pools, system, powerCatalog,
                                    secondForm, traitRows = null, formRows = null, martialPowerRows = null,
                                    items = null, gearRows = null, gearRedirects = null,
                                    bioE = null, bioERows = null,
                                    programRows = null, programPicks = null, programParts = null,
                                    ppePurchases = null, spellRolls,
                                    enforcePools = false, enforcePenaltyExempt = false }) {
  // No class definition means no rules to check against. A character whose
  // class was retired must still be saveable — PR 2 made that survivable on
  // purpose, and refusing here would undo it.
  if (!cls) return { skipped: true, violations: [], warnings: [] };

  const violations = [];
  const warnings = [];

  // A character above level 1 whose XP is behind that level's threshold. Two
  // legitimate sources - a character CREATED at a starting level, and one a
  // G.M. levelled by hand - so this is a warning and never a violation. It
  // exists so the number is visible rather than silently inconsistent with the
  // level beside it.
  if (character?.level > 1 && Number.isFinite(character?.xp)) {
    const needed = thresholdFor(xpTableFor(cls), character.level);
    if (needed != null && character.xp < needed) {
      warnings.push({
        rule: 'xp_below_level', level: character.level, xp: character.xp, needed,
        message: `Level ${character.level} normally needs ${needed} XP; this character has ${character.xp}`,
      });
    }
  }

  // The usual structure is a race and then an occupation. A racial class that
  // grants nothing to CHOOSE - no related, no secondary - is not a playable
  // character on its own: a Demigod alone has no skills at all, and a Chiang-Ku
  // has twenty-four body skills and nothing the player picked.
  //
  // A warning and never a violation. Some races legitimately stand alone, the
  // pairing is a convention rather than a rule the books state as one, and a
  // character part-way through being built must still save.
  //
  // `occ_id` is set by combineClasses, so its absence means no occupation was
  // composed in - and when none was, `cls` IS the racial class, which is what
  // makes the check readable here at all.
  if (!cls.occ_id && needsOccupation(cls)) {
    warnings.push({
      rule: 'no_occupation',
      class_id: cls.id ?? null,
      message: `${cls.name || 'This racial class'} grants no related or secondary skills, `
        + 'so it has nothing for the player to choose - it is normally paired with an O.C.C.',
    });
  }
  // A Military Occupational Specialty. The class offering one says "select one
  // area of specialty, gain all skills under that MOS", so a character with
  // none chosen is missing a package nothing else will mention.
  //
  // Since BOOK-INGEST-AUDIT.md F82 a class may ask for SEVERAL, and this counts
  // them. Still a warning and not a violation, which is the posture the rule
  // has always had and docs/race-and-occupation.md states outright - a short
  // count is an unfinished build, not an illegal one, and the create endpoint
  // must not start refusing characters it accepted yesterday.
  const mosCfg = cls.skills?.mos;
  if (mosCfg && Array.isArray(mosCfg.options) && mosCfg.options.length) {
    const want = Number.isFinite(mosCfg.choose) && mosCfg.choose > 0 ? mosCfg.choose : 1;
    const chosen = mosList(character?.mos);
    const known = chosen.filter((id) => mosCfg.options.some(
      (o) => String(o.id || o.name).toLowerCase() === id.toLowerCase()));
    const dangling = chosen.filter((id) => !known.includes(id));
    if (known.length < want) {
      warnings.push({
        rule: 'mos_unchosen',
        class_id: cls.id ?? null,
        options: mosCfg.options.map((o) => o.name),
        chosen: known.length,
        want,
        // A class naming its choice (`skills.mos.label`) is told about it by
        // that name; every other class keeps its message word for word.
        message: mosCfg.label
          ? `${cls.name || 'This class'}: ${mosHeading(mosCfg, want)}, ${known.length} of ${want} chosen, `
            + `so ${want - known.length === 1 ? 'a skill package is' : 'skill packages are'} missing.`
          : want === 1
          ? `${cls.name || 'This class'} offers a Military Occupational Specialty `
            + 'and none is chosen, so its skill package is missing.'
          : `${cls.name || 'This class'} grants ${want} Military Occupational Specialties `
            + `and ${known.length} ${known.length === 1 ? 'is' : 'are'} chosen, `
            + 'so the rest of its skill packages are missing.',
      });
    }
    // The class was edited under a saved character. Say which ones are gone -
    // and separately from the count, because a character can be short AND hold
    // a dangling id, and the two have different fixes.
    for (const id of dangling) {
      warnings.push({
        rule: 'mos_unknown',
        class_id: cls.id ?? null,
        mos: id,
        options: mosCfg.options.map((o) => o.id || o.name),
        message: `"${id}" is not a specialty ${cls.name || 'this class'} offers, `
          + 'so none of its skills are being granted.',
      });
    }
  }
  // The martial art forms studied (N&S p8, p47, p81-82; js/martial-forms.js).
  // Judged only when the caller hands over the catalog rows (`formRows`),
  // which the create endpoint does: a form the class does not offer, an
  // exclusive form it may not take or beside a second, a form whose entrance
  // requirements the unmodified attributes miss, or one more form than the
  // class studies REFUSES. None chosen is a warning, as an unchosen M.O.S. is.
  if (Array.isArray(formRows)) {
    const found = martialArtsFindings({ cls, held: character?.martial_arts, catalog: formRows,
      attributes, system });
    violations.push(...found.violations);
    warnings.push(...found.warnings);
  }
  // The level-1 Martial Art Powers (N&S p82-85, p116-120; plan sys-04 row 11),
  // held in `powers` as type 'martial_art'. Judged only when the caller hands
  // over both the form rows and the power rows (`martialPowerRows`), which the
  // create endpoint does: one pick more than the held forms and the class
  // grant at level 1, a pick outside its form's categories, another form's
  // kata, a power above its level, an evil-only power on a character who is
  // not evil, or a `granted` power nothing grants REFUSES. Picks left unmade
  // warn.
  if (Array.isArray(formRows) && Array.isArray(martialPowerRows)) {
    const found = martialPowerFindings({ cls, held: character?.martial_arts, formCatalog: formRows,
      powerCatalog: martialPowerRows, system, alignment: character?.bio?.alignment ?? null, chosen: powers });
    violations.push(...found.violations);
    warnings.push(...found.warnings);
  }
  // A Splicer's constructs and the Bio-E spent on them (bioEViolations above).
  // Judged only when the caller hands over the `bio_e_items` rows the
  // constructs name (`bioERows`), which the create endpoint does.
  if (Array.isArray(bioERows)) {
    violations.push(...bioEViolations({ cls, entries: bioE, rows: bioERows,
      level: Number.isInteger(character?.level) ? character.level : 1 }));
  }
  // Named skill programs picked by kind (N&S printed 47-55; plan sys-04 row
  // 16). Judged only when the caller hands over the game's program rows
  // (`programRows`), which the create endpoint does for a class with
  // `skills.program_picks`: a program in a slot whose kind or names it does
  // not fit, one held twice, a slot holding a different number than it takes,
  // a program the game lacks, or a select-N part answered with the wrong
  // number or a skill it does not offer REFUSES. The wizard holds the step
  // until none is left, so only a crafted request or a client bug sends one.
  if (Array.isArray(programRows)) {
    violations.push(...programFindings({ cls, picks: programPicks, parts: programParts,
      catalog: programRows, system: system ?? cls.system ?? null }));
  }
  // A totem animal (BOOK-INGEST-AUDIT.md F56). Warned rather than refused, like
  // the MOS: Spirit West printed 37 says every Native American has one, and a
  // character with none is missing skills and bonuses nothing else mentions.
  // composeClass sets `totem_chosen` only when the row resolved, so a stored
  // slug without it means the catalog no longer has that animal.
  if (cls.totem) {
    const chosen = character?.totem;
    if (!chosen) {
      warnings.push({
        rule: 'totem_unchosen',
        class_id: cls.id ?? null,
        message: `${cls.name || 'This class'} picks a totem animal and none is chosen, `
          + 'so its skills and bonuses are missing.',
      });
    } else if (!cls.totem_chosen) {
      warnings.push({
        rule: 'totem_unknown',
        class_id: cls.id ?? null,
        totem: String(chosen),
        message: `"${chosen}" is not a totem in the catalog, so none of its skills or bonuses `
          + 'are being granted.',
      });
    }
  }

  // ─── gear ───
  // Judged only when the caller hands over the catalog rows of the items
  // picked (`gearRows`), which the create endpoint does. In a closed-gear game
  // (Splicers) an item from another game, or a metal one on a class the
  // Nanobot Plague attacks, REFUSES - the wizard does not offer it, so only a
  // crafted request or a stale draft sends one. Gear the class's
  // `equipment_starting` names passes whatever it is: the book handed it over.
  if (Array.isArray(gearRows)) {
    const byId = new Map(gearRows.map((r) => [Number(r.id), r]));
    const granted = grantedGearSlugs(cls, gearRedirects || {});
    for (const it of Array.isArray(items) ? items : []) {
      const row = it?.item_id != null ? byId.get(Number(it.item_id)) : null;
      if (!row || granted.has(String(row.slug).toLowerCase()) || gearOffered(row, cls)) continue;
      const metal = !!Number(row.metal);
      const ownGame = row.system == null || row.system === 'both' || row.system === cls.system;
      violations.push({
        rule: 'gear_not_offered', item: row.name, slug: row.slug, system: row.system ?? null, metal,
        message: !ownGame
          ? `${row.name} is ${row.system} gear, and a ${cls.system} character takes only its own game's gear`
          : `${row.name} is metal, and the Nanobot Plague bars metal gear to ${cls.name || 'this class'}`,
      });
    }
    // The Implant/Cyber Expense Account (N&S p17, p49-55), by the module the
    // Equipment step refuses by: spent past the sum, the count or a kind's cap.
    violations.push(...cyberAccountFindings(cyberAccountState({ cls, items, rows: gearRows, redirects: gearRedirects })));
  }

  const list = Array.isArray(skills) ? skills : [];
  const level = Number.isFinite(character?.level) ? character.level : 1;

  // The catalog wins over the stored value, which is "Class" on every O.C.C.
  // skill and therefore useless for a category check.
  const categoryOf = (s) => catalog?.get(norm(s.name)) ?? s.category;

  // ─── attribute minimums ───
  // "none" was once encoded as a literal requirement by the importer; an
  // absent, null or "none" value means no requirement.
  const reqs = cls.attribute_requirements;
  if (reqs && typeof reqs === 'object') {
    for (const [attr, min] of Object.entries(reqs)) {
      if (min == null || norm(min) === 'none') continue;
      const needed = parseInt(min, 10);
      if (!Number.isFinite(needed)) continue;
      const have = parseInt(attributes?.[attr], 10);
      if (!Number.isFinite(have)) {
        violations.push({ rule: 'attribute_missing', attribute: attr,
          message: `${attr} is required (minimum ${needed}) but not set` });
      } else if (have < needed) {
        violations.push({ rule: 'attribute_minimum', attribute: attr, needed, have,
          message: `${attr} is ${have}, below the class minimum of ${needed}` });
      }
    }
  }

  // ─── skill counts ───
  const related = list.filter((s) => s.type === 'related');
  const secondary = list.filter((s) => s.type === 'secondary');

  // THROUGH THE CHOSEN ABILITIES, because one of them may state the count.
  // BOOK-INGEST-AUDIT.md F24: the Gypsy - The Gifted's psionic band is picked
  // as an ability, and a master's band sets `related_skills_count: 0` where the
  // class itself lists four. Reading `cls` raw here would let the wizard offer
  // zero while this endpoint still accepted four - the same client/server
  // disagreement RETRO-AUDIT R18 was filed about, in the file that says so.
  //
  // Narrow on purpose: only the ALLOWANCE is computed from the composed class.
  // `applyAbilities` also folds bonuses, psionics and magic, and every other
  // check below still reads `cls` exactly as it did before. It returns `cls`
  // untouched when nothing was chosen, so a character with no abilities is
  // unaffected.
  const relatedMax = relatedAllowance(applyAbilities(cls, abilities), level);
  // A Hand to Hand style the class changes FOR FREE - the Crazy's Assassin, "if
  // an evil alignment" and at no stated price - sits in a related row and spent
  // no pick, so it is not counted against the allowance. Only the refund is
  // applied here; a style that costs MORE than its row is advisory, below.
  const h2hExtra = handToHandSurcharge(cls, list);
  const relatedHeld = related.length + Math.min(0, h2hExtra);
  if (relatedHeld > relatedMax) {
    violations.push({ rule: 'related_count', have: relatedHeld, allowed: relatedMax,
      message: `${relatedHeld} related skills, but this class allows ${relatedMax} at level ${level}` });
  }

  // ─── the price of a Hand to Hand style (advisory) ───
  // A class may charge more than the one pick a style occupies - "Expert at the
  // cost of two O.C.C. Related Skills, or Martial Arts for three"
  // (js/hand-to-hand.js). The price is charged where the style is BOUGHT: the
  // wizard's Skills step and the two pick endpoints. Here it is REPORTED and
  // never enforced, for the reason the choice groups below are not: every
  // character saved before the price was data paid one pick, and a violation
  // would refuse those characters every later pick they are owed - for a
  // decision nobody offered them the chance to make differently.
  for (const s of list) {
    if ((s.type !== 'related' && s.type !== 'secondary') || !isHandToHand(s.name)) continue;
    if (handToHandCost(cls, s.name) === null && !s.override) {
      warnings.push({ rule: 'hand_to_hand_not_offered', skill: s.name,
        message: `${s.name} is not a Hand to Hand style ${cls.name || 'this class'} offers` });
    }
  }
  if (h2hExtra > 0 &&related.length + h2hExtra > relatedMax) {
    warnings.push({ rule: 'hand_to_hand_cost', have: related.length + h2hExtra, allowed: relatedMax,
      message: `${related.length} related skills plus ${h2hExtra} more for the Hand to Hand style's price is `
        + `${related.length + h2hExtra}, and this class allows ${relatedMax} at level ${level}` });
  }

  const secondaryMax = secondaryAllowance(cls, level);
  if (secondary.length > secondaryMax) {
    violations.push({ rule: 'secondary_count', have: secondary.length, allowed: secondaryMax,
      message: `${secondary.length} secondary skills, but this class allows ${secondaryMax} at level ${level}` });
  }

  // ─── categories ───
  // Secondary skills are deliberately unrestricted BY THE CLASS; only related
  // picks are bounded by the class's category list. A GAME can bound them for
  // every class at once - Splicers printed 186 - and that list is
  // secondaryCategoriesFor's (js/categories.js), the one the wizard's picker
  // and the level-up grants read. The campaign's game decides, as it does for
  // powers below; the class's own `system` stands in when no campaign is
  // given. A skill explicitly marked as an override was allowed by a human
  // and is legal — that is what the flag means.
  const secondaryAllowed = secondaryCategoriesFor(system ?? cls.system);
  if (secondaryAllowed) {
    for (const s of secondary) {
      if (s.override) continue;
      const cat = categoryOf(s);
      if (!categoryAllows(secondaryAllowed, { name: s.name, category: cat })) {
        violations.push({ rule: 'secondary_category', skill: s.name, category: cat ?? null,
          message: `${s.name} cannot be taken as a Secondary skill in this game` });
      }
    }
  }
  const allowed = cls.skills?.occ_related_skills?.categories;
  if (Array.isArray(allowed) && allowed.length) {
    for (const s of related) {
      if (s.override) continue;
      const cat = categoryOf(s);
      // categoryAllows() also enforces the per-category limits the books state
      // — "Espionage: Escape Artist only", "Physical: any except Acrobatics".
      // Shared with the wizard's picker so the two cannot disagree about what
      // is legal.
      if (!categoryAllows(allowed, { name: s.name, category: cat })) {
        const known = allowed.some((c) => norm(categoryName(c)) === norm(cat));
        violations.push({ rule: 'related_category', skill: s.name, category: cat ?? null,
          message: known
            ? `${s.name} is not one this class allows within ${cat}`
            : `${s.name} is ${cat || 'uncategorised'}, which this class does not allow as a related skill` });
      }
    }
  }

  // ─── per-category floors ───
  // "Select 8 other skills, but at least two must be selected from espionage
  // and two from rogue skills" (Phase World printed 83). BOOK-INGEST-AUDIT.md
  // F6. Classes across several books state a floor like this, and until the
  // `minimums` block existed every one of them offered all its picks freely.
  //
  // A floor that is merely unmet may still be met by the picks not yet spent, so
  // only an UNREACHABLE one is a violation - relatedFloorStatus() owns that
  // arithmetic and the wizard's display comes through the same function, which
  // is what stops the two disagreeing about whether a character is legal.
  //
  // THE FLOOR IS COUNTED OVER EVERY RELATED SKILL, WHICH IS DELIBERATELY WEAKER
  // THAN THE BOOK. Each of these classes says "at least two of the EIGHT", and
  // then grants more picks on a schedule; a stored skill row records no level,
  // so the first eight cannot be told from the two granted at level three. The
  // weaker reading never refuses a character the book allows, which is the side
  // to err on when the alternative is refusing a save.
  const status = relatedFloorStatus(cls, related.map((s) => categoryOf(s)), relatedMax);
  if (status.unreachable) {
    const describe = (f) => `${f.count} from ${f.categories.join(' or ')} (has ${f.have})`;
    violations.push({
      rule: 'related_minimum',
      needed: status.short.map((f) => ({ count: f.count, categories: f.categories, have: f.have })),
      remaining: status.remaining,
      message: `${cls.name || 'This class'} requires at least `
        + `${status.short.map(describe).join(' and ')} among its related skills, `
        + `and ${status.remaining === 0 ? 'every pick is spent'
            : `only ${status.remaining} pick${status.remaining === 1 ? ' is' : 's are'} left`}`,
    });
  }

  // ─── choice groups (advisory) ───
  // An occ_skills entry with no name is a choice: "pick 2 of these". A
  // character does not record which group a skill was taken for, so a skill the
  // class also grants BY NAME in the same category is indistinguishable from a
  // chosen one. That both over- and under-counts, so this is reported and never
  // enforced — blocking a save on an approximation would be worse than the gap
  // it closes.
  for (const entry of cls.skills?.occ_skills || []) {
    if (!isChoiceGroup(entry)) continue;
    const want = parseInt(entry.choose, 10);
    if (!Number.isFinite(want) || want <= 0) continue;

    const held = list.filter((s) => matchesGroup(s, entry, categoryOf)).length;
    if (held < want) {
      warnings.push({ rule: 'choice_group', choose: want, have: held,
        from: entry.from ?? entry.categories ?? null,
        message: `Looks short of ${want} from ${describeGroup(entry)} (counted ${held}) — approximate` });
    }
  }

  // Duplicates are always wrong, whatever the counts say.
  const seen = new Set();
  for (const s of list) {
    const key = norm(s.name);
    if (!key) continue;
    if (seen.has(key)) {
      violations.push({ rule: 'duplicate_skill', skill: s.name, message: `${s.name} is listed twice` });
    }
    seen.add(key);
  }

  // ─── a stage's O.C.C. skill penalty ───
  // "All O.C.C. skills -20% but one" (In the Face of Death printed 111-112):
  // the player keeps that many at full value, flagged `penalty_exempt` on the
  // rows. A different number is a VIOLATION where the character is being made
  // (`enforcePenaltyExempt`, which the create endpoint sets): that is where the
  // choice is taken, and the wizard will not leave the Skills step without it.
  // Anywhere else it is a warning, because nothing after creation re-asks it:
  // moving a kid up an age band on the sheet changes the stage and not the
  // skills, and refusing that would strand the character at its old band.
  const penalty = occSkillPenalty(cls);
  const flagged = list.filter((s) => s?.penalty_exempt === true);
  if (penalty) {
    const want = occPenaltyExemptWanted(penalty, list);
    const misplaced = flagged.filter((s) => s.type !== 'occ');
    const kept = flagged.length - misplaced.length;
    if (kept !== want || misplaced.length) {
      const finding = { rule: 'occ_penalty_exempt', have: kept, wanted: want,
        message: misplaced.length
          ? `Only O.C.C. skills can be kept at full value, not ${misplaced.map((s) => s.name).join(', ')}`
          : `This stage keeps ${want} O.C.C. skill${want === 1 ? '' : 's'} at full value; ${kept} ${kept === 1 ? 'is' : 'are'} marked` };
      (enforcePenaltyExempt ? violations : warnings).push(finding);
    }
  }

  // ── what P.P.E. bought (js/ppe-purchases.js) ──
  // Priced by the create endpoint, which alone sends it: a list the class does
  // not sell, or one that eats into the P.P.E. that must stay, refuses.
  if (ppePurchases) violations.push(...ppePurchases.findings);

  // ── chosen abilities ──────────────────────────────────────────────────────
  // The wizard enforces the count, the offered list and repeatability at pick
  // time; until now nothing re-checked them, so a direct API call could save a
  // Godling with five powers. Same posture as the skill rules: what a player
  // CHOSE gets a boundary, and anything a class edit could have caused warns
  // instead of blocking.
  //
  // A `{ name, gm: true }` entry is a ruling, not a pick — the Demigod's "most
  // have ONE extra power, similar to the godly parent's" is assigned by hand —
  // so it is exempt from the count and never checked against the offered list,
  // the same reasoning that makes an `override: true` skill legal by definition.
  {
    const groups = (cls.special_abilities || []).filter(isAbilityChoice);
    // By the character's LEVEL: a group picked at set levels allows one more
    // round of `choose` for each of its levels reached (BOOK-INGEST-AUDIT F116).
    // A group with no `at_levels` allows `choose`, as it always did.
    const allowed = groups.reduce((n, g) => n + abilityGroupAllowance(g, level), 0);
    const offered = new Set(abilityOptions(cls).map(norm));
    const defs = new Map((cls.special_abilities || [])
      .filter(isAbilityDefinition).map((d) => [norm(d.name), d]));
    const picks = normalizeAbilities(abilities);

    // One BOUGHT with P.P.E. is no free pick, while the class still sells it.
    const sold = new Set(ppePurchaseNames(cls, 'ability').map(norm));
    const player = picks.filter((p) => !p.gm && !(p.purchased && sold.has(norm(p.name))));
    if (player.length > allowed) {
      violations.push({ rule: 'ability_count', have: player.length, allowed,
        message: `${player.length} chosen power${player.length === 1 ? '' : 's'}, `
          + `but this class allows ${allowed}` });
    }
    for (const p of player) {
      if (!offered.has(norm(p.name))) {
        warnings.push({ rule: 'ability_unknown', name: p.name,
          message: `${p.name} is not a power this class offers — the class may have `
            + 'been edited since this character was built' });
      }
    }
    // Repeats count player and G.M. copies together: holding a power twice is
    // holding it twice, whoever granted the second.
    const times = new Map();
    for (const p of picks) times.set(norm(p.name), (times.get(norm(p.name)) || 0) + 1);
    for (const [key, n] of times) {
      if (n < 2) continue;
      const def = defs.get(key);
      const label = def?.name || picks.find((p) => norm(p.name) === key).name;
      if (def && def.repeatable !== true) {
        violations.push({ rule: 'ability_repeat', name: label, times: n,
          message: `${label} is taken ${n} times, but cannot be taken more than once` });
      } else if (n > 2) {
        warnings.push({ rule: 'ability_repeat', name: label, times: n,
          message: `${label} is taken ${n} times — the book says twice` });
      }
    }

    // An ability that names occupations (occ_options - the Godling's Magic
    // Powers) is satisfied by one of them being the character's occupation.
    // A warning and never a violation: a class edit is not the player's
    // fault, and an old character must keep saving.
    const occNeed = abilityOccOptions(cls, picks.map((p) => p.name));
    if (occNeed && (!character?.occ_class_id || !occNeed.options.includes(character.occ_class_id))) {
      warnings.push({ rule: 'ability_occ', name: occNeed.name,
        message: `${occNeed.name} expects one of these occupations composed in: `
          + occNeed.options.join(', ')
          + (character?.occ_class_id ? ` - this character has ${character.occ_class_id}` : ' - this character has none') });
    }
  }

  // ── creation-time powers ──────────────────────────────────────────────────
  // The spells and psionic powers a character is CREATED holding. Level-up and
  // banked-pick spends have always gone through resolvePowerPicks; creation was
  // the door left open — a crafted request could know every spell in the book
  // at level 1. Checked only when the caller supplies `powers`, which is the
  // create endpoint and the audit; the level-up paths keep their own machinery.
  //
  // The powers a class grants OUTRIGHT (magic.spells, psionics.powers) are
  // exempt: they are granted, not chosen, and the class may legitimately name
  // ones the catalog does not hold yet — a visible gap by design.
  //
  // A creation pick does not record which grant it spent (gained_at_level lands
  // only on level-up picks), so per-grant attribution is impossible — the same
  // reason skill choice-groups warn. Counts are checked against the TOTAL
  // allowance, and a pick passes the cap checks if ANY applicable pool admits
  // it. That under-enforces at the seams and can never refuse a legal build.
  if (Array.isArray(powers)) {
    // A class that ROLLS its starting invocations is counted against the roll the
    // create endpoint was sent. The audit passes none, nothing having kept it,
    // and judges against the most the dice allow.
    const rolledStart = spellRolls !== undefined && !!startingDice(cls);
    const rollProblem = rolledStart ? startingRollsProblem(cls, spellRolls) : null;
    if (rolledStart) cls = withStartingRolls(cls, spellRolls);
    const LABELS = { spell: 'spell', psionic: 'psionic power', super: 'super ability',
                     talent: 'talent', talent_purchase: 'bought talent',
                     psionic_purchase: 'bought psionic power' };
    // "super abilitys" is what appending an s produces, so the plural is stated
    // rather than derived - the third kind is the first whose name does not
    // pluralise by suffix.
    const PLURALS = { spell: 'spells', psionic: 'psionic powers', super: 'super abilities',
                      talent: 'talents', talent_purchase: 'bought talents',
                      psionic_purchase: 'bought psionic powers' };
    const label = (kind) => LABELS[kind] || kind;
    const plural = (kind, n) => (n === 1 ? label(kind) : (PLURALS[kind] || `${label(kind)}s`));
    // A BOUGHT Talent is counted apart from the free ones (BOOK-INGEST-AUDIT
    // F101): it is still `type: 'talent'` on the character, marked `purchased`,
    // and it draws on the purchase allowance rather than on the free picks. So
    // the TYPES a stored power may have are four, and the KINDS it is counted
    // under are six: a psionic power bought with P.P.E. (js/ppe-purchases.js)
    // is counted apart from the free picks the same way.
    const TYPES = ['spell', 'psionic', 'super', 'talent'];
    const KINDS = [...TYPES, 'talent_purchase', 'psionic_purchase'];
    const auto = {
      spell: new Set((cls.magic?.spells || []).map(norm).filter(Boolean)),
      psionic: new Set((cls.psionics?.powers || []).map(norm).filter(Boolean)),
      super: new Set((cls.super_abilities?.abilities || []).map(norm).filter(Boolean)),
      talent: new Set((cls.talents?.talents || []).map(norm).filter(Boolean)),
      // Nothing is granted outright as a purchase.
      talent_purchase: new Set(),
      psionic_purchase: new Set(),
    };
    // The catalog a kind is looked up in.
    const catalogOf = (kind) => (kind === 'talent_purchase' ? 'talent'
      : kind === 'psionic_purchase' ? 'psionic' : kind);
    const entries = powers
      .filter((p) => p && TYPES.includes(p.type) && norm(p.name))
      .map((p) => ({ kind: p.purchased && ['talent', 'psionic'].includes(p.type) ? `${p.type}_purchase` : p.type,
                     type: p.type, name: String(p.name).trim(), form: p.form }));

    const seenPowers = new Set();
    for (const e of entries) {
      // By TYPE, so a Talent held both free and bought is still a duplicate.
      const k = e.type + ':' + norm(e.name);
      if (seenPowers.has(k)) {
        violations.push({ rule: 'duplicate_power', name: e.name,
          message: `${e.name} is listed twice — a power is learned once` });
      }
      seenPowers.add(k);
    }

    const chosen = Object.fromEntries(KINDS.map((k) => [k, []]));
    for (const e of entries) if (!auto[e.kind].has(norm(e.name))) chosen[e.kind].push(e);

    // Everything the character may draw from: the starting selection, plus the
    // grants of every level climbed to a starting level above 1 — the same
    // grants powerGrantsFor banks for a live level-up.
    const grants = powerGrantsFor(cls, 1, level);
    // The starting selection is a LIST of groups, not one group — a book may
    // split it across restrictions ("3 Physical + 1 Super"), and a spell pick
    // may be bounded by a named list the way a psionic one always could. Both
    // shapes come out of `startingGroups`, which the wizard reads too; two
    // readers of one shape is one drift less than two builders of it.
    //
    // Assembled the same way it was when the starting pick was a single group,
    // because everything below already handles several groups with different
    // gates — that is what the level-up grants are.
    const pool = {
      spell: [...startingGroups(cls, 'spell'), ...grants.filter((g) => g.kind === 'spell')],
      psionic: [...startingGroups(cls, 'psionic'), ...grants.filter((g) => g.kind === 'psionic')],
      // `grants` never carries kind 'super' today: powerGrantsFor assembles
      // spells and psionics only, and no class in the catalog grants a super
      // ability on levelling. The filter is written the same way anyway so that
      // wiring the level-up side later is one change in one place rather than a
      // silently missing pool here.
      super: [...startingGroups(cls, 'super'), ...grants.filter((g) => g.kind === 'super')],
      // Talents DO carry level-up grants, which is the difference from the line
      // above: the book gives a free Talent at levels four, seven, ten and
      // twelve, so `grants` really does contain kind 'talent' and a character
      // built at level 7 is allowed the ones climbed past.
      talent: [...startingGroups(cls, 'talent'), ...grants.filter((g) => g.kind === 'talent')],
      // The purchases start AT level one (printed 106), which `grants` - asked
      // from level 1, exclusive - does not include, so they are asked for from 0.
      talent_purchase: powerGrantsFor(cls, 0, level).filter((g) => g.kind === 'talent_purchase'),
      // One of each power the class sells.
      psionic_purchase: ppePurchaseNames(cls, 'psionic').map((n) => ({ count: 1, from: [n] })),
    };

    // No roll and no spells is an unfinished build, not an illegal one.
    if (rollProblem && (spellRolls || chosen.spell.length)) {
      violations.push({ rule: 'spell_rolls', message: `Starting invocations: ${rollProblem}` });
    }
    for (const kind of KINDS) {
      const allowance = pool[kind].reduce((n, g) => n + g.count, 0);
      if (chosen[kind].length > allowance) {
        violations.push({ rule: 'power_count', kind, have: chosen[kind].length, allowed: allowance,
          message: allowance === 0
            ? `${chosen[kind].length} chosen ${plural(kind, chosen[kind].length)}, `
              + `but this class grants none to choose`
            : `${chosen[kind].length} chosen ${plural(kind, chosen[kind].length)}, `
              + `but this class allows ${allowance} at level ${level}` });
      }
    }

    if (powerCatalog) {
      // NULL and 'both' are unrestricted, the same reading every picker applies,
      // and a psionic power this system prices is this system's too.
      const inSystem = (row) => !system || !row.system || row.system === system || row.system === 'both'
        || !!row.priced_in?.includes(system);
      if (rolledStart && !rollProblem) {
        violations.push(...startingFormFindings(cls, chosen.spell.map((e) => ({ name: e.name, form: e.form,
          level: powerCatalog.spell?.get(norm(e.name))?.level })),
        grants.filter((g) => g.kind === 'spell').reduce((n, g) => n + g.count, 0)));
      }
      // One set per KIND, derived rather than listed. It was a literal of three
      // when F76 added 'talent' to KINDS, so the loop below read
      // `listNames.talent.has` off undefined and THREW for any character created
      // holding a chosen Talent - the create route answered 500.
      const listNames = Object.fromEntries(KINDS.map((k) => [k, new Set()]));
      for (const kind of KINDS) {
        for (const g of pool[kind]) for (const n of g.from || []) listNames[kind].add(norm(n));
      }
      // The cap pools are the ones NOT bounded by a named list — a list slot is
      // bounded by the list, not by a spell level or a category.
      const capPools = pool.spell.filter((g) => !(g.from && g.from.length));
      const spellLevelsOpen = capPools.some((g) => !g.spell_levels);
      const allowedLevels = new Set(capPools.flatMap((g) => g.spell_levels || []));
      // The same pools gate a spell's TRADITION (BOOK-INGEST-AUDIT F57): a
      // level-gated pick reaches warlock, ocean, dolphin, spellsong, cloud or
      // shaman spells only where the class allows that tradition. NULL on a pool
      // is a pre-055 banked grant and stays unrestricted.
      const traditionsOpen = capPools.some((g) => g.traditions == null);
      const allowedTraditions = new Set(capPools.flatMap((g) => (g.traditions || []).map(norm)));
      // A spell the campaign's system retells is picked as the retelling only,
      // where every pool that could have paid for it says so.
      const retoldIn = capPools.map((g) => retoldSpells(powerCatalog.retellings, system, g.traditions));
      const catPools = pool.psionic.filter((g) => !(g.from && g.from.length));
      const categoriesOpen = catPools.some((g) => !g.categories);
      // categoryAllows per POOL rather than over a flattened list: it takes the
      // FIRST entry whose name matches, so flattening would consult one pool's
      // `except` for another pool's category. Per pool is also the rule stated
      // above - a pick passes if ANY applicable pool admits it.
      //
      // BOOK-INGEST-AUDIT F69: this was a Set of norm()'d entries, and a
      // category entry may be an OBJECT narrowing what it admits since F16, so
      // an object became the string "[object object]", no power ever matched,
      // and the create endpoint answered 422. Three classes could not be saved
      // with the starting psionics their own books grant.
      const catAdmits = (row) => catPools.some((g) => !g.categories || categoryAllows(g.categories, row));
      const allowedCatNames = [...new Set(catPools.flatMap((g) => (g.categories || []).map(categoryLabel)))];
      // The super-ability gate is the TIER, and a tier is a plain string from a
      // closed set of two - so there is no categoryAllows equivalent to reach
      // for and no F69 trap to fall into. A pool stating no tiers takes both.
      const tierPools = pool.super.filter((g) => !(g.from && g.from.length));
      const tiersOpen = tierPools.some((g) => !g.tiers);
      const allowedTiers = new Set(tierPools.flatMap((g) => g.tiers || []));

      for (const kind of KINDS) {
        // With no pool at all, the count violation above already says it all.
        if (!pool[kind].length) continue;
        for (const e of chosen[kind]) {
          const row = powerCatalog[catalogOf(kind)]?.get(norm(e.name));
          if (!row) {
            violations.push({ rule: 'power_unknown', kind, name: e.name,
              message: `${e.name} is not in the ${label(kind)} catalog` });
            continue;
          }
          if (!inSystem(row)) {
            violations.push({ rule: 'power_system', kind, name: e.name,
              message: `${e.name} belongs to ${row.system}, not this campaign's system` });
            continue;
          }
          if (listNames[kind].has(norm(e.name))) {
            // On a list. A list slot that also carries a level cap (F61) must
            // fit it - but ONE pool that takes the spell is enough, so a spell
            // on an uncapped list, or inside any capped one's range, passes.
            const onLists = pool[kind].filter((g) => (g.from || []).some((n) => norm(n) === norm(e.name)));
            const fits = kind !== 'spell' || !Number.isFinite(row.level)
              || onLists.some((g) => !Array.isArray(g.spell_levels) || g.spell_levels.includes(row.level));
            if (fits) continue;
            const caps = [...new Set(onLists.flatMap((g) => g.spell_levels || []))].sort((a, b) => a - b);
            violations.push({ rule: 'power_level_cap', name: e.name, level: row.level,
              message: `${e.name} is a level ${row.level} spell; the list it is on allows spell `
                + `level${caps.length === 1 ? '' : 's'} ${caps.join(', ')}` });
            continue;
          }
          if (kind === 'spell') {
            if (!capPools.length) {
              violations.push({ rule: 'power_not_on_list', kind, name: e.name,
                message: `${e.name} is not on any list this class's spell picks draw from` });
            } else if (!spellLevelsOpen && Number.isFinite(row.level) && !allowedLevels.has(row.level)) {
              violations.push({ rule: 'power_level_cap', name: e.name, level: row.level,
                message: `${e.name} is a level ${row.level} spell; this class's picks allow `
                  + `spell level${allowedLevels.size === 1 ? '' : 's'} `
                  + [...allowedLevels].sort((a, b) => a - b).join(', ') });
            } else if (row.tradition && !traditionsOpen && !allowedTraditions.has(norm(row.tradition))) {
              violations.push({ rule: 'power_tradition', kind, name: e.name, tradition: row.tradition,
                message: `${e.name} is ${row.tradition} magic, and this class's spell picks do not draw `
                  + 'from that tradition' });
            } else if (retoldIn.every((names) => names.has(norm(e.name)))) {
              violations.push({ rule: 'power_retold', kind, name: e.name,
                message: `${e.name}: this game has its own version of that spell; pick that one` });
            }
          } else if (kind === 'super') {
            if (!tierPools.length) {
              violations.push({ rule: 'power_not_on_list', kind, name: e.name,
                message: `${e.name} is not on the list this class's super ability picks draw from` });
            } else if (!tiersOpen && row.tier && !allowedTiers.has(row.tier)) {
              violations.push({ rule: 'power_tier', name: e.name, tier: row.tier,
                message: `${e.name} is a ${row.tier} super ability; this class's picks allow `
                  + [...allowedTiers].join(', ') });
            }
          } else if (kind === 'talent' || kind === 'talent_purchase') {
            // THE LEVEL GATE, and it is the only mechanical one a Talent has: the
            // restriction lives on the ROW rather than on the grant, so it is
            // checked here rather than against a pool. Ten of the core book's 25
            // carry one.
            //
            // A VIOLATION and not a warning, matching the spell level cap directly
            // above: a level requirement is a mechanical rule the book states in
            // numbers, not a table judgement.
            if (Number.isFinite(row.min_character_level) && level < row.min_character_level) {
              violations.push({ rule: 'power_min_level', kind, name: e.name,
                level: row.min_character_level,
                message: `${e.name} is not available until level ${row.min_character_level}, `
                  + `and this character is level ${level}` });
            }
            // `prerequisite` and `form_required` are NOT checked, for the reason
            // resolvePowerPicks gives: one is free text naming either another
            // Talent or a Morphus characteristic, and nothing matches one against
            // a stored Morphus's results yet (migration 069 stores them).
          } else if (kind === 'psionic_purchase' || !catPools.length) {
            violations.push({ rule: 'power_not_on_list', kind, name: e.name,
              message: `${e.name} is not on the list this class's psionic picks draw from` });
          } else if (!categoriesOpen && row.category && !catAdmits(row)) {
            violations.push({ rule: 'power_category', name: e.name, category: row.category,
              message: `${e.name} is a ${row.category} power; this class's picks allow `
                + allowedCatNames.join(', ') });
          }
        }
      }

      // A rolled psychic on the focused shape takes every power from ONE
      // category — "8 powers, all from one category" is the book's own wording,
      // and a rolled tier has no auto-granted powers to muddy the count.
      if (cls.psionics?.from_roll && chosen.psionic.length > 1) {
        const shape = psionicShape(cls.psionics.type, character?.psychic_shape);
        if (shape?.categories === 1) {
          const cats = new Set(chosen.psionic
            .map((e) => powerCatalog.psionic?.get(norm(e.name))?.category)
            .filter(Boolean).map(norm));
          if (cats.size > 1) {
            violations.push({ rule: 'psionic_single_category', categories: [...cats],
              message: `A rolled ${cls.psionics.type} psychic takes every power from one category; `
                + `these span ${cats.size}` });
          }
        }
      }
    }
  }

  // ── pool maxima ───────────────────────────────────────────────────────────
  // The dice are rolled client-side by design — the rolls are the point — so
  // the server cannot know what they CAME UP, only what they COULD. A stored
  // maximum outside the formula's possible range has no legitimate roll
  // behind it.
  //
  // Whether that BLOCKS is the caller's question, and the F2 proposal's own
  // "tolerance for GM overrides" answers it. The create endpoint passes
  // `enforcePools` when the creator is NOT the campaign's GM: the wizard
  // offers no way to type a pool, so a non-GM creation outside the range is a
  // crafted request, and there is no honest roll to falsify — the class the
  // wizard rolled from and the class this validates against are the same
  // current class, seconds apart. The GM keeps the warning instead of the
  // refusal, because a GM ruling beats a computed number everywhere else in
  // the app — transcribing a long-running character faithfully is exactly the
  // case the tolerance exists for. The audit never enforces: existing
  // characters are not retro-validated, and the level-up flow's sanctioned
  // "tweak if your GM says so" is a different door on purpose.
  if (pools && typeof pools === 'object') {
    // A mega-damage conversion (BOOK-INGEST-AUDIT F62) rolls hit points and
    // S.D.C. into ONE M.D.C. maximum and leaves those two empty - and
    // Number(null) is 0, so judging them against their formulas would refuse
    // every such character. Its M.D.C. is judged against both formulas
    // together instead, below the loop.
    const convert = convertsToMdc(cls);
    const formulas = {
      ...(convert ? {} : {
        hp_max: ['hp', cls.hit_points_base],
        sdc_max: ['sdc', cls.sdc_base],
        mdc_max: ['mdc', cls.mdc_base],
      }),
      ppe_max: ['ppe', cls.ppe_base],
      isp_max: ['isp', cls.psionics?.isp_base],
    };
    // I.S.P. made from the P.P.E. total (BTS) is judged against the P.P.E.
    // beside it, growth and all, so it leaves this loop's formulas.
    const derived = cls.psionics?.isp_from_ppe && Number.isFinite(Number(pools.isp_max))
      ? ispFromPpeBounds(cls, attributes || {}, level, pools.ppe_max) : null;
    if (cls.psionics?.isp_from_ppe) delete formulas.isp_max;
    if (derived) {
      const v = Number(pools.isp_max);
      const max = derived.max + ppeIspCeiling(cls, character?.ppe_base_spent);
      if (v < derived.min || v > max) {
        const finding = { rule: 'pool_out_of_range', field: 'isp_max', value: v, min: derived.min, max,
          message: `isp_max is ${v}; made from ${pools.ppe_max ?? 'the class\'s'} P.P.E. it is ${derived.min}-${max} at level ${level}`
            + (enforcePools ? ' - reroll it on the Review step' : '') };
        (enforcePools ? violations : warnings).push(finding);
      }
    }
    for (const [field, [key, formula]] of Object.entries(formulas)) {
      const v = Number(pools[field]);
      if (!Number.isFinite(v) || formula == null) continue;
      const bounds = poolFormulaBounds(formula, attributes || {}, cls.bonuses?.pools?.[key] ?? null);
      if (!bounds) continue;
      // perLevelBounds, not the dice's own bounds: a per-level gain that only
      // started being read later (BOOK-INGEST-AUDIT F133) raises the maximum
      // and never the minimum, so a character levelled before it was read
      // draws no warning.
      const perB = perLevelBounds(formula);
      const min = bounds.min + (perB ? perB.min * (level - 1) : 0);
      // I.S.P. bought with P.P.E. is in a stored maximum and in no roll. The
      // create endpoint judges the rolled figure and sends no spend.
      const max = bounds.max + (perB ? perB.max * (level - 1) : 0)
        + (key === 'isp' ? ppeIspCeiling(cls, character?.ppe_base_spent) : 0);
      if (v < min || v > max) {
        const finding = { rule: 'pool_out_of_range', field, value: v, min, max,
          message: `${field} is ${v}; the class formulas allow ${min}-${max} at level ${level}`
            + (enforcePools ? ' - reroll it on the Review step' : '') };
        (enforcePools ? violations : warnings).push(finding);
      }
    }
    if (convert && pools.mdc_max != null && Number.isFinite(Number(pools.mdc_max))) {
      const v = Number(pools.mdc_max);
      const b = convertedMdcBounds(cls, attributes || {}, level);
      if (b && (v < b.min || v > b.max)) {
        const finding = { rule: 'pool_out_of_range', field: 'mdc_max', value: v, min: b.min, max: b.max,
          message: `mdc_max is ${v}; this class's hit points and S.D.C. together allow ${b.min}-${b.max} `
            + `at level ${level}` + (enforcePools ? ' - reroll it on the Review step' : '') };
        (enforcePools ? violations : warnings).push(finding);
      }
    }
    // Chi (N&S p16) is judged only for being there at all: a class whose game
    // gives no Chi and that states no `chi_base` has no roll behind one. Its
    // RANGE is not judged, because it is read off P.E. after bonuses and the
    // forms held, which this validator is not handed.
    if (pools.chi_max != null && Number.isFinite(Number(pools.chi_max)) && chiBaseFor(cls) == null) {
      const finding = { rule: 'pool_out_of_range', field: 'chi_max', value: Number(pools.chi_max),
        message: `chi_max is ${pools.chi_max}; this class has no Chi (its game gives none and it states no chi_base)` };
      (enforcePools ? violations : warnings).push(finding);
    }
  }

  // ── attribute ceilings (advisory) ─────────────────────────────────────────
  // The highest a roll can legitimately come up, exceptional dice included.
  // A warning and never a violation: the wizard's Manual entry mode exists
  // precisely for numbers a table decided, and refusing them would make the
  // app the GM. The stored attributes are the ROLLED values — class bonuses
  // live in their own columns — so the ceiling is the dice's alone.
  if (attributes && typeof attributes === 'object') {
    for (const [attr, raw] of Object.entries(attributes)) {
      const v = Number(raw);
      if (!Number.isFinite(v)) continue;
      const dice = typeof cls.attribute_dice?.[attr] === 'string' ? cls.attribute_dice[attr] : '3d6';
      const ceiling = attributeCeiling(dice, system ?? cls.system);
      if (ceiling != null && v > ceiling) {
        warnings.push({ rule: 'attribute_above_ceiling', attribute: attr, value: v, ceiling, dice,
          message: `${attr} is ${v}, above the highest ${dice} can roll `
            + `(${ceiling} with exceptional dice) - fine if the table set it by hand` });
      }
    }
  }

  // ── class attribute maximums (advisory) ───────────────────────────────────
  // A book that CAPS an attribute - "a P.B. of 12 or lower (they want average
  // looking people)" - rather than requiring one. BOOK-INGEST-AUDIT.md F32.
  //
  // A WARNING and never a violation, matching the ceiling check above rather
  // than `attribute_minimum`, which blocks. That is the posture Nate fixed when
  // the finding was taken, and it is the one this app already applies to every
  // other statement about how high an attribute may be: `apps/character-creator/
  // AUDIT.md` F2's follow-up, 2026-08-24 - pools became a hard cap for non-GM
  // creators and attributes deliberately did not, because Manual entry exists
  // for numbers a table decided.
  //
  // So this does NOT refuse the character. What it buys over the prose in
  // `restrictions` is that the number is structured: it renders as a cap
  // instead of inverting to "PB 12+", it reaches admin/audit, and a later
  // decision to enforce it has something to enforce.
  const maxes = cls.attribute_maximums;
  if (maxes && typeof maxes === 'object' && attributes && typeof attributes === 'object') {
    for (const [attr, raw] of Object.entries(maxes)) {
      const cap = parseInt(raw, 10);
      if (!Number.isFinite(cap)) continue;
      const have = parseInt(attributes[attr], 10);
      if (!Number.isFinite(have) || have <= cap) continue;
      warnings.push({ rule: 'attribute_above_class_maximum', attribute: attr, value: have, maximum: cap,
        message: `${attr} is ${have}, above the ${cap} this class allows `
          + '- the book caps it, so check with your GM' });
    }
  }

  // ── a second body (BOOK-INGEST-AUDIT F74, survey D5) ──────────────────────
  // When the caller supplies one: a stored form on a class that states none, a
  // result that names no catalog entry, a roll its dice could not have made, the
  // wrong number of hit point rolls for the level, and a current pool above the
  // form's maximum. VIOLATIONS, not warnings, and for the G.M. too: unlike a
  // pool maximum there is no table ruling a roll of 13 on 2D6 could be, and a
  // G.M. who wants a different Morphus picks a different result. The rules live
  // in js/second-form.js beside the fold they check against.
  if (secondForm !== undefined) {
    violations.push(...secondFormViolations({
      cls, state: secondForm, rows: traitRows,
      character: { ...(character || {}), attributes: attributes || character?.attributes || {}, level },
    }));
  }

  return { skipped: false, violations, warnings };
}

function matchesGroup(skill, entry, categoryOf) {
  if (Array.isArray(entry.from)) {
    // An option may be `{ name, bonus }` (BOOK-INGEST-AUDIT.md F135); it is
    // matched by its name, as a bare string is.
    return entry.from.map(skillOptionName).some((n) => {
      // "Piloting: any" in a from-list means any skill sharing that prefix.
      const m = String(n).match(/^(.*?):\s*any$/i);
      if (m) return norm(skill.name).startsWith(norm(m[1]) + ':');
      // A group offering a family's Other row is satisfied by any member of
      // THAT family, because the pick is STORED under its own name - Language:
      // Elven, not Language: Other. Without this a Knight who took the two
      // languages his book grants reads as having taken none, and the save
      // carries a "looks short of 2" warning for doing exactly the right thing.
      // Family-matched rather than merely name-matched, so a Literacy pick is
      // not satisfied by a spoken language.
      if (isRepeatableRow(n)) return norm(otherRowFor(skill.name) ?? '') === norm(n);
      return norm(n) === norm(skill.name);
    });
  }
  if (Array.isArray(entry.categories)) {
    const cat = categoryOf ? categoryOf(skill) : skill.category;
    return entry.categories.some((c) => norm(c) === norm(cat));
  }
  return false;
}

function describeGroup(entry) {
  if (Array.isArray(entry.from)) return entry.from.map(skillOptionName).join(' / ');
  if (Array.isArray(entry.categories)) return entry.categories.join(' / ') + ' skills';
  return 'the listed options';
}
