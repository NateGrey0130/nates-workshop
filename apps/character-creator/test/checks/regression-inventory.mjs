// What a sheet carries: gear added by slug, a typed override, and the party stash
// both ways, a part-used weapon included.
//
// Part of regression.mjs step [5/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

export async function inventoryChecks({ check, api, items, charId, campaignId }) {
// By SLUG, not id — the catalog exposes ids but this endpoint keys on the slug,
// because class markdown cites gear that way and one spelling is enough.
const gearRow = items.body.items.find((i) => i.slug) || items.body.items[0];
const added = await api('POST', `/characters/${charId}/items`, { slug: gearRow.slug, qty: 2 });
check('gear is added to the inventory', added.status === 201 || added.status === 200, added.body);
const itemId = added.body.id ?? added.body.item?.id;

const badSlug = await api('POST', `/characters/${charId}/items`, { slug: 'no-such-item-anywhere', qty: 1 });
check('an unknown gear slug is refused', badSlug.status === 400, badSlug.body);
const noRef = await api('POST', `/characters/${charId}/items`, { qty: 1 });
check('an item with neither slug nor custom_name is refused', noRef.status === 400, noRef.body);
const freeform = await api('POST', `/characters/${charId}/items`, { custom_name: 'A thing from play', qty: 1 });
check('a freeform item is accepted', freeform.status === 201, freeform.body);

// ── inventory is keyed on the slug and on nothing else — RETRO-AUDIT R21 ──
//
// `gear_slug` was added beside `item_id` by migration 044 and this block used
// to assert the two never drifted apart. Migration 046 dropped the id, so the
// invariant is stronger and simpler: the slug is the only key there is, and a
// row must come back carrying it and NOT carrying an id.
//
// The id is still what the wizard POSTs - `character_drafts.state` holds raw
// gear ids in its JSON - so the wire format outliving the column is the point,
// not an oversight. The slug is derived inside the insert statement.
{
  const addedRow = added.body.item ?? added.body;
  check('adding gear writes the portable slug',
    addedRow.gear_slug === gearRow.slug,
    `gear_slug ${JSON.stringify(addedRow.gear_slug)} for slug ${gearRow.slug}`);
  check('and the row carries no gear id at all any more',
    !('item_id' in addedRow),
    `item_id is still on the row: ${JSON.stringify(addedRow.item_id)}`);
  check('and the freeform item gets no key',
    (freeform.body.item ?? freeform.body).gear_slug == null,
    JSON.stringify((freeform.body.item ?? freeform.body).gear_slug));

  // The sheet's read joins on the slug and has no id arm left to fall back on,
  // so the item has to come BACK with its catalog row attached - a join that
  // silently matched nothing would leave item_name null and render as a bare
  // custom line.
  const sheet = await api('GET', `/characters/${charId}`);
  // `items` is returned at the TOP level of the sheet payload, not under
  // `character` - the first version of this check looked in the wrong place and
  // reported a join failure that was its own.
  const held = (sheet.body.items || []).find((i) => i.gear_slug === gearRow.slug);
  check('and the slug-joined read still resolves the catalog row',
    !!held && held.item_name === gearRow.name,
    held ? `item_name ${JSON.stringify(held.item_name)}` : 'row not found on the sheet');
}

if (itemId) {
  const patched = await api('PATCH', `/characters/${charId}/items/${itemId}`, { qty: 3, equipped: true });
  check('an inventory row can be updated', patched.status === 200, patched.body);
  const removed = await api('DELETE', `/characters/${charId}/items/${itemId}`);
  check('and soft-removed', removed.status === 200, removed.body);
  const after = await api('GET', `/characters/${charId}`);
  const stillThere = (after.body.items || []).some((i) => i.id === itemId && !i.removed_at);
  check('a removed row leaves the active inventory', !stillThere);
}

// ── a typed override is text or a number, never something nested ────────────
// The sheet draws these values, and until this was checked the route stored
// whatever shape arrived. What the sheet itself sends is a flat object of
// strings, so that is all the route takes.
{
  const before = (await api('GET', `/characters/${charId}`)).body.character || {};
  const typed = await api('PATCH', `/characters/${charId}`, { saves: { psionics_target: '12' }, combat: { punch: '1D4' } });
  check('a typed override is stored: a number as text, and a line of text', typed.status === 200, typed.body);
  const nested = await api('PATCH', `/characters/${charId}`, { saves: { psionics_target: { toString: 'x' } } });
  check('an override that is an object is refused',
    nested.status === 400 && /text and numbers only/.test(nested.body?.error || ''), nested.body);
  const listed = await api('PATCH', `/characters/${charId}`, { combat: { attacks: ['4'] } });
  check('and so is one that is a list', listed.status === 400, listed.body);
  const armour = await api('PATCH', `/characters/${charId}`, { armor: [{ name: 'Plate', ar: { n: 1 } }] });
  check('and an armour slot holding one', armour.status === 400, armour.body);
  const kept = (await api('GET', `/characters/${charId}`)).body.character || {};
  check('a refused write changed nothing', kept.saves?.psionics_target === '12' && kept.combat?.punch === '1D4',
    JSON.stringify({ saves: kept.saves, combat: kept.combat }));
  const restored = await api('PATCH', `/characters/${charId}`, { saves: before.saves || {}, combat: before.combat || {} });
  check('and the character is put back as it was', restored.status === 200, restored.body);
}

// ── the party stash, both ways ──────────────────────────────────────────────
// Part of a stack claimed onto a sheet, and an item handed back. Each is a
// batch whose two halves are one fact - left one place, arrived at the other -
// so each is checked from BOTH ends, never from the response alone. The stash
// had no regression coverage at all before this.
{
  const ARROWS = 'Regression arrows';
  const stashRows = async () => ((await api('GET', `/campaigns/${campaignId}/items?include_removed=1`)).body.items || [])
    .filter((i) => i.custom_name === ARROWS);
  const sheetRows = async () => ((await api('GET', `/characters/${charId}`)).body.items || [])
    .filter((i) => i.custom_name === ARROWS && !i.removed_at);

  const put = await api('POST', `/campaigns/${campaignId}/items`, { custom_name: ARROWS, qty: 12 });
  const stashId = put.body.item?.id;
  check('a stack of twelve goes into the party stash', put.status === 201 && !!stashId, put.body);

  const over = await api('POST', `/campaigns/${campaignId}/items/${stashId}`, { claim_for_character_id: charId, qty: 13 });
  check('claiming more than the stack holds is refused', over.status === 400, over.body);

  const part = await api('POST', `/campaigns/${campaignId}/items/${stashId}`, { claim_for_character_id: charId, qty: 3 });
  check('three of the twelve can be claimed',
    part.status === 200 && part.body.claimed === 3 && part.body.left === 9, part.body);
  let rows = await stashRows();
  const heldRow = rows.find((i) => !i.removed_at);
  const takenRow = rows.find((i) => i.removed_at);
  check('and nine stay in the stash, beside a history row naming who took three',
    heldRow?.qty === 9 && takenRow?.qty === 3 && takenRow?.claimed_by_character_id === charId,
    JSON.stringify(rows.map((i) => [i.qty, i.removed_at, i.claimed_by_character_id])));
  let mine = await sheetRows();
  check('and the three arrive on the sheet', mine.length === 1 && mine[0].qty === 3,
    JSON.stringify(mine.map((i) => i.qty)));

  const back = await api('POST', `/characters/${charId}/items/${mine[0]?.id}/stash`, { qty: 1 });
  check('one can be given back to the stash', back.status === 200 && back.body.moved === 1 && back.body.left === 2, back.body);
  mine = await sheetRows();
  rows = await stashRows();
  check('and it leaves the sheet and arrives in the stash',
    mine[0]?.qty === 2 && rows.filter((i) => !i.removed_at).map((i) => i.qty).sort((a, b) => a - b).join() === '1,9',
    JSON.stringify({ sheet: mine.map((i) => i.qty), stash: rows.filter((i) => !i.removed_at).map((i) => i.qty) }));

  const rest = await api('POST', `/characters/${charId}/items/${mine[0]?.id}/stash`, {});
  check('and the rest of the row goes whole', rest.status === 200 && rest.body.moved === 2 && rest.body.left === 0, rest.body);
  check('leaving no arrows on the sheet', (await sheetRows()).length === 0);

  const again = await api('POST', `/characters/${charId}/items/${mine[0]?.id}/stash`, {});
  check('and a row already given away cannot be given twice', again.status === 404, again.body);

  const events = (await api('GET', `/characters/${charId}/events`)).body.events || [];
  check('each gift is in the play log as a stash event',
    events.filter((e) => e.kind === 'stash').length === 2,
    JSON.stringify(events.map((e) => e.kind)));
}

// ── a part-used weapon stays on the sheet ───────────────────────────────────
// campaign_items has no ammo_current, so a weapon with 3 of 20 rounds used to
// come back out of the stash with 20. Refused, as an enchanted item is (that
// refusal is checked in the enchantments block). A weapon never fired, and one
// fired and then reloaded, have nothing to lose and still move.
{
  const GUN = 'bg-20-blue-green-laser-rifle';
  const CAP = 20;
  const onSheet = async (id) => ((await api('GET', `/characters/${charId}`)).body.items || [])
    .find((i) => i.id === id && !i.removed_at);
  const inStash = async (what) => ((await api('GET', `/campaigns/${campaignId}/items?include_removed=1`)).body.items || [])
    .filter((i) => i.gear_slug === what || i.custom_name === what).length;
  const ammo = (id, from, to) => api('POST', `/characters/${charId}/events`,
    { kind: 'ammo', note: 'regression', changes: { item: { id, ammo_current: { from, to, cap: CAP } } } });
  const give = (id) => api('POST', `/characters/${charId}/items/${id}/stash`, {});
  const carry = async (item) => {
    const r = await api('POST', `/characters/${charId}/items`, { ...item, qty: 1 });
    return r.body.id ?? r.body.item?.id;
  };

  const used = await carry({ slug: GUN });
  check('the fixture weapon holds twenty', parseInt((await onSheet(used))?.item_payload, 10) === CAP,
    (await onSheet(used))?.item_payload);
  const shot = await ammo(used, 20, 3);
  check('it is fired down to three', shot.status < 300 && (await onSheet(used))?.ammo_current === 3, shot.body);
  const refused = await give(used);
  check('a weapon with 3 of 20 rounds is refused by the stash, saying why and what to do',
    refused.status === 409 && /3 of 20/.test(refused.body?.error || '') && /[Rr]eload/.test(refused.body?.error || ''),
    refused.body);
  check('and it is still on the sheet with three', (await onSheet(used))?.ammo_current === 3);
  check('and no stash row was written', (await inStash(GUN)) === 0, await inStash(GUN));

  const topped = await carry({ slug: GUN });
  await ammo(topped, 20, 3);
  await ammo(topped, 3, 20);
  check('a weapon fired and then reloaded stores the full count, not NULL', (await onSheet(topped))?.ammo_current === 20);
  const reloaded = await give(topped);
  check('and it still moves', reloaded.status === 200, reloaded.body);

  const fresh = await carry({ slug: GUN });
  const unfired = await give(fresh);
  check('and one never fired moves', unfired.status === 200, unfired.body);

  // No catalog row, so no magazine size to compare with: the count would be
  // lost whatever it is.
  const HOMEMADE = 'Regression zip gun';
  const odd = await carry({ custom_name: HOMEMADE });
  await ammo(odd, 6, 6);
  const unknown = await give(odd);
  check('a stored count with no magazine size to read is refused too', unknown.status === 409, unknown.body);
  check('and that one stays on the sheet as well',
    (await onSheet(odd))?.ammo_current === 6 && (await inStash(HOMEMADE)) === 0);

  for (const id of [used, odd]) if (await onSheet(id)) await api('DELETE', `/characters/${charId}/items/${id}`);
}
}
