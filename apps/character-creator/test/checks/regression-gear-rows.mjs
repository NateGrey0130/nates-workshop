// The gear rows a clean build holds: armour S.D.C., the finished magic items,
// the armour table and its duplicates, and no live row on a key a redirect retired.
//
// Part of regression.mjs step [7/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

export async function gearRowChecks({ check, wrangler, cleanErr, state }) {
// ---------- gear.sdc ----------
// The book calls A.R. and S.D.C. the TWO attributes of armour (printed 270),
// and the rules spend the second: damage subtracts from it, at half S.D.C. the
// A.R. drops two points. It lived in free-text `description` until migration
// 034, where no arithmetic could reach it.
//
// `/items` projects only the fields the pickers render, so this asks the
// scratch database - the same way the redirect check does.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
      '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((b) => b.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    throw new Error(cleanErr(r.stderr || out));
  };

  let rows = [];
  let err = '';
  try { rows = q('SELECT slug, category, system, ar, sdc, mdc, damage FROM gear'); }
  catch (e) { err = e.message; }
  check('gear is readable and has an sdc column', rows.length > 0, err || 'no rows');

  // The Types of Armor table, printed 270, plus the shield from printed 60.
  const BOOK = { 'soft-leather': 20, 'hard-leather': 30, 'studded-leather': 38,
    'chain-mail': 44, 'scale-mail': 75, 'small-shield': 30 };
  const wrong = Object.entries(BOOK)
    .map(([slug, want]) => [slug, want, rows.find((r) => r.slug === slug)?.sdc])
    .filter(([, want, got]) => got !== want);
  check('every Palladium armour row carries the S.D.C. its book prints',
    wrong.length === 0, wrong.map(([s, w, g]) => `${s} want ${w} got ${g}`).join(', '));

  const pfArmourEmpty = rows.filter((r) => r.category === 'armor'
    && r.system === 'palladium-fantasy' && r.sdc == null);
  check('and none of them is still empty', pfArmourEmpty.length === 0,
    pfArmourEmpty.map((r) => r.slug).join(', '));

  // A suit has one scale or the other. (A row that CONFLATES two products can
  // legitimately carry both - polarized goggles are 15 S.D.C. ordinary and
  // 1 M.D.C. high-impact - which is why this is scoped to armour.)
  const bothScales = rows.filter((r) => r.category === 'armor' && r.sdc != null && r.mdc != null);
  check('no armour row carries both an S.D.C. and an M.D.C.',
    bothScales.length === 0, bothScales.map((r) => r.slug).join(', '));

  // The trap this column invites. "Does 1D6 S.D.C." on a knife is DAMAGE, and a
  // regex over descriptions would file it as durability - a knife that can
  // absorb six points of punishment because it deals six.
  //
  // NAMED EXCEPTIONS, because a THROWN object legitimately has both: its own
  // structure, and what it does when it goes off. BOOK-INGEST-AUDIT.md F54.
  // Scoped the way the armour check above is scoped rather than relaxed - an
  // unlisted row still fails, so the knife case is untouched. Listed by SLUG
  // and not by category, because `weapon` is where the knife lives too; the
  // Palladium armour map twenty lines up is the same shape for the same reason.
  const SELF_SDC = new Set([
    // Rifts New West printed 209 gives both Wilk's grenades S.D.C. 20 and
    // A.R. 10 - the casing - but only the BEEHIVE also does dice damage. The
    // Blinder's damage reads "None; it blinds rather than injures", so it never
    // tripped the check and is deliberately NOT listed here. The narrowness
    // check below is what found that, on the first run after this list was
    // written.
    'wilk-s-beehive-laser-grenade',
    // Rifts Japan printed 119: the shikomi-zue's hidden blade does 1D8, and
    // the staff around it doubles as a fragile bo staff the book gives S.D.C.
    // 50. Durability of the object, printed as such.
    'shikomi-zue-rifts',
    // Rifts Japan printed 131: the AT-D52 bullet mine fires a 4D6 M.D. round,
    // and the plastic tube holding it has 20 S.D.C. of its own.
    'at-d52-bullet-anti-personnel-mine',
    // Revised Ninjas & Superspies printed 68: the Claw Hand is an artificial
    // hand that is itself the weapon. Its blade does 2D6, and the book gives
    // the hand A.R. 16 and S.D.C. 60.
    'claw-hand-attachment',
  ]);
  const damageAsSdc = rows.filter((r) => r.sdc != null && /\dD\d/.test(r.damage || '')
    && !SELF_SDC.has(r.slug));
  check('and no weapon was given its own damage as durability',
    damageAsSdc.length === 0, damageAsSdc.map((r) => `${r.slug} sdc=${r.sdc} damage=${r.damage}`).join(', '));

  // The allowance must stay NARROW, so it is checked in both directions: every
  // slug in it has to exist and has to actually carry both columns. A stale
  // name here would silently widen the check it is exempting.
  const staleExempt = [...SELF_SDC].filter((slug) => {
    const row = rows.find((r) => r.slug === slug);
    return !row || row.sdc == null || !/\dD\d/.test(row.damage || '');
  });
  check('and every named exception still needs to be one',
    staleExempt.length === 0, `no longer carries both: ${staleExempt.join(', ')}`);

  // The check that used to sit here asked whether the gear IMPORTER could write
  // this column. That importer is gone - gear rows are written by data script -
  // so the question it protected against is now answered by the rows themselves,
  // which the three checks above already read straight out of the database.
}

