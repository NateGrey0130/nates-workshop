// A stash item is claimed once, whatever happened between the read and the
// write.
//
// regression.mjs cannot show this: its requests are sequential, so the second
// one reads a row the first has already finished with. Here the handler runs in
// process against node:sqlite behind a D1 shim, and the shim runs a competing
// write straight after the handler has read the stash row, which is the gap two
// people at one table fall into.
//
// The tables are cut out of db/schema.sql rather than retyped, so a column this
// route needs and the schema lacks fails here too.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['A stash item is claimed once, however the claims race'];

const TABLES = ['campaigns', 'characters', 'campaign_items', 'character_items'];

function tableSql(schema, name) {
  const m = schema.match(new RegExp(`^CREATE TABLE IF NOT EXISTS ${name} \\([\\s\\S]*?^\\);`, 'm'));
  if (!m) throw new Error(`db/schema.sql has no CREATE TABLE for ${name}`);
  return m[0];
}

// The part of D1 the route uses. `afterRead` runs once, straight after the
// first first() that reads campaign_items.
function shim(db, afterRead) {
  let pending = afterRead;
  const run = (st) => ({ meta: { changes: Number(db.prepare(st.sql).run(...st.binds).changes) } });
  return {
    prepare(sql) {
      const st = {
        sql, binds: [],
        bind(...b) { st.binds = b; return st; },
        first: async () => {
          const row = db.prepare(sql).get(...st.binds) ?? null;
          if (pending && /FROM campaign_items/.test(sql)) {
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
        env: { DB: shim(db, competing) }, params: { id: '1', itemId: '1' },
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
}
