// The sheet's body in three column stacks, and the file that draws it.
//
// Lifted out of rendered-ui.mjs whole on 2026-12-31.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { appDir, repoRoot, check, section, wantSection, appPath } from '../harness.mjs';
import { printCss, functionBody } from './rendered-ui.mjs';

const SECTIONS = [
  'The sheet body, three column stacks',
  'Presentation is a separate file',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  // ---------- The sheet body, three column stacks ----------
  // The sheet used to show one tab at a time on a 1440 desktop, the same as on a
  // 390 phone, inside a 900px container sized for prose. It is now a three-column
  // body in its own container, with tabs demoted to a phone affordance.
  //
  // These checks pin the parts that fail SILENTLY. The loudest is the column
  // assignment: display: contents does not change the DOM tree, so a box left
  // unplaced does not error - it lands in whatever column has room, three columns
  // from the thing it belongs to. That is how the skills filter first rendered
  // above Psionics.
  section('The sheet body, three column stacks');
  {
    // The sheet's presentation lives in js/sheet-layout.js and its data logic
    // in sheet.js. This contract spans both, so both are read.
    const src = readFileSync(appPath('sheet.js'), 'utf8')
      + readFileSync(join(appDir, 'js', 'sheet-layout.js'), 'utf8');
    const css = readFileSync(join(appDir, 'styles.css'), 'utf8');
    const html = readFileSync(appPath('sheet.html'), 'utf8');

    check('the sheet has its own container',
      /\.wrap\.wrap-sheet \{ max-width: 1640px; \}/.test(css), 'wrap-sheet is gone');
    check('and sheet.html asks for it',
      /<main class="wrap wrap-sheet">/.test(html), 'sheet.html is back on the prose container');

    // N2's escape hatch existed only because .wrap was 900px.
    check('the skills escape hatch is gone with the container that caused it',
      !/\.tabpanel\[data-tab="skills"\] \{/.test(css), 'the width + translate hack is still here');

    // Tabs: a phone affordance, not the desktop default.
    check('panels dissolve by default',
      /^\.tabpanel \{ display: contents; \}/m.test(css), 'tabpanel is not display: contents');
    check('the tab bar is hidden by default',
      /^\.tabbar \{\s*display: none;[^}]*\}/m.test(css), 'the tab bar still shows on desktop');
    // A PHONE **OR ANY TOUCH SCREEN**, which is not the same as a narrow one.
    // An iPad Pro 13" is 1032px in portrait and 1376 in landscape, so the width
    // test alone handed the tablet these tabs were built for the desktop body:
    // 5,908px of scroll in portrait, against 1,225px on an 820px iPad Air
    // showing the same character.
    //
    // Anchored INSIDE the block with \s*, rather than spanning to it with
    // [\s\S]*?. The regex this replaces did span, and when the condition
    // changed it kept passing — by starting at an unrelated `.imp-row` media
    // query 600 lines earlier and finding these rules outside any 820-only
    // block at all. It was green and testing nothing.
    check('and both come back on a phone, or on any touch screen at any width',
      /@media \(max-width: 820px\), \(pointer: coarse\) \{\s*\.tabbar \{ display: flex; \}\s*\.tabpanel \{ display: none; \}/.test(css),
      'the tabs no longer return below 820px or on a touch device');
    check('and the body agrees with the tab bar about which layout is on',
      /@media \(max-width: 820px\), \(pointer: coarse\) \{\s*\.sheet-grid\.sheet-3 \{ grid-template-columns: 1fr; \}/.test(css),
      'the conditions have drifted: a tab bar over already-visible panels, or hidden panels with nothing to press');
    check('and a wide touch screen caps the single column',
      /@media \(pointer: coarse\) and \(min-width: 900px\) \{\s*\.sheet-grid\.sheet-3 \{ max-width: 900px;/.test(css),
      'an iPad in landscape drags a skills table across 1376px');

    // ── THE THIRD MODE: THE STRIP AS NAVIGATION (P5a, 2026-09-20) ──
    //
    // The two checks above are the two states this page had. A mouse on a wide
    // screen got the second one and no way to reach a section: 3,687px at
    // 1440x900 with a level-12 character, 4.1 screens, and THREE headings in
    // the whole document. The answer is not to hide panels on a laptop - the
    // check above still pins that it does not - so the strip is shown OVER the
    // already-visible panels and pressing one scrolls.
    check('the strip can be navigation instead of tabs',
      /^\.tabbar\.tabbar-sections \{ display: flex; \}/m.test(css),
      'the third mode is gone, so a laptop has no way to reach a section');
    // The class is what distinguishes the two visible states, so a bar over
    // visible panels can never be an accident of a media query.
    check('and only that class shows a bar over visible panels',
      /nav\.classList\.toggle\('tabbar-sections', !tabs\)/.test(src),
      'nothing adds the class, or something else does');

    // ONE CONDITION, THREE COPIES, AND THEY MUST BE ONE STRING. The stylesheet
    // warns that the bar and the panels disagreeing about which layout is on is
    // the failure here; sheet.js now carries a copy of the same query to decide
    // which of the two the strip is. Pinned rather than trusted.
    const TAB_MODE = '(max-width: 820px), (pointer: coarse)';
    const cssCopies = (css.match(/@media \(max-width: 820px\), \(pointer: coarse\)/g) || []).length;
    check('every copy of the tab-mode condition is the same string',
      cssCopies >= 2 && src.includes(`const TAB_MODE = '${TAB_MODE}'`),
      `${cssCopies} in the stylesheet, and sheet.js must hold the identical string`);
    check('and sheet.js decides the mode from it rather than from a width',
      /const tabModeMq = window\.matchMedia\(TAB_MODE\)/.test(src)
      && !/innerWidth\s*[<>]=?\s*820/.test(src),
      'a second, hand-rolled idea of where the breakpoint is');

    // THE TARGET IS A BOX, NEVER THE SLICE. `.tabpanel` is display: contents in
    // this mode, so it generates NO BOX: scrollIntoView does nothing, a
    // scroll-margin on it applies to nothing, and its rect is 0,0,0,0. Built
    // that way first and measured: every press "scrolled" to 0 and left the
    // section 486px behind the sticky header.
    check('a section scrolls to its first box, not to the slice',
      /\.tabpanel\[data-tab="\$\{tab\}"\] > \.box/.test(src)
      && /const target = sectionTarget\(tab\)/.test(src),
      'the scroll target is the display: contents element again');
    check('and the scroll offset is on .box for the same reason',
      /^\.box \{[^}]*\n  scroll-margin-top: calc\(var\(--header-h, 0px\) \+ var\(--sticky-h, 0px\)/m.test(css.replace(/\r\n/g, '\n'))
      && !/^\.tabpanel \{ scroll-margin-top/m.test(css),
      'scroll-margin sits on an element that generates no box');
    // The strip lives inside the sticky block, so showing it makes that block
    // taller than the height sizeSticky already published. Measured: 185px
    // recorded against a real bottom of 345, and every press landed 57px behind
    // the header.
    check('and the sticky height is re-measured after the strip appears',
      /sticky\.sizeSticky\(\);\s*\}/.test(src.slice(src.indexOf('function syncStripMode'))),
      'syncStripMode shows the bar and leaves --sticky-h stale');

    // A control that scrolls must not claim to be a tab: role="tab" promises a
    // panel swap, and aria-selected on it is a lie about state.
    check('the strip drops its tab roles when it is a nav',
      /el\.removeAttribute\('role'\);\s*el\.removeAttribute\('aria-selected'\);/.test(src),
      'the buttons still say role="tab" while they scroll');

    // THE OUTLINE. Three headings on a four-screen document, and the fix is not
    // a heading per panel: stackColumns files an element with no data-col as a
    // stray, so an <h2> added to a panel lands in column b with a console
    // warning. Measured: 7 panels became 10 and the page grew 568px. The box is
    // the section here, and it already had a title.
    const layout = readFileSync(join(appDir, 'js', 'sheet-layout.js'), 'utf8');
    check('every box title is a real heading',
      /<div class="box-title"><h2>\$\{title\}<\/h2>\$\{extra\}<\/div>/.test(layout),
      'the box title is a span again and the sheet has no outline');
    check('and the heading wraps the title alone, never the buttons',
      !/<h2>\$\{title\}\$\{extra\}/.test(layout),
      'the extra controls are inside the heading');
    check('and it is styled to change nothing on screen',
      /^\.box > \.box-title > h2 \{ margin: 0; font: inherit;/m.test(css),
      'the h2 brings its own size or margin');

    // ── PLAY MODE SUBTRACTS THE EDITING TOO (P5b, 2026-09-20) ──
    //
    // It already hid four record-keeping boxes, so "play mode only adds" was
    // never true - what it never subtracted is the editing inside the boxes it
    // KEEPS. On the Gear tab that was most of the screen: a quantity input, an
    // equipped checkbox, a remove button and an enchantment link on all 23
    // rows, then a six-field add form. Measured at 1350px on a level-12
    // character: the Equipment box is 2,803px on the sheet and 1,146px in play,
    // a row 111.6px against 44.9px, and 95 upkeep controls against none.
    check('play mode hides the controls that belong between sessions',
      /^body\.play-mode \.upkeep \{ display: none; \}/m.test(css),
      'the upkeep hook is gone and play mode shows the whole editor again');
    // THE BOX STAYS. Gear is "lookup a player does mid-session" per the rule
    // that hides the other four, and that is still true - what you carry is
    // exactly what you check mid-fight. Only the editing goes.
    check('and does NOT hide the boxes themselves',
      !/body\.play-mode \.box\[data-box="equipment"\]/.test(css)
      && !/body\.play-mode \.box\[data-box="armor"\]/.test(css),
      'play mode now hides gear or armor outright, which is not what was agreed');
    // A hidden input must never mean a hidden number. Same pairing as the pool
    // widget, and the gear row's mirror already existed for paper.
    check('a hidden control leaves its value on screen',
      /^\.read-value \{ display: none; \}/m.test(css)
      && /^body\.play-mode \.read-value \{ display: inline; \}/m.test(css),
      'the value mirror is gone, so play mode hides the quantity itself');
    check('and paper still gets that value too',
      /\.read-value \{ display: inline; \}/.test(printCss(css)),
      'the print block hides every input and no mirror replaces it');
    const rowSrc = functionBody(src, 'function inventoryRowsHtml()');
    check('inventoryRowsHtml is readable', !!rowSrc);
    const marked = (rowSrc || '').match(/class="upkeep"|btn-ghost upkeep/g) || [];
    check('the quantity, the equipped box and the remove button are all marked',
      marked.length >= 3, `${marked.length} marked — a gear row still leaves an editing control at the table`);
    // Armour takes damage at the table, so its stats stay editable and only the
    // destructive control is upkeep. Checked because the obvious sweep would
    // have marked the whole box. The slot is RENDERED: its template writes
    // `data-key="${k}"`, so no search of the source can see one stat's input.
    // Every marked tag is read, because a marked wrapper hides the stats too.
    const slotParts = [
      functionBody(readFileSync(join(repoRoot, 'shared', 'js', 'ui.js'), 'utf8'), 'function escHtml('),
      functionBody(src, 'function armorSlotHtml('),
    ];
    const slotConsts = ['ARMOR_KEYS', 'ARMOR_LABELS']
      .map((n) => (new RegExp(`^const ${n} = [^;]*;`, 'm').exec(src) || [null])[0]);
    const slotReady = [...slotParts, ...slotConsts].every(Boolean);
    check('the armour slot can be rendered', slotReady,
      'armorSlotHtml, escHtml or an ARMOR_ constant moved - the next check has nothing to read');
    const slotTags = slotReady
      ? new Function([...slotConsts, ...slotParts.map((b) => b + '\n}')].join('\n') + '\nreturn armorSlotHtml;')()(
        { name: 'Plate', ar: 14, mdc_current: 40, mdc_max: 50 }, 0, true).match(/<[a-z][^>]*>/g) || []
      : [];
    const slotMarked = slotTags.filter((t) => /\bclass="(?:[^"]*\s)?upkeep(?:\s[^"]*)?"/.test(t));
    check('but armour keeps the stats a hit changes',
      slotTags.some((t) => t.startsWith('<input') && t.includes('data-key="mdc_current"'))
      && slotMarked.length === 1 && /^<button\b[^>]*\bdata-armor-remove="0"/.test(slotMarked[0]),
      `only the remove button may be marked upkeep; marked: ${slotMarked.join(' ') || 'nothing'}`);
    check('and the player is told where the editing went',
      /class="muted small play-only"/.test(src)
      && /^body\.play-mode \.play-only \{ display: block; \}/m.test(css),
      'the editor vanishes with nothing saying how to get it back');

    // ── HIERARCHY: SPEND THE RANK data-col ALREADY CARRIES (P5c, 2026-09-20) ──
    //
    // BOX_COL has ranked every box since the column stacks shipped - `a` read
    // constantly, `b` scanned, `c` read a paragraph of - and spent all of it on
    // grid-column. Three ranks, one appearance.
    check('the three columns read as three ranks',
      /^\.box\[data-col="a"\] > \.box-title \{ color: var\(--text-primary\); \}/m.test(css)
      && /^\.box\[data-col="c"\] > \.box-title \{ color: var\(--text-muted\); \}/m.test(css),
      'the rank is back to being placement only');
    // Contrast on --bg-secondary, which is what a box title sits on:
    // --text-primary 14.18, --text-secondary 6.58, --text-muted 5.45. A 10px
    // 800-weight label is SMALL text and needs 4.5:1, so the quiet end keeps
    // 21% of headroom. The quiet end is the one to watch if this is ever
    // pushed further.
    // Computed, from the tokens as this stylesheet declares them: until
    // 2026-10-22 this only checked that the quiet rank was not re-pointed at a
    // louder token, which says nothing about the ratio.
    const token = (name) => (new RegExp(`^\\s*${name}:\\s*(#[0-9a-fA-F]{6});`, 'm').exec(css) || [])[1];
    const lum = (hex) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a, b) => (!a || !b ? 0 : (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05));
    const quiet = ratio(token('--text-muted'), token('--bg-secondary'));
    check('and the quiet end still clears 4.5:1', quiet >= 4.5,
      `--text-muted on --bg-secondary is ${quiet.toFixed(2)}:1`);
    // This file reserves --accent for what you can act on and says so twice.
    // A heading is not clickable, so the rank may not be spent on colour.
    check('and no rank is spent on the accent',
      !/\.box\[data-col="[ac]"\] > \.box-title \{ color: var\(--accent/.test(css),
      'a section label took the colour the Use button needs');
    check('prose gets a reading size to go with its measure',
      /^\.box\[data-col="c"\] \.box-body \{ font-size: 14px;/m.test(css),
      'three paragraphs of background still render at a skill table size');

    // THE DOCUMENT'S SUBJECT. The name went through box() like every other
    // title, so it rendered at 10px uppercase tracked to 0.18em - the same
    // treatment as "Bearing" - while the page's <h1> is the app's name.
    check('the character name is the identity box, hooked by a class',
      /const box = \(title, body, extra = '', cls = ''\)/.test(layout)
      && /class="box\$\{cls \? ' ' \+ cls : ''\}"/.test(layout)
      && /`, '', 'identity'\)\}/.test(src),
      'the name box has no stable hook again - data-box is derived from the title');
    check('and the name is a name rather than a label',
      /^\.box\.identity > \.box-title > h2 \{[\s\S]*?text-transform: none;/m.test(css)
      && /^\.box\.identity > \.box-title > h2 \{[^}]*font-size: 26px;/m.test(css),
      'the character name is uppercase and 10px again');

    // PAPER IS NOT A SCREEN. Both of the above have to stop at the print block:
    // a 26px name on a 10pt sheet, and three ink weights where ink is ink.
    const printed = printCss(css);
    check('the name prints at a size paper can afford',
      /\.box\.identity > \.box-title > h2 \{ font-size: 13pt;/.test(printed),
      'the 26px name reaches paper');
    check('and the three ranks collapse to ink',
      /\.box\[data-col="a"\] > \.box-title,\s*\.box\[data-col="c"\] > \.box-title \{ color: #000; \}/.test(printed),
      'a printed label is grey because a screen needed a hierarchy');

    // ── 44px MEANS 44px (P5d, 2026-09-20) ──
    //
    // The play-mode header has claimed "44px tap targets" since play mode
    // shipped, and the .play-dice comment says "Same 44px target as the amount
    // buttons". Both rules said 40. Measured at 375x812 in play mode on a
    // level-12 character: 65 of 94 visible controls were under 44px in some
    // dimension - the claim held for the tab strip and the roll buttons, which
    // is where it was written, and nowhere else. After this: ZERO under 44 in
    // HEIGHT outside the shared header.
    const target44 = [
      ['the amount chips and Damage', /\.play-amt button \{\s*min-width: 44px; min-height: 44px;/],
      // The percentile lost its own row in P5e and now takes the amount
      // strip's size, which is the rule directly above. What it must not lose
      // is the 44px, so this asserts it is in that strip rather than styled
      // loose somewhere with its own number.
      ['the bare percentile', /#play-actions \.pct \{ color: var\(--text-secondary\); padding: 0 12px; \}/],
      ['any other amount', /\.play-amt-custom \{ width: 64px; min-height: 44px;/],
      ['where the hit lands', /\.play-hit-to \{ min-height: 44px;/],
      ['the melee reset glyph', /\.play-melee button\.ghost \{ color: var\(--text-secondary\); min-width: 44px; \}/],
      ['a power chip', /\.pw-chip \{\s*min-height: 44px;/],
      ['the weapon buttons', /\.play-melee button \{\s*min-height: 44px;/],
    ];
    for (const [what, re] of target44) {
      check(`${what} is a 44px target`, re.test(css), 'still 40px, against the claim two comments make');
    }
    // The two big groups, and they are play-mode only ON PURPOSE: 44px on 33
    // override inputs adds ~360px to the column that is already the longest
    // thing on the page, and the sheet is read with a pointer as often as a
    // thumb. Play mode is the mode that says it is for a table.
    check('the override inputs and small buttons grow for a thumb',
      /^body\.play-mode \.mini-in \{ min-height: 44px; \}/m.test(css)
      && /^body\.play-mode \.btn\.btn-sm \{ min-height: 44px; \}/m.test(css),
      'the 33 dashed override inputs are 33px tall again');
    check('and so does the name that opens an item',
      /^body\.play-mode \.power-toggle \{ min-height: 44px; display: inline-flex;/m.test(css),
      'the control that opens a spell is 17px tall again');
    // Read by selector, not by the text a rule opens with: the base rule is
    // `.mini-in, .mc-mini {`, so a search for `.mini-in {` found no rule at all.
    const sheetInputs = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/^([^\s@{}][^{}]*)\{([^{}]*)\}/gm)]
      .map((m) => ({ on: m[1].split(',').map((s) => s.trim())
        .filter((s) => /\.mini-in(?![\w-])/.test(s) && !s.startsWith('body.play-mode')), body: m[2] }))
      .filter((r) => r.on.length);
    check('the sheet input has a base rule to read', sheetInputs.some((r) => r.on.includes('.mini-in')),
      'no top-level rule names .mini-in - the next check has nothing to read');
    const tallInputs = sheetInputs.filter((r) => /(?:^|[;\s])min-height:\s*44px/.test(r.body));
    check('but the SHEET keeps its density', tallInputs.length === 0,
      `the 44px went global and the sheet grew by a column: ${tallInputs.map((r) => r.on.join(', ')).join('; ')}`);

    // ── UI-AUDIT F58: the pool strip on paper (2026-09-20) ──
    //
    // Measured from the PDF's own content streams, not a screenshot: a
    // 720x51pt rect filled `0.039 0.059 0.055` - #0A0F0E, --bg-primary - with
    // the three cards on it at #1E2724. THE BAND WAS .sheet-sticky, not the
    // cards, which is why the parent is the rule that matters: whitening
    // .vital alone would have left three white holes punched in a black band.
    check('the sticky block does not print its screen ground',
      /\.sheet-sticky \{ background: #fff !important; \}/.test(printed),
      'the pool strip prints as a black band again');
    check('and neither do the pool cards',
      /\.vital \{\s*background: #fff !important;/.test(printed),
      'the three cards print dark on white paper');
    // The one thing here that ADDS to the page. `.vital { border-color: #999 }`
    // in the same block is later than the screen rule and equal in
    // specificity, so on paper which pool is which was carried by nothing.
    check('but the per-pool tone is re-asserted on paper',
      /\.vital \{[^}]*border-top-color: var\(--tone, #999\);/.test(printed),
      'the H.P./S.D.C./P.P.E. edges print grey and say nothing');
    // The labels were never the problem - they read as invisible against a
    // black ground. #333 on white is 12.6:1, and that rule governs two other
    // selectors, so F58's proposed #000 is deliberately NOT taken.
    check('and the shared label rule is left alone',
      /\.field > \.lbl, \.skill-head th, \.vital \.lbl \{ color: #333 !important; \}/.test(printed),
      'the label colour moved, taking .field and .skill-head with it');

    // ── UI-AUDIT F57 option A: shrink it before it is uploaded ──
    //
    // This platform cannot resize an image (docs/pages-to-workers-migration.md
    // row: Workers yes, Pages no), so the only place the bytes can be made
    // smaller is before they leave the browser.
    // The picture upload is the shared setting view's (shared/js/campaign/),
    // and the downscaler moved beside it, so every game's GM page has both.
    const campaignJs = join(repoRoot, 'shared', 'js', 'campaign');
    const down = readFileSync(join(campaignJs, 'downscale.js'), 'utf8');
    const gmHtml = readFileSync(join(repoRoot, 'apps', 'gm-tools', 'index.html'), 'utf8');
    // Matched as SCRIPT TAGS, not as bare filenames: the comment above the tag
    // names the file it loads before, and a plain indexOf found that first and
    // reported the order backwards. The same shape of mistake the appnav
    // checks make.
    const tagAt = (f) => gmHtml.indexOf(`<script src="${f}"`);
    check('the downscaler is loaded before the view that uses it',
      tagAt('/shared/js/campaign/downscale.js') > 0
      && tagAt('/shared/js/campaign/downscale.js') < tagAt('/shared/js/campaign/setting.js'),
      'downscale.js is missing or loads after setting.js');
    // THE TABLE'S PANEL IS ON THE PAGE A CAMPAIGN CLICK LANDS ON. It shipped on
    // the Campaign page alone, and the campaign list sends a click on the
    // campaign's name to GM Tools (the Campaign page is the small Notes button
    // beside it), so on production the GM never saw Open the table. The
    // landing page is read off the list's own first link, so a list that moves
    // the click moves this check with it.
    const listSrc = readFileSync(join(repoRoot, 'apps', 'character-creator', 'js', 'campaign-list.js'), 'utf8');
    const landing = (listSrc.match(/href="\/apps\/([a-z-]+)\/\?campaign_id=/) || [])[1];
    const landHtml = landing ? readFileSync(join(repoRoot, 'apps', landing, 'index.html'), 'utf8') : '';
    const landJs = [...landHtml.matchAll(/<script src="([^/"][^"]*)"/g)]
      .map((m) => readFileSync(join(repoRoot, 'apps', landing, m[1]), 'utf8')).join('\n');
    check(`the page a campaign click lands on (${landing || 'none found'}) shows The Table's panel`,
      !!landing && landHtml.includes('<script src="/shared/js/campaign/table.js"')
      && /\.table\.load\(\)/.test(landJs) && /\.table\.html\(\)/.test(landJs),
      'table.js is not loaded there, or the page never loads or draws the panel');
    // THE HEADER COMES FROM THE BLOB. The server reads that one header for the
    // R2 key's extension, the stored content_type AND the Content-Type it
    // serves later, so a re-encoded blob described by the original file's type
    // is wrong in three places at once. The finding's text omitted this.
    const dashSrc = readFileSync(join(campaignJs, 'setting.js'), 'utf8');
    const upload = functionBody(dashSrc, 'async function uploadPicture(');
    check('the upload describes what it actually sends',
      !!upload && /const body = await downscale\.toUpload\(file\);/.test(upload)
      && /'Content-Type': body\.type/.test(upload) && !/'Content-Type': file\.type/.test(upload),
      'the request still names the original file type');
    // GIF IS NEVER RE-ENCODED: canvas.toBlob cannot write image/gif, browsers
    // fall back to PNG, and an animated gif would be flattened to one frame.
    check('gif is left alone rather than flattened',
      /REENCODABLE = new Set\(\['image\/jpeg', 'image\/png', 'image\/webp'\]\)/.test(down),
      'gif can reach the canvas, and an animated one comes back as one frame');
    check('the type survives the round trip',
      /blobFrom\(canvas, file\.type\)/.test(down),
      'a PNG can come back as a JPEG, losing its transparency');
    // A small PNG re-encoded can come out BIGGER, which would push a picture
    // towards the 5MB cap rather than away from it.
    check('a re-encode that made things worse is discarded',
      /if \(!out \|\| out\.size >= file\.size\) return file;/.test(down),
      'a bigger blob can be uploaded in place of the original');
    check('and nothing here can block an upload',
      /catch \{\s*return file;/.test(down) && /if \(longest <= maxEdge\) \{ bmp\.close\?\.\(\); return file; \}/.test(down),
      'a canvas that misbehaves now costs the GM their picture');
    // The copy said "Up to 5MB each", which stopped being what a GM runs into.
    check('the copy says what now happens',
      !/Up to 5MB each/.test(dashSrc) && /shrunk to\s*\$\{downscale\.MAX_EDGE\}px/.test(dashSrc),
      'the upload hint still promises a cap the GM rarely meets');
    // ── UI-AUDIT F59: the other half, in a different app ──
    //
    // F57 fixed campaign pictures. NPC portraits upload from apps/campaign and
    // were left at full size, painted at 34px and 120px. The check above reads
    // apps/gm-tools/index.html ONLY, so it could not have noticed.
    const campHtml = readFileSync(join(repoRoot, 'apps', 'campaign', 'index.html'), 'utf8');
    const campSrc = readFileSync(join(campaignJs, 'people.js'), 'utf8');
    // THE PATH IS THE PART THE FINDING GOT WRONG. It proposed `js/downscale.js`,
    // and apps/campaign has no js/ directory - that tag 404s, leaves `downscale`
    // undefined, and every portrait upload dies in uploadPortrait's own catch.
    // Matched as a script tag with the absolute src, so a relative one fails
    // here rather than in a GM's browser.
    const campTagAt = (f) => campHtml.indexOf(`<script src="${f}"`);
    check('the campaign page loads the downscaler by absolute path',
      campTagAt('/shared/js/campaign/downscale.js') > 0
      && campTagAt('/shared/js/campaign/downscale.js') < campTagAt('/shared/js/campaign/people.js'),
      'downscale.js is missing, relative, or loads after people.js');
    // The same three-places rule as F57: the server reads this one header for
    // the R2 key's extension, the stored content_type and what it serves back.
    const portraitUp = functionBody(campSrc, 'async function uploadPortrait(');
    check('the portrait upload describes what it actually sends',
      !!portraitUp
      && /const body = await downscale\.toUpload\(file, PORTRAIT_MAX_EDGE\);/.test(portraitUp)
      && /'Content-Type': body\.type/.test(portraitUp)
      && !/'Content-Type': file\.type/.test(portraitUp),
      'the portrait request still names the original file type');
    // A PORTRAIT WANTS A SMALLER CAP THAN A MAP, and the cap is destructive -
    // the object in R2 is the only copy. A named constant beside the two paint
    // sizes, not a literal at the call site.
    const portraitCap = /const PORTRAIT_MAX_EDGE = (\d+);/.exec(campSrc);
    check('the portrait cap is named, and smaller than the picture cap',
      !!portraitCap && Number(portraitCap[1]) < 2048 && Number(portraitCap[1]) >= 360,
      'the portrait cap is missing, is the map cap, or is under the 120px square at DPR 3');
    // The helper's second parameter is what makes that possible. If it loses
    // its default, gm-tools starts uploading undefined-sized pictures.
    check('the helper still takes a cap and still has a default',
      /async function toUpload\(file, maxEdge = MAX_EDGE\)/.test(down),
      'toUpload no longer takes a per-caller cap, or lost its default');

    // ── THE BAR CARRIES THE CONTROLS (P5e, 2026-09-20) ──
    //
    // Measured on the Gear tab at 375 wide, 2,873px of page: Damage was off
    // screen by the halfway mark and the amount chips by the bottom, while the
    // fixed strip - the only band a thumb can always reach - held a read-only
    // roll result and NOTHING pressable.
    check('the combat controls live in the fixed bar',
      /<div id="play-roll-bar"[\s\S]{0,200}<div id="roll-line"[^>]*>/.test(src)
      && /\$\{playActionsHtml\(w\)\}/.test(src),
      'the bar is a text strip again and Damage scrolls away');
    // MOVED, NOT COPIED. Two amount strips would be two places to keep in
    // step, which is the drift this app paid for with the save list and the
    // pool widgets. There is one Damage button in the file.
    check('and they moved rather than being duplicated',
      (src.match(/onclick="quickDamage\(\)"/g) || []).length === 1
      && (src.match(/onclick="setPlayAmt\(/g) || []).length === 1,
      'there are two Damage buttons or two amount strips to keep in step');
    // A roll rewrites the LINE, never the bar - otherwise pressing Damage
    // rebuilds the button that was pressed, mid-press. Four writers of the
    // line: a roll, an armour hit, the history toggle, and an overflow offer
    // put back after the server refused it.
    check('a roll rewrites the line and not the bar',
      !/\$\('play-roll-bar'\)/.test(src) && (src.match(/\$\('roll-line'\)/g) || []).length === 4,
      'a roll rebuilds the controls it was triggered from');
    // The height is measured, not written down: the bar is two rows on a phone
    // and one on a laptop, so no constant is right at both.
    check('and the page reserves the height it actually has',
      /body\.play-mode \{ padding-bottom: calc\(var\(--play-bar-h, 72px\) \+ 12px\); \}/.test(css)
      && /--play-bar-h/.test(readFileSync(join(appDir, 'js', 'sticky.js'), 'utf8')),
      'play mode reserves a constant 72px for a bar that is 144px on a phone');

    // Column assignment. Every box the body holds must be placed.
    const colBlock = src.slice(src.indexOf('const BOX_COL'), src.indexOf('};', src.indexOf('const BOX_COL')));
    const assigned = [...colBlock.matchAll(/'?([a-z-]+)'?\s*:\s*'([abc])'/g)].map((m) => m[1]);
    check('there is a single column table', assigned.length > 0, 'BOX_COL is gone');

    // Titles come from box('...') calls; the name header is a template literal
    // and is deliberately unplaced, so only quoted titles are required to map.
    const titles = [...src.matchAll(/\bbox\('([^']+)'/g)].map((m) => m[1]);
    // THE POWERS BOX IS NOT IN THAT SWEEP, and that is why this section passed
    // while a box went unplaced. It chooses its title with a ternary -
    // `box(cond ? 'Powers' : 'Psionics &amp; Magic', ...)` - so its first
    // argument is not a plain literal and the pattern above sees neither side.
    // `psionics-magic` was mapped and `powers` was not.
    //
    // An unplaced box is not merely misplaced. `placeable` recurses PAST it to
    // the leaves and files each leaf into a column separately, which destroys
    // every `.power-row` wrapper inside it and drops the name of any power whose
    // name is bare text rather than a description button. Seen on a real sheet,
    // not predicted: 267 "no column for" warnings and no power names at all.
    // BOOK-INGEST-AUDIT F76.
    //
    // Both slugs are named rather than derived, because deriving them is what
    // failed: three attempts at a general pattern either missed the ternary or
    // scraped `field()` labels out of a neighbouring one. A narrow check that
    // runs beats a general one that cries wolf.
    titles.push('Powers', 'Psionics &amp; Magic');
    const slug = (t) => t.replace(/<[^>]*>/g, '').replace(/&amp;/g, ' ')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const unplaced = titles.map(slug).filter((s) => !assigned.includes(s));
    check('every box in the body is assigned a column', unplaced.length === 0,
      `unplaced: ${unplaced.join(', ')} — an unplaced box lands wherever there is room`);

    // The skill boxes are built through a helper, so their titles are not literals
    // at the box() call. They are the widest thing on the sheet and must be in b.
    for (const s of ['class-skills', 'related-skills', 'secondary-skills', 'skill-programs']) {
      check(`${s} is in the wide column`, assigned.includes(s) && /(['"]?)class-skills\1?: 'b'/.test(colBlock) !== null
        && new RegExp(`'${s}': 'b'`).test(colBlock), `${s} is not in column b`);
    }

    // An empty skillBox prints "None.", so the programs box is drawn only when
    // there is a program skill: almost no character has one.
    check('the Skill Programs box is drawn only for a character with program skills',
      /\$\{byType\('program'\)\.length \? skillBox\('Skill Programs', byType\('program'\)\) : ''\}/
        .test(readFileSync(join(repoRoot, 'apps/character-sheet/sheet.js'), 'utf8')),
      'every other sheet shows an empty Skill Programs box');

    // THE GRID PLACES THE STACKS. It used to place every box, and a box in a
    // grid row is as tall as the tallest box in that row - which is where the
    // 3281px of dead space came from. The child combinator is what keeps these
    // rules off the boxes INSIDE a stack: they carry data-col too, because it is
    // what stackColumns() reads, and they are not grid items.
    check('the stacks are placed by attribute, not by source order',
      /\.sheet-grid\.sheet-3 > \.sheet-col\[data-col="a"\] \{ grid-column: 1; \}/.test(css)
      && /\.sheet-grid\.sheet-3 > \.sheet-col\[data-col="b"\] \{ grid-column: 2; \}/.test(css)
      && /\.sheet-grid\.sheet-3 > \.sheet-col\[data-col="c"\] \{ grid-column: 3; \}/.test(css),
      'a column rule is missing');
    check('and the boxes themselves are not placed at all any more',
      !/\.sheet-grid\.sheet-3 \[data-col="[abc]"\] \{ grid-column/.test(css),
      'a bare [data-col] rule is back; it sets grid-column on things that are not grid items');

    // A stack, not a fourth grid. Rows are the whole of what this removes.
    check('a stack is a stack',
      /\.sheet-col \{ display: flex; flex-direction: column; gap: 14px; min-width: 0; \}/.test(css),
      '.sheet-col is not a flex column');
    check('and something builds them',
      /function stackColumns\(/.test(src)
      && /stackColumns\(\$\('app'\)\.querySelector\('\.sheet-body'\)\)/.test(src),
      'stackColumns is not defined, or render() never calls it');

    // Everything the pass moves is found BY data-col. A node without one is a
    // stray: filed under b with a console warning, which is a signal nobody is
    // watching for. These three are the nodes that are not plain boxes.
    check('the skills filter carries a column, or it drifts',
      /<div class="pick-filter noprint" data-col="b">/.test(src),
      '.pick-filter has no column and will be filed as a stray');
    check('the granted block is placed as a unit',
      /<div id="granted-block" class="sheet-grid" data-col="b"/.test(src),
      'refreshGranted() would write boxes into a container with no column of its own');
    check('and the hand-built Stage box is placed from the same table',
      /<div class="box noprint" data-box="stage" data-col="\$\{BOX_COL\.stage\}">/.test(src)
      && /stage: 'a'/.test(colBlock),
      'the Stage box is unplaced, or BOX_COL no longer decides where it goes');

    // Stage is the reason the stray path exists: it was built by hand rather
    // than through box(), so the title scan above never saw it, and it placed on
    // `auto` for as long as the three columns existed. Any future hand-built box
    // would do the same, so they are counted rather than trusted.
    const handBuilt = [...src.matchAll(/<div class="box(?:"|\s[^"]*")([^>]*)>/g)]
      .filter((m) => !m[1].includes('data-col')).map((m) => m[0]);
    check('every hand-built box carries one', handBuilt.length === 0,
      `unplaced: ${handBuilt.join(' ')} - box() adds data-col, hand-written markup does not`);

    // One column, and the tabs with it. The stacks dissolve rather than collapse,
    // or a tab whose boxes span two columns would be split down the page by an
    // assignment that has nothing left to say. The gap is the older bug: a
    // display: block panel stacked its margin-less boxes flush, measured 0, 0, 0
    // at 390px.
    const phoneBlock = css.slice(css.indexOf('@media (max-width: 820px)',
      css.indexOf('@media (max-width: 1180px)'))).slice(0, 400);
    check('a phone dissolves the stacks',
      /\.sheet-grid\.sheet-3 > \.sheet-col \{ display: contents; \}/.test(phoneBlock),
      'below 820px the stacks stay and split each tab down the page');
    check('and spaces the boxes of the open tab',
      /\.sheet-grid\.sheet-3 \.tabpanel\.on \{ display: flex; flex-direction: column; gap: 14px; \}/.test(phoneBlock),
      'the open tab stacks its boxes flush, with no rule between any two');

    // Prose keeps a measure; the sheet around it does not have to.
    check('prose is capped where it lives',
      /\[data-box="journal"\] \.box-body/.test(css) && /max-width: 66ch/.test(css),
      'the journal has no reading measure');

    // PAPER IS NOT A 1640px SCREEN. Every one of these was measured: without them
    // the printed sheet went from seven pages to eight.
    const printBlock = printCss(css);
    // Phase 4 held paper still by putting the body back to a plain block and
    // restoring the inner grids - the layout paper had before that phase.
    // Phase 7 replaced the hold with a real print layout: the body flows in
    // two columns and the inner grids dissolve into that flow. What both
    // versions assert is the same thing, which is that paper does not inherit
    // the three-column screen body.
    check('paper does not inherit the three-column body',
      /\.sheet-grid\.sheet-3 \{[^}]*display: block;/.test(printBlock)
      && !/\.sheet-grid\.sheet-3 \{[^}]*grid-template-columns: 296px/.test(printBlock),
      'print inherits the three-column screen grid');
    // The print layout it has instead (two columns, column assignments and
    // the prose cap released, the pool value at a paper size) is pinned in
    // 'The printed sheet' below.
    // Multicol FLOWS one column into the next, so three stacks standing in the
    // way is three columns of boxes inside two columns of page.
    check('and dissolves the stacks so the boxes reach the flow',
      /\.sheet-grid\.sheet-3 > \.sheet-col \{ display: contents; \}/.test(printBlock),
      'the stacks survive into print and the multicol sees three items');
  }

  // ---------- Presentation is a separate file ----------
  // sheet.js is data logic - fetch a character, derive its numbers, save edits,
  // reconcile play events. js/sheet-layout.js is what the sheet looks like. The
  // split only means anything if it keeps holding, so these pin it: the helpers
  // live in the module, sheet.js does not redefine them, and the module does not
  // learn about application state.
  section('Presentation is a separate file');
  {
    const sheet = readFileSync(appPath('sheet.js'), 'utf8');
    const layout = readFileSync(join(appDir, 'js', 'sheet-layout.js'), 'utf8');
    const html = readFileSync(appPath('sheet.html'), 'utf8');

    check('the module exposes one global, like derive.js and rules.js',
      /global\.sheetLayout = \{/.test(layout), 'sheetLayout is not exposed');
    check('and sheet.html loads it before sheet.js',
      html.indexOf('js/sheet-layout.js') > -1
      && html.indexOf('js/sheet-layout.js') < html.indexOf('src="sheet.js"'),
      'the module loads after the file that destructures it');

    for (const name of ['poolCard', 'box', 'field', 'boxSlug']) {
      check(`${name} is defined in the module`,
        new RegExp(`(function|const) ${name}\\b`).test(layout),
        `${name} is not in sheet-layout.js`);
      check(`and sheet.js does not redefine ${name}`,
        !new RegExp(`^\\s*(function|const) ${name}\\b`, 'm').test(sheet),
        `${name} has drifted back into sheet.js`);
    }

    // The whole point of the split. A presentation file that reads C is a second
    // place that knows what a character is, which is the thing being undone.
    // onclick strings are excluded: they are HTML the page evaluates, not a
    // dependency of this module.
    check('the module never reads application state',
      !/\bC\.(data|items|journal|cls|canWrite|isGm|playMode)\b/
        .test(layout.replace(/onclick="[^"]*"/g, '')),
      'sheet-layout.js reaches for C outside an onclick string');
    check('paintPool is handed the data instead of fetching it',
      /function paintPool\(key, data(, conflicts)?\)/.test(layout),
      'paintPool still reaches for C');
    // `poolData()` since BOOK-INGEST-AUDIT F74: still ONE place, and it hands
    // back C.data itself unless a second form's pools are showing.
    check('and sheet.js supplies it in one place, not seven',
      (/const paintPool = \(key\) => sheetLayout\.paintPool\(key, C\.data[^)]*\);/.test(sheet)
        || (/const paintPool = \(key\) => sheetLayout\.paintPool\(key, poolData\(\), C\.conflicts\);/.test(sheet)
          && /if \(!formOn\(\)\) return C\.data;/.test(sheet))),
      'each call site supplies the character data separately');
  }
}
