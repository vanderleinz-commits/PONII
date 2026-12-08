const fs=require('node:fs'),path=require('node:path'),{execFile}=require('node:child_process');
const {IconCache}=require('./icon-cache.cjs');
const expand=value=>String(value||'').replace(/%([^%]+)%/g,(_m,key)=>process.env[key]||process.env[Object.keys(process.env).find(k=>k.toLowerCase()===key.toLowerCase())]||'').replace(/^"|"$/g,'');
function iconSource(filename,shell){
  try{
    if(/\.lnk$/i.test(filename)){const link=shell.readShortcutLink(filename);const icon=expand(link.icon),target=expand(link.target);if(icon&&fs.existsSync(icon))return {path:icon,index:Number(link.iconIndex)||0};if(target&&fs.existsSync(target))return {path:target,index:0};}
    if(/\.url$/i.test(filename)){const text=fs.readFileSync(filename,'utf8'),icon=expand(text.match(/^IconFile=(.*)$/im)?.[1]?.trim());if(icon&&fs.existsSync(icon))return {path:icon,index:Number(text.match(/^IconIndex=(.*)$/im)?.[1])||0};}
  }catch{}
  return {path:filename,index:0};
}
class AppIcons{
  constructor(app,shell){this.app=app;this.shell=shell;this.cache=new IconCache();this.active=0;this.waiting=[];}
  async slot(fn){if(this.active>=1)await new Promise(resolve=>this.waiting.push(resolve));this.active++;try{return await fn();}finally{this.active--;this.waiting.shift()?.();}}
  async get(filename){const source=iconSource(filename,this.shell);let stamp=0;try{stamp=fs.statSync(source.path).mtimeMs;}catch{}const key=source.path+':'+source.index+':'+stamp;if(this.cache.has(key))return this.cache.get(key);
    const promise=this.slot(()=>new Promise(resolve=>{
      if(process.platform!=='win32'){resolve('');return;}
      const child=execFile(path.join(__dirname,'native/bin/Vanotch.IconBridge.exe'),[],{windowsHide:true,timeout:4000,maxBuffer:1000000,encoding:'utf8'},(_error,stdout)=>{try{const icon=JSON.parse(stdout);resolve(typeof icon==='string'&&icon.startsWith('data:image/png;base64,')?icon:'');}catch{resolve('');}});
      child.stdin.on('error',()=>{});child.stdin.end(JSON.stringify(source));
    })).then(async icon=>icon||await this.app.getFileIcon(source.path,{size:'large'}).then(image=>image.toDataURL()).catch(()=>''));
    this.cache.set(key,promise);return promise;
  }
}
module.exports={AppIcons,iconSource};
