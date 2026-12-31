// Campaign dashboard — party roster, GM notes, campaign journal feed.
// escHtml() comes from /shared/js/ui.js.
//
// The setting pages, the journal feed and The Table's panel are SHARED with
// every game's GM page: /shared/js/campaign/setting.js, notes.js and table.js
// hold their markup and behaviour,
// and this app's stylesheet styles their `mc-` classes. What stays here is this
// game's: the pools and their steppers, the XP award, rest rates, the GM's own
// notes, and the statted NPCs.
'use strict';

const campaignId = new URLSearchParams(location.search).get('campaign_id');
// Which Setting page to open on arrival, if any. present.html sends the GM
// back here naming the page they were presenting, so leaving the room view
// lands on that page rather than at the top of the roster (P4b).
const openEntryId = new URLSearchParams(location.search).get('entry_id');
const POOLS = [['hp', 'H.P.'], ['sdc', 'S.D.C.'], ['mdc', 'M.D.C.'], ['ppe', 'P.P.E.'], ['isp', 'I.S.P.']];
const D = { campaign: null, isGm: false, roster: [], classNames: {}, amt: 5,
            // Party members UNTICKED for the next XP award. The unticked set
            // rather than the ticked one, so a character who joins mid-session
            // arrives ticked like everyone else, and a roster refresh cannot
            // drop anyone out of the award by replacing the rows.
            xpSkip: new Set() };
const $ = (i) => document.getElementById(i);

// api() and errorDetails() come from js/api.js, loaded first as a classic script.

// The shared views reach this page through one adapter, so none of them
// imports ui.js or knows how this app asks a question or reports a failure.
// A question goes to confirmDialog (js/confirm-dialog.js, loaded first), and a
// failure to flash() below; both used to be the browser's own boxes, which
// halted every script on the page until they were dismissed.
const C = mcCampaign;
C.init({
  base: '/api/character-creator', campaignId,
  ui: {
    esc: escHtml, escJs, undoable,
    modal: (text, opts) => confirmDialog(text, opts),
    toast: (text) => flash(text, true),
  },
  render: () => render(),
  reload: () => { flash(''); return load(); },
});

// The page's status line, #msg, above #app so a render() cannot wipe it: where
// a shared view (a setting page, the journal, The Table) says it failed. The
// roster's own presses keep gmMsg(), beside the buttons. An error is scrolled
// into view if the reader is further down the page.
function flash(text, isError) {
  const el = $('msg');
  if (!el) return;
  el.textContent = text;
  el.className = isError ? 'err small' : 'muted small';
  if (isError && text) el.scrollIntoView({ block: 'nearest' });
}

async function load() {
  try {
    const [campRes, rosterRes, , classesRes] = await Promise.all([
      api('campaigns/' + campaignId),
      api('characters?campaign_id=' + campaignId),
      C.notes.load(),
      // The names projection: this page only ever turns a class_id into a
      // label, and the full list is every class's parsed markdown (~750KB on
      // 2026-08-23, and it grows with every import). Retired classes are
      // included by the projection itself, so a character on one keeps its
      // label.
      api('classes?names=1'),
      // The Table's panel: open, the code, close, saved sessions. Here as
      // well as on the Campaign page because a campaign clicked in the list
      // lands HERE (campaign-list.js), so a panel only on the Campaign page
      // was one nobody found. load() also saves a table that closed itself.
      C.table.load(),
    ]);
    D.campaign = campRes.campaign; D.isGm = campRes.is_gm;
    window.appnav?.setContext({ campaignId, campaignName: D.campaign?.name });
    // The 🎲 beside the Statted NPCs panel's Name boxes (js/name-panel.js).
    if (D.isGm) namePanel.init({ campaignId, system: D.campaign.system });
    D.roster = partyFirst(rosterRes.characters);
    D.classNames = Object.fromEntries(classesRes.classes.map((c) => [c.id, c.name]));
    // The GM's setting pages. After the campaign, because they are GM-only
    // and isGm is what decides whether to ask at all - a player's dashboard
    // makes no request for them.
    if (D.isGm) await C.setting.load();
    // The dossiers, for the Statted NPCs panel's link control. G.M.-only for
    // the same reason the entries are: a player's page never asks.
    if (D.isGm) {
      try { D.dossiers = (await api(`campaigns/${campaignId}/npcs?limit=500`)).npcs || []; }
      catch { D.dossiers = null; }
    }
    render();
    // After that first render, so a page that will not open has somewhere to
    // say so: setMsg writes into markup that does not exist until now. Gated
    // on isGm for the same reason the setting pages are - a player handed this
    // URL makes no request for a page they could not be shown anyway.
    if (D.isGm && openEntryId) await C.setting.open(openEntryId);
  } catch (err) {
    $('app').innerHTML = `<div class="panel"><p class="err">Failed to load: ${escHtml(err.message)}</p></div>`;
  }
}

