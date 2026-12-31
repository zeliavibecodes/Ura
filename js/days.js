/* Days that stand out: in your favour, or better taken gently.
   A contact counts on its closest day only, so a slow planet marks one day and not a whole month. */
const DAY_PLANET = { Jupiter: 3, Saturn: 3, Mars: 2.5, Sun: 2, Venus: 2, Mercury: 1.2 };
const DAY_POINT = { Sun: 1.5, Moon: 1.5, rising: 1.5 };
const DAY_ENOUGH = 2.9;
/* by planet: [in your favour], [go gently]. They take turns, so the same line never comes twice in a row. */
const DAY_WORDS = {
  Jupiter: [
    ['Things open up easily today, so ask for what you want and say yes to something bigger than usual.', 'Good luck is closer than it looks today, so take the chance when somebody offers it.'],
    ['It is tempting to promise too much today, so leave yourself some room before you agree.', 'Everything can look bigger than it is today, so sleep on it before you spend or sign.'],
  ],
  Saturn: [
    ['What you decide today is likely to last, so choose the thing you really want to keep.', 'Patience pays off today, so give your time to something you want to build slowly.'],
    ['Today can feel heavier than usual, so do the one thing that matters and let the rest wait.', 'You may feel you have to carry it all today, so ask somebody to take a corner of it.'],
  ],
  Mars: [
    ['You have plenty of energy today, so use it on something you have been wanting to start.', 'You can be braver than usual today, so do the thing you keep putting off.', 'Your body wants to move today, so go out and let your head catch up later.'],
    ['Tempers are short today, so give yourself a moment before you answer.', 'Rushing will cost you more than it saves today, so take the slower way.'],
  ],
  Sun: [
    ['You are easy to notice today, so be where people can see you.', 'People listen to you today, so say what you have been wanting to say.', 'You feel most like yourself today, so choose the plan that you would pick on your own.'],
    ['You may feel pulled in two directions today, so pick one and forgive yourself for the other.', 'What you want and what others want may not match today, so leave a little room for both.', 'You could feel overlooked today, so do something that makes you proud in private.'],
  ],
  Venus: [
    ['People are warm to you today, so spend it with someone you love or on something beautiful.', 'It is a lovely day to be with others, so invite someone and keep the evening free.', 'Your eye is good today, so buy the thing, choose the colour or start making something.'],
    ['You may want more from someone than they can give today, so be kind to yourself first.', 'It is easy to spend for comfort today, so wait until tomorrow and see if you still want it.'],
  ],
  Mercury: [
    ['Words come easily today, so have the conversation or write the message.', 'Your mind is quick today, so read, plan or learn something new.'],
    ['It is easy to be misunderstood today, so say it twice or save it for tomorrow.', 'Small details slip away today, so check the time and the address once more.'],
  ],
  lucky: [
    ['This is one of the luckiest days of the year, so begin something you care about.', 'Luck is on your side today, so open the account, sign the paper or plant the first seed.'],
  ],
};
const dayTone = ([p, a]) => (a === 'meets' ? (p === 'Saturn' || p === 'Mars' ? -1 : 1) : a === 'trine' || a === 'sextile' ? 1 : -1);
function standoutDays(days, eclipses = {}) {
  const keys = Object.keys(days).sort(),
    near = (k, n) => days[new Date(Date.parse(k + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10)],
    orb = (d, h) => d?.hits.find((x) => x[0] === h[0] && x[1] === h[1] && x[2] === h[2])?.[3] ?? Infinity,
    out = {},
    turn = {};
  for (const k of keys) {
    const d = days[k];
    if (eclipses[k]) {
      const [, text, good, short] = eclipses[k];
      out[k] = { good: !!good, text: short || text };
      continue;
    }
    let sum = 0,
      top = null;
    const add = (s, why) => {
      sum += s;
      if (why && (!top || Math.abs(s) > Math.abs(top.s))) top = { s, why };
    };
    for (const h of d.hits) {
      if (h[0] === 'Moon') {
        add(0.25 * dayTone(h));
        continue;
      }
      /* the closest day of the contact; the first or last day of the calendar cannot be judged */
      if (!near(k, -1) || !near(k, 1) || h[3] > 0.35 || orb(near(k, -1), h) <= h[3] || orb(near(k, 1), h) < h[3]) continue;
      add((DAY_PLANET[h[0]] || 0) * (DAY_POINT[h[2]] || 1) * dayTone(h), h[0]);
    }
    if (d.tags.includes('天赦日')) add(3.5, 'lucky');
    else if (d.tags.length) add(0.4);
    if (d.rok === '大安') add(0.4);
    if (d.rok === '仏滅') add(-0.4);
    if (!top || Math.abs(sum) < DAY_ENOUGH || sum * top.s < 0) continue;
    const good = sum > 0,
      lines = DAY_WORDS[top.why][good ? 0 : 1],
      n = top.why + good;
    turn[n] = (turn[n] ?? -1) + 1;
    out[k] = { good, text: lines[turn[n] % lines.length] };
  }
  return out;
}
const STANDOUT = typeof D === 'undefined' ? {} : standoutDays(D, EC);
