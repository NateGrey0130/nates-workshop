// Attribute-derived combat bonuses, saving throws, and percentages.
//
// Loaded as a classic script (both the wizard module and the sheet's plain
// script use it), so it exposes one global: `derive`.
//
// The numbers come from the Attribute Bonus Chart, Palladium Fantasy RPG 2nd
// Edition p.16, transcribed row by row below. Every number here is a DEFAULT —
// the sheet stores whatever the player saves, so a GM ruling always wins.
//
// Attacks per melee start at a base of 2 here. A Hand to Hand skill's
// `attacks_base` replaces that and its schedule adds to it, both arriving in
// the `bonuses` passed to `combat`.
//
// Not derived: knockout / critical / death-blow thresholds. The Hand to Hand
// schedules carry them as notes, and the sheet's fields are typed by hand.

(function (global) {
  const n = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  // The pools a second form tracks on its own (see activePools, at the end).
  const FORM_POOL_FIELDS = ['sdc_current', 'hp_current'];

  // ─── the attribute bonus chart ───
  //
  // Each row holds the book's printed values for attributes 16 through 30;
  // index 0 is 16, and anything below 16 gets nothing.
  //
  // The rows are NOT one formula. P.S. damage does gain a point per point, but
  // strike, parry, dodge and most saves gain one per TWO points, and the two
  // percentile rows flatten near the top. This file used to apply `v - 15` to
  // every row and call it "the standard Palladium tables", which left every
  // parry, dodge, strike and save at roughly double the printed value, and let
  // M.A. and P.B. climb past 100%.
  //
  // `per`/`gain` continue a row above 30, where the book stops and dragons do
  // not: each `per` points beyond 30 adds `gain`, following the step the row
  // ends on. That extension is a house rule — everything at 30 and below is
  // the printed chart. `cap` bounds the two percentile rows at the same 98%
  // ceiling the skill percentages use.
  const CHART_MIN = 16, CHART_MAX = 30;
  const row = (values, per, gain, cap = null) => ({ values, per, gain, cap });

  const CHART = {
    //                16  17  18  19  20  21  22  23  24  25  26  27  28  29  30
    iq_skills:   row([ 2,  3,  4,  5,  6,  7,  8,  9, 10, 11, 12, 13, 14, 15, 16], 1, 1),
    me_psionic:  row([ 1,  1,  2,  2,  3,  3,  4,  4,  5,  5,  6,  6,  7,  7,  8], 2, 1),
    me_insanity: row([ 1,  1,  2,  2,  3,  4,  5,  6,  7,  8,  9, 10, 11, 12, 13], 1, 1),
    ps_damage:   row([ 1,  2,  3,  4,  5,  6,  7,  8,  9, 10, 11, 12, 13, 14, 15], 1, 1),
    pp_combat:   row([ 1,  1,  2,  2,  3,  3,  4,  4,  5,  5,  6,  6,  7,  7,  8], 2, 1),
    pe_magic:    row([ 1,  1,  2,  2,  3,  3,  4,  4,  5,  5,  6,  6,  7,  7,  8], 2, 1),
    // Percentages, not flat bonuses.
    pe_coma_pct: row([ 4,  5,  6,  8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30], 1, 2),
    ma_trust:    row([40, 45, 50, 55, 60, 65, 70, 75, 80, 84, 88, 92, 94, 96, 97], 1, 1, 98),
    pb_charm:    row([30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 83, 86, 90, 92], 1, 2, 98),
  };

  // ─── one chart per game system ───
  //
  // A game whose book prints its own attribute bonus chart has an entry here,
  // keyed by the system id the creator and the campaigns use. A system with no
  // entry, and a call that names no system, reads CHART above unchanged. An
  // entry lists only the rows its book prints differently; every other row is
  // CHART's, because the book agrees with it.
  //
  // Combat reads its P.S. and P.P. rows the same way, so the sheet and the
  // wizard hand derive.combat the system too. The Table's server
  // (combat-numbers.js) does not: it reads only initiative and attacks, which
  // no attribute row feeds.
  const CHARTS = {
    // Ninjas & Superspies, printed 17 (read off a render; the text layer of
    // this book substitutes digits). It starts at 16 like CHART. P.S., P.P.
    // and the P.E. save against toxins print exactly CHART's rows.
    'ninjas-and-superspies': {
      //                16  17  18  19  20  21  22  23  24  25  26  27  28  29  30
      iq_skills:   row([ 3,  4,  5,  6,  7,  8,  9, 10, 11, 12, 13, 14, 15, 16, 17], 1, 1),
      // The book prints ONE M.E. column, a bonus to save "against hypnosis,
      // mental attacks and psychic phenomena" (printed 8). It stays at +4 from
      // 22 to 24 and so ends at +7, not CHART's +8. It has no insanity row of
      // its own, so the insanity save reads this same column rather than
      // borrowing another game's.
      me_psionic:  row([ 1,  1,  2,  2,  3,  3,  4,  4,  4,  5,  5,  6,  6,  7,  7], 2, 1),
      me_insanity: row([ 1,  1,  2,  2,  3,  3,  4,  4,  4,  5,  5,  6,  6,  7,  7], 2, 1),
      pe_coma_pct: row([ 5,  6,  7,  8,  9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19], 1, 1),
      // M.A. 18 repeats 17's 50%: that is what the book prints.
      ma_trust:    row([45, 50, 50, 60, 65, 70, 75, 80, 84, 88, 90, 92, 94, 96, 98], 1, 1, 98),
      pb_charm:    row([40, 45, 50, 55, 60, 65, 70, 74, 78, 82, 86, 90, 92, 94, 96], 1, 2, 98),
    },
    // Beyond the Supernatural (1st edition), printed 9 (read off a render): the
    // chart's columns run 17 to 30 with CHART's values, and there is no 16
    // column, so a 16 grants nothing on any row.
    'beyond-the-supernatural': Object.fromEntries(Object.entries(CHART)
      .map(([name, r]) => [name, { ...r, values: [0, ...r.values.slice(1)] }])),
  };

  // The row a system reads: its own if its book prints one, CHART's otherwise.
  const rowFor = (name, system) =>
    (system && Object.hasOwn(CHARTS, system) && CHARTS[system][name]) || CHART[name];

  function chart(name, v, system = null) {
    const r = rowFor(name, system);
    if (!r || typeof v !== 'number' || !Number.isFinite(v) || v < CHART_MIN) return 0;
    let out = r.values[Math.min(v, CHART_MAX) - CHART_MIN];
    if (v > CHART_MAX) out += Math.floor((v - CHART_MAX) / r.per) * r.gain;
    return r.cap == null ? out : Math.min(out, r.cap);
  }

  // ─── Robot and Supernatural P.S. ───
  //
  // A class may state that its P.S. is of another CATEGORY than the ordinary
  // chart above: `strength: { category: robot|supernatural, while: <text> }`
  // (js/parser.js validates it). Those categories do not add to the damage
  // bonus - they replace a human's punch with the book's per-band damage, in
  // S.D.C. or M.D., and change how much the character can carry. The ordinary
  // chart is untouched and still drives `damage_bonus`, which the book adds to
  // S.D.C. attacks only.
  //
  // Read off Splicers printed 171 (Robot P.S.) and 172 (Supernatural P.S.),
  // rendered rather than read off the text layer, which turns "18+" into "IS+".
  // Where the book prints a die with no unit (Robot 26-30's full punch,
  // Supernatural 51-60's punch and power punch), the unit is M.D.: every other
  // cell of those rows and the rows either side is M.D. The book's tables stop
  // at 60; a P.S. above that reads the 51-60 row rather than nothing.
  // `kick` / `leap_kick` are the Robot rows' own; a Supernatural row prints
  // "punch or kick" and "power punch or leap kick", so they are those cells.
  const band = (min, max, restrained, punch, power_punch, kick, leap_kick) =>
    ({ min, max, restrained, punch, power_punch, kick, leap_kick });
  const STRENGTH_CATEGORIES = {
    robot: {
      label: 'Robot P.S.',
      bands: [
        band(0, 15, '1D6 S.D.C.', '2D6 S.D.C.', '4D6 S.D.C.', '2D6 S.D.C.', '3D6 S.D.C.'),
        band(16, 20, '2D6 S.D.C.', '1 M.D.', '1D6 M.D.', '1D4 M.D.', '2D4 M.D.'),
        band(21, 25, '6D6 S.D.C.', '1D4 M.D.', '2D4 M.D.', '1D6 M.D.', '2D4 M.D.'),
        band(26, 30, '1D4 M.D.', '1D6 M.D.', '2D6 M.D.', '2D4 M.D.', '2D8 M.D.'),
        band(31, 35, '1D4 M.D.', '1D6 M.D.', '4D4 M.D.', '2D8 M.D.', '4D8 M.D.'),
        band(36, 40, '1D4 M.D.', '2D6 M.D.', '4D6 M.D.', '3D8 M.D.', '5D8 M.D.'),
        band(41, 50, '1D6 M.D.', '3D6 M.D.', '1D6x10 M.D.', '5D8 M.D.', '1D8x10 M.D.'),
        band(51, 60, '2D6 M.D.', '6D6 M.D.', '2D6x10 M.D.', '6D8 M.D.', '2D6x10 M.D.'),
      ],
      // "Robots with a P.S. of 18+ can lift and carry 25 times their P.S.
      // attribute ... Robot P.S. below 18 is equivalent to normal human
      // strength ... P.S. x10 in lbs." (printed 171). One figure for both.
      carry: (ps) => ps * (ps >= 18 ? 25 : 10),
      lift: (ps) => ps * (ps >= 18 ? 25 : 10),
    },
    supernatural: {
      label: 'Supernatural P.S.',
      bands: [
        band(0, 15, '1D6 S.D.C.', '4D6 S.D.C.', '1D4 M.D.', '4D6 S.D.C.', '1D4 M.D.'),
        band(16, 20, '3D6 S.D.C.', '1D6 M.D.', '2D6 M.D.', '1D6 M.D.', '2D6 M.D.'),
        band(21, 25, '4D6 S.D.C.', '2D6 M.D.', '4D6 M.D.', '2D6 M.D.', '4D6 M.D.'),
        band(26, 30, '5D6 S.D.C.', '3D6 M.D.', '6D6 M.D.', '3D6 M.D.', '6D6 M.D.'),
        band(31, 35, '5D6 S.D.C.', '4D6 M.D.', '1D4x10 M.D.', '4D6 M.D.', '1D4x10 M.D.'),
        band(36, 40, '6D6 S.D.C.', '5D6 M.D.', '1D6x10 M.D.', '5D6 M.D.', '1D6x10 M.D.'),
        band(41, 50, '1D6x10 S.D.C.', '6D6 M.D.', '2D4x10 M.D.', '6D6 M.D.', '2D4x10 M.D.'),
        band(51, 60, '1D6 M.D.', '1D6x10 M.D.', '2D6x10 M.D.', '1D6x10 M.D.', '2D6x10 M.D.'),
      ],
      // "those with a Supernatural P.S. of 18 or higher can carry 50 times
      // their P.S. ... 17 or less are equal to humans; P.S. x10 in pounds",
      // and lifting is TWICE carrying (printed 172-173: P.S. 24 carries 1200,
      // lifts 2400).
      carry: (ps) => ps * (ps >= 18 ? 50 : 10),
      lift: (ps) => 2 * ps * (ps >= 18 ? 50 : 10),
    },
  };

  // The book's numbers for `ps` on a category's table, or null for a category
  // no table names or a P.S. that is not a number. `while` is passed through
  // for the sheet's heading.
  function strengthCategory(strength, ps) {
    const category = strength?.category;
    if (!Object.hasOwn(STRENGTH_CATEGORIES, category)) return null;
    if (typeof ps !== 'number' || !Number.isFinite(ps)) return null;
    const t = STRENGTH_CATEGORIES[category];
    const v = Math.max(0, Math.floor(ps));
    const hit = t.bands.find((b) => v >= b.min && v <= b.max) || t.bands[t.bands.length - 1];
    const { min, max, ...damage } = hit;
    return {
      category, label: t.label, ps: v,
      while: typeof strength.while === 'string' && strength.while.trim() ? strength.while.trim() : null,
      ...damage,
      carry_lbs: t.carry(v), lift_lbs: t.lift(v),
    };
  }

  // P.P. drives strike, parry, and dodge. P.S. drives damage.
  function deriveCombat(attrs = {}, system = null) {
    const pp = chart('pp_combat', attrs.PP, system);
    return {
      attacks: 2,                    // base; Hand to Hand adds more per level
      initiative: 0,
      strike: pp,
      parry: pp,
      dodge: pp,
      roll: 0,
      // Pull punch is in the Hand to Hand tables (p.49) and in three class
      // entries, but on no attribute row — it is trained, not innate. Zero
      // until a class or a human says otherwise.
      pull_punch: 0,
      // Perception is a roll in its own right in RUE (p.367): D20 plus whatever
      // the O.C.C./R.C.C. grants, against 4 / 8 / 14 / 17 by difficulty. No
      // attribute feeds it — the book gives the bonus to the class, not to a
      // score — so this is 0 until a class says otherwise, and it exists here
      // so that a class bonus has a base to be added to.
      perception: 0,
      damage_bonus: chart('ps_damage', attrs.PS, system),
      // Spd × 5 yards per melee round is the standard movement rule.
      run_yards_per_melee: n(attrs.Spd) * 5,
    };
  }

  // Psychic tiers, weakest first. The only place the ordering is written down —
  // everything that asks "does this character reach that tier?" goes through
  // meetsTier() rather than comparing the strings itself.
  const TIERS = ['minor', 'major', 'master'];
  const tierRank = (t) => TIERS.indexOf(String(t ?? '').toLowerCase());

  // A character with no tier (not psychic) meets nothing; a requirement of
  // nothing is met by everyone. Both directions matter: NULL min_tier means
  // "no restriction", not "master only".
  function meetsTier(has, needs) {
    if (!needs) return true;
    const need = tierRank(needs);
    if (need < 0) return true;      // an unrecognised requirement gates nothing
    return tierRank(has) >= need;
  }

  // Save vs psionic attack. The books give THREE targets, not two, and the two
  // books agree: a non-psychic needs 15, a minor OR major psychic 12, and a
  // Master Psionic only 10. Non-psychics are on the list because they get
  // attacked by psionics too and still need a number to roll against.
  //
  //   Palladium Fantasy main book p.48    Rifts Ultimate Edition
  //   non-psychic         15 or higher    robots and the like   15 (p.185)
  //   minor and major     12 or higher    minor/major psychic   12 (p.65)
  //   Master Psionic      10 or higher    Mind Melter           10 (p.142)
  //
  // This used to read `meetsTier(tier, 'major') ? 12 : 15`, which got exactly
  // one of the three right. A MINOR psychic was handed 15 — the non-psychic
  // number — and a MASTER was handed 12, so the tier that exists to be hardest
  // to touch saved no better than a Mystic. Twelve published classes were
  // affected: three minor and nine master.
  //
  // Keyed by tier rather than compared through meetsTier() because the targets
  // do not step monotonically in a way one threshold can express — minor and
  // major share a number and master breaks away from both. An unrecognised
  // tier still falls to 15, exactly as the threshold version did.
  const PSIONIC_SAVE_BY_TIER = { minor: 12, major: 12, master: 10 };
  const PSIONIC_SAVE_BASE = 15;
  // A class may state its own instead (Beyond the Supernatural p.45: 10, 13 or
  // 15 by class, not by tier): `psionics.save_target`, a number or
  // `{ closed, open }`, which outranks the tier. Two states come back as TEXT,
  // "10 closed / 15 open": there is no one number to roll against.
  //
  // `psychic` is the class's whole psionics block, or a bare tier.
  function psionicSaveTarget(psychic) {
    const block = psychic && typeof psychic === 'object' ? psychic : null;
    const own = block?.save_target;
    if (typeof own === 'number') return own;
    if (own && typeof own === 'object') return `${own.closed} closed / ${own.open} open`;
    const tier = block ? block.type : psychic;
    return PSIONIC_SAVE_BY_TIER[String(tier ?? '').toLowerCase()] ?? PSIONIC_SAVE_BASE;
  }

  // P.E. covers the body (poison, drugs, coma/death), M.E. the mind
  // (psionics, insanity, possession).
  //
  // The chart names only four saves: M.E. vs psionic attack, M.E. vs insanity,
  // P.E. vs coma/death, and P.E. vs magic/poison. Possession, horror factor,
  // pain, illusionary magic and mind control are not on it, so each borrows the
  // printed row for its own attribute — a house rule, and the reason they are
  // grouped rather than given rows above.
  //
  // Illusionary magic borrows the magic/poison row because it IS magic; mind
  // control borrows the psionic row because the books call it "psionic and
  // chemical". Both exist because real classes grant bonuses to them — the
  // adult Chiang-Ku is +3 to save vs illusionary magic, the Juicer +6 vs mind
  // control — and until there was a key, writing either did nothing at all.
  // Curses joined for the same reason: the Ley Line Walker is +3 vs curses
  // (flat, RUE p.116), and a curse is magic, so it borrows the magic row.
  //
  // Faerie magic and disease joined for exactly the same reason: the
  // Palladium Fantasy player races grant bonuses to both — goblins and
  // hob-goblins are +1 to save vs faerie magic (printed 300 and 301), gnomes +1
  // and troglodytes +2 to save vs poison and DISEASE (printed 294 and 296). Both
  // borrow the P.E. row: faerie magic is magic, and p.17 says P.E. is what
  // "resistance to fatigue and disease" is determined by. Without a key, four
  // races would have shipped granting a number that reached nothing.
  //
  // Fatigue joined last, for the Operator (RUE printed 92: "+2 to save vs
  // fatigue and disease"), and borrows the same P.E. row — the p.17 line
  // above names fatigue outright.
  //
  // Wards joined for the Protection from Wards charm (Palladium Fantasy printed
  // 253: +1 to save against wards). A ward is magic, so it borrows the magic
  // row, as curses do. The charm's own +1 is NOT in this number: an
  // enchantment's bonus is text under the item and is summed into no row.
  //
  // `psychic` is the character's psionics block (or a bare tier), used only for
  // the psionic save TARGET — the bonus stays purely M.E.
  function deriveSaves(attrs = {}, psychic = null, system = null) {
    const peMagic = chart('pe_magic', attrs.PE, system);
    const mePsionic = chart('me_psionic', attrs.ME, system);
    return {
      spell_magic: peMagic,
      ritual_magic: peMagic,
      psionics: mePsionic,
      psionics_target: psionicSaveTarget(psychic),
      toxins_poisons: peMagic,
      harmful_drugs: peMagic,
      insanity: chart('me_insanity', attrs.ME, system),
      possession: mePsionic,
      horror_factor: mePsionic,
      illusionary_magic: peMagic,
      mind_control: mePsionic,
      curses: peMagic,
      faerie_magic: peMagic,
      disease: peMagic,
      fatigue: peMagic,
      wards: peMagic,
      coma_death_pct: chart('pe_coma_pct', attrs.PE, system),
      pain: peMagic,
    };
  }

  // M.A. is how far people trust or fear you; P.B. is how far they are charmed.
  // The I.Q. row is a one-time bonus added to every skill percentage — exposed
  // here so the chart is complete in one place; applying it to a skill list is
  // the skill sheet's job, not this file's.
  function deriveBio(attrs = {}, system = null) {
    return {
      invoke_trust_pct: chart('ma_trust', attrs.MA, system),
      charm_impress_pct: chart('pb_charm', attrs.PB, system),
      iq_skill_bonus_pct: chart('iq_skills', attrs.IQ, system),
    };
  }

  // ─── class bonuses ───
  //
  // Three layers, in this order:
  //
  //   1. the attribute tables above
  //   2. what the class grants          ← this
  //   3. whatever a human typed          (still wins, as it always has)
  //
  // Attribute bonuses are kept OUT of the stored attribute: a character's P.S.
  // stays the number that was rolled, and the class's +2 is added on the way
  // past. That keeps the provenance of every number visible, at the cost of
  // needing one funnel — effective() — that everything derived reads through.
  // Nothing should read a raw attribute for a derived value.

  // Everything the class grants by the level reached, folded into one block.
  // at_level entries accumulate: a class granting +1 attack at 5 and again at
  // 10 has given +2 by level 10.
  // `rolled` is the character's stored attribute_bonuses: the result of rolling
  // the class's dice bonuses once at creation. A book that says "add 2D6 to
  // P.S." cannot be re-evaluated on every render, so the class states the dice
  // and the character remembers what they came up. An unrolled dice bonus
  // contributes nothing rather than guessing an average.
  function classBonuses(cls, level = 1, rolled = null) {
    const src = cls?.bonuses;
    const out = { attributes: {}, combat: {}, saves: {}, attribute_minimums: {} };
    // What the character's background tables granted (js/rules.js), already
    // rolled into numbers and stored on the character, counted the way a flat
    // class bonus is. Folded before the class is looked at, so a class with no
    // bonuses of its own still carries them.
    const bg = rolled && typeof rolled.background === 'object' ? rolled.background : null;
    for (const group of ['attributes', 'combat', 'saves']) {
      for (const [k, v] of Object.entries(bg?.[group] || {})) {
        if (typeof v === 'number' && Number.isFinite(v)) out[group][k] = (out[group][k] || 0) + v;
      }
    }
    if (!src) return out;

    // `rolled` is either the legacy flat attribute map — { PS: 3 }, which is
    // what `attribute_bonuses` has always held — or a grouped one carrying
    // combat and saves as well. Told apart by whether it names a group, which
    // is safe because no attribute is called `attributes`, `combat` or `saves`.
    const grouped = rolled && ('attributes' in rolled || 'combat' in rolled || 'saves' in rolled)
      ? rolled : { attributes: rolled || {}, combat: {}, saves: {} };

    const fold = (from) => {
      for (const group of ['attributes', 'combat', 'saves']) {
        for (const [k, v] of Object.entries(from?.[group] || {})) {
          // `saves.other` is a LIST of labelled bonuses, not a keyed number
          // (BOOK-INGEST-AUDIT.md F7). It has no chart to combine with and no
          // field on the sheet to land in, so it does not belong in this map at
          // all. Without this it read as an unrolled dice LIST and folded in as
          // a zero — harmless arithmetic, and a key called `other` sitting in
          // the numeric saves alongside `horror_factor`.
          if (group === 'saves' && k === 'other') continue;
          // A number counts itself; a dice expression counts what it rolled.
          // A LIST - two halves composed onto one key - counts both: its flat
          // members here, as a bare number would, and its dice by what they
          // rolled. BOOK-INGEST-AUDIT F60: the wizard rolls each half on its own
          // (race, occupation, totem) and none of those rolls holds the other
          // half's flat number, so reading the list's total off `rolled` alone
          // dropped a race's +2 P.S. beside an occupation's 1D4, a skill's +5
          // beside a Juicer's 2D6, and a flat initiative beside a Godling's die.
          let val;
          if (typeof v === 'number') val = v;
          else if (typeof v === 'string') val = n(grouped[group]?.[k]);
          else if (Array.isArray(v)) {
            const flat = v.filter((x) => typeof x === 'number' && Number.isFinite(x))
              .reduce((a, b) => a + b, 0);
            const hasDice = v.some((x) => typeof x === 'string' && x.trim());
            val = flat + (hasDice ? n(grouped[group]?.[k]) : 0);
          } else val = NaN;
          if (Number.isFinite(val)) out[group][k] = (out[group][k] || 0) + val;
        }
      }
    };
    fold(src);
    for (const step of src.at_level || []) {
      if (typeof step?.level === 'number' && step.level <= n(level)) fold(step);
    }
    // A floor the class guarantees, applied by effective() once the bonus has
    // landed. The stricter of any two wins, as attribute requirements do.
    for (const [k, v] of Object.entries(src.attribute_minimums || {})) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        out.attribute_minimums[k] = Math.max(out.attribute_minimums[k] ?? 0, v);
      }
    }
    return out;
  }

  // The `rolled` argument classBonuses takes, read off a saved character: what
  // its class's dice bonuses came up at creation, grouped. attribute_bonuses is
  // the attribute half and rolled_bonuses the combat and save halves; either
  // may be missing on an older character, and each missing half is an empty
  // map. The wizard does not use this - it holds its rolls in its own state.
  // `background` is what the background tables granted, stored beside the
  // class's rolls in rolled_bonuses because it is the same kind of thing: a
  // roll made once at creation and kept.
  function characterBonuses(c) {
    return {
      attributes: c?.attribute_bonuses || {},
      combat: c?.rolled_bonuses?.combat || {},
      saves: c?.rolled_bonuses?.saves || {},
      background: c?.rolled_bonuses?.background || {},
    };
  }

  // Which attributes a class rolls a bonus for, and the dice for each. The
  // wizard rolls these once at creation; nothing else needs them.
  // Every dice-valued attribute bonus, keyed by attribute. A value may be a list
  // once two classes have been composed — a race and an occupation can each
  // grant one to the same attribute, and both roll.
  //
  // Collects rather than overwrites. It used to assign, so a class granting
  // "+1d4 P.S." both at level 1 and again through at_level kept only the last
  // one seen.
  // Dice-valued bonuses in every group, as { attributes: {...}, combat: {...},
  // saves: {...} }. Rolled ONCE and stored, for the same reason attribute dice
  // are: combat and save numbers are recomputed on every render, so a bonus
  // re-evaluated each time would move under the player.
  function diceBonusesByGroup(cls) {
    const out = { attributes: {}, combat: {}, saves: {} };
    const src = cls?.bonuses;
    if (!src) return out;
    const add = (g, k, v) => {
      if (typeof v === 'number') { if (Number.isFinite(v)) push(g, k, v); return; }
      const s = String(v).trim();
      if (s) push(g, k, s);
    };
    const push = (g, k, v) => {
      out[g][k] = out[g][k] === undefined ? v : [...[out[g][k]].flat(), v];
    };
    for (const block of [src, ...(src.at_level || [])]) {
      for (const g of ['combat', 'saves']) {
        for (const [k, v] of Object.entries(block?.[g] || {})) {
          // Only dice need rolling and storing; a flat combat bonus is read
          // straight off the class every render and must not be double-counted -
          // and that includes a flat member of a composed list, which
          // classBonuses now counts itself (F60).
          if (typeof v === 'string') add(g, k, v);
          else if (Array.isArray(v)) {
            for (const one of v) if (typeof one === 'string') add(g, k, one);
          }
        }
      }
    }
    out.attributes = diceBonuses(cls);
    return out;
  }

  function diceBonuses(cls) {
    const out = {};
    const src = cls?.bonuses;
    if (!src) return out;
    const add = (k, v) => {
      if (typeof v === 'number') { if (Number.isFinite(v)) out[k] = out[k] === undefined ? v : [...[out[k]].flat(), v]; return; }
      const s = String(v).trim();
      if (!s) return;
      out[k] = out[k] === undefined ? s : [...[out[k]].flat(), s];
    };
    for (const block of [src, ...(src.at_level || [])]) {
      for (const [k, v] of Object.entries(block?.attributes || {})) {
        if (typeof v === 'string') add(k, v);
        // A composed list may mix the two - a race's flat +2 beside an
        // occupation's +1d4. Only its DICE are collected: classBonuses counts a
        // list's flat members itself, exactly as it counts a bare number.
        // BOOK-INGEST-AUDIT F60: this used to collect the flat parts too, so
        // they would ride in the roll - but the wizard rolls each half on its
        // own and never this composed list, so they rode in nothing.
        else if (Array.isArray(v)) for (const one of v) if (typeof one === 'string') add(k, one);
      }
    }
    return out;
  }

  // The attribute values every table should be read against: rolled plus what
  // the class grants. A bonus to an attribute the character does not have is
  // ignored rather than conjuring the attribute from nothing.
  function effective(attrs = {}, bonuses = null) {
    const add = bonuses?.attributes;
    const floors = bonuses?.attribute_minimums;
    if (!add && !floors) return { ...attrs };
    const out = { ...attrs };
    for (const [k, v] of Object.entries(add || {})) {
      if (typeof v === 'number' && typeof out[k] === 'number') out[k] = out[k] + v;
    }
    // "Minimum P.S. is 22; if lower, adjust up." Applied after the bonus, and
    // only to an attribute the character actually has — a floor must not
    // conjure an attribute from nothing any more than a bonus does.
    for (const [k, v] of Object.entries(floors || {})) {
      if (typeof v === 'number' && typeof out[k] === 'number' && out[k] < v) out[k] = v;
    }
    return out;
  }

  // Two numeric bonus blocks - what classBonuses returns - added together. The
  // second form's own delta and its table results arrive in this shape
  // (js/second-form.js) and ride ON TOP of the first form's block, so the two
  // are summed rather than one replacing the other. Floors keep the stricter.
  function sumBonuses(a, b) {
    const out = { attributes: {}, combat: {}, saves: {}, attribute_minimums: {} };
    for (const block of [a, b]) {
      for (const g of ['attributes', 'combat', 'saves']) {
        for (const [k, v] of Object.entries(block?.[g] || {})) {
          if (typeof v === 'number' && Number.isFinite(v)) out[g][k] = (out[g][k] || 0) + v;
        }
      }
      for (const [k, v] of Object.entries(block?.attribute_minimums || {})) {
        if (typeof v === 'number' && Number.isFinite(v)) {
          out.attribute_minimums[k] = Math.max(out.attribute_minimums[k] ?? 0, v);
        }
      }
    }
    return out;
  }

  // A derived section as the SECOND form shows it (BOOK-INGEST-AUDIT F74).
  //
  // The first form's numbers are the derived table plus whatever a human typed
  // over it - `combat` and `saves` hold overrides only. A second form has no
  // overrides of its own, and dropping the first form's would lose a typed
  // attacks-per-melee the Hand to Hand tables never derived. So the second form
  // shows the FIRST form's number plus the difference the form makes: the table
  // read against the second form's attributes and bonuses, less the same table
  // read against the first form's. An override that is not a number (a punch
  // typed as "1D4") is shown as typed.
  function inForm(kind, attrs, stored, firstBonuses, formBonuses, psychic, system = null) {
    const both = sumBonuses(firstBonuses, formBonuses);
    const read = (b) => (kind === 'saves' ? global.derive.saves(attrs, null, psychic, b, system)
      : kind === 'bio' ? global.derive.bio(attrs, null, b, system)
      : global.derive.combat(attrs, null, b, system));
    const first = read(firstBonuses);
    const second = read(both);
    const shown = kind === 'saves' ? global.derive.saves(attrs, stored, psychic, firstBonuses, system)
      : kind === 'bio' ? global.derive.bio(attrs, stored, firstBonuses, system)
      : global.derive.combat(attrs, stored, firstBonuses, system);
    const out = { ...shown };
    for (const [k, v] of Object.entries(second)) {
      const delta = (typeof v === 'number' ? v : 0) - (typeof first[k] === 'number' ? first[k] : 0);
      const base = out[k];
      const num = typeof base === 'number' ? base
        : (typeof base === 'string' && /^-?\d+$/.test(base.trim()) ? Number(base) : null);
      if (num !== null) out[k] = num + delta;
      else if (base === undefined) out[k] = v;
    }
    return out;
  }

  function addBonus(derived, block) {
    if (!block) return derived;
    const out = { ...derived };
    for (const [k, v] of Object.entries(block)) {
      if (typeof v !== 'number' || !Number.isFinite(v)) continue;
      // Text is a two-state psionic target: no one number to add to.
      if (typeof out[k] === 'string') continue;
      out[k] = (typeof out[k] === 'number' ? out[k] : 0) + v;
    }
    return out;
  }

  // Stored values win over derived ones; a blank/absent field falls back to the
  // derived default so a sheet is useful the moment it is created.
  function merge(derived, stored) {
    const out = { ...derived };
    for (const [k, v] of Object.entries(stored || {})) {
      if (v !== null && v !== undefined && v !== '') out[k] = v;
    }
    return out;
  }

  global.derive = {
    // `bonuses` is optional throughout — a call that omits it behaves exactly
    // as it did before class bonuses existed.
    combat: (attrs, stored, bonuses, system) => {
      const base = deriveCombat(effective(attrs, bonuses), system);
      // A Hand to Hand skill STATES how many attacks the character starts with
      // (p.347) rather than adding to the base, so `attacks_base` replaces the
      // number and is kept out of the summing path - added instead, a first
      // level Expert would fight at six attacks rather than four.
      const combat = bonuses?.combat || {};
      const { attacks_base: attacksBase, ...adds } = combat;
      if (typeof attacksBase === 'number') base.attacks = attacksBase;
      return merge(addBonus(base, adds), stored);
    },
    // `psychic` (a psionics block or a bare tier) is optional — callers that do not know it get the 15+ target,
    // which is correct for a non-psychic. `system` (here, in combat, bio, parts
    // and inForm) picks that game's own attribute bonus chart (CHARTS); omitted,
    // or a game with none, reads the default chart exactly as before.
    saves: (attrs, stored, psychic, bonuses, system) =>
      merge(addBonus(deriveSaves(effective(attrs, bonuses), psychic, system), bonuses?.saves), stored),
    bio: (attrs, stored, bonuses, system) => merge(deriveBio(effective(attrs, bonuses), system), stored),

    classBonuses,
    characterBonuses,
    diceBonuses,
    diceBonusesByGroup,
    effective,
    sumBonuses,
    inForm,

    // What made a number what it is, for the sheet's hover text: how much came
    // from the attribute tables, how much from the class, and how much from the
    // skills the character has taken. Without this the only honest thing a
    // tooltip could say is the total.
    //
    // `classOnly` is the same bonuses block with the skills left out. Pass it
    // and the class and skill halves are reported separately; omit it and
    // everything lands in `from_class`, which is what every caller did before
    // skills could grant anything. Splitting matters because Boxing is +1
    // attack per melee: attributing that to the class is simply wrong, and a
    // number the player cannot trace is the thing these tooltips exist against.
    parts(kind, attrs, bonuses, psychic, classOnly, system = null) {
      const eff = effective(attrs, bonuses);
      const table = kind === 'saves' ? deriveSaves(eff, psychic, system)
        : kind === 'bio' ? deriveBio(eff, system)
        : deriveCombat(eff, system);
      // The attribute half of a class bonus shows up inside `table`, because the
      // table was read against the boosted attribute — so compare against the
      // same table read against the raw one to separate them.
      const raw = kind === 'saves' ? deriveSaves(attrs, psychic, system)
        : kind === 'bio' ? deriveBio(attrs, system)
        : deriveCombat(attrs, system);
      const pick = (b) => (kind === 'combat' ? b?.combat : kind === 'saves' ? b?.saves : null) || {};
      const direct = pick(bonuses);
      // The class half read against the class-only block, by exactly the same
      // route as the total — so the two are comparable and the remainder is
      // what the skills added, with no second implementation to drift.
      const classTable = classOnly
        ? (kind === 'saves' ? deriveSaves(effective(attrs, classOnly), psychic, system)
          : kind === 'bio' ? deriveBio(effective(attrs, classOnly), system)
          : deriveCombat(effective(attrs, classOnly), system))
        : null;
      const classDirect = classOnly ? pick(classOnly) : null;

      const out = {};
      for (const k of Object.keys(table)) {
        const fromAttrs = typeof raw[k] === 'number' ? raw[k] : 0;
        const viaAttrBonus = (typeof table[k] === 'number' ? table[k] : 0) - fromAttrs;
        const total = viaAttrBonus + (typeof direct[k] === 'number' ? direct[k] : 0);
        if (!classOnly) {
          out[k] = { attrs: fromAttrs, from_class: total, from_skills: 0 };
          continue;
        }
        const classVia = (typeof classTable[k] === 'number' ? classTable[k] : 0) - fromAttrs;
        const fromClass = classVia + (typeof classDirect[k] === 'number' ? classDirect[k] : 0);
        out[k] = { attrs: fromAttrs, from_class: fromClass, from_skills: total - fromClass };
      }
      return out;
    },
    // A class's Robot or Supernatural P.S. read off its table (see
    // STRENGTH_CATEGORIES); null for a class that states none.
    strengthCategory,
    strengthCategories: Object.keys(STRENGTH_CATEGORIES),
    // Shared so the powers picker gates on the same ordering the saves use.
    meetsTier,
    tiers: TIERS,
    // Which keys came from the tables rather than being typed in — the sheet
    // marks these so it is obvious what is calculated.
    isDerived: (stored, key) => {
      const v = stored?.[key];
      return v === null || v === undefined || v === '';
    },
    // The book's damage flow as ONE pure function, called by the sheet's Damage
    // and by the G.M.'s on the dashboard (UI-AUDIT F46) - two copies of a rule
    // are two rules. M.D.C. beings take it on M.D.C.; everyone else runs S.D.C.
    // down first and the remainder reaches H.P. Returns the new value of each
    // pool it moved. Nothing clamps: negative H.P. is a real Palladium state,
    // and which armour took a hit is the table's call, not this function's.
    damageCascade: (data, amt) => {
      const patch = {};
      if (data?.mdc_max != null) {
        patch.mdc_current = (data.mdc_current ?? 0) - amt;
      } else {
        const sdc = data?.sdc_current ?? 0;
        const offSdc = Math.min(Math.max(sdc, 0), amt);
        if (offSdc > 0) patch.sdc_current = sdc - offSdc;
        const rest = amt - offSdc;
        if (rest > 0) patch.hp_current = (data?.hp_current ?? 0) - rest;
      }
      return patch;
    },

    // What a rest recovers in one pool: rate x hours, never past the maximum
    // (recovering past full is not recovery; the steppers still allow over-max
    // by hand). From below zero it climbs back through zero like any other
    // number. The maximum is the ACTIVE form's - activePools below hands it in.
    restGain: (cur, max, rate, hours) =>
      Math.min(Math.round(n(rate) * n(hours)), Math.max(n(max) - n(cur), 0)),

    // ─── the ACTIVE FORM's pools (Nightbane follow-up 5, 2026-09-17) ───
    //
    // A character whose class states a `second_form` - a Nightbane's Morphus -
    // tracks that form's S.D.C. and hit points on their own (survey D5), and
    // Nate's later call was that damage, healing and rest land on WHICHEVER form
    // is active. These are that routing, shared by the sheet and the G.M.
    // dashboard so the two cannot disagree about where a hit went.
    //
    // `form` is the fold the server hands out (js/second-form.js's
    // secondFormView, or the roster's summary of it): `active`, and the form's
    // own `sdc_current`/`sdc_max`/`hp_current`/`hp_max`. Null, or active
    // "first", and each function below treats `data` exactly as before - a
    // one-body character is what it was.
    //
    // The pools a press reads: the character, with the second form's S.D.C. and
    // hit points standing in for the first form's while that form is active.
    // Everything else - M.D.C., P.P.E., I.S.P. - is one pool both forms share.
    activePools: (data, form) => {
      if (!form || form.active !== 'second') return data;
      return { ...data, hp_current: form.hp_current, hp_max: form.hp_max,
        sdc_current: form.sdc_current, sdc_max: form.sdc_max };
    },

    // A patch of new values ({ sdc_current: 0, hp_current: -2 }) as the change
    // the events route takes: `character` for the first form's columns,
    // `second_form` for the active second form's own pools, each field with the
    // `from` it replaces. The same rules either way - nothing here clamps, as
    // damageCascade does not, so a Morphus goes below zero into hit points
    // exactly as a Facade does. A form switch moves nothing: the target is
    // decided by the form active when the press is made.
    playChanges: (data, form, patch) => {
      const onForm = !!form && form.active === 'second';
      const out = {};
      for (const [field, to] of Object.entries(patch || {})) {
        const own = onForm && FORM_POOL_FIELDS.includes(field);
        const from = own ? form[field] : data?.[field];
        (out[own ? 'second_form' : 'character'] ||= {})[field] = { from: from ?? 0, to };
      }
      return out;
    },

    // Write a change's `to` - or its `from`, to roll it back - into the objects
    // it was built from, and return the pool keys it moved so the caller can
    // repaint them. The undo route's `restored` ({ character: { f: v },
    // second_form: { f: v } }) carries bare values, and goes in with side null.
    applyPlayChanges: (data, form, changes, side = 'to') => {
      const moved = [];
      for (const [group, target] of [['character', data], ['second_form', form]]) {
        if (!target) continue;
        for (const [field, v] of Object.entries(changes?.[group] || {})) {
          target[field] = side ? v?.[side] : v;
          moved.push(field.replace(/_current$/, ''));
        }
      }
      return moved;
    },
    formPoolFields: FORM_POOL_FIELDS,
  };
})(globalThis);
