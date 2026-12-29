// A data-script UPDATE that sorts before the rows it was written to correct.
//
// A rebuild runs `apps/character-creator/db/*.sql` in FILENAME order; production
// ran them in the order they were written. An UPDATE whose rows are inserted by
// a later-sorting script matches nothing on a rebuild, so the rebuild keeps the
// value the UPDATE was written to replace.
//
// So this replays every script in filename order on an in-memory database and
// judges the END state: an UPDATE is reported when it matched no row at its own
// place AND running it again after the last script would change a stored value.
// Matching nothing is not enough by itself. An applied script is never edited,
// so its UPDATE will always match nothing there; what a later ~NNN script can
// repair is the value the row ends with.

import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { statements } from '../../../../scripts/sql-statements.mjs';
import { appDir, repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Data scripts correct their rows on a rebuild'];

// Scripts with such an UPDATE when this check was written, and how many each
// has. Untriaged: an entry says the replay found it, not that it is harmless.
// Not a place to file a new offender. Fix one with a ~NNN script that repeats
// the write, then take its entry out; the check fails until you do.
const BASELINE = {
  'add-juicer-uprising-skills.sql': 1,
  'backfill-blank-skills.sql': 1,
  'backfill-skill-provenance.sql': 1,
  'fix-rue-gear-prices.sql': 1,
  'untag-cross-system.sql': 1,
  'zz-canonicalise-class-skill-names.sql': 6,
  'zzzz-untag-escaped-psionics.sql': 1,
};

const UPDATES = /^(?:WITH\b[\s\S]*?\)\s*)?UPDATE\s+(?:OR\s+\w+\s+)?["`[]?(\w+)/i;

// scripts: [{ file, sql }], in any order. Returns the statements that match
// nothing in filename order and would still change a row at the end, how many
// UPDATEs matched nothing at all, and what did not run.
export function misorderedUpdates(schema, seed, scripts) {
  const db = new DatabaseSync(':memory:');
  const errors = [];
  const empty = [];
  const misordered = [];
  try {
    db.exec(schema);
    db.exec(seed);
    const inOrder = [...scripts].sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
    for (const { file, sql } of inOrder) {
      for (const stmt of statements(sql)) {
        if (/^SELECT\b/i.test(stmt)) continue; // a read-back
        const table = UPDATES.exec(stmt)?.[1];
        try {
          if (!table) db.exec(stmt);
          else if (db.prepare(stmt).run().changes === 0) empty.push({ file, table, stmt });
        } catch (e) { errors.push(`${file}: ${e.message}`); }
      }
    }

    const rows = (table) => new Map(db.prepare(`SELECT rowid AS _rowid, * FROM "${table}"`).all()
      .map((r) => [r._rowid, { label: r.name ?? r.class_id ?? r.slug ?? r._rowid, value: JSON.stringify(r) }]));
    const atEnd = new Map(); // table -> its rows after the last script
    for (const { file, table, stmt } of empty) {
      if (!atEnd.has(table)) atEnd.set(table, rows(table));
      db.exec('SAVEPOINT again');
      try {
        // `changes` counts matched rows, so a match is compared value by value.
        if (db.prepare(stmt).run().changes > 0) {
          const before = atEnd.get(table);
          const changed = [...rows(table)].filter(([id, r]) => r.value !== before.get(id)?.value);
          if (changed.length) misordered.push({ file, table, rows: changed.map(([, r]) => r.label) });
        }
      } catch (e) { errors.push(`${file}, run again at the end: ${e.message}`); }
      db.exec('ROLLBACK TO again');
      db.exec('RELEASE again');
    }
  } finally {
    db.close();
  }
  return { misordered, matchedNothing: empty.length, errors };
}

export function run() {
  if (!SECTIONS.some(wantSection)) return;

  section('Data scripts correct their rows on a rebuild');
  const schema = readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8');
  const seed = readFileSync(join(repoRoot, 'db', 'seed-catalogs.sql'), 'utf8');
  const dir = join(appDir, 'db');
  const scripts = readdirSync(dir).filter((f) => f.endsWith('.sql'))
    .map((file) => ({ file, sql: readFileSync(join(dir, file), 'utf8') }))
    .filter(({ sql }) => !/^--\s*local-only\b/m.test(sql)); // a rebuild skips these too

  const { misordered, errors } = misorderedUpdates(schema, seed, scripts);
  check('every data script replays in filename order', errors.length === 0,
    `${errors.length}: ${errors.slice(0, 5).join('; ')}`);

  const found = {};
  for (const m of misordered) (found[m.file] ??= []).push(m);
  const fresh = Object.keys(found).filter((f) => found[f].length > (BASELINE[f] ?? 0));
  check('no new UPDATE sorts before the rows it corrects', fresh.length === 0,
    `${fresh.length} script(s): ` + fresh.map((f) => {
      const names = [...new Set(found[f].flatMap((m) => m.rows.map((r) => `${m.table} ${r}`)))];
      return `${f} (${found[f].length}: ${names.slice(0, 3).join(', ')}${names.length > 3 ? ', ...' : ''})`;
    }).join('; ')
      + ' - matched nothing on a rebuild and would still change those rows after the last script;'
      + ' if it has not been applied, give it a name that sorts after them; if it has, repeat the write in a ~NNN script');
  const stale = Object.keys(BASELINE).filter((f) => (found[f]?.length ?? 0) < BASELINE[f]);
  check('and every script in the baseline still has as many as it says', stale.length === 0,
    stale.map((f) => `${f}: ${found[f]?.length ?? 0}, baseline ${BASELINE[f]}`).join('; '));

  // The rule on planted scripts, so it is seen to fail on every run.
  const add = { file: 'b-add.sql', sql: "INSERT INTO skills (name, category, source) VALUES ('Planted', 'Technical', 'wrong');" };
  const fix = "UPDATE skills SET source = 'manual' WHERE name = 'Planted';";
  const planted = (...list) => {
    const r = misorderedUpdates(schema, '', list);
    return r.errors.length ? `error: ${r.errors[0]}` : r.misordered.map((m) => `${m.file} ${m.rows.join()}`).join('; ');
  };
  const cases = [
    ['an UPDATE sorting before its row is reported', 'a-fix.sql Planted', [{ file: 'a-fix.sql', sql: fix }, add]],
    ['one a later script repeats is not', '', [{ file: 'a-fix.sql', sql: fix }, add, { file: 'c-again.sql', sql: fix }]],
    ['nor one that sorts after its row', '', [add, { file: 'c-fix.sql', sql: fix }]],
    ['nor one whose row never arrives', '', [{ file: 'a-fix.sql', sql: fix }]],
  ];
  for (const [label, want, list] of cases) {
    const got = planted(...list);
    check(label, got === want, `reported "${got}", expected "${want}"`);
  }
}
