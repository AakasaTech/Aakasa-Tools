/**
 * Parser for standard tabletop dice notation. Pure; no randomness here.
 *
 * Supported: "NdS" (N dice with S sides; N defaults to 1, so "d20" works),
 * flat numbers, and any mix of them joined by + or -, with optional spaces
 * and an upper- or lower-case "d". For example "2d6+3", "4d6-1",
 * "3d8+2d4", "2d6+1d4+3", "1d20-1d4", "d%" (a percentile die, d100).
 * Dice terms can be subtracted as well as added.
 */

export interface DiceTerm {
  sides: number;
  count: number;
  /** +1 when the term is added to the total, -1 when it is subtracted. */
  sign: 1 | -1;
}

export interface ParsedNotation {
  rolls: DiceTerm[];
  /** Sum of all the flat numbers in the expression (negative if subtracted). */
  modifier: number;
}

export interface NotationError {
  error: string;
}

export type ParseResult = ParsedNotation | NotationError;

export const MAX_DICE_PER_ROLL = 100;
export const MIN_SIDES = 2;
export const MAX_SIDES = 1000;
const MAX_NUMBER_DIGITS = 6;

export const NOTATION_HINT = 'Write NdS for N dice with S sides, then add or subtract more dice or a number. Examples: 2d6+3, 1d20, 4d6-1, 3d8+2d4.';

export function isNotationError(result: ParseResult): result is NotationError {
  return 'error' in result;
}

type Token =
  | { kind: 'number'; value: number; position: number; text: string }
  | { kind: 'd'; position: number }
  | { kind: 'percent'; position: number }
  | { kind: 'plus' | 'minus'; position: number };

function tokenize(input: string): Token[] | NotationError {
  const tokens: Token[] = [];
  let index = 0;
  while (index < input.length) {
    const char = input[index]!;
    const position = index + 1;

    if (/\s/.test(char)) {
      index += 1;
    } else if (/[0-9]/.test(char)) {
      let end = index;
      while (end < input.length && /[0-9]/.test(input[end]!)) end += 1;
      const text = input.slice(index, end);
      if (text.length > MAX_NUMBER_DIGITS) {
        return { error: `The number "${text}" at position ${position} is too large.` };
      }
      tokens.push({ kind: 'number', value: Number(text), position, text });
      index = end;
    } else if (char === 'd' || char === 'D') {
      tokens.push({ kind: 'd', position });
      index += 1;
    } else if (char === '%') {
      tokens.push({ kind: 'percent', position });
      index += 1;
    } else if (char === '+') {
      tokens.push({ kind: 'plus', position });
      index += 1;
    } else if (char === '-' || char === '−') {
      tokens.push({ kind: 'minus', position });
      index += 1;
    } else if (char === '.' || char === ',') {
      return { error: `Decimals aren't supported ("${char}" at position ${position}). Use whole numbers only.` };
    } else if (char === '*' || char === '/' || char === '×' || char === 'x' || char === 'X') {
      return { error: `Multiplication and division aren't supported ("${char}" at position ${position}). Only + and - can combine terms.` };
    } else if (char === '(' || char === ')') {
      return { error: `Brackets aren't supported ("${char}" at position ${position}).` };
    } else {
      return { error: `Unexpected character "${char}" at position ${position}. Use digits, "d", "+" and "-" only.` };
    }
  }
  return tokens;
}

function describe(token: Token): string {
  switch (token.kind) {
    case 'number':
      return `"${token.text}"`;
    case 'd':
      return '"d"';
    case 'percent':
      return '"%"';
    case 'plus':
      return '"+"';
    case 'minus':
      return '"-"';
  }
}

