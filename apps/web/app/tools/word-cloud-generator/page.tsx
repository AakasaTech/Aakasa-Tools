import type { Metadata } from 'next';
import { ToolShell } from '@aakasa/tool-shell';
import { WordCloudGenerator } from './WordCloudGenerator';

const TITLE = 'Word Cloud Generator - Free Online Tool | Aakasa Toolbox';
const DESCRIPTION =
  'Turn any text into a visual word cloud, free. Export as PNG or SVG — everything runs in your browser, nothing is uploaded.';
const CANONICAL_URL = 'https://aakasa.dev/tools/word-cloud-generator';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: CANONICAL_URL,
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: CANONICAL_URL,
    siteName: 'Aakasa Toolbox',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function WordCloudGeneratorPage() {
  return (
    <ToolShell
      title="Word Cloud Generator"
      description="Turn any text into a visual word cloud, free."
      category="text-writing"
      tier="free"
      relatedTools={['word-counter', 'readability-analyzer', 'color-palette']}
      faq={[
        {
          question: 'How does word frequency determine size?',
          answer:
            'Every word is counted, and the more often a word appears, the larger it is drawn. Sizes follow the square root of the count rather than the raw count, so one very common word does not shrink every other word to an unreadable size. Words are then placed largest-first by the d3-cloud layout algorithm, which spirals each word outward from the middle until it finds a spot that does not overlap anything already placed.',
        },
        {
          question: 'How are common words like "the" and "is" handled?',
          answer:
            'Common words (stop words such as "the", "a", "is", "and") are excluded by default, so the cloud reflects the meaningful content of your text. This uses the same word list and tokenizer as the Word & Character Counter\'s keyword-density view. You can switch the filter off, and you can also choose whether "Word" and "word" count together (the default) or separately.',
        },
        {
          question: 'Why are some of my words missing from the cloud?',
          answer:
            'The cloud has a fixed boundary, and a word is only drawn if it fits without overlapping another. With a lot of words, the smallest ones may not fit — the tool tells you how many were left out and which. Lowering the max-words slider, using horizontal-only orientation, or pressing Shuffle (which tries a different arrangement) usually brings them back.',
        },
        {
          question: 'What export options are there, and is my text uploaded anywhere?',
          answer:
            'You can download the cloud as a PNG (rendered at three times the on-screen size for print and sharing) or as an SVG, which is a true vector file that scales to any size. SVG text uses your chosen font family by name, so it appears in the closest matching font installed on the device that opens it. Everything — counting, layout, and export — happens in your browser; your text is never uploaded or stored.',
        },
      ]}
    >
      <WordCloudGenerator />
    </ToolShell>
  );
}
