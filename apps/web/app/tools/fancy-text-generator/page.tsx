import type { Metadata } from 'next';
import { ToolShell } from '@aakasa/tool-shell';
import { FancyTextGenerator } from './FancyTextGenerator';

const TITLE = 'Fancy Text Generator - Free Online Tool | Aakasa Toolbox';
const DESCRIPTION =
  'Convert text into stylish Unicode fonts for bios, captions, and more. Bold, script, gothic, bubble, upside-down and more — free, in your browser, nothing uploaded.';
const CANONICAL_URL = 'https://aakasa.dev/tools/fancy-text-generator';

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

export default function FancyTextGeneratorPage() {
  return (
    <ToolShell
      title="Fancy Text Generator"
      description="Convert text into stylish Unicode fonts for bios, captions, and more."
      category="text-writing"
      tier="free"
      relatedTools={['case-converter', 'ascii-art-generator', 'social-post-previewer']}
      faq={[
        {
          question: 'How does fancy text actually work?',
          answer:
            'Plain text cannot be bold, italic or cursive — it has no styling at all; fonts are applied by the app showing it. So this tool does not style your text. Instead, Unicode happens to contain whole alphabets of look-alike letters (a mathematical bold "𝐀", a script "𝒜", a gothic "𝔄", a circled "Ⓐ" and so on), and each one is its own separate character with its own code number. The tool swaps every letter you type for the matching look-alike. Because the result is real characters, not formatting, it survives copy and paste into places that strip all styling. A few styles use other tricks: strikethrough and underline add an invisible "combining" line character after each letter, and upside-down text swaps each letter for a rotated look-alike and also reverses the order, so it reads correctly when turned around.',
        },
        {
          question: 'Where does fancy text work, and where might it break?',
          answer:
            'Most social media bios, captions, display names and chat or messaging apps accept any Unicode text and display these characters fine. It can fail where text is filtered or the device is old: some sites and forms only allow basic letters and numbers, search engines and spellcheckers will not match "𝐡𝐞𝐥𝐥𝐨" to "hello", and a device or font that lacks a particular character shows an empty box (a "missing character" square) or a blank instead. Newer or rarer characters, such as some small-caps, superscript and squared letters, are the most likely to be missing on older systems. Styles also have gaps: for example script, italic and fraktur have no styled digits, and small caps has no "x", so those characters are kept as plain text. Check the result on the platform you are posting to before relying on it.',
        },
        {
          question: 'Is fancy text accessible? What about screen readers?',
          answer:
            'Often not, and this is worth taking seriously. Because styled letters are technically different characters rather than ordinary letters with a visual effect, a screen reader may not treat them as the word you meant. Depending on the reader and the style, it may spell out every character by its Unicode name ("mathematical bold capital H"), skip the characters altogether, or read each letter one by one so a word is not recognised. Upside-down, circled, squared and combining-line styles are usually the hardest to follow. Fancy text can also break search, translation tools and copy-and-paste for people who rely on them. Use it for decoration only — a flourish in a bio or a caption — and never for anything essential, such as a name, a call to action, a date, contact details or instructions. If it matters that everyone can read it, keep it as plain text.',
        },
        {
          question: 'Is my text uploaded or stored anywhere?',
          answer:
            'No. Every conversion happens in your browser as you type, using a simple lookup table. Nothing you enter is sent to a server, saved, or logged,.',
        },
      ]}
    >
      <FancyTextGenerator />
    </ToolShell>
  );
}
