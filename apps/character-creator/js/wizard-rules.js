// Rules of the wizard's, out of app.js so they can be RUN without a DOM: the
// race's dice bonuses, the starting pools and money, a Splicer's Bio-E, and
// the skills a character holds at level one. The exports are the list.
//
// Moved as they stood, with the same names. Each takes the wizard's state as
// its first argument rather than reaching for the one S, and the helpers that
// still live in app.js (the catalog index, the Hand to Hand rule, the
// composed class, the advancement roll) arrive as functions in the second.
// app.js keeps a wrapper of the old name and signature that hands over S and
// those helpers, so no caller in the wizard changed. A helper is passed as a
// function, and called where the body always called it, so nothing is
// evaluated earlier, later or more often than it was.
import { rollStartingPools, rollStartingChi, rollStartingMoney, withIqBonus, newPickPercent,
         rollBioE } from './leveling.js';
import { skillBase } from './skill-base.js';
import { isFamilyName, otherRowFor } from './language-skills.js';
import { isChoiceGroup, skillGroupForPick, applyOccSkillPenalty, occSkillPenalty } from './parser.js';

// The race's dice bonuses.
//
// deps: rollDiceBonusesOf(cls) -> { attributes, combat, saves };
//       rollOccBonuses(), rollTotemBonuses() - the other two halves, re-rolled
//       with this one only when forced.
export function rollAttrBonuses(s, force, { rollDiceBonusesOf, rollOccBonuses, rollTotemBonuses }) {
  // Idempotent unless forced. computePools() is called lazily whenever a later
  // step needs pools, and without this guard simply walking to Details silently
  // re-rolled a bonus the player had already read off the Attributes step.
  if (!force && s.attrBonuses && Object.keys(s.attrBonuses).length) return;

  // The RACE half only. s.cls carries the occupation's dice as well once one is
  // chosen, and rolling from it here would count those twice — once into
  // s.attrBonuses and again into s.occAttrBonuses.
  const r = rollDiceBonusesOf(s.raceCls || s.cls);
  s.attrBonuses = r.attributes;
  s.rolledBonuses = { combat: r.combat, saves: r.saves };
  // Review's Reroll button re-rolls the whole character, occupation included.
  if (force) { rollOccBonuses(); rollTotemBonuses(); }
}

// ---------- pools ----------
// `force` distinguishes the lazy first computation from the Reroll button.
// Only the button re-rolls what has already been rolled.
//
// deps: psiClass() - the composed class; rollAttrBonuses(force);
//       rollAdvancement(force); adjustedAttrs() - the attributes after their
//       bonuses; heldForms() - the martial art form rows the character holds;
//       tableMoney(reroll) - optional, settleTableMoney below.
export function computePools(s, force, { psiClass, rollAttrBonuses, rollAdvancement, adjustedAttrs, heldForms,
                                         tableMoney }) {
  const c = s.cls;
  // I.S.P. may come from a tier the character rolled rather than from the
  // class, so the pool is read off the composed object.
  const pc = psiClass();
  // The class's pool bonuses and a mega-damage conversion (BOOK-INGEST-AUDIT
  // F62) ride along inside rollStartingPools, the one roll the NPC generator
  // makes too.
  s.pools = rollStartingPools(c, s.attrs, pc.psionics);
  // Step 5 is "Equipment AND Money" (p.22) — every class starts with a sum of
  // coin as well as its kit. Rolled below by rollStartingMoney, so the Reroll
  // button on Review covers it, and stored in bio because it is a running
  // number the player edits rather than anything the rules derive.
  rollAttrBonuses(force);
  // Chi after the bonuses, because it is rolled from P.E. AFTER them (N&S
  // p16): `adjustedAttrs` reads the dice bonuses just rolled. `heldForms` is
  // the martial art form rows the character studies, when the wizard holds any.
  // A class with no Chi gets no key at all, so its pools are exactly what
  // rollStartingPools rolled.
  const adjusted = adjustedAttrs ? adjustedAttrs() : s.attrs;
  const chi = rollStartingChi(c, adjusted, heldForms ? heldForms() : []);
  if (chi != null) s.pools.chi = chi;
  // A Splicer's constructs (Splicers pp.143-164), through the starting level,
  // from the same adjusted attributes: `M.E.+P.E.+3D6x10` reads the numbers
  // the sheet prints. Rolled afresh whenever the pools are, because what they
  // read moved; the metabolisms chosen are kept.
  s.bioE = rollBioE(c, adjusted, s.level || 1, { keep: s.bioE, reroll: true });
  // Review's Reroll button re-rolls the whole character, and a character that
  // starts above level 1 includes the levels it climbed to get there.
  if (force) rollAdvancement(true);

  // Not over a sum the player typed. This runs whenever the pools were cleared
  // - an attribute, a variant, an occupation or a totem changing - and it used
  // to replace a hand-entered figure every time, which is the opposite of the
  // paragraph above. Review's Reroll (`force`) is the player asking for dice.
  if (force) s.moneyTyped = false;
  // A class with no sum of its own may be in a game that rolls money on
  // tables. Those keep what they rolled unless forced: the Equipment step has
  // already shown it, and nothing in them reads an attribute.
  const fromTables = tableMoney ? tableMoney(force) : null;
  if (!s.moneyTyped) {
    const money = rollStartingMoney(c, s.attrs) ?? fromTables;
    if (money == null) delete s.bio.money; else s.bio.money = money;
  }
}

