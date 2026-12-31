// The CHECK that keeps gear.slug from being empty, and the seed line that
// reads its text.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['gear refuses an empty slug'];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- gear refuses an empty slug ----------
// `047` made gear.slug NOT NULL and left '' legal, which satisfies NOT NULL and
// UNIQUE and joins to nothing; `093` is the CHECK. Its seed line is guarded on
// the CHECK's TEXT in sqlite_master, because pragma_table_info cannot see a
// CHECK, so that text has to be the same three times: in schema.sql's CREATE
// (what a fresh database stores), in 093's CREATE (what a migrated one
// stores), and in the guard that reads either. A CHECK reworded in one place
// leaves the guard reading nothing, and the database reports itself
// un-migrated with the constraint in place.
section('gear refuses an empty slug');
{
  const schema = readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8').replace(/\r\n/g, '\n');
  const migration = readFileSync(join(repoRoot, 'db', 'migrations', '093-gear-slug-check.sql'), 'utf8')
    .replace(/\r\n/g, '\n');
  const noComments = (s) => s.replace(/--[^\n]*/g, '');
  const slugLine = (sql, table) => {
    const body = noComments(sql).match(new RegExp(`CREATE TABLE (?:IF NOT EXISTS )?${table}\\s*\\(([\\s\\S]*?)\\n\\);`))?.[1] || '';
    return body.split('\n').find((l) => /^\s*slug\s+TEXT\b/.test(l))?.trim() || '';
  };
  const fresh = slugLine(schema, 'gear');
  const migrated = slugLine(migration, 'gear_new');
  const CHECK_TEXT = "CHECK (slug <> '')";
  check("schema.sql's gear slug carries CHECK (slug <> '')", fresh.includes(CHECK_TEXT), fresh || 'no slug line in gear');
  check("and 093's rebuilt gear carries the same text", migrated.includes(CHECK_TEXT), migrated || 'no slug line in gear_new');

  // The guard, with SQL's doubled quote undone, must be the CHECK's own text.
  const at = schema.indexOf("'093-gear-slug-check.sql'");
  const seed = at < 0 ? '' : schema.slice(at, schema.indexOf(';', at));
  const guardText = (seed.match(/instr\(sql, '((?:[^']|'')*)'\)/)?.[1] || '').replace(/''/g, "'");
  check("093's seed line is guarded on the CHECK's text in gear's sqlite_master row",
    /sqlite_master WHERE type = 'table' AND name = 'gear'/.test(seed) && guardText === CHECK_TEXT,
    `guard reads ${JSON.stringify(guardText)} in: ${seed.slice(0, 300)}`);
  check('and the seed line comes after the gear CREATE it reads',
    at > schema.indexOf('CREATE TABLE IF NOT EXISTS gear ('), `seed at ${at}`);
}
}
