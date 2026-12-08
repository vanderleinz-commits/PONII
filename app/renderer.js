/* Ponii UI. Local productivity data; LRCLIB provides optional online lyrics. */
const C = window.VanotchCore;
const THEMES = window.VanotchThemes;
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => crypto.randomUUID();
const paths = {
  tray:'<path d="m3 9 3 12h12l3-12ZM3 9h18M8 9l1 12m7-12-1 12M7 9l5-7 5 7M5 15h14"/>',
  apps:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 10h18M7 14h3M14 14h3M7 18h3"/>',
  camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/>',
  photo:'<path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/>',
  video:'<rect x="3" y="6" width="12" height="13" rx="3"/><path d="m15 10 6-3v11l-6-3Z"/>',
  mirror:'<ellipse cx="12" cy="10" rx="7" ry="8"/><path d="M12 18v4M7 22h10M8 9l5-4"/>',
  usb:'<path d="M12 21V4m-3 3 3-4 3 4M12 15l-6-5V7M12 17l6-5V8"/><circle cx="6" cy="6" r="2"/><path d="M16 4h4v4h-4Z"/>',
  controller:'<path d="M7 7h10c4 0 6 10 3 11-2 1-4-3-5-3H9c-1 0-3 4-5 3-3-1-1-11 3-11Z"/><path d="M7 9v5M4.5 11.5h5M16 10h.1M19 13h.1"/>',
  ethernet:'<path d="M4 5h16v12h-5v4H9v-4H4ZM8 5v5M12 5v5M16 5v5"/>',
  storage:'<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M8 7h8M8 11h8M14 18h2"/>',
  audio:'<path d="M4 15v-3a8 8 0 0 1 16 0v3M4 13H2v7h5v-7ZM20 13h2v7h-5v-7Z"/>',
  display:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4M7 21h10"/>',
  keyboard:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 13h.1M10 13h.1M14 13h.1M18 13h.1M7 16h10"/>',
  mouse:'<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 3v6M6 10h12"/>',
  tasks: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8 12 3 3 5-6"/>',
  water: '<path d="M12 3S5.5 10 5.5 14a6.5 6.5 0 0 0 13 0C18.5 10 12 3 12 3Z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
  notes: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  focus: '<circle cx="12" cy="13" r="8"/><path d="M9 2h6M12 9v4l2 2M18 5l2-2"/>',
  music: '<path d="M9 18V5l12-2v13M9 8l12-2"/><ellipse cx="6" cy="18" rx="3" ry="3"/><ellipse cx="18" cy="16" rx="3" ry="3"/>',
  previous: '<path d="M5 5v14M19 5 8 12l11 7Z"/>', next: '<path d="M19 5v14M5 5l11 7-11 7Z"/>',
  settings: '<path d="M9 4h6l1 3 3 1 1 5-2 2v4l-5 2-3-2-3 1-3-4 1-3-1-3 4-3Z"/><circle cx="12" cy="12" r="3"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>', down: '<path d="m6 9 6 6 6-6"/>',
  chevronLeft: '<path d="m15 5-7 7 7 7"/>', chevronRight: '<path d="m9 5 7 7-7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="m5 12 4 4L19 6"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',
  edit: '<path d="m15 4 5 5M4 20l5-1L21 7l-5-5L4 14Z"/>',
  moon: '<path d="M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z"/>',
  play: '<path d="m8 4 12 8-12 8Z"/>', pause: '<path d="M8 5v14M16 5v14"/>',
  reset: '<path d="M4 11a8 8 0 1 1 2 7M4 4v7h7"/>', arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  pin: '<path d="m15 3 6 6-4 1-3 5-5-5 5-3ZM9 15l-6 6"/>',
  food: '<path d="M4 3v7c0 3 6 3 6 0V3M7 3v18M19 21V3c-5 2-5 10 0 10"/>',
  coffee: '<path d="M4 8h12v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4ZM16 9h2a3 3 0 1 1 0 6h-2M7 2v3M12 2v3"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  hide: '<path d="M3 12h18"/>'
  ,bell:'<path d="M6 9a6 6 0 0 1 12 0v5l2 3H4l2-3ZM9 21h6"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.tasks}</svg>`;
function face(character, extra = '') {
  if (extra === 'notch') return notchFace(character);
  const theme = THEMES[character];
  const prefix = extra === 'hero' ? 'hero-' : 'preview-';
  const drawing = theme.drawing.replace(/id="([^"]+)"/g, 'id="' + prefix + '$1"').replace(/url\(#([^)]*)\)/g, 'url(#' + prefix + '$1)');
  return `<span class="character ${character}" style="background:${theme.color}"><svg viewBox="70 0 192 72" role="img" aria-label="${theme.name}">${drawing}</svg></span>`;
}
function notchFace(character) {
  const name = THEMES[character].name;
  const speakingMouth = character === 'grumpy'
    ? '<path class="speaking-mouth" d="M155 52Q166 38 177 52Q166 63 155 52Z" fill="#201b10"/>'
    : '<path class="speaking-mouth" d="M156 56Q166 51 176 56Q166 72 156 56Z" fill="#a84439" stroke="#f88f74" stroke-width="2"/>';
  const scale = THEMES[character].notchScale || 1;
  return `<svg class="notch-character ${character}" viewBox="0 0 332 84" role="img" aria-label="${name}"><g class="notch-art" transform="translate(166 35) scale(${scale}) translate(-166 -35)"><g class="face-drift">${THEMES[character].drawing + (THEMES[character].speakingMouth || speakingMouth)}</g></g></svg>`;
}
let welcomeTimer;
let welcomeCharacter=null,profileKey='',profileAvatar='';
const visibleCharacter=()=>welcomeCharacter||state.settings.character;
function updateProfile(){document.title='Ponii';$('#island').setAttribute('aria-label','Ponii');$('#panel').setAttribute('aria-label','Panel Ponii');$('.brand-mark').innerHTML='<img src="icon.png" alt="Logo Ponii">';}

