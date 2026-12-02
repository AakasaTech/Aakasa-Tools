/** A `# Section Name` heading line, or a KEY=VALUE variable. */
export type EnvEntry =
  | {
      kind: 'variable';
      key: string;
      value: string;
      /** Optional inline comment written after the value (`KEY=value # comment`). */
      comment?: string;
      /** In .env.example, keep this row's real value instead of blanking it (for non-secret defaults like PORT=3000). */
      keepInExample?: boolean;
    }
  | { kind: 'section'; title: string };

/** What a stripped value becomes in .env.example: nothing (`KEY=`) or `your_key_here`. */
export type ExampleStyle = 'empty' | 'placeholder';

export interface BuildOptions {
  exampleStyle?: ExampleStyle;
}

export const VALID_ENV_KEY = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function isValidEnvKey(key: string): boolean {
  return VALID_ENV_KEY.test(key);
}

/** Letters, digits and these punctuation marks are safe to leave unquoted — even in a POSIX shell. */
const SAFE_BARE_VALUE = /^[\p{L}\p{N}_.,:/@%+=-]+$/u;

/**
 * Formats a value for a .env file, quoting only when needed:
 *
 *  - empty value                      -> `` (written as `KEY=`)
 *  - letters/digits/_ . , : / @ % + = - only -> bare:            `PORT=3000`
 *  - anything else (spaces, #, &, ?, quotes, $ ...):
 *      - no `"`, `\`, `$`, backtick or line break -> "double quotes":  `APP_NAME="My App"`
 *      - otherwise, no `'` or line break      -> 'single quotes' (literal, so `$` and `\` stay as typed)
 *      - otherwise (has both quote kinds, or a line break) -> "double quotes" with
 *        backslash escapes for `\`, `"`, `$`, backtick and line breaks (`\n`).
 */
export function formatEnvValue(value: string): string {
  if (value === '') {
    return '';
  }
  if (SAFE_BARE_VALUE.test(value)) {
    return value;
  }

  const hasLineBreak = /[\r\n]/.test(value);
  if (!hasLineBreak) {
    if (!/["\\$`]/.test(value)) {
      return `"${value}"`;
    }
    if (!value.includes("'")) {
      return `'${value}'`;
    }
  }

  const escaped = value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\$/g, '\\$')
    .replace(/`/g, '\\`')
    .replace(/\r\n/g, '\\n')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r');
  return `"${escaped}"`;
}

/** The value written for a key in .env.example when `exampleStyle` is 'placeholder', e.g. API_KEY -> your_api_key_here. */
export function examplePlaceholderFor(key: string): string {
  return `your_${key.toLowerCase()}_here`;
}

function cleanComment(comment: string): string {
  return comment.replace(/[\r\n]+/g, ' ').replace(/^[\s#]+/, '').trim();
}

/**
 * Builds .env text from `entries`. With `asExample` true it builds the
 * companion .env.example: same keys, comments and section headings, but each
 * value is blanked (or replaced by a placeholder) unless the row is marked
 * `keepInExample`. Rows with an empty key are skipped; sections with an empty
 * title are skipped.
 */
export function buildEnvContent(entries: EnvEntry[], asExample: boolean, options: BuildOptions = {}): string {
  const exampleStyle = options.exampleStyle ?? 'empty';
  const out: string[] = [];

  for (const entry of entries) {
    if (entry.kind === 'section') {
      const title = entry.title.replace(/[\r\n]+/g, ' ').replace(/^[\s#]+/, '').trim();
      if (title === '') {
        continue;
      }
      if (out.length > 0) {
        out.push('');
      }
      out.push(`# ${title}`);
      continue;
    }

    const key = entry.key.trim();
    if (key === '') {
      continue;
    }

    let value = entry.value;
    if (asExample && !entry.keepInExample) {
      value = exampleStyle === 'placeholder' ? examplePlaceholderFor(key) : '';
    }

    let line = `${key}=${formatEnvValue(value)}`;
    const comment = entry.comment ? cleanComment(entry.comment) : '';
    if (comment !== '') {
      line += ` # ${comment}`;
    }
    out.push(line);
  }

  return out.length > 0 ? `${out.join('\n')}\n` : '';
}
