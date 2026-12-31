const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const storage = new Map();
const sandbox = vm.createContext({
  console, localStorage: { getItem: k => storage.get(k) || null, setItem: (k,v) => storage.set(k,v) },
  $: () => ({}), Intl, Date, setTimeout, clearTimeout, setInterval() {}, addEventListener() {}, document: { addEventListener() {} }, navigator: { onLine: true }, ALMANAC: null,
});
for (const file of ['js/store.js','data/tarot.js','js/prompts.js','js/oracle.js','js/tarot.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'), sandbox);
const run = s => JSON.parse(vm.runInContext('JSON.stringify(' + s + ')', sandbox));
const draw = {spread:'way', q:'Should I accept a management role?', ctx:'I want more time for creative projects.', cards:[[7,0],[4,1],[61,0]]};
const spread = {n:'Finding a way',p:['Where you are','What stands in the way','What to do']};
const call = (fn,...args) => run(fn+'('+args.map(x=>JSON.stringify(x)).join(',')+')');

test('deck is fixed, contains all 78 unique cards, and preserves orientation mapping', () => {
  const deck = run('shuffledTarot(() => 0)');
  assert.equal(deck.length, 78);
  assert.equal(new Set(deck.map(c=>c[0])).size, 78);
  assert.ok(deck.every(c=>c[1]===1));
  assert.notEqual(deck[0][0], 0);
  assert.ok(run('shuffledTarot(n => n-1)').every(c=>c[1]===0));
});
test('evidence carries actual positions, orientations, images and both meanings', () => {
  const ev = call('tarotEvidence',draw,spread);
  assert.equal(ev.cards[0].name,'The Chariot');
  assert.equal(ev.cards[1].orientation,'reversed');
  assert.equal(ev.cards[1].position,'What stands in the way');
  assert.ok(ev.cards[1].upright && ev.cards[1].reversed && ev.cards[1].image);
  assert.equal(ev.observations.major,2);
  assert.throws(()=>call('tarotEvidence',{...draw,cards:[[7,0],[7,1],[61,0]]},spread));
});
test('direct spread-specific prompt weighs conflict, protects against mindreading and ignores sensitive background', () => {
  const p = call('tarotPrompt',draw,spread,{identity:'I value creative autonomy',world:'My pet died last week'},'OLD LEGACY',[]);
  assert.match(p,/Answer her question in the very first sentence/);
  assert.match(p,/Read the situation and obstacle against each other/);
  assert.match(p,/contradictions/);
  assert.match(p,/without using the personal portrait/);
  assert.match(p,/every central claim, including the advice, can be traced/);
  assert.match(p,/core interpretation would remain recognizable/);
  assert.match(p,/I value creative autonomy/);
  assert.doesNotMatch(p,/My pet died|OLD LEGACY/);
  assert.ok(p.length < 14000);
});
test('an intentionally empty saved portrait does not revive the legacy About you',()=>{
  assert.deepEqual(call('readingPortrait',{identity:''},'Old portrait'),{});
  assert.deepEqual(call('readingPortrait',null,'Old portrait'),{legacy:'Old portrait'});
});
test('prior questions require opt-in, relevance and non-sensitive input; generated text is never retrieved',()=>{
  const history={'2026-01-01-a':{q:'Management role and creative work',ctx:'I prefer autonomy.',text:'INVENTED EVENT'},'2026-01-02-a':{q:'Management role after pet death',ctx:'Sensitive'},'2026-01-03-a':{q:'Which book should I read?'}};
  assert.deepEqual(call('tarotHistory',history,'2026-01-04-a',draw),[]);
  const chosen=call('tarotHistory',history,'2026-01-04-a',{...draw,includeHistory:true});
  assert.equal(chosen.length,1);
  assert.doesNotMatch(JSON.stringify(chosen),/INVENTED EVENT|pet death/);
});
test('basic validation accepts natural short sentences and rejects undrawn cards or structured output',()=>{
  assert.deepEqual(call('tarotFaults',draw,'You need clear authority over your time. The Chariot points to direction.'),[]);
  assert.ok(call('tarotFaults',draw,'The Chariot and Ace of Cups tell you to wait.').length);
  assert.ok(call('tarotFaults',draw,'# The Chariot').length);
  assert.ok(call('tarotFaults',draw,'Just wait.').length);
});
test('all six tarot spreads fit the existing prompt limit with a full portrait and question',()=>{
  const portrait={identity:'a'.repeat(650),world:'b'.repeat(650),rhythms:'c'.repeat(600),current:'d'.repeat(800),preferences:'e'.repeat(400)};
  for (const [id, n] of [['one',1],['time',3],['way',3],['two',3],['paths',5],['celtic',10]]) {
    const d={spread:id, q:'q'.repeat(1000),ctx:'x'.repeat(1200),cards:Array.from({length:n},(_,i)=>[i,i%2])};
    const p=call('tarotPrompt',d,{n:id,p:Array.from({length:n},(_,i)=>'Position '+i)},portrait,'',[]);
    assert.ok(p.length<14000,id+': '+p.length);
  }
});
