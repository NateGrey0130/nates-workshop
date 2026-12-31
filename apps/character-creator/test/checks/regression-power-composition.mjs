// Pool formulas, the psionic categories, how magic and psionics compose, and the
// per-category skill floors.
//
// Part of regression.mjs step [7/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { combineClasses } from '../../js/parser.js';

export async function powerCompositionChecks({ check, api }) {
// ---------- a pool formula copied from its neighbour ----------
// BOOK-INGEST-AUDIT.md F17. The Crazy's `isp_base` was "6d6" where its book
// prints "6D6 plus the M.E. attribute number, +1D6 per level" - and two lines
// below on the same page sits "P.P.E. Base: 6D6 P.P.E.", which the class stores
// correctly. Two adjacent figures, identical at a glance, only one carrying the
// extra terms.
//
// An INVARIANT rather than a fix: a class whose I.S.P. and P.P.E. formulas are
// the identical string is not proof of anything, but it is the shape this error
// takes and it costs one comparison to ask. Zero across the corpus after F17.
//
// A class whose page was read and DOES print the same formula twice is named
// here with the page, and only that class is excused.
const POOL_TWINS_READ = {
  // England printed 143 (cache p144): "Each of the four life nodes has 4D6x10
  // P.P.E." and the same for I.S.P., each with its own all-four bonus; the
  // stat summary on printed 144 repeats both. Read 2026-11-12.
  ogeeyin: '4d6x10',
  // Vampire Kingdoms printed 162 (cache p162): "P.P.E.: 1D6x10, I.S.P.:
  // 1D6x10" on one line of the Ti-Xibalban stat block, read off a render
  // whose folio prints 162. Read 2026-12-06.
  'ti-xibalban': '1d6x10',
};
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];
  const twins = classes.filter((c) => {
    const isp = c.psionics?.isp_base, ppe = c.ppe_base;
    const same = isp && ppe && String(isp).trim().toLowerCase() === String(ppe).trim().toLowerCase();
    return same && POOL_TWINS_READ[c.id] !== String(ppe).trim().toLowerCase();
  });
  check('no class states the same formula for its I.S.P. and its P.P.E.',
    twins.length === 0,
    twins.map((c) => `${c.id}: ${c.ppe_base}`).join('; ')
      + ' - check the page; the two sit next to each other in a stat block');
}

// ---------- psionic category vocabulary ----------
// BOOK-INGEST-AUDIT.md F15. `categories_allowed` gates the psionic picker by
// EXACT category name, and the Crazy asked for "Psychic Sensitive" and
// "Physical Psychic" - the words its own book prints, and not the words the
// catalog files powers under. Three starting picks from a pool of nothing, and
// nothing said so.
//
// This is the psionic twin of the restriction failure class-import documents:
// six classes naming `Robots and Power Armor` after the catalog renamed that
// row. An unmatched name fails silently. It fails CLOSED here, which is the
// safer direction and the reason it went unnoticed.
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];
  const cats = new Set(((await api('GET', '/catalogs')).body.psionics || [])
    .map((p) => String(p.category ?? '').trim().toLowerCase()).filter(Boolean));

  const powerNames = new Set(((await api('GET', '/catalogs')).body.psionics || [])
    .map((p) => String(p.name ?? '').trim().toLowerCase()).filter(Boolean));
  const orphans = [];
  const deadNames = [];
  let entries = 0;
  let narrowed = 0;
  for (const c of classes) {
    const blocks = [c.psionics, ...((c.special_abilities || [])
      .filter((d) => d && typeof d === 'object' && d.psionics).map((d) => d.psionics))];
    for (const p of blocks) {
      for (const entry of (p?.categories_allowed || [])) {
        entries++;
        // An entry is a plain string or an object narrowing itself with
        // only/except since F16, so the NAME is what has to resolve.
        const name = typeof entry === 'string' ? entry : entry?.name;
        if (!cats.has(String(name).trim().toLowerCase())) orphans.push(`${c.id}: ${name}`);
        // And a narrowing that names a power the catalog does not carry
        // excludes nothing, silently - the Robots and Power Armor failure,
        // on the psionic side. "Object Read" is that trap here: the row is
        // "Object Read (Psychometry)".
        for (const key of ['only', 'except']) {
          for (const n of (entry && typeof entry === 'object' && entry[key]) || []) {
            narrowed++;
            if (!powerNames.has(String(n).trim().toLowerCase())) {
              deadNames.push(`${c.id}: ${key} "${n}"`);
            }
          }
        }
      }
    }
  }
  check('the psionic catalog reports categories at all', cats.size >= 4, [...cats].join(', '));
  check('every categories_allowed entry names a category the catalog has',
    entries > 0 && orphans.length === 0,
    `${orphans.length} of ${entries} resolve to nothing: ${orphans.slice(0, 6).join('; ')}`);
  // The check after this one passes on an empty list, so count what it judged.
  check('at least 50 only/except names were reached', narrowed >= 50, `found ${narrowed}`);
  check('and every only/except inside one names a power it has',
    deadNames.length === 0,
    `${deadNames.length} exclude or admit nothing: ${deadNames.slice(0, 6).join('; ')}`);
}

