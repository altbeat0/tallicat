// The cat and the app share one stylesheet, so a name used by both would animate the wrong thing.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const names = (text) => new Set([...text.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].replace(/\$\{[^}]*\}/g, ' ').split(/\s+/)).filter((x) => /^[a-z][\w-]*$/i.test(x)));

test('the cat and the app never share a class name', () => {
  const html = read('index.html'), cat = names(read('scenes.js') + html.slice(html.indexOf('<div id="cat"'), html.indexOf('<nav id="tabs"')));
  const app = names(read('app.js') + html.slice(html.indexOf('<nav id="tabs"')));
  assert.deepEqual([...cat].filter((x) => app.has(x)), []);
});

test('no two animations share a name', () => {
  const all = [...read('styles.css').matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]);
  assert.deepEqual(all.filter((x, i) => all.indexOf(x) !== i), []);
});
