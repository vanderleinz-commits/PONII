const { test } = require('node:test');
const assert = require('node:assert/strict');
const C = require('../app/core.js');
const now = new Date(2026, 9, 19, 10, 0).getTime();
test('uses a local calendar day and retains unfinished tasks across midnight', () => {
  const s = C.defaults(now);
  s.tasks.push({ id: '1', text: 'Review desain', done: false, day: C.localDay(now) });
  s.water.entries.push({ ml: 250, at: now });
  s.timer.completed = 2;
  C.rollDay(s, now + 24 * 3600000);
  assert.equal(C.totalWater(s), 0);
  assert.equal(s.timer.completed, 0);
  assert.equal(s.tasks[0].done, false);
  assert.equal(s.tasks[0].day, '2026-10-19');
});
test('timer uses a deadline, completes once after sleep, and prepares a break', () => {
  const s = C.defaults(now);
  s.timer.running = true; s.timer.endAt = now + 10000;
  assert.equal(C.secondsLeft(s.timer, now + 2000), 8);
  const result = C.tick(s, now + 60000);
  assert.equal(result.events.filter(e => e.kind === 'timer').length, 1);
  assert.equal(s.timer.completed, 1); assert.equal(s.timer.mode, 'break');
  assert.equal(s.timer.remaining, 300); assert.equal(s.timer.running, false);
  assert.equal(C.tick(s, now + 61000).events.length, 0);
});
test('hydration retains notes, characters, water and running deadlines', () => {
  const s = C.defaults(now); s.settings.character = 'glasses';
  s.notes.push({ id: '1', text: 'Revisi\nGanti warna', pinned: true, updatedAt: now });
  s.water.entries.push({ ml: 250, at: now }); s.timer.running = true; s.timer.endAt = now + 5000;
  const restored = C.hydrate(JSON.parse(JSON.stringify(s)), now + 1000);
  assert.equal(restored.settings.character, 'glasses'); assert.equal(restored.notes[0].pinned, true);
  assert.equal(C.totalWater(restored), 250); assert.equal(C.secondsLeft(restored.timer, now + 1000), 4);
});
test('malformed settings recover to safe bounds without losing valid content', () => {
  const s = C.defaults(now); s.settings.waterInterval = -10; s.settings.character = 'invalid';
  s.timer.remaining = 'oops'; s.reminders.waterNext = null; s.tasks = null;
  s.notes = [{ id: 'x', text: 'Tersimpan', updatedAt: now }];
  const loaded = C.hydrate(s, now);
  assert.equal(loaded.settings.waterInterval, 1); assert.equal(loaded.settings.character, 'glasses');
  assert.ok(Number.isFinite(loaded.timer.remaining)); assert.ok(Number.isFinite(loaded.reminders.waterNext));
  assert.equal(loaded.tasks.length, 0); assert.equal(loaded.notes[0].text, 'Tersimpan');
});
test('retired characters migrate to their replacement while preserving notes and tasks', () => {
  for (const [previous, next] of Object.entries({ squidward: 'glasses', patrick: 'glasses', spongebob: 'grumpy', homer: 'glasses', luma: 'glasses' })) {
    const state = C.defaults(now); state.settings.character = previous;
    state.notes = [{ id: 'n', text: 'Tetap tersimpan', updatedAt: now }];
    state.tasks = [{ id: 't', text: 'Pekerjaan', done: false, day: C.localDay(now) }];
    const loaded = C.hydrate(state, now);
    assert.equal(loaded.settings.character, next); assert.equal(loaded.notes[0].text, 'Tetap tersimpan'); assert.equal(loaded.tasks.length, 1);
  }
});
test('music effects default on for old data and retain an explicit opt-out', () => {
  const old = C.defaults(now); delete old.settings.musicEffects;
  old.notes = [{ id: 'n', text: 'Tetap tersimpan', updatedAt: now }];
  assert.equal(C.hydrate(old, now).settings.musicEffects, true);
  old.settings.musicEffects = false;
  const restored = C.hydrate(JSON.parse(JSON.stringify(old)), now);
  assert.equal(restored.settings.musicEffects, false); assert.equal(restored.notes[0].text, 'Tetap tersimpan');
});
