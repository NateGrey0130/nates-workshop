// A spell a game retells is offered as its retelling only (plan sys-17 row 14).
//
// `Beyond the Supernatural: See Aura` (2 P.P.E.) names the held `See Aura` (6)
// in `same_spell_as`, and both pass the system and tradition tests, so a class
// of that game was offered one spell at two prices. retoldSpells in
// js/leveling.js is the one rule. The wizard's two pickers, the create
// validator, the level-up resolver and the sheet's inlined copy are each RUN
// here on the same rows and must agree.
//
// The fixtures are SYNTHETIC, so a later data fix cannot move these checks.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import * as leveling from '../../js/leveling.js';
import { validateCharacter } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { powerGrantsFor, resolvePowerPicks } from '../../../../functions/api/character-creator/_lib/power-picks.js';
import { appPath, check, repoRoot, section, wantSection } from '../harness.mjs';

const SECTIONS = ['A spell a game retells is offered as the retelling only'];
const json = (v) => JSON.stringify(v);
const BTS = 'beyond-the-supernatural';

const row = (name, ppe, system, tradition, same) => ({ name, level: 1, ppe, ppe_note: null, system, tradition,
  same_spell_as: same ?? null });
const ROWS = [
  row('Aura', 6, null, null),
  row('BTS: Aura', 2, BTS, BTS, 'Aura'),
  row('Light', 2, null, null),
  // A Rifts tradition's retelling, which is not Rifts' own version of the spell.
  row('Flame', 8, null, null),
  row('Fire: Flame', 5, 'rifts', 'living-fire', 'Flame'),
];
const caster = (system, traditions, more = {}) => ({ system, magic: { type: 'spell', spells_starting: 9, spells_per_level: 9,
  spell_levels_allowed: [1], ...(traditions ? { spell_traditions_allowed: traditions } : {}), ...more } });

