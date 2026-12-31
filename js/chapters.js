/* ---------- chapter ---------- */
const CHEV = (d) => `<svg viewBox="0 0 24 24"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
function calendar() {
  const [y, o] = mon.split('-').map(Number),
    f = (new Date(Date.UTC(y, o - 1, 1)).getUTCDay() + 6) % 7,
    n = new Date(Date.UTC(y, o, 0)).getUTCDate();
  let s = '';
  for (let i = f; i > 0; i--) s += `<i>${new Date(Date.UTC(y, o - 1, 1 - i)).getUTCDate()}</i>`;
  for (let d = 1; d <= n; d++) {
    const k = mon + '-' + String(d).padStart(2, '0'),
      x = D[k];
    if (!x) {
      s += `<i>${d}</i>`;
      continue;
    }
    const p = dayHasNote(S.days[k]) ? 26 : 0;
    s += `<button data-k="${k}" class="${k === TODAY ? 'now' : ''}${CH.some((c) => c[1] === k) ? ' st' : ''}" style="background:color-mix(in srgb,var(--ink) ${p}%,transparent)" aria-label="${fmt(k, { day: 'numeric', month: 'long' })}${x.ph ? ', ' + x.ph + ' moon' : ''}"><span class="n">${d}</span>${x.ph ? `<span class="mk ${EC[k] ? 'ecl' : x.ph}"></span>` : ''}</button>`;
  }
  for (let i = 1; (f + n + i - 1) % 7; i++) s += `<i>${i}</i>`;
  $('#cal').innerHTML =
    `<div class="mb"><button data-m="-1" aria-label="Month before"${mon <= KEYS[0].slice(0, 7) ? ' disabled' : ''}>${CHEV(-1)}</button><b>${fmt(mon + '-01', { month: 'long', year: 'numeric' })}</b><button data-m="1" aria-label="Month after"${mon >= KEYS.at(-1).slice(0, 7) ? ' disabled' : ''}>${CHEV(1)}</button></div><div class="dw">${[...'MTWTFSS'].map((d) => `<span>${d}</span>`).join('')}</div><div class="gd">${s}</div><div class="lg"><span><i class="nt"></i>your notes</span><span><i class="mk new"></i>new moon</span><span><i class="mk full"></i>full</span><span><i class="mk ecl"></i>eclipse</span><span><i class="bx"></i>chapter starts</span></div>`;
  chapters();
}
const inMonth = () => CH.map((c, i) => i).filter((i) => CH[i][2] >= mon + '-01' && CH[i][1] <= mon + '-31');
/* the chapter the button answers: the one you are in, else the first of the month shown */
const focus = () => {
  const l = inMonth(),
    n = chOf(TODAY);
  return l.includes(n) ? n : l[0];
};
function chapters() {
  $('#chs').innerHTML = inMonth()
    .map((i) => {
      const c = CH[i],
        m = S.chapters[i + 1];
      return `${hd(`${dm(c[1])} to ${dm(c[2])}`)}<h2 class="nm">${c[0]}</h2><p class="sb">${c[3]}</p><p class="tx">${c[4]}</p><p class="tx">${c[5]} ${c[6]}</p><button class="qa" data-ch="${i}"><b>${c[7]}</b>${m?.answer ? `<span>${esc(m.answer)}</span>` : ''}</button>${m?.reading ? prose(m.reading) : ''}${EARLIER[i] != null && (S.chapters[EARLIER[i] + 1]?.closing || S.chapters[EARLIER[i] + 1]?.answer) && c[1] <= TODAY ? `${hd(i === 5 ? 'what you wrote last winter' : 'what you wrote this summer')}<p class="qn" style="margin:0 0 18px">${esc(S.chapters[EARLIER[i] + 1].closing || S.chapters[EARLIER[i] + 1].answer)}</p>` : ''}${c[1] <= TODAY ? `<button class="rw" data-end="${i}"><b>${m?.closed ? 'How it ended' : ended(i) ? 'Close this chapter' : 'So far'}</b><small>${m?.closed ? 'closed ' + dm(m.closed) : ended(i) ? 'look back over the last weeks' : 'your notes until now'}</small></button>` : ''}`;
    })
    .join('');
}
$('#chs').onclick = (e) => {
  const b = e.target.closest('[data-ch]');
  if (b) answer(+b.dataset.ch);
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-end]');
  if (b) ending(+b.dataset.end);
});

/* ---------- the end of a chapter ---------- */
const EARLIER = { 5: 0, 6: 4 };
const ended = (i) => TODAY >= CH[i][2],
  inCh = (n, i) =>
    Object.keys(S[n])
      .filter((k) => k.slice(0, 10) >= CH[i][1] && k.slice(0, 10) <= CH[i][2])
      .sort(),
  wrote = (i) =>
    !!S.chapters[i + 1]?.answer ||
    inCh('days', i).length > 0 ||
    inCh('sigils', i).length > 0 ||
    inCh('draws', i).length > 0;
/* which chapter is waiting to be closed: today's on its last evening, or the one before for two weeks if you wrote in it */
function toClose() {
  const n = chOf(TODAY);
  if (TODAY === CH[n][2] && hour() >= 17 && !S.chapters[n + 1]?.closed) return n;
  if (n > 0 && gap(CH[n - 1][2], TODAY) <= 14 && !S.chapters[n]?.closed && wrote(n - 1)) return n - 1;
  return -1;
}
/* the mark: a circle with one spoke per day. The line reaches the edge on true days and falls towards the middle on the others. */
function markOf(cv, i, p = 1) {
  const c = CH[i],
    n = gap(c[1], c[2]) + 1,
    S0 = cv.clientWidth || 270,
    r = Math.min(3, devicePixelRatio || 2);
  cv.width = cv.height = S0 * r;
  const x = cv.getContext('2d');
  x.scale(r, r);
  const css = getComputedStyle(document.documentElement),
    ink = css.getPropertyValue('--ink').trim(),
    big = S0 > 150,
    C = S0 / 2,
    R = S0 * 0.46,
    LV = { yes: 0.9, part: 0.62, no: 0.34 };
  x.strokeStyle = x.fillStyle = ink;
  const at = (j, q) => {
      const a = (j / n) * 6.28318 - 1.5708;
      return [C + R * q * Math.cos(a), C + R * q * Math.sin(a)];
    },
    ln = (j, q1, q2, w, al) => {
      x.globalAlpha = al;
      x.lineWidth = w;
      x.beginPath();
      x.moveTo(...at(j, q1));
      x.lineTo(...at(j, q2));
      x.stroke();
    },
    ci = (q, w, al) => {
      x.globalAlpha = al;
      x.lineWidth = w;
      x.beginPath();
      x.arc(C, C, R * q, 0, 7);
      x.stroke();
    };
  ci(1, 1, 0.9);
  ci(0.96, 0.5, 0.4);
  for (const q of [0.9, 0.62, 0.34]) ci(q, 0.5, big ? 0.22 : 0.14);
  ci(0.12, 0.6, 0.6);
  for (let j = 0; j < n; j++) {
    const k = shift(c[1], j),
      past = k <= TODAY;
    if (big) ln(j, 0.12, 0.96, 0.45, past ? 0.26 : 0.09);
    ln(j, 0.96, 1, 0.7, 0.8);
    if (big && D[k]?.ph) {
      x.globalAlpha = 1;
      x.beginPath();
      x.arc(...at(j, 1.05), 2.1, 0, 7);
      D[k].ph === 'full' ? x.fill() : ((x.lineWidth = 0.9), x.stroke());
    }
  }
  const pts = [];
  for (let j = 0; j < n; j++) {
    const v = S.days[shift(c[1], j)]?.v;
    if (v) pts.push([j, LV[v], v]);
  }
  if (!pts.length) return 0;
  const whole = ended(i) && pts.length > 2,
    seq = whole ? [...pts, [pts[0][0] + n, pts[0][1], pts[0][2]]] : pts,
    t = (seq.length - 1) * p,
    m = Math.floor(t),
    mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  /* grain under the line, like the band of the daily seal */
  let sd = 97 + i * 13;
  const g = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  if (seq.length > 1)
    for (let z = 0; z < (big ? 2600 : 260); z++) {
      const u = g() * (seq.length - 1),
        o = g();
      if (u > t) continue;
      const j = Math.floor(u),
        A = at(seq[j][0], seq[j][1]),
        B = at(seq[j + 1][0], seq[j + 1][1]),
        e = mix(A, B, u - j),
        q = 1 - 0.75 * o * o;
      x.globalAlpha = 0.12 + 0.62 * (1 - o);
      x.fillRect(C + (e[0] - C) * q, C + (e[1] - C) * q, big ? 0.9 : 0.6, big ? 0.9 : 0.6);
    }
  x.globalAlpha = 1;
  x.lineWidth = big ? 1.4 : 1;
  x.lineJoin = x.lineCap = 'round';
  x.beginPath();
  x.moveTo(...at(seq[0][0], seq[0][1]));
  for (let j = 1; j <= m; j++) x.lineTo(...at(seq[j][0], seq[j][1]));
  if (m < seq.length - 1) x.lineTo(...mix(at(seq[m][0], seq[m][1]), at(seq[m + 1][0], seq[m + 1][1]), t - m));
  x.stroke();
  pts.forEach((a, j) => {
    if (j > t + 0.001 || (!big && a[2] !== 'yes')) return;
    x.beginPath();
    x.arc(...at(a[0], a[1]), big ? 2.3 : 1.2, 0, 7);
    x.fillStyle = ink;
    if (a[2] === 'yes') x.fill();
    else {
      x.fillStyle = css.getPropertyValue(cv.closest('#sheet') ? '--raised' : '--paper').trim();
      x.fill();
      x.lineWidth = 1;
      x.stroke();
      x.fillStyle = ink;
    }
  });
  return pts.length;
}
let mr = 0;
function drawMark(cv, i) {
  const run = ++mr;
  if (reduced()) return markOf(cv, i);
  let t0;
  const f = (n) => {
    if (run !== mr || !cv.isConnected) return;
    t0 ??= n;
    const q = Math.min(1, (n - t0) / 3200);
    markOf(cv, i, q < 0.5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q));
    if (q < 1) requestAnimationFrame(f);
  };
  markOf(cv, i, 0);
  requestAnimationFrame(f);
}
function ending(i) {
  const c = CH[i],
    m = S.chapters[i + 1] || {},
    done = ended(i),
    ds = inCh('days', i).filter((k) => dayHasNote(S.days[k])),
    lines = ds.filter((k) => S.days[k].line && !TENDER.test(S.days[k].line)),
    sg = inCh('sigils', i),
    dr = inCh('draws', i).filter((k) => S.draws[k].q);
  sheet(`<h2>${done ? c[0] + (TODAY === c[2] ? ' ends today' : ' has ended') : c[0] + ', so far'}</h2><p>${dm(c[1])} to ${dm(c[2])}</p><canvas id="mk" aria-hidden="true"></canvas>
 ${m.answer ? hd('at the start') + `<p class="tx">${c[7]}</p><p class="qn" style="margin:0">${esc(m.answer)}</p>` : ''}${lines.length ? hd('along the way') + lines.map((k) => `<div class="rw"><small>${dm(k)}</small><span>${esc(S.days[k].line)}</span></div>`).join('') : ''}${sg.length ? hd('what you wanted to begin') + sg.map((k) => `<div class="rw"><small>${dm(k)}</small><b>${esc(S.sigils[k].wish)}</b></div>`).join('') : ''}${dr.length ? hd('what you asked the cards') + dr.map((k) => `<div class="rw"><small>${dm(dayOfDraw(k))}</small><b>${esc(S.draws[k].q)}</b></div>`).join('') : ''}
 ${done ? `${hd('now')}<h2>What changed?</h2><textarea id="cl" rows="5" placeholder="Write freely" aria-label="What changed?">${esc(m.closing || '')}</textarea><button class="go" id="ks">${m.closed ? 'Keep' : 'Close this chapter'}</button><div id="rd" style="margin-top:22px">${m.ending ? prose(m.ending) : ''}</div><button class="txt" id="ask">${m.ending ? 'Write it again' : 'Write the ending for me'}</button>` : ''}`);
  drawMark($('#mk'), i);
  if (!done) return;
  const keep = (x) =>
    put('chapters', String(i + 1), { ...S.chapters[i + 1], name: c[0], closing: $('#cl').value.trim(), ...x });
  $('#ks').onclick = () => {
    const first = !m.closed;
    keep({ closed: m.closed || TODAY });
    close();
    if (first) cross(i);
    else if (tabOn === 'chapter') {
      chapters();
      pill();
    } else if (tabOn === 'grim') grim();
  };
  $('#ask').onclick = () => {
    keep({});
    const x = $('#cl').value.trim();
    compose(
      $('#ask'),
      $('#rd'),
      STYLE() +
        BG +
        `The last weeks, ${fmt(c[1], { day: 'numeric', month: 'long' })} to ${fmt(c[2], { day: 'numeric', month: 'long' })}: ${c[4]}\n${m.answer ? `At the start she was asked "${c[7]}" and wrote: ${m.answer}\n` : ''}${lines.length ? `What she noted, in order: ${lines.map((k) => S.days[k].line).join(' | ')}\n` : ''}${sg.length ? `What she wished for: ${sg.map((k) => S.sigils[k].wish).join(' | ')}\n` : ''}${x ? `What she says has changed: ${x}\n` : ''}\nTASK\nLook back over these weeks with her in two paragraphs, 120 to 150 words in all. Tell it as a small story, from where she was to where she is now, using only what she wrote and saying each thing in full. If she wrote little, keep it short and make nothing up. End with one thing worth keeping.`,
      (t) => put('chapters', String(i + 1), { ...S.chapters[i + 1], name: c[0], ending: t }),
    );
  };
}
/* closing: you travel down the tunnel into the next chapter */
async function cross(i) {
  sel = TODAY;
  tab('today');
  const nx = CH[i + 1],
    run = ++cer,
    T = $('#today'),
    m = $('#msg');
  m.style.setProperty('--d', '0ms');
  if (reduced()) {
    toast(CH[i][0] + ' is closed');
    return;
  }
  T.classList.add('hush');
  pill();
  m.innerHTML = words(CH[i][0] + ' is behind you now.');
  anim([1, 0, 0], 9, 6400);
  await wait(2900);
  if (run !== cer) return;
  if (nx) {
    m.innerHTML = words(
      TODAY < nx[1]
        ? `Tomorrow a new chapter begins, and it is called ${nx[0]}.`
        : `A new chapter has begun, and it is called ${nx[0]}.`,
    );
    await wait(3700);
    if (run !== cer) return;
  }
  T.classList.remove('hush');
  message(0);
  extras();
  pill();
}
function answer(i) {
  const c = CH[i],
    m = S.chapters[i + 1] || {};
  sheet(
    `<h2>${c[7]}</h2><p>${c[4]}</p><textarea id="an" rows="6" placeholder="Write freely" aria-label="Your answer">${esc(m.answer || '')}</textarea><button class="go" id="ks">Keep</button><div id="rd" style="margin-top:22px">${m.reading ? prose(m.reading) : ''}</div><button class="txt" id="ask">${m.reading ? 'Write it again' : 'Write about these weeks for me'}</button>`,
  );
  const keep = () => {
    const v = $('#an').value.trim();
    if (v !== (S.chapters[i + 1]?.answer || ''))
      put('chapters', String(i + 1), { ...S.chapters[i + 1], answer: v, name: c[0] });
    if (tabOn === 'chapter') {
      chapters();
      pill();
    }
  };
  $('#ks').onclick = () => {
    keep();
    close();
  };
  $('#ask').onclick = () => {
    keep();
    const a = S.chapters[i + 1]?.answer;
    compose(
      $('#ask'),
      $('#rd'),
      STYLE() +
        BG +
        `Her life in these weeks, ${fmt(c[1], { day: 'numeric', month: 'long' })} to ${fmt(c[2], { day: 'numeric', month: 'long' })}: ${c[4]} ${c[5]}\nWhat helps: ${c[6]}\n${a ? `Something on her mind: ${a}\n` : ''}${CH[i - 1] && S.chapters[i]?.closing ? `What changed for her just before: ${S.chapters[i].closing}\n` : ''}\nTASK\nWrite about these weeks in two paragraphs, 120 to 150 words in all. ${a ? 'Start from what is on her mind, said in full.' : 'Start with how these weeks feel for her.'} Then say what will make them easier, and what she can look forward to.`,
      (t) => {
        put('chapters', String(i + 1), { ...S.chapters[i + 1], reading: t, name: c[0] });
        if (tabOn === 'chapter') chapters();
      },
    );
  };
}
function month(n) {
  const [y, o] = mon.split('-').map(Number),
    t = new Date(Date.UTC(y, o - 1 + n, 1)).toISOString().slice(0, 7);
  if (t < KEYS[0].slice(0, 7) || t > KEYS.at(-1).slice(0, 7)) return;
  mon = t;
  calendar();
  measure();
  redraw();
  if (!reduced()) $('.gd').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
  pill();
}
$('#cal').onclick = (e) => {
  const m = e.target.closest('[data-m]'),
    k = e.target.closest('[data-k]');
  if (m) month(+m.dataset.m);
  if (k) {
    sel = k.dataset.k;
    tab('today');
  }
};
