// Obsidian API에 의존하지 않는 추천 로직 (node로 바로 테스트 가능)

export interface Item {
	label: string;
	insert: string;
	cursor: number; // 삽입한 문자열 안에서 커서가 갈 위치
}

export interface Match {
	from: number; // 현재 줄에서 바꿀 시작 위치
	items: Item[];
}

const words = (s: string) => s.split(' ');

const JS = words(
	'async await break case catch class const continue default delete else export extends false finally for from function if import instanceof let new null return static super switch this throw true try typeof undefined var void while yield console document window Promise Array Object Number String Boolean Math JSON Date Map Set Error RegExp Symbol'
);
const TS = [
	...JS,
	...words('abstract any boolean declare enum implements interface keyof namespace never number private protected public readonly string type unknown'),
];
const HOOKS = words('useState useEffect useRef useMemo useCallback useContext useReducer');
const CSS = words(
	'align-items animation background background-color border border-radius bottom box-shadow box-sizing color cursor display flex flex-direction flex-wrap font-family font-size font-weight gap grid grid-template-columns height justify-content left line-height margin max-width min-height opacity overflow padding position right text-align text-decoration top transform transition width z-index absolute relative fixed sticky block inline-block none center space-between column @media @keyframes @import'
);
const PYTHON = words(
	'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield self print len range str int float bool list dict set tuple enumerate zip map filter sorted sum min max abs open input type isinstance super'
);
const BASH = words(
	'if then else elif fi for while until do done case esac function in select return exit export local readonly unset source alias echo printf read cd pwd ls mkdir rm cp mv cat grep sed awk find xargs chmod chown curl sudo kill trap shift test'
);
const SQL = words(
	'SELECT FROM WHERE INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE ALTER DROP INDEX VIEW JOIN INNER LEFT RIGHT FULL OUTER ON GROUP ORDER BY HAVING LIMIT OFFSET UNION ALL DISTINCT AS AND OR NOT NULL IS IN LIKE BETWEEN EXISTS CASE WHEN THEN ELSE END COUNT SUM AVG MIN MAX PRIMARY KEY FOREIGN REFERENCES DEFAULT UNIQUE CONSTRAINT ASC DESC WITH BEGIN COMMIT ROLLBACK VARCHAR INTEGER BOOLEAN TIMESTAMP'
);
const JAVA = words(
	'abstract assert boolean break byte case catch char class continue default do double else enum extends false final finally float for if implements import instanceof int interface long native new null package private protected public record return short static super switch synchronized this throw throws transient true try var void volatile while String System Integer List ArrayList Map HashMap Optional Override'
);
const KOTLIN = words(
	'abstract as break by class companion const constructor continue data do else enum false final finally for fun if import in init inline interface internal is lateinit null object open operator out override package private protected public return sealed super suspend this throw true try typealias val var when where while String Int Long Boolean Double Unit List Map println listOf mapOf mutableListOf'
);
const C = words(
	'auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while #include #define #ifdef #ifndef #endif NULL printf scanf malloc calloc realloc free memcpy memset strlen strcmp strcpy size_t'
);
const SCSS = [...CSS, ...words('@mixin @include @use @forward @extend @function @return @if @else @each @for @while')];
const TAGS = words(
	'a article aside audio b body br button canvas div em footer form h1 h2 h3 h4 h5 h6 head header hr html i iframe img input label li link main meta nav ol option p pre script section select small span strong style svg table tbody td textarea th thead title tr ul video'
);
const VOID_TAGS = new Set(words('br hr img input link meta'));

const ALIASES: Record<string, string> = {
	javascript: 'js',
	typescript: 'ts',
	py: 'python',
	sh: 'bash',
	shell: 'bash',
	zsh: 'bash',
	kt: 'kotlin',
};
const KEYWORDS: Record<string, string[]> = {
	js: JS,
	jsx: [...JS, ...HOOKS],
	ts: TS,
	tsx: [...TS, ...HOOKS],
	css: CSS,
	scss: SCSS,
	python: PYTHON,
	bash: BASH,
	sql: SQL,
	java: JAVA,
	kotlin: KOTLIN,
	c: C,
};
// 이름이 고정된 내장 객체의 멤버 (console, document는 실행 환경 객체)
const MEMBERS: Record<string, string> = {
	console: 'log error warn info table dir group groupEnd time timeEnd',
	Math: 'abs ceil floor round trunc max min pow sqrt random sign PI',
	JSON: 'parse stringify',
	Object: 'keys values entries assign freeze fromEntries create hasOwn',
	Array: 'from isArray of',
	Promise: 'all allSettled any race resolve reject',
	Number: 'isInteger isNaN isFinite parseInt parseFloat MAX_SAFE_INTEGER',
	String: 'fromCharCode raw',
	Date: 'now parse UTC',
	document: 'getElementById querySelector querySelectorAll createElement addEventListener body head title',
};
const JS_LANGS = new Set(['js', 'jsx', 'ts', 'tsx']);

