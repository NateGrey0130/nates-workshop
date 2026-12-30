// Reading the JSON columns off a character row.
//
// `characters` stores the sections CHARACTER_JSON_COLUMNS lists (below) as JSON
// text rather than as scalar columns. Every endpoint that touches one was doing
// its own try/catch, with slightly different fallbacks — some `[]`, some `{}`,
// some leaving the raw string in place on a parse failure. Fourteen copies of
// the same three lines is how the fallbacks drifted.
//
// The fallback belongs to the column, not to the caller: the columns in
// ARRAY_COLUMNS fall back to `[]`, the rest to `{}`. A corrupt column
// therefore reads as empty rather than as a string, which is what every caller
// already assumed.

const ARRAY_COLUMNS = new Set(['skills', 'powers', 'armor', 'abilities', 'martial_arts', 'bio_e']);

// An inventory row's enchantments are a JSON ARRAY of slugs, and an item that
// has never been enchanted has NULL in the column. Decoding to `[]` rather
// than leaving null is the difference between `items.map(i => i.enchantments
// .length)` working and throwing - `[]` and `{}` are not interchangeable and
// null is neither.
export function decodeItemEnchantments(rows) {
  for (const row of rows || []) {
    if (!row || !('enchantments' in row)) continue;
    try {
      const v = row.enchantments ? JSON.parse(row.enchantments) : [];
      row.enchantments = Array.isArray(v) ? v : [];
    } catch {
      // A malformed value is a broken row, not a broken response.
      row.enchantments = [];
    }
  }
  return rows;
}

// A vessel's per-location damage is a JSON OBJECT keyed by location name, and a
// vessel that has never been hit has NULL in the column. It decodes to `{}` and
// not to `[]`, for the reason the block above gives about enchantments: the two
// are not interchangeable and null is neither. `Object.entries(v.mdc_current)`
// is what a renderer wants to write, and it throws on null.
//
// AN OBJECT RATHER THAN AN ARRAY because the maxima live in `vehicle_locations`
// and this holds only the departures from them - {"Left Arm": 180} means that
// arm and nothing else has taken damage. An array would have to mirror the
// catalog's order and would go wrong the moment a book correction changed it.
export function decodeVehicleMdc(rows) {
  for (const row of rows || []) {
    if (!row || !('mdc_current' in row)) continue;
    try {
      const v = row.mdc_current ? JSON.parse(row.mdc_current) : {};
      // An array parses fine and is the wrong shape; treat it as empty rather
      // than hand a renderer something that iterates but has no keys.
      row.mdc_current = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch {
      // A malformed value is a broken row, not a broken response.
      row.mdc_current = {};
    }
  }
  return rows;
}

export const CHARACTER_JSON_COLUMNS = ['attributes', 'attribute_bonuses', 'rolled_bonuses', 'skills', 'powers', 'abilities', 'bio', 'combat', 'saves', 'armor',
  // A second body's rolls and its own damage (migration 069, js/second-form.js).
  // An OBJECT, and `{}` when the class has one body - never `[]`, which would
  // read as a form with no keys and still iterate, and never null, which
  // `state.results` would throw on.
  'second_form',
  // The martial art forms studied (migration 099): an ARRAY, `[]` for a
  // character with none - `{}` would read as a form list with no length.
  'martial_arts',
  // A Splicer's constructs and their Bio-E (migration 102): an ARRAY, `[]`
  // for a character with none, for the same reason.
  'bio_e'];

// Parse, or fall back. Never throws — a malformed column should degrade to
// empty, not take down the request.
export function safeParse(text, fallback = null) {
  if (text === null || text === undefined) return fallback;
  if (typeof text === 'object') return text;   // already decoded
  try {
    const v = JSON.parse(text);
    return v === null || v === undefined ? fallback : v;
  } catch {
    return fallback;
  }
}

function emptyFor(column) {
  return ARRAY_COLUMNS.has(column) ? [] : {};
}

// Decode the named JSON columns on a row, in place. Columns the row does not
// carry are skipped rather than invented — a SELECT that asked for three
// columns should not come back with seven.
export function decodeCharacter(row, columns = CHARACTER_JSON_COLUMNS) {
  if (!row) return row;
  for (const col of columns) {
    if (row[col] === undefined) continue;
    row[col] = safeParse(row[col], emptyFor(col));
  }
  return row;
}

// Load a character and decode its JSON columns in one step.
//
// `columns` names the SQL columns to select; the JSON ones among them are
// decoded. Defaults to the whole row. A deleted character (migration 091)
// loads as a missing one does.
export async function loadCharacter(env, id, columns = ['*']) {
  const row = await env.DB
    .prepare(`SELECT ${columns.join(', ')} FROM characters WHERE id = ? AND deleted_at IS NULL`)
    .bind(id).first();
  return decodeCharacter(row);
}
