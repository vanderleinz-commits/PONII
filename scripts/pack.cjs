const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const output = path.resolve(process.argv[2] || path.join(root, 'dist', 'Ponii-Windows'));
(async () => {
  if (fs.existsSync(output)) throw new Error('Folder output sudah ada. Pilih folder baru agar build lama tetap aman.');
  if (!fs.existsSync(path.join(root, 'native/bin/Vanotch.SpotifyBridge.exe'))) throw new Error('Spotify bridge belum dibangun. Jalankan build:media terlebih dahulu.');
  if (!fs.existsSync(path.join(root, 'native/bin/Vanotch.DeviceBridge.exe'))) throw new Error('Device bridge belum dibangun. Jalankan build:devices terlebih dahulu.');
  if (!fs.existsSync(path.join(root, 'native/bin/YourSpace.NotificationBridge.exe'))) throw new Error('Notification bridge belum dibangun. Jalankan build:notifications terlebih dahulu.');
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.mkdirSync(output,{recursive:true});
  const electron = require('electron');
  // Use Electron itself as the application entry point. Renaming leaves its
  // bytes intact; no generated launcher, resource stamping, or wrapper is used.
  fs.cpSync(path.dirname(electron), output, { recursive: true });
  const executable = path.join(output, 'Ponii.exe');
  fs.renameSync(path.join(output, 'electron.exe'), executable);
  const sha256 = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  if (sha256(electron) !== sha256(executable)) throw new Error('Berkas utama Electron berubah saat pengemasan.');
  // The default Electron demo is not needed; ship only this local application.
  const defaultApp = path.join(output, 'resources', 'default_app.asar');
  if (fs.existsSync(defaultApp)) fs.unlinkSync(defaultApp);
  const appDir = path.join(output, 'resources', 'app');
  fs.mkdirSync(appDir, { recursive: true });
  for (const name of ['extras-ipc.cjs', 'extras.cjs', 'app-catalog.cjs', 'app-icons.cjs', 'icon-cache.cjs', 'media-permissions.cjs', 'camera-photo.cjs', 'file-tray.cjs', 'main.cjs', 'battery.cjs', 'preload.cjs', 'storage.cjs', 'music.cjs', 'lyrics.cjs', 'devices.cjs','notifications.cjs','notification-launcher.cjs', 'startup.cjs', 'window-controls.cjs', 'package.json']) fs.copyFileSync(path.join(root, name), path.join(appDir, name));
  const bridgeDir = path.join(appDir, 'native/bin');
  fs.mkdirSync(bridgeDir, { recursive: true });
  for (const name of ['Vanotch.IconBridge.exe', 'Ponii.BatteryBridge.exe', 'Vanotch.SpotifyBridge.exe', 'Vanotch.DeviceBridge.exe', 'YourSpace.NotificationBridge.exe']) {
    fs.copyFileSync(path.join(root, 'native/bin', name), path.join(bridgeDir, name));
  }
  const retired = new Set(['profile.js']);
  fs.cpSync(path.join(root,'app'),path.join(appDir,'app'),{recursive:true,filter:file=>!retired.has(path.basename(file))});
  fs.copyFileSync(path.join(root, 'README.md'), path.join(output, 'README.md'));
  console.log('Build siap: ' + path.join(output, 'Ponii.exe'));
})().catch(error => { console.error(error); process.exitCode = 1; });
