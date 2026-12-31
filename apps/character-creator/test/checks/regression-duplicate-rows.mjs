// The two answers to a suggested duplicate, and the redirect a merge leaves.
//
// Part of regression.mjs step [4/7], which calls it and hands it what it reads.
// Not run on its own: it needs the database and the server that suite built.

export async function duplicateRowChecks({ check, api, apiAs, wrangler, cleanErr, state }) {
// ── the two answers to a suggested duplicate, and the redirect a merge leaves ─
// Two psionic rows whose names differ by a hyphen: suggested, dismissed,
// restored, then merged, and the redirect that merge filed is listed and
// removed. Psionics are keyed by name, so the merge files exactly one.
{
  const player = (method, path, body) => apiAs('player2@example.com', method, path, body);
  const A = 'Regression Twin Lantern', B = 'Regression Twin-Lantern';
  const DUPES = '/catalogs/duplicates?catalog=psionics', REDIRECTS = '/catalogs/redirects?catalog=psionics';
  const keep = await api('POST', '/catalogs/rows?catalog=psionics', { name: A, category: 'Sensitive', isp: 4 });
  const lose = await api('POST', '/catalogs/rows?catalog=psionics', { name: B, category: 'Sensitive', isp: 4 });
  check('two rows with nearly one name are added', keep.status === 201 && lose.status === 201, { keep, lose });
  const suggested = async () => {
    const res = await api('GET', DUPES);
    return res.status === 200 ? (res.body.pairs || []).filter((p) => JSON.stringify(p).includes(B)).length : `HTTP ${res.status}`;
  };
  const first = await suggested();
  check('and are suggested as a pair', first === 1, first);

  const pair = { key_a: A, key_b: B, note: 'regression' };
  const self = await api('POST', DUPES + '&dismiss=1', { key_a: A, key_b: A });
  check('a row dismissed against itself is refused', self.status === 400 && /not a pair with itself/.test(self.body.error || ''), self);
  const playerNo = await player('POST', DUPES + '&dismiss=1', pair);
  const stillThere = await suggested();
  check('and a player cannot dismiss a pair', playerNo.status === 403 && stillThere === 1, { playerNo, stillThere });
  const dismissed = await api('POST', DUPES + '&dismiss=1', pair);
  const afterDismiss = await suggested();
  check('a dismissed pair is no longer suggested', dismissed.status === 200 && afterDismiss === 0, { dismissed, afterDismiss });
  const playerBack = await player('POST', DUPES + '&restore=1', pair);
  const stillGone = await suggested();
  check('a player cannot restore it', playerBack.status === 403 && stillGone === 0, { playerBack, stillGone });
  const restored = await api('POST', DUPES + '&restore=1', pair);
  const afterRestore = await suggested();
  check('and restoring it brings the suggestion back',
    restored.status === 200 && restored.body.removed === 1 && afterRestore === 1, { restored, afterRestore });

  const merged = await api('POST', DUPES, { keep_id: keep.body.id, remove_id: lose.body.id });
  const filed = async () => ((await api('GET', REDIRECTS)).body.redirects || []).filter((r) => r.from_key === B);
  const found = await filed();
  check('the redirect list has the one the merge filed, naming the row it leads to',
    merged.status === 200 && found.length === 1 && found[0].reason === 'merge'
      && found[0].to_id === keep.body.id && found[0].target_name === A, { merged: merged.status, found });
  const playerList = await player('GET', REDIRECTS);
  check('a player cannot read the redirects', playerList.status === 403 && !playerList.body.redirects, playerList.status);
  const one = REDIRECTS + '&id=' + found[0]?.id;
  const playerDrop = await player('DELETE', one);
  check('nor remove one', playerDrop.status === 403 && (await filed()).length === 1, playerDrop);
  const notNumber = await api('DELETE', REDIRECTS + '&id=lantern');
  check('an id that is not a number is refused', notNumber.status === 400 && /numeric id/.test(notNumber.body.error || ''), notNumber);
  const dropped = await api('DELETE', one);
  const afterDrop = await filed();
  check('removing a redirect takes it off the list', dropped.status === 200 && afterDrop.length === 0, { dropped, afterDrop });
  const again = await api('DELETE', one);
  check('and removing it a second time is a 404', again.status === 404 && again.body.error === 'No redirect with that id', again);

  const cleaned = wrangler(['d1', 'execute', 'DB', '--local', '--persist-to', state, '--command',
    `"DELETE FROM catalog_redirects WHERE from_key = '${B}'; DELETE FROM catalog_pair_dismissals WHERE key_a IN ('${A}', '${B}'); DELETE FROM psionic_powers WHERE name IN ('${A}', '${B}')"`]);
  check('the twin rows are removed again', cleaned.status === 0, cleanErr(cleaned.stderr || ''));
}
}
