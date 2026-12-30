// Marvel Heroes - GM tools.
//
// Panels for the GM of one campaign:
//   - the ROSTER: each linked hero's Health, Karma and Karma pool, with - and +.
//     Every press is a PATCH that writes the hero's own row and logs the change
//     (migration 086); Recent changes lists the log and undoes one;
//   - INITIATIVE, by house rule R25 (js/initiative.js): heroes, NPCs and quick
//     entries, a "Talent applies" tick per combatant per round, the roll and the
//     tie-breaker that placed each row, next turn and re-roll all. WHILE THE
//     TABLE IS OPEN it lives in the table's room instead, where every phone and
//     the TV follow it, and is run from the table page (apps/table/, the same
//     R25 module, called by the room): this panel then says so and links there,
//     and the room view opens the table's TV view. With no table open it lives
//     in this browser (localStorage, one list per campaign) as it always has,
//     and the room view reads it from there;
//   - a FEAT roller on the Universal Table (js/feat.js, data/universal.json);
//   - the GM's own notes (msh_campaigns.gm_notes);
//   - the setting: the GM's own pages and their pictures, the shared view
//     (shared/js/campaign/setting.js). A picture revealed there is a handout
//     on the Campaigns page, and Present opens it in present.html;
//   - an NPC roller: the hero generator run on the server with a body type,
//     origin, number of Powers and highest rank, writing a hidden NPC sheet
//     that can join the initiative list;
//   - an NPC from the book: one of the codex's Notable NPCs (js/npc-book.js),
//     its printed numbers with the book's misprints corrected, written as the
//     same hidden NPC sheet.
//
// ?c=<id> opens a campaign.

import { api, errorOf } from '../js/api.js';
import { rng, newSeed, d100 } from '../js/dice.js';
import { makeFeat } from '../js/feat.js';
import { esc, renderSheet, tagline } from '../js/sheet.js';
import { rollInitiative, initiativeTalents } from '../js/initiative.js';
import { campaignUi } from '../js/campaign-ui.js';
import { bookChoices } from '../js/npc-book.js';
import { transferDialog } from '../js/transfer.js';

const $ = (sel, root = document) => root.querySelector(sel);
const FIELDS = [['health', 'Health'], ['karma', 'Karma'], ['karma_pool', 'Karma pool']];
const G = { campaigns: [], id: null, detail: null, events: [], npcs: [], initTalents: new Set(), init: null };

async function loadData(...names) {
  const out = {};
  await Promise.all(names.map(async (n) => {
    const res = await fetch(`../data/${n}.json`);
    if (!res.ok) throw new Error(`data/${n}.json: ${res.status}`);
    out[n] = await res.json();
  }));
  return out;
}

const fail = (text) => { $('#load-error').hidden = false; $('#load-error').textContent = text; };
const status = (text) => { $('#gm-status').textContent = text; };

// ---------------------------------------------------------------- roster

// The number a hero's sheet holds now: what was written on it, else what the
// hero was built with for Health and Karma, else nothing. The server reads it
// the same way (_lib/campaigns.js currentSql).
function current(h, f) {
  if (Number.isInteger(h.sheet?.[f])) return h.sheet[f];
  if ((f === 'health' || f === 'karma') && Number.isInteger(h.snapshot?.[f])) return h.snapshot[f];
  return 0;
}

function drawRoster() {
  const heroes = G.detail.heroes;
  $('#gm-roster').innerHTML = heroes.length ? heroes.map((h) => `
    <article class="roster-row" aria-label="${esc(h.name)}">
      <div class="roster-who"><strong>${esc(h.name)}</strong><span class="muted">${esc(h.owner_email)}</span></div>
      ${FIELDS.map(([f, label]) => `<div class="roster-num">
        <span class="sh-label">${label}${f === 'health' && Number.isInteger(h.snapshot?.health) ? ` <span class="muted">of ${h.snapshot.health}</span>` : ''}</span>
        <div class="stepper">
          <button type="button" class="btn secondary small" data-hero="${esc(h.id)}" data-f="${f}" data-sign="-1" aria-label="${label} down for ${esc(h.name)}">-</button>
          <output>${current(h, f)}</output>
          <button type="button" class="btn secondary small" data-hero="${esc(h.id)}" data-f="${f}" data-sign="1" aria-label="${label} up for ${esc(h.name)}">+</button>
        </div></div>`).join('')}
    </article>`).join('') : '<p class="muted">No heroes in this campaign yet. Players add them on the Campaigns page.</p>';
}

