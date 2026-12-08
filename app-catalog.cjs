const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
async function scanCatalog(roots){
  const entries=new Map();
  async function visit(directory,source,depth){
    let files;try{files=await fs.promises.readdir(directory,{withFileTypes:true});}catch{return;}
    for(const f of files){
      const filename=path.join(directory,f.name);
      if(f.isDirectory() && !f.isSymbolicLink() && depth>0)await visit(filename,source,depth-1);
      if(f.isFile() && /\.(lnk|exe|url|appref-ms)$/i.test(f.name) && entries.size<600){const id=crypto.createHash('sha256').update(filename.toLowerCase()).digest('hex');entries.set(id,{id,name:path.basename(f.name,path.extname(f.name)),path:filename,source});}
    }
  }
  for(const root of roots)if(root.path)await visit(root.path,root.source,root.depth??0);
  return [...entries.values()].sort((a,b)=>a.name.localeCompare(b.name,'id'));
}
module.exports={scanCatalog};
