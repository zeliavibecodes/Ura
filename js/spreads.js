/* ---------- spreads: name, places on the table [across, down, turned], and what each place means ---------- */
const SPREADS = {
  one: { n: 'One card', w: 1, h: 1, at: [[0, 0]], p: ['The answer'] },
  time: {
    n: 'Past, present, future',
    w: 3.2,
    h: 1,
    at: [
      [0, 0],
      [1.1, 0],
      [2.2, 0],
    ],
    p: ['Past', 'Present', 'Future'],
  },
  way: {
    n: 'Finding a way',
    w: 3.2,
    h: 1,
    at: [
      [0, 0],
      [1.1, 0],
      [2.2, 0],
    ],
    p: POS,
  },
  two: {
    n: 'You and someone',
    w: 3.2,
    h: 1,
    at: [
      [0, 0],
      [1.1, 0],
      [2.2, 0],
    ],
    p: ['You', 'The other person', 'What is between you'],
  },
  paths: {
    n: 'Two paths',
    w: 3.3,
    h: 2.1,
    at: [
      [0, 0.55],
      [1.15, 0],
      [2.3, 0],
      [1.15, 1.1],
      [2.3, 1.1],
    ],
    p: [
      'The heart of the choice',
      'The first path',
      'Where the first path leads',
      'The second path',
      'Where the second path leads',
    ],
  },
  celtic: {
    n: 'Celtic Cross',
    w: 5.1,
    h: 4.24,
    at: [
      [1.45, 1.62],
      [1.45, 1.62, 1],
      [1.45, 0.54],
      [1.45, 2.7],
      [0, 1.62],
      [2.9, 1.62],
      [4.1, 3.24],
      [4.1, 2.16],
      [4.1, 1.08],
      [4.1, 0],
    ],
    p: [
      'The heart of the matter',
      'What crosses it',
      'What you hope to reach',
      'What lies beneath it',
      'What is behind you',
      'What comes next',
      'You, as you are now',
      'The people and things around you',
      'Your hopes and fears',
      'Where it leads',
    ],
  },
  iching: { n: 'I Ching', coins: 1 },
};
const spreadOf = (c) => SPREADS[c.spread] || SPREADS.way,
  dayOfDraw = (k) => k.slice(0, 10),
  AR = 1028 / 600;
const table = (s, cell) =>
  `<div class="tb" style="aspect-ratio:${s.w}/${s.h * AR}">${s.at.map(([x, y, t], p) => `<div class="cs${t ? ' tn' : ''}" style="left:${(x / s.w) * 100}%;top:${(y / s.h) * 100}%;width:${100 / s.w}%;height:${100 / s.h}%">${cell(p)}</div>`).join('')}</div>`;
const mini = (id) => {
  const s = SPREADS[id];
  if (s.coins)
    return '<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M8 7h12M24 7h12M8 13h28M8 19h28M8 25h12M24 25h12M8 31h28M8 37h12M24 37h12"/></svg>';
  const W = s.w,
    H = s.h * AR,
    k = Math.min(38 / W, 38 / H, 20),
    ox = (44 - W * k) / 2,
    oy = (44 - H * k) / 2;
  return `<svg viewBox="0 0 44 44" aria-hidden="true">${s.at
    .map(([x, y, t]) => {
      const X = ox + x * k,
        Y = oy + y * AR * k;
      return `<rect x="${X}" y="${Y}" width="${k}" height="${AR * k}" rx=".6"${t ? ` transform="rotate(90 ${X + k / 2} ${Y + (AR * k) / 2})"` : ''}/>`;
    })
    .join('')}</svg>`;
};

