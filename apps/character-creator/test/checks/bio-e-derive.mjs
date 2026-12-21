// A construct's statistics after its Bio-E purchases (plan
// sys-03-splicers-code, row 16).
//
// js/bio-e.js deriveConstruct sums a construct's printed base (Host Armor,
// Splicers pp.70-72, CONSTRUCT_BASE) and the `effects` of every item it holds,
// each counted once per step held; the sheet's Constructs box draws what it
// returns. The fixtures are SYNTHETIC rows in migration 101's column shape,
// never book rows, so a later data fix cannot move these checks.
//
// The base dice are read back off the book's OCR cache when this machine has
// it (WORKSHOP_OCR_CACHE, local-only by design), so a mistyped constant fails
// here rather than being transcribed into the check beside it.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { deriveConstruct, statText, CONSTRUCT_BASE } from '../../js/bio-e.js';
import { appPath, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Bio-E construct statistics (Splicers pp.70-72)'];

const CATALOG = [
  { slug: 't-plates', name: 'T Plates', grp: 'defense', cost: 20, step_cost: 5, cap: 3,
    effects: '{"mdc_by_location":{"Main Body":20,"arm":5}}' },
  { slug: 't-muscle', name: 'T Muscle', grp: 'anatomical', cost: 10, step_cost: null, cap: null,
    effects: { attributes: { PS: 4, Spd: 10, PP: 1 }, combat: { strike: 1, initiative: 2 } } },
  { slug: 't-shell', name: 'T Shell', grp: 'defense', cost: 15, step_cost: null, cap: null,
    effects: { mdc_by_location: { tail: '1D6x10' }, saves: { poison: 2 } } },
  { slug: 't-gun', name: 'T Gun', grp: 'ranged', cost: 30, step_cost: null, cap: null,
    damage: '2D6 M.D.', effects: null },
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Bio-E construct statistics (Splicers pp.70-72)');
{
  const bare = deriveConstruct({ construct: 'host-armor', metabolism: 'Carnivore', items: [] }, CATALOG);
  const loc = (d, key) => d.locations.find((l) => l.key === key);
  check('a bare Host Armor has its six printed locations',
    bare.locations.map((l) => l.key).join(',') === 'main_body,head,arms,hands,legs,feet',
    JSON.stringify(bare.locations.map((l) => l.key)));
  check('... its main body is the printed 4D6x10+60, nothing added',
    statText(loc(bare, 'main_body')) === '4D6x10+60', statText(loc(bare, 'main_body')));
  check('... its P.S. 4D6+10 and running speed 60+1D6x10',
    statText(bare.ps) === '4D6+10' && statText(bare.speed) === '60+1D6x10',
    `${statText(bare.ps)} / ${statText(bare.speed)}`);
  check('... and +1 to strike, parry and dodge',
    ['strike', 'parry', 'dodge'].every((k) => bare.bonuses.combat?.[k]?.add === 1), JSON.stringify(bare.bonuses));

  const built = deriveConstruct({ construct: 'host-armor', metabolism: 'Carnivore', items: [
    { slug: 't-plates', count: 3, level: 2 }, { slug: 't-muscle', count: 1, level: 1 },
    { slug: 't-shell', count: 1, level: 1 }, { slug: 't-gun', count: 1, level: 1 },
    { slug: 't-gone', count: 1, level: 1 }] }, CATALOG);
  check('three steps of +20 main body add 60 to the printed dice',
    statText(loc(built, 'main_body')) === '4D6x10+60 +60', statText(loc(built, 'main_body')));
  check('an effect naming "arm" adds to the Arms (2) the book prints',
    statText(loc(built, 'arms')) === '2D6x10+10 +15', statText(loc(built, 'arms')));
  check('a location the base does not print is added, and its dice kept as dice',
    statText(loc(built, 'tail')) === '+1D6x10', JSON.stringify(loc(built, 'tail')));
  check('attributes.PS adds to the P.S. and attributes.Spd to the running speed',
    statText(built.ps) === '4D6+10 +4' && statText(built.speed) === '60+1D6x10 +10',
    `${statText(built.ps)} / ${statText(built.speed)}`);
  check('a combat bonus adds to the base +1 strike; a new one is listed; parry stays +1',
    built.bonuses.combat.strike.add === 2 && built.bonuses.combat.initiative.add === 2
      && built.bonuses.combat.parry.add === 1, JSON.stringify(built.bonuses.combat));
  check('other attributes and saves are summed by group',
    built.bonuses.attributes?.PP?.add === 1 && built.bonuses.saves?.poison?.add === 2,
    JSON.stringify(built.bonuses));
  check('every held item is listed with its count and damage; an unknown slug is named',
    built.items.length === 4 && built.items[0].count === 3 && built.items[3].damage === '2D6 M.D.'
      && built.unknown.join() === 't-gone', JSON.stringify({ items: built.items, unknown: built.unknown }));

  const pack = deriveConstruct({ construct: 'wing-pack', items: [{ slug: 't-muscle', count: 1 }] }, CATALOG);
  check('a construct with no printed base shows only what Bio-E added',
    pack.locations.length === 0 && statText(pack.ps) === '+4' && pack.bonuses.combat?.strike?.add === 1
      && !pack.bonuses.combat.parry, JSON.stringify(pack));
  check('deriveConstruct touches nothing it was given', (() => {
    const e = { construct: 'host-armor', items: [{ slug: 't-plates', count: 2 }] };
    const before = JSON.stringify([e, CATALOG]);
    deriveConstruct(e, CATALOG);
    return JSON.stringify([e, CATALOG]) === before;
  })());

  // The constants against the page they were read off. OCR reads 1 as I or l
  // and 0 as O, so a dice token is normalised before it is compared.
  const cache = process.env.WORKSHOP_OCR_CACHE;
  const dir = cache ? join(cache, 'splicers', 'txt') : null;
  if (!dir || !existsSync(join(dir, 'p072.txt')) || !existsSync(join(dir, 'p073.txt'))) {
    console.log('  (Splicers OCR cache not on this machine: the base dice are not read back against pp.71-72)');
  } else {
    const norm = (s) => s.replace(/\s+/g, '').replace(/[Il]/g, '1').replace(/O/g, '0');
    const p71 = readFileSync(join(dir, 'p072.txt'), 'utf8');
    const p72 = readFileSync(join(dir, 'p073.txt'), 'utf8');
    const printed = (label) => {
      const m = p71.match(new RegExp(label + '[^:]*:\\s*([0-9IlO]D[0-9IlO]+x[0-9IlO]+\\s*\\+\\s*[0-9IlO]+)'));
      return m ? norm(m[1]) : null;
    };
    const HA = CONSTRUCT_BASE['host-armor'];
    const LABEL = { main_body: 'Main Body', head: 'Head', arms: 'Anns \\(2\\)', hands: 'Hands \\(2\\)',
      legs: 'Legs \\(2\\)', feet: 'Feet \\(2\\)' };
    const wrong = HA.locations.filter((l) => printed(LABEL[l.key]) !== l.dice)
      .map((l) => `${l.key}: ours ${l.dice}, page ${printed(LABEL[l.key])}`);
    check('every Host Armor location\'s dice are the ones printed on p.71', wrong.length === 0, wrong.join('; '));
    const ps = p72.match(/Physical Strength \(P\.S\.\):\s*([0-9IlO]D[0-9IlO]+\s*\+\s*[0-9IlO]+)/);
    check('Host Armor\'s P.S. is the 4D6+10 printed on p.72', ps && norm(ps[1]) === HA.ps, ps?.[1]);
    check('... and its reflexes the +1 strike, parry and dodge printed there',
      /adds \+ ?1 to strike, parry and dodge/.test(p72.replace(/\s+/g, ' ')));
  }

  // The sheet draws every construct the character holds, through this.
  const sheet = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet draws its Constructs box through deriveConstruct',
    /deriveConstruct\(/.test(sheet) && /box\('Constructs'/.test(sheet));
}
}
