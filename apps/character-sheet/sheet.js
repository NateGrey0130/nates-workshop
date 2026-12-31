// Character sheet — stats, skills, powers, inventory, journal, level-up.
// Owner/GM see edit controls; the server enforces the same rules regardless.
// escHtml() comes from /shared/js/ui.js.
'use strict';

const ATTRS = ['IQ', 'ME', 'MA', 'PS', 'PP', 'PE', 'PB', 'Spd'];
const POOLS = [['hp', 'H.P.'], ['sdc', 'S.D.C.'], ['mdc', 'M.D.C.'], ['ppe', 'P.P.E.'], ['isp', 'I.S.P.']];
const POOL_LABELS = { hp_max: 'H.P. max', sdc_max: 'S.D.C. max', mdc_max: 'M.D.C. max', ppe_max: 'P.P.E. max', isp_max: 'I.S.P. max', chi_max: 'Chi max' };
// The five above plus Chi (N&S p16): every pool the sheet draws a card for,
// steps and autosaves. Chi is kept out of POOLS itself because POOLS is the
// five dice.js POOL_KEYS states (smoke: One list of pool keys), and because the
// Rest panel reads POOLS: N&S p16 recovers Chi by sleep - all of it on eight
// hours, half on broken sleep - and the ruling of 2026-12-20 made that a note
// on the Chi card rather than a timer (not taken: an automatic rest action).
const SHEET_POOLS = [...POOLS, ['chi', 'Chi']];

// What the Chi card says beneath its bar: the polarity, when one is recorded
// (migration 099: NULL is "not yet known", so nothing is claimed for it), and
// how Chi comes back. Built from a two-value enum and fixed text, so nothing
// here needs escaping.
function chiCardExtra(d) {
  const pol = d?.chi_polarity === 'negative' ? '− Negative' : d?.chi_polarity === 'positive' ? '+ Positive' : '';
  return {
    note: `${pol ? `<span class="chi-pol">${pol}</span><br>` : ''}8h sleep: full · broken: half`,
    title: 'Chi recovers with sleep: all of it after eight hours, half after broken sleep (N&amp;S p16)',
  };
}
// Every save derive.js produces, in the order the sheet prints them. ONE list,
// because there were two: the sheet's carried all thirteen and play mode's
// carried the first eight, so a Juicer's +6 vs mind control, an adult
// Chiang-Ku's +3 vs illusionary magic and a Ley Line Walker's +3 vs curses were
// all on the sheet and none of them was rollable at the table. The second list
// was not a shorter view chosen on purpose - it was the first list before three
// keys were added to derive.js and only one copy was updated.
const SAVE_FIELDS = [
  ['spell_magic', 'vs Spell Magic'], ['ritual_magic', 'vs Ritual Magic'],
  ['psionics', 'vs Psionics'], ['toxins_poisons', 'vs Toxins/Poisons'],
  ['harmful_drugs', 'vs Harmful Drugs'], ['insanity', 'vs Insanity'],
  ['possession', 'vs Possession'], ['horror_factor', 'vs Horror Factor'],
  ['coma_death_pct', 'vs Coma/Death'], ['pain', 'vs Pain'],
  ['illusionary_magic', 'vs Illusionary Magic'], ['mind_control', 'vs Mind Control'],
  ['curses', 'vs Curses'], ['faerie_magic', 'vs Faerie Magic'],
  ['disease', 'vs Disease'], ['fatigue', 'vs Fatigue'],
  ['wards', 'vs Wards'],
];
// The combat rows play mode offers a die on: the four the old play view drew as
// .play-roll buttons, and no more. Attacks per melee, damage bonuses and Run
// are numbers you READ mid-fight rather than d20 rolls, and a die beside them
// would invite a roll that means nothing. A Set rather than a second list of
// labels, so it is keyed off COMBAT_FIELDS' own keys and cannot drift from
// them.
const ROLLABLE_COMBAT = new Set(['initiative', 'strike', 'parry', 'dodge']);

// The saves a book states that the fixed fields above do not name
// (BOOK-INGEST-AUDIT.md F7) — the Spacer's "+2 to any saves against explosive
// decompression or other space dangers" being the case that filed it.
//
// Read straight off the class, not out of the derived saves map. These carry no
// attribute chart and nothing to override, so there is no derived value for a
// stored one to win over; they are what the book printed and that is all.
// Defensive about shape because a class row is data, not a contract.
function otherSaves(cls) {
  const list = cls?.bonuses?.saves?.other;
  if (!Array.isArray(list)) return [];
  return list.filter((e) => e && typeof e === 'object'
    && typeof e.label === 'string' && e.label.trim()
    && Number.isFinite(Number(e.bonus)) && Number(e.bonus) !== 0);
}

const id = new URLSearchParams(location.search).get('id');

const C = { data: null, items: [], journal: [], catalog: [], cls: null, canWrite: false, isGm: false, conflicts: {},
  // Clashes the player has ALREADY answered, by queue seq. They leave
  // `conflicts` the moment they are answered so the pool card stops offering
  // the choice, and wait here until the rest of the same press is answered too.
            resolved: {},
  // What the character's Hand to Hand training grants in words, by level.
            skillLevelNotes: [], weaponBonuses: [],
            proposal: null, nextThreshold: null,
            // Picker filter text, and the skill picks chosen so far. Both are
            // state rather than DOM so a re-render cannot discard them.
            invFilter: '', pickFilter: '', skillFilter: '', pickValues: {}, pickLangs: {},
            // Held power descriptions, and which of them are open. State for
            // the same reason as the filters above: the use button re-renders.
            powerDescriptions: {}, openPowerDescs: new Set(), openItemDescs: new Set(),
            vehicles: [], openVessels: new Set(), vesselCatalog: null,
            // Play mode: the same data through an action-first, phone-shaped
            // lens. playAmt is the selected quick-action amount; rollLog is
            // structured from day one, and phase 3 persists it unchanged.
            playMode: new URLSearchParams(location.search).get('play') === '1',
            playAmt: 1, lastRoll: null, rollLog: [],
            // Rolls that never reached the log. Not a queue - see persistRoll.
            rollsNotLogged: 0,
            // Why the last change that got no answer got none - see whyUnsent.
            unsent: null,
            // A proposed change of stage, awaiting confirmation.
            variantProposal: null,
            // What a table handed this character outside its class schedule.
            // The granted SKILLS are already in `data.skills` as type 'gm';
            // these rows are what say who gave them and why.
            grants: [] };
const $ = (i) => document.getElementById(i);

// Presentation lives in js/sheet-layout.js - the pool widget, the box and
// field helpers, and the table that decides a box's column. Destructured
// here so this file's call sites read exactly as they did before the split.
const { poolCard, poolMax, BOX_COL, box, field,
  trackableRows, stackColumns } = sheetLayout;

// The one binding that is not a straight re-export. sheetLayout.paintPool is
// pure - it paints whatever data it is handed and knows nothing about C -
// so the app's copy of the character is supplied here, once, rather than by
// each of the seven mutation paths that call it.
//
// It paints the pools OF THE FORM SHOWING (BOOK-INGEST-AUDIT F74). A character
// whose class states a `second_form` - a Nightbane's Morphus - tracks that
// form's S.D.C. and hit points separately (Nate, survey D5), and they arrive
// folded as `C.secondForm`. poolData() hands every painter the character with
// those two pools swapped in while the second form is showing, and hands back
// C.data itself otherwise, so a one-body character is painted exactly as before.
//
// And every play press READS these pools and writes where they came from
// (Nightbane follow-up 5, 2026-09-17): Damage, the steppers and rest act on the
// form that is active, through derive.activePools / playChanges - the same two
// functions the G.M. dashboard routes through.
const FORM_POOLS = ['hp', 'sdc'];
const formOn = () => !!(C.secondForm && C.secondForm.active === 'second');
function poolData() {
  if (!formOn()) return C.data;
  return derive.activePools(C.data, C.secondForm);
}
const paintPool = (key) => sheetLayout.paintPool(key, poolData(), C.conflicts);

// Which form the sheet shows. Saved for a writer, local for a reader - a player
// looking at someone else's Morphus can flip it without writing anything.
//
// WHAT IS TYPED IS SAVED FIRST. The second form draws combat and saves read-only
// (overrides are the first form's), so their inputs leave the page on the
// toggle, and pendingValues() skips a section whose inputs are gone - a typed
// strike would otherwise be marked saved and never sent.
//
// AND IF IT CANNOT BE SAVED, THE FORM STAYS. The save's answer used to be
// ignored. A failed or held save leaves its fields unsent, and the page under
// them is then the other form's: the retry read the Morphus hit points out of
// #stat-hp and stored them as the first form's, skipped the combat section it
// could no longer find, and said "All changes saved".
async function setForm(which) {
  const f = C.secondForm;
  if (!f || f.active === which || !['first', 'second'].includes(which)) return;
  if (C.canWrite && !(await saveNow())) {
    flash('Not switched: what you typed has not been saved yet. Try again once it has.', true);
    return;
  }
  f.active = which;
  render();
  if (!C.canWrite) return;
  try {
    const res = await api('characters/' + id, jsonReq('PATCH', { second_form: { active: which } }));
    if (res?.updated_at) C.data.updated_at = res.updated_at;
  } catch (err) {
    flash('The form shown was not saved: ' + err.message, true);
  }
}

// A value TYPED into the second form's pool card, saved through the PATCH -
// field by field, so it cannot clobber a stored result - and clamped to 0..max
// here exactly as the server clamps it, which is also exactly what a value typed
// into the first form's card gets. The play presses (Damage, steppers, rest) do
// not come here: they go through the events route like the first form's, which
// does not clamp, and so undo and queue.
async function saveFormPools(values) {
  const f = C.secondForm;
  if (!f) return;
  const prev = {};
  for (const [k, v] of Object.entries(values)) {
    prev[k] = f[k];
    const max = f[k.replace(/_current$/, '_max')];
    f[k] = v == null ? max : Math.max(0, typeof max === 'number' ? Math.min(v, max) : v);
    paintPool(k.replace(/_current$/, ''));
  }
  try {
    const res = await api('characters/' + id, jsonReq('PATCH', { second_form: values }));
    if (res?.updated_at) C.data.updated_at = res.updated_at;
  } catch (err) {
    for (const k of Object.keys(prev)) {
      f[k] = prev[k];
      paintPool(k.replace(/_current$/, ''));
    }
    flash('Failed: ' + err.message, true);
  }
}

// A typed value in a second-form pool card. Autosave does not own these inputs
// while the second form shows (autosaveKey below), so this is their save.
document.addEventListener('change', (ev) => {
  if (!formOn() || !C.canWrite) return;
  const m = /^stat-(hp|sdc)$/.exec(ev.target?.id || '');
  if (!m) return;
  const raw = ev.target.value;
  saveFormPools({ [m[1] + '_current']: raw === '' ? null : Math.trunc(Number(raw)) });
});

// api() and errorDetails() come from js/api.js, loaded first as a classic script.
const jsonReq = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

// Rows taken off the screen with Undo still on offer (removeItem, removeVessel).
// The server holds them until the toast runs out, because the DELETE has not
// been sent - so every re-read of the character goes through stillHere(), or
// the row is drawn again under a toast saying it was removed, and Undo then
// draws it twice. Adding another row inside the window did it, and so did
// removing a second one: that commits the first, and the commit re-reads.
const removing = { items: new Set(), vehicles: new Set() };
function stillHere(kind, rows) {
  return (rows || []).filter((x) => !removing[kind].has(x.id));
}

async function load() {
  // Whatever is typed is saved before the reload replaces C.data, or carried
  // across it when it cannot be (settleEdits, below). load() used to be the
  // thing that silently discarded it - UI-AUDIT F38.
  const held = await settleEdits();
  try {
    const res = await api('characters/' + id);
    C.data = res.character; C.items = stillHere('items', res.items); C.canWrite = res.can_write; C.isGm = res.is_gm;
    C.vehicles = stillHere('vehicles', res.vehicles);
    // Skill picks a level-up granted and nobody has spent yet.
    C.pendingPicks = res.pending_picks || [];
    C.skillLevelNotes = res.skill_level_notes || [];
    C.weaponBonuses = res.weapon_bonuses || [];
    C.pendingPicksTotal = res.pending_picks_total || 0;
    C.grants = res.grants || [];
    // The class comes with the character now, already resolved to this
    // character's variant and still returned when it has been retired. It used
    // to mean fetching every class and finding this one, which could not apply
    // a variant: applyVariant lives in parser.js, a module, and this file is a
    // classic script.
    C.cls = res.class || null;
    // The second body, folded server-side (js/second-form.js is a module this
    // classic script cannot import). Null for every class that states none.
    C.secondForm = res.second_form || null;
    campaignLink();
    // Known on load now, not only after an XP log (UI-AUDIT F42).
    C.nextThreshold = res.next_threshold ?? null;
    C.levelUpReady = !!res.level_up_ready;

    const [journal, catalog, catalogs, me, , bioERules, martialRules] = await Promise.all([
      api(`journal?campaign_id=${C.data.campaign_id}&character_id=${id}&include_campaign=1`),
      api('items?system=' + encodeURIComponent(C.data.campaign_system)),
      // The skill picker needs the catalog to offer choices and to show what a
      // skill starts at. Parallel, so it costs nothing on a sheet with no picks.
      // `?system=` asks the endpoint to substitute THIS GAME's own skill
      // percentages into the rows (BOOK-INGEST-AUDIT.md F83). It happens
      // server-side because this file is a classic script and cannot import
      // the helper - and doing it by hand here would be a second copy of a
      // rule, which is the pair that drifts. The wizard asks WITHOUT a system,
      // because it boots before one is chosen, and derives client-side.
      //
      // Getting this wrong is visible: these dropdowns would offer the
      // catalog's percentage while `resolvePicks` stored the book's.
      api('catalogs?system=' + encodeURIComponent(C.data.campaign_system || ''))
        .catch(() => ({ skills: [] })),
      // Who is looking, for the G.M.'s "Transfer to player…": can_write is
      // true for the owner and for the G.M. alike, so it cannot say which.
      // Asked once, and only of a G.M., who is the only one it could show for.
      C.isGm && C.me === undefined ? api('me').catch(() => ({})) : null,
      // The category matcher the pickers use (sheet.html's bridge). Awaited
      // HERE, beside the catalogs, so no picker can draw before it is set.
      globalThis.skillCatsReady,
      // A Splicer's constructs are drawn through js/bio-e.js deriveConstruct
      // (plan sys-03-splicers-code, row 16). A module, so imported here, and
      // only for a character holding one; without it the box says so.
      (Array.isArray(C.data.bio_e) && C.data.bio_e.length
        ? Promise.all([import('/apps/character-creator/js/bio-e.js'),
          import('/apps/character-creator/js/bio-e-builder.js')])
          .then(([rules, builder]) => ({ ...rules, constructLabel: builder.constructLabel }))
          .catch(() => null)
        : null),
      // A banked Martial Art Power is offered by the gates the server judges it
      // by, js/martial-forms.js powerRefusal (plan sys-04 row 13): one rule,
      // imported, rather than a copy in this file. Only when one is banked.
      ((res.pending_powers || []).some((g) => g.kind === 'martial_art_power')
        ? import('/apps/character-creator/js/martial-forms.js').catch(() => null)
        : null),
    ]);
    C.bioERules = bioERules;
    C.martialRules = martialRules;
    if (me) C.me = me.email ?? null;
    C.journal = journal.entries; C.catalog = catalog.items;
    // THIS CHARACTER'S GAME MAY PRINT DIFFERENT PERCENTAGES
    // (BOOK-INGEST-AUDIT.md F83). Substituted here, on the rows, so the two
    // dropdowns below show what the server will actually write when a pick is
    // spent - `resolvePicks` applies the same overrides from the same helper.
    // Showing the catalog's number here while the server stores the book's is
    // exactly the split F18 was: one resolver, and a second path that never
    // called it.
    C.skillCatalog = catalogs.skills || [];
    // Already in the response — the sheet kept only the skills until a level-up
    // had to offer the spells and powers a level grants.
    C.spellCatalog = catalogs.spells || [];
    C.pendingPowers = res.pending_powers || [];
    C.pendingPowersTotal = res.pending_powers_total || 0;
    // What each held power does, for the Powers tab. Only this character's, and
    // only the ones the catalog has text for — see the power rows below, and
    // docs/plans/20-power-descriptions.md for why it does not come from
    // /catalogs with everything else.
    C.powerDescriptions = res.power_descriptions || {};
    C.psiCatalog = catalogs.psionics || [];
    // `|| []` for a browser holding a warm 304 from before Talents existed.
    C.talentCatalog = catalogs.talents || [];
    C.martialPowerCatalog = catalogs.martialArtPowers || [];
    // An inventory row stores enchantment SLUGS; without the definitions a
    // slug renders as a slug.
    C.enchantCatalog = catalogs.enchantments || [];
    // What a construct's held Bio-E slugs are, and what each one adds.
    C.bioECatalog = catalogs.bioEItems || [];
    // Kept so the sheet can say when it is showing fewer entries than exist,
    // rather than quietly ending the log at the page boundary.
    C.journalTotal = journal.total ?? journal.entries.length;
    if (held) carryHeldEdits(held);
    render();
    checkTable();
  } catch (err) {
    $('app').innerHTML = `<div class="panel"><p class="err">Failed to load: ${escHtml(err.message)}</p>
      <p><a href="/apps/character-sheet/">Your characters</a></p></div>`;
    // The header must not keep naming a character that did not load. The id in
    // the URL is enough for the chip to say "Character 7" and to carry that id
    // into the next app, so a deleted character - or a link to someone else's -
    // followed you around the suite as a name for a thing that is not there.
    window.appnav?.clear('character');
  }
}

// Tell the shared header who and where this is (shared/js/appnav.js). The
// sheet used to add one 'campaign' anchor of its own here, because its header
// was static and linked only codex, creator and workshop - so a player reached
// the stash, the ledger and Ask by typing a URL. The switcher owns every
// destination now; what the sheet still owns is the NAMES, which exist only
// once the character has loaded.
function campaignLink() {
  if (!C.data) return;
  window.appnav?.setContext({
    characterId: C.data.id,
    characterName: C.data.name,
    campaignId: C.data.campaign_id,
    campaignName: C.data.campaign_name,
  });
}

// The sheet's one place to say something. It used to share the job with 38
// native alert boxes, each of which froze the page mid-session until it was
// dismissed; a smoke check now keeps them out of this file. A message runs
// over more than one line where it lists the server's reasons, so #msg keeps
// its line breaks. Call it AFTER any render() or load(): both redraw #msg.
function flash(text, isError) {
  const el = $('msg');
  if (el) { el.textContent = text; el.className = isError ? 'err small' : 'muted small'; }
}

// An error about one field sits under that field instead of in #msg, and an
// empty text takes it away. The field is described by it while it stands, and
// gets the focus back so the fix is one keystroke away.
function fieldErr(fieldId, text) {
  const input = $(fieldId);
  if (!input) { if (text) flash(text, true); return; }
  const errId = fieldId + '-err';
  let el = $(errId);
  if (!text) {
    el?.remove();
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
    return;
  }
  if (!el) {
    // On its own line under the row the field sits in, so a long message does
    // not push the row's other controls aside.
    el = document.createElement('div');
    el.id = errId;
    el.className = 'err small field-err';
    el.setAttribute('role', 'alert');
    (input.closest('.rowline') || input).insertAdjacentElement('afterend', el);
  }
  el.textContent = text;
  input.setAttribute('aria-invalid', 'true');
  input.setAttribute('aria-describedby', errId);
  input.focus();
}

// ─── small builders for the sheet's boxed idiom ───

// side_effects / restrictions come off the class as free text or a list.
// The powers this character actually chose, as opposed to the list its class
// offers. A repeated pick shows what the second one bought — the books give a
// second take a different meaning rather than a doubled one.
function abilitiesTaken(cls) {
  return `${totemBlockHtml(cls)}<div id="powers-block">${powersHtml(cls)}</div>${ppePurchasesHtml(C.data, cls)}`;
}

// The psionic save's row. `target` is what a roll is judged against. A class
// whose number depends on whether the psychic is open or closed (BTS p.45,
// `psionics.save_target`) derives as text, "10 closed / 15 open": the sheet does
// not know which state holds, so both numbers go in the row's label and the
// roll's name and the roll is not judged. A typed override is one number again.
// The tier is named only when the number came from it.
function psionicSaveRow(target, stored, cls) {
  const p = cls.psionics;
  if (typeof target === 'string' && !stored?.psionics_target) {
    return { label: `vs Psionics (${target})`, shown: `${p.save_target.closed}/${p.save_target.open}`,
      target: null, rollName: `vs Psionics (${target})` };
  }
  const tier = p?.type && p.save_target == null ? ` (${p.type})` : '';
  return { label: `vs Psionics — roll${tier}`, shown: target, target: target || null, rollName: 'vs Psionics' };
}

// What the character bought with P.P.E. at creation (BTS pp.50-74, the class's
// `ppe_purchases`). A power and an ability carry the price paid (`ppe_paid`) and
// a skill the percentage bought (`ppe_bonus`). I.S.P. and saves were added to
// their own numbers and are stored nowhere else, so they are covered by the
// total rather than listed. '' for every character that bought nothing.
function ppePurchasesHtml(c, cls) {
  const paid = [...(Array.isArray(c?.powers) ? c.powers : []), ...(Array.isArray(c?.abilities) ? c.abilities : [])]
    .filter((p) => p && Number.isFinite(p.ppe_paid));
  const steps = (Array.isArray(c?.skills) ? c.skills : []).filter((s) => s && Number.isFinite(s.ppe_bonus) && s.ppe_bonus);
  const spent = Number(c?.ppe_base_spent) || 0;
  if (!paid.length && !steps.length && !(cls?.ppe_purchases && spent)) return '';
  const rest = spent - paid.reduce((n, p) => n + p.ppe_paid, 0);
  return `<h2 class="sub-h">Bought with P.P.E.</h2>
    <p class="small"><b>${spent}</b> P.P.E. spent from the permanent base.</p>
    <ul style="margin-left:18px">
      ${paid.map((p) => `<li>${escHtml(p.name)} <span class="muted small">— ${escHtml(p.ppe_paid)} P.P.E.</span></li>`).join('')}
      ${steps.map((s) => `<li>${escHtml(s.name)} <span class="muted small">— +${escHtml(s.ppe_bonus)}%</span></li>`).join('')}
      ${rest > 0 ? `<li class="muted small">${rest} P.P.E. went on skill percentages, I.S.P. or saving throws, or was burned since;
        those numbers already include it.</li>` : ''}
    </ul>`;
}

// The chosen totem animal (BOOK-INGEST-AUDIT.md F56): what its bonuses could not
// say as numbers, and - for the Totem Warrior alone - its giant-form powers,
// which compose.js leaves null on every other class.
function totemBlockHtml(cls) {
  const t = cls?.totem_chosen;
  if (!t || (!t.powers && !t.bonus_note)) return '';
  return `<h2 class="sub-h">Totem: ${escHtml(t.name)}</h2>
    ${t.bonus_note ? `<p class="small">${escHtml(t.bonus_note)}</p>` : ''}
    ${t.powers ? `<p class="small"><b>Totem Warrior powers</b>, giant animal form only:
      ${escHtml(t.powers)}</p>` : ''}`;
}

// What the class simply HAS, as opposed to what was chosen — the Ley Line
// Walker's sixteen ley line powers, a Demigod's regeneration. Composed classes
// concatenate both halves', so a paired character lists race and occupation
// powers alike. Entries are { name, description }; a bare string is tolerated
// because the parser normalizes the list, not its members.
function naturalAbilities(cls) {
  const list = cls?.natural_abilities || [];
  if (!list.length) return '';
  const rows = list.map((a) => {
    const name = typeof a === 'string' ? a : a?.name;
    const desc = a && typeof a === 'object' && a.description ? a.description : '';
    return `<li><b>${escHtml(name || '')}</b>
      ${desc ? `<div class="muted small">${escHtml(desc)}</div>` : ''}</li>`;
  }).join('');
  return `<h2 class="sub-h">Natural abilities</h2><ul style="margin-left:18px">${rows}</ul>`;
}

// An ability's level table (BOOK-INGEST-AUDIT F117): the lines the character
// has reached, and the next one, muted. DISPLAY ONLY - a martial art power's
// techniques and additions in the book's words, applied by hand. The same
// split as abilityProgressionAt in js/parser.js, which this classic script
// cannot import.
function abilityProgressionHtml(a) {
  const lvl = Number(C.data?.level) || 1;
  const all = (Array.isArray(a?.progression) ? a.progression : [])
    .filter((l) => l && Number.isInteger(l.level) && typeof l.text === 'string')
    .sort((x, y) => x.level - y.level);
  if (!all.length) return '';
  const reached = all.filter((l) => l.level <= lvl)
    .map((l) => `<div class="small"><b>Level ${l.level}:</b> ${escHtml(l.text)}</div>`).join('');
  const next = all.find((l) => l.level > lvl);
  return reached + (next
    ? `<div class="muted small noprint"><b>Next, at level ${next.level}:</b> ${escHtml(next.text)}</div>` : '');
}

// What the class simply HAS and that grows with level: a definition in
// special_abilities that no choice group offers, carrying a level table. The
// Serpent Hunter's slaying ability is the first. Only these are drawn - a
// class's other fixed abilities stay on its class page (Nate, 2026-10-13; a
// Necromancer has 34). A name the character also holds, as a G.M.-assigned
// power, is listed under "Chosen powers" with the same table and not here.
// Static: outside #powers-block, which refreshPowers rebuilds. Returns '' when
// nothing qualifies, so every other sheet's markup is unchanged.
function fixedAbilitiesHtml(cls) {
  const fold = (s) => String(s ?? '').trim().toLowerCase();
  const list = cls?.special_abilities || [];
  const offered = new Set(list.filter((e) => e && Array.isArray(e.from))
    .flatMap((e) => e.from).map((n) => fold(typeof n === 'string' ? n : n?.name)));
  const held = new Set((cls?.abilities_taken || []).map((a) => fold(a?.name)));
  const rows = list
    .filter((d) => d && typeof d.name === 'string' && !d.choose && !d.from
      && !offered.has(fold(d.name)) && !held.has(fold(d.name)))
    .map((d) => {
      const table = abilityProgressionHtml(d);
      return table ? `<li><b>${escHtml(d.name)}</b>
      ${d.description ? `<div class="muted small">${escHtml(d.description)}</div>` : ''}
      ${table}</li>` : '';
    }).join('');
  return rows ? `<h2 class="sub-h">Special abilities</h2><ul style="margin-left:18px">${rows}</ul>` : '';
}

// Rebuilt in place after a G.M. edit — the same targeted-refresh discipline
// the inventory uses, because a full load() here would discard anything typed
// into the section inputs and not yet saved.
function powersHtml(cls) {
  const taken = cls?.abilities_taken || [];
  const w = C.canWrite;
  if (!taken.length && !w) return '';
  // Collapsed by name, so a power taken twice is one line saying so.
  // One bought with P.P.E. may be a name on the class's price list and nothing
  // more, so a missing definition is not an error there.
  const bought = new Set((C.data?.abilities || []).filter((a) => a?.purchased).map((a) => a.name));
  const seen = new Map();
  for (const a of taken) if (!seen.has(a.name) || a.times > seen.get(a.name).times) seen.set(a.name, a);
  const rows = [...seen.values()].map((a) => `<li>
    <b>${escHtml(a.name)}</b>${a.times > 1 ? ` <span class="tag">taken ${a.times}&times;</span>` : ''}
    ${a.gm ? ' <span class="tag gm">G.M.</span>' : ''}
    ${a.granted === false && !bought.has(a.name) ? ' <span class="err small">no definition found</span>' : ''}
    ${w && a.gm ? `<button class="btn btn-sm btn-ghost noprint" onclick="removeGmPower('${escJs(a.name)}')">Remove</button>` : ''}
    ${a.description ? `<div class="muted small">${escHtml(a.description)}</div>` : ''}
    ${a.on_repeat ? `<div class="small"><b>Twice:</b> ${escHtml(a.on_repeat)}</div>` : ''}
    ${abilityProgressionHtml(a)}
  </li>`).join('');
  // The add control offers the class's own list first — the Demigod's extra is
  // "similar to that of the godly father or mother", usually one of these — and
  // free text for a power the list does not carry. Recorded, not re-rolled:
  // pools and dice bonuses were rolled at creation, so a granted power shows its
  // text and any flat bonuses, and the G.M. adjusts numbers by hand.
  const options = [...new Set((cls?.special_abilities || [])
    .filter((e) => e && e.choose && Array.isArray(e.from)).flatMap((e) => e.from))];
  const add = w ? `<div class="rowline noprint">
      <select id="gm-power-pick" class="mini-in wide">
        <option value="">&mdash; G.M.: assign a power &mdash;</option>
        ${options.map((n) => `<option value="${escHtml(n)}">${escHtml(n)}</option>`).join('')}
        <option value="*">(type one in)</option>
      </select>
      <input id="gm-power-name" class="mini-in wide" style="display:none" placeholder="Power name">
      <button class="btn btn-sm noprint" onclick="addGmPower()">Add</button>
    </div>` : '';
  // A writable sheet keeps the heading over the G.M. control when nothing is
  // chosen, but that control is noprint, so on paper the heading and the empty
  // list stay off too (Nate, 2026-10-13: hidden on paper only).
  const offPaper = taken.length ? '' : ' noprint';
  const heading = taken.length || w ? `<h2 class="sub-h${offPaper}">Chosen powers</h2>` : '';
  return `${heading}<ul${offPaper ? ' class="noprint"' : ''} style="margin-left:18px">${rows}</ul>${add}`;
}

// The gm-flagged subset, as the PATCH endpoint wants it.
function gmPowerNames() {
  return (C.data.abilities || [])
    .filter((e) => e && typeof e === 'object' && e.gm === true)
    .map((e) => e.name);
}

async function refreshPowers() {
  const res = await api('characters/' + id);
  C.data.abilities = res.character.abilities;
  C.cls = res.class;
  const block = $('powers-block');
  if (block) block.innerHTML = powersHtml(C.cls);
}

function syncGmPowerName() {
  const custom = $('gm-power-name');
  if (custom) custom.style.display = $('gm-power-pick')?.value === '*' ? '' : 'none';
}
document.addEventListener('change', (ev) => {
  if (ev.target?.id === 'gm-power-pick') syncGmPowerName();
});

async function addGmPower() {
  const pick = $('gm-power-pick');
  const name = pick?.value === '*' ? $('gm-power-name')?.value.trim() : pick?.value;
  if (!name) return;
  try {
    await api('characters/' + id, jsonReq('PATCH', { gm_abilities: [...gmPowerNames(), name] }));
    await refreshPowers();
  } catch (err) { flash(err.message, true); }
}

async function removeGmPower(name) {
  if (!(await confirmDialog(`Remove the G.M.-assigned power "${name}"?`,
    { okLabel: 'Remove it', cancelLabel: 'Keep it', danger: true }))) return;
  try {
    await api('characters/' + id, jsonReq('PATCH', { gm_abilities: gmPowerNames().filter((n) => n !== name) }));
    await refreshPowers();
  } catch (err) { flash(err.message, true); }
}

// ─── Granted skills ──────────────────────────────────────────────────────
// Things a table handed out that no class schedule granted. The G.M. says so
// out loud mid-session and the player types it in here, so nothing about this
// is G.M.-only — what carries the weight instead is that every row shows the
// reason it was given and who entered it.
//
// Its own full-width box rather than a fourth column beside Class, Related and
// Secondary, because each row carries something those do not: the reason. The
// three-column grid has no room for a sentence.
//
// Rebuilt in place after an edit, like the powers block above and for the same
// reason — a full render() would discard anything typed into the section
// inputs and not yet saved.
function grantedSkillsHtml() {
  const skills = Array.isArray(C.data?.skills) ? C.data.skills : [];
  const granted = skills.filter((s) => s.type === 'gm');
  const w = C.canWrite;
  if (!granted.length && !w) return '';

  const grantOf = (name) => (C.grants || []).find((g) => g.kind === 'skill'
    && String(g.name).toLowerCase() === String(name).toLowerCase());

  // The Remove button sits in the note row rather than beside the name,
  // because filterSkills() matches on the first cell's text — a button in
  // there would make every granted skill match a search for "remove".
  const rows = granted.map((s) => {
    const g = grantOf(s.name);
    return `<tr class="skill-row">
      <td>${escHtml(s.name)}</td>
      <td class="num">${s.per_level ? '+' + escHtml(s.per_level) : '—'}</td>
      <td class="num pct">${s.pct ? escHtml(s.pct) + '%' : '—'}</td>
    </tr>${g ? `<tr class="skill-note"><td colspan="3">
      <span class="note">↳ ${escHtml(g.reason)}
        <span class="muted">— ${escHtml(g.granted_by)}${
          g.granted_at_level ? `, at level ${g.granted_at_level}` : ''}</span></span>
      ${w ? `<button class="btn btn-sm btn-ghost noprint" onclick="removeSkillGrant(${g.id})"
        aria-label="Remove granted skill ${escHtml(s.name)}">Remove</button>` : ''}
    </td></tr>` : `<tr class="skill-note"><td colspan="3">
      <span class="note err">↳ granted, but no record of who or why</span></td></tr>`}`;
  }).join('');

  const table = granted.length ? `<table class="skill-table">
    <thead><tr class="skill-head">
      <th>Skill</th><th class="num">+%/Lvl</th><th class="num">%</th>
    </tr></thead><tbody>${rows}</tbody></table>`
    : '<p class="muted small">Nothing granted.</p>';

  // Free text with a datalist rather than a select: the catalog is the common
  // case, and a language or literacy the catalog does not name — "Language:
  // Dragonese" — is a legitimate thing for a patron to teach. The server
  // resolves those against their family's Other row.
  const add = w ? `<div class="rowline noprint" style="margin-top:8px">
      <input id="grant-name" class="mini-in wide" list="grant-skill-list"
        placeholder="Skill name" aria-label="Skill to grant">
      <input id="grant-reason" class="mini-in wide"
        placeholder="Why the table gave it (required)" aria-label="Reason">
      <button class="btn btn-sm" onclick="addSkillGrant()">Grant</button>
    </div>
    <datalist id="grant-skill-list">${(C.skillCatalog || [])
      .map((s) => `<option value="${escHtml(s.name)}">`).join('')}</datalist>` : '';

  return box('Granted', table + add);
}

async function addSkillGrant() {
  const name = $('grant-name')?.value.trim();
  const reason = $('grant-reason')?.value.trim();
  if (!name) { flash('Name the skill.', true); return; }
  // Refused here as well as on the server, so the message arrives before the
  // round trip. The reason is the whole record: anyone who can add a grant is
  // usually the one it benefits.
  if (!reason) { flash('Say why the table gave it — the reason is the record.', true); return; }
  try {
    const res = await api(`characters/${id}/grants`, jsonReq('POST', { kind: 'skill', name, reason }));
    C.data.skills = res.skills;
    C.grants = [...(C.grants || []), res.grant];
    refreshGranted();
    flash(`Granted ${res.grant.name}.`);
  } catch (err) { flash(err.message, true); }
}

async function removeSkillGrant(grantId) {
  const g = (C.grants || []).find((x) => x.id === grantId);
  if (!g) return;
  if (!(await confirmDialog(`Remove the granted skill "${g.name}"?\n\n`
    + `It leaves the sheet. Why it was given — ${g.reason} — stays in the play log.`,
  { okLabel: 'Remove it', cancelLabel: 'Keep it', danger: true }))) return;
  try {
    const res = await api(`characters/${id}/grants/${grantId}`, { method: 'DELETE' });
    C.data.skills = res.skills;
    C.grants = (C.grants || []).filter((x) => x.id !== grantId);
    refreshGranted();
  } catch (err) { flash(err.message, true); }
}

function refreshGranted() {
  const block = $('granted-block');
  if (block) block.innerHTML = grantedSkillsHtml();
  // The tab badge and the filter's "N known" are both computed inside
  // render(), which a targeted refresh deliberately does not run. Left alone
  // they read 15 with 16 rows on the page - the same species of bug as the
  // fourth skill type being invisible: a number that disagrees with what is
  // on screen, and no error anywhere.
  const badge = document.querySelector('.tabbar .tab[data-tab="skills"] .tab-n');
  if (badge) badge.textContent = (C.data?.skills || []).length;
  filterSkills(C.skillFilter);
}

const advisory = (label, value) => {
  if (!value || (Array.isArray(value) && !value.length)) return '';
  const text = Array.isArray(value) ? value.map((v) => `• ${v}`).join('\n') : String(value);
  return `<div class="advisory"><b>${label}:</b> ${escHtml(text)}</div>`;
};

// ─── Play mode ───────────────────────────────────────────────────────────
// The same character through an action-first lens, shaped for a phone at the
// table: big pool cards with quick damage/heal, and every derived number
// turned into a tappable roll. Rolls are ADVISORY - the app shows the die,
// the table decides what it means - and nothing here enforces a rule the
// sheet lens leaves to a human. Writes ride the existing PATCH; there is no
// play-specific endpoint.

