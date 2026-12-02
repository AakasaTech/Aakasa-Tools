import CloudLayout, { archimedeanStrategy, rectangularStrategy, type StrategyFactory } from 'd3-cloud';

export type CloudShape = 'rectangle' | 'ellipse';
export type CloudOrientation = 'horizontal' | 'mixed';

export interface CloudWordInput {
  text: string;
  count: number;
  color: string;
}

export interface CloudLayoutOptions {
  width: number;
  height: number;
  fontFamily: string;
  shape: CloudShape;
  orientation: CloudOrientation;
  /** Drives every random choice (start positions, spiral direction, rotations) — the same seed always reproduces the same layout. */
  seed: number;
}

export interface PlacedCloudWord {
  text: string;
  count: number;
  color: string;
  /** Position relative to the cloud's center (the text's horizontal center on its baseline). */
  x: number;
  y: number;
  size: number;
  rotate: number;
}

export interface CloudLayoutResult {
  width: number;
  height: number;
  fontFamily: string;
  words: PlacedCloudWord[];
  /** Words that could not be placed without overlapping or leaving the cloud's boundary. */
  dropped: string[];
}

const MIN_FONT_SIZE = 13;
const WORD_PADDING = 2;
const VERTICAL_PROBABILITY = 0.3;
const WORDS_PER_YIELD = 6;
const MAX_STRATEGY_STEPS = 200_000;

/** Small, fast, seedable PRNG returning values in [0, 1) — d3-cloud's `random()` hook requires exactly that range. */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Square-root scaling between min and max count, so one dominant word doesn't shrink everything else to illegibility. */
function computeFontSize(count: number, minCount: number, maxCount: number, maxSize: number): number {
  if (maxCount === minCount) {
    return Math.round((MIN_FONT_SIZE + maxSize) / 2);
  }
  const t = (Math.sqrt(count) - Math.sqrt(minCount)) / (Math.sqrt(maxCount) - Math.sqrt(minCount));
  return Math.round(MIN_FONT_SIZE + t * (maxSize - MIN_FONT_SIZE));
}

