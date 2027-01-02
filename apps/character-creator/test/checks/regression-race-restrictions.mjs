// Which occupations a race may take, and which races may take an occupation.
//
// Part of regression.mjs step [7/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { OCC_GROUPS, RACE_NONE, isChoiceGroup, occAllowedForRace, raceAllowedForOcc } from '../../js/parser.js';

export async function raceRestrictionChecks({ check, api, campaignId, attrs, items }) {
// ---------- race and O.C.C. restrictions ----------
// Printed 21: not all O.C.C.s are open to every race. Eight of the fourteen
// Palladium races print a real limit, and until `occ_restrictions` landed the
// prose was display-only - the player was told and nothing stopped them.
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];
  const byId = Object.fromEntries(classes.map((c) => [c.id, c]));

  // Asserted as an INVARIANT rather than a count. This used to read
  // `grouped.length === 25` and passed happily for months while all 34 Rifts
  // O.C.C.s carried no group at all - so a `group:` token matched nothing on
  // the Rifts side, and a race written with one would have failed CLOSED as an
  // `only` or, far worse, OPEN as an `except`. A hardcoded number cannot see
  // that; "every occupation has a group" can, and it catches the next O.C.C.
  // imported without one instead of waiting for a race to trip over it.
  const occs = classes.filter((c) => c.category === 'occ');
  const ungrouped = occs.filter((c) => !c.occ_group);
  check('every O.C.C. carries the group its book section gives it',
    occs.length > 0 && ungrouped.length === 0,
    `${ungrouped.length} of ${occs.length} ungrouped: ${ungrouped.map((c) => c.id).join(', ')}`);

  const grouped = classes.filter((c) => c.occ_group);
  const badGroup = grouped.filter((c) => !OCC_GROUPS.includes(c.occ_group));
  check('and every group is one of the five the book prints',
    badGroup.length === 0, badGroup.map((c) => `${c.id}=${c.occ_group}`).join(', '));
  const wrongSide = classes.filter((c) => (c.occ_group && c.category !== 'occ')
    || (c.occ_restrictions && c.category !== 'rcc'));
  check('a group is on an O.C.C. and a restriction on a race, never the other way',
    wrongSide.length === 0, wrongSide.map((c) => c.id).join(', '));

  // The eight Palladium races the rule was written for are NAMED rather than
  // counted, so importing a race that carries a restriction of its own - the
  // Norse Giant and the Warriors of Valhalla were the first - adds to this list
  // instead of breaking it, while a Palladium race silently LOSING its
  // restriction still fails. A bare count could not tell those two apart.
  const restricted = classes.filter((c) => c.occ_restrictions);
  const PALLADIUM_RESTRICTED = ['dwarf', 'gnome', 'goblin', 'hob-goblin', 'kobold',
    'orc', 'troglodyte', 'troll'];
  const lost = PALLADIUM_RESTRICTED.filter((id) => !restricted.some((r) => r.id === id));
  check('the eight Palladium races still carry their restrictions',
    lost.length === 0, 'missing: ' + lost.join(', '));

  // THE HAZARD. A name with no class silently ALLOWS what it meant to forbid,
  // and nothing else in the app would ever say so.
  const dangling = [];
  for (const r of restricted) {
    for (const n of (r.occ_restrictions.only || r.occ_restrictions.except || [])) {
      if (String(n).startsWith('group:')) continue;
      if (!byId[n] || byId[n].category !== 'occ') dangling.push(`${r.id} -> ${n}`);
    }
  }
  check('and every occupation they name is a real O.C.C.',
    dangling.length === 0, dangling.join(', '));

  // A closed list or an open one, never both, and never empty.
  const shape = restricted.filter((r) => {
    const o = Array.isArray(r.occ_restrictions.only);
    const e = Array.isArray(r.occ_restrictions.except);
    return (o && e) || (!o && !e)
      || (o && !r.occ_restrictions.only.length) || (e && !r.occ_restrictions.except.length);
  });
  check('each states only or except, never both and never empty',
    shape.length === 0, shape.map((r) => r.id).join(', '));

  // ── A RESTRICTION ON THE CHOICE GROUP INSTEAD OF ON THE CATEGORY ─────────
  //
  // BOOK-INGEST-AUDIT.md F84. `categoryAllows` reads only/except/only_prefix/
  // except_prefix off the CATEGORY ENTRY matching the skill's own category, and
  // returns true outright for a bare string entry. The same four keys written
  // one level out - beside `choose`, `categories` and `bonus`, where they read
  // as if they belong - are stored and never looked at.
  //
  // IT FAILS OPEN IN BOTH DIRECTIONS. An ignored `only` or `only_prefix` means
  // the whole category; an ignored `except`/`except_prefix` means nothing is
  // excluded. Both grant MORE than the book allows, so a player sees a longer
  // list and nothing anywhere complains. `class-check` reports such a class
  // `ready`: every NAME is real, and the names were never the problem.
  //
  // The Night Witch shipped this way and offered all 87 Technical skills where
  // printed 116 gives it a choice of four lores - measured by calling
  // categoryAllows over the live catalog, 87 against 4. It is the only hit this
  // sweep has ever had, out of 803 choice groups, and it is fixed in
  // zzzzzzz-fix-night-witch-lore-scope.sql. This pins the sweep so it cannot
  // come back while the parser still accepts the shape.
  const GROUP_LEVEL_KEYS = ['only', 'except', 'only_prefix', 'except_prefix'];
  const misScoped = [];
  const walkGroups = (id, where, entries) => {
    for (const e of entries || []) {
      if (!isChoiceGroup(e)) continue;
      const bad = GROUP_LEVEL_KEYS.filter((k) => e[k] !== undefined);
      if (bad.length) misScoped.push(`${id} ${where}: ${bad.join('/')}`);
    }
  };
  for (const c of classes) {
    const s = c.skills || {};
    walkGroups(c.id, 'occ_skills', s.occ_skills);
    walkGroups(c.id, 'related', s.occ_related_skills?.entries);
    walkGroups(c.id, 'secondary', s.occ_secondary_skills?.entries);
    for (const o of s.mos?.options || []) walkGroups(c.id, `mos:${o.id || o.name}`, o.skills);
  }
  check('no choice group restricts on the GROUP instead of on the category',
    misScoped.length === 0, misScoped.join(', '));

  // The rules themselves, through the resolver a player hits.
  const CASES = [
    ['dwarf', 'wizard', false], ['dwarf', 'knight', true], ['dwarf', 'psi-healer', true],
    ['kobold', 'knight', false], ['kobold', 'thief', true],
    ['troll', 'mind-mage', false], ['troll', 'witch', true],
    ['troglodyte', 'warrior-monk', true], ['troglodyte', 'wizard', false],
    ['gnome', 'wizard', true], ['gnome', 'knight', false],
    ['orc', 'priest-of-darkness', true], ['orc', 'priest-of-light', false],
    // The goblin may take the occasional psychic and the hob-goblin may not,
    // which is the pair that proves this is reading the data and not a habit.
    ['goblin', 'psi-healer', true], ['hob-goblin', 'psi-healer', false],
    ['human', 'wizard', true],
    // ---- Heroes Unlimited, printed 27 and printed 56 ----------------------
    //
    // The Educational Level table on printed 27 gives a Power Category its
    // schooling - except the ALIEN, which rolls there and is then sent to
    // a five-outcome table of its own on printed 56 that REPLACES it. So the
    // Alien takes one of its own five and none of the eleven, and the other
    // eight Power Categories restricted here take any of the eleven and none of
    // the Alien's. The Special Training classes are NOT among them: they carry
    // no `occ_restrictions`, on purpose, and no pair below covers one
    // (db/zzzzzz-hu-education-occ-restrictions.sql says why and asserts it).
    //
    // BOTH DIRECTIONS ARE PINNED because a restriction that fails OPEN is the
    // failure mode: `except` naming nothing removes nothing, and an `only`
    // silently dropped admits everything. Each pair below would pass with the
    // restriction deleted if only its own direction were checked.
    ['hu-aliens', 'hu-alien-edu-engineer', true],
    ['hu-aliens', 'hu-edu-doctorate', false],
    ['hu-aliens', 'hu-edu-high-school', false],
    ['hu-mutants', 'hu-edu-doctorate', true],
    ['hu-mutants', 'hu-alien-edu-engineer', false],
    ['hu-hardware', 'hu-edu-trade-school', true],
    ['hu-hardware', 'hu-alien-edu-combat-specialist', false],
    ['hu-physical-training', 'hu-alien-edu-general-studies', false],
  ];
  const wrongCase = CASES.filter(([race, occ, want]) =>
    occAllowedForRace(byId[race], byId[occ]).allowed !== want);
  check('every race and occupation pair resolves the way the book reads',
    wrongCase.length === 0, wrongCase.map(([r, o]) => `${r}+${o}`).join(', '));

  // -- and the server refuses one ------------------------------------------
  // The wizard disables the option; a disabled <option> is a hint, not a rule.
  const refused = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'Dwarf Wizard', class_id: 'dwarf', occ_class_id: 'wizard',
    attributes: attrs, abilities: [],
  });
  check('the server refuses a dwarf wizard', refused.status === 400, refused.body);
  check('and says why, in words a player can read',
    /dwarf/i.test(JSON.stringify(refused.body)) && /wizard/i.test(JSON.stringify(refused.body)),
    JSON.stringify(refused.body));

  const allowed = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'Dwarf Knight', class_id: 'dwarf', occ_class_id: 'knight',
    attributes: attrs, abilities: [],
  });
  check('and allows a dwarf knight', [200, 201].includes(allowed.status), allowed.body);

  // A race with no restriction must not be caught by the check at all.
  const human = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'Human Wizard', class_id: 'human', occ_class_id: 'wizard',
    attributes: attrs, abilities: [],
  });
  check('a race that restricts nothing is unaffected',
    [200, 201].includes(human.status), human.body);
}