function welcome(atLogin = false) {
  clearTimeout(welcomeTimer);
  const keys = Object.keys(THEMES);
  const key = desktopPrefs.welcomeCharacter;
  const character = atLogin
    ? (Object.hasOwn(THEMES, key) ? key : keys[Math.floor(Math.random() * keys.length)])
    : state.settings.character;
  welcomeCharacter = character;
  render();
  window.VanotchLife.react('welcome');
  const stage = $('#notch-stage');
  stage.classList.remove('saying-welcome');
  void stage.offsetWidth;
  stage.classList.add('saying-welcome');
  $('#welcome-caption').textContent = 'Welcome';
  welcomeTimer = setTimeout(() => {
    stage.classList.remove('saying-welcome');
    $('#welcome-caption').textContent = '';
    welcomeCharacter = null;
    render();
  }, 1700);
}
let scheduleTaskId = null, addSchedule = false;
let state, tab = 'calendar', open = false, filter = 'all', selectedNote = null, editingTask = null;
let toastQueue = [], activeToast = null, toastTimeout, saveTimeout, pendingSaves = Promise.resolve(), ready = false;
let storagePath = '', lastSaved = true, celebratedUntil = 0;
let desktopPrefs = { displayId: 'primary', startup: false, startupSupported: false, displays: [] };
let rolled = false, batteryNext=0, batteryPending=false;
function updateRollStatus(){
 if(!rolled||open||document.querySelector('#island').classList.contains('ui-hidden'))return;
 const time=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',hour12:false}).replace('.',':');
 if($('#roll-clock').textContent!==time)$('#roll-clock').textContent=time;
 if(batteryPending||Date.now()<batteryNext)return;batteryPending=true;batteryNext=Date.now()+60000;
 window.desktop.batteryStatus().then(value=>{const el=$('#roll-battery'),known=value&&Number.isFinite(value.percent);el.querySelector('.battery-level').textContent=known?value.percent+'%':value?.present===false?'AC':'—';el.style.setProperty('--battery-level',(known?value.percent:100)+'%');el.classList.toggle('charging',!!value?.charging);el.classList.toggle('low',known&&value.percent<=20&&!value.charging);el.setAttribute('aria-label',known?'Battery '+value.percent+' percent'+(value.charging?', charging':''):value?.present===false?'AC power, no battery':'Battery unavailable');}).catch(()=>{}).finally(()=>{batteryPending=false;});
}
let panelLayout = 'full';
const enabledModules = () => state.settings.enabledModules;
let compactModule = 'calendar';
let moduleSaveRevision = 0;
let deviceTimeout, deviceActive=false,deviceRestore=false,deviceCount=0,currentNotice=null,noticeQueue=[];
const NOTICE_DURATION = 2850;
const TASK_NOTICE_DURATION = 120000;
let noticeStartedAt = 0;
function noticeMouth() {
  const grumpy = visibleCharacter() === 'grumpy';
  const pose = grumpy ? 'M3 9Q9 2 15 9Q9 15 3 9Z' : 'M3 6Q9 4 15 6Q9 16 3 6Z';
  return '<svg class="notice-mouth" viewBox="0 0 18 18" aria-hidden="true"><path class="speaking-mouth" d="' + pose + '" fill="currentColor"/></svg>';
}
function noticeMarkup(value) {
  if (value.type === 'reminder') {
    return icon(value.kind === 'water' ? 'water' : value.kind === 'timer' ? 'focus' : 'coffee') +
      '<span class="notice-text"><b>' + esc(value.title) + '</b></span>' +
      '<button data-notice-action="dismiss" aria-label="Dismiss reminder">' + icon('close') + '</button>';
  }
  if(value.type==='app'){
   const tag=value.canOpen?'button':'div',action=value.canOpen?' data-notice-action="launch" aria-label="Open '+esc(value.appName)+'"':'';
   return '<'+tag+' class="app-notice-open"'+action+'>'+(value.icon?'<img class="app-notice-icon" src="'+esc(value.icon)+'" alt="">':'')+'<span class="notice-text app-notice-text"><small>'+esc(value.appName)+'<time>'+esc(new Date(value.at||Date.now()).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}))+'</time></small><b>'+esc(value.title||'New notification')+'</b>'+(value.body?'<span class="app-notice-body">'+esc(value.body)+'</span>':'')+'</span></'+tag+'><button data-notice-action="dismiss" aria-label="Dismiss notification" title="Dismiss">'+icon('close')+'</button>';
  }
  const task=value.type==='task',title=value.type==='welcome'?value.title:task?(value.ids?.length>1?value.ids.length+' tasks waiting':value.title):value.name+' '+(value.connected===false?'disconnected':'connected');
  return icon(task?'tasks':value.type==='welcome'?'coffee':paths[value.kind]?value.kind:'usb')+'<span class="notice-text" title="'+esc(title)+'"><b>'+esc(title)+'</b></span>'+(task?'<button data-notice-action="open" aria-label="View tasks" title="View tasks">'+icon('arrow')+'</button><button data-notice-action="snooze" aria-label="Snooze 10 minutes" title="Snooze 10 minutes">'+icon('focus')+'</button>':'')+'<button data-notice-action="dismiss" aria-label="Dismiss notification" title="Close">'+icon('close')+'</button>';
}
function startNotice(value) {
  if(value.type==='task'&&value.ids?.length){const active=value.ids.map(id=>state.tasks.find(t=>t.id===id)).filter(t=>t&&!t.done);if(!active.length){finishDevice();return;}value={...value,ids:active.map(t=>t.id),title:active[0].text};}
  if(!deviceActive){deviceRestore=false;holdToast();}
  deviceActive=true;currentNotice=value;deviceCount=1;
  noticeStartedAt=performance.now();
  const task=value.type==='task';
  paintNotice();
  window.VanotchLife.react(value.type==='welcome'?'welcome':task?'task':value.connected===false?'disconnect':'connect');if(task)window.VanotchLife.chime();
  clearTimeout(deviceTimeout);deviceTimeout=setTimeout(finishDevice,task ? TASK_NOTICE_DURATION : NOTICE_DURATION);window.desktop.wake();requestAnimationFrame(updateArea);syncEfficiency();
}
function paintNotice() {
  const root = $('#island');
  const folded = !!currentNotice && rolled && !open;
  const task = currentNotice?.type === 'task';
  root.classList.remove('saying-notice');
  const target = currentNotice && $(folded ? '#fold-notice' : open ? '#panel-device-notice' : '#device-notice');
  root.classList.toggle('device-active', !!currentNotice && !folded);
  root.classList.toggle('app-notice', currentNotice?.type === 'app' && !folded);
  root.classList.toggle('device-disconnected', currentNotice?.connected === false && !folded);
  root.classList.toggle('task-attention', task && !folded);
  root.classList.toggle('task-notice', task && !folded);
  root.classList.toggle('fold-notice-active', folded);
  root.classList.toggle('fold-task-notice', folded && task);
  for (const selector of ['#fold-notice', '#device-notice', '#panel-device-notice']) {
    const element = $(selector);
    element.hidden = element !== target;
    element.innerHTML = element === target ? (folded || open ? noticeMouth() : '') + noticeMarkup(currentNotice) : '';
  }
  if (currentNotice) {
    void root.offsetWidth;
    root.classList.add('saying-notice');
  }
  $('#unroll-button').inert = folded;
  if (folded) root.style.setProperty('--notice-delay', -Math.max(0, performance.now()-noticeStartedAt)+'ms');
}
function queueNotice(value) {
  if(value.type!=='app'&&value.type!=='task'&&value.type!=='reminder'&&(value.type!=='port'||value.connected===false))return;
  if(!deviceActive){startNotice(value);return;}
  const duplicate=noticeQueue.find(n=>value.type==='app'?n.type==='app'&&n.appName===value.appName:value.type==='task'?n.type==='task':n.type==='port'&&n.name===value.name&&n.connected===value.connected);
  if(duplicate){if(value.type==='task')duplicate.ids=[...new Set([...(duplicate.ids||[]),...(value.ids||[])])];if(value.type==='app'){const count=Math.min(99,(duplicate.count||1)+1);Object.assign(duplicate,value,{count});}return;}
  if(noticeQueue.length>=8){if(value.type==='app')return;let index=noticeQueue.findIndex(n=>n.type==='app');if(index<0)index=noticeQueue.findIndex(n=>n.type==='port');if(index>=0)noticeQueue.splice(index,1);else return;}
  if(value.type==='task')noticeQueue.unshift(value);else noticeQueue.push(value);
}
function finishDevice() {
  clearTimeout(deviceTimeout);currentNotice=null;paintNotice();
  if(noticeQueue.length && rolled && !open) void $('#notch-stage').offsetWidth;
  if(noticeQueue.length){startNotice(noticeQueue.shift());return;}
  deviceActive=false;deviceCount=0;
  const restore=deviceRestore;deviceRestore=false;if(restore&&!open)setRolled(true,false);
  if(!rolled&&toastQueue.length&&!activeToast)nextToast();requestAnimationFrame(updateArea);syncEfficiency();
}
function deviceConnected(value) {if(!ready||!value||typeof value.name!=='string')return;queueNotice({type:'port',name:value.name.slice(0,100),kind:value.kind,connected:value.connected});}
function appNotification(value){if(!ready||!desktopPrefs.appNotifications||!value||typeof value.appName!=='string')return;queueNotice({type:'app',id:String(value.id||''),canOpen:value.canOpen===true,appName:value.appName.slice(0,80),title:desktopPrefs.notificationPreview?String(value.title||'New notification').slice(0,200):'New notification',body:desktopPrefs.notificationPreview?String(value.body||'').slice(0,500):'',count:1,icon:typeof value.icon==='string'&&value.icon.length<=44000&&/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value.icon)?value.icon:'',at:Number.isFinite(value.at)?value.at:Date.now()});}
function refreshAppNotices(){if(!desktopPrefs.appNotifications){noticeQueue=noticeQueue.filter(n=>n.type!=='app');if(currentNotice?.type==='app')finishDevice();return;}if(!desktopPrefs.notificationPreview){for(const n of noticeQueue)if(n.type==='app'){n.title='New notification';n.body='';}if(currentNotice?.type==='app'){currentNotice.title='New notification';currentNotice.body='';paintNotice();}}}
function persistCompactModule(next) {
  desktopPrefs.compactModule = next;
  const revision = ++moduleSaveRevision;
  window.desktop.updateDesktop({ compactModule: next }).then(prefs => {
    if (revision === moduleSaveRevision) desktopPrefs = prefs;
  }).catch(() => {
    if (revision === moduleSaveRevision && $('#compact-page-status')) $('#compact-page-status').textContent = 'Not saved yet';
  });
}
function changeCompactModule(next) {
  const keys = enabledModules();
  if (!keys.includes(next) || next === compactModule) return;
  compactModule = next; tab = next;
  persistCompactModule(next);
  render(); requestAnimationFrame(updateArea);
}
function stepCompactModule(step) {
  const keys = enabledModules();
  changeCompactModule(keys[(keys.indexOf(compactModule) + step + keys.length) % keys.length]);
}
function applyPanelLayout() {
  const compact = panelLayout === 'compact';
  $('#island').classList.toggle('compact-layout', compact);
  $('#panel').dataset.layout = panelLayout;
  $('#content').hidden = compact;
  $('#compact-content').hidden = !compact;
  for (const button of document.querySelectorAll('[data-panel-layout]')) button.setAttribute('aria-pressed', String(button.dataset.panelLayout === panelLayout));
}
function choosePanelLayout(layout) {
  window.PoniiMorph.capture();
  if (!['compact', 'full'].includes(layout)) return;
  const previous = desktopPrefs.panelLayout || 'full';
  const previousModule = compactModule;
  const previousTab = tab;
  const patch = { panelLayout: layout };
  if (layout === 'full') tab = compactModule;
  else if (enabledModules().includes(tab)) {
    compactModule = tab;
    patch.compactModule = compactModule;
  }
  panelLayout = layout; desktopPrefs.panelLayout = layout; desktopPrefs.compactModule = compactModule; render(); requestAnimationFrame(updateArea);
  const revision = ++moduleSaveRevision;
  window.desktop.updateDesktop(patch).then(prefs => { if (revision === moduleSaveRevision) desktopPrefs = prefs; }).catch(() => {
    panelLayout = previous; desktopPrefs.panelLayout = previous; compactModule = previousModule; tab = previousTab;
    render();
    $('#save-status').textContent = 'Could not save this layout.';
  });
}
function expandModule(nextTab) {
  if (nextTab !== 'settings' && !enabledModules().includes(nextTab)) return;
  panelLayout = 'full'; tab = nextTab; render(); requestAnimationFrame(updateArea);
  if (tab === 'notes') $('#note-text')?.focus();
}
function syncNotch() {
  $('#island').classList.toggle('rolled', rolled);
  updateRollStatus();
  $('#capsule').inert = rolled;
  $('#mouth-button').hidden = rolled;
  $('#unroll-button').hidden = !rolled;
  $('#island').classList.toggle('has-pending', toastQueue.length > 0);
  window.PoniiMorph.sync(open?(panelLayout==='compact'?'compact':'workspace'):rolled?'rolled':'face');
  $('#unroll-button').setAttribute('aria-label', toastQueue.length ? `Unroll Ponii, ${toastQueue.length} reminders waiting` : 'Unroll '+'Ponii');
}
function holdToast() {
  clearTimeout(toastTimeout);
  if (activeToast) toastQueue.unshift(activeToast);
  activeToast = null;
  $('#reminder').hidden = true;
  $('#island').classList.remove('has-reminder');
  syncNotch();
}
function setRolled(value, save = true) {
  window.PoniiMorph.capture();
  if (save && deviceActive) { deviceRestore = false; noticeQueue.length=0; finishDevice(); }
  rolled = value;
  if (rolled) holdToast();
  syncNotch();
  if (!rolled && !activeToast && toastQueue.length) nextToast();
  requestAnimationFrame(updateArea);
  syncEfficiency();
  if (save) window.desktop.updateDesktop({ rolled: value }).then(prefs => { desktopPrefs = prefs; }).catch(() => {
    $('#save-status').textContent = 'Could not save the fold state.';
  });
}
function persist() {
  $('#save-status').textContent = 'Saving…';
  lastSaved = false;
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(flush, 180);
}
function flush() {
  clearTimeout(saveTimeout);
  const snapshot = structuredClone(state);
  pendingSaves = pendingSaves.catch(() => {}).then(() => window.desktop.save(snapshot)).then(() => {
    lastSaved = true; $('#save-status').textContent = 'Saved on this device';
  }).catch(() => { lastSaved = false; $('#save-status').textContent = 'Could not save · click to retry'; });
  return pendingSaves;
}
let idleReleaseTimer;
function setOpen(value, nextTab) {
  window.PoniiMorph.capture();
  const releaseHeavyPanel=open&&!value&&tab==='settings';
  clearTimeout(idleReleaseTimer);
  if (value && deviceActive) deviceRestore=false;
  open = value;
  if(!value)window.PoniiFind.close();
  if (value) panelLayout = nextTab ? 'full' : desktopPrefs.panelLayout || 'full';
  if (nextTab) tab = nextTab === 'settings' || enabledModules().includes(nextTab) ? nextTab : enabledModules()[0];
  $('#panel').hidden = !open;
  $('#notch-stage').hidden = open;
  $('#capsule').setAttribute('aria-expanded', String(open));
  $('#island').classList.toggle('expanded', open);
  if(currentNotice)paintNotice();
  render();
  if(releaseHeavyPanel)idleReleaseTimer=setTimeout(()=>{if(!open&&!deviceActive)window.desktop.releaseIdleResources();},2000);
  if (rolled && !open) holdToast();
  if (open && !activeToast && toastQueue.length) nextToast();
  requestAnimationFrame(updateArea);
  if (open && tab === 'notes') setTimeout(() => $('#note-text')?.focus(), 80);
}
function updateArea() {
  const areas = ['#notch-stage', '#panel', '#reminder'].map($).filter(el => !el.hidden).map(el => {
    const b = el.getBoundingClientRect();
    return { x: b.x, y: b.y, width: b.width, height: b.height, topRadius: el.id === 'reminder' ? 21 : 0, bottomRadius: Math.min(el.id === 'reminder' ? 21 : 27, b.height / 2) };
  });
  const rootBottom=$('#island').getBoundingClientRect().bottom;
  for(const area of areas)area.height=Math.max(0,Math.min(area.height,rootBottom-area.y));
  window.desktop.area(areas);
}
function renderChrome() {
  document.body.dataset.motion = state.settings.motion;
  window.VanotchMusic.configure(state.settings);
  window.VanotchEffects.configure(state.settings);
  window.VanotchLife.configure(state.settings);
  document.body.dataset.character = visibleCharacter();
  const theme = THEMES[visibleCharacter()];
  document.body.style.setProperty('--notch-color', theme.color);
  document.body.style.setProperty('--notch-ink', theme.ink || '#30251e');
  const mouth = $('#mouth-button');
  mouth.style.left = `calc(50% + ${theme.mouth.x - 166}px)`;
  mouth.style.top = theme.mouth.y + 'px';
  mouth.style.width = theme.mouth.width + 'px';
  mouth.style.height = theme.mouth.height + 'px';
  const today = state.tasks.filter(t => t.day === C.localDay());
  const done = today.filter(t => t.done).length;
  $('#date-label').textContent = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  $('#hero-summary').textContent = today.length ? `${done} of ${today.length} tasks done.` : 'A little space for your day.';
  $('#summary-tasks').innerHTML = icon('tasks') + `${done}/${today.length} task`;
  updateProfile();
  const name = 'Ponii';
  $('#display-name').textContent = name;
  $('#display-name').hidden = name === 'Ponii';
  $('#ponii-wordmark').hidden = name !== 'Ponii';
  $('#capsule').setAttribute('aria-label', 'Open ' + name);
  $('#summary-focus').innerHTML = icon('focus') + `${state.timer.completed} focus sessions`;
  const moduleLabels = {...C.modules, settings:'Settings'};
  $('#workspace-heading').innerHTML=icon(tab)+'<span>'+moduleLabels[tab]+'</span>';
  $('#workspace-date').textContent=new Date().toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
  $('#capsule').classList.toggle('focusing', state.timer.running);
  $('#island').classList.toggle('celebrate', Date.now() < celebratedUntil);
}
function render() {
  const moduleKeys = enabledModules();
  if (!moduleKeys.includes(compactModule)) compactModule = moduleKeys[0];
  if (tab !== 'settings' && !moduleKeys.includes(tab)) tab = compactModule;
  if (panelLayout === 'compact') tab = compactModule;
  else if (moduleKeys.includes(tab) && tab !== compactModule) {
    compactModule = tab;
    persistCompactModule(tab);
  }
  window.VanotchMirror.sync(open && tab === 'camera');
  renderChrome();
  applyPanelLayout();
  if($('#capsule-face').dataset.character!==visibleCharacter()){$('#capsule-face').innerHTML=face(visibleCharacter(),'notch');$('#capsule-face').dataset.character=visibleCharacter();$('#hero-face').innerHTML=face(visibleCharacter(),'hero');$('#panel-companion-face').innerHTML=notchFace(visibleCharacter()).replace(/id="([^"]+)"/g,'id="mini-$1"').replace(/url\(#([^)]*)\)/g,'url(#mini-$1)');}
  for (const t of document.querySelectorAll('[data-tab]')) {
    t.hidden = !moduleKeys.includes(t.dataset.tab);
    t.classList.toggle('active', t.dataset.tab === tab);
    t.setAttribute('aria-current', t.dataset.tab === tab ? 'page' : 'false');
  }
  $('#settings-toggle').classList.toggle('selected', tab === 'settings');
  syncEfficiency();
  if (!open) { $('#content').replaceChildren();$('#compact-content').replaceChildren(); window.VanotchExtras.release();window.VanotchLife.refresh(); window.PoniiMorph.sync(rolled?'rolled':'face'); return; }
  if (panelLayout === 'compact') {
    $('#content').innerHTML = '';
    $('#compact-content').innerHTML = window.VanotchCompact.view({ state, module: compactModule, selectedNote, icon, esc, formatTime, addSchedule, enabled: moduleKeys, wellness: renderWellness });
    window.VanotchMirror.sync(tab === 'camera'); updateClock(); window.VanotchLife.refresh(); window.PoniiMorph.sync('compact',compactModule); return;
  }
  $('#compact-content').innerHTML = '';
  const views = { tasks: renderTasks, notes: renderNotes, music: () => window.VanotchMusic.view(icon, esc), calendar: () => window.VanotchExtras.view('calendar',false,icon), settings: renderSettings, focus: renderFocus, wellness: renderWellness,
    tray: () => window.VanotchFileTray.view(icon, esc),
    apps: () => window.VanotchExtras.view('apps', false, icon),
    camera: () => window.VanotchExtras.view('camera', false, icon)
  };
  $('#content').innerHTML = (views[tab] || renderTasks)();
  window.VanotchMirror.sync(tab === 'camera');
  window.VanotchLife.refresh();
  updateClock();window.PoniiMorph.sync('workspace',tab);
}
function empty(symbol, title, text) { return `<div class="empty"><span>${icon(symbol)}</span><h3>${title}</h3><p>${text}</p></div>`; }
function localDateInput(at) { const d = new Date(at); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')+'T'+[d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':'); }
function reminderLabel(at) { return new Date(at).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}); }
function parseReminder(value) { if(!value)return null; const at = new Date(value).getTime(); if(!Number.isFinite(at)||at<=Date.now())throw new Error('Choose a time in the future.'); return at; }
function renderScheduleEditor() {
  const task=state.tasks.find(t=>t.id===scheduleTaskId);if(!task)return '';
  return `<form id="task-schedule-form" class="task-schedule-editor" data-id="${esc(task.id)}"><label>Remind me: ${esc(task.text)}<input type="datetime-local" name="reminderAt" aria-label="Change reminder" required value="${localDateInput(task.reminderAt||Date.now()+3600000)}"></label><div class="schedule-actions"><button type="submit" class="primary">Save reminder</button><button type="button" class="secondary" data-action="remove-task-schedule" data-id="${esc(task.id)}">Remove reminder</button><button type="button" class="text-button" data-action="close-task-schedule">Cancel</button></div><p id="schedule-feedback" role="status"></p></form>`;
}
function renderTasks() {
  const today = C.localDay(), tasks = state.tasks.filter(t => t.day === today);
  const done = tasks.filter(t => t.done).length;
  const visible = tasks.filter(t => filter === 'all' || (filter === 'done' ? t.done : !t.done));
  const previous = state.tasks.filter(t => t.day < today && !t.done);
  return `<div class="section-title"><h2>One thing at a time.</h2><span class="count">${done}/${tasks.length}</span></div>
    <div class="progress-track"><span style="width:${tasks.length ? done / tasks.length * 100 : 0}%"></span></div>
    <form id="task-form" class="add-task"><input name="task" id="task-input" placeholder="What’s next?" maxlength="500" required aria-label="New task" autocomplete="off"><button class="square" aria-label="Add task">${icon('plus')}</button></form><label class="task-schedule">${icon('focus')} Remind me <input type="datetime-local" name="reminderAt" form="task-form" aria-label="Task reminder time"></label>${renderScheduleEditor()}
    <div class="filters">${[['all', 'All'], ['pending', 'To do'], ['done', 'Done']].map(([k, v]) => `<button data-action="filter" data-value="${k}" class="${filter === k ? 'active' : ''}">${v}</button>`).join('')}</div>
    <div class="task-list">${visible.length ? visible.map(t => `<div class="task-row ${t.done ? 'done' : ''}"><button class="task-check" data-action="check-task" data-id="${esc(t.id)}" aria-label="${t.done ? 'Mark incomplete' : 'Complete'}: ${esc(t.text)}" aria-pressed="${t.done}">${t.done ? icon('check') : ''}</button>${editingTask === t.id ? `<form class="edit-task" data-id="${esc(t.id)}"><input name="text" value="${esc(t.text)}" maxlength="500" aria-label="Edit task" required><button class="icon-button" aria-label="Save task">${icon('check')}</button></form>` : `<div class="task-body"><span class="task-text">${esc(t.text)}</span><span class="task-clock ${t.remindedAt===t.reminderAt&&t.reminderAt?'reminded':''}"><button class="text-button" data-action="schedule-task" data-id="${esc(t.id)}">${icon('focus')} ${t.reminderAt?esc(reminderLabel(t.reminderAt)):'Add reminder'}</button>${t.reminderAt&&t.remindedAt===t.reminderAt?'<small>Reminder sent</small>':''}</span></div><button class="row-action" data-action="edit-task" data-id="${esc(t.id)}" aria-label="Edit ${esc(t.text)}">${icon('edit')}</button>`}<button class="row-action delete" data-action="delete-task" data-id="${esc(t.id)}" aria-label="Delete ${esc(t.text)}">${icon('trash')}</button></div>`).join('') : empty('tasks', tasks.length ? 'All clear.' : 'Start small.', tasks.length ? 'Nothing here yet.' : 'Add your first task.')}</div>
    ${previous.length ? `<div class="carryover"><span>${previous.length} tasks from earlier</span><button data-action="carry-tasks">Move to today ${icon('arrow')}</button></div>` : ''}`;
}
function renderNotes() {
  const notes = [...state.notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
  let note = state.notes.find(n => n.id === selectedNote);
  return `<div class="section-title"><h2>Notes</h2><span class="muted">${state.notes.length} notes</span></div>
    <div class="note-editor"><div class="note-editor-heading"><span>${note ? 'EDITING' : 'NEW NOTE'}</span><span>Autosaved</span></div><textarea id="note-text" aria-label="Note text" maxlength="20000" placeholder="">${esc(note?.text || '')}</textarea><div class="note-editor-footer"><span id="note-count">${note?.text.length || 0} characters</span><button class="text-button" data-action="new-note">${icon('plus')} New note</button></div></div>
    <div class="note-list">${notes.length ? notes.map(n => `<article class="note-card ${n.id === selectedNote ? 'selected-note' : ''}"><button class="note-preview" data-action="open-note" data-id="${esc(n.id)}"><strong>${esc(n.text.split('\n')[0] || 'Untitled note')}</strong><span>${esc(n.text.split('\n').slice(1).join(' '))}</span><small>${n.pinned ? 'Pinned · ' : ''}${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(n.updatedAt))}</small></button><div class="note-actions"><button class="row-action ${n.pinned ? 'accent' : ''}" data-action="pin-note" data-id="${esc(n.id)}" aria-label="${n.pinned ? 'Unpin' : 'Pin note'}">${icon('pin')}</button><button class="row-action" data-action="note-task" data-id="${esc(n.id)}" aria-label="Make a task">${icon('tasks')}</button><button class="row-action delete" data-action="delete-note" data-id="${esc(n.id)}" aria-label="Delete note">${icon('trash')}</button></div></article>`).join('') : ''}</div>`;
}
function durationForm() { return window.VanotchCompact.durationForm(state); }
function renderWellness() {
  const settings = state.settings;
  const total = C.totalWater(state);
  return `<section class="settings-card"><h3>Water & Meals</h3>
    <div class="setting-row"><span>${total} / ${settings.waterTarget} ml today</span><button class="secondary" data-action="log-water">Log 250 ml</button></div>
    <form id="wellness-form">
      <label class="setting-row">Water reminders <input type="checkbox" name="waterEnabled" ${settings.waterEnabled?'checked':''}></label>
      <label class="setting-row">Daily goal (ml) <input name="waterTarget" type="number" min="250" max="6000" required value="${settings.waterTarget}"></label>
      <label class="setting-row">Reminder interval (min) <input name="waterInterval" type="number" min="1" max="360" required value="${settings.waterInterval}"></label>
      <label class="setting-row">Meal reminders <input type="checkbox" name="mealsEnabled" ${settings.mealsEnabled?'checked':''}></label>
      ${Array.from({length:4},(_,index)=>`<label class="setting-row">Meal ${index+1}<input name="meal" type="time" value="${esc(settings.meals[index]||'')}"></label>`).join('')}
      <button class="primary">Save reminders</button><p id="wellness-feedback" role="status"></p>
    </form></section>`;
}
function renderFocus() {
  const t = state.timer;
  return `<div class="focus-modes"><button data-action="timer-mode" data-value="focus" class="${t.mode === 'focus' ? 'active' : ''}" ${t.running ? 'disabled' : ''}>Focus</button><button data-action="timer-mode" data-value="break" class="${t.mode === 'break' ? 'active' : ''}" ${t.running ? 'disabled' : ''}>Break</button></div>
    ${durationForm()}<div class="timer-dial"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="dial-track" cx="100" cy="100" r="89"/><circle id="dial-progress" cx="100" cy="100" r="89"/></svg><div><span id="timer-time" class="timer-time">${formatTime(C.secondsLeft(t))}</span><span id="timer-caption">${t.running ? 'You’ve got this.' : 'Make a little space.'}</span></div></div>
    <label class="focus-task-label" for="focus-task">Focus on</label><select id="focus-task"><option value="">Anything that needs your attention</option>${state.tasks.filter(x => !x.done).map(x => `<option value="${esc(x.id)}" ${t.taskId === x.id ? 'selected' : ''}>${esc(x.text)}</option>`).join('')}</select>
    <div class="timer-controls"><button class="secondary reset-button" data-action="reset-timer" aria-label="Reset timer">${icon('reset')}</button><button class="primary start-button" data-action="toggle-timer">${icon(t.running ? 'pause' : 'play')} ${t.running ? 'Pause' : C.secondsLeft(t) < duration() ? 'Resume' : t.mode === 'break' ? 'Start break' : 'Start focus'}</button></div>
    <p class="focus-summary"><span class="tiny-spark">✦</span> ${t.completed} sessions today</p>`;
}
function shortcutFeedback(){const keys=desktopPrefs.shortcuts||{};return keys.testMode?'Shortcuts are disabled in test mode.':keys.call&&keys.hide?'Your shortcuts are ready.':`Shortcut ${[!keys.call?'Easy Call':'',!keys.hide?'Easy Exit':''].filter(Boolean).join(' and ')} is in use. Use the tray menu.`;}
function notificationFeedback(){return ({off:'Notifications are off.',connecting:'Connecting to Windows…',ready:'Connected. Tap a notification to open its app.','permission-required':'Connect to allow Windows notifications.',denied:'Allow access in Windows permissions, then reconnect.',unavailable:'Notifications are unavailable on this PC.',error:'Disconnected. Try reconnecting.'})[desktopPrefs.notificationStatus]||'Windows notifications are not connected.';}
function syncNotificationSettings(){if($('#notification-feedback'))$('#notification-feedback').textContent=notificationFeedback();if($('#notification-preview-choice'))$('#notification-preview-choice').disabled=!desktopPrefs.appNotifications;if($('#notification-permission'))$('#notification-permission').disabled=!desktopPrefs.appNotifications||desktopPrefs.notificationStatus==='connecting'||desktopPrefs.notificationStatus==='ready';}
function renderSettings() {
 const s=state.settings;
 return `<div class="settings-stack">
  <details id="character-picker" class="settings-card settings-disclosure"><summary>Your companion <span>${esc(THEMES[s.character].name)}</span></summary><div class="character-grid">${Object.entries(THEMES).map(([key,theme])=>`<button class="character-option ${s.character===key?'chosen':''}" data-action="character" data-value="${key}" aria-pressed="${s.character===key}">${face(key)}<strong>${theme.name}</strong><small>${theme.subtitle}</small><span class="character-check">${icon('check')}</span></button>`).join('')}</div></details>
  <section class="settings-card"><h3>Modules</h3><div class="module-options">${Object.entries(C.modules).map(([key,label]) => `<label class="setting-row">${label}<input type="checkbox" data-module-choice="${key}" ${s.enabledModules.includes(key)?'checked':''}></label>`).join('')}</div><p id="module-feedback" class="muted" role="status"></p></section>
  <section class="settings-card"><h3>Everyday</h3><label class="setting-row">Start with Windows<input id="startup-choice" type="checkbox" ${desktopPrefs.startup?'checked':''} ${desktopPrefs.startupSupported?'':'disabled'}></label><label class="setting-row">Stay on top<input id="always-on-top-choice" type="checkbox" ${desktopPrefs.alwaysOnTop!==false?'checked':''}></label><label class="setting-row">Motion<select data-preference="motion"><option value="minimal" ${s.motion==='minimal'?'selected':''}>Minimal</option><option value="normal" ${s.motion==='normal'?'selected':''}>Playful</option><option value="active" ${s.motion==='active'?'selected':''}>Extra playful</option></select></label><label class="setting-row">Music animation<input type="checkbox" data-preference="musicEffects" ${s.musicEffects?'checked':''}></label></section>
  <details class="settings-card settings-disclosure"><summary>More options</summary><label class="setting-row">Display<select id="display-choice"><option value="primary" ${desktopPrefs.displayId==='primary'?'selected':''}>Main display</option>${desktopPrefs.displays.map(d=>`<option value="${esc(d.id)}" ${desktopPrefs.displayId===d.id?'selected':''}>${esc(d.label)}${d.primary?' · main':''}</option>`).join('')}</select></label><div class="settings-shortcuts"><span>Show Ponii</span><kbd>Ctrl + Alt + P</kbd><span>Hide Ponii</span><kbd>Ctrl + Alt + Backspace</kbd><span>Quick note</span><kbd>Ctrl + Alt + N</kbd></div><p id="shortcut-feedback" class="muted">${esc(shortcutFeedback())}</p><p id="device-monitor-status" class="muted">${window.VanotchExtras.statusLabel()}</p>${desktopPrefs.startupError?'<p class="muted">'+esc(desktopPrefs.startupError)+'</p>':''}</details>
  <section class="settings-card app-notification-settings"><h3>Windows notifications</h3><label>Show notifications<input id="app-notifications-choice" type="checkbox" ${desktopPrefs.appNotifications?'checked':''}></label><label>Show message previews<input id="notification-preview-choice" type="checkbox" ${desktopPrefs.notificationPreview?'checked':''} ${desktopPrefs.appNotifications?'':'disabled'}></label><p id="notification-feedback" role="status">${esc(notificationFeedback())}</p><div class="notification-actions"><button class="text-button" id="notification-permission" data-action="notification-permission" ${!desktopPrefs.appNotifications||['connecting','ready'].includes(desktopPrefs.notificationStatus)?'disabled':''}>Connect</button><button class="text-button" data-action="notification-settings">Windows permissions</button></div></section>
  <div class="settings-footer"><span id="desktop-feedback" role="status">Changes save automatically.</span><div><button class="text-button" data-action="hide-app">Hide Ponii</button><button class="text-button danger" data-action="quit">Quit</button></div></div></div>`;
}

