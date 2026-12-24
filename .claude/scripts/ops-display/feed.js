// feed.js - the live feed. The server sends a whole reading every two seconds;
// this keeps the latest one and tells rain.js what changed: 'scene' (who is on
// screen changed), 'block' (something new needs Nate), 'call' (an agent took a
// step), 'data' (only figures moved) and 'lost' (no reading for LOST_MS).
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOST_MS = 8000, ALERT_MS = 90000;
const Feed = (() => {
  const st = { agents: [], plans: [], needs: [], PHASES: [], problems: [], driver: {}, alerted: null, lost: false, heardAt: null };
  let heard = performance.now(), shape = '', alertUntil = 0, skew = 0;
  const subs = [], emit = (k, d) => subs.forEach((f) => f(k, d));
  const shown = new Map(); // agent id -> the last step number put on screen
  const shapeOf = () => JSON.stringify([st.agents.map((a) => [a.id, a.name]), st.needs.map((n) => [n.id, n.what]), st.plans.map((p) => [p.id, p.status]), st.alerted]);

  function take(next) {
    heard = performance.now(); skew = next.now - Date.now();
    const first = st.heardAt === null || st.lost, had = new Set(st.needs.map((n) => n.id)), held = new Map(st.agents.map((a) => [a.id, a]));
    Object.assign(st, { heardAt: next.now, lost: false, PHASES: next.phases, plans: next.plans, needs: next.needs, problems: next.problems, driver: next.driver });
    // An agent keeps its object while it runs: its curtain is drawn from it.
    st.agents = next.agents.map((n) => {
      const a = held.get(n.id) ?? { ...n };
      const { text, tool, ...rest } = n;
      Object.assign(a, rest);
      const from = shown.get(n.id);
      const fresh = from === undefined ? [] : n.steps.filter((s) => s.n > from);
      shown.set(n.id, n.calls);
      if (n.tool === 'Wait' || !fresh.length) { if (a.text !== text) { a.text = text; a.tool = tool; if (held.has(n.id)) setTimeout(emit, 0, 'call', a); } }
      // Steps taken since the last reading are shown one after another, not all at once.
      else fresh.forEach((s, i) => setTimeout(() => { a.text = s.text; a.tool = s.tool; emit('call', a); }, i * 1800 / fresh.length));
      return a;
    });
    for (const id of shown.keys()) if (!next.agents.some((a) => a.id === id)) shown.delete(id);
    const fresh = first ? undefined : st.needs.find((n) => !had.has(n.id));
    if (fresh) { st.alerted = fresh.id; alertUntil = performance.now() + ALERT_MS; }
    if (st.alerted && (performance.now() > alertUntil || !st.needs.some((n) => n.id === st.alerted))) st.alerted = null;
    const now = shapeOf(), changed = now !== shape || first; shape = now;
    emit(fresh ? 'block' : changed ? 'scene' : 'data');
  }
  const source = new EventSource('events');
  source.onmessage = (e) => take(JSON.parse(e.data));
  setInterval(() => { if (!st.lost && performance.now() - heard > LOST_MS) { st.lost = true; emit('lost'); } }, 500);

  const now = () => Date.now() + skew;
  const clock = (t, sec = true) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', ...(sec && { second: '2-digit' }) }).replace(/ [AP]M$/, '');
  const mmss = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}:${String(s % 60).padStart(2, '0')}`; };
  const words = (n) => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n] || String(n);
  return { st, now, clock, mmss, words, on: (f) => subs.push(f), plan: (id) => st.plans.find((p) => p.id === id) };
})();
