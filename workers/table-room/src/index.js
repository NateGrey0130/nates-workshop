// The Table — the room Worker.
//
// It exists only to export the TableRoom Durable Object: a Pages project can
// bind to a Durable Object but cannot define one (the root wrangler.jsonc says
// so at length).
//
// NOTHING REACHES IT BUT THE PAGES BINDING. `workers_dev` is off and there is
// no route, so the only way to a room is `env.TABLE_ROOM` in a Pages Function,
// and every one of those sits behind Cloudflare Access. Each game's own routes
// check the caller against that game's D1 before they ask a room for anything
// but /info, and the join route is one of them. That is what lets the room
// trust the identity headers join puts on a socket. This handler answers
// anything that arrives some other way with a 404.
//
// ONE ROUTE CHECKS NO CAMPAIGN: functions/api/table/lookup.js, which calls
// /info on a well-formed code alone. Through it a signed-in friend who is not
// in the campaign can learn that a code exists, whether that table is open or
// closed, and which game an open one belongs to; it returns nothing else.
// Nate ruled that acceptable on 2026-12-28; the option not taken was a
// campaign check in D1 before the lookup answers.
//
// A MERGE DOES NOT DEPLOY IT. Deploy with `node scripts/deploy-table-room.mjs`,
// which records the commit it was built from, and BEFORE the Pages deploy that
// first binds it.

import { TableRoom } from './room.js';

export { TableRoom };

export default {
  async fetch() {
    return new Response('Not found', { status: 404 });
  },
};
