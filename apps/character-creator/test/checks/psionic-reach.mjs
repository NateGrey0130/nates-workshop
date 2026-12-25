// A psionic power held under another game reaches a system that prices it (plan
// sys-17 row 15, BOOK-INGEST-AUDIT F203).
//
// `psionic_powers.system` holds one game, and Induce Pain is held as Nightbane's,
// so a Beyond the Supernatural class naming it was offered a list without it. A
// `psionic_system_costs` row for the build's system now admits the power as well
// as pricing it. The wizard's three pickers, the create validator, the level-up
// resolver and the sheet's two pickers are each RUN here on the same rows and
// must agree - and a game with no such row must still be refused.
//
// The fixtures are SYNTHETIC, except the last check, which reads the script that
// writes the three real rows.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import * as leveling from '../../js/leveling.js';
import { applyPsionicCosts, psionicCostMap } from '../../js/psionic-costs.js';
import { validateCharacter } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { loadPowerCatalog, powerGrantsFor, resolvePowerPicks } from '../../../../functions/api/character-creator/_lib/power-picks.js';
import { appDir, appPath, check, repoRoot, section, wantSection } from '../harness.mjs';

const SECTIONS = ['A psionic power reaches a game that prices it'];
const json = (v) => JSON.stringify(v);
const BTS = 'beyond-the-supernatural';

const row = (name, isp, system) => ({ name, category: 'Sensitive', isp, isp_note: null, min_tier: null, system });
const ROWS = [row('Anyone', 4, null), row('Shared Pain', 2, 'nightbane'), row('Nightbane Only', 3, 'nightbane')];
const COSTS = [
  { power_name: 'Shared Pain', system: BTS, isp: 5, isp_note: null, source_book: 'BTS p.77' },
  { power_name: 'Anyone', system: 'rifts', isp: 6, isp_note: null, source_book: 'R p.1' },
];
const psychic = (system, from) => ({ name: 'Fixture', system, psionics: { type: 'major', powers_starting: 9, powers_per_level: 9,
  categories_allowed: ['Sensitive'], ...(from ? { powers_from: from } : {}) } });
const ALL = ROWS.map((r) => r.name);

