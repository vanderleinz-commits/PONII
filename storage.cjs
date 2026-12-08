const fs = require('node:fs');
const path = require('node:path');
const Core = require('./app/core.js');
function createStore(directory, legacyDirectory) {
  const filename = path.join(directory, 'vanotch.json');
  function write(payload) {
    const raw = JSON.stringify(payload);
    if (raw.length > 5e6) throw new Error('Storage exceeds the 5 MB limit.');
    const value = Core.hydrate(JSON.parse(raw));
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(filename + '.tmp', JSON.stringify(value, null, 2));
    fs.renameSync(filename + '.tmp', filename);
    return value;
  }
  function read() {
    if (!fs.existsSync(filename) && legacyDirectory) {
      const legacyFile = path.join(legacyDirectory, 'kapsul.json');
      if (fs.existsSync(legacyFile)) {
        const raw = fs.readFileSync(legacyFile, 'utf8');
        const migrated = Core.hydrate(JSON.parse(raw));
        fs.mkdirSync(directory, { recursive: true });
        fs.writeFileSync(path.join(directory, 'kapsul-migration-backup.json'), raw);
        return { state: write(migrated), migrated: true };
      }
    }
    try { return { state: Core.hydrate(JSON.parse(fs.readFileSync(filename, 'utf8'))), migrated: false }; }
    catch (error) {
      if (error.code !== 'ENOENT') {
        if (!(error instanceof SyntaxError)) throw error;
        fs.copyFileSync(filename, filename + '.recovered-' + Date.now());
      }
      return { state: Core.defaults(), migrated: false };
    }
  }
  return { filename, read, write };
}
module.exports = { createStore };
