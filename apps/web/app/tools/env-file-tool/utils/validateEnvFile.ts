import { examplePlaceholderFor, type ExampleStyle } from './generateEnvFile';
import { parseEnvFile, type EnvIssue, type ParsedLine } from './parseEnvFile';

export type { EnvIssue, EnvSeverity } from './parseEnvFile';

export interface ValidationResult {
  issues: EnvIssue[];
  /** How many KEY=VALUE definitions were found (duplicates counted each time). */
  variableCount: number;
}

/**
 * Whole-value patterns that suggest a value was never filled in. This is a
 * deliberately tiny, honest heuristic for *unfinished* files — it says nothing
 * about whether a value is a real credential.
 */
const PLACEHOLDER_PATTERNS: readonly RegExp[] = [
  /^(change[-_ ]?me|replace[-_ ]?me|placeholder|todo|tbd|fixme)$/i,
  /^(todo|fixme|tbd)\b/i,
  /^your[-_ ]/i,
  /(^|[-_ ])here$/i,
  /^<[^>]+>$/,
  /^x{3,}$/i,
  /^\*{3,}$/,
  /^\.{3}$/,
];

/** True when a (non-empty) value looks like an unfilled placeholder such as `your_key_here`, `changeme` or `TODO`. */
export function looksLikePlaceholder(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === '') {
    return false;
  }
  return PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(trimmed));
}

interface Definition {
  line: number;
  value: string | null;
}

/**
 * Validates .env text: syntax problems (malformed lines, unmatched quotes,
 * odd names), duplicate keys, and a very basic "looks unfinished" check for
 * empty or placeholder-looking values.
 *
 * Duplicates: when a key appears more than once in a file, most .env loaders
 * (dotenv for Node, python-dotenv, Docker Compose, `source`) let the LAST
 * definition win, silently discarding the earlier ones.
 *
 * Not a security scanner: it never judges whether a value is a real secret.
 */
export function validateEnvContent(content: string): ValidationResult {
  const { lines, issues: syntaxIssues } = parseEnvFile(content);
  const issues: EnvIssue[] = [...syntaxIssues];

  const definitions = new Map<string, Definition[]>();
  let variableCount = 0;

  for (const parsed of lines) {
    if (parsed.kind !== 'variable') {
      continue;
    }
    variableCount += 1;
    const list = definitions.get(parsed.key) ?? [];
    list.push({ line: parsed.line, value: parsed.value });
    definitions.set(parsed.key, list);

    if (parsed.value === null) {
      continue;
    }
    if (parsed.value.trim() === '') {
      issues.push({
        line: parsed.line,
        severity: 'warning',
        message: `"${parsed.key}" has an empty value — this looks unfinished. (That is expected in a .env.example file.)`,
      });
    } else if (looksLikePlaceholder(parsed.value)) {
      issues.push({
        line: parsed.line,
        severity: 'warning',
        message: `The value for "${parsed.key}" looks like it might still be a placeholder (it resembles unfilled template text such as your_key_here, changeme or TODO). This is only a resemblance check — it says nothing about whether a real secret is present.`,
      });
    }
  }

  for (const [key, defs] of definitions) {
    if (defs.length < 2) {
      continue;
    }
    const last = defs[defs.length - 1];
    if (!last) {
      continue;
    }
    // Compare values without ever copying them into a message.
    const readable = defs.filter((def) => def.value !== null);
    const valuesDiffer = new Set(readable.map((def) => def.value)).size > 1;
    const severity = valuesDiffer ? 'error' : 'warning';
    const allLines = defs.map((def) => def.line);

    defs.forEach((def, position) => {
      if (position < defs.length - 1) {
        const laterLines = allLines.slice(position + 1);
        issues.push({
          line: def.line,
          severity,
          message: `Duplicate key "${key}": it is defined again on line ${laterLines.join(', ')}, so this earlier value is overridden and will NOT take effect${valuesDiffer ? ' (the values differ)' : ' (the values are identical)'}.`,
        });
      } else {
        const earlierLines = allLines.slice(0, position);
        issues.push({
          line: def.line,
          severity,
          message: `Duplicate key "${key}": it is also defined on line ${earlierLines.join(', ')}. This is the last definition, so this is the value that takes effect — most .env loaders let the last one win.`,
        });
      }
    });
  }

  issues.sort((a, b) => a.line - b.line || (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1));
  return { issues, variableCount };
}

export interface ExampleFromContentResult {
  content: string;
  /** Line numbers (1-based) of lines that could not be parsed and were left out so nothing unreadable is copied over. */
  omittedLines: number[];
}

/**
 * Turns an existing .env file into a .env.example: keeps comments, blank
 * lines, key names and inline comments, and blanks (or replaces with a
 * placeholder) every value. Lines that could not be parsed are left out
 * entirely rather than copied, because they could contain a secret.
 */
export function buildExampleFromEnvContent(content: string, style: ExampleStyle = 'empty'): ExampleFromContentResult {
  const { lines } = parseEnvFile(content);
  const out: string[] = [];
  const omittedLines: number[] = [];

  const render = (parsed: ParsedLine): void => {
    switch (parsed.kind) {
      case 'blank':
        out.push('');
        break;
      case 'comment':
        out.push(parsed.raw.trim());
        break;
      case 'variable': {
        const value = style === 'placeholder' ? examplePlaceholderFor(parsed.key) : '';
        const comment = parsed.inlineComment ? ` # ${parsed.inlineComment}` : '';
        out.push(`${parsed.hasExport ? 'export ' : ''}${parsed.key}=${value}${comment}`);
        break;
      }
      case 'invalid':
        for (let line = parsed.line; line <= parsed.endLine; line += 1) {
          omittedLines.push(line);
        }
        break;
    }
  };
  lines.forEach(render);

  // Drop leading/trailing blank lines and collapse accidental runs of blank lines at the ends.
  while (out.length > 0 && out[out.length - 1] === '') {
    out.pop();
  }
  while (out.length > 0 && out[0] === '') {
    out.shift();
  }
  return { content: out.length > 0 ? `${out.join('\n')}\n` : '', omittedLines };
}
