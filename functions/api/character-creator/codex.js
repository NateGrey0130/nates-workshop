// GET /api/character-creator/codex?section=<name> — one catalog, WITH the text
// and the stat block that say what a thing is.
//
// Eight sections: `spells`, `psionics`, `gear`, `vehicles`, since UI-AUDIT F48
// `skills` and `classes`, and since docs/plans/22-codex-powers-and-talents.md
// `talents` and `super-abilities` - the last with a ninth route beside it,
// `super-ability`, for the reason under ONE SECTION CROSSED THE LINE below -
// `notables`, the named people the books stat (migration 072), and
// `creatures`, the species they stat (migration 074), and `bio-e`, Splicers'
// Bio-E enhancements (migration 101).
//
// The second half of docs/plans/20-power-descriptions.md, widened to the two
// catalogs that had no reader at all. The first half put a held power's
// description on the sheet; this is for everything a character does NOT hold —
// reading up before a level-up, deciding what to buy, settling what a spell
// does at a table when nobody holds it, and looking at a robot.
//
// A separate endpoint rather than widening `catalogs`, and that IS the design:
// `catalogs` is the boot payload for the wizard and the sheet, 25.1KB gzipped
// on every load of both. Here the same bytes are paid once, by somebody who
// went looking, and the validator below turns the second visit into a 304.
//
// ── WHY THE SECTION PARAMETER EXISTS, AND IS REQUIRED ──
//
// This route used to serve spells and psionics together in one response, which
// was right when those were the only two. Measured on production 2026-09-08,
// serialised exactly as returned and gzipped at level 6:
//
//   gear, full projection                155.2 KB gzip   (740.1 KB raw)
//   vehicles + locations + weapons       106.8 KB gzip   (564.3 KB raw)
//   all four in one response             261.2 KB gzip
//   (the whole boot payload, for scale)   25.1 KB gzip
//
// One response carrying everything is a 261 KB fetch before the page paints, on
// a phone at a table, to show somebody one spell. So a section is fetched when
// its tab is first opened and not before.
//
// `section` is REQUIRED rather than defaulting to the old spells+psionics body.
// A default would be a second contract to keep working, and this site has one
// client. A missing or unknown section is a 400 naming every section there is
// (it prints the keys of SECTIONS, so that list cannot go stale the way a count
// written here did), which is a better failure than silently serving the wrong
// catalog.
//
// LIST-THEN-DETAIL WAS CONSIDERED AND REJECTED for `vehicles`: sending the 127
// vessels alone is 37.6 KB and fetching each one's locations and weapons on
// expansion would save 69 KB on a fetch that happens once per page life, at the
// cost of a round trip per expansion. Plan 20 explicitly valued "no round trip
// on a bad connection". Revisit if any one section passes ~250 KB gzipped.
//
// ── ONE SECTION CROSSED THE LINE, AND IT IS LIST-THEN-DETAIL ──
//
// Super abilities, measured on production 2026-09-17, same method as above:
//
//   364 rows with their descriptions     323.4 KB gzip   (1,050.9 KB raw)
//   the same rows without `description`    5.6 KB gzip
//   one description                        median 2,118 characters, longest 13,369
//
// That is more than the four sections above cost TOGETHER, for a catalog whose
// rows mostly have no stat block at all - the text is the entry. So
// `super-abilities` sends the list with no description, and `super-ability`
// sends ONE row's text when the page opens it. A round trip per expansion is
// the price, paid by the one catalog that crosses the line and by no other;
// plan 22 has the alternatives that were rejected (send it all, a 400-character
// excerpt, split by tier).
//
// A separate endpoint rather than the catalog editor's routes, too:
// `catalogs/rows` is `requireAdmin` at every method because it WRITES, and
// unlocking it for reading would put an editor's shape — duplicate review,
// redirect lists, an audit panel — in front of a player who wanted to look up
// Fire Bolt. This route only reads, and answers any authenticated friend.

