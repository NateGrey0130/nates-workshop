// What the server refuses at creation, and what it leaves to the admin audit.
//
// Part of regression.mjs step [6/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

export async function creationValidationChecks({
  check, api, apiAs, campaignId, attrs, classes, catalogs,
}) {
// ── creation-time validation (the audit's F2) ───────────────────────────────
// The powers a character is created holding get the boundary level-up picks
// always had; pool maxima and attributes get advisory range checks that
// surface in the admin audit rather than blocking anything.
{
  const llw = classes.body.classes.find((c) => c.id === 'ley-line-walker');
  check('the Ley Line Walker is available to craft against', !!llw, 'no ley-line-walker');
  const allowedLevels = new Set(llw?.magic?.spell_levels_allowed || []);
  const auto = new Set((llw?.magic?.spells || []).map((n) => String(n).toLowerCase()));
  const usable = (s) => (!s.system || s.system === 'rifts' || s.system === 'both')
    && !auto.has(String(s.name).toLowerCase());
  // Legal means inside the level cap AND outside every spell tradition: the
  // walker states no spell_traditions_allowed, so a warlock or ocean spell at
  // level 1-4 is refused (BOOK-INGEST-AUDIT F57). Before F57 this pool was
  // levels only, and its first two picks were warlock spells.
  const inCap = catalogs.body.spells.filter((s) => usable(s) && allowedLevels.has(s.level) && !s.tradition);
  const foreign = catalogs.body.spells.find((s) => usable(s) && allowedLevels.has(s.level) && s.tradition);
  const overCap = catalogs.body.spells.find((s) => usable(s) && s.level > Math.max(...allowedLevels));
  const spell = (s) => ({ type: 'spell', name: s.name, level: s.level, cost: s.ppe });
  const base = (extra) => ({
    campaign_id: campaignId, class_id: 'ley-line-walker',
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' }, ...extra,
  });

  const starting = Number(llw?.magic?.spells_starting) || 0;
  const over = await api('POST', '/characters',
    base({ name: 'Greedy Caster', powers: inCap.slice(0, starting + 1).map(spell) }));
  check('one spell over the starting allowance is refused',
    over.status === 422 && over.body.violations?.some((v) => v.rule === 'power_count'),
    JSON.stringify(over.body).slice(0, 250));

  const high = await api('POST', '/characters',
    base({ name: 'Overreaching Caster', powers: [spell(overCap)] }));
  check('a spell above the allowed levels is refused',
    high.status === 422 && high.body.violations?.some((v) => v.rule === 'power_level_cap'),
    JSON.stringify(high.body).slice(0, 250));

  const fake = await api('POST', '/characters',
    base({ name: 'Inventive Caster', powers: [{ type: 'spell', name: 'Spell Of My Own Devising' }] }));
  check('a spell the catalog does not hold is refused',
    fake.status === 422 && fake.body.violations?.some((v) => v.rule === 'power_unknown'),
    JSON.stringify(fake.body).slice(0, 250));

  // The server refuses what the picker hides (BOOK-INGEST-AUDIT F57): a
  // warlock spell inside the walker's levels is a tradition it does not allow.
  check('the catalog carries a tagged spell inside the walker\'s levels', !!foreign, 'no tagged spell at levels 1-4');
  const foreignPick = foreign && await api('POST', '/characters',
    base({ name: 'Borrowing Caster', powers: [spell(foreign)] }));
  check('a spell from a tradition the class does not allow is refused',
    foreignPick?.status === 422 && foreignPick.body.violations?.some((v) => v.rule === 'power_tradition'),
    JSON.stringify(foreignPick?.body).slice(0, 250));

  const legit = await api('POST', '/characters',
    base({ name: 'Honest Caster', powers: inCap.slice(0, Math.min(2, starting)).map(spell),
           pools: { hp: 9999, ppe: 20 } }));
  check('a legal pick within the allowance still creates',
    legit.status === 201, JSON.stringify(legit.body).slice(0, 250));

  // The description of a power the character HOLDS rides with the character,
  // so the sheet can open it in place with no second request at a table. Data
  // scripts write descriptions for some spells and not others, so which held
  // spell has text is the catalog's business and changes with it. This sets
  // both cases through the admin route instead: text on the first held spell,
  // none on the second. Writing them after the character was made also proves
  // the join is live rather than a snapshot taken at creation.
  if (legit.status === 201) {
    const [held, bare] = inCap.slice(0, Math.min(2, starting));
    const before = await api('GET', `/characters/${legit.body.id}`);
    check('a character carries a power_descriptions map',
      before.status === 200 && before.body.power_descriptions
      && typeof before.body.power_descriptions === 'object',
      Object.keys(before.body || {}).join(', '));

    if (held) {
      const rows = await api('GET', '/catalogs/rows?catalog=spells');
      const row = (rows.body.rows || []).find((r) => r.name === held.name);
      const text = 'A test description, written by the regression suite.';
      const wrote = await api('PATCH', `/catalogs/rows?catalog=spells&id=${row?.id}`, { description: text });
      check('a spell can be given description text', wrote.status === 200, wrote.body);

      // The second held spell is left with no text on purpose: without one, no
      // held power is certain to lack text and the absence check cannot fail.
      const bareId = (rows.body.rows || []).find((r) => r.name === bare?.name)?.id;
      const blanked = await api('PATCH', `/catalogs/rows?catalog=spells&id=${bareId}`, { description: '' });
      const reread = await api('GET', '/catalogs/rows?catalog=spells');
      const bareRow = (reread.body.rows || []).find((r) => r.id === bareId);
      check('a second held spell is left with no description text',
        blanked.status === 200 && !!bareRow && !bareRow.description
        && (before.body.character?.powers || []).some((p) => p.name === bare.name),
        `${bare?.name}: ${JSON.stringify(blanked.body)}`);

      const after = await api('GET', `/characters/${legit.body.id}`);
      check('and a character holding that spell is sent the text',
        after.body.power_descriptions?.[held.name.toLowerCase()] === text,
        JSON.stringify(after.body.power_descriptions || {}).slice(0, 200));
      check('keyed by the lowercased name the character holds',
        Object.keys(after.body.power_descriptions || {}).every((k) => k === k.toLowerCase()),
        Object.keys(after.body.power_descriptions || {}).join(', '));
      // A power the catalog has no text for is ABSENT rather than present and
      // empty — the sheet decides whether a row is expandable on that.
      check('and a power with no text is absent rather than empty',
        !Object.values(after.body.power_descriptions || {}).some((v) => !v),
        JSON.stringify(after.body.power_descriptions || {}).slice(0, 200));
      const map = after.body.power_descriptions || {};
      check('the held spell with no text has no key, beside the one that has text',
        !!bare && !Object.hasOwn(map, bare.name.toLowerCase())
        && map[held.name.toLowerCase()] === text,
        `${bare?.name}: ${JSON.stringify(map).slice(0, 200)}`);
    }
  }

  // Out-of-range pools and over-ceiling attributes create fine FOR THE GM —
  // dev@localhost made this campaign, and a GM ruling beats a computed number
  // — and the audit below is where the warnings surface. 'Honest Caster'
  // above (hp 9999, created 201) is the GM half of the pool tolerance.
  const strong = await api('POST', '/characters',
    base({ name: 'Implausibly Strong', attributes: { ...attrs, PS: 45 } }));
  check('an attribute above its dice ceiling still creates',
    strong.status === 201, JSON.stringify(strong.body).slice(0, 250));

  // The pool hard cap (F2 follow-up): the same impossible maximum that the GM
  // may assert refuses anyone else. player2 is already a member (the join-gate
  // section seated them), so the gate is not what refuses here.
  const inflated = await apiAs('player2@example.com', 'POST', '/characters',
    base({ name: 'Inflated Chair', pools: { hp: 9000 } }));
  check('a non-GM creator with an impossible pool maximum is refused',
    inflated.status === 422 && inflated.body.violations?.some((v) => v.rule === 'pool_out_of_range'),
    JSON.stringify(inflated.body).slice(0, 250));
}

const audit = await api('GET', '/admin/audit');
check('the admin audit runs', audit.status === 200, audit.body);
// This used to read `audit.body.characters`, a field the response has never
// had, and so asserted nothing at all. The response's own vocabulary:
// `blocked` counts characters with violations, and warnings surface offenders
// without blocking anyone.
check('and no character in a fresh database would be refused on save',
  audit.status === 200 && audit.body.blocked === 0,
  JSON.stringify(audit.body.offenders || []).slice(0, 300));
check('the audit surfaces the out-of-range pool as a warning',
  (audit.body.by_rule?.pool_out_of_range || 0) >= 1, JSON.stringify(audit.body.by_rule));
check('and the over-ceiling attribute',
  (audit.body.by_rule?.attribute_above_ceiling || 0) >= 1, JSON.stringify(audit.body.by_rule));
}
