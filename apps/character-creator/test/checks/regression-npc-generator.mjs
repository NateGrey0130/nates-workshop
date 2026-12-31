// The NPC generator, through its route and swept across every published class.
//
// Part of regression.mjs step [6/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { occAllowedForRace, raceAllowedForOcc } from '../../js/parser.js';
import { composeClass } from '../../js/compose.js';

export async function npcGeneratorChecks({
  check, api, apiAs, wrangler, state, campaignId, charId, cls, me, classes, catalogs,
}) {
// ── The NPC generator (js/npc-generate.js, campaigns/:id/npcs/generate) ──────
//
// A G.M. rolls statted NPCs from a class. The roll is a pure module; the WRITE
// is createCharacter(), the path a player's character takes - so the endpoint
// below is checked through the real route, and the module is swept across
// every class this database publishes, through the create endpoint's own
// validator, in-process.
{
  const { generateNpc, chooseClassOptions, NpcGap, skillsNamedByClasses } = await import('../../js/npc-generate.js');
  const { validateCharacter } = await import('../../../../functions/api/character-creator/_lib/validate-character.js');
  const { needsOccupation } = await import('../../js/parser.js');
  const { xpTableFor, thresholdFor } = await import('../../js/leveling.js');
  await import('../../js/derive.js');  // a classic script: installs globalThis.derive
  const D = globalThis.derive;

  const gen = (body, who = null) => (who
    ? apiAs(who, 'POST', `/campaigns/${campaignId}/npcs/generate`, body)
    : api('POST', `/campaigns/${campaignId}/npcs/generate`, body));

  const refused = await gen({ class_id: cls.id, level: 3 }, 'stranger@example.com');
  check('only the campaign\'s G.M. can roll an NPC', refused.status === 403, refused.status);

  const rolled = await gen({ class_id: cls.id, level: 3, count: 2, name: 'Checkpoint Guard' });
  const made = rolled.body.npcs || [];
  check('the G.M. rolls two level-3 NPCs of a class in one request',
    rolled.status === 201 && made.length === 2 && made.every((n) => n.level === 3),
    JSON.stringify(rolled.body).slice(0, 300));
  check('and each is named from the name given, numbered',
    made.map((n) => n.name).join('|') === 'Checkpoint Guard 1|Checkpoint Guard 2', made.map((n) => n.name));

  if (made[0]) {
    const sheet = await api('GET', `/characters/${made[0].id}`);
    const c = sheet.body.character || {};
    check('an NPC\'s sheet reads back as an NPC the G.M. owns',
      sheet.status === 200 && c.kind === 'npc' && c.player_email === me.body.email,
      JSON.stringify({ status: sheet.status, kind: c.kind, owner: c.player_email }));
    check('at the level asked for, with the XP that level starts at',
      c.level === 3 && c.xp === (thresholdFor(xpTableFor(sheet.body.class || {}), 3) ?? c.xp),
      JSON.stringify({ level: c.level, xp: c.xp }));
    check('holding every attribute rolled and every O.C.C. skill its class grants',
      ['IQ', 'ME', 'MA', 'PS', 'PP', 'PE', 'PB', 'Spd'].every((a) => Number.isFinite(c.attributes?.[a]))
        && (cls.skills?.occ_skills || []).filter((s) => s?.name)
          .every((s) => (c.skills || []).some((k) => k.name.toLowerCase() === s.name.toLowerCase())),
      JSON.stringify({ attrs: c.attributes, skills: (c.skills || []).map((k) => k.name) }).slice(0, 300));
    const hidden = await apiAs('stranger@example.com', 'GET', `/characters/${made[0].id}`);
    check('and to anyone else it does not exist', hidden.status === 404, hidden.status);

    // The dossier link (migration 071): a plan-16 dossier points at the sheet.
    const dossier = await api('POST', `/campaigns/${campaignId}/npcs`, { name: 'Sergeant Voss' });
    const npcDossierId = dossier.body.npc?.id ?? dossier.body.id;
    const linked = await api('PATCH', `/campaigns/${campaignId}/npcs/${npcDossierId}`, { character_id: made[0].id });
    check('the G.M. can link a dossier to the NPC sheet behind it',
      linked.status === 200 && linked.body.npc?.character_id === made[0].id, JSON.stringify(linked.body).slice(0, 200));
    const toPc = await api('PATCH', `/campaigns/${campaignId}/npcs/${npcDossierId}`, { character_id: charId });
    check('but not to a player\'s character - only to an NPC sheet in this campaign',
      toPc.status === 400, toPc.status);
    const unlinked = await api('PATCH', `/campaigns/${campaignId}/npcs/${npcDossierId}`, { character_id: null });
    check('and null unlinks it', unlinked.status === 200 && unlinked.body.npc?.character_id === null, unlinked.body.npc);
    await api('DELETE', `/campaigns/${campaignId}/npcs/${npcDossierId}`);
  }
  for (const n of made) await api('DELETE', `/characters/${n.id}`);

  // Named refusals, never a guess. A race whose entry grants no related or
  // secondary skills is built WITH an occupation, and which one is the G.M.'s.
  const race = classes.body.classes.find((c) => needsOccupation(c));
  if (race) {
    const r = await gen({ class_id: race.id });
    check('a race that takes an occupation is refused without one, by name',
      r.status === 422 && r.body.code === 'needs_occupation', JSON.stringify(r.body).slice(0, 200));
  }
  // The Nightbane is ALSO a race that takes an occupation, and that refusal
  // comes first - so it is given one, to reach the refusal this checks.
  const twoBodies = classes.body.classes.find((c) => c.second_form);
  if (twoBodies) {
    const job = needsOccupation(twoBodies)
      ? classes.body.classes.find((o) => o.category === 'occ' && o.system === twoBodies.system
          && occAllowedForRace(twoBodies, o).allowed && raceAllowedForOcc(o, twoBodies).allowed)
      : null;
    const r = await gen({ class_id: twoBodies.id, occ_class_id: job?.id ?? null });
    check('a class with a second form is refused, naming it, rather than built with half a body',
      r.status === 422 && r.body.code === 'second_form', JSON.stringify(r.body).slice(0, 200));
  }

  // The sweep. Every published class, at level one and at five: the generator
  // either builds an NPC the create validator ACCEPTS, or refuses by name. A
  // violation is the generator and the validator disagreeing about what a
  // character may hold, and a crash is neither - both fail this. No count of
  // refusals is pinned: a class import can legitimately add one.
  const all = classes.body.classes;
  const occs = all.filter((c) => c.category === 'occ');
  const cat = catalogs.body;
  const catalogMap = new Map((cat.skills || []).map((r) => [String(r.name).trim().toLowerCase(), r.category]));
  const byName = (rows) => new Map((rows || []).map((r) => [String(r.name).toLowerCase(), r]));
  const powerCatalog = { spell: byName(cat.spells), psionic: byName(cat.psionics),
                         super: byName(cat.superAbilities), talent: byName(cat.talents) };
  const tally = { built: 0, refused: 0 };
  const bad = [];
  // Each game's own skill names, from its classes' raw markdown - the rule the
  // endpoint applies (skillsNamedByClasses). Read back out of the database the
  // same way, so this checks the rule against data built from nothing.
  const q = (sql) => {
    const r = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command', `"${sql}"`]);
    const out = r.stdout || '';
    for (let at = out.indexOf('['); at >= 0; at = out.indexOf('[', at + 1)) {
      try { const v = JSON.parse(out.slice(at)); if (Array.isArray(v)) return v.flatMap((x) => x.results || []); }
      catch { /* wrangler's own log line opens with a bracket too */ }
    }
    return [];
  };
  const mdRows = q("SELECT system, markdown FROM imported_classes WHERE status = 'published' AND deleted_at IS NULL");
  const gameSkillsBy = new Map();
  for (const sys of new Set(mdRows.map((r) => r.system))) {
    gameSkillsBy.set(sys, skillsNamedByClasses(mdRows.filter((r) => r.system === sys).map((r) => r.markdown), cat.skills));
  }
  let pfPicks = 0;
  let pfPastGame = 0;
  const pfStray = new Set();
  // EVERY occupation a race allows, not the first one. Until 2026-09-23 this
  // rolled each race with fits[0] alone, so a race rolled as one occupation
  // out of twenty and the other nineteen pairings were never built - and a
  // Palladium Fantasy race + occupation refusal on the occupations' shared
  // language pick went unseen. The first pairing is still built at level
  // five as well; the rest at level one, which is where a starting pick is.
  const builds = [];
  for (const c of all) {
    if (!needsOccupation(c)) { builds.push([c, null, [1, 5]]); continue; }
    const fits = occs.filter((o) => o.system === c.system && occAllowedForRace(c, o).allowed
      && raceAllowedForOcc(o, c).allowed);
    fits.forEach((o, i) => builds.push([c, o, i === 0 ? [1, 5] : [1]]));
  }
  // A refusal is a finished answer, so the check above counts it as one - but
  // a Language: Other or Literacy: Other pick names a whole family, and that
  // family is untagged on purpose (zzzzzzzzzzzzzzzz-tag-skill-systems.sql) so
  // that every game can draw from it. A build refused because one of those
  // picks ran dry means the family has been narrowed, which is how a local
  // database carrying the tag script's first version refused every Palladium
  // Fantasy race + occupation. Collected here and checked below.
  const familyDry = [];
  const refusedBy = {};
  for (const [c, occ, levels] of builds) {
    for (const level of levels) {
      try {
        const first = composeClass({ rcc: c, occ, character: {} });
        const chosen = chooseClassOptions(first, { totems: cat.totems || [] });
        const totem = chosen.totem ? (cat.totems || []).find((t) => t.slug === chosen.totem) : null;
        const composed = composeClass({ rcc: c, occ, totem,
          character: { mos: chosen.mos, abilities: chosen.abilities, totem: chosen.totem } });
        const at = Math.min(level, xpTableFor(composed).length || 1);
        const gameSkills = gameSkillsBy.get(c.system) ?? null;
        const pastGame = new Map();
        const body = generateNpc({ cls: composed, level: at, catalog: cat.skills, derive: D,
          system: c.system, chosen, powerCatalog, gameSkills,
          onPastGame: (p) => pastGame.set(p.name.toLowerCase(), p) });
        if (c.system === 'palladium-fantasy' && gameSkills) {
          for (const s of body.skills.filter((k) => k.type !== 'occ')) {
            pfPicks++;
            if (gameSkills.has(s.name.toLowerCase())) continue;
            // Past the game, which is right only once the pick's pool held no
            // skill the game's classes name. Unreported, or reported with one
            // still open, is the leak.
            const why = pastGame.get(s.name.toLowerCase());
            if (why && why.in_game_left === 0) pfPastGame++;
            else pfStray.add(`${s.name} (${why ? `${why.in_game_left} in-game left` : 'unreported'}, ${c.id}@${at})`);
          }
        }
        const p = body.pools;
        const { violations } = validateCharacter({
          character: { level: at, mos: chosen.mos, totem: chosen.totem, occ_class_id: occ?.id ?? null,
            attribute_bonuses: body.attribute_bonuses, rolled_bonuses: body.rolled_bonuses,
            hp_max: p.hp ?? null, sdc_max: p.sdc ?? null },
          secondForm: {}, cls: composed, skills: body.skills, abilities: chosen.abilities,
          attributes: body.attributes, catalog: catalogMap, powers: body.powers,
          pools: { hp_max: p.hp, sdc_max: p.sdc, mdc_max: p.mdc, ppe_max: p.ppe, isp_max: p.isp },
          enforcePools: true, system: c.system, powerCatalog: body.powers.length ? powerCatalog : null,
        });
        if (violations.length) bad.push(`${c.id}@${at}: ${violations.map((v) => v.rule).join(', ')}`);
        else tally.built++;
      } catch (e) {
        if (e instanceof NpcGap) {
          tally.refused++;
          refusedBy[e.code] = (refusedBy[e.code] || 0) + 1;
          if (e.code === 'choice_group' && /\b(Language|Literacy): Other\b/.test(e.message)) {
            familyDry.push(`${c.id}${occ ? '+' + occ.id : ''}@${level}`);
          }
        } else bad.push(`${c.id}${occ ? '+' + occ.id : ''}@${level}: CRASH ${e.message}`);
      }
    }
  }
  const pairs = builds.filter(([, o]) => o).length;
  console.log(`      (${all.length} classes, ${pairs} race + occupation pairings: ${tally.built} NPCs built and accepted, `
    + `${tally.refused} refused by name - ${Object.entries(refusedBy).map(([k, n]) => `${k} ${n}`).join(', ') || 'none'})`);
  check('every published class, and every race with every occupation it allows, either builds an NPC its validator accepts, or refuses by name',
    bad.length === 0 && tally.built > 0 && pairs > all.filter((c) => needsOccupation(c)).length, bad.slice(0, 6).join(' | '));
  check('and none is refused because a Language: Other or Literacy: Other pick ran out of languages',
    familyDry.length === 0, `${familyDry.length}: ${familyDry.slice(0, 8).join(', ')}`);
  // What went wrong while skills.systems was NULL on every row: a Palladium
  // Fantasy mercenary rolled W.P. Heavy Military Weapons and Language: Gargoyle.
  // The catalog is tagged now, and random picks still prefer, within the game,
  // the skills Palladium Fantasy classes name.
  //
  // THE RULE, NOT THE ODDS. Until 2026-10-03 this asserted that no pick ever
  // left the game. But the generator's preference is a preference: a pick that
  // has used up the game's own skills in its pool reaches past them, and with
  // thousands of seeded-random picks that happens now and then - CI run
  // 37112561435 failed on one Language: Dolphin/Whale in 6116 picks, and passed
  // on re-run. So the generator reports every pick past the game with how many
  // in-game skills were still open in its pool, and this holds each one to
  // zero. A picker that stopped preferring the game would leave one open and
  // fail here every run, not one run in sixty.
  check("a Palladium Fantasy NPC's random skill picks leave the game only when the pool has no in-game skill left",
    pfPicks > 0 && pfStray.size === 0,
    `${pfPicks} picks, ${pfPastGame} past the game with the pool exhausted; wrong: ${[...pfStray].slice(0, 6).join('; ')}`);

  // A skill with systems NULL is offered to EVERY game. That is right for a
  // skill every game prints and for the Language:/Literacy: family (54 and 25
  // rows when the tags went on, 2026-09-18, with four games in the app), and it
  // is the leak zzzzzzzzzzzzzzzz-tag-skill-systems.sql closed for everything
  // else - so a new skill that arrives untagged fails here rather than quietly
  // reopening it. A new language, or a skill every game really does print,
  // moves this number on purpose.
  const untagged = q('SELECT name FROM skills WHERE systems IS NULL').map((r) => r.name);
  check('only the four-game skills and the language family are left untagged (skills.systems NULL)',
    untagged.length === 92, `${untagged.length} untagged, want 92 - tag a new skill with its game(s)`);
}
}
