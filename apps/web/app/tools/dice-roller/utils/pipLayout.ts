/**
 * Standard d6 pip layouts on a 3×3 grid, cells numbered row by row:
 *
 *   0 1 2
 *   3 4 5
 *   6 7 8
 *
 * Each face is the familiar arrangement: 1 is the centre, 2 and 3 run along
 * a diagonal, 4 is the four corners, 5 is the four corners plus the centre,
 * and 6 is two columns of three.
 */
const PIP_CELLS: Readonly<Record<number, readonly number[]>> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

/** The 3×3 grid cells (0–8) that hold a pip for a d6 showing `value`; empty for anything outside 1–6. */
export function getPipCells(value: number): readonly number[] {
  return PIP_CELLS[value] ?? [];
}
