const {EventEmitter}=require('node:events');
const {spawn}=require('node:child_process');
const path=require('node:path');
const {validAppId,launchApp}=require('./notification-launcher.cjs');

const MAX_LINE=128*1024,MAX_RECENT=128,RECENT_MS=120000;
const statuses=new Set(['ready','permission-required','denied','unavailable','error']);
const terminal=new Set(['permission-required','denied','unavailable','error']);
const clean=(value,length)=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,length):'';
function notification(raw){
  if(!raw||raw.type!=='notification')return null;
  const id=typeof raw.id==='string'?clean(raw.id,160):Number.isSafeInteger(raw.id)&&raw.id>=0?String(raw.id):'';
  const appName=clean(raw.appName,80),title=clean(raw.title,200),body=clean(raw.body,500),at=raw.at??raw.time;
  if(!id||!appName||(!title&&!body)||!Number.isSafeInteger(at)||at<0)return null;
  const own=appName.toLowerCase().replace(/[\s._-]/g,'');
  if(own==='ponii'||own==='poniiexe'||own==='poniinotificationbridge'||own.startsWith('yourspace')||own.startsWith('vanotch')||typeof raw.appId==='string'&&/^com\.vanotch(?:\.|$)/i.test(raw.appId))return null;
  const icon=typeof raw.icon==='string'&&raw.icon.length<=44000&&/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(raw.icon)&&Buffer.from(raw.icon.slice(22),'base64').subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?raw.icon:'';
  return {id,appName,title,body,at,...(icon?{icon}:{})};
}

class NotificationService extends EventEmitter {
  constructor(options={}){
    super();this.spawn=options.spawn||spawn;this.now=options.now||Date.now;this.platform=options.platform||process.platform;
    this.launch=options.launch||launchApp;this.targets=new Map();this.opening=false;this.child=null;this.status='off';this.recent=new Map();this.enabled=false;this.generation=0;this.watchdog=null;
  }
  setStatus(status){if(this.status===status)return;this.status=status;this.emit('status',status);}
  publish(raw){
    if(!this.enabled||this.status!=='ready')return;
    const value=notification(raw);if(!value)return;
    const now=this.now();for(const [key,at]of this.recent)if(now-at>=RECENT_MS)this.recent.delete(key);
    const key=JSON.stringify([value.appName.toLowerCase(),value.id,value.at]);
    if(this.recent.has(key))return;
    while(this.recent.size>=MAX_RECENT)this.recent.delete(this.recent.keys().next().value);
    this.recent.set(key,now);
    for(const [id,target]of this.targets)if(now-target.at>=RECENT_MS)this.targets.delete(id);
    this.targets.delete(value.id);
    if(validAppId(raw.appId)){while(this.targets.size>=MAX_RECENT)this.targets.delete(this.targets.keys().next().value);this.targets.set(value.id,{appId:raw.appId,at:now});value.canOpen=true;}
    this.emit('notification',value);
  }
  async open(id){
    const target=this.targets.get(id);
    if(!this.enabled||this.status!=='ready'||this.opening||!target||this.now()-target.at>=RECENT_MS)return {ok:false};
    this.opening=true;try{return await this.launch(target.appId);}catch{return {ok:false};}finally{this.opening=false;}
  }
  endWorker(status){
    // Invalidate callbacks before killing; an exit or late stdout from this worker
    // must never replace a denial/off status or deliver private text after stop.
    this.enabled=false;this.generation++;const child=this.child;this.child=null;
    clearInterval(this.watchdog);this.watchdog=null;this.recent.clear();this.targets.clear();
    try{child?.stdin?.end();}catch{}try{child?.kill();}catch{}
    this.setStatus(status);
  }
  start({requestAccess=false}={}){
    if(this.child){if(!requestAccess||this.status==='ready')return false;this.endWorker('off');}
    if(this.platform!=='win32'){this.endWorker('unavailable');return false;}
    this.enabled=true;const generation=++this.generation;this.setStatus('connecting');
    if(!this.enabled||this.generation!==generation)return false;
    let child;
    try{child=this.spawn(path.join(__dirname,'native/bin/YourSpace.NotificationBridge.exe'),[String(process.pid),...(requestAccess?['--request-access']:[])],{windowsHide:true,stdio:['pipe','pipe','pipe']});}
    catch{this.endWorker('error');return false;}
    this.child=child;let buffer='',last=this.now();
    const current=()=>this.enabled&&this.generation===generation&&this.child===child;
    const fail=()=>{if(current())this.endWorker('error');};
    child.on('error',fail);child.on('exit',fail);
    this.watchdog=setInterval(()=>{if(current()&&this.now()-last>45000)fail();},10000);this.watchdog.unref?.();
    child.stdout.setEncoding('utf8');
    child.stdout.on('data',chunk=>{
      if(!current())return;
      const text=String(chunk);let offset=0;
      while(offset<text.length&&current()){
        const end=text.indexOf('\n',offset),fragment=text.slice(offset,end<0?text.length:end);
        if(Buffer.byteLength(buffer,'utf8')+Buffer.byteLength(fragment,'utf8')>MAX_LINE){fail();return;}
        buffer+=fragment;
        if(end<0)break;
        const line=buffer;buffer='';offset=end+1;
        let raw;try{raw=JSON.parse(line);}catch{continue;}
        if(!raw||typeof raw!=='object')continue;
        last=this.now();
        const status=raw.type==='ready'?'ready':raw.type==='status'&&statuses.has(raw.status)?raw.status:null;
        if(status){if(terminal.has(status)){this.endWorker(status);return;}this.setStatus(status);}
        else this.publish(raw);
      }
    });
    child.stderr?.resume();
    return true;
  }
  stop(){this.endWorker('off');}
}
module.exports={NotificationService,notification};
