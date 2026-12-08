const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createStore } = require('../storage.cjs');
const Core = require('../app/core.js');
function fixture() {
  const base = fs.mkdtempSync(path.resolve(__dirname, '../../vanotch-storage-'));
  const legacy = path.join(base, 'Kapsul'), current = path.join(base, 'Vanotch');
  fs.mkdirSync(legacy);
  return { base, legacy, current };
}
test('migrates legacy content once, keeps the original and a byte-exact backup', () => {
  const { legacy, current } = fixture();
  const data = Core.defaults(); data.tasks.push({ id: 't', text: 'Tugas lama', day: Core.localDay(), done: false });
  data.notes.push({ id: 'n', text: 'Catatan lama', updatedAt: Date.now(), pinned: true });
  data.settings.character = 'sleepy';
  const raw = JSON.stringify(data, null, 2);
  fs.writeFileSync(path.join(legacy, 'kapsul.json'), raw);
  const store = createStore(current, legacy), result = store.read();
  assert.equal(result.migrated, true); assert.equal(result.state.tasks[0].text, 'Tugas lama');
  assert.equal(result.state.notes[0].text, 'Catatan lama'); assert.equal(result.state.settings.character, Core.defaults().settings.character);
  assert.equal(fs.readFileSync(path.join(current, 'kapsul-migration-backup.json'), 'utf8'), raw);
  assert.equal(fs.readFileSync(path.join(legacy, 'kapsul.json'), 'utf8'), raw);
  result.state.notes[0].text = 'Versi terbaru'; store.write(result.state);
  assert.equal(store.read().migrated, false); assert.equal(store.read().state.notes[0].text, 'Versi terbaru');
});
test('preserves malformed current data before resetting and does not reimport old content', () => {
  const { legacy, current } = fixture(); fs.mkdirSync(current);
  fs.writeFileSync(path.join(current, 'vanotch.json'), '{rusak');
  fs.writeFileSync(path.join(legacy, 'kapsul.json'), JSON.stringify(Core.defaults()));
  const store = createStore(current, legacy), result = store.read();
  assert.equal(result.migrated, false);
  const backup = fs.readdirSync(current).find(f => f.startsWith('vanotch.json.recovered-'));
  assert.equal(fs.readFileSync(path.join(current, backup), 'utf8'), '{rusak');
});
test('fails without replacing malformed legacy data', () => {
  const { legacy, current } = fixture(); fs.writeFileSync(path.join(legacy, 'kapsul.json'), '{rusak');
  assert.throws(() => createStore(current, legacy).read(), SyntaxError);
  assert.equal(fs.existsSync(path.join(current, 'vanotch.json')), false);
  assert.equal(fs.readFileSync(path.join(legacy, 'kapsul.json'), 'utf8'), '{rusak');
});
