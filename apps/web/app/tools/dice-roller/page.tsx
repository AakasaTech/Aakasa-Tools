import type { Metadata } from 'next';
import { ToolShell } from '@aakasa/tool-shell';
import { DiceRoller } from './DiceRoller';

const TITLE = 'Dice Roller & Coin Flip - Free Online Tool | Aakasa Toolbox';
const DESCRIPTION =
  'Roll dice or flip a coin, with support for tabletop gaming notation like 2d6+3. Fair, cryptographically secure randomness — free, in your browser, nothing uploaded.';
const CANONICAL_URL = 'https://aakasa.dev/tools/dice-roller';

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

export default function DiceRollerPage() {
  return (
    <ToolShell
      title="Dice Roller & Coin Flip"
      description="Roll dice or flip a coin, with support for tabletop gaming notation."
      category="text-writing"
      tier="free"
      relatedTools={['random-picker-wheel', 'random-data-generator', 'password-generator']}
      faq={[
        {
          question: 'What does dice notation like "2d6+3" mean?',
          answer:
            'It is the shorthand tabletop games use to say which dice to roll. "NdS" means roll N dice that each have S sides, so "2d6" is two six-sided dice added together, and "d20" is a single twenty-sided die. A number after a plus or minus is a modifier added to the total: "2d6+3" rolls two six-sided dice and adds 3 (a result from 5 to 15), and "4d6-1" rolls four and subtracts 1. You can chain several terms, such as "3d8+2d4" or "2d6+1d4+3", and even subtract dice ("1d20-1d4"). "d%" is a percentile die (d100). The Notation Roller shows every individual die and the final total, so you can see exactly how the number was reached.',
        },
        {
          question: 'Are the rolls really random and fair?',
          answer:
            'Yes. Every die and every coin flip uses your browser\'s cryptographically secure random number generator (the Web Crypto API\'s crypto.getRandomValues) — the same standard used by the Password Generator and Wheel of Names here, never the weaker Math.random(). The result is also mapped to each die\'s faces without bias: instead of the common shortcut of taking a remainder, which would make some faces very slightly more likely, any random value that would tip the odds is discarded and drawn again, so a d6, d20 or d100 gives every face exactly the same chance. The rolling animation is decoration only — the result is decided first and the animation just reveals it.',
        },
        {
          question: 'What are the limits, and what is not supported?',
          answer:
            'You can roll up to 100 dice in one expression, and each die can have 2 to 1,000 sides. Notation supports whole numbers combined with plus and minus only. Features some games use — keeping the highest or lowest dice, re-rolling, exploding dice, multiplication and brackets — are not supported, and the tool will tell you specifically which part of an expression it cannot handle rather than guessing.',
        },
        {
          question: 'Is my data uploaded or stored anywhere?',
          answer:
            'No. Rolls, flips and your history all happen in your browser. Nothing is sent to a server, saved or logged, and the history disappears when you close or reload the page.',
        },
      ]}
    >
      <DiceRoller />
    </ToolShell>
  );
}