import { getUserEmail, unauthorized, json } from './_lib/auth.js';
import { jsonWithEtag } from './_lib/etag.js';
import { loadPublished } from './_lib/class-store.js';
import { SKILL_BASE_COLUMNS } from '../../../apps/character-creator/js/skill-base.js';
import { bookLookup } from '../../../apps/character-creator/js/book-title.js';
import { BOOKS, NOT_BOOKS } from '../../../apps/character-creator/js/book-registry.js';

// WHICH BOOK EACH ROW IS FROM, as a registry slug the page can filter on.
//
// Every table cites its book as free text with a page on the end ("Rifts World
// Book 3: England p.42"), so two rows from one book rarely carry the same
// string and the page cannot group on it. The registry (scripts/books.json,
// reaching this runtime as js/book-registry.js) knows every spelling, so the
// slug is resolved HERE and travels as `book` on every row of every list
// section: null for a blank citation, a provenance marker that is not a book,
// and a spelling the registry has never heard of. `source_book` still travels
// beside it, because that is what a reader is shown.
//
// One lookup for the life of the isolate. The registry is part of the deploy,
// so an answer cannot go stale, and each distinct citation is resolved once
// however many rows and requests carry it.
const bookOf = bookLookup(BOOKS, NOT_BOOKS);
const withBook = (rows) => (rows || []).map((r) => ({ ...r, book: bookOf(r.source_book) }));

// Every book, for the page's Book menu: the slug rows carry and the title a
// reader knows it by. All of them, not only the ones with rows - the page
// lists the ones the open tab holds, and it has the rows to know.
const BOOK_LIST = Object.entries(BOOKS).map(([slug, b]) => ({ slug, title: b.title }));

// HOW MANY ENTRIES EACH BOOK HAS IN EACH TAB, for the `book-counts` section.
//
// The slug cannot be computed in SQL - it is the registry's answer to a free
// text citation - so SQL groups on the citation and the fold to slugs happens
// here, one bookOf per DISTINCT citation. Each query returns `b` (the
// citation) and either `n` (how many rows cite it) or `k` (one name citing
// it), and the key is the one `counts` uses for the tab's label:
//
//   - eight tabs list a row per row, so their figure is rows per citation;
//   - Gear and Vessels list one entry per NAME (apps/codex/name-groups.js), so
//     theirs is distinct names per book. Two citations of one book differ by
//     page, so the names are counted after the fold, in a Set per slug - a
//     count(DISTINCT) per citation would count "p.12" and "p.40" of one book
//     as two entries. A name two BOOKS print counts under each, which is what
//     the tab lists under each, so these two do not sum to `gear_names`;
//   - Classes are published, undeleted rows, as `counts.classes` is. The book
//     is a line of the frontmatter, cut out in SQL so this never loads
//     or parses the markdown (loadPublished would, all 12.8 MB of it). Both
//     steps are MATERIALIZED because SQLite otherwise re-reads the markdown
//     for every mention of the cut: measured on the local build 2026-12-18,
//     977 classes, 57.6 ms flattened against 14.7 ms. Only the first
//     CLASS_HEAD characters are read; the line starts at character 789 at the
//     latest, and a class whose line sat further down would be counted under
//     NO_BOOK, which regression.mjs would show against the section's rows.
//
// A row with no book - blank, a marker that is not a book, a spelling the
// registry does not know - is counted under NO_BOOK, the page's own word for
// "No book recorded" in the Book menu and in `?book=`.
const NO_BOOK = '-';
const CLASS_HEAD = 2000;

// Splicers' eleven Bio-E groups, in the order the book prints them (77-107)
// and schema.sql's CHECK lists them. The `bio-e` section sorts by this.
const BIO_E_GROUPS = ['sensory', 'defense', 'anatomical', 'limb', 'legs', 'flight',
  'tail', 'melee', 'ranged', 'light-cell', 'ranged-upgrade'];