// [who, the class, what a pick may be]
const CASES = [
  ['a class of a game that prices the power', psychic(BTS), ['Anyone', 'Shared Pain']],
  ['the same class naming its powers', psychic(BTS, ALL), ['Anyone', 'Shared Pain']],
  ['a Rifts class', psychic('rifts'), ['Anyone']],
  ['a Rifts class naming all three', psychic('rifts', ALL), ['Anyone']],
  ['a class of the game that holds them', psychic('nightbane'), ALL],
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

section('A psionic power reaches a game that prices it');
{
  const read = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  const catalogFor = (system) => applyPsionicCosts(ROWS, psionicCostMap(COSTS.filter((c) => c.system === system)));

  const app = read(appPath('app.js'));
  const cut = (head) => { const from = app.indexOf(`\n${head}`);
    return from < 0 ? null : app.slice(from + 1, app.indexOf('\n}', from) + 2); };
  const cuts = ['function inSystem(', 'function advPsiPool(', 'function psiConfig(', 'function tieredStartHtml(',
    'function startingPsiHtml(', 'function renderPowers('].map(cut);
  check('the wizard\'s psionic pickers can be cut out of app.js', cuts.every(Boolean), json(cuts.map(Boolean)));

  const wizard = (cls, which) => {
    let seen = [];
    const outside = { ...leveling, esc: (v) => String(v ?? ''), categoryLabel: String,
      categoryAllows: (cats, p) => cats.includes(p.category),
      S: { cls, system: cls.system, psiCatalog: catalogFor(cls.system), psi: [], psiFilter: '' },
      derive: { meetsTier: () => true }, systemAllows: () => true, psiClass: () => cls,
      canRollPsionics: () => false, startingSpellHtml: () => '', startingGroups: () => [],
      Picker: { filter: (rows) => rows, match: () => true, inputHtml: () => '' }, powerList: () => [],
      stepApplies: () => false, ST: {}, $: () => ({}),
      psiGroupRows: (rows) => { seen.push(...rows.map((r) => r.name)); return ''; } };
    const got = new Function(...Object.keys(outside), `${cuts.join('\n')}
      return { start: () => renderPowers(), level: () => advPsiPool(),
        split: () => startingPsiHtml(S.cls, [{ count: 9, categories: S.cls.psionics.categories_allowed, from: S.cls.psionics.powers_from }]) };`)(
      ...Object.values(outside))[which]();
    if (which === 'level') seen = got.map((r) => r.name);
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
    const C = { data: { campaign_system: cls.system, powers: [] }, cls, spellCatalog: [], psiCatalog: catalogFor(cls.system),
      talentCatalog: [], claimingPowers: true, pendingPowers: pending, pendingPowersTotal: pending.length };
    const fns = new Function('C', 'escHtml', 'globalThis', 'poolMax',
      `${pickers}\nreturn { powerPickerBlock, pendingPowersPanel };`)(C, (x) => String(x ?? ''),
      { skillCats: { categoryAllows: (cats, p) => cats.includes(p.category), categoryLabel: String } }, () => null);
    const html = banked ? fns.pendingPowersPanel()
      : fns.powerPickerBlock(leveling.buildProposal({ level: 1, hp_max: null, sdc_max: null, skills: [] }, cls, 2));
    return [...new Set([...html.matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]))];
  };

  // The server reads its catalog through its own SQL, on schema.sql in memory.
  const mem = new DatabaseSync(':memory:');
  mem.exec(read(join(repoRoot, 'db', 'schema.sql')));
  const ins = mem.prepare('INSERT INTO psionic_powers (name, category, isp, system) VALUES (?,?,?,?)');
  for (const r of ROWS) ins.run(r.name, r.category, r.isp, r.system);
  const price = mem.prepare('INSERT INTO psionic_system_costs (power_name, system, isp, source_book) VALUES (?,?,?,?)');
  for (const c of COSTS) price.run(c.power_name, c.system, c.isp, c.source_book);
  const env = { DB: { prepare: (sql) => ({
    bind: (...b) => ({ all: async () => ({ results: mem.prepare(sql).all(...b) }) }),
    all: async () => ({ results: mem.prepare(sql).all() }),
  }), batch: async (s) => Promise.all(s.map((x) => x.all())) } };
  const claim = (cls, name) => resolvePowerPicks(env, { grants: banks(cls), existingPowers: [], system: cls.system,
    picks: [{ kind: 'psionic', name, granted_at_level: 2, slot: 0 }] });
  // Loaded with no system, as the create route and the audit load it.
  const powerCatalog = await loadPowerCatalog(env, ALL, null);
  const create = (cls, name) => validateCharacter({ character: { level: 1 }, cls, skills: [], attributes: {}, abilities: [],
    pools: {}, system: cls.system, powerCatalog, powers: [{ type: 'psionic', name }] }).violations
    .filter((v) => v.rule.startsWith('power_'));

  const same = (a, b) => json([...a].sort()) === json([...b].sort());
  for (const [who, cls, want] of CASES) {
    const claimed = [];
    for (const n of ALL) if (!(await claim(cls, n)).errors.length) claimed.push(n);
    const got = {
      'the starting picker': wizard(cls, 'start'),
      'the split starting picker': wizard(cls, 'split'),
      'the wizard\'s level-up picker': wizard(cls, 'level'),
      'the create validator': ALL.filter((n) => !create(cls, n).length),
      'the level-up resolver': claimed,
      'the sheet\'s level-up picker': sheet(cls),
      'the sheet\'s banked picks': sheet(cls, banks(cls)),
    };
    for (const [where, names] of Object.entries(got)) check(`${who}: ${where}`, same(names, want), json(names));
  }

  check('the refusal of an unpriced power still names its game',
    create(psychic('rifts'), 'Shared Pain')[0]?.rule === 'power_system', json(create(psychic('rifts'), 'Shared Pain')));
  const paid = (await claim(psychic(BTS), 'Shared Pain')).powers[0];
  check('a power reached this way costs this game\'s price', paid?.cost === 5, json(paid));
  mem.close();

  const script = read(join(appDir, 'db', '~849-beyond-the-supernatural-nightbane-psionics.sql'));
  for (const [name, isp] of [['Induce Pain', 2], ['Divination', 3], ['Mediumship/Clairsentience', 4]]) {
    check(`Beyond the Supernatural prices ${name} at ${isp}`,
      script.includes(`SELECT '${name}', '${BTS}', ${isp},`));
  }
}
}
