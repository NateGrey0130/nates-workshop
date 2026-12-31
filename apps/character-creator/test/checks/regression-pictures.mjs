// An NPC's portrait, and deleting one picture.
//
// Part of regression.mjs step [4/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

import { join } from 'node:path';
import { writeFileSync } from 'node:fs';

export async function pictureChecks({ check, apiAs, wrangler, cleanErr, state, BASE, cls, attrs }) {
// ── an NPC's portrait, and deleting one picture ─────────────────────────────
// The two routes that keep bytes in R2 one object at a time. Every success is
// read back twice: the row through a route, and the object from the bucket
// itself, because each route swallows a failed bucket delete and answers ok.
{
  const gm = 'portrait-gm@example.com';
  const player = 'portrait-player@example.com';
  const outsider = 'portrait-outsider@example.com';
  const made = await apiAs(gm, 'POST', '/campaigns', { name: 'Portrait Table', system: cls.system, open: true });
  const made2 = await apiAs(gm, 'POST', '/campaigns', { name: 'Portrait Table Next Door', system: cls.system });
  const cid = Number(made.body.campaign?.id);
  const nextDoor = Number(made2.body.campaign?.id);
  const at = `/campaigns/${cid}`;
  const pc = await apiAs(player, 'POST', '/characters', {
    campaign_id: cid, name: 'Portrait Player', class_id: cls.id,
    attributes: attrs, skills: [], abilities: [], bio: { alignment: 'Principled' },
  });
  const npc = await apiAs(gm, 'POST', `${at}/npcs`, { name: 'Lockkeeper Brannic' });
  const theirs = await apiAs(gm, 'POST', `/campaigns/${nextDoor}/npcs`, { name: 'Next Door Brannic' });
  const page = await apiAs(gm, 'POST', `${at}/entries`, { title: 'The Lock' });
  const npcId = npc.body.npc?.id;
  const theirsId = theirs.body.npc?.id;
  check('a campaign with a player, a dossier and a page, and a dossier in another campaign, for the picture checks',
    made.status === 201 && made2.status === 201 && pc.status === 201 && page.status === 201 && !!npcId && !!theirsId,
    JSON.stringify([made.status, made2.status, pc.status, npc.status, theirs.status, page.status]));

  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64');
  // Raw bodies: apiAs() sends JSON.
  const send = async (who, path, type, body) => {
    const r = await fetch(BASE + path,
      { method: 'POST', headers: { 'Content-Type': type, 'Cf-Access-Authenticated-User-Email': who }, body });
    return { status: r.status, body: await r.json().catch(() => ({})) };
  };
  const portrait = `${at}/npcs/${npcId}/portrait`;
  const recorded = async () => (await apiAs(gm, 'GET', `${at}/npcs/${npcId}`)).body.npc?.portrait_key;
  const inBucket = (key) => {
    if (!key) return 'no key';
    const r = wrangler(['r2', 'object', 'get', `nates-workshop-media/${key}`, '--local', '--persist-to', state,
      '--file', join(state, 'portrait-read-back.png')]);
    if (r.status === 0) return 'there';
    return /key does not exist/i.test((r.stderr || '') + (r.stdout || '')) ? 'gone' : cleanErr(r.stderr || r.stdout);
  };
  const said = (r) => `${r.status} ${JSON.stringify(r.body).slice(0, 160)}`;

  const none = await apiAs(player, 'GET', portrait);
  check('an NPC with no portrait answers 404 "No portrait"',
    none.status === 404 && none.body.error === 'No portrait', said(none));

  // A dossier belongs to the table: any member may write one, its portrait too.
  const first = await send(player, portrait, 'image/png', png);
  const firstKey = first.body.portrait_key;
  const firstRow = await recorded();
  check('a member uploads a portrait, and the dossier records its key',
    first.status === 200 && !!firstKey && firstRow === firstKey, `${said(first)}, recorded ${firstRow}`);
  const firstThere = inBucket(firstKey);
  check('and it is an object in the bucket', firstThere === 'there', firstThere);

  // One byte more than the first, so the read-back below can only be this one.
  const second = Buffer.concat([png, Buffer.from([0])]);
  const again = await send(gm, portrait, 'image/png', second);
  const key = again.body.portrait_key;
  const secondRow = await recorded();
  check('a second upload replaces the key',
    again.status === 200 && !!key && key !== firstKey && secondRow === key, `${said(again)}, recorded ${secondRow}`);
  const firstAfter = inBucket(firstKey);
  check('and the first object is gone from the bucket', firstAfter === 'gone', firstAfter);

  const text = await send(gm, portrait, 'text/plain', 'not a picture');
  check('a portrait that is not an image is refused with 415', text.status === 415, said(text));
  const empty = await send(gm, portrait, 'image/png', Buffer.alloc(0));
  check('an empty portrait is refused with 400',
    empty.status === 400 && empty.body.error === 'Empty upload', said(empty));
  const big = await send(gm, portrait, 'image/png', Buffer.alloc(5 * 1024 * 1024 + 1));
  check('a portrait one byte over 5MB is refused with 413', big.status === 413, said(big));
  const crossed = await send(gm, `${at}/npcs/${theirsId}/portrait`, 'image/png', png);
  check('an NPC of another campaign is not found, even by the G.M. of both',
    crossed.status === 404 && crossed.body.error === 'NPC not found', said(crossed));
  const barred = await send(outsider, portrait, 'image/png', png);
  check('and someone outside the campaign cannot upload one', barred.status === 403, said(barred));
  const barredDelete = await apiAs(outsider, 'DELETE', portrait);
  check('nor delete it', barredDelete.status === 403, said(barredDelete));
  const kept = await recorded();
  check('and none of those refusals changed the portrait', !!key && kept === key, `${kept} vs ${key}`);

  const seen = await fetch(BASE + portrait, { headers: { 'Cf-Access-Authenticated-User-Email': player } });
  const bytes = Buffer.from(await seen.arrayBuffer());
  check('a member reads back the same bytes and content type',
    seen.status === 200 && seen.headers.get('content-type') === 'image/png' && bytes.equals(second),
    `${seen.status} ${seen.headers.get('content-type')} ${bytes.length} bytes of ${second.length}`);
  const unseen = await apiAs(outsider, 'GET', portrait);
  check('someone outside the campaign cannot read it', unseen.status === 403, said(unseen));

  const removed = await apiAs(player, 'DELETE', portrait);
  const afterRemoval = await apiAs(player, 'GET', portrait);
  check('a member deletes the portrait, and it then answers 404 "No portrait"',
    removed.status === 200 && removed.body.ok === true
      && afterRemoval.status === 404 && afterRemoval.body.error === 'No portrait',
    `${said(removed)}, then ${said(afterRemoval)}`);
  const secondAfter = inBucket(key);
  check('and its object is gone from the bucket', secondAfter === 'gone', secondAfter);
  const twice = await apiAs(player, 'DELETE', portrait);
  check('deleting it a second time is still ok', twice.status === 200 && twice.body.ok === true, said(twice));

  // One picture, deleted by itself. The other way a picture goes is with its
  // page, which the setting-page checks below cover.
  const up = await send(gm, `${at}/entries/${page.body.entry?.id}/images`, 'image/png', png);
  const picId = up.body.image?.id;
  const pic = `${at}/images/${picId}`;
  const keyed = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--json', '--command',
    `"SELECT r2_key FROM campaign_images WHERE id = ${Number(picId)}"`]);
  const picKey = (keyed.stdout || '').match(/"r2_key":\s*"([^"]+)"/)?.[1];
  const picBefore = inBucket(picKey);
  check('a picture on a page, in the bucket, to delete by itself', up.status === 201 && !!picId && picBefore === 'there',
    `${said(up)}, ${picBefore}`);
  const notTheirs = await apiAs(player, 'DELETE', pic);
  const stillThere = await fetch(BASE + pic, { headers: { 'Cf-Access-Authenticated-User-Email': gm } });
  check('a player cannot delete it, and it is still served to the G.M.',
    notTheirs.status === 403 && stillThere.status === 200, `${said(notTheirs)}, then ${stillThere.status}`);
  const unknown = await apiAs(gm, 'DELETE', `${at}/images/999999999`);
  check('deleting a picture that does not exist answers 404 "Image not found"',
    unknown.status === 404 && unknown.body.error === 'Image not found', said(unknown));
  const dropped = await apiAs(gm, 'DELETE', pic);
  const picGone = await apiAs(gm, 'GET', pic);
  check('the G.M. deletes it, and it then answers 404 "Image not found"',
    dropped.status === 200 && dropped.body.ok === true
      && picGone.status === 404 && picGone.body.error === 'Image not found',
    `${said(dropped)}, then ${said(picGone)}`);
  const picAfter = inBucket(picKey);
  check('and that picture\'s object is gone from the bucket', picAfter === 'gone', picAfter);

  // Nothing here is read again. The rows go, and their children by cascade.
  const cleanup = join(state, 'portrait-cleanup.sql');
  writeFileSync(cleanup, `DELETE FROM campaigns WHERE id IN (${cid}, ${nextDoor});`, 'utf8');
  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--file', cleanup]);
  const left = await apiAs(gm, 'GET', '/campaigns');
  const pcsLeft = await apiAs(player, 'GET', '/characters?mine=1');
  check('the picture fixture is cleaned up',
    cleaned.status === 0 && left.status === 200
      && !(left.body.campaigns || []).some((c) => [cid, nextDoor].includes(c.id)) && pcsLeft.body.total === 0,
    cleanErr(cleaned.stderr || ''));
}
}
