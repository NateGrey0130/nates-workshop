// What a race and an occupation each keep when they are paired: the class that
// supersedes its race, P.P.E. and money, skills, and the related and secondary counts.
//
// Part of regression.mjs step [7/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { combineClasses, occAllowedForRace, raceAllowedForOcc } from '../../js/parser.js';
import { composeClass } from '../../js/compose.js';

export async function racePairingChecks({ check, api }) {
// ---------- a class that supersedes its race ----------
// BOOK-INGEST-AUDIT.md F11. The Cosmo-Knight is a transformation: the entry
// prints its own dice, M.D.C. and P.P.E., and its skills line says the skills
// of the past life are lost. Composed race-first it arrived wrong in 56 of its
// 57 possible pairings.
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];
  const races = classes.filter((c) => c.category === 'rcc');
  const flagged = classes.filter((c) => c.supersedes_race === true);

  // The flag is opt-in and only an O.C.C. can act on it.
  const misplaced = flagged.filter((c) => c.category !== 'occ');
  check('every class declaring supersedes_race is an O.C.C.',
    misplaced.length === 0, misplaced.map((c) => c.id).join(', '));

  // The mean of an attribute expression, computed here rather than imported, so
  // this checks the parser's answer instead of restating it.
  const reach = (e) => {
    const m = String(e ?? '').trim().match(/^(\d+)d(\d+)(?:x(\d+))?(?:([+-])(\d+))?$/i);
    if (!m) return null;
    const mult = m[3] ? +m[3] : 1;
    return ((+m[1] + (+m[1] * +m[2])) * mult) / 2 + (m[4] ? (m[4] === '-' ? -1 : 1) * +m[5] : 0);
  };

  const lostPool = [], carried = [], weaker = [], invented = [];
  let pairs = 0;
  for (const occ of flagged) {
    const own = new Set((occ.skills?.occ_skills || []).filter((e) => e?.name).map((e) => e.name));
    for (const r of races) {
      pairs++;
      const c = combineClasses(r, occ);

      // The transformed body is the class's, not the race's.
      for (const k of ['hit_points_base', 'sdc_base', 'mdc_base', 'ppe_base', 'starting_money']) {
        if (occ[k] != null && c[k] !== occ[k]) lostPool.push(`${r.id}+${occ.id}: ${k}`);
      }
      // "the skills of his past life are lost and the character is reborn"
      const through = (c.skills?.occ_skills || []).filter((e) => e?.name && !own.has(e.name));
      if (through.length) carried.push(`${r.id}+${occ.id}: ${through.length}`);

      // Attributes are the carve-out: whichever reaches higher, per attribute,
      // and never below what the class prints on its own.
      for (const a of ['IQ', 'ME', 'MA', 'PS', 'PP', 'PE', 'PB', 'Spd']) {
        const got = c.attribute_dice?.[a];
        if (got == null) continue;
        if (got !== occ.attribute_dice?.[a] && got !== r.attribute_dice?.[a]) {
          invented.push(`${r.id}+${occ.id}: ${a}`);
        }
        const mine = reach(occ.attribute_dice?.[a]), now = reach(got);
        if (mine != null && now != null && now < mine) weaker.push(`${r.id}+${occ.id}: ${a} ${got} < ${occ.attribute_dice[a]}`);
      }
    }
  }
  check('a superseding class composes against every race',
    flagged.length === 0 || pairs === flagged.length * races.length,
    `${flagged.length} flagged x ${races.length} races = ${pairs}`);
  check('and keeps its own pools rather than the race\'s',
    lostPool.length === 0, lostPool.slice(0, 5).join('; '));
  check('and no past-life skill survives the transformation',
    carried.length === 0, carried.slice(0, 5).join('; '));
  check('and no attribute comes out below what the class prints alone',
    weaker.length === 0, weaker.slice(0, 5).join('; '));
  check('and every attribute expression is one of the two, never invented',
    invented.length === 0, invented.slice(0, 5).join('; '));

  // THE POSTURE. Every class WITHOUT the flag must compose exactly as it did
  // before F11 - race-primary, pools from the race wherever it states them.
  const plain = classes.filter((c) => c.category === 'occ' && c.supersedes_race !== true);
  const drifted = [];
  for (const occ of plain.slice(0, 25)) {
    for (const r of races.slice(0, 12)) {
      const c = combineClasses(r, occ);
      // A key the occupation opts into through `overrides_race` (F111) is its
      // own by declaration and is checked in the block below, not here.
      const taken = Array.isArray(occ.overrides_race) ? occ.overrides_race : [];
      // starting_money joined this list with F111, the second key an
      // occupation may now opt into, so its race-first default is asserted too.
      for (const k of ['mdc_base', 'ppe_base', 'sdc_base', 'starting_money']) {
        if (taken.includes(k)) continue;
        // And a key the RACE yields to this occupation's group through
        // `yields_to_occupation` (F111, the Larhold part), likewise below.
        const yielded = r.yields_to_occupation?.[k];
        if (Array.isArray(yielded) && yielded.includes(occ.occ_group) && occ[k] != null) continue;
        if (r[k] != null && c[k] !== r[k]) drifted.push(`${r.id}+${occ.id}: ${k}`);
      }
    }
  }
  check('and an occupation without the flag still loses its pools to the race',
    drifted.length === 0, drifted.slice(0, 5).join('; '));
}