// A CLASS FLIP, NOT A RE-RENDER. Both modes are in the DOM at once now, so
// switching is CSS - which means it no longer rebuilds every input on the
// sheet, and no longer eats a half-typed note. Same reason pickTab toggles
// classes rather than re-rendering.
// Play mode keeps the screen awake: a phone that sleeps between turns costs an
// unlock per roll. Released on leaving play mode; the browser drops it itself
// when the tab is hidden, so it is asked for again when the tab comes back.
let wakeLock = null;
async function syncWakeLock() {
  try {
    if (C.playMode && document.visibilityState === 'visible') {
      if (!wakeLock) {
        wakeLock = await navigator.wakeLock?.request('screen') || null;
        wakeLock?.addEventListener?.('release', () => { wakeLock = null; });
      }
    } else if (wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { wakeLock = null; /* refused or unsupported: the sheet works the same */ }
}

function togglePlay() {
  C.playMode = !C.playMode;
  syncWakeLock();
  const url = new URL(location.href);
  if (C.playMode) url.searchParams.set('play', '1'); else url.searchParams.delete('play');
  history.replaceState(null, '', url);
  syncPlayChrome();
  sticky.sizeSticky();
}

function syncPlayChrome() {
  document.body.classList.toggle('play-mode', C.playMode);
  const t = $('play-toggle');
  if (t) { t.style.display = ''; t.textContent = C.playMode ? '📄 Sheet' : '▶ Play'; }
  const x = $('transfer-btn');
  if (x) x.style.display = canTransfer() ? '' : 'none';
}

// "Transfer to player…" is the campaign's G.M.'s, and only on a character they
// OWN - their own PC or a statted NPC, never a player's
// (functions/api/character-creator/characters/[id]/transfer.js refuses the
// rest; this only keeps the button off a sheet where it would be refused).
function canTransfer() {
  return !!(C.data && C.isGm && C.me && C.data.player_email === C.me);
}

// A move: once it lands the character is the player's, and the sheet reloads
// as the G.M. sees a player's character - still theirs to edit as G.M., with
// the button gone. Typed edits are saved first, so they go with it.
async function transferCharacter() {
  if (!canTransfer()) return;
  await settleEdits();
  const res = await transferDialog.open({ name: C.data.name,
    send: (to) => api(`characters/${id}/transfer`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to_email: to }),
    }) });
  if (!res) return;
  await load();
}

// One structured result per roll, newest kept, capped. The shape was chosen so
// a play_events row could take it unchanged, and phase 3 took it: persistRoll
// below POSTs the rollable kinds as 'roll' events and the structure never had
// to change. A 'power' roll is recorded here and NOT persisted from here -
// usePower posts its own 'power' event, carrying the from/to that undo needs.
function recordRoll(kind, name, entry) {
  // Any new result retires an armour-overflow offer (UI-AUDIT F40): once the
  // table has moved on, "Apply N to body" would be answering an older hit.
  C.overflow = null;
  const r = { kind, name, ts: Date.now(), ...entry };
  C.lastRoll = r;
  C.rollLog.push(r);
  if (kind === 'skill' || kind === 'save' || kind === 'combat' || kind === 'attack' || kind === 'damage'
    || kind === 'percentile') persistRoll(rollNote(r));
  if (C.rollLog.length > 50) C.rollLog.shift();
  const bar = $('roll-line');
  if (bar) { bar.innerHTML = rollBarHtml(); bar.parentElement?.classList.remove('empty'); }
}

function rollBarHtml() {
  const r = C.lastRoll;
  // Short enough for ONE line at 375px. It used to end "…or Percentile for a
  // bare d100", which cost a second line to name a button that is now three
  // centimetres to the right of the sentence (P5e). Two lines of standing
  // instruction in a fixed bar is rent, and the bar pays it on every screen
  // until the first roll of the session.
  if (!r) return '<span class="muted">Tap a skill, save or bonus to roll.</span>';
  // UI-AUDIT F44: the log kept fifty rolls and the bar showed one. The last ten
  // open from the bar itself, newest first, and close the same way.
  const n = Math.min(C.rollLog.length, 10);
  const toggle = C.rollLog.length > 1
    ? ` <button type="button" class="rb-hist" aria-expanded="${!!C.showRollHist}" onclick="toggleRollHistory()">${
      C.showRollHist ? 'Hide' : `Last ${n}`}</button>`
    : '';
  const hist = C.showRollHist
    ? `<ol class="roll-hist">${C.rollLog.slice(-10).reverse().map((x) => `<li>${rollLineHtml(x)}</li>`).join('')}</ol>`
    : '';
  const offer = C.overflow
    ? ` <button type="button" class="rb-hist rb-apply" onclick="applyOverflow()">Apply ${C.overflow.amount} to body</button>`
    : '';
  return hist + rollLineHtml(r) + offer + toggle;
}

// One roll as a line - the bar's latest, and each entry of its history.
function rollLineHtml(r) {
  if (r.note) return `<b>${escHtml(r.name)}</b> — ${escHtml(r.note)}`;
  if (r.kind === 'damage') return `<b>${escHtml(r.name)}</b> — damage ${escHtml(r.expr)} = <b>${r.total}</b>`;
  const verdict = r.ok === null ? '' : r.ok ? ' <b class="ok">✓</b>' : ' <b class="ko">✗</b>';
  if (r.die === 100) {
    // A BARE PERCENTILE HAS NOTHING TO BEAT. Every other d100 here is a skill's
    // own percentage, so this branch used to be able to assume a target; the
    // one the G.M. asks for by name has none, and reading `r.target` through
    // the same string prints `vs null%`. Null is the statement that the table
    // decides what the number meant, which is also why `verdict` is absent.
    if (r.target == null) return `<b>${escHtml(r.name)}</b> — rolled <b>${r.roll}</b> on d100`;
    return `<b>${escHtml(r.name)}</b> — rolled <b>${r.roll}</b> vs ${r.target}%${verdict}`;
  }
  const vs = r.target ? ` vs ${r.target}+` : '';
  const bonus = r.bonus ? (r.bonus > 0 ? ` + ${r.bonus}` : ` − ${-r.bonus}`) : '';
  // A natural 20 or 1 is LABELLED and given no effect (UI-AUDIT F44): what it
  // does is the table's rule, and the total above is still the total.
  const nat = r.roll === 20 ? ' <b class="nat">natural 20</b>'
    : r.roll === 1 ? ' <b class="nat nat1">natural 1</b>' : '';
  return `<b>${escHtml(r.name)}</b> — d20 ${r.roll}${bonus} = <b>${r.total}</b>${vs}${verdict}${nat}`;
}

// d100 roll-under against a percentage.
//
// NEVER AGAINST MORE THAN 98 (Nate, 2026-10-11). SKILL_PCT_CAP is
// js/leveling.js's, which this file cannot import; smoke holds the two equal.
// It is applied twice: to the skill, so the G.M.'s -20 comes off 98 and not
// off a stored 120, and to the total, so a +20 cannot lift 90 past it. A roll
// of 99 or 100 fails whatever the sheet holds.
const SKILL_PCT_CAP = 98;
function rollSkill(name, pct) {
  const roll = 1 + Math.floor(Math.random() * 100);
  const mod = takeRollMod();
  const target = Math.min(SKILL_PCT_CAP, Math.min(SKILL_PCT_CAP, pct) + mod);
  recordRoll('skill', mod ? `${name} (${mod > 0 ? '+' : ''}${mod}%)` : name,
    { die: 100, roll, target, ok: roll <= target });
}

// THE G.M.'S "-20%" OR "+2 TO DODGE". Set once, spent by the next skill or d20
// roll, then gone - a modifier that outlived its roll would be a wrong verdict
// nobody asked for. Named in the roll's own line, so the log says why 41 failed
// against a 60% skill.
function setRollMod() {
  const v = prompt('Modifier for the next roll — e.g. -20 for a skill, +2 for a d20. Blank clears it.',
    C.rollMod ? String(C.rollMod) : '');
  if (v === null) return;
  const n = parseInt(v, 10);
  C.rollMod = Number.isFinite(n) ? n : 0;
  paintRollMod();
}
function takeRollMod() {
  const m = Number(C.rollMod) || 0;
  if (m) { C.rollMod = 0; paintRollMod(); }
  return m;
}
function paintRollMod() {
  const b = $('roll-mod');
  if (!b) return;
  const m = Number(C.rollMod) || 0;
  b.textContent = m ? `${m > 0 ? '+' : ''}${m}` : '±';
  b.classList.toggle('on', !!m);
}

// A BARE PERCENTILE — the roll a G.M. asks for by name, several times a
// session: "give me a percentile." No skill, no bonus, no target; the table
// said what it was for before asking and the table reads the number.
//
// Until this existed the sheet could roll a d100 only as a skill's own
// percentage, so the roll asked for most often at the table was the one roll
// the app had no button for and the player reached for physical dice.
//
// It goes through recordRoll rather than rolling inline, which is what puts it
// in the roll bar, the capped roll log and the session log on the same terms as
// every other roll. `target` is null on purpose and `ok` with it: a roll with
// nothing to beat has no verdict, and rollBarHtml and rollNote each read that
// null rather than printing `vs null%`.
function rollPercentile() {
  const roll = 1 + Math.floor(Math.random() * 100);
  recordRoll('percentile', 'Percentile', { die: 100, roll, target: null, ok: null });
}

// d20 + bonus, against a target where one is derived (the psionic save), and
// bonus-only where the book leaves the target to the G.M.
function rollD20(kind, name, bonus, target) {
  const roll = 1 + Math.floor(Math.random() * 20);
  const mod = takeRollMod();
  const b = (Number(bonus) || 0) + mod;
  if (mod) name = `${name} (${mod > 0 ? '+' : ''}${mod})`;
  recordRoll(kind, name, { die: 20, roll, bonus: b, total: roll + b,
    target: target || null, ok: target ? roll + b >= target : null });
}

// Every ⚡ button carries the pool it spends and what it costs, so its disabled
// state can be re-read from C.data without a render. Play mode moves a pool by
// targeted DOM update rather than a re-render - see adjustPool below - so a
// button rendered live stays live after the pool it spends has run out, which
// is the same false promise one action later. Called wherever a pool moves.
// WHICH POOL A POWER SPENDS, decided in ONE place.
//
// There used to be two answers to this question in this file, and they
// disagreed. The row renderer said a Talent spends P.P.E. and put
// `data-pool="ppe"` on its button, so the button enabled and disabled off
// P.P.E.; `usePower` had its own copy - `p.type === 'spell' ? 'ppe' : 'isp'`
// - which sent every non-spell to I.S.P. So pressing a Talent's use button
// deducted its cost from I.S.P., or did nothing at all, because a Nightbane
// usually has no `isp_current` and the function returns early on a null pool.
// BOOK-INGEST-AUDIT F76's outcome note reported the button as working; it
// had been seen rendering and enabled, and never pressed.
//
// A spell and a Talent spend P.P.E.; a psionic power spends I.S.P.; a super
// ability spends nothing, because it is permanent and free - which is why
// `super_abilities` has no cost column, and why this returns null for it.
function powerPool(p) {
  if (p?.type === 'spell' || p?.type === 'talent') return 'ppe';
  if (p?.type === 'super') return null;
  // A Martial Art Power's Chi is SHOWN and not spent from here: spending Chi
  // belongs to the Chi combat rules, which are not built (plan sys-04 row 11).
  if (p?.type === 'martial_art') return null;
  return 'isp';
}

function syncPowerBtns() {
  for (const b of document.querySelectorAll('button[data-pool][data-cost]')) {
    const left = C.data[b.dataset.pool + '_current'];
    b.disabled = left != null && left < Number(b.dataset.cost);
  }
}

// Quick pool arithmetic: optimistic, targeted DOM update, PATCH behind it.
// No clamping - negative H.P. is a real Palladium state (coma), and a G.M.
// may allow over-maximum; arithmetic is offered, never enforced.
//
// ON THE ACTIVE FORM. A Morphus showing takes the press on its own S.D.C. and
// hit points, by this same rule and through this same events route - so it
// undoes, queues and reaches the log like the Facade's (Nightbane follow-up 5).
//
// DRAWN AT ONCE, SENT ONE AT A TIME. Each press is guarded on the number the
// one before it left, so two in flight together depended on arriving in the
// order they were made - and nothing orders two requests on a phone. The second
// arriving first was refused as "changed elsewhere", retried from the old
// number and collided with the first: a press lost, an alert, and a screen that
// disagreed with the server. A press's request, its retry included, now waits
// for the one before it to be answered.
let poolSends = Promise.resolve();

async function adjustPool(key, delta) {
  const cur = poolData()[key + '_current'];
  if (cur == null) return;
  const changes = derive.playChanges(C.data, C.secondForm, { [key + '_current']: cur + delta });
  const guard = guardable(C.data, C.secondForm, changes);
  applyChanges(changes, 'to');
  return sendInTurn(() => sendPoolPress(key, delta, changes, guard));
}

function sendInTurn(send) {
  const sent = poolSends.then(send);
  poolSends = sent.catch(() => {});
  return sent;
}

// A press means "one more than there is", so a conflict makes it again on the
// server's number.
async function sendPoolPress(key, delta, changes, guard) {
  const note = `${key.toUpperCase()} ${delta > 0 ? '+' : ''}${delta}`;
  return sendPoolChange('pool', note, changes, guard,
    (pools) => ({ note, patch: { [key + '_current']: pools[key + '_current'] + delta } }));
}

// Whether the events route can guard this change. It wants a number for `from`
// and compares that with what is stored, so a pool nobody has ever set - NULL
// there, 0 here - would be refused every time. Asked BEFORE the change is
// drawn, while the pools still hold what it was made from.
function guardable(data, form, changes) {
  return Object.keys(changes.character || {}).every((f) => data[f] != null)
    && Object.keys(changes.second_form || {}).every((f) => form?.[f] != null);
}

// A change to the pools - a +/- press, a Damage, a Rest - already on screen,
// sent GUARDED. The numbers on screen may be minutes old - the G.M. applied
// damage while this phone slept - and an unguarded write of what was shown,
// changed, would erase that. So on a conflict the change is made again on the
// server's numbers, once: `remake` is handed the pools as the server holds
// them and answers { patch, note }. A second conflict takes the change back.
//
// Answers the note of what STANDS - sent, or waiting in the queue - or null.
//
// THE REMAKE RUNS ON COPIES, and only what came out different is drawn. A later
// press may already be on screen, waiting its turn, and its number is right
// wherever this one's did not change. The copy's form is the one the change was
// made in, which the toggle may have left since.
async function sendPoolChange(kind, note, changes, guard, remake, retried = false) {
  try {
    await api(`characters/${id}/events`, jsonReq('POST', { kind, note, changes, ...(guard ? { guard: true } : {}) }));
    return note;
  } catch (err) {
    // What the server holds, where that is not what this change was made from.
    const theirs = {};
    for (const [group, fields] of [['character', err.detail?.fields], ['second_form', err.detail?.form_fields]]) {
      for (const [f, v] of Object.entries((err.status === 409 && fields) || {})) {
        if (typeof v?.theirs === 'number') (theirs[group] ||= {})[f] = { to: v.theirs };
      }
    }
    const moved = [...Object.entries(theirs.character || {}), ...Object.entries(theirs.second_form || {})];
    if (moved.length && !retried) {
      const data = { ...C.data };
      const form = C.secondForm && { ...C.secondForm, active: changes.second_form ? 'second' : 'first' };
      derive.applyPlayChanges(data, form, changes, 'from');
      derive.applyPlayChanges(data, form, theirs, 'to');
      const again = remake(derive.activePools(data, form));
      const next = derive.playChanges(data, form, again.patch);
      const nextGuard = guardable(data, form, next);
      derive.applyPlayChanges(data, form, next, 'to');
      const redraw = {};
      for (const [group, now] of [['character', data], ['second_form', form]]) {
        for (const f of Object.keys({ ...changes[group], ...next[group] })) {
          if (now[f] !== changes[group]?.[f]?.to) (redraw[group] ||= {})[f] = { to: now[f] };
        }
      }
      applyChanges(redraw, 'to');
      flash(moved.map(([f, v]) => `${f.replace(/_current$/, '').toUpperCase()} was changed elsewhere to ${v.to}`).join(', ')
        + '; applied to that.');
      if (!Object.keys(again.patch).length) return again.note;
      return sendPoolChange(kind, again.note, next, nextGuard, remake, true);
    }
    // A REFUSAL AND A SILENCE ARE DIFFERENT THINGS. err.status means the
    // server answered and said no - a bad field, a gone character - and the
    // change was never valid, so it rolls back the way it always did. No
    // status means the request never arrived: the change is fine and the
    // wi-fi is not, so it stands on screen and waits in the queue. Damage is
    // the press this matters most for - it is the one a player cannot simply do
    // again, because doing it again means deciding a second time how much came
    // off.
    if (err.status === undefined && await queueChange(kind,
      note, changes.character || {}, null, formExtra(changes))) {
      renderQueueState(err);
      return note;
    }
    applyChanges(changes, 'from');
    applyChanges(theirs, 'to');
    flash('Failed: ' + err.message, true);
    return null;
  }
}

// A play change written into the sheet's own copies - `to`, or `from` to roll
// it back - and every pool it moved repainted. The change says which copy each
// field belongs to, so a rollback lands on the form the press was made in even
// if the toggle moved since.
function applyChanges(changes, side) {
  for (const key of derive.applyPlayChanges(C.data, C.secondForm, changes, side)) paintPool(key);
  syncPowerBtns();
}

// A second form's pools ride in a queue entry beside the first form's, the way
// an armour or vessel hit does.
const formExtra = (changes) => (changes?.second_form ? { second_form: changes.second_form } : undefined);

// ---------- the queue ----------
// See js/play-queue.js for what this does and does not promise. The short
// version: it survives a network drop and a reload with the tab open, and it
// is not offline support.

// A change that could not be sent. ONE ENTRY PER PRESS, however many pools the
// press moved: a Damage that spills out of S.D.C. into H.P. is ONE event, and
// queueing it as two would put two rows in the log, let undo take back half a
// hit, and make the session recap count one blow as two.
//
// Returns false if the queue is not usable at all - a private window, site
// data blocked - in which case the caller rolls back exactly as it did before
// there was a queue.
// `item` is the inventory-row change an ammo write makes, carried beside the
// pools rather than instead of them, because the endpoint applies a whole
// entry in one batch.
//
// AN AMMO CHANGE COMPOSES ON REPLAY rather than being refused or overwriting.
// It used to rewrite the row's notes ("ammo 7/10") and so, replayed after an
// outage, overwrote whatever had been typed there in between. Since migration
// 083 the count is a column of its own, and a guarded replay that finds it
// moved applies the shot to what is there now, clamped to the magazine
// (events.js). Refusing instead would lose a shot the player really fired -
// a 409 naming no pool is dropped from the queue - which is worse and far
// likelier than two people firing the same gun.
// `extra` is an armour or vessel hit (UI-AUDIT F40) - `{armor}` or `{vehicle}`
// - carried beside the pools for the same reason `item` is, and replayed
// UNGUARDED for the same reason too: the guard is per pool.
async function queueChange(kind, note, fields, item, extra) {
  if (!window.playQueue || !(await playQueue.available())) return false;
  try {
    await playQueue.push({ characterId: Number(id), kind, note, fields, item, ...(extra || {}) });
    return true;
  } catch { return false; }
}

// AN ENTRY CAN OUTLIVE THE SHAPE IT WAS WRITTEN IN. IndexedDB survives a
// deploy, so a player who queued a pool change before this shipped has a
// one-field `{key, from, to}` row waiting; it replays as the 'pool' change it
// always was rather than being dropped or crashing the flush.
// THREE SHAPES now. The third is defensive rather than load-bearing: an ammo
// entry passes an empty field map explicitly, so it does not reach that branch
// today. It is there because falling through to `e.key` on an entry with no
// pools would build a field literally named `undefined_current`, which the
// endpoint refuses outright - a whole entry lost to a shape nobody meant.
function entryFields(e) {
  if (e.fields) return e.fields;
  if (e.key) return { [e.key + '_current']: { from: e.from, to: e.to } };
  return {};
}

// Replay everything queued for this character, oldest first. ORDER IS THE
// CONTRACT: two adjustments to the same pool only compose if they are sent in
// the sequence they were made, which is why this is a serial loop and not a
// Promise.all.
//
// ONE FLUSH AT A TIME, for the same reason. render() calls this, the 'online'
// event calls it and so does an answered conflict, and nothing stopped a
// second call starting while the first was still waiting on a POST. Both read
// the same queue, so both sent the same entry. For a pool the second send came
// back as a conflict with the player's own first send. An ammo change composes
// on replay (events.js), so its second send took a second shot out of the
// magazine; an armour or vessel hit is not guarded, so it was logged twice.
//
// A call that arrives during a flush is not dropped: it asks for one more pass
// when this one ends, which is where an entry queued in the meantime is sent.
let flushRun = null;
let flushAgain = false;
function flushQueue() {
  if (flushRun) { flushAgain = true; return flushRun; }
  flushRun = (async () => {
    try {
      do { flushAgain = false; await flushOnce(); } while (flushAgain);
    } finally { flushRun = null; }
  })();
  return flushRun;
}

async function flushOnce() {
  if (!window.playQueue || !C.canWrite || !(await playQueue.available())) return;
  const pending = (await playQueue.all(Number(id))).sort((a, b) => a.seq - b.seq);
  if (!pending.length) { renderQueueState(); return; }

  for (const e of pending) {
    let res;
    try {
      res = await api(`characters/${id}/events`, jsonReq('POST', {
        kind: e.kind || 'pool',
        note: e.note,
        guard: true,
        changes: {
          character: entryFields(e),
          ...(e.second_form ? { second_form: e.second_form } : {}),
          ...(e.item ? { item: e.item } : {}),
          ...(e.armor ? { armor: e.armor } : {}),
          ...(e.vehicle ? { vehicle: e.vehicle } : {}),
        },
      }));
    } catch (err) {
      if (err.status === 409 && err.detail?.conflict) {
        // Someone else moved these pools while we were away. Stop here: the
        // entries behind this one are built on a value that is no longer
        // true, and replaying them would compound the divergence rather
        // than resolve it. The player chooses, then the flush resumes.
        //
        // ONE PRESS CAN CLASH ON TWO POOLS - a Damage that spilled into H.P.
        // while somebody else was healing. Each gets its own choice, all of
        // them carrying this entry's seq, and the entry is not resolved until
        // the last one is answered. A 409 naming none of our fields is not
        // something the player can act on, so it falls through and is treated
        // as the refusal it is.
        if (noteConflicts(e, err.detail.fields, err.detail.form_fields)) return;
      }
      if (!refusedOnMerit(err)) { renderQueueState(err); return; }  // still unsent
      // The server refused it on its merits. It will never succeed, so it
      // leaves the queue rather than blocking everything behind it.
      await playQueue.remove(e.seq);
      continue;
    }

    // A REQUEST THAT LANDS ON THE ACCESS LOGIN PAGE COMES BACK AS HTML. api()
    // throws that as `notData` now, and the catch above keeps the entry; this
    // is what is left for an answer api() could not tell from a success - a
    // 204, a JSON body that is not ours. The event id is the proof that our
    // API answered, so without one the entry stays and the player is sent to
    // sign in.
    if (!res || res.event_id == null) {
      C.unsent = 'signin';
      renderQueueState();
      return;
    }
    await playQueue.remove(e.seq);
  }
  C.unsent = null;
  renderQueueState();
  await load();
}

// A STATUS IS NOT ALWAYS A VERDICT ON THE CHANGE. The events route answers 400,
// 404 and 409 for itself and the sign-in check 401 and 403: each of those read
// the entry and said no, and the same entry will get the same answer forever.
// A 5xx, a 429 or a 408 comes from in front of the route or from a route that
// fell over, and says nothing about the entry at all. The replay used to treat
// every status alike, so one 503 while a queue drained took a change the
// player had made out of the queue without a word, and the reload that ends
// the flush put the pool back where it was.
//
// ONLY THE REPLAY ASKS THIS. A press that gets a 503 on its first send still
// rolls back and says so, where the player can see it and press again.
function refusedOnMerit(err) {
  const s = err.status;
  return s !== undefined && s < 500 && s !== 429 && s !== 408;
}

// Both sides of every pool this entry clashed on, each answerable on its own
// card. Returns whether anything was recorded: a 409 that names none of the
// fields we sent is not a choice the player can make, and the caller treats it
// as a refusal rather than stalling the queue on a conflict nobody can see.
//
// A second form's pools clash apart (`form_fields`), and each choice remembers
// which body it is about, so answering it writes that body's value.
function noteConflicts(entry, reported, reportedForm) {
  let any = false;
  for (const [group, fields, rep] of [['character', entryFields(entry), reported],
    ['second_form', entry.second_form || {}, reportedForm]]) {
    for (const field of Object.keys(fields)) {
      const f = rep?.[field];
      if (!f) continue;
      const key = field.replace('_current', '');
      C.conflicts[key] = { mine: f.mine, theirs: f.theirs, seq: entry.seq, field, group };
      paintPool(key);
      any = true;
    }
  }
  if (any) renderQueueState();
  return any;
}

// NO STATUS IS NOT ALWAYS NO NETWORK. A change that got no answer is kept
// either way, but what the player has to do about it differs, and "waiting for
// the network" told someone whose session had expired to wait for something
// that was never coming back.
//   'signin' - a page arrived where data was expected (api() marks it
//              `notData`): the sign-in wall, answering for our API.
//   'server' - the request failed while the browser says it is connected. The
//              server may be down; a sign-in redirect to another origin also
//              fails exactly this way, so the message names both. An answer
//              that is not about the change (a 503, a 429) is this too, and
//              it is this whatever the browser says: something answered.
//   null     - the browser itself says it is offline.
function whyUnsent(err) {
  if (err.notData) return 'signin';
  if (err.status !== undefined) return 'server';
  return navigator.onLine === false ? null : 'server';
}

// How many are waiting, said once, near the pools they belong to. Passed the
// error that left a change unsent, it records why before saying so.
async function renderQueueState(err) {
  if (err) C.unsent = whyUnsent(err);
  const el = $('queue-state');
  if (!el || !window.playQueue) return;
  let n = 0;
  // n = 0 rather than an early return: a browser that refuses IndexedDB has no
  // queue to count and can still have lost rolls to report.
  try { n = await playQueue.count(Number(id)); } catch { n = 0; }
  const conflicts = Object.keys(C.conflicts).length;
  const lost = C.rollsNotLogged || 0;
  el.className = (n || lost) ? 'queue-state on' : 'queue-state';

  const parts = [];
  // Plural because one Damage can clash on two pools at once, and being told to
  // resolve "the" highlighted pool while two are lit is a small lie.
  const waiting = `${n} change${n === 1 ? '' : 's'} waiting`;
  if (n) parts.push(conflicts
    ? `${waiting} — resolve the highlighted pool${conflicts === 1 ? '' : 's'}`
    : C.unsent === 'signin' ? `${waiting} — you are signed out. Reload the page to sign in`
    : C.unsent === 'server' ? `${waiting} — the server is not answering. If this lasts, reload the page: you may be signed out`
    : `${waiting} for the network`);
  // NOT "waiting" - these are gone. Said plainly, because the alternative is a
  // player wondering why the session recap is thin.
  if (lost) parts.push(`${lost} roll${lost === 1 ? '' : 's'} not logged`);
  el.textContent = parts.join(' · ');
}

// The player picked a side for ONE pool. Their value is written from the
// server's current one as the base, so the write cannot fail on the same
// conflict twice.
//
// A press that clashed on two pools has two choices to make, and nothing is
// written until the last of them is in - the entry then replays as ONE event,
// the way it would have arrived had the wi-fi held. Answering half a Damage
// and sending it would be the split this queue exists to avoid.
async function resolveConflict(key, side) {
  const c = C.conflicts[key];
  if (!c) return;
  const chosen = side === 'mine' ? c.mine : c.theirs;

  // Answered: it leaves `conflicts` so the card stops offering the choice, and
  // waits in `resolved` for the rest of its press.
  delete C.conflicts[key];
  const answers = C.resolved[c.seq] || (C.resolved[c.seq] = {});
  const group = c.group || 'character';
  answers[`${group}.${c.field}`] = { base: c.theirs, to: chosen };
  if (group === 'second_form' && C.secondForm) C.secondForm[c.field] = chosen;
  else C.data[key + '_current'] = chosen;
  paintPool(key);
  if (Object.values(C.conflicts).some((x) => x.seq === c.seq)) {
    renderQueueState();
    return;
  }

  const entry = (await playQueue.all(Number(id))).find((x) => x.seq === c.seq);
  try {
    if (entry) {
      // Rebased on what the server holds NOW. A field the player answered is
      // based on `theirs`; a field nobody moved keeps the `from` it was queued
      // with, because its guard matched and that IS what the server holds.
      // A field that ends where it already is needs no write at all, which is
      // what makes "theirs" free.
      const rebase = (group, fields) => {
        const out = {};
        for (const [field, fv] of Object.entries(fields || {})) {
          const a = answers[`${group}.${field}`];
          const from = a ? a.base : fv.from;
          const to = a ? a.to : fv.to;
          if (from !== to) out[field] = { from, to };
        }
        return out;
      };
      const changes = rebase('character', entryFields(entry));
      const formChanges = rebase('second_form', entry.second_form);
      if (Object.keys(changes).length || Object.keys(formChanges).length) {
        await api(`characters/${id}/events`, jsonReq('POST', {
          kind: entry.kind || 'pool', note: `${entry.note} (resolved)`, guard: true,
          changes: { character: changes, ...(Object.keys(formChanges).length ? { second_form: formChanges } : {}) },
        }));
      }
      await playQueue.remove(c.seq);
    }
  } catch (err) {
    // The entry is still queued and the answers are dropped, so the next flush
    // asks again rather than leaving a half-answered press in limbo.
    delete C.resolved[c.seq];
    flash('Could not resolve: ' + err.message, true);
    return;
  }
  delete C.resolved[c.seq];
  await flushQueue();
}

// Damage, to wherever the Hit to picker says it landed (UI-AUDIT F40). Body is
// the default and is the book's flow below, unchanged.
async function quickDamage() {
  const target = C.hitTo || 'body';
  if (target !== 'body') return hitTarget(target, C.playAmt);
  return bodyDamage(C.playAmt);
}

// The book's damage flow: M.D.C. beings take it on M.D.C.; everyone else runs
// S.D.C. down first and the remainder reaches H.P. Armour is still not in the
// cascade - which armour absorbed a hit is a table decision - and since
// UI-AUDIT F40 the table makes it on the Hit to picker rather than by leaving
// play mode to type on the armour's card. See hitTarget below.
async function bodyDamage(amt) {
  // The rule itself lives in js/derive.js since UI-AUDIT F46, because the G.M.
  // dashboard applies it too and two copies would drift.
  // It runs over the ACTIVE form's pools and writes back where each came from:
  // a Morphus showing takes the hit on its own S.D.C. and then its own hit
  // points, below zero as the Facade's go, and the Facade's are untouched -
  // damage is tracked per form (F74, Nightbane follow-up 5).
  //
  // It answers whether the hit STANDS - sent or waiting in the queue - because
  // applyOverflow below logs it and withdraws its offer only when it does.
  //
  // Sent in turn with the pool presses, because it is guarded on the number the
  // press before it left (sendPoolChange). A hit made again on the server's
  // numbers runs the whole cascade again: less S.D.C. there spills more into H.P.
  const patch = derive.damageCascade(poolData(), amt);
  const changes = derive.playChanges(C.data, C.secondForm, patch);
  const guard = guardable(C.data, C.secondForm, changes);
  const note = `took ${amt}`;
  applyChanges(changes, 'to');
  return (await sendInTurn(() => sendPoolChange('damage', note, changes, guard,
    (pools) => ({ note, patch: derive.damageCascade(pools, amt) })))) !== null;
}

// ── Hit to: armour and vessel locations (UI-AUDIT F40) ──
//
// Which armour absorbed a hit is a table decision, and it used to be one made
// OUTSIDE play mode: find the armour on the Core tab, type, save - no event, no
// undo, no queue. The picker beside Damage makes it in one tap, and the hit goes
// through the events route like every other press.
//
// ARMOUR STOPS AT 0, and what it could not absorb is OFFERED to the body - an
// "Apply N to body" button on the roll bar - never applied (Nate's call,
// 2026-09-10): an S.D.C. wearer hit by M.D. is a conversion this app should not
// guess. A VESSEL LOCATION keeps its own route's rule and goes below zero,
// because Palladium blows straight through it, and its excess is nobody's H.P.
const intOrNull = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : null; };
// Armour M.D.C. is stored as typed text, and blank means undamaged - full.
const armorNow = (a) => intOrNull(a?.mdc_current) ?? intOrNull(a?.mdc_max);
const hasKey = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k);

function hitTargets() {
  const out = [];
  (C.data.armor || []).forEach((a, i) => {
    const cur = armorNow(a);
    if (cur == null) return;
    const max = intOrNull(a.mdc_max);
    out.push({ value: `armor:${i}`, label: `${a.name || `Armour ${i + 1}`} (${cur}${max != null ? `/${max}` : ''})` });
  });
  for (const v of C.vehicles || []) {
    for (const loc of v.locations || []) {
      if (loc.mdc == null) continue;
      const cur = hasKey(v.mdc_current, loc.location) ? v.mdc_current[loc.location] : loc.mdc;
      out.push({
        value: `vessel:${v.id}:${encodeURIComponent(loc.location)}`,
        label: `${v.vehicle_name || v.custom_name}: ${loc.location} (${cur}/${loc.mdc})`,
      });
    }
  }
  return out;
}

// Only drawn when there is somewhere other than the body for a hit to go.
function hitToHtml() {
  const targets = hitTargets();
  if (!targets.length) { C.hitTo = 'body'; return ''; }
  if (!targets.some((t) => t.value === C.hitTo)) C.hitTo = 'body';
  return `<select id="play-hit-to" class="play-hit-to" aria-label="Where the hit lands" onchange="C.hitTo = this.value">
      <option value="body"${C.hitTo === 'body' ? ' selected' : ''}>Hit to: body</option>
      ${targets.map((t) => `<option value="${escHtml(t.value)}"${C.hitTo === t.value ? ' selected' : ''}>${escHtml(t.label)}</option>`).join('')}
    </select>`;
}
function repaintHitTo() {
  const el = $('play-hit-to');
  if (el) { el.outerHTML = hitToHtml(); return; }
  // Not drawn, because there was only the body to hit when the bar was built.
  // It goes where playActionsHtml puts it: in front of Damage.
  document.querySelector('#play-actions .dmg')?.insertAdjacentHTML('beforebegin', hitToHtml());
}

// THE PICKER NAMES AN ARMOUR BY ITS PLACE IN THE STORED LIST, and armour is
// edited in place and saved by autosave with no render. Nothing redrew the
// picker then: a first armour typed in had no picker until a reload, and a
// removed one stayed on offer, where choosing it took the points off whichever
// armour had moved into its place. So an armour save redraws it.
//
// The choice goes back to the body when the list changed length or the chosen
// place holds another name. Left alone it would still be a valid place, and
// Damage would land on an armour nobody chose.
function armorSaved(before) {
  const at = /^armor:(\d+)$/.exec(C.hitTo || '')?.[1];
  const now = C.data.armor || [];
  if (at != null && (before.length !== now.length || before[at]?.name !== now[at]?.name)) C.hitTo = 'body';
  repaintHitTo();
}

// The armour slots on the page that hold anything, in page order. A slot with
// every field blank is not stored (collectSections), so stored armour i is the
// i-th of THESE and not the i-th slot. A hit was written by the slot's own
// number: with the first slot blanked by hand it went onto the blank slot, and
// the next armour save stored that - the hit gone from the armour that took
// it, and a nameless armour holding the number.
function filledArmorSlots() {
  return [...($('armor-list')?.querySelectorAll('.armor-slot') || [])].filter((slot) =>
    [...slot.querySelectorAll('input[data-armor]')].some((el) => el.value.trim() !== ''));
}

function paintArmorInput(i) {
  const el = filledArmorSlots()[i]?.querySelector('input[data-key="mdc_current"]');
  if (el) el.value = C.data.armor?.[i]?.mdc_current ?? '';
}
function paintVesselInput(vid, location) {
  const v = (C.vehicles || []).find((x) => x.id === vid);
  const loc = v?.locations?.find((l) => l.location === location);
  const el = [...document.querySelectorAll(`input[data-vessel="${vid}"]`)].find((x) => x.dataset.loc === location);
  if (el && loc) el.value = hasKey(v.mdc_current, location) ? v.mdc_current[location] : loc.mdc;
}

async function hitTarget(target, amt) {
  const [kind, a, b] = String(target).split(':');
  if (kind === 'armor') return hitArmor(Number(a), amt);
  if (kind === 'vessel') return hitVessel(Number(a), decodeURIComponent(b || ''), amt);
  return bodyDamage(amt);
}

// A hit that could not be sent waits in the queue like any other press; one
// the server refused was never valid and comes off the screen again.
async function sendHit(note, change, undo) {
  try {
    await postEvent('damage', note, change);
    return true;
  } catch (err) {
    if (err.status === undefined && await queueChange('damage', note, {}, null, change)) {
      renderQueueState(err);
      return true;
    }
    undo();
    flash('Failed: ' + err.message, true);
    return false;
  }
}

async function hitArmor(i, amt) {
  const a = (C.data.armor || [])[i];
  const from = armorNow(a);
  if (!a || from == null) return;
  const raw = a.mdc_current ?? '';
  const to = Math.max(from - amt, 0);
  const took = from - to;
  const excess = amt - took;
  const label = a.name || `Armour ${i + 1}`;
  a.mdc_current = String(to);
  paintArmorInput(i); repaintHitTo();
  const note = `${label} took ${took}${excess ? `, ${excess} not absorbed` : ''}`;
  const sent = await sendHit(note,
    { armor: { index: i, mdc_current: { from, to, raw_from: String(raw) } } },
    () => { a.mdc_current = raw; paintArmorInput(i); repaintHitTo(); });
  if (!sent) return;
  recordRoll('overflow', label, { note: excess > 0 ? `absorbed ${took}; ${excess} not absorbed` : `absorbed ${took} (${to} left)` });
  // After recordRoll, which clears any older offer: this one is the live one.
  C.overflow = excess > 0 ? { amount: excess, label } : null;
  const bar = $('roll-line');
  if (bar) bar.innerHTML = rollBarHtml();
}