interface Extents {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** A rectangle lies inside an ellipse (centered at the origin) exactly when all four of its corners do. */
function rectInsideEllipse(x: number, y: number, extents: Extents, halfWidth: number, halfHeight: number): boolean {
  const xs = [x + extents.x0, x + extents.x1];
  const ys = [y + extents.y0, y + extents.y1];
  return xs.every((cx) => ys.every((cy) => (cx / halfWidth) ** 2 + (cy / halfHeight) ** 2 <= 1));
}

/**
 * d3-cloud has no built-in non-rectangular boundary, so the elliptical shape
 * wraps its stock spiral: the spiral still generates candidate positions,
 * but any candidate whose word would poke outside the ellipse is skipped
 * before d3-cloud ever collision-checks it. Built per word because the
 * word's extents are needed to test whether it fits.
 */
function ellipseStrategy(extents: Extents, halfWidth: number, halfHeight: number): StrategyFactory {
  return (initial, context) => {
    const next = archimedeanStrategy(initial, context);
    return () => {
      for (let step = 0; step < MAX_STRATEGY_STEPS; step += 1) {
        const candidate = next();
        if (!candidate) return null;
        if (rectInsideEllipse(candidate.x, candidate.y, extents, halfWidth, halfHeight)) return candidate;
      }
      return null;
    };
  };
}

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/**
 * Lays out the words with d3-cloud (largest first). Runs in small batches,
 * yielding to the browser between them so the UI stays responsive, and
 * returns null if `isCancelled` flips mid-run (a newer layout superseded it).
 * Words that can't be placed are reported in `dropped` rather than forced in.
 */
export async function layoutWordCloud(
  words: CloudWordInput[],
  options: CloudLayoutOptions,
  isCancelled: () => boolean = () => false
): Promise<CloudLayoutResult | null> {
  const { width, height, fontFamily, shape, orientation, seed } = options;
  if (words.length === 0) {
    return { width, height, fontFamily, words: [], dropped: [] };
  }
  const rng = createRng(seed);
  const halfWidth = width / 2;
  const halfHeight = height / 2;

  const layout = new CloudLayout()
    .size([width, height])
    .overflow(false)
    .random(rng)
    .strategy(shape === 'ellipse' ? archimedeanStrategy : rectangularStrategy);

  const counts = words.map((word) => word.count);
  const minCount = Math.min(...counts);
  const maxCount = Math.max(...counts);
  const maxFontSize = Math.round(Math.min(width, height) * 0.2);

  const prepared = words
    .map((input) => ({ input, size: computeFontSize(input.count, minCount, maxCount, maxFontSize) }))
    .sort((a, b) => b.size - a.size);

  const placedWords: PlacedCloudWord[] = [];
  const dropped: string[] = [];

  for (let index = 0; index < prepared.length; index += 1) {
    const { input, size } = prepared[index]!;

    // The most prominent word always stays horizontal; the rest may turn 90°.
    const wantsVertical = orientation === 'mixed' && index > 0 && rng() < VERTICAL_PROBABILITY;
    const preferredRotations = wantsVertical ? [rng() < 0.5 ? 90 : -90, 0] : [0];

    let placed: PlacedCloudWord | null = null;
    for (const rotate of preferredRotations) {
      const sprite = layout.getSprite(input.text, {
        font: fontFamily,
        weight: 'bold',
        size,
        rotate,
        padding: WORD_PADDING,
        datum: input,
      });
      if (!sprite) continue;

      const result = layout.place(sprite, shape === 'ellipse' ? { strategy: ellipseStrategy(sprite, halfWidth, halfHeight) } : null);
      if (!result) continue;

      // The first, unfiltered seed attempt can land outside the ellipse; undo it rather than keep a word that breaks the shape.
      if (shape === 'ellipse' && !rectInsideEllipse(result.x, result.y, result, halfWidth, halfHeight)) {
        layout.erase(result);
        continue;
      }

      placed = { text: input.text, count: input.count, color: input.color, x: result.x, y: result.y, size, rotate };
      break;
    }

    if (placed) {
      placedWords.push(placed);
    } else {
      dropped.push(input.text);
    }

    if ((index + 1) % WORDS_PER_YIELD === 0) {
      await tick();
      if (isCancelled()) return null;
    }
  }

  return { width, height, fontFamily, words: placedWords, dropped };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** The cloud as a standalone, resolution-independent SVG document — used for both the on-screen preview and the SVG download. */
export function wordCloudToSvg(result: CloudLayoutResult, background: string): string {
  const { width, height, fontFamily, words } = result;
  const texts = words
    .map(
      (word) =>
        `<text transform="translate(${word.x} ${word.y})${word.rotate ? ` rotate(${word.rotate})` : ''}" font-size="${word.size}" fill="${escapeXml(word.color)}">${escapeXml(word.text)}</text>`
    )
    .join('');

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Word cloud">` +
    `<rect width="${width}" height="${height}" fill="${escapeXml(background)}"/>` +
    `<g transform="translate(${width / 2} ${height / 2})" font-family="${escapeXml(fontFamily)}" font-weight="bold" text-anchor="middle">${texts}</g>` +
    `</svg>`
  );
}

/**
 * Draws the same layout onto a canvas at `scale`× its logical size. Because
 * every coordinate and font size is simply multiplied, text is re-rasterized
 * crisply at the larger size rather than an upscaled bitmap.
 */
export function drawWordCloudToCanvas(canvas: HTMLCanvasElement, result: CloudLayoutResult, scale: number, background: string): void {
  const { width, height, fontFamily, words } = result;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Canvas 2D context is unavailable');
  }

  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.setTransform(scale, 0, 0, scale, (width * scale) / 2, (height * scale) / 2);
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';

  for (const word of words) {
    context.save();
    context.translate(word.x, word.y);
    context.rotate((word.rotate * Math.PI) / 180);
    context.font = `bold ${word.size}px ${fontFamily}`;
    context.fillStyle = word.color;
    context.fillText(word.text, 0, 0);
    context.restore();
  }
}
