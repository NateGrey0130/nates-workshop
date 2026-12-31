// A power or a spell whose cost is not one number.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CATALOGS } from '../../js/catalog-fields.js';
import { appDir, check, section, appPath, wantSection } from '../harness.mjs';

const SECTIONS = [
  'Variable psionic costs',
  'Variable spell costs',
];

export function run() {
  if (!SECTIONS.some(wantSection)) return;

// ---------- 1c25k. Variable psionic costs (isp_note) ----------
// The isp column is live - the sheet's use button deducts it - so a power
// whose cost is not one number (Mind Bolt costs more for more damage) could
// only be stored wrong: a flat number spends the wrong amount, a zero reads
// as free and matches the stub heuristic. Migration 020's isp_note carries
// the schedule; isp keeps the minimum, which is what the use button deducts.
section('Variable psionic costs');
{
  const psiFields = CATALOGS.psionics.fields.map((f) => f.name);
  check('the catalog editor offers the note field', psiFields.includes('isp_note'));
  check('placed beside the cost it qualifies',
    psiFields.indexOf('isp_note') === psiFields.indexOf('isp') + 1);

  // The import spec that used to be pinned here went with the in-app
  // importer. The FIELD is what matters to the app and it is still pinned
  // above and rendered below; nothing writes a psionic power through an
  // extraction any more.

  // The two render sites: the wizard's picker marks the minimum with a plus
  // and shows the note; the sheet carries it through the character's stored
  // power row (cost_note) beside the use button. Source pins, same idiom as
  // 1c25h.
  const appSrcK = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('the picker shows the note and marks the minimum',
    appSrcK.includes("p.isp_note && p.isp > 0 ? '+' : ''") && appSrcK.includes('esc(p.isp_note)'));
  check('the wizard stores cost_note on the character',
    readFileSync(join(appDir, 'js', 'wizard-payload.js'), 'utf8').includes('cost_note: p.isp_note'));
  const sheetSrcK = readFileSync(appPath('sheet.js'), 'utf8');
  check('the sheet shows the note beside the use button',
    sheetSrcK.includes('escHtml(p.cost_note)') && sheetSrcK.includes("p.cost_note && cost > 0 ? '+' : ''"));
}

// ---------- Variable spell costs (ppe_note) ----------
// Migration 021 mirrors 020 for spells: ppe is live (the use button deducts
// it), so Manipulate Objects - priced by a schedule, imported as 0 - could
// only read as free while matching the stub heuristic. Same convention, same
// surfaces: ppe keeps the minimum, ppe_note says the schedule.
//
// This section was the first of the hand-numbered ones converted to section(),
// and the comment here then claimed it had been the last bare console.log
// left. It was not: the four sections above it - dice-valued quantities, the
// curses key, the save list and the psionic costs - stayed bare until
// 2026-09-17, printing into every --section run regardless of the filter,
// with their checks counted against whichever section had announced itself
// last. Measured before the conversion: a run filtered to "Natural abilities
// rendering" reported 26 checks in 1 section, and 21 of those were the three
// bare sections' after it (7, 9 and 5); its own are 5. A bare log sits at
// column 0 where every check() is indented, so `grep -n '^console.log'` on
// this file is how to know whether any remain, and as of that date it finds
// none.
section('Variable spell costs');
{
  const spFields = CATALOGS.spells.fields.map((f) => f.name);
  check('the catalog editor offers the note field', spFields.includes('ppe_note'));
  check('placed beside the cost it qualifies',
    spFields.indexOf('ppe_note') === spFields.indexOf('ppe') + 1);

  // Same as the psionic section above: the import spec pinned here left with
  // the importer, and the field it qualified did not.

  // The spell picker and payload, pinned like the psionic ones above. The
  // sheet needs no pin of its own: powerRows reads cost_note for spells and
  // psionics through the same path.
  const appSrcL = readFileSync(join(appDir, 'app.js'), 'utf8');
  check('the picker shows the note and marks the minimum',
    appSrcL.includes("sp.ppe_note && sp.ppe > 0 ? '+' : ''") && appSrcL.includes('esc(sp.ppe_note)'));
  check('the wizard stores cost_note on the character',
    readFileSync(join(appDir, 'js', 'wizard-payload.js'), 'utf8').includes('cost_note: sp.ppe_note'));
}
}
