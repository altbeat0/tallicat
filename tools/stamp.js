// Gives sw.js a new version whenever the app's files change, so phones pick up the update.
// Run: node tools/stamp.js        Check only: node tools/stamp.js --check
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..'), sw = path.join(root, 'sw.js');
const text = fs.readFileSync(sw, 'utf8');
const files = eval(text.match(/const FILES = (\[.*?\]);/s)[1]).filter((f) => f !== './');
const h = crypto.createHash('sha256').update(text.replace(/const VERSION = '.*?'/, ''));
files.forEach((f) => h.update(f).update(fs.readFileSync(path.join(root, f))));
const v = h.digest('hex').slice(0, 10), next = text.replace(/const VERSION = '.*?'/, `const VERSION = '${v}'`);
if (process.argv.includes('--check')) { if (next !== text) { console.error('Run: node tools/stamp.js'); process.exit(1); } }
else { fs.writeFileSync(sw, next); console.log('version', v); }
