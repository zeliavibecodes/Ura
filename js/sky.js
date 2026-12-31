/* Reading a day: planets, the four pillars, directions of the month, and the 64 hexagrams. */
const SG = 'Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(' ');
const PL = 'Sun Moon Mercury Venus Mars Jupiter Saturn'.split(' '),
  GL = ['☉', '☽', '☿', '♀', '♂', '♃', '♄'];
const tone = (h) => (h[1] === 'meets' ? 'meet' : h[1] === 'trine' || h[1] === 'sextile' ? 'easy' : 'hard');
const VB = { meets: 'is on', sextile: 'supports', trine: 'flows with', square: 'strains', opposite: 'opposes' };
const hits = (d) => d.hits.slice().sort((a, b) => (a[0] === 'Moon') - (b[0] === 'Moon') || a[3] - b[3]);
const HOUSE = [
  'yourself and your body',
  'money and what you own',
  'messages, errands and siblings',
  'home and family',
  'play, creativity and children',
  'daily work and health',
  'partnership',
  'shared money and deep matters',
  'travel and learning',
  'career and reputation',
  'friends and groups',
  'rest and private matters',
];
const area = (d) => HOUSE[(SG.indexOf(d.moon) - SG.indexOf(RISING) + 12) % 12];
const ST = '甲乙丙丁戊己庚辛壬癸',
  EL = ['wood', 'wood', 'fire', 'fire', 'earth', 'earth', 'metal', 'metal', 'water', 'water'];

