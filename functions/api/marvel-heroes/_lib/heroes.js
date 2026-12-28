// Marvel Heroes' saved heroes: the checks every write goes through, kept free
// of any request or database so apps/marvel-heroes/test/smoke.mjs can run them.
//
// A hero arrives as { id?, name, build, snapshot, sheet?, version? }. `build` and
// `snapshot` are produced by the app, but anyone signed in can post one and
// other people's pages draw it, so their shape, size, numbers and seeds are
// checked and a wrong one is refused; `sheet` is what a person types, so it is
// cut down to the known fields.

export const MAX_HEROES = 200;          // per owner
export const MAX_JSON = 48 * 1024;      // bytes, per JSON column
const NAME_MAX = 80;
export const ID = /^[a-z0-9-]{8,64}$/;

// The written fields of the Judge's Book character sheet, and how long each
// may be. A key not listed here is dropped rather than refused, so an older
// or newer page can still save.
export const SHEET_FIELDS = {
  identity: 120, player: 80, group: 120, base: 120, occupation: 120,
  birthplace: 120, legal_status: 80, marital_status: 80, age: 20, height: 20,
  weight: 20, second_form: 200, background: 4000, notes: 4000,
};
// Numbers the sheet tracks in play. Each is a whole number or absent.
export const SHEET_NUMBERS = ['health', 'karma', 'karma_pool', 'advancement'];
const NUMBER_MAX = 1000000;

function sanitizeSheet(input) {
  const out = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) return out;
  for (const [k, max] of Object.entries(SHEET_FIELDS)) {
    if (typeof input[k] === 'string' && input[k].trim()) out[k] = input[k].slice(0, max);
  }
  for (const k of SHEET_NUMBERS) {
    const n = input[k];
    if (Number.isInteger(n) && Math.abs(n) <= NUMBER_MAX) out[k] = n;
  }
  return out;
}

const plainObject = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const bytes = (s) => new TextEncoder().encode(s).length;

const PRIMARY = ['fighting', 'agility', 'strength', 'endurance', 'reason', 'intuition', 'psyche'];
const ABILITIES = [...PRIMARY, 'resources', 'popularity'];
// The keys a snapshot keeps a number under, wherever they sit in it: an
// ability, a Power, a second form, a GM's grant. null is a number the book
// does not print (js/npc-book.js). "7" is text, and is refused.
const NUMBER_KEYS = new Set(['number', 'health', 'karma', 'amount']);
const numberOrNull = (x) => x === null || Number.isFinite(x);

// What is wrong with a snapshot, or null. All three kinds pass: the
// generator's, Point Buy's and a book NPC's.
function snapshotError(s) {
  if (!plainObject(s) || !plainObject(s.abilities)) return 'A hero needs a snapshot of what was built';
  if (!ABILITIES.every((k) => plainObject(s.abilities[k])) || !PRIMARY.every((k) => numberOrNull(s.abilities[k].number))) {
    return 'A hero\'s snapshot needs all nine abilities';
  }
  if (!Array.isArray(s.powers)) return 'A hero\'s snapshot needs its list of Powers';
  const left = [s];
  while (left.length) {
    for (const [k, v] of Object.entries(left.pop())) {
      if (NUMBER_KEYS.has(k) && !numberOrNull(v)) return `A hero's ${k} must be a number`;
      if (v && typeof v === 'object') left.push(v);
    }
  }
  return null;
}

// -> { hero } or { error }. The id is optional: a new hero gets one from the
// endpoint, never from the page.
export function sanitizeHero(body) {
  if (!plainObject(body)) return { error: 'A hero is a JSON object' };
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, NAME_MAX) : '';
  if (!name) return { error: 'A hero needs a name' };
  if (body.id !== undefined && body.id !== null && !(typeof body.id === 'string' && ID.test(body.id))) {
    return { error: 'Not a hero id' };
  }
  // Two kinds of build: the generator's seeds and picks, or a Point Buy tab's
  // purchases (`mode: 'pointbuy'`, R24). Each is rebuilt from its own known
  // keys, so nothing else rides along - and a Point Buy build keeps its mode,
  // which is what sends it back to the right tab when it is opened.
  // A third, `mode: 'book'`, is a Notable NPC a GM added from the book and then
  // transferred to a player (campaigns/[id]/npc-sheets/transfer.js): nothing
  // rebuilds it, so it only has to survive the owner saving the sheet.
  const b = body.build;
  const pointBuy = plainObject(b) && b.mode === 'pointbuy';
  const book = plainObject(b) && b.mode === 'book';
  if (book ? typeof b.book !== 'string' || typeof b.character !== 'string'
    : pointBuy ? !plainObject(b.pb) : !plainObject(b) || !plainObject(b.seeds)) {
    return { error: 'A hero needs the generator state it was built from' };
  }
  if (!book && !pointBuy && !Object.values(b.seeds).every(Number.isInteger)) return { error: 'A hero\'s seeds are whole numbers' };
  const wrong = snapshotError(body.snapshot);
  if (wrong) return { error: wrong };
  const build = JSON.stringify(book ? { mode: 'book', book: b.book, character: b.character, version: b.version ?? null, block: b.block ?? null }
    : pointBuy ? { mode: 'pointbuy', pb: b.pb }
    : { seeds: b.seeds, picks: plainObject(b.picks) ? b.picks : {} });
  const snapshot = JSON.stringify(body.snapshot);
  // No sheet at all means "leave the saved one alone": the generator saves a
  // hero's build without knowing what was written on its sheet.
  const sheet = body.sheet === undefined ? null : JSON.stringify(sanitizeSheet(body.sheet));
  for (const [k, v] of [['build', build], ['snapshot', snapshot], ['sheet', sheet ?? '']]) {
    if (bytes(v) > MAX_JSON) return { error: `The hero's ${k} is too large` };
  }
  // The version the page read the hero at, or null. The endpoint compares it.
  const version = Number.isInteger(body.version) ? body.version : null;
  return { hero: { id: body.id || null, name, build, snapshot, sheet, version } };
}

// A stored row, back into what the page works with.
export function rowToHero(row) {
  const parse = (s, dflt) => { try { return JSON.parse(s); } catch { return dflt; } };
  return {
    id: row.id, name: row.name,
    build: parse(row.build, {}), snapshot: parse(row.snapshot, {}), sheet: parse(row.sheet, {}),
    version: row.version, created_at: row.created_at, updated_at: row.updated_at,
  };
}
