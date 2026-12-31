const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
function load() {
  const data = {}, localStorage = { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
  const c = { localStorage, addEventListener() {}, document: { addEventListener() {} }, navigator: { onLine: false }, console, setTimeout, clearTimeout, ALMANAC: { D: {} } };
  vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/store.js'), 'utf8'), c);
  return (code) => vm.runInContext(code, c);
}
test('a backup made without a portrait does not blank an existing one', () => {
  const run = load();
  run(`saveOracleProfile({ identity: 'Synthetic portrait' }); importFile(JSON.stringify({ app: 'ura', almanac: { D: {} }, notes: {}, oracleProfile: { identity: '' } }))`);
  assert.equal(run('getOracleProfile().identity'), 'Synthetic portrait');
});
test('a filled portrait travels with the backup, an empty one stays out', () => {
  const run = load();
  assert.equal('oracleProfile' in JSON.parse(run('exportFile()')), false);
  run(`saveOracleProfile({ identity: 'Synthetic portrait' })`);
  assert.equal(JSON.parse(run('exportFile()')).oracleProfile.identity, 'Synthetic portrait');
});