// ---------- the finished magic items ----------
// The other half of printed 249-267. The enchantments are what an alchemist
// puts INTO an object; these are the objects he sells finished.
//
// Written against the scratch database rather than /items, which projects only
// the fields the pickers render - cost_note, ar and sdc are not among them.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
      '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((b) => b.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    throw new Error(cleanErr(r.stderr || out));
  };
  const BOOK = 'Palladium Fantasy RPG p.249-267';
  let rows = [];
  let err = '';
  try {
    rows = q(`SELECT slug, name, category, cost, cost_note, ar, sdc, description FROM gear WHERE source_book = '${BOOK}'`);
  } catch (e) { err = e.message; }

  check('the magic items are in the gear catalog', rows.length === 175, err || `${rows.length} rows`);

  // The three finished suits are ARMOUR and carry the numbers the page prints.
  // Everything else is 'magic'.
  const suits = rows.filter((r) => r.category === 'armor');
  check('the three magic suits went in as armour', suits.length === 3,
    suits.map((r) => r.slug).join(', '));
  const SUIT = { 'cloak-of-armor': [14, 50], 'cloak-of-protection': [12, 50],
    'leather-of-iron': [15, 60] };
  const wrongSuit = Object.entries(SUIT).filter(([slug, [ar, sdc]]) => {
    const r = rows.find((x) => x.slug === slug);
    return !r || r.ar !== ar || r.sdc !== sdc;
  });
  check('and each with the A.R. and S.D.C. its page prints',
    wrongSuit.length === 0, wrongSuit.map(([s]) => s).join(', '));

  // A 'magic' row claiming armour numbers would be a row in the wrong category.
  const pretender = rows.filter((r) => r.category === 'magic' && (r.ar != null || r.sdc != null));
  check('and no magic row claims an armour rating', pretender.length === 0,
    pretender.map((r) => r.slug).join(', '));

  // Exactly one item in the book has no price: the Crystal Ball is "considered
  // priceless and sells for millions", and a number there would be invented.
  const unpriced = rows.filter((r) => r.cost == null);
  check('one item is priceless, and only one', unpriced.length === 1,
    unpriced.map((r) => r.slug).join(', '));
  check('and it is the crystal ball', unpriced[0]?.slug === 'crystal-ball',
    unpriced[0]?.slug);

  // The wrapped-range bug: "20,000-\n30,000" rejoins as 2,000,030,000 if the
  // de-hyphenation that fixes a broken WORD is let near a number. Both of the
  // rows it hit are pinned at the figure the page actually prints.
  const wrapped = { 'fright-wig': 20000, chasers: 2000 };
  const wrongWrap = Object.entries(wrapped)
    .filter(([slug, cost]) => rows.find((r) => r.slug === slug)?.cost !== cost);
  check('a price wrapped across a line kept its range',
    wrongWrap.length === 0, wrongWrap.map(([s]) => s).join(', '));
  const absurd = rows.filter((r) => r.cost > 10000000);
  check('and nothing costs more than ten million gold', absurd.length === 0,
    absurd.map((r) => `${r.slug}=${r.cost}`).join(', '));

  // A price the integer cannot hold keeps its wording. The book prices in
  // ranges far more often than in figures.
  const noted = rows.filter((r) => r.cost_note);
  check('most of them carry the wording a single integer cannot hold',
    noted.length > 60, `${noted.length} of ${rows.length}`);

  // Faerie foods are priced by BAND, which their own preamble states, and are
  // prefixed because the catalog already sells an ordinary goose.
  // `faerie-wings` is a magic COMPONENT at 20,000 gold, not a food, and it is
  // the reason this is not simply a prefix match.
  const faerie = rows.filter((r) => r.slug.startsWith('faerie-') && r.slug !== 'faerie-wings');
  check('the faerie foods are all prefixed', faerie.length === 28, `${faerie.length}`);
  const bands = new Set(faerie.map((r) => r.cost));
  check('and priced in the two bands the book gives, plus one override',
    bands.size === 3 && bands.has(500) && bands.has(2000) && bands.has(5000),
    [...bands].join(', '));

  // Nothing here may collide with gear that was already in the catalog.
  const all = q('SELECT slug, count(*) AS n FROM gear GROUP BY slug HAVING n > 1');
  check('no gear slug is duplicated', all.length === 0,
    all.map((r) => r.slug).join(', '));
}

