// Obsidian API에 의존하지 않는 추천 로직 (node로 바로 테스트 가능)

export interface Item {
	label: string;
	insert: string;
	cursor: number; // 삽입한 문자열 안에서 커서가 갈 위치
}

export interface Options {
	minChars: number;
	disabled: string[];
	customWords: Record<string, string>;
	suggestInComments: boolean;
}

export const DEFAULT_OPTIONS: Options = { minChars: 2, disabled: [], customWords: {}, suggestInComments: false };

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

export const LANGUAGES = ['js', 'jsx', 'ts', 'tsx', 'html', 'css', 'scss', 'python', 'bash', 'sql', 'java', 'kotlin', 'c'];

const TYPES = words(
	'string number boolean unknown any void never null undefined object symbol bigint Record Array Promise Partial Required Readonly Pick Omit Map Set Date'
);
// 값 자리에서는 쓸 수 없는 타입 이름 (TS 예약어 목록에도 들어 있다)
const TYPE_ONLY = new Set(words('string number boolean any never unknown void'));
const PSEUDO_CLASSES = words(
	'hover focus focus-visible focus-within active visited disabled enabled checked first-child last-child first-of-type last-of-type nth-child() not() has() is() root empty'
);
const PSEUDO_ELEMENTS = words('before after placeholder selection marker first-line first-letter');

export interface Block {
	lang: string;
	/** 블록 안에서 커서 줄보다 앞에 있는 줄들 (인용 기호 제거) */
	lines: string[];
	/** 커서 줄에서 콜아웃/인용 기호가 차지하는 글자 수 */
	offset: number;
}

/** 앞의 > 기호를 max개까지 떼어낸다 */
function unquote(line: string, max = Infinity) {
	let depth = 0;
	let text = line;
	while (depth < max) {
		const m = text.match(/^ {0,3}> ?/);
		if (!m) break;
		text = text.slice(m[0].length);
		depth++;
	}
	return { depth, text };
}

/** cursorLine이 코드블록 안이면 블록 정보를, 아니면 null을 돌려준다 */
export function findBlock(getLine: (n: number) => string, cursorLine: number): Block | null {
	let fence: { mark: string; depth: number; lang: string } | null = null;
	let lines: string[] = [];
	for (let i = 0; i <= cursorLine; i++) {
		const raw = getLine(i);
		// 인용/콜아웃을 벗어나면 그 안의 블록도 끝난다
		if (fence && unquote(raw, fence.depth).depth < fence.depth) fence = null;

		if (i === cursorLine) {
			if (!fence) return null;
			const { text } = unquote(raw, fence.depth);
			return { lang: fence.lang, lines, offset: raw.length - text.length };
		}

		const { depth, text } = unquote(raw, fence ? fence.depth : Infinity);
		// '- ```js' 처럼 리스트 기호 뒤에서 여는 블록 (닫는 줄에는 기호가 없다)
		const source: string = fence ? text : text.replace(/^\s*(?:(?:[-*+]|\d+[.)])\s+(?:\[.\]\s+)?)+/, '');
		const m: RegExpMatchArray | null = source.match(/^\s*(`{3,}|~{3,})\s*(.*)$/);
		const mark = m?.[1];
		const info = (m?.[2] ?? '').trim();
		if (!fence) {
			if (mark) {
				const name = (info.split(/\s+/)[0] ?? '').toLowerCase();
				fence = { mark, depth, lang: ALIASES[name] ?? name };
				lines = [];
			}
		} else if (mark && mark.startsWith(fence.mark) && info === '') {
			fence = null;
		} else {
			lines.push(text);
		}
	}
	return null;
}

const C_STYLE = ['js', 'jsx', 'ts', 'tsx', 'java', 'kotlin', 'c', 'scss'];

/** 커서가 주석 안인지 확인하고, 주석과 문자열 내용을 지운 코드를 만든다 */
export function scan(lang: string, code: string): { inComment: boolean; clean: string } {
	const line = C_STYLE.includes(lang) ? '//' : lang === 'python' || lang === 'bash' ? '#' : lang === 'sql' ? '--' : '';
	const block: [string, string] | null =
		lang === 'html' ? ['<!--', '-->'] : C_STYLE.includes(lang) || lang === 'css' || lang === 'sql' ? ['/*', '*/'] : null;

	let clean = '';
	let end = ''; // 열려 있는 주석이나 문자열을 닫는 표시
	let comment = false;
	for (let i = 0; i < code.length; i++) {
		const ch = code.charAt(i);
		if (end) {
			if (!comment && ch === '\\') {
				i++;
			} else if (code.startsWith(end, i)) {
				i += end.length - 1;
				if (!comment) clean += end;
				end = '';
				comment = false;
			} else if (ch === '\n') {
				clean += ch;
				// 따옴표 하나짜리 문자열은 줄이 끝나면 닫힌 것으로 본다
				if (end === '"' || end === "'") end = '';
			}
		} else if (block && code.startsWith(block[0], i)) {
			end = block[1];
			comment = true;
			i += block[0].length - 1;
		} else if (line && code.startsWith(line, i) && (lang !== 'bash' || i === 0 || /\s/.test(code.charAt(i - 1)))) {
			end = '\n';
			comment = true;
		} else if (lang !== 'html' && (ch === '"' || ch === "'" || ch === '`')) {
			end = ch;
			clean += ch;
		} else {
			clean += ch;
		}
	}
	return { inComment: comment, clean };
}

