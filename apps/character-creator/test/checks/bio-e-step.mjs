// The wizard's Bio-E step (plan sys-03-splicers-code, row 13).
//
// A Splicer's constructs are spent here: a metabolism where the construct
// takes one (Host Armor, Splicers pp.72-76), the `bio_e_items` it may buy,
// filtered and priced by js/bio-e.js, its ledger rolled / spent / banked, and
// the result saved into `characters.bio_e`. js/bio-e-builder.js is what the
// step draws and its handlers call; app.js is read for the wiring.
//
// The fixtures are SYNTHETIC rows in migration 101's column shape, never book
// rows, so a later data fix cannot move these checks.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { METABOLISMS, takesMetabolism, constructLabel, poolOf, withSpending, creationTotals,
         buyBioE, dropBioE, bioEOffer, bioEFindings } from '../../js/bio-e-builder.js';
import { rollBioE, withBioEMetabolism, bioEStored } from '../../js/leveling.js';
import { bioEPayload } from '../../js/wizard-payload.js';
import { S, SESSION_KEYS, BUILD_KEYS, freshState } from '../../js/wizard-state.js';
import { appDir, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Bio-E step (Splicers pp.72-77)'];

// Every die shows `face` while fn runs, so a roll is known in advance.
function withDice(face, fn) {
  const real = Math.random;
  Math.random = () => face;
  try { return fn(); } finally { Math.random = real; }
}

const CATALOG = [
  { slug: 't-eyes', name: 'T Eyes', grp: 'sensory', cost: 10, step_cost: null, cap: null,
    constructs: '["host-armor","gorehound"]', metabolisms: null, requires: null, replaces: null },
  { slug: 't-plates', name: 'T Plates', grp: 'defense', cost: 20, step_cost: 5, cap: 3,
    constructs: null, metabolisms: null, requires: null, replaces: null },
  { slug: 't-sun', name: 'T Sun Cell', grp: 'light-cell', cost: 30, step_cost: null, cap: null,
    constructs: '["host-armor"]', metabolisms: '{"only":["Photosynthetic"]}', requires: null, replaces: null },
  { slug: 't-gun', name: 'T Gun', grp: 'ranged', cost: 40, step_cost: null, cap: null,
    constructs: '["host-armor"]', metabolisms: null, requires: '["t-eyes"]', replaces: null },
  { slug: 't-gun2', name: 'T Gun II', grp: 'ranged-upgrade', cost: 25, step_cost: null, cap: null,
    constructs: '["host-armor"]', metabolisms: null, requires: null, replaces: 't-gun' },
  { slug: 't-tail', name: 'T Tail', grp: 'tail', cost: 5, step_cost: null, cap: null,
    constructs: '["gorehound"]', metabolisms: null, requires: null, replaces: null },
];
const by = (slug) => CATALOG.find((r) => r.slug === slug);

// With every die at its least: a Host Armor of 50 (M.E. 12 + P.E. 8 + 3x10),
// and two Gorehounds of 20 that buy only sensory and tail items.
const CLS = { id: 'test-splicer', name: 'Test Splicer', bio_e_pools: [
  { construct: 'host-armor', dice: 'M.E.+P.E.+3D6x10', per_level: '1D6x10' },
  { construct: 'gorehound', dice: '2D6x10', per_level: null, count: 2, groups: ['sensory', 'tail'] },
] };
const ATTRS = { ME: 12, PE: 8 };

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Bio-E step (Splicers pp.72-77)');
{
  const rolled = withDice(0, () => rollBioE(CLS, ATTRS, 2));
  const host = withSpending(rolled[0], CATALOG);
  const hound = withSpending(rolled[1], CATALOG);
  check('the fixture rolls a Host Armor of 50 and two Gorehounds of 20',
    rolled.length === 3 && host.ledger[0].rolled === 50 && hound.ledger[0].rolled === 20,
    JSON.stringify(rolled.map((e) => e.ledger[0])));
  check('nothing spent banks the whole roll, every level (the 2026-12-20 ruling)',
    (host.ledger[0].spent ?? 0) === 0 && host.ledger[0].banked === 50 && host.ledger[1].banked === 50 + host.ledger[1].rolled,
    JSON.stringify(host.ledger));

  // Metabolism: only Host Armor takes one, from the eight the bonus map knows.
  check('Host Armor takes a metabolism and a Gorehound does not',
    takesMetabolism('host-armor') && !takesMetabolism('gorehound'));
  check('the eight metabolisms are offered by name', METABOLISMS.length === 8 && METABOLISMS.includes('Carnivore'));
  check('a construct reads as a player reads it', constructLabel('host-armor') === 'Host Armor');

  // The offer: filtered by construct and the pool's groups; the rest listed,
  // a refusal with its reason.
  const offHost = bioEOffer(host, poolOf(CLS, host), CATALOG).map((o) => o.item.slug);
  const offHound = bioEOffer(hound, poolOf(CLS, hound), CATALOG).map((o) => o.item.slug);
  check('a Host Armor is offered every item its construct may buy, and no Gorehound one',
    JSON.stringify(offHost) === '["t-eyes","t-plates","t-sun","t-gun","t-gun2"]', JSON.stringify(offHost));
  check('a Gorehound only its own and its pool\'s groups',
    JSON.stringify(offHound) === '["t-eyes","t-tail"]', JSON.stringify(offHound));
  const why = Object.fromEntries(bioEOffer(host, poolOf(CLS, host), CATALOG).map((o) => [o.item.slug, o.why]));
  check('the gated ones say why: a metabolism, a prerequisite, a growth step',
    /Photosynthetic/.test(why['t-sun']) && /needs t-eyes/.test(why['t-gun']) && why['t-gun2'] !== '' && why['t-eyes'] === '',
    JSON.stringify(why));

  // Buying: priced by js/bio-e.js, spent from the creation row.
  const a = buyBioE(host, poolOf(CLS, host), by('t-eyes'), CATALOG);
  const b = a.ok && buyBioE(a.entry, poolOf(CLS, host), by('t-gun'), CATALOG);
  check('a purchase spends its cost at creation and banks the rest',
    b.ok && b.entry.ledger[0].spent === 50 && b.entry.ledger[0].banked === 0
      && JSON.stringify(b.entry.items) === '[{"slug":"t-eyes","count":1,"level":1},{"slug":"t-gun","count":1,"level":1}]',
    JSON.stringify(b.entry || b));
  const broke = buyBioE(b.entry, poolOf(CLS, host), by('t-plates'), CATALOG);
  check('a purchase past what is left is refused, in the rule\'s words',
    !broke.ok && /has 0 Bio-E left; this costs 20/.test(broke.reason), JSON.stringify(broke));
  const again = buyBioE(a.entry, poolOf(CLS, host), by('t-eyes'), CATALOG);
  check('nothing is bought twice at creation', !again.ok, JSON.stringify(again));
  check('a growth step is refused at creation', !buyBioE(b.entry, poolOf(CLS, host), by('t-gun2'), CATALOG).ok);

  // Giving back.
  const keep = dropBioE(b.entry, 't-eyes', CATALOG);
  check('an item another needs is not given back', !keep.ok && /T Gun needs T Eyes/.test(keep.reason), JSON.stringify(keep));
  const back = dropBioE(b.entry, 't-gun', CATALOG);
  check('giving one back refunds it', back.ok && back.entry.ledger[0].spent === 10 && back.entry.ledger[0].banked === 40,
    JSON.stringify(back.entry?.ledger));

  // A metabolism: its bonus joins the creation roll; a gate it closes is a finding.
  const sun = withSpending(withBioEMetabolism([a.entry], 0, 'Photosynthetic')[0], CATALOG);
  const lit = buyBioE(sun, poolOf(CLS, sun), by('t-sun'), CATALOG);
  check('Photosynthetic adds 15 and opens the sun cell',
    sun.ledger[0].rolled === 65 && lit.ok && lit.entry.ledger[0].banked === 25, JSON.stringify(lit.entry?.ledger || lit));
  const moved = withSpending(withBioEMetabolism([lit.entry], 0, 'Carnivore')[0], CATALOG);
  const found = bioEFindings([moved, hound, withSpending(rolled[2], CATALOG)], CLS, CATALOG);
  check('a metabolism that closes a held item\'s gate is a finding',
    found.some((f) => /^Host Armor: T Sun Cell needs a Photosynthetic metabolism\.$/.test(f)), JSON.stringify(found));
  check('a Host Armor with no metabolism is a finding, a Gorehound with none is not',
    JSON.stringify(bioEFindings([host, hound], CLS, CATALOG)) === '["Host Armor: choose a metabolism."]',
    JSON.stringify(bioEFindings([host, hound], CLS, CATALOG)));
  check('two of a construct are told apart', /^Gorehound 2: /.test(bioEFindings(
    [hound, { ...withSpending(rolled[2], CATALOG), items: [{ slug: 'gone', count: 1, level: 1 }] }], CLS, CATALOG)[0] || ''));

  // A re-roll keeps the items and rolls the ledger afresh: withSpending re-spends
  // them, and a lower roll that no longer covers them is a finding, not a loss.
  const carn = withSpending(withBioEMetabolism([b.entry], 0, 'Carnivore')[0], CATALOG);
  const rerolled = withDice(0, () => rollBioE(CLS, ATTRS, 2, { keep: [carn], reroll: true }))[0];
  const respent = withSpending(rerolled, CATALOG);
  check('a re-roll keeps the items, and the ledger is re-spent from them',
    rerolled.ledger[0].spent === null && respent.ledger[0].spent === 50 && respent.items.length === 2,
    JSON.stringify(respent.ledger));
  const short = withSpending({ ...carn, ledger: [{ level: 1, rolled: 30, spent: null, banked: null }] }, CATALOG);
  check('an overspend leaves the items held and says so',
    short.items.length === 2 && creationTotals(short, CATALOG).left === -20
      && bioEFindings([short], CLS, CATALOG).includes('Host Armor: 50 Bio-E spent of 30 rolled.'),
    JSON.stringify(bioEFindings([short], CLS, CATALOG)));

  // The save carries it as characters.bio_e stores it.
  const held = { bioE: S.bioE, level: S.level };
  S.bioE = [carn]; S.level = 1;
  const payload = bioEPayload();
  S.bioE = held.bioE; S.level = held.level;
  check('the save carries the items and the spent ledger in the stored shape',
    JSON.stringify(payload) === JSON.stringify(bioEStored([{ ...carn, ledger: carn.ledger.slice(0, 1) }]))
      && payload[0].ledger[0].spent === 50 && payload[0].items.length === 2,
    JSON.stringify(payload));

  // The draft holds the build and not the catalog.
  check('the constructs are a build key and the catalog is a session key',
    BUILD_KEYS.includes('bioE') && SESSION_KEYS.includes('bioECatalog') && !BUILD_KEYS.includes('bioECatalog')
      && Array.isArray(freshState().bioECatalog));

  // app.js: the step is wired where the other class-gated steps are.
  const app = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('the step applies only when the composed class grows a construct',
    /if \(i === ST\.BIO_E\) return !!S\.cls && bioESlots\(S\.cls, S\.level \|\| 1\)\.length > 0;/.test(app));
  check('its Next button and the rail read the same blocker',
    /if \(i === ST\.BIO_E\) return bioEBlocker\(\);/.test(app)
      && /function renderBioE\(\) \{\s*const why = bioEBlocker\(\);/.test(app));
  check('the blocker is the first finding, and only a finding: unspent Bio-E stops nothing',
    /return bioEFindings\(S\.bioE \|\| \[\], S\.cls, S\.bioECatalog\)\[0\] \|\| '';/.test(app));
  const renderers = app.match(/\[(renderSystem[^\]]*)\]\[S\.step\]\(\)/)?.[1]?.split(',').map((x) => x.trim()) || [];
  const steps = app.match(/const STEPS = \[([^\]]*)\]/)?.[1]?.match(/'([^']+)'/g)?.map((x) => x.slice(1, -1)) || [];
  check('renderBioE is drawn at the Bio-E step\'s index',
    renderers.length === steps.length && renderers[steps.indexOf('Bio-E')] === 'renderBioE', JSON.stringify(renderers));
  check('arriving at the step settles the roll and re-spends it',
    /if \(step === ST\.BIO_E\) settleBioESpending\(\);/.test(app));
  check('the catalog boots from catalogs.js bioEItems',
    /S\.bioECatalog = catalogsRes\.bioEItems \|\| \[\];/.test(app));
  check('the three handlers are on window for their inline markup',
    /setBioEMetabolism, buyBioEItem, dropBioEItem,/.test(app));
  check('the save refuses what the step would, before it sends',
    /if \(stepApplies\(ST\.BIO_E\)\) \{\s*settleBioESpending\(\);\s*for \(const f of bioEFindings/.test(app));
}
}
