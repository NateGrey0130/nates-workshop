// A stash item is claimed once, and a sheet item given to the stash is neither
// copied nor lost, whatever happened between the read and the write.
//
// regression.mjs cannot show this: its requests are sequential, so the second
// one reads a row the first has already finished with. Here each handler runs in
// process against node:sqlite behind a D1 shim, and the shim runs a competing
// write straight after the handler has read the row it is about to move, which
// is the gap two people at one table fall into.
//
// The tables are cut out of db/schema.sql rather than retyped, so a column a
// route needs and the schema lacks fails here too.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = [
  'A stash item is claimed once, however the claims race',
  'A sheet item given to the stash is neither copied nor lost',
];

const TABLES = ['campaigns', 'characters', 'campaign_items', 'character_items', 'gear', 'play_events'];

function tableSql(schema, name) {
  const m = schema.match(new RegExp(`^CREATE TABLE IF NOT EXISTS ${name} \\([\\s\\S]*?^\\);`, 'm'));
  if (!m) throw new Error(`db/schema.sql has no CREATE TABLE for ${name}`);
  return m[0];
}

// The part of D1 the routes use. `afterRead` runs once, straight after the
// first first() whose SQL matches `reads`.
function shim(db, afterRead, reads) {
  let pending = afterRead;
  const run = (st) => ({ meta: { changes: Number(db.prepare(st.sql).run(...st.binds).changes) } });
  return {
    prepare(sql) {
      const st = {
        sql, binds: [],
        bind(...b) { st.binds = b; return st; },
        first: async () => {
          const row = db.prepare(sql).get(...st.binds) ?? null;
          if (pending && reads.test(sql)) {
            const write = pending;
            pending = null;
            write(db);
          }
          return row;
        },
        run: async () => run(st),
      };
      return st;
    },
    batch: async (sts) => {
      db.exec('BEGIN');
      try {
        const out = sts.map(run);
        db.exec('COMMIT');
        return out;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
}

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

section('A stash item is claimed once, however the claims race');
{
  const { onRequestPost } = await import(
    '../../../../functions/api/character-creator/campaigns/[id]/items/[itemId].js');
  const schema = readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8').replace(/\r\n/g, '\n');
  const ddl = TABLES.map((t) => tableSql(schema, t)).join('\n');

  // Character 1 claims stash row 1 (three of a custom item, so no gear row is
  // needed) while `competing` writes. Foreign keys are off because the tables
  // these four point at are not built.
  const claim = async (competing) => {
    const db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
    db.exec(ddl);
    db.exec(`INSERT INTO campaigns (id, name, system, gm_email) VALUES (1, 'C', 'rifts', 'dev@localhost');
      INSERT INTO characters (id, campaign_id, player_email, name, class_id)
        VALUES (1, 1, 'a@example.com', 'Alda', 'x'), (2, 1, 'b@example.com', 'Brom', 'x');
      INSERT INTO campaign_items (id, campaign_id, custom_name, qty, notes, added_by)
        VALUES (1, 1, 'Silver flask', 3, 'dented', 'b@example.com');`);
    let status, body;
    try {
      const res = await onRequestPost({
        request: new Request('http://localhost/api/character-creator/campaigns/1/items/1', {
          method: 'POST', body: JSON.stringify({ claim_for_character_id: 1 }),
        }),
        env: { DB: shim(db, competing, /FROM campaign_items/) }, params: { id: '1', itemId: '1' },
      });
      status = res.status; body = await res.json();
    } catch (e) { status = 'threw'; body = { error: e.message }; }
    const sheet = db.prepare('SELECT character_id, custom_name, qty, notes FROM character_items ORDER BY id').all();
    const stash = db.prepare('SELECT qty, removed_at, removed_by, claimed_by_character_id FROM campaign_items WHERE id = 1').get();
    db.close();
    return { status, body, sheet, stash, told: JSON.stringify({ status, body, sheet, stash }) };
  };

  const alone = await claim(null);
  check('an undisturbed claim moves the whole row onto the sheet',
    alone.status === 200 && JSON.stringify(alone.body) === '{"ok":true,"claimed_by":"Alda"}'
    && alone.sheet.length === 1 && alone.sheet[0].character_id === 1 && alone.sheet[0].qty === 3
    && alone.sheet[0].custom_name === 'Silver flask' && alone.sheet[0].notes === 'dented', alone.told);
  check('and marks it gone from the stash, by whom and for whom',
    !!alone.stash.removed_at && alone.stash.removed_by === 'dev@localhost'
    && alone.stash.claimed_by_character_id === 1, alone.told);

  const twice = await claim((db) => db.exec(`
    UPDATE campaign_items SET removed_at = datetime('now'), removed_by = 'b@example.com',
      claimed_by_character_id = 2 WHERE id = 1;
    INSERT INTO character_items (character_id, custom_name, qty, notes) VALUES (2, 'Silver flask', 3, 'dented');`));
  check('a claim that loses to another claim is a 409', twice.status === 409, twice.told);
  check('and the item is on one sheet, the winner\'s',
    twice.sheet.length === 1 && twice.sheet[0].character_id === 2, twice.told);
  check('and the stash still names the winner',
    twice.stash.removed_by === 'b@example.com' && twice.stash.claimed_by_character_id === 2, twice.told);

  const removed = await claim((db) => db.exec(
    `UPDATE campaign_items SET removed_at = datetime('now'), removed_by = 'b@example.com' WHERE id = 1`));
  check('a claim that loses to a removal is a 409', removed.status === 409, removed.told);
  check('and puts nothing on a sheet', removed.sheet.length === 0, removed.told);
  check('and the stash still says who removed it, claimed by nobody',
    removed.stash.removed_by === 'b@example.com' && removed.stash.claimed_by_character_id === null, removed.told);

  const edited = await claim((db) => db.exec('UPDATE campaign_items SET qty = 5 WHERE id = 1'));
  check('a quantity edited after the read is the quantity that arrives',
    edited.status === 200 && edited.sheet.length === 1 && edited.sheet[0].qty === 5, edited.told);
}

section('A sheet item given to the stash is neither copied nor lost');
{
  const { onRequestPost } = await import(
    '../../../../functions/api/character-creator/characters/[id]/items/[itemId]/stash.js');
  const schema = readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8').replace(/\r\n/g, '\n');
  const ddl = TABLES.map((t) => tableSql(schema, t)).join('\n');

  // Character 1 holds `held` of sheet row 1 and gives `body.qty` of it to the
  // stash (all of it when absent) while `competing` writes.
  const give = async (held, body, competing) => {
    const db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
    db.exec(ddl);
    db.exec(`INSERT INTO campaigns (id, name, system, gm_email) VALUES (1, 'C', 'rifts', 'gm@example.com');
      INSERT INTO characters (id, campaign_id, player_email, name, class_id)
        VALUES (1, 1, 'dev@localhost', 'Alda', 'x');
      INSERT INTO character_items (id, character_id, custom_name, qty, notes)
        VALUES (1, 1, 'Silver flask', ${held}, 'dented');`);
    let status, answer;
    let raced = false;
    try {
      const res = await onRequestPost({
        request: new Request('http://localhost/api/character-creator/characters/1/items/1/stash', {
          method: 'POST', body: JSON.stringify(body),
        }),
        env: { DB: shim(db, competing && ((d) => { raced = true; competing(d); }), /FROM character_items ci/) },
        params: { id: '1', itemId: '1' },
      });
      status = res.status; answer = await res.json();
    } catch (e) { status = 'threw'; answer = { error: e.message }; }
    const sheet = db.prepare('SELECT qty, removed_at FROM character_items ORDER BY id').all();
    const stash = db.prepare('SELECT campaign_id, custom_name, qty, notes, added_by FROM campaign_items ORDER BY id').all();
    const log = db.prepare('SELECT kind, payload FROM play_events ORDER BY id').all();
    db.close();
    return { status, answer, sheet, stash, log, raced,
      told: JSON.stringify({ status, answer, sheet, stash, log, raced }) };
  };
  const arrived = (r, qty) => JSON.stringify(r.stash) === JSON.stringify(
    [{ campaign_id: 1, custom_name: 'Silver flask', qty, notes: 'dented', added_by: 'dev@localhost' }]);
  const onSheet = (r, qty) => r.sheet.length === 1 && r.sheet[0].qty === qty && r.sheet[0].removed_at === null;

  const split = await give(5, { qty: 3 }, null);
  check('an undisturbed split sends what was asked and keeps the rest',
    split.status === 200 && JSON.stringify(split.answer)
      === '{"ok":true,"moved":3,"left":2,"note":"gave 3 × Silver flask to the party stash"}'
    && arrived(split, 3) && onSheet(split, 2) && split.log.length === 1, split.told);

  const whole = await give(3, {}, null);
  check('an undisturbed whole move sends the row and takes it off the sheet',
    whole.status === 200 && JSON.stringify(whole.answer)
      === '{"ok":true,"moved":3,"left":0,"note":"gave 3 × Silver flask to the party stash"}'
    && arrived(whole, 3) && whole.sheet.length === 1 && !!whole.sheet[0].removed_at
    && whole.log.length === 1, whole.told);

  // Each race: refused, nothing in the stash, the sheet as the other write left
  // it, and no play event saying the item went.
  const refused = (what, r, left) => {
    check(`${what} is a 409`, r.raced && r.status === 409, r.told);
    check(`${what} puts nothing in the stash`, r.stash.length === 0, r.told);
    check(`${what} leaves the sheet at ${left}`, onSheet(r, left), r.told);
    check(`${what} logs no play event`, r.log.length === 0, r.told);
  };
  const setQty = (n) => (db) => db.exec(`UPDATE character_items SET qty = ${n} WHERE id = 1`);
  refused('a split of 3 from a 5 that dropped to 3', await give(5, { qty: 3 }, setQty(3)), 3);
  refused('a whole move of a 3 that rose to 5', await give(3, {}, setQty(5)), 5);
  refused('a whole move of a 3 that dropped to 2', await give(3, {}, setQty(2)), 2);
  // The stash cannot hold a round count, so a shot landing after the read must
  // stop the move as one landing before it does.
  refused('a whole move of a weapon fired after the read',
    await give(1, {}, (db) => db.exec('UPDATE character_items SET ammo_current = 3 WHERE id = 1')), 1);

  // A split needs only that something is left over, so a change that still
  // leaves some is not a reason to refuse it.
  const roomy = await give(5, { qty: 3 }, setQty(4));
  check('a split still goes through when enough is left',
    roomy.raced && roomy.status === 200 && arrived(roomy, 3) && onSheet(roomy, 1), roomy.told);
}
}
