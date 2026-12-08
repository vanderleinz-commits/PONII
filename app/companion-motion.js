/* Surface choreography. Playback is a mood signal, not an inferred audio beat. */
window.PoniiMotion = (() => {
  const root = document.querySelector('#island');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = false, enabled = true, settleTimer;
  function sync() {
    const quiet = reduced.matches || document.body.dataset.motion === 'minimal';
    const mode = quiet || root.classList.contains('ui-hidden') || root.classList.contains('device-active')
      ? 'rest' : root.classList.contains('expanded') ? 'panel'
      : root.classList.contains('rolled') ? 'fold' : 'face';
    root.dataset.motionSurface = mode;
    root.dataset.motionMood = playing && enabled ? 'listening' : 'idle';
  }
  function update(value) {
    const next = value?.status === 'connected' && value.playing === true;
    if (playing && !next && enabled) {
      clearTimeout(settleTimer);
      root.classList.add('motion-caught');
      settleTimer = setTimeout(() => root.classList.remove('motion-caught'), 1150);
    }
    if (next) { clearTimeout(settleTimer); root.classList.remove('motion-caught'); }
    playing = next;
    sync();
  }
  function configure(settings) { enabled = settings.musicEffects !== false; sync(); }
  const observer = new MutationObserver(sync);
  observer.observe(root, {attributes:true, attributeFilter:['class']});
  observer.observe(document.body, {attributes:true, attributeFilter:['data-motion','data-character']});
  reduced.addEventListener('change', sync);
  window.addEventListener('beforeunload', () => {observer.disconnect(); clearTimeout(settleTimer); reduced.removeEventListener('change', sync);});
  sync();
  return {update, configure};
})();
