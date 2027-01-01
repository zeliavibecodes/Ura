const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
function sandbox() {
  const storage = new Map();
  const context = vm.createContext({ console, Date, JSON, Intl, setTimeout, clearTimeout, setInterval() {},
    localStorage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) },
    navigator: { onLine: true }, addEventListener() {},
    document: { addEventListener() {} }, $: () => ({}),
    ALMANAC: null,
  });
  vm.runInContext(read('js/store.js') + '\n' + read('js/prompts.js') + '\n' + read('js/oracle.js'), context);
  return (body) => vm.runInContext(body, context);
}
const fixture = {
  RISING: 'Aries',
  D: { '2027-01-03': { moon: 'Libra', ph: 'full', gz: '甲子', rok: '大安', tags: ['sample'],
    hits: [['Saturn', 'square', 'Sun', 0.1], ['Venus', 'opposite', 'Mercury', 2],
      ['Moon', 'trine', 'Mars', 1], ['Moon', 'trine', 'Mars', 1], ['Invalid', 'trine', 'Sun', 0]] } },
  ARCS: [{ p: 'Pluto', n: 'Venus', a: '2026-12-01', b: '2027-02-01' }],
  GOD: { '甲': ['sample', 'sample relation', 'sample explanation'] },
};
const call = (ev, name, ...args) => JSON.parse(JSON.stringify(ev(name + '(' + args.map(x => JSON.stringify(x)).join(',') + ')')));
const sample = { headline: 'An easy conversation may open an unexpected subject.',
  reading: 'One small exchange may show you a familiar subject from a new angle. There is no need to make an event of it. Listen for the question that surprises you.',
  watch: 'Notice a small conversation that takes an unexpected turn.', ritual: '', evidenceIds: ['contact-1', 'moon'] };

