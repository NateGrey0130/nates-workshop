// The campaign and the character every later step reads, handed back by id, and
// what their first requests answer.
//
// Part of regression.mjs step [4/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

export async function firstCharacterChecks({ check, api, apiAs, classes }) {
const camp = await api('POST', '/campaigns', { name: 'Regression Run', system: 'rifts' });
check('a campaign is created', camp.status === 201 || camp.status === 200, camp.body);
const campaignId = camp.body.id ?? camp.body.campaign?.id;
check('and it has an id', !!campaignId, camp.body);

// Pick a class with no variant, no ability choices and no O.C.C. requirement,
// so the payload stays about the endpoint rather than about class rules.
const cls = classes.body.classes.find((c) => c.id === 'cyber-knight')
  || classes.body.classes.find((c) => !(c.variants || []).length && c.system === 'rifts');
check('a test class is available', !!cls, 'no usable class in /classes');

const attrs = { IQ: 16, ME: 16, MA: 16, PS: 16, PP: 16, PE: 16, PB: 16, Spd: 16 };
const occSkills = (cls.skills?.occ_skills || []).map((s) => ({
  name: typeof s === 'string' ? s : s.name, category: 'Class', type: 'occ', pct: 40, per_level: 5,
})).filter((s) => s.name);

const made = await api('POST', '/characters', {
  campaign_id: campaignId, name: 'Regression Character', class_id: cls.id,
  attributes: attrs, skills: occSkills, abilities: [],
  pools: { hp: 30, sdc: 40, ppe: 20, isp: 0 },
  bio: { alignment: 'Principled' },
});
check('a character is created and passes server validation',
  made.status === 201, JSON.stringify(made.body).slice(0, 300));
const charId = made.body.id;

const sheet = await api('GET', `/characters/${charId}`);
check('its sheet loads', sheet.status === 200 && sheet.body.character?.id === charId, sheet.body);

// me/holdings - the codex's "Your characters with this". It is keyed the way
// the codex keys its entries (lower-cased names, slugs, class ids), and its
// whole scope is the CALLER'S OWN characters: asked as somebody else, none of
// this character may come back, which is the property the route exists to keep.
{
  const mine = await api('GET', '/me/holdings');
  const firstSkill = String(occSkills[0]?.name || '').toLowerCase();
  check('me/holdings lists the caller\'s own character, by class and by skill',
    mine.status === 200
      && (mine.body.characters || []).some((c) => c.id === charId)
      && (mine.body.holds?.classes?.[cls.id] || []).includes(charId)
      && (!firstSkill || (mine.body.holds?.skills?.[firstSkill] || []).includes(charId)),
    JSON.stringify({ status: mine.status, classes: mine.body.holds?.classes, skill: firstSkill }).slice(0, 300));
  const theirs = await apiAs('someone-else-holdings@example.com', 'GET', '/me/holdings');
  const leaked = (theirs.body.characters || []).some((c) => c.id === charId)
    || Object.values(theirs.body.holds || {}).some((b) => Object.values(b).some((ids) => ids.includes(charId)));
  check('and asked as somebody else, none of it comes back',
    theirs.status === 200 && !leaked && (theirs.body.characters || []).length === 0,
    JSON.stringify(theirs.body).slice(0, 300));
}

// A fighting style is a level schedule (RUE p.347), and the only proof that
// matters is the number the sheet actually serves. Every piece has to line up -
// the column exists, the data script ran, the loader selects it, compose passes
// the level, derive treats attacks_base as a floor - and any one of them failing
// looks like a character who simply fights slightly worse.
const h2hChar = await api('POST', '/characters', {
  campaign_id: campaignId, name: 'Trained Fighter', class_id: cls.id, level: 1,
  attributes: attrs, skills: [{ name: 'Hand to Hand: Expert', pct: 0, per_level: 0, type: 'occ' }],
  abilities: [],
});
if (h2hChar.status === 200 || h2hChar.status === 201) {
  const id = h2hChar.body.id;
  const s1 = await api('GET', `/characters/${id}`);
  const notes1 = s1.body.skill_level_notes || [];
  check('a first level Expert is served four attacks per melee',
    s1.body.character?.combat?.attacks === 4 || s1.body.class?.bonuses?.combat?.attacks_base === 4,
    JSON.stringify({ combat: s1.body.character?.combat, bonuses: s1.body.class?.bonuses?.combat }));
  check('and the moves the level grants come back as text',
    notes1.length > 0 && notes1.every((n) => n.level <= 1), JSON.stringify(notes1));

  globalThis.__h2hId = id;
  globalThis.__h2hNotes1 = notes1.length;
} else {
  check('a character can be created with a Hand to Hand skill', false, h2hChar.body);
}

// A background table's result can grant bonuses (js/rules.js): rolled once in
// the wizard, sent inside rolled_bonuses, and summed by derive like a class
// bonus. The create has to keep the block, and the sheet has to serve it back
// where derive.characterBonuses reads it - a create that rebuilt the column
// from its two class halves would drop it without an error.
{
  const background = { attributes: { PS: 5 }, combat: { strike: 2 }, saves: { magic: 1 } };
  const bgChar = await api('POST', '/characters', {
    campaign_id: campaignId, name: 'Background Grant', class_id: cls.id, level: 1,
    attributes: attrs, skills: occSkills, abilities: [],
    rolled_bonuses: { combat: {}, saves: {}, background },
    bio: { alignment: 'Principled' },
  });
  const got = bgChar.status === 201 ? await api('GET', `/characters/${bgChar.body.id}`) : null;
  const stored = got?.body?.character?.rolled_bonuses?.background;
  check('a background table\'s grant is stored with the character it was rolled for',
    JSON.stringify(stored) === JSON.stringify(background),
    JSON.stringify({ status: bgChar.status, body: bgChar.status === 201 ? stored : bgChar.body }));
  await import('../../js/derive.js');  // a classic script: installs globalThis.derive
  const D = globalThis.derive;
  const c = got?.body?.character || {};
  const k = got?.body?.class || {};
  const withBg = D.classBonuses(k, c.level, D.characterBonuses(c));
  const without = D.classBonuses(k, c.level, D.characterBonuses({ ...c, rolled_bonuses: { combat: {}, saves: {} } }));
  check('and derive sums it into the served character\'s numbers like a class bonus',
    withBg.attributes.PS === (without.attributes.PS || 0) + 5
      && withBg.combat.strike === (without.combat.strike || 0) + 2
      && withBg.saves.magic === (without.saves.magic || 0) + 1,
    JSON.stringify({ withBg, without }));
}
check('and reports write permission for its owner', sheet.body.can_write === true, sheet.body.can_write);

// the guard folded into requireCharacter, on a real request
const missing = await api('GET', '/characters/99999999');
check('a character that does not exist is a 404, not a 403', missing.status === 404, missing.status);

return { campaignId, charId, cls, attrs, occSkills, missing };
}
