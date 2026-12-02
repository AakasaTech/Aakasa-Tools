/**
 * Conservative reverse parse of a Keep a Changelog formatted CHANGELOG.md.
 *
 * Philosophy: it is better to refuse than to silently drop or garble content.
 * The editor can only represent versions made of the six standard categories
 * holding single-line bullet entries (plus an intro and per-version link
 * references). Anything else inside a version — nested lists, prose under a
 * version, unknown `###` headings, tables, code fences, HTML — makes the whole
 * parse fail with an error naming the line, so the caller can offer a
 * freeform fallback instead of an incorrect structured import.
 *
 * Deliberate, disclosed normalisations (reported through `notes`):
 *  - `*` / `+` bullets become `-`; a bullet wrapped over several lines is
 *    joined into one line (Markdown renders it identically).
 *  - Headings without brackets (`## 1.0.0 - 2020-01-01`) gain brackets.
 *  - A `# CHANGELOG` / `# Change Log` title is normalised to `# Changelog`.
 *  - A missing title is added on export.
 */

import {
  CHANGELOG_CATEGORIES,
  createVersionEntry,
  isValidIsoDate,
  versionLabel,
  type ChangelogCategory,
  type VersionEntry,
} from './generateChangelog';

export interface ParsedChangelog {
  versions: VersionEntry[];
  intro?: string;
  /** Link reference definitions that don't belong to a version, verbatim (e.g. "[@name]: https://…"). */
  extraReferences?: string[];
  /** Plain-language notes about things that were normalised during the parse. */
  notes: string[];
}

export interface ChangelogParseError {
  error: string;
}

