import { getLabelColor } from './wheelColors';

/**
 * Wheel geometry, drawing and spin math.
 *
 * Angle convention used everywhere in this file: radians, measured
 * CLOCKWISE from the top (12 o'clock) of the wheel at rotation 0. The
 * pointer is fixed at the top. Rotating the wheel by θ clockwise moves a
 * point at wheel-angle `a` to `a + θ`, so a point sits under the pointer
 * when (a + θ) ≡ 0 (mod 2π).
 */

export interface WheelEntry {
  name: string;
  weight: number;
}

export interface SegmentArc {
  start: number;
  end: number;
}

export interface SpinAnimation {
  finalRotation: number;
  /** Milliseconds. */
  duration: number;
}

export interface SpinAnimationOptions {
  /** Short, nearly-still reveal for people who prefer reduced motion. */
  reducedMotion?: boolean;
}

export const TAU = Math.PI * 2;
export const WHEEL_LOGICAL_SIZE = 600;

const FULL_TURNS = 6;
const SPIN_DURATION_MS = 5000;
const REDUCED_MOTION_DURATION_MS = 700;

function mod(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

/** Each entry's slice of the circle, proportional to its weight. */
export function getSegmentArcs(entries: readonly WheelEntry[]): SegmentArc[] {
  const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
  if (total <= 0) return [];
  const arcs: SegmentArc[] = [];
  let cursor = 0;
  for (const entry of entries) {
    const size = (entry.weight / total) * TAU;
    arcs.push({ start: cursor, end: cursor + size });
    cursor += size;
  }
  // Absorb floating-point drift so the last segment closes the circle exactly.
  const last = arcs[arcs.length - 1];
  if (last) last.end = TAU;
  return arcs;
}

/**
 * The wheel-angle of a point inside the given segment. `fraction` (0–1) says
 * how far through the segment: callers pass something away from the edges so
 * the pointer never rests on a boundary between two segments.
 */
export function getTargetAngle(entries: readonly WheelEntry[], index: number, fraction: number): number {
  const arc = getSegmentArcs(entries)[index];
  if (!arc) {
    throw new RangeError(`No segment at index ${index}`);
  }
  return arc.start + (arc.end - arc.start) * fraction;
}

/** Which segment is under the pointer at a given rotation — the inverse of the spin math, used to double-check landings. */
export function getSegmentAtPointer(entries: readonly WheelEntry[], rotation: number): number {
  const angle = mod(-rotation, TAU);
  const arcs = getSegmentArcs(entries);
  const index = arcs.findIndex((arc) => angle >= arc.start && angle < arc.end);
  return index === -1 ? arcs.length - 1 : index;
}

/**
 * Computes where a spin should end. The winner is already decided before
 * this is called; this only works out how far to turn the wheel so that
 * `targetSegmentAngle` (a wheel-angle inside the winning segment) ends up
 * exactly under the pointer after several full turns.
 *
 * finalRotation = currentRotation
 *               + FULL_TURNS full rotations
 *               + the extra turn (0 ≤ x < 2π) needed to align the target.
 */
export function calculateSpinAnimation(
  targetSegmentAngle: number,
  currentRotation: number,
  options: SpinAnimationOptions = {}
): SpinAnimation {
  const fullTurns = options.reducedMotion ? 1 : FULL_TURNS;
  const alignment = mod(-targetSegmentAngle - currentRotation, TAU);
  return {
    finalRotation: currentRotation + fullTurns * TAU + alignment,
    duration: options.reducedMotion ? REDUCED_MOTION_DURATION_MS : SPIN_DURATION_MS,
  };
}

/** Fast start, long smooth deceleration to a stop. `t` runs 0 → 1. */
export function easeOutQuart(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - (1 - clamped) ** 4;
}

export function rotationAtProgress(startRotation: number, finalRotation: number, progress: number): number {
  return startRotation + (finalRotation - startRotation) * easeOutQuart(progress);
}

function fitLabel(context: CanvasRenderingContext2D, label: string, maxWidth: number): string {
  if (context.measureText(label).width <= maxWidth) return label;
  let text = label;
  while (text.length > 1 && context.measureText(`${text}…`).width > maxWidth) {
    text = text.slice(0, -1);
  }
  return `${text.trimEnd()}…`;
}

/**
 * Draws the wheel at rotation 0 onto the canvas, sized for sharp display.
 * The spin itself is a CSS rotation of this canvas, so the wheel is drawn
 * once per entry-list change rather than once per animation frame.
 */
export function drawWheelSegments(canvas: HTMLCanvasElement, entries: readonly WheelEntry[], colors: readonly string[]): void {
  const pixelRatio = Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, 2);
  const size = WHEEL_LOGICAL_SIZE;
  canvas.width = Math.round(size * pixelRatio);
  canvas.height = Math.round(size * pixelRatio);

  const context = canvas.getContext('2d');
  if (!context) return;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.clearRect(0, 0, size, size);

  const center = size / 2;
  const radius = center - 6;
  const arcs = getSegmentArcs(entries);

  if (arcs.length === 0) {
    context.beginPath();
    context.arc(center, center, radius, 0, TAU);
    context.fillStyle = '#E5E7EB';
    context.fill();
    context.lineWidth = 4;
    context.strokeStyle = '#9CA3AF';
    context.stroke();
    return;
  }

  const separatorWidth = arcs.length > 150 ? 0 : arcs.length > 60 ? 1 : 2;

  arcs.forEach((arc, index) => {
    // Canvas angle 0 points right; the wheel's angle 0 points up, hence -π/2.
    const canvasStart = arc.start - Math.PI / 2;
    const canvasEnd = arc.end - Math.PI / 2;
    const color = colors[index % colors.length] ?? '#5B6EF5';

    context.beginPath();
    context.moveTo(center, center);
    context.arc(center, center, radius, canvasStart, canvasEnd);
    context.closePath();
    context.fillStyle = color;
    context.fill();
    if (separatorWidth > 0) {
      context.lineWidth = separatorWidth;
      context.strokeStyle = '#FFFFFF';
      context.stroke();
    }
  });

  // Labels run along each segment's radius, reading from the rim inward.
  const hubRadius = 34;
  arcs.forEach((arc, index) => {
    const entry = entries[index];
    if (!entry) return;
    const span = arc.end - arc.start;
    const arcLengthAtLabel = span * radius * 0.6;
    const fontSize = Math.min(26, arcLengthAtLabel * 0.7);
    if (fontSize < 9) return;

    const color = colors[index % colors.length] ?? '#5B6EF5';
    const middle = (arc.start + arc.end) / 2 - Math.PI / 2;

    context.save();
    context.translate(center, center);
    context.rotate(middle);
    context.font = `600 ${fontSize}px 'Helvetica Neue', Helvetica, Arial, sans-serif`;
    context.textAlign = 'right';
    context.textBaseline = 'middle';
    context.fillStyle = getLabelColor(color);
    const available = radius - hubRadius - 22;
    context.fillText(fitLabel(context, entry.name, available), radius - 14, 0);
    context.restore();
  });

  // Outer ring and hub.
  context.beginPath();
  context.arc(center, center, radius, 0, TAU);
  context.lineWidth = 5;
  context.strokeStyle = '#111827';
  context.stroke();

  context.beginPath();
  context.arc(center, center, hubRadius, 0, TAU);
  context.fillStyle = '#FFFFFF';
  context.fill();
  context.lineWidth = 4;
  context.strokeStyle = '#111827';
  context.stroke();
}
