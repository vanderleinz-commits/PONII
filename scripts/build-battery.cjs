const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),compiler=path.join(process.env.WINDIR||'C:/Windows','Microsoft.NET/Framework64/v4.0.30319/csc.exe');
fs.mkdirSync(path.join(root,'native/bin'),{recursive:true});
execFileSync(compiler,['/nologo','/optimize+','/platform:x64','/r:System.Windows.Forms.dll','/out:'+path.join(root,'native/bin/Ponii.BatteryBridge.exe'),path.join(root,'native/BatteryBridge.cs')],{stdio:'inherit',windowsHide:true});
console.log('Windows battery bridge built.');
