// pr-merge-lib.mjs - the decisions behind pr-merge.mjs, with no network, clock
// or file access, so the smoke suite can drive them with text.
//
// WHY IT EXISTS. On 2026-12-10 `gh pr merge 2498` failed on a GitHub GraphQL
// server error with every check green. The plan driver made one call, read the
// pull request back as OPEN and wrote BLOCKED (plan-rows stop 2). #2498's D1
// rows were already in production, so the next merge on each of the two other
// armed plans failed its drift check and blocked them too. All three sat for
// about 10 hours until the pull request was merged by hand and nothing else
// was wrong with it.
//
// What a merge attempt comes to, read from gh's exit status and output and
// from the pull request's state read back AFTER the call (never before alone:
// gh can exit non-zero once the merge has already gone through):
//
//   MERGED   the read-back says MERGED, whatever gh printed or exited
//   REFUSED  the read-back says CLOSED, or gh failed with the pull request
//            still OPEN for a reason that is not GitHub's own trouble (a red or
//            pending required check, a conflict, a ruleset, a permission). The
//            driver's stop 2, as before
//   RETRY    gh failed with the pull request still OPEN on a GitHub server or
//            network error, or gh exited 0 and the read-back still says OPEN,
//            or the read-back itself failed. Tried again after a wait; each
//            attempt reads the state first and never calls merge on a pull
//            request that read back MERGED, or on one it could not read

export const REPO = 'NateGrey0130/nates-workshop';

// Waits before the second and third attempt: three attempts in under three
// minutes, inside the Bash tool's ten-minute timeout that plan-rows asks for.
// A dated starting value (2026-12-11), to be re-measured against real failures.
export const WAITS_MS = [45 * 1000, 90 * 1000];
export const ATTEMPTS = WAITS_MS.length + 1;

// GitHub's own trouble, as gh prints it. "Base branch was modified" is GitHub
// asking for the merge to be tried again after main moved under it.
const TRANSIENT = new RegExp([
  'server error', 'something went wrong', 'internal error', 'HTTP 50[0234]\\b', 'bad gateway', 'service unavailable',
  'gateway time-?out', 'timed out', 'timeout', 'ECONNRESET', 'ETIMEDOUT', 'ECONNREFUSED', 'EAI_AGAIN',
  'connection reset', 'unexpected EOF', 'TLS handshake', 'secondary rate limit', 'base branch was modified',
].join('|'), 'i');

export function isTransient(output) {
  return TRANSIENT.test(String(output ?? ''));
}

// The last line gh printed that says anything, for the closing message.
export function gist(output) {
  const lines = String(output ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return (lines[lines.length - 1] ?? '(nothing printed)').slice(0, 200);
}

// status: gh's exit status. output: its stdout and stderr. state: the read-back
// ('OPEN', 'MERGED' or 'CLOSED'), or null when the read-back failed.
// Returns { outcome, why }.
export function attemptVerdict({ status, output, state }) {
  if (state === 'MERGED') {
    return { outcome: 'MERGED', why: status === 0 ? '' : `gh exited ${status} but the merge went through: ${gist(output)}` };
  }
  if (state === 'CLOSED') return { outcome: 'REFUSED', why: 'the pull request is closed, not merged' };
  if (state === null) return { outcome: 'RETRY', why: `the state could not be read back after the merge call (gh exited ${status})` };
  if (status === 0) return { outcome: 'RETRY', why: 'gh exited 0 but the pull request still reads OPEN' };
  if (isTransient(output)) return { outcome: 'RETRY', why: `GitHub failed the merge: ${gist(output)}` };
  return { outcome: 'REFUSED', why: gist(output) };
}

// The script's exit, after the attempts. 0 merged; 1 refused (plan-rows stop
// 2); 3 GitHub kept failing with the pull request open, which is not a stop:
// the driver leaves the row READY and plan-tick reads it as MERGE-FIRST again.
export function finalLine(pr, outcome, why, attempts) {
  if (outcome === 'MERGED') return { code: 0, line: `MERGED #${pr}${attempts > 1 ? ` on attempt ${attempts}` : ''}${why ? ` (${why})` : ''}` };
  if (outcome === 'REFUSED') return { code: 1, line: `MERGE REFUSED #${pr}: ${why}` };
  return { code: 3, line: `MERGE NOT DONE #${pr} after ${attempts} attempts, still open: ${why}` };
}