// ---------- an occupation that takes its P.P.E. or money over the race ----------
// BOOK-INGEST-AUDIT.md F111, taken 2026-09-27 as an OPT-IN per occupation on
// Nate's word, not as the global rule it proposed: a census of every legal
// published pairing found that rule would move ~9,390 pairings' P.P.E. (2,451
// of them down) and ~6,048 pairings' money. `overrides_race` lists which of
// ppe_base and starting_money the occupation takes over.
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];
  const byId = new Map(classes.map((c) => [c.id, c]));
  const races = classes.filter((c) => c.category === 'rcc');
  const takers = classes.filter((c) => c.overrides_race != null);

  // PINNED BY NAME, because the key reaches every race the occupation can be
  // taken with: adding it to an occupation open to all races (the Larhold
  // Shaman, which F111 names) moves some 200 pairings, the ADD and own-figure
  // races among them. That should be a decision someone makes, so it fails here.
  // Rifts World Book 32: Lemuria prints the Serpent Hunter its own P.P.E.
  // (printed 76: P.E. x2, +2D6 per level) for the eleven spells it grants, and
  // the class is open to every race (95% are Lemurians), so the override
  // reaches them all. Added 2026-10-05 with the class.
  // Palladium Fantasy Book 9: The Baalgor Wastelands: the Quorian
  // Oneiromancer is the Psi-Mystic in all respects (printed 57), P.P.E.
  // included, and the Soldier of Darkness prints its own P.E. x2 +2D6 per
  // level (printed 144). Each pairs with one race only. Added 2026-10-10.
  // Rifts Dimension Book 14: The Thundercloud Galaxy: the Shakdan
  // Doctor/Interrogator prints its own P.P.E. (printed 74) over the Shakdan
  // race's 6D6 (printed 73), and pairs with the Shakdan only. Added 2026-12-04.
  const want = ['arkhon-esp-specialist', 'arkhon-spectral-hunter', 'kwarla-mystic', 'quorian-oneiromancer', 'serpent-hunter', 'shakdan-doctor-interrogator', 'soldier-of-darkness'];
  const got = takers.map((c) => c.id).sort();
  check('the occupations declaring overrides_race are the pinned ones',
    JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)}`);

  // Each taker composes to its OWN value for every listed key, with every race
  // it can be taken with; every key it does not list stays the race's.
  const wrong = [];
  for (const occ of takers) {
    const only = occ.race_restrictions?.only;
    const with_ = Array.isArray(only) ? races.filter((r) => only.includes(r.id)) : races;
    for (const r of with_) {
      const c = combineClasses(r, occ);
      for (const k of ['ppe_base', 'starting_money']) {
        // A key the RACE yields to this occupation's group is the occupation's
        // too, the same rule the yield check below states from the other side.
        // No taker met a yielding race on an unlisted key until the Serpent
        // Hunter (men-of-arms, open to every race) met the Larhold Barbarian,
        // which yields its money to men-of-arms.
        const yielded = r.yields_to_occupation?.[k];
        const listed = occ.overrides_race.includes(k)
          || (Array.isArray(yielded) && yielded.includes(occ.occ_group));
        const expect = listed && occ[k] != null ? occ[k] : (r[k] ?? occ[k]);
        if (c[k] !== expect) wrong.push(`${r.id}+${occ.id}: ${k} ${c[k]} (want ${expect})`);
      }
    }
  }
  check('and each composes to its own figure for the keys it lists, and only those',
    takers.length > 0 && wrong.length === 0, wrong.slice(0, 5).join('; '));

  // The two production pairings, against the stored figures the book prints:
  // South America 2 printed 74 (2D4x1000) and 76 (2D6x1000) over the Arkhon
  // R.C.C.'s 1D6x1000 (printed 73).
  const arkhon = byId.get('arkhon');
  const hunter = byId.get('arkhon-spectral-hunter');
  const esp = byId.get('arkhon-esp-specialist');
  check('an Arkhon Spectral Hunter starts with its own 2D4x1000, not the race\'s 1D6x1000',
    !!(arkhon && hunter) && arkhon.starting_money === '1d6x1000'
    && combineClasses(arkhon, hunter).starting_money === '2d4x1000',
    arkhon && hunter ? String(combineClasses(arkhon, hunter).starting_money) : 'class missing');
  check('and an Arkhon ESP Specialist with its own 2D6x1000',
    !!(arkhon && esp) && combineClasses(arkhon, esp).starting_money === '2d6x1000',
    arkhon && esp ? String(combineClasses(arkhon, esp).starting_money) : 'class missing');
}

// ---------- a race that yields its P.P.E. or money to an occupation ----------
// BOOK-INGEST-AUDIT.md F111, the Larhold part, taken 2026-09-27 on Nate's word
// as a RACE-side key: the Larhold Shaman is open to every race, so the
// occupation-side `overrides_race` would have reached the races whose P.P.E.
// adds to a mage's or prints its own. `yields_to_occupation` maps ppe_base or
// starting_money to the occupation groups whose stated figure wins it, and
// only a race whose own book says so carries it.
{
  const classes = (await api('GET', '/classes')).body.classes || [];
  const byId = new Map(classes.map((c) => [c.id, c]));
  const races = classes.filter((c) => c.category === 'rcc');
  const occs = classes.filter((c) => c.category === 'occ');
  const yielders = races.filter((c) => c.yields_to_occupation != null);

  // PINNED BY NAME: each of these prints its P.P.E. as the figure for a
  // character who does NOT take a magic (or, in Palladium Fantasy, clergy)
  // occupation - Underseas printed 99, PF printed 289 and 291, South America 2
  // printed 186, Canada printed 131 (the Aardan Tek's "5D6 or per magic
  // O.C.C."), and D-Bees of North America printed 26 (the A'rac's identical
  // "2D6 or per magic O.C.C."), and Rifts World Book 32: Lemuria printed 49
  // (the Lemurian's 5D6 + P.E. is the figure of one "who does not take up a
  // magic O.C.C.") and printed 41-42 (the Ichthylean, whose only printed
  // occupations are magic ones; its page gives a mage no figure, and the
  // yield is the importer's reading, recorded in the survey).
  // A race added here should be a decision someone
  // reads the book for, and the ADD races (rifts-cyclops, rifts-elf) must never
  // be among them.
  // Palladium Fantasy Book 9: The Baalgor Wastelands prints the Cyclops's
  // and the Nimro's P.P.E. with "or by magic O.C.C." (printed 40 and 43);
  // these are the Palladium Fantasy rows, not rifts-cyclops. Added 2026-10-10.
  // Rifts World Book 21: Splynn Dimensional Market printed 81 gives the
  // Octoman "P.P.E. Base: 4D6, unless a magic O.C.C. is selected". 2026-11-19.
  // Printed 85-87 gives the Pythonan 3D6+10, or the usual for a magic O.C.C. if
  // one is selected. 2026-11-19.
  // Rifts Dimension Book 3: Phase World Sourcebook printed 15-16 gives the Oni
  // a P.P.E. that a magic O.C.C. replaces. 2026-12-01.
  // Rifts Dimension Book 5: The Anvil Galaxy: the Iborian Healer's racial
  // character who takes another O.C.C. has that occupation's money (printed 39),
  // and the Ultrovian's P.P.E. gives way to a magic O.C.C.'s (printed 61-62).
  // The same book printed 44-45 gives the Star Elf "5D6 or by magic O.C.C.".
  // 2026-12-02.
  const want = ['aardan-tek', 'amphib', 'arac', 'cyclops', 'draconid', 'elf', 'human', 'iborian-healer', 'ichthylean', 'larhold-barbarian', 'lemurian', 'nimro', 'octoman', 'phase-world-sourcebook-oni', 'pythonan', 'star-elf', 'ultrovian'];
  const got = yielders.map((c) => c.id).sort();
  check('the races declaring yields_to_occupation are the pinned ones',
    JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)}`);

  // Every legal pairing of each: a key the race yields to the occupation's
  // group is the occupation's when it states one, and every other stays the
  // race's. Legal as the wizard offers it: same system, both restrictions.
  const wrong = [];
  let pairs = 0;
  for (const r of yielders) {
    for (const occ of occs) {
      if (occ.system !== r.system || occ.supersedes_race === true) continue;
      if (!occAllowedForRace(r, occ).allowed || !raceAllowedForOcc(occ, r).allowed) continue;
      pairs++;
      const c = combineClasses(r, occ);
      for (const k of ['ppe_base', 'starting_money']) {
        const groups = r.yields_to_occupation[k];
        const takes = (Array.isArray(groups) && groups.includes(occ.occ_group))
          || (Array.isArray(occ.overrides_race) && occ.overrides_race.includes(k));
        const expect = takes && occ[k] != null ? occ[k] : (r[k] ?? occ[k]);
        if (c[k] !== expect) wrong.push(`${r.id}+${occ.id}: ${k} ${c[k]} (want ${expect})`);
      }
    }
  }
  check('and each yields exactly the keys and groups it names, in every legal pairing',
    yielders.length > 0 && pairs > 0 && wrong.length === 0, `${pairs} pairings; ` + wrong.slice(0, 5).join('; '));

  // The pairing F111 opened on, against the stored figures the book prints:
  // the Shaman's 3D6x10 + P.E. and 2D6x1000 (printed 189-190) over the
  // Barbarian's 3D6 and 1D6x1000 (printed 186).
  const larhold = byId.get('larhold-barbarian');
  const shaman = byId.get('larhold-shaman');
  const ls = larhold && shaman ? combineClasses(larhold, shaman) : null;
  check('a Larhold Shaman casts from the Shaman\'s P.P.E., not the Barbarian\'s 3D6',
    !!ls && larhold.ppe_base === '3d6' && /^3d6x10/.test(shaman.ppe_base) && ls.ppe_base === shaman.ppe_base,
    ls ? String(ls.ppe_base) : 'class missing');
  check('and starts with the Shaman\'s 2D6x1000, not the Barbarian\'s 1D6x1000',
    !!ls && larhold.starting_money === '1d6x1000' && ls.starting_money === '2d6x1000',
    ls ? String(ls.starting_money) : 'class missing');
  // And the ADD race beside it, which carries no key, is untouched.
  const cyclops = byId.get('rifts-cyclops');
  const llw = byId.get('ley-line-walker');
  check('while a Cyclops ley line walker keeps the race\'s P.P.E. (its book adds, so it yields nothing)',
    !!(cyclops && llw) && cyclops.yields_to_occupation == null
    && combineClasses(cyclops, llw).ppe_base === cyclops.ppe_base,
    cyclops && llw ? String(combineClasses(cyclops, llw).ppe_base) : 'class missing');
  // Palladium Fantasy: "2D6 for most adults, unless a mage or clergy O.C.C."
  const human = byId.get('human');
  const wizard = byId.get('wizard');
  const priest = byId.get('priest-of-light');
  check('a PF human wizard and priest of light take their occupation\'s P.P.E., not the race\'s 2D6',
    !!(human && wizard && priest) && human.ppe_base === '2d6'
    && combineClasses(human, wizard).ppe_base === wizard.ppe_base
    && combineClasses(human, priest).ppe_base === priest.ppe_base,
    human && wizard ? String(combineClasses(human, wizard).ppe_base) : 'class missing');
}

