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
	suggestInStrings: boolean;
}

export const DEFAULT_OPTIONS: Options = {
	minChars: 2,
	disabled: [],
	customWords: {},
	suggestInComments: false,
	suggestInStrings: false,
};

export interface Match {
	from: number; // 현재 줄에서 바꿀 시작 위치
	items: Item[];
}

const words = (s: string) => s.split(' ');
const unique = (list: string[]) => [...new Set(list)];

const JS = words(
	'async await break case catch class const continue default delete else export extends false finally for from function if import instanceof let new null return static super switch this throw true try typeof undefined var void while yield console document window Promise Array Object Number String Boolean Math JSON Date Map Set Error RegExp Symbol debugger NaN Infinity require module exports fetch setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame queueMicrotask structuredClone parseInt parseFloat isNaN encodeURIComponent decodeURIComponent alert localStorage sessionStorage location navigator history globalThis process URL URLSearchParams FormData Headers Request Response AbortController WebSocket Event CustomEvent IntersectionObserver MutationObserver ResizeObserver WeakMap WeakSet Proxy Reflect Intl BigInt TypeError RangeError'
);
// 값 자리에서는 쓸 수 없는 타입
const PRIMITIVE_TYPES = 'string number boolean any never unknown void object symbol bigint';
const UTILITY_TYPES =
	'Record Partial Required Readonly Pick Omit ReturnType Parameters Awaited NonNullable Exclude Extract InstanceType ReadonlyArray';
const REACT_TYPES = words('ReactNode ReactElement CSSProperties ComponentProps PropsWithChildren');
const DOM_TYPES = 'HTMLElement HTMLInputElement Element Event MouseEvent KeyboardEvent';
const TS = [
	...JS,
	...words('abstract any boolean declare enum implements interface keyof namespace never number private protected public readonly string type unknown'),
	...words('satisfies infer asserts override'),
	...words(`${PRIMITIVE_TYPES} ${UTILITY_TYPES} ${DOM_TYPES}`),
];
const HOOKS =
	'useState useEffect useRef useMemo useCallback useContext useReducer useLayoutEffect useId useTransition useDeferredValue useImperativeHandle useSyncExternalStore useActionState useOptimistic';
