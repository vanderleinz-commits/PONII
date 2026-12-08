const test=require('node:test'),assert=require('node:assert/strict'),C=require('../app/front-camera.js');
const device=(label,id)=>({kind:'videoinput',deviceId:id,label});
test('laptop camera wins over the actual Redmi Windows Virtual Camera ordering',async()=>{
 const devices=[device('Redmi Note 13 Pro (Windows Virtual Camera)','phone'),device('Chicony USB2.0 Camera (04f2:b729)','laptop')],calls=[];
 const value={getTracks:()=>[],getVideoTracks:()=>[{label:devices[1].label,getSettings:()=>({deviceId:'laptop'})}]};
 assert.equal(await C.open({enumerateDevices:async()=>devices,getUserMedia:async c=>{calls.push(c);return value;}}),value);
 assert.equal(calls.length,1);assert.equal(calls[0].video.deviceId.exact,'laptop');assert.equal(calls[0].audio,false);
});
test('mobile and virtual front cameras are excluded before front-camera ranking',()=>{
 for(const label of ['Phone Link Front Camera','Windows Virtual Camera','Samsung Galaxy Front Camera','DroidCam Webcam','iPhone Camera','Redmi Note 13 Pro','OBS Virtual Camera'])assert.equal(C.choose([device(label,'p')]),undefined,label);
 assert.equal(C.choose([device('Rear Camera','b'),device('Integrated Front Camera','f')]).deviceId,'f');
});
test('no default-camera probing when labels are hidden, unknown or phone-only',async()=>{
 for(const devices of [[],[device('','unlabelled')],[device('Unknown device','x')],[device('Phone Link','p')],[device('Rear Camera','b')]]){
 let calls=0;await assert.rejects(C.open({enumerateDevices:async()=>devices,getUserMedia:async()=>{calls++;}}),/Kamera depan/);assert.equal(calls,0);
 }
});
test('a busy laptop camera never falls back to phone or the Windows default',async()=>{
 const calls=[];await assert.rejects(C.open({enumerateDevices:async()=>[device('Phone Link','p'),device('Chicony USB2.0 Camera','c')],getUserMedia:async c=>{calls.push(c);throw new DOMException('busy','NotReadableError');}}),/busy/);assert.equal(calls.length,1);assert.equal(calls[0].video.deviceId.exact,'c');
});
test('mismatched, rear and phone streams are stopped and refused',async()=>{
 for(const settings of [{deviceId:'phone'},{deviceId:'f',facingMode:'environment'},{deviceId:'f',label:'Phone Link'}]){
 let stopped=false;await assert.rejects(C.open({enumerateDevices:async()=>[device('Integrated Front Camera','f')],getUserMedia:async()=>({getTracks:()=>[{stop:()=>stopped=true}],getVideoTracks:()=>[{label:settings.label||'Integrated Camera',getSettings:()=>settings}]})}),/Kamera depan/);assert.equal(stopped,true);
 }
});
test('built-in color camera wins over external front camera and infrared sensors',()=>{
  const builtIn=device('Integrated HD Camera','laptop');
  const candidates=[device('Windows Hello IR Camera','ir'),device('Front Webcam','external'),device('Windows Mobile Devices Front Camera','phone'),builtIn];
  assert.equal(C.choose(candidates),builtIn);
  assert.equal(C.choose(candidates.filter(d=>d.deviceId==='ir'||d.deviceId==='phone')),undefined);
});
