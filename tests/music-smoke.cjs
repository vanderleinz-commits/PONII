const { _electron: electron } = require('playwright');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const dataDir = fs.mkdtempSync(path.join(root, '..', 'vanotch-music-test-'));
const shots = path.resolve(root, '../music-screenshots'); fs.mkdirSync(shots, { recursive: true });
let app;
(async () => {
  const packaged = process.env.VANOTCH_EXECUTABLE;
  app = await electron.launch({ executablePath: packaged || require('electron'), args: [...(packaged ? [] : [root]), '--test-mode', `--data-dir=${dataDir}`] });
  const page = await app.firstWindow(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.waitForFunction(() => typeof ready !== 'undefined' && ready);
  let real;
  for (let i = 0; i < 60; i++) {
    real = await page.evaluate(() => window.desktop.musicState());
    if (real.status !== 'connecting') break;
    await page.waitForTimeout(200);
  }
  assert.ok(['connected', 'disconnected'].includes(real.status), `Native helper failed: ${real.status}`);
  console.log('Native Windows helper: ' + JSON.stringify({ status: real.status, titleAvailable: !!real.title, artworkAvailable: !!real.artwork }));
  // Replace only this isolated test process's IPC handlers. Never control the real Spotify session.
  await app.evaluate(({ ipcMain, BrowserWindow, app }) => {
    app.__vanotchTestMusic.stop();
    global.__musicCalls = [];
    ipcMain.removeHandler('music-command');
    ipcMain.handle('music-command', async (_e, action) => {
      global.__musicCalls.push(action);
      await new Promise(resolve => setTimeout(resolve, 150));
      if (action === 'previous') return { ok: false, reason: 'rejected' };
      global.__musicFixture.playing = action !== 'pause'; global.__musicFixture.measuredAt = Date.now();
      BrowserWindow.getAllWindows()[0].webContents.send('music-changed', global.__musicFixture);
      return { ok: true };
    });
  });
  const send = async value => app.evaluate(({ BrowserWindow }, value) => {
    global.__musicFixture = value; BrowserWindow.getAllWindows()[0].webContents.send('music-changed', value);
  }, value);
  const fixture = { status: 'connected', source: 'Spotify.exe', title: 'Ruang kecil, ritme sendiri', artist: 'Vanotch · Pemutar uji', album: 'Contoh tampilan musik', artwork: 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'app/icon.png')).toString('base64'),
    playing: true, positionMs: 65000, durationMs: 210000, measuredAt: Date.now(), controls: { pause: true, play: true, toggle: true, previous: true, next: false } };
  await page.locator('#capsule').click({ position: { x: 55, y: 30 } });
  await page.locator('[data-tab=music]').click();
  await send({ status: 'disconnected', controls: {} });
  await page.locator('#music-view h2').filter({ hasText: 'Musikmu, dekat di sini.' }).waitFor();
  assert.equal(await page.locator('.music-control:disabled').count(), 3);
  await page.locator('#island').screenshot({ path: path.join(shots, '01-spotify-belum-terhubung.png') });
  await send(fixture);
  await page.locator('#music-view h2').filter({ hasText: fixture.title }).waitFor();
  assert.equal(await page.locator('.music-art img').getAttribute('src'), fixture.artwork);
  assert.equal(await page.locator('[data-music-action=next]').isDisabled(), true);
  assert.equal(await page.locator('[data-music-action=pause]').isEnabled(), true);
  await page.locator('#island').screenshot({ path: path.join(shots, '02-spotify-musik.png') });
  const before = await page.locator('#music-progress').evaluate(el => el.value);
  await page.waitForFunction(value => document.querySelector('#music-progress').value > value, before, { timeout: 4000 });
  await page.locator('[data-music-action=pause]').click();
  await page.locator('[data-music-action=play]:enabled').waitFor();
  assert.deepEqual(await app.evaluate(() => global.__musicCalls), ['pause']);
  await page.locator('[data-music-action=previous]').click();
  await page.waitForFunction(() => document.querySelector('#music-feedback').textContent.includes('belum menerima'));
  assert.equal(await page.locator('[data-music-action=play]').isEnabled(), true);
  for (const title of ['Lagu kedua', 'Lagu ketiga', 'Lagu keempat']) {
    await send({ ...fixture, title, metadataPending: true, durationMs: 0, artwork: '' });
    await page.waitForFunction(title => document.querySelector('#music-view h2').textContent === title, title);
    assert.equal(await page.locator('#music-view .eyebrow').textContent(), 'MEMPERBARUI LAGU…');
    await send({ ...fixture, title });
    await page.waitForFunction(title => document.querySelector('#music-view h2').textContent === title && document.querySelector('#music-view .eyebrow').textContent === 'SEDANG DIPUTAR', title);
  }
  await send({ ...fixture, title: '<img src=x onerror=alert(1)>', artwork: '' });
  await page.waitForFunction(() => document.querySelector('#music-view h2').textContent.startsWith('<img'));
  assert.equal(await page.locator('#music-view h2 img').count(), 0);
  await send({ status: 'error', controls: {} });
  await page.locator('#music-view h2').filter({ hasText: 'Koneksi musik terputus.' }).waitFor();
  assert.equal(await page.locator('.music-control:disabled').count(), 3);
  assert.equal(await page.locator('.music-art img').count(), 0);
  await send(fixture);
  await page.locator('[data-tab=notes]').click();
  await page.locator('#note-text').fill('Catatan tetap aman saat musik berganti.');
  await send({ ...fixture, title: 'Lagu berikutnya' });
  assert.equal(await page.locator('#note-text').inputValue(), 'Catatan tetap aman saat musik berganti.');
  await page.locator('#collapse-button').click(); await page.locator('#mouth-button').click();
  await page.waitForFunction(() => rolled && document.querySelector('#notch-stage').getBoundingClientRect().height <= 18.1);
  await send(fixture); await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => rolled && !open), true);
  assert.equal(await page.locator('#reminder').isVisible(), false);
  await page.locator('#unroll-button').click();
  await page.locator('#capsule').click({ position: { x: 55, y: 30 } });
  await page.locator('[data-tab=music]').click();
  await app.evaluate(({ BrowserWindow }) => { const win = BrowserWindow.getAllWindows()[0]; win.setResizable(true); win.setSize(480, 580); win.setResizable(false); });
  await page.waitForFunction(() => innerWidth === 480 && innerHeight === 580);
  assert.equal(await page.evaluate(() => document.querySelector('#panel').getBoundingClientRect().bottom <= innerHeight), true);
  assert.equal(await page.locator('.tabs').evaluate(el => el.scrollWidth <= el.clientWidth), true);
  await page.locator('#content').evaluate(el => el.scrollTop = el.scrollHeight);
  await page.locator('#island').screenshot({ path: path.join(shots, '03-spotify-layar-kecil.png') });
  assert.deepEqual(errors, []);
  await page.evaluate(() => flush());
  const saved = fs.readFileSync(path.join(dataDir, 'vanotch.json'), 'utf8'); assert.ok(!saved.includes(fixture.title));
  const childIds = await app.evaluate(() => process.getActiveResourcesInfo());
  assert.ok(Array.isArray(childIds));
  await app.close(); app = null;
  console.log('PASS: real native session read, music states, controls via isolated fixtures, errors, metadata escaping, progress, rolled mode, notes, small layout, metadata not persisted.');
})().catch(async error => { console.error(error); if (app) await app.close().catch(() => {}); process.exitCode = 1; });
