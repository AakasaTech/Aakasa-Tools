import type { Metadata } from 'next';
import { ToolShell } from '@aakasa/tool-shell';
import { ChangelogGenerator } from './ChangelogGenerator';

const TITLE = 'Changelog Generator - Free Keep a Changelog Tool | Aakasa Toolbox';
const DESCRIPTION =
  'Generate a well-structured CHANGELOG.md in the Keep a Changelog format — versions, dates, Added/Changed/Deprecated/Removed/Fixed/Security entries and an Unreleased section. Import an existing changelog to add a new version. Runs entirely in your browser.';
const CANONICAL_URL = 'https://aakasa.dev/tools/changelog-generator';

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

export default function ChangelogGeneratorPage() {
  return (
    <ToolShell
      title="Changelog Generator"
      description="Generate a well-structured CHANGELOG.md following the Keep a Changelog format."
      category="developer"
      tier="free"
      relatedTools={['readme-generator', 'gitignore-generator', 'license-generator']}
      faq={[
        {
          question: 'What is a changelog, and why keep one?',
          answer:
            'A changelog is a file (usually CHANGELOG.md in the project root) that lists the notable changes in each version of a project, newest first. It lets users and contributors see what changed between versions — new features, fixes, removals, security patches — without digging through commit history, which is full of noise like merge commits and tiny fixups. It is written for humans, so it also becomes the natural source for release notes.',
        },
        {
          question: 'What is the Keep a Changelog format?',
          answer:
            'Keep a Changelog (keepachangelog.com, by Olivier Lacan) is the widely used convention this tool follows. The file starts with a "# Changelog" title and an optional intro, then one "## [version] - YYYY-MM-DD" section per release, newest first, with an "## [Unreleased]" section at the top for changes not yet released. Inside a version, changes are grouped under "###" headings from a fixed set of six types: Added (new features), Changed (changes to existing functionality), Deprecated (soon-to-be removed features), Removed (now removed features), Fixed (bug fixes) and Security (vulnerabilities). A version can be marked [YANKED] if it was pulled, and version numbers can link to a comparison or release page through reference links at the bottom. This tool leaves out any category you have not filled in, writes the ones you have in the order above, and can import a changelog in this format so you can add a new version to it.',
        },
        {
          question: 'Do I have to use Semantic Versioning?',
          answer:
            'No. Changelogs are usually organised by version number, and Semantic Versioning (semver.org) is the most common scheme: MAJOR.MINOR.PATCH, such as 1.4.2 — bump MAJOR for breaking changes, MINOR for backwards-compatible features and PATCH for backwards-compatible fixes. The version field here shows a gentle hint when a number is not in that shape, but it never blocks you, because plenty of projects use other schemes such as calendar versioning (2024.05) and the format works just as well with them.',
        },
        {
          question: 'Is what I enter stored or uploaded anywhere?',
          answer:
            'No. Your versions, entries and any changelog you import are processed entirely in your browser: nothing is sent to a server, logged, or saved, and the live preview is generated locally. Reloading or closing the page clears it, so copy or download your CHANGELOG.md before you leave.',
        },
      ]}
    >
      <ChangelogGenerator />
    </ToolShell>
  );
}
