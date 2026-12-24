#!/usr/bin/env node
// local-d1-copy.mjs - give this worktree a whole copy of the main checkout's
// local D1.
//
//   node .claude/scripts/local-d1-copy.mjs                  the main checkout's .wrangler/state/v3 into this tree's
//   node .claude/scripts/local-d1-copy.mjs --from <state> --to <state>    two other .wrangler/state directories
//
// Why not `cp -r`: every database there is in WAL mode, so its newest rows live
// in a -wal file beside it (77 MB of it on 2026-12-23), and `cp` takes the two
// one after the other. The shipping driver applies each merge to that same
// database while extraction workers are starting, and a checkpoint between the
// two reads leaves a copy that is half old and half new. Each .sqlite is taken
// here by SQLite's own backup, inside one read of the source, and no -wal or
// -shm is copied. Everything else under v3 is copied as it is.
//
// Run it again to start over: the old copy and its -wal go first, since a -wal
// left beside a new database is replayed into it.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DatabaseSync, backup } from 'node:sqlite';

const args = process.argv.slice(2);
const valueOf = (name) => { const i = args.indexOf(name); return i === -1 ? null : args[i + 1] ?? ''; };
const git = (what) => execFileSync('git', ['rev-parse', '--path-format=absolute', what], { encoding: 'utf8' }).trim();
const die = (why) => { console.error(`local-d1-copy: ${why}`); process.exit(1); };
if (args.some((a, i) => (a.startsWith('--') ? !['--from', '--to'].includes(a) : !['--from', '--to'].includes(args[i - 1])))) {
  die('usage: node .claude/scripts/local-d1-copy.mjs [--from <.wrangler/state>] [--to <.wrangler/state>]');
}

const from = resolve(valueOf('--from') ?? join(git('--git-common-dir'), '..', '.wrangler', 'state'), 'v3');
const to = resolve(valueOf('--to') ?? join(git('--show-toplevel'), '.wrangler', 'state'), 'v3');
if (from.toLowerCase() === to.toLowerCase()) die(`${to} is the database it would copy from: run it in a worktree`);
if (!existsSync(from)) die(`nothing at ${from}`);

let databases = 0;
async function copy(src, dest) {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const a = join(src, entry.name), b = join(dest, entry.name);
    // A set-aside copy of the database is nobody's to start from.
    if (entry.isDirectory()) { if (!/\.backup-/.test(entry.name)) await copy(a, b); continue; }
    if (/\.sqlite-(?:wal|shm)$/.test(entry.name)) continue;
    if (!entry.name.endsWith('.sqlite')) { copyFileSync(a, b); continue; }
    for (const tail of ['', '-wal', '-shm']) rmSync(b + tail, { force: true });
    const db = new DatabaseSync(a, { readOnly: true }); // the source is never written, its -wal included
    try {
      db.exec('PRAGMA busy_timeout = 30000');
      // One step takes every page, so no write can land between two of them.
      await backup(db, b, { rate: 0x7fffffff });
    } finally { db.close(); }
    databases += 1;
  }
}
try { await copy(from, to); } catch (err) { die(`${String(err.message).split('\n')[0]}; the copy at ${to} is not whole, run it again`); }
console.log(`local-d1-copy: ${databases} databases copied whole from ${from} to ${to}`);
