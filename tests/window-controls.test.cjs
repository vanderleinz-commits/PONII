const test=require('node:test'),assert=require('node:assert/strict');
const {createWindowControls,registerShortcuts,shortcuts}=require('../window-controls.cjs');
function fixture(){let visible=true,focused=false,top=false,destroyed=false,enabled=true,blocked=false,time=0;const calls=[];
 const win={isDestroyed:()=>destroyed,isVisible:()=>visible,isFocused:()=>focused,isAlwaysOnTop:()=>top,setAlwaysOnTop:(value,level)=>{top=value;calls.push(['top',value,level]);},moveTop:()=>calls.push(['raise']),showInactive:()=>{visible=true;calls.push(['inactive']);},show:()=>{visible=true;calls.push(['show']);},hide:()=>{visible=false;calls.push(['hide']);},focus:()=>{focused=true;calls.push(['focus']);},webContents:{send:(...args)=>calls.push(['send',...args])}};
 const controls=createWindowControls({getWindow:()=>win,place:()=>calls.push(['place']),pinEnabled:()=>enabled,blocked:()=>blocked,now:()=>time});
 return {controls,calls,set:values=>{if('enabled'in values)enabled=values.enabled;if('blocked'in values)blocked=values.blocked;if('time'in values)time=values.time;if('destroyed'in values)destroyed=values.destroyed;},visible:()=>visible};}
test('Easy Exit stays hidden against asynchronous wake, call restores only the notch without stealing focus',()=>{
 const {controls,calls,visible}=fixture();controls.hide();assert.equal(visible(),false);assert.equal(controls.isHiddenByUser(),true);
 assert.equal(controls.wake(),false);assert.equal(visible(),false);
 const id=controls.call();assert.equal(visible(),false);assert.equal(controls.isHiddenByUser(),false);assert.equal(controls.wake(),false);controls.revealReady(id);assert.equal(visible(),true);
 assert.ok(calls.some(c=>c[0]==='send'&&c[1]==='reveal-notch'));assert.ok(calls.some(c=>c[0]==='inactive'));
 assert.ok(!calls.some(c=>c[0]==='focus'||c[0]==='send'&&c[1]==='open-panel'));
});
test('explicit panel action clears hidden state and preserves requested module',()=>{
 const {controls,calls}=fixture();controls.hide();controls.panel('notes');assert.equal(controls.isHiddenByUser(),false);
 assert.ok(calls.some(c=>c[0]==='send'&&c[1]==='open-panel'&&c[2]==='notes'));assert.ok(calls.some(c=>c[0]==='focus'));
});
test('topmost uses the higher window level, rate limits reassertion, and respects dialogs and hidden state',()=>{
 const {controls,calls,set}=fixture();controls.pin(true);assert.deepEqual(calls[0],['top',true,'screen-saver']);
 calls.length=0;set({time:1500});controls.maintain();assert.equal(calls.length,0);
 set({time:2100});controls.maintain();assert.ok(calls.some(c=>c[0]==='raise'));
 calls.length=0;set({blocked:true,time:5000});controls.maintain();assert.equal(calls.length,0);
 set({blocked:false});controls.hide();calls.length=0;controls.maintain();assert.equal(calls.length,0);
 controls.revealReady(controls.call());set({enabled:false});controls.pin(true);assert.deepEqual(calls.at(-1),['top',false,undefined]);
 calls.length=0;set({time:10000});controls.maintain();assert.equal(calls.length,0);
});
test('destroyed window cannot be shown or accessed by late callbacks',()=>{const {controls,set,calls}=fixture();set({destroyed:true});for(const op of ['call','hide','panel','wake','pin','maintain'])controls[op]();assert.equal(calls.length,0);});
test('late reveal acknowledgments cannot undo Easy Exit or a newer call',()=>{
 const {controls,visible}=fixture();controls.hide();const old=controls.call();controls.hide();assert.equal(controls.revealReady(old),false);assert.equal(visible(),false);
 const next=controls.call(),last=controls.call();assert.equal(controls.revealReady(next),false);assert.equal(visible(),false);assert.equal(controls.revealReady(last),true);assert.equal(visible(),true);
});
test('shortcut registration reports conflicts and errors without preventing the other actions',()=>{
 const callbacks={},handlers={call(){},hide(){},open(){},notes(){}};
 const status=registerShortcuts({register(key,fn){if(key===shortcuts.hide)return false;if(key===shortcuts.open)throw Error('Unavailable');callbacks[key]=fn;return true;}},handlers);
 assert.deepEqual(status,{call:true,hide:false,open:false,notes:true});assert.equal(callbacks[shortcuts.call],handlers.call);assert.equal(callbacks[shortcuts.notes],handlers.notes);
 assert.equal(new Set(Object.values(shortcuts)).size,4);
});