const duration = () => (state.timer.mode === 'break' ? state.settings.breakMinutes : state.settings.focusMinutes) * 60;
function formatTime(seconds) { return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`; }
function updateClock() {
  const left = C.secondsLeft(state.timer);
  const active = state.timer.running;
  $('#island').classList.toggle('timer-active', active);
  $('#notch-timer').hidden = true;
  $('#notch-timer-time').textContent = formatTime(left);
  $('#panel-focus-chip').hidden=true;
  if(active)$('#panel-focus-chip').innerHTML=icon('focus')+formatTime(left);
  $('#notch-timer').setAttribute('aria-label', `${state.timer.mode === 'break' ? 'Break' : 'Focus'} ${formatTime(left)}`);
  $('#island').style.setProperty('--timer-progress', Math.min(1,left/duration()));
  if(open&&(panelLayout==='compact'?compactModule==='calendar':tab==='calendar'))window.VanotchExtras.clock();
  if ($('#timer-time')) $('#timer-time').textContent = formatTime(left);
  if ($('#compact-timer-time')) $('#compact-timer-time').textContent = formatTime(left);
  if ($('#dial-progress')) {
    const fraction = Math.min(1, left / duration());
    $('#dial-progress').style.strokeDashoffset = String(559.2 * (1 - fraction));
  }
}
let celebrateTimer;
function celebrate(){clearTimeout(celebrateTimer);celebratedUntil=Date.now()+1200;$('#island').classList.add('celebrate');celebrateTimer=setTimeout(()=>$('#island').classList.remove('celebrate'),1200);}
function taskSignal(events){if(!events.length)return;queueNotice({type:'task',ids:events.map(e=>e.taskId).filter(Boolean),title:events[0].detail||events[0].title});}
let efficiencyKey='';
function syncEfficiency(){window.PoniiMorph.sync(open?(panelLayout==='compact'?'compact':'workspace'):rolled?'rolled':'face');const key=[open,rolled,deviceActive].join(':');if(key!==efficiencyKey){efficiencyKey=key;window.desktop.uiActivity({open,rolled,notice:deviceActive}).catch(()=>{});}}
window.desktop.on('visibility-changed',value=>{$('#island').classList.toggle('ui-hidden',!value);if(!value){if(ready)setOpen(false);}});
function enqueue(message) {
  return;
  if ((rolled && !open) || deviceActive) {
    // Keep one pending reminder per kind/schedule while the user is working.
    const index = toastQueue.findIndex(t => t.kind === message.kind && t.key === message.key && t.action !== 'undo');
    if (index >= 0 && message.action !== 'undo') toastQueue[index] = message;
    else toastQueue.push(message);
    syncNotch();
    return;
  }
  toastQueue.push(message); if (!activeToast) nextToast();
}
function nextToast() {
  if ((rolled && !open) || deviceActive) { holdToast(); return; }
  clearTimeout(toastTimeout);
  activeToast = toastQueue.shift() || null;
  const box = $('#reminder');
  box.hidden = !activeToast;
  $('#island').classList.toggle('has-reminder', !!activeToast);
  syncNotch();
  if (!activeToast) { box.innerHTML = ''; updateArea(); return; }
  const t = activeToast;
  box.innerHTML = `<span class="reminder-icon ${t.kind}">${icon(t.kind === 'timer' ? 'focus' : t.kind==='task'?'tasks':'check')}</span><div class="reminder-body"><strong>${esc(t.title)}</strong><p>${esc(t.detail || '')}</p>${t.action ? `<div class="reminder-buttons"><button data-action="toast-primary">${{ task: 'View tasks', timer: 'Open timer', undo: 'Undo' }[t.action]}</button>${t.action==='task'?'<button data-action="snooze-task">Snooze 10 minutes</button>':''}</div>` : ''}</div><button class="icon-button" data-action="dismiss-toast" aria-label="Dismiss reminder">${icon('close')}</button>`;
  window.desktop.wake();
  toastTimeout = setTimeout(nextToast, t.action === 'undo' ? 8000 : 3000);
  updateArea();
}
$('#fold-notice').addEventListener('pointermove', event => {
  if (currentNotice?.type === 'task' && (event.movementX || event.movementY)) finishDevice();
});
$('#fold-notice').addEventListener('click', event => {
  if (currentNotice?.type === 'task' && !event.target.closest('[data-notice-action]')) finishDevice();
});
let snoozed = [];
function tick() {
  updateRollStatus();
  const result = C.tick(state);
  const tasks=result.events.filter(e=>e.kind==='task');
  if(tasks.length) taskSignal(tasks);
  for (const event of result.events) {
    if (['water', 'meal', 'timer'].includes(event.kind)) queueNotice({ ...event, type: 'reminder' });
  }
  
  const due = snoozed.filter(e => e.due <= Date.now());
  snoozed = snoozed.filter(e => e.due > Date.now());
  for (const e of due) enqueue(e.message);
  if (result.changed) { persist(); render(); }
  else if(state.timer.running||(open&&(panelLayout==='compact'?['focus','calendar'].includes(compactModule):['focus','calendar'].includes(tab))))updateClock();
}
document.addEventListener('click', event => {
  const noticeButton=event.target.closest('[data-notice-action]');
  if(noticeButton&&currentNotice){const value=currentNotice,action=noticeButton.dataset.noticeAction;
    if(action==='launch'&&value.type==='app'){
      clearTimeout(deviceTimeout);noticeButton.disabled=true;
      window.desktop.openNotification(value.id).then(result=>{
        if(currentNotice!==value)return;if(result?.ok){finishDevice();return;}
        value.canOpen=false;value.title='Could not open '+value.appName;value.body='Open it from Windows notifications.';
        noticeStartedAt=performance.now();
        paintNotice();deviceTimeout=setTimeout(finishDevice,NOTICE_DURATION);
      }).catch(()=>{if(currentNotice===value)finishDevice();});return;
    }
    if(action==='snooze'&&value.type==='task'){for(const id of value.ids||[]){const task=state.tasks.find(t=>t.id===id);if(task&&!task.done)C.scheduleTask(task,Date.now()+600000);}persist();}
    if(action==='open'&&value.type==='task'){deviceRestore=false;setOpen(true,'tasks');}
    finishDevice();if(open)render();return;
  }
  const page = event.target.closest('[data-compact-module]');
  if (page && ready) {
    const key = page.dataset.compactModule; changeCompactModule(key);
    $(`[data-compact-module="${key}"]`)?.focus({ preventScroll: true }); return;
  }
  const layout = event.target.closest('[data-panel-layout]');
  if (layout && ready) { choosePanelLayout(layout.dataset.panelLayout); return; }
  const module = event.target.closest('[data-expand-tab]');
  if (module && ready) { expandModule(module.dataset.expandTab); return; }
  const b = event.target.closest('[data-action]');
  if (!b || !ready) return;
  const { action, id, value } = b.dataset;
  const task = state.tasks.find(t => t.id === id), note = state.notes.find(n => n.id === id);
  switch (action) {
    case 'test-app-notification':noticeQueue.length=0;deviceRestore=false;if(deviceActive)finishDevice();queueNotice({type:'app',appName:'Ponii · Preview',title:'A little heads-up.',body:desktopPrefs.notificationPreview?'Your notifications, a little closer.':'',id:'preview',count:1});break;
    case 'notification-permission':window.desktop.notificationPermission().then(prefs=>{desktopPrefs=prefs;syncNotificationSettings();}).catch(()=>{if($('#notification-feedback'))$('#notification-feedback').textContent='Could not request access. Try again.';});break;
    case 'notification-settings':window.desktop.notificationSettings();break;
    case 'preview-welcome': welcome();break;
    case 'test-task-sound': window.VanotchLife.chime(); break;
    case 'toggle-add-schedule': {const draft=$('#task-input')?.value||'';addSchedule=!addSchedule;render();if($('#task-input'))$('#task-input').value=draft;break;}
    case 'schedule-task': scheduleTaskId=id; panelLayout='full';tab='tasks';render(); $('#task-schedule-form input')?.focus();break;
    case 'close-task-schedule': scheduleTaskId=null;render();break;
    case 'remove-task-schedule': if(task){C.scheduleTask(task,null);scheduleTaskId=null;persist();render();}break;
    case 'snooze-task': {const t=state.tasks.find(t=>t.id===activeToast?.taskId);if(t&&!t.done){C.scheduleTask(t,Date.now()+600000);persist();}nextToast();render();break;}
    case 'filter': filter = value; render(); break;
    case 'check-task': if (task) { task.done = !task.done; if (task.done) celebrate(); persist(); render(); } break;
    case 'edit-task': editingTask = id; render(); $('.edit-task input')?.focus(); break;
    case 'delete-task': if (task) { state.tasks = state.tasks.filter(t => t.id !== id); persist(); render(); enqueue({ kind: 'saved', title: 'Task deleted.', action: 'undo', undo: () => { state.tasks.push(task); } }); } break;
    case 'carry-tasks': state.tasks.forEach(t => { if (!t.done && t.day < C.localDay()) t.day = C.localDay(); }); persist(); render(); break;
    case 'settings': tab = 'settings'; render(); break;
    case 'character': state.settings.character = value; persist(); render(); celebrate(); break;
    case 'new-note': selectedNote = null; render(); $('#note-text').focus(); break;
    case 'open-note': selectedNote = id; render(); $('#note-text').focus(); break;
    case 'pin-note': if (note) { note.pinned = !note.pinned; persist(); render(); } break;
    case 'delete-note': if (note) { state.notes = state.notes.filter(n => n.id !== id); if (selectedNote === id) selectedNote = null; persist(); render(); enqueue({ kind: 'saved', title: 'Note deleted.', action: 'undo', undo: () => { state.notes.push(note); } }); } break;
    case 'note-task': if (note) { state.tasks.push({ id: uid(), text: note.text.slice(0, 500), done: false, day: C.localDay() }); persist(); tab = 'tasks'; render(); celebrate(); } break;
    case 'log-water':
      state.water.entries.push({ ml: 250 });
      state.water.entries = state.water.entries.slice(-200);
      state.reminders.waterNext = Date.now() + state.settings.waterInterval * 60000;
      persist(); render(); break;
    case 'timer-mode': if (!state.timer.running) { state.timer.mode = value; state.timer.remaining = duration(); state.timer.endAt = null; persist(); render(); } break;
    case 'toggle-timer': { const t = state.timer; if (t.running) { t.remaining = C.secondsLeft(t); t.running = false; t.endAt = null; } else { t.endAt = Date.now() + t.remaining * 1000; t.running = true; } persist(); render(); break; }
    case 'reset-timer': state.timer.running = false; state.timer.endAt = null; state.timer.remaining = duration(); persist(); render(); break;
    case 'dismiss-toast': nextToast(); break;
    case 'snooze': if (activeToast) snoozed.push({ due: Date.now() + 10 * 60000, message: { ...activeToast } }); nextToast(); break;
    case 'toast-primary': {
      const t = activeToast; if (!t) break;
      if (t.action === 'timer') setOpen(true, 'focus');
      if (t.action === 'task') { setOpen(true,'tasks'); scheduleTaskId=t.taskId;render(); }
      if (t.action === 'undo') { t.undo(); persist(); render(); }
      nextToast(); break;
    }
    case 'hide-app': flush().then(() => window.desktop.hide()); break;
    case 'quit': flush().then(() => { if (lastSaved) window.desktop.quit(); }); break;
  }
});
document.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target, data = new FormData(form);
  if (form.id === 'task-form') {
    const text = String(data.get('task')).trim(); if (!text) return;
    let reminderAt;try{reminderAt=parseReminder(data.get('reminderAt'));}catch(error){enqueue({kind:'saved',title:error.message});return;}
    state.tasks.push({ id: uid(), text, done: false, day: C.localDay(), reminderAt, remindedAt:null }); addSchedule=false; filter = 'all'; persist(); render(); $('#task-input').focus();
  } else if (form.id === 'task-schedule-form') {
    const task=state.tasks.find(t=>t.id===form.dataset.id);if(!task)return;
    try{C.scheduleTask(task,parseReminder(data.get('reminderAt')));scheduleTaskId=null;persist();render();}catch(error){$('#schedule-feedback').textContent=error.message;}
  } else if (form.classList.contains('edit-task')) {
    const text = String(data.get('text')).trim(); if (!text) return;
    const t = state.tasks.find(t => t.id === form.dataset.id); if (t) t.text = text;
    editingTask = null; persist(); render();
  } else if (form.id === 'wellness-form') {
    const settings = state.settings;
    settings.waterEnabled = data.has('waterEnabled');
    settings.waterInterval = Number(data.get('waterInterval'));
    settings.waterTarget = Number(data.get('waterTarget'));
    settings.mealsEnabled = data.has('mealsEnabled');
    settings.meals = [...new Set(data.getAll('meal').filter(Boolean))];
    state.reminders.waterNext = Date.now() + settings.waterInterval * 60000;
    persist();
    render();
    $('#wellness-feedback').textContent = 'Reminders saved.';
  } else if (form.id === 'duration-form') {
    try { C.updateDurations(state, Number(data.get('focusMinutes')), Number(data.get('breakMinutes'))); persist(); render(); $('#duration-feedback').textContent = state.timer.running ? 'Saved for the next session.' : 'Durations saved.'; } catch(error) { $('#duration-feedback').textContent = error.message; }
  } else if (form.id === 'settings-form') {
    try { C.updateDurations(state, Number(data.get('focusMinutes')), Number(data.get('breakMinutes'))); } catch(error) { $('#settings-feedback').textContent = error.message; return; }
    state.settings.displayName = ''; state.settings.profilePhoto = '';
    state.settings.taskSound = data.has('taskSound');
    state.settings.musicEffects = data.has('musicEffects'); state.settings.motion = data.get('motion');
    persist(); render(); $('#settings-feedback').textContent = 'You’re all set.';
  }
});
document.addEventListener('input', event => {
  if (event.target.id !== 'note-text') return;
  let note = state.notes.find(n => n.id === selectedNote);
  if (!note && event.target.value.trim()) { note = { id: uid(), text: '', updatedAt: Date.now(), pinned: false }; state.notes.unshift(note); selectedNote = note.id; }
  if (note) {
    note.text = event.target.value; note.updatedAt = Date.now(); persist();
    const choice = $('#compact-note-choice');
    if (choice) {
      let option = [...choice.options].find(option => option.value === note.id);
      if (!option) { option = document.createElement('option'); option.value = note.id; choice.append(option); }
      option.textContent = (note.pinned ? '★ ' : '') + (note.text.split('\n')[0] || 'Untitled note').slice(0, 60);
      choice.value = note.id;
    }
  }
  $('#note-count').textContent = `${event.target.value.length} characters`;
});
document.addEventListener('change', event => {
  const moduleChoice = event.target.dataset.moduleChoice;
  if (ready && Object.hasOwn(C.modules, moduleChoice)) {
    const selected = [...document.querySelectorAll('[data-module-choice]:checked')].map(input => input.dataset.moduleChoice);
    if (!selected.length) {
      event.target.checked = true;
      $('#module-feedback').textContent = 'Keep at least one module enabled.';
      return;
    }
    state.settings.enabledModules = selected;
    if (!selected.includes('focus') && state.timer.running) {
      state.timer.remaining = C.secondsLeft(state.timer);
      state.timer.running = false;
      state.timer.endAt = null;
    }
    persist();
    render();
    document.querySelector(`[data-module-choice="${moduleChoice}"]`)?.focus({ preventScroll: true });
    return;
  }
  const preference=event.target.dataset.preference;
  if(ready&&['motion','musicEffects','taskSound'].includes(preference)){state.settings[preference]=preference==='motion'?event.target.value:event.target.checked;persist();renderChrome();window.PoniiMorph.sync('workspace');return;}

  if (event.target.id === 'compact-note-choice') { selectedNote = event.target.value || null; render(); $('#note-text')?.focus(); }
  if (event.target.id === 'focus-task') { state.timer.taskId = event.target.value; persist(); }
  const key = { 'display-choice': 'displayId', 'startup-choice': 'startup', 'welcome-character-choice':'welcomeCharacter','always-on-top-choice':'alwaysOnTop','app-notifications-choice':'appNotifications','notification-preview-choice':'notificationPreview' }[event.target.id];
  if (key) {
    const target = event.target, value = target.type === 'checkbox' ? target.checked : target.value;
    target.disabled = true;
    window.desktop.updateDesktop({ [key]: value }).then(result => {
      desktopPrefs = result;
      syncNotificationSettings();
      if(key==='appNotifications'||key==='notificationPreview')refreshAppNotices();
      if ($('#desktop-feedback')) $('#desktop-feedback').textContent = key === 'displayId' ? 'Moved to your chosen display.' : 'Settings saved.';
    }).catch(() => {
      if (target.type === 'checkbox') target.checked = desktopPrefs[key]; else target.value = desktopPrefs[key];
      if ($('#desktop-feedback')) $('#desktop-feedback').textContent = 'Could not update. Try again.';
    }).finally(() => { target.disabled = false; });
  }
});
document.addEventListener('keydown', event => {
  if (open && panelLayout === 'compact' && !event.altKey && !event.ctrlKey && !event.metaKey && ['ArrowLeft', 'ArrowRight'].includes(event.key) && !event.target.closest('input, textarea, select, [contenteditable]')) {
    event.preventDefault(); stepCompactModule(event.key === 'ArrowRight' ? 1 : -1);
    document.querySelector('[data-compact-module][aria-current="page"]')?.focus({ preventScroll: true });
  }
  if(open&&event.ctrlKey&&!event.altKey&&!event.shiftKey&&event.key.toLowerCase()==='k'){event.preventDefault();window.PoniiFind.toggle();return;}
  if(event.key==='Escape'&&!$('#quick-find').hidden){window.PoniiFind.close();event.preventDefault();return;}
  if (event.key === 'Escape') {
    if (editingTask) { editingTask = null; render(); } else setOpen(false);
  }
});
$('#capsule').onclick = () => setOpen(true);
$('#mouth-button').onclick = event => { event.stopPropagation(); setRolled(true); $('#unroll-button').focus({ preventScroll: true }); };
$('#unroll-button').onclick = event => { event.stopPropagation(); setRolled(false); welcome(); $('#capsule').focus({ preventScroll: true }); };
for (const button of document.querySelectorAll('[data-quick-tab]')) button.onclick = () => { tab = button.dataset.quickTab; render(); };
$('#search-toggle').innerHTML=icon('search');
$('#search-toggle').onclick=()=>window.PoniiFind.toggle();
window.PoniiFind.configure({items:()=>[...enabledModules().map(key=>({kind:'tool',id:key,label:C.modules[key]})),...state.notes.filter(()=>enabledModules().includes('notes')).map(n=>({kind:'note',id:n.id,label:(n.text.split('\n')[0]||'Untitled note').slice(0,160)})),...state.tasks.filter(t=>enabledModules().includes('tasks')&&!t.done&&t.day===C.localDay()).map(t=>({kind:'task',id:t.id,label:t.text.slice(0,160)}))],select:item=>{if(item.kind==='note'){selectedNote=item.id;setOpen(true,'notes');}else if(item.kind==='task'){filter='all';setOpen(true,'tasks');}else setOpen(true,item.id);}});
$('#settings-toggle').innerHTML = icon('settings');
$('#collapse-button').innerHTML = icon('down');
$('#collapse-button').onclick = () => setOpen(false);
$('#settings-toggle').onclick = () => { tab = panelLayout === 'compact' || tab !== 'settings' ? 'settings' : 'tasks'; panelLayout = 'full'; render(); };
function openCharacterPicker() {
  panelLayout = 'full';
  tab = 'settings';
  render();
  const picker = $('#character-picker');
  picker.open = true;
  picker.querySelector('summary').focus();
}
$('#panel-companion').onclick = openCharacterPicker;
$('#panel-character-picker').onclick = openCharacterPicker;
$('#hero-face').onclick = () => { tab = 'settings'; render(); };
$('#shortcut-tip').onclick = () => enqueue({ kind: 'saved', title: 'Here when you need a little space.', detail: 'Ctrl+Alt+P: show Ponii · Ctrl+Alt+Backspace: hide · Ctrl+Alt+K: panel · Ctrl+Alt+N: notes.' });
$('#save-status').onclick = () => flush();

const tabs = $('.tabs');
tabs.replaceChildren();
for (const [key, label] of Object.entries(C.modules)) {
  const button = document.createElement('button');
  button.className = 'tab';
  button.dataset.tab = key;
  button.innerHTML = icon(key) + (key === 'calendar' ? 'Calendar' : label);
  button.onclick = () => { tab = key; render(); if (key === 'notes') $('#note-text')?.focus(); };
  tabs.append(button);
}
window.desktop.on('open-panel', nextTab => { if (ready) setOpen(true, nextTab); });
let pendingReveal=null;
function revealNotch(id){pendingReveal=id;if(!ready)return;noticeQueue.length=0;deviceRestore=false;if(deviceActive)finishDevice();setOpen(false);setRolled(false);updateArea();let acknowledged=false;const ack=()=>{if(acknowledged)return;acknowledged=true;window.desktop.notchReady(id);};requestAnimationFrame(ack);setTimeout(ack,80);pendingReveal=null;}
window.desktop.on('reveal-notch',revealNotch);
window.desktop.on('device-connected',deviceConnected);
window.desktop.on('app-notification',appNotification);
window.desktop.on('app-notification-status',status=>{desktopPrefs.notificationStatus=status;syncNotificationSettings();});
window.VanotchExtras.configure(key => { if (ready && open && (panelLayout === 'compact' ? compactModule === key : tab === key)) render(); });
// Focus changes never collapse an open module.
window.desktop.on('resume', () => { if (ready) tick(); });
window.desktop.on('desktop-changed', prefs => {
  desktopPrefs = prefs;
  if (ready && open && tab === 'settings') {
    const select = $('#display-choice');
    if (select) {
      select.innerHTML = `<option value="primary">Ikuti monitor main</option>${prefs.displays.map(d => `<option value="${esc(d.id)}">${esc(d.label)}${d.primary ? ' · main' : ''} (${d.width} × ${d.height})</option>`).join('')}`;
      select.value = prefs.displays.some(d => d.id === prefs.displayId) ? prefs.displayId : 'primary';
    }
  }
});
window.desktop.on('request-quit', () => { if (ready) flush().then(() => { if (lastSaved) window.desktop.quit(); }); else window.desktop.quit(); });
window.desktop.on('shortcuts',result=>{desktopPrefs.shortcuts=result;if(!result.call||!result.hide)$('#shortcut-tip').textContent='Shortcut unavailable';if($('#shortcut-feedback'))$('#shortcut-feedback').textContent=shortcutFeedback();});
// Panels close only through an explicit action (close, Escape or Easy Exit).
const notchObserver = new ResizeObserver(updateArea);
notchObserver.observe($('#island'));
notchObserver.observe($('#notch-stage'));
window.desktop.load().then(result => {
  state = C.hydrate(result.state); if (!enabledModules().includes('focus')) { state.timer.running=false; state.timer.endAt=null; } storagePath = result.storagePath; desktopPrefs = result.desktop; ready = true;
  compactModule = enabledModules().includes(desktopPrefs.compactModule) ? desktopPrefs.compactModule : enabledModules()[0];
  tab = compactModule;
  setRolled(!result.launchedAtLogin && !!desktopPrefs.rolled, false);
  render();if(pendingReveal!==null)revealNotch(pendingReveal);else if(!rolled)welcome(result.launchedAtLogin);tick();setInterval(tick,1000);
}).catch(() => { $('#capsule').setAttribute('aria-label', 'Could not load your data. Restart Ponii.'); });


document.addEventListener('error',event=>{if(event.target.matches?.('.app-notice-icon'))event.target.remove();},true);

function syncRollNetwork() {
  const icon = document.querySelector('#roll-network');
  const online = navigator.onLine;
  icon.classList.toggle('offline', !online);
  const label = online ? 'Network connected' : 'Network disconnected';
  icon.setAttribute('aria-label', label);
  icon.title = label;
}
window.addEventListener('online', syncRollNetwork);
window.addEventListener('offline', syncRollNetwork);
syncRollNetwork();