// THE ACTIVE FORM (Nightbane follow-up 5, 2026-09-17). A roster row whose
// character holds a second body carries `second_form` - its names, which form
// is active, and that form's own S.D.C. and hit points - and while the second
// form is active its pools are the ones shown, stepped and damaged, through
// derive.activePools / playChanges, the pair the sheet routes through. A row
// without one is drawn from `c` exactly as before.
const pools = (c) => derive.activePools(c, c.second_form);
function formTag(c) {
  const f = c.second_form;
  if (!f) return '';
  const name = f.active === 'second' ? f.name : f.first_name;
  return name ? `<span class="tag" title="The form this character is in">${escHtml(name)}</span> ` : '';
}

function poolsCell(c) {
  const p = pools(c);
  const parts = POOLS
    .filter(([k]) => p[k + '_max'] != null || p[k + '_current'] != null)
    .map(([k, label]) => {
      const cur = p[k + '_current'], max = p[k + '_max'];
      const text = `${label} ${cur ?? '—'}/${max ?? '—'}`;
      // The body pools only: a spent I.S.P. pool is not an emergency. Down at
      // zero or below, low at a quarter - the sheet's own threshold - so the
      // G.M. sees who is in trouble without reading every number.
      if (!['hp', 'sdc', 'mdc'].includes(k) || typeof cur !== 'number' || !(max > 0)) return text;
      if (cur <= 0) return `<b class="err" title="Down">${text}</b>`;
      return cur / max <= 0.25 ? `<b class="warn" title="Low">${text}</b>` : text;
    });
  return formTag(c) + (parts.join(' · ') || '—');
}

// ---------- the G.M.'s table view (UI-AUDIT F46) ----------
//
// The roster was text, loaded once: a G.M. tracking five characters opened five
// sheets. For the G.M. only, each row now carries its pools with − and + at the
// chosen amount, a Damage that runs the sheet's own cascade
// (derive.damageCascade), and ↶ for that character's last change. EVERY PRESS
// GOES THROUGH THAT CHARACTER'S OWN EVENTS ROUTE, so it lands in their session
// log and their undo exactly as a press on their sheet would, and the note says
// the G.M. made it. Party-wide initiative stays out: docs/campaign-and-play.md
// records it as deliberately unbuilt, and this does not reopen it.
// The G.M.'s statted NPCs (migration 070) ride in the same roster - the server
// sends them to the G.M. alone - so a fight's hit points are tracked here with
// the same controls. Listed AFTER the party and tagged, so "the party" still
// reads as the party.
function partyFirst(list) {
  return [...(list || [])].sort((a, b) => (a.kind === 'npc') - (b.kind === 'npc'));
}

function rosterRowHtml(c) {
  // Who the next XP award goes to - the G.M.'s view only, and never on an NPC,
  // which awardPartyXp() leaves out whatever is ticked.
  const xpBox = D.isGm && c.kind !== 'npc'
    ? `<input type="checkbox" class="gm-xp-pick noprint" ${D.xpSkip.has(c.id) ? '' : 'checked'}
        aria-label="Award XP to ${escHtml(c.name)}" title="Include in the next XP award, Damage ticked and Rest ticked"
        onchange="gmXpPick(${c.id}, this.checked)"> ` : '';
  return `<tr id="roster-${c.id}">
      <td>${xpBox}<a href="/apps/character-sheet/?id=${c.id}">${escHtml(c.name)}</a>${
        c.kind === 'npc' ? ' <span class="tag">NPC</span>' : ''}</td>
      <td>${escHtml(String(c.class_id).startsWith('notable:') ? 'From the books'
        : String(c.class_id).startsWith('creature:') ? 'A creature from the books'
        : D.classNames[c.class_id] || c.class_id)}${c.occ_class_id ? ' ' + escHtml(D.classNames[c.occ_class_id] || c.occ_class_id) : ''}</td>
      <td>${c.level} <span class="muted small">(${c.xp} XP)</span></td>
      <td class="muted small">${escHtml(c.player_email)}</td>
      <td class="pools-cell">${D.isGm ? gmPoolsCell(c) : poolsCell(c)}</td>
    </tr>`;
}

