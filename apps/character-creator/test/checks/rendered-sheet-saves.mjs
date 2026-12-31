// The sheet's saves: the queue for changes that could not be sent, and a redraw,
// a refusal or a form switch that keeps what was typed.
//
// Lifted out of rendered-ui.mjs whole on 2026-12-31.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { appDir, repoRoot, check, section, wantSection, appPath } from '../harness.mjs';
import { functionBody } from './rendered-ui.mjs';

const SECTIONS = [
  'Changes that could not be sent',
  'A redraw keeps what was typed',
  'A refused save keeps what was typed since',
  'A form switch waits for what was typed',
  'A vessel keeps every location typed into it',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  // ---------- Changes that could not be sent ----------
  // A pool change made with no network stays on screen and waits, instead of
  // rolling back. What this is NOT is offline support: nothing here serves the
  // page, so a tab closed without a connection will not open again. The queue
  // survives a drop and a reload with the tab open, and that is the whole claim.
  section('Changes that could not be sent');
  {
    const queue = readFileSync(join(appDir, 'js', 'play-queue.js'), 'utf8');
    const sheet = readFileSync(appPath('sheet.js'), 'utf8');
    const layout = readFileSync(join(appDir, 'js', 'sheet-layout.js'), 'utf8');
    const css = readFileSync(join(appDir, 'styles.css'), 'utf8');
    const html = readFileSync(appPath('sheet.html'), 'utf8');
    const events = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator',
      'characters', '[id]', 'events.js'), 'utf8');

    check('the queue exists and is loaded', /global\.playQueue/.test(queue)
      && html.includes('js/play-queue.js'), 'js/play-queue.js is missing or not loaded');
    check('and the promise it makes is written down, not implied',
      /does not promise/i.test(queue) && /service worker/i.test(queue),
      'nothing says this is not offline support');

    // Order is the contract: two adjustments to one pool only compose if they
    // are replayed in the sequence they were made.
    check('the queue keeps its order',
      /autoIncrement: true/.test(queue), 'the queue has no inherent order');
    check('and the flush replays serially, not in parallel',
      /for \(const e of pending\)/.test(sheet), 'the flush fires everything at once');

    // A REFUSAL AND A SILENCE ARE DIFFERENT THINGS. Counted across EVERY
    // caller rather than matched once: the check used to name one call site,
    // so the Damage button could queue - or not queue - without it noticing.
    // Every queueChange call must sit behind the same `err.status === undefined`
    // test, or something is queueing changes the server refused on merit.
    const queueCalls = sheet.match(/await queueChange\(/g) || [];
    const guardedQueueCalls = sheet.match(/err\.status === undefined && await queueChange\(/g) || [];
    check('every queued write is a silence, never a refusal',
      queueCalls.length > 0 && queueCalls.length === guardedQueueCalls.length,
      `${queueCalls.length} queueChange call(s), ${guardedQueueCalls.length} behind the status test`);
    // EVERY play write that changes state, named. The steppers and Damage came
    // first; rest, ammo and a power spend followed, each having lost its change
    // to a dropped connection until it did. Named individually rather than
    // counted, because a count says nothing about WHICH one stopped queueing.
    // A roll is deliberately absent - it carries no state change, and queueing
    // every tap of an offline fight would fill the queue with commentary. It
    // reports its own failures instead.
    //
    // The +/- press, Damage and Rest queue through sendPoolChange, which hands
    // its own `kind` on; ammo and a power spend call queueChange themselves.
    const viaPool = /await queueChange\(kind,/.test(functionBody(sheet, 'async function sendPoolChange(') || '');
    const sendsPool = (sig, kind) => viaPool
      && (functionBody(sheet, sig) || '').includes(`sendPoolChange('${kind}'`);
    for (const [kind, queues] of [
      ['pool', sendsPool('async function sendPoolPress(', 'pool')],
      ['damage', sendsPool('async function bodyDamage(', 'damage')],
      ['ammo', /await queueChange\('ammo'/.test(sheet)],
      ['power', /await queueChange\('power'/.test(sheet)],
    ]) {
      check(`a ${kind} change queues`, queues,
        `nothing queues a '${kind}' change, so a dropped one is lost`);
    }
    check('and rest queues among the pool changes', sendsPool('async function applyRest(', 'pool'),
      'a rest lost to a dropped connection is not recoverable');
    check('a roll is NOT queued', !/(await queueChange|sendPoolChange)\('roll'/.test(sheet),
      'rolls queue now - deliberate? they carry no change and can flood the queue');
    check('and a browser with no IndexedDB falls back to rolling back',
      /if \(!window\.playQueue \|\| !\(await playQueue\.available\(\)\)\) return false;/.test(sheet),
      'a private window loses the change with no rollback');

    // The trap this repo has been bitten by before: Access answers with HTML. A
    // replay that got an answer with no event id in it is not counted as sent.
    check('a replay that lands on the login page is not counted as sent',
      /res\.event_id == null/.test(sheet),
      'an expired Access session silently eats the queue');

    // NO STATUS IS NOT ALWAYS NO NETWORK. api() throws a sign-in page as a
    // statusless `notData`, and the counter said "waiting for the network" for
    // it with the browser online. The reason is read off the error by the
    // sheet's own function, run here rather than matched as text.
    const whySrc = sheet.match(/function whyUnsent\(err\) \{[\s\S]*?\n\}/);
    const why = (onLine, err) => (whySrc
      ? new Function('navigator', whySrc[0] + '; return whyUnsent;')({ onLine })(err) : 'no whyUnsent');
    check('a page where data was expected reads as signed out, online or not',
      why(true, { notData: true }) === 'signin' && why(false, { notData: true }) === 'signin',
      JSON.stringify([why(true, { notData: true }), why(false, { notData: true })]));
    check('a failed request while the browser is online is the server, not the network',
      why(true, {}) === 'server', JSON.stringify(why(true, {})));
    check('and only a browser that says it is offline waits for the network',
      why(false, {}) === null, JSON.stringify(why(false, {})));
    const told = sheet.match(/err\.status === undefined && await queueChange\([\s\S]*?\n\s+renderQueueState\(err\);/g) || [];
    check('every queueing press hands the counter its error',
      told.length === queueCalls.length, `${told.length} of ${queueCalls.length} queueing sites pass err`);
    check('and so does the replay',
      /if \(!refusedOnMerit\(err\)\) \{ renderQueueState\(err\); return; \}/.test(sheet),
      'the flush does not say why an entry is still waiting');

    // THE AUTOSAVE LINE HAS THE SAME THREE REASONS AND DIFFERENT ADVICE. A
    // typed edit is not in the queue, so it does not survive the reload the
    // counter recommends. Run, not matched, with the sheet's own function.
    const autoSrc = sheet.match(/function autosaveText\(\) \{[\s\S]*?\n\}/);
    const autoLine = (detail) => (autoSrc
      ? new Function('AS', 'escHtml', 'AS_LABELS', autoSrc[0] + '; return autosaveText();')(
        { state: 'offline', detail }, (x) => x, {}) : 'no autosaveText');
    check('an unsaved edit behind a sign-in page says to sign in from another tab',
      /signed out/.test(autoLine('signin')) && /another tab/.test(autoLine('signin')), autoLine('signin'));
    check('and never to reload, which would lose what was typed',
      !/reload/i.test(autoLine('signin')) && !/reload/i.test(autoLine('server')),
      autoLine('signin') + ' | ' + autoLine('server'));
    check('a server that is not answering is not called "no connection"',
      /server is not answering/.test(autoLine('server')) && !/no connection/.test(autoLine('server')), autoLine('server'));
    check('and offline still says no connection', /no connection/.test(autoLine('')), autoLine(''));
    const offlineSets = sheet.match(/setAutosave\('offline'[^)]*\)?\)/g) || [];
    check('every save that got no answer hands the line its reason',
      offlineSets.length > 0 && offlineSets.every((c) => /whyUnsent\(/.test(c)), offlineSets.join(' ; '));

    // A STATUS IS NOT ALWAYS A VERDICT ON THE CHANGE. The replay removed an
    // entry for any status at all, so a 503 while the queue drained lost a
    // change the player had made, silently. Run, not matched: the question is
    // which statuses the sheet's own function calls a refusal.
    const meritSrc = sheet.match(/function refusedOnMerit\(err\) \{[\s\S]*?\n\}/);
    const refused = (err) => (meritSrc
      ? new Function(meritSrc[0] + '; return refusedOnMerit;')()(err) : 'no refusedOnMerit');
    const lost = [503, 429, 500, 502, 504, 408, 522].filter((st) => refused({ status: st }) !== false);
    check('a replay answered 503 or 429 keeps its entry: nothing judged the change',
      lost.length === 0, 'treated as a refusal, so the entry is dropped: ' + lost.join(', '));
    const stuck = [400, 401, 403, 404, 409, 422].filter((st) => refused({ status: st }) !== true);
    check('and one the route itself refused still leaves the queue',
      stuck.length === 0, 'kept forever, blocking everything behind it: ' + stuck.join(', '));
    check('no answer at all is not a refusal either', refused({}) === false && refused({ notData: true }) === false,
      JSON.stringify([refused({}), refused({ notData: true })]));
    check('the replay removes an entry only behind that test',
      /if \(!refusedOnMerit\(err\)\) \{[^\n]*\n(?:\s*\/\/[^\n]*\n)*\s*await playQueue\.remove\(e\.seq\);\s*continue;/.test(sheet),
      'the catch in flushOnce drops an entry without asking whether it was refused');
    check('and an answered 503 is the server, even from a browser that says it is offline',
      why(false, { status: 503 }) === 'server' && why(true, { status: 429 }) === 'server',
      JSON.stringify([why(false, { status: 503 }), why(true, { status: 429 })]));
    check('each reason has its own words',
      /C\.unsent === 'signin' \? `\$\{waiting\} — you are signed out/.test(sheet)
        && /C\.unsent === 'server' \? `\$\{waiting\} — the server is not answering/.test(sheet)
        && /`\$\{waiting\} for the network`/.test(sheet),
      'the counter says one thing for every kind of silence');

    // Guarded replay, per field.
    check('the server can be asked to check where the pool was',
      /if \(b\.guard\)/.test(events), 'events.js ignores `from` as it always did');
    check('and it checks each pool, not the row',
      /guards\.push\(`\$\{field\} IS \?`\)/.test(events),
      'two people touching different pools are called a conflict');
    check('a clash reports both sides',
      /mine: charFields\[f\]\.to, theirs: current\[f\]/.test(events),
      'the client cannot offer a choice because it is only told one number');
    check('and nothing is logged for a change that did not apply',
      events.indexOf('conflict: true') < events.indexOf('await env.DB.batch(statements)'),
      'a refused replay still writes a play event');

    // The cell keeps its size and nothing else is blocked.
    check('the conflict splits the value in two',
      /function conflictMarkup/.test(layout) && /cf-half/.test(css),
      'there is no conflict UI');
    check('each side is a finger-sized target',
      /\.vital \.cf-half \{[^}]*min-height: 44px;/.test(css), 'the halves are mouse-sized');
    // Both selectors in the one rule, and the rule says display: none; until
    // 2026-10-22 this pinned the play-mode selector line alone.
    check('and the stale number is hidden in BOTH modes',
      /\.vital\.conflict \.val > b,\s*body\.play-mode \.vital\.conflict \.val > b,[^{}]*\{ display: none; \}/.test(css),
      'play mode reveals the <b> at higher specificity, so the cell shows three figures');

    check('the flush runs when the network returns',
      /addEventListener\('online'/.test(sheet), 'a reconnect does not flush');

    // ONE PRESS, ONE ENTRY, ONE EVENT. A Damage that spills out of S.D.C. into
    // H.P. moves two pools, and the queue has to carry them together: split
    // into two entries it would put two rows in the log, let undo take back
    // half a hit, and make the session recap count one blow as two. So the
    // entry carries a FIELD MAP, and the replay sends it whole.
    // LOOSER THAN IT WAS, on purpose. These three pinned the exact call text,
    // and all three broke the day ammo learned to queue - the shape changed
    // and the BEHAVIOUR did not, which is a false alarm and the precise
    // weakness this section has. play-flow.mjs asserts the behaviour by running
    // it; what is worth pinning here is only that the field map and the item
    // change reach the queue and the replay at all.
    check('an entry carries every field of its press',
      /playQueue\.push\(\{[^}]*\bfields\b[^}]*\}\)/.test(sheet),
      'the queue stores one field per entry, so a two-pool press is split');
    check('and an item change rides beside them',
      /playQueue\.push\(\{[^}]*\bitem\b[^}]*\}\)/.test(sheet),
      'an ammo write cannot be queued, because an entry cannot carry one');
    check('and the replay sends them in one event',
      /character: entryFields\(e\)/.test(sheet),
      'the replay rebuilds a single-field change and drops the rest of the press');
    check('and the replay keeps the press\'s own kind',
      /kind: e\.kind \|\| 'pool'/.test(sheet),
      "a queued Damage replays as something other than a 'damage' event");

    // IndexedDB OUTLIVES A DEPLOY. A player who queued a change before the
    // field map shipped has a one-field row waiting, and the flush has to
    // replay it rather than dropping it or throwing on a missing `fields`.
    check('an entry queued in the older shape still replays',
      /if \(e\.key\) return \{ \[e\.key \+ '_current'\]/.test(sheet),
      'a change queued before the field map shipped is lost on flush');

    // Half an answered Damage is exactly the split the queue exists to avoid.
    check('a press that clashed on two pools waits for both answers',
      /Object\.values\(C\.conflicts\)\.some\(\(x\) => x\.seq === c\.seq\)/.test(sheet),
      'answering one pool sends the press with the other still unanswered');
    check('and an answered pool stops offering the choice',
      /delete C\.conflicts\[key\];[\s\S]{0,300}?C\.resolved\[c\.seq\]/.test(sheet),
      'an answered card keeps showing two halves, or the answer is lost');
  }

  // ---------- render() rebuilds the page, and took half-typed text with it ----------
  // Autosave carries the fields it owns across a render (holdTypedEdits). Every
  // other input was DOM-only: reproduced on a local sheet on 2026-10-11, one
  // keystroke in the inventory filter emptied the journal draft, the add-item
  // form, the XP field, a grant's name and reason and the level-up panel's
  // numbers, and choosing a skill at level-up cleared the spell chosen before
  // it. The sheet now reads those off the page before the rebuild and puts
  // them back after it.
  //
  // RUN, not matched: the sheet's own three functions over stand-in controls,
  // with the rebuild played by swapping in a fresh set. What is matched as text
  // is only that render() calls them on either side of the rebuild, and that a
  // handler which sent a draft drops it - otherwise its own success puts the
  // sent text back in the box.
  section('A redraw keeps what was typed');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
    const block = sheet.match(/const DRAFT_ELSEWHERE = [\s\S]*?\nfunction dropDrafts\(ids\) \{[\s\S]*?\n\}/);
    const text = (id, value = '', o = {}) => ({ id, type: 'text', tagName: 'INPUT', value, defaultValue: value, ...o });
    const pick = (id, values) => ({ id, type: 'select-one', tagName: 'SELECT', value: values[0],
      options: values.map((v) => ({ value: v, defaultSelected: false })) });
    const tick = (id) => ({ id, type: 'checkbox', tagName: 'INPUT', checked: false, defaultChecked: false });
    const SPELLS = ['', 'Armor of Ithan', 'Globe of Daylight'];
    const fresh = (spells = SPELLS) => [
      text('j-body', '', { tagName: 'TEXTAREA', type: 'textarea' }), text('add-name'), text('add-qty', '1'),
      tick('add-log'), text('xp-delta'), text('grant-reason'), text('lu-hp_max', '44'),
      pick('lu-power-spell-7-0-0', spells), pick('claim-power-psionic-3-0-0', ['', 'Mind Block']),
      pick('add-vessel', ['', 'black-galleon']),
      // Owned by something else, and so left to it.
      text('stat-hp', '12'), text('bio-age', '', { dataset: { sec: 'bio' } }),
      pick('lu-pick-0', ['', 'Barter', 'Cryptography']), text('lu-lang-0'),
      text('inv-filter'), text('lu-pick-filter'),
    ];
    const TYPED = { 'j-body': 'half a session', 'add-name': 'rope', 'add-qty': '3', 'xp-delta': '250',
      'grant-reason': 'saved the village', 'lu-hp_max': '47', 'lu-power-spell-7-0-0': 'Globe of Daylight',
      'claim-power-psionic-3-0-0': 'Mind Block', 'add-vessel': 'black-galleon' };
    const OWNED = { 'stat-hp': '9', 'bio-age': '31', 'lu-pick-0': 'Barter', 'lu-lang-0': 'Dragonese',
      'inv-filter': 'ro', 'lu-pick-filter': 'cr' };
    let page = [];
    let fills = 0;
    const at = (id) => page.find((el) => el.id === id) || null;
    const fns = block ? new Function('document', '$', 'autosaveKey', 'fillVesselPicker', 'syncGmPowerName',
      block[0] + '; return { heldDrafts, restoreDrafts, dropDrafts };')(
      { querySelectorAll: () => page }, at, (el) => el.dataset?.sec || null, () => { fills++; }, () => {}) : null;
    check('the sheet has its three draft functions', !!fns, 'no DRAFT_ELSEWHERE … dropDrafts block in sheet.js');
    const type = () => {
      for (const [id, v] of Object.entries({ ...TYPED, ...OWNED })) at(id).value = v;
      at('add-log').checked = true;
    };
    // One render: read, rebuild, put back.
    const redraw = (next) => { const held = fns.heldDrafts(); page = next; fns.restoreDrafts(held); return held; };

    if (fns) {
      page = fresh();
      check('an untouched page carries nothing across', fns.heldDrafts().length === 0, JSON.stringify(fns.heldDrafts()));

      type();
      redraw(fresh());
      const gone = Object.entries(TYPED).filter(([id, v]) => at(id).value !== v).map(([id]) => id);
      check('a redraw keeps the journal draft, the add-item form, the XP, the grant and the level-up fields',
        gone.length === 0 && at('add-log').checked === true,
        'emptied by a render: ' + [...gone, ...(at('add-log').checked ? [] : ['add-log'])].join(', '));
      const taken = Object.keys(OWNED).filter((id) => at(id).value !== fresh().find((el) => el.id === id).value);
      check('and leaves alone what autosave, a picker or a filter owns',
        taken.length === 0, 'written over what render() drew from C: ' + taken.join(', '));
      check('the vessel picker is refilled before its choice is put back', fills === 1, fills + ' fills');

      page = fresh(); type();
      redraw(fresh(['', 'Armor of Ithan']));
      check('a select that no longer offers the choice is left as drawn',
        at('lu-power-spell-7-0-0').value === '', JSON.stringify(at('lu-power-spell-7-0-0').value));

      page = fresh(); type();
      let threw = null;
      try { redraw(fresh().filter((el) => !/^lu-/.test(el.id))); } catch (err) { threw = err.message; }
      check('a control that left the page takes its draft with it', threw === null && at('j-body').value === 'half a session',
        threw || 'the journal draft went with the level-up panel');

      page = fresh(); type();
      fns.dropDrafts(/^(j-|add-log$)/);
      const left = fns.heldDrafts().map(([id]) => id);
      check('a dropped draft is not carried, and the others still are',
        !left.includes('j-body') && !left.includes('add-log') && left.includes('add-name') && at('j-body').value === '',
        left.join(', '));
    }

    check('render() reads the drafts before anything else',
      /function render\(\) \{\n  const drafts = heldDrafts\(\);/.test(sheet), 'render() does not start by reading them');
    const body = sheet.slice(sheet.indexOf('function render() {'));
    const built = body.indexOf("$('app').innerHTML = `"), back = body.indexOf('restoreDrafts(drafts);');
    check('and puts them back after the rebuild, before the page is measured',
      built > 0 && back > built && back < body.indexOf('stackColumns('), `rebuild at ${built}, restore at ${back}`);
    check('a logged XP figure does not come back',
      /jsonReq\('POST', \{ delta \}\)\);\n\s+dropDrafts\(\/\^xp-delta\$\/\);/.test(sheet), 'logXp leaves its own field to be restored');
    check('nor a saved journal entry',
      /dropDrafts\(\/\^j-\/\);\n\s+await load\(\);/.test(sheet), 'addJournal reloads with its draft still held');
    check('nor an item that was added with a journal line',
      /dropDrafts\(\/\^add-\(slug\|name\|qty\|notes\|log\)\$\/\);\n\s+await load\(\);/.test(sheet),
      'addItem reloads with the form still filled');
  }

  // ---------- A refused save keeps what was typed since ----------
  // A save answered 409 re-reads the character, and where nobody else changed
  // the fields it retries against the new version. Any play event moves the
  // version, so this is the ordinary path at a table, not a rare one. The
  // retry cleared every key it was sending - including one typed into again
  // while the refused request or the re-read was in flight. The older text was
  // stored, the line said "All changes saved", the newer text stayed on screen
  // unsent, and the next redraw took it away.
  //
  // RUN, not matched: the sheet's own markDirty, saveNow and sendEdits against
  // a stand-in server whose answers can be held while something is typed.
  section('A refused save keeps what was typed since');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
    const src = ['function markDirty(key, delay = AS_DELAY) {', 'async function saveNow() {',
      'async function sendEdits(keys, vals, retried = false) {'].map((head) => {
      const from = sheet.indexOf('\n' + head), to = sheet.indexOf('\n}\n', from);
      return from < 0 || to < 0 ? null : sheet.slice(from, to + 2);
    });
    check('the sheet has markDirty, saveNow and sendEdits', src.every(Boolean),
      'one of the three autosave functions is not where this looks for it');
    const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));
    const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

    // One sheet: what the server holds, what is typed on the page, and hooks
    // that run while a request is held.
    const world = () => {
      const server = { updated_at: 'v1', bio: { age: '30' }, combat: {} };
      const page = { bio: { age: '30' }, combat: {} };
      const AS = { dirty: new Set(), base: {}, timer: null, busy: null, state: 'idle', conflict: null };
      const C = { canWrite: true, data: clone(server) };
      const w = { server, page, AS, C, sent: [], during: {}, fail: {} };
      let version = 1;
      // Somebody else: a play event moves the version and touches no field.
      w.moved = (fields = {}) => { Object.assign(server, clone(fields)); server.updated_at = 'v' + (++version); };
      const api = async (path, req) => {
        if (!req) {
          await w.during.read?.();
          if (w.fail.read) throw {};
          return { character: clone(server) };
        }
        const body = JSON.parse(req.body);
        const nth = w.sent.push(body);
        await w.during['patch' + nth]?.();
        if (w.fail.patch) throw w.fail.patch;
        if (body.expect_updated_at !== server.updated_at) throw { status: 409, detail: { conflict: true } };
        const { expect_updated_at: _, ...fields } = body;
        w.moved(fields);
        return { updated_at: server.updated_at };
      };
      w.fns = new Function('AS', 'C', 'id', 'AS_DELAY', 'api', 'jsonReq', 'pendingValues', 'applyToData', 'paintPool',
        'setAutosave', 'scheduleAutosave', 'holdConflict', 'cloneValue', 'sameValue', 'errorDetails', 'whyUnsent',
        src.join('\n') + '; return { markDirty, saveNow };')(
        AS, C, 3, 1500, api, (method, body) => ({ method, body: JSON.stringify(body) }),
        (keys) => Object.fromEntries(keys.map((k) => [k, clone(page[k])])),
        (vals) => { Object.assign(C.data, clone(vals)); }, () => {},
        (state) => { AS.state = state; }, () => {},
        (fields) => { AS.conflict = { fields }; AS.state = 'conflict'; }, clone, same, () => [], () => 'server');
      w.type = (key, field, v) => { page[key][field] = v; w.fns.markDirty(key); };
      return w;
    };
    const dirty = (w) => [...w.AS.dirty].sort().join(',');

    if (src.every(Boolean)) {
      // The table moved the version; the save is refused, re-read and retried.
      let w = world();
      w.moved(); w.type('bio', 'age', '31');
      let ok = await w.fns.saveNow();
      check('a save refused only for its version is retried and lands',
        ok === true && w.server.bio.age === '31' && w.sent.length === 2 && dirty(w) === '' && w.AS.state === 'saved',
        JSON.stringify({ ok, stored: w.server.bio, sent: w.sent.length, dirty: dirty(w), state: w.AS.state }));

      // Typed into again while the refused request was in flight.
      for (const [when, label] of [['patch1', 'while the refused request was in flight'], ['read', 'during the re-read']]) {
        w = world();
        w.moved(); w.type('bio', 'age', '31');
        w.during[when] = () => { w.type('bio', 'age', '317'); w.type('combat', 'strike', '5'); };
        ok = await w.fns.saveNow();
        check(`a field typed into again ${label} is still unsaved after the retry`,
          ok === false && dirty(w) === 'bio,combat' && w.AS.state === 'pending',
          JSON.stringify({ ok, dirty: dirty(w), state: w.AS.state, stored: w.server.bio }));
        delete w.during[when];
        ok = await w.fns.saveNow();
        check('and the next save sends it',
          ok === true && w.server.bio.age === '317' && w.server.combat.strike === '5' && w.AS.state === 'saved',
          JSON.stringify({ ok, stored: [w.server.bio, w.server.combat], onScreen: w.page.bio, state: w.AS.state }));
      }

      // Every way of giving up leaves the keys unsent, and says so.
      w = world();
      w.moved({ bio: { age: '40' } }); w.type('bio', 'age', '31');
      ok = await w.fns.saveNow();
      check('a field somebody else changed is not retried: it is held and asked about',
        ok === false && dirty(w) === 'bio' && w.AS.state === 'conflict' && w.server.bio.age === '40' && w.sent.length === 1,
        JSON.stringify({ ok, dirty: dirty(w), state: w.AS.state, stored: w.server.bio, sent: w.sent.length }));

      w = world();
      w.moved(); w.type('bio', 'age', '31'); w.fail.read = true;
      ok = await w.fns.saveNow();
      check('a re-read that never arrives leaves the edit unsent',
        ok === false && dirty(w) === 'bio' && w.AS.state === 'offline', JSON.stringify({ ok, dirty: dirty(w), state: w.AS.state }));

      w = world();
      w.moved(); w.type('bio', 'age', '31');
      w.during.patch2 = () => { w.moved(); };
      ok = await w.fns.saveNow();
      check('a retry refused in its turn leaves the edit unsent',
        ok === false && dirty(w) === 'bio' && w.AS.state === 'error' && w.sent.length === 2,
        JSON.stringify({ ok, dirty: dirty(w), state: w.AS.state, sent: w.sent.length }));

      for (const [err, state] of [[{ status: 500, message: 'boom' }, 'error'], [{}, 'offline']]) {
        w = world();
        w.type('bio', 'age', '31'); w.fail.patch = err;
        ok = await w.fns.saveNow();
        check(`a save that fails (${state}) leaves the edit unsent`,
          ok === false && dirty(w) === 'bio' && w.AS.state === state, JSON.stringify({ ok, dirty: dirty(w), state: w.AS.state }));
      }
    }
  }

  // ---------- A form switch waits for what was typed ----------
  // A two-form character (a Nightbane's Facade and Morphus) draws the second
  // form's combat and saves read-only, and its S.D.C. and hit point cards hold
  // THAT form's numbers under the same ids. setForm saved what was typed
  // before switching and did not look at the answer. With the save failed or
  // held for a Keep mine / Use theirs choice, the fields stayed unsent and the
  // page under them changed: the retry read the Morphus hit points out of
  // #stat-hp and stored them as the first form's, skipped the combat section
  // because its inputs were gone, and said "All changes saved".
  //
  // RUN, not matched: the sheet's own setForm, markDirty, saveNow and sendEdits
  // over a stand-in page that reads as the form showing, the way the real one
  // does, and a stand-in server whose answers can fail.
  section('A form switch waits for what was typed');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
    const src = ['async function setForm(which) {', 'function markDirty(key, delay = AS_DELAY) {',
      'async function saveNow() {', 'async function sendEdits(keys, vals, retried = false) {'].map((head) => {
      const from = sheet.indexOf('\n' + head), to = sheet.indexOf('\n}\n', from);
      return from < 0 || to < 0 ? null : sheet.slice(from, to + 2);
    });
    check('the sheet has setForm, markDirty, saveNow and sendEdits', src.every(Boolean),
      'one of the four functions is not where this looks for it');
    const clone = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));
    const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

    const world = (canWrite = true) => {
      const server = { updated_at: 'v1', hp_current: 20, combat: {}, second_form: { active: 'first', hp_current: 51 } };
      // What the first form's inputs hold. The second form's card holds 51.
      const typed = { hp_current: 20, combat: {} };
      const AS = { dirty: new Set(), base: {}, timer: null, busy: null, state: 'idle', conflict: null };
      const C = { canWrite, data: { updated_at: 'v1', hp_current: 20, combat: {} },
        secondForm: { active: 'first', hp_current: 51 } };
      const w = { server, typed, AS, C, sent: [], fail: {}, renders: 0, flashes: [] };
      let version = 1;
      w.moved = (fields = {}) => { Object.assign(server, clone(fields)); server.updated_at = 'v' + (++version); };
      const api = async (path, req) => {
        if (!req) return { character: clone(server) };
        const body = JSON.parse(req.body);
        w.sent.push(body);
        if (w.fail.patch) throw w.fail.patch;
        if (body.second_form) {
          Object.assign(server.second_form, body.second_form);
          w.moved();
          return { updated_at: server.updated_at };
        }
        if (body.expect_updated_at !== server.updated_at) throw { status: 409, detail: { conflict: true } };
        const { expect_updated_at: _, ...fields } = body;
        w.moved(fields);
        return { updated_at: server.updated_at };
      };
      // The page as pendingValues finds it: no combat inputs while the second
      // form shows, and #stat-hp holding whichever form's hit points are drawn.
      const pendingValues = (keys) => {
        const second = C.secondForm.active === 'second';
        const out = {};
        for (const k of keys) {
          if (k === 'combat') { if (!second) out.combat = clone(typed.combat); }
          else out[k] = second ? C.secondForm.hp_current : typed[k];
        }
        return out;
      };
      w.fns = new Function('AS', 'C', 'id', 'AS_DELAY', 'api', 'jsonReq', 'pendingValues', 'applyToData', 'paintPool',
        'setAutosave', 'scheduleAutosave', 'holdConflict', 'cloneValue', 'sameValue', 'errorDetails', 'whyUnsent',
        'render', 'flash',
        src.join('\n') + '; return { setForm, markDirty, saveNow };')(
        AS, C, 11, 1500, api, (method, body) => ({ method, body: JSON.stringify(body) }),
        pendingValues, (vals) => { Object.assign(C.data, clone(vals)); }, () => {},
        (state) => { AS.state = state; }, () => {},
        (fields) => { AS.conflict = { fields }; AS.state = 'conflict'; }, clone, same, () => [], () => 'server',
        () => { w.renders++; }, (text, isError) => { w.flashes.push([text, !!isError]); });
      w.type = () => {
        typed.hp_current = 11; w.fns.markDirty('hp_current');
        typed.combat = { strike: '7' }; w.fns.markDirty('combat');
      };
      w.formSent = () => w.sent.filter((b) => b.second_form).length;
      w.see = () => JSON.stringify({ form: C.secondForm.active, renders: w.renders, sent: w.sent, dirty: [...AS.dirty],
        state: AS.state, hp: server.hp_current, combat: server.combat, flashes: w.flashes });
      return w;
    };

    if (src.every(Boolean)) {
      let w = world();
      await w.fns.setForm('second');
      check('with nothing typed the form switches, is drawn and is saved',
        w.C.secondForm.active === 'second' && w.renders === 1 && w.server.second_form.active === 'second'
          && w.sent.length === 1 && w.flashes.length === 0, w.see());
      await w.fns.setForm('second'); await w.fns.setForm('third');
      check('the form already showing, or one that does not exist, does nothing',
        w.renders === 1 && w.sent.length === 1 && w.C.secondForm.active === 'second', w.see());

      w = world();
      w.type();
      await w.fns.setForm('second');
      check('what was typed is saved first, and then the form switches',
        w.server.hp_current === 11 && w.server.combat.strike === '7' && w.C.secondForm.active === 'second'
          && w.renders === 1 && w.formSent() === 1 && w.sent.length === 2, w.see());

      // The save never arrives.
      w = world();
      w.type(); w.fail.patch = {};
      await w.fns.setForm('second');
      check('a save that fails leaves the first form on screen',
        w.C.secondForm.active === 'first' && w.renders === 0 && w.formSent() === 0, w.see());
      check('and says why it did not switch',
        w.flashes.length === 1 && w.flashes[0][1] === true && /^Not switched\b.*\bsaved/.test(w.flashes[0][0]), w.see());
      check('and the edit is still unsent', [...w.AS.dirty].sort().join(',') === 'combat,hp_current', w.see());
      w.fail.patch = null;
      let ok = await w.fns.saveNow();
      check('the retry then stores the first form\'s own numbers, the typed override with them',
        ok === true && w.server.hp_current === 11 && w.server.combat.strike === '7' && w.AS.state === 'saved', w.see());
      await w.fns.setForm('second');
      check('and the next press switches',
        w.C.secondForm.active === 'second' && w.renders === 1 && w.server.second_form.active === 'second'
          && w.server.hp_current === 11, w.see());

      // Refused on its merits: an error line, not a retry.
      w = world();
      w.type(); w.fail.patch = { status: 500, message: 'boom' };
      await w.fns.setForm('second');
      check('a save the server refuses leaves the first form on screen too',
        w.C.secondForm.active === 'first' && w.renders === 0 && w.formSent() === 0 && w.flashes.length === 1, w.see());

      // Somebody else changed the same field: held for Keep mine / Use theirs.
      w = world();
      w.moved({ hp_current: 15 }); w.type();
      await w.fns.setForm('second');
      check('an edit held for a Keep mine / Use theirs choice does not switch either',
        w.AS.state === 'conflict' && w.C.secondForm.active === 'first' && w.renders === 0 && w.formSent() === 0
          && w.server.hp_current === 15 && w.flashes.length === 1, w.see());

      // A reader flips the view and writes nothing.
      w = world(false);
      await w.fns.setForm('second');
      check('a reader switches the view without a request',
        w.C.secondForm.active === 'second' && w.renders === 1 && w.sent.length === 0 && w.flashes.length === 0, w.see());
    }
  }

  // ---------- A vessel's M.D.C. keeps every location typed into it ----------
  // WRITTEN FROM A LIVE BUG (reproduced on a local server, 2026-10-11). The
  // column is one object and a location edit sends all of it. The handler
  // copied the object out of state, sent the copy, and wrote state when the
  // answer came - so a second location typed before the first had answered
  // copied the same stale object. The server kept the second location alone,
  // and the page went on showing both until a reload. No slow network needed:
  // two `change` events in one tick did it.
  //
  // And a request that failed left its number in the input, over a state and a
  // server that never held it.
  //
  // RUN, not matched: the sheet's own handler over stand-in inputs and a
  // stand-in server whose answers can be held or failed one by one.
  section('A vessel keeps every location typed into it');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8').replace(/\r\n/g, '\n');
    const fn = (head) => {
      const from = sheet.indexOf('\n' + head), to = sheet.indexOf('\n}\n', from);
      return from < 0 || to < 0 ? null : sheet.slice(from, to + 2);
    };
    const src = ['function paintVesselInput(vid, location) {', 'async function patchVesselMdc(vid, location, value) {',
      'async function vesselClash(location, typed, err) {', 'async function refreshVessels() {'].map(fn);
    check('the sheet has its vessel M.D.C. handler, its painter, its clash answer and its re-read', src.every(Boolean),
      'one of them is not where this looks for it');
    // The turn-taking the handler keeps between calls, and what it believes the
    // server holds. Absent, the rest still runs - and says what the bug did.
    const turns = (/\nlet vesselSends = [^\n]*\n/.exec(sheet)?.[0] || '')
      + (/\nconst vesselBase = [^\n]*\n/.exec(sheet)?.[0] || '');
    const clone = (v) => JSON.parse(JSON.stringify(v));
    const settle = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r)); };
    const LOCS = [['Head', 100], ['Arms', 180], ['Body', 450]];

    const world = (stored = {}) => {
      const server = { mdc: clone(stored) };
      const C = { vehicles: [{ id: 8, vehicle_name: 'Rig', mdc_current: clone(stored),
        locations: LOCS.map(([location, mdc]) => ({ location, mdc })) }] };
      const w = { server, C, sent: [], reads: 0, hold: {}, fail: {}, alerts: [], picker: null, inputs: [] };
      // What vesselLocationHtml draws: the stored number, or the maximum.
      w.inputs = LOCS.map(([loc, max]) => ({ dataset: { vessel: '8', loc }, value: String(stored[loc] ?? max) }));
      const doc = { querySelectorAll: (sel) => (/data-vessel="8"/.test(sel) ? w.inputs : []) };
      const own = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k);
      // A held request has not ARRIVED: the server stores it when it is let go.
      // The stand-in keeps the route's rule: one location, and only if it
      // still holds what the request says it replaces (regression.mjs asks the
      // real route the same things).
      const api = async (path, req) => {
        if (!req) {
          w.reads++;
          // A held read was TAKEN when it was asked for; it only answers late.
          const taken = clone(server.mdc);
          if (w.holdRead) { w.holdRead = false; await new Promise((r) => { w.releaseRead = r; }); }
          return { vehicles: [{ ...C.vehicles[0], mdc_current: taken }] };
        }
        const body = JSON.parse(req.body);
        const nth = w.sent.push(body);
        if (w.hold[nth]) await new Promise((r) => { w.release = r; });
        if (w.fail[nth]) throw new Error('no answer');
        const { location, mdc } = body;
        const held = own(server.mdc, location);
        const asSeen = mdc.absent ? !held : held && server.mdc[location] === mdc.from;
        const wanted = mdc.to === null ? !held : held && server.mdc[location] === mdc.to;
        if (!asSeen && !wanted) {
          throw Object.assign(new Error(location + ' was changed somewhere else since this was read'), {
            status: 409,
            detail: { conflict: true, location, mine: mdc.to, theirs: held ? server.mdc[location] : null, base: mdc.from },
          });
        }
        if (mdc.to === null) delete server.mdc[location]; else server.mdc[location] = mdc.to;
        return { ok: true };
      };
      // The redraw: every input written again from state, as vesselsHtml would.
      const redraw = () => {
        for (const el of w.inputs) {
          const max = LOCS.find(([loc]) => loc === el.dataset.loc)[1];
          el.value = String(C.vehicles[0].mdc_current?.[el.dataset.loc] ?? max);
        }
        return '';
      };
      // `w.alerts` holds what the sheet flashed as an error; a notice is marked.
      w.fns = new Function('C', 'id', 'api', 'jsonReq', 'document', 'hasKey', 'repaintHitTo', 'flash',
        'stillHere', '$', 'vesselsHtml',
        turns + src.join('\n') + '; return { patchVesselMdc, refreshVessels };')(
        C, 3, api, (method, body) => ({ method, body: JSON.stringify(body) }), doc, own,
        // The picker's labels are drawn from state: keep what it would have read.
        () => { w.picker = JSON.stringify(C.vehicles[0].mdc_current || {}); },
        (msg, isError) => { w.alerts.push(isError ? msg : '(notice) ' + msg); },
        (kind, rows) => rows, () => ({}), redraw);
      // Somebody else, in another browser: straight into what the server holds.
      w.elsewhere = (loc, v) => { if (v === undefined) delete server.mdc[loc]; else server.mdc[loc] = v; };
      // The input's own `change`: the value is on the page, then the handler runs.
      w.type = (loc, v) => { w.inputs.find((el) => el.dataset.loc === loc).value = v; return w.fns.patchVesselMdc(8, loc, v); };
      w.page = () => w.inputs.map((el) => el.value).join('/');
      w.state = () => JSON.stringify(C.vehicles[0].mdc_current || {});
      w.held = () => JSON.stringify(server.mdc);
      w.all = () => JSON.stringify({ page: w.page(), state: w.state(), stored: w.held(), sent: w.sent, alerts: w.alerts });
      return w;
    };

    if (src.every(Boolean)) {
      let w = world();
      w.type('Head', '11'); w.type('Arms', '22');
      await settle();
      check('two locations typed one straight after the other are both stored',
        w.held() === '{"Head":11,"Arms":22}' && w.state() === w.held() && w.page() === '11/22/450', w.all());
      check('and the Hit to picker is redrawn with them', w.picker === w.held(), `the picker last read ${w.picker}`);

      // The first request is still on its way when the second is typed.
      w = world({ Body: 400 });
      w.hold[1] = true;
      w.type('Head', '11'); w.type('Arms', '22');
      await settle();
      check('a second edit waits its turn while the first is still on its way',
        w.sent.length === 1 && w.held() === '{"Body":400}', w.all());
      w.release();
      await settle();
      check('and both arrive, in the order they were typed, with what was already stored',
        w.held() === '{"Body":400,"Head":11,"Arms":22}' && w.state() === w.held() && w.sent.length === 2, w.all());

      w = world();
      w.hold[1] = true;
      w.type('Head', '11'); w.type('Head', '12');
      await settle(); w.release(); await settle();
      check('one location typed twice ends on the second number',
        w.held() === '{"Head":12}' && w.state() === w.held() && w.page() === '12/180/450', w.all());

      w = world({ Head: 60 });
      w.type('Head', '');
      await settle();
      check('a blanked location is stored as undamaged', w.held() === '{}' && w.state() === '{}', w.all());

      // A request that fails.
      w = world();
      w.fail[1] = true;
      w.type('Head', '11');
      await settle();
      check('an edit that could not be sent comes back off the page, and says so',
        w.page() === '100/180/450' && w.state() === '{}' && w.held() === '{}' && w.alerts.length === 1 && w.picker === '{}',
        w.all());
      w.type('Arms', '22');
      await settle();
      check('and the next edit is sent, without the one that failed',
        w.held() === '{"Arms":22}' && w.state() === w.held() && w.page() === '100/22/450' && w.alerts.length === 1, w.all());

      w = world({ Head: 60 });
      w.fail[1] = true;
      w.type('Head', '11');
      await settle();
      check('a failed edit to a damaged location goes back to the damage it had',
        w.page() === '60/180/450' && w.state() === '{"Head":60}' && w.held() === '{"Head":60}', w.all());

      w = world({ Head: 60 });
      w.fail[1] = true;
      w.type('Head', '');
      await settle();
      check('and a failed blanking does too', w.page() === '60/180/450' && w.state() === '{"Head":60}', w.all());

      // The first fails while a second is waiting behind it.
      w = world();
      w.hold[1] = true; w.fail[1] = true;
      w.type('Head', '11'); w.type('Arms', '22');
      await settle(); w.release(); await settle();
      check('an edit waiting behind one that fails is sent without it',
        w.held() === '{"Arms":22}' && w.state() === w.held() && w.page() === '100/22/450' && w.alerts.length === 1, w.all());

      w = world();
      w.hold[1] = true; w.fail[1] = true;
      w.type('Head', '11'); w.type('Head', '12');
      await settle(); w.release(); await settle();
      check('a location typed into again is not taken back when the older request fails',
        w.held() === '{"Head":12}' && w.state() === w.held() && w.page() === '12/180/450', w.all());

      // TWO BROWSERS (reproduced on a local server, 2026-10-12: two requests
      // built from one read both answered 200 and the server kept the second
      // alone). The request is one location and the number it replaces now.
      w = world({ Head: 60 });
      w.type('Head', '50'); w.type('Arms', '22');
      await settle();
      check('an edit is sent as its one location, with the number it replaces',
        JSON.stringify(w.sent) === JSON.stringify([
          { location: 'Head', mdc: { from: 60, to: 50, absent: false } },
          { location: 'Arms', mdc: { from: null, to: 22, absent: true } }]), w.all());

      w = world();
      w.hold[1] = true;
      w.type('Head', '11'); w.type('Head', '12');
      await settle(); w.release(); await settle();
      check('a second number for one location replaces the first, not what the page was first drawn with',
        w.sent[1]?.mdc?.from === 11 && w.sent[1]?.mdc?.absent === false && w.alerts.length === 0, w.all());

      w = world({ Body: 400 });
      w.elsewhere('Arms', 150);
      w.type('Head', '11');
      await settle();
      check('a location changed elsewhere is kept when another is typed into here',
        w.held() === '{"Body":400,"Arms":150,"Head":11}' && w.alerts.length === 0, w.all());

      w = world({ Head: 60 });
      w.elsewhere('Head', 90);
      w.type('Head', '5');
      await settle();
      check('the same location changed elsewhere first is not replaced',
        w.held() === '{"Head":90}', w.all());
      check('and the page is read again, so it shows what is stored',
        w.reads === 1 && w.state() === '{"Head":90}' && w.page() === '90/180/450' && w.picker === w.held(), w.all());
      check('and the player is told once, with their number and the stored one',
        w.alerts.length === 1 && /Head/.test(w.alerts[0]) && /\b90\b/.test(w.alerts[0]) && /\b5\b/.test(w.alerts[0])
          && !/^Failed/.test(w.alerts[0]), w.all());
      w.type('Head', '5');
      await settle();
      check('typed again over what is stored now, it lands',
        w.held() === '{"Head":5}' && w.state() === w.held() && w.alerts.length === 1, w.all());

      w = world({ Head: 60 });
      w.elsewhere('Head', undefined);
      w.type('Head', '50');
      await settle();
      check('a location repaired elsewhere is not damaged again from a stale page, and the message says undamaged',
        w.held() === '{}' && w.page() === '100/180/450' && /undamaged/.test(w.alerts[0] || ''), w.all());

      w = world();
      w.elsewhere('Head', 11);
      w.type('Head', '11');
      await settle();
      check('the same number typed on both sides is not a clash',
        w.held() === '{"Head":11}' && w.alerts.length === 0 && w.reads === 0, w.all());

      // A re-read while an edit is on its way (adding or removing another
      // vessel does one) used to redraw from before the edit was stored.
      w = world();
      w.hold[1] = true;
      w.type('Head', '11');
      const reread = w.fns.refreshVessels();
      await settle();
      check('a re-read waits for a vessel edit that is on its way', w.reads === 0, w.all());
      w.release();
      await reread; await settle();
      check('and then shows it', w.reads === 1 && w.state() === '{"Head":11}' && w.page() === '11/180/450', w.all());

      w = world();
      w.holdRead = true;
      const slow = w.fns.refreshVessels();
      await settle();
      w.type('Head', '11');
      await settle();
      w.releaseRead();
      await slow; await settle();
      check('a read that an edit was typed during is taken again, not drawn',
        w.reads === 2 && w.held() === '{"Head":11}' && w.state() === w.held() && w.page() === '11/180/450', w.all());
    }
  }
}
