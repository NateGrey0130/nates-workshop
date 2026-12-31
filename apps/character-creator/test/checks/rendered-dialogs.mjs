// The panels and dialogs the pages share: statted NPCs, the creature pick,
// Transfer to player, the name panel, and the wizard's own dialog.
//
// Lifted out of rendered-ui.mjs whole on 2026-12-31.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { appDir, repoRoot, check, section, wantSection, appPath } from '../harness.mjs';
import { functionBody } from './rendered-ui.mjs';

const SECTIONS = [
  'Statted NPCs: one panel, two pages',
  'A creature pick reaches the games this one also sees',
  'Transfer to player: one dialog, for a G.M. on their own character',
  'The name panel beside every Name box',
  'The wizard asks in a dialog, not a browser box',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  // ---------- Statted NPCs: one panel, two pages ----------
  // The G.M.'s statted-NPC panel - rolling from a class, placing a notable NPC,
  // rolling creatures, linking a sheet to a dossier - was written into the
  // campaign page, and GM Tools needed it too. It lives in js/npc-sheets.js and
  // both pages mount it, so there is ONE copy of every roller call: a second
  // copy is the one a fix never reaches. And both mount it only for the G.M.
  // The server is the real guard (the roster request sends kind = 'npc' rows to
  // the G.M. alone, and regression proves it); this pins that neither page asks
  // for the panel's endpoints on a player's behalf.
  section('Statted NPCs: one panel, two pages');
  {
    const panel = readFileSync(join(appDir, 'js', 'npc-sheets.js'), 'utf8');
    // The panel builds the two book paths from one `endpoint` field, so the
    // route's last segment is what both sides are read for.
    const rollers = ['npcs/generate', 'from-notable', 'from-creature'];
    check('the panel calls all three rollers', rollers.every((r) => panel.includes(r)));
    for (const [dir, file] of [['campaign', 'campaign.js'], ['gm-tools', 'dashboard.js']]) {
      const html = readFileSync(join(repoRoot, 'apps', dir, 'index.html'), 'utf8');
      const js = readFileSync(join(repoRoot, 'apps', dir, file), 'utf8');
      check(`${dir} loads the shared panel`, html.includes('/apps/character-creator/js/npc-sheets.js'));
      const own = rollers.filter((r) => js.includes(r));
      check(`${dir} carries no roller of its own`, own.length === 0, own.join(', '));
      // Exactly one mount, inside a function the render calls only behind isGm
      // - in the page's markup on the dashboard, and on the campaign page as
      // the hook the shared people view places under its roster.
      const mountFn = (js.match(/function (\w+)\(\) \{\s*return npcSheets\.mount\(/) || [])[1];
      check(`${dir} mounts it once, and only for the G.M.`,
        !!mountFn && (js.match(/npcSheets\.mount\(/g) || []).length === 1
          && (js.match(new RegExp(`(?<!function )\\b${mountFn}\\(\\)`, 'g')) || []).length === 1
          && js.includes(`D.isGm ? ${mountFn}() : ''`), mountFn || 'no mount function');
      // The library (migration 079) is the panel's too, so both pages have it
      // and neither has a copy.
      check(`${dir} reaches the NPC library only through the shared panel`, !/npc-library/.test(js));
    }
    // Keep, pull and roll-into-library all live in the panel. A pull into a
    // campaign of a different game is the SERVER's refusal (409) and goes in
    // only after the G.M. confirms - `force` is never sent first.
    const pull = panel.slice(panel.indexOf('async function pull('), panel.indexOf('async function patchEntry('));
    check('the panel keeps, pulls and rolls into the library',
      /api\('npc-library', \{/.test(panel) && /`npc-library\/\$\{id\}\/pull`/.test(panel)
        && /body\.to_library = true/.test(panel) && /to_library: true/.test(panel));
    check('and forces a pull across games only after a 409 and a yes',
      /async function pull\(id, force = false\)/.test(pull)
        && /err\.status === 409 && err\.detail\?\.code === 'system_mismatch'\s*&& confirm\(/.test(pull)
        && /return pull\(id, true\)/.test(pull));
  }

  // ---------- A creature pick reaches the games this one also sees ----------
  // Dead Reign, Beyond the Supernatural and Ninjas & Superspies reuse Heroes
  // Unlimited's and Nightbane's animals (ALSO_SEES in js/class-keys.js, Nate
  // 2026-12-20). The panel is driven here, not read: npc-sheets.js runs in a vm
  // with a stubbed page and api(), its one dynamic import answered by the real
  // class-keys.js, and the list it draws is read back. A notable NPC is a named
  // person of one game's setting and is NOT widened.
  section('A creature pick reaches the games this one also sees');
  {
    const { runInNewContext } = await import('node:vm');
    const { pathToFileURL } = await import('node:url');
    const src = readFileSync(join(appDir, 'js', 'npc-sheets.js'), 'utf8');
    const spec = (src.match(/const CLASS_KEYS = '([^']+)';/) || [])[1];
    check('the panel imports class-keys.js by a path that exists',
      !!spec && existsSync(join(repoRoot, spec)) && (src.match(/\bimport\(CLASS_KEYS\)/g) || []).length === 1,
      spec || 'no CLASS_KEYS');
    const rows = {
      creatures: [
        { slug: 'own-beast', name: 'Own', system: 'dead-reign' },
        { slug: 'hu-beast', name: 'HU', system: 'heroes-unlimited' },
        { slug: 'nb-beast', name: 'NB', system: 'nightbane' },
        { slug: 'rifts-beast', name: 'Rifts', system: 'rifts' },
        { slug: 'pf-beast', name: 'PF', system: 'palladium-fantasy' },
        { slug: 'any-beast', name: 'Any', system: null },
      ],
      notables: [
        { slug: 'own-npc', name: 'Own', system: 'dead-reign' },
        { slug: 'hu-npc', name: 'HU', system: 'heroes-unlimited' },
        { slug: 'rifts-npc', name: 'Rifts', system: 'rifts' },
      ],
    };
    // One fresh page per host game; returns the slugs each picker lists.
    const listed = async (system) => {
      const els = {};
      const el = (id) => (els[id] ||= { id, innerHTML: '', textContent: '' });
      const win = {
        escHtml: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
        escJs: (s) => String(s),
        document: { getElementById: el },
        api: async (path) => {
          const section = (path.match(/^codex\?section=(\w+)$/) || [])[1];
          if (section) return { [section]: rows[section] };
          return {};
        },
        __import: (s) => import(pathToFileURL(join(repoRoot, s)).href),
        console,
      };
      win.window = win;
      // The one change to the source: a vm script has no module loader, so its
      // import() is answered by the real file through __import.
      runInNewContext(src.replace('import(CLASS_KEYS)', '__import(CLASS_KEYS)'), win);
      const p = win.npcSheets;
      p.mount({ campaignId: 1, system, containerId: 'np', roster: [] });
      const out = {};
      for (const which of ['beast', 'book']) {
        await p.openPick(which);
        const html = el('np').innerHTML;
        const at = html.indexOf(`id="np-${which}-list"`);
        const sel = at < 0 ? '' : html.slice(at);
        out[which] = [...sel.slice(0, sel.indexOf('</select>')).matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]);
        p.closePick(which);
      }
      return out;
    };
    const dr = await listed('dead-reign');
    check('a Dead Reign G.M.\'s creature pick lists Heroes Unlimited and Nightbane creatures',
      ['own-beast', 'hu-beast', 'nb-beast', 'any-beast'].every((s) => dr.beast.includes(s)), dr.beast.join(', '));
    check('and no Rifts or Palladium Fantasy creature',
      !dr.beast.includes('rifts-beast') && !dr.beast.includes('pf-beast'), dr.beast.join(', '));
    check('a Dead Reign G.M.\'s notable-NPC pick is not widened',
      dr.book.includes('own-npc') && !dr.book.includes('hu-npc') && !dr.book.includes('rifts-npc'), dr.book.join(', '));
    const rifts = await listed('rifts');
    check('a Rifts G.M.\'s creature pick drops the Heroes Unlimited creature',
      rifts.beast.includes('rifts-beast') && rifts.beast.includes('any-beast')
        && !rifts.beast.includes('hu-beast') && !rifts.beast.includes('own-beast'), rifts.beast.join(', '));
  }

  // ---------- Transfer to player: one dialog, for a G.M. on their own character ----------
  // A G.M. MOVES a character they own to someone on the share list
  // (functions/api/character-creator/characters/[id]/transfer.js and
  // npc-library/[id]/transfer.js, which refuse everything else). Three places
  // offer it - the sheet, a statted-NPC row, a library entry - through ONE
  // dialog, js/transfer-dialog.js. This pins that the picker can offer only the
  // list, that the sheet hides the button unless the viewer is the G.M. AND the
  // owner, and that every page whose scripts open the dialog loads it.
  section('Transfer to player: one dialog, for a G.M. on their own character');
  {
    const dlg = readFileSync(join(appDir, 'js', 'transfer-dialog.js'), 'utf8');
    check('the dialog asks transfer-candidates and nothing else',
      (dlg.match(/\bapi\([^)]/g) || []).length === 1 && dlg.includes("api('transfer-candidates')"));
    check('and offers no box to type an address into', !/<input|<textarea/.test(dlg));
    check('an empty list says who can fix it, and the dialog says what is cleared',
      dlg.includes("'Nobody to transfer to. Ask Nate to add them to the share list'")
        && dlg.includes("'This moves the character to them. Notes, the play log and NPC gear notes are cleared. The bio is not.'"));
    check('names and addresses are escaped, and nothing is written into an inline handler',
      dlg.includes('${escHtml(name)}') && dlg.includes('value="${escHtml(e)}">${escHtml(e)}') && !/\bon\w+="/.test(dlg));

    const sheet = readFileSync(appPath('sheet.js'), 'utf8');
    const sheetHtml = readFileSync(join(repoRoot, 'apps', 'character-sheet', 'index.html'), 'utf8');
    const gate = functionBody(sheet, 'function canTransfer()');
    check('the sheet shows the button to the campaign\'s G.M. who owns the character, and nobody else',
      !!gate && /C\.isGm && C\.me && C\.data\.player_email === C\.me/.test(gate), gate || 'no canTransfer');
    check('the button starts hidden and only that gate shows it',
      /id="transfer-btn" onclick="transferCharacter\(\)" style="display:none"/.test(sheetHtml)
        && /x\.style\.display = canTransfer\(\) \? '' : 'none'/.test(sheet)
        && (sheet.match(/\$\('transfer-btn'\)/g) || []).length === 1);
    const act = functionBody(sheet, 'async function transferCharacter()');
    check('and pressing it re-checks the gate, then reloads the sheet after the move',
      !!act && /^async function transferCharacter\(\) \{\s*if \(!canTransfer\(\)\) return;/.test(act)
        && /await load\(\);/.test(act));

    const panel = readFileSync(join(appDir, 'js', 'npc-sheets.js'), 'utf8');
    check('every statted-NPC row and every library entry offers it, from the shared panel',
      /onclick="npcSheets\.transfer\(\$\{c\.id\}\)">Transfer to player…/.test(panel)
        && /onclick="npcSheets\.transferEntry\(\$\{e\.id\}\)"[^>]*>Transfer to player…/.test(panel));
    const entry = panel.slice(panel.indexOf('async function transferEntry('), panel.indexOf('async function patchEntry('));
    check('a library entry lands only in a campaign the G.M. runs, and crosses games only after a 409 and a yes',
      /\.filter\(\(c\) => c\.is_gm\)/.test(entry)
        && /!force && err\.status === 409 && err\.detail\?\.code === 'system_mismatch'\s*&& confirm\(/.test(entry)
        && /return send\(to, campaignId, true\)/.test(entry));

    // Derived, not listed: any page whose own scripts open the dialog must
    // load it, so a fourth caller cannot ship without it.
    const openers = [];
    for (const d of readdirSync(join(repoRoot, 'apps'), { withFileTypes: true })) {
      const page = `apps/${d.name}/index.html`;
      if (!d.isDirectory() || !existsSync(join(repoRoot, page))) continue;
      const html = readFileSync(join(repoRoot, page), 'utf8');
      const srcs = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]);
      const opens = srcs.some((src) => {
        const f = src.startsWith('/') ? join(repoRoot, src.slice(1)) : join(repoRoot, 'apps', d.name, src);
        return existsSync(f) && readFileSync(f, 'utf8').includes('transferDialog.open(');
      });
      if (!opens) continue;
      openers.push(page);
      check(`${page} loads the dialog it opens`, srcs.includes('/apps/character-creator/js/transfer-dialog.js'));
    }
    check('the dialog is opened by the sheet, the campaign page and GM Tools',
      ['apps/campaign/index.html', 'apps/character-sheet/index.html', 'apps/gm-tools/index.html']
        .every((p) => openers.includes(p)), openers.join(', '));
  }

  // ---------- The name panel beside every Name box ----------
  // Phase 4b of the NPC work: a 🎲 beside all four Name boxes - the class
  // roller's, the notable picker's, the creature picker's and the dossier form's
  // - opens js/name-panel.js. The names come from the G.M.-only list request,
  // so the panel holds no word list and cannot top a short list up; a click
  // fills the box through its own change handler. Names go into inline
  // handlers, so they are escaped for the attribute AND the JS string
  // (escJs - the O'Brien bug, memory: escaping-into-markup).
  section('The name panel beside every Name box');
  {
    const panel = readFileSync(join(appDir, 'js', 'name-panel.js'), 'utf8');
    const sheets = readFileSync(join(appDir, 'js', 'npc-sheets.js'), 'utf8');
    const camp = readFileSync(join(repoRoot, 'apps', 'campaign', 'campaign.js'), 'utf8');
    check('the roller\'s Name box has a 🎲 and the panel under it',
      /namePanel\.button\('npcgen-name'/.test(sheets) && /namePanel\.slot\('npcgen-name'\)/.test(sheets));
    check('so do both book pickers\' Name boxes',
      /id="npc\$\{which\}-name"/.test(sheets) && /namePanel\.button\(`npc\$\{which\}-name`/.test(sheets)
        && /namePanel\.slot\(`npc\$\{which\}-name`\)/.test(sheets));
    check('and the dossier form\'s, for the G.M. only, offering every kind',
      /D\.isGm \? namePanel\.button\('npc-name', \{ kinds: 'all' \}\)/.test(camp)
        && /D\.isGm \? namePanel\.slot\('npc-name'\)/.test(camp));
    for (const dir of ['campaign', 'gm-tools']) {
      const html = readFileSync(join(repoRoot, 'apps', dir, 'index.html'), 'utf8');
      const a = html.indexOf('js/name-panel.js');
      check(`${dir} loads the name panel before the panel that draws its buttons`,
        a > 0 && a < html.indexOf('js/npc-sheets.js'));
    }
    check('the panel asks a name list and nothing else for names - the campaign\'s, or with no campaign the campaign-free one',
      (panel.match(/await api\(/g) || []).length === 2
        && panel.includes('api(S.host.campaignId ? `campaigns/${S.host.campaignId}/names?${qs}` : `names?${qs}`)')
        && panel.includes('`names/themes?system='));
    // The character wizard (Phase 4c): the same panel, at no table.
    const wizard = readFileSync(join(appDir, 'app.js'), 'utf8');
    const wizHtml = readFileSync(join(appDir, 'index.html'), 'utf8');
    const review = wizard.slice(wizard.indexOf('function renderReview()'), wizard.indexOf('<h3>${esc(S.cls.name)}'));
    check('the wizard\'s name box has the 🎲 and the panel under it, at no campaign',
      /namePanel\.init\(\{ campaignId: null, system: S\.system \}\);/.test(review)
        && /namePanel\.button\('char-name', \{ classes: nameClasses \}\)/.test(review)
        && /namePanel\.slot\('char-name'\)/.test(review));
    check('and loads the panel before the page that draws its button',
      wizHtml.indexOf('js/name-panel.js') > 0 && wizHtml.indexOf('js/name-panel.js') < wizHtml.indexOf('app.js'));
    check('a new game reloads the themes and resets every box',
      /if \(was !== undefined && was !== host\.system\) \{\s*S\.meta = null;/.test(panel));
    const free = readFileSync(join(repoRoot, 'functions', 'api', 'character-creator', 'names.js'), 'utf8');
    check('the campaign-free list reads no campaign: only the chips on screen are left out',
      !/usedNames|env\.DB|requireCampaign/.test(free) && /generateNames\(\{ \.\.\.q, exclude: q\.avoid \}\)/.test(free));
    check('and never adds a chip the server did not send - a short list stays short',
      !/chips\.push\(|chips\.unshift\(|chips\.splice\(/.test(panel)
        && /b\.chips = \[\.\.\.keep, \.\.\.res\.names\];/.test(panel));
    check('a chip escapes the name twice for its handler and once for its text',
      /const sn = escJs\(name\)/.test(panel) && /namePanel\.use\('\$\{sid\}', '\$\{sn\}'\)/.test(panel)
        && /\$\{esc\(name\)\}<\/button>/.test(panel));
    const roll = sheets.slice(sheets.indexOf('async function roll()'), sheets.indexOf('// ---------- from the books'));
    check('"a different name for each" sends the theme and not the Name box',
      /if \(g\.each\) Object\.assign\(body, await namePanel\.batchOptions\(/.test(roll)
        && /else body\.name = /.test(roll));
  }

  // ---------- The wizard's questions are a <dialog> (creator retro row 23a, 2026-10-27) ----------
  // app.js asked seven questions with the browser's confirm() and said three
  // things with alert(): boxes that halt every script on the page, cannot be
  // styled, and take focus somewhere the page cannot return it from. Discarding
  // a draft on the home view put up a native box (reproduced on a local
  // server). js/confirm-dialog.js is the replacement, run here against a
  // stand-in document; what can go wrong silently is an asker that is no
  // longer AWAITED, because `!promise` is always false and the guarded change
  // then happens whatever the answer.
  section('The wizard asks in a dialog, not a browser box');
  {
    const src = readFileSync(join(appDir, 'js', 'confirm-dialog.js'), 'utf8');
    const doc = { activeElement: null };
    const node = (tag) => {
      const on = {};
      const n = {
        tagName: tag.toUpperCase(), children: [], attrs: {}, className: '', id: '', textContent: '', type: '',
        isConnected: true, open: false, parent: null,
        setAttribute(a, v) { n.attrs[a] = String(v); },
        append(...kids) { for (const k of kids) { k.parent = n; n.children.push(k); } },
        remove() { n.isConnected = false; if (n.parent) n.parent.children = n.parent.children.filter((c) => c !== n); },
        addEventListener(t, h) { (on[t] ||= []).push(h); },
        fire(t, extra = {}) {
          const e = { type: t, prevented: false, preventDefault() { e.prevented = true; }, ...extra };
          (on[t] || []).forEach((h) => h(e));
          return e;
        },
        focus() { doc.activeElement = n; },
        showModal() { n.open = true; },
        close() { n.open = false; n.fire('close'); },
      };
      return n;
    };
    doc.createElement = node;
    doc.body = node('body');
    const g = { document: doc };
    new Function('globalThis', src)(g);
    check('confirm-dialog.js publishes confirmDialog and noticeDialog',
      typeof g.confirmDialog === 'function' && typeof g.noticeDialog === 'function', JSON.stringify(Object.keys(g)));

    if (typeof g.confirmDialog === 'function' && typeof g.noticeDialog === 'function') {
      const opener = node('button');
      doc.body.append(opener);
      const ask = (text, opts) => {
        opener.focus();
        const answer = g.confirmDialog(text, opts);
        const dlg = doc.body.children[doc.body.children.length - 1];
        const [p, row] = dlg.children;
        const [ok, cancel] = row?.children || [];
        return { answer, dlg, p, ok, cancel };
      };
      const gone = (d) => !d.open && !d.isConnected && !doc.body.children.includes(d);

      const a = ask('Discard <b>Wolfen</b>?', { okLabel: 'Discard it', cancelLabel: 'Keep it', danger: true });
      check('it opens a modal <dialog> holding the text as text, not markup',
        a.dlg.tagName === 'DIALOG' && a.dlg.open && a.p.textContent === 'Discard <b>Wolfen</b>?'
          && !/innerHTML/.test(src), JSON.stringify({ tag: a.dlg.tagName, open: a.dlg.open, text: a.p.textContent }));
      check('with the two labels it was given, OK marked as the dangerous one',
        a.ok?.textContent === 'Discard it' && a.cancel?.textContent === 'Keep it' && /btn-danger/.test(a.ok?.className),
        JSON.stringify({ ok: a.ok?.textContent, cancel: a.cancel?.textContent, cls: a.ok?.className }));
      check('a dangerous question opens with focus on Cancel', doc.activeElement === a.cancel);
      a.ok.fire('click');
      check('OK resolves true, and the dialog is closed and gone', (await a.answer) === true && gone(a.dlg));
      check('and focus goes back to what held it', doc.activeElement === opener);

      const b = ask('Roll again?');
      check('a plain question opens with focus on OK', doc.activeElement === b.ok);
      b.cancel.fire('click');
      check('Cancel resolves false', (await b.answer) === false && gone(b.dlg) && doc.activeElement === opener);

      const c = ask('Change the class?');
      const esc = c.dlg.fire('cancel');
      check('Escape (the dialog\'s cancel event) resolves false, and the browser\'s own close is held off',
        (await c.answer) === false && esc.prevented && gone(c.dlg));
      const d = ask('Change the class?');
      d.dlg.fire('keydown', { key: 'Escape' });
      check('and so does the Escape key itself', (await d.answer) === false && gone(d.dlg));
      const e = ask('Replace Expert?');
      e.dlg.close();
      check('a dialog closed any other way is a No', (await e.answer) === false && gone(e.dlg));

      const f = ask('Replace Expert?');
      const tab = (shiftKey = false) => f.dlg.fire('keydown', { key: 'Tab', shiftKey });
      const t1 = tab();
      const onCancel = doc.activeElement === f.cancel;
      tab();
      const backOnOk = doc.activeElement === f.ok;
      tab(true);
      check('Tab and Shift+Tab go round the two buttons and never leave the dialog',
        onCancel && backOnOk && doc.activeElement === f.cancel && t1.prevented);
      f.ok.fire('click');
      await f.answer;

      // A redraw replaced the control that opened it: nothing is focused by
      // force, and nothing throws.
      const gone1 = node('button');
      gone1.focus();
      const h = g.confirmDialog('Start over?');
      gone1.isConnected = false;
      gone1.focus = () => { throw new Error('focused a detached node'); };
      let threw = '';
      try { doc.body.children[doc.body.children.length - 1].children[1].children[0].fire('click'); await h; } catch (err) { threw = err.message; }
      check('a detached opener is not focused on the way out', !threw, threw);

      const n = g.noticeDialog('Climb is already on this character.');
      const nd = doc.body.children[doc.body.children.length - 1];
      const nButtons = nd.children[1].children;
      check('a notice has one button, on focus, and is an alertdialog',
        nButtons.length === 1 && doc.activeElement === nButtons[0] && nd.attrs.role === 'alertdialog');
      nButtons[0].fire('click');
      check('and resolves when it is dismissed', (await n) === undefined && gone(nd));
    }

    // The creator itself: the page loads the helper ahead of app.js, and app.js
    // has no browser box left - comment lines aside.
    const html = readFileSync(join(appDir, 'index.html'), 'utf8');
    check('the creator page loads confirm-dialog.js before app.js',
      html.indexOf('src="js/confirm-dialog.js"') > 0 && html.indexOf('src="js/confirm-dialog.js"') < html.indexOf('src="app.js"'));
    const app = readFileSync(join(appDir, 'app.js'), 'utf8');
    const boxes = app.split('\n').map((l, i) => [i + 1, l])
      .filter(([, l]) => !/^\s*\/\//.test(l) && /(?<![\w$])(?:window\.)?(?:confirm|alert)\(/.test(l)).map(([i]) => i);
    check('app.js calls no confirm() or alert()', !boxes.length, `at app.js:${boxes.join(', ')}`);
    // Every call to something that asks is awaited (or, in confirmReset,
    // returned from an async function), or its answer is a promise and truthy.
    const unawaited = [];
    const resetAt = app.indexOf('async function confirmReset(what) {');
    const resetEnd = resetAt < 0 ? -1 : app.indexOf('\n}', resetAt);
    for (const name of ['confirmDialog', 'confirmReset', 'makeRoomForHandToHand', 'startWithClass']) {
      for (const m of app.matchAll(new RegExp(`(?<![\\w$])${name}\\(`, 'g'))) {
        const before = app.slice(Math.max(0, m.index - 20), m.index);
        if (/function $/.test(before) || /await (window\.)?$/.test(before)) continue;
        if (name === 'confirmDialog' && /\|\| $/.test(before) && m.index > resetAt && m.index < resetEnd) continue;
        unawaited.push(`${name} at app.js:${app.slice(0, m.index).split('\n').length}`);
      }
    }
    check('every question the wizard asks is awaited before it acts on the answer', !unawaited.length, unawaited.join(', '));
    check('and confirmReset is an async function, so the || hands back a promise',
      /async function confirmReset\(what\) \{/.test(app));

    // The sheet too (creator retro row 23b, 2026-10-27): seven confirm() calls
    // - removing a granted power or skill, the recap, a P.P.E. burn, the roster
    // delete and the two Hand to Hand questions - now ask through the same
    // helper. The page loads it before sheet.js, no line calls the browser's
    // box, and every confirmDialog is awaited inside an async function.
    const sheetHtml = readFileSync(join(repoRoot, 'apps', 'character-sheet', 'index.html'), 'utf8');
    const helperAt = sheetHtml.indexOf('src="/apps/character-creator/js/confirm-dialog.js"');
    check('the sheet loads confirm-dialog.js before sheet.js',
      helperAt > 0 && helperAt < sheetHtml.indexOf('src="sheet.js"'));
    const sheetSrc = readFileSync(join(repoRoot, 'apps', 'character-sheet', 'sheet.js'), 'utf8').replace(/\r\n/g, '\n');
    const sheetBoxes = sheetSrc.split('\n').map((l, i) => [i + 1, l])
      .filter(([, l]) => !/^\s*\/\//.test(l) && /(?<![\w$])(?:window\.)?(?:confirm|alert)\(/.test(l)).map(([i]) => i);
    check('sheet.js calls no confirm() or alert()', !sheetBoxes.length, `at sheet.js:${sheetBoxes.join(', ')}`);
    const sheetAsks = [...sheetSrc.matchAll(/(?<![\w$])(?:window\.)?confirmDialog\(/g)];
    const sheetUnawaited = sheetAsks.filter((m) => {
      if (!/await (window\.)?$/.test(sheetSrc.slice(Math.max(0, m.index - 20), m.index))) return true;
      // The enclosing function: the nearest top-level `function` before the call.
      const head = sheetSrc.lastIndexOf('\nfunction ', m.index), aHead = sheetSrc.lastIndexOf('\nasync function ', m.index);
      return aHead < head;
    }).map((m) => `sheet.js:${sheetSrc.slice(0, m.index).split('\n').length}`);
    check('every question the sheet asks is awaited, in an async function',
      sheetAsks.length >= 7 && !sheetUnawaited.length, `${sheetAsks.length} asks; unawaited: ${sheetUnawaited.join(', ')}`);

    // And the campaign page and GM Tools (creator retro row 23c, 2026-10-27).
    // Each handed the shared campaign views the browser's confirm() as `modal`
    // and alert() as `toast`, so changing the adapter changes every shared view
    // at once; the pages' own confirm() and alert() calls go the same way. The
    // page loads the helper before its script, and has a #msg outside #app for
    // the non-blocking message, so a re-render cannot wipe a failure.
    for (const [dir, script] of [['campaign', 'campaign.js'], ['gm-tools', 'dashboard.js']]) {
      const html = readFileSync(join(repoRoot, 'apps', dir, 'index.html'), 'utf8');
      const at = html.indexOf('src="/apps/character-creator/js/confirm-dialog.js"');
      check(`${dir} loads confirm-dialog.js before ${script}`,
        at > 0 && at < html.indexOf(`src="${script}"`));
      const msgAt = html.indexOf('<p id="msg"');
      check(`and ${dir} has a #msg status line outside #app`,
        msgAt > 0 && msgAt < html.indexOf('<div id="app">') && /<p id="msg"[^>]*role="status"/.test(html));
      const src = readFileSync(join(repoRoot, 'apps', dir, script), 'utf8').replace(/\r\n/g, '\n');
      const boxes = src.split('\n').map((l, i) => [i + 1, l])
        .filter(([, l]) => !/^\s*\/\//.test(l) && /(?<![\w$])(?:window\.)?(?:confirm|alert)\(/.test(l)).map(([i]) => i);
      check(`${script} calls no confirm() or alert()`, !boxes.length, `at ${script}:${boxes.join(', ')}`);
      const asks = [...src.matchAll(/(?<![\w$])(?:window\.)?confirmDialog\(/g)];
      const unawaited = asks.filter((m) => {
        if (!/(await |=> )(window\.)?$/.test(src.slice(Math.max(0, m.index - 20), m.index))) return true;
        if (/=> $/.test(src.slice(Math.max(0, m.index - 3), m.index))) return false; // the adapter returns the promise
        const head = src.lastIndexOf('\nfunction ', m.index), aHead = src.lastIndexOf('\nasync function ', m.index);
        return aHead < head;
      }).map((m) => `${script}:${src.slice(0, m.index).split('\n').length}`);
      check(`every question ${script} asks is awaited, in an async function`,
        asks.length >= 1 && !unawaited.length, `${asks.length} asks; unawaited: ${unawaited.join(', ')}`);
    }
  }
}
