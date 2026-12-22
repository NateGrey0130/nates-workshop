// Which martial art forms a character may study, and why not when it may not.
//
// Ninjas & Superspies p8 and p81-82: a class studies one form, or a Primary
// and a Secondary, from the forms its page names (`martial_arts.from`,
// `secondary_from`; js/parser.js validateMartialArts), and a form's entrance
// requirements are read against the UNMODIFIED attributes. An EXCLUSIVE form
// (`martial_art_forms.exclusive`) allows no second form, and is open only to a
// class that does not say `exclusive_allowed: false` (the Dedicated Martial
// Artist's one exclusive form). p10: a form's years of study add to the
// character's age; Mystic China's forms print none (`years` NULL), which adds
// nothing.
//
// One module for both sides, so the wizard's Martial Arts step and the create
// endpoint's validator (functions/.../_lib/validate-character.js) cannot
// disagree about what is allowed: the step offers what this allows, and the
// save refuses what it refuses. No DOM, no D1.
import { ATTRIBUTES } from './dice.js';
import { heldFormLevel } from './combine.js';

const norm = (s) => String(s ?? '').trim().toLowerCase();

// The catalog's JSON columns travel as stored strings (functions/.../catalogs.js).
function asObject(v) {
  if (v && typeof v === 'object' && !Array.isArray(v)) return v;
  if (typeof v !== 'string' || !v.trim()) return null;
  try {
    const o = JSON.parse(v);
    return o && typeof o === 'object' && !Array.isArray(o) ? o : null;
  } catch { return null; }
}

/** The class's `martial_arts` block when it studies forms, else null. */
export function classForms(cls) {
  const ma = cls?.martial_arts;
  return ma && typeof ma === 'object' && (ma.forms === 1 || ma.forms === 2) ? ma : null;
}

/** The catalog rows of one game. */
export function formsOfSystem(catalog, system) {
  return (Array.isArray(catalog) ? catalog : []).filter((r) => r && r.name && r.system === system);
}

/** A held entry's catalog row, by name, within the game. */
export function formRow(catalog, system, name) {
  return formsOfSystem(catalog, system).find((r) => norm(r.name) === norm(name)) || null;
}

// The names a role is chosen from: `from` for the Primary, `secondary_from`
// for the Secondary and, where the class states none, `from` again.
function roleList(ma, role) {
  return role === 'secondary' && ma.secondary_from !== undefined ? ma.secondary_from : ma.from;
}
const listAllows = (list, name) => list === undefined || list === 'any'
  || (Array.isArray(list) && list.some((n) => norm(n) === norm(name)));

/** Years of study a form costs in a role. null when the book prints none. */
export function formYears(row, role) {
  const v = role === 'secondary' ? row?.secondary_years : row?.years;
  return Number.isInteger(v) && v >= 0 ? v : null;
}

/** The years every held form adds to the character's age (N&S p10). */
export function heldYears(held, catalog, system) {
  let n = 0;
  for (const e of Array.isArray(held) ? held : []) {
    n += formYears(formRow(catalog, system, e?.name), e?.role) ?? 0;
  }
  return n;
}

/**
 * The entrance requirements, read against the UNMODIFIED attributes (N&S
 * p8): `{ PP: 12, PE: 10 }`. Returns every attribute short, as
 * `{ attribute, needed, have }`. A key that is not an attribute is not judged
 * here; requirementsText shows it.
 */
export function requirementsUnmet(row, attrs) {
  const req = asObject(row?.requirements);
  if (!req) return [];
  const out = [];
  for (const [k, v] of Object.entries(req)) {
    if (!ATTRIBUTES.includes(k)) continue;
    const needed = Number(v);
    if (!Number.isFinite(needed)) continue;
    const have = Number.isFinite(Number(attrs?.[k])) && attrs?.[k] != null ? Number(attrs[k]) : null;
    if (have == null || have < needed) out.push({ attribute: k, needed, have });
  }
  return out;
}

/** The requirements as one line, attribute keys and any other, for display. */
export function requirementsText(row) {
  const req = asObject(row?.requirements);
  if (!req) return '';
  return Object.entries(req).map(([k, v]) => (ATTRIBUTES.includes(k) ? `${k} ${v}+` : `${k}: ${v}`)).join(', ');
}

/**
 * Why `row` cannot be the character's form in `role`, or '' when it can.
 * `held` is the rest of the character's list, for the exclusive rule. The
 * same sentence the wizard prints beside a refused form and the validator
 * puts in its violation.
 */
