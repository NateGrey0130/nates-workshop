// scripts/audit-citations.mjs: a report, and what keeps it one.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = [
  'Audit citation sweep',
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Audit citation sweep');
{
  // BOOK-INGEST-AUDIT.md F12. A class's extraction note records both what the
  // BOOK prints - permanent - and what the APP could do that day - perishable -
  // in the same paragraph, and nothing swept the citers when a finding was
  // taken. `scripts/audit-citations.mjs` turns "who mentions F8" into a command.
  //
  // WHAT IS PINNED HERE IS ITS POSTURE, not its output: the output depends on a
  // live database and belongs to the person taking a finding.
  const cites = readFileSync(join(repoRoot, 'scripts', 'audit-citations.mjs'), 'utf8');

  // Executable lines only. The file EXPLAINS in prose why it does not read an
  // outcome note, quoting the words those notes use - so a check that scanned
  // the whole file would fail on the comment that exists to prevent the thing
  // it is checking for. That is not hypothetical: INGESTION-AUDIT F14, the
  // finding that DESCRIBES the outcome-note format, carries the note's own
  // shape inside backticks and every grep reports it taken when it is open.
  const code = cites.split('\n')
    .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
    .join('\n');

  check('the citation sweep reads no outcome note', (() => {
    // The words an outcome note is written in. Any of them in EXECUTABLE code
    // would mean it had started deciding whether a finding was taken.
    return !/\b(Taken|Adjusted|Moot|Closed without)\b/.test(code);
  })(), 'it must answer who cites what, never whether the finding still stands');

  check('and sets no exit code of its own',
    !/process\.exit|process\.exitCode|exitCode\s*=/.test(code),
    'a gate here fires on every class citing a still-open finding');

  // It has to know EVERY shape the corpus uses, and there are three. The
  // Galactic Tracer writes "Filed as F6 in the Empire batch"; most notes write
  // the path, "BOOK-INGEST-AUDIT.md F3"; and the notes F53, F56 and F61-F63
  // wrote cite the bare menu, "BOOK-INGEST-AUDIT F61". On 2026-09-11 the script
  // answered "0 of 267" for F61 and F63 while production held their citers.
  //
  // So these run the script's OWN patterns, lifted out of its source. The check
  // they replace asked only that the file CONTAIN "BOOK-INGEST-AUDIT", and it
  // passed the whole time the bare form was invisible.
  const patterns = eval(cites.match(/const PATTERNS = (\[[\s\S]*?\n\];)/)?.[1]
    ?.replace(/\/\/[^\n]*/g, '').replace(/;$/, '') || 'null');
  const found = (text) => JSON.stringify(Array.isArray(patterns)
    ? patterns.flatMap((rx) => [...text.matchAll(rx)].map((m) => m[1].toUpperCase()))
    : null);
  check('the citation patterns are found',
    Array.isArray(patterns) && patterns.length > 0 && patterns.every((rx) => rx instanceof RegExp));
  check('and they match the bare-menu form the Spirit West notes use',
    found('capped at level 3 (BOOK-INGEST-AUDIT F61). Paradox') === '["F61"]',
    found('capped at level 3 (BOOK-INGEST-AUDIT F61). Paradox'));
  // ONCE: a class's Set dedupes a finding, but the LIMIT passages are collected
  // per match, so two patterns reading the same text would list it twice.
  check('and the path form, ONCE - no second pattern reads the same citation',
    found('The app has no way to say that; see BOOK-INGEST-AUDIT.md F23(a).') === '["F23"]',
    found('The app has no way to say that; see BOOK-INGEST-AUDIT.md F23(a).'));
  check('and the "Filed as" form',
    found('Filed as F6 in the Empire batch') === '["F6"]',
    found('Filed as F6 in the Empire batch'));
  // The script answers for BOOK-INGEST alone, and eleven menus number with F.
  check('and no other menu\'s F-number',
    found('see INGESTION-AUDIT F8 and SKILL-AUDIT F30') === '[]',
    found('see INGESTION-AUDIT F8 and SKILL-AUDIT F30'));

  // The protocol half. Taking a finding already required an outcome note in the
  // same PR; the step that was skipped is correcting the classes that cite it.
  const menu = readFileSync(join(repoRoot, '.claude', 'skills', 'audit-menu', 'SKILL.md'), 'utf8');
  check('the audit-menu skill requires citing classes to be corrected',
    /Correct every class note that cites the finding/.test(menu));
  check('and points at the command that lists them',
    /audit-citations\.mjs/.test(menu));

  // The convention half - where a note should draw the line in the first place.
  const importSkill = readFileSync(join(repoRoot, '.claude', 'skills', 'class-import', 'SKILL.md'), 'utf8');
  check('the class-import skill separates the permanent half from the perishable',
    /extraction_notes/.test(importSkill) && /perishable/i.test(importSkill));

  // The denominator. A retired class stays in imported_classes with deleted_at
  // set and status still 'published' - the generic warlock since 2026-09-04,
  // elemental-shaman since F63 split it on 2026-09-11 - so the unfiltered query
  // printed "of 267 published classes" when 265 could be picked, and would list
  // a retired class beside the live citers. Status alone is not the test;
  // drift-check, retro-check and source-coverage all ask both columns.
  //
  // So this runs the script's OWN live-row test, lifted out of its source,
  // rather than asking that the file mention deleted_at - a comment would.
  const liveSrc = code.match(/const isLive = ([^\n]+);/)?.[1];
  const isLive = liveSrc ? new Function(`return ${liveSrc}`)() : null;
  check('the citation sweep has a live-class test',
    typeof isLive === 'function', 'expected `const isLive = (r) => ...;` on one executable line');
  check('and it refuses a retired class that kept status published',
    typeof isLive === 'function'
      && isLive({ status: 'published', deleted_at: null }) === true
      && isLive({ status: 'published', deleted_at: '2026-09-11 00:00:00' }) === false
      && isLive({ status: 'draft', deleted_at: null }) === false);
  // A column the SELECT never asked for reads undefined, and a test written as
  // `== null` would then call every retired row live.
  check('and a row without the column is not live by default',
    typeof isLive === 'function' && isLive({ status: 'published' }) === false);
  const select = code.match(/d1Query\(\s*'(SELECT [^']*)'/)?.[1] ?? '';
  check('and the query selects both columns that test reads',
    /\bstatus\b/.test(select) && /\bdeleted_at\b/.test(select), select || 'no d1Query SELECT found');
  // The retired rows are FETCHED and set aside, never filtered in SQL: a
  // retired class's note is still a note, and hiding it silently is the
  // failure this script exists to prevent. It lists them after the live ones.
  check('and it keeps retired rows so it can list them, not drop them',
    select !== '' && !/\bWHERE\b/i.test(select), select);
}
}
