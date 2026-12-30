// City Creator - the page. The engine is js/city-engine.js, a pure module;
// this file holds the settings, the city on screen and its locks, and draws
// them: text output, lock and reroll, JSON export (Phase 1), the map (Phase
// 2), keeping a city in one of the G.M.'s campaigns with what the players
// may see of it (Phase 3), and Phase 4's stats, stock and "Flesh out", and a
// city's theme (five AI calls that write its tables, js/city-engine.js). This
// browser's storage holds the city on screen as a convenience, so a reload
// does not lose it; the record is the saved row.
//
// A module, so it can import the engine; the inline handlers reach it through
// window.City. escHtml()/escJs() come from /shared/js/ui.js, api() from
// /apps/character-creator/js/api.js, claudeRequest() from /shared/js/api.js.

import { generateCity, rerollCity, rerollEntry, toggleLock, settingsProblems, restAreHuman,
  suggestions, sizeFor, newSeed, poolPrompt, parsePool, exportJson, SUPPORTED_SYSTEMS, rollRequest, rollBlocker, linkSheet,
  linkDossier, npcLevel, npcOcc, wantsOcc, levelRange, npcDossier, npcNotes, sheetWithNotes,
  stockShop, restockShop, fleshPrompt, parseFlesh, withFlesh, tablesFor,
  THEME_PARTS, THEME_INTENSITY, THEME_TABLES, THEME_MIN_LINES, themePrompt, parseThemePart, assembleThemePack,
  validateSavedTheme, themeParts, editThemeTable, adaptPrompt }
  from './js/city-engine.js';
import { layoutMap } from './js/city-map.js';
import { needsOccupation } from '/apps/character-creator/js/parser.js';

// The map is computed when the city CHANGES and kept with it, not redrawn
// from the layout code on every load: Phase 3 saves the generated city, and a
// later change to the layout must not move a saved city's districts.
const withMap = (city) => ({ ...city, map: layoutMap(city) });

const $ = (id) => document.getElementById(id);
const esc = (s) => escHtml(s == null ? '' : String(s));
const STORE = 'workshop.city.last';
const SETTING_LABEL = { 'palladium-fantasy': 'Palladium Fantasy', rifts: 'Rifts' };
// The setting's money: gold in Palladium Fantasy, credits in Rifts.
const currency = (c) => tablesFor(c.settings.system)?.CURRENCY || 'gp';

const S = {
  settings: { system: 'palladium-fantasy', population: 2500, npcCount: 12, everyRace: true,
    races: [{ id: 'human', name: 'Human', pct: 100, theme: '' }] },
  // The city's theme (one box; it replaced the naming theme on 2026-09-24),
  // how strongly it takes over, and the parts written for it so far. A part
  // is kept while its inputs are unchanged, so Generate does not pay for a
  // theme it already has, and a part that failed is the only one asked again.
  themeText: '', intensity: 'strong',
  themeParts: {},    // part -> { key, value }
  themeStatus: {},   // part -> 'writing' | 'done' | an error message
  // The saved themes (migration 084): the list for this game, which one the
  // theme on the page came from or was saved as, and the table being edited.
  library: null, libraryMsg: '', libraryErr: false, libraryOpen: false,
  themeId: null, loadedPack: null, editKey: 'NPC_ROLES',
  // An adaptation in progress: the saved theme, the game, and the parts
  // written so far, so a part that fails is the only one asked again.
  adapt: null,
  seed: '',
  rccs: null,        // the setting's published R.C.C.s, for the race rows
  city: null,
  busy: false, msg: '', err: false,
  // Keeping a city in a campaign (Phase 3, migration 080). `saved` is the row
  // this city is, once it has been saved; `dirty` is a change since.
  saved: null, dirty: false, camps: null, openCamp: '', savedList: null,
  keepMsg: '', keepErr: false,
  // "Roll stats" per NPC (Phase 4a): what the roller said, keyed by entry id.
  rolls: {},
  // The Codex's gear, loaded the first time a shop is stocked (Phase 4b).
  gear: null, stockMsg: '',
  // "Flesh out" per entry (Phase 4d): a call in flight or its error, by entry id.
  flesh: {},
  // Flesh out on a named NPC: the form open on one of them - its level, O.C.C.
  // and campaign, the step running, and a dossier name that clashed - and
  // this game's O.C.C.s for the picker, loaded the first time it opens.
  npcForm: null, occs: null,
};

// ── storage: a convenience, never the record ──
function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify({ settings: S.settings, themeText: S.themeText, intensity: S.intensity,
      themeParts: S.themeParts, themeId: S.themeId, city: S.city, saved: S.saved, dirty: S.dirty }));
  }
  catch { /* private mode, full storage - the page works without it */ }
}
function restore() {
  try {
    const v = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (v?.settings) S.settings = v.settings;
    // A naming theme kept from before themes is the city theme now.
    if (typeof v?.themeText === 'string') S.themeText = v.themeText;
    else if (typeof v?.nameTheme === 'string') S.themeText = v.nameTheme;
    if (THEME_INTENSITY[v?.intensity]) S.intensity = v.intensity;
    if (v?.themeParts && typeof v.themeParts === 'object') S.themeParts = v.themeParts;
    if (Number.isInteger(v?.themeId)) S.themeId = v.themeId;
    // A city kept by Phase 1 has no map yet: draw it once, then it is kept.
    if (v?.city?.version === 1) S.city = v.city.map ? v.city : withMap(v.city);
    if (S.city && v?.saved?.id) { S.saved = v.saved; S.dirty = !!v.dirty; }
  } catch { /* ignore */ }
}

// ── the race list: the setting's published R.C.C.s ──
// The classes request leaves out retired classes by their deleted_at (a
// retired class can still read status 'published', so status alone is not
// enough), and nothing here asks it to include them.
async function loadRaces() {
  try {
    const res = await api(`classes?system=${encodeURIComponent(S.settings.system)}&category=rcc`);
    S.rccs = (res.classes || []).filter((c) => c.category === 'rcc')
      // takesOcc: the roller's own rule for a race that must take an O.C.C.
      .map((c) => ({ id: c.id, name: c.name, takesOcc: needsOccupation(c) })).sort((a, b) => a.name.localeCompare(b.name));
    // Rifts humans have no R.C.C. - they take an O.C.C. - so the setting's
    // tables name a Human row for the list.
    const human = tablesFor(S.settings.system)?.HUMAN;
    if (human && !S.rccs.some((c) => c.id === human.id)) S.rccs.unshift({ ...human });
    // Rows kept from before carry the flag as the catalog says it today.
    for (const x of S.settings.races) {
      const c = S.rccs.find((r) => r.id === x.id);
      if (c) x.takesOcc = !!c.takesOcc;
    }
  } catch (err) {
    S.rccs = [];
    S.msg = 'Could not load the races: ' + err.message; S.err = true;
  }
}

