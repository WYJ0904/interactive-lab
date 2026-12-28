const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const files = require('./platform-files.json');
const template = process.argv[2];
if (!template) throw Error('Usage: node import-platform.cjs PATH_TO_AUTHORIZED_TEMPLATE');
const pending = [];
for (const [name, {sha256, to}] of Object.entries(files)) {
  const bytes = fs.readFileSync(path.join(template, name));
  const hash = data => createHash('sha256').update(data).digest('hex');
  if (hash(bytes) !== sha256) throw Error('Unexpected template version: ' + name);
  for (const folder of to) {
    const target = path.resolve(__dirname, folder, name);
    if (!target.startsWith(__dirname + path.sep)) throw Error('Invalid target: ' + folder);
    if (!fs.existsSync(target)) pending.push({target, bytes});
    else if (hash(fs.readFileSync(target)) !== sha256) throw Error('Local changes: ' + target);
  }
}
for (const {target, bytes} of pending) {
  fs.mkdirSync(path.dirname(target), {recursive: true});
  fs.writeFileSync(target, bytes, {flag: 'wx'});
}
console.log('Imported ' + pending.length + ' files from the local template.');
