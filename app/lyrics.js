(function(root,factory){ if(typeof module==='object' && module.exports) module.exports=factory(); else root.VanotchLyricCore=factory(); })(globalThis,function(){
  function parse(text) {
    const lines=[]; let offset=Number(text.match(/\[offset:([+-]?\d+)\]/i)?.[1] || 0);
    for (const line of text.replace(/^\uFEFF/,'').split(/\r?\n/)) {
      const stamps=[...line.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
      const words=line.replace(/\[[^\]]*\]/g,'').trim();
      for(const m of stamps) if(Number(m[2])<60) lines.push({at:Math.max(0,(Number(m[1])*60+Number(m[2]))*1000+Number((m[3]||'0').padEnd(3,'0'))+offset),text:words});
    }
    return {synced:lines.length>0, lines:lines.length ? lines.sort((a,b)=>a.at-b.at) : text.split(/\r?\n/).map(text=>({at:0,text})).filter(l=>l.text.trim())};
  }
  function index(lines, position) { let found=-1; for(let i=0;i<lines.length;i++){ if(lines[i].at>position) break; found=i; } return found; }
  return {parse,index};
});
