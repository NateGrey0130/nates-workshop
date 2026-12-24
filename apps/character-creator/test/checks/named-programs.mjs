// Named skill programs picked by kind (plan sys-04 row 16; N&S printed 26,
// 47-55).
//
// A class states its slots under `skills.program_picks`; the programs are rows
// of `named_skill_programs` (migration 103). js/named-programs.js is the one
// reader: the parser validates the key through it, the wizard offers and
// grants through it, and the create endpoint refuses through it. app.js and
// characters.js are read for the wiring.
//
// The fixtures are SYNTHETIC rows in migration 103's column shape, never book
// rows, so a later data fix cannot move these checks.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { programPickSlots, programPickErrors, slotOffer, slotIsAutomatic, heldPrograms,
         programGrants, programFindings, slotLabel } from '../../js/named-programs.js';
import * as namedProgramsLib from '../../js/named-programs.js';
import { parseClassMarkdown, combineClasses } from '../../js/parser.js';
import { SKILLS_KEYS } from '../../js/class-keys.js';
import { skillsAtLevelOne } from '../../js/wizard-rules.js';
import { S, BUILD_KEYS, SESSION_KEYS, freshState } from '../../js/wizard-state.js';
import { validateCharacter } from '../../../../functions/api/character-creator/_lib/validate-character.js';
import { appDir, repoRoot, check, section, wantSection } from '../harness.mjs';

const SECTIONS = ['Named skill programs by kind (N&S p26, p47-55)'];

const NS = 'ninjas-and-superspies';
const json = (v) => JSON.stringify(v);
// Migration 103's shape: `skills` and `choose` are stored JSON strings.
const CATALOG = [
  { name: 'T Spy', system: NS, kind: 'espionage',
    skills: json([{ name: 'T Disguise', bonus: 10, choose_group: null },
                  { name: 'T Computer', bonus: 5, choose_group: null }]), choose: null },
  { name: 'T Thief', system: NS, kind: 'espionage',
    skills: json([{ name: 'T Computer', bonus: 15, choose_group: null },
                  { name: 'T Pick Locks', bonus: null, choose_group: null }]), choose: null },
  { name: 'T Hacker', system: NS, kind: 'espionage',
    skills: json([{ name: 'T Computer', bonus: 10, choose_group: null },
                  { name: 'T Lang A', bonus: 5, choose_group: 1 },
                  { name: 'T Lang B', bonus: 5, choose_group: 1 },
                  { name: 'T Lang C', bonus: 5, choose_group: 1 }]),
    choose: json([{ group: 1, count: 2 }]) },
  { name: 'T Medic', system: NS, kind: 'medical',
    skills: json([{ name: 'T First Aid', bonus: 10, choose_group: null }]), choose: null },
  { name: 'T Basic Military', system: NS, kind: 'military',
    skills: json([{ name: 'W.P. T Rifle', bonus: 10, choose_group: null }]), choose: null },
  // Another game's program of the same kind, which an N&S slot never offers.
  { name: 'T Spy', system: 'splicers', kind: 'espionage',
    skills: json([{ name: 'T Disguise', bonus: 30, choose_group: null }]), choose: null },
];
const SKILLS = new Map([
  ['T Disguise', { name: 'T Disguise', category: 'Espionage', base: 20, per_level: 5 }],
  ['T Computer', { name: 'T Computer', category: 'Technical', base: 40, per_level: 5 }],
  ['T Pick Locks', { name: 'T Pick Locks', category: 'Rogue', base: 30, per_level: 5 }],
  ['T Lang A', { name: 'T Lang A', category: 'Communications', base: 50, per_level: 3 }],
  ['T Lang B', { name: 'T Lang B', category: 'Communications', base: 50, per_level: 3 }],
  ['T First Aid', { name: 'T First Aid', category: 'Medical', base: 45, per_level: 5 }],
  ['W.P. T Rifle', { name: 'W.P. T Rifle', category: 'Weapon Proficiencies', base: 0, per_level: 0 }],
]);

