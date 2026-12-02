/**
 * Pure Keep a Changelog (https://keepachangelog.com/en/1.1.0/) Markdown
 * generation. No DOM, no network, no randomness.
 *
 * Structure produced (matching the convention's own CHANGELOG.md):
 *
 *   # Changelog
 *
 *   <optional intro>
 *
 *   ## [Unreleased]
 *
 *   ## [1.2.0] - 2024-03-01
 *
 *   ### Added
 *
 *   - ...
 *
 *   ### Fixed
 *
 *   - ...
 *
 *   [Unreleased]: https://example.com/compare/v1.2.0...HEAD
 *   [1.2.0]: https://example.com/releases/tag/v1.2.0
 *
 * Categories are always emitted in the convention's fixed order and are
 * omitted entirely when they have no (non-blank) entries.
 */

export const CHANGELOG_CATEGORIES = ['Added', 'Changed', 'Deprecated', 'Removed', 'Fixed', 'Security'] as const;

export type ChangelogCategory = (typeof CHANGELOG_CATEGORIES)[number];

export type VersionCategories = Record<ChangelogCategory, string[]>;

export interface VersionEntry {
  /** Free text, e.g. "1.2.0". Ignored when `unreleased` is true. */
  version: string;
  /** In-progress version, written as `## [Unreleased]` with no date. */
  unreleased: boolean;
  /** `YYYY-MM-DD`, or '' when there is no date. Ignored when unreleased. */
  date: string;
  /** Written as a trailing `[YANKED]` marker. Ignored when unreleased. */
  yanked: boolean;
  /** Optional URL for this version's reference-style link at the foot of the file. */
  link: string;
  categories: VersionCategories;
}

export const STANDARD_INTRO = [
  'All notable changes to this project will be documented in this file.',
  '',
  'The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),',
  'and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).',
].join('\n');

/** The official SemVer 2.0.0 regular expression (semver.org), without a leading "v". */
const SEMVER_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

export function isSemVer(version: string): boolean {
  return SEMVER_PATTERN.test(version.trim());
}

/** True for a real calendar date written as YYYY-MM-DD. */
export function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function emptyCategories(): VersionCategories {
  return { Added: [], Changed: [], Deprecated: [], Removed: [], Fixed: [], Security: [] };
}

export function createVersionEntry(overrides: Partial<VersionEntry> = {}): VersionEntry {
  return {
    version: '',
    unreleased: false,
    date: '',
    yanked: false,
    link: '',
    categories: emptyCategories(),
    ...overrides,
  };
}

/** Collapse any whitespace/newlines to single spaces: an entry is one bullet line. */
export function sanitizeEntryText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** The text that goes between the brackets of a version heading ('' = cannot be written). */
export function versionLabel(version: VersionEntry): string {
  if (version.unreleased) {
    return 'Unreleased';
  }
  return version.version.replace(/[[\]\r\n]/g, '').trim();
}

/** A link is only written when it is non-empty and has no whitespace (which would break the reference). */
export function isUsableLink(link: string): boolean {
  const trimmed = link.trim();
  return trimmed !== '' && !/\s/.test(trimmed);
}

/**
 * `extraReferences` are verbatim link reference definitions that aren't tied
 * to a version (e.g. "[@name]: https://github.com/name", kept from an
 * imported file so inline links in entries keep working). Blank lines are
 * ignored; they are written after the version links.
 */
export function buildChangelogMarkdown(versions: VersionEntry[], intro?: string, extraReferences: string[] = []): string {
  const blocks: string[] = ['# Changelog'];

  const introText = intro?.replace(/\r\n?/g, '\n').trim();
  if (introText) {
    blocks.push(introText);
  }

  const references: string[] = [];

  for (const version of versions) {
    const label = versionLabel(version);
    if (label === '') {
      continue;
    }

    let heading = `## [${label}]`;
    if (!version.unreleased) {
      const date = version.date.trim();
      if (date !== '') {
        heading += ` - ${date}`;
      }
      if (version.yanked) {
        heading += ' [YANKED]';
      }
    }
    blocks.push(heading);

    for (const category of CHANGELOG_CATEGORIES) {
      const items = version.categories[category].map(sanitizeEntryText).filter((item) => item !== '');
      if (items.length === 0) {
        continue;
      }
      blocks.push(`### ${category}`);
      blocks.push(items.map((item) => `- ${item}`).join('\n'));
    }

    if (isUsableLink(version.link)) {
      references.push(`[${label}]: ${version.link.trim()}`);
    }
  }

  for (const extra of extraReferences) {
    const line = extra.trim();
    if (line !== '') {
      references.push(line);
    }
  }

  if (references.length > 0) {
    blocks.push(references.join('\n'));
  }

  return `${blocks.join('\n\n')}\n`;
}
