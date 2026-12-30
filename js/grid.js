/* ---------- one line grid, three shapes: tunnel, calendar, room ---------- */
const bg = $('#bg'),
  U = 24,
  V = 18;
let W = 0,
  H = 0,
  cell = 50,
  w = [1, 0, 0],
  trav = 0,
  anchor = { x: 195, y: 300, r: 140 },
  cal = { top: 240, bot: 560 },
  gr = 0;
let seed = 5;
const grnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  SPECK = Array.from({ length: 170 }, () => [grnd() * U, grnd() * 9, grnd()]);
function P(u, v) {
  let X = 0,
    Y = 0;
  if (w[0] > 0) {
    const f = Math.max(v, -1),
      r = anchor.r * Math.pow(1.19, f),
      a = 1.5708 - ((u - 11.5) / U) * 6.28318 + f * 0.075 * (1 - w[1]),
      k = r - anchor.r;
    X += w[0] * (anchor.x - k * 0.16 + r * Math.cos(a));
    Y += w[0] * (anchor.y - k * 0.13 + r * Math.sin(a));
  }
  if (w[1] > 0) {
    X += w[1] * (W / 2 - 3.5 * cell + cell * (u - 8));
    Y += w[1] * (cal.top - scrollY + cell * (v - 5));
  }
  if (w[2] > 0) {
    const s = Math.pow(1.15, v),
      hw = W * 0.21,
      hh = H * 0.235,
      q = (((u - 9) % U) + U) % U,
      e = Math.floor(q / 6),
      t = ((q - 6 * e) / 6) * 2 - 1,
      p = [
        [t, 1],
        [1, -t],
        [-t, -1],
        [-1, t],
      ][e % 4];
    X += w[2] * (W / 2 + p[0] * hw * s);
    Y += w[2] * (H * 0.44 + p[1] * hh * s - scrollY * 0.5);
  }
  return [X, Y];
}
function drawGrid() {
  gr = 0;
  const r = Math.min(3, devicePixelRatio || 2);
  if (bg.width !== Math.round(W * r) || bg.height !== Math.round(H * r)) {
    bg.width = Math.round(W * r);
    bg.height = Math.round(H * r);
  }
  const c = bg.getContext('2d');
  c.setTransform(r, 0, 0, r, 0, 0);
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, W, H);
  const dark = matchMedia('(prefers-color-scheme: dark)').matches,
    ink = dark ? '255,255,255' : '0,0,0',
    base = dark ? 0.5 : 0.26,
    fr = trav - Math.floor(trav);
  c.lineWidth = 0.8;
  const seg = w[1] > 0.999 ? 1 : w[2] > 0.999 ? U : 120;
  for (let k = -1; k < V; k++) {
    const v = k + fr;
    if (v < 0 && w[1] < 0.5) continue;
    c.strokeStyle = `rgba(${ink},${base * Math.min(1, v < 0 ? 1 : 0.45 + v * 0.3 + w[1])})`;
    c.beginPath();
    for (let i = 0; i <= seg; i++) {
      const q = P((i / seg) * (U - (w[1] > 0.999 ? 0 : 0.0001)), v);
      i ? c.lineTo(...q) : c.moveTo(...q);
    }
    c.stroke();
  }
  c.strokeStyle = `rgba(${ink},${base})`;
  for (let i = 0; i < U; i++) {
    c.beginPath();
    for (let k = 0; k <= V * 2; k++) {
      const q = P(i, k / 2);
      k ? c.lineTo(...q) : c.moveTo(...q);
    }
    c.stroke();
  }
  if (w[2] > 0.01) {
    c.strokeStyle = `rgba(${ink},${base * w[2]})`;
    const hw = W * 0.21,
      hh = H * 0.235,
      cy = H * 0.44 - scrollY * 0.5;
    for (let i = 1; i < 6; i++) {
      const x = W / 2 - hw + (hw * i) / 3,
        y = cy - hh + (hh * i) / 3;
      c.beginPath();
      c.moveTo(x, cy - hh);
      c.lineTo(x, cy + hh);
      c.moveTo(W / 2 - hw, y);
      c.lineTo(W / 2 + hw, y);
      c.stroke();
    }
  }
  if (w[0] > 0.01)
    for (const [u, v, a] of SPECK) {
      const q = P(u, v + fr);
      c.fillStyle = `rgba(${ink},${(0.25 + 0.6 * a) * w[0]})`;
      c.fillRect(q[0], q[1], 1, 1);
    }
  /* fade out before the reading text, as in Yomu */
  c.globalCompositeOperation = 'destination-in';
  const g = c.createLinearGradient(0, 0, 0, H),
    flat = w[1],
    m = (a, b) => a + (b - a) * flat,
    cl = (x) => Math.max(0, Math.min(1, x));
  const t0 = cl(m(0, (cal.top - scrollY - 2.2 * cell) / H)),
    t1 = cl(m(0.02, (cal.top - scrollY - 2 * cell) / H)),
    b0 = cl(m(0.34 - 0.1 * w[2] - scrollY / H, (cal.bot - scrollY) / H)),
    b1 = cl(m(0.62 - 0.24 * w[2] - scrollY / H, (cal.bot - scrollY + cell * 0.9) / H));
  g.addColorStop(0, `rgba(0,0,0,${m(1, cal.top - scrollY - 2 * cell <= 0 ? 1 : 0.22)})`);
  g.addColorStop(Math.max(0, t0), `rgba(0,0,0,${m(1, cal.top - scrollY - 2 * cell <= 0 ? 1 : 0.22)})`);
  g.addColorStop(Math.max(t0, t1), '#000');
  g.addColorStop(Math.max(t1, b0), b0 > 0 ? '#000' : 'transparent');
  g.addColorStop(Math.max(b0, b1, t1), 'transparent');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}
const redraw = () => {
  if (!gr) gr = requestAnimationFrame(drawGrid);
};
function measure() {
  W = innerWidth;
  H = innerHeight;
  cell = (Math.min(W, 520) - 40) / 7;
  const s = $('#sigil').getBoundingClientRect();
  if (s.width) anchor = { x: s.left + s.width / 2, y: s.top + scrollY + s.height / 2, r: s.width / 2 + 9 };
  const g = $('.gd')?.getBoundingClientRect();
  if (g?.height) cal = { top: g.top + scrollY, bot: g.bottom + scrollY };
}
let ar = 0;
function anim(to, travel, ms) {
  const run = ++ar,
    f = [...w],
    t0 = performance.now(),
    p0 = trav,
    b0 = { ...cal };
  if (reduced()) {
    w = to;
    redraw();
    return;
  }
  const step = (n) => {
    if (run !== ar) return;
    const q = Math.min(1, (n - t0) / ms),
      e = q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
    w = to.map((x, i) => f[i] + (x - f[i]) * e);
    trav = p0 + travel * (1 - Math.pow(1 - q, 3));
    if (q === 1) trav = 0;
    drawGrid();
    if (q < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
addEventListener('scroll', redraw, { passive: true });
addEventListener('resize', () => {
  measure();
  redraw();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  redraw();
  if (sealK) paint(SEALS[sealK]);
});
