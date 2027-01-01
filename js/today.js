/* ---------- today ---------- */
function morph(a, b) {
  const run = ++sealRun,
    A = SEALS[a],
    B = SEALS[b];
  sealK = b;
  let t0;
  const f = (now) => {
    if (run !== sealRun) return;
    t0 ??= now;
    const q = Math.min(1, (now - t0) / 800),
      t = q < 0.5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q);
    paint(A.map((x, i) => (i < 14 ? x + (((B[i] - x + 540) % 360) - 180) * t : q < 0.5 ? x : B[i])));
    q < 1 ? requestAnimationFrame(f) : paint(B);
  };
  requestAnimationFrame(f);
}
function clock() {
  const k = tabOn === 'today' ? sel : TODAY,
    n = new Date(),
    y = k.slice(0, 4) !== TODAY.slice(0, 4) ? ' ' + k.slice(0, 4) : '';
  $('#c1').textContent =
    (k === TODAY ? n.toTimeString().slice(0, 5) + ' · ' : '') +
    fmt(k, { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '') +
    y;
  $('#c2').textContent = 'moon in ' + D[k].moon + (EC[k] ? ', eclipse' : D[k].ph ? ', ' + D[k].ph + ' moon' : '');
}
setInterval(() => {
  if (!document.hidden) clock();
}, 20000);
const words = (t) =>
  t
    .split(' ')
    .map((x, i) => `<span style="--i:${i}">${esc(x)} </span>`)
    .join('');
let cer = 0;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function message(d = 250) {
  const m = $('#msg');
  m.style.setProperty('--d', (reduced() ? 0 : d) + 'ms');
  m.innerHTML = words(oracleCanReveal(sel)
    ? 'Your oracle is waiting.' : say(sel));
}
/* first opening of the day: the seal draws itself, one breath, then the message. A tap skips it. */
async function morning() {
  const run = ++cer,
    m = $('#msg');
  $('#today').classList.add('hush');
  m.innerHTML = '';
  if (!(await drawSeal(TODAY, 'rite')) || run !== cer) return;
  m.style.setProperty('--d', '0ms');
  m.innerHTML = words('Breathe in.');
  anim([1, 0, 0], 1.6, 4200);
  await wait(4200);
  if (run !== cer) return;
  m.innerHTML = words('Breathe out.');
  anim([1, 0, 0], -1.6, 5000);
  await wait(5000);
  if (run === cer) endMorning();
}
function endMorning() {
  cer++;
  store.set('seen', TODAY);
  $('#today').classList.remove('hush');
  if (sealK) {
    sealRun++;
    paint(SEALS[sealK]);
  }
  message(0);
  pill();
}
$('#today').addEventListener('click', () => {
  if ($('#today').classList.contains('hush')) endMorning();
});
const riteOn = (k) => RITES.filter((r) => r[1] === k && (r[3] !== 'Wheel of the year' || store.get('wheel')));
function extras() {
  const e = S.days[sel],
    so = STANDOUT[sel];
  $('#extra').innerHTML =
    (so ? `<div class="rw"><small>${so.good ? 'in your favour' : 'go gently'}</small><b>${esc(so.text)}</b></div>` : '') +
    (dayHasNote(e)
      ? `<div class="rw"><small>${esc(dayNoteLabel(e))}${Number.isFinite(e.oracleRevealedAt) && !reflectionMatches(e, S.oracles[sel]) ? ' · different saved reading' : ''}</small>${e.line ? `<b>${esc(e.line)}</b>` : ''}</div>`
      : '') + riteOn(sel).map(riteRow).join('');
}
function today(from) {
  const n = chOf(sel),
    c = CH[n];
  $('#line').innerHTML = `<span>${c[3]}</span><span>${oracleCanReveal(sel) ? 'reveal' : 'read more'}</span>`;
  clock();
  extras();
  if (sel === TODAY && store.get('seen') !== TODAY && !from && !reduced()) {
    morning();
    return;
  }
  if ($('#today').classList.contains('hush')) ($('#today').classList.remove('hush'), cer++);
  if (from && sealCtx && !reduced()) morph(from, sel);
  else drawSeal(sel, 'quick');
  message();
  if (sel === TODAY) store.set('seen', TODAY);
}
const go = (n) => {
  const k = shift(sel, n);
  if (!D[k] || $('#today').classList.contains('hush')) return;
  const a = sel;
  sel = k;
  today(a);
  pill();
  anim([1, 0, 0], n, 800);
};
{
  let x = 0,
    y = 0;
  const m = $('main');
  m.addEventListener(
    'touchstart',
    (e) => {
      x = e.touches[0].clientX;
      y = e.touches[0].clientY;
    },
    { passive: true },
  );
  m.addEventListener(
    'touchend',
    (e) => {
      const dx = e.changedTouches[0].clientX - x,
        dy = e.changedTouches[0].clientY - y;
      if (Math.abs(dx) < 56 || Math.abs(dx) < 2 * Math.abs(dy)) return;
      if (tabOn === 'today') go(dx < 0 ? 1 : -1);
      else if (tabOn === 'chapter') month(dx < 0 ? 1 : -1);
    },
    { passive: true },
  );
  addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d || !$('#sheet').hidden) return;
    if (tabOn === 'today') go(d);
    else if (tabOn === 'chapter') month(d);
  });
}