// ── settings panel ──
function settingsHtml() {
  const s = S.settings;
  const problems = settingsProblems(s);
  const total = s.races.reduce((n, x) => n + (Number(x.pct) || 0), 0);
  const size = sizeFor(s.population || 1, s.system);
  const raceOpts = (sel) => (S.rccs || []).map((c) => `<option value="${esc(c.id)}"${c.id === sel ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
  return `<div class="panel city-settings">
    <h2 style="margin-top:0">Settings</h2>
    <div class="rowline" style="flex-wrap:wrap">
      <label class="small">Setting <select onchange="City.set('system', this.value)">
        ${SUPPORTED_SYSTEMS.map((x) => `<option value="${x}"${x === s.system ? ' selected' : ''}>${esc(SETTING_LABEL[x] || x)}</option>`).join('')}
      </select></label>
      <label class="small">Population <input type="number" min="1" value="${esc(s.population)}" style="width:8em"
        onchange="City.set('population', this.value)"></label>
      <label class="small">Suggest <select onchange="City.suggest(this.value); this.value=''">
        <option value="">— a typical —</option>
        ${suggestions(s.system).map((x) => `<option value="${x.population}">${esc(x.label)} (${x.population.toLocaleString()})</option>`).join('')}
      </select></label>
      <span class="muted small">${esc(size.label)}</span>
      <label class="small">Named NPCs <input type="number" min="0" max="200" value="${esc(s.npcCount)}" style="width:5em"
        onchange="City.set('npcCount', this.value)"></label>
    </div>
    <p class="muted small" style="margin:6px 0 0">Population sets how many districts, shops and places there are, and whether
      there are walls. The NPC count is yours alone; shop owners are among them.</p>

    <h3>Racial breakdown <span class="muted small">— ${total}% of 100%</span></h3>
    <div class="city-races">
      ${s.races.map((x, i) => `<div class="rowline city-race" style="flex-wrap:wrap">
        <select aria-label="Race ${i + 1}" onchange="City.race(${i}, 'id', this.value)">${raceOpts(x.id)}</select>
        <label class="small"><input type="number" min="0" max="100" step="1" value="${esc(x.pct)}" style="width:5em"
          aria-label="${esc(x.name)} percent" onchange="City.race(${i}, 'pct', this.value)">%</label>
        <input type="text" class="picker-input" placeholder="naming theme for this race (optional)" value="${esc(x.theme || '')}"
          aria-label="${esc(x.name)} naming theme" onchange="City.race(${i}, 'theme', this.value)">
        <button type="button" class="btn btn-sm btn-ghost" onclick="City.dropRace(${i})" aria-label="Remove ${esc(x.name)}">✕</button>
      </div>`).join('')}
    </div>
    <div class="rowline" style="flex-wrap:wrap;margin-top:6px">
      <button type="button" class="btn btn-sm" onclick="City.addRace()">+ Add a race</button>
      <button type="button" class="btn btn-sm" onclick="City.restHuman()">Rest are human</button>
      <label class="small"><input type="checkbox" ${s.everyRace ? 'checked' : ''} onchange="City.set('everyRace', this.checked)">
        at least one NPC of every listed race</label>
    </div>
    <p class="muted small" style="margin:6px 0 0">A race at 20% or more gets its own quarter.</p>

    <h3>Theme</h3>
    <input type="text" class="picker-input" style="width:100%" value="${esc(S.themeText)}"
      placeholder="City theme, e.g. Old West boomtown, Neo Tokyo arcology (optional)"
      aria-label="City theme" onchange="City.theme(this.value)">
    <div class="rowline city-theme-row" style="flex-wrap:wrap;margin-top:6px">
      ${THEME_EXAMPLES.map((x) => `<button type="button" class="btn btn-sm btn-ghost" onclick="City.theme('${escJs(x)}')">${esc(x)}</button>`).join('')}
      <label class="small">Intensity <select aria-label="Theme intensity" onchange="City.intensity(this.value)">
        ${Object.keys(THEME_INTENSITY).map((k) => `<option value="${k}"${k === S.intensity ? ' selected' : ''}>${INTENSITY_LABEL[k]}</option>`).join('')}
      </select></label>
    </div>
    <p class="muted small" style="margin:6px 0 0">With a theme, five AI calls write this city's own lines - people, buildings,
      the overview, the streets and the names - in about a minute, and they are kept with the city: locks and rerolls draw
      from them and never call again. ${esc(SETTING_LABEL[s.system] || s.system)} still decides the races, classes, gear and
      rules. A race's own lines change only if the theme, or that race's box above, names the race. The players never see
      the theme. Without one, the built-in ${esc(SETTING_LABEL[s.system] || s.system)} lines and names.</p>
    ${themeStatusHtml()}
    ${libraryHtml()}

    <div class="rowline" style="flex-wrap:wrap;margin-top:10px">
      <label class="small">Seed <input type="text" value="${esc(S.seed)}" placeholder="random" style="width:9em"
        aria-label="Seed" onchange="City.seed(this.value)"></label>
      <button type="button" class="btn btn-primary" onclick="City.generate()" ${problems.length || S.busy ? 'disabled' : ''}>
        ${S.busy ? 'Building…' : '🏰 Generate'}</button>
    </div>
    ${problems.length ? `<ul class="small warn">${problems.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
    ${S.msg ? `<p class="small${S.err ? ' err' : ''}">${esc(S.msg)}</p>` : ''}
  </div>`;
}

// ── the theme ──
const THEME_EXAMPLES = ['Old West boomtown', 'Neo Tokyo arcology', 'Venetian canal republic', 'Dust-bowl mining camp'];
const INTENSITY_LABEL = { light: 'Light - about a third', strong: 'Strong - about two thirds', total: 'Total - all of it' };
const PART_LABEL = { people: 'people', buildings: 'buildings', overview: 'overview', streets: 'streets', names: 'names' };
// What a part was written from. The names depend on each race's own naming
// box too; every other part only on the setting, the theme and the races.
function partKey(part, text) {
  const races = S.settings.races.map((x) => [x.id, part === 'names' ? x.theme || '' : '']);
  return JSON.stringify([S.settings.system, text, races]);
}
function themeStatusHtml() {
  const text = S.themeText.trim();
  if (!text) return '';
  const parts = Object.keys(THEME_PARTS);
  const kept = parts.filter((p) => S.themeParts[p]?.key === partKey(p, text));
  const mark = (p) => {
    const st = S.themeStatus[p];
    if (st === 'writing') return `<span class="tag">${PART_LABEL[p]} …</span>`;
    // A written part can be asked for again on its own: click it, then Generate.
    if (kept.includes(p)) {
      return `<button type="button" class="tag city-part" title="Write the ${PART_LABEL[p]} again on the next Generate"
        onclick="City.rewritePart('${p}')">${PART_LABEL[p]} ✓</button>`;
    }
    if (st && st !== 'done') return `<span class="tag warn" title="${esc(st)}">${PART_LABEL[p]} ✗</span>`;
    return `<span class="tag muted">${PART_LABEL[p]}</span>`;
  };
  return `<div class="rowline small city-theme-status" style="flex-wrap:wrap;margin-top:6px">
    <span class="muted">${kept.length === parts.length ? 'Theme written:' : 'Theme parts:'}</span> ${parts.map(mark).join(' ')}
    ${kept.length ? '<button type="button" class="btn btn-sm btn-ghost" onclick="City.rewriteTheme()">↻ Write the theme again</button>' : ''}
  </div>`;
}
// The five parts, in parallel: each is written unless it is already kept for
// these inputs, and each is checked as it arrives. A part that fails leaves
// the others kept, and Generate asks again for that part alone.
// One part of a theme from the AI: the answer's text. Streamed, so a slow part
// does not meet the proxy's time limit on a buffered call; the text is handed
// over only once it is whole. Low effort and a schema: measured 2026-09-24,
// buffered, the longest part took 68s; without them it thought for 150s and
// spent all 12,000 tokens before the answer ended. Called by writeTheme and
// adaptTheme, each behind a button, and nothing else.
async function askForPart({ system, prompt, schema }) {
  const res = await claudeRequestStream({ model: CLAUDE_DEFAULT_MODEL, max_tokens: 16000, system,
    output_config: { effort: 'low', format: { type: 'json_schema', schema } },
    messages: [{ role: 'user', content: prompt }] });
  if (res.stop_reason === 'max_tokens') throw new Error('it was cut off before it finished');
  return res.content?.map((b) => b.text || '').join('') || '';
}

async function writeTheme(text) {
  const todo = Object.keys(THEME_PARTS).filter((p) => S.themeParts[p]?.key !== partKey(p, text));
  for (const p of todo) S.themeStatus[p] = 'writing';
  render();
  await Promise.all(todo.map(async (part) => {
    try {
      const answer = await askForPart(themePrompt(part, S.settings, text));
      const value = parseThemePart(part, answer, S.settings, text);
      S.themeParts[part] = { key: partKey(part, text), value };
      S.themeStatus[part] = 'done';
    } catch (err) {
      S.themeStatus[part] = err.message;
    }
    save(); render();
  }));
  const failed = Object.keys(THEME_PARTS).filter((p) => S.themeParts[p]?.key !== partKey(p, text));
  if (failed.length) {
    throw new Error(`The theme's ${failed.join(' and ')} ${failed.length === 1 ? 'was' : 'were'} not written (${
      S.themeStatus[failed[0]]}). Generate again to ask for ${failed.length === 1 ? 'that part' : 'those parts'} alone.`);
  }
  const parts = Object.fromEntries(Object.keys(THEME_PARTS).map((p) => [p, S.themeParts[p].value]));
  return assembleThemePack(text, parts, S.settings);
}

// ── saved themes (migration 084) ──
// A theme costs five calls to write, so a good one is kept for the next town:
// saved to the G.M.'s own library, used again with no call at all, renamed,
// deleted. Its lines can be edited here too, one table at a time, checked by
// the same rules the calls' answers meet. A city made from a saved theme
// keeps its own copy, so a later edit here never changes a kept city.
async function loadLibrary() {
  try {
    S.library = (await api(`city-themes?system=${encodeURIComponent(S.settings.system)}`)).themes || [];
  } catch (err) {
    S.library = []; S.libraryMsg = 'Could not load your saved themes: ' + err.message; S.libraryErr = true;
  }
}
// The written parts for the theme on the page, or null for a part not yet written.
function currentParts() {
  const text = S.themeText.trim();
  return Object.fromEntries(Object.keys(THEME_PARTS).map((p) =>
    [p, S.themeParts[p]?.key === partKey(p, text) ? S.themeParts[p].value : null]));
}
// The whole theme on the page, or null until every part is written.
function currentPack() {
  const text = S.themeText.trim();
  const parts = currentParts();
  if (!text || Object.values(parts).some((v) => !v)) return null;
  try { return assembleThemePack(text, parts, S.settings); } catch { return null; }
}
const tableLabel = (k) => k.toLowerCase().replace(/_/g, ' ');
function libraryHtml() {
  const list = S.library || [];
  const pack = currentPack();
  const mine = S.themeId && list.find((t) => t.id === S.themeId);
  const key = THEME_TABLES.includes(S.editKey) ? S.editKey : THEME_TABLES[0];
  return `<details class="city-theme-library" style="margin-top:8px"${S.libraryOpen ? ' open' : ''} ontoggle="City.libraryOpen(this.open)">
    <summary class="small"><b>Saved themes</b> <span class="muted">- yours, for ${esc(SETTING_LABEL[S.settings.system] || S.settings.system)};
      ${list.length} saved</span></summary>
    <div class="rowline" style="flex-wrap:wrap;margin-top:6px">
      ${pack ? (mine
        ? `<button type="button" class="btn btn-sm btn-primary" onclick="City.saveTheme(true)">💾 Save changes to "${esc(mine.name)}"</button>
           <button type="button" class="btn btn-sm" onclick="City.saveTheme(false)">💾 Save as a new theme</button>`
        : '<button type="button" class="btn btn-sm btn-primary" onclick="City.saveTheme(false)">💾 Save this theme</button>')
        : '<span class="muted small">A theme can be saved once all five parts are written.</span>'}
    </div>
    ${list.length ? `<ul class="small city-theme-list">${list.map((t) => `<li><b>${esc(t.name)}</b>
      <span class="muted">${esc(t.prompt)}</span>
      <button type="button" class="btn btn-sm" onclick="City.useTheme(${t.id})">Use</button>
      <button type="button" class="btn btn-sm btn-ghost" onclick="City.renameTheme(${t.id})">Rename</button>
      <button type="button" class="btn btn-sm btn-ghost" onclick="City.deleteTheme(${t.id})" aria-label="Delete ${esc(t.name)}">✕</button>
      <select aria-label="Adapt ${esc(t.name)} to another game" onchange="City.adaptTheme(${t.id}, this.value); this.value=''"
        ${S.adapt?.busy ? 'disabled' : ''}>
        <option value="">Adapt to…</option>
        ${SUPPORTED_SYSTEMS.filter((x) => x !== t.system).map((x) => `<option value="${x}">${esc(SETTING_LABEL[x] || x)}</option>`).join('')}
      </select>
      </li>`).join('')}</ul>` : ''}
    ${pack ? `<div class="city-theme-edit" style="margin-top:6px">
      <label class="small">Edit a table's lines <select aria-label="Theme table to edit" onchange="City.editKey(this.value)">
        ${THEME_TABLES.map((k) => `<option value="${k}"${k === key ? ' selected' : ''}>${esc(tableLabel(k))}</option>`).join('')}
      </select></label>
      <textarea id="theme-edit" rows="8" style="width:100%" aria-label="The theme's ${esc(tableLabel(key))}, one per line">${
        esc(pack.tables[key].join('\n'))}</textarea>
      <div class="rowline" style="flex-wrap:wrap"><button type="button" class="btn btn-sm" onclick="City.applyEdit()">Apply</button>
        <span class="muted small">One line each, ${THEME_MIN_LINES} or more. The next Generate uses them.</span></div>
    </div>` : ''}
    ${S.libraryMsg ? `<p class="small${S.libraryErr ? ' err' : ''}">${esc(S.libraryMsg)}</p>` : ''}
  </details>`;
}
function libraryFail(err) { S.libraryMsg = err.message; S.libraryErr = true; render(); }

// ── the city ──
const locked = (id) => S.city.locks.includes(id);
function tools(id) {
  const on = locked(id);
  return `<span class="city-tools">
    <button type="button" class="btn btn-sm btn-ghost" aria-pressed="${on}" title="${on ? 'Unlock' : 'Lock - keep this through a reroll'}"
      onclick="City.lock('${escJs(id)}')">${on ? '🔒' : '🔓'}</button>
    <button type="button" class="btn btn-sm btn-ghost" title="Reroll just this" ${on ? 'disabled' : ''}
      onclick="City.reroll('${escJs(id)}')">🎲</button>
  </span>`;
}
const card = (id, body) => `<div class="city-entry${locked(id) ? ' is-locked' : ''}" id="e-${esc(id)}">${tools(id)}<div>${body}</div></div>`;

// ── the map (Phase 2) ──
// An SVG in the map's own 0..1000 units, scaled to the panel's width, so it
// reads on a phone and prints as it looks. Pins are numbered, and the list
// under the map says what each number is - a label on every pin would not
// fit on a phone. A pin is a real link to its entry.
const pts = (poly) => poly.map(([x, y]) => `${x},${y}`).join(' ');
const pinNo = (map, id) => map?.pins.find((p) => p.id === id)?.n;
// The entry's number on the map, so the list and the map can be read together.
const pinTag = (c, id) => (pinNo(c.map, id) ? `<span class="tag map-no">${pinNo(c.map, id)}</span> ` : '');

function mapHtml(c) {
  const m = c.map;
  if (!m) return '';
  const districts = m.districts.map((d, i) => `<g class="map-district${d.race ? ' is-quarter' : ''}">
      <polygon points="${pts(d.polygon)}" class="map-cell ${d.race ? 'map-cell-quarter' : `map-cell-${i % 4}`}"><title>${
        esc(d.name)}</title></polygon>
    </g>`).join('');
  // Labels on their own layer, over the roads and the wall, under the pins.
  const labels = m.districts.map((d) =>
    `<text x="${d.label[0]}" y="${d.label[1]}" class="map-label">${esc(d.name)}</text>`).join('');
  // The river runs over the districts: their fills are opaque, and drawn
  // under them it showed only its two ends outside the city (2026-09-24).
  const river = m.river ? `<polyline points="${pts(m.river)}" class="map-river"/>` : '';
  // A theme's street plan (city-map.js): the canals, the core, the street
  // grid and the railway over the districts too, under the labels and the pins.
  const canals = (m.canals || []).map((c) => `<polyline points="${pts(c)}" class="map-canal"/>`).join('');
  const core = m.core ? `<polygon points="${pts(m.core)}" class="map-core"/>` : '';
  const streets = (m.streets || []).map((l) => `<polyline points="${pts(l)}" class="map-street"/>`).join('');
  const rail = m.rail ? `<polyline points="${pts(m.rail)}" class="map-rail"/><polyline points="${pts(m.rail)}" class="map-rail-ties"/>`
    + (m.station ? `<rect x="${m.station[0] - 18}" y="${m.station[1] - 10}" width="36" height="20" class="map-station"/>` : '') : '';
  const wall = m.wall ? `<polygon points="${pts(m.wall)}" class="map-wall"/>` : '';
  const roads = m.roads.map((r) => `<polyline points="${pts(r)}" class="map-road"/>`).join('');
  const gates = m.wall ? m.gates.map(([x, y]) => `<rect x="${x - 14}" y="${y - 14}" width="28" height="28" class="map-gate"/>`).join('') : '';
  const pins = m.pins.map((p) => `<a href="#e-${esc(p.id)}" onclick="City.goto('${escJs(p.id)}'); return false;"
      aria-label="${p.n}: ${esc(p.label)}">
      <g class="map-pin map-pin-${p.kind}">${p.kind === 'shop'
        ? `<rect x="${p.at[0] - 16}" y="${p.at[1] - 16}" width="32" height="32" rx="4"/>`
        : `<circle cx="${p.at[0]}" cy="${p.at[1]}" r="17"/>`}
      <text x="${p.at[0]}" y="${p.at[1]}">${p.n}</text></g></a>`).join('');
  return `<div class="panel city-map-panel">
    <h3 style="margin-top:0">Map <span class="muted small">— districts${m.wall ? ', walls and gates' : ''}${m.river ? ', the river' : ''}${
      m.canals ? ', canals' : ''}${m.rail ? ', the railway and its station' : ''}${m.core ? ', the towering core' : ''}${m.streets ? ', the street grid' : ''};
      numbers are places (○) and shops (■)</span></h3>
    <svg class="city-map" viewBox="${(m.view || [0, 0, m.size, m.size]).join(' ')}" role="img" aria-label="Map of ${esc(c.overview.name)}">
      <defs><pattern id="quarter-hatch" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="16" height="16" class="map-hatch-bg"/><line x1="0" y1="0" x2="0" y2="16" class="map-hatch"/></pattern></defs>
      <polygon points="${pts(m.outline)}" class="map-ground"/>
      ${districts}${river}${canals}${core}${streets}${roads}${rail}${wall}${gates}${labels}${pins}
    </svg>
    <ol class="map-key small">${m.pins.map((p) => `<li value="${p.n}"><a href="#e-${esc(p.id)}"
      onclick="City.goto('${escJs(p.id)}'); return false;">${esc(p.label)}</a>
      <span class="muted">${p.kind === 'shop' ? 'shop' : 'place'}, ${esc(p.district)}</span>
      ${S.saved ? revealToggle(c, p.id) : ''}</li>`).join('')}</ol>
  </div>`;
}

// ── keeping it (Phase 3) ──
// A city is saved into one of the G.M.'s own campaigns, whole, as generated.
// Until then everything is only in this page. Once saved, each pin gets a
// reveal switch and each district, place and shop a "what the players read"
// line - the only text a player view will ever carry about it. A G.M.'s
// secrets stay in the fields the players' view never reads.
const revealed = (c, id) => !!c.reveal?.[id];
function revealToggle(c, id) {
  const on = revealed(c, id);
  return `<button type="button" class="btn btn-sm btn-ghost city-reveal" aria-pressed="${on}"
    title="${on ? 'Shown to the players - hide it' : 'Hidden from the players - reveal it'}"
    onclick="City.reveal('${escJs(id)}')">${on ? '👁 shown' : '🙈 hidden'}</button>`;
}
function publicField(c, id) {
  if (!S.saved) return '';
  return `<input type="text" class="picker-input city-public" value="${esc(c.public?.[id] || '')}"
    placeholder="What the players read about this (optional)" aria-label="What the players read"
    onchange="City.publicText('${escJs(id)}', this.value)">`;
}

function keepHtml() {
  const c = S.city;
  const camps = S.camps || [];
  const sys = c?.settings?.system;
  const own = camps.filter((x) => !sys || x.system === sys);
  const openList = S.savedList
    ? (S.savedList.length ? `<ul class="small">${S.savedList.map((x) => `<li><a href="#" onclick="City.openSaved(${x.id}); return false;">${
        esc(x.name)}</a> <span class="muted">${x.show_map ? 'map shown' : 'hidden'}</span></li>`).join('')}</ul>`
      : '<p class="muted small">No cities kept in that campaign yet.</p>')
    : '';
  return `<div class="panel city-keep">
    <h3 style="margin-top:0">Keep it in a campaign <span class="muted small">— your campaigns only; everything stays yours until you show it</span></h3>
    ${c ? (S.saved
      ? `<p class="small">Saved in <b>${esc(camps.find((x) => x.id === S.saved.campaign_id)?.name || 'campaign ' + S.saved.campaign_id)}</b>${
          S.dirty ? ' — <span class="warn">changed since</span>' : ''}.</p>
        <div class="rowline" style="flex-wrap:wrap">
          <button type="button" class="btn btn-sm btn-primary" onclick="City.keep()" ${S.dirty ? '' : 'disabled'}>💾 Save changes</button>
          <label class="small"><input type="checkbox" ${S.saved.show_map ? 'checked' : ''} onchange="City.showMap(this.checked)">
            Show the map to players</label>
          ${/* What the table sees, from the server's player view - the same
               page a player opens. The G.M. may open it before showing it. */ ''}
          <a class="btn btn-sm" href="/apps/gm-tools/present.html?city_id=${S.saved.id}">▶ Present what the players see</a>
          <button type="button" class="btn btn-sm btn-ghost" onclick="City.deleteSaved()">delete saved city</button>
          <button type="button" class="btn btn-sm btn-ghost" onclick="City.forget()">start a new city</button>
        </div>`
      : `<div class="rowline" style="flex-wrap:wrap">
          <label class="small">Campaign <select id="keep-camp">
            ${own.length ? own.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('')
              : `<option value="">— none of yours is ${esc(sys || '')} —</option>`}
          </select></label>
          <button type="button" class="btn btn-sm btn-primary" onclick="City.keep()" ${own.length ? '' : 'disabled'}>💾 Save this city</button>
        </div>`) : ''}
    <div class="rowline" style="flex-wrap:wrap;margin-top:8px">
      <label class="small">Open a kept city from <select onchange="City.listSaved(this.value)">
        <option value="">— a campaign —</option>
        ${camps.map((x) => `<option value="${x.id}"${String(x.id) === S.openCamp ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}
      </select></label>
    </div>
    ${openList}
    ${S.keepMsg ? `<p class="small${S.keepErr ? ' err' : ''}">${esc(S.keepMsg)}</p>` : ''}
  </div>`;
}

// ── "Roll stats" (Phase 4a) ──
// A kept city's NPC can become a statted NPC in its campaign: the roller
// builds their race's R.C.C. with the job their role maps to, and the sheet
// is linked from the entry. The roller refuses rather than guesses; its
// refusal is shown here as it comes, and nothing is invented to stand in.
function statsTools(n) {
  if (!S.saved) return '';
  // A themed role the theme gave no class: say so, rather than a button that
  // could only be refused.
  const blocked = !n.sheet_id && rollBlocker(S.city, n.id);
  if (blocked) return `<div class="rowline city-stats"><span class="small muted">${esc(blocked)}.</span></div>`;
  const r = S.rolls[n.id];
  const link = n.sheet_id
    ? `<a class="btn btn-sm btn-ghost" href="/apps/character-sheet/?id=${n.sheet_id}">📜 open sheet</a>${n.dossier_id
      ? ` <a class="btn btn-sm btn-ghost" href="/apps/campaign/?campaign_id=${S.saved.campaign_id}">👤 dossier in People</a>` : ''}`
    : `<button type="button" class="btn btn-sm btn-ghost" onclick="City.rollStats('${escJs(n.id)}')" ${r?.busy ? 'disabled' : ''}>
        ${r?.busy ? 'Rolling…' : '🎲 Roll stats'}</button>`;
  return `<div class="rowline city-stats" style="flex-wrap:wrap">${link}
    ${r?.msg ? `<span class="small${r.err ? ' err' : ' muted'}">${esc(r.msg)}</span>` : ''}</div>`;
}

// ── "Flesh out" (Phase 4d) ──
// The G.M.'s own notes on an entry, written by the AI on request and kept in
// the entry. Pressed again, it writes a new one over the old.
function fleshHtml(x) {
  const f = S.flesh[x.id];
  // A named NPC opens a form first: Flesh out on one makes the whole person.
  const npc = /^npc-/.test(x.id) && !!x.name;
  const open = npc && S.npcForm?.id === x.id;
  return `<div class="city-flesh">
    ${x.flesh ? `<div class="city-flesh-text small">${x.flesh.split(/\n{2,}/).map((p) => `<p>${esc(p)}</p>`).join('')}</div>` : ''}
    ${open ? '' : `<button type="button" class="btn btn-sm btn-ghost" onclick="City.${npc ? 'fleshForm' : 'flesh'}('${escJs(x.id)}')"
      ${f?.busy ? 'disabled' : ''}>${f?.busy ? 'Writing…' : x.flesh ? '✨ Flesh out again' : '✨ Flesh out'}</button>`}
    ${f?.err ? `<span class="small err">${esc(f.err)}</span>` : ''}
    ${open ? npcFormHtml(x) : ''}
  </div>`;
}

// ── Flesh out on a named NPC ──
// One press makes a whole person in the campaign: the prose (as for any
// entry), a statted sheet from the roller at the level and O.C.C. chosen
// here, the NPC's role, want, secret and prose in that sheet's notes, and a
// People dossier linked to the sheet. A dossier is read by every player in
// the campaign, so it carries only how they look and carry themselves
// (npcDossier in the engine); everything else is on the sheet, which only the
// G.M. can open. An unsaved city is saved into the chosen campaign first. A
// step already done - a sheet, a dossier - is not done twice.
const campName = (id) => (S.camps || []).find((x) => x.id === id)?.name || `campaign ${id}`;
function npcFormHtml(n) {
  const f = S.npcForm;
  const c = S.city;
  const has = !!n.sheet_id;
  const [lo, hi] = levelRange(c, n.role);
  const occs = [...(S.occs || [])];
  if (f.occ && !occs.some((o) => o.id === f.occ)) occs.unshift({ id: f.occ, name: f.occ.replace(/-/g, ' ') });
  const own = (S.camps || []).filter((x) => x.system === c.settings.system);
  const noCamp = !S.saved && !own.length;
  return `<form class="city-npc-form" aria-label="Flesh out ${esc(n.name)}" onsubmit="City.fleshNpc('${escJs(n.id)}'); return false;">
    <div class="rowline" style="flex-wrap:wrap">
      ${has ? '<span class="small muted">Has a sheet already: this writes the prose again, and makes the dossier if it is missing.</span>'
        : `<label class="small">Level <input type="number" min="1" max="15" value="${f.level}" style="width:4.5em"
          onchange="City.npcField('level', this.value)"></label>
        <span class="small muted">${lo === hi ? `role: ${lo}` : `role: ${lo}-${hi}`}</span>
        ${wantsOcc(c, n.id) ? `<label class="small">O.C.C. <select onchange="City.npcField('occ', this.value)">
          <option value="">— choose —</option>
          ${occs.map((o) => `<option value="${esc(o.id)}"${o.id === f.occ ? ' selected' : ''}>${esc(o.name)}</option>`).join('')}
        </select></label>` : '<span class="small muted">rolls as their R.C.C. alone</span>'}`}
      ${S.saved ? `<span class="small">into <b>${esc(campName(S.saved.campaign_id))}</b></span>`
        : `<label class="small">Campaign <select onchange="City.npcField('campaign', this.value)">
          ${own.length ? own.map((x) => `<option value="${x.id}"${String(x.id) === String(f.campaign) ? ' selected' : ''}>${esc(x.name)}</option>`).join('')
            : `<option value="">— none of yours is ${esc(SETTING_LABEL[c.settings.system] || c.settings.system)} —</option>`}
        </select></label>`}
    </div>
    <div class="rowline" style="flex-wrap:wrap;margin-top:6px">
      <button type="submit" class="btn btn-sm btn-primary" ${f.busy || noCamp ? 'disabled' : ''}>${f.busy ? 'Working…' : '✨ Flesh out'}</button>
      <button type="button" class="btn btn-sm btn-ghost" onclick="City.closeNpcForm()" ${f.busy ? 'disabled' : ''}>Cancel</button>
      ${S.saved ? '' : '<span class="small muted">The city is saved into this campaign first.</span>'}
    </div>
    ${f.msg ? `<p class="small${f.err ? ' err' : ' muted'}" role="status">${esc(f.msg)}</p>` : ''}
    ${f.clash ? `<div class="rowline small city-npc-clash" style="flex-wrap:wrap">
      <span>${esc(n.name)} already has a dossier in this campaign${f.clash.linkedTo && f.clash.linkedTo !== n.sheet_id
        ? ' - linked to another sheet, which linking replaces' : ''}.</span>
      <button type="button" class="btn btn-sm" onclick="City.linkExisting('${escJs(n.id)}')" ${f.busy ? 'disabled' : ''}>🔗 Link that dossier</button>
    </div>` : ''}
  </form>`;
}
async function loadOccs() {
  if (S.occs) return;
  try {
    const res = await api(`classes?system=${encodeURIComponent(S.settings.system)}&category=occ`);
    S.occs = (res.classes || []).filter((c) => c.category === 'occ').map((c) => ({ id: c.id, name: c.name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  } catch { S.occs = []; }
}
// The kept city written back: what a sheet or dossier link is saved with.
async function saveCity() {
  const { reveal: _r, public: _p, ...summary } = await post(`cities/${S.saved.id}`, 'PATCH', { city: S.city });
  S.saved = { ...S.saved, ...summary };
  save();
}
// One sheet from the roller, linked from the entry and saved with the city.
// The roller's refusal is thrown as it comes.
async function rollSheet(id, overrides) {
  const body = rollRequest(S.city, id, overrides);
  const res = await post(`campaigns/${S.saved.campaign_id}/npcs/generate`, 'POST', body);
  const made = res.npcs?.[0];
  if (!made) throw new Error(res.refused?.error || 'The roller made nobody');
  S.city = linkSheet(S.city, id, made.id, made.level ?? body.level);
  await saveCity();
  return { body, made };
}
// What the roller made, in words. A Rifts human's job is their class_id.
const rolledAs = (id, body, made) => {
  const banked = (made.powers_banked || 0) + (made.picks_pending || 0);
  const job = body.occ_class_id || (body.class_id !== S.city.npcs.find((n) => n.id === id)?.raceId ? body.class_id : null);
  return `Rolled as ${job ? 'a ' + job.replace(/-/g, ' ') : 'their race alone'} at level ${made.level ?? body.level}${
    banked ? `; ${banked} pick${banked === 1 ? '' : 's'} banked on the sheet` : ''}`;
};
// The dossier linked to the entry's sheet, and the link kept with the city.
async function joinDossier(id, dossierId) {
  const n = S.city.npcs.find((x) => x.id === id);
  await post(`campaigns/${S.saved.campaign_id}/npcs/${dossierId}`, 'PATCH', { character_id: n.sheet_id });
  S.city = linkDossier(S.city, id, dossierId);
  await saveCity();
}

// ── shop inventories (Phase 4b) ──
// Real gear rows from the Codex, copied into the city with this city's price,
// so a kept city keeps its stock when the Codex changes. A shop the Codex can
// only partly stock says so; nothing is invented to fill the shelf.
function stockHtml(s) {
  if (!s.inventory) {
    return `<button type="button" class="btn btn-sm btn-ghost" onclick="City.stock('${escJs(s.id)}')">📦 Stock it</button>`;
  }
  return `<details class="city-stock"><summary class="small">${s.inventory.length} item${s.inventory.length === 1 ? '' : 's'} for sale</summary>
    <table class="small"><thead><tr><th>Item</th><th>Here</th><th>Book</th></tr></thead><tbody>
      ${s.inventory.map((i) => `<tr><td>${esc(i.name)}</td><td>${i.price} ${currency(S.city)}</td><td class="muted">${i.book}</td></tr>`).join('')}
    </tbody></table>
    ${s.stock_note ? `<p class="small warn">${esc(s.stock_note)}</p>` : ''}
    <button type="button" class="btn btn-sm btn-ghost" onclick="City.restock('${escJs(s.id)}')">🎲 Restock</button>
  </details>`;
}
async function loadGear() {
  if (S.gear) return S.gear;
  S.gear = (await api('codex?section=gear')).gear || [];
  return S.gear;
}

function cityHtml() {
  const c = S.city;
  if (!c) return '';
  const o = c.overview;
  const npcName = Object.fromEntries(c.npcs.map((n) => [n.id, n.name || '(unnamed)']));
  return `<div class="panel">
    <div class="rowline" style="flex-wrap:wrap;justify-content:space-between">
      <h2 style="margin:0">${esc(o.name)}</h2>
      <span class="rowline">
        ${S.before ? '<button type="button" class="btn btn-sm btn-ghost" onclick="City.undoReroll()">↶ Undo reroll</button>' : ''}
        <button type="button" class="btn btn-sm" onclick="City.rerollAll()">🎲 Reroll everything unlocked</button>
        <button type="button" class="btn btn-sm" onclick="City.exportJson()">⬇ Export JSON</button>
      </span>
    </div>
    <p class="muted small">Seed ${esc(c.seed)}${c.theme ? ` · theme: ${esc(c.theme.pack.title)} (${esc(c.theme.intensity)})` : ''}${
      c.theme ? ' · people and taverns named from the theme, shops by their kind'
        : c.pool ? ' · names from this city\'s own AI name pool' : ' · built-in names'}</p>
    ${c.warnings?.length ? `<ul class="small warn">${c.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
    ${card('overview', `<p><b>${esc(o.size)}</b> of ${Number(o.population).toLocaleString()} ·
      ruled by ${esc(o.government)} · ${esc(o.wealth)} · lives on ${esc(o.trade)}</p>
      <p>${o.walls ? 'Walls: ' + esc(o.walls) + '.' : 'No walls.'}</p>
      ${(o.extras || []).map((x) => `<p><b>${esc(x.label)}:</b> ${esc(x.text)}.</p>`).join('')}
      ${o.factions.length ? `<p><b>Factions</b></p><ul>${o.factions.map((f) =>
        `<li><b>${esc(f.name)}</b>${f.goal ? ', ' + esc(f.goal) : ''}</li>`).join('')}</ul>` : ''}`)}
  </div>

  ${mapHtml(c)}

  <div class="panel"><h3 style="margin-top:0">Districts</h3>
    ${c.districts.map((d) => card(d.id, `<p><b>${esc(d.name)}</b>${d.name !== d.kind ? ` <span class="muted small">${esc(d.kind)}</span>` : ''}
      — ${esc(d.mood)}</p>
      <details><summary class="small">d6 encounters</summary><ol class="small">${d.encounters.map((e) => `<li>${esc(e.text)}</li>`).join('')}</ol></details>
      ${fleshHtml(d)}
      ${publicField(c, d.id)}`)).join('')}
  </div>

  <div class="panel"><h3 style="margin-top:0">Places of interest</h3>
    ${c.places.map((p) => card(p.id, `<p>${pinTag(c, p.id)}${esc(p.name)}${p.district ? ` <span class="muted small">— ${esc(p.district)}</span>` : ''}</p>
      ${fleshHtml(p)}
      ${publicField(c, p.id)}`)).join('')}
  </div>

  <div class="panel"><h3 style="margin-top:0">Shops and taverns</h3>
    <div class="rowline" style="flex-wrap:wrap">
      <button type="button" class="btn btn-sm" onclick="City.stockAll()">📦 Stock every shop from the Codex</button>
      <span class="muted small">6-10 real items each, at book price × the city's wealth (${esc(o.wealth)})</span>
    </div>
    ${S.stockMsg ? `<p class="small err">${esc(S.stockMsg)}</p>` : ''}
    ${c.shops.map((s) => card(s.id, `<p>${pinTag(c, s.id)}<b>${esc(s.name || '(unnamed)')}</b> <span class="muted small">${esc(s.type)}${s.district ? ', ' + esc(s.district) : ''}</span></p>
      <p class="small">Known for ${esc(s.specialty)}. Prices ${esc(s.price)}. Owner: ${esc(npcName[s.owner] || 'nobody named')} — ${esc(s.quirk)}.</p>
      ${stockHtml(s)}
      ${fleshHtml(s)}
      ${publicField(c, s.id)}`)).join('')}
  </div>

  <div class="panel"><h3 style="margin-top:0">Named NPCs <span class="muted small">— ${c.npcs.length}</span></h3>
    ${c.npcs.map((n) => card(n.id, `<p><b>${esc(n.name || '(unnamed)')}</b> <span class="muted small">${esc(n.race)}, ${esc(n.role)}, level ${npcLevel(c, n.id)}</span></p>
      <p class="small">${esc(n.look)}; ${esc(n.quirk)}. Wants ${esc(n.want)}.
      <span class="gm-secret">Secret: ${esc(n.secret)}.</span></p>
      ${fleshHtml(n)}
      ${statsTools(n)}`)).join('') || '<p class="muted small">None asked for.</p>'}
  </div>

  <div class="panel"><h3 style="margin-top:0">City quirks</h3>
    ${c.quirks.map((q) => card(q.id, `<p>${esc(q.text)}</p>`)).join('')}
  </div>

  <div class="panel"><h3 style="margin-top:0">Rumours <span class="muted small">— d10, marked for you</span></h3>
    ${c.rumours.map((x) => card(x.id, `<p><b>${x.roll}.</b> ${esc(x.text)}
      <span class="tag ${x.true ? 'rumour-true' : 'rumour-false'}">${x.true ? 'true' : 'false'}</span></p>`)).join('')}
  </div>`;
}

function render() {
  $('settings').innerHTML = settingsHtml();
  $('city').innerHTML = keepHtml() + cityHtml();
}

// ── keeping: the requests ──
// The G.M.'s own campaigns: a city is saved only into one they run, and the
// server refuses anything else (requireCampaign) whatever this list says.
async function loadCamps() {
  try {
    const [c, me] = await Promise.all([api('campaigns?limit=500'), api('me')]);
    S.camps = (c.campaigns || []).filter((x) => x.gm_email === me.email);
  } catch { S.camps = []; }
}
const post = (path, method, body) => api(path, { method, headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body) });
function keepFail(err) { S.keepMsg = err.message; S.keepErr = true; render(); }
// A city not yet kept, saved into one of the G.M.'s campaigns: by Save, and
// by Flesh out on an NPC, whose sheet and dossier need a campaign to be in.
async function keepInto(campaignId) {
  if (!campaignId) throw new Error('Choose a campaign to keep the city in');
  const res = await post(`campaigns/${campaignId}/cities`, 'POST', { city: S.city });
  S.saved = res.city; S.dirty = false;
  S.keepMsg = `Kept ${res.city.name}. Nothing is shown to the players until you say so.`; S.keepErr = false;
  save();
}
// A reroll or an edit to a saved city marks it changed; Save puts it back.
function changed() { if (S.saved) S.dirty = true; }

// ── actions ──
const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.trunc(Number(v)) || 0));