// ---------- a race that keeps only a few skills in a pairing ----------
// BOOK-INGEST-AUDIT.md F114, taken 2026-09-27: a race's `pairing_skills` names
// which of its named occ_skills survive a pairing, where its book's R.C.C. list
// is the kit of a member who takes no occupation. F11's union stays the default
// for every race that does not declare it.
{
  const classes = (await api('GET', '/classes')).body.classes || [];
  const byId = new Map(classes.map((c) => [c.id, c]));
  const races = classes.filter((c) => c.category === 'rcc');
  const occs = classes.filter((c) => c.category === 'occ');
  const keepers = races.filter((c) => c.pairing_skills != null);

  // PINNED BY NAME: a wrap-aware search of every cached book on 2026-09-27
  // found only South America 2 printed 186 keeping a subset of a full R.C.C.
  // list; every other "in addition to O.C.C. skills" race ADDS its list. A
  // race added here should be a decision someone reads the book for.
  // Rifts Dimension Book 5: The Anvil Galaxy, read 2026-12-02: the Iborian
  // Healer, Kelesh Collector and Sinestrian Mechanic rows each print an R.C.C.
  // list that a character taking another O.C.C. does not keep (printed 39-43),
  // and so do the True Naruni's and Uteni's (printed 48-51), so only the
  // book-wide native language lines (printed 34) survive.
  const want = ['iborian-healer', 'kelesh-collector', 'larhold-barbarian', 'sinestrian-mechanic', 'true-naruni', 'uteni'];
  const got = keepers.map((c) => c.id).sort();
  check('the races declaring pairing_skills are the pinned ones',
    JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)}`);

  // Every legal pairing of each: none of the race's unlisted named skills and
  // none of its choice groups survive unless the occupation grants them too.
  const leaked = [];
  let pairs = 0;
  for (const r of keepers) {
    const kept = new Set(r.pairing_skills.map((p) => String(p.name).toLowerCase()));
    for (const occ of occs) {
      if (occ.system !== r.system || occ.supersedes_race === true) continue;
      if (!occAllowedForRace(r, occ).allowed || !raceAllowedForOcc(occ, r).allowed) continue;
      pairs++;
      const c = combineClasses(r, occ).skills.occ_skills;
      const occNamed = new Set((occ.skills?.occ_skills || []).filter((s) => s.name).map((s) => String(s.name).toLowerCase()));
      for (const s of r.skills?.occ_skills || []) {
        if (s.name) {
          const k = String(s.name).toLowerCase();
          const held = c.some((x) => x.name && String(x.name).toLowerCase() === k);
          if (kept.has(k) !== held && !occNamed.has(k)) leaked.push(`${r.id}+${occ.id}: ${s.name} ${held ? 'held' : 'lost'}`);
        } else if (c.includes(s)) {
          leaked.push(`${r.id}+${occ.id}: a race choice group`);
        }
      }
    }
  }
  check('and each keeps exactly the skills it lists, in every legal pairing',
    keepers.length > 0 && pairs > 0 && leaked.length === 0, `${pairs} pairings; ` + leaked.slice(0, 5).join('; '));

  // The pairing F114 opened on, against the book: War Bison at the Shaman's
  // own 60 over the key's 50, W.P. Archery and Language: Larhold kept, and
  // none of Detect Ambush, the second Hand to Hand or the race's W.P. pick.
  const larhold = byId.get('larhold-barbarian');
  const shaman = byId.get('larhold-shaman');
  const ls = larhold && shaman ? combineClasses(larhold, shaman).skills.occ_skills : null;
  const base = (n) => ls?.find((s) => s.name === n)?.base;
  check('a Larhold Shaman keeps War Bison at its own 60, W.P. Archery and Language: Larhold 98',
    !!ls && base('Riding: War Bison') === 60 && base('W.P. Archery') === 0 && base('Language: Larhold') === 98,
    ls ? `${base('Riding: War Bison')}/${base('W.P. Archery')}/${base('Language: Larhold')}` : 'class missing');
  check('and none of the race\'s Detect Ambush, Hand to Hand: Expert or W.P. of choice',
    !!ls && base('Detect Ambush') == null && base('Hand to Hand: Expert') == null
    && !ls.some((s) => !s.name && (s.categories || []).includes('Weapon Proficiencies')),
    ls ? ls.map((s) => s.name || '[group]').join(', ') : 'class missing');
  const llw = byId.get('ley-line-walker');
  const ll = larhold && llw ? combineClasses(larhold, llw).skills.occ_skills : null;
  check('and a Larhold ley line walker carries War Bison at the key\'s 50',
    !!ll && ll.find((s) => s.name === 'Riding: War Bison')?.base === 50,
    ll ? String(ll.find((s) => s.name === 'Riding: War Bison')?.base) : 'class missing');

  // The Hand to Hand price list in a pairing is the occupation's, and NONE
  // where the occupation states none (Nate, 2026-10-12, for every race; the
  // aside under F114). It was the race's as a fallback, so a Larhold
  // Cyber-Knight bought styles off the Barbarian's list over the Martial Arts
  // the Cyber-Knight grants.
  const ck = byId.get('cyber-knight');
  const lck = larhold && ck ? combineClasses(larhold, ck) : null;
  check('a Larhold Cyber-Knight carries no Hand to Hand price list, where the Cyber-Knight states none',
    !!lck && larhold.skills?.hand_to_hand != null && ck.skills?.hand_to_hand == null
    && lck.skills.hand_to_hand === undefined,
    lck ? JSON.stringify(lck.skills.hand_to_hand) : 'class missing');
  const h2hKept = [];
  const h2hLent = [];
  let statesOne = 0;
  let statesNone = 0;
  for (const r of races) {
    if (r.skills?.hand_to_hand == null) continue;
    for (const occ of occs) {
      if (occ.system !== r.system || occ.supersedes_race === true) continue;
      if (!occAllowedForRace(r, occ).allowed || !raceAllowedForOcc(occ, r).allowed) continue;
      const got = combineClasses(r, occ).skills.hand_to_hand;
      if (occ.skills?.hand_to_hand != null) {
        statesOne++;
        if (JSON.stringify(got) !== JSON.stringify(occ.skills.hand_to_hand)) h2hKept.push(`${r.id}+${occ.id}`);
      } else {
        statesNone++;
        if (got !== undefined) h2hLent.push(`${r.id}+${occ.id}`);
      }
    }
  }
  check('and in every legal pairing of a race with a price list, an occupation that states one keeps exactly its own',
    statesOne > 0 && h2hKept.length === 0, `${statesOne} pairings; ` + h2hKept.slice(0, 5).join('; '));
  check('and one that states none is lent nothing by the race',
    statesNone > 0 && h2hLent.length === 0, `${statesNone} pairings; ` + h2hLent.slice(0, 5).join('; '));
  const alone = larhold ? composeClass({ rcc: larhold }) : null;
  check('while a Larhold played with no occupation keeps its own price list',
    !!alone && alone.skills?.hand_to_hand != null
    && JSON.stringify(alone.skills.hand_to_hand) === JSON.stringify(larhold.skills.hand_to_hand),
    alone ? JSON.stringify(alone.skills?.hand_to_hand) : 'class missing');
}

// ---------- a race that takes fewer of a paired occupation's picks ----------
// BOOK-INGEST-AUDIT.md F129, the mechanic built 2026-10-13: a race's
// `pairing_counts` cuts the related and secondary counts of the occupation it
// pairs with, by a factor or a cap, for every occupation or the ones it names.
// The occupation's whole counts stay the default for every race without it.
{
  const classes = (await api('GET', '/classes')).body.classes || [];
  const races = classes.filter((c) => c.category === 'rcc');
  const occIds = new Set(classes.filter((c) => c.category === 'occ').map((c) => c.id));
  const trimmers = classes.filter((c) => c.pairing_counts != null);

  // PINNED BY NAME: the two classes whose book prints a cut (`~186`, D-Bees of
  // North America printed 144 and 145). A race added here should be a decision
  // someone reads the book for. Rifts World Book 21: Splynn Dimensional
  // Market printed 85-87 halves the Pythonan's O.C.C. Related and Secondary
  // skills. Added 2026-11-19. Printed 89-90 of the same book halves the
  // Rulian Translator's for any scholar or adventurer O.C.C. Added 2026-11-19.
  // Rifts World Book 36: Sovietski printed 66-68 cuts the Shu-Shuum's O.C.C.
  // Related and Secondary skills to zero with any O.C.C. Added 2026-11-22.
  // Rifts Dimension Book 4: Skraypers printed 61 halves the Rithe's O.C.C.
  // Related and Secondary skills with virtually any O.C.C. Added 2026-12-03.
  // Rifts Dimension Book 12: Dimensional Outbreak halves the O.C.C. Related
  // and Secondary skills of the Mercurial (printed 167-169) and of the Zangerine
  // warrior (printed 176). Added 2026-12-04.
  const want = ['mercurial', 'nmbyr-gorilla-man', 'noli-bushman', 'pythonan', 'rithe', 'rulian-translator', 'sovietski-shu-shuum', 'zangerine'];
  const got = trimmers.map((c) => c.id).sort();
  check('the races declaring pairing_counts are the pinned ones',
    races.length > 0 && JSON.stringify(got) === JSON.stringify(want), `got ${JSON.stringify(got)}`);

  // What each one's page asks for, composed through the real parser against
  // the occupations this build holds. The Noli's is "reduce to three each" for
  // two occupations, so the Cowboy keeps its counts and a list already under
  // three is left alone; the N'mbyr's is "by half" for any occupation, an odd
  // count rounding down (Nate, 2026-10-12).
  const byId = new Map(classes.map((c) => [c.id, c]));
  const count = (c, key) => (typeof c?.skills?.[key]?.count === 'number' ? c.skills[key].count : null);
  const pair = (c) => `${count(c, 'occ_related_skills')}/${count(c, 'secondary_skills')}`;
  const [noli, nmbyr, scout, vagabond, cowboy, grunt] =
    ['noli-bushman', 'nmbyr-gorilla-man', 'wilderness-scout', 'vagabond', 'cowboy', 'coalition-grunt'].map((id) => byId.get(id));
  const have = !!(noli && nmbyr && scout && vagabond && cowboy && grunt);
  const atMost3 = (n) => (n == null ? null : Math.min(n, 3));
  const halved = (n) => (n == null ? null : Math.floor(n / 2));
  const wantPair = (occ, f) => `${f(count(occ, 'occ_related_skills'))}/${f(count(occ, 'secondary_skills'))}`;
  check('a Noli Wilderness Scout and a Noli Vagabond have at most three of each',
    have && pair(combineClasses(noli, scout)) === wantPair(scout, atMost3)
      && pair(combineClasses(noli, vagabond)) === wantPair(vagabond, atMost3)
      && count(combineClasses(noli, vagabond), 'occ_related_skills') === 3,
    have ? `scout ${pair(combineClasses(noli, scout))}, vagabond ${pair(combineClasses(noli, vagabond))}` : 'class missing');
  check('and a Noli Cowboy keeps the Cowboy\'s counts',
    have && pair(combineClasses(noli, cowboy)) === pair(cowboy) && count(cowboy, 'occ_related_skills') > 3,
    have ? `${pair(combineClasses(noli, cowboy))} of ${pair(cowboy)}` : 'class missing');
  check('and a N\'mbyr Coalition Grunt has half of each, an odd count rounded down',
    have && pair(combineClasses(nmbyr, grunt)) === wantPair(grunt, halved)
      && count(grunt, 'occ_related_skills') % 2 === 1
      && count(combineClasses(nmbyr, grunt), 'occ_related_skills') === (count(grunt, 'occ_related_skills') - 1) / 2,
    have ? `${pair(combineClasses(nmbyr, grunt))} of ${pair(grunt)}` : 'class missing');

  // The parser cannot see the catalog, so an occupation id it accepts may name
  // nothing - and an entry that reaches no occupation trims nothing, silently.
  const strays = [];
  for (const r of trimmers) {
    for (const entry of r.pairing_counts) {
      for (const id of entry.occupations || []) if (!occIds.has(id)) strays.push(`${r.id}: ${id}`);
    }
  }
  check('and every occupation one names is a published O.C.C.', strays.length === 0, strays.join('; '));
}
}