function gmPoolsCell(c) {
  const p = pools(c);
  const shown = POOLS.filter(([k]) => p[k + '_max'] != null || p[k + '_current'] != null);
  if (!shown.length) return '—';
  return `<div class="gm-pools">${formTag(c)}${shown.map(([k, label]) => `<span class="gm-pool">
        <span class="muted small">${label}</span> <b>${p[k + '_current'] ?? '—'}</b><span class="muted small">/${p[k + '_max'] ?? '—'}</span>
        <button type="button" class="gm-step" aria-label="${escHtml(c.name)} ${label} down" onclick="gmStep(${c.id}, '${k}', -1)">−</button>
        <button type="button" class="gm-step" aria-label="${escHtml(c.name)} ${label} up" onclick="gmStep(${c.id}, '${k}', 1)">+</button>
      </span>`).join('')}
      <span class="gm-acts">
        <button type="button" class="btn btn-sm" onclick="gmDamage(${c.id})">💥 Damage</button>
        <button type="button" class="btn btn-sm btn-ghost" aria-label="Undo ${escHtml(c.name)}'s last change"
          title="Undo the last change" onclick="gmUndo(${c.id})">↶</button>
      </span></div>`;
}

function gmToolbarHtml() {
  const chips = [1, 5, 10].map((n) =>
    `<button type="button" class="gm-amt${D.amt === n ? ' on' : ''}" data-amt="${n}" onclick="gmAmt(${n})">${n}</button>`).join('');
  return `<div class="gm-toolbar noprint">
      <span class="muted small">Amount</span>${chips}
      <input type="number" id="gm-amt-custom" class="gm-amt-custom" min="1" placeholder="#"
        aria-label="Any other amount" value="${[1, 5, 10].includes(D.amt) ? '' : D.amt}">
      <span class="gm-xp">
        <input type="number" id="gm-xp" placeholder="XP" aria-label="XP to award each ticked character">
        <button type="button" class="btn btn-sm" id="gm-xp-btn" onclick="awardPartyXp()">${xpButtonLabel()}</button>
      </span>
      <span class="gm-bulk">
        <button type="button" class="btn btn-sm" onclick="gmDamageTicked()"
          title="Apply the amount as damage to every ticked character">💥 Damage ticked</button>
        <input type="number" id="gm-rest-hours" min="1" placeholder="hrs" style="width:62px"
          aria-label="Hours of rest for the ticked characters">
        <button type="button" class="btn btn-sm" onclick="gmRestTicked()"
          title="Recover each ticked character's pools at the campaign's rest rates">Rest ticked</button>
      </span>
      <span id="gm-msg" class="muted small" role="status" aria-live="polite"></span>
    </div>`;
}

function gmAmt(n, fromField) {
  D.amt = n;
  document.querySelectorAll('.gm-amt').forEach((b) => b.classList.toggle('on', Number(b.dataset.amt) === n));
  if (!fromField) { const f = $('gm-amt-custom'); if (f) f.value = ''; }
}
document.addEventListener('input', (ev) => {
  if (ev.target?.id !== 'gm-amt-custom') return;
  const n = Math.trunc(Number(ev.target.value));
  if (n > 0) gmAmt(n, true);
});

function gmMsg(text, isErr) {
  const el = $('gm-msg');
  if (el) { el.textContent = text; el.className = (isErr ? 'err' : 'muted') + ' small'; }
}

function repaintRow(c) {
  const tr = $('roster-' + c.id);
  if (tr) tr.outerHTML = rosterRowHtml(c);
}

