// Writes to a pool, from the sheet and from the G.M. dashboard: one at a time,
// guarded on the number each was made from, and what is said when one is refused.
//
// Lifted out of rendered-ui.mjs whole on 2026-12-31.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { appDir, check, section, wantSection, appPath } from '../harness.mjs';

const SECTIONS = [
  'Pool presses go out one at a time',
  'A power spend is guarded on the number it was made from',
  'Damage, Rest and a second form press are guarded too',
  'The G.M. dashboard guards its pool writes',
  'A notice is said after the redraw that would wipe it',
  'An overflow that was refused is still on offer',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  // ---------- Pool presses go out one at a time ----------
  // A +/- press is guarded: it says what the pool held and what it should hold,
  // and the server refuses it when the first number is wrong. Each press is
  // drawn at once and was SENT at once too, so two quick presses were two
  // requests in flight, the second built on a number the server did not hold
  // until the first arrived. Nothing orders two requests on a phone's
  // connection. The second arriving first was refused as "changed elsewhere",
  // retried from the old number and collided with the first: one press was
  // lost, an alert said Failed, and the screen and the server disagreed.
  //
  // The drawing is still immediate. Only the sending waits its turn.
  //
  // RUN, not matched: the sheet's own adjustPool and applyChanges and the real
  // derive.js, over a stand-in server that holds every request until this
  // section answers it, in whatever order it likes, by the events route's rule.
  section('Pool presses go out one at a time');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
    const fn = (head) => {
      const from = sheet.indexOf('\n' + head), to = sheet.indexOf('\n}\n', from);
      return from < 0 || to < 0 ? null : sheet.slice(from, to + 2);
    };
    const press = fn('async function adjustPool('), apply = fn('function applyChanges(changes, side) {');
    // New with the fix, so optional: against the old file the checks below
    // must FAIL, not stop at "cannot be located".
    const turn = (/\nlet poolSends = [^\n]*\n/.exec(sheet) || [''])[0] + ['async function sendPoolPress(',
      'function sendInTurn(', 'function guardable(', 'async function sendPoolChange('].map((h) => fn(h) || '').join('');
    check('adjustPool and applyChanges can be located', !!press && !!apply, 'one of them is not where this looks for it');
    const win = {};
    new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(win, win);
    const settle = async () => { for (let i = 0; i < 25; i++) await null; };

    const world = (hp = 10) => {
      const server = { hp_current: hp };
      const C = { data: { hp_current: hp }, secondForm: null };
      const w = { server, C, wire: [], sent: 0, alerts: [], flashes: [], queued: [], fail: null };
      const api = (path, req) => new Promise((resolve, reject) => {
        w.sent++;
        w.wire.push({ body: JSON.parse(req.body), resolve, reject });
      });
      // functions/api/character-creator/characters/[id]/events.js: a guarded
      // field whose `from` is not what is stored is a 409 carrying what is.
      w.answer = (req) => {
        if (w.fail) return req.reject(w.fail);
        const fields = req.body.changes.character || {};
        const stale = Object.entries(fields).filter(([f, v]) => req.body.guard && server[f] !== v.from);
        if (stale.length) {
          return req.reject(Object.assign(new Error('changed elsewhere'), { status: 409,
            detail: { fields: Object.fromEntries(stale.map(([f, v]) => [f, { mine: v.to, theirs: server[f], base: v.from }])) } }));
        }
        for (const [f, v] of Object.entries(fields)) server[f] = v.to;
        return req.resolve({ ok: true });
      };
      // Every request in flight, oldest first, until none is left.
      w.drain = async () => {
        for (let n = 0; n < 20 && (await settle(), w.wire.length); n++) w.answer(w.wire.shift());
        await settle();
      };
      w.fns = new Function('C', 'id', 'derive', 'api', 'jsonReq', 'poolData', 'paintPool', 'syncPowerBtns',
        'flash', 'queueChange', 'renderQueueState', 'formExtra',
        turn + apply + press + '; return { adjustPool };')(
        C, 3, win.derive, api, (method, body) => ({ method, body: JSON.stringify(body) }), () => C.data,
        // An error flash is what an alert box used to say; `w.alerts` keeps the name.
        () => {}, () => {}, (msg, isError) => { (isError ? w.alerts : w.flashes).push(msg); },
        async (kind, note) => { w.queued.push(note); return true; }, () => {}, () => undefined);
      w.all = () => JSON.stringify({ server: server.hp_current, screen: C.data.hp_current, sent: w.sent,
        inFlight: w.wire.length, alerts: w.alerts, flashes: w.flashes, queued: w.queued });
      return w;
    };

    if (press && apply) {
      let w = world();
      w.fns.adjustPool('hp', 1); w.fns.adjustPool('hp', 1);
      await settle();
      check('two quick presses are both on the screen at once', w.C.data.hp_current === 12, w.all());
      check('and the second is not sent until the first has its answer', w.sent === 1 && w.wire.length === 1, w.all());
      // Whatever is in flight, the newest reaches the server first.
      if (w.wire.length > 1) w.answer(w.wire.pop());
      await w.drain();
      check('two presses of +1 leave the server and the screen two higher',
        w.server.hp_current === 12 && w.C.data.hp_current === 12, w.all());
      check('with nothing reported as changed elsewhere, and nothing as failed',
        !w.alerts.length && !w.flashes.length && w.sent === 2, w.all());

      // The G.M. really did move it: both presses land on the G.M.'s number.
      w = world();
      w.server.hp_current = 20;
      w.fns.adjustPool('hp', 1); w.fns.adjustPool('hp', 1);
      await w.drain();
      check('two presses on a pool somebody else moved both land on their number',
        w.server.hp_current === 22 && w.C.data.hp_current === 22 && !w.alerts.length && w.flashes.length >= 1, w.all());

      w = world(); w.fail = new Error('Failed to fetch');
      w.fns.adjustPool('hp', -1); w.fns.adjustPool('hp', -1);
      await w.drain();
      check('presses the network ate wait in the queue in the order they were made, and stay on screen',
        w.queued.join(', ') === 'HP -1, HP -1' && w.C.data.hp_current === 8 && !w.alerts.length, w.all());

      w = world(); w.fail = Object.assign(new Error('no such character'), { status: 404 });
      w.fns.adjustPool('hp', 1);
      await w.drain();
      check('a press the server refused comes off the screen and says so',
        w.C.data.hp_current === 10 && w.alerts.length === 1, w.all());
      w.fail = null;
      const done = w.fns.adjustPool('hp', 1);
      await w.drain();
      check('and the press after a refused one is still sent',
        w.server.hp_current === 11 && w.C.data.hp_current === 11 && w.alerts.length === 1, w.all());
      check('a press answers its caller only when its request has been answered',
        await Promise.race([done.then(() => true), settle().then(() => false)]), 'the promise adjustPool returned is still pending');
    }
  }

  // ---------- A power spend is guarded on the number it was made from ----------
  // A spell's ⚡ posted its from/to without `guard`, so the events route wrote
  // `to` blindly: a play-mode sheet showing 30 P.P.E. that the G.M. had set to
  // 20 cast a 1-point spell and stored 29. Its sheet-view branch PATCHed the
  // absolute number with no expect_updated_at, the same loss by another road.
  // Reproduced on a local server 2026-10-19 before the fix: both stored 29.
  //
  // RUN, not matched: the sheet's own usePower and what it calls, over a
  // stand-in for the events route's guard and the PATCH's version check.
  section('A power spend is guarded on the number it was made from');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
    const fn = (head) => {
      const from = sheet.indexOf('\n' + head), to = sheet.indexOf('\n}\n', from);
      return from < 0 || to < 0 ? null : sheet.slice(from, to + 2);
    };
    const use = fn('async function usePower(index) {'), pool = fn('function powerPool(p) {');
    // New with the fix, so optional: against the old file the checks below
    // must FAIL, not stop at "cannot be located".
    const added = (/\nlet poolSends = [^\n]*\n/.exec(sheet) || [''])[0]
      + (fn('async function sendPowerUse(') || '') + (fn('async function spendInSheetView(') || '');
    check('usePower and powerPool can be located', !!use && !!pool, 'one of them is not where this looks for it');

    const world = ({ play, screen = 30, stored = screen, cost = 1, fail = null }) => {
      const server = { ppe_current: stored, updated_at: stored === screen ? 'v1' : 'v2' };
      const C = { playMode: play, data: { ppe_current: screen, updated_at: 'v1',
        powers: [{ type: 'spell', name: 'Bolt', cost }] } };
      const w = { server, C, bodies: [], alerts: [], flashes: [], logged: 0, queued: 0 };
      const api = async (path, req) => {
        await null;
        if (fail) throw fail;
        if (!req) return { character: { ...server } };
        const body = JSON.parse(req.body);
        w.bodies.push(body);
        if (req.method === 'PATCH') {
          // functions/api/character-creator/characters/[id].js: a stale version is refused.
          if (body.expect_updated_at && body.expect_updated_at !== server.updated_at) {
            throw Object.assign(new Error('changed elsewhere'), { status: 409, detail: { conflict: true } });
          }
          server.ppe_current = body.ppe_current;
          server.updated_at = 'v' + (Number(server.updated_at.slice(1)) + 1);
          return { ok: true, updated_at: server.updated_at };
        }
        // .../characters/[id]/events.js: a guarded field whose `from` is not stored.
        const f = body.changes.character.ppe_current;
        if (body.guard && server.ppe_current !== f.from) {
          throw Object.assign(new Error('changed elsewhere'), { status: 409, detail: { conflict: true,
            fields: { ppe_current: { mine: f.to, theirs: server.ppe_current, base: f.from } } } });
        }
        server.ppe_current = f.to;
        server.updated_at = 'v' + (Number(server.updated_at.slice(1)) + 1);
        return { ok: true };
      };
      const jsonReq = (method, body) => ({ method, body: JSON.stringify(body) });
      w.fns = new Function('C', 'id', 'api', 'jsonReq', 'postEvent', 'paintPool', 'syncPowerBtns', 'recordRoll',
        'flash', 'queueChange', 'renderQueueState', 'load',
        added + pool + use + '; return { usePower };')(
        C, 3, api, jsonReq, (kind, note, changes) => api('characters/3/events', jsonReq('POST', { kind, note, changes })),
        // An error flash is what an alert box used to say; `w.alerts` keeps the name.
        () => {}, () => {}, () => { w.logged++; }, (m, isError) => { (isError ? w.alerts : w.flashes).push(m); },
        async () => { w.queued++; return true; }, () => {},
        async () => { C.data = { ...C.data, ...(await api('characters/3')).character }; });
      w.all = () => JSON.stringify({ server: server.ppe_current, screen: C.data.ppe_current, sent: w.bodies,
        alerts: w.alerts, flashes: w.flashes, logged: w.logged, queued: w.queued });
      return w;
    };

    if (use && pool) {
      let w = world({ play: true });
      await w.fns.usePower(0);
      check('in play mode a spend nobody else touched is sent guarded and lands',
        w.server.ppe_current === 29 && w.C.data.ppe_current === 29 && w.bodies.length === 1
          && w.bodies[0].guard === true && w.logged === 1 && !w.alerts.length && !w.flashes.length, w.all());

      w = world({ play: true, stored: 20 });
      await w.fns.usePower(0);
      check('in play mode a spend on a pool set elsewhere comes out of what is stored, not what was shown',
        w.server.ppe_current === 19 && w.C.data.ppe_current === 19, w.all());
      check('and says so, and is logged once', w.flashes.length === 1 && !w.alerts.length && w.logged === 1, w.all());

      w = world({ play: true, stored: 3, cost: 5, screen: 30 });
      await w.fns.usePower(0);
      check('in play mode a spend the stored pool can no longer pay is stopped, and the screen shows what is stored',
        w.server.ppe_current === 3 && w.C.data.ppe_current === 3 && w.alerts.length === 1 && w.logged === 0, w.all());

      w = world({ play: true, fail: new Error('Failed to fetch') });
      await w.fns.usePower(0);
      check('in play mode a spend the network ate still waits in the queue, and stays on screen',
        w.queued === 1 && w.C.data.ppe_current === 29 && !w.alerts.length, w.all());

      w = world({ play: false });
      await w.fns.usePower(0);
      check('in sheet view a spend carries the version it was read at, and lands',
        w.server.ppe_current === 29 && w.bodies.length === 1 && w.bodies[0].expect_updated_at === 'v1'
          && !w.alerts.length, w.all());

      w = world({ play: false, stored: 20 });
      await w.fns.usePower(0);
      check('in sheet view a spend on a pool set elsewhere comes out of what is stored, not what was shown',
        w.server.ppe_current === 19 && w.C.data.ppe_current === 19 && !w.alerts.length, w.all());

      w = world({ play: false, stored: 0 });
      await w.fns.usePower(0);
      check('in sheet view a spend the stored pool can no longer pay is stopped',
        w.server.ppe_current === 0 && w.alerts.length === 1, w.all());
    }
  }

  // ---------- Damage, Rest and a second form press are guarded too ----------
  // Three pool writes still sent no `guard` after the +/- press and the spend
  // had one: Damage, Rest, and a +/- press on a second form's own pool. Each
  // stored "what I showed, less the hit" over whatever the G.M. had set.
  //
  // RUN, not matched: the sheet's own functions and the real derive.js, over a
  // stand-in for the events route that holds the character's row and the second
  // form's apart, as events.js does.
  section('Damage, Rest and a second form press are guarded too');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
    const fn = (head) => {
      const from = sheet.indexOf('\n' + head), to = sheet.indexOf('\n}\n', from);
      return from < 0 || to < 0 ? null : sheet.slice(from, to + 2);
    };
    const line = (head) => (new RegExp(`\\n${head}[^\\n]*\\n`).exec(sheet) || [''])[0];
    const src = ['async function bodyDamage(amt) {', 'async function applyRest() {', 'function restPreview() {',
      'async function adjustPool(', 'async function sendPoolPress(', 'function applyChanges(changes, side) {',
      'async function postEvent('].map(fn);
    // New with the fix, so optional: against the old file the checks below
    // must FAIL, not stop at "cannot be located".
    const added = ['function sendInTurn(', 'function guardable(', 'async function sendPoolChange('].map((h) => fn(h) || '');
    check('Damage, Rest and the pool press can be located', src.every(Boolean), 'one of them is not where this looks for it');
    const win = {};
    new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(win, win);

    // `form` puts a second form on screen, with pools of its own.
    const world = ({ data = {}, form = null, hours = 2, rates = {} } = {}) => {
      const row = { hp_current: 20, hp_max: 30, sdc_current: 10, sdc_max: 40, ppe_current: 5, ppe_max: 50, ...data };
      const server = { character: { ...row }, second_form: form ? { ...form } : {} };
      const C = { data: { ...row }, secondForm: form ? { active: 'second', ...form } : null };
      const w = { server, C, bodies: [], alerts: [], flashes: [], rolls: [], queued: [], fail: null, before: null };
      const api = async (path, req) => {
        await null;
        const body = JSON.parse(req.body);
        w.bodies.push(body);
        w.before?.(w.bodies.length);
        if (w.fail) throw w.fail;
        const stale = (group) => Object.entries(body.changes[group] || {})
          .filter(([f, v]) => server[group][f] !== v.from)
          .map(([f, v]) => [f, { mine: v.to, theirs: server[group][f], base: v.from }]);
        const own = stale('character'), forms = stale('second_form');
        if (body.guard && (own.length || forms.length)) {
          throw Object.assign(new Error('changed elsewhere'), { status: 409, detail: { conflict: true,
            fields: Object.fromEntries(own), form_fields: Object.fromEntries(forms) } });
        }
        for (const group of ['character', 'second_form']) {
          for (const [f, v] of Object.entries(body.changes[group] || {})) server[group][f] = v.to;
        }
        return { ok: true };
      };
      const inputs = { 'rest-hours': { value: hours } };
      for (const [k, v] of Object.entries(rates)) inputs[`rest-rate-${k}`] = { value: v };
      w.fns = new Function('C', 'id', 'derive', 'api', 'jsonReq', 'poolData', 'poolMax', '$', 'paintPool', 'syncPowerBtns',
        'recordRoll', 'flash', 'queueChange', 'renderQueueState',
        line('const POOLS = ') + line('const formExtra = ') + line('let poolSends = ')
          + added.join('') + src.join('') + '; return { bodyDamage, applyRest, adjustPool };')(
        C, 3, win.derive, api, (method, body) => ({ method, body: JSON.stringify(body) }),
        () => win.derive.activePools(C.data, C.secondForm), (d, key) => d[key + '_max'], (elId) => inputs[elId] || null,
        () => {}, () => {}, (kind, name, entry) => { w.rolls.push(`${name}: ${entry.note}`); },
        // An error flash is what an alert box used to say; `w.alerts` keeps the name.
        (m, isError) => { (isError ? w.alerts : w.flashes).push(m); },
        async (kind, note, fields, item, extra) => { w.queued.push({ kind, note, fields, ...extra }); return true; }, () => {});
      w.all = () => JSON.stringify({ server, screen: C.data, form: C.secondForm, sent: w.bodies,
        alerts: w.alerts, flashes: w.flashes, rolls: w.rolls, queued: w.queued });
      return w;
    };
    // Both sides of one pool: `10/10` is a screen that agrees with the server.
    const both = (w, f, group = 'character') => `${(group === 'character' ? w.C.data : w.C.secondForm)[f]}/${w.server[group][f]}`;
    const MORPHUS = { hp_current: 50, hp_max: 60, sdc_current: 30, sdc_max: 80 };

    if (src.every(Boolean)) {
      let w = world(), stood = await w.fns.bodyDamage(4);
      check('Damage nobody else touched is sent once, guarded, and lands',
        w.bodies.length === 1 && w.bodies[0].guard === true && both(w, 'sdc_current') === '6/6'
          && stood === true && !w.alerts.length && !w.flashes.length, w.all());

      w = world(); w.server.character.sdc_current = 3;
      stood = await w.fns.bodyDamage(4);
      check('Damage on a pool set elsewhere is taken from what is stored, and spills from there',
        both(w, 'sdc_current') === '0/0' && both(w, 'hp_current') === '19/19' && stood === true, w.all());
      check('re-made once, guarded, and said so', w.bodies.length === 2 && w.bodies.every((b) => b.guard === true)
        && w.flashes.length === 1 && !w.alerts.length, w.all());

      w = world(); w.before = () => { w.server.character.sdc_current -= 1; };
      stood = await w.fns.bodyDamage(4);
      check('a second conflict on one hit stops: rolled back to what is stored, with the message',
        w.bodies.length === 2 && both(w, 'sdc_current') === '8/8' && both(w, 'hp_current') === '20/20'
          && stood === false && w.alerts.length === 1, w.all());

      w = world({ form: MORPHUS }); w.server.second_form.sdc_current = 2;
      await w.fns.bodyDamage(5);
      check("Damage on a second form is re-made on that form's stored pools, and the first form's are untouched",
        both(w, 'sdc_current', 'second_form') === '0/0' && both(w, 'hp_current', 'second_form') === '47/47'
          && both(w, 'sdc_current') === '10/10' && both(w, 'hp_current') === '20/20'
          && w.bodies.every((b) => b.guard === true), w.all());

      w = world();
      await Promise.all([w.fns.bodyDamage(2), w.fns.bodyDamage(2), w.fns.adjustPool('sdc', 1)]);
      check('two hits and a press made at once go out in turn, and none reads as a conflict',
        both(w, 'sdc_current') === '7/7' && w.bodies.length === 3 && !w.flashes.length && !w.alerts.length, w.all());

      w = world(); w.fail = new Error('Failed to fetch');
      stood = await w.fns.bodyDamage(4);
      check('a hit the network ate still waits in the queue and stays on screen',
        w.queued.length === 1 && w.queued[0].kind === 'damage' && w.C.data.sdc_current === 6 && stood === true, w.all());

      // The route wants a number for `from` and compares it with the NULL a
      // pool nobody has set holds, so a guard there refuses the hit for good.
      w = world({ data: { hp_current: null, sdc_current: null } });
      stood = await w.fns.bodyDamage(4);
      check('a hit on a pool that was never set still lands', both(w, 'hp_current') === '-4/-4' && stood === true, w.all());

      w = world({ rates: { hp: 1, ppe: 5 } });
      await w.fns.applyRest();
      check('a Rest nobody else touched is one guarded event',
        w.bodies.length === 1 && w.bodies[0].guard === true && both(w, 'hp_current') === '22/22'
          && both(w, 'ppe_current') === '15/15' && w.rolls.length === 1, w.all());

      w = world({ rates: { hp: 1, ppe: 5 } }); w.server.character.hp_current = 29;
      await w.fns.applyRest();
      check('a Rest on a pool set elsewhere recovers from what is stored, still never past the maximum',
        both(w, 'hp_current') === '30/30' && both(w, 'ppe_current') === '15/15' && w.bodies.length === 2
          && w.flashes.length === 1 && !w.alerts.length, w.all());
      check('and the log says what it recovered, not what it first expected to',
        w.rolls.join() === 'Rested 2h: H.P. +1, P.P.E. +10' && w.bodies[1]?.note === 'rested 2h: H.P. +1, P.P.E. +10', w.all());

      w = world({ rates: { hp: 1, ppe: 5 } }); w.server.character.hp_current = 25;
      await Promise.all([w.fns.applyRest(), w.fns.adjustPool('ppe', -1)]);
      check('making a Rest again leaves a later press on another pool on the screen',
        both(w, 'hp_current') === '27/27' && both(w, 'ppe_current') === '14/14' && !w.alerts.length, w.all());

      w = world({ rates: { hp: 1 } }); w.server.character.hp_current = 30;
      await w.fns.applyRest();
      check('a Rest with nothing left to recover shows what is stored and writes nothing more',
        both(w, 'hp_current') === '30/30' && w.bodies.length === 1 && !w.alerts.length
          && w.rolls.join() === 'Rest: nothing to recover', w.all());

      w = world({ form: MORPHUS });
      await w.fns.adjustPool('hp', -1);
      check("a press on a second form's pool is guarded",
        w.bodies.length === 1 && w.bodies[0].guard === true && both(w, 'hp_current', 'second_form') === '49/49', w.all());

      w = world({ form: MORPHUS }); w.server.second_form.hp_current = 40;
      await w.fns.adjustPool('hp', -1);
      check('and on a conflict is made again on the number stored for that form, once',
        both(w, 'hp_current', 'second_form') === '39/39' && both(w, 'hp_current') === '20/20'
          && w.bodies.length === 2 && w.flashes.length === 1 && !w.alerts.length, w.all());

      w = world({ form: MORPHUS }); w.server.second_form.hp_current = 40;
      const toggled = w.fns.adjustPool('hp', -1);
      w.C.secondForm.active = 'first';
      await toggled;
      check('even when the toggle has moved since the press',
        both(w, 'hp_current', 'second_form') === '39/39' && both(w, 'hp_current') === '20/20', w.all());
    }
  }

  // ---------- The G.M. dashboard guards its pool writes ----------
  // The dashboard works from a roster up to twenty seconds old, and its four
  // pool writes - a step, a Damage, Damage ticked, Rest ticked - sent no
  // `guard`: a hit the player took in between was overwritten by the G.M.'s.
  //
  // RUN, not matched: the dashboard's own functions and the real derive.js,
  // over the same stand-in for the events route the sheet's checks use.
  section('The G.M. dashboard guards its pool writes');
  {
    const dash = readFileSync(appPath('dashboard.js'), 'utf8').replace(/\r\n/g, '\n');
    const fn = (head) => {
      const from = dash.indexOf('\n' + head), to = dash.indexOf('\n}\n', from);
      return from < 0 || to < 0 ? null : dash.slice(from, to + 2);
    };
    const line = (head) => (new RegExp(`\\n${head}[^\\n]*\\n`).exec(dash) || [''])[0];
    const src = ['async function gmStep(', 'async function gmDamage(', 'async function gmDamageTicked(',
      'async function gmRestTicked('].map(fn);
    const post = (/\nconst postJson = [\s\S]*?\n\}\);\n/.exec(dash) || [''])[0];
    const lines = ['const POOLS = ', 'const pools = ', 'const formLabel = ', 'const xpParty = ', 'const xpTargets = '].map(line);
    // New with the fix, so optional: against the old file the checks below
    // must FAIL, not stop at "cannot be located".
    const added = line('let gmSends = ') + (fn('function gmSend(') || '') + (fn('async function sendPoolWrite(') || '')
      + line('const damageOf = ') + ((/\nconst bulkTail = [\s\S]*?;\n/.exec(dash) || [''])[0]);
    check('the four pool writes can be located', src.every(Boolean) && !!post && lines.every(Boolean),
      'one of them is not where this looks for it');
    const win = {};
    new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(win, win);

    const ROW = { hp_current: 20, hp_max: 30, sdc_current: 10, sdc_max: 40, ppe_current: 5, ppe_max: 50 };
    const MORPHUS = { name: 'Morphus', active: 'second', hp_current: 50, hp_max: 60, sdc_current: 30, sdc_max: 80 };
    // Two characters: 1 is Aria, whom each check moves, and 2 is Brom.
    const world = ({ data = {}, form = null, amt = 4 } = {}) => {
      const roster = () => [{ id: 1, name: 'Aria', ...ROW, ...data, ...(form ? { second_form: { ...form } } : {}) },
        { id: 2, name: 'Brom', ...ROW }];
      const server = Object.fromEntries(roster().map((c) => [c.id, { character: c, second_form: c.second_form || {} }]));
      const D = { roster: roster(), amt, xpSkip: new Set(), campaign: { rest_rates: '{"hp":1,"ppe":5}' } };
      const w = { server, D, bodies: [], msgs: [], painted: [], before: null, fail: null };
      const api = async (path, req) => {
        await null;
        const id = Number(/^characters\/(\d+)\/events$/.exec(path)[1]), held = server[id], body = JSON.parse(req.body);
        w.bodies.push({ id, ...body });
        w.before?.(w.bodies.length, id);
        if (w.fail) throw w.fail;
        const stale = (group) => Object.entries(body.changes[group] || {})
          .filter(([f, v]) => held[group][f] !== v.from)
          .map(([f, v]) => [f, { mine: v.to, theirs: held[group][f], base: v.from }]);
        const own = stale('character'), forms = stale('second_form');
        if (body.guard && (own.length || forms.length)) {
          throw Object.assign(new Error('changed elsewhere'), { status: 409, detail: { conflict: true,
            fields: Object.fromEntries(own), form_fields: Object.fromEntries(forms) } });
        }
        for (const group of ['character', 'second_form']) {
          for (const [f, v] of Object.entries(body.changes[group] || {})) held[group][f] = v.to;
        }
        return { ok: true };
      };
      w.fns = new Function('D', 'derive', 'api', '$', 'confirmDialog', 'gmMsg', 'repaintRow',
        lines.join('') + post + added + src.join('') + '; return { gmStep, gmDamage, gmDamageTicked, gmRestTicked };')(
        D, win.derive, api, () => ({ value: 2 }), async () => true,
        (text, isErr) => { w.msgs.push({ text, isErr: !!isErr }); },
        (c) => { w.painted.push({ ...c, second_form: { ...c.second_form } }); });
      w.all = () => JSON.stringify({ server, roster: D.roster, sent: w.bodies, msgs: w.msgs });
      return w;
    };
    // The roster row, what was last painted for it, and the server: `6/6/6` agrees.
    const held = (w, f, id = 1, form = false) => {
      const of = (c) => (form ? c?.second_form : c)?.[f];
      return [of(w.D.roster.find((c) => c.id === id)), of(w.painted.filter((c) => c.id === id).pop()),
        w.server[id][form ? 'second_form' : 'character'][f]].join('/');
    };
    const guarded = (w, n) => w.bodies.length === n && w.bodies.every((b) => b.guard === true);

    if (src.every(Boolean) && post) {
      const presses = [
        // name, the press, the pool, its value untouched, the value the server
        // moved to, where the press lands from there, and Brom's own request.
        ['a step', (w) => w.fns.gmStep(1, 'hp', -1), 'hp_current', 16, 12, 8, 0],
        ['Damage', (w) => w.fns.gmDamage(1), 'sdc_current', 6, 8, 4, 0],
        ['Damage ticked', (w) => w.fns.gmDamageTicked(), 'sdc_current', 6, 8, 4, 1],
        ['Rest ticked', (w) => w.fns.gmRestTicked(), 'hp_current', 22, 25, 27, 1],
      ];
      for (const [name, press, f, lands, moved, remade, others] of presses) {
        let w = world(); await press(w);
        check(`${name} nobody else touched is sent once, guarded, and lands`,
          guarded(w, 1 + others) && held(w, f) === `${lands}/${lands}/${lands}` && !w.msgs.some((m) => m.isErr), w.all());

        w = world(); w.server[1].character[f] = moved; await press(w);
        check(`${name} on a pool changed elsewhere is made again on what is stored, once, and says so`,
          guarded(w, 2 + others) && held(w, f) === `${remade}/${remade}/${remade}`
            && w.msgs.length === 1 && !w.msgs[0].isErr && w.msgs[0].text.includes(`changed elsewhere to ${moved}`), w.all());

        // Moved again before every request of Aria's.
        w = world(); w.before = (n, id) => { if (id === 1) w.server[1].character[f] -= 1; };
        await press(w);
        const now = world().server[1].character[f] - 2;
        check(`a second conflict on ${name} stops, with the stored number showing and an error`,
          guarded(w, 2 + others) && held(w, f) === `${now}/${now}/${now}`
            && w.msgs.length === 1 && w.msgs[0].isErr && w.msgs[0].text.includes('Aria'), w.all());
        if (others) check(`and ${name} still reaches the next character`, held(w, f, 2) === `${lands}/${lands}/${lands}`, w.all());
      }

      let w = world(); w.server[1].character.sdc_current = 3;
      await w.fns.gmDamage(1);
      check('Damage made again spills into hit points from what is stored',
        held(w, 'sdc_current') === '0/0/0' && held(w, 'hp_current') === '19/19/19', w.all());

      w = world(); w.server[1].character.hp_current = 30; w.server[1].character.ppe_current = 50;
      await w.fns.gmRestTicked();
      check('a Rest with nothing left to recover shows what is stored and is not counted',
        held(w, 'hp_current') === '30/30/30' && w.bodies.filter((b) => b.id === 1).length === 1
          && /1 of 2 recovered/.test(w.msgs[0]?.text), w.all());

      w = world({ form: MORPHUS }); w.server[1].second_form.sdc_current = 2;
      await w.fns.gmDamage(1);
      check("Damage on a second form is made again on that form's stored pools, and the first form's are untouched",
        guarded(w, 2) && held(w, 'sdc_current', 1, true) === '0/0/0' && held(w, 'hp_current', 1, true) === '48/48/48'
          && held(w, 'sdc_current') === '10/10/10' && held(w, 'hp_current') === '20/20/20', w.all());

      // Only a shared pool in conflict: the change names no second_form field,
      // and the Rest must still not fall through to the first form's.
      w = world({ form: { ...MORPHUS, hp_current: 60 } }); w.server[1].second_form.hp_current = 60;
      w.server[1].character.ppe_current = 7;
      await w.fns.gmRestTicked();
      check('a Rest made again for a shared pool stays on the form it was made in',
        held(w, 'ppe_current') === '17/17/17' && held(w, 'hp_current') === '20/20/20', w.all());

      w = world({ amt: 1 });
      await Promise.all([w.fns.gmStep(1, 'hp', 1), w.fns.gmStep(1, 'hp', 1), w.fns.gmStep(1, 'hp', 1)]);
      check('three quick presses all land, and none reads as a conflict',
        guarded(w, 3) && held(w, 'hp_current') === '23/23/23' && !w.msgs.length, w.all());

      // refreshRoster() replaces every row while a request is out.
      w = world(); w.before = () => { w.D.roster = w.D.roster.map((c) => ({ ...c })); };
      await w.fns.gmStep(1, 'hp', -1);
      check('a press answered after the roster refreshed lands on the new row', held(w, 'hp_current') === '16/16/16', w.all());

      // The route wants a number for `from` and compares it with the NULL a
      // pool nobody has set holds, so a guard there refuses the hit for good.
      w = world({ data: { hp_current: null, sdc_current: null } });
      await w.fns.gmDamage(1);
      check('a hit on a pool that was never set still lands', held(w, 'hp_current') === '-4/-4/-4' && !w.msgs[0]?.isErr, w.all());

      w = world(); w.fail = Object.assign(new Error('no such character'), { status: 404 });
      await w.fns.gmStep(1, 'hp', -1); w.fail = null;
      const after = w.D.roster[0].hp_current;
      await w.fns.gmStep(1, 'hp', -1);
      check('a refused press changes nothing and says why, and the next one is still sent',
        after === 20 && w.msgs.length === 1 && w.msgs[0].text === 'Aria: no such character' && held(w, 'hp_current') === '16/16/16', w.all());
    }
  }

  // ---------- A notice is said after the redraw that would wipe it ----------
  // flash() writes #msg and render()/load() redraw it, so a flash before the
  // redraw is gone as it appears. openLevelUp's "No level-up is due after all"
  // and burnPpe's result line both did that (#1994's What this left).
  //
  // RUN, not matched: the sheet's own two functions, over a log that records
  // the order of render, load and flash.
  section('A notice is said after the redraw that would wipe it');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
    const fn = (head) => {
      const from = sheet.indexOf('\n' + head), to = sheet.indexOf('\n}\n', from);
      return from < 0 || to < 0 ? null : sheet.slice(from, to + 2);
    };
    const lvl = fn('async function openLevelUp() {'), burn = fn('async function burnPpe(index) {');
    check('openLevelUp and burnPpe can be located', !!lvl && !!burn, 'one of them is not where this looks for it');
    if (lvl && burn) {
      const jsonReq = (method, body) => ({ method, body });
      const log = [];
      const run = async (src, name, C, api, arg) => {
        log.length = 0;
        await new Function('C', 'id', 'api', 'jsonReq', 'render', 'load', 'flash', 'spellBurnDice', 'confirmDialog',
          src + `; return ${name};`)(
          C, 3, api, jsonReq, () => log.push('render'), async () => { log.push('load'); },
          (m, isError) => log.push('flash:' + (isError ? 'err:' : '') + m), () => '1d6', async () => true)(arg);
        return log.join(' | ');
      };
      const none = await run(lvl, 'openLevelUp', { data: {} }, async () => ({ xp: 1, next_threshold: 2, proposal: null }));
      check('"No level-up is due after all" comes after the render that redraws #msg',
        /^render \| flash:No level-up is due after all\.$/.test(none), none);
      const some = await run(lvl, 'openLevelUp', { data: {} }, async () => ({ xp: 1, next_threshold: 2, proposal: {} }));
      check('and a level-up that is due says nothing', some === 'render', some);
      const burned = await run(burn, 'burnPpe', { data: { powers: [{ name: 'Bolt' }] } },
        async () => ({ spell: 'Bolt', dice: '1d6', rolled: 4, burned: 4 }), 0);
      check('the burn result is said after load() has redrawn',
        /^load \| flash:Bolt: rolled 1d6 for 4, burned 4 P\.P\.E\./.test(burned), burned);
    }
  }

  // ---------- An overflow that was refused is still on offer ----------
  // What armour could not absorb is offered to the body: "Apply 8 to body".
  // Pressing it ran the body's damage and then wrote "took the 8 that got past
  // Plate" into the roll log and withdrew the offer - whatever the damage did.
  // The damage rolls itself back when the server refuses it, so the log said a
  // hit landed that had just been taken off the screen, and the button to try
  // again was gone.
  //
  // RUN, not matched: the sheet's own applyOverflow, bodyDamage and
  // applyChanges and the real derive.js, over a stand-in events route.
  section('An overflow that was refused is still on offer');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
    const fn = (head) => {
      const from = sheet.indexOf('\n' + head), to = sheet.indexOf('\n}\n', from);
      return from < 0 || to < 0 ? null : sheet.slice(from, to + 2);
    };
    const src = ['async function bodyDamage(amt) {', 'async function applyOverflow() {',
      'function applyChanges(changes, side) {', 'function sendInTurn(', 'function guardable(',
      'async function sendPoolChange('].map(fn);
    check('applyOverflow, bodyDamage and what they send through can be located', src.every(Boolean),
      'one of them is not where this looks for it');
    const win = {};
    new Function('globalThis', readFileSync(join(appDir, 'js', 'derive.js'), 'utf8')).call(win, win);

    const world = () => {
      const C = { data: { sdc_current: 5, hp_current: 20 }, secondForm: null, lastRoll: null,
        overflow: { amount: 8, label: 'Plate' } };
      const bar = { innerHTML: 'Apply 8 to body' };
      const w = { C, bar, log: [], posts: 0, queued: 0, alerts: [], fail: null, during: null };
      // What the real one does that matters here: any new result retires the offer.
      const recordRoll = (kind, name, entry) => {
        C.overflow = null; C.lastRoll = { kind, name, ...entry };
        w.log.push(`${name}: ${entry.note}`); bar.innerHTML = name;
      };
      w.recordRoll = recordRoll;
      w.fns = new Function('C', 'derive', '$', 'poolData', 'paintPool', 'syncPowerBtns', 'api', 'queueChange',
        'renderQueueState', 'formExtra', 'recordRoll', 'rollBarHtml', 'flash', 'id', 'jsonReq',
        'let poolSends = Promise.resolve();' + src.join('\n') + '; return { applyOverflow };')(
        C, win.derive, (elId) => (elId === 'roll-line' ? bar : null), () => C.data, () => {}, () => {},
        async () => { w.posts++; await w.during?.(); if (w.fail) throw w.fail; }, async () => { w.queued++; return true; },
        () => {}, () => undefined, recordRoll,
        () => (C.overflow ? `Apply ${C.overflow.amount} to body` : (C.lastRoll?.name ?? '')),
        // `w.alerts` is what the sheet flashed as an error; a notice is marked.
        (msg, isError) => { w.alerts.push(isError ? msg : '(notice) ' + msg); },
        3, (method, body) => ({ method, body }));
      w.all = () => JSON.stringify({ pools: [C.data.sdc_current, C.data.hp_current], offer: C.overflow, log: w.log,
        bar: bar.innerHTML, posts: w.posts, queued: w.queued, alerts: w.alerts });
      return w;
    };
    const pools = (w) => `${w.C.data.sdc_current}/${w.C.data.hp_current}`;

    if (src.every(Boolean)) {
      let w = world();
      await w.fns.applyOverflow();
      check('an overflow applied comes off the body, is logged, and is no longer offered',
        pools(w) === '0/17' && w.log.join() === 'Body: took the 8 that got past Plate' && w.C.overflow === null, w.all());

      w = world(); w.fail = Object.assign(new Error('no such character'), { status: 404 });
      await w.fns.applyOverflow();
      check('an overflow the server refused comes back off the screen', pools(w) === '5/20' && w.alerts.length === 1, w.all());
      check('is not written to the roll log as taken', w.log.length === 0, w.all());
      check('and is still on offer', w.C.overflow?.amount === 8 && w.C.overflow?.label === 'Plate'
        && w.bar.innerHTML === 'Apply 8 to body', w.all());

      w = world(); w.fail = new Error('Failed to fetch');
      await w.fns.applyOverflow();
      check('one the network ate stands, as any hit does: queued, logged, and not offered twice',
        pools(w) === '0/17' && w.queued === 1 && w.log.length === 1 && w.C.overflow === null, w.all());

      w = world(); w.fail = Object.assign(new Error('no such character'), { status: 404 });
      w.during = () => { w.recordRoll('skill', 'Climb', { note: '41 vs 60%' }); };
      await w.fns.applyOverflow();
      check('a refused overflow is not offered again once the table has rolled something newer',
        w.C.overflow === null && w.bar.innerHTML === 'Climb' && w.log.join() === 'Climb: 41 vs 60%', w.all());

      w = world();
      await Promise.all([w.fns.applyOverflow(), w.fns.applyOverflow()]);
      check('a second tap while the first is in flight applies nothing more', w.posts === 1 && pools(w) === '0/17', w.all());
    }
  }
}