async function hitVessel(vid, location, amt) {
  const v = (C.vehicles || []).find((x) => x.id === vid);
  const loc = v?.locations?.find((l) => l.location === location);
  if (!v || !loc || loc.mdc == null) return;
  v.mdc_current ||= {};
  const had = hasKey(v.mdc_current, location);
  const from = had ? v.mdc_current[location] : loc.mdc;
  const to = from - amt;
  v.mdc_current[location] = to;
  paintVesselInput(vid, location); repaintHitTo();
  const name = `${v.vehicle_name || v.custom_name}: ${location}`;
  const sent = await sendHit(`${name} took ${amt}`,
    { vehicle: { id: vid, location, mdc: { from, to, absent: !had } } },
    () => { if (had) v.mdc_current[location] = from; else delete v.mdc_current[location];
      paintVesselInput(vid, location); repaintHitTo(); });
  if (!sent) return;
  recordRoll('overflow', name, { note: `took ${amt} (${to} of ${loc.mdc} left)` });
}

// What armour could not absorb, applied to the body only when asked.
async function applyOverflow() {
  const o = C.overflow;
  if (!o) return;
  // Withdrawn while the request is out, so a second tap applies nothing more.
  C.overflow = null;
  const rolled = C.lastRoll;
  if (!await bodyDamage(o.amount)) {
    // REFUSED, and bodyDamage has taken it back off the screen. This used to go
    // on to log "took the N that got past" for a hit that had just been rolled
    // back, and the offer was gone with it. It stays on offer - unless the table
    // rolled something newer meanwhile, which retires an offer as it always did.
    if (C.lastRoll === rolled) {
      C.overflow = o;
      const bar = $('roll-line');
      if (bar) bar.innerHTML = rollBarHtml();
    }
    return;
  }
  recordRoll('overflow', 'Body', { note: `took the ${o.amount} that got past ${o.label}` });
}

// A chip clears the typed amount; the typed amount lights whichever chip it
// happens to equal (UI-AUDIT F44).
function setPlayAmt(n, fromField) {
  C.playAmt = n;
  document.querySelectorAll('.play-amt button[data-amt]').forEach((b) => {
    b.classList.toggle('on', Number(b.dataset.amt) === n);
  });
  if (!fromField) { const f = $('play-amt-custom'); if (f) f.value = ''; }
  // The amount lives in the bar at the bottom and is applied by the steppers at
  // the top, so each stepper carries it.
  document.querySelectorAll('.vital .steppers .amt').forEach((s) => { s.textContent = n; });
}

// ── Play mode phase 3: the event log ──
// Every state-changing play action goes through ONE endpoint that applies the
// change and records it atomically; rolls persist as pure records. That buys
// undo (server reverses the latest recorded from/to), a who-did-what trail,
// and the end-of-session journal recap. Optimism is unchanged: the DOM
// updates first and reverts if the POST fails.

async function postEvent(kind, note, changes, priv = false) {
  return api(`characters/${id}/events`, jsonReq('POST', { kind, note, changes, ...(priv ? { private: true } : {}) }));
}

// Rolls are pure records: fire-and-forget, never blocking the table on a
// network hiccup, and skipped entirely for read-only visitors.
//
// A ROLL IS DELIBERATELY NOT QUEUED. It carries no state change, so there is
// nothing to replay and nothing to guard, and queueing every tap of an offline
// fight would fill the queue with commentary while the pools it exists for
// waited behind it.
//
// IT NO LONGER FAILS IN SILENCE, THOUGH, which is the part that was wrong.
// This was a bare console.warn - not a place a player looks - so a whole
// fight's rolls could be missing from the end-of-session recap with nothing on
// screen having said so. The count is shown beside the waiting changes now. It
// only ever grows within a session, on purpose: a roll that did not log is
// GONE, not pending, and clearing the notice when the network returned would
// hide exactly the loss it is there to report.
function persistRoll(note) {
  if (!C.canWrite) return;
  // A roll To the GM at the table is marked private in the log as well, so the
  // log shows it to this character's owner and the G.M. and nobody else.
  const priv = !!C.table?.seated && C.tableVis === 'gm';
  sendToTable(note);
  postEvent('roll', note, undefined, priv).catch((e) => {
    C.rollsNotLogged = (C.rollsNotLogged || 0) + 1;
    console.warn('roll not logged:', e.message);
    renderQueueState();
  });
}

function rollNote(r) {
  // A targetless d100 is a bare percentile, and it has no verdict. The em-dash
  // pass/fail is deliberately absent rather than guessed: endSession counts
  // `— pass` and `— fail` out of these notes, so a percentile that invented one
  // would put a verdict nobody rolled into the session recap. It still counts
  // as a roll there, which is what "of those with a target" already allows for.
  if (r.die === 100) {
    return r.target == null
      ? `${r.name}: ${r.roll} on d100`
      : `${r.name}: ${r.roll} vs ${r.target}% — ${r.ok ? 'pass' : 'fail'}`;
  }
  if (r.kind === 'damage') return `${r.name}: damage ${r.expr} = ${r.total}`;
  const vs = r.target ? ` vs ${r.target}+ — ${r.ok ? 'pass' : 'fail'}` : '';
  // After the verdict, so endSession's count of "— pass" / "— fail" reads the
  // same notes it always did.
  const nat = r.roll === 20 || r.roll === 1 ? ` · natural ${r.roll}` : '';
  return `${r.name}: d20 ${r.roll}${r.bonus ? (r.bonus > 0 ? '+' + r.bonus : r.bonus) : ''} = ${r.total}${vs}${nat}`;
}

// ---------- The Table ----------
//
// While this character is seated at an open table (apps/table/), every roll
// the sheet logs is ALSO sent there, as the SAME note rollNote() wrote -
// unchanged, because endSession counts "— pass" and "— fail" out of these
// notes and the table's feed should read what the log reads. The sheet goes on
// saving to the session log itself; the table route saves nothing, so the
// roll is never logged twice. Seated means a socket from this character's
// owner, on the table page, with this character chosen - the room decides.
C.table = null;          // { open, code, seated } once asked
C.tableVis = 'all';      // 'all' | 'gm' - who at the table sees this sheet's rolls

function checkTable() {
  if (!C.canWrite) return;
  // A G.M. reading a player's sheet gets a 404 here: only the owner is seated.
  api(`table/seat?character_id=${id}`).then(setTable).catch(() => setTable(null));
}

function sendToTable(note) {
  if (!C.table?.open) return;
  api('table/roll', jsonReq('POST', { character_id: Number(id), note, visibility: C.tableVis }))
    .then(setTable)
    .catch(() => { /* the log has it; a missed table roll is not a lost roll */ });
}

function setTable(t) {
  C.table = t && t.open ? { open: true, code: t.code, seated: !!t.seated } : null;
  const line = $('table-line');
  if (line) line.innerHTML = tableLineHtml();
  sticky.sizeSticky();
}

function toggleTableVis() {
  C.tableVis = C.tableVis === 'gm' ? 'all' : 'gm';
  setTable(C.table);
}

function tableLineHtml() {
  const t = C.table;
  if (!t) return '';
  const code = escHtml(t.code);
  if (!t.seated) {
    return `<span class="muted small">Table <strong>${code}</strong> is open ·
      <a href="/apps/table/?code=${code}" target="_blank" rel="noopener">sit down there</a> to send these rolls to it</span>`;
  }
  const who = C.tableVis === 'gm' ? 'the GM only' : 'everyone';
  return `<span class="small">At table <strong>${code}</strong> · rolls go to
    <button type="button" class="btn btn-sm" onclick="toggleTableVis()"
      aria-label="Rolls go to ${who} at the table. Change it.">${who}</button></span>`;
}

async function undoLast() {
  try {
    const res = await api(`characters/${id}/events/undo`, jsonReq('POST', {}));
    // Each form's pools back into its own copy - a Morphus hit undoes onto the
    // Morphus whichever form is showing now.
    applyChanges({ character: res.restored.character, second_form: res.restored.second_form }, null);
    // An armour or vessel hit, put back exactly (UI-AUDIT F40).
    if (res.restored.armor) {
      const { index, mdc_current: back } = res.restored.armor;
      if (C.data.armor?.[index]) { C.data.armor[index].mdc_current = back; paintArmorInput(index); }
    }
    if (res.restored.vehicle) {
      const { id: vid, location, mdc } = res.restored.vehicle;
      const v = (C.vehicles || []).find((x) => x.id === vid);
      if (v) {
        v.mdc_current ||= {};
        if (mdc == null) delete v.mdc_current[location]; else v.mdc_current[location] = mdc;
        paintVesselInput(vid, location);
      }
    }
    if (res.restored.armor || res.restored.vehicle) repaintHitTo();
    if (res.restored.item) {
      const it = C.items.find((x) => x.id === res.restored.item.id);
      if (it) {
        // The count's own column since migration 083; the notes only for an
        // ammo event written before it.
        if ('ammo_current' in res.restored.item) it.ammo_current = res.restored.item.ammo_current;
        if ('notes' in res.restored.item) it.notes = res.restored.item.notes;
        const cap = payloadCapacity(it.item_payload);
        const el = $('play-ammo-' + it.id);
        if (el && cap != null) el.textContent = `${currentAmmo(it, cap)}/${cap}`;
      }
    }
    recordRoll('undo', 'Undo', { note: `took back: ${res.undone.note || res.undone.kind}` });
  } catch (err) {
    recordRoll('undo', 'Undo', { note: err.message === 'Nothing to undo' ? 'nothing to undo' : 'failed: ' + err.message });
  }
}

// The session log: what the sheet recorded, as opposed to the journal, which
// is what a person wrote. Separate boxes because they are separate kinds of
// thing - one is a machine's account and cannot be edited, the other is prose
// and can.
//
// LOADED ON FIRST OPEN, not at render. The sheet already makes four requests
// before it can draw anything, and the log is the one thing most sessions
// never look at; paying for it every time to serve the times it is wanted is
// the wrong way round. <details ontoggle> is the whole mechanism.
//
// WHICH BOX it was loaded into, not whether: render() draws a new, closed box
// with the placeholder in it, and a yes/no outlived that. Opening the log
// after any redraw fetched nothing and showed "Opening this loads the log."
// until it was closed and opened a second time.
let logLoaded = null;
async function loadLog() {
  const d = $('log-details'), body = $('log-body');
  // Closing it forgets the load, so the next opening shows what has happened
  // since rather than the first fetch of the session.
  if (d && !d.open) { logLoaded = null; return; }
  if (!d || logLoaded === d || !body) return;
  logLoaded = d;
  body.innerHTML = '<p class="muted small">Loading…</p>';
  let events;
  try {
    events = (await api(`characters/${id}/events?limit=300`)).events;
  } catch (err) {
    // Left retryable: a failed load must not leave the box permanently empty.
    // Only its own box: after a redraw this answer belongs to one that is gone.
    if (logLoaded === d) logLoaded = null;
    body.innerHTML = `<p class="err small">Could not load: ${escHtml(err.message)}</p>`;
    return;
  }
  if (!events.length) {
    body.innerHTML = '<p class="muted small">Nothing recorded yet.</p>';
    return;
  }
  // Newest first, like the journal beside it.
  body.innerHTML = [...events].reverse().map((e) => {
    // D1 stores UTC as "YYYY-MM-DD HH:MM:SS"; shown in the reader's own time.
    const raw = String(e.created_at || '');
    const at = new Date(/[TZ]/.test(raw) ? raw : raw.replace(' ', 'T') + 'Z');
    const when = Number.isNaN(at.getTime()) ? raw
      : at.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    const note = e.payload?.note || e.kind;
    return `<div class="log-row${e.undone_at ? ' undone' : ''}">
      <span class="tag">${escHtml(e.kind)}</span>
      <span class="log-note">${escHtml(note)}</span>
      <span class="muted small log-when">${escHtml(when)}</span>
    </div>`;
  }).join('');
}

// The recap walks events since the last 'recap' marker, counts what happened,
// drops the next marker, and posts a journal entry. The entry is plain text a
// human can edit in the journal afterwards - the log summarises, it does not
// narrate.
async function endSession() {
  let events;
  try {
    events = (await api(`characters/${id}/events?limit=300`)).events;
  } catch (err) { flash('Could not load events: ' + err.message, true); return; }
  const lastRecap = [...events].reverse().find((e) => e.kind === 'recap');
  const session = events.filter((e) => (!lastRecap || e.id > lastRecap.id) && !e.undone_at && e.kind !== 'recap');
  if (!session.length) { flash('No play events since the last recap.'); return; }

  let damage = 0;
  const powers = {};
  let shots = 0, reloads = 0, rolls = 0, passes = 0, fails = 0, pools = 0;
  // Grants are listed rather than counted. "3 grants" says nothing a table
  // would want in a recap; the note already reads as a sentence.
  const grants = [];
  for (const e of session) {
    const note = e.payload?.note || '';
    if (e.kind === 'damage') { const m = note.match(/took (\d+)/); if (m) damage += +m[1]; }
    else if (e.kind === 'power') { const name = note.split(' −')[0] || note; powers[name] = (powers[name] || 0) + 1; }
    else if (e.kind === 'ammo') { if (/shot fired/.test(note)) shots++; else if (/reload/.test(note)) reloads++; }
    else if (e.kind === 'pool') pools++;
    // A gift to the party stash reads as a sentence too ("gave 2 × Arrows to
    // the party stash"), so it rides with the grants rather than as a count.
    else if (e.kind === 'grant' || e.kind === 'stash') grants.push(note);
    else if (e.kind === 'roll') { rolls++; if (/— pass/.test(note)) passes++; else if (/— fail/.test(note)) fails++; }
  }
  const lines = [`Play session: ${session.length} actions.`];
  if (damage) lines.push(`Damage taken: ${damage}.`);
  const powerNames = Object.entries(powers).map(([n, c]) => c > 1 ? `${n} ×${c}` : n);
  if (powerNames.length) lines.push(`Powers used: ${powerNames.join(', ')}.`);
  if (shots || reloads) lines.push(`Shots fired: ${shots}${reloads ? ` (${reloads} reload${reloads > 1 ? 's' : ''})` : ''}.`);
  if (pools) lines.push(`Pool adjustments: ${pools}.`);
  for (const g of grants) lines.push(g.charAt(0).toUpperCase() + g.slice(1) + '.');
  if (rolls) lines.push(`Rolls: ${rolls}${passes + fails ? ` (${passes} passed, ${fails} failed of those with a target)` : ''}.`);

  if (!(await confirmDialog(`Post this recap to the journal?\n\n${lines.join('\n')}`,
    { okLabel: 'Post it', cancelLabel: 'Not now' }))) return;
  // THE MARKER GOES FIRST (Nate, 2026-10-19). It used to follow the entry, so a
  // marker that failed left the entry standing and the next End session counted
  // the same events again: two identical recaps. Now a failed marker writes
  // nothing, and a retry is clean. The cost is the other order's failure: an
  // entry that fails after a good marker loses that one recap, and says so.
  try {
    await postEvent('recap', 'session recap posted');
  } catch (err) { flash('Recap failed: ' + err.message, true); return; }
  // A marked recap is the end of the fight as well as the session, whether or
  // not the entry below reaches the journal.
  resetMelee(C.meleeAttacks);
  try {
    await api('journal', jsonReq('POST', {
      character_id: Number(id), title: 'Session recap',
      session_date: new Date().toISOString().slice(0, 10), body: lines.join('\n'),
    }));
  } catch (err) {
    recordRoll('recap', 'Session recap', { note: 'not saved to the journal' });
    flash('The session was ended, but its recap was not saved to the journal: ' + err.message, true);
    return;
  }
  recordRoll('recap', 'Session recap', { note: 'posted to the journal' });
}


// ── Play mode phase 2: weapon cards ──
// An equipped catalog weapon becomes an attack card: strike roll, damage
// roll off the leading dice of the gear row's damage string, and an ammo
// counter when the payload states a capacity. The count is
// `character_items.ammo_current` (migration 083), NULL meaning full; the
// magazine size stays the gear row's payload. It lived in the row's NOTES as
// "ammo 7/10" until then, which made every shot a rewrite of the whole notes
// string - so a shot replayed from the offline queue overwrote whatever had
// been typed there in between. A play_events 'ammo' row records the count's
// from/to, which is what undo reads.

// The first dice expression in a damage string. Books write "1D6 (small),
// 2D6 (large)" and "2D6 M.D. single shot" - the leading dice roll, the full
// string displayed, the table adjudicates the rest.
function leadingDice(damage) {
  const m = String(damage || '').match(/\d+\s*d\s*\d+(?:\s*x\s*\d+)?(?:\s*[+-]\s*\d+)?/i);
  return m ? m[0].trim() : null;
}

// Capacity is the leading integer of the payload ("10 shot magazine" -> 10).
function payloadCapacity(payload) {
  const m = String(payload || '').match(/(\d+)/);
  return m ? parseInt(m[1], 10) : null;
}

// Current ammo: the stored count, else full. Clamped to the magazine, so a
// catalog correction that shrinks a payload cannot show 12/10.
function currentAmmo(it, cap) {
  return Number.isInteger(it.ammo_current) ? Math.min(Math.max(it.ammo_current, 0), cap) : cap;
}

// `item_slug`, NOT `item_id`. This read `it.item_id` from the day play mode
// shipped and that field has not existed since migration 046 dropped
// `character_items.item_id` (RETRO-AUDIT R21) - the GET selects
// `character_items.*` plus a set of `item_*` aliases, none of them `item_id`,
// so this returned undefined for every row and NO held item has ever become a
// weapon card. Nothing failed: the cards simply never appeared, which is the
// shape of bug a rename leaves behind.
//
// `item_slug` is the alias of `gear.slug` and is non-null exactly when the join
// resolved, which is the question this was always asking.
function isWeapon(it) {
  return it.item_slug && (it.item_damage != null || it.item_category === 'weapon');
}
// A class's trackable resources with every max_formula that CAN be resolved
// turned into a number, and every one that cannot left exactly as written.
//
// This happens here rather than in sheet-layout.js on purpose. That file reads
// no character state - it takes values and returns markup - and resolving a
// formula needs the character's attributes. Handing it rows that are already
// resolved keeps that property intact; the alternative was passing the
// character into the markup helper, which is the thing the file exists to
// avoid.
//
// Only formulas with no dice in them resolve; see fixedFormulaValue in dice.js
// for why rolling one at render time would move the character's capacity. The
// guard matches rollWeaponDamage's: dice.js is a module and this is a classic
// script, so diceRoll can genuinely be absent, and absent means show the
// formula - which is what the sheet did with all of them before.
function resolvedResources(list, attrs) {
  if (!Array.isArray(list)) return list;
  const fixed = globalThis.diceRoll && diceRoll.fixedFormulaValue;
  if (!fixed) return list;
  return list.map((r) => {
    if (!r || r.max != null || !r.max_formula) return r;
    const v = fixed(r.max_formula, attrs);
    return v == null ? r : { ...r, max: v };
  });
}

function rollWeaponDamage(name, expr) {
  const total = globalThis.diceRoll ? diceRoll.evalDice(expr) : null;
  if (total == null) return;
  recordRoll('damage', name, { expr, total, roll: total, die: null, target: null, ok: null });
}

async function writeAmmo(invId, next, cap, ammoNote) {
  const it = C.items.find((x) => x.id === invId);
  if (!it) return;
  // `from` is the count as shown (full when nothing is stored), and `cap`
  // rides along so a replay that lands on a count moved elsewhere can compose
  // onto it and clamp - see events.js on AN ITEM CHANGE IS AMMO.
  const stored = it.ammo_current;
  const change = { id: invId, ammo_current: { from: currentAmmo(it, cap), to: next, cap } };
  it.ammo_current = next;
  const el = $('play-ammo-' + invId);
  if (el) el.textContent = `${next}/${cap}`;
  try {
    await postEvent('ammo', ammoNote, { item: change });
  } catch (err) {
    // Shots fired offline are the case this exists for: without it the counter
    // snaps back to full while the player knows they emptied the magazine, and
    // firing them again means inventing a number. Queued as an ITEM change
    // carrying no pools; its replay composes onto the stored count rather than
    // overwriting it (queueChange says why that matters).
    if (err.status === undefined && await queueChange('ammo', ammoNote, {}, change)) {
      renderQueueState(err);
      return;
    }
    it.ammo_current = stored;
    if (el) el.textContent = `${currentAmmo(it, cap)}/${cap}`;
    flash('Failed: ' + err.message, true);
  }
}

function fireShot(invId, cap, name) {
  const it = C.items.find((x) => x.id === invId);
  if (!it) return;
  const cur = currentAmmo(it, cap);
  if (cur <= 0) { recordRoll('ammo', name, { note: 'empty - reload' }); return; }
  writeAmmo(invId, cur - 1, cap, `${name}: shot fired - ${cur - 1}/${cap} left`);
  recordRoll('ammo', name, { note: `shot fired - ${cur - 1}/${cap} left` });
}

function reloadAmmo(invId, cap, name) {
  writeAmmo(invId, cap, cap, `${name}: reloaded - ${cap}/${cap}`);
  recordRoll('ammo', name, { note: `reloaded - ${cap}/${cap}` });
}

function weaponCardsHtml(w) {
  const weapons = C.items.filter(isWeapon);
  if (!weapons.length) return '';
  const equipped = weapons.filter((it) => it.equipped);
  const carried = weapons.filter((it) => !it.equipped);
  const cards = equipped.map((it) => {
    const name = it.item_name || it.custom_name || '?';
    const safe = escJs(name);
    const dice = leadingDice(it.item_damage);
    const cap = payloadCapacity(it.item_payload);
    const ammo = cap != null ? currentAmmo(it, cap) : null;
    return `<div class="play-weapon">
      <div class="pw-head"><b>${escHtml(name)}</b>${it.item_slug ? codexLink('gear', it.item_slug, name) : ''}${it.qty > 1 ? ` <span class="muted small">×${it.qty}</span>` : ''}
        ${it.item_damage ? `<span class="muted small">${escHtml(it.item_damage)}</span>` : ''}</div>
      <div class="pw-btns">
        <button onclick="strikeWith(${it.id}, '${safe}')">🎯 Strike</button>
        ${dice ? `<button onclick="rollWeaponDamage('${safe}', '${escHtml(dice)}')">💥 ${escHtml(dice)}</button>` : ''}
        ${cap != null && w ? `<button onclick="fireShot(${it.id}, ${cap}, '${safe}')">🔫 <span id="play-ammo-${it.id}">${ammo}/${cap}</span></button>
        <button class="ghost" onclick="reloadAmmo(${it.id}, ${cap}, '${safe}')">↻</button>` : ''}
      </div>
      ${strikeChipsHtml(it.id)}
    </div>`;
  }).join('');
  // Drawn from here (UI-AUDIT F45). It used to say "equip on the sheet lens
  // for cards": out of play mode, find it in Gear, tick it, come back.
  const carriedLine = carried.length
    ? `<div class="pw-carried"><span class="muted small">Carried:</span>${carried.map((it) =>
      `<span class="pw-carry">${escHtml(it.item_name || it.custom_name)}${w
        ? ` <button type="button" class="btn btn-sm" onclick="drawWeapon(${it.id})">Draw</button>` : ''}</span>`).join('')}</div>`
    : '';
  return `<details class="play-sec" data-play-sec="weapons" ontoggle="rememberPlaySec(this)"${
    playSecOpen('weapons', true) ? ' open' : ''}><summary>Weapons</summary>${
    cards || '<p class="muted small">No equipped weapons.</p>'}${carriedLine}</details>`;
}

// ── Play mode: the fast path (UI-AUDIT F44, F45, F50) ──

// The Gear tab's own equip PATCH. The cards follow because every repaint of
// the inventory repaints them too (refreshInventory).
async function drawWeapon(rowId) {
  await patchItem(rowId, { equipped: true });
}

// ── A weapon's own strike bonuses (UI-AUDIT F41) ──
//
// Strike used to roll every weapon with the same unarmed number. The W.P. and
// situational bonuses were listed under "Conditional bonuses - these apply only
// in the situation named" and reached no roll. Each one that carries a strike
// value is a chip on each weapon card now: OFF by default, turned on by the
// player for the weapon in hand, and remembered per weapon on this device.
// Opt-in on every card, never automatic - which is what keeps "only in the
// situation named" true. Nothing maps a gear row to its W.P., and a guess would
// put a wrong bonus on a roll, so no chip is ever pre-lit.
const STRIKE_CHIPS_KEY = () => `cc-strike-chips-${id}`;
const strikeBonusKey = (b) => `${b.skill}|${b.applies_when}`;
const strikeRows = () => (C.weaponBonuses || []).filter((b) => Number(b.combat?.strike));
// The skill's name - and its condition too, when two strike bonuses come from
// the same skill. W.P. Sword carries +3 throwing a sword and +5 with a sword;
// labelled "Sword" and "Sword", only a tooltip told them apart, and a phone
// shows no tooltip.
const chipLabel = (b) => {
  const name = String(b.skill).replace(/^W\.P\. /, '');
  const shared = strikeRows().filter((x) => String(x.skill) === String(b.skill)).length > 1;
  return shared ? `${name} (${b.applies_when})` : name;
};

function strikeChipState() {
  try { return JSON.parse(localStorage.getItem(STRIKE_CHIPS_KEY())) || {}; } catch { return {}; }
}

function strikeChipsOn(itemId) {
  const on = new Set(strikeChipState()[itemId] || []);
  return strikeRows().filter((b) => on.has(strikeBonusKey(b)));
}

function strikeChipsHtml(itemId) {
  const rows = strikeRows();
  if (!rows.length) return '';
  const on = new Set(strikeChipsOn(itemId).map(strikeBonusKey));
  return `<div class="pw-chips">${rows.map((b) => {
    const lit = on.has(strikeBonusKey(b));
    const bi = C.weaponBonuses.indexOf(b);
    return `<button type="button" class="pw-chip${lit ? ' on' : ''}" aria-pressed="${lit}"
      title="${escHtml(`${b.skill} ${b.applies_when}`)}"
      onclick="toggleStrikeChip(${itemId}, ${bi}, this)">+${Number(b.combat.strike)} ${escHtml(chipLabel(b))}</button>`;
  }).join('')}</div>`;
}

// In place: the chip's own class and aria-pressed, no re-render - the Strike
// button reads the state when it is pressed, so nothing else needs to know.
function toggleStrikeChip(itemId, bi, el) {
  const b = C.weaponBonuses[bi];
  if (!b) return;
  const key = strikeBonusKey(b);
  const all = strikeChipState();
  const set = new Set(all[itemId] || []);
  if (set.has(key)) set.delete(key); else set.add(key);
  all[itemId] = [...set];
  try { localStorage.setItem(STRIKE_CHIPS_KEY(), JSON.stringify(all)); } catch { /* the chip still works for this visit */ }
  const lit = set.has(key);
  if (el) { el.classList.toggle('on', lit); el.setAttribute('aria-pressed', String(lit)); }
}

// The base strike plus whatever this weapon's lit chips add. The chips are named
// in the roll's label, so the bar says what the total was made of.
function strikeWith(itemId, name) {
  const lit = strikeChipsOn(itemId);
  const extra = lit.reduce((n, b) => n + Number(b.combat.strike), 0);
  const label = lit.length
    ? `${name} — strike (${lit.map((b) => `+${Number(b.combat.strike)} ${chipLabel(b)}`).join(', ')})`
    : `${name} — strike`;
  rollD20('attack', label, (Number(C.playStrike) || 0) + extra, null);
}

function repaintPlayWeapons() {
  // Not `box`: js/sheet-layout.js exports one, and the smoke test fails a
  // sheet.js that redefines any of its names.
  const holder = $('play-weapons');
  if (holder) holder.innerHTML = weaponCardsHtml(C.canWrite);
}

// Which play sections are open, remembered per device (F50) - the weapon cards
// pushed every tab down on a phone, open by default on every visit. A
// convenience rather than character data, the same standing as the rest rates.
const PLAY_SECS_KEY = 'cc-play-secs';
function playSecOpen(key, dflt) {
  try {
    const v = JSON.parse(localStorage.getItem(PLAY_SECS_KEY) || '{}')[key];
    return typeof v === 'boolean' ? v : dflt;
  } catch { return dflt; }
}
function rememberPlaySec(el) {
  try {
    const all = JSON.parse(localStorage.getItem(PLAY_SECS_KEY) || '{}');
    all[el.dataset.playSec] = el.open;
    localStorage.setItem(PLAY_SECS_KEY, JSON.stringify(all));
  } catch { /* private window, blocked storage: the default stands */ }
}

function toggleRollHistory() {
  C.showRollHist = !C.showRollHist;
  const bar = $('roll-line');
  if (bar) bar.innerHTML = rollBarHtml();
}

// Keys at the table (F44): play mode only, and never while a field has the
// focus, so typing a note cannot fire one. No modifier combinations - those
// belong to the browser and to screen readers.
const PLAY_KEYS = {
  d: () => C.canWrite && quickDamage(),
  u: () => C.canWrite && undoLast(),
  p: () => rollPercentile(),
  n: () => nextAttack(C.meleeAttacks),
  r: () => newRound(C.meleeAttacks),
  '?': () => document.body.classList.toggle('show-play-keys'),
};
document.addEventListener('keydown', (ev) => {
  if (!C.playMode || ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat) return;
  const t = ev.target;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) {
    // The one field that wants a key: Enter in the typed amount applies it.
    if (t.id === 'play-amt-custom' && ev.key === 'Enter') { ev.preventDefault(); if (C.canWrite) quickDamage(); }
    return;
  }
  const fn = PLAY_KEYS[ev.key.length === 1 ? ev.key.toLowerCase() : ''];
  if (fn) { ev.preventDefault(); fn(); }
});

// Any whole number above zero becomes the amount the chips set - for Damage and
// the steppers alike (F44). A 37-point hit was several presses and several
// events, and undo took back only one of them.
document.addEventListener('input', (ev) => {
  if (ev.target?.id !== 'play-amt-custom') return;
  const n = Math.trunc(Number(ev.target.value));
  if (n > 0) setPlayAmt(n, true);
});


// ── Play mode phase 4: melee round counter + rest ──
// The counter is table ephemera - a round in progress is not character data,
// so it never reaches the server. It IS kept in this tab's sessionStorage, so
// a reload mid-fight (a phone locking, a pull-to-refresh) comes back on the
// same round and attack; closing the tab, ⟲, or posting a session recap ends
// it. Per character, because two sheets in two tabs are two combatants.
// Attacks-per-melee comes from the derived combat block (base 2 + class
// bonuses + whatever a human typed).
//
// Rest applies rate x hours to each pool in ONE undoable event. The RATES
// ARE THE TABLE'S OWN, deliberately: the books' recovery pages are not yet
// in the rules audit, and this app does not ship an uncited number for a
// table to silently trust. Typed rates are remembered per character on the
// device (localStorage - a convenience, not character data). The day the
// recovery pages are audited, cited defaults land in js/rules.js and this
// comment changes.

const MELEE_KEY = () => `cc-play-melee-${id}`;

function meleeState() {
  if (!C.melee) {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem(MELEE_KEY())); } catch { /* blocked storage: start fresh */ }
    const ok = saved && Number.isInteger(saved.round) && Number.isInteger(saved.attack)
      && saved.round >= 1 && saved.attack >= 1;
    C.melee = ok ? { round: saved.round, attack: saved.attack } : { round: 1, attack: 1 };
  }
  return C.melee;
}

function saveMelee() {
  try { sessionStorage.setItem(MELEE_KEY(), JSON.stringify(C.melee)); } catch { /* the count still works for this visit */ }
}

// ONE ROLL CONTROL, used by every rollable row on the sheet.
//
// Play mode used to be a second render path that drew the same skills, saves
// and combat bonuses again as .play-roll buttons. It is a MODE now: the sheet
// renders once, and these buttons sit beside the numbers, hidden until
// body.play-mode shows them. The rows themselves stay tables and field divs,
// which is what keeps print unchanged - a row that BECAME a button would have
// vanished from paper, because the print block hides every button outright.
//
// Not gated on `w`: rolling changes nothing, and a read-only viewer at the
// table rolls their own dice. The old play path did not gate it either.
//
// EVERY ARGUMENT IS COERCED HERE, the target included. A save's target is the
// typed "vs Psionics - roll" override, which is stored as whatever was typed,
// and it used to be written into the handler as it stood: a value of
// `0);somethingElse(` ran as script for everyone who opened the sheet. A
// target is a whole number or it is absent, so that is all this will write.
function rollTarget(v) {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
}

function rollBtn(r) {
  const safe = escJs(String(r.name));
  const call = r.pct != null
    ? `rollSkill('${safe}', ${Number(r.pct) || 0})`
    : `rollD20('${escJs(String(r.kind))}', '${safe}', ${Number(r.bonus) || 0}, ${rollTarget(r.target)})`;
  return `<button type="button" class="roll-btn noprint"
    aria-label="Roll ${escHtml(String(r.name))}" onclick="${call}">🎲</button>`;
}

// Everything play mode adds to the sheet: the amount strip, the melee counter,
// the weapon cards and the rest panel. Rendered ALWAYS and shown by CSS, so
// switching modes is a class flip rather than a re-render - which is what lets
// togglePlay stop rebuilding the page and stop eating a half-typed note, the
// same reason pickTab toggles classes instead of re-rendering.
// WHAT YOU PRESS REPEATEDLY, IN THE ONE PLACE THAT NEVER SCROLLS AWAY.
//
// Measured on the Gear tab at 375 wide, 2,873px of page: Damage was off screen
// by the halfway mark and the amount chips by the bottom, while the fixed strip
// at the bottom - the only band a thumb can always reach - held a read-only
// roll result and NOTHING pressable. So the thumb zone was spent on the one
// thing you cannot press, and the thing you press most was 1,000px away.
//
// These MOVED into the bar rather than being copied into it. Two copies of the
// amount chips would be two places to keep in step, which is the drift this app
// has already paid for twice - the save list that diverged between the sheet
// and play mode, and the two pool widgets. There is one Damage button.
//
// `hitToHtml()` comes with it, because UI-AUDIT F40 put where-the-hit-lands
// BESIDE Damage deliberately, and leaving it behind would undo that. It renders
// nothing at all for a character with no armour or vessel, which is most.
//
// What stays up top: End session (once a session), and the round row, which is
// mostly the STATUS "Round 1 - attack 1 of 2" and is read rather than pressed.
// THE PERCENTILE IS NOT GATED ON WRITE ACCESS, and that is inherited rather
// than decided here. The row it used to live in carried the reason: the amount
// strip is arithmetic against this character's pools and needs write access; a
// roll changes nothing, and "a read-only viewer at the table rolls their own
// dice" - the same argument that leaves .roll-btn ungated. It moved into this
// bar and it kept that, so the group above it is what `w` gates, not the bar.
function playActionsHtml(w) {
  const amts = [1, 5, 10, 20].map((n) =>
    `<button data-amt="${n}" class="${n === C.playAmt ? 'on' : ''}" onclick="setPlayAmt(${n})">${n}</button>`).join('');
  const typed = [1, 5, 10, 20].includes(C.playAmt) ? '' : C.playAmt;
  const damage = w
    ? `<span class="muted small">Amount</span>${amts}
      <input type="number" id="play-amt-custom" class="play-amt-custom" min="1" inputmode="numeric"
        value="${typed}" placeholder="#" aria-label="Any other amount; Enter applies Damage">
      ${hitToHtml()}
      <button class="dmg" onclick="quickDamage()">💥 Damage</button>
      <button onclick="undoLast()" aria-label="Undo the last change" title="Undo the last change">↶</button>`
    : '';
  return `<div id="play-actions">
    <div class="play-amt">${damage}
      <button type="button" id="roll-mod" class="${C.rollMod ? 'on' : ''}" onclick="setRollMod()"
        aria-label="Set a modifier for the next roll" title="Modifier for the next roll">${
        C.rollMod ? `${C.rollMod > 0 ? '+' : ''}${C.rollMod}` : '±'}</button>
      <button type="button" class="pct" onclick="rollPercentile()" aria-label="Roll a bare percentile, d100"
        title="Percentile (d100)">🎲 d100</button>
    </div>
  </div>`;
}

function playControlsHtml(w, combat) {
  // What the keys and a redrawn weapon section need, without a render (F44/F45).
  C.meleeAttacks = Number(combat.attacks) || 0;
  C.playStrike = Number(combat.strike) || 0;
  return `<div id="play-controls" class="noprint">
    ${w ? `<div class="play-amt play-amt-session">
      <button onclick="endSession()">✎ End session</button></div>` : ''}
    <div class="play-melee">
      ${/* Escaped HERE and not in meleeLabel: the three buttons below set the
            same label through textContent, which wants the text as it is. A
            typed attacks-per-melee is free text and reached this as markup. */''}
      <span id="play-melee-label">${escHtml(meleeLabel(combat.attacks))}</span>
      <span>
        <button onclick="nextAttack(${Number(combat.attacks) || 0})">Next attack</button>
        <button onclick="newRound(${Number(combat.attacks) || 0})">New round</button>
        <button class="ghost" onclick="resetMelee(${Number(combat.attacks) || 0})">⟲</button>
      </span>
    </div>
    ${/* A game with a no-style schedule (Dead Reign p.176) also gives the
          round non-combat actions: driving, hiding, locking a door. Read,
          not tracked, as the attacks above are. */
      combat.non_combat_actions != null ? `<p class="muted small play-noncombat">Plus
      ${escHtml(String(combat.non_combat_actions))} non-combat melee action${
        Number(combat.non_combat_actions) === 1 ? '' : 's'} per round.</p>` : ''}
    <p class="muted small play-keys">Keys: <kbd>D</kbd> damage · <kbd>U</kbd> undo ·
      <kbd>P</kbd> percentile · <kbd>N</kbd> next attack · <kbd>R</kbd> new round · <kbd>?</kbd> this list</p>
    <div id="play-weapons">${weaponCardsHtml(w)}</div>
    ${w ? restPanelHtml() : ''}
  </div>`;
}
function meleeLabel(attacksPer) {
  const m = meleeState();
  return `Round ${m.round} — attack ${m.attack} of ${attacksPer || '?'}`;
}

