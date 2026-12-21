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
