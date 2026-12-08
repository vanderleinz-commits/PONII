// Opt-in only: this test skips a real Spotify track and returns to it.
if (process.env.VANOTCH_LIVE_SPOTIFY !== '1') throw new Error('Set VANOTCH_LIVE_SPOTIFY=1 to run the live playback test.');
const { _electron: electron } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { MusicService } = require('../music.cjs');
const root = path.resolve(__dirname, '..');
const controller = new MusicService();
let app, initial, skipped = false, restored = false;
function waitState(predicate, timeout = 10000) {
  return new Promise((resolve, reject) => {
    if (predicate(controller.state)) return resolve(controller.snapshot());
    const receive = value => { if (predicate(value)) { clearTimeout(timer); controller.off('state', receive); resolve(value); } };
    const timer = setTimeout(() => { controller.off('state', receive); reject(new Error('Spotify state did not update')); }, timeout);
    controller.on('state', receive);
  });
}
(async () => {
  controller.start();
  initial = await waitState(s => s.status === 'connected' && !!s.title && s.playing);
  assert.ok(initial.controls.next && initial.controls.previous);
  const dataDir = fs.mkdtempSync(path.resolve(root, '../music-live-'));
  const packaged = process.env.VANOTCH_EXECUTABLE;
  app = await electron.launch({ executablePath: packaged || require('electron'), args: [...(packaged ? [] : [root]), '--test-mode', `--data-dir=${dataDir}`] });
  const page = await app.firstWindow();
  await page.waitForFunction(() => typeof ready !== 'undefined' && ready);
  await page.locator('#capsule').click({ position: { x: 55, y: 25 } });
  await page.locator('[data-tab=music]').click();
  await page.waitForFunction(title => document.querySelector('#music-view h2')?.textContent === title, initial.title);
  assert.ok((await controller.command('next')).ok); skipped = true;
  await page.waitForFunction(title => {
    const text = document.querySelector('#music-view h2')?.textContent;
    return text && text !== title && document.querySelector('.music-record.has-track') && document.querySelector('#music-view .eyebrow').textContent !== 'MEMPERBARUI LAGU…';
  }, initial.title, { timeout: 10000 });
  const next = await page.evaluate(() => window.desktop.musicState());
  if (next.artwork) await page.waitForFunction(() => { const img = document.querySelector('.music-art img'); return img?.complete && img.naturalWidth > 0; }, null, { timeout: 6000 });
  else assert.equal(await page.locator('.music-art > span').count(), 1);
  console.log('PASS: packaged UI updated after an external Spotify skip without refresh. Artwork supplied by Windows: ' + !!next.artwork);
  for (let i = 0; i < 3 && !restored; i++) {
    assert.ok((await controller.command('previous')).ok);
    try {
      await page.waitForFunction(title => document.querySelector('#music-view h2')?.textContent === title, initial.title, { timeout: 2600 });
      restored = true;
    } catch { }
  }
  assert.ok(restored, 'Original song did not return');
  console.log('PASS: original song returned in Vanotch.');
})().catch(async error => {
  console.error(error.message);
  if (app) {
    const page = await app.firstWindow();
    console.error(await page.evaluate(async () => {
      const value = await window.desktop.musicState(); const img = document.querySelector('.music-art img');
      return { status: value.status, titleAvailable: !!value.title, artworkBytes: value.artwork?.length, pending: value.metadataPending, imagePresent: !!img, imageComplete: img?.complete, imageWidth: img?.naturalWidth, panelOpen: open, currentTab: tab };
    }).catch(() => ({})));
  }
  process.exitCode = 1;
}).finally(async () => {
  for (let i = 0; skipped && !restored && i < 3 && controller.state.controls.previous; i++) {
    await controller.command('previous').catch(() => {});
    try { await waitState(s => s.title === initial.title, 2200); restored = true; } catch { }
  }
  controller.stop(); if (app) await app.close().catch(() => {});
});