/** 아직 닫히지 않은 괄호 중 가장 안쪽 것 */
function openBracket(code: string): { char: string; index: number } | null {
	const stack: { char: string; index: number }[] = [];
	for (let i = 0; i < code.length; i++) {
		const char = code.charAt(i);
		if ('([{'.includes(char)) stack.push({ char, index: i });
		else if (')]}'.includes(char)) stack.pop();
	}
	return stack.pop() ?? null;
}

/** ')' 로 끝나는 코드가 함수 선언부인지 확인한다. 삼항 연산자의 f() : 는 아니다 */
function isSignature(code: string): boolean {
	// 지금 닫는 ')'와 짝이 되는 '(' 를 찾는다
	const open = openBracket(code);
	if (open?.char !== '(') return false;
	const before = code.slice(0, open.index);
	return /(?:\bfunction\b\s*\*?\s*[\w$]*|=|[(,]|(?:^|[{};\n])\s*(?:(?:public|private|protected|static|async)\s+)*(?!(?:if|while|for|switch)\b)[\w$]+\??)\s*(?:async\s*)?(?:<[^()]*>)?\s*$/.test(
		before
	);
}

/** ':' 뒤가 타입 자리인지 판단한다. 객체, case, 삼항 연산자는 제외 */
function isTypePosition(code: string): boolean {
	// ': string | nu' 처럼 앞에 이어진 유니온 타입은 걷어낸다
	const head = code.replace(/[A-Za-z]\w*$/, '').replace(/(?:[\w.<>[\]]+\s*\|\s*)+$/, '');
	if (!/:\s*$/.test(head)) return false;
	if (/\b(?:const|let|var)\s+[\w$]+\s*:\s*$/.test(head)) return true;
	if (/\b(?:const|let|var)\s+(?:\{[^{}=]*\}|\[[^\]=]*\])\s*:\s*$/.test(head)) return true;
	const returns = head.match(/\)\s*:\s*$/);
	if (returns) return isSignature(head.slice(0, returns.index));

	const open = openBracket(head);
	if (!open) return false;
	if (open.char === '(') {
		return /[(,]\s*(?:(?:\.\.\.)?[\w$]+\??|\{[^(){}]*\}|\[[^\]]*\])\s*:\s*$/.test(head);
	}
	if (open.char === '[') {
		const owner = head.slice(0, open.index);
		return /:\s*$/.test(owner) && isTypePosition(owner);
	}
	if (open.char === '{') {
		const owner = head.slice(0, open.index);
		// const a: { , as { , useState<{ 처럼 타입 자리에 바로 쓴 객체 타입
		const inline = /(?:<|\bas|(?<!\|)\||(?<!&)&)\s*$/.test(owner) || (/:\s*$/.test(owner) && isTypePosition(owner));
		return (
			(inline || /(?:\binterface\s[^{};=]*|\bclass\s[^{};=]*|\btype\s+\w+[^{};=]*=\s*)$/.test(owner)) &&
			/(?:^|[{;,\n])\s*(?:(?:public|private|protected|readonly|static)\s+)*[\w$]+[?!]?\s*:\s*$/.test(head)
		);
	}
	return false;
}

const plain = (k: string): Item => ({ label: k, insert: k, cursor: k.length });

