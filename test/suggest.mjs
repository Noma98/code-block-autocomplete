import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';

const out = await build({ entryPoints: ['src/suggest.ts'], bundle: true, format: 'esm', write: false });
const { complete, DEFAULT_OPTIONS } = await import('data:text/javascript,' + encodeURIComponent(out.outputFiles[0].text));

/** '|'를 커서로 보고 추천 결과를 구한다 */
function run(fence, code, options = {}) {
	const doc = ('```' + fence + '\n' + code).split('\n');
	const line = doc.findIndex((l) => l.includes('|') && !l.endsWith('||'));
	const ch = doc[line].lastIndexOf('|');
	doc[line] = doc[line].slice(0, ch) + doc[line].slice(ch + 1);
	return complete((n) => doc[n], line, ch, { ...DEFAULT_OPTIONS, ...options });
}
const labels = (...args) => run(...args)?.items.map((i) => i.label) ?? [];
const first = (...args) => run(...args)?.items[0];
const none = (...args) => assert.deepEqual(labels(...args), [], args.join(' / '));
const has = (name, ...args) => assert.ok(labels(...args).includes(name), `${name}: ${args.join(' / ')}`);

test('keywords for every language', () => {
	for (const [fence, typed, want] of [
		['js', 'con', 'const'], ['javascript', 'con', 'const'], ['jsx', 'useS', 'useState'], ['ts', 'interf', 'interface'],
		['typescript', 'interf', 'interface'], ['tsx', 'useE', 'useEffect'], ['css', 'just', 'justify-content'],
		['scss', '@mix', '@mixin'], ['python', 'lamb', 'lambda'], ['py', 'lamb', 'lambda'], ['bash', 'ec', 'echo'],
		['sh', 'ec', 'echo'], ['shell', 'ec', 'echo'], ['zsh', 'ec', 'echo'], ['sql', 'sel', 'select'],
		['sql', 'SEL', 'SELECT'], ['java', 'impl', 'implements'], ['kotlin', 'comp', 'companion'],
		['kt', 'comp', 'companion'], ['c', '#inc', '#include'],
	]) has(want, fence, typed + '|');
});

test('built-in names and members', () => {
	has('Array', 'js', 'Arr|');
	has('log', 'js', 'console.|');
	has('floor', 'tsx', 'Math.fl|');
	none('js', 'obj.con|');
	none('js', 'a.console.|');
});

test('only inside code blocks', () => {
	none('js', '```\ncon|');
	none('unknown', 'con|');
});

test('callouts and quotes', () => {
	const doc = ['> [!note]', '> ```js', '> con'];
	assert.equal(complete((n) => doc[n], 2, 5).from, 2);
	const nested = ['> > ```html', '> > <di'];
	assert.equal(complete((n) => nested[n], 1, 7).from, 5);
	const left = ['> ```js', '> a', 'con'];
	assert.equal(complete((n) => left[n], 2, 3), null);
});

test('minimum characters', () => {
	none('js', 'c|');
	has('const', 'js', 'c|', { minChars: 1 });
	none('js', 'co|', { minChars: 3 });
});

test('disabled languages and custom words', () => {
	none('js', 'con|', { disabled: ['js'] });
	has('myHelper', 'js', 'myH|', { customWords: { js: 'myHelper, other' } });
	has('echo', 'sh', 'ec|', { disabled: ['js'] });
});

test('no suggestions in comments', () => {
	for (const [fence, code] of [
		['js', '// con|'], ['js', '/*\n con|'], ['python', '# pri|'], ['bash', '# ec|'], ['sql', '-- sel|'],
		['html', '<!-- <di|'], ['css', '/* col|'], ['java', 'int a; // ret|'], ['ts', 'let a; // con|'],
	]) none(fence, code);
	has('const', 'js', 'a("http://x"); con|');
	has('const', 'js', '/* a */ con|');
	has('echo', 'bash', 'echo ${#a}; ec|');
});

test('tags', () => {
	assert.deepEqual(first('html', '<di|'), { label: '<div>', insert: 'div></div>', cursor: 4 });
	assert.equal(first('html', '<di| class="a">').insert, 'div');
	assert.equal(first('jsx', '<img|').insert, 'img />');
	assert.equal(first('html', '<br|').insert, 'br>');
	none('tsx', 'useState<st|');
});

test('doctype', () => {
	for (const typed of ['<!|', '<!d|', '<!DOC|']) assert.equal(first('html', typed).insert, '<!DOCTYPE html>');
	assert.equal(run('html', '<!d|').from, 0);
	none('jsx', '<!d|');
});

test('typescript types after a colon', () => {
	for (const code of [
		'const a: s|', 'let a: string | n|', 'function f(a: s|', 'function f(a: string, b: n|', 'const f = (x?: b|',
		'function f(): v|', 'function f({ a }: s|', 'interface User {\n  name: s|', 'type A = {\n  id: n|',
		'class A {\n  private id: n|',
	]) assert.ok(labels('ts', code).some((l) => ['string', 'number', 'boolean', 'void'].includes(l)), code);
	has('string', 'tsx', 'const a: s|');
	for (const code of ['const o = { a: s|', 'f({ a: 1, b: s|', 'case 1: s|', 'x ? f() : s|', 'const s = "a: s|'])
		assert.ok(!labels('ts', code).includes('string'), code);
});

test('css pseudo classes and elements', () => {
	for (const code of ['.btn:|', 'a:ho|', '.a {\n  &:|', 'ul li:|', '.a {\n  .b:|', '#x:|'])
		has(code.includes('ho') ? ':hover' : ':focus', 'scss', code);
	has(':hover', 'css', '.btn:|');
	for (const code of ['.a {\n  background:|', '.a { color: r|', '@media (max-width:|', '.a {\n  margin:|', '$gap:|'])
		assert.ok(!labels('scss', code).some((l) => l.startsWith(':')), code);
	assert.equal(first('css', 'a:bef|').insert, ':before');
	assert.equal(first('css', 'a::bef|').insert, 'before');
	const nth = first('css', 'li:nth|');
	assert.equal(nth.cursor, nth.insert.length - 1);
});

test('ternary colon is not a type position', () => {
	for (const code of [
		'const a = x ? y : s|', 'x ? f() : s|', 'f(x ? y : s|', 'const a = x ?\n  y\n  : s|',
		'const a = x ? f()\n  : s|', 'const o = x ? (y) : s|', 'return ok ? "a" : s|',
	]) assert.ok(!labels('ts', code).includes('string'), code);
});

test('return types', () => {
	for (const code of [
		'function f(a?: string): v|', 'const f = (a?: number): v|', 'const f = async (): v|',
		'class A {\n  run(a?: string): v|', 'list.map((x): v|', 'function f<T>(a: T = x ?? y): v|',
	]) has('void', 'ts', code);
});

test('suggestions in comments can be turned on', () => {
	const on = { suggestInComments: true };
	has('const', 'js', '// con|', on);
	has('const', 'js', '/*\n con|', on);
	has('print', 'python', '# pri|', on);
	none('js', '// con|');
	assert.ok(!labels('ts', 'const a: // s|', on).includes('string'));
});
