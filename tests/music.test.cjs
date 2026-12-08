const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { PassThrough } = require('node:stream');
const { MusicService, normalize, isSpotify } = require('../music.cjs');
const sample = (patch = {}) => ({ type: 'state', status: 'connected', source: 'SpotifyAB.SpotifyMusic_test!Spotify', title: 'Lagu uji',
  artist: 'Artis uji', playing: true, positionMs: 30000, durationMs: 180000, measuredAt: Date.now(), controls: { pause: true, next: true }, ...patch });
function harness(options = {}) {
  const children = [];
  const service = new MusicService({ platform: 'win32', restartDelay: 100000, commandTimeout: 40, ...options,
    spawn() {
      const child = new EventEmitter(); child.stdout = new PassThrough(); child.stderr = new PassThrough(); child.stdin = new PassThrough();
      child.writes = []; child.stdin.on('data', d => child.writes.push(d.toString()));
      child.kill = () => { child.killed = true; child.emit('exit', 0); };
      children.push(child); return child;
    } });
  service.start();
  return { service, children, child: children[0], send: value => children.at(-1).stdout.write(JSON.stringify(value) + '\n') };
}
test('Only Spotify app identities are accepted; untrusted sources and image URLs are discarded', () => {
  assert.ok(isSpotify('Spotify.exe')); assert.ok(isSpotify('SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify'));
  for (const source of ['chrome.exe', 'notspotify.exe', 'Spotify Helper.exe', 'https://spotify.com', null]) assert.equal(isSpotify(source), false);
  assert.equal(normalize(sample({ source: 'chrome.exe' })).status, 'disconnected');
  assert.equal(normalize(sample({ artwork: 'https://tracker.example/cover.png' })).artwork, '');
  assert.equal(normalize(sample({ artwork: 'data:image/svg+xml;base64,abcd' })).artwork, '');
  assert.equal(normalize(sample({ durationMs: -1, positionMs: Infinity })).positionMs, 0);
  assert.equal(normalize({ status: 'error', title: 'stale' }).title, '');
});
test('Split UTF8 messages are decoded, only supported commands are sent, and native results are checked', async () => {
  const h = harness();
  try {
    const bytes = Buffer.from(JSON.stringify(sample({ title: 'Musik 🎵' })) + '\n');
    const split = bytes.indexOf(Buffer.from('🎵')) + 2;
    h.child.stdout.write(bytes.subarray(0, split)); h.child.stdout.write(bytes.subarray(split));
    assert.equal(h.service.snapshot().title, 'Musik 🎵');
    assert.equal((await h.service.command('play')).reason, 'unsupported');
    assert.equal((await h.service.command('seek')).reason, 'unsupported');
    assert.equal(h.child.writes.length, 0);
    const result = h.service.command('pause');
    const sent = JSON.parse(h.child.writes[0]);
    assert.equal(sent.source, h.service.state.source); assert.equal(sent.action, 'pause'); assert.ok(sent.expiresAt > Date.now());
    assert.equal((await h.service.command('next')).reason, 'busy');
    h.send({ type: 'result', id: 'unknown', ok: true });
    assert.ok(h.service.pending);
    h.send({ type: 'result', id: sent.id, ok: false, reason: 'rejected' });
    assert.deepEqual(await result, { ok: false, reason: 'rejected' });
  } finally { h.service.stop(); }
});
test('Timeout releases the command lock; lost sessions clear metadata and pending controls', async () => {
  const h = harness();
  try {
    h.send(sample());
    assert.equal((await h.service.command('next')).reason, 'timeout');
    assert.equal(h.service.pending, null);
    const pending = h.service.command('pause'); h.child.kill();
    assert.equal((await pending).reason, 'disconnected');
    assert.equal(h.service.snapshot().title, '');
    assert.equal(h.service.snapshot().status, 'error');
    h.service.refresh(); assert.equal(h.children.length, 2);
    h.send({ type: 'state', status: 'disconnected' });
    assert.equal((await h.service.command('pause')).reason, 'disconnected');
  } finally { h.service.stop(); }
});
test('Stopping closes the helper and unsupported platforms fail gracefully', () => {
  const h = harness(); h.service.stop(); assert.ok(h.child.killed); assert.equal(h.service.child, null);
  const service = new MusicService({ platform: 'linux' }); service.start(); assert.equal(service.snapshot().status, 'unavailable'); service.stop();
});
test('An unsupported Windows API is reported without restarting endlessly', () => {
  const h = harness();
  try {
    h.send({ type: 'state', status: 'unavailable' }); h.child.kill();
    assert.equal(h.service.snapshot().status, 'unavailable'); assert.equal(h.service.retry, null);
  } finally { h.service.stop(); }
});
