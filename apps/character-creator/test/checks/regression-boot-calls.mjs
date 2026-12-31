// What the wizard loads on start: /me, the classes, the catalogs and the gear list,
// with the validators that let a warm load come back empty. Hands back what they
// served, because the later steps read it.
//
// Part of regression.mjs step [3/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

export async function bootCallChecks({ check, api, wrangler, cleanErr, state, BASE }) {
const me = await api('GET', '/me');
check('/me identifies the caller', me.status === 200 && !!me.body.email, me.body);

const classes = await api('GET', '/classes');
check('/classes returns published classes', classes.status === 200 && classes.body.classes.length > 0, classes.body);
check('and none of them failed to parse',
  !(classes.body.failures || []).length, JSON.stringify(classes.body.failures || []).slice(0, 200));

// The heaviest response in the app, and between imports it never changes — so
// it carries a validator, and a warm load is an empty 304 rather than every
// class's markdown again (~750KB when this was written, 2026-08-23). Node's
// fetch has no HTTP cache, which is exactly what makes the round-trip testable:
// the conditional request is ours to send.
{
  const first = await fetch(`${BASE}/classes`);
  const tag = first.headers.get('ETag');
  check('/classes sends a validator', !!tag, 'no ETag header');
  check('and says to revalidate, never to serve stale',
    /no-cache/.test(first.headers.get('Cache-Control') || ''), first.headers.get('Cache-Control'));
  const again = await fetch(`${BASE}/classes`, { headers: { 'If-None-Match': tag || '' } });
  check('a warm load revalidates to a 304', again.status === 304, again.status);
  check('with no body to re-download', (await again.text()).length === 0);

  // The label projection: id and name straight off the table, no parsing. Its
  // one job is turning a class_id into a display name, so it must cover every
  // class the full list serves.
  const names = await api('GET', '/classes?names=1');
  const fullIds = new Set(classes.body.classes.map((c) => c.id));
  check('the names projection answers for every published class',
    names.status === 200 && [...fullIds].every((id) => names.body.classes.some((c) => c.id === id))
    && names.body.classes.every((c) => c.id && c.name),
    JSON.stringify((names.body.classes || []).slice(0, 3)));
  const namesSize = JSON.stringify(names.body).length;
  const fullSize = JSON.stringify(classes.body).length;
  check('and is a small fraction of the full response — its whole point',
    namesSize * 10 < fullSize, `${namesSize} bytes vs ${fullSize}`);
}

// This is the call a fresh database used to 500 on: it selects ppe_note and
// isp_note, the two columns that never made it into schema.sql.
const catalogs = await api('GET', '/catalogs');
check('/catalogs answers on a database built only from schema.sql',
  catalogs.status === 200, catalogs.body);
check('and carries skills, spells and psionics',
  catalogs.status === 200 && catalogs.body.skills?.length > 0
  && catalogs.body.spells?.length > 0 && catalogs.body.psionics?.length > 0,
  Object.keys(catalogs.body || {}));
// The wizard's totem pick reads these (BOOK-INGEST-AUDIT F56), and a totem
// whose skills or bonuses failed to decode would grant nothing silently.
check('and the forty totems, their JSON decoded',
  catalogs.body.totems?.length === 40
  && catalogs.body.totems.every((t) => Array.isArray(t.skills) && t.skills.length > 0),
  `${catalogs.body.totems?.length} totems`);

// The wizard boots on this and the sheet fetches it again on every load, so it
// carries a validator the way /classes does. Its validator is a hash of the
// body rather than count-and-max-updated_at, because no catalog table has a
// timestamp column — so the check that earns its place is not "an ETag exists"
// but "an edit in place changes it", which is what a count-based validator
// would get wrong. Node's fetch has no HTTP cache, so the conditional request
// is ours to send.
{
  const first = await fetch(`${BASE}/catalogs`);
  const tag = first.headers.get('ETag');
  check('/catalogs sends a validator', !!tag, 'no ETag header');
  check('and says to revalidate, never to serve stale',
    /no-cache/.test(first.headers.get('Cache-Control') || ''), first.headers.get('Cache-Control'));
  const again = await fetch(`${BASE}/catalogs`, { headers: { 'If-None-Match': tag || '' } });
  check('a warm load revalidates to a 304', again.status === 304, again.status);
  check('with no body to re-download', (await again.text()).length === 0);

  // Vessels became an editable catalog by declaring one config entry - no new
  // endpoint, no new UI - which is the property `catalog-fields.js` exists to
  // have. 127 rows that nothing could edit before.
  //
  // AND THE DUPLICATE DETECTOR STAYS OUT OF IT, which is the half worth
  // pinning. `resolveCatalog` requires both the config entry AND a `MERGE_REFS`
  // entry, so declaring a catalog does not enlist it in duplicate review;
  // `enchantments` has been in that position since it landed. Get this wrong
  // and every vessel arrives in a review queue nobody asked for. The route must
  // decline by NAME - a 400 - rather than 500 on a missing ref.
  {
    const vessels = await api('GET', '/catalogs/rows?catalog=vehicles');
    check('the editor can list vessels', vessels.status === 200
      && Array.isArray(vessels.body.rows), vessels.status);
    const dupes = await api('GET', '/catalogs/duplicates?counts_only=1&catalog=vehicles');
    check('and duplicate review declines vessels cleanly rather than crashing',
      dupes.status === 400, dupes.status);
    // The precedent, asserted rather than described: enchantments is in exactly
    // the same position, so this is a shape the codebase already has and not a
    // special case built for vessels.
    const ench = await api('GET', '/catalogs/duplicates?counts_only=1&catalog=enchantments');
    check('the same way it already declines enchantments', ench.status === 400, ench.status);

    // `gear.vehicle_slug` - migration 053, BOOK-INGEST-AUDIT F41. A gear row
    // that is really a vessel points at it and STAYS, because class markdown
    // cites gear by slug and catalog_redirects cannot forward a key out of its
    // own catalog.
    //
    // The whole path is exercised rather than the column: set it through the
    // editor, read it back through the codex, and require the vessel's NAME to
    // resolve. A slug alone renders as something that looks like a name and is
    // not.
    const someVessel = (vessels.body.rows || [])[0];
    const gearRows = await api('GET', '/catalogs/rows?catalog=gear');
    const someGear = (gearRows.body.rows || [])[0];
    // Its own check, because the five below sit inside the `if` and an empty
    // list would skip them all with the suite still green.
    check('there is a vessel and a gear row to point at', !!someVessel && !!someGear,
      `vessels: ${vessels.status}, ${vessels.body.rows?.length} rows; `
        + `gear: ${gearRows.status}, ${gearRows.body.rows?.length} rows`);
    if (someVessel && someGear) {
      const point = await api('PATCH', `/catalogs/rows?catalog=gear&id=${someGear.id}`,
        { vehicle_slug: someVessel.slug });
      check('a gear row can be pointed at a vessel', point.status === 200, point.body);

      const gearSection = await api('GET', '/codex?section=gear');
      const pointed = (gearSection.body.gear || []).find((g) => g.slug === someGear.slug);
      check('and the codex resolves the pointer to the vessel NAME, not its slug',
        pointed?.vessel_name === someVessel.name,
        `vehicle_slug=${pointed?.vehicle_slug} vessel_name=${pointed?.vessel_name}`);
      // The row is not moved, hidden or re-categorised - the citation target has
      // to keep existing, or the class equipment lists it answers for break.
      check('while the gear row itself stays exactly where it was',
        !!pointed && pointed.name === someGear.name,
        'the pointed row left the gear catalog');

      // NULL is the normal state, and there is no foreign key: a pointer naming
      // a vessel no book session has imported yet must be INERT, not an error.
      // The 24 rows this exists for span five books.
      const dangling = await api('PATCH', `/catalogs/rows?catalog=gear&id=${someGear.id}`,
        { vehicle_slug: 'a-vessel-no-book-has-imported' });
      check('a pointer to a vessel that does not exist is accepted',
        dangling.status === 200, dangling.body);
      const after = await api('GET', '/codex?section=gear');
      const orphan = (after.body.gear || []).find((g) => g.slug === someGear.slug);
      check('and comes back with no vessel name rather than failing the section',
        after.status === 200 && orphan?.vessel_name == null, orphan?.vessel_name);

      await api('PATCH', `/catalogs/rows?catalog=gear&id=${someGear.id}`, { vehicle_slug: null });
    }
  }

  // The Morphus tables (migration 068) arrive the way vessels did: one config
  // entry, no endpoint. What smoke cannot see is the WRITE PATH against a real
  // D1 - that the stored key's CHECK refuses a drifted key as a 422 rather than
  // a 500, that a JSON list is validated on the way in, and that duplicate
  // review stays out, as it does for vessels. The fixture row is deleted again.
  {
    const entry = {
      key: 'Canine: Regression Probe', table_name: 'Canine', name: 'Regression Probe',
      roll_low: 21, roll_high: 45, kind: 'effect', source_book: 'fixture',
      bonuses: '{"attributes":{"PS":"1d6"},"pools":{"sdc":"1d4x10"}}',
      routes: '[{"table":"Bear","count":1}]', sub_choices: '["Wolf","Fox"]', horror_factor: '1d4+1',
    };
    const made = await api('POST', '/catalogs/rows?catalog=morphus', entry);
    check('an admin can create a Morphus table entry', made.status === 201, made.body);
    const listed = await api('GET', '/catalogs/rows?catalog=morphus');
    const back = (listed.body.rows || []).find((r) => r.key === entry.key);
    check('and it reads back with its JSON intact',
      back?.routes === entry.routes && back?.sub_choices === entry.sub_choices
      && back?.bonuses === entry.bonuses && back?.horror_factor === '1d4+1'
      && back?.source === 'manual', back);

    const drifted = await api('PATCH', `/catalogs/rows?catalog=morphus&id=${made.body.id}`,
      { name: 'Renamed Without Its Key' });
    check('a rename that leaves the key behind is refused as a 422, not a 500',
      drifted.status === 422 && /CHECK/.test(drifted.body.error || ''), drifted);
    const badRoute = await api('POST', '/catalogs/rows?catalog=morphus',
      { ...entry, key: 'Canine: Probe Two', name: 'Probe Two', routes: '[{"table":"Bear","count":0}]' });
    check('and a route with no count is refused before it reaches the database',
      badRoute.status === 422 && /Routes/.test(badRoute.body.error || ''), badRoute);
    const dupes = await api('GET', '/catalogs/duplicates?counts_only=1&catalog=morphus');
    check('duplicate review declines the Morphus tables cleanly, as it does vessels',
      dupes.status === 400, dupes.status);

    const removed = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--command',
      `"DELETE FROM morphus_characteristics WHERE source_book = 'fixture'"`]);
    check('the Morphus fixture row is removed again', removed.status === 0, cleanErr(removed.stderr || ''));
  }

  // Martial art forms (migration 098): one config entry, no endpoint, like the
  // Morphus tables above. What only a real D1 shows: the editor lists the
  // table, its JSON columns read back as stored, a malformed one is refused by
  // the json_valid CHECK as a 422, and the key is (name, system) - the same
  // name in another game is a second row, the same pair is a 409.
  {
    const form = {
      name: 'Regression Probe Form', system: 'ninjas-and-superspies', exclusive: true,
      years: 4, secondary_years: 6, source_book: 'fixture',
      level_bonuses: '[{"level":1,"attacks_base":4,"parry":3}]',
      bonuses: '{"attributes":{"PP":2},"pools":{"chi":10,"sdc":20},"chi_multiplier":2}',
      power_categories: '["atemi","chi_mastery"]', power_picks: '{"1":2,"4":1}',
      requirements: '{"PP":12}',
    };
    const made = await api('POST', '/catalogs/rows?catalog=martialArtForms', form);
    check('an admin can create a martial art form', made.status === 201, made.body);
    const listed = await api('GET', '/catalogs/rows?catalog=martialArtForms');
    const back = (listed.body.rows || []).find((r) => r.name === form.name);
    check('and the catalog editor lists it with its JSON intact',
      back?.level_bonuses === form.level_bonuses && back?.bonuses === form.bonuses
      && back?.power_categories === form.power_categories && back?.power_picks === form.power_picks
      && back?.requirements === form.requirements && back?.exclusive === true
      && back?.source === 'manual', back);
    const badJson = await api('POST', '/catalogs/rows?catalog=martialArtForms',
      { ...form, name: 'Regression Probe Two', power_picks: '{"1":2' });
    check('a malformed JSON column is refused as a 422, not a 500',
      badJson.status === 422 && /CHECK/.test(badJson.body.error || ''), badJson);
    const otherGame = await api('POST', '/catalogs/rows?catalog=martialArtForms', { ...form, system: 'rifts' });
    check('the same form name in another game is a second row', otherGame.status === 201, otherGame.body);
    const twice = await api('POST', '/catalogs/rows?catalog=martialArtForms', form);
    check('and the same name in the same game is a 409', twice.status === 409, twice);

    const removed = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--command',
      `"DELETE FROM martial_art_forms WHERE source_book = 'fixture'"`]);
    check('the martial art form fixture rows are removed again', removed.status === 0, cleanErr(removed.stderr || ''));
  }

  // Change a percentage in place: no row added, no id moved, nothing a count
  // or a max(id) could see. The validator has to move anyway.
  const rows = await api('GET', '/catalogs/rows?catalog=skills');
  const row = (rows.body.rows || []).find((r) => typeof r.base === 'number');
  check('a skills row is available to edit', !!row, rows.status);
  if (row) {
    const bump = await api('PATCH', `/catalogs/rows?catalog=skills&id=${row.id}`, { base: row.base + 1 });
    check('an admin can edit a catalog row in place', bump.status === 200, bump.body);
    const afterEdit = await fetch(`${BASE}/catalogs`, { headers: { 'If-None-Match': tag || '' } });
    check('and an in-place edit invalidates the cached catalog', afterEdit.status === 200,
      `${afterEdit.status} — a count-based validator would have answered 304 here`);
    await api('PATCH', `/catalogs/rows?catalog=skills&id=${row.id}`, { base: row.base });
  }
}

