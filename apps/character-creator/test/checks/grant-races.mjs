// A skill grant and its removal write the sheet only if its skills are still
// what the handler read, so two requests at once cannot lose one. A P.P.E. burn
// and a change of stage hold to the same rule for the columns they compute from.
//
// regression.mjs cannot show this, for the reason stash-races.mjs gives: its
// requests are sequential. Here the handlers run in process against node:sqlite
// behind a D1 shim that can answer loadCharacter's SELECT from a copy of the
// database taken earlier, which is the stale read the loser of a race acts on.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['A skill grant racing another write is refused whole',
  'A P.P.E. burn racing another write is refused',
  'A change of stage racing another write is refused whole'];

const TABLES = ['campaigns', 'characters', 'character_grants', 'play_events', 'skills', 'skill_system_bases',
  'spells', 'imported_classes', 'level_history'];

// One class with two stages, of which the second rolls its own M.D.C.
const STAGED = `---
id: x
name: Dragon
system: rifts
source_book: test-book
category: rcc
mdc_base: "1d4x100"
variants:
  - id: hatchling
    name: "Hatchling"
  - id: adult
    name: "Adult"
    mdc_base: "1d6x1000"
---

## Lore

Two stages.
`;

const LOADS_CHARACTER = /FROM characters WHERE id = \? AND deleted_at IS NULL$/;

function tableSql(schema, name) {
  const m = schema.match(new RegExp(`^CREATE TABLE IF NOT EXISTS ${name} \\([\\s\\S]*?^\\);`, 'm'));
  if (!m) throw new Error(`db/schema.sql has no CREATE TABLE for ${name}`);
  return m[0];
}

