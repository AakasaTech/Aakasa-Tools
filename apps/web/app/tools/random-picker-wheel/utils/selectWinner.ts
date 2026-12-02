/**
 * Fair weighted random selection. No React, no DOM — only the Web Crypto
 * API. Same discipline as password-generator and diceware-generator:
 * crypto.getRandomValues plus rejection sampling, never Math.random().
 */

export interface WeightedEntry {
  name: string;
  /** Positive integer (think "number of raffle tickets"). */
  weight: number;
}

export interface SelectionResult {
  winner: string;
  winnerIndex: number;
}

/** A source of uniform random integers in [0, max). Injectable so tests can pin exact values. */
export type RandomInt = (max: number) => number;

const TWO_POW_32 = 0x100000000;

/**
 * Uniform random integer in [0, max) via rejection sampling over
 * crypto.getRandomValues. A plain `value % max` is biased whenever max
 * doesn't divide 2^32, so values from the final incomplete multiple of
 * `max` are thrown away and re-drawn instead of being folded in unevenly.
 */
export function secureRandomInt(max: number): number {
  if (!Number.isInteger(max) || max < 1 || max > TWO_POW_32) {
    throw new RangeError(`max must be an integer between 1 and 2^32, got ${max}`);
  }
  const limit = Math.floor(TWO_POW_32 / max) * max;
  const array = new Uint32Array(1);
  let value: number;
  do {
    crypto.getRandomValues(array);
    // Safe: `array` is a fixed-size Uint32Array(1), index 0 always exists.
    value = array[0]!;
  } while (value >= limit);
  return value % max;
}

/** A uniform random number in [0, 1) with 32 bits of resolution, from the same secure source. */
export function secureRandomFraction(): number {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return array[0]! / TWO_POW_32;
}

/**
 * Picks one entry with probability proportional to its weight, using
 * cumulative-weight range selection:
 *
 *   1. Build the running total of weights, e.g. weights [3, 1, 2] give
 *      cumulative ends [3, 4, 6]: entry 0 owns points 0–2, entry 1 owns
 *      point 3, entry 2 owns points 4–5.
 *   2. Draw one uniform random integer `point` in [0, totalWeight).
 *   3. The winner is the first entry whose cumulative end is greater than
 *      `point` (binary search).
 *
 * Because `point` is uniform over every ticket, each entry wins with
 * probability exactly weight / totalWeight.
 */
export function selectWeightedRandom(entries: readonly WeightedEntry[], randomInt: RandomInt = secureRandomInt): SelectionResult {
  if (entries.length === 0) {
    throw new RangeError('Cannot select from an empty list');
  }

  const cumulativeEnds: number[] = [];
  let total = 0;
  for (const entry of entries) {
    if (!Number.isInteger(entry.weight) || entry.weight < 1) {
      throw new RangeError(`Weight for "${entry.name}" must be a positive integer, got ${entry.weight}`);
    }
    total += entry.weight;
    cumulativeEnds.push(total);
  }
  if (total > TWO_POW_32) {
    throw new RangeError('Total weight is too large');
  }

  const point = randomInt(total);

  // Binary search for the first cumulative end strictly greater than `point`.
  let low = 0;
  let high = cumulativeEnds.length - 1;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (cumulativeEnds[mid]! > point) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }

  return { winner: entries[low]!.name, winnerIndex: low };
}
