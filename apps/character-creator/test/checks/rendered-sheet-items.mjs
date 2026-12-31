// The sheet's inventory: the armour list, a row behind an Undo, the weapon
// cards, an item that was not added, how a value in a row's markup is escaped,
// and the item fields the endpoint sends.
//
// Lifted out of rendered-ui.mjs whole on 2026-12-31.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { appDir, repoRoot, check, section, wantSection, appPath } from '../harness.mjs';
import { functionBody } from './rendered-ui.mjs';

const SECTIONS = [
  'The Hit to picker follows the armour list',
  'A row behind an Undo stays off the screen',
  'The weapon cards follow the inventory',
  'An item that was not added leaves no note saying it was',
  'A value is escaped for the place it is written into',
  'The sheet reads only item fields its endpoint sends',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  // ---------- The Hit to picker follows the armour list ----------
  // The picker beside Damage names an armour by its place in the stored list,
  // and it was drawn by render() and by a hit and by nothing else. Armour is
  // edited in place and saved by autosave, with no render. So a sheet whose
  // first armour had just been typed in offered no picker until a reload; one
  // whose armour had been removed still offered it, and choosing it took the
  // points off whichever armour had moved into its place.
  //
  // And a slot with every field blanked is not stored, so the stored list was
  // one shorter than the page from there down. A hit was written onto the page
  // by the stored index: onto the blank slot. The next armour save then stored
  // the page - the hit gone from the armour that took it, and a nameless armour
  // holding the number.
  //
  // RUN, not matched: the sheet's own save path (markDirty to sendEdits), its
  // armour reader and its picker over stand-in slots and a stand-in server that
  // moves its version on a hit, as events.js does.
  section('The Hit to picker follows the armour list');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
    const fn = (head) => {
      const from = sheet.indexOf('\n' + head), to = sheet.indexOf('\n}\n', from);
      return from < 0 || to < 0 ? null : sheet.slice(from, to + 2);
    };
    // From the armour helpers to the function that writes a hit onto the page.
    const from = sheet.indexOf('\nconst intOrNull = '), last = sheet.indexOf('\nfunction paintArmorInput(i) {');
    const picker = from < 0 || last < from ? null : sheet.slice(from, sheet.indexOf('\n}\n', last) + 2);
    const src = [picker, ...['function removeArmor(i) {', 'function reindexArmor() {', 'function collectSections() {',
      'function markDirty(key, delay = AS_DELAY) {', 'function pendingValues(keys) {', 'function applyToData(vals) {',
      'async function saveNow() {', 'async function sendEdits(keys, vals, retried = false) {'].map(fn)];
    check('the sheet has its armour, picker and autosave functions', src.every(Boolean),
      'one of them is not where this looks for it');
    const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));
    const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    const KEYS = ['name', 'ar', 'mdc_current', 'mdc_max', 'weight', 'cost', 'prowl'];
    // `[data-armor="1"][data-key="name"]`, read as the conditions it states.
    const matches = (el, sel) => [...sel.matchAll(/\[data-([a-z-]+)(?:="([^"]*)")?\]/g)].every(([, attr, v]) => {
      const key = attr.replace(/-(\w)/g, (_, c) => c.toUpperCase());
      return el.dataset[key] != null && (v === undefined || String(el.dataset[key]) === v);
    });

    const world = (stored = []) => {
      const server = { updated_at: 'v1', armor: clone(stored) };
      const AS = { dirty: new Set(), base: {}, timer: null, busy: null, state: 'idle', conflict: null };
      const C = { canWrite: true, hitTo: 'body', vehicles: [], data: clone(server) };
      const w = { server, AS, C, slots: [], bar: '' };
      let version = 1;
      const bump = () => { server.updated_at = 'v' + (++version); };
      const slot = (a, i) => {
        const s = { inputs: KEYS.map((key) => ({ dataset: { armor: i, key }, value: a[key] ?? '' })) };
        s.querySelectorAll = (sel) => s.inputs.filter((el) => matches(el, sel));
        s.querySelector = (sel) => s.querySelectorAll(sel)[0] || null;
        s.remove = () => { w.slots.splice(w.slots.indexOf(s), 1); };
        return s;
      };
      // What render() draws: one slot per stored armour, and the picker.
      w.draw = () => { w.slots = (C.data.armor || []).map(slot); w.bar = fns.hitToHtml(); };
      const inputs = () => w.slots.flatMap((s) => s.inputs);
      const doc = {
        querySelectorAll: (sel) => (/data-armor/.test(sel) ? inputs().filter((el) => matches(el, sel)) : []),
        querySelector: (sel) => {
          if (/data-armor/.test(sel)) return inputs().find((el) => matches(el, sel)) || null;
          // The Damage button the picker sits in front of.
          if (/dmg/.test(sel)) return { insertAdjacentHTML: (where, html) => { if (where === 'beforebegin') w.bar = html; } };
          return null;
        },
      };
      const $ = (elId) => {
        if (elId === 'armor-list') return { querySelectorAll: () => [...w.slots] };
        if (elId === 'play-hit-to') return w.bar ? { set outerHTML(html) { w.bar = html; } } : null;
        return null;
      };
      const api = async (path, req) => {
        if (!req) return { character: clone(server) };
        const body = JSON.parse(req.body);
        if (body.expect_updated_at !== server.updated_at) throw { status: 409, detail: { conflict: true } };
        const { expect_updated_at: _, ...fields } = body;
        Object.assign(server, clone(fields)); bump();
        return { updated_at: server.updated_at };
      };
      const fns = new Function('AS', 'C', 'id', 'AS_DELAY', 'AS_SECTIONS', 'document', '$', 'api', 'jsonReq', 'escHtml',
        'poolMax', 'paintPool', 'setAutosave', 'scheduleAutosave', 'holdConflict', 'cloneValue', 'sameValue', 'errorDetails', 'whyUnsent',
        src.join('\n') + '; return { markDirty, saveNow, removeArmor, hitToHtml, paintArmorInput };')(
        AS, C, 3, 1500, ['bio', 'combat', 'saves', 'armor'], doc, $, api,
        (method, body) => ({ method, body: JSON.stringify(body) }), (s) => String(s),
        () => null, () => {}, (state) => { AS.state = state; }, () => {},
        (fields) => { AS.conflict = { fields }; AS.state = 'conflict'; }, clone, same, () => [], () => 'server');
      w.fns = fns;
      w.add = (a) => { w.slots.push(slot({}, w.slots.length)); for (const [k, v] of Object.entries(a)) w.type(w.slots.length - 1, k, v); };
      w.type = (i, key, v) => { w.slots[i].inputs.find((el) => el.dataset.key === key).value = v; fns.markDirty('armor'); };
      w.blank = (i) => { for (const key of KEYS) w.type(i, key, ''); };
      w.options = () => [...w.bar.matchAll(/<option value="([^"]*)"( selected)?>([^<]*)<\/option>/g)]
        .map(([, value, on, label]) => (on ? '>' : '') + value + ' ' + label.trim());
      // Damage on whatever the picker holds: one field of one stored entry by
      // its index, the version moved, and the number written onto the page.
      w.hit = (amt) => {
        const i = Number(String(C.hitTo).split(':')[1]);
        const a = C.data.armor[i];
        if (!a || !server.armor[i]) return null;
        const to = String((parseInt(a.mdc_current, 10) || parseInt(a.mdc_max, 10)) - amt);
        a.mdc_current = to; server.armor[i].mdc_current = to; bump();
        fns.paintArmorInput(i);
        return server.armor[i].name;
      };
      w.onPage = () => w.slots.map((s) => s.inputs[0].value + ':' + s.inputs[2].value).join(' | ');
      w.held = () => server.armor.map((a) => a.name + ':' + a.mdc_current).join(' | ');
      w.draw();
      return w;
    };
    const ALPHA = { name: 'Alpha', mdc_max: '100' }, BRAVO = { name: 'Bravo', mdc_max: '200' }, CHARLIE = { name: 'Charlie', mdc_max: '300' };
    const full = (a) => ({ ...Object.fromEntries(KEYS.map((k) => [k, ''])), ...a });

    if (src.every(Boolean)) {
      let w = world();
      check('a sheet with no armour draws no picker', w.bar === '' && w.C.hitTo === 'body', w.bar);
      w.add(ALPHA); w.add(BRAVO);
      let ok = await w.fns.saveNow();
      check('armour typed in and saved is offered at once, without a redraw',
        ok === true && w.options().join(', ') === '>body Hit to: body, armor:0 Alpha (100/100), armor:1 Bravo (200/200)',
        JSON.stringify({ ok, picker: w.options(), stored: w.held() }));

      w = world([ALPHA, BRAVO, CHARLIE].map(full));
      w.C.hitTo = 'armor:1'; w.draw();
      w.type(1, 'mdc_max', '250');
      await w.fns.saveNow();
      check('an edit to the chosen armour keeps the choice and redraws its numbers',
        w.C.hitTo === 'armor:1' && w.options().includes('>armor:1 Bravo (250/250)'), JSON.stringify(w.options()));

      w.fns.removeArmor(0);
      await w.fns.saveNow();
      check('a removed armour is no longer offered',
        w.options().join(', ') === '>body Hit to: body, armor:0 Bravo (250/250), armor:1 Charlie (300/300)',
        JSON.stringify(w.options()));
      check('and the choice does not pass to the armour that took its place',
        w.C.hitTo === 'body', `chosen Bravo at armor:1, which is now ${w.C.data.armor[1]?.name}; the picker holds ${w.C.hitTo}`);

      w.fns.removeArmor(0); w.fns.removeArmor(0);
      await w.fns.saveNow();
      check('the last armour removed takes the picker with it', w.bar === '' && w.C.hitTo === 'body', w.bar);

      // Three suits of one name: the place still holds that name afterwards.
      w = world([{ name: 'Plate', mdc_max: '50' }, { name: 'Plate', mdc_max: '60' }, { name: 'Plate', mdc_max: '70' }].map(full));
      w.C.hitTo = 'armor:1'; w.draw();
      w.fns.removeArmor(0);
      await w.fns.saveNow();
      check('nor to a namesake, when a shorter list is all that says the places moved',
        w.C.hitTo === 'body', `the picker holds ${w.C.hitTo}: ${JSON.stringify(w.options())}`);

      // The first slot blanked by hand, the second still filled.
      w = world([BRAVO, CHARLIE].map(full));
      w.blank(0);
      await w.fns.saveNow();
      check('a slot blanked by hand is not stored', w.held() === 'Charlie:' && w.slots.length === 2, w.held());
      w.C.hitTo = w.options().find((o) => /Charlie/.test(o))?.split(' ')[0];
      const took = w.hit(10);
      check('a hit on the armour below it is written on that armour\'s slot',
        took === 'Charlie' && w.onPage() === ': | Charlie:290', JSON.stringify({ took, page: w.onPage() }));
      w.type(1, 'weight', '20');
      ok = await w.fns.saveNow();
      check('and the next armour save keeps the hit where it landed',
        ok === true && w.held() === 'Charlie:290', JSON.stringify({ ok, stored: w.held(), state: w.AS.state }));
    }
  }

  // ---------- A row behind an Undo stays off the screen until the toast is done ----------
  // WRITTEN FROM A LIVE BUG (reproduced on a local server, 2026-10-11). The
  // DELETE waits six seconds behind the Undo (js/undo-toast.js), so for those
  // six seconds the server still holds the row - and every re-read of the
  // character handed it straight back. Two ways in, neither unusual: add
  // another item or vessel inside the window, or remove a second row, whose
  // toast commits the first and whose commit re-reads. The row was drawn again
  // under a toast saying it was removed, and Undo then drew it twice. The
  // server only ever held one.
  //
  // RUN, not matched: the sheet's two removers and two re-reads, and the real
  // undo-toast.js, over a stand-in server, a stand-in page and timers this
  // section fires by hand.
  section('A row behind an Undo stays off the screen');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
    const toastSrc = readFileSync(join(appDir, 'js', 'undo-toast.js'), 'utf8');
    // The page has escHtml from shared/js/ui.js as a global; node is handed it.
    const { escHtml } = new Function(readFileSync(join(repoRoot, 'shared', 'js', 'ui.js'), 'utf8')
      + '\nreturn { escHtml };')();
    const fn = (head) => {
      const from = sheet.indexOf('\n' + head), to = sheet.indexOf('\n}\n', from);
      return from < 0 || to < 0 ? null : sheet.slice(from, to + 2);
    };
    const src = ['function removeItem(rowId) {', 'function removeVessel(vid) {',
      'async function refreshInventory() {', 'async function refreshVessels() {'].map(fn);
    check('the sheet has its two removers and its two re-reads', src.every(Boolean),
      'one of them is not where this looks for it');
    // The list of rows waiting behind an Undo, and the filter every re-read
    // goes through. Absent, the rest still runs - and says what the bug did.
    // And the vessel edits a re-read waits behind: none are on their way here.
    const waiting = (fn('const removing = ') || '') + (/\nlet vesselSends = [^\n]*\n/.exec(sheet)?.[0] || '');
    const clone = (v) => JSON.parse(JSON.stringify(v));
    const settle = () => new Promise((r) => setImmediate(r));

    const world = (items, vehicles) => {
      const server = { items: clone(items), vehicles: clone(vehicles) };
      const C = { items: clone(items), vehicles: clone(vehicles) };
      const w = { server, C, page: { 'inv-rows': { innerHTML: '' }, 'vessel-list': { innerHTML: '' } }, refuse: false, deletes: [] };
      const api = async (path, req) => {
        if (!req) return clone(server);
        const [, kind, rowId] = /\/(items|vehicles)\/(\d+)$/.exec(path);
        if (w.refuse) throw new Error('refused');
        w.deletes.push(kind + ' ' + rowId);
        server[kind] = server[kind].filter((x) => x.id !== +rowId);
        return { ok: true };
      };
      // undo-toast.js, with a page it can draw on and timers held here.
      const timers = new Map(); let nextTimer = 0; const on = {};
      const box = { hidden: true, innerHTML: '', setAttribute() {} };
      const doc = {
        createElement: () => box, body: { contains: () => false, appendChild() {} },
        addEventListener: (type, h) => { on[type] = h; },
      };
      const g = { addEventListener: (type, h) => { on[type] = h; } };
      new Function('globalThis', 'document', 'setTimeout', 'clearTimeout', 'escHtml', toastSrc)(
        g, doc, (h) => { timers.set(++nextTimer, h); return nextTimer; }, (t) => { timers.delete(t); }, escHtml);
      w.toast = () => (box.hidden ? null : box.innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
      w.undo = () => on.click({ target: { closest: (sel) => (sel === '[data-undo-now]' && !box.hidden ? {} : null) } });
      // The six seconds running out.
      w.expire = async () => { for (const [t, h] of [...timers]) { timers.delete(t); h(); } await settle(); };
      const names = (rows) => rows.map((x) => x.name).join(',');
      w.fns = new Function('C', 'id', 'api', '$', 'undoable', 'inventoryRowsHtml', 'vesselsHtml', 'repaintPlayWeapons',
        waiting + src.join('\n') + '; return { removeItem, removeVessel, refreshInventory, refreshVessels };')(
        C, 3, api, (elId) => w.page[elId] || null, g.undoable, () => names(C.items), () => names(C.vehicles), () => {});
      w.fns.refreshInventory(); w.fns.refreshVessels();
      return w;
    };
    const rows = (...ns) => ns.map((name, i) => ({ id: i + 1, name, item_name: name, vehicle_name: name }));

    if (src.every(Boolean)) {
      for (const [what, key, el, remove, reread] of [
        ['an item', 'items', 'inv-rows', 'removeItem', 'refreshInventory'],
        ['a vessel', 'vehicles', 'vessel-list', 'removeVessel', 'refreshVessels'],
      ]) {
        const seen = (w) => w.page[el].innerHTML + ' / ' + w.C[key].map((x) => x.name).join(',');
        const held = (w) => w.server[key].map((x) => x.name).join(',');

        let w = world(rows('Alpha', 'Bravo', 'Charlie'), rows('Alpha', 'Bravo', 'Charlie'));
        await settle();
        w.fns[remove](2);
        check(`${what} removed is off the screen at once, and not yet deleted`,
          seen(w) === 'Alpha,Charlie / Alpha,Charlie' && held(w) === 'Alpha,Bravo,Charlie' && w.toast() === 'Removed Bravo. Undo',
          JSON.stringify({ seen: seen(w), held: held(w), toast: w.toast() }));
        await w.fns[reread]();
        check('a re-read inside the Undo window leaves it off',
          seen(w) === 'Alpha,Charlie / Alpha,Charlie', `the toast says "${w.toast()}" and the page shows ${seen(w)}`);
        w.undo();
        check('Undo puts it back once, where it was',
          seen(w) === 'Alpha,Bravo,Charlie / Alpha,Bravo,Charlie' && w.toast() === null, seen(w));
        await w.fns[reread]();
        await w.expire();
        check('and it stays: the next re-read draws it, and nothing was deleted',
          seen(w) === 'Alpha,Bravo,Charlie / Alpha,Bravo,Charlie' && held(w) === 'Alpha,Bravo,Charlie' && !w.deletes.length,
          JSON.stringify({ seen: seen(w), held: held(w), deletes: w.deletes }));

        // Two removals in a row. The second toast commits the first, and that
        // commit re-reads the character while the second is still only hidden.
        w = world(rows('Alpha', 'Bravo', 'Charlie'), rows('Alpha', 'Bravo', 'Charlie'));
        await settle();
        w.fns[remove](1); w.fns[remove](2);
        await settle();
        check(`a second ${what.split(' ')[1]} removed straight after stays off while the first is deleted`,
          seen(w) === 'Charlie / Charlie' && held(w) === 'Bravo,Charlie' && w.toast() === 'Removed Bravo. Undo',
          JSON.stringify({ seen: seen(w), held: held(w), toast: w.toast() }));
        w.undo();
        check('and Undo brings the second back once',
          seen(w) === 'Bravo,Charlie / Bravo,Charlie', seen(w));

        w = world(rows('Alpha', 'Bravo'), rows('Alpha', 'Bravo'));
        await settle();
        w.fns[remove](1);
        await w.fns[reread]();
        await w.expire();
        check('left alone, it is deleted when the toast runs out',
          seen(w) === 'Bravo / Bravo' && held(w) === 'Bravo' && w.deletes.length === 1,
          JSON.stringify({ seen: seen(w), held: held(w), deletes: w.deletes }));

        w = world(rows('Alpha', 'Bravo'), rows('Alpha', 'Bravo'));
        await settle();
        w.fns[remove](1);
        w.refuse = true;
        await w.expire();
        await w.fns[reread]();
        check('a refused delete puts it back, and it is still there after a re-read',
          seen(w) === 'Alpha,Bravo / Alpha,Bravo' && /Could not remove Alpha/.test(w.toast() || ''),
          JSON.stringify({ seen: seen(w), toast: w.toast() }));
      }
    }
    // load() is the third re-read, and too wide to run here: read instead that
    // nothing stores the server's rows without passing them through the filter.
    const stores = [...sheet.matchAll(/C\.(items|vehicles) = ([^;]*res\.[^;]*);/g)];
    const raw = stores.filter(([, kind, from]) => !from.startsWith(`stillHere('${kind}', res.${kind})`));
    check('every re-read of the character leaves out a row that is behind an Undo',
      stores.length === 4 && !raw.length,
      `${stores.length} stores of the server's rows (load, refreshInventory, refreshVessels: 4 expected); unfiltered: ${raw.map((m) => m[0]).join(' ') || 'none'}`);
  }

  // ---------- The weapon cards are drawn from the inventory, and follow it ----------
  // WRITTEN FROM A LIVE BUG (reproduced on a local server, 2026-10-11). Both
  // modes are in the page at once and switching is a class flip, so the weapon
  // cards sit behind the Gear tab the whole time it is being edited - and only
  // Draw repainted them. A weapon added, ticked equipped, given a quantity or
  // removed on the sheet lens left the cards as the last full render drew
  // them: press Play and an equipped revolver had no card, and a removed one
  // still offered Strike.
  //
  // RUN, not matched: every inventory handler on the sheet and the real card
  // markup, over a stand-in server and a stand-in page.
  section('The weapon cards follow the inventory');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
    const fn = (head) => {
      const from = sheet.indexOf('\n' + head), to = sheet.indexOf('\n}\n', from);
      return from < 0 || to < 0 ? null : sheet.slice(from, to + 2);
    };
    const src = ['function isWeapon(it) {', 'function weaponCardsHtml(w) {',
      'function repaintPlayWeapons() {', 'async function drawWeapon(rowId) {',
      'async function refreshInventory() {', 'async function patchItem(rowId, fields) {',
      'function removeItem(rowId) {', 'async function giveToStash(rowId) {', 'async function addItem() {'].map(fn);
    check('the card markup and the inventory handlers can be located', src.every(Boolean),
      'one of them is not where this looks for it');
    const waiting = fn('const removing = ') || '';
    const clone = (v) => JSON.parse(JSON.stringify(v));
    const row = (id, name, equipped, weapon = true) => ({
      id, item_slug: name.toLowerCase(), item_name: name, qty: 1, equipped,
      item_category: weapon ? 'weapon' : 'gear', item_damage: weapon ? '1D8' : null,
    });

    const world = () => {
      const server = { items: [row(1, 'Sword', 1), row(2, 'Dagger', 0), row(3, 'Rope', 0, false)], nextId: 100 };
      const C = { items: clone(server.items), canWrite: true, playStrike: 0, data: { campaign_id: 4 }, catalog: [{ slug: 'bow', name: 'Bow' }] };
      const field = (value) => ({ value, checked: false });
      const page = {
        'inv-rows': { innerHTML: '' }, 'play-weapons': { innerHTML: '' },
        'add-slug': field(''), 'add-name': field(''), 'add-qty': field('1'), 'add-notes': field(''), 'add-log': field(''),
      };
      const w = { server, C, page, alerts: [] };
      const api = async (path, req) => {
        if (!req) return clone({ items: server.items });
        const body = req.body ? JSON.parse(req.body) : {};
        const [, rowId, stash] = /\/items(?:\/(\d+))?(\/stash)?$/.exec(path);
        const at = server.items.find((x) => x.id === +rowId);
        if (!rowId) server.items.push({ ...row(++server.nextId, 'Bow', 0), qty: body.qty });
        else if (stash || req.method === 'DELETE') server.items = server.items.filter((x) => x !== at);
        else {
          if ('equipped' in body) at.equipped = body.equipped ? 1 : 0;
          if ('qty' in body) at.qty = +body.qty;
        }
        return { ok: true };
      };
      // The Undo toast, cut down to its three callbacks.
      const undoable = (op) => { w.op = op; op.hide(); };
      w.fns = new Function('C', 'id', 'api', '$', 'undoable', 'inventoryRowsHtml', 'jsonReq', 'escJs', 'escHtml',
        'leadingDice', 'payloadCapacity', 'currentAmmo', 'codexLink', 'strikeChipsHtml', 'playSecOpen',
        'fieldErr', 'flash', 'prompt', 'load', 'dropDrafts',
        waiting + src.join('\n')
          + '; return { repaintPlayWeapons, drawWeapon, refreshInventory, patchItem, removeItem, giveToStash, addItem };')(
        C, 3, api, (elId) => page[elId] || null, undoable, () => C.items.map((x) => x.item_name).join(','),
        (method, body) => ({ method, body: JSON.stringify(body) }), String, String,
        (dice) => dice, () => null, () => null, () => '', () => '', () => true,
        // `w.alerts` is what the sheet said was an error, beside a field or in #msg.
        (field, msg) => { if (msg) w.alerts.push(msg); },
        (msg, isError) => { if (isError) w.alerts.push(msg); }, () => null, async () => {}, () => {});
      // What render() leaves behind: the cards as the rows stood then.
      w.fns.repaintPlayWeapons();
      // "drawn | carried", the way the play strip shows them.
      w.cards = () => {
        const html = page['play-weapons'].innerHTML;
        const drawn = [...html.matchAll(/<div class="pw-head"><b>([^<]*)<\/b>(?: <span class="muted small">(×\d+)<\/span>)?/g)]
          .map((m) => m[1] + (m[2] || ''));
        const carried = [...html.matchAll(/<span class="pw-carry">([^<]*)</g)].map((m) => m[1].trim());
        return `${drawn.join(',') || '-'} | ${carried.join(',') || '-'}`;
      };
      w.held = () => server.items.map((x) => `${x.item_name}${x.qty > 1 ? '×' + x.qty : ''}${x.equipped ? '*' : ''}`).join(',');
      return w;
    };

    if (src.every(Boolean)) {
      const w = world();
      const both = () => JSON.stringify({ cards: w.cards(), server: w.held(), alerts: w.alerts });
      check('the cards start as the rows stand: the equipped weapon drawn, the other carried, the rope neither',
        w.cards() === 'Sword | Dagger', both());

      await w.fns.patchItem(2, { equipped: true });
      check('a weapon ticked equipped on the Gear tab gets its card',
        w.cards() === 'Sword,Dagger | -' && w.held() === 'Sword*,Dagger*,Rope', both());
      await w.fns.patchItem(1, { equipped: false });
      check('and one unticked goes back to carried',
        w.cards() === 'Dagger | Sword' && w.held() === 'Sword,Dagger*,Rope', both());
      await w.fns.patchItem(2, { qty: '3' });
      check('a quantity typed there shows on the card',
        w.cards() === 'Dagger×3 | Sword' && w.held() === 'Sword,Dagger×3*,Rope', both());

      w.page['add-slug'].value = 'bow';
      await w.fns.addItem();
      check('a weapon added from the catalog is offered to draw',
        w.cards() === 'Dagger×3 | Sword,Bow' && w.held() === 'Sword,Dagger×3*,Rope,Bow', both());
      await w.fns.drawWeapon(101);
      check('and Draw still gives it a card', w.cards() === 'Dagger×3,Bow | Sword', both());

      w.fns.removeItem(2);
      check('a weapon removed loses its card at once, while its Undo is still up',
        w.cards() === 'Bow | Sword' && w.held() === 'Sword,Dagger×3*,Rope,Bow*', both());
      w.op.restore();
      check('Undo brings the card back', w.cards() === 'Dagger×3,Bow | Sword', both());
      w.fns.removeItem(2);
      await w.op.commit(false);
      check('and left alone it is deleted, card and all',
        w.cards() === 'Bow | Sword' && w.held() === 'Sword,Rope,Bow*', both());

      await w.fns.giveToStash(1);
      check('a weapon given to the party stash is no longer on offer',
        w.cards() === 'Bow | -' && w.held() === 'Rope,Bow*', both());

      // No holder at all (a sheet drawn before the strip exists): the
      // inventory must still repaint, and nothing may throw into the alert.
      w.page['play-weapons'] = null;
      await w.fns.patchItem(101, { qty: '2' });
      check('with no card holder on the page the inventory still repaints, quietly',
        w.page['inv-rows'].innerHTML === 'Rope,Bow' && w.held() === 'Rope,Bow×2*' && !w.alerts.length,
        JSON.stringify({ rows: w.page['inv-rows'].innerHTML, server: w.held(), alerts: w.alerts }));
    }
  }

  // ---------- An item that was not added leaves no note saying it was ----------
  // Add with "log it" ticked writes the journal entry FIRST, because the item
  // row carries the entry's id. The item POST was then free to fail - a
  // quantity the server refuses, a catalog row gone - and the entry stayed:
  // "Acquired Bow" on the Notes tab, for a bow nobody holds.
  //
  // A refusal takes the entry back. A SILENCE does not, for the reason the pool
  // presses give: a write that got no answer may have landed, and deleting the
  // note of an item that did arrive is the same mistake the other way round.
  //
  // RUN, not matched: the sheet's own addItem over a stand-in server.
  section('An item that was not added leaves no note saying it was');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
    const from = sheet.indexOf('\nasync function addItem() {'), to = sheet.indexOf('\n}\n', from);
    const src = from < 0 || to < 0 ? null : sheet.slice(from, to + 2);
    check('addItem can be located', !!src, 'it is not where this looks for it');

    const world = () => {
      const server = { items: [], journal: [], nextId: 40 };
      const field = (value, checked = false) => ({ value, checked });
      const page = { 'add-slug': field('bow'), 'add-name': field(''), 'add-qty': field('2'),
        'add-notes': field(''), 'add-log': field('', true) };
      const w = { server, page, alerts: [], calls: [], fail: {}, reloads: 0 };
      const api = async (path, req) => {
        const method = req?.method || 'GET';
        w.calls.push(`${method} ${path}`);
        const body = req?.body ? JSON.parse(req.body) : {};
        const entry = /^journal\/(\d+)$/.exec(path);
        if (path === 'journal') {
          if (w.fail.log) throw w.fail.log;
          const made = { id: ++server.nextId, title: body.title };
          server.journal.push(made);
          return { entry: made };
        }
        if (entry && method === 'DELETE') {
          if (w.fail.unlog) throw w.fail.unlog;
          server.journal = server.journal.filter((e) => e.id !== +entry[1]);
          return { ok: true };
        }
        if (/\/items$/.test(path) && method === 'POST') {
          // The request arrives and the answer is lost on the way back.
          if (w.fail.answer) { server.items.push(body); throw w.fail.answer; }
          if (w.fail.item) throw w.fail.item;
          server.items.push(body);
          return { ok: true };
        }
        throw new Error('the stand-in server has no ' + method + ' ' + path);
      };
      // `w.alerts` is what the sheet said was an error, beside a field or in #msg.
      w.fns = new Function('C', 'id', 'api', '$', 'jsonReq', 'flash', 'load', 'dropDrafts', 'refreshInventory',
        'fieldErr', src + '; return { addItem };')(
        { catalog: [{ slug: 'bow', name: 'Bow' }] }, 3, api, (elId) => page[elId] || null,
        (method, body) => ({ method, body: JSON.stringify(body) }),
        (msg, isError) => { w.alerts.push(isError ? msg : '(notice) ' + msg); },
        async () => { w.reloads++; if (w.fail.reload) throw w.fail.reload; }, () => {}, async () => {},
        (field, msg) => { if (msg) w.alerts.push(msg); });
      w.all = () => JSON.stringify({ items: server.items.length, journal: server.journal.map((e) => e.title),
        alerts: w.alerts, calls: w.calls });
      return w;
    };
    const refused = () => Object.assign(new Error('qty is too large'), { status: 400 });
    const silence = () => new Error('Failed to fetch');

    if (src) {
      let w = world();
      await w.fns.addItem();
      check('an item added with "log it" has its entry, and points at it',
        w.server.items.length === 1 && w.server.journal.length === 1
          && w.server.items[0].journal_entry_id === w.server.journal[0].id && !w.alerts.length, w.all());

      w = world(); w.fail.item = refused();
      await w.fns.addItem();
      check('an item the server refused leaves no journal entry behind',
        w.server.items.length === 0 && w.server.journal.length === 0, w.all());
      check('and the refusal is still reported, as it was',
        w.alerts.length === 1 && w.alerts[0].includes('qty is too large'), w.all());

      w = world(); w.fail.item = refused(); w.fail.unlog = silence();
      await w.fns.addItem();
      check('an entry that could not be taken back is named, so it can be deleted by hand',
        w.server.journal.length === 1 && w.alerts.length === 1 && w.alerts[0].includes('Inventory: Bow'), w.all());

      w = world(); w.fail.answer = silence();
      await w.fns.addItem();
      check('an add that got no answer keeps its entry: the item may have arrived',
        w.server.items.length === 1 && w.server.journal.length === 1 && !w.calls.some((c) => c.startsWith('DELETE')), w.all());
      check('and says the entry was written, since nothing else on the page will',
        w.alerts.length === 1 && w.alerts[0].includes('Inventory: Bow'), w.all());

      w = world(); w.fail.log = refused();
      await w.fns.addItem();
      check('an entry that was never written is not taken back, and no item is sent after it',
        w.calls.join(', ') === 'POST journal' && w.alerts.length === 1, w.all());

      w = world(); w.fail.reload = silence();
      await w.fns.addItem();
      check('a reload that fails after the item landed takes nothing back',
        w.server.items.length === 1 && w.server.journal.length === 1 && w.reloads === 1
          && !w.calls.some((c) => c.startsWith('DELETE')), w.all());
    }
  }

  // ---------- A value is escaped for the place it is written into ----------
  // Four slips of one rule (shared/js/ui.js): escHtml for markup and for an
  // attribute, escJs for a string inside an inline handler. Each of these had
  // the other one, or neither.
  //
  //   * the enchantment's remove button put escHtml(slug) inside a handler's
  //     string, where an apostrophe ends the string and the button is dead;
  //   * the roll button put escJs(name) in its aria-label, so a screen reader
  //     read a backslash in front of every apostrophe;
  //   * two panel headings opened as <h2> and closed as </h3>;
  //   * and the language-family rules, which arrive by a module tag, were read
  //     as a bare global by render(), so a sheet drawn before that tag ran (or
  //     without it, on a failed request) was a ReferenceError and a page stuck
  //     on "Loading sheet".
  //
  // RUN where it can be: the markup functions themselves, with the handler and
  // the label read back the way a browser reads an attribute.
  section('A value is escaped for the place it is written into');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
    const ui = readFileSync(join(repoRoot, 'shared', 'js', 'ui.js'), 'utf8');
    const whole = (src, sig) => { const b = functionBody(src, sig); return b === null ? null : b + '\n}'; };
    const parts = [whole(ui, 'function escHtml('), whole(ui, 'function escJs('), whole(sheet, 'function rollBtn('),
      whole(sheet, 'function rollTarget('), whole(sheet, 'function enchantBySlug('),
      whole(sheet, 'function enchantEffect('), whole(sheet, 'function enchantHtml(')];
    check('the markup functions these checks run can be located', parts.every((x) => x !== null),
      'a signature moved - nothing below would run');
    // An attribute's value as the browser hands it on: character references decoded.
    const decode = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, n) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }[n]));
    const attr = (html, name) => { const m = new RegExp(`${name}="([^"]*)"`).exec(html); return m ? decode(m[1]) : null; };

    if (parts.every((x) => x !== null)) {
      const C = { canWrite: true, enchantCatalog: [] };
      const fns = new Function('C', parts.join('\n') + '\nreturn { rollBtn, enchantHtml };')(C);
      for (const slug of ['flaming', "smith's-mark", 'a\\b', 'x"y', '<b>&amp;', "');alert(1);('"]) {
        C.enchantCatalog = [{ slug, name: 'Test', applies_to: 'weapon' }];
        const handler = attr(fns.enchantHtml({ id: 7, enchantments: [slug] }), 'onclick');
        let got = null, why = '';
        try { new Function('removeEnchantment', 'alert', handler)((row, sl) => { got = [row, sl]; }, () => { got = 'ran script'; }); }
        catch (e) { why = e.message; }
        check('the remove button hands its handler the enchantment it was drawn for: ' + slug,
          Array.isArray(got) && got[0] === 7 && got[1] === slug, `${handler} -> ${JSON.stringify(got)} ${why}`);
      }

      for (const name of ['Climbing', "Driver's Ed", 'Lore: "Demons" & Monsters', 'a\\b']) {
        const html = fns.rollBtn({ name, pct: 50 });
        check('the roll button is labelled with the name as written: ' + name,
          attr(html, 'aria-label') === 'Roll ' + name, attr(html, 'aria-label'));
        let rolled = null;
        try { new Function('rollSkill', attr(html, 'onclick'))((n) => { rolled = n; }); } catch { /* reported below */ }
        check('and still rolls that skill', rolled === name, `${attr(html, 'onclick')} -> ${rolled}`);
      }
    }

    // Headings, in file order, with the comment lines taken out: each one opened
    // is closed at its own level before the next opens.
    const code = sheet.split('\n').map((line, i) => [line, i + 1]).filter(([line]) => !/^\s*\/\//.test(line));
    const mismatched = [];
    let open = null;
    for (const [line, at] of code) {
      for (const [, close, level] of line.matchAll(/<(\/?)h([1-6])\b/g)) {
        if (!close) { if (open) mismatched.push(`h${open.level} at ${open.at} never closed`); open = { level, at }; }
        else if (!open) mismatched.push(`</h${level}> at ${at} closes nothing`);
        else { if (open.level !== level) mismatched.push(`<h${open.level}> at ${open.at} closed as </h${level}> at ${at}`); open = null; }
      }
    }
    check('the sheet draws headings at all, or the next check reads nothing',
      code.some(([line]) => /<h[1-6]\b/.test(line)), 'no heading tag found in sheet.js');
    check('every heading the sheet opens is closed at the same level', mismatched.length === 0 && open === null,
      mismatched.join('; '));

    // The language rules: read through globalThis, and survivable when absent.
    const bare = code.filter(([line]) => /(?<![.\w])langSkills\b/.test(line)).map(([, at]) => at);
    check('no line of the sheet reads the language rules as a bare global', bare.length === 0,
      'sheet.js lines ' + bare.join(', '));
    check('and the sheet does read them, or that check passes on nothing',
      code.some(([line]) => /globalThis\.langSkills\b/.test(line)), 'no globalThis.langSkills in sheet.js');
    const from = sheet.indexOf('\n  const clusterLanguages = '), to = sheet.indexOf('\n  };\n', from);
    const cluster = from < 0 || to < 0 ? null : sheet.slice(from, to + 6);
    check('the language clustering can be located', !!cluster, 'render() no longer declares clusterLanguages where this looks');
    if (cluster) {
      const run = () => new Function(cluster + '\nreturn clusterLanguages;')()(
        ['Climbing', 'Literacy: Elven', 'Swimming', 'Language: Orc'].map((name) => ({ name }))).map((s) => s.name).join(', ');
      const { isFamilyName } = await import('../../js/language-skills.js');
      const had = globalThis.langSkills;
      let without = null, withRules = null, why = '';
      try {
        delete globalThis.langSkills;
        try { without = run(); } catch (e) { why = e.message; }
        globalThis.langSkills = { isFamilyName };
        try { withRules = run(); } catch (e) { why = e.message; }
      } finally { globalThis.langSkills = had; }
      check('a sheet drawn before the language rules arrive lists its skills as stored',
        without === 'Climbing, Literacy: Elven, Swimming, Language: Orc', without ?? why);
      check('and with them, gathers the languages where the first one stood',
        withRules === 'Climbing, Language: Orc, Literacy: Elven, Swimming', withRules ?? why);
    }
  }

  // ---------- The sheet reads item_* fields the endpoint actually sends ----------
  // WRITTEN FROM A LIVE BUG. sheet.js tested `it.item_id` in two places - the
  // catalog/custom tag on every inventory row, and isWeapon(), which decides
  // whether a held item becomes a play-mode weapon card. Migration 046 dropped
  // `character_items.item_id` (RETRO-AUDIT R21) and the GET selects
  // `character_items.*` plus a set of `item_*` ALIASES, none of them `item_id`.
  // So the test was `undefined &&` for every row from that day on: every item
  // read as "custom", and no held weapon ever produced a card.
  //
  // Nothing failed and nothing looked wrong, which is the shape a rename leaves
  // behind. This derives the alias list from the endpoint rather than pinning a
  // list here, so it keeps working when the projection changes - the failure it
  // exists to catch is precisely somebody changing one side only.
  section('The sheet reads only item fields its endpoint sends');
  {
    const idJs = readFileSync(
      join(appDir, '..', '..', 'functions', 'api', 'character-creator', 'characters', '[id].js'), 'utf8');
    const aliased = new Set([...idJs.matchAll(/AS\s+(item_[a-z_]+)/gi)].map((m) => m[1]));
    // `character_items.*` is in the same SELECT, so the stored columns travel
    // under their own names too. None of those is `item_`-prefixed, so nothing
    // here collides with them.
    //
    // COMMENTS ARE STRIPPED FIRST, and that is not fussiness: the fix for the
    // bug this check exists for carries a comment SAYING `it.item_id`, and
    // scanning raw text failed on the prose explaining the fix. A check that
    // cannot tell code from the note about the code is worse than none.
    const code = readFileSync(appPath('sheet.js'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/^\s*\/\/.*$/gm, ' ');
    const read = new Set([...code.matchAll(/\bit(?:em)?\.(item_[a-z_]+)/g)].map((m) => m[1]));
    const phantom = [...read].filter((f) => !aliased.has(f));
    check('every item_* field the sheet reads is one the endpoint aliases',
      phantom.length === 0,
      `sheet.js reads ${phantom.join(', ')} - the GET sends ${[...aliased].join(', ')}`);
    check('and the endpoint sends the stat block, not just a name',
      ['item_damage', 'item_range', 'item_mdc', 'item_description'].every((f) => aliased.has(f)),
      [...aliased].join(', '));
  }
}
