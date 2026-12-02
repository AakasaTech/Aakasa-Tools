/**
 * Soft, advisory hints about a list of versions. Nothing here blocks
 * generation — some projects deliberately use other versioning schemes, so
 * these are suggestions only.
 */

import { isSemVer, isUsableLink, versionLabel, type VersionEntry } from './generateChangelog';

export interface ChangelogHints {
  /** One array of hint strings per version, same order as the input. */
  perVersion: string[][];
  /** Hints about the list as a whole (ordering, multiple Unreleased sections). */
  overall: string[];
}

export function getChangelogHints(versions: VersionEntry[]): ChangelogHints {
  const labelCounts = new Map<string, number>();
  for (const version of versions) {
    const label = versionLabel(version).toLowerCase();
    if (label !== '') {
      labelCounts.set(label, (labelCounts.get(label) ?? 0) + 1);
    }
  }

  const perVersion = versions.map((version): string[] => {
    const hints: string[] = [];
    const label = versionLabel(version);

    if (!version.unreleased) {
      if (/[[\]]/.test(version.version)) {
        hints.push('Square brackets are removed from the version number in the output.');
      }
      if (label === '') {
        hints.push('Enter a version number — a version without one is left out of the file.');
      } else if (!isSemVer(label)) {
        hints.push(
          'Not in MAJOR.MINOR.PATCH form (for example 1.2.0). That is fine if your project uses a different versioning scheme.',
        );
      }
      if (label !== '' && version.date.trim() === '') {
        hints.push('Keep a Changelog expects a release date (YYYY-MM-DD).');
      }
    }

    if (label !== '' && (labelCounts.get(label.toLowerCase()) ?? 0) > 1) {
      hints.push('Another version uses the same number.');
    }

    const link = version.link.trim();
    if (link !== '') {
      if (!isUsableLink(link)) {
        hints.push('This link contains spaces, so it is left out of the file.');
      } else if (!/^https?:\/\//i.test(link)) {
        hints.push('This link does not start with http:// or https://.');
      }
    }

    return hints;
  });

  const overall: string[] = [];

  const unreleasedIndexes = versions.flatMap((version, index) => (version.unreleased ? [index] : []));
  if (unreleasedIndexes.length > 1) {
    overall.push('More than one version is marked Unreleased — Keep a Changelog has a single Unreleased section.');
  }
  const firstUnreleased = unreleasedIndexes[0];
  if (firstUnreleased !== undefined && firstUnreleased > 0) {
    overall.push('Keep a Changelog keeps the Unreleased section at the top of the file.');
  }

  const dated = versions.filter((version) => !version.unreleased && version.date.trim() !== '');
  for (let index = 1; index < dated.length; index += 1) {
    const previous = dated[index - 1];
    const next = dated[index];
    if (previous && next && next.date > previous.date) {
      overall.push('Versions are not in reverse-chronological order (newest first). "Sort newest first" can fix that.');
      break;
    }
  }

  return { perVersion, overall };
}

/**
 * Unreleased first, then dated releases newest-first (stable for equal dates),
 * then any undated releases in their existing order.
 */
export function sortNewestFirst<T extends VersionEntry>(versions: T[]): T[] {
  const unreleased = versions.filter((version) => version.unreleased);
  const dated = versions
    .filter((version) => !version.unreleased && version.date.trim() !== '')
    .map((version, position) => ({ version, position }))
    .sort((a, b) => (a.version.date < b.version.date ? 1 : a.version.date > b.version.date ? -1 : a.position - b.position))
    .map((item) => item.version);
  const undated = versions.filter((version) => !version.unreleased && version.date.trim() === '');
  return [...unreleased, ...dated, ...undated];
}
