// What the sheet's pickers offer: Talents and spells at a level-up, and the
// category bridge every picker waits for.
//
// Lifted out of rendered-ui.mjs whole on 2026-12-31.

import { readFileSync } from 'node:fs';

import { check, section, wantSection, appPath } from '../harness.mjs';
import { buildProposal, spellTraditionAllowed, spellTraditionsAllowed } from '../../js/leveling.js';
import { functionBody } from './rendered-ui.mjs';

const SECTIONS = [
  'A Talent earned at level-up can be chosen, then or later',
  'A levelled-up spell pick keeps to the traditions of its class',
  'The sheet waits for its category bridge',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  // A TALENT EARNED AT LEVEL-UP CAN BE CHOSEN, THERE OR LATER.
  //
  // BOOK-INGEST-AUDIT F76 banked Talent grants on a level-up and never put them on
  // the proposal, and the sheet loaded no Talent catalog. So the free Talents at
  // levels four, seven, ten and twelve banked with no picker, and the banked-picks
  // panel - two-way, spell or else psionic - offered PSIONIC POWERS to spend them
  // on, which the server then refused. Nothing could spend one.
  //
  // RUN, not matched: the three functions are cut out of sheet.js and executed
  // against a stub `C`, because every earlier defect in this feature read correct
  // as text.
  section('A Talent earned at level-up can be chosen, then or later');
  {
    const cls = { talents: { talents_starting: 1, talents_schedule: [
      { level: 4, count: 1 }, { level: 7, count: 1 }] } };
    const prop = buildProposal({ level: 3, hp_max: null, sdc_max: null, skills: [] }, cls, 4);
    check('the level-up proposal carries the Talent grant',
      prop.talent_picks?.applicable === true && prop.talent_picks?.total === 1,
      JSON.stringify(prop.talent_picks));

    const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
    const cut = (from, to) => {
      const a = sheetSrc.indexOf(from), b = sheetSrc.indexOf(to, a);
      return a >= 0 && b > a ? sheetSrc.slice(a, b) : '';
    };
    const src = cut('function powerPickerBlock(', '// Every power slot the level-up panel')
      + cut('function pendingPowersPanel(', 'async function claimPowers(');
    check('the sheet catalog load keeps the Talents', /C\.talentCatalog = catalogs\.talents/.test(sheetSrc));

    const C = {
      data: { campaign_system: 'nightbane', powers: [{ name: 'Held Talent', type: 'talent' }],
              ppe_max: 30, ppe_base_spent: 10 },
      cls, spellCatalog: [], psiCatalog: [{ name: 'Sixth Sense', category: 'Sensitive', system: null }],
      talentCatalog: [
        { name: 'Soul Shield', tier: 'common', system: 'nightbane', min_character_level: null, acquire_ppe: 6 },
        { name: 'Fifth-Level Talent', tier: 'common', system: 'nightbane', min_character_level: 5, acquire_ppe: 15 },
        { name: 'Held Talent', tier: 'common', system: 'nightbane', min_character_level: null, acquire_ppe: 5 },
        { name: 'Other System', tier: 'common', system: 'rifts', min_character_level: null, acquire_ppe: 5 },
      ],
      claimingPowers: true,
      pendingPowers: [{ kind: 'talent', granted_at_level: 4, slot: 0, count: 1 }],
      pendingPowersTotal: 1,
    };
    const esc = (s) => String(s ?? '');
    let fns = null;
    try {
      // poolMax is the sheet-layout helper, stubbed with its P.P.E. rule.
      const poolMax = (data, key) => (data[key + '_max'] == null ? null
        : data[key + '_max'] - (key === 'ppe' ? Number(data.ppe_base_spent) || 0 : 0));
      fns = new Function('C', 'escHtml', 'globalThis', 'poolMax',
        `${src}\nreturn { powerPickerBlock, pendingPowersPanel };`)(C, esc, {}, poolMax);
    } catch (e) {
      check('the pickers run outside the page', false, e.message);
    }
    const options = (html) => [...html.matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]);

    const up = fns ? fns.powerPickerBlock(prop) : '';
    check('the level-up picker shows a Talents block', /Talents <span/.test(up), up.slice(0, 200));
    check('and its select is tagged as a talent, so the server consumes the talent grant',
      /data-kind="talent"/.test(up));
    check('and it offers Talents - not psionic powers, not one already held, not another system',
      JSON.stringify(options(up)) === '["Soul Shield"]', JSON.stringify(options(up)));

    const banked = fns ? fns.pendingPowersPanel() : '';
    check('the banked panel offers Talents for a banked Talent grant, not psionic powers',
      JSON.stringify(options(banked)) === '["Soul Shield"]', JSON.stringify(options(banked)));
    check('and tags it a talent too', /data-kind="talent"/.test(banked));

    // The server refuses a Talent whose min_character_level is above the grant's
    // level, so the picker must not offer one: a level-7 grant can have it.
    C.pendingPowers = [{ kind: 'talent', granted_at_level: 7, slot: 0, count: 1 }];
    const later = fns ? fns.pendingPowersPanel() : '';
    check('a fifth-level Talent waits for a grant from level five or later',
      JSON.stringify(options(later)) === '["Soul Shield","Fifth-Level Talent"]', JSON.stringify(options(later)));

    // And nothing moved for the two kinds that already worked.
    C.pendingPowers = [{ kind: 'psionic', granted_at_level: 4, slot: 0, count: 1, categories: null }];
    const psi = fns ? fns.pendingPowersPanel() : '';
    check('a banked psionic grant still offers psionic powers',
      JSON.stringify(options(psi)) === '["Sixth Sense"]', JSON.stringify(options(psi)));

    // TALENT PURCHASES (BOOK-INGEST-AUDIT F101): the same pool, a different grant
    // kind, and the two things a player needs before choosing - each price, and
    // what is left of the base to pay it from (30 rolled - 10 spent = 20).
    const buyer = { talents: { talents_starting: 1, talents_purchases_per_level: 2 } };
    const buyProp = buildProposal({ level: 3, hp_max: null, sdc_max: null, skills: [] }, buyer, 4);
    const buyUp = fns ? fns.powerPickerBlock(buyProp) : '';
    check('the level-up offers Talents to buy, tagged as purchases',
      /Talents to buy/.test(buyUp) && /data-kind="talent_purchase"/.test(buyUp), buyUp.slice(0, 300));
    check('with each Talent\'s price', /Soul Shield \(6 P\.P\.E\. to buy\)/.test(buyUp), buyUp.slice(0, 600));
    check('and what is left of the base to pay from', /20 P\.P\.E\. left to spend/.test(buyUp));

    C.claimingPowers = false;
    C.pendingPowers = [{ kind: 'talent', granted_at_level: 4, slot: 0, count: 1 },
                       { kind: 'talent_purchase', granted_at_level: 4, slot: 0, count: 2 }];
    C.pendingPowersTotal = 3;
    const banner = fns ? fns.pendingPowersPanel() : '';
    check('the banked banner counts purchases apart from powers that are owed',
      /1 unspent power · 2 Talent purchases available/.test(banner), banner.replace(/\s+/g, ' ').slice(0, 200));
    C.claimingPowers = true;
    const buyBanked = fns ? fns.pendingPowersPanel() : '';
    check('and the banked panel offers them priced, tagged as purchases',
      /data-kind="talent_purchase"/.test(buyBanked) && /Soul Shield \(6 P\.P\.E\. to buy\)/.test(buyBanked));
  }

  // ---------- A levelled-up spell pick keeps to the class's traditions ----------
  // BOOK-INGEST-AUDIT F57 gave a class the traditions its level-gated spell
  // picks may reach, and the server has refused a spell outside them since. The
  // banked-picks panel applied the same test; the level-up picker did not. So a
  // Ley Line Walker levelling up was offered every warlock and necromancy spell
  // in the catalog, chose one, and was refused on Confirm.
  //
  // What is asserted is AGREEMENT WITH THE SERVER'S OWN RULE, spell by spell:
  // js/leveling.js is what resolvePowerPicks asks, and the sheet cannot import
  // it, so the only thing that keeps the two in step is a check that runs both.
  section('A levelled-up spell pick keeps to the traditions of its class');
  {
    const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
    const cut = (from, to) => {
      const a = sheetSrc.indexOf(from), b = sheetSrc.indexOf(to, a);
      return a >= 0 && b > a ? sheetSrc.slice(a, b) : '';
    };
    const src = cut('function powerPickerBlock(', '// Every power slot the level-up panel')
      + cut('function pendingPowersPanel(', 'async function claimPowers(');
    const spells = [
      { name: 'Globe of Daylight', level: 1, tradition: null, system: null },
      { name: 'Air: Cloud of Steam', level: 1, tradition: 'Warlock', system: null },
      { name: 'Necro: Animate Dead', level: 1, tradition: 'necromancy', system: null },
    ];
    const run = (cls, pending = []) => {
      const C = { data: { campaign_system: 'rifts', powers: [] }, cls, spellCatalog: spells, psiCatalog: [],
        talentCatalog: [], claimingPowers: true, pendingPowers: pending,
        pendingPowersTotal: pending.reduce((n, g) => n + g.count, 0) };
      try {
        return new Function('C', 'escHtml', 'globalThis', 'poolMax',
          src + '\nreturn { powerPickerBlock, pendingPowersPanel };')(C, (x) => String(x ?? ''), {}, () => null);
      } catch (e) {
        check('the pickers run outside the page', false, e.message);
        return null;
      }
    };
    const options = (html) => [...html.matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]);
    const levelUp = (cls) => {
      const fns = run(cls);
      return fns ? options(fns.powerPickerBlock(
        buildProposal({ level: 1, hp_max: null, sdc_max: null, skills: [] }, cls, 2))) : null;
    };
    const serverAllows = (cls) => spells
      .filter((x) => spellTraditionAllowed(x, spellTraditionsAllowed(cls))).map((x) => x.name);

    const none = { magic: { spells_per_level: 1 } };
    const warlock = { magic: { spells_per_level: 1, spell_traditions_allowed: ['warlock'] } };
    const both = { magic: { spells_per_level: 1, spell_traditions_allowed: ['Warlock', 'Necromancy'] } };
    check('a class naming no tradition is offered general spells only',
      JSON.stringify(levelUp(none)) === '["Globe of Daylight"]', JSON.stringify(levelUp(none)));
    check('a class naming one is offered that one beside them, whatever the capitals',
      JSON.stringify(levelUp(warlock)) === '["Globe of Daylight","Air: Cloud of Steam"]', JSON.stringify(levelUp(warlock)));
    for (const [what, cls] of [['none', none], ['one', warlock], ['two', both]]) {
      check('the level-up picker offers exactly what the server will accept: a class naming ' + what,
        JSON.stringify(levelUp(cls)) === JSON.stringify(serverAllows(cls)),
        JSON.stringify({ picker: levelUp(cls), server: serverAllows(cls) }));
    }
    // A named list replaces the gate, as it does on the server (`!list &&` there).
    const listed = { magic: { spells_schedule: [{ level: 2, count: 1, from: ['Necro: Animate Dead'] }] } };
    check('a grant naming its spells is offered them, tradition or not',
      JSON.stringify(levelUp(listed)) === '["Necro: Animate Dead"]', JSON.stringify(levelUp(listed)));

    // The banked panel reads the grant's own frozen list, through the same test.
    const banked = (traditions) => {
      const fns = run(none, [{ kind: 'spell', granted_at_level: 2, slot: 0, count: 1, spell_levels: null, traditions }]);
      return fns ? options(fns.pendingPowersPanel()) : null;
    };
    check('a banked pick keeps the traditions it was granted with',
      JSON.stringify(banked(['warlock'])) === '["Globe of Daylight","Air: Cloud of Steam"]', JSON.stringify(banked(['warlock'])));
    check('one granted with none reaches general spells only',
      JSON.stringify(banked([])) === '["Globe of Daylight"]', JSON.stringify(banked([])));
    check('and one banked before the column existed is unrestricted, as the server reads it',
      banked(null)?.length === 3 && spells.every((x) => spellTraditionAllowed(x, null)), JSON.stringify(banked(null)));
    check('both pickers ask one test, so they cannot drift apart again',
      (sheetSrc.match(/spellTraditionOk\(x, /g) || []).length === 2
        && !/g\.traditions\.some\(/.test(sheetSrc), 'a picker has its own copy of the tradition test');
  }

  // ---------- The sheet waits for its category bridge ----------
  // sheet.js is a classic script and cannot import parser.js, so the page hands
  // it categoryAllows and categoryLabel on globalThis.skillCats. The bridge used
  // to be an inline MODULE, which runs after every classic script, and the three
  // helpers that read it fell back to a plain `includes` while it was unset. That
  // rule drops an OBJECT category ({ name, except }), so a picker drawn before
  // the module had run silently offered less than the class grants. Now the
  // bridge publishes a promise from a classic script that runs first, load()
  // waits for it beside the catalogs every picker reads, and the fallback is
  // gone. Run, not read: the bridge is executed with an import that answers
  // late, and both kinds of picker are called on an object-gated fixture.
  section('The sheet waits for its category bridge');
  {
    const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
    const html = readFileSync(appPath('sheet.html'), 'utf8');
    const parser = await import('../../js/parser.js');
    const cut = (from, to) => {
      const a = sheetSrc.indexOf(from), b = sheetSrc.indexOf(to, a);
      return a >= 0 && b > a ? sheetSrc.slice(a, b) : '';
    };

    // The bridge, as the page runs it, with an import that resolves later than
    // sheet.js starts.
    const bridge = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
      .map((m) => m[1]).find((b) => /globalThis\.skillCatsReady\s*=/.test(b)) ?? null;
    check('the bridge is a classic script that publishes a ready promise', bridge !== null,
      'no plain <script> sets globalThis.skillCatsReady');
    check('and it runs before sheet.js does',
      bridge !== null && html.indexOf(bridge) < html.indexOf('<script src="sheet.js">'));
    const g = {};
    let asked = null;
    const lateImport = (path) => {
      asked = path;
      return new Promise((resolve) => setTimeout(() => resolve(parser), 25));
    };
    if (bridge) {
      try {
        new Function('globalThis', '__import', bridge.replace(/\bimport\(/g, '__import('))(g, lateImport);
      } catch (e) {
        check('the bridge runs outside the page', false, e.message);
      }
    }
    check('the bridge imports the shared matcher', asked === '/apps/character-creator/js/parser.js', String(asked));
    check('and has not resolved when sheet.js starts',
      g.skillCats === undefined && typeof g.skillCatsReady?.then === 'function');

    // load() fills the catalogs every picker reads, so a picker cannot draw
    // before it returns. The bridge has to be in the batch load() awaits.
    const load = functionBody(sheetSrc, 'async function load()') || '';
    const batch = load.indexOf('await Promise.all([');
    const batchEnd = batch < 0 ? -1 : load.indexOf(']);', batch);
    const waits = load.indexOf('globalThis.skillCatsReady');
    check('load() waits for the bridge in the batch that fetches the catalogs',
      batch > 0 && waits > batch && waits < batchEnd
        && batchEnd < load.indexOf('C.skillCatalog =') && batchEnd < load.indexOf('C.psiCatalog ='),
      'globalThis.skillCatsReady is not inside load()\'s await Promise.all([...])');
    if (g.skillCatsReady) await g.skillCatsReady.catch(() => {});

    // The psionic pickers (banked panel) and the skill picker, on an object gate.
    const psiSrc = cut('const psiAdmits', '// WHICH TRADITIONS') + cut('function pendingPowersPanel(', 'async function claimPowers(');
    const psiCatalog = [
      { name: 'Alter Aura', category: 'Physical' }, { name: 'Telekinesis', category: 'Physical' },
      { name: 'See Aura', category: 'Sensitive' }, { name: 'Mind Bolt', category: 'Super' },
    ];
    const pending = [{ kind: 'psionic', granted_at_level: 2, slot: 0, count: 1,
      categories: [{ name: 'Physical', except: ['Telekinesis'] }, 'Sensitive'] }];
    const options = (html) => [...html.matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]);
    const psiOptions = (glob) => {
      const C = { data: { campaign_system: 'rifts', powers: [] }, spellCatalog: [], psiCatalog, talentCatalog: [],
        claimingPowers: true, pendingPowers: pending, pendingPowersTotal: 1 };
      try {
        return { options: options(new Function('C', 'escHtml', 'globalThis', 'poolMax',
          psiSrc + '\nreturn pendingPowersPanel;')(C, (x) => String(x ?? ''), glob, () => null)()) };
      } catch (e) { return { threw: e.message }; }
    };
    const skillSrc = (functionBody(sheetSrc, 'function pickerBlock(') || '') + '\n}';
    const skillCatalog = [
      { name: 'Climbing', category: 'Physical', base: 40 }, { name: 'Swimming', category: 'Physical', base: 50 },
      { name: 'Cooking', category: 'Domestic', base: 35 },
    ];
    const grants = [{ level: 4, count: 1, kind: 'related', categories: [{ name: 'Physical', except: ['Swimming'] }] }];
    const skillOptions = (glob) => {
      const C = { data: { skills: [], attributes: {}, campaign_system: null }, skillCatalog,
        pickShowAll: false, pickFilter: '', pickValues: {}, pickLangs: {} };
      const Picker = { filter: (rows) => rows, inputHtml: () => '' };
      const langSkills = { isRepeatableRow: () => false, LITERACY_OTHER: 'Literacy: Other' };
      try {
        return { options: options(new Function('C', 'escHtml', 'globalThis', 'Picker', 'langSkills',
          skillSrc + '\nreturn pickerBlock;')(C, (x) => String(x ?? ''), glob, Picker, langSkills)(grants, 1, 'lu')) };
      } catch (e) { return { threw: e.message }; }
    };

    const psiLate = psiOptions(g);
    check('once the bridge resolves late, the psionic picker admits an object-gated category',
      JSON.stringify(psiLate.options) === '["Alter Aura","See Aura"]', JSON.stringify(psiLate));
    const skillLate = skillOptions(g);
    check('and so does the skill picker',
      JSON.stringify(skillLate.options) === '["Climbing"]', JSON.stringify(skillLate));
    // No second rule: without the bridge a picker fails loudly rather than
    // quietly offering three categories where the class grants thirteen.
    for (const [what, got, want] of [['psionic', psiOptions({}), 'Alter Aura'], ['skill', skillOptions({}), 'Climbing']]) {
      check(`without the bridge the ${what} picker never drops an object category silently`,
        !!got.threw || (got.options || []).includes(want), JSON.stringify(got));
    }
    check('no category helper keeps a plain includes fallback',
      !/allowed\.includes\(s\.category\)/.test(sheetSrc) && !/cats\.includes\(power\.category\)/.test(sheetSrc));
  }
}
