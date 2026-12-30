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
  m.innerHTML = words(say(sel));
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
const riteOn = (k) => RITES.filter((r) => r[1] === k && (r[3] !== 'Wheel of the year' || store.get('wheel'))),
  SAID = { yes: 'true', part: 'true in part', no: 'not true' };
function extras() {
  const e = S.days[sel];
  $('#extra').innerHTML =
    (e?.v
      ? `<div class="rw"><small>you said: ${SAID[e.v]}</small>${e.line ? `<b>${esc(e.line)}</b>` : ''}</div>`
      : '') + riteOn(sel).map(riteRow).join('');
}
function today(from) {
  const n = chOf(sel),
    c = CH[n];
  $('#line').innerHTML = `<span>${c[3]}</span><span>read more</span>`;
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
function more() {
  const k = sel,
    d = D[k],
    z = bazi(d),
    mi = monthInfo(k),
    slow = ARCS.filter((a) => k >= a.a && k <= a.b),
    old = store.get('r8-' + k);
  sheet(`<h2>${k === TODAY ? 'Today' : long(k)}</h2><div id="rd">${old ? prose(old) : `<p class="qn" style="margin:0 0 6px;color:var(--ink)">${esc(say(k))}</p>`}</div><button class="go" id="ask">${old ? 'Write it again' : 'Write my full reading'}</button><div style="height:22px"></div>
 ${fold(
   'The sky',
   `${EC[k] ? `<p class="tx"><b>${EC[k][0]}.</b> ${EC[k][1]}</p>` : ''}${slow.map((a) => `<p class="tx"><b>${a.p} and your ${a.n === 'rising' ? 'rising sign' : a.n === a.p ? 'birth ' + a.n : a.n}, until ${fmt(a.b, { day: 'numeric', month: 'long' })}.</b> ${SLOW[a.p + '-' + a.n] || ''}</p>`).join('')}${hits(
     d,
   )
     .map(
       (x) =>
         `<p class="tx"><b>${x[0]} ${VB[x[1]]} your ${x[2] === 'rising' ? 'rising sign' : x[2]}.</b> ${HIT[x[2]][tone(x)]}</p>`,
     )
     .join('')}<p class="tx"><b>Moon in ${d.moon}.</b></p>`,
 )}
 ${fold('暦', `<p class="tx"><b>${d.rok}.</b> ${TIME[d.rok]}${d.tags.length ? ` It is also ${d.tags.join(' and ')}, a lucky day to start something.` : ''}</p>`)}
 ${fold('四柱推命', `<div class="pl">${PILLARS.map((p) => `<div><b>${p[1][0]}<br>${p[1][1]}</b><small>${p[0].toLowerCase()}</small></div>`).join('')}</div><p class="tx"><b>${d.gz}, a day of ${z.g[1]}.</b> ${z.g[2]}. ${z.branch}</p>`)}
 ${fold('九星気学', `<p class="tx"><b>${STAR}.</b> Good directions this month: ${mi.good}. ${mi.yu}</p>`)}`);
  $('#ask').onclick = () => compose($('#ask'), $('#rd'), daily(k), (t) => store.set('r8-' + k, t));
}