function ask() {
  let id = store.get('spread');
  if (!SPREADS[id]) id = 'way';
  sheet(
    `<h2>What do you want to know?</h2><textarea id="q" rows="2" maxlength="1000" placeholder="Your question" aria-label="Your question"></textarea><textarea id="cx" rows="2" maxlength="1200" style="margin-top:8px" placeholder="Anything I should know? (optional)" aria-label="Anything I should know?"></textarea><div class="sps" role="radiogroup" aria-label="Spread">${Object.keys(
      SPREADS,
    )
      .map(
        (x) =>
          `<button role="radio" class="sp" data-sp="${x}" aria-checked="${x === id}">${mini(x)}<span>${SPREADS[x].n}</span></button>`,
      )
      .join('')}</div><label class="wh"><input type="checkbox" id="tarot-history"> Use earlier related questions (optional)</label><button class="go" id="ks"></button>`,
  );
  const up = () => {
    $$('.sp').forEach((b) => b.setAttribute('aria-checked', b.dataset.sp === id));
    $('#tarot-history').parentElement.hidden = !!SPREADS[id].coins;
    $('#ks').textContent = SPREADS[id].coins ? 'Take the coins' : id === 'one' ? 'Choose my card' : 'Choose my cards';
  };
  up();
  $('.sps').onclick = (e) => {
    const b = e.target.closest('.sp');
    if (b) {
      id = b.dataset.sp;
      up();
    }
  };
  $('#ks').onclick = () => {
    store.set('spread', id);
    const q = $('#q').value.trim(),
      cx = $('#cx').value.trim();
    SPREADS[id].coins ? coins(q, cx) : pick(q, cx, id, $('#tarot-history').checked);
  };
}
/* each reading is kept under its own time, so there can be several in a day */
function keepDraw(v) {
  const id = TODAY + '-' + Date.now().toString(36);
  if (v.cards.length)
    store.set(
      'open-' + id,
      v.cards.map(() => 0),
    );
  put('draws', id, { date: TODAY, text: '', said: say(TODAY), ...v });
  if (tabOn === 'grim') grim();
  return id;
}