const rowsPerCitation = (table) => `SELECT source_book AS b, count(*) AS n FROM ${table} GROUP BY 1`;
const namesPerCitation = (table) => `SELECT source_book AS b, lower(trim(name)) AS k FROM ${table} GROUP BY 1, 2`;
const BOOK_COUNT_QUERIES = [
  ['spells', rowsPerCitation('spells')],
  ['psionics', rowsPerCitation('psionic_powers')],
  ['gear_names', namesPerCitation('gear')],
  ['vehicle_names', namesPerCitation('vehicles')],
  ['skills', rowsPerCitation('skills')],
  ['talents', rowsPerCitation('talents')],
  ['super-abilities', rowsPerCitation('super_abilities')],
  ['notables', rowsPerCitation('notable_npcs')],
  ['creatures', rowsPerCitation('creatures')],
  ['bio-e', rowsPerCitation('bio_e_items')],
  ['classes',
    `WITH head AS MATERIALIZED (
       SELECT substr(markdown, 1, ${CLASS_HEAD}) AS h FROM imported_classes
       WHERE status = 'published' AND deleted_at IS NULL),
     line AS MATERIALIZED (
       SELECT substr(h, nullif(instr(h, char(10) || 'source_book:'), 0) + 13, 240) AS l FROM head)
     SELECT substr(l, 1, instr(l || char(10), char(10)) - 1) AS b, count(*) AS n
     FROM line GROUP BY 1`],
];