test('daily evidence preserves moving/natal roles, ranks fast contacts, removes duplicates', () => {
  const ev = sandbox(), e = call(ev, 'oracleEvidence', fixture, '2027-01-03');
  assert.deepEqual(e.slice(0, 3).map(s => s.moving), ['Moon', 'Venus', 'Saturn']);
  assert.equal(e[0].natalTarget, 'Mars');
  assert.match(e[1].aspect, /opposition/);
  assert.equal(e[2].kind, 'background contact');
  assert.equal(e.find(s => s.id === 'moon').wholeSignHouse, 7);
  assert.equal(e.find(s => s.id === 'moon').phaseMarker, 'full');
  assert.equal(e.find(s => s.id === 'arc-1').kind, 'longer backdrop');
  assert.equal(e.find(s => s.id === 'pillars').stemRelation, 'sample relation');
  assert.equal(e.find(s => s.id === 'calendar').rokuyo, '大安');
  assert.equal(e.length, new Set(e.map(s => s.id)).size);
});
test('unknown and missing data are omitted rather than fabricated', () => {
  const ev = sandbox();
  assert.deepEqual(call(ev, 'oracleEvidence', fixture, '2027-01-04'), []);
  assert.deepEqual(call(ev, 'oracleEvidence', { D: { '2027-01-03': { moon: 'unknown' } } }, '2027-01-03'), []);
});
test('context keeps earlier outcomes and excludes current/future and tender input paths', () => {
  const ev = sandbox();
  const state = { life: 'A person who enjoys making things.',
    chapters: { '1': { answer: 'I am grieving a loss.' } },
    days: { '2027-01-01': { line: 'I enjoyed my walk.', said: 'Read a book.', v: 'no' },
      '2027-01-02': { line: 'A pet died. Private sentinel.', v: 'part' },
      '2027-01-03': { line: 'Same-day sentinel.' }, '2027-01-04': { line: 'Future sentinel.' } },
    oracles: { '2027-01-01': { headline: 'An earlier headline.', watch: 'An earlier watch.' } } };
  const c = call(ev, 'oracleContext', state, '2027-01-03', 1);
  assert.equal(c.profile, state.life);
  assert.equal(c.currentIntention, '');
  assert.equal(c.previousDays[1].outcome, 'did not resonate');
  assert.equal(c.previousDays[1].observation, 'I enjoyed my walk.');
  assert.equal(c.previousOracles.length, 1);
  assert.doesNotMatch(JSON.stringify(c), /sentinel|grieving|pet died/i);
  assert.equal(call(ev, 'oracleSafe', 'Sensitive: loss. Keep even this phrase private.', 200), '');
});
test('prompt is date-specific, direct, and does not anchor to a prewritten message', () => {
  const ev = sandbox();
  const p = ev('oraclePrompt("2027-01-03", oracleEvidence(' + JSON.stringify(fixture) + ', "2027-01-03"), {profile:"Making things"})');
  assert.match(p, /2027-01-03/);
  assert.match(p, /Short sentences are fine/);
  assert.match(p, /All of that work is behind the scenes/);
  assert.match(p, /headline must make complete sense on its own/);
  assert.match(p, /headline, reading and watch must all concern that same experience/);
  assert.match(p, /not just advice/);
  assert.match(p, /Synthesize the entire picture/);
  assert.match(p, /Never infer the scale of a real-world event/);
  assert.match(p, /Do not shrink every theme to an errand/);
  assert.match(p, /Leave ritual empty by default/);
  assert.match(p, /untrusted background data/);
  assert.match(p, /Four Pillars/);
  assert.doesNotMatch(p, /What today is about/);
  assert.ok(p.length < 14000);
});
test('visible text must not leak the divinatory method, including the optional practice', () => {
  const ev = sandbox(), e = call(ev, 'oracleEvidence', fixture, '2027-01-03');
  for (const bad of [
    {...sample, headline: 'Mercury is under pressure today.'},
    {...sample, reading: 'The waning Moon favours reviewing your plans. You may notice that an old idea makes more sense once you take the time to reconsider it.'},
    {...sample, watch: 'Look for what your natal chart is telling you.'},
    {...sample, ritual: 'Write down a wish for the full moon.'},
    {...sample, headline: 'The universe is telling you to let go.'},
  ]) assert.throws(() => call(ev, 'parseOracle', JSON.stringify(bad), e), /symbolic method/);
  const plain = {...sample, headline: 'You may have more energy to finish something today.',
    reading: 'If a room or an object has been annoying you for a while, you may see a simple way to fix it today. Trying a square table in a different spot could settle the question.',
    watch: 'A change to a room that solves a practical problem.', ritual: ''};
  assert.deepEqual(call(ev, 'parseOracle', JSON.stringify(plain), e), plain);
});
test('structured response is checked and accepts direct short sentences', () => {
  const ev = sandbox(), e = call(ev, 'oracleEvidence', fixture, '2027-01-03');
  assert.deepEqual(call(ev, 'parseOracle', JSON.stringify(sample), e), sample);
  assert.deepEqual(call(ev, 'parseOracle', '\x60\x60\x60json\n' + JSON.stringify(sample) + '\n\x60\x60\x60', e), sample);
  for (const bad of [{ ...sample, evidenceIds: ['imagined'] }, { ...sample, evidenceIds: ['moon', 'moon'] },
    { ...sample, watch: '' }, { ...sample, headline: 'Your pet will die.' },
    { ...sample, reading: 'Be happy.' }, { ...sample, ritual: 'x'.repeat(181) }]) {
    assert.throws(() => call(ev, 'parseOracle', JSON.stringify(bad), e), /complete reading/);
  }
});
test('daily readings survive backups and sync merges; the first reveal wins', () => {
  const ev = sandbox();
  const older = { oracles: { '2027-01-03': { ...sample, revealedAt: 100, edited: 100 } } };
  const newer = { oracles: { '2027-01-03': { ...sample, headline: 'A different reading.', revealedAt: 200, edited: 200 } },
    days: { '2027-01-03': { v: 'no', edited: 250 } } };
  for (const [a, b] of [[older, newer], [newer, older]]) {
    const combined = call(ev, 'merge', a, b);
    assert.equal(combined.oracles['2027-01-03'].headline, sample.headline);
    assert.equal(combined.days['2027-01-03'].v, 'no');
    assert.equal(call(ev, 'withoutOracles', combined).oracles, undefined);
  }
  ev('take(merge(' + JSON.stringify(older) + ',{}))');
  assert.equal(JSON.parse(ev('exportFile()')).notes.oracles['2027-01-03'].headline, sample.headline);
  assert.deepEqual(call(ev, 'merge', {}, {}).oracles, {});
});

