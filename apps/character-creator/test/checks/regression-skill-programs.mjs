// Named skill programs picked by kind.
//
// Part of regression.mjs step [5/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { heldPrograms, programGrants } from '../../js/named-programs.js';
import { skillsAtLevelOne } from '../../js/wizard-rules.js';

export async function skillProgramChecks({ check, api, wrangler, cleanErr, state, attrs }) {
// ── Named skill programs picked by kind (migration 103; plan sys-04 row 16) ──
//
// A Ninjas & Superspies O.C.C. states its program slots under
// `skills.program_picks`, and the picks travel in the create request as
// `program_picks` / `program_parts`: not stored, judged by the create endpoint
// against the game's `named_skill_programs` rows (js/named-programs.js). The
// skills they grant are in `skills`, built here by the wizard's own
// skillsAtLevelOne from the module's grants, so the rows stored are the rows
// the wizard would send. A fixture class and four fixture programs, removed
// again below: the catalog had no N&S rows when this was written (2026-12-22),
// and the fixtures keep the check independent of the rows it has since gained.
{
  const NS = 'ninjas-and-superspies';
  const slots = '[{ kinds: [espionage], count: 2 }, { kinds: any, count: 1, named: [NP Basic Military, NP Linguist] }]';
  const npMd = ['---', 'id: np-probe', 'name: NP Probe', `system: ${NS}`, 'source_book: fixture',
    'category: occ', 'tags: []', 'skills:', '  occ_skills: [{ name: NP Computer }]', `  program_picks: ${slots}`,
    '---', '', '## Lore', '', 'A regression fixture.', ''].join('\n');
  const prog = (name, kind, skills, choose = null) => `('${name}', '${NS}', '${kind}', '${JSON.stringify(skills)}', `
    + `${choose ? `'${JSON.stringify(choose)}'` : 'NULL'}, 'regression', 'fixture')`;
  const npFixture = join(state, 'named-programs-fixture.sql');
  writeFileSync(npFixture, "INSERT INTO imported_classes (class_id, name, system, status, markdown, created_by, created_at) "
    + `VALUES ('np-probe', 'NP Probe', '${NS}', 'published', '` + npMd.replace(/'/g, "''")
    + "', 'regression', datetime('now'));\n"
    + 'INSERT INTO named_skill_programs (name, system, kind, skills, choose, source, source_book) VALUES '
    + [prog('NP Spy', 'espionage', [{ name: 'NP Computer', bonus: 10, choose_group: null },
                                     { name: 'NP Disguise', bonus: 10, choose_group: null },
                                     { name: 'NP Surveillance', bonus: 5, choose_group: null }]),
       prog('NP Thief', 'espionage', [{ name: 'NP Computer', bonus: 15, choose_group: null },
                                      { name: 'NP Surveillance', bonus: 20, choose_group: null }]),
       prog('NP Basic Military', 'military', [{ name: 'NP Rifle', bonus: null, choose_group: null }]),
       prog('NP Linguist', 'basic', [{ name: 'NP Lang A', bonus: 5, choose_group: 1 },
                                     { name: 'NP Lang B', bonus: 5, choose_group: 1 },
                                     { name: 'NP Lang C', bonus: 5, choose_group: 1 }], [{ group: 1, count: 2 }]),
    ].join(', ') + ';\n', 'utf8');
  const npSeeded = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', npFixture]);
  check('the named-program fixture class and four programs are seeded', npSeeded.status === 0,
    cleanErr(npSeeded.stderr || npSeeded.stdout || ''));
  const npCamp = await api('POST', '/campaigns', { name: 'Regression Named Programs', system: NS });
  const npCampId = npCamp.body?.id ?? npCamp.body?.campaign?.id;
  check('a Ninjas & Superspies campaign is created for the named-program probes', !!npCampId,
    JSON.stringify(npCamp.body).slice(0, 200));

  // The rows the wizard would send for these picks: the module's grants
  // through skillsAtLevelOne, the O.C.C. skill at a class base of 30.
  const catalog = (await api('GET', '/catalogs')).body?.namedSkillPrograms || [];
  check('/catalogs sends the four fixture programs the wizard offers from',
    ['NP Spy', 'NP Thief', 'NP Basic Military', 'NP Linguist'].every((n) =>
      catalog.some((r) => r.name === n && r.system === NS)), JSON.stringify(catalog.map((r) => r.name)));
  const npCls = { id: 'np-probe', name: 'NP Probe', system: NS, skills: { occ_skills: [{ name: 'NP Computer' }],
    program_picks: [{ kinds: ['espionage'], count: 2 }, { kinds: 'any', count: 1, named: ['NP Basic Military', 'NP Linguist'] }] } };
  const base = new Map(['NP Computer', 'NP Disguise', 'NP Surveillance', 'NP Lang A', 'NP Lang B', 'NP Lang C']
    .map((n) => [n, { name: n, category: 'Fixture', base: 40, per_level: 5 }]).concat([['NP Rifle', { name: 'NP Rifle', category: 'Fixture', base: 0, per_level: 0 }]]));
  const rowsFor = (picks, parts) => skillsAtLevelOne({ cls: npCls, groupPicks: {}, related: [], secondary: [], attrs: {} }, {
    skillByName: () => base, replaced: new Map(), iq: 0, psiClass: () => npCls, programSkills: () => [],
    pairedWith: () => '', resolveSkill: () => ({ base: 30, per_level: 5 }),
    namedProgramSkills: () => programGrants(heldPrograms(npCls, picks, catalog, NS), parts) });
  const legalPicks = [{ slot: 0, name: 'NP Spy' }, { slot: 0, name: 'NP Thief' }, { slot: 1, name: 'NP Linguist' }];
  const legalParts = { 'NP Linguist': { 1: ['NP Lang A', 'NP Lang B'] } };
  const npBody = (extra) => ({
    campaign_id: npCampId, name: 'Program Probe', class_id: 'np-probe', attributes: attrs,
    skills: rowsFor(legalPicks, legalParts), program_picks: legalPicks, program_parts: legalParts,
    abilities: [], pools: { hp: 30, sdc: 40, ppe: 0, isp: 0 }, ...extra,
  });
  const made = await api('POST', '/characters', npBody({}));
  check('a character holding two espionage programs and a named one, its part answered, is created',
    made.status === 201, JSON.stringify(made.body).slice(0, 400));
  const held = (await api('GET', `/characters/${made.body?.id}`)).body?.character?.skills || [];
  const one = (n) => held.filter((r) => r.name === n);
  check('and its program skills read back carrying their program',
    one('NP Disguise')[0]?.type === 'program' && one('NP Disguise')[0]?.program === 'NP Spy'
      && one('NP Lang A')[0]?.program === 'NP Linguist' && one('NP Lang B').length === 1 && one('NP Lang C').length === 0,
    JSON.stringify(held).slice(0, 600));
  check('a skill in two programs is stored once, at the better bonus (+20 of NP Thief, never +25)',
    one('NP Surveillance').length === 1 && one('NP Surveillance')[0].pct === 60
      && one('NP Surveillance')[0].program === 'NP Thief', JSON.stringify(one('NP Surveillance')));
  check('a program skill that is also an O.C.C. skill is ONE occ row, lifted to the program\'s 55',
    one('NP Computer').length === 1 && one('NP Computer')[0].type === 'occ' && one('NP Computer')[0].pct === 55
      && one('NP Computer')[0].program === 'NP Thief', JSON.stringify(one('NP Computer')));

  for (const [why, rule, extra] of [
    ['a military program in the espionage slot', 'program_pick_kind',
      { program_picks: [{ slot: 0, name: 'NP Spy' }, { slot: 0, name: 'NP Basic Military' }, legalPicks[2]] }],
    ['an espionage program in the slot naming two others', 'program_pick_kind',
      { program_picks: [legalPicks[0], legalPicks[1], { slot: 1, name: 'NP Spy' }] }],
    ['the espionage slot one short', 'program_pick_count',
      { program_picks: [legalPicks[0], legalPicks[2]] }],
    ['a program held twice', 'program_pick_twice',
      { program_picks: [legalPicks[0], legalPicks[0], legalPicks[2]] }],
    ['a program the game does not have', 'program_pick_unknown',
      { program_picks: [legalPicks[0], { slot: 0, name: 'NP Nope' }, legalPicks[2]] }],
    ['a part answered with a skill it does not offer', 'program_part_offer',
      { program_parts: { 'NP Linguist': { 1: ['NP Lang A', 'NP Disguise'] } } }],
    ['a part answered short', 'program_part_count',
      { program_parts: { 'NP Linguist': { 1: ['NP Lang A'] } } }],
    ['no picks sent at all', 'program_pick_count', { program_picks: undefined, program_parts: undefined }],
  ]) {
    const r = await api('POST', '/characters', npBody({ name: 'Bad Programs', ...extra }));
    check(`create refuses ${why}, the rule named (${rule})`,
      r.status === 422 && (r.body?.violations || []).some((v) => v.rule === rule),
      JSON.stringify(r.body).slice(0, 300));
  }

  const npCleanup = join(state, 'named-programs-cleanup.sql');
  writeFileSync(npCleanup, "UPDATE imported_classes SET status = 'draft' WHERE class_id = 'np-probe';\n"
    + "DELETE FROM named_skill_programs WHERE source = 'regression';\n", 'utf8');
  const npCleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', npCleanup]);
  check('the named-program fixture class is unpublished and its programs removed', npCleaned.status === 0,
    cleanErr(npCleaned.stderr || ''));
}
}