const REACT_COMPONENTS = words('Fragment Suspense StrictMode');
const REACT_API = 'memo lazy forwardRef createContext';
const REACT = [...words(`${HOOKS} React ${REACT_API} createPortal createRoot`), ...REACT_COMPONENTS];
const CSS_PROPERTIES = words(
	'align-items animation background background-color border border-radius bottom box-shadow box-sizing color cursor display flex flex-direction flex-wrap font-family font-size font-weight gap grid grid-template-columns height justify-content left line-height margin max-width min-height opacity overflow padding position right text-align text-decoration top transform transition width z-index ' +
		'min-width max-height inset aspect-ratio object-fit float clear visibility align-self align-content justify-items justify-self place-items place-content order flex-grow flex-shrink flex-basis row-gap column-gap grid-template-rows grid-template-areas grid-column grid-row grid-area ' +
		'margin-top margin-right margin-bottom margin-left margin-inline padding-top padding-right padding-bottom padding-left padding-inline border-top border-right border-bottom border-left border-color border-width border-style border-collapse outline outline-offset ' +
		'letter-spacing word-break overflow-wrap white-space text-transform text-overflow text-shadow font-style vertical-align list-style ' +
		'background-image background-size background-position background-repeat filter backdrop-filter clip-path transform-origin transition-duration animation-name animation-duration animation-delay ' +
		'pointer-events user-select overflow-x overflow-y scroll-behavior content will-change appearance accent-color'
);
const CSS_VALUES = words(
	'absolute relative fixed sticky block inline-block none center space-between column ' +
		'auto inherit initial unset solid dashed transparent hidden pointer nowrap wrap space-around space-evenly flex-start flex-end inline-flex ' +
		'var() calc() clamp() minmax() repeat() rgba() linear-gradient() translate() scale() rotate()'
);
const CSS = [
	...CSS_PROPERTIES,
	...CSS_VALUES,
	...words('@media @keyframes @import @font-face @supports @layer @container @property'),
];
const PYTHON = words(
	'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield self print len range str int float bool list dict set tuple enumerate zip map filter sorted sum min max abs open input type isinstance super match case any all reversed round repr iter next getattr setattr hasattr callable bytes frozenset object property staticmethod classmethod Exception ValueError TypeError KeyError IndexError AttributeError RuntimeError FileNotFoundError StopIteration __init__ __str__ __repr__ __len__ __name__ __main__'
);
const BASH = words(
	'if then else elif fi for while until do done case esac function in select return exit export local readonly unset source alias echo printf read cd pwd ls mkdir rm cp mv cat grep sed awk find xargs chmod chown curl sudo kill trap shift test break continue declare set eval exec getopts wait let head tail sort uniq wc cut tee touch diff basename dirname mktemp sleep date which env df du tar gzip ssh scp rsync wget systemctl git npm docker make python3'
);
const SQL = words(
	'SELECT FROM WHERE INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE ALTER DROP INDEX VIEW JOIN INNER LEFT RIGHT FULL OUTER ON GROUP ORDER BY HAVING LIMIT OFFSET UNION ALL DISTINCT AS AND OR NOT NULL IS IN LIKE BETWEEN EXISTS CASE WHEN THEN ELSE END COUNT SUM AVG MIN MAX PRIMARY KEY FOREIGN REFERENCES DEFAULT UNIQUE CONSTRAINT ASC DESC WITH BEGIN COMMIT ROLLBACK VARCHAR INTEGER BOOLEAN TIMESTAMP ADD COLUMN REPLACE TRUNCATE CASCADE CHECK CROSS USING INTERSECT EXCEPT RETURNING RECURSIVE EXPLAIN GRANT REVOKE TRIGGER FUNCTION PROCEDURE DATABASE SCHEMA OVER PARTITION ROW_NUMBER RANK DENSE_RANK LAG LEAD COALESCE NULLIF CAST CONCAT SUBSTRING TRIM UPPER LOWER LENGTH ROUND NOW EXTRACT CURRENT_DATE CURRENT_TIMESTAMP TEXT CHAR DECIMAL NUMERIC BIGINT SMALLINT FLOAT DATE TIME JSON JSONB UUID SERIAL'
);
const JAVA = words(
	'abstract assert boolean break byte case catch char class continue default do double else enum extends false final finally float for if implements import instanceof int interface long native new null package private protected public record return short static super switch synchronized this throw throws transient true try var void volatile while String System Integer List ArrayList Map HashMap Optional Override sealed permits yield Object Math Long Double Character StringBuilder Scanner Set HashSet LinkedList Queue Deque ArrayDeque PriorityQueue TreeMap Arrays Collections Collectors Stream Objects Thread Runnable CompletableFuture LocalDate LocalDateTime Exception RuntimeException IllegalArgumentException Deprecated FunctionalInterface SuppressWarnings'
);
const KOTLIN = words(
	'abstract as break by class companion const constructor continue data do else enum false final finally for fun if import in init inline interface internal is lateinit null object open operator out override package private protected public return sealed super suspend this throw true try typealias val var when where while String Int Long Boolean Double Unit List Map println listOf mapOf mutableListOf annotation reified inner infix tailrec vararg crossinline noinline expect actual Any Nothing Float Char Byte Array Set MutableList MutableMap MutableSet Pair Sequence let run with apply also lazy require check error repeat setOf arrayOf emptyList mutableMapOf mutableSetOf buildList launch async delay withContext runBlocking coroutineScope Flow'
);
const C = words(
	'auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while #include #define #ifdef #ifndef #endif NULL printf scanf malloc calloc realloc free memcpy memset strlen strcmp strcpy size_t #if #elif #else #undef #pragma bool true false int8_t int32_t int64_t uint8_t uint32_t uint64_t FILE EOF stdin stdout stderr fprintf sprintf snprintf fopen fclose fgets fputs fread fwrite getchar putchar puts strncpy strncmp strcat strchr strstr strtok memmove memcmp atoi strtol qsort exit assert'
);
const SCSS = [...CSS, ...words('@mixin @include @use @forward @extend @function @return @if @else @each @for @while @debug @warn @error map-get() lighten() darken()')];
const TAGS = words(
	'a article aside audio b body br button canvas div em footer form h1 h2 h3 h4 h5 h6 head header hr html i iframe img input label li link main meta nav ol option p pre script section select small span strong style svg table tbody td textarea th thead title tr ul video figure figcaption details summary dialog template slot address blockquote noscript fieldset legend optgroup datalist output progress meter code kbd mark time abbr cite del ins sub sup tfoot caption colgroup col dl dt dd picture source track embed object area base wbr path circle rect line polyline polygon g defs use'
);
const VOID_TAGS = new Set(words('br hr img input link meta source track col embed wbr area base'));

