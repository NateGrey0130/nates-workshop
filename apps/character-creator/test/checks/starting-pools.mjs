// The pools and the money a character starts with: the formulas books print,
// the conversion to mega-damage, and what a class adds on top.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildProposal } from '../../../../functions/api/character-creator/_lib/leveling.js';
import { validateCharacter }
  from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { composeClass } from '../../js/compose.js';
import { rollPoolFormula } from '../../js/dice.js';
import { applyVariant, combineClasses, parseClassMarkdown, POOL_BONUS_KEYS }
  from '../../js/parser.js';
import * as WR from '../../js/wizard-rules.js';
import { appDir, check, section, wantSection } from '../harness.mjs';

const SECTIONS = [
  'Mega-damage conversion (BOOK-INGEST-AUDIT F62)',
  'Starting pools and money are rolled once, for the wizard and the NPC generator alike',
  'Mega-damage conversion from a chosen ability (BOOK-INGEST-AUDIT F64)',
  'Pool formulas',
  'Starting money',
  'Pool bonuses',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- 1c15. Pool formulas ----------
// Every one of these is a real formula from a sourcebook. Three of the five
// returned NULL before, which meant a character imported from that class was
// created with no hit points, no P.P.E. and no I.S.P. at all.
section('Mega-damage conversion (BOOK-INGEST-AUDIT F62)');
{
  // Loaded as a namespace so a check fails on its own, rather than the whole
  // run failing at import, when a function is missing - which is exactly what
  // these must do before the fix exists.
  const LV = await import('../../js/leveling.js');
  const md = (extra) => parseClassMarkdown(['---', 'id: t', 'name: T', 'system: rifts', 'source_book: b',
    'category: occ', ...extra, '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10)));
  const tw = md(['mdc_from_hp_sdc: true', 'hit_points_base: "P.E. + 1D6 per level"', 'sdc_base: "3D6"']);
  check('the flag parses', tw.ok && tw.data.mdc_from_hp_sdc === true, tw.errors.join('; '));
  check('and may only be true', md(['mdc_from_hp_sdc: yes']).errors.some((e) => /mdc_from_hp_sdc/.test(e)));
  const converts = (c) => (typeof LV.convertsToMdc === 'function' ? LV.convertsToMdc(c) : undefined);
  check('a flagged class converts', converts(tw.data) === true);
  check('an unflagged class does not', converts(md([]).data) === false);
  check('and a class stating its own M.D.C. keeps that pool', converts({ ...tw.data, mdc_base: '1d4x100' }) === false);

  const pools = LV.convertedPools?.(tw.data, { hp: 14, sdc: 12, mdc: null, ppe: 5 }, {});
  check('the two rolls become ONE M.D.C. maximum and the pools they came from are emptied',
    pools?.mdc === 26 && pools.hp === null && pools.sdc === null && pools.ppe === 5, JSON.stringify(pools));
  const bonused = LV.convertedPools?.({ ...tw.data, bonuses: { pools: { mdc: 10 } } }, { hp: 14, sdc: 12, mdc: null }, {});
  check('with any M.D.C. bonus added on top', bonused?.mdc === 36, JSON.stringify(bonused));
  check('an unflagged class keeps its pools untouched',
    JSON.stringify(LV.convertedPools?.(md([]).data, { hp: 14, sdc: 12, mdc: null }, {})) === '{"hp":14,"sdc":12,"mdc":null}');

  const race = { id: 'r', name: 'R', system: 'rifts', category: 'rcc' };
  check('an occupation\'s flag survives being composed with a racial class',
    combineClasses(race, tw.data).mdc_from_hp_sdc === true);
  check('but an M.D.C. race keeps its own pool',
    converts(combineClasses({ ...race, mdc_base: '1d4x100' }, tw.data)) === false);

  // P.E. 10: hit points 'P.E. + 1D6 per level' are 11-16 at level one, S.D.C.
  // 3D6 is 3-18, so the M.D.C. maximum is 14-34, +1-6 a level after the first.
  const cls = composeClass({ rcc: tw.data });
  const poolFindings = (mdc, level = 1) => validateCharacter({ character: { level }, cls, skills: [],
    attributes: { PE: 10 }, pools: { hp_max: null, sdc_max: null, mdc_max: mdc }, enforcePools: true })
    .violations.filter((x) => x.rule === 'pool_out_of_range');
  check('the emptied hit point and S.D.C. pools raise nothing, and an M.D.C. in range passes',
    poolFindings(20).length === 0, JSON.stringify(poolFindings(20)));
  check('an M.D.C. past what the two formulas can roll is refused',
    poolFindings(200).some((x) => x.field === 'mdc_max'));
  check('and the range grows by the hit point dice each level',
    poolFindings(40, 1).length > 0 && poolFindings(40, 3).length === 0);

  const prop = buildProposal({ level: 1, hp_max: null, sdc_max: null, mdc_max: 26, ppe_max: null,
    isp_max: null, skills: [] }, cls, 3);
  check('a level-up grows M.D.C. by the hit point dice, and touches no emptied pool',
    prop.pools.mdc_max && prop.pools.mdc_max.to >= 28 && prop.pools.mdc_max.to <= 38
    && !prop.pools.hp_max && !prop.pools.sdc_max, JSON.stringify(prop.pools));
}

section('Starting pools and money are rolled once, for the wizard and the NPC generator alike');
{
  // app.js computePools and npc-generate.js each used to write the five pool
  // rolls and the money roll out for themselves. Both now call leveling.js.
  // Both are RUN: the wizard's rule is js/wizard-rules.js's computePools, and
  // the generator is generateNpc, with Math.random held to one value so every
  // die lands the same whichever order the two draw in.
  const LV = await import('../../js/leveling.js');
  const { generateNpc } = await import('../../js/npc-generate.js');
  const npcSrc = readFileSync(join(appDir, 'js', 'npc-generate.js'), 'utf8');
  check('the wizard\'s pool rule writes out no pool roll of its own',
    !/rollPoolFormula|convertedPools/.test(readFileSync(join(appDir, 'js', 'wizard-rules.js'), 'utf8')));
  check('nor does the NPC generator, which rolls its pools and its money through leveling.js',
    /const pools = rollStartingPools\(cls, attributes\);/.test(npcSrc) && /rollStartingMoney\(cls, attributes\)/.test(npcSrc)
      && !/rollPoolFormula|convertedPools/.test(npcSrc));

  // Every die lands on the same face while `fixed` holds Math.random.
  const fixed = (r, fn) => {
    const real = Math.random;
    let n = 0;
    Math.random = () => { if (++n > 1e6) throw new Error('runaway roll'); return r; };
    try { return fn(); } finally { Math.random = real; }
  };
  // What both copies said before they were one function, kept here so the
  // refactor is held to identical results for the same dice.
  const before = (c, a, psi = c.psionics) => {
    const pb = c.bonuses?.pools || {};
    return LV.convertedPools(c, {
      hp: rollPoolFormula(c.hit_points_base, a, pb.hp),
      sdc: rollPoolFormula(c.sdc_base, a, pb.sdc),
      mdc: rollPoolFormula(c.mdc_base, a, pb.mdc),
      ppe: rollPoolFormula(c.ppe_base, a, pb.ppe),
      isp: psi ? rollPoolFormula(psi.isp_base, a, pb.isp) : null,
    }, a);
  };
  const md = (...extra) => parseClassMarkdown(['---', 'id: t', 'name: T', 'system: rifts', 'source_book: b',
    'category: occ', ...extra, '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10))).data;
  const classes = {
    plain: md('hit_points_base: "P.E. + 1D6 per level"', 'sdc_base: "3D6"', 'ppe_base: "2D6"',
      'starting_money: "2d6x10"'),
    bonused: { ...md('hit_points_base: "P.E. + 1D6 per level"', 'sdc_base: 20', 'ppe_base: "1D6x10"'),
      bonuses: { pools: { hp: 4, sdc: '2d6', ppe: '4d6', isp: 10 } },
      psionics: { type: 'major', isp_base: '1D6x10 + M.E. attribute' } },
    converted: md('mdc_from_hp_sdc: true', 'hit_points_base: "P.E. + 1D6 per level"', 'sdc_base: "3D6"'),
  };
  const attrs = { PE: 14, ME: 11 };
  const faces = [0, 0.37, 0.9999];
  const same = [];
  const differ = [];
  for (const [name, c] of Object.entries(classes)) {
    for (const r of faces) {
      const now = fixed(r, () => LV.rollStartingPools?.(c, attrs));
      const was = fixed(r, () => before(c, attrs));
      (JSON.stringify(now) === JSON.stringify(was) ? same : differ).push(`${name}@${r} ${JSON.stringify(now)} vs ${JSON.stringify(was)}`);
    }
  }
  check('rollStartingPools gives what the two copies gave, for the same dice', differ.length === 0 && same.length === 9,
    differ.join('; '));
  // The wizard's computePools, run: the pools are rollStartingPools' for the
  // class, the attributes and the COMPOSED psionics (a rolled tier's, here,
  // which the class itself does not carry), and the money is
  // rollStartingMoney's for the same dice.
  {
    const tier = { type: 'minor', isp_base: '2D6 + M.E. attribute' };
    const wrong = [];
    for (const [name, c] of Object.entries(classes)) {
      for (const r of faces) {
        const st = { cls: c, attrs, bio: {}, moneyTyped: false };
        fixed(r, () => WR.computePools(st, false,
          { psiClass: () => ({ ...c, psionics: tier }), rollAttrBonuses: () => {}, rollAdvancement: () => {} }));
        const pools = fixed(r, () => LV.rollStartingPools(c, attrs, tier));
        const money = fixed(r, () => LV.rollStartingMoney(c, attrs));
        if (JSON.stringify(st.pools) !== JSON.stringify(pools) || (st.bio.money ?? null) !== money) {
          wrong.push(`${name}@${r} ${JSON.stringify([st.pools, st.bio.money])} vs ${JSON.stringify([pools, money])}`);
        }
      }
    }
    check('the wizard rolls its pools and its money through leveling.js, off the composed psionics',
      wrong.length === 0, wrong.join('; '));
  }
  check('the dice reach it: a different face gives different pools',
    JSON.stringify(fixed(0, () => LV.rollStartingPools?.(classes.plain, attrs)))
      !== JSON.stringify(fixed(0.9999, () => LV.rollStartingPools?.(classes.plain, attrs))));
  check('I.S.P. comes off the psionics block passed in, which the wizard reads off the composed class',
    fixed(0.5, () => LV.rollStartingPools?.(classes.plain, attrs, classes.bonused.psionics))?.isp
      === fixed(0.5, () => rollPoolFormula(classes.bonused.psionics.isp_base, attrs))
    && fixed(0.5, () => LV.rollStartingPools?.(classes.plain, attrs))?.isp === null);
  check('starting money is the class formula as a string, and null for a class stating none',
    fixed(0.5, () => LV.rollStartingMoney?.(classes.plain, attrs)) === String(fixed(0.5, () => rollPoolFormula('2d6x10', attrs)))
    && LV.rollStartingMoney?.(classes.converted, attrs) === null);

  // The generator, run. Its pools must be the ones the wizard's call rolls for
  // the same class, attributes and dice.
  const world = {};
  new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(world, world);
  const mismatched = [];
  for (const [name, c] of Object.entries(classes)) {
    const cls = { ...composeClass({ occ: c }), skills: { occ_skills: [], secondary_skills: { count: 0 } } };
    for (const r of faces) {
      const npc = fixed(r, () => generateNpc({ cls, level: 1, catalog: [], derive: world.derive, system: 'rifts' }));
      const wizard = fixed(r, () => LV.rollStartingPools?.(cls, npc.attributes, cls.psionics));
      const money = fixed(r, () => LV.rollStartingMoney?.(cls, npc.attributes)) ?? undefined;
      if (JSON.stringify(npc.pools) !== JSON.stringify(wizard) || npc.bio?.money !== money) {
        mismatched.push(`${name}@${r} npc ${JSON.stringify([npc.pools, npc.bio?.money])} wizard ${JSON.stringify([wizard, money])}`);
      }
    }
  }
  check('the NPC generator and the wizard roll the same pools and money for one class and one set of dice',
    mismatched.length === 0, mismatched.join('; '));
}

section('Mega-damage conversion from a chosen ability (BOOK-INGEST-AUDIT F64)');
{
  // The Spirit Warrior converts only through its Earth or Plant realm, and
  // chooses three of six, so the flag rides on the ABILITY and is folded onto
  // the composed class when that ability is taken - the way F24's
  // related_skills_count is, and outside ABILITY_GRANTS, whose keys are all
  // maps (pinned in 'Chosen abilities').
  const LV = await import('../../js/leveling.js');
  const realm = (name, extra) => [`  - name: "${name}"`, '    description: "x"', ...extra];
  const md = (defs) => parseClassMarkdown(['---', 'id: t', 'name: T', 'system: rifts', 'source_book: b',
    'category: occ', 'hit_points_base: "P.E. + 1D6 per level"', 'sdc_base: "3D6"', 'special_abilities:',
    '  - { choose: 2, from: ["Earth", "Plant", "Air"] }', ...defs,
    '---', '', '## Lore', '', 'x', ''].join(String.fromCharCode(10)));
  const CONVERTS = ['    mdc_from_hp_sdc: true', '    bonuses: { pools: { mdc: "1d4x10" } }'];
  const sw = md([...realm('Earth', CONVERTS), ...realm('Plant', CONVERTS), ...realm('Air', [])]);
  check('a chosen ability may carry the conversion flag', sw.ok, sw.errors.join('; '));
  check('and it may only be true',
    md(realm('Earth', ['    mdc_from_hp_sdc: yes'])).errors.some((e) => /Earth\.mdc_from_hp_sdc/.test(e)));

  const as = (...abilities) => composeClass({ rcc: sw.data, character: { abilities } });
  check('the class alone does not convert', LV.convertsToMdc(composeClass({ rcc: sw.data })) === false);
  check('choosing the Earth realm converts it', LV.convertsToMdc(as('Earth', 'Air')) === true);
  check('choosing neither Earth nor Plant does not', LV.convertsToMdc(as('Air')) === false);
  check('and the fold leaves the class it was given untouched', sw.data.mdc_from_hp_sdc === undefined);

  // P.E. 10: hit points 11-16 and S.D.C. 3-18 make 14-34, and each converting
  // realm adds 1D4x10. Printed 47: taken together the two "do not combine the
  // bonuses to the P.E. attribute, but do combine the M.D.C."
  const one = LV.convertedMdcBounds(as('Earth', 'Air'), { PE: 10 }, 1);
  const two = LV.convertedMdcBounds(as('Earth', 'Plant'), { PE: 10 }, 1);
  check('a converting realm adds its 1D4x10, and two of them combine',
    one?.min === 24 && one?.max === 74 && two?.min === 34 && two?.max === 114, JSON.stringify({ one, two }));

  const outOfRange = (cls, mdc) => validateCharacter({ character: { level: 1 }, cls, skills: [],
    attributes: { PE: 10 }, pools: { hp_max: null, sdc_max: null, mdc_max: mdc }, enforcePools: true })
    .violations.filter((x) => x.rule === 'pool_out_of_range');
  check('the server bounds the converted M.D.C.: in range passes, past it is refused',
    outOfRange(as('Earth', 'Air'), 50).length === 0
    && outOfRange(as('Earth', 'Air'), 200).some((x) => x.field === 'mdc_max'),
    JSON.stringify(outOfRange(as('Earth', 'Air'), 200)));
}

section('Pool formulas');
{
  const attrs = { PE: 10, ME: 20 };
  const r = (f) => rollPoolFormula(f, attrs);
  const between = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi;

  check('plain dice', between(r('4D6x100'), 400, 2400));
  check('a plain number is taken as-is', r('20') === 20);
  check('attribute then dice', between(r('P.E. + 1d6 per level'), 11, 16));
  // The order books actually use as often as the other, and the one that used
  // to fall through to null.
  check('dice then attribute', between(r('2D4x100+200 plus P.E. attribute number'), 410, 1010));
  check('dice then a different attribute', between(r('3D4x10 + M.E. attribute number'), 50, 140));
  // Books qualify these heavily; the leading figure is the one they lead with.
  check('dice leading a qualified sentence',
    between(r('3D4x100+1000 when in natural serpent form (only 3D4x100 when in humanoid form)'), 1300, 2200));

  check('no numbers at all stays null', r('varies by GM ruling') === null);
  check('null and undefined stay null', r(null) === null && r(undefined) === null);
  // A number the formula cannot supply must not be invented from a missing
  // attribute — the bonus is skipped, not treated as zero silently.
  check('an attribute the character lacks falls back to the dice alone',
    between(rollPoolFormula('2D4x10 plus P.E. attribute number', {}), 20, 80));

  // An attribute the book MULTIPLIES. Supernatural and mega-damage races state
  // their pools this way as a matter of course, and the Godling R.C.C. is
  // written entirely in it. Both failure modes were live: a formula that is
  // only a multiplied attribute returned null, and one with dice as well
  // silently DROPPED the multiplier — "P.E. x 3 plus 2D6" rolled P.E. + 2D6,
  // a third of the right number and completely plausible-looking.
  check('a multiplied attribute alone', r('P.E. x 10') === 100);
  check('spelled with the word "number"', r('P.E. number x 10') === 100);
  check('spelled with a multiplication sign', r('P.E. × 10') === 100);
  check('a multiplied attribute plus dice', between(r('P.E. x 3 plus 2D6 per level'), 32, 42));
  check('and the multiplier is not dropped', r('P.E. x 3 plus 2D6 per level') > 30);
  check('base and per-level growth together', between(r('P.E. x 10, plus 1D4x10 per level'), 110, 140));

  // The other half of the same rule: an `x N` that belongs to the DICE must not
  // be read as multiplying the attribute. M.E. is 20 here, so mistaking the x10
  // for the attribute's would put these an order of magnitude out.
  check('a dice multiplier stays with the dice',
    between(r('M.E. number plus 1D6x10'), 30, 80));
  check('even when the dice lead', between(r('4D6x10 plus the M.E. number'), 60, 260));
}

// ---------- 1c21. Starting money through the class layers ----------
// It has to survive both composition steps, or a dual-class or staged character
// silently starts penniless.
section('Starting money');
{
  const mk = (id, cat, extra) => parseClassMarkdown(
    `---\nid: ${id}\nname: ${id}\nsystem: palladium-fantasy\nsource_book: B\ncategory: ${cat}\n${extra}\n---\n\n## Lore\n\nx\n`).data;

  const dragon = mk('dragon', 'rcc', 'mdc_base: "1d4x100"');
  const bowman = mk('bowman', 'occ', 'hit_points_base: "P.E. + 1d6 per level"\nstarting_money: "2d6x10"');
  const richRace = mk('noble', 'rcc', 'starting_money: 900');

  // A race that says nothing about money takes the occupation's, exactly as the
  // pools do — otherwise every R.C.C. character starts with an empty purse.
  check('a race with no money takes the occupation\'s',
    combineClasses(dragon, bowman).starting_money === '2d6x10');
  // Where the race DOES state a sum, it is the race's own creature and wins.
  check('a race that states money keeps its own',
    combineClasses(richRace, bowman).starting_money === 900);
  check('an occupation with no money leaves the race\'s intact',
    combineClasses(richRace, mk('monk', 'occ', 'sdc_base: 20')).starting_money === 900);
  check('neither stating money leaves it absent',
    combineClasses(dragon, mk('monk', 'occ', 'sdc_base: 20')).starting_money === undefined);

  // A stage of a creature may be richer than another — a variant can restate it.
  const staged = mk('wyrm', 'rcc', `starting_money: 100
variants:
  - { id: hatchling, name: "Wyrm Hatchling" }
  - { id: adult, name: "Wyrm Adult", starting_money: 5000 }`);
  check('a variant may override starting money',
    applyVariant(staged, 'adult').starting_money === 5000);
  check('a variant that is silent inherits it',
    applyVariant(staged, 'hatchling').starting_money === 100);
}

// ---------- 1c25c. Pool bonuses ----------
// "P.P.E.: As per the appropriate O.C.C., plus 4D6" (Demigod R.C.C., Rifts
// Pantheons p.17). Fallthrough PLUS a modifier, which had no shape at all:
// stating it as a formula gave NULL P.P.E., and omitting it lost the +4D6. The
// faithful transcription was strictly worse than saying nothing.
section('Pool bonuses');
{
  const mk = (extra) => parseClassMarkdown(`---
id: t
name: T
system: rifts
source_book: b
category: rcc
${extra}
---

## Lore

x
`);

  const ok = mk(`bonuses:
  pools: { ppe: "4d6", isp: 5 }`);
  check('a dice pool bonus and a flat one both parse',
    ok.errors.length === 0 && ok.warnings.length === 0, ok.errors.concat(ok.warnings).join('; '));
  check('and survive parsing',
    ok.data.bonuses.pools.ppe === '4d6' && ok.data.bonuses.pools.isp === 5);

  const bad = mk(`bonuses:
  pools: { ppe: "lots" }`);
  check('prose is refused rather than ignored', bad.errors.length === 1, bad.errors.join('; '));
  const wrongKey = mk(`bonuses:
  pools: { stamina: 4 }`);
  check('a pool that does not exist is refused',
    wrongKey.errors.some((e) => e.includes('is not a pool')), wrongKey.errors.join('; '));
  const zero = mk(`bonuses:
  pools: { ppe: 0 }`);
  check('a zero bonus warns rather than passing silently',
    zero.warnings.some((w) => w.includes('will do nothing')));

  // Nothing applies a level-gated pool bonus, so it must not pass quietly.
  const atLevel = mk(`bonuses:
  at_level:
    - { level: 5, pools: { ppe: 10 } }`);
  check('a pool bonus at_level warns that nothing applies it',
    atLevel.warnings.some((w) => w.includes('is not applied')), atLevel.warnings.join('; '));

  check('the documented pool keys are the five the character has, and Chi',
    POOL_BONUS_KEYS.join(',') === 'hp,sdc,mdc,ppe,isp,chi');

  // Rolling. Means rather than ranges: hitting both extremes at once is rare
  // enough that a range check would pass on a bonus applied twice.
  const mean = (f, bonus) => { let s = 0; const N = 40000;
    for (let i = 0; i < N; i++) s += rollPoolFormula(f, { PE: 16 }, bonus); return s / N; };
  const near = (v, want, tol = 0.4) => Math.abs(v - want) < tol;

  check('a dice bonus is applied exactly once', near(mean('2d6', '4d6') - mean('2d6', null), 14));
  check('a flat bonus is applied exactly once', near(mean('2d6', 5) - mean('2d6', null), 5));
  check('a list of bonuses is summed', near(mean('2d6', ['4d6', '2d6']) - mean('2d6', null), 21));
  check('no bonus changes nothing', near(mean('2d6', null) - mean('2d6', undefined), 0));

  // The rule that keeps an M.D.C. race from acquiring hit points.
  check('a bonus cannot conjure a pool the class does not have',
    rollPoolFormula(null, { PE: 16 }, '4d6') === null
    && rollPoolFormula(undefined, { PE: 16 }, 10) === null);

  // Composition. The dice-dropping filter used by the other groups would lose
  // the occupation's bonus entirely, which is a live bug for attributes.
  const race = mk(`bonuses:
  pools: { ppe: "4d6" }`).data;
  const occ = parseClassMarkdown(`---
id: o
name: O
system: rifts
source_book: b
category: occ
ppe_base: "2d6"
bonuses:
  pools: { ppe: "2d6", mdc: 5 }
---

## Lore

x
`).data;
  const both = combineClasses(race, occ);
  check('two classes granting the same pool keep both bonuses',
    JSON.stringify(both.bonuses.pools.ppe) === '["4d6","2d6"]',
    JSON.stringify(both.bonuses.pools.ppe));
  check('a bonus only one side states still survives', both.bonuses.pools.mdc === 5);
  check('and a dice bonus from the OCCUPATION is not dropped',
    JSON.stringify(both.bonuses.pools.ppe).includes('2d6'));
  check('two flat bonuses for one pool are summed',
    combineClasses(mk(`bonuses:
  pools: { ppe: 3 }`).data,
                   mk(`bonuses:
  pools: { ppe: 4 }`).data).bonuses.pools.ppe === 7);
}
}