function pseudoMatch(before: string, code: string): Match | null {
	const m = before.match(/(::?)([a-z-]*)$/);
	if (!m) return null;
	const colons = m[1] ?? '';
	const typed = m[2] ?? '';

	const head = code.slice(0, code.length - typed.length - colons.length);
	const segment = head.split(/[{};]/).pop() ?? '';
	// @media (max-width: 처럼 괄호 안이면 제외
	if (segment.split('(').length > segment.split(')').length) return null;
	const selector = segment.trim();
	const last = selector.split(/[\s,>+~]+/).pop() ?? '';
	const topLevel = openBracket(head)?.char !== '{';
	const isSelector =
		selector === '' ||
		(topLevel && !/^[$@]/.test(selector)) ||
		/[.#&[\]*)]/.test(last) ||
		TAGS.includes(last.replace(/:.*$/, ''));
	if (!isSelector) return null;

	const fn = (name: string, prefix: string, label: string): Item => {
		const insert = prefix + name;
		return { label: label + name, insert, cursor: name.endsWith('()') ? insert.length - 1 : insert.length };
	};
	const items = [
		...(colons === ':' ? PSEUDO_CLASSES.filter((k) => k.startsWith(typed)).map((k) => fn(k, '', ':')) : []),
		// ':' 하나만 친 상태에서 가상 요소를 고르면 ':'를 하나 더 넣는다
		...PSEUDO_ELEMENTS.filter((k) => k.startsWith(typed)).map((k) => fn(k, colons === ':' ? ':' : '', '::')),
	].filter((item) => item.insert !== typed);
	return items.length ? { from: before.length - typed.length, items } : null;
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

export function getMatch(
	lang: string,
	before: string,
	after: string,
	options: Options = DEFAULT_OPTIONS,
	previous: string[] = []
): Match | null {
	if (options.disabled.includes(lang)) return null;
	const { inComment, clean } = scan(lang, [...previous, before].join('\n'));
	if (inComment && !options.suggestInComments) return null;

	if (lang === 'html') {
		const doctype = before.match(/<!([A-Za-z]*)$/);
		if (doctype && 'doctype'.startsWith((doctype[1] ?? '').toLowerCase())) {
			const insert = '<!DOCTYPE html>';
			const items = [{ label: insert, insert, cursor: insert.length }];
			return { from: before.length - doctype[0].length, items: after.startsWith('>') ? [] : items };
		}
	}
	if (!inComment && (lang === 'css' || lang === 'scss')) {
		const pseudo = pseudoMatch(before, clean);
		if (pseudo) return pseudo;
	}
	if (!inComment && (lang === 'ts' || lang === 'tsx')) {
		const typed = before.match(/[A-Za-z]\w*$/)?.[0];
		if (typed && isTypePosition(clean)) {
			const items = TYPES.filter((k) => k.startsWith(typed) && k !== typed).map(plain);
			return items.length ? { from: before.length - typed.length, items } : null;
		}
	}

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

	const custom = words(options.customWords[lang] ?? '').filter(Boolean);
	const list = [...new Set([...(KEYWORDS[lang] ?? []), ...custom.flatMap((w) => w.split(/[\s,]+/)).filter(Boolean)])];
	if (!list.length) return null;
	const isStyle = lang === 'css' || lang === 'scss';
	const pattern = isStyle
		? /@?[A-Za-z][A-Za-z-]*$|@$/
		: lang === 'c'
			? /#?[A-Za-z_]\w*$/
			: /[A-Za-z_$][\w$]*$/;
	const word = before.match(pattern)?.[0];
	if (!word || word.length < options.minChars) return null;
	// obj.con 같은 속성 접근에는 띄우지 않는다
	if (!isStyle && before.charAt(before.length - word.length - 1) === '.') return null;

	// SQL은 대소문자 구분 없이 찾고, 전부 소문자로 쳤으면 소문자로 넣는다
	const sql = lang === 'sql';
	const lower = sql && word === word.toLowerCase();
	// 여기까지 왔는데 ':' 뒤라면 타입 자리가 아니다 (case, 객체, 삼항 연산자)
	const valueAfterColon = (lang === 'ts' || lang === 'tsx') && /:\s*[A-Za-z_$][\w$]*$/.test(clean);
	const items = list
		.filter((k) => !(valueAfterColon && TYPE_ONLY.has(k)))
		.map((k) => (lower ? k.toLowerCase() : k))
		.filter((k) =>
			sql ? k.toUpperCase().startsWith(word.toUpperCase()) && k.toUpperCase() !== word.toUpperCase() : k.startsWith(word) && k !== word
		)
		.map((k) => ({ label: k, insert: k, cursor: k.length }));
	return items.length ? { from: before.length - word.length, items } : null;
}

/** 문서와 커서 위치를 받아 추천을 돌려준다. from은 실제 줄의 위치 */
export function complete(
	getLine: (n: number) => string,
	line: number,
	ch: number,
	options: Options = DEFAULT_OPTIONS
): Match | null {
	const block = findBlock(getLine, line);
	if (!block || ch < block.offset) return null;
	const text = getLine(line);
	const match = getMatch(block.lang, text.slice(block.offset, ch), text.slice(ch), options, block.lines);
	return match && match.items.length ? { from: match.from + block.offset, items: match.items } : null;
}
