import { secureRandomInt, type RandomInt } from '../../random-picker-wheel/utils/selectWinner';

/**
 * One fair roll of an N-sided die: a uniformly random integer from 1 to
 * `sides`, with no modulo bias.
 *
 * The randomness is `crypto.getRandomValues` (never Math.random), mapped to
 * the die's range by REJECTION SAMPLING, implemented once in the shared
 * `secureRandomInt` that Wheel of Names also uses. A 32-bit random value is
 * drawn, and if it falls in the final, incomplete multiple of `sides` (the
 * values at or above `floor(2^32 / sides) * sides`) it is thrown away and a
 * new one drawn, so every face owns exactly the same number of the values
 * that are kept. A plain `value % sides` would instead give the low faces
 * very slightly more chances whenever `sides` doesn't divide 2^32 evenly,
 * which is true for every die except d2, d4, d8, d16, and so on.
 *
 * `randomInt` can be injected so tests can pin exact values.
 */
export function rollDie(sides: number, randomInt: RandomInt = secureRandomInt): number {
  if (!Number.isInteger(sides) || sides < 1) {
    throw new RangeError(`A die needs a whole number of sides (1 or more), got ${sides}`);
  }
  return randomInt(sides) + 1;
}
