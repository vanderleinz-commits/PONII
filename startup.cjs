const path = require('node:path');
const name = 'Ponii';
const legacyName = 'Vanotch';

function options(executable) {
  return { path: executable, args: ['--startup'] };
}

// Electron 44 parses the lookup path as a Windows command line. Its
// openAtLogin flag also checks the AppUserModelID instead of a custom name.
function registration(app, entry, itemName) {
  const lookup = { ...entry, path: '"' + path.win32.normalize(entry.path) + '"' };
  return app.getLoginItemSettings(lookup).launchItems.find(item =>
    item.scope === 'user' && item.name.toLowerCase() === itemName.toLowerCase());
}

function enabled(app, entry) {
  return registration(app, entry, name)?.enabled === true;
}

function write(app, entry, value, keepRegistered = false) {
  app.setLoginItemSettings({ ...entry, name, openAtLogin: value || keepRegistered, enabled: value });
  const item = registration(app, entry, name);
  // launchItems omits switches such as --startup. Verify the named entry's
  // executable and approval here, using the explicit arguments on writes.
  const applied = value || keepRegistered ? item?.enabled === value : !item;
  if (!applied) {
    throw new Error('Windows has not applied startup changes. Check Startup Apps.');
  }
}

function set(app, entry, value) {
  write(app, entry, !!value);
}

function initialize(app, entry, prefs) {
  const previous = options(prefs.startupPath || entry.path);
  const moved = path.win32.resolve(previous.path).toLowerCase() !== path.win32.resolve(entry.path).toLowerCase();
  const current = registration(app, entry, name);
  const legacy = registration(app, entry, legacyName) || (moved && registration(app, previous, legacyName));
  const prior = current || (moved && registration(app, previous, name)) || legacy;
  if (!current && (prior || !prefs.startupConfigured)) {
    write(app, entry, prior ? prior.enabled : true, !!prior);
  }
  if (legacy) app.setLoginItemSettings({ ...entry, name: legacyName, openAtLogin: false });
  if (prefs.startupConfigured && !moved && prefs.startupPath) return false;
  prefs.startupConfigured = true;
  prefs.startupPath = entry.path;
  return true;
}

module.exports = { options, enabled, set, initialize };