// Starting money off the game's own tables (js/rules.js STARTING_MONEY_TABLES),
// for a class that states none. Rolls each table not yet rolled, or all of them
// (`reroll` true), or the one named; puts each result's text in its bio field;
// and returns the cash as the string bio.money holds. null, with any earlier
// rolls and their text dropped, when the tables do not apply.
//
// deps: rules - js/rules.js; rollDice - dice.js evalDice.
export function settleTableMoney(s, reroll, { rules, rollDice }) {
  const tables = s.cls?.starting_money == null ? rules.startingMoneyTablesFor(s.system) : null;
  s.moneyRolls ||= {};
  if (!tables) {
    if (Object.keys(s.moneyRolls).length) {
      for (const [field] of rules.startingMoneyFields(s.system)) delete s.bio[field];
      s.moneyRolls = {};
    }
    return null;
  }
  for (const [key, table] of Object.entries(tables)) {
    if (s.moneyRolls[key] && reroll !== true && reroll !== key) continue;
    s.moneyRolls[key] = rules.rollMoneyTable(s.system, key, rollDice);
    if (table.bio) s.bio[table.bio] = s.moneyRolls[key].text;
  }
  return String(Object.keys(tables).reduce((sum, key) => sum + s.moneyRolls[key].cash, 0));
}

// The constructs brought to the starting level just before the save. The
// level may have moved since computePools rolled them, and nothing else
// clears the roll when it does: every row already rolled is KEPT, the levels
// gained are rolled, the ones given up are dropped. So what the wizard rolled
// is what is sent, and a draft resumed sends what it held.
//
// deps: adjustedAttrs() - the attributes after their bonuses, as above.
export function settleBioE(s, { adjustedAttrs }) {
  s.bioE = rollBioE(s.cls, adjustedAttrs ? adjustedAttrs() : s.attrs, s.level || 1, { keep: s.bioE });
}