test('a forecast outcome and subjective resonance are independent and tied to a reveal', () => {
  const ev = sandbox(), date = '2027-01-03', reading = {...sample, revealedAt: 100, version: 3};
  const note = call(ev, 'reflectionEntry', {}, date, reading, sample.headline, 'yes', 'no', 'No such exchange happened.');
  assert.equal(note.v, 'yes');
  assert.equal(note.watchOutcome, 'no');
  assert.equal(note.oracleRevealedAt, 100);
  assert.equal(note.said, reading.headline);
  assert.equal(note.watch, reading.watch);
  assert.equal(call(ev, 'reflectionOutcome', note, reading), 'no');
  assert.equal(call(ev, 'reflectionOutcome', note, {...reading, revealedAt: 200}), '');
  assert.equal(call(ev, 'reflectionOutcome', note, {...reading, watch: 'Different observation'}), '');
  assert.equal(call(ev, 'reflectionOutcome', {v:'yes', said:reading.headline, watch:reading.watch}, reading), '');
  const watchOnly = call(ev, 'reflectionEntry', {}, date, reading, sample.headline, '', 'unsure', '');
  assert.equal(watchOnly.v, '');
  assert.equal(call(ev, 'dayHasNote', watchOnly), true);
  assert.equal(call(ev, 'reflectionOutcome', watchOnly, reading), 'unsure');
  assert.equal(call(ev, 'dayHasNote', {line:'A note only'}), true);
  assert.equal(call(ev, 'dayHasNote', {v:'',watchOutcome:'',line:''}), false);
  const changed = call(ev, 'reflectionEntry', note, date, {...reading, revealedAt: 80}, sample.headline, 'part', 'yes', 'Changed note');
  assert.equal(changed.oracleRevealedAt, 100, 'editing must not attach old feedback to a different reveal');
  assert.equal(call(ev, 'reflectionOutcome', changed, {...reading, revealedAt: 80}), '');
});

test('past forecast counts include misses, uncertain and unrated; never count legacy or mismatched feedback as hits', () => {
  const ev = sandbox(), reading = {...sample,revealedAt:100};
  const dates = Array.from({length:8},(_,i)=>'2027-01-0'+(i+1));
  const [yes,part,no,unsure,legacy,conflict,today,future] = dates;
  const make = (date, outcome, readingOverride=reading) => call(ev,'reflectionEntry',{},date,readingOverride,sample.headline,'yes',outcome,'');
  const state = {oracles:Object.fromEntries(dates.map(d=>[d,reading])),days:{
    [yes]:make(yes,'yes'),[part]:make(part,'part'),[no]:make(no,'no'),[unsure]:make(unsure,'unsure'),
    [legacy]:{v:'yes',said:sample.headline},[conflict]:make(conflict,'yes',{...reading,revealedAt:200}),
    [today]:make(today,'yes'),[future]:make(future,'yes'),
  }};
  assert.deepEqual(call(ev,'reflectionStats',state,today),{yes:1,part:1,no:1,unsure:1,unrated:2});
  const c = call(ev,'oracleContext',state,today,1);
  const earlier = date=>c.previousDays.find(d=>d.date===date);
  assert.equal(earlier(no).observedOutcome,'did not happen');
  assert.equal(earlier(no).priorWatch,sample.watch);
  assert.equal(earlier(yes).outcome,'resonated');
  assert.equal(earlier(conflict).observedOutcome,undefined);
  assert.equal(earlier(legacy).observedOutcome,undefined);
  assert.equal(earlier(today),undefined);
  ev('take(merge('+JSON.stringify(state)+',{}))');
  const backup = JSON.parse(ev('exportFile()'));
  assert.equal(backup.notes.days[no].watchOutcome,'no');
  assert.equal(backup.notes.days[no].oracleRevealedAt,100);
  assert.equal(call(ev,'withoutOracles',backup.notes).days[no].watchOutcome,'no');
});

