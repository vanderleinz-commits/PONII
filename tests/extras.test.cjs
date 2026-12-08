const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {ExtrasStore,lyricKey,localExecutable}=require('../extras.cjs');
const {parse,index}=require('../app/lyrics.js');
const {DeviceService}=require('../devices.cjs');
const {scanCatalog}=require('../app-catalog.cjs');
const {installMediaPermissions}=require('../media-permissions.cjs');
test('local LRC handles repeated timestamps, fractions, offset, blank interlude and position',()=>{
  const data=parse('[ar:test]\n[offset:-500]\n[00:01.5][00:03.05]First\n[00:06.120]\n[00:10]Last');
  assert.equal(data.synced,true);assert.deepEqual(data.lines.map(l=>l.at),[1000,2550,5620,9500]);assert.equal(index(data.lines,0),-1);assert.equal(index(data.lines,2550),1);assert.equal(index(data.lines,12000),3);
  assert.equal(parse('hello\nworld').synced,false);assert.equal(parse('[00:99]invalid').synced,false);
});
test('lyrics persist per title, artist and album; never become a filesystem path',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vanotch-extra-')),store=new ExtrasStore(dir),track={title:'../Song',artist:'A',album:'B'};
  store.setLyrics(track,'[00:00]Mine');assert.equal(new ExtrasStore(dir).lyrics(track),'[00:00]Mine');assert.equal(store.lyrics({...track,artist:'Other'}),'');assert.match(lyricKey(track),/^[a-f0-9]{64}$/);assert.equal(lyricKey({title:''}),null);assert.throws(()=>store.setLyrics(track,'a'.repeat(300001)));
});
test('Fast App enforces five applications and keeps Windows shortcuts with their arguments',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vanotch-fast-')),store=new ExtrasStore(dir),shell={readShortcutLink:()=>({target:process.execPath,args:'--run-danger'}),openPath:async()=>''};
  assert.equal(localExecutable('https://example.com/app.exe'),false);assert.equal(localExecutable('\\\\server\\app.exe'),false);
  assert.throws(()=>store.add(path.join(dir,'script.cmd'),shell));
  for(let i=0;i<6;i++){const filename=path.join(dir,`app${i}.exe`);fs.writeFileSync(filename,'fixture');if(i<5)store.add(filename,shell);else assert.throws(()=>store.add(filename,shell),/5/);}
  store.add(store.apps[0].path,shell);assert.equal(store.apps.length,5);assert.equal(new ExtrasStore(dir).apps.length,5);
  await assert.rejects(store.launch('arbitrary-path',shell));const first=store.apps[0];fs.unlinkSync(first.path);await assert.rejects(store.launch(first.id,shell));store.remove(first.id);assert.equal(store.apps.length,4);
  const link=path.join(dir,'shortcut.lnk');fs.writeFileSync(link,'fixture');store.add(link,shell);assert.equal(store.apps.at(-1).path,link);let launched;await store.launch(store.apps.at(-1).id,{openPath:async filename=>{launched=filename;return '';}});assert.equal(launched,link);
});
test('device events validate, sanitize and suppress duplicate bursts',()=>{
  const service=new DeviceService(),events=[];service.on('device',e=>events.push(e));service.publish({type:'device',kind:'controller',name:'Gamepad'});service.publish({type:'device',kind:'controller',name:'Gamepad'});service.publish({type:'device',kind:'controller',name:'Gamepad',connected:false});service.publish({type:'device',kind:'controller',name:'Gamepad',connected:false});service.publish({type:'device',kind:'script',name:'x'});service.publish({type:'device',kind:'usb',name:'\0USB\n'});assert.equal(events.length,3);assert.equal(events[0].connected,true);assert.equal(events[1].connected,false);assert.equal(events[2].name,'USB');assert.deepEqual(Object.keys(events[0]).sort(),['at','connected','kind','name']);
});
test('catalog finds Desktop and nested Start Menu shortcuts, skips scripts and deduplicates roots',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vanotch-catalog-'));fs.mkdirSync(path.join(dir,'Office'));for(const name of ['Editor.lnk','Game.url','helper.cmd','Office/Word.lnk'])fs.writeFileSync(path.join(dir,name),'fixture');
  const items=await scanCatalog([{path:dir,source:'Desktop',depth:2},{path:dir,source:'Desktop',depth:2}]);assert.equal(items.length,3);assert.deepEqual(items.map(a=>a.name),['Editor','Game','Word']);assert.equal(new Set(items.map(a=>a.id)).size,3);
});
test('media permissions grant only the authorized window and requested camera/microphone type',()=>{
  let check,request;const wc={},other={};let allowed=false;installMediaPermissions({setPermissionCheckHandler:f=>check=f,setPermissionRequestHandler:f=>request=f},value=>value===wc&&allowed?{video:true,audio:false}:null);
  assert.equal(check(wc,'media','',{mediaType:'video'}),false);allowed=true;assert.equal(check(wc,'media','',{mediaType:'video'}),true);assert.equal(check(wc,'media','',{mediaType:'audio'}),false);assert.equal(check(other,'media','',{mediaType:'video'}),false);
  let result;request(wc,'media',value=>result=value,{mediaTypes:['video']});assert.equal(result,true);request(wc,'media',value=>result=value,{mediaTypes:['audio']});assert.equal(result,false);request(wc,'media',value=>result=value,{});assert.equal(result,false);
});