// Fetched before the codex block rather than after it, because the codex's
// gear section is checked against this count — the two routes project the same
// table and a codex missing rows the picker has is the failure worth catching.
const items = await api('GET', '/items');
check('/items returns the gear catalog', items.status === 200 && items.body.items.length > 0, items.body);

// ?system= is what the sheet and the campaign page send. Dead Reign, Beyond the
// Supernatural and Ninjas & Superspies also see Heroes Unlimited's and
// Nightbane's gear (ALSO_SEES in js/class-keys.js, Nate 2026-12-20), with no
// row retagged; Rifts and Palladium Fantasy stay out of their lists. Every
// other game's list is exactly what it was: its own rows, NULL and 'both',
// in the unfiltered list's order.
{
  const own = (s) => (it) => it.system == null || it.system === 'both' || it.system === s;
  for (const s of ['dead-reign', 'beyond-the-supernatural', 'ninjas-and-superspies']) {
    const r = await api('GET', `/items?system=${s}`);
    const sys = new Set((r.body.items || []).map((it) => it.system));
    check(`/items?system=${s} carries Heroes Unlimited and Nightbane gear`,
      r.status === 200 && sys.has('heroes-unlimited') && sys.has('nightbane'), [...sys].join(', '));
    check(`and no Rifts or Palladium Fantasy gear`,
      !sys.has('rifts') && !sys.has('palladium-fantasy'), [...sys].join(', '));
  }
  for (const s of ['rifts', 'palladium-fantasy', 'nightbane', 'heroes-unlimited', 'splicers']) {
    const r = await api('GET', `/items?system=${s}`);
    const want = JSON.stringify(items.body.items.filter(own(s)));
    const got = JSON.stringify(r.body.items);
    check(`/items?system=${s} lists exactly its own, NULL and 'both' rows, as before`,
      r.status === 200 && got === want, `${(r.body.items || []).length} rows, ${items.body.items.filter(own(s)).length} expected`);
  }
}

return { me, classes, catalogs, items };
}