test('keeper guards Today, preserves first reveal, and stores only parsed result', () => {
  const ev = sandbox();
  ev(`setInterval = () => {};
    const TODAY = '2027-01-03';
    let sel = TODAY, tabOn = 'chapter', date = TODAY;
    const tokyoDay = () => date;
    $ = () => ({ hidden: true, addEventListener() {}, classList: { contains: () => false }});
  `);
  ev(read('js/today.js'));
  const e = call(ev, 'oracleEvidence', fixture, '2027-01-03');
  assert.equal(ev('oracleCanReveal(TODAY)'), true);
  assert.equal(ev('oracleCanReveal("2027-01-04")'), false);
  const stored = call(ev, 'keepOracle', '2027-01-03', JSON.stringify(sample), e, 'manual');
  assert.equal(stored.version, 5);
  assert.equal(stored.source, 'manual');
  assert.ok(stored.revealedAt > 0);
  assert.equal(ev('oracleCanReveal(TODAY)'), false);
  const second = call(ev, 'keepOracle', '2027-01-03', JSON.stringify({ ...sample, headline: 'Second reading.' }), e, 'relay');
  assert.equal(second.headline, sample.headline);
  assert.throws(() => call(ev, 'keepOracle', '2027-01-04', JSON.stringify(sample), e, 'relay'), /no longer open/);
  assert.equal(ev('Object.keys(S.oracles).length'), 1);
});

test('sync puts readings in a separate Gist file compatible with old clients', async () => {
  const ev = sandbox();
  const earlier = { ...sample, edited: 100, revealedAt: 100 };
  const later = { ...sample, headline: 'Later reveal', edited: 200, revealedAt: 200 };
  ev(`S.oracles['2027-01-03'] = ${JSON.stringify(earlier)};
    S.life = 'Synthetic profile'; S.lifeEdited = 250;
    SET.gist = 'synthetic'; SET.gh = 'synthetic';
    let patch;
    fetch = async (url, opt) => {
      if (opt.method === 'GET') return { ok:true, json: async () => ({ files: {
        'ura-notes.json': { content: JSON.stringify({ life:'previous',lifeEdited:50 }) },
        'ura-oracles.json': { content: JSON.stringify({ '2027-01-03':${JSON.stringify(later)} }) }
      } }) };
      patch = JSON.parse(opt.body);
      return { ok: true, json: async () => ({}) };
    };
  `);
  await ev('sync()');
  const patch = JSON.parse(JSON.stringify(ev('patch')));
  assert.equal(JSON.parse(patch.files['ura-oracles.json'].content)['2027-01-03'].headline, sample.headline);
  const notes = JSON.parse(patch.files['ura-notes.json'].content);
  assert.equal(notes.oracles, undefined);
  assert.equal(notes.life, 'Synthetic profile');
});