export function formRefusal(cls, row, role, attrs, held = []) {
  const ma = classForms(cls);
  const name = row?.name || 'This form';
  const who = cls?.name || 'This class';
  if (!ma) return `${who} studies no martial art form.`;
  if (role === 'secondary' && ma.forms !== 2) return `${who} studies one form, with no Secondary.`;
  if (!listAllows(roleList(ma, role), name)) {
    return `${name} is not a form ${who} may take as its ${role === 'secondary' ? 'Secondary' : 'Primary'}.`;
  }
  if (row?.exclusive && ma.exclusive_allowed === false) {
    return `${name} is an exclusive form, and ${who} may not take one.`;
  }
  if (role === 'secondary') {
    if (row?.exclusive) return `${name} is an exclusive form: it allows no second form, so it cannot be a Secondary.`;
    if (row?.secondary_years == null) return `${name} is not offered as a Secondary form.`;
    const primary = (held || []).find((e) => e?.role === 'primary');
    if (primary && norm(primary.name) === norm(name)) return `${name} is already the Primary form.`;
  }
  const short = requirementsUnmet(row, attrs);
  if (short.length) {
    return `${name} needs ${short.map((s) => `${s.attribute} ${s.needed}`).join(', ')}; this character has `
      + `${short.map((s) => `${s.attribute} ${s.have ?? 'none'}`).join(', ')} (unmodified).`;
  }
  return '';
}

/** True when the held Primary is exclusive, which leaves no room for a Secondary. */
export function primaryIsExclusive(held, catalog, system) {
  const p = (Array.isArray(held) ? held : []).find((e) => e?.role === 'primary');
  return !!(p && formRow(catalog, system, p.name)?.exclusive);
}

/**
 * Everything wrong with a character's `martial_arts` list against its class
 * and the catalog: `{ violations, warnings }`, each finding `{ rule, message }`.
 * A form missing altogether is a warning, as an unchosen M.O.S. is
 * (validate-character.js `mos_unchosen`): an unfinished build, not an illegal
 * one. Everything else refuses.
 */
export function martialArtsFindings({ cls, held, catalog, attributes, system }) {
  const violations = [];
  const warnings = [];
  const list = Array.isArray(held) ? held.filter((e) => e && typeof e.name === 'string' && e.name.trim()) : [];
  const ma = classForms(cls);
  const game = cls?.system ?? system ?? null;
  if (!ma) {
    if (list.length) {
      violations.push({ rule: 'martial_arts_not_offered', forms: list.map((e) => e.name),
        message: `${cls?.name || 'This class'} studies no martial art form, and this character holds `
          + `${list.map((e) => e.name).join(', ')}.` });
    }
    return { violations, warnings };
  }
  const primaries = list.filter((e) => e.role === 'primary');
  const secondaries = list.filter((e) => e.role === 'secondary');
  if (primaries.length > 1 || secondaries.length > (ma.forms === 2 ? 1 : 0)
      || (secondaries.length && !primaries.length)) {
    violations.push({ rule: 'martial_arts_count', primary: primaries.length, secondary: secondaries.length,
      message: `${cls.name || 'This class'} studies ${ma.forms === 2 ? 'a Primary and a Secondary form' : 'one form'}; `
        + `this character holds ${primaries.length} Primary and ${secondaries.length} Secondary.` });
  }
  for (const e of list) {
    const row = formRow(catalog, game, e.name);
    if (!row) {
      violations.push({ rule: 'martial_arts_unknown', form: e.name,
        message: `${e.name} is not a martial art form of this game.` });
      continue;
    }
    const why = formRefusal(cls, row, e.role, attributes, list);
    if (why) violations.push({ rule: 'martial_arts_form', form: e.name, role: e.role, message: why });
  }
  if (secondaries.length && primaryIsExclusive(list, catalog, game)) {
    violations.push({ rule: 'martial_arts_exclusive', form: primaries[0].name,
      message: `${primaries[0].name} is an exclusive form: it allows no second form.` });
  }
  if (!primaries.length) {
    warnings.push({ rule: 'martial_arts_unchosen', class_id: cls.id ?? null,
      message: `${cls.name || 'This class'} studies a martial art form and none is chosen.` });
  }
  return { violations, warnings };
}