// The character's skills as they stand at level 1 — the class's own, the
// choice-group picks, and the related and secondary skills chosen on the
// Skills step. Split out from skillsPayload because the Advancement step needs
// exactly this: the input a level-up proposal is computed against.
//
// deps: skillByName() -> Map of name to catalog row;
//       replaced - Map of the lower-cased Hand to Hand styles NOT on the
//         character (app.js handToHandReplaced());
//       iq - the I.Q. skill bonus, as read at level one (app.js says why);
//       psiClass() - the composed class; resolveSkill(name, explicit);
//       programSkills() - the rows the chosen skill programs grant;
//       pairedWith(list) - the note a paired skill carries;
//       namedProgramSkills() - optional, the { name, bonus, program } the
//         named programs picked by kind grant (js/named-programs.js).
export function skillsAtLevelOne(s, { skillByName, replaced, iq, psiClass, resolveSkill, programSkills, pairedWith,
                                      namedProgramSkills }) {
  const find = (n) => skillByName().get(n)
    || (isFamilyName(n) ? { ...(skillByName().get(otherRowFor(n)) || {}), name: n } : {});
  const occ = s.cls.skills?.occ_skills || [];

  // pct stays the true current percentage, because level-up increments it and
  // the sheet prints it. iq_bonus records how much of it came from I.Q. so the
  // number can explain itself rather than being unexplained arithmetic.
  const withIq = (row) => withIqBonus(row, iq);

  // Read off the COMPOSED class, the same source renderSkills() builds its
  // picker from. A rolled major psionic halves the related allowance without
  // touching the category list, so the two agree either way — but they are one
  // question ("what may this character take, and at what percentage") and
  // reading it from two places is how the picker and the saved sheet drift.
  const relatedCats = () => psiClass().skills?.occ_related_skills?.categories || [];

  // Choice-group picks are stored exactly like fixed class skills, inheriting
  // the group's base/per_level - and the picked option's OWN bonus where the
  // list states one for it (BOOK-INGEST-AUDIT.md F135).
  const groupPicks = occ.flatMap((sk, gi) => !isChoiceGroup(sk) ? [] :
    (s.groupPicks[gi] || []).map((name) => {
      const r = resolveSkill(name, skillGroupForPick(sk, name));
      return { name, category: 'Class', pct: r.base, per_level: r.per_level, type: 'occ' };
    }));
  const own = [
    ...occ.filter((sk) => !isChoiceGroup(sk)).map((sk) => {
      const r = resolveSkill(sk.name, sk);
      const row = { name: sk.name, category: 'Class', pct: r.base, per_level: r.per_level, type: 'occ' };
      // The pairing travels with the character, or the sheet loses it: a
      // Gunfighter's three Sharpshooting specialties appeared NOWHERE on a
      // finished sheet before this. Carried as `note`, which the sheet already
      // renders as a sub-row, so no new render path is needed. One row, not
      // three - three rows of the same name are refused with HTTP 422 by
      // validate-character.js `duplicate_skill`. BOOK-INGEST-AUDIT.md F49.
      if (Array.isArray(sk.with) && sk.with.length) row.note = pairedWith(sk.with);
      return row;
    }),
    ...groupPicks,
    // The class's own per-category bonus — "Technical: Any (+10%)" — added to
    // the catalog base. Only to a skill that HAS a base: a W.P. or a hand to
    // hand sits at 0 because it is not percentile, and adding ten to it would
    // invent a roll that does not exist. Same guard resolveSkill() uses for a
    // choice group's `bonus`, for the same reason.
    ...s.related.map((n) => {
      const row = find(n);
      // newPickPercent is that rule (js/leveling.js): the level-up pick and the
      // NPC generator ask it too.
      return { name: n, category: row.category, pct: newPickPercent({ ...row, name: n }, s.attrs, relatedCats()),
               per_level: row.per_level || 0, type: 'related' };
    }),
    // Secondary skills get no O.C.C. bonus, but they are not frozen: "all
    // skills increase as the character grows in experience". Storing 0 here
    // stopped them advancing forever, so a level 10 character's hobby skills
    // sat at their level 1 values.
    ...s.secondary.map((n) => ({ name: n, category: find(n).category, pct: skillBase(find(n), s.attrs) || 0, per_level: find(n).per_level || 0, type: 'secondary' })),
    // Skill programs (F23(b)). The percentage is the PROGRAM's, not the
    // catalog's: printed 170 says "Base skill: 38%; no bonuses or improvement
    // with experience", so the row's own base and per-level are both discarded
    // rather than added to. That is what makes this a program and not a bonus.
    //
    // NO `skillBase` AND NO `categoryBonus`. A formula-derived base would
    // reintroduce the attribute the flat rate exists to ignore, and a category
    // bonus is refused at parse time for this block for the same reason.
    ...programSkills().map((row) => ({
      name: row.name,
      category: row.category,
      pct: +psiClass().skills.skill_programs.base || 0,
      per_level: +psiClass().skills.skill_programs.per_level || 0,
      type: 'program',
    })),
  ];
  // Named programs picked by kind (js/named-programs.js, plan sys-04 row 16).
  // Unlike the block above, the skill keeps its own base and per-level and the
  // PROGRAM'S BONUS is added, as the N&S program lists print it ("Computer
  // Operation (+10%)"). Already the best bonus where two programs grant one
  // skill (p26). A skill with no percentage of its own stays at 0, the guard
  // every other bonus here keeps.
  //
  // A PROGRAM SKILL THE CHARACTER ALREADY HOLDS IS NOT A SECOND ROW: two rows
  // of one name are refused at create (`duplicate_skill`), which would refuse
  // a legal N&S class whose O.C.C. list and programs share a skill. The row
  // already there keeps its type, so the related and secondary counts do not
  // move, and takes the program's percentage and name when that is better
  // (ruling of 2026-12-22, taken on the recommendation: one row at the better
  // bonus; not taken, leaving the refusal).
  const named = [];
  for (const g of namedProgramSkills ? namedProgramSkills() : []) {
    const cat = find(g.name);
    const base = skillBase(cat, s.attrs) || 0;
    const pct = base ? base + (g.bonus || 0) : 0;
    const key = String(g.name).toLowerCase();
    const held = own.find((r) => String(r.name).toLowerCase() === key);
    if (held) {
      if (pct > (Number(held.pct) || 0)) { held.pct = pct; held.program = g.program; }
      continue;
    }
    named.push({ name: g.name, category: cat.category, pct, per_level: cat.per_level || 0,
                 type: 'program', program: g.program });
  }
  // One Hand to Hand style (js/hand-to-hand.js). A replaced one is still on
  // the class's list, or still ticked in a choice group, and is not on the
  // character - so this is where it stops, which is every consumer at once:
  // the Review step, the level-up proposal, the draft and the save.
  const rows = [...own, ...named].filter((row) => !replaced.has(String(row.name).toLowerCase())).map(withIq);
  // A stage's O.C.C. skill penalty (`occ_skill_penalty`, In the Face of Death
  // printed 111-112), LAST: it lowers the percentage the character starts
  // with, I.Q. bonus included, which is the number the server re-applies it to.
  // The rows the player kept at full value are named on the Skills step.
  return applyOccSkillPenalty(rows, occSkillPenalty(psiClass()), s.penaltyExempt || []);
}
