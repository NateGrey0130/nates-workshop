// The Implant/Cyber Expense Account (plan sys-04 row 17; N&S printed 17, 49-55).
//
// A class states it as `cybernetics: { account, max_items, kinds }`.
// js/cyber-account.js is the one reader: the parser validates the key through
// it, the Equipment step shows the remainder and refuses a pick through it, and
// the create endpoint refuses through it. The step's own functions are cut out
// of app.js and run; characters.js is driven by regression.mjs.
//
// The fixtures are SYNTHETIC rows in the gear table's shape, never book rows,
// so a later data fix cannot move these checks.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cyberAccountErrors, cyberAccountState, cyberAccountFindings, cyberPickRefusal, cyberCountLine,
         cyberneticKind, isCybernetic, CYBER_KINDS } from '../../js/cyber-account.js';
import { parseClassMarkdown, combineClasses } from '../../js/parser.js';
import { CLASS_KEYS, CLASS_MERGE } from '../../js/class-keys.js';
import { validateCharacter, loadGearRows } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { appDir, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['The cybernetics expense account (N&S p17, p49-55)'];

const NS = 'ninjas-and-superspies';
const json = (v) => JSON.stringify(v);
const gear = (id, name, cost, category = 'cybernetics') => ({
  id, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, ''), name, cost, category, system: NS, metal: 0 });
const ROWS = [
  gear(1, 'T Eye (Implant)', 100000), gear(2, 'T Ear (Implant)', 200000),
  gear(3, 'T False Face (Disguise)', 50000), gear(4, 'T Hook (Attachment)', 300000),
  gear(5, 'T Odd Thing', 10000), gear(6, 'T Priceless Lung (Implant)', null),
  gear(7, 'T Rifle', 900000, 'weapon'),
];
const of = (id, qty = 1) => ({ item_id: id, qty });

const cls = (cybernetics, more = {}) => ({ id: 't', name: 'T', system: NS, category: 'occ',
  skills: { occ_skills: [] }, cybernetics, ...more });
// The five shapes the book prints.
const ANY = cls({ account: 1250000 });
const WIRED = cls({ account: 1000000, max_items: 4, kinds: { attachment: 1, disguise: 4, implant: 4 } });
const EITHER = cls({ account: 500000, max_items: 2, kinds: { implant: 2, disguise: 2 } });
const HOOKS = cls({ account: 450000, max_items: null, kinds: { attachment: null } });

const rules = (c, items, redirects) => cyberAccountFindings(cyberAccountState({ cls: c, items, rows: ROWS, redirects }))
  .map((f) => f.rule).join(',');

const md = (line) => parseClassMarkdown(`---\nid: t\nname: T\nsystem: ${NS}\nsource_book: B\ncategory: occ\n`
  + `starting_money: 5000\ncybernetics: ${line}\n---\n\n## Lore\n\nx\n`);

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

