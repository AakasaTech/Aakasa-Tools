/**
 * A small, dependency-free line parser for the common .env format.
 *
 * It follows the conventions of dotenv-style loaders:
 *  - blank lines and lines starting with `#` are ignored;
 *  - `KEY=VALUE`, optionally prefixed with `export `;
 *  - values may be wrapped in "double", 'single' or `backtick` quotes, and a
 *    quoted value may span several lines;
 *  - in an unquoted value, ` #` (whitespace then #) starts an inline comment.
 *
 * It never performs any I/O and never keeps its input anywhere — it only
 * returns new data structures built from the string it is given.
 */

export type EnvSeverity = 'error' | 'warning';

export interface EnvIssue {
  /** 1-based line number the issue refers to. */
  line: number;
  message: string;
  severity: EnvSeverity;
}

export type QuoteStyle = 'none' | 'double' | 'single' | 'backtick';

export type ParsedLine =
  | { kind: 'blank'; line: number }
  | { kind: 'comment'; line: number; raw: string }
  | {
      kind: 'variable';
      line: number;
      /** Last line of the value (greater than `line` for multi-line quoted values). */
      endLine: number;
      key: string;
      /** The value with quotes removed, or null when it could not be read (e.g. an unmatched quote). */
      value: string | null;
      hasExport: boolean;
      inlineComment: string | null;
      quote: QuoteStyle;
    }
  | { kind: 'invalid'; line: number; endLine: number };

export interface ParseResult {
  lines: ParsedLine[];
  /** Syntax-level issues found while parsing (duplicates and placeholders are checked separately). */
  issues: EnvIssue[];
}

const QUOTE_CHARS: Readonly<Record<string, QuoteStyle>> = {
  '"': 'double',
  "'": 'single',
  '`': 'backtick',
};

const STRICT_KEY = /^[A-Za-z_][A-Za-z0-9_]*$/;
const LOOSE_KEY = /^[A-Za-z_][A-Za-z0-9_.-]*$/;

/**
 * Index of the closing quote within one line, skipping backslash-escaped
 * characters (so `\"` does not close a double-quoted value). -1 if absent.
 * A backslash at the very end of a line escapes the line break, not the next line.
 */
function findClosingQuote(segment: string, quote: string): number {
  let pendingEscape = false;
  for (let i = 0; i < segment.length; i += 1) {
    const ch = segment[i];
    if (pendingEscape) {
      pendingEscape = false;
    } else if (ch === '\\') {
      pendingEscape = true;
    } else if (ch === quote) {
      return i;
    }
  }
  return -1;
}

/** How many following lines a quoted value may span before we give up and call the quote unmatched. */
const MAX_MULTILINE_LOOKAHEAD = 200;

