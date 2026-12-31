// Splicers' Bio-E enhancements in the codex (migration 101).
//
// Part of regression.mjs step [6/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { join } from 'node:path';
import { writeFileSync } from 'node:fs';

export async function bioECodexChecks({ check, api, wrangler, cleanErr, state }) {
// ── Splicers' Bio-E enhancements in the Codex (migration 101) ───────────────
//
// Shown before any builder offers them (Splicers survey Q2, 2026-12-20). The
// rows are written out of the book's group order (melee, then defense, then
// sensory), so the order the route sends is the route's own. `requires` and
// `replaces` are slugs in the table and must arrive as names; one names a slug
// no row holds, which must say so rather than pass for a name.
{
  const exec = (name, sql) => {
    const file = join(state, name);
    writeFileSync(file, sql);
    return wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', file]);
  };
  const seeded = exec('bio-e-fixture.sql', [
    "INSERT INTO bio_e_items (slug, name, grp, cost, step_cost, cap, unit, constructs, metabolisms,",
    "  requires, replaces, damage, description, source_book, page) VALUES",
    "  ('fixture-bio-claws', 'Fixture Claws', 'melee', 15, NULL, NULL, NULL, '[\"host-armor\"]', NULL,",
    "   '[\"fixture-bio-armor\",\"fixture-bio-gone\"]', 'fixture-bio-eyes', '2D6 M.D.', 'Fixture claws.', 'Splicers p.97', 97),",
    "  ('fixture-bio-armor', 'Fixture Armor', 'defense', 5, 5, 10, 'per 10 M.D.C.', NULL, '{\"except\":[\"fixture\"]}',",
    "   NULL, NULL, NULL, NULL, 'Splicers p.80', 80),",
    "  ('fixture-bio-eyes', 'Fixture Eyes', 'sensory', 10, NULL, NULL, NULL, NULL, NULL,",
    "   NULL, NULL, NULL, NULL, 'Splicers p.78', 78);",
  ].join('\n'));
  check('Bio-E enhancements can be written to a database built from nothing',
    seeded.status === 0, cleanErr(seeded.stderr || ''));

  const index = await api('GET', '/codex?section=index');
  const codex = await api('GET', '/codex?section=bio-e');
  const rows = codex.body?.['bio-e'] || [];
  check('the codex serves Bio-E enhancements as a section, and counts them',
    codex.status === 200 && index.body.counts?.['bio-e'] === rows.length && rows.length >= 3,
    `${codex.status}; index ${index.body.counts?.['bio-e']}, section ${rows.length}`);
  // Grouped: each group is one run, and the runs are in the book's order.
  const order = ['sensory', 'defense', 'anatomical', 'limb', 'legs', 'flight', 'tail', 'melee',
    'ranged', 'light-cell', 'ranged-upgrade'];
  const runs = rows.map((r) => r.grp).filter((g, i, a) => g !== a[i - 1]);
  check('grouped by the book\'s group, each group once and in the order Splicers prints them',
    new Set(runs).size === runs.length && runs.every((g, i) => i === 0 || order.indexOf(g) > order.indexOf(runs[i - 1]))
      && rows.filter((r) => r.slug.startsWith('fixture-bio-')).map((r) => r.slug).join() === 'fixture-bio-eyes,fixture-bio-armor,fixture-bio-claws',
    runs.join(', '));
  const claws = rows.find((r) => r.slug === 'fixture-bio-claws');
  const armor = rows.find((r) => r.slug === 'fixture-bio-armor');
  check('with its cost, step and cap as stored, for the page to print',
    armor?.cost === 5 && armor?.step_cost === 5 && armor?.cap === 10 && armor?.unit === 'per 10 M.D.C.'
      && claws?.step_cost === null && claws?.cap === null, JSON.stringify(armor));
  check('and what it requires and replaces by NAME, a slug no row holds named as missing',
    JSON.stringify(claws?.requires) === JSON.stringify([{ slug: 'fixture-bio-armor', name: 'Fixture Armor' },
      { slug: 'fixture-bio-gone', name: null }])
      && JSON.stringify(claws?.replaces) === JSON.stringify({ slug: 'fixture-bio-eyes', name: 'Fixture Eyes' })
      && armor?.replaces === null && JSON.stringify(armor?.requires) === '[]',
    JSON.stringify({ requires: claws?.requires, replaces: claws?.replaces }));
  check('its JSON decoded, filed under Splicers and its book, its text along',
    JSON.stringify(claws?.constructs) === '["host-armor"]' && JSON.stringify(armor?.metabolisms) === '{"except":["fixture"]}'
      && claws?.system === 'splicers' && claws?.book === 'splicers' && claws?.description === 'Fixture claws.',
    JSON.stringify({ constructs: claws?.constructs, system: claws?.system, book: claws?.book }));

  const cleaned = exec('bio-e-cleanup.sql', "DELETE FROM bio_e_items WHERE slug LIKE 'fixture-bio-%';\n");
  check('the Bio-E fixtures are removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}
}