const ALIASES: Record<string, string> = {
	javascript: 'js',
	typescript: 'ts',
	py: 'python',
	sh: 'bash',
	shell: 'bash',
	zsh: 'bash',
	kt: 'kotlin',
};
export const KEYWORDS: Record<string, string[]> = {
	js: JS,
	jsx: [...JS, ...REACT],
	ts: TS,
	tsx: [...TS, ...REACT, ...REACT_TYPES],
	css: CSS,
	scss: SCSS,
	python: PYTHON,
	bash: BASH,
	sql: SQL,
	java: JAVA,
	kotlin: KOTLIN,
	c: C,
};
// 이름이 고정된 내장 객체의 멤버. 키는 'System.out' 처럼 점을 포함할 수 있다
const JS_MEMBERS: Record<string, string> = {
	console: 'log error warn info table dir group groupEnd time timeEnd debug trace assert count clear groupCollapsed',
	Math: 'abs ceil floor round trunc max min pow sqrt random sign PI cbrt hypot log log2 log10 exp sin cos tan atan2 E',
	JSON: 'parse stringify',
	Object:
		'keys values entries assign freeze fromEntries create hasOwn defineProperty getPrototypeOf setPrototypeOf getOwnPropertyNames isFrozen seal is groupBy',
	Array: 'from isArray of fromAsync',
	Promise: 'all allSettled any race resolve reject withResolvers',
	Number: 'isInteger isNaN isFinite parseInt parseFloat MAX_SAFE_INTEGER isSafeInteger MIN_SAFE_INTEGER EPSILON',
	String: 'fromCharCode raw',
	Date: 'now parse UTC',
	Symbol: 'iterator asyncIterator for hasInstance toStringTag',
	Reflect: 'get set has ownKeys apply construct defineProperty deleteProperty',
	Intl: 'NumberFormat DateTimeFormat RelativeTimeFormat Collator PluralRules ListFormat',
	URL: 'createObjectURL revokeObjectURL canParse',
	window:
		'addEventListener removeEventListener dispatchEvent setTimeout setInterval requestAnimationFrame fetch alert confirm open close scrollTo scrollBy innerWidth innerHeight scrollX scrollY devicePixelRatio matchMedia getComputedStyle location history navigator document localStorage sessionStorage',
	document:
		'getElementById querySelector querySelectorAll createElement addEventListener body head title removeEventListener getElementsByClassName getElementsByTagName createTextNode createDocumentFragment documentElement activeElement cookie readyState visibilityState',
	localStorage: 'getItem setItem removeItem clear key length',
	sessionStorage: 'getItem setItem removeItem clear key length',
	location: 'href pathname search hash host hostname origin protocol reload assign replace',
	history: 'pushState replaceState back forward go state',
	navigator: 'clipboard userAgent language languages onLine geolocation serviceWorker mediaDevices share',
	'navigator.clipboard': 'writeText readText',
	process: 'env argv exit cwd platform nextTick stdin stdout',
};
const REACT_MEMBERS = { ...JS_MEMBERS, React: `${HOOKS} ${REACT_API} ${REACT_COMPONENTS.join(' ')}` };
export const MEMBERS: Record<string, Record<string, string>> = {
	js: JS_MEMBERS,
	jsx: REACT_MEMBERS,
	ts: JS_MEMBERS,
	tsx: { ...REACT_MEMBERS, React: `${REACT_MEMBERS.React} ${REACT_TYPES.join(' ')}` },
	python: {
		os: 'path getcwd listdir makedirs environ remove',
		'os.path': 'join exists dirname basename abspath isfile isdir splitext',
		sys: 'argv exit path stdin stdout',
		json: 'loads dumps load dump',
		re: 'match search findall sub compile split',
		math: 'sqrt ceil floor pi gcd inf',
		random: 'randint choice shuffle sample uniform',
	},
	java: {
		System: 'out currentTimeMillis nanoTime getenv exit',
		'System.out': 'println printf print',
		'System.err': 'println printf print',
		Math: 'max min abs pow sqrt random',
		String: 'format valueOf join',
		Integer: 'parseInt valueOf MAX_VALUE MIN_VALUE',
		Optional: 'of ofNullable empty',
		List: 'of copyOf',
		Map: 'of copyOf',
		Set: 'of copyOf',
		Arrays: 'asList sort fill stream toString copyOf',
		Collectors: 'toList toSet toMap groupingBy joining',
	},
};
const JS_LANGS = new Set(['js', 'jsx', 'ts', 'tsx']);