const postJson = (path, body) => api(path, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});

// The server names the form in the event's note; the message here says it too,
// so the G.M. sees which body took it without opening the log.
const formLabel = (c) => (c.second_form?.active === 'second' && c.second_form.name ? ` (${c.second_form.name})` : '');

// EVERY POOL WRITE BELOW GOES THROUGH gmSend: guarded, and one at a time.
//
// The roster is up to twenty seconds old (refreshRoster), so a write of "what
// is shown, less the hit" would erase whatever the player did in between. The
// guard has the server refuse that, and the change is made again on the
// server's numbers, once - what the sheet's sendPoolChange does with a press.
//
// In turn, because each change is made from the row the one before it left:
// two quick presses of + are both made from the same number otherwise, and the
// second is refused as changed elsewhere by the first.
//
// `make` is handed the pools and answers { kind, note, patch }. The promise
// answers { sent, moved }: whether anything was written, and what was found
// changed elsewhere, in words. It rejects when the change did not stand.
let gmSends = Promise.resolve();
function gmSend(c, make) {
  const active = c.second_form?.active;
  const sent = gmSends.then(() => sendPoolWrite(c, active, make));
  gmSends = sent.catch(() => {});
  return sent;
}

async function sendPoolWrite(was, active, make, moved = '') {
  // refreshRoster() replaces the rows, so the row is looked up again after
  // every wait. The form is the one the press was made on.
  const row = () => D.roster.find((x) => x.id === was.id) || was;
  const c = row();
  const form = c.second_form && { ...c.second_form, active };
  const { kind, note, patch } = make(derive.activePools(c, form));
  if (!Object.keys(patch).length) return { sent: false, moved };
  const changes = derive.playChanges(c, form, patch);
  // A pool nobody has ever set is NULL there and 0 in `from`, which the route
  // would refuse every time, so that one goes unguarded.
  const guard = Object.keys(changes.character || {}).every((f) => c[f] != null)
    && Object.keys(changes.second_form || {}).every((f) => form[f] != null);
  try {
    await postJson(`characters/${was.id}/events`, { kind, note, changes, ...(guard ? { guard: true } : {}) });
  } catch (err) {
    const theirs = {}, said = [];
    for (const [group, fields] of [['character', err.detail?.fields], ['second_form', err.detail?.form_fields]]) {
      for (const [f, v] of Object.entries((err.status === 409 && fields) || {})) {
        if (typeof v?.theirs !== 'number') continue;
        (theirs[group] ||= {})[f] = v.theirs;
        const key = f.replace(/_current$/, '');
        said.push(`${POOLS.find(([k]) => k === key)?.[1] || key} was changed elsewhere to ${v.theirs}`);
      }
    }
    if (!said.length) throw err;
    const now = row();
    derive.applyPlayChanges(now, now.second_form, theirs, null);
    repaintRow(now);
    if (moved) throw new Error(`${said.join(', ')} while this was being sent, so it was not applied. Try again.`);
    return sendPoolWrite(was, active, make, said.join(', '));
  }
  const now = row();
  derive.applyPlayChanges(now, now.second_form, changes);
  repaintRow(now);
  return { sent: true, moved };
}

async function gmStep(id, key, sign) {
  const c = D.roster.find((x) => x.id === id);
  if (!c || pools(c)[key + '_current'] == null) return;
  const amt = D.amt;
  try {
    const { moved } = await gmSend(c, (p) => ({
      kind: 'pool', note: `G.M.: ${key.toUpperCase()} ${sign > 0 ? '+' : '−'}${amt}`,
      patch: { [key + '_current']: p[key + '_current'] + sign * amt },
    }));
    if (moved) gmMsg(`${c.name}: ${moved}; applied to that.`);
  } catch (err) { gmMsg(`${c.name}: ${err.message}`, true); }
}

const damageOf = (amt) => (p) => ({ kind: 'damage', note: `G.M.: took ${amt}`, patch: derive.damageCascade(p, amt) });