async function change(heroId, field, delta) {
  let hero;
  try {
    ({ hero } = await api(`campaigns/${G.id}/heroes/${encodeURIComponent(heroId)}`, { method: 'PATCH', body: { [field]: delta } }));
  } catch (err) { status(errorOf(err)); return; }
  const i = G.detail.heroes.findIndex((h) => h.id === heroId);
  if (i >= 0) G.detail.heroes[i] = { ...G.detail.heroes[i], ...hero };
  drawRoster();
  await loadLog();
}

async function loadLog() {
  try { G.events = (await api(`campaigns/${G.id}/events`)).events; } catch { G.events = []; }
  const label = Object.fromEntries([...FIELDS, ['advancement', 'Advancement']]);
  $('#gm-log').innerHTML = G.events.length ? G.events.map((e) => `<li class="log-row${e.undone_by ? ' undone' : ''}">
      <span><strong>${esc(e.hero_name)}</strong> ${esc(label[e.field] || e.field)} ${e.delta > 0 ? '+' : ''}${e.delta}
        <span class="muted">${e.before} to ${e.after}${e.undoes ? ', an undo' : ''}${e.undone_by ? ', undone' : ''}</span></span>
      ${!e.undoes && !e.undone_by ? `<button type="button" class="btn secondary small" data-undo="${e.id}">Undo</button>` : ''}
    </li>`).join('') : '<li class="muted">No changes yet.</li>';
}

async function undo(id) {
  let hero;
  try { ({ hero } = await api(`campaigns/${G.id}/events`, { method: 'POST', body: { undo: id } })); } catch (err) { status(errorOf(err)); return; }
  const i = G.detail.heroes.findIndex((h) => h.id === hero?.id);
  if (i >= 0) G.detail.heroes[i] = { ...G.detail.heroes[i], ...hero };
  drawRoster();
  await loadLog();
  status('Undone.');
}

// ---------------------------------------------------------------- initiative

const initKey = () => `mh-init-${G.id}`;
const emptyInit = () => ({ round: 1, turn: 0, entries: [], order: null });

function loadInit() {
  try { G.init = JSON.parse(localStorage.getItem(initKey()) || 'null') || emptyInit(); } catch { G.init = emptyInit(); }
}
// Saved on every change, which is also what tells the room view to redraw.
function saveInit() {
  try { localStorage.setItem(initKey(), JSON.stringify(G.init)); } catch { /* storage may be blocked; the list still works */ }
  drawInit();
}

const hasInitTalent = (snapshot) => (snapshot?.talents || []).some((t) => G.initTalents.has(t.id));

function addEntry(e) {
  if (G.init.entries.some((x) => x.key === e.key)) return false;
  G.init.entries.push({ ...e, applies: false });
  G.init.order = null;
  return true;
}

function drawInit() {
  const I = G.init;
  $('#init-round').textContent = `- round ${I.round}`;
  $('#init-roll').textContent = I.order ? 'Re-roll all' : 'Roll the round';
  $('#init-next').disabled = !I.order;
  const rows = I.order ?? I.entries;
  const entry = (key) => I.entries.find((e) => e.key === key);
  $('#init-list').innerHTML = rows.length ? rows.map((r, i) => {
    const e = entry(r.key) || r;
    const on = I.order && i === I.turn;
    const rolled = I.order ? `<span class="init-roll">${String(r.roll).padStart(2, '0')}</span>${r.rerolls.length ? ` <span class="muted">then ${r.rerolls.map((n) => String(n).padStart(2, '0')).join(', ')}</span>` : ''}`
      : '<span class="muted">not rolled</span>';
    return `<li class="init-row${on ? ' on' : ''}"${on ? ' aria-current="true"' : ''}>
      <span class="init-name"><strong>${esc(e.name)}</strong> <span class="muted">Agility ${esc(e.agility)}${e.kind === 'npc' ? ', NPC' : ''}</span></span>
      <span class="init-rolled">${rolled} ${(r.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join(' ')}</span>
      ${e.talent ? `<label class="check"><input type="checkbox" data-applies="${esc(e.key)}"${e.applies ? ' checked' : ''}> Talent applies</label>`
        : '<span class="muted init-notalent">no initiative Talent</span>'}
      <button type="button" class="btn secondary small" data-drop="${esc(e.key)}" aria-label="Take ${esc(e.name)} out of initiative">Remove</button>
    </li>`;
  }).join('') : '<li class="muted">Nobody yet. Add every hero, an NPC or anyone else below.</li>';
}

