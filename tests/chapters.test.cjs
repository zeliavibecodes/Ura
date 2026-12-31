const test=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const storage=new Map();
const c=vm.createContext({console,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}, $:()=>({}),
  Intl,Date,setTimeout,clearTimeout,setInterval(){},addEventListener(){},document:{addEventListener(){}},navigator:{onLine:true},ALMANAC:null});
for(const f of ['js/store.js','js/prompts.js','js/oracle.js','js/tarot.js','js/chapter-reader.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),c);
const run=s=>JSON.parse(vm.runInContext('JSON.stringify('+s+')',c));
const call=(fn,...a)=>run(fn+'('+a.map(x=>JSON.stringify(x)).join(',')+')');
const ch=['Fixture chapter','2027-01-01','2027-01-12','LEGACY SUBTITLE','OLD FORECAST','OLD FORECAST 2','OLD ADVICE','Optional intention'];
const a={RISING:'Aries',NAT:[10,40,60,80,100,120,140],D:{
  '2027-01-02':{moon:'Taurus',ph:'new',hits:[['Saturn','square','Mercury',2],['Saturn','square','Mercury',2],['Moon','trine','Mars',1]]},
  '2027-01-03':{hits:[['Saturn','square','Mercury',1],['Mercury','trine','Sun',1]]},
  '2027-01-06':{hits:[['Saturn','square','Mercury',3],['Venus','trine','Mercury',1]]},
  '2027-01-11':{moon:'Leo',ph:'full',hits:[['Mars','opposite','Venus',1]]},
  '2027-01-13':{hits:[['Jupiter','trine','Sun',1]]},
},ARCS:[{p:'Saturn',n:'Mercury',a:'2026-12-01',b:'2027-01-07'},{p:'Jupiter',n:'Sun',a:'2027-01-13',b:'2027-02-01'}]};
test('chapter evidence preserves real date bounds and missing coverage; never feeds legacy prose or daily Moon contacts',()=>{
  const e=call('chapterEvidence',a,ch);
  assert.equal(e.coverage.expectedDays,12);assert.equal(e.coverage.coveredDays,4);
  assert.deepEqual(e.coverage.ranges,[['2027-01-02','2027-01-03'],['2027-01-06','2027-01-06'],['2027-01-11','2027-01-11']]);
  assert.deepEqual(e.windows.map(w=>w.coveredDays),[2,1,1]);
  assert.equal(e.arcs.length,1);
  assert.deepEqual(e.arcs[0].withinChapter,['2027-01-01','2027-01-07']);
  assert.deepEqual(e.milestones.map(m=>m.date),['2027-01-02','2027-01-11']);
  assert.doesNotMatch(JSON.stringify(e),/OLD FORECAST|OLD ADVICE|2027-01-13/);
  assert.ok(!e.contacts.some(x=>x.moving==='Moon'));
});
test('aggregate counts unique days, keeps discontinuous runs, captures mixed aspects and window-specific contacts',()=>{
  const e=call('chapterEvidence',a,ch);
  const p=e.contacts.find(x=>x.moving==='Saturn');assert.equal(p.listedDays,3);
  assert.deepEqual(p.listedRanges,[['2027-01-02','2027-01-03'],['2027-01-06','2027-01-06']]);
  assert.deepEqual(p.windowIds,['window-1','window-2']);
  assert.equal(p.natalPlacement.wholeSignTheme,'communication and nearby life');
  assert.equal(e.threads.find(x=>x.target==='Mercury').mixed,true);
  assert.ok(e.contacts.some(x=>x.moving==='Mars'));
});
test('empty or invalid ranges fail instead of inventing evidence',()=>{
  assert.throws(()=>call('chapterEvidence',{D:{}},ch));
  assert.throws(()=>call('chapterEvidence',a,['x','2027-01-10','2027-01-01']));
});
test('chapter context uses only eligible user notes, current optional intent, previous actual closing and filtered portrait',()=>{
  const e=call('chapterEvidence',a,ch);
  const state={life:'legacy',chapters:{1:{closed:'2026-12-30',closing:'I finished the sketch.',reading:'INVENTED FORECAST'},
    2:{answer:'I want to make time to draw.'}},
    days:{'2026-12-29':{line:'Started drawing.'},'2026-12-30':{line:'My pet died'},'2027-01-05':{line:'CURRENT CHAPTER'},'2027-01-15':{line:'FUTURE'}}};
  const ctx=call('chapterContext',state,2,e,'2026-12-31',{identity:'Designer',world:'My cat died'},'A quieter week.');
  assert.equal(ctx.previousClosing,'I finished the sketch.');
  assert.equal(ctx.intention,'I want to make time to draw.');
  assert.deepEqual(ctx.previousNotes,[{date:'2026-12-29',note:'Started drawing.'}]);
  assert.doesNotMatch(JSON.stringify(ctx),/legacy|INVENTED FORECAST|My pet|My cat|FUTURE|CURRENT CHAPTER/);
});
test('prompt distinguishes before, during and after, source before context, chapter voice and limited coverage',()=>{
  const e=call('chapterEvidence',a,ch), ctx={personalGrimoire:{identity:'Maker'},previousNotes:[]};
  for(const [date,timing] of [['2026-12-31','before the chapter'],['2027-01-03','within the chapter'],['2027-02-01','after the chapter']]){
    const prompt=call('chapterPrompt',e,date,ctx);
    assert.match(prompt,new RegExp(timing));assert.match(prompt,/Do not invent missing placements/);
    assert.match(prompt,/BEFORE reading her personal context/);
    assert.match(prompt,/Never extrapolate from uncovered dates/);
    assert.match(prompt,/do not assume|don't always turn|do not name the method/i);
    assert.match(prompt,/Maker/);assert.ok(prompt.length<=13200);
  }
});
test('ending reflects recorded observations and distinguishes wishes, excludes forecasts, future and sensitive notes',()=>{
  const state={chapters:{1:{answer:'Try painting',reading:'PREDICTION',closing:'I liked sketching.'}},days:{
    '2026-12-31':{line:'OUTSIDE'},'2027-01-02':{line:'I started a picture.',said:'PREDICTION'},
    '2027-01-03':{line:'my pet died'},'2027-01-11':{line:'FUTURE'}},
    sigils:{'2027-01-02-x':{wish:'Finish a picture'},'2027-01-15-x':{wish:'FUTURE WISH'}}};
  const r=call('chapterReflection',state,1,{from:ch[1],to:ch[2]},'2027-01-09');
  assert.deepEqual(r.observations,[{date:'2027-01-02',note:'I started a picture.'}]);
  assert.deepEqual(r.wishes,[{date:'2027-01-02',wish:'Finish a picture'}]);
  assert.doesNotMatch(JSON.stringify(r),/PREDICTION|OUTSIDE|FUTURE|my pet/);
  assert.match(call('chapterEndingPrompt',r),/hopes, not events/);
  assert.match(call('chapterEndingPrompt',{}),/isn.t enough to tell/);
});
test('visible validation permits ordinary direct speech, rejects method leakage, headings and tender details',()=>{
  assert.deepEqual(call('chapterFaults','A long project may start to feel easier. Make time for the part you enjoy.'),[]);
  assert.ok(call('chapterFaults','Saturn is in tension with Mercury.').length);
  assert.ok(call('chapterFaults','# A chapter').length);
  assert.ok(call('chapterFaults','Your cat died.').length);
});
test('crowded context truncation never removes source evidence or changes the stored profile',()=>{
  const e=call('chapterEvidence',a,ch);
  const ctx={personalGrimoire:{identity:'x'.repeat(650),world:'y'.repeat(650),rhythms:'z'.repeat(600),current:'c'.repeat(800),preferences:'p'.repeat(400)},intention:'a'.repeat(1000),previousNotes:Array(4).fill({note:'n'.repeat(220)})};
  const p=call('chapterPrompt',e,'2027-01-03',ctx);
  assert.ok(p.length<=13200);
  for(const x of e.contacts) assert.ok(p.includes('"id":"'+x.id+'"'));
  assert.ok(p.includes('p'.repeat(400)));
});
