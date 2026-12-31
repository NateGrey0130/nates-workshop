// The random psionics roll: its table, the tiers it reaches, and how a rolled
// tier joins the class.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildProposal, perLevelBounds, perLevelDiceOf, perLevelRolledDiceOf }
  from '../../../../functions/api/character-creator/_lib/leveling.js';
import { evalDice } from '../../js/dice.js';
import { PSIONIC_TIER_RULES, psionicShape, psionicTierForRoll, rollPsionics, withRolledPsionics }
  from '../../js/psionics.js';
import { appDir, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Random psionics'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- 1c22. Random psionics ----------
// Step 3, p.20-21. The table, the tiers it can reach, and how a rolled tier is
// folded into the class-shaped object everything downstream reads.
section('Random psionics');
{
  check('the table is the book\'s ranges', (() => {
    const t = (n) => psionicTierForRoll(n);
    return t(1) === 'major' && t(9) === 'major'
      && t(10) === 'minor' && t(25) === 'minor'
      && t(26) === null && t(100) === null;
  })());
  // 26-00 is the bulk of the table; a roll landing there is the ordinary result.
  check('most of the table is no psionics',
    Array.from({ length: 100 }, (_, i) => psionicTierForRoll(i + 1)).filter((x) => x === null).length === 75);
  check('a roll outside 1-100 yields nothing rather than guessing',
    psionicTierForRoll(0) === null && psionicTierForRoll(101) === null
    && psionicTierForRoll('x') === null && psionicTierForRoll(null) === null);
  // "A master psionic ... is available only from one of the psychic character
  // classes." Rolling must never reach it.
  check('rolling can never produce a master psionic',
    !Array.from({ length: 100 }, (_, i) => psionicTierForRoll(i + 1)).includes('master'));
  check('rollPsionics stays inside the table', (() => {
    for (let i = 0; i < 200; i++) {
      const r = rollPsionics();
      if (r.roll < 1 || r.roll > 100) return false;
      if (r.tier !== psionicTierForRoll(r.roll)) return false;
    }
    return true;
  })());

  // The shapes the book offers each tier.
  check('a minor psychic takes 2 powers from one category', (() => {
    const s = psionicShape('minor', 'focused');
    return s.count === 2 && s.categories === 1;
  })());
  check('a major psychic can take 8 from one or 6 from any', (() => {
    const f = psionicShape('major', 'focused'), b = psionicShape('major', 'broad');
    return f.count === 8 && f.categories === 1 && b.count === 6 && b.categories === 3;
  })());
  check('an unknown shape falls back to the tier\'s first',
    psionicShape('major', 'nonsense').id === 'focused' && psionicShape('minor', null).id === 'focused');
  check('a tier that cannot be rolled has no shapes', psionicShape('master', 'focused') === null);

  // I.S.P. formulas, including the per-level clause the level-up flow parses.
  check('minor I.S.P. is M.E. + 2d6, growing 1d6 a level', (() => {
    const f = PSIONIC_TIER_RULES.minor.isp_base;
    return /M\.E\./.test(f) && /2d6/.test(f) && perLevelDiceOf(f) === '1d6';
  })());
  // The +1 is the part that used to be dropped: matching only the dice cost a
  // major psychic a point of I.S.P. at every level, for life.
  check('major I.S.P. is M.E. + 4d6, growing 1d6+1 a level', (() => {
    const f = PSIONIC_TIER_RULES.major.isp_base;
    return /4d6/.test(f) && perLevelDiceOf(f) === '1d6+1';
  })());
  check('a per-level modifier survives into the roll', (() => {
    const v = evalDice('1d6+1');
    return v >= 2 && v <= 7;
  })());

  // A BARE NUMBER per level (BOOK-INGEST-AUDIT F133). The strings are live
  // classes' own, from the census of production on 2026-10-12: 96 pool bases
  // on 77 classes stated a flat gain and gained nothing, because the match
  // needed dice.
  check('a bare number per level is read, in each way the classes write it',
    perLevelDiceOf('5d6+82, +10 per level of experience') === '10'      // tattooed-man
    && perLevelDiceOf('2D6x100 plus 10 per level of experience') === '10' // norse-giant
    && perLevelDiceOf('P.E. x5 + 12 per level') === '12'                  // nb-snake-bird
    && perLevelDiceOf('M.E. x10, +5 per level') === '5'                   // faerie-bot
    && perLevelDiceOf('1d4x100 plus the P.E. attribute; add 10 per level of experience') === '10' // phantom
    && perLevelDiceOf('8/level') === '8' && perLevelDiceOf('6 per lvl') === '6');
  check('and a level-up adds it', (() => {
    const p = buildProposal({ level: 1, skills: [], ppe_max: 100 },
      { ppe_base: '5d6+82, +10 per level of experience' }, 4);
    return p.pools.ppe_max?.from === 100 && p.pools.ppe_max?.to === 130;
  })());
  check('dice before "per level" are still read whole, never as their last digit',
    perLevelDiceOf('1d6+1 per level') === '1d6+1' && perLevelDiceOf('P.E. + 1d6 per level') === '1d6'
    && perLevelDiceOf('2d4x10/level') === '2d4x10' && perLevelRolledDiceOf('1d6+1 per level') === '1d6+1');
  check('the reading as it stood before F133 is kept, and gives a bare number nothing',
    perLevelRolledDiceOf('5d6+82, +10 per level of experience') === null);
  check('a class that says it gains nothing still gains nothing',
    perLevelDiceOf('1d4x10 + M.E. attribute number, no gain per level') === null   // loak
    && perLevelDiceOf('the former body\'s S.D.C. and hit points COMBINED - most Juicers have hundreds of S.D.C. and 30+ hit points. For a Mega-Juicer, multiply his M.D.C. by two. Neither pool ever rises again: experience level is frozen at the moment of death.') === null); // murder-wraith
  check('a number that is the tail of something else is not a gain',
    perLevelDiceOf('P.E. x 10 per level') === null && perLevelDiceOf('1.5 per level') === null
    && perLevelDiceOf('-5 per level') === null && perLevelDiceOf('D6 per level') === null);
  // "PER ADDITIONAL LEVEL" and "FOR EACH ADDITIONAL LEVEL" (BOOK-INGEST-AUDIT
  // F133, its second phrasing). The census of production on 2026-10-12 found
  // 100 pool bases on 79 classes written this way and gaining nothing: the
  // core Rifts casters and psychics. Every string here is a live class's own.
  check('"per additional level" is read, with dice and with a bare number',
    perLevelDiceOf('3d6x10+20 plus P.E. attribute number, +3d6 per additional level starting at level two') === '3d6' // ley-line-walker
    && perLevelDiceOf('1d4x10+10 plus M.E. attribute number, +1d6+1 per additional level of experience') === '1d6+1' // mystic
    && perLevelDiceOf('3d6x10 plus 2d6 per additional level of experience') === '2d6'                               // gargoyle-mage
    && perLevelDiceOf('3d4x10 plus M.E. attribute number, +10 per additional level of experience') === '10'         // burster
    && perLevelDiceOf('1d6x10+40, +6 per additional level of experience') === '6');                                 // ramen
  // No live class writes "for each additional level" straight after the
  // amount: all eight name the pool first ("+10 I.S.P. for each ..."), and two
  // "per additional level" strings do the same. So the pool's own abbreviation
  // may sit between the amount and either "additional level" phrasing.
  check('"for each additional level" is read, with dice and with a bare number',
    perLevelDiceOf('3d6x10 + M.E. attribute number, +10 I.S.P. for each additional level of experience') === '10'        // mind-melter
    && perLevelDiceOf('1d6x10+15 + M.E. attribute number, +2D4+2 I.S.P. for each additional level of experience') === '2D4+2' // psi-druid
    && perLevelDiceOf('3d4x10 + M.E. attribute number, +8 I.S.P. per additional level of experience') === '8'            // psi-warrior
    && perLevelDiceOf('1d6+1 for each additional level') === '1d6+1' && perLevelDiceOf('+10 for each additional level') === '10'
    && perLevelDiceOf('2d6 per each additional level') === '2d6' && perLevelDiceOf('+5 per additional lvl') === '5');
  check('and a level-up adds it to a Ley Line Walker\'s P.P.E. and a Mind Melter\'s I.S.P.', (() => {
    const llw = buildProposal({ level: 1, skills: [], ppe_max: 100 },
      { ppe_base: '3d6x10+20 plus P.E. attribute number, +3d6 per additional level starting at level two' }, 3);
    const mm = buildProposal({ level: 1, skills: [], isp_max: 100 },
      { psionics: { isp_base: '3d6x10 + M.E. attribute number, +10 I.S.P. for each additional level of experience' } }, 3);
    return llw.pools.ppe_max?.to >= 106 && llw.pools.ppe_max?.to <= 136 && mm.pools.isp_max?.to === 120;
  })());
  // An attribute is not an amount this function can return (true-inca), and
  // an attribute's own abbreviation is not a pool's.
  check('an attribute per additional level is not a gain',
    perLevelDiceOf('P.E. x8, plus P.E. attribute number per additional level of experience') === null // true-inca
    && perLevelDiceOf('P.E. x 10 per additional level') === null && perLevelDiceOf('D6 per additional level') === null
    && perLevelDiceOf('10 P.E. per additional level') === null);
  check('the reading as it stood before F133 gives "per additional level" nothing',
    perLevelRolledDiceOf('3d6x10+20 plus P.E. attribute number, +3d6 per additional level starting at level two') === null
    && perLevelRolledDiceOf('1d6+1 for each additional level') === null);
  check('so its bounds rise at the top only, dice included',
    JSON.stringify(perLevelBounds('3d6x10+20 plus P.E. attribute number, +3d6 per additional level starting at level two')) === '{"min":0,"max":18}'
    && JSON.stringify(perLevelBounds('3d6x10 + M.E. attribute number, +10 I.S.P. for each additional level of experience')) === '{"min":0,"max":10}');
  // AN AMOUNT WITH A WORD BETWEEN IT AND THE PHRASE (BOOK-INGEST-AUDIT F133,
  // its third and last phrasing). The census of production on 2026-10-12 found
  // 50 pool bases on 36 classes written this way and gaining nothing, with
  // five different words in the gap: "more", "points", "I.S.P.", "M.D.C." and
  // "M.D.". Every string in the next two checks is a live class's own.
  check('an amount with "more" or "points" before the phrase is read',
    perLevelDiceOf('2d4x10 plus the P.E. attribute number, and 2d6 more per level of experience') === '2d6'       // night-witch
    && perLevelDiceOf('2d6x10 plus the P.E. attribute number, and 1d6+5 more per level of experience') === '1d6+5' // gateway-knight
    && perLevelDiceOf('the M.E. attribute number plus 2d4x10, and 10 more per level of experience') === '10'       // born-mystic
    && perLevelDiceOf('1d4x10+25, and 1d6+15 more per level of experience') === '1d6+15'                           // russian-mystic-kuznya
    && perLevelDiceOf('2d4x10 plus the P.E. attribute number, and 2d6 more per additional level of experience') === '2d6' // necromancer
    && perLevelDiceOf('2D4x10 +10 points per level of experience') === '10'                                        // fire-dragon
    && perLevelDiceOf('2D6x10 + P.E. attribute number, +10 points per level of experience') === '10');             // great-horned-dragon
  check('and so is one with the pool\'s own name there',
    perLevelDiceOf('1D4x100, +10 M.D.C. per level of experience') === '10'                                         // dragon-hatchling-flame-wind
    && perLevelDiceOf('1D4x100, +1D6+4 M.D.C. per level of experience') === '1D6+4'                                // dragon-hatchling-whip-tailed
    && perLevelDiceOf('4d6x10+60, plus 4d6 M.D.C. per level of experience') === '4d6'                              // cosmo-knight
    && perLevelDiceOf('Hit Points and HALF S.D.C. are turned into M.D.C., plus 1d6 M.D.C. per level of experience') === '1d6' // gypsy-beguiler
    && perLevelDiceOf('P.E. x2 for physical M.D.C., plus 2d6 M.D. per level of experience') === '2d6'              // night-witch
    && perLevelDiceOf('6d6 plus the M.E. attribute number, +1d6 I.S.P. per level of experience, starting with level two') === '1d6' // crazy
    && perLevelDiceOf('3d6x10 plus M.E. attribute number, +11 I.S.P. per level of experience') === '11');          // noro-psychic
  // No live class writes these four, and the list is closed, so each word on
  // it is pinned here or nothing would notice it leaving.
  check('every word on the closed list is read: P.P.E., S.D.C., hit points, and two together',
    perLevelDiceOf('2d6x10, +2d6 P.P.E. per level') === '2d6' && perLevelDiceOf('30, +5 S.D.C. per level') === '5'
    && perLevelDiceOf('P.E. +1d6 hit points per level') === '1d6' && perLevelDiceOf('20, +4 hit points per level') === '4'
    && perLevelDiceOf('3d6, and 10 more I.S.P. per level') === '10' && perLevelDiceOf('3d6, and 1d6 more M.D.C. per additional level') === '1d6'
    && perLevelDiceOf('+10 MDC per lvl') === '10' && perLevelDiceOf('2d6 more/level') === '2d6');
  // Two amounts before the phrase: the one NEAREST it is the gain. The first
  // is crocodillian's; an open gap would have taken 3D4x10 out of it.
  check('where two amounts precede the phrase, the nearest one wins',
    perLevelDiceOf('3D4x10 + 1D6+1 I.S.P. per level of experience') === '1D6+1'                                     // crocodillian
    && perLevelDiceOf('2d6x10 plus 20 at level one, 1d6 more per level') === '1d6'
    && perLevelDiceOf('4d6 M.D.C. plus 10 more per level') === '10'
    && perLevelDiceOf('3D4x10 +15 points per level of experience') === '15'                                         // kukulcan-dragon
    && perLevelDiceOf('2d6x10 plus 20 at level one, 1d6 per level') === '1d6');
  // The dragons' "2D4x10 +10 points" is a roll and then a new term, not one
  // dice expression with a modifier. A modifier written as one still is.
  check('a sign with a space before it and none after starts a new amount, and a modifier stays a modifier',
    perLevelDiceOf('2D4x10 +10 points per level of experience') === '10'                                            // ice-dragon
    && perLevelDiceOf('3D4x10 +10 points per level of experience') === '10'                                         // lo-dox-dragon
    && perLevelDiceOf('1d6 + 4 more per level') === '1d6 + 4' && perLevelDiceOf('1d6+4 more per level') === '1d6+4'
    && evalDice('1d6 + 4') >= 5 && evalDice('1d6 + 4') <= 10);
  // THE GAP IS A CLOSED LIST, not "any words". A word off the list leaves the
  // string unread, which is what keeps an attribute, a refusal and an amount
  // that belongs to something else from being taken as a gain.
  check('a word that is not on the list is not a gap',
    perLevelDiceOf('2d6 at level one, then nothing per level') === null
    && perLevelDiceOf('10 P.E. per level') === null && perLevelDiceOf('20 plus the P.E. attribute number per level') === null
    && perLevelDiceOf('add 10 to this total, no gain per level') === null
    && perLevelDiceOf('2d6 spells per level') === null && perLevelDiceOf('10 extra per level') === null
    && perLevelDiceOf('1d6 no more per level') === null);
  check('nor is a number that is the tail of something else, word or no word',
    perLevelDiceOf('P.E. x 10 points per level') === null && perLevelDiceOf('1.5 more per level') === null
    && perLevelDiceOf('-5 M.D.C. per level') === null && perLevelDiceOf('D6 more per level') === null);
  check('the three that are correct as unread stay unread',
    perLevelDiceOf('1d4x10 + M.E. attribute number, no gain per level') === null                                    // loak
    && perLevelDiceOf('the former body\'s S.D.C. and hit points COMBINED - most Juicers have hundreds of S.D.C. and 30+ hit points. For a Mega-Juicer, multiply his M.D.C. by two. Neither pool ever rises again: experience level is frozen at the moment of death.') === null // murder-wraith
    && perLevelDiceOf('P.E. x8, plus P.E. attribute number per additional level of experience') === null);          // true-inca
  check('and a level-up adds it to a Night Witch\'s P.P.E. and a hatchling\'s M.D.C.', (() => {
    const nw = buildProposal({ level: 1, skills: [], ppe_max: 60 },
      { ppe_base: '2d4x10 plus the P.E. attribute number, and 2d6 more per level of experience' }, 3);
    const dh = buildProposal({ level: 1, skills: [], mdc_max: 200 },
      { mdc_base: '1D4x100, +10 M.D.C. per level of experience' }, 4);
    return nw.pools.ppe_max?.to >= 64 && nw.pools.ppe_max?.to <= 84 && dh.pools.mdc_max?.to === 230;
  })());
  check('the reading as it stood before F133 gives a worded gap nothing, so its bounds rise at the top only',
    perLevelRolledDiceOf('2d4x10 plus the P.E. attribute number, and 2d6 more per level of experience') === null
    && perLevelRolledDiceOf('1D4x100, +10 M.D.C. per level of experience') === null
    && JSON.stringify(perLevelBounds('2d4x10 plus the P.E. attribute number, and 2d6 more per level of experience')) === '{"min":0,"max":12}'
    && JSON.stringify(perLevelBounds('1D4x100, +10 M.D.C. per level of experience')) === '{"min":0,"max":10}');
  check('one level\'s bounds: the most a bare number adds is itself, the least is nothing',
    JSON.stringify(perLevelBounds('5d6+82, +10 per level of experience')) === '{"min":0,"max":10}'
    && JSON.stringify(perLevelBounds('P.E. + 1d6+1 per level')) === '{"min":2,"max":7}'
    && perLevelBounds('3d6') === null && perLevelBounds(20) === null);

  // Folding a rolled tier into the class object.
  const plain = { id: 'bowman', name: 'Bowman' };
  check('a character with no roll is untouched',
    withRolledPsionics(plain, { psychic_tier: null }) === plain);
  check('a rolled tier becomes a psionics block', (() => {
    const c = withRolledPsionics(plain, { psychic_tier: 'major', psychic_shape: 'broad' });
    return c.psionics.type === 'major' && c.psionics.powers_starting === 6
      && c.psionics.from_roll === true;
  })());
  check('the focused shape grants its larger count', (() => {
    const c = withRolledPsionics(plain, { psychic_tier: 'major', psychic_shape: 'focused' });
    return c.psionics.powers_starting === 8;
  })());
  // Rolled psychics draw from three categories; Super is master-only.
  check('a rolled psychic cannot reach Super powers', (() => {
    const c = withRolledPsionics(plain, { psychic_tier: 'minor' });
    return !c.psionics.categories_allowed.includes('Super')
      && c.psionics.categories_allowed.length === 3;
  })());
  // A psychic O.C.C. has already answered the question and never rolls.
  check('a class that grants psionics is not overwritten', (() => {
    const mage = { id: 'mind-mage', psionics: { type: 'master', isp_base: '3d6' } };
    const c = withRolledPsionics(mage, { psychic_tier: 'minor' });
    return c === mage && c.psionics.type === 'master';
  })());
  check('an unrecognised tier is ignored',
    withRolledPsionics(plain, { psychic_tier: 'master' }) === plain
    && withRolledPsionics(plain, { psychic_tier: 'wizardly' }) === plain);

  // The create endpoint gained two columns. A miscounted placeholder list is a
  // runtime error on the first save and invisible until then.
  check('the character INSERT binds exactly what it declares', (() => {
    const src = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
      'characters.js'), 'utf8');
    const i = src.indexOf('INSERT INTO characters');
    const end = src.indexOf('RETURNING id', i);
    const seg = src.slice(i, end);
    const cols = seg.slice(seg.indexOf('(') + 1, seg.indexOf(')')).split(',').map((s) => s.trim()).filter(Boolean);
    let v = seg.slice(seg.indexOf('VALUES') + 6);
    v = v.slice(v.indexOf('(') + 1, v.lastIndexOf(')'));
    const slots = v.split(',').map((s) => s.trim()).filter(Boolean);
    const placeholders = slots.filter((s) => s === '?').length;
    // Bind arguments, split at depth zero so nested calls do not miscount.
    const bt = src.slice(src.indexOf('.bind(', end) + 6, src.indexOf('.first()', end));
    let depth = 0, cur = '', args = [];
    for (const ch of bt) {
      if ('([{'.includes(ch)) depth++;
      if (')]}'.includes(ch)) depth--;
      if (ch === ',' && depth === 0) { args.push(cur.trim()); cur = ''; } else cur += ch;
    }
    if (cur.trim()) args.push(cur.trim());
    args = args.filter(Boolean);
    return cols.length === slots.length && placeholders === args.length;
  })());
}
}
