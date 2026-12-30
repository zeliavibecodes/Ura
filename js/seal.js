/* The seal on Today: the sky of the day drawn in ink on a canvas. */
function seal(c, S, v, nat, asc, ink, accent) {
  // v: 7 longitudes, 7 earlier longitudes, micro-season 0-71, Sun-Moon angle
  const pos = v.slice(0, 7),
    back = v.slice(7, 14),
    ko = v[14],
    el = v[15];
  const C = S / 2,
    k = S / 200,
    TAU = Math.PI * 2,
    W = ink || '#FFFFFF',
    A = accent || W,
    T = Math.sqrt(k) * 0.72;
  const ang = (l) => ((180 - (l - asc)) * Math.PI) / 180;
  const at = (l, r) => [C + r * k * Math.cos(ang(l)), C + r * k * Math.sin(ang(l))];
  let seed = 7 + ko * 31 + el;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const line = (a, b, w, al) => {
    c.globalAlpha = al;
    c.lineWidth = Math.max(0.33, w * T);
    c.strokeStyle = W;
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.lineTo(b[0], b[1]);
    c.stroke();
  };
  const ring = (r, w, al, dash) => {
    c.globalAlpha = al;
    c.lineWidth = Math.max(0.33, w * T);
    c.strokeStyle = W;
    if (dash) c.setLineDash(dash.map((x) => x * k));
    c.beginPath();
    c.arc(C, C, r * k, 0, TAU);
    c.stroke();
    c.setLineDash([]);
  };
  const disc = (p, r, al, col) => {
    c.globalAlpha = al;
    c.fillStyle = col || W;
    c.beginPath();
    c.arc(p[0], p[1], r * k, 0, TAU);
    c.fill();
  };
  const full = S >= 70; // the Lock Screen gets the bold lines only
  // grain: stippled band, denser as the Moon grows
  const lit = (1 - Math.cos((el * Math.PI) / 180)) / 2;
  for (let i = 0; full && i < (900 + 1600 * lit) * Math.min(2, k); i++) {
    const r = 73 + 12.5 * rnd() * rnd(),
      l = rnd() * 360;
    disc(at(l, r), (0.2 + 0.45 * rnd() * rnd()) / Math.sqrt(Math.max(1, k)), 0.2 + 0.6 * rnd());
  }
  if (full) for (let i = 0; i < 180; i++) line(at(i * 2, i % 5 ? 70.6 : 69.4), at(i * 2, 72), 0.35, 0.5);
  if (S >= 150) {
    c.font = Math.round(7 * k) + 'px ui-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = A;
    for (let i = 0; i < 12; i++) {
      const q = at(i * 30 + 15, 79);
      c.globalCompositeOperation = 'destination-out';
      disc(q, 5.4, 1);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      c.fillStyle = A;
      c.fillText(String.fromCharCode(0x2648 + i) + '\uFE0E', q[0], q[1]);
    }
  }
  ring(98, 0.9, 1);
  if (full) {
    ring(95, 0.4, 0.7);
    ring(86, 0.4, 0.7);
    ring(72, 0.5, 0.8);
    ring(69, 0.4, 0.5, [0.8, 2.2]);
    for (let i = 0; i < 72; i++)
      line(
        at(i * 5, i === ko ? 82 : i % 6 ? 92 : 89),
        at(i * 5, i === ko ? 98 : 95),
        i === ko ? 2.6 : 0.5,
        i === ko ? 1 : 0.75,
      );
    for (let i = 0; i < 12; i++) {
      line(at(i * 30, 72), at(i * 30, 86), 0.5, 0.8);
      disc(at(i * 30 + 15, 90), 0.9, 0.9);
    }
  }
  // trails: where each planet has just been, one orbit each
  for (let i = 0; full && i < 7; i++) {
    const r = 66 - i * 4.6;
    ring(r, 0.25, 0.18);
    let d = ((pos[i] - back[i] + 540) % 360) - 180;
    if (Math.abs(d) < 5) d = d < 0 ? -5 : 5;
    for (let s = 0; s < 42; s++)
      line(
        at(pos[i] - d + (d * s) / 42, r),
        at(pos[i] - d + (d * (s + 1)) / 42, r),
        0.3 + (1.1 * s) / 42,
        0.1 + (0.8 * s) / 42,
      );
    disc(at(pos[i], r), 1.5, 1);
  }
  // web: today's planets touching the birth chart
  for (const p of full ? pos : [])
    for (const n of nat) {
      const sep = Math.abs(((p - n + 540) % 360) - 180);
      if ([0, 60, 90, 120, 180].some((x) => Math.abs(sep - x) < 7)) {
        c.strokeStyle = A;
        line(at(p, 37), at(n, 37), 0.4, 0.4);
        disc(at(p, 37), 0.8, 0.8);
      }
    }
  for (const n of full ? nat : []) {
    const q = at(n, 37);
    c.globalAlpha = 1;
    c.strokeStyle = A;
    c.lineWidth = Math.max(0.33, 0.7 * T);
    c.beginPath();
    c.arc(q[0], q[1], 2 * k, 0, TAU);
    c.stroke();
  }
  // the sigil itself, double struck
  const pts = pos.map((l, i) => at(l, 66 - i * 4.6));
  for (let i = 1; i < 7; i++) line(pts[i - 1], pts[i], 1.15, 1);
  c.globalAlpha = 1;
  c.strokeStyle = W;
  c.lineWidth = T;
  c.beginPath();
  c.arc(pts[0][0], pts[0][1], 3.6 * k, 0, TAU);
  c.stroke();
  const [x, y] = pts[6],
    [u, w] = pts[5],
    len = Math.hypot(x - u, y - w) || 1,
    dx = (-(y - w) / len) * 6 * k,
    dy = ((x - u) / len) * 6 * k;
  line([x - dx * 0.7, y - dy * 0.7], [x + dx * 0.7, y + dy * 0.7], 1.15, 1);
  // the Moon at the centre, red when new or full
  const red = lit < 0.02 || lit > 0.98,
    R = full ? 17 : 14,
    col = red ? '#B23A28' : W;
  c.globalCompositeOperation = 'destination-out';
  disc([C, C], R + 1.5, 1);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.strokeStyle = col;
  c.lineWidth = Math.max(0.4, 0.6 * T);
  c.beginPath();
  c.arc(C, C, R * k, 0, TAU);
  c.stroke();
  const wax = el < 180,
    t = Math.cos((el * Math.PI) / 180);
  const craters = [
    [-0.3, -0.35, 0.26],
    [0.34, 0.12, 0.19],
    [-0.08, 0.45, 0.14],
    [0.42, -0.42, 0.1],
    [-0.52, 0.16, 0.12],
  ];
  for (let i = 0; i < 1500; i++) {
    const a1 = rnd() * TAU,
      r1 = Math.sqrt(rnd()) * R,
      x1 = r1 * Math.cos(a1),
      y1 = r1 * Math.sin(a1),
      h = Math.sqrt(R * R - y1 * y1);
    const sunlit = wax ? x1 > t * h : x1 < -t * h;
    const dark = craters.some(([p, q, m]) => Math.hypot(x1 / R - p, y1 / R - q) < m);
    disc([C + x1 * k, C + y1 * k], 0.28, sunlit ? (dark ? 0.25 : 0.35 + (0.65 * r1) / R) : 0.07, col);
  }
  if (red && lit < 0.02) disc([C, C], 3, 1, col);
  c.globalAlpha = 1;
}
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let sealRun = 0,
  sealK = null,
  sealCtx = null;
