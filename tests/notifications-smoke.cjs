const { _electron } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

async function testNotifications() {
  const root = path.resolve(__dirname, '..');
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'ponii-notifications-'));
  // Before this release, these values were forced off on every launch.
  fs.writeFileSync(path.join(data, 'desktop.json'), JSON.stringify({ appNotifications: false, notificationPreview: false, rolled: true }));
  const packaged = process.env.PONII_EXECUTABLE;
  const app = await _electron.launch({
    executablePath: packaged || require('electron'),
    args: [...(packaged ? [] : [root]), '--test-mode', '--data-dir=' + data]
  });
  try {
    const page = await app.firstWindow();
    await page.waitForFunction(() => typeof ready !== 'undefined' && ready && rolled);
    assert.equal(await page.evaluate(() => desktopPrefs.appNotifications), true);
    const stage = page.locator('#notch-stage');
    const bar = page.locator('#fold-notice');
    await page.waitForFunction(() => document.querySelector('#notch-stage').offsetHeight === 34);
    const height = await stage.evaluate(el => el.offsetHeight);
    const emit = (id, appName) => app.evaluate(({ app }, value) =>
      app.__yourSpaceTestNotifications.emit('notification', value),
    { id, appName, title: '<Test message>', body: 'Preview body', at: Date.now() });

    await emit('first', 'WhatsApp');
    await page.waitForFunction(() => currentNotice?.id === 'first');
    assert.equal(await bar.locator('b').textContent(), '<Test message>');
    assert.match(await bar.locator('small').textContent(), /WhatsApp/);
    assert.equal(await stage.evaluate(el => el.offsetHeight), height);
    assert.equal(await page.evaluate(() => rolled && !open), true);
    assert.equal(await bar.evaluate(el => getComputedStyle(el).animationName), 'fold-notice-slide');

    await page.waitForFunction(() => getComputedStyle(document.querySelector('#fold-notice')).opacity === '1');
    assert.equal(await page.locator('#unroll-button').evaluate(el => getComputedStyle(el).opacity), '0');
    await emit('second', 'Mail');
    await page.waitForFunction(() => currentNotice?.id === 'second');
    assert.match(await bar.locator('small').textContent(), /Mail/);
    assert.equal(await page.evaluate(() => rolled && !open), true);
    await page.waitForFunction(() => !deviceActive);
    assert.equal(await bar.isVisible(), false);
    assert.equal(await page.locator('#unroll-button').evaluate(el => el.inert), false);

    await page.evaluate(() => setRolled(false, false));
    await emit('face', 'Calendar');
    await page.waitForFunction(() => currentNotice?.id === 'face');
    assert.equal(await page.locator('#device-notice').isVisible(), true);
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#device-notice')).opacity === '1', null, {timeout:1500});
    assert.equal(await bar.isVisible(), false);

    await page.evaluate(() => setOpen(true, 'settings'));
    assert.equal(await page.locator('#panel-device-notice').isVisible(), true);
    await page.locator('#notification-preview-choice').uncheck();
    await page.waitForFunction(() => currentNotice?.title === 'New notification');
    await page.locator('#app-notifications-choice').uncheck();
    await page.waitForFunction(() => !deviceActive && !desktopPrefs.appNotifications);
    await emit('off', 'Mail');
    assert.equal(await page.locator('#panel-device-notice').isVisible(), false);
    console.log('PASS: folded slide, stable height, multi-app queue, face/panel, redaction and opt-out.');
  } finally {
    await app.close();
  }
}

testNotifications().catch(error => { console.error(error); process.exitCode = 1; });
