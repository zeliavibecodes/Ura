const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const storage = new Map();
const ctx = vm.createContext({
  console, localStorage: {getItem:k=>storage.get(k)||null, setItem:(k,v)=>storage.set(k,v)},
  $:()=>({}), esc:s=>String(s).replace(/[&<>]/g,c=>'&#'+c.charCodeAt(0)+';'), hd:s=>'<h3>'+s+'</h3>', Intl, Date, setTimeout, clearTimeout, setInterval(){}, addEventListener(){},
  document:{addEventListener(){}}, navigator:{onLine:true}, ALMANAC:null,
});
for(const f of ['js/store.js','js/sky.js','data/iching.js','js/prompts.js','js/oracle.js','js/tarot.js','js/iching.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),ctx);
const run = s=>JSON.parse(vm.runInContext('JSON.stringify('+s+')',ctx));
const call=(fn,...args)=>run(fn+'('+args.map(x=>JSON.stringify(x)).join(',')+')');

test('classical corpus: all 64 figures, 384 line statements, two special texts, matching yin/yang line positions and trigram ordering',()=>{
  const rows=run('ICHING_CLASSICS'), kw=run('KW'), trigrams=run('ICHING_TRIGRAMS');
  assert.equal(rows.length,64);
  assert.equal(new Set(rows.map(r=>r.pattern)).size,64);
  assert.equal(rows.reduce((n,r)=>n+r.lines.length,0),386);
  const simplified=s=>s.replace('离','離').replace('兑','兌');
  rows.forEach((r,i)=>{
    assert.equal(r.number,i+1);
    assert.equal(r.pattern,kw[i]);
    assert.equal(simplified(r.lower),trigrams[r.pattern.slice(0,3)].chinese);
    assert.equal(simplified(r.upper),trigrams[r.pattern.slice(3)].chinese);
    assert.equal(r.lines.length,i<2?7:6);
    assert.ok(r.judgment.every(Boolean)&&r.image&&r.commentary);
    for(let p=0;p<6;p++) {
      const [zh,en]=r.lines[p];
      assert.ok(zh&&en&&r.smallImages[p]);
      assert.ok(zh.slice(0,2).includes(r.pattern[p]==='1'?'九':'六'),r.number+':'+p);
    }
    if(i<2) assert.match(r.lines[6][0],/^用[九六]/);
  });
});
test('all 4096 possible casts match source patterns, changing positions and relating figures',()=>{
  const result = run(`(() => {
    const errors=[];
    const byPattern=Object.fromEntries(ICHING_CLASSICS.map(r=>[r.pattern,r.number]));
    for (let k=0;k<4096;k++) {
      let n=k;
      const lines=Array.from({length:6},()=>{const r=6+n%4;n=Math.floor(n/4);return r});
      const x=ichingEvidence({lines});
      const before=lines.map(v=>v===7||v===9?'1':'0').join('');
      const after=lines.map(v=>v===6||v===7?'1':'0').join('');
      const moving=lines.flatMap((v,p)=>v===6||v===9?[p+1]:[]);
      if (x.primary.number!==byPattern[before] || JSON.stringify(x.moving.map(v=>v.position))!==JSON.stringify(moving) ||
          (x.relating?.number??null)!==(moving.length?byPattern[after]:null) ||
          !!x.specialAllChanging!== (moving.length===6&&[1,2].includes(x.primary.number))) errors.push(lines);
    }
    return errors;
  })()`);
  assert.deepEqual(result,[]);
});
test('known cast: Decrease 41 with lines 2 and 5 changes to Increase 42',()=>{
  const x=call('ichingEvidence',{lines:[7,9,8,8,6,7]});
  assert.equal(x.primary.number,41); assert.equal(x.relating.number,42);
  assert.equal(x.primary.upper.name,'Mountain'); assert.equal(x.primary.lower.name,'Lake');
  assert.deepEqual(x.moving.map(l=>l.position),[2,5]);
  assert.match(x.moving[0].statement.chinese,/九二/);
  assert.match(x.moving[1].statement.chinese,/六五/);
  assert.deepEqual(x.relatingLineValues,[7,8,8,8,7,7]);
});
test('no-change and both all-changing special cases; invalid cast rejected',()=>{
  const x=call('ichingEvidence',{lines:[7,8,8,8,8,8]});
  assert.equal(x.primary.number,24);
  assert.deepEqual(x.moving,[]); assert.equal(x.relating,null); assert.equal(x.specialAllChanging,null);
  for(const [value,from,to] of [[9,1,2],[6,2,1]]) {
    const y=call('ichingEvidence',{lines:Array(6).fill(value)});
    assert.equal(y.primary.number,from); assert.equal(y.relating.number,to);
    assert.equal(y.moving.length,6); assert.ok(y.specialAllChanging.chinese);
  }
  assert.throws(()=>call('ichingEvidence',{lines:[6,7,8]}));
  assert.throws(()=>call('ichingEvidence',{lines:[6,7,8,9,4,7]}));
});
test('source-first interpretation includes only actual moving statements, safely uses portrait and preserves no-change rule',()=>{
  const d={q:'Should I start a creative project?',ctx:'I have some free time.',lines:[7,9,8,8,6,7]};
  const p=call('ichingPrompt',d,{identity:'I value making things',world:'My pet died'},'OLD PORTRAIT');
  for(const term of [/core meaning should remain recognizable/,/no moving lines/,/conditional direction/,/actual question/,/I value making things/,/"position":2/,/"position":5/,/legge1882/]) assert.match(p,term);
  assert.doesNotMatch(p,/My pet died|OLD PORTRAIT|"position":1|"position":3/);
  assert.ok(p.length<14000);
});
test('all 64 all-changing casts fit existing prompt limit with full profile and context',()=>{
  const results=run(`ICHING_CLASSICS.map(r=>{
    const d={q:'q'.repeat(1000),ctx:'x'.repeat(1200),lines:[...r.pattern].map(v=>v==='1'?9:6)};
    const p=ichingPrompt(d,{identity:'a'.repeat(650),world:'b'.repeat(650),rhythms:'c'.repeat(600),current:'d'.repeat(800),preferences:'e'.repeat(400)},'');
    return p.length;
  })`);
  assert.ok(results.every(n=>n<=13700),Math.max(...results));
});
test('basic validation rejects invented hexagrams and changing lines, accepts plain reading',()=>{
  const d={lines:[7,9,8,8,6,7]};
  assert.deepEqual(call('ichingFaults',d,'Decrease asks you to make room. Hexagram 42 suggests that giving thoughtfully can create something in return.'),[]);
  assert.ok(call('ichingFaults',d,'Hexagram 41 and hexagram 12 suggest moving.').length);
  assert.ok(call('ichingFaults',d,'Decrease. Changing line 3 tells you to act.').length);
  assert.ok(call('ichingFaults',d,'# Decrease\nA new heading.').length);
});

test('all eight actual coin combinations give 1:3:3:1 probabilities',()=>{
  const totals={6:0,7:0,8:0,9:0};
  for(let v=0;v<8;v++){
    const coins=[v&1,(v>>1)&1,(v>>2)&1];
    totals[call('ichingCoinValue',coins)]++;
  }
  assert.deepEqual(totals,{6:1,7:3,8:3,9:1});
  assert.throws(()=>call('ichingCoinValue',[0,0,2]));
});
test('classical text panel shows both actual judgments and only activated lines',()=>{
  const panel=call('ichingSourcePanel',{lines:[7,9,8,8,6,7]});
  for(const label of ['Primary judgment · 41','Relating judgment · 42','Changing line 2','Changing line 5','弗損益之']) assert.ok(panel.includes(label),label);
  assert.ok(!panel.includes('Changing line 3'));
  const still=call('ichingSourcePanel',{lines:[7,8,8,8,8,8]});
  assert.ok(!still.includes('Relating judgment')&&!still.includes('Changing line'));
});