// ---------- Martial Art Powers at level 1 (plan sys-04 row 11) ----------
//
// N&S p82-85: a held form opens power categories (`power_categories`) and
// grants picks from them on a schedule (`power_picks`, level -> count, usually
// three at level 1); a class may add more (`martial_arts.extra_power_picks`,
// a count or { count, categories }). The gates a pick passes: its category is
// one the pick draws from; a power with `form` set belongs to that form only;
// `min_level`; and Chi Mastery's negative powers and Dim Mak are for an evil
// character only (p116, p120). Chi Mastery's three automatic abilities (Chi
// Awareness, Relaxation, Combat, p118) are granted with the category, never
// picked.
//
// What is chosen rides in `characters.powers` (ruling of 2026-12-20) as
// { type: 'martial_art', name, form }: `form` is the held form the pick is
// listed under, `pick: 'class'` marks one drawn from the class's extra, and
// `granted: true` an automatic one. The validator reads the level-1 picks;
// the later levels' are banked (martialPowerGrantsFor, below) and carry
// `gained_at_level` when claimed.

const EVIL_ALIGNMENTS = ['miscreant', 'aberrant', 'diabolic'];
/** True for the three evil alignments (Palladium p23; js/rules.js). */
export const isEvilAlignment = (a) => EVIL_ALIGNMENTS.includes(norm(a));

function asList(v) {
  if (Array.isArray(v)) return v;
  if (typeof v !== 'string' || !v.trim()) return [];
  try {
    const a = JSON.parse(v);
    return Array.isArray(a) ? a : [];
  } catch { return []; }
}

/** A category key as the book prints it: chi_mastery -> Chi Mastery. */
export const powerCategoryLabel = (c) => String(c ?? '').split('_').filter(Boolean)
  .map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') || 'no category';

/** A form row's power categories, normalised. */
const formPowerCategories = (row) => asList(row?.power_categories)
  .filter((c) => typeof c === 'string' && c.trim()).map(norm);

/** How many picks a `level -> count` map grants at exactly `level`. */
export function picksAtLevel(map, level) {
  const v = asObject(map)?.[String(level)];
  const n = v && typeof v === 'object' ? v.count : v;
  return Number.isInteger(n) && n > 0 ? n : 0;
}

/** The catalog's powers of one game. */
export function powersOfSystem(catalog, system) {
  return (Array.isArray(catalog) ? catalog : []).filter((r) => r && r.name && r.system === system);
}

const isChiMastery = (p) => /(^|_)chi_mastery$/.test(norm(p?.category));
const AUTOMATIC_CHI = ['chi awareness', 'chi relaxation', 'chi combat', 'relaxation', 'combat'];

/** Granted with its category, never picked: polarity `automatic`, or one of Chi Mastery's three (p118). */
export function isAutomaticPower(p) {
  return norm(p?.polarity) === 'automatic' || (isChiMastery(p) && AUTOMATIC_CHI.includes(norm(p?.name)));
}

/** Open to an evil character only: Chi Mastery's negative powers (p116), Dim Mak (p120), or a stated evil restriction. */
export function powerIsEvilOnly(p) {
  return /evil/i.test(String(p?.alignment ?? '')) || (isChiMastery(p) && norm(p?.polarity) === 'negative')
    || /^dim mak\b/.test(norm(p?.name));
}

// The held entries' catalog rows, in held order.
function heldFormRows(cls, held, formCatalog, system) {
  const game = cls?.system ?? system ?? null;
  return (Array.isArray(held) ? held : []).map((e) => ({ e, row: formRow(formCatalog, game, e?.name) }))
    .filter((x) => x.row);
}

// A held form's picks at character level `level`. Level 1 reads the form's
// level-1 picks, the wizard's. Past it, the form's picks follow the FORM's
// level, not the character's (plan sys-04 row 14): a form whose class freezes
// its level (js/combine.js heldFormLevel) crosses no level when the character
// does, so it grants nothing; a form that advances is read at the level it
// reaches. For a form that advances with the character this is the character's
// level, as it always was.
function formPicksAt(row, entry, cls, level) {
  if (level <= 1) return picksAtLevel(row.power_picks, level);
  const now = heldFormLevel(entry, level, cls);
  return now === heldFormLevel(entry, level - 1, cls) ? 0 : picksAtLevel(row.power_picks, now);
}

/**
 * The level-`level` picks a character has to make: one bucket per held form
 * that grants any, and one for the class's extra, each
 * `{ key, form, label, count, categories }`. `form` is null on the class's
 * bucket, which draws from the categories it names or, naming none, from
 * every held form's. No form held, no picks.
 */