function nextAttack(attacksPer) {
  const m = meleeState();
  if (attacksPer && m.attack >= attacksPer) { m.attack = 1; m.round += 1; }
  else m.attack += 1;
  saveMelee();
  const el = $('play-melee-label');
  if (el) el.textContent = meleeLabel(attacksPer);
}

function newRound(attacksPer) {
  const m = meleeState();
  m.round += 1; m.attack = 1;
  saveMelee();
  const el = $('play-melee-label');
  if (el) el.textContent = meleeLabel(attacksPer);
}

function resetMelee(attacksPer) {
  C.melee = { round: 1, attack: 1 };
  try { sessionStorage.removeItem(MELEE_KEY()); } catch { /* nothing was kept */ }
  const el = $('play-melee-label');
  if (el) el.textContent = meleeLabel(attacksPer);
}

// ── rest ──
const REST_KEY = () => `cc-play-rest-${id}`;

function restPrefs() {
  try { return JSON.parse(localStorage.getItem(REST_KEY())) || {}; } catch { return {}; }
}

function saveRestPrefs(p) {
  try { localStorage.setItem(REST_KEY(), JSON.stringify(p)); } catch {}
}

// Recovery = rate x hours per pool, clamped to the pool's max (recovering
// past full is not recovery; the steppers still allow over-max by hand).
//
// THE ACTIVE FORM'S POOLS (Nightbane follow-up 5): `pd` is poolData(), so a
// Morphus rests its own S.D.C. and hit points up to its own maxima, and the
// shared P.P.E. and I.S.P. are what they always were.
function restPreview() {
  const hours = Math.max(0, Number($('rest-hours')?.value) || 0);
  const out = [];
  const pd = poolData();
  for (const [key, label] of POOLS) {
    if (pd[key + '_max'] == null) continue;
    const rate = Math.max(0, Number($(`rest-rate-${key}`)?.value) || 0);
    const cur = pd[key + '_current'] ?? 0;
    // The EFFECTIVE maximum: P.P.E. burned out of the base for good cannot be
    // rested back. Reading the rolled ppe_max here would preview recovery past
    // what the character can hold, and the server would then clamp it away.
    const max = poolMax(pd, key);
    const gain = derive.restGain(cur, max, rate, hours);
    out.push({ key, label, rate, cur, gain });
  }
  return { hours, pools: out };
}

function updateRestPreview() {
  const { hours, pools } = restPreview();
  const el = $('rest-preview');
  if (!el) return;
  const parts = pools.filter((p) => p.gain > 0).map((p) => `${p.label} +${p.gain}`);
  el.textContent = hours && parts.length ? parts.join(' · ') : 'nothing to recover';
  saveRestPrefs({ hours, rates: Object.fromEntries(pools.map((p) => [p.key, p.rate])) });
}

async function applyRest() {
  const { hours, pools } = restPreview();
  // What the rest gives, out of pools holding `cur` - asked again on the
  // server's numbers if they turn out not to be the ones on screen. Only the
  // pools this rest set out to recover, at the hours and rates it was pressed
  // with.
  const resting = pools.filter((p) => p.gain > 0);
  const recover = (pd) => {
    const patch = {}, applied = [];
    for (const p of resting) {
      const cur = pd[p.key + '_current'] ?? 0;
      const gain = derive.restGain(cur, poolMax(pd, p.key), p.rate, hours);
      if (gain <= 0) continue;
      patch[p.key + '_current'] = cur + gain;
      applied.push(`${p.label} +${gain}`);
    }
    return { patch, note: applied.length ? `rested ${hours}h: ${applied.join(', ')}` : '' };
  };
  const nothing = () => recordRoll('rest', 'Rest', { note: 'nothing to recover' });
  const { patch, note } = recover(poolData());
  if (!note) { nothing(); return; }
  // Each pool back to where it came from: the active form's S.D.C. and hit
  // points, and the character's own P.P.E. and I.S.P., in ONE event.
  const changes = derive.playChanges(C.data, C.secondForm, patch);
  // A rest recovers P.P.E. and I.S.P. as well as H.P., so it can bring a ⚡
  // button back to life - applyChanges re-syncs them.
  const guard = guardable(C.data, C.secondForm, changes);
  applyChanges(changes, 'to');
  // Rest is several pools at once, which is the shape a queue entry already
  // takes, so it is refused, queued and guarded exactly as Damage is.
  const stood = await sendInTurn(() => sendPoolChange('pool', note, changes, guard, recover));
  if (stood === null) return;
  if (!stood) { nothing(); return; }
  recordRoll('rest', `Rested ${hours}h`, { note: stood.slice(stood.indexOf(': ') + 2) });
}

function restPanelHtml() {
  const prefs = restPrefs();
  // The campaign's rates win when its G.M. has set them (UI-AUDIT F52); the
  // device's typed rates are the fallback, as they were the whole story before.
  const fromCampaign = C.data.campaign_rest_rates && Object.keys(C.data.campaign_rest_rates).length
    ? C.data.campaign_rest_rates : null;
  const rates = fromCampaign || prefs.rates || {};
  const rows = POOLS.filter(([key]) => C.data[key + '_max'] != null).map(([key, label]) =>
    `<label class="rest-row"><span>${label} per hour</span>
      <input type="number" min="0" id="rest-rate-${key}" value="${rates[key] ?? ''}" placeholder="0" oninput="updateRestPreview()"></label>`).join('');
  return `<details class="play-sec" data-play-sec="rest" ontoggle="rememberPlaySec(this)"${
    playSecOpen('rest', false) ? ' open' : ''}><summary>Rest &amp; recovery</summary>
    <p class="muted small">${fromCampaign
      ? "Your G.M. set this campaign's rates, so they are filled in here; change one and it applies to this rest."
      : "Your table's rates — the books' recovery pages are not yet in the rules audit, so nothing here ships a number for you. Set a per-hour rate per pool (for a per-day rule, divide or set hours to the days)."}
    Applied as one undoable event, clamped at each pool's max.</p>
    <label class="rest-row"><span>Hours rested</span>
      <input type="number" min="0" id="rest-hours" value="${prefs.hours ?? 8}" oninput="updateRestPreview()"></label>
    ${rows}
    <div class="rest-apply"><span id="rest-preview" class="muted small"></span>
      <button class="btn btn-sm" onclick="applyRest()">🛏 Rest</button></div>
  </details>`;
}


// The first id is 'vitals' and its label reads **Core**, and that mismatch is
// deliberate. The five pools moved to the sticky strip, so the tab holds
// attributes, combat, saves and XP and not one vital - but the id is what
// localStorage['sheet-tab-<id>'] holds and what a pasted #vitals link asks for,
// so renaming it would strand every saved tab and every link already sent.
// The label is the part a player reads; the id is the part they saved.
const TAB_IDS = ['vitals', 'skills', 'powers', 'gear', 'bio', 'notes'];

// One label per id, read by the tab strip. The panels carry no heading of their
// own; the note below says why.
const TAB_LABEL = { vitals: 'Core', skills: 'Skills', powers: 'Powers',
                    gear: 'Gear', bio: 'Bio', notes: 'Notes' };

// THE OUTLINE THIS PAGE WAS MISSING IS NOT HERE, and the first attempt put it
// here. A heading per PANEL is the obvious shape and it is wrong on this page:
// stackColumns redistributes every box into three column stacks by how often
// it is looked up, so a panel is not a band across the page - it is a run of
// boxes inside one column - and an <h2> added to a panel has no data-col, is
// collected as a STRAY, and lands filed under column b with a console warning
// per section. Measured: seven .tabpanel nodes became ten and the page grew
// 568px. The heading belongs on the BOX, which is a real place, already has a
// title, and is where sheet-layout.js now writes it.

// THE CONDITION THAT DECIDES WHICH OF TWO THINGS THE STRIP IS, and it is a
// copy - styles.css carries the same string, and the two must stay identical
// or the strip and the panels disagree about which layout is on. That pairing
// is what the stylesheet's own comment warns about; the smoke suite pins the
// two strings equal so the copy cannot drift silently.
//
// MATCHES: a phone, or any touch screen at any width. One panel at a time and
//          the strip is a tablist - the behaviour that has always been here.
// DOES NOT MATCH: a mouse on a wide screen. Every panel is visible and the
//          strip is NAVIGATION - pressing one scrolls to it and hides nothing.
const TAB_MODE = '(max-width: 820px), (pointer: coarse)';
const tabModeMq = window.matchMedia(TAB_MODE);
const inTabMode = () => tabModeMq.matches;

// The hash wins over the stored tab, so a link ending #gear opens on gear.
function readTab() {
  const h = location.hash.slice(1);
  if (TAB_IDS.includes(h)) return h;
  try {
    const saved = localStorage.getItem('sheet-tab-' + id);
    if (TAB_IDS.includes(saved)) return saved;
  } catch { /* storage can be blocked; the default is fine */ }
  return 'vitals';
}

// Switching tabs toggles classes rather than re-rendering. A re-render rebuilds
// every input on the sheet, and the one thing a tab press must never cost a
// player is a half-typed note.
function pickTab(tab) {
  if (!TAB_IDS.includes(tab)) return;
  // In navigation mode the panels are all on screen already, so switching one
  // on would hide the other five - which is the layout the stylesheet's tab
  // block exists to keep off a laptop. Scroll instead and change nothing.
  if (!inTabMode()) { gotoSection(tab); return; }
  C.tab = tab;
  try { localStorage.setItem('sheet-tab-' + id, tab); } catch { /* see readTab */ }
  history.replaceState(null, '', '#' + tab);
  for (const el of document.querySelectorAll('.tabpanel')) {
    el.classList.toggle('on', el.dataset.tab === tab);
  }
  for (const el of document.querySelectorAll('.tabbar .tab')) {
    const on = el.dataset.tab === tab;
    el.classList.toggle('on', on);
    el.setAttribute('aria-selected', String(on));
  }
  // The roving tabindex follows the selection, so Tab from the strip goes into
  // the panel just opened rather than along the other five buttons.
  wireTabs();
  window.scrollTo({ top: 0 });
}

// THE TABS PATTERN IS js/tabs.js's, not this file's: ids, aria-controls,
// role="tabpanel", the roving tabindex and the arrow, Home and End keys. Before
// it, a tab here could be clicked but not reached by arrow - ArrowRight on a
// focused tab did nothing. Wired in tab mode, taken off in nav mode, for the
// reason syncStripMode gives below.
function wireTabs() {
  const nav = document.querySelector('.tabbar');
  if (!nav || !globalThis.tabs) return;
  const opts = {
    prefix: 'sheet',
    tabs: [...nav.querySelectorAll('.tab')],
    key: (el) => el.dataset.tab,
    // Every slice: stackColumns can split one panel across two columns.
    panel: (tab) => [...document.querySelectorAll(`.tabpanel[data-tab="${tab}"]`)],
    selected: (tab) => tab === C.tab,
    select: pickTab,
  };
  if (inTabMode()) globalThis.tabs.wire(nav, opts); else globalThis.tabs.unwire(nav, opts);
}

// ─── THE STRIP AS NAVIGATION (P5a) ───
//
// Aelric at level 12 is 3,687px at 1440x900 - four screens - and the document
// carried three headings, so a mouse had no way to reach Spells but the wheel.
// The fix is not to hide panels on a laptop; it is to give the page an outline
// and a way to jump down it. Nothing is hidden and nothing is lost by pressing.
//
// `scroll-margin-top` on the panel does the arithmetic, from --header-h and
// --sticky-h, so the heading lands below the pools rather than under them -
// and because it is CSS rather than a number passed to scrollIntoView, the
// same offset applies to a pasted #gear link and to keyboard focus.
// THE TARGET IS THE FIRST BOX, NEVER THE SLICE, and that is not a preference.
// `.tabpanel { display: contents; }` is what dissolves the panels in this mode,
// and an element with `display: contents` GENERATES NO BOX: its
// getBoundingClientRect is 0,0,0,0, scrollIntoView does nothing, a
// scroll-margin-top on it does nothing, and an IntersectionObserver watching it
// never fires. The first version of this aimed at the slice and measured
// exactly that - every press "scrolled" to 0 and the panel sat 486px behind
// the sticky header. A box is a real element with a real position.
const sectionTarget = (tab) =>
  document.querySelector(`.tabpanel[data-tab="${tab}"] > .box`)
  || document.querySelector(`.tabpanel[data-tab="${tab}"] .box`);