// "3 Espionage + 1 other", in miniature: two espionage, one of any kind.
const CLS = { id: 't-agent', name: 'T Agent', system: NS, skills: {
  occ_skills: [],
  program_picks: [{ kinds: ['espionage'], count: 2 }, { kinds: 'any', count: 1 }],
} };
// A slot granted outright, then a choice.
const CLS_AUTO = { id: 't-soldier', name: 'T Soldier', system: NS, skills: {
  occ_skills: [],
  program_picks: [{ kinds: 'any', count: 1, named: ['T Basic Military'] }, { kinds: ['medical'], count: 1 }],
} };

const md = (line) => `---\nid: t\nname: T\nsystem: ${NS}\nsource_book: B\ncategory: occ\n`
  + `skills:\n  program_picks: ${line}\n---\n\n## Lore\n\nx\n`;

const judge = (cls, picks, parts = {}) => validateCharacter({
  character: { level: 1 }, cls, skills: [], attributes: {}, abilities: [], catalog: null,
  powers: [], pools: {}, system: NS, programRows: CATALOG, programPicks: picks, programParts: parts,
}).violations.map((v) => v.rule);

export function run() {
  if (!SECTIONS.some(wantSection)) return;

section('Named skill programs by kind (N&S p26, p47-55)');
{
  // ── the key ──
  const ok = parseClassMarkdown(md('[{ kinds: [espionage], count: 3 }, { kinds: any, count: 1 }]'));
  check('program_picks parses as a slot list, "any" a string and a kind list an array',
    ok.errors.length === 0 && json(ok.data.skills.program_picks)
      === '[{"kinds":["espionage"],"count":3},{"kinds":"any","count":1}]', json([ok.errors, ok.data?.skills]));
  const named = parseClassMarkdown(md('[{ kinds: any, count: 1, named: [Basic Military] }, { kinds: [military], count: 4 }]'));
  check('a slot naming its programs parses', named.errors.length === 0, json(named.errors));
  for (const [why, line, want] of [
    ['an empty kinds list', '[{ kinds: [], count: 1 }]', 'kinds must be'],
    ['a count of zero', '[{ kinds: any, count: 0 }]', 'count must be'],
    ['more picks than named programs', '[{ kinds: any, count: 2, named: [A] }]', 'only 1 programs are named'],
    ['a slot bonus of zero', '[{ kinds: any, count: 1, bonus: 0 }]', 'bonus must be'],
    ['a negative slot bonus', '[{ kinds: any, count: 1, bonus: -5 }]', 'bonus must be'],
    ['a slot bonus that is not whole', '[{ kinds: any, count: 1, bonus: 2.5 }]', 'bonus must be'],
    ['a slot bonus in words', '[{ kinds: any, count: 1, bonus: ten }]', 'bonus must be'],
    ['a misspelt slot key', '[{ kind: any, count: 1 }]', 'is not a slot key'],
    ['a block that is not a list', '{ kinds: any, count: 1 }', 'must be a list of slots'],
  ]) {
    const r = parseClassMarkdown(md(line));
    check(`program_picks refuses ${why}`, r.errors.some((e) => e.includes(want)), json(r.errors));
  }
  check('program_picks is a skills key the app reads, so class-check does not call it unmodelled',
    SKILLS_KEYS.includes('program_picks'));
  check('programPickErrors is the parser\'s rule (one reader)',
    programPickErrors([{ kinds: 'any', count: 1 }]).length === 0 && programPickErrors([]).length === 1);

  const withBonus = parseClassMarkdown(md('[{ kinds: any, count: 2, bonus: 10 }]'));
  check('a slot carrying a whole-number bonus parses, the bonus a number',
    withBonus.errors.length === 0 && withBonus.data?.skills?.program_picks?.[0]?.bonus === 10, json(withBonus.errors));

  // ── a pairing ──
  const race = { id: 'r', name: 'R', category: 'rcc', system: NS, skills: { occ_skills: [] } };
  check('a pairing carries the occupation\'s slots', json(combineClasses(race, CLS).skills.program_picks)
    === json(CLS.skills.program_picks), json(combineClasses(race, CLS).skills));
  check('and the race\'s when the occupation states none',
    json(combineClasses({ ...race, skills: CLS.skills }, { id: 'o', name: 'O', category: 'occ', system: NS,
      skills: { occ_skills: [] } }).skills.program_picks) === json(CLS.skills.program_picks));

  // ── the offer ──
  const offered = slotOffer(CLS.skills.program_picks[0], CATALOG, NS).map((r) => `${r.name}/${r.system}`);
  check('an espionage slot offers this game\'s espionage programs and nothing else',
    json(offered) === json([`T Spy/${NS}`, `T Thief/${NS}`, `T Hacker/${NS}`]), json(offered));
  check('an "any" slot offers every program of the game',
    slotOffer(CLS.skills.program_picks[1], CATALOG, NS).length === 5);
  check('a slot naming as many programs as it takes is granted outright',
    slotIsAutomatic(CLS_AUTO.skills.program_picks[0]) && !slotIsAutomatic(CLS.skills.program_picks[0]));
  check('a slot reads as the book prints it',
    slotLabel(CLS.skills.program_picks[0]) === '2 Espionage programs'
      && slotLabel(CLS.skills.program_picks[1]) === '1 program of any kind', slotLabel(CLS.skills.program_picks[0]));

  // ── the grant ──
  const picks = [{ slot: 0, name: 'T Spy' }, { slot: 0, name: 'T Thief' }, { slot: 1, name: 'T Hacker' }];
  const parts = { 'T Hacker': { 1: ['T Lang A', 'T Lang B'] } };
  const grants = programGrants(heldPrograms(CLS, picks, CATALOG, NS), parts);
  const by = Object.fromEntries(grants.map((g) => [g.name, g]));
  check('a skill in three programs keeps the BEST bonus, never the sum (p26)',
    by['T Computer']?.bonus === 15 && by['T Computer']?.program === 'T Thief', json(by['T Computer']));
  check('a part\'s skills are granted only when chosen',
    by['T Lang A'] && by['T Lang B'] && !by['T Lang C'], json(Object.keys(by)));
  check('a skill with no bonus is granted at +0', by['T Pick Locks']?.bonus === 0, json(by['T Pick Locks']));

  // A slot's own bonus (BTS printed 27: the Educational Level gives +5% to
  // +30% to the skills of the programs taken). It ADDS to the program's.
  const CLS_BONUS = { ...CLS, skills: { occ_skills: [], program_picks: [
    { kinds: ['espionage'], count: 2, bonus: 10 }, { kinds: 'any', count: 1 }] } };
  const total = (cls, p, q = {}) => Object.fromEntries(
    programGrants(heldPrograms(cls, p, CATALOG, NS), q).map((g) => [g.name, g]));
  const up = total(CLS_BONUS, [{ slot: 0, name: 'T Thief' }, { slot: 0, name: 'T Hacker' }, { slot: 1, name: 'T Medic' }], parts);
  check('a slot bonus of 10 gives 10 to a skill whose program states none', up['T Pick Locks']?.bonus === 10,
    json(up['T Pick Locks']));
  check('and 15 to a chosen part whose program states 5', up['T Lang A']?.bonus === 15 && !up['T Lang C'],
    json(up['T Lang A']));
  check('and nothing to a program held in a slot without one', up['T First Aid']?.bonus === 10, json(up['T First Aid']));
  check('a skill in two programs of a bonus slot keeps the better total (25), never the sum',
    up['T Computer']?.bonus === 25 && up['T Computer']?.program === 'T Thief', json(up['T Computer']));
  // T Hacker prints 10 and T Thief 15, so the slot's 10 is what makes it win.
  const across = total(CLS_BONUS, [{ slot: 0, name: 'T Hacker' }, { slot: 1, name: 'T Thief' }], parts);
  check('across two slots the TOTAL decides, not the program\'s own bonus',
    across['T Computer']?.bonus === 20 && across['T Computer']?.program === 'T Hacker', json(across['T Computer']));
  const autoUp = total({ ...CLS_AUTO, skills: { program_picks: [
    { kinds: 'any', count: 1, named: ['T Spy'], bonus: 10 }] } }, []);
  check('a slot granted outright carries its bonus too',
    autoUp['T Computer']?.bonus === 15 && autoUp['T Disguise']?.bonus === 20, json(autoUp));

  // The wizard's level-one rows (js/wizard-rules.js).
  const st = { cls: CLS, groupPicks: {}, related: [], secondary: [], attrs: {} };
  const rows = skillsAtLevelOne(st, { skillByName: () => SKILLS, replaced: new Map(), iq: 0,
    psiClass: () => CLS, programSkills: () => [], pairedWith: () => '', resolveSkill: () => ({}),
    namedProgramSkills: () => grants });
  const row = (n) => rows.find((r) => r.name === n);
  check('a chosen program\'s skill is a `program` row at its base plus the bonus, naming its program',
    row('T Computer')?.pct === 55 && row('T Computer')?.type === 'program' && row('T Computer')?.per_level === 5
      && row('T Computer')?.program === 'T Thief', json(row('T Computer')));
  check('each skill appears once', rows.filter((r) => r.name === 'T Computer').length === 1);
  const auto = programGrants(heldPrograms(CLS_AUTO, [], CATALOG, NS), {});
  const autoRows = skillsAtLevelOne({ ...st, cls: CLS_AUTO }, { skillByName: () => SKILLS, replaced: new Map(),
    iq: 0, psiClass: () => CLS_AUTO, programSkills: () => [], pairedWith: () => '', resolveSkill: () => ({}),
    namedProgramSkills: () => auto });
  check('a slot granted outright grants its program with nothing picked, and a W.P. stays at 0',
    json(autoRows.map((r) => [r.name, r.pct])) === '[["W.P. T Rifle",0]]', json(autoRows));
  check('a class without slots gets no named-program rows (the dep is optional)',
    skillsAtLevelOne(st, { skillByName: () => SKILLS, replaced: new Map(), iq: 0, psiClass: () => CLS,
      programSkills: () => [], pairedWith: () => '', resolveSkill: () => ({}) }).length === 0);
  // A program skill the class already grants: one row, at the better bonus,
  // or the create refuses it as `duplicate_skill` (ruling 2026-12-22).
  const shared = (occBase, related = []) => {
    const cls = { ...CLS, skills: { ...CLS.skills, occ_skills: [{ name: 'T Computer', base: occBase, per_level: 4 }] } };
    return skillsAtLevelOne({ ...st, cls, related }, { skillByName: () => SKILLS, replaced: new Map(), iq: 0,
      psiClass: () => cls, programSkills: () => [], pairedWith: () => '',
      resolveSkill: (n, sk) => ({ base: sk?.base ?? 0, per_level: sk?.per_level ?? 0 }),
      namedProgramSkills: () => grants });
  };
  const lower = shared(30).filter((r) => r.name === 'T Computer');
  check('a program skill that is also an O.C.C. skill is ONE row, lifted to the program\'s 55 and naming it',
    lower.length === 1 && lower[0].type === 'occ' && lower[0].pct === 55 && lower[0].program === 'T Thief'
      && lower[0].per_level === 4, json(lower));
  const higher = shared(70).filter((r) => r.name === 'T Computer');
  check('and an O.C.C. skill already better than the program keeps its own number and no program',
    higher.length === 1 && higher[0].pct === 70 && higher[0].program === undefined, json(higher));
  const asRelated = shared(30, ['T Disguise']).filter((r) => r.name === 'T Disguise');
  check('a related pick a program also grants stays one `related` row, so the related count does not move',
    asRelated.length === 1 && asRelated[0].type === 'related', json(asRelated));
  check('and the validator finds no duplicate in those rows',
    !validateCharacter({ character: { level: 1 }, cls: { ...CLS, skills: { ...CLS.skills,
      occ_skills: [{ name: 'T Computer' }] } }, skills: shared(30), attributes: {}, abilities: [], catalog: null,
    powers: [], pools: {}, system: NS }).violations.some((v) => v.rule === 'duplicate_skill'));

  // ── the boundary ──
  check('a legal pick passes the create endpoint\'s validator', judge(CLS, picks, parts).length === 0,
    json(judge(CLS, picks, parts)));
  check('a medical program in an espionage slot REFUSES',
    judge(CLS, [{ slot: 0, name: 'T Spy' }, { slot: 0, name: 'T Medic' }, { slot: 1, name: 'T Thief' }])
      .includes('program_pick_kind'));
  check('a slot one short REFUSES',
    judge(CLS, [{ slot: 0, name: 'T Spy' }, { slot: 1, name: 'T Thief' }]).includes('program_pick_count'));
  check('a slot one over REFUSES',
    judge(CLS, [...picks, { slot: 1, name: 'T Medic' }], parts).includes('program_pick_count'));
  check('a program held twice REFUSES',
    judge(CLS, [{ slot: 0, name: 'T Spy' }, { slot: 0, name: 'T Thief' }, { slot: 1, name: 'T Spy' }])
      .includes('program_pick_twice'));
  check('another game\'s program REFUSES as unknown',
    judge(CLS, [{ slot: 0, name: 'T Spy' }, { slot: 0, name: 'T Thief' }, { slot: 1, name: 'T Nope' }])
      .includes('program_pick_unknown'));
  check('a select-N part answered short REFUSES',
    judge(CLS, picks, { 'T Hacker': { 1: ['T Lang A'] } }).includes('program_part_count'));
  check('a part answered with a skill it does not offer REFUSES',
    judge(CLS, picks, { 'T Hacker': { 1: ['T Lang A', 'T Disguise'] } }).includes('program_part_offer'));
  check('a pick into a slot the class does not have REFUSES',
    judge(CLS, [...picks, { slot: 7, name: 'T Medic' }], parts).includes('program_pick_slot'));
  check('a granted slot needs no pick, and the other slot still counts',
    judge(CLS_AUTO, [{ slot: 1, name: 'T Medic' }]).length === 0
      && judge(CLS_AUTO, []).includes('program_pick_count'), json(judge(CLS_AUTO, [])));
  check('a class with no slots is not judged', programFindings({ cls: { skills: {} }, picks: [{ slot: 0, name: 'x' }],
    catalog: CATALOG, system: NS }).length === 0 && programPickSlots({}).length === 0);

  // ── the wizard's state and wiring ──
  const fresh = freshState();
  check('the picks are build keys, saved in a draft and cleared with the class; the catalog is not',
    BUILD_KEYS.includes('programPicks') && BUILD_KEYS.includes('programParts')
      && SESSION_KEYS.includes('programCatalog') && json(fresh.programPicks) === '[]'
      && json(fresh.programParts) === '{}' && Array.isArray(S.programCatalog));
  const app = readFileSync(join(appDir, 'app.js'), 'utf8');
  // The Skills step's own function, lifted out of app.js and run: what it
  // PRINTS is the claim, and a program skill's number is printed in two places.
  const src = app.match(/function skillsNamedProgramsHtml\(cls\) \{[\s\S]*?\r?\n\}/)?.[0] || '';
  const draw = (cls, programPicks) => new Function('S', 'lib', 'resolveSkill', 'esc', 'escJs',
    `const { programPickSlots, slotOffer, slotIsAutomatic, slotLabel, heldPrograms, decodeProgram, partsFor,
       programSkillBonus } = lib;
     ${src}
     return skillsNamedProgramsHtml;`)(
    { programPicks, programParts: parts, programCatalog: CATALOG, system: NS, attrs: {} }, namedProgramsLib,
    (n) => ({ base: SKILLS.get(n)?.base || 0 }), String, String)(cls);
  const shown = (html) => json(html.match(/T Computer[^<]*|\+\d+%/g));
  const drawn = draw(CLS_BONUS, [{ slot: 0, name: 'T Thief' }, { slot: 0, name: 'T Hacker' }]);
  check('the wizard prints the total beside a granted skill',
    drawn.includes('T Computer +25%, T Pick Locks +10%') && drawn.includes('T Computer +20%'), shown(drawn));
  check('and beside each choice of a program\'s part',
    /<span>T Lang A<\/span>\s*<span class="pct">\+15%<\/span>/.test(drawn), shown(drawn));
  const plain = draw(CLS, [{ slot: 0, name: 'T Thief' }, { slot: 0, name: 'T Hacker' }]);
  check('a slot without a bonus prints the program\'s own numbers',
    plain.includes('T Computer +15%, T Pick Locks<') && /<span>T Lang A<\/span>\s*<span class="pct">\+5%<\/span>/.test(plain), shown(plain));
  const wp = draw({ ...CLS, skills: { program_picks: [{ kinds: 'any', count: 1, named: ['T Basic Military'], bonus: 10 }] } }, []);
  check('a W.P., which has no percentage, is printed with none',
    wp.includes('T Basic Military: W.P. T Rifle<'), shown(wp));
  check('the wizard boots the catalog from /catalogs',
    app.includes('S.programCatalog = catalogsRes.namedSkillPrograms || [];'));
  check('the Skills step draws the slots and is held until every one is filled',
    /\$\{namedProgramsHtml\}/.test(app) && /const namedProgramsHtml = skillsNamedProgramsHtml\(effective\);/.test(app)
      && app.includes('if (i === ST.SKILLS) return penaltyBlocker() || namedProgramBlocker();'));
  check('the level-one rows are handed the named programs\' grants',
    /skillsAtLevelOneFor\(S, \{[^}]*namedProgramSkills \}\)/.test(app));
  check('the save sends the picks for the server to judge',
    app.includes('{ program_picks: S.programPicks || [], program_parts: S.programParts || {} }'));
  // Seen in a browser (row 16b): a program's Hand to Hand style was saved beside
  // the class's own, both schedules summing, and the saved page listed no
  // program skill at all.
  check('a Hand to Hand style a named program grants is counted for the one-style rule',
    /function handToHandHeld\(\) \{[\s\S]*?\[\.\.\.programSkills\(\), \.\.\.namedProgramSkills\(\)\][\s\S]*?\r?\n\}/.test(app));
  check('the saved page lists the program skills',
    app.includes("<b>Programs:</b> ${skillLine(byType('program'))}"));
  check('a program\'s skill count includes the picks its parts ask for',
    /const n = prog\.skills\.filter\([^\n]*\r?\n\s*\+ prog\.choose\.reduce\(/.test(app));
  check('both toggles are reachable from the markup',
    /Object\.assign\(window, \{[\s\S]*toggleNamedProgram, toggleProgramPart,/.test(app));
  const create = readFileSync(join(repoRoot, 'functions/api/character-creator/characters.js'), 'utf8');
  check('the create endpoint hands the validator the game\'s program rows and the request\'s picks',
    create.includes('programRows: cls ? await loadNamedProgramRows(env, cls, campaign.system ?? null) : null')
      && create.includes('programPicks: Array.isArray(b.program_picks)'));
}
}