export function martialPowerBuckets({ cls, held, formCatalog, system, level = 1 }) {
  const ma = classForms(cls);
  if (!ma) return [];
  const forms = heldFormRows(cls, held, formCatalog, system);
  const out = [];
  for (const { e, row } of forms) {
    const count = formPicksAt(row, e, cls, level);
    if (count) out.push({ key: 'form:' + norm(row.name), form: row.name, label: row.name, count,
      categories: formPowerCategories(row) });
  }
  const extra = ma.extra_power_picks && typeof ma.extra_power_picks === 'object'
    ? ma.extra_power_picks[String(level)] : undefined;
  const xc = picksAtLevel({ [level]: extra }, level);
  if (xc && forms.length) {
    const named = extra && typeof extra === 'object' && Array.isArray(extra.categories);
    out.push({ key: 'class', form: null, label: `${cls?.name || 'The class'}'s extra`, count: xc,
      categories: named ? extra.categories.map(norm)
        : [...new Set(forms.flatMap(({ row }) => formPowerCategories(row)))] });
  }
  return out;
}

// ---------- Martial Art Powers at later levels (plan sys-04 row 13) ----------
//
// A form's `power_picks` past level 1 and the class's `extra_power_picks` are
// BANKED on a level-up, as a Talent is (ruled 2026-12-20; the option not taken
// was picks at creation only), and claimed on the sheet. Each level's buckets
// are the level-1 shape read at that level, one grant per bucket, `slot` its
// place among that level's buckets so two grants at one level stay apart.
// `form` is the held form the bucket belongs to, null for the class's extra;
// `categories` are frozen with the grant, as a spell grant's levels are.
// Level 1 is never here: those picks are the wizard's.

/**
 * The Martial Art Power grants the levels after `fromLevel`, up to and
 * including `toLevel`, earn: `[{ level, slot, count, kind, categories, form }]`.
 */
export function martialPowerGrantsFor({ cls, held, formCatalog, system, fromLevel, toLevel }) {
  const out = [];
  for (let level = Math.max(2, fromLevel + 1); level <= toLevel; level++) {
    martialPowerBuckets({ cls, held, formCatalog, system, level }).forEach((b, slot) => {
      out.push({ level, slot, count: b.count, kind: 'martial_art_power', categories: b.categories, form: b.form });
    });
  }
  return out;
}

/**
 * The bucket a banked grant spends as, for powerRefusal: its own frozen
 * categories and form, labelled the way the level-1 buckets are.
 */
export function bucketOfGrant(g, cls) {
  return { key: g?.form ? 'form:' + norm(g.form) : 'class', form: g?.form || null,
    label: g?.form || `${cls?.name || 'The class'}'s extra`, count: g?.count ?? 0,
    categories: (Array.isArray(g?.categories) ? g.categories : []).map(norm) };
}

/**
 * Why `power` cannot be a pick from `bucket`, or '' when it can. The same
 * sentence the wizard prints beside a refused power and the validator puts in
 * its violation.
 */
export function powerRefusal(power, bucket, { held = [], alignment = null, level = 1 } = {}) {
  const name = power?.name || 'This power';
  if (isAutomaticPower(power)) return `${name} is granted with ${powerCategoryLabel(power?.category)}, not picked.`;
  if (!bucket) return `${name} is not a pick this character has.`;
  if (!bucket.categories.includes(norm(power?.category))) {
    return `${name} is ${powerCategoryLabel(power?.category)}; ${bucket.label} picks from `
      + `${bucket.categories.map(powerCategoryLabel).join(', ') || 'no category'}.`;
  }
  if (power?.form) {
    const ok = bucket.form ? norm(power.form) === norm(bucket.form)
      : (held || []).some((e) => norm(e?.name) === norm(power.form));
    if (!ok) return `${name} belongs to ${power.form} only.`;
  }
  if (Number.isInteger(power?.min_level) && power.min_level > level) {
    return `${name} is open from level ${power.min_level}.`;
  }
  if (powerIsEvilOnly(power) && !isEvilAlignment(alignment)) {
    return `${name} is for an evil character only (Miscreant, Aberrant or Diabolic); `
      + (alignment ? `this character is ${alignment}.` : 'no alignment is chosen yet.');
  }
  return '';
}

