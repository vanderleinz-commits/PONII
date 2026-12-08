const { EventEmitter } = require('node:events');
const { spawn } = require('node:child_process');
const path = require('node:path');
const kinds = new Set(['usb', 'controller', 'storage', 'audio', 'camera', 'keyboard', 'mouse', 'ethernet', 'display']);
class DeviceService extends EventEmitter {
  constructor(options = {}) { super(); this.spawn = options.spawn || spawn; this.child = null; this.stopped = false; this.recent = new Map(); this.status = 'connecting'; }
  publish(raw) {
    if (!raw || raw.type !== 'device' || typeof raw.name !== 'string' || !kinds.has(raw.kind)) return;
    const name = raw.name.replace(/[\x00-\x1f]/g, '').trim().slice(0, 100); if (!name) return;
    const connected=raw.connected!==false;
    const key = raw.kind + ':' + name + ':' + connected, now = Date.now();
    for (const [k, at] of this.recent) if (now - at > 4000) this.recent.delete(k);
    if (this.recent.has(key)) return; this.recent.set(key, now);
    this.emit('device', { name, kind: raw.kind, connected, at: now });
  }
  setStatus(value) { this.status = value; this.emit('status', value); }
  start() {
    if (this.child || this.stopped || process.platform !== 'win32') return;
    const child = this.spawn(path.join(__dirname, 'native/bin/Vanotch.DeviceBridge.exe'), [String(process.pid)], { windowsHide: true, stdio: ['pipe','pipe','pipe'] });
    this.child = child; let buffer = '', last = Date.now(), ended = false;
    const finish = () => {
      if (ended) return; ended = true; clearInterval(watchdog); this.child = null;
      if (!this.stopped) { this.setStatus('error'); this.retry = setTimeout(() => this.start(), 10000); this.retry.unref?.(); }
    };
    const watchdog = setInterval(() => { if (Date.now() - last > 45000) child.kill(); }, 10000); watchdog.unref?.();
    child.stdout.setEncoding('utf8'); child.stdout.on('data', chunk => {
      buffer += chunk; if (buffer.length > 64000) { child.kill(); return; }
      let end; while ((end = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0,end); buffer = buffer.slice(end+1);
        try { const raw = JSON.parse(line); last = Date.now(); if (raw.type === 'ready') this.setStatus('ready'); if (raw.type === 'error' || raw.type === 'warning') this.setStatus('error'); this.publish(raw); } catch {}
      }
    });
    child.stderr.resume(); child.on('error', finish); child.on('exit', finish);
  }
  stop() { this.stopped = true; clearTimeout(this.retry); if (this.child) { this.child.stdin.end(); this.child.kill(); } }
}
module.exports = { DeviceService };