const SS = 340;
const orbit = (i) => 66 - i * 4.6,
  spot = (l, r) => {
    const a = ((180 - (l - DATA.asc)) * Math.PI) / 180,
      k = SS / 200;
    return [SS / 2 + r * k * Math.cos(a), SS / 2 + r * k * Math.sin(a)];
  };
function paint(v, mark) {
  const c = sealCtx,
    css = getComputedStyle(document.documentElement),
    gold = css.getPropertyValue('--muted').trim();
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.setLineDash([]);
  c.clearRect(0, 0, SS, SS);
  seal(c, SS, v, NAT, DATA.asc, css.getPropertyValue('--ink').trim(), gold);
  if (mark != null) {
    const [x, y] = mark < 0 ? [SS / 2, SS / 2] : spot(v[mark], orbit(mark));
    c.globalAlpha = 1;
    c.strokeStyle = css.getPropertyValue('--red').trim();
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(x, y, mark < 0 ? 33 : 9, 0, 7);
    c.stroke();
  }
}
// the seal as it stood a day earlier, worked back from each planet's trail
const dayBefore = (v) => v.map((x, i) => (i < 7 ? x - (((x - v[7 + i] + 540) % 360) - 180) / (i === 1 ? 7 : 30) : x));
function drawSeal(k, mode) {
  const run = ++sealRun,
    e = document.createElement('canvas'),
    r = Math.min(3, window.devicePixelRatio || 2);
  e.width = e.height = SS * r;
  e.setAttribute('role', 'img');
  e.setAttribute('aria-label', "The day's seal");
  sealCtx = e.getContext('2d');
  sealCtx.scale(r, r);
  sealK = k;
  $('#sigil').replaceChildren(e);
  const v = SEALS[k],
    c = sealCtx;
  if (mode === 'now' || reduced()) {
    paint(v);
    return Promise.resolve(true);
  }
  const from = mode === 'rite' ? dayBefore(v) : v,
    ops = [],
    css = getComputedStyle(document.documentElement);
  seal(
    new Proxy(
      {},
      {
        get:
          (_, p) =>
          (...a) =>
            ops.push([p, a]),
        set: (_, p, x) => (ops.push([p, x, 1]), true),
      },
    ),
    SS,
    from,
    NAT,
    DATA.asc,
    css.getPropertyValue('--ink').trim(),
    css.getPropertyValue('--muted').trim(),
  );
  const run1 = (a, b) => {
    for (let i = a; i < b; i++) {
      const o = ops[i];
      o.length === 3 ? (c[o[0]] = o[1]) : c[o[0]](...o[1]);
    }
  };
  // find the eight strokes of the sigil, which sit just before the Moon is cut out
  let moon = ops.length;
  for (let i = ops.length - 1; i >= 0; i--)
    if (ops[i][0] === 'globalCompositeOperation' && ops[i][1] === 'destination-out') {
      moon = i;
      break;
    }
  const st = [];
  for (let i = 0; i < moon; i++) if (ops[i][0] === 'stroke') st.push(i);
  const sig = st.length > 9 ? st[st.length - 9] + 1 : moon,
    parts = [];
  for (let a = sig, j = st.length - 8; j < st.length && st.length > 9; j++) {
    parts.push([a, st[j] + 1]);
    a = st[j] + 1;
  }
  const T = mode === 'rite' ? [1500, 1700, 900, 1700] : [380, 520, 260, 0],
    ease = (t) => 1 - (1 - t) * (1 - t);
  return new Promise((done) => {
    let t0,
      at = 0,
      pd = 0;
    const frame = (now) => {
      if (run !== sealRun) return done(false);
      t0 ??= now;
      const ms = now - t0;
      if (ms < T[0]) {
        const to = Math.floor(ease(ms / T[0]) * sig);
        run1(at, to);
        at = to;
      } else if (ms < T[0] + T[1]) {
        if (at < sig) {
          run1(at, sig);
          at = sig;
        }
        const f = ((ms - T[0]) / T[1]) * parts.length,
          u = Math.min(parts.length - 1, Math.floor(f));
        while (pd < u) {
          run1(...parts[pd]);
          pd++;
        }
        const [a, b] = parts[u],
          m = ops.slice(a, b).find((o) => o[0] === 'moveTo'),
          l = ops.slice(a, b).find((o) => o[0] === 'lineTo');
        if (m && l) {
          for (let i = a; i < b; i++) if (ops[i].length === 3) c[ops[i][0]] = ops[i][1];
          const t = ease(f - u);
          c.beginPath();
          c.moveTo(...m[1]);
          c.lineTo(m[1][0] + (l[1][0] - m[1][0]) * t, m[1][1] + (l[1][1] - m[1][1]) * t);
          c.stroke();
        }
      } else if (ms < T[0] + T[1] + T[2]) {
        if (at < sig) {
          run1(at, sig);
          at = sig;
        }
        while (pd < parts.length) {
          run1(...parts[pd]);
          pd++;
        }
        at = Math.max(at, moon);
        const to = moon + Math.floor(((ms - T[0] - T[1]) / T[2]) * (ops.length - moon));
        run1(at, to);
        at = to;
      } else if (ms < T[0] + T[1] + T[2] + T[3]) {
        const q = (ms - T[0] - T[1] - T[2]) / T[3],
          t = q < 0.5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q);
        paint(v.map((x, i) => (i < 7 ? from[i] + (x - from[i]) * t : x)));
      } else {
        paint(v);
        return done(true);
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