export function parseEnvFile(content: string): ParseResult {
  const lines: ParsedLine[] = [];
  const issues: EnvIssue[] = [];

  let text = content;
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1);
    issues.push({
      line: 1,
      severity: 'warning',
      message:
        'The file starts with an invisible byte-order mark (BOM). Some loaders treat it as part of the first variable name — save the file as UTF-8 without BOM.',
    });
  }

  const rawLines = text.split(/\r\n|\n/);
  let index = 0;

  while (index < rawLines.length) {
    const lineNumber = index + 1;
    const rawLine = rawLines[index] ?? '';
    const trimmed = rawLine.trim();

    if (trimmed === '') {
      // The final empty element produced by a trailing newline is not a real line.
      if (!(index === rawLines.length - 1 && rawLine === '')) {
        lines.push({ kind: 'blank', line: lineNumber });
      }
      index += 1;
      continue;
    }

    if (trimmed.startsWith('#')) {
      lines.push({ kind: 'comment', line: lineNumber, raw: rawLine });
      index += 1;
      continue;
    }

    const equalsAt = rawLine.indexOf('=');
    if (equalsAt === -1) {
      issues.push({
        line: lineNumber,
        severity: 'error',
        message:
          "This line is not a comment or a KEY=VALUE pair — there is no '=' sign. (If it should be a comment, start it with #.)",
      });
      lines.push({ kind: 'invalid', line: lineNumber, endLine: lineNumber });
      index += 1;
      continue;
    }

    let keyPart = rawLine.slice(0, equalsAt);
    const spaceBeforeEquals = /\s$/.test(keyPart);
    keyPart = keyPart.trim();
    let hasExport = false;
    const exportMatch = /^export\s+(.*)$/.exec(keyPart);
    if (exportMatch) {
      hasExport = true;
      keyPart = (exportMatch[1] ?? '').trim();
    }

    if (keyPart === '') {
      issues.push({ line: lineNumber, severity: 'error', message: "There is no variable name before the '=' sign." });
      lines.push({ kind: 'invalid', line: lineNumber, endLine: lineNumber });
      index += 1;
      continue;
    }

    if (/\s/.test(keyPart)) {
      issues.push({
        line: lineNumber,
        severity: 'error',
        message: 'The variable name contains spaces. Names should be a single word like API_KEY (use underscores).',
      });
      lines.push({ kind: 'invalid', line: lineNumber, endLine: lineNumber });
      index += 1;
      continue;
    }

    if (!LOOSE_KEY.test(keyPart)) {
      issues.push({
        line: lineNumber,
        severity: 'error',
        message: `"${keyPart}" is not a valid variable name — names must start with a letter or underscore and use only letters, digits and underscores.`,
      });
      lines.push({ kind: 'invalid', line: lineNumber, endLine: lineNumber });
      index += 1;
      continue;
    }

    if (!STRICT_KEY.test(keyPart)) {
      issues.push({
        line: lineNumber,
        severity: 'warning',
        message: `"${keyPart}" contains '.' or '-'. Dotenv-style loaders accept it, but it is not a valid shell variable name, so \`source .env\` and some other tools will reject it.`,
      });
    }

    if (spaceBeforeEquals) {
      issues.push({
        line: lineNumber,
        severity: 'warning',
        message: `There is a space before the '=' after "${keyPart}". Some loaders accept this, but a shell (\`source .env\`) does not — write KEY=VALUE with no space.`,
      });
    }

    const afterEquals = rawLine.slice(equalsAt + 1).replace(/^\s+/, '');
    const quoteStyle = afterEquals.length > 0 ? QUOTE_CHARS[afterEquals.charAt(0)] : undefined;

    if (quoteStyle) {
      const quote = afterEquals.charAt(0);
      const startOfValue = afterEquals.slice(1);

      // Search the rest of this line first, then following lines (multi-line values).
      const parts: string[] = [startOfValue];
      let closeAt = findClosingQuote(startOfValue, quote);
      let probe = index;
      while (closeAt === -1 && probe + 1 < rawLines.length && probe - index < MAX_MULTILINE_LOOKAHEAD) {
        probe += 1;
        const nextLine = rawLines[probe] ?? '';
        parts.push(nextLine);
        closeAt = findClosingQuote(nextLine, quote);
      }

      if (closeAt === -1) {
        issues.push({
          line: lineNumber,
          severity: 'error',
          message: `Unmatched quote: this value opens with ${quote} but there is no closing ${quote} anywhere after it.`,
        });
        lines.push({
          kind: 'variable',
          line: lineNumber,
          endLine: lineNumber,
          key: keyPart,
          value: null,
          hasExport,
          inlineComment: null,
          quote: quoteStyle,
        });
        index += 1;
        continue;
      }

      // The closing quote is on line `probe`; `parts` holds each line up to and including it.
      const endLineIndex = probe;
      const lastPart = parts[parts.length - 1] ?? '';
      const remainder = lastPart.slice(closeAt + 1);
      const consumed = [...parts.slice(0, -1), lastPart.slice(0, closeAt)].join('\n');

      const remainderTrimmed = remainder.trim();
      let inlineComment: string | null = null;
      if (remainderTrimmed.startsWith('#')) {
        inlineComment = remainderTrimmed.slice(1).trim();
      } else if (remainderTrimmed !== '') {
        issues.push({
          line: endLineIndex + 1,
          severity: 'error',
          message: `Unexpected text after the closing ${quote}. A quoted value must end at the closing quote (an inline # comment may follow).`,
        });
      }

      if (endLineIndex > index) {
        issues.push({
          line: lineNumber,
          severity: 'warning',
          message: `The quoted value for "${keyPart}" runs across lines ${lineNumber}–${endLineIndex + 1}. That is valid for multi-line values (like certificates), but if you did not mean that, check for a missing closing ${quote}.`,
        });
      }

      lines.push({
        kind: 'variable',
        line: lineNumber,
        endLine: endLineIndex + 1,
        key: keyPart,
        value: consumed,
        hasExport,
        inlineComment,
        quote: quoteStyle,
      });
      index = endLineIndex + 1;
      continue;
    }

    // Unquoted value: an inline comment starts at whitespace followed by '#'.
    let valueText = afterEquals;
    let inlineComment: string | null = null;
    if (valueText.startsWith('#')) {
      inlineComment = valueText.slice(1).trim();
      valueText = '';
      issues.push({
        line: lineNumber,
        severity: 'warning',
        message: `The value for "${keyPart}" starts with '#', which most loaders treat as the start of a comment — so the value ends up empty. Wrap it in quotes (e.g. "#ffffff") if the # is part of the value.`,
      });
    } else {
      const commentMatch = /\s#/.exec(valueText);
      if (commentMatch) {
        inlineComment = valueText.slice(commentMatch.index + commentMatch[0].length).trim();
        valueText = valueText.slice(0, commentMatch.index);
      }
    }
    valueText = valueText.trim();

    if (/\s/.test(valueText)) {
      issues.push({
        line: lineNumber,
        severity: 'warning',
        message: `The value for "${keyPart}" contains spaces but is not in quotes. Dotenv-style loaders accept it, but a shell (\`source .env\`) would treat the text after the first space as a separate command — wrap it in quotes.`,
      });
    }

    if (/["'`]$/.test(valueText) && !/^["'`]/.test(valueText)) {
      issues.push({
        line: lineNumber,
        severity: 'error',
        message: `The value for "${keyPart}" ends with a quote character but never opens one — a quote is probably missing at the start of the value.`,
      });
    }

    lines.push({
      kind: 'variable',
      line: lineNumber,
      endLine: lineNumber,
      key: keyPart,
      value: valueText,
      hasExport,
      inlineComment,
      quote: 'none',
    });
    index += 1;
  }

  return { lines, issues };
}
