// Named skill programs picked BY KIND (plan sys-04 row 16).
//
// A Ninjas & Superspies O.C.C. fixes how many programs of each kind it takes:
// "3 Espionage + 1 other", "Basic Military + 4 Military + 2 Basic" (printed
// 47-55). The programs themselves are rows of `named_skill_programs`
// (migration 103): a name, a game, a kind, the skills each grants with its
// bonus, and the select-N parts the player chooses inside it.
//
// The class states its SLOTS under `skills.program_picks`, one line:
//
//   program_picks: [{ kinds: [espionage], count: 3 }, { kinds: any, count: 1 }]
//
//   kinds  `any`, or the kinds the slot takes, as the catalog's `kind` column
//          spells them (case does not matter).
//   count  how many programs the slot takes.
//   named  optional: the programs the slot is limited to. A slot naming
//          exactly `count` programs is granted outright, with nothing to choose
//          ("Basic Military" above).
//   bonus  optional: what the class adds to every skill of the programs taken
//          into the slot, on top of the program's own bonus. Beyond the
//          Supernatural's Educational Level gives +5% to +30% (printed 27).
//
// Ruling of 2026-12-20, taken on the recommendation: a slot list on the class
// over the catalog. Not taken: one program choose per class.
//
// What a character picked travels as two lists, neither stored in a column:
//   picks  [{ slot, name }] - the program chosen into slot `slot` (its index);
//   parts  { <program name>: { <choose_group>: [skill names] } } - what was
//          chosen inside a program's select-N parts.
// The skills those grant are what is stored, as `skills` rows of type
// `program` carrying the program's name. This module is the one reader: the
// wizard offers through it, builds the rows through it, and the create
// endpoint judges a request through it (`_lib/validate-character.js`), so the
// three cannot disagree about what a slot accepts.

const norm = (s) => String(s ?? '').trim().toLowerCase();

// The class's slots, or none.
export function programPickSlots(cls) {
  const slots = cls?.skills?.program_picks;
  return Array.isArray(slots) ? slots : [];
}

// What is wrong with a `skills.program_picks` block, as parse errors. Shape
// only: the names are not checked against the catalog, which a data plan may
// fill after the class lands.
export function programPickErrors(slots) {
  const errors = [];
  const at = 'skills.program_picks';
  if (!Array.isArray(slots) || !slots.length) {
    return [`${at} must be a list of slots: [{ kinds: [espionage], count: 3 }]`];
  }
  slots.forEach((slot, i) => {
    const here = `${at}[${i}]`;
    if (!slot || typeof slot !== 'object' || Array.isArray(slot)) {
      errors.push(`${here} must be { kinds, count }`);
      return;
    }
    for (const k of Object.keys(slot)) {
      if (!['kinds', 'count', 'named', 'bonus'].includes(k)) errors.push(`${here}.${k} is not a slot key (kinds, count, named, bonus)`);
    }
    const { kinds, count, named, bonus } = slot;
    if (kinds !== 'any' && !(Array.isArray(kinds) && kinds.length
        && kinds.every((k) => typeof k === 'string' && k.trim()))) {
      errors.push(`${here}.kinds must be "any" or a list of program kinds`);
    }
    if (!Number.isInteger(count) || count < 1) {
      errors.push(`${here}.count must be a whole number above zero`);
    }
    if (bonus !== undefined && (!Number.isInteger(bonus) || bonus < 1)) {
      errors.push(`${here}.bonus must be a whole number above zero`);
    }
    if (named !== undefined) {
      if (!Array.isArray(named) || !named.length
          || !named.every((n) => typeof n === 'string' && n.trim())) {
        errors.push(`${here}.named must be a list of program names`);
      } else if (Number.isInteger(count) && count > named.length) {
        // Three picks from two names is a transcription error every time, and
        // it fails as a slot that can never be filled.
        errors.push(`${here}.count is ${count} but only ${named.length} programs are named`);
      } else if (new Set(named.map(norm)).size !== named.length) {
        errors.push(`${here}.named lists a program twice`);
      }
    }
  });
  return errors;
}