function bazi(d) {
  const g = GOD[d.gz[0]],
    b = d.gz[1];
  return {
    g,
    branch: CLASH[b]
      ? `${b} clashes with your ${CLASH[b]}, so expect a change of plan. Leave yourself spare time.`
      : JOIN[b]
        ? `${b} works well with your ${JOIN[b]}, so people will cooperate more readily.`
        : '',
  };
}
const HIT = {
  Sun: {
    easy: 'You feel sure of yourself and of where you are heading.',
    hard: 'Your plans meet resistance and your confidence dips.',
    meet: 'Something new starts for you.',
  },
  Moon: {
    easy: 'You feel settled, especially at home.',
    hard: 'Your moods are stronger than usual.',
    meet: 'You feel things more strongly than usual.',
  },
  Mercury: {
    easy: 'You think clearly and find the right words.',
    hard: 'Messages get misunderstood easily.',
    meet: 'Your mind is unusually busy.',
  },
  Venus: {
    easy: 'You enjoy the people and things around you.',
    hard: 'You want something you do not need.',
    meet: 'Love and pleasure matter more to you than usual.',
  },
  Mars: {
    easy: 'You have energy to spare.',
    hard: 'You lose patience quickly.',
    meet: 'You have a lot of drive. Put it into one thing.',
  },
  rising: {
    easy: 'People respond well to you.',
    hard: 'You feel out of step with how others see you.',
    meet: 'People notice you more than usual.',
  },
};
const TIME = {
  大安: 'Any time of day works.',
  赤口: 'Keep important things to around noon.',
  先勝: 'Do important things in the morning.',
  友引: 'Morning and evening are better than noon.',
  先負: 'Save important things for the afternoon.',
  仏滅: 'Better for finishing and clearing than for launching.',
};
const DIRS = [
  [1, 'north'],
  [2, 'southwest'],
  [3, 'east'],
  [4, 'southeast'],
  [6, 'northwest'],
  [7, 'west'],
  [8, 'northeast'],
  [9, 'south'],
];
const BROKEN = [
  'southwest',
  'west',
  'northwest',
  'northwest',
  'north',
  'northeast',
  'northeast',
  'east',
  'southeast',
  'southeast',
  'south',
  'southwest',
];
const yearOf = (k) => (k < '2027-02-04' ? '丙午' : '丁未');
function monthInfo(k) {
  const m = D[k].sm,
    f = k < '2027-02-04';
  // centre star of the month, counting down from the first month of the year
  const c = (((f ? 8 : 5) - (m - 1) - 1 + 18) % 9) + 1,
    at = (b) => ((b + c - 5 + 8) % 9) + 1,
    five = ((5 - c + 4 + 9) % 9) + 1;
  const opp = { 1: 9, 9: 1, 2: 8, 8: 2, 3: 7, 7: 3, 4: 6, 6: 4 },
    broken = BROKEN[m - 1];
  const bad = (n) => DIRS.find((x) => x[0] === n)?.[1] === broken || (five !== 5 && (n === five || n === opp[five]));
  const good = DIRS.filter(([n]) => [2, 6, 7, 8, 9].includes(at(n)) && !bad(n)).map((x) => x[1]);
  const where =
    c === 5 ? 'in the centre, so hold steady this month rather than move' : DIRS.find((x) => x[0] === five)[1];
  /* the direction of the place in your private file, such as a weekend house */
  const T = TOWARDS,
    n0 = DIRS.find((x) => x[1] === T?.direction)?.[0],
    Dn = n0 && T.direction[0].toUpperCase() + T.direction.slice(1) + ', towards ' + T.place + ',';
  const yu = !n0
    ? ''
    : broken === T.direction || five === n0 || (five !== 5 && opp[five] === n0)
      ? Dn + ' is blocked this month: avoid starting big moves that way.'
      : good.includes(T.direction)
        ? Dn + ' is a good direction this month.'
        : Dn + ' is neutral this month.';
  const y = f ? '丙' : '丁',
    stem = ST[(ST.indexOf(f ? '庚' : '壬') + m - 1) % 10],
    branch = '寅卯辰巳午未申酉戌亥子丑'[m - 1];
  return { where, good: good.length ? good.join(', ') : 'none', yu, stem, branch, year: y };
}
const HX =
  '乾 Heaven,Keep going with strength;坤 Earth,Receive and support;屯 Sprouting,Early trouble is normal so get help;蒙 Youth,Ask and learn;需 Waiting,Wait and look after yourself;訟 Dispute,Stop halfway and talk;師 Army,Organise before moving;比 Closeness,Join your people;小畜 Small taming,Hold back a little for now;履 Treading,Step politely in a risky place;泰 Peace,Act while things are in balance;否 Standstill,Keep quiet and wait;同人 Fellowship,Do it openly and together;大有 Great holding,Share your plenty;謙 Modesty,Stay low and steady;豫 Delight,Use enthusiasm to get moving;隨 Following,Adapt to the moment;蠱 Repair,Mend what was neglected;臨 Approach,Draw near with care;觀 Watching,Look before you act;噬嗑 Biting through,Deal with the obstacle directly;賁 Grace,Polish it but decide on substance;剝 Peeling,Let the old layer fall;復 Return,Restart quietly;无妄 Innocence,Act without scheming;大畜 Great taming,Store up strength;頤 Nourishment,Mind what you take in;大過 Great excess,Lighten an overloaded beam;坎 Water,Go steadily through the hard part;離 Fire,Stay near what gives light;咸 Influence,Be open to being moved;恆 Lasting,Keep the rhythm;遯 Retreat,Step back with dignity;大壯 Great power,Use strength politely;晉 Progress,Move forward in the open;明夷 Dimmed light,Protect yourself and stay discreet;家人 Family,Begin at home;睽 Opposition,Agree on small things first;蹇 Obstruction,Go round it and get help;解 Release,Untie it and move on;損 Decrease,Make do with less;益 Increase,Use the help on offer;夬 Resolve,Say it clearly;姤 Meeting,Be wary of what arrives uninvited;萃 Gathering,Bring people together;升 Rising,Climb step by step;困 Exhaustion,Save your words and keep your centre;井 The well,Return to your source;革 Change,The time to change is ripe;鼎 Cauldron,Make something new;震 Thunder,Stay calm through the jolt;艮 Mountain,Be still;漸 Gradual,Go slowly;歸妹 The bride,Know your place in the deal;豐 Abundance,Enjoy the peak while it lasts;旅 Traveller,Travel light and be courteous;巽 Wind,Persist gently;兌 Lake,Talk and be glad;渙 Scattering,Dissolve the stiffness;節 Limits,Set kind limits;中孚 Inner truth,Be sincere;小過 Small excess,Attend to small things;既濟 Already across,Stay watchful after success;未濟 Not yet across,Take care with the last step'
    .split(';')
    .map((x) => x.split(','));
const rnd = (n) => {
  const limit = 2 ** 32 - (2 ** 32 % n);
  let x;
  do { x = crypto.getRandomValues(new Uint32Array(1))[0]; } while (x >= limit);
  return x % n;
};
const hexOf = (a) => KW.indexOf(a.map((v) => v % 2).join(''));
function castInfo(c) {
  const h = hexOf(c.lines),
    mv = c.lines.map((v, i) => (v === 6 || v === 9 ? i + 1 : 0)).filter(Boolean),
    to = mv.length ? KW.indexOf(c.lines.map((v) => (v === 6 ? 1 : v === 9 ? 0 : v % 2)).join('')) : -1;
  return { h, mv, to };
}
const POS = ['Where you are', 'What stands in the way', 'What to do'];
const KW =
  '111111 000000 100010 010001 111010 010111 010000 000010 111011 110111 111000 000111 101111 111101 001000 000100 100110 011001 110000 000011 100101 101001 000001 100000 100111 111001 100001 011110 010010 101101 001110 011100 001111 111100 000101 101000 101011 110101 001010 010100 110001 100011 111110 011111 000110 011000 010110 011010 101110 011101 100100 001001 001011 110100 101100 001101 011011 110110 010011 110010 110011 001100 101010 010101'.split(
    ' ',
  );