// [who, the class, what a level-gated pick may be]
const CASES = [
  ['a class of the retelling game is offered the retelling and not the held row',
    caster(BTS, [BTS]), ['BTS: Aura', 'Light', 'Flame']],
  ['a class of that game which may not reach the retelling keeps the held row',
    caster(BTS), ['Aura', 'Light', 'Flame']],
  ['a Rifts mage still sees the held row', caster('rifts'), ['Aura', 'Light', 'Flame']],
  ['and one who may reach a Rifts tradition keeps the general row beside its retelling',
    caster('rifts', ['living-fire']), ['Aura', 'Light', 'Flame', 'Fire: Flame']],
  ['a named list is untouched', caster(BTS, [BTS], { spells_from: ['Aura', 'Light'],
    spells_schedule: [{ level: 2, count: 9, from: ['Aura', 'Light'] }] }), ['Aura', 'Light']],
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

section('A spell a game retells is offered as the retelling only');
{
  const read = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  const app = read(appPath('app.js'));
  const cut = (head) => { const from = app.indexOf(`\n${head}`);
    return from < 0 ? null : app.slice(from + 1, app.indexOf('\n}', from) + 2); };
  const cuts = ['function inSystem(', 'function spellGrantBlock(', 'function tieredStartHtml(', 'function startingSpellHtml('].map(cut);
  check('the two wizard pickers can be cut out of app.js', cuts.every(Boolean), json(cuts.map(Boolean)));

  const wizard = (cls, which) => {
    const seen = [];
    const outside = { ...leveling, esc: (v) => String(v ?? ''),
      S: { cls, system: cls.system, spellCatalog: ROWS, spells: [], levelSpells: {}, spellFilter: '' },
      SpellTraditions: { listTitle: () => 'Spells', noun: () => 'spells', slugOf: () => '' },
      Picker: { filter: (rows) => rows, match: () => true, inputHtml: () => '' },
      powerList: () => [], grantedSpellHtml: () => '', misfiledSpellNote: () => '', grantKey: () => 'k',
      spellGroupRows: (rows) => { seen.push(...rows.map((r) => r.name)); return ''; } };
    new Function(...Object.keys(outside), `${cuts.join('\n')}
      return { start: startingSpellHtml, level: () => spellGrantBlock({ total: 9, grants: [{ level: 2, slot: 0, count: 9 }] }) };`)(
      ...Object.values(outside))[which]();
    return seen;
  };

  const sheetSrc = read(appPath('sheet.js'));
  const span = (from, to) => { const a = sheetSrc.indexOf(from); const b = sheetSrc.indexOf(to, a);
    return a >= 0 && b > a ? sheetSrc.slice(a, b) : ''; };
  const pickers = span('function powerPickerBlock(', '// Every power slot the level-up panel')
    + span('function pendingPowersPanel(', 'async function claimPowers(');
  const banks = (cls) => powerGrantsFor(cls, 1, 2);
  const sheet = (cls, banked) => {
    const pending = (banked || []).map((g) => ({ ...g, granted_at_level: g.level, count: 1 }));
    const C = { data: { campaign_system: cls.system, powers: [] }, cls, spellCatalog: ROWS, psiCatalog: [], talentCatalog: [],
      claimingPowers: true, pendingPowers: pending, pendingPowersTotal: pending.length };
    const fns = new Function('C', 'escHtml', 'globalThis', 'poolMax',
      `${pickers}\nreturn { powerPickerBlock, pendingPowersPanel };`)(C, (x) => String(x ?? ''), {}, () => null);
    const html = banked ? fns.pendingPowersPanel()
      : fns.powerPickerBlock(leveling.buildProposal({ level: 1, hp_max: null, sdc_max: null, skills: [] }, cls, 2));
    return [...new Set([...html.matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]))];
  };

  // The server's two, asked about every row in turn. The resolver reads its
  // catalog through its own SQL, on schema.sql in memory.
  const mem = new DatabaseSync(':memory:');
  mem.exec(read(join(repoRoot, 'db', 'schema.sql')));
  const ins = mem.prepare('INSERT INTO spells (name, level, ppe, system, tradition, same_spell_as) VALUES (?,?,?,?,?,?)');
  for (const r of ROWS) ins.run(r.name, r.level, r.ppe, r.system, r.tradition, r.same_spell_as);
  const env = { DB: { prepare: (sql) => ({
    bind: (...b) => ({ all: async () => ({ results: mem.prepare(sql).all(...b) }) }),
    all: async () => ({ results: mem.prepare(sql).all() }),
  }), batch: async (s) => Promise.all(s.map((x) => x.all())) } };
  const claim = (cls, name, grants = banks(cls)) => resolvePowerPicks(env, { grants, existingPowers: [], system: cls.system,
    picks: [{ kind: 'spell', name, granted_at_level: 2, slot: 0 }] });
  const claims = async (cls) => {
    const ok = [];
    for (const r of ROWS) if (!(await claim(cls, r.name)).errors.length) ok.push(r.name);
    return ok;
  };
  const powerCatalog = { spell: new Map(ROWS.map((r) => [r.name.toLowerCase(), r])), psionic: new Map(),
    retellings: ROWS.filter((r) => r.same_spell_as) };
  const create = (cls, name) => validateCharacter({ character: { level: 1 }, cls, skills: [], attributes: {}, abilities: [],
    pools: {}, system: cls.system, powerCatalog, powers: [{ type: 'spell', name }] }).violations
    .filter((v) => v.rule.startsWith('power_'));

  const same = (a, b) => json([...a].sort()) === json([...b].sort());
  for (const [who, cls, want] of CASES) {
    const got = {
      'the starting picker': wizard(cls, 'start'),
      'the wizard\'s level-up picker': wizard(cls, 'level'),
      'the create validator': ROWS.filter((r) => !create(cls, r.name).length).map((r) => r.name),
      'the level-up resolver': await claims(cls),
      'the sheet\'s level-up picker': sheet(cls),
      'the sheet\'s banked picks': sheet(cls, banks(cls)),
    };
    for (const [where, names] of Object.entries(got)) check(`${who}: ${where}`, same(names, want), json(names));
  }

  const own = caster(BTS, [BTS]);
  check('the refusals say what to pick instead', create(own, 'Aura')[0]?.rule === 'power_retold'
    && /own version/.test(create(own, 'Aura')[0].message) && /own version/.test((await claim(own, 'aura')).errors[0] || ''));
  const old = banks(own).map((g) => ({ ...g, traditions: null }));
  check('a grant banked before traditions were kept its whole reach, held row included',
    sheet(own, old).includes('Aura') && !(await claim(own, 'Aura', old)).errors.length, json(sheet(own, old)));
  mem.close();

  const boot = read(join(repoRoot, 'functions', 'api', 'character-creator', 'catalogs.js'));
  check('the boot catalog sends same_spell_as, or the pickers could hide nothing',
    /SELECT name, level[^']*\bsame_spell_as\b[^']* FROM spells/.test(boot));
}
}
