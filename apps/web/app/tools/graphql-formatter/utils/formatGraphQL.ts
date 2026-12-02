/**
 * GraphQL formatting/minifying built on the official reference library,
 * graphql-js: `parse()` builds an AST (which is also what validates the
 * syntax), `print()` pretty-prints that AST canonically, and
 * `stripIgnoredCharacters()` is the library's own lexer-based minifier — it
 * removes only insignificant characters (whitespace, commas, comments) and
 * leaves string and block-string contents untouched, which a regex
 * whitespace-collapse over printed output could not guarantee.
 *
 * This validates SYNTAX only. It has no schema, so it cannot know whether a
 * field, argument or type exists. No DOM, no network — pure functions.
 *
 * Known library behaviour, surfaced rather than hidden: `#` comments are not
 * part of the AST, so both formatting and minifying drop them. The results
 * report how many were dropped (`droppedComments`).
 */

import { GraphQLError, Lexer, parse, print, Source, stripIgnoredCharacters, TokenKind, type DocumentNode } from 'graphql';

export interface FormatError {
  message: string;
  /** 1-based, as reported by graphql-js. */
  line?: number;
  /** 1-based, as reported by graphql-js. */
  column?: number;
  /** 0-based character offset into the input, as reported by graphql-js. */
  offset?: number;
}

export interface FormatResult {
  result: string;
  error?: FormatError;
  /** Number of `#` comments in the input that the output no longer contains. */
  droppedComments?: number;
}

export interface MinifyResult {
  result: string;
  /** Message including the line/column when graphql-js reports one. */
  error?: string;
  droppedComments?: number;
}

type ParseOutcome = { ok: true; document: DocumentNode } | { ok: false; error: FormatError };

function toFormatError(error: unknown): FormatError {
  if (error instanceof GraphQLError) {
    const location = error.locations?.[0];
    const offset = error.positions?.[0];
    const formatted: FormatError = { message: error.message };
    if (location) {
      formatted.line = location.line;
      formatted.column = location.column;
    }
    if (offset !== undefined) {
      formatted.offset = offset;
    }
    return formatted;
  }
  if (error instanceof RangeError) {
    // Thrown by the engine when recursive parsing runs out of stack (absurdly deep nesting).
    return { message: 'This query is nested too deeply to be processed.' };
  }
  return { message: error instanceof Error ? error.message : 'Could not parse this GraphQL.' };
}

function parseSource(query: string): ParseOutcome {
  try {
    return { ok: true, document: parse(query) };
  } catch (error) {
    return { ok: false, error: toFormatError(error) };
  }
}

/** Counts `#` comment tokens (a `#` inside a string literal is not a comment token). */
function countComments(document: DocumentNode): number {
  let count = 0;
  let token = document.loc?.startToken ?? null;
  while (token) {
    if (token.kind === TokenKind.COMMENT) {
      count += 1;
    }
    token = token.next;
  }
  return count;
}

function withComments<T extends { result: string; droppedComments?: number }>(result: T, dropped: number): T {
  if (dropped > 0) {
    result.droppedComments = dropped;
  }
  return result;
}

/** Parse → print. Blank input is not an error; it simply has no output. */
export function formatQuery(query: string): FormatResult {
  if (query.trim() === '') {
    return { result: '' };
  }
  const outcome = parseSource(query);
  if (!outcome.ok) {
    return { result: '', error: outcome.error };
  }
  return withComments({ result: print(outcome.document) }, countComments(outcome.document));
}

/** Parse (to validate) → strip insignificant characters. */
export function minifyQuery(query: string): MinifyResult {
  if (query.trim() === '') {
    return { result: '' };
  }
  const outcome = parseSource(query);
  if (!outcome.ok) {
    const { message, line, column } = outcome.error;
    const where = line !== undefined && column !== undefined ? ` (line ${line}, column ${column})` : '';
    return { result: '', error: `${message}${where}` };
  }
  return withComments({ result: stripIgnoredCharacters(query) }, countComments(outcome.document));
}

export interface OpenBracket {
  char: '{' | '(' | '[';
  line: number;
  column: number;
}

const OPENERS = new Map<string, OpenBracket['char']>([
  [TokenKind.BRACE_L, '{'],
  [TokenKind.PAREN_L, '('],
  [TokenKind.BRACKET_L, '['],
]);
const CLOSER_FOR = new Map<string, OpenBracket['char']>([
  [TokenKind.BRACE_R, '{'],
  [TokenKind.PAREN_R, '('],
  [TokenKind.BRACKET_R, '['],
]);

/**
 * Brackets that are still open at the end of the input, innermost first.
 * graphql-js can only report an unclosed brace at the END of the query (that
 * is where it notices something is missing), so this uses its lexer to also
 * say where each unclosed bracket was opened. Returns [] if the text can't be
 * tokenised or the brackets are mismatched rather than merely unclosed (the
 * parser's own error already points at those).
 */
export function findUnclosedBrackets(query: string): OpenBracket[] {
  const stack: OpenBracket[] = [];
  try {
    const lexer = new Lexer(new Source(query));
    for (let token = lexer.advance(); token.kind !== TokenKind.EOF; token = lexer.advance()) {
      const opener = OPENERS.get(token.kind);
      if (opener) {
        stack.push({ char: opener, line: token.line, column: token.column });
        continue;
      }
      const closes = CLOSER_FOR.get(token.kind);
      if (closes) {
        if (stack[stack.length - 1]?.char !== closes) {
          return [];
        }
        stack.pop();
      }
    }
  } catch {
    return [];
  }
  return stack.reverse();
}

export interface ErrorContextLine {
  number: number;
  text: string;
}

export interface ErrorContext {
  /** Up to the two lines ending with the offending one. */
  lines: ErrorContextLine[];
  /** 1-based column of the problem within the last line. */
  column: number;
}

/** Source lines around an error, split on the same terminators graphql-js uses (\n, \r\n, \r). */
export function getErrorContext(query: string, line: number, column: number): ErrorContext | null {
  const all = query.split(/\r\n|\n|\r/);
  if (line < 1 || line > all.length) {
    return null;
  }
  const lines: ErrorContextLine[] = [];
  for (let number = Math.max(1, line - 1); number <= line; number += 1) {
    lines.push({ number, text: all[number - 1] ?? '' });
  }
  return { lines, column };
}

/** Plain-language pointer for the most common confusing message (an unexpectedly ended query). */
export function getErrorHint(message: string): string | null {
  if (message.includes('<EOF>')) {
    return 'The query ended before it was complete. Look for a missing closing } ) or ], or an unfinished selection or argument, at or before this position.';
  }
  if (message.includes('Unterminated string')) {
    return 'A string literal is missing its closing quote.';
  }
  return null;
}

export const SAMPLE_QUERY =
  'query GetUser($id: ID!, $first: Int = 10, $withFriends: Boolean!) { user(id: $id) { ...UserFields friends(first: $first) @include(if: $withFriends) { totalCount edges { node { ...UserFields } } } posts(first: 3, orderBy: {field: CREATED_AT, direction: DESC}) { title ... on Article { wordCount } ... on Video { durationSeconds } } } } fragment UserFields on User { id name avatar: profilePicture(size: 64) { url } }';

export const SAMPLE_VARIABLES = '{"id":"42","first":5,"withFriends":true}';