async function gmDamage(id) {
  const c = D.roster.find((x) => x.id === id);
  if (!c) return;
  const amt = D.amt, who = c.name + formLabel(c);
  try {
    const { sent, moved } = await gmSend(c, damageOf(amt));
    if (sent) gmMsg(`${who} took ${amt}.${moved ? ` ${moved}; applied to that.` : ''}`);
  } catch (err) { gmMsg(`${c.name}: ${err.message}`, true); }
}

// ---------- the whole party at once ----------
//
// The ticks beside each name already say who the next XP award reaches; the
// same ticks say who a fireball or a night's sleep reaches. Each character is
// still its OWN event on its OWN route, exactly as a press on its row would
// be, so every one lands in that character's log and is undone by that row's
// ↶. NPCs are never ticked and are never included, as with XP.
//
// One character's conflict or failure is named at the end and never stops the
// rest.
const bulkTail = (moved, failed) => (moved.length ? ` ${moved.join('; ')}; applied to that.` : '')
  + (failed.length ? ` Failed: ${failed.join('; ')}.` : '');

async function gmDamageTicked() {
  const party = xpTargets(), amt = D.amt;
  if (!party.length) return gmMsg('Nobody is ticked.', true);
  if (!(await confirmDialog(`Apply ${amt} damage to ${party.map((c) => c.name).join(', ')}?`))) return;
  const failed = [], changed = [];
  for (const c of party) {
    try {
      const { moved } = await gmSend(c, damageOf(amt));
      if (moved) changed.push(`${c.name}: ${moved}`);
    } catch (err) { failed.push(`${c.name} (${err.message})`); }
  }
  gmMsg(`${party.length - failed.length} of ${party.length} took ${amt}.` + bulkTail(changed, failed), failed.length > 0);
}

// The campaign's own rest rates (set further down this page), for the hours
// given, by the sheet's own sum (derive.restGain): never past the maximum, and
// for P.P.E. never past what is left of a base that Talents were bought from.
async function gmRestTicked() {
  const hours = Math.max(0, Number($('gm-rest-hours')?.value) || 0);
  if (!hours) return gmMsg('Say how many hours.', true);
  let rates = {};
  try { rates = D.campaign?.rest_rates ? JSON.parse(D.campaign.rest_rates) : {}; } catch { rates = {}; }
  if (!Object.values(rates).some((r) => Number(r) > 0)) {
    return gmMsg('This campaign has no rest rates yet - set them below.', true);
  }
  const party = xpTargets();
  if (!party.length) return gmMsg('Nobody is ticked.', true);
  const failed = [], changed = [];
  let rested = 0;
  const rest = (pd) => {
    const patch = {}, said = [];
    for (const [k, label] of POOLS) {
      const max = pd[k + '_max'];
      if (max == null) continue;
      const cap = k === 'ppe' ? max - (Number(pd.ppe_base_spent) || 0) : max;
      const cur = pd[k + '_current'] ?? 0;
      const gain = derive.restGain(cur, cap, Math.max(0, Number(rates[k]) || 0), hours);
      if (gain > 0) { patch[k + '_current'] = cur + gain; said.push(`${label} +${gain}`); }
    }
    return { kind: 'pool', note: `G.M.: rested ${hours}h: ${said.join(', ')}`, patch };
  };
  for (const c of party) {
    try {
      const { sent, moved } = await gmSend(c, rest);
      if (sent) rested += 1;
      if (moved) changed.push(`${c.name}: ${moved}`);
    } catch (err) { failed.push(`${c.name} (${err.message})`); }
  }
  gmMsg(`Rested ${hours}h: ${rested} of ${party.length} recovered something.` + bulkTail(changed, failed), failed.length > 0);
}

async function gmUndo(id) {
  const c = D.roster.find((x) => x.id === id);
  if (!c) return;
  try {
    const res = await postJson(`characters/${id}/events/undo`, {});
    derive.applyPlayChanges(c, c.second_form,
      { character: res.restored?.character, second_form: res.restored?.second_form }, null);
    repaintRow(c);
    gmMsg(`${c.name}: took back ${res.undone?.note || res.undone?.kind || 'the last change'}.`);
  } catch (err) {
    gmMsg(`${c.name}: ${err.message === 'Nothing to undo' ? 'nothing to undo' : err.message}`, true);
  }
}

