// Fetch only the current Windows Spotify track; never accept arbitrary URLs from UI.
const keyOf = s => s.status === 'connected' && !s.metadataPending && s.title && s.artist
  ? JSON.stringify([s.title, s.artist, s.album || '', Math.round((s.durationMs || 0) / 1000)]) : '';
function parseLrc(text) {
  const offset = Number(String(text || '').match(/\[offset:([+-]?\d+)\]/i)?.[1] || 0);
  const lines = [];
  for (const line of String(text || '').slice(0, 100000).split('\n')) {
    const tags = [...line.matchAll(/\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g)];
    const words = line.replace(/\[[^\]]*\]/g, '').trim();
    for (const tag of tags) if (+tag[2] < 60) lines.push({ at: (+tag[1] * 60 + +tag[2] + Number('0.' + (tag[3] || '0'))) * 1000, text: words });
  }
  return lines.map(line => ({ ...line, at: Math.max(0, line.at - offset) })).sort((a, b) => a.at - b.at).slice(0, 2000);
}
class LyricsService {
  constructor(fetcher = fetch) { this.fetch = fetcher; this.cache = new Map(); this.pending = null; }
  async get(state) {
    const key = keyOf(state);
    if (!key) { this.pending?.controller.abort(); return { key, status: 'idle' }; }
    const cached = this.cache.get(key);
    if (cached && cached.until > Date.now()) return cached.result;
    if (this.pending?.key === key) return this.pending.promise;
    this.pending?.controller.abort();
    const controller = new AbortController();
    const pending = { key, controller };
    this.pending = pending;
    pending.promise = (async () => {
      const timeout = setTimeout(() => controller.abort(), 10000);
      let result;
      try {
        const params = new URLSearchParams({ track_name: state.title, artist_name: state.artist });
        if (state.album) params.set('album_name', state.album);
        if (state.durationMs > 0) params.set('duration', String(state.durationMs / 1000));
        const response = await this.fetch('https://lrclib.net/api/get?' + params, { signal: controller.signal, headers: { 'User-Agent': 'Vanotch/1.8.0', Accept: 'application/json' } });
        if (response.status === 404) result = { key, status: 'missing' };
        else {
          if (!response.ok) throw new Error('Unavailable');
          const reader = response.body.getReader(); let size = 0, chunks = [];
          try { while (true) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > 512000) throw new Error('Too large'); chunks.push(Buffer.from(value)); } }
          finally { await reader.cancel(); }
          const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          const lines = parseLrc(data.syncedLyrics);
          const plain = typeof data.plainLyrics === 'string' ? data.plainLyrics.slice(0, 100000) : '';
          result = { key, status: data.instrumental ? 'instrumental' : lines.length ? 'synced' : plain ? 'plain' : 'missing', lines, plain };
        }
      } catch { result = { key, status: 'error' }; }
      finally { clearTimeout(timeout); if (this.pending === pending) this.pending = null; }
      if (!controller.signal.aborted && !['error', 'missing'].includes(result.status)) {
        this.cache.delete(key); this.cache.set(key, { result, until: Date.now() + (result.status === 'error' ? 30000 : 1800000) });
        while (this.cache.size > 12) this.cache.delete(this.cache.keys().next().value);
      }
      return result;
    })();
    return pending.promise;
  }
  stop() { this.pending?.controller.abort(); this.cache.clear(); }
}
module.exports = { LyricsService, keyOf, parseLrc };
