// Sweeps over every row a clean rebuild holds: each gear slug a class cites, each
// declared copy pair, and each spell against the row it retells.
//
// Part of regression.mjs step [7/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseClassMarkdown } from '../../js/parser.js';
import { referencedGear } from '../../../../functions/api/character-creator/_lib/catalog.js';
import { comparePair } from '../../../../scripts/same-spell-lib.mjs';

export async function rebuildSweepChecks({ check, wrangler, cleanErr, state }) {
// ---- the gear-citation sweep, against THIS database ----------------------
// Moved here from smoke.mjs (REBUILD-AUDIT.md F11). It used to run against the
// SHARED local database, so its answer depended on what that machine's
// .wrangler/state happened to hold - and that is not a property a merge gate
// should have. On a machine synced from production it passed while a database
// built from the repo cited ten gear slugs that exist in neither database,
// across five classes, because retire-gear-placeholders.sql deletes the
// placeholder rows with a guard that only sees fixed `item_id:` entries and
// never a choice group's `from:` list. Same blind spot class audit F2 found in
// retire-orphan-gear-stubs.sql.
//
// Here the database was built from nothing, minutes ago, so the question it
// answers is the one worth asking: can a REBUILD serve these classes?
{
  const sweepSql = join(state, 'gear-citations.sql');
  writeFileSync(sweepSql,
    "SELECT class_id, markdown FROM imported_classes WHERE status = 'published' AND deleted_at IS NULL;\n"
    + 'SELECT slug FROM gear;\n'
    + "SELECT from_key FROM catalog_redirects WHERE catalog = 'gear';\n");
  const sweep = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state,
    '--json', '--file', sweepSql]);

  // wrangler prefixes its own log line - "[string] [d1, execute, ...]" - so the
  // first "[" in the output is NOT the JSON. Take the first one that parses.
  let blocks = null;
  const sweepOut = sweep.stdout || '';
  for (let at = sweepOut.indexOf('['); at >= 0 && !blocks; at = sweepOut.indexOf('[', at + 1)) {
    try {
      const v = JSON.parse(sweepOut.slice(at));
      if (Array.isArray(v)) blocks = v;
    } catch { /* not the JSON yet */ }
  }
  check('the gear-citation sweep is queryable', Array.isArray(blocks) && blocks.length === 3,
    cleanErr(sweep.stderr || sweep.stdout));

  if (Array.isArray(blocks) && blocks.length === 3) {
    const sweepClasses = blocks[0].results || [];
    const known = new Set((blocks[1].results || []).map((r) => String(r.slug).toLowerCase()));
    for (const r of blocks[2].results || []) known.add(String(r.from_key).toLowerCase());

    const unparsed = [];
    const unresolved = [];
    const danglingWith = [];
    let cited = 0;
    let withLists = 0;
    for (const c of sweepClasses) {
      const p = parseClassMarkdown(c.markdown);
      if (!p.ok) { unparsed.push(c.class_id); continue; }
      for (const slug of referencedGear(p.data)) {
        cited++;
        if (!known.has(String(slug).toLowerCase())) unresolved.push(`${c.class_id} -> ${slug}`);
      }
      // A `with` list names OTHER skills this class grants - the Gunfighter
      // takes W.P. Sharpshooting once per weapon, and the weapons are grants of
      // its own. Naming one it does not grant would put a weapon on the sheet
      // the character never had. BOOK-INGEST-AUDIT.md F49.
      const occSkills = p.data.skills?.occ_skills || [];
      const grantedNames = new Set(occSkills
        .filter((e) => e && typeof e.name === 'string')
        .map((e) => e.name.trim().toLowerCase()));
      for (const e of occSkills) {
        if (!Array.isArray(e?.with)) continue;
        withLists++;
        for (const n of e.with) {
          if (!grantedNames.has(String(n).trim().toLowerCase())) {
            danglingWith.push(`${c.class_id}: ${e.name} is paired with ${n}, which the class does not grant`);
          }
        }
      }
    }
    check('every published class in a rebuilt database parses',
      unparsed.length === 0, unparsed.join(', '));
    check('every gear slug a rebuilt class references resolves, choice lists included',
      unresolved.length === 0, unresolved.slice(0, 10).join('; '));
    check('and the sweep actually looked at some',
      sweepClasses.length > 100 && cited > 500,
      `${sweepClasses.length} classes, ${cited} citations`);
    // The pairing must reference grants the class actually has, or the sheet
    // shows a weapon the character never took. Both directions are checked:
    // no dangling name, AND the sweep found some lists to check.
    check('every paired-skill `with` names a skill the class grants',
      danglingWith.length === 0, danglingWith.slice(0, 6).join('; '));
    check('and the pairing sweep found some to check',
      withLists >= 3, `${withLists} with-list(s) seen`);

    // -- a declared COPY pair must still match ------------------------------
    // BOOK-INGEST-AUDIT.md F25. Some books define a class AS another class and
    // state nothing of their own: Triax printed 175 says of the Euro-Juicer
    // "create the character as usual", and RUE printed 118 says "Ley Line
    // Rifter Stats. Same as the Ley Line Walker." Nothing here composes one
    // class from another, so those are stored as full copies - and nothing
    // recorded that the two must stay identical, or compared them.
    //
    // What that cost, before this check existed: fix-pre-rue-class-audit.sql
    // applied seven related-skill category bonuses to the Ley Line Walker and
    // not to the Rifter, which had none at all; the Rifter was missing two
    // equipment entries the book grants it; and the Walker's small sacks were
    // a fixed 4 against the book's 1D4, where the Rifter was right. Three
    // divergences in one declared pair, none of them visible to anything that
    // ran. F25's own Confidence line said this had never happened.
    //
    // `except` lists the keys that legitimately differ, rather than an
    // allowlist of what to compare, so a block added to one row later and not
    // the other fails by DEFAULT. An allowlist would silently not cover it.
    // `tags` is a picker label - what a player looks for the class under - and
    // a copy is often a different thing to pick than its source: the Sky Knight
    // is a knight where the Lyn-Srial is a race, the Quorian Oneiromancer a
    // village priest where the Mystic is not. Like the name, it is the copy's
    // own, not a block the book makes it share.
    const NEVER_COMPARED = new Set([
      'id', 'name', 'source_book', 'extraction_notes', 'copy_of',
      'lore', 'gm_notes', 'sections', 'tags',
    ]);
    const parsedById = new Map();
    for (const c of sweepClasses) {
      const p = parseClassMarkdown(c.markdown);
      if (p.ok) parsedById.set(c.class_id, p.data);
    }
    const copyProblems = [];
    let copyPairs = 0;
    let copyKeys = 0;
    for (const [id, data] of parsedById) {
      const decl = data.copy_of;
      if (!decl) continue;
      copyPairs++;
      const baseId = (decl && typeof decl === 'object') ? decl.class : decl;
      const except = new Set((decl && typeof decl === 'object' && Array.isArray(decl.except))
        ? decl.except : []);
      const base = parsedById.get(baseId);
      if (!base) {
        copyProblems.push(`${id}: copy_of names "${baseId}", which is not a published class here`);
        continue;
      }
      const keys = [...new Set([...Object.keys(data), ...Object.keys(base)])]
        .filter((k) => !NEVER_COMPARED.has(k) && !except.has(k)).sort();
      for (const k of keys) {
        copyKeys++;
        if (JSON.stringify(data[k]) !== JSON.stringify(base[k])) {
          copyProblems.push(`${id} vs ${baseId}: ${k} differs`);
        }
      }
      // A stale `except` is its own defect: it names a key the two now agree
      // on, so it hides nothing today and will go on hiding nothing after
      // someone makes them disagree. That is exactly how the Rifter's category
      // bonuses would have been re-hidden.
      for (const k of except) {
        if (NEVER_COMPARED.has(k)) {
          copyProblems.push(`${id} vs ${baseId}: except lists "${k}", which is never compared anyway`);
        } else if (JSON.stringify(data[k]) === JSON.stringify(base[k])) {
          copyProblems.push(`${id} vs ${baseId}: except lists "${k}", but the two agree on it`);
        }
      }
    }
    check('every declared copy pair still matches outside its except list',
      copyProblems.length === 0, copyProblems.slice(0, 8).join('; '));
    // A floor, not a count: the invariant passing because it found no pairs is
    // the failure mode this whole check exists to avoid.
    check('and the copy sweep examined the pairs it should',
      copyPairs >= 11 && copyKeys >= 80,
      `${copyPairs} pairs, ${copyKeys} keys compared`);
  }
}

