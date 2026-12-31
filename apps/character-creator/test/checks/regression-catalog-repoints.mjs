// A catalog row merged or renamed, and every table that points at it followed
// along: gear, vessels, creatures, notable NPCs, skills and psionics.
//
// Part of regression.mjs step [5/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

export async function catalogRepointChecks({
  check, api, wrangler, cleanErr, state, cls, campaignId, charId,
}) {
// ── a gear merge repoints the party stash as well as the sheet ──────────────
// Two tables reference gear(slug): character_items and campaign_items. The
// merge used to repoint only the first, and campaign_items' reference has no
// ON DELETE clause, so one stash row on the losing slug - held or soft-removed -
// made the merge's DELETE fail and the whole batch come back a 500 with nothing
// moved. Driven through the real duplicates route on two fixture gear rows that
// exist only in this scratch database, with a sheet item, a held stash row and
// a removed stash row all on the loser; every fixture row is removed at the end.
// Until this block no check had run a gear merge at all.
//
// The G.M.'s NPC library holds gear slugs too, inside each entry's JSON, where
// no foreign key guards them. A merge that skipped it left an entry naming a row
// that was gone, and every pull of that entry answered 500. So one entry here
// holds the loser, its NPC is deleted before the merge (the library copy is then
// the only place the slug is left), and the entry is pulled afterwards.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((x) => x.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    return [];
  };
  const KEEP = 'regression-merge-keep', LOSE = 'regression-merge-lose';
  // The library takes a statted NPC, never a player's character.
  const npc = await api('POST', `/campaigns/${campaignId}/npcs/generate`, { class_id: cls.id, level: 1, name: 'Merge Shelved' });
  const npcId = Number(npc.body.npcs?.[0]?.id) || 0;
  const fixture = join(state, 'gear-merge-fixture.sql');
  writeFileSync(fixture, [
    `INSERT INTO gear (slug, name, system, category, source_book) VALUES ('${KEEP}', 'Regression Merge Keep', 'rifts', 'gear', 'fixture'), ('${LOSE}', 'Regression Merge Lose', 'rifts', 'gear', 'fixture')`,
    `INSERT INTO character_items (character_id, gear_slug, qty) VALUES (${Number(charId)}, '${LOSE}', 1)`,
    `INSERT INTO character_items (character_id, gear_slug, qty, notes) VALUES (${npcId}, '${LOSE}', 4, 'kept in the library')`,
    `INSERT INTO campaign_items (campaign_id, gear_slug, qty, added_by) VALUES (${Number(campaignId)}, '${LOSE}', 2, 'regression@localhost')`,
    `INSERT INTO campaign_items (campaign_id, gear_slug, qty, added_by, removed_at, removed_by) VALUES (${Number(campaignId)}, '${LOSE}', 1, 'regression@localhost', datetime('now'), 'regression@localhost')`,
  ].join(';\n') + ';\n', 'utf8');
  const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
  check('the gear merge fixture is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  const shelved = await api('POST', '/npc-library', { character_id: npcId });
  const entryId = Number(shelved.body.entry?.id) || 0;
  // Asked of the database: no route returns an entry's whole sheet.
  const sheetOf = async () => {
    const [entry] = q(`SELECT sheet FROM npc_library WHERE id = ${entryId}`);
    return entry ? JSON.parse(entry.sheet) : undefined;
  };
  const shelfBefore = await sheetOf();
  check('an NPC holding the losing row is kept in the library',
    shelved.status === 201 && (shelfBefore?.items || []).filter((i) => i.gear_slug === LOSE).length === 1,
    JSON.stringify(shelfBefore?.items ?? shelved.body));
  q(`DELETE FROM characters WHERE id = ${npcId}`);

  const ids = Object.fromEntries(q(`SELECT slug, id FROM gear WHERE slug IN ('${KEEP}', '${LOSE}')`)
    .map((r) => [r.slug, r.id]));
  const merged = await api('POST', '/catalogs/duplicates?catalog=gear', { keep_id: ids[KEEP], remove_id: ids[LOSE] });
  check('a gear merge succeeds with the losing row on a sheet and in the stash, held and removed',
    merged.status === 200 && merged.body.ok === true, JSON.stringify(merged.body).slice(0, 300));
  const repointed = Object.fromEntries((merged.body.repointed || []).map((r) => [r.table, r.rows]));
  check('and its response names both tables it repointed',
    repointed.character_items === 1 && repointed.campaign_items === 2, JSON.stringify(merged.body.repointed));

  const sheet = q(`SELECT gear_slug FROM character_items WHERE gear_slug IN ('${KEEP}', '${LOSE}')`);
  check('the sheet item now carries the keeper\'s slug',
    sheet.length === 1 && sheet[0].gear_slug === KEEP, JSON.stringify(sheet));
  const stash = q(`SELECT gear_slug, removed_at IS NOT NULL AS removed FROM campaign_items WHERE gear_slug IN ('${KEEP}', '${LOSE}') ORDER BY removed`);
  check('and both stash rows do, the soft-removed one included',
    JSON.stringify(stash.map((r) => [r.gear_slug, r.removed])) === JSON.stringify([[KEEP, 0], [KEEP, 1]]),
    JSON.stringify(stash));
  const left = q(`SELECT slug FROM gear WHERE slug IN ('${KEEP}', '${LOSE}')`).map((r) => r.slug);
  check('the losing gear row is gone and the keeper stays', JSON.stringify(left) === JSON.stringify([KEEP]),
    JSON.stringify(left));
  const redirects = q(`SELECT from_key, to_id, reason FROM catalog_redirects WHERE catalog = 'gear' AND to_id = ${Number(ids[KEEP]) || 0} ORDER BY from_key`);
  check('and the old slug and name redirect to the keeper',
    JSON.stringify(redirects.map((r) => [r.from_key, r.reason]))
      === JSON.stringify([['Regression Merge Lose', 'merge'], [LOSE, 'merge']]),
    JSON.stringify(redirects));

  const shelfNote = (merged.body.repointed || []).find((r) => r.table === 'npc_library');
  check('and it lists the library entry it rewrote',
    shelfNote?.rows === 1 && JSON.stringify(shelfNote.entries) === JSON.stringify([entryId]),
    JSON.stringify(merged.body.repointed));
  check('and skipped nothing: the library text it read matched the stored text',
    JSON.stringify(merged.body.skipped) === '[]', JSON.stringify(merged.body.skipped));
  const shelfAfter = await sheetOf();
  check('the library copy names the keeper, and nothing else in it changed',
    !!shelfBefore && JSON.stringify(shelfAfter) === JSON.stringify({ ...shelfBefore,
      items: shelfBefore.items.map((i) => (i.gear_slug === LOSE ? { ...i, gear_slug: KEEP } : i)) }),
    JSON.stringify(shelfAfter?.items));
  const pulled = await api('POST', `/npc-library/${entryId}/pull`, { campaign_id: campaignId });
  const pulledId = Number(pulled.body.character?.id) || 0;
  const pulledItems = pulledId ? (await api('GET', `/characters/${pulledId}`)).body.items || [] : [];
  check('and pulling it after the merge puts the kept item on the new sheet',
    pulled.status === 201 && pulledItems.some((i) => i.gear_slug === KEEP && i.qty === 4 && i.item_name === 'Regression Merge Keep'),
    JSON.stringify({ status: pulled.status, body: pulled.body, items: pulledItems.map((i) => i.gear_slug) }));

  const cleanup = join(state, 'gear-merge-cleanup.sql');
  writeFileSync(cleanup, [
    `DELETE FROM npc_library WHERE id = ${entryId}`,
    `DELETE FROM characters WHERE id IN (${npcId}, ${pulledId})`,
    `DELETE FROM character_items WHERE gear_slug IN ('${KEEP}', '${LOSE}')`,
    `DELETE FROM campaign_items WHERE gear_slug IN ('${KEEP}', '${LOSE}')`,
    `DELETE FROM catalog_redirects WHERE catalog = 'gear' AND from_key IN ('${LOSE}', 'Regression Merge Lose')`,
    `DELETE FROM gear WHERE slug IN ('${KEEP}', '${LOSE}')`,
  ].join(';\n') + ';\n', 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  check('the gear merge fixture is removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── renaming a slug takes the rows that point at it along ───────────────────
// A catalog slug is stored in other tables. Six of those columns are foreign
// keys with no ON UPDATE, so renaming a referenced gear, vessel or creature row
// was a 500; three more places have no key at all, so the rename succeeded and
// stranded them (a notable NPC lost its attacks in the Codex, silently). One
// fixture row per catalog here, every table that points at it holding a row,
// and the slug renamed through the editor's own route.
//
// The notable NPC and the creature share one slug on purpose: stat_attacks
// holds both kinds in one column, so renaming one must leave the other's alone.
{
  const exec = (name, sql) => {
    const file = join(state, name);
    writeFileSync(file, sql.join(';\n') + ';\n', 'utf8');
    return wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', file]);
  };
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((x) => x.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    return [];
  };
  const OLD = 'regression-rename-old', NEW = 'regression-rename-new';
  const both = `('${OLD}', '${NEW}')`;
  const REFS = {
    gear: [['character_items', 'gear_slug'], ['campaign_items', 'gear_slug']],
    vehicles: [['vehicle_locations', 'vehicle_slug'], ['vehicle_weapons', 'vehicle_slug'],
      ['character_vehicles', 'vehicle_slug'], ['gear', 'vehicle_slug']],
    creatures: [['creature_locations', 'creature_slug'], ['stat_attacks', 'owner_slug', 'creature']],
    notableNpcs: [['stat_attacks', 'owner_slug', 'notable_npc']],
  };
  const TABLES = { gear: 'gear', vehicles: 'vehicles', creatures: 'creatures', notableNpcs: 'notable_npcs' };
  const seeded = exec('slug-rename-fixture.sql', [
    ...Object.values(TABLES).map((t) => `INSERT INTO ${t} (slug, name, system, source_book) VALUES ('${OLD}', 'Regression Rename', 'rifts', 'fixture')`),
    `UPDATE gear SET vehicle_slug = '${OLD}' WHERE slug = '${OLD}'`,
    `INSERT INTO character_items (character_id, gear_slug, qty) VALUES (${Number(charId)}, '${OLD}', 1)`,
    `INSERT INTO campaign_items (campaign_id, gear_slug, qty, added_by, removed_at) VALUES (${Number(campaignId)}, '${OLD}', 2, 'regression@localhost', datetime('now'))`,
    `INSERT INTO vehicle_locations (vehicle_slug, location, mdc) VALUES ('${OLD}', 'Main Body', 100)`,
    `INSERT INTO vehicle_weapons (vehicle_slug, ordinal, name) VALUES ('${OLD}', 1, 'Fixture Gun')`,
    `INSERT INTO character_vehicles (character_id, vehicle_slug) VALUES (${Number(charId)}, '${OLD}')`,
    `INSERT INTO creature_locations (creature_slug, location, sdc) VALUES ('${OLD}', 'Head', '2D6')`,
    `INSERT INTO stat_attacks (owner_kind, owner_slug, name, damage) VALUES ('notable_npc', '${OLD}', 'Fixture Pistol', '2D6'), ('creature', '${OLD}', 'Fixture Claws', '1D6')`,
  ]);
  check('the slug rename fixture is seeded', seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

  for (const [catalog, refs] of Object.entries(REFS)) {
    const id = Number(q(`SELECT id FROM ${TABLES[catalog]} WHERE slug = '${OLD}'`)[0]?.id) || 0;
    const res = await api('PATCH', `/catalogs/rows?catalog=${catalog}&id=${id}`, { slug: NEW });
    check(`renaming a referenced ${catalog} slug succeeds`, id > 0 && res.status === 200 && res.body.ok === true,
      JSON.stringify({ status: res.status, body: res.body }).slice(0, 300));
    const own = q(`SELECT slug FROM ${TABLES[catalog]} WHERE slug IN ${both}`).map((r) => r.slug);
    check(`and the ${catalog} row holds the new slug`, JSON.stringify(own) === JSON.stringify([NEW]), JSON.stringify(own));
    for (const [table, column, kind] of refs) {
      const held = q(`SELECT ${column} AS slug FROM ${table} WHERE ${column} IN ${both}${kind ? ` AND owner_kind = '${kind}'` : ''}`).map((r) => r.slug);
      check(`and ${table} followed the ${catalog} rename`, JSON.stringify(held) === JSON.stringify([NEW]), JSON.stringify(held));
    }
    check(`and the ${catalog} answer names each table it repointed`,
      JSON.stringify(res.body.repointed) === JSON.stringify(refs.map(([table]) => ({ table, rows: 1 }))),
      JSON.stringify(res.body.repointed));
    if (catalog === 'creatures') {
      const other = q(`SELECT owner_slug FROM stat_attacks WHERE owner_kind = 'notable_npc' AND owner_slug IN ${both}`);
      check('and the attack of a notable NPC with the same slug stayed where it was',
        other.length === 1 && other[0].owner_slug === OLD, JSON.stringify(other));
    }
  }
  const served = (await api('GET', '/codex?section=notables')).body.notables?.find((r) => r.slug === NEW);
  check('the Codex still serves the renamed notable NPC with its attack',
    served?.attacks?.[0]?.name === 'Fixture Pistol', JSON.stringify(served?.attacks));

  // A save that does not change the slug repoints nothing and says so.
  const gearId = Number(q(`SELECT id FROM gear WHERE slug IN ${both}`)[0]?.id) || 0;
  const same = await api('PATCH', `/catalogs/rows?catalog=gear&id=${gearId}`, { cost: 5 });
  check('and an edit that leaves the slug alone repoints nothing',
    same.status === 200 && JSON.stringify(same.body.repointed) === '[]', JSON.stringify(same.body));

  const cleaned = exec('slug-rename-cleanup.sql', [
    ...Object.values(REFS).flat().filter(([table]) => table !== 'gear')
      .map(([table, column]) => `DELETE FROM ${table} WHERE ${column} IN ${both}`),
    `DELETE FROM catalog_redirects WHERE from_key IN ${both}`,
    ...Object.values(TABLES).map((t) => `DELETE FROM ${t} WHERE slug IN ${both}`),
  ]);
  check('the slug rename fixture is removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}

// ── a skill or psionics merge keeps the loser's per-game numbers ─────────────
// skill_system_bases and psionic_system_costs are keyed on the catalog NAME with
// ON DELETE CASCADE, so the merge's DELETE took the losing row's per-game rows
// with it and the answer said nothing. The loser here holds a row for one game
// the keeper has none for, which must move, and both hold a row for a second,
// where the keeper's stays and the loser's is named as dropped.
//
// A character holds the loser too. The merge writes a sheet back only where the
// stored text still equals the text it read, so this is the proof that a text
// read through the Worker and bound back matches on a real database. The note
// carries quotes and characters outside ASCII for that reason.
{
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((x) => x.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    return [];
  };
  for (const [catalog, table, rows, nameCol, number, column, type] of [
    ['skills', 'skills', 'skill_system_bases', 'skill_name', 'base', 'skills', 'occ'],
    ['psionics', 'psionic_powers', 'psionic_system_costs', 'power_name', 'isp', 'powers', 'psionic'],
  ]) {
    const holder = `Regression ${catalog} Holder`;
    const held0 = (name) => JSON.stringify([{ type, name, note: 'caf\u00e9 \u2014 "quoted" \u{1F409}' }]);
    const KEEP = `Regression ${catalog} Keep`, LOSE = `Regression ${catalog} Lose`;
    const both = `('${KEEP}', '${LOSE}')`;
    const fixture = join(state, `${catalog}-merge-fixture.sql`);
    writeFileSync(fixture, [
      `INSERT INTO ${table} (name, source_book) VALUES ('${KEEP}', 'fixture'), ('${LOSE}', 'fixture')`,
      `INSERT INTO ${rows} (${nameCol}, system, ${number}, source_book) VALUES ('${LOSE}', 'rifts', 11, 'fixture'), ('${LOSE}', 'nightbane', 22, 'fixture'), ('${KEEP}', 'nightbane', 33, 'fixture')`,
      `INSERT INTO characters (campaign_id, player_email, name, class_id, ${column}) VALUES (${Number(campaignId)}, 'regression@localhost', '${holder}', '${cls.id}', '${held0(LOSE)}')`,
    ].join(';\n') + ';\n', 'utf8');
    const seeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', fixture]);
    check(`the ${catalog} merge fixture is seeded`, seeded.status === 0, cleanErr(seeded.stderr || seeded.stdout || ''));

    const ids = Object.fromEntries(q(`SELECT name, id FROM ${table} WHERE name IN ${both}`).map((r) => [r.name, r.id]));
    const merged = await api('POST', `/catalogs/duplicates?catalog=${catalog}`, { keep_id: ids[KEEP], remove_id: ids[LOSE] });
    check(`a ${catalog} merge succeeds with per-game rows on both sides`,
      merged.status === 200 && merged.body.ok === true, JSON.stringify(merged.body).slice(0, 300));

    const sheet = q(`SELECT id, ${column} AS payload FROM characters WHERE name = '${holder}'`);
    check(`the ${catalog} merge rewrites the sheet holding the loser, lists it, and skips none`,
      sheet.length === 1 && sheet[0].payload === held0(KEEP)
        && JSON.stringify(merged.body.repointed) === JSON.stringify([{ character_id: sheet[0].id, character: holder }])
        && JSON.stringify(merged.body.skipped) === '[]',
      JSON.stringify({ sheet, repointed: merged.body.repointed, skipped: merged.body.skipped }));

    const held = q(`SELECT ${nameCol} AS name, system, ${number} AS n FROM ${rows} WHERE ${nameCol} IN ${both} ORDER BY system`);
    check(`the ${catalog} keeper takes the loser's row for the game it had none for, and keeps its own for the other`,
      JSON.stringify(held.map((r) => [r.name, r.system, r.n]))
        === JSON.stringify([[KEEP, 'nightbane', 33], [KEEP, 'rifts', 11]]),
      JSON.stringify(held));
    const named = (list) => JSON.stringify((list || []).map((r) => [r.system, r[number]]));
    check(`and the ${catalog} answer names the row it moved and the row it dropped, with their numbers`,
      named(merged.body.per_game_moved) === '[["rifts",11]]' && named(merged.body.per_game_dropped) === '[["nightbane",22]]',
      JSON.stringify({ moved: merged.body.per_game_moved, dropped: merged.body.per_game_dropped }) + ' in keys ' + Object.keys(merged.body).join());

    const cleanup = join(state, `${catalog}-merge-cleanup.sql`);
    writeFileSync(cleanup, [
      `DELETE FROM characters WHERE name = '${holder}'`,
      `DELETE FROM ${rows} WHERE ${nameCol} IN ${both}`,
      `DELETE FROM catalog_redirects WHERE catalog = '${catalog}' AND from_key = '${LOSE}'`,
      `DELETE FROM ${table} WHERE name IN ${both}`,
    ].join(';\n') + ';\n', 'utf8');
    const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
    check(`the ${catalog} merge fixture is removed again`, cleaned.status === 0
      && q(`SELECT name FROM ${table} WHERE name IN ${both}`).length === 0, cleanErr(cleaned.stderr || ''));
  }
}
}
