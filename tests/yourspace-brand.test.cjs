const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),os=require('node:os'),S=require('../startup.cjs'),P=require('../app/profile.js');
test('startup targets the current executable and ignores adjacent legacy launchers',t=>{
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'your-space-startup-'));
  t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
  const current=path.join(directory,'Current release','Ponii.exe');
  fs.mkdirSync(path.dirname(current));
  for(const location of [directory,path.dirname(current)])for(const name of ['Ponii.exe','Your Space.exe','Vanotch.exe'])fs.writeFileSync(path.join(location,name),'unused legacy executable fixture');
  const entry=S.options(current);
  assert.equal(entry.path,current);
  assert.deepEqual(entry.args,['--startup']);
  const legacyRuntime=path.join(directory,'runtime','electron.exe');
  assert.equal(S.options(legacyRuntime).path,legacyRuntime,'legacy runtime also stays its own entry instead of searching nearby');
});
test('Ponii default identity preserves explicit custom names and grapheme initials',()=>{assert.equal(P.name(''),'Ponii');assert.equal(P.initial(''),'P');assert.equal(P.name('Your Space'),'Your Space');assert.equal(P.initial('Your Space'),'Y');assert.equal(P.name('  Pongo  '),'Pongo');assert.equal(P.initial('éka Satu'),'É');assert.equal(P.initial('🎨 Art'),'🎨');assert.equal(P.name('\u0000'), 'Ponii');});
