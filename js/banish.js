/* ---------- banish: written, folded three times away from you, turned counterclockwise between folds, and burned ---------- */
let bx = null;
function banishing() {
  const P = Math.min(264, innerWidth - 84);
  sheet(
    `<h2>What do you want to banish?</h2><p id="bh">Write it down, fold it away from you three times, and burn it.</p><div class="stage" id="stg"><textarea id="bt" class="ppr" maxlength="110" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="What do you want to banish?" style="width:${P}px;height:${P}px"></textarea></div><button class="go" id="ks">Fold it away</button>`,
  );
  bx = { w: P, h: P, n: 0, busy: false, text: '' };
  const g = $('#stg');
  $('#ks').onclick = stepBanish;
  let y = 0,
    x = 0;
  g.addEventListener(
    'touchstart',
    (e) => {
      y = e.touches[0].clientY;
      x = e.touches[0].clientX;
    },
    { passive: true },
  );
  g.addEventListener(
    'touchend',
    (e) => {
      const dy = e.changedTouches[0].clientY - y,
        dx = e.changedTouches[0].clientX - x;
      if (dy < -36 && Math.abs(dy) > 1.4 * Math.abs(dx) && bx && bx.n < 3 && document.activeElement !== $('#bt'))
        stepBanish();
    },
    { passive: true },
  );
}
const ease3 = 'cubic-bezier(.45,.05,.25,1)',
  play = (el, k, ms, e = ease3) =>
    reduced()
      ? Promise.resolve()
      : el.animate(k, { duration: ms, easing: e, fill: 'forwards' }).finished.catch(() => {});
const layers = (n) =>
  Array.from({ length: n }, (_, i) => `0 ${i + 1}px 0 ${i % 2 ? '#F1EDE0' : '#CFC8B4'}`)
    .concat(`0 ${n + 8}px ${18 + n * 2}px rgba(0,0,0,.35)`)
    .join(',');