/* ---------- read more ---------- */
const prose = (t) =>
    String(t)
      .split(/\n+/)
      .filter(Boolean)
      .map((p) => `<p class="tx">${esc(p.replace(/[*#]/g, ''))}</p>`)
      .join(''),
  hd = (t) => `<div class="hd">${t}</div>`;
const fold = (t, h) => `<details class="fo"><summary>${t}</summary>${h}</details>`;
/* The reveal is deliberate in this first release: one reading per Tokyo date.
   The old text remains an almanac preview, not a newly generated prediction. */
const oracleBusy = new Set();
function oracleCanReveal(k) {
  return k === TODAY && k === tokyoDay() && !S.oracles[k] && !dayHasNote(S.days[k]);
}
/* once a day, and only before a note is tied to the reading */
function oracleCanRedraw(k) {
  return k === TODAY && k === tokyoDay() && !!S.oracles[k] && !S.oracles[k].first && !dayHasNote(S.days[k]);
}
function oracleReading(r) {
  return `<p class="qn" style="margin:0 0 12px;color:var(--ink)">${esc(r.headline)}</p>${prose(r.reading)}
    ${hd('watch for')}<p class="tx">${esc(r.watch)}</p>${r.ritual ? hd(r.version >= 3 ? 'something to try' : 'a small act of magic') + '<p class="tx">' + esc(r.ritual) + '</p>' : ''}`;
}
function oracleSheetActive(k) {
  return !$('#sheet').hidden && $('#rd')?.dataset.oracleDay === k;
}
function keepOracle(k, raw, evidence, source, redraw = false) {
  const r = parseOracle(raw, evidence);
  const before = S.oracles[k];
  if (before && !(redraw && oracleCanRedraw(k))) {
    if (oracleSheetActive(k)) more();
    return S.oracles[k]; // another device may have synced while writing
  }
  if (!before && !oracleCanReveal(k)) throw new Error('This day is no longer open for a new reading.');
  const saved = { ...r, version: ORACLE_VERSION, revealedAt: Date.now(), source,
    ...(before ? { first: { headline: before.headline, reading: before.reading, watch: before.watch, ritual: before.ritual || '', evidenceIds: before.evidenceIds || [], version: before.version, revealedAt: before.revealedAt } } : {}) };
  put('oracles', k, saved);
  if (sel === k && tabOn === 'today' && !$('#today').classList.contains('hush')) {
    $('#line').lastElementChild.textContent = 'read more';
    message(0);
    pill();
  }
  if (oracleSheetActive(k)) more();
  return saved;
}
async function copyOracle(k, prompt, evidence, redraw = false) {
  const out = $('#rd');
  if (!oracleSheetActive(k) || !(redraw ? oracleCanRedraw(k) : oracleCanReveal(k))) return;
  let copied = true;
  try { await navigator.clipboard.writeText(prompt); } catch { copied = false; }
  if (!out.isConnected || !oracleSheetActive(k)) return;
  out.innerHTML = `<p class="tx">${copied ? 'Your question is copied. Paste it into ChatGPT, then paste its reply here.' : 'Copy the question below into ChatGPT, then paste its reply here.'}</p>
    ${copied ? '' : `<textarea rows="5" readonly aria-label="Question for ChatGPT">${esc(prompt)}</textarea>`}
    <a class="go ln" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">Open ChatGPT</a>
    <textarea id="oracle-paste" rows="5" style="margin-top:14px" placeholder="The complete reply" aria-label="Oracle reply"></textarea>
    <button class="go" id="oracle-keep">Keep this reading</button>
    <button class="txt" id="oracle-cancel">Cancel</button>`;
  $('#ask').hidden = true;
  if ($('#oracle-manual')) $('#oracle-manual').hidden = true;
  if ($('#oracle-situation')) $('#oracle-situation').disabled = true;
  $('#oracle-keep').onclick = () => {
    try { keepOracle(k, $('#oracle-paste').value, evidence, 'manual', redraw); }
    catch (e) { toast(e.message); }
  };
  $('#oracle-cancel').onclick = more;
}
async function revealOracle(k, evidence, manual = false, redraw = false) {
  if (!(redraw ? oracleCanRedraw(k) : oracleCanReveal(k)) || oracleBusy.has(k)) return;
  if (!evidence.length) return toast('There is no almanac evidence for this day.');
  let prompt;
  try {
    const known = getOracleSituation(k);
    const entered = $('#oracle-situation')?.value?.trim() ?? known;
    if (entered !== known && !saveOracleSituation(k, entered)) throw new Error('The current context could not be saved on this device.');
    prompt = oraclePrompt(k, evidence, oracleContext(S, k, chOf(k) + 1, store.get('oracle-profile') || {}, getOracleSituation(k)));
  }
  catch (e) { return toast(e.message); }
  if (manual || !canWrite()) return copyOracle(k, prompt, evidence, redraw);
  oracleBusy.add(k);
  if (oracleSheetActive(k)) {
    $('#ask').disabled = true;
    $('#ask').textContent = 'Reading the signs…';
    if ($('#oracle-manual')) $('#oracle-manual').hidden = true;
    if ($('#oracle-situation')) $('#oracle-situation').disabled = true;
  }
  try {
    let raw = await askWriter(prompt);
    // One bounded repair for malformed output. Do not draw new evidence.
    try { parseOracle(raw, evidence); }
    catch (e) { raw = await askWriter(prompt + '\nCorrection needed: ' + e.message + ' Keep the same evidence and interpretation. Return only the corrected JSON.'); }
    // One rewrite if it still tells a recent story again. The first version stays if the second fails.
    const echo = oracleEchoes(S.oracles, k, parseOracle(raw, evidence));
    if (echo) try {
      const other = await askWriter(prompt + '\nCorrection needed: your reading is too close to this recent one: ' + JSON.stringify(echo.headline + ' ' + echo.watch).slice(0, 420) + '. Write about a different subject in a different setting. Return only the JSON.');
      if (oracleOverlap(echo, parseOracle(other, evidence)) < oracleOverlap(echo, parseOracle(raw, evidence))) raw = other;
    } catch (e) {}
    keepOracle(k, raw, evidence, 'relay', redraw);
  } catch (e) {
    toast(TROUBLE[e?.code] || e.message || 'The oracle could not be reached. Try again.');
  } finally {
    oracleBusy.delete(k);
    if (oracleSheetActive(k) && (redraw || !S.oracles[k])) more();
  }
}
function more() {
  const k = sel,
    d = D[k],
    z = bazi(d),
    mi = monthInfo(k),
    slow = ARCS.filter((a) => k >= a.a && k <= a.b),
    old = store.get('r8-' + k),
    saved = S.oracles[k],
    evidence = oracleFresh(ALMANAC, S.oracles, k, EC),
    can = oracleCanReveal(k) && evidence.length,
    redraw = oracleCanRedraw(k) && evidence.length,
    pending = oracleBusy.has(k);
  const reading = saved ? oracleReading(saved)
    : can ? '<p class="tx">Take a breath. Your reading will be kept for today, just as it is revealed.</p>'
    : oracleCanReveal(k) ? '<p class="tx">There is not enough almanac evidence for a reading today.</p>'
    : `<p class="tx">From the original almanac.</p><p class="qn" style="margin:0 0 6px;color:var(--ink)">${esc(say(k))}</p>${old ? prose(old) : ''}`;
  const context = can ? oracleContext(S, k, chOf(k) + 1, store.get('oracle-profile') || {}, getOracleSituation(k)) : null;
  const contextPreview = context ? fold('Personal context for this reading',
    `<label class="hd" for="oracle-situation">What's happening right now? (optional)</label>
      <textarea id="oracle-situation" maxlength="280" rows="3" placeholder="e.g. On holiday, busy at home, or going through a difficult week" aria-label="Current situation for readings"${pending ? ' disabled' : ''}>${esc(context.knownSituation)}</textarea>
      <p class="tx">If you change this, revealing a reading keeps the context on this device for seven days and includes it in readings you request during that time. Clear it to stop using it. Keep it general, without sensitive details.</p>
      <p class="tx">This is the context available to the reader. Older observations may be omitted, and longer profile fields may be shortened on crowded days. Your saved grimoire never changes. Your private diary is not sent in full.</p>
      ${Object.entries(context.personalGrimoire).map(([key, value]) => hd(esc(PROFILE_FIELDS[key].label)) + prose(value)).join('')}
      ${context.profile ? hd('about you') + prose(context.profile) : ''}
      ${context.currentIntention ? hd('chapter intention') + prose(context.currentIntention) : ''}
      ${context.previousDays.length ? hd('earlier observations') + context.previousDays.map(d => prose([d.date, d.outcome, d.priorHeadline, d.priorWatch, d.observedOutcome, d.observation].filter(Boolean).join(' · '))).join('') : ''}
      ${context.previousOracles.length ? hd('previous oracle themes') + context.previousOracles.map(d => prose([d.date, d.headline, d.watch].filter(Boolean).join(' · '))).join('') : ''}
      ${!context.profile && !Object.keys(context.personalGrimoire).length ? '<p class="tx">No personal portrait is saved yet. You can add one in Settings.</p>' : ''}`) : '';
  const controls = can ? `<button class="go" id="ask"${pending ? ' disabled' : ''}>${pending ? 'Reading the signs…' : "Reveal today's oracle"}</button>
    <button class="txt" id="oracle-manual" ${pending || IN_CLAUDE || !canWrite() ? 'hidden' : ''}>Use ChatGPT directly</button>`
    : redraw ? `<button class="txt" id="ask"${pending ? ' disabled' : ''}>${pending ? 'Reading the signs…' : 'Ask for a different reading'}</button>` : '';
  sheet(`<h2>${k === TODAY ? 'Today' : long(k)}</h2><div id="rd" data-oracle-day="${esc(k)}">${reading}</div>${controls}<div style="height:22px"></div>${contextPreview}${saved?.first ? fold('Your first reading', oracleReading(saved.first)) : ''}
 ${fold(
   'The sky',
   `${EC[k] ? `<p class="tx"><b>${esc(EC[k][0])}.</b> ${esc(EC[k][1])}</p>` : ''}${slow.map((a) => `<p class="tx"><b>${esc(a.p)} and your ${esc(a.n === 'rising' ? 'rising sign' : a.n === a.p ? 'birth ' + a.n : a.n)}, until ${fmt(a.b, { day: 'numeric', month: 'long' })}.</b> ${esc(SLOW[a.p + '-' + a.n] || '')}</p>`).join('')}${hits(
     d,
   )
     .map(
       (x) =>
         `<p class="tx"><b>${esc(x[0])} ${esc(VB[x[1]] || x[1])} your ${esc(x[2] === 'rising' ? 'rising sign' : x[2])}.</b></p>`,
     )
     .join('')}<p class="tx"><b>Moon in ${esc(d.moon)}.</b></p>`,
 )}
 ${fold('暦 — Japanese almanac', `<p class="tx"><b>${esc(d.rok)}.</b> ${esc(TIME[d.rok] || '')}${d.tags.length ? ` It is also ${esc(d.tags.join(' and '))}.` : ''}</p>`)}
 ${fold('四柱推命 — Four Pillars', `<div class="pl">${PILLARS.map((p) => `<div><b>${esc(p[1][0])}<br>${esc(p[1][1])}</b><small>${esc(p[0].toLowerCase())}</small></div>`).join('')}</div><p class="tx"><b>${esc(d.gz)}${z.g ? ', a day of ' + esc(z.g[1]) : ''}.</b> ${esc(z.g?.[2] || '')} ${esc(z.branch)}</p>`)}
 ${fold('九星気学 — Nine Star Ki', `<p class="tx"><b>${esc(STAR)}.</b> Good directions this month: ${esc(mi.good)}. ${esc(mi.yu)}</p>`)}`);
  if (can) {
    $('#ask').onclick = () => revealOracle(k, evidence);
    $('#oracle-manual').onclick = () => revealOracle(k, evidence, true);
  }
  if (redraw) $('#ask').onclick = () => revealOracle(k, evidence, false, true);
}
