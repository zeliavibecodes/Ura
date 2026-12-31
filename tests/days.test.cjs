const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const c = {};
vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/days.js'), 'utf8') + ';this.f = standoutDays;', c);
const day = (hits = [], x = {}) => ({ hits, tags: [], rok: '', ph: null, ...x });
const pick = (days, ecl) => JSON.parse(JSON.stringify(c.f(days, ecl)));
test('a slow contact marks its closest day only', () => {
  const h = (o) => [['Jupiter', 'trine', 'Sun', o]];
  assert.deepEqual(Object.keys(pick({ '2027-03-01': day(h(0.4)), '2027-03-02': day(h(0.2)), '2027-03-03': day(h(0.02)), '2027-03-04': day(h(0.2)), '2027-03-05': day(h(0.4)) })), ['2027-03-03']);
});
test('helpful and demanding contacts are told apart, and ordinary days stay plain', () => {
  const days = { '2027-03-01': day(), '2027-03-02': day([['Venus', 'trine', 'Moon', 0.1]]), '2027-03-03': day([['Moon', 'trine', 'Sun', 0.1]]), '2027-03-04': day([['Mars', 'square', 'Sun', 0.1]]), '2027-03-05': day() };
  const r = pick(days);
  assert.deepEqual(Object.keys(r), ['2027-03-02', '2027-03-04']);
  assert.equal(r['2027-03-02'].good, true);
  assert.equal(r['2027-03-04'].good, false);
});
test('the same planet does not repeat its line twice in a row; eclipses use their own', () => {
  const days = {};
  for (let i = 1; i < 10; i++) days['2027-03-0' + i] = day(i % 3 === 2 ? [['Sun', 'trine', 'Moon', 0.1]] : []);
  const r = pick(days, { '2027-03-04': ['Eclipse', 'Long', true, 'Short'] });
  assert.notEqual(r['2027-03-02'].text, r['2027-03-05'].text);
  assert.deepEqual(r['2027-03-04'], { good: true, text: 'Short' });
});
