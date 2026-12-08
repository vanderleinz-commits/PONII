const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
fs.mkdirSync(path.join(root, 'native/bin'), { recursive: true });
execFileSync(path.join(process.env.WINDIR || 'C:/Windows', 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'), ['/nologo', '/optimize+', '/platform:x64', '/r:System.Management.dll', '/r:System.Web.Extensions.dll', '/r:System.Core.dll', '/out:' + path.join(root, 'native/bin/Vanotch.DeviceBridge.exe'), path.join(root, 'native/DeviceBridge.cs')], { stdio: 'inherit', windowsHide: true });