/**
 * The automatic powers the held forms' categories grant: `[{ row, form }]`,
 * `form` being the first held form that opens the power's category.
 */
export function grantedMartialPowers({ cls, held, formCatalog, powerCatalog, system }) {
  if (!classForms(cls)) return [];
  const forms = heldFormRows(cls, held, formCatalog, system);
  const game = cls?.system ?? system ?? null;
  const out = [];
  for (const p of powersOfSystem(powerCatalog, game)) {
    if (!isAutomaticPower(p)) continue;
    const by = forms.find(({ row }) => formPowerCategories(row).includes(norm(p.category))
      && (!p.form || norm(p.form) === norm(row.name)));
    if (by) out.push({ row: p, form: by.row.name });
  }
  return out;
}

/** The held form a power is listed under: its bucket's, or for a class pick the first form opening its category. */
export function listedUnder(power, bucket, { cls, held, formCatalog, system }) {
  if (bucket?.form) return bucket.form;
  if (power?.form) return power.form;
  const by = heldFormRows(cls, held, formCatalog, system)
    .find(({ row }) => formPowerCategories(row).includes(norm(power?.category)));
  return by ? by.row.name : null;
}

/**
 * Everything wrong with the level-1 Martial Art Powers a character holds:
 * `{ violations, warnings }`. An over-count, a gated pick, a pick from a form
 * not held or granting none, a power not of this game, one listed twice, or a
 * `granted` power the held categories do not grant REFUSES. Picks left
 * unmade are a warning, as an unchosen form is.
 */
export function martialPowerFindings({ cls, held, formCatalog, powerCatalog, system, alignment, chosen }) {
  const violations = [];
  const warnings = [];
  const list = (Array.isArray(chosen) ? chosen : [])
    .filter((p) => p && p.type === 'martial_art' && typeof p.name === 'string' && p.name.trim());
  const game = cls?.system ?? system ?? null;
  const byName = new Map(powersOfSystem(powerCatalog, game).map((r) => [norm(r.name), r]));
  const buckets = martialPowerBuckets({ cls, held, formCatalog, system });
  const granted = new Set(grantedMartialPowers({ cls, held, formCatalog, powerCatalog, system })
    .map((g) => norm(g.row.name)));
  const used = new Map(buckets.map((b) => [b.key, 0]));
  const seen = new Set();
  for (const p of list) {
    const name = p.name.trim();
    if (seen.has(norm(name))) {
      violations.push({ rule: 'martial_power_duplicate', name, message: `${name} is listed twice: a power is learned once.` });
      continue;
    }
    seen.add(norm(name));
    const row = byName.get(norm(name));
    if (!row) {
      violations.push({ rule: 'martial_power_unknown', name, message: `${name} is not a Martial Art Power of this game.` });
      continue;
    }
    if (p.granted) {
      if (!granted.has(norm(name))) {
        violations.push({ rule: 'martial_power_not_granted', name,
          message: `${name} is held as granted, and no form this character holds grants it.` });
      }
      continue;
    }
    const bucket = p.pick === 'class' ? buckets.find((b) => b.key === 'class')
      : buckets.find((b) => b.form && norm(b.form) === norm(p.form));
    if (!bucket) {
      violations.push({ rule: 'martial_power_no_pick', name, form: p.form ?? null,
        message: `${name} is chosen as a pick of ${p.pick === 'class' ? `${cls?.name || 'the class'}'s extra`
          : (p.form || 'no form')}, which grants none at level 1.` });
      continue;
    }
    used.set(bucket.key, used.get(bucket.key) + 1);
    const why = powerRefusal(row, bucket, { held, alignment, level: 1 });
    if (why) violations.push({ rule: 'martial_power_gate', name, message: why });
  }
  for (const b of buckets) {
    const n = used.get(b.key);
    if (n > b.count) {
      violations.push({ rule: 'martial_power_count', bucket: b.key, have: n, allowed: b.count,
        message: `${n} Martial Art Powers chosen from ${b.label}, which grants ${b.count} at level 1.` });
    } else if (n < b.count) {
      warnings.push({ rule: 'martial_powers_unchosen', bucket: b.key, have: n, allowed: b.count,
        message: `${b.label} grants ${b.count} Martial Art Power${b.count === 1 ? '' : 's'} at level 1 `
          + `and ${n} ${n === 1 ? 'is' : 'are'} chosen.` });
    }
  }
  return { violations, warnings };
}