async function generate() {
  const problems = settingsProblems(S.settings);
  if (problems.length) return render();
  S.busy = true; S.msg = ''; S.err = false;
  render();
  const seed = S.seed.trim() ? (Number(S.seed) >>> 0 || hashSeed(S.seed)) : newSeed();
  try {
    let pool = null;
    let theme = null;
    const text = S.themeText.trim();
    if (text) {
      S.msg = 'Writing the theme - about a minute…'; render();
      // The names come with the theme, as its pool; the city keeps the rest.
      const { names, ...pack } = await writeTheme(text);
      pool = names;
      // A city keeps its own copy of the pack, and which saved theme it came from.
      theme = { intensity: S.intensity, pack, ...(S.themeId ? { library_id: S.themeId } : {}) };
    } else if (S.settings.races.some((x) => x.theme?.trim())) {
      S.msg = 'Asking for a name pool…'; render();
      const { system, prompt } = poolPrompt(S.settings, 'fantasy');
      // 12,000 tokens: the first try at 4,000 stopped mid-list (stop_reason
      // max_tokens) once the model's thinking and ~300 names were counted.
      const res = await claudeRequest({ model: CLAUDE_DEFAULT_MODEL, max_tokens: 12000, system,
        messages: [{ role: 'user', content: prompt }] });
      if (res.stop_reason === 'max_tokens') throw new Error('The name pool was cut off before it finished - try again, or a shorter theme');
      pool = parsePool(res.content?.map((b) => b.text || '').join('') || '', S.settings);
    }
    S.city = withMap(generateCity(S.settings, seed, pool, theme));
    // A new city is not the saved one: saving it makes another row.
    S.saved = null; S.dirty = false; S.keepMsg = '';
    S.msg = '';
    save();
  } catch (err) {
    S.msg = err.message; S.err = true;
  }
  S.busy = false;
  render();
}
// A typed seed that is not a number is still a seed.
function hashSeed(s) { let h = 0; for (const ch of s) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0; return h; }

