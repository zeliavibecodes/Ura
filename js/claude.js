/* Only used when Ura runs inside Claude (see tools/claude.py). Claude writes the readings,
   and your entries are kept in the private storage that belongs to your account. */
const useClaude = (name) => Promise.resolve(window.claude?.use(name)).catch(() => null);

async function askClaude(prompt) {
  const sample = await useClaude('sample');
  if (!sample) throw { code: 'off' };
  let r;
  try {
    r = await sample(prompt, { cache: false });
  } catch (e) {
    throw { code: { rate_limited: 'limit', not_granted: 'denied' }[e?.code] || 'claude' };
  }
  if (!r?.text || r.truncated) throw { code: 'claude' };
  return r.text.trim();
}

let account = 'wait',
  accountOpen = null;
function openAccount() {
  accountOpen ??= (async () => {
    const [db, user] = await Promise.all([useClaude('db'), useClaude('user')]);
    const id = db && user && (await user.id());
    if (!id) throw new Error('Your Claude account could not be reached, so your entries are only on this device for now.');
    const root = 'data/users/' + id;
    return (n) => db.collection(n === 'draws' ? root : root + '/lists/' + n);
  })().catch((e) => {
    accountOpen = null;
    throw e;
  });
  return accountOpen;
}
const plain = (v) => JSON.parse(JSON.stringify(v));

/* Same rules as the Gist sync: read everything, merge, then write only what differs. */
let accountBusy = null,
  accountAgain = false,
  accountSoon;
function accountSyncSoon() {
  clearTimeout(accountSoon);
  accountSoon = setTimeout(() => accountSync().catch(() => {}), 600);
}
function accountSync() {
  if (accountBusy) {
    accountAgain = true;
    return accountBusy;
  }
  accountBusy = (async () => {
    const col = await openAccount(),
      far = {};
    let stale = false;
    const read = async (n) => {
      const snap = await col(n).get();
      stale ||= !!snap.metadata?.fromCache;
      return Object.fromEntries(snap.docs.map((d) => [d.id, plain(d.data())]));
    };
    for (const n of LISTS) far[n] = await read(n);
    const kept = await read('kept');
    far.gone = JSON.parse(kept.gone?.json || '{}');
    far.life = kept.life?.life || '';
    far.lifeEdited = kept.life?.lifeEdited || 0;

    const m = merge(S, far),
      changed = !same(m, notes());
    if (changed) take(m);
    const mine = { profile: store.get('oracle-profile'), edited: store.get('oracle-profile-edited') || 0 };
    if (kept.profile && kept.profile.edited > mine.edited) {
      store.set('oracle-profile', normalizeProfile(kept.profile.profile));
      store.set('oracle-profile-edited', kept.profile.edited);
    }
    /* what came from this device's own cache may be old: show it, but never write over the account with it */
    if (stale) throw new Error('You are offline, so your entries are only on this device for now.');

    for (const n of LISTS) {
      for (const [id, v] of Object.entries(m[n])) if (!same(v, far[n][id])) await col(n).doc(id).set(plain(v));
      for (const id of Object.keys(far[n])) if (!m[n][id]) await col(n).doc(id).delete();
    }
    if (!same(m.gone, far.gone)) await col('kept').doc('gone').set({ json: JSON.stringify(m.gone) });
    if (m.lifeEdited > far.lifeEdited) await col('kept').doc('life').set({ life: m.life, lifeEdited: m.lifeEdited });
    if (mine.profile && mine.edited > (kept.profile?.edited || 0)) await col('kept').doc('profile').set(plain(mine));
    account = 'on';
    if (changed && typeof refresh === 'function') refresh();
  })()
    .catch((e) => {
      account = 'off';
      throw e;
    })
    .finally(() => {
      accountBusy = null;
      if (accountAgain) {
        accountAgain = false;
        accountSyncSoon();
      }
    });
  return accountBusy;
}
async function saveFileInClaude() {
  const d = await useClaude('downloads');
  if (!d) return toast('Files cannot be saved here. Your entries are still in your Claude account.');
  try {
    await d.save({ filename: 'Ura private.json', data: exportFile() });
  } catch (e) {}
}
