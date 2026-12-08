/* Playback-driven decoration. No audio capture, BPM estimation, or track storage. */
window.VanotchEffects = (() => {
  const island = document.querySelector('#island');
  const rollTrack = document.querySelector('#roll-track');
  const rollLabel = rollTrack.querySelector('.roll-track-label');
  const rollArt = rollTrack.querySelector('.roll-record-art');
  rollArt.addEventListener('error', () => { rollArt.hidden = true; });
  let enabled = false, playing = false;
  function sync() {
    island.classList.toggle('music-playing', enabled && playing);

  }
  function update(value) {
    window.PoniiGroove.update(value); window.PoniiMotion.update(value);
    const nextPlaying = value.status === 'connected' && value.playing === true;
    const label = nextPlaying && !value.metadataPending && value.title
      ? [value.title, value.artist].filter(Boolean).join(' - ')
      : '';
    if (rollLabel.textContent !== label) {
      rollLabel.textContent = label;
      rollTrack.title = label;
    }
    const artwork = label && value.artwork;
    if (artwork && rollArt.getAttribute('src') !== artwork) {
      rollArt.src = artwork;
      rollArt.hidden = false;
    } else if (!artwork && rollArt.hasAttribute('src')) {
      rollArt.hidden = true;
      rollArt.removeAttribute('src');
    }
    rollTrack.hidden = !label;
    island.classList.toggle('roll-now-playing', !!label);
    playing = nextPlaying;
    sync();
  }
  function configure(settings) { window.PoniiGroove.configure(settings); window.PoniiMotion.configure(settings); enabled = settings.musicEffects !== false; sync(); }
  return { update, configure };
})();
