/* ---------- grimoire ---------- */
const riteRow = (r) => {
  const d = S.rites[r[1] + '-' + r[0]];
  return `<button class="rw" data-rite="${r[1]}-${r[0]}"><b>${esc(r[2])}</b><small>${r[1] === TODAY ? 'today' : dm(r[1])}, ${r[3].toLowerCase()}${d ? ', done' : ''}</small></button>`;
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-rite]');
  if (b) rite(b.dataset.rite);
});
function rite(id) {
  const r = RITES.find((x) => x[1] + '-' + x[0] === id),
    d = S.rites[id];
  sheet(
    `<h2>${esc(r[2])}</h2><p>${long(r[1])}. ${r[3]}.</p><p class="tx">${esc(r[4])}</p><ol>${r[5].map((x) => `<li>${esc(x)}</li>`).join('')}</ol>${r[1] <= TODAY ? `<button class="go" id="ks">${d ? 'Mark as not done' : 'Mark as done'}</button>` : ''}`,
  );
  const b = $('#ks');
  if (b)
    b.onclick = () => {
      put('rites', id, d ? null : { date: r[1], name: r[2] });
      close();
      if (tabOn === 'today') extras();
      else grim();
    };
}
const strip = (t) => {
  const seen = new Set();
  return [
    ...t
      .normalize('NFD')
      .replace(/[^a-z]/gi, '')
      .toUpperCase(),
  ].map((c) => {
    const keep = !'AEIOU'.includes(c) && !seen.has(c);
    seen.add(c);
    return [c, keep];
  });
};
/* the letters that remain sit on a 5 by 5 square and are joined in order */
function sigilOf(cv, text, p = 1) {
  const r = Math.min(3, devicePixelRatio || 2),
    S = cv.clientWidth || 210;
  cv.width = cv.height = S * r;
  const c = cv.getContext('2d');
  c.scale(r, r);
  const css = getComputedStyle(document.documentElement),
    ink = css.getPropertyValue('--ink').trim(),
    m = S * 0.12,
    g = (S - 2 * m) / 5;
  c.strokeStyle = c.fillStyle = ink;
  c.lineWidth = 0.6;
  c.globalAlpha = 0.28;
  for (let i = 0; i <= 5; i++) {
    c.beginPath();
    c.moveTo(m + g * i, m);
    c.lineTo(m + g * i, S - m);
    c.moveTo(m, m + g * i);
    c.lineTo(S - m, m + g * i);
    c.stroke();
  }
  const pts = strip(text)
    .filter((x) => x[1])
    .map(([h]) => {
      const i = Math.min(24, h.charCodeAt(0) - 65 - (h > 'J' ? 1 : 0)),
        z = (i * 7) % 25;
      return [m + g * ((z % 5) + 0.5), m + g * (Math.floor(z / 5) + 0.5)];
    });
  if (!pts.length) return;
  c.globalAlpha = 1;
  c.lineWidth = Math.max(1.1, S / 120);
  c.lineCap = c.lineJoin = 'round';
  const n = (pts.length - 1) * p,
    q = Math.floor(n);
  c.beginPath();
  c.moveTo(...pts[0]);
  for (let i = 1; i <= q; i++) c.lineTo(...pts[i]);
  if (q < pts.length - 1) {
    const a = pts[q],
      b = pts[q + 1],
      t = n - q;
    c.lineTo(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
  }
  c.stroke();
  c.beginPath();
  c.arc(...pts[0], S / 42, 0, 7);
  c.fill();
  if (p === 1 && pts.length > 1) {
    const e = pts.at(-1);
    c.fillStyle = css.getPropertyValue('--raised').trim();
    c.beginPath();
    c.arc(...e, S / 32, 0, 7);
    c.fill();
    c.stroke();
  }
}
let sr = 0;
const drawSig = (cv, t) => {
  const run = ++sr;
  if (reduced()) return sigilOf(cv, t);
  let t0;
  const f = (n) => {
    if (run !== sr || !cv.isConnected) return;
    t0 ??= n;
    const p = Math.min(1, (n - t0) / 900);
    sigilOf(cv, t, p);
    if (p < 1) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
};

function grim() {
  const sg = Object.keys(S.sigils).sort().reverse(),
    nx = RITES.filter((r) => r[1] >= TODAY && (r[3] !== 'Wheel of the year' || store.get('wheel'))).slice(0, 3),
    dn = Object.keys(S.days).filter((k) => dayHasNote(S.days[k])).length,
    cn = Object.keys(S.chapters).filter((k) => S.chapters[k].answer || S.chapters[k].reading || S.chapters[k].closed).length,
    wn = Object.keys(S.draws).length,
    rn = Object.keys(S.rites).length;
  const row = (id, a, b) => `<button class="rw" data-g="${id}"><b>${a}</b><small>${b}</small></button>`,
    pl = (n, a, b) => (n ? `${n} ${n === 1 ? a : b}` : 'nothing yet');
  const st = (t) => `<h2 class="st2">${t}</h2>`,
    act = (id, name, svg) =>
      `<button class="act" data-act="${id}"><svg viewBox="0 0 64 64" aria-hidden="true">${svg}</svg><span>${name}</span></button>`;
  $('#grim').innerHTML =
    `<div class="acts">${act('draw', 'Draw', '<g transform="rotate(-13 32 60)"><rect x="21" y="14" width="22" height="37" rx="1.5"/></g><g transform="rotate(13 32 60)"><rect x="21" y="14" width="22" height="37" rx="1.5"/></g><rect class="f" x="21" y="12" width="22" height="37" rx="1.5"/><circle cx="32" cy="30.5" r="5"/><path d="M32 21v3M32 37v3M22.5 30.5h3M38.500 30.5h3"/>')}${act('banish', 'Banish', '<path d="M13 36h38v16H13zM13 44h38"/><path d="M32 36c-7-3-8-10-3.500-15 1.500-2 3-5 2.500-9 5 3 9 8 9 14 0 5-3 8.500-8 10z"/><path d="M32 36c-3-2-3-6 0-9 3 3 3 7 0 9z"/>')}${act('sigil', 'Sigil', '<path class="l" d="M12 12h40v40H12zM22 12v40M32 12v40M42 12v40M12 22h40M12 32h40M12 42h40"/><path class="b" d="M17 47L27 17l20 20H17l30-20"/><circle class="d" cx="17" cy="47" r="2"/><circle class="f" cx="47" cy="17" r="2.500"/>')}</div>${st('Rites')}${nx.map(riteRow).join('')}${row('rites', 'All rites', `through ${fmt(KEYS.at(-1), { month: 'long', year: 'numeric' })}`)}${
      sg.length
        ? st('Sigils') +
          `<div class="sg">${sg
            .slice(0, 6)
            .map(
              (k) =>
                `<button data-sg="${k}" aria-label="${esc(S.sigils[k].wish)}"><canvas data-w="${esc(S.sigils[k].wish)}"></canvas>${dm(k)}</button>`,
            )
            .join('')}</div>`
        : ''
    }${st('Kept')}${row('days', 'Days', pl(dn, 'answer', 'answers'))}${row('chapters', 'Chapters', pl(cn, 'chapter', 'chapters'))}${row('draws', 'Draws', pl(wn, 'draw', 'draws'))}${row('rdone', 'Rites done', pl(rn, 'rite', 'rites'))}${row('settings', 'Settings', IN_CLAUDE ? (account === 'off' ? 'saved on this device only' : 'saved to your Claude account') : SET.gist ? 'saved in your GitHub Gist' : 'saved on this device only')}`;
  $$('.sg canvas').forEach((c) => sigilOf(c, c.dataset.w));
}
$('#grim').onclick = (e) => {
  const a = e.target.closest('[data-act]'),
    s = e.target.closest('[data-sg]'),
    g = e.target.closest('[data-g]');
  if (a) ({ draw: ask, banish: KEPT.banish, sigil: wish })[a.dataset.act]();
  if (s) oldSigil(s.dataset.sg);
  if (g) KEPT[g.dataset.g]();
};
function wish() {
  sheet(
    `<h2>What do you want to begin?</h2><p>Write it as if it were already true.</p><input id="ws" maxlength="60" placeholder="I speak and I am heard" autocomplete="off" aria-label="Your wish"><p id="let"></p><canvas id="sgc"></canvas><button class="go" id="ks" disabled>Keep this sigil</button>`,
  );
  const i = $('#ws'),
    up = () => {
      const l = strip(i.value);
      $('#let').innerHTML = l.map(([c, k]) => (k ? c : `<s>${c}</s>`)).join('');
      $('#ks').disabled = l.filter((x) => x[1]).length < 2;
      drawSig($('#sgc'), i.value);
    };
  i.oninput = up;
  up();
  $('#ks').onclick = () => {
    put('sigils', TODAY, { wish: i.value.trim(), date: TODAY });
    close();
    if (tabOn === 'grim') grim();
    else toast('Kept in your Grimoire');
  };
}
function oldSigil(k) {
  sheet(
    `<h2>${esc(S.sigils[k].wish)}</h2><p>${long(k)}</p><canvas id="sgc"></canvas><button class="txt" id="rm">Remove</button>`,
  );
  drawSig($('#sgc'), S.sigils[k].wish);
  sure($('#rm'), () => {
    put('sigils', k, null);
    close();
    grim();
  });
}
function sure(b, fn) {
  b.onclick = () => {
    if (b.dataset.s) fn();
    else {
      b.dataset.s = 1;
      b.textContent = 'Tap again to remove for good';
    }
  };
}
const listSheet = (t, rows, none) => sheet(`<h2>${t}</h2>${rows || `<p>${none}</p>`}`);
const KEPT = {
  rites() {
    sheet(
      `<h2>Rites</h2><label class="wh"><input type="checkbox" id="wl"${store.get('wheel') ? ' checked' : ''}> Also show the wheel of the year</label><div id="rl"></div>`,
    );
    const f = () =>
      ($('#rl').innerHTML = RITES.filter((r) => r[1] >= TODAY && (r[3] !== 'Wheel of the year' || store.get('wheel')))
        .map(riteRow)
        .join(''));
    f();
    $('#wl').onchange = (e) => {
      store.set('wheel', e.target.checked);
      f();
      grim();
    };
  },
  days() {
    const ks = Object.keys(S.days)
        .filter((k) => dayHasNote(S.days[k]))
        .sort()
        .reverse(),
      counts = reflectionStats(S, tokyoDay()),
      hasPastReadings = Object.values(counts).some(n => n > 0),
      summary = hasPastReadings ? `${hd('What you reported')}<p class="tx">${counts.yes} happened · ${counts.part} partly · ${counts.no} did not happen · ${counts.unsure} unsure · ${counts.unrated} unrated.</p><p class="tx">Past readings only. These are your observations, not a measure of proven predictive accuracy.</p>` : '';
    listSheet(
      'Days',
      ks.length || hasPastReadings
        ? summary +
            ks
              .map(
                (k) =>
                  `<div class="rw"><small>${dm(k)}, ${esc(dayNoteLabel(S.days[k]))}${Number.isFinite(S.days[k].oracleRevealedAt) && !reflectionMatches(S.days[k], S.oracles[k]) ? ' · different saved reading' : ''}</small><b>${esc(S.days[k].said || '')}</b>${S.days[k].watch ? `<span>Watch: ${esc(S.days[k].watch)}</span>` : ''}${S.days[k].line ? `<span>${esc(S.days[k].line)}</span>` : ''}</div>`,
              )
              .join('')
        : '',
      'Nothing here yet.',
    );
  },
  chapters() {
    listSheet(
      'Chapters',
      CH.map((c, i) =>
        S.chapters[i + 1]?.answer || S.chapters[i + 1]?.reading || S.chapters[i + 1]?.closed
          ? `<button class="rw ch" ${c[1] > TK ? `data-ch="${i}"` : `data-end="${i}"`}><canvas data-i="${i}"></canvas><span><small>${dm(c[1])} to ${dm(c[2])}</small><b>${c[0]}</b><small>${S.chapters[i + 1].closed ? 'closed' : 'open'}</small></span></button>`
          : '',
      ).join(''),
      'Nothing here yet.',
    );
    $$('.ch canvas').forEach((c) => markOf(c, +c.dataset.i));
  },
  draws() {
    listSheet(
      'Draws',
      Object.keys(S.draws)
        .sort()
        .reverse()
        .map(
          (k) =>
            `<button class="rw" data-dr="${k}"><small>${dm(dayOfDraw(k))}, ${spreadOf(S.draws[k]).n.toLowerCase().replace('i ching', 'I Ching')}</small><b>${esc(S.draws[k].q || 'No question')}</b></button>`,
        )
        .join(''),
      'Nothing here yet.',
    );
  },
  rdone() {
    listSheet(
      'Rites done',
      Object.values(S.rites)
        .sort((a, b) => (b.date < a.date ? -1 : 1))
        .map((r) => `<div class="rw"><b>${esc(r.name)}</b><small>${dm(r.date)}</small></div>`)
        .join(''),
      'Nothing here yet.',
    );
  },
  banish: () => banishing(),
  settings: () => settings(),
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-dr]');
  if (b) draws(b.dataset.dr);
});
