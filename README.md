# Code Block Autocomplete

**Keyword and tag autocomplete inside fenced code blocks in Obsidian.** Write code snippets in your notes without typing every word.

![Demo](assets/demo.gif)

## Features

### Keyword completion
Type two or more letters (configurable) and press `Tab`.

![Keyword completion](assets/keywords.png)

### Built-in object members
Type a dot after a built-in object to see its members.

- **JavaScript, TypeScript:** `window`, `document`, `console`, `localStorage`, `sessionStorage`, `location`, `history`, `navigator`, `Math`, `JSON`, `Object`, `Array`, `Promise`, `Number`, `String`, `Date`, `Symbol`, `Reflect`, `Intl`, `URL`, `process`, and `React` in `jsx` and `tsx`
- **Python:** `os`, `os.path`, `sys`, `json`, `re`, `math`, `random`
- **Java:** `System`, `System.out`, `System.err`, `Math`, `String`, `Integer`, `Optional`, `List`, `Map`, `Set`, `Arrays`, `Collectors`

![Member completion](assets/members.png)

### Tag completion with auto closing
In `html`, `jsx` and `tsx`, type `<` and a letter. The closing tag is added for you, and the cursor lands between the tags. In `jsx` and `tsx`, `Fragment`, `Suspense` and `StrictMode` work too.

![Tag completion](assets/tags.png)

### Smart SQL casing
Type `sel` to get `select`, or `SEL` to get `SELECT`.

![SQL completion](assets/sql.png)

### TypeScript type suggestions
In `ts` and `tsx`, type a letter after `:` in a type annotation to get types such as `string` or `number`.

![TypeScript type suggestions](assets/types.png)

### CSS pseudo-class suggestions
In `css` and `scss`, type `:` after a selector to get `hover`, `focus`, `::before` and more.

![CSS pseudo-class suggestions](assets/pseudo.png)

### Stays out of your way
Works inside callouts and quotes, and stays quiet inside comments and strings by default.

## Settings

- **Accept with enter:** turn off to accept only with `Tab` or click.
- **Characters before suggesting:** 1, 2 (default) or 3.
- **Suggest inside comments:** off by default.
- **Suggest inside strings:** off by default. Code inside `${ }` always gets suggestions.
- **Languages:** turn each language on or off and add your own words.

## Supported languages

| Language | Fence names | Keywords | Tags |
|---|---|---|---|
| JavaScript | `js`, `javascript` | ✅ | |
| TypeScript | `ts`, `typescript` | ✅ | |
| React | `jsx`, `tsx` | ✅ (with hooks and React APIs) | ✅ |
| HTML | `html` | | ✅ |
| CSS / SCSS | `css`, `scss` | ✅ | |
| Python | `python`, `py` | ✅ | |
| Shell | `bash`, `sh`, `shell`, `zsh` | ✅ | |
| SQL | `sql` | ✅ | |
| Java | `java` | ✅ | |
| Kotlin | `kotlin`, `kt` | ✅ | |
| C | `c` | ✅ | |

## Usage

1. Start a code block with a language name, for example ` ```js `.
2. Type inside the block.
3. Choose a suggestion with the arrow keys, then press `Tab` or `Enter`, or click it.

## Installation

1. Open **Settings → Community plugins → Browse**.
2. Search for **Code Block Autocomplete**.
3. Select **Install**, then **Enable**.

## Privacy

No network requests and no data collection. The plugin reads only the note you are editing.
 
## Feedback and contributing

Bug reports, feature requests and pull requests are welcome.

- **Found a bug?** [Open an issue](https://github.com/Noma98/code-block-autocomplete/issues/new) and include:
  - Your Obsidian version, operating system and plugin version
  - The code block that causes the problem, including the language name
  - What you expected and what happened
- **Want a keyword or language?** [Search existing issues](https://github.com/Noma98/code-block-autocomplete/issues) first, then open a new one with a few example words.


## License

Copyright (C) 2026 Noma

Licensed under [GPL-3.0](LICENSE).
