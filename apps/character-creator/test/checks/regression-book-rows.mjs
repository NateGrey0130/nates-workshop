// Rows per book against each survey, and every row the database holds served by
// its endpoint.
//
// Part of regression.mjs step [3/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { citingTables, bookRowsSql, countRowsPerBook, parseRowsLine, formatRowsLine } from '../../../../scripts/book-rows-lib.mjs';
import { join } from 'node:path';
import { readdirSync, readFileSync } from 'node:fs';
import { loadBookRegistry, loadNotBooks } from '../../../../scripts/books-lib.mjs';

export async function bookRowChecks({
  check, api, wrangler, state, repoRoot, appDir, classes, items, catalogs,
}) {
// ── rows per book, and what the endpoints serve ─────────────────────────────
// A clean-run count is only honest here. smoke.mjs never builds a full
// database and drift-check talks to an environment somebody has been using;
// this one was built from schema + seed + every data script, minutes ago.
//
// PER BOOK since 2026-09-24. docs/operations.md used to pin catalog TOTALS
// (classes, skills, spells, gear...). Every import moved one, so two book
// sessions in parallel edited the same lines, and the second to merge was
// wrong until rebased. Now each survey pins its own book's rows on the line
// under its status, and only the rows citing NO surveyed book stay in
// operations.md. Together they still account for every counted row, so a row
// gained or lost anywhere fails a check. scripts/book-rows-lib.mjs has the
// mechanism. The tables come from db/schema.sql, not from a list here.
{
  const tables = citingTables(repoRoot);
  const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json',
    '--command', `"${bookRowsSql(tables)}"`]);
  let rows = [];
  const out = r.stdout || '';
  for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
    try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) { rows = v.flatMap((x) => x.results || []); break; } }
    catch { /* wrangler's own log line opens with a bracket too */ }
  }
  check('the rows citing each book can be read from the fresh database', rows.length > 1000,
    `${rows.length} rows; ${(r.stderr || '').slice(0, 300)}`);

  const surveyDir = join(appDir, 'docs', 'surveys');
  const surveyed = readdirSync(surveyDir).filter((f) => f.endsWith('.md') && f !== 'README.md')
    .map((f) => f.replace(/\.md$/, ''));
  const { perBook, unsurveyed } = countRowsPerBook(rows,
    { registry: loadBookRegistry(), notBooks: loadNotBooks(), surveyed });
  for (const slug of surveyed) {
    const want = parseRowsLine(readFileSync(join(surveyDir, `${slug}.md`), 'utf8'));
    const got = perBook[slug] || {};
    const same = want !== null && JSON.stringify(Object.entries(want).sort())
      === JSON.stringify(Object.entries(got).sort());
    check(`${slug}: the survey's row counts match a clean build`, same,
      `set the line in docs/surveys/${slug}.md to: ${formatRowsLine(got, tables)}`);
  }

  const OPERATIONS = readFileSync(join(appDir, 'docs', 'operations.md'), 'utf8');
  // Anchored to the table: matching the label anywhere in the file once read a
  // different table's row and asserted the catalog held five spells.
  const TABLE = (OPERATIONS.split('| After | Rows |')[1] || '').replace(/\r\n/g, '\n').split('\n\n')[0];
  const m = /^\|\s*catalog rows citing no surveyed book\s*\|\s*(\d+)\s*\|/m.exec(TABLE);
  check('docs/operations.md: the rows citing no surveyed book match a clean build',
    m && Number(m[1]) === unsurveyed,
    m ? `operations.md says ${m[1]}, a clean build has ${unsurveyed}` : 'no such row in the | After | Rows | table');

  // WHAT THE TOTALS ALSO PROVED, kept without a written number: that each
  // endpoint serves every row the database holds. `vehicles` goes through the
  // codex index because it is the only route that reports it.
  const inDb = {};
  for (const row of rows) inDb[row.t] = (inDb[row.t] ?? 0) + 1;
  const codexIndex = await api('GET', '/codex?section=index');
  const served = {
    classes: classes.body.classes.length,
    skills: catalogs.body.skills.length,
    // One game's own percentages (BOOK-INGEST-AUDIT.md F83); the boot payload
    // is the only route that reports them.
    skill_system_bases: (catalogs.body.skillSystemBases || []).length,
    spells: catalogs.body.spells.length,
    psionic_powers: catalogs.body.psionics.length,
    gear: items.body.items.length,
    vehicles: codexIndex.body.counts?.vehicles,
  };
  for (const [t, got] of Object.entries(served)) {
    check(`the endpoints serve every ${t} row the database holds`, got === inDb[t],
      `served ${got}, the database holds ${inDb[t]}`);
  }
}

// BOOK-INGEST-AUDIT F103. The count above moves for any reason; this pins the
// ROW, because the thing that was wrong was a rules difference and not a
// tally. The catalog row is Rifts Ultimate Edition's entry - four strike
// bonuses - and Palladium Fantasy prints six, so a PF character reading the
// catalog row alone was short two.
{
  const bases = catalogs.body.skillSystemBases || [];
  const pfWp = bases.find((b) => b.skill_name === 'W.P. Targeting' && b.system === 'palladium-fantasy');
  check('Palladium Fantasy has its own W.P. Targeting schedule', !!pfWp,
    'a PF character is back on Rifts Ultimate Edition\'s four strike bonuses');
  const strikes = (t) => { try { return JSON.parse(t || '[]').filter((e) => e?.combat?.strike).length; } catch { return -1; } };
  check('and it prints six strike bonuses where the catalog row prints four',
    strikes(pfWp?.level_bonuses) === 6
    && strikes((catalogs.body.skills.find((s) => s.name === 'W.P. Targeting') || {}).level_bonuses) === 4,
    `override ${strikes(pfWp?.level_bonuses)}, catalog row ${strikes((catalogs.body.skills.find((s) => s.name === 'W.P. Targeting') || {}).level_bonuses)}`);
  // The citation the finding was named for: the row holds RUE's text, so it
  // cites RUE. Production and a fresh build disagreed about this until F103 -
  // production said Palladium Fantasy p.84, a rebuild said Rifts Ultimate
  // Edition with no page - and this is the first check that pins either.
  const wp = catalogs.body.skills.find((s) => s.name === 'W.P. Targeting');
  check('and the catalog row cites the book its text came from',
    wp?.source_book === 'Rifts Ultimate Edition p.328', wp?.source_book);
}
}
