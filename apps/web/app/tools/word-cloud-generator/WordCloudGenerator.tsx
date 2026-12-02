'use client';

import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Button, Checkbox, Slider } from '@aakasa/ui';
import { extractWordFrequencies } from './utils/extractWordFrequencies';
import { CLOUD_BACKGROUND, COLOR_SCHEME_LABELS, getWordColors, type ColorScheme } from './utils/wordCloudColors';
import {
  drawWordCloudToCanvas,
  layoutWordCloud,
  wordCloudToSvg,
  type CloudLayoutResult,
  type CloudOrientation,
  type CloudShape,
} from './utils/renderWordCloud';

const CLOUD_WIDTH = 900;
const CLOUD_HEIGHT = 560;
const PNG_EXPORT_SCALE = 3;
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

const FONT_OPTIONS = [
  { id: 'sans', label: 'Sans-serif', family: "'Helvetica Neue', Helvetica, Arial, sans-serif" },
  { id: 'serif', label: 'Serif', family: "Georgia, 'Times New Roman', serif" },
  { id: 'rounded', label: 'Rounded', family: "'Trebuchet MS', Verdana, sans-serif" },
  { id: 'impact', label: 'Bold display', family: "Impact, 'Arial Black', sans-serif" },
  { id: 'mono', label: 'Monospace', family: "'Courier New', Courier, monospace" },
] as const;

const SAMPLE_TEXT = `Design systems help teams build consistent products faster. A good design system combines components, tokens, and documentation so designers and developers share one language. Typography, color, spacing, and layout rules turn into reusable components that scale across every product.

Teams adopt a design system to reduce duplicated work. Developers reuse components instead of rebuilding buttons and forms. Designers focus on user experience, accessibility, and research rather than pixel details. Accessibility matters in every component: contrast, keyboard navigation, and clear focus states.

Good documentation makes a design system useful. Examples, guidelines, and code snippets show how each component behaves. Governance keeps the system healthy as the product grows, with contributions, reviews, and versioning. Over time the design system becomes the foundation of the product, the brand, and the culture of the team.

Performance, testing, and automation protect quality. Visual regression tests catch changes early. Tokens make themes, dark mode, and branding simple to update. A shared system means faster delivery, better quality, and happier users across web and mobile.`;

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timeout);
  }, [value, delayMs]);
  return debounced;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

const SELECT_CLASSES =
  'rounded-md border border-ink/10 bg-paper px-2 py-1.5 text-sm text-ink dark:border-paper/10 dark:bg-ink dark:text-paper';

