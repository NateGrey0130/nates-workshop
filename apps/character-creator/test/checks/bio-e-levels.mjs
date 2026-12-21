// Bio-E level by level (plan sys-03-splicers-code, row 15).
//
// Splicers p.76-77: each level a construct rolls its pool's per-level Bio-E,
// the player spends it or banks it, a chain grows one step per item per level,
// and nothing is upgraded at creation. js/leveling.js bioEGrowth rolls the new
// rows (buildProposal carries them), each ledger row's `bought` is the purchase
// record js/bio-e.js replay derives the items and the spending from, the
// wizard's Advancement step spends each level through js/bio-e-builder.js, and
// the create validator replays the same record.
//
// The fixtures are SYNTHETIC rows in migration 101's column shape, never book
// rows, so a later data fix cannot move these checks.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildProposal, rollBioE, bioEGrowth, bioEStored } from '../../js/leveling.js';
import { bank, replay, hasRecord } from '../../js/bio-e.js';
import { withSpending, buyBioE, dropBioE, bioEOffer, bioEFindings, levelTotals, poolOf, recorded }
  from '../../js/bio-e-builder.js';
import { bioEViolations } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { bioEProblem } from '../../../../functions/api/character-creator/characters.js';
import { appDir, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Bio-E level by level (Splicers pp.76-77)'];

// Every die shows `face` while fn runs, so a roll is known in advance.
function withDice(face, fn) {
  const real = Math.random;
  Math.random = () => face;
  try { return fn(); } finally { Math.random = real; }
}

const CATALOG = [
  { slug: 't-eyes', name: 'T Eyes', grp: 'sensory', cost: 10, step_cost: null, cap: null,
    constructs: null, metabolisms: null, requires: null, replaces: null },
  { slug: 't-plates', name: 'T Plates', grp: 'defense', cost: 20, step_cost: 5, cap: 3,
    constructs: null, metabolisms: null, requires: null, replaces: null },
  { slug: 't-gun', name: 'T Gun', grp: 'ranged', cost: 30, step_cost: null, cap: null,
    constructs: '["host-armor"]', metabolisms: null, requires: '["t-eyes"]', replaces: null },
  { slug: 't-gun2', name: 'T Gun II', grp: 'ranged-upgrade', cost: 10, step_cost: null, cap: null,
    constructs: '["host-armor"]', metabolisms: null, requires: null, replaces: 't-gun' },
];
const by = (slug) => CATALOG.find((r) => r.slug === slug);

// A Dreadguard's full Host Armor (M.E.+P.E.+3D6x10, +1D4x10 per level, p.149)
// and, to watch a construct join, one Gorehound from the start and a second
// added at level 3 (a pool's `count` is 1 or more: js/parser.js
// validateBioEPools).
const DREADGUARD = { id: 'test-dreadguard', name: 'Test Dreadguard', system: 'splicers', bio_e_pools: [
  { construct: 'host-armor', dice: 'M.E.+P.E.+3D6x10', per_level: '1D4x10' },
  { construct: 'gorehound', dice: '2D6x10', per_level: null, count: 1, count_at: { 3: 1 } },
] };
const ATTRS = { ME: 10, PE: 10 };

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Bio-E level by level (Splicers pp.76-77)');
{
  // ── A level-up rolls a row per level crossed (buildProposal) ──
  const one = withDice(0, () => rollBioE(DREADGUARD, ATTRS, 1));
  const stored = bioEStored([{ ...one[0], metabolism: 'Carnivore' }, one[1]]);
  const character = { level: 1, skills: [], attributes: ATTRS, bio_e: stored };
  const prop = withDice(0, () => buildProposal(character, DREADGUARD, 3));
  const armor = prop.bio_e?.find((e) => e.construct === 'host-armor');
  check('levelling a Dreadguard from 1 to 3 adds a ledger row per level, rolled on its per_level dice',
    armor?.ledger.map((r) => `${r.level}:${r.rolled}`).join() === '1:50,2:10,3:10',
    JSON.stringify(prop.bio_e));
  check('and every new row banks what it rolled, nothing spent',
    armor?.ledger[1].spent === null && armor.ledger[1].banked === 60 && armor.ledger[2].banked === 70
      && armor.metabolism === 'Carnivore', JSON.stringify(armor?.ledger));
  const hounds = prop.bio_e?.filter((e) => e.construct === 'gorehound') || [];
  check('a construct the class adds at a crossed level joins with its first roll',
    hounds.length === 2 && JSON.stringify(hounds[0].ledger.map((r) => r.level)) === '[1]'
      && hounds[1].ledger.length === 1 && hounds[1].ledger[0].level === 3 && hounds[1].ledger[0].rolled === 20,
    JSON.stringify(hounds));
  check('the stored JSON text is read as the array', JSON.stringify(withDice(0,
    () => buildProposal({ ...character, bio_e: JSON.stringify(stored) }, DREADGUARD, 3)).bio_e) === JSON.stringify(prop.bio_e));
  check('the rows the character already held are kept as they were',
    JSON.stringify(armor?.ledger[0]) === JSON.stringify({ ...stored[0].ledger[0], banked: 50 }));
  check('a character holding no bio_e is proposed none', !('bio_e' in buildProposal({ level: 1, skills: [] }, DREADGUARD, 3)));
  check('a construct no slot accounts for is kept, not dropped',
    bioEGrowth(DREADGUARD, [...stored, { construct: 'wing-pack', metabolism: null, ledger: [], items: [] }], 1, 2)
      .some((e) => e.construct === 'wing-pack'));

  // ── Spending a later level (the Advancement step) ──
  const cls = { ...DREADGUARD, bio_e_pools: [DREADGUARD.bio_e_pools[0]] };
  const rolled = withDice(0, () => rollBioE(cls, ATTRS, 4));
  const start = withSpending({ ...rolled[0], metabolism: 'Carnivore' }, CATALOG);
  const pool = poolOf(cls, start);
  const buy = (e, slug, lvl) => buyBioE(e, pool, by(slug), CATALOG, lvl);
  const a = buy(start, 't-eyes', 1);
  const b = a.ok && buy(a.entry, 't-plates', 1);
  check('creation spends its own row: 30 of 50, 20 banked', b.ok && b.entry.ledger[0].spent === 30
    && b.entry.ledger[0].banked === 20, JSON.stringify(b.entry?.ledger || b));
  const step = buy(b.entry, 't-plates', 2);
  check('a later level may grow a held item one step, from that level\'s roll and the bank',
    step.ok && step.entry.ledger[1].spent === 5 && step.entry.ledger[1].banked === 25
      && JSON.stringify(step.entry.items.find((h) => h.slug === 't-plates')) === '{"slug":"t-plates","count":2,"level":2}',
    JSON.stringify(step.entry || step));
  const twice = buy(step.entry, 't-plates', 2);
  check('one chain step per item per level: a second step at level 2 is refused',
    !twice.ok && /already grown a step at level 2/.test(twice.reason), JSON.stringify(twice));
  const thrice = buy(step.entry, 't-plates', 3);
  check('and the next level may grow it again', thrice.ok && thrice.entry.items.find((h) => h.slug === 't-plates').count === 3,
    JSON.stringify(thrice));
  check('nothing is upgraded at creation, still', !buy(b.entry, 't-plates', 1).ok);
  const gun = buy(b.entry, 't-gun', 2);
  const gun2 = gun.ok && buy(gun.entry, 't-gun2', 3);
  check('a chain step at a later level consumes the item it grows out of',
    gun2.ok && !gun2.entry.items.some((h) => h.slug === 't-gun') && gun2.entry.items.some((h) => h.slug === 't-gun2'),
    JSON.stringify(gun2.entry?.items || gun2));
  const sameLevel = buy(gun.entry, 't-gun2', 2);
  check('and not in the level that bought it',
    !sameLevel.ok && /t-gun has already grown a step at level 2/.test(sameLevel.reason), JSON.stringify(sameLevel));
  const broke = buy(gun.entry, 't-plates', 2);
  check('a level cannot spend past its roll and the bank: level 2 spent its 10 and the 20 banked',
    !broke.ok && /level 2 has 0 Bio-E left; this costs 5/.test(broke.reason), JSON.stringify(broke));

  // Unspent banks: level 2 spends nothing, level 3 spends level 2's bank.
  const saver = buy(b.entry, 't-gun', 3);
  check('what a level does not spend banks, and the next spends it: 20 + 10 + 10 covers a 30 at level 3',
    saver.ok && saver.entry.ledger[1].spent === null && saver.entry.ledger[1].banked === 30
      && saver.entry.ledger[2].spent === 30 && saver.entry.ledger[2].banked === 10,
    JSON.stringify(saver.entry?.ledger || saver));
  check('levelTotals says what a level had: rolled, banked from before, spent, left',
    JSON.stringify(levelTotals(saver.entry, CATALOG, 3)) === '{"rolled":10,"carried":30,"spent":30,"left":10}',
    JSON.stringify(levelTotals(saver.entry, CATALOG, 3)));

  // The offer at a level: a held stepped item may grow; one bought here may be given back.
  const offer = Object.fromEntries(bioEOffer(step.entry, pool, CATALOG, 2).map((o) => [o.item.slug, o]));
  check('the level\'s offer: the step bought here can be given back, a held item says it has grown',
    offer['t-plates'].boughtHere === 1 && offer['t-plates'].held === 2 && offer['t-eyes'].boughtHere === 0,
    JSON.stringify(offer['t-plates']));
  const back = dropBioE(step.entry, 't-plates', CATALOG, 2);
  check('giving back a level\'s step refunds that level only',
    back.ok && back.entry.items.find((h) => h.slug === 't-plates').count === 1 && back.entry.ledger[1].spent === null
      && back.entry.ledger[0].spent === 30, JSON.stringify(back.entry?.ledger || back));
  const root = dropBioE(gun2.entry, 't-eyes', CATALOG, 1);
  check('an item a later purchase needed is not given back', !root.ok, JSON.stringify(root));

  // A re-roll keeps the record, and a lower roll is a finding, not a loss.
  const rerolled = withDice(0.999, () => rollBioE(cls, ATTRS, 4, { keep: [{ ...saver.entry, pool: 0, copy: 0 }], reroll: true }))[0];
  check('a re-roll keeps what each level bought', JSON.stringify(rerolled.ledger.map((r) => r.bought || []))
    === JSON.stringify(saver.entry.ledger.map((r) => r.bought || [])), JSON.stringify(rerolled.ledger));
  const short = withSpending({ ...saver.entry, ledger: saver.entry.ledger.map((r) => ({ ...r, rolled: r.level === 1 ? 30 : 0 })) }, CATALOG);
  check('a record the rolls no longer cover leaves the items held and says which level',
    short.items.length === 3 && bioEFindings([short], cls, CATALOG).some((f) => /spent at level 3 of 0 it had/.test(f)),
    JSON.stringify(bioEFindings([short], cls, CATALOG)));
  check('a construct saved before the record existed reads its items as creation purchases',
    JSON.stringify(recorded({ ledger: [{ level: 1, rolled: 50 }], items: [{ slug: 't-eyes', count: 1, level: 1 }] }).ledger[0].bought)
      === '["t-eyes"]' && hasRecord(b.entry.ledger) && !hasRecord([{ level: 1 }]));
  check('bank writes each row\'s bank from its roll and spend, never below none',
    JSON.stringify(bank([{ rolled: 10, spent: 4 }, { rolled: 5, spent: null }, { rolled: 0, spent: 50 }]).map((r) => r.banked))
      === '[6,11,0]');

  // ── The server accepts the result, and only the result ──
  const sent = bioEStored([saver.entry, ...[]]);
  const judge = (entries, level = 4) => bioEViolations({ cls, entries, rows: CATALOG, level }).map((v) => v.message);
  check('the create validator accepts a level-4 build spending levels 1 and 3', judge(sent).length === 0, judge(sent).join(' | '));
  check('and one with a step at level 2 and a chain step at level 3',
    judge(bioEStored([gun2.entry])).length === 0 && judge(bioEStored([thrice.entry])).length === 0,
    [...judge(bioEStored([gun2.entry])), ...judge(bioEStored([thrice.entry]))].join(' | '));
  check('the create endpoint keeps the record as sent', JSON.stringify(bioEProblem(sent).list) === JSON.stringify(sent));
  check('and refuses a record that is not a list of slugs',
    /bought must be a list/.test(bioEProblem([{ ...sent[0], ledger: [{ level: 1, bought: 't-eyes' }] }]).error || ''));
  const tamper = (fn) => { const c = JSON.parse(JSON.stringify(sent)); fn(c[0]); return judge(c); };
  check('two steps of one item at one level are refused',
    tamper((e) => { e.ledger[1].bought = ['t-plates', 't-plates']; e.ledger[1].spent = 10;
      e.items = e.items.map((h) => (h.slug === 't-plates' ? { ...h, count: 3, level: 2 } : h)); })
      .some((m) => /already grown a step at level 2/.test(m)));
  check('items the record did not buy are refused',
    tamper((e) => { e.items.push({ slug: 't-eyes', count: 1, level: 3 }); })
      .some((m) => /not what its purchase record bought/.test(m)));
  check('a level\'s spent that is not what its purchases cost is refused',
    tamper((e) => { e.ledger[2].spent = 0; }).some((m) => /level 3 says 0 Bio-E spent; its purchases cost 30/.test(m)));
  check('a ledger past the character\'s level is refused',
    judge(sent, 3).some((m) => /runs to level 4, past the character's 3/.test(m)), judge(sent, 3).join(' | '));
  // The gun bought at level 2 takes all 30 there, so level 3 has its own 10:
  // the T Gun II (10) fits and the plates' step (5) does not.
  const overspent = tamper((e) => { e.ledger[1].bought = ['t-gun']; e.ledger[2].bought = ['t-gun2', 't-plates']; });
  check('a record spending past a level\'s roll and bank is refused',
    overspent.some((m) => /level 3 has 0 Bio-E left; this costs 5/.test(m)), overspent.join(' | '));
  check('a construct without a record keeps the creation-only rules',
    bioEViolations({ cls, rows: CATALOG, level: 4, entries: [{ construct: 'host-armor', metabolism: 'Carnivore',
      ledger: [{ level: 1, rolled: 50 }, { level: 2, rolled: 10 }], items: [{ slug: 't-eyes', count: 1, level: 2 }] }] })
      .some((v) => /dated level 2/.test(v.message)));
  check('replay judges each purchase at the moment it was made',
    !replay([{ level: 1, rolled: 99, bought: ['t-gun', 't-eyes'] }], CATALOG, { pool, metabolism: 'Carnivore' }).ok);

  // ── The Advancement step draws and spends it ──
  const app = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('each level\'s section draws its Bio-E', /\$\{bioELevelHtml\(lvl\)\}\s*<\/details>/.test(app)
    && /function bioELevelHtml\(lvl\) \{/.test(app));
  check('its summary line says what the level rolled', /\[`Bio-E \+\$\{bioE\}`\]/.test(app));
  check('arriving at Advancement settles the constructs to the starting level',
    /if \(step === ST\.ADVANCEMENT\) \{\s*rollAdvancement\(\);\s*if \(stepApplies\(ST\.BIO_E\)\) settleBioESpending\(\);/.test(app));
  check('the handlers spend at the level they were drawn for',
    /buyBioE\(e, poolOf\(S\.cls, e\), item, S\.bioECatalog, lvl \?\? undefined\)/.test(app)
      && /dropBioE\(e, item\.slug, S\.bioECatalog, lvl \?\? undefined\)/.test(app));

  // ── A live level-up on the sheet (row 15b) ──
  // level-confirm rolls the crossed levels with bioEGrowth, as the proposal
  // does, banks them unspent, and judges the result with bioEViolations.
  const confirm = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator', 'characters', '[id]',
    'level-confirm.js'), 'utf8');
  check('level-confirm rolls the levels crossed into the stored bio_e, under the level guard',
    /bioEGrowth\(cls, character\.bio_e, character\.level, toLevel,/.test(confirm)
      && /sets\.push\('bio_e = \?'\)/.test(confirm) && /WHERE id = \? AND level = \?/.test(confirm));
  check('and hands the result and its items to the validator',
    /bioE: bioEAfter,\s*bioERows: bioEAfter \? await loadBioERows\(env, bioEAfter\) : null/.test(confirm));
  // A level-4 Host Armor that spent at levels 1 and 3 climbs to 5: one new row,
  // nothing spent, and the result still stands.
  const at4 = bioEStored([saver.entry]);
  const at5 = withDice(0, () => bioEGrowth(cls, at4, 4, 5, ATTRS));
  check('a level-up adds one row per construct, rolled, nothing spent, banking on what it had',
    at5?.[0]?.ledger.length === 5 && at5[0].ledger[4].level === 5 && at5[0].ledger[4].rolled === 10
      && at5[0].ledger[4].spent === null && at5[0].ledger[4].banked === 30
      && JSON.stringify(at5[0].ledger.slice(0, 4)) === JSON.stringify(at4[0].ledger)
      && JSON.stringify(at5[0].items) === JSON.stringify(at4[0].items), JSON.stringify(at5?.[0]?.ledger));
  check('and the levelled constructs still pass bioEViolations at the new level',
    judge(at5, 5).length === 0, judge(at5, 5).join(' | '));

  // ── "Re-roll level N" re-rolls that level's Bio-E (row 15b) ──
  // Level 1 rolled 30 and bought T Eyes (10, banks 20); level 2 rolled 30 and
  // bought T Gun (30 of 50, banks 20); level 3 rolled 10 and bought T Plates
  // (20 of 30). A 1D4x10 re-roll of level 2 comes in at 40 or at 10.
  const hand = { ...rolled[0], metabolism: 'Carnivore', ledger: rolled[0].ledger.map((r) => ({ ...r,
    rolled: { 1: 30, 2: 30, 3: 10, 4: 10 }[r.level],
    ...({ 1: { bought: ['t-eyes'] }, 2: { bought: ['t-gun'] }, 3: { bought: ['t-plates'] } }[r.level] || {}) })) };
  const held = withSpending(hand, CATALOG);
  const again = (face) => withSpending(withDice(face, () => rollBioE(cls, ATTRS, 4, { keep: [held], levels: [2] }))[0], CATALOG);
  const high = again(0.999);
  check('re-rolling level 2 rolls level 2 only: every other row as it stood',
    high.ledger[1].rolled === 40 && [0, 2, 3].every((i) => high.ledger[i].rolled === held.ledger[i].rolled),
    JSON.stringify(high.ledger));
  check('and keeps what each level bought while the new total still pays for it',
    JSON.stringify(high.ledger.map((r) => r.bought || [])) === JSON.stringify(held.ledger.map((r) => r.bought || []))
      && bioEFindings([high], cls, CATALOG).length === 0, bioEFindings([high], cls, CATALOG).join(' | '));
  const low = again(0);
  check('a lower re-roll keeps the purchases and the wizard names the overspend',
    low.ledger[1].rolled === 10 && low.items.length === 3
      && bioEFindings([low], cls, CATALOG).some((f) => /20 Bio-E spent at level 3 of 10 it had/.test(f)),
    bioEFindings([low], cls, CATALOG).join(' | '));
  check('"Re-roll level N" re-rolls that level\'s Bio-E, and "every level" levels 2 up',
    /function rerollAdvancement\(level\) \{\s*rollAdvancement\(!level, level \|\| null\);\s*rerollBioELevels\(level \|\| null\);/.test(app)
      && /rollBioE\(S\.cls, chiAttrs\(\), S\.level, \{ keep: S\.bioE, levels \}\)/.test(app)
      && /\.map\(\(e\) => withSpending\(e, S\.bioECatalog\)\)/.test(app));
}
}