function gotoSection(tab) {
  const target = sectionTarget(tab);
  if (!target) return;
  history.replaceState(null, '', '#' + tab);
  target.scrollIntoView({ block: 'start',
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  // Focus follows the scroll, or the next Tab press starts again from the top
  // of the document. The box takes it, so what a screen reader reads on
  // arrival is that box's heading - the one sheet-layout.js just made real.
  target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}

// NOTHING IS LIT IN THIS MODE, AND THAT IS THE HONEST ANSWER RATHER THAN A
// MISSING FEATURE. The obvious companion to a section nav is a scroll-spy
// marking where you are - it was built, and measuring it is what killed it:
// stackColumns puts Attributes in column a and Class Skills in column b, SIDE
// BY SIDE at the same height, so at any scroll position two or three sections
// are equally "current" and whichever the observer reported first won. Pressing
// Skills lit Core, on the page, because both were in the band.
//
// A three-column stack has no single current section to name, so the strip
// names none: it is navigation, and its feedback is that the page moved. If
// this layout ever becomes one column at this width, a spy starts meaning
// something and belongs here.

// The strip is a tablist in one mode and a nav in the other, and the roles have
// to say so: `role="tab"` on a control that scrolls promises a panel swap that
// never comes, and aria-selected on it is a lie about state. Re-applied on
// every render and whenever the query flips, because a laptop with a touch
// screen can cross it without a reload.
function syncStripMode() {
  const nav = document.querySelector('.tabbar');
  if (!nav) return;
  const tabs = inTabMode();
  nav.classList.toggle('tabbar-sections', !tabs);
  nav.setAttribute('aria-label', tabs ? 'Sheet sections' : 'Jump to a section');
  if (tabs) nav.setAttribute('role', 'tablist'); else nav.removeAttribute('role');
  for (const el of document.querySelectorAll('.tabbar .tab')) {
    if (tabs) {
      el.setAttribute('role', 'tab');
      el.setAttribute('aria-selected', String(el.dataset.tab === C.tab));
      el.removeAttribute('aria-current');
    } else {
      el.removeAttribute('role');
      el.removeAttribute('aria-selected');
    }
  }
  // And the rest of the pattern on or off with them: ids, aria-controls, the
  // panels' role, the roving tabindex. Off in nav mode, so every button is an
  // ordinary Tab stop again and the arrow keys do nothing.
  wireTabs();
  // RE-MEASURE, and the order is the whole point. The strip lives INSIDE the
  // sticky block, so showing it makes that block taller - and sizeSticky ran
  // before this did. Measured at 1440x900: --sticky-h was 185px against a real
  // sticky bottom of 345, so every press landed its box 57px BEHIND the header
  // it was supposed to clear.
  sticky.sizeSticky();
}

tabModeMq.addEventListener('change', syncStripMode);

// Changing only the hash is a same-document navigation - no reload, so without
// this a pasted or hand-edited '#gear' would leave the sheet on whatever tab it
// was already showing. pickTab uses replaceState rather than pushState, so Back
// still leaves the sheet for the character list instead of walking tab history.
// Queued changes go out when the network returns. A tab reopened after a
// drop has a queue and no 'online' event coming, so load() flushes too.
window.addEventListener('online', () => { flushQueue(); });

window.addEventListener('hashchange', () => {
  const tab = location.hash.slice(1);
  if (TAB_IDS.includes(tab) && tab !== C.tab) pickTab(tab);
});

// ONE RENDER PATH. There used to be two - this, and renderPlay() drawing the
// same skills, saves and combat bonuses again in a 720px single column. Play
// mode is a MODE on this sheet now: the steppers, the roll controls, the
// control strip and the roll bar are all in the markup below, and
// body.play-mode is what shows them.
//
// The sheet earned that. Play mode existed because the sheet did not work on a
// phone; it has sticky vitals, tabs below 820px and 44px targets throughout,
// so the second layout was answering a question that had stopped being asked.
function render() {
  const drafts = heldDrafts();
  holdTypedEdits();
  syncPlayChrome();
  const c = C.data, w = C.canWrite;
  if (!C.tab) C.tab = readTab();
  const skills = Array.isArray(c.skills) ? c.skills : [];
  const powers = Array.isArray(c.powers) ? c.powers : [];
  // Within a box the language families read as one block: every "Language: X"
  // and "Literacy: X" gathers at the position of the first one, alphabetized
  // inside the run — which puts the spoken ones before the written ones — while
  // everything else keeps its stored order, because class skills mirror the
  // book's O.C.C. list and re-sorting the whole box would lose that.
  //
  // READ OFF globalThis, AND SURVIVABLE WITHOUT. The rules arrive by a module
  // tag, which runs after this file and whenever its own request comes back;
  // the character's can come back first, or the module's not at all. Read as a
  // bare name that was a ReferenceError inside render() and a page stuck on
  // "Loading sheet". Without the rules the skills are listed as stored.
  const clusterLanguages = (list) => {
    const rules = globalThis.langSkills;
    if (!rules) return list;
    const langs = list.filter((s) => rules.isFamilyName(s.name))
      .sort((a, b) => a.name.localeCompare(b.name));
    if (langs.length < 2) return list;
    let placed = false;
    return list.flatMap((s) => {
      if (!rules.isFamilyName(s.name)) return [s];
      if (placed) return [];
      placed = true;
      return langs;
    });
  };
  const byType = (t) => clusterLanguages(skills.filter((s) => s.type === t));

  // Skills carry +%/Lvl and % columns, as on the printed sheet.
  //
  // A REAL <table> WITH A REAL <thead>, and that is the whole point of it.
  // This was three divs on a CSS grid, which reads as a table and prints like
  // a list: `display: table-header-group` is what repeats a header across
  // printed pages and it has nothing to attach to on a <div>. Proved on a
  // headless render (UI-AUDIT F17/F29) - a Class Skills list padded to 70
  // entries ran onto a second page that began mid-list with no column
  // headings, while the equipment table two boxes down repeated its own
  // correctly, because it was already a table.
  //
  // The note is its own <tr> rather than a fourth cell. On the grid it was
  // `grid-column: 1 / -1`, a second line spanning the full width; a table row
  // cannot hold a cell that wraps underneath its siblings, so it takes a row
  // of its own with colspan. The dotted rule then belongs to whichever of the
  // two is last, which the stylesheet handles with :has().
  const skillBox = (title, list) => box(title, list.length ? `
    <table class="skill-table">
      <thead><tr class="skill-head">
        <th>Skill</th><th class="num">+%/Lvl</th><th class="num">%</th>
      </tr></thead>
      <tbody>${list.map((s) => `<tr class="skill-row">
        <td>${escHtml(s.name)}${codexLink('skills', s.name, s.name)}${s.iq_bonus ? ` <span class="note-inline" title="Includes a one-time +${escHtml(s.iq_bonus)}% from I.Q.">+${escHtml(s.iq_bonus)} I.Q.</span>` : ''}${s.ppe_bonus ? ` <span class="note-inline" title="Includes +${escHtml(s.ppe_bonus)}% bought with P.P.E. at creation">+${escHtml(s.ppe_bonus)} P.P.E.</span>` : ''}</td>
        <td class="num">${s.per_level ? '+' + escHtml(s.per_level) : '—'}</td>
        <td class="num pct">${s.pct ? escHtml(s.pct) + '%' : '—'}${s.pct ? rollBtn({ name: s.name, pct: s.pct }) : ''}</td>
      </tr>${s.note ? `<tr class="skill-note"><td colspan="3">
        <span class="note">↳ ${escHtml(s.note)}</span></td></tr>` : ''}`).join('')}</tbody>
    </table>` : '<p class="muted small">None.</p>');

  // stepper: true unconditionally. There is one render now, so the steppers
  // have to be IN it; styles.css shows them only under body.play-mode, which
  // is what poolCard's own comment already promised - "CSS still gates it on
  // body.play-mode, so a sheet-mode render cannot leak steppers".
  //
  // poolData() is `c` itself unless a second form is showing, when its own
  // S.D.C. and hit points stand in for the first form's (F74).
  const F = C.secondForm;
  const inSecond = formOn();
  const pd = poolData();
  const vitals = SHEET_POOLS.map(([key, label]) =>
    poolCard(key, label, pd[key + '_current'], poolMax(pd, key), w, true,
      key === 'chi' ? chiCardExtra(pd) : undefined)).join('');

  // THE FORM TOGGLE (BOOK-INGEST-AUDIT F74, Nate's answer 1 in survey D5): one
  // sheet, and a switch that redraws attributes, pools, Horror Factor, speed and
  // bonuses for the form chosen. Only for a class that states `second_form`.
  // The two values handed to setForm are literals, never data, so nothing here
  // needs escJs; the names are data and go through escHtml.
  const formToggle = !F ? '' : `<div class="form-toggle" role="group" aria-label="Form">
    ${[['first', F.first_name], ['second', F.name]].map(([k, label]) =>
      `<button type="button" class="form-btn noprint${F.active === k ? ' on' : ''}" aria-pressed="${F.active === k}"
         onclick="setForm('${k}')">${escHtml(label || k)}</button>`).join('')}
    <b class="print-only">${escHtml((inSecond ? F.name : F.first_name) || '')}</b>
  </div>`;

  // A Horror Factor the character PROJECTS - BOOK-INGEST-AUDIT F75. It rides
  // BESIDE the vitals strip and is deliberately NOT a member of POOLS: it has
  // no current/max pair, no stepper and no rest-recovery rate, and POOLS is
  // read by the rest preview, the rest panel and SHEET_POOLS (the pool cards and
  // autosave), which would each have to special-case it.
  //
  // It borrows the `vital` shell so it sits in the strip, and carries no bar
  // and no `--tone`: there is no fraction to paint. `poolCard` is not reused
  // because every one of its arguments past the label is a current/max pair.
  //
  // PRINTED AS GIVEN. The value is a number or the phrase the book prints -
  // `10+1D4`, `8 on foot and 15 on a flying mount`, `none if pretending to be
  // human` - so there is nothing to compute and nothing is rolled. This is the
  // one a character IMPOSES; the save against someone else's is a SAVE_FIELDS
  // row at the top of this file, and the two never meet.
  //
  // THE SECOND FORM'S IS A NUMBER, folded from its base, its results and its
  // cap (js/second-form.js), and it replaces the class's printed phrase while
  // that form shows - a Nightbane's Facade projects none.
  const hfParts = inSecond ? F.horror_factor_parts || {} : null;
  const hf = inSecond ? F.horror_factor : C.cls?.horror_factor;
  const hfTitle = !inSecond ? 'A Horror Factor this character imposes on others'
    : `${F.name}: ${hfParts.set != null ? `set to ${hfParts.set} by a result` : `base ${hfParts.base ?? 0}`}`
      + `${hfParts.added ? `, +${hfParts.added} from results` : ''}${hfParts.max != null ? `, at most ${hfParts.max}` : ''}`;
  const horrorCard = (hf === null || hf === undefined || String(hf).trim() === '')
    ? ''
    : `<div class="vital hf" title="${escHtml(hfTitle)}">
    <div class="lbl">Horror Factor</div>
    <div class="val"><b>${escHtml(String(hf))}</b></div>
  </div>`;

  // Display order: spells first, by level then name; psionics after, by
  // category (Healing/Physical/Sensitive/Super — alphabetical IS the book
  // order) then name. Unleveled spells and uncategorized psionics sink to the
  // end of their half. Each entry keeps its original index because usePower()
  // indexes C.data.powers, which stays in stored order — sorting the stored
  // array would make the use button deduct the wrong power.
  // EVERY KIND BY NAME (KIND_ORDER). What this replaces asked `type === 'spell'` and
  // treated everything else as psionic, so a Heroes Unlimited super ability
  // sorted among the psionics and printed under a Psionics heading with an
  // I.S.P. column it has no cost for. Ordered rather than tested: spells first
  // by level, then psionics by category, then super abilities by tier, then
  // the rest in KIND_ORDER.
  const KIND_ORDER = { spell: 0, psionic: 1, super: 2, talent: 3, martial_art: 4 };
  // NAMED, not left to the trailing 'psionic'. That fallback is what would
  // have filed a Talent among the psionics under an I.S.P. column it does not
  // spend - the exact failure the comment above records for super abilities.
  const kindOf = (x) => (x.type === 'spell' ? 'spell' : x.type === 'super' ? 'super'
    : x.type === 'talent' ? 'talent' : x.type === 'martial_art' ? 'martial_art' : 'psionic');
  // A held spell's TRADITION, read off the catalog the sheet already loaded -
  // the stored power carries none (BOOK-INGEST-AUDIT F123). A spell the catalog
  // no longer names by that spelling has none, and stays under "Spells".
  const tradOf = (p) => (p.type === 'spell' ? spellTradition(p.name) : '');
  const powerView = powers.map((p, i) => ({ p, i })).sort((a, b) => {
    const A = a.p, B = b.p;
    const ka = kindOf(A), kb = kindOf(B);
    if (ka !== kb) return KIND_ORDER[ka] - KIND_ORDER[kb];
    if (ka === 'spell') {
      // General invocations first, then each tradition together, so a
      // heading's rows are contiguous and it prints once.
      const byTradition = SpellTraditions.heldOrder(tradOf(A), tradOf(B));
      if (byTradition) return byTradition;
      const la = A.level ?? Infinity, lb = B.level ?? Infinity;
      if (la !== lb) return la - lb;
    } else if (ka === 'martial_art') {
      // Under the form each is listed with (N&S p82-85), the granted ones first.
      const fa = A.form || '', fb = B.form || '';
      if (fa !== fb) return fa ? (fb ? fa.localeCompare(fb) : -1) : 1;
      if (!!A.granted !== !!B.granted) return A.granted ? -1 : 1;
    } else if ((A.category || '') !== (B.category || '')) {
      // `category` carries the psionic category and the super-ability TIER -
      // one grouping key for both, so this comparison needs no third branch.
      if (!A.category || !B.category) return A.category ? -1 : 1;
      return A.category.localeCompare(B.category);
    }
    return (A.name || '').localeCompare(B.name || '');
  });

  let lastPowerGroup = null;
  const powerRows = powerView.map(({ p, i }) => {
    const kind = kindOf(p);
    // A super ability has NO POOL: it is permanent and free, which is why
    // `super_abilities` is a table with neither a cost column nor a level one.
    // `cost` is therefore null on every one of them, the cost cell prints the
    // em-dash it already prints for a costless power, and the use button below
    // never renders - it is gated on `cost != null`.
    // A TALENT SPENDS P.P.E., like a spell and unlike a super ability, so its
    // use button renders and deducts from the same pool a caster uses. The
    // permanent acquisition cost is NOT spent here: it was paid when the
    // Talent was acquired, and `acquire_cost` rides on the row so the sheet
    // can say what it cost rather than charge it again.
    const pool = powerPool(p);
    const cost = typeof p.cost === 'number' ? p.cost : null;
    // The group heading carries what the per-row "spell · L3" label used to.
    const TIER_LABEL = { minor: 'Minor', major: 'Major', common: 'Common', elite: 'Elite' };
    const group = kind === 'spell'
      ? SpellTraditions.heldGroup(p.level, tradOf(p))
      : kind === 'super'
        ? (p.category ? `Super abilities — ${TIER_LABEL[p.category] || p.category}`
                      : 'Super abilities')
        : kind === 'martial_art'
          ? (p.form ? `Martial art powers — ${p.form}` : 'Martial art powers')
        : kind === 'talent'
          ? (p.category ? `Talents — ${TIER_LABEL[p.category] || p.category}` : 'Talents')
          : (p.category ? `Psionics — ${p.category}` : 'Psionics');
    const head = group !== lastPowerGroup ? `<div class="power-group">${escHtml(group)}</div>` : '';
    lastPowerGroup = group;
    // Offered only when the pool can pay for it. usePower keeps its guard for
    // the call arriving by hand. A variable-cost power is judged on its
    // minimum - the same number usePower deducts - so the button stays live
    // and the G.M. adjusts for the rest.
    const left = pool ? c[pool + '_current'] : null;
    const useBtn = w && cost != null && left != null
      ? `<button class="btn btn-sm btn-ghost noprint" data-pool="${pool}" data-cost="${cost}"${left < cost ? ' disabled' : ''} onclick="usePower(${i})">⚡ use</button>` : '';
    // OUT OF REACH, AS A MARK. This used to be carried by the disabled
    // button alone, which shared/styles.css dims to opacity 0.45 - the
    // mechanism .st.na and .card-soon both refuse by name, because a
    // composited 0.45 takes the text under the contrast floor. Same condition,
    // said in the row itself; styles.css's .power-row.short block carries why.
    //
    // NOT gated on `w`. A sheet you cannot write to still answers "can she
    // cast this", and that is most of what the question is for.
    const short = cost != null && left != null && left < cost;
    // A spell that ALSO burns P.P.E. out of the caster's base for good
    // (BOOK-INGEST-AUDIT F101): Close Rift's 2, Ley Line Resurrection's 2D6. Its
    // own press, never folded into the use button, because WHEN it burns - on
    // success, only if made permanent - is the player's call from the description.
    const burnDice = p.type === 'spell' ? spellBurnDice(p.name) : null;
    const burnBtn = w && burnDice && c.ppe_max != null
      ? `<button class="btn btn-sm btn-ghost noprint" onclick="burnPpe(${i})">🔥 burn</button>` : '';
    // What the power DOES, when the catalog knows. It arrives with the
    // character (`power_descriptions`), keyed by the lowercased name this
    // character holds, so a row that resolves shows its text with no second
    // request — the point being that the lookup still works when the wifi at
    // somebody's kitchen table does not.
    //
    // The name becomes the control rather than adding a separate chevron: it is
    // the biggest target in the row and the thing a player is already looking
    // at. A row with no text keeps a plain span, so nothing offers a press that
    // does nothing.
    //
    // Which rows are open is held in state rather than read off the DOM,
    // because plenty of things re-render this sheet — spending P.P.E. with the
    // use button one row down does — and a description that closed itself when
    // you cast something would read as a bug. `i` is the index into
    // `C.data.powers`, which is stable across a render.
    const desc = (C.powerDescriptions || {})[String(p.name || '').toLowerCase()];
    const open = C.openPowerDescs.has(i);
    const nameCell = desc
      ? `<button type="button" class="power-toggle" aria-expanded="${open}"
           aria-controls="pdesc-${i}" onclick="togglePowerDesc(${i})">${escHtml(p.name)}</button>`
      : escHtml(p.name);
    // A cost_note marks a variable cost: `cost` is the minimum, the use button
    // deducts it, and the note says how the real spend grows — the G.M. adjusts
    // the pool by hand for bigger spends, as at a real table.
    return head + `<div class="power-row${short ? ' short' : ''}">
      <span>${nameCell}${codexLink(POWER_SECTION[kind], p.name, p.name)}
        ${Number.isFinite(p.acquire_cost)
          // BOUGHT OR FREE, said apart (BOOK-INGEST-AUDIT F101). This read
          // "spent permanently to acquire" on every Talent, which was false of a
          // free one: only a purchase takes the price out of the base.
          ? `<span class="muted small">— ${p.purchased
              ? `bought for ${p.acquire_cost} permanent P.P.E.`
              : `free (${p.acquire_cost} P.P.E. if bought)`}</span>` : ''}
        ${p.cost_note ? `<span class="muted small">— ${escHtml(p.cost_note)}</span>` : ''}
        ${kind === 'spell' && SPELL_FORM_TEXT[p.form] ? `<span class="muted small">— ${SPELL_FORM_TEXT[p.form]}</span>` : ''}
        ${kind === 'martial_art' && p.granted ? '<span class="muted small">— granted with the category</span>' : ''}
        ${burnDice ? `<span class="muted small">— burns ${escHtml(burnDice)} P.P.E. from the base, when the spell says so</span>` : ''}</span>
      <span class="cost">${cost != null ? cost + (p.cost_note && cost > 0 ? '+' : '') + (kind === 'martial_art' ? ' Chi' : pool === 'ppe' ? ' P.P.E.' : ' I.S.P.') : '—'}${short ? ` <span class="short-by">short ${cost - left}</span>` : ''}</span>
      ${burnBtn ? `<span class="power-btns">${useBtn}${burnBtn}</span>` : useBtn}
    </div>${desc ? `<div class="power-desc" id="pdesc-${i}"${open ? '' : ' hidden'}>${escHtml(desc)}</div>` : ''}`;
  }).join('');

  const invRows = inventoryRowsHtml();

  const journalHtml = C.journal.map((e) => {
    const isCampaign = e.character_id == null;
    const mine = e.character_id == c.id;
    if (!isCampaign && !mine) return ''; // other party members' entries stay off this sheet
    return `<div class="entry ${isCampaign ? 'campaign' : ''}">
      <span class="tag ${isCampaign ? 'gm' : ''}">${isCampaign ? 'campaign' : 'character'}</span>
      <b>${escHtml(e.title || 'Untitled')}</b>
      <span class="muted small"> — ${escHtml(e.author_email)}${e.session_date ? ' · session ' + escHtml(e.session_date) : ''} · ${escHtml(e.created_at)}</span>
      <div class="body">${escHtml(e.body)}</div>
    </div>`;
  }).join('') || '<p class="muted small">No journal entries yet.</p>';

  // A log longer than one page ends at the boundary; say so rather than looking
  // like the campaign simply stopped there.
  const journalMore = C.journalTotal > C.journal.length
    ? `<p class="muted small noprint">Showing the ${C.journal.length} most recent of ${C.journalTotal} entries.</p>`
    : '';

  const invMatches = Picker.filter(C.catalog, C.invFilter);
  const catalogOpts = invMatches.map((it) => `<option value="${escHtml(it.slug)}">${escHtml(it.name)}</option>`).join('');

  const attrs = c.attributes || {};
  const cls = C.cls || {};
  // What the class grants by this character's level. Attribute bonuses are not
  // stored on the character — they are added on the way past, so `attributes`
  // stays the numbers that were actually rolled.
  // attribute_bonuses are what the class's dice bonuses came up at creation.
  // Without them a Juicer's +2D6 P.S. would silently contribute nothing here.
  // Grouped, so a class's DICE combat and save bonuses count too. The legacy
  // flat shape still works — classBonuses tells them apart — but a character
  // saved since rolled_bonuses existed carries both halves.
  const bonuses = derive.classBonuses(cls, c.level, derive.characterBonuses(c));
  // The same block with the SKILLS left out. `cls` arrives from the API with
  // skill bonuses already folded in, so without this there is no way to tell
  // Boxing's +1 attack per melee from the class's own - and labelling a skill's
  // bonus as the class's is simply wrong.
  const classOnly = derive.classBonuses({ ...cls, bonuses: cls.class_bonuses ?? cls.bonuses }, c.level, derive.characterBonuses(c));
  // THE SECOND FORM'S OWN BONUSES - its delta plus every table result's, folded
  // server-side - ride on top of the first form's block while it shows (F74).
  // `formB` is null otherwise, and every line below reads exactly as it did.
  const formB = inSecond ? F.form_bonuses : null;
  const shownBonuses = formB ? derive.sumBonuses(bonuses, formB) : bonuses;
  const effAttrs = derive.effective(attrs, shownBonuses);
  // The game's own attribute bonus chart, where its book prints one (derive.js
  // CHARTS).
  const system = c.campaign_system || null;
  const combatParts = derive.parts('combat', attrs, bonuses, undefined, classOnly, system);
  const savesParts = derive.parts('saves', attrs, bonuses, cls.psionics, classOnly, system);

  // In the second form each number is the first form's as shown - typed
  // overrides included - plus the difference the form makes (derive.inForm).
  const bio = formB ? derive.inForm('bio', attrs, c.bio, bonuses, formB, undefined, system)
    : derive.bio(attrs, c.bio, bonuses, system);
  const combat = formB ? derive.inForm('combat', attrs, c.combat, bonuses, formB, undefined, system)
    : derive.combat(attrs, c.combat, bonuses, system);
  // The class supplies the psychic tier, or its own `save_target`, which only
  // affects the psionic save TARGET. A character with no psionics block is not psychic and gets 15+,
  // which is the right number for them anyway.
  const saves = formB ? derive.inForm('saves', attrs, c.saves, bonuses, formB, cls.psionics, system)
    : derive.saves(attrs, c.saves, cls.psionics, bonuses, system);
  const psi = psionicSaveRow(saves.psionics_target, c.saves, cls);
  const armorList = Array.isArray(c.armor) ? c.armor : [];

  // An editable field: an input for owner/GM, plain text otherwise. Values that
  // came from the attribute tables rather than being typed are marked, so it is
  // obvious what is calculated and what a human set.
  // Where a derived number came from, for the hover text. A folded-in bonus you
  // cannot account for is indistinguishable from a bug, so the split is always
  // available even though the sheet shows one number.
  const explain = (parts, key) => {
    const p = parts?.[key];
    if (!p) return 'Derived from attributes — type to override';
    const bits = [];
    if (p.attrs) bits.push(`${p.attrs > 0 ? '+' : ''}${p.attrs} from attributes`);
    if (p.from_class) bits.push(`${p.from_class > 0 ? '+' : ''}${p.from_class} from ${cls.name || 'the class'}`);
    if (p.from_skills) bits.push(`${p.from_skills > 0 ? '+' : ''}${p.from_skills} from skills taken`);
    if (!bits.length) return 'Derived from attributes — type to override';
    return `${bits.join(', ')} — type to override`;
  };

  const editField = (section, key, label, value, stored, opts = {}) => {
    const isDerived = derive.isDerived(stored, key);
    const suffix = opts.suffix || '';
    // The second form's combat and saves are READ-ONLY (F74): an override is
    // typed in the first form, and the second shows it plus the form's
    // difference. No input means autosave cannot read one back as a blank.
    const formRow = inSecond && (section === 'combat' || section === 'saves');
    const why = formRow
      ? `${F.name}: the ${F.first_name}'s number plus what the ${F.name} adds - type overrides in the ${F.first_name}`
      : isDerived ? explain(opts.parts, key) : 'Set manually';
    // A class contribution is worth seeing without hovering, so it is marked.
    // Marked whichever it came from - the styling says "this number was raised",
    // and a skill raising it is no less worth seeing without hovering.
    const pk = opts.parts?.[key];
    const fromClass = isDerived && (pk?.from_class || pk?.from_skills) ? ' class-boosted' : '';
    // The roll control, when this row is one you roll. A THIRD node beside the
    // input and the print mirror, on the same principle: one node per mode,
    // switched by CSS, rather than one node that has to be two things. It is a
    // real <button> so a keyboard can reach it, and the global print rule hides
    // every button - which is why the row's own markup could not become one.
    const roll = opts.roll ? rollBtn(opts.roll) : '';
    if (!w || formRow) {
      return `<div class="field"><span class="lbl">${label}</span><span class="dots"></span>
        <span class="val${isDerived ? ' dim' : ''}${fromClass}" title="${escHtml(why)}">${escHtml(String(value ?? '—'))}${suffix}</span>${roll}</div>`;
    }
    return `<div class="field"><span class="lbl">${label}</span><span class="dots"></span>
      <span class="val">
        <input class="mini-in${isDerived ? ' derived' : ''}${fromClass}" data-sec="${section}" data-key="${key}"
          type="${opts.type || 'text'}" value="${escHtml(stored?.[key] ?? '')}"
          placeholder="${escHtml(String(value ?? ''))}" title="${escHtml(why)}">${suffix}
        <b class="print-only">${escHtml(String(value ?? '—'))}${suffix}</b>
      </span>${roll}</div>`;
  };

  // Alignment is a closed set (p.23), so it gets a picker rather than a text
  // box. It is NOT enforced here: a character created before the field existed
  // has no alignment, and refusing to save one would make it uneditable until
  // somebody guessed what it used to be. The sheet says it is missing and
  // otherwise stays out of the way.
  const bioField = (key, label, bio, stored) => {
    // The background that picked the S.D.C. roll (Beyond the Supernatural
    // p.10). A closed set too, and a field here because the save rebuilds the
    // bio from its inputs. Changing it re-rolls nothing already on the sheet.
    if (key === 'sdc_background') {
      const now = stored?.[key] ?? '';
      const rows = [...sdcBackgrounds.options, sdcBackgrounds.none];
      const text = rows.find(([id]) => id === now)?.[1] ?? '—';
      if (!w) {
        return `<div class="field"><span class="lbl">${label}</span><span class="dots"></span>
          <span class="val${now ? '' : ' dim'}">${escHtml(text)}</span></div>`;
      }
      return `<div class="field"><span class="lbl">${label}</span><span class="dots"></span>
        <span class="val">
          <select class="mini-in${now ? '' : ' derived'}" data-sec="bio" data-key="sdc_background" aria-label="${label}"
            title="Decides the S.D.C. roll at creation. Changing it here does not re-roll S.D.C."
            ><option value="">—</option>${rows.map(([id, l]) =>
              `<option value="${escHtml(id)}"${id === now ? ' selected' : ''}>${escHtml(l)}</option>`).join('')}</select>
          <b class="print-only">${escHtml(text)}</b>
        </span></div>`;
    }
    if (key !== 'alignment') return editField('bio', key, label, bio[key], stored);
    const current = stored?.alignment ?? bio.alignment ?? '';
    const group = window.rules?.alignmentGroup(current);
    if (!w) {
      return `<div class="field"><span class="lbl">${label}</span><span class="dots"></span>
        <span class="val${current ? '' : ' dim'}">${escHtml(current || '—')}${group ? ` (${group})` : ''}</span></div>`;
    }
    return `<div class="field"><span class="lbl">${label}</span><span class="dots"></span>
      <span class="val">
        <select class="mini-in${current ? '' : ' derived'}" data-sec="bio" data-key="alignment"
          title="${current ? escHtml(group ? group + ' alignment' : 'Not one of the seven standard alignments') : 'No alignment set — the book requires one'}"
          >${window.rules.alignmentOptions(current)}</select>
        <b class="print-only">${escHtml(current || '—')}</b>
      </span></div>`;
  };

  const BIO_FIELDS = [
    ['race', 'Race'], ['true_name', 'True Name'], ['occupation', 'Occupation'],
    ['alignment', 'Alignment'], ['age', 'Age'], ['sex', 'Sex'],
    ['height', 'Height'], ['weight', 'Weight'],
    ['family_origin', 'Family Origin'], ['environment', 'Environment'],
    ['native_languages', 'Native Language(s)'], ['insanity', 'Insanity (if any)'],
    ['birth_order', 'Birth Order'], ['land_of_origin', 'Land of Origin'],
    ['disposition', 'Disposition'], ['racial_bias', 'Racial Bias'],
    // Gold in Palladium, credits in Rifts. Labelled from the campaign's system
    // rather than fixed, so a Rifts sheet does not say "Gold".
    ['money', window.rules.currencyLabel(c.campaign_system)],
  ];
  // The game's own background tables (Dead Reign's, p.161-163), each a field
  // of its own after the printed block. They must be inputs here: the sheet's
  // save rebuilds the bio from its inputs, so a result with no field would be
  // dropped the first time anything else was typed.
  for (const k of window.rules.backgroundTablesFor(c.campaign_system)) {
    if (!BIO_FIELDS.some(([f]) => f === k)) BIO_FIELDS.push([k, window.rules.BACKGROUND_TABLES[k].label]);
  }
  // What a game's starting-money tables gave besides cash, for the same reason.
  BIO_FIELDS.push(...window.rules.startingMoneyFields(c.campaign_system));
  const sdcBackgrounds = globalThis.skillCats.sdcBackgroundsFor(cls.system ?? c.campaign_system);
  if (sdcBackgrounds) BIO_FIELDS.push(['sdc_background', 'S.D.C. Background']);
  // What those tables granted, rolled at creation and already inside every
  // number below. Said once here, since the hover on a raised number names
  // only the attributes, the class and the skills.
  const bgGrant = window.rules.describeBonuses(c.rolled_bonuses?.background);
  // Even split, so adding a field does not lopside the block.
  const bioHalf = Math.ceil(BIO_FIELDS.length / 2);
  const COMBAT_FIELDS = [
    ['attacks', '# of Attacks'],
    // A game that gives a character with no Hand to Hand style a schedule of
    // its own prints non-combat actions beside the attacks (Dead Reign p.176,
    // js/hand-to-hand.js). Only where the derived block carries the key, so
    // every other sheet reads as it did.
    ...(combat.non_combat_actions != null
      ? [['non_combat_actions', 'Non-combat melee actions']] : []),
    ['initiative', 'Initiative'], ['strike', 'Strike'],
    ['parry', 'Parry'], ['dodge', 'Dodge'], ['roll', 'Roll w/ Punch'],
    ['perception', 'Perception'],
    ['damage_bonus', 'Damage'], ['punch', 'Punch'], ['power_punch', 'Power Punch'],
    ['kick', 'Kick'], ['knockout', 'Knock Out'], ['critical', 'Critical'],
    ['pull_punch', 'Pull Punch'],
    // Hand to Hand grants these; they stay at 0 for a character whose training
    // never mentions them, which is the honest reading of a blank line.
    ['disarm', 'Disarm'], ['entangle', 'Entangle'],
    ['body_flip', 'Body Flip/Throw'], ['automatic_dodge', 'Auto Dodge'],
    ['run_yards_per_melee', 'Run (yds/melee)'],
  ];
  const attacksNote = globalThis.handToHand.baseAttacksNote(cls.system, c.kind);
  // A class whose P.S. is Robot or Supernatural (Splicers printed 171-172):
  // the book's punch, kick and carry for the character's P.S., as a second
  // line under the combat numbers, headed by the class's `while` ("In Host
  // Armor") when it states one. Read-only: these are table cells, not
  // bonuses, and the ordinary Damage line above still holds the P.S. bonus
  // the book adds to S.D.C. attacks. Nothing for a class that states none.
  const strengthLine = (s) => {
    if (!s) return '';
    const head = `${s.while ? escHtml(s.while) + ': ' : ''}${escHtml(s.label)} ${s.ps}`;
    const cells = [['Restrained', s.restrained], ['Punch', s.punch], ['Power punch', s.power_punch],
      ['Kick', s.kick], ['Leap kick', s.leap_kick],
      ['Carry', s.carry_lbs.toLocaleString('en-US') + ' lbs'], ['Lift', s.lift_lbs.toLocaleString('en-US') + ' lbs']];
    return `
        <div class="strength-cat" style="margin-top:10px">
          <p class="muted small" style="margin:0 0 4px">${head}</p>
          ${cells.map(([l, v]) => `<div class="field"><span class="lbl">${l}</span><span class="dots"></span>
            <span class="val dim" title="${escHtml(s.label)} table, Splicers p.171-172">${escHtml(v)}</span></div>`).join('')}
        </div>`;
  };
  // Short forms for the conditional-bonus list, which has no room for
  // '# of Attacks'-length labels beside a condition.
  //
  // It was a weapon-proficiency list until RETRO-AUDIT R4, when seven pilot and
  // fighting skills started carrying `applies_when` too - so the keys a robot
  // or fighter pilot earns (attacks, roll, pull_punch) needed short forms of
  // their own. A missing key falls back to the raw column name, which is how
  // `pull_punch` would have reached the sheet with an underscore in it.
  const WP_LABELS = { strike: 'strike', parry: 'parry', dodge: 'dodge', disarm: 'disarm',
    entangle: 'entangle', damage_bonus: 'damage', initiative: 'initiative',
    attacks: 'attacks', roll: 'roll w/ impact', pull_punch: 'pull punch',
    perception: 'Perception' };
  const armorRows = armorList.map((a, i) => armorSlotHtml(a, i, w)).join('');

  $('app').innerHTML = `
  ${box(`${escHtml(c.name)}${c.kind === 'npc' ? ' <span class="tag">NPC</span>' : ''}${w ? '' : ' <span class="tag ro">read-only</span>'}${C.isGm ? ' <span class="tag gm">GM</span>' : ''}`, `
    <div class="sheet-grid cols-2">
      <div>
        ${/* A book NPC's class id is notable:<slug> (from-notable) - a source, not
             a class. What the book printed for this person is in bio.occupation. */ ''}
        ${/* A creature's is creature:<slug> (from-creature): the species is in bio.race. */ ''}
        ${/* The game's own name for the class (CLASS_SLOT_LABELS in
              js/class-keys.js): a Beyond the Supernatural character's is its
              P.C.C., or its Educational Level played alone. Every other game
              keeps "O.C.C." here, whichever slot the class is in. */''}
        ${field(globalThis.skillCats.classSlotLabel(cls.system ?? c.campaign_system, cls.category, 'O.C.C.'), escHtml(cls.name
          || (String(c.class_id).startsWith('notable:') ? (c.bio?.occupation || 'From the books')
            : String(c.class_id).startsWith('creature:') ? (c.bio?.race ? `${c.bio.race} (creature)` : 'A creature')
            : c.class_id)))}
        ${/* A Military Occupational Specialty is part of what the character IS,
              not a skill-list detail: two Technical Officers with different
              specialties share no MOS skills at all. Shown beside the O.C.C.
              for that reason, and only when the class offers one. */''}
        ${/* An ARRAY since BOOK-INGEST-AUDIT.md F82, of one for every class
              that offered this before it. Joined rather than given a row each,
              because the label is the character's, not each specialty's. */''}
        ${/* A class that names the choice (`skills.mos.label`, e.g. Splicers'
              "O.C.C. Skill Programs") is labelled by that name, as written. */''}
        ${cls.mos_chosen?.length
          ? field((typeof cls.skills?.mos?.label === 'string' && cls.skills.mos.label.trim())
                    ? escHtml(cls.skills.mos.label.trim())
                    : cls.mos_chosen.length > 1 ? 'M.O.S.s' : 'M.O.S.',
                  escHtml(cls.mos_chosen.map((m) => m.name).join(', ')))
          : ''}
        ${/* The totem animal, for the same reason (BOOK-INGEST-AUDIT.md F56). */''}
        ${cls.totem_chosen ? field('Totem', escHtml(cls.totem_chosen.name)) : ''}
        ${field('Level', c.level)}
        ${field('Experience', `${c.xp} XP`)}
      </div>
      <div>
        ${field('Campaign', escHtml(c.campaign_name), true)}
        ${field('System', escHtml(c.campaign_system), true)}
        ${field('Player', escHtml(c.player_email), true)}
      </div>
    </div>
    `, '', 'identity')}

  ${w && C.proposal ? levelUpPanel() : ''}
  ${w && !C.proposal && C.levelUpReady && !C.levelUpDeferred ? levelUpReadyBanner() : ''}
  ${w && C.variantProposal ? variantProposalPanel() : ''}
  ${w && !C.proposal && C.pendingPicksTotal ? pendingPicksPanel() : ''}
  ${w && !C.proposal && C.pendingPowersTotal ? pendingPowersPanel() : ''}

  <div class="sheet-sticky" data-sticky>
    ${vitals || horrorCard || formToggle ? `<div class="vitals vitals-strip${inSecond ? ' form-second' : ''}">${formToggle}${vitals}${horrorCard}</div>
      <div id="queue-state" class="queue-state noprint"></div>
      <div class="rowline noprint vitals-save">
        ${w ? `<span id="autosave" class="autosave muted small" role="status" aria-live="polite">${autosaveText()}</span>
        <span id="msg" role="status" aria-live="polite"></span>` : ''}
        <span class="muted small">current / max</span></div>` : ''}
    <nav class="tabbar noprint" role="tablist">
      ${[['vitals', 0], ['skills', skills.length],
         ['powers', powers.length], ['gear', C.items.length],
         ['bio', 0], ['notes', C.journal.length]].map(([tid, n]) =>
        `<button class="tab${C.tab === tid ? ' on' : ''}" data-tab="${tid}" role="tab"
           aria-selected="${C.tab === tid}" onclick="pickTab('${tid}')">${TAB_LABEL[tid]}${
           n ? ` <span class="tab-n">${n}</span>` : ''}</button>`).join('')}
    </nav>
  </div>

  ${playControlsHtml(w, combat)}

  <div class="sheet-body sheet-grid sheet-3">
  <section class="tabpanel${C.tab === 'vitals' ? ' on' : ''}" data-tab="vitals">
  <div class="sheet-grid rail" style="margin-top:12px">
    ${box('Attributes', `<div class="attr-stack">
      ${ATTRS.map((a) => {
        // In the second form the form's own and its results' bonus rides here
        // too, and is named as the form's (F74). `addForm` is 0 otherwise.
        const add = shownBonuses.attributes[a];
        const addForm = formB?.attributes?.[a] || 0;
        const addClass = classOnly.attributes[a] || 0;
        const addSkills = (add || 0) - addClass - addForm;
        const base = !addSkills ? (cls.name || 'the class')
          : (!addClass ? 'skills taken' : `${cls.name || 'the class'} + skills taken`);
        const src = !addForm ? base
          : (!addClass && !addSkills ? F.name : `${base} + ${F.name}`);
        // The stored attribute is what was rolled; the class bonus rides
        // alongside it so both stay legible, and effAttrs is what the tables read.
        return field(a, attrs[a] == null ? '—'
          : add ? `<span class="attr-work">${escHtml(attrs[a])} <span class="attr-bonus" title="${escHtml(`${add > 0 ? '+' : ''}${add} from ${src}`)}">${add > 0 ? '+' : ''}${escHtml(add)}</span> =</span> ${escHtml(effAttrs[a])}`
          : escHtml(attrs[a]));
      }).join('')}
    </div>`)}

    ${vitals ? '' : box('Vitals', '<span class="muted small">None recorded.</span>')}

    ${box('Experience', `
      ${field('Level', c.level)}
      ${field('Points', c.xp)}
      ${C.nextThreshold != null ? field('Next level at', `${C.nextThreshold} XP${
        C.nextThreshold > c.xp ? ` <span class="muted small">(${C.nextThreshold - c.xp} to go)</span>` : ''}`, true) : ''}
      ${w ? `<div class="rowline noprint" style="margin-top:6px">
        <input type="number" id="xp-delta" placeholder="+XP" style="width:78px">
        <button class="btn btn-sm" onclick="logXp()">Log XP</button></div>` : ''}`)}

    ${w && !C.variantProposal ? variantPanel() : ''}
  </div>

  <div class="sheet-grid rail" style="margin-top:12px">
    ${box('Saving Throws',
      // The psionic save target is what you roll against; the rest of this box
      // is bonuses. It sits at the top because it is the only absolute number
      // here, and it is overridable like everything else.
      // Suffix kept to one character: this column is narrow and anything longer
      // clips. The tier that produced the number goes in the label instead.
      editField('saves',
        'psionics_target',
        escHtml(psi.label), psi.shown, c.saves, { suffix: '+' }) +
      SAVE_FIELDS.map(([k, l]) =>
      editField('saves', k, l, saves[k], c.saves, { suffix: k === 'coma_death_pct' ? '%' : '', parts: savesParts,
        // The percentage saves roll under on d100; the rest are d20 + bonus.
        roll: k.endsWith('_pct')
          ? { name: l, pct: saves[k] }
          : { kind: 'save', name: k === 'psionics' ? psi.rollName : l, bonus: saves[k],
              target: k === 'psionics' ? psi.target : null } })).join('')
      // Book-stated saves the fixed rows do not name (F7), after them and READ
      // ONLY. Not editField: an editable row needs a storage key to write to,
      // and these are identified by a free-text label rather than a key. There
      // is also nothing to override — no chart contributed to them, so the
      // printed number IS the value.
      + otherSaves(cls).map((e) => {
        const v = Number(e.bonus);
        const why = e.note ? `${e.note} - stated by ${cls.name || 'the class'}`
          : `Stated by ${cls.name || 'the class'}`;
        return `<div class="field"><span class="lbl">${escHtml(e.label)}</span><span class="dots"></span>
          <span class="val dim" title="${escHtml(why)}">${v > 0 ? '+' + v : v}</span>
          ${rollBtn({ kind: 'save', name: e.label, bonus: v, target: null })}</div>`;
      }).join(''),
      '<span class="muted" style="font-size:9px">DERIVED · OVERRIDABLE</span>')}

    ${box('Combat', COMBAT_FIELDS.map(([k, l]) =>
      editField('combat', k, l, combat[k], c.combat, { parts: combatParts,
        // Only the four the old play view rolled. Attacks per melee and
        // damage bonuses are numbers you READ mid-fight, not d20 rolls,
        // and a die on them would be an invitation to roll nothing.
        roll: ROLLABLE_COMBAT.has(k)
          ? { kind: 'combat', name: l, bonus: combat[k], target: null } : null })).join('')
      // Why a Beyond the Supernatural style does not add to the base attacks
      // (js/hand-to-hand.js). '' for every other game, and then nothing here.
      + (attacksNote ? `<p class="muted small" style="margin:6px 0 0">${escHtml(attacksNote)}</p>` : '')
      + strengthLine(derive.strengthCategory(cls.strength, effAttrs.PS))
      // What the character's training grants that is not a number. Read-only:
      // these are capabilities the book confers at a level, not values anyone
      // edits, and every one of them is already earned by the level shown.
      + (!(C.skillLevelNotes || []).length ? '' : `
        <div class="train" style="margin-top:10px">
          <p class="muted small" style="margin:0 0 4px">Combat training</p>
          ${C.skillLevelNotes.map((n) =>
            `<p class="small" style="margin:0 0 3px">
               <span class="muted">L${Number(n.level)}</span> ${escHtml(n.note)}</p>`).join('')}
        </div>`)
      // A W.P.'s bonuses apply only while that weapon is in hand (p.326), so
      // they are shown apart from the combat numbers rather than added to them.
      // Listing them beside the block they do NOT belong to is the point: a
      // player needs both, and needs to know which is which.
      //
      // The heading no longer says "Weapon proficiencies" because W.P.s are no
      // longer the only skills here: RETRO-AUDIT R4 gave Fencing, Sniper,
      // Weapon Systems and the four robot/fighter combat trainings the same
      // `applies_when` shape, and "while piloting the Glitter Boy" is not a
      // weapon proficiency. The condition is printed per row either way.
      + (!(C.weaponBonuses || []).length ? '' : `
        <div class="wp-bonuses" style="margin-top:10px">
          <p class="muted small" style="margin:0 0 4px">
            Conditional bonuses <span class="muted">&mdash; these apply only in the situation named</span></p>
          ${C.weaponBonuses.map((w) => {
            const parts = Object.entries(w.combat)
              .map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${WP_LABELS[k] || k}`).join(', ');
            return `<p class="small" style="margin:0 0 3px">
              ${escHtml(String(w.skill).replace(/^W\.P\. /, ''))}
              <span class="muted">${escHtml(w.applies_when)}</span> ${escHtml(parts)}</p>`;
          }).join('')}
        </div>`))}

    ${(() => {
      // One box per class that declares trackable resources, and none at all
      // for a class that does not - which is every class today. The title is
      // stable so the column assignment can find it; the class name rides in
      // the title bar beside it.
      const rows = trackableRows(resolvedResources(cls.trackable_resources, attrs));
      return rows ? box('Resources', rows,
        `<span class="muted small">${escHtml(cls.name || '')}</span>`) : '';
    })()}

    ${box('Armor', `<div id="armor-list">${armorRows}</div>` +
      (armorRows ? '' : '<p class="muted small" id="armor-empty">No armor recorded.</p>') +
      (w ? `<div class="rowline noprint upkeep" style="margin-top:8px">
        <button class="btn btn-sm" onclick="addArmor()">+ Add armor</button></div>` : ''))}
  </div>

  </section>

  <section class="tabpanel${C.tab === 'skills' ? ' on' : ''}" data-tab="skills">
  ${/* data-col is what stackColumns places on, so the filter carries one
        for the same reason every box does: without it the filter is a stray
        and lands under whichever column the pass files strays in - which is
        how it once rendered above Psionics, three columns from the list it
        filters. */''}
  <div class="pick-filter noprint" data-col="b">
    <input type="search" id="skill-filter" placeholder="Filter skills…"
      value="${escHtml(C.skillFilter)}"
      oninput="filterSkills(this.value)" aria-label="Filter skills">
    <span class="pick-count" id="skill-count"></span>
  </div>
  <div class="sheet-grid cols-3" style="margin-top:12px">
    ${skillBox('Class Skills', byType('occ'))}
    ${skillBox('Related Skills', byType('related'))}
    ${skillBox('Secondary Skills', byType('secondary'))}
    ${/* BOOK-INGEST-AUDIT.md F23(b). Its OWN box, because a program skill is
          not a class skill: filed under Class Skills it would read as an
          ordinary grant. A `skill_programs` skill sits at one flat percentage;
          a named program's (`program_picks`) advances like any other. Drawn
          only when there is one, because an empty skillBox prints "None." and
          almost no class has programs. Added here
          because the sheet renders skills by an explicit list of types, so a
          new type not named here would be SAVED AND INVISIBLE. */''}
    ${byType('program').length ? skillBox('Skill Programs', byType('program')) : ''}
  </div>
  ${/* Placed as a UNIT rather than by its contents: refreshGranted() rewrites
        this block's innerHTML long after the layout pass has run, and boxes
        written into an already-placed container inherit its column. */''}
  <div id="granted-block" class="sheet-grid" data-col="b" style="margin-top:12px">${grantedSkillsHtml()}</div>

  </section>

  <section class="tabpanel${C.tab === 'powers' ? ' on' : ''}" data-tab="powers">
    ${box(powers.some((x) => x.type === 'super' || x.type === 'talent' || x.type === 'martial_art') ? 'Powers' : 'Psionics &amp; Magic', (powers.length
      ? powerRows
      : '<p class="muted small">None.</p>')
      // N&S p9: a form's power may be traded for one skill program. A note,
      // not a control (ruling of 2026-12-20): the trade is the G.M.'s to record.
      + (powers.some((x) => x.type === 'martial_art')
        ? '<p class="muted small" style="margin-top:10px">A martial art form\'s power may be traded for one skill program (N&amp;S p9); record a trade in the notes.</p>' : '')
      // The held powers carry their own text; everything this character does
      // NOT have lives in the codex. Marked noprint: a link is useless on paper.
      + `<p class="muted small noprint" style="margin-top:10px">
           Looking for something this character does not have?
           <a href="/apps/codex/">Browse the codex</a>.</p>`)}

  </section>

  <section class="tabpanel${C.tab === 'gear' ? ' on' : ''}" data-tab="gear">
    ${box('Equipment', `
      <table><thead><tr><th>Item</th><th>Qty</th><th>Eq</th><th>Notes</th><th></th></tr></thead>
        <tbody id="inv-rows">${invRows || '<tr><td class="muted" colspan="5">Empty.</td></tr>'}</tbody></table>
      ${w ? `<p class="muted small play-only">What you carry, while you are playing. Leave Play to change it.</p>` : ''}
      ${w ? `<div class="noprint upkeep" style="margin-top:8px">
        ${C.catalog.length ? Picker.inputHtml({ id: 'inv-filter', value: C.invFilter,
          placeholder: 'Filter catalog by name, category or book…',
          shown: invMatches.length, total: C.catalog.length }) : ''}
        <div class="rowline">
          ${C.catalog.length ? `<select id="add-slug"><option value="">— catalog —</option>${catalogOpts}</select>` : ''}
          <input type="text" id="add-name" placeholder="or custom item">
          <input type="number" id="add-qty" value="1" min="1">
        </div>
        <div class="rowline">
          <input type="text" id="add-notes" placeholder="Notes (optional)" style="width:150px">
          <label class="small"><input type="checkbox" id="add-log"> log it</label>
          <button class="btn btn-sm" onclick="addItem()">Add</button>
        </div></div>` : ''}`)}

    ${box('Vessels', `
      <div id="vessel-list">${vesselsHtml()}</div>
      ${w ? `<div class="noprint upkeep" style="margin-top:8px">
        <div class="rowline">
          <select id="add-vessel" onfocus="openVesselPicker()"><option value="">— catalog —</option></select>
          <input type="text" id="add-vessel-name" placeholder="or custom vessel">
          <input type="text" id="add-vessel-nick" placeholder="Nickname" style="width:110px">
          <button class="btn btn-sm" onclick="addVessel()">Add</button>
        </div>
        <p class="muted small">Power armour, robots, borgs, vehicles and ships. The catalog list
          loads when you open it.</p></div>` : ''}`,
      '<span class="muted small">M.D.C. BY LOCATION</span>')}

    ${(Array.isArray(c.bio_e) && c.bio_e.length)
      ? box('Constructs', constructsHtml(c.bio_e), '<span class="muted small">AFTER BIO-E</span>') : ''}
  </section>

  <section class="tabpanel${C.tab === 'bio' ? ' on' : ''}" data-tab="bio">
  <div class="sheet-grid cols-2" style="margin-top:12px">
    ${box('Background', `
      ${BIO_FIELDS.slice(0, bioHalf).map(([k, l]) => bioField(k, l, bio, c.bio)).join('')}
      ${bgGrant ? field('Background grants', escHtml(bgGrant)) : ''}`)}
    ${box('Bearing', `
      ${BIO_FIELDS.slice(bioHalf).map(([k, l]) => bioField(k, l, bio, c.bio)).join('')}
      ${editField('bio', 'invoke_trust_pct', 'Invoke Trust/Intimidate', bio.invoke_trust_pct, c.bio, { suffix: '%' })}
      ${editField('bio', 'charm_impress_pct', 'Charm/Impress', bio.charm_impress_pct, c.bio, { suffix: '%' })}`)}
  </div>
  </section>

  <section class="tabpanel${C.tab === 'notes' ? ' on' : ''}" data-tab="notes">
  <div class="sheet-grid cols-2" style="margin-top:12px">
    ${box('Notes', `
      ${w ? `<textarea id="stat-notes" class="noprint">${escHtml(c.notes || '')}</textarea>
             <p class="print-only small" style="white-space:pre-wrap">${escHtml(c.notes || '—')}</p>`
          : `<p class="small" style="white-space:pre-wrap">${escHtml(c.notes || '—')}</p>`}
      ${insanityHtml(c.campaign_system, w)}
      ${naturalAbilities(cls)}${fixedAbilitiesHtml(cls)}
      ${abilitiesTaken(cls)}
      ${advisory('Side effects', cls.side_effects)}
      ${advisory('Restrictions', cls.restrictions)}
      ${C.cls?._retired
        ? advisory('Retired class', 'This class has been retired and can no longer be chosen for new characters. This character is unaffected.')
        : ''}`)}

    ${box('Session log', `<details class="play-sec" id="log-details" ontoggle="loadLog()">
      <summary>What happened, as the sheet recorded it</summary>
      <div id="log-body"><p class="muted small">Opening this loads the log.</p></div>
    </details>`, '<span class="muted small">machine-written</span>')}

    ${box('Journal', `
      ${w ? `<div class="noprint">
        <div class="rowline">
          <input type="text" id="j-title" placeholder="Title">
          <input type="text" id="j-date" placeholder="Session date" style="width:120px">
          ${C.isGm ? `<label class="small"><input type="checkbox" id="j-campaign"> campaign</label>` : ''}
        </div>
        <textarea id="j-body" placeholder="What happened this session…"></textarea>
        <div class="rowline"><button class="btn btn-sm" onclick="addJournal()">Add entry</button></div>
      </div>` : ''}
      <div id="journal-list">${journalHtml}</div>
      ${journalMore}`,
      '<span class="muted" style="font-size:9px">NEWEST FIRST</span>')}
  </div>
  </section>
  </div>

  ${/* The bar is split into children, and the split is what lets the controls
        live here at all: a roll rewrites #roll-line, never the whole bar, so
        pressing Damage does not rebuild the button that was pressed. */''}
  <div id="play-roll-bar" class="noprint ${C.lastRoll ? '' : 'empty'}">
    <div id="roll-line" role="status" aria-live="polite">${rollBarHtml()}</div>
    <div id="table-line">${tableLineHtml()}</div>
    ${playActionsHtml(w)}
  </div>`;
  restoreDrafts(drafts);

  // Before anything measures the page: the three column stacks are built by
  // moving nodes, and sizeSticky() reads rendered heights.
  stackColumns($('app').querySelector('.sheet-body'));

  wirePickers();
  sticky.sizeSticky();
  // After sizeSticky, because the spy's band and the panels' scroll-margin are
  // both measured from the sticky block this just published the height of.
  syncStripMode();
  // A tab reopened after a drop has a queue and no 'online' event coming.
  flushQueue();
  // The count is filterSkills' job, so there is one implementation of it rather
  // than a number rendered here and a different one written on the first
  // keystroke. Re-applying C.skillFilter is also what carries a typed query
  // across a re-render, the same reason invFilter and pickFilter are state.
  filterSkills(C.skillFilter);
}

// Filter the sheet's skill tables in place. Class, Related, Secondary and the
// others are separate tables, so this walks every `.skill-table` and keeps one
// count across them.
//
// Rows are hidden with a class rather than re-rendered, for the reason pickTab
// gives: a re-render rebuilds every input on the sheet, and this is used
// mid-session with a half-typed journal entry sitting two tabs over.
//
// A skill carrying a note emits TWO rows - the note is its own <tr colspan="3">
// since PR #460 - so the note follows its skill into and out of hiding, or a
// filtered-out skill leaves its footnote behind pointing at nothing.
function filterSkills(q) {
  C.skillFilter = String(q ?? '');
  const needle = C.skillFilter.trim().toLowerCase();
  let shown = 0, total = 0;
  for (const row of document.querySelectorAll('.skill-table .skill-row')) {
    total++;
    const hit = !needle || (row.cells[0]?.textContent || '').toLowerCase().includes(needle);
    if (hit) shown++;
    row.classList.toggle('filtered-out', !hit);
    const note = row.nextElementSibling;
    if (note?.classList.contains('skill-note')) note.classList.toggle('filtered-out', !hit);
  }
  const el = $('skill-count');
  if (el) el.textContent = needle ? `${shown} of ${total}` : `${total} known`;
}


// Filter inputs are destroyed and rebuilt by every render, so their listeners
// are re-bound here. Picker.wire restores the caret, which a delegated listener
// could not do.
function wirePickers() {
  Picker.wire('inv-filter', { onInput: (v) => { C.invFilter = v; render(); } });
  for (const el of document.querySelectorAll('[id$="-pick-filter"]')) {
    Picker.wire(el.id, { onInput: (v) => { C.pickFilter = v; render(); } });
  }
}

// The standing offer, shown on load whenever the XP already pays for a level
// (UI-AUDIT F42). "Not now" puts it away for this visit and no longer - the
// level is still owed, so the next visit says so again.
function levelUpReadyBanner() {
  return `<div class="levelup levelup-ready noprint">
    <b>⬆ Level up ready</b>
    <span class="muted small">${escHtml(String(C.data.xp))} XP pays for level ${C.data.level + 1}.</span>
    <button class="btn btn-sm btn-primary" onclick="openLevelUp()">Review the level-up</button>
    <button class="btn btn-sm btn-ghost" onclick="C.levelUpDeferred=true; render()">Not now</button>
  </div>`;
}

// The proposal itself comes from the XP route, the one place that builds it:
// a zero delta is the re-check Log XP has always offered, without the player
// having to know to type 0.
async function openLevelUp() {
  try {
    const res = await api(`characters/${id}/xp`, jsonReq('POST', { delta: 0 }));
    C.data.xp = res.xp;
    C.nextThreshold = res.next_threshold;
    C.proposal = res.proposal;
    if (!res.proposal) C.levelUpReady = false;
    render();
    if (!res.proposal) flash('No level-up is due after all.');
  } catch (err) { flash('Could not open the level-up: ' + err.message, true); }
}

function levelUpPanel() {
  const p = C.proposal;
  const poolRows = Object.entries(p.pools).map(([field, v]) =>
    `<tr><td>${POOL_LABELS[field]}</td><td>${v.from}</td>
     <td>→ <input type="number" id="lu-${field}" value="${v.to}"></td></tr>`).join('');
  const skillRows = p.skills.map((s, i) =>
    `<tr><td>${escHtml(s.name)} <span class="muted small">(${escHtml(s.type)})</span></td><td>${escHtml(s.from)}%</td>
     <td>→ <input type="number" id="lu-skill-${i}" value="${escHtml(s.to)}">%</td></tr>`).join('');
  const grants = p.grants.map((g) =>
    `<li class="small">Level ${g.level}: ${g.grants.map(escHtml).join('; ')}</li>`).join('');
  // The second form's hit points, rolled on its own dice (F74). Shown, not
  // editable: they are rolls, checked against their dice on confirmation.
  const sf = p.second_form;
  const formHpRow = sf?.hp_rolls?.length
    ? `<tr><td>${escHtml(sf.name || 'Second form')} H.P.</td><td>${escHtml(sf.dice || '')}</td>
       <td>+ ${sf.hp_rolls.map(Number).join(' + ')}</td></tr>` : '';
  return `
  <div class="levelup noprint">
    <h2 class="sub-h" style="margin-top:0">⬆ Level up! ${p.from_level} → ${p.to_level}
      <span class="muted small">— review, tweak if your GM says so, then confirm</span></h2>
    <table>${poolRows}${formHpRow}${skillRows}</table>
    ${grants ? `<h3>New abilities</h3><ul style="margin-left:18px">${grants}</ul>` : ''}
    ${p.skill_picks_total ? pickerBlock(p.skill_picks, p.skill_picks_total, 'lu') : ''}
    ${powerPickerBlock(p)}
    <div class="rowline" style="margin-top:10px">
      <button class="btn btn-primary" onclick="confirmLevelUp()">✅ Confirm level-up</button>
      <button class="btn btn-sm btn-ghost" onclick="C.proposal=null; C.levelUpDeferred=true; render()">Not now</button>
      <span class="muted small">Nothing is applied until you confirm.</span>
    </div>
  </div>`;
}

// The spells and psionic powers the crossed levels earn.
//
// One select per slot, grouped by the level that granted it — because for
// spells the LEVELS a slot may draw from belong to that grant. A Ley Line
// Walker crossing into level 5 gets two spells capped at spell level 5, and if
// it crossed two levels at once the level-4 pair is capped at 4.
//
// A class whose definition records no per-level rule says so rather than
// showing an empty picker, exactly as the wizard's Advancement step does:
// "not recorded" and "none" are different answers.
function powerPickerBlock(p) {
  const blocks = [powerKindBlock(p.spell_picks, 'spell'), powerKindBlock(p.psionic_picks, 'psionic'),
    powerKindBlock(p.talent_picks, 'talent'), powerKindBlock(p.talent_purchase_picks, 'talent_purchase')]
    .filter(Boolean).join('');
  return blocks;
}

// A psionic grant's categories, matched the way every other reader matches
// them. A gate entry may be an OBJECT narrowing what it admits since F16 -
// { name: "Physical", except: ["Telekinesis"] } - and a category string never
// equals one, so a plain includes dropped the entry and the picker came up
// empty: the Totem Warrior's whole gate, and 14 of the Healing Shaman's 33
// level-up grants (BOOK-INGEST-AUDIT F66). UI-AUDIT F30 did this for the skill
// pickers; these are the psionic two. No fallback: load() waits for the bridge
// in sheet.html (globalThis.skillCatsReady) before any picker has a catalog,
// and a plain `includes` in its place silently dropped every object entry.
const psiAdmits = (cats, power) => !cats || !cats.length
  || globalThis.skillCats.categoryAllows(cats, power);

// The same entries are PRINTED in each picker's caption, where an object joins
// as "[object Object]".
const psiCatLabel = (cats) => (cats || []).map((c) => globalThis.skillCats.categoryLabel(c)).join(', ');

// WHICH TRADITIONS A LEVEL-GATED SPELL PICK MAY REACH (BOOK-INGEST-AUDIT F57).
// The same two tests as spellTraditionAllowed and spellTraditionsAllowed in
// js/leveling.js, which this file cannot import. ONE copy, asked by both
// pickers: the banked panel had the test inlined and the level-up picker had
// none, so levelling up offered every tradition's spells and the server then
// refused the ones the class does not draw from.
//
// A spell with no tradition is general and always allowed. `traditions` null
// means no restriction, and is only ever a row banked before migration 055.
const spellTraditionOk = (spell, traditions) => {
  const t = spell?.tradition ? String(spell.tradition).trim().toLowerCase() : '';
  if (!t || traditions == null) return true;
  return traditions.some((x) => String(x).trim().toLowerCase() === t);
};
// The spells this character's system retells under a tradition of its own, which
// a level-gated pick is offered as the retelling only: retoldSpells in
// js/leveling.js, inlined for the same reason and asked by both pickers.
const spellsRetold = (traditions) => {
  const low = (v) => String(v ?? '').trim().toLowerCase();
  const sys = low(C.data.campaign_system);
  return new Set(!sys || traditions == null ? [] : (C.spellCatalog || [])
    .filter((r) => r.same_spell_as && low(r.system) === sys && low(r.tradition) === sys
      && spellTraditionOk(r, traditions))
    .map((r) => low(r.same_spell_as)));
};
// What the class allows today, which is what the server freezes onto a grant
// at the moment it is earned. A class naming none reaches general spells only.
const classTraditions = () => {
  const list = C.cls?.magic?.spell_traditions_allowed;
  return Array.isArray(list) ? list : [];
};

// The Talents a grant may be spent on, and the words for its restriction.
// SHARED by the level-up picker and the banked-picks panel, because the talent
// rule is the same in both - unlike spells and psionics, whose caps come from
// the class at level-up and from the banked row afterwards.
//
// THE LEVEL GATE MATCHES THE SERVER, deliberately. resolvePowerPicks refuses a
// Talent whose min_character_level is above the level the GRANT is from, so
// this offers exactly what that will accept. Offering more would put a choice on
// screen that the server then refuses, which is the use-button and grant-key
// failure all over again.
function talentPoolFor(g, level, held) {
  const named = Array.isArray(g.from) && g.from.length
    ? new Set(g.from.map((n) => String(n).toLowerCase())) : null;
  const pool = (C.talentCatalog || [])
    .filter((x) => !held.has(String(x.name).toLowerCase()))
    .filter((x) => !x.system || x.system === C.data.campaign_system)
    .filter((x) => !named || named.has(String(x.name).toLowerCase()))
    .filter((x) => !Number.isFinite(x.min_character_level) || level >= x.min_character_level);
  const cap = named ? `a list of ${g.from.length}` : `any Talent available by level ${level}`;
  return { pool, cap };
}

// A Talent PURCHASE (BOOK-INGEST-AUDIT F101) is offered from the same pool as a
// free Talent, and differs in two things the player has to see before choosing:
// each option's PRICE, and how much of the base is left to pay it from. The
// server refuses a set of purchases the base cannot cover all together, so the
// number shown is the one it checks - the effective base, `poolMax`.
const talentPriceLabel = (x) => (Number.isFinite(Number(x.acquire_ppe))
  ? ` (${x.acquire_ppe} P.P.E. to buy)` : '');
const purchaseNote = () => {
  const left = poolMax(C.data, 'ppe');
  return `<p class="muted small">Each costs permanent P.P.E., taken out of the base for good.
    ${left == null ? 'This character has no P.P.E. to spend.' : `${left} P.P.E. left to spend.`}</p>`;
};

function powerKindBlock(grant, kind) {
  if (!grant || !grant.applicable) return '';
  const isSpell = kind === 'spell';
  // NAMED, not left to the psionic fallback: this used to be two-way, so a
  // Talent grant would have been labelled and pooled as psionic powers.
  // A purchase is a Talent for the pool and the gates, and a separate kind for
  // the grant it spends and the price it shows.
  const isPurchase = kind === 'talent_purchase';
  const isTalent = kind === 'talent' || isPurchase;
  const label = isSpell ? 'Spells' : isPurchase ? 'Talents to buy' : isTalent ? 'Talents' : 'Psionic powers';
  if (grant.unknown) {
    return `<h2 class="sub-h">${label}</h2><p class="warn small">This class's definition does not record how
      many ${isSpell ? 'spells' : isTalent ? 'talents' : 'powers'} it learns per level, so none are offered. Nothing is
      guessed — add them by hand, or re-import the class with
      <code>${isSpell ? 'spells_per_level' : isTalent ? 'talents_schedule' : 'powers_per_level'}</code>.</p>`;
  }
  if (!grant.total) return '';

  const held = new Set((C.data.powers || []).map((x) => String(x.name).toLowerCase()));
  // `slot`, `from` and `note` ride along on the grant itself, so only the level
  // cap still has to be mirrored from js/leveling.js here.
  const rows = grant.grants.map((g) => {
    const slot = g.slot ?? 0;
    const talent = isTalent ? talentPoolFor(g, g.level, held) : null;
    const retold = isSpell ? spellsRetold(classTraditions()) : null;
    const levels = isSpell ? spellLevelCap(g.level, slot) : null;
    const cats = isSpell || isTalent ? null : psiCategoryCap(g.level, slot);
    // A named list is the tightest restriction; its cap applies beside it only
    // where the entry asks for one (BOOK-INGEST-AUDIT F61) - spellLevelCap is
    // null for every other list slot. `g.from` is resolved from a from_list by
    // perLevelGrants, which this picker had no list for until F61. A psionic
    // grant's list is read too since F65, and replaces its categories.
    const named = Array.isArray(g.from) && g.from.length
      ? new Set(g.from.map((n) => String(n).toLowerCase())) : null;
    const pool = talent ? talent.pool : (isSpell ? C.spellCatalog : C.psiCatalog)
      .filter((x) => !held.has(String(x.name).toLowerCase()))
      .filter((x) => !x.system || x.system === C.data.campaign_system
        || x.priced_in?.includes(C.data.campaign_system))
      // A named list replaces the tradition gate as it replaces the level gate.
      .filter((x) => !isSpell || (named ? (named.has(String(x.name).toLowerCase()) && (!levels || levels.includes(x.level)))
                                        : ((!levels || levels.includes(x.level))
                                           && spellTraditionOk(x, classTraditions())
                                           && !retold.has(String(x.name).toLowerCase()))))
      .filter((x) => isSpell || (named ? named.has(String(x.name).toLowerCase())
                                        : psiAdmits(cats, x)));
    const cap = talent ? talent.cap : named ? `a list of ${g.from.length}${levels ? `, spell levels ${levels.join(', ')}` : ''}`
      : isSpell
        ? (levels ? `spell levels ${levels.join(', ')}` : 'any spell level')
        : (cats && cats.length ? psiCatLabel(cats) : 'any category');
    const note = g.note
      ? `<p class="small warn" style="margin:2px 0">${escHtml(g.note)} — the catalog cannot check
         this one, so it is yours to honour.</p>` : '';
    return note + Array.from({ length: g.count }, (_, i) => `
      <div class="rowline">
        <span class="muted small">Level ${g.level}</span>
        <select id="lu-power-${kind}-${g.level}-${slot}-${i}"
          data-level="${g.level}" data-slot="${slot}" data-kind="${kind}">
          <option value="">— leave for later —</option>
          ${pool.map((x) => `<option value="${escHtml(x.name)}">${escHtml(x.name)}${
            isSpell && x.level != null ? ` (level ${x.level})` : ''}${
            isPurchase ? escHtml(talentPriceLabel(x)) : ''}</option>`).join('')}
        </select>
        <span class="muted small">from ${escHtml(cap)}</span>
      </div>`).join('');
  }).join('');

  return `<h2 class="sub-h">${label} <span class="muted small">— ${grant.total} ${
      isPurchase ? 'may be bought' : 'earned'}</span></h2>
    ${isPurchase ? purchaseNote() : ''}
    <p class="muted small">Anything left blank is banked and waits on the sheet.</p>${rows}`;
}

// The psionic categories a grant earned AT `level` may draw from. Mirrors
// psionicCategoriesForGrant in js/leveling.js - the sheet cannot import it,
// being a classic script rather than a module.
//
// A grant's categories REPLACE the class's: the Mystic's level-4 power comes
// from Super, which its starting Sensitive/Healing powers could not.
function psiCategoryCap(level, slot = 0) {
  const psi = C.cls?.psionics;
  if (!psi) return null;
  const entry = scheduleEntryAt(psi.powers_schedule, level, slot);
  if (entry && Array.isArray(entry.categories) && entry.categories.length) return entry.categories;
  return Array.isArray(psi.categories_allowed) && psi.categories_allowed.length
    ? psi.categories_allowed : null;
}

// The nth entry at a level. Several grants can share a level with different
// restrictions - a Shifter's three spells at level 2 come from three places -
// so the slot is what tells them apart. Mirrors entryAt in js/leveling.js.
function scheduleEntryAt(schedule, level, slot) {
  if (!Array.isArray(schedule)) return null;
  return schedule.filter((e) => e?.level === level)[slot] ?? null;
}

// The spell levels a grant earned AT `level` may draw from. Mirrors
// spellLevelsForGrant in js/leveling.js, which the sheet cannot import: it is a
// classic script, not a module.
function spellLevelCap(level, slot = 0) {
  const magic = C.cls?.magic;
  if (!magic) return null;
  const entry = scheduleEntryAt(magic.spells_schedule, level, slot);
  if (entry && Array.isArray(entry.spell_levels) && entry.spell_levels.length) {
    return entry.spell_levels;
  }
  // The class-wide rule stated on one entry - how a list slot keeps a cap too
  // (BOOK-INGEST-AUDIT F61).
  if (entry && entry.spell_levels === 'up_to_character_level') {
    return Array.from({ length: Math.max(0, level) }, (_, i) => i + 1);
  }
  // Otherwise a slot bounded by a named list is not also bounded by a spell
  // level. `from_list` counts as a list here too, as it does in leveling.js;
  // this copy used to test only `from`, and gave a from_list slot the class
  // rule the original returns null for.
  if (entry && ((Array.isArray(entry.from) && entry.from.length) || entry.from_list)) return null;
  const rule = magic.spells_per_level_levels;
  if (rule === 'up_to_character_level') {
    return Array.from({ length: Math.max(0, level) }, (_, i) => i + 1);
  }
  if (Array.isArray(rule) && rule.length) return rule;
  return Array.isArray(magic.spell_levels_allowed) && magic.spell_levels_allowed.length
    ? magic.spell_levels_allowed : null;
}

// Every power slot the level-up panel is showing, as the API's shape.
function collectPowerPicks() {
  return [...document.querySelectorAll('[id^="lu-power-"]')]
    .filter((el) => el.value)
    .map((el) => ({ kind: el.dataset.kind, name: el.value,
                    granted_at_level: +el.dataset.level, slot: +(el.dataset.slot || 0) }));
}

// Spell and psionic grants banked at a level-up. Shown until spent, for the
// same reason the skill picks are: banking without a way to come back to it is
// the same loss as not banking, just later.
//
// Each banked grant keeps the cap it was granted with, so this offers exactly
// what that level allowed - not what the character's CURRENT level would.
function pendingPowersPanel() {
  const n = C.pendingPowersTotal;
  // Talent PURCHASES are counted apart (BOOK-INGEST-AUDIT F101). They are
  // optional and two arrive every level, so reading them as "unspent powers"
  // would nag forever about something nobody owes.
  const bought = C.pendingPowers.filter((g) => g.kind === 'talent_purchase')
    .reduce((t, g) => t + g.count, 0);
  const owed = n - bought;
  if (!C.claimingPowers) {
    const parts = [
      owed ? `${owed} unspent ${owed > 1 ? 'powers' : 'power'}` : '',
      bought ? `${bought} Talent ${bought > 1 ? 'purchases' : 'purchase'} available` : '',
    ].filter(Boolean).join(' · ');
    return `
    <div class="levelup noprint">
      <h2 class="sub-h" style="margin-top:0">✨ ${parts}
        <span class="muted small">— earned at ${[...new Set(
          C.pendingPowers.map((g) => 'level ' + g.granted_at_level))].join(', ')}</span></h2>
      <button class="btn" onclick="C.claimingPowers = true; render()">Choose now</button>
    </div>`;
  }
  const held = new Set((C.data.powers || []).map((x) => String(x.name).toLowerCase()));
  const rows = C.pendingPowers.map((g) => {
    // A CLASS ABILITY picked at a set level (BOOK-INGEST-AUDIT F116). It has no
    // catalog: the banked row's own list is everything it may be, less what the
    // character already holds. Left to the code below it would be offered the
    // psionic catalog filtered by that list - an empty select nobody could clear.
    if (g.kind === 'ability') return abilityPickRows(g);
    // A MARTIAL ART POWER banked at a later level (plan sys-04 row 13): its own
    // catalog and its own gates, or it would be offered psionic powers.
    if (g.kind === 'martial_art_power') return martialPickRows(g, held);
    const isSpell = g.kind === 'spell';
    const isPurchase = g.kind === 'talent_purchase';
    // A banked Talent row offered PSIONIC powers before #1094, being two-way.
    const talent = g.kind === 'talent' || isPurchase ? talentPoolFor(g, g.granted_at_level, held) : null;
    const retold = isSpell ? spellsRetold(Array.isArray(g.traditions) ? g.traditions : null) : null;
    // A banked psionic grant keeps its list too (BOOK-INGEST-AUDIT F65), and it
    // replaces the grant's categories, which powerGrantsFor banked as null.
    const named = Array.isArray(g.from) && g.from.length
      ? new Set(g.from.map((n) => String(n).toLowerCase())) : null;
    const pool = talent ? talent.pool : (isSpell ? C.spellCatalog : C.psiCatalog)
      .filter((x) => !held.has(String(x.name).toLowerCase()))
      .filter((x) => !x.system || x.system === C.data.campaign_system
        || x.priced_in?.includes(C.data.campaign_system))
      // The banked row's tradition allowance too (BOOK-INGEST-AUDIT F57): the
      // one it was granted with. A row banked before migration 055 carries
      // none and stays unrestricted.
      // A banked list-bound grant keeps the cap it was granted with, when its
      // entry had one (BOOK-INGEST-AUDIT F61).
      .filter((x) => !isSpell || (named ? (named.has(String(x.name).toLowerCase())
                                           && (!g.spell_levels || g.spell_levels.includes(x.level)))
                                        : ((!g.spell_levels || g.spell_levels.includes(x.level))
                                           && spellTraditionOk(x, Array.isArray(g.traditions) ? g.traditions : null)
                                           && !retold.has(String(x.name).toLowerCase()))))
      .filter((x) => isSpell || (named ? named.has(String(x.name).toLowerCase())
                                        : psiAdmits(g.categories, x)));
    // The banked row's own restriction, not the class's as it stands today.
    const cap = talent ? talent.cap : named ? `a list of ${g.from.length}${g.spell_levels ? `, spell levels ${g.spell_levels.join(', ')}` : ''}`
      : isSpell
        ? (g.spell_levels ? `spell levels ${g.spell_levels.join(', ')}` : 'any')
        : (g.categories && g.categories.length ? psiCatLabel(g.categories) : 'any');
    const note = g.note
      ? `<p class="small warn" style="margin:2px 0">${escHtml(g.note)} — not checked here.</p>` : '';
    return note + Array.from({ length: g.count }, (_, i) => `
      <div class="rowline">
        <span class="muted small">Level ${g.granted_at_level}</span>
        <select id="claim-power-${g.kind}-${g.granted_at_level}-${g.slot ?? 0}-${i}"
          data-level="${g.granted_at_level}" data-slot="${g.slot ?? 0}" data-kind="${g.kind}">
          <option value="">— not yet —</option>
          ${pool.map((x) => `<option value="${escHtml(x.name)}">${escHtml(x.name)}${
            isSpell && x.level != null ? ` (level ${x.level})` : ''}${
            isPurchase ? escHtml(talentPriceLabel(x)) : ''}</option>`).join('')}
        </select>
        <span class="muted small">${isPurchase ? 'buy ' : ''}from ${escHtml(cap)}</span>
      </div>`).join('');
  }).join('');
  return `
  <div class="levelup noprint">
    <h2 class="sub-h" style="margin-top:0">✨ Choose ${owed ? `${owed} ${owed > 1 ? 'powers' : 'power'}` : 'Talents to buy'}</h2>
    ${bought ? purchaseNote() : ''}
    ${rows}
    <div class="rowline" style="margin-top:10px">
      <button class="btn btn-primary" onclick="claimPowers()">Learn these</button>
      <button class="btn btn-sm btn-ghost" onclick="C.claimingPowers = false; render()">Later</button>
    </div>
  </div>`;
}

// The selects for one banked Martial Art Power grant: the catalog's powers of
// this game the character does not hold, less every one powerRefusal refuses
// for the grant's frozen categories and form at the level it is from, which is
// what resolvePowerPicks will refuse too. Nothing is offered when the module
// did not load, and the row says so rather than showing an empty picker.
function martialPickRows(g, held) {
  const rules = C.martialRules;
  const bucket = rules ? rules.bucketOfGrant(g, C.cls) : null;
  const opts = { held: C.data.martial_arts || [], alignment: C.data.bio?.alignment ?? null,
    level: g.granted_at_level };
  const pool = !bucket ? [] : (C.martialPowerCatalog || [])
    .filter((x) => !held.has(String(x.name).toLowerCase()))
    .filter((x) => !x.system || x.system === C.data.campaign_system)
    .filter((x) => rules.powerRefusal(x, bucket, opts) === '');
  const cap = bucket
    ? `${bucket.label}: ${bucket.categories.map(rules.powerCategoryLabel).join(', ') || 'no category'}`
    : 'the martial-arts rules did not load; reload the sheet';
  return Array.from({ length: g.count }, (_, i) => `
      <div class="rowline">
        <span class="muted small">Level ${g.granted_at_level}</span>
        <select id="claim-power-martial_art_power-${g.granted_at_level}-${g.slot ?? 0}-${i}"
          data-level="${g.granted_at_level}" data-slot="${g.slot ?? 0}" data-kind="martial_art_power">
          <option value="">— not yet —</option>
          ${pool.map((x) => `<option value="${escHtml(x.name)}">${escHtml(x.name)}${
            Number.isInteger(x.chi_cost) ? ` (${x.chi_cost} Chi)` : ''}</option>`).join('')}
        </select>
        <span class="muted small">a Martial Art Power, from ${escHtml(cap)}</span>
      </div>`).join('');
}

// The selects for one banked class-ability grant. The option's own description
// is its tooltip, read off the class the sheet already holds.
//
// A list named for percentile bands is a table the book rolls on, so each owed
// row also gets the wizard's Roll d100 (BOOK-INGEST-AUDIT F145). The bands are
// read off the whole printed list, held names included: a table with a hole in
// it is no table (abilityRollBands), and a held result is reported, not hidden.
function abilityPickRows(g) {
  const heldNames = new Set((C.data.abilities || [])
    .map((a) => String(a?.name ?? a ?? '').trim().toLowerCase()).filter(Boolean));
  const defs = new Map((C.cls?.special_abilities || [])
    .filter((e) => e && typeof e.name === 'string' && !e.choose && !e.from)
    .map((d) => [d.name.trim().toLowerCase(), d]));
  const pool = (Array.isArray(g.from) ? g.from : []).map(String)
    .filter((n) => !heldNames.has(n.trim().toLowerCase()));
  const note = g.note ? `<p class="small muted" style="margin:2px 0">${escHtml(g.note)}</p>` : '';
  return note + Array.from({ length: g.count }, (_, i) => `
      <div class="rowline">
        <span class="muted small">Level ${g.granted_at_level}</span>
        <select id="claim-power-ability-${g.granted_at_level}-${g.slot ?? 0}-${i}"
          data-level="${g.granted_at_level}" data-slot="${g.slot ?? 0}" data-kind="ability">
          <option value="">— not yet —</option>
          ${pool.map((n) => `<option value="${escHtml(n)}" title="${escHtml(defs.get(n.trim().toLowerCase())?.description || '')}">${escHtml(n)}</option>`).join('')}
        </select>
        <span class="muted small">a class ability, from a list of ${(g.from || []).length}</span>
        ${bankedAbilityBands(g) ? `<button type="button" class="btn btn-sm" onclick="rollBankedAbility('claim-power-ability-${g.granted_at_level}-${g.slot ?? 0}-${i}')">🎲 Roll d100</button>
        <span class="small" id="roll-claim-power-ability-${g.granted_at_level}-${g.slot ?? 0}-${i}" aria-live="polite"></span>` : ''}
      </div>`).join('');
}

// One roll is one pick, so the grant's list is asked as a choose-1 group,
// whatever its count: each owed row rolls on its own.
function bankedAbilityBands(g) {
  const from = Array.isArray(g?.from) ? g.from.map(String) : [];
  return globalThis.abilityRoll?.abilityRollBands({ choose: 1, from }) || null;
}

// The insanity roller under the notes, for a game with tables in js/rules.js
// (INSANITY_TABLES) and nothing at all for any other. A reader who cannot write
// gets the reference text without the control.
function insanityHtml(system, canWrite) {
  const set = window.rules.insanityTablesFor(system);
  if (!set) return '';
  return `<div class="noprint" style="margin-top:10px">
    ${canWrite ? `<div class="rowline">
      <select id="insanity-table" aria-label="Insanity table">${Object.entries(set.tables).filter(([, t]) => !t.part)
        .map(([k, t]) => `<option value="${escHtml(k)}">${escHtml(t.label)}</option>`).join('')}</select>
      <button class="btn btn-sm" onclick="rollInsanityToNotes()">Roll insanity</button>
    </div>
    <p class="small" id="insanity-out" role="status"></p>` : ''}
    <details class="play-sec"><summary>Insanity: triggers, cures and addiction</summary>
      ${set.reference.map(([t, x]) => `<p class="small"><b>${escHtml(t)}.</b> ${escHtml(x)}</p>`).join('')}
    </details>
  </div>`;
}

// Roll the chosen table and add the result as the last line of the notes. The
// box is written and handed to autosave, exactly as if it had been typed, so
// text typed and not yet saved is kept and the version guard still applies.
function rollInsanityToNotes() {
  const sel = $('insanity-table');
  const notes = $('stat-notes');
  if (!sel || !notes) return;
  const rolls = window.rules.rollInsanity(C.data.campaign_system, sel.value);
  if (!rolls) return;
  const line = window.rules.insanityNote(rolls);
  notes.value = (notes.value.trim() ? notes.value.trimEnd() + '\n' : '') + line;
  markDirty('notes', 0);
  $('insanity-out').textContent = `Added to the notes: ${line}`;
}

// Roll d100 for one owed row and set its select to what the dice land on. Saves
// nothing: the pick is still made with "Learn these". Where the book prints two
// results for the band, or the result is already held, the select is cleared
// and the choice left to the player, as the wizard's rollAbilityGroup does.
function rollBankedAbility(selectId) {
  const sel = document.getElementById(selectId);
  const out = document.getElementById('roll-' + selectId);
  if (!sel || !out || !globalThis.diceRoll) return;
  const g = (C.pendingPowers || []).find((x) => x.kind === 'ability'
    && x.granted_at_level === +sel.dataset.level && (x.slot ?? 0) === +(sel.dataset.slot || 0));
  const bands = bankedAbilityBands(g);
  if (!bands) return;
  const roll = globalThis.diceRoll.evalDice('1d100');
  const names = globalThis.abilityRoll.abilityRollMatches(bands, roll);
  const offered = new Set([...sel.options].map((o) => o.value).filter(Boolean));
  const takes = names.length === 1 && offered.has(names[0]);
  sel.value = takes ? names[0] : '';
  out.innerHTML = ` Rolled <b>${roll}</b>: ${names.length === 1
    ? escHtml(names[0]) + (takes ? '' : ' &mdash; already held, roll again or choose')
    : `the book prints ${names.length} results for this band &mdash; choose between ${names.map(escHtml).join(' and ')}`}`;
}

async function claimPowers() {
  const picks = [...document.querySelectorAll('[id^="claim-power-"]')]
    .filter((el) => el.value)
    .map((el) => ({ kind: el.dataset.kind, name: el.value,
                    granted_at_level: +el.dataset.level, slot: +(el.dataset.slot || 0) }));
  if (!picks.length) { flash('Choose at least one, or leave it for later.', true); return; }
  try {
    await api(`characters/${id}/power-picks`, jsonReq('POST', { picks }));
    C.claimingPowers = false;
    await load();
  } catch (err) {
    const details = errorDetails(err);
    flash(['Could not learn those: ' + err.message, ...details.map((d) => '- ' + d)].join('\n'), true);
  }
}

// Picks earned at a level-up and skipped. Shown until they are spent, so a
// banked grant does not quietly disappear from view.
function pendingPicksPanel() {
  const n = C.pendingPicksTotal;
  if (!C.claiming) {
    return `
    <div class="levelup noprint">
      <h2 class="sub-h" style="margin-top:0">🎓 ${n} unspent skill pick${n > 1 ? 's' : ''}
        <span class="muted small">— ${C.pendingPicks.map((g) =>
          `${g.count} ${g.kind === 'secondary' ? 'secondary' : 'related'} at level ${g.granted_at_level}`).join(', ')}</span></h2>
      <button class="btn" onclick="C.claiming = true; render()">Choose now</button>
    </div>`;
  }
  return `
  <div class="levelup noprint">
    ${pickerBlock(C.pendingPicks.map((g) => ({
      level: g.granted_at_level, count: g.count, categories: g.categories,
      // `kind` was dropped here, which is why the banked picker was the worst
      // affected: pickerBlock could not tell a secondary grant from a related
      // one and treated the whole block as unrestricted. F30.
      kind: g.kind,
    })), n, 'claim')}
    <div class="rowline" style="margin-top:10px">
      <button class="btn btn-primary" onclick="claimPicks()">Add to sheet</button>
      <button class="btn btn-sm btn-ghost" onclick="C.claiming = false; C.pickShowAll = false; C.pickFilter = ''; C.pickValues = {}; C.pickLangs = {}; render()">Later</button>
    </div>
  </div>`;
}

// Shared by the level-up panel and the standalone claim on the sheet, so the
// two ways of spending a pick look and behave the same.
//
// Skipping is deliberately free: the picks are banked either way, so nobody is
// stuck at the table choosing skills before they can carry on playing.
function pickerBlock(grants, total, prefix) {
  // Related and secondary grants are kept APART, exactly as the server keeps
  // them (picks.js, level-confirm.js). A secondary grant carries
  // `categories: null`, so folding it in makes `some(g => !g.categories)` true
  // and unrestricts every slot — which is what this did until F30. One banked
  // secondary pick offered the whole catalog for all three slots while the
  // server accepted exactly one out-of-category choice and refused the second
  // with a 422, after it had been made.
  //
  // `kind !== 'secondary'`, not `kind === 'related'`: a grant banked before that
  // column existed carries kind NULL, and the server counts those as related.
  // Testing for 'related' would silently reclassify every older grant as
  // unrestricted — the same bug again, from the other side.
  const related = grants.filter((g) => g.kind !== 'secondary');
  const secondaryAllowance = grants
    .filter((g) => g.kind === 'secondary')
    .reduce((n, g) => n + g.count, 0);
  const allowed = related.some((g) => !g.categories)
    ? null
    : [...new Set(related.flatMap((g) => g.categories || []))];
  // The last `secondaryAllowance` rows draw from the whole catalog. Every
  // submission this can produce is one the server accepts: it permits that many
  // picks outside the related categories, and an in-category choice made in one
  // of those rows is simply in-category to it.
  const restricted = Math.max(0, total - secondaryAllowance);

  const held = new Set((C.data.skills || []).map((s) => s.name));
  const showAll = C.pickShowAll;
  // Only this game's skills, as the wizard's catalogFor offers them: `systems`
  // absent means every game (zzzzzzzzzzzzzzzz-tag-skill-systems.sql). Filtered
  // HERE rather than in the catalog request, because C.skillCatalog also
  // resolves the skills a character already holds, and those keep resolving
  // whatever game they came from. "Show all" widens categories, never games.
  const sys = C.data.campaign_system;
  const inGame = (s) => !sys || !Array.isArray(s.systems) || s.systems.includes(sys);
  const unheld = (C.skillCatalog || []).filter((s) => !held.has(s.name) && inGame(s));
  // categoryAllows, not a plain `includes` — an entry may be an OBJECT narrowing
  // what it admits, and ten of one live grant's thirteen categories are objects.
  // `includes` would drop all ten and offer three categories where the class
  // grants thirteen. Same helper as the server, the wizard and the validator.
  // No fallback: load() waits for the bridge before the catalog is here.
  const admits = (s) => globalThis.skillCats.categoryAllows(allowed, s);
  const pool = unheld.filter((s) => showAll || !allowed || admits(s));

  // THE PERCENTAGE BESIDE EACH SKILL IS THE ONE THE SERVER WILL STORE. It used
  // to be the catalog's `base`, which is not what a pick starts at: a skill
  // whose base is a formula (P.P. x5) printed 0%, and a related pick printed
  // without the class's bonus for its category. The server has always written
  // newPickPercent (js/leveling.js), so this asks that, with the same pooled
  // categories and the stored attributes `resolvePicks` is given.
  //
  // A skill outside the grant's categories is spent as a secondary pick while
  // one is left, and a secondary pick takes no class bonus. That is the order
  // the server works in too. Past the secondary allowance it is an override,
  // which takes no class bonus either (resolvePicks), so one rule covers both
  // and the number does not depend on which rows the secondary picks land in.
  //
  // Defensive: this bridge (skillPercent) is still a deferred module.
  const startsAt = (s) => {
    const fn = globalThis.skillPercent?.newPickPercent;
    if (!fn) return s.base;
    const secondary = !!allowed && !admits(s);
    return fn(s, C.data.attributes || {}, allowed, { secondary });
  };

  // One filter feeding every dropdown in the block, because they draw from one
  // pool — you are picking N different skills out of the same 128, not
  // searching N times. Narrowing them together is what you actually want.
  const shown = Picker.filter(pool, C.pickFilter);
  const options = shown
    .map((s) => `<option value="${escHtml(s.name)}">${escHtml(s.name)} — ${escHtml(s.category || '?')} ${startsAt(s)}%</option>`)
    .join('');
  // The unrestricted rows get their own list: everything not already held.
  const shownAny = Picker.filter(unheld, C.pickFilter);
  const optionsAny = shownAny
    .map((s) => `<option value="${escHtml(s.name)}">${escHtml(s.name)} — ${escHtml(s.category || '?')} ${startsAt(s)}%</option>`)
    .join('');

  const hiddenCount = allowed && !showAll
    ? unheld.filter((s) => !admits(s)).length
    : 0;

  // Selections live in state, not in the DOM. They used to be read off the
  // <select>s only at submit time, so any re-render in between silently threw
  // them away — the "show all skills" checkbox already did that, and a filter
  // that re-renders on every keystroke would do it constantly.
  const rows = Array.from({ length: total }, (_, i) => {
    const chosen = C.pickValues[`${prefix}-${i}`] || '';
    // Rows past the related allowance are the secondary ones and are NOT
    // filtered by category. Labelled, because a row that silently offers more
    // than its neighbour is the confusing half of F30 rather than the fixed one.
    const isSecondary = i >= restricted;
    const rowShown = isSecondary ? shownAny : shown;
    const rowOptions = isSecondary ? optionsAny : options;
    // A skill you have already chosen stays in its own dropdown even when the
    // filter excludes it, or narrowing the list would un-pick it.
    const extra = chosen && !rowShown.some((s) => s.name === chosen)
      ? `<option value="${escHtml(chosen)}" selected>${escHtml(chosen)}</option>` : '';
    const opts = rowOptions.replace(`value="${escHtml(chosen)}"`, `value="${escHtml(chosen)}" selected`);
    // Language: Other and Literacy: Other are each one catalog row standing for
    // every unlisted member of their family; choosing one asks WHICH, and the
    // composed name is what gets submitted (see js/language-skills.js). Same
    // state-not-DOM rule as the select: a re-render must not eat a half-typed
    // language.
    const isOther = !!globalThis.langSkills?.isRepeatableRow(chosen);
    const lang = C.pickLangs[`${prefix}-${i}`] || '';
    return `
    <div class="rowline">
      <select id="${prefix}-pick-${i}" onchange="setSkillPick('${prefix}', ${i}, this.value, ${total})">
        <option value="">— skip —</option>${extra}${chosen ? opts : rowOptions}</select>
      ${isSecondary ? '<span class="muted small">secondary — any category</span>' : ''}
      ${isOther ? `<input class="mini-in wide" id="${prefix}-lang-${i}"
        placeholder="${chosen === globalThis.langSkills.LITERACY_OTHER ? 'Which written language?' : 'Which language?'}"
        value="${escHtml(lang)}" oninput="C.pickLangs['${prefix}-${i}'] = this.value">` : ''}
    </div>`;
  }).join('');

  return `
  <h2 class="sub-h" style="margin-bottom:4px">New skill${total > 1 ? 's' : ''} — ${total} to choose</h2>
  <p class="muted small" style="margin-top:0">
    ${grants.map((g) => `${g.count} ${g.kind === 'secondary' ? 'secondary' : 'related'} from level ${g.level}`).join(', ')}.
    Each skill starts at the percentage beside it. Leave any blank and it waits on your sheet.</p>
  ${Picker.inputHtml({ id: `${prefix}-pick-filter`, value: C.pickFilter,
    placeholder: 'Filter skills…', shown: shown.length, total: pool.length })}
  ${rows}
  ${hiddenCount ? `<label class="inline-check small">
    <input type="checkbox" ${showAll ? 'checked' : ''} onchange="C.pickShowAll = this.checked; render()">
    show all skills (${hiddenCount} outside this grant's categories — picking one is flagged as an override)
  </label>` : ''}`;
}

// One row of the picker changed.
//
// A character holds ONE Hand to Hand style (js/hand-to-hand.js), and the server
// enforces that by replacing the held one when a new one is picked. So this is
// where the player is told, and asked - before the pick exists, not after the
// sheet has quietly lost a skill. A no leaves the row as it was; the re-render
// is what puts the <select> back, since the browser has already changed it.
//
// What it replaces is the style standing on the sheet, or the one chosen in
// ANOTHER row of this same block - the server refuses two in one request, so
// the other row is cleared rather than left to fail at submit.
//
// THE PRICE is the class's (`skills.hand_to_hand`), and the server charges it:
// a style at three picks spends three of the grant. So a style the class does
// not offer is refused here rather than at submit, and one that costs more
// than its row says so - the rows it pays with have to be left blank, and a
// 422 after the fact is a poor way to learn that. "Show all skills" is the
// GM's override and lifts the first of those, exactly as it does a category.
async function setSkillPick(prefix, i, value, total) {
  const key = `${prefix}-${i}`;
  const hth = globalThis.handToHand;
  if (value && hth?.isHandToHand(value)) {
    const otherRows = Object.keys(C.pickValues)
      .filter((k) => k !== key && k.startsWith(`${prefix}-`) && hth.isHandToHand(C.pickValues[k]));
    const cost = hth.handToHandCost(C.cls, value, { atCreation: false });
    if (cost === null && !C.pickShowAll) {
      // After the render, which redraws #msg and would take the message with it.
      render();
      flash(`${value} is not a Hand to Hand style ${C.cls?.name || 'this class'} offers`
        + `${C.cls?.skills?.hand_to_hand?.creation_only ? ' after creation' : ''}.`, true);
      return;
    }
    const priced = typeof cost === 'number';
    const others = Object.keys(C.pickValues)
      .filter((k) => k !== key && k.startsWith(`${prefix}-`) && C.pickValues[k] && !otherRows.includes(k)).length;
    if (priced && Number.isFinite(total) && others + cost > total) {
      render();
      flash(`${value} costs this class ${hth.costLabel(cost)}, and only ${total - others} `
        + `${total - others === 1 ? 'is' : 'are'} free here.`, true);
      return;
    }
    const terms = priced ? { cost, condition: hth.handToHandCondition(C.cls, value) } : {};
    const onSheet = hth.oneHandToHand((C.data.skills || []).filter((s) => hth.isHandToHand(s.name))).kept;
    const standing = otherRows.length ? { name: C.pickValues[otherRows[0]], type: 'related' } : onSheet;
    if (standing && standing.name !== value) {
      const granted = standing.type !== 'related' && standing.type !== 'secondary';
      if (!(await window.confirmDialog(hth.replacePrompt(standing.name, value, granted, terms),
        { okLabel: `Replace ${standing.name}`, cancelLabel: `Keep ${standing.name}` }))) { render(); return; }
      for (const k of otherRows) delete C.pickValues[k];
    } else if (priced && cost !== 1) {
      // Nothing to replace, but still not a one-pick skill: say what it spends.
      if (!(await window.confirmDialog(`${value} costs this class ${hth.costLabel(cost)}`
        + `${terms.condition ? ` (${terms.condition} only)` : ''}.`
        + `${cost > 1 ? ` Leave ${cost - 1} other row${cost === 2 ? '' : 's'} blank to pay for it.` : ''}\n\nTake it?`,
      { okLabel: `Take ${value}`, cancelLabel: 'Leave it' }))) {
        render(); return;
      }
    }
  }
  C.pickValues[key] = value;
  render();
}

// Collect whatever the picker selected. A blank stays unspent.
function collectPicks(prefix, total) {
  const picks = [];
  for (let i = 0; i < total; i++) {
    // State first, DOM as the fallback — they agree, but state is the one that
    // survives a re-render.
    const v = C.pickValues[`${prefix}-${i}`] ?? $(`${prefix}-pick-${i}`)?.value;
    if (globalThis.langSkills?.isRepeatableRow(v)) {
      // Composed or skipped: an Other pick with no language typed waits, the
      // same way a blank row does.
      const full = globalThis.langSkills.familySkillName(v, C.pickLangs[`${prefix}-${i}`]);
      if (full) picks.push({ name: full, override: !!C.pickShowAll });
    } else if (v) picks.push({ name: v, override: !!C.pickShowAll });
  }
  return picks;
}

async function logXp() {
  const delta = parseInt($('xp-delta').value, 10);
  if (!Number.isFinite(delta)) { fieldErr('xp-delta', 'Enter an XP amount (0 re-checks for a pending level-up).'); return; }
  fieldErr('xp-delta', '');
  try {
    const res = await api(`characters/${id}/xp`, jsonReq('POST', { delta }));
    dropDrafts(/^xp-delta$/);
    // A proposal for a different level is a different form: numbers typed into
    // the old one would sit in the new one's fields looking like its own.
    if (res.proposal?.to_level !== C.proposal?.to_level) dropDrafts(/^lu-/);
    C.data.xp = res.xp;
    C.nextThreshold = res.next_threshold;
    C.proposal = res.proposal;
    C.levelUpReady = !!res.proposal;
    C.levelUpDeferred = false;
    render();
  } catch (err) { flash('XP update failed: ' + err.message, true); }
}

async function confirmLevelUp() {
  const p = C.proposal;
  const pools = {};
  for (const field of Object.keys(p.pools)) {
    const v = parseInt($('lu-' + field).value, 10);
    if (Number.isFinite(v)) pools[field] = v;
  }
  const skills = p.skills.map((s, i) => {
    const v = parseInt($('lu-skill-' + i).value, 10);
    return { name: s.name, pct: Number.isFinite(v) ? v : s.to };
  });
  const picks = p.skill_picks_total ? collectPicks('lu', p.skill_picks_total) : [];
  const power_picks = collectPowerPicks();
  try {
    await api(`characters/${id}/level-confirm`, jsonReq('POST', {
      to_level: p.to_level, pools, skills, grants: p.grants, picks, power_picks,
      ...(p.second_form?.hp_rolls ? { second_form_hp_rolls: p.second_form.hp_rolls } : {}),
    }));
    C.proposal = null;
    C.pickShowAll = false;
    C.pickFilter = ''; C.pickValues = {}; C.pickLangs = {};
    await load();
  } catch (err) {
    const details = errorDetails(err);
    flash(['Level-up failed: ' + err.message, ...details.map((d) => '- ' + d)].join('\n'), true);
  }
}

// Picks banked from an earlier level-up, spent whenever the player comes back.
async function claimPicks() {
  const total = C.pendingPicksTotal;
  const picks = collectPicks('claim', total);
  if (!picks.length) { flash('Choose at least one skill, or leave it for later.', true); return; }
  try {
    const res = await api(`characters/${id}/picks`, jsonReq('POST', { picks }));
    C.pickShowAll = false;
    C.pickFilter = ''; C.pickValues = {}; C.pickLangs = {};
    C.claiming = false;
    await load();
    flash(`Added ${res.applied.map((a) => a.name).join(', ')}.${
      (res.replaced || []).map((r) => ` ${r.name} was replaced by ${r.by}.`).join('')}`);
  } catch (err) { flash('Could not add: ' + err.message, true); }
}

// Spend PPE/ISP on a power — client-side arithmetic + the existing PATCH
// endpoint (server still enforces owner/GM on the PATCH itself).
// Open or close one power's description. Toggles the element rather than
// re-rendering: a re-render rebuilds every input on the sheet, and the one
// thing a press must never cost a player is a half-typed note — the same
// reason switching tabs toggles classes. The state is recorded so a render
// triggered by something else puts it back.
function togglePowerDesc(index) {
  // NOT `box`: js/sheet-layout.js exports a `box` helper and the smoke test
  // fails a sheet.js that redefines one of its names, drift being how the two
  // files came apart last time.
  const descEl = document.getElementById('pdesc-' + index);
  if (!descEl) return;
  const opening = descEl.hasAttribute('hidden');
  if (opening) descEl.removeAttribute('hidden');
  else descEl.setAttribute('hidden', '');
  if (opening) C.openPowerDescs.add(index);
  else C.openPowerDescs.delete(index);
  const btn = document.querySelector('[aria-controls="pdesc-' + index + '"]');
  if (btn) btn.setAttribute('aria-expanded', String(opening));
}

// The inventory twin of togglePowerDesc. Keyed on the character_items id rather
// than an array index, because the inventory table is repainted on its own by
// refreshInventory() and the rows can be re-ordered under it - an index would
// open the wrong item after an add.
function toggleItemDesc(itemId) {
  const row = document.getElementById('idesc-' + itemId);
  if (!row) return;
  const opening = row.hasAttribute('hidden');
  if (opening) row.removeAttribute('hidden');
  else row.setAttribute('hidden', '');
  if (opening) C.openItemDescs.add(itemId);
  else C.openItemDescs.delete(itemId);
  const btn = document.querySelector('[aria-controls="idesc-' + itemId + '"]');
  if (btn) btn.setAttribute('aria-expanded', String(opening));
}

// The dice a held spell burns out of the base, from the catalog the sheet already
// loaded (BOOK-INGEST-AUDIT F101). Read at render rather than stored on the
// power, so a character who learned the spell before migration 067 gets it too.
// The tradition a held spell belongs to, from the same catalog and for the same
// reason: it is a property of the spell, not of the character's copy of it.
// '' for a general invocation, and for a name the catalog does not carry.
function spellTradition(name) {
  const key = String(name ?? '').toLowerCase();
  const row = (C.spellCatalog || []).find((x) => String(x.name).toLowerCase() === key);
  return row?.tradition ? String(row.tradition).trim().toLowerCase() : '';
}

function spellBurnDice(name) {
  const key = String(name ?? '').toLowerCase();
  const row = (C.spellCatalog || []).find((x) => String(x.name).toLowerCase() === key);
  return row?.ppe_permanent || null;
}

// Burn it. The SERVER rolls, because `ppe_base_spent` is not player-editable and
// a client that named the amount could name any amount; this only names the
// spell. A confirm first, because it cannot be undone and the book's condition
// is the player's to judge.
async function burnPpe(index) {
  const p = (C.data.powers || [])[index];
  const dice = p && spellBurnDice(p.name);
  if (!dice) return;
  const ask = [`Burn ${dice} P.P.E. out of the base for good, for ${p.name}?`, '',
    "Only when the spell's own conditions say so - its description has them. This cannot be undone."];
  if (!(await confirmDialog(ask.join(String.fromCharCode(10)),
    { okLabel: 'Burn it', cancelLabel: 'Keep the P.P.E.', danger: true }))) return;
  try {
    const res = await api(`characters/${id}/ppe-burn`, jsonReq('POST', { name: p.name }));
    await load();
    flash(`${res.spell}: rolled ${res.dice} for ${res.rolled}, burned ${res.burned} P.P.E. from the base.`);
  } catch (err) {
    flash('Could not burn it: ' + err.message, true);
  }
}

async function usePower(index) {
  const p = (C.data.powers || [])[index];
  if (!p || typeof p.cost !== 'number') return;
  const pool = powerPool(p);
  // A power with no pool - a super ability - has nothing to spend.
  if (!pool) return;
  const cur = C.data[pool + '_current'];
  if (cur == null) return;
  if (cur < p.cost) { flash(`Not enough ${pool === 'ppe' ? 'P.P.E.' : 'I.S.P.'} (${cur} left, ${p.name} costs ${p.cost}).`, true); return; }
  const label = pool === 'ppe' ? 'P.P.E.' : 'I.S.P.';

  // THE SHEET LENS: write, then reload the page around it. There is no queue
  // outside play mode and nothing here is optimistic.
  if (!C.playMode) return spendInSheetView(p, pool, cur, label);

  // AT THE TABLE IT IS OPTIMISTIC NOW, like every other press in play mode. It
  // used to await the write before deducting, which made it the one play action
  // a dropped connection silently swallowed: the spell was cast, the table
  // moved on, and the sheet still showed the P.P.E. unspent. The cost comes off
  // first and the write follows it.
  //
  // AND IT GOES OUT IN TURN with the pool presses (poolSends, above
  // adjustPool), because it is guarded on the number the press before it left.
  C.data[pool + '_current'] = cur - p.cost;
  paintPool(pool);
  // Spending is the commonest way to make the next ⚡ unaffordable, and play
  // mode never re-renders, so the buttons are re-read here.
  syncPowerBtns();
  const sent = poolSends.then(() => sendPowerUse(p, pool, cur, label));
  poolSends = sent.catch(() => {});
  return sent;
}

// GUARDED, the way a pool press is (sendPoolPress). The spend used to post its
// from/to without `guard`, and the events route writes `to` blindly then: a
// sheet showing 30 P.P.E. that the G.M. had set to 20 cast a 1-point spell and
// stored 29, the G.M.'s change gone without a word. A spend means "the cost
// out of what there is", so a refusal is re-made once on the server's number -
// or stopped, if that number can no longer pay for it.
async function sendPowerUse(p, pool, from, label, retried = false) {
  const key = pool + '_current';
  const note = `${p.name} −${p.cost} ${label}`;
  const spent = { [key]: { from, to: from - p.cost } };
  const logSpend = () => recordRoll('power', p.name,
    { die: 0, roll: 0, target: null, ok: null, note: `-${p.cost} ${label}` });
  try {
    await api(`characters/${id}/events`, jsonReq('POST', { kind: 'power', note, changes: { character: spent }, guard: true }));
    logSpend();
  } catch (err) {
    const theirs = err.status === 409 ? err.detail?.fields?.[key]?.theirs : undefined;
    if (!retried && typeof theirs === 'number') {
      C.data[key] = theirs;
      if (theirs < p.cost) {
        paintPool(pool);
        syncPowerBtns();
        flash(`${label} was changed elsewhere to ${theirs}: not enough for ${p.name}, which costs ${p.cost}.`, true);
        return;
      }
      C.data[key] = theirs - p.cost;
      paintPool(pool);
      syncPowerBtns();
      flash(`${label} was changed elsewhere to ${theirs}; spent from that.`);
      return sendPowerUse(p, pool, theirs, label, true);
    }
    if (err.status === undefined && await queueChange('power', note, spent)) {
      logSpend();
      renderQueueState(err);
      return;
    }
    C.data[key] = from;
    paintPool(pool);
    syncPowerBtns();
    flash('Failed: ' + err.message, true);
  }
}

// THE SHEET LENS WRITES AN ABSOLUTE NUMBER, so it carries the version it was
// read at, as every other sheet PATCH does (sendEdits). Without it a spend
// from a stale page wrote "what I showed, less the cost" over whatever was
// stored. A refusal re-reads the character and spends from what it holds now,
// once; a pool that can no longer pay is left as it is.
//
// The new version is kept only from an unrefused write. After a refusal
// somebody else has written since this page loaded, and taking the version
// would let an autosave typed before it skip its own per-field check.
async function spendInSheetView(p, pool, cur, label, expect = C.data.updated_at, retried = false) {
  const key = pool + '_current';
  try {
    const res = await api('characters/' + id, jsonReq('PATCH', {
      [key]: cur - p.cost, expect_updated_at: expect || undefined,
    }));
    if (!retried && res?.updated_at) C.data.updated_at = res.updated_at;
    C.data[key] = cur - p.cost;
    await load();
  } catch (err) {
    if (err.status === 409 && err.detail?.conflict && !retried) {
      let fresh;
      try { fresh = (await api('characters/' + id)).character; } catch (reread) {
        flash('Failed: ' + reread.message, true);
        return;
      }
      const theirs = fresh[key];
      if (typeof theirs !== 'number' || theirs < p.cost) {
        // After the reload, which redraws #msg.
        await load();
        flash(`${label} was changed elsewhere to ${theirs ?? 'nothing'}: not enough for ${p.name}, which costs ${p.cost}.`, true);
        return;
      }
      if (theirs !== cur) flash(`${label} was changed elsewhere to ${theirs}; spent from that.`);
      return spendInSheetView(p, pool, theirs, label, fresh.updated_at, true);
    }
    flash('Failed: ' + err.message, true);
  }
}

// One armour slot. Hoisted out of render() so addArmor can append a slot
// without rebuilding the page around it.
const ARMOR_KEYS = ['ar', 'mdc_current', 'mdc_max', 'weight', 'cost', 'prowl'];
const ARMOR_LABELS = { ar: 'A.R.', mdc_current: 'M.D.C.', mdc_max: 'of',
                       weight: 'Weight', cost: 'Cost', prowl: 'Prowl' };

function armorSlotHtml(a, i, w) {
  return `
    <div class="armor-slot">
      <div class="field"><span class="lbl">Armor</span><span class="dots"></span>
        <span class="val">${w ? `<input class="mini-in wide" data-armor="${i}" data-key="name" value="${escHtml(a.name ?? '')}">` : escHtml(a.name || '—')}</span></div>
      <div class="armor-stats">
        ${ARMOR_KEYS.map((k) => `
          <div class="field"><span class="lbl">${ARMOR_LABELS[k]}</span>
            <span class="val">${w ? `<input class="mini-in" data-armor="${i}" data-key="${k}" value="${escHtml(a[k] ?? '')}">` : escHtml(String(a[k] ?? '—'))}</span></div>`).join('')}
      </div>
      ${/* The armor STATS stay editable in play mode on purpose: mdc_current is
            what a hit lowers, and taking damage is the most at-the-table thing
            on this box. Only the destructive control is upkeep. */''}
      ${w ? `<button class="btn btn-sm btn-ghost noprint upkeep" data-armor-remove="${i}" onclick="removeArmor(+this.dataset.armorRemove)">Remove</button>` : ''}
    </div>`;
}

// An enchantment slug resolved against the catalog. Returns null rather than a
// placeholder for a slug nothing defines: a row that says "demon-slayer" is
// worse than a row that says nothing, because it looks like a name.
function enchantBySlug(slug) {
  return (C.enchantCatalog || []).find((e) => e.slug === slug) || null;
}

// What an enchantment adds, in the sheet's own words. `bonuses` is the same
// block a class or a skill uses, so this reads combat and saves the same way
// everything else does - flat numbers and dice both, since the Thunder Hammer's
// extra damage is 2D6 and not a 2.
function enchantEffect(e) {
  const bits = [];
  for (const group of ['combat', 'saves', 'attributes']) {
    for (const [k, v] of Object.entries(e.bonuses?.[group] || {})) {
      const n = typeof v === 'number' ? (v >= 0 ? `+${v}` : String(v)) : `+${v}`;
      bits.push(`${n} ${k.replace(/_/g, ' ')}`);
    }
  }
  return bits.join(', ');
}

// The enchantments an inventory row carries, under its name.
//
// Read-only for a player and editable by whoever can write the sheet, which is
// the owner or the GM - the same rule qty and equipped already follow. Nothing
// here invents a number: an enchantment with no `bonuses` shows its name alone,
// because most of them are abilities rather than modifiers and a number would
// be a lie about what the book grants.
function enchantHtml(it) {
  const slugs = Array.isArray(it.enchantments) ? it.enchantments : [];
  const rows = slugs.map((slug) => {
    const e = enchantBySlug(slug);
    if (!e) return '';
    const effect = enchantEffect(e);
    const drop = C.canWrite
      ? ` <button class="btn btn-sm btn-ghost upkeep" title="Remove this enchantment"
           onclick="removeEnchantment(${it.id}, '${escJs(slug)}')">✕</button>`
      : '';
    return `<div class="attr-note" style="margin-left:12px">↳ ${escHtml(e.name)}${
      effect ? ` <span class="muted">(${escHtml(effect)})</span>` : ''}${drop}</div>`;
  }).filter(Boolean).join('');

  const add = C.canWrite && (C.enchantCatalog || []).length
    ? `<div class="upkeep" style="margin-left:12px"><button class="btn btn-sm btn-ghost"
         onclick="addEnchantment(${it.id})">+ enchantment</button></div>`
    : '';
  return rows + add;
}

// The inventory table's rows. Hoisted for the same reason: an item change
// re-renders this and nothing else.
// ── a way out to the codex, from anything the catalog holds ──
//
// The codex opens one entry from `#<section>/<key>`, where the key is that
// section's own: the LOWER-CASED NAME for skills, spells, psionics, super
// abilities and Talents, the SLUG for gear and vessels. apps/codex/codex.js
// ("a link to one entry") is the other half of this contract and
// rendered-ui.mjs holds both ends to it.
//
// A small glyph after the name rather than the name itself: on this sheet the
// name is already a control - it opens the description inline, which is the
// quicker read mid-game. The codex is for the whole entry, and it opens in
// its own named tab (`target="codex"`, reused on every press) so leaving to
// read a spell never costs the sheet you are playing from.
//
// A custom item has no catalog row and gets nothing, so no link lands on
// "no entry by that name". noprint: a link is useless on paper.
const POWER_SECTION = { spell: 'spells', psionic: 'psionics', super: 'super-abilities', talent: 'talents' };
// How a held invocation is known, for a class that asks (BTS pp.99-100): stored
// as `form` on the spell by apps/character-creator/js/starting-invocations.js.
const SPELL_FORM_TEXT = { spell: 'known as a spell', ritual: 'known as a ritual',
  both: 'known as spell and ritual' };

function codexLink(section, key, label) {
  if (!section || key == null || String(key).trim() === '') return '';
  const href = `/apps/codex/#${section}/${encodeURIComponent(String(key).toLowerCase())}`;
  const what = escHtml(`${label} in the codex`);
  return `<a class="codex-jump noprint" href="${escHtml(href)}" target="codex" title="${what}" aria-label="${what}">↗</a>`;
}

function inventoryRowsHtml() {
  const w = C.canWrite;
  return C.items.map((it) => {
    const name = escHtml(it.item_name || it.custom_name);
    // `item_slug`, not `item_id` - see isWeapon() for why. Every row on this
    // sheet has been tagged "custom" since migration 046, including the
    // catalog-linked ones, which on production is all of them.
    const kind = it.item_slug ? '<span class="tag">catalog</span>' : '<span class="tag">custom</span>';
    const stats = itemStatsHtml(it);
    // The name becomes the control rather than adding a separate chevron, the
    // same choice the Powers tab made and for the same reason: it is the
    // biggest target in the row and the thing a player is already looking at. A
    // row with nothing to show keeps a plain span, so nothing offers a press
    // that does nothing.
    //
    // Which rows are open is held in state rather than read off the DOM,
    // because plenty of things repaint this table - changing a quantity does -
    // and a stat block that closed itself when you ticked `equipped` would read
    // as a bug. The key is the character_items id, which survives a repaint.
    const open = C.openItemDescs.has(it.id);
    const nameCell = stats
      ? `<button type="button" class="power-toggle" aria-expanded="${open}"
           aria-controls="idesc-${it.id}" onclick="toggleItemDesc(${it.id})">${name}</button>`
      : name;
    // `upkeep` and `read-value` are the pair that makes a row READABLE while
    // the editing is away (P5b). The mirror already existed for paper, under
    // the name `print-only`, and paper was simply the first place the control
    // had to go - play mode is the second. Same trade the pool widget already
    // makes at `body.play-mode .vital .val input`: hide the control, show the
    // value node, never leave the number invisible.
    const qty = w
      ? `<input type="number" class="upkeep" min="1" value="${it.qty}" onchange="patchItem(${it.id}, {qty: this.value})"><span class="read-value">×${it.qty}</span>`
      : `×${it.qty}`;
    const eq = w
      ? `<input type="checkbox" class="upkeep" ${it.equipped ? 'checked' : ''} onchange="patchItem(${it.id}, {equipped: this.checked})"><span class="read-value">${it.equipped ? '✔' : '—'}</span>`
      : (it.equipped ? '✔' : '');
    // Same as the wizard's equipment table: the glyph was the whole accessible
    // name, on every row. `name` is already escaped for an attribute - escHtml
    // escapes the quote now - so this needs no second pass.
    const rmLabel = `Remove ${name}`;
    // Back to the party (items/[itemId]/stash.js): only for a character in a
    // campaign, and not for an enchanted item - the stash has nowhere to keep
    // its enchantments, and the server refuses it for that reason.
    const enchanted = Array.isArray(it.enchantments) && it.enchantments.length > 0;
    const giveLabel = `Give ${name} to the party stash`;
    const give = w && C.data?.campaign_id && !enchanted
      ? `<button class="btn btn-sm btn-ghost upkeep" aria-label="${giveLabel}" title="${giveLabel}"
          onclick="giveToStash(${it.id})">to stash</button>` : '';
    const rm = w ? `<td class="inv-acts">${give}<button class="btn btn-sm btn-ghost upkeep" aria-label="${rmLabel}" title="${rmLabel}"
      onclick="removeItem(${it.id})">✕</button></td>` : '<td></td>';
    // The block is its own row spanning the table rather than living inside the
    // name cell: a stat block in a 5-column table's first column would set the
    // column's width for every other row.
    const statsRow = stats
      ? `<tr class="item-desc-row" id="idesc-${it.id}"${open ? '' : ' hidden'}>
           <td colspan="5">${stats}</td></tr>`
      : '';
    const jump = it.item_slug ? codexLink('gear', it.item_slug, it.item_name || it.item_slug) : '';
    return `<tr><td>${nameCell}${jump} ${kind}${enchantHtml(it)}</td><td>${qty}</td><td>${eq}</td>
      <td class="muted small">${escHtml(it.notes || '')}</td>${rm}</tr>${statsRow}`;
  }).join('');
}

// What a held catalog item IS, from the row the sheet already joined. A custom
// item has nothing here and gets no toggle.
//
// This is the gear half of docs/plans/20-power-descriptions.md: the same
// argument, one catalog over. The whole stat block rides with the character -
// 116 held rows across every character on production - so opening one costs no
// request, which is the point when the wifi at somebody's kitchen table does
// not work.
function itemStatsHtml(it) {
  if (!it.item_slug) return '';
  // Only the fields this row actually has; a bedroll should not print an empty
  // A.R. Mirrors the codex's own stat block, deliberately - the same item read
  // in two places should not look like two different items.
  const dmg = it.item_damage && it.item_is_mega_damage && !/M\.?D\.?/i.test(String(it.item_damage))
    ? `${it.item_damage} (M.D.)` : it.item_damage;
  const pairs = [['Damage', dmg], ['Range', it.item_range], ['Payload', it.item_payload],
                 ['Rate of fire', it.item_rate_of_fire], ['A.R.', it.item_ar],
                 ['S.D.C.', it.item_sdc], ['M.D.C.', it.item_mdc],
                 ['Weight', it.item_weight_lbs != null ? `${it.item_weight_lbs} lbs` : null],
                 ['Cost', itemCost(it)]]
    .filter(([, v]) => v != null && String(v).trim() !== '');
  const desc = it.item_description && String(it.item_description).trim();
  if (!pairs.length && !desc) return '';
  return `${pairs.length ? `<dl class="codex-stats">${pairs
      .map(([k, v]) => `<dt>${escHtml(k)}</dt><dd>${escHtml(v)}</dd>`).join('')}</dl>` : ''}
    ${desc ? `<div class="power-desc">${escHtml(desc)}</div>` : ''}
    ${it.item_cost_note ? `<p class="note small">Price: ${escHtml(it.item_cost_note)}</p>` : ''}
    ${it.item_source_book ? `<p class="muted small">${escHtml(it.item_source_book)}</p>` : ''}`;
}

// Credits in Rifts, gold in Palladium Fantasy; a NULL or `both` system is
// unrestricted and reads as credits, the same way every picker treats it. A
// NULL cost is a FINISHED row - books print issued kit and unique artifacts
// with no price at all - so it shows nothing rather than an em dash that reads
// as missing data.
function itemCost(it) {
  if (it.item_cost == null) return null;
  // Three coins across the games; the fallback stays credits because a NULL or
  // `both` system is overwhelmingly Rifts here, and Splicers' micro-disc
  // credits (p.129) fall to it too. Dead Reign prints pre-apocalypse dollar
  // prices (p.107). Same rule as codex.js's money(), and for the same reason -
  // BOOK-INGEST-AUDIT F73.
  const dollars = ['nightbane', 'heroes-unlimited', 'dead-reign', 'beyond-the-supernatural', 'ninjas-and-superspies'];
  const unit = it.item_system === 'palladium-fantasy' ? 'gold'
    : dollars.includes(it.item_system) ? 'dollars' : 'cr.';
  return `${Number(it.item_cost).toLocaleString('en-US')}${it.item_cost_note ? '+' : ''} ${unit}`;
}

// ── vessels ──
//
// A vessel is not an inventory line, so it does not render as one: it gets its
// own block under the Equipment table, with M.D.C. BY LOCATION, which is the
// thing `gear` never had a shape for and the reason `vehicles` is three tables.
//
// The maxima come from the catalog (`v.locations`) and the damage from the
// character (`v.mdc_current`, keyed by location name). A location absent from
// that object is undamaged, so the input shows the maximum and stores nothing
// until somebody types.

// One location's current M.D.C. against its printed maximum. `mdc` is NULL
// where the book prints a formula instead, and `mdc_note` carries it - so a row
// with no number shows the note and offers no input, rather than inviting
// somebody to track damage against a maximum nobody knows.
function vesselLocationHtml(v, loc) {
  const w = C.canWrite;
  const cur = Object.prototype.hasOwnProperty.call(v.mdc_current || {}, loc.location)
    ? v.mdc_current[loc.location] : null;
  const shown = cur != null ? cur : loc.mdc;
  if (loc.mdc == null) {
    return `<div class="field"><span class="lbl">${escHtml(loc.location)}</span><span class="dots"></span>
      <span class="val muted small">${escHtml(loc.mdc_note || '—')}</span></div>`;
  }
  const val = w
    ? `<input class="mini-in" type="number" value="${escHtml(String(shown ?? ''))}"
         data-vessel="${v.id}" data-loc="${escHtml(loc.location)}"
         onchange="patchVesselMdc(${v.id}, this.dataset.loc, this.value)">`
    : escHtml(String(shown ?? '—'));
  // The maximum is printed beside the input rather than as a placeholder: a
  // placeholder disappears the moment anything is typed, and "180 of 270" is
  // the number a player needs while the armour is coming apart.
  return `<div class="field"><span class="lbl">${escHtml(loc.location)}</span><span class="dots"></span>
    <span class="val">${val} <span class="muted small">of ${loc.mdc}</span></span></div>`;
}

function vesselHtml(v) {
  const w = C.canWrite;
  const name = v.vehicle_name || v.custom_name;
  const open = C.openVessels.has(v.id);
  const kind = v.vehicle_slug ? '<span class="tag">catalog</span>' : '<span class="tag">custom</span>';
  const cls = v.vehicle_class ? `<span class="muted small">${escHtml(v.vehicle_class)}</span>` : '';
  const locs = (v.locations || []).filter((l) => l.mdc != null || l.mdc_note);
  const weps = v.weapons || [];
  const rm = w ? `<button class="btn btn-sm btn-ghost noprint" aria-label="Remove ${escHtml(name)}"
      title="Remove ${escHtml(name)}" onclick="removeVessel(${v.id})">✕</button>` : '';

  return `<div class="vessel${open ? ' open' : ''}">
    <div class="vessel-head">
      <button type="button" class="power-toggle" aria-expanded="${open}" aria-controls="vessel-${v.id}"
        onclick="toggleVessel(${v.id})">${escHtml(v.nickname || name)}</button>${
        v.vehicle_slug ? codexLink('vehicles', v.vehicle_slug, name) : ''}
      ${v.nickname ? `<span class="muted small">${escHtml(name)}</span>` : ''}
      ${kind} ${cls}${rm}
    </div>
    <div id="vessel-${v.id}"${open ? '' : ' hidden'}>
      ${locs.length ? `<div class="codex-sub">M.D.C. by location</div>
        ${locs.map((l) => vesselLocationHtml(v, l)).join('')}` : ''}
      ${weps.length ? `<div class="codex-sub">Weapon systems</div>
        ${weps.map((wp) => {
          const bits = [['Damage', wp.damage], ['Range', wp.range], ['Rate of fire', wp.rate_of_fire],
                        ['Payload', wp.payload], ['Bonus', wp.bonus]]
            .filter(([, x]) => x != null && String(x).trim() !== '');
          return `<div class="codex-weapon">
            <div class="codex-weapon-name">${wp.ordinal != null ? escHtml(wp.ordinal + '. ') : ''}${escHtml(wp.name)}</div>
            ${bits.length ? `<dl class="codex-stats">${bits.map(([k, x]) =>
              `<dt>${escHtml(k)}</dt><dd>${escHtml(x)}</dd>`).join('')}</dl>` : ''}
          </div>`;
        }).join('')}` : ''}
      ${v.notes ? `<p class="note small">${escHtml(v.notes)}</p>` : ''}
      ${v.vehicle_source_book ? `<p class="muted small">${escHtml(v.vehicle_source_book)}</p>` : ''}
    </div>
  </div>`;
}

// A Splicer's constructs (`characters.bio_e`), each with what its Bio-E bought
// and its statistics after those purchases: js/bio-e.js deriveConstruct sums
// the printed base (Host Armor, Splicers pp.70-72) and every held item's
// `effects`. Dice stay dice: nothing stores what the base came up. DISPLAY
// ONLY: a construct's M.D.C. is not a pool tracked in play.
function constructsHtml(list) {
  const R = C.bioERules;
  if (!R) return '<p class="muted small">The construct rules did not load, so its statistics are not shown.</p>';
  const seen = {};
  return list.map((e, i) => {
    const d = R.deriveConstruct(e, C.bioECatalog || []);
    const copies = list.filter((x) => x?.construct === e?.construct).length;
    seen[d.construct] = (seen[d.construct] || 0) + 1;
    const name = R.constructLabel(d.construct) + (copies > 1 ? ' ' + seen[d.construct] : '');
    const text = R.statText;
    const sign = (s) => text(s)?.replace(/^(?=\d)/, '+') ?? '';
    const items = d.items.map((it) => `${escHtml(it.name)}${it.count > 1 ? ` ×${it.count}` : ''}${
      it.damage ? ` <span class="muted">(${escHtml(it.damage)})</span>` : ''}`)
      .concat(d.unknown.map((s) => `${escHtml(s)} <span class="muted">(not in the catalog)</span>`)).join(', ');
    // Splicer P.S. is Robotic Strength (p.72).
    const stats = [['P.S.', d.ps ? `${escHtml(text(d.ps))} <span class="muted small">Robot</span>` : null],
                   ['Running', d.speed ? `${escHtml(text(d.speed))} mph` : null]]
      .filter(([, v]) => v);
    const bonusRows = Object.entries(d.bonuses).flatMap(([group, keys]) =>
      Object.entries(keys).map(([k, s]) => `${escHtml(k)} ${escHtml(sign(s))}${group === 'combat' ? '' : ` <span class="muted small">${escHtml(group)}</span>`}`));
    return `<div class="construct"${i > 0 ? ' style="margin-top:14px"' : ''}>
      <div class="codex-sub">${escHtml(name)}${d.metabolism ? ` <span class="muted small">${escHtml(d.metabolism)}</span>` : ''}</div>
      ${d.locations.length ? `<table class="construct-mdc"><thead><tr><th>Location</th><th>M.D.C.</th><th>Per level</th></tr></thead>
        <tbody>${d.locations.map((l) => `<tr><td>${escHtml(l.label)}</td><td>${escHtml(text(l))}</td>
          <td class="muted small">${escHtml(l.per_level || '')}</td></tr>`).join('')}</tbody></table>` : ''}
      ${stats.length ? `<dl class="codex-stats">${stats.map(([k, v]) => `<dt>${escHtml(k)}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}
      ${bonusRows.length ? `<p class="small"><b>Bonuses:</b> ${bonusRows.join(', ')}</p>` : ''}
      <p class="small"><b>Bio-E items:</b> ${items || '<span class="muted">none bought</span>'}</p>
      ${d.page ? `<p class="muted small">Base statistics: Splicers pp.${escHtml(d.page)}; dice as printed, plus Bio-E.</p>` : ''}
    </div>`;
  }).join('');
}

function vesselsHtml() {
  const rows = (C.vehicles || []).map(vesselHtml).join('');
  return rows || '<p class="muted small">No vessel.</p>';
}

function toggleVessel(vid) {
  // NOT `box`: js/sheet-layout.js exports a helper of that name and the smoke
  // test fails a sheet.js that redefines one of its names, drift being how the
  // two files came apart last time. togglePowerDesc carries the same warning.
  const panel = document.getElementById('vessel-' + vid);
  if (!panel) return;
  const opening = panel.hasAttribute('hidden');
  if (opening) panel.removeAttribute('hidden'); else panel.setAttribute('hidden', '');
  if (opening) C.openVessels.add(vid); else C.openVessels.delete(vid);
  const btn = document.querySelector('[aria-controls="vessel-' + vid + '"]');
  if (btn) btn.setAttribute('aria-expanded', String(opening));
}

// The picker's list, fetched once and only when somebody opens the control.
// `vehicles-index` is name and class only - about 10 KB when this was written
// (2026-09-09), against 106.8 KB for the section carrying every location and
// weapon system. Putting names in a dropdown (127 that day) does not need the
// location rows (1,238 that day).
async function loadVesselCatalog() {
  if (C.vesselCatalog) return C.vesselCatalog;
  try {
    const res = await api('codex?section=vehicles-index');
    C.vesselCatalog = res['vehicles-index'] || [];
  } catch { C.vesselCatalog = []; }
  return C.vesselCatalog;
}

async function openVesselPicker() {
  await loadVesselCatalog();
  fillVesselPicker();
}

// Apart from the fetch so a render can refill a picker that was already open.
function fillVesselPicker() {
  const list = C.vesselCatalog;
  const sel = $('add-vessel');
  if (!sel || !list) return;
  if (!list.length) { sel.innerHTML = '<option value="">— none available —</option>'; return; }
  sel.innerHTML = '<option value="">— catalog —</option>' + list.map((v) =>
    `<option value="${escHtml(v.slug)}">${escHtml(v.name)}${
      v.vehicle_class ? ` (${escHtml(v.vehicle_class)})` : ''}</option>`).join('');
}

async function addVessel() {
  const slug = $('add-vessel')?.value || '';
  const custom = $('add-vessel-name')?.value.trim() || '';
  const nickname = $('add-vessel-nick')?.value.trim() || '';
  if (!slug && !custom) { fieldErr('add-vessel-name', 'Pick a vessel from the catalog, or type a name.'); return; }
  fieldErr('add-vessel-name', '');
  try {
    await api('characters/' + id + '/vehicles',
      jsonReq('POST', slug ? { slug, nickname } : { custom_name: custom, nickname }));
    await refreshVessels();
  } catch (err) { flash('Failed: ' + err.message, true); }
}

// Undo rather than confirm, as removeItem - see js/undo-toast.js.
function removeVessel(vid) {
  const all = C.vehicles || [];
  const at = all.findIndex((x) => x.id === vid);
  if (at < 0) return;
  const v = all[at];
  const paint = () => { const list = $('vessel-list'); if (list) list.innerHTML = vesselsHtml(); };
  undoable({
    label: v.nickname || v.vehicle_name || v.custom_name || 'the vessel',
    hide: () => { removing.vehicles.add(vid); C.vehicles = (C.vehicles || []).filter((x) => x.id !== vid); paint(); },
    restore: () => { removing.vehicles.delete(vid); C.vehicles = C.vehicles || []; C.vehicles.splice(Math.min(at, C.vehicles.length), 0, v); paint(); },
    commit: async (keepalive) => {
      await api('characters/' + id + '/vehicles/' + vid, { method: 'DELETE', keepalive });
      if (!keepalive) await refreshVessels();
    },
  });
}

// One location's damage, sent as that location alone with the number it
// replaces: {location, mdc: {from, to, absent}}. The route stores it only if
// the location still holds `from`. The whole object used to go, as this page
// had read it, so a player and the G.M. on two locations of one vessel each
// put the other's back.
//
// The edit goes into state at once, and the requests go one at a time. A
// request that fails takes its number back off the page, unless that location
// has been typed into since.
//
// `from` is what the SERVER holds, which is not always what the page showed
// before this edit: a location typed into twice has the first number on the
// page while the server may never get it. So the first edit to a location
// writes down what was there, each answer moves it on, and it is forgotten
// when nothing for that location is on its way.
let vesselSends = Promise.resolve();
const vesselBase = new Map();
async function patchVesselMdc(vid, location, value) {
  const v = (C.vehicles || []).find((x) => x.id === vid);
  if (!v) return;
  v.mdc_current ||= {};
  const had = hasKey(v.mdc_current, location), from = v.mdc_current[location];
  const n = parseInt(value, 10);
  const wrote = Number.isFinite(n) ? n : undefined;
  if (wrote !== undefined) v.mdc_current[location] = wrote; else delete v.mdc_current[location];
  repaintHitTo();
  const key = vid + '\n' + location;
  if (!vesselBase.has(key)) vesselBase.set(key, { had, from, waiting: 0 });
  const base = vesselBase.get(key);
  base.waiting++;
  const send = vesselSends.then(() =>
    api('characters/' + id + '/vehicles/' + vid, jsonReq('PATCH', {
      location, mdc: { from: base.had ? base.from : null, to: wrote ?? null, absent: !base.had },
    })));
  vesselSends = send.catch(() => {});
  try {
    await send;
    base.had = wrote !== undefined; base.from = wrote;
  } catch (err) {
    if (err.status === 409 && err.detail?.conflict) { await vesselClash(location, value, err); return; }
    if (v.mdc_current[location] === wrote) {
      if (had) v.mdc_current[location] = from; else delete v.mdc_current[location];
      paintVesselInput(vid, location); repaintHitTo();
    }
    flash('Failed: ' + err.message, true);
  } finally {
    if (!--base.waiting) vesselBase.delete(key);
  }
}

// Refused: somebody else changed this location first. The vessels are read
// again, so the page shows what is stored, and the number that was typed is
// said back, because the redraw has just taken it off the page.
async function vesselClash(location, typed, err) {
  try { await refreshVessels(); } catch { /* the message below still stands */ }
  repaintHitTo();
  const theirs = err.detail.theirs;
  const typedText = String(typed ?? '').trim();
  flash(`${location} was changed somewhere else${
    'theirs' in err.detail ? (theirs == null ? ', back to undamaged' : ` to ${theirs}`) : ''
  }, so your ${typedText === '' ? 'blank' : typedText} was not saved. The sheet shows what is stored now. Type yours again if it still stands.`, true);
}

// Repaint only the vessel block, for the reason refreshInventory exists: a full
// load() would replace C.data and discard anything typed into the sheet.
async function refreshVessels() {
  // Not while a vessel edit is on its way, and not from a read that one was
  // typed during: either redraws the block from before the edit was stored.
  let res, turn;
  do { turn = vesselSends; await turn; res = await api('characters/' + id); } while (turn !== vesselSends);
  C.vehicles = stillHere('vehicles', res.vehicles);
  const list = $('vessel-list');
  if (list) list.innerHTML = vesselsHtml();
}

// Refresh the inventory from the server and repaint only that table.
//
// These used to call load(), which refetches the character and replaces C.data
// wholesale — so adding an item silently discarded anything typed into the
// combat, saves or bio fields. keepEdits() could not help, because load()
// overwrote the state it had just saved.
async function refreshInventory() {
  const res = await api('characters/' + id);
  C.items = stillHere('items', res.items);
  const body = $('inv-rows');
  if (body) {
    body.innerHTML = inventoryRowsHtml() || '<tr><td class="muted" colspan="5">Empty.</td></tr>';
  }
  // The weapon cards are drawn from these rows and are in the page in both
  // modes (switching is a class flip). Only Draw used to repaint them, so a
  // weapon added, equipped, counted or removed on the Gear tab left them stale.
  repaintPlayWeapons();
}

// ─── targeted updates ───
//
// The sheet used to re-render wholly on every edit, which discarded whatever
// was typed into the other inputs. keepEdits() existed to collect and restore
// them — a patch around the architecture rather than a fix, and one that every
// new interactive block had to remember to participate in.
//
// These two paths update in place instead. Nothing else is touched, so unsaved
// edits elsewhere simply survive: the DOM is the source of truth for them until
// autosave reads it back with collectSections() - UI-AUDIT F38.
//
// Everything else — load, save, level-up, switching character — still does a
// full render. Correctness over cleverness.

function addArmor() {
  const list = $('armor-list');
  if (!list) return;
  const i = list.querySelectorAll('.armor-slot').length;
  list.insertAdjacentHTML('beforeend', armorSlotHtml({ name: '' }, i, C.canWrite));
  $('armor-empty')?.remove();
}

function removeArmor(i) {
  const list = $('armor-list');
  const slot = list?.querySelectorAll('.armor-slot')[i];
  if (!slot) return;
  slot.remove();
  // collectSections() reads data-armor as an array index, so the slots after
  // the removed one have to close the gap.
  reindexArmor();
  // Removing a slot is an edit with no keystroke behind it.
  markDirty('armor');
}

function reindexArmor() {
  const slots = $('armor-list')?.querySelectorAll('.armor-slot') || [];
  slots.forEach((slot, i) => {
    for (const input of slot.querySelectorAll('input[data-armor]')) input.dataset.armor = i;
    const btn = slot.querySelector('button[data-armor-remove]');
    if (btn) btn.dataset.armorRemove = i;
  });
}

// Reads the section inputs back out of the DOM. Blank means "no override" —
// the value falls back to the derived default rather than being stored as 0.
function collectSections() {
  const out = { bio: {}, combat: {}, saves: {} };
  // Selects as well as inputs: alignment is a picker, and matching only
  // `input[data-sec]` would drop it on every save without saying so.
  for (const el of document.querySelectorAll('input[data-sec], select[data-sec]')) {
    const v = el.value.trim();
    if (v !== '') out[el.dataset.sec][el.dataset.key] = v;
  }
  const armor = [];
  for (const el of document.querySelectorAll('input[data-armor]')) {
    const i = +el.dataset.armor;
    (armor[i] ||= {})[el.dataset.key] = el.value.trim();
  }
  out.armor = armor.filter((a) => a && Object.values(a).some((v) => v !== ''));
  return out;
}

// ─── Autosave (UI-AUDIT F38) ───
//
// The section inputs (bio, combat, saves, armour), the notes and the pool
// numbers save themselves. There was a Save button, and every action that
// redrew the sheet first - adding an item or a journal entry, logging XP,
// spending a banked pick, a sheet-mode power use - rebuilt those inputs from
// the stored copy, so anything typed and not yet saved vanished without a word.
//
// Text saves AS_DELAY after the last keystroke. A pool number saves when the
// field is LEFT, because a pause half-way through typing "14" would otherwise
// write 1 into a pool the whole table can see.
//
// ONLY WHAT WAS EDITED IS SENT. The server replaces a JSON section whole, so a
// section is the unit; a pool is its own field. Save sent everything at once,
// which put this tab's idea of every pool into every bio edit.
//
// THE VERSION GUARD STAYS, AND IS JUDGED PER FIELD. The PATCH carries
// expect_updated_at, so two people on one sheet still cannot overwrite each
// other in silence. But every play event that moves a pool moves updated_at
// too (events.js), and this tab never learns the new value from one - so Save
// was refused after any damage, stepper or rest in play mode. A refusal now
// re-reads the character and compares only the fields being saved with what
// they held when editing began: untouched by anyone else, it retries against
// the new version; changed, it stops and asks - Keep mine or Use theirs - with
// the typed values still on screen. The same yours-or-theirs choice a
// conflicting pool already offers (js/sheet-layout.js).
const AS_DELAY = 1500;
const AS_SECTIONS = ['bio', 'combat', 'saves', 'armor'];
const AS = { dirty: new Set(), base: {}, timer: null, busy: null, state: 'idle', detail: '', conflict: null };
const AS_LABELS = {
  bio: 'Bio', combat: 'Combat', saves: 'Saving throws', armor: 'Armour', notes: 'Notes',
  ...Object.fromEntries(SHEET_POOLS.map(([k, l]) => [k + '_current', l])),
};

const sameValue = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const cloneValue = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));

// The stored field an input feeds, or null for one autosave does not own - the
// journal, the add-item form and the level-up inputs are actions, not fields.
function autosaveKey(el) {
  if (!C.canWrite || !el || !el.dataset) return null;
  if (el.dataset.sec) return el.dataset.sec;
  if (el.dataset.armor != null) return 'armor';
  if (el.id === 'stat-notes') return 'notes';
  const m = /^stat-(\w+)$/.exec(el.id || '');
  // While a second form shows, its S.D.C. and hit point cards hold THAT form's
  // values, and saving them as the first form's columns would put one body's
  // damage on the other. saveFormPools owns them then (F74).
  if (m && formOn() && FORM_POOLS.includes(m[1])) return null;
  return m && SHEET_POOLS.some(([k]) => k === m[1]) ? m[1] + '_current' : null;
}

// delay null marks the field without scheduling a save - a pool mid-typing.
function markDirty(key, delay = AS_DELAY) {
  if (!key) return;
  if (!(key in AS.base)) AS.base[key] = cloneValue(C.data?.[key]);
  AS.dirty.add(key);
  if (!AS.conflict) setAutosave('pending');
  if (delay != null) scheduleAutosave(delay);
}

function scheduleAutosave(delay = AS_DELAY) {
  clearTimeout(AS.timer);
  AS.timer = setTimeout(() => { AS.timer = null; saveNow(); }, delay);
}

// What the DOM holds for these fields, in the shape the PATCH takes. A field
// whose inputs are not on the page is left out rather than read as empty: an
// empty read of the bio would be a request to erase it.
function pendingValues(keys) {
  const out = {};
  const present = (k) => (k === 'armor' ? !!$('armor-list') : !!document.querySelector(`[data-sec="${k}"]`));
  const sections = keys.some((k) => AS_SECTIONS.includes(k)) ? collectSections() : null;
  for (const k of keys) {
    if (AS_SECTIONS.includes(k)) {
      if (present(k)) out[k] = sections[k];
    } else if (k === 'notes') {
      const el = $('stat-notes');
      if (el) out.notes = el.value;
    } else {
      const el = $('stat-' + k.replace(/_current$/, ''));
      if (el) out[k] = el.value === '' ? null : Math.trunc(Number(el.value));
    }
  }
  return out;
}

// Mirror a write into C.data. Pools are clamped exactly as the PATCH clamps
// them (0 to the pool's max), so the screen shows what was stored.
//
// THE MAXIMUM IS poolMax, the one every other reader of a pool asks. This read
// `ppe_max` off the data, which is the ROLLED value: a character who had
// burned P.P.E. out of the base could type the old maximum, see it stay on
// screen, and find the smaller number the server had stored after a reload.
function applyToData(vals) {
  for (const [k, v] of Object.entries(vals)) {
    if (k.endsWith('_current') && v != null && Number.isFinite(v)) {
      const max = poolMax(C.data, k.replace(/_current$/, ''));
      C.data[k] = Math.max(0, typeof max === 'number' ? Math.min(v, max) : v);
    } else {
      C.data[k] = v;
    }
  }
}

// First thing render() does: whatever is typed and unsaved goes into C.data,
// so the rebuilt inputs come back holding it rather than the stored copy.
// Centralised here rather than asked of every caller of render(), which is the
// shape keepEdits() had and why it was retired.
function holdTypedEdits() {
  if (AS.dirty.size && C.data) applyToData(pendingValues([...AS.dirty]));
}

// ─── What render() must not eat ───
//
// render() rebuilds the page from C, so a value that lives only in an input is
// gone after it. holdTypedEdits covers the fields autosave owns. The rest are
// actions half filled in: a journal entry being written, an item about to be
// added, a grant's reason, an XP figure, the level-up panel's numbers and its
// spell selects. One keystroke in the inventory filter cleared all of them,
// and choosing a skill at level-up cleared the spell chosen a moment before.
//
// So what was typed is read off the page before the rebuild and put back after
// it, by id. Only a control that differs from what its markup gave it: an
// untouched one has nothing to carry, and its rebuilt copy may hold news.
//
// A HANDLER THAT HAS USED A DRAFT DROPS IT FIRST (dropDrafts), or its own
// success would put the text it just sent back in the box.
//
// NOT the controls something else owns: a pool card (autosave, or
// saveFormPools while a second form shows), and the pickers and filters whose
// value is in C. setSkillPick counts on render() to put a refused <select>
// back where it was, and a restore here would undo that.
const DRAFT_ELSEWHERE = /^stat-|-pick-\d+$|-lang-\d+$|-filter$/;
const DRAFT_CONTROLS = '#app input[id], #app select[id], #app textarea[id]';
const isTick = (el) => el.type === 'checkbox' || el.type === 'radio';
const firstOption = (el) => [...el.options].find((o) => o.defaultSelected) || el.options[0];

// What a control holds that its markup did not give it, or null.
function draftOf(el) {
  if (isTick(el)) return el.checked !== el.defaultChecked ? ['checked', el.checked] : null;
  if (el.tagName === 'SELECT') {
    const first = firstOption(el);
    return first && el.value !== first.value ? ['value', el.value] : null;
  }
  return el.value !== el.defaultValue ? ['value', el.value] : null;
}

function heldDrafts() {
  const out = [];
  for (const el of document.querySelectorAll(DRAFT_CONTROLS)) {
    if (DRAFT_ELSEWHERE.test(el.id) || autosaveKey(el)) continue;
    const d = draftOf(el);
    if (d) out.push([el.id, ...d]);
  }
  return out;
}

// A control that is no longer on the page takes its draft with it, and so does
// a <select> that no longer offers what was chosen.
function restoreDrafts(drafts) {
  if (!drafts.length) return;
  // The vessel picker is filled on focus, so its rebuilt copy has no options.
  if (drafts.some(([elId]) => elId === 'add-vessel')) fillVesselPicker();
  for (const [elId, prop, v] of drafts) {
    const el = $(elId);
    if (!el) continue;
    if (el.tagName === 'SELECT' && ![...el.options].some((o) => o.value === v)) continue;
    el[prop] = v;
  }
  syncGmPowerName();
}

// Back to what the markup gave them, so the next render carries nothing over.
function dropDrafts(ids) {
  for (const el of document.querySelectorAll(DRAFT_CONTROLS)) {
    if (!ids.test(el.id)) continue;
    if (isTick(el)) el.checked = el.defaultChecked;
    else if (el.tagName === 'SELECT') el.value = firstOption(el)?.value ?? '';
    else el.value = el.defaultValue;
  }
}

async function saveNow() {
  if (AS.busy) await AS.busy;
  if (!AS.dirty.size) return true;
  if (AS.conflict || !C.canWrite) return false;
  clearTimeout(AS.timer); AS.timer = null;
  const vals = pendingValues([...AS.dirty]);
  const keys = Object.keys(vals);
  AS.dirty.clear();
  if (!keys.length) return true;
  setAutosave('saving');
  AS.busy = sendEdits(keys, vals).finally(() => { AS.busy = null; });
  const ok = await AS.busy;
  if (ok && AS.dirty.size && !AS.conflict) scheduleAutosave();
  return ok && !AS.dirty.size;
}

async function sendEdits(keys, vals, retried = false) {
  try {
    const res = await api('characters/' + id, jsonReq('PATCH', {
      ...vals, expect_updated_at: C.data.updated_at || undefined,
    }));
    if (res?.updated_at) C.data.updated_at = res.updated_at;
    const armorWas = C.data.armor || [];
    applyToData(vals);
    if (keys.includes('armor')) armorSaved(armorWas);
    // Typed into again while this was in flight: the new baseline is what was
    // just stored, not what it was before.
    for (const k of keys) {
      if (AS.dirty.has(k)) AS.base[k] = cloneValue(C.data[k]);
      else delete AS.base[k];
      if (k.endsWith('_current')) paintPool(k.replace(/_current$/, ''));
    }
    setAutosave(AS.dirty.size ? 'pending' : 'saved');
    return true;
  } catch (err) {
    // The keys go back to dirty only where this gives up. saveNow cleared
    // them, so one that is dirty by now was typed into again while the request
    // or the re-read was in flight. Marking them all here and clearing them
    // all before the retry cleared that one too: the retry stored the older
    // text, the line said saved, and the newer text was never sent.
    const unsent = () => { for (const k of keys) AS.dirty.add(k); };
    if (err.status === 409 && err.detail?.conflict && !retried) {
      let fresh;
      try { fresh = (await api('characters/' + id)).character; } catch (reread) {
        unsent(); setAutosave('offline', whyUnsent(reread) || ''); scheduleAutosave(5000); return false;
      }
      const clash = keys.filter((k) => !sameValue(fresh[k], AS.base[k]));
      if (!clash.length) {
        C.data.updated_at = fresh.updated_at;
        return sendEdits(keys, vals, true);
      }
      unsent();
      holdConflict(clash, fresh);
      return false;
    }
    unsent();
    if (err.status === undefined) {
      // Never arrived. Nothing is lost - it is still typed and still dirty.
      // WHY it never arrived goes with it (whyUnsent): a typed edit lives only
      // in this page, so the line must not send a signed-out player to reload.
      setAutosave('offline', whyUnsent(err) || '');
      scheduleAutosave(5000);
      return false;
    }
    const details = errorDetails(err);
    setAutosave('error', err.message + (details.length ? ' — ' + details.join('; ') : ''));
    return false;
  }
}

function holdConflict(fields, fresh) {
  const theirs = { updated_at: fresh.updated_at };
  for (const k of fields) theirs[k] = cloneValue(fresh[k]);
  AS.conflict = { fields, theirs };
  setAutosave('conflict');
}

// An explicit overwrite of the other side's change to these fields.
async function keepMyEdits() {
  const c = AS.conflict;
  if (!c) return;
  AS.conflict = null;
  C.data.updated_at = c.theirs.updated_at;
  for (const k of c.fields) AS.base[k] = cloneValue(c.theirs[k]);
  await saveNow();
}

async function useTheirEdits() {
  AS.conflict = null;
  AS.dirty.clear();
  AS.base = {};
  setAutosave('idle');
  await load();
}

// Before load() replaces C.data: save what is typed. If it cannot be saved,
// hand it back so it can be carried across the reload instead of dropped.
async function settleEdits() {
  if (!AS.dirty.size || !C.data) return null;
  const held = pendingValues([...AS.dirty]);
  return (await saveNow()) ? null : held;
}

// After a reload, with edits that could not be saved: the reload has just moved
// C.data.updated_at to the server's, so the version guard can no longer see a
// change somebody else made. Judge the held fields against their baseline here,
// the same test a refusal gets, and put the typed values back on top.
function carryHeldEdits(held) {
  const clash = Object.keys(held).filter((k) => !sameValue(C.data[k], AS.base[k]));
  if (clash.length && !AS.conflict) holdConflict(clash, C.data);
  applyToData(held);
}

function autosaveText() {
  switch (AS.state) {
    case 'pending': return 'Unsaved changes…';
    case 'saving': return 'Saving…';
    case 'saved': return 'All changes saved';
    // NOT "reload the page", which is what the queue says: a queued change
    // survives a reload and a typed edit does not. Another tab signs this one
    // in, and the retry already scheduled then sends it.
    case 'offline': return AS.detail === 'signin'
      ? 'Not saved yet — you are signed out. Sign in from another tab and this will save.'
      : AS.detail === 'server'
        ? 'Not saved yet — the server is not answering. Retrying. If this lasts, sign in from another tab: you may be signed out.'
        : 'Not saved yet — no connection. Retrying.';
    case 'error': return 'Not saved: ' + escHtml(AS.detail);
    case 'conflict': return `Not saved: ${escHtml(AS.conflict.fields.map((k) => AS_LABELS[k] || k).join(', '))}
      changed somewhere else.
      <button type="button" class="btn btn-sm" onclick="keepMyEdits()">Keep mine</button>
      <button type="button" class="btn btn-sm btn-ghost" onclick="useTheirEdits()">Use theirs</button>`;
    default: return 'Changes save automatically';
  }
}

function setAutosave(state, detail = '') {
  AS.state = state;
  AS.detail = detail;
  const el = $('autosave');
  if (!el) return;
  el.innerHTML = autosaveText();
  el.classList.toggle('err', state === 'conflict' || state === 'error' || state === 'offline');
}

document.addEventListener('input', (ev) => {
  const k = autosaveKey(ev.target);
  if (k) markDirty(k, k.endsWith('_current') ? null : AS_DELAY);
});
document.addEventListener('change', (ev) => {
  const k = autosaveKey(ev.target);
  if (k) markDirty(k, k.endsWith('_current') ? 0 : AS_DELAY);
});
// A phone switching apps is the common way a tab goes away mid-edit.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') saveNow();
  else { checkTable(); refreshPools(); syncWakeLock(); }
});
window.addEventListener('focus', () => refreshPools());

// POOLS READ AGAIN when the tab returns. Only the pools, painted in place: a
// G.M. moves them from the dashboard while a phone is asleep, and play mode
// never re-renders. Skipped while anything of this device's is unsent - the
// queue and the autosave each have their own conflict handling, and refreshing
// under them would hide the very difference they exist to show.
let poolsRefreshedAt = 0;
async function refreshPools() {
  if (!C.data || Date.now() - poolsRefreshedAt < 5000) return;
  if (AS.dirty.size || AS.busy) return;
  try {
    if (window.playQueue && await playQueue.available() && await playQueue.count(Number(id))) return;
  } catch { return; }
  poolsRefreshedAt = Date.now();
  let fresh;
  try { fresh = (await api(`characters/${id}`)).character; } catch { return; }
  if (!fresh || AS.dirty.size || AS.busy) return;
  const moved = {};
  for (const k of ['hp', 'sdc', 'mdc', 'ppe', 'isp']) {
    const f = k + '_current';
    if (typeof fresh[f] === 'number' && fresh[f] !== C.data[f]) moved[f] = { to: fresh[f] };
  }
  // And Chi, which is not one of the five (SHEET_POOLS) and moves the same way.
  if (typeof fresh.chi_current === 'number' && fresh.chi_current !== C.data.chi_current) {
    moved.chi_current = { to: fresh.chi_current };
  }
  if (Object.keys(moved).length) applyChanges({ character: moved }, 'to');
}
window.addEventListener('beforeunload', (ev) => {
  if (!AS.dirty.size && !AS.busy) return;
  saveNow();
  ev.preventDefault();
  ev.returnValue = '';
});

async function patchItem(rowId, fields) {
  try { await api(`characters/${id}/items/${rowId}`, jsonReq('PATCH', fields)); await refreshInventory(); }
  catch (err) { flash('Update failed: ' + err.message, true); }
}

// Add or drop one enchantment on one inventory row.
//
// The whole array is sent, because that is what the column holds and what the
// server validates - family, the book's cap, and whether an armour feature is
// being put in a sword. Sending a delta would mean the server had to guess at
// the intended end state.
async function addEnchantment(rowId) {
  const it = C.items.find((x) => x.id === rowId);
  if (!it) return;
  const held = Array.isArray(it.enchantments) ? it.enchantments : [];
  const offered = (C.enchantCatalog || []).filter((e) => !held.includes(e.slug));
  if (!offered.length) return flash('Nothing left to add.');
  const menu = offered
    .map((e, i) => `${i + 1}. ${e.name} (${e.applies_to}${e.cost ? `, ${e.cost.toLocaleString()} gold` : ''})`)
    .join('\n');
  const pick = window.prompt(`Which enchantment?\n\n${menu}\n\nNumber:`);
  const n = parseInt(pick, 10);
  if (!Number.isFinite(n) || n < 1 || n > offered.length) return;
  await patchItem(rowId, { enchantments: [...held, offered[n - 1].slug] });
}

async function removeEnchantment(rowId, slug) {
  const it = C.items.find((x) => x.id === rowId);
  if (!it) return;
  const held = Array.isArray(it.enchantments) ? it.enchantments : [];
  await patchItem(rowId, { enchantments: held.filter((sl) => sl !== slug) });
}

// Gone from the table at once, with Undo for a few seconds before the DELETE
// is sent (js/undo-toast.js). It was a browser confirm box - asked before the mistake,
// when nobody reads it.
function removeItem(rowId) {
  const at = C.items.findIndex((x) => x.id === rowId);
  if (at < 0) return;
  const it = C.items[at];
  const paint = () => {
    const body = $('inv-rows');
    if (body) body.innerHTML = inventoryRowsHtml() || '<tr><td class="muted" colspan="5">Empty.</td></tr>';
    repaintPlayWeapons();
  };
  undoable({
    label: it.item_name || it.custom_name || 'the item',
    hide: () => { removing.items.add(rowId); C.items = C.items.filter((x) => x.id !== rowId); paint(); },
    restore: () => { removing.items.delete(rowId); C.items.splice(Math.min(at, C.items.length), 0, it); paint(); },
    commit: async (keepalive) => {
      await api(`characters/${id}/items/${rowId}`, { method: 'DELETE', keepalive });
      if (!keepalive) await refreshInventory();
    },
  });
}

// Hand an item back to the party. A stack asks how many (prompt, because it is
// a number to type, not a yes to click through); one item just goes. The
// server moves it in one batch and logs it, so the stash and the sheet can
// never both hold it or both lose it.
async function giveToStash(rowId) {
  const it = C.items.find((x) => x.id === rowId);
  if (!it) return;
  const name = it.item_name || it.custom_name || 'the item';
  let qty = it.qty;
  if (it.qty > 1) {
    const typed = prompt(`How many of the ${it.qty} ${name} go to the party stash?`, String(it.qty));
    if (typed == null) return;
    qty = Math.trunc(Number(typed));
    if (!(qty >= 1 && qty <= it.qty)) { flash(`Give between 1 and ${it.qty}.`, true); return; }
  }
  try {
    const res = await api(`characters/${id}/items/${rowId}/stash`, jsonReq('POST', { qty }));
    await refreshInventory();
    flash(res.note ? res.note.charAt(0).toUpperCase() + res.note.slice(1) + '.' : 'Given to the party stash.');
  } catch (err) { flash(err.message, true); }
}

async function addItem() {
  const slug = $('add-slug')?.value || null;
  const name = $('add-name').value.trim();
  const qty = Math.max(1, +$('add-qty').value || 1);
  const notes = $('add-notes').value.trim() || null;
  if (!slug && !name) { fieldErr('add-name', 'Pick a catalog item or enter a name.'); return; }
  fieldErr('add-name', '');
  // The journal entry is written FIRST, because the item row carries its id -
  // so an item that then fails would leave "Acquired X" on the Notes tab for
  // an X nobody holds. `logged` is that entry while the item is still unsent.
  let logged = null;
  try {
    let journalId = null;
    if ($('add-log').checked) {
      const label = slug ? C.catalog.find((i) => i.slug === slug)?.name : name;
      const title = 'Inventory: ' + label;
      const entry = await api('journal', jsonReq('POST', {
        character_id: +id, title,
        body: `Acquired ${label}${qty > 1 ? ' ×' + qty : ''}${notes ? ' — ' + notes : ''}`,
      }));
      journalId = entry.entry.id;
      logged = { id: journalId, title };
    }
    await api(`characters/${id}/items`, jsonReq('POST', {
      slug, custom_name: slug ? null : name, qty, notes, journal_entry_id: journalId,
    }));
    logged = null;
    // The inventory rows alone, which docs/wizard-and-sheet.md has said this
    // did since PR #27 - it had gone back to a whole reload. A reload only when
    // a journal entry went with it, because that one has to reach the Notes tab.
    if (journalId) {
      dropDrafts(/^add-(slug|name|qty|notes|log)$/);
      await load();
    } else {
      await refreshInventory();
      for (const f of ['add-name', 'add-notes']) { if ($(f)) $(f).value = ''; }
      if ($('add-qty')) $('add-qty').value = 1;
      if ($('add-slug')) $('add-slug').value = '';
    }
  } catch (err) {
    // A REFUSAL AND A SILENCE ARE DIFFERENT THINGS here too. The server said
    // no: the item does not exist, so its entry is taken back. No answer at
    // all: the item may have landed, and deleting the note of an item that
    // arrived is the same mistake the other way round - so the entry stays and
    // the message says it is there. A failure after the item landed (the
    // reload) finds `logged` already cleared and takes nothing back.
    let left = '';
    if (logged) {
      const kept = err.status === undefined
        || !(await api(`journal/${logged.id}`, { method: 'DELETE' }).then(() => true, () => false));
      if (kept) {
        left = `\n\nThe journal entry "${logged.title}" was written before this failed and is still there.`
          + ' Check the Gear tab after a reload, and delete the entry from the Notes tab if the item is not on it.';
      }
    }
    flash('Add failed: ' + err.message + left, true);
  }
}

async function addJournal() {
  const body = $('j-body').value.trim();
  if (!body) { fieldErr('j-body', 'Write something first.'); return; }
  fieldErr('j-body', '');
  const campaignLevel = $('j-campaign')?.checked;
  try {
    await api('journal', jsonReq('POST', {
      character_id: campaignLevel ? null : +id,
      campaign_id: C.data.campaign_id,
      title: $('j-title').value.trim() || null,
      session_date: $('j-date').value.trim() || null,
      body,
    }));
    dropDrafts(/^j-/);
    await load();
  } catch (err) { flash('Journal failed: ' + err.message, true); }
}

if (!id) {
  roster();
} else {
  load();
}

// ─── the roster: Play with no character named ───
//
// Your characters, which used to be the wizard's home view. A player opens
// this app far more often than they build, so the list lives where the work
// is; the Creator keeps the unfinished draft and nothing else.
//
// Only the caller's own, as that list has been since UI-AUDIT F39 - a friend's
// sheet is one link away through the campaign they share. The class NAMES come
// from the projection dashboard.js uses for the same reason: this page turns a
// class_id into a label and the full list is every class's parsed markdown
// (~750KB on 2026-08-23, and it grows with every import).
async function roster() {
  document.title = 'Your characters — Nate\'s Workshop';
  // The page says what it is. This file's header is written for a sheet -
  // "Character Sheet", and a Print button that would print the list itself -
  // and neither is true of the roster.
  const logo = document.querySelector('.logo');
  const sub = document.querySelector('.logo-sub');
  if (logo) logo.textContent = 'Your characters';
  if (sub) sub.textContent = 'pick one to play';
  const printBtn = $('print-btn');
  if (printBtn) printBtn.style.display = 'none';
  $('app').innerHTML = '<p class="muted">Loading your characters…</p>';
  let mine = [];
  let names = {};
  try {
    const [chars, classes] = await Promise.all([
      api('characters?mine=1'),
      api('classes?names=1'),
    ]);
    mine = chars.characters || [];
    names = Object.fromEntries((classes.classes || []).map((c) => [c.id, c.name]));
  } catch (err) {
    $('app').innerHTML = `<div class="panel"><p class="err">Could not load your characters: ${escHtml(err.message)}</p></div>`;
    return;
  }
  R.mine = mine; R.names = names;
  renderRoster();
}

const R = { mine: [], names: {} };

function renderRoster() {
  const label = (c) => [R.names[c.class_id], c.occ_class_id ? R.names[c.occ_class_id] : null]
    .filter(Boolean).join(' ') || c.class_id;
  const rows = R.mine.map((c) => `<li class="home-row">
      <span class="home-what">
        <a href="/apps/character-sheet/?id=${c.id}"><b>${escHtml(c.name)}</b></a>
        <span class="muted small">${escHtml(label(c))} · L${c.level} · ${escHtml(c.campaign_name || '')}</span>
      </span>
      <span class="home-acts">
        <a class="btn btn-sm" href="/apps/character-sheet/?id=${c.id}&amp;play=1">▶ Play</a>
        <button type="button" class="btn btn-sm btn-danger" onclick="deleteFromRoster(${c.id})"
          aria-label="Delete ${escHtml(c.name)}">Delete</button>
      </span>
    </li>`).join('');
  // No heading in here: the page's own <h1> says "Your characters" already,
  // and the panel repeating it read as two lists rather than one.
  $('app').innerHTML = `<div class="panel">
    <div class="home-head">
      <span class="muted small">${R.mine.length} character${R.mine.length === 1 ? '' : 's'}</span>
      <span id="msg" role="status" aria-live="polite"></span>
      <a class="btn btn-primary" href="/apps/character-creator/">+ New character</a>
    </div>
    ${rows ? `<ul class="home-list">${rows}</ul>`
      : '<p class="muted">No characters yet. <b>New character</b> opens the Creator.</p>'}
  </div>`;
}

// Since migration 091 the DELETE only marks the character: nothing cascades,
// so everything attached to it is hidden with it, an item it claimed from the
// stash stays in its inventory, and it comes back by SQL alone (Nate,
// 2026-10-12: no restore button).
async function deleteFromRoster(cid) {
  const c = R.mine.find((x) => x.id === cid);
  if (!c) return;
  if (!(await confirmDialog(`Delete ${c.name} (level ${c.level})? This hides them from everyone. `
    + `Only Nate can restore them.\n\n`
    + `Their inventory, level history, unspent picks and play log are hidden with them, `
    + `including anything they had claimed from the campaign stash.\n\n`
    + `Journal entries they wrote stay in the campaign log.`,
  { okLabel: `Delete ${c.name}`, cancelLabel: 'Keep them', danger: true }))) return;
  try {
    await api('characters/' + cid, { method: 'DELETE' });
  } catch (err) {
    flash('Could not delete ' + c.name + ': ' + err.message, true);
    return;
  }
  R.mine = R.mine.filter((x) => x.id !== cid);
  // A deleted character must not stay in the header's context chip.
  if (String(window.appnav?.context().characterId) === String(cid)) window.appnav.clear('character');
  renderRoster();
}

// ─── changing stage ───
//
// A hatchling grows into an adult. Two-step for the same reason a level-up is:
// the rolls are the point, and a roll you did not watch happen is a roll you
// cannot trust. Old sits beside new and you take each one or keep what you had.

function variantPanel() {
  const variants = C.cls?.variants || [];
  if (!variants.length) return '';
  const current = C.data.class_variant;
  const options = variants.filter((v) => v.id !== current);
  if (!options.length) return '';

  // data-box and data-col by hand, because this box is built by hand. It had
  // neither until the column stacks went in, which meant it placed on `auto`
  // and sat whereever the grid had room - beside Attributes by luck, not by
  // decision. BOX_COL stays the one place a column is chosen.
  return `<div class="box noprint" data-box="stage" data-col="${BOX_COL.stage}">
    <div class="box-title"><span>Stage</span></div>
    <div class="box-body">
      <p class="muted small" style="margin:0 0 6px">
        Currently <b>${escHtml(C.cls.name)}</b>. Changing stage re-rolls only what the new
        stage actually sets, and nothing is applied until you confirm.</p>
      <div class="rowline">
        <select id="variant-to">
          ${options.map((v) => `<option value="${escHtml(v.id)}">${escHtml(v.name || v.id)}</option>`).join('')}
        </select>
        <button class="btn btn-sm" onclick="proposeVariant()">Preview the change</button>
      </div>
    </div>
  </div>`;
}

function variantProposalPanel() {
  const p = C.variantProposal;
  if (!p) return '';

  const attrRows = Object.entries(p.attributes).map(([a, v]) => `
    <tr>
      <td><b>${a}</b> <span class="muted small">${escHtml(v.dice)}</span></td>
      <td>${v.from ?? '—'}</td>
      <td>→ <input type="number" id="vc-attr-${a}" value="${v.rolled}"></td>
      <td><label class="inline-check small">
        <input type="checkbox" id="vc-keep-${a}"> keep ${v.from ?? '—'}</label></td>
    </tr>`).join('');

  const poolRows = Object.entries(p.pools).map(([pool, v]) => `
    <tr>
      <td>${POOL_LABELS[pool + '_max'] || pool} <span class="muted small">${escHtml(v.formula)}</span></td>
      <td>${v.from_max}</td>
      <td>→ <input type="number" id="vc-pool-${pool}" value="${v.rolled_max}"></td>
      <td class="muted small">current moves by the same amount</td>
    </tr>`).join('');

  const nothing = !attrRows && !poolRows;
  return `
  <div class="levelup noprint">
    <h2 class="sub-h" style="margin-top:0">${escHtml(p.from_name || 'Current')} → ${escHtml(p.to_name)}</h2>
    ${nothing
      ? `<p class="small">This stage sets no different dice or pools — only what the class grants
         changes, and that applies as soon as the stage does.</p>`
      : `<table>${attrRows}${poolRows}</table>
         <p class="muted small">Only the attributes this stage actually specifies are offered.
         Tick <em>keep</em> to hold the number you already had.</p>`}
    <div class="rowline" style="margin-top:10px">
      <button class="btn btn-primary" onclick="confirmVariant()">✅ Confirm the change</button>
      <button class="btn btn-sm btn-ghost" onclick="C.variantProposal=null; render()">Not now</button>
      <span class="muted small">Nothing is applied until you confirm.</span>
    </div>
  </div>`;
}

async function proposeVariant() {
  const to = $('variant-to')?.value;
  if (!to) return;
  try {
    const res = await api(`characters/${id}/variant`, jsonReq('POST', { to_variant: to }));
    C.variantProposal = res.proposal;
    render();
  } catch (err) { flash(err.message, true); }
}

async function confirmVariant() {
  const p = C.variantProposal;
  if (!p) return;
  // A ticked "keep" simply omits the attribute, which leaves it untouched.
  const attributes = {};
  for (const a of Object.keys(p.attributes)) {
    if ($(`vc-keep-${a}`)?.checked) continue;
    const v = parseInt($(`vc-attr-${a}`)?.value, 10);
    if (Number.isFinite(v)) attributes[a] = v;
  }
  const pools = {};
  for (const pool of Object.keys(p.pools)) {
    const v = parseInt($(`vc-pool-${pool}`)?.value, 10);
    if (Number.isFinite(v)) pools[pool] = v;
  }
  try {
    const res = await api(`characters/${id}/variant`,
      jsonReq('POST', { to_variant: p.to_variant, confirm: true, attributes, pools }));
    C.variantProposal = null;
    flash(`Now ${res.name}.`);
    await load();
  } catch (err) { flash(err.message, true); }
}
