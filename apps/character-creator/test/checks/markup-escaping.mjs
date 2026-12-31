// A value on its way into markup: the shared escapers themselves, and the
// wizard's use of them.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { appDir, repoRoot, check, section, appPath, wantSection } from '../harness.mjs';

const SECTIONS = ['Escaping a value into markup', 'Wizard markup escapes what it is handed'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- 1a2. Escaping a value into markup ----------
// Two contexts, two escapes, and for a long time one function.
//
// escHtml was textContent -> innerHTML, which does not escape `"`, and 25 call
// sites put its result inside a double-quoted attribute. A gear row named
// "Rolling Thunder" All-Purpose Vehicle rendered its Name input EMPTY; a
// skill's bonuses JSON rendered as value="{" plus the rest of the JSON
// reparsed as attribute names, and saving that row wrote `{` back over the
// bonuses.
//
// The inline handlers had the mirror of it: escHtml(v).replace(/'/g, '&#39;')
// in six places, which is correct for the attribute and wrong for the JS
// inside it - an attribute is entity-decoded BEFORE its contents are parsed as
// JavaScript, so &#39; hands the apostrophe back to the string literal it was
// meant to escape.
//
// These are behavioural rather than textual: the two functions are pure now,
// so the test runs them, decodes the result the way a browser would, and
// requires the value that comes back out to be the value that went in.
section('Escaping a value into markup');
{
  const ui = readFileSync(join(repoRoot, 'shared', 'js', 'ui.js'), 'utf8');
  const start = ui.indexOf('function escHtml');
  const jsStart = ui.indexOf('function escJs', start);
  const end = ui.indexOf('\n}', jsStart) + 2;
  check('shared/js/ui.js exports both escapes',
    start !== -1 && jsStart !== -1, 'escHtml or escJs is gone');
  const { escHtml: eh, escJs: ej } =
    new Function(ui.slice(start, end) + '\nreturn { escHtml, escJs };')();

  // How a browser reads an attribute value back.
  const decode = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&amp;/g, '&');

  const cases = [
    ['"Rolling Thunder" All-Purpose Vehicle', 'a gear name that carries quotes'],
    ['{"attributes":{"PS":1},"combat":{"roll":2}}', "a skill's bonuses JSON"],
    ["Dragon's Claw", 'an apostrophe'],
    ['A & B <tag>', 'an ampersand and a tag'],
    ['back\\slash', 'a backslash'],
  ];
  const attrBad = cases.filter(([v]) => decode(eh(v)) !== v).map(([, w]) => w);
  check('a value survives value="..." and comes back out whole', attrBad.length === 0,
    `broken: ${attrBad.join('; ')}`);

  // eslint-disable-next-line no-eval -- this IS the thing being tested: the
  // string the browser hands to the JS parser after decoding the attribute.
  const jsBad = cases.filter(([v]) => {
    try { return eval("'" + decode(ej(v)) + "'") !== v; } catch { return true; }
  }).map(([, w]) => w);
  check('and survives onclick="fn(\'...\')" as a JS string literal', jsBad.length === 0,
    `broken: ${jsBad.join('; ')}`);

  check('escHtml escapes the quote it used to leave alone',
    eh('"') === '&quot;', 'escHtml is back to a text-node-only escape');
  // Coercion is what 200-odd call sites were written against.
  check('and coerces the way the textContent setter did',
    eh(null) === '' && eh(undefined) === 'undefined' && eh(12) === '12',
    'null/undefined/number no longer stringify as they did');

  // The workarounds this replaces. Each was correct about the attribute and
  // wrong about what the attribute contained, and each carried a comment
  // saying escHtml leaves quotes alone - which is now false.
  // Comments stripped first. Both files that lost a workaround now carry a
  // comment SAYING what the workaround was, which reads to a naive search
  // exactly like the workaround - the same trap the landing-page check names.
  // The campaign views that moved to shared/js/campaign/ are read too: the
  // people view is where the O'Brien bug lived.
  const consumers = [...['sheet.js', 'app.js', 'campaign.js', 'catalog.js'].map(appPath),
    ...['notes.js', 'people.js', 'handouts.js', 'ledger.js', 'setting.js']
      .map((f) => join(repoRoot, 'shared', 'js', 'campaign', f))]
    .map((f) => readFileSync(f, 'utf8'))
    .join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  check('no call site still patches the apostrophe by hand',
    !/replace\(\/'\/g, ?['"]&#39;['"]\)/.test(consumers),
    "an escHtml(...).replace(/'/g,'&#39;') is back; it breaks the handler it is meant to fix");
  check('and none still patches the double quote by hand',
    !/replace\(\/"\/g, ?'&quot;'\)/.test(consumers),
    'a second escaping pass is back; escHtml does it now');

  // ONE ESCAPER, SITE-WIDE. Every group's browser files are read here, since
  // this suite runs whatever a change touches. Server code is out of reach on
  // purpose: a Function cannot load a browser script.
  //
  // An escaper body is a .replace() that WRITES &amp; or &lt;, or whose pattern
  // is a character class holding both & and <, or a textContent round trip.
  // Each call's own arguments are cut out first, so a call that only READS an
  // entity (.replace(/&amp;/g, ' ')) passes, whatever is chained after it.
  const escaperBody = (js) => {
    const trip = /\.(?:textContent|innerText)\s*=[^;]*;\s*return\s+[\w.]+\.innerHTML/.exec(js);
    if (trip) return trip[0];
    const call = /\.replace(?:All)?\(\s*(\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\[\n])+\/[a-z]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|[\w.]+)\s*,/g;
    for (let m; (m = call.exec(js));) {
      // To the paren that closes the call, stepping over quoted strings.
      let depth = 1, i = call.lastIndex;
      for (; i < js.length && depth; i++) {
        const quoted = /^(['"`])(?:\\[\s\S]|(?!\1)[^\\])*\1/.exec(js.slice(i, i + 400));
        if (quoted) i += quoted[0].length - 1;
        else if (js[i] === '(') depth++;
        else if (js[i] === ')') depth--;
      }
      const cls = /\[((?:\\.|[^\]\\])*)\]/.exec(m[1])?.[1] ?? '';
      if (/&(?:amp|lt|#0*38|#0*60|#x26|#x3c);/i.test(js.slice(call.lastIndex, i)) || (cls.includes('&') && cls.includes('<'))) {
        return js.slice(m.index, i);
      }
    }
    return null;
  };
  const shapes = [
    [true, "String(s).replace(/[&<>\"']/g, (c) => ({ '&': '&amp;', '<': '&lt;' }[c]))"],
    [true, "s.replace(/[&<>]/g, (c) => MAP[c])"],
    [true, "s.replace(/&/g, '&amp;').replace(/</g, '&lt;')"],
    [true, "s.replaceAll('<', '&lt;')"],
    [true, "d.textContent = s; return d.innerHTML;"],
    [false, "const esc = (s) => escHtml(s ?? '');"],
    [false, "t.replace(/&amp;/g, ' ')"],
    [false, "t.replace(/&quot;/g, '\"').replace(/&lt;/g, '<').replace(/&amp;/g, '&')"],
    [false, "t.replace(/ /g, '-') + '<h2>Review &amp; save</h2>'"],
  ];
  const misread = shapes.filter(([want, js]) => !!escaperBody(js) !== want).map(([, js]) => js);
  check('the sweep knows an escaper body from an alias, a reader and page text',
    misread.length === 0, misread.join(' | '));

  const under = (dir, ext) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (['test', 'vendor'].includes(e.name) ? [] : under(join(dir, e.name), ext))
      : e.name.endsWith(ext) ? [join(dir, e.name)] : []);
  const named = (f) => f.slice(repoRoot.length).replace(/\\/g, '/').replace(/^\//, '');
  const browserFiles = [...under(join(repoRoot, 'apps'), '.js'),
    ...under(join(repoRoot, 'shared', 'js'), '.js'), join(repoRoot, 'index.html')];
  const swept = browserFiles.map(named);
  check('the sweep reads every group, the shared scripts and the hub',
    ['apps/character-creator/js/', 'apps/marvel-heroes/js/', 'apps/media-vault/', 'apps/filament-forge/', 'shared/js/', 'index.html']
      .every((p) => swept.some((f) => f.startsWith(p))), swept.length + ' files');
  const own = browserFiles.filter((f) => named(f) !== 'shared/js/ui.js' && escaperBody(readFileSync(f, 'utf8'))).map(named);
  check('no browser file but shared/js/ui.js holds an escaper body', own.length === 0,
    own.join(', ') + ' - call escHtml or escJs from shared/js/ui.js instead');

  // rules.js and undo-toast.js call the shared escHtml, so a page has to load
  // it ahead of them.
  const loads = under(join(repoRoot, 'apps'), '.html').flatMap((f) => {
    const srcs = [...readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '')
      .matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map((m) => m[1]);
    const uiAt = srcs.indexOf('/shared/js/ui.js');
    return srcs.map((s, at) => ({ s, ok: uiAt !== -1 && uiAt < at, what: named(f) + ' loads ' + s }))
      .filter(({ s }) => /(?:^|\/)js\/(?:rules|undo-toast)\.js$/.test(s));
  });
  const early = loads.filter((l) => !l.ok).map((l) => l.what);
  check('every page loads /shared/js/ui.js ahead of rules.js and undo-toast.js',
    loads.length >= 5 && early.length === 0, early.join(', ') || loads.length + ' loads found');
}

// ---------- The wizard's markup, where a value meets it ----------
// Three small ones found reading app.js end to end on 2026-10-10. None was
// reachable with today's catalog - class ids are slugs - so each is held as a
// shape, not as an exploit.
section('Wizard markup escapes what it is handed');
{
  const src = readFileSync(join(appDir, 'app.js'), 'utf8');
  // escHtml leaves an apostrophe alone, so a value inside a quoted handler
  // argument needs escJs. A class or variant id is catalog data.
  const dataIds = src.match(/on\w+="pick(?:Class|Variant|OccVariant|Occ)\('\$\{[^}]*\}'/g) || [];
  check('the class and variant pickers are found', dataIds.length >= 2, `${dataIds.length}`);
  check('a class or variant id in a handler goes through escJs',
    dataIds.every((h) => /'\$\{escJs\(/.test(h)), dataIds.filter((h) => !/escJs\(/.test(h)).join(' | '));
  check('no handler argument anywhere is escaped with the markup escaper',
    !/on\w+="[^"]*'\$\{esc\(/.test(src));
  // Review prints the starting sum through poolRow, and that is free text.
  check('a Review pool row escapes its label and its value',
    /function poolRow\(label, v\) \{[\s\S]{0,220}<span>\$\{esc\(label\)\}<\/span><b>\$\{esc\(String\(v\)\)\}<\/b>/.test(src));
  check('a Review section escapes its title', /<h3>\$\{esc\(title\)\} <span class="muted small">/.test(src));
  check('a class-card tag escapes its label', /const tag = \(label, v\) => `<span class="tag">\$\{esc\(label\)\} /.test(src));

  // Ticking a skill program re-rendered the step directly, which skips the
  // re-binding of its filter boxes and the draft save.
  const toggle = src.match(/function toggleProgram\(name\) \{[\s\S]*?\n\}/)?.[0] || '';
  check('toggleProgram is found', toggle.length > 0);
  check('ticking a program goes through render()', /\n  render\(\);\r?\n\}$/.test(toggle) && !/renderSkills\(\)[;,]/.test(toggle));

  // The roster and the campaign list moved to their own apps on 2026-09-19 and
  // seven of their helpers stayed here with no caller for three weeks, one of
  // them still exported to window. A function named once in this file is named
  // only by its own definition: nothing calls it, no handler string does, and
  // the window export does not list it.
  const fns = [...src.matchAll(/^(?:async )?function\s+([A-Za-z_$][\w$]*)\s*\(/gm)].map((m) => m[1]);
  // A property of the same name on something else is not a use; a spread is.
  const named = (n) => (src.match(new RegExp(`(?<![\\w$])(?<![\\w$)\\]]\\.)${n.replace(/\$/g, '\\$')}(?![\\w$])`, 'g')) || []).length;
  // One power row, one tiered block (2026-10-10). The four pickers each carried
  // a copy of the checkbox row and two of them a copy of the whole group block;
  // a fix to one - an unescaped value, a wrong disabled rule - reached a
  // quarter of them.
  check('the power checkbox row is written once',
    (src.match(/data-act="power"/g) || []).length === 1, `${(src.match(/data-act="power"/g) || []).length}`);
  for (const fn of ['spellLevelRows', 'psiGroupRows', 'superGroupRows', 'talentGroupRows']) {
    const body = src.match(new RegExp(`function ${fn}\\([^)]*\\) \\{[\\s\\S]*?\\n\\}`))?.[0] || '';
    check(`${fn} is a statement of what differs, handed to powerRows`,
      /return powerRows\(/.test(body) && !/<label|<input/.test(body), `${body.length} chars`);
  }
  for (const fn of ['startingTalentHtml', 'startingSuperHtml']) {
    const body = src.match(new RegExp(`function ${fn}\\(groups\\) \\{[\\s\\S]*?\\n\\}`))?.[0] || '';
    check(`${fn} is handed to tieredStartHtml`, /return tieredStartHtml\(groups, \{/.test(body) && !/Picker\./.test(body));
  }
  // The level-1 spell and split-psionic pickers too (2026-10-12): each wrote
  // the same group loop out again. One pin on the loop, one on the caller that
  // states the most about how it differs.
  {
    const loops = (src.match(/const elsewhere = new Set\(takenAll\(\)/g) || []).length;
    const tiered = src.match(/\nfunction tieredStartHtml\(groups, o\) \{[\s\S]*?\n\}/)?.[0] || '';
    check('the starting-pick group loop is written once, in tieredStartHtml',
      loops === 1 && /const elsewhere = new Set\(takenAll\(\)/.test(tiered)
      && /if \(o\.head\) return o\.head\(takenAll\(\)\.length, total\) \+ blocks;/.test(tiered), `${loops} loops`);
    const psi = src.match(/\nfunction startingPsiHtml\(cls, groups\) \{[\s\S]*?\n\}/)?.[0] || '';
    check('startingPsiHtml hands its groups to tieredStartHtml with its tier gate, and keeps the unknown-named note off',
      /return tieredStartHtml\(groups, \{/.test(psi) && !/Picker\./.test(psi)
      && /open: \(p\) => derive\.meetsTier\(tier, p\.min_tier\)/.test(psi)
      && /unknownNamed: false/.test(psi), `${psi.length} chars`);
  }

  // The Skills step split into parts (2026-10-10). renderSkills was 425 lines
  // with its parts inside it - the MOS, the totem, the class's own skills, the
  // pick lists and the programs each read and wrote the same dozen locals, so
  // none could be changed without reading all of it. The loop below pins the
  // functions for those parts. renderSkills calls others it does not pin, such
  // as skillsNamedProgramsHtml and skillsPenaltyHtml.
  {
    const body = src.match(/\nfunction renderSkills\(\) \{[\s\S]*?\n\}/)?.[0] || '';
    const lines = body.split(/\r?\n/).length;
    check('renderSkills is found, and lays out parts it does not build', lines > 20 && lines < 160, `${lines} lines`);
    for (const [fn, call] of [['skillsMosHtml', 'skillsMosHtml(sk.mos)'], ['skillsTotemHtml', 'skillsTotemHtml(effective.totem)'],
      ['skillsOccPartFor', '.map(skillsOccPartFor(ctx))'], ['skillPickListFor', 'skillPickListFor(ctx)'],
      ['skillsProgramsHtml', 'skillsProgramsHtml(sk.skill_programs || null)']]) {
      check(`${fn} is its own function, and renderSkills calls it`,
        new RegExp(`\\nfunction ${fn}\\(`).test(src) && body.includes(call));
    }
    check('the step\'s checkbox rows are built in the parts, not in the layout',
      !/data-act="(?:skill|group)"/.test(body) && (src.match(/data-act="skill"/g) || []).length === 1);
  }

  check('the wizard\'s functions are found', fns.length > 150, `${fns.length}`);
  const uncalled = fns.filter((n) => named(n) < 2);
  check('no wizard function is left with no caller', uncalled.length === 0, uncalled.join(', '));
}
}