// The PARTY: the G.M.'s statted NPCs share this roster for hit-point tracking,
// and do not earn the party's experience. Of the party, the ticked ones - the
// player who missed the session, or the one who earned a bonus alone.
const xpParty = () => D.roster.filter((c) => c.kind !== 'npc');
const xpTargets = () => xpParty().filter((c) => !D.xpSkip.has(c.id));

// Says who, so the button cannot read "party" while two of them are unticked.
function xpButtonLabel() {
  const all = xpParty().length, n = xpTargets().length;
  return n === all ? 'Award XP to party' : `Award XP to ${n} of ${all}`;
}

function gmXpPick(id, on) {
  if (on) D.xpSkip.delete(id); else D.xpSkip.add(id);
  const b = $('gm-xp-btn');
  if (b) b.textContent = xpButtonLabel();
}

// One amount to each ticked character, through each character's own XP route.
// The route raises XP and PROPOSES any level-up rather than applying it, so a
// crossed threshold is reported here and taken on that character's sheet, where
// the banner from UI-AUDIT F42 is waiting. Asked about first: it is a bulk
// write, and the question names who gets it when that is not everyone.
async function awardPartyXp() {
  const delta = parseInt($('gm-xp')?.value, 10);
  if (!Number.isFinite(delta) || !delta) { gmMsg('Enter an amount of XP to award.', true); return; }
  const party = xpTargets();
  if (!party.length) { gmMsg('Tick at least one character to award XP to.', true); return; }
  const everyone = party.length === xpParty().length;
  if (!(await confirmDialog(everyone
    ? `Award ${delta} XP to each of the ${party.length} characters in this campaign?`
    : `Award ${delta} XP to ${party.map((c) => c.name).join(', ')}?`))) return;
  const ready = [], failed = [];
  for (const c of party) {
    try {
      const res = await postJson(`characters/${c.id}/xp`, { delta });
      c.xp = res.xp;
      if (res.proposal) ready.push(c.name);
      repaintRow(c);
    } catch (err) { failed.push(`${c.name} (${err.message})`); }
  }
  const f = $('gm-xp'); if (f) f.value = '';
  gmMsg(`Awarded ${delta} XP to ${party.length - failed.length} of ${party.length}.`
    + (ready.length ? ` A level-up is waiting on the sheet of ${ready.join(', ')}.` : '')
    + (failed.length ? ` Failed: ${failed.join('; ')}.` : ''), failed.length > 0);
}

// Players take damage on their own sheets while the G.M. is looking elsewhere.
// The roster refreshes whenever this tab comes back into view, and repaints
// only its rows, so a half-typed G.M. note is never rebuilt out from under the
// keyboard.
async function refreshRoster() {
  if (!campaignId || !D.campaign || document.visibilityState === 'hidden') return;
  try {
    const res = await api('characters?campaign_id=' + campaignId);
    D.roster = partyFirst(res.characters);
    const body = $('roster-rows');
    if (body) body.innerHTML = D.roster.map(rosterRowHtml).join('');
  } catch { /* keep what is on screen */ }
}
document.addEventListener('visibilitychange', refreshRoster);
// And while it is in view: a G.M. watching the roster through a fight never
// leaves the tab, so coming back to it was a refresh that never fired.
// refreshRoster() repaints rows only and skips a hidden tab.
setInterval(refreshRoster, 20000);
window.addEventListener('focus', refreshRoster);

// The roster table, or the line that says there is none. Its own function so
// the Statted NPCs panel can repaint it when the first NPC arrives in a
// campaign that had no table to add a row to.
function rosterAreaHtml(rosterRows = D.roster.map(rosterRowHtml).join('')) {
  return `${D.isGm && rosterRows ? gmToolbarHtml() : ''}
    ${rosterRows
      ? `<div class="roster-scroll"><table><thead><tr><th>Character</th><th>Class</th><th>Level</th><th>Player</th><th>Pools (cur/max)</th></tr></thead>
          <tbody id="roster-rows">${rosterRows}</tbody></table></div>`
      : '<p class="muted small">No characters in this campaign yet.</p>'}`;
}

