// Abilities that arrive with a level: groups picked at set levels, how many each
// level owes, the panel that banks them, and text that progresses.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { powerGrantsFor, resolvePowerPicks }
  from '../../../../functions/api/character-creator/_lib/power-picks.js';
import { validateCharacter } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { abilityPickEffects } from '../../../../functions/api/character-creator/_lib/ability-picks.js';
import { abilityRollBands, abilityRollMatches, applyAbilities, parseClassMarkdown, abilityGroupOwed,
         abilityProgressionAt, abilityGroupAllowance, abilityGroupLevels, abilityLevelGrants }
  from '../../js/parser.js';
import { appDir, check, section, appPath, wantSection } from '../harness.mjs';

const SECTIONS = [
  'A class ability picked at set levels (BOOK-INGEST-AUDIT F116)',
  'The banked ability panel rolls a band-named list (BOOK-INGEST-AUDIT F145)',
  'A level of a levelled group may carry its own count (BOOK-INGEST-AUDIT F127)',
  'An ability may carry its later levels as text (BOOK-INGEST-AUDIT F117)',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

section('A class ability picked at set levels (BOOK-INGEST-AUDIT F116)');
{
  const LF = String.fromCharCode(10);
  const mk = (...lines) => parseClassMarkdown(
    ['---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', 'category: occ', 'occ_group: men-of-arms',
     'tags: []', 'men_of_arms: true', ...lines, '---', '', '## Lore', '', 'x', ''].join(LF));
  const DEFS = ['  - { name: "Stone Ox", description: "x", bonuses: { pools: { sdc: "4d4x10" } } }',
    '  - { name: "Wrist Hardening", description: "x", bonuses: { attributes: { PS: "1d6" } } }',
    '  - { name: "Dam Sum Sing", description: "x", bonuses: { pools: { sdc: 20 } } }',
    '  - { name: "Iron Hand", description: "x" }',
    '  - { name: "Vanish", description: "x" }', '  - { name: "Fade", description: "x" }'];
  const EX = '["Stone Ox", "Wrist Hardening", "Dam Sum Sing", "Iron Hand"]';
  // The Sohei's shape: an exercise at 1, 5 and 9; and the Bishamon's: an art at 3, none at creation.
  const cls = mk('special_abilities:', ...DEFS,
    `  - { choose: 1, at_levels: [1, 5, 9], from: ${EX}, note: "A body hardening exercise." }`,
    '  - { choose: 1, at_levels: [3], from: ["Vanish", "Fade"] }');
  check('a choice group may state the levels it is picked at', cls.ok && cls.warnings.length === 0,
    [...cls.errors, ...cls.warnings].join('; '));
  const [exercises, arts] = cls.data.special_abilities.filter((e) => e.choose);
  check('the levels are read back in order, and a group without them has none',
    String(abilityGroupLevels(exercises)) === '1,5,9' && abilityGroupLevels({ choose: 2, from: ['a'] }) === null);

  // THE LIMIT DEPENDS ON THE LEVEL. Everything that measured picks against
  // `choose` asks this instead.
  check('a levelled group allows one round of choose for each of its levels reached',
    abilityGroupAllowance(exercises, 1) === 1 && abilityGroupAllowance(exercises, 4) === 1
    && abilityGroupAllowance(exercises, 5) === 2 && abilityGroupAllowance(exercises, 15) === 3);
  check('a group with no level-1 pick allows nothing at creation, and owes nothing there',
    abilityGroupAllowance(arts, 1) === 0 && abilityGroupOwed(arts) === 0
    && abilityGroupAllowance(arts, 3) === 1);
  check('a plain choose group is what it always was, at any level',
    abilityGroupAllowance({ choose: 2, from: ['a', 'b'] }, 1) === 2
    && abilityGroupAllowance({ choose: 2, from: ['a', 'b'] }, 9) === 2
    && abilityGroupOwed({ choose: 2, from: ['a', 'b'] }) === 2 && abilityGroupOwed(exercises) === 1);
  check('at_levels must be rising whole levels, with choose, and never beside rolls',
    !mk('special_abilities:', ...DEFS, `  - { choose: 1, at_levels: [3, 3], from: ${EX} }`).ok
    && !mk('special_abilities:', ...DEFS, `  - { choose: 1, at_levels: [5, 3], from: ${EX} }`).ok
    && !mk('special_abilities:', ...DEFS, `  - { choose: 1, at_levels: [0, 3], from: ${EX} }`).ok
    && !mk('special_abilities:', ...DEFS, `  - { choose: 1, at_levels: [], from: ${EX} }`).ok
    && !mk('special_abilities:', ...DEFS, `  - { at_levels: [3], from: ${EX} }`).ok
    && !mk('special_abilities:', '  - { name: "K (01-50): A" }', '  - { name: "K (51-00): B" }',
      '  - { rolls: 2, at_levels: [3], from: ["K (01-50): A", "K (51-00): B"] }').ok);

  // THE GRANTS, itemised by the level that earned each, level 1 never among them.
  const grants = abilityLevelGrants(cls.data, 1, 9);
  check('levels above the starting one are granted, each with its list, its slot and its note',
    grants.map((g) => `${g.level}:${g.slot}:${g.count}`).join() === '3:1:1,5:0:1,9:0:1'
    && grants[1].from.length === 4 && grants[1].note === 'A body hardening exercise.' && grants[0].note === undefined);
  check('a span collects only what lies inside it',
    abilityLevelGrants(cls.data, 5, 9).map((g) => g.level).join() === '9'
    && abilityLevelGrants(cls.data, 9, 15).length === 0 && abilityLevelGrants({}, 1, 15).length === 0);
  const banked = powerGrantsFor(cls.data, 1, 9).filter((g) => g.kind === 'ability');
  check('powerGrantsFor banks them as their own kind, the list in from and every other restriction null',
    banked.length === 3 && banked.every((g) => g.spell_levels === null && g.categories === null && Array.isArray(g.from)));
  check('and a class with no levelled group banks none',
    powerGrantsFor({ special_abilities: [{ name: 'A' }, { choose: 1, from: ['A'] }] }, 1, 15)
      .filter((g) => g.kind === 'ability').length === 0);

  // SPENDING. No catalog row: the grant's own list is the restriction.
  const env = { DB: { prepare: () => {
    const q = { all: async () => ({ results: [] }), first: async () => null };
    return { ...q, bind: () => q };
  }, batch: async (st) => Promise.all(st.map((x) => x.all())) } };
  const spend = (names, existingAbilities = ['Iron Hand']) => resolvePowerPicks(env, {
    picks: names.map((name) => ({ kind: 'ability', name, granted_at_level: 5, slot: 0 })),
    grants: banked, existingPowers: [], existingAbilities, system: 'rifts' });
  const good = await spend(['stone ox']);
  check('a pick on the grant\'s list resolves into abilities, not powers, in the list\'s own spelling',
    good.errors.length === 0 && good.powers.length === 0 && good.abilities?.[0]?.name === 'Stone Ox'
    && good.spent.get('ability:5:0') === 1, good.errors.join('; '));
  check('a name off the list is refused',
    (await spend(['Vanish'])).errors.some((e) => e.includes('not on the list')));
  check('an ability already held is refused',
    (await spend(['Iron Hand'])).errors.some((e) => e.includes('already held')));
  check('two picks against a grant of one are refused',
    (await spend(['Stone Ox', 'Dam Sum Sing'])).errors.some((e) => e.includes('already full')));
  check('a pick for a level nothing granted is refused',
    (await resolvePowerPicks(env, { picks: [{ kind: 'ability', name: 'Stone Ox', granted_at_level: 7, slot: 0 }],
      grants: banked, existingPowers: [], existingAbilities: [], system: 'rifts' })).errors
      .some((e) => e.includes('no ability grant from level 7')));

  // WHAT SPENDING ROLLS. Flat attribute, combat and save bonuses fold at render;
  // dice and pool bonuses are stored at creation and nowhere else, so a pick
  // made later would add nothing unless the spend path writes them.
  const fixed = (d) => ({ '4d4x10': 70, '1d6': 4 }[d]);
  const before = { sdc_max: 40, sdc_current: 35, hp_max: 20, hp_current: 20, mdc_max: null,
    attribute_bonuses: { PS: 2 }, rolled_bonuses: { combat: { initiative: 1 }, saves: {} } };
  const fx = abilityPickEffects(cls.data, ['Stone Ox', 'Wrist Hardening', 'Dam Sum Sing', 'Iron Hand'], before, fixed);
  check('a dice pool bonus is rolled into the maximum and the current pool',
    fx.pools.sdc_max === 40 + 70 + 20 && fx.pools.sdc_current === 35 + 70 + 20);
  check('a dice attribute bonus is added to what the character already rolled',
    fx.attribute_bonuses.PS === 6);
  check('untouched stores are left alone, so the write names only what moved',
    fx.rolled_bonuses === null && !('hp_max' in fx.pools) && !('mdc_max' in fx.pools));
  check('each roll is reported, with the ability it came from',
    fx.rolled.some((r) => r.ability === 'Stone Ox' && r.dice === '4d4x10' && r.value === 70)
    && fx.rolled.some((r) => r.ability === 'Dam Sum Sing' && r.dice === null && r.value === 20));
  check('a pool the character does not have is not conjured',
    abilityPickEffects(cls.data, ['Stone Ox'], { sdc_max: null, sdc_current: null }, fixed).pools.sdc_max === undefined);
  check('an ability with nothing to roll changes nothing',
    JSON.stringify(abilityPickEffects(cls.data, ['Iron Hand'], before, fixed))
      === '{"attribute_bonuses":null,"rolled_bonuses":null,"pools":{},"rolled":[]}');
  check('the character passed in is not mutated', before.sdc_max === 40 && before.attribute_bonuses.PS === 2);

  // THE SERVER'S COUNT is by level, in both directions.
  const v = (level, abilities) => validateCharacter({ character: { level }, cls: cls.data, skills: [],
    attributes: {}, abilities, catalog: new Map() }).violations.filter((x) => x.rule === 'ability_count');
  check('at level 1 one exercise is allowed and a second is not',
    v(1, ['Stone Ox']).length === 0 && v(1, ['Stone Ox', 'Iron Hand']).length === 1);
  check('at level 5 the second exercise and the level-3 art are allowed, which used to be refused',
    v(5, ['Stone Ox', 'Iron Hand', 'Vanish']).length === 0);
  check('and a fourth pick at level 5 is still one too many',
    v(5, ['Stone Ox', 'Iron Hand', 'Vanish', 'Dam Sum Sing']).length === 1);

  // The wizard, the sheet, the endpoints and the schema, pinned by source.
  const appSrc = readFileSync(appPath('app.js'), 'utf8');
  check('the wizard offers a levelled group for its level-1 pick only',
    /const limit = abilityGroupAllowance\(g, 1\);/.test(appSrc)
    && /const limit = abilityGroupAllowance\(groups\[gi\], 1\);/.test(appSrc));
  const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet offers a banked class ability from its own list, not from a catalog',
    /if \(g\.kind === 'ability'\) return abilityPickRows\(g\);/.test(sheetSrc)
    && /function abilityPickRows\(g\)[\s\S]{0,900}data-kind="ability"/.test(sheetSrc));
  const fnDir = join(appDir, '..', '..', 'functions', 'api', 'character-creator');
  const spendSrc = readFileSync(join(fnDir, 'characters', '[id]', 'power-picks.js'), 'utf8');
  check('the banked-picks endpoint stores an ability in abilities, with what it rolled, after validating it',
    /existingAbilities: character\.abilities/.test(spendSrc) && /abilityPickEffects\(cls,/.test(spendSrc)
    && /const sets = \['abilities = \?'\];/.test(spendSrc) && /validateCharacter\(\{/.test(spendSrc));
  check('and an ability-only spend no longer answers "Nothing to spend"',
    /if \(!resolved\.powers\.length && !gainedAbilities\.length\)/.test(spendSrc));
  const confirmSrc = readFileSync(join(fnDir, 'characters', '[id]', 'level-confirm.js'), 'utf8');
  check('level-confirm banks an ability grant and refuses to spend one itself',
    /p\?\.kind === 'ability'/.test(confirmSrc) && /chosen from the banked picks/.test(confirmSrc));
  const createSrc = readFileSync(join(fnDir, 'characters.js'), 'utf8');
  check('creation above level one banks the levels skipped, once',
    /level > 1 && !bankPowers\.some\(\(g\) => g\?\.kind === 'ability'\)/.test(createSrc));
  const npcSrc = readFileSync(join(appDir, 'js', 'npc-generate.js'), 'utf8');
  check('the NPC generator picks only what a group allows at creation',
    /const want = abilityGroupAllowance\(g, 1\);/.test(npcSrc));
  const schemaSrc = readFileSync(join(appDir, '..', '..', 'db', 'schema.sql'), 'utf8');
  check('schema.sql admits the kind a fresh database needs',
    /kind TEXT NOT NULL CHECK \(kind IN \('spell', 'psionic', 'talent', 'talent_purchase', 'ability', 'martial_art_power'\)\)/.test(schemaSrc));
}

// The sheet's banked panel draws the wizard's Roll d100 for a band-named
// ability list, one per owed row, and nothing for a plain list or a table with
// a hole in it. The sheet's own functions, run here against the real band rule.
section('The banked ability panel rolls a band-named list (BOOK-INGEST-AUDIT F145)');
{
  const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
  const from = sheetSrc.indexOf('// The selects for one banked class-ability grant.');
  const to = sheetSrc.indexOf('\nasync function claimPowers(');
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const bands = ['Insanity (01-40): Fear', 'Insanity (41-70): Rage',
    'Insanity (71-00): Dread', 'Insanity (71-00): Gloom'];
  const table = ['Insanity (01-40): Fear', 'Insanity (41-00): Rage'];
  let run = null;
  try {
    run = new Function('C', 'escHtml', 'globalThis', 'document', sheetSrc.slice(from, to)
      + '\nreturn { abilityPickRows, rollBankedAbility };');
  } catch (e) { check('the banked ability rows parse outside the page', false, e.message); }
  const world = (pending, held = [], roll = 50, doc = null) => {
    const C = { data: { abilities: held }, cls: null, pendingPowers: pending };
    const g = { abilityRoll: { abilityRollBands, abilityRollMatches },
      diceRoll: { evalDice: (e) => (e === '1d100' ? roll : NaN) } };
    return run && from > 0 && to > from ? run(C, esc, g, doc) : null;
  };
  const grant = (list, count = 1) => ({ kind: 'ability', granted_at_level: 2, slot: 0, count, from: list });
  const buttons = (html) => (html.match(/🎲 Roll d100/g) || []).length;
  const w = world([]);
  const banded = w ? w.abilityPickRows(grant(table, 2)) : '';
  check('a band-named grant draws one Roll d100 per owed row',
    buttons(banded) === 2 && banded.includes('onclick="rollBankedAbility(\'claim-power-ability-2-0-1\')"')
    && banded.includes('id="roll-claim-power-ability-2-0-0"'), banded.slice(0, 300));
  check('a plain-named grant draws none',
    !!w && buttons(w.abilityPickRows(grant(['Fear', 'Rage']))) === 0);
  check('and neither does a band-named list with a hole in it',
    !!w && buttons(w.abilityPickRows(grant(['Insanity (01-40): Fear', 'Insanity (51-00): Rage']))) === 0);
  check('and the button does not change the select every "Learn these" reads',
    /<select id="claim-power-ability-2-0-0"\s+data-level="2" data-slot="0" data-kind="ability">/.test(banded));

  // The handler, on a stand-in page: the roll sets the select, or leaves it.
  const page = (options) => {
    const sel = { value: 'stale', dataset: { level: '2', slot: '0' },
      options: ['', ...options].map((value) => ({ value })) };
    const out = { innerHTML: '' };
    const doc = { getElementById: (x) => (x === 'claim-power-ability-2-0-0' ? sel
      : x === 'roll-claim-power-ability-2-0-0' ? out : null) };
    return { sel, out, doc };
  };
  const rollOn = (list, roll, held = []) => {
    const p = page(list.filter((n) => !held.includes(n)));
    const wr = world([grant(list)], held, roll, p.doc);
    if (wr) wr.rollBankedAbility('claim-power-ability-2-0-0');
    return p;
  };
  const one = rollOn(table, 55);
  check('a roll sets the row\'s select to the band it lands in, and says what it rolled',
    one.sel.value === 'Insanity (41-00): Rage' && one.out.innerHTML.includes('Rolled <b>55</b>'), one.out.innerHTML);
  const two = rollOn(bands, 90);
  check('a band the book prints two results for leaves the choice to the player',
    two.sel.value === '' && /2 results for this band/.test(two.out.innerHTML), two.out.innerHTML);
  const held = rollOn(table, 10, ['Insanity (01-40): Fear']);
  check('a result already held picks nothing and says so',
    held.sel.value === '' && /already held/.test(held.out.innerHTML), held.out.innerHTML);
}

section('A level of a levelled group may carry its own count (BOOK-INGEST-AUDIT F127)');
{
  const LF = String.fromCharCode(10);
  const mk = (...lines) => parseClassMarkdown(
    ['---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', 'category: occ', 'occ_group: men-of-arms',
     'tags: []', 'men_of_arms: true', ...lines, '---', '', '## Lore', '', 'x', ''].join(LF));
  const NAMES = ['Stone Ox', 'Wrist Hardening', 'Dam Sum Sing', 'Iron Hand', 'Kick Practice', 'Stone Ball'];
  const DEFS = NAMES.map((n) => `  - { name: "${n}", description: "x" }`);
  const EX = JSON.stringify(NAMES).replace(/,/g, ', ');
  const group = (levels, choose = 'choose: 1, ') => `  - { ${choose}at_levels: ${levels}, from: ${EX} }`;
  // The Fu Yao Da Chia's shape: four at creation, one more at each later level.
  const cls = mk('special_abilities:', ...DEFS, group('[{ level: 1, count: 4 }, 3, 6]'));
  check('an at_levels entry may be { level, count } beside bare numbers',
    cls.ok && cls.warnings.length === 0, [...cls.errors, ...cls.warnings].join('; '));
  const g = cls.data.special_abilities.find((e) => e.choose);
  check('the levels read back as numbers, whichever shape stated them',
    String(abilityGroupLevels(g)) === '1,3,6');
  check('the group allows its own count at level 1 and choose at each later level',
    abilityGroupAllowance(g, 1) === 4 && abilityGroupAllowance(g, 2) === 4
    && abilityGroupAllowance(g, 3) === 5 && abilityGroupAllowance(g, 6) === 6
    && abilityGroupOwed(g) === 4,
    `1:${abilityGroupAllowance(g, 1)} 3:${abilityGroupAllowance(g, 3)} 6:${abilityGroupAllowance(g, 6)}`);
  const grants = abilityLevelGrants(cls.data, 1, 3);
  check('levelling from 1 to 3 yields one grant of count 1, the creation four never among them',
    grants.length === 1 && grants[0].level === 3 && grants[0].count === 1 && grants[0].from.length === 6,
    JSON.stringify(grants));
  const later = mk('special_abilities:', ...DEFS, group('[2, { level: 4, count: 2 }]')).data;
  check('a later level may carry the count too, and its grant banks that many',
    abilityGroupAllowance(later.special_abilities.at(-1), 1) === 0
    && abilityLevelGrants(later, 1, 4).map((x) => `${x.level}:${x.count}`).join() === '2:1,4:2'
    && powerGrantsFor(later, 1, 4).filter((x) => x.kind === 'ability').map((x) => x.count).join() === '1,2');

  // OPT-IN: a group of bare numbers gives the numbers it gave before this.
  const bare = { choose: 4, at_levels: [1, 3, 6], from: NAMES };
  check('an all-bare group is unchanged: choose at every level reached',
    abilityGroupAllowance(bare, 1) === 4 && abilityGroupAllowance(bare, 3) === 8
    && abilityGroupAllowance(bare, 6) === 12 && String(abilityGroupLevels(bare)) === '1,3,6'
    && abilityLevelGrants({ special_abilities: [bare] }, 1, 6).map((x) => `${x.level}:${x.count}`).join() === '3:4,6:4');

  // THE WIZARD'S SENTENCE under "choose N" says what each LATER level brings.
  // It read "And again at levels 3, 6" for every levelled group, which under a
  // heading of "choose 4" is four more each time - wrong for the three China 2
  // classes that give four (or two) and then one. The render path is
  // browser-only, so the function is run out of app.js's own source against the
  // real parser functions: a count typed into the sentence, or read off
  // `choose`, fails here.
  {
    const appSrc = readFileSync(appPath('app.js'), 'utf8');
    const from = appSrc.indexOf('function abilityLaterPicksNote(group) {');
    const to = appSrc.indexOf("function abilityPicker(side = 'rcc')");
    const say = from < 0 || to < from ? () => 'abilityLaterPicksNote not found in app.js'
      : new Function('abilityGroupLevels', 'abilityGroupAllowance',
        `${appSrc.slice(from, to)}\nreturn abilityLaterPicksNote;`)(abilityGroupLevels, abilityGroupAllowance);
    const picker = appSrc.slice(to, appSrc.indexOf('function abilityDef('));
    check('the wizard builds the later-levels sentence from the group, and the old wording is gone',
      /const laterText = abilityLaterPicksNote\(g\);/.test(picker) && !/And again at level/.test(appSrc));
    check('four now and one at each later level reads as one more each time, not as four again',
      say(g) === 'One more at each of levels 3 and 6, on the sheet.', say(g));
    check('and the Fu Yao Da Chia schedule lists all five levels in one clause',
      say({ choose: 1, at_levels: [{ level: 1, count: 4 }, 3, 6, 9, 12, 15], from: NAMES })
        === 'One more at each of levels 3, 6, 9, 12 and 15, on the sheet.',
      say({ choose: 1, at_levels: [{ level: 1, count: 4 }, 3, 6, 9, 12, 15], from: NAMES }));
    check('an all-bare group still says the full choose again at each later level',
      say(bare) === 'Four more at each of levels 3 and 6, on the sheet.'
      && say({ choose: 2, at_levels: [1, 3], from: NAMES }) === 'Two more at level 3, on the sheet.',
      `${say(bare)} | ${say({ choose: 2, at_levels: [1, 3], from: NAMES })}`);
    const mixed = { choose: 1, at_levels: [{ level: 1, count: 2 }, { level: 3, count: 2 }, 6, 9], from: NAMES };
    check('later levels that bring different counts are each named',
      say(mixed) === 'Two more at level 3, and one more at each of levels 6 and 9, on the sheet.', say(mixed));
    check('a group with no later level prints no sentence',
      say({ choose: 2, from: NAMES }) === '' && say({ choose: 2, at_levels: [1], from: NAMES }) === ''
      && say({ choose: 2, at_levels: ['x'], from: NAMES }) === '');
  }

  // THE "CHOSEN LATER" PANEL of a group with no level-1 pick said "N of these
  // at levels 3, 6, 9" with N read off `choose`, so `choose: 1` with a level 3
  // that states a count of 2 read as one at level 3 while the sheet banks two.
  // Run out of app.js's source against the real parser functions, as above.
  {
    const appSrc = readFileSync(appPath('app.js'), 'utf8');
    const from = appSrc.indexOf('function abilityLaterPicksNote(group) {');
    const to = appSrc.indexOf("function abilityPicker(side = 'rcc')");
    const panel = from < 0 || to < from ? () => 'abilityChosenLaterNote not found in app.js'
      : new Function('abilityGroupLevels', 'abilityGroupAllowance',
        `${appSrc.slice(from, to)}\nreturn abilityChosenLaterNote;`)(abilityGroupLevels, abilityGroupAllowance);
    const picker = appSrc.slice(to, appSrc.indexOf('function abilityDef('));
    const tail = ', picked on the sheet when the level is reached.';
    check('the chosen-later panel takes its sentence from the group, and the choose-count wording is gone',
      /<p class="muted small">\$\{abilityChosenLaterNote\(g\)\}<\/p>/.test(picker) && !/\+g\.choose \|\| 1\} of these/.test(appSrc));
    const odd = { choose: 1, at_levels: [{ level: 3, count: 2 }, 6, 9], from: NAMES };
    check('a later level stating its own count is said with that count, which is what the sheet banks',
      panel(odd) === `Nothing to choose now: two at level 3, and one at each of levels 6 and 9${tail}`
      && abilityLevelGrants({ special_abilities: [odd] }, 1, 9).map((x) => `${x.level}:${x.count}`).join() === '3:2,6:1,9:1',
      panel(odd));
    check('bare later levels say choose at each, and a single later level is one "level"',
      panel({ choose: 2, at_levels: [3, 6], from: NAMES }) === `Nothing to choose now: two at each of levels 3 and 6${tail}`
      && panel({ choose: 1, at_levels: [5], from: NAMES }) === `Nothing to choose now: one at level 5${tail}`,
      `${panel({ choose: 2, at_levels: [3, 6], from: NAMES })} | ${panel({ choose: 1, at_levels: [5], from: NAMES })}`);
  }

  // THE SERVER'S COUNT follows the entry's own number.
  const v = (level, abilities) => validateCharacter({ character: { level }, cls: cls.data, skills: [],
    attributes: {}, abilities, catalog: new Map() }).violations.filter((x) => x.rule === 'ability_count');
  check('the server allows four at level 1, a fifth at level 3, and refuses a fifth at level 2',
    v(1, NAMES.slice(0, 4)).length === 0 && v(3, NAMES.slice(0, 5)).length === 0
    && v(2, NAMES.slice(0, 5)).length === 1 && v(3, NAMES).length === 1);

  check('a malformed entry is refused: a count of 0, a fraction, a missing or misspelt key, a stray one',
    !mk('special_abilities:', ...DEFS, group('[{ level: 1, count: 0 }, 3]')).ok
    && !mk('special_abilities:', ...DEFS, group('[{ level: 1, count: 1.5 }, 3]')).ok
    && !mk('special_abilities:', ...DEFS, group('[{ level: 1 }, 3]')).ok
    && !mk('special_abilities:', ...DEFS, group('[{ count: 4 }, 3]')).ok
    && !mk('special_abilities:', ...DEFS, group('[{ level: 1, cuont: 4 }, 3]')).ok
    && !mk('special_abilities:', ...DEFS, group('[{ level: 1, count: 4, note: "x" }, 3]')).ok
    && !mk('special_abilities:', ...DEFS, group('[{ level: 0, count: 4 }, 3]')).ok
    && !mk('special_abilities:', ...DEFS, group('["1", 3]')).ok);
  check('levels still rise across both shapes, and choose is still required',
    !mk('special_abilities:', ...DEFS, group('[{ level: 3, count: 4 }, 3]')).ok
    && !mk('special_abilities:', ...DEFS, group('[5, { level: 3, count: 2 }]')).ok
    && !mk('special_abilities:', ...DEFS, group('[{ level: 1, count: 4 }, 3]', '')).ok);
}

section('An ability may carry its later levels as text (BOOK-INGEST-AUDIT F117)');
{
  const LF = String.fromCharCode(10);
  const mk = (...lines) => parseClassMarkdown(
    ['---', 'id: t', 'name: T', 'system: rifts', 'source_book: b', 'category: rcc', 'tags: []',
     ...lines, '---', '', '## Lore', '', 'x', ''].join(LF));
  // DISPLAY ONLY. A Mystic Martial Art Power is a table from level 1 to 15;
  // level 1 is the description and the rest are lines the sheet shows as the
  // character reaches them. Nothing adds what a line says.
  const inline = mk('special_abilities:',
    '  - { name: "Art", description: "Level 1: a blade.", progression: [{ level: 5, text: "Five, with a comma." }, { level: 2, text: "Two." }], bonuses: { combat: { strike: 1 } } }',
    '  - { name: "Plain", description: "x" }',
    '  - { choose: 1, from: ["Art", "Plain"] }');
  const block = mk('special_abilities:', '  - name: "Art"', '    description: "Level 1: a blade."',
    '    progression:', '      - { level: 2, text: "Two." }', '      - { level: 5, text: "Five." }',
    '  - { choose: 1, from: ["Art"] }');
  check('an ability may state a level table, written inline or as a block',
    inline.ok && block.ok && inline.warnings.length === 0, [...inline.errors, ...block.errors, ...inline.warnings].join('; '));
  check('both spellings read the same lines',
    block.data.special_abilities[0].progression.length === 2
    && inline.data.special_abilities[0].progression[0].text === 'Five, with a comma.');
  const held = applyAbilities(inline.data, ['Art']).abilities_taken[0];
  check('a held ability carries its table to the sheet', Array.isArray(held?.progression) && held.progression.length === 2);
  check('an ability without one carries none',
    !('progression' in applyAbilities(inline.data, ['Plain']).abilities_taken[0]));
  check('the table adds no number: the bonuses are the ability\'s own and nothing else',
    JSON.stringify(applyAbilities(inline.data, ['Art']).bonuses.combat) === '{"strike":1}');
  check('at level 1 nothing is reached and the next line is the lowest, whatever order it was written in',
    abilityProgressionAt(held, 1).reached.length === 0 && abilityProgressionAt(held, 1).next?.level === 2);
  check('at level 3 the level-2 line is reached and level 5 is next',
    abilityProgressionAt(held, 3).reached.map((l) => l.level).join() === '2' && abilityProgressionAt(held, 3).next?.level === 5);
  check('at level 5 and beyond every line is reached, in order, and nothing is next',
    abilityProgressionAt(held, 5).reached.map((l) => l.level).join() === '2,5' && abilityProgressionAt(held, 9).next === null);
  check('an ability with no table reaches nothing, rather than crashing',
    abilityProgressionAt({ name: 'x' }, 9).reached.length === 0 && abilityProgressionAt(null, 9).next === null);
  const bad = (prog) => mk('special_abilities:', `  - { name: "Art", description: "x", progression: ${prog} }`,
    '  - { choose: 1, from: ["Art"] }');
  check('a line with no level, no text, or a level below 1 is an error',
    !bad('[{ text: "No level." }]').ok && !bad('[{ level: 2 }]').ok && !bad('[{ level: 0, text: "x" }]').ok
    && !bad('[{ level: "two", text: "x" }]').ok);
  check('an empty table, or one that is not a list, is an error',
    !bad('[]').ok && !bad('"lots"').ok);
  check('the same level stated twice is an error, so one entry holds what that level gives',
    !bad('[{ level: 2, text: "a" }, { level: 2, text: "b" }]').ok);

  // The sheet, pinned by source: it lists the reached lines and the next one
  // under the held ability, and the next one stays off paper.
  const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet lists a held ability\'s table under it',
    /\$\{abilityProgressionHtml\(a\)\}/.test(sheetSrc) && /function abilityProgressionHtml\(a\)/.test(sheetSrc));
  check('by the character\'s level, with the next line muted and not printed',
    /const lvl = Number\(C\.data\?\.level\) \|\| 1;[\s\S]{0,520}l\.level <= lvl[\s\S]{0,400}muted small noprint/.test(sheetSrc));

  // A FIXED ability with a table - one the class simply has, offered by no
  // choice group - is in special_abilities and never in abilities_taken, so
  // the list above cannot reach it. The Serpent Hunter's slaying ability was
  // stored and drawn nowhere. The sheet's own two functions, run here.
  const from = sheetSrc.indexOf('function abilityProgressionHtml(a)');
  const to = sheetSrc.indexOf('\nfunction powersHtml(');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let fixedAt = null;
  try {
    const body = sheetSrc.slice(from, to) + '\nreturn fixedAbilitiesHtml;';
    fixedAt = (level) => new Function('C', 'escHtml', body)({ data: { level } }, esc);
  } catch (e) { /* reported by the check below */ }
  const fixedCls = (taken = []) => ({
    special_abilities: [
      { name: 'Slaying', description: 'Kills <serpents>.', progression: [{ level: 8, text: 'Eight.' }, { level: 4, text: 'Four.' }] },
      { name: 'Plain Fixed', description: 'No table.' },
      { name: 'Art', description: 'Offered.', progression: [{ level: 2, text: 'Two.' }] },
      { choose: 1, from: ['Art'] },
    ],
    abilities_taken: taken,
  });
  const html5 = from > 0 && to > from && fixedAt ? fixedAt(5)(fixedCls()) : '';
  check('the sheet draws a fixed ability that carries a table, under its own heading',
    html5.startsWith('<h2 class="sub-h">Special abilities</h2>')
    && html5.includes('<b>Slaying</b>') && html5.includes('Kills &lt;serpents&gt;.'), html5.slice(0, 200));
  check('with the lines reached, and the next one muted and off paper',
    html5.includes('<b>Level 4:</b> Four.') && !html5.includes('<b>Level 8:</b>')
    && /muted small noprint"><b>Next, at level 8:<\/b> Eight\./.test(html5));
  check('a fixed ability with no table is not drawn, and neither is one a choice group offers',
    html5 !== '' && !html5.includes('Plain Fixed') && !html5.includes('<b>Art</b>'));
  check('a class with no such ability gets no heading and no markup at all',
    !!fixedAt && fixedAt(5)({ special_abilities: fixedCls().special_abilities.slice(1), abilities_taken: [] }) === ''
    && fixedAt(5)({}) === '' && fixedAt(5)(null) === '');
  check('one the G.M. also assigned is left to "Chosen powers", whatever its case and spacing',
    !!fixedAt && fixedAt(5)(fixedCls([{ name: ' slaying ', times: 1, gm: true }])) === '');
  check('the block sits between the natural abilities and the chosen powers, adding no whitespace of its own',
    /\$\{naturalAbilities\(cls\)\}\$\{fixedAbilitiesHtml\(cls\)\}\r?\n\s*\$\{abilitiesTaken\(cls\)\}/.test(sheetSrc));
  check('and outside the block a G.M. edit rebuilds',
    /function powersHtml\(cls\)[\s\S]*?\n}\r?\n/.exec(sheetSrc)?.[0].includes('fixedAbilitiesHtml') === false
    && /function abilitiesTaken\(cls\)[\s\S]*?\n}\r?\n/.exec(sheetSrc)?.[0].includes('fixedAbilitiesHtml') === false);

  // "Chosen powers", run out of the sheet's source. A writable sheet draws the
  // heading over the G.M. assign control even when nothing is chosen; that
  // control is noprint, so the bare heading went to paper over nothing. It is
  // hidden on paper only (Nate, 2026-10-13); on screen it stays.
  const pTo = sheetSrc.indexOf('\n// The gm-flagged subset');
  let powersAt = null;
  try {
    const body = sheetSrc.slice(from, pTo) + '\nreturn powersHtml;';
    powersAt = (canWrite) => new Function('C', 'escHtml', 'escJs', body)({ data: { level: 3 }, canWrite }, esc, (s) => String(s));
  } catch (e) { /* reported by the checks below */ }
  const powersRun = (canWrite, taken) => (powersAt && pTo > from ? powersAt(canWrite)(fixedCls(taken)) : null);
  const chosen = [{ name: 'Art', times: 1, gm: true, description: 'Offered.' }];
  const emptyW = powersRun(true, []), heldW = powersRun(true, chosen), heldR = powersRun(false, chosen);
  check('a writable sheet with no chosen power keeps the heading on screen and off paper',
    typeof emptyW === 'string' && emptyW.startsWith('<h2 class="sub-h noprint">Chosen powers</h2><ul class="noprint" ')
    && emptyW.includes('id="gm-power-pick"'), String(emptyW).slice(0, 160));
  check('with a power chosen, the heading and its list print, writable or not',
    typeof heldW === 'string' && heldW.startsWith('<h2 class="sub-h">Chosen powers</h2><ul style=')
    && heldR.startsWith('<h2 class="sub-h">Chosen powers</h2><ul style=') && heldR.includes('<b>Art</b>'),
    String(heldW).slice(0, 120));
  check('a read-only sheet with no chosen power still draws nothing', powersRun(false, []) === '');
}
}
