// Spending a Splicer's Bio-E (plan sys-03-splicers-code, row 12).
//
// `js/bio-e.js` holds the rules the builder, the create validator and the
// ledger all decide with: what a construct may buy (its construct list, its
// pool's groups, the metabolism gate, `requires`), what the next purchase
// costs (`cost`, then `step_cost`, refused past `cap`), a chain step consuming
// the item it replaces, and the per-level ledger (Splicers p.77: unspent Bio-E
// banks to the next level; nothing is upgraded at creation; one step per item
// per level).
//
// The fixtures are SYNTHETIC rows in migration 101's column shape, never book
// rows, so a later data fix cannot move these checks.

import { allowed, price, applyReplaces, spend, isUpgrade, stepAllowed, countHeld } from '../../js/bio-e.js';
import { check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Bio-E spending rules (Splicers p.77)'];

// Six made-up items. Two JSON columns as stored text, one already parsed, so
// both arrive the way a caller may hand them over.
const ITEMS = {
  eyes: { slug: 'test-eyes', name: 'Test Eyes', grp: 'sensory', cost: 10, step_cost: null, cap: null,
    constructs: '["host-armor","war-mount"]', metabolisms: null, requires: null, replaces: null },
  plates: { slug: 'test-plates', name: 'Test Plates', grp: 'defense', cost: 20, step_cost: 5, cap: 3,
    constructs: null, metabolisms: null, requires: null, replaces: null },
  sun: { slug: 'test-sun-cell', name: 'Test Sun Cell', grp: 'light-cell', cost: 30, step_cost: null, cap: null,
    constructs: '["host-armor"]', metabolisms: '{"only":["Photosynthetic"]}', requires: null, replaces: null },
  fang: { slug: 'test-fang', name: 'Test Fang', grp: 'melee', cost: 15, step_cost: null, cap: null,
    constructs: null, metabolisms: { except: ['herbivore'] }, requires: null, replaces: null },
  gun: { slug: 'test-gun', name: 'Test Gun', grp: 'ranged', cost: 40, step_cost: null, cap: null,
    constructs: '["host-armor"]', metabolisms: null, requires: '["test-eyes"]', replaces: null },
  gun2: { slug: 'test-gun-mk2', name: 'Test Gun Mk II', grp: 'ranged-upgrade', cost: 25, step_cost: null, cap: null,
    constructs: '["host-armor"]', metabolisms: null, requires: null, replaces: 'test-gun' },
};

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Bio-E spending rules (Splicers p.77)');
{
  const I = ITEMS;
  const none = [];

  // allowed: the construct list.
  check('allowed: an item open to host-armor and war-mount is open to host-armor',
    allowed(I.eyes, 'host-armor', null, none).ok);
  const wing = allowed(I.eyes, 'wing-pack', null, none);
  check('allowed: ... and refused to a wing-pack, saying why', !wing.ok && /wing-pack/.test(wing.reason), JSON.stringify(wing));
  check('allowed: an item with no construct list is open to any construct',
    allowed(I.plates, 'gorehound', null, none).ok);

  // allowed: the pool's groups.
  check('allowed: a pool with groups [sensory] may buy a sensory item',
    allowed(I.eyes, { construct: 'host-armor', groups: ['sensory'] }, null, none).ok);
  check('allowed: ... and no defense item',
    !allowed(I.plates, { construct: 'host-armor', groups: ['sensory'] }, null, none).ok);
  check('allowed: a pool with no groups may buy from any group',
    allowed(I.plates, { construct: 'host-armor' }, null, none).ok);

  // allowed: the metabolism gate, either case.
  check('allowed: only:[Photosynthetic] admits a photosynthetic construct (case ignored)',
    allowed(I.sun, 'host-armor', 'photosynthetic', none).ok);
  check('allowed: ... refuses a carnivore', !allowed(I.sun, 'host-armor', 'Carnivore', none).ok);
  check('allowed: ... and refuses a construct with no metabolism chosen', !allowed(I.sun, 'host-armor', null, none).ok);
  check('allowed: except:[herbivore] refuses a Herbivore', !allowed(I.fang, 'gorehound', 'Herbivore', none).ok);
  check('allowed: ... and admits an omnivore and a construct with none',
    allowed(I.fang, 'gorehound', 'Omnivore', none).ok && allowed(I.fang, 'gorehound', null, none).ok);

  // allowed: requires and replaces read what is held.
  check('allowed: an item that requires test-eyes is refused without them', !allowed(I.gun, 'host-armor', null, none).ok);
  check('allowed: ... and open with them held',
    allowed(I.gun, 'host-armor', null, [{ slug: 'test-eyes', count: 1, level: 1 }]).ok);
  check('allowed: a chain step is refused when the item it replaces is not held',
    !allowed(I.gun2, 'host-armor', null, [{ slug: 'test-eyes', count: 1, level: 1 }]).ok);

  // price: cost, then step_cost, refused past cap; bought-once items.
  check('price: the first purchase costs `cost`', price(I.plates, 0).cost === 20);
  check('price: each step after costs `step_cost`', price(I.plates, 1).cost === 5 && price(I.plates, 2).cost === 5);
  const capped = price(I.plates, 3);
  check('price: a purchase past `cap` (3) is refused', !capped.ok && /3/.test(capped.reason), JSON.stringify(capped));
  check('price: an item with no step_cost is bought once', price(I.eyes, 0).cost === 10 && !price(I.eyes, 1).ok);
  check('price: no cap printed is no cap', price({ ...I.plates, cap: null }, 40).cost === 5);

  // applyReplaces: a chain step consumes the item it replaces.
  const held = [{ slug: 'test-eyes', count: 1, level: 1 }, { slug: 'test-gun', count: 1, level: 1 }];
  const after = applyReplaces(held, I.gun2);
  check('applyReplaces: buying Mk II consumes the gun it replaces and keeps the rest',
    JSON.stringify(after) === JSON.stringify([{ slug: 'test-eyes', count: 1, level: 1 }]), JSON.stringify(after));
  check('applyReplaces: the list it was given is untouched', held.length === 2 && countHeld(held, 'test-gun') === 1);
  check('applyReplaces: one of two held goes to one',
    countHeld(applyReplaces([{ slug: 'test-gun', count: 2, level: 1 }], I.gun2), 'test-gun') === 1);
  check('applyReplaces: an item that replaces nothing leaves the list as it was',
    JSON.stringify(applyReplaces(held, I.plates)) === JSON.stringify(held));

  // spend: the level's rolled plus what the level before banked.
  const ledger = [{ level: 1, rolled: 100, spent: null, banked: null },
    { level: 2, rolled: 20, spent: null, banked: null }, { level: 3, rolled: 20, spent: null, banked: null }];
  const s1 = spend(ledger, 1, 70);
  check('spend: 70 of a level\'s 100 spends, and 30 banks through every later level (30, 50, 70)',
    s1.ok && s1.ledger[0].spent === 70 && s1.ledger[0].banked === 30 && s1.ledger[1].banked === 50
      && s1.ledger[2].banked === 70, JSON.stringify(s1));
  check('spend: the ledger it was given is untouched', ledger[0].spent === null && ledger[0].banked === null);
  const over = spend(ledger, 1, 101);
  check('spend: one past the level\'s rolled Bio-E is refused', !over.ok, JSON.stringify(over));
  const s2 = spend(s1.ledger, 2, 50);
  check('spend: level 2 spends its own 20 plus the 30 banked at level 1',
    s2.ok && s2.ledger[1].spent === 50 && s2.ledger[1].banked === 0 && s2.ledger[2].banked === 20, JSON.stringify(s2));
  check('spend: ... and not one more', !spend(s1.ledger, 2, 51).ok);
  check('spend: a later level\'s Bio-E cannot be spent early (level 1 may not take level 2\'s)',
    !spend(s1.ledger, 1, 31).ok);
  const back = spend(s2.ledger, 1, 30);
  check('spend: an earlier spend that would leave a later level short is refused',
    !back.ok && /level 2/.test(back.reason), JSON.stringify(back));
  check('spend: a level the construct has no row for is refused', !spend(ledger, 4, 1).ok);

  // No chain upgrade at creation; one step per item per level.
  check('spend: an upgrade at the creation level is refused', !spend(ledger, 1, 5, { upgrade: true }).ok);
  check('spend: ... and allowed at a later level', spend(ledger, 2, 5, { upgrade: true }).ok);
  check('spend: a construct that joined at level 3 is created at 3',
    !spend([{ level: 3, rolled: 50, spent: null, banked: null }], 3, 5, { upgrade: true }).ok);
  check('isUpgrade: a further step and a chain step are upgrades; a first purchase is not',
    isUpgrade(I.plates, [{ slug: 'test-plates', count: 1, level: 1 }]) && isUpgrade(I.gun2, none) && !isUpgrade(I.plates, none));
  check('stepAllowed: an item stepped at level 2 steps no more at level 2',
    !stepAllowed([{ slug: 'test-plates', count: 2, level: 2 }], I.plates, 2).ok);
  check('stepAllowed: ... and may at level 3', stepAllowed([{ slug: 'test-plates', count: 2, level: 2 }], I.plates, 3).ok);
  check('stepAllowed: a chain step out of an item bought this level is refused',
    !stepAllowed([{ slug: 'test-gun', count: 1, level: 2 }], I.gun2, 2).ok);
}
}
