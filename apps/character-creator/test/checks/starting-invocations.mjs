// Starting invocations that are rolled per spell level, each known as a spell,
// a ritual or both (plan sys-17 row 13; BTS pp.99-100).
//
// A class states it as `magic.spells_starting_dice`. js/starting-invocations.js
// is the one reader: the parser, the wizard and the create endpoint's validator
// go through it. The endpoint itself is driven by regression.mjs.
//
// The fixtures are SYNTHETIC, never a P.C.C. of the book, so a later data fix
// cannot move these checks.

import { readFileSync } from 'node:fs';
import { SPELL_FORMS, FORM_LABELS, startingDiceErrors, rollStartingDice, startingRollsProblem, settleStartingRolls,
         withStartingRolls, startingForms } from '../../js/starting-invocations.js';
import { parseClassMarkdown, combineClasses } from '../../js/parser.js';
import { startingGroups, startingPicksFor } from '../../js/leveling.js';
import { generateNpc, NpcGap } from '../../js/npc-generate.js';
import { powersPayload } from '../../js/wizard-payload.js';
import { S as wizardS, freshState } from '../../js/wizard-state.js';
import { validateCharacter } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { appPath, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Starting invocations rolled per spell level (BTS pp.99-100)'];
const json = (v) => JSON.stringify(v);
const BTS = 'beyond-the-supernatural';

const DICE = 'spells_starting_dice: { levels: { 1: "1d6", 2: "1d4" }, both: "2d4" }';
const NONE = 'spells_per_level: 0';
const md = (...lines) => parseClassMarkdown(['---', 'id: t', 'name: T', `system: ${BTS}`, 'source_book: B',
  'category: occ', 'magic:', '  type: "arcane"', ...lines.map((l) => `  ${l}`), '---', '', '## Lore', '', 'x', ''].join('\n'));

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Starting invocations rolled per spell level (BTS pp.99-100)');
{
  // ── the parser ──
  const parsed = md(DICE, NONE);
  const cls = parsed.data;
  check('the dice block parses', parsed.errors.length === 0 && cls.magic?.spells_starting_dice?.levels?.[1] === '1d6',
    json(parsed.errors));
  const named = md('spells_starting_dice: { levels: { 1: "1d6" }, both: "4d6", both_levels: [1, 3] }', NONE);
  check('and so does one naming where the ones known as both come from', named.errors.length === 0, json(named.errors));
  for (const [why, lines, want] of [
    ['no levels', ['spells_starting_dice: { both: "4d6" }', NONE], 'must be a block'],
    ['a key nothing reads', ['spells_starting_dice: { levels: { 1: "1d6" }, extra: "1d6" }', NONE], '.extra is not a key'],
    ['a level that is no spell level', ['spells_starting_dice: { levels: { first: "1d6" } }', NONE], 'keyed by spell level'],
    ['a level with no dice', ['spells_starting_dice: { levels: { 1: "some" } }', NONE], '.levels.1 must be dice'],
    ['both with no dice', ['spells_starting_dice: { levels: { 1: "1d6" }, both: "some" }', NONE], '.both must be dice'],
    ['an empty both_levels', ['spells_starting_dice: { levels: { 1: "1d6" }, both: "1d6", both_levels: [] }', NONE], '.both_levels must be'],
    ['spells_starting beside it', [DICE, NONE, 'spells_starting: 3'], 'magic.spells_starting cannot stand beside'],
    ['spells_from beside it', [DICE, NONE, 'spells_from: ["A"]'], 'magic.spells_from cannot stand beside'],
    ['starting groups beside it', [DICE, NONE, 'spells_starting_groups: [{ count: 1 }]'], 'magic.spells_starting_groups cannot stand beside'],
    ['no spells_per_level', [DICE], 'needs spells_per_level: 0'],
    ['spells learned by level', [DICE, 'spells_per_level: 1'], 'needs spells_per_level: 0'],
    ['a schedule', [DICE, NONE, 'spells_schedule: [{ level: 2, count: 1 }]'], 'no spells_schedule'],
  ]) {
    const e = md(...lines).errors;
    check(`the parser refuses ${why}`, e.some((x) => x.includes(want)), json(e));
  }
  check('and a block that is no map', startingDiceErrors({ spells_starting_dice: '4d6' }).length === 1);

  // ── the roll ──
  const asked = [];
  const rolls = rollStartingDice(cls, (expr) => { asked.push(expr); return 2; });
  check('each die is rolled once, for its own level', asked.join() === '1d6,1d4,2d4'
    && json(rolls) === '{"levels":{"1":2,"2":2},"both":2}', json([asked, rolls]));
  const plain = { magic: { spells_starting: 3, spell_levels_allowed: [1] } };
  check('a class whose picks are counted rolls nothing', rollStartingDice(plain) === null
    && settleStartingRolls(plain, rolls) === null && withStartingRolls(plain, rolls) === plain
    && startingRollsProblem(plain, null) === null);
  const real = Array.from({ length: 50 }, () => rollStartingDice(cls));
  check('what the dice really come up is a roll the server takes', real.every((r) => startingRollsProblem(cls, r) === null));
  for (const [why, r] of [
    ['none', null],
    ['one over the die', { levels: { 1: 7, 2: 2 }, both: 2 }],
    ['one under it', { levels: { 1: 2, 2: 2 }, both: 1 }],
    ['one that is no whole number', { levels: { 1: 2.5, 2: 2 }, both: 2 }],
    ['one missing a level', { levels: { 1: 2 }, both: 2 }],
    ['one with a level nothing rolls', { levels: { 1: 2, 2: 2, 9: 1 }, both: 2 }],
  ]) check(`a roll is refused: ${why}`, typeof startingRollsProblem(cls, r) === 'string');
  const held = { levels: { 1: 6, 2: 4 }, both: 8 };
  check('a roll is kept while it fits the class, and made again when it does not',
    settleStartingRolls(cls, held, () => 1) === held
      && json(settleStartingRolls(cls, { levels: { 1: 9 } }, () => 2)) === json(rolls));

  // ── the groups ──
  const shape = (c) => json(startingGroups(c, 'spell').map((g) => [g.count, g.spell_levels, g.form]));
  const rolled = withStartingRolls(cls, { levels: { 1: 3, 2: 1 }, both: 2 });
  check('a rolled class picks what came up: one group per level, then the ones known as both',
    shape(rolled) === '[[3,[1],"choose"],[1,[2],"choose"],[2,[1,2],"both"]]', shape(rolled));
  check('with no roll beside them the groups are the most the dice allow',
    shape(cls) === '[[6,[1],"choose"],[4,[2],"choose"],[8,[1,2],"both"]]', shape(cls));
  check('both_levels says where the ones known as both come from',
    shape(named.data) === '[[6,[1],"choose"],[24,[1,3],"both"]]', shape(named.data));
  const paired = combineClasses({ id: 'r', name: 'R', system: BTS, category: 'rcc', magic: { type: 'spell', spells_starting: 3 } }, cls);
  check('in a pairing the dice replace a race\'s counted start', shape(paired) === shape(cls), shape(paired));
  check('a counted class has no form on its group', startingGroups(plain, 'spell').length === 1
    && !('form' in startingGroups(plain, 'spell')[0]));

  // ── the payload ──
  const picks = { 0: ['A1', 'B1', 'C1'], 1: ['A2'], 2: ['D1', 'B2'] };
  const LEVELS = { A1: 1, B1: 1, C1: 1, D1: 1, E1: 1, A2: 2, B2: 2, A3: 3 };
  const forms = startingForms(startingGroups(rolled, 'spell'), (i) => picks[i], { B1: 'ritual', D1: 'ritual' });
  check('a pick is a spell until it is switched, and one known as both stays both',
    json([...forms]) === '[["A1","spell"],["B1","ritual"],["C1","spell"],["A2","spell"],["D1","both"],["B2","both"]]', json([...forms]));
  check('every form has a label', SPELL_FORMS.every((f) => FORM_LABELS[f]) && Object.keys(FORM_LABELS).length === SPELL_FORMS.length);
  const catalog = Object.entries(LEVELS).map(([name, level]) => ({ name, level, ppe: 2, system: null }));
  let sent;
  let one;
  let counted;
  try {
    const send = (state) => { Object.assign(wizardS, freshState(), { spellCatalog: catalog }, state);
      return json(powersPayload().map((p) => [p.name, p.form])); };
    sent = send({ cls: rolled, spellGroups: picks, spellForms: { B1: 'ritual' } });
    one = send({ cls: { magic: { spells_starting_dice: { levels: { 1: '1d6' } }, spells_per_level: 0 } },
      spells: ['A1', 'B1'], spellForms: { B1: 'ritual' } });
    Object.assign(wizardS, freshState(), { spellCatalog: catalog, cls: plain, spells: ['A1'], spellForms: { A1: 'ritual' } });
    counted = powersPayload();
  } finally {
    Object.assign(wizardS, freshState());
  }
  check('the save sends each pick\'s form', sent
    === '[["A1","spell"],["B1","ritual"],["C1","spell"],["A2","spell"],["D1","both"],["B2","both"]]', sent);
  check('and from the flat list of a class that rolls one group', one === '[["A1","spell"],["B1","ritual"]]', one);
  check('and no form key for a class whose picks are counted', counted.length === 1 && !('form' in counted[0]), json(counted));

  // ── the validator ──
  const ROLL = { levels: { 1: 3, 2: 1 }, both: 2 };
  const good = [['A1', 'spell'], ['B1', 'ritual'], ['C1', 'spell'], ['A2', 'ritual'], ['D1', 'both'], ['B2', 'both']];
  const powerCatalog = { spell: new Map(catalog.map((r) => [r.name.toLowerCase(), r])), psionic: new Map() };
  const RULES = ['spell_rolls', 'spell_form', 'spell_level_count', 'spell_count', 'power_level_cap', 'power_count'];
  const judged = (list, more, c = cls) => {
    const r = validateCharacter({ character: { level: 1 }, cls: c, skills: [], attributes: {}, abilities: [], pools: {},
      system: BTS, powerCatalog, powers: list.map(([name, form]) => ({ type: 'spell', name, ...(form ? { form } : {}) })), ...more });
    return [...r.violations, ...(r.warnings || [])].map((v) => v.rule).filter((x) => RULES.includes(x)).join();
  };
  const at = (list) => judged(list, { spellRolls: ROLL });
  check('a build within its roll passes', at(good) === '', at(good));
  check('one that takes fewer passes too', at(good.slice(0, 2)) === '');
  check('more of one level than was rolled is refused, though the total fits',
    at([...good.slice(0, 3), ['E1', 'ritual'], ...good.slice(4)]) === 'spell_level_count',
    at([...good.slice(0, 3), ['E1', 'ritual'], ...good.slice(4)]));
  check('and more known as both', at([...good.slice(1), ['E1', 'both']]) === 'spell_level_count', at([...good.slice(1), ['E1', 'both']]));
  check('a spell with no form is refused', at([['A1'], ...good.slice(1)]) === 'spell_form', at([['A1'], ...good.slice(1)]));
  check('and one with a form nobody prints', at([['A1', 'song'], ...good.slice(1)]) === 'spell_form');
  check('one known as both from a level the dice do not reach is refused',
    at([...good.slice(0, 5), ['A3', 'both']]).includes('power_level_cap'), at([...good.slice(0, 5), ['A3', 'both']]));
  const bad = judged(good, { spellRolls: { ...ROLL, both: 9 } });
  check('a roll the dice cannot make is refused', bad.split(',').includes('spell_rolls'), bad);
  check('and so are spells with no roll', judged(good, { spellRolls: null }).split(',').includes('spell_rolls'));
  check('but no roll and no spells is an unfinished build', judged([], { spellRolls: null }) === '');
  // The audit hands over no `spellRolls`: nothing stored the roll.
  check('the audit, which has no roll, judges against the most the dice allow', judged(good, {}) === '', judged(good, {}));
  check('and a class whose picks are counted is not asked for a form or a roll',
    judged([['A1'], ['B1']], { spellRolls: null }, { ...plain, system: BTS }) === '');

  // ── the NPC generator ──
  let gap = null;
  try { generateNpc({ cls }); } catch (e) { gap = e; }
  check('the NPC generator refuses the class by name', gap instanceof NpcGap && gap.code === 'spells_starting_dice', String(gap));

  // ── the picker's markup ──
  // The Powers step's own functions, cut out of app.js and run on the wizard's
  // state, because app.js itself needs a page.
  const app = readFileSync(appPath('app.js'), 'utf8').replace(/\r\n/g, '\n');
  const cut = (head) => { const from = app.indexOf(`\n${head}`);
    return from < 0 ? null : app.slice(from + 1, app.indexOf('\n}', from) + 2); };
  const cuts = ['function spellGroupRows(', 'function powerRows(', 'function spellLevelRows(', 'function spellFormPick(',
    'function tieredStartHtml(', 'function startingSpellHtml(', 'function powerList(', 'function togglePower(',
    "$('app').addEventListener('change', "].map(cut);
  check('the picker can be cut out of app.js', cuts.every(Boolean), json(cuts.map((c) => !!c)));
  const drawnBy = (state, use) => {
    const did = [];
    let onChange = null;
    const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const outside = { S: wizardS, esc, escHtml: esc, escJs: esc, startingGroups, startingPicksFor,
      SpellTraditions: { partition: (rows) => ({ general: rows, traditions: [] }), slugOf: () => '', listTitle: () => 'Spells', noun: () => 'spells' },
      Picker: { filter: (rows) => rows, match: () => true, inputHtml: () => '' },
      inSystem: () => true, spellTraditionAllowed: () => true, retoldSpells: () => new Set(), grantedSpellHtml: () => '', misfiledSpellNote: () => '',
      render: () => did.push('render'), queueDraftSave: () => did.push('draft'),
      $: () => ({ addEventListener: (type, fn) => { onChange = fn; } }) };
    try {
      Object.assign(wizardS, freshState(), { spellCatalog: catalog }, state);
      const made = new Function(...Object.keys(outside), `${cuts.map((c) => (c.startsWith('function') ? c : `${c});`)).join('\n')}
        return { html: startingSpellHtml };`)(...Object.values(outside));
      return use({ html: made.html, did, change: (dataset, value) => onChange({ target: { dataset, value } }) });
    } finally { Object.assign(wizardS, freshState()); }
  };
  // [the group a row is in, its name, the form chosen under it], for every row
  // that has a select.
  const formsAsked = (html) => [...html.matchAll(/data-kind="[^"]*" data-name="([^"]*)"(?: data-gi="(\d+)")?>(?:(?!<label)[\s\S])*?<\/label><div class="form-pick">([\s\S]*?)<\/div>/g)]
    .map((m) => [m[2] ?? null, m[1], /data-act="spell-form" data-name="([^"]*)"/.exec(m[3])?.[1] === m[1]
      ? /<option value="(\w+)" selected>/.exec(m[3])?.[1] : 'not its own']);
  const selects = (html) => (html.match(/<select /g) || []).length;
  const build = { cls: rolled, spellGroups: { 0: ['A1', 'B1'], 1: [], 2: ['D1'] }, spellForms: { B1: 'ritual', D1: 'ritual' } };
  const page = drawnBy(build, (p) => p.html());
  check('spell or ritual is asked under each chosen row, with the form it holds, and never of one known as both',
    selects(page) === 2 && json(formsAsked(page)) === '[["0","A1","spell"],["0","B1","ritual"]]', json([selects(page), formsAsked(page)]));
  check('and each select says which invocation it is for',
    json([...page.matchAll(/<select [^>]*aria-label="([^"]*)"/g)].map((m) => m[1])) === '["Known as a (A1)","Known as a (B1)"]',
    json(page.match(/<select [^>]*>/g)));
  const offered = [...page.matchAll(/data-act="power"[^>]*data-name="([^"]*)" data-gi="(\d+)"/g)].map((m) => m[2] + m[1]).sort().join();
  check('a name chosen in one group is not offered in another, so no pick is spent twice',
    offered === '0A1,0B1,0C1,0E1,1A2,1B2,2A2,2B2,2C1,2D1,2E1', offered);
  const words = page.replace(/<[^>]+>/g, ' ').replace(/&mdash;/g, '—').replace(/\s+/g, ' ');
  check('the captions give each count as rolled, its die, and what is known both ways',
    ['Spells — 3/6 (arcane magic · rolled for each spell level)', '3 spells from level 1, rolled on 1D6 — 2/3',
     '1 spell from level 2, rolled on 1D4 — 0/1', '2 spells from levels 1, 2, each known as spell and ritual, rolled on 2D4 — 1/2']
      .every((t) => words.includes(t)), words.slice(0, 700));
  const lone = drawnBy({ cls: withStartingRolls({ magic: { type: 'arcane', spells_starting_dice: { levels: { 1: '1d6' } }, spells_per_level: 0 } },
    { levels: { 1: 2 } }), spells: ['A1'] }, (p) => p.html());
  check('a class that rolls one group is asked the same from its flat list', json(formsAsked(lone)) === '[[null,"A1","spell"]]'
    && selects(lone) === 1, json(formsAsked(lone)));
  const ordinary = drawnBy({ cls: { magic: { ...plain.magic, type: 'spell' } }, spells: ['A1'] }, (p) => p.html());
  check('a class whose picks are counted has no select and no word of a roll', ordinary.includes('checked')
    && !ordinary.includes('form-pick') && selects(ordinary) === 0 && !/rolled/i.test(ordinary), ordinary.slice(0, 400));
  const changed = drawnBy(build, (p) => { p.change({ act: 'spell-form', name: 'A1' }, 'ritual'); return json([wizardS.spellForms, p.did]); });
  check('a change is held and the draft saved, with no redraw to take the focus',
    changed === '[{"B1":"ritual","D1":"ritual","A1":"ritual"},["draft"]]', changed);
  const again = drawnBy(build, (p) => { const at = { act: 'power', kind: 'spell-start', name: 'B1', gi: '0' };
    p.change(at); p.change(at); return json(formsAsked(p.html())); });
  check('an invocation taken off and chosen again is a spell again', again === '[["0","A1","spell"],["0","B1","spell"]]', again);

  // The label sits under the name: a row's checkbox and its gap, and no more.
  const css = readFileSync(appPath('styles.css'), 'utf8');
  const pad = /\.form-pick \{ padding: (\d+)px 0 \d+px (\d+)px;/.exec(css);
  const rowGap = /\.chkrow, \.mc-item \{[^}]*gap: (\d+)px/.exec(css);
  check('the choice lines up with the name above it, clear of it by the focus ring',
    !!pad && !!rowGap && +pad[2] === 13 + +rowGap[1] && +pad[1] >= 3, json([pad?.[0], rowGap?.[1]]));

  // ── the sheet ──
  const sheet = readFileSync(appPath('sheet.js'), 'utf8');
  const map = /const SPELL_FORM_TEXT = (\{[\s\S]*?\});/.exec(sheet);
  const said = map ? new Function(`return ${map[1]};`)() : {};
  check('the sheet has words for every form', SPELL_FORMS.every((f) => said[f] === `known as ${
    f === 'both' ? '' : 'a '}${FORM_LABELS[f]}`), json(said));
  const line = /\$\{(kind === 'spell' && SPELL_FORM_TEXT\[p\.form\] \? `[^\n]*` : '')\}/.exec(sheet);
  const drawn = (kind, form) => (line ? new Function('kind', 'p', 'SPELL_FORM_TEXT', `return ${line[1]};`)(kind, { form }, said) : null);
  check('and prints them on a spell that has one, and nothing on any other',
    !!drawn('spell', 'ritual')?.includes('known as a ritual') && drawn('spell', undefined) === '' && drawn('psionic', 'ritual') === '',
    json([drawn('spell', 'ritual'), drawn('spell', undefined)]));
}
}
