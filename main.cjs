const { app, BrowserWindow, ipcMain, screen, globalShortcut, Tray, Menu, nativeImage, powerMonitor, shell, dialog } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { createStore } = require('./storage.cjs');
const { MusicService } = require('./music.cjs');
const music = new MusicService();
const { LyricsService } = require('./lyrics.cjs');
const lyrics = new LyricsService();
const { DeviceService } = require('./devices.cjs');
const { NotificationService }=require('./notifications.cjs');
const notifications=new NotificationService();
const devices = new DeviceService();
const Startup=require('./startup.cjs');
const { modules } = require('./app/core.js');
const { installExtras } = require('./extras-ipc.cjs');
const {createWindowControls,registerShortcuts}=require('./window-controls.cjs');
let profileDialogOpen=false,applicationName='Ponii',startupError='',lastCursor='';
let extras, fileTray;
app.setName('Ponii');
app.setAppUserModelId('com.vanotch.desktop');
const testMode = process.argv.includes('--test-mode');
if (testMode) app.__vanotchTestMusic = music;
if (testMode) app.__vanotchTestDevices = devices;
if(testMode)app.__yourSpaceTestNotifications=notifications;
const testData = process.argv.find(v => v.startsWith('--data-dir='));
const testLegacy = process.argv.find(v => v.startsWith('--legacy-data-dir='));
app.setPath('userData', testData ? path.resolve(testData.slice(11)) : path.join(app.getPath('appData'), 'Vanotch'));
const legacyDirectory = testData ? (testLegacy ? path.resolve(testLegacy.slice(18)) : null) : path.join(app.getPath('appData'), 'Kapsul');
const store = createStore(app.getPath('userData'), legacyDirectory);
let uiActivity={open:false,rolled:false,notice:false};
let win, tray, state, migrated = false, poll, quitting = false, ignore = false;
let shortcutStatus={call:false,hide:false,open:false,notes:false};
const windowControls=createWindowControls({getWindow:()=>win,place:()=>place(),prepareCall:()=>{ignore=true;win.setIgnoreMouseEvents(true,{forward:true});},pinEnabled:()=>nativePrefs.alwaysOnTop&&(!testMode||process.argv.includes('--test-topmost')),blocked:()=>profileDialogOpen||extras?.holdingPanel()||fileTray?.holdingPanel()});
if(testMode)app.__yourSpaceTestWindow=windowControls;
const compactModules = Object.keys(modules);
let nativePrefs = { displayId: 'primary', rolled: false, panelLayout: 'full', compactModule: 'calendar', startupConfigured:false, startupPath:'', welcomeCharacter:'random',alwaysOnTop:true,appNotifications:true,notificationPreview:true,notificationsConfigured:true };
let hitAreas = [{ x: 194, y: 0, width: 332, height: 64, topRadius: 0, bottomRadius: 25 }];
const prefsPath = path.join(app.getPath('userData'), 'desktop.json');
function readPrefs() {
  try {
    const raw = JSON.parse(fs.readFileSync(prefsPath, 'utf8'));
    nativePrefs = { displayId: typeof raw.displayId === 'string' ? raw.displayId : 'primary', rolled: !!raw.rolled, panelLayout: raw.panelLayout === 'compact' ? 'compact' : 'full', compactModule: compactModules.includes(raw.compactModule) ? raw.compactModule : 'calendar', startupConfigured:!!raw.startupConfigured, startupPath:typeof raw.startupPath==='string'?raw.startupPath:'', welcomeCharacter:raw.welcomeCharacter==='random'||Object.hasOwn(require('./app/themes.js'),raw.welcomeCharacter)?raw.welcomeCharacter:'random',alwaysOnTop:raw.alwaysOnTop!==false,appNotifications:raw.notificationsConfigured!==true||raw.appNotifications===true,notificationPreview:raw.notificationsConfigured!==true||raw.notificationPreview===true,notificationsConfigured:true };
  } catch {}
}
function startupEntry(){return Startup.options(process.execPath);}
function writePrefs(){fs.mkdirSync(app.getPath('userData'),{recursive:true});fs.writeFileSync(prefsPath+'.tmp',JSON.stringify(nativePrefs,null,2));fs.renameSync(prefsPath+'.tmp',prefsPath);}
function updateTray(){if(!tray)return;tray.setToolTip(applicationName+' · A little company, right here.');tray.setContextMenu(Menu.buildFromTemplate([
 {label:'Show Ponii · Ctrl+Alt+P',click:()=>windowControls.call()},{label:'Open '+applicationName,click:()=>show()},{label:'Quick note',click:()=>show('notes')},{label:'Music · Spotify',click:()=>show('music')},{label:'Settings',click:()=>show('settings')},{type:'separator'},{label:'Hide · Ctrl+Alt+Backspace',click:()=>windowControls.hide()},{label:'Quit Ponii',click:()=>win.webContents.send('request-quit')}
 ]));}
