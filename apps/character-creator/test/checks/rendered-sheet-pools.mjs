// The sheet's pools: one widget in both modes, the pool a power spends, and the
// maximum a permanent P.P.E. spend leaves.
//
// Lifted out of rendered-ui.mjs whole on 2026-12-31.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { appDir, check, section, wantSection, appPath } from '../harness.mjs';
import { functionBody } from './rendered-ui.mjs';

const SECTIONS = [
  'One pool widget, both modes',
  'A power spends the pool its button says it spends',
  'A permanent P.P.E. spend lowers the maximum wherever it is shown',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  // ---------- One pool widget, both modes ----------
  // The sheet and play mode used to draw pools from two separate code paths:
  // .vital with an input, and .play-pool with its own +/- buttons, at two sizes.
  // They are one component now, and these checks pin the parts of that contract
  // that fail SILENTLY - each of them is something no other test in this file
  // would notice.
  //
  // The load-bearing one is the value being two nodes. Seven mutation paths
  // write a pool by id with .textContent - adjustPool, take-damage and its
  // rollback, undo, rest and its rollback, and spending a power. .textContent
  // does nothing to an <input>, so if the widget ever collapses to a single
  // input every one of those becomes a no-op: the number sits still while the
  // data underneath changes correctly, and the sheet still saves the right
  // value. Nothing on screen says anything is wrong.
  section('One pool widget, both modes');
  {
    // The sheet's presentation lives in js/sheet-layout.js and its data logic
    // in sheet.js. This contract spans both, so both are read.
    const src = readFileSync(appPath('sheet.js'), 'utf8')
      + readFileSync(join(appDir, 'js', 'sheet-layout.js'), 'utf8');
    const css = readFileSync(join(appDir, 'styles.css'), 'utf8');

    check('there is a single pool component',
      /function poolCard\(/.test(src), 'poolCard() is gone');

    // This used to read `callers >= 3` - the definition plus TWO render paths,
    // which was the phase-3 property. There is one render path now, so the
    // stronger statement is exactly one caller, and an extra one means a second
    // path has grown back.
    const callers = [...src.matchAll(/poolCard\(/g)].length;
    check('the one render path is its only caller', callers === 2,
      `poolCard appears ${callers} times; expected its definition plus ONE caller`);
    // WHAT THIS PINS IS THE LAST TWO ARGUMENTS - `w, true`, the steppers - and not
    // the shape of the ones before them. It used to match the whole call
    // literally, `c[key + '_max']` included, so it failed the day the maximum
    // started coming from `poolMax(c, key)` (migration 065, BOOK-INGEST-AUDIT
    // F101) - a change to where the number comes from, which is not what this
    // check is about. The message below was always the real subject.
    // `[,)]` because a trailing argument may follow: the Chi card's note.
    check('and it is asked for steppers, which CSS then gates',
      /poolCard\(key, label,[\s\S]*?, w, true[,)]/.test(src),
      'the sheet no longer renders the steppers play mode reveals');

    const poolCardBody = functionBody(src, 'function poolCard(');
    check('poolCard()\'s body can be located', poolCardBody !== null,
      'no line-initial closing brace after the signature - the checks below would read the whole file');
    const body = poolCardBody ?? '';

    check('the widget renders the input the sheet saves through',
      body.includes('id="stat-${key}"'), 'saveSheet() reads $(\'stat-\' + key)');
    check('and the <b> the seven mutation paths write to',
      body.includes('id="play-cur-${key}"'),
      'adjustPool, damage, undo, rest and power spend all target play-cur-<key>');

    // Both nodes, in one element. A widget carrying only one of them would pass
    // the two checks above if the ids were merely present somewhere in the file.
    check('both live in the same .val, so neither can drift out of the widget',
      /class="val">[^\n]*id="stat-\$\{key\}"[^\n]*id="play-cur-\$\{key\}"/.test(body),
      'the input and the <b> are no longer siblings in .val');

    // Every path that changes a pool paints through ONE function. Writing the
    // number by hand was enough while the widget was only a number; it now
    // carries a bar and a low tone, and a half-update leaves the bar at its
    // render-time width - H.P. at 4 of 14 drew a full bar until a mode toggle
    // forced a re-render. Play mode never re-renders, so that bar stayed wrong
    // for the whole session.
    check('there is one function that paints a pool',
      /function paintPool\(/.test(src), 'paintPool() is gone');
    const painters = [...src.matchAll(/paintPool\(/g)].length;
    check('and all seven mutation paths go through it', painters >= 8,
      `found ${painters}; expected its definition plus seven call sites`);
    // The guard matters most here. When this slice silently became the rest of
    // the file, `src.replace(painter, '')` below deleted nearly all of it and
    // the bypass check passed while reading almost nothing.
    const paintPoolBody = functionBody(src, 'function paintPool(');
    check('paintPool()\'s body can be located', paintPoolBody !== null,
      'no line-initial closing brace after the signature - the bypass check below would read almost nothing');
    const painter = paintPoolBody ?? '';
    check('it repaints the bar, not just the number',
      painter.includes("querySelector('.bar > i')"), 'paintPool leaves the bar stale');
    check('and the low tone',
      /classList\.toggle\('low'/.test(painter), 'paintPool leaves the low class stale');
    // paintPool itself is the one legitimate writer, so it is cut out before
    // asking whether anything else still sets the number by hand.
    const elsewhere = src.replace(painter, '');
    check('no pool write bypasses it',
      !elsewhere.includes("$('play-cur-'"),
      'a mutation path still reaches for the pool node directly');

    check('the retired widget is gone from the markup',
      !/class="play-pool"|pp-val|pp-label|pp-btns/.test(src),
      'something still emits .play-pool');
    check('and from the stylesheet',
      !/^\.play-pool[\s.{]/m.test(css), 'styles.css still styles .play-pool');

    // Print hides every input outright, so the <b> is the only thing that can
    // carry a pool value onto paper. That rule, and the one hiding the bar and
    // steppers, are pinned in 'The printed sheet' below, against the print
    // block alone.

    // Mode is decided in CSS, not by rendering two different widgets.
    check('sheet mode shows the input and hides the <b>',
      /\.vital \.val b \{ display: none; \}/.test(css), 'the <b> is not hidden by default');
    check('play mode swaps them',
      /body\.play-mode \.vital \.val input \{ display: none; \}/.test(css)
      && /body\.play-mode \.vital \.val b \{ display: inline; \}/.test(css),
      'body.play-mode no longer swaps the two value nodes');
    check('and steppers are gated on play mode in CSS, not just on a flag',
      /\.vital \.steppers \{ display: none; \}/.test(css)
      && /body\.play-mode \.vital \.steppers \{/.test(css),
      'a sheet-mode render could leak steppers');

    // Every pool has a tone, or --tone falls back and the bar goes grey.
    const tones = src.slice(src.indexOf('const POOL_TONES'), src.indexOf('};', src.indexOf('const POOL_TONES')));
    const pools = src.slice(src.indexOf('const POOLS ='), src.indexOf('];', src.indexOf('const POOLS =')));
    const poolKeys = [...pools.matchAll(/\['([a-z]+)',/g)].map((m) => m[1]);
    // An empty list has no pool without a tone, so the read is pinned by name.
    const unread = ['hp', 'sdc', 'mdc', 'ppe', 'isp'].filter((k) => !poolKeys.includes(k));
    check('the five pools the sheet declares are read out of POOLS', unread.length === 0,
      `not found in sheet.js's POOLS: ${unread.join(', ')}`);
    const missingTone = poolKeys.filter((k) => !new RegExp(`\\b${k}:`).test(tones));
    check('every pool in POOLS has a tone', missingTone.length === 0,
      `no --tone for: ${missingTone.join(', ')}`);
    check('and every tone is a token, not a hex',
      !/#[0-9a-fA-F]{3,8}/.test(tones), 'a pool tone hardcodes a colour');
  }

  // A POWER'S POOL IS DECIDED IN ONE PLACE, and the render path and the spend path
  // both use it.
  //
  // They used to answer the question separately, and disagreed. The row renderer
  // put `data-pool="ppe"` on a Talent's use button, so it enabled and disabled off
  // P.P.E.; `usePower` carried its own copy - `p.type === 'spell' ? 'ppe' : 'isp'`
  // - which sent every non-spell to I.S.P. Pressed on a real sheet, the button
  // spent NOTHING: a Nightbane has no `isp_current`, so the function returned early
  // on a null pool, with P.P.E. unchanged and no message. BOOK-INGEST-AUDIT F76's
  // outcome note had reported it working, from seeing it render and enable.
  section('A power spends the pool its button says it spends');
  {
    const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
    const defs = (sheetSrc.match(/function powerPool\(/g) || []).length;
    check('one function decides which pool a power spends', defs === 1, `defined ${defs} times`);
    const use = sheetSrc.slice(sheetSrc.indexOf('async function usePower('),
      sheetSrc.indexOf('async function usePower(') + 900);
    check('and the spend path reads it', /powerPool\(p\)/.test(use), use.slice(0, 200));
    // THE SHAPE THAT WAS WRONG, named so it cannot come back under another name.
    // Any ternary choosing between the two pool strings is a second answer to the
    // question powerPool exists to answer once.
    //
    // Line comments are stripped first. The comment above powerPool quotes the old
    // line on purpose - it is the record of what went wrong - and scanning the raw
    // source counted that quotation as a second rule, which is the check failing
    // on its own explanation. Found by running it, not predicted.
    const code = sheetSrc.replace(/\/\/.*$/gm, '');
    const second = [...code.matchAll(/\?\s*'ppe'\s*:\s*'isp'|\?\s*'isp'\s*:\s*'ppe'/g)];
    check('and nothing else in the sheet decides it with its own ternary', second.length === 0,
      `${second.length} other ternary choosing between ppe and isp`);
  }

  // A PERMANENT P.P.E. SPEND LOWERS THE MAXIMUM EVERYWHERE THE MAXIMUM IS SHOWN.
  //
  // Migration 065 records P.P.E. burned out of the base as `ppe_base_spent` and
  // leaves `ppe_max` as the ROLLED value, so the validator and the level-up and
  // re-roll paths that read or rewrite `ppe_max` cannot refuse or erase the spend.
  // The cost of that design is that every reader wanting the maximum a character
  // can actually FILL has to subtract. Three readers on the sheet did not, and
  // each is pinned here; the server's PATCH clamp is pinned beside them.
  // BOOK-INGEST-AUDIT F101.
  section('A permanent P.P.E. spend lowers the maximum wherever it is shown');
  {
    const layoutSrc = readFileSync(join(appDir, 'js', 'sheet-layout.js'), 'utf8');
    // The file hangs its exports on the global it is handed, so it can RUN here.
    const g = {};
    new Function(`return (globalThis) => { ${layoutSrc} }`)()(g);
    const { poolMax } = g.sheetLayout;
    check('sheet-layout exposes poolMax', typeof poolMax === 'function');
    // GUARDED, so a missing function FAILS the check above rather than throwing
    // on the next line and taking the rest of the suite down with it. Found by
    // running this against the code before poolMax existed: it crashed Node.
    const pm = typeof poolMax === 'function' ? poolMax : () => Symbol('missing');
    check('P.P.E. subtracts the permanent spend', pm({ ppe_max: 13, ppe_base_spent: 5 }, 'ppe') === 8);
    check('and a character who has spent nothing is unchanged', pm({ ppe_max: 13 }, 'ppe') === 13
      && pm({ ppe_max: 13, ppe_base_spent: 0 }, 'ppe') === 13);
    check('and it never goes below zero', pm({ ppe_max: 4, ppe_base_spent: 10 }, 'ppe') === 0);
    check('no other pool is touched by a P.P.E. spend',
      pm({ isp_max: 30, ppe_base_spent: 5 }, 'isp') === 30
      && pm({ hp_max: 20, ppe_base_spent: 5 }, 'hp') === 20);
    check('and an absent maximum stays absent rather than becoming a number',
      pm({ ppe_base_spent: 5 }, 'ppe') === undefined);

    // The three readers. Each used to read `_max` straight off the data.
    const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
    const paint = layoutSrc.slice(layoutSrc.indexOf('function paintPool('), layoutSrc.indexOf('function paintPool(') + 200);
    check('the live repaint reads the effective maximum', /poolMax\(data, key\)/.test(paint), paint);
    // `pd` is poolData() - the character, or it with a second form's pools (F74).
    check('the first render reads it', /poolCard\(key, label,[^;]*poolMax\((c|pd), key\)/.test(sheetSrc));
    const rest = sheetSrc.slice(sheetSrc.indexOf('function restPreview('), sheetSrc.indexOf('function updateRestPreview('));
    // `pd` again: a second form active rests its own pools to its own maxima.
    check('and the rest-recovery preview reads it, so resting cannot preview a refill past it',
      /poolMax\(C\.data, key\)/.test(rest) || /const pd = poolData\(\);[\s\S]*poolMax\(pd, key\)/.test(rest), rest.slice(0, 300));

    // A FOURTH reader, found later: the mirror of a typed write into the page's
    // own copy. RUN against the real poolMax, because the three above were
    // pinned as text and this one sat beside them reading the rolled maximum
    // the whole time.
    const mirrorAt = sheetSrc.indexOf('function applyToData(');
    const mirrorEnd = mirrorAt < 0 ? -1 : sheetSrc.slice(mirrorAt).search(/\r?\n\}/);
    check('the typed-write mirror can be located', mirrorEnd > 0, 'function applyToData( moved');
    const mirror = (data, vals) => {
      const C = { data: { ...data } };
      try {
        new Function('C', 'poolMax',
          sheetSrc.slice(mirrorAt, mirrorAt + mirrorEnd) + '\n}\nreturn applyToData;')(C, pm)(vals);
      } catch (e) { return { threw: e.message }; }
      return C.data;
    };
    // What the PATCH stores: the clamp itself, cut out of the route and run
    // against the row the route would have read. Until 2026-10-22 this was a
    // copy of the clamp written here, which agreed with the page whatever the
    // route did.
    const idSrc = readFileSync(join(appDir, '..', '..', 'functions', 'api', 'character-creator',
      'characters', '[id].js'), 'utf8');
    // The slice runs from the first statement of the clamp to the `sets.push`
    // that stores the result, cut back to its last `;` so the braces closing
    // the block and the loop are left out. (The clamp's last line also occurs
    // in the bulk route below, so it cannot be the end marker.)
    const CLAMP_START = "let max = current?.[field.replace('_current', '_max')];";
    const clampAt = idSrc.indexOf(CLAMP_START);
    const clampStop = clampAt < 0 ? -1 : idSrc.indexOf('sets.push(', clampAt);
    check('the PATCH clamp can be located', clampAt >= 0 && clampStop > clampAt, 'the clamp in [id].js moved');
    const clampBody = clampStop > clampAt ? idSrc.slice(clampAt, clampStop) : '';
    const clampSrc = clampBody.slice(0, clampBody.lastIndexOf(';') + 1);
    const serverStores = (current, key, v) => {
      try { return new Function('current', 'field', 'v', clampSrc + '\nreturn v;')(current, key + '_current', v); }
      catch (e) { return 'threw ' + e.message; }
    };
    const burned = { ppe_max: 30, ppe_base_spent: 10, ppe_current: 5, isp_max: 40, isp_current: 1, hp_current: 3 };
    check('P.P.E. typed back up to the rolled maximum is held at what is left of it',
      mirror(burned, { ppe_current: 30 }).ppe_current === 20, JSON.stringify(mirror(burned, { ppe_current: 30 })));
    const cases = [['ppe', 30], ['ppe', 20], ['ppe', 7], ['ppe', -4], ['isp', 99], ['isp', 12], ['hp', 500]];
    const shows = ([key, v]) => mirror(burned, { [key + '_current']: v })[key + '_current'];
    const off = cases.filter((c) => shows(c) !== serverStores(burned, c[0], c[1]));
    check('and for every pool the page then shows what the server stored', off.length === 0,
      off.map((c) => c[0] + ' ' + c[1] + ': page ' + shows(c) + ', server ' + serverStores(burned, c[0], c[1])).join(' | '));
    check('anything that is not a pool is copied as it is',
      mirror(burned, { notes: 'x' }).notes === 'x' && mirror(burned, { ppe_current: null }).ppe_current === null);

    // And the server, which is what actually stops a refill past the spend.
    check('the PATCH clamp reads the spend', /SELECT[^']*ppe_base_spent[^']*FROM characters/.test(idSrc));
    check('and subtracts it from the P.P.E. maximum before clamping',
      /field === 'ppe_current'[\s\S]{0,200}max - \(Number\(current\?\.ppe_base_spent\)/.test(idSrc));
  }
}