// ---------- the armour table, and the duplicates ----------
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
      '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((b) => b.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    throw new Error(cleanErr(r.stderr || out));
  };

  // Printed 270 has SIXTEEN rows and the catalog held five, so a Palladium
  // character could buy leather, chain or scale and nothing else - no cloth,
  // no plate, and not one half suit.
  const pf = q("SELECT slug, name, ar, sdc, cost, weight_lbs FROM gear "
    + "WHERE system = 'palladium-fantasy' AND category = 'armor'");
  check('the Palladium armour catalog covers the whole table', pf.length >= 27,
    `${pf.length} rows`);

  // The five that were already there come from the same table as the fourteen
  // that arrived, so they are a check on the reading rather than just data.
  const TABLE = {
    'cloth-armor': [5, 6, 20], 'padded-armor': [8, 15, 50],
    'soft-leather': [10, 20, 75], 'hard-leather': [11, 30, 150],
    'studded-leather': [13, 38, 200], 'chain-mail': [14, 44, 280],
    'chain-mail-half': [9, 20, 170], 'double-mail': [15, 55, 340],
    'double-mail-half': [10, 28, 200], 'scale-mail': [15, 75, 650],
    'scale-mail-half': [11, 35, 300], 'splint-armor': [16, 82, 700],
    'splint-armor-half': [12, 40, 400], 'plate-and-chain': [15, 100, 800],
    'plate-armor': [17, 160, 1000], 'plate-armor-half': [14, 60, 450],
  };
  const wrong = Object.entries(TABLE).filter(([slug, [ar, sdc, cost]]) => {
    const r = pf.find((x) => x.slug === slug);
    return !r || r.ar !== ar || r.sdc !== sdc || r.cost !== cost;
  });
  check('and every row matches the A.R., S.D.C. and price the table prints',
    wrong.length === 0, wrong.map(([s2]) => s2).join(', '));

  // The three leather half suits are given in prose with no price, and a
  // number there would be invented.
  const halves = ['soft-leather-half', 'hard-leather-half', 'studded-leather-half']
    .map((sl) => pf.find((x) => x.slug === sl));
  check('the three leather half suits exist', halves.every(Boolean));
  check('and none of them invents a price the book withholds',
    halves.every((h) => h && h.cost == null),
    halves.map((h) => `${h?.slug}=${h?.cost}`).join(', '));

  // Scoped to the Palladium table's own system: a Rifts shield (Madhaven's
  // tw-barrier-shield, 2026-09-24) is not one of the five and made this six.
  const shields = q("SELECT slug, sdc, cost FROM gear WHERE slug LIKE '%shield%' "
    + "AND system = 'palladium-fantasy'");
  check('all five shields are in the catalog', shields.length === 5,
    shields.map((r) => r.slug).join(', '));

  // -- the duplicates ------------------------------------------------------
  const RETIRED = ['crusader-body-armor', 'gladiator-body-armor',
    'plastic-man-body-armor', 'urban-warrior-body-armor',
    'dead-boy-armor-ca-1-heavy', 'dead-boy-armor-ca-2-light',
    'dead-boy-armor-black-market'];
  const left = q(`SELECT slug FROM gear WHERE slug IN (${RETIRED.map((r) => `'${r}'`).join(', ')})`);
  check('the duplicated armour rows are gone', left.length === 0,
    left.map((r) => r.slug).join(', '));

  // Retired keys keep resolving. That is the whole contract of the table.
  const redir = q(`SELECT from_key FROM catalog_redirects WHERE catalog = 'gear' `
    + `AND from_key IN (${RETIRED.map((r) => `'${r}'`).join(', ')})`);
  check('and every one of them still resolves through a redirect',
    redir.length === RETIRED.length, `${redir.length} of ${RETIRED.length}`);

  // 'dead-boy-body-armor' pointed at a row that was retired here. A redirect
  // to a row that no longer exists is the one failure this table exists to
  // prevent, so it is checked over the WHOLE catalog and not just these seven.
  const dangling = q("SELECT r.from_key FROM catalog_redirects r WHERE r.catalog = 'gear' "
    + 'AND NOT EXISTS (SELECT 1 FROM gear g WHERE g.id = r.to_id)');
  check('no gear redirect points at a row that no longer exists',
    dangling.length === 0, dangling.map((r) => r.from_key).join(', '));

  // The black market price was a ROW; printed 261 puts it under "Features
  // Common to All Dead Boy Armor", so it belongs to both suits.
  const deadBoy = q("SELECT slug, cost_note FROM gear WHERE slug IN "
    + "('ca-1-heavy-dead-boy-armor', 'ca-2-light-dead-boy-armor')");
  check('both Dead Boy suits carry the black market price as a note',
    deadBoy.length === 2 && deadBoy.every((r) => /Black market/.test(r.cost_note || '')),
    JSON.stringify(deadBoy.map((r) => r.cost_note)));

  // Checked and found distinct - a rating in common is not a duplicate.
  const kept = q("SELECT slug FROM gear WHERE slug IN ('bushman-trooper', "
    + "'bushman-full-composite-environmental-body-armor', 'cyber-armor', "
    + "'huntsman-plate-padded-armor-non-environmental', "
    + "'juicer-assassin-plate-armor-non-environmental')");
  check('and the five that only look like duplicates are still there',
    kept.length === 5, kept.map((r) => r.slug).join(', '));
}

