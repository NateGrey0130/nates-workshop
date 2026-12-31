// What several pages share: the header, present mode, the campaign views and the
// fetch helper api() binds.
//
// Lifted out of rendered-ui.mjs whole on 2026-12-31.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { appDir, repoRoot, check, section, wantSection, appPath } from '../harness.mjs';
import { ownerOf } from '../../../../scripts/groups.mjs';
import { functionBody } from './rendered-ui.mjs';

const SECTIONS = [
  'One header for five apps',
  'Present mode shows without revealing',
  'The campaign views are shared, and style nothing',
  'api() is a binder over the shared fetch helper',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  // ---------- One header for five apps ----------
  // The character creator is five jobs - build, play, look up, keep notes, run
  // a table - and every page navigated with its own ad-hoc `home-link` list
  // naming whatever that page happened to need. The sheet offered codex and
  // creator, the dashboard offered neither, and nothing named the five at all.
  // shared/js/appnav.js is the one header they share; P1 of the split, before
  // any URL moves.
  section('One header for five apps');
  {
    const navSrc = readFileSync(join(repoRoot, 'shared', 'js', 'appnav.js'), 'utf8');
    const sharedCss = readFileSync(join(repoRoot, 'shared', 'styles.css'), 'utf8');
    const PAGES = ['index.html', 'sheet.html', 'codex.html', 'campaign.html',
                   'dashboard.html', 'catalog.html'];
    const pages = Object.fromEntries(PAGES.map((p) => [p, readFileSync(appPath(p), 'utf8')]));

    // A page that loads the script without the mount renders no header at all,
    // and a mount without the script renders an empty box - so both, per page.
    const missing = PAGES.filter((p) => !/data-appnav/.test(pages[p]) || !/shared\/js\/appnav\.js/.test(pages[p]));
    check('every page mounts the shared header and loads it', missing.length === 0, missing.join(', '));

    // The mount names which app it is, and the names are the five agreed with
    // Nate: Creator, Play, Codex, Campaign, GM Tools. catalog.html is Codex's
    // admin face and marks Codex, deliberately.
    const marked = Object.fromEntries(PAGES.map((p) =>
      [p, (/data-app="([a-z]+)"/.exec(pages[p]) || [])[1]]));
    check('and says which of the five it is',
      marked['index.html'] === 'creator' && marked['sheet.html'] === 'play'
      && marked['codex.html'] === 'codex' && marked['catalog.html'] === 'codex'
      && marked['campaign.html'] === 'campaign' && marked['dashboard.html'] === 'gm',
      JSON.stringify(marked));
    for (const id of ['creator', 'play', 'codex', 'campaign', 'gm', 'city']) {
      check(`the switcher offers ${id}`, new RegExp(`id: '${id}'`).test(navSrc));
    }

    // The ad-hoc links are GONE rather than left beside the switcher: two
    // mechanisms for one job is how the sheet ended up with a hand-built
    // 'campaign' anchor nothing else knew about.
    const leftovers = PAGES.filter((p) => /class="home-link"/.test(pages[p]));
    check('and no page keeps its own ad-hoc link list', leftovers.length === 0, leftovers.join(', '));

    // The sheet prints. Its own `noprint` convention covers what that page
    // drew; the shared header is not that page's, so it hides itself.
    check('the header hides itself on paper',
      /@media print \{ \.appnav \{ display: none; \} \}/.test(sharedCss));

    // A disclosure button over a list of links, not a <details> - the same
    // answer W3 reached for the bulk bar - and a disabled destination rather
    // than a vanishing one. It is NOT an ARIA menu: role="menu" promises arrow
    // keys, Home and End, and the switcher handles Escape alone, so a screen
    // reader announced a widget that did not behave as one (creator retro row
    // 24). Tab walks the links; Escape closes and hands focus back.
    check('the switcher is a disclosure button with a real expanded state',
      /aria-expanded="false"/.test(navSrc) && /aria-controls="appnav-menu"/.test(navSrc)
      && /setAttribute\('aria-expanded'/.test(navSrc)
      && !/<details/.test(navSrc));
    check('and claims no ARIA menu it does not implement',
      !/role="menu/.test(navSrc) && !/aria-haspopup/.test(navSrc),
      'appnav.js still renders role="menu"/"menuitem" or aria-haspopup');
    check('and Escape closes it and returns focus to the toggle',
      /e\.key === 'Escape'\) \{ close\(\); btn\.focus\(\); \}/.test(navSrc));
    // Play opens the roster when no character is named, so no entry is dead.
    // This asked for a DISABLED Play for one day, which was the honest answer
    // while the sheet had no landing of its own; the roster moved there on
    // 2026-09-19 and the entry stopped needing an excuse. The disabled state
    // itself stays in the module for the next entry that earns it.
    check('no switcher entry is a dead end',
      !/href: null/.test(navSrc) && /is-disabled/.test(navSrc));
    check('and Play with no character opens the roster',
      /play: '\/apps\/character-sheet\/'/.test(navSrc) && /: APP\.play,/.test(navSrc));
    const sheetSrc = readFileSync(appPath('sheet.js'), 'utf8');
    check('which the sheet draws instead of refusing',
      /if \(!id\) \{\s*roster\(\);/.test(sheetSrc)
      && /characters\?mine=1/.test(sheetSrc) && /classes\?names=1/.test(sheetSrc));
    // A character that does not load must not keep its name - or its id - in
    // the header. Seen on production: ?id=1 named no character there, the chip
    // read "Character 1" from the URL alone, and carried that into GM Tools.
    const failedAt = sheetSrc.indexOf('Failed to load');
    const clearedAt = sheetSrc.indexOf("appnav?.clear('character')");
    check('and a sheet that fails to load stops naming that character',
      failedAt > 0 && clearedAt > failedAt && (clearedAt - failedAt) < 900,
      'the chip keeps a character the sheet could not open');
    // And the Creator stops being the place you go to do everything except
    // create: its home view no longer draws either list.
    const wizSrc = readFileSync(join(appDir, 'app.js'), 'utf8');
    check('the Creator keeps building and hands the lists over',
      /<h2>Start a character<\/h2>/.test(wizSrc)
      && !/<h2>Your characters<\/h2>/.test(wizSrc)
      && !/<h2>Your campaigns<\/h2>/.test(wizSrc));

    // ── five apps, five URLs, and the old ones still work ──
    // The pages moved out on 2026-09-19. Three things have to hold together or
    // the split is half done: the app exists, the hub offers it, and the path
    // it used to live at still takes a bookmark somewhere useful.
    const manifest = JSON.parse(readFileSync(join(repoRoot, 'apps', 'manifest.json'), 'utf8'));
    const tiles = Object.fromEntries(manifest.apps.filter((a) => a.slug).map((a) => [a.slug, a]));
    // Six since 2026-09-23: the City Creator joined the suite, and loads the
    // shared header and the Board & Tissue sheets like the five.
    for (const slug of ['character-creator', 'character-sheet', 'codex', 'campaign', 'gm-tools', 'city-creator']) {
      const index = join(repoRoot, 'apps', slug, 'index.html');
      check(`${slug} is an app with its own page`,
        existsSync(index) && /data-appnav/.test(readFileSync(index, 'utf8')));
      check(`and the hub offers it`,
        tiles[slug]?.status === 'live' && /^<svg /.test(tiles[slug]?.icon || ''),
        slug + ' has no live tile with an icon');
    }
    // A stub that drops the query string loses the character or the campaign,
    // which is the whole of what those URLs carry.
    for (const [old, to] of [['sheet.html', '/apps/character-sheet/'],
                             ['codex.html', '/apps/codex/'],
                             ['catalog.html', '/apps/codex/catalog.html'],
                             ['campaign.html', '/apps/campaign/'],
                             ['dashboard.html', '/apps/gm-tools/']]) {
      const stub = readFileSync(join(appDir, old), 'utf8');
      check(`${old} still takes a bookmark to ${to}`,
        stub.includes(`location.replace('${to}' + location.search + location.hash)`)
        && stub.includes(`href="${to}"`),
        old + ' no longer forwards, or drops the query string');
    }

    // The URL is the truth. A link sent to a player must open on THAT
    // character, so storage may only fill what the URL leaves unsaid.
    // Anchored on the USE of the store, not on `readStore()`: the declaration
    // above it satisfied that on its own, with both assignments deleted.
    const storeRead = navSrc.indexOf('const ctx = readStore();');
    const charWins = navSrc.indexOf('if (urlChar) { ctx.characterId = urlChar;');
    const campWins = navSrc.indexOf('if (urlCamp) { ctx.campaignId = urlCamp;');
    check('the URL wins over the remembered context',
      /const urlChar = params\.get\('id'\)/.test(navSrc) && /const urlCamp = params\.get\('campaign_id'\)/.test(navSrc)
      && storeRead > 0 && charWins > storeRead && campWins > storeRead,
      `offsets in appnav.js: store read ${storeRead}, character from the URL ${charWins}, campaign from the URL ${campWins}`);
  }

  // ---------- the screen turned round at the table ----------
  //
  // P4b, 2026-09-20. P4a gave the GM pages of pictures and one switch that
  // hands a picture to the players for good. It had no answer for the
  // commonest thing that happens at a table - turning the laptop round so the
  // party can LOOK at a map that stays the GM's - so a GM wanting to do that
  // had to reveal it, which is a different and permanent decision.
  //
  // SHOWING IS NOT REVEALING is therefore the rule this section exists for.
  // present.html reads the GM's own pictures through the GM-only entry
  // endpoint and writes nothing; one button reveals, and it is the only place
  // in the file a write comes from. That is a rule a comment states and a
  // refactor quietly breaks, which is why it is asserted rather than
  // described - the argument `instructions-do-not-fire-by-themselves` makes.
  section('Present mode shows without revealing');
  {
    // The room view is shared by every game's GM page
    // (shared/js/campaign/present.js), so that file is where SHOW IS NOT
    // REVEAL is held and read. apps/gm-tools/present.js is this game's half:
    // where leaving goes, and the City Creator's maps.
    const gmDir = join(repoRoot, 'apps', 'gm-tools');
    const presentHtml = readFileSync(join(gmDir, 'present.html'), 'utf8');
    const presentJs = readFileSync(join(repoRoot, 'shared', 'js', 'campaign', 'present.js'), 'utf8');
    const pageJs = readFileSync(join(gmDir, 'present.js'), 'utf8');
    const setting = readFileSync(join(repoRoot, 'shared', 'js', 'campaign', 'setting.js'), 'utf8');
    const dash = readFileSync(appPath('dashboard.js'), 'utf8');
    const css = readFileSync(join(appDir, 'styles.css'), 'utf8');
    check('the page loads the shared room view before its own half',
      presentHtml.indexOf('<script src="/shared/js/campaign/core.js"') > 0
        && presentHtml.indexOf('<script src="/shared/js/campaign/core.js"')
          < presentHtml.indexOf('<script src="/shared/js/campaign/present.js"')
        && presentHtml.indexOf('<script src="/shared/js/campaign/present.js"')
          < presentHtml.indexOf('<script src="present.js"'));
    check('and the page\'s half sends no write of its own', !/method: '(PATCH|POST|PUT|DELETE)'/.test(pageJs));

    // ── the one write, and where it is allowed to come from ──
    const reveal = functionBody(presentJs, 'async function toggleReveal()');
    check('present.js has a toggleReveal to read', !!reveal);
    const patches = (presentJs.match(/method: 'PATCH'/g) || []).length;
    check('and the whole file sends exactly one PATCH', patches === 1, patches + ' of them');
    check('which is inside it', !!reveal && /method: 'PATCH'/.test(reveal));
    const wired = [...presentJs.matchAll(/\$\('(\w+)'\)\.addEventListener\('\w+', toggleReveal\)/g)]
      .map((m) => m[1]);
    check('and one control is wired to it', wired.length === 1 && wired[0] === 'reveal',
      wired.join(', ') || 'nothing calls it');

    // Every arrow, every button and the initial load funnel into show(). A
    // reveal that crept in there would hand the party a picture for the rest
    // of the campaign because the GM pressed the right arrow.
    const show = functionBody(presentJs, 'function show()');
    check('present.js has a show() to read', !!show);
    check('and moving between pictures sends nothing', !!show && !/\bapi\(/.test(show),
      'show() talks to the API');
    const goTo = functionBody(presentJs, 'function goTo(at)');
    check('nor does stepping to a picture', !!goTo && !/toggleReveal/.test(goTo));

    // ── Show to table (The Table, phase 2) ──
    // A second button that reaches past the GM's screen - to the TV and every
    // seated phone - and so the same rule as Reveal: one control each, never
    // a key, never a page turn. Paging previews for the GM alone; show() may
    // repaint what the table is looking at, and sends nothing. And Show is not
    // Reveal: it posts to the table, never PATCHes the picture.
    const toTable = functionBody(presentJs, 'function showToTable()');
    const clearT = functionBody(presentJs, 'function clearTable()');
    const tableWrite = functionBody(presentJs, 'async function tableWrite(path, body)');
    check('present.js has Show to table and Clear to read', !!toTable && !!clearT && !!tableWrite);
    check('Show posts to the table route and nowhere else',
      !!toTable && /tableWrite\('table\/show', T\.current\)/.test(toTable) && !/toggleReveal|PATCH/.test(toTable)
        && !!clearT && /tableWrite\('table\/clear', \{\}\)/.test(clearT));
    check('and the only POST in the file is the table\'s',
      (presentJs.match(/method: 'POST'/g) || []).length === 1 && !!tableWrite && /method: 'POST'/.test(tableWrite));
    const wiredTo = (fn) => [...presentJs.matchAll(new RegExp(`\\$\\('([\\w-]+)'\\)\\.addEventListener\\('\\w+', ${fn}\\)`, 'g'))].map((m) => m[1]);
    check('each is wired to its own button and nothing else',
      wiredTo('showToTable').join() === 'table-show' && wiredTo('clearTable').join() === 'table-clear',
      `${wiredTo('showToTable')} / ${wiredTo('clearTable')}`);
    check('paging does not show a picture to the table',
      !!show && !/showToTable|tableWrite/.test(show) && !!goTo && !/showToTable|tableWrite/.test(goTo));
    const presentPages = [presentHtml, readFileSync(join(repoRoot, 'apps', 'marvel-heroes', 'gm', 'present.html'), 'utf8')];
    check('both games\' Present pages have the table controls, hidden until a table is open',
      presentPages.every((h) => /<span class="present-table" id="table" hidden>/.test(h)
        && h.includes('id="table-show"') && h.includes('id="table-clear"') && h.includes('id="table-on"')));
    check('a city can be shown too, through the shared half',
      /mcPresent\.offer\(\{ kind: 'city', id: cityId \}, c\.campaign_id\)/.test(pageJs));

    // The keys: arrows, and the two a presenter's clicker sends. NOT the space
    // bar - space activates whatever button has focus, and the button most
    // likely to have it on this page is the one that reveals.
    const fromKeydown = presentJs.slice(presentJs.indexOf("addEventListener('keydown'"));
    const keyBlock = fromKeydown.slice(0, fromKeydown.indexOf('});'));
    check('the keydown handler is readable', keyBlock.length > 0 && keyBlock.length < 1200);
    check('arrows and a clicker move through the page',
      /ArrowRight/.test(keyBlock) && /ArrowLeft/.test(keyBlock)
      && /PageDown/.test(keyBlock) && /PageUp/.test(keyBlock));
    check('Escape leaves', /e\.key === 'Escape'\) leave\(\)/.test(keyBlock)
      && /function leave\(\) \{ O\.leave\(\); \}/.test(presentJs) && /function leave\(\)/.test(pageJs)
      && /mcPresent\.start\(\{[\s\S]{0,200}\bleave,/.test(pageJs));
    check('and no key press reveals anything',
      !/toggleReveal/.test(keyBlock) && !/' '/.test(keyBlock) && !/Spacebar|'Space'/.test(keyBlock));
    check('nor puts one on the table, or clears it', !/showToTable|clearTable|tableWrite/.test(keyBlock));

    // ── no chrome, and the omissions are the feature ──
    // Every other page of the five mounts the shared header. This one must
    // not: what is on the screen is what the party is looking at. Asserted
    // rather than left to a comment, for the reason index.html's missing
    // stylesheet is asserted above.
    //
    // ALL THREE MATCH CODE RATHER THAN THE WORD - the attribute inside a tag,
    // the script tag, the property access. Written as bare word searches they
    // failed on the very comments in those files that explain the omissions,
    // which is a check policing prose. Both halves of that were true at once
    // and only the loud half showed.
    check('present mode mounts no app switcher',
      !/<[^>]*data-appnav/.test(presentHtml) && !/<script[^>]+appnav\.js/.test(presentHtml));
    // A caption is the one piece of the GM's text that reaches a screen the
    // party can see. It is set as textContent, and the page loads no escaping
    // helper because it writes no markup at all.
    // Both halves: neither writes markup, and the page loads no escaping
    // helper - the room view is why the shared module takes no ui adapter.
    check('the page writes no markup',
      !/\.innerHTML/.test(presentJs) && !/\.innerHTML/.test(pageJs) && !/<script[^>]+ui\.js/.test(presentHtml));
    check('and the caption is set as text', /\$\('caption'\)\.textContent/.test(presentJs));
    check('it reads the GM-only entry endpoint',
      /api\(`campaigns\/\$\{campaignId\}\/entries\/\$\{entryId\}`\)/.test(presentJs));
    // The shared half reaches its own group's API through the base the page
    // passes, never a hard-coded one.
    check('and through the base the page hands it',
      /api = global\.mcCampaign\.client\(opts\.base\)/.test(presentJs) && !/\/api\/[a-z-]+\//.test(presentJs)
        && /base: '\/api\/character-creator'/.test(pageJs));
    // A City Creator city (?city_id=, Phase 4c) is shown from the SERVER's
    // player view and nothing else - never the G.M.'s whole city, which this
    // page would then have to hide parts of. Drawn with DOM calls, so the
    // no-markup check above still covers it, and it adds no write.
    const cityPart = pageJs.slice(pageJs.indexOf('async function loadCity()'), pageJs.indexOf('mcPresent.start('));
    const calls = (s) => (s.match(/\bapi\(`/g) || []).length;
    check('a city is shown from the players\' view, and only from it',
      /api\(`cities\/\$\{cityId\}\/view`\)/.test(cityPart) && !/api\(`cities\/\$\{cityId\}`\)/.test(pageJs)
        // present.js's three: the entry, Reveal's PATCH, and the table's status
        // (The Table, phase 2). Show and Clear go through tableWrite(path).
        && calls(pageJs) === 1 && calls(presentJs) === 3, `${calls(pageJs)} + ${calls(presentJs)} api() calls`);

    // ── the way in, and the way back ──
    check('the setting view offers Present on a picture and on a page',
      /presentUrl\(i\.id\)/.test(setting) && /presentUrl\(\)/.test(setting));
    check('and the link carries the campaign and the page',
      /\$\{S\.presentHref\}\?campaign_id=\$\{encodeURIComponent\(cid\(\)\)\}&entry_id=/.test(setting)
        && /C\.setting\.html\(\{ presentHref: 'present\.html' \}\)/.test(dash));
    // Leaving lands on the page that was being presented rather than at the
    // top of the roster, which takes both ends: present.js names the page in
    // the URL it goes back to, and the dashboard opens what it is handed.
    check('leaving returns to the page it was presenting',
      /q\.set\('entry_id', entryId\)/.test(pageJs) && /'\/apps\/gm-tools\/'/.test(pageJs));
    check('and the dashboard reopens that page',
      /const openEntryId = /.test(dash) && /if \(D\.isGm && openEntryId\) await C\.setting\.open\(openEntryId\)/.test(dash));

    // ── the stage ──
    // The slice runs to the end of the file, which is where this block sits. A
    // section appended after it would be judged by these three as well - a
    // false failure, and the loud kind, which is the trade printCss's header
    // argues for over a slice that silently stops matching.
    // indexOf is guarded: a -1 would slice the file's last character, and the
    // negative checks below would then pass against one byte of nothing.
    const stageAt = css.indexOf('body.present {');
    const stage = stageAt === -1 ? '' : css.slice(stageAt);
    check('the present-mode block is in this app\'s stylesheet', stageAt !== -1,
      'styles.css has no `body.present {` block');
    // Black rather than --bg-primary, and the only page in the suite that
    // departs from the palette: this background is the surround of a
    // photograph rather than a surface the UI stands on.
    check('the stage is black and the picture is fitted, never cropped',
      /background:\s*#000/.test(stage) && /object-fit:\s*contain/.test(stage)
      && /max-height:\s*100dvh/.test(stage));
    check('and it still casts no shadow', stageAt !== -1 && !/box-shadow/.test(stage));
    check('the chrome fades when nothing is happening',
      /body\.present\.idle \.present-chrome \{ opacity: 0; \}/.test(stage));
  }

  // ---------- The campaign views are shared, and style nothing ----------
  // The notes, people, handouts, setting pages, ledger and present mode live in
  // shared/js/campaign/ so every game's campaign and GM pages use one copy, each
  // in its own look: the Palladium pages in this app's stylesheet, the Marvel
  // app in its standalone one. That holds only while the views carry NO style
  // of their own and reach nothing that belongs to one game - which is what a
  // quick fix inside one of them would quietly undo, so it is asserted here.
  section('The campaign views are shared, and style nothing');
  {
    const dir = join(repoRoot, 'shared', 'js', 'campaign');
    const files = readdirSync(dir).filter((f) => f.endsWith('.js')).sort();
    check('the views are all there',
      ['core.js', 'downscale.js', 'handouts.js', 'ledger.js', 'notes.js', 'people.js', 'present.js', 'setting.js']
        .every((f) => files.includes(f)), files.join(', '));
    // Code only: the files explain in comments what they must not do.
    const code = Object.fromEntries(files.map((f) => [f, readFileSync(join(dir, f), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')]));
    const offenders = (re) => files.filter((f) => re.test(code[f])).join(', ');

    check('no view writes a style', !offenders(/\bstyle=|\.style\.|<style|<link/),
      offenders(/\bstyle=|\.style\.|<style|<link/));
    // Every class a view emits is `mc-`, so a game styles all of them and none
    // leans on a class some other stylesheet happens to define. Read from the
    // class attributes and className assignments, with the string literals
    // inside a ${...} counted as the classes they are.
    const classTokens = (src) => {
      const out = [];
      for (const [, attr] of src.matchAll(/class="((?:[^"$]|\$\{[^}]*\})*)"/g)) {
        for (const [, lit] of attr.matchAll(/\$\{[^}]*?'([^']*)'[^}]*\}/g)) out.push(...lit.split(/\s+/));
        out.push(...attr.replace(/\$\{[^}]*\}/g, ' ').split(/\s+/));
      }
      for (const [, rhs] of src.matchAll(/className = ([^;]+);/g)) {
        for (const [, lit] of rhs.matchAll(/'([^']*)'/g)) out.push(...lit.split(/\s+/));
      }
      return out.filter(Boolean);
    };
    const tokens = files.flatMap((f) => classTokens(code[f]).map((t) => [f, t]));
    const foreign = tokens.filter(([, t]) => !t.startsWith('mc-')).map(([f, t]) => `${f}: ${t}`);
    check('and every class it emits is an mc- class', tokens.length > 100 && !foreign.length,
      foreign.join('; ') || `${tokens.length} class tokens read`);
    // The other direction, for THIS game: every mc- class is styled here, or
    // is on the short list of hooks nothing in this look needs to paint.
    // `mc-on` marks the setting page that is open, which the Palladium pages
    // have never coloured.
    const UNSTYLED = new Set(['mc-on']);
    const pal = readFileSync(join(appDir, 'styles.css'), 'utf8') + readFileSync(join(repoRoot, 'shared', 'styles.css'), 'utf8');
    const emitted = [...new Set(tokens.map(([, t]) => t))];
    const unstyled = emitted.filter((c) => !UNSTYLED.has(c) && !new RegExp(`\\.${c}(?![\\w-])`).test(pal));
    check('and the Palladium stylesheet styles each one', !unstyled.length, unstyled.join(', '));

    // The page's adapter is the only road to its helpers: no view calls ui.js,
    // a native dialog, or another game's globals by name.
    // A BARE call: `M.ctx.ui.escJs(v)` is the adapter's, and is the point.
    const reach = /(?<![.\w])(escHtml|escJs|openModal|closeModal|alert|confirm|prompt)\(/;
    check('no view reaches ui.js or a native dialog except through the adapter', !offenders(reach), offenders(reach));
    // Server code stays per group, so no view names a group's API: every URL
    // is built from the base the page passes.
    check('and no view names an API of its own', !offenders(/\/api\//), offenders(/\/api\//));
    for (const [page, script] of [['campaign', 'campaign.js'], ['gm-tools', 'dashboard.js']]) {
      const src = readFileSync(join(repoRoot, 'apps', page, script), 'utf8');
      check(`${script} hands the views this group's API and its adapter`,
        /C\.init\(\{\s*base: '\/api\/character-creator', campaignId,/.test(src)
          && /modal: \(text, opts\) => confirmDialog\(text, opts\)/.test(src)
          && /toast: \(text\) => flash\(text, true\)/.test(src));
    }
    // A delete question opens with focus on Cancel: the views pass
    // { danger: true }, and each page's adapter hands it on to confirmDialog.
    // Marvel's confirm() adapter takes text alone and ignores the extra argument.
    for (const [file, ask] of [['setting.js', 'Delete "'], ['table.js', 'Close the table?']]) {
      const at = code[file].indexOf(ask);
      check(`${file}: its "${ask}" question is a danger dialog`,
        at > 0 && /\{ danger: true \}\)\)\) return;/.test(code[file].slice(at, at + 400)));
    }
    for (const [page, script] of [['campaign', 'campaign.js'], ['gm-tools', 'dashboard.js']]) {
      const src = readFileSync(join(repoRoot, 'apps', page, script), 'utf8');
      check(`${script} clears a failure from #msg when the page reloads after a write`,
        /reload: \(\) => \{ flash\(''\); return load\(\); \}/.test(src));
    }
    // The views' request helper answers a failure the way this app's api()
    // does, so a caller reading err.status or err.detail (a 409's code, a
    // 422's violations) behaves the same whichever one it was handed. Both
    // are binders over fetchJson, whose own section in server-plumbing.mjs
    // proves the shape.
    const appApi = readFileSync(join(appDir, 'js', 'api.js'), 'utf8');
    check('and its requests fail the way api() does',
      /\bfetchJson\('\/api\/character-creator\/' \+ path, opts\)/.test(appApi)
        && /\bfetchJson\(root \+ path, opts\)/.test(code['core.js'])
        && !/\bfetch\(/.test(code['core.js']));

    // And by what it does: the helper and core.js run as a page loads them,
    // against a stubbed fetch.
    const { runInNewContext } = await import('node:vm');
    const viaClient = async (status, body, type) => {
      const asked = [];
      const page = { fetch: async (url) => {
        asked.push(url);
        return new Response(body, { status, headers: { 'content-type': type } });
      } };
      runInNewContext(readFileSync(join(repoRoot, 'shared', 'js', 'fetch-json.js'), 'utf8'), page);
      runInNewContext(readFileSync(join(dir, 'core.js'), 'utf8'), page);
      try { return { asked, value: await page.mcCampaign.client('/api/x/')('y') }; } catch (err) { return { asked, err }; }
    };
    const good = await viaClient(200, '{"a":1}', 'application/json');
    check('client(base) asks under its base and returns the parsed body',
      good.value?.a === 1 && good.asked.join() === '/api/x/y', good.err?.message || good.asked.join());
    const signIn = await viaClient(200, '<!doctype html>', 'text/html');
    check('a page in place of data rejects with notData and no status',
      signIn.err?.notData === true && signIn.err.status === undefined,
      signIn.err ? signIn.err.message : 'resolved ' + JSON.stringify(signIn.value));
    const clash = await viaClient(409, '{"error":"x","code":"y"}', 'application/json');
    check('and a 409 still carries its status and its code',
      clash.err?.message === 'x' && clash.err.status === 409 && clash.err.detail?.code === 'y', clash.err?.message);

    // So a page that loads core.js without the helper before it throws on its
    // first request. Every game's pages, read from disk.
    const corePages = readdirSync(join(repoRoot, 'apps'), { recursive: true })
      .map((f) => 'apps/' + String(f).replaceAll('\\', '/'))
      .filter((f) => f.endsWith('.html'))
      .map((f) => {
        const html = readFileSync(join(repoRoot, f), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
        const srcs = [...html.matchAll(/<script\b[^>]*\ssrc="([^"]+)"/g)]
          .map((m) => new URL(m[1], 'http://x/' + f).pathname);
        return { f, core: srcs.indexOf('/shared/js/campaign/core.js'), helper: srcs.indexOf('/shared/js/fetch-json.js') };
      })
      .filter((p) => p.core >= 0);
    // One page of each game must be in the list, so an empty read cannot pass.
    check('the pages that load core.js are found, in both games',
      ['apps/campaign/index.html', 'apps/marvel-heroes/campaign/index.html'].every((f) => corePages.some((p) => p.f === f)),
      corePages.map((p) => p.f).join(', '));
    for (const p of corePages) {
      check(`${p.f} loads the fetch helper before core.js`, p.helper >= 0 && p.helper < p.core,
        p.helper < 0 ? 'no fetch-json.js tag' : 'the tag comes after core.js');
    }
  }

  // ---------- api() is a binder over the shared fetch helper ----------
  // js/api.js adds this app's base path to fetchJson (shared/js/fetch-json.js)
  // and keeps no request code of its own. So a page that loads api.js without
  // the helper before it throws on its first request, and nothing sooner. The
  // pages are read from disk: one added tomorrow is held to it too.
  section('api() is a binder over the shared fetch helper');
  {
    const apiCode = readFileSync(join(appDir, 'js', 'api.js'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    check('js/api.js makes no fetch( call of its own', !/\bfetch\(/.test(apiCode),
      `${(apiCode.match(/\bfetch\(/g) || []).length} found`);

    const { groups } = JSON.parse(readFileSync(join(repoRoot, 'groups.json'), 'utf8'));
    const pages = readdirSync(join(repoRoot, 'apps'), { recursive: true })
      .map((f) => 'apps/' + String(f).replaceAll('\\', '/'))
      .filter((f) => f.endsWith('.html') && ownerOf(f, groups) === 'palladium')
      .map((f) => {
        const html = readFileSync(join(repoRoot, f), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
        // Resolved the way the browser does: the wizard names api.js relatively.
        const srcs = [...html.matchAll(/<script\b[^>]*\ssrc="([^"]+)"/g)]
          .map((m) => new URL(m[1], 'http://x/' + f).pathname);
        return { f, api: srcs.indexOf('/apps/character-creator/js/api.js'),
          helper: srcs.indexOf('/shared/js/fetch-json.js') };
      })
      .filter((p) => p.api >= 0);
    // The sheet is a page that must be in the list, so an empty read cannot pass.
    check('the pages that load js/api.js are found', pages.some((p) => p.f === 'apps/character-sheet/index.html'),
      pages.map((p) => p.f).join(', '));
    for (const p of pages) {
      check(`${p.f} loads the fetch helper before js/api.js`, p.helper >= 0 && p.helper < p.api,
        p.helper < 0 ? 'no fetch-json.js tag' : 'the tag comes after api.js');
    }
  }
}
