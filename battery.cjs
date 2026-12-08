const {execFile}=require('node:child_process');
const path=require('node:path');
let pending, cached, expires=0;
function batteryStatus(){
  if(cached&&Date.now()<expires)return Promise.resolve(cached);
  if(pending)return pending;
  pending=new Promise(resolve=>execFile(path.join(__dirname,'native/bin/Ponii.BatteryBridge.exe'),[],{windowsHide:true,timeout:4000,maxBuffer:2048},(error,stdout)=>{
    let result={present:null,percent:null,charging:false};
    try{if(!error){const raw=JSON.parse(stdout);if(typeof raw.present==='boolean'&&(raw.percent===null||Number.isInteger(raw.percent)&&raw.percent>=0&&raw.percent<=100))result={present:raw.present,percent:raw.percent,charging:raw.charging===true};}}catch{}
    cached=result;expires=Date.now()+60000;resolve(result);
  })).finally(()=>{pending=null;});
  return pending;
}
module.exports={batteryStatus};
