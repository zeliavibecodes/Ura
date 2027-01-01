/* What you write is kept on this device, and in your own GitHub Gist once you connect it.
   Inside Claude it is kept in your account instead (js/claude.js). */
const IN_CLAUDE = typeof window !== 'undefined' && !!window.URA_IN_CLAUDE;
const mem = {}; // the page inside Claude may not be allowed to keep anything on the device
const store = {
  get(k) {
    if (k in mem) return mem[k];
    try {
      return JSON.parse(localStorage.getItem('ura-' + k));
    } catch (e) {
      return null;
    }
  },
  set(k, v) {
    if (IN_CLAUDE) mem[k] = v;
    try {
      localStorage.setItem('ura-' + k, JSON.stringify(v));
      return true;
    } catch (e) {
      return IN_CLAUDE;
    }
  },
};


// Richer daily context lives on this device, separate from the synced notes.
// It is exported only in a user-initiated private backup.
const PROFILE_FIELDS = {
  identity: { label: 'Who I am', hint: 'Temperament, values, contradictions and interests.', limit: 650 },
  world: { label: 'My world', hint: 'The people, places and activities that matter to your everyday life.', limit: 650 },
  rhythms: { label: 'My rhythms', hint: 'Your ordinary week, energy, routines and limits.', limit: 600 },
  current: { label: 'What matters now', hint: 'Your present projects, intentions and open questions. Update this as life changes.', limit: 800 },
  preferences: { label: 'Reading preferences', hint: 'What you want from a reading and what to leave out.', limit: 400 },
};
function normalizeProfile(raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  return Object.fromEntries(Object.entries(PROFILE_FIELDS).map(([key, { limit }]) =>
    [key, typeof source[key] === 'string' ? source[key].trim().slice(0, limit) : '']));
}
function getOracleProfile() { return normalizeProfile(store.get('oracle-profile')); }
function saveOracleProfile(profile) {
  store.set('oracle-profile-edited', Date.now());
  const ok = store.set('oracle-profile', normalizeProfile(profile));
  if (IN_CLAUDE) accountSyncSoon();
  return ok;
}
function readProfileFile(text) {
  let data;
  try { data = JSON.parse(text); } catch {}
  if (data?.app !== 'ura-profile' || data.version !== 1 || !data.profile || typeof data.profile !== 'object' ||
      Array.isArray(data.profile) || !Object.keys(PROFILE_FIELDS).some(k => typeof data.profile[k] === 'string'))
    throw new Error('Choose a Ura personal grimoire JSON file.');
  return normalizeProfile(data.profile);
}

/* S holds your entries by list, then by id. `edited` decides which version is newer. */
const LISTS = ['draws', 'rites', 'days', 'chapters', 'sigils', 'oracles'];
const S = { gone: store.get('gone') || {}, life: '', lifeEdited: 0 };
for (const n of LISTS) S[n] = store.get(n) || {};
Object.assign(S, store.get('life') || {});

// A reaction to the writing and a report of the forecast are different things.
// Record both independently; old yes/part/no notes do not establish an event.
const WATCH_OUTCOME = { yes: 'happened', part: 'partly happened', no: 'did not happen', unsure: 'not sure' };
const RESONANCE = { yes: 'felt relevant', part: 'partly relevant', no: 'not relevant' };
const validResonance = v => Object.hasOwn(RESONANCE, v);
const validWatchOutcome = v => Object.hasOwn(WATCH_OUTCOME, v);
function dayHasNote(note) {
  return !!note && (validResonance(note.v) || validWatchOutcome(note.watchOutcome) || (typeof note.line === 'string' && !!note.line.trim()));
}
function dayNoteLabel(note) {
  if (Number.isFinite(note.oracleRevealedAt)) {
    return [validWatchOutcome(note.watchOutcome) ? WATCH_OUTCOME[note.watchOutcome] : '',
      validResonance(note.v) ? RESONANCE[note.v] : ''].filter(Boolean).join(' · ') || 'note';
  }
  return validResonance(note.v) ? { yes: 'rated true', part: 'rated partly true', no: 'rated not true' }[note.v] : 'note';
}
function reflectionMatches(note, reading) {
  return !!note && !!reading && note.said === reading.headline && note.watch === reading.watch &&
    Number.isFinite(reading.revealedAt) && note.oracleRevealedAt === reading.revealedAt;
}
function reflectionOutcome(note, reading) {
  return reflectionMatches(note, reading) && validWatchOutcome(note.watchOutcome) ? note.watchOutcome : '';
}
function reflectionStats(state, before) {
  const totals = { yes: 0, part: 0, no: 0, unsure: 0, unrated: 0 };
  for (const [date, reading] of Object.entries(state.oracles || {})) {
    // Do not include today's still-unfolding forecast or future dates.
    if (date >= before) continue;
    totals[reflectionOutcome(state.days?.[date], reading) || 'unrated']++;
  }
  return totals;
}
function reflectionEntry(previous, date, reading, fallback, v, outcome, line) {
  const e = previous || {};
  const said = e.said || reading?.headline || fallback;
  const watch = e.watch || (reading?.headline === said ? reading.watch : '');
  const anchor = e.oracleRevealedAt ?? (reading?.headline === said && reading?.watch === watch ? reading.revealedAt : undefined);
  const result = { ...e, date, v: validResonance(v) ? v : '', line: String(line || '').trim().slice(0, 280), said };
  if (watch) result.watch = watch;
  if (Number.isFinite(anchor)) result.oracleRevealedAt = anchor;
  // Preserve a snapshot of the rated observation, even if another reveal wins
  // an offline sync conflict. Only the matching reading is counted in stats.
  if (watch && Number.isFinite(anchor)) result.watchOutcome = validWatchOutcome(outcome) ? outcome : '';
  return result;
}

