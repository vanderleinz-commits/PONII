const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const framework = path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET/Framework64/v4.0.30319');
const contracts = process.env.WINDOWS_CONTRACTS;
if (!contracts || !fs.existsSync(path.join(contracts, 'Windows.winmd'))) throw new Error('Set WINDOWS_CONTRACTS to Microsoft.Windows.SDK.Contracts 10.0.19041.1 ref/netstandard2.0.');
const gac = path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET/assembly/GAC_MSIL');
const refs = ['System.Runtime', 'System.Threading.Tasks'].map(name => {
  const dir = path.join(gac, name);
  const version = fs.readdirSync(dir)[0];
  return '/r:' + path.join(dir, version, name + '.dll');
});
fs.mkdirSync(path.join(root, 'native/bin'), { recursive: true });
execFileSync(path.join(framework, 'csc.exe'), ['/nologo', '/optimize+', '/platform:x64',
  '/out:' + path.join(root, 'native/bin/Vanotch.SpotifyBridge.exe'),
  '/r:' + path.join(framework, 'System.Runtime.WindowsRuntime.dll'),
  '/r:' + path.join(framework, 'System.Runtime.InteropServices.WindowsRuntime.dll'), '/r:System.Web.Extensions.dll', '/r:System.Windows.Forms.dll',
  ...refs, ...fs.readdirSync(contracts).filter(f => /\.winmd$/i.test(f)).map(f => '/r:' + path.join(contracts, f)),
  path.join(root, 'native/MediaCache.cs'), path.join(root, 'native/SpotifyBridge.cs')], { stdio: 'inherit', windowsHide: true });
console.log('Spotify bridge built.');
