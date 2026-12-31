// Play mode on the sheet: the mode itself, the trackable resources it counts,
// the session log, and two people saving one character.
//
// Lifted out of rendered-ui.mjs whole on 2026-12-31.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { appDir, repoRoot, check, section, wantSection, appPath } from '../harness.mjs';
import { fixedFormulaValue } from '../../js/dice.js';
import { parseClassMarkdown } from '../../js/parser.js';
import { printCss, functionBody } from './rendered-ui.mjs';

const SECTIONS = [
  'Play mode is a mode, not a layout',
  'Trackable resources',
  'The session log',
  'Two people, one character',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  // Play mode was a second render path - renderPlay() drew the same skills, saves
  // and combat bonuses again in a 720px single column. It is a MODE on the sheet
  // now. What these pin is the shape that makes that safe, because the failure
  // would be silent: a second path that drifts from the first is exactly the bug
  // phase 3 already fixed once, when two pool widgets disagreed.
  section('Play mode is a mode, not a layout');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8');
    const css = readFileSync(join(appDir, 'styles.css'), 'utf8');

    check('there is no second render path',
      !/function renderPlay\(/.test(sheet), 'renderPlay() is back');
    check('and render() does not branch on the mode',
      !/if \(C\.playMode\) \{ \$\('app'\)\.innerHTML/.test(sheet),
      'render() dispatches to a second path again');
    check('the play layout is gone from the stylesheet',
      !/\.play-view[\s.{,]/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')),
      'a .play-view rule survives outside a comment');

    // Switching modes must not rebuild the page: a re-render replaces every
    // input, and the one thing a mode toggle must never cost is a half-typed
    // note. Same rule pickTab already follows.
    // This is the one that failed on the first Linux run, and it failed in the
    // right direction: the rest of the file contains `render()`.
    const togglePlayBody = functionBody(sheet, 'function togglePlay()');
    check('togglePlay()\'s body can be located', togglePlayBody !== null,
      'no line-initial closing brace after the signature - the check below would read the whole file');
    const toggle = togglePlayBody ?? '';
    check('toggling the mode is a class flip, not a re-render',
      !/\brender\(\)/.test(toggle) && /syncPlayChrome\(\)/.test(toggle),
      'togglePlay re-renders and will eat a half-typed note');

    // THE PRINT RULE IS WHY THE ROWS ARE NOT BUTTONS. `button` is hidden
    // outright on paper, so a skill row that BECAME a button would have
    // disappeared from the printed sheet. The control sits BESIDE the number.
    check('the roll control is a button, so a keyboard can reach it',
      /<button type="button" class="roll-btn/.test(sheet),
      'the roll control is not a button');
    check('and the rows it sits in are still rows',
      /<tr class="skill-row">/.test(sheet) && /<div class="field">/.test(sheet),
      'a row became a control and will not print');
    check('print hides everything play mode adds',
      /^\s*#play-controls, #play-roll-bar, \.roll-btn \{ display: none !important; \}/m.test(printCss(css)),
      'the print block no longer hides the play blocks');
    // A fourth column for the control moved the printed sheet - the +%/Lvl
    // column shifted 4.5pt left on every skill table. Measured, and the reason
    // the control lives INSIDE the % cell instead.
    // The sheet draws this table in more than one place, so EVERY header is
    // counted against the whole three-column row, closing tag included: one
    // match anywhere let a single table gain a column unseen.
    const countIn = (re) => (sheet.match(re) || []).length;
    const skillHeads = countIn(/<th>Skill<\/th>/g);
    const threeWide = countIn(/<tr class="skill-head">\s*<th>Skill<\/th><th class="num">\+%\/Lvl<\/th><th class="num">%<\/th>\s*<\/tr>/g);
    check('the skill table gained no column for the control',
      !/roll-col/.test(sheet) && skillHeads >= 2 && threeWide === skillHeads,
      `the roll control took a table column again and will move the printout: ${threeWide} of ${skillHeads} skill headers have the three columns`);
    const skillNotes = countIn(/<tr class="skill-note/g);
    const spanThree = countIn(/<tr class="skill-note"><td colspan="3">/g);
    check('so the skill note still spans exactly three',
      skillNotes >= 2 && spanThree === skillNotes,
      `the note colspan no longer matches the table: ${spanThree} of ${skillNotes} note rows span three`);

    check('the mode is what reveals the play blocks',
      /body:not\(\.play-mode\) #play-controls,[\s\S]{0,80}?#play-roll-bar \{ display: none; \}/.test(css),
      'the play blocks are not gated on body.play-mode');
    check('and the roll controls',
      /body\.play-mode \.roll-btn \{ display: inline-flex/.test(css),
      'the roll controls are not gated on body.play-mode');

    // THE BARE PERCENTILE. Every other d100 on this sheet is a skill's own
    // percentage, so both the roll bar and the session-log note could assume a
    // target and read `r.target` straight into a string. The roll a G.M. asks
    // for by name has none, and one shared branch prints `vs null%` in the bar
    // and `vs null% — fail` in the log - a verdict against a target nobody set,
    // written into the character's permanent record.
    //
    // Four things, and the last two are the ones that would go quiet: the
    // control exists, it rolls with no target, BOTH readers handle the null,
    // and the button is inside #play-controls rather than loose in the sheet,
    // which is what keeps it off paper and out of sheet mode without a rule of
    // its own.
    const rollNoteBody = functionBody(sheet, 'function rollNote(');
    const rollBarBody = functionBody(sheet, 'function rollBarHtml()');
    // One roll as the bar draws it. UI-AUDIT F44 split the bar into the latest
    // line plus a history of ten, so the per-roll rendering - and the null
    // target it must read - moved out of rollBarHtml into this.
    const rollLineBody = functionBody(sheet, 'function rollLineHtml(');
    const recordRollBody = functionBody(sheet, 'function recordRoll(');
    const playControlsBody = functionBody(sheet, 'function playControlsHtml(');
    const playActionsBody = functionBody(sheet, 'function playActionsHtml(');
    check('all six bodies the percentile checks read can be located',
      rollNoteBody !== null && rollBarBody !== null && rollLineBody !== null
      && recordRollBody !== null && playControlsBody !== null && playActionsBody !== null,
      'a signature moved - the checks below would read the whole file and pass vacuously');
    check('the sheet can roll a bare percentile',
      /function rollPercentile\(\)/.test(sheet),
      'rollPercentile is gone');
    check('and it rolls with no target and no verdict',
      /recordRoll\('percentile', 'Percentile', \{ die: 100, roll, target: null, ok: null \}\)/.test(sheet),
      'the bare percentile acquired a target, which is a verdict nobody rolled');
    check('the roll bar reads the null target rather than printing it',
      /r\.target == null/.test(rollLineBody ?? ''),
      'the roll bar will show "vs null%"');
    check('and so does the note that reaches the session log',
      /r\.target == null/.test(rollNoteBody ?? ''),
      'a percentile will be logged as "vs null% — fail"');
    check('a percentile is persisted like every other roll',
      /kind === 'percentile'/.test(recordRollBody ?? ''),
      'the percentile never reaches the session log');
    // It moved out of #play-controls and into the fixed bar (P5e), so the
    // containment this asserted is no longer where it lives. What the check was
    // FOR is unchanged and is asserted directly instead: whichever block holds
    // it, print must hide that block. Both are named in the same print rule,
    // pinned above as 'print hides everything play mode adds', so the button
    // cannot reach paper from either.
    check('the percentile lives in the bar that never scrolls away',
      /rollPercentile\(\)/.test(playActionsBody ?? '')
      && !/rollPercentile\(\)/.test(playControlsBody ?? ''),
      'the percentile is back up the page with the things that scroll off');

    // SHIPPED BROKEN ONCE. .skill-table is `table-layout: fixed` with its last
    // numeric column pinned at 40px, so a 44px control in that cell does not
    // widen it - it hangs out of the table and the box's overflow-x cuts it in
    // half. It reached production looking like that. These two facts are only a
    // bug TOGETHER, so both are pinned together: if the fixed layout or the 40px
    // pin ever goes, this check should be revisited rather than deleted.
    check('the skills table is still fixed-layout with a pinned last column',
      /\.skill-table \{ table-layout: fixed/.test(css)
      && /\.skill-table th\.num:last-child, \.skill-table td\.num:last-child \{ width: 40px; \}/.test(css),
      'the assumption behind the play-mode column width changed');
    check('so play mode widens it to fit the control',
      /body\.play-mode \.skill-table th\.num:last-child,[\s\S]{0,90}?td\.num:last-child \{ width: 92px; \}/.test(css),
      'the roll control will be clipped by the pinned 40px column again');
  }

  // ---------- Trackable resources ----------
  // A countable thing a class hands out that is not a pool, a skill or a power.
  // It is a FRONTMATTER KEY, not a database column: the markdown is the class,
  // and a column populated at runtime would be class data the repo cannot
  // rebuild - which is the one thing drift-check and repo-vs-live exist to
  // assert. See CHANGE-PLAN.md phase 8, which specified the column.
  section('Trackable resources');
  {
    const layout = readFileSync(join(appDir, 'js', 'sheet-layout.js'), 'utf8');
    const sheet = readFileSync(appPath('sheet.js'), 'utf8');
    const fmDoc = readFileSync(join(repoRoot, '.claude', 'skills', 'class-import',
      'reference', 'frontmatter.md'), 'utf8');

    // The frontmatter parser already carried a list of maps; nothing about it
    // needed changing, which is most of why this shape was chosen.
    const md = [
      '---', 'id: probe-tr', 'name: Probe', 'system: rifts',
      'source_book: Test', 'category: occ',
      'trackable_resources:',
      '  - key: uppers',
      '    label: Juicer Uppers',
      '    max: 3',
      '    reset_on: day',
      '---', '', '## Lore', 'x', '',
    ].join('\n');
    const parsed = parseClassMarkdown(md);
    check('a class may declare trackable resources in frontmatter',
      parsed.ok && Array.isArray(parsed.data.trackable_resources),
      `errors: ${parsed.errors.join('; ')}`);
    check('and the values keep their types',
      parsed.data?.trackable_resources?.[0]?.max === 3,
      'max came back as something other than the number 3');
    check('declaring one is not a validation error',
      parsed.errors.length === 0 && parsed.warnings.length === 0,
      `errors: ${parsed.errors.join('; ')} warnings: ${parsed.warnings.join('; ')}`);

    // The renderer lives with the other markup helpers, not in the data file.
    check('the renderer is in the presentation module',
      /const trackableRows = /.test(layout), 'trackableRows is not in sheet-layout.js');
    check('and sheet.js does not define its own',
      !/const trackableRows = /.test(sheet), 'trackableRows has drifted into sheet.js');

    // THE DEFAULT IS NOTHING. Every class in the catalogue is in this state.
    // The argument is deliberately loose - it went from `cls.trackable_resources`
    // to a resolved copy of it and the guard is what this pins, not the
    // expression feeding it.
    check('a class that declares none gets no box',
      /const rows = trackableRows\([^;]*cls\.trackable_resources[^;]*\);[\s\S]{0,200}?rows \? box\(/.test(sheet),
      'the box renders even when the class declares nothing');

    // ---- max_formula resolution -------------------------------------------
    // A formula that cannot vary becomes a number; one with a die in it does
    // NOT, because a resource has nowhere to store a roll and re-rolling on
    // every render would move the character's capacity.
    check('an attribute expression resolves to a number',
      fixedFormulaValue('PE', { PE: 14 }) === 14,
      `PE with P.E. 14 came back as ${fixedFormulaValue('PE', { PE: 14 })}`);
    check('and so does one the book multiplies',
      fixedFormulaValue('P.E. x 2', { PE: 14 }) === 28,
      `got ${fixedFormulaValue('P.E. x 2', { PE: 14 })}`);
    check('a plain number resolves to itself',
      fixedFormulaValue('3', {}) === 3);
    check('ANYTHING WITH A DIE IN IT DOES NOT RESOLVE',
      fixedFormulaValue('1D4+ME', { ME: 12 }) === null
      && fixedFormulaValue('2d6', {}) === null,
      'a dice formula resolved, so the max moves on every render');
    check('an unreadable formula does not resolve either',
      fixedFormulaValue('whatever the GM says', {}) === null);
    check('an attribute the character does not have does not resolve',
      fixedFormulaValue('PE', {}) === null,
      'resolved a formula against an absent attribute');

    // The resolution happens in sheet.js, because sheet-layout.js reads no
    // character state and passing the character in would end that. The `(` is
    // load-bearing: sheet-layout.js NAMES fixedFormulaValue in the comment that
    // explains why it does not evaluate formulas, so a bare name match fails on
    // the documentation of the very property it is checking.
    check('sheet.js resolves the formula, not the markup helper',
      /function resolvedResources\(/.test(sheet)
      && !/fixedFormulaValue\(/.test(layout),
      'formula resolution has drifted into sheet-layout.js');
    check('and dice.js exposes it to the classic scripts',
      /globalThis\.diceRoll = \{[^}]*fixedFormulaValue/.test(
        readFileSync(join(appDir, 'js', 'dice.js'), 'utf8')),
      'sheet.js is a classic script and cannot import the module directly');

    check('the box has a stable hook and a column',
      /resources: 'a',/.test(layout), 'the resources box has no column and will flow anywhere');

    // Documented where classes are authored, which is the class-import skill.
    check('the key is documented for the people who write classes',
      /^## Trackable resources/m.test(fmDoc), 'frontmatter.md does not mention it');
    check('omitted and empty are distinguished in the docs',
      /Omitted and empty are different/.test(fmDoc),
      'nothing says what an empty list means');
    // The stock example is not in any imported Juicer, and this is the repo that
    // has a reconciliation pass specifically to stop remembered numbers landing
    // in the catalogue.
    check('and the docs warn against filling it from memory',
      /comes from the book/i.test(fmDoc) && /uppers/i.test(fmDoc),
      'nothing warns that the famous example is not in the imported text');
  }

  // ---------- The session log ----------
  // What the sheet recorded, beside the journal, which is what a person wrote.
  // Two separate boxes because they are two kinds of thing: one is a machine's
  // account and cannot be edited, the other is prose and can.
  section('The session log');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8');
    const layout = readFileSync(join(appDir, 'js', 'sheet-layout.js'), 'utf8');
    const css = readFileSync(join(appDir, 'styles.css'), 'utf8');

    check('the sheet has a session log box',
      /box\('Session log'/.test(sheet), 'the session log box is gone');
    check('and it sits in the prose column beside the journal',
      /'session-log': 'c',/.test(layout), 'the session log has no column');

    // LAZY. The sheet already makes four requests before it can draw, and the log
    // is the one thing most sessions never open. Paying for it every time to
    // serve the times it is wanted is the wrong way round.
    check('it loads on first open, not at render',
      /<details[^>]*id="log-details"[^>]*ontoggle="loadLog\(\)"/.test(sheet),
      'the log is not wired to open lazily');
    // render()'s own body, to its closing brace: the old regex ran from
    // render() to any later `events?limit`, so a render() that called
    // loadLog() stayed green (2026-10-22).
    const renderAt = sheet.indexOf('function render() {');
    const renderBody = renderAt < 0 ? '' : sheet.slice(renderAt, sheet.indexOf('\n}', renderAt));
    // (`loadLog();` the statement; the lazy `ontoggle="loadLog()"` markup the
    // check above pins is written by render() and is not a fetch.)
    check('and render() does not fetch events',
      renderAt >= 0 && !/events\?limit|loadLog\(\);/.test(renderBody),
      'render() has moved, or the sheet fetches the event log at render');
    // WRITTEN FROM A LIVE BUG (reproduced on a local server, 2026-10-11). "Has
    // it loaded" was one flag for the page, and render() draws a NEW, closed
    // box. So after any redraw the flag still said loaded: opening the log
    // showed "Opening this loads the log." and fetched nothing, until it was
    // closed and opened a second time.
    //
    // RUN, not matched: loadLog over a stand-in page that is redrawn the way
    // render() redraws it, and a stand-in server whose answers can be held.
    {
      const lf = sheet.replace(/\r\n/g, '\n');
      const flag = (/^let logLoaded = .*;$/m.exec(lf) || [''])[0];
      const from = lf.indexOf('\nasync function loadLog() {'), to = lf.indexOf('\n}\n', from);
      const src = from < 0 || to < 0 ? null : lf.slice(from, to + 2);
      check('the log loader and what it remembers can be located', !!src && !!flag,
        'loadLog or its flag moved - nothing below would run');
      if (src && flag) {
        const settle = () => new Promise((r) => setImmediate(r));
        const page = {};
        // What render() does to the box: a new <details>, closed, and its placeholder.
        const redraw = () => {
          page['log-details'] = { open: false };
          page['log-body'] = { innerHTML: 'Opening this loads the log.' };
          return page['log-details'];
        };
        const net = { calls: 0, fail: false, held: null };
        const api = () => {
          net.calls += 1;
          return new Promise((res, rej) => {
            const answer = () => (net.fail ? rej(new Error('offline'))
              : res({ events: [{ kind: 'roll', payload: { note: 'Strike 14' }, created_at: '2026-10-11 12:00:00' }] }));
            if (net.held) net.held.push(answer); else answer();
          });
        };
        const loadLog = new Function('$', 'api', 'id', 'escHtml', flag + src + '; return loadLog;')(
          (elId) => page[elId] || null, api, 3, String);
        const shown = () => (/Strike 14/.test(page['log-body'].innerHTML) ? 'the log'
          : page['log-body'].innerHTML.replace(/<[^>]+>/g, '').trim());
        const state = () => JSON.stringify({ shown: shown(), calls: net.calls });

        let d = redraw();
        d.open = true; await loadLog();
        check('opening it loads the log', shown() === 'the log' && net.calls === 1, state());
        await loadLog();
        check('it fetches once, not on every toggle of an open box', net.calls === 1, state());

        d = redraw();
        d.open = true; await loadLog();
        check('opened again after a redraw, it loads again', shown() === 'the log' && net.calls === 2, state());

        d.open = false; await loadLog();
        d.open = true; await loadLog();
        check('closing forgets the load, so the next opening shows what happened since',
          shown() === 'the log' && net.calls === 3, state());

        d = redraw();
        net.fail = true;
        d.open = true; await loadLog();
        const failed = shown();
        net.fail = false;
        await loadLog();
        check('but a failed load stays retryable',
          /^Could not load/.test(failed) && shown() === 'the log', JSON.stringify({ failed, then: shown() }));

        // A load still in the air when the page is redrawn belongs to the old
        // box. Its failure must not unmark the new one, which loaded.
        const before = redraw();
        net.held = [];
        before.open = true; const stale = loadLog();
        const waiting = net.held; net.held = null;
        d = redraw();
        d.open = true; await loadLog();
        const fresh = shown(), afterOpen = net.calls;
        net.fail = true; waiting.forEach((answer) => answer()); await stale; await settle();
        net.fail = false;
        await loadLog();
        check('a load the redraw left behind cannot touch the box drawn since',
          fresh === 'the log' && shown() === 'the log' && net.calls === afterOpen,
          JSON.stringify({ fresh, shown: shown(), afterOpen, calls: net.calls }));
      }
    }

    // WRITTEN FROM A LIVE BUG (reproduced on a local server, 2026-10-19). The
    // recap posted its journal entry first and the 'recap' marker second. When
    // the marker failed, the entry stood, the sheet said "Recap failed", and the
    // next End session counted the same events again: two identical entries.
    // The marker goes first now (Nate, 2026-10-19). A failed marker writes no
    // entry; a failed entry after a good marker loses that one recap and says so.
    //
    // RUN, not matched: endSession over a stand-in server that can refuse the
    // marker or the entry.
    {
      const lf = sheet.replace(/\r\n/g, '\n');
      const from = lf.indexOf('\nasync function endSession() {'), to = lf.indexOf('\n}\n', from);
      const src = from < 0 || to < 0 ? null : lf.slice(from, to + 2);
      check('the end-of-session recap can be located', !!src, 'endSession moved - nothing below would run');
      if (src) {
        const run = async ({ refuse = null, server }) => {
          const alerts = [];
          const api = async (path, req) => {
            if (!req) return { events: server.events.map((e) => ({ ...e })) };
            if (path === 'journal') {
              if (refuse === 'journal') throw new Error('refused');
              server.journal.push(req.body.body);
              return { id: server.journal.length };
            }
            throw new Error('unexpected request ' + path);
          };
          const postEvent = async (kind, note) => {
            if (refuse === kind) throw new Error('refused');
            server.events.push({ id: server.events.length + 1, kind, payload: { note } });
            return { ok: true };
          };
          // `alerts` is what the sheet flashed as an error; a notice is marked.
          const endSession = new Function('api', 'postEvent', 'jsonReq', 'id', 'C', 'confirmDialog', 'flash',
            'recordRoll', 'resetMelee', src + '; return endSession;')(
            api, postEvent, (method, body) => ({ method, body }), '7', { meleeAttacks: 2 },
            async () => true, (m, isError) => alerts.push(isError ? m : '(notice) ' + m), () => {}, () => {});
          await endSession();
          return alerts;
        };
        const twoRolls = () => ({ journal: [], events: [
          { id: 1, kind: 'roll', payload: { note: 'Strike 14' } },
          { id: 2, kind: 'roll', payload: { note: 'Parry 9' } },
        ] });

        const s = twoRolls();
        const first = await run({ refuse: 'recap', server: s });
        await run({ server: s });
        check('a recap whose marker failed, then retried, is in the journal once',
          s.journal.length === 1 && first.length === 1
          && s.events.filter((e) => e.kind === 'recap').length === 1,
          JSON.stringify({ entries: s.journal.length, alerts: first, events: s.events.map((e) => e.kind) }));

        const t = twoRolls();
        const lost = await run({ refuse: 'journal', server: t });
        check('a failed journal post after a good marker says the recap was not saved',
          t.journal.length === 0 && t.events.some((e) => e.kind === 'recap')
          && lost.length === 1 && /not saved/i.test(lost[0]),
          JSON.stringify({ entries: t.journal.length, alerts: lost, events: t.events.map((e) => e.kind) }));
      }
    }

    // An undone event is part of the account, not removed from it.
    check('an undone event is shown struck through rather than hidden',
      /log-row\.undone \.log-note \{ text-decoration: line-through/.test(css)
      && /e\.undone_at \? ' undone' : ''/.test(sheet),
      'undone events vanish from the log');

    // Phase 7 asked for this and could not add it: the class did not exist yet.
    const print = printCss(css);
    check('a machine-written log does not print',
      /\.box\[data-box="session-log"\] \{ display: none !important; \}/.test(print),
      'the event log prints on the character sheet');
  }

  // ---------- Two people, one character ----------
  // PATCH used to be `UPDATE characters SET ... WHERE id = ?` with no version
  // check: a player and a G.M. at the same table, or one person in two tabs,
  // overwrote each other silently with last write winning. The draft had the
  // same problem and already solved it; this is the same guard.
  section('Two people, one character');
  {
    const src = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator',
      'characters', '[id].js'), 'utf8');
    const sheet = readFileSync(appPath('sheet.js'), 'utf8');

    check('a caller may say which version it is changing',
      /body\.expect_updated_at/.test(src), 'the PATCH takes no expected version');

    // Guarded IN THE WHERE. Reading the row and then writing leaves exactly the
    // gap this exists to close.
    check('the guard is in the WHERE, not a read followed by a write',
      /AND updated_at = \?/.test(src), 'the version check is not part of the statement');
    check('and it only applies when a version was claimed',
      /\$\{expected \? ' AND updated_at = \?' : ''\}/.test(src),
      'every existing caller breaks, or none of them is guarded');

    check('a refused write says so, and says what is there now',
      /conflict: true,/.test(src) && /current_updated_at/.test(src),
      'a conflict cannot be told apart from a failure');
    check('a missing character is a 404, not a conflict',
      /if \(!current\) return json\(\{ error: 'Character not found' \}, 404\);/.test(src),
      'a deleted character reports as an edit conflict');
    check('a successful write returns the new version',
      /return json\(\{ ok: true, updated_at:/.test(src),
      'a caller must re-read the character to make a second guarded write');

    // The sheet's autosave is the write most likely to clobber someone: it runs
    // unasked, every time a field is left alone for a moment (UI-AUDIT F38).
    // These pinned the Save button's shape until F38 removed it; they pin the
    // INTENT now - version sent, typing never reloaded over, choice offered.
    check('the sheet sends the version it loaded',
      /expect_updated_at: C\.data\.updated_at/.test(sheet),
      'autosave overwrites blindly');
    check('and asks before throwing away what is on screen',
      /err\.status === 409 && err\.detail\?\.conflict/.test(sheet)
        && /Keep mine/.test(sheet) && /Use theirs/.test(sheet),
      'a conflict either reloads over the typing or reports as a generic failure');
    // Every play event moves updated_at and the sheet never learns the new value
    // from one, so a guard judged on the version alone refuses the tab's own
    // saves after any damage. Judged per field against what editing began from.
    check('and a refusal caused only by its own tab retries instead of asking',
      /keys\.filter\(\(k\) => !sameValue\(fresh\[k\], AS\.base\[k\]\)\)/.test(sheet),
      'every pool change in play mode makes the next autosave a false conflict');
  }
}
