const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),P=require('../app/profile.js'),C=require('../app/core.js'),S=require('../startup.cjs');
test('profile initials, fallback and untrusted photos',()=>{assert.equal(P.initial('  pongó Satu'),'P');assert.equal(P.initial(''),'P');assert.equal(P.initial('éka'),'É');assert.equal(P.photo('https://host/photo.png'),'');const s=C.defaults();s.settings.profilePhoto='javascript:alert(1)';assert.equal(C.hydrate(s).settings.profilePhoto,'');s.settings.profilePhoto='data:image/png;base64,AAAA';assert.equal(C.hydrate(s).settings.profilePhoto,s.settings.profilePhoto);assert.match(P.welcome('Pongo',7),/pagi, Pongo/);assert.match(P.welcome('Pongo',21),/malam/);});
function windows(items = []) {
  const registrations = new Map(items.map(item => [item.name, item]));
  return {
    registrations,
    getLoginItemSettings: entry => ({
      openAtLogin: false,
      launchItems: [...registrations.values()].filter(item =>
        '"' + path.win32.normalize(item.path).toLowerCase() + '"' === entry.path.toLowerCase())
        .map(item => ({...item, args:[]}))
    }),
    setLoginItemSettings: ({openAtLogin, ...item}) => {
      if (openAtLogin) registrations.set(item.name, {...item, scope:'user'});
      else registrations.delete(item.name);
    }
  };
}
test('startup checks the named entry even when Electron openAtLogin is false', () => {
  const app = windows();
  const entry = S.options('C:/Apps/Ponii/Ponii.exe');
  const prefs = {};
  assert.equal(S.initialize(app, entry, prefs), true);
  assert.equal(S.enabled(app, entry), true);
  assert.deepEqual(app.registrations.get('Ponii').args, ['--startup']);
  S.set(app, entry, false);
  assert.equal(S.initialize(app, entry, prefs), false);
  assert.equal(S.enabled(app, entry), false);
});
test('startup reports blocked registration rather than pretending success', () => {
  const app = {...windows(), setLoginItemSettings() {}};
  const prefs = {};
  assert.throws(() => S.initialize(app, S.options('C:/Apps/Ponii.exe'), prefs), /Windows/);
  assert.equal(prefs.startupConfigured, undefined);
});
test('migration removes the old startup name and preserves the Windows opt-out', () => {
  const current = S.options('C:/New/Ponii.exe');
  for (const oldPath of [current.path, 'C:/Old/Vanotch.exe']) {
    for (const active of [true, false]) {
      const app = windows([{...S.options(oldPath), name:'Vanotch', enabled:active, scope:'user'}]);
      const prefs = {startupConfigured:true, startupPath:oldPath};
      S.initialize(app, current, prefs);
      assert.equal(app.registrations.has('Vanotch'), false);
      assert.equal(app.registrations.get('Ponii').path, current.path);
      assert.equal(S.enabled(app, current), active);
      assert.equal(prefs.startupPath, current.path);
      S.initialize(app, current, prefs);
      assert.equal(S.enabled(app, current), active);
    }
  }
});