// ---------- a spell against the row it retells ----------
// BOOK-INGEST-AUDIT F26. smoke.mjs pins the COMPARISON against fixtures; this
// runs it over the rows a clean rebuild actually produces, which is the half
// that catches a real edit. `drift-check` cannot do it - it compares a row to
// its cited page, and both rows of a retelling cite pages that agree with them.
{
  const spellRows = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
    '--command', `"SELECT name, level, ppe, range, duration, saving_throw, area_of_effect, description, same_spell_as FROM spells WHERE same_spell_as IS NOT NULL OR name IN (SELECT same_spell_as FROM spells WHERE same_spell_as IS NOT NULL)"`]);
  let rows = null;
  let err = '';
  try {
    const out = spellRows.stdout || '';
    for (let at = out.indexOf('['); at >= 0 && !rows; at = out.indexOf('[', at + 1)) {
      try {
        const v = JSON.parse(out.slice(at));
        if (Array.isArray(v)) rows = v.flatMap((b) => b.results || []);
      } catch { /* not the array; keep looking */ }
    }
    if (!rows) throw new Error(cleanErr(spellRows.stderr || out));
  } catch (e) { err = e.message; }

  const byName = new Map((rows || []).map((r) => [r.name, r]));
  const links = (rows || []).filter((r) => r.same_spell_as);
  // A floor, not a count. The invariant passing because it found no pairs is
  // the failure this check exists to avoid, and it is exactly what a rebuild
  // that silently dropped the data script would look like.
  check('the retelling links survive a clean rebuild', links.length >= 6,
    err || `${links.length} linked rows`);

  const problems = [];
  for (const r of links) {
    const target = byName.get(r.same_spell_as);
    if (!target) { problems.push(`${r.name} -> ${r.same_spell_as}: target missing`); continue; }
    for (const p of comparePair(r, target)) problems.push(`${r.name} -> ${r.same_spell_as}: ${p}`);
  }
  check('and every linked pair still agrees with the row it retells',
    problems.length === 0, problems.slice(0, 6).join('; '));

  // The same-named pairs that are DIFFERENT spells must stay unlinked. Linking
  // one would make the check above start failing, which is the point - this
  // list is the belt to that braces, naming the pairs somebody has already
  // looked at and ruled on, so a later session does not re-litigate them from
  // the name alone. No count is quoted here: it grows every time a book lands.
  //
  // The Living Fire six were added 2026-09-12, and they are the case the list
  // is for. That batch was first written with its links chosen BY NAME and this
  // check refused the merge; the judgement belongs to
  // scripts/same-spell-lib.mjs, which rejects six of the fourteen candidates on
  // mechanics - a range that covers one more person, a per-level bonus the
  // established row does not have, a saving throw on one side only.
  const mustNotLink = ['Ocean: Calm Waters', 'Ocean: Ride the Waves',
    'Ocean: Float on Water', 'Ocean: Water Seal', 'Dolphin: Sonic Blast',
    'Living Fire: Cloud of Smoke', 'Living Fire: Extinguish Fire',
    'Living Fire: Impervious to Fire', 'Living Fire: Fire Ball',
    'Living Fire: Ballistic Fire', 'Living Fire: Fire Gout',
    'Bad Medicine: Poison Touch'];
  const wronglyLinked = links.filter((r) => mustNotLink.includes(r.name)).map((r) => r.name);
  check('and the pairs that only share a NAME are not linked',
    wronglyLinked.length === 0, wronglyLinked.join(', '));
}
}
