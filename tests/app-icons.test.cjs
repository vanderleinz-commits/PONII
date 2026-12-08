const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {iconSource}=require('../app-icons.cjs');
test('shortcut icons preserve custom resource index and fall back to target',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'vanotch-icons-'));
 try{const icon=path.join(dir,'icons.dll'),target=path.join(dir,'app.exe');fs.writeFileSync(icon,'');fs.writeFileSync(target,'');
 assert.deepEqual(iconSource('app.lnk',{readShortcutLink:()=>({icon,iconIndex:4,target})}),{path:icon,index:4});
 assert.deepEqual(iconSource('app.lnk',{readShortcutLink:()=>({icon:path.join(dir,'missing'),target})}),{path:target,index:0});
 const url=path.join(dir,'app.url');fs.writeFileSync(url,`[InternetShortcut]\nIconFile=${icon}\nIconIndex=2`);assert.deepEqual(iconSource(url,{}),{path:icon,index:2});
 assert.deepEqual(iconSource('broken.lnk',{readShortcutLink(){throw Error();}}),{path:'broken.lnk',index:0});
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