const TITLE_PATTERN = /^change\s?-?log$/i;
const VERSION_HEADING = /^##\s+(?:\[([^\]]+)\]|([^\s[\]]+))(?:\s+[-–]\s+(\S+))?(\s+\[YANKED\])?\s*$/i;
const FENCE = /^\s*(```|~~~)/;
const BULLET = /^[-*+]\s+(.*)$/;
const NESTED_LIST = /^\s+(?:[-*+]|\d+[.)])\s/;
const NUMBERED_LIST = /^\d+[.)]\s/;
const REFERENCE = /^\[([^\]]+)\]:\s+(\S+)\s*$/;

const CATEGORY_BY_LOWERCASE = new Map<string, ChangelogCategory>(
  CHANGELOG_CATEGORIES.map((category) => [category.toLowerCase(), category]),
);

function snippet(text: string): string {
  const trimmed = text.trim();
  return trimmed.length > 60 ? `${trimmed.slice(0, 57)}…` : trimmed;
}

function findFirstVersionHeading(lines: string[]): number {
  let inFence = false;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    if (FENCE.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (!inFence && /^##(?!#)\s/.test(line)) {
      return index;
    }
  }
  return -1;
}

export function parseExistingChangelog(markdown: string): ParsedChangelog | ChangelogParseError {
  const lines = markdown.replace(/^﻿/, '').replace(/\r\n?/g, '\n').split('\n');

  if (lines.every((line) => line.trim() === '')) {
    return { error: 'There is nothing to import — the pasted text is empty.' };
  }

  const firstVersion = findFirstVersionHeading(lines);
  if (firstVersion === -1) {
    return {
      error:
        'No version headings were found. Expected headings like "## [1.0.0] - 2024-01-31" or "## [Unreleased]" (Keep a Changelog format).',
    };
  }

  const notes: string[] = [];

  // ---- Title + intro (everything before the first version heading) --------
  const preamble = lines.slice(0, firstVersion);
  let titleIndex = preamble.findIndex((line) => line.trim() !== '');
  let titleSpan = 0;
  if (titleIndex !== -1) {
    const first = preamble[titleIndex] ?? '';
    const atx = /^#(?!#)\s+(.+?)\s*#*\s*$/.exec(first);
    if (atx) {
      const titleText = atx[1] ?? '';
      if (!TITLE_PATTERN.test(titleText)) {
        return {
          error: `Line ${titleIndex + 1}: the title "${snippet(titleText)}" isn't "Changelog". This tool always writes "# Changelog" — rename the title first, or use the freeform fallback.`,
        };
      }
      titleSpan = 1;
      if (titleText !== 'Changelog') {
        notes.push(`The title "${titleText}" will be written as "# Changelog".`);
      }
    } else if (TITLE_PATTERN.test(first.trim()) && /^=+\s*$/.test(preamble[titleIndex + 1] ?? '')) {
      titleSpan = 2;
      notes.push('The underlined title will be written as "# Changelog".');
    } else {
      titleIndex = -1;
    }
  }
  if (titleIndex === -1) {
    notes.push('No "# Changelog" title was found; one is added when you export.');
  }
  const introLines = titleIndex === -1 ? preamble : [...preamble.slice(0, titleIndex), ...preamble.slice(titleIndex + titleSpan)];
  const intro = introLines.join('\n').trim();

  // ---- Versions ------------------------------------------------------------
  const versions: VersionEntry[] = [];
  const references: { label: string; url: string; raw: string }[] = [];
  // Categories in the order each version's headings appeared, to report reordering.
  const seenOrder = new Map<VersionEntry, ChangelogCategory[]>();
  let current: VersionEntry | null = null;
  let category: ChangelogCategory | null = null;
  let lastEntryIndex = -1; // index into current.categories[category] of an entry that may continue
  let joinedWrapped = 0;
  let bareHeadings = 0;
  let reorderedVersions = 0;

  for (let index = firstVersion; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const lineNumber = index + 1;

    if (line.trim() === '') {
      lastEntryIndex = -1;
      continue;
    }

    if (/^##(?!#)\s/.test(line)) {
      const match = VERSION_HEADING.exec(line.trimEnd());
      if (!match) {
        return {
          error: `Line ${lineNumber}: the heading "${snippet(line)}" isn't in the "## [version] - YYYY-MM-DD" form this tool can read.`,
        };
      }
      const bracketed = match[1];
      const label = (bracketed ?? match[2] ?? '').trim();
      const date = match[3] ?? '';
      const unreleased = label.toLowerCase() === 'unreleased';

      if (unreleased && date !== '') {
        return { error: `Line ${lineNumber}: an Unreleased heading with a date isn't supported ("${snippet(line)}").` };
      }
      if (date !== '' && !isValidIsoDate(date)) {
        return { error: `Line ${lineNumber}: "${date}" isn't a valid YYYY-MM-DD date.` };
      }
      if (bracketed === undefined) {
        bareHeadings += 1;
      }

      current = createVersionEntry({
        version: unreleased ? '' : label,
        unreleased,
        date,
        yanked: match[4] !== undefined,
      });
      versions.push(current);
      seenOrder.set(current, []);
      category = null;
      lastEntryIndex = -1;
      continue;
    }

    if (current === null) {
      // Unreachable: the loop starts on a version heading.
      return { error: `Line ${lineNumber}: unexpected content before the first version.` };
    }

    if (FENCE.test(line)) {
      return { error: `Line ${lineNumber}: code blocks inside a version aren't supported by the structured editor.` };
    }

    if (/^###(?!#)\s/.test(line)) {
      const name = line.replace(/^###\s+/, '').replace(/\s*#*\s*$/, '');
      const known = CATEGORY_BY_LOWERCASE.get(name.trim().toLowerCase());
      if (!known) {
        return {
          error: `Line ${lineNumber}: "### ${snippet(name)}" isn't one of the standard categories (Added, Changed, Deprecated, Removed, Fixed, Security).`,
        };
      }
      category = known;
      seenOrder.get(current)?.push(known);
      lastEntryIndex = -1;
      continue;
    }

    const reference = REFERENCE.exec(line);
    if (reference) {
      references.push({ label: reference[1] ?? '', url: reference[2] ?? '', raw: line.trim() });
      lastEntryIndex = -1;
      continue;
    }

    if (NESTED_LIST.test(line)) {
      return { error: `Line ${lineNumber}: nested or indented list items aren't supported ("${snippet(line)}").` };
    }
    if (NUMBERED_LIST.test(line)) {
      return { error: `Line ${lineNumber}: numbered lists aren't supported — entries must be "- " bullets.` };
    }

    const bullet = BULLET.exec(line);
    if (bullet) {
      if (category === null) {
        return {
          error: `Line ${lineNumber}: this entry isn't inside a "### Added / Changed / …" category ("${snippet(line)}").`,
        };
      }
      const text = (bullet[1] ?? '').trim();
      if (text === '') {
        lastEntryIndex = -1;
        continue;
      }
      const entries = current.categories[category];
      entries.push(text);
      lastEntryIndex = entries.length - 1;
      continue;
    }

    // Plain text: only acceptable as the wrapped continuation of the previous bullet.
    if (category !== null && lastEntryIndex !== -1 && !/^[#>|<]/.test(line.trimStart())) {
      const entries = current.categories[category];
      entries[lastEntryIndex] = `${entries[lastEntryIndex] ?? ''} ${line.trim()}`;
      joinedWrapped += 1;
      continue;
    }

    return {
      error: `Line ${lineNumber}: "${snippet(line)}" isn't a list entry, category heading or version heading, so it can't be placed in the structured editor.`,
    };
  }

  for (const order of seenOrder.values()) {
    const canonical = [...order].sort(
      (a, b) => CHANGELOG_CATEGORIES.indexOf(a) - CHANGELOG_CATEGORIES.indexOf(b),
    );
    if (canonical.some((name, position) => name !== order[position])) {
      reorderedVersions += 1;
    }
  }

  // ---- Attach reference-style links to their versions ---------------------
  // A definition whose label is not a version (e.g. "[@someone]: https://…",
  // used by inline links in entries) is kept verbatim in `extraReferences`
  // rather than dropped, so those inline links keep working.
  const extraReferences: string[] = [];
  for (const reference of references) {
    const target = versions.find(
      (version) => version.link === '' && versionLabel(version).toLowerCase() === reference.label.trim().toLowerCase(),
    );
    if (target) {
      target.link = reference.url;
    } else {
      extraReferences.push(reference.raw);
    }
  }
  if (extraReferences.length > 0) {
    notes.push(
      `${extraReferences.length} other link reference${extraReferences.length === 1 ? '' : 's'} (not version links, e.g. ${snippet(extraReferences[0] ?? '')}) ${extraReferences.length === 1 ? 'is' : 'are'} kept as-is at the bottom of the file.`,
    );
  }
  if (reorderedVersions > 0) {
    notes.push(
      `Categories are always written in the standard order (Added, Changed, Deprecated, Removed, Fixed, Security); ${reorderedVersions} version${reorderedVersions === 1 ? ' was' : 's were'} reordered to match.`,
    );
  }

  if (bareHeadings > 0) {
    notes.push(
      `${bareHeadings} version heading${bareHeadings === 1 ? '' : 's'} had no [brackets]; brackets are added on export.`,
    );
  }
  if (joinedWrapped > 0) {
    notes.push(
      `${joinedWrapped} wrapped line${joinedWrapped === 1 ? ' was' : 's were'} joined onto the entry above (each entry is written on one line).`,
    );
  }

  const result: ParsedChangelog = { versions, notes };
  if (intro !== '') {
    result.intro = intro;
  }
  if (extraReferences.length > 0) {
    result.extraReferences = extraReferences;
  }
  return result;
}