// ---------- a live catalog row on a RETIRED key ----------
// BOOK-INGEST-AUDIT.md F90. A key a redirect has retired is ABSENT FROM THE
// CATALOG AND STILL SPOKEN FOR, and every collision check in the ingest path
// reads only the table - an `INSERT OR IGNORE` sees the table's UNIQUE
// constraint and nothing else. So a new row can land on a retired key, and two
// things follow, neither of which announces itself:
//
//   * the redirect stops firing, because _lib/catalog.js consults redirects
//     only for keys it does NOT find - which silently defeats whatever the
//     redirect was filed to do;
//   * on a clean rebuild the file that retired the key usually sorts LATER, so
//     the new row is created and then deleted again, every build. That is how
//     `back-pack` reached production and left a rebuilt database one gear row
//     short, with only a pinned TOTAL to say so and no row named.
//
// The block above is the hand-maintained version of this, over seven slugs it
// lists by name. This is the same rule over every catalog.
//
// INNER JOIN ON THE TARGET, mirroring `redirectTarget`. _lib/catalog-redirects.js
// says it in so many words - "a dead redirect must not block anyone from
// reusing the key" - so a redirect whose target has itself been deleted must
// NOT make this fail. Every redirect in production has a live target today, so
// the join changes nothing now and keeps the check honest when it does not.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
      '--command', `"${sql}"`]);
    const out = r.stdout || '';
    let rows = null;
    for (let at = out.indexOf('['); at >= 0 && !rows; at = out.indexOf('[', at + 1)) {
      try {
        const results = JSON.parse(out.slice(at))?.[0]?.results;
        if (Array.isArray(results)) rows = results;
      } catch { /* a bracket in wrangler's own text: try the next one */ }
    }
    // A QUERY THAT FAILED IS NOT A QUERY THAT FOUND NOTHING. Both checks below
    // pass on an empty list, so a wrong table name, a locked database or a
    // truncated answer used to read as "no offenders". The SQL is in the label
    // because check() cuts a detail at 260 characters.
    check(`the redirect guard's query was answered: ${sql}`, r.status === 0 && rows !== null,
      `exit ${r.status}: ${(out.trim() || cleanErr(r.stderr)).slice(0, 200)}`);
    return rows || [];
  };

  // catalog key -> [table, unique column], mirroring js/catalog-fields.js.
  //
  // KEYED BY THE CATALOGS KEY, NOT THE TABLE NAME, and that is load-bearing:
  // `redirectStatements` is called with the CATALOGS key, so
  // `catalog_redirects.catalog` stores `superAbilities`, never
  // `super_abilities`. This map carried `super_abilities` until
  // BOOK-INGEST-AUDIT F100, which meant the first super-ability rename or merge
  // would have tripped the guard below - and, worse, the retired-key JOIN would
  // have matched no row and skipped super abilities in silence. It was latent
  // only because no super-ability redirect exists yet (production, 2026-09-16:
  // gear 25, psionics 6, skills 27, spells 8).
  //
  // `talents` was missing too - the ninth catalog, added to four other hand
  // lists in F76 and not to this one, which nothing knew was a fifth. The smoke
  // check `every catalog is in every hand-written catalog list` now reads this
  // map as text and fails if a CATALOGS key is absent.
  const CATALOGS = {
    gear: ['gear', 'slug'],
    skills: ['skills', 'name'],
    spells: ['spells', 'name'],
    psionics: ['psionic_powers', 'name'],
    enchantments: ['enchantments', 'slug'],
    vehicles: ['vehicles', 'slug'],
    totems: ['totems', 'slug'],
    superAbilities: ['super_abilities', 'name'],
    talents: ['talents', 'name'],
    martialArtPowers: ['martial_art_powers', 'name'],
    martialArtForms: ['martial_art_forms', 'name'],
    bioEItems: ['bio_e_items', 'slug'],
    namedSkillPrograms: ['named_skill_programs', 'name'],
    // Keyed on `key`, not `name`: a Morphus entry's name repeats across tables
    // (migration 068), so a retired name would match rows in other tables.
    morphus: ['morphus_characteristics', 'key'],
    notableNpcs: ['notable_npcs', 'slug'],
    creatures: ['creatures', 'slug'],
  };

  // A catalog the redirect table uses that this map does not know would be
  // skipped IN SILENCE, and a check that can stop covering something without
  // saying so is the shape regression.yml's own header refuses. Fail loudly.
  const used = q('SELECT DISTINCT catalog FROM catalog_redirects').map((r) => r.catalog);
  // This database is built from the repo, whose data scripts file redirects, so
  // it is never legitimately empty here.
  check('the redirect table names at least one catalog', used.length > 0,
    'catalog_redirects came back empty, so the two checks below compare nothing');
  const unmapped = used.filter((c) => !CATALOGS[c]);
  check('every catalog the redirect table uses is one this check knows',
    unmapped.length === 0, unmapped.join(', '));

  const onRetired = [];
  for (const [cat, [table, key]] of Object.entries(CATALOGS)) {
    const rows = q(`SELECT t.${key} AS k FROM ${table} t `
      + `JOIN catalog_redirects r ON r.catalog = '${cat}' AND r.from_key = t.${key} `
      + `JOIN ${table} live ON live.id = r.to_id`);
    for (const row of rows) onRetired.push(`${cat}: ${row.k}`);
  }
  check('no live catalog row sits on a key a redirect has retired',
    onRetired.length === 0, onRetired.join(', '));
}
}