// ---------- magic composition ----------
// BOOK-INGEST-AUDIT.md F14, the magic half of F10. Thirteen races and eighteen
// occupations stated `magic` on 2026-08-31; before the merge the occupation won
// all 234 pairs outright, with no comparison at all.
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];
  const races = classes.filter((c) => c.category === 'rcc' && c.magic);
  const occs = classes.filter((c) => c.category === 'occ' && c.magic);
  const norm = (x) => String((typeof x === 'string' ? x : x?.name) ?? '').trim().toLowerCase();

  const lostSpells = [], lostLevels = [], weakened = [], wrongType = [];
  // A superseding occupation is a transformation that takes every former
  // ability, so its pairs carry its own magic alone (combine.js hands back
  // `occ.magic || rcc.magic`) and the add-up below does not apply to them.
  // Rifts Dimension Book 12: Dimensional Outbreak's Demon Knight (printed
  // 113) is the first superseding occupation to state magic. Added 2026-12-04.
  const supersededWrong = [];
  let superseded = 0;
  let pairs = 0;
  for (const r of races) {
    for (const o of occs) {
      pairs++;
      if (o.supersedes_race === true) {
        superseded++;
        if (JSON.stringify(combineClasses(r, o).magic) !== JSON.stringify(o.magic)) {
          supersededWrong.push(`${r.id}+${o.id}`);
        }
        continue;
      }
      const c = combineClasses(r, o).magic || {};
      const held = new Set((c.spells || []).map(norm));
      for (const x of [...(r.magic.spells || []), ...(o.magic.spells || [])]) {
        if (!held.has(norm(x))) lostSpells.push(`${r.id}+${o.id}: ${norm(x)}`);
      }
      const levels = new Set(c.spell_levels_allowed || []);
      for (const L of [...(r.magic.spell_levels_allowed || []), ...(o.magic.spell_levels_allowed || [])]) {
        if (!levels.has(L)) lostLevels.push(`${r.id}+${o.id}: level ${L}`);
      }
      for (const k of ['spells_starting', 'spells_per_level']) {
        const floor = Math.max(Number.isFinite(r.magic[k]) ? r.magic[k] : -Infinity,
                               Number.isFinite(o.magic[k]) ? o.magic[k] : -Infinity);
        if (floor > -Infinity && !(c[k] >= floor)) weakened.push(`${r.id}+${o.id}: ${k} ${c[k]} < ${floor}`);
      }
      // The type is a KIND, not a degree - the occupation's statement about how
      // it casts must not be overwritten by a race's generic "spell".
      if (o.magic.type !== undefined && c.type !== o.magic.type) {
        wrongType.push(`${r.id}+${o.id}: ${c.type} not ${o.magic.type}`);
      }
    }
  }
  check('every magic race composes with every magic occupation',
    pairs === races.length * occs.length && pairs > 0,
    `${races.length} races x ${occs.length} occupations = ${pairs}`);
  check('and no granted spell is lost to composition',
    lostSpells.length === 0, lostSpells.slice(0, 5).join('; '));
  check('and no allowed spell level is lost',
    lostLevels.length === 0, lostLevels.slice(0, 5).join('; '));
  check('and no starting count comes out below what either side states alone',
    weakened.length === 0, weakened.slice(0, 5).join('; '));
  check('and the magic TYPE is the occupation\'s wherever it states one',
    wrongType.length === 0, wrongType.slice(0, 5).join('; '));
  check('and a superseding occupation\'s pairs carry its own magic alone',
    superseded > 0 && supersededWrong.length === 0, `${supersededWrong.length} of ${superseded}: ${supersededWrong.slice(0, 5).join('; ')}`);
}

