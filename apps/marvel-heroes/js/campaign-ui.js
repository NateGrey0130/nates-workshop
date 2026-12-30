// The ui adapter the shared campaign views take (shared/js/campaign/core.js,
// mcCampaign.init's `ui`), for the Campaigns and GM pages. One copy, so the
// two pages cannot escape differently.
//
//   esc(v)     for element content and attributes (js/sheet.js's)
//   escJs(v)   for a JS string inside an inline handler: HTML-escaped WITHOUT
//              the apostrophe, then backslash-escaped, so a dossier called
//              O'Brien survives the attribute decode and still parses. It is
//              shared/js/ui.js's escJs, with a missing value printing nothing;
//              esc alone would leave the ' to end the string literal.
//   modal      a yes/no question, as a promise
//   toast      where a failure is said: the page's own status line
//   undoable   js/undo.js

import { esc } from './sheet.js';
import { undoable } from './undo.js';

// By globalThis, because this export shadows the global of the same name.
export function escJs(v) {
  return globalThis.escJs(v ?? '');
}

export function campaignUi(say) {
  return { esc, escJs, undoable, modal: (text) => Promise.resolve(confirm(text)), toast: say };
}
