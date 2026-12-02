import { secureRandomInt, type RandomInt } from '../../random-picker-wheel/utils/selectWinner';
import type { ParsedNotation } from './parseDiceNotation';
import { rollDie } from './rollDie';

export interface TermResult {
  sides: number;
  count: number;
  sign: 1 | -1;
  /** Each die's face value, in the order rolled. */
  results: number[];
  /** Sum of this term's dice (before its sign is applied). */
  subtotal: number;
}

export interface RollResult {
  /** Every die rolled, flattened in expression order (face values, signs not applied). */
  individualRolls: number[];
  /** The same dice grouped by the term of the expression they came from. */
  terms: TermResult[];
  modifier: number;
  /** Signed sum of all terms plus the modifier. */
  total: number;
}

/** Rolls every die in a parsed expression (each via `rollDie`) and totals the result. */
export function executeRoll(parsed: ParsedNotation, randomInt: RandomInt = secureRandomInt): RollResult {
  const terms: TermResult[] = parsed.rolls.map((term) => {
    const results = Array.from({ length: term.count }, () => rollDie(term.sides, randomInt));
    return {
      sides: term.sides,
      count: term.count,
      sign: term.sign,
      results,
      subtotal: results.reduce((sum, value) => sum + value, 0),
    };
  });

  const total = terms.reduce((sum, term) => sum + term.sign * term.subtotal, parsed.modifier);
  return {
    individualRolls: terms.flatMap((term) => term.results),
    terms,
    modifier: parsed.modifier,
    total,
  };
}

/** A readable breakdown, e.g. "[4, 5] + [2] + 3 = 14". */
export function formatRollBreakdown(result: RollResult): string {
  let text = '';
  result.terms.forEach((term, index) => {
    const dice = `[${term.results.join(', ')}]`;
    if (index === 0) {
      text += term.sign === -1 ? `-${dice}` : dice;
    } else {
      text += ` ${term.sign === -1 ? '-' : '+'} ${dice}`;
    }
  });
  if (result.modifier !== 0) {
    text += ` ${result.modifier > 0 ? '+' : '-'} ${Math.abs(result.modifier)}`;
  }
  return `${text} = ${result.total}`;
}
