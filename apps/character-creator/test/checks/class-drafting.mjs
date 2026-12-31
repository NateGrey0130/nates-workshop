// The scripts that draft a class: the extractor, and the escaping of its text.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildUserPrompt, SYSTEM_PROMPT_CACHE } from '../../../../scripts/extraction-prompt.mjs';
import { repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = [
  'Draft apostrophe escaping',
  'Backend class extractor',
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- 1c26. Secondary schedules and group bonuses ----------
section('Draft apostrophe escaping');
{
  // BOOK-INGEST-AUDIT.md F13. Ten Phase World classes shipped with doubled
  // apostrophes in their STORED markdown, because the drafts had been escaped
  // for SQL before `--emit-script` escaped them again. It renders to the reader
  // exactly as stored, so a class detail page showed two where one was written.
  //
  // The generator was never the cause, and this pins that: `literal()` doubles
  // each apostrophe exactly ONCE. All 157 add-*-class.sql files went through it
  // and exactly ten came out over-escaped, which is the arithmetic that
  // acquitted it - a broken generator would have done it to all 157.
  const cc = readFileSync(join(repoRoot, 'scripts', 'class-check.mjs'), 'utf8');
  const doublings = [...cc.matchAll(/replace\(\/'\/g, ?"''"\)/g)];
  check('class-check doubles an apostrophe in exactly two places',
    doublings.length === 2,
    `${doublings.length} - one for column values, one for spliced markdown`);

  // The advisory that catches the next pre-escaped draft. A WARNING, because a
  // doubled apostrophe is legal prose if the author meant it, and F13's posture
  // is explicit that a gate on it would be wrong.
  check('and warns when a draft arrives already escaped',
    cc.includes('doubled apostrophe(s) in the draft'));
  check('and that warning moves no exit code', (() => {
    const at = cc.indexOf('doubled apostrophe(s) in the draft');
    const block = cc.slice(cc.lastIndexOf('const doubled', at), at + 200);
    return block.includes('warnings.push') && !block.includes('errors.push');
  })());

  // The sweep is scoped to the ten ids rather than the whole table, so a class
  // that legitimately wants a doubled apostrophe later is untouched.
  const sweep = readFileSync(join(repoRoot, 'apps', 'character-creator', 'db',
    'fix-doubled-apostrophes.sql'), 'utf8');
  check('the sweep is scoped to named classes, not the whole table',
    sweep.includes('WHERE class_id IN ('));
  check('and it names every class it touches in its header',
    (sweep.match(/^--   [a-z-]+ +\d+$/gm) || []).length === 10);
}

// ---------- 1e-ter. The backend class extractor ----------
//
// scripts/extract-class.mjs replaces the in-app importer's extraction half.
// These pin the things about it that are load-bearing and would break
// silently: the art-page threshold, the cached-text prompt, the metering, and
// the fact that it drafts rather than publishes.
section('Backend class extractor');
{
  const src = readFileSync(join(repoRoot, 'scripts', 'extract-class.mjs'), 'utf8');

  // THE THRESHOLD IS THE WHOLE POINT OF THE GUARD. Wormwood p056 is 14 bytes
  // trimmed and p058 is 8; the smallest page in that book that is REAL text is
  // p074 at 744, the Hospitaller's code of chivalry set in one sparse column. A
  // threshold at or above 744 refuses a real page; one at or below 14 waves the
  // art through, which is how the Apok loses a third of itself.
  const m = src.match(/const ART_PAGE_BYTES = (\d+);/);
  check('the extractor states an art-page threshold', !!m);
  const artBytes = m ? Number(m[1]) : null;
  check('and it sits between the largest art page and the smallest real one',
    artBytes !== null && artBytes > 14 && artBytes < 744, String(artBytes));

  // The guard has to REFUSE by default. A version that warned and carried on
  // would read the same in a diff and catch nothing. So this reads the guarded
  // block itself, and wants the exit as its LAST statement at the block's own
  // indent: the `if (!pages.length)` exit above it covers only an all-art range.
  const refusal = src.match(/^if \(artPages\.length && !allowShort\) \{\r?\n([\s\S]*?)^\}/m)?.[1] ?? '';
  check('a short page stops the run rather than warning',
    refusal.includes('REFUSING')
      && /^  process\.exit\(1\);\s*$(?![\s\S])/m.test(refusal)
      && !/process\.exit\((?!1\))/.test(refusal));
  // The flag is read, and the page loop obeys it. The messages that name
  // --allow-short are not the hatch.
  check('and there is an explicit escape hatch for the rare real case',
    /^const allowShort = has\('allow-short'\);/m.test(src)
      && /^\s*if \(!allowShort\) continue;/m.test(src));

  // execFileSync with shell:true does not quote the arguments it joins - the
  // SQL loses its spaces and wrangler reports twenty unknown arguments. This
  // script hit that on its first run; d1Query is the one that gets it right.
  // Checked on the IMPORT rather than the word, because the header explains
  // the trap by name and a substring test would match the explanation.
  check('the extractor queries D1 through the repo helper, not its own spawn',
    src.includes('d1Query') && !/from 'node:child_process'/.test(src));

  // A truncated reply that parses is worse than an error, because it gets
  // reviewed as though it were a whole class. `die(` has to be the statement
  // the condition guards, and `die` has to exit.
  check('a max_tokens stop is treated as a failure, not a result',
    /^if \(payload\.stop_reason === 'max_tokens'\) \{\s*die\(`[^`]*only partly read/m.test(src)
      && /^const die = .*process\.exit\(1\);/m.test(src));

  // F7 shipped metering so the cost of a book is a query rather than an
  // estimate. Moving extraction off the metered route would quietly undo it.
  check('the extractor meters its call to claude_usage',
    src.includes('claude_usage') && src.includes('cc-extract-class'));

  // It drafts. It must not be able to publish.
  check('the extractor writes no catalog row and no class row',
    !/INSERT\s+(OR\s+\w+\s+)?INTO\s+(imported_classes|gear|skills|spells|psionic_powers)/i.test(src));

  // The cached-text prompt must not tell the model to un-splice columns that
  // read-columns.py already resolved, and must not claim a PDF is attached.
  // There is ONE prompt now. The PDF one went with the routes that sent PDFs,
  // and the "no export is named nowhere else" check is what noticed.
  const cachePrompt = buildUserPrompt([{ name: 'X', text: 'md' }], null);
  check('the prompt does not claim an attached PDF',
    !cachePrompt.includes('attached PDF'));
  check('the cached-text system prompt says the columns are already resolved',
    SYSTEM_PROMPT_CACHE.includes('already extracted')
    && SYSTEM_PROMPT_CACHE.includes('DO NOT try to re-order'));
  check('and warns that a stat block continues across a page break',
    SYSTEM_PROMPT_CACHE.includes('CONTINUES at the top of the next'));
}
}