// ---------- the mirror: which races may take an occupation ----------
// A Juicer's abilities add to an existing person, and the book is specific
// about which person: "Racial Requirement: 95% human" (RUE p.81). Rifts prints
// no Human R.C.C. - its contents list exactly one Racial Character Class, the
// Dragon Hatchling - because human is the default and the unstated. So the
// human case is the ABSENCE of a race, which is what the reserved `none` says.
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];
  const byId = Object.fromEntries(classes.map((c) => [c.id, c]));

  const restricted = classes.filter((c) => c.race_restrictions);
  // NAMED, not counted. This read `restricted.length === 7` until the Juicer
  // Uprising import took it to twelve in one go, and it would have had to be
  // bumped again with every batch while proving less each time - the same
  // lesson the FOUNDING list below already records. What matters is that the
  // seven the rule was written against still carry their bar.
  const RACE_BARRED = ['juicer', 'psi-stalker', 'wild-psi-stalker', 'coalition-grunt',
    'coalition-samas-pilot', 'coalition-technical-officer', 'dog-boy'];
  const lostBar = RACE_BARRED.filter((id) => !restricted.some((c) => c.id === id));
  check('every O.C.C. the race bar was written against still carries it',
    lostBar.length === 0, `no longer restricted: ${lostBar.join(', ')}`);
  const onOcc = restricted.every((c) => c.category === 'occ');
  check('and every one of them is an O.C.C.', onOcc);

  // Every entry must resolve, the same hazard the other direction carries.
  const dangling = [];
  for (const c of restricted) {
    for (const n of (c.race_restrictions.only || c.race_restrictions.except || [])) {
      if (n === RACE_NONE) continue;
      if (!byId[n] || byId[n].category !== 'rcc') dangling.push(`${c.id} -> ${n}`);
    }
  }
  check('and names only real races, or the reserved "none"',
    dangling.length === 0, dangling.join(', '));

  // The reserved word is the whole mechanism: without it "human only" has no
  // race to name, because Rifts prints none.
  const humanOnly = restricted.filter((c) => (c.race_restrictions.only || []).includes(RACE_NONE));
  // Every bar in the catalog admits the human case, and a new one that forgets
  // to is a real bug rather than a moving number - so this compares the two
  // populations instead of counting either.
  //
  // EXCEPT the O.C.C.s that are one race's OWN training, which the book offers
  // to nobody else. The Nightbane's four skill packages and the Nightbane
  // Sorcerer and Mystic (Nightbane RPG printed 88-90, 118-120) exist only as a
  // Nightbane's half of a pairing - survey D2, DECIDED in #1124, restricts them
  // both ways - and a human cannot be one, so admitting RACE_NONE would offer a
  // human character a Nightbane package. NAMED, so a new bar that forgets the
  // human case still fails here; an exemption has to be argued into this list.
  // pucara-mind-mage (Rifts World Book 9: South America 2 printed 55-56) is
  // the Pucara Red Giant's own psychic training: it grants the giant's stone
  // powers and nothing a human could hold, and the book offers it to no other
  // race. So are four more of that book's: the Arkhon Spectral Hunter and ESP
  // Specialist (printed 73-76, an Arkhon volunteer program and the Arkhons'
  // psychics), the Fallam Battlemaster (77-79, open to the Fallam only) and the
  // Ojahee 'Borg (109-111, a conversion built on an Ojahee body).
  // atlantean-nomad (Rifts World Book 2: Atlantis printed 17) is the True
  // Atlantean's own wandering life: the book gives it the race's abilities and
  // nobody else's, so it pairs only with the true-atlantean R.C.C.
  // Rifts Conversion Book One prints three occupations inside a race's own
  // entry: the Gosai Assassin (printed 100, and "ONLY the Gosai Assassin" may
  // take its Hand to Hand: Skudasa), the Quillback Scavenger (105) and the
  // Quorian Oneiromancer (107). Each is that race's R.C.C., offered to no one
  // else, so each pairs only with its rifts- race.
  // BOOK-INGEST-AUDIT F110 (2026-09-27) split four combined classes into a race
  // and its occupation: the Civilized and Wild Psi-Stalker (RUE printed 152,
  // 155, "mutant humans only") pair only with mutant-psi-stalker, and the Dog
  // Boy (printed 142) and the NTSET Psi-Hound (Coalition War Campaign printed
  // 187, "Race: Mutant Dog") only with mutant-dog. A human is none of them.
  // Rifts World Book 19: Australia prints one stat block for the Kwarla race
  // (printed 132-135) and two trained castes inside it, the Demon Hunter (134)
  // and the Mystic (135): each pairs only with the kwarla R.C.C.
  // Rifts World Book 20: Canada prints the Worldly Sasquatch O.C.C. (printed
  // 166) inside the True Sasquatch's entry, for a Sasquatch who has left the
  // wild: it pairs only with the true-sasquatch R.C.C.
  // Rifts World Book 30: D-Bees of North America prints the Roane Musician
  // O.C.C. (printed 172-173) inside the Roane Pipers' entry, written for the
  // Roane alone: it pairs only with the roane-piper R.C.C.
  // Rifts World Book 32: Lemuria prints the Sea Sentinel O.C.C. (printed 72)
  // as exclusive to Lemurians: it pairs only with the lemurian R.C.C.
  const RACE_OWN_TRAINING = ['nb-package-basic', 'nb-package-resistance', 'nb-package-nocturne',
    'nb-package-warlord', 'nb-nightbane-sorcerer', 'nb-nightbane-mystic',
    'pucara-mind-mage', 'arkhon-spectral-hunter', 'arkhon-esp-specialist',
    'fallam-battlemaster', 'ojahee-borg', 'atlantean-nomad',
    'rifts-gosai-assassin', 'rifts-quillback-scavenger', 'rifts-quorian-oneiromancer',
    'psi-stalker', 'wild-psi-stalker', 'dog-boy', 'ntset-psi-hound',
    'kwarla-demon-hunter', 'kwarla-mystic', 'worldly-sasquatch', 'roane-musician',
    'sea-sentinel',
    // Palladium Fantasy Book 9: The Baalgor Wastelands, each printed inside
    // its race's entry: printed 45, 53, 57, 143 and 144.
    'gosai-assassin', 'quillback-scavenger', 'quorian-oneiromancer',
    'crusader-of-light', 'soldier-of-darkness',
    // Rifts Dimension Book 3: Phase World Sourcebook printed 16-19: the
    // Cyberai is an oni warrior rebuilt, so it pairs only with the oni R.C.C.
    'phase-world-sourcebook-cyberai',
    // Rifts Dimension Book 4: Skraypers printed 45: the Lashreg Warrior is
    // printed under the Lashreg R.C.C. as the male Lashreg's training, so it
    // pairs only with the lashreg R.C.C.
    'lashreg-warrior',
    // Rifts Dimension Book 4: Skraypers printed 63: the Tandori Agent is
    // printed under the Tandori R.C.C. as most Tandori's training, so it
    // pairs only with the tandori R.C.C.
    'tandori-agent',
    // Rifts Dimension Book 14: The Thundercloud Galaxy printed 74: the
    // Shakdan Doctor/Interrogator is the training of a race "dedicated to
    // medicine and science", so it pairs only with the shakdan R.C.C.
    'shakdan-doctor-interrogator',
    // Rifts Sourcebook Three: Mindwerks printed 42-43: the Psi-Bloodhound is a
    // M.O.M. conversion done to psi-stalkers and mutant dog boys only, so it
    // pairs only with mutant-psi-stalker and mutant-dog. A human is neither.
    'psi-bloodhound',
    // Dead Reign Sourcebook 3: Endless Dead printed 24-26: the eight jobs on
    // the Wheelman's occupation table. Each is a Wheelman's prior job and is
    // offered to nobody else, so it pairs only with dead-reign-wheelman. (Taken
    // on the plan's recommendation, 2026-12-22; not taken: adding "none".)
    'dead-reign-wheelman-trucker', 'dead-reign-wheelman-highway-patrol-police-officer',
    'dead-reign-wheelman-construction-worker', 'dead-reign-wheelman-bus-driver',
    'dead-reign-wheelman-taxi-driver', 'dead-reign-wheelman-delivery-ambulance-driver',
    'dead-reign-wheelman-farmer', 'dead-reign-wheelman-racing-stunt-driver',
    // Endless Dead printed 29-30: the Zombie Researcher's nine professions,
    // each paired only with dead-reign-zombie-researcher for the same reason.
    'dead-reign-researcher-anthropologist', 'dead-reign-researcher-chemist',
    'dead-reign-researcher-crime-scene-investigator', 'dead-reign-researcher-medical-doctor',
    'dead-reign-researcher-military-research-scientist', 'dead-reign-researcher-paranormal-investigator',
    'dead-reign-researcher-physicist', 'dead-reign-researcher-research-scientist',
    'dead-reign-researcher-veterinarian',
    // Dead Reign printed 86-90: the occupations a Survivor held before the Wave,
    // each paired only with dead-reign-survivor and dead-reign-masked-lunatic.
    'dead-reign-commercial-illustrator', 'dead-reign-arts-crafts', 'dead-reign-amateur-competitor',
    'dead-reign-extreme-sports', 'dead-reign-fighting-competitor', 'dead-reign-sportsman',
    'dead-reign-automotive-mechanic', 'dead-reign-builder', 'dead-reign-communications-engineer',
    'dead-reign-computer-programmer', 'dead-reign-computer-technician',
    'dead-reign-construction-worker', 'dead-reign-con-artist',
    'dead-reign-hit-man', 'dead-reign-professional-thief', 'dead-reign-thug',
    'dead-reign-engineer', 'dead-reign-entertainer', 'dead-reign-factory-worker',
    'dead-reign-farmer', 'dead-reign-firefighter', 'dead-reign-housekeeper',
    'dead-reign-journalist', 'dead-reign-groundskeeper',
    'dead-reign-medical-doctor', 'dead-reign-paramedic', 'dead-reign-psychiatrist',
    'dead-reign-veterinarian', 'dead-reign-police-officer', 'dead-reign-police-detective',
    'dead-reign-police-undercover', 'dead-reign-police-swat', 'dead-reign-private-detective',
    'dead-reign-professional-driver', 'dead-reign-professional-driver-big-rigs',
    'dead-reign-professional-driver-specialized', 'dead-reign-scholar', 'dead-reign-store-clerk',
    'dead-reign-store-retailer', 'dead-reign-college-student', 'dead-reign-survivalist-militia',
    'dead-reign-wait-staff',
    // Nightbane Survival Guide printed 60-65: the education packages a
    // Nightbane may take in place of nb-package-basic, each paired only with
    // nb-nightbane as the core packages above are.
    'nb-package-street-schooled', 'nb-package-street-thug', 'nb-package-high-school',
    'nb-package-associates', 'nb-package-bachelors', 'nb-package-first-responder',
    'nb-package-light-laborer', 'nb-package-heavy-laborer', 'nb-package-mechanic',
    'nb-package-computer', 'nb-package-soldier', 'nb-package-driver'];
  const barsHumans = restricted.filter((c) => !RACE_OWN_TRAINING.includes(c.id));
  check(`and every restricted O.C.C. keeps the reserved "${RACE_NONE}" for the human case`,
    humanOnly.length === barsHumans.length && humanOnly.every((c) => barsHumans.includes(c)),
    `${humanOnly.length} of ${barsHumans.length}`);
  const ownTrainingShipped = restricted.filter((c) => RACE_OWN_TRAINING.includes(c.id));
  check('and the race-own-training O.C.C.s refuse a character with no race',
    ownTrainingShipped.length === RACE_OWN_TRAINING.length
      && ownTrainingShipped.every((c) => !raceAllowedForOcc(c, null).allowed),
    ownTrainingShipped.map((c) => c.id).join(', '));

  // The rule itself. A Juicer with no race is a human Juicer and is fine; a
  // Juicer paired with any of the three Rifts races is not.
  const juicer = byId.juicer;
  check('a Juicer with no race is the human case, and allowed',
    raceAllowedForOcc(juicer, null).allowed);
  // Named rather than counted, for the same reason as the restricted races
  // above: the Norse block added five more Rifts races and every one of them
  // must be refused too, so a count of three would have had to grow with each
  // import while proving less each time. What matters is that the three the
  // rule was written against are still present AND that the check below sees
  // every Rifts race there is.
  const rifts = classes.filter((c) => c.category === 'rcc' && c.system === 'rifts');
  const FOUNDING = ['dragon-hatchling', 'godling', 'demigod'];
  const goneMissing = FOUNDING.filter((id) => !rifts.some((r) => r.id === id));
  check('the Rifts races are still there to be refused',
    goneMissing.length === 0 && rifts.length >= FOUNDING.length,
    `${rifts.length} races, missing: ${goneMissing.join(', ')}`);
  const wronglyAllowed = rifts.filter((r) => raceAllowedForOcc(juicer, r).allowed);
  check('and every one of them is closed to a Juicer',
    wronglyAllowed.length === 0, wronglyAllowed.map((r) => r.id).join(', '));

  // Three occupations a later book opens to a race by name. Rifts Dimension
  // Book 5: The Anvil Galaxy p.36 names the Psi-Slayer and the Mind Bleeder for
  // the Faustian; Rifts World Book 30: D-Bees of North America names the
  // Psi-Slayer for the Noli (printed 145) and the Psi-Slinger for the Bayou
  // Ursine (printed 35). Each is otherwise closed, so the whole list of races it
  // admits is compared: a bar that went missing would let these in too, and
  // every other race with them.
  const NAMED_TAKERS = {
    'psi-slayer': ['faustian', 'noli-bushman'],
    'mind-bleeder': ['faustian'],
    // The Psi-Stalker is the occupation's own page, New West printed 100.
    'psi-slinger': ['bayou-ursine', 'mutant-psi-stalker'],
  };
  for (const [id, races] of Object.entries(NAMED_TAKERS)) {
    const takers = classes.filter((c) => c.category === 'rcc'
      && raceAllowedForOcc(byId[id], c).allowed).map((c) => c.id).sort();
    check(`the ${id} is open to ${races.join(' and ')} and no other race`,
      takers.join() === races.join() && raceAllowedForOcc(byId[id], null).allowed
        && races.every((r) => occAllowedForRace(byId[r], byId[id]).allowed),
      takers.slice(0, 10).join(', '));
    for (const race of races) {
      const made = await api('POST', '/characters', {
        campaign_id: campaignId, name: `${race} ${id}`, class_id: race,
        // The Psi-Slinger needs a P.P. of 17, and the shared character has 16.
        occ_class_id: id, attributes: { ...attrs, PP: 18 }, abilities: [],
      });
      check(`and the server creates a ${race} ${id}`, [200, 201].includes(made.status), made.body);
    }
  }

  // -- a race must not offer an occupation that refuses it -------------------
  //
  // Either side can refuse a pairing, so an id in a race's `only` that the
  // occupation's race_restrictions turns away is a pick nobody can make, and
  // both classes look right on their own. Nine shipped that way
  // (~934-race-and-occupation-lists-agree.sql). Read both pages: where the
  // race's book names the occupation, add the race to the occupation; otherwise
  // take the occupation off the race. A `group:` token is not read here: it
  // offers whatever the group holds that will have the race.
  //
  // An exception is a pair whose two books disagree, with both pages given.
  const BOOKS_CONFLICT = [
    // D-Bees of North America printed 100 gives the Greot "any New West Men at
    // Arms O.C.C.", and New West prints the Psi-Slinger in that list (contents,
    // and printed 82). New West printed 100 then says "Humans and Psi-Stalkers
    // only". The Greot's page does not name the Psi-Slinger, as the Bayou
    // Ursine's does, so neither side plainly wins. Left for Nate, 2027-01-01.
    'greot-hunter -> psi-slinger',
  ];
  let namedPairs = 0;
  const refusedPairs = [];
  for (const race of classes) {
    for (const n of race.occ_restrictions?.only || []) {
      if (String(n).startsWith('group:') || !byId[n]) continue;
      namedPairs++;
      if (!raceAllowedForOcc(byId[n], race).allowed) refusedPairs.push(`${race.id} -> ${n}`);
    }
  }
  const unargued = refusedPairs.filter((p) => !BOOKS_CONFLICT.includes(p));
  check('no race offers an occupation that refuses it', unargued.length === 0, unargued.join(', '));
  check('and the check read the pairs', namedPairs > 300, `${namedPairs} pairs`);
  const settled = BOOKS_CONFLICT.filter((p) => !refusedPairs.includes(p));
  check('and every exception to it is still refused', settled.length === 0,
    `no longer needed: ${settled.join(', ')}`);

  // An O.C.C. with no race_restrictions must be unaffected in both directions.
  check('an occupation that bars nothing takes any race',
    raceAllowedForOcc(byId['ley-line-walker'], byId['dragon-hatchling']).allowed);

  // -- and the server refuses the pairing -----------------------------------
  const refused = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'Dragon Juicer', class_id: 'dragon-hatchling',
    occ_class_id: 'juicer', attributes: attrs, abilities: [],
  });
  check('the server refuses a Dragon Hatchling Juicer', refused.status === 400, refused.body);
  check('and names the occupation and the race',
    /juicer/i.test(JSON.stringify(refused.body)) && /dragon/i.test(JSON.stringify(refused.body)),
    JSON.stringify(refused.body));

  // The same race with an occupation that does not bar it still works, so the
  // refusal is the rule and not the pairing.
  const ok = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'Dragon Walker', class_id: 'dragon-hatchling',
    occ_class_id: 'ley-line-walker', attributes: attrs, abilities: [],
  });
  check('while a Dragon Hatchling Ley Line Walker is allowed',
    [200, 201].includes(ok.status), ok.body);

  // -- every gear id a class cites must resolve -----------------------------
  //
  // A class grants equipment by slug. A slug with no row and no redirect is a
  // character starting play holding something that does not exist, and nothing
  // else in the app notices - the wizard renders the name it was given.
  //
  // Three ids were retired from the README's outstanding list by correcting
  // the classes that cited them rather than by leaving a redirect behind, so
  // the thing worth asserting is not a list of names in prose but that the
  // citations still land.
  // /items returns redirects as an OBJECT keyed by the lowercased retired slug,
  // not an array, so both sides are compared lowercased.
  const gearSlugs = new Set((items.body.items || []).map((i) => String(i.slug).toLowerCase()));
  for (const k of Object.keys(items.body.redirects || {})) gearSlugs.add(k.toLowerCase());
  const cited = new Map();
  for (const c of classes) {
    for (const m of JSON.stringify(c).matchAll(/"item_id":"([^"]+)"/g)) {
      if (!cited.has(m[1])) cited.set(m[1], c.id);
    }
  }
  const unresolved = [...cited].filter(([slug]) => !gearSlugs.has(slug.toLowerCase()));
  check('every gear id a class cites resolves to a row or a redirect',
    unresolved.length === 0, unresolved.map(([s2, c]) => `${s2} (${c})`).join(', '));
  check('and the check actually looked at some', cited.size > 50, `${cited.size} cited ids`);
}
}