function wireInit() {
  $('#init-roll').addEventListener('click', () => {
    if (!G.init.entries.length) return;
    G.init.order = rollInitiative(G.init.entries, rng(newSeed()));
    G.init.turn = 0;
    saveInit();
  });
  // Past the last combatant the round ends: the order goes, and so does every
  // tick, because a Talent applies to one round's circumstances.
  $('#init-next').addEventListener('click', () => {
    if (!G.init.order) return;
    if (G.init.turn + 1 < G.init.order.length) G.init.turn += 1;
    else {
      G.init.round += 1;
      G.init.turn = 0;
      G.init.order = null;
      for (const e of G.init.entries) e.applies = false;
    }
    saveInit();
  });
  $('#init-heroes').addEventListener('click', () => {
    for (const h of G.detail.heroes) {
      addEntry({ key: `hero:${h.id}`, kind: 'hero', name: h.name,
        agility: h.snapshot?.abilities?.agility?.number ?? 0, talent: hasInitTalent(h.snapshot) });
    }
    saveInit();
  });
  $('#init-clear').addEventListener('click', () => {
    if (G.init.entries.length && !confirm('Clear the initiative list?')) return;
    G.init = emptyInit();
    saveInit();
  });
  $('#init-add').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const name = String(f.get('name') || '').trim();
    if (!name) return;
    addEntry({ key: `quick:${Date.now().toString(36)}:${name}`, kind: 'quick', name,
      agility: Math.max(0, Math.floor(Number(f.get('agility')) || 0)), talent: f.get('talent') === 'on' });
    e.target.reset();
    saveInit();
  });
  $('#init-npc').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = G.npcs.find((x) => String(x.id) === $('#init-npc-pick').value);
    if (!n) return;
    addEntry({ key: `npc:${n.id}`, kind: 'npc', name: n.name,
      agility: n.snapshot?.abilities?.agility?.number ?? 0, talent: hasInitTalent(n.snapshot) });
    saveInit();
  });
  $('#init-list').addEventListener('change', (e) => {
    const box = e.target.closest('[data-applies]');
    if (!box) return;
    const entry = G.init.entries.find((x) => x.key === box.dataset.applies);
    if (entry) entry.applies = box.checked;
    saveInit();
  });
  $('#init-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-drop]');
    if (!b) return;
    G.init.entries = G.init.entries.filter((x) => x.key !== b.dataset.drop);
    if (G.init.order) {
      const at = G.init.order.findIndex((x) => x.key === b.dataset.drop);
      G.init.order.splice(at, 1);
      if (at < G.init.turn) G.init.turn -= 1;
      if (!G.init.order.length) G.init.order = null;
      else G.init.turn = Math.min(G.init.turn, G.init.order.length - 1);
    }
    saveInit();
  });
}

// While The Table is open for this campaign, initiative is the room's: the
// local list is set aside (not deleted) and this panel points at the table.
// A deployment without the room answers 503 here, and the local list stays.
async function tableInit(campaignId) {
  let table = {};
  try { table = await api(`table/status?campaign_id=${campaignId}`); } catch { /* no table to follow */ }
  const live = table.open && table.room === 'open';
  $('#init-local').hidden = live;
  $('#init-table').hidden = !live;
  $('#gm-room-link').href = live ? `/apps/table/?code=${encodeURIComponent(table.code)}&as=display` : `room.html?c=${campaignId}`;
  if (!live) return;
  const code = esc(table.code);
  $('#init-table').innerHTML = `The table is open (code <strong>${code}</strong>), so initiative runs there, where every phone and the TV follow it.
    <a href="/apps/table/?code=${encodeURIComponent(table.code)}">Run it from the table</a>.`;
}

// ---------------------------------------------------------------- NPCs