// A catalog row with its JSON columns read. `skills` and `choose` travel from
// catalogs.js as the stored strings; a row already decoded passes through.
export function decodeProgram(row) {
  const json = (v, empty) => {
    if (v == null || v === '') return empty;
    if (typeof v !== 'string') return v;
    try { return JSON.parse(v); } catch { return empty; }
  };
  const skills = json(row?.skills, []);
  const choose = json(row?.choose, []);
  return { ...row, skills: Array.isArray(skills) ? skills : [], choose: Array.isArray(choose) ? choose : [] };
}

// The catalog row of one program in one game, by name in any case.
function findProgram(catalog, name, system) {
  return (catalog || []).find((r) => norm(r.name) === norm(name)
    && (system == null || r.system === system)) || null;
}

// Whether a slot takes a program: its kind, and its name where the slot names.
function slotAccepts(slot, row) {
  if (!slot || !row) return false;
  if (Array.isArray(slot.named) && !slot.named.some((n) => norm(n) === norm(row.name))) return false;
  if (slot.kinds === 'any') return true;
  return Array.isArray(slot.kinds) && slot.kinds.some((k) => norm(k) === norm(row.kind));
}

// A slot naming exactly as many programs as it takes leaves nothing to choose.
export function slotIsAutomatic(slot) {
  return Array.isArray(slot?.named) && slot.named.length === slot.count;
}

// The programs a slot offers in this game.
export function slotOffer(slot, catalog, system) {
  return (catalog || []).filter((r) => (system == null || r.system === system) && slotAccepts(slot, r));
}

// What one skill of a program is worth in a slot: the program's own bonus plus
// the slot's. THEY ADD (ruling of 2026-12-24, taken on the recommendation; not
// taken: the slot's replaces the program's). The wizard prints this number and
// programGrants() grants it.
export function programSkillBonus(sk, slot) {
  return (Number(sk?.bonus) || 0) + (Number(slot?.bonus) || 0);
}

// Every program the character holds: [{ slot, name, row, automatic, bonus }],
// `bonus` the slot's own. An automatic slot's programs come from the class, and
// a pick sent for one is not read; every other slot holds the picks made into
// it. `row` is null for a name the catalog does not have in this game.
export function heldPrograms(cls, picks, catalog, system) {
  const out = [];
  programPickSlots(cls).forEach((slot, i) => {
    const bonus = Number(slot?.bonus) || 0;
    if (slotIsAutomatic(slot)) {
      for (const n of slot.named) {
        const row = findProgram(catalog, n, system);
        out.push({ slot: i, name: row?.name ?? n, row, automatic: true, bonus });
      }
      return;
    }
    for (const p of Array.isArray(picks) ? picks : []) {
      if (!p || p.slot !== i) continue;
      const row = findProgram(catalog, p.name, system);
      out.push({ slot: i, name: row?.name ?? String(p.name ?? ''), row, automatic: false, bonus });
    }
  });
  return out;
}

// The parts chosen inside one program: { <group>: [names] }, by its name in
// any case.
export function partsFor(parts, name) {
  if (!parts || typeof parts !== 'object') return {};
  const key = Object.keys(parts).find((k) => norm(k) === norm(name));
  const got = key == null ? null : parts[key];
  return got && typeof got === 'object' && !Array.isArray(got) ? got : {};
}

// The skills the held programs grant: [{ name, bonus, program }].
//
// A SKILL IN TWO PROGRAMS KEEPS THE BEST BONUS, NEVER THE SUM (N&S p26). What
// is compared is the total, the slot's bonus included. The row names the
// program whose total won, first held on a tie. A part's skill is granted only
// when it was chosen.
export function programGrants(held, parts) {
  const best = new Map();
  for (const h of held || []) {
    if (!h?.row) continue;
    const prog = decodeProgram(h.row);
    const chosen = partsFor(parts, prog.name);
    for (const sk of prog.skills) {
      const name = String(sk?.name ?? '').trim();
      if (!name) continue;
      if (sk.choose_group != null
          && !(chosen[String(sk.choose_group)] || []).some((n) => norm(n) === norm(name))) continue;
      const bonus = programSkillBonus(sk, h);
      const k = norm(name);
      const cur = best.get(k);
      if (!cur || bonus > cur.bonus) best.set(k, { name, bonus, program: prog.name });
    }
  }
  return [...best.values()];
}