function render() {
  const camp = D.campaign;
  const charName = Object.fromEntries(D.roster.map((c) => [c.id, c.name]));

  const rosterRows = D.roster.map(rosterRowHtml).join('');

  // The roster and the GM notes share a row; the journal runs full width
  // under them. The grid class is only set when there is something to put in
  // the rail - the notes panel is GM-only, and a player should get the whole
  // width for the roster rather than a 380px column of nothing beside it.
  $('app').innerHTML = `
  <div class="${D.isGm ? 'dash-grid' : ''}">
  <div class="panel">
    <h2>${escHtml(camp.name)} ${D.isGm ? '<span class="tag gm">you are the GM</span>' : ''}</h2>
    <p class="muted">${escHtml(camp.system)} · GM: ${escHtml(camp.gm_email)}${camp.description ? ' — ' + escHtml(camp.description) : ''}</p>
    <h3>Party roster</h3>
    <div id="roster-area">${rosterAreaHtml(rosterRows)}</div>
  </div>

  ${D.isGm ? `
  <div class="panel">
    <h3 style="margin-top:0">GM notes <span class="muted small">(only you can see or edit these)</span></h3>
    <textarea id="gm-notes">${escHtml(camp.gm_notes || '')}</textarea>
    <div class="rowline"><button class="btn btn-primary" onclick="saveNotes()">💾 Save GM notes</button><span id="notes-msg" class="muted small"></span></div>
    <label class="small"><input type="checkbox" id="camp-open" ${camp.open ? 'checked' : ''} onchange="saveOpen(this.checked)">
      Open to new characters
      <span class="muted">— anyone on the site can join this campaign by creating one here; unticked, only you and current players can</span>
      <span id="open-msg" class="muted small"></span></label>
    ${restRatesHtml(camp)}
    <div class="rowline"><button class="btn btn-sm btn-danger" onclick="deleteCampaign()">Delete campaign</button><span id="delete-msg" class="muted small"></span></div>
  </div>` : ''}
  </div>

  ${C.table.html()}

  ${D.isGm ? C.setting.html({ presentHref: 'present.html' }) : ''}

  ${D.isGm ? npcSheetsHtml() : ''}

  ${C.notes.feedHtml({
    names: charName,
    footer: `<p class="small"><a href="/apps/campaign/?campaign_id=${campaignId}">🗒 Open campaign notes</a>
      <span class="muted">— search the log, ask a question of it, and track what the party holds</span></p>`,
  })}`;
}

// ─── statted NPCs ───
//
// The same panel the campaign page's People tab has - js/npc-sheets.js, one
// copy mounted twice. It repaints only itself, so rolling an NPC never rebuilds
// the G.M. notes being typed beside it; what it adds reaches the roster table
// above by repainting that table's rows, as refreshRoster does.
function npcSheetsHtml() {
  return npcSheets.mount({
    campaignId, system: D.campaign.system, containerId: 'npc-sheets', classNames: D.classNames,
    roster: D.roster, dossiers: D.dossiers,
    onRoster: (list) => {
      D.roster = partyFirst(list);
      // Just the rows when there is a table, so the toolbar's amount survives;
      // the whole area when this is the campaign's first character of any kind.
      const body = $('roster-rows');
      if (body) body.innerHTML = D.roster.map(rosterRowHtml).join('');
      else if ($('roster-area')) $('roster-area').innerHTML = rosterAreaHtml();
    },
    onDossiers: (list) => { D.dossiers = list; },
  });
}

function setMsg(id, text, isErr) {
  const el = $(id);
  if (!el) return;
  el.textContent = text;
  el.className = isErr ? 'err small' : 'muted small';
}

// The join gate. Joining a campaign IS creating a character in it, so whether
// creation is open to the site is the GM's call — enforced by POST /characters,
// toggled here.
async function saveOpen(open) {
  try {
    await api('campaigns/' + campaignId, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ open }),
    });
    D.campaign.open = open ? 1 : 0;
    $('open-msg').textContent = open ? 'Open.' : 'Closed.';
    $('open-msg').className = 'muted small';
  } catch (err) {
    $('open-msg').textContent = 'Save failed: ' + err.message;
    $('open-msg').className = 'err small';
  }
}

