// Who may join a campaign, and what a player may then read and write.
//
// Part of regression.mjs step [4/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { TEXT_MAX } from '../../../../functions/api/character-creator/_lib/auth.js';
import { CREATE_ITEMS_MAX } from '../../../../functions/api/character-creator/characters.js';
import { join } from 'node:path';

export async function joinGateChecks({
  check, api, apiAs, wrangler, cleanErr, state, BASE, campaignId, cls, attrs,
}) {
// ── the join gate ───────────────────────────────────────────────────────────
// Joining a campaign IS creating a character in it — membership is "owns a
// character here" — so campaigns.open is the door onto its notes, stash and
// ledger. Closed admits only the GM and the people already in, and who is
// "in" stays campaignAccess's question. Migration 037.
{
  const joinable = (name) => ({
    campaign_id: campaignId, name, class_id: cls.id,
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
  });

  const listedOpen = await apiAs('stranger@example.com', 'GET', '/campaigns');
  const rowOpen = (listedOpen.body.campaigns || []).find((c) => c.id === campaignId);
  check('an open campaign lists as joinable to a stranger', rowOpen?.can_join === true,
    JSON.stringify(rowOpen));

  const closed = await api('PATCH', `/campaigns/${campaignId}`, { open: false });
  check('the GM can close it to new characters', closed.status === 200, closed.body);
  const barred = await apiAs('stranger@example.com', 'PATCH', `/campaigns/${campaignId}`, { open: true });
  check('and nobody else can reopen it', barred.status === 403, barred.status);

  const crasher = await apiAs('stranger@example.com', 'POST', '/characters', joinable('Gate Crasher'));
  check('a stranger cannot create a character in a closed campaign',
    crasher.status === 403, JSON.stringify(crasher.body).slice(0, 200));
  const listedClosed = await apiAs('stranger@example.com', 'GET', '/campaigns');
  const rowClosed = (listedClosed.body.campaigns || []).find((c) => c.id === campaignId);
  check('and the list says so, per caller', rowClosed?.can_join === false,
    JSON.stringify(rowClosed));

  // dev@localhost is the GM and a member at once, so the member path gets its
  // own person: joined while the door was open, then admitted through it
  // closed. That is the distinction the gate exists to draw — joining is
  // gated, being in is not.
  await api('PATCH', `/campaigns/${campaignId}`, { open: true });
  const joined = await apiAs('player2@example.com', 'POST', '/characters', joinable('Second Chair'));
  check('anyone may join an OPEN campaign by creating a character',
    joined.status === 201, JSON.stringify(joined.body).slice(0, 200));
  await api('PATCH', `/campaigns/${campaignId}`, { open: false });
  const second = await apiAs('player2@example.com', 'POST', '/characters', joinable('Second Chair Again'));
  check('an existing member still may once it closes', second.status === 201,
    JSON.stringify(second.body).slice(0, 200));
  const gmNpc = await api('POST', '/characters', joinable('GM NPC'));
  check('and so may the GM', gmNpc.status === 201, JSON.stringify(gmNpc.body).slice(0, 200));

  // The sheet draws a skill's percentage and an attribute into its markup, and
  // both are stored as sent, so a string in either was markup on every screen
  // that opened the character. Refused at the door, before anything is stored.
  const markup = '<img src=x onerror=alert(1)>';
  const before = (await api('GET', `/characters?campaign_id=${campaignId}`)).body.characters.length;
  const badPct = await api('POST', '/characters', { ...joinable('Markup pct'),
    skills: [{ name: 'Literacy', category: 'Class', type: 'occ', pct: markup, per_level: 5 }] });
  check('a skill percentage that is not a number is refused',
    badPct.status === 400 && /pct must be a number/.test(badPct.body?.error || ''), badPct.body);
  const badAttr = await api('POST', '/characters', { ...joinable('Markup attribute'),
    attributes: { ...attrs, PB: markup } });
  check('and so is an attribute that is not one',
    badAttr.status === 400 && /attribute PB must be a number/.test(badAttr.body?.error || ''), badAttr.body);
  const after = (await api('GET', `/characters?campaign_id=${campaignId}`)).body.characters.length;
  check('and neither left a character behind', after === before, `${before} -> ${after}`);

  // Creating a character bounds what it stores, with the PATCH's caps for the
  // same fields (auth.js TEXT_MAX.section) and a count on the item list, each
  // one a 413 before anything is written. A normal create is proved above
  // (`and so may the GM`), with a bio and an empty item list.
  const TEXT_MAX_SECTION = TEXT_MAX.section;
  const big = 'x'.repeat(TEXT_MAX_SECTION + 1);
  const oversized = [
    ['bio', { bio: { story: big } }],
    ['notes', { notes: big }],
    ['combat', { combat: { note: big } }],
    ['saves', { saves: { note: big } }],
    ['skills', { skills: [{ name: big }] }],
    ['powers', { powers: [{ name: big }] }],
    ['abilities', { abilities: [big] }],
    ['attributes', { attributes: { IQ: big } }],
    ['second_form', { second_form: { note: big } }],
    ['armor', { armor: [{ name: big }] }],
    ['items, by count', { items: Array.from({ length: CREATE_ITEMS_MAX + 1 }, (_, i) => ({ custom_name: `Pebble ${i}` })) }],
    ['items, by size', { items: [{ custom_name: 'Diary', notes: big }] }],
  ];
  for (const [field, extra] of oversized) {
    const res = await api('POST', '/characters', { ...joinable(`Oversized ${field}`), ...extra });
    check(`a create with an oversized ${field} is refused with 413`,
      res.status === 413 && /too (long|many)/.test(res.body?.error || ''), `${res.status} ${JSON.stringify(res.body).slice(0, 160)}`);
  }
  const atCap = await api('POST', '/characters', { ...joinable('Full pack'),
    notes: 'x'.repeat(TEXT_MAX_SECTION),
    items: Array.from({ length: CREATE_ITEMS_MAX }, (_, i) => ({ custom_name: `Pebble ${i}` })) });
  check(`and one at the limits (${CREATE_ITEMS_MAX} items) is kept`, atCap.status === 201, `${atCap.status} ${JSON.stringify(atCap.body).slice(0, 160)}`);
  const afterBig = (await api('GET', `/characters?campaign_id=${campaignId}`)).body.characters.length;
  check('and no refused create left a character behind', afterBig === after + 1, `${after} -> ${afterBig}`);
  if (atCap.body?.id) await api('DELETE', `/characters/${atCap.body.id}`);

  // Back to open, so nothing downstream inherits the closed state.
  await api('PATCH', `/campaigns/${campaignId}`, { open: true });

  // ── the GM's pages, and the pictures shown from them (migration 078) ──
  //
  // THE RULE THIS PROVES: an entry is the GM's for as long as it exists, and an
  // image does not exist for a player until it is revealed. Both are checked as
  // somebody else - player2@example.com joined above and is a member, not the
  // GM - because a permission exercised only as the GM proves nothing.
  const entry = await api('POST', `/campaigns/${campaignId}/entries`,
    { title: 'Port Ferris', kind: 'place', body: 'The harbourmaster is on the take.' });
  check('the GM can write a setting page', entry.status === 201, JSON.stringify(entry.body).slice(0, 200));
  const entryId = entry.body.entry?.id;

  const asMember = await apiAs('player2@example.com', 'GET', `/campaigns/${campaignId}/entries`);
  check('a member cannot read the GM\'s pages at all', asMember.status === 403, asMember.status);
  const onePage = await apiAs('player2@example.com', 'GET', `/campaigns/${campaignId}/entries/${entryId}`);
  check('nor one of them by id', onePage.status === 403, onePage.status);

  // A 1x1 PNG, raw body - the shape the endpoint takes. api() sends JSON, so
  // this one goes through fetch directly.
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  const upRes = await fetch(BASE + `/campaigns/${campaignId}/entries/${entryId}/images?caption=The%20east%20docks`,
    { method: 'POST', headers: { 'Content-Type': 'image/png' }, body: png });
  const up = { status: upRes.status, body: await upRes.json().catch(() => ({})) };
  // 201 and nothing else. wrangler.jsonc binds MEDIA for this server, so a 501
  // here is a lost binding. It used to pass, and took the checks below with it.
  // They always run now, and the ones that expect an absence also ask for
  // `imageId`, because a picture that was never uploaded is absent too.
  const imageId = up.body.image?.id;
  check('a picture uploads to the page', up.status === 201 && !!imageId,
    up.status + ' ' + JSON.stringify(up.body).slice(0, 200));

  {
    check('and arrives unrevealed', up.body.image?.revealed_at === null, up.body.image?.revealed_at);

    const hidden = await apiAs('player2@example.com', 'GET', `/campaigns/${campaignId}/images/${imageId}`);
    // 404 rather than 403 on purpose: a refusal that says "not for you" tells a
    // player the picture exists and is being held back.
    check('a member cannot fetch an unrevealed picture, and is not told it exists',
      !!imageId && hidden.status === 404, hidden.status);
    const gmSees = await fetch(BASE + `/campaigns/${campaignId}/images/${imageId}`);
    check('while the GM can', gmSees.status === 200 && (gmSees.headers.get('content-type') || '').startsWith('image/'),
      gmSees.status + ' ' + gmSees.headers.get('content-type'));
    const emptyList = await apiAs('player2@example.com', 'GET', `/campaigns/${campaignId}/handouts`);
    check('and it is in no handout list yet', !!imageId && emptyList.body.handouts?.length === 0,
      JSON.stringify(emptyList.body).slice(0, 120));

    const revealed = await api('PATCH', `/campaigns/${campaignId}/images/${imageId}`, { revealed: true });
    check('the GM reveals it', revealed.status === 200 && !!revealed.body.image?.revealed_at,
      JSON.stringify(revealed.body).slice(0, 160));
    const shownAt = revealed.body.image?.revealed_at;

    const nowSees = await apiAs('player2@example.com', 'GET', `/campaigns/${campaignId}/images/${imageId}`);
    check('now the member can fetch it', nowSees.status === 200, nowSees.status);
    const list = await apiAs('player2@example.com', 'GET', `/campaigns/${campaignId}/handouts`);
    const handout = (list.body.handouts || [])[0];
    check('and it is in their handouts, with its caption',
      handout?.id === imageId && handout?.caption === 'The east docks', JSON.stringify(handout));
    // The page behind it is the GM's. A handout carries no title, no body, and
    // not even the id of the entry it came from.
    check('carrying nothing of the page behind it',
      handout && !('title' in handout) && !('body' in handout) && !('entry_id' in handout),
      Object.keys(handout || {}).join(', '));

    const again = await api('PATCH', `/campaigns/${campaignId}/images/${imageId}`, { revealed: true });
    check('revealing twice does not move the moment they first saw it',
      !!shownAt && again.body.image?.revealed_at === shownAt, again.body.image?.revealed_at + ' vs ' + shownAt);

    const hiddenAgain = await api('PATCH', `/campaigns/${campaignId}/images/${imageId}`, { revealed: false });
    check('and it can be taken back', hiddenAgain.body.image?.revealed_at === null,
      hiddenAgain.body.image?.revealed_at);
    const goneAgain = await apiAs('player2@example.com', 'GET', `/campaigns/${campaignId}/images/${imageId}`);
    check('after which the member cannot see it again', !!imageId && goneAgain.status === 404, goneAgain.status);
  }

  const memberWrite = await apiAs('player2@example.com', 'POST', `/campaigns/${campaignId}/entries`,
    { title: 'A page of my own' });
  check('a member cannot write a setting page', memberWrite.status === 403, memberWrite.status);

  // Two halves, asked separately. The route's count comes from a SELECT made
  // before anything is deleted, and its 404 afterwards comes from the D1 row,
  // which cascades with the page. Neither can see an object left in the bucket,
  // so the bucket is read directly, before the delete as well as after: a wrong
  // key or bucket name would also read as "gone".
  const keyed = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command',
    `"SELECT r2_key FROM campaign_images WHERE entry_id = ${Number(entryId)}"`]);
  const r2Key = (keyed.stdout || '').match(/"r2_key":\s*"([^"]+)"/)?.[1];
  const inBucket = () => {
    if (!r2Key) return 'no key';
    const r = wrangler(['r2', 'object', 'get', `nates-workshop-media/${r2Key}`, '--local', '--persist-to', state,
      '--file', join(state, 'picture-read-back.png')]);
    if (r.status === 0) return 'there';
    return /key does not exist/i.test((r.stderr || '') + (r.stdout || '')) ? 'gone' : cleanErr(r.stderr || r.stdout);
  };
  const objectBefore = inBucket();
  check('the picture is an object in the bucket before its page is deleted', objectBefore === 'there', objectBefore);

  const gone = await api('DELETE', `/campaigns/${campaignId}/entries/${entryId}`);
  check('the GM deletes the page, and its pictures go with it',
    gone.status === 200 && gone.body.images_deleted === 1, JSON.stringify(gone.body));
  const picGone = await api('GET', `/campaigns/${campaignId}/images/${imageId}`);
  check('after which the picture answers as missing, to the GM too', !!imageId && picGone.status === 404, picGone.status);
  const objectAfter = inBucket();
  check('and its object is gone from the bucket', objectAfter === 'gone', objectAfter);
}
}
