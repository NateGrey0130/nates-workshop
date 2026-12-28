// d1-gate-lib.mjs - the pure part of d1-apply.mjs's green gate: which files
// still need a green pull request before they may reach production, and
// whether the pull request at this commit has one. Also which migrations the
// target has already recorded (recordedRefusal). No git, no gh, no D1 here, so
// apps/character-creator/test/checks/d1-apply-gate.mjs drives it with shaped
// readings.
//
// Why it exists: since 2026-12-23 a plan's worker applies to production with no
// one asked (`.claude/settings.json`), and data goes in before the merge, so
// the required checks are the only review a data script gets. Nothing made the
// apply wait for them.

// The names main's ruleset requires (CLAUDE.md, first paragraph).
export const REQUIRED_CHECKS = ['smoke', 'menus', 'regression'];

// Book text the Marvel loader writes. It is gitignored on purpose (no book
// prose in a tracked file), so it can never be in a pull request and the gate
// lets it through by name. No other untracked file is let through.
const isLocalBookText = (file) => /^\.cache\/msh\/.+\.sql$/.test(file);

// files: [{ file, disk, head, main }], each a git blob id or null: the bytes
// about to be applied, the file at HEAD, the file on origin/main. A file whose
// bytes main already holds passed the checks when it merged.
export function filesNeedingGreen(files) {
  return files.filter((f) => !isLocalBookText(f.file) && (!f.disk || f.disk !== f.main));
}

// One check's current result. A re-run adds a second entry under the same
// name, so the latest start wins; a tie keeps the later entry.
function latest(checks, name) {
  return checks.filter((c) => c.name === name)
    .reduce((a, b) => (!a || String(b.startedAt ?? '') >= String(a.startedAt ?? '') ? b : a), null);
}

// Why these files may not be applied yet, or null when they may.
// pr: the open pull request whose head commit is HEAD ({ number, checks }), or
// null when there is none.
export function gateRefusal({ files, pr, head }) {
  const need = filesNeedingGreen(files);
  if (!need.length) return null;
  const uncommitted = need.filter((f) => !f.disk || f.disk !== f.head);
  if (uncommitted.length) {
    return `not committed as they stand on disk, so no check has read them: ${uncommitted.map((f) => f.file).join(', ')}`;
  }
  if (!pr) return `no open pull request has this checkout's commit ${String(head).slice(0, 8)} as its head - push it and open one`;
  const bad = REQUIRED_CHECKS.map((name) => [name, latest(pr.checks, name)])
    .filter(([, c]) => c?.conclusion !== 'SUCCESS')
    .map(([name, c]) => `${name} ${c ? (c.conclusion || c.status || 'pending').toLowerCase() : 'not reported'}`);
  return bad.length ? `#${pr.number} is not green: ${bad.join(', ')}` : null;
}

// Why these files may not be applied to this target again, or null when they may.
// recorded: the filenames in the target's own schema_migrations, or null when
// that could not be read, which refuses a migration rather than guessing.
//
// Migrations only. Several rebuild a table by naming its columns (058: CREATE,
// INSERT ... SELECT, DROP), so a second run copies the columns that existed when
// the file was written and drops every later one, without an error. A recorded
// data script is let through: the documented glob re-applies the directory.
// Nothing overrides this, by ruling (Nate, 2026-12-28).
export function recordedRefusal({ files, recorded }) {
  const migrations = files.filter((f) => /(^|\/)db\/migrations\/.+\.sql$/i.test(f.replace(/\\/g, '/')));
  if (!migrations.length) return null;
  if (!recorded) {
    return `could not read which migrations this target has recorded, so these may already be applied: ${migrations.join(', ')}. `
      + 'There is no override: make the ledger readable and run again';
  }
  // Case is ignored because Windows opens either spelling.
  const known = new Set([...recorded].map((name) => name.toLowerCase()));
  const again = migrations.filter((f) => known.has(f.split(/[\\/]/).pop().toLowerCase()));
  if (!again.length) return null;
  return `already recorded in this target's schema_migrations: ${again.join(', ')}. A second run of a migration that `
    + 'rebuilds a table drops every column added since. There is no override: leave it out, or write a new migration';
}

// The bookmark in `wrangler d1 time-travel info --json` output, which npx can
// precede with its own notices. Null when there is none to read.
export function bookmarkFrom(out) {
  return /"bookmark"\s*:\s*"([^"]+)"/.exec(String(out ?? ''))?.[1] ?? null;
}