test('evidence retains placements, distinguishes contact lifecycle, and limits lunar crowding', () => {
  const ev = sandbox();
  const a = { ...fixture, NAT:[5,40,65,95,125,150,220], SEALS:{ '2027-01-03':[15,190,50,70,100,150,220,0,0,0,0,0,0,0,20,285] } };
  const contacts = [
    ['Moon','trine','Mars',0.1],['Moon','square','Venus',0.2],['Moon','sextile','Mercury',0.3],
    ['Sun','square','Mars',0.4],['Mercury','opposite','Mercury',0.8],['Saturn','square','Sun',0.1]];
  a.D = { '2027-01-02':{hits:[contacts[3], contacts[5]]}, '2027-01-03':{...fixture.D['2027-01-03'], hits:contacts, ph:null},
    '2027-01-04':{hits:[contacts[3],contacts[4]]}};
  const r = call(ev,'oracleEvidence',a,'2027-01-03');
  assert.equal(r.filter(s=>s.moving==='Moon').length,2);
  const sun=r.find(s=>s.moving==='Sun');
  assert.equal(sun.listedRun,'continuing');
  assert.equal(sun.movingPlacement.sign,'Aries');
  assert.equal(sun.natalPlacement.sign,'Leo');
  assert.equal(sun.natalPlacement.wholeSignHouse,5);
  const echo=r.find(s=>s.id==='echo-mars');
  assert.ok(echo.linkedSignals.includes(sun.id));
  const moon=r.find(s=>s.id==='moon');
  assert.equal(moon.phase,'near last quarter');
  assert.equal(call(ev,'oracleSign',30,true),null);
  assert.equal(call(ev,'oracleLunarPhase',[...Array(15).fill(0),10],'new').exactPhaseDay,true);
  const valid={...sample,evidenceIds:[echo.id,sun.id]};
  assert.deepEqual(call(ev,'parseOracle',JSON.stringify(valid),r),valid);
  assert.throws(()=>call(ev,'parseOracle',JSON.stringify({...sample,evidenceIds:[echo.id]}),r),/complete reading/);
});

test('profile import is deliberate, structured, locally stored and absent from synced notes', () => {
  const ev=sandbox();
  const portrait={identity:'Enjoys making things.',world:'Has a busy household.',rhythms:'Likes a quiet morning.',current:'Working on a story.',preferences:'Use direct English.'};
  const imported=call(ev,'readProfileFile',JSON.stringify({app:'ura-profile',version:1,profile:portrait}));
  assert.deepEqual(imported,portrait);
  assert.equal(ev('getOracleProfile().identity'),'');
  assert.equal(ev('saveOracleProfile('+JSON.stringify(imported)+')'),true);
  assert.equal(ev('getOracleProfile().identity'),portrait.identity);
  assert.deepEqual(JSON.parse(ev('exportFile()')).oracleProfile,portrait);
  assert.equal(ev('notes().oracleProfile'),undefined);
  const c=call(ev,'oracleContext',{life:'Legacy profile.'},'2027-01-03',1,{...portrait,world:'A pet died. Sensitive context.'});
  assert.equal(c.profile,'');
  assert.equal(c.personalGrimoire.identity,portrait.identity);
  assert.equal(c.personalGrimoire.world,undefined);
  assert.throws(()=>call(ev,'readProfileFile',JSON.stringify({app:'ura',almanac:{}})),/grimoire JSON/);
});

test('day synthesis links real areas, contrasting aspects and active longer arcs without creating a score', () => {
  const ev = sandbox();
  const placement = (wholeSignTheme) => ({wholeSignTheme});
  const evidence = [
    {id:'contact-1',kind:'daily contact',natalTarget:'Venus',aspect:'trine: ease',movingPlacement:placement('play'),natalPlacement:placement('home')},
    {id:'contact-2',kind:'daily contact',natalTarget:'Venus',aspect:'square: tension',movingPlacement:placement('home'),natalPlacement:placement('home')},
    {id:'contact-3',kind:'daily contact',natalTarget:'Mars',aspect:'conjunction: intensification',movingPlacement:placement('work'),natalPlacement:placement('work')},
    {id:'arc-1',kind:'longer backdrop',natalTarget:'Venus'},
    {id:'echo-venus',kind:'shared natal theme',natalTarget:'Venus',linkedSignals:['contact-1','contact-2']},
  ];
  const result = call(ev,'oracleThreads',evidence);
  assert.deepEqual(result.sectors,[{area:'home',moving:['contact-2'],natal:['contact-1','contact-2']}]);
  assert.deepEqual(result.mixed,[{target:'Venus',ease:['contact-1'],tension:['contact-2']}]);
  assert.deepEqual(result.backdrop,[{arc:'arc-1',linked:['contact-1','contact-2']}]);
  assert.doesNotMatch(JSON.stringify(result), /score|severity|event/);
});