/* the paper as two halves, so the lower one can lift, turn over and land on the upper one */
function paper() {
  const { w, h, n, text } = bx,
    t = (o) => (text ? `<span class="pt" style="width:${w}px;height:${w}px;top:${o}px">${esc(text)}</span>` : '');
  $('#pp')?.remove();
  $('#stg').insertAdjacentHTML(
    'beforeend',
    `<div id="pp" style="width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px"><div class="hf ppr" style="height:${h / 2}px">${t(0)}</div><div class="fl" style="top:${h / 2 - 0.5}px;height:${h / 2 + 0.5}px"><div class="sd ppr" style="background:#EFEBDE;box-shadow:${layers(2 ** n)}">${t(-h / 2)}</div><div class="sd bk ppr"></div></div></div>`,
  );
  return $('#pp');
}
async function stepBanish() {
  if (!bx || bx.busy) return;
  const b = $('#ks'),
    mine = bx;
  if (bx.n === 0) {
    const t = $('#bt'),
      v = t.value.trim();
    if (!v) {
      t.focus();
      return;
    }
    t.blur();
    bx.text = v;
    t.value = '';
    t.remove();
    $('#stg').style.touchAction = 'none';
    paper();
  }
  if (bx.n === 3) return burnIt();
  bx.busy = true;
  b.disabled = true;
  let p = bx.n === 0 ? $('#pp') : paper();
  const live = () => bx === mine && $('#stg');
  await play(p.querySelector('.fl'), [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(180deg)' }], 780);
  if (!live()) return;
  bx.text = '';
  bx.h /= 2;
  bx.n++;
  const up = -bx.h / 2;
  p = paper();
  /* counterclockwise quarter turn, coming a little closer each time */
  const turn = bx.n < 3,
    k = bx.n === 1 ? 1 : bx.n === 2 ? 1.3 : 1.12;
  await play(
    p,
    [{ transform: `translateY(${up}px)` }, { transform: `translateY(0) rotate(${turn ? -90 : 0}deg) scale(${k})` }],
    turn ? 640 : 420,
  );
  if (!live()) return;
  if (turn) [bx.w, bx.h] = [bx.h, bx.w];
  bx.w *= k;
  bx.h *= k;
  paper();
  bx.busy = false;
  b.disabled = false;
  b.textContent = ['', 'Fold it again', 'Fold it once more', 'Burn it'][bx.n];
}
function goneNow() {
  const g = $('#stg');
  if (!g) return;
  const p = document.createElement('p');
  p.className = 'gn';
  p.textContent = 'It is gone.';
  g.append(p);
  const b = $('#ks');
  b.textContent = 'Close';
  b.disabled = false;
  b.onclick = close;
  bx = null;
}
function burnIt() {
  const mine = bx,
    b = $('#ks'),
    g = $('#stg'),
    { w, h } = bx;
  bx.busy = true;
  b.disabled = true;
  $('#pp')?.remove();
  if (reduced()) return goneNow();
  const cv = document.createElement('canvas'),
    W = g.clientWidth,
    H = g.clientHeight,
    r = Math.min(2, devicePixelRatio || 1);
  cv.id = 'bancv';
  cv.width = W * r;
  cv.height = H * r;
  g.append(cv);
  const c = cv.getContext('2d');
  c.scale(r, r);
  const pw = Math.round(w * r),
    ph = Math.round((h + 8) * r),
    ox = W / 2 - w / 2,
    oy = H / 2 - h / 2,
    off = document.createElement('canvas');
  off.width = pw;
  off.height = ph;
  const o = off.getContext('2d'),
    img = o.createImageData(pw, ph),
    px = img.data;
  /* soft noise, so the edge of the fire is never a straight line */
  const N = 24,
    gr = Array.from({ length: (N + 1) * (N + 1) }, Math.random),
    sm = (t) => t * t * (3 - 2 * t),
    ns = (x, y) => {
      const X = Math.floor(x),
        Y = Math.floor(y),
        a = sm(x - X),
        d = sm(y - Y),
        q = (i, j) => gr[(j % N) * (N + 1) + (i % N)];
      return (q(X, Y) * (1 - a) + q(X + 1, Y) * a) * (1 - d) + (q(X, Y + 1) * (1 - a) + q(X + 1, Y + 1) * a) * d;
    };
  const F = new Float32Array(pw * ph),
    base = new Uint8Array(pw * ph),
    far = Math.hypot(pw * 0.86, ph) * 0.96;
  for (let y = 0; y < ph; y++)
    for (let x = 0; x < pw; x++) {
      const i = y * pw + x;
      F[i] =
        0.06 +
        (0.72 * Math.hypot(x - pw * 0.86, (y - ph) * 1.0)) / far +
        0.2 * ns(x / (34 * r), y / (34 * r)) +
        0.09 * ns(x / (11 * r) + 5, y / (11 * r) + 3) +
        0.035 * ns(x / (3.2 * r) + 9, y / (3.2 * r) + 7) +
        0.012 * Math.random();
      const edge = y > h * r ? (Math.floor((y - h * r) / r) % 2 ? 18 : 58) : 0;
      base[i] = 240 - edge - Math.random() * 7 - (y < 2 || x < 2 ? 10 : 0);
    }
  const dark = matchMedia('(prefers-color-scheme: dark)').matches,
    fire = [],
    spark = [],
    T = 4600;
  let t0,
    last = 0;
  const frame = (n) => {
    if (bx !== mine || !cv.isConnected) return;
    t0 ??= n;
    const ms = n - t0,
      dtm = Math.min(0.05, (ms - last) / 1000);
    last = ms;
    const t = (ms / T) * 1.24,
      front = [];
    if (t < 1.3) {
      for (let i = 0; i < F.length; i++) {
        const d = F[i] - t,
          j = i * 4,
          v = base[i];
        if (d < 0) {
          const ash = d > -0.05 && (i * 7919) % 97 < 9;
          px[j] = px[j + 1] = px[j + 2] = ash ? 92 : 0;
          px[j + 3] = ash ? 150 * (1 + d / 0.05) : 0;
          continue;
        }
        px[j + 3] = 255;
        if (d < 0.014) {
          px[j] = 255;
          px[j + 1] = 170 + 60 * Math.random();
          px[j + 2] = 90;
          if (Math.random() < 0.012) front.push(i);
        } else if (d < 0.034) {
          const q = (d - 0.014) / 0.02;
          px[j] = 235 - 190 * q;
          px[j + 1] = 78 - 60 * q;
          px[j + 2] = 40 - 26 * q;
        } else if (d < 0.06) {
          px[j] = 30;
          px[j + 1] = 22;
          px[j + 2] = 18;
        } else if (d < 0.19) {
          const q = (d - 0.06) / 0.13,
            z = q * q * (3 - 2 * q);
          px[j] = 44 + (v - 44) * z;
          px[j + 1] = 28 + (v - 4 - 28) * z;
          px[j + 2] = 18 + (v - 16 - 18) * z;
        } else {
          px[j] = v;
          px[j + 1] = v - 4;
          px[j + 2] = v - 16;
        }
      }
      o.putImageData(img, 0, 0);
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.clearRect(0, 0, W, H);
    if (t < 1.3) {
      c.save();
      if (front.length) {
        c.shadowColor = dark ? 'rgba(229,73,47,.55)' : 'rgba(178,58,40,.3)';
        c.shadowBlur = 26 * r;
      }
      c.drawImage(off, ox, oy, pw / r, ph / r);
      c.restore();
    }
    for (const i of front.slice(0, 16)) {
      const x = ox + (i % pw) / r,
        y = oy + Math.floor(i / pw) / r;
      fire.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 14,
        vy: -38 - Math.random() * 64,
        s: (dark ? 5 : 4) + Math.random() * 7,
        a: 0,
        l: 0.38 + Math.random() * 0.42,
      });
      if (Math.random() < 0.16)
        spark.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 26,
          vy: -34 - Math.random() * 62,
          a: 0,
          l: 1.2 + Math.random() * 1.5,
          p: Math.random() * 6,
        });
    }
    c.globalCompositeOperation = dark ? 'lighter' : 'source-over';
    for (let i = fire.length - 1; i >= 0; i--) {
      const p = fire[i];
      p.a += dtm;
      if (p.a > p.l) {
        fire.splice(i, 1);
        continue;
      }
      const q = p.a / p.l,
        s = p.s * (1 - q * 0.75);
      p.x += (p.vx + Math.sin(ms / 90 + p.y / 9) * 14) * dtm;
      p.y += p.vy * dtm;
      const gd = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, s),
        al = (1 - q) * (dark ? 0.42 : 0.3);
      dark
        ? (gd.addColorStop(0, q < 0.35 ? `rgba(255,214,140,${al})` : `rgba(238,110,52,${al})`),
          gd.addColorStop(0.5, `rgba(216,66,36,${al * 0.6})`),
          gd.addColorStop(1, 'rgba(178,58,40,0)'))
        : (gd.addColorStop(0, q < 0.5 ? `rgba(255,196,92,${al})` : `rgba(244,140,60,${al})`),
          gd.addColorStop(0.55, `rgba(240,128,56,${al * 0.5})`),
          gd.addColorStop(1, 'rgba(240,120,60,0)'));
      c.fillStyle = gd;
      c.beginPath();
      c.ellipse(p.x, p.y, s * 0.48, s * 1.4, 0, 0, 7);
      c.fill();
    }
    for (let i = spark.length - 1; i >= 0; i--) {
      const p = spark[i];
      p.a += dtm;
      if (p.a > p.l) {
        spark.splice(i, 1);
        continue;
      }
      p.x += (p.vx + Math.sin(ms / 260 + p.p) * 20) * dtm;
      p.y += p.vy * dtm;
      c.globalAlpha = 1 - p.a / p.l;
      c.fillStyle = dark ? '#FF9A5C' : '#B23A28';
      c.fillRect(p.x, p.y, 1.5, 1.5);
    }
    c.globalAlpha = 1;
    if (t >= 1.3 && !fire.length && !spark.length) {
      cv.remove();
      goneNow();
      return;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
