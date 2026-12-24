// rain.js - the Code rain screen, from the mockup Nate chose on 2026-12-22.
// Falling text is a running agent's own steps, frozen red is something that
// needs Nate, a still column is a resting plan, and nothing falls when nothing
// runs. The strip along the bottom is every plan's progress.
{
const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const put = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const F = Feed, S = F.st, cv = $('#rain'), g = cv.getContext('2d', { alpha: false }), CELL = 20, COLS = 96, ROWS = 46, KATA = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜ0123456789';
const MAX_AGENTS = 10, QUIET_MS = 180000, FRAME_MS = 64;
let lanes = [], cells = [], heads = [], stopAll = 0, last = 0, dprNow = 0, dirty = true, slow = 0; const atlas = new Map(), painted = new Array(COLS * ROWS), pick = s => s[Math.random() * s.length | 0];
const HUE = { g: [77, 255, 136], w: [225, 255, 235], r: [255, 75, 58], d: [70, 130, 90] };
function fit() { const s = Math.min(innerWidth / 1920, innerHeight / 1080); $('#stage').style.transform = `translate(${(innerWidth - 1920 * s) / 2}px,${(innerHeight - 1080 * s) / 2}px) scale(${s})`; window.SCALE = s; dirty = true; }
addEventListener('resize', fit);
function glyph(ch, hue, lv) { // Each letter is drawn once per colour and brightness, then stamped
  const k = ch + hue + lv; let c = atlas.get(k); if (c) return c; c = document.createElement('canvas'); c.width = c.height = Math.ceil(CELL * dprNow); const x = c.getContext('2d'); x.scale(dprNow, dprNow); x.font = '500 18px "IBM Plex Mono",Consolas,"MS Gothic","Yu Gothic",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = `rgba(${HUE[hue]},${lv / 10})`; if (/[ｱ-ﾜ]/.test(ch)) { x.translate(CELL, 0); x.scale(-1, 1); } x.fillText(ch, CELL / 2, CELL / 2 + 1); atlas.set(k, c); return c;
}
const set = (c, r, ch, b, h) => { if (r >= 0 && r < ROWS && c >= 0 && c < COLS) cells[r * COLS + c] = { ch, b, h }; };
function drop(l, text, boost) { const c = l.c + (Math.random() * l.w | 0), s = text && (text.replace(/ /g, '·') + pick(KATA)); heads.push({ l, c, y: 3 - Math.random() * (boost ? 6 : 26), v: (boost ? 25 : 11) + Math.random() * 11, s, k: 0, row: -1, b: boost ? 1 : .7 + Math.random() * .35 }); }

// How many cells each kind of lane gets, roomiest first; the first that leaves
// the leading lane LEAD cells is used, so ten agents and sixty plans still fit.
const LEAD = 30, SIZES = [[12, 11, 2], [9, 9, 2], [7, 8, 1], [6, 8, 1], [5, 7, 1], [5, 7, 0]];
function share(agents, needs, idle) {
  for (const [a, n, i] of SIZES) { const lead = COLS - (agents - 1) * a - needs * n - idle * i; if (lead >= LEAD || !i) return { a, n, i, lead }; }
}
function layout() {
  const all = S.agents, agents = all.slice(0, MAX_AGENTS), calm = !agents.length, used = new Set(agents.map(a => a.plan)), idle = S.plans.filter(p => p.status !== 'you' && !used.has(p.id));
  const loud = S.alerted && S.needs.find(n => n.id === S.alerted), needs = [...(loud ? [loud] : []), ...S.needs.filter(n => n !== loud).reverse()].slice(0, calm ? 5 : 4);
  let size, idleShown = idle;
  if (calm) { const n = Math.min(12, Math.max(1, 60 / (needs.length || 1) | 0)), left = COLS - 2 - needs.length * n - (loud ? 22 : 0); size = { a: 0, n, i: Math.max(1, Math.min(5, left / (idle.length || 1) | 0)) }; idleShown = idle.slice(0, left / size.i | 0); }
  else { size = share(agents.length, needs.length, idle.length); if (!size.i) idleShown = []; }
  const tiny = size.a && size.a < 9, need = needs.map(n => ({ kind: 'you', n, w: size.n })), ag = agents.map(a => ({ kind: 'agent', a, w: size.a }));
  if (ag.length) { if (loud && size.lead >= LEAD) { const wide = Math.min(34, size.n + size.lead - 14); need[0].w = wide; ag[0].w = size.lead - (wide - size.n); } else ag[0].w = size.lead; } else if (loud) need[0].w += 22;
  const il = idleShown.map(p => ({ kind: 'idle', plan: p, w: size.i })), half = calm ? Math.floor(il.length / 2) : Math.ceil(il.length / 2), mid = loud ? [...need, ...ag] : [...ag, ...need];
  lanes = [...il.slice(0, half), ...mid, ...il.slice(half)]; let c = calm ? Math.max(0, (COLS - lanes.reduce((s, l) => s + l.w, 0)) / 2 | 0) : 0; cells = new Array(ROWS * COLS); heads = []; const D = $('#lanes'); D.replaceChildren();
  lanes.forEach(l => {
    l.c = c; c += l.w; const x = l.c * CELL, w = l.w * CELL, p = l.plan;
    if (l.kind === 'idle') { // Resting plans: a still column with the plan's name running down it
      const nc = l.c + (l.w > 3 ? 2 : l.w - 1), dim = p.status === 'held' ? 'd' : 'g'; [...p.name].forEach((ch, i) => set(nc, 9 + i, ch, .82, dim)); if (l.w > 1) for (let r = 5; r < ROWS; r++) if (Math.random() < .3) set(l.c, r, pick(KATA), .16 + Math.random() * .16, 'd'); return;
    }
    const b = el('section', 'box'), you = l.kind === 'you', big = you ? l.w > 20 : l.a === agents[0] && l.w > 20 && !(loud && l.w < 28); b.style.cssText = `left:${x + 5}px;width:${w - 10}px`; if (you) b.classList.add('stop'); if (big) b.classList.add('first'); if (!big && !you && tiny) b.classList.add('tiny');
    b.append(el('h2', '', you ? l.n.name : l.a.name), el('p', 'now', you ? big ? l.n.title : l.n.short : '')); if (big && !you && l.a.role === 'Worker') { const h = el('div', 'ph'); S.PHASES.forEach(t => h.append(el('span', '', t))); b.append(h); }
    b.append(el('p', 'f', you ? `${l.n.what}. Waiting since ${F.clock(l.n.sinceMs, false)}.` : '')); D.append(b); l.box = b; l.now = $('.now', b); l.f = $('.f', b); l.ph = b.querySelectorAll('.ph span');
    const src = you ? `${l.n.name} ${l.n.title} ` : l.a.text; // seeded so the curtain is already falling
    for (let i = 0; i < l.w; i++) for (let k = 0; k < 2; k++) { const r0 = Math.random() * ROWS | 0, n = 9 + Math.random() * 16 | 0, o = Math.random() * src.length | 0; for (let r = 0; r < n; r++) set(l.c + i, r0 - r, Math.random() < .55 ? src[(o + 99 * src.length - r) % src.length].replace(' ', '·') : pick(KATA), (1 - r / n) * .8 + .08, you ? 'r' : r ? 'g' : 'w'); }
    if (!you) for (let i = 0; i < l.w; i++) drop(l, i % 2 ? l.a.text : '', false);
  });
  const n = all.length, waiting = S.needs.length, blind = !n && S.problems.length;
  put($('#say'), loud ? `${loud.name} ${loud.plan ? 'has stopped' : 'is asking you something'}` : blind ? 'Could not see everything on this PC' : `${n ? `${F.words(n)} at work` : 'Nothing is running'}, ${waiting ? F.words(waiting).toLowerCase() : 'nothing'} waiting for you`);
  $('#none').style.display = calm && !blind ? 'block' : 'none'; dirty = true; slow = 0;
}

// The strip: the whole run's figure, then every plan by name. Plans that are
// live or stopped come first when there are too many to list.
const RANK = { live: 0, you: 1, held: 2, ready: 3 };
function strip() {
  const P = S.plans, done = P.reduce((s, p) => s + p.done, 0), total = P.reduce((s, p) => s + p.total, 0), T = $('#total');
  put($('b', T), P.length ? `${done} of ${total}` : 'No plans'); put($('p', T), P.length ? `rows done, ${P.length} plan${P.length === 1 ? '' : 's'}` : 'none is armed'); $('.bar i', T).style.setProperty('--w', `${total ? done / total * 100 : 0}%`);
  const rows = P.length > 16 ? 3 : 2, room = rows * 8, over = P.length > room, list = over ? [...P].sort((a, b) => RANK[a.status] - RANK[b.status]).slice(0, room - 1) : P, G = $('#plans');
  G.className = rows > 2 ? 'tight' : ''; G.style.gridTemplateRows = `repeat(${rows},auto)`; G.style.gridTemplateColumns = `repeat(${Math.max(4, Math.ceil(Math.min(P.length, room) / rows))},minmax(0,1fr))`;
  G.replaceChildren(...list.map(p => { const e = el('div', `plan ${p.status}`), h = el('div'), b = el('div', 'bar'); h.append(el('span', '', p.name), el('em', '', `${p.done}/${p.total}`)); b.append(el('i')); b.style.setProperty('--w', `${p.total ? p.done / p.total * 100 : 0}%`); e.append(h, b, el('small', '', `${p.done}/${p.total}${p.status === 'live' ? ', working now' : p.status === 'you' ? ', needs you' : p.status === 'held' ? p.on ? `, waits for ${p.on}` : ', on hold' : ''}`)); return e; }));
  if (over) G.append(el('div', 'plan held', `and ${P.length - list.length} more`)); put($('#problems'), S.problems.length ? S.problems.length > 1 ? `${S.problems[0]}, and ${S.problems.length - 1} more` : S.problems[0] : '');
}
function lost() {
  lanes = []; heads = []; cells = []; dirty = true; put($('#say'), 'No live readings'); put($('#problems'), '');
  put($('#lost span'), 'Lost contact with the display server.'); put($('#lost small'), `${S.heardAt ? `The last reading was at ${F.clock(S.heardAt)}. ` : ''}The screen is cleared because it would be out of date. Agents may still be running. To bring it back, double-click start.cmd in .claude\\scripts\\ops-display.`);
}
F.on((k, d) => {
  document.body.classList.toggle('lost', S.lost); if (k === 'lost') return lost(); if (S.lost) return;
  if (k === 'scene' || k === 'block') { stopAll = k === 'block' ? 1.6 : 0; layout(); }
  if (k !== 'call') strip();
  if (k === 'call') { const l = lanes.find(l => l.a === d); if (l) { l.t = 0; if (!RM) for (let i = 0; i < Math.max(3, l.w * .7); i++) drop(l, d.text, true); } }
});
function figures() { // the clock and counters, twice a second
  const now = F.now(), D = S.driver; put($('#clock'), F.clock(now)); if (S.lost || S.heardAt === null) return;
  const lastRan = D.lastMs ? `last ran ${F.mmss(now - D.lastMs)} ago` : '', next = D.nextMs && D.nextMs > now ? `in ${F.mmss(D.nextMs - now)}` : 'about now';
  const tick = !D.known ? 'Driver schedule not found' : !D.enabled ? `Driver schedule is off${lastRan && `, ${lastRan}`}` : !D.nextMs ? `Driver ${lastRan || 'has not run yet'}` : D.late ? `Driver is late, ${lastRan}` : `Next driver check ${next}`;
  put($('#tick'), tick); put($('#none'), `No agent is running. ${D.enabled && D.nextMs && !D.late ? `The driver looks again ${next}.` : `${tick}.`}`);
  for (const l of lanes) if (l.kind === 'agent') {
    const a = l.a, silent = now - a.lastMs, q = silent > QUIET_MS ? `quiet for ${silent / 60000 | 0} min` : ''; l.quiet = Boolean(q);
    put(l.f, l.box.classList.contains('tiny') ? q || F.mmss(now - a.start) : `${a.role}, ${F.mmss(now - a.start)}, ${a.calls} step${a.calls === 1 ? '' : 's'}, ${a.ctx}k memory${q && `, ${q}`}`);
    l.ph.forEach((s, i) => s.className = a.phase === null ? '' : i < a.phase ? 'ok' : i === a.phase ? 'on' : '');
  }
}
(function draw(now) {
  requestAnimationFrame(draw); if (now - last < FRAME_MS - 4) return; const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; const dpr = Math.min(2, (window.SCALE || 1) * devicePixelRatio); if (dpr !== dprNow) { dprNow = dpr; atlas.clear(); cv.width = 1920 * dpr; cv.height = CELL * ROWS * dpr; dirty = true; }
  stopAll = Math.max(0, stopAll - dt); const falling = !RM && !stopAll && !S.lost && lanes.some(l => l.kind === 'agent');
  if (now >= slow) { figures(); slow = now + 500; }
  if (falling) {
    for (const l of lanes) if (l.kind === 'agent') { const want = l.w * (l.a.tool === 'Wait' || l.quiet ? .5 : 1.7); let have = 0; for (const h of heads) if (h.l === l) have++; if (have < want && Math.random() < .7) drop(l, Math.random() < .5 ? l.a.text : '', false);
      for (let c = l.c; c < l.c + l.w; c++) for (let r = 0; r < ROWS; r++) { const q = cells[r * COLS + c]; if (q) { q.b -= dt * .62; if (q.h === 'w') q.h = 'g'; if (q.b < .04) cells[r * COLS + c] = undefined; else if (Math.random() < .009) q.ch = pick(KATA); } } }
    heads = heads.filter(h => { h.y += h.v * dt; for (let r = h.row + 1; r <= h.y; r++) { if (r >= 0) set(h.c, r, h.s ? h.s[h.k++ % h.s.length] : pick(KATA), h.b, 'w'); h.row = r; } return h.y < ROWS; });
  }
  if (falling || dirty) { // Only the cells that look different are painted again: this is most of what the page costs
    g.fillStyle = '#000501'; if (dirty) { g.fillRect(0, 0, cv.width, cv.height); painted.fill(undefined); dirty = false; } const cs = CELL * dpr;
    for (let i = COLS * 5; i < COLS * ROWS; i++) {
      const q = cells[i], tile = q && glyph(q.ch, q.h, Math.max(1, Math.min(10, Math.ceil(q.b * 5) * 2))); if (tile === painted[i]) continue; painted[i] = tile;
      const c = i % COLS, r = i / COLS | 0, x = Math.round(c * cs), y = Math.round(r * cs); g.fillRect(x, y, Math.round((c + 1) * cs) - x, Math.round((r + 1) * cs) - y); if (tile) g.drawImage(tile, x, y);
    }
  }
  for (const l of lanes) if (l.kind === 'agent') { // A new step resolves out of the code, letter by letter
    const t = l.a.text; l.t = (l.t ?? 9) + dt; const n = RM ? 999 : l.t * 48; if (n < t.length + 12 || l.now.textContent !== t) put(l.now, n >= t.length + 8 ? t : [...t].map((ch, i) => i < n - 8 || ch === ' ' ? ch : i < n ? pick('0123456789<>/=+') : '\u2007').join(''));
  }
})(0);
fit();
}
