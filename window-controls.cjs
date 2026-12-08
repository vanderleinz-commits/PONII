// Controls only our own window. Hidden-by-user stays hidden until an explicit call.
function createWindowControls({getWindow,place,pinEnabled,prepareCall=()=>{},blocked=()=>false,now=Date.now}) {
  let hiddenByUser=false,lastPin=0,revision=0,pendingCall=null;
  const window=()=>{const w=getWindow();return w&&!w.isDestroyed()?w:null;};
  function pin(force=false) {
    const w=window();if(!w)return;
    if(!pinEnabled()){if(w.isAlwaysOnTop())w.setAlwaysOnTop(false);return;}
    if(blocked())return;
    if(force||!w.isAlwaysOnTop())w.setAlwaysOnTop(true,'screen-saver');
    if(w.isVisible()&&!w.isFocused())w.moveTop();
    lastPin=now();
  }
  function wake(){const w=window();if(!w||hiddenByUser||pendingCall!==null)return false;if(!w.isVisible())w.showInactive();pin(true);return true;}
  function call(){const w=window();if(!w)return;hiddenByUser=false;pendingCall=++revision;prepareCall();place();w.webContents.send('reveal-notch',pendingCall);return pendingCall;}
  function revealReady(id){const w=window();if(!w||hiddenByUser||id!==pendingCall)return false;pendingCall=null;w.showInactive();pin(true);return true;}
  function panel(tab){const w=window();if(!w)return;hiddenByUser=false;pendingCall=null;revision++;place();w.show();pin(true);w.focus();w.webContents.send('open-panel',tab||null);}
  function hide(){const w=window();hiddenByUser=true;pendingCall=null;revision++;w?.hide();}
  function maintain(){const w=window();if(w&&pinEnabled()&&!hiddenByUser&&w.isVisible()&&now()-lastPin>=2000)pin(true);}
  return {call,revealReady,panel,hide,wake,pin,maintain,isHiddenByUser:()=>hiddenByUser};
}
const shortcuts=Object.freeze({call:'CommandOrControl+Alt+P',hide:'CommandOrControl+Alt+Backspace',open:'CommandOrControl+Alt+K',notes:'CommandOrControl+Alt+N'});
function registerShortcuts(globalShortcut,handlers){
  const status={};
  for(const [action,accelerator]of Object.entries(shortcuts)){
    try{status[action]=!!globalShortcut.register(accelerator,handlers[action]);}catch{status[action]=false;}
  }
  return status;
}
module.exports={createWindowControls,registerShortcuts,shortcuts};
