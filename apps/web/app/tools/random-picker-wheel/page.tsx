import type { Metadata } from 'next';
import { ToolShell } from '@aakasa/tool-shell';
import { RandomPickerWheel } from './RandomPickerWheel';

const TITLE = 'Wheel of Names / Random Picker - Free Online Tool | Aakasa Toolbox';
const DESCRIPTION =
  'Spin a wheel to randomly pick a name, free and fair. Cryptographically secure randomness, weighted entries, and remove-after-pick — all in your browser.';
const CANONICAL_URL = 'https://aakasa.dev/tools/random-picker-wheel';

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

export default function RandomPickerWheelPage() {
  return (
    <ToolShell
      title="Wheel of Names / Random Picker"
      description="Spin a wheel to randomly pick a name, free and fair."
      category="text-writing"
      tier="free"
      relatedTools={['random-data-generator', 'password-generator', 'business-name-generator']}
      faq={[
        {
          question: 'Is the wheel really random, or just an animation?',
          answer:
            'It is really random. The moment you press Spin, the winner is chosen by your browser\'s cryptographically secure random number generator (the Web Crypto API\'s crypto.getRandomValues) — the same standard the Password Generator and other security-minded tools here rely on, and never the weaker Math.random(). Only after the winner is already decided does the wheel start moving, and the spin is simply a smooth, pre-calculated rotation that ends with the winning segment under the pointer. The animation does not influence the result in any way; it is a visual reveal of a fair draw that has already happened. Selection is also unbiased: random values that would favour some entries are discarded and re-drawn rather than folded in unevenly.',
        },
        {
          question: 'What can I use a random wheel for?',
          answer:
            'Anything where you want a fair, visible pick: raffles and giveaways, choosing who goes first or who presents next, splitting people into teams, assigning chores, picking a winner from a list of entries, or settling a "where shall we eat" debate. To rank several winners (1st, 2nd and 3rd place) turn on "Remove winner after each pick" so that each spin draws from the people who are left, and use the spin history to see the order of picks.',
        },
        {
          question: 'How do weighted entries work?',
          answer:
            'Add "x3" after a name (for example "Alice x3") or use the Weight box in the entry-by-entry view to give an entry that many tickets. An entry with 3 tickets is exactly three times as likely to win as one with 1, and its slice of the wheel is three times as wide. With no weight, every entry gets one ticket, so the default is equal odds. Weights are whole numbers from 1 to 1,000. Behind the scenes the tool adds up all tickets, picks one ticket number uniformly at random, and awards the win to the entry that owns that ticket.',
        },
        {
          question: 'Is my list uploaded or stored anywhere?',
          answer:
            'No. Your entries, the random draw, the wheel drawing and the spin history all stay in your browser. Nothing is sent to a server, saved, or logged, and the list is gone when you close or reload the page.',
        },
      ]}
    >
      <RandomPickerWheel />
    </ToolShell>
  );
}
