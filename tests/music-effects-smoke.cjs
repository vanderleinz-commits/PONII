const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { _electron: electron } = require('playwright');
const root = path.resolve(__dirname, '..');
const dataDir = fs.mkdtempSync(path.resolve(root, '../music-effects-test-'));
const shots = path.resolve(root, '../music-effects-preview'); fs.mkdirSync(shots, { recursive: true });
const frames = path.join(shots, 'frames'); fs.mkdirSync(frames, { recursive: true });
let app;
async function launch() {
  const packaged = process.env.VANOTCH_EXECUTABLE;
  app = await electron.launch({ executablePath: packaged || require('electron'), args: [...(packaged ? [] : [root]), '--test-mode', `--data-dir=${dataDir}`] });
  const page = await app.firstWindow(); await page.waitForFunction(() => typeof ready !== 'undefined' && ready);
  await app.evaluate(({ app }) => app.__vanotchTestMusic.stop());
  await page.evaluate(() => { state.settings.quiet = true; });
  return page;
}
const fixture = { status: 'connected', source: 'Spotify.exe', title: 'Musik contoh', artist: 'Pemutar uji', album: '', artwork: '', playing: true, positionMs: 1000, durationMs: 120000, measuredAt: Date.now(), controls: { pause: true, play: true, next: true } };
async function send(patch) { await app.evaluate(({ BrowserWindow }, value) => BrowserWindow.getAllWindows()[0].webContents.send('music-changed', value), { ...fixture, ...patch }); }
const playing = page => page.locator('#island').evaluate(el => el.classList.contains('music-playing'));
(async () => {
  let page = await launch(); const errors = []; page.on('pageerror', error => errors.push(error.message));
  await send({ status: 'disconnected', playing: false });
  await page.waitForFunction(() => !document.querySelector('#island').classList.contains('music-playing'));
  const base = await page.locator('#notch-stage').evaluate(el => ({ width: el.offsetWidth, height: el.offsetHeight }));
  await send({});
  await page.waitForFunction(() => document.querySelector('#island').classList.contains('music-playing'));
  assert.equal(await page.locator('.music-equalizer i').count(), 10);
  const transform = await page.locator('.music-equalizer i').first().evaluate(el => getComputedStyle(el).transform);
  await page.waitForFunction(transform => getComputedStyle(document.querySelector('.music-equalizer i')).transform !== transform, transform);
  assert.deepEqual(await page.locator('#notch-stage').evaluate(el => ({ width: el.offsetWidth, height: el.offsetHeight })), base);
  assert.equal(await page.locator('#music-visuals').evaluate(el => getComputedStyle(el).pointerEvents), 'none');
  await page.waitForFunction(() => !document.querySelector('#island').classList.contains('music-arrival'));
  await send({ title: 'Musik kedua' });
  assert.equal(await page.locator('#island').evaluate(el => el.classList.contains('music-arrival')), true);
  let frame = 0;
  for (const key of ['duck', 'mellow', 'sleepy', 'gengar', 'deadpan', 'grumpy', 'curious', 'glasses', 'rose', 'cinder']) {
    await page.evaluate(key => { state.settings.character = key; render(); }, key);
    await page.waitForTimeout(150);
    assert.equal(await playing(page), true);
    assert.equal(await page.locator('.notch-character').evaluate(el => el.getAnimations().some(a => a.animationName === 'music-face-sway')), true);
    await page.locator('#notch-stage').screenshot({ path: path.join(shots, `musik-${key}.png`) });
    if (process.env.VANOTCH_CAPTURE_MUSIC === '1' && ['grumpy', 'curious'].includes(key)) {
      for (let i = 0; i < 24; i++) {
        await page.locator('#notch-stage').screenshot({ path: path.join(frames, String(frame++).padStart(3, '0') + '.png') });
        await page.waitForTimeout(80);
      }
    }
  }
  await send({ playing: false });
  await page.waitForFunction(() => !document.querySelector('#island').classList.contains('music-playing'));
  await page.waitForFunction(() => Number(getComputedStyle(document.querySelector('#music-visuals')).opacity) < .01);
  assert.ok(await page.locator('.music-equalizer i').first().evaluate(el => el.getAnimations().every(a => a.playState === 'paused')));
  await page.locator('#notch-stage').screenshot({ path: path.join(shots, 'musik-dijeda.png') });
  await send({});
  await page.evaluate(() => { state.settings.motion = 'minimal'; render(); });
  assert.equal(await page.locator('.music-visuals').evaluate(el => el.getAnimations({ subtree: true }).length), 0);
  assert.equal(await page.locator('.music-wave').isVisible(), false);
  await page.evaluate(() => { state.settings.motion = 'normal'; render(); });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await page.locator('.music-visuals').evaluate(el => el.getAnimations({ subtree: true }).length), 0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('#mouth-button').click();
  await page.waitForFunction(() => rolled && document.querySelector('#notch-stage').offsetHeight === 18);
  await send({ title: 'Musik ketiga' });
  assert.equal(await page.evaluate(() => rolled && !open), true);
  assert.equal(await page.locator('#notch-stage').evaluate(el => el.offsetHeight), 18);
  assert.ok(await page.locator('.music-equalizer i').first().evaluate(el => el.getAnimations().every(a => a.playState === 'paused')));
  await page.locator('#notch-stage').screenshot({ path: path.join(shots, 'musik-tergulung.png') });
  await page.locator('#unroll-button').click();
  await page.waitForFunction(() => !rolled && document.querySelector('#notch-stage').offsetHeight === 84);
  await page.locator('#capsule').click({ position: { x: 55, y: 25 } });
  assert.ok(await page.locator('.music-equalizer i').first().evaluate(el => el.getAnimations().every(a => a.playState === 'paused')));
  await page.locator('#settings-toggle').click();
  assert.equal(await page.locator('[name=musicEffects]').isChecked(), true);
  await page.locator('[name=musicEffects]').uncheck();
  await page.locator('#settings-form').evaluate(form => form.requestSubmit());
  assert.equal(await playing(page), false);
  await page.evaluate(() => flush());
  await app.close(); page = await launch();
  await send({});
  assert.equal(await page.evaluate(() => state.settings.musicEffects), false);
  assert.equal(await playing(page), false);
  await page.locator('#capsule').click({ position: { x: 55, y: 25 } });
  await page.locator('#settings-toggle').click();
  await page.locator('[name=musicEffects]').check();
  await page.locator('#settings-form').evaluate(form => form.requestSubmit());
  assert.equal(await playing(page), true);
  await page.locator('[data-panel-layout=compact]').click();
  await page.locator('[data-compact-module=music]').click();
  await send({ title: 'Musik di panel ringkas' });
  await page.waitForFunction(() => document.querySelector('.compact-track').textContent === 'Musik di panel ringkas');
  await page.locator('#collapse-button').click();
  assert.equal(await playing(page), true);
  await send({ status: 'error' });
  assert.equal(await playing(page), false);
  await send({ status: 'disconnected' });
  assert.equal(await playing(page), false);
  assert.deepEqual(errors, []);
  await app.close(); app = null;
  console.log('PASS: moving playback effects on all ten faces, pause/disconnect, track ripple, no resizing/click interception, rolled/panel suspension, minimal/reduced motion, opt-out persistence and compact playback.');
})().catch(async error => { console.error(error); if (app) await app.close().catch(() => {}); process.exitCode = 1; });
