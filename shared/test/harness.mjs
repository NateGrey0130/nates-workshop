// The bits every app's test suite needs: how to record a result, how a
// section announces itself, and the summary line a merge is gated on.
//
// Shared since the codebase split into groups (groups.json): the tools and
// Marvel suites used to import this from apps/character-creator/test/, so a
// change to the character creator's test tree could break every other app's
// suite. The character creator's own harness.mjs re-exports all of this and
// adds the one thing only that app needs - where its moved pages live.
//
// Its own file so a check file can import it without importing every other
// check file. Node has native ESM, so this costs nothing at runtime - the
// no-build-step rule that keeps the PAGE scripts in one piece each does not
// apply to a script only Node ever loads.

import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

let failures = 0;
let checks = 0;
let skippedGates = 0;
let skippedChecks = 0;
let current = null;
const sections = [];

// --section <name> runs only the sections whose names contain <name> -
// case-insensitive, repeatable, comma-separated. The fast path between edits
// (F2 of EFFICIENCY-AUDIT.md): the wrangler-backed environment half gates
// itself on wantSection and is skipped entirely when no filter asks for it.
// The merge gate stays the FLAGLESS run, and a partial run labels its summary
// line PARTIAL so its output cannot pass for the gate's. A filter matching
// nothing is a failure, not a quiet green: the likeliest cause is a typo. The
// next likeliest used to be a checks module whose declared section list had
// drifted - rendered-ui.mjs announced two sections its list did not carry
// until 2026-09-17 - and since then the flagless run reads every module's
// list against its section() calls (smoke.mjs, 'The checks modules declare
// the sections they run'), so on a green main a no-match is the typo.
//
// A passing check prints nothing unless asked: --verbose, or WORKSHOP_VERBOSE
// set to anything but empty or 0, prints its `  ok  <label>` line again. A
// flagless character-creator run printed thousands of those lines and every
// session running the suite held them in context. A FAIL line still prints
// where it happens, and summary() still lists every failure and the count, so
// the quiet run carries everything a red run needs (Nate, 2026-11-03: quiet in
// CI too).
const filters = [];
let verboseFlag = false;
for (let i = 2; i < process.argv.length; i++) {
  if (process.argv[i] === '--verbose') verboseFlag = true;
  if (process.argv[i] === '--section' && process.argv[i + 1]) {
    for (const part of process.argv[++i].split(',')) {
      const f = part.trim().toLowerCase();
      if (f) filters.push(f);
    }
  }
}
export const filtered = filters.length > 0;
const envVerbose = process.env.WORKSHOP_VERBOSE;
const verbose = verboseFlag || (envVerbose !== undefined && envVerbose !== '' && envVerbose !== '0');

export function wantSection(name) {
  return !filtered || filters.some((f) => name.toLowerCase().includes(f));
}

// A section announces what it covers. It used to be a bare console.log with a
// hand-maintained number - [1c25l], [1c11b] - and the numbering had stopped
// matching execution order in nine places, so it asserted something false about
// the file it was labelling. The name was always the real identifier.
export function section(name) {
  current = { name, checks: 0, failures: 0, active: wantSection(name) };
  if (!current.active) return;
  sections.push(current);
  console.log('\n' + name);
}

export function check(label, cond, detail) {
  if (current && !current.active) return;
  checks++;
  if (current) current.checks++;
  if (cond) {
    if (verbose) console.log('  ok  ' + label);
  } else {
    failures++;
    if (current) current.failures++;
    const line = 'FAIL ' + label + (detail ? ' \u2014 ' + detail : '');
    failed.push((current ? current.name + ': ' : '') + line);
    console.error('  ' + line);
  }
}
const failed = [];

// A gate that could not run: `count` is how many checks stood behind it. Always
// printed, because a check that did not run is not a pass and used to be
// recorded as one. It is never a failure: a cache that lives on one machine is
// missing everywhere else by design (Nate, 2026-12-28).
export function skip(label, count = 1) {
  if (current && !current.active) return;
  skippedGates++;
  skippedChecks += count;
  console.log('  skip ' + label + ' (' + plural(count, 'check') + ')');
}

export function skipTotals() {
  return { gates: skippedGates, checks: skippedChecks };
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Named so a failure can say WHICH group it was in, which a flat list of 768
// results cannot.
export function summary() {
  if (filtered && sections.length === 0) {
    console.error('\nno section matched --section ' + filters.join(', '));
    return 1;
  }
  if (failures) {
    // Every failure again, together, at the end. A --verbose run prints one
    // line per check, thousands of them, and a FAIL in the middle is otherwise
    // found by searching. Section first, so each line reads on its own.
    console.error('\nfailed checks:');
    for (const f of failed) console.error('  ' + f);
    console.error('\nfailing sections:');
    for (const s of sections.filter((x) => x.failures)) {
      console.error('  ' + s.name + ' \u2014 ' + s.failures + ' of ' + s.checks);
    }
  }
  const note = filtered
    ? ` \u2014 --section ${filters.join(', ')}; the merge gate is the flagless run`
    : '';
  // Nothing at all when nothing was skipped, so such a suite's line never moved.
  const skips = skippedGates
    ? `, ${plural(skippedChecks, 'check')} skipped behind ${plural(skippedGates, 'gate')}`
    : '';
  console.log(failures === 0
    ? `\n${filtered ? 'PARTIAL SMOKE PASSED' : 'SMOKE TEST PASSED'} (${checks} checks in ${sections.length} sections)${skips}${note}`
    : `\n${filtered ? 'PARTIAL SMOKE FAILED' : 'SMOKE TEST FAILED'} (${failures} of ${checks} checks)${skips}${note}`);
  return failures;
}