/* the GitHub key, the relay address and the secret word never leave this device */
const SET = store.get('settings') || {};
const saveSet = () => store.set('settings', SET);

function keepAll() {
  let ok = true;
  for (const n of [...LISTS, 'gone']) ok = store.set(n, S[n]) && ok;
  ok = store.set('life', { life: S.life, lifeEdited: S.lifeEdited }) && ok;
  if (!ok) toast('This device is full, so the last change was not saved.');
}
function put(n, id, v) {
  if (v) {
    S[n][id] = { ...v, edited: Date.now() };
    delete S.gone[n + '/' + id];
  } else {
    delete S[n][id];
    S.gone[n + '/' + id] = Date.now();
  }
  keepAll();
  syncSoon();
}
function setLife(t) {
  S.life = t;
  S.lifeEdited = Date.now();
  keepAll();
  syncSoon();
}

/* ---------- two copies become one: the newest version of each entry wins, and removals count ---------- */
function merge(a, b) {
  const out = { gone: { ...(a.gone || {}) } };
  for (const [k, t] of Object.entries(b.gone || {})) out.gone[k] = Math.max(out.gone[k] || 0, t);
  for (const n of LISTS) {
    out[n] = { ...(a[n] || {}) };
    for (const [id, e] of Object.entries(b[n] || {})) {
      const old = out[n][id];
      // Daily readings are records of a reveal, not editable notes. If two
      // devices reveal offline, keep the earlier reveal consistently. The one
      // different reading she may ask for each day replaces the first.
      if (!old || (n === 'oracles' && !!e.first !== !!old.first ? !!e.first : n === 'oracles'
        ? (e.revealedAt || e.edited || Infinity) < (old.revealedAt || old.edited || Infinity) ||
          ((e.revealedAt || e.edited) === (old.revealedAt || old.edited) && JSON.stringify(sorted(e)) < JSON.stringify(sorted(old)))
        : (e.edited || 0) > (old.edited || 0))) out[n][id] = e;
    }
    for (const id of Object.keys(out[n])) {
      const k = n + '/' + id;
      if (!out.gone[k]) continue;
      if (out.gone[k] >= (out[n][id].edited || 0)) delete out[n][id];
      else delete out.gone[k];
    }
  }
  const newer = (b.lifeEdited || 0) > (a.lifeEdited || 0) ? b : a;
  out.life = newer.life || '';
  out.lifeEdited = newer.lifeEdited || 0;
  return out;
}
const sorted = (v) =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(
        Object.keys(v)
          .sort()
          .map((k) => [k, sorted(v[k])]),
      )
    : v;
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
const notes = () => merge(S, {});
function take(m) {
  Object.assign(S, m);
  keepAll();
}

/* ---------- your GitHub Gist ---------- */
const NOTES = 'ura-notes.json',
  ALM = 'ura-almanac.json',
  ORACLES = 'ura-oracles.json';
