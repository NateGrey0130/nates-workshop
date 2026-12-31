// Creatures rolled from the books (migration 074).
//
// Part of regression.mjs step [6/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { creatureFormulaGaps } from '../../js/creature-roll.js';

export async function creatureChecks({ check, api, apiAs, wrangler, cleanErr, state, campaignId }) {
// ── Creatures from the books (migration 074, from-creature) ─────────────────
//
// A species prints DICE, and a G.M. rolls individuals from them. Two fixtures:
// one the grammar can roll, and one it cannot - which must be refused by name
// with nothing written, never rolled as a number the book did not print
// (decided 2026-09-17). Each individual's pools are checked against its OWN
// rolled attributes, which is the point of rolling attributes first.
{
  const exec = (name, sql) => {
    const file = join(state, name);
    writeFileSync(file, sql);
    return wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', file]);
  };
  const seeded = exec('creature-fixture.sql', [
    "INSERT INTO creatures (slug, name, category, system, playable, alignment, attributes,",
    "  hp, sdc, ppe, ar, horror_factor, combat, natural_abilities, source_book) VALUES",
    "  ('fixture-beast', 'Fixture Beast', 'monster', 'rifts', 1, 'Any',",
    '   \'{"IQ":"2D6","ME":"2D6 min 11","MA":"1D6","PS":"4D6","PP":"3D6","PE":"2D6","PB":"N/A","Spd":"2D6x10"}\',',
    "   'PE+20', 'P.E. x 10', '3D6', 5, 10, '{\"attacks\":3,\"dodge\":4}', 'Flies; sees in the dark.', 'fixture p.2'),",
    "  ('fixture-broken', 'Fixture Broken', 'monster', 'rifts', 0, 'Any',",
    '   \'{"IQ":"2D6"}\', \'2D6 on foot\', NULL, NULL, NULL, NULL, NULL, NULL, \'fixture p.3\');',
    "INSERT INTO stat_attacks (owner_kind, owner_slug, name, damage, is_mega_damage, sort) VALUES",
    "  ('creature', 'fixture-beast', 'Fixture Claws', '1D6 S.D.C.', 0, 0);",
    // S.D.C. by location (migration 095), written out of printed order so the
    // codex's ordering is what the check sees: the Head is printed second.
    "INSERT INTO creature_locations (creature_slug, location, sdc, mdc, note, ordinal) VALUES",
    "  ('fixture-beast', 'Fixture Head', 'PE+5', NULL, 'destroying it kills the beast', 2),",
    "  ('fixture-beast', 'Fixture Body', '2D6x10', '1D6', NULL, 1);",
  ].join('\n'));
  check('a creature and its attack can be written to a database built from nothing',
    seeded.status === 0, cleanErr(seeded.stderr || ''));

  const index = await api('GET', '/codex?section=index');
  check('the codex counts the creatures', index.body.counts?.creatures >= 2, JSON.stringify(index.body.counts));
  const codex = await api('GET', '/codex?section=creatures');
  const row = (codex.body.creatures || []).find((r) => r.slug === 'fixture-beast');
  check('and serves one with its formulas decoded and its attacks folded in',
    row?.attributes?.PS === '4D6' && row?.attributes?.PB === 'N/A' && row?.hp === 'PE+20'
      && row?.combat?.attacks === 3 && row?.attacks?.[0]?.name === 'Fixture Claws', JSON.stringify(row).slice(0, 300));
  check('with its S.D.C. and M.D.C. by location folded in, in printed (ordinal) order',
    JSON.stringify(row?.locations) === JSON.stringify([
      { location: 'Fixture Body', sdc: '2D6x10', mdc: '1D6', note: null },
      { location: 'Fixture Head', sdc: 'PE+5', mdc: null, note: 'destroying it kills the beast' },
    ]), JSON.stringify(row?.locations));
  const unrollable = (codex.body.creatures || []).filter((r) => !r.slug.startsWith('fixture-'))
    .flatMap((r) => creatureFormulaGaps(r).map((g) => `${r.slug} ${g.field}: ${g.formula}`));
  check('every creature in the catalog has only formulas the grammar can roll',
    unrollable.length === 0, unrollable.slice(0, 6).join('; '));
  const locGap = creatureFormulaGaps({ attributes: {}, locations: [{ location: 'Tail', sdc: 'a lot' }] });
  check('and a location formula outside the grammar is a gap like any other',
    locGap.length === 1 && locGap[0].field === 'locations.Tail.sdc', JSON.stringify(locGap));

  const roll = (body, who = null) => (who
    ? apiAs(who, 'POST', `/campaigns/${campaignId}/npcs/from-creature`, body)
    : api('POST', `/campaigns/${campaignId}/npcs/from-creature`, body));
  const barred = await roll({ slug: 'fixture-beast' }, 'stranger@example.com');
  check('only the campaign\'s G.M. can roll creatures', barred.status === 403, barred.status);
  const unknown = await roll({ slug: 'nothing-like-it' });
  check('an unknown species is a 404', unknown.status === 404, unknown.status);
  const tooMany = await roll({ slug: 'fixture-beast', count: 13 });
  check('and more than twelve at once is a 400', tooMany.status === 400, tooMany.status);

  const before = (await api('GET', `/characters?campaign_id=${campaignId}`)).body.characters?.length;
  const broken = await roll({ slug: 'fixture-broken', count: 2 });
  const after = (await api('GET', `/characters?campaign_id=${campaignId}`)).body.characters?.length;
  check('a formula outside the grammar is refused by name, not rolled as something else',
    broken.status === 422 && broken.body.field === 'hp' && /2D6 on foot/.test(broken.body.error || ''),
    JSON.stringify(broken.body));
  check('and nothing is placed when it is', before === after, `${before} -> ${after}`);

  const placed = await roll({ slug: 'fixture-beast', count: 3 });
  const made = placed.body.characters || [];
  check('the G.M. rolls three at once, numbered',
    placed.status === 201 && made.map((c) => c.name).join('|') === 'Fixture Beast 1|Fixture Beast 2|Fixture Beast 3',
    JSON.stringify(placed.body));
  const sheets = [];
  for (const m of made) sheets.push((await api('GET', `/characters/${m.id}`)).body.character || {});
  const inRange = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  check('each sheet loads as a G.M.-only NPC of the species',
    sheets.length === 3 && sheets.every((c) => c.kind === 'npc' && c.class_id === 'creature:fixture-beast'
      && c.bio?.race === 'Fixture Beast'), JSON.stringify(sheets.map((c) => [c.kind, c.class_id, c.bio])));
  check('with every attribute inside its dice, a floored one never under its floor, and the one it lacks as null',
    sheets.every((c) => inRange(c.attributes?.PS, 4, 24) && inRange(c.attributes?.MA, 1, 6)
      && inRange(c.attributes?.ME, 11, 12)
      && inRange(c.attributes?.Spd, 20, 120) && c.attributes?.Spd % 10 === 0 && c.attributes?.PB === null),
    JSON.stringify(sheets.map((c) => c.attributes)));
  check('and each pool rolled from its OWN attributes',
    sheets.every((c) => c.hp_max === c.attributes.PE + 20 && c.sdc_max === c.attributes.PE * 10
      && inRange(c.ppe_max, 3, 18) && c.mdc_max == null),
    JSON.stringify(sheets.map((c) => ({ PE: c.attributes?.PE, hp: c.hp_max, sdc: c.sdc_max, ppe: c.ppe_max }))));
  check('its attacks and abilities in the notes',
    sheets.every((c) => /Fixture Claws: 1D6 S\.D\.C\./.test(c.notes || '') && /Natural abilities: Flies/.test(c.notes || '')
      && /Horror Factor: 10/.test(c.notes || '')), String(sheets[0]?.notes).slice(0, 300));
  // Each location's formula rolled for THIS individual (the Head's names P.E.),
  // written into the notes as "Location: value", in printed order. Not live
  // pools: per-location damage tracking was not taken (ruling 2026-12-20).
  const locs = (c) => {
    const m = /By location:\n((?:.+\n?)+)/.exec(c.notes || '');
    return m ? m[1].trim().split('\n') : [];
  };
  check('and each location rolled for that individual, into the notes as "Location: value" in printed order',
    sheets.length === 3 && sheets.every((c) => {
      const lines = locs(c);
      const body = /^- Fixture Body: (\d+) S\.D\.C\., (\d+) M\.D\.C\.$/.exec(lines[0] || '');
      return lines.length === 2 && body && inRange(+body[1], 20, 120) && +body[1] % 10 === 0
        && inRange(+body[2], 1, 6)
        && lines[1] === `- Fixture Head: ${c.attributes.PE + 5} S.D.C. (destroying it kills the beast)`;
    }), JSON.stringify(sheets.map((c) => ({ PE: c.attributes?.PE, locations: locs(c) }))));
  if (made[0]) {
    const hidden = await apiAs('stranger@example.com', 'GET', `/characters/${made[0].id}`);
    check('and to anyone else a creature does not exist', hidden.status === 404, hidden.status);
  }
  for (const m of made) await api('DELETE', `/characters/${m.id}`);

  const cleaned = exec('creature-cleanup.sql', "DELETE FROM creature_locations WHERE creature_slug IN ('fixture-beast', 'fixture-broken');\n"
    + "DELETE FROM stat_attacks WHERE owner_kind = 'creature' AND owner_slug IN ('fixture-beast', 'fixture-broken');\n"
    + "DELETE FROM creatures WHERE slug IN ('fixture-beast', 'fixture-broken');\n");
  check('the creature fixtures are removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}
}