// A frontmatter value as the class parser reads one: trimmed, and out of its
// quotes when it was written in them.
const bareValue = (v) => (v == null ? v : String(v).trim().replace(/^(["'])(.*)\1$/, '$2'));

function bookCounts(rows) {
  const n = {};
  const names = {};
  for (const r of rows || []) {
    const slug = bookOf(bareValue(r.b)) || NO_BOOK;
    if (r.k != null) (names[slug] ||= new Set()).add(r.k);
    else n[slug] = (n[slug] || 0) + r.n;
  }
  for (const [slug, set] of Object.entries(names)) n[slug] = set.size;
  return n;
}

// A class's lore, trimmed to a reading excerpt (UI-AUDIT F48). The whole class
// markdown was ~750KB parsed on 2026-08-23 and the codex wants none of the
// mechanics - a player browsing classes wants what the thing IS, and the sheet
// and wizard already carry everything else. Markdown emphasis is stripped
// because the codex prints text, and a paragraph boundary is preferred to a
// mid-word cut.
function loreExcerpt(text, max = 700) {
  if (!text) return null;
  const plain = String(text).replace(/[*_#>`]/g, '').replace(/\s+/g, ' ').trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max);
  const stop = cut.lastIndexOf('. ');
  return (stop > max * 0.6 ? cut.slice(0, stop + 1) : cut.replace(/\s+\S*$/, '')) + ' …';
}

// WHICH CLASSES CAN LEARN FROM EACH SPELL TRADITION, as { slug: [class names] }.
//
// Two ways in, and reading only the first would leave most traditions saying
// nobody can learn them. A class states `magic.spell_traditions_allowed` when a
// LEVEL-GATED pick may reach a tradition (BOOK-INGEST-AUDIT F57) - the Ocean
// Wizard, the Tattooed Man. But the Warlocks, the Necromancer and the shamans
// NAME their spells instead, in whichever of the magic block's list shapes the
// book suited: a starting `from`, a schedule entry's `from`, `spell_lists`,
// `spells_per_level_from`, spells granted outright. So every string anywhere in
// the block is compared with the tradition spells' names, which covers each
// shape and the next one someone adds. A string that is not a spell name - a
// note, a level rule - matches nothing and costs nothing.
function traditionClasses(spells, classes) {
  const tradOf = new Map();
  for (const s of spells) if (s.tradition) tradOf.set(String(s.name).toLowerCase(), String(s.tradition).toLowerCase());
  const out = {};
  const add = (t, name) => { (out[t] ||= new Set()).add(name); };
  const walk = (v, hit) => {
    if (typeof v === 'string') { const t = tradOf.get(v.trim().toLowerCase()); if (t) hit(t); }
    else if (Array.isArray(v)) v.forEach((x) => walk(x, hit));
    else if (v && typeof v === 'object') Object.values(v).forEach((x) => walk(x, hit));
  };
  for (const c of classes) {
    const magic = c.magic;
    if (!magic || typeof magic !== 'object') continue;
    const allowed = Array.isArray(magic.spell_traditions_allowed) ? magic.spell_traditions_allowed : [];
    for (const t of allowed) if (typeof t === 'string' && t.trim()) add(t.trim().toLowerCase(), c.name);
    walk(magic, (t) => add(t, c.name));
  }
  return Object.fromEntries(Object.entries(out).map(([t, names]) =>
    [t, [...names].sort((a, b) => a.localeCompare(b))]));
}

// The whole printed entry, not the trimmed projection `catalogs` sends: a codex
// that omitted range or duration would send you back to the book, which is the
// errand it exists to save. `variant_note` rides along because an older book's
// number is kept rather than discarded, and a reader comparing against their own
// copy needs to see which one this is.
const SECTIONS = {
  // How big each catalog is, and nothing else. ~120 bytes.
  //
  // It exists because lazy sections cost the tab bar its counts: the page used
  // to hold both catalogs, so it could label the tabs from what it had. Now it
  // holds none until you click one, and a tab bar that fills its numbers in as
  // you visit tabs reads like a page still loading. One tiny fetch on open
  // keeps the labels honest and complete from the first paint, and it is one
  // COUNT(*) per tab rather than another catalog.
  //
  // `gear_names` is what the Gear TAB shows. The page lists one entry per
  // name and puts every book that prints it inside (apps/codex/name-groups.js),
  // so the row count would promise 780 more lines than the tab holds. `gear`
  // stays the row count, which is what the section serves. `vehicle_names` is
  // the same for the Vessels tab.
  index: async (env) => ({
    counts: (await env.DB.prepare(
      `SELECT (SELECT count(*) FROM spells)         AS spells,
              (SELECT count(*) FROM psionic_powers) AS psionics,
              (SELECT count(*) FROM gear)           AS gear,
              (SELECT count(DISTINCT lower(trim(name))) FROM gear) AS gear_names,
              (SELECT count(*) FROM vehicles)       AS vehicles,
              (SELECT count(DISTINCT lower(trim(name))) FROM vehicles) AS vehicle_names,
              (SELECT count(*) FROM skills)         AS skills,
              (SELECT count(*) FROM talents)        AS talents,
              (SELECT count(*) FROM super_abilities) AS "super-abilities",
              (SELECT count(*) FROM notable_npcs)   AS notables,
              (SELECT count(*) FROM creatures)      AS creatures,
              (SELECT count(*) FROM bio_e_items)    AS "bio-e",
              (SELECT count(*) FROM imported_classes
                 WHERE status = 'published' AND deleted_at IS NULL) AS classes`
    ).first()),
    books: BOOK_LIST,
  }),

  // The index's numbers for ONE book at a time: per tab, { book slug: count },
  // keyed as `counts` is for the tab's label (so `gear_names`, not `gear`).
  // With a book picked the page labels every tab with that book's figure and
  // dims the tabs holding nothing from it, before any of them is opened.
  //
  // ITS OWN SECTION, NOT PART OF `index`, because of what it costs. Measured
  // on the local server 2026-12-18 (median of ten warm requests; gzip -6):
  //
  //   index, as it was                    24.1 ms    1,681 bytes gzip
  //   index carrying these numbers        78.8 ms    3,194 bytes gzip
  //
  // The index is the first thing every Codex open waits on, and most opens
  // never pick a book. So the page asks for this once, when a book is first
  // picked or the address arrives with one, and `index` is unchanged.
  // One batch, so the eleven queries are one trip to the database.
  'book-counts': async (env) => {
    const grouped = await env.DB.batch(BOOK_COUNT_QUERIES.map(([, sql]) => env.DB.prepare(sql)));
    return {
      'book-counts': Object.fromEntries(
        BOOK_COUNT_QUERIES.map(([key], i) => [key, bookCounts(grouped[i].results)])),
    };
  },

  // Every vessel's name and class, and nothing else. ~10 KB against the 106.8 KB
  // the full `vehicles` section cost when this was written (2026-09-09).
  //
  // This is what a PICKER needs, and it is the same split `/items` already makes
  // for gear: the catalog's names for choosing from, the stat block only where
  // something renders one. The sheet's "add a vessel" control fetches this; it
  // has no use for the location rows and weapon systems (1,238 and 635 that
  // day) to put names (127 that day) in a dropdown, and on a phone at a table
  // that difference is the feature.
  'vehicles-index': async (env) => ({
    'vehicles-index': withBook((await env.DB.prepare(
      `SELECT slug, name, vehicle_class, system, source_book
       FROM vehicles ORDER BY name`
    ).all()).results),
  }),

  // `tradition` folds a tradition's spells under a heading of their own (the
  // codex page's traditions.js; this route does not load it), and `traditions` names, per
  // tradition, the published classes that can learn from it - which is what
  // that heading says under its name.
  spells: async (env) => {
    const spells = withBook((await env.DB.prepare(
      `SELECT name, level, ppe, ppe_note, variant_note, range, duration, damage,
              saving_throw, area_of_effect, casting_time, description, system, source_book,
              tradition
       FROM spells ORDER BY level, name`
    ).all()).results);
    const { classes } = await loadPublished(env);
    return { spells, traditions: traditionClasses(spells, classes) };
  },

  psionics: async (env) => ({
    psionics: withBook((await env.DB.prepare(
      `SELECT name, category, isp, isp_note, variant_note, min_tier, range, duration,
              saving_throw, description, system, source_book
       FROM psionic_powers ORDER BY category, name`
    ).all()).results),
  }),

  // `slug` rather than `id` is the key here for the same reason inventory holds
  // one: an id is insertion order and means nothing in another database.
  // `is_mega_damage` travels structured rather than being read back out of the
  // damage string, which is the distinction that matters most in Rifts.
  // `vehicle_slug` and the vessel's NAME both travel, because a slug is not a
  // name: a row rendering "ng-jk1-juicer-killer-power-armor" is worse than one
  // rendering nothing, since it looks like a name and is not - the same
  // argument sheet.js's enchantBySlug makes about an unresolved slug. The join
  // is a LEFT one and `vessel_name` comes back NULL for a pointer whose vessel
  // a later book session has not imported yet, which is a state migration 053
  // deliberately allows, so the renderer must handle it.
  gear: async (env) => ({
    gear: withBook((await env.DB.prepare(
      `SELECT gear.slug, gear.name, gear.category, gear.system, gear.weight_lbs,
              gear.cost, gear.cost_note, gear.damage, gear.is_mega_damage,
              gear.range, gear.payload, gear.rate_of_fire, gear.ar, gear.sdc,
              gear.mdc, gear.description, gear.source_book, gear.vehicle_slug,
              vehicles.name AS vessel_name
       FROM gear LEFT JOIN vehicles ON vehicles.slug = gear.vehicle_slug
       ORDER BY gear.category, gear.name`
    ).all()).results),
  }),

  // Skills, as the catalogs route projects them (UI-AUDIT F48), less the
  // bonuses a picker needs and a reader does not. `systems` is a JSON list,
  // NULL meaning both; the codex filters on a single `system`, so one listed
  // system becomes that system and anything else reads as unrestricted - the
  // same way a NULL system reads everywhere else in this route. Skills carry no
  // description; the catalog has never held one.
  skills: async (env) => ({
    skills: withBook((await env.DB.prepare(
      `SELECT ${SKILL_BASE_COLUMNS}, systems, source_book
       FROM skills ORDER BY category, name`
    ).all()).results.map(({ systems, ...s }) => {
      let list = null;
      try { list = systems ? JSON.parse(systems) : null; } catch { list = null; }
      return { ...s, system: Array.isArray(list) && list.length === 1 ? list[0] : null };
    })),
  }),

  // Every published class, as a SUMMARY: what it is, which system and book, and
  // an excerpt of its lore (UI-AUDIT F48). Parsed through the same cache the
  // classes route uses, so this costs no second parse on a warm isolate. A
  // class could until now be read only inside the wizard, where selecting one
  // started a draft.
  classes: async (env) => {
    const { classes } = await loadPublished(env);
    return {
      classes: withBook(classes.map((c) => ({
        slug: c.id, name: c.name, category: c.category, system: c.system,
        source_book: c.source_book, description: loreExcerpt(c.lore),
      }))).sort((a, b) => String(a.name).localeCompare(String(b.name))),
    };
  },

  // Nightbane Talents, whole (plan 22). BOTH costs travel, for the reason the
  // table exists at all (migration 063): a Talent is paid for once to HAVE and
  // again every time it is USED, and a reader shown one number is shown the
  // wrong one. The gates - level, form, prerequisite - come too, because a
  // player reading ahead wants to know whether they can take it yet.
  //
  // Sent with its descriptions, unlike the section plan 22 adds after it: 25
  // rows carry 23.6 KB of text (production, 2026-09-17), which is well inside
  // what every other section here already pays on tab open.
  talents: async (env) => ({
    talents: withBook((await env.DB.prepare(
      `SELECT name, tier, acquire_ppe, ppe, ppe_note, min_character_level,
              form_required, prerequisite, range, duration, saving_throw,
              description, variant_note, system, source_book
       FROM talents ORDER BY tier, name`
    ).all()).results),
  }),

  // Heroes Unlimited super abilities, as a LIST (plan 22 D1): every column but
  // the description. `has_text` stands in for it so the page can still say
  // "N with text" and can tell "not imported yet" from "not fetched yet" without
  // asking. The key is the tab's id, hyphen and all, because the page reads
  // `res[id]` and `counts[id]` and a second spelling would be a second contract.
  'super-abilities': async (env) => ({
    'super-abilities': withBook((await env.DB.prepare(
      `SELECT name, tier, range, duration, damage, saving_throw, variant_note,
              system, source_book,
              (description IS NOT NULL AND trim(description) <> '') AS has_text
       FROM super_abilities ORDER BY tier, name`
    ).all()).results),
  }),

  // ONE super ability's text, fetched when its row is opened.
  //
  // Looked up by `name`, which is UNIQUE, and never by `id`: an id is insertion
  // order and means nothing in another database - the argument `gear` makes
  // about slugs above. A missing name is a 400 and an unknown one a 404, so the
  // page can tell a bad request from a row the catalog editor renamed under it.
  // The name rides in the BODY as well, which is what keeps two entries with
  // identical text from revalidating into each other through the body hash.
  'super-ability': async (env, params) => {
    const name = params.get('name');
    if (!name) return json({ error: 'A super ability is asked for by name: ?section=super-ability&name=<name>' }, 400);
    const row = await env.DB.prepare(
      'SELECT name, description FROM super_abilities WHERE name = ?'
    ).bind(name).first();
    if (!row) return json({ error: 'No super ability by that name' }, 404);
    return { 'super-ability': row };
  },

  // THREE tables, because a vessel is not a row: M.D.C. arrives BY LOCATION and
  // weapon systems arrive as a numbered list. They are NESTED into their vessel
  // here rather than sent as three flat arrays — it is smaller (1,873 repeated
  // `vehicle_slug` values do not travel) and it is the shape a renderer wants,
  // so no client has to re-implement the grouping.
  // The named people the books stat (migration 072), each with the attacks its
  // stat block lists (stat_attacks, migration 073) folded in, in printed order.
  // Small - one row per person a book names - so the whole stat block travels
  // and there is no list/detail split. The JSON columns are decoded here so the
  // client does not have to know they were ever text.
  notables: async (env) => {
    const [rows, attacks] = await Promise.all([
      env.DB.prepare('SELECT * FROM notable_npcs ORDER BY name').all(),
      env.DB.prepare(
        `SELECT owner_slug, name, damage, is_mega_damage, range, note
         FROM stat_attacks WHERE owner_kind = 'notable_npc' ORDER BY owner_slug, sort, id`
      ).all(),
    ]);
    const parse = (v, fallback) => { try { return v ? JSON.parse(v) : fallback; } catch { return fallback; } };
    const bySlug = new Map((rows.results || []).map((r) => [r.slug, {
      ...r, attributes: parse(r.attributes, {}), combat: parse(r.combat, {}),
      skills: parse(r.skills, []), attacks: [],
    }]));
    for (const a of attacks.results || []) {
      const { owner_slug, ...rest } = a;
      bySlug.get(owner_slug)?.attacks.push(rest);
    }
    return { notables: withBook([...bySlug.values()]) };
  },

  // The species the books stat (migration 074), shaped as `notables` is: the
  // whole stat block with its attacks folded in. `attributes` holds FORMULAS
  // ("2D6", "N/A") here, not numbers - the individual a campaign places is
  // rolled from them by campaigns/:id/npcs/from-creature.
  // `locations` is S.D.C. and M.D.C. by location (creature_locations, migration
  // 095), formulas too, in printed order: `ordinal` is spent by the ORDER BY
  // and dropped, as vehicles' is. A part with no ordinal sorts after the rest.
  creatures: async (env) => {
    const [rows, attacks, locations] = await Promise.all([
      env.DB.prepare('SELECT * FROM creatures ORDER BY name').all(),
      env.DB.prepare(
        `SELECT owner_slug, name, damage, is_mega_damage, range, note
         FROM stat_attacks WHERE owner_kind = 'creature' ORDER BY owner_slug, sort, id`
      ).all(),
      env.DB.prepare(
        `SELECT creature_slug, location, sdc, mdc, note FROM creature_locations
         ORDER BY creature_slug, ordinal IS NULL, ordinal, id`
      ).all(),
    ]);
    const parse = (v, fallback) => { try { return v ? JSON.parse(v) : fallback; } catch { return fallback; } };
    const bySlug = new Map((rows.results || []).map((r) => [r.slug, {
      ...r, attributes: parse(r.attributes, {}), combat: parse(r.combat, {}), attacks: [], locations: [],
    }]));
    for (const a of attacks.results || []) {
      const { owner_slug, ...rest } = a;
      bySlug.get(owner_slug)?.attacks.push(rest);
    }
    for (const l of locations.results || []) {
      const { creature_slug, ...rest } = l;
      bySlug.get(creature_slug)?.locations.push(rest);
    }
    return { creatures: withBook([...bySlug.values()]) };
  },

  // Splicers' Bio-E enhancements (migration 101), the points-buy a construct is
  // built from, shown before any builder offers them (Splicers survey Q2,
  // 2026-12-20; not taken: waiting for the builder). Small - 135 rows in the
  // whole book - so the text travels with the list, as talents' does.
  //
  // IN THE BOOK'S GROUP ORDER, not the alphabet's: BIO_E_GROUPS is the order
  // the groups are printed in (77-107), which is also the CHECK's order in
  // schema.sql, and a reader comparing against the book turns pages that way.
  // A group this list does not know sorts last rather than vanishing.
  //
  // `requires` and `replaces` are SLUGS in the table, and travel as NAMES here
  // for the reason `gear` gives about vessel_name: a slug looks like a name and
  // is not. A slug no row holds comes back as `{ slug, name: null }` so the page
  // can say so honestly. The other JSON columns are decoded, as notables' are.
  // `system` is put on because the table has no column for it and every row is
  // Splicers': the Codex's system menu then files them where they belong.
  'bio-e': async (env) => {
    const rows = (await env.DB.prepare(
      `SELECT slug, name, grp, cost, step_cost, cap, unit, constructs, metabolisms,
              requires, replaces, damage, effects, description, source_book, page
       FROM bio_e_items ORDER BY name`
    ).all()).results || [];
    const parse = (v, fallback) => { try { return v ? JSON.parse(v) : fallback; } catch { return fallback; } };
    const nameOf = new Map(rows.map((r) => [r.slug, r.name]));
    const named = (slug) => ({ slug, name: nameOf.get(slug) ?? null });
    const at = (g) => { const i = BIO_E_GROUPS.indexOf(g); return i < 0 ? BIO_E_GROUPS.length : i; };
    return {
      'bio-e': withBook(rows.map((r) => {
        const requires = parse(r.requires, []);
        return {
          ...r, system: 'splicers',
          constructs: parse(r.constructs, null), metabolisms: parse(r.metabolisms, null),
          effects: parse(r.effects, null),
          requires: (Array.isArray(requires) ? requires : []).map(named),
          replaces: r.replaces ? named(r.replaces) : null,
        };
      }).sort((a, b) => at(a.grp) - at(b.grp))),
    };
  },

  vehicles: async (env) => {
    const [vehicles, locations, weapons] = await Promise.all([
      env.DB.prepare(
        // `is_mega_damage` TRAVELS WITH `mdc_main_body` AND IS NOT OPTIONAL.
        // The column name is not the unit (migration 062): a Heroes Unlimited
        // vehicle stores S.D.C. there, and one M.D.C. point absorbs a hundred
        // S.D.C. Sending the number without the flag hands a reader 1000 for a
        // Patton and no way to know it is not a Glitter Boy's 1000. `ar` comes
        // with it because it is the other half of what an S.D.C. book prints.
        `SELECT slug, name, system, vehicle_class, crew, passengers, speed_ground,
                speed_air, speed_water, dimensions, weight_tons, mdc_main_body,
                is_mega_damage, ar, cost, cost_note, description, source_book
         FROM vehicles ORDER BY name`
      ).all(),
      env.DB.prepare(
        `SELECT vehicle_slug, location, mdc, mdc_note
         FROM vehicle_locations ORDER BY vehicle_slug, ordinal`
      ).all(),
      env.DB.prepare(
        `SELECT vehicle_slug, ordinal, name, damage, is_mega_damage, range,
                rate_of_fire, payload, bonus, note
         FROM vehicle_weapons ORDER BY vehicle_slug, ordinal`
      ).all(),
    ]);

    // `ordinal` is dropped from locations on the way out because the ORDER BY
    // above has already spent it — the array order IS the printed order, which
    // is the whole reason that column exists. Weapons keep theirs: it is the
    // book's own numbering and gets rendered ("1. Rail Gun").
    //
    // A child row whose `vehicle_slug` matches no vessel is DROPPED rather than
    // collected into an orphan bucket. The foreign key makes that impossible in
    // a healthy database and the vessel scripts assert it after every import;
    // the `?.` is here so a broken one degrades to a missing location instead of
    // a 500 on every codex load.
    const byVessel = new Map(vehicles.results.map((v) => [v.slug, { ...v, locations: [], weapons: [] }]));
    for (const l of locations.results) {
      byVessel.get(l.vehicle_slug)?.locations.push({ location: l.location, mdc: l.mdc, mdc_note: l.mdc_note });
    }
    for (const w of weapons.results) {
      const { vehicle_slug, ...rest } = w;
      byVessel.get(vehicle_slug)?.weapons.push(rest);
    }
    return { vehicles: withBook([...byVessel.values()]) };
  },
};

export async function onRequestGet({ request, env }) {
  if (!getUserEmail(request)) return unauthorized();

  const params = new URL(request.url).searchParams;
  const section = params.get('section');
  if (!section || !Object.hasOwn(SECTIONS, section)) {
    return json({ error: 'Unknown codex section', sections: Object.keys(SECTIONS) }, 400);
  }

  // A section may answer with a Response of its own - `super-ability` does, for
  // a missing or unknown name. It is passed through unvalidated on purpose: an
  // error has no business being stored against an ETag.
  const result = await SECTIONS[section](env, params);
  if (result instanceof Response) return result;

  const body = JSON.stringify(result);

  // Same validator as /catalogs, and for the same reason: a hash of the body,
  // because no catalog table has a timestamp column and the editor's PATCH
  // changes a description in place without moving a count or a max id. See
  // catalogs.js, which carries the long version of this argument.
  //
  // THE SECTION IS IN THE TAG. Without it, two sections that serialised
  // identically would falsely 304 into each other — and an empty catalog on a
  // fresh database is exactly that case, `{"gear":[]}` differing from
  // `{"spells":[]}` only by luck of the key name.
  return jsonWithEtag(request, body, `codex-${section}`);
}
