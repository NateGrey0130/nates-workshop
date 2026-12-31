// The warning that a race will discard part of an O.C.C.
//
// Lifted out of smoke.mjs whole on 2026-12-30.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { appDir, repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['An O.C.C. is warned about what a race will discard (BOOK-INGEST-AUDIT F11)'];

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

section('An O.C.C. is warned about what a race will discard (BOOK-INGEST-AUDIT F11)');
{
  // F11 shipped supersedes_race and left its cheaper alternative unbuilt for
  // twelve days. The warning is what would have caught the Kreeghor
  // Cosmo-Knight on the day it was imported.
  const cc = readFileSync(join(repoRoot, 'scripts', 'class-check.mjs'), 'utf8');
  check('class-check knows the keys combineClasses hands to the race',
    // Not a copy of them any more: it asks the registry the merge loops over.
    /const LOST_TO_RACE = keysMergedBy\('race-first'\);/.test(cc));
  check('and warns only for an O.C.C. that has not claimed supersedes_race',
    /data\?\.category === 'occ' && data\?\.supersedes_race !== true/.test(cc));
  check('it is a WARNING, so it cannot fire the exit code on the common case',
    /warnings\.push\(stated\.length/.test(cc));
  // The list is the one the parser actually branches on. If someone adds an
  // ninth key there, this fails rather than the warning going quietly stale.
  // combineClasses lives in js/combine.js (re-exported by the parser).
  const parser = readFileSync(join(appDir, 'js', 'combine.js'), 'utf8');
  // The loop reads CLASS_MERGE's `race-first` keys since 2026-10-10, so the
  // eight are held where they are stated and the loop is held to reading them.
  const { keysMergedBy: mergedBy } = await import('../../js/class-keys.js');
  // `strength` joined them on 2026-12-21 (Splicers' Robot / Supernatural P.S.):
  // a P.S. category is the body's, so an O.C.C. stating one beside a race that
  // states another is warned, as for the Horror Factor.
  // `chi_base` joined them the same day (N&S p16): the race's where it states one.
  // `ppe_purchases` on 2026-12-24 (BTS pp.50-74): the price list goes with the
  // `ppe_base` it is paid from.
  check('and the parser still hands exactly those eleven to the race',
    /for \(const key of keysMergedBy\('race-first'\)\) \{/.test(parser)
    && mergedBy('race-first').join() === 'attribute_dice,hit_points_base,sdc_base,mdc_base,ppe_base,chi_base,starting_money,horror_factor,second_form,strength,ppe_purchases',
    mergedBy('race-first').join());
  // `xp_table` rode that loop - and this list - until 2026-09-17, when an
  // occupation's ladder started winning a pairing (Nate's decision in
  // docs/surveys/nightbane-core.md). A race discards nothing of it now, so an
  // O.C.C. stating one must not be warned that it will be lost.
  check('xp_table is NOT among them: the occupation’s ladder wins a pairing',
    !/LOST_TO_RACE[\s\S]{0,200}xp_table/.test(cc)
    // "Bar a race that keeps its own": BOOK-INGEST-AUDIT F122's one opt-out.
    && /if \(occ\.xp_table != null && !keepsLadder\) out\.xp_table = occ\.xp_table;/.test(parser));
  // A race's `pairing_skills` (F114) narrows its own list in a pairing; with
  // no key the helper hands back the whole list, so the union is still the
  // default and still nothing an occupation is warned about.
  check('occ_skills is deliberately NOT among them, because the lists union',
    !/LOST_TO_RACE[\s\S]{0,200}occ_skills/.test(cc)
    && /const pastLife = superseded \? \[\] : racePairingSkills\(rcc\);/.test(parser)
    && /const own = rcc\.skills\?\.occ_skills \|\| \[\];\s*\n\s*if \(!Array\.isArray\(rcc\.pairing_skills\)\) return own;/.test(parser));
}
}