export function parseDiceNotation(notation: string): ParseResult {
  if (notation.trim() === '') {
    return { error: 'Enter a dice expression, for example 2d6+3.' };
  }

  const tokenized = tokenize(notation);
  if ('error' in tokenized) return tokenized;
  const tokens = tokenized;

  const rolls: DiceTerm[] = [];
  let modifier = 0;
  let totalDice = 0;
  let cursor = 0;

  // An optional sign in front of the first term, e.g. "-1d4+10".
  let sign: 1 | -1 = 1;
  const first = tokens[0];
  if (first && (first.kind === 'plus' || first.kind === 'minus')) {
    sign = first.kind === 'minus' ? -1 : 1;
    cursor = 1;
  }

  for (;;) {
    const token = tokens[cursor];
    if (!token) {
      const last = tokens[tokens.length - 1]!;
      return { error: `The expression ends with ${describe(last)} — add a number or dice after it.` };
    }

    if (token.kind === 'number' || token.kind === 'd') {
      let count: number | null = null;
      if (token.kind === 'number') {
        count = token.value;
        cursor += 1;
      }
      const afterNumber = tokens[cursor];

      if (afterNumber && afterNumber.kind === 'd') {
        // A dice term: [count] d sides
        cursor += 1;
        const sidesToken = tokens[cursor];
        let sides: number;
        if (sidesToken && sidesToken.kind === 'number') {
          sides = sidesToken.value;
          cursor += 1;
        } else if (sidesToken && sidesToken.kind === 'percent') {
          sides = 100;
          cursor += 1;
        } else {
          return { error: `The "d" at position ${afterNumber.position} needs a number of sides after it, like d6 or d20.` };
        }

        const diceCount = count ?? 1;
        if (diceCount < 1) {
          return { error: 'You need to roll at least 1 die. "0d6" rolls nothing.' };
        }
        if (sides < MIN_SIDES) {
          return { error: `A die needs at least ${MIN_SIDES} sides — "d${sides}" isn't a real die.` };
        }
        if (sides > MAX_SIDES) {
          return { error: `d${sides} is too many sides — the maximum is d${MAX_SIDES}.` };
        }
        totalDice += diceCount;
        if (totalDice > MAX_DICE_PER_ROLL) {
          return { error: `That rolls more than ${MAX_DICE_PER_ROLL} dice in total — the limit is ${MAX_DICE_PER_ROLL} per roll.` };
        }
        rolls.push({ sides, count: diceCount, sign });
      } else if (count !== null) {
        // A flat number.
        modifier += sign * count;
      } else {
        // Unreachable: a lone "d" always takes the branch above, but keep the parser total.
        return { error: `Unexpected "d" at position ${token.position}.` };
      }
    } else {
      return { error: `Expected a number or dice at position ${token.position}, but found ${describe(token)}.` };
    }

    const next = tokens[cursor];
    if (!next) break;
    if (next.kind === 'plus' || next.kind === 'minus') {
      sign = next.kind === 'minus' ? -1 : 1;
      cursor += 1;
      continue;
    }
    return { error: `Unexpected ${describe(next)} at position ${next.position} — put "+" or "-" between terms.` };
  }

  if (rolls.length === 0) {
    return { error: 'Add at least one die to roll, for example 1d20 or 2d6+3.' };
  }
  return { rolls, modifier };
}

/** Normalized text for a parsed expression, e.g. "2d6+1d4+3". */
export function formatNotation(parsed: ParsedNotation): string {
  let text = '';
  parsed.rolls.forEach((term, index) => {
    const body = `${term.count}d${term.sides}`;
    text += index === 0 ? (term.sign === -1 ? `-${body}` : body) : `${term.sign === -1 ? '-' : '+'}${body}`;
  });
  if (parsed.modifier !== 0) {
    text += parsed.modifier > 0 ? `+${parsed.modifier}` : `${parsed.modifier}`;
  }
  return text;
}

/** The lowest and highest totals the expression can produce. */
export function getNotationRange(parsed: ParsedNotation): { min: number; max: number } {
  let min = parsed.modifier;
  let max = parsed.modifier;
  for (const term of parsed.rolls) {
    const lowest = term.count;
    const highest = term.count * term.sides;
    if (term.sign === 1) {
      min += lowest;
      max += highest;
    } else {
      min -= highest;
      max -= lowest;
    }
  }
  return { min, max };
}
