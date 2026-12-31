// What the published classes state, read off a database built from nothing:
// their pools, spell lists, skill restrictions, MOS packages, totems, languages
// and levelling charts.
//
// Part of regression.mjs step [7/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { combineClasses } from '../../js/parser.js';
import { composeClass } from '../../js/compose.js';
import { parseMosLine } from '../../../../scripts/book-rows-lib.mjs';
import { grantsLiteracyPlaceholder } from '../../../../scripts/class-check-lib.mjs';

export async function publishedClassChecks({ check, api, wrangler, cleanErr, state, appDir }) {
{
  const readme = readFileSync(join(appDir, 'README.md'), 'utf8');

  const listed = await api('GET', '/classes');
  const classes = (listed.body.classes || []);
  check('the class list is readable for counting', classes.length > 0, listed.body);

  // An M.D.C. being tracks M.D.C. INSTEAD of hit points, so its silence is a
  // statement and the core-rules default deliberately skips it.
  let silent = 0;
  for (const c of classes) {
    if (c.mdc_base != null) continue;
    if (c.hit_points_base == null) silent++;
  }

  // A class that prints no S.D.C. formula rolls the core 3D6 or 1D6 by its own
  // `men_of_arms` line (since 2026-09-25; a map in compose.js before). Smoke
  // reads the line out of the data scripts' TEXT; this reads what a database
  // built from nothing actually serves, which is the only place a later script
  // that rewrites a whole markdown and drops the line would show.
  // A staged class (the Chiang-Ku Dragon's hatchling and adult) states its pool
  // per stage in `variants`, so it prints a formula even though the base row
  // does not: smoke's text reading counts it the same way.
  const stagesState = (c) => Object.values(c.variants || {})
    .some((v) => v && (v.sdc_base != null || v.mdc_base != null));
  const unclassified = classes.filter((c) => c.mdc_base == null && c.sdc_base == null
    && !stagesState(c) && typeof c.men_of_arms !== 'boolean');
  check('every published class that prints no S.D.C. formula says whether it is a man of arms',
    unclassified.length === 0, unclassified.map((c) => c.id).join(', '));

  // The README says ABOUT HALF, in words, since 2026-09-24. It used to state
  // both numbers ("one-hundred-and-seventy-one of three-hundred-and-forty-nine"),
  // parsed as words and pinned exactly, so every class import edited that line.
  // Two book sessions in parallel then conflicted on it, and the second to merge
  // was wrong until rebased. The claim that matters is the proportion: silence
  // is the COMMON path, not an edge case. So the sentence says that, and this
  // holds it to a band wide enough that one book cannot cross it by accident.
  check('the README still says about half of the published classes state no hit point formula',
    /About half of the published classes state no hit point/.test(readme), 'the sentence changed shape');
  const silentShare = silent / classes.length;
  check('and it is still about half (between 35% and 65%)',
    silentShare >= 0.35 && silentShare <= 0.65,
    `${silent} of ${classes.length} (${Math.round(silentShare * 100)}%) - reword the README sentence if the share has moved`);

  // Every named spell list must still resolve, or the README's "all 34 resolve
  // now" becomes the next stale claim.
  //
  // WIDENED FOR RETRO-AUDIT R20, in the PR that renamed eight spells. This loop
  // used to walk TWO class ids - shifter and ley-line-rifter - so the eleven
  // classes carrying 134 elemental spell citations sat outside it entirely, and
  // renaming a Warlock spell could break every Warlock in the catalog without
  // turning this red. It now walks every published class.
  //
  // The per-class fetch went with it. `GET /classes` already returns fully
  // parsed classes - `names=1` is the roster variant - so the extra request per
  // id was re-fetching what was already in hand.
  //
  // THE LIST KEYS ARE NOT GUESSED. `parser.js` deliberately does not enumerate
  // the magic block's keys, so they were measured off the corpus instead: three
  // keys hold names a class DRAWS FROM - spell_lists.<level> (4,850 names),
  // spells_from (182) and spells_per_level_from (71). `magic.spells` also holds
  // names but is a different question - what a class is GIVEN, not what it may
  // draw from - and folding it in here would quietly change what this check
  // asserts.
  const catalogs = await api('GET', '/catalogs');
  const norm = (x) => String(x).toLowerCase().replace(/&/g, 'and')
    .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const exact = (x) => String(x).toLowerCase();
  const haveSpell = new Set((catalogs.body.spells || []).map((r) => norm(r.name)));
  const haveSpellExact = new Set((catalogs.body.spells || []).map((r) => exact(r.name)));

  let unresolved = [], inexact = [], spellNamesSeen = 0, classesWithLists = 0;
  for (const cls of classes) {
    if (!cls || !cls.magic) continue;
    const lists = { ...(cls.magic.spell_lists || {}) };
    if (cls.magic.spells_per_level_from) lists.spells_per_level_from = cls.magic.spells_per_level_from;
    if (cls.magic.spells_from) lists.spells_from = cls.magic.spells_from;
    if (!Object.keys(lists).length) continue;
    classesWithLists++;
    for (const [listName, list] of Object.entries(lists)) {
      for (const n of (Array.isArray(list) ? list : [])) {
        if (typeof n !== 'string') continue;
        spellNamesSeen++;
        if (!haveSpell.has(norm(n))) unresolved.push(cls.id + '/' + listName + ': ' + n);
        else if (!haveSpellExact.has(exact(n))) inexact.push(cls.id + '/' + listName + ': ' + n);
      }
    }
  }
  check('every named spell list resolves against the catalog',
    unresolved.length === 0, unresolved.slice(0, 6).join('; '));

  // AND ON THE NAME THE APP ACTUALLY COMPARES. norm() folds & to "and" and
  // strips punctuation, which is LOOSER than every path that resolves a spell
  // citation for real: catalogs.js sends plain names, app.js filters a class's
  // named list by exact lowercased name, and loadPowerCatalog matches NOCASE.
  // None of them sees catalog_redirects. So a citation differing from the
  // catalog only in punctuation would pass the check above and still 422 a
  // level-up confirm in both directions. That gap is what R20's premise audit
  // found.
  //
  // BOTH CHECKS WERE PROVED BY MAKING THEM FAIL, one case each, and the first
  // case chosen was wrong in a way worth recording: reverting one citation to
  // "Fire: Heat Object/Boil Water" turned the NORMALISED check red, not this
  // one, because norm() maps & to the WORD "and" rather than deleting it - so
  // "object and boil" and "object boil" do not collide after all. What only
  // this check sees is punctuation norm() strips outright: dropping the colon
  // from "Water: Swim as a Fish: Superior" left the check above green and this
  // one red, across all seven of that class's cumulative level lists.
  check('and resolves on the EXACT name the app compares, not a normalised one',
    inexact.length === 0, inexact.slice(0, 6).join('; '));

  // A check that examined nothing would pass both of the above. These floors are
  // MEASURED: 18 published classes carry a draw-from list and the three keys
  // hold 5,103 names between them. The first version of this line said 25
  // classes, reasoning from the 40 that carry a magic block - and went red on
  // its own first run, which is the whole argument for asserting a floor rather
  // than trusting that the loop found something. Set under the real figures so
  // adding a caster does not turn it red.
  check('and it examined enough of the corpus to mean anything',
    classesWithLists >= 15 && spellNamesSeen >= 4500,
    classesWithLists + ' classes with lists, ' + spellNamesSeen + ' names seen');

  // -- every only/except name must match a real skill row --------------------
  //
  // js/parser.js matches a restriction against the skill name as a raw
  // normalised string, and it runs in the BROWSER, where catalog_redirects is
  // not available - catalogs.js never sends it. So a restriction naming a row
  // that does not exist fails silently, in whichever direction is worse:
  //
  //   except: ["X"]  ->  excludes nothing, the class grants MORE than the book
  //   only:   ["X"]  ->  narrows to nothing, the class grants nothing
  //
  // The Shifter shipped that way: it excluded "Military: Jet Fighters" while
  // the catalog row was "Jet Fighters", so the exclusion excluded nothing and
  // the Shifter could take a skill the book denies it. Nothing reported it.
  const skillNames = new Set((catalogs.body.skills || []).map((r) => norm(r.name)));
  const dead = [];
  for (const c of classes) {
    const groups = [
      ...(c.skills?.occ_skills || []),
      c.skills?.occ_related_skills,
      c.skills?.secondary_skills,
    ].filter(Boolean);
    // Restrictions ride on the CATEGORY entries as well as the group: a
    // category is either a plain string or an object carrying only/except.
    const entries = [];
    for (const g of groups) {
      entries.push(g);
      for (const cat of (Array.isArray(g.categories) ? g.categories : [])) {
        if (cat && typeof cat === 'object') entries.push(cat);
      }
    }
    for (const e of entries) {
      for (const key of ['only', 'except']) {
        for (const n of (Array.isArray(e[key]) ? e[key] : [])) {
          if (!skillNames.has(norm(n))) dead.push(`${c.id} ${key}: "${n}"`);
        }
      }
    }
  }

  // Two are deliberate and documented: the Priest of Light names W.P. Siege and
  // W.P. Large Axes ahead of those rows existing, and says so in its own note.
  // They activate by themselves when the rows arrive. The audit floor is two,
  // not zero - so this pins the NAMES, not just the count, and a third dead
  // restriction fails the run.
  //
  // It was three. W.P. Lance was the third, and add-knight-class.sql created
  // that row - so the placeholder did exactly what the note said it would and
  // stopped being dead. The floor comes down with it: leaving it at three would
  // mean the suite went red for a placeholder resolving, which is the outcome
  // the design was aiming at.
  const ALLOWED = new Set(['W.P. Siege', 'W.P. Large Axes']);
  const unexpected = dead.filter((d) => ![...ALLOWED].some((a) => d.includes(`"${a}"`)));
  check('every skill restriction names a skill that exists',
    unexpected.length === 0, unexpected.slice(0, 8).join('; '));
  check('and the two documented placeholders are still the only exceptions',
    dead.length === unexpected.length + 2,
    `${dead.length} dead, ${unexpected.length} unexpected`);

  // -- who has an MOS, and how many packages ---------------------------------
  //
  // A count in a comment goes stale silently, and both written records of this
  // one were wrong at once: parser.js said the Technical Officer offered five
  // where it offers seven, and the README said the Robot Pilot offered two
  // where it had NONE - it carried its packages as GM prose plus a note saying
  // the schema could not hold them, which it could.
  //
  // This lives here rather than in smoke.mjs because the answer is a property
  // of the COMPOSED class, and the Merc Soldier's and Robot Pilot's arrive by
  // correction rather than at import: no single file has the answer.
  //
  // THE PINS LIVE IN THE SURVEYS since 2026-09-25: one `**MOS:**` line in
  // each book that prints an MOS class, `<class-id> <packages>[ choose <n>]`
  // (scripts/book-rows-lib.mjs parseMosLine), with the page reasoning beside
  // it. They were two literals here, which every book with an MOS class
  // edited, so two book sessions in parallel conflicted on them.
  //
  // `packages` is how many MOS options the class offers; `choose` is how many
  // it GRANTS, the half that did nothing before BOOK-INGEST-AUDIT F82. Pinned
  // separately: a class offering the right list and granting the wrong number
  // is the exact failure F82 describes, and it is invisible in a composed class.
  const MOS_PACKAGES = {};
  const MOS_CHOOSE = {};
  {
    const surveyDir = join(appDir, 'docs', 'surveys');
    const unparsed = [];
    for (const f of readdirSync(surveyDir).filter((x) => x.endsWith('.md') && x !== 'README.md')) {
      const pins = parseMosLine(readFileSync(join(surveyDir, f), 'utf8'));
      if (pins === null) { unparsed.push(f); continue; }
      for (const [id, pin] of Object.entries(pins)) {
        MOS_PACKAGES[id] = pin.packages;
        if (pin.choose !== null) MOS_CHOOSE[id] = pin.choose;
      }
    }
    check('every survey MOS line parses', unparsed.length === 0,
      unparsed.join(', ') + ' - expected <class-id> <packages>[ choose <n>], comma-separated');
    check('and the surveys pin some MOS classes', Object.keys(MOS_PACKAGES).length > 0);
    // The loop below makes one check per class in MOS_CHOOSE, so an empty map
    // would make none and stay green. The line above reads the other map. A
    // floor and not a pin: 47 classes on 2026-12-29.
    const chosen = Object.keys(MOS_CHOOSE).length;
    check('and at least 30 of them say how many programs they grant', chosen >= 30, `found ${chosen}`);
  }
  for (const [id, want] of Object.entries(MOS_CHOOSE)) {
    const cls = classes.find((c) => c.id === id);
    check(`${id} grants ${want} skill program${want === 1 ? '' : 's'}`,
      cls?.skills?.mos?.choose === want, `found ${cls?.skills?.mos?.choose}`);
  }
  // And it actually COMPOSES that way, which is the thing `choose` could not do
  // before F82 and the reason the counts above are not enough on their own: a
  // class may declare four and grant one, which is exactly what every class
  // with an MOS did until 2026-09-14.
  {
    const doc = classes.find((c) => c.id === 'hu-edu-doctorate');
    const mut = classes.find((c) => c.id === 'hu-mutants');
    if (doc && mut) {
      const nameCount = (c) => (c.skills.occ_skills || []).filter((e) => e.name).length;
      const bare = composeClass({ rcc: mut, occ: doc, character: {} });
      const four = composeClass({ rcc: mut, occ: doc,
        character: { mos: ['communications', 'computer', 'medical', 'science'] } });
      // 8 Communications + 2 Computer + 4 Medical (Medical Doctor included at
      // this level) + 1 Science = 15 on top of the three automatic skills.
      check('a Doctorate composes all FOUR chosen programs, not one',
        nameCount(four) - nameCount(bare) === 15,
        `added ${nameCount(four) - nameCount(bare)} named skills`);
      check('and Medical Doctor is among them - only Masters and Doctorate get it',
        (four.skills.occ_skills || []).some((e) => e.name === 'Medical Doctor'));
      // The percentage is THIS BOOK's, not the catalog's. Computer Operation is
      // 60% in Heroes Unlimited and 40% in the catalog; +35% educational bonus
      // makes 95. A 75 here would mean the catalog's number leaked in.
      const co = (four.skills.occ_skills || []).find((e) => e.name === 'Computer Operation');
      check("and carries the book's own percentage, not the catalog's",
        co?.base === 95, `Computer Operation base ${co?.base}`);
      // The stored form and the pre-F82 form both still read.
      const asText = composeClass({ rcc: mut, occ: doc,
        character: { mos: '["communications","computer","medical","science"]' } });
      check('the JSON-text form characters.mos stores composes identically',
        nameCount(asText) === nameCount(four));
      const one = composeClass({ rcc: mut, occ: doc, character: { mos: 'computer' } });
      check('and a bare pre-F82 string still grants its one package',
        nameCount(one) - nameCount(bare) === 2);
    }
  }
  for (const [id, want] of Object.entries(MOS_PACKAGES)) {
    const cls = classes.find((c) => c.id === id);
    check(`${id} still exists`, !!cls);
    const opts = cls?.skills?.mos?.options;
    check(`and offers ${want} MOS packages`, Array.isArray(opts) && opts.length === want,
      `found ${opts ? opts.length : 'no mos block'}`);
    // Every package has to grant something, or choosing it is a no-op the
    // player cannot tell apart from choosing nothing.
    check('and every one of them grants at least one skill',
      (opts || []).every((o) => Array.isArray(o.skills) && o.skills.length > 0),
      (opts || []).filter((o) => !o.skills?.length).map((o) => o.id).join(', '));
  }
  // Nothing else may claim an MOS the list does not know about.
  const withMos = classes.filter((c) => c.skills?.mos).map((c) => c.id).sort();
  check('and no other class has one',
    withMos.join() === Object.keys(MOS_PACKAGES).sort().join(),
    'classes with an MOS: ' + withMos.join(', ') + ' - a class with an MOS block needs its pin on the **MOS:** line of its book survey');

  // -- totems (BOOK-INGEST-AUDIT F56) ----------------------------------------
  //
  // The nine Spirit West O.C.C.s that pick a totem carry the key - the Totem
  // Warrior alone with powers - and nothing else claims one. The Elemental
  // Shaman picks an ELEMENT (printed 65) and must not be among them.
  const TOTEM_CLASSES = ['animal-shaman', 'fetish-shaman', 'healing-shaman', 'mask-shaman',
    'mystic-warrior', 'paradox-shaman', 'plant-shaman', 'totem-warrior', 'tribal-warrior'];
  const withTotem = classes.filter((c) => c.totem).map((c) => c.id).sort();
  check('exactly the nine Spirit West classes pick a totem',
    withTotem.join() === TOTEM_CLASSES.join(), 'classes with a totem: ' + withTotem.join(', '));
  check('and only the Totem Warrior sees its powers',
    classes.filter((c) => c.totem?.powers === true).map((c) => c.id).join() === 'totem-warrior');

  // -- mega-damage conversion (BOOK-INGEST-AUDIT F62) -------------------------
  //
  // The Totem Warrior's supernatural P.E. turns its S.D.C. and hit points into
  // one M.D.C. total, permanently. The Psycho-Stalker's conversion is temporary
  // and the Spirit Warrior's rides on two of its realms (F64), so neither may
  // carry the class-wide flag.
  // The Spirit Host (Rifts China 2, printed 70) is the second: its hit points
  // and S.D.C. become M.D.C. in its half-animal form, which the book calls its
  // natural and most comfortable one, and its totems add M.D.C. on top. It
  // reverts only when it chooses mortal form, so it is the Totem Warrior's case
  // and not the Psycho-Stalker's.
  // The Blood Warrior (Megaverse in Flames, printed 88-91) is the third: his
  // demonic link makes him a minor supernatural being whose hit points and
  // S.D.C. become M.D.C., with no form or duration that reverts it. Losing his
  // master halves that M.D.C.; it does not undo the conversion.
  // The five flesh-and-blood Tarlok classes of Skraypers (Tarlok Warrior,
  // Tarbull, Shertar, Dreadlor, Dreadmaster) are the rest: the book makes the
  // Tarlok a Mega-Damage creature in a Mega-Damage setting like Rifts, its hit
  // points and S.D.C. combining into one M.D.C. total, with no form or
  // duration that reverts it. The Teklok Cyborg is left out: its body is
  // bionic, and its M.D.C. is armor's, not a conversion.
  // Five Charizolon races of the same book (Glinerach, Nazeer, Cyden, Lashreg,
  // Nikari) are the same case as the Tarlok: in a Mega-Damage setting their hit
  // points and S.D.C. combine into one M.D.C. total, and nothing reverts it.
  // The Klied, Seleniak and Shrilt are printed as not Mega-Damage creatures,
  // and the Lashreg Warrior is an occupation, so none carries the flag.
  // Two Seeron races of the same book (Blhaze, Rithe) are the same case again:
  // in Rifts their skin or S.D.C. and hit points are M.D.C., and nothing
  // reverts it. The Tandori is printed as not a Mega-Damage creature, the
  // Tandori Agent is an occupation, and the Seeronian Human, Seerman, Talus
  // and Bio-Freak drafts print no whole-body conversion, so none carries it.
  const converting = classes.filter((c) => c.mdc_from_hp_sdc === true).map((c) => c.id).sort();
  check('only the Totem Warrior, the Spirit Host, the Blood Warrior, the five Tarlok classes, five Charizolon races and two Seeron races turn S.D.C. and hit points into M.D.C.',
    converting.join() === 'blhaze,blood-warrior,cyden,dreadlor,dreadmaster,glinerach,lashreg,nazeer,nikari,rithe,shertar,spirit-host,tarbull,tarlok-warrior,totem-warrior',
    'classes with the flag: ' + converting.join(', '));
  // F64: the Spirit Warrior's rides on its Earth and Plant realms instead, and
  // arrives only when one is chosen. Asked of the real composer.
  {
    const { composeClass: compose } = await import(pathToFileURL(join(appDir, 'js', 'compose.js')).href);
    const { convertsToMdc } = await import(pathToFileURL(join(appDir, 'js', 'leveling.js')).href);
    const sw = classes.find((x) => x.id === 'spirit-warrior');
    const converts = (...realms) => !!sw
      && convertsToMdc(compose({ rcc: sw, character: { abilities: realms.map((r) => `Powers of the ${r} Realm`) } }));
    check('a Spirit Warrior with the Earth or Plant realm converts S.D.C. and hit points into M.D.C.',
      converts('Earth', 'Air', 'Fire') && converts('Plant', 'Water', 'Animal') && converts('Earth', 'Plant', 'Air'));
    check('and one with neither does not',
      !!sw && !converts('Air', 'Fire', 'Water') && !convertsToMdc(compose({ rcc: sw })));
  }

  // -- and changing that choice has to re-roll the pools (F67) ----------------
  //
  // Whether the wizard clears them is pinned in smoke; what this checks is the
  // DATA half - that the shared predicate and the live classes agree about
  // which abilities move a pool. The Spirit Warrior's realms are F64's case,
  // and the Gypsy Gifted's Gifts each state their own I.S.P. formula.
  {
    const { abilityTouchesPool } = await import(pathToFileURL(join(appDir, 'js', 'parser.js')).href);
    const defs = (id) => (classes.find((x) => x.id === id)?.special_abilities || []).filter((d) => d?.name);
    const named = (id, name) => defs(id).find((d) => d.name === name);
    const earth = named('spirit-warrior', 'Powers of the Earth Realm');
    const air = named('spirit-warrior', 'Powers of the Air Realm');
    check('a realm that converts hit points and S.D.C. moves a pool',
      !!earth && abilityTouchesPool(earth) === true);
    check('and a realm that grants no pool does not', !!air && abilityTouchesPool(air) === false);
    const gifts = defs('gypsy-gifted').filter((d) => d.psionics?.isp_base != null);
    check("the Gypsy Gifted's Gifts each state an I.S.P. formula, so swapping one re-rolls it",
      gifts.length > 0 && gifts.every((d) => abilityTouchesPool(d) === true),
      gifts.length + ' gift(s) with an isp_base');
  }

  // -- per-level spell lists (BOOK-INGEST-AUDIT F59) ---------------------------
  //
  // New West printed 135 binds both Lyn-Srial picks to a category set, from
  // level one: the Sky-Knight one spell a level from any category but Clouds
  // of Creation, the Cloudweaver two from any but Clouds of War. The list sat in
  // `spells_from` with no starting count, so it bounded nothing. Asked of the
  // real leveling module, so a shape it cannot read fails here.
  const { startingGroups, spellGrantsFor, spellNamesForGrant } = await import(
    pathToFileURL(join(appDir, 'js', 'leveling.js')).href);
  for (const [id, per, excluded] of [['lyn-srial-sky-knight', 1, 'Clouds of Creation:'],
                                     ['lyn-srial-cloudweaver', 2, 'Clouds of War:']]) {
    const c = classes.find((x) => x.id === id);
    const start = c ? startingGroups(c, 'spell') : [];
    const listed = c ? spellNamesForGrant(c, 2, 0) || [] : [];
    check(`${id} picks ${per} at level one from a list without ${excluded}`,
      start.length === 1 && start[0].count === per && start[0].from?.length > 0
      && !start[0].from.some((n) => n.startsWith(excluded)), JSON.stringify(start.map((g) => g.count)));
    check(`and ${per} a level at 2-15 from the same list`,
      c && spellGrantsFor(c, 1, 15).grants.length === 14
      && spellGrantsFor(c, 1, 15).grants.every((g) => g.count === per)
      && listed.length === start[0]?.from?.length && !listed.some((n) => n.startsWith(excluded)));
  }
  // `true` is read by nothing; the key is an ARRAY paired with `from_list: true`.
  check('no class carries spells_per_level_from: true',
    !classes.some((c) => c.magic?.spells_per_level_from === true),
    classes.filter((c) => c.magic?.spells_per_level_from === true).map((c) => c.id).join(', '));

  // -- a list-bound pick keeps its level cap where the book states one (F61) --
  //
  // Three Spirit West shamans pick later spells from their Shamanistic list,
  // no higher than their own level. Asked of the real cap function, so the
  // data and the rule are checked together.
  const { spellLevelsForGrant } = await import(pathToFileURL(join(appDir, 'js', 'leveling.js')).href);
  const upTo = (lv) => JSON.stringify(Array.from({ length: lv }, (_, i) => i + 1));
  // The Elemental Shaman is four classes since F63, each carrying the cap.
  for (const [id, from, to] of [['plant-shaman', 3, 15], ['animal-shaman', 3, 15],
    ['elemental-shaman-air', 2, 15], ['elemental-shaman-earth', 2, 15],
    ['elemental-shaman-fire', 2, 15], ['elemental-shaman-water', 2, 15]]) {
    const c = classes.find((x) => x.id === id);
    const capped = [];
    for (let lv = from; lv <= to; lv++) if (c && JSON.stringify(spellLevelsForGrant(c, lv, 0)) === upTo(lv)) capped.push(lv);
    check(`${id} caps its list picks at the character's level, levels ${from}-${to}`,
      capped.length === to - from + 1, `capped at: ${capped.join(', ')}`);
  }
  // "Every remaining Shamanistic spell" spans spell levels 1-11 and 1-12; a cap
  // there would make the grant impossible to fill.
  for (const id of ['plant-shaman', 'animal-shaman']) {
    const c = classes.find((x) => x.id === id);
    check(`and ${id}'s level-2 remaining-spells grant stays uncapped`, !!c && spellLevelsForGrant(c, 2, 0) === null);
  }

  // -- the Elemental Shaman is one class per element (F63) --------------------
  //
  // An element CHOICE could neither narrow the three starting spells nor grant
  // the element's 98% skill, so the one class offered all 37 elemental spells
  // and kept the skill in ability text. Split per element as the Warlocks were
  // (RETRO-AUDIT R3); the one-class row is retired, not deleted.
  check('the one-class elemental shaman is no longer offered', !classes.some((c) => c.id === 'elemental-shaman'));
  for (const [el, spells, skill] of [['air', 7, 'Astronomy'], ['earth', 11, 'Holistic Medicine'],
                                     ['fire', 9, null], ['water', 10, 'Swimming']]) {
    const c = classes.find((x) => x.id === `elemental-shaman-${el}`);
    const E = el[0].toUpperCase() + el.slice(1);
    const three = (c ? startingGroups(c, 'spell') : []).find((g) => g.count === 3);
    check(`elemental-shaman-${el} picks three from its ${spells} level-one ${E} spells and no other element's`,
      !!three && three.from.length === spells && three.from.every((n) => n.startsWith(`${E}: `)),
      three ? `${three.from.length} offered` : 'no three-pick group');
    const at98 = (c?.skills?.occ_skills || [])
      .filter((s) => s.name && s.base === 98 && !s.name.startsWith('Language')).map((s) => s.name);
    check(`and ${skill ? `knows ${skill} at 98% as a skill` : 'has no 98% element skill, as printed'}`,
      !!c && JSON.stringify(at98) === JSON.stringify(skill ? [skill] : []), at98.join(', '));
    const abilities = c?.special_abilities || [];
    check('and offers no choice of element',
      abilities.length > 0 && !abilities.some((a) => a.choose)
      && abilities.filter((a) => / Shaman$/.test(a.name || '')).map((a) => a.name).join() === `${E} Shaman`);
  }

  // -- a variant or an occupation moves the pools (F68) -----------------------
  //
  // Whether the wizard clears them is pinned in smoke; this is the half that
  // says the staleness MATTERS. Composed from the live classes: the Mining
  // 'Borg's two chassis differ by 70 M.D.C., and the Chiang-Ku's two stages by
  // their whole hit point formula, so a pool rolled under one is wrong under
  // the other.
  {
    const { composeClass: composeFor } = await import(pathToFileURL(join(appDir, 'js', 'compose.js')).href);
    const sig = (c) => JSON.stringify([c?.hit_points_base ?? null, c?.sdc_base ?? null,
      c?.mdc_base ?? null, c?.ppe_base ?? null, c?.bonuses?.pools ?? null]);
    const borg = classes.find((x) => x.id === 'mining-borg');
    const race = classes.find((x) => x.id === 'space-wolfen');
    const occSigs = (borg?.variants || []).map((v) =>
      sig(composeFor({ rcc: race, occ: borg, character: { occ_class_variant: v.id } })));
    check("the Mining 'Borg's two chassis compose to different pools",
      occSigs.length === 2 && occSigs[0] !== occSigs[1], occSigs.join(' | '));
    const dragon = classes.find((x) => x.id === 'chiang-ku-dragon');
    const raceSigs = (dragon?.variants || []).map((v) =>
      sig(composeFor({ rcc: dragon, character: { class_variant: v.id } })));
    check("and the Chiang-Ku's two stages likewise",
      raceSigs.length === 2 && raceSigs[0] !== raceSigs[1], raceSigs.join(' | '));
  }

  // -- which attributes a variant actually moves (F70) -------------------------
  //
  // F70 asked for "clear the attribute rolls" when a variant restates
  // attribute_dice. These are the two measurements that made it narrower:
  // attribute_dice is in VARIANT_MERGED, so a variant may move a SUBSET; and a
  // variant may restate the block with the parent's own values, moving nothing
  // at all. Clearing on presence would throw away rolls in both cases.
  {
    const { composeClass: composeFor } = await import(pathToFileURL(join(appDir, 'js', 'compose.js')).href);
    const ATTR_KEYS = ['IQ', 'ME', 'MA', 'PS', 'PP', 'PE', 'PB', 'Spd'];
    const dice = (c) => c?.attribute_dice || {};
    const movedBetween = (a, b) => ATTR_KEYS.filter((k) =>
      JSON.stringify(dice(a)[k] ?? null) !== JSON.stringify(dice(b)[k] ?? null));

    const daitya = classes.find((x) => x.id === 'daitya');
    const asVariant = (cls, id) => composeFor({ rcc: cls, character: { class_variant: id } });
    const dParent = composeFor({ rcc: daitya, character: {} });
    const dAverage = asVariant(daitya, 'average');
    const dRoyal = asVariant(daitya, 'royal');
    check('the daitya royal moves five of the eight attribute dice and leaves MA, PP and PE',
      movedBetween(dParent, dRoyal).join(',') === 'IQ,ME,PS,PB,Spd',
      movedBetween(dParent, dRoyal).join(',') || '(none)');
    check('and its average restates the block with the parent\'s own values, moving none',
      (daitya?.variants || []).some((v) => v.id === 'average' && v.attribute_dice)
      && movedBetween(dParent, dAverage).length === 0,
      movedBetween(dParent, dAverage).join(',') || '(none)');

    const dragon = classes.find((x) => x.id === 'chiang-ku-dragon');
    const hatch = asVariant(dragon, 'hatchling');
    const adult = asVariant(dragon, 'adult');
    check("and the Chiang-Ku's two stages move all eight, the class stating none itself",
      movedBetween(hatch, adult).length === 8 && Object.keys(dice(dragon)).length === 0,
      movedBetween(hatch, adult).join(','));
  }

  // -- a psionic level-up grant keeps its named list (F65) --------------------
  //
  // The Healing Shaman takes its remaining ten Healing powers at level 2 and
  // one super power from a named eight at levels 3, 6, 9 and 12; the Fetish
  // Shaman gains Psi-Sword at 3 and Psi-Shield at 6 by name. Its gates hold no
  // Super category, so the list has to REPLACE the gate or none could be taken.
  // Asked of the real grant builder, so the data and the carry are checked
  // together.
  {
    const { powerGrantsFor } = await import(pathToFileURL(join(appDir, '..', '..', 'functions',
      'api', 'character-creator', '_lib', 'power-picks.js')).href);
    const psiListed = (id) => {
      const c = classes.find((x) => x.id === id);
      return c ? powerGrantsFor(c, 1, 15).filter((g) => g.kind === 'psionic' && Array.isArray(g.from) && g.from.length) : [];
    };
    const hs = psiListed('healing-shaman');
    check('the Healing Shaman\'s five listed psionic grants carry their lists, with no category gate',
      hs.length === 5 && hs.every((g) => g.categories === null)
      && JSON.stringify(hs.map((g) => [g.level, g.from.length])) === '[[2,10],[3,8],[6,8],[9,8],[12,8]]',
      JSON.stringify(hs.map((g) => [g.level, g.from.length, g.categories])));
    const fsh = psiListed('fetish-shaman');
    check('and the Fetish Shaman\'s two name Psi-Sword and Psi-Shield',
      JSON.stringify(fsh.map((g) => [g.level, g.from])) === '[[3,["Psi-Sword"]],[6,["Psi-Shield"]]]'
      && fsh.every((g) => g.categories === null),
      JSON.stringify(fsh.map((g) => [g.level, g.from, g.categories])));
  }

  // -- languages of choice come from languages ------------------------------
  //
  // Seven classes said "two languages of choice" and offered the whole
  // Technical category - about sixty skills - because the repeatable
  // Language: Other row only behaved repeatably on the related/secondary
  // picker. They now offer that row and nothing else.
  // Stated as an INVARIANT over every class rather than a list of ids, because
  // the list was the thing that was wrong: the defect was reported as seven
  // classes and was thirty-two. Seven offered the whole Technical category,
  // which is merely too wide. Twenty-five offered Communications, which does
  // not contain `Language: Other` at all - it is filed under Technical - so
  // those classes could not grant a single ordinary language.
  const ABOUT_LANGUAGES = /^Language: Other,|languages? of choice|additional [Ll]anguages/;
  // A LITERACY pick reads the same way in prose - "literate in two languages of
  // choice" - and is a different thing: Literacy, Literacy: Other and the rest
  // are real catalog rows, so those groups are enumerated correctly already.
  const isLiteracy = (e) => /^Literate/i.test(e.note || '')
    || (Array.isArray(e.from) && e.from.every((n) => /^Literacy/.test(n)));
  const languageGroups = [];
  for (const c of classes) {
    for (const e of (c.skills?.occ_skills || [])) {
      if (!e || e.name || !ABOUT_LANGUAGES.test(e.note || '') || isLiteracy(e)) continue;
      languageGroups.push({ id: c.id, e });
    }
  }
  check('the language picks are still there to check', languageGroups.length >= 30,
    `found ${languageGroups.length}`);

  const viaCategory = languageGroups.filter(({ e }) => Array.isArray(e.categories));
  check('no class offers a CATEGORY for a language pick', viaCategory.length === 0,
    viaCategory.map((x) => x.id).join(', '));

  const notFromTheRow = languageGroups.filter(({ e }) =>
    !Array.isArray(e.from) || !e.from.includes('Language: Other'));
  check('and every one of them offers the repeatable language row',
    notFromTheRow.length === 0, notFromTheRow.map((x) => x.id).join(', '));

  // ── the SECOND, INDEPENDENT detector (BOOK-INGEST-AUDIT.md F4) ─────────────
  //
  // Everything above finds the group by READING ITS NOTE, and an invariant
  // stated over every class is then narrowed by a regex over free text - which
  // is the same shape as the bug it guards. The CAF Trooper transcribes its
  // book as "Language: any two", which matches none of the three alternatives,
  // and its identical defect passed the whole suite.
  //
  // So this asks the question from the other side and shares no regex with it:
  // a choice group offered through a CATEGORY whose note mentions a language at
  // all is either the bug or a rare deliberate pick, and there are currently
  // none of either. Measured across all published classes: zero hits whether
  // the categories are restricted to Technical/Communications as F4 proposed or
  // left open, so the wider form is used - it cannot miss and costs nothing.
  //
  // WIDENING `ABOUT_LANGUAGES` INSTEAD WOULD BREAK A GOOD CLASS, which is why
  // this is a second check rather than a bigger regex. Adding `^Language: `
  // would pull in the CAF Trooper's OTHER group - a pick of one specific Trade
  // Tongue from three named rows - which correctly offers no `Language: Other`
  // and would fail the assertion above.
  //
  // F4's PRIMARY proposal was to decide the group by shape alone: `categories`
  // naming Technical or Communications with no `from`. That was tried against
  // the corpus first and it does not work - it finds nine groups and not one is
  // a language pick. They are Lore picks (the catalog files lore under
  // Technical), science-or-technical picks, and general skill choices. Naming
  // them would rebuild the id list this invariant was written to replace.
  const catNameOf = (x) => (typeof x === 'string' ? x : x?.name) || '';
  const categoryLanguagePicks = [];
  const categoryLiteracyPicks = [];
  for (const c of classes) {
    for (const e of (c.skills?.occ_skills || [])) {
      if (!e || e.name || !Array.isArray(e.categories) || !e.categories.length) continue;
      const note = e.note || '';
      const where = `${c.id} (${e.categories.map(catNameOf).join('/')}): ${note.slice(0, 60)}`;
      if (/\blanguages?\b/i.test(note)) categoryLanguagePicks.push(where);
      if (/\bliterac(y|ies)\b|\bliterate\b/i.test(note)) categoryLiteracyPicks.push(where);
    }
  }
  check('no choice group offers a CATEGORY for a pick whose note mentions a language',
    categoryLanguagePicks.length === 0, categoryLanguagePicks.join('; '));
  // F4 asked whether the literacy family below has the same hole. It does - it
  // reads the same free text with a different regex - so it gets the same
  // independent check, and is also at zero.
  check('and none offers a CATEGORY for a pick whose note mentions literacy',
    categoryLiteracyPicks.length === 0, categoryLiteracyPicks.join('; '));

  // The bonus is what makes the pick worth taking, and losing one in the
  // rewrite would be silent because the row still resolves. Two classes had
  // none to begin with and gained the figure their own note recorded.
  //
  // The test is that a bonus was STATED, not that it is positive. It read
  // `> 0` until the Fallen Cosmo-Knight, whose book grants the Cosmo-Knight's
  // skills - three languages at +20% among them - and then reduces every one
  // of them by 20 points. Zero is that class's correct figure, and the row
  // resolves at the catalog's own 50% +5%/level, which is right. The failure
  // this check was written for is an ABSENT bonus, and `>= 0` still catches
  // every one of those: a bonus lost in a rewrite is undefined, not zero.
  const noBonus = languageGroups.filter(({ e }) => !(typeof e.bonus === 'number' && e.bonus >= 0));
  check('and every one states a bonus, none of them negative', noBonus.length === 0,
    noBonus.map((x) => x.id).join(', '));

  // A language must never be FIXED at a flat percentage: it resolves off the
  // Other row's 50% +5/lvl, and `base` would freeze it. The Cyber-Doc read the
  // printed "+20%" as `base: 20, per_level: 0` - a language stuck at 20% for
  // fifteen levels.
  const frozen = languageGroups.filter(({ e }) => e.base !== undefined || e.per_level === 0);
  check('and none is frozen at a flat percentage', frozen.length === 0,
    frozen.map((x) => `${x.id} base=${x.e.base} per_level=${x.e.per_level}`).join(', '));

  // Spot-check the three shapes end to end.
  for (const [id, want] of Object.entries({ knight: 2, 'chiang-ku-dragon': 3, 'cyber-doc': 1 })) {
    const g = languageGroups.find((x) => x.id === id)?.e;
    check(`${id} asks for ${want} language(s)`, g?.choose === want, `asks for ${g?.choose}`);
  }

  // -- and the same for LITERACY ---------------------------------------------
  //
  // The second family, and the one that had no rule at all: `Literacy: Other`
  // is the same escape hatch for reading rather than speaking, and was treated
  // as one ordinary skill. So a Wizard "literate in two languages of choice"
  // picked twice from four generic rows and ended up literate in "Other".
  const literacyGroups = [];
  const literacyFixed = [];
  for (const c of classes) {
    for (const e of (c.skills?.occ_skills || [])) {
      if (!e) continue;
      // Shared with class-check, which warns on it (BOOK-INGEST-AUDIT F113).
      if (grantsLiteracyPlaceholder(e)) literacyFixed.push(c.id);
      if (e.name) continue;
      const about = /^Literate/i.test(e.note || '') || /^Literacy: Other,/.test(e.note || '')
        || (Array.isArray(e.from) && e.from.length > 0 && e.from.every((n) => /^Literacy/.test(n)));
      // `every`, not `some`, as `isLiteracy` above has it: a Lore pick that
      // names one specific literacy row among its Lore rows (Rifts China 2's
      // "Lore: Ancient & Classical Chinese", which the catalog holds as a
      // Literacy row) is a Lore pick and needs no Literacy: Other.
      if (about) literacyGroups.push({ id: c.id, e });
    }
  }
  check('the literacy picks are still there to check', literacyGroups.length >= 6,
    `found ${literacyGroups.length}`);

  const litViaCategory = literacyGroups.filter(({ e }) => Array.isArray(e.categories));
  check('no class offers a CATEGORY for a literacy pick', litViaCategory.length === 0,
    litViaCategory.map((x) => x.id).join(', '));

  const litNotFromRow = literacyGroups.filter(({ e }) =>
    !Array.isArray(e.from) || !e.from.includes('Literacy: Other'));
  check('and every literacy pick offers the repeatable row',
    litNotFromRow.length === 0, litNotFromRow.map((x) => x.id).join(', '));

  // A grant of the placeholder is a pick that was never offered: the character
  // ends up holding a skill named, literally, "Literacy: Other".
  check('no class GRANTS the placeholder row as a fixed skill',
    literacyFixed.length === 0, literacyFixed.join(', '));

  // The same guard for the LANGUAGE family, which did not have one - so the
  // identical mistake was fatal on literacy and invisible here. F34.
  //
  // NOT `=== 0`, and that is the whole design. A fixed `Language: Other` is
  // legitimate when the book NAMES the tongue and the catalog has no row for
  // it: the demon-hound-rider's Br'talb, the four Promethean classes'
  // Promethean. Asserting zero would go red on those forever, and the
  // standing temptation would then be to weaken it to a warning.
  //
  // So the rule is the SHAPE, not a list of class ids. A named tongue is a
  // FIXED percentage - `base` set, `per_level: 0` - because the character
  // simply speaks it. A missing selection looks like the catalog row it was
  // copied from: `per_level: 5`, climbing, with a note saying "select one" or
  // "of choice". Nine classes had the second shape. A list of names would need
  // editing the next time a book names a tongue; this does not.
  const languageFixed = [];
  for (const c of classes) {
    for (const e of (c.skills?.occ_skills || [])) {
      if (!e || e.name !== 'Language: Other') continue;
      const named = typeof e.base === 'number' && e.per_level === 0;
      if (!named) languageFixed.push(`${c.id} (base ${e.base ?? '-'}, per_level ${e.per_level ?? '-'})`);
    }
  }
  check('a fixed Language: Other is a NAMED tongue, not a missing selection',
    languageFixed.length === 0, languageFixed.join('; '));

  // And the other half of the shape: the ones that stay fixed must still BE
  // there. A check that only forbids can be satisfied by deleting the thing it
  // was protecting, which would lose languages the books name. The floor is the
  // count on the day it was set, 2026-12-29. A class corrected on purpose lowers
  // it in the same PR; a book that adds a named tongue need not raise it.
  const namedTongues = classes.flatMap((c) => (c.skills?.occ_skills || [])
    .filter((e) => e && e.name === 'Language: Other' && e.per_level === 0).map(() => c.id));
  check('and the named tongues survive as fixed skills', namedTongues.length >= 41,
    `found ${namedTongues.length}: ${namedTongues.join(', ')}`);

  // -- every fixed skill a class names must exist -----------------------------
  //
  // The Stone Master cited "Literacy: Dragonese/Elf" - no such row, no redirect
  // - so the skill resolved to nothing, and "Language: American" sat at base 0
  // per_level 0, frozen at 0% for fifteen levels. A name in one of the two
  // families is exempt: those resolve off their family's Other row BY DESIGN
  // and are the whole reason the families exist.
  const catalogNames = new Set((catalogs.body.skills || []).map((r) => r.name));
  // A RENAME deliberately leaves class markdown alone and records a redirect
  // instead, so a name with no row is not automatically dead - the Glitter Boy
  // still cites both pre-rename Robot Combat spellings on purpose. /catalogs
  // never sends redirects, so this asks the scratch database, which the test
  // owns.
  // `wrangler()` spawns with shell: true, so an argument with spaces has to
  // carry its own quotes - every other caller here passes --file, which has
  // none, and an unquoted SQL string arrives as a dozen unknown arguments.
  const redirectRows = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
    '--command', `"SELECT from_key FROM catalog_redirects WHERE catalog = 'skills'"`]);
  let redirected = new Set();
  let redirectErr = '';
  try {
    const out = redirectRows.stdout || '';
    // wrangler prefixes its own log line - "[string] [d1, execute, ...]" - so the
    // first "[" in the output is NOT the JSON. Take the first one that parses.
    let parsed = null;
    for (let at = out.indexOf('['); at >= 0 && !parsed; at = out.indexOf('[', at + 1)) {
      try {
        const v = JSON.parse(out.slice(at));
        if (Array.isArray(v)) parsed = v;
      } catch { /* not the array; keep looking */ }
    }
    if (!parsed) throw new Error(cleanErr(redirectRows.stderr || out));
    redirected = new Set(parsed.flatMap((b) => b.results || []).map((r) => r.from_key));
  } catch (e) { redirectErr = e.message; }
  check('the redirect table is readable', redirected.size > 0,
    redirectErr || 'query ran but returned no skill redirects');

  const isFamily = (n) => /^(Language|Literacy):\s*\S/.test(n);
  const resolves = (n) => catalogNames.has(n) || isFamily(n) || redirected.has(n);
  const deadFixed = [];
  const frozenAtZero = [];
  const bonusOnNothing = [];
  for (const c of classes) {
    for (const e of (c.skills?.occ_skills || [])) {
      if (!e?.name) continue;
      if (!resolves(e.name)) {
        // A class-specific skill the catalog never got still resolves IF the
        // class states its own numbers; what cannot resolve is a name with
        // neither a row, a redirect, nor a base.
        if (typeof e.base !== 'number') deadFixed.push(`${c.id}: ${e.name}`);
      }
      if (isFamily(e.name) && e.base === 0) frozenAtZero.push(`${c.id}: ${e.name}`);
      // A `bonus` is meaningless without a row to add it to. `resolveSkill`
      // sums it onto the catalog base, so a bonus on a name the catalog does
      // not have does not fall back to the bonus - it falls to ZERO, which is
      // worse than the wrong number it replaced.
      if (e.bonus !== undefined && !resolves(e.name)) {
        bonusOnNothing.push(`${c.id}: ${e.name}`);
      }
    }
  }
  check('no fixed skill puts a bonus on a name the catalog does not have',
    bonusOnNothing.length === 0, bonusOnNothing.join(', '));

  // -- a printed BONUS is never stored as the BASE ----------------------------
  //
  // "Chemistry (+10%)" means ten points on top of Chemistry's own 30%, not a
  // Chemistry of 10%. Storing the second for the first put 48 skills across six
  // classes BELOW the catalog row they are supposed to excel at - the Cyber-Doc
  // diagnosing at Computer Operation 5% where any passer-by has 40%.
  //
  // Written over every class rather than the six, so a new import inherits it.
  // A below-base fixed skill is legitimate when the book prints a flat figure -
  // "Language: Native Tongue at 88%", the Warrior Monk's "Base Skill: 20%" - so
  // the rule is not "never below base"; it is that such a row must SAY SO, in a
  // note or by being one of the two language families. What must never happen
  // again is a bare number sitting under the catalog with nothing to explain it.
  const catalogByName = new Map((catalogs.body.skills || []).map((r) => [r.name, r]));
  const unexplainedBelowBase = [];
  let compared = 0;
  for (const c of classes) {
    for (const e of (c.skills?.occ_skills || [])) {
      if (!e?.name || typeof e.base !== 'number') continue;
      const row = catalogByName.get(e.name);
      if (!row) continue;
      compared += 1;
      if (e.base >= row.base) continue;
      // The family exemption is GONE. It was there because a `Language: X` with
      // no catalog row of its own resolves off the Other row, where comparing
      // to a base is meaningless - but this branch already skipped names the
      // catalog does not have, so all the exemption ever did was hide the
      // twelve `Language: Native Tongue` rows, which DO have a catalog row and
      // really are below it. Eight of them carried no explanation, and every
      // audit re-derived the same answer from the same scans. Now the rule is
      // simply: below the line, say why.
      if (e.note && e.note.trim()) continue;
      unexplainedBelowBase.push(`${c.id}: ${e.name} ${e.base} < ${row.base}`);
    }
  }
  // A rule that silently compares nothing passes forever. This one has hundreds
  // of rows to look at; if a rename or a shape change ever leaves it with none,
  // the failure should be the missing comparison, not the empty result.
  check('the below-base rule actually compared fixed skills against the catalog',
    compared > 200, `compared ${compared}`);
  check('no fixed skill sits under its catalog base without saying why',
    unexplainedBelowBase.length === 0, unexplainedBelowBase.join(', '));
  check('every fixed skill resolves to real numbers',
    deadFixed.length === 0, deadFixed.join(', '));
  check('and no language or literacy skill is pinned to 0%',
    frozenAtZero.length === 0, frozenAtZero.join(', '));

  // -- every Palladium O.C.C. levels on its own chart -------------------------
  //
  // Palladium Fantasy printed 336: 15 tables, 15 levels each. `xp_table` stores
  // the LOWER bound of each band, which is what `levelForXp` compares against.
  //
  // The shape is checked over the whole catalog rather than a list of 25 ids,
  // so a new Palladium O.C.C. arriving without a chart is a failure here rather
  // than a character quietly levelling on the house-rule default.
  const pfOcc = classes.filter((c) => c.system === 'palladium-fantasy' && c.category === 'occ');
  const rccs = classes.filter((c) => c.category === 'rcc');
  check('the Palladium O.C.C.s are still there to check', pfOcc.length >= 25, `${pfOcc.length}`);

  const noTable = pfOcc.filter((c) => !Array.isArray(c.xp_table));
  check('every Palladium O.C.C. has its own experience table',
    noTable.length === 0, noTable.map((c) => c.id).join(', '));

  const misshapen = pfOcc.filter((c) => {
    const t = c.xp_table;
    return !Array.isArray(t) || t.length !== 15 || t[0] !== 0
      || t.some((n, i) => !Number.isInteger(n) || (i > 0 && n <= t[i - 1]));
  });
  check('and each is 15 levels, starting at 0, strictly rising',
    misshapen.length === 0, misshapen.map((c) => c.id).join(', '));

  // -- a race MAY carry a ladder, and an occupation's still wins a pairing ----
  //
  // This block asserted "and no R.C.C. carries one" until 2026-09-17, and #222's
  // composition fix leaned on it: the race won `xp_table` in a pairing, so a
  // race carrying one would have dropped its occupation's chart. Nate's call
  // that day (docs/surveys/nightbane-core.md, "Follow-up decisions after the
  // import"): an R.C.C. carries the ladder its book prints for the race, used
  // when the race is played alone, and an O.C.C.'s ladder wins a pairing.
  // Nightbane printed 233 prints nine such race ladders. So the invariant moved
  // from "none carries one" to "whatever carries one is a real ladder, and
  // never beats an occupation's".
  const rccWithTable = rccs.filter((c) => c.xp_table !== undefined);
  // One race ends early by the book. Mystic China printed 207 stops the Reformed
  // Demon at level 10, where it becomes human and starts again at level 1 of any
  // O.C.C., so it is held to exactly 10 rather than let off the length check.
  const rccShortLadders = { 'ns-reformed-demon': 10 };
  const rccMisshapen = rccWithTable.filter((c) => {
    const t = c.xp_table;
    return !Array.isArray(t) || t.length !== (rccShortLadders[c.id] || 15) || t[0] !== 0
      || t.some((n, i) => !Number.isInteger(n) || (i > 0 && n <= t[i - 1]));
  });
  check('every R.C.C. that carries a ladder carries 15 levels (the Reformed Demon exactly 10), starting at 0, strictly rising',
    rccMisshapen.length === 0, rccMisshapen.map((c) => c.id).join(', '));

  // Pinned by name, both ways: the nine races whose ladders moved out of their
  // extraction notes, and the Nightbane R.C.C. that deliberately states none -
  // its package O.C.C.s carry "Nightbane & Guardian", and a Nightbane is never
  // played without one.
  const nbRaceLadders = ['nb-doppleganger', 'nb-hunter', 'nb-ashmedai', 'nb-namtar',
    'nb-snake-bird', 'nb-secondary-vampire', 'nb-wild-vampire', 'nb-wampyr', 'nb-guardian'];
  const nbMissing = nbRaceLadders.filter((id) => !rccWithTable.some((c) => c.id === id));
  check('the nine Nightbane races with a printed ladder carry it',
    nbMissing.length === 0, nbMissing.join(', '));
  check('and the Nightbane R.C.C. itself still carries none',
    classes.some((c) => c.id === 'nb-nightbane')
    && classes.find((c) => c.id === 'nb-nightbane').xp_table === undefined);

  // Heroes Unlimited prints its ladders per POWER CATEGORY (printed 17: "Each
  // random power category has a listing for levels of experience"), and the
  // category sits in the R.C.C. slot with the Educational Level in the O.C.C.
  // slot. So every category carries one and no education does: an education's
  // ladder would win the pairing and replace the category's. Stored by #1463.
  const huCategories = rccs.filter((c) => c.system === 'heroes-unlimited');
  const huEducations = classes.filter((c) => c.system === 'heroes-unlimited' && c.category === 'occ');
  check('the Heroes Unlimited Power Categories and educations are there to check',
    huCategories.length >= 14 && huEducations.length >= 16,
    `${huCategories.length} categories, ${huEducations.length} educations`);
  const huNoLadder = huCategories.filter((c) => !Array.isArray(c.xp_table));
  check('every Heroes Unlimited Power Category carries its printed ladder',
    huNoLadder.length === 0, huNoLadder.map((c) => c.id).join(', '));
  const huEduLadder = huEducations.filter((c) => c.xp_table !== undefined);
  check('and no Heroes Unlimited education carries one',
    huEduLadder.length === 0, huEduLadder.map((c) => c.id).join(', '));
  // Every pairing, not a sample: 14 x 16 is cheap, and a sample misses the one
  // education that went wrong.
  const huPairLost = [];
  for (const c of huCategories) for (const e of huEducations) {
    if (JSON.stringify(combineClasses(c, e).xp_table) !== JSON.stringify(c.xp_table)) huPairLost.push(`${c.id}+${e.id}`);
  }
  check('so a category paired with any education levels on the category’s ladder',
    huEducations.length > 0 && huPairLost.length === 0, huPairLost.slice(0, 5).join(', '));

  // The composition half, over every race that carries one rather than a
  // fixture: paired with an O.C.C. whose ladder DIFFERS from the race's, the
  // occupation's is the one the character levels on - and alone, the race's.
  const occWithTable = classes.filter((c) => c.category === 'occ' && Array.isArray(c.xp_table));
  const raceWonPairing = [];
  const raceLostAlone = [];
  let paired = 0;
  // A race stating `keeps_xp_table` is the exception its own book prints
  // (BOOK-INGEST-AUDIT F122), and is held to the opposite: its ladder survives.
  const keeperLost = [];
  for (const r of rccWithTable) {
    const job = occWithTable.find((o) => JSON.stringify(o.xp_table) !== JSON.stringify(r.xp_table));
    if (!job) continue;
    paired++;
    if (r.keeps_xp_table === true) {
      if (JSON.stringify(combineClasses(r, job).xp_table) !== JSON.stringify(r.xp_table)) {
        keeperLost.push(`${r.id}+${job.id}`);
      }
    } else if (JSON.stringify(combineClasses(r, job).xp_table) !== JSON.stringify(job.xp_table)) {
      raceWonPairing.push(`${r.id}+${job.id}`);
    }
    if (JSON.stringify(composeClass({ rcc: r, character: {} })?.xp_table) !== JSON.stringify(r.xp_table)) {
      raceLostAlone.push(r.id);
    }
  }
  check('the ladder composition was actually exercised on real races',
    paired >= nbRaceLadders.length, `paired ${paired}`);
  check('paired with an O.C.C. that states a ladder, the occupation’s wins',
    raceWonPairing.length === 0, raceWonPairing.join(', '));
  // PINNED BY NAME, like the yielders: a race here is one whose page says it
  // levels on its own table whatever occupation it takes. Phase World's
  // Draconid is the one the flag was built for; `~160` gave it the flag.
  const keepers = classes.filter((c) => c.keeps_xp_table != null).map((c) => c.id).sort();
  // Palladium Fantasy Book 9: The Baalgor Wastelands prints a Baalizad R.C.C.
  // column (printed 215) for a race whose only occupation is the Vagabond
  // (printed 28), so the printed column is kept for that pairing. The
  // importer's reading, recorded in the survey. Added 2026-10-10.
  // Rifts World Book 21: Splynn Dimensional Market printed 85-87 tells the
  // Pythonan to use the dragon's experience table "regardless of the chosen
  // O.C.C. or R.C.C.". Added 2026-11-19.
  // Rifts Dimension Book 3: Phase World Sourcebook printed 110 prints an
  // In'Valian Robo-Jockeys ladder for a race that takes an O.C.C., and its
  // note sends only the Monro and the T'Zee to the O.C.C.'s ladder. The
  // importer's reading, as for the Baalizad. Added 2026-12-01.
  // Rifts Dimension Book 12: Dimensional Outbreak printed 169 gives the
  // Mercurial, a race that takes an O.C.C., the dragons' experience table with
  // no O.C.C. exception. Added 2026-12-04.
  const wantKeepers = ['baalizad', 'draconid', 'mercurial', 'phase-world-sourcebook-invalian', 'pythonan'];
  check('the races declaring keeps_xp_table are the pinned ones',
    JSON.stringify(keepers) === JSON.stringify(wantKeepers), `got ${JSON.stringify(keepers)}`);
  check('and each keeps its own ladder beside an occupation that states one',
    keeperLost.length === 0, keeperLost.join(', '));
  check('and a race played alone keeps its own',
    raceLostAlone.length === 0, raceLostAlone.join(', '));

  // The pairs the book prints together must stay together - "Knight & Noble" is
  // one chart, and two classes drifting apart means a transcription went wrong.
  // Nightbane printed 233 names a race and an occupation on one chart three
  // times, so the pairing rule reaches across the R.C.C./O.C.C. line there.
  for (const [a, b] of [['knight', 'noble'], ['thief', 'merchant'],
    ['mind-mage', 'wizard'], ['priest-of-light', 'priest-of-darkness'],
    ['nb-ashmedai', 'nb-psychic'], ['nb-ashmedai', 'nb-sorcerer'],
    ['nb-snake-bird', 'nb-mystic'], ['nb-guardian', 'nb-package-basic'],
    ['hu-ancient-master', 'hu-hunter'], ['hu-ancient-master', 'hu-secret-operative'],
    ['hu-ancient-master', 'hu-stage-magician'], ['hu-ancient-master', 'hu-super-sleuth']]) {
    const ta = classes.find((c) => c.id === a)?.xp_table;
    const tb = classes.find((c) => c.id === b)?.xp_table;
    check(`${a} and ${b} share the chart the book prints for both`,
      JSON.stringify(ta) === JSON.stringify(tb) && Array.isArray(ta));
  }

  // The Warlock's row is the Rifts printing, so its Palladium figures belong in
  // its delta section and NOT in its frontmatter.
  //
  // Checked across ALL TEN per-Force Warlocks rather than the one generic class
  // this used to name: RETRO-AUDIT R3 retired `warlock` and replaced it with one
  // class per Elemental Force and one per pair, so a lookup by that id now finds
  // nothing and the check would pass vacuously on `undefined === undefined`.
  const warlocks = classes.filter((c) => c.id.startsWith('warlock-'));
  check('all ten Warlocks are live to check', warlocks.length === 10, warlocks.length);
  check('the Warlock takes its Palladium experience as a delta, not a table',
    warlocks.length === 10 && warlocks.every((w) => w.xp_table === undefined),
    JSON.stringify(warlocks.filter((w) => w.xp_table !== undefined).map((w) => w.id)));
}
}
