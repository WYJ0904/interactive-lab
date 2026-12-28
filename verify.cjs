const { readFileSync, existsSync, readdirSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const assert = require('node:assert/strict');
const labs = readdirSync(__dirname).filter(key => existsSync(path.join(__dirname, key, 'index.html')));
assert.equal(labs.length, 11);
for (const key of labs) {
  const root = path.join(__dirname, key);
  const multi = existsSync(path.join(root, 'rebuild.cjs'));
  const cwd = multi ? root : path.join(root, 'web');
  const expected = readFileSync(path.join(root, 'index.html'));
  const script = multi ? 'rebuild.cjs' : existsSync(path.join(cwd, 'build.mjs')) ? 'build.mjs' : 'build.cjs';
  execFileSync(process.execPath, [script], {cwd});
  const built = readFileSync(path.join(root, multi ? 'dist' : 'web', 'index.html'));
  assert.ok(expected.equals(built), key + ': rebuilt HTML differs from the released page');
  if (multi) {
    for (const entry of ['pc/game.js','mobile/surface.js']) {
      assert.ok(readFileSync(path.join(root, entry)).equals(readFileSync(path.join(root, 'dist', entry))), key + ': ' + entry);
    }
  }
  console.log(key + ' OK');
}
