/* Your private file, opened by boot.js: the calendar, the chapters and the messages. */
const { NAT, DATA, SEALS, D, ARCS, CH, TEXTS, SLOW, PILLARS, TOWARDS, GOD, CLASH, JOIN, RISING, STAR } = ALMANAC;
/* the days covered, dates, and small helpers */
const tokyoDay = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo' }).format(new Date()),
  TK = tokyoDay(),
  KEYS = Object.keys(D).sort(),
  TODAY = D[TK] ? TK : TK < KEYS[0] ? KEYS[0] : KEYS.at(-1);
const hour = () =>
  +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tokyo', hour: '2-digit', hour12: false }).format(new Date());
const dt = (k) => new Date(k + 'T12:00Z'),
  fmt = (k, o) => dt(k).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o }),
  shift = (k, n) => {
    const t = dt(k);
    t.setUTCDate(t.getUTCDate() + n);
    return t.toISOString().slice(0, 10);
  },
  gap = (a, b) => Math.round((dt(b) - dt(a)) / 864e5),
  dm = (k) => fmt(k, { day: 'numeric', month: 'short' }).toLowerCase(),
  long = (k) => fmt(k, { weekday: 'long', day: 'numeric', month: 'long' });
const chOf = (k) =>
  Math.max(
    0,
    CH.findIndex((c) => k >= c[1] && k <= c[2]),
  );
const almanacSay = (k) => TEXTS[D[k].t],
  say = (k) => S.oracles[k]?.headline || S.days[k]?.said || almanacSay(k),
  quiet = (k) => !D[k].ph && D[k].c > 1;
let sel = TODAY,
  tabOn = 'today',
  mon = TODAY.slice(0, 7);
