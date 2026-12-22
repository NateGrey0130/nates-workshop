// A game tag a data script sets on a psionic power, and a later-sorting blanket
// untag then clears on a rebuild.
//
// A rebuild runs the data scripts in FILENAME order; production ran them in the
// order they were written. `untag-cross-system.sql` and
// `zzzz-untag-escaped-psionics.sql` clear `psionic_powers.system` on every row,
// so a new add script that tags its powers and sorts before them is tagged in
// production and untagged on a rebuild. It happened four times by 2026-12-22 and
// only repo-vs-live.mjs saw it, which needs production. The game-tag check in
// regression.mjs could not: it expects NULL for a book it does not list, and
// NULL is what the wipe leaves.
//
// So this replays the scripts' own writes to `psionic_powers`, in filename
// order, on an in-memory database. It needs no list of books: what a row should
// carry is what its last script said. A tag a later script restores passes, and
// so does one a later script clears BY NAME, which is a decision about that row.

import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { collapseWhitespace, statements } from '../../../../scripts/sql-statements.mjs';
import { appDir, repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Psionic tags survive a rebuild'];

// Scripts whose tags the blanket untag was MEANT to clear. The sixteen Rifts
// Ultimate Edition powers are open to every system; the header of
// zzzz-untag-escaped-psionics.sql has the decision. Not a place to file a new
// offender: that one needs its tag restored.
const DECIDED_UNTAGGED = new Set(['add-rue-psionics-gap.sql']);

const WRITES_PSIONICS = /^(?:(?:INSERT|REPLACE)(?: OR \w+)? INTO|UPDATE(?: OR \w+)?|DELETE FROM) psionic_powers\b/i;
// No WHERE, or one that reads nothing but the tag itself.
const BLANKET_UNTAG = /^UPDATE psionic_powers SET system = NULL(?: WHERE system\b(?!.*\b(?:AND|OR)\b).*)?$/i;

// scripts: [{ file, sql }], in any order. Returns every tag a blanket untag
// cleared and nothing restored, the blanket scripts seen, and what did not run.
export function undoneTags(schema, seed, scripts) {
  const db = new DatabaseSync(':memory:');
  const undone = [];
  const blankets = new Set();
  const errors = [];
  try {
    db.exec(schema);
    db.exec(seed);
    const read = db.prepare('SELECT id, name, system FROM psionic_powers');
    const tags = () => new Map(read.all().map((r) => [r.id, r]));
    const set = new Map(); // id -> { name, tag, file, clearedBy }
    let before = tags();
    const inOrder = [...scripts].sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
    for (const { file, sql } of inOrder) {
      if (!sql.includes('psionic_powers')) continue;
      for (const raw of statements(sql)) {
        const stmt = collapseWhitespace(raw);
        if (!WRITES_PSIONICS.test(stmt)) continue;
        const blanket = BLANKET_UNTAG.test(stmt);
        if (blanket) blankets.add(file);
        try { db.exec(raw); }
        catch (e) { errors.push(`${file}: ${e.message}`); continue; }
        const after = tags();
        for (const id of set.keys()) if (!after.has(id)) set.delete(id);
        for (const [id, { name, system }] of after) {
          if (system === (before.get(id)?.system ?? null)) continue;
          if (system !== null) set.set(id, { name, tag: system, file, clearedBy: null });
          else if (blanket && set.has(id)) set.get(id).clearedBy = file;
          else set.delete(id);
        }
        before = after;
      }
    }
    for (const t of set.values()) if (t.clearedBy) undone.push(t);
  } finally {
    db.close();
  }
  return { undone, blankets: [...blankets], errors };
}

export function run() {
  if (!SECTIONS.some(wantSection)) return;

  section('Psionic tags survive a rebuild');
  const schema = readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8');
  const seed = readFileSync(join(repoRoot, 'db', 'seed-catalogs.sql'), 'utf8');
  const dir = join(appDir, 'db');
  const scripts = readdirSync(dir).filter((f) => f.endsWith('.sql'))
    .map((file) => ({ file, sql: readFileSync(join(dir, file), 'utf8') }));

  const { undone, blankets, errors } = undoneTags(schema, seed, scripts);
  check('every write to psionic_powers replays', errors.length === 0, errors.slice(0, 5).join('; '));
  check('the replay recognises both blanket untags',
    blankets.join() === 'untag-cross-system.sql,zzzz-untag-escaped-psionics.sql', blankets.join(', '));

  const byFile = {};
  for (const t of undone) if (!DECIDED_UNTAGGED.has(t.file)) (byFile[t.file] ??= []).push(t);
  check('no psionic power loses its game tag to a later-sorting blanket untag',
    Object.keys(byFile).length === 0,
    Object.entries(byFile).map(([file, ts]) =>
      `${file} tags ${ts.length} (${ts.slice(0, 3).map((t) => `${t.name}: ${t.tag}`).join(', ')}${ts.length > 3 ? ', ...' : ''}), `
      + `and ${ts[0].clearedBy} clears them on a rebuild`).join('; ')
      + ' - if the script has not been applied, give it a name that sorts after the untag; if it has, restore the tag in a ~NNN script');
  const stale = [...DECIDED_UNTAGGED].filter((f) => !undone.some((t) => t.file === f));
  check('and every script excused from that still needs it', stale.length === 0, stale.join(', '));

  // The rule on planted scripts, so it is seen to fail on every run.
  const add = (file, name) => ({ file, sql: `INSERT INTO psionic_powers (name, category, isp, system) VALUES ('${name}', 'Super', 5, 'rifts');` });
  const untag = { file: 'untag-all.sql', sql: 'UPDATE psionic_powers\n   SET system = NULL\n WHERE system IS NOT NULL;' };
  const planted = (...list) => {
    const r = undoneTags(schema, '', list);
    return r.errors.length ? `error: ${r.errors[0]}` : r.undone.map((t) => t.name).join();
  };
  const cases = [
    ['a tag set before the untag is reported', 'Planted', [untag, add('add-new-book.sql', 'Planted')]],
    ['one set after it is not', '', [untag, add('~900-new-book.sql', 'Planted')]],
    ['nor one a later script restores', '', [untag, add('add-new-book.sql', 'Planted'),
      { file: '~900-restore.sql', sql: "UPDATE psionic_powers SET system = 'rifts' WHERE name = 'Planted';" }]],
    ['a restore that misses a row leaves that row reported', 'Missed', [untag,
      add('add-new-book.sql', 'Planted'), add('add-new-book-2.sql', 'Missed'),
      { file: '~900-restore.sql', sql: "UPDATE psionic_powers SET system = 'rifts' WHERE name = 'Planted';" }]],
    ['a tag cleared by name is a decision, not a loss', '', [add('add-new-book.sql', 'Planted'),
      { file: 'untag-one.sql', sql: "UPDATE psionic_powers SET system = NULL WHERE name = 'Planted';" }]],
  ];
  for (const [label, want, list] of cases) {
    const got = planted(...list);
    check(label, got === want, `reported "${got}", expected "${want}"`);
  }
}
