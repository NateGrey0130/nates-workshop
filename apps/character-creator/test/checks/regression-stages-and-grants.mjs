// Growing a stage, and what a table hands out.
//
// Part of regression.mjs step [4/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

export async function stageAndGrantChecks({ check, api, apiAs, wrangler, cleanErr, state, attrs }) {
// ── growing a stage, and what a table hands out ─────────────────────────────
// characters/:id/variant and characters/:id/grants, each driven once through and
// refused at least once, and every write read back from a fresh GET rather than
// from its own answer. On a campaign and a character of their own, removed at
// the end, so no later stage counts either.
{
  const stranger = (method, path, body) => apiAs('stranger@example.com', method, path, body);
  const camp = await api('POST', '/campaigns', { name: 'Regression Stages', system: 'palladium-fantasy' });
  const stageCampaign = Number(camp.body.id ?? camp.body.campaign?.id) || 0;
  const made = await api('POST', '/characters', {
    campaign_id: stageCampaign, name: 'Regression Hatchling',
    class_id: 'chiang-ku-dragon', class_variant: 'hatchling',
    attributes: attrs, skills: [], abilities: [],
    pools: { hp: 200, sdc: 80, ppe: 60, isp: 40 }, bio: { alignment: 'Principled' },
  });
  const id = Number(made.body.id) || 0;
  const read = async () => (await api('GET', `/characters/${id}`)).body.character || {};
  const start = await read();
  check('a character at the first of its class\'s stages is created',
    made.status === 201 && start.class_variant === 'hatchling', JSON.stringify(made.body).slice(0, 250));

  const variant = `/characters/${id}/variant`;
  const noStage = await api('POST', variant, { to_variant: 'no-such-stage', confirm: true });
  check('a stage the class does not have is refused, and the answer lists the ones it has',
    noStage.status === 400 && JSON.stringify(noStage.body.stages) === '["hatchling","adult"]', noStage);
  const already = await api('POST', variant, { to_variant: 'hatchling', confirm: true });
  check('and so is the stage the character is already at', already.status === 409, already);
  const notTheirs = await stranger('POST', variant, { to_variant: 'adult', confirm: true });
  check('and a stranger cannot change the stage', notTheirs.status === 403, notTheirs);

  const proposed = await api('POST', variant, { to_variant: 'adult' });
  check('asking without a confirm proposes the new stage\'s rolls',
    proposed.status === 200 && proposed.body.proposal?.to_variant === 'adult'
      && proposed.body.proposal.attributes?.IQ?.dice === '3d6+12' && proposed.body.proposal.pools?.ppe?.from_max === 60,
    proposed);
  check('and neither a refusal nor a proposal moved the character', (await read()).class_variant === 'hatchling');

  const grown = await api('POST', variant, { to_variant: 'adult', confirm: true, attributes: { IQ: 25 }, pools: { ppe: 400 } });
  const adult = await read();
  check('confirming moves it to the new stage with the rolls that were accepted, and only those',
    grown.status === 200 && adult.class_variant === 'adult' && adult.attributes?.IQ === 25
      && adult.attributes?.ME === 16 && adult.ppe_max === 400 && adult.hp_max === start.hp_max,
    JSON.stringify({ status: grown.status, body: grown.body, stage: adult.class_variant, iq: adult.attributes?.IQ, ppe: adult.ppe_max }));

  const grants = `/characters/${id}/grants`;
  const listed = async () => (await api('GET', `/characters/${id}`)).body.grants;
  const swims = async () => ((await read()).skills || []).filter((k) => k.name === 'Swimming' && k.type === 'gm').length;
  const noReason = await api('POST', grants, { kind: 'skill', name: 'Swimming' });
  check('a grant with no reason is refused', noReason.status === 400 && /reason is required/.test(noReason.body.error || ''), noReason);
  const notGiven = await stranger('POST', grants, { kind: 'skill', name: 'Swimming', reason: 'I say so' });
  check('and so is one from somebody who can only read the sheet', notGiven.status === 403, notGiven);
  check('and neither left a grant behind', JSON.stringify(await listed()) === '[]');

  const given = await api('POST', grants, { kind: 'skill', name: 'Swimming', reason: 'Taught by the river folk' });
  const grantId = Number(given.body.grant?.id) || 0;
  const afterGrant = await listed();
  check('a skill grant lands: the list has it with its reason, and the sheet has the skill',
    given.status === 200 && afterGrant?.length === 1 && afterGrant[0].id === grantId && afterGrant[0].name === 'Swimming'
      && afterGrant[0].reason === 'Taught by the river folk' && await swims() === 1,
    JSON.stringify({ given, afterGrant }));

  const unknown = await api('DELETE', `${grants}/999999999`);
  check('taking back a grant that does not exist is a 404', unknown.status === 404 && unknown.body.error === 'Grant not found', unknown);
  const notTaken = await stranger('DELETE', `${grants}/${grantId}`);
  check('and a stranger cannot take back a real one', notTaken.status === 403 && (await listed())?.length === 1, notTaken);
  const taken = await api('DELETE', `${grants}/${grantId}`);
  check('taking it back removes the grant from the list and the skill from the sheet',
    taken.status === 200 && JSON.stringify(await listed()) === '[]' && await swims() === 0, taken);

  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--command',
    `"DELETE FROM characters WHERE id = ${id}; DELETE FROM campaigns WHERE id = ${stageCampaign}"`]);
  check('the stage fixture is removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}
}
