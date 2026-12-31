// What the wizard's steps draw: named controls, the quiz and its cards, the race
// briefing, fixed skills, a game's class slots, and a held list's heading.
//
// Lifted out of rendered-ui.mjs whole on 2026-12-31.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { appDir, repoRoot, check, section, wantSection, appPath } from '../harness.mjs';
import { parseClassMarkdown, needsOccupation, occAllowedForRace } from '../../js/parser.js';
import { GAME_SYSTEMS, classSlotLabel, classSlotNote } from '../../js/class-keys.js';
import { FORM_LABELS } from '../../js/starting-invocations.js';
import { spellTraditionAllowed } from '../../js/leveling.js';
import { functionBody, runSystemStep, systemCards } from './rendered-ui.mjs';

const SECTIONS = [
  'Every wizard select and input has a name',
  'A quiz answer says it is pressed, and a class card holds phrasing content',
  'The race briefing prints labelled saves',
  'A fixed skill\'s percentage is drawn as text',
  'A game names its own class slots, and a class may take no occupation',
  'The wizard and the codex head a held list by its tradition',
];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  // ---------- Every wizard select and input has a name ----------
  // Seven selects and the picker's search box rendered with no label, no
  // aria-label and no id a <label for> could point at: a screen reader read the
  // starting level as an anonymous "combobox, Level 1" and every filter box as
  // a bare search field (creator retro row 17, 2026-10-27). A placeholder is
  // not a name, and a caption beside a control names nothing without for=.
  //
  // Read as text, since the wizard cannot be rendered here: every <select> and
  // <input> tag app.js writes must carry aria-label or aria-labelledby, have an
  // id some <label for> in app.js points at, or sit inside an open <label>.
  section('Every wizard select and input has a name');
  {
    const app = readFileSync(join(appDir, 'app.js'), 'utf8');
    const picker = readFileSync(join(appDir, 'js', 'picker.js'), 'utf8');
    // The tag runs to the first `>` outside a ${...}, which may itself hold
    // an arrow or a comparison.
    const tagAt = (src, from) => {
      let depth = 0;
      for (let i = from; i < src.length; i++) {
        if (src[i] === '$' && src[i + 1] === '{') { depth++; i++; continue; }
        if (depth && src[i] === '{') depth++;
        else if (depth && src[i] === '}') depth--;
        else if (!depth && src[i] === '>') return src.slice(from, i + 1);
      }
      return src.slice(from);
    };
    const unnamed = [];
    let tags = 0;
    const ids = new Map();
    for (const m of app.matchAll(/<(select|input)\b/g)) {
      const lineStart = app.lastIndexOf('\n', m.index) + 1;
      if (/^\s*\/\//.test(app.slice(lineStart, m.index))) continue; // a comment naming the tag
      const tag = tagAt(app, m.index);
      if (/type="hidden"/.test(tag)) continue;
      tags++;
      const id = /\sid="([^"$]+)"/.exec(tag)?.[1];
      if (id) ids.set(id, (ids.get(id) || 0) + 1);
      const before = app.slice(0, m.index);
      const openLabel = before.lastIndexOf('<label');
      const wrapped = openLabel > before.lastIndexOf('</label>')
        && !/^<label[^>]*\sfor=/.test(app.slice(openLabel, openLabel + 200));
      const named = /\saria-label(ledby)?="/.test(tag)
        // for="campaign-sel", or a for= that picks between ids: for="${n ? 'a' : 'b'}"
        || (id && (app.includes(`for="${id}"`) || app.includes(`for="\${`) && new RegExp(`for="\\$\\{[^"]*'${id}'`).test(app)))
        || (/\sid="\$\{id\}"/.test(tag) && /for="\$\{id\}"/.test(app.slice(Math.max(0, m.index - 1500), m.index + 1500)))
        || wrapped;
      if (!named) unnamed.push(`app.js:${before.split('\n').length} ${tag.replace(/\s+/g, ' ').slice(0, 70)}`);
    }
    check(`app.js writes the wizard's selects and inputs (${tags} found)`, tags >= 20, `only ${tags} found: the scan is reading the wrong file or shape`);
    check('every one of them has an accessible name', !unnamed.length, unnamed.join('\n      '));
    const twice = [...ids].filter(([, n]) => n > 1).map(([id]) => id);
    check('and a literal id on one is written once, so a <label for> finds one control', !twice.length, `written more than once: ${twice.join(', ')}`);
    const input = functionBody(picker, 'function inputHtml(');
    check('the picker\'s filter box is named by its title, or its placeholder when it has none',
      !!input && /aria-label="\$\{escHtml\(label \|\| placeholder( \|\| '')?\)\}"/.test(input),
      'Picker.inputHtml writes the search box without an aria-label');
  }

  // ---------- A quiz answer says it is pressed, and a class card holds phrasing content ----------
  // The guided quiz showed which answer was chosen only by dropping btn-ghost,
  // which a screen reader cannot see: every answer read as the same plain
  // button. And the class card is a <button> that held an <h3>, a <div> of tags
  // and a <p> of lore, none of which a button may contain; the card now uses
  // spans that styles.css gives the same boxes (measured over all 655 Rifts
  // cards, browse and quiz, before and after).
  section('A quiz answer says it is pressed, and a class card holds phrasing content');
  {
    const app = readFileSync(join(appDir, 'app.js'), 'utf8');
    const css = readFileSync(join(appDir, 'styles.css'), 'utf8');
    const answer = app.split('\n').find((l) => l.includes('onclick="quizPick(${i},'));
    check('app.js writes the quiz answer buttons on one line', !!answer, 'no line calls quizPick(${i}, ...): the scan is reading the wrong shape');
    check('each quiz answer carries aria-pressed on the same test that drops btn-ghost',
      !!answer && answer.includes('${S.quiz[i] === val ? \'\' : \'btn-ghost\'}') && answer.includes('aria-pressed="${S.quiz[i] === val}"'),
      answer ? answer.trim().slice(0, 160) : 'no line');
    // Line comments out: classCard's own comment names the tags it gave up.
    const code = (src) => src && src.replace(/^\s*\/\/.*$/gm, '');
    const card = code(functionBody(app, 'function classCard('));
    const readout = code(functionBody(app, 'function tagReadout('));
    check('classCard and tagReadout are found', !!card && !!readout, 'functionBody could not cut one of them out of app.js');
    const phrasing = new Set(['span', 'b', 'i', 'em', 'strong', 'small', 'abbr', 'code', 'img', 'br', 'svg', 'mark', 'sup', 'sub']);
    const inside = [card, readout].filter(Boolean).flatMap((src) => [...src.matchAll(/<([a-z][a-z0-9]*)\b/g)].map((m) => m[1]));
    const flow = [...new Set(inside.filter((t) => t !== 'button' && !phrasing.has(t)))];
    check(`the class card's markup holds phrasing content only (${inside.length} tags read)`,
      inside.length >= 5 && !flow.length, flow.length ? `a <button> may not contain: ${flow.map((t) => `<${t}>`).join(', ')}` : `only ${inside.length} tags found`);
    check('the card is still one <button>, so the whole card stays the click target',
      !!card && (card.match(/<button\b/g) || []).length === 1 && /<button type="button" class="pick\$\{sel\}" onclick="pickClass\(/.test(card),
      'classCard no longer writes the card as a single <button class="pick">');
    const rule = (sel) => new RegExp(`\\.pick \\.${sel}\\s*\\{[^}]*display:\\s*block`).test(css);
    check('styles.css sets each of the card\'s three spans to display:block',
      ['pick-title', 'pick-tags', 'pick-blurb'].every(rule),
      ['pick-title', 'pick-tags', 'pick-blurb'].filter((s) => !rule(s)).join(', ') + ' missing');
    check('and the title keeps the heading face\'s font-stretch, or long names wrap',
      /\.pick \.pick-title\s*\{[^}]*font-stretch:\s*75%/.test(css), '.pick .pick-title has no font-stretch: 75%');
  }

  // The system cards on step 1 are <button>s with the same shape the class
  // card had: an <h3> and a <p>. Same fix, same classes. One card per game in
  // GAME_SYSTEMS, derived, so the next game moves no number here. Run, not
  // read: the cards are written from the list, so the source holds one.
  {
    const nGames = GAME_SYSTEMS.length;
    const sys = runSystemStep(GAME_SYSTEMS, undefined);
    check('renderSystem is found and runs', !!sys && !sys.startsWith('threw:'),
      sys || 'renderSystem, SYSTEM_LABEL or escHtml could not be cut out');
    const phrasing = new Set(['span', 'b', 'i', 'em', 'strong', 'small', 'abbr', 'code', 'img', 'br', 'svg', 'mark', 'sup', 'sub']);
    const cards = systemCards(sys).map((c) => c.html);
    check('renderSystem writes one system card per game, as buttons', cards.length === nGames, `${cards.length} cards found, ${nGames} games`);
    const flow = [...new Set(cards.flatMap((c) => [...c.matchAll(/<([a-z][a-z0-9]*)\b/g)].map((m) => m[1])).filter((t) => t !== 'button' && !phrasing.has(t)))];
    check('the system cards hold phrasing content only', cards.length === nGames && !flow.length,
      flow.length ? 'a <button> may not contain: ' + flow.map((t) => '<' + t + '>').join(', ') : 'no cards read');
    check('each system card uses .pick-title and .pick-blurb', cards.length === nGames && cards.every((c) => c.includes('class="pick-title"') && c.includes('class="pick-blurb muted"')),
      'a system card lost its pick-title / pick-blurb span');

    // The next game needs no edit to the picker, and a game taken off the list
    // is not offered. 'made-up-game' has no label, icon or blurb anywhere.
    const nine = systemCards(runSystemStep([...GAME_SYSTEMS, 'made-up-game'], undefined));
    check('a ninth game on the list gets a ninth card, titled by its id',
      nine.length === nGames + 1 && nine.at(-1).id === 'made-up-game'
        && nine.at(-1).html.includes('<span class="pick-title">made-up-game</span>'),
      `${nine.length} cards for ${nGames + 1} games, the last ${nine.at(-1)?.id}`);
    const fewer = systemCards(runSystemStep(GAME_SYSTEMS.slice(1), undefined)).map((c) => c.id);
    check('and a game off the list gets none',
      fewer.length === nGames - 1 && !fewer.includes(GAME_SYSTEMS[0]), fewer.join(', '));
    const marked = GAME_SYSTEMS.filter((g) => systemCards(runSystemStep(GAME_SYSTEMS, g))
      .filter((c) => c.html.includes('class="pick sel"')).map((c) => c.id).join() !== g);
    check('the chosen game is the one card marked', !marked.length, marked.join(', '));
  }

  // A game offered before any of its classes is imported: the Race step says
  // so, by the game's name, where it used to say "Nothing matches that
  // filter." with no filter typed. Run, not read: renderRace() is cut out of
  // app.js and called with an empty catalog for each game, in both modes.
  {
    const app = readFileSync(join(appDir, 'app.js'), 'utf8');
    const body = functionBody(app, 'function renderRace() {');
    const labels = /const SYSTEM_LABEL = (\{[\s\S]*?\});/.exec(app)?.[1];
    check('renderRace() and SYSTEM_LABEL are found', !!body && !!labels);
    if (body && labels) {
      const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const run = (system, mode) => {
        const el = { innerHTML: '' };
        const S = { classes: [{ system: system === 'rifts' ? 'nightbane' : 'rifts', name: 'Other' }],
          system, classMode: mode, classFilter: '', classTagFilter: [], quiz: [null, null, null], rcc: null };
        try {
          new Function('S', '$', 'esc', 'SYSTEM_LABEL', 'classBlocker', 'classDetail', 'variantPicker',
            'raceBriefing', 'abilityPicker', 'Picker', 'QUIZ', 'tagChips', 'hasAllTags', 'classGroups',
            'classCard', 'quizScore', 'ST', `${body}\n}\nrenderRace();`)(
            S, () => el, esc, new Function(`return ${labels};`)(), () => 'Pick a class first.', () => '',
            () => '', () => '', () => '', { filter: (l) => l, inputHtml: () => '' }, [],
            () => '', () => true, () => [], () => '', () => 0, { SYSTEM: 0, RACE: 1 });
        } catch (e) { return `threw: ${e.message}`; }
        return el.innerHTML;
      };
      const SYSTEM_LABEL = new Function(`return ${labels};`)();
      const wrong = [];
      for (const g of GAME_SYSTEMS) {
        for (const mode of ['browse', 'guided']) {
          const html = run(g, mode);
          const want = `No ${esc(SYSTEM_LABEL[g] || g)} classes are in the catalog yet.`;
          if (!html.includes(want) || html.includes('Nothing matches that filter')) {
            wrong.push(`${g}/${mode}${html.startsWith('threw') ? ` (${html})` : ''}`);
          }
        }
      }
      check('a game with no classes says so on the Race step, by name, in both modes',
        !wrong.length, wrong.join(', '));
    }
  }

  // bonuses.saves.other is a list of { label, bonus }, not a number, and the
  // briefing printed it as "save vs other [object Object]". Run, not read:
  // raceBriefing() is cut out of app.js and called on a race that has one.
  section('The race briefing prints labelled saves');
  {
    const app = readFileSync(join(appDir, 'app.js'), 'utf8');
    const body = functionBody(app, 'function raceBriefing() {');
    check('raceBriefing() is found', !!body, 'functionBody could not cut raceBriefing out of app.js');
    if (body) {
      const rcc = { name: 'Fixture', system: 'rifts', category: 'rcc', bonuses: { saves: { magic: 2,
        other: [{ label: 'vs possession', bonus: 3 }, { label: 'vs disease', bonus: '-1d6' }] } } };
      let html;
      try {
        html = new Function('S', 'applyVariant', 'esc', 'ATTRS', 'ispFormulaText', 'systemAllows',
          'abilityOffersPsionics', 'startingLevelPicker', 'classSlotLabel', 'needsOccupation',
          `${body}\n}\nreturn raceBriefing();`)(
          { rcc, variant: null }, (c) => c, (s) => String(s), [], () => null, () => true,
          () => false, () => '', () => 'O.C.C.', () => false);
      } catch (e) { html = `threw: ${e.message}`; }
      const tags = [...html.matchAll(/<span class="tag">([^<]*)<\/span>/g)].map((m) => m[1]);
      const got = `tags: ${tags.join(' | ') || html.slice(0, 200)}`;
      check('no tag on the race briefing prints an object', tags.length > 0 && !html.includes('[object Object]'), got);
      check('each labelled save is its own tag with its signed bonus',
        tags.includes('vs possession +3') && tags.includes('vs disease -1d6'), got);
      check('a keyed save still prints beside them', tags.includes('save vs magic +2'), got);
    }
  }

  // js/parser.js only WARNS on a base that is not a number, so whatever a class
  // file wrote there reached the page as markup: the race briefing's "Skills it
  // already knows" and the Skills step's fixed-skill row escaped the skill's
  // name and printed its `base` and `per_level` raw. Run, not read: both
  // functions are cut out of app.js and given a base that is a tag. The option
  // rows of a "pick N" group are held in skill-rules.mjs, beside optionPct().
  section('A fixed skill\'s percentage is drawn as text');
  {
    const app = readFileSync(join(appDir, 'app.js'), 'utf8');
    const escFn = functionBody(readFileSync(join(repoRoot, 'shared', 'js', 'ui.js'), 'utf8'), 'function escHtml(');
    const briefing = functionBody(app, 'function raceBriefing() {');
    const rows = functionBody(app, 'function skillsOccPartFor(ctx) {');
    check('escHtml(), raceBriefing() and skillsOccPartFor() are found', !!escFn && !!briefing && !!rows,
      'a signature moved - nothing below would run');
    if (escFn && briefing && rows) {
      const esc = new Function(`${escFn}\n}\nreturn escHtml;`)();
      const brief = (skill) => {
        try {
          return new Function('S', 'applyVariant', 'esc', 'ATTRS', 'ispFormulaText', 'systemAllows',
            'abilityOffersPsionics', 'startingLevelPicker', 'classSlotLabel', 'needsOccupation',
            `${briefing}\n}\nreturn raceBriefing();`)(
            { rcc: { name: 'Fixture', system: 'rifts', category: 'rcc', skills: { occ_skills: [skill] } }, variant: null },
            (c) => c, esc, [], () => null, () => true, () => false, () => '', () => 'O.C.C.', () => false);
        } catch (e) { return `threw: ${e.message}`; }
      };
      const row = (skill) => {
        try {
          return new Function('esc', 'isGroup', 'resolveSkill', 'pairedWith',
            `${rows}\n}\nreturn skillsOccPartFor({ hthReplaced: new Map(), hthLabel: String });`)(
            esc, () => false, (name, e) => ({ base: e.base, per_level: e.per_level }), String)(skill, 0).html;
        } catch (e) { return `threw: ${e.message}`; }
      };
      const bad = { name: 'Climbing', base: '<i>45</i>', per_level: '<u>5</u>' };
      const good = { name: 'Climbing', base: 45, per_level: 5 };
      const at = (html) => html.slice(Math.max(0, html.indexOf('Climbing') - 20), html.indexOf('Climbing') + 120);
      check('a class whose skill base is a tag does not put that tag on the race briefing',
        brief(bad).includes('Climbing &lt;i&gt;45&lt;/i&gt;%'), at(brief(bad)));
      check('nor its base or its per-level step on the Skills step',
        row(bad).includes('<span class="pct">&lt;i&gt;45&lt;/i&gt;% +&lt;u&gt;5&lt;/u&gt;/lvl</span>'), at(row(bad)));
      check('a numeric base still prints as 45% on the briefing', brief(good).includes('Climbing 45%<'), at(brief(good)));
      check('and as 45% +5/lvl on the Skills step', row(good).includes('<span class="pct">45% +5/lvl</span>'), at(row(good)));
    }
  }

  // Beyond the Supernatural's character is a P.C.C. over an Educational Level
  // (BTS p.13), held in the R.C.C. and O.C.C. slots as Heroes Unlimited holds
  // a Power Category (ruling of 2026-12-20). The picker read R.C.C./O.C.C. for
  // it, and a P.C.C. with fixed skills and no education (the Arcanist, BTS
  // p.27) was still sent to the Occupation step. Run, not read: classGroups()
  // and stepApplies() are cut out of app.js and called.
  section('A game names its own class slots, and a class may take no occupation');
  {
    const app = readFileSync(join(appDir, 'app.js'), 'utf8');
    const groupsBody = functionBody(app, 'function classGroups(list) {');
    const stepsBody = functionBody(app, 'function stepApplies(i) {');
    const groupsConst = /const CLASS_GROUPS = (\[.*\]);/.exec(app)?.[1];
    check('classGroups(), stepApplies() and CLASS_GROUPS are found', !!groupsBody && !!stepsBody && !!groupsConst);
    if (groupsBody && groupsConst) {
      const groupsFor = (system) => new Function('S', 'classSlotLabel', 'classSlotNote', 'list',
        `const CLASS_GROUPS = ${groupsConst};\n${groupsBody}\n}\nreturn classGroups(list);`)(
        { system }, classSlotLabel, classSlotNote,
        [{ name: 'B', category: 'occ' }, { name: 'A', category: 'rcc' }])
        .map(([label, note]) => `${label}/${note}`).join(', ');
      check('the class picker groups a BTS list as P.C.C. and Educational Level',
        groupsFor('beyond-the-supernatural') === 'P.C.C./psychic character classes, Educational Level/educations',
        groupsFor('beyond-the-supernatural'));
      const others = GAME_SYSTEMS.filter((g) => g !== 'beyond-the-supernatural')
        .filter((g) => groupsFor(g) !== 'R.C.C./races, O.C.C./occupations');
      check('and every other game\'s as R.C.C. and O.C.C., as before', !others.length, others.join(', '));
    }
    if (stepsBody) {
      const ST = { ADVANCEMENT: 90, MORPHUS: 91, MARTIAL_ARTS: 92, BIO_E: 93, OCCUPATION: 3 };
      const occStep = (rcc) => new Function('S', 'ST', 'morphusForm', 'classForms', 'bioESlots', 'abilityOccOptions',
        `${stepsBody}\n}\nreturn stepApplies(ST.OCCUPATION);`)(
        { rcc, system: 'beyond-the-supernatural', abilities: [], level: 1,
          classes: [{ system: 'beyond-the-supernatural', category: 'occ', id: 'edu' }] },
        ST, () => null, () => null, () => [], () => null);
      const pcc = { id: 'p', category: 'rcc', system: 'beyond-the-supernatural' };
      check('a P.C.C. that takes an education is sent to the Occupation step', occStep(pcc) === true);
      check('one with takes_occ: false skips it', occStep({ ...pcc, takes_occ: false }) === false);
    }
    const mk = (extra) => parseClassMarkdown(['---', 'id: arcanist', 'name: Arcanist',
      'system: beyond-the-supernatural', 'source_book: b', 'category: rcc', ...extra,
      '---', '', '## Lore', '', 'x', ''].join('\n'));
    const arcanist = mk(['takes_occ: false']);
    check('takes_occ: false parses clean', arcanist.ok && !arcanist.warnings.some((w) => /takes_occ/.test(w)),
      JSON.stringify([arcanist.errors, arcanist.warnings]));
    check('takes_occ: true is refused (only false is written)',
      mk(['takes_occ: true']).errors.some((e) => /takes_occ/.test(e)));
    check('a class taking none never needs an occupation, skills or not', needsOccupation(arcanist.data) === false
      && needsOccupation(mk([]).data) === true);
    const refused = occAllowedForRace(arcanist.data, { id: 'edu', name: 'High School' });
    check('and refuses every pairing, in its game\'s words (the create and NPC endpoints call this)',
      refused.allowed === false && refused.reason === 'Arcanist takes no Educational Level.', refused.reason);
    // The two other pages print the labels through the same function.
    const sheet = readFileSync(appPath('sheet.js'), 'utf8');
    const sheetHtml = readFileSync(join(repoRoot, 'apps', 'character-sheet', 'index.html'), 'utf8');
    check('the sheet header labels the class by its game, "O.C.C." elsewhere',
      /field\(globalThis\.skillCats\.classSlotLabel\([^)]*'O\.C\.C\.'\)/.test(sheet)
        && /globalThis\.skillCats = \{[^}]*classSlotLabel/.test(sheetHtml));
    // The G.M.'s NPC roller, driven in a vm as 'A creature pick reaches the
    // games this one also sees' drives it: its one import() answered by the
    // real class-keys.js, the form it draws read back.
    const { runInNewContext } = await import('node:vm');
    const { pathToFileURL } = await import('node:url');
    const npcSrc = readFileSync(join(appDir, 'js', 'npc-sheets.js'), 'utf8');
    const rollerForm = async (system, clsId) => {
      const els = {};
      const el = (id) => (els[id] ||= { id, innerHTML: '', textContent: '' });
      const classes = [
        { id: 'sensitive', name: 'Sensitive', system, category: 'rcc', skills: {} },
        { id: 'arcanist', name: 'Arcanist', system, category: 'rcc', takes_occ: false, skills: {} },
        { id: 'school', name: 'School', system, category: 'occ', skills: {} },
      ];
      const win = {
        escHtml: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'),
        escJs: (s) => String(s), document: { getElementById: el }, console,
        api: async (path) => (/^classes\?/.test(path) ? { classes } : {}),
        __import: (s) => import(pathToFileURL(join(repoRoot, s)).href),
      };
      win.window = win;
      runInNewContext(npcSrc.replace('import(CLASS_KEYS)', '__import(CLASS_KEYS)'), win);
      win.npcSheets.mount({ campaignId: 1, system, containerId: 'np', roster: [] });
      await win.npcSheets.openGen();
      win.npcSheets.genSet('cls', clsId, true);
      return el('np').innerHTML;
    };
    const btsSensitive = await rollerForm('beyond-the-supernatural', 'sensitive');
    const btsArcanist = await rollerForm('beyond-the-supernatural', 'arcanist');
    const riftsRace = await rollerForm('rifts', 'sensitive');
    check('the G.M.\'s NPC roller groups a BTS game as P.C.C. and Educational Level, and asks for one',
      btsSensitive.includes('<optgroup label="P.C.C.">') && btsSensitive.includes('<optgroup label="Educational Level">')
        && /<label class="small">Educational Level/.test(btsSensitive));
    check('and asks for none for a class taking none', !btsArcanist.includes('npcSheets.genSet(\'occ\''));
    check('every other game\'s roller reads as it did',
      riftsRace.includes('<optgroup label="Races (R.C.C.)">') && riftsRace.includes('<optgroup label="Occupations (O.C.C.)">')
        && /<label class="small">Occupation/.test(riftsRace));
  }

  // ---------- The wizard and the codex head a held list by its tradition ----------
  // BOOK-INGEST-AUDIT F123. The sheet stopped heading a Diabolist's ward
  // symbols "Spells — Level 0" in #1666; the wizard's Powers and Review steps
  // and the codex's fold count still said "Spells", "level 0", "L0" and
  // "34 spells" (seen 2026-10-19 on a local server, the Diabolist taken to
  // Review). Run, not read: the four wizard functions and the codex's list are
  // cut out of their files and called on a fixture catalog, so what is asserted
  // is the markup a player gets. An ordinary caster's output is pinned to the
  // exact string it printed before, because that must not move.
  section('The wizard and the codex head a held list by its tradition');
  {
    const win = {};
    new Function('window', readFileSync(join(appDir, 'js', 'traditions.js'), 'utf8'))(win);
    const T = win.SpellTraditions;
    const catalog = [
      { name: 'Globe of Daylight', level: 1, ppe: 2, tradition: null },
      { name: 'Ritual: Old Rite', level: 0, ppe: 5, tradition: null },
      { name: 'Air: Cloud of Steam', level: 1, ppe: 4, tradition: 'warlock' },
      { name: 'Alarm: Silent', level: 0, ppe: 1, tradition: 'ward' },
      { name: 'Condition: Agony', level: 0, ppe: 1, tradition: 'ward' },
      { name: 'Circle of Power', level: 0, ppe: 10, tradition: 'circle' },
      // One row above 0 gives a tradition levels, whatever the others say.
      { name: 'Song: Low', level: 0, ppe: 3, tradition: 'mixed' },
      { name: 'Song: High', level: 2, ppe: 6, tradition: 'mixed' },
    ];
    check('a tradition with no levels is read off the catalog, not listed',
      JSON.stringify([...T.unleveled(catalog)].sort()) === '["circle","ward"]',
      JSON.stringify([...T.unleveled(catalog)]));

    const app = readFileSync(join(appDir, 'app.js'), 'utf8');
    const bodies = ['function listSection(', 'function reviewSpellSections(',
      'function grantedSpellHtml(', 'function startingSpellHtml('].map((s) => functionBody(app, s));
    check('the four wizard functions can be cut out of app.js', bodies.every(Boolean),
      'a signature moved, or its closing brace is no longer at its own indent');
    const S = { spellCatalog: catalog, cls: { magic: { type: 'ward' } } };
    let start = null;
    const wizard = bodies.every(Boolean) ? new Function('S', 'esc', 'REVIEW_COLUMN', 'SpellTraditions',
      'startingPicksFor', 'misfiledSpellNote', 'tieredStartHtml', 'spellGroupRows', 'spellTraditionAllowed',
      'retoldSpells', 'FORM_LABELS',
      bodies.map((b) => b + '\n}').join('\n')
        + '\nreturn { reviewSpellSections, startingSpellHtml };')(
      S, (x) => String(x ?? ''), 20, T, () => start, () => '',
      (groups, o) => o.head(0), () => '', () => true, () => new Set(), FORM_LABELS) : null;
    const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&mdash;/g, '—').replace(/&middot;/g, '·')
      .replace(/\s+/g, ' ').trim();
    const heads = (html) => [...html.matchAll(/<h3>([\s\S]*?)<\/h3>/g)].map((m) => text(m[1]));
    const powers = (granted, groups = []) => {
      start = { applicable: true, groups, granted, total: 1, misfiled: 0 };
      return wizard ? wizard.startingSpellHtml() : '';
    };

    const ward = powers(['Alarm: Silent', 'Condition: Agony']);
    check('Powers: a list of ward symbols is headed by its tradition, not "Spells"',
      heads(ward)[0] === 'Ward Symbols — 2 known (ward magic · granted by the class)', JSON.stringify(heads(ward)));
    const says = (html) => text(html.match(/<p class="muted small">([\s\S]*?)<\/p>/)?.[1] ?? '');
    check('and the sentence under it counts them as symbols, not spells',
      says(ward).startsWith('The book names this class\'s symbols outright'), says(ward));
    check('and its rows carry no "level 0", only the cost',
      !/level 0/.test(ward) && /Alarm: Silent <span class="muted small">&mdash; 1 P.P.E.<\/span>/.test(ward), text(ward));
    check('and beside picks it says the same, "granted by the class"',
      heads(powers(['Alarm: Silent'], [{}]))[0] === 'Ward Symbols — 1 granted by the class (already on the character)',
      JSON.stringify(heads(powers(['Alarm: Silent'], [{}]))));
    S.cls = { magic: { type: 'spell' } };
    const plain = powers(['Globe of Daylight']);
    check('an ordinary caster\'s granted list reads exactly as it did',
      heads(plain)[0] === 'Spells — 1 known (spell magic · granted by the class)'
        && /Globe of Daylight <span class="muted small">&mdash; level 1, 2 P.P.E.<\/span>/.test(plain), text(plain));
    check('and its sentence still says "spells"',
      says(powers(['Globe of Daylight', 'Ritual: Old Rite'])).startsWith('The book names this class\'s spells outright'),
      says(powers(['Globe of Daylight', 'Ritual: Old Rite'])));
    check('and a list mixing traditions stays "Spells"',
      !!heads(powers(['Globe of Daylight', 'Air: Cloud of Steam']))[0]?.startsWith('Spells — 2 known'),
      JSON.stringify(heads(powers(['Globe of Daylight', 'Air: Cloud of Steam']))));
    check('and so does its sentence, wards in the mix included',
      says(powers(['Alarm: Silent', 'Globe of Daylight'])).startsWith('The book names this class\'s spells outright'),
      says(powers(['Alarm: Silent', 'Globe of Daylight'])));

    const review = (names) => (wizard ? wizard.reviewSpellSections(names.map((n) => {
      const sp = catalog.find((x) => x.name === n);
      return { type: 'spell', name: n, level: sp.level, cost: sp.ppe };
    })) : '');
    const wardReview = review(['Alarm: Silent', 'Condition: Agony']);
    check('Review: the same symbols are headed "Ward Symbols", with no "L0"',
      JSON.stringify(heads(wardReview)) === '["Ward Symbols (2)"]' && !/L0/.test(wardReview)
        && /Alarm: Silent <span class="muted">1 P.P.E.<\/span>/.test(wardReview), text(wardReview));
    const mixed = review(['Air: Cloud of Steam', 'Globe of Daylight', 'Circle of Power', 'Ritual: Old Rite']);
    check('and a mixed list is one heading per tradition, general spells first, as the sheet orders them',
      JSON.stringify(heads(mixed)) === '["Spells (2)","Circles (1)","Warlock Elemental (1)"]', JSON.stringify(heads(mixed)));
    check('levels stay wherever a tradition has them, a general level 0 included',
      /Globe of Daylight <span class="muted">L1 · 2 P.P.E.<\/span>/.test(mixed)
        && /Ritual: Old Rite <span class="muted">L0 · 5 P.P.E.<\/span>/.test(mixed)
        && /Air: Cloud of Steam <span class="muted">L1 · 4 P.P.E.<\/span>/.test(mixed)
        && /Circle of Power <span class="muted">10 P.P.E.<\/span>/.test(mixed), text(mixed));

    // BTS p.99: a rolled invocation says how it is known (checks/starting-invocations.mjs).
    const formed = wizard ? wizard.reviewSpellSections(['ritual', 'both', undefined].map((form, i) => (
      { type: 'spell', name: `T ${i}`, level: 1, cost: 2, form }))) : '';
    check('and a spell known in a form says which, beside its cost',
      /T 0 <span class="muted">L1 · 2 P.P.E. · ritual<\/span>/.test(formed)
        && /T 1 <span class="muted">L1 · 2 P.P.E. · spell and ritual<\/span>/.test(formed)
        && /T 2 <span class="muted">L1 · 2 P.P.E.<\/span>/.test(formed), text(formed));

    // The codex. Every fold is opened so the families inside the ward fold
    // are drawn too: they count by the same noun as their tradition.
    const codex = readFileSync(appPath('codex.js'), 'utf8');
    const listBody = functionBody(codex, 'function spellListHtml(');
    check('the codex\'s spell list can be cut out of codex.js', !!listBody);
    const C = { filter: '', focus: null, sort: '', traditionClasses: {},
      folds: new Set(['ward', 'ward/alarm', 'ward/condition', 'warlock']) };
    const folds = listBody ? [...new Function('S', 'SpellTraditions', 'escHtml', 'entry', 'heldBy',
      listBody + '\n}\nreturn spellListHtml;')(C, T, (x) => String(x ?? ''), () => '', () => [])(
      { id: 'spells', key: (r) => r.name }, catalog)
      .matchAll(/codex-fold-name">([^<]*)[\s\S]*?codex-fold-n">([^<]*)</g)].map((m) => `${m[1]}: ${m[2]}`) : [];
    check('the codex counts a ward fold, and each family in it, in symbols; every other tradition in spells',
      JSON.stringify(folds) === JSON.stringify(['Circles: 1 spell', 'Mixed: 2 spells', 'Ward Symbols: 2 symbols',
        'Alarm: 1 symbol', 'Condition: 1 symbol', 'Warlock Elemental: 1 spell']), JSON.stringify(folds));
    // The list of nine is the data's, so neither page may carry a copy of it.
    check('neither page names a level-0 tradition of its own',
      ![app, codex].some((src) => /'(spellsong|demonic-curse|african-witch|nazca)'/.test(src)),
      'app.js or codex.js lists traditions by slug; ask SpellTraditions.unleveled');
  }
}
