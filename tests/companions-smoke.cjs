const {_electron:electron}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');const root=path.resolve(__dirname,'..'),data=fs.mkdtempSync(path.resolve(root,'../companions-test-')),shots=path.resolve(root,'../../outputs/Vanotch-Pratinjau/1.9.0');fs.mkdirSync(shots,{recursive:true});let app;
(async()=>{const exe=process.env.VANOTCH_EXECUTABLE;app=await electron.launch({executablePath:exe||require('electron'),args:[...(exe?[]:[root]),'--test-mode','--data-dir='+data]});const page=await app.firstWindow(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.waitForFunction(()=>typeof ready!=='undefined'&&ready);await app.evaluate(({app})=>{app.__vanotchTestMusic.stop();app.__vanotchTestDevices.stop();});
await page.locator('#capsule').click({position:{x:60,y:28}});if(await page.locator('.character-option').count()===0)await page.locator('#settings-toggle').click();assert.equal(await page.locator('.character-option').count(),13);
for(const key of ['momo','pixel','luma']){
 await page.locator('[data-action=character][data-value='+key+']').click();assert.equal(await page.evaluate(()=>state.settings.character),key);assert.equal(await page.locator('#welcome-character-choice option[value='+key+']').count(),1);
 await page.locator('#collapse-button').click();await page.mouse.move(0,250);await page.waitForTimeout(300);assert.equal(await page.locator('#capsule-face .react-gaze').count(),1);assert.equal(await page.locator('#capsule-face .react-mouth').count(),1);
 await page.locator('#notch-stage').screenshot({path:path.join(shots,key+'.png')});
 await page.locator('#capsule').hover({position:{x:60,y:28}});await page.waitForTimeout(850);assert.equal(await page.evaluate(()=>open),false);
 for(const reaction of ['play','pause','connect','disconnect','task']){await page.evaluate(reaction=>{delete document.querySelector('#island').dataset.reaction;window.VanotchLife.react(reaction);},reaction);assert.equal(await page.locator('#island').getAttribute('data-reaction'),reaction);}
 await page.locator('#mouth-button').click();assert.equal(await page.evaluate(()=>rolled),true);const detail=key==='momo'?'.momo-ear':key==='pixel'?'.pixel-antenna':'.luma-star';assert.equal(await page.locator('#capsule-face '+detail).first().evaluate(el=>getComputedStyle(el).animationPlayState),'paused');await page.locator('#unroll-button').click();assert.equal(await page.evaluate(()=>open),false);
 await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('#capsule-face '+detail).first().evaluate(el=>getComputedStyle(el).animationName),'none');await page.emulateMedia({reducedMotion:'no-preference'});
 await page.locator('#capsule').click({position:{x:60,y:28}});if(await page.locator('.character-option').count()===0)await page.locator('#settings-toggle').click();
 // Let the task expression expire before checking the next character's lower-priority events.

 await page.waitForTimeout(7100);
}
assert.deepEqual(errors,[]);await app.close();app=null;const saved=JSON.parse(fs.readFileSync(path.join(data,'vanotch.json'),'utf8'));assert.equal(saved.settings.character,'luma');console.log('PASS three companions: gallery, startup choices, reactive face parts, click-only, rolling, reduced motion and saved selection');})().catch(async e=>{console.error(e);if(app)await app.close();process.exitCode=1;});


