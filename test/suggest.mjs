import assert from 'node:assert';
import { build } from 'esbuild';

const out = await build({ entryPoints: ['src/suggest.ts'], bundle: true, format: 'esm', write: false });
const { findLanguage, getMatch } = await import('data:text/javascript,' + encodeURIComponent(out.outputFiles[0].text));
const lang = (doc, n) => findLanguage((i) => doc[i], n);

assert.equal(lang(['```jsx', ''], 1), 'jsx');
assert.equal(lang(['```js', '```', ''], 2), null);
assert.equal(lang(['````md', '```', ''], 2), 'md');
assert.equal(getMatch('js', 'con', '').items[0].label, 'const');
assert.equal(getMatch('css', '  just', '').items[0].label, 'justify-content');
assert.equal(getMatch('html', '<di', '').items[0].insert, 'div></div>');
assert.equal(getMatch('html', '<di', ' class="a">').items[0].insert, 'div');
assert.equal(getMatch('jsx', '<img', '').items[0].insert, 'img />');
assert.equal(getMatch('tsx', 'useState<st', ''), null);
assert.equal(getMatch('js', 'obj.con', ''), null);
console.log('all tests passed');