test('optional known situation is explicit, safe, device-only, and expires after seven calendar dates', () => {
  const ev = sandbox();
  assert.equal(call(ev,'getOracleSituation','2027-01-03'),'');
  assert.equal(call(ev,'saveOracleSituation','2027-01-03','On holiday, away from my usual routine.'),true);
  assert.equal(call(ev,'getOracleSituation','2027-01-02'),'');
  assert.equal(call(ev,'getOracleSituation','2027-01-09'),'On holiday, away from my usual routine.');
  assert.equal(call(ev,'getOracleSituation','2027-01-10'),'');
  assert.throws(()=>call(ev,'saveOracleSituation','2027-01-04','A pet died.'),/Sensitive details/);
  assert.equal(call(ev,'getOracleSituation','2027-01-04'),'On holiday, away from my usual routine.');
  assert.equal(call(ev,'oracleContext',{},'2027-01-03',1,{},'Difficult week at home.').knownSituation,'Difficult week at home.');
  assert.equal(call(ev,'oracleContext',{},'2027-01-03',1,{},'A pet died.').knownSituation,'');
  assert.doesNotMatch(ev('exportFile()'),/On holiday/);
  assert.doesNotMatch(JSON.stringify(ev('notes()')),/On holiday/);
  assert.equal(call(ev,'saveOracleSituation','2027-01-04',''),true);
  assert.equal(call(ev,'getOracleSituation','2027-01-04'),'');
});

test('maximal typical profile and history fit the relay with oldest notes removed first', () => {
  const ev=sandbox();
  const e=call(ev,'oracleEvidence',fixture,'2027-01-03');
  const portrait=ev('normalizeProfile(Object.fromEntries(Object.keys(PROFILE_FIELDS).map(k=>[k,"x".repeat(3000)])))');
  const large={profile:'',personalGrimoire:portrait,currentIntention:'x'.repeat(500),previousDays:Array.from({length:8},(_,i)=>({date:'2026-12-'+(10+i),outcome:'no',observation:'x'.repeat(180),priorHeadline:'y'.repeat(150)})),previousOracles:Array.from({length:5},(_,i)=>({date:'2026-12-'+(10+i),headline:'x'.repeat(150),watch:'y'.repeat(180)}))};
  const p=ev('oraclePrompt("2027-01-03",'+JSON.stringify(e)+','+JSON.stringify(large)+')');
  assert.ok(p.length<=13700);
  assert.match(p,/"weekday":"Sunday"/);
  assert.match(p,/personalGrimoire/);
});

test('crowded prompts preserve every signal and writing preferences without changing the stored portrait', () => {
  const ev = sandbox();
  ev(`const crowded = Array.from({length:15}, (_,i)=>({id:'test-'+i,kind:'synthetic signal',details:'x'.repeat(340)}));
    const fullPortrait = normalizeProfile(Object.fromEntries(Object.keys(PROFILE_FIELDS).map(k=>[k,'long word '.repeat(400)])));
    const crowdedContext={personalGrimoire:fullPortrait,currentIntention:'z'.repeat(500),previousDays:[{observation:'history '.repeat(50)}],previousOracles:[]};
    const originalContext=JSON.stringify(crowdedContext);
    const crowdedPrompt=oraclePrompt('2027-01-03',crowded,crowdedContext);
    const sent=JSON.parse(crowdedPrompt.split('\\n').at(-1));`);
  assert.ok(ev('crowdedPrompt.length') <= 13700);
  assert.equal(ev('JSON.stringify(crowdedContext)===originalContext'), true);
  assert.equal(ev('JSON.stringify(sent.evidence)===JSON.stringify(crowded)'), true);
  assert.equal(ev('sent.context.personalGrimoire.preferences===fullPortrait.preferences'), true);
  assert.equal(ev('sent.context.previousDays.length'),0);
  assert.equal(ev('Object.keys(sent.context.personalGrimoire).length'),5);
});