const TAG_LANGS = new Set(['html', 'jsx', 'tsx']);

/** cursorLine이 코드블록 안이면 언어를, 아니면 null을 돌려준다 */
export function findLanguage(getLine: (n: number) => string, cursorLine: number): string | null {
	let fence: string | null = null;
	let lang = '';
	for (let i = 0; i < cursorLine; i++) {
		const m = getLine(i).match(/^\s*(`{3,}|~{3,})\s*(.*)$/);
		const mark = m?.[1];
		if (!mark) continue;
		const info = (m[2] ?? '').trim();
		if (fence === null) {
			fence = mark;
			lang = (info.split(/\s+/)[0] ?? '').toLowerCase();
		} else if (mark.startsWith(fence) && info === '') {
			fence = null;
		}
	}
	// 지금 줄이 닫는 ``` 인 경우 등은 단어 패턴에 걸리지 않는다
	return fence === null ? null : (ALIASES[lang] ?? lang);
}

function tagItem(name: string, after: string, jsx: boolean): Item {
	const label = `<${name}>`;
	// 이미 있는 태그의 이름만 고치는 중이면 이름만 넣는다
	if (/^(\s*\/?>|\s+[^<]*>)/.test(after)) {
		return { label, insert: name, cursor: name.length };
	}
	if (VOID_TAGS.has(name)) {
		const insert = jsx ? `${name} />` : `${name}>`;
		return { label, insert, cursor: insert.length };
	}
	return { label, insert: `${name}></${name}>`, cursor: name.length + 1 };
}

export function getMatch(lang: string, before: string, after: string): Match | null {
	if (TAG_LANGS.has(lang)) {
		const tag = before.match(/<([A-Za-z][A-Za-z0-9]*)$/);
		if (tag) {
			const prev = before.charAt(before.length - tag[0].length - 1);
			// jsx/tsx에서 a<b, useState<string> 은 태그가 아니다
			if (lang !== 'html' && /[\w$)\]]/.test(prev)) return null;
			const typed = tag[1] ?? '';
			const items = TAGS.filter((t) => t.startsWith(typed.toLowerCase()))
				.sort((a, b) => Number(b === typed) - Number(a === typed))
				.map((t) => tagItem(t, after, lang !== 'html'));
			return items.length ? { from: before.length - typed.length, items } : null;
		}
	}

	if (JS_LANGS.has(lang)) {
		// a.console.lo 처럼 다른 객체의 속성인 경우는 제외
		const member = before.match(/(?<![\w$.])([A-Za-z_$][\w$]*)\.([\w$]*)$/);
		const object = member?.[1] ?? '';
		if (member && Object.prototype.hasOwnProperty.call(MEMBERS, object)) {
			const typed = member[2] ?? '';
			const items = words(MEMBERS[object] ?? '')
				.filter((k) => k.startsWith(typed) && k !== typed)
				.map((k) => ({ label: k, insert: k, cursor: k.length }));
			return items.length ? { from: before.length - typed.length, items } : null;
		}
	}

	const list = KEYWORDS[lang];
	if (!list) return null;
	const isStyle = lang === 'css' || lang === 'scss';
	const pattern = isStyle
		? /@?[A-Za-z][A-Za-z-]*$|@$/
		: lang === 'c'
			? /#?[A-Za-z_]\w*$/
			: /[A-Za-z_$][\w$]*$/;
	const word = before.match(pattern)?.[0];
	if (!word || word.length < 2) return null;
	// obj.con 같은 속성 접근에는 띄우지 않는다
	if (!isStyle && before.charAt(before.length - word.length - 1) === '.') return null;

	// SQL은 대소문자 구분 없이 찾고, 전부 소문자로 쳤으면 소문자로 넣는다
	const sql = lang === 'sql';
	const lower = sql && word === word.toLowerCase();
	const items = list
		.map((k) => (lower ? k.toLowerCase() : k))
		.filter((k) =>
			sql ? k.toUpperCase().startsWith(word.toUpperCase()) && k.toUpperCase() !== word.toUpperCase() : k.startsWith(word) && k !== word
		)
		.map((k) => ({ label: k, insert: k, cursor: k.length }));
	return items.length ? { from: before.length - word.length, items } : null;
}
