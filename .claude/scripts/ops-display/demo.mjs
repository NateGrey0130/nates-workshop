// demo.mjs - invented scenes in the live feed's shape, for looking at states
// that are not happening. Every plan, name, number and step here is made up.

import { PHASES } from './feed-lib.mjs';

export const SCENES = ['working', 'busy', 'needs', 'quiet'];

const PLANS = [['Harbor Lights', 7, 12], ['Copper Valley', 3, 24], ['The Long Winter', 11, 38], ['Night Ferry', 5, 6], ['Glass Orchard', 2, 14],
  ['Atlas of Small Towns', 2, 49], ['Paper Lanterns', 0, 28], ['Salt and Iron', 9, 30], ['Kestrel Ridge', 2, 26], ['Moonlit Railway', 1, 18],
  ['Seven Bridges', 4, 23], ['The Clockmaker', 0, 32]];
const STEPS = {
  Worker: [['Run', 'Apply the data script to the local database', 1], ['Edit', 'Edit harbor-survey.md', 1], ['Run', 'Run the character creator smoke suite', 2],
    ['Run', 'Run the regression suite', 2], ['Run', 'Push the branch', 3], ['Run', 'Read the pull request checks', 4]],
  Driver: [['Wait', 'Waiting for its agent to finish', null]],
  Session: [['Read', 'Search the files', null], ['Edit', 'Edit layout.css', null], ['Run', 'Look at a page in the browser', null]],
  Extractor: [['Read', 'Read the book pages', null], ['Run', 'Run a short script', null], ['Write', 'Write a file', null]],
};

export function demoReader(scene, clock = Date.now) {
  const born = clock();
  const plan = (i) => `demo-${i}`;
  const who = [['Worker', 'Harbor Lights, row 8', 0, 3], ['Session', 'A long conversation name about redesigning the front page', null, 5], ['Driver', 'Plan driver', 0, 40]];
  if (scene === 'busy') for (let i = 0; i < 7; i++) who.splice(1, 0, ['Extractor', `Slice ${7 - i} of the big atlas, pages ${80 + i * 20} to ${99 + i * 20}`, 5, 2 + i % 4]);
  return async () => {
    const now = clock(), t = (now - born) / 1000;
    const agents = scene === 'quiet' ? [] : who.map(([role, name, p, pace], id) => {
      const script = STEPS[role], n = 1 + Math.floor(t / pace);
      const steps = Array.from({ length: Math.min(n, 8) }, (_, k) => { const s = script[(n - 1 - k) % script.length]; return { n: n + 40 - k, tool: s[0], text: s[1] }; }).reverse();
      const last = steps.at(-1);
      return { id: `a${id}`, role, name, plan: p === null ? null : plan(p), start: born - (id + 2) * 260000, phase: script[(n - 1) % script.length][2],
        calls: n + 40, ctx: 60 + id * 13, tool: last.tool, text: last.text, steps, lastMs: role === 'Extractor' && id === 2 ? born - 9 * 60000 : now - (t % pace) * 1000 };
    });
    const needs = [{ id: 'plan:2', plan: plan(2), name: 'The Long Winter', title: 'Approve the apply to the live database', short: 'Approve database apply',
      what: 'Pull request 901 adds 24 invented rows', pr: 901, sinceMs: born - 6500000 }];
    // The second need arrives after a few seconds, so the change can be watched.
    if (scene === 'needs' && t > 8) needs.push({ id: 'plan:1', plan: plan(1), name: 'Copper Valley', title: 'Approve the apply to the live database', short: 'Approve database apply',
      what: 'Pull request 902 adds 1 creature, 5 attacks', pr: 902, sinceMs: born + 8000 });
    const red = new Set(needs.map((n) => n.plan));
    return { now, phases: PHASES, needs, problems: [], agents,
      plans: PLANS.map(([name, done, total], i) => ({ id: plan(i), name, done, total, note: i === 3 ? 'Waits for The Long Winter rows 27 to 28' : '', on: i === 3 ? 'The Long Winter' : '',
        status: red.has(plan(i)) ? 'you' : i === 3 ? 'held' : i === 0 && scene !== 'quiet' ? 'live' : 'ready' })),
      driver: { known: true, enabled: true, lastMs: born - 240000, nextMs: born + 662000 } };
  };
}
