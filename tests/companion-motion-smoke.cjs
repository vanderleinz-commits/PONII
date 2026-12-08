const { _electron } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
(async () => {
 const root=path.resolve(__dirname,'..'), data=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'ponii-motion-'));
 const exe=process.env.PONII_EXECUTABLE;
 const app=await _electron.launch({executablePath:exe||require('electron'),args:[...(exe?[]:[root]),'--test-mode','--data-dir='+data]});
 try {
  const page=await app.firstWindow(), errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.waitForFunction(()=>typeof ready!=='undefined'&&ready);
  await app.evaluate(({app})=>app.__vanotchTestMusic.stop());
  const result=await page.evaluate(async()=>{
   const wait=ms=>new Promise(r=>setTimeout(r,ms)),check=(v,m)=>{if(!v)throw Error(m)},island=document.querySelector('#island');
   state.settings.motion='normal';state.settings.character='curious';state.settings.musicEffects=true;render();setOpen(false);setRolled(false,false);
   VanotchEffects.update({status:'connected',playing:false});await wait(150);
   check(island.dataset.motionSurface==='face','face mode');
   const face=document.querySelector('#capsule-face'),before=getComputedStyle(face).transform;await wait(240);check(before!==getComputedStyle(face).transform,'idle breath moves');
   const size=()=>[island.offsetWidth,document.querySelector('#notch-stage').offsetHeight].join(',');const originalSize=size();
   VanotchEffects.update({status:'connected',playing:true,title:'Test'});await wait(120);
   check(island.dataset.motionMood==='listening','playback hook');const pose=getComputedStyle(face).transform;await wait(240);check(pose!==getComputedStyle(face).transform,'music moves');check(size()===originalSize,'stable hit area');
   setRolled(true,false);await wait(500);check(island.dataset.motionSurface==='fold','fold mode');check(!document.querySelector('.fold-melody'),'no folded music effect');
   const eye=document.querySelector('.roll-peek i');check(getComputedStyle(eye).animationName==='companion-fold-dance','fold retains the eye dance while playing');
   for(let i=0;i<6;i++){setRolled(i%2===0,false);await wait(45);}setRolled(false,false);await wait(500);check(island.dataset.motionSurface==='face','rapid unroll');
   VanotchEffects.update({status:'connected',playing:false});await wait(20);check(island.classList.contains('motion-caught'),'stop reaction');await wait(1250);check(!island.classList.contains('motion-caught'),'settle cleanup');
   state.settings.character='grumpy';render();VanotchEffects.update({status:'connected',playing:true});await wait(150);check(PoniiGroove.status.phase==='playing','grumpy choreography preserved');
   state.settings.motion='minimal';render();await wait(100);check(island.dataset.motionSurface==='rest'&&PoniiGroove.status.animations===0,'minimal motion respected');
   state.settings.motion='normal';render();setRolled(true,false);await wait(100);island.classList.add('ui-hidden');await wait(50);check(island.dataset.motionSurface==='rest','hidden suspends motion');island.classList.remove('ui-hidden');
   state.settings.musicEffects=false;render();await wait(50);check(island.dataset.motionMood==='idle','music opt out');
   state.settings.musicEffects=true;render();return 'PASS idle/music/fold, stable bounds, rapid folding, stop recovery, grumpy, minimal, hidden, opt out';
  });
  const folder=path.resolve(root,'../../outputs/Ponii-Motion');fs.mkdirSync(folder,{recursive:true});
  for(const mode of ['face','fold']){await page.evaluate(mode=>{state.settings.character='curious';render();setOpen(false);setRolled(mode==='fold',false);VanotchEffects.update({status:'connected',playing:true});},mode);await page.waitForTimeout(550);await page.locator('#notch-stage').screenshot({path:path.join(folder,mode+'.png')});}
  assert.deepEqual(errors,[]);console.log(result);
 } finally {await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