function desktopSettings() {
  const primaryId = screen.getPrimaryDisplay().id;
  const startupSupported = app.isPackaged && !testMode;
  return { ...nativePrefs, startupSupported,shortcuts:{...shortcutStatus,testMode},notificationStatus:notifications.status,
    startup: startupSupported ? Startup.enabled(app,startupEntry()) : false, startupError,
    displays: screen.getAllDisplays().map((d, index) => ({ id: String(d.id), label: d.label || `Display ${index + 1}`, primary: d.id === primaryId, width: d.bounds.width, height: d.bounds.height })) };
}
function place() {
  const display = screen.getAllDisplays().find(d => String(d.id) === nativePrefs.displayId) || screen.getPrimaryDisplay();
  const { bounds, workArea } = display;
  const width = Math.min(720, bounds.width);
  const bottom = Math.min(bounds.y + bounds.height, workArea.y + workArea.height);
  win.setBounds({ x: Math.round(bounds.x + (bounds.width - width) / 2), y: bounds.y, width, height: Math.min(800, bottom - bounds.y) });
}
function show(tab) { windowControls.panel(tab); }
function insideArea(x, y, a) {
  if (x < a.x || x > a.x + a.width || y < a.y || y > a.y + a.height) return false;
  const r = y < a.y + a.height / 2 ? a.topRadius : a.bottomRadius;
  if (!r) return true;
  const cx = Math.max(a.x + r, Math.min(x, a.x + a.width - r));
  const cy = Math.max(a.y + r, Math.min(y, a.y + a.height - r));
  return (x - cx) ** 2 + (y - cy) ** 2 <= r ** 2;
}
function pollPointer() {
  if(!win||win.isDestroyed())return;
  windowControls.maintain();
  if(win.isVisible()) { const p=screen.getCursorScreenPoint(),b=win.getBounds(),inside=hitAreas.some(a=>insideArea(p.x-b.x,p.y-b.y,a));if(ignore===inside){ignore=!inside;win.setIgnoreMouseEvents(ignore,{forward:true});}
    if(!uiActivity.rolled){const cursor=[Math.round(p.x),Math.round(p.y)].join(':');if(cursor!==lastCursor){lastCursor=cursor;win.webContents.send('cursor-position',{x:Math.max(-1,Math.min(1,(p.x-b.x-b.width/2)/220)),y:Math.max(-1,Math.min(1,(p.y-b.y-32)/160))});}} }
  poll=setTimeout(pollPointer,!win.isVisible()?1000:uiActivity.open||uiActivity.notice?60:uiActivity.rolled?240:120);
}
function createWindow() {
  win = new BrowserWindow({ width: 720, height: 800, frame: false, transparent: true, resizable: false,
    maximizable: false, minimizable: false, hasShadow: false, alwaysOnTop: !testMode, skipTaskbar: true,
    show: false, backgroundColor: '#00000000', title: applicationName, icon: path.join(__dirname, 'app/icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), nodeIntegration: false, contextIsolation: true, sandbox: true, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' } });
  place();windowControls.pin(true);win.loadFile(path.join(__dirname, 'app/index.html'));
  win.on('show',()=>{windowControls.pin(true);win.webContents.send('visibility-changed',true);});
  win.on('hide',()=>win.webContents.send('visibility-changed',false));
  win.once('ready-to-show',()=>windowControls.wake());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', event => event.preventDefault());
  // Panels stay open when the user works in another application.
  win.on('close', e => { if (!quitting) { e.preventDefault(); windowControls.hide(); } });
  pollPointer();
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_event, argv) => {
    if (!win) return;
    if (argv.includes('--startup')) windowControls.wake();
    else show();
  });
  app.whenReady().then(() => {
    ({ state, migrated } = store.read()); readPrefs();
    applicationName='Ponii';app.setName(applicationName);
    if(app.isPackaged&&!testMode){try{if(Startup.initialize(app,startupEntry(),nativePrefs))writePrefs();}catch(error){startupError=error.message;}}
    ipcMain.handle('battery-status', () => require('./battery.cjs').batteryStatus());
    ipcMain.handle('device-status', () => devices.status);
    ipcMain.handle('load', () => ({ state, storagePath: store.filename, migrated, launchedAtLogin:process.argv.includes('--startup'), desktop: desktopSettings() }));
    ipcMain.handle('save', (_event, payload) => { state = store.write(payload); return true; });
    ipcMain.handle('ui-activity',(event,value)=>{if(event.sender!==win?.webContents||!value||['open','rolled','notice'].some(k=>typeof value[k]!=='boolean'))throw new Error('Invalid view state.');uiActivity={open:value.open,rolled:value.rolled,notice:value.notice};clearTimeout(poll);pollPointer();return true;});
    ipcMain.handle('desktop-settings', () => desktopSettings());
    ipcMain.handle('music-state', () => music.snapshot());
    ipcMain.handle('music-lyrics', () => lyrics.get(music.snapshot()));
    ipcMain.handle('music-command', (_event, action) => music.command(action));
    let lastMusicRefresh = 0;
    ipcMain.handle('music-refresh', () => { if (Date.now() - lastMusicRefresh > 1000) { lastMusicRefresh = Date.now(); music.refresh(); } return music.snapshot(); });
    ipcMain.handle('music-open', () => shell.openExternal('spotify:').then(() => true).catch(() => false));
    ipcMain.handle('update-desktop', (event, patch) => {
      if(event.sender!==win?.webContents)throw new Error('Access denied.');
      if (!patch || typeof patch !== 'object') throw new Error('Invalid settings.');
      const next = { ...nativePrefs };
      if ('displayId' in patch) {
        if (patch.displayId !== 'primary' && !screen.getAllDisplays().some(d => String(d.id) === patch.displayId)) throw new Error('Display disconnected.');
        next.displayId = patch.displayId;
      }
      if ('rolled' in patch) next.rolled = !!patch.rolled;
      if ('alwaysOnTop' in patch) {if(typeof patch.alwaysOnTop!=='boolean')throw new Error('Invalid window setting.');next.alwaysOnTop=patch.alwaysOnTop;}
      for(const key of ['appNotifications','notificationPreview'])if(key in patch){if(typeof patch[key]!=='boolean')throw new Error('Invalid notification setting.');next[key]=patch[key];}
      if ('panelLayout' in patch) {
        if (!['full', 'compact'].includes(patch.panelLayout)) throw new Error('Invalid panel layout.');
        next.panelLayout = patch.panelLayout;
      }
      if ('compactModule' in patch) {
        if (!compactModules.includes(patch.compactModule)) throw new Error('Invalid tool.');
        next.compactModule = patch.compactModule;
      }
      if ('welcomeCharacter' in patch) {
        if(patch.welcomeCharacter!=='random'&&!Object.hasOwn(require('./app/themes.js'),patch.welcomeCharacter))throw new Error('Invalid welcome character.');
        next.welcomeCharacter=patch.welcomeCharacter;
      }
      if ('startup' in patch) {
        if (!app.isPackaged || testMode) throw new Error('Startup is available in the Windows package.');
        Startup.set(app,startupEntry(),!!patch.startup);next.startupConfigured=true;next.startupPath=startupEntry().path;startupError='';
      }
      fs.mkdirSync(app.getPath('userData'), { recursive: true });
      fs.writeFileSync(prefsPath + '.tmp', JSON.stringify(next, null, 2));
      fs.renameSync(prefsPath + '.tmp', prefsPath);
      const moved = nativePrefs.displayId !== next.displayId;
      const notificationsChanged=nativePrefs.appNotifications!==next.appNotifications;
      nativePrefs = next;if(notificationsChanged){if(next.appNotifications){if(!testMode)notifications.start({requestAccess:true});}else notifications.stop();}
      if(moved)place();windowControls.pin(true);return desktopSettings();
    });
    ipcMain.handle('notification-open',async(event,id)=>{if(event.sender!==win?.webContents||!nativePrefs.appNotifications||typeof id!=='string')return {ok:false};if(testMode&&app.__poniiOpenNotification)return app.__poniiOpenNotification(id);return notifications.open(id);});
    ipcMain.handle('notification-permission',event=>{if(event.sender!==win?.webContents||!nativePrefs.appNotifications)throw new Error('Turn on notifications first.');if(!testMode)notifications.start({requestAccess:true});return desktopSettings();});
    ipcMain.handle('notification-settings',event=>{if(event.sender!==win?.webContents)throw new Error('Access denied.');return shell.openExternal('ms-settings:privacy-notifications').then(()=>true).catch(()=>false);});
    ipcMain.on('hit-areas', (_event, areas) => {
      if (Array.isArray(areas) && areas.length <= 3 && areas.every(a => ['x', 'y', 'width', 'height', 'topRadius', 'bottomRadius'].every(k => Number.isFinite(a[k])))) hitAreas = areas;
    });
    ipcMain.on('wake', event => {if(event.sender===win?.webContents)windowControls.wake();});
    ipcMain.on('hide', event => {if(event.sender===win?.webContents)windowControls.hide();});
    ipcMain.on('notch-ready',(event,id)=>{if(event.sender===win?.webContents&&Number.isSafeInteger(id)&&windowControls.revealReady(id)){clearTimeout(poll);pollPointer();}});
    ipcMain.on('quit', () => app.quit());
    extras = installExtras({app, ipcMain, BrowserWindow, dialog, shell, music, getWindow: () => win, testMode});
    fileTray = require('./file-tray.cjs').installFileTray({app, ipcMain, dialog, shell, getWindow: () => win, nativeImage});
    createWindow();
    extras.installMainPermissions();
    devices.on('device', value => { if (win && !win.isDestroyed()) { windowControls.wake();win.webContents.send('device-connected',value); } });
    devices.on('status', value => { if(win && !win.isDestroyed()) win.webContents.send('device-status',value); });
    notifications.on('status',status=>{if(win&&!win.isDestroyed())win.webContents.send('app-notification-status',status);});
    notifications.on('notification',value=>{if(!nativePrefs.appNotifications||windowControls.isHiddenByUser()||!win||win.isDestroyed())return;windowControls.wake();win.webContents.send('app-notification',{id:value.id,appName:value.appName,canOpen:value.canOpen===true,icon:value.icon||'',title:nativePrefs.notificationPreview?value.title:'New notification',body:nativePrefs.notificationPreview?value.body:'',at:value.at});});
    if(!testMode&&nativePrefs.appNotifications)notifications.start();
    if (!testMode) devices.start();
    music.on('state', value => { if (win && !win.isDestroyed()) win.webContents.send('music-changed', value); });
    music.start();
    tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'app/icon.png')).resize({ width: 20, height: 20 }));
    updateTray();
    
    tray.on('click', () => show());
    if (!testMode) {
      shortcutStatus=registerShortcuts(globalShortcut,{call:()=>windowControls.call(),hide:()=>windowControls.hide(),open:()=>show(),notes:()=>show('notes')});
      win.webContents.once('did-finish-load', () => win.webContents.send('shortcuts',shortcutStatus));
    }
    const displaysChanged = () => { place();windowControls.pin(true);win.webContents.send('desktop-changed', desktopSettings()); };
    screen.on('display-metrics-changed', displaysChanged);
    screen.on('display-added', displaysChanged);
    screen.on('display-added', (_event, display) => devices.publish({type:'device', kind:'display', name:display.label || 'External display'}));
    screen.on('display-removed', displaysChanged);
    screen.on('display-removed', (_event,display)=>devices.publish({type:'device',kind:'display',name:display.label||'External display',connected:false}));
    powerMonitor.on('resume', () => { place();windowControls.wake();music.refresh();if(!testMode&&nativePrefs.appNotifications){notifications.stop();notifications.start();}win.webContents.send('resume'); });
    powerMonitor.on('unlock-screen', () => { place();windowControls.wake(); });
  }).catch(error => {
    require('electron').dialog.showErrorBox('Could not open Ponii', 'Could not read data. The original file has been preserved.\n' + error.message);
    quitting = true; app.quit();
  });
}
let quitApproved=false, quitConfirming=false;
app.on('before-quit', event => {
  if (!quitApproved && extras?.needsQuitConfirmation()) {
    event.preventDefault();
    if (!quitConfirming) { quitConfirming=true; extras.confirmQuit().then(ok=>{quitConfirming=false;if(ok){quitApproved=true;app.quit();}}).catch(()=>{quitConfirming=false;}); }
    return;
  }
  quitting = true; app.__vanotchQuitting = true; clearTimeout(poll);music.stop();lyrics.stop();devices.stop();notifications.stop();extras?.close();
});
app.on('will-quit', () => globalShortcut.unregisterAll());