export function WordCloudGenerator() {
  const [text, setText] = useState(SAMPLE_TEXT);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [excludeStopWords, setExcludeStopWords] = useState(true);
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [maxWords, setMaxWords] = useState(100);
  const [colorScheme, setColorScheme] = useState<ColorScheme>('vibrant');
  const [fontId, setFontId] = useState<(typeof FONT_OPTIONS)[number]['id']>('sans');
  const [shape, setShape] = useState<CloudShape>('rectangle');
  const [orientation, setOrientation] = useState<CloudOrientation>('mixed');
  const [seed, setSeed] = useState(1);
  const [result, setResult] = useState<CloudLayoutResult | null>(null);
  const [layingOut, setLayingOut] = useState(false);
  const [layoutError, setLayoutError] = useState<string | null>(null);

  const debouncedText = useDebouncedValue(text, 300);
  const fontFamily = FONT_OPTIONS.find((option) => option.id === fontId)!.family;

  const frequencies = useMemo(
    () => extractWordFrequencies(debouncedText, { maxWords, excludeStopWords, caseSensitive }),
    [debouncedText, maxWords, excludeStopWords, caseSensitive]
  );

  const cloudWords = useMemo(() => {
    const colors = getWordColors(colorScheme, frequencies.length);
    return frequencies.map((entry, index) => ({ text: entry.text, count: entry.count, color: colors[index]! }));
  }, [frequencies, colorScheme]);

  // d3-cloud rasterizes text on a <canvas>, so layout can only run in the browser — an effect, never the render body.
  useEffect(() => {
    let cancelled = false;
    if (cloudWords.length === 0) {
      setResult(null);
      setLayingOut(false);
      return;
    }

    setLayingOut(true);
    setLayoutError(null);
    layoutWordCloud(
      cloudWords,
      { width: CLOUD_WIDTH, height: CLOUD_HEIGHT, fontFamily, shape, orientation, seed },
      () => cancelled
    )
      .then((layout) => {
        if (!cancelled && layout) {
          setResult(layout);
          setLayingOut(false);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLayoutError(error instanceof Error ? error.message : 'Could not lay out the word cloud.');
          setLayingOut(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [cloudWords, fontFamily, shape, orientation, seed]);

  const svgMarkup = useMemo(() => (result ? wordCloudToSvg(result, CLOUD_BACKGROUND) : ''), [result]);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError(`That file is ${(file.size / 1024 / 1024).toFixed(1)} MB — please use a .txt file under 2 MB.`);
      return;
    }
    try {
      setText(await file.text());
      setUploadError(null);
    } catch {
      setUploadError('Could not read that file as text.');
    }
  }

  function handleShuffle() {
    setSeed(Math.floor(Math.random() * 0x7fffffff) + 1);
  }

  function handleDownloadSvg() {
    if (!svgMarkup) return;
    downloadBlob(new Blob([svgMarkup], { type: 'image/svg+xml' }), 'word-cloud.svg');
  }

  function handleDownloadPng() {
    if (!result) return;
    const canvas = document.createElement('canvas');
    drawWordCloudToCanvas(canvas, result, PNG_EXPORT_SCALE, CLOUD_BACKGROUND);
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'word-cloud.png');
    }, 'image/png');
  }

  const hasWords = frequencies.length > 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-xs text-ink/50 dark:text-paper/50">
          <span>Text</span>
          <span>{text.length.toLocaleString()} chars</span>
        </div>
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          spellCheck={false}
          placeholder="Paste or type text here, or upload a .txt file…"
          aria-label="Text to turn into a word cloud"
          className="h-48 w-full resize-y rounded-md border border-ink/10 bg-paper p-3 font-mono text-sm text-ink outline-none focus:border-accent dark:border-paper/10 dark:bg-ink dark:text-paper"
        />
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="file"
            accept=".txt,text/plain"
            onChange={(event) => void handleFileChange(event)}
            aria-label="Upload a .txt file"
            className="text-xs text-ink/70 file:mr-2 file:rounded-md file:border-0 file:bg-ink/5 file:px-3 file:py-1.5 file:text-sm file:text-ink hover:file:bg-ink/10 dark:text-paper/70 dark:file:bg-paper/10 dark:file:text-paper"
          />
          <Button variant="ghost" size="sm" onClick={() => setText(SAMPLE_TEXT)}>
            Sample
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setText('')} disabled={!text}>
            Clear
          </Button>
        </div>
        {uploadError && (
          <p role="alert" className="text-xs text-danger">
            {uploadError}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-x-6 gap-y-4 rounded-lg border border-ink/10 p-4 dark:border-paper/10 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <Checkbox
            label="Exclude common words (the, is, and…)"
            checked={excludeStopWords}
            onChange={(event) => setExcludeStopWords(event.target.checked)}
          />
          <Checkbox
            label="Case-sensitive (count “Word” and “word” separately)"
            checked={caseSensitive}
            onChange={(event) => setCaseSensitive(event.target.checked)}
          />
          <Slider label="Max words" min={20} max={150} step={5} value={maxWords} onChange={setMaxWords} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-xs text-ink/50 dark:text-paper/50">
            Colors
            <select value={colorScheme} onChange={(event) => setColorScheme(event.target.value as ColorScheme)} className={SELECT_CLASSES}>
              {(Object.keys(COLOR_SCHEME_LABELS) as ColorScheme[]).map((scheme) => (
                <option key={scheme} value={scheme}>
                  {COLOR_SCHEME_LABELS[scheme]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-ink/50 dark:text-paper/50">
            Font
            <select value={fontId} onChange={(event) => setFontId(event.target.value as typeof fontId)} className={SELECT_CLASSES}>
              {FONT_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-ink/50 dark:text-paper/50">
            Shape
            <select value={shape} onChange={(event) => setShape(event.target.value as CloudShape)} className={SELECT_CLASSES}>
              <option value="rectangle">Rectangular</option>
              <option value="ellipse">Circular / elliptical</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-ink/50 dark:text-paper/50">
            Word orientation
            <select value={orientation} onChange={(event) => setOrientation(event.target.value as CloudOrientation)} className={SELECT_CLASSES}>
              <option value="mixed">Mixed horizontal &amp; vertical</option>
              <option value="horizontal">Horizontal only</option>
            </select>
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleShuffle} disabled={!hasWords}>
            Shuffle layout
          </Button>
          <Button size="sm" onClick={handleDownloadPng} disabled={!result || result.words.length === 0}>
            Download PNG
          </Button>
          <Button variant="secondary" size="sm" onClick={handleDownloadSvg} disabled={!result || result.words.length === 0}>
            Download SVG
          </Button>
          <span className="text-xs text-ink/40 dark:text-paper/40">
            PNG exports at {CLOUD_WIDTH * PNG_EXPORT_SCALE}×{CLOUD_HEIGHT * PNG_EXPORT_SCALE}px; SVG is resolution-independent.
          </span>
        </div>

        <div className="overflow-hidden rounded-md border border-ink/10 dark:border-paper/10" style={{ backgroundColor: CLOUD_BACKGROUND }}>
          {hasWords && svgMarkup ? (
            <div
              aria-busy={layingOut}
              className={`[&_svg]:block [&_svg]:h-auto [&_svg]:w-full ${layingOut ? 'opacity-60' : ''}`}
              // Built by wordCloudToSvg from numbers plus XML-escaped words — never raw user markup.
              dangerouslySetInnerHTML={{ __html: svgMarkup }}
            />
          ) : (
            <div className="flex items-center justify-center text-sm text-ink/50" style={{ aspectRatio: `${CLOUD_WIDTH} / ${CLOUD_HEIGHT}` }}>
              {hasWords ? 'Generating word cloud…' : 'Add some text to generate a word cloud.'}
            </div>
          )}
        </div>

        {layoutError && (
          <p role="alert" className="text-xs text-danger">
            {layoutError}
          </p>
        )}

        {result && (
          <p role="status" className="text-xs text-ink/50 dark:text-paper/50">
            {result.words.length} of {frequencies.length} words placed.
            {result.dropped.length > 0 && (
              <>
                {' '}
                {result.dropped.length} didn&apos;t fit without overlapping and {result.dropped.length === 1 ? 'was' : 'were'} left out (
                {result.dropped.slice(0, 8).join(', ')}
                {result.dropped.length > 8 ? ', …' : ''}). Try fewer words, horizontal orientation, or Shuffle.
              </>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
