const fs = require('node:fs');
const path = require('node:path');
const { ExtrasStore } = require('./extras.cjs');
const {scanCatalog}=require('./app-catalog.cjs');
const {installMediaPermissions}=require('./media-permissions.cjs');
const {AppIcons}=require('./app-icons.cjs');
function installExtras({app, ipcMain, BrowserWindow, dialog, shell, music, getWindow, testMode=false}) {
  const store = new ExtrasStore(app.getPath('userData'));
  let picker=false,mirrorAuthorized=false,savingPhoto=false;
  const icons=new AppIcons(app,shell);
  const mainOnly = event => { if (event.sender !== getWindow()?.webContents) throw new Error('Jendela tidak diizinkan.'); };
  let catalog=new Map();
  ipcMain.handle('fast-catalog',async e=>{
    mainOnly(e);
    const entries=await scanCatalog(testMode && Array.isArray(app.__vanotchCatalogRoots)?app.__vanotchCatalogRoots:[
      {path:app.getPath('desktop'),source:'Desktop'},
      {path:process.env.PUBLIC?path.join(process.env.PUBLIC,'Desktop'):null,source:'Desktop bersama'},
      {path:path.join(app.getPath('appData'),'Microsoft/Windows/Start Menu/Programs'),source:'Start Menu',depth:4},
      {path:process.env.ProgramData?path.join(process.env.ProgramData,'Microsoft/Windows/Start Menu/Programs'):null,source:'Start Menu',depth:4}
    ]);
    catalog=new Map(entries.map(a=>[a.id,a]));return Promise.all(entries.map(async ({id,name,source,path},index)=>({id,name,source,icon:index<16?await icons.get(path):''}))); 
  });
  ipcMain.handle('fast-select',async(e,id)=>{mainOnly(e);const entry=catalog.get(id);if(!entry)return {apps:await store.list(app,icons),error:'Daftar berubah. Buka pemilih aplikasi lagi.'};try{store.add(entry.path,shell);return {apps:await store.list(app,icons)};}catch(error){return {apps:await store.list(app,icons),error:error.message};}});
  ipcMain.handle('fast-apps', e => { mainOnly(e); return store.list(app,icons); });
  ipcMain.handle('fast-add', async e => {
    mainOnly(e); if(picker) return {apps:await store.list(app,icons)}; picker=true;
    try {
      const result = await dialog.showOpenDialog(getWindow(), {title:'Pilih aplikasi untuk Fast App',defaultPath:app.getPath('desktop'),properties:['openFile','noResolveAliases'],filters:[{name:'Aplikasi dan pintasan',extensions:['exe','lnk','url','appref-ms']}]});
      if(!result.canceled && result.filePaths[0]) store.add(result.filePaths[0],shell);
      return {apps:await store.list(app,icons)};
    } catch(error) { return {apps:await store.list(app,icons),error:error.message}; } finally {picker=false;}
  });
  ipcMain.handle('fast-remove', async (e,id) => {mainOnly(e); if(typeof id!=='string') throw new Error('Pintasan tidak valid.'); store.remove(id);return store.list(app,icons);});
  ipcMain.handle('fast-launch', async (e,id) => {mainOnly(e);try {await store.launch(id,shell);return {ok:true};} catch(error){return {ok:false,error:error.message};}});
  ipcMain.handle('mirror-authorize',e=>{mainOnly(e);mirrorAuthorized=true;return true;});
  ipcMain.handle('mirror-revoke',e=>{mainOnly(e);mirrorAuthorized=false;return true;});
  ipcMain.handle('camera-save-photo',async(e,png)=>{
    mainOnly(e);if(!mirrorAuthorized||savingPhoto)throw new Error('Nyalakan kamera terlebih dahulu.');
    const bytes=require('./camera-photo.cjs').decodePhoto(png);savingPhoto=true;
    try{const result=await dialog.showSaveDialog(getWindow(),{title:'Simpan foto dari Vanotch',defaultPath:path.join(app.getPath('pictures'),'Vanotch-'+new Date().toISOString().replace(/[:.]/g,'-')+'.png'),filters:[{name:'Foto PNG',extensions:['png']}]});
      if(result.canceled||!result.filePath)return {canceled:true};
      const filename=/\.png$/i.test(result.filePath)?result.filePath:result.filePath+'.png';await fs.promises.writeFile(filename,bytes);return {ok:true};
    }catch{return {ok:false,error:'Foto belum bisa disimpan. Pilih folder lain lalu coba lagi.'};}finally{savingPhoto=false;}
  });
  return {installMainPermissions:()=>installMediaPermissions(getWindow().webContents.session,wc=>wc===getWindow()?.webContents&&mirrorAuthorized?{video:true,audio:false}:null),holdingPanel:()=>picker||savingPhoto,needsQuitConfirmation:()=>false,close:()=>{mirrorAuthorized=false;},store};
}
module.exports={installExtras};
