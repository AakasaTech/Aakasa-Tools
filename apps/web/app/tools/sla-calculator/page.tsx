import type { Metadata } from 'next';
import { ToolShell } from '@aakasa/tool-shell';
import { SlaCalculator } from './SlaCalculator';

const TITLE = 'SLA / Uptime Calculator - Free Online Tool | Aakasa Toolbox';
const DESCRIPTION =
  'Calculate the downtime allowed by any SLA uptime percentage — per day, week, month, quarter and year — or work out your actual uptime from observed downtime. Free, in your browser, nothing uploaded.';
const CANONICAL_URL = 'https://aakasa.dev/tools/sla-calculator';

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

export default function SlaCalculatorPage() {
  return (
    <ToolShell
      title="SLA / Uptime Calculator"
      description="Calculate allowed downtime for any SLA uptime percentage, instantly."
      category="calculators"
      tier="free"
      relatedTools={['percentage-calculator', 'unit-converter', 'age-calculator']}
      faq={[
        {
          question: 'What do "two nines", "three nines" and "five nines" mean?',
          answer:
            'The "nines" are shorthand for an uptime percentage: 99% is two nines, 99.9% is three nines, 99.99% is four nines, and so on. Each extra nine cuts the allowed downtime to one tenth, so the allowance shrinks dramatically. Over a year, 99% allows about 3.65 days of downtime, 99.9% about 8.77 hours, 99.99% about 52.6 minutes, 99.999% about 5.26 minutes, and 99.9999% only about 31.6 seconds. Going from one nine to the next sounds like a tiny change on paper, but it can mean a very different (and much more expensive) level of engineering: redundancy, automated failover and round-the-clock on-call.',
        },
        {
          question: 'What time-period convention does this calculator use?',
          answer:
            'One assumption drives everything: a year is 365.25 days (31,557,600 seconds), which averages in leap years and is the usual convention for "nines" tables. A day is 24 hours and a week is 7 days. A month is one twelfth of that year (30.4375 days) and a quarter is one quarter of it (91.3125 days), so 12 months and 4 quarters always add up to exactly one year. These are average lengths, not calendar months — a real 28-day February or 31-day July will differ slightly, and a year of exactly 365 days gives a result about 0.07% shorter than the one shown here.',
        },
        {
          question: 'Does this match what my SLA contract actually promises?',
          answer:
            'Not necessarily. This tool computes the pure mathematical allowance for an uptime percentage over a period of time. Real SLAs usually define downtime much more narrowly and add exclusions — scheduled maintenance windows, force majeure, problems caused by the customer, third-party outages, partial degradations that do not count as "down" — and they often measure over a specific calendar month or in fixed intervals, with credits as the remedy. Use the numbers here to understand and compare targets, and read the actual contract for how your provider measures and compensates.',
        },
        {
          question: 'Is my data uploaded or stored anywhere?',
          answer:
            'No. The calculation is simple arithmetic that runs entirely in your browser. Nothing you enter is sent to a server, saved or logged.',
        },
      ]}
    >
      <SlaCalculator />
    </ToolShell>
  );
}
