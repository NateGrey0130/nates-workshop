// The enchantments catalog, and enchanting a row of the character's inventory.
// It reads the character step [5/7] gave gear to, so it runs only after that step.
//
// Part of regression.mjs step [7/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateBonuses } from '../../js/parser.js';
import { sheetDrawableKeys } from '../../../../scripts/class-check-lib.mjs';

export async function enchantmentChecks({ check, api, appDir, charId, catalogs, items }) {
// ---------- enchantments ----------
// What an alchemist puts INTO a sword, as opposed to a sword. Printed 249-250
// sells three finished suits and then 32 PROPERTIES that go into ordinary gear,
// four to a suit and three to a weapon, cumulatively.
{
  const ench = catalogs.body.enchantments || [];
  check('/catalogs serves the enchantments catalog', ench.length === 62, `${ench.length} rows`);

  // Three families, and the book draws every one the same way: a property with
  // a price and a cap, instilled into ordinary gear.
  const armour = ench.filter((e) => e.applies_to === 'armor');
  const weapon = ench.filter((e) => e.applies_to === 'weapon');
  const charm = ench.filter((e) => e.applies_to === 'charm');
  check('eleven armour features, twenty-one weapon properties, thirty charm powers',
    armour.length === 11 && weapon.length === 21 && charm.length === 30,
    `${armour.length} / ${weapon.length} / ${charm.length}`);
  check('and nothing sits outside the three families',
    armour.length + weapon.length + charm.length === ench.length);

  // The book's caps, carried on the row so a picker enforces them from data.
  // Four to a suit; three to a weapon, and three to a ring.
  const wrongCap = ench.filter((e) => e.max_per_item !== (e.applies_to === 'armor' ? 4 : 3));
  check('and each carries the cap its family is given', wrongCap.length === 0,
    wrongCap.map((e) => `${e.slug}=${e.max_per_item}`).join(', '));

  // Color and Continual Glow are printed on BOTH sides at different prices, so
  // they are separate rows. A single row would have to pick one price and lie
  // about the other.
  for (const [a, b] of [['armor-color', 'weapon-color'],
    ['armor-continual-glow', 'weapon-continual-glow']]) {
    const x = ench.find((e) => e.slug === a);
    const y = ench.find((e) => e.slug === b);
    check(`${a} and ${b} are separate rows`, x && y && x.applies_to !== y.applies_to);
  }
  const colours = ench.filter((e) => e.name === 'Color');
  check('and the two Color rows keep their own prices',
    colours.length === 2 && new Set(colours.map((c) => c.cost)).size === 2,
    colours.map((c) => `${c.slug}=${c.cost}`).join(', '));

  // The whole affordability argument: bonuses reuse the block classes and
  // skills already use, so derive.js needs no new cases. If these stopped
  // validating, that claim would be false and nothing else would say so.
  const withBonuses = ench.filter((e) => e.bonuses);
  check('seven enchantments carry mechanical bonuses', withBonuses.length === 7,
    withBonuses.map((e) => e.slug).join(', '));

  // A bonus on a save the sheet does not render is stored, ignored, and
  // indistinguishable from one that works. Protection from Circles and from
  // Witches are real book bonuses with no save to land on, and are prose for
  // exactly that reason - so nothing here may name a key the sheet lacks.
  //
  // Read from the sheet's own SAVE_FIELDS. This was a list typed here, and it
  // named `wards` while the sheet had no such row, so it could not fail. The
  // two keys the reader adds by hand are dropped: `psionics_target` is a number
  // to roll against and `other` is a class's labelled list, and neither is a
  // save an enchantment may give a bonus to.
  const SHEET_SAVES = sheetDrawableKeys(
    readFileSync(join(appDir, '..', 'character-sheet', 'sheet.js'), 'utf8')).saves;
  SHEET_SAVES.delete('psionics_target');
  SHEET_SAVES.delete('other');
  check('the sheet\'s save list was read, not come back empty', SHEET_SAVES.has('spell_magic'),
    [...SHEET_SAVES].join(', '));
  const unrendered = withBonuses.flatMap((e) => Object.keys(e.bonuses.saves || {})
    .filter((k) => !SHEET_SAVES.has(k)).map((k) => `${e.slug}.${k}`));
  check('and no save bonus names a category the sheet cannot show',
    unrendered.length === 0, unrendered.join(', '));
  for (const slug of ['charm-protection-from-circles', 'charm-protection-from-witches']) {
    const row = ench.find((e) => e.slug === slug);
    check(`${slug} stays prose, having no save to land on`, row && !row.bonuses);
  }
  const badBonus = [];
  for (const e of withBonuses) {
    const errors = [], warnings = [];
    validateBonuses(e.bonuses, errors, warnings);
    if (errors.length) badBonus.push(`${e.slug}: ${errors.join('; ')}`);
  }
  check('and every one validates as a class or skill bonus block',
    badBonus.length === 0, badBonus.join(' | '));

  // Dice where the book prints dice. The Thunder Hammer's extra 2D6 is not a 2.
  const hammer = ench.find((e) => e.slug === 'thunder-hammer');
  check('the Thunder Hammer keeps its 2D6 as dice, not as a number',
    hammer?.bonuses?.combat?.damage === '2d6', JSON.stringify(hammer?.bonuses));
  const sharp = ench.find((e) => e.slug === 'eternally-sharp-blade');
  check('and the Eternally Sharp Blade keeps its flat +3',
    sharp?.bonuses?.combat?.damage === 3, JSON.stringify(sharp?.bonuses));

  // A price that is really a formula keeps the formula. Magic S.D.C. is the
  // most-used armour feature and the one gear.sdc exists to make possible.
  const magicSdc = ench.find((e) => e.slug === 'magic-sdc');
  check('Magic S.D.C. keeps its per-unit rate and its caps',
    magicSdc && magicSdc.cost === 2000 && /20 S\.D\.C\..*200.*100/.test(magicSdc.cost_note || ''),
    JSON.stringify(magicSdc?.cost_note));

  // The instance column, decoded. An item nobody has enchanted must read as an
  // empty array, not as null - a sheet mapping over it would throw.
  const held = await api('GET', `/characters/${charId}`);
  const anyItem = (held.body.items || [])[0];
  check('an unenchanted inventory row decodes to an empty array',
    anyItem && Array.isArray(anyItem.enchantments) && anyItem.enchantments.length === 0,
    JSON.stringify(anyItem?.enchantments));

  // -- instilling one, and everything the server must refuse ----------------
  //
  // The rules are the book's, and the server is where they live: the sheet is
  // not the only caller, and a stored slug that resolves to nothing renders as
  // a slug forever.
  // /items projects `category`, which is what says armour from weapon.
  const gearRows = (items.body.items || []).filter((g) => ['armor', 'weapon'].includes(g.category));
  const armourRow = gearRows.find((g) => g.category === 'armor');
  const weaponRow = gearRows.find((g) => g.category === 'weapon');
  check('the gear catalog has an armour and a weapon to enchant',
    !!armourRow && !!weaponRow, `${armourRow?.slug} / ${weaponRow?.slug}`);

  const addArm = await api('POST', `/characters/${charId}/items`, { slug: armourRow.slug, qty: 1 });
  const addWep = await api('POST', `/characters/${charId}/items`, { slug: weaponRow.slug, qty: 1 });
  check('both are added to the inventory',
    [200, 201].includes(addArm.status) && [200, 201].includes(addWep.status),
    `${addArm.status} / ${addWep.status}`);

  const after = await api('GET', `/characters/${charId}`);
  const armId = (after.body.items || []).find((i) => i.item_slug === armourRow.slug)?.id;
  const wepId = (after.body.items || []).find((i) => i.item_slug === weaponRow.slug)?.id;

  const ok1 = await api('PATCH', `/characters/${charId}/items/${armId}`,
    { enchantments: ['noiseless-armor', 'magic-sdc'] });
  check('two armour features go into a suit of armour', ok1.status === 200, ok1.body);

  const readBack = await api('GET', `/characters/${charId}`);
  const armAfter = (readBack.body.items || []).find((i) => i.id === armId);
  check('and come back as an array of slugs, not a string',
    Array.isArray(armAfter?.enchantments)
      && armAfter.enchantments.join(',') === 'noiseless-armor,magic-sdc',
    JSON.stringify(armAfter?.enchantments));

  const enchantedGift = await api('POST', `/characters/${charId}/items/${armId}/stash`, {});
  check('an enchanted item is refused by the party stash',
    enchantedGift.status === 409 && /enchant/.test(enchantedGift.body?.error || ''), enchantedGift.body);

  // The instance, not the catalog: the weapon beside it is untouched.
  const wepAfter = (readBack.body.items || []).find((i) => i.id === wepId);
  check('the other item is not enchanted by association',
    Array.isArray(wepAfter?.enchantments) && wepAfter.enchantments.length === 0,
    JSON.stringify(wepAfter?.enchantments));

  const wrongFamily = await api('PATCH', `/characters/${charId}/items/${wepId}`,
    { enchantments: ['noiseless-armor'] });
  check('an armour feature is refused on a weapon', wrongFamily.status === 400, wrongFamily.body);

  const inWeapon = await api('PATCH', `/characters/${charId}/items/${wepId}`,
    { enchantments: ['charm-chameleon'] });
  check('and a charm power is refused on a weapon, as the book says',
    inWeapon.status === 400, inWeapon.body);

  const mixed = await api('PATCH', `/characters/${charId}/items/${armId}`,
    { enchantments: ['noiseless-armor', 'demon-slayer'] });
  check('one item cannot mix two families', mixed.status === 400, mixed.body);

  const overCap = await api('PATCH', `/characters/${charId}/items/${armId}`,
    { enchantments: ['noiseless-armor', 'magic-sdc', 'buoyancy', 'lightweight-armor',
      'weightless-armor'] });
  check('and five features will not fit in a suit that takes four',
    overCap.status === 400, overCap.body);

  const unknown = await api('PATCH', `/characters/${charId}/items/${armId}`,
    { enchantments: ['ring-of-not-a-thing'] });
  check('a slug the catalog does not have is refused', unknown.status === 400, unknown.body);

  // The cap is read off the row rather than hardcoded, so four must still fit.
  const four = await api('PATCH', `/characters/${charId}/items/${armId}`,
    { enchantments: ['noiseless-armor', 'magic-sdc', 'buoyancy', 'lightweight-armor'] });
  check('four features do fit, which is the cap the book prints', four.status === 200, four.body);

  const cleared = await api('PATCH', `/characters/${charId}/items/${armId}`, { enchantments: [] });
  check('and the list can be emptied again', cleared.status === 200, cleared.body);
}
}