window.City = {
  set(key, value) {
    const s = S.settings;
    if (key === 'population') s.population = num(value, 1, 10000000);
    else if (key === 'npcCount') s.npcCount = num(value, 0, 200);
    else if (key === 'everyRace') s.everyRace = !!value;
    else if (key === 'system') {
      s.system = value; S.rccs = null; S.occs = null; S.npcForm = null;
      // A saved theme belongs to one game, so the list is the new game's.
      S.library = null; loadLibrary().then(render);
      // Races are the setting's own: a row the new setting has no class for
      // would build a city of a people that setting does not have.
      loadRaces().then(() => {
        const ids = new Set(S.rccs.map((c) => c.id));
        if (s.races.some((x) => !ids.has(x.id))) {
          const human = S.rccs.find((c) => c.id === 'human') || S.rccs[0];
          s.races = human ? [{ id: human.id, name: human.name, pct: 100, theme: '' }] : [];
        }
        save(); render();
      });
    }
    save(); render();
  },
  suggest(pop) { if (pop) { S.settings.population = Number(pop); save(); render(); } },
  race(i, key, value) {
    const x = S.settings.races[i];
    if (key === 'id') { const c = S.rccs.find((r) => r.id === value); x.id = value; x.name = c?.name || value; x.takesOcc = !!c?.takesOcc; }
    else if (key === 'pct') x.pct = Math.max(0, Math.min(100, Number(value) || 0));
    else x[key] = value;
    save(); render();
  },
  addRace() {
    const taken = new Set(S.settings.races.map((x) => x.id));
    const next = (S.rccs || []).find((c) => !taken.has(c.id));
    if (next) S.settings.races.push({ id: next.id, name: next.name, pct: 0, theme: '', takesOcc: !!next.takesOcc });
    save(); render();
  },
  dropRace(i) { S.settings.races.splice(i, 1); save(); render(); },
  restHuman() {
    const human = (S.rccs || []).find((c) => c.id === 'human') || { id: 'human', name: 'Human' };
    S.settings.races = restAreHuman(S.settings.races, { ...human, theme: '' });
    save(); render();
  },
  theme(v) {
    S.themeText = String(v || '');
    // A different theme is no longer the saved one it was loaded from.
    if (S.loadedPack && S.themeText.trim() !== S.loadedPack.prompt) { S.themeId = null; S.loadedPack = null; }
    save(); render();
  },
  intensity(v) { if (THEME_INTENSITY[v]) S.intensity = v; save(); },
  rewriteTheme() { S.themeParts = {}; S.themeStatus = {}; save(); render(); },
  rewritePart(part) { delete S.themeParts[part]; delete S.themeStatus[part]; save(); render(); },
  libraryOpen(open) { S.libraryOpen = !!open; },
  editKey(k) { S.editKey = k; render(); },
  async saveTheme(update) {
    const pack = currentPack();
    if (!pack) return;
    // Lines for a race this city does not have, kept from the saved theme.
    if (S.loadedPack?.raceLines) pack.raceLines = { ...S.loadedPack.raceLines, ...(pack.raceLines || {}) };
    try {
      const res = update && S.themeId
        ? await post(`city-themes/${S.themeId}`, 'PATCH', { pack })
        : await post('city-themes', 'POST', { pack });
      S.themeId = res.theme.id; S.loadedPack = pack;
      S.libraryMsg = update ? `Saved the changes to ${res.theme.name}.` : `Saved ${res.theme.name}.`; S.libraryErr = false;
      await loadLibrary();
      save(); render();
    } catch (err) { libraryFail(err); }
  },
  async useTheme(id) {
    try {
      const { theme } = await api(`city-themes/${id}`);
      // Checked on the way in too: a saved theme meets the rules a written one does.
      const pack = validateSavedTheme(theme.pack);
      const text = pack.prompt;
      S.themeText = text;
      S.themeParts = Object.fromEntries(Object.entries(themeParts(pack)).map(([p, value]) => [p, { key: partKey(p, text), value }]));
      S.themeStatus = {}; S.themeId = theme.id; S.loadedPack = pack;
      S.libraryMsg = `Using ${theme.name}. Generate builds a city from it with no AI call.`; S.libraryErr = false;
      save(); render();
    } catch (err) { libraryFail(err); }
  },
  async renameTheme(id) {
    const t = (S.library || []).find((x) => x.id === id);
    const name = prompt('A new name for this theme', t?.name || '');
    if (!name || !name.trim()) return;
    try {
      await post(`city-themes/${id}`, 'PATCH', { name: name.trim() });
      S.libraryMsg = `Renamed it ${name.trim()}.`; S.libraryErr = false;
      await loadLibrary(); render();
    } catch (err) { libraryFail(err); }
  },
  async deleteTheme(id) {
    const t = (S.library || []).find((x) => x.id === id);
    if (!confirm(`Delete the saved theme "${t?.name || id}"? Cities already made from it keep their own copy.`)) return;
    try {
      await api(`city-themes/${id}`, { method: 'DELETE' });
      if (S.themeId === id) { S.themeId = null; S.loadedPack = null; }
      S.libraryMsg = 'Deleted.'; S.libraryErr = false;
      await loadLibrary(); save(); render();
    } catch (err) { libraryFail(err); }
  },
  // A saved theme written again for another game: five calls, each with the
  // new game's rules and the old theme's lines for that part. Saved as a NEW
  // theme that says which it came from; the old one is unchanged. A part that
  // fails is kept apart, and adapting again asks for it alone.
  async adaptTheme(id, system) {
    if (!system || S.adapt?.busy) return;
    const label = SETTING_LABEL[system] || system;
    if (S.adapt?.id !== id || S.adapt?.system !== system) S.adapt = { id, system, parts: {} };
    S.adapt.busy = true;
    S.libraryMsg = `Adapting it to ${label} - five calls, about a minute…`; S.libraryErr = false; render();
    try {
      const { theme } = await api(`city-themes/${id}`);
      const source = validateSavedTheme(theme.pack);
      // The new game's races: Human, and any race the theme named that the
      // new game has too - its own lines are written again for it.
      const rccs = (await api(`classes?system=${encodeURIComponent(system)}&category=rcc`)).classes || [];
      const human = tablesFor(system)?.HUMAN || { id: 'human', name: 'Human' };
      const named = Object.entries(source.raceLines || {}).filter(([rid]) => rid !== human.id && rccs.some((c) => c.id === rid));
      const races = [human, ...named.map(([rid, x]) => ({ id: rid, name: x.name }))]
        .map((x, i, all) => ({ id: x.id, name: x.name, pct: 100 / all.length }));
      const settings = { system, races };
      const failed = [];
      await Promise.all(Object.keys(THEME_PARTS).filter((part) => !S.adapt.parts[part]).map(async (part) => {
        try {
          S.adapt.parts[part] = parseThemePart(part, await askForPart(adaptPrompt(part, settings, source)), settings, source.prompt);
        } catch (err) { failed.push(`${part} (${err.message})`); }
      }));
      if (failed.length) {
        throw new Error(`The adaptation's ${failed.join(' and ')} ${failed.length === 1 ? 'was' : 'were'} not written. `
          + 'Adapt again to ask for only what is missing.');
      }
      const pack = assembleThemePack(source.prompt, S.adapt.parts, settings);
      const res = await post('city-themes', 'POST', { pack, name: `${theme.name} (${label})`, adapted_from: id });
      S.adapt = null;
      S.libraryMsg = `Saved ${res.theme.name}. Switch the setting to ${label} to use it.`; S.libraryErr = false;
      await loadLibrary(); render();
    } catch (err) {
      if (S.adapt) S.adapt.busy = false;
      libraryFail(err);
    }
  },
  applyEdit() {
    const key = THEME_TABLES.includes(S.editKey) ? S.editKey : THEME_TABLES[0];
    const lines = ($('theme-edit')?.value || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const text = S.themeText.trim();
    try {
      const [part, value] = editThemeTable(currentParts(), key, lines, S.settings, text);
      S.themeParts[part] = { key: partKey(part, text), value };
      S.libraryMsg = `Changed the ${tableLabel(key)}. The next Generate uses them${S.themeId ? ' - save the theme to keep them' : ''}.`;
      S.libraryErr = false;
      save(); render();
    } catch (err) { libraryFail(err); }
  },
  seed(v) { S.seed = v; },
  generate,
  lock(id) { S.city = toggleLock(S.city, id); changed(); save(); render(); },
  async keep() {
    S.keepMsg = ''; S.keepErr = false;
    try {
      if (S.saved) {
        const { reveal: _r, public: _p, ...summary } = await post(`cities/${S.saved.id}`, 'PATCH', { city: S.city });
        S.saved = { ...S.saved, ...summary };
        S.keepMsg = 'Saved.';
      } else {
        await keepInto(Number($('keep-camp')?.value));
      }
      S.dirty = false;
      save(); render();
    } catch (err) { keepFail(err); }
  },
  async showMap(on) {
    try {
      const res = await post(`cities/${S.saved.id}`, 'PATCH', { show_map: !!on });
      S.saved = { ...S.saved, show_map: res.show_map };
      S.keepMsg = res.show_map ? 'The map is shown to the players - revealed pins only.' : 'The map is hidden again.';
      S.keepErr = false; save(); render();
    } catch (err) { keepFail(err); }
  },
  // Reveal and public text are saved straight away: they are the switches a
  // G.M. flips mid-session, and waiting for "Save changes" would lose them.
  async reveal(id) {
    try {
      const res = await post(`cities/${S.saved.id}`, 'PATCH', { reveal: { [id]: !revealed(S.city, id) } });
      S.city = { ...S.city, reveal: res.reveal };
      save(); render();
    } catch (err) { keepFail(err); }
  },
  async publicText(id, text) {
    try {
      const res = await post(`cities/${S.saved.id}`, 'PATCH', { public: { [id]: text } });
      S.city = { ...S.city, public: res.public };
      save();
    } catch (err) { keepFail(err); }
  },
  async listSaved(campaignId) {
    S.openCamp = campaignId; S.savedList = null;
    if (!campaignId) return render();
    try { S.savedList = (await api(`campaigns/${campaignId}/cities`)).cities || []; } catch (err) { return keepFail(err); }
    render();
  },
  async openSaved(id) {
    try {
      const res = await api(`cities/${id}`);
      S.city = res.city.map ? res.city : withMap(res.city);
      S.saved = { id: res.id, campaign_id: res.campaign_id, name: res.name, show_map: res.show_map };
      S.settings = structuredClone(res.city.settings);
      S.dirty = false; S.keepMsg = `Opened ${res.name}.`; S.keepErr = false;
      save(); render();
    } catch (err) { keepFail(err); }
  },
  async deleteSaved() {
    if (!confirm(`Delete the saved ${S.city.overview.name} from its campaign? The city stays on this page until you start another.`)) return;
    try {
      await api(`cities/${S.saved.id}`, { method: 'DELETE' });
      S.saved = null; S.dirty = false; S.keepMsg = 'Deleted from the campaign.'; S.keepErr = false;
      save(); render();
    } catch (err) { keepFail(err); }
  },
  async stock(id) {
    try { S.city = stockShop(S.city, id, await loadGear()); S.stockMsg = ''; changed(); save(); }
    catch (err) { S.stockMsg = 'Could not stock it: ' + err.message; }
    render();
  },
  async restock(id) {
    try { S.city = restockShop(S.city, id, await loadGear()); changed(); save(); }
    catch (err) { S.stockMsg = 'Could not restock it: ' + err.message; }
    render();
  },
  async stockAll() {
    try {
      const gear = await loadGear();
      for (const shop of S.city.shops) S.city = stockShop(S.city, shop.id, gear);
      S.stockMsg = ''; changed(); save();
    } catch (err) { S.stockMsg = 'Could not stock the shops: ' + err.message; }
    render();
  },
  // At the NPC's own level (npcLevel), the one Flesh out's form starts from.
  // The link is part of the kept city: saved at once, like a reveal.
  async rollStats(id) {
    S.rolls[id] = { busy: true };
    render();
    try {
      const { body, made } = await rollSheet(id);
      S.rolls[id] = { msg: rolledAs(id, body, made) + '.' };
    } catch (err) {
      // The roller's own words - a race that bars the job, a class it cannot build.
      S.rolls[id] = { msg: err.message, err: true };
    }
    render();
  },
  // One call for one entry. A kept city saves the answer at once, like a
  // rolled sheet: it cost a call, and "Save changes" is easy to forget.
  async flesh(id, opts) {
    S.flesh[id] = { busy: true };
    render();
    try {
      const { system, prompt } = fleshPrompt(S.city, id, opts);
      const res = await claudeRequest({ model: CLAUDE_DEFAULT_MODEL, max_tokens: 4000, system,
        messages: [{ role: 'user', content: prompt }] });
      if (res.stop_reason === 'max_tokens') throw new Error('The answer was cut off before it finished - try again');
      S.city = withFlesh(S.city, id, parseFlesh(res.content?.map((b) => b.text || '').join('') || ''));
      if (S.saved) {
        const { reveal: _r, public: _p, ...summary } = await post(`cities/${S.saved.id}`, 'PATCH', { city: S.city });
        S.saved = { ...S.saved, ...summary };
      }
      S.flesh[id] = {};
      save();
    } catch (err) {
      S.flesh[id] = { err: err.message };
    }
    render();
    return !S.flesh[id].err;
  },
  async fleshForm(id) {
    const c = S.city;
    const own = (S.camps || []).filter((x) => x.system === c.settings.system);
    S.npcForm = { id, level: npcLevel(c, id), occ: wantsOcc(c, id) ? npcOcc(c, id) || '' : '',
      campaign: S.saved?.campaign_id ?? own[0]?.id ?? '', msg: '', err: false };
    render();
    await loadOccs();
    render();
  },
  npcField(key, value) {
    if (!S.npcForm) return;
    S.npcForm[key] = key === 'level' ? Math.max(1, Math.min(15, Math.trunc(Number(value)) || 1)) : value;
  },
  closeNpcForm() { S.npcForm = null; render(); },
  // In order: the city saved if it is not, the prose, the sheet, its notes,
  // the dossier and its link. A failure stops there and says so; what was
  // done before it stays done, so pressing again finishes the rest.
  async fleshNpc(id) {
    const f = S.npcForm;
    if (!f || f.id !== id || f.busy) return;
    const step = (msg) => { f.msg = msg; f.err = false; render(); };
    f.busy = true; f.clash = null;
    try {
      if (!S.saved) {
        step('Saving the city into the campaign…');
        await keepInto(Number(f.campaign));
      }
      step('Writing the prose…');
      const opts = S.city.npcs.find((n) => n.id === id).sheet_id ? {} : { level: f.level, occ: f.occ };
      if (!(await City.flesh(id, opts))) throw new Error('The prose was not written, so nothing else was made');
      const rolled = await sheetWithNotes({
        sheetId: () => S.city.npcs.find((x) => x.id === id).sheet_id,
        roll: async () => {
          step('Rolling the sheet…');
          try {
            const { body, made } = await rollSheet(id, { level: f.level, occ: f.occ });
            return rolledAs(id, body, made);
          } catch (err) {
            throw new Error(`The prose is kept. No sheet: ${err.message}`);
          }
        },
        readNotes: async (sheet) => (await api(`characters/${sheet}`)).character.notes,
        // Only the G.M. can open an NPC sheet, so the secret goes here.
        writeNotes: (sheet) => post(`characters/${sheet}`, 'PATCH', { notes: npcNotes(S.city, id) }),
      });
      const n = S.city.npcs.find((x) => x.id === id);
      if (!n.dossier_id) {
        step('Making the dossier…');
        try {
          const res = await post(`campaigns/${S.saved.campaign_id}/npcs`, 'POST', npcDossier(S.city, id));
          await joinDossier(id, res.npc.id);
        } catch (err) {
          if (err.status !== 409 || !err.detail?.npc_id) throw err;
          // Names are unique per campaign: offer the one that is there.
          const there = await api(`campaigns/${S.saved.campaign_id}/npcs/${err.detail.npc_id}`).catch(() => null);
          f.clash = { npc_id: err.detail.npc_id, linkedTo: there?.npc?.character_id ?? null };
          f.busy = false; f.msg = rolled ? rolled + '.' : ''; f.err = false;
          return render();
        }
      }
      S.npcForm = null;
      S.rolls[id] = { msg: `${rolled ? rolled + ', and' : 'Written, and'} in People as a dossier linked to the sheet.` };
      render();
    } catch (err) {
      if (S.npcForm === f) { f.busy = false; f.msg = err.message; f.err = true; }
      render();
    }
  },
  async linkExisting(id) {
    const f = S.npcForm;
    if (!f?.clash || f.busy) return;
    f.busy = true; render();
    try {
      await joinDossier(id, f.clash.npc_id);
      S.npcForm = null;
      S.rolls[id] = { msg: 'Linked to the dossier already in People.' };
    } catch (err) { f.busy = false; f.msg = err.message; f.err = true; }
    render();
  },
  forget() { S.saved = null; S.dirty = false; S.keepMsg = ''; save(); render(); },
  // The city a reroll replaced, kept for ONE undo. A reroll is one press and
  // the result is random: the shop you liked and forgot to lock is otherwise gone.
  reroll(id) { S.before = S.city; S.city = withMap(rerollEntry(S.city, id)); changed(); save(); render(); },
  rerollAll() { S.before = S.city; S.city = withMap(rerollCity(S.city, newSeed())); changed(); save(); render(); },
  undoReroll() { if (!S.before) return; S.city = S.before; S.before = null; changed(); save(); render(); },
  // A pin names an entry: bring it into view and mark it for a moment.
  goto(id) {
    const el = document.getElementById('e-' + id);
    if (!el) return;
    // An instant jump: the flash already says where you landed, and a smooth
    // scroll does not move at all in a page the browser is not painting.
    el.scrollIntoView({ block: 'center' });
    el.classList.add('is-flash');
    setTimeout(() => el.classList.remove('is-flash'), 1600);
  },
  exportJson() {
    const blob = new Blob([exportJson(S.city)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(S.city.overview.name || 'city').replace(/[^\w-]+/g, '-').toLowerCase()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
};

restore();
await Promise.all([loadRaces(), loadCamps(), loadLibrary()]);
// ?seed=N opens on that city, built from the settings on screen - a seed can
// be passed on, and a printed page can be made without clicking. Built-in
// names only: a URL never spends an AI call.
const urlSeed = new URLSearchParams(location.search).get('seed');
if (urlSeed && !settingsProblems(S.settings).length) {
  S.seed = urlSeed;
  S.city = withMap(generateCity(S.settings, Number(urlSeed) >>> 0 || hashSeed(urlSeed), null));
  // A city from the URL is a new city, whatever was kept before it: left
  // pointing at the saved row, "Save changes" would overwrite that city
  // with this one. Seen when a reload of ?seed= showed "Saved in ...".
  S.saved = null; S.dirty = false;
}
render();
