/* Playback from Windows; lyrics fetched lazily from LRCLIB. */
window.VanotchMusic = (() => {
  let state = { status: 'connecting', controls: {} }, busy = false, feedback = '';
  let icon, esc;
  const lyricSize = 'large';
  const lineAnimations = new Set();
  function configure(settings) { if (settings?.motion === 'minimal') cancelLineAnimations(); }
  function cancelLineAnimations() { for (const animation of lineAnimations) animation.cancel(); lineAnimations.clear(); }
  function animateLine(element, direction, secondary) {
    if (!element.animate || document.body.dataset.motion === 'minimal' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animation = element.animate([
      { opacity: 0, transform: 'translateY(' + direction * 10 + 'px)' },
      { opacity: secondary ? .65 : 1, transform: 'translateY(0)' }
    ], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
    lineAnimations.add(animation);
    animation.onfinish = animation.oncancel = () => lineAnimations.delete(animation);
  }
  let lyricKey = '', lyric = { status: 'idle' }, lyricIndex = -2;
  const trackKey = () => state.status === 'connected' && !state.metadataPending && state.title && state.artist ? JSON.stringify([state.title, state.artist, state.album || '', Math.round((state.durationMs || 0) / 1000)]) : '';
  function loadLyrics() {
    const key = trackKey();
    if (key === lyricKey) return;
    lyricKey = key; lyric = { status: key ? 'loading' : 'idle' }; lyricIndex = -2;
    if (!key) return;
    window.desktop.musicLyrics().then(result => {
      if (lyricKey !== key || trackKey() !== key) return;
      lyric = result.key === key ? result : { status: 'error' }; paint();
    }).catch(() => { if (lyricKey === key) { lyric = { status: 'error' }; paint(); } });
  }
  function lyricsView(compact = false) {
    queueMicrotask(loadLyrics);
    const valid = lyricKey === trackKey();
    const status = valid ? lyric.status : 'loading';
    const messages = { idle: 'Play a track to see lyrics.', loading: 'Finding lyrics…', missing: 'No lyrics for this track yet.', instrumental: 'Instrumental · no lyrics', error: 'Could not load lyrics. Check your connection.' };
    const body = status === 'plain' ? '<div class="lyrics-plain">' + esc(lyric.plain) + '</div>' : status === 'synced' ? '<p class="lyrics-current"></p><p class="lyrics-after"></p>' : '<p class="lyrics-status">' + (messages[status] || messages.idle) + '</p>';
    lyricIndex = -2;
    queueMicrotask(progress);
    return '<aside class="music-lyrics' + (compact ? ' lyrics-compact' : '') + '" data-size="' + lyricSize + '" aria-label="Song lyrics"><div class="lyrics-heading"><span>Lyrics · LRCLIB' + (status === 'plain' ? ' · unsynced' : '') + '</span>' + (status === 'error' || status === 'missing' ? '<button data-music-action="lyrics-retry">Try again</button>' : '') + '</div>' + body + '</aside>';
  }
  function lyricProgress(elapsed) {
    const box = document.querySelector('.music-lyrics');
    if (!box || lyricKey !== trackKey() || lyric.status !== 'synced') return;
    let index = -1;
    for (let i = 0; i < lyric.lines.length && lyric.lines[i].at <= elapsed; i++) index = i;
    if (index === lyricIndex) return;
    const previousIndex = lyricIndex;
    lyricIndex = index;
    cancelLineAnimations();
    for (const [selector, offset] of [['.lyrics-current', 0], ['.lyrics-after', 1]]) {
      const el = box.querySelector(selector);
      if (el) {
        el.textContent = index < 0 && offset === 0 ? '♪' : lyric.lines[index + offset]?.text || '♪';
        el.title = el.textContent;
        if (previousIndex !== -2) animateLine(el, index < previousIndex ? -1 : 1, offset === 1);
      }
    }
  }
  const time = value => { const seconds = Math.max(0, Math.floor((value || 0) / 1000)); return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`; };
  const primaryAction = () => state.controls?.[state.playing ? 'pause' : 'play'] ? state.playing ? 'pause' : 'play' : 'toggle';
  function view(iconFn, escapeFn) {
    icon = iconFn; esc = escapeFn;
    const connected = state.status === 'connected';
    const hasTrack = connected && !!state.title;
    const messages = {
      connecting: ['Connecting to Spotify…', 'Finding your player.'],
      disconnected: ['Your music, right here.', 'Play something in Spotify to get started.'],
      unavailable: ['Music controls are unavailable.', 'Windows 10 version 1809 or later is required.'],
      error: ['Music disconnected.', 'We’ll try again. You can also reconnect.'],
      connected: ['Spotify is connected.', 'Play a track in Spotify.']
    };
    const [title, detail] = messages[state.status] || messages.error;
    const control = (action, label, symbol, primary = false) => `<button class="music-control${primary ? ' music-primary' : ''}" data-music-action="${action}" aria-label="${label}" title="${label}" ${!connected || !hasTrack || !state.controls?.[action] || busy ? 'disabled' : ''}>${icon(symbol)}</button>`;
    return `<section id="music-view" class="music-view" aria-label="Spotify music" aria-busy="${busy}">
      <div class="music-heading"><span class="music-source"><i class="music-dot ${connected ? 'connected' : ''}"></i> Spotify <small>on this PC</small></span><button class="icon-button" data-music-action="refresh" aria-label="Reconnect Spotify" title="Reconnect">${icon('reset')}</button></div>
      <div class="music-record ${hasTrack ? 'has-track' : ''}"><div class="music-art">${hasTrack && state.artwork ? `<img src="${esc(state.artwork)}" alt="Album artwork${state.album ? ' ' + esc(state.album) : ''}">` : `<span aria-hidden="true">${icon('music')}</span>`}</div>
      <div class="music-meta"><span class="eyebrow">${state.metadataPending ? 'UPDATING TRACK…' : hasTrack ? state.playing ? 'NOW PLAYING' : 'PAUSED' : 'FIND YOUR RHYTHM'}</span><h2 ${hasTrack ? `title="${esc(state.title)}"` : ''}>${esc(hasTrack ? state.title : title)}</h2><p class="music-artist">${esc(hasTrack ? state.artist || 'Unknown artist' : detail)}</p>${hasTrack && state.album ? `<p class="music-album">${esc(state.album)}</p>` : ''}</div></div>
      <div class="music-progress" ${hasTrack && state.durationMs > 0 ? '' : 'hidden'}><progress id="music-progress" max="${state.durationMs || 1}" value="${state.positionMs || 0}" aria-label="Track progress"></progress><div><span id="music-elapsed">${time(state.positionMs)}</span><span>${time(state.durationMs)}</span></div></div>
      <div class="music-controls">${control('previous', 'Previous track', 'previous')}${control(primaryAction(), state.playing ? 'Pause music' : 'Play music', state.playing ? 'pause' : 'play', true)}${control('next', 'Next track', 'next')}</div>
      ${hasTrack ? lyricsView() : ''}
      <p id="music-feedback" class="music-feedback" role="status">${esc(feedback || (hasTrack ? '' : connected ? 'Choose a track in Spotify.' : 'No extra login needed.'))}</p>
      <button class="secondary music-open" data-music-action="open">${icon('arrow')} Open Spotify</button>
    </section>`;
  }
  function paint() {
    const current = document.querySelector('#music-view, #compact-music'); if (!current || !icon) return;
    cancelLineAnimations();
    const focused = current.contains(document.activeElement) ? document.activeElement.dataset.musicAction : null;
    current.outerHTML = current.id === 'compact-music' ? compactView(icon, esc) : view(icon, esc);
    if (focused) document.querySelector(`[data-music-action="${focused}"]:not(:disabled)`)?.focus({ preventScroll: true });
    progress();
  }
  function progress() {
    const bar = document.querySelector('#music-progress, #compact-music-progress');
    if (!bar || state.status !== 'connected') return;
    const elapsed = Math.min(state.durationMs || Infinity, Math.max(0, (state.positionMs || 0) + (state.playing ? Math.max(0, Date.now() - state.measuredAt) : 0)));
    if (bar) bar.value = elapsed;
    lyricProgress(elapsed);
    const label = document.querySelector('#music-elapsed'); if (label) label.textContent = time(elapsed);

  }

  function compactView(iconFn, escapeFn) {
    icon = iconFn; esc = escapeFn;
    const hasTrack = state.status === 'connected' && !!state.title;
    const control = (action, label, symbol) => `<button data-music-action="${action}" aria-label="${label}" title="${label}" ${!hasTrack || !state.controls?.[action] || busy ? 'disabled' : ''}>${icon(symbol)}</button>`;
    return `<section id="compact-music" class="compact-music" aria-label="Compact music" aria-busy="${busy}"><div class="compact-music-line"><button class="compact-art" data-expand-tab="music" aria-label="Open Music">${hasTrack && state.artwork ? `<img src="${esc(state.artwork)}" alt="Album artwork">` : icon('music')}</button><div class="compact-music-meta"><button class="compact-track" data-expand-tab="music" title="${esc(hasTrack ? state.title : 'Spotify')}">${esc(hasTrack ? state.title : 'Spotify')}</button><span class="compact-artist">${esc(state.metadataPending ? 'Updating track…' : hasTrack ? state.artist || 'Spotify' : state.status === 'connecting' ? 'Connecting…' : 'Nothing playing yet')}</span>${hasTrack ? `<div class="compact-music-controls">${control('previous', 'Previous track', 'previous')}${control(primaryAction(), state.playing ? 'Pause music' : 'Play music', state.playing ? 'pause' : 'play')}${control('next', 'Next track', 'next')}</div>` : '<button class="compact-open-spotify" data-music-action="open">Open Spotify ↗</button>'}</div></div><progress id="compact-music-progress" class="compact-music-progress" max="${state.durationMs || 1}" value="${state.positionMs || 0}" aria-label="Track progress" ${hasTrack && state.durationMs > 0 ? '' : 'hidden'}></progress>${hasTrack ? lyricsView(true) : ''}${feedback ? `<p class="compact-music-feedback" role="status">${esc(feedback)}</p>` : ''}</section>`;
  }
  let receivedEvent = false;
  function accept(value) {
    const changed = ['status', 'title', 'artist', 'album', 'artwork', 'playing', 'durationMs', 'metadataPending'].some(key => value[key] !== state[key]) || JSON.stringify(value.controls) !== JSON.stringify(state.controls);
    if (value.status !== state.status || value.title !== state.title) feedback = '';
    state = value;
    if (lyricKey !== trackKey()) { cancelLineAnimations(); lyricKey = ''; lyric = { status: 'idle' }; lyricIndex = -2; }
    window.VanotchEffects.update(value);
    if (changed) paint(); else progress();
  }
  window.desktop.on('music-changed', value => { receivedEvent = true; accept(value); });
  window.desktop.musicState().then(value => { if (!receivedEvent) accept(value); }).catch(() => { if (!receivedEvent) accept({ status: 'error', controls: {} }); });
  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-music-action]'); if (!button || button.disabled) return;
    const action = button.dataset.musicAction;
    if (action === 'lyrics-retry') { lyricKey = ''; loadLyrics(); paint(); return; }
    if (action === 'open') {
      const opened = await window.desktop.openSpotify().catch(() => false);
      if (!opened) { feedback = 'Could not open Spotify. Check that it’s installed.'; paint(); }
      return;
    }
    if (action === 'refresh') { feedback = ''; await window.desktop.refreshMusic().catch(() => {}); return; }
    if (busy) return;
    busy = true; feedback = ''; paint();
    try {
      const result = await window.desktop.musicCommand(action);
      if (!result.ok) feedback = ({ disconnected: 'Spotify disconnected. Open it again.', unsupported: 'This control is unavailable.', busy: 'Just a moment…', timeout: 'Spotify did not respond. Try again.', rejected: 'Spotify could not complete that.' })[result.reason] || 'Could not control music. Try again.';
    } catch { feedback = 'Music disconnected. Coba sambungkan ulang.'; }
    finally { busy = false; paint(); }
  });
  const progressTimer = setInterval(progress, 250);
  window.addEventListener('beforeunload', () => { clearInterval(progressTimer); cancelLineAnimations(); });
  return { view, compactView, configure };
})();

