const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),framework=path.join(process.env.WINDIR||'C:/Windows','Microsoft.NET/Framework64/v4.0.30319');
const contracts=process.env.WINDOWS_CONTRACTS||path.resolve(root,'../windows-contracts/ref/netstandard2.0');
if(!fs.existsSync(path.join(contracts,'Windows.winmd')))throw new Error('Set WINDOWS_CONTRACTS to Microsoft.Windows.SDK.Contracts ref/netstandard2.0.');
const gac=path.join(process.env.WINDIR||'C:/Windows','Microsoft.NET/assembly/GAC_MSIL');
const refs=['System.Runtime','System.Threading.Tasks'].map(name=>'/r:'+path.join(gac,name,fs.readdirSync(path.join(gac,name))[0],name+'.dll'));
fs.mkdirSync(path.join(root,'native/bin'),{recursive:true});
execFileSync(path.join(framework,'csc.exe'),['/nologo','/optimize+','/platform:x64','/out:'+path.join(root,'native/bin/YourSpace.NotificationBridge.exe'),
 '/r:'+path.join(framework,'System.Runtime.WindowsRuntime.dll'),'/r:'+path.join(framework,'System.Runtime.InteropServices.WindowsRuntime.dll'),'/r:Microsoft.CSharp.dll','/r:System.Web.Extensions.dll','/r:System.Windows.Forms.dll','/r:System.Drawing.dll',
 ...refs,...fs.readdirSync(contracts).filter(f=>/\.winmd$/i.test(f)).map(f=>'/r:'+path.join(contracts,f)),path.join(root,'native/NotificationBridge.cs')],{stdio:'inherit',windowsHide:true});
console.log('Windows notification bridge built.');