section('The cybernetics expense account (N&S p17, p49-55)');
{
  // ── the key ──
  const ok = md('{ account: 1000000, max_items: 4, kinds: { attachment: 1, disguise: 4, implant: 4 } }');
  check('the account parses from one line', ok.errors.length === 0 && json(ok.data.cybernetics)
    === '{"account":1000000,"max_items":4,"kinds":{"attachment":1,"disguise":4,"implant":4}}', json([ok.errors, ok.data?.cybernetics]));
  const nulls = md('{ account: 450000, max_items: null, kinds: { attachment: null } }');
  check('null is no limit, for the count and for a kind', nulls.errors.length === 0
    && nulls.data.cybernetics.max_items === null && nulls.data.cybernetics.kinds.attachment === null,
    json([nulls.errors, nulls.data?.cybernetics]));
  check('kinds: null is any kind', md('{ account: 5, kinds: null }').errors.length === 0);
  for (const [why, line, want] of [
    ['no account', '{ max_items: 2 }', 'cybernetics.account must be'],
    ['an account written with a dollar sign', '{ account: "$500,000" }', 'cybernetics.account must be'],
    ['an account of zero', '{ account: 0 }', 'cybernetics.account must be'],
    ['a count of zero', '{ account: 5, max_items: 0 }', 'cybernetics.max_items must be'],
    ['a kind the book has not', '{ account: 5, kinds: { gadget: 1 } }', 'cybernetics.kinds.gadget is not a kind'],
    ['a kind count that is no number', '{ account: 5, kinds: { implant: two } }', 'cybernetics.kinds.implant must be'],
    ['a misspelt key', '{ account: 5, max: 2 }', 'cybernetics.max is not a key'],
    ['a bare number', '500000', 'cybernetics must be a block'],
  ]) {
    const r = md(line);
    check(`the account refuses ${why}`, r.errors.some((e) => e.includes(want)), json(r.errors));
  }
  check('cyberAccountErrors is the parser\'s rule', cyberAccountErrors({ account: 5 }).length === 0);
  check('cybernetics is a class key, merged occupation-first',
    CLASS_KEYS.includes('cybernetics') && CLASS_MERGE.cybernetics === 'occupation-first');
  const race = { id: 'r', name: 'R', category: 'rcc', system: NS, skills: { occ_skills: [] } };
  check('a pairing takes the occupation\'s account, else the race\'s, never both',
    combineClasses(race, EITHER).cybernetics.account === 500000
      && combineClasses({ ...race, cybernetics: { account: 7 } }, EITHER).cybernetics.account === 500000
      && combineClasses({ ...race, cybernetics: { account: 7 } }, cls(undefined)).cybernetics.account === 7);

  // ── the kind of a row ──
  check('a trailing parenthesis names the kind', ROWS.slice(0, 4).map(cyberneticKind).join() === 'implant,implant,disguise,attachment');
  check('and beats another kind word in the name', cyberneticKind({ name: 'Implant Cover (Disguise)' }) === 'disguise');
  check('without one, the single kind word does',
    cyberneticKind({ name: 'Modular Forearm Attachment: Air Blaster' }) === 'attachment'
      && cyberneticKind({ name: 'Cosmetic Implants' }) === 'implant');
  check('a name with none, or two, is unsure',
    cyberneticKind({ name: 'Third Eye' }) === null && cyberneticKind({ name: 'Implant Attachment Kit' }) === null
      && cyberneticKind({ name: 'Implanted Eye' }) === null);
  check('there are three kinds', CYBER_KINDS.join() === 'attachment,disguise,implant');
  check('only category cybernetics is cybernetics', isCybernetic(ROWS[0]) && !isCybernetic(ROWS[6]) && !isCybernetic(null));

  // ── the count ──
  const st = cyberAccountState({ cls: WIRED, items: [of(1, 2), of(4), of(7, 9), { custom_name: 'Chrome arm', qty: 1 }], rows: ROWS });
  check('the account counts cybernetics at cost times quantity, and no other gear or custom item',
    st.spent === 500000 && st.left === 500000 && st.count === 3 && st.byKind.implant === 2 && st.byKind.attachment === 1, json(st));
  check('and reads as a line', cyberCountLine(st) === '3 of 4 items · 1 of 1 attachment · 0 of 4 disguises · 2 of 4 implants',
    cyberCountLine(st));
  check('a class with no account has no state and no findings',
    cyberAccountState({ cls: cls(undefined), items: [of(1)], rows: ROWS }) === null && rules(cls(undefined), [of(1, 99)]) === '');
  check('spending the account to nothing is legal, one more is not',
    rules(ANY, [of(1, 12), of(3)]) === '' && rules(ANY, [of(1, 12), of(3), of(5)]) === 'cyber_account_overspent',
    rules(ANY, [of(1, 12), of(3), of(5)]));
  check('no limit on the number means none', rules(cls({ account: 9000000 }), [of(5, 400)]) === '');
  check('a count past max_items is refused', rules(EITHER, [of(1), of(3)]) === ''
    && rules(EITHER, [of(1), of(3, 2)]) === 'cyber_account_count', rules(EITHER, [of(1), of(3, 2)]));
  check('a kind past its own cap is refused', rules(cls({ account: 9000000, kinds: WIRED.cybernetics.kinds }), [of(4, 2)])
    === 'cyber_account_kind');
  check('a kind the class does not name is refused', rules(EITHER, [of(4)]) === 'cyber_account_kind'
    && rules(HOOKS, [of(4)]) === '' && rules(HOOKS, [of(1)]) === 'cyber_account_kind');
  check('a row that names no kind is refused by kind, and taken where any will do',
    rules(EITHER, [of(5)]) === 'cyber_account_kind' && rules(ANY, [of(5)]) === '');
  check('a row with no price cannot be paid for', rules(ANY, [of(6)]) === 'cyber_account_unpriced');
  check('a negative quantity does not buy the account back',
    rules(ANY, [of(1, 12), of(3), of(5), of(4, -5)]) === 'cyber_account_overspent');
  check('gear the class grants is not bought, through a redirect as well',
    rules({ ...EITHER, equipment_starting: [{ item_id: 't-hook-attachment' }] }, [of(4)]) === ''
      && rules({ ...EITHER, equipment_starting: [{ item_id: 'old-hook' }] }, [of(4)], { 'old-hook': 't-hook-attachment' }) === '');

  // ── the Equipment step, cut out of app.js and run ──
  const app = readFileSync(join(appDir, 'app.js'), 'utf8').replace(/\r\n/g, '\n');
  const cut = (from, to) => { const a = app.indexOf(from), b = app.indexOf(to, a); return a < 0 || b < 0 ? '' : app.slice(a, b); };
  const block = cut("let cyberNote = '';", '// ---------- martial arts ----------');
  const acts = cut('function rmEquip(i)', 'function addCustom()');
  check('the step\'s code can be cut out of app.js', !!block && !!acts);
  const inputs = { 'cat-item': { value: '' }, 'cat-qty': { value: '1' } };
  const wizard = (c) => {
    const S = { cls: c, items: ROWS, itemRedirects: {}, equipment: [], removedEquip: null, bio: { money: 5000 } };
    const w = new Function('S', '$', 'render', 'gearOnOffer', 'equipmentPayload', 'rules', 'esc', 'cyberAccountState',
      'cyberAccountFindings', 'cyberPickRefusal', 'cyberCountLine',
      `${block}\n${acts}\nreturn { addCatalog, rmEquip, undoRmEquip, cyberAccountHtml, cyberBlocker, note: () => cyberNote };`)(
      S, (id) => inputs[id], () => {}, () => S.items, () => S.equipment, { currencyLabel: () => 'Dollars' }, (s) => s,
      cyberAccountState, cyberAccountFindings, cyberPickRefusal, cyberCountLine);
    const add = (id, qty = 1) => { inputs['cat-item'].value = String(id); inputs['cat-qty'].value = String(qty); w.addCatalog(); };
    return { S, add, ...w };
  };
  const w = wizard(EITHER);
  w.add(1);
  check('a pick inside the account is taken, and the remainder shown',
    w.S.equipment.length === 1 && w.note() === '' && w.cyberAccountHtml().includes('<b>400,000</b> of 500,000 dollars left · 1 of 2 items'),
    w.cyberAccountHtml());
  w.add(4);
  check('a pick of the wrong kind is refused, and says so',
    w.S.equipment.length === 1 && w.note() === 'T Hook (Attachment) is an attachment; this account buys only implants and disguises.', w.note());
  w.add(3, 2);
  check('a pick past the count is refused', w.S.equipment.length === 1 && /at most 2 items; that would be 3/.test(w.note()), w.note());
  w.add(7, 5);
  check('ordinary gear is not refused and not charged', w.S.equipment.length === 2 && w.note() === ''
    && w.cyberAccountHtml().includes('<b>400,000</b>'));
  const rich = wizard(ANY);
  rich.add(4, 5);
  check('a pick past the money is refused, nothing charged', rich.S.equipment.length === 0
    && rich.note() === 'The cybernetics account holds 1,250,000; that would spend 1,500,000.', rich.note());
  rich.add(4, 4); rich.rmEquip(0); rich.add(2, 6); rich.undoRmEquip();
  check('Undo cannot bring back what the account no longer covers',
    rich.S.equipment.length === 1 && rich.S.equipment[0].item_id === 2 && !!rich.note(), json(rich.S.equipment));
  check('and none of it touches the character\'s money', rich.S.bio.money === 5000 && w.S.bio.money === 5000);
  const none = wizard(cls(undefined));
  none.add(4, 50);
  check('a class with no account buys as before and is shown nothing', none.S.equipment.length === 1 && none.cyberAccountHtml() === '');
  const stale = wizard(EITHER);
  stale.S.equipment = [{ item_id: 4, qty: 1 }];
  check('a resumed draft that breaks the account holds the step', /this account buys only/.test(stale.cyberBlocker()));
  check('the Next button, the rail and the save all read it',
    /const stepWhy = gearWhy \|\| cyberBlocker\(\);/.test(app) && /\$\{stepWhy \? 'disabled' : ''\} onclick="goStep\(ST\.POWERS\)"/.test(app)
      && /if \(i === ST\.EQUIPMENT\) return [^\n]*: cyberBlocker\(\);/.test(app)
      && /for \(const f of cyberAccountFindings\(cyberState\(\)\)\) problems\.push/.test(app));
  check('the step draws the account and the refusal',
    /const account = cyberAccountHtml\(\);/.test(app) && /\n    \$\{account\}\n    <h3>Add from item catalog/.test(app)
      && /id="cyber-note" role="status">\$\{esc\(cyberNote\)\}/.test(app));

  // ── the create endpoint's half ──
  const judge = (c, items) => validateCharacter({ character: { level: 1 }, cls: c, skills: [], attributes: {},
    abilities: [], catalog: null, powers: [], pools: {}, system: NS, items, gearRows: ROWS, gearRedirects: {} })
    .violations.filter((v) => v.rule.startsWith('cyber_')).map((v) => v.rule).join();
  check('the validator refuses an over-spend, a count and a kind, and nothing legal',
    judge(ANY, [of(4, 5)]) === 'cyber_account_overspent' && judge(EITHER, [of(3, 3)]).includes('cyber_account_count')
      && judge(EITHER, [of(4)]) === 'cyber_account_kind' && judge(EITHER, [of(1), of(3)]) === '');
  // loadGearRows reads the rows only where something will judge them, and with
  // the two columns the account needs.
  const asked = [];
  const env = { DB: { prepare: (sql) => { asked.push(sql); const q = { bind: () => q, all: async () => ({ results: [] }) }; return q; } } };
  const loaded = await loadGearRows(env, ANY, [of(1)]);
  check('the gear rows are read for a class with an account, category and cost with them',
    Array.isArray(loaded.gearRows) && /SELECT [^\n]*\bcategory, cost FROM gear/.test(asked[0] || ''), json(asked));
  asked.length = 0;
  check('and not for a class of the same game without one',
    (await loadGearRows(env, cls(undefined), [of(1)])).gearRows === null && asked.length === 0);
}
}