// The table's rest rates, set once here for everyone in the campaign
// (UI-AUDIT F52). They lived in one device's localStorage, so a player on a new
// phone started blank. Blank or 0 means the table has no rate for that pool;
// the app still ships no default.
const REST_POOLS = [['hp', 'H.P.'], ['sdc', 'S.D.C.'], ['mdc', 'M.D.C.'], ['ppe', 'P.P.E.'], ['isp', 'I.S.P.']];
function restRatesHtml(camp) {
  let rates = {};
  try { rates = camp.rest_rates ? JSON.parse(camp.rest_rates) : {}; } catch { rates = {}; }
  return `<div class="gm-rest">
      <h4 style="margin:12px 0 4px">Rest rates <span class="muted small">— per hour, for every sheet in this campaign</span></h4>
      <div class="gm-rest-rows">${REST_POOLS.map(([k, label]) => `<label class="small">${label}
        <input type="number" min="0" step="any" id="rest-${k}" value="${rates[k] ?? ''}" placeholder="0" style="width:70px"></label>`).join('')}</div>
      <div class="rowline"><button class="btn btn-sm" onclick="saveRestRates()">Save rest rates</button>
        <span id="rest-msg" class="muted small"></span></div>
    </div>`;
}

async function saveRestRates() {
  const rest_rates = {};
  for (const [k] of REST_POOLS) {
    const v = $('rest-' + k)?.value;
    if (v !== '' && v != null) rest_rates[k] = Number(v);
  }
  try {
    await api('campaigns/' + campaignId, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rest_rates }),
    });
    D.campaign.rest_rates = Object.values(rest_rates).some((n) => n > 0) ? JSON.stringify(rest_rates) : null;
    $('rest-msg').textContent = 'Saved.';
    $('rest-msg').className = 'muted small';
  } catch (err) {
    $('rest-msg').textContent = 'Save failed: ' + err.message;
    $('rest-msg').className = 'err small';
  }
}

async function saveNotes() {
  try {
    await api('campaigns/' + campaignId, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gm_notes: $('gm-notes').value }),
    });
    $('notes-msg').textContent = 'Saved.';
    $('notes-msg').className = 'muted small';
  } catch (err) {
    $('notes-msg').textContent = 'Save failed: ' + err.message;
    $('notes-msg').className = 'err small';
  }
}

// The whole campaign, and everything in it: pages, pictures, dossiers, the
// stash, the journal, cities, and the GM's own NPCs. Typing the name rather
// than an OK, because one misclick here is the entire game. The server refuses
// while another player still has a character in it, and names them.
// Since migration 092 the delete only marks the campaign, so the prompt says
// it is hidden and comes back by SQL alone (Nate, 2026-10-12: no restore
// button; 2026-10-19: this wording).
async function deleteCampaign() {
  const name = D.campaign.name;
  const typed = prompt(`Delete "${name}"? This hides it and everything in it - its pages, pictures, `
    + `NPCs, stash, journal and cities - from everyone. Only Nate can restore it.\n\n`
    + `Type the campaign's name to confirm.`);
  if (typed == null) return;
  if (typed.trim() !== name) { setMsg('delete-msg', 'The name did not match, so nothing was deleted.', true); return; }
  try {
    await api('campaigns/' + campaignId, { method: 'DELETE' });
    location.href = '/apps/gm-tools/';
  } catch (err) {
    const who = (err.detail?.characters || []).map((c) => `${c.name} (${c.player_email})`).join(', ');
    setMsg('delete-msg', err.message + (who ? `: ${who}. Each player can delete their own first.` : ''), true);
  }
}

if (!campaignId) {
  // Opened with no campaign: list the caller's own instead of ending on an
  // error (UI-AUDIT F39). A player had no other road to this page.
  campaignList.load()
    .then((list) => {
      // One campaign is not a choice: go to it. replace(), so Back does not
      // land on a list that immediately forwards again.
      if (list.length === 1) { location.replace(`?campaign_id=${list[0].id}`); return; }
      $('app').innerHTML = `<div class="panel"><h2>Your campaigns</h2>${campaignList.html(list)}</div>`;
    })
    .catch((err) => {
      $('app').innerHTML = `<div class="panel"><p class="err">Failed to load: ${escHtml(err.message)}</p></div>`;
    });
} else {
  load();
}
