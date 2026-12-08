const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
class FileTray {
  constructor(directory) {
    this.filename = path.join(directory, 'file-tray.json');
    this.entries = [];
    try { this.entries = JSON.parse(fs.readFileSync(this.filename, 'utf8')).filter(e => e && typeof e.id === 'string' && typeof e.path === 'string' && path.isAbsolute(e.path)).slice(0, 50); } catch {}
  }
  list() { return this.entries.map(e => ({ id: e.id, name: path.basename(e.path), path: e.path, missing: !fs.existsSync(e.path) })); }
  save() { fs.mkdirSync(path.dirname(this.filename), { recursive: true }); fs.writeFileSync(this.filename + '.tmp', JSON.stringify(this.entries)); fs.renameSync(this.filename + '.tmp', this.filename); }
  add(paths) {
    if (!Array.isArray(paths) || paths.length > 50) throw Error('Tambahkan maksimal 50 file sekaligus.');
    let added = 0;
    for (const name of paths) {
      if (typeof name !== 'string' || name.includes('\0') || !path.isAbsolute(name) || /^\\\\/.test(name)) continue;
      const filename = path.resolve(name);
      try {
        if (!fs.statSync(filename).isFile() || this.entries.some(e => e.path.toLowerCase() === filename.toLowerCase())) continue;
      } catch { continue; }
      if (this.entries.length >= 50) break;
      this.entries.unshift({ id: randomUUID(), path: filename }); added++;
    }
    if (added) this.save();
    return { entries: this.list(), added };
  }
  remove(id) { this.entries = this.entries.filter(e => e.id !== id); this.save(); return this.list(); }
  resolve(id) { const e = this.entries.find(e => e.id === id); if (!e || !fs.existsSync(e.path)) throw Error('File sudah dipindah atau tidak tersedia.'); return e.path; }
}
function installFileTray({ app, ipcMain, dialog, shell, getWindow, nativeImage }) {
  const store = new FileTray(app.getPath('userData')); let picking = false;
  const check = e => { if (e.sender !== getWindow()?.webContents) throw Error('Akses ditolak.'); };
  ipcMain.handle('file-tray-list', e => { check(e); return store.list(); });
  ipcMain.handle('file-tray-add', (e, paths) => { check(e); return store.add(paths); });
  ipcMain.handle('file-tray-pick', async (e, stageOnly) => {
    check(e); if (picking) return { entries: store.list(), added: 0 }; picking = true;
    try { const result = await dialog.showOpenDialog(getWindow(), { title: 'Masukkan file ke keranjang', properties: ['openFile', 'multiSelections'] }); if(stageOnly===true) return {files:result.canceled?[]:result.filePaths.slice(0,50).filter(p=>fs.existsSync(p)&&fs.statSync(p).isFile()).map(p=>({path:p,name:path.basename(p)}))}; return result.canceled ? { entries: store.list(), added: 0 } : store.add(result.filePaths.slice(0, 50)); }
    finally { picking=false;const win=getWindow();if(win&&!win.isDestroyed()&&win.isVisible())win.focus(); }
  });
  ipcMain.handle('file-tray-remove', (e, id) => { check(e); return store.remove(id); });
  ipcMain.handle('file-tray-open', async (e, id) => { check(e); try { const error = await shell.openPath(store.resolve(id)); return { error: error ? 'File belum bisa dibuka.' : '' }; } catch (error) { return { error: error.message }; } });
  ipcMain.handle('file-tray-reveal', (e, id) => { check(e); try { shell.showItemInFolder(store.resolve(id)); return { error: '' }; } catch (error) { return { error: error.message }; } });
  ipcMain.on('file-tray-drag', (e, id) => { check(e); try { e.sender.startDrag({ file: store.resolve(id), icon: nativeImage.createFromPath(path.join(__dirname, 'app/icon.png')).resize({ width: 32, height: 32 }) }); } catch {} });
  return { holdingPanel: () => picking };
}
module.exports = { FileTray, installFileTray };