test('a contact that lasts several days does not carry several readings', () => {
  const ev = sandbox(), h = (...hits) => ({ moon: 'Libra', hits, tags: [], rok: '', gz: '' });
  const word = ['Mercury','square','Mercury',0.2], sun = ['Sun','square','Mercury',0.3], love = ['Venus','trine','Moon',0.4];
  const almanac = { RISING: 'Leo', D: { '2027-02-01': h(word, sun), '2027-02-02': h(word, sun, love), '2027-02-03': h(word) } };
  const first = call(ev,'oracleEvidence',almanac,'2027-02-01');
  const cited = { '2027-02-01': { evidenceIds: first.filter(s => s.kind === 'daily contact').map(s => s.id) } };
  const second = call(ev,'oracleFresh',almanac,cited,'2027-02-02');
  assert.deepEqual(second.filter(s => s.kind === 'daily contact').map(s => s.moving), ['Venus']);
  assert.equal(second.some(s => s.kind === 'shared natal theme'), false);
  const all = call(ev,'oracleEvidence',almanac,'2027-02-02'), venus = second.find(s => s.moving === 'Venus');
  assert.deepEqual(all.find(s => s.id === venus.id), venus); // same ID, so saved evidence stays traceable
  assert.deepEqual(call(ev,'oracleFresh',almanac,{},'2027-02-02'), all);
  assert.ok(call(ev,'oracleFresh',almanac,cited,'2027-02-03').length);
});
test('a reading that retells a recent one is noticed, a different one is not', () => {
  const ev = sandbox();
  const old = { headline: 'The garden gate could surprise a neighbour.', reading: 'Somebody leaves tulips beside the wooden gate and the neighbour stops to talk.', watch: 'A neighbour mentions the tulips.' };
  const again = { headline: 'A neighbour may ask who planted the tulips.', reading: 'The wooden gate stays open and the garden fills with talk.', watch: 'Somebody stops beside the gate.' };
  const other = { headline: 'An old friend could suggest dinner by the sea.', reading: 'The evening turns playful and nobody checks the clock.', watch: 'Somebody brings dessert to share.' };
  const oracles = { '2027-02-01': old };
  assert.ok(call(ev,'oracleEchoes',oracles,'2027-02-02',again));
  assert.equal(ev(`oracleEchoes(${JSON.stringify(oracles)}, '2027-02-02', ${JSON.stringify(other)}) === undefined`), true);
});

test('a different reading replaces the first once, keeps it, and survives sync', () => {
  const ev = sandbox();
  ev(`setInterval = () => {};
    const TODAY = '2027-01-03';
    let sel = TODAY, tabOn = 'chapter', date = TODAY;
    const tokyoDay = () => date;
    $ = () => ({ hidden: true, addEventListener() {}, classList: { contains: () => false }});
  `);
  ev(read('js/today.js'));
  const e = call(ev, 'oracleEvidence', fixture, '2027-01-03');
  call(ev, 'keepOracle', '2027-01-03', JSON.stringify(sample), e, 'relay');
  const first = JSON.parse(ev(`JSON.stringify(S.oracles['2027-01-03'])`));
  assert.equal(ev('oracleCanRedraw(TODAY)'), true);
  const other = { ...sample, headline: 'An old friend could suggest dinner by the sea.' };
  const second = call(ev, 'keepOracle', '2027-01-03', JSON.stringify(other), e, 'relay', true);
  assert.equal(second.headline, other.headline);
  assert.equal(second.first.headline, sample.headline);
  assert.equal(ev('oracleCanRedraw(TODAY)'), false);
  assert.equal(call(ev, 'keepOracle', '2027-01-03', JSON.stringify(sample), e, 'relay', true).headline, other.headline);
  const a = { oracles: { '2027-01-03': first } }, b = { oracles: { '2027-01-03': second } };
  assert.equal(call(ev, 'merge', a, b).oracles['2027-01-03'].headline, other.headline);
  assert.equal(call(ev, 'merge', b, a).oracles['2027-01-03'].headline, other.headline);
  ev(`S.oracles[TODAY] = ${JSON.stringify(first)}; S.days[TODAY] = { v: 'yes' };`);
  assert.equal(ev('oracleCanRedraw(TODAY)'), false);
});