// ---------- psionics composition ----------
// BOOK-INGEST-AUDIT.md F10. Composing a psychic race with a psychic occupation
// used to keep ONE of the two blocks and throw the other away entire. Measured
// on the live catalog the day it was fixed: 19 races and 19 occupations state
// psionics, and 113 of their 361 pairings discarded a block with content in it.
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];
  const races = classes.filter((c) => c.category === 'rcc' && c.psionics);
  const occs = classes.filter((c) => c.category === 'occ' && c.psionics);
  const norm = (x) => String((typeof x === 'string' ? x : x?.name) ?? '').trim().toLowerCase();

  const lostPowers = [];
  const lostCats = [];
  const weakened = [];
  const droppedTier = [];
  const noIsp = [];
  let pairs = 0;
  for (const r of races) {
    for (const o of occs) {
      pairs++;
      const c = combineClasses(r, o).psionics || {};
      const R = r.psionics, O = o.psionics;

      // Nothing either side grants outright may vanish. This is the finding.
      const held = new Set((c.powers || []).map(norm));
      for (const x of [...(R.powers || []), ...(O.powers || [])]) {
        if (!held.has(norm(x))) lostPowers.push(`${r.id}+${o.id}: ${norm(x)}`);
      }
      const cats = new Set((c.categories_allowed || []).map(norm));
      for (const x of [...(R.categories_allowed || []), ...(O.categories_allowed || [])]) {
        if (!cats.has(norm(x))) lostCats.push(`${r.id}+${o.id}: ${norm(x)}`);
      }

      // A count may never come out below what either side states ALONE. Written
      // as an inequality rather than a rule, because the rule is what is being
      // tested: preferring the occupation's figure - which is what F10 asked
      // for - is lower in the majority of these pairs.
      for (const k of ['powers_starting', 'powers_per_level']) {
        const floor = Math.max(Number.isFinite(R[k]) ? R[k] : -Infinity,
                               Number.isFinite(O[k]) ? O[k] : -Infinity);
        if (floor > -Infinity && !(c[k] >= floor)) weakened.push(`${r.id}+${o.id}: ${k} ${c[k]} < ${floor}`);
      }

      // The tier is the one thing the pre-F10 comment was right about.
      const rank = (t) => ['minor', 'major', 'master'].indexOf(norm(t));
      if (rank(c.type) < Math.max(rank(R.type), rank(O.type))) droppedTier.push(`${r.id}+${o.id}`);

      // An I.S.P. formula is always one of the two, never invented and never
      // blanked - the Godling lost its formula this way to an ability grant.
      // A block states it as `isp_base` or as `isp_from_ppe` (the Latent Psychic
      // is the first class to use the second), so the two are read as one value:
      // a pair holding one from each side is neither side's, and reads invented.
      const isp = (b) => (b.isp_base || b.isp_from_ppe
        ? JSON.stringify([b.isp_base ?? null, b.isp_from_ppe ?? null]) : null);
      if ((isp(R) || isp(O)) && !isp(c)) noIsp.push(`${r.id}+${o.id}: blanked`);
      if (isp(c) && isp(c) !== isp(R) && isp(c) !== isp(O)) noIsp.push(`${r.id}+${o.id}: invented`);
    }
  }
  check('every psychic race composes with every psychic occupation',
    pairs > 0 && races.length > 0 && occs.length > 0, `${races.length} races x ${occs.length} occupations`);
  check('and no granted psionic power is lost to composition',
    lostPowers.length === 0, lostPowers.slice(0, 5).join('; '));
  check('and no allowed category is lost',
    lostCats.length === 0, lostCats.slice(0, 5).join('; '));
  check('and no starting count comes out below what either side states alone',
    weakened.length === 0, weakened.slice(0, 5).join('; '));
  check('and the tier is never below the stronger half',
    droppedTier.length === 0, droppedTier.slice(0, 5).join('; '));
  check('and the I.S.P. formula is always one of the two',
    noIsp.length === 0, noIsp.slice(0, 5).join('; '));
}

