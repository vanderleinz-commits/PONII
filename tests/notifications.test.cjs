const test=require('node:test'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events'),{PassThrough}=require('node:stream');
const {NotificationService,notification}=require('../notifications.cjs');
function fixture(){let clock=100000;const children=[],spawns=[];
 const service=new NotificationService({platform:'win32',now:()=>clock,spawn:(...args)=>{const child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();child.stdin={end(){child.inputEnded=true;}};child.kill=()=>{child.killed=true;child.emit('exit',0);};children.push(child);spawns.push(args);return child;}});
 const events=[],states=[];service.on('notification',value=>events.push(value));service.on('status',value=>states.push(value));
 const send=value=>children.at(-1).stdout.write(JSON.stringify(value)+'\n');
 return {service,children,spawns,events,states,send,advance:ms=>{clock+=ms;}};
}
const item=(id=3,at=5000)=>({type:'notification',id,appName:'Discord',title:'A message',body:'Hello',at});
test('notification service starts only explicitly, requests access only when asked, and never retries on its own',t=>{
 const f=fixture();t.after(()=>f.service.stop());assert.equal(f.service.status,'off');assert.equal(f.spawns.length,0);
 assert.equal(f.service.start(),true);assert.equal(f.service.start(),false);assert.equal(f.spawns.length,1);
 assert.deepEqual(f.spawns[0][1],[String(process.pid)]);assert.equal(f.spawns[0][2].windowsHide,true);
 f.send({type:'status',status:'permission-required'});assert.equal(f.service.status,'permission-required');assert.equal(f.children[0].killed,true);assert.equal(f.service.child,null);
 f.service.start({requestAccess:true});assert.deepEqual(f.spawns[1][1],[String(process.pid),'--request-access']);
 f.send({type:'ready'});assert.equal(f.service.status,'ready');f.children[1].emit('exit',0);assert.equal(f.service.status,'error');assert.equal(f.spawns.length,2);
});
test('only bounded valid notifications are emitted; text stays plain and own notifications are ignored',t=>{
 const f=fixture();t.after(()=>f.service.stop());f.service.start();f.send(item());assert.equal(f.events.length,0);f.send({type:'status',status:'ready'});
 f.send({...item(),appName:'\0 Discord\n',title:'<b>plain text</b>\n'+ 'x'.repeat(250),body:'\u202emessage\0'+ 'y'.repeat(600)});
 assert.equal(f.events.length,1);assert.equal(f.events[0].appName,'Discord');assert.equal(f.events[0].title.length,200);assert.ok(f.events[0].title.startsWith('<b>plain text</b>'));assert.equal(f.events[0].body.length,500);assert.ok(!/[\u0000-\u001f\u202e]/.test(f.events[0].body));
 for(const appName of ['Ponii','Ponii.exe','Your Space','YourSpace.NotificationBridge','Vanotch','Your Space.exe'])f.send({...item(4),appName});
 for(const raw of [{...item(5),id:null},{...item(6),at:NaN},{...item(7),at:-1},{...item(8),appName:''},{...item(9),title:'',body:''},{...item(10),appId:'com.vanotch.desktop'}])f.send(raw);
 assert.equal(f.events.length,1);
 assert.equal(notification({...item(),id:0}).id,'0');
  const native={type:'notification',id:'10:639289644000000000',appName:'Notepad',title:'Saved',body:'Document',time:1793170800000};
  assert.equal(notification(native).at,native.time);assert.equal(notification(native).id,native.id);
});
test('duplicate ids/times/apps are suppressed with bounded memory and expiry',t=>{
 const f=fixture();t.after(()=>f.service.stop());f.service.start();f.send({type:'ready'});f.send(item());f.send(item());f.send({...item(),appName:'discord'});assert.equal(f.events.length,1);
 f.send(item(3,5001));assert.equal(f.events.length,2);f.advance(120000);f.send(item());assert.equal(f.events.length,3);
 for(let i=0;i<180;i++)f.send(item('id-'+i));assert.equal(f.service.recent.size,128);
});
test('stop discards late worker output and callbacks; a later start has a fresh generation',t=>{
 const f=fixture();t.after(()=>f.service.stop());f.service.start();f.send({type:'ready'});f.send(item());const old=f.children[0];f.service.stop();assert.equal(f.service.status,'off');assert.equal(f.service.watchdog,null);assert.equal(f.service.recent.size,0);assert.equal(old.killed,true);assert.equal(old.inputEnded,true);
 old.stdout.write(JSON.stringify(item(9))+'\n');old.emit('error',Error('late'));assert.equal(f.events.length,1);assert.equal(f.service.status,'off');
 f.service.start();f.send({type:'ready'});old.stdout.write('{"type":"status","status":"denied"}\n');assert.equal(f.service.status,'ready');f.send(item(9));assert.equal(f.events.length,2);
});
test('permission revocation shuts down cleanly without retaining or delivering notification text',t=>{
 const f=fixture();t.after(()=>f.service.stop());f.service.start();f.send({type:'ready'});const child=f.children[0];f.send({type:'status',status:'denied'});assert.equal(f.service.status,'denied');assert.equal(child.killed,true);child.stdout.write(JSON.stringify(item())+'\n');assert.equal(f.events.length,0);assert.equal(f.service.status,'denied');
});
test('stream parser supports split lines and rejects oversized input without unbounded buffering',t=>{
 const f=fixture();t.after(()=>f.service.stop());f.service.start();const child=f.children[0];child.stdout.write('{"type":"rea');child.stdout.write('dy"}\ninvalid json\n'+JSON.stringify(item())+'\n');assert.equal(f.events.length,1);
 child.stdout.write('x'.repeat(128*1024));child.stdout.write('x');assert.equal(f.service.status,'error');assert.equal(child.killed,true);assert.equal(f.service.child,null);
});
test('non-Windows platforms report unavailable without spawning',()=>{let spawned=false;const service=new NotificationService({platform:'linux',spawn(){spawned=true;}});assert.equal(service.start({requestAccess:true}),false);assert.equal(service.status,'unavailable');assert.equal(spawned,false);});
test('disabling from a connecting status callback cannot leave an orphan worker',()=>{const f=fixture();f.service.on('status',status=>{if(status==='connecting')f.service.stop();});assert.equal(f.service.start(),false);assert.equal(f.spawns.length,0);assert.equal(f.service.status,'off');});

test('notification icons accept bounded embedded PNG only and otherwise omit the logo',()=>{
 const icon='data:image/png;base64,'+Buffer.from([137,80,78,71,13,10,26,10,0]).toString('base64');
 assert.equal(notification({...item(),icon}).icon,icon);
 for(const icon of ['https://example.com/logo.png','data:image/svg+xml,<svg/>','data:image/png;base64,YmFk','x'.repeat(45000),''])assert.equal(notification({...item(),icon}).icon,undefined);
});
const {validAppId,launchApp}=require('../notification-launcher.cjs');
test('opening notifications resolves only bounded native app identities and expires access',async t=>{
 const f=fixture(),opened=[];t.after(()=>f.service.stop());f.service.launch=async id=>{opened.push(id);return {ok:true};};f.service.start();f.send({type:'ready'});
 f.send({...item('registered'),appId:'Microsoft.WindowsCalculator_8wekyb3d8bbwe!App'});assert.equal(f.events.at(-1).canOpen,true);assert.deepEqual(await f.service.open('not-received'),{ok:false});assert.deepEqual(await f.service.open('registered'),{ok:true});assert.deepEqual(opened,['Microsoft.WindowsCalculator_8wekyb3d8bbwe!App']);
 f.send({...item('bad'),appId:'C:\\Windows\\notepad.exe'});assert.equal(f.events.at(-1).canOpen,undefined);assert.deepEqual(await f.service.open('bad'),{ok:false});f.advance(120001);assert.deepEqual(await f.service.open('registered'),{ok:false});f.service.stop();assert.equal(f.service.targets.size,0);
});
test('opening is serialized and native launch errors fail cleanly',async t=>{
 const f=fixture();t.after(()=>f.service.stop());f.service.start();f.send({type:'ready'});f.send({...item('app'),appId:'Chrome'});let release;f.service.launch=()=>new Promise(r=>release=r);const first=f.service.open('app');assert.deepEqual(await f.service.open('app'),{ok:false});release({ok:true});assert.deepEqual(await first,{ok:true});f.service.launch=async()=>{throw Error('unavailable');};assert.deepEqual(await f.service.open('app'),{ok:false});assert.equal(f.service.opening,false);
});
test('launcher never interprets app identities as a path, URL, or command',async()=>{
 for(const id of ['https://example.com','file:///x','C:\\app.exe','App" --bad','App\nmore','','x'.repeat(201)]){assert.equal(validAppId(id),false);assert.deepEqual(await launchApp(id,()=>assert.fail('must not execute')),{ok:false});}
 let called=false;assert.deepEqual(await launchApp('Chrome',(file,args,options,done)=>{called=true;assert.equal(args[1],'--open-app');assert.equal(args[2],'Chrome');assert.equal(options.windowsHide,true);done(null,'{"type":"activation","ok":true}');}),{ok:true});assert.equal(called,true);
});