const TAG_LANGS = new Set(['html', 'jsx', 'tsx']);

export const LANGUAGES = ['js', 'jsx', 'ts', 'tsx', 'html', 'css', 'scss', 'python', 'bash', 'sql', 'java', 'kotlin', 'c'];

const TYPES = unique(words(
	`string number boolean unknown any void never null undefined object symbol bigint Record Array Promise Partial Required Readonly Pick Omit Map Set Date ${UTILITY_TYPES} Error RegExp ${DOM_TYPES}`
));
// 값 자리에서는 추천하지 않을 이름 (TS 키워드 목록에도 들어 있다)
const TYPE_ONLY = new Set([...words(`${PRIMITIVE_TYPES} ${UTILITY_TYPES}`), ...REACT_TYPES]);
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

const TRIPLE_QUOTE_LANGS = ['python', 'java', 'kotlin'];
const REGEX_LITERAL = /\/(?![*/])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\//y;

/** code[i]에서 시작하는 따옴표를 돌려준다. 문자열이 아니면 빈 문자열 */
function openQuote(lang: string, code: string, i: number): string {
	const ch = code.charAt(i);
	if (lang === 'html' || !['"', "'", '`'].includes(ch)) return '';
	// 셸의 `명령` 은 문자열이 아니라 코드다
	if (ch === '`' && lang === 'bash') return '';
	// JSX 본문의 don't 같은 아포스트로피
	if (ch === "'" && (lang === 'jsx' || lang === 'tsx') && /\w/.test(code.charAt(i - 1))) return '';
	const triple = ch.repeat(3);
	return ch !== '`' && TRIPLE_QUOTE_LANGS.includes(lang) && code.startsWith(triple, i) ? triple : ch;
}

/** 문자열 안에서 코드를 끼워 넣는 표시. 예: `${ }`, "$( )", f"{ }" */
function interpolation(lang: string, quote: string, prefix: string): [string, string] | null {
	if (JS_LANGS.has(lang)) return quote === '`' ? ['${', '}'] : null;
	if (lang === 'kotlin') return quote.startsWith('"') ? ['${', '}'] : null;
	if (lang === 'bash') return quote === '"' ? ['$(', ')'] : null;
	if (lang === 'python') return /(?:^|\W)(?:f|fr|rf)$/i.test(prefix) ? ['{', '}'] : null;
	return null;
}

interface OpenString {
	quote: string;
	insert: [string, string] | null;
}