// ---------- per-category skill floors ----------
// BOOK-INGEST-AUDIT.md F6. Published classes print "select N other skills, but
// at least two must be selected from espionage" or its like, and every one of
// them offered all its picks freely until `minimums` existed.
{
  const classes = (await api('GET', '/classes?limit=200')).body.classes || [];

  // Asserted as an INVARIANT rather than a list of ids. A count would pass
  // forever while the next book imported the next one as prose - which is
  // exactly how the first ten sat for months. The question asked here is "does
  // any class STATE a floor it does not HOLD".
  //
  // WIDENED BY RETRO-AUDIT R16, because this comment used to claim it "catches
  // the next one" and then did not - twice in two days. R14 gave five classes a
  // floor and R15 two more, and it saw NONE of the seven:
  //
  //   1. it read the BLOCK note only, and all five of R14's state their floor
  //      in a per-CATEGORY note;
  //   2. it matched "at least" / "no fewer than" only, and R15's two say
  //      "must be from".
  //
  // So it now reads both places and five verbs. Derived over the live corpus
  // before being written here: 29 classes match and all 29 hold a floor, up
  // from 11 - the 18 new ones being R14's five, R15's two, the ten Warlocks and
  // the assassin.
  //
  // TWO THINGS TO KNOW BEFORE TOUCHING THE PATTERN.
  //
  // The numeral must stay ADJACENT to the phrase. `naruni-repo-bot` says "this
  // book does it in at least a dozen entries and five is the most any of them
  // bars" - not a floor, and it holds none. It misses only because "a dozen" is
  // not a numeral; loosen that branch, or match a number anywhere in the same
  // sentence, and that class goes red.
  //
  // `techno-wizard` prints a SIXTH phrasing this still does not catch - "TWO of
  // the seven must be Electrical or Mechanical skills", with no "from". It
  // holds its floor, so the check is silent rather than wrong, and it is left
  // as the standing example of what a hand-maintained phrase list costs. The
  // fix for that is to read the SHAPE - a floor sentence beside no `minimums` -
  // which is a bigger change than R16 asked for.
  const NUM = '(?:one|two|three|four|five|six|seven|eight|nine|ten|\\d+)';
  const FLOOR_PHRASE = new RegExp([
    `(?:at least|no fewer than)\\s+${NUM}\\b`,
    `\\b${NUM}\\b[^.]{0,80}?must\\s+(?:be|come)\\s+(?:from|selected\\s+from)`,
  ].join('|'), 'i');

  // A floor can be written in the block note or in any category note, so both
  // are searched. A `categories` entry is a bare STRING or an object - 716 and
  // 900 of them respectively across the live corpus - so reading `e.note`
  // without the typeof guard is a TypeError on nearly half the entries.
  const floorText = (rel) => {
    if (!rel) return '';
    const cats = Array.isArray(rel.categories) ? rel.categories : [];
    return [rel.note || '', ...cats.map((e) => (typeof e === 'string' ? '' : (e?.note || '')))]
      .filter(Boolean).join(' ');
  };

  const statesFloor = classes.filter((c) => FLOOR_PHRASE.test(floorText(c.skills?.occ_related_skills)));
  const unheld = statesFloor.filter((c) => !(c.skills.occ_related_skills.minimums || []).length);
  check('every class whose note states a per-category floor also holds one',
    statesFloor.length > 0 && unheld.length === 0,
    `${unheld.length} of ${statesFloor.length} state a floor and hold none: ${unheld.map((c) => c.id).join(', ')}`);

  // A floor naming a category the class does not grant would refuse EVERY
  // character of that class - the worst failure this key can have, and one the
  // parser rejects at load. Re-checked against live data because a CATEGORY
  // RENAME breaks it later, the same way a rename broke six classes' `except`
  // restrictions and nothing routine said so.
  const norm = (x) => String((typeof x === 'string' ? x : x?.name) ?? '').trim().toLowerCase();
  const orphaned = [];
  const oversized = [];
  for (const c of classes) {
    const rel = c.skills?.occ_related_skills;
    const mins = rel?.minimums || [];
    if (!mins.length) continue;
    const granted = new Set((rel.categories || []).map(norm));
    for (const m of mins) {
      const cats = Array.isArray(m.categories) ? m.categories : [m.category];
      for (const cat of cats) {
        if (!granted.has(norm(cat))) orphaned.push(`${c.id}: ${cat}`);
      }
    }
    const sum = mins.reduce((n, m) => n + (m.count || 0), 0);
    if (sum > rel.count) oversized.push(`${c.id}: ${sum} > ${rel.count}`);
  }
  check('every floor names a category its class actually grants',
    orphaned.length === 0, orphaned.join('; '));
  check('and no class floors more picks than it grants',
    oversized.length === 0, oversized.join('; '));
}
}
