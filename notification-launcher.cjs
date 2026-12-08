const {execFile}=require('node:child_process');
const path=require('node:path');
// Only Windows app identities obtained from the notification listener are used.
const validAppId=value=>typeof value==='string'&&/^[A-Za-z0-9_.!{} -]{1,200}$/.test(value)&&value===value.trim();
function launchApp(appId,run=execFile){
 if(!validAppId(appId))return Promise.resolve({ok:false});
 return new Promise(resolve=>run(path.join(__dirname,'native/bin/YourSpace.NotificationBridge.exe'),[String(process.pid),'--open-app',appId],{windowsHide:true,timeout:5000,maxBuffer:4096},(error,stdout)=>{
   try{const value=JSON.parse(stdout);resolve({ok:!error&&value.type==='activation'&&value.ok===true});}catch{resolve({ok:false});}
 }));
}
module.exports={validAppId,launchApp};
