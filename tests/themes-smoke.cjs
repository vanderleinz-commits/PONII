const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { _electron: electron } = require('playwright');
const C = require('../app/core.js');
const root = path.resolve(__dirname, '..');
const dataDir = fs.mkdtempSync(path.resolve(root, '../themes-test-'));
const shots = path.resolve(root, '../themes-current'); fs.mkdirSync(shots, { recursive: true });
const oldState = C.defaults(); oldState.settings.character = 'patrick';
oldState.notes = [{ id: 'n', text: 'Catatan sebelum pembaruan', updatedAt: Date.now(), pinned: false }];
fs.writeFileSync(path.join(dataDir, 'vanotch.json'), JSON.stringify(oldState));
let app;
async function launch() {
  const packaged = process.env.VANOTCH_EXECUTABLE;
  app = await electron.launch({ executablePath: packaged || require('electron'), args: [...(packaged ? [] : [root]), '--test-mode', `--data-dir=${dataDir}`] });
  const page = await app.firstWindow(); await page.waitForFunction(() => typeof ready !== 'undefined' && ready);
  await page.evaluate(() => { state.settings.quiet = true; });
  return page;
}
(async () => {
  let page = await launch(); const errors = []; page.on('pageerror', error => errors.push(error.message));
  assert.equal(await page.evaluate(() => state.settings.character), 'curious');
  await page.locator('#capsule').click({ position: { x: 55, y: 25 } });
  await page.locator('#settings-toggle').click();
  assert.deepEqual(await page.locator('.character-option').evaluateAll(elements => elements.map(el => el.dataset.value)), ['duck', 'mellow', 'sleepy', 'glasses', 'rose', 'cinder', 'grumpy', 'curious', 'deadpan', 'gengar']);
  await page.locator('#panel').screenshot({ path: path.join(shots, 'galeri-tema.png') });
  for (const key of ['duck', 'sleepy', 'gengar', 'mellow', 'grumpy', 'curious', 'deadpan', 'glasses', 'rose', 'cinder']) {
    await page.locator(`[data-action=character][data-value=${key}]`).click();
    if (key === 'mellow') {
      assert.equal(await page.locator('.notch-character.mellow .notch-eyes > path').count(), 0);
      assert.equal(await page.locator('.notch-smirk').getAttribute('d'), 'M153 52q13-5 26 0');
    }
    await page.locator('#collapse-button').click();
    await page.waitForTimeout(400);
    await page.locator('#notch-stage').screenshot({ path: path.join(shots, `tema-${key}.png`) });
    const frame = await page.locator('#notch-stage').boundingBox();
    assert.equal(Math.round(frame.width), 332); assert.equal(Math.round(frame.height), 84);
    assert.ok(await page.locator('.notch-character').evaluate(el => el.getAnimations({ subtree: true }).length > 0));
    await page.locator('#mouth-button').click();
    await page.waitForFunction(() => rolled && document.querySelector('#notch-stage').getBoundingClientRect().height <= 18.1);
    await page.locator('#unroll-button').click();
    await page.waitForFunction(() => !rolled && document.querySelector('#notch-stage').getBoundingClientRect().height >= 83.9);
    await page.locator('#capsule').click({ position: { x: 55, y: 25 } });
    if (!await page.locator('.character-option').count()) await page.locator('#settings-toggle').click();
  }
  await page.locator('[data-tab=notes]').click();
  assert.equal(await page.locator('#content h2').textContent(), 'Catatan');
  assert.equal(await page.locator('#note-text').getAttribute('placeholder'), '');
  assert.equal(await page.locator('.note-hint').count(), 0);
  assert.equal(await page.locator('.note-preview span').first().textContent(), '');
  assert.ok(!(await page.locator('#content').textContent()).includes('Tangkap sebelum terlupa'));
  await page.locator('#note-text').fill('Catatan tanpa teks tambahan.');
  await page.evaluate(() => flush());
  await page.locator('#panel').screenshot({ path: path.join(shots, 'catatan.png') });
  await app.close(); page = await launch();
  assert.equal(await page.evaluate(() => state.settings.character), 'cinder');
  assert.equal(await page.evaluate(() => state.notes.length), 2);
  assert.ok(await page.evaluate(() => state.notes.some(n => n.text === 'Catatan sebelum pembaruan')));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await page.locator('.notch-character').evaluate(el => el.getAnimations({ subtree: true }).length), 0);
  assert.deepEqual(errors, []);
  await app.close(); app = null;
  console.log('PASS: retired-theme migration, seven-theme gallery, clean expressive face, all faces roll/unroll, animations/reduced motion, notes copy removal and restart persistence.');
})().catch(async error => { console.error(error); if (app) await app.close().catch(() => {}); process.exitCode = 1; });
