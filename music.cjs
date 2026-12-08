const { spawn } = require('node:child_process');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const ACTIONS = new Set(['play', 'pause', 'toggle', 'previous', 'next']);
const isSpotify = source => typeof source === 'string' && /^(Spotify(\.exe)?|SpotifyAB\.SpotifyMusic_[a-z0-9]+!Spotify)$/i.test(source);
const blank = (status = 'connecting') => ({ status, source: '', title: '', artist: '', album: '', artwork: '', playing: false,
  positionMs: 0, durationMs: 0, measuredAt: Date.now(), controls: { play: false, pause: false, toggle: false, previous: false, next: false } });
function normalize(raw) {
  if (raw.status !== 'connected') return blank(['disconnected', 'unavailable', 'error'].includes(raw.status) ? raw.status : 'error');
  if (!isSpotify(raw.source)) return blank('disconnected');
  const clean = value => typeof value === 'string' ? value.slice(0, 2000) : '';
  const number = value => Number.isFinite(value) ? Math.max(0, Math.min(value, 604800000)) : 0;
  const durationMs = number(raw.durationMs);
  const artwork = typeof raw.artwork === 'string' && raw.artwork.length < 2900000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(raw.artwork) ? raw.artwork : '';
  return { status: 'connected', source: raw.source, title: clean(raw.title), artist: clean(raw.artist), album: clean(raw.album), artwork, metadataPending: raw.metadataPending === true,
    playing: raw.playing === true, positionMs: Math.min(number(raw.positionMs), durationMs), durationMs,
    measuredAt: Number.isFinite(raw.measuredAt) && Math.abs(raw.measuredAt - Date.now()) < 60000 ? raw.measuredAt : Date.now(),
    controls: Object.fromEntries([...ACTIONS].map(action => [action, raw.controls?.[action] === true])) };
}
class MusicService extends EventEmitter {
  constructor(options = {}) {
    super(); this.spawn = options.spawn || spawn; this.platform = options.platform || process.platform;
    this.helper = options.helper || path.join(__dirname, 'native/bin/Vanotch.SpotifyBridge.exe');
    this.state = blank(); this.child = null; this.stopped = false; this.pending = null; this.sequence = 0; this.retry = null;
    this.restartDelay = options.restartDelay ?? 3000; this.commandTimeout = options.commandTimeout ?? 6000;
    this.failures = 0;
  }
  snapshot() { return structuredClone(this.state); }
  publish(state) { this.state = state; this.emit('state', this.snapshot()); }
  start() {
    if (this.child || this.stopped) return;
    if (this.platform !== 'win32') { this.publish(blank('unavailable')); return; }
    clearTimeout(this.retry); this.publish(blank());
    let child;
    try { child = this.spawn(this.helper, [String(process.pid)], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] }); }
    catch { this.failed(); return; }
    this.child = child;
    let buffer = '', lastMessage = Date.now(), ended = false, unavailable = false;
    const finish = () => {
      if (ended) return; ended = true; clearInterval(watchdog);
      if (this.child === child) {
        this.child = null; this.finishCommand(false, 'disconnected');
        if (unavailable) this.publish(blank('unavailable')); else this.failed();
      }
    };
    const watchdog = setInterval(() => { if (Date.now() - lastMessage > 35000) child.kill(); }, 5000);
    watchdog.unref?.();
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', chunk => {
      if (this.child !== child || this.stopped) return;
      buffer += chunk;
      if (buffer.length > 4000000) { child.kill(); return; }
      let end;
      while ((end = buffer.indexOf('\n')) !== -1) {
        const line = buffer.slice(0, end); buffer = buffer.slice(end + 1);
        try {
          const message = JSON.parse(line);
          if (message.type === 'state') {
            lastMessage = Date.now(); unavailable = message.status === 'unavailable';
            if (['connected', 'disconnected'].includes(message.status)) this.failures = 0;
            this.publish(normalize(message));
          }
          if (message.type === 'result' && message.id === this.pending?.id) this.finishCommand(message.ok === true, message.reason);
        } catch { /* Discard malformed messages without exposing metadata in logs. */ }
      }
    });
    child.stderr.on('data', () => {});
    child.stdin.on('error', () => { child.kill(); });
    child.on('error', finish); child.on('exit', finish);
  }
  failed() {
    if (this.stopped) return;
    this.publish(blank('error'));
    const delay = Math.min(60000, this.restartDelay * 2 ** Math.min(5, this.failures++));
    this.retry = setTimeout(() => this.start(), delay); this.retry.unref?.();
  }
  refresh() {
    if (this.stopped) return;
    if (this.child?.stdin.writable) this.child.stdin.write('refresh\n');
    else { clearTimeout(this.retry); this.start(); }
  }
  command(action) {
    if (!ACTIONS.has(action)) return Promise.resolve({ ok: false, reason: 'unsupported' });
    if (this.pending) return Promise.resolve({ ok: false, reason: 'busy' });
    if (this.state.status !== 'connected' || !this.child?.stdin.writable) return Promise.resolve({ ok: false, reason: 'disconnected' });
    if (!this.state.controls[action]) return Promise.resolve({ ok: false, reason: 'unsupported' });
    return new Promise(resolve => {
      const id = String(++this.sequence);
      this.pending = { id, resolve, timer: setTimeout(() => { this.finishCommand(false, 'timeout'); this.refresh(); }, this.commandTimeout) };
      this.child.stdin.write(JSON.stringify({ id, action, source: this.state.source, expiresAt: Date.now() + 5000 }) + '\n');
    });
  }
  finishCommand(ok, reason = '') {
    const pending = this.pending; if (!pending) return;
    this.pending = null; clearTimeout(pending.timer);
    pending.resolve({ ok, reason: ['unsupported', 'busy', 'disconnected', 'rejected', 'failed', 'timeout'].includes(reason) ? reason : ok ? '' : 'failed' });
  }
  stop() {
    this.stopped = true; clearTimeout(this.retry); this.finishCommand(false, 'disconnected');
    const child = this.child; this.child = null;
    if (child) { child.stdin.end(); child.kill(); }
  }
}
module.exports = { MusicService, normalize, isSpotify };
