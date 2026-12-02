import type { Metadata } from 'next';
import { ToolShell } from '@aakasa/tool-shell';
import { PomodoroTimer } from './PomodoroTimer';

const TITLE = 'Pomodoro Timer - Free Online Focus Timer | Aakasa Toolbox';
const DESCRIPTION =
  'A simple, customizable Pomodoro focus timer, free. Focus and break sessions, long breaks, sound and desktop alerts, and a live countdown in your tab title — all in your browser.';
const CANONICAL_URL = 'https://aakasa.dev/tools/pomodoro-timer';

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

export default function PomodoroTimerPage() {
  return (
    <ToolShell
      title="Pomodoro Timer"
      description="A simple, customizable Pomodoro focus timer, free."
      category="text-writing"
      tier="free"
      relatedTools={['random-picker-wheel', 'word-counter', 'age-calculator']}
      faq={[
        {
          question: 'What is the Pomodoro Technique?',
          answer:
            'It is a time-management method where you work in short, focused intervals separated by breaks. Traditionally you focus for 25 minutes, take a 5-minute break, and after four focus sessions take a longer break of 15 to 30 minutes. The idea is that a fixed, short window makes it easier to start and to stay on one task, and the regular breaks keep you fresh. The lengths here default to 25 / 5 / 15 minutes with a long break after 4 sessions, and you can change all of them.',
        },
        {
          question: 'Does the timer stay accurate if I switch to another tab?',
          answer:
            'Yes. The timer does not count down by adding up ticks, which browsers slow or pause in background tabs. Instead, when a session starts it records the exact moment it should end and, every time it updates, works out the time left by comparing the current clock with that end time. So even if the browser delays updates while the tab is hidden, the time shown is correct the moment you look. The tab title also shows the remaining time (for example "24:35 - Focus") so you can read it from any tab. One honest caveat: the sound and notification fire when the page next gets a chance to run, and a browser that is aggressively throttling a long-hidden tab can occasionally make that a little late — the time itself is never wrong.',
        },
        {
          question: 'Will I get a notification if the browser is minimized or I am in another app?',
          answer:
            'If you tick "Desktop notification when a session ends", your browser will ask for permission once — nothing is requested until you do. After you allow it, a notification appears when a session ends while you are away from the page. This depends on your browser and operating system settings (such as Focus or Do Not Disturb modes), and some mobile browsers do not support page notifications at all. The end-of-session sound plays regardless, unless muted, as long as the page is open.',
        },
        {
          question: 'Is my data stored or sent anywhere?',
          answer:
            'No. The timer runs entirely in your browser and nothing is sent to a server. Your settings (session lengths and the on/off options) are remembered in your browser\'s local storage on your own device so they are there next time; clear your site data to remove them.',
        },
      ]}
    >
      <PomodoroTimer />
    </ToolShell>
  );
}