// Everything wrong with what a character picked, as the validator's
// violations: { rule, message, ... }. An empty list is a legal build. The
// wizard reads the same list to say what is still owed.
export function programFindings({ cls, picks, parts, catalog, system }) {
  const slots = programPickSlots(cls);
  const out = [];
  if (!slots.length) return out;
  const who = cls?.name || 'This class';
  const list = Array.isArray(picks) ? picks : [];
  for (const p of list) {
    if (!p || !Number.isInteger(p.slot) || !slots[p.slot]) {
      out.push({ rule: 'program_pick_slot', program: String(p?.name ?? ''),
        message: `${p?.name ?? 'A program'} was picked into a slot ${who} does not have` });
    }
  }
  const held = heldPrograms(cls, list, catalog, system);
  const seen = new Set();
  for (const h of held) {
    const slot = slots[h.slot];
    if (!h.row) {
      out.push({ rule: 'program_pick_unknown', program: h.name,
        message: `${h.name} is not a skill program of this game` });
    } else if (!h.automatic && !slotAccepts(slot, h.row)) {
      out.push({ rule: 'program_pick_kind', program: h.name, kind: h.row.kind ?? null, slot: h.slot,
        message: `${h.name} is a ${h.row.kind || 'kindless'} program, and that slot takes ${slotLabel(slot)}` });
    }
    if (seen.has(norm(h.name))) {
      out.push({ rule: 'program_pick_twice', program: h.name, message: `${h.name} is picked twice` });
    }
    seen.add(norm(h.name));
  }
  slots.forEach((slot, i) => {
    if (slotIsAutomatic(slot)) return;
    const have = held.filter((h) => h.slot === i).length;
    if (have !== slot.count) {
      out.push({ rule: 'program_pick_count', slot: i, have, want: slot.count,
        message: `${who} takes ${slotLabel(slot)}; ${have} ${have === 1 ? 'is' : 'are'} picked` });
    }
  });
  for (const h of held) {
    if (!h.row) continue;
    const prog = decodeProgram(h.row);
    const chosen = partsFor(parts, prog.name);
    for (const part of prog.choose) {
      const group = String(part?.group);
      const offered = prog.skills.filter((s) => String(s?.choose_group) === group).map((s) => norm(s.name));
      const names = Array.isArray(chosen[group]) ? chosen[group] : [];
      const stray = names.filter((n) => !offered.includes(norm(n)));
      if (stray.length) {
        out.push({ rule: 'program_part_offer', program: prog.name, group: part.group,
          message: `${stray.join(', ')} ${stray.length === 1 ? 'is' : 'are'} not offered by ${prog.name}` });
      }
      const want = Number(part?.count) || 0;
      const kept = names.length - stray.length;
      if (kept !== want) {
        out.push({ rule: 'program_part_count', program: prog.name, group: part.group, have: kept, want,
          message: `${prog.name} asks for ${want} of its choices; ${kept} ${kept === 1 ? 'is' : 'are'} chosen` });
      }
    }
  }
  return out;
}

// "3 Espionage programs", "1 program of any kind", "Basic Military".
export function slotLabel(slot) {
  if (!slot) return 'no programs';
  if (slotIsAutomatic(slot)) return slot.named.join(', ');
  const n = slot.count;
  const what = slot.kinds === 'any'
    ? `program${n === 1 ? '' : 's'} of any kind`
    : `${(slot.kinds || []).map(cap).join(' or ')} program${n === 1 ? '' : 's'}`;
  const from = Array.isArray(slot.named) ? ` from ${slot.named.join(', ')}` : '';
  return `${n} ${what}${from}`;
}

const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
