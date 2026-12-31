// The City Creator's saved cities and themes, and the players' view of a city.
//
// Part of regression.mjs step [6/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

export async function cityChecks({ check, api, apiAs, campaignId }) {
// ── The City Creator's saved cities (migration 080, cities) ─────────────────
//
// A city is the G.M.'s: its G.M. is its campaign's, there is no owner column,
// and to anyone else a whole city is a 404 whether or not its map is shown.
// A real city from the engine, saved and read back through the routes.
{
  const { generateCity } = await import('../../../city-creator/js/city-engine.js');
  const { layoutMap } = await import('../../../city-creator/js/city-map.js');
  const built = generateCity({ system: 'palladium-fantasy', population: 12000, npcCount: 10, everyRace: true,
    races: [{ id: 'human', name: 'Human', pct: 75 }, { id: 'dwarf', name: 'Dwarf', pct: 25 }] }, 31337);
  const city = { ...built, map: layoutMap(built) };
  const player = 'player2@example.com', stranger = 'stranger@example.com';

  const saved = await api('POST', `/campaigns/${campaignId}/cities`, { city });
  const cityId = saved.body.city?.id;
  check('the G.M. keeps a city in their campaign, and the answer is a summary, not the city',
    saved.status === 201 && !!cityId && saved.body.city.show_map === false && !('data' in saved.body.city)
      && !('city' in saved.body.city), JSON.stringify(saved.body).slice(0, 200));
  const byPlayer = await apiAs(player, 'POST', `/campaigns/${campaignId}/cities`, { city });
  check('a player in the campaign cannot save one there', byPlayer.status === 403, byPlayer.status);
  const junk = await api('POST', `/campaigns/${campaignId}/cities`, { city: { version: 1, overview: {} } });
  check('and something that is not a City Creator city is a 400', junk.status === 400, junk.status);

  const full = await api('GET', `/cities/${cityId}`);
  check('the G.M. reads the whole city back exactly as saved',
    full.status === 200 && JSON.stringify(full.body.city) === JSON.stringify(city), full.status);
  const hiddenList = await apiAs(player, 'GET', `/campaigns/${campaignId}/cities`);
  const hiddenFull = await apiAs(player, 'GET', `/cities/${cityId}`);
  check('to a player a city with its map hidden is not listed, and does not exist',
    !(hiddenList.body.cities || []).some((c) => c.id === cityId) && hiddenFull.status === 404,
    JSON.stringify({ list: hiddenList.body.cities?.length, full: hiddenFull.status }));

  const shown = await api('PATCH', `/cities/${cityId}`, { show_map: true, reveal: { 'place-0': true },
    public: { 'place-0': 'A crumbling tower the watch avoids.' } });
  check('the G.M. shows the map, reveals a pin and writes what the players read',
    shown.status === 200 && shown.body.show_map === true && shown.body.reveal?.['place-0'] === true
      && shown.body.public?.['place-0'] === 'A crumbling tower the watch avoids.', JSON.stringify(shown.body).slice(0, 200));
  const shownList = await apiAs(player, 'GET', `/campaigns/${campaignId}/cities`);
  const listed = (shownList.body.cities || []).find((c) => c.id === cityId);
  const shownFull = await apiAs(player, 'GET', `/cities/${cityId}`);
  check('once shown, a player sees it listed - as a summary with no contents - and still cannot read the city',
    !!listed && !('data' in listed) && !('city' in listed) && shownFull.status === 404,
    JSON.stringify({ listed, full: shownFull.status }));
  const probes = [];
  probes.push(await apiAs(player, 'PATCH', `/cities/${cityId}`, { show_map: false }));
  probes.push(await apiAs(stranger, 'GET', `/cities/${cityId}`));
  probes.push(await apiAs(player, 'DELETE', `/cities/${cityId}`));
  check('and nobody but the G.M. can change or delete it - all 404', probes.every((p) => p.status === 404),
    probes.map((p) => p.status).join(', '));
  const badId = await api('PATCH', `/cities/${cityId}`, { reveal: { 'secret-sauce': true } });
  check('a reveal for something that is not an entry is a 400', badId.status === 400, badId.status);

  const renamed = { ...city, overview: { ...city.overview, name: 'Re-rolled Town' },
    reveal: shown.body.reveal, public: shown.body.public };
  const resaved = await api('PATCH', `/cities/${cityId}`, { city: renamed });
  const after = await api('GET', `/cities/${cityId}`);
  check('re-saving after a reroll replaces the city and keeps what was shown',
    resaved.body.name === 'Re-rolled Town' && after.body.city.public?.['place-0'] === 'A crumbling tower the watch avoids.'
      && after.body.show_map === true, JSON.stringify({ name: resaved.body.name, show: after.body.show_map }));
  // "Roll stats" (Phase 4a): the page's request is the engine's rollRequest,
  // sent to the ordinary roller in the city's campaign. The jobs the roles map
  // to must be real, published Palladium Fantasy O.C.C.s - a stale slug would
  // be refused as "no such class" for every NPC holding that role.
  const { rollRequest, linkSheet, tablesFor } = await import('../../../city-creator/js/city-engine.js');
  const PF = tablesFor('palladium-fantasy');
  const pfOccs = new Set(((await api('GET', '/classes?system=palladium-fantasy&limit=500')).body.classes || [])
    .filter((c) => c.category !== 'rcc').map((c) => c.id));
  const jobs = [...new Set([...Object.values(PF.ROLE_OCC), PF.OWNER_OCC])];
  const unpublished = jobs.filter((j) => !pfOccs.has(j));
  check('every job a city NPC\'s role maps to is a published Palladium Fantasy O.C.C.',
    pfOccs.size > 10 && unpublished.length === 0, unpublished.join(', '));
  const pfCampaign = (await api('POST', '/campaigns', { name: 'City Roll Table', system: 'palladium-fantasy' })).body.campaign;
  const guard = { ...renamed, npcs: renamed.npcs.map((n, i) => (i === 0 ? { ...n, raceId: 'human', role: 'soldier' } : n)) };
  const req = rollRequest(guard, guard.npcs[0].id);
  const rolledNpc = await api('POST', `/campaigns/${pfCampaign.id}/npcs/generate`, req);
  const sheetId = rolledNpc.body.npcs?.[0]?.id;
  check('a city NPC rolls through the ordinary roller as their race and job, under their name',
    rolledNpc.status === 201 && !!sheetId && rolledNpc.body.npcs[0].name === guard.npcs[0].name
      && req.class_id === 'human' && req.occ_class_id === 'soldier', JSON.stringify(rolledNpc.body).slice(0, 200));
  const relinked = await api('PATCH', `/cities/${cityId}`, { city: linkSheet(guard, guard.npcs[0].id, sheetId) });
  const withSheet = await api('GET', `/cities/${cityId}`);
  check('and the kept city remembers which sheet is theirs',
    relinked.status === 200 && withSheet.body.city.npcs[0].sheet_id === sheetId, JSON.stringify(withSheet.body.city?.npcs?.[0]));

  // Shop inventories (Phase 4b): "6-10 real gear rows per shop from the Codex".
  // Only the real catalog can say whether every kind of shop CAN be stocked
  // that full - a rule whose pattern matches four rows is a shelf that is
  // always short, and the smoke fixture cannot see it.
  const { stockShop } = await import('../../../city-creator/js/city-engine.js');
  const codexGear = (await api('GET', '/codex?section=gear')).body.gear || [];
  const kinds = [...PF.SHOP_TYPES.map((x) => x.label), ...Object.values(PF.RACE_LINES).flatMap((r) => r.shops.map((x) => x.label))];
  const thin = [];
  for (const type of kinds) {
    const one = { ...city, shops: [{ ...city.shops[0], id: 'shop-0', type }] };
    const got = stockShop(one, 'shop-0', codexGear).shops[0];
    // Six or more on the shelf. A NOTE alone is not thin: the Bowyer's rule
    // matches nine real rows, and a draw that asks for ten says it is short.
    if (got.inventory.length < 6) thin.push(`${type} ${got.inventory.length}`);
  }
  check('every kind of shop can be stocked with 6 or more real Palladium Fantasy rows from the Codex',
    codexGear.length > 100 && thin.length === 0, thin.join(', '));

  // The Rifts tables (Phase 5), against the real catalog the same way: its
  // jobs are published Rifts O.C.C.s, every Rifts shop fills a shelf, and a
  // city NPC rolls - a human as their O.C.C. alone, and a race that takes an
  // occupation (the Noro) with one.
  const RT = tablesFor('rifts');
  const riftsClasses = (await api('GET', '/classes?system=rifts&limit=500')).body.classes || [];
  const riftsOccs = new Set(riftsClasses.filter((c) => c.category !== 'rcc').map((c) => c.id));
  const riftsJobs = [...new Set([...Object.values(RT.ROLE_OCC), RT.OWNER_OCC])];
  const riftsMissing = riftsJobs.filter((j) => !riftsOccs.has(j));
  check('every job a Rifts city NPC\'s role maps to is a published Rifts O.C.C.',
    riftsOccs.size > 10 && riftsMissing.length === 0, riftsMissing.join(', '));
  const riftsCity = generateCity({ system: 'rifts', population: 12000, npcCount: 6, everyRace: true,
    races: [{ id: 'human', name: 'Human', pct: 80 }, { id: 'noro', name: 'Noro', pct: 20, takesOcc: true }] }, 2468);
  const riftsThin = [];
  for (const t of RT.SHOP_TYPES) {
    const one = { ...riftsCity, shops: [{ ...riftsCity.shops[0], id: 'shop-0', type: t.label }] };
    const got = stockShop(one, 'shop-0', codexGear).shops[0];
    if (got.inventory.length < 6) riftsThin.push(`${t.label} ${got.inventory.length}`);
  }
  check('every kind of Rifts shop can be stocked with 6 or more real Rifts rows from the Codex',
    riftsThin.length === 0, riftsThin.join(', '));
  const noroRow = riftsClasses.find((c) => c.id === 'noro');
  check('and the Noro, marked as taking an O.C.C. here, is one by the roller\'s own rule',
    !!noroRow && !(noroRow.skills?.occ_related_skills?.count) && !(noroRow.skills?.secondary_skills?.count));
  const riftsCampaign = (await api('POST', '/campaigns', { name: 'Rifts City Rolls', system: 'rifts' })).body.campaign;
  const riftsGuard = { ...riftsCity, npcs: riftsCity.npcs.map((n, i) => (i === 0 ? { ...n, raceId: 'human', role: 'gate guard' }
    : i === 1 ? { ...n, raceId: 'noro', role: 'mercenary' } : n)) };
  const rolls = [];
  for (const n of riftsGuard.npcs.slice(0, 2)) {
    const req = rollRequest(riftsGuard, n.id);
    const res = await api('POST', `/campaigns/${riftsCampaign.id}/npcs/generate`, req);
    rolls.push({ req, status: res.status, error: res.body.error });
  }
  check('a Rifts human rolls as their O.C.C. alone, and a Noro as their R.C.C. with one',
    rolls.every((x) => x.status === 201) && rolls[0].req.class_id === 'merc-soldier' && !rolls[0].req.occ_class_id
      && rolls[1].req.class_id === 'noro' && rolls[1].req.occ_class_id === 'merc-soldier', JSON.stringify(rolls));

  // A theme's own roles and shops, through the real roller and the real
  // Codex: a themed role rolls as the class the theme mapped it to, and a
  // themed shop kind fills its shelf through the stock rule it named.
  const { validateThemePack } = await import('../../../city-creator/js/city-engine.js');
  const { westPack } = await import('../fixtures/city-theme-pack.mjs');
  const pfSettings = { system: 'palladium-fantasy', population: 12000, npcCount: 4, everyRace: false,
    races: [{ id: 'human', name: 'Human', pct: 100 }] };
  const riftsSettings = { system: 'rifts', population: 12000, npcCount: 4, everyRace: false,
    races: [{ id: 'human', name: 'Human', pct: 100 }] };
  const riftsStock = ['Bar', 'Gun shop', 'Vehicle lot'];
  const themedPacks = [
    [pfSettings, validateThemePack(westPack(), pfSettings), pfCampaign],
    [riftsSettings, validateThemePack({ ...westPack(), raceLines: {},
      shopTypes: westPack().shopTypes.map((k, i) => ({ ...k, stockAs: riftsStock[i] })),
      roleOcc: { '[W] npc_roles 1': 'merc-soldier' } }, riftsSettings), riftsCampaign],
  ];
  const themedRolls = [];
  const themedThin = [];
  for (const [settings, pack, camp] of themedPacks) {
    const tc = generateCity(settings, 97, null, { intensity: 'total', pack });
    const one = { ...tc, npcs: tc.npcs.map((n, i) => (i ? n : { ...n, role: '[W] npc_roles 1' })) };
    const req = rollRequest(one, one.npcs[0].id);
    const res = await api('POST', `/campaigns/${camp.id}/npcs/generate`, req);
    themedRolls.push({ system: settings.system, occ: req.occ_class_id || req.class_id, status: res.status, error: res.body.error });
    for (const k of pack.shopTypes) {
      const shelf = { ...tc, shops: [{ ...tc.shops[0], id: 'shop-0', type: k.label, stockAs: k.stockAs }] };
      const got = stockShop(shelf, 'shop-0', codexGear).shops[0];
      if (got.inventory.length < 6) themedThin.push(`${settings.system} ${k.label} as ${k.stockAs}: ${got.inventory.length}`);
    }
  }
  check('a themed role rolls through the real roller as the class its theme gave it, in both settings',
    themedRolls.every((x) => x.status === 201) && themedRolls.map((x) => x.occ).join() === 'soldier,merc-soldier',
    JSON.stringify(themedRolls));
  check('and every themed shop kind fills a shelf of 6 or more real rows through the stock rule it names',
    themedThin.length === 0, themedThin.join(', '));

  const gone = await api('DELETE', `/cities/${cityId}`);
  check('the G.M. can delete it', gone.status === 200 && (await api('GET', `/cities/${cityId}`)).status === 404);
}

// ── Saved City Creator themes (migration 084, city-themes) ─────────────────
//
// OWNER ONLY, and every pack is checked by the engine before it is stored:
// the same rules a freshly written theme meets. Nobody else can list, read,
// change or delete one - a 404, not a 403.
{
  const { validateThemePack } = await import('../../../city-creator/js/city-engine.js');
  const { westPack } = await import('../fixtures/city-theme-pack.mjs');
  const settings = { system: 'palladium-fantasy', population: 12000, npcCount: 4, everyRace: false,
    races: [{ id: 'human', name: 'Human', pct: 75 }, { id: 'wolfen', name: 'Wolfen', pct: 25 }] };
  const pack = { ...validateThemePack(westPack(), settings),
    names: { city: ['Dust Creek'], district: ['Railside'], street: ['Main'], shop: ['The Last Chance'], cultures: {} } };
  const stranger = 'stranger@example.com';

  const made = await api('POST', '/city-themes', { pack });
  const themeId = made.body.theme?.id;
  check('a G.M. saves a theme, and the answer is a summary, not the pack',
    made.status === 201 && !!themeId && made.body.theme.name === 'Old West boomtown' && !('pack' in made.body.theme),
    JSON.stringify(made.body).slice(0, 200));
  const badPack = await api('POST', '/city-themes', { pack: { ...pack, shopTypes: [{ ...pack.shopTypes[0], stockAs: 'Gun shop' }, ...pack.shopTypes.slice(1)] } });
  check('a pack that breaks a theme\'s rules is a 400 that says which', badPack.status === 400 && /stock rules/.test(badPack.body.error || ''),
    JSON.stringify(badPack.body));
  const noNames = await api('POST', '/city-themes', { pack: { ...pack, names: undefined } });
  check('and so is one without its name pool', noNames.status === 400, noNames.status);
  const whole = await api('GET', `/city-themes/${themeId}`);
  check('the owner reads the whole pack back, a named race\'s lines and the name pool included',
    whole.status === 200 && whole.body.theme.pack.raceLines?.wolfen?.name === 'Wolfen'
      && whole.body.theme.pack.names?.city?.[0] === 'Dust Creek' && whole.body.theme.pack.tables.LOOKS.length === 12);
  const mine = await api('GET', '/city-themes?system=palladium-fantasy');
  const otherGame = await api('GET', '/city-themes?system=rifts');
  check('the list is the owner\'s, by game, as summaries',
    (mine.body.themes || []).some((t) => t.id === themeId && !('pack' in t)) && !(otherGame.body.themes || []).some((t) => t.id === themeId));
  const theirs = await apiAs(stranger, 'GET', '/city-themes');
  const probes = [await apiAs(stranger, 'GET', `/city-themes/${themeId}`),
    await apiAs(stranger, 'PATCH', `/city-themes/${themeId}`, { name: 'Mine now' }),
    await apiAs(stranger, 'DELETE', `/city-themes/${themeId}`),
    await apiAs(stranger, 'POST', '/city-themes', { pack, adapted_from: themeId })];
  check('to anyone else it is not listed and does not exist - all 404, and they cannot point a theme at it',
    !(theirs.body.themes || []).some((t) => t.id === themeId) && probes.slice(0, 3).every((p) => p.status === 404)
      && probes[3].status === 400, probes.map((p) => p.status).join(', '));
  const renamed = await api('PATCH', `/city-themes/${themeId}`, { name: 'Dust and Hooves' });
  const repacked = await api('PATCH', `/city-themes/${themeId}`, { pack: { ...pack, tables: { ...pack.tables, LOOKS: ['a fresh look', ...pack.tables.LOOKS.slice(1)] } } });
  const reread = await api('GET', `/city-themes/${themeId}`);
  check('the owner renames it and replaces its pack, which is checked again',
    renamed.body.theme?.name === 'Dust and Hooves' && repacked.status === 200 && reread.body.theme.pack.tables.LOOKS[0] === 'a fresh look');
  const badRepack = await api('PATCH', `/city-themes/${themeId}`, { pack: { ...pack, tables: { ...pack.tables, MOODS: ['one mood'] } } });
  const riftsRepack = await api('PATCH', `/city-themes/${themeId}`, { pack: { ...pack, system: 'rifts' } });
  check('a replacement that breaks the rules, or is for another game, is a 400',
    badRepack.status === 400 && riftsRepack.status === 400, `${badRepack.status} / ${riftsRepack.status}`);
  // Adapting (PR 6): the adapted theme is a NEW theme for the new game that
  // points at the one it came from - and deleting that one keeps the adapted
  // theme, its pointer cleared (ON DELETE SET NULL).
  const riftsPack = { ...validateThemePack({ ...westPack(), raceLines: {},
    shopTypes: westPack().shopTypes.map((k, i) => ({ ...k, stockAs: ['Bar', 'Gun shop', 'Vehicle lot'][i] })),
    roleOcc: { '[W] npc_roles 1': 'merc-soldier' } }, { system: 'rifts', races: [{ id: 'human', name: 'Human' }] }),
    names: pack.names };
  const adaptedTheme = await api('POST', '/city-themes', { pack: riftsPack, name: 'Dust and Hooves (Rifts)', adapted_from: themeId });
  const adaptedId = adaptedTheme.body.theme?.id;
  check('an adapted theme is saved as a new theme for its game, pointing at the one it came from',
    adaptedTheme.status === 201 && adaptedTheme.body.theme.system === 'rifts' && adaptedTheme.body.theme.adapted_from === themeId,
    JSON.stringify(adaptedTheme.body).slice(0, 200));
  const gone = await api('DELETE', `/city-themes/${themeId}`);
  check('the owner deletes it', gone.status === 200 && (await api('GET', `/city-themes/${themeId}`)).status === 404);
  const orphan = await api('GET', `/city-themes/${adaptedId}`);
  check('and the theme adapted from it stays, with nothing to point at',
    orphan.status === 200 && orphan.body.theme.adapted_from === null, JSON.stringify(orphan.body.theme?.adapted_from));
  await api('DELETE', `/city-themes/${adaptedId}`);
}

// ── The players' view of a city (Phase 4c, cities/:id/view) ─────────────────
//
// THE CHECK THAT FAILS IF A G.M.-ONLY FIELD REACHES A NON-G.M. The view is
// BUILT on the server from the map, the revealed pins and the players' lines;
// this reads it as a player and a stranger and fails if any text the city
// holds for the G.M. alone appears anywhere in the response - an NPC, a
// secret, a hook, a rumour true or false, an encounter, a shop's owner or
// stock, the overview, or a pin that was not revealed. The city carries a
// theme, which is the G.M.'s too: its description and title never reach them.
{
  const { generateCity, stockShop, validateThemePack } = await import('../../../city-creator/js/city-engine.js');
  const { westPack } = await import('../fixtures/city-theme-pack.mjs');
  const { layoutMap } = await import('../../../city-creator/js/city-map.js');
  const gear = (await api('GET', '/codex?section=gear')).body.gear || [];
  const citySettings = { system: 'palladium-fantasy', population: 12000, npcCount: 12, everyRace: true,
    races: [{ id: 'human', name: 'Human', pct: 75 }, { id: 'dwarf', name: 'Dwarf', pct: 25 }] };
  const pack = validateThemePack({ ...westPack(), prompt: 'THEME-PROMPT-FOR-THE-GM a frontier boomtown', title: 'THEME-TITLE-FOR-THE-GM' },
    citySettings);
  let city = generateCity(citySettings, 424242, null, { intensity: 'strong', pack });
  for (const s of city.shops) city = stockShop(city, s.id, gear);
  // "Flesh out" (Phase 4d) is the G.M.'s, even on a pin the players can see.
  city.places[0].flesh = 'GM-FLESH-ON-A-REVEALED-PLACE';
  city.npcs[0].flesh = 'GM-FLESH-ON-AN-NPC';
  city = { ...city, map: layoutMap(city), reveal: { 'place-0': true, 'shop-0': true },
    public: { 'place-0': 'Anyone can see the old tower from the road.', [city.districts[0].id]: 'The busy heart of town.',
      'npc-0': 'SECRET-PUBLIC-TEXT-ON-AN-NPC' } };
  const cid = (await api('POST', `/campaigns/${campaignId}/cities`, { city })).body.city.id;
  const player = 'player2@example.com', stranger = 'stranger@example.com';

  const hidden = await apiAs(player, 'GET', `/cities/${cid}/view`);
  check('a city whose map is not shown has no player view', hidden.status === 404, hidden.status);
  const preview = await api('GET', `/cities/${cid}/view`);
  check('while its G.M. can open the players\' view before showing it', preview.status === 200 && preview.body.is_gm === true);
  await api('PATCH', `/cities/${cid}`, { show_map: true });
  const asPlayer = await apiAs(player, 'GET', `/cities/${cid}/view`);
  const asStranger = await apiAs(stranger, 'GET', `/cities/${cid}/view`);
  check('once shown, the players - anyone signed in - get the view', asPlayer.status === 200 && asStranger.status === 200,
    `${asPlayer.status} / ${asStranger.status}`);

  // What a player may read, and everything else the city holds. The allowed
  // text comes from what THIS TEST revealed, never from the response: read
  // off the response, a leaked string would count as allowed and pass.
  const v = asPlayer.body.city;
  const shownPins = city.map.pins.filter((p) => city.reveal[p.id] === true);
  const allowed = [city.overview.name, ...city.map.districts.map((d) => d.name),
    city.public['place-0'], city.public[city.districts[0].id],
    ...shownPins.flatMap((p) => [p.label, p.district])].filter(Boolean).join('\n');
  const gmOnly = [
    ...city.npcs.flatMap((n) => [n.name, n.role, n.look, n.quirk, n.want, n.secret]),
    ...city.rumours.map((r) => r.text),
    ...city.districts.flatMap((d) => [d.mood, ...d.encounters.map((e) => e.text)]),
    city.overview.government, city.overview.trade, city.overview.walls, ...city.overview.factions.flatMap((f) => [f.name, f.goal]),
    ...city.quirks.map((q) => q.text),
    ...city.shops.flatMap((s) => [s.specialty, s.quirk, ...(s.inventory || []).map((i) => i.name)]),
    ...city.shops.filter((s) => s.id !== 'shop-0').map((s) => s.name),
    ...city.places.filter((p) => p.id !== 'place-0').map((p) => p.name),
    'SECRET-PUBLIC-TEXT-ON-AN-NPC', 'GM-FLESH-ON-A-REVEALED-PLACE', 'GM-FLESH-ON-AN-NPC',
    pack.prompt, pack.title, ...(city.overview.extras || []).map((x) => x.text),
  ].filter((t) => typeof t === 'string' && t.length > 3 && !allowed.includes(t));
  // Searched as parsed values, keys included, never as JSON.stringify's text:
  // that writes a double quote as \", so a string holding one was never found.
  const valuesIn = (x) => (x && typeof x === 'object'
    ? Object.entries(x).flatMap(([k, inner]) => [k, ...valuesIn(inner)]) : [String(x)]);
  const leakedFrom = (body, strings) => {
    const values = valuesIn(body);
    return strings.filter((t) => values.some((held) => held.includes(t)));
  };
  const escapedSamples = ['say "hi" now', 'a back\\slash here', 'line one\nline two'];
  const missed = escapedSamples.filter((t) => leakedFrom({ a: [{ b: `before ${t} after` }] }, [t]).length !== 1
    || leakedFrom({ a: [{ [t]: 1 }] }, [t]).length !== 1);
  check('the leak search finds a string holding a double quote, a backslash or a newline',
    missed.length === 0 && leakedFrom({ a: [{ b: 'nothing here' }] }, escapedSamples).length === 0, `missed: ${JSON.stringify(missed)}`);
  const leaked = leakedFrom(asPlayer.body, gmOnly);
  check('NOTHING the city holds for the G.M. reaches a player - no NPC, secret, rumour, encounter, stock, hidden pin or theme',
    gmOnly.length > 100 && leaked.length === 0, `${gmOnly.length} G.M.-only strings; leaked: ${leaked.slice(0, 5).join(' | ')}`);
  check('the view carries only its own fields',
    JSON.stringify(Object.keys(v).sort()) === JSON.stringify(['campaign_id', 'id', 'map', 'name', 'pins'])
      && v.pins.every((p) => JSON.stringify(Object.keys(p).sort()) === JSON.stringify(['at', 'district', 'id', 'kind', 'label', 'n', 'text'])),
    JSON.stringify(Object.keys(v)));
  check('only the revealed pins, numbered 1..n so the hidden ones leave no gaps',
    v.pins.length === 2 && v.pins.map((p) => p.n).join() === '1,2' && v.pins.some((p) => p.text === 'Anyone can see the old tower from the road.'),
    JSON.stringify(v.pins.map((p) => [p.id, p.n])));
  // The theme's street plan (a railway, for the test pack) is part of the map
  // the players see - shapes only.
  check('the players\' map carries the theme\'s street plan - the railway and its station',
    v.map.rail?.length === 2 && JSON.stringify(v.map.rail) === JSON.stringify(city.map.rail)
      && JSON.stringify(v.map.station) === JSON.stringify(city.map.station), JSON.stringify(v.map.rail));
  // By id: the map lists districts in its own order (the centre first), not the city's.
  check('and a district\'s players\' line comes with it',
    v.map.districts.find((d) => d.id === city.districts[0].id)?.text === 'The busy heart of town.');
  await api('PATCH', `/cities/${cid}`, { show_map: false });
  check('hiding the map again takes the view away', (await apiAs(player, 'GET', `/cities/${cid}/view`)).status === 404);
  await api('DELETE', `/cities/${cid}`);
}
}
