const { test } = require('node:test');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
test('Native metadata recovery survives transient blanks and missed notifications', { skip: process.platform !== 'win32' }, () => {
  const directory = fs.mkdtempSync(path.resolve(__dirname, '../../media-cache-test-'));
  const compiler = path.join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET/Framework64/v4.0.30319/csc.exe');
  const executable = path.join(directory, 'MediaCacheTests.exe');
  execFileSync(compiler, ['/nologo', '/out:' + executable, path.resolve(__dirname, '../native/MediaCache.cs'), path.join(__dirname, 'MediaCacheTests.cs')], { windowsHide: true });
  const output = execFileSync(executable, { windowsHide: true, encoding: 'utf8' });
  if (!output.startsWith('PASS:')) throw new Error('Native metadata recovery failed');
});
