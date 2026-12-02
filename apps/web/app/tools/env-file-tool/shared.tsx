import type { ReactNode } from 'react';
import Link from 'next/link';

export const INPUT_CLASS =
  'rounded-md border border-ink/15 bg-paper px-3 py-2 font-mono text-sm text-ink dark:border-paper/15 dark:bg-ink dark:text-paper';

/** Prominent privacy statement shown above both modes — .env files routinely hold real credentials. */
export function PrivacyBanner() {
  return (
    <div
      role="note"
      className="rounded-lg border-y border-r border-l-4 border-l-success border-ink/10 bg-success/5 p-4 text-sm text-ink dark:border-paper/10 dark:text-paper"
    >
      <p className="font-medium">
        Your .env content never leaves this page — it is safe to paste real values here.
      </p>
      <p className="mt-1 text-ink/80 dark:text-paper/80">
        .env files usually contain real secrets: API keys, database passwords, tokens. This tool runs entirely in your
        browser. Nothing you type or paste is sent over the network, logged, saved or stored — not on a server, not in
        your browser&apos;s storage — and no analytics event is ever recorded with it, not even partially or in hashed form.
        Reloading or closing the page erases everything.
      </p>
    </div>
  );
}

/** A relevant safety reminder for this tool's audience, with a link to the .gitignore generator. */
export function GitignoreReminder() {
  return (
    <p className="rounded-lg border border-ink/10 p-3 text-xs text-ink/70 dark:border-paper/10 dark:text-paper/70">
      <strong className="text-ink dark:text-paper">Keep .env out of version control.</strong> Add <span className="font-mono">.env</span>{' '}
      to your <span className="font-mono">.gitignore</span> and commit only <span className="font-mono">.env.example</span> —
      once a secret is pushed to a repository it should be treated as compromised. Need a starting point? Try the{' '}
      <Link href="/tools/gitignore-generator" prefetch={false} className="text-accent underline">
        .gitignore Generator
      </Link>
      .
    </p>
  );
}

export function OutputBlock({
  title,
  content,
  emptyText,
  actions,
}: {
  title: string;
  content: string;
  emptyText: string;
  actions: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-mono text-sm font-medium text-ink dark:text-paper">{title}</h2>
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      </div>
      <pre
        aria-label={`${title} preview`}
        className="min-h-[5rem] overflow-x-auto whitespace-pre rounded-lg border border-ink/10 bg-ink/5 p-3 font-mono text-sm text-ink dark:border-paper/10 dark:bg-paper/5 dark:text-paper"
      >
        {content === '' ? <span className="font-sans text-ink/40 dark:text-paper/40">{emptyText}</span> : content}
      </pre>
    </div>
  );
}