/* you choose your own cards from the whole deck, face down */
function pick(q, cx, id, includeHistory = false) {
  const s = SPREADS[id],
    N = s.at.length,
    deck = shuffledTarot(),
    got = [],
    hint = () => (got.length < N ? (N > 1 ? `${got.length + 1} of ${N}: ` : '') + s.p[got.length].toLowerCase() : '');
  sheet(
    `<h2>${N === 1 ? 'Choose a card' : 'Choose your cards'}</h2><p id="ht" aria-live="polite">${hint()}</p><div class="pk" style="width:min(100%,${Math.round((204 * s.w) / (s.h * AR))}px)">${table(s, (p) => `<div class="slot" data-slot="${p}"></div>`)}</div><div class="fan" id="fan">${Array.from({ length: 78 }, (_, j) => `<button class="fc" style="--r:${(((j * 37) % 7) - 3) * 1.1}deg;--y:${((j * 53) % 9) - 4}px" data-deck="${j}" aria-label="Card ${j + 1}"></button>`).join('')}</div>`,
  );
  const fan = $('#fan');
  fan.scrollLeft = (fan.scrollWidth - fan.clientWidth) / 2;
  const mark = () => $$('.slot').forEach((x, i) => x.classList.toggle('nx', i === got.length));
  mark();
  fan.onclick = (e) => {
    const b = e.target.closest('.fc');
    if (!b || got.length >= N || b.classList.contains('gone')) return;
    const p = got.length,
      slot = $(`[data-slot="${p}"]`);
    got.push(deck[Number(b.dataset.deck)]);
    const n = got.length,
      a = b.getBoundingClientRect(),
      z = slot.getBoundingClientRect();
    b.classList.add('gone');
    $('#ht').textContent = hint() || '\u00a0';
    mark();
    const fin = () => {
      slot.classList.add('in');
      if (n === N)
        setTimeout(
          () => {
            if (slot.isConnected) draws(keepDraw({ q, ctx: cx, spread: id, cards: got, includeHistory }));
          },
          reduced() ? 0 : 450,
        );
    };
    if (reduced()) return fin();
    const fl = document.createElement('div'),
      w = b.offsetWidth,
      h = b.offsetHeight,
      ax = a.left + a.width / 2,
      ay = a.top + a.height / 2;
    fl.className = 'fly';
    Object.assign(fl.style, { left: ax - w / 2 + 'px', top: ay - h / 2 + 'px', width: w + 'px', height: h + 'px' });
    document.body.append(fl);
    fl.animate(
      [
        { transform: 'none' },
        {
          transform: `translate(${z.left + z.width / 2 - ax}px,${z.top + z.height / 2 - ay}px) rotate(${s.at[p][2] ? 90 : 0}deg) scale(${slot.offsetWidth / w})`,
        },
      ],
      { duration: 520, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' },
    ).onfinish = () => {
      fl.remove();
      fin();
    };
  };
}

/* three coins, thrown six times; the hexagram grows from the bottom line up */
const COIN = (t) =>
  `<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="27.500"/><circle cx="30" cy="30" r="23.500"/><rect x="22" y="22" width="16" height="16"/>${t ? '<path d="M26 12.500h8M30 9.500v8M26 47.500h8M27 44h6M10 26v8M13.500 27v6M50 26v8M46.500 27v6"/>' : ''}</svg>`;
const linesOf = (l, cls = '') =>
  `<div class="lines ${cls}">${l.map((v, n) => `<i style="--n:${n}" class="${v % 2 ? '' : 'yin'}${v === 6 || v === 9 ? ' mv' : ''}"></i>`).join('')}</div>`;
function coins(q, cx) {
  const l = [];
  let busy = 0;
  sheet(
    `<h2>Throw the coins</h2><p id="ht" aria-live="polite">1 of 6</p><div class="hexbig" id="hx">${linesOf([], 'big')}</div><div class="coins">${[1, 0, 1].map((t) => `<div class="coin">${COIN(t)}</div>`).join('')}</div><button class="go" id="ks">Throw</button>`,
  );
  $('#ks').onclick = async () => {
    if (busy) return;
    busy = 1;
    const b = $('#ks'),
      c = [0, 0, 0].map(() => rnd(2));
    b.disabled = true;
    await Promise.all(
      $$('.coin').map((el, i) => {
        const go = reduced()
          ? Promise.resolve()
          : el
              .animate(
                [
                  { transform: 'none' },
                  { transform: `translateY(-${64 + i * 16}px) rotateX(${900 + i * 180}deg)`, offset: 0.5 },
                  { transform: `rotateX(${1800 + i * 360}deg)` },
                ],
                { duration: 900 + i * 110, easing: 'cubic-bezier(.3,.6,.4,1)' },
              )
              .finished.catch(() => {});
        setTimeout(
          () => {
            el.innerHTML = COIN(c[i]);
          },
          reduced() ? 0 : 450,
        );
        return go;
      }),
    );
    if (!$('#hx')) return;
    l.push(ichingCoinValue(c));
    const i = document.createElement('i'),
      v = l.at(-1);
    i.className = (v % 2 ? '' : 'yin') + (v === 6 || v === 9 ? ' mv' : '');
    $('#hx .lines').append(i);
    if (l.length < 6) {
      $('#ht').textContent = `${l.length + 1} of 6`;
      b.disabled = false;
      busy = 0;
    } else
      setTimeout(
        () => {
          if ($('#hx')) draws(keepDraw({ q, ctx: cx, spread: 'iching', cards: [], lines: l }));
        },
        reduced() ? 0 : 900,
      );
  };
}

function draws(k) {
  const c = S.draws[k];
  if (!c) return;
  const s = spreadOf(c),
    N = c.cards.length,
    few = N < 4,
    op = store.get('open-' + k) || c.cards.map(() => 1),
    all = op.every(Boolean),
    ci = c.lines ? castInfo(c) : null,
    nm = (i, r) => card(i).n + (r ? ', reversed' : ''),
    head = `${long(dayOfDraw(k))}. ${s.n}.`;
  const hexa =
    ci &&
    `<div class="hex">${linesOf(c.lines)}<div><b>${ci.h + 1}. ${HX[ci.h][0]}</b><p class="tx">${ci.mv.length ? 'Changing ' + (ci.mv.length === 1 ? 'line ' : 'lines ') + ci.mv.join(', ') : 'No changing lines'}</p></div></div>${ci.to >= 0 ? `<div class="hex" style="margin-top:18px">${linesOf(ichingChanged(c.lines))}<div><b>${ci.to + 1}. ${HX[ci.to][0]}</b><p class="tx">Relating hexagram</p></div></div>` : ''}`;
  sheet(`<h2>${esc(c.q || (s.coins ? 'Your hexagram' : N === 1 ? 'Your card' : 'Your cards'))}</h2><p id="ht" aria-live="polite">${all ? head : N === 1 ? 'Turn your card.' : 'Turn your cards.'}</p>${
    N
      ? `<div class="sprd${N === 1 ? ' solo' : few ? ' few' : ''}">${table(s, (p) => {
          const [i, r] = c.cards[p];
          return `<button class="tc${r ? ' rev' : ''}${op[p] ? ' open' : ''}" data-card="${p}" aria-label="${op[p] ? esc(nm(i, r)) : 'Turn card ' + (p + 1)}"><span class="face back"></span><span class="face front">${pic(i)}</span></button>${few ? `<div class="cap${op[p] ? '' : ' wait'}">${N > 1 ? `<small>${s.p[p].toLowerCase()}</small>` : ''}${card(i).n}${r ? '<small>reversed</small>' : ''}</div>` : ''}`;
        })}</div>`
      : hexa
  }
 <div id="rest"${all ? '' : ' hidden'}><div id="rd" style="margin-top:18px">${c.text ? prose(c.text) : ''}</div><button class="go" id="ask">${c.text ? 'Write it again' : s.coins ? 'Read my hexagram' : N === 1 ? 'Read my card' : 'Read my cards'}</button>
 ${c.cards.map(([i, r], p) => `${hd((few ? '' : p + 1 + '. ') + s.p[p].toLowerCase())}<p class="tx"><b>${nm(i, r)}.</b> ${mean(i, r)}</p><p class="lk">${card(i).look}</p>`).join('')}${N && ci ? hd('i ching') + hexa : ''}${ci && s.coins ? ichingSourcePanel(c) : ''}<button class="txt" id="nw">New reading</button><button class="txt" id="rm">Remove this one</button></div>`);
  if (N)
    $('.sprd').onclick = (e) => {
      const b = e.target.closest('[data-card]');
      if (!b) return;
      const p = +b.dataset.card,
        [i, r] = c.cards[p];
      if (b.classList.contains('open')) return zoom(i, r, s.p[p]);
      op[p] = 1;
      store.set('open-' + k, op);
      b.classList.add('open');
      b.setAttribute('aria-label', nm(i, r));
      b.nextElementSibling?.classList.remove('wait');
      if (!few) $('#ht').textContent = `${s.p[p]}: ${nm(i, r)}`;
      if (op.every(Boolean))
        setTimeout(
          () => {
            if ($('#rest')) {
              if (few) $('#ht').textContent = head;
              $('#rest').hidden = false;
            }
          },
          reduced() ? 0 : 850,
        );
    };
  $('#nw').onclick = ask;
  $('#ask').onclick = () => {
    const draw = S.draws[k];
    const isTarot = !s.coins && !draw.lines;
    const isIChing = !!s.coins && !!draw.lines && !draw.cards.length;
    let prompt;
    try {
      prompt = isTarot
        ? tarotPrompt({ ...draw, spread: draw.spread || 'way' }, s, store.get('oracle-profile'), S.life, tarotHistory(S.draws, k, draw))
        : isIChing ? ichingPrompt(draw, store.get('oracle-profile'), S.life) : drawn(k);
    } catch (e) { return toast(e.message || 'The spread could not be read.'); }
    compose($('#ask'), $('#rd'), prompt, (t) => put('draws', k, { ...S.draws[k], text: t,
      ...(isTarot ? { readerVersion: TAROT_VERSION } : isIChing ? { ichingReaderVersion: ICHING_VERSION } : {}) }),
      isTarot ? (t) => tarotFaults(draw, t) : isIChing ? (t) => ichingFaults(draw, t) : cardFaults(k), isTarot || isIChing);
  };
  sure($('#rm'), () => {
    put('draws', k, null);
    store.set('open-' + k, null);
    close();
    pill();
    if (tabOn === 'grim') grim();
  });
}
function zoom(i, r, p) {
  const z = $('#zoom');
  z.innerHTML = `<div class="zc"><small class="mono">${p.toLowerCase()}</small><div class="zi${r ? ' rev' : ''}">${pic(i)}</div><h2>${card(i).n}${r ? ', reversed' : ''}</h2><p>${mean(i, r)}</p><p class="lk">${card(i).look}</p></div>`;
  z.hidden = false;
  z.scrollTop = 0;
}
$('#zoom').onclick = () => ($('#zoom').hidden = true);
addEventListener(
  'keydown',
  (e) => {
    if (e.key === 'Escape') $('#zoom').hidden = true;
  },
  true,
);
