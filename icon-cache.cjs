class IconCache {
  constructor(limit=32,maxBytes=2*1024*1024){this.limit=limit;this.maxBytes=maxBytes;this.entries=new Map();this.bytes=0;}
  get size(){return this.entries.size;}
  has(key){return this.entries.has(key);}
  get(key){const entry=this.entries.get(key);if(!entry)return;this.entries.delete(key);this.entries.set(key,entry);return entry.promise;}
  delete(key){const entry=this.entries.get(key);if(entry){this.bytes-=entry.bytes;this.entries.delete(key);}}
  trim(){while(this.entries.size>this.limit||this.bytes>this.maxBytes)this.delete(this.entries.keys().next().value);}
  set(key,promise){this.delete(key);const entry={promise,bytes:0};this.entries.set(key,entry);this.trim();Promise.resolve(promise).then(value=>{if(this.entries.get(key)!==entry)return;entry.bytes=typeof value==='string'?value.length*2:0;this.bytes+=entry.bytes;this.trim();},()=>{if(this.entries.get(key)===entry)this.delete(key);});}
}
module.exports={IconCache};