// NPC sheets the GM has rolled for this campaign (msh_npc_sheets): listed under
// the roller with show/hide, and offered to the initiative list.
async function loadNpcs() {
  try { G.npcs = (await api(`campaigns/${G.id}/npc-sheets`)).npcs; } catch { G.npcs = []; }
  $('#init-npc').hidden = !G.npcs.length;
  $('#init-npc-pick').innerHTML = G.npcs.map((n) => `<option value="${n.id}">${esc(n.name)}</option>`).join('');
  $('#npc-list').innerHTML = G.npcs.map((n) => `<li class="log-row">
      <span><button type="button" class="linklike" data-npc-show="${n.id}">${esc(n.name)}</button>
        <span class="muted">${esc(tagline(n.snapshot))}; ${n.hidden ? 'hidden' : 'shown to players'}</span></span>
      <span class="row"><button type="button" class="btn secondary small" data-npc-hide="${n.id}" data-hidden="${n.hidden}">${n.hidden ? 'Show' : 'Hide'}</button>
        <button type="button" class="btn secondary small" data-npc-give="${n.id}" aria-label="Transfer ${esc(n.name)} to a player">Transfer to player...</button>
        <button type="button" class="btn secondary small" data-npc-drop="${n.id}" aria-label="Delete ${esc(n.name)}">Delete</button></span>
    </li>`).join('');
}

function showNpc(n) {
  const box = $('#npc-sheet');
  box.hidden = false;
  box.innerHTML = renderSheet({ name: n.name, snapshot: n.snapshot, sheet: n.sheet || {} });
  for (const el of box.querySelectorAll('input, textarea')) el.readOnly = true;
}

function initNpcForm(data) {
  const opt = (list) => '<option value="">Roll it</option>' + list.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join('');
  $('#npc-body').innerHTML = opt(data['body-types'].types);
  $('#npc-origin').innerHTML = opt(data.origins.origins);
  $('#npc-ceiling').innerHTML = '<option value="">No limit</option>'
    + data.ranks.ranks.filter((r) => !['shift-0', 'beyond'].includes(r.id)).map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join('');
  // One roll at a time: a double click used to send two generate requests and
  // save two NPCs. The button stays disabled until the request settles, either
  // way (the Palladium roller's busy flag, npc-sheets.js).
  let npcBusy = false;
  $('#npc-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (npcBusy) return;
    const f = new FormData(e.target);
    const body = { name: f.get('name'), dossier: f.get('dossier') === 'on' };
    for (const k of ['body', 'origin', 'ceiling']) if (f.get(k)) body[k] = f.get(k);
    if (f.get('powers')) body.powers = Number(f.get('powers'));
    const btn = e.target.querySelector('button[type="submit"]');
    npcBusy = true;
    btn.disabled = true;
    try {
      $('#npc-status').textContent = 'Rolling...';
      let made;
      try { made = await api(`campaigns/${G.id}/npcs/generate`, { method: 'POST', body }); } catch (err) { $('#npc-status').textContent = errorOf(err); return; }
      $('#npc-status').textContent = `${made.npc.name} rolled${made.dossier_id ? ' and added to People' : ''}.`;
      showNpc({ ...made.npc, sheet: {} });
      await loadNpcs();
    } finally {
      npcBusy = false;
      btn.disabled = false;
    }
  });
  $('#npc-list').addEventListener('click', async (e) => {
    const show = e.target.closest('[data-npc-show]');
    if (show) { showNpc(G.npcs.find((n) => String(n.id) === show.dataset.npcShow)); return; }
    // The sheet becomes a hero the player owns, linked to this campaign, and
    // leaves this list (npc-sheets/transfer.js); its People page stays here.
    const give = e.target.closest('[data-npc-give]');
    if (give) {
      const n = G.npcs.find((x) => String(x.id) === give.dataset.npcGive);
      const moved = await transferDialog({ name: n.name,
        send: (to) => api(`campaigns/${G.id}/npc-sheets/transfer`, { method: 'POST', body: { npc_id: n.id, to_email: to } }) });
      if (!moved) return;
      $('#npc-sheet').hidden = true;
      $('#npc-status').textContent = `Moved ${n.name} to ${moved.to_email}, as a hero in this campaign.`;
      let detail = null;
      try { detail = await api(`campaigns/${G.id}`); } catch { /* the roster keeps what it shows */ }
      if (detail) { G.detail = detail; drawRoster(); }
      await loadNpcs();
      return;
    }
    const hide = e.target.closest('[data-npc-hide]');
    const drop = e.target.closest('[data-npc-drop]');
    if (!hide && !drop) return;
    const id = (hide || drop).dataset.npcHide || (hide || drop).dataset.npcDrop;
    if (drop && !confirm('Delete this NPC? A People page for it stays, without the stats.')) return;
    try {
      if (hide) await api(`campaigns/${G.id}/npc-sheets?id=${id}`, { method: 'PATCH', body: { hidden: hide.dataset.hidden !== '1' } });
      else await api(`campaigns/${G.id}/npc-sheets?id=${id}`, { method: 'DELETE' });
      $('#npc-status').textContent = '';
    } catch (err) { $('#npc-status').textContent = errorOf(err); }
    await loadNpcs();
  });
}