/** 커서가 주석이나 문자열 안인지 확인하고, 주석과 문자열 내용을 지운 코드를 만든다 */
export function scan(lang: string, code: string): { inComment: boolean; inString: boolean; clean: string } {
	const line = C_STYLE.includes(lang) ? '//' : lang === 'python' || lang === 'bash' ? '#' : lang === 'sql' ? '--' : '';
	const block: [string, string] | null =
		lang === 'html' ? ['<!--', '-->'] : C_STYLE.includes(lang) || lang === 'css' || lang === 'sql' ? ['/*', '*/'] : null;

	let clean = '';
	let comment = ''; // 열려 있는 주석을 닫는 표시
	let string: OpenString | null = null;
	// 문자열 안에 끼워 넣은 코드를 읽는 동안, 돌아갈 바깥 문자열과 열린 괄호 수
	let outer: { string: OpenString; depth: number }[] = [];
	const multiline = (s: OpenString) => s.quote.length === 3 || (s.quote === '`' && JS_LANGS.has(lang));

	for (let i = 0; i < code.length; i++) {
		const ch = code.charAt(i);
		// 여러 줄을 쓸 수 없는 문자열은 줄이 끝나면 닫힌 것으로 본다
		if (ch === '\n') {
			if (string && !multiline(string)) string = null;
			const broken = outer.findIndex((o) => !multiline(o.string));
			if (broken >= 0) outer = outer.slice(0, broken);
		}

		if (comment) {
			if (code.startsWith(comment, i)) {
				i += comment.length - 1;
				comment = '';
			}
			if (ch === '\n') clean += ch;
			continue;
		}
		if (string) {
			const { quote, insert }: OpenString = string;
			if (ch === '\\' && !(lang === 'bash' && quote === "'")) {
				i++;
			} else if (code.startsWith(quote, i)) {
				i += quote.length - 1;
				clean += quote;
				string = null;
			} else if (insert && lang === 'python' && code.startsWith('{{', i)) {
				i++; // f-string의 {{ 는 글자 { 다
			} else if (insert && code.startsWith(insert[0], i)) {
				i += insert[0].length - 1;
				clean += insert[0];
				outer.push({ string, depth: 0 });
				string = null;
			} else if (ch === '\n') {
				clean += ch;
			}
			continue;
		}

		const top = outer[outer.length - 1];
		const insert = top?.string.insert;
		if (top && insert) {
			if (ch === insert[1] && top.depth === 0) {
				clean += ch;
				string = top.string;
				outer.pop();
				continue;
			}
			if (ch === insert[1]) top.depth--;
			else if (insert[0].endsWith(ch)) top.depth++;
		}

		if (block && code.startsWith(block[0], i)) {
			comment = block[1];
			i += block[0].length - 1;
			continue;
		}
		if (line && code.startsWith(line, i) && (lang !== 'bash' || i === 0 || /\s/.test(code.charAt(i - 1)))) {
			comment = '\n';
			continue;
		}
		// /'/ 같은 정규식 안의 따옴표는 문자열이 아니다
		if (ch === '/' && JS_LANGS.has(lang) && /(?:[(,=:[!&|?]|\breturn)\s*$/.test(clean.slice(-20))) {
			REGEX_LITERAL.lastIndex = i;
			const regex = REGEX_LITERAL.exec(code);
			if (regex) {
				i += regex[0].length - 1;
				clean += '0';
				continue;
			}
		}
		const quote = openQuote(lang, code, i);
		if (quote) {
			string = { quote, insert: interpolation(lang, quote, code.slice(Math.max(0, i - 3), i)) };
			i += quote.length - 1;
			clean += quote;
			continue;
		}
		clean += ch;
	}
	return { inComment: comment !== '', inString: string !== null, clean };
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

/** 'calc()' 처럼 괄호가 붙은 이름은 커서를 괄호 안에 둔다. 괄호가 이미 있으면 이름만 넣는다 */
function wordItem(k: string, after: string): Item {
	if (!k.endsWith('()')) return plain(k);
	const insert = after.startsWith('(') ? k.slice(0, -2) : k;
	return { label: k, insert, cursor: k.length - (insert === k ? 1 : 2) };
}

/** 이 글자 바로 뒤의 단어는 키워드가 아니다 (속성 접근, 옵션, 경로, 색상 코드, 변수 이름 등) */
function isPartOfName(lang: string, head: string): boolean {
	if (/\d$/.test(head)) return true;
	if (lang === 'css' || lang === 'scss') return /[.#$-]$/.test(head);
	if (lang === 'bash') return /[./-]$/.test(head);
	if (lang === 'c') return /(?:\.|->)$|^\s*#\s*include\b/.test(head);
	// 스프레드(...)는 속성 접근이 아니다
	return /\.$/.test(head) && !(JS_LANGS.has(lang) && /\.\.\.$/.test(head));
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
	const { inComment, inString, clean } = scan(lang, [...previous, before].join('\n'));
	if (inComment && !options.suggestInComments) return null;
	if (inString && !options.suggestInStrings) return null;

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
			const types = lang === 'tsx' ? [...TYPES, ...REACT_TYPES] : TYPES;
			const items = types.filter((k) => k.startsWith(typed) && k !== typed).map(plain);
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
			// jsx에서 대문자로 시작하면 컴포넌트다
			const component = lang !== 'html' && /^[A-Z]/.test(typed);
			const items = (component ? REACT_COMPONENTS : TAGS)
				.filter((t) => t.startsWith(component ? typed : typed.toLowerCase()))
				.sort((a, b) => Number(b === typed) - Number(a === typed))
				.map((t) => tagItem(t, after, lang !== 'html'));
			return items.length ? { from: before.length - typed.length, items } : null;
		}
	}

	const members = MEMBERS[lang];
	// a.console.lo 처럼 다른 객체의 속성인 경우는 제외하고, ...Object.va 같은 스프레드는 허용한다
	const member = members && before.match(/(?<![\w$)\]]|(?<!\.\.)\.)((?:[A-Za-z_$][\w$]*\.)+)([\w$]*)$/);
	if (member) {
		const path = (member[1] ?? '').slice(0, -1);
		// window.localStorage. 는 localStorage. 와 같다
		const object = JS_LANGS.has(lang) ? path.replace(/^(?:window|globalThis)\./, '') : path;
		if (Object.prototype.hasOwnProperty.call(members, object)) {
			const typed = member[2] ?? '';
			const names = words(members[object] ?? '');
			// 이미 완성된 이름이면 Enter가 다른 이름으로 바꾸지 않게 한다 (host -> hostname)
			if (names.includes(typed)) return null;
			const items = names.filter((k) => k.startsWith(typed)).map(plain);
			return items.length ? { from: before.length - typed.length, items } : null;
		}
	}

	const custom = words(options.customWords[lang] ?? '').filter(Boolean);
	const isStyle = lang === 'css' || lang === 'scss';
	const pattern = isStyle
		? /@?[A-Za-z][A-Za-z-]*$|@$/
		: lang === 'c'
			? /#?[A-Za-z_]\w*$/
			: /[A-Za-z_$][\w$]*$/;
	const word = before.match(pattern)?.[0];
	if (!word || word.length < options.minChars) return null;
	const head = before.slice(0, before.length - word.length);
	const extra = custom.flatMap((w) => w.split(/[\s,]+/)).filter(Boolean);
	const named = isPartOfName(lang, head);
	if (named && !isStyle) return null;
	// CSS에서는 .btn 처럼 직접 추가한 클래스 이름은 추천한다
	const list = unique([...(named ? [] : (KEYWORDS[lang] ?? [])), ...extra]);
	// 줄이 단어로 끝나는 언어에서는 완성된 단어를 Enter가 바꾸지 않게 한다 (fi -> find, NULL -> NULLIF)
	if (lang === 'bash' && list.includes(word)) return null;
	if (lang === 'sql' && list.some((k) => k.toUpperCase() === word.toUpperCase())) return null;
	// 'cursor: po' 처럼 값 자리에서는 속성 이름보다 값을 먼저 보여준다
	if (isStyle && /[\w-]\s*:[^;{}]*$/.test(clean)) {
		list.sort((a, b) => Number(CSS_VALUES.includes(b)) - Number(CSS_VALUES.includes(a)));
	}

	// SQL은 대소문자 구분 없이 찾고, 전부 소문자로 쳤으면 소문자로 넣는다
	const sql = lang === 'sql';
	const lower = sql && word === word.toLowerCase();
	// 여기까지 왔는데 ':' 뒤라면 타입 자리가 아니다 (case, 객체, 삼항 연산자)
	const valueAfterColon = (lang === 'ts' || lang === 'tsx') && /:\s*[A-Za-z_$][\w$]*$/.test(clean);
	const items = list
		.filter((k) => !(valueAfterColon && TYPE_ONLY.has(k)))
		.map((k) => (lower ? k.toLowerCase() : k))
		.filter((k) =>
			sql ? k.toUpperCase().startsWith(word.toUpperCase()) : k.startsWith(word) && k !== word
		)
		.map((k) => wordItem(k, after));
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
