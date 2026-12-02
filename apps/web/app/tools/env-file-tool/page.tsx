import type { Metadata } from 'next';
import { ToolShell } from '@aakasa/tool-shell';
import { EnvFileTool } from './EnvFileTool';

const TITLE = '.env File Generator & Validator - Free Offline Tool | Aakasa Toolbox';
const DESCRIPTION =
  'Generate .env and .env.example files with correct quoting, or validate an existing .env for malformed lines, unmatched quotes and duplicate keys. Runs entirely offline in your browser — nothing you paste is ever sent anywhere.';
const CANONICAL_URL = 'https://aakasa.dev/tools/env-file-tool';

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

export default function EnvFileToolPage() {
  return (
    <ToolShell
      title=".env File Generator & Validator"
      description="Generate and validate .env files, entirely offline in your browser."
      category="developer"
      tier="free"
      relatedTools={['gitignore-generator', 'json-formatter', 'password-strength-checker']}
      faq={[
        {
          question: 'What is a .env file, and what format does it use?',
          answer:
            'A .env file stores a project\'s environment variables — configuration such as database URLs, API keys and feature flags — as plain text, one per line, so they can be kept out of the source code. The format is KEY=VALUE: names are conventionally UPPER_SNAKE_CASE (letters, digits and underscores, not starting with a digit), with no spaces around the equals sign. Lines starting with # are comments, and most loaders also accept an inline comment after a value ("PORT=3000 # http port"). A value only needs quotes when it contains something a loader or shell could misread — spaces, #, $, quotes or other special characters — so APP_NAME="My App" is quoted while PORT=3000 is not. Use double quotes normally, or single quotes to keep characters like $ and backslashes literal. The generator applies these rules automatically.',
        },
        {
          question: 'Is what I paste here ever sent, logged or stored?',
          answer:
            'No — never. .env files routinely contain real credentials, so this matters more here than for almost any other tool. Everything runs in your browser: no network request is made with what you type or paste, nothing is logged, nothing is written to browser storage, cookies or the clipboard unless you press a copy button, and no analytics event is recorded with it — not even a partial or hashed form. Reloading or closing the page erases it all. Downloads are generated locally from memory and saved straight to your device.',
        },
        {
          question: 'Should I commit my .env file to Git?',
          answer:
            'No. A real .env file should be listed in your .gitignore and never committed to version control: once a secret is pushed to a repository (even a private one, even in a commit you later delete) it should be treated as compromised and rotated. The standard practice is to commit a .env.example instead — the same variable names with empty or placeholder values — so teammates know which variables the project needs without seeing anyone\'s secrets. This tool generates both files for you, and the .gitignore Generator can create the ignore rule.',
        },
        {
          question: 'So is it really safe to paste my real .env here?',
          answer:
            'Yes, in the sense that matters here: your content stays on your device. This page does not transmit, log, store or analyze what you paste — it only parses the text in your browser to find formatting problems. One honest limit: the "placeholder" warnings are a very basic check for unfinished-looking values like changeme or your_key_here, not a secret scanner, so this tool cannot tell you whether a file contains real or leaked secrets.',
        },
      ]}
    >
      <EnvFileTool />
    </ToolShell>
  );
}