// An NPC from the book: the codex's Notable NPCs (data/npcs.json), one choice
// per character, version and tier (js/npc-book.js). The file is large
// (about 1.5 MB on 2026-12-30), so it loads the first time the field is used
// rather than with the page.
function initBookForm() {
  let choices = null;
  const pick = $('#book-pick');
  const load = async () => {
    if (choices) return choices;
    const res = await fetch('../data/npcs.json');
    if (!res.ok) { $('#book-status').textContent = `The book's NPCs could not load: ${res.status}`; return null; }
    choices = bookChoices(await res.json());
    $('#book-choices').innerHTML = choices.map((c) => `<option value="${esc(c.label)}">${esc(c.team)}</option>`).join('');
    return choices;
  };
  pick.addEventListener('focus', load, { once: true });
  $('#book-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const list = await load();
    const c = list && list.find((x) => x.label === f.get('pick'));
    if (!c) { $('#book-status').textContent = 'Pick a name from the list.'; return; }
    const body = { character: c.character, version: c.version, dossier: f.get('dossier') === 'on' };
    if (c.block !== null) body.block = c.block;
    if (String(f.get('name') || '').trim()) body.name = f.get('name');
    $('#book-status').textContent = 'Adding...';
    let made;
    try { made = await api(`campaigns/${G.id}/npcs/from-book`, { method: 'POST', body }); } catch (err) { $('#book-status').textContent = errorOf(err); return; }
    $('#book-status').textContent = `${made.npc.name} added${made.dossier_id ? ' and put in People' : ''}.`;
    showNpc({ ...made.npc, sheet: {} });
    await loadNpcs();
  });
}

// ---------------------------------------------------------------- setting

const MC = globalThis.mcCampaign;
const drawSetting = () => { $('#gm-setting').innerHTML = MC.setting.html({ presentHref: 'present.html' }); };
async function loadSetting() { await MC.setting.load(); drawSetting(); }
// The Table's panel (shared/js/campaign/table.js): open, the code, close, saved
// sessions. load() also saves a table that closed itself while idle.
const drawTable = () => { $('#gm-table').innerHTML = MC.table.html(); };
async function loadTable() { await MC.table.load(); drawTable(); }

function initSetting(campaignId) {
  MC.init({
    base: '/api/marvel-heroes', campaignId,
    ui: campaignUi(status),
    render: drawSetting,
    // Close the table reloads through here, so the panel redraws and the
    // initiative panel takes its local list back.
    reload: () => Promise.all([loadSetting(), loadTable(), tableInit(campaignId)]),
  });
  MC.setting.state.entry = null;
  MC.setting.state.entryImages = [];
  // Present mode sends the GM back here naming the page it showed.
  const back = Number(new URLSearchParams(location.search).get('entry_id'));
  if (back) MC.setting.open(back);
}

// ---------------------------------------------------------------- FEAT

