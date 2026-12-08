const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const lyricKey = track => track && typeof track.title === 'string' && track.title.trim() ? crypto.createHash('sha256').update(JSON.stringify([track.title.trim(), String(track.artist || '').trim(), String(track.album || '').trim()])).digest('hex') : null;
const localExecutable = filename => { try { return typeof filename === 'string' && /^[a-z]:[\\/]/i.test(filename) && !filename.includes('\0') && /\.exe$/i.test(filename) && fs.existsSync(filename) && fs.statSync(filename).isFile(); } catch { return false; } };
const localApp = filename => { try { return typeof filename === 'string' && /^[a-z]:[\\/]/i.test(filename) && !filename.includes('\0') && /\.(exe|lnk|url|appref-ms)$/i.test(filename) && fs.statSync(filename).isFile(); } catch { return false; } };
class ExtrasStore {
  constructor(directory) { this.directory = directory; this.filename = path.join(directory, 'fast-apps.json'); this.apps = []; try { const data = JSON.parse(fs.readFileSync(this.filename,'utf8')); this.apps = Array.isArray(data) ? data.filter(a => a && typeof a.id === 'string' && typeof a.path === 'string' && typeof a.name === 'string').slice(0,5) : []; } catch {} }
  save() { fs.mkdirSync(this.directory,{recursive:true}); fs.writeFileSync(this.filename+'.tmp',JSON.stringify(this.apps,null,2)); fs.renameSync(this.filename+'.tmp',this.filename); }
  add(filename, shell) {
    const launch = filename, name = path.basename(filename, path.extname(filename));
    // Let Windows resolve the selected shortcut, including its working directory,
    // arguments, application identity and game launcher protocol.
    if (!localApp(launch)) throw new Error('Pilih aplikasi atau pintasan Windows (.exe, .lnk, .url).');
    if (this.apps.some(a => a.path.toLowerCase() === launch.toLowerCase())) return;
    if (this.apps.length >= 5) throw new Error('Maksimal 5 aplikasi. Hapus satu pintasan terlebih dahulu.');
    this.apps.push({id:crypto.randomUUID(), name:name.slice(0,80), path:launch}); this.save();
  }
  remove(id) { this.apps = this.apps.filter(a => a.id !== id); this.save(); }
  async list(app,icons) { return Promise.all(this.apps.map(async a => ({ id:a.id, name:a.name, available:localApp(a.path), icon:icons?await icons.get(a.path):await app.getFileIcon(a.path,{size:'large'}).then(i=>i.toDataURL()).catch(()=>'' ) }))); }
  async launch(id, shell) { const a = this.apps.find(a=>a.id===id); if (!a || !localApp(a.path)) throw new Error('Aplikasi berpindah atau tidak ditemukan. Tambahkan ulang pintasannya.'); const error = await shell.openPath(a.path); if (error) throw new Error('Windows belum dapat membuka pintasan ini. Pilih ulang dari Desktop atau Start Menu.'); return true; }
  lyrics(track) { const key = lyricKey(track); if (!key) return ''; try { const text = fs.readFileSync(path.join(this.directory,'lyrics',key+'.txt'),'utf8'); return text.slice(0,200000); } catch { return ''; } }
  setLyrics(track,text) { const key = lyricKey(track); if (!key || typeof text !== 'string' || Buffer.byteLength(text)>300000) throw new Error('Berkas lirik terlalu besar atau lagu belum tersedia.'); const dir = path.join(this.directory,'lyrics'); fs.mkdirSync(dir,{recursive:true}); const file = path.join(dir,key+'.txt'); fs.writeFileSync(file+'.tmp', text); fs.renameSync(file+'.tmp',file); }
}
module.exports = { ExtrasStore, lyricKey, localExecutable, localApp };