// The part of D1 the two routes use. `stale.db`, when set, answers
// loadCharacter; `stale.reads` counts how often it did.
function shim(db, stale) {
  const run = (st) => {
    const r = db.prepare(st.sql).run(...st.binds);
    return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
  };
  return {
    prepare(sql) {
      const st = {
        sql, binds: [],
        bind(...b) { st.binds = b; return st; },
        first: async () => {
          const old = stale.db && LOADS_CHARACTER.test(sql);
          if (old) stale.reads++;
          return (old ? stale.db : db).prepare(sql).get(...st.binds) ?? null;
        },
        all: async () => ({ results: db.prepare(sql).all(...st.binds) }),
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

// A caster at the first of two stages, and one handler that acts on the sheet.
// `columns` is what state() reads back.
function caster(ddl, handler, columns) {
  const db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
  db.exec(ddl);
  db.exec(`INSERT INTO campaigns (id, name, system, gm_email) VALUES (1, 'C', 'rifts', 'gm@example.com');
    INSERT INTO spells (name, ppe_permanent) VALUES ('Close Rift', '2');
    INSERT INTO characters (id, campaign_id, player_email, name, class_id, class_variant, attributes, powers,
        ppe_max, ppe_current, mdc_max, mdc_current)
      VALUES (1, 1, 'dev@localhost', 'Alda', 'x', 'hatchling', '{"IQ":12}',
        '[{"type":"spell","name":"Close Rift"}]', 20, 20, 300, 250);`);
  db.prepare("INSERT INTO imported_classes (class_id, markdown, status, created_by) VALUES ('x', ?, 'published', 'gm@example.com')")
    .run(STAGED);
  const stale = { db: null, reads: 0 };
  const DB = shim(db, stale);
  return {
    // From here on, loadCharacter sees the whole row as it is now.
    freeze() {
      const row = db.prepare('SELECT * FROM characters WHERE id = 1').get();
      const cols = Object.keys(row);
      stale.db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
      stale.db.exec(ddl);
      stale.db.prepare(`INSERT INTO characters (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`)
        .run(...Object.values(row));
    },
    sql: (text) => db.exec(text),
    async send(body) {
      try {
        const res = await handler({
          request: new Request('http://localhost/api/character-creator/characters/1', {
            method: 'POST', body: JSON.stringify(body),
          }),
          env: { DB }, params: { id: '1' },
        });
        return { status: res.status, body: await res.json() };
      } catch (e) { return { status: 'threw', body: { error: e.message } }; }
    },
    reads: () => stale.reads,
    state: () => JSON.stringify([
      ...Object.values(db.prepare(`SELECT ${columns} FROM characters WHERE id = 1`).get()),
      db.prepare('SELECT COUNT(*) AS n FROM level_history').get().n,
    ]),
  };
}

export async function run() {
  if (!SECTIONS.some(wantSection)) return;

  const schema = readFileSync(join(repoRoot, 'db', 'schema.sql'), 'utf8').replace(/\r\n/g, '\n');
  const ddl = TABLES.map((t) => tableSql(schema, t)).join('\n');

section('A skill grant racing another write is refused whole');
{
  const { onRequestPost } = await import(
    '../../../../functions/api/character-creator/characters/[id]/grants.js');
  const { onRequestDelete } = await import(
    '../../../../functions/api/character-creator/characters/[id]/grants/[grantId].js');

  // One sheet with no skills, and the two requests that can reach it.
  const table = () => {
    const db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
    db.exec(ddl);
    db.exec(`INSERT INTO campaigns (id, name, system, gm_email) VALUES (1, 'C', 'rifts', 'gm@example.com');
      INSERT INTO characters (id, campaign_id, player_email, name, class_id)
        VALUES (1, 1, 'dev@localhost', 'Alda', 'x');
      INSERT INTO skills (name, category, base, per_level)
        VALUES ('Swimming', 'Physical', 50, 5), ('Climbing', 'Physical', 40, 5);`);
    const stale = { db: null, reads: 0 };
    const DB = shim(db, stale);
    const call = async (handler, method, body, params) => {
      try {
        const res = await handler({
          request: new Request('http://localhost/api/character-creator/characters/1/grants', {
            method, body: body && JSON.stringify(body),
          }),
          env: { DB }, params: { id: '1', ...params },
        });
        return { status: res.status, body: await res.json() };
      } catch (e) { return { status: 'threw', body: { error: e.message } }; }
    };
    return {
      // From here on, loadCharacter sees the sheet as it is now.
      freeze() {
        const row = db.prepare('SELECT skills, level, attributes FROM characters WHERE id = 1').get();
        stale.db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });
        stale.db.exec(ddl);
        stale.db.prepare(`INSERT INTO characters (id, campaign_id, player_email, name, class_id, skills, level, attributes)
          VALUES (1, 1, 'dev@localhost', 'Alda', 'x', ?, ?, ?)`).run(row.skills, row.level, row.attributes);
      },
      forget: () => db.exec("UPDATE characters SET skills = '[]' WHERE id = 1"),
      give: (name) => call(onRequestPost, 'POST', { kind: 'skill', name, reason: 'a patron' }),
      take: (grantId) => call(onRequestDelete, 'DELETE', null, { grantId: String(grantId) }),
      // What is on the sheet, what explains it, and what the log says.
      state() {
        const names = (rows, key) => rows.map((r) => r[key]).join(',');
        return {
          sheet: names(JSON.parse(db.prepare('SELECT skills FROM characters WHERE id = 1').get().skills), 'name'),
          grants: names(db.prepare('SELECT name FROM character_grants ORDER BY id').all(), 'name'),
          events: db.prepare('SELECT COUNT(*) AS n FROM play_events').get().n,
          staleReads: stale.reads,
        };
      },
    };
  };
  const is = (s, sheet, grants, events) => s.sheet === sheet && s.grants === grants && s.events === events;

  {
    const t = table();
    const given = await t.give('Swimming');
    const on = t.state();
    check('an undisturbed grant puts the skill, its row and one event down together',
      given.status === 200 && given.body.grant?.id === 1 && is(on, 'Swimming', 'Swimming', 1), JSON.stringify({ given, on }));
    const taken = await t.take(1);
    const off = t.state();
    check('and an undisturbed removal takes the skill and the row, and logs it',
      taken.status === 200 && taken.body.removed_from_sheet === true && is(off, '', '', 2), JSON.stringify({ taken, off }));
  }

  // Each race: the loser is told, and the table is as the winner left it.
  const refused = (what, r, before, after) => {
    const told = JSON.stringify({ r, before, after });
    check(`${what} acted on the stale sheet`, after.staleReads > before.staleReads, told);
    check(`${what} is a 409`, r.status === 409, told);
    check(`${what} leaves the winner's skills on the sheet`, after.sheet === before.sheet, told);
    check(`${what} writes no grant change and no event`,
      after.grants === before.grants && after.events === before.events, told);
  };

  {
    const t = table();
    t.freeze();
    await t.give('Swimming');
    const before = t.state();
    refused('a grant that loses to another grant', await t.give('Climbing'), before, t.state());
  }
  {
    const t = table();
    await t.give('Swimming');
    t.freeze();
    await t.give('Climbing');
    const before = t.state();
    refused('a removal that loses to a grant', await t.take(1), before, t.state());
  }
  {
    const t = table();
    await t.give('Swimming');
    t.freeze();
    await t.take(1);
    const before = t.state();
    refused('a grant that loses to a removal', await t.give('Climbing'), before, t.state());
  }
  // The skill had already left the sheet, so neither removal changes the text
  // and only the grant row says which came second. Started together, both read
  // before either writes.
  {
    const t = table();
    await t.give('Swimming');
    t.forget();
    const both = await Promise.all([t.take(1), t.take(1)]);
    const after = t.state();
    check('two removals at once of a grant whose skill was already gone log one, and the other is a 409',
      both.map((r) => r.status).sort().join() === '200,409' && is(after, '', '', 2), JSON.stringify({ both, after }));
  }
}

// The winner moves the sheet after the loser read it: the loser is a 409, and
// the row and level_history are as the winner left them.
const lost = async (what, t, winner, body) => {
  t.freeze();
  const won = await winner();
  const before = t.state();
  const r = await t.send(body);
  const after = t.state();
  const told = JSON.stringify({ won, r, before, after });
  check(`${what} acted on the stale sheet`, t.reads() > 0, told);
  check(`${what} is a 409`, r.status === 409, told);
  check(`${what} writes nothing`, after === before, told);
};

section('A P.P.E. burn racing another write is refused');
{
  const { onRequestPost } = await import(
    '../../../../functions/api/character-creator/characters/[id]/ppe-burn.js');
  const table = () => caster(ddl, onRequestPost, 'ppe_base_spent, ppe_current');
  const burn = { name: 'Close Rift' };
  {
    const t = table();
    const first = await t.send(burn);
    const second = await t.send(burn);
    check('two burns one after the other both land',
      first.status === 200 && second.status === 200 && t.state() === '[4,16,0]', JSON.stringify({ first, second, now: t.state() }));
  }
  {
    // Both requests read before either writes.
    const t = table();
    const both = await Promise.all([t.send(burn), t.send(burn)]);
    check('two burns at once leave exactly the burn that was answered 200',
      both.map((r) => r.status).sort().join() === '200,409' && t.state() === '[2,18,0]', JSON.stringify({ both, now: t.state() }));
  }
  {
    // The loser's own burn would leave the total the winner did, so the
    // winner's here is written by hand at another number.
    const t = table();
    await lost('a burn that loses to a larger burn', t,
      () => t.sql('UPDATE characters SET ppe_base_spent = 10, ppe_current = 10 WHERE id = 1'), burn);
  }
  {
    const t = table();
    await lost('a burn that loses to P.P.E. being spent', t,
      () => t.sql('UPDATE characters SET ppe_current = 5 WHERE id = 1'), burn);
  }
}

section('A change of stage racing another write is refused whole');
{
  const { onRequestPost } = await import(
    '../../../../functions/api/character-creator/characters/[id]/variant.js');
  const table = () => caster(ddl, onRequestPost, 'class_variant, attributes, mdc_max, mdc_current');
  const grow = (mdc, IQ) => ({ to_variant: 'adult', confirm: true, attributes: { IQ }, pools: { mdc } });
  {
    const t = table();
    const r = await t.send(grow(4000, 15));
    check('an undisturbed change of stage lands, with one history row',
      r.status === 200 && t.state() === '["adult","{\\"IQ\\":15}",4000,3950,1]', JSON.stringify({ r, now: t.state() }));
  }
  {
    const t = table();
    await lost('a change of stage that loses to another', t, () => t.send(grow(4000, 15)), grow(2000, 18));
  }
  {
    const t = table();
    await lost('a change of stage that loses to damage', t,
      () => t.sql('UPDATE characters SET mdc_current = 100 WHERE id = 1'), grow(2000, 18));
  }
  {
    const t = table();
    await lost('a change of stage that loses to an attribute edit', t,
      () => t.sql(`UPDATE characters SET attributes = '{"IQ":12,"PS":20}' WHERE id = 1`), grow(2000, 18));
  }
  {
    // A pool the request leaves alone is not part of the condition.
    const t = table();
    t.freeze();
    t.sql('UPDATE characters SET ppe_current = 5 WHERE id = 1');
    const r = await t.send(grow(4000, 15));
    check('a change of stage is not refused for a pool it does not write', r.status === 200, JSON.stringify(r));
  }
}
}