// Older Ura clients rewrite the notes file without unknown fields. Keep the
// new immutable readings in their own Gist file, while including them in backups.
const withoutOracles = ({ oracles, ...rest }) => rest;
async function gh(method, path, body) {
  let r;
  try {
    r = await fetch('https://api.github.com' + path, {
      method,
      cache: 'no-store',
      headers: { Authorization: 'Bearer ' + SET.gh, Accept: 'application/vnd.github+json' },
      body: body && JSON.stringify(body),
    });
  } catch (e) {
    throw new Error('GitHub could not be reached. Check your connection and try again.');
  }
  if (r.status === 401)
    throw new Error('GitHub did not accept this key. Check that it is complete and has not expired.');
  if (r.status === 403 || r.status === 404)
    throw new Error('This key is not allowed to use Gists. Tick “gist” when you create it.');
  if (!r.ok) throw new Error('GitHub returned an error (' + r.status + '). Try again in a moment.');
  return r.json();
}
async function fileOf(g, name) {
  const f = g.files[name];
  if (!f) return null;
  if (!f.truncated) return JSON.parse(f.content);
  const r = await fetch(f.raw_url);
  if (!r.ok) throw new Error('GitHub returned an error (' + r.status + '). Try again in a moment.');
  return r.json();
}
const asFile = (v) => ({ content: JSON.stringify(v) });

let busy = null,
  again = false,
  soon;
function syncSoon() {
  if (IN_CLAUDE) return accountSyncSoon();
  if (SET.gist) {
    clearTimeout(soon);
    soon = setTimeout(() => sync().catch(() => {}), 2500);
  }
}
function sync() {
  if (IN_CLAUDE) return accountSync();
  if (!SET.gist || !navigator.onLine) return Promise.resolve();
  if (busy) {
    again = true;
    return busy;
  }
  busy = (async () => {
    const g = await gh('GET', '/gists/' + SET.gist),
      files = {};
    const far = await fileOf(g, NOTES),
      farOracles = await fileOf(g, ORACLES),
      m = merge(S, { ...(far || {}), oracles: farOracles || far?.oracles || {} }),
      changed = !same(m, notes());
    if (changed) take(m);
    if (!far || !same(withoutOracles(m), withoutOracles(merge(far, {}))))
      files[NOTES] = asFile(withoutOracles(m));
    if (!same(m.oracles, farOracles || {})) files[ORACLES] = asFile(m.oracles);
    const alm = await fileOf(g, ALM);
    if (alm && (alm.made || 0) > (ALMANAC?.made || 0)) store.set('almanac', alm);
    else if (ALMANAC && (ALMANAC.made || 0) > (alm?.made || 0)) files[ALM] = asFile(ALMANAC);
    if (Object.keys(files).length) await gh('PATCH', '/gists/' + SET.gist, { files });
    SET.last = Date.now();
    saveSet();
    if (changed && typeof refresh === 'function') refresh();
  })().finally(() => {
    busy = null;
    if (again) {
      again = false;
      syncSoon();
    }
  });
  return busy;
}
/* finds the Gist Ura made before, or makes one */
async function connect(key) {
  const old = { gh: SET.gh, gist: SET.gist };
  SET.gh = key;
  try {
    const list = await gh('GET', '/gists?per_page=100');
    const g =
      list.find((x) => x.files?.[NOTES]) ||
      (await gh('POST', '/gists', {
        description: 'Ura',
        public: false,
        files: {
          [NOTES]: asFile(withoutOracles(notes())),
          ...(Object.keys(S.oracles).length ? { [ORACLES]: asFile(S.oracles) } : {}),
          ...(ALMANAC ? { [ALM]: asFile(ALMANAC) } : {}),
        },
      }));
    SET.gist = g.id;
    saveSet();
    await sync();
  } catch (e) {
    Object.assign(SET, old);
    saveSet();
    throw e;
  }
}

/* ---------- your private file: the almanac, the line about you and your entries ---------- */
/* an empty portrait is never exported or imported: it would hide the text you already have */
const profileFilled = (p) => Object.values(normalizeProfile(p)).some(Boolean);
const exportFile = () => JSON.stringify({ app: 'ura', almanac: ALMANAC, notes: notes(), ...(profileFilled(getOracleProfile()) ? { oracleProfile: getOracleProfile() } : {}) });
function importFile(text) {
  let f;
  try {
    f = JSON.parse(text);
  } catch (e) {}
  if (f?.app !== 'ura' || !f.almanac?.D) throw new Error('This is not an Ura file. Choose the one that ends in .json.');
  if (!store.set('almanac', f.almanac)) throw new Error('There is not enough room on this device.');
  take(merge(S, f.notes || {}));
  if (profileFilled(f.oracleProfile)) {
    if (!saveOracleProfile(f.oracleProfile)) throw new Error('Your personal grimoire could not be saved on this device.');
  }
}

let tt;
function toast(t) {
  const e = $('#toast');
  e.textContent = t;
  e.hidden = false;
  clearTimeout(tt);
  tt = setTimeout(() => (e.hidden = true), 3200);
}
addEventListener('online', () => sync().catch(() => {}));
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) sync().catch(() => {});
});
