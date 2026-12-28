# Code Block Autocomplete

**Keyword and tag autocomplete inside fenced code blocks in Obsidian.** Write code snippets in your notes without typing every word.

![Demo](assets/demo.gif)

## Features

### Keyword completion
Type two or more letters and press `Tab`(or `Enter`, or click it).

![Keyword completion](assets/keywords.png)

### Built-in object members
In JavaScript and TypeScript, type a dot after `console`, `Math`, `JSON`, `Object`, `Array`, `Promise`, `Number`, `String`, `Date` or `document`.

![Member completion](assets/members.png)

### Tag completion with auto closing
In `html`, `jsx` and `tsx`, type `<` and a letter. The closing tag is added for you, and the cursor lands between the tags.

![Tag completion](assets/tags.png)

### Smart SQL casing
Type `sel` to get `select`, or `SEL` to get `SELECT`.

![SQL completion](assets/sql.png)

## Supported languages

| Language | Fence names | Keywords | Tags |
|---|---|---|---|
| JavaScript | `js`, `javascript` | ✅ | |
| TypeScript | `ts`, `typescript` | ✅ | |
| React | `jsx`, `tsx` | ✅ (with hooks) | ✅ |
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

## Good to know

- Suggestions come from built-in word lists. Your own variables and types are not suggested.
- Suggestions can appear inside comments and strings.
- Tag attributes are not suggested.
- Code blocks inside quotes or callouts are not detected.
- `<style>` and `<script>` inside `html` blocks get no keyword suggestions.

## Feedback

Missing a keyword or a language? Please open an issue.

## License

Copyright (C) 2026 Noma

Licensed under [GPL-3.0](LICENSE).