function initFeat(feat) {
  const rankSel = $('#feat-rank');
  const actionSel = $('#feat-action');
  let cs = 0;
  const next = rng(newSeed());
  rankSel.innerHTML = feat.ladder.map((r) => `<option value="${r.id}">${esc(r.name)}${r.standard !== null ? ` (${r.standard})` : ''}</option>`).join('');
  rankSel.value = 'typical';
  actionSel.innerHTML = '<option value="">A general FEAT</option>'
    + feat.actions.map((a) => `<option value="${a.id}">${esc(a.name)} (${esc(a.abbr)})</option>`).join('');
  const drawCs = () => { $('#feat-cs').textContent = cs === 0 ? '0' : (cs > 0 ? `+${cs}` : String(cs)); };
  $('#feat-cs-down').addEventListener('click', () => { cs = Math.max(-6, cs - 1); drawCs(); });
  $('#feat-cs-up').addEventListener('click', () => { cs = Math.min(6, cs + 1); drawCs(); });
  const nameOf = (id) => feat.ladder.find((r) => r.id === id).name;
  $('#gm-feat').addEventListener('submit', (e) => {
    e.preventDefault();
    const r = feat.roll({ rank: rankSel.value, cs, d100: d100(next), need: $('#feat-need').value, action: actionSel.value || null });
    $('#feat-result').innerHTML = `<div class="feat-roll">${String(r.d100).padStart(2, '0')}</div>
      <div><span class="feat ${r.colour}">${r.colour}</span>
        <span class="verdict ${r.success ? 'ok' : 'no'}">${r.success ? 'Success' : 'Failure'}</span>
        ${r.result ? `<span class="effect">${esc(r.result)}</span>` : ''}
        <p class="muted">${esc(nameOf(r.rank))}${r.column !== r.rank ? ` shifted to ${esc(nameOf(r.column))}` : ''}; needed ${esc(r.need)}.${r.natural ? ` A natural ${r.natural}: an automatic ${r.natural === 13 ? 'White' : 'Red'} (R26).` : ''}</p></div>`;
  });
  drawCs();
}

// ---------------------------------------------------------------- campaign

async function open(id) {
  G.id = id;
  const u = new URL(location.href);
  u.searchParams.set('c', id);
  history.replaceState(null, '', u);
  $('#gm-room-link').href = `room.html?c=${id}`;
  let detail;
  try { detail = await api(`campaigns/${id}`); } catch (err) { $('#gm-body').hidden = true; status(errorOf(err)); return; }
  if (!detail.is_gm) { $('#gm-body').hidden = true; status('Only the GM of a campaign can open its GM tools.'); return; }
  G.detail = detail;
  $('#gm-body').hidden = false;
  status(detail.campaign.open ? '' : 'This campaign is closed: reopen it on the Campaigns page to change anyone.');
  $('#gm-notes-text').value = detail.campaign.gm_notes || '';
  drawRoster();
  loadInit();
  drawInit();
  await tableInit(id);
  initSetting(id);
  await Promise.all([loadLog(), loadNpcs(), loadSetting(), loadTable()]);
}

function wire() {
  $('#gm-campaign').addEventListener('change', (e) => open(Number(e.target.value)));
  $('#gm-roster').addEventListener('click', (e) => {
    const b = e.target.closest('[data-hero]');
    if (!b) return;
    const step = Math.max(1, Math.floor(Number($('#gm-step').value) || 1));
    change(b.dataset.hero, b.dataset.f, step * Number(b.dataset.sign));
  });
  $('#gm-log').addEventListener('click', (e) => {
    const b = e.target.closest('[data-undo]');
    if (b) undo(Number(b.dataset.undo));
  });
  $('#gm-notes').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api(`campaigns/${G.id}`, { method: 'PATCH', body: { gm_notes: $('#gm-notes-text').value } });
      $('#gm-notes-status').textContent = 'Saved.';
    } catch (err) { $('#gm-notes-status').textContent = errorOf(err); }
  });
  wireInit();
}

try {
  const data = await loadData('ranks', 'universal', 'talents', 'body-types', 'origins');
  initFeat(makeFeat(data.ranks, data.universal));
  G.initTalents = new Set(initiativeTalents(data.talents));
  initNpcForm(data);
  initBookForm();
} catch (e) { fail(`The app's tables did not load: ${e.message}`); }
wire();
try { G.campaigns = (await api('campaigns')).campaigns.filter((c) => c.is_gm); } catch (err) { fail(errorOf(err)); }
$('#gm-none').hidden = G.campaigns.length > 0;
$('#gm-campaign').innerHTML = G.campaigns.map((c) => `<option value="${c.id}">${esc(c.name)}${c.open ? '' : ' (closed)'}</option>`).join('');
const want = Number(new URLSearchParams(location.search).get('c'));
const first = G.campaigns.find((c) => c.id === want) || G.campaigns[0];
if (first) { $('#gm-campaign').value = String(first.id); await open(first.id); }
