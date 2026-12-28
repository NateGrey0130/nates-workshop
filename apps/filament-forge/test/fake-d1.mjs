// A stand-in for the tools group's D1 (DB_TOOLS), so a smoke test can call a
// route handler in-process: node:sqlite in memory, built from
// db/schema-tools.sql itself, so the SQL a handler sends is the SQL that runs
// against the tables a new database gets.
//
// It covers the part of D1's API the FilamentForge and MediaVault handlers
// call, and nothing more: prepare, bind, first, all, run and batch. A method
// that is missing here throws, which is the wanted answer.
//
// Three things D1 does that a plain wrapper would hide are kept:
//   - batch() is one transaction: a statement that fails undoes the earlier ones
//   - a statement given the wrong number of values is refused (node:sqlite
//     would store NULL for the missing ones)
//   - a statement takes at most 100 values

import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const SCHEMA = new URL('../../../db/schema-tools.sql', import.meta.url);
const MAX_BOUND = 100;

// Every handler uses plain `?`, never `?1`, so counting them is enough.
const placeholders = (sql) => (sql.replace(/'(?:[^']|'')*'/g, '').match(/\?/g) || []).length;

// Returns { db, sqlite }: `db` goes in env.DB_TOOLS, and `sqlite` is the
// database underneath, for seeding rows and for reading what was written.
export function fakeD1() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(SCHEMA, 'utf8'));

  const statement = (sql, args) => {
    // Nothing is compiled until the statement runs, so bad SQL rejects there
    // and reaches the handler's catch, as it does on D1.
    const execute = () => {
      if (args.length > MAX_BOUND) throw new Error(`too many SQL variables: ${args.length}`);
      if (args.length !== placeholders(sql)) {
        throw new Error(`Wrong number of parameter bindings: ${args.length} for ${placeholders(sql)}`);
      }
      const st = sqlite.prepare(sql);
      if (st.columns().length) return { success: true, results: st.all(...args), meta: { changes: 0 } };
      return { success: true, results: [], meta: { changes: Number(st.run(...args).changes) } };
    };
    return {
      execute,
      bind: (...values) => statement(sql, values),
      first: async () => execute().results[0] ?? null,
      all: async () => execute(),
      run: async () => execute(),
    };
  };

  const db = {
    prepare: (sql) => statement(sql, []),
    batch: async (statements) => {
      sqlite.exec('BEGIN');
      try {
        const out = statements.map((s) => s.execute());
        sqlite.exec('COMMIT');
        return out;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
  };
  return { db, sqlite };
}
